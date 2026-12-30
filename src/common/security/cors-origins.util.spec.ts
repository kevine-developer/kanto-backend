import { describe, it, expect } from '@jest/globals';
import {
  getBetterAuthTrustedOrigins,
  getConfiguredServiceHostnames,
  isOriginAllowedForCors,
  parseExplicitCorsOrigins,
} from './cors-origins.util.js';

describe('cors-origins.util — Durcissement CORS & Origines (KANTO-SEC-005)', () => {
  describe('isOriginAllowedForCors en production', () => {
    const prodEnv = { NODE_ENV: 'production' };

    it('autorise les requêtes sans Origin (mobile natif, curl)', () => {
      expect(
        isOriginAllowedForCors(undefined, { isProduction: true, env: prodEnv }),
      ).toBe(true);
    });

    it('autorise les domaines exacts de production Kanto', () => {
      expect(
        isOriginAllowedForCors('https://admin.kanto.mg', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('https://app-kanto.gastsar.fr', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('https://auth-kanto.gastsar.fr', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('https://partners.gastsar.fr', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('https://kanto-admin.vercel.app', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
    });

    it('bloque les sous-domaines Vercel multi-tenant et wildcards en production', () => {
      expect(
        isOriginAllowedForCors('https://kanto-admin-evil.vercel.app', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(false);
      expect(
        isOriginAllowedForCors('https://kanto-admin-test.vercel.app', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(false);
      expect(
        isOriginAllowedForCors('https://evil.gastsar.fr', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(false);
      expect(
        isOriginAllowedForCors('https://sub.kanto.mg', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(false);
      expect(
        isOriginAllowedForCors('http://localhost:3001', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(false);
      expect(
        isOriginAllowedForCors('exp://192.168.1.50:8081', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(false);
    });

    it('autorise les domaines configurés via ADMIN_FRONTEND_URL / CORS_ORIGINS sans wildcard', () => {
      const customEnv = {
        NODE_ENV: 'production',
        ADMIN_FRONTEND_URL: 'https://kanto-admin.custom-worker.workers.dev/',
        CORS_ORIGINS: '*, https://custom-portal.example.org/',
      };

      expect(
        isOriginAllowedForCors(
          'https://kanto-admin.custom-worker.workers.dev',
          { isProduction: true, env: customEnv },
        ),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('https://custom-portal.example.org', {
          isProduction: true,
          env: customEnv,
        }),
      ).toBe(true);
      // Même avec * injecté dans CORS_ORIGINS, la production refuse une origine tierce
      expect(
        isOriginAllowedForCors('https://attacker.com', {
          isProduction: true,
          env: customEnv,
        }),
      ).toBe(false);
    });

    it('autorise les schémas mobiles natifs kanto:// et kantomg://', () => {
      expect(
        isOriginAllowedForCors('kantomg://oauth-callback', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('kanto://login', {
          isProduction: true,
          env: prodEnv,
        }),
      ).toBe(true);
    });
  });

  describe('isOriginAllowedForCors en développement', () => {
    it('autorise localhost, 127.0.0.1, réseau LAN et exp://', () => {
      const devEnv = { NODE_ENV: 'development' };
      expect(
        isOriginAllowedForCors('http://localhost:3001', {
          isProduction: false,
          env: devEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('http://192.168.1.24:8081', {
          isProduction: false,
          env: devEnv,
        }),
      ).toBe(true);
      expect(
        isOriginAllowedForCors('exp://192.168.1.24:8081', {
          isProduction: false,
          env: devEnv,
        }),
      ).toBe(true);
    });
  });

  describe('getBetterAuthTrustedOrigins & helpers', () => {
    it('n inclut aucun wildcard *.gastsar.fr ou *.kanto.mg en production', () => {
      const origins = getBetterAuthTrustedOrigins(true, {
        NODE_ENV: 'production',
        CORS_ORIGINS: 'https://*, https://edge.kanto.mg',
      });

      expect(origins).not.toContain('https://*.gastsar.fr');
      expect(origins).not.toContain('https://*.kanto.mg');
      expect(origins).not.toContain('https://*');
      expect(origins).toContain('https://edge.kanto.mg');
      expect(origins).toContain('https://admin.kanto.mg');
    });

    it('parseExplicitCorsOrigins ignore les wildcards en production et normalise les URLs', () => {
      expect(
        parseExplicitCorsOrigins(
          '*, https://*.gastsar.fr, https://admin.kanto.mg/path',
          true,
        ),
      ).toEqual(['https://admin.kanto.mg']);
    });

    it('getConfiguredServiceHostnames extrait proprement les hôtes configurés', () => {
      const hosts = getConfiguredServiceHostnames({
        NODE_ENV: 'production',
        ADMIN_FRONTEND_URL: 'https://workers-admin.example.net/login',
      });
      expect(hosts.has('workers-admin.example.net')).toBe(true);
    });
  });
});
