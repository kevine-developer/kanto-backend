import {
  KANTO_COLORS,
  FONT_STACK,
  MONO_FONT_STACK,
  getGooglePlaySvgIcon,
  escapeHtml,
  sanitizeEmailUrl,
} from './common.js';

export interface ButtonOptions {
  text: string;
  url: string;
  variant?: 'primary' | 'terracotta' | 'dark' | 'outline';
  fullWidth?: boolean;
  margin?: string;
}

/**
 * Bouton d'action standardisé pour les e-mails Kanto MG.
 * Zone tactile mobile confortable (padding 13x22, arrondi RADIUS.md = 8px).
 */
export function renderButton(options: ButtonOptions): string {
  const {
    text,
    url,
    variant = 'primary',
    fullWidth = false,
    margin = '22px 0',
  } = options;

  const safeUrl = sanitizeEmailUrl(url);
  const safeText = escapeHtml(text);

  let bg: string = KANTO_COLORS.tanimbary;
  let color: string = '#FFFFFF';
  let border: string = `1px solid ${KANTO_COLORS.tanimbary}`;
  let cssClass = 'k-btn k-btn-primary';

  if (variant === 'terracotta') {
    bg = KANTO_COLORS.terracotta;
    color = '#FFFFFF';
    border = `1px solid ${KANTO_COLORS.terracotta}`;
    cssClass = 'k-btn k-btn-danger';
  } else if (variant === 'dark') {
    bg = KANTO_COLORS.dark;
    color = '#FFFFFF';
    border = `1px solid ${KANTO_COLORS.dark}`;
    cssClass = 'k-btn k-btn-dark';
  } else if (variant === 'outline') {
    bg = KANTO_COLORS.cardBg;
    color = KANTO_COLORS.textPrimary;
    border = `1px solid ${KANTO_COLORS.cardBorder}`;
    cssClass = 'k-btn k-btn-outline';
  }

  const tableWidth = fullWidth ? '100%' : 'auto';
  const displayStyle = fullWidth ? 'block' : 'inline-block';

  return `<table width="${tableWidth}" cellpadding="0" cellspacing="0" role="presentation" style="margin: ${margin}; border-collapse: separate;">
    <tr>
      <td align="${fullWidth ? 'center' : 'left'}" style="border-radius: 8px;">
        <a class="${cssClass}" href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display: ${displayStyle}; background-color: ${bg}; color: ${color} !important; text-decoration: none; font-family: ${FONT_STACK}; font-size: 14px; font-weight: 600; line-height: 20px; letter-spacing: -0.1px; padding: 12px 22px; border-radius: 8px; border: ${border}; text-align: center;">
          ${safeText}
        </a>
      </td>
    </tr>
  </table>`;
}

/**
 * En-tête sobre Google Play Bêta (aligné sur le design épuré Kanto MG).
 */
export interface GooglePlayBadgeOptions {
  statusLabel?: string;
  contextLabel?: string;
  state?: 'active' | 'pending';
}

export function renderGooglePlayBadge(
  options: GooglePlayBadgeOptions = {},
): string {
  const {
    statusLabel = 'Accès prêt',
    contextLabel = 'Google Play · Test fermé',
    state = 'active',
  } = options;

  const statusColor =
    state === 'active' ? KANTO_COLORS.tanimbaryText : KANTO_COLORS.textMuted;
  const statusClass = state === 'active' ? 'k-status-active' : 'k-text-muted';

  return `<table class="k-divider-bottom" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-bottom: 1px solid ${KANTO_COLORS.divider}; margin: 0 0 22px 0;">
    <tr>
      <td width="28" valign="middle" style="padding: 0 10px 14px 0;">
        ${getGooglePlaySvgIcon(18)}
      </td>
      <td class="k-text-secondary" valign="middle" style="padding: 0 0 14px 0; font-family: ${FONT_STACK}; font-size: 12.5px; font-weight: 600; color: ${KANTO_COLORS.textSecondary};">
        ${escapeHtml(contextLabel)}
      </td>
      <td class="${statusClass}" align="right" valign="middle" style="padding: 0 0 14px 0; font-family: ${FONT_STACK}; font-size: 12px; font-weight: 600; color: ${statusColor}; white-space: nowrap;">
        ${escapeHtml(statusLabel)}
      </td>
    </tr>
  </table>`;
}

/**
 * Note sémantique sobre et lisible reprenant les teintes douces de Colors.ts.
 */
export interface NoticeOptions {
  title?: string;
  content: string;
  variant?: 'info' | 'warning' | 'security' | 'success';
}

export function renderNotice(options: NoticeOptions): string {
  const { title, content, variant = 'info' } = options;

  let bg: string = KANTO_COLORS.cardSubtleBg;
  let border: string = KANTO_COLORS.cardBorder;
  let titleColor: string = KANTO_COLORS.textPrimary;
  let boxClass = 'k-notice k-notice-info';
  let titleClass = 'k-text-primary';

  if (variant === 'security') {
    bg = KANTO_COLORS.terracottaLight;
    border = KANTO_COLORS.terracottaBorder;
    titleColor = KANTO_COLORS.terracottaText;
    boxClass = 'k-notice k-notice-security';
    titleClass = 'k-notice-title-security';
  } else if (variant === 'success') {
    bg = KANTO_COLORS.successLight;
    border = KANTO_COLORS.tanimbaryBorder;
    titleColor = KANTO_COLORS.tanimbaryText;
    boxClass = 'k-notice k-notice-success';
    titleClass = 'k-notice-title-success';
  } else if (variant === 'warning') {
    bg = KANTO_COLORS.warningLight;
    border = KANTO_COLORS.ambreBorder;
    titleColor = KANTO_COLORS.ambreText;
    boxClass = 'k-notice k-notice-warning';
    titleClass = 'k-notice-title-warning';
  }

  const titleHtml = title
    ? `<div class="${titleClass}" style="font-family: ${FONT_STACK}; font-size: 13px; font-weight: 600; color: ${titleColor}; margin-bottom: 4px; line-height: 18px;">${escapeHtml(title)}</div>`
    : '';

  return `<table class="${boxClass}" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: ${bg}; border: 1px solid ${border}; border-radius: 8px; margin: 20px 0; border-collapse: separate;">
    <tr>
      <td style="padding: 14px 16px;">
        ${titleHtml}
        <div class="k-text-secondary" style="font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textSecondary};">
          ${content}
        </div>
      </td>
    </tr>
  </table>`;
}

/**
 * Bloc de citation ou contenu rapporté épuré.
 */
export function renderQuoteCard(options: {
  label?: string;
  contentHtml: string;
  preserveWhitespace?: boolean;
  italic?: boolean;
}): string {
  const {
    label,
    contentHtml,
    preserveWhitespace = false,
    italic = false,
  } = options;
  const labelHtml = label
    ? `<div class="k-text-muted" style="font-family: ${FONT_STACK}; font-size: 10.5px; font-weight: 600; letter-spacing: 0.6px; text-transform: uppercase; color: ${KANTO_COLORS.textMuted}; margin-bottom: 8px;">${escapeHtml(label)}</div>`
    : '';

  return `<table class="k-surface-subtle" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: ${KANTO_COLORS.cardSubtleBg}; border: 1px solid ${KANTO_COLORS.divider}; border-radius: 8px; margin: 20px 0; border-collapse: separate;">
    <tr>
      <td style="padding: 16px 18px;">
        ${labelHtml}
        <div class="k-text-primary" style="font-family: ${FONT_STACK}; font-size: 13.5px; line-height: 22px; color: ${KANTO_COLORS.textPrimary};${italic ? ' font-style: italic;' : ''}${preserveWhitespace ? ' white-space: pre-wrap;' : ''}">
          ${contentHtml}
        </div>
      </td>
    </tr>
  </table>`;
}

/**
 * Étape d'installation minimaliste numérotée, séparée par un filet fin.
 */
export interface StepCardOptions {
  stepNumber: string;
  title: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
  buttonVariant?: 'primary' | 'dark' | 'outline';
  isHighlighted?: boolean;
}

export function renderStepCard(options: StepCardOptions): string {
  const {
    stepNumber,
    title,
    description,
    buttonText,
    buttonUrl,
    buttonVariant = 'primary',
  } = options;

  return `<table class="k-divider-top" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-top: 1px solid ${KANTO_COLORS.divider}; margin-bottom: 18px;">
    <tr>
      <td style="padding: 18px 0 4px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
          <tr>
            <td class="k-accent-text" width="32" valign="top" style="font-family: ${MONO_FONT_STACK}; font-size: 12.5px; font-weight: 700; color: ${KANTO_COLORS.ambre}; padding-top: 2px;">
              ${escapeHtml(stepNumber)}
            </td>
            <td valign="top">
              <div class="k-text-primary" style="font-family: ${FONT_STACK}; font-size: 14.5px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; line-height: 21px; margin-bottom: 6px; letter-spacing: -0.15px;">
                ${escapeHtml(title)}
              </div>
              <div class="k-text-secondary" style="font-family: ${FONT_STACK}; font-size: 13.5px; line-height: 21px; color: ${KANTO_COLORS.textSecondary}; margin-bottom: 14px;">
                ${description}
              </div>
              ${renderButton({
                text: buttonText,
                url: buttonUrl,
                variant: buttonVariant,
                fullWidth: false,
                margin: '0',
              })}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

/**
 * Relevé clé-valeur minimaliste à filets horizontaux fins.
 */
export function renderMetadataTable(
  items: { label: string; value: string; mono?: boolean }[],
): string {
  const rowsHtml = items
    .map(
      (item, idx) => `
    <tr>
      <td class="k-text-muted${idx === items.length - 1 ? '' : ' k-divider-bottom'}" style="padding: 10px 12px 10px 0; font-family: ${FONT_STACK}; font-size: 12.5px; color: ${KANTO_COLORS.textMuted}; width: 42%; border-bottom: ${
        idx === items.length - 1 ? 'none' : `1px solid ${KANTO_COLORS.divider}`
      }; vertical-align: top; line-height: 19px;">
        ${escapeHtml(item.label)}
      </td>
      <td class="k-text-primary${idx === items.length - 1 ? '' : ' k-divider-bottom'}" style="padding: 10px 0; font-size: 13px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; border-bottom: ${
        idx === items.length - 1 ? 'none' : `1px solid ${KANTO_COLORS.divider}`
      }; vertical-align: top; line-height: 19px; word-break: break-word; font-family: ${item.mono ? MONO_FONT_STACK : FONT_STACK};">
        ${escapeHtml(item.value)}
      </td>
    </tr>`,
    )
    .join('');

  return `<table class="k-divider-y" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-top: 1px solid ${KANTO_COLORS.divider}; border-bottom: 1px solid ${KANTO_COLORS.divider}; margin: 20px 0;">
    ${rowsHtml}
  </table>`;
}

/**
 * Lien de secours affiché discrètement sous les boutons d'action critiques.
 */
export function renderDirectLink(url: string, label = 'Lien direct'): string {
  const safeUrl = sanitizeEmailUrl(url);
  return `<p class="k-text-muted k-divider-top" style="font-family: ${FONT_STACK}; font-size: 12px; line-height: 19px; color: ${KANTO_COLORS.textFootnote}; margin: 22px 0 0 0; word-break: break-all; border-top: 1px solid ${KANTO_COLORS.divider}; padding-top: 14px;">
    ${escapeHtml(label)} : <a class="k-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">${safeUrl}</a>
  </p>`;
}
