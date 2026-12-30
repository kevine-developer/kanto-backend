import { Module } from '@nestjs/common';
import { UserQuizService } from './user-quiz.service.js';
import { UserQuizController } from './user-quiz.controller.js';
import { AuthModule } from '../auth/auth.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ProgressionModule } from '../progression/progression.module.js';
import { PlayerChallengeModule } from '../games/player-challenge/player-challenge.module.js';

@Module({
  imports: [
    AuthModule,
    NotificationsModule,
    ProgressionModule,
    PlayerChallengeModule,
  ],
  controllers: [UserQuizController],
  providers: [UserQuizService],
  exports: [UserQuizService],
})
export class UserQuizModule {}
