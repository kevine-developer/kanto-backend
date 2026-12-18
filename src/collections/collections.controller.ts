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
import { CollectionsService } from './collections.service.js';
import {
  AuthGuard,
  OptionalAuth,
  Session,
  type UserSession,
} from '../auth/index.js';
import { TargetContentType } from '../../generated/prisma/client.js';
import {
  AddCollectionItemDto,
  CreateUserCollectionDto,
  ToggleUniversalFavoriteDto,
  UpdateUserCollectionDto,
} from './dto/collections.dto.js';

@Controller()
export class CollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  @Post('favorites/toggle')
  @UseGuards(AuthGuard)
  toggleFavorite(
    @Body() dto: ToggleUniversalFavoriteDto,
    @Session() session: UserSession,
  ) {
    return this.collectionsService.toggleFavorite(session.user.id, dto);
  }

  @Get('favorites/check')
  @UseGuards(AuthGuard)
  checkFavorite(
    @Query('targetType') targetType: TargetContentType,
    @Query('targetId') targetId: string,
    @Session() session: UserSession,
  ) {
    return this.collectionsService.checkFavorite(
      session.user.id,
      targetType,
      targetId,
    );
  }

  @Get('collections')
  @UseGuards(AuthGuard)
  getMyCollections(@Session() session: UserSession) {
    return this.collectionsService.getMyCollections(session.user.id);
  }

  @Post('collections')
  @UseGuards(AuthGuard)
  createCollection(
    @Body() dto: CreateUserCollectionDto,
    @Session() session: UserSession,
  ) {
    return this.collectionsService.createCollection(session.user.id, dto);
  }

  @Get('collections/:id')
  @UseGuards(AuthGuard)
  @OptionalAuth()
  getCollectionDetail(
    @Param('id') id: string,
    @Session() session?: UserSession,
  ) {
    return this.collectionsService.getCollectionDetail(id, session?.user?.id);
  }

  @Patch('collections/:id')
  @UseGuards(AuthGuard)
  updateCollection(
    @Param('id') id: string,
    @Body() dto: UpdateUserCollectionDto,
    @Session() session: UserSession,
  ) {
    return this.collectionsService.updateCollection(session.user.id, id, dto);
  }

  @Delete('collections/:id')
  @UseGuards(AuthGuard)
  deleteCollection(@Param('id') id: string, @Session() session: UserSession) {
    return this.collectionsService.deleteCollection(session.user.id, id);
  }

  @Post('collections/:id/items')
  @UseGuards(AuthGuard)
  addItem(
    @Param('id') id: string,
    @Body() dto: AddCollectionItemDto,
    @Session() session: UserSession,
  ) {
    return this.collectionsService.addItemToCollection(
      session.user.id,
      id,
      dto,
    );
  }

  @Delete('collections/:id/items/:itemId')
  @UseGuards(AuthGuard)
  removeItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Session() session: UserSession,
  ) {
    return this.collectionsService.removeItemFromCollection(
      session.user.id,
      id,
      itemId,
    );
  }
}
