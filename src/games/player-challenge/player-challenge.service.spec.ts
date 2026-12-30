import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PlayerChallengeService } from './player-challenge.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../../test-utils/mock-prisma.factory.js';
import { PLAYER_CHALLENGE_CATALOG } from './player-challenge.catalog.js';

describe('PlayerChallengeService', () => {
  let service: PlayerChallengeService;
  let prismaMock: PrismaMock;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    (prismaMock.challengeCatalog.upsert as jest.Mock).mockResolvedValue({});
    (prismaMock.userPlayerChallenge.updateMany as jest.Mock).mockResolvedValue({
      count: 0,
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayerChallengeService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<PlayerChallengeService>(PlayerChallengeService);
  });

  it('devrait exclure les défis déjà attribués et ne jamais les relancer', async () => {
    const alreadyAssigned = [{ challengeId: 'chl_quiz_1' }];
    const availableCandidates = [
      {
        ...PLAYER_CHALLENGE_CATALOG[1],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    (prismaMock.userPlayerChallenge.findMany as jest.Mock)
      .mockResolvedValueOnce([]) // currentActive inside tx
      .mockResolvedValueOnce(alreadyAssigned) // pastAssignments inside tx
      .mockResolvedValueOnce([
        {
          id: 'assign_2',
          challengeId: 'chl_riddle_1',
          status: 'AVAILABLE',
          currentProgress: 0,
          targetCount: 2,
          xpReward: 35,
          coinsReward: 5,
          rewardClaimed: false,
          assignedDateKey: '2026-12-09',
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 86400000),
          completedAt: null,
          challenge: availableCandidates[0],
        },
      ]);

    (prismaMock.challengeCatalog.findMany as jest.Mock).mockResolvedValue(
      availableCandidates,
    );
    (prismaMock.userPlayerChallenge.create as jest.Mock).mockResolvedValue({});
    (prismaMock.userPlayerChallenge.count as jest.Mock).mockResolvedValue(2);
    (prismaMock.challengeCatalog.count as jest.Mock).mockResolvedValue(
      PLAYER_CHALLENGE_CATALOG.length,
    );

    const res = await service.getOverview('user_1', 'Indian/Antananarivo');

    expect(prismaMock.challengeCatalog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          id: { notIn: ['chl_quiz_1'] },
        }),
      }),
    );
    expect(res.activeChallenges).toHaveLength(1);
    expect(res.activeChallenges[0].challengeId).toBe('chl_riddle_1');
    expect(res.catalogExhausted).toBe(false);
  });

  it('devrait signaler catalogExhausted=true lorsque tous les défis ont été attribués', async () => {
    (prismaMock.userPlayerChallenge.findMany as jest.Mock)
      .mockResolvedValueOnce([]) // currentActive
      .mockResolvedValueOnce(
        PLAYER_CHALLENGE_CATALOG.map((c) => ({ challengeId: c.id })),
      )
      .mockResolvedValueOnce([]); // activeRows

    (prismaMock.challengeCatalog.findMany as jest.Mock).mockResolvedValue([]);
    (prismaMock.userPlayerChallenge.count as jest.Mock).mockResolvedValue(
      PLAYER_CHALLENGE_CATALOG.length,
    );
    (prismaMock.challengeCatalog.count as jest.Mock).mockResolvedValue(
      PLAYER_CHALLENGE_CATALOG.length,
    );

    const res = await service.getOverview('user_1', 'Indian/Antananarivo');

    expect(res.activeChallenges).toHaveLength(0);
    expect(res.catalogExhausted).toBe(true);
  });

  it('devrait gérer les requêtes simultanées (P2002) sans planter ni dupliquer', async () => {
    (prismaMock.userPlayerChallenge.findMany as jest.Mock)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'assign_concurrent',
          challengeId: 'chl_quiz_1',
          status: 'AVAILABLE',
          currentProgress: 0,
          targetCount: 1,
          xpReward: 30,
          coinsReward: 5,
          rewardClaimed: false,
          assignedDateKey: '2026-12-09',
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 86400000),
          completedAt: null,
          challenge: PLAYER_CHALLENGE_CATALOG[0],
        },
      ]);

    (prismaMock.challengeCatalog.findMany as jest.Mock).mockResolvedValue([
      PLAYER_CHALLENGE_CATALOG[0],
    ]);
    (prismaMock.userPlayerChallenge.create as jest.Mock).mockRejectedValue({
      code: 'P2002',
    });
    (prismaMock.userPlayerChallenge.count as jest.Mock).mockResolvedValue(1);
    (prismaMock.challengeCatalog.count as jest.Mock).mockResolvedValue(15);

    const res = await service.getOverview('user_1');
    expect(res.activeChallenges).toHaveLength(1);
    expect(res.activeChallenges[0].id).toBe('assign_concurrent');
  });

  it('devrait garantir l’idempotence des événements et valider minAccuracy', async () => {
    const assignment = {
      id: 'assign_quiz',
      userId: 'user_1',
      challengeId: 'chl_quiz_1',
      status: 'AVAILABLE',
      currentProgress: 0,
      targetCount: 1,
      xpReward: 30,
      coinsReward: 5,
      rewardClaimed: false,
      assignedDateKey: '2026-12-09',
      processedEvents: ['evt_already'],
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 86400000),
      completedAt: null,
      challenge: PLAYER_CHALLENGE_CATALOG[0], // minAccuracy: 0.5
    };

    (prismaMock.userPlayerChallenge.findMany as jest.Mock).mockResolvedValue([
      assignment,
    ]);
    (prismaMock.challengeCatalog.findMany as jest.Mock).mockResolvedValue([]);
    (prismaMock.userPlayerChallenge.count as jest.Mock).mockResolvedValue(1);
    (prismaMock.challengeCatalog.count as jest.Mock).mockResolvedValue(15);

    // 1. Événement déjà traité -> aucune mise à jour
    await service.reportProgress('user_1', {
      actionType: 'quiz_victory',
      eventId: 'evt_already',
      metadata: { accuracy: 0.9 },
    });
    expect(prismaMock.userPlayerChallenge.update).not.toHaveBeenCalled();

    // 2. Accuracy insuffisante -> aucune mise à jour de progression
    await service.reportProgress('user_1', {
      actionType: 'quiz_victory',
      eventId: 'evt_low_acc',
      metadata: { accuracy: 0.3 },
    });
    expect(prismaMock.userPlayerChallenge.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          currentProgress: expect.anything(),
        }),
      }),
    );

    // 2bis. Accuracy absente alors que minAccuracy est requis -> aucune mise à jour de progression
    await service.reportProgress('user_1', {
      actionType: 'quiz_victory',
      eventId: 'evt_missing_acc',
    });
    expect(prismaMock.userPlayerChallenge.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          currentProgress: expect.anything(),
        }),
      }),
    );

    // 3. Accuracy valide et nouvel eventId -> passage à COMPLETED
    (prismaMock.userPlayerChallenge.updateMany as jest.Mock).mockResolvedValue({
      count: 1,
    });
    await service.reportProgress('user_1', {
      actionType: 'quiz_victory',
      eventId: 'evt_valid',
      metadata: { accuracy: 0.8 },
    });
    expect(prismaMock.userPlayerChallenge.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'assign_quiz' }),
        data: expect.objectContaining({
          currentProgress: 1,
          status: 'COMPLETED',
        }),
      }),
    );
  });

  it('devrait empêcher la double réclamation et créditer les XP atomiquement', async () => {
    const completedAssignment = {
      id: 'assign_1',
      userId: 'user_1',
      challengeId: 'chl_quiz_1',
      status: 'COMPLETED',
      currentProgress: 1,
      targetCount: 1,
      xpReward: 30,
      coinsReward: 5,
      rewardClaimed: false,
      assignedDateKey: '2026-12-09',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 86400000),
      completedAt: new Date(),
      challenge: PLAYER_CHALLENGE_CATALOG[0],
    };

    (prismaMock.userPlayerChallenge.findUnique as jest.Mock).mockResolvedValue(
      completedAssignment,
    );
    (prismaMock.userPlayerChallenge.updateMany as jest.Mock).mockResolvedValue({
      count: 1,
    });
    (prismaMock.userProgress.findUnique as jest.Mock).mockResolvedValue({
      userId: 'user_1',
      totalXp: 0,
      level: 0,
      coins: 0,
      streakDays: 0,
    });
    (prismaMock.userProgress.upsert as jest.Mock).mockResolvedValue({
      userId: 'user_1',
      totalXp: 30,
      level: 0,
      coins: 5,
      streakDays: 0,
    });
    (prismaMock.xpTransaction.create as jest.Mock).mockResolvedValue({});

    const res = await service.claimReward('user_1', 'assign_1');
    expect(res.success).toBe(true);
    expect(res.xpAwarded).toBe(30);
    expect(res.coinsAwarded).toBe(5);
    expect(prismaMock.userProgress.upsert).toHaveBeenCalledTimes(1);

    // Deuxième réclamation : refusée sans créditer à nouveau
    (prismaMock.userPlayerChallenge.findUnique as jest.Mock).mockResolvedValue({
      ...completedAssignment,
      rewardClaimed: true,
    });
    const secondRes = await service.claimReward('user_1', 'assign_1');
    expect(secondRes.success).toBe(false);
    expect(secondRes.xpAwarded).toBe(0);

    // Défi non terminé : erreur BadRequestException
    (prismaMock.userPlayerChallenge.findUnique as jest.Mock).mockResolvedValue({
      ...completedAssignment,
      status: 'IN_PROGRESS',
    });
    await expect(service.claimReward('user_1', 'assign_1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('recordVerifiedProgress délègue au suivi interne et ne propage pas les erreurs', async () => {
    const spy = jest
      .spyOn(service, 'reportProgress')
      .mockResolvedValueOnce({} as any);

    await service.recordVerifiedProgress('user_1', {
      actionType: 'any_game_played',
      eventId: 'evt_internal_1',
    });

    expect(spy).toHaveBeenCalledWith(
      'user_1',
      expect.objectContaining({
        actionType: 'any_game_played',
        eventId: 'evt_internal_1',
      }),
    );

    spy.mockRejectedValueOnce(new Error('DB transient error'));
    await expect(
      service.recordVerifiedProgress('user_1', {
        actionType: 'any_game_played',
        eventId: 'evt_internal_2',
      }),
    ).resolves.toBeNull();
  });
});
