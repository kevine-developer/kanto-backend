import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { createAuthMiddleware, APIError } from 'better-auth/api';
import { expo } from '@better-auth/expo';
import { admin, bearer } from 'better-auth/plugins';
import { adminAc, userAc } from 'better-auth/plugins/admin/access';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

import { ResendService } from '../integrations/resend/resend.service.js';
import type { PrismaService } from '../infrastructure/database/prisma.service.js';
import {
  formatLoginDateTime,
  maskIpForLog,
  recordAndCheckNewDevice,
} from './new-device-login.util.js';
import { maskEmailForLog } from '../common/utils/log-mask.util.js';

const authLogger = new Logger('BetterAuth');

// Instance Prisma dédiée à Better Auth avec pool dimensionné
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_AUTH_POOL_MAX) || 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Instance Resend pour les emails d'authentification avec traçabilité complète
const resendService = new ResendService(prisma as unknown as PrismaService);

const isProduction = process.env.NODE_ENV === 'production';

const devOrigins = [
  'exp://',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://localhost:8081',
  'http://localhost:*',
  'http://127.0.0.1:*',
  'https://auth-kanto.gastsar.fr',
  'https://app-kanto.gastsar.fr',
  'https://api-kanto.gastsar.fr',
  'https://kanto.mg',
  'https://admin.kanto.mg',
  'https://app.kanto.mg',
  'http://169.254.123.153:3000',
  'http://169.254.123.153:3001',
  'http://169.254.123.153:3002',
  'http://169.254.123.153:8081',
  'http://169.254.*:*',
  'http://169.254.*',
  'http://192.168.*:*',
  'http://192.168.*',
  'http://10.*:*',
  'http://10.*',
  'http://172.*:*',
  'http://172.*',
  'https://kanto-admin.vercel.app',
];

const prodOrigins = [
  'https://admin.kanto.mg',
  'https://app.kanto.mg',
  'https://kanto.mg',
  'https://auth.kanto.mg',
  'https://api-kanto.gastsar.fr',
  'https://auth-kanto.gastsar.fr',
  'https://app-kanto.gastsar.fr',
  'https://*.gastsar.fr',
  'https://kanto-admin.vercel.app',
  'https://*.kanto.mg',
];

export function getConfiguredAdminUrl(): string {
  if (process.env.ADMIN_FRONTEND_URL) {
    return process.env.ADMIN_FRONTEND_URL.replace(/\/+$/, '');
  }
  if (process.env.ADMIN_URL) {
    return process.env.ADMIN_URL.replace(/\/+$/, '');
  }
  return isProduction
    ? 'https://kanto-admin.vercel.app'
    : 'http://localhost:3001';
}

export function getConfiguredAuthUrl(): string {
  if (process.env.AUTH_URL) {
    return process.env.AUTH_URL.replace(/\/+$/, '');
  }
  if (process.env.PUBLIC_AUTH_URL) {
    return process.env.PUBLIC_AUTH_URL.replace(/\/+$/, '');
  }
  return isProduction
    ? 'https://auth-kanto.gastsar.fr'
    : 'http://localhost:3000';
}

export function getConfiguredNativeUrl(): string {
  if (process.env.NATIVE_APP_URL) {
    return process.env.NATIVE_APP_URL.replace(/\/+$/, '');
  }
  // En production, toutes les fonctionnalités d'authentification native résident sur auth-kanto.gastsar.fr
  return getConfiguredAuthUrl();
}

export function getConfiguredAppUrl(): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  if (process.env.PUBLIC_APP_URL) {
    return process.env.PUBLIC_APP_URL.replace(/\/+$/, '');
  }
  return isProduction
    ? 'https://app-kanto.gastsar.fr'
    : 'http://localhost:3000';
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [
    'kanto://',
    'kantomg://',
    'https://auth-kanto.gastsar.fr',
    'https://app-kanto.gastsar.fr',
    'https://api-kanto.gastsar.fr',
    'https://kanto.mg',
    'https://admin.kanto.mg',
    'https://app.kanto.mg',
    'https://kanto-admin.vercel.app',
    ...(process.env.ADMIN_FRONTEND_URL ? [process.env.ADMIN_FRONTEND_URL] : []),
    ...(process.env.ADMIN_URL ? [process.env.ADMIN_URL] : []),
    ...(process.env.NATIVE_APP_URL ? [process.env.NATIVE_APP_URL] : []),
    ...(process.env.PUBLIC_AUTH_URL ? [process.env.PUBLIC_AUTH_URL] : []),
    ...(process.env.AUTH_URL ? [process.env.AUTH_URL] : []),
    ...(isProduction ? prodOrigins : [...devOrigins, ...prodOrigins]),
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS
      ? process.env.BETTER_AUTH_TRUSTED_ORIGINS.split(',').map((o) => o.trim())
      : []),
    ...(process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
      : []),
  ],
  rateLimit: {
    enabled: true,
    window: 60, // Fenêtre glissante de 60s
    max: 100, // Protection contre brute force et saturation d'emails
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const clientHeader = (
        ctx.headers?.get('x-kanto-client') ||
        ctx.headers?.get('x-client-context') ||
        ctx.headers?.get('x-client-platform') ||
        ''
      ).toLowerCase();

      const origin = (ctx.headers?.get('origin') || '').toLowerCase();
      const referer = (ctx.headers?.get('referer') || '').toLowerCase();
      const configuredAdminBase = getConfiguredAdminUrl().toLowerCase();
      let configuredAdminHost = '';
      try {
        configuredAdminHost = new URL(configuredAdminBase).host.toLowerCase();
      } catch {
        // format url non standard
      }

      const redirectTo =
        typeof (ctx.body as any)?.redirectTo === 'string'
          ? ((ctx.body as any).redirectTo as string).toLowerCase()
          : '';

      const isFromAdmin =
        clientHeader === 'admin' ||
        (configuredAdminHost &&
          (origin.includes(configuredAdminHost) ||
            referer.includes(configuredAdminHost) ||
            redirectTo.includes(configuredAdminHost))) ||
        origin.includes('kanto-admin') ||
        origin.includes('admin') ||
        origin.includes(':3001') ||
        referer.includes('kanto-admin') ||
        referer.includes('admin') ||
        referer.includes(':3001') ||
        redirectTo.includes('admin') ||
        redirectTo.includes(':3001');

      // ────────────────────────────────────────────────────────────────────────
      // RÈGLE CRITIQUE 1 : INTERCEPTION SUR "/forget-password"
      // L'interface administrateur (kanto-admin) est strictement réservée aux comptes
      // possédant le rôle ADMIN. Une tentative de réinitialisation initiée depuis l'admin
      // pour un compte non-administrateur (ex: rôle USER ordinaire) doit être FORMELLEMENT
      // BLOQUÉE et REJETÉE avant toute émission de jeton ou d'email.
      // ────────────────────────────────────────────────────────────────────────
      if (ctx.path === '/forget-password') {
        const email = ((ctx.body as any)?.email as string | undefined)
          ?.trim()
          ?.toLowerCase();

        if (isFromAdmin && email) {
          const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true, role: true },
          });

          if (!user || user.role !== 'ADMIN') {
            authLogger.warn(
              `🛡️ [Auth Security] Tentative bloquée : demande de réinitialisation de mot de passe initiée depuis l'interface ADMIN pour un compte non-administrateur ("${maskEmailForLog(email)}", rôle: ${user?.role || 'INEXISTANT'}).`,
            );
            throw new APIError('FORBIDDEN', {
              message:
                "Cette interface de réinitialisation est strictement réservée aux comptes administrateurs de Kanto MG.",
            });
          }
        }
      }

      // ────────────────────────────────────────────────────────────────────────
      // RÈGLE CRITIQUE 2 : INTERCEPTION SUR "/reset-password"
      // Validation effective du mot de passe avec le jeton.
      // 1. Si la requête provient de l'admin, le compte associé au jeton DOIT être ADMIN.
      // 2. Si la requête provient du parcours mobile/public, le jeton ne doit pas être un jeton admin.
      // ────────────────────────────────────────────────────────────────────────
      if (ctx.path === '/reset-password') {
        const token = ((ctx.body as any)?.token as string | undefined)?.trim();

        if (token) {
          const contextRecord = await prisma.verification.findFirst({
            where: { identifier: `reset-password-context:${token}` },
          });

          if (contextRecord) {
            let meta: {
              context?: 'native' | 'admin';
              userId?: string;
              role?: string;
            } = {};
            try {
              meta = JSON.parse(contextRecord.value);
            } catch {
              meta = { context: contextRecord.value as any };
            }

            // Cas 1 : Tentative d'utiliser un jeton natif dans l'interface admin
            if (isFromAdmin && meta.context === 'native') {
              authLogger.warn(
                `🛡️ [Auth Security] Blocage : jeton natif soumis sur l'interface d'administration.`,
              );
              throw new APIError('FORBIDDEN', {
                message:
                  "Ce lien de réinitialisation est réservé à l'application mobile et ne peut pas être utilisé sur l'interface d'administration.",
              });
            }

            // Cas 2 : Tentative pour un rôle non-administrateur de réinitialiser sur l'admin
            if (
              isFromAdmin &&
              meta.role &&
              meta.role !== 'ADMIN' &&
              meta.role !== 'admin'
            ) {
              authLogger.warn(
                `🛡️ [Auth Security] Blocage : compte non-administrateur (${meta.role}) sur l'interface d'administration.`,
              );
              throw new APIError('FORBIDDEN', {
                message:
                  "Accès refusé : ce compte ne dispose pas des privilèges administrateur.",
              });
            }

            // Cas 3 : Tentative d'utiliser un jeton administrateur sur le parcours mobile natif
            if (!isFromAdmin && meta.context === 'admin') {
              authLogger.warn(
                `🛡️ [Auth Security] Blocage : jeton administrateur soumis sur le parcours mobile.`,
              );
              throw new APIError('FORBIDDEN', {
                message:
                  "Ce lien de réinitialisation est réservé aux administrateurs.",
              });
            }
          } else if (isFromAdmin) {
            // Sécurité de secours : si le contextRecord est absent mais que la requête vient de l'admin,
            // retrouver l'utilisateur dans la table de vérification Better-Auth pour vérifier son rôle
            const baVerification = await prisma.verification.findFirst({
              where: { value: token },
            });
            if (baVerification) {
              const targetUser = await prisma.user.findFirst({
                where: {
                  OR: [
                    { id: baVerification.identifier },
                    { email: baVerification.identifier },
                  ],
                },
                select: { id: true, role: true },
              });
              if (targetUser && targetUser.role !== 'ADMIN') {
                authLogger.warn(
                  `🛡️ [Auth Security] Blocage : compte non-administrateur (${targetUser.role}) sur l'interface d'administration (via baVerification).`,
                );
                throw new APIError('FORBIDDEN', {
                  message:
                    "Accès refusé : seuls les administrateurs peuvent réinitialiser leur mot de passe depuis cette console.",
                });
              }
            }
          }
        }
      }
    }),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24, // 24 heures de validité
    sendVerificationEmail: async ({ user, url, token }) => {
      // 🛡️ SÉCURITÉ & SÉPARATION DES RÔLES :
      // Les comptes administrateurs ne doivent JAMAIS recevoir d'email de confirmation utilisateur.
      // Leur compte est vérifié automatiquement à l'initialisation et ils reçoivent exclusivement
      // l'email de réinitialisation/définition de mot de passe pointant vers l'interface admin.
      const defaultAdminEmail =
        process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase();
      const userEmailNormalized = user.email.trim().toLowerCase();

      if (defaultAdminEmail && userEmailNormalized === defaultAdminEmail) {
        authLogger.log(
          `🛡️ Compte administrateur (${maskEmailForLog(user.email)}) : email de confirmation ignoré (l'admin reçoit uniquement le lien de réinitialisation admin).`,
        );
        return;
      }

      try {
        const existingUser = await prisma.user.findUnique({
          where: { email: userEmailNormalized },
          select: { role: true },
        });
        if (existingUser?.role === 'ADMIN') {
          authLogger.log(
            `🛡️ Rôle ADMIN actif pour (${maskEmailForLog(user.email)}) : email de confirmation ignoré (non applicable aux administrateurs).`,
          );
          return;
        }
      } catch (checkErr: unknown) {
        authLogger.warn(
          `⚠️ Vérification du rôle ignorée pour (${maskEmailForLog(user.email)}) : ${checkErr instanceof Error ? checkErr.message : String(checkErr)}`,
        );
      }

      authLogger.log(
        `✉️ Envoi de l'email de confirmation à : ${maskEmailForLog(user.email)}`,
      );
      try {
        const baseUrl = getConfiguredAuthUrl();
        let origin = baseUrl;
        if (!process.env.PUBLIC_AUTH_URL && !process.env.AUTH_URL) {
          try {
            const parsed = new URL(url);
            // S'assurer que le lien cible toujours le domaine d'authentification dédié
            if (parsed.host.includes('app-kanto')) {
              origin = baseUrl;
            } else {
              origin = parsed.origin;
            }
          } catch {
            origin = baseUrl;
          }
        }

        // Format d'URL de confirmation : https://auth-kanto.gastsar.fr/confirmation?token=...
        const confirmationUrl = new URL('/confirmation', origin);
        confirmationUrl.searchParams.set('token', token);
        const verifyUrl = confirmationUrl.toString();

        await resendService.sendVerificationEmail({
          to: user.email,
          verifyUrl,
          token,
          userName: user.name || undefined,
        });
      } catch (err: unknown) {
        authLogger.error(
          `❌ Erreur lors de l'envoi de l'email de confirmation : ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
  },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
  },
  account: {
    modelName: 'Account',
    // Indispensable pour l'authentification mobile Expo / React Native :
    // WebBrowser (Chrome Custom Tabs / Safari) ne partage pas les cookies de session avec le fetch natif.
    // L'intégrité du state reste entièrement sécurisée et vérifiée via la table de verification en base de données.
    skipStateCookieCheck: true,
    storeStateStrategy: 'database',
    accountLinking: {
      // Permet la liaison automatique d'un compte Google à un compte email/mdp existant
      // si l'email correspond — même si l'email local n'est pas encore vérifié.
      // Google garantit lui-même que l'email est vérifié (emailVerified: true).
      enabled: true,
      requireLocalEmailVerified: false,
      // Si la liaison est effectuée, on marque l'email local comme vérifié
      // (cohérent : Google a prouvé que l'utilisateur possède cet email)
      trustedProviders: ['google'],
    },
  },
  emailAndPassword: {
    enabled: true,
    resetPasswordTokenExpiresIn: 3600, // 1 heure
    revokeSessionsOnPasswordReset: true, // Invalidation automatique de toutes les sessions actives
    sendResetPassword: async ({ user, url, token }, request) => {
      authLogger.log(
        `🔑 Demande de réinitialisation de mot de passe pour : ${maskEmailForLog(user.email)}`,
      );
      try {
        // 1. Détection intelligente et vérification stricte du contexte (Admin vs Native)
        // Priorité absolue aux variables d'environnement (ADMIN_FRONTEND_URL, ADMIN_URL, NATIVE_APP_URL)
        const configuredAdminBase = getConfiguredAdminUrl();
        let configuredAdminHost = '';
        try {
          configuredAdminHost = new URL(configuredAdminBase).host.toLowerCase();
        } catch {
          // Format d'URL non standard
        }

        let isTargetingAdmin = false;

        // Analyse de callbackURL dans l'url fournie par Better-Auth
        if (url) {
          try {
            const parsedUrl = new URL(url);
            const callbackParam =
              parsedUrl.searchParams.get('callbackURL') || '';
            if (callbackParam) {
              const decoded = decodeURIComponent(callbackParam).toLowerCase();
              if (
                (configuredAdminHost &&
                  decoded.includes(configuredAdminHost)) ||
                decoded.includes('kanto-admin') ||
                decoded.includes('admin') ||
                decoded.includes(':3001') ||
                decoded.includes('vercel.app')
              ) {
                isTargetingAdmin = true;
              }
            }
          } catch {
            // URL non analysable
          }
        }

        // Analyse des en-têtes HTTP de la requête (origin, referer, x-client-context)
        if (request && typeof (request as any).headers?.get === 'function') {
          const origin = (
            (request as any).headers.get('origin') || ''
          ).toLowerCase();
          const referer = (
            (request as any).headers.get('referer') || ''
          ).toLowerCase();
          const clientContext = (
            (request as any).headers.get('x-client-context') || ''
          ).toLowerCase();

          if (
            clientContext === 'admin' ||
            (configuredAdminHost &&
              (origin.includes(configuredAdminHost) ||
                referer.includes(configuredAdminHost))) ||
            origin.includes('kanto-admin') ||
            origin.includes('admin') ||
            origin.includes(':3001') ||
            referer.includes('kanto-admin') ||
            referer.includes('admin') ||
            referer.includes(':3001')
          ) {
            isTargetingAdmin = true;
          }
        }

        // 2. RÈGLE CRITIQUE DE SÉCURITÉ :
        // Un utilisateur ayant le rôle standard (USER) ne peut JAMAIS réinitialiser dans le contexte admin.
        // Seuls les comptes avec rôle effectif ADMIN peuvent recevoir un lien d'administration.
        const isAdminUser =
          (user as any).role === 'ADMIN' || (user as any).role === 'admin';

        if (isTargetingAdmin && !isAdminUser) {
          authLogger.warn(
            `🛡️ Tentative de réinitialisation bloquée : l'adresse email "${maskEmailForLog(user.email)}" (rôle: ${(user as any).role || 'USER'}) a été soumise depuis l'interface administrateur mais ne possède pas les privilèges requis. Aucun email envoyé.`,
          );
          return;
        }

        const context: 'admin' | 'native' =
          isTargetingAdmin && isAdminUser ? 'admin' : 'native';

        // 3. Verrouillage du jeton en base pour assurer l'étanchéité stricte des parcours
        try {
          await prisma.verification.create({
            data: {
              identifier: `reset-password-context:${token}`,
              value: JSON.stringify({
                context,
                userId: user.id,
                role: (user as any).role || 'USER',
              }),
              expiresAt: new Date(Date.now() + 3600 * 1000),
            },
          });
        } catch (ctxErr) {
          authLogger.warn(
            `⚠️ Impossible de persister le contexte du jeton : ${ctxErr instanceof Error ? ctxErr.message : String(ctxErr)}`,
          );
        }

        // 4. Génération de l'URL sécurisée et envoi de l'e-mail dédié
        if (context === 'admin') {
          // Parcours Administrateur Kanto MG (priorité absolue à la variable d'environnement)
          const adminFrontendUrl = getConfiguredAdminUrl();
          const resetPasswordUrl = new URL('/reset-password', adminFrontendUrl);
          resetPasswordUrl.searchParams.set('token', token);

          authLogger.log(
            `🛡️ Envoi d'email de réinitialisation administrateur vers ${maskEmailForLog(user.email)} (${resetPasswordUrl.origin})`,
          );

          await resendService.sendAdminPasswordResetEmail({
            to: user.email,
            resetUrl: resetPasswordUrl.toString(),
            token,
            userName: user.name || undefined,
          });
        } else {
          // Parcours Application Native Kanto MG (priorité absolue à la variable d'environnement)
          const nativeAppUrl = getConfiguredNativeUrl();
          const resetPasswordUrl = new URL('/reset-password', nativeAppUrl);
          resetPasswordUrl.searchParams.set('token', token);

          authLogger.log(
            `📱 Envoi d'email de réinitialisation natif vers ${maskEmailForLog(user.email)} (${resetPasswordUrl.origin})`,
          );

          await resendService.sendNativeUserPasswordResetEmail({
            to: user.email,
            resetUrl: resetPasswordUrl.toString(),
            token,
            userName: user.name || undefined,
          });
        }
      } catch (err: unknown) {
        authLogger.error(
          `❌ Erreur lors de l'envoi de l'email via Resend : ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
    onPasswordReset: ({ user }): Promise<void> => {
      authLogger.log(
        `🔒 Mot de passe réinitialisé avec succès pour : ${maskEmailForLog(user.email)}`,
      );
      return Promise.resolve();
    },
  },
  plugins: [
    expo(),
    bearer(),
    admin({
      defaultRole: 'USER',
      adminRoles: ['ADMIN', 'admin'],
      roles: {
        ADMIN: adminAc,
        admin: adminAc,
        USER: userAc,
        user: userAc,
      },
    }),
  ],
  user: {
    modelName: 'User',
    additionalFields: {
      tier: {
        type: 'string',
        defaultValue: 'FREE',
        input: false,
      },
      username: {
        type: 'string',
        required: false,
      },
      termsAcceptedAt: {
        type: 'date',
        required: false,
        input: true,
      },
      termsVersion: {
        type: 'string',
        required: false,
        defaultValue: '1.0',
        input: true,
      },
      uiLocale: {
        type: 'string',
        required: false,
        defaultValue: 'fr',
        input: true,
      },
      preferredContentLanguages: {
        type: 'string[]',
        required: false,
        defaultValue: ['mg', 'fr'],
        input: true,
      },
    },
    changeEmail: {
      enabled: true,
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: (user) =>
          Promise.resolve({
            data: {
              ...user,
              // Photo de profil : null par défaut si aucune image fournie (ex: inscription email/mot de passe).
              // Les clients mobile et admin affichent automatiquement le logo officiel sans générer d'asset Cloudinary.
              image: (user as any).image || null,
              // Preuve d'audit légale : horodatage systématique de l'acceptation des CGU
              termsAcceptedAt: (user as any).termsAcceptedAt || new Date(),
              termsVersion: (user as any).termsVersion || '1.0',
            },
          }),
        after: async (user) => {
          // Si l'utilisateur est déjà vérifié lors de sa création (ex: inscription via Google OAuth),
          // lui faire parvenir l'email de bienvenue de la plateforme
          if ((user as any).emailVerified && (user as any).email) {
            try {
              await resendService.sendWelcomeEmail({
                to: (user as any).email,
                userName: (user as any).name || undefined,
              });
            } catch (err) {
              authLogger.warn(
                `⚠️ Échec envoi email de bienvenue pour ${maskEmailForLog((user as any).email)} : ${err instanceof Error ? err.message : String(err)}`,
              );
            }
          }
        },
      },
    },
    session: {
      create: {
        after: async (session, ctx) => {
          try {
            const path = ctx?.path || '';
            const headers = ctx?.headers;
            const requestUrl =
              typeof ctx?.request?.url === 'string' ? ctx.request.url : '';
            const cookieHeader = (headers?.get?.('cookie') || '').toLowerCase();

            // Ignorer l'inscription (première session) et les sessions temporaires du bridge Google OAuth mobile
            // (l'alerte mobile est déclenchée de façon unique par /oauth/token avec x-device-id).
            if (
              path.startsWith('/sign-up') ||
              path.includes('/oauth/social') ||
              requestUrl.includes('/oauth/social') ||
              (path.includes('/callback/') &&
                cookieHeader.includes('kanto_oauth_csrf='))
            ) {
              return;
            }

            const ipAddress =
              (session as any).ipAddress ||
              headers?.get?.('cf-connecting-ip') ||
              headers?.get?.('x-real-ip') ||
              headers?.get?.('x-forwarded-for') ||
              null;
            const userAgent =
              (session as any).userAgent ||
              headers?.get?.('user-agent') ||
              null;
            const deviceId = headers?.get?.('x-device-id') || null;
            const clientPlatform = headers?.get?.('x-client-platform') || null;

            const check = await recordAndCheckNewDevice(prisma, {
              userId: session.userId,
              userAgent,
              ipAddress,
              deviceId,
              clientPlatform,
              currentSessionId: session.id,
            });

            if (!check.isNewDevice) {
              return;
            }

            const user = await prisma.user.findUnique({
              where: { id: session.userId },
              select: {
                id: true,
                email: true,
                name: true,
                role: true,
                uiLocale: true,
                pushToken: true,
              },
            });
            if (!user) return;

            const bucket10Min = Math.floor(
              check.occurredAt.getTime() / (10 * 60 * 1000),
            );
            const idempotencyKey = `notif_new_device:${user.id}:${check.fingerprint}:${bucket10Min}`;

            // Déduplication persistante (10 min) via la table `verifications` (pas de colonne idempotencyKey sur Notification)
            const alreadyAlerted = await prisma.verification.findFirst({
              where: { identifier: idempotencyKey },
              select: { id: true },
            });
            if (alreadyAlerted) return;

            await prisma.verification.create({
              data: {
                identifier: idempotencyKey,
                value: 'sent',
                expiresAt: new Date(check.occurredAt.getTime() + 10 * 60 * 1000),
              },
            });

            const titleMg =
              'Fiarovana : fidirana avy amin’ny fitaovana vaovao';
            const titleFr = 'Sécurité : nouvelle connexion détectée';
            const messageMg = `Niditra tamin’ny fitaovana vaovao (${check.deviceLabel}) ny kaontinao Kanto. Raha tsy ianao no nanao izany dia ovao haingana ny tenimiafinao.`;
            const messageFr = `Votre compte Kanto vient d’être connecté depuis un nouvel appareil (${check.deviceLabel}). Si ce n’était pas vous, sécurisez votre compte immédiatement.`;

            await prisma.notification.create({
              data: {
                userId: user.id,
                titleMg,
                titleFr,
                messageMg,
                messageFr,
                category: 'system',
                badgeText: 'Fiarovana',
                badgeType: 'info',
                iconName: 'shield-checkmark',
                iconColor: '#C0392B',
                targetRoute: '/(screens)/profile/securitySettings',
                isBroadcast: false,
                isRead: false,
              },
            });

            if (user.pushToken && (user.pushToken.startsWith('ExponentPushToken') || user.pushToken.startsWith('ExpoPushToken'))) {
              const isMg = user.uiLocale === 'mg';
              void fetch('https://exp.host/--/api/v2/push/send', {
                method: 'POST',
                headers: {
                  Accept: 'application/json',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  to: user.pushToken,
                  sound: 'default',
                  title: isMg ? titleMg : titleFr,
                  body: isMg ? messageMg : messageFr,
                  data: {
                    category: 'system',
                    targetRoute: '/(screens)/profile/securitySettings',
                  },
                }),
                signal: AbortSignal.timeout(5000),
              }).catch(() => {});
            }

            if (user.email) {
              const securityUrl =
                user.role === 'ADMIN'
                  ? `${getConfiguredAdminUrl()}/login`
                  : getConfiguredAppUrl();

              authLogger.log(
                `🛡️ Alerte connexion nouvel appareil pour ${user.id} (${check.deviceLabel}, IP ${maskIpForLog(check.ipAddress)})`,
              );

              await resendService.sendNewDeviceLoginEmail({
                to: user.email,
                userName: user.name || undefined,
                deviceLabel: check.deviceLabel,
                platform: check.platform,
                ipAddress: check.ipAddress,
                loginDateTime: formatLoginDateTime(check.occurredAt),
                securityUrl,
                idempotencyKey: `email_${idempotencyKey}`,
              });
            }
          } catch (err: unknown) {
            authLogger.warn(
              `⚠️ Échec non bloquant de détection nouvel appareil : ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        },
      },
    },
  },
  session: {
    modelName: 'Session',
    // Durée de vie d'une session : 7 jours
    expiresIn: 60 * 60 * 24 * 7,
    // Renouvellement automatique si la session est utilisée dans les 24 dernières heures
    updateAge: 60 * 60 * 24,
  },

  advanced: {
    ipAddress: {
      ipAddressHeaders: ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip'],
    },
    defaultCookieAttributes: {
      sameSite: isProduction ? 'none' : 'lax',
      secure: isProduction ? true : false,
      partitioned: isProduction ? true : false,
    },
  },
});

export type Auth = typeof auth;
