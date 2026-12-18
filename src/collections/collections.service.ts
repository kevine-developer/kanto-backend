import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { TargetContentType } from '../../generated/prisma/client.js';
import {
  AddCollectionItemDto,
  CreateUserCollectionDto,
  ToggleUniversalFavoriteDto,
  UpdateUserCollectionDto,
} from './dto/collections.dto.js';

@Injectable()
export class CollectionsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ajoute ou retire un favori de façon unifiée tout en maintenant la rétrocompatibilité
   * des colonnes FK dédiées existantes (`itemId`, `conteId`, `heritageEntryId`, etc.).
   */
  async toggleFavorite(userId: string, dto: ToggleUniversalFavoriteDto) {
    const { targetType, targetId } = dto;

    const legacyFieldMap: Partial<Record<TargetContentType, string>> = {
      HERITAGE_ENTRY: 'heritageEntryId',
      ITEM: 'itemId',
      CONTE: 'conteId',
      KABARY: 'kabaryId',
      POESIE: 'poesieId',
      RECITATION: 'recitationId',
      CITATION: 'citationId',
    };

    const fkField = legacyFieldMap[targetType];

    // Rechercher si déjà présent soit via FK spécifique soit via (targetType, targetId)
    const orClauses: Record<string, unknown>[] = [{ targetType, targetId }];
    if (fkField) {
      orClauses.push({ [fkField]: targetId });
    }

    const existing = await this.prisma.favorite.findFirst({
      where: {
        userId,
        OR: orClauses as any,
      },
    });

    if (existing) {
      await this.prisma.favorite.delete({ where: { id: existing.id } });
      return { favorited: false, targetType, targetId };
    }

    // Vérifier l'existence minimale de la cible pour éviter les orphelins FK
    if (targetType === TargetContentType.HERITAGE_ENTRY) {
      const exists = await this.prisma.heritageEntry.findUnique({
        where: { id: targetId },
        select: { id: true },
      });
      if (!exists) {
        throw new NotFoundException('Fiche patrimoniale introuvable');
      }
    }

    const createData: Record<string, unknown> = {
      userId,
      targetType,
      targetId,
    };
    if (fkField) {
      createData[fkField] = targetId;
    }

    await this.prisma.favorite.create({
      data: createData as any,
    });

    return { favorited: true, targetType, targetId };
  }

  async checkFavorite(
    userId: string,
    targetType: TargetContentType,
    targetId: string,
  ) {
    const legacyFieldMap: Partial<Record<TargetContentType, string>> = {
      HERITAGE_ENTRY: 'heritageEntryId',
      ITEM: 'itemId',
      CONTE: 'conteId',
      KABARY: 'kabaryId',
      POESIE: 'poesieId',
      RECITATION: 'recitationId',
      CITATION: 'citationId',
    };
    const fkField = legacyFieldMap[targetType];
    const orClauses: Record<string, unknown>[] = [{ targetType, targetId }];
    if (fkField) {
      orClauses.push({ [fkField]: targetId });
    }

    const found = await this.prisma.favorite.findFirst({
      where: { userId, OR: orClauses as any },
      select: { id: true },
    });

    return { favorited: Boolean(found) };
  }

  async getMyCollections(userId: string) {
    return this.prisma.userCollection.findMany({
      where: { userId },
      orderBy: [{ updatedAt: 'desc' }],
      include: {
        _count: { select: { items: true } },
        items: {
          take: 4,
          orderBy: { orderIndex: 'asc' },
          include: {
            heritageEntry: {
              select: {
                id: true,
                slug: true,
                imageUrl: true,
                translations: {
                  where: { status: 'PUBLISHED' },
                  select: { locale: true, title: true },
                },
              },
            },
          },
        },
      },
    });
  }

  async createCollection(userId: string, dto: CreateUserCollectionDto) {
    const shareSlug = dto.isPublic
      ? `col-${userId.slice(-4)}-${Date.now().toString(36)}`
      : null;

    return this.prisma.userCollection.create({
      data: {
        userId,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        isPublic: dto.isPublic ?? false,
        shareSlug,
      },
    });
  }

  async getCollectionDetail(collectionId: string, userId?: string) {
    const collection = await this.prisma.userCollection.findFirst({
      where: {
        OR: [{ id: collectionId }, { shareSlug: collectionId }],
      },
      include: {
        items: {
          orderBy: [{ orderIndex: 'asc' }, { addedAt: 'desc' }],
          include: {
            heritageEntry: {
              include: {
                category: true,
                translations: { where: { status: 'PUBLISHED' } },
              },
            },
          },
        },
      },
    });

    if (!collection) {
      throw new NotFoundException('Collection introuvable');
    }
    if (!collection.isPublic && collection.userId !== userId) {
      throw new ForbiddenException('Accès refusé à cette collection privée');
    }

    return collection;
  }

  async updateCollection(
    userId: string,
    collectionId: string,
    dto: UpdateUserCollectionDto,
  ) {
    const existing = await this.prisma.userCollection.findUnique({
      where: { id: collectionId },
    });
    if (!existing) throw new NotFoundException('Collection introuvable');
    if (existing.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que vos propres collections',
      );
    }

    return this.prisma.userCollection.update({
      where: { id: collectionId },
      data: {
        title: dto.title?.trim(),
        description: dto.description,
        isPublic: dto.isPublic,
        shareSlug:
          dto.isPublic && !existing.shareSlug
            ? `col-${userId.slice(-4)}-${Date.now().toString(36)}`
            : existing.shareSlug,
      },
    });
  }

  async deleteCollection(userId: string, collectionId: string) {
    const existing = await this.prisma.userCollection.findUnique({
      where: { id: collectionId },
    });
    if (!existing) throw new NotFoundException('Collection introuvable');
    if (existing.userId !== userId) {
      throw new ForbiddenException('Suppression non autorisée');
    }

    await this.prisma.userCollection.delete({ where: { id: collectionId } });
    return { success: true };
  }

  async addItemToCollection(
    userId: string,
    collectionId: string,
    dto: AddCollectionItemDto,
  ) {
    const existing = await this.prisma.userCollection.findUnique({
      where: { id: collectionId },
    });
    if (!existing) throw new NotFoundException('Collection introuvable');
    if (existing.userId !== userId) {
      throw new ForbiddenException('Modification non autorisée');
    }

    if (dto.targetType === TargetContentType.HERITAGE_ENTRY) {
      const entry = await this.prisma.heritageEntry.findUnique({
        where: { id: dto.targetId },
        select: { id: true },
      });
      if (!entry)
        throw new BadRequestException('Fiche patrimoniale introuvable');
    }

    return this.prisma.userCollectionItem.upsert({
      where: {
        collectionId_targetType_targetId: {
          collectionId,
          targetType: dto.targetType,
          targetId: dto.targetId,
        },
      },
      create: {
        collectionId,
        targetType: dto.targetType,
        targetId: dto.targetId,
        heritageEntryId:
          dto.targetType === TargetContentType.HERITAGE_ENTRY
            ? dto.targetId
            : null,
        note: dto.note,
        orderIndex: dto.orderIndex ?? 0,
      },
      update: {
        note: dto.note,
        orderIndex: dto.orderIndex ?? 0,
      },
    });
  }

  async removeItemFromCollection(
    userId: string,
    collectionId: string,
    itemId: string,
  ) {
    const existing = await this.prisma.userCollection.findUnique({
      where: { id: collectionId },
    });
    if (!existing) throw new NotFoundException('Collection introuvable');
    if (existing.userId !== userId) {
      throw new ForbiddenException('Suppression non autorisée');
    }

    await this.prisma.userCollectionItem.deleteMany({
      where: {
        collectionId,
        OR: [{ id: itemId }, { targetId: itemId }],
      },
    });
    return { success: true };
  }
}
