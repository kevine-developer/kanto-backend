import { Module } from '@nestjs/common';
import { CitationsController } from './citations.controller.js';
import { CitationsService } from './citations.service.js';
import { PlayerChallengeModule } from '../games/player-challenge/player-challenge.module.js';

@Module({
  imports: [PlayerChallengeModule],
  controllers: [CitationsController],
  providers: [CitationsService],
  exports: [CitationsService],
})
export class CitationsModule {}
