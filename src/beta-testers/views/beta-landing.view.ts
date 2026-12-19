/**
 * Kanto MG — Portail officiel et vitrine culturelle
 * Accessible sur app-kanto.gastsar.fr et kanto.mg
 *
 * Direction artistique : « Kanto — La culture malgache, autrement »
 * - Design éditorial contemporain d'inspiration magazine culturel & musée moderne
 * - Typographie Newsreader (titrage d'art & citations) + Plus Jakarta Sans (interface)
 * - Palette chromatique : Ivoire/Parchemin (#F8F6F0 / #0C0C0A), Noir Encre (#141311 / #F4F3EE),
 *   Terre cuite Tany mena (#B93826 / #E65A48), Vert Tanimbary (#2B4426 / #7AA870) & Ocre Ambré (#C48833).
 * - Zéro artifice générique / Zéro icône Sparkles.
 */

import { BETA_LANDING_CSS } from './beta-landing.styles.js';
import { renderBetaLandingBody } from './beta-landing.content.js';
import { PUBLIC_THEME_INIT_SCRIPT } from '../../common/web/public-layout.js';
import {
  getPublicPortalBaseUrl,
  KANTO_SOCIAL_IMAGE_HEIGHT,
  KANTO_SOCIAL_IMAGE_PATH,
  KANTO_SOCIAL_IMAGE_WIDTH,
  renderSeoHeadTags,
} from '../../common/web/seo-meta.util.js';

export interface BetaLandingPageOptions {
  initialRegistered?: boolean;
  registeredEmail?: string;
  errorMessage?: string;
  fromDeeplink?: boolean;
  targetPath?: string;
  initialTab?: 'download' | 'register' | 'already_registered' | 'unsubscribe';
  initialEmail?: string;
  unsubscribeToken?: string;
  supportEmail?: string;
  canonicalPath?: '/' | '/download';
  noindex?: boolean;
}

export function renderBetaLandingPage(
  options?: BetaLandingPageOptions,
): string {
  const currentYear = new Date().getFullYear();
  const supportEmail =
    options?.supportEmail || process.env.SUPPORT_EMAIL || 'contact@kanto.mg';
  const isRegistered = Boolean(options?.initialRegistered);

  const initialTab =
    options?.initialTab || (isRegistered ? 'already_registered' : 'register');
  const emailVal = escapeHtml(
    options?.registeredEmail || options?.initialEmail || '',
  );
  const errorVal = options?.errorMessage
    ? escapeHtml(options.errorMessage)
    : '';
  const tokenVal = escapeHtml(options?.unsubscribeToken || '');
  const fromDeeplink = Boolean(options?.fromDeeplink);
  const safeTargetPath = sanitizeDeepLinkTargetPath(options?.targetPath);

  const legalBaseUrl = getPublicPortalBaseUrl();
  const isDownloadMode =
    initialTab === 'download' || options?.canonicalPath === '/download';
  const canonicalUrl = isDownloadMode
    ? `${legalBaseUrl}/download`
    : `${legalBaseUrl}/`;
  const shouldNoindex = Boolean(
    options?.noindex ||
    fromDeeplink ||
    initialTab === 'unsubscribe' ||
    initialTab === 'already_registered',
  );

  const seoTitle = isDownloadMode
    ? 'Télécharger Kanto MG — Application Android & iOS'
    : 'Kanto MG — Apprendre le malgache, contes et proverbes';
  const seoDescription = isDownloadMode
    ? 'Installez Kanto MG sur Google Play (Android) et TestFlight (iOS) : explorez proverbes Ohabolana, contes Angano, Kabary et quiz gratuits sur Madagascar.'
    : 'Explorez la langue et la culture malgaches sur Kanto MG : proverbes (Ohabolana), contes (Angano), Kabary, poésies et quiz gratuits sur Android et iOS.';
  const socialImageUrl = `${legalBaseUrl}${KANTO_SOCIAL_IMAGE_PATH}`;

  const bodyHtml = renderBetaLandingBody({
    legalBaseUrl,
    supportEmail,
    initialTab,
    isRegistered,
    emailVal,
    errorVal,
    tokenVal,
    fromDeeplink,
    targetPath: escapeHtml(safeTargetPath),
    currentYear,
  });

  const seoHeadTags = renderSeoHeadTags({
    title: seoTitle,
    description: seoDescription,
    canonicalUrl,
    baseUrl: legalBaseUrl,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    imageUrl: socialImageUrl,
    imageAlt:
      'Kanto MG — Langue, contes, proverbes et patrimoine de Madagascar',
    noindex: shouldNoindex,
  });

  const structuredDataGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${legalBaseUrl}/#website`,
        url: `${legalBaseUrl}/`,
        name: 'Kanto MG',
        alternateName: 'Kanto — Patrimoine et langue malgaches',
        description:
          'Portail officiel Kanto MG : valorisation de la langue, de la littérature orale, des contes et de la culture malgaches.',
        inLanguage: ['fr-FR', 'mg-MG'],
      },
      {
        '@type': 'Organization',
        '@id': `${legalBaseUrl}/#organization`,
        name: 'Kanto MG',
        url: `${legalBaseUrl}/`,
        logo: {
          '@type': 'ImageObject',
          url: socialImageUrl,
          width: KANTO_SOCIAL_IMAGE_WIDTH,
          height: KANTO_SOCIAL_IMAGE_HEIGHT,
        },
        contactPoint: {
          '@type': 'ContactPoint',
          email: supportEmail,
          contactType: 'customer support',
          availableLanguage: ['French', 'Malagasy'],
        },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${legalBaseUrl}/#app`,
        name: 'Kanto MG',
        operatingSystem: 'Android 9+, iOS 15+',
        applicationCategory: 'EducationalApplication',
        applicationSubCategory: 'Culture, Langues & Patrimoine',
        inLanguage: ['fr', 'mg'],
        isAccessibleForFree: true,
        image: socialImageUrl,
        url: `${legalBaseUrl}/download`,
        downloadUrl: `${legalBaseUrl}/download`,
        installUrl: `${legalBaseUrl}/download`,
        description: seoDescription,
        featureList:
          'Proverbes malgaches (Ohabolana), Contes (Angano), Art oratoire (Kabary), Poésies (Tononkalo), Vocabulaire (Raki-teny), Histoire et quiz civiques de Madagascar.',
        publisher: { '@id': `${legalBaseUrl}/#organization` },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${legalBaseUrl}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: "L'accès iOS TestFlight est-il immédiat après l'inscription ?",
            acceptedAnswer: {
              '@type': 'Answer',
              text: "Non : l'envoi du formulaire enregistre votre candidature iOS. Vous recevrez ensuite l'invitation officielle Apple TestFlight par e-mail dès que votre identifiant Apple aura été ajouté à la liste des testeurs.",
            },
          },
          {
            '@type': 'Question',
            name: 'Comment rejoindre la bêta sur Android sans formulaire ?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: "Pour Android, l'accès passe directement par le Google Group officiel Kanto puis par la validation sur Google Play, en utilisant la même adresse Google sur les deux étapes.",
            },
          },
          {
            '@type': 'Question',
            name: 'Le programme de test est-il gratuit et utilisable hors-ligne ?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: "Oui, Kanto MG est accessible gratuitement pendant le programme bêta. L'application mobile affiche des publicités modérées (Google AdMob) dans sa version gratuite afin de financer son développement et son hébergement ; aucune annonce n'interrompt la lecture des contes (Angano), poèmes ou discours (Kabary), et les comptes VIP en sont exemptés. Le mode hors connexion est actuellement disponible de manière partielle sur certains contenus déjà chargés et continue d'être stabilisé ; une connexion Internet reste nécessaire pour le reste de l'application.",
            },
          },
          {
            '@type': 'Question',
            name: 'Comment mes données personnelles sont-elles protégées ?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: "Votre adresse e-mail est chiffrée au repos (AES-256-GCM) et utilisée uniquement pour gérer votre accès TestFlight. Aucune donnée n'est vendue ou transmise à des régies publicitaires, et vous pouvez vous désinscrire à tout moment.",
            },
          },
          {
            '@type': 'Question',
            name: "Que trouve-t-on dans l'application Kanto MG ?",
            acceptedAnswer: {
              '@type': 'Answer',
              text: "Kanto MG rassemble des proverbes malgaches (Ohabolana), des contes (Angano), l'art oratoire (Kabary), la poésie (Tononkalo), des citations, du vocabulaire (Raki-teny), l'histoire de Madagascar et des quiz culturels bilingues (malgache et français).",
            },
          },
        ],
      },
    ],
  };

  return `<!DOCTYPE html>
<html lang="fr" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(seoTitle)}</title>
  <meta name="theme-color" content="#0D0D0B">

  ${seoHeadTags}

  <!-- Données structurées Schema.org JSON-LD -->
  <script type="application/ld+json">
  ${JSON.stringify(structuredDataGraph).replace(/</g, '\\u003c')}
  </script>

  <!-- Typographies éditoriales -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400;1,6..72,500;1,6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">

  ${PUBLIC_THEME_INIT_SCRIPT}

  <style>
${BETA_LANDING_CSS}
  </style>
</head>
<body>
${bodyHtml}
  <script src="/beta-waitlist.js"></script>
</body>
</html>`.trim();
}

export { renderBetaWaitlistScript } from './beta-landing.script.js';

function sanitizeDeepLinkTargetPath(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw
    .trim()
    .replace(/^kantomg:\/\//i, '')
    .replace(/^kanto:\/\//i, '');
  cleaned = cleaned.replace(/^\/+/, '');
  if (!cleaned) return '';
  if (
    /[\r\n\t\0\\]/.test(cleaned) ||
    cleaned.includes('..') ||
    /^[a-zA-Z0-9+.-]+:/.test(cleaned)
  ) {
    return '';
  }
  if (!/^[a-zA-Z0-9_.\-~%!$&'()*+,;=:@/?#]+$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
