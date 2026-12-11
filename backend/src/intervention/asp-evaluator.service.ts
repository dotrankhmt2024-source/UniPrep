import { Injectable } from '@nestjs/common';
import { solve } from '../analytics/risk/clingo.runner';
import type { StudentLearningContext } from './dto/run-prompt-intervention.dto';

export interface ParsedPromptIntent {
	isClear: boolean;
	clarificationReason?: string;
	intentSummary: string;
	targetCriteria: {
		maxProgressPercent?: number;
		minInactiveDays?: number;
		minOverdueLessons?: number;
		maxQuizScorePercent?: number;
		onlyAtRisk?: boolean;
	};
}

export interface AspEvaluationResult {
	shouldPush: boolean;
	reason: string;
}

@Injectable()
export class AspEvaluatorService {
	/**
	 * Khối 1: Phân tích prompt của giảng viên (đối chiếu từ khoá, chưa phải ASP) và đánh giá "Yêu cầu đủ rõ?"
	 */
	evaluatePromptClarity(prompt: string): ParsedPromptIntent {
		const cleanPrompt = prompt.trim().toLowerCase();

		if (cleanPrompt.length < 10) {
			return {
				isClear: false,
				clarificationReason:
					'Prompt quá ngắn. Vui lòng nêu rõ tiêu chí cần cảnh báo (ví dụ: tiến độ dưới 50%, học viên trễ hạn bài tập, hoặc học viên không hoạt động nhiều ngày).',
				intentSummary: prompt,
				targetCriteria: {},
			};
		}

		// Trích xuất các tiêu chí cơ bản từ prompt bằng từ khóa tiếng Việt / tiếng Anh
		const criteria: ParsedPromptIntent['targetCriteria'] = {};
		let hasValidCriteria = false;

		if (
			cleanPrompt.includes('tiến độ') ||
			cleanPrompt.includes('progress') ||
			cleanPrompt.includes('dưới') ||
			cleanPrompt.includes('%')
		) {
			const percentMatch = cleanPrompt.match(/(\d+)\s*%/);
			criteria.maxProgressPercent = percentMatch ? Number(percentMatch[1]) : 50;
			hasValidCriteria = true;
		}

		if (
			cleanPrompt.includes('trễ') ||
			cleanPrompt.includes('quá hạn') ||
			cleanPrompt.includes('overdue') ||
			cleanPrompt.includes('chậm')
		) {
			criteria.minOverdueLessons = 1;
			hasValidCriteria = true;
		}

		if (
			cleanPrompt.includes('không hoạt động') ||
			cleanPrompt.includes('lâu ngày') ||
			cleanPrompt.includes('inactive')
		) {
			const dayMatch = cleanPrompt.match(/(\d+)\s*ngày/);
			criteria.minInactiveDays = dayMatch ? Number(dayMatch[1]) : 3;
			hasValidCriteria = true;
		}

		if (
			cleanPrompt.includes('rủi ro') ||
			cleanPrompt.includes('nguy cơ') ||
			cleanPrompt.includes('risk')
		) {
			criteria.onlyAtRisk = true;
			hasValidCriteria = true;
		}

		// Nếu prompt chung chung không bắt được tiêu chí nào cụ thể, áp dụng tiêu chí mặc định (tiến độ < 60% hoặc có bài quá hạn)
		if (!hasValidCriteria) {
			criteria.maxProgressPercent = 60;
			criteria.minOverdueLessons = 1;
		}

		return {
			isClear: true,
			intentSummary: prompt,
			targetCriteria: criteria,
		};
	}

	/**
	 * Khối 2: ASP (clingo) quyết định học viên nào cần gửi, cho cả nhóm trong một lần giải.
	 *
	 * Mỗi tiêu chí trích từ prompt là một luật `trigger/2`; luật ngoại lệ dùng phủ định mặc định:
	 * khớp tiêu chí nhưng vừa được can thiệp trong 7 ngày (`recent/1`) thì không gửi lại — cùng quy tắc
	 * với bộ lập kế hoạch can thiệp của cảnh báo sớm. Lý do trả về dựng từ đúng các luật đã kích hoạt.
	 */
	async evaluateStudents(
		contexts: StudentLearningContext[],
		criteria: ParsedPromptIntent['targetCriteria'],
		recentlyIntervened: ReadonlySet<string>,
	): Promise<Map<string, AspEvaluationResult>> {
		const out = new Map<string, AspEvaluationResult>();
		if (!contexts.length) return out;
		const facts: string[] = [];
		if (criteria.maxProgressPercent !== undefined)
			facts.push(
				`max_progress(${Math.round(criteria.maxProgressPercent * 100)}).`,
			);
		if (criteria.minOverdueLessons !== undefined)
			facts.push(`min_overdue(${Math.round(criteria.minOverdueLessons)}).`);
		if (criteria.minInactiveDays !== undefined)
			facts.push(`min_inactive(${Math.round(criteria.minInactiveDays)}).`);
		if (criteria.onlyAtRisk) facts.push('only_at_risk.');
		contexts.forEach((context, index) => {
			const s = `s${index}`;
			facts.push(`student(${s}).`);
			facts.push(
				`progress(${s},${Math.round(context.progressPercent * 100)}).`,
			);
			facts.push(`overdue(${s},${Math.round(context.overdueLessonsCount)}).`);
			if (context.daysSinceLastActivity !== null)
				facts.push(
					`inactive(${s},${Math.round(context.daysSinceLastActivity)}).`,
				);
			if (context.latestRiskPrediction?.isAtRisk) facts.push(`at_risk(${s}).`);
			if (recentlyIntervened.has(context.userId)) facts.push(`recent(${s}).`);
		});
		const answer = await solve(
			[PROMPT_TARGETING_RULES, facts.join('\n')].join('\n'),
		);

		const triggers = new Map<number, Set<string>>();
		const push = new Set<number>();
		const heldBack = new Set<number>();
		for (const atom of answer.atoms) {
			const trigger = atom.match(/^trigger\(s(\d+),(\w+)\)$/);
			if (trigger) {
				const index = Number(trigger[1]);
				if (!triggers.has(index)) triggers.set(index, new Set());
				triggers.get(index)!.add(trigger[2]);
				continue;
			}
			const pushed = atom.match(/^push\(s(\d+)\)$/);
			if (pushed) push.add(Number(pushed[1]));
			const held = atom.match(/^held_back\(s(\d+)\)$/);
			if (held) heldBack.add(Number(held[1]));
		}

		contexts.forEach((context, index) => {
			const fired = triggers.get(index) ?? new Set<string>();
			const reasons: string[] = [];
			if (fired.has('low_progress'))
				reasons.push(`Tiến độ học tập thấp (${context.progressPercent}%)`);
			if (fired.has('overdue'))
				reasons.push(
					`Có ${context.overdueLessonsCount} bài học/nội dung quá hạn`,
				);
			if (fired.has('inactive'))
				reasons.push(
					`Không hoạt động trong ${context.daysSinceLastActivity} ngày qua`,
				);
			if (fired.has('at_risk'))
				reasons.push(
					`Hệ thống dự báo rủi ro mức: ${context.latestRiskPrediction?.riskLevel}`,
				);
			if (push.has(index))
				out.set(context.userId, {
					shouldPush: true,
					reason: `Đạt điều kiện can thiệp: ${reasons.join('; ')}`,
				});
			else if (heldBack.has(index))
				out.set(context.userId, {
					shouldPush: false,
					reason: `Khớp tiêu chí (${reasons.join('; ')}) nhưng đã được can thiệp trong 7 ngày qua nên không gửi lại`,
				});
			else
				out.set(context.userId, {
					shouldPush: false,
					reason: `Không đạt tiêu chí cảnh báo (tiến độ: ${context.progressPercent}%, quá hạn: ${context.overdueLessonsCount} bài)`,
				});
		});
		return out;
	}

	/**
	 * Khối 3: kiểm chứng nội dung LLM soạn (chống ảo giác số liệu). Mọi con số trong tin nhắn phải nằm
	 * trong tập số được phép: số liệu thật của học viên và số có sẵn trong dữ kiện gửi cho LLM (prompt
	 * của giảng viên, tên bài). Sai ⇒ tin bị chặn, không gửi.
	 */
	checkGrounding(
		generatedContent: string,
		context: StudentLearningContext,
		allowedNumbers: ReadonlySet<number>,
	): { passed: boolean; issues: string[] } {
		const issues: string[] = [];
		const contentLower = generatedContent.toLowerCase();

		if (
			(contentLower.includes('100%') ||
				contentLower.includes('hoàn thành hết')) &&
			context.progressPercent < 80
		) {
			issues.push(
				`Nội dung khẳng định đã hoàn thành nhưng tiến độ thực tế chỉ là ${context.progressPercent}%.`,
			);
		}
		for (const n of numbersIn(generatedContent)) {
			if (!allowedNumbers.has(n) && !allowedNumbers.has(Math.round(n)))
				issues.push(`Số ${n} không có trong dữ liệu của học viên.`);
		}
		return { passed: issues.length === 0, issues: [...new Set(issues)] };
	}
}

/** Mọi số trong văn bản (bỏ phân cách hàng nghìn, đổi phẩy thập phân thành chấm). */
export const numbersIn = (text: string): number[] =>
	[...text.matchAll(/\d+(?:[.,]\d+)?/g)].map((match) =>
		Number(match[0].replace(',', '.')),
	);

/** Tập số được phép xuất hiện trong tin nhắn gửi học viên. */
export const allowedNumbersFor = (
	context: StudentLearningContext,
	facts: unknown,
): Set<number> => {
	const values = [
		context.progressPercent,
		context.completedLessonsCount,
		context.totalPublishedLessonsCount,
		context.overdueLessonsCount,
		context.submittedQuizzesCount,
		context.totalPublishedQuizzesCount,
		context.lateSubmissionsCount,
		context.averageQuizScorePercent,
		context.daysSinceLastActivity,
	].filter((v): v is number => typeof v === 'number');
	return new Set<number>([
		...values,
		...values.map((v) => Math.round(v)),
		...numbersIn(JSON.stringify(facts)),
	]);
};

/**
 * Chương trình ASP chọn người nhận cho tab "Thông báo theo prompt". Ngưỡng tiến độ nhân 100 để
 * clingo chỉ làm việc với số nguyên.
 */
export const PROMPT_TARGETING_RULES = `
trigger(S,low_progress) :- progress(S,P), max_progress(M), P < M.
trigger(S,overdue)      :- overdue(S,N), min_overdue(K), N >= K.
trigger(S,inactive)     :- inactive(S,D), min_inactive(K), D >= K.
trigger(S,at_risk)      :- at_risk(S), only_at_risk.
matched(S)   :- trigger(S,_).
push(S)      :- matched(S), not recent(S).
held_back(S) :- matched(S), recent(S).
#show trigger/2.
#show push/1.
#show held_back/1.
`;
