/**
 * Kanto MG — Utilitaires SEO, Open Graph, App Links & Directives Google
 * Centralise la génération des balises `<head>` pour le portail web,
 * les pages institutionnelles et les fiches culturelles (deeplinks).
 */

export const DEFAULT_PUBLIC_PORTAL_URL = 'https://app-kanto.gastsar.fr';
export const KANTO_ANDROID_PACKAGE = 'com.devengalere.kantomg';
export const KANTO_SOCIAL_IMAGE_PATH = '/assets/images/icon.png';
export const KANTO_SOCIAL_IMAGE_WIDTH = 1024;
export const KANTO_SOCIAL_IMAGE_HEIGHT = 1024;

export interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalUrl: string;
  baseUrl?: string;
  ogType?: 'website' | 'article';
  twitterCard?: 'summary_large_image' | 'summary';
  imageUrl?: string;
  imageAlt?: string;
  noindex?: boolean;
  nativeAppUrl?: string;
  includeHreflang?: boolean;
}

/**
 * Retourne l'URL publique de base du portail sans slash final.
 */
export function getPublicPortalBaseUrl(): string {
  const raw =
    process.env.PUBLIC_WEB_URL ||
    process.env.NATIVE_APP_URL ||
    process.env.APP_URL ||
    DEFAULT_PUBLIC_PORTAL_URL;
  return raw.trim().replace(/\/+$/, '') || DEFAULT_PUBLIC_PORTAL_URL;
}

/**
 * Échappe les caractères HTML sensibles dans les attributs et textes meta.
 */
export function escapeSeoHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Normalise une description pour les extraits Google (1 ligne, sans excès).
 */
export function normalizeMetaDescription(raw: string, maxLen = 160): string {
  const compact = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen - 1).trimEnd()}…`;
}

/**
 * Génère le bloc homogène des balises SEO, Open Graph, Twitter Card, App Links et Favicons.
 */
export function renderSeoHeadTags(options: SeoMetaOptions): string {
  const baseUrl = (options.baseUrl || getPublicPortalBaseUrl()).replace(
    /\/+$/,
    '',
  );
  const title = escapeSeoHtml(options.title);
  const description = escapeSeoHtml(
    normalizeMetaDescription(options.description, 165),
  );
  const canonicalUrl = escapeSeoHtml(options.canonicalUrl);
  const ogType = options.ogType || 'website';
  const twitterCard = options.twitterCard || 'summary_large_image';
  const imageUrl = escapeSeoHtml(
    options.imageUrl || `${baseUrl}${KANTO_SOCIAL_IMAGE_PATH}`,
  );
  const imageAlt = escapeSeoHtml(
    options.imageAlt ||
      'Kanto MG — Patrimoine, contes, proverbes et langue malgache',
  );
  const robotsContent = options.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const hreflangLines =
    options.includeHreflang !== false && !options.noindex
      ? `
  <link rel="alternate" hreflang="fr" href="${canonicalUrl}">
  <link rel="alternate" hreflang="x-default" href="${canonicalUrl}">`
      : '';

  const appLinksDeep = options.nativeAppUrl
    ? `
  <meta property="al:android:url" content="${escapeSeoHtml(options.nativeAppUrl)}">
  <meta property="al:ios:url" content="${escapeSeoHtml(options.nativeAppUrl)}">`
    : '';

  return `<meta name="description" content="${description}">
  <meta name="robots" content="${robotsContent}">
  <meta name="application-name" content="Kanto MG">
  <meta name="apple-mobile-web-app-title" content="Kanto MG">

  <!-- Canonical & Directives Google -->
  <link rel="canonical" href="${canonicalUrl}">${hreflangLines}

  <!-- Icônes haute résolution (Google SERP & iOS/Android) -->
  <link rel="icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png">
  <link rel="apple-touch-icon" sizes="1024x1024" href="${KANTO_SOCIAL_IMAGE_PATH}">

  <!-- Open Graph / Partage Social & Messageries -->
  <meta property="og:site_name" content="Kanto MG">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:locale:alternate" content="mg_MG">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:image:secure_url" content="${imageUrl}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="${KANTO_SOCIAL_IMAGE_WIDTH}">
  <meta property="og:image:height" content="${KANTO_SOCIAL_IMAGE_HEIGHT}">
  <meta property="og:image:alt" content="${imageAlt}">

  <!-- App Links (Liaison mobile Android & iOS) -->
  <meta property="al:android:package" content="${KANTO_ANDROID_PACKAGE}">
  <meta property="al:android:app_name" content="Kanto MG">
  <meta property="al:ios:app_name" content="Kanto MG">${appLinksDeep}

  <!-- Twitter Card -->
  <meta name="twitter:card" content="${twitterCard}">
  <meta name="twitter:site" content="@KantoMG">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${imageUrl}">
  <meta name="twitter:image:alt" content="${imageAlt}">`;
}
