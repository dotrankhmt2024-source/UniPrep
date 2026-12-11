import { test, expect } from '../support/fixtures';
import { createStudent, type NewStudent } from '../support/api';
import { SEED } from '../support/env';
import { login, main } from '../support/ui';

/**
 * Showcase clip 2–3 (I.D–I.F) trên khoá MATH101 của seed: ghi danh, học bài, đánh dấu hoàn thành,
 * làm bài kiểm tra, "Khoá học của tôi", hồ sơ.
 *
 * Kèm hồi quy cho lỗi "không ghi `learning_events`" (đã sửa đợt quay showcase): mỗi thao tác học phải
 * để lại đúng sự kiện trong `learning_events` — nguồn của các tín hiệu hoạt động trong cảnh báo sớm.
 */
test.describe.configure({ mode: 'serial' });

test.describe('Học viên học khoá MATH101', () => {
	let student: NewStudent;
	let courseId: string;
	let userId: string;
	let totalLessons: number;

	test.beforeAll(async ({ db }) => {
		student = await createStudent('Học viên Học bài');
		courseId = await db.courseId(SEED.math);
		userId = await db.userId(student.email);
		totalLessons = Number(
			(
				await db.one<{ n: string }>(
					`select count(*) n from lessons
					 where course_id = $1 and is_published and deleted_at is null`,
					[courseId],
				)
			).n,
		);
	});

	test('ghi danh rồi vào học ghi sự kiện lesson_started', async ({
		page,
		db,
	}) => {
		await login(page, student.email, student.password);
		await page.goto(`/courses/${courseId}`);
		await page.getByRole('button', { name: /Đăng ký khoá học/ }).click();
		await page.getByRole('button', { name: /Vào học/ }).click();

		await page.waitForURL(/\/learn\/[0-9a-f-]{36}$/);
		await expect(
			page.getByRole('button', { name: /Đánh dấu hoàn thành/ }),
		).toBeVisible();
		await expect(main(page).getByText('Tiến độ khoá học')).toBeVisible();
		await expect(
			main(page).getByText(new RegExp(`0 / ${totalLessons} bài`)),
		).toBeVisible();

		await expect
			.poll(() => db.eventTypes(userId, courseId))
			.toContain('lesson_started');
	});

	test('đánh dấu hoàn thành cập nhật tiến độ và ghi lesson_completed đúng một lần', async ({
		page,
		db,
	}) => {
		await login(page, student.email, student.password);
		await page.goto(`/courses/${courseId}/learn`);
		await page.waitForURL(/\/learn\/[0-9a-f-]{36}$/);
		const lessonUrl = page.url();

		await page.getByRole('button', { name: /Đánh dấu hoàn thành/ }).click();
		await expect(
			main(page).getByText(new RegExp(`1 / ${totalLessons} bài`)),
		).toBeVisible();

		// Mở lại bài đã học → lesson_resumed; hoàn thành không bị ghi lần hai.
		await page.goto(lessonUrl);
		await expect(
			main(page).getByText(new RegExp(`1 / ${totalLessons} bài`)),
		).toBeVisible();
		await expect
			.poll(() => db.eventTypes(userId, courseId))
			.toContain('lesson_resumed');
		const events = await db.eventTypes(userId, courseId);
		expect(events.filter((type) => type === 'lesson_completed')).toHaveLength(
			1,
		);

		const enrollment = await db.one<{ progress_percent: string }>(
			'select progress_percent from enrollments where user_id = $1 and course_id = $2',
			[userId, courseId],
		);
		expect(Number(enrollment.progress_percent)).toBeCloseTo(
			100 / totalLessons,
			1,
		);
	});

	test('làm bài kiểm tra: chấm điểm, xem lại đáp án, ghi quiz_started và quiz_submitted', async ({
		page,
		db,
	}) => {
		const questions = await db.query<{
			content: string;
			order_index: number;
			correct: string;
			wrong: string;
		}>(
			`select qq.content, qq.order_index,
			        (select content from quiz_options o where o.question_id = qq.id and o.is_correct limit 1) correct,
			        (select content from quiz_options o where o.question_id = qq.id and not o.is_correct
			          order by o.order_index limit 1) wrong
			   from quiz_questions qq join quizzes q on q.id = qq.quiz_id
			  where q.course_id = $1 and q.deleted_at is null
			  order by qq.order_index`,
			[courseId],
		);
		expect(questions).toHaveLength(5);
		/** Câu thứ 3 cố ý chọn sai để có phần giải thích. */
		const WRONG_AT = 3;

		await login(page, student.email, student.password);
		await page.goto(`/courses/${courseId}/quizzes`);
		const card = page
			.locator('article')
			.filter({ hasText: 'Kiểm tra luyện tập — Giải tích 1' });
		await card.getByRole('link').first().click();
		await page.getByRole('button', { name: 'Bắt đầu làm bài' }).click();

		for (let i = 1; i <= questions.length; i++) {
			await expect(
				main(page).getByText(`Câu ${i} / ${questions.length}`),
			).toBeVisible();
			const heading = (
				await main(page).locator('section h2').first().innerText()
			).replace(/\s+/g, ' ');
			const question = questions.find((q) =>
				heading.includes(q.content.slice(0, 10)),
			);
			if (!question) throw new Error(`Không nhận ra câu hỏi: ${heading}`);
			const answer =
				question.order_index === WRONG_AT ? question.wrong : question.correct;
			const radio = main(page).getByRole('radio', {
				name: answer,
				exact: true,
			});
			await radio.check();
			await expect(radio).toBeChecked();
			if (i < questions.length)
				await page.getByRole('button', { name: 'Câu tiếp theo' }).click();
		}
		await page.getByRole('button', { name: 'Nộp bài' }).click();

		await expect(main(page).getByText(/Điểm: /).first()).toBeVisible();
		await expect(
			main(page).getByText(`Đúng 4/${questions.length} câu`, { exact: false }),
		).toBeVisible();
		await expect(main(page).getByText('Chưa chính xác').first()).toBeVisible();
		await expect(main(page).getByText('Lịch sử làm bài')).toBeVisible();

		await expect
			.poll(() => db.eventTypes(userId, courseId))
			.toEqual(expect.arrayContaining(['quiz_started', 'quiz_submitted']));
		const submitted = await db.one<{ duration_seconds: number | null }>(
			`select duration_seconds from learning_events
			 where user_id = $1 and course_id = $2 and event_type = 'quiz_submitted'`,
			[userId, courseId],
		);
		expect(submitted.duration_seconds).not.toBeNull();
		expect(submitted.duration_seconds).toBeGreaterThanOrEqual(0);
	});

	test('khoá học của tôi hiện tiến độ và nút tiếp tục học mở lại bài', async ({
		page,
	}) => {
		await login(page, student.email, student.password);
		await page
			.locator('aside')
			.getByText('Khoá học của tôi', { exact: true })
			.click();
		await expect(
			main(page).getByText(
				new RegExp(`1 / ${totalLessons} bài hoàn\\s*thành`),
			),
		).toBeVisible();
		await main(page)
			.getByRole('button', { name: 'Tiếp tục học' })
			.first()
			.click();
		await page.waitForURL(new RegExp(`/courses/${courseId}/learn/`));
		await expect(
			page.getByRole('button', { name: /Đánh dấu hoàn thành|Đã hoàn thành/ }),
		).toBeVisible();
	});

	test('cập nhật hồ sơ được lưu lại sau khi tải lại trang', async ({ page }) => {
		await login(page, student.email, student.password);
		await page.locator('aside').getByText('Hồ sơ cá nhân', { exact: true }).click();
		await page.getByLabel('Ngành học').fill('Khoa học máy tính');
		await page
			.getByLabel('Giới thiệu')
			.fill('Sinh viên năm nhất, thích lập trình nhúng.');
		await page.getByRole('button', { name: 'Lưu thay đổi' }).first().click();
		await expect(page.locator('.ant-message-success')).toBeVisible();

		await page.reload();
		await expect(page.getByLabel('Ngành học')).toHaveValue('Khoa học máy tính');
		await expect(page.getByLabel('Giới thiệu')).toHaveValue(
			'Sinh viên năm nhất, thích lập trình nhúng.',
		);
	});
});
