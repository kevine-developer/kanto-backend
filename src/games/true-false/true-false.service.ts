import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { ProgressionService } from '../../progression/progression.service.js';
import { PlayerChallengeService } from '../player-challenge/player-challenge.service.js';
import {
  Prisma,
  TrueFalseTheme,
  DifficultyLevel,
} from '../../../generated/prisma/client.js';
import {
  CreateQuestionDto,
  FindQuestionsQueryDto,
  UpdateQuestionDto,
} from './dto/true-false.dto.js';
import {
  CACHE_KEYS,
  CACHE_TTL,
} from '../../common/constants/cache.constant.js';
import {
  buildMixKantoLevelBuckets,
  normalizeMixDifficulty,
  resolveMixKantoLevelBucket,
  selectBalancedMixQuestions,
  shuffleArrayWithRng,
  type MixDifficulty,
} from '../common/mix-kanto-selector.util.js';

@Injectable()
export class TrueFalseService {
  private readonly logger = new Logger(TrueFalseService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @Optional() private readonly progressionService?: ProgressionService,
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
  ) {}

  private async invalidateCache() {
    await this.redis.delByPattern(CACHE_KEYS.TRUE_FALSE_PATTERN);
    this.logger.debug('🧹 [Redis] Cache True/False invalidé');
  }

  /**
   * Initialise une session de jeu sécurisée.
  /**
   * Calcule et renvoie dynamiquement les niveaux disponibles pour un thème Vrai ou Faux.
   * Règle stricte : 10 questions éligibles (PUBLISHED) = 1 niveau complet.
   * Pas de niveaux fictifs, pas de niveaux orphelins (< 10 questions).
   */
  async getAvailableLevels(theme?: string) {
    const cleanTheme = theme ? theme.toUpperCase() : 'ALL';
    const isMixKanto = !theme || cleanTheme === 'ALL';
    const where: Prisma.TrueFalseQuestionWhereInput = { status: 'PUBLISHED' };
    if (!isMixKanto) {
      where.theme = cleanTheme as TrueFalseTheme;
    }

    const questionsPerLevel = 10;
    let totalQuestions = 0;
    let levelDefinitions: {
      levelNumber: number;
      difficulty?: MixDifficulty;
    }[] = [];

    if (isMixKanto) {
      const publishedMeta = await this.prisma.trueFalseQuestion.findMany({
        where,
        select: {
          id: true,
          theme: true,
          difficulty: true,
          levelNumber: true,
        },
      });

      if (Array.isArray(publishedMeta)) {
        totalQuestions = publishedMeta.length;
        const buckets = buildMixKantoLevelBuckets(
          publishedMeta.map((q) => ({
            id: q.id,
            theme: q.theme ?? 'GEN',
            difficulty: q.difficulty,
            levelNumber: q.levelNumber,
          })),
          questionsPerLevel,
        );
        levelDefinitions = buckets.map((b) => ({
          levelNumber: b.levelNumber,
          difficulty: b.difficulty,
        }));
      } else {
        totalQuestions = await this.prisma.trueFalseQuestion.count({ where });
        const countLevels = Math.floor(totalQuestions / questionsPerLevel);
        levelDefinitions = Array.from({ length: countLevels }, (_, idx) => ({
          levelNumber: idx + 1,
        }));
      }
    } else {
      totalQuestions = await this.prisma.trueFalseQuestion.count({ where });
      const countLevels = Math.floor(totalQuestions / questionsPerLevel);
      levelDefinitions = Array.from({ length: countLevels }, (_, idx) => ({
        levelNumber: idx + 1,
      }));
    }

    const LEVEL_METADATA = [
      {
        nameFr: 'Débutant',
        nameMg: 'Fiantombohana',
        badgeColor: '#355239',
        badgeBg: '#EEF4EF',
      },
      {
        nameFr: 'Initié',
        nameMg: 'Fianarana',
        badgeColor: '#2C4A52',
        badgeBg: '#EDF3F5',
      },
      {
        nameFr: 'Curieux',
        nameMg: 'Fahalalana',
        badgeColor: '#15803D',
        badgeBg: '#DCFCE7',
      },
      {
        nameFr: 'Intermédiaire',
        nameMg: 'Fivoarana',
        badgeColor: '#2563EB',
        badgeBg: '#EFF6FF',
      },
      {
        nameFr: 'Avancé',
        nameMg: 'Fanazavana',
        badgeColor: '#7A4A28',
        badgeBg: '#F7EFEA',
      },
      {
        nameFr: 'Confirmé',
        nameMg: 'Fahazarana',
        badgeColor: '#D97706',
        badgeBg: '#FEF3C7',
      },
      {
        nameFr: 'Érudit',
        nameMg: 'Faharanitana',
        badgeColor: '#7C3AED',
        badgeBg: '#F5F3FF',
      },
      {
        nameFr: 'Sagesse',
        nameMg: 'Fahendrena',
        badgeColor: '#6B3A48',
        badgeBg: '#F7EEF0',
      },
      {
        nameFr: 'Maître',
        nameMg: 'Fahaizana',
        badgeColor: '#9333EA',
        badgeBg: '#FAF5FF',
      },
      {
        nameFr: 'Palier Suprême',
        nameMg: 'Fandresena Rova',
        badgeColor: '#B45309',
        badgeBg: '#FFFBEB',
      },
    ];

    const levels = levelDefinitions.map((def, idx) => {
      const meta = LEVEL_METADATA[idx % LEVEL_METADATA.length];
      return {
        levelNumber: def.levelNumber,
        levelId: `LVL_${def.levelNumber}`,
        nameFr: meta.nameFr,
        nameMg: meta.nameMg,
        badgeColor: meta.badgeColor,
        badgeBg: meta.badgeBg,
        questionCount: questionsPerLevel,
        ...(def.difficulty ? { difficulty: def.difficulty } : {}),
      };
    });

    return {
      theme: theme || 'ALL',
      totalQuestions,
      questionsPerLevel,
      availableLevelCount: levels.length,
      levels,
    };
  }

  /**
   * Démarre une session de jeu sécurisée.
   * Les questions renvoyées au client sont débarrassées du champ 'isTrue' et des 'explanations'.
   * En mode Mix Kanto (`ALL`), sélectionne un mélange équilibré entre tous les thèmes éligibles
   * du niveau/difficulté sans jamais mélanger les niveaux ou difficultés.
   */
  async startSession(
    userId?: string,
    theme?: string,
    difficulty?: string,
    questionCount: number = 10,
    levelNumber?: number,
  ) {
    const cleanTheme = theme ? theme.toUpperCase() : 'ALL';
    const isMixKanto = !theme || cleanTheme === 'ALL';
    const where: Prisma.TrueFalseQuestionWhereInput = { status: 'PUBLISHED' };
    if (!isMixKanto) {
      where.theme = cleanTheme as TrueFalseTheme;
    }

    const validDifficulties = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];
    const normalizedInputDifficulty = difficulty
      ? difficulty.trim().toUpperCase()
      : undefined;
    const hasExplicitDifficulty = Boolean(
      normalizedInputDifficulty &&
      validDifficulties.includes(normalizedInputDifficulty),
    );

    let selectedIds: string[];
    let inferredDifficulty: DifficultyLevel | undefined;

    if (isMixKanto) {
      const mixWhere: Prisma.TrueFalseQuestionWhereInput = {
        status: 'PUBLISHED',
        ...(levelNumber === undefined && hasExplicitDifficulty
          ? { difficulty: normalizedInputDifficulty as DifficultyLevel }
          : {}),
      };

      const publishedMeta = await this.prisma.trueFalseQuestion.findMany({
        where: mixWhere,
        select: {
          id: true,
          theme: true,
          difficulty: true,
          levelNumber: true,
        },
      });

      if (!Array.isArray(publishedMeta)) {
        const totalAvailable = await this.prisma.trueFalseQuestion.count({
          where: mixWhere,
        });
        const maxLevels = Math.floor(totalAvailable / questionCount);
        if (levelNumber !== undefined && levelNumber > 0) {
          if (levelNumber > maxLevels) {
            throw new NotFoundException(
              `Le niveau ${levelNumber} n'est pas disponible pour ce thème (seuls ${maxLevels} niveau(x) complet(s) sont disponibles).`,
            );
          }
        } else if (totalAvailable < questionCount) {
          throw new NotFoundException(
            `Nombre insuffisant de questions disponibles (${totalAvailable} disponibles, ${questionCount} requises).`,
          );
        }
        throw new NotFoundException(
          'Aucune question éligible disponible pour démarrer cette session Mix Kanto.',
        );
      }

      const normalizedPool = publishedMeta.map((q) => ({
        id: q.id,
        theme: q.theme ?? 'GEN',
        difficulty: normalizeMixDifficulty(q.difficulty),
        levelNumber: q.levelNumber ?? 1,
      }));

      const recentAnswers =
        userId && !userId.startsWith('guest_')
          ? await Promise.resolve(
              this.prisma.trueFalseAnswer.findMany({
                where: { session: { userId } },
                select: { questionId: true },
                orderBy: { answeredAt: 'desc' },
                take: 250,
              }),
            ).catch(() => [])
          : [];
      const recentlyPlayedIds = Array.isArray(recentAnswers)
        ? recentAnswers.map((a) => a.questionId)
        : [];

      if (levelNumber !== undefined && levelNumber > 0) {
        const bucket = resolveMixKantoLevelBucket(
          normalizedPool,
          levelNumber,
          questionCount,
        );

        if (!bucket || bucket.stratumQuestions.length < questionCount) {
          const availableLevels = buildMixKantoLevelBuckets(
            normalizedPool,
            questionCount,
          ).length;
          throw new NotFoundException(
            `Le niveau ${levelNumber} n'est pas disponible pour ce thème (seuls ${availableLevels} niveau(x) complet(s) sont disponibles).`,
          );
        }

        if (bucket.difficulty) {
          inferredDifficulty = bucket.difficulty;
        }

        const selection = selectBalancedMixQuestions({
          eligibleQuestions: bucket.stratumQuestions,
          questionCount,
          recentlyPlayedIds,
          preferredIds:
            bucket.questions.length < bucket.stratumQuestions.length
              ? bucket.questions.map((q) => q.id)
              : [],
        });

        if (!selection) {
          throw new NotFoundException(
            `Nombre insuffisant de questions disponibles pour le niveau ${levelNumber}.`,
          );
        }

        selectedIds = selection.selected.map((q) => q.id);
      } else {
        const selection = selectBalancedMixQuestions({
          eligibleQuestions: normalizedPool,
          questionCount,
          recentlyPlayedIds,
        });

        if (!selection) {
          throw new NotFoundException(
            `Nombre insuffisant de questions disponibles (${normalizedPool.length} disponibles, ${questionCount} requises).`,
          );
        }

        selectedIds = selection.selected.map((q) => q.id);
      }
    } else {
      const totalAvailable = await this.prisma.trueFalseQuestion.count({
        where,
      });
      const maxLevels = Math.floor(totalAvailable / questionCount);

      if (levelNumber !== undefined && levelNumber > 0) {
        if (levelNumber > maxLevels) {
          throw new NotFoundException(
            `Le niveau ${levelNumber} n'est pas disponible pour ce thème (seuls ${maxLevels} niveau(x) complet(s) sont disponibles).`,
          );
        }
        const questionsPage = await this.prisma.trueFalseQuestion.findMany({
          where,
          orderBy: { id: 'asc' },
          skip: (levelNumber - 1) * questionCount,
          take: questionCount,
          select: { id: true },
        });
        selectedIds = shuffleArrayWithRng(questionsPage).map((q) => q.id);
      } else {
        if (totalAvailable < questionCount) {
          throw new NotFoundException(
            `Nombre insuffisant de questions disponibles (${totalAvailable} disponibles, ${questionCount} requises).`,
          );
        }
        const allQuestions = await this.prisma.trueFalseQuestion.findMany({
          where,
          select: { id: true },
        });
        selectedIds = shuffleArrayWithRng(allQuestions)
          .slice(0, questionCount)
          .map((q) => q.id);
      }
    }

    const rawQuestions = await this.prisma.trueFalseQuestion.findMany({
      where: { id: { in: selectedIds } },
      select: {
        id: true,
        questionMg: true,
        questionFr: true,
        theme: true,
        difficulty: true,
        image: true,
      },
    });

    // Préserver exactement l'ordre mélangé / entrelacé issu de selectedIds
    const byId = new Map(rawQuestions.map((q) => [q.id, q]));
    const orderedQuestions = selectedIds
      .map((id) => byId.get(id))
      .filter((q): q is NonNullable<typeof q> => q !== undefined);
    const questions =
      orderedQuestions.length > 0 ? orderedQuestions : rawQuestions;

    const difficultyMap: Record<string, DifficultyLevel> = {
      EASY: DifficultyLevel.EASY,
      MEDIUM: DifficultyLevel.MEDIUM,
      HARD: DifficultyLevel.HARD,
      EXPERT: DifficultyLevel.EXPERT,
    };
    const resolvedDifficulty =
      inferredDifficulty ||
      (difficulty
        ? difficultyMap[difficulty.toUpperCase()] || DifficultyLevel.EASY
        : DifficultyLevel.EASY);

    // Création de la session en base
    const session = await this.prisma.trueFalseSession.create({
      data: {
        userId: userId || null,
        theme:
          theme && theme.toUpperCase() !== 'ALL'
            ? (theme.toUpperCase() as TrueFalseTheme)
            : TrueFalseTheme.GEN,
        difficulty: resolvedDifficulty,
        totalQuestions: questions.length,
      },
    });

    return {
      sessionId: session.id,
      totalQuestions: questions.length,
      questions,
    };
  }

  /**
   * Valide atomiquement une réponse côté serveur et renvoie l'explication.
   */
  async answerQuestion(
    sessionId: string,
    questionId: string,
    userAnswer: boolean | null | undefined,
  ) {
    if (!sessionId || !questionId) {
      throw new BadRequestException(
        'sessionId et questionId sont obligatoires.',
      );
    }

    const session = await this.prisma.trueFalseSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Session de jeu introuvable.');
    }

    const question = await this.prisma.trueFalseQuestion.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      throw new NotFoundException('Question introuvable.');
    }

    const isCorrect =
      userAnswer !== null &&
      userAnswer !== undefined &&
      userAnswer === question.isTrue;

    // Enregistrement de la réponse
    await this.prisma.trueFalseAnswer.create({
      data: {
        sessionId,
        questionId,
        userAnswer: userAnswer ?? false, // Fallback database requirement
        isCorrect,
      },
    });

    // Mise à jour des compteurs statistiques de la question
    await this.prisma.trueFalseQuestion.update({
      where: { id: questionId },
      data: {
        timesPlayed: { increment: 1 },
        ...(isCorrect ? { timesCorrect: { increment: 1 } } : {}),
      },
    });

    // Calcul du nouveau score et streak
    const answers = await this.prisma.trueFalseAnswer.findMany({
      where: { sessionId },
      orderBy: { answeredAt: 'asc' },
    });

    let currentScore = 0;
    let currentStreak = 0;
    let maxStreak = 0;

    for (const a of answers) {
      if (a.isCorrect) {
        currentScore++;
        currentStreak++;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
      } else {
        currentStreak = 0;
      }
    }

    await this.prisma.trueFalseSession.update({
      where: { id: sessionId },
      data: {
        score: currentScore,
        streakMax: maxStreak,
      },
    });

    return {
      isCorrect,
      isTrue: question.isTrue,
      explanationMg: question.explanationMg,
      explanationFr: question.explanationFr,
      source: question.source,
      currentScore,
      streak: currentStreak,
      totalAnswered: answers.length,
      totalQuestions: session.totalQuestions,
    };
  }

  /**
   * Finalise une session de jeu, valide le niveau et calcule l'XP.
   */
  async finishSession(sessionId: string, durationSeconds: number = 0) {
    if (!sessionId) {
      throw new BadRequestException('sessionId est obligatoire.');
    }

    const session = await this.prisma.trueFalseSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Session introuvable.');
    }

    const successRate =
      session.totalQuestions > 0
        ? Math.round((session.score / session.totalQuestions) * 100)
        : 0;

    if (session.isCompleted) {
      return {
        sessionId: session.id,
        score: session.score,
        totalQuestions: session.totalQuestions,
        streakMax: session.streakMax,
        successRate,
        isLevelCompleted: successRate >= 80,
        xpEarned: session.xpEarned,
      };
    }

    const isLevelCompleted = successRate >= 80;
    const baseXP = session.score * 10;
    const bonusXP =
      successRate >= 90
        ? Math.ceil(baseXP * 0.5)
        : successRate >= 80
          ? Math.ceil(baseXP * 0.3)
          : 0;
    const totalXP = baseXP + bonusXP;

    const updatedSession = await this.prisma.trueFalseSession.update({
      where: { id: sessionId },
      data: {
        isCompleted: true,
        durationSeconds,
        xpEarned: totalXP,
      },
    });

    if (session.userId && totalXP > 0 && this.progressionService) {
      await this.progressionService.awardVerifiedXp({
        userId: session.userId,
        amount: totalXP,
        source: `GAME_TRUE_FALSE:${session.id}`,
        description: `Marina sa Diso (${session.theme} - ${session.difficulty})`,
        deduplicate: true,
        leaderboardSource: 'GAME_TRUE_FALSE',
      });
    }

    if (session.userId && this.playerChallengeService) {
      const accuracy =
        session.totalQuestions > 0 ? session.score / session.totalQuestions : 0;
      await this.playerChallengeService.recordVerifiedProgress(session.userId, {
        actionType: accuracy >= 0.5 ? 'true_false_victory' : 'any_game_played',
        eventId: `true_false:${session.id}`,
        metadata: { accuracy },
      });
    }

    return {
      sessionId: updatedSession.id,
      score: updatedSession.score,
      totalQuestions: updatedSession.totalQuestions,
      streakMax: updatedSession.streakMax,
      successRate,
      isLevelCompleted,
      xpEarned: totalXP,
    };
  }

  /**
   * Abandonne et stoppe immédiatement une session de jeu interrompue côté client.
   * Supprime la session de la base si aucune réponse n'a été soumise pour éviter les sessions zombies,
   * ou la marque comme terminée sans bonus si elle a été entamée.
   */
  async abandonSession(sessionId: string) {
    if (!sessionId) {
      throw new BadRequestException('sessionId est obligatoire.');
    }

    const session = await this.prisma.trueFalseSession.findUnique({
      where: { id: sessionId },
      include: { answers: true },
    });

    if (!session) {
      return { success: true, message: 'Session introuvable ou déjà nettoyée' };
    }

    if (session.isCompleted) {
      return { success: true, message: 'Session déjà clôturée' };
    }

    // Si aucune question n'a été répondue : suppression pure et simple pour libérer les ressources DB
    if (session.answers.length === 0) {
      await this.prisma.trueFalseSession.delete({
        where: { id: sessionId },
      });
      return { success: true, status: 'DELETED' };
    }

    // Si la session avait des réponses partielles : clôture sans distribution de faux XP
    await this.prisma.trueFalseSession.update({
      where: { id: sessionId },
      data: {
        isCompleted: true,
      },
    });

    return { success: true, status: 'ABANDONED' };
  }

  // ==========================================
  // ADMINISTRATION & STATISTIQUES
  // ==========================================

  async findAllQuestions(query: FindQuestionsQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const cacheKey = `${CACHE_KEYS.TRUE_FALSE_LIST_PREFIX}${JSON.stringify(query)}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) {
      return cached;
    }

    const where: Prisma.TrueFalseQuestionWhereInput = {};
    if (query.theme && query.theme !== 'ALL') {
      where.theme = query.theme as TrueFalseTheme;
    }
    if (query.difficulty && query.difficulty !== 'ALL') {
      where.difficulty = query.difficulty as DifficultyLevel;
    }
    if (query.search && query.search.trim()) {
      const search = query.search.trim();
      where.OR = [
        { questionMg: { contains: search, mode: 'insensitive' } },
        { questionFr: { contains: search, mode: 'insensitive' } },
        { explanationMg: { contains: search, mode: 'insensitive' } },
        { source: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.trueFalseQuestion.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.trueFalseQuestion.count({ where }),
    ]);

    const result = {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    await this.redis.set(cacheKey, result, CACHE_TTL.SHORT);
    return result;
  }

  async findOneQuestion(id: string) {
    const q = await this.prisma.trueFalseQuestion.findUnique({
      where: { id },
    });
    if (!q) throw new NotFoundException('Question introuvable.');
    return q;
  }

  async createQuestion(dto: CreateQuestionDto) {
    const question = await this.prisma.trueFalseQuestion.create({
      data: {
        questionMg: dto.questionMg,
        questionFr: dto.questionFr || dto.questionMg,
        isTrue: dto.isTrue,
        explanationMg: dto.explanationMg,
        explanationFr: dto.explanationFr || dto.explanationMg,
        theme: dto.theme,
        difficulty: dto.difficulty,
        source: dto.source || null,
        image: dto.image || null,
      },
    });
    await this.invalidateCache();
    return question;
  }

  async updateQuestion(id: string, dto: UpdateQuestionDto) {
    const exists = await this.prisma.trueFalseQuestion.findUnique({
      where: { id },
    });
    if (!exists) throw new NotFoundException('Question introuvable.');

    const updated = await this.prisma.trueFalseQuestion.update({
      where: { id },
      data: {
        ...dto,
      },
    });
    await this.invalidateCache();
    return updated;
  }

  async removeQuestion(id: string) {
    const exists = await this.prisma.trueFalseQuestion.findUnique({
      where: { id },
    });
    if (!exists) throw new NotFoundException('Question introuvable.');

    const deleted = await this.prisma.trueFalseQuestion.delete({
      where: { id },
    });
    await this.invalidateCache();
    return deleted;
  }

  async getStats() {
    const cached = await this.redis.get<any>(CACHE_KEYS.TRUE_FALSE_STATS);
    if (cached) {
      return cached;
    }

    const [totalQuestions, totalSessions, themesCount, difficultiesCount] =
      await Promise.all([
        this.prisma.trueFalseQuestion.count(),
        this.prisma.trueFalseSession.count(),
        this.prisma.trueFalseQuestion.groupBy({
          by: ['theme'],
          _count: { _all: true },
        }),
        this.prisma.trueFalseQuestion.groupBy({
          by: ['difficulty'],
          _count: { _all: true },
        }),
      ]);

    const result = {
      totalQuestions,
      totalSessions,
      themes: themesCount.map((t) => ({
        theme: t.theme,
        count: t._count._all,
      })),
      difficulties: difficultiesCount.map((d) => ({
        difficulty: d.difficulty,
        count: d._count._all,
      })),
    };

    await this.redis.set(CACHE_KEYS.TRUE_FALSE_STATS, result, CACHE_TTL.MEDIUM);
    return result;
  }

  async getQuestionCounts(): Promise<Record<string, number>> {
    const cached = await this.redis.get<Record<string, number>>(
      CACHE_KEYS.TRUE_FALSE_COUNTS,
    );
    if (cached) {
      return cached;
    }

    const grouped = await this.prisma.trueFalseQuestion.groupBy({
      by: ['theme', 'difficulty'],
      where: { status: 'PUBLISHED' },
      _count: { _all: true },
    });

    const counts: Record<string, number> = {};
    for (const g of grouped) {
      counts[`${g.theme}_${g.difficulty}`] = g._count._all;
    }

    await this.redis.set(
      CACHE_KEYS.TRUE_FALSE_COUNTS,
      counts,
      CACHE_TTL.MEDIUM,
    );
    return counts;
  }
}
