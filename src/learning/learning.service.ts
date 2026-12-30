import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { PlayerChallengeService } from '../games/player-challenge/player-challenge.service.js';
import { SEED_LEARNING_TRACKS } from './learning.seed-data.js';
import {
  CompleteLessonDto,
  RateTrackDto,
  ReviewActionDto,
} from './dto/learning.dto.js';

export const ARCHIVED_DUPLICATE_TRACK_SLUGS = [
  // Anciens parcours fusionnés
  'tantara-sy-fitenim-paritra',
  'harena-miafina-sy-fahendrena-lalina',
  // Parcours documentaires dépubliés d'Apprendre car leurs foyers dédiés
  // (Patrimoine & Histoire, Citoyenneté & Valeurs, Catégories -> Contes) existent déjà.
  'patrimoine-presidents-et-symboles-nationaux',
  'histoire-de-madagascar',
  'geographie-de-madagascar-et-territoires',
  'biodiversite-et-faune-endemique',
  'citoyennete-institutions-et-democratie',
  'contes-legendes-et-mythes-angano',
] as const;

@Injectable()
export class LearningService implements OnModuleInit {
  private readonly logger = new Logger(LearningService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
  ) {}

  async onModuleInit() {
    await this.syncSeedTracksAndLessons();
  }

  /**
   * Synchronise de manière idempotente les parcours et leçons de référence (SEED_LEARNING_TRACKS)
   * dans la base de données PostgreSQL pour garantir l'intégrité relationnelle des progressions.
   */
  async syncSeedTracksAndLessons(): Promise<void> {
    try {
      this.logger.log(
        '🌱 Synchronisation des parcours d’apprentissage Kanto MG...',
      );
      let createdTracks = 0;
      let createdLessons = 0;

      // Dépublier les anciens parcours fusionnés et les parcours documentaires
      // redondants sans supprimer aucune donnée ni progression existante.
      try {
        await this.prisma.learningTrack.updateMany({
          where: {
            slug: {
              in: [...ARCHIVED_DUPLICATE_TRACK_SLUGS],
            },
          },
          data: { isPublished: false },
        });
      } catch {
        // Ignorer si la base est inaccessible
      }

      for (const t of SEED_LEARNING_TRACKS) {
        const isArchivedDuplicate = (
          ARCHIVED_DUPLICATE_TRACK_SLUGS as readonly string[]
        ).includes(t.slug);
        const track = await this.prisma.learningTrack.upsert({
          where: { slug: t.slug },
          create: {
            slug: t.slug,
            title: t.title,
            titleMg: t.titleMg,
            description: t.description,
            descriptionMg: t.descriptionMg,
            level: t.level as any,
            icon: t.icon,
            color: t.color,
            orderIndex: t.orderIndex,
            estimatedMinutes: t.estimatedMinutes,
            isPublished: !isArchivedDuplicate,
          },
          update: {
            title: t.title,
            titleMg: t.titleMg,
            description: t.description,
            descriptionMg: t.descriptionMg,
            level: t.level as any,
            icon: t.icon,
            color: t.color,
            orderIndex: t.orderIndex,
            estimatedMinutes: t.estimatedMinutes,
            isPublished: !isArchivedDuplicate,
          },
        });

        if (track) {
          createdTracks++;
          for (const l of t.lessons) {
            // Préserver la configuration personnalisée (ex: audioEnabled) définie depuis l'administration
            let existingLesson: any = null;
            try {
              existingLesson = await this.prisma.learningLesson.findUnique({
                where: { slug: l.slug },
                select: { sections: true },
              });
            } catch {
              // Ignorer
            }

            let sectionsToSave: any[] = [...l.sections];
            if (existingLesson?.sections) {
              let existingSections: any[] = [];
              if (Array.isArray(existingLesson.sections)) {
                existingSections = existingLesson.sections;
              } else if (typeof existingLesson.sections === 'string') {
                try {
                  existingSections = JSON.parse(existingLesson.sections);
                } catch {
                  existingSections = [];
                }
              }
              const existingConfig = existingSections.find(
                (sec) => sec && sec.type === 'config',
              );
              if (existingConfig) {
                sectionsToSave = [
                  existingConfig,
                  ...l.sections.filter((sec: any) => sec?.type !== 'config'),
                ];
              }
            }

            await this.prisma.learningLesson.upsert({
              where: { slug: l.slug },
              create: {
                trackId: track.id,
                slug: l.slug,
                title: l.title,
                titleMg: l.titleMg,
                summary: l.summary,
                summaryMg: l.summaryMg,
                type: l.type as any,
                orderIndex: l.orderIndex,
                durationMinutes: l.durationMinutes,
                isPublished: true,
                sections: sectionsToSave as any,
              },
              update: {
                trackId: track.id,
                title: l.title,
                titleMg: l.titleMg,
                summary: l.summary,
                summaryMg: l.summaryMg,
                type: l.type as any,
                orderIndex: l.orderIndex,
                durationMinutes: l.durationMinutes,
                sections: sectionsToSave as any,
              },
            });
            createdLessons++;
          }
        }
      }

      this.logger.log(
        `✅ Synchronisation terminée : ${createdTracks} parcours, ${createdLessons} leçons synchronisés en base.`,
      );
    } catch (error) {
      this.logger.warn(
        `⚠️ Impossible de synchroniser les parcours en base :`,
        error,
      );
    }
  }

  /**
   * Tableau de bord pédagogique principal.
   * Retourne la leçon à continuer, la progression globale,
   * les parcours recommandés et le nombre de révisions en attente.
   */
  async getDashboard(userId?: string) {
    const tracks = await this.getTracks(undefined, userId);

    let completedLessonsCount = 0;
    let totalLessonsCount = 0;
    let completedTracksCount = 0;
    let dueReviewsCount = 0;
    let continueLesson: any = null;
    let todayCompletedMinutes = 0;
    let streakDays = 0;

    tracks.forEach((track) => {
      totalLessonsCount += track.lessonsCount;
      completedLessonsCount += track.completedLessonsCount;
      if (track.isCompleted) {
        completedTracksCount += 1;
      }
    });

    if (userId) {
      try {
        dueReviewsCount = await this.prisma.userReviewItem.count({
          where: {
            userId,
            nextReviewDue: { lte: new Date() },
          },
        });
      } catch {
        // En cas d'erreur de base de données, continuer avec 0
      }

      // Calcul réel des minutes du jour et de la série active d'apprentissage
      try {
        const progressEntries = await this.prisma.userLessonProgress.findMany({
          where: { userId },
          select: {
            status: true,
            completedAt: true,
            updatedAt: true,
            timeSpentSeconds: true,
            lesson: { select: { durationMinutes: true } },
          },
          orderBy: { updatedAt: 'desc' },
        });

        const now = new Date();
        const toDayKey = (d: Date) => d.toISOString().slice(0, 10);
        const todayKey = toDayKey(now);
        const activeDays = new Set<string>();

        for (const entry of progressEntries) {
          const activityDate = entry.completedAt || entry.updatedAt;
          if (!activityDate) continue;
          const dayKey = toDayKey(new Date(activityDate));
          activeDays.add(dayKey);

          if (dayKey === todayKey && entry.status === 'COMPLETED') {
            const mins =
              entry.timeSpentSeconds && entry.timeSpentSeconds > 0
                ? Math.max(1, Math.round(entry.timeSpentSeconds / 60))
                : (entry.lesson?.durationMinutes ?? 5);
            todayCompletedMinutes += mins;
          }
        }

        if (activeDays.size > 0) {
          const cursor = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
          );
          // Si aucune activité aujourd'hui mais hier actif, démarrer le comptage à partir d'hier
          if (!activeDays.has(toDayKey(cursor))) {
            cursor.setUTCDate(cursor.getUTCDate() - 1);
          }
          while (activeDays.has(toDayKey(cursor))) {
            streakDays += 1;
            cursor.setUTCDate(cursor.getUTCDate() - 1);
          }
        }
      } catch {
        // En cas d'indisponibilité DB (ex: fallback tests), conserver 0
      }

      // Recherche de la leçon à continuer (dernière en cours sur un parcours actif)
      try {
        const lastInProgress = await this.prisma.userLessonProgress.findFirst({
          where: {
            userId,
            status: 'IN_PROGRESS',
            lesson: {
              isPublished: true,
              track: {
                isPublished: true,
                slug: { notIn: [...ARCHIVED_DUPLICATE_TRACK_SLUGS] },
              },
            },
          },
          orderBy: { updatedAt: 'desc' },
          include: { lesson: { include: { track: true } } },
        });

        if (lastInProgress?.lesson) {
          continueLesson = {
            id: lastInProgress.lesson.id,
            slug: lastInProgress.lesson.slug,
            title: lastInProgress.lesson.title,
            titleMg: lastInProgress.lesson.titleMg,
            trackSlug: lastInProgress.lesson.track.slug,
            trackTitle: lastInProgress.lesson.track.title,
            trackColor: lastInProgress.lesson.track.color,
            orderIndex: lastInProgress.lesson.orderIndex,
            durationMinutes: lastInProgress.lesson.durationMinutes,
          };
        }
      } catch {
        // Ignorer
      }
    }

    // Si aucune leçon en cours, proposer la première leçon du premier parcours non terminé
    if (!continueLesson && tracks.length > 0) {
      const firstActiveTrack = tracks.find((t) => !t.isCompleted) || tracks[0];
      const trackDetail = await this.getTrackBySlug(
        firstActiveTrack.slug,
        userId,
      );
      const firstAvailableLesson =
        trackDetail.lessons.find(
          (l: any) => l.status === 'available' || l.status === 'in_progress',
        ) || trackDetail.lessons[0];

      if (firstAvailableLesson) {
        continueLesson = {
          id: firstAvailableLesson.id,
          slug: firstAvailableLesson.slug,
          title: firstAvailableLesson.title,
          titleMg: firstAvailableLesson.titleMg,
          trackSlug: firstActiveTrack.slug,
          trackTitle: firstActiveTrack.title,
          trackColor: firstActiveTrack.color,
          orderIndex: firstAvailableLesson.order,
          durationMinutes: firstAvailableLesson.durationMinutes,
        };
      }
    }

    const overallProgressPercent =
      totalLessonsCount > 0
        ? Math.round((completedLessonsCount / totalLessonsCount) * 100)
        : 0;

    return {
      continueLesson,
      overview: {
        completedLessonsCount,
        totalLessonsCount,
        completedTracksCount,
        totalTracksCount: tracks.length,
        overallProgressPercent,
        completionRate: overallProgressPercent,
        dueReviewsCount,
        todayGoalMinutes: 15,
        todayCompletedMinutes: Math.min(15, todayCompletedMinutes),
        streakDays,
      },
      tracks,
      recommendedTracks: tracks.slice(0, 2),
      dueReviewsCount,
    };
  }

  /**
   * Récupère tous les parcours publiés avec le taux d'avancement de l'utilisateur.
   */
  async getTracks(level?: string, userId?: string) {
    let dbTracks: any[] = [];

    try {
      dbTracks = await this.prisma.learningTrack.findMany({
        where: {
          isPublished: true,
          slug: { notIn: [...ARCHIVED_DUPLICATE_TRACK_SLUGS] },
          ...(level ? { level: level as any } : {}),
        },
        include: {
          _count: { select: { lessons: true } },
        },
        orderBy: { orderIndex: 'asc' },
      });
    } catch {
      // Ignorer
    }

    // Si la base est vide ou inaccessible, utiliser uniquement les parcours actifs de référence
    const sourceTracks: any[] =
      dbTracks.length > 0
        ? dbTracks
        : SEED_LEARNING_TRACKS.filter(
            (t) =>
              !(ARCHIVED_DUPLICATE_TRACK_SLUGS as readonly string[]).includes(
                t.slug,
              ) &&
              (!level || t.level === level),
          );

    const userProgressMap = new Map<
      string,
      { completed: number; isCompleted: boolean }
    >();

    if (userId) {
      try {
        const userProgressList = await this.prisma.userTrackProgress.findMany({
          where: { userId },
        });
        userProgressList.forEach((up) => {
          userProgressMap.set(up.trackId, {
            completed: up.completedLessonsCount,
            isCompleted: up.isCompleted,
          });
        });
      } catch {
        // Ignorer
      }
    }

    return sourceTracks.map((t) => {
      const lessonsCount = t._count?.lessons ?? t.lessons?.length ?? 3;
      const progressInfo = userProgressMap.get(t.id || t.slug);
      const completedCount = progressInfo ? progressInfo.completed : 0;
      const isCompleted = progressInfo ? progressInfo.isCompleted : false;
      const progressPercent =
        lessonsCount > 0
          ? Math.round((completedCount / lessonsCount) * 100)
          : 0;

      return {
        id: t.id || t.slug,
        slug: t.slug,
        title: t.title,
        titleMg: t.titleMg,
        description: t.description,
        descriptionMg: t.descriptionMg,
        level: t.level,
        icon: t.icon || 'GraduationCap',
        color: t.color || '#4A6741',
        orderIndex: t.orderIndex,
        estimatedMinutes: t.estimatedMinutes,
        ratingsCount: t.ratingsCount ?? 0,
        averageRating: (t.ratingsCount ?? 0) > 0 ? (t.averageRating ?? 0) : 0,
        coverImage: t.coverImage || null,
        lessonsCount,
        completedLessonsCount: completedCount,
        progressPercent,
        isCompleted,
      };
    });
  }

  /**
   * Détail d'un parcours avec ses leçons ordonnées et statut (available, in_progress, completed, locked).
   */
  async getTrackBySlug(slug: string, userId?: string) {
    const effectiveSlug =
      slug === 'tantara-sy-fitenim-paritra'
        ? 'histoire-de-madagascar'
        : slug === 'harena-miafina-sy-fahendrena-lalina'
          ? 'tresors-caches-de-madagascar'
          : slug;
    let track: any = null;

    try {
      track = await this.prisma.learningTrack.findUnique({
        where: { slug: effectiveSlug },
        include: {
          lessons: {
            where: { isPublished: true },
            orderBy: { orderIndex: 'asc' },
          },
        },
      });
    } catch {
      // Ignorer
    }

    if (!track) {
      await this.syncSeedTracksAndLessons();
      try {
        track = await this.prisma.learningTrack.findUnique({
          where: { slug: effectiveSlug },
          include: {
            lessons: {
              where: { isPublished: true },
              orderBy: { orderIndex: 'asc' },
            },
          },
        });
      } catch {
        // Ignorer
      }
    }

    if (!track) {
      const found = SEED_LEARNING_TRACKS.find((t) => t.slug === effectiveSlug);
      if (found) {
        track = {
          ...found,
          id: found.slug,
          lessons: found.lessons.map((l) => ({
            ...l,
            id: l.slug,
            trackId: found.slug,
          })),
        };
      }
    }

    if (!track) {
      throw new NotFoundException(`Parcours pédagogique "${slug}" introuvable`);
    }

    // Récupérer la progression des leçons pour cet utilisateur
    const userLessonProgressMap = new Map<
      string,
      { status: string; score: number }
    >();
    if (userId) {
      try {
        const progressList = await this.prisma.userLessonProgress.findMany({
          where: {
            userId,
          },
          include: {
            lesson: true,
          },
        });
        progressList.forEach((p) => {
          userLessonProgressMap.set(p.lessonId, {
            status: p.status,
            score: p.score,
          });
          if (p.lesson?.slug) {
            userLessonProgressMap.set(p.lesson.slug, {
              status: p.status,
              score: p.score,
            });
          }
        });
      } catch {
        // Ignorer
      }
    }

    let foundFirstIncomplete = false;
    let completedLessonsCount = 0;

    const lessonsWithStatus = (track.lessons || []).map(
      (lesson: any, index: number) => {
        const progress =
          userLessonProgressMap.get(lesson.id) ||
          userLessonProgressMap.get(lesson.slug);
        let status: 'completed' | 'in_progress' | 'available' | 'locked' =
          'locked';

        if (progress?.status === 'COMPLETED') {
          status = 'completed';
          completedLessonsCount += 1;
        } else if (progress?.status === 'IN_PROGRESS') {
          status = 'in_progress';
          foundFirstIncomplete = true;
        } else if (!foundFirstIncomplete) {
          // La première leçon non complétée devient disponible
          status = 'available';
          foundFirstIncomplete = true;
        } else {
          status = 'locked';
        }

        return {
          id: lesson.id || lesson.slug,
          trackId: track.id || track.slug,
          slug: lesson.slug,
          title: lesson.title,
          titleMg: lesson.titleMg,
          description: lesson.summary || lesson.description,
          descriptionMg: lesson.summaryMg || lesson.descriptionMg,
          type: lesson.type,
          order: lesson.orderIndex ?? index + 1,
          durationMinutes: lesson.durationMinutes || 5,
          xpReward: 25,
          status,
          userScore: progress?.score ?? null,
        };
      },
    );

    const totalLessons = lessonsWithStatus.length;
    const progressPercent =
      totalLessons > 0
        ? Math.round((completedLessonsCount / totalLessons) * 100)
        : 0;

    let userRating: number | null = null;
    const isEligible = progressPercent === 100;

    if (userId && track.id) {
      try {
        const existingRating = await this.prisma.learningTrackRating.findUnique(
          {
            where: { userId_trackId: { userId, trackId: track.id } },
          },
        );
        if (existingRating) {
          userRating = existingRating.rating;
        }
      } catch {
        // Ignorer
      }
    }

    return {
      id: track.id || track.slug,
      slug: track.slug,
      title: track.title,
      titleMg: track.titleMg,
      description: track.description,
      descriptionMg: track.descriptionMg,
      level: track.level,
      color: track.color || '#4A6741',
      coverImage: track.coverImage || null,
      ratingsCount: track.ratingsCount ?? 0,
      averageRating:
        (track.ratingsCount ?? 0) > 0 ? (track.averageRating ?? 0) : 0,
      userRating,
      isEligible,
      lessonsCount: totalLessons,
      completedLessonsCount,
      progressPercent,
      isCompleted: progressPercent === 100,
      lessons: lessonsWithStatus,
    };
  }

  /**
   * Normalise les sections brutes (stockées en JSON ou dans le seed)
   * vers la structure didactique attendue par l'UI mobile.
   */
  private normalizeLessonContent(rawSections: any[]) {
    const sections: any[] = [];
    const vocabulary: any[] = [];
    const phonetics: any[] = [];
    const microQuiz: any[] = [];
    let didYouKnow: string | undefined;
    let didYouKnowFr: string | undefined;
    let didYouKnowMg: string | undefined;
    let culturalNote: string | undefined;
    let culturalNoteMg: string | undefined;

    const list = Array.isArray(rawSections) ? rawSections : [];
    const configSection = list.find((s: any) => s.type === 'config');
    const audioEnabled: boolean = configSection
      ? configSection.audioEnabled !== false
      : true;

    list.forEach((s: any, idx: number) => {
      if (s.type === 'intro') {
        sections.push({
          titleFr: 'Introduction',
          titleMg: 'Fampidirana',
          contentFr: s.textFr || s.explanation || '',
          contentMg: s.textMg || '',
          type: 'intro',
        });
      } else if (s.type === 'concept') {
        // Notion / Vocabulaire clé OU bloc concept narratif (ex: Civisme / Histoire)
        if (s.termMg) {
          vocabulary.push({
            wordMg: s.termMg,
            translationFr: s.meaningFr || '',
            phonetic: s.phonetic || undefined,
            exampleMg: s.explanation || undefined,
            exampleFr: s.meaningFr || undefined,
          });
        } else if (s.textFr || s.textMg) {
          sections.push({
            titleFr: s.titleFr || 'Point essentiel',
            titleMg: s.titleMg || 'Hevitra fototra',
            contentFr: s.textFr || s.explanation || '',
            contentMg: s.textMg || '',
            type: 'explanation',
          });
        }
      } else if (s.type === 'example') {
        sections.push({
          titleFr: 'Exemple en contexte',
          titleMg: 'Ohatra fampiasana',
          contentFr: s.textFr || '',
          contentMg: s.textMg || '',
          highlight: s.textMg ? `« ${s.textMg} »` : undefined,
          type: 'cultural_context',
        });
      } else if (s.type === 'phonetic') {
        phonetics.push({
          letterOrSound: s.letterOrSound || s.termMg || 'Son',
          ipa: s.phonetic || '',
          frenchEquivalent: s.frenchEquivalent || s.explanation || '',
          sampleWordMg: s.sampleWordMg || s.termMg || '',
          sampleTranslationFr: s.sampleTranslationFr || s.meaningFr || '',
        });
      } else if (s.type === 'image') {
        sections.push({
          type: 'image',
          imageUrl: s.imageUrl || s.url || '',
          altText: s.altText || '',
          captionFr: s.captionFr || s.caption || '',
          captionMg: s.captionMg || '',
          credit: s.credit || s.source || '',
          description: s.description || '',
        });
      } else if (s.type === 'didYouKnow') {
        // Préservation des deux langues : Malagasy et Français
        didYouKnowFr = s.textFr || '';
        didYouKnowMg = s.textMg || '';
        didYouKnow = s.textFr || s.textMg;
        culturalNote = s.textFr || s.textMg;
        culturalNoteMg = s.textMg || '';
        // Note : On ne pousse PAS dans sections[] pour supprimer le premier doublon
        // et réserver l'affichage complet à la carte culturelle dédiée.
      } else if (s.type === 'quiz') {
        const rawChoices: string[] = s.choices || [];
        const correctIndex =
          typeof s.correctIndex === 'number' ? s.correctIndex : 0;

        // Préparer les choix avec indication de la bonne réponse
        const indexedChoices = rawChoices.map(
          (choice: string, cIdx: number) => ({
            text: choice,
            isCorrect: cIdx === correctIndex,
          }),
        );

        // Mélange aléatoire (Fisher-Yates) pour que la réponse ne soit jamais systématiquement à la même position
        for (let i = indexedChoices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = indexedChoices[i];
          indexedChoices[i] = indexedChoices[j];
          indexedChoices[j] = temp;
        }

        let correctOptionId = 'opt_0';
        const options = indexedChoices.map((item, optIdx) => {
          const optId = `opt_${optIdx}`;
          if (item.isCorrect) {
            correctOptionId = optId;
          }
          return {
            id: optId,
            textFr: item.text,
            textMg: item.text,
          };
        });

        microQuiz.push({
          id: `quiz_${idx}`,
          questionFr: s.question || '',
          questionMg: s.questionMg || s.question || '',
          options,
          correctOptionId,
          explanationFr: s.explanation || undefined,
          explanationMg: s.explanation || undefined,
        });
      }
    });

    // Nettoyage défensif de toute section qui serait un doublon de "Le saviez-vous ?"
    const cleanSections = sections.filter(
      (sec) =>
        sec.type !== 'anecdote' &&
        sec.titleFr !== 'Le saviez-vous ?' &&
        sec.titleMg !== 'Fahatsiarovana',
    );

    return {
      audioEnabled,
      sections: cleanSections,
      vocabulary,
      phonetics,
      microQuiz,
      didYouKnow,
      didYouKnowFr,
      didYouKnowMg,
      culturalNote,
      culturalNoteMg,
    };
  }

  /**
   * Récupère le contenu complet d'une leçon (sections, explications, micro-quiz).
   */
  async getLessonBySlug(slug: string, userId?: string) {
    let lesson: any = null;

    try {
      lesson = await this.prisma.learningLesson.findUnique({
        where: { slug },
        include: {
          images: {
            orderBy: { orderIndex: 'asc' },
          },
          track: {
            include: {
              lessons: {
                where: { isPublished: true },
                orderBy: { orderIndex: 'asc' },
                select: {
                  id: true,
                  slug: true,
                  title: true,
                  titleMg: true,
                  orderIndex: true,
                },
              },
            },
          },
        },
      });
    } catch {
      // Ignorer
    }

    if (!lesson) {
      await this.syncSeedTracksAndLessons();
      try {
        lesson = await this.prisma.learningLesson.findUnique({
          where: { slug },
          include: {
            images: {
              orderBy: { orderIndex: 'asc' },
            },
            track: {
              include: {
                lessons: {
                  where: { isPublished: true },
                  orderBy: { orderIndex: 'asc' },
                  select: {
                    id: true,
                    slug: true,
                    title: true,
                    titleMg: true,
                    orderIndex: true,
                  },
                },
              },
            },
          },
        });
      } catch {
        // Ignorer
      }
    }

    if (!lesson) {
      for (const track of SEED_LEARNING_TRACKS) {
        const found = track.lessons.find((l) => l.slug === slug);
        if (found) {
          lesson = {
            ...found,
            id: found.slug,
            track: {
              id: track.slug,
              slug: track.slug,
              title: track.title,
              titleMg: track.titleMg,
              color: track.color,
              lessons: track.lessons.map((l) => ({
                id: l.slug,
                slug: l.slug,
                title: l.title,
                titleMg: l.titleMg,
                orderIndex: l.orderIndex,
              })),
            },
          };
          break;
        }
      }
    }

    if (!lesson) {
      throw new NotFoundException(`Leçon pédagogique "${slug}" introuvable`);
    }

    // Récupérer le statut de l'utilisateur sur cette leçon
    let isCompleted = false;
    let userScore: number | null = null;

    if (userId) {
      try {
        const userProgress = await this.prisma.userLessonProgress.findUnique({
          where: {
            userId_lessonId: {
              userId,
              lessonId: lesson.id || lesson.slug,
            },
          },
        });
        if (userProgress) {
          isCompleted = userProgress.status === 'COMPLETED';
          userScore = userProgress.score;
        } else {
          // Marquer comme IN_PROGRESS lors de l'ouverture si pas déjà complétée
          await this.prisma.userLessonProgress.upsert({
            where: {
              userId_lessonId: {
                userId,
                lessonId: lesson.id || lesson.slug,
              },
            },
            create: {
              userId,
              lessonId: lesson.id || lesson.slug,
              status: 'IN_PROGRESS',
            },
            update: {
              updatedAt: new Date(),
            },
          });
        }
      } catch {
        // Ignorer
      }
    }

    // Trouver leçon précédente et suivante
    const trackLessons = lesson.track?.lessons || [];
    const currentIndex = trackLessons.findIndex((l: any) => l.slug === slug);
    const prevLesson = currentIndex > 0 ? trackLessons[currentIndex - 1] : null;
    const nextLesson =
      currentIndex >= 0 && currentIndex < trackLessons.length - 1
        ? trackLessons[currentIndex + 1]
        : null;

    const rawSections =
      typeof lesson.sections === 'string'
        ? JSON.parse(lesson.sections)
        : Array.isArray(lesson.sections)
          ? lesson.sections
          : [];

    const normalized = this.normalizeLessonContent(rawSections);

    return {
      id: lesson.id || lesson.slug,
      trackId: lesson.track?.id || lesson.trackId,
      slug: lesson.slug,
      title: lesson.title,
      titleMg: lesson.titleMg,
      description: lesson.summary || lesson.description,
      descriptionMg: lesson.summaryMg || lesson.descriptionMg,
      type: lesson.type,
      durationMinutes: lesson.durationMinutes || 5,
      xpReward: 25,
      audioUrl: lesson.audioUrl,
      audioEnabled: normalized.audioEnabled,
      status: isCompleted ? 'completed' : 'available',
      userScore,
      sections: normalized.sections,
      vocabulary: normalized.vocabulary,
      phonetics: normalized.phonetics,
      microQuiz: normalized.microQuiz,
      didYouKnow: normalized.didYouKnow,
      didYouKnowFr: normalized.didYouKnowFr,
      didYouKnowMg: normalized.didYouKnowMg,
      culturalNote: normalized.culturalNote,
      culturalNoteMg: normalized.culturalNoteMg,
      images: (lesson.images || []).map((img: any) => ({
        id: img.id,
        url: img.url,
        altText: img.altText || null,
        captionFr: img.captionFr || null,
        captionMg: img.captionMg || null,
        credit: img.credit || null,
        description: img.description || null,
        orderIndex: img.orderIndex ?? 0,
      })),
      track: {
        id: lesson.track?.id || lesson.track?.slug,
        slug: lesson.track?.slug,
        title: lesson.track?.title,
        titleMg: lesson.track?.titleMg,
        color: lesson.track?.color,
      },
      prevLesson: prevLesson
        ? { slug: prevLesson.slug, title: prevLesson.title }
        : null,
      nextLesson: nextLesson
        ? { slug: nextLesson.slug, title: nextLesson.title }
        : null,
    };
  }

  /**
   * Valide la complétion d'une leçon par un utilisateur (idempotent),
   * met à jour la progression du parcours et insère les notions dans le système de révision.
   */
  async completeLesson(
    slugOrId: string,
    userId: string | undefined,
    dto: CompleteLessonDto,
  ) {
    let lesson: any = null;

    try {
      lesson = await this.prisma.learningLesson.findFirst({
        where: { OR: [{ id: slugOrId }, { slug: slugOrId }] },
        include: {
          track: {
            include: {
              lessons: {
                where: { isPublished: true },
                orderBy: { orderIndex: 'asc' },
              },
            },
          },
        },
      });
    } catch {
      // Ignorer
    }

    if (!lesson) {
      await this.syncSeedTracksAndLessons();
      try {
        lesson = await this.prisma.learningLesson.findFirst({
          where: { OR: [{ id: slugOrId }, { slug: slugOrId }] },
          include: {
            track: {
              include: {
                lessons: {
                  where: { isPublished: true },
                  orderBy: { orderIndex: 'asc' },
                },
              },
            },
          },
        });
      } catch {
        // Ignorer
      }
    }

    if (!lesson) {
      for (const track of SEED_LEARNING_TRACKS) {
        const found = track.lessons.find((l) => l.slug === slugOrId);
        if (found) {
          lesson = { ...found, id: found.slug, trackId: track.slug, track };
          break;
        }
      }
    }

    if (!lesson) {
      throw new NotFoundException(`Leçon "${slugOrId}" introuvable`);
    }

    const lessonId = lesson.id;
    const trackId = lesson.trackId || lesson.track?.id;
    let nextLessonSlug: string | undefined;

    // Trouver la leçon suivante
    if (lesson.track?.lessons && Array.isArray(lesson.track.lessons)) {
      const cIdx = lesson.track.lessons.findIndex(
        (l: any) => l.slug === lesson.slug,
      );
      if (cIdx >= 0 && cIdx < lesson.track.lessons.length - 1) {
        nextLessonSlug = lesson.track.lessons[cIdx + 1].slug;
      }
    }

    let trackProgressPercent = 100;
    let isTrackCompleted = false;
    let wasAlreadyCompleted = false;
    let totalUserXp = 0;
    const MIN_PASSING_SCORE = 60;
    const score = dto.score ?? 100;
    const isPassed = score >= MIN_PASSING_SCORE;

    if (!userId) {
      return {
        success: isPassed,
        passed: isPassed,
        alreadyCompleted: false,
        score,
        minRequiredScore: MIN_PASSING_SCORE,
        earnedXp: isPassed ? 25 : 0,
        totalUserXp: 0,
        trackCompleted: false,
        trackProgressPercent: 0,
        nextLessonSlug,
        isNextUnlocked: Boolean(nextLessonSlug),
        message: isPassed
          ? undefined
          : "Un score d'au moins 60% est requis pour valider cette leçon.",
      };
    }

    // Vérifier l'état préalable pour l'idempotence des récompenses XP
    try {
      const existing = await this.prisma.userLessonProgress.findUnique({
        where: { userId_lessonId: { userId, lessonId } },
      });
      wasAlreadyCompleted = existing?.status === 'COMPLETED';
    } catch {
      // Ignorer si indisponible
    }

    if (!isPassed) {
      // Score insuffisant (< 60%) : la leçon n'est pas validée
      try {
        if (!wasAlreadyCompleted) {
          await this.prisma.userLessonProgress.upsert({
            where: { userId_lessonId: { userId, lessonId } },
            create: {
              userId,
              lessonId,
              status: 'IN_PROGRESS',
              score,
              timeSpentSeconds: dto.timeSpentSeconds ?? 0,
            },
            update: {
              score: Math.max(score, 0),
              timeSpentSeconds: { increment: dto.timeSpentSeconds ?? 0 },
            },
          });
        }
      } catch (error) {
        this.logger.warn(
          `Erreur lors de l'enregistrement de la tentative de leçon :`,
          error,
        );
      }

      return {
        success: false,
        passed: false,
        alreadyCompleted: wasAlreadyCompleted,
        score,
        minRequiredScore: MIN_PASSING_SCORE,
        earnedXp: 0,
        totalUserXp,
        trackCompleted: false,
        trackProgressPercent: 0,
        nextLessonSlug: undefined,
        isNextUnlocked: false,
        message: "Un score d'au moins 60% est requis pour valider cette leçon.",
      };
    }

    const earnedXp = wasAlreadyCompleted ? 0 : lesson.xpReward || 25;

    try {
      // 1. Transaction atomique ACID : validation leçon + crédit XP + progression parcours
      await this.prisma.$transaction(async (tx) => {
        // Enregistrement idempotent de la validation de la leçon (>= 60%)
        await tx.userLessonProgress.upsert({
          where: {
            userId_lessonId: { userId, lessonId },
          },
          create: {
            userId,
            lessonId,
            status: 'COMPLETED',
            score,
            timeSpentSeconds: dto.timeSpentSeconds ?? 0,
            completedAt: new Date(),
          },
          update: {
            status: 'COMPLETED',
            score: Math.max(score, 0),
            timeSpentSeconds: { increment: dto.timeSpentSeconds ?? 0 },
            completedAt: new Date(),
          },
        });

        // Crédit réel d'XP utilisateur et historique de transaction
        if (earnedXp > 0) {
          const up = await tx.userProgress.upsert({
            where: { userId },
            create: {
              userId,
              totalXp: earnedXp,
              level: 1,
            },
            update: {
              totalXp: { increment: earnedXp },
            },
          });
          totalUserXp = Math.round(Number(up.totalXp));

          await tx.xpTransaction.create({
            data: {
              userId,
              amount: earnedXp,
              source: `learning_lesson_${lesson.slug}`,
              description: `Validation de la leçon : ${lesson.title}`,
            },
          });
        } else {
          const currentUp = await tx.userProgress.findUnique({
            where: { userId },
          });
          if (currentUp) {
            totalUserXp = Math.round(Number(currentUp.totalXp));
          }
        }

        // Mise à jour de la progression globale du parcours
        if (trackId) {
          const completedCount = await tx.userLessonProgress.count({
            where: {
              userId,
              status: 'COMPLETED',
              lesson: { trackId },
            },
          });

          const totalLessonsInTrack = await tx.learningLesson.count({
            where: { trackId, isPublished: true },
          });

          isTrackCompleted =
            completedCount >= totalLessonsInTrack && totalLessonsInTrack > 0;
          trackProgressPercent =
            totalLessonsInTrack > 0
              ? Math.round((completedCount / totalLessonsInTrack) * 100)
              : 100;

          await tx.userTrackProgress.upsert({
            where: {
              userId_trackId: { userId, trackId },
            },
            create: {
              userId,
              trackId,
              completedLessonsCount: completedCount,
              totalLessonsCount: totalLessonsInTrack,
              isCompleted: isTrackCompleted,
              lastAccessedAt: new Date(),
            },
            update: {
              completedLessonsCount: completedCount,
              totalLessonsCount: totalLessonsInTrack,
              isCompleted: isTrackCompleted,
              lastAccessedAt: new Date(),
            },
          });
        }
      });

      // 4. Alimentation automatique du système de répétition espacée (SRS)
      const rawSections =
        typeof lesson.sections === 'string'
          ? JSON.parse(lesson.sections)
          : Array.isArray(lesson.sections)
            ? lesson.sections
            : [];

      for (const section of rawSections) {
        if (section.type === 'concept' && section.termMg && section.meaningFr) {
          const cleanTerm = section.termMg.trim();
          try {
            const existingReview = await this.prisma.userReviewItem.findUnique({
              where: {
                userId_termMg: {
                  userId,
                  termMg: cleanTerm,
                },
              },
            });

            if (existingReview) {
              await this.prisma.userReviewItem.update({
                where: { id: existingReview.id },
                data: {
                  lessonId: lessonId || existingReview.lessonId,
                  meaningFr: section.meaningFr,
                  phonetic: section.phonetic || existingReview.phonetic,
                  contextMg: section.explanation || existingReview.contextMg,
                },
              });
            } else {
              await this.prisma.userReviewItem.create({
                data: {
                  userId,
                  lessonId,
                  termMg: cleanTerm,
                  meaningFr: section.meaningFr,
                  phonetic: section.phonetic || null,
                  contextMg: section.explanation || null,
                  contextFr: section.meaningFr || null,
                  masteryLevel: 1,
                  intervalDays: 1,
                  nextReviewDue: new Date(Date.now() + 24 * 60 * 60 * 1000), // J+1
                },
              });
            }
          } catch {
            // Protégé contre toute anomalie concurrente
          }
        }
      }
    } catch (error) {
      this.logger.warn(
        `Erreur lors de l'enregistrement de la leçon complétée :`,
        error,
      );
    }

    return {
      success: true,
      passed: true,
      alreadyCompleted: wasAlreadyCompleted,
      score,
      minRequiredScore: MIN_PASSING_SCORE,
      earnedXp,
      totalUserXp,
      trackCompleted: isTrackCompleted,
      trackProgressPercent,
      nextLessonSlug,
      isNextUnlocked: Boolean(nextLessonSlug),
    };
  }

  /**
   * Récupère la liste structurée des notions apprises pour les révisions (« Mes révisions »).
   * Supporte le filtrage (all, due, in_progress, mastered) et inclut les métadonnées de parcours.
   */
  async getReviews(userId: string, filter?: string) {
    let reviewsList: any[] = [];
    const now = new Date();

    try {
      const whereClause: any = { userId };
      if (filter === 'due') {
        whereClause.nextReviewDue = { lte: now };
      } else if (filter === 'mastered') {
        whereClause.masteryLevel = { gte: 5 };
      } else if (filter === 'in_progress') {
        whereClause.masteryLevel = { lt: 5 };
      }

      reviewsList = await this.prisma.userReviewItem.findMany({
        where: whereClause,
        include: {
          lesson: {
            select: {
              id: true,
              title: true,
              titleMg: true,
              slug: true,
              track: {
                select: {
                  title: true,
                  titleMg: true,
                  color: true,
                  slug: true,
                },
              },
            },
          },
        },
        orderBy: [{ nextReviewDue: 'asc' }, { masteryLevel: 'asc' }],
        take: 60,
      });
    } catch {
      // Ignorer si indisponible
    }

    // Déduplication stricte par terme (insensible à la casse)
    const seenTerms = new Set<string>();
    reviewsList = reviewsList.filter((item) => {
      const norm = item.termMg.trim().toLowerCase();
      if (seenTerms.has(norm)) return false;
      seenTerms.add(norm);
      return true;
    });

    // Fallback éducatif si la base ne contient pas encore d'items
    if (reviewsList.length === 0) {
      const sampleReviews: any[] = [];
      const seenSampleTerms = new Set<string>();

      SEED_LEARNING_TRACKS.filter(
        (track) =>
          !(ARCHIVED_DUPLICATE_TRACK_SLUGS as readonly string[]).includes(
            track.slug,
          ),
      ).forEach((track, tIdx) => {
        track.lessons.forEach((l, lIdx) => {
          l.sections.forEach((s, sIdx) => {
            if (s.type === 'concept' && s.termMg && s.meaningFr) {
              const normTerm = s.termMg.trim().toLowerCase();
              if (seenSampleTerms.has(normTerm)) return;
              seenSampleTerms.add(normTerm);

              const isSampleDue = (tIdx + lIdx + sIdx) % 2 === 0;
              const sampleLevel = ((tIdx + lIdx + sIdx) % 5) + 1;
              sampleReviews.push({
                id: `seed_review_${tIdx}_${lIdx}_${sIdx}`,
                conceptKey: s.termMg,
                termMg: s.termMg,
                meaningFr: s.meaningFr,
                phonetic: s.phonetic || null,
                contextMg: s.explanation || null,
                contextFr: s.meaningFr || null,
                questionMg: `Inona no dikan'ny hoe « ${s.termMg} » ?`,
                questionFr: `Que signifie l'expression « ${s.termMg} » ?`,
                answerMg: s.termMg,
                answerFr: s.meaningFr,
                level: sampleLevel,
                masteryLevel: sampleLevel,
                intervalDays: sampleLevel * 2,
                nextReviewDue: isSampleDue
                  ? new Date(now.getTime() - 1000).toISOString()
                  : new Date(now.getTime() + 48 * 3600 * 1000).toISOString(),
                reviewCount: sampleLevel,
                easeFactor: 2.5,
                isDue: isSampleDue,
                status:
                  sampleLevel >= 5
                    ? 'mastered'
                    : isSampleDue
                      ? 'due'
                      : 'in_progress',
                lessonTitle: l.title,
                lessonTitleMg: l.titleMg,
                lessonSlug: l.slug,
                trackTitle: track.title,
                trackTitleMg: track.titleMg,
                trackColor: track.color || '#4A6741',
              });
            }
          });
        });
      });

      const filteredSamples = sampleReviews.filter((item) => {
        if (filter === 'due') return item.isDue;
        if (filter === 'mastered') return item.masteryLevel >= 5;
        if (filter === 'in_progress') return item.masteryLevel < 5;
        return true;
      });

      return filteredSamples.slice(0, 20);
    }

    return reviewsList.map((r) => {
      const isDue = new Date(r.nextReviewDue) <= now;
      const status =
        r.masteryLevel >= 5 ? 'mastered' : isDue ? 'due' : 'in_progress';

      return {
        id: r.id,
        conceptKey: r.termMg,
        termMg: r.termMg,
        meaningFr: r.meaningFr,
        phonetic: r.phonetic || null,
        contextMg: r.contextMg || null,
        contextFr: r.contextFr || null,
        questionMg: `Inona no dikan'ny hoe « ${r.termMg} » ?`,
        questionFr: `Que signifie l'expression « ${r.termMg} » ?`,
        answerMg: r.termMg,
        answerFr: r.meaningFr,
        level: r.masteryLevel,
        masteryLevel: r.masteryLevel,
        intervalDays: r.intervalDays,
        nextReviewDue: r.nextReviewDue.toISOString(),
        reviewCount: r.reviewCount,
        easeFactor: 2.5,
        isDue,
        status,
        lessonTitle: r.lesson?.title || 'Leçon culturelle',
        lessonTitleMg: r.lesson?.titleMg || 'Lesona',
        lessonSlug: r.lesson?.slug || undefined,
        trackTitle: r.lesson?.track?.title || 'Fondamentaux',
        trackTitleMg: r.lesson?.track?.titleMg || 'Fototra',
        trackColor: r.lesson?.track?.color || '#4A6741',
      };
    });
  }

  /**
   * Soumission d'une action de révision (AGAIN, HARD, GOOD, EASY).
   * Implémente l'algorithme de répétition espacée Leitner / SuperMemo-2.
   */
  async submitReviewAction(
    reviewId: string,
    userId: string,
    dto: ReviewActionDto,
  ) {
    let nextIntervalDays = 1;
    let nextMasteryLevel = 1;

    try {
      const item = await this.prisma.userReviewItem.findUnique({
        where: { id: reviewId },
      });

      if (item && item.userId === userId) {
        const currentInterval = item.intervalDays || 1;
        const currentLevel = item.masteryLevel || 1;

        const actionType = (dto.action || dto.quality || 'GOOD').toUpperCase();
        switch (actionType) {
          case 'AGAIN':
            nextIntervalDays = 1;
            nextMasteryLevel = Math.max(1, currentLevel - 1);
            break;
          case 'HARD':
            nextIntervalDays = Math.max(1, Math.round(currentInterval * 1.2));
            nextMasteryLevel = currentLevel;
            break;
          case 'GOOD':
            nextIntervalDays = Math.max(2, Math.round(currentInterval * 2));
            nextMasteryLevel = Math.min(5, currentLevel + 1);
            break;
          case 'EASY':
            nextIntervalDays = Math.max(4, Math.round(currentInterval * 2.5));
            nextMasteryLevel = Math.min(5, currentLevel + 2);
            break;
        }

        const nextReviewDueDate = new Date(
          Date.now() + nextIntervalDays * 24 * 60 * 60 * 1000,
        );

        await this.prisma.userReviewItem.update({
          where: { id: reviewId },
          data: {
            intervalDays: nextIntervalDays,
            masteryLevel: nextMasteryLevel,
            nextReviewDue: nextReviewDueDate,
            reviewCount: { increment: 1 },
            lastReviewedAt: new Date(),
          },
        });

        if (this.playerChallengeService) {
          const dayKey = new Date().toISOString().slice(0, 10);
          await this.playerChallengeService.recordVerifiedProgress(userId, {
            actionType: 'revision_completed',
            eventId: `review:${reviewId}:${dayKey}`,
          });
        }
      }
    } catch (err) {
      this.logger.warn(
        `Erreur lors de la mise à jour de la révision ${reviewId} :`,
        err,
      );
    }

    return {
      success: true,
      nextReviewDue: new Date(
        Date.now() + nextIntervalDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
      intervalDays: nextIntervalDays,
      easeFactor: 2.5,
    };
  }

  /**
   * Statistiques d'apprentissage pour l'utilisateur.
   */
  async getMyProgress(userId: string) {
    try {
      const completedLessons = await this.prisma.userLessonProgress.findMany({
        where: { userId, status: 'COMPLETED' },
        include: { lesson: { select: { id: true, title: true, slug: true } } },
        orderBy: { completedAt: 'desc' },
      });

      const trackProgressList = await this.prisma.userTrackProgress.findMany({
        where: { userId },
        include: {
          track: { select: { id: true, title: true, slug: true, color: true } },
        },
      });

      const completedTracksCount = trackProgressList.filter(
        (tp) => tp.isCompleted,
      ).length;

      return {
        completedLessonsCount: completedLessons.length,
        completedTracksCount,
        totalLearningTimeMinutes: completedLessons.length * 5,
        learningXp: completedLessons.length * 25,
        activeStreakDays: 1,
        tracksProgress: trackProgressList.map((tp) => ({
          trackId: tp.trackId,
          trackTitle: tp.track.title,
          trackSlug: tp.track.slug,
          trackColor: tp.track.color || undefined,
          completedLessons: tp.completedLessonsCount,
          totalLessons: tp.totalLessonsCount,
          progressPercent:
            tp.totalLessonsCount > 0
              ? Math.round(
                  (tp.completedLessonsCount / tp.totalLessonsCount) * 100,
                )
              : 0,
          isCompleted: tp.isCompleted,
        })),
        recentCompletions: completedLessons.slice(0, 5).map((cl) => ({
          lessonId: cl.lessonId,
          lessonTitle: cl.lesson.title,
          lessonSlug: cl.lesson.slug,
          score: cl.score,
          completedAt: (cl.completedAt ?? new Date()).toISOString(),
        })),
      };
    } catch {
      return {
        completedLessonsCount: 0,
        completedTracksCount: 0,
        totalLearningTimeMinutes: 0,
        learningXp: 0,
        activeStreakDays: 0,
        tracksProgress: [],
        recentCompletions: [],
      };
    }
  }

  /**
   * Récupère la note moyenne, le total d'avis et l'évaluation personnelle de l'utilisateur pour un parcours.
   */
  async getTrackRating(slug: string, userId?: string) {
    const track = await this.prisma.learningTrack.findUnique({
      where: { slug },
      include: {
        _count: { select: { lessons: { where: { isPublished: true } } } },
      },
    });

    if (!track) {
      throw new NotFoundException(`Parcours pédagogique "${slug}" introuvable`);
    }

    let userRating: number | null = null;
    let userComment: string | null = null;
    let isEligible = false;

    if (userId) {
      // Vérification de l'éligibilité : le parcours doit être complété
      const progress = await this.prisma.userTrackProgress.findUnique({
        where: { userId_trackId: { userId, trackId: track.id } },
      });

      if (progress?.isCompleted) {
        isEligible = true;
      } else {
        const totalLessons = track._count.lessons;
        const completedCount = await this.prisma.userLessonProgress.count({
          where: {
            userId,
            lesson: { trackId: track.id },
            status: 'COMPLETED',
          },
        });
        isEligible = totalLessons > 0 && completedCount >= totalLessons;
      }

      const userRatingRecord = await this.prisma.learningTrackRating.findUnique(
        {
          where: { userId_trackId: { userId, trackId: track.id } },
        },
      );

      if (userRatingRecord) {
        userRating = userRatingRecord.rating;
        userComment = userRatingRecord.comment;
      }
    }

    return {
      trackSlug: track.slug,
      trackTitle: track.title,
      averageRating:
        (track.ratingsCount ?? 0) > 0 ? (track.averageRating ?? 0) : 0,
      ratingsCount: track.ratingsCount ?? 0,
      userRating,
      userComment,
      isEligible,
    };
  }

  /**
   * Enregistre ou modifie l'évaluation (1 à 5 étoiles) d'un cours complété par un utilisateur.
   * Transaction atomique : upsert de la note et recalcul de la moyenne du parcours.
   */
  async rateTrack(slug: string, userId: string, dto: RateTrackDto) {
    const track = await this.prisma.learningTrack.findUnique({
      where: { slug },
      include: {
        _count: { select: { lessons: { where: { isPublished: true } } } },
      },
    });

    if (!track) {
      throw new NotFoundException(`Parcours pédagogique "${slug}" introuvable`);
    }

    // 1. Contrôle d'éligibilité strict : l'utilisateur doit avoir terminé le cours
    const progress = await this.prisma.userTrackProgress.findUnique({
      where: { userId_trackId: { userId, trackId: track.id } },
    });

    let isEligible = progress?.isCompleted === true;

    if (!isEligible) {
      const totalLessons = track._count.lessons;
      const completedCount = await this.prisma.userLessonProgress.count({
        where: {
          userId,
          lesson: { trackId: track.id },
          status: 'COMPLETED',
        },
      });
      isEligible = totalLessons > 0 && completedCount >= totalLessons;
    }

    if (!isEligible) {
      throw new ForbiddenException(
        'Vous devez avoir terminé l’ensemble des leçons de ce cours pour pouvoir lui attribuer une note.',
      );
    }

    // 2. Transaction atomique ACID pour enregistrer la note et recalculer les statistiques
    return this.prisma.$transaction(async (tx) => {
      // Upsert de la note individuelle
      const ratingRecord = await tx.learningTrackRating.upsert({
        where: { userId_trackId: { userId, trackId: track.id } },
        create: {
          userId,
          trackId: track.id,
          rating: dto.rating,
          comment: dto.comment,
        },
        update: {
          rating: dto.rating,
          comment: dto.comment,
        },
      });

      // Recalcul précis de la moyenne et du total
      const aggregate = await tx.learningTrackRating.aggregate({
        where: { trackId: track.id },
        _avg: { rating: true },
        _count: { id: true },
      });

      const rawAvg = aggregate._avg.rating ?? 0;
      const roundedAvg = Math.round(rawAvg * 10) / 10;
      const count = aggregate._count.id;

      // Mise à jour sur le parcours pour lectures directes O(1)
      await tx.learningTrack.update({
        where: { id: track.id },
        data: {
          averageRating: roundedAvg,
          ratingsCount: count,
        },
      });

      this.logger.log(
        `⭐ Parcours "${track.slug}" noté ${dto.rating}/5 par l'utilisateur ${userId}. Nouvelle moyenne : ${roundedAvg} (${count} avis).`,
      );

      return {
        success: true,
        userRating: ratingRecord.rating,
        averageRating: roundedAvg,
        ratingsCount: count,
        message: 'Votre évaluation a été enregistrée avec succès.',
      };
    });
  }
}
