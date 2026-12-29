import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import crypto from 'node:crypto';
import type { Request } from 'express';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { fromNodeHeaders } from 'better-auth/node';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { ReferralService } from '../referral/referral.service.js';
import { EventNotificationService } from '../notifications/event-notification.service.js';
import { ActionRateLimiterService } from '../common/security/action-rate-limiter.service.js';
import {
  formatLoginDateTime,
  maskIpForLog,
  recordAndCheckNewDevice,
} from '../auth/new-device-login.util.js';
import {
  auth,
  getConfiguredAppUrl,
  getConfiguredAuthUrl,
} from '../auth/auth.js';
import type {
  OAuthAuthorizeQuery,
  OAuthScreenMode,
  OAuthTokenResponse,
  OAuthTransactionPayload,
  SanitizedOAuthUser,
} from './mobile-oauth.types.js';
import type {
  MobileOAuthForgotPasswordDto,
  MobileOAuthLoginDto,
  MobileOAuthRegisterDto,
  MobileOAuthResendVerificationDto,
  MobileOAuthRevokeDto,
  MobileOAuthTokenDto,
} from './dto/mobile-oauth.dto.js';

const AUTH_CODE_TTL_MS = 90 * 1000; // 90 secondes — usage unique strict
const TX_TTL_MS = 15 * 60 * 1000; // 15 minutes pour compléter le formulaire
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours (identique Better Auth)
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours avec rotation

export const OAUTH_CSRF_COOKIE_NAME = 'kanto_oauth_csrf';

@Injectable()
export class MobileOAuthService {
  private readonly logger = new Logger(MobileOAuthService.name);
  private readonly isProduction = process.env.NODE_ENV === 'production';
  private readonly rateLimiter: ActionRateLimiterService;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly referralService?: ReferralService,
    @Optional() private readonly redisService?: RedisService,
    @Optional() actionRateLimiter?: ActionRateLimiterService,
    @Optional()
    private readonly eventNotificationService?: EventNotificationService,
  ) {
    this.rateLimiter =
      actionRateLimiter ?? new ActionRateLimiterService(this.redisService);
  }

  // ─── Utilitaires cryptographiques & configuration ──────────────────────────

  private getTxSigningSecret(): string {
    const secret =
      process.env.OAUTH_TX_SECRET ||
      process.env.BETTER_AUTH_SECRET ||
      (!this.isProduction ? 'kanto-dev-oauth-tx-secret' : '');
    if (!secret) {
      throw new Error(
        'BETTER_AUTH_SECRET ou OAUTH_TX_SECRET requis en production.',
      );
    }
    return secret;
  }

  private sha256Hex(value: string): string {
    return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
  }

  private sha256Base64Url(value: string): string {
    return crypto
      .createHash('sha256')
      .update(value, 'ascii')
      .digest('base64url');
  }

  private constantTimeEquals(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  private getAllowedClientIds(): Set<string> {
    const extra = (process.env.OAUTH_ALLOWED_CLIENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return new Set(['kanto-mobile', ...extra]);
  }

  isGoogleEnabled(): boolean {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
    );
  }

  isAppleEnabled(): boolean {
    return Boolean(
      process.env.APPLE_CLIENT_ID?.trim() &&
      process.env.APPLE_CLIENT_SECRET?.trim(),
    );
  }

  getAppBaseUrl(): string {
    return getConfiguredAppUrl();
  }

  getAuthBaseUrl(): string {
    return getConfiguredAuthUrl();
  }

  // ─── Validation stricte client_id, redirect_uri et PKCE ────────────────────

  isAllowedRedirectUri(rawUri: string): boolean {
    if (!rawUri || typeof rawUri !== 'string') return false;
    const trimmed = rawUri.trim();
    if (!trimmed || /[\r\n\t\0\\]/.test(trimmed)) return false;

    const exactProdAllowlist = new Set([
      'https://auth-kanto.gastsar.fr/oauth/mobile-callback',
      'https://app-kanto.gastsar.fr/oauth/mobile-callback',
      'kantomg://auth/callback',
      'kanto://auth/callback',
      ...(process.env.OAUTH_ALLOWED_REDIRECT_URIS || '')
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean),
    ]);

    if (exactProdAllowlist.has(trimmed)) {
      return true;
    }

    if (!this.isProduction) {
      try {
        const parsed = new URL(trimmed);
        const isDevHost =
          parsed.hostname === 'localhost' ||
          parsed.hostname === '127.0.0.1' ||
          parsed.hostname.endsWith('.exp.direct') ||
          /^192\.168\.\d+\.\d+$/.test(parsed.hostname) ||
          /^10\.\d+\.\d+\.\d+$/.test(parsed.hostname) ||
          /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(parsed.hostname) ||
          /^169\.254\.\d+\.\d+$/.test(parsed.hostname);

        if (
          parsed.protocol === 'exp:' &&
          isDevHost &&
          (parsed.pathname === '/auth/callback' ||
            parsed.pathname === '/--/auth/callback')
        ) {
          return true;
        }
        if (
          parsed.protocol === 'http:' &&
          isDevHost &&
          (parsed.pathname === '/auth/callback' ||
            parsed.pathname === '/--/auth/callback')
        ) {
          return true;
        }
        if (
          (parsed.protocol === 'kantomg:' ||
            parsed.protocol === 'kanto:' ||
            parsed.protocol === 'kantomg-dev:' ||
            parsed.protocol === 'exp+kantomg:') &&
          ((parsed.hostname === 'auth' && parsed.pathname === '/callback') ||
            (parsed.hostname === '' && parsed.pathname === '/auth/callback'))
        ) {
          return true;
        }
      } catch {
        return false;
      }
    }

    return false;
  }

  validateAuthorizeRequest(query: OAuthAuthorizeQuery): {
    txPayload: OAuthTransactionPayload;
    txToken: string;
    screen: OAuthScreenMode;
    loginHint: string;
    referralCode: string;
  } {
    const clientId = (query.client_id || '').trim();
    if (!this.getAllowedClientIds().has(clientId)) {
      throw new BadRequestException('client_id OAuth non autorisé.');
    }

    const redirectUri = (query.redirect_uri || '').trim();
    if (!this.isAllowedRedirectUri(redirectUri)) {
      throw new BadRequestException('redirect_uri non autorisée.');
    }

    const responseType = (query.response_type || 'code').trim();
    if (responseType !== 'code') {
      throw new BadRequestException(
        'Seul response_type=code avec PKCE est pris en charge.',
      );
    }

    const codeChallengeMethod = (query.code_challenge_method || '').trim();
    if (codeChallengeMethod !== 'S256') {
      throw new BadRequestException(
        'code_challenge_method=S256 est obligatoire.',
      );
    }

    const codeChallenge = (query.code_challenge || '').trim();
    if (!/^[A-Za-z0-9_-]{43,128}$/.test(codeChallenge)) {
      throw new BadRequestException('Paramètre code_challenge PKCE invalide.');
    }

    const state = (query.state || '').trim();
    if (state.length < 16 || state.length > 256 || /[\s\r\n\0]/.test(state)) {
      throw new BadRequestException('Paramètre state OAuth invalide.');
    }

    const nonce = query.nonce?.trim()
      ? query.nonce.trim().slice(0, 256)
      : undefined;

    const rawReferral = query.referral_code?.trim().toUpperCase() || '';
    const referralCode = /^[A-Z0-9_-]{3,32}$/.test(rawReferral)
      ? rawReferral
      : '';

    const rawScreen = (query.screen || 'login').trim().toLowerCase();
    const screen: OAuthScreenMode =
      rawScreen === 'register' || rawScreen === 'forgot-password'
        ? rawScreen
        : 'login';

    const loginHint = (query.login_hint || '').trim().slice(0, 160);
    const csrfId = crypto.randomBytes(24).toString('base64url');

    const txPayload: OAuthTransactionPayload = {
      clientId,
      redirectUri,
      codeChallenge,
      codeChallengeMethod: 'S256',
      state,
      nonce,
      referralCode: referralCode || undefined,
      csrfId,
      exp: Date.now() + TX_TTL_MS,
    };

    const txToken = this.signTransaction(txPayload);
    return { txPayload, txToken, screen, loginHint, referralCode };
  }

  private signTransaction(payload: OAuthTransactionPayload): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
      'base64url',
    );
    const sig = crypto
      .createHmac('sha256', this.getTxSigningSecret())
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifyTransactionAndCsrf(
    txToken: string,
    csrfCookieValue: string | undefined,
  ): OAuthTransactionPayload {
    if (!txToken || typeof txToken !== 'string' || !txToken.includes('.')) {
      throw new BadRequestException(
        "Session d'authentification expirée ou invalide. Veuillez relancer depuis Kanto.",
      );
    }

    const parts = txToken.split('.');
    if (parts.length !== 2) {
      throw new BadRequestException('Jeton de transaction OAuth invalide.');
    }

    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.getTxSigningSecret())
      .update(encoded)
      .digest('base64url');

    if (!this.constantTimeEquals(sig, expectedSig)) {
      throw new UnauthorizedException('Signature de transaction invalide.');
    }

    let payload: OAuthTransactionPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as OAuthTransactionPayload;
    } catch {
      throw new BadRequestException('Transaction OAuth corrompue.');
    }

    if (!payload?.exp || payload.exp < Date.now()) {
      throw new BadRequestException(
        "La session de connexion a expiré. Veuillez revenir dans l'application et réessayer.",
      );
    }

    if (!this.isAllowedRedirectUri(payload.redirectUri)) {
      throw new BadRequestException('redirect_uri non autorisée.');
    }

    if (
      !csrfCookieValue ||
      !this.constantTimeEquals(csrfCookieValue, payload.csrfId)
    ) {
      throw new ForbiddenException(
        'Vérification de sécurité CSRF échouée. Veuillez recharger la page ou relancer depuis Kanto.',
      );
    }

    return payload;
  }

  buildCallbackUrl(
    redirectUri: string,
    params: {
      code?: string;
      state?: string;
      error?: string;
      error_description?: string;
    },
  ): string {
    const url = new URL(redirectUri);
    if (params.code) url.searchParams.set('code', params.code);
    if (params.state) url.searchParams.set('state', params.state);
    if (params.error) url.searchParams.set('error', params.error);
    if (params.error_description) {
      url.searchParams.set('error_description', params.error_description);
    }
    return url.toString();
  }

  // ─── Règles métier & isolation stricte Administration ──────────────────────

  private assertEligibleMobileUser(user: {
    id: string;
    role: string;
    banned: boolean | null;
    status: string | null;
    suspendedUntil: Date | null;
    banReason?: string | null;
  }): void {
    const roleUpper = (user.role || 'USER').toUpperCase();
    if (roleUpper === 'ADMIN') {
      this.logger.warn(
        `🛡️ [MobileOAuth] Tentative d'authentification mobile bloquée pour un compte ADMIN (${user.id}).`,
      );
      throw new ForbiddenException(
        "Les comptes administrateurs doivent se connecter exclusivement via l'interface d'administration.",
      );
    }

    if (user.banned === true || user.status === 'BANNED') {
      throw new ForbiddenException(
        user.banReason
          ? `Ce compte est bloqué : ${user.banReason}`
          : 'Ce compte a été suspendu ou bloqué par la modération.',
      );
    }

    if (user.status === 'DEACTIVATED') {
      throw new ForbiddenException(
        'Ce compte a été désactivé. Contactez le support pour le réactiver.',
      );
    }

    if (
      user.status === 'SUSPENDED' &&
      user.suspendedUntil &&
      user.suspendedUntil.getTime() > Date.now()
    ) {
      throw new ForbiddenException(
        `Ce compte est temporairement suspendu jusqu'au ${user.suspendedUntil.toLocaleDateString('fr-FR')}.`,
      );
    }
  }

  private sanitizeUser(user: {
    id: string;
    email: string;
    name: string;
    username: string | null;
    image: string | null;
    role: string;
    tier: string;
    tierExpiresAt: Date | null;
    emailVerified: boolean;
    uiLocale: string | null;
    preferredContentLanguages: string[];
    status: string | null;
    deletionScheduledAt: Date | null;
  }): SanitizedOAuthUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      username: user.username,
      image: user.image,
      role: user.role,
      tier: user.tier,
      tierExpiresAt: user.tierExpiresAt,
      emailVerified: Boolean(user.emailVerified),
      uiLocale: user.uiLocale,
      preferredContentLanguages: user.preferredContentLanguages || ['mg', 'fr'],
      status: user.status,
      deletionScheduledAt: user.deletionScheduledAt,
    };
  }

  private async issueAuthorizationCode(
    userId: string,
    tx: OAuthTransactionPayload,
    referralCodeOverride?: string,
  ): Promise<string> {
    const rawCode = crypto.randomBytes(32).toString('base64url');
    const codeHash = this.sha256Hex(rawCode);

    await this.prisma.oAuthAuthorizationCode.create({
      data: {
        codeHash,
        clientId: tx.clientId,
        userId,
        redirectUri: tx.redirectUri,
        codeChallenge: tx.codeChallenge,
        codeChallengeMethod: tx.codeChallengeMethod,
        state: tx.state,
        nonce: tx.nonce,
        referralCode: referralCodeOverride || tx.referralCode || null,
        expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
      },
    });

    return rawCode;
  }

  // ─── Parcours 1 : Connexion Email / Mot de passe ───────────────────────────

  async loginWithEmail(
    dto: MobileOAuthLoginDto,
    csrfCookie: string | undefined,
    ipAddress?: string,
  ): Promise<{ redirectUrl: string }> {
    const tx = this.verifyTransactionAndCsrf(dto.txToken, csrfCookie);
    const cleanEmail = dto.email.trim().toLowerCase();
    const lockTarget = `${cleanEmail}:${ipAddress || tx.csrfId}`;

    await this.rateLimiter.assertNotLockedOut({
      action: 'oauth_login',
      targetKey: lockTarget,
      threshold: 5,
      windowMs: 10 * 60 * 1000,
      ladderSec: [60, 300, 900],
    });

    const user = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        email: true,
        role: true,
        banned: true,
        banReason: true,
        status: true,
        suspendedUntil: true,
        emailVerified: true,
      },
    });

    if (!user) {
      await this.rateLimiter.recordFailure({
        action: 'oauth_login',
        targetKey: lockTarget,
        threshold: 5,
        windowMs: 10 * 60 * 1000,
        ladderSec: [60, 300, 900],
      });
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }

    this.assertEligibleMobileUser(user);

    const credentialAccount = await this.prisma.account.findFirst({
      where: { userId: user.id, providerId: 'credential' },
      select: { id: true, password: true },
    });

    if (!credentialAccount?.password) {
      const socialAccounts = await this.prisma.account.findMany({
        where: { userId: user.id },
        select: { providerId: true },
      });
      if (socialAccounts.some((acc) => acc.providerId === 'google')) {
        throw new BadRequestException(
          'Ce compte utilise la connexion Google. Veuillez utiliser « Continuer avec Google ».',
        );
      }
      await this.rateLimiter.recordFailure({
        action: 'oauth_login',
        targetKey: lockTarget,
        threshold: 5,
        windowMs: 10 * 60 * 1000,
        ladderSec: [60, 300, 900],
      });
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }

    const isPasswordValid = await verifyPassword({
      hash: credentialAccount.password,
      password: dto.password,
    });

    if (!isPasswordValid) {
      await this.rateLimiter.recordFailure({
        action: 'oauth_login',
        targetKey: lockTarget,
        threshold: 5,
        windowMs: 10 * 60 * 1000,
        ladderSec: [60, 300, 900],
      });
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }

    await this.rateLimiter.resetFailures('oauth_login', lockTarget);

    const code = await this.issueAuthorizationCode(user.id, tx);
    return {
      redirectUrl: this.buildCallbackUrl(tx.redirectUri, {
        code,
        state: tx.state,
      }),
    };
  }

  // ─── Parcours 2 : Inscription + CGU + Email Vérification ──────────────────

  async registerWithEmail(
    dto: MobileOAuthRegisterDto,
    csrfCookie: string | undefined,
    ip: string,
    _userAgent?: string,
  ): Promise<{ redirectUrl: string }> {
    const tx = this.verifyTransactionAndCsrf(dto.txToken, csrfCookie);

    if (!dto.acceptedTerms) {
      throw new BadRequestException(
        "Veuillez accepter les conditions d'utilisation et la politique de confidentialité.",
      );
    }

    const cleanName = dto.name.trim();
    const cleanEmail = dto.email.trim().toLowerCase();

    const { releaseLock } = await this.rateLimiter.enforceCooldownAndQuota({
      action: 'oauth_register',
      targetKey: cleanEmail,
      clientKey: ip || tx.csrfId,
      cooldownLadderSec: [30],
      burstWindowMs: 15 * 60 * 1000,
      dailyMax: 3,
      clientMax: 3,
      clientWindowMs: 15 * 60 * 1000,
      inFlightMessage:
        'Création de compte déjà en cours. Veuillez patienter quelques secondes.',
      cooldownMessage: (wait) =>
        `Trop de tentatives d'inscription. Veuillez patienter ${wait} avant de réessayer.`,
    });

    try {
      const existing = await this.prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictException(
          'Un compte existe déjà avec cette adresse e-mail. Connectez-vous ou réinitialisez votre mot de passe.',
        );
      }

      const hashedPassword = await hashPassword(dto.password);

      const createdUser = await this.prisma.$transaction(async (prismaTx) => {
        const user = await prismaTx.user.create({
          data: {
            email: cleanEmail,
            name: cleanName,
            emailVerified: false,
            role: 'USER',
            tier: 'FREE',
            status: 'ACTIVE',
            image: null,
            termsAcceptedAt: new Date(),
            termsVersion: '1.0',
            uiLocale: 'fr',
            preferredContentLanguages: ['mg', 'fr'],
          },
          select: { id: true, email: true, name: true },
        });

        await prismaTx.account.create({
          data: {
            userId: user.id,
            accountId: user.id,
            providerId: 'credential',
            issuer: 'local:credential',
            password: hashedPassword,
          },
        });

        return user;
      });

      // Le code de parrainage est désormais saisi exclusivement dans Paramètres -> Parrainage (espace filleul).

      // Déclenchement de l'e-mail de confirmation officiel Better-Auth (pointe vers auth-kanto/confirmation)
      try {
        await auth.api.sendVerificationEmail({
          body: {
            email: createdUser.email,
          },
        });
      } catch (mailErr) {
        this.logger.warn(
          `[MobileOAuth] Échec non bloquant d'envoi email vérification pour ${createdUser.email} : ${
            mailErr instanceof Error ? mailErr.message : String(mailErr)
          }`,
        );
      }

      const code = await this.issueAuthorizationCode(createdUser.id, tx);

      return {
        redirectUrl: this.buildCallbackUrl(tx.redirectUri, {
          code,
          state: tx.state,
        }),
      };
    } finally {
      releaseLock();
    }
  }

  // ─── Parcours 3 : Mot de passe oublié (isolation Admin & anti-spam) ────────

  async requestForgotPassword(
    dto: MobileOAuthForgotPasswordDto,
    csrfCookie: string | undefined,
    ipAddress?: string,
  ): Promise<{ success: boolean; cooldownSeconds: number; message: string }> {
    const tx = this.verifyTransactionAndCsrf(dto.txToken, csrfCookie);
    const cleanEmail = dto.email.trim().toLowerCase();

    const { releaseLock, nextCooldownSeconds } =
      await this.rateLimiter.enforceCooldownAndQuota({
        action: 'forgot_password',
        targetKey: cleanEmail,
        clientKey: ipAddress || tx.csrfId,
        cooldownLadderSec: [60, 120, 900],
        burstWindowMs: 15 * 60 * 1000,
        dailyMax: 5,
        clientMax: 4,
        clientWindowMs: 5 * 60 * 1000,
        cooldownMessage: (wait) =>
          `Un e-mail vient déjà d'être demandé. Veuillez patienter ${wait} avant de réessayer.`,
      });

    const neutralResponse = {
      success: true,
      cooldownSeconds: nextCooldownSeconds,
      message:
        'Si un compte correspond à cette adresse e-mail, vous recevrez un lien de réinitialisation dans quelques instants.',
    };

    try {
      const user = await this.prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { id: true, role: true },
      });

      if (!user) {
        return neutralResponse;
      }

      if ((user.role || '').toUpperCase() === 'ADMIN') {
        this.logger.warn(
          `🛡️ [MobileOAuth] Réinitialisation ignorée sur le portail mobile pour un compte ADMIN (${cleanEmail}).`,
        );
        return neutralResponse;
      }

      const authBaseUrl = this.getAuthBaseUrl().replace(/\/+$/, '');
      try {
        await auth.api.requestPasswordReset({
          body: {
            email: cleanEmail,
            redirectTo: `${authBaseUrl}/reset-password`,
          },
          headers: new Headers({
            'x-client-context': 'native',
            'x-kanto-client': 'mobile-app',
          }),
        });
      } catch (err) {
        this.logger.warn(
          `[MobileOAuth] Échec requestPasswordReset : ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }

      return neutralResponse;
    } finally {
      releaseLock();
    }
  }

  async resendVerificationEmail(
    dto: MobileOAuthResendVerificationDto,
    csrfCookie: string | undefined,
    ipAddress?: string,
  ): Promise<{ success: boolean; cooldownSeconds: number; message: string }> {
    const tx = this.verifyTransactionAndCsrf(dto.txToken, csrfCookie);
    const cleanEmail = dto.email.trim().toLowerCase();

    const { releaseLock, nextCooldownSeconds } =
      await this.rateLimiter.enforceCooldownAndQuota({
        action: 'resend_verification',
        targetKey: cleanEmail,
        clientKey: ipAddress || tx.csrfId,
        cooldownLadderSec: [60, 120, 900],
        burstWindowMs: 15 * 60 * 1000,
        dailyMax: 5,
        clientMax: 4,
        clientWindowMs: 5 * 60 * 1000,
        cooldownMessage: (wait) =>
          `Un e-mail vient déjà d'être demandé. Veuillez patienter ${wait} avant de réessayer.`,
      });

    try {
      const user = await this.prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { id: true, role: true, emailVerified: true },
      });

      if (
        user &&
        (user.role || '').toUpperCase() !== 'ADMIN' &&
        !user.emailVerified
      ) {
        try {
          await auth.api.sendVerificationEmail({
            body: { email: cleanEmail },
          });
        } catch (err) {
          this.logger.warn(
            `[MobileOAuth] Échec renvoi confirmation : ${
              err instanceof Error ? err.message : String(err)
            }`,
          );
        }
      }

      return {
        success: true,
        cooldownSeconds: nextCooldownSeconds,
        message:
          "Si cette adresse est en attente de validation, un nouvel e-mail de confirmation vient d'être envoyé.",
      };
    } finally {
      releaseLock();
    }
  }

  // ─── Parcours 4 : Google OAuth via pont sécurisé sans tokens en URL ─────────

  async startGoogleSocialAuth(
    txToken: string,
    csrfCookie: string | undefined,
    req: Request,
  ): Promise<{ location: string; setCookies: string[] }> {
    if (!this.isGoogleEnabled()) {
      throw new BadRequestException("La connexion Google n'est pas activée.");
    }

    const tx = this.verifyTransactionAndCsrf(txToken, csrfCookie);
    const txNonce = crypto.randomBytes(24).toString('base64url');

    await this.prisma.verification.create({
      data: {
        identifier: `oauth-social-tx:${txNonce}`,
        value: JSON.stringify(tx),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    const betterAuthOrigin = (
      process.env.BETTER_AUTH_URL ||
      this.resolveRequestOrigin(req) ||
      this.getAuthBaseUrl()
    ).replace(/\/+$/, '');

    const bridgeUrl = `${betterAuthOrigin}/oauth/social/bridge?txNonce=${encodeURIComponent(txNonce)}`;
    const errorReturnUrl = `${this.getAuthBaseUrl().replace(/\/+$/, '')}/oauth/authorize?client_id=${encodeURIComponent(tx.clientId)}&redirect_uri=${encodeURIComponent(tx.redirectUri)}&response_type=code&code_challenge=${encodeURIComponent(tx.codeChallenge)}&code_challenge_method=S256&state=${encodeURIComponent(tx.state)}&error=google_failed`;

    const response = await auth.api.signInSocial({
      body: {
        provider: 'google',
        callbackURL: bridgeUrl,
        errorCallbackURL: errorReturnUrl,
        disableRedirect: true,
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });

    const setCookies: string[] = [];
    const rawGetSetCookie = (response.headers as any).getSetCookie;
    if (typeof rawGetSetCookie === 'function') {
      setCookies.push(...rawGetSetCookie.call(response.headers));
    } else {
      const single = response.headers.get('set-cookie');
      if (single) setCookies.push(single);
    }

    let location = response.headers.get('location') || '';
    if (!location) {
      const bodyJson = (await response.json().catch(() => null)) as {
        url?: string;
      } | null;
      if (bodyJson?.url) {
        location = bodyJson.url;
      }
    }

    if (!location) {
      throw new BadRequestException(
        'Impossible d’initialiser la redirection Google OAuth.',
      );
    }

    return { location, setCookies };
  }

  async completeGoogleSocialBridge(
    txNonce: string,
    req: Request,
    ip: string,
    userAgent?: string,
  ): Promise<{ redirectUrl: string }> {
    if (!txNonce || typeof txNonce !== 'string') {
      throw new BadRequestException(
        'Paramètre de transaction Google manquant.',
      );
    }

    const identifier = `oauth-social-tx:${txNonce.trim()}`;
    const record = await this.prisma.verification.findFirst({
      where: { identifier },
    });

    if (!record || record.expiresAt.getTime() < Date.now()) {
      await this.prisma.verification
        .deleteMany({ where: { identifier } })
        .catch(() => {});
      throw new BadRequestException(
        'Session Google expirée. Veuillez recommencer depuis Kanto.',
      );
    }

    // Consommation atomique à usage unique
    const consumed = await this.prisma.verification.deleteMany({
      where: { id: record.id },
    });
    if (consumed.count === 0) {
      throw new BadRequestException('Transaction Google déjà consommée.');
    }

    const tx = JSON.parse(record.value) as OAuthTransactionPayload;
    if (!this.isAllowedRedirectUri(tx.redirectUri)) {
      throw new BadRequestException('redirect_uri non autorisée.');
    }

    const sessionResult = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionResult?.user?.id) {
      return {
        redirectUrl: this.buildCallbackUrl(tx.redirectUri, {
          error: 'access_denied',
          error_description:
            "L'authentification Google a échoué ou a été annulée.",
          state: tx.state,
        }),
      };
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: sessionResult.user.id },
      select: {
        id: true,
        role: true,
        banned: true,
        banReason: true,
        status: true,
        suspendedUntil: true,
      },
    });

    if (!dbUser) {
      return {
        redirectUrl: this.buildCallbackUrl(tx.redirectUri, {
          error: 'access_denied',
          error_description: 'Compte utilisateur introuvable.',
          state: tx.state,
        }),
      };
    }

    try {
      this.assertEligibleMobileUser(dbUser);
    } catch (err) {
      if (sessionResult.session?.id) {
        await this.prisma.session
          .deleteMany({ where: { id: sessionResult.session.id } })
          .catch(() => {});
      }
      return {
        redirectUrl: this.buildCallbackUrl(tx.redirectUri, {
          error: 'access_denied',
          error_description:
            err instanceof Error ? err.message : 'Compte non autorisé.',
          state: tx.state,
        }),
      };
    }

    // Nettoyage de la session navigateur temporaire de bridge (le mobile créera la sienne via /oauth/token)
    if (sessionResult.session?.id) {
      await this.prisma.session
        .deleteMany({ where: { id: sessionResult.session.id } })
        .catch(() => {});
    }

    // Le code de parrainage est désormais saisi exclusivement dans Paramètres -> Parrainage (espace filleul).

    const code = await this.issueAuthorizationCode(dbUser.id, tx);
    return {
      redirectUrl: this.buildCallbackUrl(tx.redirectUri, {
        code,
        state: tx.state,
      }),
    };
  }

  private resolveRequestOrigin(req: Request): string {
    const forwardedProto = ((req.headers['x-forwarded-proto'] as string) || '')
      .split(',')[0]
      .trim();
    const proto = forwardedProto || req.protocol || 'https';
    const forwardedHost = ((req.headers['x-forwarded-host'] as string) || '')
      .split(',')[0]
      .trim();
    const host = forwardedHost || req.get('host') || '';
    return host ? `${proto}://${host}` : '';
  }

  // ─── Échange de code (PKCE S256) & Rotation des Refresh Tokens ─────────────

  async exchangeToken(
    dto: MobileOAuthTokenDto,
    ipAddress?: string,
    userAgent?: string,
    deviceId?: string,
    clientPlatform?: string,
  ): Promise<OAuthTokenResponse> {
    if (!this.getAllowedClientIds().has(dto.client_id)) {
      throw new UnauthorizedException({
        error: 'invalid_client',
        error_description: 'Client OAuth inconnu.',
      });
    }

    if (dto.grant_type === 'authorization_code') {
      return this.exchangeAuthorizationCode(
        dto,
        ipAddress,
        userAgent,
        deviceId,
        clientPlatform,
      );
    }

    if (dto.grant_type === 'refresh_token') {
      return this.rotateRefreshToken(dto, ipAddress, userAgent);
    }

    throw new BadRequestException({
      error: 'unsupported_grant_type',
      error_description: 'Type de grant non pris en charge.',
    });
  }

  private async exchangeAuthorizationCode(
    dto: MobileOAuthTokenDto,
    ipAddress?: string,
    userAgent?: string,
    deviceId?: string,
    clientPlatform?: string,
  ): Promise<OAuthTokenResponse> {
    const code = dto.code?.trim();
    const codeVerifier = dto.code_verifier?.trim();
    const redirectUri = dto.redirect_uri?.trim();

    if (!code || !codeVerifier || !redirectUri) {
      throw new BadRequestException({
        error: 'invalid_request',
        error_description:
          'code, code_verifier et redirect_uri sont obligatoires.',
      });
    }

    if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Format de code_verifier PKCE invalide.',
      });
    }

    const codeHash = this.sha256Hex(code);
    const authCodeRecord = await this.prisma.oAuthAuthorizationCode.findUnique({
      where: { codeHash },
    });

    if (!authCodeRecord) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: "Code d'autorisation invalide.",
      });
    }

    if (authCodeRecord.usedAt !== null) {
      this.logger.warn(
        `🛡️ [MobileOAuth] Tentative de réutilisation d'un code d'autorisation (${authCodeRecord.id}).`,
      );
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: "Ce code d'autorisation a déjà été utilisé.",
      });
    }

    if (authCodeRecord.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: "Ce code d'autorisation a expiré.",
      });
    }

    if (
      authCodeRecord.clientId !== dto.client_id ||
      authCodeRecord.redirectUri !== redirectUri
    ) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'client_id ou redirect_uri incompatible.',
      });
    }

    const computedChallenge = this.sha256Base64Url(codeVerifier);
    if (
      !this.constantTimeEquals(computedChallenge, authCodeRecord.codeChallenge)
    ) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Vérification PKCE S256 échouée.',
      });
    }

    // Consommation atomique stricte pour empêcher toute race condition
    const consumed = await this.prisma.oAuthAuthorizationCode.updateMany({
      where: { id: authCodeRecord.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    if (consumed.count === 0) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: "Ce code d'autorisation a déjà été utilisé.",
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: authCodeRecord.userId },
      select: {
        id: true,
        email: true,
        name: true,
        username: true,
        image: true,
        role: true,
        tier: true,
        tierExpiresAt: true,
        emailVerified: true,
        uiLocale: true,
        preferredContentLanguages: true,
        status: true,
        banned: true,
        banReason: true,
        suspendedUntil: true,
        deletionScheduledAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        error: 'invalid_grant',
        error_description: 'Compte utilisateur introuvable.',
      });
    }

    this.assertEligibleMobileUser(user);

    // Génération d'un token de session sans '.' pour compatibilité native avec better-auth bearer()
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const rawRefreshToken = crypto.randomBytes(40).toString('base64url');
    const refreshTokenHash = this.sha256Hex(rawRefreshToken);
    const familyId = crypto.randomUUID();
    const now = Date.now();

    let createdSessionId: string | null = null;
    await this.prisma.$transaction(async (prismaTx) => {
      const session = await prismaTx.session.create({
        data: {
          token: sessionToken,
          userId: user.id,
          expiresAt: new Date(now + SESSION_TTL_MS),
          ipAddress: ipAddress || null,
          userAgent: userAgent ? userAgent.slice(0, 255) : null,
        },
        select: { id: true },
      });
      createdSessionId = session.id;

      await prismaTx.oAuthRefreshToken.create({
        data: {
          tokenHash: refreshTokenHash,
          familyId,
          userId: user.id,
          sessionId: session.id,
          deviceInfo: userAgent ? userAgent.slice(0, 255) : null,
          expiresAt: new Date(now + REFRESH_TOKEN_TTL_MS),
        },
      });
    });

    // Détection asynchrone et non bloquante d'une connexion sur un autre appareil
    void this.notifyIfNewDevice({
      userId: user.id,
      userAgent,
      ipAddress,
      deviceId,
      clientPlatform,
      currentSessionId: createdSessionId,
      currentFamilyId: familyId,
    });

    return {
      token_type: 'Bearer',
      access_token: sessionToken,
      refresh_token: rawRefreshToken,
      expires_in: Math.floor(SESSION_TTL_MS / 1000),
      user: this.sanitizeUser(user),
    };
  }

  private async notifyIfNewDevice(params: {
    userId: string;
    userAgent?: string;
    ipAddress?: string;
    deviceId?: string;
    clientPlatform?: string;
    currentSessionId?: string | null;
    currentFamilyId?: string | null;
  }): Promise<void> {
    if (!this.eventNotificationService || !this.prisma.verification) {
      return;
    }

    try {
      const check = await recordAndCheckNewDevice(this.prisma, params);
      if (!check.isNewDevice) {
        return;
      }

      const bucket10Min = Math.floor(check.occurredAt.getTime() / (10 * 60 * 1000));
      const idempotencyKey = `new_device:${params.userId}:${check.fingerprint}:${bucket10Min}`;

      this.logger.log(
        `🛡️ [MobileOAuth] Nouvelle connexion détectée pour ${params.userId} (${check.deviceLabel}, IP ${maskIpForLog(check.ipAddress)})`,
      );

      await this.eventNotificationService.dispatchNotificationEvent({
        type: 'SECURITY_NEW_DEVICE_LOGIN',
        recipientUserId: params.userId,
        deviceLabel: check.deviceLabel,
        platform: check.platform,
        ipAddress: check.ipAddress,
        loginDateTime: formatLoginDateTime(check.occurredAt),
        securityUrl: this.getAppBaseUrl(),
        idempotencyKey,
      });
    } catch (err) {
      this.logger.warn(
        `[MobileOAuth] Échec non bloquant de détection nouvel appareil pour ${params.userId} : ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  private async rotateRefreshToken(
    dto: MobileOAuthTokenDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<OAuthTokenResponse> {
    const rawRefreshToken = dto.refresh_token?.trim();
    if (!rawRefreshToken) {
      throw new BadRequestException({
        error: 'invalid_request',
        error_description: 'refresh_token est obligatoire.',
      });
    }

    const tokenHash = this.sha256Hex(rawRefreshToken);
    const record = await this.prisma.oAuthRefreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            username: true,
            image: true,
            role: true,
            tier: true,
            tierExpiresAt: true,
            emailVerified: true,
            uiLocale: true,
            preferredContentLanguages: true,
            status: true,
            banned: true,
            banReason: true,
            suspendedUntil: true,
            deletionScheduledAt: true,
          },
        },
      },
    });

    if (!record) {
      throw new UnauthorizedException({
        error: 'invalid_grant',
        error_description: 'Refresh token invalide.',
      });
    }

    // Détection de réutilisation ou token déjà révoqué -> révocation de toute la famille
    if (record.rotatedAt !== null || record.revokedAt !== null) {
      this.logger.warn(
        `🛡️ [MobileOAuth] Réutilisation ou token révoqué détecté (famille ${record.familyId}). Révocation complète.`,
      );
      await this.revokeTokenFamily(record.familyId);
      throw new UnauthorizedException({
        error: 'invalid_grant',
        error_description:
          'Session révoquée pour des raisons de sécurité. Veuillez vous reconnecter.',
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await this.prisma.oAuthRefreshToken.update({
        where: { id: record.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({
        error: 'invalid_grant',
        error_description: 'Votre session a expiré. Veuillez vous reconnecter.',
      });
    }

    this.assertEligibleMobileUser(record.user);

    const newSessionToken = crypto.randomBytes(32).toString('hex');
    const newRawRefreshToken = crypto.randomBytes(40).toString('base64url');
    const newRefreshHash = this.sha256Hex(newRawRefreshToken);
    const now = Date.now();

    const rotated = await this.prisma.$transaction(async (prismaTx) => {
      const updated = await prismaTx.oAuthRefreshToken.updateMany({
        where: {
          id: record.id,
          rotatedAt: null,
          revokedAt: null,
        },
        data: { rotatedAt: new Date() },
      });

      if (updated.count === 0) {
        return false;
      }

      const existingSession = await prismaTx.session.findUnique({
        where: { id: record.sessionId },
        select: { id: true },
      });

      let targetSessionId = record.sessionId;
      if (existingSession) {
        await prismaTx.session.update({
          where: { id: existingSession.id },
          data: {
            token: newSessionToken,
            expiresAt: new Date(now + SESSION_TTL_MS),
            ipAddress: ipAddress || undefined,
            userAgent: userAgent ? userAgent.slice(0, 255) : undefined,
          },
        });
      } else {
        const createdSession = await prismaTx.session.create({
          data: {
            token: newSessionToken,
            userId: record.user.id,
            expiresAt: new Date(now + SESSION_TTL_MS),
            ipAddress: ipAddress || null,
            userAgent: userAgent ? userAgent.slice(0, 255) : null,
          },
          select: { id: true },
        });
        targetSessionId = createdSession.id;
      }

      await prismaTx.oAuthRefreshToken.create({
        data: {
          tokenHash: newRefreshHash,
          familyId: record.familyId,
          userId: record.user.id,
          sessionId: targetSessionId,
          deviceInfo: userAgent ? userAgent.slice(0, 255) : record.deviceInfo,
          expiresAt: new Date(now + REFRESH_TOKEN_TTL_MS),
        },
      });

      return true;
    });

    if (!rotated) {
      await this.revokeTokenFamily(record.familyId);
      throw new UnauthorizedException({
        error: 'invalid_grant',
        error_description: 'Session révoquée suite à une requête concurrente.',
      });
    }

    return {
      token_type: 'Bearer',
      access_token: newSessionToken,
      refresh_token: newRawRefreshToken,
      expires_in: Math.floor(SESSION_TTL_MS / 1000),
      user: this.sanitizeUser(record.user),
    };
  }

  private async revokeTokenFamily(familyId: string): Promise<void> {
    const familyTokens = await this.prisma.oAuthRefreshToken.findMany({
      where: { familyId },
      select: { sessionId: true },
    });
    const sessionIds = [
      ...new Set(familyTokens.map((t) => t.sessionId).filter(Boolean)),
    ];

    await this.prisma.oAuthRefreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (sessionIds.length > 0) {
      await this.prisma.session.deleteMany({
        where: { id: { in: sessionIds } },
      });
    }
  }

  async revokeToken(
    dto: MobileOAuthRevokeDto,
    authorizationHeader?: string,
  ): Promise<{ success: boolean }> {
    const rawRefresh = dto.refresh_token?.trim() || dto.token?.trim();

    if (rawRefresh) {
      const tokenHash = this.sha256Hex(rawRefresh);
      const record = await this.prisma.oAuthRefreshToken.findUnique({
        where: { tokenHash },
        include: { user: { select: { role: true } } },
      });

      if (record && (record.user.role || '').toUpperCase() !== 'ADMIN') {
        await this.revokeTokenFamily(record.familyId);
      }
    }

    if (
      authorizationHeader &&
      authorizationHeader.toLowerCase().startsWith('bearer ')
    ) {
      const accessToken = authorizationHeader.slice(7).trim();
      if (accessToken) {
        const session = await this.prisma.session.findUnique({
          where: { token: accessToken },
          include: { user: { select: { role: true } } },
        });
        if (session && (session.user.role || '').toUpperCase() !== 'ADMIN') {
          await this.prisma.oAuthRefreshToken.updateMany({
            where: { sessionId: session.id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          await this.prisma.session.deleteMany({
            where: { id: session.id },
          });
        }
      }
    }

    return { success: true };
  }
}
