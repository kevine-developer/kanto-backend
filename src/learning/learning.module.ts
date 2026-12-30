import { Module } from '@nestjs/common';
import { LearningController } from './learning.controller.js';
import { AdminLearningController } from './admin-learning.controller.js';
import { LearningService } from './learning.service.js';
import { PlayerChallengeModule } from '../games/player-challenge/player-challenge.module.js';

@Module({
  imports: [PlayerChallengeModule],
  controllers: [LearningController, AdminLearningController],
  providers: [LearningService],
  exports: [LearningService],
})
export class LearningModule {}
