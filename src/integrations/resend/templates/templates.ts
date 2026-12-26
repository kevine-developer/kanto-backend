import { KANTO_COLORS, escapeHtml } from './common.js';
import { renderEmailLayout } from './email-layout.js';
import {
  renderButton,
  renderGooglePlayBadge,
  renderNotice,
  renderStepCard,
  renderMetadataTable,
  renderQuoteCard,
} from './components.js';

export interface EmailRenderOutput {
  subject: string;
  html: string;
  text: string;
}

/**
 * 1. Email de réinitialisation de mot de passe.
 */
export interface NativePasswordResetEmailData {
  to: string;
  resetUrl: string;
  userName?: string;
  token?: string;
}

export interface AdminPasswordResetEmailData {
  to: string;
  resetUrl: string;
  userName?: string;
  token?: string;
}

export type PasswordResetEmailData = NativePasswordResetEmailData;

/**
 * 1a. Email de réinitialisation de mot de passe — Utilisateur de l'application native Kanto MG
 */
export function buildNativeUserPasswordResetEmail(
  data: NativePasswordResetEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';
  const subject = 'Réinitialisation de votre mot de passe — Kanto MG';

  const text = `${greetingText}

Vous avez demandé la réinitialisation du mot de passe de votre compte sur l'application mobile Kanto MG.

Pour choisir votre nouveau mot de passe, ouvrez le lien suivant dans votre navigateur ou votre application :
${data.resetUrl}

Ce lien sécurisé est valable pendant 1 heure et ne peut être utilisé qu'une seule fois. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer ce message en toute sécurité : votre compte demeure protégé.

Kanto MG — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 14px 0; line-height: 25px;">
      Réinitialisation de votre mot de passe
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 12px 0;">
      ${greetingHtml}
    </p>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 20px 0;">
      Nous avons reçu une demande pour modifier le mot de passe de votre compte sur l'application mobile <strong>Kanto MG</strong>.
    </p>

    ${renderButton({
      text: 'Réinitialiser mon mot de passe',
      url: data.resetUrl,
      variant: 'primary',
      margin: '0 0 22px 0',
    })}

    <p style="font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textMuted}; margin: 0 0 18px 0;">
      Ce lien est à <strong>usage unique</strong> et expire dans <strong>1 heure</strong>. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer ce message : votre compte demeure protégé.
    </p>

    <p style="font-size: 12px; line-height: 18px; color: ${KANTO_COLORS.textFootnote}; margin: 0; word-break: break-all; border-top: 1px solid ${KANTO_COLORS.divider}; padding-top: 14px;">
      Lien direct : <a href="${data.resetUrl}" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">${data.resetUrl}</a>
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: "Lien de réinitialisation pour l'application mobile Kanto MG",
    headerBadge: { label: 'Application Kanto MG', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 1b. Email de réinitialisation de mot de passe — Administrateur de Kanto MG
 */
export function buildAdminPasswordResetEmail(
  data: AdminPasswordResetEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';
  const subject =
    'Réinitialisation de votre mot de passe administrateur — Kanto MG';

  const text = `${greetingText}

Une demande de réinitialisation de mot de passe a été émise pour votre compte administrateur sur l'interface de gestion Kanto MG.

Pour définir votre nouveau mot de passe d'administration, ouvrez le lien suivant dans votre navigateur :
${data.resetUrl}

Ce lien à usage unique est valable pendant 1 heure. Si vous n'êtes pas à l'origine de cette demande, veuillez vérifier la sécurité de vos identifiants administrateur.

Kanto Administration — Gestion & Gouvernance`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 14px 0; line-height: 25px;">
      Accès Administrateur — Réinitialisation de mot de passe
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 12px 0;">
      ${greetingHtml}
    </p>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 20px 0;">
      Une demande de réinitialisation a été enregistrée pour votre compte d'administration <strong>Kanto MG</strong>.
    </p>

    ${renderButton({
      text: 'Réinitialiser mon mot de passe administrateur',
      url: data.resetUrl,
      variant: 'dark',
      margin: '0 0 22px 0',
    })}

    ${renderNotice({
      title: "Sécurité de l'administration",
      content:
        "Lien personnel à <strong>usage unique</strong>, valable <strong>1 heure</strong>. L'accès administrateur permettant de gérer les données sensibles de la plateforme, signalez immédiatement cette demande si vous n'en êtes pas l'auteur.",
      variant: 'security',
    })}

    <p style="font-size: 12px; line-height: 18px; color: ${KANTO_COLORS.textFootnote}; margin: 0; word-break: break-all;">
      Lien direct : <a href="${data.resetUrl}" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">${data.resetUrl}</a>
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: "Lien de sécurité pour l'interface d'administration Kanto MG",
    headerBadge: { label: 'Administration Kanto MG', variant: 'neutral' },
    contentHtml,
    showFooterLinks: false,
  });

  return { subject, html, text };
}

/**
 * 1c. Fonction de compatibilité générale
 */
export function buildPasswordResetEmail(
  data: PasswordResetEmailData,
): EmailRenderOutput {
  return buildNativeUserPasswordResetEmail(data);
}

/**
 * 2. Email de bienvenue lors de la création de compte.
 */
export interface WelcomeEmailData {
  to: string;
  userName?: string;
}

export function buildWelcomeEmail(data: WelcomeEmailData): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Tongasoa ${safeName},` : 'Tongasoa,';
  const greetingText = data.userName?.trim()
    ? `Tongasoa ${data.userName.trim()},`
    : 'Tongasoa,';
  const subject = "Tongasoa eto amin'ny Kanto — Bienvenue";

  const text = `${greetingText}

Bienvenue sur Kanto, la plateforme dédiée au patrimoine, aux contes, à l'histoire et à la sagesse de Madagascar.

Votre compte vous donne accès à :
- Angano : Contes traditionnels narrés et immersifs
- Kabary : Art oratoire et rituels traditionnels
- Tantara : Repères historiques et figures illustres
- Lalao : Jeux de réflexion et défis culturels

Ouvrez l'application mobile Kanto pour débuter votre parcours.

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 14px 0; line-height: 25px;">
      ${greetingHtml}
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      Votre compte Kanto est actif. Retrouvez la langue et le patrimoine malgaches directement dans l'application :
    </p>

    ${renderMetadataTable([
      { label: 'Angano', value: 'Contes traditionnels narrés' },
      { label: 'Kabary', value: 'Art oratoire et rituels' },
      { label: 'Tantara', value: 'Repères historiques de Madagascar' },
      { label: 'Lalao', value: 'Défis linguistiques et jeux culturels' },
    ])}

    <p style="font-size: 13px; font-style: italic; color: ${KANTO_COLORS.textMuted}; margin: 20px 0 0 0;">
      « Ny fahaizana no lova tsara indrindra. »
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Bienvenue sur Kanto, la mémoire et la culture de Madagascar',
    headerBadge: { label: 'Bienvenue', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 3. Email de confirmation d'adresse email.
 */
export interface VerificationEmailData {
  to: string;
  verifyUrl: string;
  userName?: string;
  token?: string;
}

export function buildVerificationEmail(
  data: VerificationEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';
  const subject = 'Confirmation de votre adresse email — Kanto';

  const text = `${greetingText}

Merci de rejoindre Kanto.

Pour valider votre adresse email et sécuriser l'accès à votre compte, veuillez ouvrir le lien ci-dessous :
${data.verifyUrl}

Ce lien reste actif pendant 24 heures. Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet email.

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 14px 0; line-height: 25px;">
      Confirmation de votre adresse e-mail
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 12px 0;">
      ${greetingHtml}
    </p>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 20px 0;">
      Merci de rejoindre Kanto. Confirmez votre adresse e-mail pour finaliser l'activation de votre compte :
    </p>

    ${renderButton({
      text: 'Confirmer mon adresse email',
      url: data.verifyUrl,
      variant: 'primary',
      margin: '0 0 20px 0',
    })}

    <p style="font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textMuted}; margin: 0 0 18px 0;">
      Ce lien est valable pendant <strong>24 heures</strong>. Si vous n'êtes pas à l'origine de cette inscription, ignorez simplement ce message.
    </p>

    <p style="font-size: 12px; line-height: 18px; color: ${KANTO_COLORS.textFootnote}; margin: 0; word-break: break-all; border-top: 1px solid ${KANTO_COLORS.divider}; padding-top: 14px;">
      Lien direct : <a href="${data.verifyUrl}" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">${data.verifyUrl}</a>
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Confirmez votre adresse email pour activer votre compte Kanto',
    headerBadge: { label: 'Vérification', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 4. Email de confirmation de candidature au programme Bêta Google Play.
 */
export interface BetaTesterRegistrationEmailData {
  to: string;
  fullName?: string;
  deviceModel?: string;
}

export function buildBetaTesterRegistrationEmail(
  data: BetaTesterRegistrationEmailData,
): EmailRenderOutput {
  const rawName = data.fullName?.trim() || 'Cher testeur';
  const safeName = escapeHtml(rawName);
  const subject = 'Candidature enregistrée au programme Bêta — Kanto';

  const text = `Bonjour ${rawName},

Votre demande pour rejoindre le programme de test fermé de Kanto sur Google Play a bien été prise en compte.

Adresse email enregistrée : ${data.to}
${data.deviceModel ? `Modèle d'appareil : ${data.deviceModel}\n` : ''}
Prochaines étapes :
1. Notre équipe technique ajoute votre adresse à la liste de testeurs sur la Google Play Console.
2. Dès validation par Google, vous recevrez un second e-mail contenant le lien pour accepter l'invitation sur le Web et le lien direct de téléchargement sur le Play Store.

Merci pour votre précieuse contribution au développement de Kanto.

L'équipe Kanto
https://kanto.mg`.trim();

  const metadataItems = [
    { label: 'Compte Google Play', value: data.to },
    ...(data.deviceModel
      ? [{ label: 'Modèle appareil', value: data.deviceModel }]
      : []),
    {
      label: 'Statut actuel',
      value: "En attente d'inscription Google Play Console",
    },
  ];

  const contentHtml = `
    ${renderGooglePlayBadge({
      statusLabel: 'Candidature reçue',
      contextLabel: 'Google Play · Test fermé',
      state: 'pending',
    })}

    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Votre candidature a bien été enregistrée
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      Bonjour <strong>${safeName}</strong>, votre demande pour tester <strong>Kanto</strong> sur Android est prise en compte.
    </p>

    ${renderMetadataTable(metadataItems)}

    <p style="font-size: 13.5px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 18px 0 0 0;">
      Dès que votre compte Google (<code>${escapeHtml(data.to)}</code>) aura été ajouté sur la Google Play Console, vous recevrez un e-mail avec les liens d'activation et d'installation.
    </p>

    <p style="font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textMuted}; margin: 20px 0 0 0;">
      Misaotra amin'ny fandraisana anjara — L'équipe Kanto
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader:
      'Confirmation de votre candidature au test fermé Kanto sur Google Play',
    headerBadge: { label: 'Bêta Google Play', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 5. Email d'invitation officielle au programme Bêta Google Play.
 * Respecte l'exigence formelle : DEUX LIENS DISTINCTS ET NUMÉROTÉS
 * (Lien 1 : Adhésion Web obligatoire d'abord, Lien 2 : Téléchargement Play Store).
 */
export interface BetaTesterInvitationEmailData {
  to: string;
  fullName?: string;
  playStoreWebLink?: string;
  playStoreAppLink?: string;
}

export function buildBetaTesterInvitationEmail(
  data: BetaTesterInvitationEmailData,
): EmailRenderOutput {
  const rawName = data.fullName?.trim() || 'Cher testeur';
  const safeName = escapeHtml(rawName);
  const safeEmail = escapeHtml(data.to);
  const webLink =
    data.playStoreWebLink?.trim() ||
    'https://play.google.com/apps/testing/com.devengalere.kantomg';
  const appLink =
    data.playStoreAppLink?.trim() ||
    'https://play.google.com/store/apps/details?id=com.devengalere.kantomg';

  const subject = 'Votre accès Google Play pour Kanto est disponible';

  const text = `Bonjour ${rawName},

Bonne nouvelle : votre compte (${data.to}) a été autorisé pour le test privé de Kanto sur le Google Play Store.

Pour installer l'application, suivez impérativement ces deux étapes :

1. ACCEPTER L'INVITATION SUR LE WEB (Obligatoire d'abord) :
Ouvrez le lien ci-dessous avec votre compte Google (${data.to}) et cliquez sur « Devenir testeur » :
${webLink}

2. TÉLÉCHARGER L'APPLICATION SUR GOOGLE PLAY :
Une fois l'étape 1 validée, ouvrez la fiche de l'application sur le Play Store :
${appLink}

Note technique : si Google Play affiche « Application non disponible », patientez 5 à 10 minutes après l'étape 1 pour que Google propage vos autorisations.

Merci de participer à cette aventure culturelle !
— L'équipe Kanto
https://kanto.mg`.trim();

  const contentHtml = `
    ${renderGooglePlayBadge({
      statusLabel: 'Accès prêt',
      contextLabel: 'Google Play · Test fermé',
      state: 'active',
    })}

    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Votre invitation Google Play est disponible
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 20px 0;">
      Bonjour <strong>${safeName}</strong>, votre adresse <strong>${safeEmail}</strong> est autorisée pour le test privé de Kanto. Suivez ces deux étapes dans l'ordre :
    </p>

    ${renderStepCard({
      stepNumber: '01',
      title: 'Valider votre statut de testeur (obligatoire)',
      description: `Ouvrez ce lien avec votre compte Google (<code>${safeEmail}</code>) et cliquez sur <strong>« Devenir testeur »</strong>.`,
      buttonText: '1. Accepter l’invitation sur le Web',
      buttonUrl: webLink,
      buttonVariant: 'primary',
    })}

    ${renderStepCard({
      stepNumber: '02',
      title: "Télécharger l'application sur Google Play",
      description:
        "Une fois l'étape 01 confirmée, ouvrez la fiche Google Play pour installer Kanto sur votre appareil Android.",
      buttonText: '2. Télécharger sur Google Play',
      buttonUrl: appLink,
      buttonVariant: 'outline',
    })}

    <p style="font-size: 12.5px; line-height: 19px; color: ${KANTO_COLORS.textMuted}; margin: 8px 0 0 0;">
      Si Google Play indique « Application non disponible », vérifiez le compte actif (<code>${safeEmail}</code>) et patientez 5 à 10 minutes.
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader:
      'Vos liens d’accès Google Play pour installer la version Bêta de Kanto',
    headerBadge: { label: 'Bêta Android', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 6. Email de notification de feedback utilisateur (envoyé aux administrateurs).
 */
export interface FeedbackAdminEmailData {
  type: string;
  userEmail?: string;
  userName?: string;
  message: string;
  date?: Date;
}

export function buildFeedbackAdminEmail(
  data: FeedbackAdminEmailData,
): EmailRenderOutput {
  const typeMap: Record<string, string> = {
    bug: "Signalement d'anomalie",
    suggestion: "Suggestion d'amélioration",
    content: 'Remarque sur un contenu',
    general: "Retour d'expérience général",
  };

  const cleanType = typeMap[data.type] || "Retour d'expérience";
  const dateFormatted = (data.date || new Date()).toLocaleString('fr-FR');
  const subject = `[Kanto Feedback] ${cleanType} — ${dateFormatted}`;

  const fromDisplay = data.userName
    ? `${data.userName}${data.userEmail ? ` <${data.userEmail}>` : ''}`
    : data.userEmail || 'Utilisateur anonyme';

  const isAppReview = data.message.includes('[Avis Kanto]');
  const adminBaseUrl = (
    process.env.ADMIN_FRONTEND_URL ||
    process.env.ADMIN_URL ||
    'https://kanto-admin.vercel.app'
  ).replace(/\/$/, '');

  const moderationNoticeText = isAppReview
    ? `\n\nModération requise : cet avis est enregistré en statut PENDING. Approuvez-le dans ${adminBaseUrl}/reviews pour l'afficher sur app-kanto.gastsar.fr.`
    : '';

  const moderationNoticeHtml = isAppReview
    ? renderNotice({
        title: 'Publication sur app-kanto.gastsar.fr',
        content: `Cet avis est enregistré en statut <strong>En attente de validation</strong> (<code>PENDING</code>). Il n’apparaîtra sur <strong>app-kanto.gastsar.fr</strong> qu’après approbation manuelle dans <a href="${escapeHtml(adminBaseUrl)}/reviews" target="_blank" rel="noopener noreferrer" style="color: ${KANTO_COLORS.tanimbary}; font-weight: 600; text-decoration: underline;">Kanto Admin → Avis &amp; Témoignages</a>.`,
        variant: 'info',
      })
    : '';

  const text = `Kanto — Avis Utilisateur

Type : ${cleanType}
De   : ${fromDisplay}
Date : ${dateFormatted}

Message :
${data.message.trim()}${moderationNoticeText}`.trim();

  const metadataItems = [
    { label: 'Type de retour', value: cleanType },
    { label: 'Expéditeur', value: fromDisplay },
    { label: 'Date de réception', value: dateFormatted },
  ];

  const sanitizedMessage = data.message
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 700; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 16px 0; line-height: 24px;">
      Nouveau message reçu depuis l'application
    </h1>

    ${renderMetadataTable(metadataItems)}

    ${renderQuoteCard({
      label: "Message de l'utilisateur",
      contentHtml: sanitizedMessage,
      preserveWhitespace: true,
    })}

    ${moderationNoticeHtml}

    <p style="font-size: 12px; color: ${KANTO_COLORS.textFootnote}; margin: 0;">
      Pour répondre à cet utilisateur, utilisez directement la fonction de réponse de votre logiciel de messagerie.
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Avis reçu : ${cleanType}`,
    headerBadge: { label: 'Avis utilisateur', variant: 'neutral' },
    contentHtml,
    showFooterLinks: false,
  });

  return { subject, html, text };
}

/**
 * 7. Email de test de configuration système (Resend).
 */
export interface SystemTestEmailData {
  to: string;
}

export function buildSystemTestEmail(
  data: SystemTestEmailData,
): EmailRenderOutput {
  const subject = 'Kanto — Test de messagerie opérationnel';
  const currentDate = new Date().toLocaleString('fr-FR');

  const text = `Kanto — Test de configuration de messagerie réussi

Votre service de messagerie transactionnelle est opérationnel.
Ce message valide la bonne liaison entre le backend Kanto et le service Resend.

Destinataire : ${data.to}
Date d'envoi : ${currentDate}
Service : Resend API

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const metadataItems = [
    { label: 'Destinataire', value: data.to },
    { label: 'Date d’exécution', value: currentDate },
    { label: 'Moteur d’envoi', value: 'Resend API' },
    { label: 'Statut du service', value: 'Opérationnel' },
  ];

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Test de messagerie transactionnelle réussi
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      Le service Resend est connecté et opérationnel pour l'envoi des e-mails transactionnels Kanto.
    </p>

    ${renderMetadataTable(metadataItems)}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Test de configuration du service de messagerie Kanto',
    headerBadge: { label: 'Supervision système', variant: 'neutral' },
    contentHtml,
    showFooterLinks: false,
  });

  return { subject, html, text };
}

/**
 * 8. Email d'approbation et publication d'une contribution culturelle.
 */
export interface ContributionApprovedEmailData {
  to: string;
  userName?: string;
  contributionTitle: string;
  category: string;
  xpReward?: number;
}

export function buildContributionApprovedEmail(
  data: ContributionApprovedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Manao ahoana ${safeName},` : 'Manao ahoana,';
  const greetingText = data.userName?.trim()
    ? `Manao ahoana ${data.userName.trim()},`
    : 'Manao ahoana,';
  const subject = 'Félicitations ! Votre contribution a été publiée sur Kanto';
  const xpReward = data.xpReward ?? 50;

  const categoryLabels: Record<string, string> = {
    PROVERBE: 'Ohabolana (Proverbe)',
    EXPRESSION: 'Oha-pitenenana (Expression)',
    DICTON: 'Fomba fiteny (Dicton)',
    CITATION: 'Fitenenana malaza (Citation)',
    CONTE: 'Angano (Conte traditionnel)',
    KABARY: 'Kabary (Art oratoire)',
  };
  const categoryLabel = categoryLabels[data.category] || data.category;

  const text = `${greetingText}

Misaotra betsaka ! Votre contribution (« ${data.contributionTitle} ») dans la catégorie ${categoryLabel} a été examinée et approuvée avec succès par l'équipe Kanto.

Elle est désormais consultable par toute la communauté sur l'application Kanto.

Pour saluer votre précieux engagement envers la transmission et la préservation de la culture et de la langue malgache, vous recevez une récompense de +${xpReward} XP !

Retrouvez votre contribution et suivez vos interactions au sein de la communauté directement dans l'application :
https://kanto.mg

Kanto — Lova, Kolontsaina & Tantara Malagasy`.trim();

  const metadataItems = [
    { label: 'Titre / Extrait', value: data.contributionTitle },
    { label: 'Catégorie', value: categoryLabel },
    { label: 'Statut', value: 'Publié & Validé' },
    { label: 'Récompense attribuée', value: `+${xpReward} XP` },
  ];

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Votre contribution est en ligne
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      ${greetingHtml} votre contribution a été validée par notre équipe et ajoutée au patrimoine partagé de Kanto (<strong>+${xpReward} XP</strong> crédités).
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderButton({
      text: "Découvrir dans l'application",
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre contribution culturelle a été approuvée sur Kanto',
    headerBadge: { label: 'Communauté', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 9. Email d'alerte pour les administrateurs lorsqu'une contribution nécessite une vérification renforcée.
 */
export interface ModerationAlertAdminEmailData {
  to: string;
  contributionId: string;
  contributionTitle: string;
  contributorName: string;
  contributorId: string;
  riskCategories: string[];
  submissionDate: string;
  adminReviewUrl: string;
}

export function buildModerationAlertAdminEmail(
  data: ModerationAlertAdminEmailData,
): EmailRenderOutput {
  const subject = `[Modération requise] Contribution signalée — ${data.contributionTitle}`;

  const text = `Alerte de modération — Kanto MG

Une contribution soumise nécessite une vérification renforcée avant toute publication :

- Titre / Extrait : ${data.contributionTitle}
- Identifiant : ${data.contributionId}
- Contributeur : ${data.contributorName} (${data.contributorId})
- Date de soumission : ${data.submissionDate}
- Catégories de risque détectées : ${data.riskCategories.join(', ')}

Pour des raisons de sécurité et de confidentialité, le contenu sensible brut n'est pas transmis par e-mail.
Veuillez vous connecter à l'interface d'administration sécurisée pour examiner la contribution et statuer :
${data.adminReviewUrl}

Équipe de Modération Kanto MG`.trim();

  const metadataItems = [
    { label: 'Titre / Intitulé', value: data.contributionTitle },
    { label: 'Identifiant', value: data.contributionId },
    {
      label: 'Contributeur',
      value: `${data.contributorName} (${data.contributorId})`,
    },
    { label: 'Date de soumission', value: data.submissionDate },
    {
      label: 'Risques détectés',
      value:
        data.riskCategories.length > 0
          ? data.riskCategories.join(', ')
          : 'Examen manuel requis',
    },
  ];

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Vérification de modération requise
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      Une contribution a été placée en attente (<code>PENDING_REVIEW</code>) et nécessite un examen humain avant toute publication.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderButton({
      text: "Examiner dans l'administration",
      url: data.adminReviewUrl,
      variant: 'dark',
      margin: '20px 0 16px 0',
    })}

    <p style="font-size: 12px; line-height: 18px; color: ${KANTO_COLORS.textFootnote}; margin: 0; word-break: break-all;">
      Lien direct : <a href="${data.adminReviewUrl}" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">${data.adminReviewUrl}</a>
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Vérification renforcée pour la contribution "${data.contributionTitle}"`,
    headerBadge: { label: 'Modération', variant: 'terracotta' },
    contentHtml,
    showFooterLinks: false,
  });

  return { subject, html, text };
}

/**
 * 10. Email envoyé à l'utilisateur lors d'un refus ou d'une demande de modifications.
 */
export interface ContributionStatusUpdateEmailData {
  to: string;
  userName?: string;
  contributionTitle: string;
  status: 'REJECTED' | 'CHANGES_REQUESTED';
  feedbackReason?: string;
}

/**
 * 9b. Email envoyé à l'utilisateur lors de la soumission d'une contribution (Accusé de réception).
 */
export interface ContributionSubmittedEmailData {
  to: string;
  userName?: string;
  contributionTitle: string;
  category: string;
}

export function buildContributionSubmittedEmail(
  data: ContributionSubmittedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Manao ahoana ${safeName},` : 'Manao ahoana,';
  const greetingText = data.userName?.trim()
    ? `Manao ahoana ${data.userName.trim()},`
    : 'Manao ahoana,';
  const subject = "Votre proposition a bien été transmise à l'équipe — Kanto";

  const categoryLabels: Record<string, string> = {
    PROVERBE: 'Ohabolana (Proverbe)',
    EXPRESSION: 'Oha-pitenenana (Expression)',
    DICTON: 'Fomba fiteny (Dicton)',
    CITATION: 'Fitenenana malaza (Citation)',
    CONTE: 'Angano (Conte traditionnel)',
    KABARY: 'Kabary (Art oratoire)',
  };
  const categoryLabel = categoryLabels[data.category] || data.category;
  const safeTitle = escapeHtml(data.contributionTitle);

  const text = `${greetingText}

Misaotra betsaka ! Votre proposition (« ${data.contributionTitle} ») dans la catégorie ${categoryLabel} a bien été reçue par notre équipe éditoriale.

Nos modérateurs l'examineront avec bienveillance afin de vérifier son authenticité, sa conformité culturelle et son orthographe. Vous recevrez une notification dès que la revue sera terminée.

Vous pouvez suivre l'état de vos propositions à tout moment dans la section « Mes contributions » de votre profil.

Kanto — Lova, Kolontsaina & Tantara Malagasy`.trim();

  const metadataItems = [
    { label: 'Titre / Extrait', value: data.contributionTitle },
    { label: 'Catégorie', value: categoryLabel },
    { label: 'Statut', value: "En cours d'examen" },
  ];

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Proposition bien reçue
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      ${greetingHtml} misaotra betsaka. Votre contribution (« <strong>${safeTitle}</strong> ») a été transmise à notre équipe éditoriale pour examen (délai indicatif : 24 à 48 h).
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderButton({
      text: 'Suivre mes contributions',
      url: 'https://app-kanto.gastsar.fr/profil',
      variant: 'primary',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Votre proposition « ${safeTitle} » a bien été reçue par l'équipe Kanto.`,
    headerBadge: { label: 'Contribution', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

export function buildContributionStatusUpdateEmail(
  data: ContributionStatusUpdateEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Manao ahoana ${safeName},` : 'Manao ahoana,';
  const greetingText = data.userName?.trim()
    ? `Manao ahoana ${data.userName.trim()},`
    : 'Manao ahoana,';

  const isChangesRequested = data.status === 'CHANGES_REQUESTED';
  const subject = isChangesRequested
    ? `Ajustements demandés pour votre contribution — Kanto`
    : `Mise à jour concernant votre contribution — Kanto`;

  const safeTitle = escapeHtml(data.contributionTitle);
  const actionTextHtml = isChangesRequested
    ? `notre équipe de modération a examiné votre proposition (« ${safeTitle} ») et vous invite à apporter quelques ajustements pour qu'elle puisse être publiée.`
    : `votre proposition (« ${safeTitle} ») n'a malheureusement pas pu être retenue pour intégrer le catalogue officiel Kanto.`;

  const actionText = isChangesRequested
    ? `notre équipe de modération a examiné votre proposition (« ${data.contributionTitle} ») et vous invite à apporter quelques ajustements pour qu'elle puisse être publiée.`
    : `votre proposition (« ${data.contributionTitle} ») n'a malheureusement pas pu être retenue pour intégrer le catalogue officiel Kanto.`;

  const reasonBlock = data.feedbackReason
    ? `\n\nMotif / Remarques de l'équipe :\n« ${data.feedbackReason} »`
    : '';

  const text = `${greetingText}

Nous vous remercions pour votre intérêt pour la culture malgache. Suite à l'examen de votre contribution : ${actionText}${reasonBlock}

Retrouvez les détails et gérez vos contributions directement dans l'application Kanto.

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      ${isChangesRequested ? 'Modifications demandées' : 'Contribution non retenue'}
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      ${greetingHtml} ${actionTextHtml}
    </p>

    ${
      data.feedbackReason
        ? renderQuoteCard({
            label: isChangesRequested
              ? "Consignes de l'équipe"
              : 'Motif de la décision',
            contentHtml: escapeHtml(data.feedbackReason),
          })
        : ''
    }

    ${renderButton({
      text: 'Consulter mes contributions',
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Statut de votre contribution "${data.contributionTitle}"`,
    headerBadge: {
      label: isChangesRequested ? 'Ajustements requis' : 'Modération',
      variant: 'neutral',
    },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 9. Email de notification de sécurité lors d'un changement ou d'un ajout de mot de passe.
 *    Envoyé systématiquement pour alerter l'utilisateur d'une modification sensible.
 */
export interface SecurityChangeEmailData {
  to: string;
  userName?: string;
  action: 'changed' | 'added';
}

export function buildSecurityChangeEmail(
  data: SecurityChangeEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const isAdded = data.action === 'added';

  const subject = isAdded
    ? 'Un mot de passe a été ajouté à votre compte Kanto'
    : 'Votre mot de passe Kanto a été modifié';

  const actionDescription = isAdded
    ? 'Un mot de passe de connexion a été ajouté à votre compte Kanto. Vous pouvez désormais vous connecter avec votre adresse email et ce mot de passe, en plus de votre méthode de connexion habituelle.'
    : "Le mot de passe de votre compte Kanto vient d'être modifié avec succès.";

  const text = `${greetingText}

${actionDescription}

Si vous n'êtes pas à l'origine de cette action, sécurisez immédiatement votre compte en réinitialisant votre mot de passe via l'application Kanto.

Cette notification a été envoyée automatiquement pour votre sécurité.

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      ${isAdded ? 'Mot de passe ajouté à votre compte' : 'Mot de passe modifié'}
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 12px 0;">
      ${greetingHtml}
    </p>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      ${actionDescription}
    </p>

    ${renderNotice({
      title: "Ce n'était pas vous ?",
      content:
        "Sécurisez immédiatement votre compte en réinitialisant votre mot de passe depuis l'application Kanto.",
      variant: 'security',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: isAdded
      ? 'Un mot de passe a été ajouté à votre compte Kanto'
      : "Votre mot de passe Kanto vient d'être modifié",
    headerBadge: { label: 'Sécurité', variant: 'terracotta' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 10. Email de confirmation de suppression définitive de compte (RGPD).
 *     Envoyé immédiatement après l'exécution de la suppression du compte.
 */
export interface AccountDeletionEmailData {
  to: string;
  userName?: string;
  deletedAt?: Date;
}

export function buildAccountDeletionEmail(
  data: AccountDeletionEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const subject = 'Confirmation de suppression de votre compte Kanto';

  const dateStr = (data.deletedAt ?? new Date()).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const text = `${greetingText}

Nous vous confirmons que votre compte Kanto associé à cette adresse email a été définitivement supprimé le ${dateStr}, conformément à votre demande.

Ce qui a été effectué :
- Votre profil personnel, vos identifiants et vos sessions actives ont été définitivement révoqués et supprimés.
- Vos données d'activité personnelle (favoris, historique, progression et amitiés) ont été effacées.
- Conformément aux conditions d'utilisation et à la mission de préservation culturelle de Kanto, les contributions publiques approuvées sont conservées sous forme strictement anonymisée, sans aucun lien vers votre ancienne identité.

Si vous souhaitez utiliser Kanto à l'avenir, vous pourrez créer un nouveau compte à tout moment.

Pour toute question relative à vos données personnelles, vous pouvez contacter notre équipe à : contact@kanto.mg

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Votre compte Kanto a été supprimé
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      ${greetingHtml} votre compte Kanto et vos données personnelles associées ont été définitivement supprimés le <strong>${dateStr}</strong>.
    </p>

    ${renderMetadataTable([
      { label: 'Profil & identifiants', value: 'Supprimés' },
      { label: 'Sessions & jetons', value: 'Révoqués' },
      { label: 'Progression & favoris', value: 'Effacés' },
      { label: 'Contributions publiques', value: 'Anonymisées' },
    ])}

    <p style="font-size: 12.5px; line-height: 19px; color: ${KANTO_COLORS.textFootnote}; margin: 18px 0 0 0;">
      Confirmation au titre du droit à l'effacement (RGPD). Vous pouvez créer un nouveau compte à tout moment.
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader:
      'Confirmation de la suppression définitive de votre compte Kanto',
    headerBadge: { label: 'Confidentialité · RGPD', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

// ============================================================
// 17. Notification de mise en attente de suppression (Rétractation 30 jours)
// ============================================================

export interface AccountPendingDeletionEmailData {
  userName?: string;
  to: string;
  deletionScheduledAt: Date;
}

export function buildAccountPendingDeletionEmail(
  data: AccountPendingDeletionEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const subject = 'Votre compte Kanto sera supprimé dans 30 jours';

  const dateStr = data.deletionScheduledAt.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const text = `${greetingText}

Nous avons bien pris en compte votre demande de suppression de compte Kanto.

Conformément à notre politique de confidentialité, votre compte est désormais désactivé et placé dans une période de rétractation de 30 jours.

La suppression définitive de l'ensemble de vos données personnelles interviendra automatiquement le ${dateStr}.

Vous avez changé d'avis ?
Vous pouvez annuler cette suppression à tout moment avant le ${dateStr} simplement en vous reconnectant à l'application Kanto avec cette adresse email et en choisissant « Réactiver mon compte ».

Sans action de votre part d'ici cette date, vos données personnelles seront définitivement effacées et anonymisées.

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Demande de suppression enregistrée
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      ${greetingHtml} votre compte est désactivé et placé en période de rétractation de 30 jours. La suppression définitive aura lieu le <strong>${dateStr}</strong>.
    </p>

    ${renderNotice({
      title: 'Annuler la suppression',
      content: `Reconnectez-vous simplement à l'application Kanto avant le <strong>${dateStr}</strong> et sélectionnez <strong>« Réactiver mon compte »</strong>.`,
      variant: 'info',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre compte Kanto sera définitivement supprimé dans 30 jours',
    headerBadge: { label: 'Délai de rétractation', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

// ============================================================
// 18. Notification de réactivation de compte
// ============================================================

export interface AccountReactivatedEmailData {
  userName?: string;
  to: string;
}

export function buildAccountReactivatedEmail(
  data: AccountReactivatedEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const subject = 'Votre compte Kanto est à nouveau actif';

  const text = `${greetingText}

Bonne nouvelle ! Votre compte Kanto a été réactivé avec succès.

La demande de suppression en cours a été immédiatement annulée. Vos favoris, votre progression de jeu et vos points sont intacts.

Nous sommes ravis de vous retrouver parmi nous sur Kanto !

Kanto — Lova, Kolontsaina & Tantara Malagasy
https://app-kanto.gastsar.fr`.trim();

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      Compte réactivé
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 16px 0;">
      ${greetingHtml} votre demande de suppression a été annulée. Votre compte et toute votre progression (badges, favoris, amitiés) sont intacts.
    </p>

    <p style="font-size: 12.5px; line-height: 19px; color: ${KANTO_COLORS.textMuted}; margin: 0;">
      Si vous n'êtes pas à l'origine de cette réactivation, modifiez immédiatement votre mot de passe dans l'application.
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre compte Kanto est à nouveau pleinement actif',
    headerBadge: { label: 'Compte actif', variant: 'neutral' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * Notification interne minimale envoyée aux administrateurs lors d'une inscription
 * ou réinscription au programme Bêta (e-mail du testeur masqué pour respecter le RGPD).
 */
export interface BetaTesterAdminAlertEmailData {
  testerId: string;
  maskedEmail: string;
  fullName?: string | null;
  platformLabel: string;
  status: string;
  isReactivated?: boolean;
  registeredAt: string;
  adminBetaUrl: string;
}

export function buildBetaTesterAdminAlertEmail(
  data: BetaTesterAdminAlertEmailData,
): EmailRenderOutput {
  const displayName = data.fullName?.trim() || 'Non renseigné';
  const safeAdminUrl = escapeHtml(data.adminBetaUrl);
  const eventLabel = data.isReactivated
    ? 'Réinscription bêta'
    : 'Nouvelle inscription bêta';

  const subject = `[Bêta Kanto] ${eventLabel} — ${data.platformLabel}`;

  const text = `${eventLabel} — Kanto MG

Un participant vient de ${data.isReactivated ? 'se réinscrire' : "s'inscrire"} au programme bêta depuis app-kanto :

- Nom : ${displayName}
- Adresse (masquée) : ${data.maskedEmail}
- Plateforme(s) : ${data.platformLabel}
- Statut initial : ${data.status}
- Identifiant : ${data.testerId}
- Date : ${data.registeredAt}

Pour des raisons de confidentialité, l'adresse complète chiffrée n'est pas transmise par e-mail.
Consulter et gérer la fiche dans l'administration :
${data.adminBetaUrl}`.trim();

  // renderMetadataTable échappe déjà les labels et valeurs via escapeHtml.
  const metadataItems = [
    { label: 'Événement', value: eventLabel },
    { label: 'Nom', value: displayName },
    { label: 'E-mail (masqué)', value: data.maskedEmail },
    { label: 'Plateforme(s)', value: data.platformLabel },
    { label: 'Statut initial', value: data.status },
    { label: 'Identifiant', value: data.testerId },
    { label: 'Date', value: data.registeredAt },
  ];

  const contentHtml = `
    <h1 style="font-size: 18px; font-weight: 600; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 12px 0; line-height: 25px;">
      ${eventLabel}
    </h1>

    <p style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 18px 0;">
      Un participant vient de ${data.isReactivated ? 'se réinscrire' : "s'inscrire"} au programme bêta depuis <strong>app-kanto</strong>. Par mesure de confidentialité, son adresse complète reste chiffrée dans l'administration.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderButton({
      text: "Ouvrir dans l'administration",
      url: safeAdminUrl,
      variant: 'dark',
      margin: '20px 0 16px 0',
    })}

    <p style="font-size: 12px; line-height: 18px; color: ${KANTO_COLORS.textFootnote}; margin: 0; word-break: break-all;">
      Lien direct : <a href="${safeAdminUrl}" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">${safeAdminUrl}</a>
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `${eventLabel} (${data.platformLabel}) — ${data.maskedEmail}`,
    headerBadge: { label: 'Programme Bêta', variant: 'tanimbary' },
    contentHtml,
    showFooterLinks: false,
  });

  return { subject, html, text };
}
