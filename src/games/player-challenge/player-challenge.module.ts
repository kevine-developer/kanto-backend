import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { PlayerChallengeController } from './player-challenge.controller.js';
import { PlayerChallengeService } from './player-challenge.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [PlayerChallengeController],
  providers: [PlayerChallengeService],
  exports: [PlayerChallengeService],
})
export class PlayerChallengeModule {}
