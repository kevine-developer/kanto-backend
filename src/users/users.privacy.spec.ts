import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service.js';

describe('UsersService (Confidentialité & Visibilité)', () => {
  let service: UsersService;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      userProgress: {
        findUnique: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      contribution: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      trueFalseSession: { findMany: jest.fn().mockResolvedValue([]) },
      riddleSession: { findMany: jest.fn().mockResolvedValue([]) },
      civicQuizSession: { findMany: jest.fn().mockResolvedValue([]) },
      duelPlayer: { count: jest.fn().mockResolvedValue(0) },
      duelSession: { findMany: jest.fn().mockResolvedValue([]) },
      userBadge: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      userQuizSet: { findMany: jest.fn().mockResolvedValue([]) },
      friendship: { findFirst: jest.fn().mockResolvedValue(null) },
      encouragement: { findUnique: jest.fn().mockResolvedValue(null) },
    };

    redisMock = {
      delByPattern: jest.fn().mockResolvedValue(true),
    };

    service = new UsersService(
      prismaMock,
      {} as any,
      {} as any,
      undefined,
      undefined,
      redisMock,
    );
  });

  it('retourne les réglages de confidentialité par défaut à true', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'u1',
      showInLeaderboard: true,
      isProfileDiscoverable: true,
      allowFriendRequests: true,
      showStreakPublicly: true,
    });

    const res = await service.getMyPrivacySettings('u1');
    expect(res).toEqual({
      showInLeaderboard: true,
      isProfileDiscoverable: true,
      allowFriendRequests: true,
      showStreakPublicly: true,
    });
  });

  it('invalide le cache leaderboard lorsqu’on masque sa présence du classement', async () => {
    prismaMock.user.update.mockResolvedValueOnce({
      showInLeaderboard: false,
      isProfileDiscoverable: true,
      allowFriendRequests: true,
      showStreakPublicly: true,
    });

    const res = await service.updateMyPrivacySettings('u1', {
      showInLeaderboard: false,
    });

    expect(res.success).toBe(true);
    expect(res.showInLeaderboard).toBe(false);
    expect(redisMock.delByPattern).toHaveBeenCalledWith('leaderboard:cache:*');
  });

  it('bloque l’accès au profil public d’un utilisateur non découvrable pour un non-ami', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'u_private',
      name: 'Prive',
      username: 'prive',
      image: null,
      role: 'USER',
      tier: 'FREE',
      createdAt: new Date(),
      showInLeaderboard: false,
      isProfileDiscoverable: false,
      allowFriendRequests: false,
      showStreakPublicly: false,
    });
    prismaMock.friendship.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.getPublicProfile('u_private', 'u_stranger'),
    ).rejects.toThrow(NotFoundException);
  });

  it('masque la flamme et le rang mondial lorsqu’un ami consulte un profil avec restrictions', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'u_private',
      name: 'Prive',
      username: 'prive',
      image: null,
      role: 'USER',
      tier: 'FREE',
      createdAt: new Date(),
      showInLeaderboard: false,
      isProfileDiscoverable: false,
      allowFriendRequests: false,
      showStreakPublicly: false,
    });
    prismaMock.userProgress.findUnique.mockResolvedValueOnce({
      level: 4,
      totalXp: 2000,
      streakDays: 21,
    });
    prismaMock.friendship.findFirst.mockResolvedValueOnce({
      id: 'fr_1',
      status: 'ACCEPTED',
      senderId: 'u_friend',
      receiverId: 'u_private',
    });

    const profile = await service.getPublicProfile('u_private', 'u_friend');
    expect(profile.stats.rank).toBeNull();
    expect(profile.stats.streakDays).toBe(0);
  });
});
