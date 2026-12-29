import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CloudinaryService } from '../integrations/cloudinary/cloudinary.service.js';
import { CloudinarySyncService } from '../integrations/cloudinary/cloudinary-sync.service.js';
import {
  CACHE_KEYS,
  CACHE_TTL,
} from '../common/constants/cache.constant.js';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_CIVIC_LESSONS,
  DEFAULT_PRESIDENTS,
  DEFAULT_BANKNOTES,
  DEFAULT_PROVINCE_BLASONS,
  DEFAULT_NATURE_EMBLEMS,
  DEFAULT_HISTORY_DATES,
  DEFAULT_NATIONAL_EMBLEMS,
  HISTORICAL_BANKNOTE_SERIES,
} from './constants/history-defaults.constant.js';
import {
  CreateCivicLessonDto,
  UpdateCivicLessonDto,
  CreatePresidentDto,
  UpdatePresidentDto,
  CreateBanknoteDto,
  UpdateBanknoteDto,
  CreateProvinceBlasonDto,
  UpdateProvinceBlasonDto,
  CreateNatureEmblemDto,
  UpdateNatureEmblemDto,
  CreateHistoryDateDto,
  UpdateHistoryDateDto,
  CreateNationalEmblemDto,
  UpdateNationalEmblemDto,
  ReportHistoryDto,
  HistoryChronologyQueryDto,
  UpdateHistoryTimelineConfigDto,
} from './dto/history.dto.js';
import {
  applyTimelinePagination,
  buildBanknoteChronology,
  buildHistoryDateChronology,
  buildNationalEmblemChronology,
  buildPresidentChronology,
  DEFAULT_HISTORY_TIMELINE_CONFIG,
  doesIntervalOverlapPeriod,
  generateDynamicPeriodsFromItems,
  type HistoryTimelineConfig,
  parsePeriodId,
  UNKNOWN_PERIOD_ID,
} from './utils/chronology.util.js';

const CACHE_KEY_TIMELINE_CONFIG = CACHE_KEYS.HISTORY_TIMELINE_CONFIG;
const CACHE_TTL_TIMELINE_CONFIG = CACHE_TTL.SHORT;

@Injectable()
export class HistoryService implements OnModuleInit {
  private readonly logger = new Logger(HistoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly cloudinarySyncService: CloudinarySyncService,
  ) {}

  async onModuleInit() {
    await this.ensureTimelineConfigTable();
    await this.seedDefaultsIfEmpty();
  }

  private async ensureTimelineConfigTable() {
    if (typeof this.prisma.$executeRawUnsafe !== 'function') return;
    try {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "history_timeline_configs" (
          "id" TEXT NOT NULL DEFAULT 'default',
          "presidentsStepYears" INTEGER NOT NULL DEFAULT 10,
          "banknotesStepYears" INTEGER NOT NULL DEFAULT 20,
          "datesStepYears" INTEGER NOT NULL DEFAULT 20,
          "emblemsStepYears" INTEGER NOT NULL DEFAULT 20,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "history_timeline_configs_pkey" PRIMARY KEY ("id")
        );
      `);
    } catch (err: unknown) {
      this.logger.debug(
        `[History] Vérification table history_timeline_configs différée : ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  async getTimelineConfig(): Promise<HistoryTimelineConfig> {
    try {
      const cached = await this.redis.get<
        Partial<HistoryTimelineConfig> | string
      >(CACHE_KEY_TIMELINE_CONFIG);
      if (cached) {
        const parsed = (
          typeof cached === 'string' ? JSON.parse(cached) : cached
        ) as Partial<HistoryTimelineConfig>;
        return {
          presidentsStepYears:
            parsed.presidentsStepYears ?? DEFAULT_HISTORY_TIMELINE_CONFIG.presidentsStepYears,
          banknotesStepYears:
            parsed.banknotesStepYears ?? DEFAULT_HISTORY_TIMELINE_CONFIG.banknotesStepYears,
          datesStepYears:
            parsed.datesStepYears ?? DEFAULT_HISTORY_TIMELINE_CONFIG.datesStepYears,
          emblemsStepYears:
            parsed.emblemsStepYears ?? DEFAULT_HISTORY_TIMELINE_CONFIG.emblemsStepYears,
        };
      }
    } catch {
      // Cache indisponible : lecture DB ou défaut
    }

    if (typeof this.prisma.$queryRawUnsafe === 'function') {
      try {
        const rows = await this.prisma.$queryRawUnsafe<HistoryTimelineConfig[]>(
          `SELECT "presidentsStepYears", "banknotesStepYears", "datesStepYears", "emblemsStepYears"
           FROM "history_timeline_configs" WHERE "id" = 'default' LIMIT 1`,
        );
        if (Array.isArray(rows) && rows.length > 0) {
          const row = rows[0];
          const normalized: HistoryTimelineConfig = {
            presidentsStepYears:
              Number(row.presidentsStepYears) ||
              DEFAULT_HISTORY_TIMELINE_CONFIG.presidentsStepYears,
            banknotesStepYears:
              Number(row.banknotesStepYears) ||
              DEFAULT_HISTORY_TIMELINE_CONFIG.banknotesStepYears,
            datesStepYears:
              Number(row.datesStepYears) ||
              DEFAULT_HISTORY_TIMELINE_CONFIG.datesStepYears,
            emblemsStepYears:
              Number(row.emblemsStepYears) ||
              DEFAULT_HISTORY_TIMELINE_CONFIG.emblemsStepYears,
          };
          await this.redis
            .set(
              CACHE_KEY_TIMELINE_CONFIG,
              normalized,
              CACHE_TTL_TIMELINE_CONFIG,
            )
            .catch(() => {});
          return normalized;
        }
      } catch {
        // Fallback défauts si table absente
      }
    }

    return { ...DEFAULT_HISTORY_TIMELINE_CONFIG };
  }

  async updateTimelineConfig(
    dto: UpdateHistoryTimelineConfigDto,
  ): Promise<HistoryTimelineConfig> {
    const current = await this.getTimelineConfig();
    const next: HistoryTimelineConfig = {
      presidentsStepYears: dto.presidentsStepYears ?? current.presidentsStepYears,
      banknotesStepYears: dto.banknotesStepYears ?? current.banknotesStepYears,
      datesStepYears: dto.datesStepYears ?? current.datesStepYears,
      emblemsStepYears: dto.emblemsStepYears ?? current.emblemsStepYears,
    };

    await this.ensureTimelineConfigTable();
    if (typeof this.prisma.$executeRawUnsafe === 'function') {
      await this.prisma.$executeRawUnsafe(
        `INSERT INTO "history_timeline_configs" ("id", "presidentsStepYears", "banknotesStepYears", "datesStepYears", "emblemsStepYears", "updatedAt")
         VALUES ('default', $1, $2, $3, $4, CURRENT_TIMESTAMP)
         ON CONFLICT ("id") DO UPDATE SET
           "presidentsStepYears" = EXCLUDED."presidentsStepYears",
           "banknotesStepYears" = EXCLUDED."banknotesStepYears",
           "datesStepYears" = EXCLUDED."datesStepYears",
           "emblemsStepYears" = EXCLUDED."emblemsStepYears",
           "updatedAt" = CURRENT_TIMESTAMP`,
        next.presidentsStepYears,
        next.banknotesStepYears,
        next.datesStepYears,
        next.emblemsStepYears,
      );
    }

    await this.redis
      .set(
        CACHE_KEY_TIMELINE_CONFIG,
        next,
        CACHE_TTL_TIMELINE_CONFIG,
      )
      .catch(() => {});
    await this.invalidateCache();
    this.logger.log(
      `[History] Configuration des frises mise à jour : Présidents=${next.presidentsStepYears} ans, Billets=${next.banknotesStepYears} ans, Dates=${next.datesStepYears} ans, Emblèmes=${next.emblemsStepYears} ans.`,
    );
    return next;
  }

  /**
   * Initialise automatiquement les données de base d'Histoire et Patrimoine
   * dans PostgreSQL si les tables sont vides ou partiellement peuplées.
   */
  async seedDefaultsIfEmpty(force = false) {
    try {
      this.logger.log(
        '[History] Verification de l’integrite des donnees d’Histoire & Patrimoine...',
      );

      // 1. Leçons civiques (ExploreList)
      const countCivic = await this.prisma.civicLesson.count();
      if (countCivic === 0 || force) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_CIVIC_LESSONS.length} lecons civiques...`,
        );
        for (const item of DEFAULT_CIVIC_LESSONS) {
          await this.prisma.civicLesson.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              category: item.category,
              titleFr: item.titleFr,
              titleMg: item.titleMg,
              descriptionFr: item.descriptionFr,
              descriptionMg: item.descriptionMg,
              imageUrl: item.imageUrl,
              status: item.status,
              orderIndex: item.orderIndex,
            },
            update: force
              ? {
                  category: item.category,
                  titleFr: item.titleFr,
                  titleMg: item.titleMg,
                  descriptionFr: item.descriptionFr,
                  descriptionMg: item.descriptionMg,
                  imageUrl: item.imageUrl,
                }
              : {},
          });
        }
      }

      // 2. Présidents de la République (synchronisation idempotente et migration prod sans perte d'images)
      const existingPresidents = await this.prisma.president.findMany({
        select: {
          id: true,
          imageUrl: true,
          period: true,
          republic: true,
          orderIndex: true,
        },
      });
      const existingPresidentsMap = new Map(
        existingPresidents.map((p) => [p.id, p]),
      );
      const legacyRajoelina = existingPresidentsMap.get('rajoelina');
      const legacyRatsiraka = existingPresidentsMap.get('ratsiraka');
      const hasMissingReferencePresident = DEFAULT_PRESIDENTS.some(
        (item) => !existingPresidentsMap.has(item.id),
      );
      const hasLegacyCombinedRajoelina = Boolean(
        legacyRajoelina &&
        (legacyRajoelina.period.includes('2009') ||
          legacyRajoelina.republic.includes('&') ||
          legacyRajoelina.period.includes('Présent')),
      );
      const hasLegacyCombinedRatsiraka = Boolean(
        legacyRatsiraka &&
        (legacyRatsiraka.period.includes('&') ||
          legacyRatsiraka.period.includes('2002') ||
          legacyRatsiraka.republic.includes('&')),
      );

      if (
        existingPresidents.length === 0 ||
        force ||
        hasMissingReferencePresident ||
        hasLegacyCombinedRajoelina ||
        hasLegacyCombinedRatsiraka
      ) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_PRESIDENTS.length} chefs d'Etat...`,
        );
        for (const item of DEFAULT_PRESIDENTS) {
          const existing = existingPresidentsMap.get(item.id);
          const inheritedSplitImage =
            item.id === 'rajoelina-transition'
              ? legacyRajoelina?.imageUrl
              : item.id === 'ratsiraka-3eme-rep'
                ? legacyRatsiraka?.imageUrl
                : null;
          const preservedImageUrl =
            existing?.imageUrl || inheritedSplitImage || item.imageUrl || null;

          await this.prisma.president.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              name: item.name,
              titleFr: item.titleFr,
              titleMg: item.titleMg,
              republic: item.republic,
              republicMg: item.republicMg,
              period: item.period,
              quoteFr: item.quoteFr,
              quoteMg: item.quoteMg,
              bioFr: item.bioFr,
              bioMg: item.bioMg,
              achievementsFr: item.achievementsFr,
              achievementsMg: item.achievementsMg,
              badgeColor: item.badgeColor,
              imageUrl: preservedImageUrl,
              orderIndex: item.orderIndex,
              status: item.status,
            },
            update: {
              name: item.name,
              titleFr: item.titleFr,
              titleMg: item.titleMg,
              republic: item.republic,
              republicMg: item.republicMg,
              period: item.period,
              quoteFr: item.quoteFr,
              quoteMg: item.quoteMg,
              bioFr: item.bioFr,
              bioMg: item.bioMg,
              achievementsFr: item.achievementsFr,
              achievementsMg: item.achievementsMg,
              badgeColor: item.badgeColor,
              imageUrl: preservedImageUrl,
              orderIndex: item.orderIndex,
            },
          });
        }
      }

      // 3. Billets de banque (Ariary & FMG)
      const countBanknotes = await this.prisma.banknote.count();
      if (countBanknotes === 0 || force) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_BANKNOTES.length} billets de banque...`,
        );
        for (const item of DEFAULT_BANKNOTES) {
          await this.prisma.banknote.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              valueAriary: item.valueAriary,
              valueFmg: item.valueFmg,
              titleFr: item.titleFr,
              titleMg: item.titleMg,
              series: item.series,
              seriesLabelFr: item.seriesLabelFr,
              seriesLabelMg: item.seriesLabelMg,
              period: item.period,
              colorLight: item.colorLight,
              colorDark: item.colorDark,
              obverseDescriptionFr: item.obverseDescriptionFr,
              obverseDescriptionMg: item.obverseDescriptionMg,
              reverseDescriptionFr: item.reverseDescriptionFr,
              reverseDescriptionMg: item.reverseDescriptionMg,
              symbolismFr: item.symbolismFr,
              symbolismMg: item.symbolismMg,
              securityFeaturesFr: item.securityFeaturesFr,
              imageUrl: item.imageUrl,
              imageUrlVerso: item.imageUrlVerso,
              orderIndex: item.orderIndex,
              status: item.status,
            },
            update: force
              ? {
                  valueAriary: item.valueAriary,
                  valueFmg: item.valueFmg,
                  titleFr: item.titleFr,
                  titleMg: item.titleMg,
                  series: item.series,
                  seriesLabelFr: item.seriesLabelFr,
                  seriesLabelMg: item.seriesLabelMg,
                  period: item.period,
                  colorLight: item.colorLight,
                  colorDark: item.colorDark,
                  obverseDescriptionFr: item.obverseDescriptionFr,
                  obverseDescriptionMg: item.obverseDescriptionMg,
                  reverseDescriptionFr: item.reverseDescriptionFr,
                  reverseDescriptionMg: item.reverseDescriptionMg,
                  symbolismFr: item.symbolismFr,
                  symbolismMg: item.symbolismMg,
                  securityFeaturesFr: item.securityFeaturesFr,
                  imageUrl: item.imageUrl,
                  imageUrlVerso: item.imageUrlVerso,
                }
              : {},
          });
        }
      }

      // 4. Blasons des 6 Provinces
      const countProvinces = await this.prisma.provinceBlason.count();
      if (countProvinces === 0 || force) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_PROVINCE_BLASONS.length} blasons des provinces...`,
        );
        for (const item of DEFAULT_PROVINCE_BLASONS) {
          await this.prisma.provinceBlason.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              province: item.province,
              chefLieu: item.chefLieu,
              titleFr: item.titleFr,
              titleMg: item.titleMg,
              color: item.color,
              bgLight: item.bgLight,
              borderLight: item.borderLight,
              descriptionFr: item.descriptionFr,
              descriptionMg: item.descriptionMg,
              symbols: item.symbols,
              keyFactsFr: item.keyFactsFr,
              keyFactsMg: item.keyFactsMg,
              imageUrl: item.imageUrl,
              orderIndex: item.orderIndex,
              status: item.status,
            },
            update: force
              ? {
                  province: item.province,
                  chefLieu: item.chefLieu,
                  titleFr: item.titleFr,
                  titleMg: item.titleMg,
                  color: item.color,
                  bgLight: item.bgLight,
                  borderLight: item.borderLight,
                  descriptionFr: item.descriptionFr,
                  descriptionMg: item.descriptionMg,
                  symbols: item.symbols,
                  keyFactsFr: item.keyFactsFr,
                  keyFactsMg: item.keyFactsMg,
                  imageUrl: item.imageUrl,
                }
              : {},
          });
        }
      }

      // 5. Faune & Flore emblématiques
      const countNature = await this.prisma.natureEmblem.count();
      if (countNature === 0 || force) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_NATURE_EMBLEMS.length} emblemes de la nature...`,
        );
        for (const item of DEFAULT_NATURE_EMBLEMS) {
          await this.prisma.natureEmblem.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              nameFr: item.nameFr,
              nameMg: item.nameMg,
              scientificName: item.scientificName,
              type: item.type,
              statusFr: item.statusFr,
              statusMg: item.statusMg,
              descriptionFr: item.descriptionFr,
              descriptionMg: item.descriptionMg,
              culturalRoleFr: item.culturalRoleFr,
              culturalRoleMg: item.culturalRoleMg,
              proverbMg: item.proverbMg,
              proverbFr: item.proverbFr,
              accentColor: item.accentColor,
              imageUrl: item.imageUrl,
              orderIndex: item.orderIndex,
              status: item.status,
            },
            update: force
              ? {
                  nameFr: item.nameFr,
                  nameMg: item.nameMg,
                  scientificName: item.scientificName,
                  type: item.type,
                  statusFr: item.statusFr,
                  statusMg: item.statusMg,
                  descriptionFr: item.descriptionFr,
                  descriptionMg: item.descriptionMg,
                  culturalRoleFr: item.culturalRoleFr,
                  culturalRoleMg: item.culturalRoleMg,
                  proverbMg: item.proverbMg,
                  proverbFr: item.proverbFr,
                  accentColor: item.accentColor,
                  imageUrl: item.imageUrl,
                }
              : {},
          });
        }
      }

      // 6. Grandes dates historiques (synchronisation idempotente des nouveaux jalons sans écraser les modifications)
      const existingDates = await this.prisma.historyDate.findMany({
        select: { id: true, imageUrl: true, orderIndex: true },
      });
      const existingDatesMap = new Map(existingDates.map((d) => [d.id, d]));
      const hasMissingDefaultDate = DEFAULT_HISTORY_DATES.some(
        (item) => !existingDatesMap.has(item.id),
      );
      if (existingDates.length === 0 || force || hasMissingDefaultDate) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_HISTORY_DATES.length} dates historiques...`,
        );
        for (const item of DEFAULT_HISTORY_DATES) {
          const existing = existingDatesMap.get(item.id);
          const preservedImageUrl =
            existing?.imageUrl || item.imageUrl || null;
          await this.prisma.historyDate.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              year: item.year,
              exactDate: item.exactDate,
              titleFr: item.titleFr,
              titleMg: item.titleMg,
              era: item.era,
              summaryFr: item.summaryFr,
              summaryMg: item.summaryMg,
              impactFr: item.impactFr,
              impactMg: item.impactMg,
              accentColor: item.accentColor,
              imageUrl: preservedImageUrl,
              orderIndex: item.orderIndex,
              status: item.status,
            },
            update: force
              ? {
                  year: item.year,
                  exactDate: item.exactDate,
                  titleFr: item.titleFr,
                  titleMg: item.titleMg,
                  era: item.era,
                  summaryFr: item.summaryFr,
                  summaryMg: item.summaryMg,
                  impactFr: item.impactFr,
                  impactMg: item.impactMg,
                  accentColor: item.accentColor,
                  imageUrl: preservedImageUrl,
                  orderIndex: item.orderIndex,
                }
              : {
                  orderIndex: item.orderIndex,
                },
          });
        }
      }

      // 7. Sceaux & Emblèmes d'État
      const countEmblems = await this.prisma.nationalEmblem.count();
      if (countEmblems === 0 || force) {
        this.logger.log(
          `[History] Synchronisation de ${DEFAULT_NATIONAL_EMBLEMS.length} sceaux republicains...`,
        );
        for (const item of DEFAULT_NATIONAL_EMBLEMS) {
          await this.prisma.nationalEmblem.upsert({
            where: { id: item.id },
            create: {
              id: item.id,
              period: item.period,
              imageUrl: item.imageUrl,
              government: item.government,
              descriptionFr: item.descriptionFr,
              descriptionMg: item.descriptionMg,
              notesFr: item.notesFr,
              notesMg: item.notesMg,
              orderIndex: item.orderIndex,
              status: item.status,
            },
            update: force
              ? {
                  period: item.period,
                  imageUrl: item.imageUrl,
                  government: item.government,
                  descriptionFr: item.descriptionFr,
                  descriptionMg: item.descriptionMg,
                  notesFr: item.notesFr,
                  notesMg: item.notesMg,
                }
              : {},
          });
        }
      }

      await this.invalidateCache();
      this.logger.log(
        '[History] Donnees d’Histoire & Patrimoine synchronisees avec succes.',
      );
    } catch (err: unknown) {
      this.logger.warn(
        `[History] Initialisation differee (table non prete ou deja initialisee) : ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  private async invalidateCache() {
    try {
      await this.redis.delByPattern(CACHE_KEYS.HISTORY_LIST_PATTERN);
    } catch (err: unknown) {
      this.logger.warn(
        `Échec invalidation cache history: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  // ==========================================
  // GESTION DU TÉLÉVERSEMENT DES PHOTOS
  // ==========================================
  async saveUploadedImage(
    base64Data: string,
    originalName?: string,
    subfolder = 'history',
  ): Promise<{ url: string; provider: 'cloudinary' | 'local' }> {
    const { buffer, mimeType } =
      this.cloudinaryService.validateAndDecodeBase64Image(base64Data);

    const mimeToExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const extension = mimeToExt[mimeType] ?? 'jpg';

    // Sécurisation stricte anti-Path Traversal (suppression des slashes, backslashes, points)
    const safeSubfolder =
      (subfolder || 'history').replace(/[^a-zA-Z0-9_-]/g, '') || 'history';

    if (this.cloudinaryService.isConfigured()) {
      try {
        const cloudinaryUrl = await this.cloudinaryService.uploadImageBase64(
          base64Data,
          originalName,
          `kanto/images/${safeSubfolder}`,
        );
        this.logger.log(`[Cloudinary] Photo sauvegardee : ${cloudinaryUrl}`);
        // Declenche en arriere-plan la migration de fichiers locaux orphelins eventuels
        this.cloudinarySyncService
          .syncLocalUploadsToCloudinary()
          .catch(() => {});
        return { url: cloudinaryUrl, provider: 'cloudinary' };
      } catch (err: unknown) {
        this.logger.error(
          `[Cloudinary] Echec upload image, bascule sur stockage local : ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    // Fallback local sécurisé
    const uploadDir = path.resolve(process.cwd(), 'uploads', safeSubfolder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const safePrefix = originalName
      ? originalName
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '-')
          .slice(0, 30)
      : 'photo';
    const fileName = `${safePrefix}-${Date.now()}.${extension}`;
    const filePath = path.join(uploadDir, fileName);

    fs.writeFileSync(filePath, buffer);
    const localUrl = `/uploads/${safeSubfolder}/${fileName}`;
    this.logger.log(`[Local] Photo enregistree en local : ${localUrl}`);

    return { url: localUrl, provider: 'local' };
  }

  // ==========================================
  // 1. THÈMES & LEÇONS (CivicLesson)
  // ==========================================
  async getLessons(all = false) {
    return this.prisma.civicLesson.findMany({
      where: all ? undefined : { status: true },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async getLessonById(id: string) {
    const lesson = await this.prisma.civicLesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException(`Leçon/thème ${id} non trouvé`);
    return lesson;
  }

  async createLesson(data: CreateCivicLessonDto) {
    const created = await this.prisma.civicLesson.create({ data });
    await this.invalidateCache();
    return created;
  }

  async updateLesson(id: string, data: UpdateCivicLessonDto) {
    const existing = await this.getLessonById(id);
    const updated = await this.prisma.civicLesson.update({
      where: { id },
      data,
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deleteLesson(id: string) {
    const existing = await this.getLessonById(id);
    const deleted = await this.prisma.civicLesson.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 2. PRÉSIDENTS (President)
  // ==========================================
  private resolveQueryPeriodBounds(query?: HistoryChronologyQueryDto): {
    startYear: number;
    endYear: number;
  } | null {
    if (!query) return null;
    if (query.periodStart && query.periodEnd) {
      const startYear = Number(query.periodStart);
      const endYear = Number(query.periodEnd);
      if (
        Number.isFinite(startYear) &&
        Number.isFinite(endYear) &&
        endYear > startYear
      ) {
        return { startYear, endYear };
      }
    }
    if (query.periodId) {
      return parsePeriodId(query.periodId);
    }
    return null;
  }

  async getPresidents(all = false, query?: HistoryChronologyQueryDto) {
    const [rows, timelineConfig] = await Promise.all([
      this.prisma.president.findMany({
        where: all ? undefined : { status: 'PUBLISHED' },
        orderBy: { orderIndex: 'asc' },
      }),
      this.getTimelineConfig(),
    ]);

    const enriched = rows.map((row) => ({
      ...row,
      chronology: buildPresidentChronology(
        row,
        timelineConfig.presidentsStepYears,
      ),
    }));

    const { periods, unknownCount } = generateDynamicPeriodsFromItems(enriched);
    const hasFilterQuery = Boolean(
      query &&
        (query.periodId ||
          query.periodStart ||
          query.unknownDate ||
          query.regimeType ||
          query.search ||
          query.paginated === 'true'),
    );

    if (!hasFilterQuery) {
      return enriched;
    }

    const bounds = this.resolveQueryPeriodBounds(query);
    const search = query?.search?.trim().toLowerCase() || '';
    const onlyUnknown =
      query?.unknownDate === 'true' || query?.periodId === UNKNOWN_PERIOD_ID;

    const filtered = enriched.filter((item) => {
      if (onlyUnknown && !item.chronology.isDateUnknown) return false;
      if (bounds) {
        const matchesBounds = item.chronology.spans.some((span) => {
          const endY =
            span.isOngoing && span.endYear === null
              ? new Date().getUTCFullYear()
              : span.endYear;
          return doesIntervalOverlapPeriod(
            span.startYear,
            endY,
            bounds.startYear,
            bounds.endYear,
          );
        });
        if (!matchesBounds) return false;
      }
      if (query?.regimeType && query.regimeType !== 'ALL') {
        if (item.chronology.regimeType !== query.regimeType) return false;
      }
      if (search) {
        const hay = `${item.name} ${item.republic} ${item.titleFr} ${item.period}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (query?.paginated === 'true') {
      const pageNum = query.page ? Number(query.page) : 1;
      const limitNum = query.limit ? Number(query.limit) : 20;
      return {
        ...applyTimelinePagination(filtered, pageNum, limitNum),
        periods,
        unknownCount,
      };
    }

    return filtered;
  }

  async getPresidentById(id: string) {
    const item = await this.prisma.president.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Président ${id} introuvable`);
    return item;
  }

  async createPresident(data: CreatePresidentDto) {
    const created = await this.prisma.president.create({ data });
    await this.invalidateCache();
    return created;
  }

  async updatePresident(id: string, data: UpdatePresidentDto) {
    const existing = await this.getPresidentById(id);
    const updated = await this.prisma.president.update({
      where: { id },
      data,
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deletePresident(id: string) {
    const existing = await this.getPresidentById(id);
    const deleted = await this.prisma.president.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 3. BILLETS (Banknote)
  // ==========================================
  async getBanknotes(all = false, query?: HistoryChronologyQueryDto) {
    const [rows, timelineConfig] = await Promise.all([
      this.prisma.banknote.findMany({
        where: all ? undefined : { status: 'PUBLISHED' },
        orderBy: [
          { series: 'asc' },
          { valueAriary: 'desc' },
          { valueFmg: 'desc' },
          { orderIndex: 'asc' },
        ],
      }),
      this.getTimelineConfig(),
    ]);

    const enriched = rows.map((row) => ({
      ...row,
      chronology: buildBanknoteChronology(
        row,
        timelineConfig.banknotesStepYears,
      ),
    }));

    const { periods, unknownCount } = generateDynamicPeriodsFromItems(enriched);
    const hasFilterQuery = Boolean(
      query &&
        (query.periodId ||
          query.periodStart ||
          query.unknownDate ||
          query.issuerKey ||
          query.denominationCurrency ||
          query.denominationValue ||
          query.circulationStatus ||
          query.search ||
          query.paginated === 'true'),
    );

    if (!hasFilterQuery) {
      return enriched;
    }

    const bounds = this.resolveQueryPeriodBounds(query);
    const search = query?.search?.trim().toLowerCase() || '';
    const onlyUnknown =
      query?.unknownDate === 'true' || query?.periodId === UNKNOWN_PERIOD_ID;

    const filtered = enriched.filter((item) => {
      if (onlyUnknown && !item.chronology.isDateUnknown) return false;
      if (bounds) {
        if (item.chronology.emissionYear === null) return false;
        const matchesBounds = doesIntervalOverlapPeriod(
          item.chronology.emissionYear,
          item.chronology.emissionYear,
          bounds.startYear,
          bounds.endYear,
        );
        if (!matchesBounds) return false;
      }
      if (query?.issuerKey && query.issuerKey !== 'ALL') {
        if (item.chronology.issuerKey !== query.issuerKey) return false;
      }
      if (query?.denominationCurrency && query.denominationCurrency !== 'ALL') {
        if (item.chronology.denominationCurrency !== query.denominationCurrency) {
          return false;
        }
      }
      if (query?.denominationValue && query.denominationValue !== 'ALL') {
        if (String(item.chronology.denominationValue) !== query.denominationValue) {
          return false;
        }
      }
      if (query?.circulationStatus && query.circulationStatus !== 'ALL') {
        const wantActive = query.circulationStatus === 'ACTIVE';
        if (item.chronology.isCirculationOngoing !== wantActive) return false;
      }
      if (search) {
        const hay = `${item.titleFr} ${item.titleMg} ${item.seriesLabelFr} ${item.chronology.issuerFr} ${item.period}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (query?.paginated === 'true') {
      const pageNum = query.page ? Number(query.page) : 1;
      const limitNum = query.limit ? Number(query.limit) : 24;
      return {
        ...applyTimelinePagination(filtered, pageNum, limitNum),
        periods,
        unknownCount,
      };
    }

    return filtered;
  }

  getBanknoteSeries() {
    return Object.values(HISTORICAL_BANKNOTE_SERIES);
  }

  async getBanknoteById(id: string) {
    const item = await this.prisma.banknote.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Billet ${id} introuvable`);
    return item;
  }

  async createBanknote(data: CreateBanknoteDto) {
    const series = data.series || 'SERIE_2017';
    const seriesMeta =
      HISTORICAL_BANKNOTE_SERIES[series] ||
      HISTORICAL_BANKNOTE_SERIES.SERIE_2017;

    const valueAriary =
      data.valueAriary !== undefined && data.valueAriary !== null
        ? Number(data.valueAriary)
        : 0;
    const valueFmg =
      data.valueFmg !== undefined && data.valueFmg !== null
        ? Number(data.valueFmg)
        : 0;

    const defaultTitleFr =
      data.titleFr?.trim() ||
      (valueAriary > 0
        ? `Billet ${valueAriary.toLocaleString('fr-FR')} Ariary`
        : valueFmg > 0
          ? `Billet ${valueFmg.toLocaleString('fr-FR')} Francs`
          : 'Billet de Madagascar');

    const defaultTitleMg =
      data.titleMg?.trim() ||
      (valueAriary > 0
        ? `Vola ${valueAriary.toLocaleString('fr-FR')} Ariary`
        : valueFmg > 0
          ? `Vola ${valueFmg.toLocaleString('fr-FR')} Faranka`
          : 'Vola Malagasy');

    const seriesLabelFr = data.seriesLabelFr?.trim() || seriesMeta.labelFr;
    const seriesLabelMg = data.seriesLabelMg?.trim() || seriesMeta.labelMg;
    const period = data.period?.trim() || seriesMeta.period;

    const payload = {
      ...data,
      valueAriary,
      valueFmg,
      titleFr: defaultTitleFr,
      titleMg: defaultTitleMg,
      series,
      seriesLabelFr,
      seriesLabelMg,
      period,
      colorLight: data.colorLight || seriesMeta.colorLight,
      colorDark: data.colorDark || seriesMeta.colorDark,
      isComingSoon: Boolean(data.isComingSoon),
    };
    const created = await this.prisma.banknote.create({ data: payload });
    await this.invalidateCache();
    return created;
  }

  async updateBanknote(id: string, data: UpdateBanknoteDto) {
    const existing = await this.getBanknoteById(id);
    const payload = {
      ...data,
      ...(data.valueAriary !== undefined
        ? {
            valueAriary:
              data.valueAriary !== null ? Number(data.valueAriary) : 0,
          }
        : {}),
      ...(data.valueFmg !== undefined
        ? { valueFmg: data.valueFmg !== null ? Number(data.valueFmg) : 0 }
        : {}),
      ...(data.isComingSoon !== undefined
        ? { isComingSoon: Boolean(data.isComingSoon) }
        : {}),
    };
    const updated = await this.prisma.banknote.update({
      where: { id },
      data: payload,
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    if (
      data.imageUrlVerso !== undefined &&
      existing.imageUrlVerso &&
      existing.imageUrlVerso !== data.imageUrlVerso
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrlVerso)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deleteBanknote(id: string) {
    const existing = await this.getBanknoteById(id);
    const deleted = await this.prisma.banknote.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    if (existing.imageUrlVerso) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrlVerso)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 4. BLASONS PROVINCES (ProvinceBlason)
  // ==========================================
  async getProvinces(all = false) {
    return this.prisma.provinceBlason.findMany({
      where: all ? undefined : { status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async getProvinceById(id: string) {
    const item = await this.prisma.provinceBlason.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Blason province ${id} introuvable`);
    return item;
  }

  async createProvince(data: CreateProvinceBlasonDto) {
    const created = await this.prisma.provinceBlason.create({
      data: {
        ...data,
        symbols: (data.symbols as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      },
    });
    await this.invalidateCache();
    return created;
  }

  async updateProvince(id: string, data: UpdateProvinceBlasonDto) {
    const existing = await this.getProvinceById(id);
    const updated = await this.prisma.provinceBlason.update({
      where: { id },
      data: {
        ...data,
        symbols:
          data.symbols !== undefined
            ? ((data.symbols as Prisma.InputJsonValue) ?? Prisma.JsonNull)
            : undefined,
      },
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deleteProvince(id: string) {
    const existing = await this.getProvinceById(id);
    const deleted = await this.prisma.provinceBlason.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 5. NATURE & EMBLÈMES (NatureEmblem)
  // ==========================================
  async getNatureEmblems(all = false) {
    return this.prisma.natureEmblem.findMany({
      where: all ? undefined : { status: 'PUBLISHED' },
      orderBy: [{ type: 'asc' }, { orderIndex: 'asc' }],
    });
  }

  async getNatureEmblemById(id: string) {
    const item = await this.prisma.natureEmblem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Emblème nature ${id} introuvable`);
    return item;
  }

  async createNatureEmblem(data: CreateNatureEmblemDto) {
    const created = await this.prisma.natureEmblem.create({ data });
    await this.invalidateCache();
    return created;
  }

  async updateNatureEmblem(id: string, data: UpdateNatureEmblemDto) {
    const existing = await this.getNatureEmblemById(id);
    const updated = await this.prisma.natureEmblem.update({
      where: { id },
      data,
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deleteNatureEmblem(id: string) {
    const existing = await this.getNatureEmblemById(id);
    const deleted = await this.prisma.natureEmblem.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 6. GRANDES DATES (HistoryDate)
  // ==========================================
  async getHistoryDates(all = false, query?: HistoryChronologyQueryDto) {
    const [rows, timelineConfig] = await Promise.all([
      this.prisma.historyDate.findMany({
        where: all ? undefined : { status: 'PUBLISHED' },
        orderBy: { orderIndex: 'asc' },
      }),
      this.getTimelineConfig(),
    ]);

    const enriched = rows.map((row) => ({
      ...row,
      chronology: buildHistoryDateChronology(row, timelineConfig.datesStepYears),
    }));

    const { periods, unknownCount } = generateDynamicPeriodsFromItems(enriched);
    const hasFilterQuery = Boolean(
      query &&
        (query.periodId ||
          query.periodStart ||
          query.unknownDate ||
          query.categoryKey ||
          query.search ||
          query.paginated === 'true'),
    );

    if (!hasFilterQuery) {
      return enriched;
    }

    const bounds = this.resolveQueryPeriodBounds(query);
    const search = query?.search?.trim().toLowerCase() || '';
    const onlyUnknown =
      query?.unknownDate === 'true' || query?.periodId === UNKNOWN_PERIOD_ID;

    const filtered = enriched.filter((item) => {
      if (onlyUnknown && !item.chronology.isDateUnknown) return false;
      if (bounds) {
        if (item.chronology.startYear === null) return false;
        const matchesBounds = doesIntervalOverlapPeriod(
          item.chronology.startYear,
          item.chronology.endYear,
          bounds.startYear,
          bounds.endYear,
        );
        if (!matchesBounds) return false;
      }
      if (query?.categoryKey && query.categoryKey !== 'ALL') {
        if (item.chronology.categoryKey !== query.categoryKey) return false;
      }
      if (search) {
        const hay = `${item.year} ${item.exactDate} ${item.titleFr} ${item.era} ${item.chronology.category}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (query?.paginated === 'true') {
      const pageNum = query.page ? Number(query.page) : 1;
      const limitNum = query.limit ? Number(query.limit) : 20;
      return {
        ...applyTimelinePagination(filtered, pageNum, limitNum),
        periods,
        unknownCount,
      };
    }

    return filtered;
  }

  async getHistoryDateById(id: string) {
    const item = await this.prisma.historyDate.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Date historique ${id} introuvable`);
    return item;
  }

  async createHistoryDate(data: CreateHistoryDateDto) {
    const created = await this.prisma.historyDate.create({ data });
    await this.invalidateCache();
    return created;
  }

  async updateHistoryDate(id: string, data: UpdateHistoryDateDto) {
    const existing = await this.getHistoryDateById(id);
    const updated = await this.prisma.historyDate.update({
      where: { id },
      data,
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deleteHistoryDate(id: string) {
    const existing = await this.getHistoryDateById(id);
    const deleted = await this.prisma.historyDate.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 7. EMBLÈMES & SCEAUX D'ÉTAT (NationalEmblem)
  // ==========================================
  async getNationalEmblems(all = false, query?: HistoryChronologyQueryDto) {
    const [rows, timelineConfig] = await Promise.all([
      this.prisma.nationalEmblem.findMany({
        where: all ? undefined : { status: 'PUBLISHED' },
        orderBy: { orderIndex: 'asc' },
      }),
      this.getTimelineConfig(),
    ]);

    const enriched = rows.map((row) => ({
      ...row,
      chronology: buildNationalEmblemChronology(
        row,
        timelineConfig.emblemsStepYears,
      ),
    }));

    const { periods, unknownCount } = generateDynamicPeriodsFromItems(enriched);
    const hasFilterQuery = Boolean(
      query &&
        (query.periodId ||
          query.periodStart ||
          query.unknownDate ||
          query.regimeType ||
          query.search ||
          query.paginated === 'true'),
    );

    if (!hasFilterQuery) {
      return enriched;
    }

    const bounds = this.resolveQueryPeriodBounds(query);
    const search = query?.search?.trim().toLowerCase() || '';
    const onlyUnknown =
      query?.unknownDate === 'true' || query?.periodId === UNKNOWN_PERIOD_ID;

    const filtered = enriched.filter((item) => {
      if (onlyUnknown && !item.chronology.isDateUnknown) return false;
      if (bounds) {
        if (item.chronology.startYear === null) return false;
        const endY =
          item.chronology.isOngoing && item.chronology.endYear === null
            ? new Date().getUTCFullYear()
            : item.chronology.endYear;
        const matchesBounds = doesIntervalOverlapPeriod(
          item.chronology.startYear,
          endY,
          bounds.startYear,
          bounds.endYear,
        );
        if (!matchesBounds) return false;
      }
      if (query?.regimeType && query.regimeType !== 'ALL') {
        if (item.chronology.regimeType !== query.regimeType) return false;
      }
      if (search) {
        const hay = `${item.period} ${item.government} ${item.descriptionFr}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (query?.paginated === 'true') {
      const pageNum = query.page ? Number(query.page) : 1;
      const limitNum = query.limit ? Number(query.limit) : 20;
      return {
        ...applyTimelinePagination(filtered, pageNum, limitNum),
        periods,
        unknownCount,
      };
    }

    return filtered;
  }

  async getNationalEmblemById(id: string) {
    const item = await this.prisma.nationalEmblem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Emblème d'État ${id} introuvable`);
    return item;
  }

  async createNationalEmblem(data: CreateNationalEmblemDto) {
    const created = await this.prisma.nationalEmblem.create({ data });
    await this.invalidateCache();
    return created;
  }

  async updateNationalEmblem(id: string, data: UpdateNationalEmblemDto) {
    const existing = await this.getNationalEmblemById(id);
    const updated = await this.prisma.nationalEmblem.update({
      where: { id },
      data,
    });
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== data.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return updated;
  }

  async deleteNationalEmblem(id: string) {
    const existing = await this.getNationalEmblemById(id);
    const deleted = await this.prisma.nationalEmblem.delete({ where: { id } });
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }
    await this.invalidateCache();
    return deleted;
  }

  // ==========================================
  // 8. ENGAGEMENT, STATISTIQUES & SIGNALEMENTS
  // ==========================================
  async recordView(entity: string, id: string) {
    const redisKey = `kanto:views:history:${entity}:${id}`;
    let views = 1;
    try {
      const res = await this.redis.incr(redisKey);
      if (typeof res === 'number') {
        views = res;
      }
    } catch {
      // Ignorer si redis indisponible
    }
    this.logger.log(
      `[History] Vue incrementee sur ${entity} ID ${id} (total: ${views})`,
    );
    return { success: true, entity, id, views };
  }

  async reportHistory(dto: ReportHistoryDto, userId?: string) {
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
      typo: 'TYPO',
      meaning: 'INCORRECT_MEANING',
      error: 'INCORRECT_MEANING',
      outdated: 'OTHER',
      inappropriate: 'INAPPROPRIATE',
      other: 'OTHER',
    };

    const reason = (dto.reason && reportReasonMap[dto.reason]) || 'OTHER';
    const description =
      `[Entité: ${dto.entity} | Réf: ${dto.contentId}] ${dto.description || ''}`.trim();

    const report = await this.prisma.contentReport.create({
      data: {
        userId: userId || null,
        reason,
        description,
      },
    });

    this.logger.log(
      `[History] Signalement recu pour ${dto.entity} ID ${dto.contentId} par ${userId || 'anonyme'} (Raison: ${reason})`,
    );

    return { success: true, reportId: report.id };
  }
}
