import { KANTO_COLORS, escapeHtml } from './common.js';
import { renderEmailLayout } from './email-layout.js';
import {
  renderButton,
  renderGooglePlayBadge,
  renderNotice,
  renderStepCard,
  renderMetadataTable,
  renderQuoteCard,
  renderDirectLink,
} from './components.js';

export interface EmailRenderOutput {
  subject: string;
  html: string;
  text: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  PROVERBE: 'Ohabolana (Proverbe)',
  EXPRESSION: 'Oha-pitenenana (Expression)',
  DICTON: 'Fomba fiteny (Dicton)',
  CITATION: 'Tenin’olon-kendry (Citation)',
  CONTE: 'Angano (Conte traditionnel)',
  KABARY: 'Kabary & Rasavolagna (Art oratoire)',
};

const H1_STYLE = `font-size: 20px; font-weight: 700; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 14px 0; line-height: 27px; letter-spacing: -0.35px;`;
const P_BODY_STYLE = `font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 14px 0;`;
const P_MUTED_STYLE = `font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textMuted}; margin: 0 0 16px 0;`;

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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Réinitialisation de votre mot de passe
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml}
    </p>

    <p class="k-text-secondary" style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 22px 0;">
      Nous avons reçu une demande pour modifier le mot de passe de votre compte sur l'application mobile <strong>Kanto MG</strong>.
    </p>

    ${renderButton({
      text: 'Réinitialiser mon mot de passe',
      url: data.resetUrl,
      variant: 'primary',
      margin: '0 0 22px 0',
    })}

    <p class="k-text-muted" style="${P_MUTED_STYLE}">
      Ce lien est à <strong>usage unique</strong> et expire dans <strong>1 heure</strong>. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer ce message : votre compte demeure protégé.
    </p>

    ${renderDirectLink(data.resetUrl)}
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Accès Administrateur
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml}
    </p>

    <p class="k-text-secondary" style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 22px 0;">
      Une demande de réinitialisation de mot de passe a été enregistrée pour votre compte d'administration <strong>Kanto MG</strong>.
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
        "Ce compte protège des données sensibles. Lien personnel à <strong>usage unique</strong>, valable <strong>1 heure</strong>. Signalez immédiatement cette demande si vous n'en êtes pas l'auteur.",
      variant: 'security',
    })}

    ${renderDirectLink(data.resetUrl)}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: "Lien de sécurité pour l'interface d'administration Kanto MG",
    headerBadge: { label: 'Administration Kanto MG', variant: 'terracotta' },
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
- Kabary & Rasavolagna : Art oratoire et rituels des régions
- Tantara : Repères historiques et figures illustres
- Lalao : Jeux de réflexion et défis culturels

Ouvrez l'application mobile Kanto pour débuter votre parcours :
https://app-kanto.gastsar.fr

Kanto — Lova, Kolontsaina & Tantara Malagasy`.trim();

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      ${greetingHtml}
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      Votre compte <strong>Kanto MG</strong> est actif. Retrouvez la langue, la mémoire et le patrimoine malgaches directement dans l'application :
    </p>

    ${renderMetadataTable([
      { label: 'Angano', value: 'Contes traditionnels narrés' },
      { label: 'Kabary & Rasavolagna', value: 'Art oratoire et rituels des régions' },
      { label: 'Tantara', value: 'Repères historiques de Madagascar' },
      { label: 'Lalao', value: 'Défis linguistiques et jeux culturels' },
    ])}

    ${renderButton({
      text: "Ouvrir l'application Kanto",
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '20px 0 4px 0',
    })}

    ${renderQuoteCard({
      label: 'Ohabolana',
      contentHtml: '« Ny fahaizana no lova tsara indrindra. »',
      italic: true,
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Bienvenue sur Kanto, la mémoire et la culture de Madagascar',
    headerBadge: { label: 'Bienvenue', variant: 'tanimbary' },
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Confirmation de votre adresse e-mail
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml}
    </p>

    <p class="k-text-secondary" style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 22px 0;">
      Merci de rejoindre <strong>Kanto MG</strong>. Confirmez votre adresse e-mail pour finaliser l'activation de votre compte :
    </p>

    ${renderButton({
      text: 'Confirmer mon adresse email',
      url: data.verifyUrl,
      variant: 'primary',
      margin: '0 0 22px 0',
    })}

    <p class="k-text-muted" style="${P_MUTED_STYLE}">
      Ce lien est valable pendant <strong>24 heures</strong>. Si vous n'êtes pas à l'origine de cette inscription, ignorez simplement ce message.
    </p>

    ${renderDirectLink(data.verifyUrl)}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Confirmez votre adresse email pour activer votre compte Kanto',
    headerBadge: { label: 'Vérification', variant: 'tanimbary' },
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

    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre candidature a bien été enregistrée
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      Bonjour <strong>${safeName}</strong>, votre demande pour tester <strong>Kanto MG</strong> sur Android est prise en compte.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderNotice({
      title: 'Prochaine étape',
      content: `Dès que votre compte Google (<code>${escapeHtml(data.to)}</code>) aura été ajouté sur la Google Play Console, vous recevrez un e-mail avec les liens d'activation et d'installation.`,
      variant: 'info',
    })}

    <p class="k-text-muted" style="font-size: 13px; line-height: 20px; color: ${KANTO_COLORS.textMuted}; margin: 18px 0 0 0;">
      Misaotra amin'ny fandraisana anjara — L'équipe Kanto MG
    </p>
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader:
      'Confirmation de votre candidature au test fermé Kanto sur Google Play',
    headerBadge: { label: 'Bêta Google Play', variant: 'ambre' },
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

    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre invitation Google Play est disponible
    </h1>

    <p class="k-text-secondary" style="font-size: 14px; line-height: 22px; color: ${KANTO_COLORS.textSecondary}; margin: 0 0 20px 0;">
      Bonjour <strong>${safeName}</strong>, votre adresse <strong>${safeEmail}</strong> est autorisée pour le test privé de <strong>Kanto MG</strong>. Suivez ces deux étapes dans l'ordre :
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

    ${renderNotice({
      title: 'Si l’application apparaît indisponible',
      content: `Vérifiez que le compte actif dans Google Play est bien <code>${safeEmail}</code>, puis patientez 5 à 10 minutes après l’étape 01.`,
      variant: 'warning',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader:
      'Vos liens d’accès Google Play pour installer la version Bêta de Kanto',
    headerBadge: { label: 'Bêta Android', variant: 'tanimbary' },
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
        content: `Cet avis est enregistré en statut <strong>En attente de validation</strong> (<code>PENDING</code>). Il n’apparaîtra sur <strong>app-kanto.gastsar.fr</strong> qu’après approbation dans <a class="k-link" href="${escapeHtml(adminBaseUrl)}/reviews" target="_blank" rel="noopener noreferrer" style="color: ${KANTO_COLORS.tanimbary}; font-weight: 600; text-decoration: underline;">Kanto Admin &rarr; Avis &amp; Témoignages</a>.`,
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

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Nouveau message reçu depuis l'application
    </h1>

    ${renderMetadataTable(metadataItems)}

    ${renderQuoteCard({
      label: "Message de l'utilisateur",
      contentHtml: escapeHtml(data.message.trim()),
      preserveWhitespace: true,
    })}

    ${moderationNoticeHtml}

    <p class="k-text-muted" style="font-size: 12.5px; line-height: 19px; color: ${KANTO_COLORS.textFootnote}; margin: 0;">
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Messagerie transactionnelle opérationnelle
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      La liaison entre le backend <strong>Kanto MG</strong> et le service <strong>Resend</strong> est active et fonctionnelle.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderNotice({
      title: 'Diagnostic validé',
      content: 'Les e-mails transactionnels, alertes de sécurité et notifications bêta peuvent être expédiés normalement.',
      variant: 'success',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Test de configuration du service de messagerie Kanto',
    headerBadge: { label: 'Supervision système', variant: 'tanimbary' },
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
  const categoryLabel = CATEGORY_LABELS[data.category] || data.category;

  const text = `${greetingText}

Misaotra betsaka ! Votre contribution (« ${data.contributionTitle} ») dans la catégorie ${categoryLabel} a été examinée et approuvée avec succès par l'équipe Kanto.

Elle est désormais consultable par toute la communauté sur l'application Kanto.

Pour saluer votre précieux engagement envers la transmission et la préservation de la culture et de la langue malgache, vous recevez une récompense de +${xpReward} XP !

Retrouvez votre contribution et suivez vos interactions au sein de la communauté directement dans l'application :
https://app-kanto.gastsar.fr

Kanto — Lova, Kolontsaina & Tantara Malagasy`.trim();

  const metadataItems = [
    { label: 'Titre / Extrait', value: data.contributionTitle },
    { label: 'Catégorie', value: categoryLabel },
    { label: 'Statut', value: 'Publié & Validé' },
    { label: 'Récompense attribuée', value: `+${xpReward} XP` },
  ];

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre contribution est en ligne
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre proposition a été validée par notre équipe et ajoutée au patrimoine partagé de <strong>Kanto MG</strong>.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderNotice({
      title: `Misaotra betsaka — +${xpReward} XP crédités`,
      content: 'Votre contribution est désormais accessible à l’ensemble de la communauté dans l’application.',
      variant: 'success',
    })}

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
    headerBadge: { label: 'Communauté', variant: 'tanimbary' },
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
    { label: 'Identifiant', value: data.contributionId, mono: true },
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Vérification de modération requise
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      Une contribution a été placée en attente (<code>PENDING_REVIEW</code>) et nécessite un examen humain avant toute publication.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderButton({
      text: "Examiner dans l'administration",
      url: data.adminReviewUrl,
      variant: 'dark',
      margin: '20px 0 0 0',
    })}

    ${renderDirectLink(data.adminReviewUrl)}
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
  const categoryLabel = CATEGORY_LABELS[data.category] || data.category;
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Proposition bien reçue
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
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
    preheader: `Votre proposition « ${data.contributionTitle} » a bien été reçue par l'équipe Kanto.`,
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
    ? 'Ajustements demandés pour votre contribution — Kanto'
    : 'Mise à jour concernant votre contribution — Kanto';

  const safeTitle = escapeHtml(data.contributionTitle);
  const actionTextHtml = isChangesRequested
    ? `notre équipe de modération a examiné votre proposition (« <strong>${safeTitle}</strong> ») et vous invite à apporter quelques ajustements pour qu'elle puisse être publiée.`
    : `votre proposition (« <strong>${safeTitle}</strong> ») n'a malheureusement pas pu être retenue pour intégrer le catalogue officiel Kanto.`;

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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      ${isChangesRequested ? 'Modifications demandées' : 'Contribution non retenue'}
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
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
      variant: isChangesRequested ? 'primary' : 'outline',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Statut de votre contribution "${data.contributionTitle}"`,
    headerBadge: {
      label: isChangesRequested ? 'Ajustements requis' : 'Modération',
      variant: isChangesRequested ? 'ambre' : 'neutral',
    },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 9. Email de notification de sécurité lors d'un changement ou d'un ajout de mot de passe.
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      ${isAdded ? 'Mot de passe ajouté à votre compte' : 'Mot de passe modifié'}
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml}
    </p>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${actionDescription}
    </p>

    ${renderNotice({
      title: "Ce n'était pas vous ?",
      content:
        "Sécurisez immédiatement votre compte en réinitialisant votre mot de passe depuis l'application Kanto MG.",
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
 * 9b. Email d'alerte de sécurité lors d'une connexion sur un nouvel appareil.
 */
export interface NewDeviceLoginEmailData {
  to: string;
  userName?: string;
  deviceLabel: string;
  platform?: string;
  ipAddress?: string | null;
  loginDateTime: string;
  securityUrl?: string;
}

export function buildNewDeviceLoginEmail(
  data: NewDeviceLoginEmailData,
): EmailRenderOutput {
  const safeName = escapeHtml(data.userName?.trim());
  const greetingHtml = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
  const greetingText = data.userName?.trim()
    ? `Bonjour ${data.userName.trim()},`
    : 'Bonjour,';

  const subject = 'Nouvelle connexion détectée sur votre compte Kanto';
  const safeDevice = escapeHtml(data.deviceLabel);
  const metadataItems: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: 'Appareil', value: data.deviceLabel },
    ...(data.platform ? [{ label: 'Plateforme', value: data.platform }] : []),
    { label: 'Date et heure', value: data.loginDateTime },
    ...(data.ipAddress
      ? [{ label: 'Adresse IP', value: data.ipAddress, mono: true }]
      : []),
  ];

  const textLines = [
    greetingText,
    '',
    'Une connexion à votre compte Kanto MG vient d’être détectée depuis un nouvel appareil :',
    '',
    `- Appareil : ${data.deviceLabel}`,
    ...(data.platform ? [`- Plateforme : ${data.platform}`] : []),
    `- Date et heure : ${data.loginDateTime}`,
    ...(data.ipAddress ? [`- Adresse IP : ${data.ipAddress}`] : []),
    '',
    "S'il s'agit bien de vous, aucune action n'est nécessaire.",
    "Si vous ne reconnaissez pas cette connexion, sécurisez immédiatement votre compte en réinitialisant votre mot de passe depuis l'application Kanto MG.",
    ...(data.securityUrl ? ['', `Accès sécurité : ${data.securityUrl}`] : []),
    '',
    'Kanto — Lova, Kolontsaina & Tantara Malagasy',
    'https://app-kanto.gastsar.fr',
  ];

  const text = textLines.join('\n').trim();

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Nouvelle connexion détectée
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml}
    </p>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      Votre compte Kanto MG vient d'être connecté depuis un appareil encore non reconnu : <strong>${safeDevice}</strong>.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderNotice({
      title: "Ce n'était pas vous ?",
      content:
        "Sécurisez immédiatement votre compte en réinitialisant votre mot de passe depuis l'application Kanto MG. Toutes les autres sessions seront révoquées automatiquement.",
      variant: 'security',
    })}

    ${
      data.securityUrl
        ? renderButton({
            text: 'Sécuriser mon compte',
            url: data.securityUrl,
            variant: 'terracotta',
            margin: '18px 0 0 0',
          })
        : ''
    }
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: `Connexion détectée depuis ${data.deviceLabel}`,
    headerBadge: { label: 'Sécurité', variant: 'terracotta' },
    contentHtml,
  });

  return { subject, html, text };
}

/**
 * 10. Email de confirmation de suppression définitive de compte (RGPD).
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Votre compte Kanto a été supprimé
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre compte <strong>Kanto MG</strong> et vos données personnelles associées ont été définitivement supprimés le <strong>${dateStr}</strong>.
    </p>

    ${renderMetadataTable([
      { label: 'Profil & identifiants', value: 'Supprimés' },
      { label: 'Sessions & jetons', value: 'Révoqués' },
      { label: 'Progression & favoris', value: 'Effacés' },
      { label: 'Contributions publiques', value: 'Anonymisées' },
    ])}

    <p class="k-text-muted" style="font-size: 12.5px; line-height: 19px; color: ${KANTO_COLORS.textFootnote}; margin: 18px 0 0 0;">
      Confirmation au titre du droit à l'effacement (RGPD). Pour toute question : <a class="k-link" href="mailto:contact@kanto.mg" style="color: ${KANTO_COLORS.tanimbary}; text-decoration: underline;">contact@kanto.mg</a>.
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Demande de suppression enregistrée
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre compte est désactivé et placé en période de rétractation de 30 jours.
    </p>

    ${renderMetadataTable([
      { label: 'Statut actuel', value: 'Désactivé (rétractation)' },
      { label: 'Suppression définitive', value: dateStr },
      { label: 'Délai de conservation', value: '30 jours' },
    ])}

    ${renderNotice({
      title: 'Annuler la suppression',
      content: `Reconnectez-vous simplement à l'application Kanto avant le <strong>${dateStr}</strong> et sélectionnez <strong>« Réactiver mon compte »</strong>.`,
      variant: 'warning',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre compte Kanto sera définitivement supprimé dans 30 jours',
    headerBadge: { label: 'Délai de rétractation', variant: 'ambre' },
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
    <h1 class="k-text-primary" style="${H1_STYLE}">
      Compte réactivé
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      ${greetingHtml} votre demande de suppression a été annulée. Votre compte et toute votre progression (points, favoris, amitiés) sont intacts.
    </p>

    ${renderNotice({
      title: 'Sécurité',
      content:
        "Si vous n'êtes pas à l'origine de cette réactivation, modifiez immédiatement votre mot de passe dans l'application Kanto MG.",
      variant: 'info',
    })}

    ${renderButton({
      text: "Ouvrir l'application Kanto",
      url: 'https://app-kanto.gastsar.fr',
      variant: 'primary',
      margin: '20px 0 0 0',
    })}
  `;

  const html = renderEmailLayout({
    title: subject,
    preheader: 'Votre compte Kanto est à nouveau pleinement actif',
    headerBadge: { label: 'Compte actif', variant: 'tanimbary' },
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

  const metadataItems = [
    { label: 'Événement', value: eventLabel },
    { label: 'Nom', value: displayName },
    { label: 'E-mail (masqué)', value: data.maskedEmail, mono: true },
    { label: 'Plateforme(s)', value: data.platformLabel },
    { label: 'Statut initial', value: data.status },
    { label: 'Identifiant', value: data.testerId, mono: true },
    { label: 'Date', value: data.registeredAt },
  ];

  const contentHtml = `
    <h1 class="k-text-primary" style="${H1_STYLE}">
      ${eventLabel}
    </h1>

    <p class="k-text-secondary" style="${P_BODY_STYLE}">
      Un participant vient de ${data.isReactivated ? 'se réinscrire' : "s'inscrire"} au programme bêta depuis <strong>app-kanto</strong>. Par mesure de confidentialité, son adresse complète reste chiffrée dans l'administration.
    </p>

    ${renderMetadataTable(metadataItems)}

    ${renderButton({
      text: "Ouvrir dans l'administration",
      url: data.adminBetaUrl,
      variant: 'dark',
      margin: '20px 0 0 0',
    })}

    ${renderDirectLink(data.adminBetaUrl)}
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
