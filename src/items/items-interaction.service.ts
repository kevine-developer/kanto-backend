import {
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CACHE_KEYS } from '../common/constants/cache.constant.js';
import { ReportItemDto } from './dto/report-item.dto.js';
import { PlayerChallengeService } from '../games/player-challenge/player-challenge.service.js';

@Injectable()
export class ItemsInteractionService {
  private readonly logger = new Logger(ItemsInteractionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
  ) {}

  /**
   * Ajoute un like sur un item.
   */
  async like(id: string, userId: string) {
    if (!userId) {
      throw new NotFoundException(`Utilisateur non authentifié`);
    }

    const existing = await this.prisma.malagasyItem.findUnique({
      where: { id },
      select: { id: true, likesCount: true },
    });

    if (!existing) {
      this.logger.warn(
        `⚠️ [Items] Impossible de liker : élément "${id}" introuvable`,
      );
      throw new NotFoundException('Contenu introuvable ou retiré.');
    }

    // Vérifier si l'utilisateur a déjà liké
    const existingLike = await this.prisma.like.findUnique({
      where: {
        userId_itemId: {
          userId,
          itemId: id,
        },
      },
    });

    if (existingLike) {
      // Déjà liké, on retourne l'item tel quel
      return existing;
    }

    // Créer le like et incrémenter le compteur atomiquement via transaction
    const [, item] = await this.prisma.$transaction([
      this.prisma.like.create({
        data: {
          userId,
          itemId: id,
        },
      }),
      this.prisma.malagasyItem.update({
        where: { id },
        data: {
          likesCount: { increment: 1 },
        },
        select: { id: true, likesCount: true },
      }),
    ]);

    await this.redis.del([
      `${CACHE_KEYS.ITEMS_DETAIL_PREFIX}${id}`,
      `${CACHE_KEYS.ITEMS_DETAIL_PREFIX}${item.id}`,
    ]);
    await this.redis.delByPattern(CACHE_KEYS.ITEMS_LIST_PATTERN);

    this.logger.log(
      `❤️ [Items] Like ajouté sur ID ${id} par ${userId} (total: ${item.likesCount})`,
    );
    return item;
  }

  /**
   * Retire un like sur un item.
   */
  async unlike(id: string, userId: string) {
    if (!userId) {
      throw new NotFoundException(`Utilisateur non authentifié`);
    }

    const existing = await this.prisma.malagasyItem.findUnique({
      where: { id },
      select: { id: true, likesCount: true },
    });

    if (!existing) {
      this.logger.warn(
        `⚠️ [Items] Impossible de retirer le like : élément "${id}" introuvable`,
      );
      throw new NotFoundException('Contenu introuvable ou retiré.');
    }

    const existingLike = await this.prisma.like.findUnique({
      where: {
        userId_itemId: {
          userId,
          itemId: id,
        },
      },
    });

    if (!existingLike) {
      return existing; // Pas de like à retirer
    }

    const newCount = Math.max(0, existing.likesCount - 1);

    const [, item] = await this.prisma.$transaction([
      this.prisma.like.delete({
        where: { id: existingLike.id },
      }),
      this.prisma.malagasyItem.update({
        where: { id },
        data: { likesCount: newCount },
        select: { id: true, likesCount: true },
      }),
    ]);

    await this.redis.del([
      `${CACHE_KEYS.ITEMS_DETAIL_PREFIX}${id}`,
      `${CACHE_KEYS.ITEMS_DETAIL_PREFIX}${item.id}`,
    ]);
    await this.redis.delByPattern(CACHE_KEYS.ITEMS_LIST_PATTERN);

    this.logger.log(
      `💔 [Items] Unlike sur ID ${id} par ${userId} (total: ${item.likesCount})`,
    );
    return item;
  }

  async favorite(id: string, userId: string) {
    if (!userId) {
      throw new NotFoundException(`Utilisateur non authentifié`);
    }

    const existing = await this.prisma.malagasyItem.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Contenu introuvable ou retiré.');
    }

    const existingFavorite = await this.prisma.favorite.findUnique({
      where: {
        userId_itemId: {
          userId,
          itemId: id,
        },
      },
    });

    if (existingFavorite) {
      return { success: true };
    }

    await this.prisma.favorite.create({
      data: {
        userId,
        itemId: id,
      },
    });

    this.logger.log(
      `⭐ [Items] Ajout aux favoris de l'item ID ${id} par ${userId}`,
    );
    return { success: true };
  }

  async unfavorite(id: string, userId: string) {
    if (!userId) {
      throw new NotFoundException(`Utilisateur non authentifié`);
    }

    const existingFavorite = await this.prisma.favorite.findUnique({
      where: {
        userId_itemId: {
          userId,
          itemId: id,
        },
      },
    });

    if (existingFavorite) {
      await this.prisma.favorite.delete({
        where: { id: existingFavorite.id },
      });
      this.logger.log(
        `🗑️ [Items] Retrait des favoris de l'item ID ${id} par ${userId}`,
      );
    }

    return { success: true };
  }

  /**
   * Incrémente le compteur de vues d'un item (avec synchronisation atomique Redis).
   */
  async incrementView(id: string, userId?: string) {
    const existing = await this.prisma.malagasyItem.findUnique({
      where: { id },
      select: { id: true, slug: true, viewCount: true },
    });

    if (!existing) {
      this.logger.warn(
        `⚠️ [Items] Impossible d'incrémenter la vue : élément "${id}" introuvable`,
      );
      throw new NotFoundException('Contenu introuvable ou retiré.');
    }

    const redisViews = await this.redis.incr(`kanto:views:item:${id}`);

    const item = await this.prisma.malagasyItem.update({
      where: { id },
      data: {
        viewCount: { increment: 1 },
      },
      select: { id: true, slug: true, viewCount: true, likesCount: true },
    });

    await this.redis.del([
      `${CACHE_KEYS.ITEMS_DETAIL_PREFIX}${id}`,
      `${CACHE_KEYS.ITEMS_DETAIL_PREFIX}${existing.slug}`,
    ]);

    const finalViews =
      redisViews && redisViews > item.viewCount ? redisViews : item.viewCount;

    this.logger.log(
      `👁️ [Items] Vue incrémentée sur ID ${id} (total: ${finalViews})`,
    );

    if (userId && this.playerChallengeService) {
      await this.playerChallengeService.recordVerifiedProgress(userId, {
        actionType: 'proverb_read',
        eventId: `item_view:${id}`,
      });
    }

    return {
      id: item.id,
      viewCount: finalViews,
      likesCount: item.likesCount,
    };
  }

  /**
   * Enregistre un signalement pour un item.
   */
  async report(id: string, dto: ReportItemDto, userId?: string) {
    const existing = await this.prisma.malagasyItem.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      // Fallback de résilience : vérification si l'identifiant correspond à un Deck UGC communautaire
      const existingDeck = await this.prisma.userQuizSet.findUnique({
        where: { id },
        select: { id: true },
      });

      if (existingDeck) {
        const deckReasonMap: Record<string, any> = {
          translation: 'OTHER',
          spelling: 'SPELLING_GRAMMAR',
          meaning: 'WRONG_ANSWER',
          inappropriate: 'INAPPROPRIATE_CONTENT',
          WRONG_ANSWER: 'WRONG_ANSWER',
          INAPPROPRIATE_CONTENT: 'INAPPROPRIATE_CONTENT',
          PLAGIARISM: 'PLAGIARISM',
          SPELLING_GRAMMAR: 'SPELLING_GRAMMAR',
          other: 'OTHER',
        };
        const reason = (dto.reason && deckReasonMap[dto.reason]) || 'OTHER';
        const report = await this.prisma.contentReport.create({
          data: {
            quizSetId: id,
            userId: userId || null,
            reason,
            description: dto.description || null,
          },
        });
        this.logger.log(
          `🚩 [Items -> Deck Fallback] Signalement deck ID ${id} par utilisateur ${userId || 'anonyme'}`,
        );
        return { success: true, reportId: report.id };
      }

      throw new NotFoundException('Contenu introuvable ou retiré.');
    }

    await this.prisma.malagasyItem.update({
      where: { id },
      data: {
        reportCount: { increment: 1 },
      },
    });

    const reportReasonMap: Record<
      string,
      | 'TRANSLATION_ERROR'
      | 'TYPO'
      | 'INCORRECT_MEANING'
      | 'INAPPROPRIATE'
      | 'OTHER'
    > = {
      translation: 'TRANSLATION_ERROR',
      spelling: 'TYPO',
      meaning: 'INCORRECT_MEANING',
      inappropriate: 'INAPPROPRIATE',
      other: 'OTHER',
    };

    const reason = (dto.reason && reportReasonMap[dto.reason]) || 'OTHER';

    const report = await this.prisma.contentReport.create({
      data: {
        itemId: id,
        userId: userId || null,
        reason,
        description: dto.description || null,
      },
    });

    this.logger.log(
      `🚩 [Items] Signalement reçu pour ID ${id} par utilisateur ${userId || 'anonyme'} (Raison: ${reason})`,
    );
    return { success: true, reportId: report.id };
  }
}
