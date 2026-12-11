import { Injectable, Logger } from '@nestjs/common';
import calibrationJson from './risk-calibration.json';
import { solve } from './clingo.runner';
import {
	RISK_SIGNALS,
	SIGNAL_TEXT,
	type RiskFeatures,
	type RiskSignal,
} from './risk-features';
import { scoreSignals, type RiskCalibration } from './risk-model';
import {
	atomIndex,
	featureFacts,
	parseSignals,
	PLANNING_RULES,
	SIGNAL_RULES,
	thresholdConstants,
} from './risk-rules';
import type { InterventionType, RiskLevel } from '../../common/types';

export const CALIBRATION = calibrationJson as unknown as RiskCalibration;

/** Sau khi chọn top-K, mỗi học viên chọn hành động độc lập nên clingo giải tức thì; đây chỉ là chốt an toàn. */
const PLAN_TIMEOUT_MS = 3_000;

export interface RiskReason {
	signal: RiskSignal;
	label: string;
	/** Câu giải thích có số liệu thật của học viên. */
	detail: string;
	/** Log-odds cộng vào điểm (trọng số hiệu chỉnh trên OULAD). */
	weight: number;
}

export interface RiskAssessment {
	score: number;
	level: RiskLevel;
	reasons: RiskReason[];
	/** Kết luận bị rút lại nhờ ngoại lệ — hiển thị để giảng viên hiểu vì sao KHÔNG cảnh báo. */
	exceptions: { signal: RiskSignal; reason: string; detail: string }[];
}

export interface PlanInput {
	key: string;
	score: number;
	level: RiskLevel;
	signals: RiskSignal[];
	recentlyIntervened: boolean;
}

const EXCEPTION_TEXT: Record<string, (f: RiskFeatures) => string> = {
	recent_submission: (f) =>
		`Không tính "vắng mặt lâu" vì vừa hoàn thành bài đúng hạn ${f.daysSinceOnTimeSubmission ?? '?'} ngày trước`,
	efficient: () =>
		'Không tính "ít tham gia" vì đã hoàn thành mọi bài đến hạn đúng hạn với điểm tốt',
};

/**
 * Bộ não của cảnh báo sớm: ASP (clingo) suy tín hiệu → gộp điểm bằng trọng số hiệu chỉnh trên OULAD →
 * xếp mức theo ngưỡng điểm. Không có bước nào học từ dữ liệu của chính UniPrep.
 */
@Injectable()
export class RiskEngineService {
	private readonly logger = new Logger(RiskEngineService.name);

	get calibration(): RiskCalibration {
		return CALIBRATION;
	}

	async assess(
		features: RiskFeatures[],
		cutoffs: { medium: number; high: number } = CALIBRATION.cutoffs,
	): Promise<RiskAssessment[]> {
		if (!features.length) return [];
		const program = [
			thresholdConstants(CALIBRATION.thresholds),
			SIGNAL_RULES,
			featureFacts(features),
		].join('\n');
		const answer = await solve(program);
		return parseSignals(answer.atoms, features.length).map((result, index) => {
			const f = features[index];
			const score = scoreSignals(result.signals, CALIBRATION.model);
			const level: RiskLevel =
				score >= cutoffs.high
					? 'high'
					: score >= cutoffs.medium
						? 'medium'
						: 'low';
			const reasons = result.signals
				.map((signal) => ({
					signal,
					label: SIGNAL_TEXT[signal].label,
					detail: SIGNAL_TEXT[signal].explain(f),
					weight: CALIBRATION.model.weights[signal] ?? 0,
				}))
				.sort((a, b) => b.weight - a.weight);
			return {
				score,
				level,
				reasons,
				exceptions: result.exceptions.map((item) => ({
					...item,
					detail: EXCEPTION_TEXT[item.reason]?.(f) ?? item.reason,
				})),
			};
		});
	}

	/**
	 * Chọn học viên được can thiệp trong giới hạn `capacity` lượt và hành động phù hợp nhất cho từng
	 * người.
	 *
	 * 1. **Ai được chọn** (TS): trong số học viên mức trung bình/cao, chưa được can thiệp trong 7 ngày và
	 *    có tín hiệu, lấy `capacity` người điểm rủi ro cao nhất — đúng nghiệm tối ưu của mục tiêu "xử lý
	 *    được nhiều điểm rủi ro nhất" (tổng điểm với ràng buộc đếm). Trùng điểm thì ưu tiên mức cao rồi
	 *    nhiều tín hiệu hơn.
	 * 2. **Hành động nào** (clingo, `PLANNING_RULES`): khớp nhiều tín hiệu nhất, chỉ giao mentor cho mức
	 *    cao có ≥ 3 tín hiệu.
	 *
	 * Lỗi lập kế hoạch không làm hỏng dashboard: ghi log và trả kế hoạch rỗng.
	 */
	async plan(
		learners: PlanInput[],
		capacity: number,
	): Promise<Map<string, InterventionType>> {
		const known = new Set<string>(RISK_SIGNALS);
		const selected = learners
			.map((item) => ({
				...item,
				signals: item.signals.filter((signal) => known.has(signal)),
				weight: Math.round(item.score * 100),
			}))
			.filter(
				(item) =>
					item.level !== 'low' &&
					!item.recentlyIntervened &&
					item.signals.length > 0,
			)
			.sort(
				(a, b) =>
					b.weight - a.weight ||
					Number(b.level === 'high') - Number(a.level === 'high') ||
					b.signals.length - a.signals.length,
			)
			.slice(0, Math.max(0, Math.floor(capacity)));
		if (!selected.length) return new Map();

		const facts: string[] = [];
		selected.forEach((item, index) => {
			facts.push(
				`risk(s${index},${item.weight},${item.level === 'high' ? 2 : 1}).`,
			);
			item.signals.forEach((signal) =>
				facts.push(`signal(s${index},${signal}).`),
			);
		});
		const plan = new Map<string, InterventionType>();
		try {
			const answer = await solve(
				[PLANNING_RULES, facts.join('\n')].join('\n'),
				['--opt-mode=opt'],
				{ timeoutMs: PLAN_TIMEOUT_MS },
			);
			if (answer.timedOut)
				this.logger.warn(
					`Lập kế hoạch can thiệp hết ${PLAN_TIMEOUT_MS} ms, dùng nghiệm tốt nhất tìm được`,
				);
			for (const value of answer.atoms) {
				const match = value.match(/^plan\((\w+),(\w+)\)$/);
				const index = match ? atomIndex(match[1]) : null;
				if (match && index !== null && selected[index])
					plan.set(selected[index].key, match[2] as InterventionType);
			}
		} catch (error) {
			this.logger.error(
				`Lập kế hoạch can thiệp lỗi: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
		return plan;
	}
}
