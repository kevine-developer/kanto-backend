import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { REALTIME_CHANNELS } from '../../realtime/realtime.constants.js';
import { PlayerChallengeService } from '../player-challenge/player-challenge.service.js';
import {
  CoinsEconomyConfig,
  DEFAULT_COINS_ECONOMY_CONFIG,
  REDIS_COINS_CONFIG_KEY,
  calculateLevelFromXp,
  calculateLevelTransitionCoins,
} from '../../progression/progression.constants.js';
import { isAnswerMatching } from '../riddle/riddle-validator.util.js';
import {
  DailyChallengeType,
  DailyChallengePublicDto,
  SubmitDailyAnswerDto,
  DailyChallengeAnswerResultDto,
  DailyChallengeHistoryResponseDto,
  ChallengeStatusValue,
} from './dto/daily-challenge.dto.js';
import { deterministicShuffle } from '../multiplayer/multiplayer.service.js';
import {
  getEndOfLocalDay,
  getLocalDateKey,
  normalizeTimezone,
} from '../challenges/challenge-time.util.js';
import { isPrismaUniqueError } from '../../common/utils/prisma-error.util.js';

interface DailySecretMeta {
  type: DailyChallengeType;
  id: string;
  correctAnswerText: string;
  correctAnswerIndex?: number;
  explanationMg: string;
  explanationFr: string;
  clue?: string | null;
}

interface BuiltQuestionCandidate {
  publicDto: DailyChallengePublicDto;
  secretMeta: DailySecretMeta;
}

@Injectable()
export class DailyChallengeService {
  private readonly logger = new Logger(DailyChallengeService.name);
  private readonly MAX_ATTEMPTS = 3;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
  ) {}

  getTodayDateString(date: Date = new Date(), timeZone?: string): string {
    return getLocalDateKey(date, normalizeTimezone(timeZone));
  }

  private getDayOfYear(date: Date): number {
    const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const diff = date.getTime() - startOfYear.getTime();
    return Math.floor(diff / 86400000) + 1;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return hash;
  }

  private assertValidDateKey(dateStr: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new BadRequestException('Format de date invalide (attendu YYYY-MM-DD).');
    }
    const [y, m, d] = dateStr.split('-').map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (
      probe.getUTCFullYear() !== y ||
      probe.getUTCMonth() !== m - 1 ||
      probe.getUTCDate() !== d
    ) {
      throw new BadRequestException('Date invalide.');
    }
  }

  /**
   * Empêche la création/soumission de défis pour des dates arbitraires passées ou futures.
   * Tolère uniquement la date locale du jour et la veille (pour absorber le passage de minuit).
   */
  private assertAllowedDailyDate(dateStr: string, timeZone: string): void {
    this.assertValidDateKey(dateStr);
    const now = new Date();
    const todayKey = this.getTodayDateString(now, timeZone);
    const yesterdayKey = this.getTodayDateString(
      new Date(now.getTime() - 24 * 60 * 60 * 1000),
      timeZone,
    );
    if (dateStr !== todayKey && dateStr !== yesterdayKey) {
      throw new BadRequestException(
        'Le défi demandé ne correspond pas à la journée en cours.',
      );
    }
  }

  private async getCoinsEconomyConfig(): Promise<CoinsEconomyConfig> {
    try {
      const cached = await this.redis.get<CoinsEconomyConfig>(
        REDIS_COINS_CONFIG_KEY,
      );
      if (cached && typeof cached === 'object') {
        return { ...DEFAULT_COINS_ECONOMY_CONFIG, ...cached };
      }
    } catch {
      // Fallback par défaut si Redis indisponible
    }
    return DEFAULT_COINS_ECONOMY_CONFIG;
  }

  private async publishLeaderboardUpdate(
    userId: string,
    totalXp: number,
    level: number,
    xpDelta: number,
    streakDays: number,
  ): Promise<void> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true },
      });
      await this.redis.publish(REALTIME_CHANNELS.LEADERBOARD, {
        userId,
        totalXp,
        level,
        streakDays,
        name: user?.name || 'Utilisateur',
        image: user?.image || null,
        xpDelta,
        source: 'GAME_DAILY_CHALLENGE',
        timestamp: Date.now(),
      });
    } catch (err) {
      this.logger.warn(
        `[DailyChallenge] Impossible de publier la mise à jour leaderboard pour ${userId}: ${String(err)}`,
      );
    }
  }

  /**
   * Passe automatiquement les défis quotidiens dépassés en EXPIRED ou FAILED.
   */
  private async expireOutdatedDailyChallenges(userId: string): Promise<void> {
    const now = new Date();
    try {
      await this.prisma.userDailyChallenge.updateMany({
        where: {
          userId,
          status: { in: ['AVAILABLE', 'IN_PROGRESS'] },
          expiresAt: { lt: now },
        },
        data: {
          status: 'EXPIRED',
        },
      });
    } catch (err) {
      this.logger.warn(
        `[DailyChallenge] Erreur expiration défis pour ${userId}: ${String(err)}`,
      );
    }
  }

  /**
   * Construit un candidat de question pour un mode donné en excluant les IDs déjà attribués.
   */
  private async pickQuestionForMode(
    mode: DailyChallengeType,
    dateStr: string,
    excludedIds: string[],
  ): Promise<BuiltQuestionCandidate | null> {
    const seedStr = `${dateStr}:${mode}`;
    const hash = this.hashString(seedStr);

    if (mode === DailyChallengeType.QUIZ) {
      const whereClause =
        excludedIds.length > 0
          ? { status: 'PUBLISHED' as const, id: { notIn: excludedIds } }
          : { status: 'PUBLISHED' as const };
      const total = await this.prisma.civicQuizQuestion.count({
        where: whereClause,
      });
      if (total === 0) return null;

      const offset = hash % total;
      const question = await this.prisma.civicQuizQuestion.findFirst({
        where: whereClause,
        skip: offset,
        take: 1,
        orderBy: { id: 'asc' },
      });
      if (!question) return null;

      const originalCorrect = question.choices[question.answerIndex];
      const shuffledChoices = deterministicShuffle(question.choices, seedStr);
      const newAnswerIndex = shuffledChoices.indexOf(originalCorrect);

      return {
        publicDto: {
          date: dateStr,
          type: DailyChallengeType.QUIZ,
          titleFr: 'Défi du jour • Quiz Culturel',
          titleMg: 'Fanamby anio • Quiz Kolontsaina',
          badgeLabelFr: 'QUIZ DU JOUR • +15 XP',
          badgeLabelMg: 'QUIZ ANIO • +15 XP',
          id: question.id,
          promptFr: question.prompt,
          promptMg: question.prompt,
          options: shuffledChoices,
          coverImage: question.imageUrl || undefined,
          xpReward: 15,
        },
        secretMeta: {
          type: DailyChallengeType.QUIZ,
          id: question.id,
          correctAnswerText: originalCorrect,
          correctAnswerIndex: newAnswerIndex,
          explanationMg:
            question.explanationMg ||
            question.explanation ||
            'Valiny marina sy fanazavana ara-kolontsaina.',
          explanationFr: question.explanation,
          clue: question.explanation
            ? question.explanation.slice(0, 80) + '...'
            : null,
        },
      };
    }

    if (mode === DailyChallengeType.TRUE_FALSE) {
      const whereClause =
        excludedIds.length > 0
          ? { status: 'PUBLISHED' as const, id: { notIn: excludedIds } }
          : { status: 'PUBLISHED' as const };
      const total = await this.prisma.trueFalseQuestion.count({
        where: whereClause,
      });
      if (total === 0) return null;

      const offset = hash % total;
      const question = await this.prisma.trueFalseQuestion.findFirst({
        where: whereClause,
        skip: offset,
        take: 1,
        orderBy: { id: 'asc' },
      });
      if (!question) return null;

      const promptFr =
        question.questionFr && question.questionFr.trim().length > 0
          ? question.questionFr
          : question.questionMg;
      const correctLabel = question.isTrue ? 'Marina' : 'Diso';

      return {
        publicDto: {
          date: dateStr,
          type: DailyChallengeType.TRUE_FALSE,
          titleFr: 'Défi du jour • Vrai ou Faux',
          titleMg: 'Fanamby anio • Marina sa Diso',
          badgeLabelFr: 'VRAI OU FAUX • +15 XP',
          badgeLabelMg: 'MARINA SA DISO • +15 XP',
          id: question.id,
          promptFr,
          promptMg: question.questionMg,
          options: ['Marina', 'Diso'],
          coverImage: question.image || undefined,
          xpReward: 15,
        },
        secretMeta: {
          type: DailyChallengeType.TRUE_FALSE,
          id: question.id,
          correctAnswerText: correctLabel,
          explanationMg:
            question.explanationMg ||
            question.explanationTrueMg ||
            question.explanationFalseMg ||
            '',
          explanationFr:
            question.explanationFr ||
            question.explanationTrueFr ||
            question.explanationFalseFr ||
            question.explanationMg ||
            '',
        },
      };
    }

    // RIDDLE
    const whereClause =
      excludedIds.length > 0
        ? { status: 'PUBLISHED' as const, id: { notIn: excludedIds } }
        : { status: 'PUBLISHED' as const };
    const total = await this.prisma.riddleQuestion.count({
      where: whereClause,
    });
    if (total === 0) return null;

    const offset = hash % total;
    const question = await this.prisma.riddleQuestion.findFirst({
      where: whereClause,
      skip: offset,
      take: 1,
      orderBy: { id: 'asc' },
    });
    if (!question) return null;

    let options = question.options || [];
    if (!options.includes(question.correctAnswer)) {
      options = [question.correctAnswer, ...options].slice(0, 4);
    }
    const shuffledOptions = deterministicShuffle(options, seedStr);

    return {
      publicDto: {
        date: dateStr,
        type: DailyChallengeType.RIDDLE,
        titleFr: 'Défi du jour • Devinette Ancestrale',
        titleMg: 'Fanamby anio • Ankamantatra',
        badgeLabelFr: 'DEVINETTE • +15 XP',
        badgeLabelMg: 'ANKAMANTATRA • +15 XP',
        id: question.id,
        promptFr: question.riddleFr || question.riddleMg,
        promptMg: question.riddleMg,
        options: shuffledOptions,
        clue: question.clue,
        coverImage: question.imageUrl || undefined,
        xpReward: 15,
      },
      secretMeta: {
        type: DailyChallengeType.RIDDLE,
        id: question.id,
        correctAnswerText: question.correctAnswer,
        explanationMg: question.explanation,
        explanationFr: question.explanation,
        clue: question.clue,
      },
    };
  }

  private mapUserDailyToPublicDto(record: {
    id: string;
    dateKey: string;
    challengeType: string;
    questionId: string;
    titleFr: string;
    titleMg: string;
    badgeLabelFr: string;
    badgeLabelMg: string;
    promptFr: string;
    promptMg: string;
    options: unknown;
    clue: string | null;
    coverImage: string | null;
    status: string;
    attemptsCount: number;
    maxAttempts: number;
    userAnswer: string | null;
    isCorrect: boolean | null;
    xpReward: number;
    xpAwarded: number;
    explanationFr: string | null;
    explanationMg: string | null;
    expiresAt: Date;
    completedAt: Date | null;
  }): DailyChallengePublicDto {
    const isFinished =
      record.status === 'COMPLETED' ||
      record.status === 'FAILED' ||
      record.status === 'EXPIRED';

    return {
      assignmentId: record.id,
      date: record.dateKey,
      type: record.challengeType as DailyChallengeType,
      titleFr: record.titleFr,
      titleMg: record.titleMg,
      badgeLabelFr: record.badgeLabelFr,
      badgeLabelMg: record.badgeLabelMg,
      id: record.questionId,
      promptFr: record.promptFr,
      promptMg: record.promptMg,
      options: Array.isArray(record.options)
        ? (record.options as string[])
        : [],
      clue: record.clue,
      coverImage: record.coverImage,
      xpReward: record.xpReward,
      status: record.status as ChallengeStatusValue,
      attemptsCount: record.attemptsCount,
      maxAttempts: record.maxAttempts,
      userAnswer: record.userAnswer,
      isCorrect: record.isCorrect,
      xpAwarded: record.xpAwarded,
      explanationFr: isFinished ? record.explanationFr : undefined,
      explanationMg: isFinished ? record.explanationMg : undefined,
      expiresAt: record.expiresAt.toISOString(),
      completedAt: record.completedAt ? record.completedAt.toISOString() : null,
      exhausted: false,
    };
  }

  /**
   * Récupère (ou attribue sans répétition) le défi du jour.
   * - Pour un utilisateur authentifié : persistance en PostgreSQL avec garantie stricte de non-répétition.
   * - Pour un visiteur non connecté : aperçu public déterministe par date.
   */
  async getDailyChallenge(
    targetDateStr?: string,
    userId?: string,
    timezone?: string,
  ): Promise<DailyChallengePublicDto> {
    const safeTz = normalizeTimezone(timezone);
    const dateStr = targetDateStr || this.getTodayDateString(new Date(), safeTz);
    this.assertValidDateKey(dateStr);

    if (userId) {
      this.assertAllowedDailyDate(dateStr, safeTz);
      return this.getOrAssignUserDailyChallenge(userId, dateStr, safeTz);
    }

    return this.getGuestDailyChallenge(dateStr);
  }

  private async getOrAssignUserDailyChallenge(
    userId: string,
    dateStr: string,
    timeZone: string,
  ): Promise<DailyChallengePublicDto> {
    await this.expireOutdatedDailyChallenges(userId);

    const existing = await this.prisma.userDailyChallenge.findUnique({
      where: { userId_dateKey: { userId, dateKey: dateStr } },
    });

    if (existing) {
      return this.mapUserDailyToPublicDto(existing);
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(Date.UTC(year, month - 1, day));
    const dayOfYear = this.getDayOfYear(dateObj);

    const ROTATION_MODES: DailyChallengeType[] = [
      DailyChallengeType.QUIZ,
      DailyChallengeType.TRUE_FALSE,
      DailyChallengeType.RIDDLE,
    ];
    const startIdx = dayOfYear % ROTATION_MODES.length;
    const orderedModes = [
      ROTATION_MODES[startIdx],
      ROTATION_MODES[(startIdx + 1) % ROTATION_MODES.length],
      ROTATION_MODES[(startIdx + 2) % ROTATION_MODES.length],
    ];

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const alreadyExisting = await tx.userDailyChallenge.findUnique({
          where: { userId_dateKey: { userId, dateKey: dateStr } },
        });
        if (alreadyExisting) return alreadyExisting;

        const previousAssignments = await tx.userDailyChallenge.findMany({
          where: { userId },
          select: { challengeType: true, questionId: true },
        });

        const excludedByMode: Record<DailyChallengeType, string[]> = {
          [DailyChallengeType.QUIZ]: [],
          [DailyChallengeType.TRUE_FALSE]: [],
          [DailyChallengeType.RIDDLE]: [],
        };

        for (const item of previousAssignments) {
          const t = item.challengeType as DailyChallengeType;
          if (excludedByMode[t]) {
            excludedByMode[t].push(item.questionId);
          }
        }

        let candidate: BuiltQuestionCandidate | null = null;
        for (const mode of orderedModes) {
          candidate = await this.pickQuestionForMode(
            mode,
            dateStr,
            excludedByMode[mode],
          );
          if (candidate) break;
        }

        if (!candidate) {
          return null;
        }

        const expiresAt = getEndOfLocalDay(dateStr, timeZone);

        return tx.userDailyChallenge.create({
          data: {
            userId,
            dateKey: dateStr,
            timezone: timeZone,
            challengeType: candidate.publicDto.type,
            questionId: candidate.publicDto.id,
            titleFr: candidate.publicDto.titleFr,
            titleMg: candidate.publicDto.titleMg,
            badgeLabelFr: candidate.publicDto.badgeLabelFr,
            badgeLabelMg: candidate.publicDto.badgeLabelMg,
            promptFr: candidate.publicDto.promptFr,
            promptMg: candidate.publicDto.promptMg,
            options: candidate.publicDto.options,
            correctAnswer: candidate.secretMeta.correctAnswerText,
            correctAnswerIndex: candidate.secretMeta.correctAnswerIndex ?? null,
            explanationFr: candidate.secretMeta.explanationFr,
            explanationMg: candidate.secretMeta.explanationMg,
            clue: candidate.secretMeta.clue ?? null,
            coverImage: candidate.publicDto.coverImage ?? null,
            status: 'AVAILABLE',
            attemptsCount: 0,
            maxAttempts: this.MAX_ATTEMPTS,
            xpReward: candidate.publicDto.xpReward,
            xpAwarded: 0,
            expiresAt,
          },
        });
      });

      if (!created) {
        return {
          date: dateStr,
          type: orderedModes[0],
          titleFr: 'Catalogue de défis épuisé',
          titleMg: 'Tapitra ny fanamby rehetra',
          badgeLabelFr: 'HISTORIQUE COMPLET',
          badgeLabelMg: 'VITA REHETRA',
          id: `exhausted_${dateStr}`,
          promptFr:
            'Vous avez déjà relevé tous les défis disponibles sans aucune répétition. Revenez bientôt pour de nouveaux contenus !',
          promptMg:
            'Efa vitanao daholo ny fanamby rehetra misy. Miverena tsy ho ela fa hisy vaovao indray !',
          options: [],
          xpReward: 0,
          status: 'EXPIRED',
          exhausted: true,
        };
      }

      return this.mapUserDailyToPublicDto(created);
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        const concurrentRecord = await this.prisma.userDailyChallenge.findUnique({
          where: { userId_dateKey: { userId, dateKey: dateStr } },
        });
        if (concurrentRecord) {
          return this.mapUserDailyToPublicDto(concurrentRecord);
        }
      }
      throw err;
    }
  }

  private async buildGuestCandidate(
    dateStr: string,
  ): Promise<BuiltQuestionCandidate> {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(Date.UTC(year, month - 1, day));
    const dayOfYear = this.getDayOfYear(dateObj);

    const ROTATION_MODES: DailyChallengeType[] = [
      DailyChallengeType.QUIZ,
      DailyChallengeType.TRUE_FALSE,
      DailyChallengeType.RIDDLE,
    ];
    const startIdx = dayOfYear % ROTATION_MODES.length;
    const orderedModes = [
      ROTATION_MODES[startIdx],
      ROTATION_MODES[(startIdx + 1) % ROTATION_MODES.length],
      ROTATION_MODES[(startIdx + 2) % ROTATION_MODES.length],
    ];

    let candidate: BuiltQuestionCandidate | null = null;
    for (const mode of orderedModes) {
      candidate = await this.pickQuestionForMode(mode, dateStr, []);
      if (candidate) break;
    }

    if (!candidate) {
      throw new NotFoundException(
        'Aucun contenu de jeu disponible pour le défi du jour.',
      );
    }

    return candidate;
  }

  private async resolvePublishedSecretMetaById(
    questionId: string,
  ): Promise<DailySecretMeta | null> {
    const [riddle, quiz, tf] = await Promise.all([
      this.prisma.riddleQuestion.findFirst({
        where: { id: questionId, status: 'PUBLISHED' },
      }),
      this.prisma.civicQuizQuestion.findFirst({
        where: { id: questionId, status: 'PUBLISHED' },
      }),
      this.prisma.trueFalseQuestion.findFirst({
        where: { id: questionId, status: 'PUBLISHED' },
      }),
    ]);

    if (riddle) {
      return {
        type: DailyChallengeType.RIDDLE,
        id: riddle.id,
        correctAnswerText: riddle.correctAnswer,
        explanationMg: riddle.explanation,
        explanationFr: riddle.explanation,
        clue: riddle.clue,
      };
    }

    if (quiz) {
      return {
        type: DailyChallengeType.QUIZ,
        id: quiz.id,
        correctAnswerText: quiz.choices[quiz.answerIndex] || '',
        explanationMg:
          quiz.explanationMg ||
          quiz.explanation ||
          'Valiny marina sy fanazavana ara-kolontsaina.',
        explanationFr: quiz.explanation,
        clue: quiz.explanation ? quiz.explanation.slice(0, 80) + '...' : null,
      };
    }

    if (tf) {
      return {
        type: DailyChallengeType.TRUE_FALSE,
        id: tf.id,
        correctAnswerText: tf.isTrue ? 'Marina' : 'Diso',
        explanationMg:
          tf.explanationMg ||
          tf.explanationTrueMg ||
          tf.explanationFalseMg ||
          '',
        explanationFr:
          tf.explanationFr ||
          tf.explanationTrueFr ||
          tf.explanationFalseFr ||
          tf.explanationMg ||
          '',
      };
    }

    return null;
  }

  private async getGuestDailyChallenge(
    dateStr: string,
  ): Promise<DailyChallengePublicDto> {
    const cacheKeyPublic = `daily_challenge:public:${dateStr}`;
    const cachedPublic =
      await this.redis.get<DailyChallengePublicDto>(cacheKeyPublic);
    if (cachedPublic) {
      const cachedSecret = await this.redis.get<DailySecretMeta>(
        `daily_challenge:secret:${dateStr}:${cachedPublic.id}`,
      );
      if (cachedSecret) {
        return { ...cachedPublic, requiresAuth: true };
      }
    }

    const candidate = await this.buildGuestCandidate(dateStr);

    await Promise.all([
      this.redis.set(cacheKeyPublic, candidate.publicDto, 172800),
      this.redis.set(
        `daily_challenge:secret:${dateStr}:${candidate.publicDto.id}`,
        candidate.secretMeta,
        172800,
      ),
    ]);

    return { ...candidate.publicDto, requiresAuth: true };
  }

  /**
   * Soumission et validation sécurisée de la réponse au défi du jour
   */
  async submitAnswer(
    userId: string | undefined,
    dto: SubmitDailyAnswerDto,
    timezone?: string,
  ): Promise<DailyChallengeAnswerResultDto> {
    const safeTz = normalizeTimezone(timezone);
    const dateStr = dto.date || this.getTodayDateString(new Date(), safeTz);

    if (userId) {
      this.assertAllowedDailyDate(dateStr, safeTz);
      return this.submitAuthenticatedAnswer(userId, dto, dateStr, safeTz);
    }

    this.assertValidDateKey(dateStr);
    return this.submitGuestAnswer(dto, dateStr);
  }

  private isAnswerMatch(
    type: string,
    userAnswerRaw: string,
    expectedText: string,
    expectedIndex?: number | null,
  ): boolean {
    const cleanUserAnswer = (userAnswerRaw || '').trim().toLowerCase();
    const cleanExpected = expectedText.trim().toLowerCase();

    if (type === DailyChallengeType.TRUE_FALSE) {
      const isExpectedTrue =
        cleanExpected === 'marina' ||
        cleanExpected === 'true' ||
        cleanExpected === 'vrai';
      const isUserTrue =
        cleanUserAnswer === 'marina' ||
        cleanUserAnswer === 'true' ||
        cleanUserAnswer === 'vrai';
      const isUserFalse =
        cleanUserAnswer === 'diso' ||
        cleanUserAnswer === 'false' ||
        cleanUserAnswer === 'faux';

      return (isExpectedTrue && isUserTrue) || (!isExpectedTrue && isUserFalse);
    }

    if (type === DailyChallengeType.QUIZ) {
      const userIndex = parseInt(userAnswerRaw, 10);
      return (
        cleanUserAnswer === cleanExpected ||
        (!isNaN(userIndex) &&
          expectedIndex !== null &&
          expectedIndex !== undefined &&
          userIndex === expectedIndex)
      );
    }

    return isAnswerMatching(userAnswerRaw, expectedText);
  }

  private async submitAuthenticatedAnswer(
    userId: string,
    dto: SubmitDailyAnswerDto,
    dateStr: string,
    timeZone: string,
  ): Promise<DailyChallengeAnswerResultDto> {
    await this.getOrAssignUserDailyChallenge(userId, dateStr, timeZone);
    const coinsConfig = await this.getCoinsEconomyConfig();

    const txResult = await this.prisma.$transaction(async (tx) => {
      const record = await tx.userDailyChallenge.findUnique({
        where: { userId_dateKey: { userId, dateKey: dateStr } },
      });

      if (!record) {
        throw new NotFoundException('Défi du jour introuvable.');
      }

      if (dto.questionId && record.questionId !== dto.questionId) {
        throw new BadRequestException(
          'La question soumise ne correspond pas au défi du jour attribué.',
        );
      }

      if (
        record.status === 'COMPLETED' ||
        record.status === 'FAILED' ||
        record.status === 'EXPIRED'
      ) {
        return {
          response: {
            isCorrect: Boolean(record.isCorrect),
            correctAnswer: record.correctAnswer,
            correctAnswerIndex: record.correctAnswerIndex ?? undefined,
            explanationMg: record.explanationMg,
            explanationFr: record.explanationFr,
            clue: record.clue,
            xpAwarded: 0,
            status: record.status as ChallengeStatusValue,
            attemptsCount: record.attemptsCount,
            maxAttempts: record.maxAttempts,
            completedAt: record.completedAt
              ? record.completedAt.toISOString()
              : null,
          },
          leaderboardUpdate: null as null | {
            totalXp: number;
            level: number;
            streakDays: number;
            xpDelta: number;
          },
        };
      }

      const now = new Date();
      if (record.expiresAt < now) {
        const expired = await tx.userDailyChallenge.update({
          where: { id: record.id },
          data: { status: 'EXPIRED' },
        });
        return {
          response: {
            isCorrect: false,
            correctAnswer: expired.correctAnswer,
            correctAnswerIndex: expired.correctAnswerIndex ?? undefined,
            explanationMg: expired.explanationMg,
            explanationFr: expired.explanationFr,
            clue: expired.clue,
            xpAwarded: 0,
            status: 'EXPIRED' as const,
            attemptsCount: expired.attemptsCount,
            maxAttempts: expired.maxAttempts,
            completedAt: null,
          },
          leaderboardUpdate: null,
        };
      }

      const isCorrect = this.isAnswerMatch(
        record.challengeType,
        dto.userAnswer,
        record.correctAnswer,
        record.correctAnswerIndex,
      );

      const nextAttempts = record.attemptsCount + 1;
      let nextStatus: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS' = 'IN_PROGRESS';
      let completedAt: Date | null = null;
      let xpAwarded = 0;

      if (isCorrect) {
        nextStatus = 'COMPLETED';
        completedAt = now;
        xpAwarded = record.xpReward;
      } else if (nextAttempts >= record.maxAttempts) {
        nextStatus = 'FAILED';
        completedAt = now;
      }

      // Mise à jour atomique conditionnelle : empêche double récompense ou dépassement de maxAttempts
      const updateResult = await tx.userDailyChallenge.updateMany({
        where: {
          id: record.id,
          status: { in: ['AVAILABLE', 'IN_PROGRESS'] },
          attemptsCount: record.attemptsCount,
        },
        data: {
          attemptsCount: nextAttempts,
          userAnswer: dto.userAnswer,
          isCorrect,
          status: nextStatus,
          xpAwarded,
          completedAt,
        },
      });

      if (updateResult.count === 0) {
        const latest = await tx.userDailyChallenge.findUnique({
          where: { id: record.id },
        });
        return {
          response: {
            isCorrect: Boolean(latest?.isCorrect),
            correctAnswer:
              latest?.status === 'COMPLETED' || latest?.status === 'FAILED'
                ? latest.correctAnswer
                : '',
            correctAnswerIndex:
              latest?.status === 'COMPLETED' || latest?.status === 'FAILED'
                ? (latest.correctAnswerIndex ?? undefined)
                : undefined,
            explanationMg:
              latest?.status === 'COMPLETED' || latest?.status === 'FAILED'
                ? latest.explanationMg
                : null,
            explanationFr:
              latest?.status === 'COMPLETED' || latest?.status === 'FAILED'
                ? latest.explanationFr
                : null,
            clue: latest?.clue ?? record.clue,
            xpAwarded: 0,
            status: (latest?.status ?? record.status) as ChallengeStatusValue,
            attemptsCount: latest?.attemptsCount ?? record.attemptsCount,
            maxAttempts: latest?.maxAttempts ?? record.maxAttempts,
            completedAt: latest?.completedAt
              ? latest.completedAt.toISOString()
              : null,
          },
          leaderboardUpdate: null,
        };
      }

      let leaderboardUpdate: null | {
        totalXp: number;
        level: number;
        streakDays: number;
        xpDelta: number;
      } = null;

      if (xpAwarded > 0) {
        const currentProgress = await tx.userProgress.findUnique({
          where: { userId },
        });
        const previousLevel = currentProgress?.level ?? 0;

        const upserted = await tx.userProgress.upsert({
          where: { userId },
          update: { totalXp: { increment: xpAwarded } },
          create: {
            userId,
            totalXp: xpAwarded,
            level: calculateLevelFromXp(xpAwarded),
            coins: 0,
          },
        });

        const newTotalXp = Math.ceil(
          Number(upserted?.totalXp ?? (currentProgress?.totalXp ?? 0) + xpAwarded),
        );
        const newLevel = calculateLevelFromXp(newTotalXp);
        const levelUpCoins = calculateLevelTransitionCoins(
          previousLevel,
          newLevel,
          coinsConfig,
        );

        if (upserted && (newLevel !== upserted.level || levelUpCoins > 0)) {
          await tx.userProgress.update({
            where: { userId },
            data: {
              level: newLevel,
              ...(levelUpCoins > 0
                ? { coins: { increment: levelUpCoins } }
                : {}),
            },
          });
        }

        await tx.xpTransaction.create({
          data: {
            userId,
            amount: xpAwarded,
            source: `GAME_DAILY_CHALLENGE:${dateStr}`,
            description: `Fanamby anio (${dateStr}) relevé avec succès (+${xpAwarded} XP)`,
          },
        });

        leaderboardUpdate = {
          totalXp: newTotalXp,
          level: newLevel,
          streakDays: upserted?.streakDays ?? currentProgress?.streakDays ?? 0,
          xpDelta: xpAwarded,
        };
      }

      const revealAnswer = nextStatus === 'COMPLETED' || nextStatus === 'FAILED';

      return {
        response: {
          isCorrect,
          correctAnswer: revealAnswer ? record.correctAnswer : '',
          correctAnswerIndex: revealAnswer
            ? (record.correctAnswerIndex ?? undefined)
            : undefined,
          explanationMg: revealAnswer ? record.explanationMg : null,
          explanationFr: revealAnswer ? record.explanationFr : null,
          clue: record.clue,
          xpAwarded,
          status: nextStatus,
          attemptsCount: nextAttempts,
          maxAttempts: record.maxAttempts,
          completedAt: completedAt ? completedAt.toISOString() : null,
        },
        leaderboardUpdate,
      };
    });

    if (txResult.leaderboardUpdate) {
      await this.publishLeaderboardUpdate(
        userId,
        txResult.leaderboardUpdate.totalXp,
        txResult.leaderboardUpdate.level,
        txResult.leaderboardUpdate.xpDelta,
        txResult.leaderboardUpdate.streakDays,
      );

      if (this.playerChallengeService) {
        await this.playerChallengeService.recordVerifiedProgress(userId, {
          actionType: 'any_game_played',
          eventId: `daily_challenge:${dateStr}`,
          timezone: timeZone,
        });
      }
    }

    return txResult.response;
  }

  private async submitGuestAnswer(
    dto: SubmitDailyAnswerDto,
    dateStr: string,
  ): Promise<DailyChallengeAnswerResultDto> {
    const cacheKeySecret = `daily_challenge:secret:${dateStr}:${dto.questionId}`;
    let secretMeta = await this.redis.get<DailySecretMeta>(cacheKeySecret);

    // Fallback direct sans dépendre de Redis (ex: Redis absent, clé expirée ou évincée)
    if (!secretMeta) {
      const candidate = await this.buildGuestCandidate(dateStr).catch(
        () => null,
      );
      if (candidate) {
        await Promise.all([
          this.redis.set(
            `daily_challenge:public:${dateStr}`,
            candidate.publicDto,
            172800,
          ),
          this.redis.set(
            `daily_challenge:secret:${dateStr}:${candidate.publicDto.id}`,
            candidate.secretMeta,
            172800,
          ),
        ]);
        if (candidate.publicDto.id === dto.questionId) {
          secretMeta = candidate.secretMeta;
        }
      }
    }

    // Fallback ultime : si le client répond à un défi publié juste après minuit ou décalage de fuseau
    if (!secretMeta) {
      secretMeta = await this.resolvePublishedSecretMetaById(dto.questionId);
    }

    if (!secretMeta) {
      throw new NotFoundException('Défi du jour expiré ou introuvable.');
    }

    const isCorrect = this.isAnswerMatch(
      secretMeta.type,
      dto.userAnswer,
      secretMeta.correctAnswerText,
      secretMeta.correctAnswerIndex,
    );

    return {
      isCorrect,
      correctAnswer: secretMeta.correctAnswerText,
      correctAnswerIndex: secretMeta.correctAnswerIndex,
      explanationMg: secretMeta.explanationMg,
      explanationFr: secretMeta.explanationFr,
      clue: secretMeta.clue,
      xpAwarded: 0,
    };
  }

  /**
   * Retourne l'historique chronologique paginé des Défis du jour d'un utilisateur.
   */
  async getHistory(
    userId: string | undefined,
    page = 1,
    limit = 20,
    timezone?: string,
  ): Promise<DailyChallengeHistoryResponseDto> {
    if (!userId) {
      return { items: [], total: 0, page, limit, hasMore: false };
    }

    normalizeTimezone(timezone);
    await this.expireOutdatedDailyChallenges(userId);

    const skip = (page - 1) * limit;
    const [rows, total] = await Promise.all([
      this.prisma.userDailyChallenge.findMany({
        where: { userId },
        orderBy: [{ dateKey: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.userDailyChallenge.count({ where: { userId } }),
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        dateKey: r.dateKey,
        type: r.challengeType as DailyChallengeType,
        questionId: r.questionId,
        titleFr: r.titleFr,
        titleMg: r.titleMg,
        promptFr: r.promptFr,
        promptMg: r.promptMg,
        status: r.status as ChallengeStatusValue,
        attemptsCount: r.attemptsCount,
        maxAttempts: r.maxAttempts,
        userAnswer: r.userAnswer,
        isCorrect: r.isCorrect,
        xpReward: r.xpReward,
        xpAwarded: r.xpAwarded,
        createdAt: r.createdAt.toISOString(),
        expiresAt: r.expiresAt.toISOString(),
        completedAt: r.completedAt ? r.completedAt.toISOString() : null,
      })),
      total,
      page,
      limit,
      hasMore: skip + rows.length < total,
    };
  }
}
