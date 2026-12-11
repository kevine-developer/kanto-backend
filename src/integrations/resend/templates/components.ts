import {
  KANTO_COLORS,
  FONT_STACK,
  getGooglePlaySvgIcon,
  escapeHtml,
} from './common.js';

export interface ButtonOptions {
  text: string;
  url: string;
  variant?: 'primary' | 'terracotta' | 'dark' | 'outline';
  fullWidth?: boolean;
  margin?: string;
}

/**
 * Bouton d'action standardisé pour les e-mails Kanto.
 * Sans emoji, minimaliste (arrondi 6px), optimisé multi-clients.
 */
export function renderButton(options: ButtonOptions): string {
  const {
    text,
    url,
    variant = 'primary',
    fullWidth = false,
    margin = '20px 0',
  } = options;

  let bg: string = KANTO_COLORS.tanimbary;
  let color: string = '#FFFFFF';
  let border: string = `1px solid ${KANTO_COLORS.tanimbary}`;

  if (variant === 'terracotta') {
    bg = KANTO_COLORS.terracotta;
    color = '#FFFFFF';
    border = `1px solid ${KANTO_COLORS.terracotta}`;
  } else if (variant === 'dark') {
    bg = KANTO_COLORS.dark;
    color = '#FFFFFF';
    border = `1px solid ${KANTO_COLORS.dark}`;
  } else if (variant === 'outline') {
    bg = 'transparent';
    color = KANTO_COLORS.textPrimary;
    border = `1px solid ${KANTO_COLORS.cardBorder}`;
  }

  const tableWidth = fullWidth ? '100%' : 'auto';
  const displayStyle = fullWidth ? 'block' : 'inline-block';

  return `<table width="${tableWidth}" cellpadding="0" cellspacing="0" role="presentation" style="margin: ${margin};">
    <tr>
      <td align="${fullWidth ? 'center' : 'left'}">
        <a href="${url}" target="_blank" rel="noopener noreferrer" style="display: ${displayStyle}; background-color: ${bg}; color: ${color} !important; text-decoration: none; font-family: ${FONT_STACK}; font-size: 13.5px; font-weight: 600; padding: 11px 20px; border-radius: 6px; border: ${border}; text-align: center;">
          ${text}
        </a>
      </td>
    </tr>
  </table>`;
}

/**
 * En-tête sobre Google Play Bêta (sans fond sombre ni pastille fluo).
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

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-bottom: 1px solid ${KANTO_COLORS.divider}; margin: 0 0 22px 0; padding-bottom: 14px;">
    <tr>
      <td width="28" valign="middle" style="padding-right: 10px;">
        ${getGooglePlaySvgIcon(18)}
      </td>
      <td valign="middle" style="font-size: 12px; font-weight: 600; color: ${KANTO_COLORS.textSecondary};">
        ${escapeHtml(contextLabel)}
      </td>
      <td align="right" valign="middle" style="font-size: 12px; font-weight: 600; color: ${statusColor}; white-space: nowrap;">
        ${escapeHtml(statusLabel)}
      </td>
    </tr>
  </table>`;
}

/**
 * Note sobre et neutre (sans bordure latérale épaisse ni fond pastel criard).
 */
export interface NoticeOptions {
  title?: string;
  content: string;
  variant?: 'info' | 'warning' | 'security' | 'success';
}

export function renderNotice(options: NoticeOptions): string {
  const { title, content, variant = 'info' } = options;

  const titleColor =
    variant === 'security'
      ? KANTO_COLORS.terracottaText
      : variant === 'success'
        ? KANTO_COLORS.tanimbaryText
        : KANTO_COLORS.textPrimary;

  const titleHtml = title
    ? `<div style="font-size: 12.5px; font-weight: 600; color: ${titleColor}; margin-bottom: 4px;">${escapeHtml(title)}</div>`
    : '';

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: ${KANTO_COLORS.cardSubtleBg}; border: 1px solid ${KANTO_COLORS.cardBorder}; border-radius: 6px; margin: 18px 0;">
    <tr>
      <td style="padding: 14px 16px;">
        ${titleHtml}
        <div style="font-size: 12.5px; line-height: 20px; color: ${KANTO_COLORS.textSecondary};">
          ${content}
        </div>
      </td>
    </tr>
  </table>`;
}

/**
 * Bloc de citation ou contenu rapporté sobre (sans bordure épaisse).
 */
export function renderQuoteCard(options: {
  label?: string;
  contentHtml: string;
  preserveWhitespace?: boolean;
}): string {
  const { label, contentHtml, preserveWhitespace = false } = options;
  const labelHtml = label
    ? `<div style="font-size: 11px; font-weight: 600; letter-spacing: 0.4px; text-transform: uppercase; color: ${KANTO_COLORS.textMuted}; margin-bottom: 8px;">${escapeHtml(label)}</div>`
    : '';

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: ${KANTO_COLORS.cardSubtleBg}; border: 1px solid ${KANTO_COLORS.cardBorder}; border-radius: 6px; margin: 18px 0;">
    <tr>
      <td style="padding: 16px 18px;">
        ${labelHtml}
        <div style="font-size: 13.5px; line-height: 21px; color: ${KANTO_COLORS.textPrimary};${preserveWhitespace ? ' white-space: pre-wrap;' : ''}">
          ${contentHtml}
        </div>
      </td>
    </tr>
  </table>`;
}

/**
 * Étape d'installation minimaliste séparée par un filet fin.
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

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-top: 1px solid ${KANTO_COLORS.divider}; margin-bottom: 18px;">
    <tr>
      <td style="padding: 18px 0 4px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
          <tr>
            <td width="30" valign="top" style="font-size: 13px; font-weight: 700; color: ${KANTO_COLORS.tanimbary}; padding-top: 1px;">
              ${escapeHtml(stepNumber)}
            </td>
            <td valign="top">
              <div style="font-size: 14px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; line-height: 20px; margin-bottom: 6px;">
                ${escapeHtml(title)}
              </div>
              <div style="font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textSecondary}; margin-bottom: 14px;">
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
 * Relevé clé-valeur minimaliste à filets horizontaux (sans cadre englobant lourd).
 */
export function renderMetadataTable(
  items: { label: string; value: string; mono?: boolean }[],
): string {
  const rowsHtml = items
    .map(
      (item, idx) => `
    <tr>
      <td style="padding: 9px 0; font-size: 12.5px; color: ${KANTO_COLORS.textMuted}; width: 150px; border-bottom: ${
        idx === items.length - 1 ? 'none' : `1px solid ${KANTO_COLORS.divider}`
      }; vertical-align: top;">
        ${escapeHtml(item.label)}
      </td>
      <td style="padding: 9px 0; font-size: 13px; font-weight: 500; color: ${KANTO_COLORS.textPrimary}; border-bottom: ${
        idx === items.length - 1 ? 'none' : `1px solid ${KANTO_COLORS.divider}`
      }; font-family: ${item.mono ? `ui-monospace, SFMono-Regular, Menlo, monospace` : FONT_STACK};">
        ${escapeHtml(item.value)}
      </td>
    </tr>`,
    )
    .join('');

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-top: 1px solid ${KANTO_COLORS.divider}; border-bottom: 1px solid ${KANTO_COLORS.divider}; margin: 18px 0;">
    ${rowsHtml}
  </table>`;
}
