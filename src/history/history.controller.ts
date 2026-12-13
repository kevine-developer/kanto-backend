import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { HistoryService } from './history.service.js';
import { HistoryChronologyQueryDto, ReportHistoryDto } from './dto/history.dto.js';
import { AuthGuard, Session, type UserSession } from '../auth/index.js';
import { Throttle } from '@nestjs/throttler';

@Controller('history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  // 0. Configuration chronologique des frises (10 ans Présidents, 20 ans autres)
  @Get('timeline-config')
  getTimelineConfig() {
    return this.historyService.getTimelineConfig();
  }

  // 1. Thèmes & Leçons
  @Get('lessons')
  getLessons() {
    return this.historyService.getLessons(false);
  }

  @Get('lessons/:id')
  getLessonById(@Param('id') id: string) {
    return this.historyService.getLessonById(id);
  }

  // 2. Présidents
  @Get('presidents')
  getPresidents(@Query() query: HistoryChronologyQueryDto) {
    return this.historyService.getPresidents(false, query);
  }

  @Get('presidents/:id')
  getPresidentById(@Param('id') id: string) {
    return this.historyService.getPresidentById(id);
  }

  // 3. Billets
  @Get('banknote-series')
  getBanknoteSeries() {
    return this.historyService.getBanknoteSeries();
  }

  @Get('banknotes')
  getBanknotes(@Query() query: HistoryChronologyQueryDto) {
    return this.historyService.getBanknotes(false, query);
  }

  @Get('banknotes/:id')
  getBanknoteById(@Param('id') id: string) {
    return this.historyService.getBanknoteById(id);
  }

  // 4. Blasons Provinces
  @Get('provinces')
  getProvinces() {
    return this.historyService.getProvinces(false);
  }

  @Get('provinces/:id')
  getProvinceById(@Param('id') id: string) {
    return this.historyService.getProvinceById(id);
  }

  // 5. Nature & Emblèmes
  @Get('nature')
  getNatureEmblems() {
    return this.historyService.getNatureEmblems(false);
  }

  @Get('nature/:id')
  getNatureEmblemById(@Param('id') id: string) {
    return this.historyService.getNatureEmblemById(id);
  }

  // 6. Dates Historiques
  @Get('dates')
  getHistoryDates(@Query() query: HistoryChronologyQueryDto) {
    return this.historyService.getHistoryDates(false, query);
  }

  @Get('dates/:id')
  getHistoryDateById(@Param('id') id: string) {
    return this.historyService.getHistoryDateById(id);
  }

  // 7. Emblèmes & Sceaux d'État
  @Get('national-emblems')
  getNationalEmblems(@Query() query: HistoryChronologyQueryDto) {
    return this.historyService.getNationalEmblems(false, query);
  }

  @Get('national-emblems/:id')
  getNationalEmblemById(@Param('id') id: string) {
    return this.historyService.getNationalEmblemById(id);
  }

  // 8. Engagement & Vues
  @Post(':entity/:id/view')
  recordView(@Param('entity') entity: string, @Param('id') id: string) {
    return this.historyService.recordView(entity, id);
  }

  // 9. Signalement d'une erreur ou amélioration
  @Post('report')
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  reportHistory(
    @Body() body: ReportHistoryDto,
    @Session() session: UserSession,
  ) {
    return this.historyService.reportHistory(body, session.user.id);
  }
}
