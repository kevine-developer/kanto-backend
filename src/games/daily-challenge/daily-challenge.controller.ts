import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { DailyChallengeService } from './daily-challenge.service.js';
import { SubmitDailyAnswerDto } from './dto/daily-challenge.dto.js';
import {
  AuthGuard,
  OptionalAuth,
  Session,
  type UserSession,
} from '../../auth/index.js';

@Controller('games/daily-challenge')
@UseGuards(AuthGuard)
@OptionalAuth()
export class DailyChallengeController {
  constructor(private readonly dailyChallengeService: DailyChallengeService) {}

  @Get()
  getDailyChallenge(
    @Query('date') date?: string,
    @Query('tz') tz?: string,
    @Session() session?: UserSession,
  ) {
    const userId = session?.user?.id;
    return this.dailyChallengeService.getDailyChallenge(date, userId, tz);
  }

  @Post('answer')
  submitAnswer(
    @Body() dto: SubmitDailyAnswerDto,
    @Query('tz') tz?: string,
    @Session() session?: UserSession,
  ) {
    const userId = session?.user?.id;
    return this.dailyChallengeService.submitAnswer(
      userId,
      dto,
      dto.timezone || tz,
    );
  }

  @Get('history')
  getHistory(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('tz') tz?: string,
    @Session() session?: UserSession,
  ) {
    const userId = session?.user?.id;
    const parsedPage = Math.max(1, parseInt(page || '1', 10) || 1);
    const parsedLimit = Math.min(
      50,
      Math.max(1, parseInt(limit || '20', 10) || 20),
    );
    return this.dailyChallengeService.getHistory(
      userId,
      parsedPage,
      parsedLimit,
      tz,
    );
  }
}
