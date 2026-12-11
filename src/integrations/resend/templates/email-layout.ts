import { KANTO_COLORS, FONT_STACK, removeNativeEmojis } from './common.js';

export interface EmailLayoutOptions {
  /** Titre de la page e-mail (balise <title>) */
  title: string;
  /** Texte d'aperçu pré-header invisible */
  preheader?: string;
  /** Libellé du badge en en-tête (ex: 'Sécurité', 'Google Play Bêta', 'Bienvenue') */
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
 * Sobriété éditoriale : une seule surface claire, filets fins, zéro badge criard.
 */
export function renderEmailLayout(options: EmailLayoutOptions): string {
  const currentYear = new Date().getFullYear();
  const cleanTitle = removeNativeEmojis(options.title);
  const cleanContentHtml = removeNativeEmojis(options.contentHtml);
  const preheaderText = removeNativeEmojis(options.preheader || cleanTitle);

  const contextLabelHtml = options.headerBadge
    ? `<span style="font-size: 11px; font-weight: 500; letter-spacing: 0.3px; color: ${
        options.headerBadge.variant === 'terracotta'
          ? KANTO_COLORS.terracottaText
          : KANTO_COLORS.textMuted
      }; line-height: 16px;">${options.headerBadge.label}</span>`
    : '';

  const footerLinksHtml =
    options.showFooterLinks !== false
      ? `<p style="font-size: 11.5px; color: ${KANTO_COLORS.textFootnote}; margin: 8px 0 0 0; line-height: 18px;">
           <a href="https://app-kanto.gastsar.fr" target="_blank" style="color: ${KANTO_COLORS.textMuted}; text-decoration: none;">app-kanto.gastsar.fr</a>
           <span style="margin: 0 6px;">·</span>
           <a href="https://app-kanto.gastsar.fr/pages/help" target="_blank" style="color: ${KANTO_COLORS.textMuted}; text-decoration: none;">Aide</a>
           <span style="margin: 0 6px;">·</span>
           <a href="https://app-kanto.gastsar.fr/pages/privacy" target="_blank" style="color: ${KANTO_COLORS.textMuted}; text-decoration: none;">Confidentialité</a>
         </p>`
      : '';

  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${cleanTitle}</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; background-color: ${KANTO_COLORS.bodyBg}; font-family: ${FONT_STACK}; }
    @media screen and (max-width: 600px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .email-content-cell { padding: 24px 20px !important; }
      .email-header-cell { padding: 20px 20px 14px 20px !important; }
      .email-footer-cell { padding: 18px 20px 24px 20px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${KANTO_COLORS.bodyBg}; color: ${KANTO_COLORS.textPrimary}; font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased;">
  <div style="display: none; font-size: 1px; color: ${KANTO_COLORS.bodyBg}; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
    ${preheaderText} &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: ${KANTO_COLORS.bodyBg}; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table class="email-container" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 540px; background-color: ${KANTO_COLORS.cardBg}; border: 1px solid ${KANTO_COLORS.cardBorder}; border-radius: 6px; overflow: hidden;">
          <tr>
            <td class="email-header-cell" style="padding: 22px 32px 16px 32px; border-bottom: 1px solid ${KANTO_COLORS.divider}; background-color: ${KANTO_COLORS.cardBg};">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                <tr>
                  <td valign="middle">
                    <span style="font-size: 14px; font-weight: 700; letter-spacing: 0.4px; color: ${KANTO_COLORS.textPrimary}; line-height: 20px;">
                      Kanto MG
                    </span>
                  </td>
                  <td align="right" valign="middle">
                    ${contextLabelHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="email-content-cell" style="padding: 32px 32px 28px 32px; background-color: ${KANTO_COLORS.cardBg};">
              ${cleanContentHtml}
            </td>
          </tr>

          <tr>
            <td class="email-footer-cell" style="padding: 18px 32px 24px 32px; background-color: ${KANTO_COLORS.cardBg}; border-top: 1px solid ${KANTO_COLORS.divider};">
              <p style="font-size: 11.5px; color: ${KANTO_COLORS.textFootnote}; margin: 0; line-height: 18px;">
                © ${currentYear} Kanto MG · Lova, Kolontsaina &amp; Tantara Malagasy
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
