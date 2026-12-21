import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import crypto from 'node:crypto';
import type { Request } from 'express';

const EXACT_EXEMPT_PATHS = new Set<string>([
  '/',
  '/health',
  '/cgu',
  '/terms',
  '/confidentialite',
  '/privacy',
  '/reset-password',
  '/confirmation',
  '/email-verified',
  '/auth/email-verified',
  '/logo.png',
  '/images/logo.png',
  '/favicon.ico',
  '/favicon.png',
  '/fonts/LazyDog.ttf',
  '/beta-waitlist.js',
  '/api/beta-waitlist.js',
  '/bug-report.js',
  '/api/bug-report.js',
  '/robots.txt',
  '/sitemap.xml',
  '/llms.txt',
  '/beta',
  '/rejoindre-beta',
  '/testers',
  '/download',
  '/feedback',
  '/bug-report',
  '/signaler-bug',
  '/retours',
  '/deck',
  '/multiplayer',
  '/duel',
  '/join',
  '/classement',
  '/rank',
  '/api/beta-testers/register',
  '/beta-testers/register',
  '/api/beta-testers/confirm-participation',
  '/beta-testers/confirm-participation',
  '/api/beta-testers/download-info',
  '/beta-testers/download-info',
  '/api/beta-testers/platforms',
  '/beta-testers/platforms',
  '/api/beta-testers/unsubscribe',
  '/beta-testers/unsubscribe',
  '/api/beta-testers/resend-invite-public',
  '/beta-testers/resend-invite-public',
  '/api/beta-testers/feedback',
  '/beta-testers/feedback',
  '/api/reviews/public',
  '/api/reviews/public/stats',
]);

const EXEMPT_PREFIXES: readonly string[] = [
  '/health/',
  '/webhooks/',
  '/v1/',
  '/pages/',
  '/oauth/',
  '/api/auth/',
  '/.well-known/',
  '/images/',
  '/fonts/',
  '/assets/',
  // Pages web publiques de deep links (n'entrent pas en conflit avec les endpoints API)
  '/p/',
  '/proverbe/',
  '/ohabolana/',
  '/oha-pitenenana/',
  '/fomba-fiteny/',
  '/rakiteny/',
  '/word/',
  '/teny/',
  '/mot-rare/',
  '/angano/',
  '/discours/',
  '/tononkalo/',
  '/tsianjery/',
  '/olon-kendry/',
  '/c/',
  '/contribution/',
  '/u/',
  '/user/',
  '/profile/',
  '/ugc/',
  '/deck/',
  '/event/',
  '/patrimoine/',
  '/heritage/',
  '/lova/',
  '/invite/',
  '/parrainage/',
  '/ref/',
  '/join/',
];

const DUAL_HTML_HUB_PATHS = new Set<string>([
  '/proverbes',
  '/expressions',
  '/dictons',
  '/contes',
  '/kabary',
  '/poesies',
  '/recitations',
  '/citations',
  '/raki-teny',
  '/civique',
  '/games',
  '/communaute',
  '/categories',
  '/events',
]);

const DUAL_HTML_DETAIL_PREFIXES: readonly string[] = [
  '/expression/',
  '/expressions/',
  '/dicton/',
  '/dictons/',
  '/raki-teny/',
  '/conte/',
  '/kabary/',
  '/poesie/',
  '/recitation/',
  '/citation/',
  '/events/',
];

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function normalizePath(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0] || '/';
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

/**
 * Lit et prépare les empreintes SHA-256 des clés client autorisées.
 * Supporte `APP_CLIENT_KEY` (clé unique) et `APP_CLIENT_KEYS` (liste séparée par des virgules
 * pour une rotation sans coupure).
 */
export function resolveConfiguredAppClientKeys(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const keys = new Set<string>();
  const single = env.APP_CLIENT_KEY?.trim();
  if (single) keys.add(single);

  const multiple = env.APP_CLIENT_KEYS;
  if (multiple) {
    for (const part of multiple.split(',')) {
      const trimmed = part.trim();
      if (trimmed) keys.add(trimmed);
    }
  }
  return Array.from(keys);
}

/**
 * Indique si une requête entrante est exemptée du contrôle `X-App-Key`
 * (preflight CORS, santé, webhooks, pages publiques SEO/HTML, deep links navigateur,
 * API partenaires v1 déjà protégée par `X-API-Key`, callbacks d'auth).
 */
export function isAppClientKeyExempt(req: {
  method?: string;
  path?: string;
  originalUrl?: string;
  headers?: Record<string, string | string[] | undefined>;
}): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') return true;

  const rawPath = req.path || req.originalUrl || '/';
  const path = normalizePath(rawPath);

  if (EXACT_EXEMPT_PATHS.has(path)) {
    return true;
  }

  for (const prefix of EXEMPT_PREFIXES) {
    if (path.startsWith(prefix)) {
      return true;
    }
  }

  // Pages hub/détails partagées entre navigation HTML navigateur et API JSON mobile
  if (method === 'GET') {
    const acceptRaw = req.headers?.accept;
    const accept = Array.isArray(acceptRaw)
      ? acceptRaw.join(',')
      : acceptRaw || '';
    const isBrowserHtml = accept.toLowerCase().includes('text/html');

    if (isBrowserHtml) {
      if (DUAL_HTML_HUB_PATHS.has(path)) return true;
      for (const prefix of DUAL_HTML_DETAIL_PREFIXES) {
        if (path.startsWith(prefix)) return true;
      }
    }
  }

  return false;
}

/**
 * Guard de défense en profondeur vérifiant la présence d'un en-tête `X-App-Key` valide
 * sur toutes les routes API non exemptées.
 *
 * IMPORTANT : Ne remplace jamais l'authentification Better Auth ni `RolesGuard`
 * (une clé embarquée côté client mobile/web pouvant être extraite).
 * Si aucune clé n'est configurée dans l'environnement (`APP_CLIENT_KEY` / `APP_CLIENT_KEYS`),
 * le guard laisse passer les requêtes en journalisant un avertissement unique.
 */
@Injectable()
export class AppClientKeyGuard implements CanActivate {
  private readonly logger = new Logger(AppClientKeyGuard.name);
  private warnedMissingConfig = false;

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const configuredKeys = resolveConfiguredAppClientKeys();
    if (configuredKeys.length === 0) {
      if (!this.warnedMissingConfig) {
        this.warnedMissingConfig = true;
        this.logger.warn(
          '[AppClientKey] APP_CLIENT_KEY / APP_CLIENT_KEYS non configurée — contrôle X-App-Key désactivé.',
        );
      }
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (isAppClientKeyExempt(request)) {
      return true;
    }

    const rawHeader = request.headers['x-app-key'];
    const providedKey = (
      Array.isArray(rawHeader) ? rawHeader[0] : rawHeader
    )?.trim();

    if (!providedKey) {
      this.logger.warn(
        `🛡️ [AppClientKey] En-tête X-App-Key manquant sur ${request.method} ${request.path}`,
      );
      throw new ForbiddenException({
        code: 'MISSING_APP_KEY',
        message: 'Accès refusé : clé applicative requise.',
      });
    }

    const providedDigest = sha256Buffer(providedKey);
    const isValid = configuredKeys.some((expected) =>
      crypto.timingSafeEqual(providedDigest, sha256Buffer(expected)),
    );

    if (!isValid) {
      this.logger.warn(
        `🛡️ [AppClientKey] Clé X-App-Key invalide sur ${request.method} ${request.path}`,
      );
      throw new ForbiddenException({
        code: 'INVALID_APP_KEY',
        message: 'Accès refusé : clé applicative invalide.',
      });
    }

    return true;
  }
}
