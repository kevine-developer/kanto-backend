import {
  KANTO_COLORS,
  FONT_STACK,
  escapeHtml,
  removeNativeEmojis,
} from './common.js';

export interface EmailLayoutOptions {
  /** Titre de la page e-mail (balise <title>) */
  title: string;
  /** Texte d'aperçu pré-header invisible */
  preheader?: string;
  /** Libellé discret de contexte dans l'en-tête (ex: 'Sécurité', 'Application Kanto MG') */
  headerBadge?: {
    label: string;
    variant?: 'tanimbary' | 'ambre' | 'terracotta' | 'dark' | 'neutral';
  };
  /** Contenu HTML du corps de l'email */
  contentHtml: string;
  /** Afficher les liens du centre d'aide dans le pied de page */
  showFooterLinks?: boolean;
}

/**
 * Gabarit global minimaliste pour les e-mails transactionnels Kanto MG.
 * Reprend l'identité exacte de l'application mobile actuelle :
 * - Lockup éditorial « Kanto. / MADAGASCAR » avec monogramme carré vert forêt (#143A22)
 * - Typographie Plus Jakarta Sans (Google Fonts + fallbacks système fiables)
 * - Fond externe doux (#F5F4F0), carte blanche épurée (#FFFFFF), bordure fine (#D4D4D0), rayon 12px
 * - Prise en charge native du mode sombre (@media prefers-color-scheme: dark)
 */
export function renderEmailLayout(options: EmailLayoutOptions): string {
  const currentYear = new Date().getFullYear();
  const cleanTitle = escapeHtml(removeNativeEmojis(options.title));
  const cleanContentHtml = removeNativeEmojis(options.contentHtml);
  const preheaderText = escapeHtml(
    removeNativeEmojis(options.preheader || options.title),
  );

  const badgeLabel = options.headerBadge
    ? escapeHtml(removeNativeEmojis(options.headerBadge.label))
    : '';
  const badgeVariant = options.headerBadge?.variant ?? 'neutral';

  let badgeColor: string = KANTO_COLORS.textMuted;
  let badgeClass = 'k-header-meta';
  if (badgeVariant === 'terracotta') {
    badgeColor = KANTO_COLORS.terracottaText;
    badgeClass = 'k-header-meta-danger';
  } else if (badgeVariant === 'tanimbary') {
    badgeColor = KANTO_COLORS.tanimbaryText;
    badgeClass = 'k-header-meta-accent';
  } else if (badgeVariant === 'ambre') {
    badgeColor = KANTO_COLORS.ambreText;
    badgeClass = 'k-header-meta-ambre';
  }

  const contextLabelHtml = badgeLabel
    ? `<span class="${badgeClass}" style="font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; letter-spacing: 0.25px; color: ${badgeColor}; line-height: 16px;">${badgeLabel}</span>`
    : '';

  const footerLinksHtml =
    options.showFooterLinks !== false
      ? `<p class="k-text-muted" style="font-family: ${FONT_STACK}; font-size: 11.5px; color: ${KANTO_COLORS.textFootnote}; margin: 8px 0 0 0; line-height: 18px;">
           <a class="k-footer-link" href="https://app-kanto.gastsar.fr" target="_blank" rel="noopener noreferrer" style="color: ${KANTO_COLORS.textMuted}; text-decoration: none;">app-kanto.gastsar.fr</a>
           <span style="margin: 0 6px;">·</span>
           <a class="k-footer-link" href="https://app-kanto.gastsar.fr/pages/help" target="_blank" rel="noopener noreferrer" style="color: ${KANTO_COLORS.textMuted}; text-decoration: none;">Aide</a>
           <span style="margin: 0 6px;">·</span>
           <a class="k-footer-link" href="https://app-kanto.gastsar.fr/pages/privacy" target="_blank" rel="noopener noreferrer" style="color: ${KANTO_COLORS.textMuted}; text-decoration: none;">Confidentialité</a>
         </p>`
      : '';

  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${cleanTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      color-scheme: light dark;
      supported-color-schemes: light dark;
    }
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; background-color: ${KANTO_COLORS.bodyBg}; font-family: ${FONT_STACK}; color: ${KANTO_COLORS.textPrimary}; }
    h1 { letter-spacing: -0.35px; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.92em; background-color: ${KANTO_COLORS.cardSubtleBg}; padding: 1px 5px; border-radius: 4px; color: ${KANTO_COLORS.textPrimary}; }
    @media screen and (max-width: 600px) {
      .email-outer-cell { padding: 20px 12px !important; }
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 10px !important; }
      .email-header-cell { padding: 18px 20px 15px 20px !important; }
      .email-content-cell { padding: 24px 20px !important; }
      .email-footer-cell { padding: 16px 20px 22px 20px !important; }
      .k-btn { width: 100% !important; box-sizing: border-box !important; }
    }
    @media (prefers-color-scheme: dark) {
      body, .k-body-bg { background-color: ${KANTO_COLORS.darkBodyBg} !important; color: ${KANTO_COLORS.darkTextPrimary} !important; }
      .email-container, .k-card { background-color: ${KANTO_COLORS.darkCardBg} !important; border-color: ${KANTO_COLORS.darkCardBorder} !important; }
      .k-header-cell { background-color: ${KANTO_COLORS.darkCardBg} !important; border-bottom-color: ${KANTO_COLORS.darkDivider} !important; }
      .k-footer-cell { background-color: ${KANTO_COLORS.darkCardBg} !important; border-top-color: ${KANTO_COLORS.darkDivider} !important; }
      .k-surface-subtle, .k-notice-info { background-color: ${KANTO_COLORS.darkCardSubtleBg} !important; border-color: ${KANTO_COLORS.darkCardBorder} !important; }
      .k-notice-security { background-color: ${KANTO_COLORS.darkDangerBg} !important; border-color: ${KANTO_COLORS.darkDangerBorder} !important; }
      .k-notice-success { background-color: ${KANTO_COLORS.darkSuccessBg} !important; border-color: ${KANTO_COLORS.darkSuccessBorder} !important; }
      .k-notice-warning { background-color: ${KANTO_COLORS.darkWarningBg} !important; border-color: ${KANTO_COLORS.darkWarningBorder} !important; }
      .k-notice-title-security, .k-header-meta-danger { color: ${KANTO_COLORS.darkDangerText} !important; }
      .k-notice-title-success, .k-header-meta-accent, .k-status-active { color: ${KANTO_COLORS.darkTint} !important; }
      .k-notice-title-warning, .k-header-meta-ambre, .k-accent-text, .k-brand-dot { color: ${KANTO_COLORS.darkSecondary} !important; }
      .k-text-primary, .k-brand-name, h1, h2, strong { color: ${KANTO_COLORS.darkTextPrimary} !important; }
      .k-text-secondary { color: ${KANTO_COLORS.darkTextSecondary} !important; }
      .k-text-muted, .k-header-meta, .k-footer-link { color: ${KANTO_COLORS.darkTextMuted} !important; }
      .k-divider-top { border-top-color: ${KANTO_COLORS.darkDivider} !important; }
      .k-divider-bottom { border-bottom-color: ${KANTO_COLORS.darkDivider} !important; }
      .k-divider-y { border-top-color: ${KANTO_COLORS.darkDivider} !important; border-bottom-color: ${KANTO_COLORS.darkDivider} !important; }
      .k-link { color: ${KANTO_COLORS.darkTint} !important; }
      .k-btn-outline { background-color: transparent !important; border-color: ${KANTO_COLORS.darkCardBorder} !important; color: ${KANTO_COLORS.darkTextPrimary} !important; }
      .k-btn-dark { background-color: ${KANTO_COLORS.darkTextPrimary} !important; border-color: ${KANTO_COLORS.darkTextPrimary} !important; color: ${KANTO_COLORS.darkBodyBg} !important; }
      code { background-color: ${KANTO_COLORS.darkCardSubtleBg} !important; color: ${KANTO_COLORS.darkTextPrimary} !important; }
    }
  </style>
</head>
<body class="k-body-bg" style="margin: 0; padding: 0; background-color: ${KANTO_COLORS.bodyBg}; color: ${KANTO_COLORS.textPrimary}; font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased;">
  <div style="display: none; font-size: 1px; color: ${KANTO_COLORS.bodyBg}; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
    ${preheaderText} &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>

  <table class="k-body-bg" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: ${KANTO_COLORS.bodyBg};">
    <tr>
      <td class="email-outer-cell" align="center" style="padding: 36px 16px;">
        <table class="email-container k-card" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 560px; background-color: ${KANTO_COLORS.cardBg}; border: 1px solid ${KANTO_COLORS.cardBorder}; border-radius: 12px; overflow: hidden; border-collapse: separate;">
          <!-- Filet d'accentuation supérieur très fin (identité Kanto Vert Tanimbary) -->
          <tr>
            <td style="height: 3px; line-height: 3px; font-size: 0; background-color: ${KANTO_COLORS.brandForest};">&nbsp;</td>
          </tr>

          <!-- En-tête de marque : Monogramme K + Lockup Kanto. / MADAGASCAR -->
          <tr>
            <td class="email-header-cell k-header-cell" style="padding: 20px 32px 16px 32px; border-bottom: 1px solid ${KANTO_COLORS.divider}; background-color: ${KANTO_COLORS.cardBg};">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                <tr>
                  <td valign="middle">
                    <table cellpadding="0" cellspacing="0" role="presentation">
                      <tr>
                        <td width="30" height="30" align="center" valign="middle" style="width: 30px; height: 30px; background-color: ${KANTO_COLORS.brandForest}; border-radius: 7px; font-family: ${FONT_STACK}; font-size: 16px; font-weight: 700; color: ${KANTO_COLORS.brandIvory}; line-height: 30px; text-align: center;">
                          K
                        </td>
                        <td valign="middle" style="padding-left: 10px;">
                          <div class="k-brand-name" style="font-family: ${FONT_STACK}; font-size: 17px; font-weight: 700; line-height: 18px; letter-spacing: -0.45px; color: ${KANTO_COLORS.textPrimary};">
                            Kanto<span class="k-brand-dot" style="color: ${KANTO_COLORS.ambre};">.</span>
                          </div>
                          <div class="k-text-muted" style="font-family: ${FONT_STACK}; font-size: 7.5px; font-weight: 600; line-height: 10px; letter-spacing: 1.25px; text-transform: uppercase; color: ${KANTO_COLORS.textMuted}; margin-top: 1px;">
                            Madagascar
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle" style="padding-left: 12px;">
                    ${contextLabelHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Corps principal -->
          <tr>
            <td class="email-content-cell k-card" style="padding: 30px 32px 28px 32px; background-color: ${KANTO_COLORS.cardBg};">
              ${cleanContentHtml}
            </td>
          </tr>

          <!-- Pied de page sobre & éditorial -->
          <tr>
            <td class="email-footer-cell k-footer-cell" style="padding: 18px 32px 24px 32px; background-color: ${KANTO_COLORS.cardBg}; border-top: 1px solid ${KANTO_COLORS.divider};">
              <p class="k-text-muted" style="font-family: ${FONT_STACK}; font-size: 11.5px; color: ${KANTO_COLORS.textFootnote}; margin: 0; line-height: 18px;">
                &copy; ${currentYear} Kanto MG &middot; Lova, Kolontsaina &amp; Tantara Malagasy
              </p>
              ${footerLinksHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}
