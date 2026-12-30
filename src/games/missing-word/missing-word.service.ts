import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CompleteMissingWordLevelDto,
  CreateMissingWordLevelDto,
  CreateMissingWordQuestionDto,
  UpdateMissingWordLevelDto,
  UpdateMissingWordQuestionDto,
} from './dto/missing-word.dto.js';
import { INITIAL_MISSING_WORD_LEVELS } from './seeds/missing-word.seed.js';
import { ProgressionService } from '../../progression/progression.service.js';
import {
  MAX_STAGE_GAME_XP,
  MAX_TIMELINE_COMPLETIONS_PER_HOUR,
  MAX_VIRGIN_GAME_UNLOCK_INDEX,
} from '../../progression/progression.constants.js';
import { PlayerChallengeService } from '../player-challenge/player-challenge.service.js';

@Injectable()
export class MissingWordService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly progressionService?: ProgressionService,
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
  ) {}

  // ──────────────────────────────────────────────────────────────────────────
  // API PUBLIQUE (APPLICATION MOBILE)
  // ──────────────────────────────────────────────────────────────────────────

  async getPublicLevels() {
    return this.prisma.missingWordLevel.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { levelNumber: 'asc' },
      select: {
        id: true,
        levelNumber: true,
        titleMg: true,
        titleFr: true,
        description: true,
        difficulty: true,
        passThreshold: true,
        totalQuestions: true,
        _count: {
          select: {
            questions: {
              where: { status: 'PUBLISHED' },
            },
          },
        },
      },
    });
  }

  async getLevelQuestions(levelNumber: number) {
    const level = await this.prisma.missingWordLevel.findUnique({
      where: { levelNumber },
      include: {
        questions: {
          where: { status: 'PUBLISHED' },
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!level) {
      throw new NotFoundException(`Niveau ${levelNumber} introuvable`);
    }

    return {
      level: {
        id: level.id,
        levelNumber: level.levelNumber,
        titleMg: level.titleMg,
        titleFr: level.titleFr,
        difficulty: level.difficulty,
        passThreshold: level.passThreshold,
        totalQuestions: level.totalQuestions,
      },
      questions: level.questions.map((q) => ({
        id: q.id,
        orderIndex: q.orderIndex,
        template: q.template,
        correctWord: q.correctWord,
        choices: q.choices,
        french: q.french,
        explanation: q.explanation,
        hint: q.hint,
      })),
    };
  }

  // ──────────────────────────────────────────────────────────────────────────
  // API ADMIN (DASHBOARD NEXT.JS)
  // ──────────────────────────────────────────────────────────────────────────

  async getAllLevelsAdmin() {
    return this.prisma.missingWordLevel.findMany({
      orderBy: { levelNumber: 'asc' },
      include: {
        _count: {
          select: { questions: true },
        },
      },
    });
  }

  async getLevelAdmin(id: string) {
    const level = await this.prisma.missingWordLevel.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!level) {
      throw new NotFoundException('Niveau introuvable');
    }

    return level;
  }

  async createLevel(dto: CreateMissingWordLevelDto) {
    const existing = await this.prisma.missingWordLevel.findUnique({
      where: { levelNumber: dto.levelNumber },
    });

    if (existing) {
      throw new BadRequestException(
        `Le niveau numéro ${dto.levelNumber} existe déjà.`,
      );
    }

    return this.prisma.missingWordLevel.create({
      data: {
        levelNumber: dto.levelNumber,
        titleMg: dto.titleMg.trim(),
        titleFr: dto.titleFr?.trim() || null,
        description: dto.description?.trim() || null,
        difficulty: dto.difficulty || 'EASY',
        passThreshold: dto.passThreshold || 5,
        totalQuestions: dto.totalQuestions || 10,
        status: dto.status || 'PUBLISHED',
      },
    });
  }

  async updateLevel(id: string, dto: UpdateMissingWordLevelDto) {
    await this.getLevelAdmin(id);

    return this.prisma.missingWordLevel.update({
      where: { id },
      data: {
        ...(dto.titleMg && { titleMg: dto.titleMg.trim() }),
        ...(dto.titleFr !== undefined && {
          titleFr: dto.titleFr?.trim() || null,
        }),
        ...(dto.description !== undefined && {
          description: dto.description?.trim() || null,
        }),
        ...(dto.difficulty && { difficulty: dto.difficulty }),
        ...(dto.passThreshold !== undefined && {
          passThreshold: dto.passThreshold,
        }),
        ...(dto.totalQuestions !== undefined && {
          totalQuestions: dto.totalQuestions,
        }),
        ...(dto.status && { status: dto.status }),
      },
    });
  }

  async deleteLevel(id: string) {
    await this.getLevelAdmin(id);

    await this.prisma.missingWordLevel.delete({
      where: { id },
    });

    return { message: 'Niveau supprimé avec succès' };
  }

  async getStatsAdmin() {
    const [totalLevels, totalQuestions, publishedQuestions] = await Promise.all(
      [
        this.prisma.missingWordLevel.count(),
        this.prisma.missingWordQuestion.count(),
        this.prisma.missingWordQuestion.count({
          where: { status: 'PUBLISHED' },
        }),
      ],
    );

    return {
      totalLevels,
      totalQuestions,
      publishedQuestions,
    };
  }

  // ── GESTION DES QUESTIONS ──

  async createQuestion(dto: CreateMissingWordQuestionDto) {
    const level = await this.prisma.missingWordLevel.findUnique({
      where: { id: dto.levelId },
      include: { _count: { select: { questions: true } } },
    });
    if (!level) throw new NotFoundException('Niveau introuvable');

    if (dto.correctWord.trim().length < 3) {
      throw new BadRequestException(
        'Le mot manquant doit contenir au moins 3 caractères.',
      );
    }

    const orderIndex = dto.orderIndex || level._count.questions + 1;

    return this.prisma.missingWordQuestion.create({
      data: {
        levelId: dto.levelId,
        orderIndex,
        template: dto.template,
        correctWord: dto.correctWord.trim(),
        choices: dto.choices.map((c) => c.trim()),
        french: dto.french.trim(),
        explanation: dto.explanation?.trim() || null,
        hint: dto.hint?.trim() || null,
        status: dto.status || 'PUBLISHED',
      },
    });
  }

  async updateQuestion(id: string, dto: UpdateMissingWordQuestionDto) {
    const existing = await this.prisma.missingWordQuestion.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Question introuvable');

    if (dto.correctWord && dto.correctWord.trim().length < 3) {
      throw new BadRequestException(
        'Le mot manquant doit contenir au moins 3 caractères.',
      );
    }

    return this.prisma.missingWordQuestion.update({
      where: { id },
      data: {
        ...(dto.orderIndex !== undefined && { orderIndex: dto.orderIndex }),
        ...(dto.template && { template: dto.template }),
        ...(dto.correctWord && { correctWord: dto.correctWord.trim() }),
        ...(dto.choices && { choices: dto.choices.map((c) => c.trim()) }),
        ...(dto.french && { french: dto.french.trim() }),
        ...(dto.explanation !== undefined && {
          explanation: dto.explanation?.trim() || null,
        }),
        ...(dto.hint !== undefined && { hint: dto.hint?.trim() || null }),
        ...(dto.status && { status: dto.status }),
      },
    });
  }

  async deleteQuestion(id: string) {
    const question = await this.prisma.missingWordQuestion.findUnique({
      where: { id },
    });
    if (!question) throw new NotFoundException('Question introuvable');

    await this.prisma.missingWordQuestion.delete({ where: { id } });

    // Réordonner les questions restantes
    const remaining = await this.prisma.missingWordQuestion.findMany({
      where: { levelId: question.levelId },
      orderBy: { orderIndex: 'asc' },
    });

    const updates = remaining.map((q, idx) =>
      this.prisma.missingWordQuestion.update({
        where: { id: q.id },
        data: { orderIndex: idx + 1 },
      }),
    );
    await this.prisma.$transaction(updates);

    return { message: 'Question supprimée avec succès' };
  }

  async moveQuestion(id: string, direction: 'up' | 'down') {
    const current = await this.prisma.missingWordQuestion.findUnique({
      where: { id },
    });
    if (!current) throw new NotFoundException('Question introuvable');

    const targetOrder =
      direction === 'up' ? current.orderIndex - 1 : current.orderIndex + 1;
    if (targetOrder < 1) return { message: 'Déjà en première position' };

    const sibling = await this.prisma.missingWordQuestion.findFirst({
      where: { levelId: current.levelId, orderIndex: targetOrder },
    });

    if (!sibling) return { message: 'Déplacement impossible' };

    await this.prisma.$transaction([
      this.prisma.missingWordQuestion.update({
        where: { id: current.id },
        data: { orderIndex: targetOrder },
      }),
      this.prisma.missingWordQuestion.update({
        where: { id: sibling.id },
        data: { orderIndex: current.orderIndex },
      }),
    ]);

    return { message: 'Ordre mis à jour' };
  }

  async reorderQuestions(levelId: string, questionIds: string[]) {
    const level = await this.prisma.missingWordLevel.findUnique({
      where: { id: levelId },
      select: { id: true },
    });
    if (!level) {
      throw new NotFoundException('Niveau introuvable');
    }

    const transactions = questionIds.map((id, index) =>
      this.prisma.missingWordQuestion.updateMany({
        where: { id, levelId },
        data: { orderIndex: index + 1 },
      }),
    );

    await this.prisma.$transaction(transactions);
    return { message: 'Questions réordonnées avec succès' };
  }

  /**
   * Initialisation automatique des niveaux initiaux depuis INITIAL_MISSING_WORD_LEVELS.
   */
  async seedInitialLevels() {
    const count = await this.prisma.missingWordLevel.count();
    if (count > 0) return { message: 'Les niveaux existent déjà' };

    let totalCreated = 0;

    for (const lvl of INITIAL_MISSING_WORD_LEVELS) {
      const createdLevel = await this.prisma.missingWordLevel.create({
        data: {
          levelNumber: lvl.levelNumber,
          titleMg: lvl.titleMg,
          titleFr: lvl.titleFr,
          description: lvl.description,
          difficulty: lvl.difficulty,
          passThreshold: 5,
          totalQuestions: lvl.questions.length,
          status: 'PUBLISHED',
        },
      });

      for (let i = 0; i < lvl.questions.length; i++) {
        const q = lvl.questions[i];
        await this.prisma.missingWordQuestion.create({
          data: {
            levelId: createdLevel.id,
            orderIndex: i + 1,
            template: q.template,
            correctWord: q.correctWord,
            choices: q.choices,
            french: q.french,
            explanation: q.explanation,
            hint: q.hint,
            status: 'PUBLISHED',
          },
        });
        totalCreated += 1;
      }
    }

    return {
      message: `${totalCreated} questions réparties sur ${INITIAL_MISSING_WORD_LEVELS.length} niveaux créées avec succès`,
    };
  }

  /**
   * Valide et crédite la fin d'un niveau de Fenoy ny banga côté serveur.
   * Vérifie les mots attendus en base lorsqu'ils proviennent du catalogue officiel,
   * applique une déduplication stricte par thème+niveau et une limite horaire.
   */
  async completeLevel(userId: string, dto: CompleteMissingWordLevelDto) {
    if (dto.correctCount > dto.totalQuestions) {
      throw new BadRequestException(
        'Le nombre de bonnes réponses ne peut pas dépasser le total des questions.',
      );
    }

    let verifiedCorrect = dto.correctCount;
    if (dto.answers && dto.answers.length > 0) {
      const questionIds = dto.answers.map((a) => a.questionId);
      const dbQuestions = await this.prisma.missingWordQuestion.findMany({
        where: { id: { in: questionIds }, status: 'PUBLISHED' },
        select: { id: true, correctWord: true },
      });

      if (dbQuestions.length > 0) {
        const wordMap = new Map(
          dbQuestions.map((q) => [q.id, q.correctWord.trim().toLowerCase()]),
        );
        let checkedMatches = 0;
        let dbMatchedCount = 0;
        for (const ans of dto.answers) {
          const expected = wordMap.get(ans.questionId);
          if (expected !== undefined) {
            dbMatchedCount++;
            if (ans.selectedWord.trim().toLowerCase() === expected) {
              checkedMatches++;
            }
          }
        }
        if (dbMatchedCount === dto.answers.length) {
          verifiedCorrect = checkedMatches;
        }
      }
    }

    const totalQuestions = Math.max(1, dto.totalQuestions);
    const accuracy = Math.min(1, Math.max(0, verifiedCorrect / totalQuestions));
    const isActuallyPassed = dto.passed && accuracy >= 0.5;
    const source = `GAME_MISSING_WORD:${dto.themeId}:${dto.levelNumber}`;

    const since1h = new Date(Date.now() - 60 * 60 * 1000);
    const recentCompletions = await this.prisma.xpTransaction.count({
      where: {
        userId,
        source: { startsWith: 'GAME_MISSING_WORD:' },
        createdAt: { gte: since1h },
      },
    });

    const computedXp = isActuallyPassed
      ? Math.min(
          MAX_STAGE_GAME_XP,
          Math.max(10, verifiedCorrect * 12 + (accuracy >= 0.8 ? 15 : 0)),
        )
      : Math.min(20, verifiedCorrect * 2);

    let xpAwarded = 0;
    let totalXp = 0;
    let level = 0;
    let coins = 0;

    if (
      this.progressionService &&
      recentCompletions < MAX_TIMELINE_COMPLETIONS_PER_HOUR &&
      computedXp > 0
    ) {
      const res = await this.progressionService.awardVerifiedXp({
        userId,
        amount: computedXp,
        source,
        description: `Fenoy ny banga (${dto.themeId} - Nv ${dto.levelNumber})`,
        deduplicate: true,
        leaderboardSource: 'GAME_MISSING_WORD',
      });
      xpAwarded = res.xpAwarded;
      totalXp = res.totalXp;
      level = res.level;
      coins = res.coins;
    }

    const existingGame = await this.prisma.gameProgression.findUnique({
      where: { userId_gameType: { userId, gameType: 'missing_word' } },
    });
    const nextUnlocked = Math.min(
      MAX_VIRGIN_GAME_UNLOCK_INDEX,
      Math.max(
        existingGame?.unlockedLevelIndex ?? 0,
        isActuallyPassed ? dto.levelNumber : 0,
        dto.unlockedLevelIndex ?? 0,
      ),
    );
    await this.prisma.gameProgression.upsert({
      where: { userId_gameType: { userId, gameType: 'missing_word' } },
      update: {
        unlockedLevelIndex: { set: nextUnlocked },
        ...(dto.levelStars ? { levelStars: dto.levelStars } : {}),
      },
      create: {
        userId,
        gameType: 'missing_word',
        unlockedLevelIndex: nextUnlocked,
        levelStars: dto.levelStars || {},
      },
    });

    if (this.playerChallengeService) {
      await this.playerChallengeService.recordVerifiedProgress(userId, {
        actionType: 'any_game_played',
        eventId: `missing_word:${dto.themeId}:${dto.levelNumber}`,
        timezone: dto.timezone,
        metadata: { accuracy },
      });
    }

    return {
      success: true,
      verifiedCorrect,
      xpAwarded,
      totalXp,
      level,
      coins,
    };
  }
}
