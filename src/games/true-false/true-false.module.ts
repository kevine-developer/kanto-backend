import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RedisModule } from '../../redis/redis.module.js';
import { AdminTrueFalseController } from './admin-true-false.controller.js';
import { TrueFalseController } from './true-false.controller.js';
import { TrueFalseService } from './true-false.service.js';
import { ProgressionModule } from '../../progression/progression.module.js';
import { PlayerChallengeModule } from '../player-challenge/player-challenge.module.js';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    ProgressionModule,
    PlayerChallengeModule,
  ],
  controllers: [TrueFalseController, AdminTrueFalseController],
  providers: [TrueFalseService],
  exports: [TrueFalseService],
})
export class TrueFalseModule {}
