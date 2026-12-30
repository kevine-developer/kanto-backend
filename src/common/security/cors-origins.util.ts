/**
 * Source de vérité unique et sécurisée pour la validation des origines CORS,
 * WebSocket (Socket.IO) et Better Auth `trustedOrigins`.
 *
 * Politique de sécurité (KANTO-SEC-005) :
 * - En production : liste blanche stricte d'origines exactes (aucun wildcard `*`,
 *   aucune regex permissive sur `*.vercel.app`, `*.gastsar.fr` ou `*.kanto.mg`).
 * - En développement : origines locales (`localhost`, `127.0.0.1`, réseaux privés LAN)
 *   autorisées en complément.
 */

export const PRODUCTION_EXACT_ORIGINS: readonly string[] = [
  'https://admin.kanto.mg',
  'https://app.kanto.mg',
  'https://kanto.mg',
  'https://auth.kanto.mg',
  'https://api-kanto.gastsar.fr',
  'https://auth-kanto.gastsar.fr',
  'https://app-kanto.gastsar.fr',
  'https://partners.gastsar.fr',
  'https://partners-api.gastsar.fr',
  'https://beta-kanto.gastsar.fr',
  'https://kanto-admin.vercel.app',
];

export const DEV_EXACT_ORIGINS: readonly string[] = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:5173',
  'http://localhost:8081',
  'http://localhost:19000',
  'http://localhost:19006',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:3002',
  'http://127.0.0.1:8081',
  'http://127.0.0.1:19006',
];

export const DEV_ORIGIN_PATTERNS: readonly RegExp[] = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
  /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/,
  /^http:\/\/10\.\d+\.\d+\.\d+(:\d+)?$/,
  /^http:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+(:\d+)?$/,
  /^http:\/\/169\.254\.\d+\.\d+(:\d+)?$/,
];

export const MOBILE_ORIGIN_SCHEMES: readonly string[] = [
  'kanto://',
  'kantomg://',
];

export const BETTER_AUTH_DEV_WILDCARDS: readonly string[] = [
  'http://localhost:*',
  'http://127.0.0.1:*',
  'http://169.254.*:*',
  'http://169.254.*',
  'http://192.168.*:*',
  'http://192.168.*',
  'http://10.*:*',
  'http://10.*',
  'http://172.*:*',
  'http://172.*',
];

const CONFIGURED_URL_ENV_KEYS = [
  'ADMIN_FRONTEND_URL',
  'ADMIN_URL',
  'PARTNERS_PORTAL_URL',
  'PARTNERS_API_URL',
  'APP_URL',
  'PUBLIC_APP_URL',
  'AUTH_URL',
  'PUBLIC_AUTH_URL',
  'NATIVE_APP_URL',
] as const;

export function normalizeHttpOrigin(
  raw: string | undefined | null,
): string | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed.includes('*')) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function getConfiguredServiceOrigins(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const origins = new Set<string>();
  for (const key of CONFIGURED_URL_ENV_KEYS) {
    const normalized = normalizeHttpOrigin(env[key]);
    if (normalized) {
      origins.add(normalized);
    }
  }
  return [...origins];
}

export function parseExplicitCorsOrigins(
  rawOrigins: string | undefined,
  isProduction: boolean,
): string[] {
  if (!rawOrigins || typeof rawOrigins !== 'string') {
    return [];
  }

  const parsed: string[] = [];
  for (const entry of rawOrigins.split(',')) {
    const trimmed = entry.trim().replace(/\/+$/, '');
    if (!trimmed) {
      continue;
    }

    // Interdire strictement tout wildcard (*) en production avec credentials: true
    if (isProduction && trimmed.includes('*')) {
      continue;
    }

    const lower = trimmed.toLowerCase();
    if (MOBILE_ORIGIN_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
      parsed.push(lower);
      continue;
    }

    const normalizedHttp = normalizeHttpOrigin(trimmed);
    if (normalizedHttp) {
      parsed.push(normalizedHttp);
    } else if (!isProduction) {
      parsed.push(lower);
    }
  }

  return [...new Set(parsed)];
}

export function getAllowedCorsOriginStrings(options?: {
  isProduction?: boolean;
  env?: Record<string, string | undefined>;
}): string[] {
  const env = options?.env ?? process.env;
  const isProduction = options?.isProduction ?? env.NODE_ENV === 'production';

  const origins = new Set<string>([
    ...PRODUCTION_EXACT_ORIGINS,
    ...getConfiguredServiceOrigins(env),
    ...parseExplicitCorsOrigins(env.CORS_ORIGINS, isProduction),
  ]);

  if (!isProduction) {
    origins.add('exp://');
    for (const devOrigin of DEV_EXACT_ORIGINS) {
      origins.add(devOrigin);
    }
  }

  return [...origins];
}

export function isOriginAllowedForCors(
  origin: string | undefined,
  options?: {
    isProduction?: boolean;
    env?: Record<string, string | undefined>;
  },
): boolean {
  // Requêtes sans en-tête Origin (apps mobiles natives, curl, Expo Go, SSR interne)
  if (!origin) {
    return true;
  }

  const env = options?.env ?? process.env;
  const isProduction = options?.isProduction ?? env.NODE_ENV === 'production';
  const normalized = origin.trim().replace(/\/+$/, '').toLowerCase();

  if (
    MOBILE_ORIGIN_SCHEMES.some((scheme) => normalized.startsWith(scheme)) ||
    (!isProduction && normalized.startsWith('exp://'))
  ) {
    return true;
  }

  const exactAllowed = new Set(
    getAllowedCorsOriginStrings({ isProduction, env }),
  );
  if (exactAllowed.has(normalized)) {
    return true;
  }

  if (!isProduction) {
    return DEV_ORIGIN_PATTERNS.some((pattern) => pattern.test(normalized));
  }

  return false;
}

export function getBetterAuthTrustedOrigins(
  isProduction: boolean,
  env: Record<string, string | undefined> = process.env,
): string[] {
  const origins = new Set<string>([
    ...MOBILE_ORIGIN_SCHEMES,
    ...PRODUCTION_EXACT_ORIGINS,
    ...getConfiguredServiceOrigins(env),
    ...parseExplicitCorsOrigins(env.CORS_ORIGINS, isProduction),
    ...parseExplicitCorsOrigins(env.BETTER_AUTH_TRUSTED_ORIGINS, isProduction),
  ]);

  if (!isProduction) {
    origins.add('exp://');
    for (const devOrigin of DEV_EXACT_ORIGINS) {
      origins.add(devOrigin);
    }
    for (const devWildcard of BETTER_AUTH_DEV_WILDCARDS) {
      origins.add(devWildcard);
    }
  }

  return [...origins];
}

export function getConfiguredServiceHostnames(
  env: Record<string, string | undefined> = process.env,
): Set<string> {
  const hostnames = new Set<string>();
  const isProduction = env.NODE_ENV === 'production';

  for (const origin of [
    ...getConfiguredServiceOrigins(env),
    ...parseExplicitCorsOrigins(env.CORS_ORIGINS, isProduction),
  ]) {
    try {
      const hostname = new URL(origin).hostname.toLowerCase();
      if (hostname) {
        hostnames.add(hostname);
      }
    } catch {
      // Ignorer les schémas personnalisés non-HTTP
    }
  }

  return hostnames;
}
