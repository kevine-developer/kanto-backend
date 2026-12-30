import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RedisModule } from '../../redis/redis.module.js';
import { RiddleService } from './riddle.service.js';
import { RiddleController } from './riddle.controller.js';
import { ProgressionModule } from '../../progression/progression.module.js';
import { PlayerChallengeModule } from '../player-challenge/player-challenge.module.js';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    ProgressionModule,
    PlayerChallengeModule,
  ],
  providers: [RiddleService],
  controllers: [RiddleController],
  exports: [RiddleService],
})
export class RiddleModule {}
