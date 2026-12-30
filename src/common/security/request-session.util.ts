import { Logger } from '@nestjs/common';

const logger = new Logger('RequestSessionUtil');
const SESSION_RESOLVED_SYMBOL = Symbol('kanto.sessionResolved');

export interface SessionUserPayload {
  id: string;
  email?: string;
  role?: string;
  status?: string;
  banned?: boolean;
  [key: string]: unknown;
}

export interface ResolvedRequestSession {
  session?: Record<string, unknown> & { userId?: string };
  user?: SessionUserPayload | null;
  [key: string]: unknown;
}

export interface RequestWithSession {
  headers?: Record<string, string | string[] | undefined>;
  user?: SessionUserPayload | null;
  session?: ResolvedRequestSession | null;
  [SESSION_RESOLVED_SYMBOL]?: boolean;
}

export type SessionResolverFn = (
  req: RequestWithSession,
) => Promise<ResolvedRequestSession | null>;

type BetterAuthRuntime = {
  auth: {
    api: {
      getSession: (opts: {
        headers: Headers;
      }) => Promise<ResolvedRequestSession | null>;
    };
  };
  fromNodeHeaders: (
    headers: Record<string, string | string[] | undefined>,
  ) => Headers;
};

let betterAuthRuntimePromise: Promise<BetterAuthRuntime> | null = null;

async function getBetterAuthRuntime(): Promise<BetterAuthRuntime> {
  if (!betterAuthRuntimePromise) {
    betterAuthRuntimePromise = Promise.all([
      import('../../auth/auth.js'),
      import('better-auth/node'),
    ]).then(([authModule, nodeModule]) => ({
      auth: authModule.auth as unknown as BetterAuthRuntime['auth'],
      fromNodeHeaders: nodeModule.fromNodeHeaders,
    }));
  }
  return betterAuthRuntimePromise;
}

function hasCredentialHeaders(req: RequestWithSession): boolean {
  const headers = req.headers;
  if (!headers || typeof headers !== 'object') {
    return false;
  }

  const authHeader = headers.authorization;
  if (typeof authHeader === 'string' && authHeader.trim().length > 0) {
    return true;
  }

  const cookieHeader = headers.cookie;
  return typeof cookieHeader === 'string' && cookieHeader.trim().length > 0;
}

async function defaultResolveSession(
  req: RequestWithSession,
): Promise<ResolvedRequestSession | null> {
  if (!req.headers) {
    return null;
  }
  const { auth, fromNodeHeaders } = await getBetterAuthRuntime();
  return auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
}

/**
 * Hydrate `req.session` et `req.user` avant les `APP_GUARD` globaux (`AppThrottlerGuard`,
 * `AccountStatusGuard`), même lorsque `AuthModule` utilise `disableGlobalAuthGuard: true`.
 * Mémoïsé par requête pour n'interroger Better Auth qu'une seule fois et uniquement
 * lorsqu'un en-tête `Authorization` ou `Cookie` est présent.
 */
export async function ensureRequestSession(
  req: RequestWithSession | null | undefined,
  resolveSession: SessionResolverFn = defaultResolveSession,
): Promise<ResolvedRequestSession | null> {
  if (!req || typeof req !== 'object') {
    return null;
  }

  if (req.user?.id || req.session?.user?.id || req.session?.userId) {
    return (
      req.session ?? {
        user: req.user ?? undefined,
      }
    );
  }

  if (req[SESSION_RESOLVED_SYMBOL]) {
    return req.session ?? null;
  }

  req[SESSION_RESOLVED_SYMBOL] = true;

  if (!hasCredentialHeaders(req)) {
    return null;
  }

  try {
    const resolved = await resolveSession(req);
    if (resolved && (resolved.user?.id || resolved.session?.userId)) {
      req.session = resolved;
      req.user = resolved.user ?? req.user ?? null;
      return resolved;
    }
    return null;
  } catch (err: unknown) {
    logger.warn(
      `[RequestSession] Échec de résolution préalable de session : ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
    return null;
  }
}
