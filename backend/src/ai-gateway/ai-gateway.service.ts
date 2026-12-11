import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeepSeekClient } from '../tutor/deepseek.client';
import type { StudentLearningContext } from '../intervention/dto/run-prompt-intervention.dto';

export interface DraftedMessage {
	title: string;
	content: string;
	/** `llm`: DeepSeek soạn; `ai_service`: AI service ngoài; `template`: mẫu soạn sẵn. */
	source: 'llm' | 'ai_service' | 'template';
	/** Dữ kiện đã đưa cho LLM — dùng để dựng tập số được phép khi kiểm chứng. */
	facts: Record<string, unknown>;
}

@Injectable()
export class AiGatewayService {
	private readonly logger = new Logger(AiGatewayService.name);
	private readonly aiServiceUrl: string | undefined;
	private readonly apiKey: string;

	constructor(
		private readonly configService: ConfigService,
		private readonly deepseek: DeepSeekClient,
	) {
		this.aiServiceUrl =
			this.configService.get<string>('AI_SERVICE_URL') || undefined;
		this.apiKey = this.configService.get<string>('AI_SERVICE_API_KEY') ?? '';
	}

	/**
	 * Soạn tin nhắn riêng cho từng học viên từ dữ kiện đã thu thập. Thứ tự: AI service ngoài (chỉ khi
	 * cấu hình `AI_SERVICE_URL`) → DeepSeek → mẫu soạn sẵn. Số liệu trong tin LLM soạn được kiểm chứng ở
	 * `AspEvaluatorService.checkGrounding`.
	 */
	async draftInterventionMessage(
		instructorPrompt: string,
		context: StudentLearningContext,
	): Promise<DraftedMessage> {
		const facts = {
			hoc_vien: context.fullName,
			yeu_cau_cua_giang_vien: instructorPrompt,
			tien_do_phan_tram: context.progressPercent,
			bai_da_hoan_thanh: `${context.completedLessonsCount}/${context.totalPublishedLessonsCount}`,
			so_bai_qua_han: context.overdueLessonsCount,
			so_bai_nop_tre: context.lateSubmissionsCount,
			diem_trung_binh_phan_tram: context.averageQuizScorePercent,
			so_ngay_khong_hoat_dong: context.daysSinceLastActivity,
			bai_nen_hoc_tiep: context.incompleteLessonTitles.slice(0, 3),
		};

		if (this.aiServiceUrl) {
			try {
				const response = await fetch(
					`${this.aiServiceUrl}/api/v1/generate-intervention`,
					{
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
							...(this.apiKey
								? { Authorization: `Bearer ${this.apiKey}` }
								: {}),
						},
						body: JSON.stringify({
							prompt: instructorPrompt,
							student_context: context,
						}),
						signal: AbortSignal.timeout(10000),
					},
				);
				if (response.ok) {
					const data = (await response.json()) as {
						title?: string;
						content?: string;
					};
					if (data.title && data.content)
						return {
							title: data.title,
							content: data.content,
							source: 'ai_service',
							facts,
						};
				}
			} catch (error) {
				this.logger.warn(
					`Không gọi được AI service ngoài: ${error instanceof Error ? error.message : 'Unknown error'}`,
				);
			}
		}

		if (this.deepseek.isConfigured) {
			try {
				const result = await this.deepseek.chat({
					messages: [
						{
							role: 'system',
							content:
								'Bạn là trợ lý của giảng viên, soạn một tin nhắn ngắn (dưới 120 từ), ân cần, không phán xét, gửi tới học viên ' +
								'theo yêu cầu của giảng viên trong json đầu vào. CHỈ dùng dữ kiện trong json; không thêm con số, ngày tháng hay ' +
								'sự việc nào khác. Không nhắc tới "mô hình", "điểm rủi ro" hay "AI". Trả về json: {"title": "...", "content": "..."}.',
						},
						{ role: 'user', content: JSON.stringify(facts) },
					],
					json: true,
					thinking: false,
					maxTokens: 800,
				});
				const parsed = JSON.parse(result.content ?? '{}') as {
					title?: string;
					content?: string;
				};
				const title = parsed.title?.trim().slice(0, 200);
				const content = parsed.content?.trim().slice(0, 2000);
				if (title && content) return { title, content, source: 'llm', facts };
			} catch (error) {
				this.logger.warn(
					`DeepSeek soạn tin can thiệp lỗi, dùng mẫu soạn sẵn: ${error instanceof Error ? error.message : String(error)}`,
				);
			}
		}

		return {
			...this.generateFallbackMessage(instructorPrompt, context),
			source: 'template',
			facts,
		};
	}

	private generateFallbackMessage(
		prompt: string,
		context: StudentLearningContext,
	): { title: string; content: string } {
		const title = `[UniPrep] Nhắc nhở học tập & Cải thiện tiến độ`;
		let issuesText = '';

		if (context.progressPercent < 50) {
			issuesText += `- Tiến độ học tập hiện tại của bạn là ${context.progressPercent}%, đang thấp hơn mức kỳ vọng.\n`;
		}
		if (context.overdueLessonsCount > 0) {
			issuesText += `- Bạn đang có ${context.overdueLessonsCount} bài học/nội dung đã quá hạn.\n`;
		}
		if (
			context.daysSinceLastActivity !== null &&
			context.daysSinceLastActivity >= 3
		) {
			issuesText += `- Bạn đã vắng mặt trên hệ thống trong ${context.daysSinceLastActivity} ngày qua.\n`;
		}

		if (!issuesText) {
			issuesText = `- Tiến độ học tập hiện tại: ${context.progressPercent}%.\n`;
		}

		const content = `Chào ${context.fullName},\n\nGiảng viên vừa chạy hệ thống phân tích và nhận thấy tình hình học tập của bạn cần được chú ý:\n${issuesText}\nYêu cầu từ giảng viên: "${prompt}"\n\nVui lòng truy cập lại nền tảng UniPrep để hoàn thành các nội dung còn thiếu nhé! Chúc bạn học tập tốt.`;

		return { title, content };
	}
}
