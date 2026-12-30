import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnauthorizedException,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { NotificationsService } from '../../notifications/notifications.service.js';
import { NotificationCatalogService } from '../../notifications/notification-catalog.service.js';
import { UserQuizService } from '../../user-quiz/user-quiz.service.js';
import { PresenceService } from '../../presence/presence.service.js';
import { PlayerChallengeService } from '../player-challenge/player-challenge.service.js';
import {
  CreateMultiplayerGameDto,
  MultiplayerGameTypeEnum,
  JoinMultiplayerGameDto,
  StartMultiplayerGameDto,
  SubmitMultiplayerAnswerDto,
} from './dto/multiplayer.dto.js';
import {
  REALTIME_CHANNELS,
  SOCKET_EVENTS,
} from '../../realtime/realtime.constants.js';
import {
  MULTIPLAYER_CONFIG,
  calculateLobbyExpiresAt,
} from './multiplayer.constants.js';
import {
  selectBalancedMixQuestions,
  shuffleArrayWithRng,
} from '../common/mix-kanto-selector.util.js';

/**
 * Mélange pseudo-aléatoire déterministe (Fisher-Yates basé sur une graine textuelle).
 * Garantit que tous les participants d'un même salon (duel/multijoueur) voient exactement
 * les mêmes propositions dans le même ordre, tout en supprimant tout biais de distribution (ex: réponse A).
 */
export function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  if (!items || items.length <= 1) return items;
  const result = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = result.length - 1; i > 0; i--) {
    seed = (seed * 9301 + 49297) % 233280;
    const rnd = seed / 233280;
    const j = Math.floor(rnd * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface PublicMultiplayerQuestion {
  id: string;
  orderIndex: number;
  questionText: string;
  questionTextFr?: string;
  gameType: MultiplayerGameTypeEnum;
  choices: string[];
  imageUrl?: string | null;
  timeLimitSec?: number;
  points?: number;
}

export interface MultiplayerPlayerPublic {
  userId: string;
  name: string;
  avatar: string | null;
  score: number;
  streak: number;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  answersCount: number;
  rank: number | null;
  previousRank: number | null;
  hasAnsweredCurrent: boolean;
  earnedXp: number;
}

function parseBooleanUserAnswer(
  answer: string | boolean | undefined | null,
): boolean | null {
  if (typeof answer === 'boolean') return answer;
  const norm = String(answer || '')
    .trim()
    .toLowerCase();
  if (norm === 'true' || norm === 'vrai' || norm === 'marina' || norm === '1') {
    return true;
  }
  if (norm === 'false' || norm === 'faux' || norm === 'diso' || norm === '0') {
    return false;
  }
  return null;
}

@Injectable()
export class MultiplayerService {
  private readonly logger = new Logger(MultiplayerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,
    @Inject(forwardRef(() => UserQuizService))
    private readonly userQuizService: UserQuizService,
    private readonly presenceService: PresenceService,
    @Optional()
    private readonly notificationCatalogService?: NotificationCatalogService,
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
  ) {}

  /**
   * Génère un code de salon de 6 caractères non ambigus (chiffres et lettres majuscules).
   */
  private generateRoomCode(): string {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Enregistre ou bascule le mode Animateur (Spectateur) pour l'hôte d'un salon.
   */
  async setHostSpectator(code: string, isSpectator: boolean): Promise<boolean> {
    const cleanCode = code.trim().toUpperCase();
    await this.redisService.set(
      `duel:spectator:${cleanCode}`,
      isSpectator ? '1' : '0',
      7200,
    );
    this.logger.log(
      `🎭 [MultiplayerService] Hôte du salon ${cleanCode} spectateur = ${isSpectator}`,
    );
    return isSpectator;
  }

  /**
   * Vérifie si l'hôte du salon est en mode Animateur (Spectateur non participant).
   */
  async isHostSpectator(code: string): Promise<boolean> {
    const cleanCode = code.trim().toUpperCase();
    const val = await this.redisService.get<string>(
      `duel:spectator:${cleanCode}`,
    );
    return val === '1';
  }

  /**
   * Vérifie si un utilisateur est l'auteur du deck personnalisé joué dans ce salon.
   */
  async isDeckAuthor(code: string, userId: string): Promise<boolean> {
    if (!code || !userId) return false;
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      select: {
        customQuizSet: {
          select: { authorId: true },
        },
      },
    });
    return session?.customQuizSet?.authorId === userId;
  }

  /**
   * Récupère une question soit depuis le snapshot Redis figé au lancement, soit en base de données.
   * Immunise la session multijoueur contre les modifications ou suppressions concurrentes de deck.
   */
  private async getQuestionFromSnapshotOrDb(
    code: string,
    customQuizSetId: string | null | undefined,
    qId: string,
  ) {
    if (customQuizSetId) {
      const cleanCode = code.trim().toUpperCase();
      try {
        const cached = await this.redisService.get<any[]>(
          `duel:snapshot_questions:${cleanCode}`,
        );
        if (Array.isArray(cached)) {
          const found = cached.find((q) => q.id === qId);
          if (found) return found;
        }
      } catch {
        // Fallback transparent sur la base de données
      }
      return this.prisma.userQuestion.findUnique({ where: { id: qId } });
    }
    return null;
  }

  /**
   * Détails de régie de la question courante pour l'hôte animateur (bonne réponse et explications).
   */
  async getHostQuestionDetails(code: string, questionIndex: number) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
    });
    if (!session || questionIndex >= session.questionIds.length) {
      return null;
    }
    const qId = session.questionIds[questionIndex];
    let correctAnswer = '';
    let explanationMg: string | null = null;
    let explanationFr: string | null = null;

    if (session.customQuizSetId) {
      const q = await this.getQuestionFromSnapshotOrDb(
        cleanCode,
        session.customQuizSetId,
        qId,
      );
      if (q) {
        if (q.gameType === 'TRUE_FALSE') {
          correctAnswer = q.isTrue ? 'true' : 'false';
        } else if (q.gameType === 'QUIZ' && q.answerIndex != null) {
          correctAnswer = q.choices[q.answerIndex] ?? '';
        }
        explanationMg = q.explanationMg;
        explanationFr = q.explanationFr;
      }
    } else if (session.gameType === 'TRUE_FALSE') {
      const q = await this.prisma.trueFalseQuestion.findUnique({
        where: { id: qId },
      });
      if (q) {
        correctAnswer = q.isTrue ? 'true' : 'false';
        explanationMg = q.explanationMg;
        explanationFr = q.explanationFr;
      }
    } else if (session.gameType === 'QUIZ') {
      const q = await this.prisma.civicQuizQuestion.findUnique({
        where: { id: qId },
      });
      if (q) {
        correctAnswer = q.choices[q.answerIndex] ?? '';
        explanationMg = q.explanation;
        explanationFr = q.explanation;
      }
    } else {
      const q = await this.prisma.missingWordQuestion.findUnique({
        where: { id: qId },
      });
      if (q) {
        correctAnswer = q.correctWord;
        explanationMg = q.explanation;
        explanationFr = q.french;
      }
    }

    return {
      correctAnswer,
      explanationMg,
      explanationFr,
    };
  }

  /**
   * Sélectionne des identifiants de questions pour un salon selon le mode et le thème.
   * Si le filtre par thème renvoie moins de questions que requis, complète avec les questions publiées disponibles.
   */
  private async pickQuestions(
    gameType: MultiplayerGameTypeEnum | string,
    theme: string = 'ALL',
    totalQuestions: number = MULTIPLAYER_CONFIG.DEFAULT_QUESTIONS_COUNT,
    customQuizSetId?: string,
  ): Promise<string[]> {
    if (customQuizSetId) {
      let questions = await this.prisma.userQuestion.findMany({
        where: { quizSetId: customQuizSetId, gameType: String(gameType) },
        select: { id: true },
      });
      if (questions.length < 5) {
        questions = await this.prisma.userQuestion.findMany({
          where: { quizSetId: customQuizSetId },
          select: { id: true },
        });
      }
      if (questions.length < 5) {
        throw new BadRequestException(
          'Un deck doit comporter au moins 5 questions pour être joué dans ce mode.',
        );
      }
      const shuffled = [...questions].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, totalQuestions).map((q) => q.id);
    }

    const cleanTheme = (theme || 'ALL').toUpperCase();
    const normalizedGameType = String(gameType);
    let selectedIds: string[] = [];

    if (normalizedGameType === 'TRUE_FALSE') {
      const validTfThemes = ['GEN', 'CULT', 'GEO', 'HIST', 'LITT', 'PROV'];

      if (cleanTheme === 'ALL' || !validTfThemes.includes(cleanTheme)) {
        const allTf = await this.prisma.trueFalseQuestion.findMany({
          where: { status: 'PUBLISHED' },
          select: { id: true, theme: true, difficulty: true },
        });
        const balanced =
          Array.isArray(allTf) && allTf.length > 0
            ? selectBalancedMixQuestions({
                eligibleQuestions: allTf.map((q) => ({
                  id: q.id,
                  theme: q.theme ?? 'GEN',
                  difficulty: q.difficulty,
                })),
                questionCount: Math.min(totalQuestions, allTf.length),
              })
            : null;
        selectedIds = balanced
          ? balanced.selected.map((q) => q.id)
          : shuffleArrayWithRng(allTf || [])
              .slice(0, totalQuestions)
              .map((q) => q.id);
      } else {
        const available = await this.prisma.trueFalseQuestion.findMany({
          where: { status: 'PUBLISHED', theme: cleanTheme as any },
          select: { id: true, theme: true },
        });

        // Si pas assez de questions dans ce thème, compléter de façon équilibrée sur d'autres thèmes
        if (available.length < totalQuestions) {
          const remainingNeeded = totalQuestions - available.length;
          const existingIds = available.map((q) => q.id);
          const additional = await this.prisma.trueFalseQuestion.findMany({
            where: {
              status: 'PUBLISHED',
              id: { notIn: existingIds },
            },
            select: { id: true, theme: true },
          });
          const balancedAdditional =
            Array.isArray(additional) && additional.length > 0
              ? selectBalancedMixQuestions({
                  eligibleQuestions: additional.map((q) => ({
                    id: q.id,
                    theme: q.theme ?? 'GEN',
                  })),
                  questionCount: Math.min(remainingNeeded, additional.length),
                })
              : null;
          const pickedAdditionalIds = balancedAdditional
            ? balancedAdditional.selected.map((q) => q.id)
            : shuffleArrayWithRng(additional || [])
                .slice(0, remainingNeeded)
                .map((q) => q.id);
          const mergedIds = [...existingIds, ...pickedAdditionalIds];
          selectedIds = shuffleArrayWithRng(mergedIds).slice(0, totalQuestions);
        } else {
          selectedIds = shuffleArrayWithRng(available)
            .slice(0, totalQuestions)
            .map((q) => q.id);
        }
      }
    } else if (normalizedGameType === 'QUIZ') {
      // Mapping des clés de thèmes vers les catégories possibles en base
      const QUIZ_THEME_CATEGORIES: Record<string, string[]> = {
        GEO: ['geographie_regions', 'GEO'],
        GEOGRAPHIE_REGIONS: ['geographie_regions', 'GEO'],
        HIST: ['histoire_royaumes', 'symboles_histoire', 'HIST'],
        HISTOIRE_ROYAUMES: ['histoire_royaumes', 'symboles_histoire', 'HIST'],
        CULT: ['coutumes_fady', 'CULT'],
        COUTUMES_FADY: ['coutumes_fady', 'CULT'],
        LITT: ['arts_musique_saveurs', 'LITT'],
        ARTS_MUSIQUE_SAVEURS: ['arts_musique_saveurs', 'LITT'],
        PROV: ['enigmes_sagesse', 'PROV'],
        ENIGMES_SAGESSE: ['enigmes_sagesse', 'PROV'],
        GEN: [
          'citoyennete_fihavanana',
          'droits_devoirs_vote',
          'droits-et-vote',
          'civic-institution',
          'GEN',
        ],
        CITOYENNETE_FIHAVANANA: [
          'citoyennete_fihavanana',
          'droits_devoirs_vote',
          'droits-et-vote',
          'civic-institution',
          'GEN',
        ],
      };

      const categories = QUIZ_THEME_CATEGORIES[cleanTheme] || null;

      if (cleanTheme === 'ALL' || !categories || categories.length === 0) {
        const allQuiz = await this.prisma.civicQuizQuestion.findMany({
          where: { status: 'PUBLISHED' },
          select: { id: true, category: true, difficulty: true },
        });
        const balanced =
          Array.isArray(allQuiz) && allQuiz.length > 0
            ? selectBalancedMixQuestions({
                eligibleQuestions: allQuiz.map((q) => ({
                  id: q.id,
                  theme: q.category ?? 'GENERAL',
                  difficulty: q.difficulty,
                })),
                questionCount: Math.min(totalQuestions, allQuiz.length),
              })
            : null;
        selectedIds = balanced
          ? balanced.selected.map((q) => q.id)
          : shuffleArrayWithRng(allQuiz || [])
              .slice(0, totalQuestions)
              .map((q) => q.id);
      } else {
        const available = await this.prisma.civicQuizQuestion.findMany({
          where: {
            status: 'PUBLISHED',
            category: { in: categories },
          },
          select: { id: true, category: true },
        });

        // Si pas assez de questions dans ce thème, compléter équitablement depuis les autres thèmes
        if (available.length < totalQuestions) {
          const remainingNeeded = totalQuestions - available.length;
          const existingIds = available.map((q) => q.id);
          const additional = await this.prisma.civicQuizQuestion.findMany({
            where: {
              status: 'PUBLISHED',
              id: { notIn: existingIds },
            },
            select: { id: true, category: true },
          });
          const balancedAdditional =
            Array.isArray(additional) && additional.length > 0
              ? selectBalancedMixQuestions({
                  eligibleQuestions: additional.map((q) => ({
                    id: q.id,
                    theme: q.category ?? 'GENERAL',
                  })),
                  questionCount: Math.min(remainingNeeded, additional.length),
                })
              : null;
          const pickedAdditionalIds = balancedAdditional
            ? balancedAdditional.selected.map((q) => q.id)
            : shuffleArrayWithRng(additional || [])
                .slice(0, remainingNeeded)
                .map((q) => q.id);
          const mergedIds = [...existingIds, ...pickedAdditionalIds];
          selectedIds = shuffleArrayWithRng(mergedIds).slice(0, totalQuestions);
        } else {
          selectedIds = shuffleArrayWithRng(available)
            .slice(0, totalQuestions)
            .map((q) => q.id);
        }
      }
    } else {
      const available = await this.prisma.missingWordQuestion.findMany({
        where: { status: 'PUBLISHED' },
        select: { id: true },
      });
      const shuffled = [...available].sort(() => Math.random() - 0.5);
      selectedIds = shuffled.slice(0, totalQuestions).map((q) => q.id);
    }

    if (selectedIds.length === 0) {
      throw new BadRequestException(
        'Aucune question disponible pour ce mode de jeu.',
      );
    }

    return selectedIds;
  }

  /**
   * Crée un nouveau salon multijoueur (Max 10 joueurs).
   */
  async createGame(userId: string, dto: CreateMultiplayerGameDto) {
    if (!userId || userId.startsWith('guest_')) {
      throw new UnauthorizedException(
        'Seuls les utilisateurs connectés peuvent créer un salon multijoueur.',
      );
    }

    const gameType = dto.gameType || MultiplayerGameTypeEnum.TRUE_FALSE;
    const totalQuestions =
      dto.totalQuestions && dto.totalQuestions >= 10
        ? Math.min(dto.totalQuestions, 15)
        : MULTIPLAYER_CONFIG.DEFAULT_QUESTIONS_COUNT;
    const timePerQuestion = dto.timePerQuestion || 15;

    // Récupérer le profil utilisateur connecté
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, image: true },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Utilisateur introuvable. Veuillez vous connecter pour jouer en multijoueur.',
      );
    }

    // Garde-fou Anti-Spam (Fail-Fast) : Limiter la création excessive de salons par utilisateur
    const createRateLimitKey = `duel:create_rate:${userId}`;
    const userCreationsCount =
      (await this.redisService.get<number>(createRateLimitKey)) || 0;
    if (userCreationsCount >= MULTIPLAYER_CONFIG.MAX_ROOMS_PER_USER_PER_HOUR) {
      throw new BadRequestException(
        'Limite de création de salons atteinte. Veuillez patienter avant de créer un nouveau salon.',
      );
    }
    await this.redisService.set(
      createRateLimitKey,
      userCreationsCount + 1,
      MULTIPLAYER_CONFIG.ROOM_CREATION_WINDOW_SECONDS,
    );

    const playerName = dto.userName || user.name || 'Mpilalao 1';
    const playerAvatar = dto.userAvatar || user.image || null;

    // Validation et sécurisation spécifique au Mode Duel 1v1 (Fail-Fast)
    const is1v1Duel = Boolean(dto.opponentId);
    let opponentUser: {
      id: string;
      name: string | null;
      image: string | null;
    } | null = null;

    if (is1v1Duel) {
      if (dto.opponentId === userId) {
        throw new BadRequestException(
          'Vous ne pouvez pas vous défier vous-même.',
        );
      }

      opponentUser = await this.prisma.user.findUnique({
        where: { id: dto.opponentId },
        select: { id: true, name: true, image: true },
      });

      if (!opponentUser) {
        throw new NotFoundException('Le joueur défié est introuvable.');
      }

      // Vérification atomique de disponibilité & présence du joueur défié
      const availability = await this.presenceService.getUserDuelAvailability(
        userId,
        dto.opponentId!,
      );

      if (!availability.isAvailableForDuel) {
        throw new BadRequestException(availability.messageFr);
      }
    }

    // Vérifier si un deck personnalisé UGC est sélectionné
    let customQuizTitle: string | null = null;
    let isDeckAuthorUser = false;
    if (dto.customQuizSetId) {
      const quizSet = await this.prisma.userQuizSet.findUnique({
        where: { id: dto.customQuizSetId },
        select: {
          id: true,
          authorId: true,
          title: true,
          visibility: true,
          isPublic: true,
          _count: { select: { questions: true } },
        },
      });
      if (!quizSet) {
        throw new NotFoundException('Deck introuvable.');
      }

      // Contrôle de sécurité : deck privé accessible uniquement à son créateur
      if (
        quizSet.visibility !== 'PUBLIC' &&
        !quizSet.isPublic &&
        quizSet.authorId !== userId
      ) {
        throw new ForbiddenException(
          'Vous n’avez pas l’autorisation d’utiliser ce deck privé.',
        );
      }

      const questionsCount = quizSet._count?.questions ?? 0;
      if (questionsCount < 5) {
        throw new BadRequestException(
          'Un deck doit comporter au moins 5 questions pour lancer une partie.',
        );
      }
      customQuizTitle = quizSet.title;
      isDeckAuthorUser = quizSet.authorId === userId;
    }

    // Si deck personnalisé : le thème est fixé au titre du deck, et aucune délégation de thème possible
    const theme = dto.customQuizSetId
      ? customQuizTitle || 'DECK MANOKANA'
      : dto.theme || 'ALL';

    const themeChooserId = dto.customQuizSetId
      ? undefined
      : dto.themeChooserId ||
        (dto.opponentId && dto.themeChooserId === dto.opponentId
          ? dto.opponentId
          : userId);

    // Sélectionner des questions filtrées par thème selon le mode de jeu
    const questionIds = await this.pickQuestions(
      gameType,
      theme,
      totalQuestions,
      dto.customQuizSetId,
    );

    // Générer un code unique
    let code = this.generateRoomCode();
    let attempts = 0;
    while (attempts < 5) {
      const existing = await this.prisma.duelSession.findUnique({
        where: { code },
        select: { id: true },
      });
      if (!existing) break;
      code = this.generateRoomCode();
      attempts++;
    }

    const expiresAt = calculateLobbyExpiresAt(is1v1Duel);

    // Déterminer le statut animateur/spectateur de l'hôte
    // Un créateur de son propre deck est d'office animateur spectateur pour éviter la triche (interdit en duel 1v1)
    const hostIsSpectator = is1v1Duel
      ? false
      : Boolean(dto.isHostSpectator || isDeckAuthorUser);
    if (hostIsSpectator) {
      await this.setHostSpectator(code, true);
    }

    // Créer la session et enregistrer le créateur en tant qu'Hôte (Limite stricte : 2 joueurs pour duel 1v1, 5 pour salon)
    const session = await this.prisma.duelSession.create({
      data: {
        code,
        gameType,
        status: 'WAITING',
        expiresAt,
        player1Id: userId,
        player1Name: playerName,
        player1Avatar: playerAvatar,
        player2Id: is1v1Duel && opponentUser ? opponentUser.id : null,
        player2Name:
          is1v1Duel && opponentUser ? opponentUser.name || 'Adversaire' : null,
        player2Avatar: is1v1Duel && opponentUser ? opponentUser.image : null,
        totalQuestions: questionIds.length,
        timePerQuestion,
        maxPlayers: is1v1Duel ? 2 : 5,
        currentQuestionIndex: 0,
        theme,
        themeChooserId,
        customQuizSetId: dto.customQuizSetId,
        questionIds,
        players: {
          create: {
            userId,
            name: playerName,
            avatar: playerAvatar,
            isHost: true,
            score: 0,
            streak: 0,
            rank: 1,
          },
        },
      },
      include: {
        players: true,
        customQuizSet: {
          select: {
            id: true,
            title: true,
            authorId: true,
            imageUrl: true,
            category: true,
            author: { select: { name: true } },
          },
        },
      },
    });

    if (dto.customQuizSetId) {
      void this.userQuizService
        .recordPlay(dto.customQuizSetId, userId)
        .catch((err) => {
          this.logger.warn(
            `Failed to record play for customQuizSet ${dto.customQuizSetId}: ${err.message}`,
          );
        });
    }

    this.logger.log(
      `🎮 [Multiplayer] Salon ${is1v1Duel ? 'Duel 1v1' : 'Multijoueur'} créé avec le code ${code} par ${userId} (Hôte, thème: ${theme}, customDeck: ${Boolean(dto.customQuizSetId)})`,
    );

    // Envoi asynchrone d'une notification push & in-app au joueur défié
    if (is1v1Duel && opponentUser) {
      const challengedOpponent = opponentUser;
      void (async () => {
        try {
          const gameLabelFr =
            gameType === MultiplayerGameTypeEnum.QUIZ
              ? 'Quiz'
              : gameType === MultiplayerGameTypeEnum.TRUE_FALSE
                ? 'Vrai ou Faux'
                : 'Mot Manquant';
          const gameLabelMg =
            gameType === MultiplayerGameTypeEnum.QUIZ
              ? 'Quiz'
              : gameType === MultiplayerGameTypeEnum.TRUE_FALSE
                ? 'Marina sa Diso'
                : 'Teny Mikorontana';

          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'MULTIPLAYER_CHALLENGE',
                {
                  playerName,
                  gameLabelFr,
                  gameLabelMg,
                  code,
                },
              )
            : null;
          if (this.notificationCatalogService && !tpl) return;

          await this.notificationsService.createNotification({
            userId: challengedOpponent.id,
            isBroadcast: false,
            titleMg:
              tpl?.titleMg || `Fanamby ${gameLabelMg} avy amin’i ${playerName}`,
            titleFr: tpl?.titleFr || `Défi ${gameLabelFr} de ${playerName}`,
            messageMg:
              tpl?.messageMg ||
              `Manasa anao hifaninana amin’ny ${gameLabelMg} i ${playerName}. Kaody fidirana : ${code}.`,
            messageFr:
              tpl?.messageFr ||
              `${playerName} vous invite à une partie de ${gameLabelFr}. Rejoignez le salon avec le code ${code}.`,
            category: tpl?.category || 'duel',
            badgeText: tpl?.badgeText || 'Fanamby',
            badgeType: tpl?.badgeType || 'duel',
            iconName: tpl?.iconName || 'game-controller-outline',
            iconColor: tpl?.iconColor || '#E05615',
            targetRoute:
              tpl?.targetRoute ||
              `/(screens)/gamesAllScreen/multiplayerGame?code=${code}`,
          });
          this.logger.log(
            `⚔️ [Multiplayer] Notification et push envoyées à l'adversaire ${challengedOpponent.id} (${challengedOpponent.name}) pour le salon ${code}`,
          );
        } catch (notifErr) {
          this.logger.warn(
            `⚠️ [Multiplayer] Impossible d'envoyer la notification de défi à ${dto.opponentId}:`,
            notifErr,
          );
        }
      })();
    }

    const questions = await this.getPublicQuestions(
      session.gameType,
      questionIds,
      session.customQuizSetId,
      session.code,
    );

    return {
      session,
      questions,
      players: session.players,
      isHostSpectator: hostIsSpectator,
      isDeckCreator: isDeckAuthorUser,
      serverTime: Date.now(),
    };
  }

  // Alias rétrocompatibilité
  async createDuel(userId: string, dto: CreateMultiplayerGameDto) {
    return this.createGame(userId, dto);
  }

  /**
   * Modifie le thème d'un salon multijoueur (en phase d'attente) et regénère les questions.
   * Seul le joueur qui a actuellement la main (themeChooserId ou hôte) peut effectuer cette action.
   */
  async changeTheme(code: string, userId: string, newTheme: string) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException(`Salon ${cleanCode} introuvable.`);
    }

    if (session.status !== 'WAITING') {
      throw new BadRequestException(
        'Impossible de changer de thème après le démarrage de la partie.',
      );
    }

    if (session.customQuizSetId) {
      throw new BadRequestException(
        'Impossible de changer de thème : ce salon utilise un deck personnalisé.',
      );
    }

    // Vérification des droits : l'utilisateur doit être le détenteur de la main
    const currentChooserId = session.themeChooserId || session.player1Id;
    if (currentChooserId !== userId) {
      throw new ForbiddenException(
        "Vous n'avez pas la main pour choisir le thème de ce salon.",
      );
    }

    // Piocher de nouvelles questions pour ce thème
    const questionIds = await this.pickQuestions(
      session.gameType,
      newTheme,
      session.totalQuestions,
    );

    const updatedSession = await this.prisma.duelSession.update({
      where: { code: cleanCode },
      data: {
        theme: newTheme,
        questionIds,
        totalQuestions: questionIds.length,
      },
      include: { players: true },
    });

    const questions = await this.getPublicQuestions(
      updatedSession.gameType,
      questionIds,
      updatedSession.customQuizSetId,
      updatedSession.code,
    );

    this.logger.log(
      `🎨 [Multiplayer] Thème du salon ${cleanCode} mis à jour : ${newTheme} par ${userId}`,
    );

    return {
      session: updatedSession,
      questions,
      players: updatedSession.players,
    };
  }

  async changeDuelTheme(code: string, userId: string, newTheme: string) {
    return this.changeTheme(code, userId, newTheme);
  }

  /**
   * Délègue ou transfère la main du choix de thème à un autre joueur du salon.
   */
  async delegateThemeChoice(
    code: string,
    userId: string,
    targetUserId?: string,
  ) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException(`Salon ${cleanCode} introuvable.`);
    }

    if (session.status !== 'WAITING') {
      throw new BadRequestException(
        'Impossible de transférer la main après le début du jeu.',
      );
    }

    if (session.customQuizSetId) {
      throw new BadRequestException(
        'Impossible de passer la main : les questions sont définies par le deck personnalisé.',
      );
    }

    const currentChooserId = session.themeChooserId || session.player1Id;
    // Seul l'hôte ou le détenteur actuel peut passer la main
    if (userId !== currentChooserId && userId !== session.player1Id) {
      throw new ForbiddenException(
        "Vous n'avez pas les droits pour transférer le choix du thème.",
      );
    }

    let recipientId = targetUserId;
    if (!recipientId) {
      // Trouver un joueur adverse connecté
      const otherPlayer = session.players.find((p) => p.userId !== userId);
      if (otherPlayer) {
        recipientId = otherPlayer.userId;
      } else if (session.player2Id && session.player2Id !== userId) {
        recipientId = session.player2Id;
      }
    }

    if (!recipientId) {
      throw new BadRequestException(
        "Aucun autre joueur n'est présent dans le salon pour recevoir la main.",
      );
    }

    const updatedSession = await this.prisma.duelSession.update({
      where: { code: cleanCode },
      data: {
        themeChooserId: recipientId,
      },
      include: { players: true },
    });

    const recipientPlayer = updatedSession.players.find(
      (p) => p.userId === recipientId,
    );
    const recipientName =
      recipientPlayer?.name || updatedSession.player2Name || 'Adversaire';

    this.logger.log(
      `🤝 [Multiplayer] Choix de thème délégué à ${recipientName} (${recipientId}) pour le salon ${cleanCode}`,
    );

    const questions = await this.getPublicQuestions(
      updatedSession.gameType,
      updatedSession.questionIds,
      updatedSession.customQuizSetId,
      updatedSession.code,
    );

    return {
      session: updatedSession,
      questions,
      players: updatedSession.players,
      newChooserId: recipientId,
      newChooserName: recipientName,
    };
  }

  async delegateDuelThemeChoice(
    code: string,
    userId: string,
    targetUserId?: string,
  ) {
    return this.delegateThemeChoice(code, userId, targetUserId);
  }

  /**
   * Enregistre et traite le déclin d'un défi par un utilisateur invité.
   */
  async declineDuelChallenge(
    code: string,
    opponentId?: string | null,
    opponentName?: string,
  ) {
    const cleanCode = code.trim().toUpperCase();
    let declinerName = opponentName;

    if (!declinerName && opponentId) {
      const user = await this.prisma.user.findUnique({
        where: { id: opponentId },
        select: { name: true },
      });
      declinerName = user?.name;
    }

    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
    });

    if (
      session &&
      (session.status === 'WAITING' || session.status === 'READY')
    ) {
      await this.prisma.duelSession.update({
        where: { id: session.id },
        data: {
          status: 'CANCELLED',
          finishedAt: new Date(),
        },
      });
      this.logger.log(
        `⚔️ [Multiplayer] Défi du salon ${cleanCode} décliné par ${declinerName || opponentId}. Session annulée.`,
      );

      // Notification bienveillante au créateur du défi
      if (session.player1Id) {
        const opponentDisplayName = declinerName || 'Votre adversaire';
        void this.notificationsService
          .createNotification({
            userId: session.player1Id,
            isBroadcast: false,
            titleMg: 'Fanamby tsy voaray',
            titleFr: 'Défi décliné',
            messageMg: `Tsy afaka nandray ny fanambinao tamin'ity indray mitoraka ity i ${opponentDisplayName}. Manasà namana hafa !`,
            messageFr: `${opponentDisplayName} n'est pas disponible pour relever votre défi pour le moment. Lancez un défi à un autre ami !`,
            category: 'duel',
            badgeText: 'Défi',
            badgeType: 'duel',
            iconName: 'game-controller-outline',
            iconColor: '#64748B',
            targetRoute: '/(screens)/gamesAllScreen/multiplayerGame',
          })
          .catch((err) => {
            this.logger.warn(`Échec envoi notification déclin défi : ${err}`);
          });
      }
    }

    return {
      code: cleanCode,
      declinerName: declinerName || "L'adversaire",
    };
  }

  /**
   * Rejoint un salon existant via son code à 6 caractères (Max 10 joueurs).
   */
  async joinGame(userId: string, dto: JoinMultiplayerGameDto) {
    if (!userId || userId.startsWith('guest_')) {
      throw new UnauthorizedException(
        'Seuls les utilisateurs connectés peuvent rejoindre un salon multijoueur.',
      );
    }

    const cleanCode = dto.code.trim().toUpperCase();

    // Garde-fou Anti-Brute-Force : Limiter les tentatives de scan de code de salon
    const rateLimitKey = `duel:join_attempts:${userId}`;
    const failedAttempts =
      (await this.redisService.get<number>(rateLimitKey)) || 0;
    if (failedAttempts >= 5) {
      throw new BadRequestException(
        'Trop de tentatives de code erronées. Veuillez patienter 1 minute.',
      );
    }

    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: {
        players: true,
        customQuizSet: {
          select: {
            id: true,
            title: true,
            authorId: true,
            imageUrl: true,
            category: true,
          },
        },
      },
    });

    if (!session) {
      await this.redisService.set(rateLimitKey, failedAttempts + 1, 60);
      throw new NotFoundException(
        `Ce salon n'existe pas ou a expiré (${cleanCode}).`,
      );
    }

    // Réinitialiser le compteur de tentatives en cas de succès
    await this.redisService.del(rateLimitKey);

    if (
      session.status === 'EXPIRED' ||
      (session.expiresAt && session.expiresAt.getTime() <= Date.now())
    ) {
      if (session.status === 'WAITING' || session.status === 'READY') {
        await this.prisma.duelSession.update({
          where: { id: session.id },
          data: { status: 'EXPIRED', finishedAt: new Date() },
        });
      }
      throw new BadRequestException(
        "Ce salon a expiré et n'est plus accessible.",
      );
    }

    if (session.status === 'CANCELLED') {
      throw new BadRequestException(
        'Ce salon a été fermé par son organisateur.',
      );
    }

    if (session.status === 'FINISHED') {
      throw new BadRequestException('Cette partie est déjà terminée.');
    }

    const hostIsSpectator = await this.isHostSpectator(cleanCode);

    // Profil du joueur entrant
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, image: true },
    });
    const playerName =
      dto.userName || user?.name || `Joueur ${session.players.length + 1}`;
    const playerAvatar = dto.userAvatar || user?.image || null;

    // Transaction atomique pour garantir la limite absolue de 5 joueurs même lors d'arrivées concurrentes
    const updatedPlayers = await this.prisma.$transaction(async (tx) => {
      const freshSession = await tx.duelSession.findUnique({
        where: { code: cleanCode },
        include: { players: { orderBy: { createdAt: 'asc' } } },
      });

      if (!freshSession) {
        throw new NotFoundException(
          `Ce salon n'existe pas ou a expiré (${cleanCode}).`,
        );
      }

      if (
        freshSession.status === 'EXPIRED' ||
        (freshSession.expiresAt &&
          freshSession.expiresAt.getTime() <= Date.now())
      ) {
        throw new BadRequestException(
          "Ce salon a expiré et n'est plus accessible.",
        );
      }

      if (freshSession.status === 'CANCELLED') {
        throw new BadRequestException(
          'Ce salon a été fermé par son organisateur.',
        );
      }

      if (freshSession.status === 'FINISHED') {
        throw new BadRequestException('Cette partie est déjà terminée.');
      }

      const existingInTx = freshSession.players.find(
        (p) => p.userId === userId,
      );

      // Si la session a déjà démarré et que l'utilisateur n'en fait pas déjà partie
      if (
        freshSession.status !== 'WAITING' &&
        freshSession.status !== 'READY' &&
        !existingInTx
      ) {
        throw new BadRequestException(
          "Ce salon n'est plus accessible (la partie a déjà commencé).",
        );
      }

      // Règle stricte Duel 1v1 : Seuls player1Id et player2Id sont autorisés, et max 2 joueurs
      if (freshSession.player2Id) {
        if (
          userId !== freshSession.player1Id &&
          userId !== freshSession.player2Id
        ) {
          throw new ForbiddenException(
            'Ce duel est strictement privé et réservé aux deux joueurs désignés.',
          );
        }
        if (!existingInTx && freshSession.players.length >= 2) {
          throw new BadRequestException(
            'Le duel est complet (2/2 joueurs maximum).',
          );
        }
      } else {
        // Mode multijoueur classique : limite selon maxPlayers (par défaut 5)
        const realContenders = hostIsSpectator
          ? freshSession.players.filter(
              (p) => p.userId !== freshSession.player1Id,
            )
          : freshSession.players;

        const maxAllowed = freshSession.maxPlayers || 5;
        if (!existingInTx && realContenders.length >= maxAllowed) {
          throw new BadRequestException(
            `Le salon est complet (${maxAllowed}/${maxAllowed} joueurs maximum).`,
          );
        }
      }

      if (!existingInTx) {
        await tx.duelPlayer.create({
          data: {
            sessionId: freshSession.id,
            userId,
            name: playerName,
            avatar: playerAvatar,
            isHost: freshSession.player1Id === userId,
            score: 0,
            streak: 0,
            rank: freshSession.players.length + 1,
          },
        });

        // Si l'adversaire défié rejoint le duel, mettre à jour ses métadonnées et passer le salon à READY
        if (freshSession.player2Id === userId) {
          await tx.duelSession.update({
            where: { id: freshSession.id },
            data: {
              player2Name: playerName,
              player2Avatar: playerAvatar,
              status:
                freshSession.status === 'WAITING'
                  ? 'READY'
                  : freshSession.status,
            },
          });
        }
      }

      return tx.duelPlayer.findMany({
        where: { sessionId: freshSession.id },
        orderBy: { createdAt: 'asc' },
      });
    });

    const activeContendersCount = hostIsSpectator
      ? updatedPlayers.filter((p) => p.userId !== session.player1Id).length
      : updatedPlayers.length;

    this.logger.log(
      `⚔️ [Multiplayer] Joueur ${userId} a rejoint le salon ${cleanCode} (${activeContendersCount}/5 joueurs actifs${hostIsSpectator ? ' + Hôte spectateur' : ''})`,
    );

    const questions = await this.getPublicQuestions(
      session.gameType,
      session.questionIds,
      session.customQuizSetId,
      session.code,
    );

    return {
      session,
      questions,
      players: updatedPlayers,
      isHost: session.player1Id === userId,
      serverTime: Date.now(),
    };
  }

  // Alias rétrocompatibilité
  async joinDuel(userId: string, dto: JoinMultiplayerGameDto) {
    return this.joinGame(userId, dto);
  }

  /**
   * Lancement de la partie par l'Hôte (Modèle Kahoot).
   */
  async startGame(userId: string, dto: StartMultiplayerGameDto) {
    const cleanCode = dto.code.trim().toUpperCase();

    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException('Salon introuvable.');
    }

    // Vérification de sécurité : Seul l'hôte a le droit de démarrer la partie
    const player = session.players.find((p) => p.userId === userId);
    if (!player?.isHost && session.player1Id !== userId) {
      throw new ForbiddenException(
        'Seul l’hôte de la salle peut démarrer la partie.',
      );
    }

    if (
      session.status === 'EXPIRED' ||
      (session.expiresAt && session.expiresAt.getTime() <= Date.now())
    ) {
      await this.prisma.duelSession.update({
        where: { id: session.id },
        data: { status: 'EXPIRED', finishedAt: new Date() },
      });
      throw new BadRequestException(
        'Ce salon a expiré et ne peut plus être démarré.',
      );
    }

    if (session.status !== 'WAITING' && session.status !== 'READY') {
      throw new BadRequestException(
        'La partie a déjà démarré ou n’est plus disponible.',
      );
    }

    // Verrou atomique optimiste pour empêcher deux démarrages simultanés (double clic / concurrence)
    const lockTransition = await this.prisma.duelSession.updateMany({
      where: {
        id: session.id,
        status: { in: ['WAITING', 'READY'] },
      },
      data: {
        status: 'STARTING',
      },
    });

    if (lockTransition.count === 0) {
      throw new BadRequestException(
        'La partie a déjà été lancée ou est en cours de démarrage.',
      );
    }

    // Exiger au moins 2 vrais joueurs actifs (non-spectateurs) pour démarrer la partie
    const hostIsSpectator = await this.isHostSpectator(cleanCode);
    const realPlayers = hostIsSpectator
      ? session.players.filter((p) => p.userId !== session.player1Id)
      : session.players;

    if (realPlayers.length < 2) {
      throw new BadRequestException(
        hostIsSpectator
          ? 'Il faut au moins 2 vrais joueurs (hors animateur spectateur) pour commencer la partie.'
          : 'Il faut au moins 2 vrais joueurs pour commencer la partie.',
      );
    }

    // Règle stricte Duel 1v1 : Les deux joueurs doivent être connectés avant de pouvoir démarrer
    if (session.player2Id) {
      const hasPlayer1 = session.players.some(
        (p) => p.userId === session.player1Id,
      );
      const hasPlayer2 = session.players.some(
        (p) => p.userId === session.player2Id,
      );
      if (!hasPlayer1 || !hasPlayer2) {
        throw new BadRequestException(
          'Les deux joueurs du duel doivent être connectés avant de lancer la confrontation.',
        );
      }
    }

    // Mettre la session en statut IN_PROGRESS et initialiser le round 1
    const roundStartedAt = new Date();
    const updatedSession = await this.prisma.duelSession.update({
      where: { id: session.id },
      data: {
        status: 'IN_PROGRESS',
        currentQuestionIndex: 0,
        roundStartedAt,
      },
    });

    // Réinitialiser les états de round des joueurs
    await this.prisma.duelPlayer.updateMany({
      where: { sessionId: session.id },
      data: {
        hasAnsweredCurrent: false,
        currentRoundScore: 0,
      },
    });

    // Figer un snapshot complet des questions du deck dans Redis pour résister aux modifications/suppressions concurrentes du deck
    if (session.customQuizSetId) {
      try {
        const fullCustomQuestions = await this.prisma.userQuestion.findMany({
          where: { id: { in: session.questionIds } },
        });
        await this.redisService.set(
          `duel:snapshot_questions:${cleanCode}`,
          fullCustomQuestions,
          7200,
        );
      } catch (err: unknown) {
        this.logger.warn(
          `Impossible de figer le snapshot du deck : ${String(err)}`,
        );
      }
    }

    const questions = await this.getPublicQuestions(
      session.gameType,
      session.questionIds,
      session.customQuizSetId,
      session.code,
    );

    const currentQuestion = questions[0];

    this.logger.log(
      `🚀 [Multiplayer] Salon ${cleanCode} démarré par ${userId} avec ${session.players.length} participants !`,
    );

    return {
      session: updatedSession,
      questions,
      currentQuestion,
      currentQuestionIndex: 0,
      totalQuestions: questions.length,
      roundTimeLimit: session.timePerQuestion,
      roundStartedAt,
    };
  }

  // Alias rétrocompatibilité
  async startDuel(userId: string, dto: StartMultiplayerGameDto) {
    return this.startGame(userId, dto);
  }

  /**
   * Récupère l'état courant d'un salon.
   */
  async getGameState(code: string) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException(
        `Ce salon n'existe pas ou a expiré (${cleanCode}).`,
      );
    }

    if (
      session.status === 'EXPIRED' ||
      (session.expiresAt && session.expiresAt.getTime() <= Date.now())
    ) {
      if (session.status === 'WAITING' || session.status === 'READY') {
        await this.prisma.duelSession.update({
          where: { id: session.id },
          data: { status: 'EXPIRED', finishedAt: new Date() },
        });
      }
      throw new BadRequestException(
        "Ce salon a expiré et n'est plus disponible.",
      );
    }

    if (session.status === 'CANCELLED') {
      throw new BadRequestException(
        'Ce salon a été fermé par son organisateur.',
      );
    }

    if (session.status === 'FINISHED') {
      throw new BadRequestException('Cette partie est déjà terminée.');
    }

    const questions = await this.getPublicQuestions(
      session.gameType,
      session.questionIds,
      session.customQuizSetId,
      session.code,
    );

    return {
      session,
      questions,
      players: session.players,
      serverTime: Date.now(),
    };
  }

  // Alias rétrocompatibilité
  async getDuelState(code: string) {
    return this.getGameState(code);
  }

  /**
   * Soumission et validation sécurisée de la réponse d'un joueur (Server-Authoritative Timing & Kahoot Score).
   */
  async submitAnswer(userId: string, dto: SubmitMultiplayerAnswerDto) {
    if (!userId || userId.startsWith('guest_')) {
      throw new UnauthorizedException(
        'Seuls les utilisateurs connectés peuvent soumettre une réponse en multijoueur.',
      );
    }

    const cleanCode = dto.code.trim().toUpperCase();

    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException('Salon introuvable.');
    }

    if (session.status !== 'IN_PROGRESS') {
      throw new BadRequestException('La partie n’est pas en cours.');
    }

    const player = session.players.find((p) => p.userId === userId);
    if (!player) {
      throw new BadRequestException('Vous ne faites pas partie de ce salon.');
    }

    // Garde-fou 1v1 : Seuls les deux participants désignés du duel ont le droit de répondre
    if (
      session.player2Id &&
      userId !== session.player1Id &&
      userId !== session.player2Id
    ) {
      throw new ForbiddenException(
        'Vous n’êtes pas autorisé à soumettre de réponses dans ce duel.',
      );
    }

    // Garde-fou Anti-Triche : Les spectateurs et créateurs de deck ne peuvent pas répondre
    const hostIsSpectator = await this.isHostSpectator(cleanCode);
    const isAuthor = await this.isDeckAuthor(cleanCode, userId);
    if ((player.isHost && hostIsSpectator) || isAuthor) {
      throw new ForbiddenException(
        'Les spectateurs, animateurs et créateurs du deck ne peuvent pas soumettre de réponses.',
      );
    }

    // 1. Anti-Spam / Idempotence : Vérifier si le joueur a déjà répondu à cette question
    if (player.hasAnsweredCurrent) {
      const existingAnswer = await this.prisma.duelAnswer.findFirst({
        where: {
          sessionId: session.id,
          userId,
          questionIndex: session.currentQuestionIndex,
        },
      });

      const contenders = hostIsSpectator
        ? session.players.filter((p) => !p.isHost)
        : session.players;
      const answeredCount = contenders.filter(
        (p) => p.hasAnsweredCurrent,
      ).length;
      const allAnswered =
        contenders.length > 0 && answeredCount >= contenders.length;

      return {
        alreadyAnswered: true,
        isCorrect: existingAnswer?.isCorrect ?? false,
        pointsAwarded: existingAnswer?.pointsAwarded ?? 0,
        streak: player.streak,
        score: player.score,
        answeredCount,
        totalPlayersCount: contenders.length,
        allAnswered,
      };
    }

    // Verrou éphémère anti-doublon Redis (protection contre les doubles clics ou requêtes réseau concurrentes)
    const answerLockKey = `duel:lock:ans:${cleanCode}:${userId}:${session.currentQuestionIndex}`;
    const isLocked = await this.redisService.get(answerLockKey);
    if (isLocked) {
      const existingAnswer = await this.prisma.duelAnswer.findFirst({
        where: {
          sessionId: session.id,
          userId,
          questionIndex: session.currentQuestionIndex,
        },
      });

      const contenders = hostIsSpectator
        ? session.players.filter((p) => !p.isHost)
        : session.players;
      const answeredCount = contenders.filter(
        (p) => p.hasAnsweredCurrent,
      ).length;
      const allAnswered =
        contenders.length > 0 && answeredCount >= contenders.length;

      return {
        alreadyAnswered: true,
        isCorrect: existingAnswer?.isCorrect ?? false,
        pointsAwarded: existingAnswer?.pointsAwarded ?? 0,
        streak: player.streak,
        score: player.score,
        answeredCount,
        totalPlayersCount: contenders.length,
        allAnswered,
      };
    }
    await this.redisService.set(answerLockKey, '1', 5);

    // 2. Server-Authoritative Timing : Calcul précis du temps pris
    const now = Date.now();
    const roundStart = session.roundStartedAt
      ? session.roundStartedAt.getTime()
      : now - (dto.timeTakenMs || 0);
    const serverTimeTakenMs = Math.max(0, now - roundStart);
    const maxAllowedMs = session.timePerQuestion * 1000 + 1500; // tolérance réseau 1.5s
    const isTimeout = serverTimeTakenMs > maxAllowedMs;

    // 3. Validation de la réponse
    let isCorrect = false;
    let explanationMg: string | null = null;
    let explanationFr: string | null = null;
    let correctAnswer: string = '';

    if (!isTimeout) {
      if (session.customQuizSetId) {
        const q = await this.getQuestionFromSnapshotOrDb(
          cleanCode,
          session.customQuizSetId,
          dto.questionId,
        );
        if (q) {
          if (q.gameType === 'TRUE_FALSE') {
            const parsedAnswer = parseBooleanUserAnswer(dto.userAnswer);
            isCorrect =
              parsedAnswer !== null && parsedAnswer === Boolean(q.isTrue);
            explanationMg = q.explanationMg;
            explanationFr = q.explanationFr;
            correctAnswer = q.isTrue ? 'true' : 'false';
          } else if (q.gameType === 'QUIZ' && q.answerIndex != null) {
            const expectedChoice = q.choices[q.answerIndex] || '';
            const shuffledChoices = deterministicShuffle(
              q.choices,
              `${cleanCode}:${q.id}`,
            );
            const shuffledIndex = shuffledChoices.indexOf(expectedChoice);
            isCorrect =
              dto.userAnswer.trim().toLowerCase() ===
                expectedChoice.trim().toLowerCase() ||
              dto.userAnswer.trim() === String(shuffledIndex) ||
              dto.userAnswer.trim() === String(q.answerIndex);
            explanationMg = q.explanationMg;
            explanationFr = q.explanationFr;
            correctAnswer = expectedChoice;
          }
        }
      } else if (session.gameType === 'TRUE_FALSE') {
        const q = await this.prisma.trueFalseQuestion.findUnique({
          where: { id: dto.questionId },
        });
        if (q) {
          const parsedAnswer = parseBooleanUserAnswer(dto.userAnswer);
          isCorrect =
            parsedAnswer !== null && parsedAnswer === Boolean(q.isTrue);
          explanationMg = q.explanationMg;
          explanationFr = q.explanationFr;
          correctAnswer = q.isTrue ? 'true' : 'false';
        }
      } else if (session.gameType === 'QUIZ') {
        const q = await this.prisma.civicQuizQuestion.findUnique({
          where: { id: dto.questionId },
        });
        if (q) {
          const expectedChoice = q.choices[q.answerIndex] || '';
          const shuffledChoices = deterministicShuffle(
            q.choices,
            `${cleanCode}:${q.id}`,
          );
          const shuffledIndex = shuffledChoices.indexOf(expectedChoice);
          isCorrect =
            dto.userAnswer.trim().toLowerCase() ===
              expectedChoice.trim().toLowerCase() ||
            dto.userAnswer.trim() === String(shuffledIndex) ||
            dto.userAnswer.trim() === String(q.answerIndex);
          explanationMg = q.explanation;
          explanationFr = q.explanation;
          correctAnswer = expectedChoice;
        }
      } else {
        const q = await this.prisma.missingWordQuestion.findUnique({
          where: { id: dto.questionId },
        });
        if (q) {
          isCorrect =
            dto.userAnswer.trim().toLowerCase() ===
            q.correctWord.trim().toLowerCase();
          explanationMg = q.explanation;
          explanationFr = q.french;
          correctAnswer = q.correctWord;
        }
      }
    }

    // 4. Calcul des points Kahoot (Vitesse + Streak Combo 🔥)
    let pointsAwarded = 0;
    let newStreak = 0;

    if (isCorrect) {
      newStreak = player.streak + 1;

      // Base : jusqu'à 180 points selon le temps pris (min 80 pts pour bonne réponse)
      const ratio = Math.min(
        1,
        serverTimeTakenMs / (session.timePerQuestion * 1000),
      );
      const speedScore = Math.ceil(180 * (1 - ratio / 2));

      // Bonus de streak : +5 pts par flamme (plafonné à +20 pts)
      const streakBonus = Math.min(newStreak - 1, 4) * 5;

      // Plafonné strictement à 200 points maximum par question
      pointsAwarded = Math.min(200, speedScore + streakBonus);
    } else {
      newStreak = 0;
      pointsAwarded = 0;
    }

    // 5. Enregistrement atomique de la réponse et mise à jour du score
    const updatedPlayer = await this.prisma.$transaction(async (tx) => {
      // Re-vérifier l'idempotence au sein de la transaction
      const existingInTx = await tx.duelAnswer.findFirst({
        where: {
          sessionId: session.id,
          userId,
          questionIndex: session.currentQuestionIndex,
        },
      });

      if (existingInTx) {
        return tx.duelPlayer.findUniqueOrThrow({ where: { id: player.id } });
      }

      await tx.duelAnswer.create({
        data: {
          sessionId: session.id,
          userId,
          questionId: dto.questionId,
          questionIndex: session.currentQuestionIndex,
          userAnswer: dto.userAnswer,
          isCorrect,
          timeTakenMs: serverTimeTakenMs,
          pointsAwarded,
        },
      });

      return tx.duelPlayer.update({
        where: { id: player.id },
        data: {
          score: { increment: pointsAwarded },
          currentRoundScore: pointsAwarded,
          streak: newStreak,
          answersCount: { increment: 1 },
          totalTimeMs: { increment: serverTimeTakenMs },
          hasAnsweredCurrent: true,
        },
      });
    });

    // 7. Vérifier si TOUS les participants connectés ont répondu (Fast-Forward)
    const allPlayersInSession = await this.prisma.duelPlayer.findMany({
      where: { sessionId: session.id },
    });
    const activeContenders = hostIsSpectator
      ? allPlayersInSession.filter((p) => !p.isHost)
      : allPlayersInSession;

    const answeredCount = activeContenders.filter(
      (p) => p.hasAnsweredCurrent,
    ).length;
    const allAnswered =
      activeContenders.length > 0 && answeredCount >= activeContenders.length;

    return {
      isCorrect,
      pointsAwarded,
      streak: newStreak,
      score: updatedPlayer.score,
      answeredCount,
      totalPlayersCount: activeContenders.length,
      allAnswered,
      serverTimeTakenMs,
      correctAnswer,
      explanationMg,
      explanationFr,
    };
  }

  /**
   * Conclut le round courant : Révélation de la bonne réponse, calcul du classement intermédiaire et deltas de rangs.
   */
  async concludeRound(code: string) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException('Salon introuvable.');
    }

    // Récupérer la bonne réponse pour cette question
    const currentQId = session.questionIds[session.currentQuestionIndex];
    let correctAnswer = '';
    let explanationMg: string | null = null;
    let explanationFr: string | null = null;

    if (session.customQuizSetId) {
      const q = await this.getQuestionFromSnapshotOrDb(
        cleanCode,
        session.customQuizSetId,
        currentQId,
      );
      if (q) {
        if (q.gameType === 'TRUE_FALSE') {
          correctAnswer = q.isTrue ? 'true' : 'false';
        } else if (q.gameType === 'QUIZ' && q.answerIndex != null) {
          correctAnswer = q.choices[q.answerIndex] ?? '';
        }
        explanationMg = q.explanationMg;
        explanationFr = q.explanationFr;
      }
    } else if (session.gameType === 'TRUE_FALSE') {
      const q = await this.prisma.trueFalseQuestion.findUnique({
        where: { id: currentQId },
      });
      if (q) {
        correctAnswer = q.isTrue ? 'true' : 'false';
        explanationMg = q.explanationMg;
        explanationFr = q.explanationFr;
      }
    } else if (session.gameType === 'QUIZ') {
      const q = await this.prisma.civicQuizQuestion.findUnique({
        where: { id: currentQId },
      });
      if (q) {
        correctAnswer = q.choices[q.answerIndex] ?? '';
        explanationMg = q.explanation;
        explanationFr = q.explanation;
      }
    } else {
      const q = await this.prisma.missingWordQuestion.findUnique({
        where: { id: currentQId },
      });
      if (q) {
        correctAnswer = q.correctWord;
        explanationMg = q.explanation;
        explanationFr = q.french;
      }
    }

    // Calculer le classement intermédiaire trié par score descendant puis temps ascendant
    const hostIsSpectator = await this.isHostSpectator(cleanCode);
    const contenders = hostIsSpectator
      ? session.players.filter((p) => !p.isHost)
      : session.players;

    const sortedContenders = [...contenders].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.totalTimeMs - b.totalTimeMs;
    });

    // Mettre à jour les rangs et calculer les deltas de progression pour les rivaux
    const updatedLeaderboard = await Promise.all(
      sortedContenders.map(async (p, idx) => {
        const newRank = idx + 1;
        const prevRank = p.rank || newRank;

        const updated = await this.prisma.duelPlayer.update({
          where: { id: p.id },
          data: {
            previousRank: prevRank,
            rank: newRank,
          },
        });

        return {
          id: updated.id,
          userId: updated.userId,
          name: updated.name,
          avatar: updated.avatar,
          score: updated.score,
          currentRoundScore: updated.currentRoundScore,
          streak: updated.streak,
          rank: newRank,
          previousRank: prevRank,
          rankDelta: prevRank - newRank,
          isHost: updated.isHost,
        };
      }),
    );

    const isLastQuestion =
      session.currentQuestionIndex + 1 >= session.totalQuestions;

    return {
      session,
      currentQuestionIndex: session.currentQuestionIndex,
      totalQuestions: session.totalQuestions,
      correctAnswer,
      explanationMg,
      explanationFr,
      leaderboard: updatedLeaderboard,
      isLastQuestion,
      nextQuestionCountdown: 5,
    };
  }

  /**
   * Passage automatique à la question suivante ou clôture avec Podium Final (Distribution XP).
   */
  async advanceToNextRoundOrFinish(code: string) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException('Salon introuvable.');
    }

    const nextIndex = session.currentQuestionIndex + 1;
    const isFinished = nextIndex >= session.totalQuestions;

    if (isFinished) {
      // 🏆 Fin de partie : Calcul du Podium Final
      const hostIsSpectator = await this.isHostSpectator(cleanCode);
      const contenders = hostIsSpectator
        ? session.players.filter((p) => !p.isHost)
        : session.players;

      const is1v1 = Boolean(session.player2Id) || contenders.length === 2;

      const sortedPlayers = [...contenders].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.totalTimeMs - b.totalTimeMs;
      });

      // Détection stricte d'égalité parfaite en 1v1 (score égal et temps total identique)
      const isDraw =
        is1v1 &&
        sortedPlayers.length === 2 &&
        sortedPlayers[0].score === sortedPlayers[1].score &&
        sortedPlayers[0].totalTimeMs === sortedPlayers[1].totalTimeMs;

      const winner = isDraw ? null : sortedPlayers[0];

      await this.prisma.duelSession.update({
        where: { id: session.id },
        data: {
          status: 'FINISHED',
          winnerId: winner ? winner.userId : null,
          finishedAt: new Date(),
        },
      });

      // Distribution d'XP proportionnelle au classement & sécurisée contre les désignations arbitraires
      const finalLeaderboard = await Promise.all(
        sortedPlayers.map(async (p, idx) => {
          let rank: number;
          let xp: number;
          let xpDescription: string;

          if (is1v1) {
            if (isDraw) {
              rank = 1;
              xp = 75;
              xpDescription = 'Match Nul en Duel 1v1 🤝';
            } else if (idx === 0) {
              rank = 1;
              xp = 120;
              xpDescription = 'Victoire en Duel 1v1 🥇';
            } else {
              rank = 2;
              xp = 40;
              xpDescription = 'Défaite honorable en Duel 1v1 ⚔️';
            }
          } else {
            rank = idx + 1;
            xp = rank === 1 ? 120 : rank === 2 ? 80 : rank === 3 ? 60 : 35;
            xpDescription =
              rank === 1
                ? 'Victoire Multijoueur 🥇'
                : rank === 2
                  ? '2ème Place Multijoueur 🥈'
                  : rank === 3
                    ? '3ème Place Multijoueur 🥉'
                    : 'Participation Multijoueur 🎮';
          }

          await this.awardMultiplayerXp(
            p.userId,
            rank,
            xp,
            is1v1 ? 'duel_1v1' : 'duel_battle',
            xpDescription,
            cleanCode,
          );

          await this.prisma.duelPlayer.update({
            where: { id: p.id },
            data: {
              rank,
              earnedXp: xp,
            },
          });

          return {
            id: p.id,
            userId: p.userId,
            name: p.name,
            avatar: p.avatar,
            score: p.score,
            streak: p.streak,
            rank,
            earnedXp: xp,
            isHost: p.isHost,
          };
        }),
      );

      this.logger.log(
        `🏆 [Multiplayer] Salon ${cleanCode} terminé ! Vainqueur: ${winner?.name} (${winner?.score} pts)`,
      );

      // Note : Pas de notification push/in-app sur le résultat du duel, l'écran de fin affiche déjà le bilan.

      return {
        isFinished: true,
        finalLeaderboard,
        winnerId: winner ? winner.userId : null,
      };
    } else {
      // ➡️ Question suivante
      const roundStartedAt = new Date();

      await this.prisma.duelSession.update({
        where: { id: session.id },
        data: {
          currentQuestionIndex: nextIndex,
          roundStartedAt,
        },
      });

      // Réinitialiser les indicateurs de réponse pour le nouveau round
      await this.prisma.duelPlayer.updateMany({
        where: { sessionId: session.id },
        data: {
          hasAnsweredCurrent: false,
          currentRoundScore: 0,
        },
      });

      const questions = await this.getPublicQuestions(
        session.gameType,
        session.questionIds,
        session.customQuizSetId,
        session.code,
      );

      const nextQuestion = questions[nextIndex];

      return {
        isFinished: false,
        currentQuestion: nextQuestion,
        currentQuestionIndex: nextIndex,
        totalQuestions: session.totalQuestions,
        roundTimeLimit: session.timePerQuestion,
        roundStartedAt,
      };
    }
  }

  /**
   * Gestion sécurisée du départ d'un joueur ou de l'hôte (Anticipation de tous les cas d'usage).
   * - Si en salle d'attente (WAITING) et l'hôte quitte -> fermeture immédiate et irrévocable du salon.
   * - Si en salle d'attente (WAITING) et le joueur délégué pour le thème quitte -> la main revient à l'hôte.
   * - Si en plein jeu (IN_PROGRESS) et un joueur quitte :
   *     - S'il ne reste qu'un seul joueur actif (duel 1v1 ou derniers survivants) -> Victoire immédiate par forfait !
   *     - S'il reste 2+ joueurs (multijoueur) -> le jeu continue avec notification, et clôture automatique du round si tous les restants ont répondu.
   *     - S'il reste 0 joueur -> session annulée/terminée.
   */
  async handlePlayerLeave(userId: string, code: string) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) return null;

    const player = session.players.find((p) => p.userId === userId);
    const isHost = session.player1Id === userId || player?.isHost;

    // ──────────────────────────────────────────────────────────────────────────
    // CAS 1 : SALLE D'ATTENTE (WAITING)
    // ──────────────────────────────────────────────────────────────────────────
    if (session.status === 'WAITING') {
      if (isHost) {
        // L'Hôte quitte la salle d'attente -> Fermeture définitive & irrévocable du salon
        this.logger.log(
          `🚪 [MultiplayerService] L'hôte ${userId} a quitté le salon d'attente ${cleanCode} -> Clôture définitive du salon`,
        );
        const updatedSession = await this.prisma.duelSession.update({
          where: { id: session.id },
          data: { status: 'CANCELLED', finishedAt: new Date() },
        });
        await this.redisService.del(`duel:spectator:${cleanCode}`);

        return {
          isHostLeaving: true,
          sessionCancelled: true,
          forfeitVictory: false,
          session: updatedSession,
          remainingPlayers: [],
          allRemainingAnswered: false,
        };
      }

      // Simple participant qui quitte le salon d'attente
      if (player) {
        await this.prisma.duelPlayer.deleteMany({
          where: { sessionId: session.id, userId },
        });
        this.logger.log(
          `🚪 [MultiplayerService] Participant ${userId} (${player.name}) a quitté le salon d'attente ${cleanCode}`,
        );
      }

      // Si ce participant avait la main déléguée pour choisir le thème, la main revient automatiquement à l'Hôte !
      let themeChooserChanged = false;
      let newThemeChooserId = session.themeChooserId;
      if (session.themeChooserId === userId) {
        newThemeChooserId = session.player1Id;
        await this.prisma.duelSession.update({
          where: { id: session.id },
          data: { themeChooserId: session.player1Id },
        });
        themeChooserChanged = true;
        this.logger.log(
          `🎯 [MultiplayerService] Le joueur délégué a quitté -> La main du thème revient à l'hôte (${session.player1Id})`,
        );
      }

      const remainingPlayers = await this.prisma.duelPlayer.findMany({
        where: { sessionId: session.id },
        orderBy: { createdAt: 'asc' },
      });

      return {
        isHostLeaving: false,
        sessionCancelled: false,
        forfeitVictory: false,
        session,
        remainingPlayers,
        themeChooserChanged,
        newThemeChooserId,
        allRemainingAnswered: false,
      };
    }

    // ──────────────────────────────────────────────────────────────────────────
    // CAS 2 : PARTIE EN COURS (IN_PROGRESS)
    // ──────────────────────────────────────────────────────────────────────────
    if (session.status === 'IN_PROGRESS') {
      const playerName = player?.name || (isHost ? "L'hôte" : "L'adversaire");

      // Retirer le joueur de la session
      if (player) {
        await this.prisma.duelPlayer.deleteMany({
          where: { sessionId: session.id, userId },
        });
        this.logger.log(
          `🚪 [MultiplayerService] Joueur ${userId} (${playerName}) a abandonné la partie en cours sur ${cleanCode}`,
        );
      }

      const remainingPlayers = await this.prisma.duelPlayer.findMany({
        where: { sessionId: session.id },
        orderBy: { createdAt: 'asc' },
      });

      const hostIsSpectator = await this.isHostSpectator(cleanCode);
      const activeContenders = hostIsSpectator
        ? remainingPlayers.filter((p) => !p.isHost)
        : remainingPlayers;

      // 2.A : Il reste EXACTEMENT 1 joueur actif -> VICTOIRE IMMÉDIATE PAR FORFAIT !
      if (activeContenders.length === 1) {
        const remainingWinner = activeContenders[0];
        this.logger.log(
          `🏆 [MultiplayerService] Victoire par forfait sur ${cleanCode} pour ${remainingWinner.name} suite au départ de ${playerName} !`,
        );

        // Clôture immédiate de la session
        await this.prisma.duelSession.update({
          where: { id: session.id },
          data: {
            status: 'FINISHED',
            winnerId: remainingWinner.userId,
            finishedAt: new Date(),
          },
        });

        // Attribution des 120 XP de victoire par forfait
        await this.awardMultiplayerXp(
          remainingWinner.userId,
          1,
          120,
          'duel_1v1',
          'Victoire par forfait en Duel 1v1 🥇',
          cleanCode,
        );

        await this.prisma.duelPlayer.update({
          where: { id: remainingWinner.id },
          data: { rank: 1, earnedXp: 120 },
        });

        const finalLeaderboard = [
          {
            id: remainingWinner.id,
            userId: remainingWinner.userId,
            name: remainingWinner.name,
            avatar: remainingWinner.avatar,
            score: remainingWinner.score,
            streak: remainingWinner.streak,
            rank: 1,
            earnedXp: 120,
            isHost: remainingWinner.isHost,
          },
        ];

        return {
          isHostLeaving: isHost,
          sessionCancelled: false,
          forfeitVictory: true,
          winnerId: remainingWinner.userId,
          winnerName: remainingWinner.name,
          forfeiterName: playerName,
          finalLeaderboard,
          session,
          remainingPlayers: [remainingWinner],
          allRemainingAnswered: false,
        };
      }

      // 2.B : Il ne reste plus aucun joueur -> clôture
      if (activeContenders.length === 0) {
        await this.prisma.duelSession.update({
          where: { id: session.id },
          data: { status: 'CANCELLED', finishedAt: new Date() },
        });
        await this.redisService.del(`duel:spectator:${cleanCode}`);

        return {
          isHostLeaving: isHost,
          sessionCancelled: true,
          forfeitVictory: false,
          session,
          remainingPlayers: [],
          allRemainingAnswered: false,
        };
      }

      // 2.C : Il reste 2 joueurs ou plus (partie multijoueur continue)
      // Si l'hôte a quitté, promouvoir le premier joueur restant comme hôte
      if (isHost && remainingPlayers.length > 0) {
        const newHost = remainingPlayers[0];
        await this.prisma.duelPlayer.update({
          where: { id: newHost.id },
          data: { isHost: true },
        });
        await this.prisma.duelSession.update({
          where: { id: session.id },
          data: { player1Id: newHost.userId },
        });
        newHost.isHost = true;
        this.logger.log(
          `👑 [MultiplayerService] Hôte parti -> Nouveau hôte promu: ${newHost.name} (${newHost.userId})`,
        );
      }

      // Vérifier si tous les joueurs restants avaient déjà répondu
      const answeredCount = activeContenders.filter(
        (p) => p.hasAnsweredCurrent,
      ).length;
      const allRemainingAnswered =
        activeContenders.length > 0 && answeredCount >= activeContenders.length;

      return {
        isHostLeaving: isHost,
        sessionCancelled: false,
        forfeitVictory: false,
        playerLeft: true,
        leftPlayerName: playerName,
        session,
        remainingPlayers,
        allRemainingAnswered,
      };
    }

    // Cas par défaut (session déjà terminée ou annulée)
    return {
      isHostLeaving: isHost,
      sessionCancelled: false,
      forfeitVictory: false,
      session,
      remainingPlayers: session.players,
      allRemainingAnswered: false,
    };
  }

  /**
   * Expulse un joueur de la session à la demande exclusive de l'Hôte.
   */
  async kickPlayer(hostUserId: string, code: string, targetUserId: string) {
    const cleanCode = code.trim().toUpperCase();
    const session = await this.prisma.duelSession.findUnique({
      where: { code: cleanCode },
      include: { players: true },
    });

    if (!session) {
      throw new NotFoundException('Salon multijoueur introuvable.');
    }

    // 1. Vérification stricte des droits de l'Hôte
    const hostPlayer = session.players.find((p) => p.userId === hostUserId);
    const isHost = session.player1Id === hostUserId || hostPlayer?.isHost;
    if (!isHost) {
      throw new ForbiddenException(
        "Seul l'hôte du salon est autorisé à expulser un joueur.",
      );
    }

    // 2. L'Hôte ne peut pas s'auto-expulser
    if (targetUserId === hostUserId) {
      throw new BadRequestException(
        "L'hôte ne peut pas s'expulser lui-même du salon.",
      );
    }

    // 3. Vérifier la présence du joueur ciblé
    const targetPlayer = session.players.find((p) => p.userId === targetUserId);
    if (!targetPlayer) {
      throw new NotFoundException(
        'Le joueur ciblé ne fait pas partie de ce salon.',
      );
    }

    // 4. Supprimer le joueur de la session
    await this.prisma.duelPlayer.deleteMany({
      where: { sessionId: session.id, userId: targetUserId },
    });

    this.logger.log(
      `👢 [MultiplayerService] Le joueur ${targetPlayer.name} (${targetUserId}) a été expulsé du salon ${cleanCode} par l'hôte ${hostUserId}`,
    );

    // 5. Récupérer la liste actualisée des joueurs restants
    const remainingPlayers = await this.prisma.duelPlayer.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'asc' },
    });

    // 6. Si la session est en cours, recalculer si tous les participants restants ont déjà répondu
    let allRemainingAnswered = false;
    if (session.status === 'IN_PROGRESS') {
      const hostIsSpectator = await this.isHostSpectator(cleanCode);
      const activeContenders = hostIsSpectator
        ? remainingPlayers.filter((p) => !p.isHost)
        : remainingPlayers;

      const answeredCount = activeContenders.filter(
        (p) => p.hasAnsweredCurrent,
      ).length;
      allRemainingAnswered =
        activeContenders.length > 0 && answeredCount >= activeContenders.length;
    }

    return {
      session,
      remainingPlayers,
      kickedPlayer: targetPlayer,
      allRemainingAnswered,
    };
  }

  private calculateLevel(xp: number): number {
    const safeXp = Math.max(0, Math.ceil(xp || 0));
    if (safeXp < 200) {
      return 0;
    }

    const THRESHOLDS = [
      { level: 0, minXp: 0 },
      { level: 1, minXp: 200 },
      { level: 2, minXp: 500 },
      { level: 3, minXp: 1000 },
      { level: 4, minXp: 1800 },
      { level: 5, minXp: 3000 },
      { level: 6, minXp: 4800 },
      { level: 7, minXp: 7400 },
      { level: 8, minXp: 11000 },
      { level: 9, minXp: 16000 },
      { level: 10, minXp: 23000 },
    ];

    let currentLevel = 0;
    for (let i = THRESHOLDS.length - 1; i >= 0; i--) {
      if (safeXp >= THRESHOLDS[i].minXp) {
        currentLevel = THRESHOLDS[i].level;
        break;
      }
    }

    // Progression au-delà du niveau 10 (exigence redoublée) :
    // Niv 11 = 23000 + 9000 = 32000
    // Niv 12 = 32000 + 11000 = 43000
    // Niv 13 = 43000 + 13000 = 56000
    if (safeXp >= 23000) {
      let lvl = 10;
      let threshold = 23000;
      let step = 9000;
      while (safeXp >= threshold + step) {
        threshold += step;
        lvl++;
        step += 2000;
      }
      currentLevel = lvl;
    }

    return currentLevel;
  }

  /**
   * Attribue de l'XP à un participant de manière sécurisée (arrondi supérieur strict).
   */
  private async awardMultiplayerXp(
    userId: string,
    rank: number,
    amount: number,
    source: string = 'duel_battle',
    customDesc?: string,
    roomCode?: string,
  ) {
    if (!userId || amount <= 0) return;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      this.logger.log(
        `ℹ️ [Multiplayer] Joueur invité (${userId}) : attribution XP ignorée (non enregistré).`,
      );
      return;
    }

    const desc =
      customDesc ||
      (rank === 1
        ? 'Victoire Multijoueur 🥇'
        : rank === 2
          ? '2ème Place Multijoueur 🥈'
          : rank === 3
            ? '3ème Place Multijoueur 🥉'
            : 'Participation Multijoueur 🎮');

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.xpTransaction.create({
          data: {
            userId,
            amount: Math.ceil(amount),
            source,
            description: desc,
          },
        });

        let progress = await tx.userProgress.findUnique({
          where: { userId },
        });

        if (!progress) {
          progress = await tx.userProgress.create({
            data: {
              userId,
              totalXp: 0,
              level: 1,
              coins: 0,
              streakDays: 0,
            },
          });
        }

        const newXp = Math.ceil(Number(progress.totalXp) + amount);
        const previousLevel = progress.level || 1;
        const newLevel = this.calculateLevel(newXp);
        let additionalCoins = 0;
        if (newLevel > previousLevel) {
          for (let lvl = previousLevel + 1; lvl <= newLevel; lvl++) {
            additionalCoins += Math.max(25, lvl * 25);
          }
        }
        const newCoins = (progress.coins || 0) + additionalCoins;

        await tx.userProgress.update({
          where: { userId },
          data: {
            totalXp: newXp,
            level: newLevel,
            coins: newCoins,
          },
        });
      });

      const updatedProgress = await this.prisma.userProgress.findUnique({
        where: { userId },
        include: { user: { select: { name: true, image: true } } },
      });

      if (updatedProgress) {
        await this.redisService.publish(REALTIME_CHANNELS.LEADERBOARD, {
          userId,
          totalXp: Number(updatedProgress.totalXp),
          level: updatedProgress.level,
          streakDays: updatedProgress.streakDays,
          name: updatedProgress.user?.name,
          image: updatedProgress.user?.image,
          xpDelta: Math.ceil(amount),
          source: 'duel_multi',
          timestamp: Date.now(),
        });

        this.logger.log(
          `✨ [Multiplayer/XP] +${Math.ceil(amount)} XP enregistrés avec succès pour ${userId} (Nouveau Total: ${updatedProgress.totalXp}, Niveau: ${updatedProgress.level})`,
        );
      }

      if (this.playerChallengeService) {
        await this.playerChallengeService.recordVerifiedProgress(userId, {
          actionType: 'any_game_played',
          eventId: `multiplayer:${roomCode || source}:${userId}`,
        });
      }
    } catch (err) {
      this.logger.warn(
        `Erreur attribution XP multijoueur pour ${userId}:`,
        err,
      );
    }
  }

  /**
   * Clôture automatique des salons non démarrés arrivés à expiration (TTL).
   * Appelé périodiquement par le MultiplayerExpirationScheduler.
   * Ne touche JAMAIS aux parties en cours (IN_PROGRESS) ni terminées (FINISHED).
   */
  async expirePendingSessions(): Promise<number> {
    const now = new Date();
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

    const expiredSessions = await this.prisma.duelSession.findMany({
      where: {
        status: { in: ['WAITING', 'READY'] },
        OR: [
          { expiresAt: { lte: now } },
          { expiresAt: null, createdAt: { lte: thirtyMinutesAgo } },
        ],
      },
      include: { players: true },
      take: 50,
    });

    if (expiredSessions.length === 0) return 0;

    let count = 0;
    for (const session of expiredSessions) {
      try {
        const updated = await this.prisma.duelSession.updateMany({
          where: {
            id: session.id,
            status: { in: ['WAITING', 'READY'] },
          },
          data: {
            status: 'EXPIRED',
            finishedAt: now,
          },
        });

        if (updated.count > 0) {
          count++;
          this.logger.log(
            `⏳ [MultiplayerService] Salon ${session.code} automatiquement fermé après expiration (créé à ${session.createdAt.toISOString()})`,
          );

          await this.redisService.del(
            `duel:snapshot_questions:${session.code}`,
          );
          await this.redisService.del(`duel:spectator:${session.code}`);

          await this.redisService.publish(REALTIME_CHANNELS.DUEL, {
            event: SOCKET_EVENTS.DUEL_SESSION_EXPIRED,
            code: session.code,
            data: {
              code: session.code,
              status: 'EXPIRED',
              reason: 'LOBBY_TIMEOUT',
              messageMg:
                'Tapitra ny fe-potoana fiandrasana. Nofaranana ny salon.',
              messageFr:
                'Le délai maximal d’attente est dépassé. Le salon a expiré.',
            },
            closeRoom: true,
          });
        }
      } catch (err) {
        this.logger.warn(
          `Erreur lors de la clôture du salon expiré ${session.code} : ${String(err)}`,
        );
      }
    }

    // Nettoyage des sessions IN_PROGRESS orphelines (abandonnées sans clôture depuis > 15 minutes)
    try {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      const abandonedInProgress = await this.prisma.duelSession.updateMany({
        where: {
          status: 'IN_PROGRESS',
          updatedAt: { lte: fifteenMinutesAgo },
        },
        data: {
          status: 'EXPIRED',
          finishedAt: now,
        },
      });

      if (abandonedInProgress.count > 0) {
        count += abandonedInProgress.count;
        this.logger.log(
          `🧹 [MultiplayerService] ${abandonedInProgress.count} partie(s) orpheline(s) en statut IN_PROGRESS automatiquement clôturée(s).`,
        );
      }
    } catch (err) {
      this.logger.warn(
        `Erreur lors de la clôture des parties orphelines IN_PROGRESS : ${String(err)}`,
      );
    }

    return count;
  }

  /**
   * Indicateurs et métriques du système multijoueur (Observabilité & Administration).
   */
  async getMultiplayerMetrics() {
    const [
      waiting,
      ready,
      starting,
      inProgress,
      finished,
      cancelled,
      expired,
      totalPlayers,
    ] = await Promise.all([
      this.prisma.duelSession.count({ where: { status: 'WAITING' } }),
      this.prisma.duelSession.count({ where: { status: 'READY' } }),
      this.prisma.duelSession.count({ where: { status: 'STARTING' } }),
      this.prisma.duelSession.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.duelSession.count({ where: { status: 'FINISHED' } }),
      this.prisma.duelSession.count({ where: { status: 'CANCELLED' } }),
      this.prisma.duelSession.count({ where: { status: 'EXPIRED' } }),
      this.prisma.duelPlayer.count(),
    ]);

    return {
      waiting,
      ready,
      starting,
      inProgress,
      finished,
      cancelled,
      expired,
      totalSessions:
        waiting +
        ready +
        starting +
        inProgress +
        finished +
        cancelled +
        expired,
      totalPlayers,
      serverTime: Date.now(),
    };
  }

  /**
   * Récupère les données publiques des questions sans révéler les réponses (Zero-Knowledge anti-triche).
   */
  private async getPublicQuestions(
    gameType: MultiplayerGameTypeEnum | string,
    questionIds: string[],
    customQuizSetId?: string | null,
    roomCode?: string,
  ): Promise<PublicMultiplayerQuestion[]> {
    if (customQuizSetId) {
      const questions = await this.prisma.userQuestion.findMany({
        where: { id: { in: questionIds } },
        select: {
          id: true,
          questionMg: true,
          questionFr: true,
          choices: true,
          gameType: true,
        },
      });

      const questionMap = new Map(questions.map((q) => [q.id, q]));
      const result: PublicMultiplayerQuestion[] = [];

      questionIds.forEach((id, index) => {
        const q = questionMap.get(id);
        if (q) {
          result.push({
            id: q.id,
            orderIndex: index,
            questionText: q.questionMg,
            questionTextFr: q.questionFr || undefined,
            gameType: q.gameType as MultiplayerGameTypeEnum,
            choices:
              q.gameType === 'TRUE_FALSE'
                ? ['true', 'false']
                : roomCode && q.gameType === 'QUIZ'
                  ? deterministicShuffle(q.choices || [], `${roomCode}:${q.id}`)
                  : q.choices || [],
          });
        }
      });
      return result;
    }

    if (String(gameType) === 'TRUE_FALSE') {
      const questions = await this.prisma.trueFalseQuestion.findMany({
        where: { id: { in: questionIds } },
        select: {
          id: true,
          questionMg: true,
          questionFr: true,
        },
      });

      const questionMap = new Map(questions.map((q) => [q.id, q]));
      const result: PublicMultiplayerQuestion[] = [];

      questionIds.forEach((id, index) => {
        const q = questionMap.get(id);
        if (q) {
          result.push({
            id: q.id,
            orderIndex: index,
            questionText: q.questionMg || '',
            questionTextFr: q.questionFr || undefined,
            gameType: MultiplayerGameTypeEnum.TRUE_FALSE,
            choices: ['true', 'false'],
          });
        }
      });

      return result;
    } else if (String(gameType) === 'QUIZ') {
      const questions = await this.prisma.civicQuizQuestion.findMany({
        where: { id: { in: questionIds } },
        select: {
          id: true,
          prompt: true,
          choices: true,
          explanation: true,
        },
      });

      const questionMap = new Map(questions.map((q) => [q.id, q]));
      const result: PublicMultiplayerQuestion[] = [];

      questionIds.forEach((id, index) => {
        const q = questionMap.get(id);
        if (q) {
          result.push({
            id: q.id,
            orderIndex: index,
            questionText: q.prompt,
            questionTextFr: undefined,
            gameType: MultiplayerGameTypeEnum.QUIZ,
            choices: roomCode
              ? deterministicShuffle(q.choices, `${roomCode}:${q.id}`)
              : q.choices,
          });
        }
      });

      return result;
    } else {
      const questions = await this.prisma.missingWordQuestion.findMany({
        where: { id: { in: questionIds } },
        select: {
          id: true,
          template: true,
          choices: true,
          french: true,
          correctWord: true,
        },
      });

      const questionMap = new Map(questions.map((q) => [q.id, q]));
      const result: PublicMultiplayerQuestion[] = [];

      questionIds.forEach((id, index) => {
        const q = questionMap.get(id);
        if (q) {
          const blankPrompt =
            q.template && q.template.length > 0
              ? q.template.join(' ______ ')
              : '______';
          const allChoices = Array.from(
            new Set([q.correctWord, ...(q.choices || [])]),
          ).sort(() => Math.random() - 0.5);

          result.push({
            id: q.id,
            orderIndex: index,
            questionText: blankPrompt,
            questionTextFr: q.french || undefined,
            gameType: MultiplayerGameTypeEnum.MISSING_WORD,
            choices: allChoices,
          });
        }
      });

      return result;
    }
  }
}
