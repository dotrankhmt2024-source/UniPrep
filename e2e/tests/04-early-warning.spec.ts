import type { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { Api } from '../support/api';
import { ACCOUNTS, SEED } from '../support/env';
import { login, main, openNotifications, pickOption, toast } from '../support/ui';

/**
 * Showcase clip 5 (III.7–III.12, III.17 phía giảng viên): dashboard phân tích MATH101, chạy lại dự
 * đoán, bảng học viên cần theo dõi, sức xử lý, chi tiết học viên, mô tả mô hình, cảnh báo tự động.
 *
 * Kèm hồi quy cho lỗi bộ lập kế hoạch ASP (đã sửa đợt quay showcase): nhiều học viên trùng điểm làm
 * clingo chạy 28–49 s và treo cả analytics. Nay chọn top-K trong TS, clingo chỉ chọn hành động.
 */
test.describe.configure({ mode: 'serial' });

interface LearnerRisk {
	userId: string;
	level: 'low' | 'medium' | 'high';
	suggestedAction: string | null;
}

const section = (page: Page) =>
	main(page).locator('section').filter({ hasText: 'Học viên cần theo dõi' }).first();

async function openAnalytics(page: Page) {
	await login(page, ACCOUNTS.teacher.email);
	await page.locator('aside').getByText('Soạn nội dung', { exact: true }).click();
	await main(page)
		.locator('tbody tr.ant-table-row')
		.filter({ hasText: SEED.math })
		.first()
		.getByRole('button', { name: 'Sửa' })
		.click();
	await main(page).getByText('Phân tích học tập & cảnh báo sớm').click();
	await expect(main(page).getByText('Nguy cơ hiện tại')).toBeVisible();
}

test.describe('Cảnh báo sớm MATH101', () => {
	let courseId: string;
	let teacher: Api;

	test.beforeAll(async ({ db }) => {
		courseId = await db.courseId(SEED.math);
		teacher = await Api.login(ACCOUNTS.teacher.email);
	});

	test('chạy lại dự đoán tạo dự đoán cho mọi học viên và gửi cảnh báo tự động cho giảng viên', async ({
		page,
		db,
	}) => {
		// Như kịch bản quay: hạ mọi dự đoán hiện tại về "thấp" để lần chạy này sinh cảnh báo chuyển mức.
		await db.query(
			`update risk_predictions set risk_level = 'low' where is_current and course_id = $1`,
			[courseId],
		);
		await db.query(
			`delete from notifications where notification_type = 'risk_alert' and payload->>'courseId' = $1`,
			[courseId],
		);

		await openAnalytics(page);
		await expect(main(page).getByText('Học viên đang học', { exact: true })).toBeVisible();
		await main(page).getByRole('button', { name: /Chạy lại dự đoán/ }).click();
		const done = toast(page, /Đã đánh giá \d+ học viên/);
		await expect(done).toBeVisible({ timeout: 60_000 });

		const { active } = await db.one<{ active: string }>(
			`select count(*) active from enrollments where course_id = $1 and status = 'active'`,
			[courseId],
		);
		expect(await done.innerText()).toContain(`Đã đánh giá ${active} học viên`);
		const { current } = await db.one<{ current: string }>(
			`select count(*) current from risk_predictions where course_id = $1 and is_current`,
			[courseId],
		);
		expect(current).toBe(active);

		const { high } = await db.one<{ high: string }>(
			`select count(*) high from risk_predictions where course_id = $1 and is_current and risk_level = 'high'`,
			[courseId],
		);
		expect(Number(high), 'seed phải có học viên rủi ro cao').toBeGreaterThan(0);
		const popover = await openNotifications(page);
		await expect(
			popover.getByText(/học viên chuyển lên mức rủi ro cao/).first(),
		).toBeVisible();
	});

	test('lọc theo lớp, đổi sức xử lý, xem chi tiết học viên và mô tả mô hình', async ({
		page,
		db,
	}) => {
		await openAnalytics(page);
		await pickOption(
			page,
			main(page).locator('.ant-select').filter({ hasText: 'Tất cả lớp' }).first(),
			'Lớp 01',
		);
		const rows = section(page).locator('tbody tr.ant-table-row');
		await expect(rows.first()).toBeVisible();
		// Mọi dòng sau khi lọc phải là học viên lớp 01.
		const l01Names = (
			await db.query<{ full_name: string }>(
				`select u.full_name from enrollments e join cohorts c on c.id = e.cohort_id
				 join users u on u.id = e.user_id
				 where e.course_id = $1 and e.status = 'active' and c.name = $2`,
				[courseId, SEED.mathL01],
			)
		).map((row) => row.full_name);
		// Cột 1 là STT, cột 2 là học viên.
		for (const text of await rows.locator('td:nth-child(2)').allInnerTexts())
			expect(l01Names.some((name) => text.includes(name)), text).toBe(true);

		const capacity = section(page).locator('.ant-input-number-input');
		const suggested = section(page).locator('td .ant-tag-blue');
		for (const value of [1, 0]) {
			await capacity.fill(String(value));
			await expect(
				section(page).getByText(new RegExp(`đang đề xuất ${value === 0 ? 0 : '[01]'} học viên`)),
			).toBeVisible();
			await expect.poll(() => suggested.count()).toBeLessThanOrEqual(value);
		}

		await rows.first().getByRole('button', { name: /Chi tiết/ }).click();
		const drawer = page.locator('.ant-drawer-open').last();
		await expect(drawer.getByText('Số liệu đầu vào')).toBeVisible();
		await expect(drawer.getByText('Điểm rủi ro qua các lần chạy (0–1)')).toBeVisible();
		await drawer.locator('.ant-drawer-close').click();

		await section(page)
			.getByRole('button', { name: /Bộ cảnh báo hoạt động thế nào/ })
			.click();
		const model = page.getByRole('dialog').filter({ hasText: 'luật ASP hiệu chỉnh trên OULAD' });
		await expect(model.getByText(/Số đo trên tập đánh giá/)).toBeVisible();
		await expect(model.getByText('Luật và trọng số')).toBeVisible();
	});

	test.describe('bộ lập kế hoạch can thiệp (hồi quy lỗi treo khi trùng điểm)', () => {
		const forceTies = (db: import('../support/db').TestDb, signals: string[]) =>
			db.query(
				`update risk_predictions
				    set risk_score = 0.9, risk_level = 'high',
				        feature_snapshot = jsonb_set(feature_snapshot, '{signals}', $2::jsonb)
				  where course_id = $1 and is_current`,
				[courseId, JSON.stringify(signals)],
			);
		const fetchRisks = async (capacity: number) => {
			const started = Date.now();
			const data = await teacher.call<{ items: LearnerRisk[] } | LearnerRisk[]>(
				'GET',
				`/analytics/courses/${courseId}/risks?capacity=${capacity}`,
			);
			const items = Array.isArray(data) ? data : data.items;
			return { items, ms: Date.now() - started };
		};

		test.afterAll(async () => {
			// Trả dự đoán về giá trị thật cho các spec sau.
			await teacher.call('POST', `/analytics/courses/${courseId}/risks/run`, {});
		});

		test('mọi học viên trùng điểm: chọn đúng K người trong vài giây', async ({ db }) => {
			await forceTies(db, ['inactive', 'low_engagement', 'low_score']);
			for (const capacity of [10, 3]) {
				const { items, ms } = await fetchRisks(capacity);
				expect(items.length).toBeGreaterThan(capacity);
				const planned = items.filter((item) => item.suggestedAction);
				expect(planned).toHaveLength(capacity);
				expect(ms, `GET risks capacity=${capacity}`).toBeLessThan(5_000);
				// Mức cao, ≥ 3 tín hiệu: mentor khớp cả ba tín hiệu nên được chọn.
				for (const item of planned)
					expect(item.suggestedAction).toBe('mentor_assignment');
			}
		});

		test('dưới 3 tín hiệu thì không giao mentor', async ({ db }) => {
			await forceTies(db, ['inactive', 'low_engagement']);
			const { items } = await fetchRisks(5);
			const planned = items.filter((item) => item.suggestedAction);
			expect(planned).toHaveLength(5);
			for (const item of planned)
				expect(item.suggestedAction).toBe('in_app_message');
		});

		test('không có tín hiệu thì không đề xuất ai', async ({ db }) => {
			await forceTies(db, []);
			const { items } = await fetchRisks(10);
			expect(items.filter((item) => item.suggestedAction)).toHaveLength(0);
		});
	});
});
