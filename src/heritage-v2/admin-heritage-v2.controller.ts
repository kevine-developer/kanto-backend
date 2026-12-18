import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Roles, Session, type UserSession } from '../auth/index.js';
import { HeritageV2Service } from './heritage-v2.service.js';
import {
  CreateHeritageCategoryDto,
  CreateHeritageEntryDto,
  CreateHeritageRelationDto,
  CreateSourceDto,
  LinkEntrySourceInputDto,
  LinkHeritageLearningDto,
  SetHeritageTranslationStatusDto,
  UpdateHeritageCategoryDto,
  UpdateHeritageEntryDto,
  UpdateSourceDto,
  UpsertHeritageTranslationDto,
} from './dto/heritage-v2.dto.js';
import { ContentLocale, HeritagePole } from '../../generated/prisma/client.js';

@Controller('admin/heritage-v2')
@UseGuards(AuthGuard)
@Roles(['ADMIN', 'admin'])
export class AdminHeritageV2Controller {
  constructor(private readonly heritageService: HeritageV2Service) {}

  @Get('overview')
  getOverview() {
    return this.heritageService.getAdminOverview();
  }

  @Get('entries')
  getAdminEntries(
    @Query('pole') pole?: HeritagePole,
    @Query('categoryId') categoryId?: string,
    @Query('epistemicStatus') epistemicStatus?: string,
    @Query('q') q?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.heritageService.getAdminEntries({
      pole,
      categoryId,
      epistemicStatus,
      q,
      page,
      limit,
    });
  }

  @Get('entries/:id')
  getAdminEntryById(@Param('id') id: string) {
    return this.heritageService.getAdminEntryById(id);
  }

  @Post('categories')
  createCategory(@Body() dto: CreateHeritageCategoryDto) {
    return this.heritageService.createCategory(dto);
  }

  @Patch('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateHeritageCategoryDto,
  ) {
    return this.heritageService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.heritageService.deleteCategory(id);
  }

  @Post('entries')
  createEntry(
    @Body() dto: CreateHeritageEntryDto,
    @Session() session: UserSession,
  ) {
    return this.heritageService.createEntry(dto, session.user.id);
  }

  @Patch('entries/:id')
  updateEntry(@Param('id') id: string, @Body() dto: UpdateHeritageEntryDto) {
    return this.heritageService.updateEntry(id, dto);
  }

  @Delete('entries/:id')
  deleteEntry(@Param('id') id: string) {
    return this.heritageService.deleteEntry(id);
  }

  private parseLocale(raw: string): ContentLocale {
    const clean = raw.trim().toUpperCase();
    if (clean === 'FR') return ContentLocale.FR;
    if (clean === 'MG') return ContentLocale.MG;
    throw new BadRequestException(
      `Locale invalide « ${raw} ». Utilisez FR ou MG.`,
    );
  }

  @Put('entries/:id/translations/:locale')
  upsertTranslation(
    @Param('id') id: string,
    @Param('locale') locale: string,
    @Body() dto: UpsertHeritageTranslationDto,
    @Session() session: UserSession,
  ) {
    return this.heritageService.upsertTranslation(
      id,
      this.parseLocale(locale),
      dto,
      session.user.id,
    );
  }

  @Patch('entries/:id/translations/:locale/status')
  setTranslationStatus(
    @Param('id') id: string,
    @Param('locale') locale: string,
    @Body() dto: SetHeritageTranslationStatusDto,
    @Session() session: UserSession,
  ) {
    return this.heritageService.setTranslationStatus(
      id,
      this.parseLocale(locale),
      dto.status,
      session.user.id,
    );
  }

  @Post('entries/:id/sources')
  linkSource(
    @Param('id') entryId: string,
    @Body() dto: LinkEntrySourceInputDto,
  ) {
    return this.heritageService.linkEntrySource(entryId, dto);
  }

  @Delete('entries/:id/sources/:sourceId')
  unlinkSource(
    @Param('id') entryId: string,
    @Param('sourceId') sourceId: string,
  ) {
    return this.heritageService.unlinkEntrySource(entryId, sourceId);
  }

  @Post('relations')
  createRelation(@Body() dto: CreateHeritageRelationDto) {
    return this.heritageService.createRelation(dto);
  }

  @Delete('relations/:id')
  deleteRelation(@Param('id') id: string) {
    return this.heritageService.deleteRelation(id);
  }

  @Post('entries/:id/learning-links')
  linkLesson(
    @Param('id') entryId: string,
    @Body() dto: LinkHeritageLearningDto,
  ) {
    return this.heritageService.linkLearningLesson(entryId, dto);
  }

  @Delete('entries/:id/learning-links/:lessonId')
  unlinkLesson(
    @Param('id') entryId: string,
    @Param('lessonId') lessonId: string,
  ) {
    return this.heritageService.unlinkLearningLesson(entryId, lessonId);
  }

  @Get('sources')
  getSources(@Query('q') q?: string) {
    return this.heritageService.getPublicSources(q);
  }

  @Post('sources')
  createSource(@Body() dto: CreateSourceDto) {
    return this.heritageService.createSource(dto);
  }

  @Patch('sources/:id')
  updateSource(@Param('id') id: string, @Body() dto: UpdateSourceDto) {
    return this.heritageService.updateSource(id, dto);
  }

  @Delete('sources/:id')
  deleteSource(@Param('id') id: string) {
    return this.heritageService.deleteSource(id);
  }
}
