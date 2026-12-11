import { test, expect } from '../support/fixtures';
import { createStudent, enroll, type NewStudent } from '../support/api';
import { ACCOUNTS, SEED } from '../support/env';
import { login, main, openNotifications, pickOption, tableRow } from '../support/ui';

/**
 * Showcase clip 4 (Phần II): giảng viên giangvien1 soạn bài học + bài kiểm tra trong MATH101 và công
 * bố; học viên đã ghi danh nhận thông báo "Bài học mới" và thấy bài kiểm tra.
 */
test.describe.configure({ mode: 'serial' });

test.describe('Giảng viên soạn nội dung MATH101', () => {
	const stamp = Date.now().toString(36);
	const LESSON = `Ôn tập chương 1 (E2E ${stamp})`;
	const QUIZ = `Kiểm tra nhanh chương 1 (E2E ${stamp})`;
	let student: NewStudent;
	let courseId: string;

	test.beforeAll(async ({ db }) => {
		courseId = await db.courseId(SEED.math);
		student = await createStudent('Học viên Nhận tin');
		await enroll(student, courseId);
	});

	const openCourseEditor = async (page: import('@playwright/test').Page) => {
		await login(page, ACCOUNTS.teacher.email);
		await page.locator('aside').getByText('Soạn nội dung', { exact: true }).click();
		await tableRow(main(page), SEED.math)
			.getByRole('button', { name: 'Sửa' })
			.click();
		await expect(page.getByRole('tab', { name: 'Nội dung' })).toBeVisible();
	};

	test('tạo và công bố bài học mới', async ({ page, db }) => {
		await openCourseEditor(page);
		await page.getByRole('tab', { name: 'Nội dung' }).click();
		await expect(main(page).getByText('Mục lục khoá học')).toBeVisible();
		await main(page).getByRole('button', { name: /Thêm bài học/ }).first().click();

		const modal = page.locator('.ant-modal').filter({ hasText: 'Thêm bài học' });
		await modal.getByPlaceholder(/Ví dụ: Bài 1/).fill(LESSON);
		await modal.getByPlaceholder('Ví dụ: 45').fill('30');
		await modal.getByRole('button', { name: 'Tạo bài học' }).click();

		await main(page)
			.getByPlaceholder('Mô tả ngắn hiển thị ở danh sách bài học.')
			.fill('Hệ thống lại giới hạn dãy số, giới hạn hàm số và tính liên tục.');
		await main(page).locator('[contenteditable="true"]').first().click();
		await page.keyboard.type('Mục tiêu: nắm vững định nghĩa giới hạn.');
		await main(page)
			.locator('.ant-form-item')
			.filter({ hasText: 'Công bố bài học' })
			.locator('.ant-switch')
			.first()
			.click();
		await main(page).getByRole('button', { name: /Lưu bài học/ }).click();

		await expect
			.poll(async () =>
				db.query(
					`select is_published, estimated_minutes from lessons
					 where course_id = $1 and title = $2 and deleted_at is null`,
					[courseId, LESSON],
				),
			)
			.toEqual([{ is_published: true, estimated_minutes: 30 }]);
	});

	test('học viên đã ghi danh nhận thông báo "Bài học mới" và mở được bài', async ({
		page,
	}) => {
		await login(page, student.email, student.password);
		const popover = await openNotifications(page);
		const note = popover.getByText(new RegExp(`Bài học mới: ${LESSON.replace(/[()]/g, '\\$&')}`));
		await expect(note).toBeVisible();
		await note.click();
		await expect(
			main(page).getByRole('heading', { name: LESSON }).first(),
		).toBeVisible();
	});

	test('tạo bài kiểm tra trắc nghiệm một câu và công bố', async ({
		page,
		db,
	}) => {
		await openCourseEditor(page);
		await main(page).getByText('Ngân hàng câu hỏi & bài kiểm tra').click();
		await page.getByPlaceholder('Tên bài kiểm tra').fill(QUIZ);
		await pickOption(page, main(page).locator('.ant-select').first(), 'Trắc nghiệm');
		await main(page).getByRole('button', { name: 'Tạo bản nháp' }).click();

		await main(page)
			.getByPlaceholder('Nhập nội dung câu hỏi')
			.fill('Giới hạn của sin(x)/x khi x tiến tới 0 bằng bao nhiêu?');
		for (const [index, text] of ['0', '1', '∞', 'Không tồn tại'].entries())
			await main(page).getByPlaceholder(`Phương án ${index + 1}`).fill(text);
		await main(page).locator('label').filter({ hasText: /^Đúng$/ }).nth(1).click();
		await main(page).getByRole('button', { name: 'Lưu câu hỏi' }).click();
		await expect(main(page).getByText(/1 câu đã lưu/)).toBeVisible();

		await main(page).getByRole('button', { name: 'Công bố', exact: true }).click();
		const confirm = page
			.locator('.ant-popconfirm, .ant-modal-confirm')
			.getByRole('button')
			.last();
		if (await confirm.isVisible({ timeout: 2_000 }).catch(() => false))
			await confirm.click();
		await expect(main(page).getByText(/Đã công bố/).first()).toBeVisible();

		const [quiz] = await db.query<{ is_published: boolean; questions: string; correct: string }>(
			`select q.is_published,
			        (select count(*) from quiz_questions qq where qq.quiz_id = q.id) questions,
			        (select o.content from quiz_questions qq join quiz_options o on o.question_id = qq.id
			          where qq.quiz_id = q.id and o.is_correct limit 1) correct
			   from quizzes q where q.course_id = $1 and q.title = $2 and q.deleted_at is null`,
			[courseId, QUIZ],
		);
		expect(quiz).toEqual({ is_published: true, questions: '1', correct: '1' });
	});

	test('học viên thấy bài kiểm tra vừa công bố', async ({ page }) => {
		await login(page, student.email, student.password);
		await page.goto(`/courses/${courseId}/quizzes`);
		await expect(page.locator('article').filter({ hasText: QUIZ })).toBeVisible();
	});

	test('tab lớp học và giảng viên phụ trách hiện dữ liệu phân công', async ({
		page,
	}) => {
		await openCourseEditor(page);
		await page.getByRole('tab', { name: 'Lớp học' }).click();
		await expect(tableRow(main(page), SEED.mathL01)).toBeVisible();
		await page.getByRole('tab', { name: 'Giảng viên phụ trách' }).click();
		const binh = tableRow(main(page), ACCOUNTS.teacher2.name);
		await expect(binh).toContainText(SEED.mathL01);
	});
});
