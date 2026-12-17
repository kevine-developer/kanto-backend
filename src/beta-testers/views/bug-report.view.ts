/**
 * Kanto MG — Page dédiée au signalement de bugs et retours bêta-testeurs.
 * Accessible publiquement via /feedback, /bug-report, /signaler-bug ou /retours.
 *
 * Design System officiel Kanto MG (Terre & Encre) :
 * - Vert Tanimbary (#6B9E61 / #4A6741), Ocre Doré (#C58B38), Terracotta (#C0392B)
 * - Typographie Plus Jakarta Sans et identité LazyDog
 * - ZÉRO emoji : icônes vectorielles SVG épurées et sémantiques
 * - ZÉRO référence IA (pas de Sparkles, pas de néon ni de glassmorphism artificiel)
 * - Recommandation claire d'utiliser l'application mobile avec le DeepLink kantomg://feedback?type=bug
 * - Formulaire web sobre et complet de repli
 * - Protection RGPD et chiffrement AES-256-GCM
 */

import {
  PUBLIC_REVIEWS_SCRIPT,
  PUBLIC_SHELL_CSS,
  PUBLIC_THEME_INIT_SCRIPT,
  renderPublicFooter,
  renderPublicHeader,
  renderPublicReviewsSection,
} from '../../common/web/public-layout.js';
import {
  getPublicPortalBaseUrl,
  renderSeoHeadTags,
} from '../../common/web/seo-meta.util.js';

export interface BugReportPageOptions {
  initialType?: string;
  initialPlatform?: string;
  initialEmail?: string;
  supportEmail?: string;
}

export function renderBugReportPage(options?: BugReportPageOptions): string {
  const currentYear = new Date().getFullYear();
  const supportEmail =
    options?.supportEmail || process.env.SUPPORT_EMAIL || 'support@kanto.mg';
  const validTypes = [
    'BUG',
    'UI_UX',
    'PERFORMANCE',
    'CONTENT',
    'SUGGESTION',
    'OTHER',
  ];
  const rawType = (options?.initialType || 'BUG').toUpperCase();
  const initialType = validTypes.includes(rawType) ? rawType : 'BUG';

  const validPlatforms = ['ANDROID', 'IOS', 'ALL'];
  const rawPlatform = (options?.initialPlatform || 'ANDROID').toUpperCase();
  const initialPlatform = validPlatforms.includes(rawPlatform)
    ? rawPlatform
    : 'ANDROID';

  const initialEmail = escapeHtml(options?.initialEmail || '');

  const legalBaseUrl = getPublicPortalBaseUrl();
  const feedbackTitle = 'Signaler une anomalie & Retours — Kanto MG';
  const feedbackDesc =
    "Espace officiel de signalement technique et de retours pour l'application mobile Kanto MG sur Android et iOS.";
  const canonicalFeedbackUrl = `${legalBaseUrl}/feedback`;
  const hasPrefillQuery = Boolean(
    options?.initialEmail || options?.initialType || options?.initialPlatform,
  );

  const seoHeadTags = renderSeoHeadTags({
    title: feedbackTitle,
    description: feedbackDesc,
    canonicalUrl: canonicalFeedbackUrl,
    baseUrl: legalBaseUrl,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    imageAlt: 'Kanto MG — Assistance et retours bêta-testeurs',
    noindex: hasPrefillQuery,
  });

  const feedbackJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: feedbackTitle,
    description: feedbackDesc,
    url: canonicalFeedbackUrl,
    publisher: {
      '@type': 'Organization',
      name: 'Kanto MG',
      url: `${legalBaseUrl}/`,
    },
  };

  return `<!DOCTYPE html>
<html lang="fr" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${feedbackTitle}</title>
  <meta name="theme-color" content="#0D0D0B">

  ${seoHeadTags}

  <!-- Données structurées Schema.org JSON-LD -->
  <script type="application/ld+json">
  ${JSON.stringify(feedbackJsonLd).replace(/</g, '\\u003c')}
  </script>

  <!-- Typographie -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">

  ${PUBLIC_THEME_INIT_SCRIPT}

  <style>
    ${PUBLIC_SHELL_CSS}

    :root, [data-theme="dark"] {
      --color-surface-subtle: #1A1916;
      --color-surface-input: #10100E;
      --color-border-strong: #3E3C37;
      --color-text: var(--color-ink);
      --color-text-secondary: var(--color-ink-muted);
      --color-text-muted: var(--color-ink-subtle);
      --color-brand-title: var(--color-ink);
    }

    [data-theme="light"] {
      --color-surface-subtle: #EDEAE2;
      --color-surface-input: #FFFFFF;
      --color-border-strong: #C9C4B8;
      --color-text: var(--color-ink);
      --color-text-secondary: var(--color-ink-muted);
      --color-text-muted: var(--color-ink-subtle);
      --color-brand-title: var(--color-ink);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }

    body {
      font-family: var(--font-sans);
      background-color: var(--color-bg);
      color: var(--color-text);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      line-height: 1.6;
    }

    main {
      flex: 1;
      max-width: 820px;
      margin: 0 auto;
      width: 100%;
      padding: 28px 20px 56px;
    }

    @media (min-width: 768px) {
      main {
        padding: 44px 32px 72px;
      }
    }

    .intro-header {
      margin-bottom: 28px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--color-border);
      text-align: left;
    }

    .section-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--color-accent);
      background: var(--color-accent-soft);
      border: 1px solid var(--color-accent-border);
      padding: 3px 9px;
      border-radius: var(--radius-xs);
      margin-bottom: 12px;
    }

    .page-title {
      font-family: var(--font-serif);
      font-size: clamp(26px, 5vw, 38px);
      font-weight: 600;
      color: var(--color-heading);
      letter-spacing: -0.025em;
      margin-bottom: 10px;
      line-height: 1.15;
    }

    .page-subtitle {
      font-size: 14.5px;
      color: var(--color-text-secondary);
      max-width: 62ch;
      line-height: 1.65;
    }

    /* ─── RECOMMANDATION DEEPLINK (ÉDITORIAL SOBRE) ─── */
    .app-rec-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-left: 3px solid var(--color-sage);
      border-radius: var(--radius-xs);
      padding: 20px 18px;
      margin-bottom: 24px;
    }

    @media (min-width: 600px) {
      .app-rec-card {
        padding: 24px;
        margin-bottom: 28px;
      }
    }

    .app-rec-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--color-sage);
      background: var(--color-sage-soft);
      border: 1px solid var(--color-sage-border);
      padding: 3px 9px;
      border-radius: var(--radius-xs);
      margin-bottom: 12px;
    }

    .app-rec-title {
      font-family: var(--font-serif);
      font-size: 19px;
      font-weight: 600;
      color: var(--color-heading);
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .app-rec-title svg {
      color: var(--color-sage);
      flex-shrink: 0;
    }

    .app-rec-desc {
      font-size: 13.5px;
      color: var(--color-text-secondary);
      line-height: 1.6;
      margin-bottom: 18px;
    }

    .app-rec-desc strong {
      color: var(--color-text);
    }

    .deeplink-btn-wrap {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    .btn-deeplink {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 46px;
      gap: 10px;
      background: var(--color-bg);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      padding: 11px 18px;
      border-radius: var(--radius-xs);
      font-size: 13.5px;
      font-weight: 700;
      text-decoration: none;
      transition: background-color 0.15s ease, border-color 0.15s ease;
      cursor: pointer;
    }

    @media (min-width: 520px) {
      .btn-deeplink {
        width: auto;
        padding: 11px 20px;
      }
    }

    .btn-deeplink:hover {
      background: var(--color-sage-soft);
      border-color: var(--color-sage);
    }

    .deeplink-hint {
      font-size: 12px;
      color: var(--color-text-muted);
      line-height: 1.45;
      flex: 1 1 240px;
    }

    /* Séparateur sobre */
    .or-divider {
      display: flex;
      align-items: center;
      text-align: center;
      margin: 28px 0;
      color: var(--color-text-muted);
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .or-divider::before,
    .or-divider::after {
      content: '';
      flex: 1;
      border-bottom: 1px solid var(--color-border);
    }

    .or-divider span {
      padding: 0 14px;
    }

    /* ─── FORMULAIRE WEB COMPLET ─── */
    .form-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xs);
      padding: 20px 18px;
    }

    @media (min-width: 600px) {
      .form-card {
        padding: 28px 32px;
      }
    }

    .form-card-title {
      font-family: var(--font-serif);
      font-size: 20px;
      font-weight: 600;
      color: var(--color-heading);
      margin-bottom: 6px;
    }

    .form-card-sub {
      font-size: 13.5px;
      color: var(--color-text-secondary);
      margin-bottom: 24px;
    }

    .field {
      margin-bottom: 18px;
    }

    .field-label {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--color-text);
      margin-bottom: 7px;
    }

    .field-input, .field-textarea, .field-select {
      width: 100%;
      min-height: 44px;
      padding: 10px 13px;
      background: var(--color-surface-input);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xs);
      color: var(--color-text);
      font-family: inherit;
      font-size: 14px;
      transition: border-color 0.15s ease;
    }

    .field-input:focus, .field-textarea:focus, .field-select:focus {
      border-color: var(--color-accent);
      outline: 2px solid var(--color-accent-soft);
      outline-offset: 0;
    }

    .field-note {
      font-size: 11.5px;
      color: var(--color-text-muted);
      margin-top: 5px;
      line-height: 1.45;
    }

    /* Sélecteur de plateformes (Mobile-First) */
    .platform-chips {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
    }

    @media (min-width: 600px) {
      .platform-chips {
        grid-template-columns: repeat(3, 1fr);
      }
    }

    .platform-chip {
      min-height: 48px;
      background: var(--color-surface-input);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xs);
      padding: 11px 12px;
      text-align: left;
      cursor: pointer;
      user-select: none;
      transition: background-color 0.15s ease, border-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .platform-chip.selected {
      background: var(--color-accent-soft);
      border-color: var(--color-accent);
      color: var(--color-heading);
    }

    .platform-chip-icon {
      color: var(--color-text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .platform-chip.selected .platform-chip-icon {
      color: var(--color-accent);
    }

    .chip-content {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .platform-chip .chip-name {
      font-size: 12.5px;
      font-weight: 600;
    }

    .platform-chip .chip-desc {
      font-size: 10.5px;
      color: var(--color-text-muted);
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Grille catégories (Mobile-First) */
    .category-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
    }

    @media (min-width: 600px) {
      .category-grid {
        grid-template-columns: 1fr 1fr;
      }
    }

    .category-card {
      min-height: 46px;
      background: var(--color-surface-input);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xs);
      padding: 11px 12px;
      cursor: pointer;
      user-select: none;
      transition: background-color 0.15s ease, border-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .category-card.selected {
      background: var(--color-accent-soft);
      border-color: var(--color-accent);
      color: var(--color-heading);
    }

    .category-card .cat-radio {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 1.5px solid var(--color-border-strong);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .category-card.selected .cat-radio {
      border-color: var(--color-accent);
      background: var(--color-accent);
    }

    .category-card.selected .cat-radio::after {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #FFFFFF;
    }

    .cat-icon-wrap {
      color: var(--color-text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .category-card.selected .cat-icon-wrap {
      color: var(--color-accent);
    }

    .category-card-text {
      font-size: 12.5px;
      font-weight: 600;
    }

    .row-2 {
      display: grid;
      grid-template-columns: 1fr;
      gap: 14px;
    }

    @media (min-width: 600px) {
      .row-2 {
        grid-template-columns: 1fr 1fr;
      }
    }

    .btn-submit-report {
      width: 100%;
      min-height: 46px;
      padding: 12px 20px;
      background: var(--color-btn-primary);
      color: #FFFFFF;
      border: 1px solid var(--color-accent);
      border-radius: var(--radius-xs);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      transition: background-color 0.15s ease, border-color 0.15s ease;
      margin-top: 10px;
    }

    .btn-submit-report:hover {
      background: var(--color-btn-primary-hover);
      border-color: var(--color-accent);
    }

    .btn-submit-report:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .banner {
      display: none;
      padding: 12px 16px;
      border-radius: var(--radius-xs);
      font-size: 13px;
      margin-bottom: 20px;
      align-items: center;
      gap: 10px;
    }

    .banner.error {
      background: var(--color-error-bg);
      border: 1px solid var(--color-error);
      color: var(--color-error-text);
    }

    .banner.success {
      background: var(--color-success-bg);
      border: 1px solid var(--color-success);
      color: var(--color-success-text);
    }

    /* Écran de confirmation */
    .confirmation-view {
      display: none;
      text-align: center;
      padding: 32px 16px;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }

    .conf-icon {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-xs);
      background: var(--color-sage-soft);
      border: 1px solid var(--color-sage-border);
      color: var(--color-sage);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .conf-title {
      font-family: var(--font-serif);
      font-size: 22px;
      font-weight: 600;
      color: var(--color-heading);
    }

    .conf-desc {
      font-size: 13.5px;
      color: var(--color-text-secondary);
      max-width: 480px;
      line-height: 1.6;
    }

    .conf-actions {
      display: flex;
      flex-direction: column;
      width: 100%;
      gap: 10px;
      margin-top: 12px;
      justify-content: center;
    }

    @media (min-width: 480px) {
      .conf-actions {
        flex-direction: row;
        width: auto;
        flex-wrap: wrap;
        gap: 12px;
      }
    }

    .btn-conf-secondary {
      min-height: 44px;
      width: 100%;
      padding: 10px 18px;
      border-radius: var(--radius-xs);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid var(--color-border);
      color: var(--color-text);
      background: var(--color-surface-input);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    @media (min-width: 480px) {
      .btn-conf-secondary {
        width: auto;
      }
    }

    .btn-conf-secondary:hover {
      border-color: var(--color-border-strong);
      background: var(--color-surface-subtle);
    }

    .hp-trap {
      display: none !important;
    }
  </style>
</head>
<body>

  <!-- En-tête unifié Kanto MG -->
  ${renderPublicHeader({ activePath: '/feedback' })}

  <main id="main-content" tabindex="-1">
    <div class="intro-header">
      <span class="section-eyebrow">Assistance &amp; Qualité Kanto MG</span>
      <h1 class="page-title">Signaler une anomalie ou un retour</h1>
      <p class="page-subtitle">
        Votre contribution en tant que testeur est essentielle pour garantir une expérience noble, fluide et fidèle à la langue et à la culture malgaches.
      </p>
    </div>

    <!-- ─── RECOMMANDATION DEEPLINK APPLICATION MOBILE (SANS EMOJI, VECTORIEL) ─── -->
    <div class="app-rec-card">
      <div class="app-rec-badge">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span>Méthode recommandée</span>
      </div>
      <h2 class="app-rec-title">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
          <line x1="12" y1="18" x2="12.01" y2="18"></line>
        </svg>
        <span>Vous testez déjà l'application mobile Kanto MG ?</span>
      </h2>
      <p class="app-rec-desc">
        Nous vous conseillons d'ouvrir le module de retour directement dans l'application. Vos <strong>logs techniques récents</strong>, votre <strong>modèle exact d'appareil</strong> et votre <strong>numéro de build</strong> y seront automatiquement joints pour permettre une résolution rapide.
      </p>
      <div class="deeplink-btn-wrap">
        <a href="kantomg://feedback?type=bug" class="btn-deeplink" id="btn-open-app">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
            <line x1="12" y1="18" x2="12.01" y2="18"></line>
          </svg>
          <span>Ouvrir dans l'application Kanto MG</span>
        </a>
        <div class="deeplink-hint">
          Sur smartphone, cette commande bascule directement dans le formulaire intégré de l'application.
        </div>
      </div>
    </div>

    <div class="or-divider">
      <span>Ou utilisez le formulaire web de repli</span>
    </div>

    <!-- Alertes visuelles -->
    <div id="error-banner" class="banner error">
      <span id="error-text"></span>
    </div>
    <div id="success-banner" class="banner success">
      <span id="success-text"></span>
    </div>

    <!-- ─── FORMULAIRE WEB COMPLET ─── -->
    <div class="form-card" id="form-card">
      <div class="form-card-title">Formulaire de rapport technique</div>
      <div class="form-card-sub">
        Renseignez les détails de l'anomalie rencontrée. Vous recevrez un suivi à l'adresse e-mail indiquée.
      </div>

      <form id="bug-report-form">
        <!-- Protection honeypot -->
        <div class="hp-trap">
          <input type="text" id="hp-check" name="check_website" tabindex="-1" autocomplete="off">
        </div>

        <div class="field">
          <label class="field-label" for="report-email">
            <span>Votre adresse e-mail de testeur</span>
            <span style="color: var(--color-tanimbary);">Requis</span>
          </label>
          <input
            type="email"
            id="report-email"
            class="field-input"
            placeholder="votre.email@domaine.com"
            value="${initialEmail}"
            required
            autocomplete="email"
          >
          <p class="field-note">
            Adresse liée à votre compte Google Play ou Apple TestFlight. Donnée confidentielle chiffrée (AES-256-GCM).
          </p>
        </div>

        <!-- Plateforme avec SVG épurés -->
        <div class="field">
          <label class="field-label">
            <span>Plateforme concernée</span>
            <span style="color: var(--color-tanimbary);">Sélectionnez-en une</span>
          </label>
          <div class="platform-chips">
            <div class="platform-chip ${initialPlatform === 'ANDROID' ? 'selected' : ''}" data-platform="ANDROID" id="chip-android">
              <div class="platform-chip-icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="4" y="8" width="16" height="12" rx="2"></rect>
                  <circle cx="9" cy="13" r="1" fill="currentColor"></circle>
                  <circle cx="15" cy="13" r="1" fill="currentColor"></circle>
                  <line x1="8" y1="4" x2="10" y2="8"></line>
                  <line x1="16" y1="4" x2="14" y2="8"></line>
                </svg>
              </div>
              <div class="chip-content">
                <span class="chip-name">Android</span>
                <span class="chip-desc">Google Play Closed Testing</span>
              </div>
            </div>

            <div class="platform-chip ${initialPlatform === 'IOS' ? 'selected' : ''}" data-platform="IOS" id="chip-ios">
              <div class="platform-chip-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.99.6-2.63 1.35-.57.65-.98 1.72-.85 2.74 1.01.08 2.03-.51 2.55-1.24z"/>
                </svg>
              </div>
              <div class="chip-content">
                <span class="chip-name">iOS</span>
                <span class="chip-desc">Apple TestFlight</span>
              </div>
            </div>

            <div class="platform-chip ${initialPlatform === 'ALL' ? 'selected' : ''}" data-platform="ALL" id="chip-web">
              <div class="platform-chip-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="2" y1="12" x2="22" y2="12"></line>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
              </div>
              <div class="chip-content">
                <span class="chip-name">Web &amp; Général</span>
                <span class="chip-desc">Portail ou commun</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Nature du retour avec SVG vectoriels stricts -->
        <div class="field">
          <label class="field-label">
            <span>Nature du retour</span>
          </label>
          <div class="category-grid">
            <div class="category-card ${initialType === 'BUG' ? 'selected' : ''}" data-cat="BUG">
              <div class="cat-radio"></div>
              <div class="cat-icon-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="8" y="9" width="8" height="10" rx="4"></rect>
                  <path d="M6 13H2"></path>
                  <path d="M22 13h-4"></path>
                  <path d="M6 17H3"></path>
                  <path d="M21 17h-3"></path>
                  <path d="M6 9H3"></path>
                  <path d="M21 9h-3"></path>
                  <path d="M9 5l-2-2"></path>
                  <path d="M15 5l2-2"></path>
                </svg>
              </div>
              <div class="category-card-text">Bug bloquant ou crash</div>
            </div>

            <div class="category-card ${initialType === 'UI_UX' ? 'selected' : ''}" data-cat="UI_UX">
              <div class="cat-radio"></div>
              <div class="cat-icon-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="3" y1="9" x2="21" y2="9"></line>
                  <line x1="9" y1="21" x2="9" y2="9"></line>
                </svg>
              </div>
              <div class="category-card-text">Affichage ou ergonomie</div>
            </div>

            <div class="category-card ${initialType === 'PERFORMANCE' ? 'selected' : ''}" data-cat="PERFORMANCE">
              <div class="cat-radio"></div>
              <div class="cat-icon-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <div class="category-card-text">Lenteur ou fluidité</div>
            </div>

            <div class="category-card ${initialType === 'CONTENT' ? 'selected' : ''}" data-cat="CONTENT">
              <div class="cat-radio"></div>
              <div class="cat-icon-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                </svg>
              </div>
              <div class="category-card-text">Contenu culturel &amp; Traduction</div>
            </div>

            <div class="category-card ${initialType === 'SUGGESTION' ? 'selected' : ''}" data-cat="SUGGESTION">
              <div class="cat-radio"></div>
              <div class="cat-icon-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <div class="category-card-text">Suggestion d'amélioration</div>
            </div>

            <div class="category-card ${initialType === 'OTHER' ? 'selected' : ''}" data-cat="OTHER">
              <div class="cat-radio"></div>
              <div class="cat-icon-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div class="category-card-text">Autre retour technique</div>
            </div>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="report-title">
            <span>Objet ou titre résumé</span>
            <span style="color: var(--color-tanimbary);">Requis</span>
          </label>
          <input
            type="text"
            id="report-title"
            class="field-input"
            placeholder="Ex : L'écran se fige à la fin du quiz sur les proverbes"
            required
          >
        </div>

        <div class="row-2">
          <div class="field">
            <label class="field-label" for="report-app-version">
              <span>Version de l'application</span>
              <span style="color: var(--color-text-muted);">Optionnel</span>
            </label>
            <input
              type="text"
              id="report-app-version"
              class="field-input"
              placeholder="Ex : 0.0.20 (build 3)"
            >
          </div>
          <div class="field">
            <label class="field-label" for="report-device">
              <span>Modèle d'appareil &amp; OS</span>
              <span style="color: var(--color-text-muted);">Optionnel</span>
            </label>
            <input
              type="text"
              id="report-device"
              class="field-input"
              placeholder="Ex : Samsung Galaxy S22 (Android 14)"
            >
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="report-desc">
            <span>Description détaillée &amp; Étapes de reproduction</span>
            <span style="color: var(--color-tanimbary);">Requis (min. 10 caractères)</span>
          </label>
          <textarea
            id="report-desc"
            rows="5"
            class="field-textarea"
            placeholder="1. Dans quelle section de l'application étiez-vous ?&#10;2. Quelle action avez-vous effectuée ?&#10;3. Quel a été le résultat ou message affiché ?"
            required
          ></textarea>
        </div>

        <button type="submit" class="btn-submit-report" id="btn-submit">
          <span>Transmettre le rapport technique</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </form>

      <!-- Écran de confirmation après envoi -->
      <div class="confirmation-view" id="conf-view">
        <div class="conf-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <div class="conf-title">Merci pour votre signalement</div>
        <p class="conf-desc">
          Votre signalement a bien été transmis à l'équipe technique de Kanto MG sous la référence :
        </p>
        <span style="font-family: monospace; font-weight: 700; color: var(--color-sage); font-size: 15px;" id="conf-ref-id">
          #BUG-XXXX
        </span>
        <p class="conf-desc">
          Notre équipe examine chaque retour pour préparer les prochains correctifs. Un accusé de réception a été consigné pour votre compte de testeur.
        </p>
        <div class="conf-actions">
          <button type="button" class="btn-conf-secondary" id="btn-new-report">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Nouveau signalement</span>
          </button>
          <a href="/beta" class="btn-conf-secondary" style="background: var(--color-btn-primary); color: #FFF; border-color: var(--color-accent);">
            <span>Retour à l'Espace Bêta</span>
          </a>
        </div>
      </div>
    </div>
  </main>

  ${renderPublicReviewsSection({ compact: true, contextLabel: 'Retours & Communauté' })}

  <!-- Pied de page unifié Kanto MG -->
  ${renderPublicFooter({ legalBaseUrl, supportEmail, currentYear })}

  <script src="/bug-report.js"></script>
</body>
</html>`.trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Script externe client pour la page de signalement (/bug-report.js).
 */
export function renderBugReportScript(): string {
  return `
(function() {
  var selectedPlatform = 'ANDROID';
  var selectedCategory = 'BUG';

  // Sélecteur de plateformes
  var chips = document.querySelectorAll('.platform-chip');
  chips.forEach(function(chip) {
    chip.addEventListener('click', function() {
      chips.forEach(function(c) { c.classList.remove('selected'); });
      chip.classList.add('selected');
      selectedPlatform = chip.getAttribute('data-platform') || 'ANDROID';
    });
  });

  // Sélecteur de catégories
  var catCards = document.querySelectorAll('.category-card');
  catCards.forEach(function(card) {
    card.addEventListener('click', function() {
      catCards.forEach(function(c) { c.classList.remove('selected'); });
      card.classList.add('selected');
      selectedCategory = card.getAttribute('data-cat') || 'BUG';
    });
  });

  // Bannières
  var errBanner = document.getElementById('error-banner');
  var errText = document.getElementById('error-text');
  var succBanner = document.getElementById('success-banner');
  var succText = document.getElementById('success-text');

  function showError(msg) {
    if (errText) errText.innerText = msg;
    if (errBanner) {
      errBanner.style.display = 'flex';
      errBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (succBanner) succBanner.style.display = 'none';
  }

  function showSuccess(msg) {
    if (succText) succText.innerText = msg;
    if (succBanner) {
      succBanner.style.display = 'flex';
      succBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (errBanner) errBanner.style.display = 'none';
  }

  // Thème sombre/clair unifié + menu mobile
  var themeBtn = document.getElementById('theme-toggle');
  var iconSun = document.getElementById('theme-icon-sun');
  var iconMoon = document.getElementById('theme-icon-moon');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (iconSun && iconMoon) {
      iconSun.style.display = theme === 'dark' ? 'none' : 'block';
      iconMoon.style.display = theme === 'dark' ? 'block' : 'none';
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F5F4F0' : '#0D0D0B');
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function() {
      var current = document.documentElement.getAttribute('data-theme') || 'dark';
      var next = current === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('kanto_theme', next); } catch (e) {}
      applyTheme(next);
    });
  }

  var activeTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(activeTheme);

  var mobileBtn = document.getElementById('mobile-menu-toggle');
  var mobileDrawer = document.getElementById('mobile-nav-drawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', function() {
      var isOpen = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // Soumission du formulaire
  var form = document.getElementById('bug-report-form');
  var confView = document.getElementById('conf-view');
  var btnSubmit = document.getElementById('btn-submit');
  var confRefId = document.getElementById('conf-ref-id');
  var btnNewReport = document.getElementById('btn-new-report');

  if (form) {
    form.addEventListener('submit', async function(e) {
      e.preventDefault();

      // Honeypot
      var hp = document.getElementById('hp-check');
      if (hp && hp.value) {
        return;
      }

      var email = (document.getElementById('report-email').value || '').trim();
      var title = (document.getElementById('report-title').value || '').trim();
      var desc = (document.getElementById('report-desc').value || '').trim();
      var appVersion = (document.getElementById('report-app-version').value || '').trim();
      var deviceInfo = (document.getElementById('report-device').value || '').trim();

      if (!email || !desc) {
        showError('Veuillez renseigner votre adresse e-mail et une description.');
        return;
      }

      if (desc.length < 10) {
        showError('La description doit comporter au moins 10 caractères.');
        return;
      }

      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>Transmission en cours...</span>';
      }

      try {
        var res = await fetch('/api/beta-testers/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            email: email,
            category: selectedCategory,
            title: title || undefined,
            description: desc,
            platform: selectedPlatform,
            appVersion: appVersion || undefined,
            deviceInfo: deviceInfo || undefined
          })
        });

        var data = await res.json();

        if (res.ok && data.success) {
          if (form) form.style.display = 'none';
          if (confRefId && data.feedbackId) {
            confRefId.innerText = '#' + data.feedbackId.substring(0, 8).toUpperCase();
          }
          if (confView) confView.style.display = 'flex';
          showSuccess(data.message || 'Signalement transmis avec succès !');
        } else {
          showError(data.message || 'Erreur lors de la transmission du signalement.');
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = '<span>Réessayer la transmission</span>';
          }
        }
      } catch (err) {
        showError('Impossible de joindre le serveur. Vérifiez votre connexion Internet.');
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = '<span>Réessayer</span>';
        }
      }
    });
  }

  if (btnNewReport) {
    btnNewReport.addEventListener('click', function() {
      if (form) {
        form.reset();
        form.style.display = 'block';
      }
      if (confView) confView.style.display = 'none';
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>Transmettre le rapport technique</span>';
      }
      if (errBanner) errBanner.style.display = 'none';
      if (succBanner) succBanner.style.display = 'none';
    });
  }
})();

${PUBLIC_REVIEWS_SCRIPT}
  `.trim();
}
