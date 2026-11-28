/**
 * Kanto MG — Pages d'erreur HTTP éditoriales (404, 403, 401, 429, 500, 503)
 *
 * Utilisées automatiquement par HttpExceptionFilter lorsque la requête provient
 * d'un navigateur web (Accept: text/html) sur :
 * - app-kanto.gastsar.fr (portail public & culturel)
 * - auth-kanto.gastsar.fr (domaine d'authentification natif)
 * - api-kanto.gastsar.fr (navigation web hors endpoints /api/*)
 *
 * Bonnes pratiques appliquées :
 * - Aucun détail technique interne ou stack trace exposé (OWASP)
 * - Échappement HTML strict et suppression des query strings sensibles (?token=...)
 * - En-tête robots noindex/nofollow sur toute page d'erreur
 * - Réutilisation stricte des tokens et composants publics (PUBLIC_SHELL_CSS)
 */

import {
  DEFAULT_APP_BASE_URL,
  DEFAULT_AUTH_BASE_URL,
} from '../security/domain-routing.util.js';
import {
  KANTO_ZAFIMANIRY_DIVIDER,
  PUBLIC_HEADER_INTERACTION_SCRIPT,
  PUBLIC_SHELL_CSS,
  PUBLIC_THEME_INIT_SCRIPT,
  renderPublicFooter,
  renderPublicHeader,
} from './public-layout.js';

export type ErrorPageDomainContext = 'app' | 'auth' | 'api' | 'admin';

export interface PublicErrorPageParams {
  statusCode: number;
  path?: string;
  domainContext?: ErrorPageDomainContext;
  supportEmail?: string;
}

interface ErrorCopy {
  badge: string;
  title: string;
  subtitle: string;
  hint: string;
  tone: 'neutral' | 'warning' | 'danger';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sanitizeDisplayPath(rawPath?: string): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return '/';
  }
  // Retirer les query strings potentiellement sensibles (tokens, emails, signatures)
  const pathname = rawPath.split('?')[0].trim() || '/';
  return pathname.length > 120 ? `${pathname.slice(0, 117)}...` : pathname;
}

function resolveErrorCopy(
  statusCode: number,
  domainContext: ErrorPageDomainContext,
): ErrorCopy {
  const isAuth = domainContext === 'auth';

  if (statusCode === 404) {
    return {
      badge: 'Erreur 404 • Introuvable',
      title: isAuth
        ? 'Lien ou page d’authentification introuvable'
        : 'Page introuvable',
      subtitle: isAuth
        ? "L'adresse demandée sur l'espace d'authentification Kanto MG n'existe pas, n'est plus active ou le lien a expiré."
        : "La page que vous recherchez sur Kanto MG n'existe pas, a été déplacée ou son adresse est incomplète.",
      hint: isAuth
        ? "Ouvrez directement l'application mobile Kanto MG pour vous connecter ou demander un nouveau lien."
        : "Vérifiez l'adresse saisie ou poursuivez votre navigation depuis le portail principal.",
      tone: 'neutral',
    };
  }

  if (statusCode === 401 || statusCode === 403) {
    return {
      badge: `Erreur ${statusCode} • Accès restreint`,
      title: 'Accès non autorisé ou session expirée',
      subtitle: isAuth
        ? "Ce lien de sécurité ou cette session n'est plus valide pour accéder à cette ressource."
        : 'Vous ne disposez pas des autorisations nécessaires pour consulter cette page.',
      hint: isAuth
        ? "Revenez dans l'application Kanto MG pour initier une nouvelle session."
        : "Retournez à l'accueil ou consultez notre centre d'aide.",
      tone: 'warning',
    };
  }

  if (statusCode === 429) {
    return {
      badge: 'Erreur 429 • Trop de requêtes',
      title: 'Veuillez patienter quelques instants',
      subtitle:
        'Un nombre inhabituel de requêtes a été détecté depuis votre connexion. Par mesure de sécurité, accès temporairement limité.',
      hint: 'Réessayez dans une minute.',
      tone: 'warning',
    };
  }

  if (statusCode >= 500) {
    return {
      badge: `Erreur ${statusCode} • Indisponibilité`,
      title: 'Service momentanément indisponible',
      subtitle:
        'Une anomalie technique temporaire empêche le chargement de cette page. Nos équipes veillent au rétablissement du service.',
      hint: 'Vous pouvez rafraîchir la page dans quelques instants ou revenir à l’accueil.',
      tone: 'danger',
    };
  }

  return {
    badge: `Erreur ${statusCode}`,
    title: 'Impossible d’afficher cette page',
    subtitle:
      "La requête n'a pas pu aboutir dans les conditions attendues. Aucune donnée sensible n'a été modifiée.",
    hint: "Retournez à l'accueil pour reprendre votre navigation.",
    tone: 'neutral',
  };
}

export function renderPublicErrorPage(params: PublicErrorPageParams): string {
  const statusCode = params.statusCode || 404;
  const domainContext: ErrorPageDomainContext = params.domainContext || 'app';
  const supportEmail =
    params.supportEmail || process.env.SUPPORT_EMAIL || 'contact@kanto.mg';
  const safePath = escapeHtml(sanitizeDisplayPath(params.path));
  const copy = resolveErrorCopy(statusCode, domainContext);
  const currentYear = new Date().getFullYear();

  const appBaseUrl =
    process.env.NATIVE_APP_URL ||
    process.env.PUBLIC_WEB_URL ||
    process.env.APP_URL ||
    DEFAULT_APP_BASE_URL;
  const authBaseUrl =
    process.env.AUTH_URL ||
    process.env.PUBLIC_AUTH_URL ||
    DEFAULT_AUTH_BASE_URL;

  const isAuth = domainContext === 'auth';
  const isApi = domainContext === 'api';

  const headerHtml = isAuth
    ? `
      <header class="site-header">
        <div class="site-header-inner">
          <a href="${escapeHtml(appBaseUrl)}/" class="brand" aria-label="Kanto MG - Portail principal">
            <div class="brand-logo-wrap">
              <img
                src="/logo.png"
                alt="Logo officiel Kanto MG"
                class="brand-logo"
                width="36"
                height="36"
              />
            </div>
            <div class="brand-text-wrap">
              <span class="brand-name">kanto<span class="brand-domain">.mg</span></span>
              <span class="brand-tag">Authentification sécurisée</span>
            </div>
          </a>

          <div class="header-actions">
            <button type="button" class="theme-toggle-btn" id="theme-toggle" aria-label="Basculer le thème d'affichage">
              <svg id="theme-icon-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
              <svg id="theme-icon-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
            </button>
            <a href="${escapeHtml(appBaseUrl)}/" class="header-cta-btn">
              <span>Portail Kanto</span>
            </a>
          </div>
        </div>
      </header>
    `
    : renderPublicHeader({ activePath: '', isLanding: false });

  const footerHtml = isAuth
    ? `
      <footer class="site-footer">
        <div class="footer-container">
          <div class="footer-bottom-line" style="border-top: none; padding-top: 0;">
            <span>© ${currentYear} Kanto MG &bull; Espace d&apos;authentification (${escapeHtml(authBaseUrl.replace(/^https?:\/\//, ''))})</span>
            <span>
              <a href="${escapeHtml(appBaseUrl)}/pages/help" style="color:inherit;">Aide</a>
              &bull;
              <a href="${escapeHtml(appBaseUrl)}/pages/privacy" style="color:inherit;">Confidentialité</a>
              &bull;
              <a href="mailto:${escapeHtml(supportEmail)}" style="color:inherit;">${escapeHtml(supportEmail)}</a>
            </span>
          </div>
        </div>
      </footer>
    `
    : renderPublicFooter({
        legalBaseUrl: isApi ? appBaseUrl : '',
        supportEmail,
        currentYear,
        isLanding: false,
      });

  const primaryActionHtml = isAuth
    ? `<a href="kantomg://login" class="err-btn err-btn-primary">Ouvrir l&apos;application Kanto</a>`
    : isApi
      ? `<a href="/" class="err-btn err-btn-primary">Annuaire de l&apos;API</a>`
      : `<a href="/" class="err-btn err-btn-primary">Retour à l&apos;accueil</a>`;

  const secondaryLinksHtml = isAuth
    ? `
      <a href="${escapeHtml(appBaseUrl)}/" class="err-btn err-btn-secondary">Portail Kanto MG</a>
      <a href="${escapeHtml(appBaseUrl)}/pages/help" class="err-btn err-btn-secondary">Centre d&apos;aide</a>
    `
    : isApi
      ? `
        <a href="/api/partners/docs" class="err-btn err-btn-secondary">Documentation Partenaires</a>
        <a href="${escapeHtml(appBaseUrl)}/" class="err-btn err-btn-secondary">Site Kanto MG</a>
      `
      : `
        <button type="button" id="kanto-err-back-btn" class="err-btn err-btn-secondary">Page précédente</button>
        <a href="/pages/help" class="err-btn err-btn-secondary">Centre d&apos;aide</a>
      `;

  return `<!DOCTYPE html>
<html lang="fr" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#0D0D0B">
  <title>${statusCode} — ${escapeHtml(copy.title)} | Kanto MG</title>
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  ${PUBLIC_THEME_INIT_SCRIPT}
  <style>
    ${PUBLIC_SHELL_CSS}

    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--font-sans);
      background: var(--color-bg);
      color: var(--color-ink);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
    }

    .err-main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px 20px 64px;
    }

    .err-card {
      width: 100%;
      max-width: 540px;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: 32px 28px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    @media (min-width: 640px) {
      .err-card {
        padding: 40px 36px;
      }
    }

    .err-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .err-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      border-radius: var(--radius-xs);
      border: 1px solid var(--color-border);
      background: var(--color-bg-alt);
      color: var(--color-ink-muted);
    }

    .err-badge.tone-warning {
      background: var(--color-warning-bg);
      border-color: var(--color-ochre-border);
      color: var(--color-warning);
    }

    .err-badge.tone-danger {
      background: var(--color-error-bg);
      border-color: var(--color-terracotta-soft);
      color: var(--color-error-text);
    }

    .err-code-display {
      font-family: var(--font-serif);
      font-size: 2.75rem;
      font-weight: 600;
      line-height: 1;
      color: var(--color-accent);
      letter-spacing: -0.03em;
    }

    .err-title {
      font-family: var(--font-serif);
      font-size: 1.65rem;
      font-weight: 600;
      line-height: 1.25;
      color: var(--color-heading);
    }

    .err-subtitle {
      font-size: 0.95rem;
      color: var(--color-ink-muted);
    }

    .err-path-box {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      color: var(--color-ink-subtle);
      background: var(--color-bg-alt);
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-xs);
      padding: 8px 12px;
      overflow-wrap: anywhere;
    }

    .err-hint {
      font-size: 0.85rem;
      color: var(--color-ink-subtle);
    }

    .err-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 6px;
    }

    .err-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 10px 18px;
      border-radius: var(--radius-xs);
      font-family: inherit;
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    }

    .err-btn-primary {
      background: var(--color-btn-primary);
      border: 1px solid var(--color-btn-primary);
      color: #FAF9F6;
    }

    .err-btn-primary:hover {
      background: var(--color-btn-primary-hover);
      border-color: var(--color-btn-primary-hover);
    }

    .err-btn-secondary {
      background: var(--color-surface-elevated);
      border: 1px solid var(--color-border);
      color: var(--color-ink);
    }

    .err-btn-secondary:hover {
      background: var(--color-surface-hover);
      border-color: var(--color-border-strong);
    }
  </style>
</head>
<body>
  ${headerHtml}

  <main id="main-content" class="err-main" role="main">
    <section class="err-card" aria-labelledby="kanto-err-title">
      <div class="err-head">
        <span class="err-badge tone-${copy.tone}">${escapeHtml(copy.badge)}</span>
        <span class="err-code-display" aria-hidden="true">${statusCode}</span>
      </div>

      ${KANTO_ZAFIMANIRY_DIVIDER}

      <h1 id="kanto-err-title" class="err-title">${escapeHtml(copy.title)}</h1>
      <p class="err-subtitle">${escapeHtml(copy.subtitle)}</p>

      <div class="err-path-box" aria-label="Chemin demandé">
        ${safePath}
      </div>

      <p class="err-hint">${escapeHtml(copy.hint)}</p>

      <div class="err-actions">
        ${primaryActionHtml}
        ${secondaryLinksHtml}
      </div>
    </section>
  </main>

  ${footerHtml}

  ${PUBLIC_HEADER_INTERACTION_SCRIPT}
  <script>
    (function() {
      var backBtn = document.getElementById('kanto-err-back-btn');
      if (backBtn) {
        if (window.history && window.history.length > 1) {
          backBtn.addEventListener('click', function() {
            window.history.back();
          });
        } else {
          backBtn.style.display = 'none';
        }
      }
    })();
  </script>
</body>
</html>`;
}
