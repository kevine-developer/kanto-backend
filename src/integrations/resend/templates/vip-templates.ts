import { KANTO_COLORS, escapeHtml } from './common.js';
import { renderEmailLayout } from './email-layout.js';
import {
  renderButton,
  renderMetadataTable,
  renderNotice,
} from './components.js';
import type { EmailRenderOutput } from './templates.js';

const H1_STYLE = `font-size: 20px; font-weight: 700; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 14px 0; line-height: 27px; letter-spacing: -0.35px;`;
const P_BODY_STYLE = `font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 16px 0;`;

function formatDateFr(date: Date): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Indian/Antananarivo',
    }).format(date);
  } catch {
    return date.toISOString().split('T')[0];
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. VIP ACCORDÉ
// ─────────────────────────────────────────────────────────────────────────────

export interface VipGrantedEmailData {
  to: string;
  userName?: string;
  durationDays?: number;
  expiresAt?: Date | null;
}

export function buildVipGrantedEmail(
  data: VipGrantedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const isPermanent = !data.expiresAt && !data.durationDays;
  const expiryLabel = isPermanent
    ? 'Accès permanent (à vie)'
    : data.expiresAt
      ? formatDateFr(new Date(data.expiresAt))
      : `${data.durationDays} jours`;

  const subject = 'Votre statut VIP Kanto MG est actif';

  const text = `${greetingText}

Nous avons le plaisir de vous informer que votre compte bénéficie désormais du statut VIP sur Kanto MG.

Vos avantages exclusifs :
- Suppression complète de toutes les publicités (bannières, interstitiels, vidéos récompensées).
- Expérience de lecture et d'apprentissage 100 % fluide et immersive.
- Durée de validité : ${expiryLabel}.

Ouvrez dès maintenant l'application Kanto MG pour profiter de vos avantages !

Kanto MG — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const metadataRows = [
    { label: 'Statut du compte', value: 'Membre VIP Privilège' },
    {
      label: 'Publicités AdMob',
      value: 'Désactivées (lecture sans interruption)',
    },
    { label: 'Durée de validité', value: expiryLabel },
  ];

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre statut VIP est actif
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre compte bénéficie désormais du statut <strong>VIP</strong> sur <strong>Kanto MG</strong> : lecture sans publicité et expérience fluide.
    </p>

    ${renderMetadataTable(metadataRows)}

    ${renderButton({
      text: 'Ouvrir Kanto MG',
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '22px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader:
      'Votre statut VIP est activé sur Kanto MG — Lecture sans publicité',
    headerBadge: { label: 'Statut VIP', variant: 'ambre' },
    contentHtml,
  });

  return { subject, html, text };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. VIP PROLONGÉ
// ─────────────────────────────────────────────────────────────────────────────

export interface VipExtendedEmailData {
  to: string;
  userName?: string;
  addedDays: number;
  newExpiresAt: Date;
}

export function buildVipExtendedEmail(
  data: VipExtendedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';
  const newDateLabel = formatDateFr(new Date(data.newExpiresAt));

  const subject = `Votre statut VIP Kanto MG a été prolongé jusqu'au ${newDateLabel}`;

  const text = `${greetingText}

Bonne nouvelle ! Votre statut VIP sur Kanto MG a été prolongé de ${data.addedDays} jours supplémentaires.

Votre nouvelle date d'expiration est le : ${newDateLabel}.
Vous continuez de profiter de l'intégralité de l'application sans aucune publicité.

Kanto MG — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const metadataRows = [
    { label: 'Prolongation accordée', value: `+${data.addedDays} jours` },
    { label: 'Nouvelle date d’expiration', value: newDateLabel },
    { label: 'Publicités', value: 'Désactivées' },
  ];

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Prolongation de votre statut VIP
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre accès VIP sur <strong>Kanto MG</strong> a été prolongé de <strong>${data.addedDays} jours</strong>.
    </p>

    ${renderMetadataTable(metadataRows)}

    ${renderButton({
      text: 'Accéder à Kanto MG',
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '22px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Votre statut VIP est prolongé jusqu'au ${newDateLabel}`,
    headerBadge: { label: 'VIP prolongé', variant: 'ambre' },
    contentHtml,
  });

  return { subject, html, text };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. VIP EXPIRATION IMMINENTE (Rappel J-3)
// ─────────────────────────────────────────────────────────────────────────────

export interface VipExpiringSoonEmailData {
  to: string;
  userName?: string;
  expiresAt: Date;
  daysRemaining: number;
}

export function buildVipExpiringEmail(
  data: VipExpiringSoonEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';
  const expiryDateLabel = formatDateFr(new Date(data.expiresAt));

  const subject = `Votre statut VIP Kanto MG expire dans ${data.daysRemaining} jours`;

  const text = `${greetingText}

Votre statut VIP sur l'application Kanto MG arrive bientôt à échéance.

Date d'expiration prévue : ${expiryDateLabel} (dans ${data.daysRemaining} jours).

À cette date, votre compte repassera automatiquement en statut standard et les publicités seront réactivées dans votre application.

Kanto MG — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre statut VIP expire le ${expiryDateLabel}
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre avantage VIP sur <strong>Kanto MG</strong> arrive à échéance dans environ <strong>${data.daysRemaining} jours</strong>.
    </p>

    ${renderMetadataTable([
      { label: 'Échéance prévue', value: expiryDateLabel },
      { label: 'Temps restant', value: `${data.daysRemaining} jours` },
      { label: 'Vos données', value: 'Intégralement conservées' },
    ])}

    ${renderNotice({
      title: 'Passage en formule standard',
      content:
        'Votre progression, vos favoris et vos contributions restent intacts ; seuls les emplacements publicitaires standards seront réactivés.',
      variant: 'warning',
    })}

    ${renderButton({
      text: 'Ouvrir Kanto MG',
      url: 'https://app-kanto.gastsar.fr',
      variant: 'outline',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Votre avantage VIP expire le ${expiryDateLabel}`,
    headerBadge: { label: 'Échéance VIP', variant: 'ambre' },
    contentHtml,
  });

  return { subject, html, text };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. VIP EXPIRÉ
// ─────────────────────────────────────────────────────────────────────────────

export interface VipExpiredEmailData {
  to: string;
  userName?: string;
}

export function buildVipExpiredEmail(
  data: VipExpiredEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const subject = 'Votre statut VIP Kanto MG est arrivé à expiration';

  const text = `${greetingText}

Votre période d'avantage VIP sur Kanto MG est désormais terminée. Votre compte est repassé au statut standard.

Vous continuez d'avoir un accès complet à l'ensemble du patrimoine culturel malgache, à vos favoris et à vos progressions.

Kanto MG — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre avantage VIP est terminé
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre compte fonctionne désormais en formule standard. Votre progression, vos favoris et vos contributions restent intégralement conservés.
    </p>

    ${renderMetadataTable([
      { label: 'Nouveau statut', value: 'Compte standard' },
      { label: 'Accès aux contenus', value: 'Patrimoine culturel complet' },
    ])}

    ${renderButton({
      text: 'Continuer sur Kanto MG',
      url: 'https://app-kanto.gastsar.fr',
      variant: 'outline',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre statut VIP sur Kanto MG est arrivé à terme',
    headerBadge: { label: 'Statut standard', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. COMPTE SUSPENDU (Banned)
// ─────────────────────────────────────────────────────────────────────────────

export interface UserBannedEmailData {
  to: string;
  userName?: string;
  reason: string;
  banExpires?: Date | null;
}

export function buildUserBannedEmail(
  data: UserBannedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const expiryLabel = data.banExpires
    ? formatDateFr(new Date(data.banExpires))
    : 'Indéterminée (suspension définitive)';

  const subject = 'Notification importante concernant votre compte Kanto MG';

  const text = `${greetingText}

Nous vous informons que votre compte utilisateur sur Kanto MG a fait l'objet d'une mesure de suspension administrative.

Motif notifié : ${data.reason}
Durée / Date de fin : ${expiryLabel}

Pendant la durée de cette suspension, vos sessions ont été révoquées et vous ne pouvez plus interagir sur la plateforme.

Pour toute question ou contestation, vous pouvez contacter notre équipe à contact@gastsar.fr.

L'équipe Kanto MG`.trim();

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Suspension de votre compte Kanto MG
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} une mesure administrative de suspension a été appliquée à votre compte pour non-respect des conditions d'utilisation.
    </p>

    ${renderMetadataTable([
      { label: 'Motif', value: data.reason },
      { label: 'Échéance', value: expiryLabel },
    ])}

    ${renderNotice({
      title: 'Contestation ou question',
      content: `Pendant cette période, vos sessions sont révoquées. Vous pouvez contacter notre équipe à <a class="k-link" href="mailto:contact@gastsar.fr" style="color: ${KANTO_COLORS.tanimbary}; font-weight: 600; text-decoration: underline;">contact@gastsar.fr</a>.`,
      variant: 'security',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Notification importante concernant votre compte Kanto MG',
    headerBadge: { label: 'Modération', variant: 'terracotta' },
    contentHtml,
  });

  return { subject, html, text };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. COMPTE RÉACTIVÉ (Unbanned)
// ─────────────────────────────────────────────────────────────────────────────

export interface UserUnbannedEmailData {
  to: string;
  userName?: string;
}

export function buildUserUnbannedEmail(
  data: UserUnbannedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const subject = 'Votre compte Kanto MG a été réactivé';

  const text = `${greetingText}

Nous avons le plaisir de vous informer que la suspension de votre compte Kanto MG a été levée.

Vous pouvez dès à présent vous reconnecter à l'application et profiter de tous vos contenus culturels.

Kanto MG — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre compte est de nouveau actif
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} la suspension appliquée à votre compte <strong>Kanto MG</strong> a été levée. Vous pouvez vous reconnecter normalement.
    </p>

    ${renderButton({
      text: 'Se connecter à Kanto MG',
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '8px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre compte Kanto MG est de nouveau accessible',
    headerBadge: { label: 'Compte réactivé', variant: 'tanimbary' },
    contentHtml,
  });

  return { subject, html, text };
}
