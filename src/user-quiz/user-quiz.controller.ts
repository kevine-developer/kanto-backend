import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Session, type UserSession } from '../auth/index.js';
import { UserQuizService } from './user-quiz.service.js';
import {
  CreateUserQuestionDto,
  CreateUserQuizSetDto,
  RecordPlayDto,
  ReportDeckDto,
  UpdateUserQuestionDto,
  UpdateUserQuizSetDto,
  UploadDeckImageDto,
} from './dto/user-quiz.dto.js';

@Controller('user-quiz')
export class UserQuizController {
  constructor(private readonly userQuizService: UserQuizService) {}

  @Post()
  @UseGuards(AuthGuard)
  async createQuizSet(
    @Body() dto: CreateUserQuizSetDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.createQuizSet(session.user.id, dto);
  }

  @Post('upload-image')
  @UseGuards(AuthGuard)
  async uploadImage(
    @Body() body: UploadDeckImageDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.uploadDeckImage(
      session.user.id,
      body.imageBase64,
      body.fileName,
    );
  }

  @Get('my-sets')
  @UseGuards(AuthGuard)
  async getMyQuizSets(@Session() session: UserSession) {
    return this.userQuizService.getMyQuizSets(session.user.id);
  }

  @Get('my-played-decks')
  @UseGuards(AuthGuard)
  async getMyPlayedDecks(@Session() session: UserSession) {
    return this.userQuizService.getMyPlayedDecks(session.user.id);
  }

  @Get('explore')
  @UseGuards(AuthGuard)
  async getPublicQuizSets(
    @Session() session: UserSession,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('search') search?: string,
    @Query('sort') sort?: 'recent' | 'popular',
    @Query('category') category?: string,
  ) {
    const safeSkip = Math.max(0, parseInt(skip || '0', 10) || 0);
    const safeTake = Math.min(
      50,
      Math.max(1, parseInt(take || '20', 10) || 20),
    );
    return this.userQuizService.getPublicQuizSets(
      safeSkip,
      safeTake,
      search,
      sort,
      category,
      session.user.id,
    );
  }

  @Post(':id/report')
  @UseGuards(AuthGuard)
  async reportDeck(
    @Param('id') id: string,
    @Body() body: ReportDeckDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.reportDeck(session.user.id, id, body);
  }

  @Post(':id/record-play')
  @UseGuards(AuthGuard)
  async recordPlay(
    @Param('id') id: string,
    @Session() session: UserSession,
    @Body() body?: RecordPlayDto,
  ) {
    return this.userQuizService.recordPlay(id, session.user.id, body);
  }

  @Get(':id/play')
  @UseGuards(AuthGuard)
  async getQuizSetForPlay(
    @Param('id') id: string,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.getQuizSetForPlay(id, session.user.id);
  }

  @Get(':id/stats')
  @UseGuards(AuthGuard)
  async getDeckStats(@Param('id') id: string, @Session() session: UserSession) {
    return this.userQuizService.getDeckStats(session.user.id, id);
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  async getQuizSetById(
    @Param('id') id: string,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.getQuizSetById(id, session.user.id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  async updateQuizSet(
    @Param('id') id: string,
    @Body() dto: UpdateUserQuizSetDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.updateQuizSet(session.user.id, id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async deleteQuizSet(
    @Param('id') id: string,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.deleteQuizSet(session.user.id, id);
  }

  @Post(':id/questions')
  @UseGuards(AuthGuard)
  async addQuestion(
    @Param('id') setId: string,
    @Body() dto: CreateUserQuestionDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.addQuestion(session.user.id, setId, dto);
  }

  @Patch('questions/:questionId')
  @UseGuards(AuthGuard)
  async updateQuestion(
    @Param('questionId') questionId: string,
    @Body() dto: UpdateUserQuestionDto,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.updateQuestion(
      session.user.id,
      questionId,
      dto,
    );
  }

  @Delete('questions/:questionId')
  @UseGuards(AuthGuard)
  async deleteQuestion(
    @Param('questionId') questionId: string,
    @Session() session: UserSession,
  ) {
    return this.userQuizService.deleteQuestion(session.user.id, questionId);
  }
}
