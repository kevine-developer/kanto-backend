import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminUsersService } from './admin-users.service.js';
import { REALTIME_CHANNELS } from '../realtime/realtime.constants.js';
import { CACHE_KEYS } from '../common/constants/cache.constant.js';

describe('AdminUsersService - updateTier', () => {
  let service: AdminUsersService;
  let prismaMock: any;
  let auditServiceMock: any;
  let eventNotificationServiceMock: any;
  let redisMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
      },
      session: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      oAuthRefreshToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    auditServiceMock = {
      logAction: jest
        .fn()
        .mockImplementation(() => Promise.resolve({ id: 'audit_1' })),
    };

    eventNotificationServiceMock = {
      dispatchNotificationEvent: jest
        .fn()
        .mockImplementation(() => Promise.resolve()),
    };

    redisMock = {
      del: jest.fn().mockResolvedValue(true),
      delByPattern: jest.fn().mockResolvedValue(true),
      publish: jest.fn().mockResolvedValue(undefined),
    };

    service = new AdminUsersService(
      prismaMock,
      auditServiceMock,
      eventNotificationServiceMock,
      redisMock,
    );
  });

  it('doit refuser une valeur de tier inconnue', async () => {
    await expect(
      service.updateTier('user_1', 'INVALID_TIER', 'admin_1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('doit lever NotFoundException si l utilisateur n existe pas', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.updateTier('non_existent', 'VIP', 'admin_1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('doit attribuer le statut VIP et consigner la désactivation des publicités dans le journal d audit', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user_1',
      name: 'Rasoa',
      email: 'rasoa@kanto.mg',
      role: 'USER',
      tier: 'FREE',
    });

    prismaMock.user.update.mockResolvedValueOnce({
      id: 'user_1',
      name: 'Rasoa',
      email: 'rasoa@kanto.mg',
      role: 'USER',
      tier: 'VIP',
    });

    const result = await service.updateTier('user_1', 'VIP', 'admin_1');

    expect(result.success).toBe(true);
    expect(result.message).toContain('publicités sont désactivées');
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user_1' },
        data: { tier: 'VIP', tierExpiresAt: null },
      }),
    );
    expect(auditServiceMock.logAction).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'USER_TIER_CHANGED',
        userId: 'admin_1',
        targetId: 'user_1',
        details: expect.objectContaining({
          previousTier: 'FREE',
          newTier: 'VIP',
          adsDisabled: true,
        }),
      }),
    );
  });

  it('doit permettre de rétrograder un compte VIP vers FREE et réactiver les publicités', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user_2',
      name: 'Rakoto',
      email: 'rakoto@kanto.mg',
      role: 'USER',
      tier: 'VIP',
    });

    prismaMock.user.update.mockResolvedValueOnce({
      id: 'user_2',
      name: 'Rakoto',
      email: 'rakoto@kanto.mg',
      role: 'USER',
      tier: 'FREE',
    });

    const result = await service.updateTier('user_2', 'FREE', 'admin_1');

    expect(result.success).toBe(true);
    expect(result.message).toContain('publicités standard sont actives');
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user_2' },
        data: { tier: 'FREE', tierExpiresAt: null },
      }),
    );
  });

  describe('Sécurité bootstrap & révocation (KANTO-SEC-003 / KANTO-SEC-006)', () => {
    it('ensureDefaultAdmin ne promeut jamais un utilisateur non-ADMIN existant', async () => {
      const prevEmail = process.env.DEFAULT_ADMIN_EMAIL;
      process.env.DEFAULT_ADMIN_EMAIL = 'simple-user@kanto.mg';
      try {
        prismaMock.user.findUnique.mockResolvedValueOnce({
          id: 'user_std',
          email: 'simple-user@kanto.mg',
          role: 'USER',
          emailVerified: false,
        });

        await service.ensureDefaultAdmin();

        expect(prismaMock.user.update).not.toHaveBeenCalled();
      } finally {
        if (prevEmail === undefined) delete process.env.DEFAULT_ADMIN_EMAIL;
        else process.env.DEFAULT_ADMIN_EMAIL = prevEmail;
      }
    });

    it('ensureDefaultAdmin ignore la création en production sans AUTO_CREATE_ADMIN=true', async () => {
      const prevEmail = process.env.DEFAULT_ADMIN_EMAIL;
      const prevEnv = process.env.NODE_ENV;
      const prevAuto = process.env.AUTO_CREATE_ADMIN;
      process.env.DEFAULT_ADMIN_EMAIL = 'new-admin@kanto.mg';
      process.env.NODE_ENV = 'production';
      process.env.AUTO_CREATE_ADMIN = 'false';

      try {
        prismaMock.user.findUnique.mockResolvedValueOnce(null);

        await service.ensureDefaultAdmin();

        expect(prismaMock.user.count).not.toHaveBeenCalled();
        expect(prismaMock.user.update).not.toHaveBeenCalled();
      } finally {
        if (prevEmail === undefined) delete process.env.DEFAULT_ADMIN_EMAIL;
        else process.env.DEFAULT_ADMIN_EMAIL = prevEmail;
        process.env.NODE_ENV = prevEnv;
        if (prevAuto === undefined) delete process.env.AUTO_CREATE_ADMIN;
        else process.env.AUTO_CREATE_ADMIN = prevAuto;
      }
    });

    it('ensureDefaultAdmin n ajoute pas un autre administrateur si au moins un ADMIN existe déjà', async () => {
      const prevEmail = process.env.DEFAULT_ADMIN_EMAIL;
      const prevAuto = process.env.AUTO_CREATE_ADMIN;
      process.env.DEFAULT_ADMIN_EMAIL = 'second-admin@kanto.mg';
      process.env.AUTO_CREATE_ADMIN = 'true';

      try {
        prismaMock.user.findUnique.mockResolvedValueOnce(null);
        prismaMock.user.count.mockResolvedValueOnce(1);

        await service.ensureDefaultAdmin();

        expect(prismaMock.user.update).not.toHaveBeenCalled();
      } finally {
        if (prevEmail === undefined) delete process.env.DEFAULT_ADMIN_EMAIL;
        else process.env.DEFAULT_ADMIN_EMAIL = prevEmail;
        if (prevAuto === undefined) delete process.env.AUTO_CREATE_ADMIN;
        else process.env.AUTO_CREATE_ADMIN = prevAuto;
      }
    });

    it('banUser révoque les sessions, les refresh tokens OAuth et invalide le cache statut Redis', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'user_bad',
        email: 'bad@kanto.mg',
        name: 'Bad',
        role: 'USER',
      });
      prismaMock.user.update.mockResolvedValueOnce({
        id: 'user_bad',
        name: 'Bad',
        email: 'bad@kanto.mg',
        banned: true,
        banReason: 'Abus répétés',
        banExpires: null,
      });

      await service.banUser('user_bad', 'Abus répétés', null, 'admin_1');

      expect(prismaMock.session.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user_bad' },
      });
      expect(prismaMock.oAuthRefreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user_bad', revokedAt: null },
        }),
      );
      expect(redisMock.del).toHaveBeenCalledWith('user:status:user_bad');
    });

    it('unbanUser invalide immédiatement le cache statut Redis', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'user_bad',
        email: 'bad@kanto.mg',
        name: 'Bad',
        banned: true,
      });
      prismaMock.user.update.mockResolvedValueOnce({
        id: 'user_bad',
        name: 'Bad',
        email: 'bad@kanto.mg',
        banned: false,
      });

      await service.unbanUser('user_bad', 'admin_1');

      expect(redisMock.del).toHaveBeenCalledWith('user:status:user_bad');
    });

    it('updateTier et updateRole propagent immédiatement le profil via Redis Pub/Sub', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'user_1',
        name: 'Rasoa',
        email: 'rasoa@kanto.mg',
        role: 'USER',
        tier: 'FREE',
      });
      prismaMock.user.update.mockResolvedValueOnce({
        id: 'user_1',
        name: 'Rasoa',
        email: 'rasoa@kanto.mg',
        role: 'USER',
        tier: 'VIP',
        tierExpiresAt: null,
      });

      await service.updateTier('user_1', 'VIP', 'admin_1');
      expect(redisMock.del).toHaveBeenCalledWith('user:status:user_1');
      expect(redisMock.publish).toHaveBeenCalledWith(
        REALTIME_CHANNELS.USER_PROFILE,
        expect.objectContaining({
          userId: 'user_1',
          user: expect.objectContaining({ tier: 'VIP' }),
          source: 'admin.updateTier',
        }),
      );

      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'user_1',
        name: 'Rasoa',
        email: 'rasoa@kanto.mg',
        role: 'USER',
        tier: 'VIP',
      });
      prismaMock.user.update.mockResolvedValueOnce({
        id: 'user_1',
        name: 'Rasoa',
        email: 'rasoa@kanto.mg',
        role: 'MODERATOR',
        tier: 'VIP',
      });

      await service.updateRole('user_1', 'MODERATOR', 'admin_1');
      expect(redisMock.delByPattern).toHaveBeenCalledWith(
        CACHE_KEYS.LEADERBOARD_PATTERN,
      );
      expect(redisMock.publish).toHaveBeenCalledWith(
        REALTIME_CHANNELS.USER_PROFILE,
        expect.objectContaining({
          userId: 'user_1',
          user: expect.objectContaining({ role: 'MODERATOR' }),
          source: 'admin.updateRole',
        }),
      );
    });
  });
});
