import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RedisModule } from '../../redis/redis.module.js';
import { PlayerChallengeController } from './player-challenge.controller.js';
import { PlayerChallengeService } from './player-challenge.service.js';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [PlayerChallengeController],
  providers: [PlayerChallengeService],
  exports: [PlayerChallengeService],
})
export class PlayerChallengeModule {}
