import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js'; // NestJS Kanto App
import { PartnersModule } from './partners/partners.module.js';
import {
  LoggingInterceptor,
  TrafficRegulationInterceptor,
} from './common/interceptors/index.js';
import {
  HttpExceptionFilter,
  PrismaExceptionFilter,
} from './common/filters/index.js';
import { validateEnvironment } from './config/env.validation.js';
import express from 'express';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => {
      resolve(false);
    });
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '0.0.0.0');
  });
}

async function getAvailablePort(
  desiredPort: number,
  maxTries = 10,
): Promise<number> {
  for (let i = 0; i < maxTries; i++) {
    const candidatePort = desiredPort + i;
    if (await isPortFree(candidatePort)) {
      return candidatePort;
    }
  }
  return desiredPort;
}

async function bootstrap() {
  validateEnvironment();

  const isProduction = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    logger: isProduction ? ['error', 'warn'] : ['error', 'warn', 'log'],
  });

  // Faire confiance au reverse proxy (Nginx, Traefik) pour les headers X-Forwarded-Proto (HTTPS) et cookies
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TrafficRegulationInterceptor(),
  );
  app.useGlobalFilters(new HttpExceptionFilter(), new PrismaExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false, // Don't throw errors, just strip unknown fields to avoid breaking the frontend
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ─── CORS ─────────────────────────────────────────────────────────────────
  // En production, définir CORS_ORIGINS avec les domaines autorisés séparés par des virgules.
  // Ex: CORS_ORIGINS=https://admin.kanto.mg,https://app.kanto.mg
  // En développement, les origines locales et mobiles sont autorisées par défaut.
  const rawOrigins = process.env.CORS_ORIGINS;

  const defaultDevOrigins: (string | RegExp)[] = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'http://localhost:8081',
    'http://192.168.1.100:8081',
    'http://192.168.1.100:3000',
    'http://192.168.1.100:3001',
    /^kanto:\/\//,
    /^kantomg:\/\//,
    /^exp:\/\//,
    /^http:\/\/192\.168\.\d+\.\d+:\d+$/,
    /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/,
    /^http:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+:\d+$/,
    /^http:\/\/169\.254\.\d+\.\d+:\d+$/,
    'https://auth-kanto.gastsar.fr',
    'https://app-kanto.gastsar.fr',
    'https://api-kanto.gastsar.fr',
    'https://kanto.mg',
    'https://admin.kanto.mg',
    'https://app.kanto.mg',
    'https://kanto-admin.vercel.app',
    /^https:\/\/kanto-admin.*\.vercel\.app$/,
  ];

  const defaultProdOrigins: (string | RegExp)[] = [
    'https://admin.kanto.mg',
    'https://app.kanto.mg',
    'https://kanto.mg',
    'https://api-kanto.gastsar.fr',
    'https://auth-kanto.gastsar.fr',
    'https://app-kanto.gastsar.fr',
    /^https:\/\/.*\.gastsar\.fr$/,
    'https://kanto-admin.vercel.app',
    /^https:\/\/kanto-admin.*\.vercel\.app$/,
    /^https:\/\/.*\.kanto\.mg$/,
    /^kanto:\/\//,
    /^kantomg:\/\//,
  ];

  const envOrigins: (string | RegExp)[] = rawOrigins
    ? rawOrigins.split(',').map((o) => o.trim())
    : [];

  const allowedOrigins: (string | RegExp)[] = [
    ...(isProduction ? defaultProdOrigins : defaultDevOrigins),
    ...envOrigins,
  ];

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Autoriser les requêtes sans origine (apps mobiles natives, curl, Postman)
      if (!origin) {
        callback(null, true);
        return;
      }
      const cleanOrigin = origin.trim().replace(/\/$/, '');
      const allowed = allowedOrigins.some((pattern) =>
        pattern instanceof RegExp
          ? pattern.test(cleanOrigin) || pattern.test(origin)
          : pattern === cleanOrigin || pattern === origin,
      );
      if (allowed) {
        callback(null, true);
      } else {
        Logger.warn(
          `[CORS] Origine non autorisée bloquée : ${origin}`,
          'Bootstrap',
        );
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-API-Key',
      'X-App-Key',
      'x-app-key',
      'X-Requested-With',
      'Accept',
      'Origin',
      'Cookie',
      'Set-Cookie',
      'Cache-Control',
      'Pragma',
      'Expires',
      'baggage',
      'sentry-trace',
      'x-client-platform',
      'x-client-version',
      'x-app-version',
      'x-client-context',
      'x-kanto-client',
      'X-Client-Context',
      'X-Kanto-Client',
    ],
    exposedHeaders: ['Set-Cookie', 'X-Traffic-Regulation'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // ─── Sécurité HTTP & Content Security Policy (CSP) ──────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          scriptSrcAttr: ["'unsafe-inline'"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            'https://fonts.googleapis.com',
          ],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'https:',
            ...(isProduction ? [] : ['http:']),
          ],
          formAction: [
            "'self'",
            'https:',
            'kantomg:',
            'kanto:',
            ...(isProduction
              ? []
              : ['http:', 'exp:', 'exp+kantomg:', 'kantomg-dev:']),
          ],
          connectSrc: [
            "'self'",
            'https://api-kanto.gastsar.fr',
            'https://app-kanto.gastsar.fr',
            'https://auth-kanto.gastsar.fr',
            'https://*.gastsar.fr',
            'https://*.kanto.mg',
            'https://kanto-admin.vercel.app',
            ...(isProduction
              ? []
              : [
                  'http://localhost:*',
                  'http://127.0.0.1:*',
                  'http://192.168.*:*',
                  'http://10.*:*',
                ]),
          ],
          upgradeInsecureRequests: isProduction ? [] : null,
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Servir les assets publics statiques (logo officiel, favicon, polices de marque)
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    app.use(
      express.static(publicDir, {
        dotfiles: 'ignore',
        index: false,
        maxAge: '7d',
        setHeaders: (res) => {
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        },
      }),
    );
  }

  // Servir les fichiers audio et médias téléchargeables de manière sécurisée
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'), {
      dotfiles: 'ignore', // Bloque les fichiers cachés (.env, .git, etc.)
      index: false, // Empêche le directory browsing
      maxAge: '7d', // Mise en cache optimale
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff'); // Empêche le reniflage de type MIME
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    }),
  );

  // ─── Documentation Swagger / OpenAPI — API Partenaires & Organisateurs ──────
  const partnerSwaggerConfig = new DocumentBuilder()
    .setTitle('Kanto MG — API Partenaires & Développeurs')
    .setDescription(
      `Documentation officielle de l'API Partenaires de Kanto MG (v1).\n\n` +
        `### Authentification\n` +
        `Pour interagir avec l'API v1, renseignez votre clé secrète développeur soit :\n` +
        `- Via l'en-tête HTTP : \`X-API-Key: kanto_live_...\`\n` +
        `- Ou via Bearer : \`Authorization: Bearer kanto_live_...\`\n\n` +
        `Les clés de bac à sable utilisent le préfixe \`kanto_test_...\`.\n\n` +
        `### Scopes d'autorisation\n` +
        `- \`events:read\` : Consultation des événements du partenaire\n` +
        `- \`events:write\` : Création et modification d'événements\n` +
        `- \`events:delete\` : Annulation d'événements avec motif\n` +
        `- \`registrations:read\` : Consultation de la liste des participants (respect RGPD)\n` +
        `- \`media:upload\` : Téléversement d'affiches et bannières\n` +
        `- \`marketing:read\` : Consultation du catalogue publicitaire et suivi des demandes\n` +
        `- \`marketing:write\` : Soumission de demandes de sponsoring et messages`,
    )
    .setVersion('1.0.0')
    .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'X-API-Key')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'API Key' },
      'BearerAuth',
    )
    .build();

  const partnerDocument = SwaggerModule.createDocument(
    app,
    partnerSwaggerConfig,
    {
      include: [PartnersModule],
    },
  );
  SwaggerModule.setup('api/partners/docs', app, partnerDocument, {
    customSiteTitle: 'Kanto MG — Documentation API Partenaires',
  });

  const desiredPort = Number(process.env.PORT) || 3000;
  const port = await getAvailablePort(desiredPort);

  if (port !== desiredPort) {
    Logger.warn(
      `⚠️ Le port ${desiredPort} est déjà occupé. Bascule automatique sur le port disponible : ${port}`,
      'Bootstrap',
    );
  }

  await app.listen(port, '0.0.0.0');
  const launchMsg = `🚀 [Kanto Backend] Serveur démarré avec succès sur le port ${port} (Environnement: ${process.env.NODE_ENV || 'development'})`;
  if (isProduction) {
    console.log(launchMsg);
  } else {
    Logger.log(launchMsg, 'Bootstrap');
  }
}
void bootstrap();
