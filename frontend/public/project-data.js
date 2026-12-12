const snapshot = {
	groups: [
		tr('Tài khoản', 'Identity & Access'),
		tr('Khóa học và học liệu', 'Course & Content'),
		tr('Học tập và đánh giá', 'Learning & Assessment'),
		tr('Phân tích và AI', 'Analytics & AI'),
		tr('Vận hành và nhật ký', 'Ops & Audit'),
	],
	suites: [
		[
			'lesson-progress.spec.ts',
			[
				[
					'LessonService progress records one lesson_completed learning event per first completion',
					'passed',
					5,
				],
				[
					'LessonService progress still completes the lesson when the learning event cannot be written',
					'passed',
					1,
				],
				[
					'LessonService progress keeps repeated completion idempotent and calculates 50 percent',
					'passed',
					0,
				],
				[
					'LessonService progress returns zero percent when the only completed lesson is uncompleted',
					'passed',
					0,
				],
				[
					'LessonService progress reaches 100 percent when all currently published lessons are completed',
					'passed',
					1,
				],
				[
					'LessonService progress rejects progress writes when the student is not enrolled',
					'passed',
					1,
				],
			],
		],
		[
			'notification.service.spec.ts',
			[
				[
					'NotificationService sendMany skips users who already received the same type for the same object',
					'passed',
					1,
				],
				[
					'NotificationService sendMany does not touch the database when there is nobody to notify',
					'passed',
					0,
				],
				[
					'NotificationService notifyRiskEscalations notifies students and course staff, skipping students alerted recently',
					'passed',
					1,
				],
				[
					'NotificationService notifyRiskEscalations respects alert_settings that turn notifications off',
					'passed',
					0,
				],
				[
					'NotificationService safely swallows errors so the main action still succeeds',
					'passed',
					89,
				],
				[
					'NotificationService notifyGradePublished mentions the score and marks re-grades',
					'passed',
					1,
				],
			],
		],
		[
			'asp-evaluator.service.spec.ts',
			[
				[
					tr(
						'AspEvaluatorService parses "dưới 50% hoặc trễ hạn" into progress and overdue criteria',
						'AspEvaluatorService parses "below 50% or overdue" into progress and overdue criteria',
					),
					'passed',
					1,
				],
				[
					'AspEvaluatorService selects recipients with clingo and holds back learners intervened in the last 7 days',
					'passed',
					429,
				],
				[
					'AspEvaluatorService blocks a drafted message whose numbers are not in the learner data',
					'passed',
					1,
				],
			],
		],
		[
			'catalog.service.spec.ts',
			[
				[
					tr(
						'CatalogService không truyền version thì lấy bản hiện hành, và cache đề cương',
						'CatalogService defaults to the current version and caches the course outline',
					),
					'passed',
					2,
				],
				[
					tr(
						'CatalogService TTL = 0 thì luôn đọc lại nguồn',
						'CatalogService reads the source on every request when TTL is zero',
					),
					'passed',
					0,
				],
				[
					tr(
						'CatalogService báo 400 với mã môn/phiên bản sai và 404 khi không có',
						'CatalogService returns 400 for an invalid code or version and 404 for a missing course',
					),
					'passed',
					1,
				],
				[
					tr(
						'CatalogService tra kỹ năng theo khoá',
						'CatalogService looks up course skills',
					),
					'passed',
					2,
				],
				[
					tr(
						'CatalogService gom các phiên bản thành một dòng mỗi môn và trả tổng số môn',
						'CatalogService groups versions by course and returns the total course count',
					),
					'passed',
					0,
				],
				[
					tr(
						'TtlCache hết hạn thì tải lại, lỗi thì không bị cache',
						'TtlCache reloads expired entries and skips failed requests',
					),
					'passed',
					4,
				],
				[
					tr(
						'TtlCache giới hạn số mục, bỏ mục cũ nhất',
						'TtlCache evicts the oldest entry when full',
					),
					'passed',
					0,
				],
			],
		],
		[
			'assessment-grading.spec.ts',
			[
				[
					'gradeObjectiveQuestions awards full points for an exact single-choice answer',
					'passed',
					1,
				],
				[
					'gradeObjectiveQuestions grades multiple-choice selections independent of selection order',
					'passed',
					0,
				],
				[
					'gradeObjectiveQuestions awards zero for a partially correct multiple-choice answer',
					'passed',
					0,
				],
				[
					'gradeObjectiveQuestions awards zero for an unanswered question',
					'passed',
					0,
				],
				[
					'gradeObjectiveQuestions rejects an option that belongs to another question',
					'passed',
					7,
				],
				[
					'gradeObjectiveQuestions rejects duplicate answers for one question',
					'passed',
					1,
				],
				[
					'gradeObjectiveQuestions rejects multiple selections for single-choice questions',
					'passed',
					0,
				],
				[
					'gradeObjectiveQuestions rejects answers for a question outside the quiz',
					'passed',
					1,
				],
			],
		],
		[
			'skill-graph.builder.spec.ts',
			[
				[
					tr(
						'parseSessionText đọc chương có mục đánh số và bỏ khối thí nghiệm (định dạng CO1023)',
						'parseSessionText reads numbered sections and skips labs (CO1023)',
					),
					'passed',
					1,
				],
				[
					tr(
						'parseSessionText bỏ dòng "Kiểm tra giữa kỳ" đứng trước chương',
						'parseSessionText ignores the midterm heading before a chapter',
					),
					'passed',
					0,
				],
				[
					tr(
						'parseSessionText giữ mục con "++" và bỏ mục nhóm, bỏ "Bài tập" (định dạng CO2003)',
						'parseSessionText keeps ++ subtopics and skips group headings and exercises (CO2003)',
					),
					'passed',
					0,
				],
				[
					tr(
						'parseSessionText dòng thường sau các gạch đầu dòng mở chủ đề mới (định dạng CO2017)',
						'parseSessionText starts a new topic after a bulleted list (CO2017)',
					),
					'passed',
					0,
				],
				[
					tr(
						'parseSessionText buổi chỉ có ôn tập không sinh chủ đề nào',
						'parseSessionText creates no topics for review-only sessions',
					),
					'passed',
					1,
				],
				[
					tr(
						'parseSessionText loại mục trùng tên và bỏ dấu câu thừa cuối dòng',
						'parseSessionText removes duplicate titles and trailing punctuation',
					),
					'passed',
					0,
				],
				[
					tr(
						'buildSkillGraph đánh khoá chủ đề/kỹ năng theo thứ tự buổi học, gắn chuẩn đầu ra',
						'buildSkillGraph assigns topic and skill keys in session order and maps learning outcomes',
					),
					'passed',
					1,
				],
				[
					tr(
						'buildSkillGraph nối chủ đề theo thứ tự và nối môn tiên quyết (trừ song hành) vào chủ đề đầu',
						'buildSkillGraph links topics in order and connects prerequisites to the first topic, excluding corequisites',
					),
					'passed',
					1,
				],
				[
					tr(
						'buildSkillGraph lấy trọng số và hình thức thi, bỏ trọng số null',
						'buildSkillGraph reads exam formats and weights, ignoring null weights',
					),
					'passed',
					0,
				],
				[
					tr(
						'buildSkillGraph dùng tiếng Anh khi được yêu cầu, rơi về tiếng Việt nếu thiếu',
						'buildSkillGraph uses English when requested and falls back to Vietnamese',
					),
					'passed',
					1,
				],
				[
					tr(
						'buildSkillGraph đề cương không có buổi học vẫn trả đồ thị rỗng hợp lệ',
						'buildSkillGraph returns a valid empty graph for an outline without sessions',
					),
					'passed',
					0,
				],
			],
		],
		[
			'submission-file.rules.spec.ts',
			[
				[
					'submission-file rules requires a file for file and mixed modes, but not for quiz',
					'passed',
					1,
				],
				[
					'submission-file rules requires questions only for quiz mode',
					'passed',
					1,
				],
				[
					'submission-file rules accepts late submissions for file based modes and rejects them for quiz',
					'passed',
					0,
				],
				[
					'submission-file rules auto grades only quiz mode and marks the rest as awaiting manual grading',
					'passed',
					0,
				],
				[
					'submission-file rules allows attaching files only while the attempt is in progress',
					'passed',
					1,
				],
				[
					'submission-file rules stops accepting files at the per-attempt limit',
					'passed',
					0,
				],
				[
					'submission-file rules max score ignores the file score column for quiz mode',
					'passed',
					0,
				],
				[
					'submission-file rules max score falls back to the default when the file score is null',
					'passed',
					0,
				],
				[
					'submission-file rules max score adds the file score on top of question points for mixed mode',
					'passed',
					1,
				],
				[
					'submission-file rules max score rounds the total to two decimals like the numeric column',
					'passed',
					0,
				],
				[
					'submission-file rules content disposition keeps an ASCII file name in both forms',
					'passed',
					0,
				],
				[
					'submission-file rules content disposition transliterates Vietnamese names for the ASCII fallback and keeps UTF-8 in filename*',
					'passed',
					1,
				],
				[
					'submission-file rules content disposition neutralises quotes and backslashes that would break the header',
					'passed',
					0,
				],
				[
					'submission-file rules content disposition still produces a usable name when the original is empty or unprintable',
					'passed',
					0,
				],
			],
		],
		[
			'generated-question.parser.spec.ts',
			[
				[
					tr(
						'parseGeneratedQuestions giữ câu đúng luật, bỏ câu sai luật',
						'parseGeneratedQuestions keeps valid questions and discards invalid ones',
					),
					'passed',
					1,
				],
				[
					tr(
						'parseGeneratedQuestions nhận mảng trần, bỏ rào ```json và giới hạn số câu',
						'parseGeneratedQuestions accepts bare arrays, strips JSON fences and limits question count',
					),
					'passed',
					0,
				],
				[
					tr(
						'parseGeneratedQuestions JSON hỏng hoặc rỗng trả mảng rỗng',
						'parseGeneratedQuestions returns an empty array for invalid or empty JSON',
					),
					'passed',
					0,
				],
			],
		],
		[
			'catalog-ref.spec.ts',
			[
				[
					tr(
						'catalog-ref dựng và tách khoá kỹ năng',
						'catalog-ref builds and parses skill keys',
					),
					'passed',
					0,
				],
				[
					tr(
						'catalog-ref từ chối khoá sai định dạng',
						'catalog-ref rejects malformed keys',
					),
					'passed',
					0,
				],
				[
					tr(
						'catalog-ref so sánh phiên bản theo số, không theo chuỗi',
						'catalog-ref compares versions numerically',
					),
					'passed',
					0,
				],
				[
					tr(
						'catalog-ref chọn bản hiện hành theo học kỳ áp dụng rồi tới số phiên bản',
						'catalog-ref selects the current version by effective semester and version number',
					),
					'passed',
					1,
				],
			],
		],
		[
			'submission-file-token.spec.ts',
			[
				[
					'submission file view token accepts a freshly signed token',
					'passed',
					4,
				],
				[
					'submission file view token rejects a token once its expiry has passed',
					'passed',
					0,
				],
				[
					'submission file view token rejects a token issued for another file',
					'passed',
					0,
				],
				[
					'submission file view token rejects a token signed with a different secret',
					'passed',
					1,
				],
				[
					'submission file view token rejects a tampered signature',
					'passed',
					0,
				],
				[
					'submission file view token returns false instead of throwing on malformed input',
					'passed',
					1,
				],
				[
					'submission file view token rejects a valid-looking expiry with a garbage signature',
					'passed',
					0,
				],
			],
		],
		[
			'upload-file-name.spec.ts',
			[
				[
					'decodeUploadFileName recovers a UTF-8 Vietnamese name that busboy decoded as latin1',
					'passed',
					0,
				],
				['decodeUploadFileName keeps an ASCII name untouched', 'passed', 1],
				[
					'decodeUploadFileName keeps a name that already contains real Unicode outside latin1',
					'passed',
					0,
				],
				[
					'decodeUploadFileName returns the original when the bytes are not valid UTF-8',
					'passed',
					0,
				],
				[
					'decodeUploadFileName handles empty and undefined-like input safely',
					'passed',
					0,
				],
			],
		],
	],
};
