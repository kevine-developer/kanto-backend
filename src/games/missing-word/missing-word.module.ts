import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { ProgressionModule } from '../../progression/progression.module.js';
import { PlayerChallengeModule } from '../player-challenge/player-challenge.module.js';
import { MissingWordService } from './missing-word.service.js';
import { MissingWordController } from './missing-word.controller.js';
import { AdminMissingWordController } from './admin-missing-word.controller.js';

@Module({
  imports: [PrismaModule, ProgressionModule, PlayerChallengeModule],
  controllers: [MissingWordController, AdminMissingWordController],
  providers: [MissingWordService],
  exports: [MissingWordService],
})
export class MissingWordModule {}
