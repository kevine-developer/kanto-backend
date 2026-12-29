import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ContributionsService } from './contributions.service.js';
import { DuplicateDetectionService } from './duplicate-detection.service.js';
import { ContentModerationService } from './moderation/content-moderation.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { EventNotificationService } from '../notifications/event-notification.service.js';
import { RedisService } from '../redis/redis.service.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../test-utils/mock-prisma.factory.js';
import { createAvailableRedisMock } from '../test-utils/mock-redis.factory.js';

describe('ContributionsService - Deadlines & Permissions', () => {
  let service: ContributionsService;
  let prismaMock: PrismaMock;
  const mockNotificationsService = {
    create: (jest.fn as any)().mockResolvedValue({}),
    createNotification: (jest.fn as any)().mockResolvedValue({}),
  };
  const mockEventNotificationService = {
    dispatchNotificationEvent: (jest.fn as any)().mockResolvedValue({
      success: true,
    }),
  };
  const mockRedisService = createAvailableRedisMock();
  const mockDuplicateDetectionService = {
    detectDuplicate: (jest.fn as any)().mockResolvedValue({
      isDuplicate: false,
      score: 0,
      targetId: null,
      targetType: null,
      targetTitle: null,
    }),
    normalizeText: (jest.fn as any)().mockImplementation(
      (text: string) => text,
    ),
  };
  const mockContentModerationService = new ContentModerationService();

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContributionsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: NotificationsService, useValue: mockNotificationsService },
        {
          provide: EventNotificationService,
          useValue: mockEventNotificationService,
        },
        { provide: RedisService, useValue: mockRedisService },
        {
          provide: DuplicateDetectionService,
          useValue: mockDuplicateDetectionService,
        },
        {
          provide: ContentModerationService,
          useValue: mockContentModerationService,
        },
      ],
    }).compile();

    service = module.get<ContributionsService>(ContributionsService);
  });

  describe('update() - Règle de verrouillage des soumissions (aucun délai de dépassement)', () => {
    it('doit autoriser la modification d un brouillon par l auteur sans limite de temps', async () => {
      const oldDate = new Date(Date.now() - 200 * 60 * 60 * 1000); // 200h passées (aucun délai de dépassement)
      const mockContrib = {
        id: 'c1',
        userId: 'u1',
        status: 'DRAFT',
        createdAt: oldDate,
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
      prismaMock.contribution.update.mockResolvedValue({
        ...mockContrib,
        meaning: 'Nouveau sens',
      } as any);

      const result = await service.update('c1', 'u1', 'USER', {
        meaning: 'Nouveau sens',
      });

      expect(result.success).toBe(true);
      expect(prismaMock.contribution.update).toHaveBeenCalled();
    });

    it('doit rejeter avec CONTRIBUTION_PENDING_REVIEW_LOCKED si la contribution est soumise pour vérification', async () => {
      const recentDate = new Date(); // Même tout juste créée
      const mockContrib = {
        id: 'c1',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        createdAt: recentDate,
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);

      await expect(
        service.update('c1', 'u1', 'USER', { meaning: 'Trop tard' }),
      ).rejects.toThrow(BadRequestException);

      try {
        await service.update('c1', 'u1', 'USER', { meaning: 'Trop tard' });
      } catch (err: any) {
        expect(err.getResponse()).toMatchObject({
          statusCode: 400,
          error: 'CONTRIBUTION_PENDING_REVIEW_LOCKED',
        });
      }
    });

    it('doit autoriser un ADMIN à modifier même si la contribution est en PENDING_REVIEW', async () => {
      const oldDate = new Date(Date.now() - 100 * 60 * 60 * 1000); // Il y a 100h
      const mockContrib = {
        id: 'c1',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        textMg: 'Ohabolana taloha',
        textFr: 'Proverbe ancien',
        createdAt: oldDate,
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
      prismaMock.contribution.update.mockResolvedValue({
        ...mockContrib,
        meaning: 'Modifié par admin',
      } as any);

      const result = await service.update('c1', 'admin_1', 'ADMIN', {
        meaning: 'Modifié par admin',
      });

      expect(result.success).toBe(true);
      expect(prismaMock.contribution.update).toHaveBeenCalled();
    });

    it('doit refuser avec ForbiddenException si l utilisateur n est ni auteur ni admin', async () => {
      const mockContrib = {
        id: 'c1',
        userId: 'u1',
        createdAt: new Date(),
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);

      await expect(
        service.update('c1', 'autre_user', 'USER', { meaning: 'Piratage' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('doit renvoyer NotFoundException si la contribution n existe pas', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue(null);

      await expect(
        service.update('inconnu', 'u1', 'USER', { meaning: 'Test' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove() - Suppression définitive (Auteur sur non-publiée / Admin sur tout)', () => {
    it('doit autoriser l auteur à supprimer définitivement sa contribution en PENDING_REVIEW', async () => {
      const mockContrib = {
        id: 'c1',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        officialItemId: null,
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
      prismaMock.contribution.delete.mockResolvedValue(mockContrib as any);

      const result = await service.remove('c1', 'u1', 'USER');

      expect(result.success).toBe(true);
      expect(result.deleted).toBe(true);
      expect(prismaMock.contribution.delete).toHaveBeenCalledWith({
        where: { id: 'c1' },
      });
    });

    it('doit autoriser l auteur à supprimer définitivement une contribution en CHANGES_REQUESTED ou REJECTED', async () => {
      for (const status of ['CHANGES_REQUESTED', 'REJECTED']) {
        const mockContrib = {
          id: `c-${status.toLowerCase()}`,
          userId: 'u1',
          status,
          officialItemId: null,
        };
        prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
        prismaMock.contribution.delete.mockResolvedValue(mockContrib as any);

        const result = await service.remove(mockContrib.id, 'u1', 'USER');

        expect(result.success).toBe(true);
        expect(result.deleted).toBe(true);
        expect(prismaMock.contribution.delete).toHaveBeenCalledWith({
          where: { id: mockContrib.id },
        });
      }
    });

    it('doit refuser la suppression par l auteur d une contribution APPROVED ou ARCHIVED', async () => {
      for (const status of ['APPROVED', 'ARCHIVED']) {
        prismaMock.contribution.findUnique.mockResolvedValue({
          id: `c-${status.toLowerCase()}`,
          userId: 'u1',
          status,
          officialItemId: status === 'APPROVED' ? 'item-1' : null,
        } as any);

        await expect(
          service.remove(`c-${status.toLowerCase()}`, 'u1', 'USER'),
        ).rejects.toThrow(BadRequestException);
      }
    });

    it('doit autoriser un ADMIN à supprimer définitivement toute contribution (y compris PENDING_REVIEW et APPROVED)', async () => {
      const mockPending = {
        id: 'c-pend-adm',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        officialItemId: null,
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockPending as any);
      prismaMock.contribution.delete.mockResolvedValue(mockPending as any);

      const pendingRes = await service.remove('c-pend-adm', 'admin_1', 'ADMIN');
      expect(pendingRes.success).toBe(true);
      expect(pendingRes.deleted).toBe(true);
      expect(pendingRes.hadOfficialItem).toBe(false);

      const mockApproved = {
        id: 'c-app-adm',
        userId: 'u1',
        status: 'APPROVED',
        officialItemId: 'official-123',
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockApproved as any);
      prismaMock.contribution.delete.mockResolvedValue(mockApproved as any);

      const approvedRes = await service.remove('c-app-adm', 'admin_1', 'ADMIN');
      expect(approvedRes.success).toBe(true);
      expect(approvedRes.deleted).toBe(true);
      expect(approvedRes.hadOfficialItem).toBe(true);
      expect(prismaMock.contribution.delete).toHaveBeenCalledWith({
        where: { id: 'c-app-adm' },
      });
    });

    it('doit refuser avec ForbiddenException si l utilisateur n est pas l auteur ni admin', async () => {
      const mockContrib = {
        id: 'c1',
        userId: 'u1',
        createdAt: new Date(),
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);

      await expect(service.remove('c1', 'voleur', 'USER')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('doit renvoyer NotFoundException si la contribution n existe pas', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue(null);

      await expect(service.remove('inexistant', 'u1', 'USER')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('doit autoriser la suppression d un brouillon (DRAFT) même après plus de 24h', async () => {
      const oldDate = new Date(Date.now() - 72 * 60 * 60 * 1000); // 72h
      const mockDraft = {
        id: 'draft-1',
        userId: 'u1',
        status: 'DRAFT',
        createdAt: oldDate,
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockDraft as any);
      prismaMock.contribution.delete.mockResolvedValue(mockDraft as any);

      const result = await service.remove('draft-1', 'u1', 'USER');
      expect(result.success).toBe(true);
      expect(prismaMock.contribution.delete).toHaveBeenCalledWith({
        where: { id: 'draft-1' },
      });
    });
  });

  describe('Modération et Décisions Administratives', () => {
    it('doit rejeter une contribution avec motif et enregistrer adminFeedback', async () => {
      const mockContrib = {
        id: 'c-rej',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        textMg: 'Ohabolana',
        category: 'PROVERBE',
        user: { id: 'u1', name: 'Auteur', email: 'auteur@kanto.mg' },
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
      prismaMock.contribution.update.mockResolvedValue({
        ...mockContrib,
        status: 'REJECTED',
        adminFeedback: 'Contenu non conforme aux règles',
      } as any);

      const result = await service.validate(
        'c-rej',
        false,
        'admin-1',
        'Contenu non conforme aux règles',
      );

      expect(result.success).toBe(true);
      expect(result.status).toBe('REJECTED');
      expect(prismaMock.contribution.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'c-rej' },
          data: expect.objectContaining({
            status: 'REJECTED',
            adminFeedback: 'Contenu non conforme aux règles',
          }),
        }),
      );
    });

    it('doit demander des modifications (CHANGES_REQUESTED) avec consignes', async () => {
      const mockContrib = {
        id: 'c-chg',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        textMg: 'Kabary',
        category: 'KABARY',
        user: { id: 'u1', name: 'Auteur', email: 'auteur@kanto.mg' },
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
      prismaMock.contribution.update.mockResolvedValue({
        ...mockContrib,
        status: 'CHANGES_REQUESTED',
        adminFeedback: 'Veuillez préciser la région d origine',
      } as any);

      const result = await service.validate(
        'c-chg',
        false,
        'admin-1',
        'Veuillez préciser la région d origine',
        true, // requestChanges
      );

      expect(result.success).toBe(true);
      expect(result.status).toBe('CHANGES_REQUESTED');
    });

    it('doit approuver une contribution avec +50 XP et passer le statut à APPROVED', async () => {
      const mockContrib = {
        id: 'c-appr',
        userId: 'u1',
        status: 'PENDING_REVIEW',
        category: 'PROVERBE',
        textMg: 'Ny fihavanana toy ny kofehin-landy',
        textFr: 'La fraternité est comme le fil de soie',
        meaning: 'Valeur sacrée',
        region: 'Imerina',
      };
      prismaMock.contribution.findUnique.mockResolvedValue(mockContrib as any);
      prismaMock.$transaction.mockImplementation((callback: any) => {
        return callback({
          contribution: {
            update: (jest.fn as any)().mockResolvedValue({
              ...mockContrib,
              status: 'APPROVED',
            }),
          },
          malagasyItem: {
            findFirst: (jest.fn as any)().mockResolvedValue(null),
            findUnique: (jest.fn as any)().mockResolvedValue(null),
            create: (jest.fn as any)().mockResolvedValue({ id: 'item-1' }),
          },
          userProgress: {
            upsert: (jest.fn as any)().mockResolvedValue({
              totalXp: 50,
              level: 1,
            }),
          },
        });
      });

      const result = await service.validate(
        'c-appr',
        true,
        'admin-1',
        'Validé',
      );

      expect(result.success).toBe(true);
      expect(result.status).toBe('APPROVED');
    });
  });

  describe('voteContribution() - Intégrité et Sécurité', () => {
    it('doit refuser le vote si la contribution n est pas au statut APPROVED', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-pending',
        userId: 'author-1',
        status: 'PENDING_REVIEW',
        score: 0,
      } as any);

      await expect(
        service.voteContribution('user-2', 'c-pending', 1),
      ).rejects.toThrow(BadRequestException);
    });

    it('doit interdire l auto-vote par l auteur de la contribution', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-approved',
        userId: 'author-1',
        status: 'APPROVED',
        score: 5,
      } as any);

      await expect(
        service.voteContribution('author-1', 'c-approved', 1),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Confidentialité stricte : uniquement APPROVED visible publiquement', () => {
    it('findCommunity doit forcer status APPROVED même si un autre statusFilter est fourni', async () => {
      prismaMock.contribution.findMany.mockResolvedValue([]);

      await service.findCommunity(undefined, 'user-1', 20, 'DRAFT');

      expect(prismaMock.contribution.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'APPROVED',
          }),
        }),
      );
    });

    it('doit renvoyer NotFoundException pour tout statut non APPROVED demandé par un tiers non-admin', async () => {
      for (const status of [
        'DRAFT',
        'PENDING_REVIEW',
        'CHANGES_REQUESTED',
        'REJECTED',
        'ARCHIVED',
      ]) {
        prismaMock.contribution.findUnique.mockResolvedValue({
          id: `c-${status.toLowerCase()}`,
          userId: 'author-1',
          status,
          textMg: 'Ohabolana',
          textFr: 'Proverbe',
          meaning: 'Sens',
        } as any);

        await expect(
          service.findOne(`c-${status.toLowerCase()}`, 'other-user', 'USER'),
        ).rejects.toThrow(NotFoundException);

        await expect(
          service.getComments(`c-${status.toLowerCase()}`, 'other-user', 'USER'),
        ).rejects.toThrow(NotFoundException);
      }
    });

    it('doit autoriser la lecture publique d une contribution APPROVED sans exposer adminFeedback', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-approved',
        userId: 'author-1',
        status: 'APPROVED',
        textMg: 'Ohabolana',
        textFr: 'Proverbe',
        meaning: 'Sens',
        adminFeedback: 'Note interne',
        moderationReason: 'Motif admin',
      } as any);
      prismaMock.contribution.update.mockResolvedValue({} as any);

      const result = await service.findOne('c-approved', 'other-user', 'USER');
      expect(result.id).toBe('c-approved');
      expect(result.adminFeedback).toBeUndefined();
      expect(result.moderationReason).toBeUndefined();
    });

    it('doit refuser addComment, incrementView et reportContribution sur une contribution non APPROVED', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-pending',
        userId: 'author-1',
        status: 'PENDING_REVIEW',
        textMg: 'Ohabolana',
      } as any);

      await expect(
        service.addComment('other-user', 'c-pending', { content: 'Test' }),
      ).rejects.toThrow(BadRequestException);

      await expect(service.incrementView('c-pending')).rejects.toThrow(
        NotFoundException,
      );

      await expect(
        service.reportContribution('other-user', 'c-pending', 'SPAM'),
      ).rejects.toThrow(NotFoundException);
    });

    it('doit autoriser l accès aux commentaires d un DRAFT à son auteur', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-draft',
        userId: 'author-1',
        status: 'DRAFT',
      } as any);
      (prismaMock as any).contributionComment = {
        findMany: (jest.fn as any)().mockResolvedValue([]),
      };

      const comments = await service.getComments('c-draft', 'author-1', 'USER');
      expect(comments).toEqual([]);
    });

    it('doit autoriser l accès à l auteur pour sa propre contribution non encore approuvée', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-pending',
        userId: 'author-1',
        status: 'PENDING_REVIEW',
        textMg: 'Ohabolana',
        textFr: 'Proverbe',
        meaning: 'Sens',
        adminFeedback: 'Note admin',
      } as any);
      prismaMock.contribution.update.mockResolvedValue({} as any);

      const result = await service.findOne('c-pending', 'author-1', 'USER');
      expect(result.id).toBe('c-pending');
      expect(result.adminFeedback).toBe('Note admin');
    });

    it('doit autoriser l accès à un administrateur même si non approuvée', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-pending',
        userId: 'author-1',
        status: 'PENDING_REVIEW',
        textMg: 'Ohabolana',
        textFr: 'Proverbe',
        meaning: 'Sens',
      } as any);
      prismaMock.contribution.update.mockResolvedValue({} as any);

      const result = await service.findOne('c-pending', 'admin-id', 'ADMIN');
      expect(result.id).toBe('c-pending');
    });
  });

  describe('Signalements & Commentaires - Sécurité', () => {
    it('doit refuser le signalement de sa propre contribution', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-1',
        userId: 'user-1',
        status: 'APPROVED',
      } as any);

      await expect(
        service.reportContribution('user-1', 'c-1', 'SPAM'),
      ).rejects.toThrow(BadRequestException);
    });

    it('doit rejeter un signalement en double par le même utilisateur', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-1',
        userId: 'author-1',
        status: 'APPROVED',
      } as any);
      prismaMock.contentReport.findFirst.mockResolvedValue({
        id: 'rep-1',
        resolved: false,
      } as any);

      await expect(
        service.reportContribution('reporter-1', 'c-1', 'SPAM'),
      ).rejects.toThrow();
    });

    it('doit refuser un commentaire si la contribution est archivée', async () => {
      prismaMock.contribution.findUnique.mockResolvedValue({
        id: 'c-archived',
        userId: 'author-1',
        status: 'ARCHIVED',
        isDuplicateConfirmed: false,
        markedForDeletionAt: null,
      } as any);

      await expect(
        service.addComment('user-2', 'c-archived', { content: 'Salama' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
