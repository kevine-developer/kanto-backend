import { LocksService } from './locks/locks.service.js';
import {
  formatInfoBannerConfig,
  getDefaultPlacementsMap,
} from './locks/constants/info-banner-placements.constant.js';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Ip,
  Logger,
  Optional,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';

import { AppService } from './app.service.js';
import { renderEmailVerificationPage } from './auth/views/email-verification.view.js';
import { renderNativePasswordResetPage } from './auth/views/native-password-reset.view.js';
import {
  renderBetaLandingPage,
  renderBetaWaitlistScript,
} from './beta-testers/views/beta-landing.view.js';
import { PrismaService } from './prisma/prisma.service.js';
import { RedisService } from './redis/redis.service.js';
import { ResendService } from './integrations/resend/resend.service.js';
import { buildFeedbackAdminEmail } from './integrations/resend/templates/index.js';
import { BetaTestersService } from './beta-testers/beta-testers.service.js';
import { ActionRateLimiterService } from './common/security/action-rate-limiter.service.js';
import {
  extractHost,
  isAuthDomain,
  isAppDomain,
  isAdminDomain,
  DEFAULT_AUTH_BASE_URL,
  DEFAULT_APP_BASE_URL,
  sanitizeRedirectUrl,
} from './common/security/domain-routing.util.js';

@Controller()
export class AppController {
  private readonly logger = new Logger(AppController.name);

  constructor(
    private readonly appService: AppService,
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly redisService?: RedisService,
    @Optional() private readonly resendService?: ResendService,
    @Optional() private readonly betaTestersService?: BetaTestersService,
    @Optional() private readonly locksService?: LocksService,
    @Optional() private readonly actionRateLimiter?: ActionRateLimiterService,
  ) {}

  /**
   * Racine de l'API Kanto (GET /)
   * - Réponse discrète JSON pour les clients API / mobiles.
   * - Si un paramètre d'erreur legacy d'auth est passé, redirige vers /confirmation.
   * - Si l'hôte est app-kanto.gastsar.fr, sert le portail d'accès anticipé avec compteur en direct.
   */
  @Get()
  async getHello(
    @Query('error') error?: string,
    @Query('email') email?: string,
    @Res() res?: Response,
    @Req() req?: Request,
  ): Promise<void> {
    // Si une redirection d'erreur auth arrive sur la racine (legacy), rediriger vers /confirmation sur le domaine auth
    if (error) {
      const baseUrl =
        process.env.AUTH_URL ||
        process.env.PUBLIC_AUTH_URL ||
        process.env.BETTER_AUTH_URL ||
        DEFAULT_AUTH_BASE_URL;
      const target = `${baseUrl}/confirmation?error=${encodeURIComponent(error)}${email ? `&email=${encodeURIComponent(email)}` : ''}`;
      const safeTarget = sanitizeRedirectUrl(
        target,
        `${DEFAULT_AUTH_BASE_URL}/confirmation`,
      );
      res!.redirect(302, safeTarget);
      return;
    }

    const host = extractHost(req);

    // Si la requête provient de auth-kanto.gastsar.fr sans paramètre d'auth, rediriger vers app-kanto.gastsar.fr
    if (isAuthDomain(host)) {
      res!.redirect(302, `${DEFAULT_APP_BASE_URL}/`);
      return;
    }

    // Si la requête provient du domaine app-kanto.gastsar.fr ou d'un hôte lié aux tests, servir la landing page
    if (
      host &&
      (isAppDomain(host) ||
        host.includes('app-kanto') ||
        host.includes('beta-kanto') ||
        host.startsWith('app.'))
    ) {
      let testerCount = 0;
      try {
        if (this.betaTestersService) {
          testerCount = await this.betaTestersService.getPublicTesterCount();
        } else if (this.prisma) {
          testerCount = await this.prisma.betaTester.count({
            where: { status: { not: 'REJECTED' } },
          });
        }
      } catch {
        testerCount = 0;
      }

      // Interception sécurisée si des query params sont arrivés par GET
      const queryEmail = (req?.query?.email as string)?.trim()?.toLowerCase();
      const queryFullName = (req?.query?.fullName as string)?.trim();
      const queryWebsite = (req?.query?.website as string)?.trim();

      let initialRegistered = false;
      let registeredEmail = '';

      if (queryEmail && queryEmail.includes('@') && !queryWebsite) {
        try {
          if (this.betaTestersService) {
            const ip =
              (req?.headers?.['x-forwarded-for'] as string)
                ?.split(',')[0]
                ?.trim() ||
              req?.ip ||
              req?.socket?.remoteAddress;
            const userAgent = req?.headers?.['user-agent'] as string;
            await this.betaTestersService.register(
              {
                email: queryEmail,
                fullName: queryFullName || undefined,
                platforms: ['ANDROID'],
                termsAccepted: true,
              },
              ip,
              userAgent,
            );
          }
          initialRegistered = true;
          registeredEmail = queryEmail;
        } catch (e) {
          this.logger.warn(
            `[AppController] Erreur auto-inscription query email: ${e}`,
          );
        }
      }

      res!.setHeader('Content-Type', 'text/html; charset=utf-8');
      res!.send(
        renderBetaLandingPage({
          testerCount,
          initialRegistered,
          registeredEmail,
        }),
      );
      return;
    }

    res!.status(200).json({
      status: 'ok',
      service: 'kanto-backend',
    });
  }

  /**
   * Logo officiel Kanto MG (PNG)
   * Servi avec mise en cache optimisée pour le portail web app-kanto.gastsar.fr
   */
  @Get('logo.png')
  @Get('images/logo.png')
  getLogo(@Res() res: Response): void {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'logo.png'),
      path.resolve(process.cwd(), 'public', 'images', 'logo.png'),
      path.resolve(process.cwd(), 'uploads', 'logo.png'),
    ];
    for (const f of candidates) {
      if (fs.existsSync(f)) {
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        res.sendFile(f);
        return;
      }
    }
    res.status(HttpStatus.NOT_FOUND).send('Logo not found');
  }

  /**
   * Favicon officiel Kanto MG
   */
  @Get('favicon.ico')
  @Get('favicon.png')
  getFavicon(@Res() res: Response): void {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'favicon.ico'),
      path.resolve(process.cwd(), 'public', 'favicon.png'),
    ];
    for (const f of candidates) {
      if (fs.existsSync(f)) {
        res.setHeader('Content-Type', 'image/x-icon');
        res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        res.sendFile(f);
        return;
      }
    }
    res.status(HttpStatus.NOT_FOUND).send('Favicon not found');
  }

  /**
   * Police officielle du logo Kanto MG (LazyDog TTF)
   */
  @Get('fonts/LazyDog.ttf')
  getLogoFont(@Res() res: Response): void {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'fonts', 'LazyDog.ttf'),
    ];
    for (const f of candidates) {
      if (fs.existsSync(f)) {
        res.setHeader('Content-Type', 'font/ttf');
        res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
        res.sendFile(f);
        return;
      }
    }
    res.status(HttpStatus.NOT_FOUND).send('Font not found');
  }

  @Get('beta-waitlist.js')
  getBetaWaitlistScript(@Res() res: Response): void {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(renderBetaWaitlistScript());
  }

  /**
   * Redirection conviviale pour les liens légaux et CGU vers /pages/terms et /pages/privacy
   */
  @Get('cgu')
  @Get('terms')
  handleTermsRedirect(@Res() res: Response): void {
    res.redirect(301, '/pages/terms');
  }

  @Get('confidentialite')
  @Get('privacy')
  handlePrivacyRedirect(@Res() res: Response): void {
    res.redirect(301, '/pages/privacy');
  }

  /**
   * Route de réinitialisation de mot de passe (GET /reset-password)
   * - Si l'hôte correspond à l'interface d'administration (ex: admin.kanto.mg, :3001) :
   *   Redirige vers l'interface kanto-admin.
   * - Si l'hôte correspond au domaine public natif (ex: app-kanto.gastsar.fr) ou requêtes mobiles :
   *   Sert directement la page web responsive Kanto MG avec déclenchement deep link et fallback sécurisé.
   *   NE JAMAIS rediriger un utilisateur natif vers l'administration.
   */
  @Get('reset-password')
  handleResetPasswordRedirect(
    @Query('token') token: string,
    @Query('error') error: string,
    @Res() res: Response,
    @Req() req: Request,
  ): void {
    const isProduction = process.env.NODE_ENV === 'production';
    const adminFrontendUrl =
      process.env.ADMIN_FRONTEND_URL ||
      process.env.ADMIN_URL ||
      (isProduction
        ? 'https://kanto-admin.vercel.app'
        : 'http://localhost:3001');

    const host = extractHost(req);
    const referer = ((req?.headers?.referer as string) || '').toLowerCase();

    // 1. Détection domaine administration (priorité absolue à l'environnement configuré)
    let configuredAdminHost = '';
    try {
      configuredAdminHost = new URL(adminFrontendUrl).host.toLowerCase();
    } catch {
      // Ignorer si URL invalide
    }

    const isAdmin =
      isAdminDomain(host, referer) ||
      (configuredAdminHost &&
        (host.includes(configuredAdminHost) ||
          referer.includes(configuredAdminHost)));

    if (isAdmin) {
      try {
        const targetUrl = new URL('/reset-password', adminFrontendUrl);
        if (token) {
          targetUrl.searchParams.set('token', token);
        }
        this.logger.log(
          `🔄 [Admin] Redirection de /reset-password vers l'interface admin : ${targetUrl.toString()}`,
        );
        res.redirect(302, targetUrl.toString());
        return;
      } catch {
        res.redirect(
          302,
          `${adminFrontendUrl}/reset-password?token=${encodeURIComponent(token || '')}`,
        );
        return;
      }
    }

    // 2. Séparation stricte des domaines :
    // Si la requête provient d'app-kanto.gastsar.fr (site public), rediriger vers auth-kanto.gastsar.fr (domaine auth dédié)
    if (isAppDomain(host)) {
      const authBaseUrl =
        process.env.AUTH_URL ||
        process.env.PUBLIC_AUTH_URL ||
        DEFAULT_AUTH_BASE_URL;
      const targetUrl = new URL('/reset-password', authBaseUrl);
      if (token) targetUrl.searchParams.set('token', token);
      if (error) targetUrl.searchParams.set('error', error);
      const safeUrl = sanitizeRedirectUrl(
        targetUrl.toString(),
        `${authBaseUrl}/reset-password`,
      );

      this.logger.log(
        `🔄 [Domain Separation] Redirection de /reset-password depuis app-kanto vers ${safeUrl}`,
      );
      res.redirect(302, safeUrl);
      return;
    }

    // 3. Parcours utilisateur natif Kanto MG servi sur auth-kanto.gastsar.fr
    this.logger.log(
      `📱 [Native] Affichage de la vue web de réinitialisation native pour l'hôte : ${host || 'auth-kanto.gastsar.fr'}`,
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(renderNativePasswordResetPage({ token, error }));
  }

  /**
   * Endpoint de confirmation d'email (ex: https://api-kanto.gastsar.fr/confirmation)
   * - Vérifie l'état du token en base de données :
   *   1. Temps limite dépassé (> 24h) -> affiche l'écran d'expiration
   *   2. Compte déjà confirmé (emailVerified: true) -> affiche "Compte déjà actif"
   *   3. Token valide -> redirige vers Better-Auth (/api/auth/verify-email)
   * - Supporte également les statuts explicites (?status=success, ?status=already_confirmed, ?status=expired)
   */
  @Get('confirmation')
  async getConfirmation(
    @Query('token') token?: string,
    @Query('error') error?: string,
    @Query('email') email?: string,
    @Query('status') status?: 'success' | 'already_confirmed' | 'expired',
    @Res() res?: Response,
    @Req() req?: Request,
  ): Promise<void> {
    const host = extractHost(req);

    // Séparation stricte : Si requête arrive sur app-kanto.gastsar.fr (site public),
    // rediriger vers auth-kanto.gastsar.fr (domaine auth dédié)
    if (isAppDomain(host)) {
      const authBaseUrl =
        process.env.AUTH_URL ||
        process.env.PUBLIC_AUTH_URL ||
        DEFAULT_AUTH_BASE_URL;
      const targetUrl = new URL('/confirmation', authBaseUrl);
      if (token) targetUrl.searchParams.set('token', token);
      if (error) targetUrl.searchParams.set('error', error);
      if (email) targetUrl.searchParams.set('email', email);
      if (status) targetUrl.searchParams.set('status', status);
      const safeUrl = sanitizeRedirectUrl(
        targetUrl.toString(),
        `${authBaseUrl}/confirmation`,
      );

      this.logger.log(
        `🔄 [Domain Separation] Redirection de /confirmation depuis app-kanto vers ${safeUrl}`,
      );
      res!.redirect(302, safeUrl);
      return;
    }

    const baseUrl =
      process.env.AUTH_URL ||
      process.env.PUBLIC_AUTH_URL ||
      process.env.BETTER_AUTH_URL ||
      DEFAULT_AUTH_BASE_URL;

    // Helper : envoyer la page HTML de vérification
    const sendHtmlPage = (html: string) => {
      res!.setHeader('Content-Type', 'text/html; charset=utf-8');
      res!.status(200).send(html);
    };

    // 1. Détection si la confirmation a déjà été effectuée pour cette adresse email
    if (email && this.prisma) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { email },
        });
        if (user && user.emailVerified) {
          return sendHtmlPage(
            renderEmailVerificationPage({ status: 'already_confirmed', email }),
          );
        }
      } catch {
        // En cas d'exception Prisma, continuer le flux
      }
    }

    // 2. Traitement d'un token fourni dans l'URL (?token=...)
    if (token) {
      let isExpired = false;
      let associatedEmail = email;

      if (this.prisma) {
        try {
          const verification = await this.prisma.verification.findFirst({
            where: { value: token },
          });

          if (verification) {
            associatedEmail = verification.identifier || email;

            // Vérification du temps limite (24h de validité)
            if (
              verification.expiresAt &&
              verification.expiresAt.getTime() < Date.now()
            ) {
              isExpired = true;
            } else {
              // Vérifier si l'utilisateur lié est déjà confirmé
              const user = await this.prisma.user.findUnique({
                where: { email: verification.identifier },
              });
              if (user && user.emailVerified) {
                return sendHtmlPage(
                  renderEmailVerificationPage({
                    status: 'already_confirmed',
                    email: verification.identifier,
                  }),
                );
              }
            }
          }
        } catch {
          // Fallback sur redirection standard si Prisma indisponible
        }
      }

      // Si le temps limite de 24h est dépassé
      if (isExpired) {
        return sendHtmlPage(
          renderEmailVerificationPage({
            status: 'expired',
            error: 'TOKEN_EXPIRED',
            email: associatedEmail,
          }),
        );
      }

      // Redirection vers Better-Auth verify-email
      // On utilise res.redirect() directement — pas de return string pour éviter ERR_HTTP_HEADERS_SENT
      const callbackUrl = new URL('/confirmation', baseUrl);
      callbackUrl.searchParams.set('status', 'success');
      if (associatedEmail) {
        callbackUrl.searchParams.set('email', associatedEmail);
      }

      const verifyTarget = `${baseUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent(callbackUrl.toString())}`;
      res!.redirect(302, verifyTarget);
      return;
    }

    // 3. Déclenchement de l'email de bienvenue transactionnel après confirmation d'adresse email
    if (status === 'success' && email && this.prisma && this.resendService) {
      void this.prisma.user
        .findUnique({
          where: { email },
          select: { email: true, name: true },
        })
        .then((verifiedUser) => {
          if (verifiedUser && this.resendService) {
            void this.resendService
              .sendWelcomeEmail({
                to: verifiedUser.email,
                userName: verifiedUser.name || undefined,
              })
              .catch((err) => {
                this.logger.warn(
                  `[AppController] Échec envoi email de bienvenue à ${verifiedUser.email}:`,
                  err,
                );
              });
          }
        })
        .catch((err) => {
          this.logger.warn(
            `[AppController] Erreur récupération utilisateur pour email de bienvenue :`,
            err,
          );
        });
    }

    // 4. Affichage de la vue de confirmation (succès, déjà confirmé, expiré ou erreur)
    return sendHtmlPage(renderEmailVerificationPage({ error, email, status }));
  }

  @Get('email-verified')
  @Header('Content-Type', 'text/html; charset=utf-8')
  getEmailVerified(
    @Query('error') error?: string,
    @Query('email') email?: string,
    @Query('status') status?: 'success' | 'already_confirmed' | 'expired',
  ): string {
    return renderEmailVerificationPage({ error, email, status });
  }

  @Get('auth/email-verified')
  @Header('Content-Type', 'text/html; charset=utf-8')
  getAuthEmailVerified(
    @Query('error') error?: string,
    @Query('email') email?: string,
    @Query('status') status?: 'success' | 'already_confirmed' | 'expired',
  ): string {
    return renderEmailVerificationPage({ error, email, status });
  }

  @Get('health')
  async getHealth(@Res({ passthrough: true }) res: Response) {
    let dbStatus: 'up' | 'down' = 'up';
    let redisStatus: 'up' | 'down' | 'disabled' = 'disabled';

    // 1. Sonde PostgreSQL non bloquante (timeout strict 2 secondes via Promise.race)
    if (this.prisma) {
      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('PostgreSQL check timeout')), 2000),
        );
        await Promise.race([this.prisma.$queryRaw`SELECT 1`, timeoutPromise]);
        dbStatus = 'up';
      } catch (err: any) {
        this.logger.error(
          `❌ [HealthCheck] PostgreSQL indisponible : ${err?.message || 'Erreur inconnue'}`,
        );
        dbStatus = 'down';
      }
    }

    // 2. Sonde Redis (si configuré)
    if (this.redisService) {
      if (!process.env.REDIS_URL?.trim()) {
        redisStatus = 'disabled';
      } else {
        redisStatus = this.redisService.isAvailable() ? 'up' : 'down';
      }
    }

    const isHealthy = dbStatus === 'up';
    if (!isHealthy) {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }

    return {
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      service: 'kanto-backend',
      checks: {
        database: dbStatus,
        redis: redisStatus,
      },
    };
  }

  /**
   * Endpoint de feedback utilisateur (POST /feedback)
   * Reçoit un retour depuis l'application mobile et envoie un email à l'admin.
   */
  @Post('feedback')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async submitFeedback(
    @Body()
    body: {
      type?: string;
      message?: string;
      userName?: string;
      userEmail?: string;
    },
    @Ip() ip: string,
  ): Promise<{ success: boolean; message: string }> {
    const { type, message, userName, userEmail } = body ?? {};

    if (!message || typeof message !== 'string' || message.trim().length < 10) {
      throw new BadRequestException(
        'Le message de feedback doit contenir au moins 10 caractères.',
      );
    }

    if (
      !userEmail ||
      typeof userEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail.trim())
    ) {
      throw new BadRequestException(
        'Une adresse e-mail valide est obligatoire pour envoyer un avis.',
      );
    }

    const cleanEmail = userEmail.trim().toLowerCase();
    const limitHandle = this.actionRateLimiter
      ? await this.actionRateLimiter.enforceCooldownAndQuota({
          action: 'app_feedback',
          targetKey: cleanEmail,
          clientKey: ip,
          cooldownLadderSec: [60, 120, 600],
          burstWindowMs: 15 * 60 * 1000,
          dailyMax: 5,
          clientMax: 4,
          clientWindowMs: 5 * 60 * 1000,
          cooldownMessage: (wait) =>
            `Votre avis a déjà été transmis. Veuillez patienter ${wait} avant d'en envoyer un autre.`,
        })
      : null;

    const adminEmail = process.env.ADMIN_EMAIL || 'yvesnarsonkevine@gmail.com';

    const { subject, html, text } = buildFeedbackAdminEmail({
      type: type || 'general',
      userName,
      userEmail,
      message,
    });

    try {
      if (this.resendService) {
        await this.resendService.sendEmail({
          to: adminEmail,
          subject,
          html,
          text,
          replyTo: userEmail,
        });
      } else {
        this.logger.warn(
          '[Feedback] ResendService non disponible — feedback non envoyé par email.',
        );
        this.logger.log(`[Feedback] ${text}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[Feedback] Échec envoi email admin : ${msg}`);
      // On ne remonte pas l'erreur à l'utilisateur — le feedback est enregistré en log
    } finally {
      limitHandle?.releaseLock();
    }

    return {
      success: true,
      message: 'Feedback reçu. Merci pour votre retour !',
    };
  }

  /**
   * Endpoint public retournant l'état d'activation des langues de l'application mobile.
   * Alias de compatibilité pour le client mobile Kanto (LanguageContext).
   */
  @Get('system/languages')
  async getSystemLanguages() {
    if (this.locksService) {
      return this.locksService.getAppLanguages();
    }
    return {
      enabledUiLocales: ['fr', 'mg'],
      defaultUiLocale: 'fr',
      fr: true,
      mg: true,
      activeLanguages: ['fr', 'mg'],
      defaultLanguage: 'fr',
    };
  }

  /**
   * Endpoint public retournant l'état d'activation global et par emplacement
   * des bandeaux d'information de l'application mobile.
   */
  @Get('system/info-banners')
  async getSystemInfoBanners() {
    if (this.locksService) {
      return this.locksService.getInfoBannerConfig();
    }
    return formatInfoBannerConfig(true, getDefaultPlacementsMap(true));
  }
}
