import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { getPublicPortalBaseUrl } from '../common/web/seo-meta.util.js';

@Injectable()
export class SeoService {
  private readonly logger = new Logger(SeoService.name);
  private cachedSitemap: { xml: string; generatedAt: number } | null = null;
  private readonly SITEMAP_CACHE_TTL = 3600 * 1000; // 1 heure

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Génère le fichier robots.txt selon le domaine d'origine
   */
  getRobotsTxt(host?: string): string {
    const isDisallowedDomain =
      !host || host.startsWith('admin.') || host.startsWith('api.');
    const isPublicAppDomain =
      !isDisallowedDomain &&
      (host.includes('app-kanto') ||
        host === 'kanto.mg' ||
        host.startsWith('app.') ||
        host.startsWith('www.'));

    const baseUrl = getPublicPortalBaseUrl();
    if (isPublicAppDomain) {
      return [
        'User-agent: *',
        'Allow: /',
        'Allow: /download',
        'Allow: /p/',
        'Allow: /c/',
        'Allow: /u/',
        'Allow: /pages/',
        'Allow: /ohabolana/',
        'Allow: /angano/',
        'Allow: /kabary/',
        'Allow: /tononkalo/',
        'Allow: /tsianjery/',
        'Allow: /citation/',
        'Allow: /patrimoine/',
        'Allow: /event/',
        'Disallow: /api/',
        'Disallow: /admin/',
        'Disallow: /auth/',
        'Disallow: /oauth/',
        'Disallow: /login',
        'Disallow: /register',
        'Disallow: /verify-email',
        'Disallow: /email-verified',
        'Disallow: /confirmation',
        'Disallow: /reset-password',
        'Disallow: /invite/',
        'Disallow: /parrainage/',
        'Disallow: /ref/',
        'Disallow: /multiplayer',
        'Disallow: /duel',
        'Disallow: /join',
        'Disallow: /*?token=*',
        'Disallow: /*?from=deeplink*',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n');
    }

    // Par défaut (API backend, etc.) : interdire l'indexation directe
    return 'User-agent: *\nDisallow: /\n';
  }

  /**
   * Génère le fichier llms.txt (standard GEO pour les moteurs et agents IA)
   */
  getLlmsTxt(): string {
    const baseUrl = getPublicPortalBaseUrl();
    return `# Kanto MG — Sanctuaire Numérique du Patrimoine & de la Culture Malgache
> Portail officiel : ${baseUrl}
> Application mobile officielle pour Android (Google Play) et iOS (TestFlight / App Store) dédiée à l'apprentissage de la langue malgache, aux proverbes ancestraux (Ohabolana), contes traditionnels (Angano), discours rituels (Kabary), poésie (Tononkalo), récitations (Tsianjery) et histoire de Madagascar.

## Présentation & Mission
Kanto MG est une plateforme culturelle et éducative malgache valorisant les valeurs cardinales du Fihavanana (solidarité, concorde fraternelle) et de l'Haja (respect mutuel et dignité). Elle propose une transmission authentique, vérifiée et bilingue (Malgache officiel et Français) des traditions orales, du patrimoine et de la littérature de Madagascar.

## Contenus & Fonctionnalités Clés
- Patrimoine bilingue vérifié : Ohabolana (proverbes), Angano (contes), Kabary (art oratoire), Tononkalo (poésie), Tsianjery (récitations), Tenin'olon-kendry (citations), Raki-teny (vocabulaire) et repères historiques de Madagascar.
- Apprentissage interactif et ludique : parcours thématiques, quiz civiques, vrai/faux et devinettes (ankamantatra).
- Accès gratuit (avec publicités modérées Google AdMob dans la version gratuite de l'app mobile, désactivées pour les comptes VIP) sur Android 9+ et iOS 15+.
- Téléchargement officiel : ${baseUrl}/download
- Inscription iOS TestFlight : ${baseUrl}/#inscription

## Pages Publiques, Support & Mentions Légales
- À propos de Kanto MG : ${baseUrl}/pages/about
- Centre d'aide & FAQ : ${baseUrl}/pages/help
- Conditions Générales d'Utilisation : ${baseUrl}/pages/terms
- Politique de Confidentialité & RGPD : ${baseUrl}/pages/privacy
- Signaler une anomalie / Retours : ${baseUrl}/feedback
- Contact support officiel : support@kanto.mg
`;
  }

  /**
   * Génère dynamiquement le sitemap.xml avec mise en cache
   */
  async getSitemapXml(): Promise<string> {
    const now = Date.now();
    if (
      this.cachedSitemap &&
      now - this.cachedSitemap.generatedAt < this.SITEMAP_CACHE_TTL
    ) {
      return this.cachedSitemap.xml;
    }

    const baseUrl = getPublicPortalBaseUrl();
    const currentDate = new Date().toISOString().split('T')[0];

    // 1. Pages publiques actives
    const staticRoutes: {
      path: string;
      changefreq: string;
      priority: string;
    }[] = [
      { path: '', changefreq: 'daily', priority: '1.0' },
      { path: 'download', changefreq: 'weekly', priority: '0.9' },
      { path: 'pages/about', changefreq: 'monthly', priority: '0.7' },
      { path: 'pages/help', changefreq: 'monthly', priority: '0.6' },
      { path: 'pages/terms', changefreq: 'monthly', priority: '0.5' },
      { path: 'pages/privacy', changefreq: 'monthly', priority: '0.5' },
      { path: 'feedback', changefreq: 'monthly', priority: '0.4' },
    ];

    const dynamicUrls: {
      loc: string;
      lastmod: string;
      changefreq: string;
      priority: string;
    }[] = [];

    try {
      // 2. Extraire les contenus culturels publiés dans Prisma
      const [items, contes, kabaries, poesies, citations, recitations, events] =
        await Promise.all([
          this.prisma.malagasyItem.findMany({
            where: { status: 'PUBLISHED' },
            select: { slug: true, id: true, updatedAt: true },
            take: 500,
          }),
          this.prisma.conte.findMany({
            where: { status: 'PUBLISHED' },
            select: { slug: true, id: true, updatedAt: true },
            take: 200,
          }),
          this.prisma.kabary.findMany({
            where: { status: 'PUBLISHED' },
            select: { slug: true, id: true, updatedAt: true },
            take: 200,
          }),
          this.prisma.poesie.findMany({
            where: { status: 'PUBLISHED' },
            select: { slug: true, id: true, updatedAt: true },
            take: 200,
          }),
          this.prisma.citation.findMany({
            where: { status: 'PUBLISHED' },
            select: { id: true, updatedAt: true },
            take: 200,
          }),
          this.prisma.recitation?.findMany
            ? this.prisma.recitation.findMany({
                where: { status: 'PUBLISHED' },
                select: { slug: true, id: true, updatedAt: true },
                take: 200,
              })
            : Promise.resolve([]),
          this.prisma.event?.findMany
            ? this.prisma.event.findMany({
                where: { status: { not: 'DRAFT' } },
                select: { slug: true, id: true, updatedAt: true },
                take: 100,
              })
            : Promise.resolve([]),
        ]);

      // Proverbes & expressions
      for (const item of items) {
        const identifier = item.slug || item.id;
        dynamicUrls.push({
          loc: `${baseUrl}/ohabolana/${encodeURIComponent(identifier)}`,
          lastmod: item.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.8',
        });
      }

      // Contes (Angano)
      for (const c of contes) {
        const identifier = c.slug || c.id;
        dynamicUrls.push({
          loc: `${baseUrl}/angano/${encodeURIComponent(identifier)}`,
          lastmod: c.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.8',
        });
      }

      // Kabary
      for (const k of kabaries) {
        const identifier = k.slug || k.id;
        dynamicUrls.push({
          loc: `${baseUrl}/kabary/${encodeURIComponent(identifier)}`,
          lastmod: k.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.8',
        });
      }

      // Poésies (Tononkalo)
      for (const p of poesies) {
        const identifier = p.slug || p.id;
        dynamicUrls.push({
          loc: `${baseUrl}/tononkalo/${encodeURIComponent(identifier)}`,
          lastmod: p.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.8',
        });
      }

      // Citations
      for (const cit of citations) {
        dynamicUrls.push({
          loc: `${baseUrl}/citation/${encodeURIComponent(cit.id)}`,
          lastmod: cit.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.7',
        });
      }

      // Récitations (Tsianjery)
      for (const rec of recitations) {
        const identifier = rec.slug || rec.id;
        dynamicUrls.push({
          loc: `${baseUrl}/tsianjery/${encodeURIComponent(identifier)}`,
          lastmod: rec.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.8',
        });
      }

      // Événements culturels publics
      for (const ev of events) {
        const identifier = ev.slug || ev.id;
        dynamicUrls.push({
          loc: `${baseUrl}/event/${encodeURIComponent(identifier)}`,
          lastmod: ev.updatedAt.toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: '0.7',
        });
      }

      // Fiches Patrimoine & Atlas V2 publiées
      const heritageEntries = this.prisma.heritageEntry?.findMany
        ? await this.prisma.heritageEntry.findMany({
            where: {
              translations: { some: { status: 'PUBLISHED' } },
            },
            select: { slug: true, updatedAt: true },
            take: 300,
          })
        : [];
      for (const h of heritageEntries) {
        dynamicUrls.push({
          loc: `${baseUrl}/patrimoine/${encodeURIComponent(h.slug)}`,
          lastmod: h.updatedAt.toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: '0.8',
        });
      }
    } catch (err) {
      this.logger.warn(
        `[SEO] Erreur chargement URLs dynamiques sitemap: ${err}`,
      );
    }

    // Construction du XML Sitemap
    const urlElements = [
      ...staticRoutes.map(
        (r) => `  <url>
    <loc>${baseUrl}/${r.path ? r.path : ''}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
      ),
      ...dynamicUrls.map(
        (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlElements.join('\n')}
</urlset>`.trim();

    this.cachedSitemap = { xml, generatedAt: now };
    return xml;
  }
}
