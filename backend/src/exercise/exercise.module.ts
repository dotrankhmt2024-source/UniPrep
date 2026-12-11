import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogLearningModule } from '../catalog-learning/catalog-learning.module';
import { CourseModule } from '../course/course.module';
import { LearningActivityModule } from '../learning-activity/learning-activity.module';
import { NotificationModule } from '../notification/notification.module';
import { Enrollment } from '../course/entities/enrollment.entity';
import { Course } from '../course/entities/course.entity';
import { Quiz } from './entities/quiz.entity';
import { QuizQuestion } from './entities/quiz-question.entity';
import { QuizOption } from './entities/quiz-option.entity';
import { Submission } from './entities/submission.entity';
import { SubmissionAnswer } from './entities/submission-answer.entity';
import { SubmissionFile } from './entities/submission-file.entity';
import { ExerciseController } from './exercise.controller';
import { ExerciseService } from './exercise.service';

@Module({
	imports: [
		CourseModule,
		NotificationModule,
		CatalogLearningModule,
		LearningActivityModule,
		TypeOrmModule.forFeature([
			Course,
			Enrollment,
			Quiz,
			QuizQuestion,
			QuizOption,
			Submission,
			SubmissionAnswer,
			SubmissionFile,
		]),
	],
	controllers: [ExerciseController],
	providers: [ExerciseService],
})
export class ExerciseModule {}
