import type { OAuthScreenMode } from '../mobile-oauth.types.js';

export interface AuthPortalRenderParams {
  txToken: string;
  initialScreen: OAuthScreenMode;
  googleEnabled: boolean;
  appleEnabled: boolean;
  loginHint?: string;
  referralCode?: string;
  errorMessage?: string;
  appBaseUrl: string;
}

export interface MobileCallbackRenderParams {
  appDeepLinkUrl: string;
  errorMessage?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/**
 * Interface web minimaliste Kanto MG pour auth-kanto.gastsar.fr.
 * Palette officielle : Ivoire (#F5F4F0), Anthracite (#1A1A1A),
 * Vert Tanimbary (#4A6741) et Rouge profond (#A62C2B) pour les alertes.
 */
export function renderAuthPortalPage(params: AuthPortalRenderParams): string {
  const {
    txToken,
    initialScreen,
    googleEnabled,
    appleEnabled,
    loginHint = '',
    referralCode = '',
    errorMessage = '',
    appBaseUrl,
  } = params;

  const cleanAppBase = appBaseUrl.replace(/\/+$/, '');
  const termsUrl = `${cleanAppBase}/cgu`;
  const privacyUrl = `${cleanAppBase}/privacy`;

  const bootstrapConfig = safeJsonForScript({
    txToken,
    initialScreen,
  });

  const googleButtonHtml = googleEnabled
    ? `<a class="social-btn" id="googleBtn" href="/oauth/social/google?tx=${encodeURIComponent(txToken)}" role="button">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        <span>Continuer avec Google</span>
      </a>`
    : '';

  const appleButtonHtml = appleEnabled
    ? `<a class="social-btn" id="appleBtn" href="/oauth/social/apple?tx=${encodeURIComponent(txToken)}" role="button">
        <svg width="17" height="17" viewBox="0 0 170 170" aria-hidden="true">
          <path fill="currentColor" d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.74 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.69-7.85-11.97-14.42-6.53-9.9-11.39-20.93-14.59-33.09-3.2-12.16-4.8-23.78-4.8-34.86 0-14.18 3.58-26.06 10.74-35.64 7.16-9.57 16.29-14.47 27.38-14.7 4.8 0 10.2 1.25 16.21 3.75 6.01 2.5 9.77 3.75 11.28 3.75 1.15 0 5.16-1.34 12.04-4.01 6.88-2.67 12.63-3.8 17.26-3.41 12.87.69 22.84 5.39 29.91 14.1-11.45 6.94-17.06 16.36-16.84 28.27.23 9.4 3.86 17.29 10.9 23.68 7.03 6.39 15.42 10.02 25.17 10.9-2.45 7.16-5.35 14.32-8.71 21.48zM119.22 33.15c0-7.27 2.67-14.07 8.01-20.41 5.34-6.34 11.89-10.45 19.65-12.33.22 1.34.33 2.57.33 3.69 0 7.27-2.73 14.24-8.19 20.91-5.46 6.67-12.07 10.87-19.8 12.6-.11-1.34-.17-2.83-.17-4.46z"/>
        </svg>
        <span>Continuer avec Apple</span>
      </a>`
    : '';

  const hasSocialProviders = googleEnabled || appleEnabled;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Connexion — Kanto MG</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #F5F4F0;
      --surface: #FEFEFC;
      --surface-subtle: #EEEDE8;
      --text: #1A1A1A;
      --text-secondary: #5C605B;
      --text-muted: #848882;
      --border: #E2E0D8;
      --accent: #4A6741;
      --accent-hover: #3C5535;
      --accent-soft: rgba(74, 103, 65, 0.10);
      --danger: #A62C2B;
      --danger-bg: rgba(166, 44, 43, 0.08);
      --danger-border: rgba(166, 44, 43, 0.24);
      --success: #2E6B3E;
      --success-bg: rgba(46, 107, 62, 0.09);
      --success-border: rgba(46, 107, 62, 0.24);
      --radius: 10px;
      --radius-sm: 8px;
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0D0D0B;
        --surface: #141412;
        --surface-subtle: #1D1D1A;
        --text: #F0F0EC;
        --text-secondary: #A5A7A0;
        --text-muted: #767872;
        --border: #282824;
        --accent: #6B9E61;
        --accent-hover: #7BAE71;
        --accent-soft: rgba(107, 158, 97, 0.14);
        --danger: #E06B65;
        --danger-bg: rgba(224, 107, 101, 0.10);
        --danger-border: rgba(224, 107, 101, 0.28);
        --success: #6B9E61;
        --success-bg: rgba(107, 158, 97, 0.12);
        --success-border: rgba(107, 158, 97, 0.28);
      }
    }

    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px 16px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    .shell {
      width: 100%;
      max-width: 416px;
    }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 20px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .brand-logo {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      object-fit: cover;
    }

    .brand-name {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text);
    }

    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px 22px;
    }

    .heading {
      margin-bottom: 18px;
    }

    .heading h1 {
      font-size: 21px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text);
      margin-bottom: 4px;
    }

    .heading p {
      font-size: 13.5px;
      color: var(--text-secondary);
    }

    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding: 4px;
      border-radius: var(--radius);
      background: var(--surface-subtle);
      margin-bottom: 18px;
    }

    .tab-btn {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 600;
      padding: 9px 12px;
      border-radius: 7px;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    .tab-btn.active {
      background: var(--surface);
      color: var(--text);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
    }

    .banner {
      display: none;
      align-items: flex-start;
      gap: 10px;
      padding: 11px 13px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      line-height: 1.45;
      margin-bottom: 16px;
      border: 1px solid transparent;
    }

    .banner.visible {
      display: flex;
    }

    .banner.error {
      background: var(--danger-bg);
      border-color: var(--danger-border);
      color: var(--danger);
    }

    .banner.success {
      background: var(--success-bg);
      border-color: var(--success-border);
      color: var(--success);
    }

    .social-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 16px;
    }

    .social-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      min-height: 44px;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      text-decoration: none;
      font-size: 14px;
      font-weight: 600;
      transition: background-color 0.15s ease;
    }

    .social-btn:hover {
      background: var(--surface-subtle);
    }

    .divider {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 14px 0;
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 500;
    }

    .divider::before,
    .divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    .field {
      margin-bottom: 14px;
    }

    .field-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }

    label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
    }

    .link-btn {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--accent);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      padding: 2px 0;
    }

    .link-btn:hover {
      text-decoration: underline;
    }

    .input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    input[type="text"],
    input[type="email"],
    input[type="password"] {
      width: 100%;
      min-height: 44px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface-subtle);
      color: var(--text);
      font-family: inherit;
      font-size: 15px;
      outline: none;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    input:focus {
      border-color: var(--accent);
      background: var(--surface);
    }

    .pw-input {
      padding-right: 46px !important;
    }

    .pw-toggle {
      position: absolute;
      right: 6px;
      min-width: 36px;
      min-height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 0;
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
    }

    .hint {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 5px;
    }

    .checkbox-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin: 14px 0 16px;
      font-size: 12.5px;
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .checkbox-row input[type="checkbox"] {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      accent-color: var(--accent);
      flex-shrink: 0;
    }

    .checkbox-row a {
      color: var(--accent);
      font-weight: 600;
      text-decoration: none;
    }

    .checkbox-row a:hover {
      text-decoration: underline;
    }

    .submit-btn {
      width: 100%;
      min-height: 46px;
      padding: 11px 16px;
      border: 0;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: #F5F4F0;
      font-family: inherit;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background-color 0.15s ease, opacity 0.15s ease;
    }

    .submit-btn:hover:not(:disabled) {
      background: var(--accent-hover);
    }

    .submit-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #FFFFFF;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      display: none;
    }

    .submit-btn.loading .spinner {
      display: inline-block;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .secondary-actions {
      margin-top: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .hidden {
      display: none !important;
    }
  </style>
</head>
<body>
  <main class="shell">
    <div class="topbar">
      <div class="brand">
        <img src="/logo.png" alt="Kanto MG" class="brand-logo" onerror="this.style.display='none'">
        <span class="brand-name">Kanto MG</span>
      </div>
    </div>

    <section class="panel" aria-live="polite">
      <div class="heading">
        <h1 id="pageTitle">Connexion sécurisée</h1>
        <p id="pageSubtitle">Accédez à votre espace Kanto MG.</p>
      </div>

      <div class="tabs" id="modeTabs" role="tablist">
        <button type="button" class="tab-btn active" id="tabLogin" role="tab" aria-selected="true">Se connecter</button>
        <button type="button" class="tab-btn" id="tabRegister" role="tab" aria-selected="false">Créer un compte</button>
      </div>

      <div id="alertBanner" class="banner ${errorMessage ? 'error visible' : ''}" role="alert">
        <span id="alertText">${escapeHtml(errorMessage)}</span>
      </div>

      <div id="redirectFallback" class="hidden" style="margin-bottom: 16px; text-align: center;">
        <p style="font-size: 13.5px; color: var(--text-secondary); margin-bottom: 10px;">
          Authentification validée. Si l'application ne s'ouvre pas automatiquement :
        </p>
        <a id="openAppFallbackBtn" href="#" class="submit-btn" style="text-decoration: none;">
          Ouvrir Kanto MG
        </a>
      </div>

      ${
        hasSocialProviders
          ? `<div id="socialSection">
              <div class="social-stack">
                ${googleButtonHtml}
                ${appleButtonHtml}
              </div>
              <div class="divider">ou par e-mail</div>
            </div>`
          : ''
      }

      <!-- FORMULAIRE CONNEXION -->
      <form id="loginForm" novalidate>
        <div class="field">
          <div class="field-header">
            <label for="loginEmail">Adresse e-mail</label>
          </div>
          <input id="loginEmail" name="email" type="email" autocomplete="email" inputmode="email" required value="${escapeHtml(loginHint)}" placeholder="nom@exemple.com">
        </div>

        <div class="field">
          <div class="field-header">
            <label for="loginPassword">Mot de passe</label>
            <button type="button" class="link-btn" id="goForgotBtn">Mot de passe oublié ?</button>
          </div>
          <div class="input-wrap">
            <input id="loginPassword" name="password" type="password" class="pw-input" autocomplete="current-password" required placeholder="••••••••">
            <button type="button" class="pw-toggle" data-target="loginPassword" aria-label="Afficher le mot de passe">Voir</button>
          </div>
        </div>

        <button type="submit" class="submit-btn" id="loginSubmitBtn">
          <span class="spinner" aria-hidden="true"></span>
          <span>Se connecter</span>
        </button>

        <div class="secondary-actions hidden" id="resendRow">
          <button type="button" class="link-btn" id="resendVerifyBtn">Renvoyer l'e-mail de confirmation</button>
        </div>
      </form>

      <!-- FORMULAIRE INSCRIPTION -->
      <form id="registerForm" class="hidden" novalidate>
        <div class="field">
          <div class="field-header">
            <label for="regName">Nom complet</label>
          </div>
          <input id="regName" name="name" type="text" autocomplete="name" required placeholder="Ex : Soa Rakoto">
        </div>

        <div class="field">
          <div class="field-header">
            <label for="regEmail">Adresse e-mail</label>
          </div>
          <input id="regEmail" name="email" type="email" autocomplete="email" inputmode="email" required value="${escapeHtml(loginHint)}" placeholder="nom@exemple.com">
        </div>

        <div class="field">
          <div class="field-header">
            <label for="regPassword">Mot de passe</label>
          </div>
          <div class="input-wrap">
            <input id="regPassword" name="password" type="password" class="pw-input" autocomplete="new-password" minlength="8" required placeholder="Minimum 8 caractères">
            <button type="button" class="pw-toggle" data-target="regPassword" aria-label="Afficher le mot de passe">Voir</button>
          </div>
          <p class="hint">Au moins 8 caractères pour sécuriser votre compte.</p>
        </div>

        <div class="field">
          <div class="field-header">
            <label for="regReferral">Code de parrainage (optionnel)</label>
          </div>
          <input id="regReferral" name="referralCode" type="text" autocapitalize="characters" value="${escapeHtml(referralCode)}" placeholder="Ex : KANTO2026">
        </div>

        <label class="checkbox-row">
          <input type="checkbox" id="regTerms" name="acceptedTerms">
          <span>
            J'accepte les <a href="${escapeHtml(termsUrl)}" target="_blank" rel="noopener noreferrer">Conditions d'utilisation</a>
            et la <a href="${escapeHtml(privacyUrl)}" target="_blank" rel="noopener noreferrer">Politique de confidentialité</a> de Kanto MG.
          </span>
        </label>

        <button type="submit" class="submit-btn" id="registerSubmitBtn">
          <span class="spinner" aria-hidden="true"></span>
          <span>Créer mon compte</span>
        </button>
      </form>

      <!-- FORMULAIRE MOT DE PASSE OUBLIÉ -->
      <form id="forgotForm" class="hidden" novalidate>
        <div class="field">
          <div class="field-header">
            <label for="forgotEmail">Adresse e-mail du compte</label>
          </div>
          <input id="forgotEmail" name="email" type="email" autocomplete="email" inputmode="email" required value="${escapeHtml(loginHint)}" placeholder="nom@exemple.com">
        </div>

        <button type="submit" class="submit-btn" id="forgotSubmitBtn">
          <span class="spinner" aria-hidden="true"></span>
          <span>Envoyer le lien de réinitialisation</span>
        </button>

        <div class="secondary-actions">
          <button type="button" class="link-btn" id="backToLoginBtn">Revenir à la connexion</button>
        </div>
      </form>
    </section>
  </main>

  <script>
    (function () {
      const cfg = ${bootstrapConfig};
      let currentScreen = cfg.initialScreen || 'login';

      const pageTitle = document.getElementById('pageTitle');
      const pageSubtitle = document.getElementById('pageSubtitle');
      const modeTabs = document.getElementById('modeTabs');
      const tabLogin = document.getElementById('tabLogin');
      const tabRegister = document.getElementById('tabRegister');
      const socialSection = document.getElementById('socialSection');

      const loginForm = document.getElementById('loginForm');
      const registerForm = document.getElementById('registerForm');
      const forgotForm = document.getElementById('forgotForm');

      const alertBanner = document.getElementById('alertBanner');
      const alertText = document.getElementById('alertText');
      const resendRow = document.getElementById('resendRow');
      const redirectFallback = document.getElementById('redirectFallback');
      const openAppFallbackBtn = document.getElementById('openAppFallbackBtn');

      function redirectToMobileApp(redirectUrl) {
        if (openAppFallbackBtn && typeof redirectUrl === 'string') {
          openAppFallbackBtn.href = redirectUrl;
        }
        window.location.replace(redirectUrl);
        setTimeout(function () {
          if (!document.hidden && redirectFallback) {
            redirectFallback.classList.remove('hidden');
          }
        }, 650);
      }

      function showBanner(type, message) {
        alertBanner.className = 'banner visible ' + type;
        alertText.textContent = message;
      }

      function clearBanner() {
        alertBanner.className = 'banner';
        alertText.textContent = '';
      }

      function setLoading(button, isLoading) {
        if (!button) return;
        button.disabled = isLoading;
        if (isLoading) {
          button.classList.add('loading');
        } else {
          button.classList.remove('loading');
        }
      }

      function switchScreen(screen, keepBanner) {
        currentScreen = screen;
        if (!keepBanner) clearBanner();
        if (resendRow) resendRow.classList.add('hidden');

        loginForm.classList.toggle('hidden', screen !== 'login');
        registerForm.classList.toggle('hidden', screen !== 'register');
        forgotForm.classList.toggle('hidden', screen !== 'forgot-password');

        if (modeTabs) {
          modeTabs.classList.toggle('hidden', screen === 'forgot-password');
        }
        if (socialSection) {
          socialSection.classList.toggle('hidden', screen === 'forgot-password');
        }

        tabLogin.classList.toggle('active', screen === 'login');
        tabLogin.setAttribute('aria-selected', screen === 'login' ? 'true' : 'false');
        tabRegister.classList.toggle('active', screen === 'register');
        tabRegister.setAttribute('aria-selected', screen === 'register' ? 'true' : 'false');

        if (screen === 'login') {
          pageTitle.textContent = 'Connexion sécurisée';
          pageSubtitle.textContent = 'Accédez à votre espace Kanto MG.';
        } else if (screen === 'register') {
          pageTitle.textContent = 'Créer un compte';
          pageSubtitle.textContent = 'Rejoignez Kanto MG en quelques instants.';
        } else {
          pageTitle.textContent = 'Mot de passe oublié';
          pageSubtitle.textContent = 'Recevez un lien sécurisé par e-mail.';
        }
      }

      tabLogin.addEventListener('click', function () { switchScreen('login'); });
      tabRegister.addEventListener('click', function () { switchScreen('register'); });
      document.getElementById('goForgotBtn').addEventListener('click', function () {
        const emailVal = document.getElementById('loginEmail').value;
        if (emailVal) document.getElementById('forgotEmail').value = emailVal;
        switchScreen('forgot-password');
      });
      document.getElementById('backToLoginBtn').addEventListener('click', function () {
        switchScreen('login');
      });

      document.querySelectorAll('.pw-toggle').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const input = document.getElementById(btn.getAttribute('data-target'));
          if (!input) return;
          const isPw = input.type === 'password';
          input.type = isPw ? 'text' : 'password';
          btn.textContent = isPw ? 'Masquer' : 'Voir';
        });
      });

      async function postJson(url, body) {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(body),
        });
        let data = {};
        try {
          data = await res.json();
        } catch (e) {}
        if (!res.ok) {
          const err = new Error(data.message || data.error_description || 'Une erreur est survenue.');
          err.code = data.code || '';
          err.status = res.status;
          err.retryAfterSeconds = Number(data.retryAfterSeconds || 0);
          throw err;
        }
        return data;
      }

      const cooldownTimers = {};
      function getCooldownStorageKey(action, email) {
        return 'kanto_oauth_cd:' + action + ':' + String(email || '').trim().toLowerCase();
      }
      function formatRemainingWait(seconds) {
        if (seconds >= 120) {
          return Math.ceil(seconds / 60) + ' min';
        }
        return seconds + 's';
      }
      function setCooldownLabel(button, labelText) {
        if (!button) return;
        const span = button.querySelector('span:last-child');
        if (span) {
          span.textContent = labelText;
        } else {
          button.textContent = labelText;
        }
      }
      function applyEmailCooldown(action, email, button, defaultLabel, seconds) {
        if (!button) return;
        const key = getCooldownStorageKey(action, email);
        if (cooldownTimers[action]) {
          clearInterval(cooldownTimers[action]);
          delete cooldownTimers[action];
        }
        if (seconds && seconds > 0) {
          const until = Date.now() + seconds * 1000;
          try { sessionStorage.setItem(key, String(until)); } catch (e) {}
        }
        function tick() {
          let untilTs = 0;
          try { untilTs = Number(sessionStorage.getItem(key) || '0'); } catch (e) {}
          const remaining = Math.ceil((untilTs - Date.now()) / 1000);
          if (remaining <= 0) {
            try { sessionStorage.removeItem(key); } catch (e) {}
            button.disabled = false;
            setCooldownLabel(button, defaultLabel);
            if (cooldownTimers[action]) {
              clearInterval(cooldownTimers[action]);
              delete cooldownTimers[action];
            }
            return false;
          }
          button.disabled = true;
          setCooldownLabel(button, 'Réessayer dans ' + formatRemainingWait(remaining));
          return true;
        }
        if (tick()) {
          cooldownTimers[action] = setInterval(tick, 1000);
        }
      }
      function restoreCooldownIfActive(action, email, button, defaultLabel) {
        applyEmailCooldown(action, email, button, defaultLabel, 0);
      }

      let isLoginSubmitting = false;
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (isLoginSubmitting) return;
        clearBanner();
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        if (!email || !password) {
          showBanner('error', 'Veuillez renseigner votre adresse e-mail et votre mot de passe.');
          return;
        }
        const btn = document.getElementById('loginSubmitBtn');
        isLoginSubmitting = true;
        setLoading(btn, true);
        try {
          const data = await postJson('/oauth/login', {
            txToken: cfg.txToken,
            email: email,
            password: password,
          });
          if (data.redirectUrl) {
            redirectToMobileApp(data.redirectUrl);
            return;
          }
          showBanner('error', 'Réponse inattendue du serveur.');
        } catch (err) {
          showBanner('error', err.message || 'Impossible de vous connecter.');
          if (err.code === 'EMAIL_NOT_VERIFIED' && resendRow) {
            resendRow.classList.remove('hidden');
          }
        } finally {
          isLoginSubmitting = false;
          setLoading(btn, false);
        }
      });

      let isResendSubmitting = false;
      const resendBtn = document.getElementById('resendVerifyBtn');
      const resendDefaultLabel = "Renvoyer l'e-mail de confirmation";
      resendBtn.addEventListener('click', async function () {
        if (isResendSubmitting || resendBtn.disabled) return;
        const email = document.getElementById('loginEmail').value.trim();
        if (!email) {
          showBanner('error', 'Saisissez votre adresse e-mail ci-dessus.');
          return;
        }
        isResendSubmitting = true;
        resendBtn.disabled = true;
        try {
          const data = await postJson('/oauth/resend-verification', {
            txToken: cfg.txToken,
            email: email,
          });
          showBanner('success', data.message || 'Un nouvel e-mail de confirmation a été envoyé.');
          applyEmailCooldown('resend', email, resendBtn, resendDefaultLabel, Number(data.cooldownSeconds || 60));
        } catch (err) {
          showBanner('error', err.message || "Impossible d'envoyer l'e-mail.");
          if (err.status === 429) {
            applyEmailCooldown('resend', email, resendBtn, resendDefaultLabel, Number(err.retryAfterSeconds || 60));
          } else {
            resendBtn.disabled = false;
          }
        } finally {
          isResendSubmitting = false;
        }
      });

      let isRegisterSubmitting = false;
      registerForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (isRegisterSubmitting) return;
        clearBanner();
        const name = document.getElementById('regName').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const referralCode = document.getElementById('regReferral').value.trim();
        const acceptedTerms = document.getElementById('regTerms').checked;

        if (name.length < 2) {
          showBanner('error', 'Veuillez indiquer votre nom complet.');
          return;
        }
        if (!email || !email.includes('@')) {
          showBanner('error', 'Veuillez saisir une adresse e-mail valide.');
          return;
        }
        if (password.length < 8) {
          showBanner('error', 'Le mot de passe doit contenir au moins 8 caractères.');
          return;
        }
        if (!acceptedTerms) {
          showBanner('error', "Veuillez accepter les conditions d'utilisation pour continuer.");
          return;
        }

        const btn = document.getElementById('registerSubmitBtn');
        isRegisterSubmitting = true;
        setLoading(btn, true);
        try {
          const data = await postJson('/oauth/register', {
            txToken: cfg.txToken,
            name: name,
            email: email,
            password: password,
            referralCode: referralCode || undefined,
            acceptedTerms: true,
          });
          if (data.redirectUrl) {
            redirectToMobileApp(data.redirectUrl);
            return;
          }
          showBanner('error', 'Réponse inattendue du serveur.');
        } catch (err) {
          showBanner('error', err.message || "Échec de la création du compte.");
        } finally {
          isRegisterSubmitting = false;
          setLoading(btn, false);
        }
      });

      let isForgotSubmitting = false;
      const forgotBtn = document.getElementById('forgotSubmitBtn');
      const forgotEmailInput = document.getElementById('forgotEmail');
      const forgotDefaultLabel = 'Envoyer le lien de réinitialisation';
      forgotEmailInput.addEventListener('input', function () {
        restoreCooldownIfActive('forgot', forgotEmailInput.value, forgotBtn, forgotDefaultLabel);
      });
      document.getElementById('goForgotBtn').addEventListener('click', function () {
        setTimeout(function () {
          restoreCooldownIfActive('forgot', forgotEmailInput.value, forgotBtn, forgotDefaultLabel);
        }, 0);
      });
      restoreCooldownIfActive('forgot', forgotEmailInput.value, forgotBtn, forgotDefaultLabel);

      forgotForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (isForgotSubmitting || forgotBtn.disabled) return;
        clearBanner();
        const email = forgotEmailInput.value.trim();
        if (!email || !email.includes('@')) {
          showBanner('error', 'Veuillez saisir une adresse e-mail valide.');
          return;
        }
        isForgotSubmitting = true;
        setLoading(forgotBtn, true);
        try {
          const data = await postJson('/oauth/forgot-password', {
            txToken: cfg.txToken,
            email: email,
          });
          showBanner('success', data.message || 'Instructions envoyées par e-mail.');
          applyEmailCooldown('forgot', email, forgotBtn, forgotDefaultLabel, Number(data.cooldownSeconds || 60));
        } catch (err) {
          showBanner('error', err.message || "Erreur lors de l'envoi.");
          if (err.status === 429) {
            applyEmailCooldown('forgot', email, forgotBtn, forgotDefaultLabel, Number(err.retryAfterSeconds || 60));
          }
        } finally {
          isForgotSubmitting = false;
          forgotBtn.classList.remove('loading');
          if (!Number(sessionStorage.getItem(getCooldownStorageKey('forgot', email)) || '0')) {
            forgotBtn.disabled = false;
          }
        }
      });

      switchScreen(currentScreen, Boolean(${JSON.stringify(Boolean(errorMessage))}));
    })();
  </script>
</body>
</html>`;
}

/**
 * Page de secours si le callback OAuth est atteint en navigateur web sans interception OS.
 */
export function renderMobileCallbackFallbackPage(
  params: MobileCallbackRenderParams,
): string {
  const { appDeepLinkUrl, errorMessage } = params;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Retour vers Kanto MG</title>
  <style>
    :root {
      --bg: #F5F4F0;
      --surface: #FEFEFC;
      --text: #1A1A1A;
      --text-secondary: #5C605B;
      --border: #E2E0D8;
      --accent: #4A6741;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0D0D0B;
        --surface: #141412;
        --text: #F0F0EC;
        --text-secondary: #A5A7A0;
        --border: #282824;
        --accent: #6B9E61;
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100dvh;
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      width: 100%;
      max-width: 390px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 28px 22px;
      text-align: center;
    }
    h1 { font-size: 19px; margin: 0 0 8px; }
    p { font-size: 14px; color: var(--text-secondary); margin: 0 0 20px; line-height: 1.5; }
    .btn {
      display: inline-block;
      width: 100%;
      box-sizing: border-box;
      padding: 12px 16px;
      border-radius: 8px;
      background: var(--accent);
      color: #F5F4F0;
      font-weight: 600;
      font-size: 14.5px;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>${errorMessage ? 'Authentification interrompue' : 'Authentification réussie'}</h1>
    <p>${escapeHtml(
      errorMessage ||
        "Vous allez être redirigé automatiquement vers l'application Kanto MG.",
    )}</p>
    <a class="btn" id="openAppBtn" href="${escapeHtml(appDeepLinkUrl)}">Ouvrir Kanto MG</a>
  </div>
  <script>
    (function () {
      var target = ${safeJsonForScript(appDeepLinkUrl)};
      setTimeout(function () {
        window.location.href = target;
      }, 150);
    })();
  </script>
</body>
</html>`;
}
