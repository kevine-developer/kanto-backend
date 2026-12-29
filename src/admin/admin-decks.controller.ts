import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Roles, Session, type UserSession } from '../auth/index.js';
import { UserQuizService } from '../user-quiz/user-quiz.service.js';
import { VerifyDeckDto } from '../user-quiz/dto/user-quiz.dto.js';

@Controller('admin/decks')
@UseGuards(AuthGuard)
@Roles(['ADMIN', 'admin'])
export class AdminDecksController {
  constructor(private readonly userQuizService: UserQuizService) {}

  @Get()
  async getAdminDecks(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('filter') filter?: 'all' | 'verified' | 'unverified' | 'reported',
  ) {
    const safeSkip = Math.max(0, parseInt(skip || '0', 10) || 0);
    const safeTake = Math.min(
      100,
      Math.max(1, parseInt(take || '20', 10) || 20),
    );
    return this.userQuizService.getAdminDecks(
      safeSkip,
      safeTake,
      filter || 'all',
    );
  }

  @Patch(':id/verify')
  async verifyDeck(
    @Param('id') id: string,
    @Body() body: VerifyDeckDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.verifyDeck(id, body.verified, session.user.id);
  }
}
