import {
  Injectable,
  Logger,
  OnModuleInit,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CloudinaryService } from '../integrations/cloudinary/cloudinary.service.js';
import { INITIAL_MODULES } from './constants/initial-modules.constant.js';
import {
  type AppUiLanguageConfigDto,
  type UpdateAppUiLanguageConfigInput,
  buildNextUiLanguageConfig,
  formatAppUiLanguageConfig,
} from '../common/utils/language-preferences.util.js';
import {
  type InfoBannerConfigDto,
  type UpdateInfoBannerConfigInput,
  buildNextInfoBannerConfig,
  formatInfoBannerConfig,
  getDefaultPlacementsMap,
} from './constants/info-banner-placements.constant.js';

import {
  CACHE_KEYS,
  CACHE_TTL,
} from '../common/constants/cache.constant.js';

const CACHE_KEY_PUBLIC_LOCKS = CACHE_KEYS.LOCKS_PUBLIC;
const CACHE_KEY_UI_LANGUAGES = CACHE_KEYS.LOCKS_UI_LANGUAGES;
const CACHE_KEY_INFO_BANNERS = CACHE_KEYS.LOCKS_INFO_BANNERS;
const CACHE_TTL_SECONDS = CACHE_TTL.SHORT; // 5 minutes

@Injectable()
export class LocksService implements OnModuleInit {
  private readonly logger = new Logger(LocksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async onModuleInit() {
    await this.ensureSchemaUpToDate();
    await this.seedInitialModulesIfEmpty();
    await this.cleanupUnauthenticSlam();
  }

  /**
   * Garantit de façon idempotente que les colonnes et tables système UI existent en base de données.
   */
  private async ensureSchemaUpToDate() {
    try {
      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE "module_locks" ADD COLUMN IF NOT EXISTS "isVisible" BOOLEAN NOT NULL DEFAULT true;
        CREATE INDEX IF NOT EXISTS "module_locks_isVisible_idx" ON "module_locks"("isVisible");
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "uiLocale" TEXT DEFAULT 'fr';
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "preferredContentLanguages" TEXT[] NOT NULL DEFAULT ARRAY['mg', 'fr']::TEXT[];
        CREATE TABLE IF NOT EXISTS "app_ui_language_configs" (
          "id" TEXT NOT NULL DEFAULT 'default',
          "enabledUiLocales" TEXT[] NOT NULL DEFAULT ARRAY['fr', 'mg']::TEXT[],
          "defaultUiLocale" TEXT NOT NULL DEFAULT 'fr',
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "app_ui_language_configs_pkey" PRIMARY KEY ("id")
        );
        CREATE TABLE IF NOT EXISTS "info_banner_configs" (
          "id" TEXT NOT NULL DEFAULT 'default',
          "globalEnabled" BOOLEAN NOT NULL DEFAULT true,
          "placements" JSONB NOT NULL DEFAULT '{}'::jsonb,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "info_banner_configs_pkey" PRIMARY KEY ("id")
        );
      `);
      this.logger.log(
        '✅ [ModuleLock] Schéma base de données module_locks, app_ui_language_configs & info_banner_configs à jour.',
      );
    } catch (err: unknown) {
      this.logger.debug(
        `Vérification auto-schéma module_locks : ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Initialise les modules s'ils n'existent pas encore dans la base de données.
   */
  async seedInitialModulesIfEmpty() {
    try {
      const count = await this.prisma.moduleLock.count();
      if (count === 0) {
        this.logger.log(
          '🌱 Initialisation des 17 modules (jeux, catégories, features)...',
        );
        for (const item of INITIAL_MODULES) {
          await this.prisma.moduleLock.create({
            data: {
              key: item.key,
              type: item.type,
              nameFr: item.nameFr,
              nameMg: item.nameMg,
              imageUrl: item.imageUrl || null,
              bgImageUrl: item.bgImageUrl || null,
              isLocked: item.isLocked,
              lockReason: item.lockReason,
              isVisible: item.isVisible !== undefined ? item.isVisible : true,
              minTier: item.minTier || 'FREE',
            },
          });
        }
        this.logger.log('✅ Initialisation des modules terminée.');
      } else {
        // Assure que toute nouvelle clé de module est ajoutée si manquante et hydrate les images manquantes
        for (const item of INITIAL_MODULES) {
          const exists = await this.prisma.moduleLock.findUnique({
            where: { key: item.key },
          });
          if (!exists) {
            await this.prisma.moduleLock.create({
              data: {
                key: item.key,
                type: item.type,
                nameFr: item.nameFr,
                nameMg: item.nameMg,
                imageUrl: item.imageUrl || null,
                isLocked: item.isLocked,
                lockReason: item.lockReason,
                isVisible: item.isVisible !== undefined ? item.isVisible : true,
                minTier: item.minTier || 'FREE',
              },
            });
            this.logger.log(`➕ Nouveau module ajouté : ${item.key}`);
          } else {
            const updatePayload: {
              imageUrl?: string;
              nameFr?: string;
              nameMg?: string;
            } = {};
            if (!exists.imageUrl && item.imageUrl) {
              updatePayload.imageUrl = item.imageUrl;
            }
            if (
              item.key === 'category:discours' &&
              (exists.nameFr === 'Discours & Kabary' ||
                exists.nameMg === 'Kabary Malagasy')
            ) {
              updatePayload.nameFr = item.nameFr;
              updatePayload.nameMg = item.nameMg;
            }

            if (Object.keys(updatePayload).length > 0) {
              await this.prisma.moduleLock.update({
                where: { key: item.key },
                data: updatePayload,
              });
              await this.redisService.del(CACHE_KEY_PUBLIC_LOCKS);
              this.logger.log(
                `🖼️ Métadonnées par défaut actualisées pour le module : ${item.key}`,
              );
            }
          }
        }
      }
    } catch (error) {
      this.logger.error("Erreur lors de l'initialisation des modules :", error);
    }
  }

  /**
   * Retourne la vue publique / mobile des verrous et de la visibilité.
   * Mis en cache dans Redis.
   */
  async getPublicLocks(): Promise<
    Record<
      string,
      {
        isLocked: boolean;
        lockReason?: string;
        isVisible?: boolean;
        imageUrl?: string;
        bgImageUrl?: string;
        nameFr?: string;
        nameMg?: string;
        type?: string;
      }
    >
  > {
    try {
      const cached = await this.redisService.get<
        Record<
          string,
          {
            isLocked: boolean;
            lockReason?: string;
            isVisible?: boolean;
            imageUrl?: string;
            nameFr?: string;
            nameMg?: string;
            type?: string;
          }
        >
      >(CACHE_KEY_PUBLIC_LOCKS);
      if (cached) {
        return cached;
      }
    } catch {
      this.logger.debug('Cache Redis ignoré, lecture directe base de données.');
    }

    try {
      const records = await this.prisma.moduleLock.findMany({
        select: {
          key: true,
          type: true,
          nameFr: true,
          nameMg: true,
          imageUrl: true,
          bgImageUrl: true,
          isLocked: true,
          lockReason: true,
          isVisible: true,
        },
      });

      const result: Record<
        string,
        {
          isLocked: boolean;
          lockReason?: string;
          isVisible: boolean;
          imageUrl?: string;
          bgImageUrl?: string;
          nameFr?: string;
          nameMg?: string;
          type?: string;
        }
      > = {};

      for (const r of records) {
        result[r.key] = {
          isLocked: r.isLocked,
          lockReason: r.lockReason || undefined,
          isVisible: r.isVisible,
          imageUrl: r.imageUrl || undefined,
          bgImageUrl: r.bgImageUrl || undefined,
          nameFr: r.nameFr,
          nameMg: r.nameMg,
          type: r.type,
        };
      }

      try {
        await this.redisService.set(
          CACHE_KEY_PUBLIC_LOCKS,
          result,
          CACHE_TTL_SECONDS,
        );
      } catch (err: unknown) {
        this.logger.debug(
          `Erreur sauvegarde cache locks : ${err instanceof Error ? err.message : String(err)}`,
        );
      }

      return result;
    } catch (dbError) {
      this.logger.error(
        'Erreur getPublicLocks BD, bascule sur INITIAL_MODULES :',
        dbError,
      );
      const fallbackResult: Record<
        string,
        {
          isLocked: boolean;
          lockReason?: string;
          isVisible: boolean;
          imageUrl?: string;
          bgImageUrl?: string;
          nameFr?: string;
          nameMg?: string;
          type?: string;
        }
      > = {};

      for (const m of INITIAL_MODULES) {
        fallbackResult[m.key] = {
          isLocked: m.isLocked,
          lockReason: m.lockReason || undefined,
          isVisible: m.isVisible !== undefined ? m.isVisible : true,
          imageUrl: m.imageUrl || undefined,
          bgImageUrl: m.bgImageUrl || undefined,
          nameFr: m.nameFr,
          nameMg: m.nameMg,
          type: m.type,
        };
      }
      return fallbackResult;
    }
  }

  /**
   * Retourne l'état public d'un module par sa clé (accès mobile / public).
   */
  async getPublicLockByKey(key: string) {
    const decodedKey = decodeURIComponent(key).trim();
    const r = await this.prisma.moduleLock.findUnique({
      where: { key: decodedKey },
      select: {
        key: true,
        type: true,
        nameFr: true,
        nameMg: true,
        imageUrl: true,
        bgImageUrl: true,
        isLocked: true,
        lockReason: true,
        isVisible: true,
      },
    });

    if (!r) {
      throw new NotFoundException(
        `Module avec la clé "${decodedKey}" non trouvé.`,
      );
    }

    return {
      isLocked: r.isLocked,
      lockReason: r.lockReason || undefined,
      isVisible: r.isVisible,
      imageUrl: r.imageUrl || undefined,
      bgImageUrl: r.bgImageUrl || undefined,
      nameFr: r.nameFr,
      nameMg: r.nameMg,
      type: r.type,
    };
  }

  /**
   * Retourne la liste complète pour l'administration (avec fallback résilient).
   */
  async getAdminLocks(type?: 'GAME' | 'CATEGORY' | 'FEATURE') {
    try {
      const where = type ? { type } : {};
      const modules = await this.prisma.moduleLock.findMany({
        where,
        orderBy: [{ type: 'asc' }, { nameFr: 'asc' }],
      });

      const total = modules.length;
      const locked = modules.filter((m) => m.isLocked).length;
      const active = total - locked;

      return {
        stats: {
          total,
          locked,
          active,
        },
        modules,
      };
    } catch (error) {
      this.logger.error(
        'Erreur getAdminLocks (bascule sur les modules par défaut) :',
        error,
      );
      const fallbackModules = INITIAL_MODULES.map((item, idx) => ({
        id: `default-${idx}`,
        key: item.key,
        type: item.type,
        nameFr: item.nameFr,
        nameMg: item.nameMg,
        imageUrl: item.imageUrl || null,
        bgImageUrl: item.bgImageUrl || null,
        isLocked: item.isLocked,
        lockReason: item.lockReason || null,
        isVisible: item.isVisible !== undefined ? item.isVisible : true,
        minTier: item.minTier || 'FREE',
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const filtered = type
        ? fallbackModules.filter((m) => m.type === type)
        : fallbackModules;

      return {
        stats: {
          total: filtered.length,
          locked: filtered.filter((m) => m.isLocked).length,
          active: filtered.filter((m) => !m.isLocked).length,
        },
        modules: filtered,
      };
    }
  }

  /**
   * Retourne les informations complètes d'un module par sa clé (administration).
   */
  async getAdminLockByKey(key: string) {
    const decodedKey = decodeURIComponent(key).trim();
    const moduleLock = await this.prisma.moduleLock.findUnique({
      where: { key: decodedKey },
    });

    if (!moduleLock) {
      throw new NotFoundException(
        `Module avec la clé "${decodedKey}" non trouvé.`,
      );
    }

    return moduleLock;
  }

  /**
   * Crée un nouveau module (Jeu ou Catégorie) avec son image.
   */
  async createModule(data: {
    key: string;
    type: 'GAME' | 'CATEGORY' | 'FEATURE';
    nameFr: string;
    nameMg: string;
    imageUrl?: string | null;
    bgImageUrl?: string | null;
    isLocked?: boolean;
    lockReason?: string | null;
    isVisible?: boolean;
    minTier?: string;
  }) {
    if (!data?.key || typeof data.key !== 'string' || !data.key.trim()) {
      throw new BadRequestException("La clé d'identification est requise.");
    }
    if (!data?.nameFr || !data?.nameMg) {
      throw new BadRequestException(
        'Les noms français et malgache sont requis.',
      );
    }

    const trimmedKey = data.key.trim();

    const existing = await this.prisma.moduleLock.findUnique({
      where: { key: trimmedKey },
    });

    if (existing) {
      throw new ConflictException(
        `Un module avec la clé "${trimmedKey}" existe déjà.`,
      );
    }

    const created = await this.prisma.moduleLock.create({
      data: {
        key: trimmedKey,
        type: data.type,
        nameFr: data.nameFr.trim(),
        nameMg: data.nameMg.trim(),
        imageUrl: data.imageUrl?.trim() || null,
        bgImageUrl: data.bgImageUrl?.trim() || null,
        isLocked: data.isLocked || false,
        lockReason: data.lockReason?.trim() || null,
        isVisible: data.isVisible !== undefined ? data.isVisible : true,
        minTier: data.minTier?.trim() || 'FREE',
      },
    });

    // Invalide le cache public Redis
    try {
      await this.redisService.del(CACHE_KEY_PUBLIC_LOCKS);
    } catch {
      // Ignorer l'erreur d'invalidation Redis
    }

    this.logger.log(
      `✨ [ModuleLock] Nouveau module créé : ${created.key} (${created.nameFr}, isVisible: ${created.isVisible})`,
    );
    return created;
  }

  /**
   * Met à jour les informations, l'image et le statut d'un module.
   */
  async updateModuleLock(
    key: string,
    data: {
      nameFr?: string;
      nameMg?: string;
      type?: 'GAME' | 'CATEGORY' | 'FEATURE';
      imageUrl?: string | null;
      bgImageUrl?: string | null;
      isLocked?: boolean;
      lockReason?: string | null;
      isVisible?: boolean;
      minTier?: string;
    },
  ) {
    const existing = await this.prisma.moduleLock.findUnique({
      where: { key },
    });

    if (!existing) {
      throw new NotFoundException(`Module avec la clé "${key}" non trouvé.`);
    }

    // Règle stricte : interdiction de désactiver les deux langues de l'application
    if (key === 'language:fr' || key === 'language:mg') {
      const willBeLocked =
        data.isLocked !== undefined ? data.isLocked : existing.isLocked;
      const willBeVisible =
        data.isVisible !== undefined ? data.isVisible : existing.isVisible;
      const willBeActive = !willBeLocked && willBeVisible;
      if (!willBeActive) {
        const otherKey = key === 'language:fr' ? 'language:mg' : 'language:fr';
        const other = await this.prisma.moduleLock.findUnique({
          where: { key: otherKey },
        });
        const isOtherActive = other ? !other.isLocked && other.isVisible : true;
        if (!isOtherActive) {
          throw new BadRequestException(
            "Impossible de désactiver toutes les langues : au moins une langue d'application ('fr' ou 'mg') doit obligatoirement rester active.",
          );
        }
      }
    }

    const updated = await this.prisma.moduleLock.update({
      where: { key },
      data: {
        nameFr:
          data.nameFr !== undefined ? data.nameFr.trim() : existing.nameFr,
        nameMg:
          data.nameMg !== undefined ? data.nameMg.trim() : existing.nameMg,
        type: data.type !== undefined ? data.type : existing.type,
        imageUrl:
          data.imageUrl !== undefined
            ? data.imageUrl?.trim() || null
            : existing.imageUrl,
        bgImageUrl:
          data.bgImageUrl !== undefined
            ? data.bgImageUrl?.trim() || null
            : existing.bgImageUrl,
        isLocked:
          data.isLocked !== undefined ? data.isLocked : existing.isLocked,
        lockReason:
          data.lockReason !== undefined
            ? data.lockReason?.trim() || null
            : existing.lockReason,
        isVisible:
          data.isVisible !== undefined ? data.isVisible : existing.isVisible,
        minTier: data.minTier !== undefined ? data.minTier : existing.minTier,
      },
    });

    // Suppression automatique de l'ancienne image si remplacée
    if (
      data.imageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== updated.imageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }

    // Suppression automatique de l'ancien fond si remplacé
    if (
      data.bgImageUrl !== undefined &&
      existing.bgImageUrl &&
      existing.bgImageUrl !== updated.bgImageUrl
    ) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.bgImageUrl)
        .catch(() => {});
    }

    // Invalide le cache public Redis
    try {
      await this.redisService.del(CACHE_KEY_PUBLIC_LOCKS);
      if (key === 'language:fr' || key === 'language:mg') {
        await this.redisService.del(CACHE_KEY_UI_LANGUAGES);
      }
    } catch {
      // Ignorer l'erreur d'invalidation Redis
    }

    if (key === 'language:fr' || key === 'language:mg') {
      await this.syncUiConfigFromModuleLocks();
    }

    this.logger.log(
      `[ModuleLock] "${key}" mis à jour : isLocked=${updated.isLocked}, isVisible=${updated.isVisible} (Image: ${updated.imageUrl || 'aucune'}, Fond: ${updated.bgImageUrl || 'aucun'})`,
    );

    return updated;
  }

  /**
   * Bascule ou définit explicitement la visibilité d'un module dans l'application mobile.
   */
  async toggleVisibility(key: string, isVisible?: boolean) {
    const existing = await this.prisma.moduleLock.findUnique({
      where: { key },
    });

    if (!existing) {
      throw new NotFoundException(`Module avec la clé "${key}" non trouvé.`);
    }

    const nextVisibility =
      isVisible !== undefined ? isVisible : !existing.isVisible;

    if ((key === 'language:fr' || key === 'language:mg') && !nextVisibility) {
      const otherKey = key === 'language:fr' ? 'language:mg' : 'language:fr';
      const other = await this.prisma.moduleLock.findUnique({
        where: { key: otherKey },
      });
      const isOtherActive = other ? !other.isLocked && other.isVisible : true;
      if (!isOtherActive) {
        throw new BadRequestException(
          "Impossible de masquer toutes les langues : au moins une langue d'application ('fr' ou 'mg') doit obligatoirement rester active.",
        );
      }
    }

    const updated = await this.prisma.moduleLock.update({
      where: { key },
      data: { isVisible: nextVisibility },
    });

    // Invalide le cache public Redis
    try {
      await this.redisService.del(CACHE_KEY_PUBLIC_LOCKS);
      if (key === 'language:fr' || key === 'language:mg') {
        await this.redisService.del(CACHE_KEY_UI_LANGUAGES);
      }
    } catch {
      // Ignorer l'erreur d'invalidation Redis
    }

    if (key === 'language:fr' || key === 'language:mg') {
      await this.syncUiConfigFromModuleLocks();
    }

    this.logger.log(
      `👁️ [ModuleLock] Visibilité de "${key}" modifiée : isVisible=${updated.isVisible}`,
    );

    return updated;
  }

  /**
   * Supprime un module (jeu ou catégorie) et son illustration Cloudinary.
   */
  async deleteModuleLock(key: string) {
    if (key === 'language:fr' || key === 'language:mg') {
      throw new BadRequestException(
        "Les modules de langue système de l'application ne peuvent pas être supprimés.",
      );
    }
    const existing = await this.prisma.moduleLock.findUnique({
      where: { key },
    });

    if (!existing) {
      throw new NotFoundException(`Module avec la clé "${key}" non trouvé.`);
    }

    await this.prisma.moduleLock.delete({
      where: { key },
    });

    // Suppression de l'illustration associée
    if (existing.imageUrl) {
      this.cloudinaryService
        .deleteMediaFromUrl(existing.imageUrl)
        .catch(() => {});
    }

    // Invalide le cache public Redis
    try {
      await this.redisService.del(CACHE_KEY_PUBLIC_LOCKS);
      if (key === 'language:fr' || key === 'language:mg') {
        await this.redisService.del(CACHE_KEY_UI_LANGUAGES);
      }
    } catch {
      // Ignorer l'erreur d'invalidation Redis
    }

    if (key === 'language:fr' || key === 'language:mg') {
      await this.syncUiConfigFromModuleLocks();
    }

    this.logger.log(`🗑️ [ModuleLock] Module supprimé : ${key}`);
    return { success: true, deletedKey: key };
  }

  /**
   * Sauvegarde une image uploadée en base64 vers Cloudinary CDN (avec fallback local si non configuré)
   */
  async saveUploadedImage(
    base64Data: string,
    originalName?: string,
    subfolder = 'modules',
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
    const safeSubfolder =
      (subfolder || 'modules').replace(/[^a-zA-Z0-9_-]/g, '') || 'modules';

    if (this.cloudinaryService.isConfigured()) {
      try {
        const cloudinaryUrl = await this.cloudinaryService.uploadImageBase64(
          base64Data,
          originalName,
          `kanto/images/${safeSubfolder}`,
        );
        this.logger.log(
          `[Cloudinary] Image hébergée avec succès : ${cloudinaryUrl}`,
        );
        return { url: cloudinaryUrl, provider: 'cloudinary' };
      } catch (err: unknown) {
        this.logger.error(
          `[Cloudinary] Erreur upload image, bascule sur stockage local : ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    } else {
      this.logger.warn(
        `[Cloudinary] Non configuré — enregistrement local dans uploads/${safeSubfolder}/`,
      );
    }

    const uploadDir = path.resolve(process.cwd(), 'uploads', safeSubfolder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const safeName = originalName
      ? originalName
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .toLowerCase()
      : 'image';
    const fileName = `${safeName}-${Date.now()}.${extension}`;
    const filePath = path.join(uploadDir, fileName);

    fs.writeFileSync(filePath, buffer);

    this.logger.log(
      `[Local] Image enregistrée en local : /uploads/${safeSubfolder}/${fileName}`,
    );
    return { url: `/uploads/${safeSubfolder}/${fileName}`, provider: 'local' };
  }
  /**
   * Synchronise AppUiLanguageConfig à partir des verrous module_locks ('language:fr' / 'language:mg')
   * lorsqu'un administrateur modifie directement un verrou système dans /locks.
   */
  private async syncUiConfigFromModuleLocks(): Promise<void> {
    if (!this.prisma.appUiLanguageConfig?.upsert) return;
    try {
      const [frLock, mgLock, existingConfig] = await Promise.all([
        this.prisma.moduleLock.findUnique({ where: { key: 'language:fr' } }),
        this.prisma.moduleLock.findUnique({ where: { key: 'language:mg' } }),
        this.prisma.appUiLanguageConfig.findUnique({
          where: { id: 'default' },
        }),
      ]);

      const frActive = frLock ? !frLock.isLocked && frLock.isVisible : true;
      const mgActive = mgLock ? !mgLock.isLocked && mgLock.isVisible : true;
      const enabled: ('fr' | 'mg')[] = [];
      if (frActive) enabled.push('fr');
      if (mgActive) enabled.push('mg');
      if (enabled.length === 0) return;

      const formatted = formatAppUiLanguageConfig(
        enabled,
        existingConfig?.defaultUiLocale,
      );

      await this.prisma.appUiLanguageConfig.upsert({
        where: { id: 'default' },
        create: {
          id: 'default',
          enabledUiLocales: formatted.enabledUiLocales,
          defaultUiLocale: formatted.defaultUiLocale,
        },
        update: {
          enabledUiLocales: formatted.enabledUiLocales,
          defaultUiLocale: formatted.defaultUiLocale,
        },
      });
    } catch {
      // Ignorer en environnement sans table dédiée
    }
  }

  /**
   * Retourne l'état d'activation et la langue par défaut de l'INTERFACE (UI uniquement).
   * N'affecte jamais la disponibilité ou la visibilité des contenus culturels.
   */
  async getAppLanguages(skipCache = false): Promise<AppUiLanguageConfigDto> {
    if (!skipCache) {
      try {
        const cached = await this.redisService.get<AppUiLanguageConfigDto>(
          CACHE_KEY_UI_LANGUAGES,
        );
        if (cached && Array.isArray(cached.enabledUiLocales)) {
          return formatAppUiLanguageConfig(
            cached.enabledUiLocales,
            cached.defaultUiLocale ?? cached.defaultLanguage,
          );
        }
      } catch {
        // Ignorer cache Redis indisponible
      }
    }

    try {
      const storedConfig = await this.prisma.appUiLanguageConfig?.findUnique({
        where: { id: 'default' },
      });
      if (storedConfig) {
        const formatted = formatAppUiLanguageConfig(
          storedConfig.enabledUiLocales,
          storedConfig.defaultUiLocale,
        );
        try {
          await this.redisService.set(
            CACHE_KEY_UI_LANGUAGES,
            formatted,
            CACHE_TTL_SECONDS,
          );
        } catch {
          // Ignorer cache Redis indisponible
        }
        return formatted;
      }
    } catch {
      // Fallback silencieux vers moduleLock
    }

    const [frLock, mgLock] = await Promise.all([
      this.prisma.moduleLock.findUnique({ where: { key: 'language:fr' } }),
      this.prisma.moduleLock.findUnique({ where: { key: 'language:mg' } }),
    ]);

    const frActive = frLock ? !frLock.isLocked && frLock.isVisible : true;
    const mgActive = mgLock ? !mgLock.isLocked && mgLock.isVisible : true;

    const activeLanguages: ('fr' | 'mg')[] = [];
    if (frActive) activeLanguages.push('fr');
    if (mgActive) activeLanguages.push('mg');

    const formatted = formatAppUiLanguageConfig(
      activeLanguages,
      frActive ? 'fr' : 'mg',
    );

    if (this.prisma.appUiLanguageConfig?.upsert) {
      try {
        await this.prisma.appUiLanguageConfig.upsert({
          where: { id: 'default' },
          create: {
            id: 'default',
            enabledUiLocales: formatted.enabledUiLocales,
            defaultUiLocale: formatted.defaultUiLocale,
          },
          update: {},
        });
      } catch {
        // Ignorer en cas de mock partiel
      }
    }

    try {
      await this.redisService.set(
        CACHE_KEY_UI_LANGUAGES,
        formatted,
        CACHE_TTL_SECONDS,
      );
    } catch {
      // Ignorer cache Redis indisponible
    }

    return formatted;
  }

  /**
   * Met à jour la configuration globale des langues de l'INTERFACE (UI uniquement).
   * - Interdit strictement de désactiver la dernière langue d'interface active.
   * - Garantit la cohérence de defaultUiLocale avec enabledUiLocales.
   * - N'affecte ni ne supprime aucun contenu rédigé en français ou en malgache.
   */
  async updateAppLanguages(
    data: UpdateAppUiLanguageConfigInput,
  ): Promise<AppUiLanguageConfigDto> {
    const current = await this.getAppLanguages(true);
    const next = buildNextUiLanguageConfig(data, current);
    const nextFr = next.fr;
    const nextMg = next.mg;

    const ops: Promise<unknown>[] = [
      this.prisma.moduleLock.upsert({
        where: { key: 'language:fr' },
        create: {
          key: 'language:fr',
          type: 'FEATURE',
          nameFr: 'Langue Française (Interface UI)',
          nameMg: 'Fiteny Frantsay (Endrika)',
          isLocked: !nextFr,
          isVisible: nextFr,
          lockReason: nextFr
            ? null
            : "Langue d'interface temporairement désactivée par l'administration",
        },
        update: {
          isLocked: !nextFr,
          isVisible: nextFr,
          lockReason: nextFr
            ? null
            : "Langue d'interface temporairement désactivée par l'administration",
        },
      }),
      this.prisma.moduleLock.upsert({
        where: { key: 'language:mg' },
        create: {
          key: 'language:mg',
          type: 'FEATURE',
          nameFr: 'Langue Malagasy (Interface UI)',
          nameMg: 'Fiteny Malagasy (Endrika)',
          isLocked: !nextMg,
          isVisible: nextMg,
          lockReason: nextMg
            ? null
            : "Langue d'interface temporairement désactivée par l'administration",
        },
        update: {
          isLocked: !nextMg,
          isVisible: nextMg,
          lockReason: nextMg
            ? null
            : "Langue d'interface temporairement désactivée par l'administration",
        },
      }),
    ];

    if (this.prisma.appUiLanguageConfig?.upsert) {
      ops.push(
        this.prisma.appUiLanguageConfig.upsert({
          where: { id: 'default' },
          create: {
            id: 'default',
            enabledUiLocales: next.enabledUiLocales,
            defaultUiLocale: next.defaultUiLocale,
          },
          update: {
            enabledUiLocales: next.enabledUiLocales,
            defaultUiLocale: next.defaultUiLocale,
          },
        }),
      );
    }

    await Promise.all(ops);

    try {
      await Promise.all([
        this.redisService.del(CACHE_KEY_PUBLIC_LOCKS),
        this.redisService.del(CACHE_KEY_UI_LANGUAGES),
      ]);
    } catch {
      // Ignorer erreur Redis
    }

    this.logger.log(
      `🌐 [AppUiLanguages] Langues UI mises à jour : enabled=${JSON.stringify(next.enabledUiLocales)}, default=${next.defaultUiLocale}`,
    );

    return next;
  }

  /**
   * Retourne la configuration d'activation (globale et par emplacement)
   * des bandeaux d'information / avertissement dans l'application mobile.
   */
  async getInfoBannerConfig(
    skipCache = false,
    persistIfMissing = true,
  ): Promise<InfoBannerConfigDto> {
    if (!skipCache) {
      try {
        const cached = await this.redisService.get<InfoBannerConfigDto>(
          CACHE_KEY_INFO_BANNERS,
        );
        if (cached && typeof cached.globalEnabled === 'boolean') {
          return formatInfoBannerConfig(
            cached.globalEnabled,
            cached.placements,
          );
        }
      } catch {
        // Ignorer cache Redis indisponible
      }
    }

    try {
      const stored = await this.prisma.infoBannerConfig?.findUnique({
        where: { id: 'default' },
      });

      const formatted = stored
        ? formatInfoBannerConfig(stored.globalEnabled, stored.placements)
        : formatInfoBannerConfig(true, getDefaultPlacementsMap(true));

      if (!stored && persistIfMissing && this.prisma.infoBannerConfig?.upsert) {
        try {
          await this.prisma.infoBannerConfig.upsert({
            where: { id: 'default' },
            create: {
              id: 'default',
              globalEnabled: formatted.globalEnabled,
              placements: formatted.placements,
            },
            update: {},
          });
        } catch {
          // Ignorer en cas d'erreur d'initialisation concurrente
        }
      }

      try {
        await this.redisService.set(
          CACHE_KEY_INFO_BANNERS,
          formatted,
          CACHE_TTL_SECONDS,
        );
      } catch {
        // Ignorer cache Redis indisponible
      }

      return formatted;
    } catch (error) {
      this.logger.warn(
        `[InfoBannerConfig] Fallback par défaut suite à erreur BD : ${error instanceof Error ? error.message : String(error)}`,
      );
      return formatInfoBannerConfig(true, getDefaultPlacementsMap(true));
    }
  }

  /**
   * Met à jour la configuration globale ou unitaire des bandeaux d'information.
   */
  async updateInfoBannerConfig(
    data: UpdateInfoBannerConfigInput,
  ): Promise<InfoBannerConfigDto> {
    const current = await this.getInfoBannerConfig(true, false);
    const next = buildNextInfoBannerConfig(data, current);

    if (this.prisma.infoBannerConfig?.upsert) {
      await this.prisma.infoBannerConfig.upsert({
        where: { id: 'default' },
        create: {
          id: 'default',
          globalEnabled: next.globalEnabled,
          placements: next.placements,
        },
        update: {
          globalEnabled: next.globalEnabled,
          placements: next.placements,
        },
      });
    }

    try {
      await this.redisService.del(CACHE_KEY_INFO_BANNERS);
    } catch {
      // Ignorer cache Redis indisponible
    }

    this.logger.log(
      `ℹ️ [InfoBannerConfig] Mis à jour : globalEnabled=${next.globalEnabled}, actifs=${next.activeCount}/${next.totalCount}`,
    );

    return next;
  }

  /**
   * Masque la catégorie Slam non authentifiée (y compris pour les builds mobiles déjà publiés)
   * et purge de façon idempotente toute éventuelle entrée Slam fictive en base.
   */
  async cleanupUnauthenticSlam(): Promise<{
    deletedPoesies: number;
    moduleHidden: boolean;
    bannerCleaned: boolean;
  }> {
    let deletedPoesies = 0;
    let moduleHidden = false;
    let bannerCleaned = false;

    try {
      const slamConfig = INITIAL_MODULES.find((m) => m.key === 'category:slam');
      if (this.prisma.moduleLock?.upsert) {
        await this.prisma.moduleLock.upsert({
          where: { key: 'category:slam' },
          create: {
            key: 'category:slam',
            type: 'CATEGORY',
            nameFr: slamConfig?.nameFr || 'Slam Poésie',
            nameMg: slamConfig?.nameMg || 'Slam Malagasy',
            imageUrl: null,
            bgImageUrl: null,
            isLocked: true,
            lockReason:
              slamConfig?.lockReason ||
              "Contenus en attente d'authentification.",
            isVisible: false,
            minTier: 'FREE',
          },
          update: {
            isLocked: true,
            isVisible: false,
            lockReason:
              slamConfig?.lockReason ||
              "Contenus en attente d'authentification.",
          },
        });
        moduleHidden = true;
      }

      if (this.prisma.poesie?.deleteMany) {
        const deleted = await this.prisma.poesie.deleteMany({
          where: {
            OR: [
              { category: { equals: 'slam', mode: 'insensitive' } },
              { slug: { in: ['slam-1', 'slam-2', 'slam-3'] } },
            ],
          },
        });
        deletedPoesies = deleted.count;
      }

      if (this.prisma.infoBannerConfig?.findUnique) {
        const bannerCfg = await this.prisma.infoBannerConfig.findUnique({
          where: { id: 'default' },
        });
        if (
          bannerCfg &&
          bannerCfg.placements &&
          typeof bannerCfg.placements === 'object' &&
          !Array.isArray(bannerCfg.placements) &&
          Object.prototype.hasOwnProperty.call(bannerCfg.placements, 'slam')
        ) {
          const placements = {
            ...(bannerCfg.placements as Record<string, unknown>),
          };
          delete placements.slam;
          await this.prisma.infoBannerConfig.update({
            where: { id: 'default' },
            data: { placements: placements as any },
          });
          bannerCleaned = true;
        }
      }

      await Promise.allSettled([
        this.redisService.del(CACHE_KEY_PUBLIC_LOCKS),
        this.redisService.del(CACHE_KEY_INFO_BANNERS),
      ]);

      if (deletedPoesies > 0 || bannerCleaned) {
        this.logger.log(
          `🧹 [SlamCleanup] category:slam masqué, poesies supprimées=${deletedPoesies}, bannerCleaned=${bannerCleaned}`,
        );
      }
    } catch (err) {
      this.logger.warn(
        `[SlamCleanup] Nettoyage non bloquant ignoré : ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    return { deletedPoesies, moduleHidden, bannerCleaned };
  }
}
