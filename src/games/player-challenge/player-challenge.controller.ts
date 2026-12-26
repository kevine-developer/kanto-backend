import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AuthGuard,
  OptionalAuth,
  Session,
  type UserSession,
} from '../../auth/index.js';
import { PlayerChallengeService } from './player-challenge.service.js';
import { ReportPlayerChallengeProgressDto } from './dto/player-challenge.dto.js';

@Controller('games/player-challenges')
@UseGuards(AuthGuard)
@OptionalAuth()
export class PlayerChallengeController {
  constructor(
    private readonly playerChallengeService: PlayerChallengeService,
  ) {}

  @Get()
  getOverview(@Query('tz') tz?: string, @Session() session?: UserSession) {
    return this.playerChallengeService.getOverview(session?.user?.id, tz);
  }

  @Post('progress')
  reportProgress(
    @Body() dto: ReportPlayerChallengeProgressDto,
    @Session() session?: UserSession,
  ) {
    return this.playerChallengeService.reportProgress(session?.user?.id, dto);
  }

  @Post(':id/claim')
  claimReward(@Param('id') id: string, @Session() session?: UserSession) {
    return this.playerChallengeService.claimReward(session?.user?.id, id);
  }

  @Get('history')
  getHistory(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Session() session?: UserSession,
  ) {
    const parsedPage = Math.max(1, parseInt(page || '1', 10) || 1);
    const parsedLimit = Math.min(
      50,
      Math.max(1, parseInt(limit || '20', 10) || 20),
    );
    return this.playerChallengeService.getHistory(
      session?.user?.id,
      parsedPage,
      parsedLimit,
    );
  }
}
