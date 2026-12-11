import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearningEvent } from './entities/learning-event.entity';
import { LearningActivityService } from './learning-activity.service';

/** Ghi nhật ký hành vi (`learning_events`); dùng bởi `LessonModule` và `ExerciseModule`. */
@Module({
	imports: [TypeOrmModule.forFeature([LearningEvent])],
	providers: [LearningActivityService],
	exports: [LearningActivityService],
})
export class LearningActivityModule {}
