import { jest } from '@jest/globals';
import {
  ExecutionContext,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AccountStatusGuard } from './account-status.guard.js';
import { ensureRequestSession } from '../security/request-session.util.js';

describe('AccountStatusGuard', () => {
  let guard: AccountStatusGuard;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
      },
    };
    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(true),
    };
    guard = new AccountStatusGuard(prismaMock, redisMock);
  });

  const createMockContext = (user?: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  };

  it('laisse passer les requêtes sans utilisateur identifié (routes publiques)', async () => {
    const ctx = createMockContext(undefined);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('laisse passer un utilisateur au statut ACTIVE et non banni', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u-1',
      banned: false,
      status: 'ACTIVE',
      suspendedUntil: null,
    });

    const ctx = createMockContext({ id: 'u-1' });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(redisMock.set).toHaveBeenCalled();
  });

  it('bloque un utilisateur banni avec code ACCOUNT_BANNED', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u-banned',
      banned: true,
      status: 'ACTIVE',
    });

    const ctx = createMockContext({ id: 'u-banned' });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('bloque un utilisateur temporairement suspendu', async () => {
    const futureDate = new Date(Date.now() + 86400000);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u-suspended',
      banned: false,
      status: 'SUSPENDED',
      suspendedUntil: futureDate,
    });

    const ctx = createMockContext({ id: 'u-suspended' });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('utilise le statut en cache Redis s’il est disponible sans appeler Prisma', async () => {
    redisMock.get.mockResolvedValue({
      banned: false,
      status: 'ACTIVE',
      suspendedUntil: null,
    });

    const ctx = createMockContext({ id: 'u-cached' });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it('échoue fermé (ServiceUnavailableException) si Prisma échoue pour un utilisateur identifié (KANTO-SEC-003)', async () => {
    prismaMock.user.findUnique.mockRejectedValueOnce(
      new Error('Connection terminated unexpectedly'),
    );

    const ctx = createMockContext({ id: 'u-1' });
    await expect(guard.canActivate(ctx)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('laisse passer un contexte non-HTTP sans tenter de vérifier req.user', async () => {
    const wsCtx = {
      getType: () => 'ws',
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(wsCtx)).resolves.toBe(true);
  });

  it('bloque un compte banni même lorsque request.user était initialement absent mais hydraté avant les APP_GUARD', async () => {
    const req: any = {
      headers: { authorization: 'Bearer tok_banned' },
    };
    await ensureRequestSession(req, () =>
      Promise.resolve({
        session: { id: 'sess_1', userId: 'u-banned' },
        user: { id: 'u-banned', role: 'USER' },
      }),
    );

    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'u-banned',
      banned: true,
      status: 'BANNED',
    });

    const ctx = {
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });
});
