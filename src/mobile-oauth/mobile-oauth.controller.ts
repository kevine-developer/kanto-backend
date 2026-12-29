import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import {
  MobileOAuthService,
  OAUTH_CSRF_COOKIE_NAME,
} from './mobile-oauth.service.js';
import {
  MobileOAuthForgotPasswordDto,
  MobileOAuthLoginDto,
  MobileOAuthRegisterDto,
  MobileOAuthResendVerificationDto,
  MobileOAuthRevokeDto,
  MobileOAuthTokenDto,
} from './dto/mobile-oauth.dto.js';
import type { OAuthAuthorizeQuery } from './mobile-oauth.types.js';
import {
  renderAuthPortalPage,
  renderMobileCallbackFallbackPage,
} from './views/auth-portal.view.js';

function readCookie(req: Request, name: string): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(eqIndex + 1).trim());
      } catch {
        return part.slice(eqIndex + 1).trim();
      }
    }
  }
  return undefined;
}

@Controller('oauth')
export class MobileOAuthController {
  constructor(private readonly mobileOAuthService: MobileOAuthService) {}

  private setCsrfCookie(res: Response, csrfId: string, req: Request): void {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const isHttps =
      req.secure || req.protocol === 'https' || forwardedProto === 'https';

    res.cookie(OAUTH_CSRF_COOKIE_NAME, csrfId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: Boolean(isHttps),
      path: '/oauth',
      maxAge: 15 * 60 * 1000,
    });
  }

  /**
   * Point d'entrée OAuth 2.0 + PKCE (S256) sur auth-kanto.gastsar.fr.
   * Valide client_id, redirect_uri, state, code_challenge et affiche le portail web minimaliste.
   */
  @Get('authorize')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @Header('Pragma', 'no-cache')
  authorize(
    @Query() query: OAuthAuthorizeQuery,
    @Req() req: Request,
    @Res() res: Response,
  ): void {
    try {
      const { txPayload, txToken, screen, loginHint } =
        this.mobileOAuthService.validateAuthorizeRequest(query);

      this.setCsrfCookie(res, txPayload.csrfId, req);

      const errorMessage =
        query.error === 'google_failed'
          ? "La connexion avec Google n'a pas pu aboutir. Vous pouvez réessayer ou utiliser votre e-mail."
          : undefined;

      res.status(HttpStatus.OK).send(
        renderAuthPortalPage({
          txToken,
          initialScreen: screen,
          googleEnabled: this.mobileOAuthService.isGoogleEnabled(),
          appleEnabled: this.mobileOAuthService.isAppleEnabled(),
          loginHint,
          errorMessage,
          appBaseUrl: this.mobileOAuthService.getAppBaseUrl(),
        }),
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Requête d'authentification invalide.";
      res.status(HttpStatus.BAD_REQUEST).send(
        renderMobileCallbackFallbackPage({
          appDeepLinkUrl: 'kantomg://login',
          errorMessage: message,
        }),
      );
    }
  }

  /**
   * Alias ergonomiques /oauth/login et /oauth/register
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(
    @Body() dto: MobileOAuthLoginDto,
    @Req() req: Request,
    @Ip() ip: string,
  ): Promise<{ redirectUrl: string }> {
    const csrfCookie = readCookie(req, OAUTH_CSRF_COOKIE_NAME);
    return this.mobileOAuthService.loginWithEmail(dto, csrfCookie, ip);
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 6, ttl: 60000 } })
  async register(
    @Body() dto: MobileOAuthRegisterDto,
    @Req() req: Request,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<{ redirectUrl: string }> {
    const csrfCookie = readCookie(req, OAUTH_CSRF_COOKIE_NAME);
    return this.mobileOAuthService.registerWithEmail(
      dto,
      csrfCookie,
      ip,
      userAgent,
    );
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async forgotPassword(
    @Body() dto: MobileOAuthForgotPasswordDto,
    @Req() req: Request,
    @Ip() ip: string,
  ): Promise<{ success: boolean; cooldownSeconds: number; message: string }> {
    const csrfCookie = readCookie(req, OAUTH_CSRF_COOKIE_NAME);
    return this.mobileOAuthService.requestForgotPassword(dto, csrfCookie, ip);
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 2, ttl: 60000 } })
  async resendVerification(
    @Body() dto: MobileOAuthResendVerificationDto,
    @Req() req: Request,
    @Ip() ip: string,
  ): Promise<{ success: boolean; cooldownSeconds: number; message: string }> {
    const csrfCookie = readCookie(req, OAUTH_CSRF_COOKIE_NAME);
    return this.mobileOAuthService.resendVerificationEmail(dto, csrfCookie, ip);
  }

  /**
   * Démarrage Google OAuth depuis le navigateur sécurisé auth-kanto.
   */
  @Get('social/google')
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  async startGoogleSocial(
    @Query('tx') txToken: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const csrfCookie = readCookie(req, OAUTH_CSRF_COOKIE_NAME);
    try {
      const { location, setCookies } =
        await this.mobileOAuthService.startGoogleSocialAuth(
          txToken,
          csrfCookie,
          req,
        );

      for (const cookieHeader of setCookies) {
        res.append('Set-Cookie', cookieHeader);
      }

      res.redirect(302, location);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de lancer Google OAuth.';
      res.status(HttpStatus.BAD_REQUEST).send(
        renderMobileCallbackFallbackPage({
          appDeepLinkUrl: 'kantomg://login',
          errorMessage: msg,
        }),
      );
    }
  }

  /**
   * Pont interne après retour Better-Auth Google OAuth -> émission du code PKCE vers le mobile.
   */
  @Get('social/bridge')
  async completeGoogleSocialBridge(
    @Query('txNonce') txNonce: string,
    @Req() req: Request,
    @Res() res: Response,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<void> {
    try {
      const { redirectUrl } =
        await this.mobileOAuthService.completeGoogleSocialBridge(
          txNonce,
          req,
          ip,
          userAgent,
        );
      res.redirect(302, redirectUrl);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Échec de finalisation de l'authentification Google.";
      res.status(HttpStatus.BAD_REQUEST).send(
        renderMobileCallbackFallbackPage({
          appDeepLinkUrl: 'kantomg://login',
          errorMessage: msg,
        }),
      );
    }
  }

  /**
   * Échange du code d'autorisation PKCE ou rotation de refresh token.
   */
  @Post('token')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Header('Pragma', 'no-cache')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async token(
    @Body() dto: MobileOAuthTokenDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
    @Headers('x-device-id') deviceId?: string,
    @Headers('x-client-platform') clientPlatform?: string,
  ) {
    return this.mobileOAuthService.exchangeToken(
      dto,
      ip,
      userAgent,
      deviceId,
      clientPlatform,
    );
  }

  /**
   * Révocation explicite de session / refresh token (déconnexion mobile).
   */
  @Post('revoke')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async revoke(
    @Body() dto: MobileOAuthRevokeDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.mobileOAuthService.revokeToken(dto, authorization);
  }

  /**
   * Page de fallback Universal Link / App Link si le navigateur charge l'URL de callback HTTPS.
   */
  @Get('mobile-callback')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  mobileCallbackFallback(
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') error?: string,
    @Query('error_description') errorDescription?: string,
  ): string {
    if (!code && !error) {
      throw new BadRequestException('Paramètres de retour OAuth manquants.');
    }

    const appUrl = new URL('kantomg://auth/callback');
    if (code && /^[A-Za-z0-9_-]{16,256}$/.test(code)) {
      appUrl.searchParams.set('code', code);
    }
    if (state && /^[A-Za-z0-9_.-]{16,256}$/.test(state)) {
      appUrl.searchParams.set('state', state);
    }
    if (error && /^[A-Za-z0-9_.-]{1,64}$/.test(error)) {
      appUrl.searchParams.set('error', error);
    }
    if (errorDescription) {
      appUrl.searchParams.set(
        'error_description',
        errorDescription.slice(0, 200),
      );
    }

    return renderMobileCallbackFallbackPage({
      appDeepLinkUrl: appUrl.toString(),
      errorMessage: error
        ? errorDescription || "L'authentification a été annulée."
        : undefined,
    });
  }
}
