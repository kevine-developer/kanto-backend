import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { HeritageV2Service } from './heritage-v2.service.js';
import { QueryHeritageEntriesDto } from './dto/heritage-v2.dto.js';
import { HeritagePole } from '../../generated/prisma/client.js';
import {
  AuthGuard,
  OptionalAuth,
  Session,
  type UserSession,
} from '../auth/index.js';

@Controller('heritage-v2')
export class HeritageV2Controller {
  constructor(private readonly heritageService: HeritageV2Service) {}

  @Get('poles')
  getPolesSummary(@Query('lang') lang?: string) {
    return this.heritageService.getPolesSummary(lang);
  }

  @Get('categories')
  getCategories(
    @Query('pole') pole?: HeritagePole,
    @Query('lang') lang?: string,
  ) {
    return this.heritageService.getCategories(pole, lang);
  }

  @Get('entries')
  getEntries(@Query() query: QueryHeritageEntriesDto) {
    return this.heritageService.getEntries(query);
  }

  @Get('timeline')
  getTimeline(
    @Query() query: QueryHeritageEntriesDto,
    @Query('stepYears') stepYears?: string,
  ) {
    const parsedStep = stepYears ? Number(stepYears) : 50;
    return this.heritageService.getTimelineBuckets(
      query,
      Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : 50,
    );
  }

  @Get('daily')
  getDailyDiscovery(@Query('lang') lang?: string) {
    return this.heritageService.getDailyDiscovery(lang);
  }

  @Get('regions')
  getRegions(
    @Query('provinceCode') provinceCode?: string,
    @Query('lang') lang?: string,
  ) {
    return this.heritageService.getRegionsAndAtlas(provinceCode, lang);
  }

  @Get('sources')
  getSources(@Query('q') search?: string) {
    return this.heritageService.getPublicSources(search);
  }

  @Get('entries/:slugOrId/quizzes')
  getEntryQuizzes(@Param('slugOrId') slugOrId: string) {
    return this.heritageService.getEntryQuizzes(slugOrId);
  }

  @Get('entries/:slugOrId')
  @UseGuards(AuthGuard)
  @OptionalAuth()
  getEntryDetail(
    @Param('slugOrId') slugOrId: string,
    @Query('lang') lang?: string,
    @Session() session?: UserSession,
  ) {
    return this.heritageService.getEntryBySlugOrId(
      slugOrId,
      lang,
      session?.user?.id,
    );
  }

  @Post('entries/:slugOrId/view')
  @UseGuards(AuthGuard)
  @OptionalAuth()
  trackView(
    @Param('slugOrId') slugOrId: string,
    @Session() session?: UserSession,
  ) {
    return this.heritageService.trackView(slugOrId, session?.user?.id);
  }

  @Post('entries/:slugOrId/like')
  @UseGuards(AuthGuard)
  toggleLike(
    @Param('slugOrId') slugOrId: string,
    @Session() session: UserSession,
  ) {
    return this.heritageService.toggleLike(slugOrId, session.user.id);
  }
}
