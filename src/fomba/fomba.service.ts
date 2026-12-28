import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CACHE_KEYS } from '../common/constants/cache.constant.js';
import { slugify } from '../common/utils/slug.util.js';
import {
  CreateFombaProtocolDto,
  FindFombaQueryDto,
  UpdateFombaProtocolDto,
} from './dto/fomba.dto.js';
import { seedFombaProtocols } from './fomba-seed.util.js';

@Injectable()
export class FombaService implements OnModuleInit {
  private readonly logger = new Logger(FombaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async onModuleInit() {
    if (typeof this.prisma.fombaProtocol?.count !== 'function') {
      return;
    }
    try {
      const count = await this.prisma.fombaProtocol.count();
      if (count === 0) {
        const stats = await seedFombaProtocols(this.prisma as any);
        if (stats.created > 0) {
          await this.invalidateCache();
          this.logger.log(
            `[Fomba Bootstrap] ${stats.created} protocoles culturels initialisés.`,
          );
        }
      }
    } catch (err: unknown) {
      this.logger.warn(
        `[Fomba Bootstrap] Synchronisation différée : ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  private async invalidateCache(idOrSlug?: string) {
    await this.redis.delByPattern(CACHE_KEYS.FOMBA_PATTERN);
    if (idOrSlug) {
      await this.redis.del(`${CACHE_KEYS.FOMBA_DETAIL_PREFIX}${idOrSlug}`);
    }
  }

  private async resolveRelatedKabary(
    category: string,
    preferredSlug?: string | null,
  ) {
    if (typeof this.prisma.kabary?.findFirst !== 'function') return null;
    if (preferredSlug) {
      const direct = await this.prisma.kabary.findFirst({
        where: {
          status: 'PUBLISHED',
          OR: [
            { slug: preferredSlug },
            { slug: { contains: preferredSlug.split('-')[0], mode: 'insensitive' } },
          ],
        },
        select: { id: true, slug: true, title: true, titleFr: true },
      });
      if (direct) return direct;
    }

    const keyword =
      category === 'VODIONDRY'
        ? 'panambadiana'
        : category === 'FAMANGIANA'
          ? 'fampiononana'
          : null;
    if (!keyword) return null;

    return this.prisma.kabary.findFirst({
      where: {
        status: 'PUBLISHED',
        OR: [
          { title: { contains: keyword, mode: 'insensitive' } },
          { occasion: { contains: keyword, mode: 'insensitive' } },
        ],
      },
      select: { id: true, slug: true, title: true, titleFr: true },
    });
  }

  async findAllPublic(query: FindFombaQueryDto) {
    const cacheKey = `${CACHE_KEYS.FOMBA_LIST_PREFIX}${query.category || 'all'}:${(query.search || '').trim().toLowerCase()}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const where: Prisma.FombaProtocolWhereInput = {
      isPublished: true,
      ...(query.category ? { category: query.category } : {}),
    };

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { titleFr: { contains: term, mode: 'insensitive' } },
        { titleMg: { contains: term, mode: 'insensitive' } },
        { subtitleFr: { contains: term, mode: 'insensitive' } },
        { subtitleMg: { contains: term, mode: 'insensitive' } },
        { contextFr: { contains: term, mode: 'insensitive' } },
        { contextMg: { contains: term, mode: 'insensitive' } },
      ];
    }

    const items = await this.prisma.fombaProtocol.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }],
    });

    const result = {
      data: items,
      total: items.length,
    };
    await this.redis.set(cacheKey, result, 300);
    return result;
  }

  async findOnePublic(idOrSlug: string) {
    const cacheKey = `${CACHE_KEYS.FOMBA_DETAIL_PREFIX}${idOrSlug}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const item = await this.prisma.fombaProtocol.findFirst({
      where: {
        isPublished: true,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });

    if (!item) {
      throw new NotFoundException(
        `Protocole Fomba "${idOrSlug}" introuvable`,
      );
    }

    const [relatedKabary, relatedTrack] = await Promise.all([
      this.resolveRelatedKabary(item.category, item.relatedKabarySlug),
      item.relatedTrackSlug &&
      typeof this.prisma.learningTrack?.findFirst === 'function'
        ? this.prisma.learningTrack.findFirst({
            where: { slug: item.relatedTrackSlug, isPublished: true },
            select: { id: true, slug: true, title: true, titleMg: true },
          })
        : Promise.resolve(null),
    ]);

    const enriched = {
      ...item,
      relatedKabary,
      relatedTrack,
    };

    await this.redis.set(cacheKey, enriched, 300);
    return enriched;
  }

  async recordView(idOrSlug: string) {
    const item = await this.prisma.fombaProtocol.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      select: { id: true },
    });
    if (!item) return { success: false };

    await this.prisma.fombaProtocol.update({
      where: { id: item.id },
      data: { viewCount: { increment: 1 } },
    });
    return { success: true };
  }

  async findAllAdmin() {
    return this.prisma.fombaProtocol.findMany({
      orderBy: [{ orderIndex: 'asc' }, { updatedAt: 'desc' }],
    });
  }

  async createAdmin(dto: CreateFombaProtocolDto) {
    const baseSlug = slugify(dto.slug || dto.titleFr).slice(0, 60) || 'fomba';
    let slug = baseSlug;
    let suffix = 1;
    while (await this.prisma.fombaProtocol.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const created = await this.prisma.fombaProtocol.create({
      data: {
        slug,
        category: dto.category,
        titleFr: dto.titleFr.trim(),
        titleMg: dto.titleMg.trim(),
        subtitleFr: dto.subtitleFr?.trim() || null,
        subtitleMg: dto.subtitleMg?.trim() || null,
        contextFr: dto.contextFr.trim(),
        contextMg: dto.contextMg.trim(),
        stepsJson: dto.stepsJson as any,
        phrasesJson: dto.phrasesJson as any,
        dosFr: dto.dosFr || [],
        dosMg: dto.dosMg || [],
        avoidsFr: dto.avoidsFr || [],
        avoidsMg: dto.avoidsMg || [],
        regionNotesFr: dto.regionNotesFr?.trim() || null,
        regionNotesMg: dto.regionNotesMg?.trim() || null,
        relatedKabarySlug: dto.relatedKabarySlug?.trim() || null,
        relatedTrackSlug: dto.relatedTrackSlug?.trim() || null,
        orderIndex: dto.orderIndex ?? 0,
        isPublished: dto.isPublished ?? true,
        isFeatured: dto.isFeatured ?? false,
      },
    });

    await this.invalidateCache();
    return created;
  }

  async updateAdmin(id: string, dto: UpdateFombaProtocolDto) {
    const existing = await this.prisma.fombaProtocol.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Protocole Fomba "${id}" introuvable`);
    }

    const updated = await this.prisma.fombaProtocol.update({
      where: { id },
      data: {
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.titleFr !== undefined && { titleFr: dto.titleFr.trim() }),
        ...(dto.titleMg !== undefined && { titleMg: dto.titleMg.trim() }),
        ...(dto.subtitleFr !== undefined && {
          subtitleFr: dto.subtitleFr?.trim() || null,
        }),
        ...(dto.subtitleMg !== undefined && {
          subtitleMg: dto.subtitleMg?.trim() || null,
        }),
        ...(dto.contextFr !== undefined && { contextFr: dto.contextFr.trim() }),
        ...(dto.contextMg !== undefined && { contextMg: dto.contextMg.trim() }),
        ...(dto.stepsJson !== undefined && { stepsJson: dto.stepsJson as any }),
        ...(dto.phrasesJson !== undefined && {
          phrasesJson: dto.phrasesJson as any,
        }),
        ...(dto.dosFr !== undefined && { dosFr: dto.dosFr }),
        ...(dto.dosMg !== undefined && { dosMg: dto.dosMg }),
        ...(dto.avoidsFr !== undefined && { avoidsFr: dto.avoidsFr }),
        ...(dto.avoidsMg !== undefined && { avoidsMg: dto.avoidsMg }),
        ...(dto.regionNotesFr !== undefined && {
          regionNotesFr: dto.regionNotesFr?.trim() || null,
        }),
        ...(dto.regionNotesMg !== undefined && {
          regionNotesMg: dto.regionNotesMg?.trim() || null,
        }),
        ...(dto.relatedKabarySlug !== undefined && {
          relatedKabarySlug: dto.relatedKabarySlug?.trim() || null,
        }),
        ...(dto.relatedTrackSlug !== undefined && {
          relatedTrackSlug: dto.relatedTrackSlug?.trim() || null,
        }),
        ...(dto.orderIndex !== undefined && { orderIndex: dto.orderIndex }),
        ...(dto.isPublished !== undefined && { isPublished: dto.isPublished }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
      },
    });

    await this.invalidateCache(existing.slug);
    await this.invalidateCache(existing.id);
    return updated;
  }

  async removeAdmin(id: string) {
    const existing = await this.prisma.fombaProtocol.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Protocole Fomba "${id}" introuvable`);
    }

    await this.prisma.fombaProtocol.delete({ where: { id } });
    await this.invalidateCache(existing.slug);
    await this.invalidateCache(existing.id);
    return { success: true };
  }
}
