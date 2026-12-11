import { execFileSync } from 'node:child_process';
import {
	AspEvaluatorService,
	allowedNumbersFor,
} from './asp-evaluator.service';
import type { StudentLearningContext } from './dto/run-prompt-intervention.dto';

/**
 * Jest (CommonJS VM) không `import()` được gói ESM `clingo-wasm`, nên `solve` được thay bằng clingo-wasm
 * thật chạy trong một tiến trình Node con: luật ASP vẫn được giải thật, không phải giả lập.
 */
jest.mock('../analytics/risk/clingo.runner', () => ({
	solve: (program: string) => {
		const script =
			"import('clingo-wasm').then(async (m) => { const c = m.run ? m : m.default; " +
			"let p = ''; for await (const d of process.stdin) p += d; " +
			'const r = await c.run(p, 0, []); ' +
			'const w = r.Call.flatMap((x) => x.Witnesses ?? []).at(-1); ' +
			'process.stdout.write(JSON.stringify(w?.Value ?? [])); process.exit(0); })';
		const out = execFileSync(process.execPath, ['-e', script], {
			input: program,
			cwd: __dirname,
		}).toString();
		return Promise.resolve({
			atoms: JSON.parse(out) as string[],
			optimal: false,
			costs: [],
			timeSeconds: null,
			timedOut: false,
		});
	},
}));

const learner = (
	userId: string,
	overrides: Partial<StudentLearningContext> = {},
): StudentLearningContext => ({
	userId,
	fullName: `Học viên ${userId}`,
	email: `${userId}@example.test`,
	studentCode: null,
	enrollmentId: `e-${userId}`,
	cohortId: null,
	cohortName: null,
	progressPercent: 80,
	completedLessonsCount: 8,
	totalPublishedLessonsCount: 10,
	overdueLessonsCount: 0,
	incompleteLessonTitles: [],
	recommendedLessonIds: [],
	submittedQuizzesCount: 1,
	totalPublishedQuizzesCount: 2,
	lateSubmissionsCount: 0,
	averageQuizScorePercent: 75,
	daysSinceLastActivity: 1,
	recentEventsCount7d: 3,
	latestRiskPrediction: null,
	...overrides,
});

describe('AspEvaluatorService', () => {
	const service = new AspEvaluatorService();

	it('parses "dưới 50% hoặc trễ hạn" into progress and overdue criteria', () => {
		const intent = service.evaluatePromptClarity(
			'Kiểm tra các học viên có tiến độ dưới 50% hoặc trễ hạn bài học để gửi nhắc nhở ôn tập.',
		);
		expect(intent.isClear).toBe(true);
		expect(intent.targetCriteria).toMatchObject({
			maxProgressPercent: 50,
			minOverdueLessons: 1,
		});
	});

	it('selects recipients with clingo and holds back learners intervened in the last 7 days', async () => {
		const contexts = [
			learner('low', { progressPercent: 29.41 }),
			learner('edge', { progressPercent: 50 }),
			learner('overdue', { overdueLessonsCount: 2 }),
			learner('fine'),
			learner('recent', { progressPercent: 10 }),
		];
		const result = await service.evaluateStudents(
			contexts,
			{ maxProgressPercent: 50, minOverdueLessons: 1 },
			new Set(['recent']),
		);

		expect(result.get('low')).toMatchObject({ shouldPush: true });
		expect(result.get('low')?.reason).toContain(
			'Tiến độ học tập thấp (29.41%)',
		);
		// "dưới 50%" là nhỏ hơn hẳn: đúng 50% không bị nhắc.
		expect(result.get('edge')?.shouldPush).toBe(false);
		expect(result.get('overdue')?.reason).toContain(
			'Có 2 bài học/nội dung quá hạn',
		);
		expect(result.get('fine')?.shouldPush).toBe(false);
		expect(result.get('recent')?.shouldPush).toBe(false);
		expect(result.get('recent')?.reason).toContain('7 ngày');
	});

	it('blocks a drafted message whose numbers are not in the learner data', () => {
		const context = learner('a', {
			progressPercent: 29.41,
			overdueLessonsCount: 1,
		});
		const facts = { yeu_cau: 'tiến độ dưới 50%', so_bai_qua_han: 1 };
		const allowed = allowedNumbersFor(context, facts);

		expect(
			service.checkGrounding(
				'Tiến độ của bạn là 29% và còn 1 bài quá hạn, mục tiêu trên 50%.',
				context,
				allowed,
			).passed,
		).toBe(true);
		const bad = service.checkGrounding(
			'Bạn chỉ còn 3 ngày để nộp 4 bài.',
			context,
			allowed,
		);
		expect(bad.passed).toBe(false);
		expect(bad.issues).toEqual(
			expect.arrayContaining([
				'Số 3 không có trong dữ liệu của học viên.',
				'Số 4 không có trong dữ liệu của học viên.',
			]),
		);
	});
});
