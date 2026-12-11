import type { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { Api } from '../support/api';
import { ACCOUNTS, SEED } from '../support/env';
import { login, logout, main, openNotifications, pickOption, toast } from '../support/ui';

/**
 * Showcase clip 6 (III.13–III.17): giảng viên can thiệp một học viên rủi ro của lớp 01 → học viên
 * nhận tin, học bù bài được gợi ý → giảng viên chạy lại dự đoán → hệ thống đo kết quả can thiệp.
 * Kết quả cụ thể (tiến bộ / không đổi / …) tuỳ dữ liệu seed nên chỉ kiểm là đã được đánh giá.
 */
test.describe.configure({ mode: 'serial' });

const OUTCOME = /^(Tiến bộ|Không đổi|Xấu đi|Chưa rõ): \d+/;
const EXTRA = ' Nếu cần, bạn cứ nhắn cho giảng viên để được hỗ trợ thêm.';

const riskSection = (page: Page) =>
	main(page).locator('section').filter({ hasText: 'Học viên cần theo dõi' }).first();

async function openAnalyticsL01(page: Page, courseId: string) {
	await page.goto(`/teacher/courses/${courseId}/analytics`);
	await expect(main(page).getByText('Nguy cơ hiện tại')).toBeVisible();
	await pickOption(
		page,
		main(page).locator('.ant-select').filter({ hasText: 'Tất cả lớp' }).first(),
		'Lớp 01',
	);
	await expect(riskSection(page).locator('tbody tr.ant-table-row').first()).toBeVisible();
}

test.describe('Can thiệp có kiểm soát và khép vòng', () => {
	let courseId: string;
	let learner: { user_id: string; full_name: string; email: string };

	test.beforeAll(async ({ db }) => {
		courseId = await db.courseId(SEED.math);
		// Học viên seed rủi ro cao nhất của lớp 01 (đứng đầu bảng, không phải sang trang).
		learner = await db.one(
			`select rp.user_id, u.full_name, u.email
			   from risk_predictions rp
			   join enrollments e on e.id = rp.enrollment_id and e.status = 'active'
			   join cohorts c on c.id = e.cohort_id and c.name = $2
			   join users u on u.id = rp.user_id and u.email like 'sv%@example.test'
			  where rp.course_id = $1 and rp.is_current and rp.risk_level <> 'low'
			  order by rp.risk_score desc, u.full_name limit 1`,
			[courseId, SEED.mathL01],
		);
		await db.query(
			'delete from interventions where course_id = $1 and user_id = $2',
			[courseId, learner.user_id],
		);
	});

	test('giảng viên soạn (AI hoặc mẫu), đổi loại, sửa và gửi can thiệp', async ({
		page,
		db,
	}) => {
		await login(page, ACCOUNTS.teacher.email);
		await openAnalyticsL01(page, courseId);
		const row = riskSection(page)
			.locator('tbody tr.ant-table-row')
			.filter({ hasText: learner.full_name })
			.first();
		await row.getByRole('button', { name: /Can thiệp/ }).click();

		const modal = page.locator('.ant-modal').filter({ hasText: `Can thiệp: ${learner.full_name}` });
		const sourceTag = modal.getByText(/AI soạn · đã kiểm tra số liệu|Mẫu soạn sẵn/);
		await expect(sourceTag).toBeVisible({ timeout: 90_000 });

		await pickOption(page, modal.locator('.ant-select').first(), 'Gợi ý bài cần học bù');
		await expect(modal.getByText(/Bài gợi ý đính kèm/)).toBeVisible({ timeout: 90_000 });
		await expect(sourceTag).toBeVisible({ timeout: 90_000 });

		const content = modal.getByPlaceholder('Nội dung');
		await content.click();
		await page.keyboard.press('Control+End');
		await page.keyboard.type(EXTRA);
		await modal.getByRole('button', { name: 'Gửi cho học viên' }).click();
		await expect(toast(page, /Đã gửi can thiệp/)).toBeVisible({ timeout: 30_000 });

		const [sent] = await db.query<{
			intervention_type: string;
			status: string;
			content: string;
			lessons: number;
		}>(
			`select intervention_type, status, content,
			        coalesce(array_length(recommended_lesson_ids, 1), 0) lessons
			   from interventions where course_id = $1 and user_id = $2`,
			[courseId, learner.user_id],
		);
		expect(sent.intervention_type).toBe('recommended_lesson');
		expect(sent.content.endsWith(EXTRA.trim())).toBe(true);
		expect(sent.lessons).toBeGreaterThan(0);

		await expect(row).toContainText('Lần trước:');
	});

	test('học viên vừa được can thiệp không bị đề xuất lại trong 7 ngày', async () => {
		const teacher = await Api.login(ACCOUNTS.teacher.email);
		const data = await teacher.call<{ items: { userId: string; suggestedAction: string | null }[] }>(
			'GET',
			`/analytics/courses/${courseId}/risks?capacity=200`,
		);
		const items = Array.isArray(data) ? data : data.items;
		const me = items.find((item) => item.userId === learner.user_id);
		expect(me).toBeDefined();
		expect(me!.suggestedAction).toBeNull();
	});

	test('học viên nhận tin can thiệp, mở bài gợi ý và học bù', async ({ page, db }) => {
		const { title, lesson_id } = await db.one<{ title: string; lesson_id: string }>(
			`select title, recommended_lesson_ids[1] lesson_id from interventions
			 where course_id = $1 and user_id = $2`,
			[courseId, learner.user_id],
		);
		await login(page, learner.email);
		const popover = await openNotifications(page);
		await expect(popover.getByText(title).first()).toBeVisible();
		await popover.getByText(title).first().click();
		await expect(page).toHaveURL(new RegExp(`/courses/${courseId}`));

		await page.goto(`/courses/${courseId}/learn/${lesson_id}`);
		await page.getByRole('button', { name: /Đánh dấu hoàn thành/ }).click();
		await expect
			.poll(() =>
				db.query(
					`select 1 from lesson_progress where user_id = $1 and lesson_id = $2 and completed_at is not null`,
					[learner.user_id, lesson_id],
				),
			)
			.toHaveLength(1);
		await logout(page, learner.full_name);
	});

	test('chạy lại dự đoán rồi đo kết quả can thiệp sau 7 ngày', async ({ page, db }) => {
		await login(page, ACCOUNTS.teacher.email);
		await openAnalyticsL01(page, courseId);
		await main(page).getByRole('button', { name: /Chạy lại dự đoán/ }).click();
		await expect(toast(page, /Đã đánh giá \d+ học viên/)).toBeVisible({ timeout: 60_000 });

		// Như kịch bản quay (PLAN 2.4): lùi ngày gửi 8 ngày để tới hạn đánh giá kết quả.
		await db.query(
			`update interventions set sent_at = now() - interval '8 days'
			 where course_id = $1 and user_id = $2`,
			[courseId, learner.user_id],
		);
		await openAnalyticsL01(page, courseId); // GET dashboard gọi evaluateOutcomes

		await expect
			.poll(async () =>
				(
					await db.one<{ outcome: string | null }>(
						'select outcome from interventions where course_id = $1 and user_id = $2',
						[courseId, learner.user_id],
					)
				).outcome,
			)
			.not.toBeNull();
		await expect(main(page).locator('.ant-tag').filter({ hasText: OUTCOME }).first()).toBeVisible();

		await riskSection(page)
			.locator('tbody tr.ant-table-row')
			.filter({ hasText: learner.full_name })
			.first()
			.getByRole('button', { name: /Chi tiết/ })
			.click();
		const drawer = page.locator('.ant-drawer-open').last();
		await expect(drawer.getByText('Can thiệp đã thực hiện')).toBeVisible();
	});
});
