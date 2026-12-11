import { test, expect } from '../support/fixtures';
import { uniqueEmail } from '../support/api';
import { ACCOUNTS, SEED } from '../support/env';
import { login, main, tableRow } from '../support/ui';

/**
 * Showcase clip 1 (I.A–I.C): tài khoản, danh sách môn học, chi tiết môn theo đề cương, ghi danh.
 * Danh mục "Môn học của trường" đọc thẳng DB đề cương (Supabase, chỉ đọc) qua backend.
 */
test.describe('Tài khoản và danh mục môn học', () => {
	test('đăng ký tài khoản mới rồi vào thẳng trang khoá học', async ({
		page,
		db,
	}) => {
		const email = uniqueEmail('register');
		await page.goto('/register');
		await page.getByLabel('Họ và tên').fill('Trần Minh Khoa');
		await page.getByLabel('Email').fill(email);
		await page.getByPlaceholder('Từ 8 đến 16 ký tự').fill('Khoa@2026');
		await page.getByPlaceholder('Nhập lại mật khẩu').fill('Khoa@2026');
		await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();

		await page.waitForURL((url) => url.pathname === '/');
		const sider = page.locator('aside');
		for (const item of [
			'Khoá học',
			'Khoá học của tôi',
			'Trợ giảng AI',
			'Hồ sơ cá nhân',
		])
			await expect(sider.getByText(item, { exact: true })).toBeVisible();

		const [user] = await db.query<{ role: string; full_name: string }>(
			'select role, full_name from users where email = $1',
			[email],
		);
		expect(user).toEqual({ role: 'student', full_name: 'Trần Minh Khoa' });
	});

	test('đăng nhập sai mật khẩu thì ở lại trang đăng nhập', async ({ page }) => {
		await page.goto('/login');
		await page.getByLabel('Email').fill(ACCOUNTS.student.email);
		await page.locator('input[type=password]').fill('SaiMatKhau@1');
		await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
		await expect(page.locator('.ant-message, .ant-alert').first()).toBeVisible();
		await expect(page).toHaveURL(/\/login/);
	});

	test('danh sách môn học của trường: tìm theo mã và theo tên', async ({
		page,
	}) => {
		await login(page, ACCOUNTS.student.email);
		await expect(
			page.getByRole('tab', { name: 'Môn học của trường' }),
		).toBeVisible();
		for (const column of ['Mã môn', 'Môn học', 'Tín chỉ', 'Khoa'])
			await expect(
				page.getByRole('columnheader', { name: column, exact: true }),
			).toBeVisible();

		const search = page.getByPlaceholder(/Tìm theo mã môn hoặc tên môn/);
		await search.fill('CO1');
		const rows = page.locator('tbody tr.ant-table-row');
		// Bảng lọc sau debounce: đợi tới khi mọi dòng đều là môn CO1xxx.
		await expect(async () => {
			const texts = await rows.allInnerTexts();
			expect(texts.length).toBeGreaterThan(0);
			for (const text of texts) expect(text).toMatch(/CO1/i);
		}).toPass();

		await search.fill('Data Structures');
		await expect(tableRow(page.locator('main'), 'CO2003')).toBeVisible();
	});

	test('tab môn học tự mở liệt kê các khoá trong seed', async ({ page }) => {
		await login(page, ACCOUNTS.student.email);
		await page.getByRole('tab', { name: 'Môn học tự mở' }).click();
		for (const code of [SEED.math, SEED.physics])
			await expect(tableRow(main(page), code)).toBeVisible();
	});

	test('chi tiết môn theo đề cương: chưa ghi danh thì bị chặn, ghi danh xong thì vào học được', async ({
		page,
		db,
	}) => {
		const email = uniqueEmail('catalog');
		await page.goto('/register');
		await page.getByLabel('Họ và tên').fill('Học viên Đề cương');
		await page.getByLabel('Email').fill(email);
		await page.getByPlaceholder('Từ 8 đến 16 ký tự').fill('Khoa@2026');
		await page.getByPlaceholder('Nhập lại mật khẩu').fill('Khoa@2026');
		await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
		await page.waitForURL((url) => url.pathname === '/');

		await page.getByPlaceholder(/Tìm theo mã môn hoặc tên môn/).fill('CO1023');
		const row = tableRow(main(page), 'CO1023');
		await row.getByRole('button', { name: /Xem khoá học/ }).click();

		// Lần đầu mở, backend dựng khoá học từ đồ thị kỹ năng của đề cương.
		await page.waitForURL(/\/courses\/[0-9a-f-]{36}$/, { timeout: 60_000 });
		await expect(main(page).getByText('Thời lượng dự kiến')).toBeVisible({
			timeout: 30_000,
		});
		await expect(
			main(page).getByText('CO1023', { exact: true }).first(),
		).toBeVisible();
		await expect(
			main(page).getByText('Mục lục khoá học', { exact: true }),
		).toBeVisible();
		const course = await db.one<{ id: string; catalog_ref: string | null }>(
			"select id, catalog_ref from courses where code = 'CO1023'",
		);
		expect(course.catalog_ref).toBeTruthy();
		expect(page.url()).toContain(course.id);

		// Mở một bài khi chưa ghi danh → bị chặn.
		const chapter = main(page).locator('.ant-collapse-item').first();
		if (!(await chapter.locator('li a').first().isVisible()))
			await chapter.locator('.ant-collapse-header').click();
		await chapter.locator('li a').first().click();
		await expect(page.getByText(/Bạn cần đăng ký khoá học/)).toBeVisible({
			timeout: 30_000,
		});

		await main(page).getByText('Về trang khoá học').last().click();
		await page.getByRole('button', { name: /Đăng ký khoá học/ }).click();
		await expect(page.getByRole('button', { name: /Vào học/ })).toBeVisible({
			timeout: 30_000,
		});

		const enrollments = await db.query(
			`select e.status from enrollments e join users u on u.id = e.user_id
			 where u.email = $1 and e.course_id = $2`,
			[email, course.id],
		);
		expect(enrollments).toEqual([{ status: 'active' }]);
	});
});
