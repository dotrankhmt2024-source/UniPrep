import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EventType } from '../common/types';
import { LearningEvent } from './entities/learning-event.entity';

export interface RecordEventInput {
	userId: string;
	eventType: EventType;
	courseId?: string | null;
	lessonId?: string | null;
	quizId?: string | null;
	enrollmentId?: string | null;
	durationSeconds?: number | null;
	metadata?: Record<string, unknown>;
}

/**
 * Ghi nhật ký hành vi vào `learning_events` — nguồn của các tín hiệu hoạt động trong cảnh báo sớm
 * (vắng mặt lâu, ít tham gia, giảm nhịp, chưa từng hoạt động; xem `RiskFeatureService`) và của biểu
 * đồ "học viên hoạt động mỗi tuần". Thiếu bước ghi này thì các tín hiệu đó không bao giờ đổi theo
 * hành vi thật của học viên.
 *
 * **Best-effort:** lỗi ghi chỉ được ghi log — việc học (mở bài, hoàn thành bài, nộp bài) không được
 * hỏng chỉ vì telemetry.
 */
@Injectable()
export class LearningActivityService {
	private readonly logger = new Logger(LearningActivityService.name);

	constructor(
		@InjectRepository(LearningEvent)
		private readonly events: Repository<LearningEvent>,
	) {}

	/** Trả `id` sự kiện vừa ghi, hoặc `null` nếu ghi lỗi. */
	async record(input: RecordEventInput): Promise<string | null> {
		try {
			const saved = await this.events.save(
				this.events.create({
					userId: input.userId,
					eventType: input.eventType,
					courseId: input.courseId ?? null,
					lessonId: input.lessonId ?? null,
					quizId: input.quizId ?? null,
					enrollmentId: input.enrollmentId ?? null,
					durationSeconds:
						input.durationSeconds === undefined ||
						input.durationSeconds === null
							? null
							: Math.max(0, Math.round(input.durationSeconds)),
					metadata: input.metadata ?? {},
				}),
			);
			return saved.id;
		} catch (error) {
			this.logger.warn(
				`Không ghi được sự kiện ${input.eventType} của ${input.userId}: ${error instanceof Error ? error.message : String(error)}`,
			);
			return null;
		}
	}
}
