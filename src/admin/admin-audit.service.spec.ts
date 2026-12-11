import { jest } from '@jest/globals';
import { AdminAuditService } from './admin-audit.service.js';

describe('AdminAuditService', () => {
  let service: AdminAuditService;
  let mockPrisma: {
    adminAuditLog: {
      create: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
      count: jest.Mock<(...args: unknown[]) => Promise<number>>;
      findMany: jest.Mock<(...args: unknown[]) => Promise<unknown[]>>;
    };
  };

  beforeEach(() => {
    mockPrisma = {
      adminAuditLog: {
        create: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
      },
    };
    service = new AdminAuditService(mockPrisma as never);
  });

  it('filtre les logs par action, targetType et recherche globale insensible à la casse', async () => {
    mockPrisma.adminAuditLog.count.mockResolvedValueOnce(1);
    mockPrisma.adminAuditLog.findMany.mockResolvedValueOnce([
      {
        id: 'log-1',
        userId: 'admin-1',
        userName: 'Kevine',
        action: 'USER_BANNED',
        targetType: 'USER',
        targetId: 'user-99',
        targetLabel: 'rasoa@kanto.mg',
        reason: 'Spam',
        createdAt: new Date(),
      },
    ]);

    const res = await service.listLogs({
      page: '1',
      limit: '25',
      action: 'USER_BANNED',
      targetType: 'USER',
      search: 'rasoa',
    });

    expect(mockPrisma.adminAuditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          action: 'USER_BANNED',
          targetType: 'USER',
          OR: expect.arrayContaining([
            { targetLabel: { contains: 'rasoa', mode: 'insensitive' } },
          ]),
        }),
        skip: 0,
        take: 25,
      }),
    );
    expect(res.data).toHaveLength(1);
    expect(res.meta.total).toBe(1);
  });
});
