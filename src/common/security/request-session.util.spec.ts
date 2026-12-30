import { describe, it, expect, jest } from '@jest/globals';
import {
  ensureRequestSession,
  type RequestWithSession,
} from './request-session.util.js';

describe('request-session.util — Hydratation préalable des sessions (KANTO-SEC-003)', () => {
  it('ne déclenche aucune résolution sur une requête anonyme sans en-têtes auth', async () => {
    const resolver = jest.fn(() => Promise.resolve(null));
    const req: RequestWithSession = { headers: {} };

    const result = await ensureRequestSession(req, resolver);

    expect(result).toBeNull();
    expect(resolver).not.toHaveBeenCalled();
  });

  it('retourne immédiatement si req.user est déjà hydraté', async () => {
    const resolver = jest.fn(() => Promise.resolve(null));
    const req: RequestWithSession = {
      headers: { authorization: 'Bearer tok_123' },
      user: { id: 'usr_1', role: 'USER' },
    };

    const result = await ensureRequestSession(req, resolver);

    expect(result?.user?.id).toBe('usr_1');
    expect(resolver).not.toHaveBeenCalled();
  });

  it('résout et mémoïse la session une seule fois par requête Bearer / Cookie', async () => {
    const resolver = jest.fn(() =>
      Promise.resolve({
        session: { id: 'sess_1', userId: 'usr_banned' },
        user: { id: 'usr_banned', role: 'USER', banned: true },
      }),
    );

    const req: RequestWithSession = {
      headers: { authorization: 'Bearer valid_mobile_token' },
    };

    const first = await ensureRequestSession(req, resolver);
    const second = await ensureRequestSession(req, resolver);

    expect(first?.user?.id).toBe('usr_banned');
    expect(second?.user?.id).toBe('usr_banned');
    expect(req.user?.id).toBe('usr_banned');
    expect(req.session?.session?.id).toBe('sess_1');
    expect(resolver).toHaveBeenCalledTimes(1);
  });

  it('ne mémorise pas une erreur fatale et retourne null proprement si la résolution échoue', async () => {
    const resolver = jest.fn(() => Promise.reject(new Error('DB timeout')));

    const req: RequestWithSession = {
      headers: { cookie: 'better-auth.session_token=abc' },
    };

    const first = await ensureRequestSession(req, resolver);
    const second = await ensureRequestSession(req, resolver);

    expect(first).toBeNull();
    expect(second).toBeNull();
    expect(req.user).toBeUndefined();
    expect(resolver).toHaveBeenCalledTimes(1);
  });
});
