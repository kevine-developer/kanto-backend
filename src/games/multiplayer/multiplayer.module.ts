import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RedisModule } from '../../redis/redis.module.js';
import { NotificationsModule } from '../../notifications/notifications.module.js';
import { UserQuizModule } from '../../user-quiz/user-quiz.module.js';
import { PresenceModule } from '../../presence/presence.module.js';
import { PlayerChallengeModule } from '../player-challenge/player-challenge.module.js';
import { MultiplayerController } from './multiplayer.controller.js';
import { MultiplayerService } from './multiplayer.service.js';
import { MultiplayerExpirationScheduler } from './multiplayer-expiration.scheduler.js';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    PresenceModule,
    PlayerChallengeModule,
    forwardRef(() => NotificationsModule),
    forwardRef(() => UserQuizModule),
  ],
  controllers: [MultiplayerController],
  providers: [MultiplayerService, MultiplayerExpirationScheduler],
  exports: [MultiplayerService, MultiplayerExpirationScheduler],
})
export class MultiplayerModule {}
