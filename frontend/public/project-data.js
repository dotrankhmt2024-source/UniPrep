const snapshot = {
	groups: [
		[
			'Identity & Access',
			[
				['users', '||--o{', 'refresh_tokens'],
				['users', '||--o{', 'password_reset_tokens'],
				['users', '||--o{', 'audit_logs'],
			],
		],
		[
			'Course & Content',
			[
				['users', '||--o{', 'courses'],
				['categories', '||--o{', 'categories'],
				['categories', '||--o{', 'courses'],
				['courses', '||--o{', 'course_instructors'],
				['users', '||--o{', 'course_instructors'],
				['courses', '||--o{', 'cohorts'],
				['cohorts', '||--o{', 'course_instructors'],
				['courses', '||--o{', 'course_prerequisites'],
				['courses', '||--o{', 'course_sections'],
				['course_sections', '||--o{', 'lessons'],
				['courses', '||--o{', 'lessons'],
				['lessons', '||--o{', 'lesson_materials'],
			],
		],
		[
			'Learning & Assessment',
			[
				['users', '||--o{', 'enrollments'],
				['courses', '||--o{', 'enrollments'],
				['cohorts', '||--o{', 'enrollments'],
				['enrollments', '||--o{', 'lesson_progress'],
				['lessons', '||--o{', 'lesson_progress'],
				['courses', '||--o{', 'quizzes'],
				['lessons', '||--o{', 'quizzes'],
				['quizzes', '||--o{', 'quiz_questions'],
				['quiz_questions', '||--o{', 'quiz_options'],
				['quizzes', '||--o{', 'submissions'],
				['users', '||--o{', 'submissions'],
				['enrollments', '||--o{', 'submissions'],
				['submissions', '||--o{', 'submission_answers'],
				['quiz_questions', '||--o{', 'submission_answers'],
				['courses', '||--o{', 'discussion_threads'],
				['lessons', '||--o{', 'discussion_threads'],
				['users', '||--o{', 'discussion_threads'],
				['discussion_threads', '||--o{', 'discussion_posts'],
				['discussion_posts', '||--o{', 'discussion_posts'],
				['users', '||--o{', 'content_reports'],
			],
		],
		[
			'Analytics & AI',
			[
				['users', '||--o{', 'learning_events'],
				['courses', '||--o{', 'learning_events'],
				['lessons', '||--o{', 'learning_events'],
				['quizzes', '||--o{', 'learning_events'],
				['enrollments', '||--o{', 'learning_events'],
				['model_versions', '||--o{', 'risk_predictions'],
				['users', '||--o{', 'risk_predictions'],
				['courses', '||--o{', 'risk_predictions'],
				['risk_predictions', '||--o{', 'risk_feature_contributions'],
				['ai_jobs', '||--o{', 'risk_predictions'],
				['model_versions', '||--o{', 'ai_jobs'],
				['users', '||--o{', 'daily_learning_stats'],
				['courses', '||--o{', 'course_analytics_snapshots'],
			],
		],
		[
			'Ops & Audit',
			[
				['users', '||--o{', 'interventions'],
				['courses', '||--o{', 'interventions'],
				['risk_predictions', '||--o{', 'interventions'],
				['enrollments', '||--o{', 'interventions'],
				['users', '||--o{', 'notifications'],
				['users', '||--o{', 'alert_settings'],
				['courses', '||--o{', 'alert_settings'],
				['users', '||--o{', 'audit_logs'],
			],
		],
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
					'AspEvaluatorService parses "dưới 50% hoặc trễ hạn" into progress and overdue criteria',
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
					'CatalogService không truyền version thì lấy bản hiện hành, và cache đề cương',
					'passed',
					2,
				],
				['CatalogService TTL = 0 thì luôn đọc lại nguồn', 'passed', 0],
				[
					'CatalogService báo 400 với mã môn/phiên bản sai và 404 khi không có',
					'passed',
					1,
				],
				['CatalogService tra kỹ năng theo khoá', 'passed', 2],
				[
					'CatalogService gom các phiên bản thành một dòng mỗi môn và trả tổng số môn',
					'passed',
					0,
				],
				['TtlCache hết hạn thì tải lại, lỗi thì không bị cache', 'passed', 4],
				['TtlCache giới hạn số mục, bỏ mục cũ nhất', 'passed', 0],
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
					'parseSessionText đọc chương có mục đánh số và bỏ khối thí nghiệm (định dạng CO1023)',
					'passed',
					1,
				],
				[
					'parseSessionText bỏ dòng "Kiểm tra giữa kỳ" đứng trước chương',
					'passed',
					0,
				],
				[
					'parseSessionText giữ mục con "++" và bỏ mục nhóm, bỏ "Bài tập" (định dạng CO2003)',
					'passed',
					0,
				],
				[
					'parseSessionText dòng thường sau các gạch đầu dòng mở chủ đề mới (định dạng CO2017)',
					'passed',
					0,
				],
				[
					'parseSessionText buổi chỉ có ôn tập không sinh chủ đề nào',
					'passed',
					1,
				],
				[
					'parseSessionText loại mục trùng tên và bỏ dấu câu thừa cuối dòng',
					'passed',
					0,
				],
				[
					'buildSkillGraph đánh khoá chủ đề/kỹ năng theo thứ tự buổi học, gắn chuẩn đầu ra',
					'passed',
					1,
				],
				[
					'buildSkillGraph nối chủ đề theo thứ tự và nối môn tiên quyết (trừ song hành) vào chủ đề đầu',
					'passed',
					1,
				],
				[
					'buildSkillGraph lấy trọng số và hình thức thi, bỏ trọng số null',
					'passed',
					0,
				],
				[
					'buildSkillGraph dùng tiếng Anh khi được yêu cầu, rơi về tiếng Việt nếu thiếu',
					'passed',
					1,
				],
				[
					'buildSkillGraph đề cương không có buổi học vẫn trả đồ thị rỗng hợp lệ',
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
					'parseGeneratedQuestions giữ câu đúng luật, bỏ câu sai luật',
					'passed',
					1,
				],
				[
					'parseGeneratedQuestions nhận mảng trần, bỏ rào ```json và giới hạn số câu',
					'passed',
					0,
				],
				[
					'parseGeneratedQuestions JSON hỏng hoặc rỗng trả mảng rỗng',
					'passed',
					0,
				],
			],
		],
		[
			'catalog-ref.spec.ts',
			[
				['catalog-ref dựng và tách khoá kỹ năng', 'passed', 0],
				['catalog-ref từ chối khoá sai định dạng', 'passed', 0],
				[
					'catalog-ref so sánh phiên bản theo số, không theo chuỗi',
					'passed',
					0,
				],
				[
					'catalog-ref chọn bản hiện hành theo học kỳ áp dụng rồi tới số phiên bản',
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
