import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import {
  AppClientKeyGuard,
  isAppClientKeyExempt,
  resolveConfiguredAppClientKeys,
} from './app-client-key.guard.js';

function createHttpContext(req: {
  method?: string;
  path?: string;
  originalUrl?: string;
  headers?: Record<string, string | string[] | undefined>;
}): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
}

describe('AppClientKeyGuard', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.APP_CLIENT_KEY;
    delete process.env.APP_CLIENT_KEYS;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('résout APP_CLIENT_KEY et APP_CLIENT_KEYS sans doublon', () => {
    process.env.APP_CLIENT_KEY = 'key-a';
    process.env.APP_CLIENT_KEYS = 'key-a, key-b , , key-c';
    expect(resolveConfiguredAppClientKeys()).toEqual([
      'key-a',
      'key-b',
      'key-c',
    ]);
  });

  it('laisse passer si aucune clé nest configurée (mode compatibilité dev/test)', () => {
    const guard = new AppClientKeyGuard();
    const ctx = createHttpContext({
      method: 'GET',
      path: '/items',
      headers: {},
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('autorise une requête API avec un X-App-Key valide (rotation incluse)', () => {
    process.env.APP_CLIENT_KEYS = 'old-secret-key,new-secret-key';
    const guard = new AppClientKeyGuard();

    expect(
      guard.canActivate(
        createHttpContext({
          method: 'GET',
          path: '/admin/users',
          headers: { 'x-app-key': 'old-secret-key' },
        }),
      ),
    ).toBe(true);

    expect(
      guard.canActivate(
        createHttpContext({
          method: 'POST',
          path: '/items',
          headers: { 'x-app-key': 'new-secret-key' },
        }),
      ),
    ).toBe(true);
  });

  it('refuse (403) les requêtes API sans X-App-Key ou avec une clé invalide', () => {
    process.env.APP_CLIENT_KEY = 'valid-key-123';
    const guard = new AppClientKeyGuard();

    expect(() =>
      guard.canActivate(
        createHttpContext({
          method: 'GET',
          path: '/items',
          headers: {},
        }),
      ),
    ).toThrow(ForbiddenException);

    expect(() =>
      guard.canActivate(
        createHttpContext({
          method: 'GET',
          path: '/admin/users',
          headers: { 'x-app-key': 'wrong-key' },
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('exempte CORS OPTIONS, health, webhooks, API partenaires v1, pages publiques et formulaires bêta', () => {
    process.env.APP_CLIENT_KEY = 'valid-key-123';
    const guard = new AppClientKeyGuard();

    const exemptRequests = [
      { method: 'OPTIONS', path: '/admin/users' },
      { method: 'GET', path: '/' },
      { method: 'GET', path: '/health' },
      { method: 'POST', path: '/webhooks/resend' },
      { method: 'GET', path: '/v1/events' },
      { method: 'GET', path: '/pages/privacy' },
      { method: 'GET', path: '/robots.txt' },
      { method: 'GET', path: '/sitemap.xml' },
      { method: 'GET', path: '/llms.txt' },
      { method: 'GET', path: '/.well-known/assetlinks.json' },
      { method: 'GET', path: '/download' },
      { method: 'POST', path: '/api/beta-testers/register' },
      { method: 'GET', path: '/api/reviews/public' },
      { method: 'GET', path: '/oauth/google/callback' },
      { method: 'GET', path: '/patrimoine/abc123' },
    ];

    for (const req of exemptRequests) {
      expect(isAppClientKeyExempt(req)).toBe(true);
      expect(guard.canActivate(createHttpContext(req))).toBe(true);
    }
  });

  it('distingue navigation HTML navigateur et API JSON sur les chemins partagés', () => {
    process.env.APP_CLIENT_KEY = 'valid-key-123';
    const guard = new AppClientKeyGuard();

    expect(
      guard.canActivate(
        createHttpContext({
          method: 'GET',
          path: '/events',
          headers: { accept: 'text/html,application/xhtml+xml' },
        }),
      ),
    ).toBe(true);

    expect(() =>
      guard.canActivate(
        createHttpContext({
          method: 'GET',
          path: '/events',
          headers: { accept: 'application/json' },
        }),
      ),
    ).toThrow(ForbiddenException);
  });
});
