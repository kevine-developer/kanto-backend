import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { ResendService } from '../../integrations/resend/resend.service.js';
import { maskEmail, decryptEmail } from '../utils/beta-crypto.util.js';
import {
  KANTO_COLORS,
  renderEmailLayout,
  renderButton,
} from '../../integrations/resend/templates/index.js';

/**
 * Supprime tous les emojis natifs d'une chaîne de caractères pour respecter
 * la charte Kanto MG (sobriété patrimoniale, typographie claire et icônes vectorielles).
 */
export function removeNativeEmojis(text: string): string {
  if (!text) return '';
  return text
    .replace(
      /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u{FE0F}|\u{FE0E})/gu,
      '',
    )
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export interface EmailContextVariables {
  userName?: string;
  userEmail?: string;
  platform?: string;
  downloadLink?: string;
  testFlightLink?: string;
  androidTestingLink?: string;
  googleGroupLink?: string;
  appVersion?: string;
  supportEmail?: string;
  unsubscribeLink?: string;
  [key: string]: string | undefined;
}

const BUILTIN_FALLBACK_TEMPLATES: Record<
  string,
  {
    subject: string;
    title: string;
    contentHtml: string;
    buttonText?: string;
    buttonUrl?: string;
    secondaryButtonText?: string;
    secondaryButtonUrl?: string;
    accentColor?: string;
    footerText?: string;
  }
> = {
  CONFIRMATION: {
    subject: 'Bienvenue dans le programme Bêta Kanto MG — Vos étapes d’accès',
    title: 'Votre accès au programme Bêta Kanto MG',
    contentHtml: `<p>Manao ahoana {{userName}},</p>
<p>Votre inscription au programme bêta de <strong>Kanto MG</strong> ({{platform}}) est confirmée. Misaotra betsaka pour votre aide.</p>

<div style="background-color: #F9F8F5; border: 1px solid #E7E4DC; padding: 16px 18px; margin: 18px 0; border-radius: 6px;">
  <div style="font-weight: 600; color: #161614; font-size: 14px; margin-bottom: 10px;">
    Pour iPhone &amp; iPad (Apple iOS)
  </div>
  <ol style="margin: 0; padding-left: 18px; color: #4A4945; line-height: 1.6; font-size: 13.5px;">
    <li style="margin-bottom: 10px;">
      <strong>Étape 1 : Installer Apple TestFlight</strong><br>
      <a href="https://apps.apple.com/app/testflight/id899247664" target="_blank" style="display: inline-block; margin-top: 3px; color: #4A6741; font-weight: 600; text-decoration: underline;">Télécharger TestFlight sur l'App Store &rarr;</a>
    </li>
    <li>
      <strong>Étape 2 : Rejoindre la bêta Kanto MG</strong><br>
      <a href="{{testFlightLink}}" target="_blank" style="display: inline-block; margin-top: 3px; color: #4A6741; font-weight: 600; text-decoration: underline;">Ouvrir l'invitation sur TestFlight &rarr;</a>
    </li>
  </ol>
</div>

<p style="font-size: 13px; color: #75726B; line-height: 1.55;">Pour signaler un bug ou partager une suggestion, répondez simplement à cet e-mail.</p>`,
    buttonText: 'Accéder au portail de téléchargement',
    buttonUrl: 'https://app-kanto.gastsar.fr/#telechargement',
    secondaryButtonText: 'Transmettre un avis ou un bug',
    secondaryButtonUrl: 'https://app-kanto.gastsar.fr/#feedback',
    accentColor: '#4A6741',
    footerText: 'Kanto MG · Une question ? Écrivez à {{supportEmail}}.',
  },
  ALREADY_REGISTERED: {
    subject: 'Vous êtes déjà inscrit au programme Bêta Kanto MG — Vos accès',
    title: 'Votre accès au programme Bêta Kanto MG',
    contentHtml: `<p>Manao ahoana {{userName}},</p>
<p>Cette adresse (<strong>{{userEmail}}</strong>) est déjà enregistrée. Vous faites déjà partie de nos bêta-testeurs officiels ({{platform}}).</p>

<div style="background-color: #F9F8F5; border: 1px solid #E7E4DC; padding: 16px 18px; margin: 18px 0; border-radius: 6px;">
  <div style="font-weight: 600; color: #161614; font-size: 14px; margin-bottom: 10px;">
    Pour iPhone &amp; iPad (Apple iOS)
  </div>
  <ol style="margin: 0; padding-left: 18px; color: #4A4945; line-height: 1.6; font-size: 13.5px;">
    <li style="margin-bottom: 10px;">
      <strong>Étape 1 : Installer Apple TestFlight</strong><br>
      <a href="https://apps.apple.com/app/testflight/id899247664" target="_blank" style="display: inline-block; margin-top: 3px; color: #4A6741; font-weight: 600; text-decoration: underline;">Télécharger TestFlight sur l'App Store &rarr;</a>
    </li>
    <li>
      <strong>Étape 2 : Ouvrir l'invitation TestFlight</strong><br>
      <a href="{{testFlightLink}}" target="_blank" style="display: inline-block; margin-top: 3px; color: #4A6741; font-weight: 600; text-decoration: underline;">Ouvrir le test sur TestFlight &rarr;</a>
    </li>
  </ol>
</div>

<p style="font-size: 13px; color: #75726B; line-height: 1.55;"><strong>Un problème pour accéder aux tests ou une question ?</strong> Contactez l'administrateur à <a href="mailto:{{supportEmail}}" style="color: #4A6741; font-weight: 600; text-decoration: underline;">{{supportEmail}}</a>.</p>`,
    buttonText: 'Accéder au portail de téléchargement',
    buttonUrl: 'https://app-kanto.gastsar.fr/#telechargement',
    secondaryButtonText: 'Contacter l’administrateur',
    secondaryButtonUrl: 'mailto:{{supportEmail}}',
    accentColor: '#4A6741',
    footerText: 'Kanto MG · Une question ? Écrivez à {{supportEmail}}.',
  },
  UNSUBSCRIBE_CONFIRMATION: {
    subject: 'Confirmation de votre désinscription du programme Bêta Kanto MG',
    title: 'Désinscription confirmée',
    contentHtml: `<p>Manao ahoana {{userName}},</p>
<p>Votre retrait du programme bêta de <strong>Kanto MG</strong> a bien été pris en compte : vos accès TestFlight ont été révoqués et votre adresse retirée de nos listes conformément au RGPD.</p>
<p><em>Misaotra betsaka</em> pour votre temps. Vous pourrez nous rejoindre à nouveau à tout moment.</p>`,
    buttonText: 'Rejoindre à nouveau le programme',
    buttonUrl: 'https://app-kanto.gastsar.fr/beta',
    secondaryButtonText: 'Partager une suggestion',
    secondaryButtonUrl: 'https://app-kanto.gastsar.fr/beta?tab=feedback',
    accentColor: '#4A6741',
    footerText: 'Kanto MG · Une question ? Écrivez à {{supportEmail}}.',
  },
};

@Injectable()
export class BetaEmailDispatcherService {
  private readonly logger = new Logger(BetaEmailDispatcherService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly resendService: ResendService,
  ) {}

  /**
   * Envoie un email basé sur un code de modèle administrable (BetaEmailTemplate).
   */
  async sendTemplateEmail(options: {
    to: string;
    templateCode: string;
    variables: EmailContextVariables;
    customSubject?: string;
    customContentHtml?: string;
    bypassSuppression?: boolean;
  }) {
    const {
      templateCode,
      variables,
      customSubject,
      customContentHtml,
      bypassSuppression,
    } = options;

    // Déchiffrement transparent systématique de l'adresse destinataire
    const to = decryptEmail(options.to).trim().toLowerCase();
    if (!to || !to.includes('@')) {
      throw new Error(
        `Adresse e-mail destinataire invalide : ${maskEmail(options.to)}`,
      );
    }

    // 1. Récupération de la configuration globale pour liens par défaut
    const config = await this.prisma.betaAutomationConfig.findFirst();
    const supportEmail = config?.supportEmail || 'contact@kanto.mg';
    const playStoreWebLink =
      config?.playStoreWebLink ||
      'https://play.google.com/apps/testing/com.devengalere.kantomg';
    const playStoreAppLink =
      config?.playStoreAppLink ||
      'https://play.google.com/store/apps/details?id=com.devengalere.kantomg';
    const testFlightLink =
      config?.testFlightPublicLink ||
      'https://testflight.apple.com/join/kantomg';

    // 2. Fusion des variables par défaut
    const mergedVars: Record<string, string> = {
      userName: variables.userName || 'Bêta-testeur',
      userEmail: to,
      platform: variables.platform || 'iOS',
      downloadLink: variables.downloadLink || playStoreAppLink,
      testFlightLink: variables.testFlightLink || testFlightLink,
      androidTestingLink: variables.androidTestingLink || playStoreWebLink,
      googleGroupLink:
        variables.googleGroupLink ||
        'https://groups.google.com/g/communaute-kanto',
      appVersion: variables.appVersion || '0.1.0',
      supportEmail: variables.supportEmail || supportEmail,
      unsubscribeLink:
        variables.unsubscribeLink ||
        `https://app-kanto.gastsar.fr/beta?tab=unsubscribe&email=${encodeURIComponent(to)}`,
      ...Object.fromEntries(
        Object.entries(variables).filter(([, v]) => typeof v === 'string') as [
          string,
          string,
        ][],
      ),
    };

    // 3. Récupération du modèle en base de données
    const tpl = await this.prisma.betaEmailTemplate.findUnique({
      where: { code: templateCode },
    });

    const fallback = BUILTIN_FALLBACK_TEMPLATES[templateCode];

    const subjectRaw =
      customSubject ||
      tpl?.subject ||
      fallback?.subject ||
      'Information Kanto MG Bêta';
    const titleRaw =
      tpl?.title || fallback?.title || 'Programme de Test Kanto MG';
    const contentRawSource =
      customContentHtml ||
      tpl?.contentHtml ||
      fallback?.contentHtml ||
      '<p>Merci pour votre participation au test de Kanto MG.</p>';
    const contentRaw =
      !customContentHtml &&
      (templateCode === 'CONFIRMATION' ||
        templateCode === 'ALREADY_REGISTERED' ||
        templateCode === 'UNSUBSCRIBE_CONFIRMATION')
        ? this.normalizeLegacyBoxes(
            this.stripLegacyAndroidStepsBlock(contentRawSource),
          )
        : this.normalizeLegacyBoxes(contentRawSource);
    const buttonTextRaw = tpl?.buttonText ?? fallback?.buttonText ?? '';
    const buttonUrlRaw = tpl?.buttonUrl ?? fallback?.buttonUrl ?? '';
    const secondaryButtonTextRaw =
      tpl?.secondaryButtonText ?? fallback?.secondaryButtonText ?? '';
    const secondaryButtonUrlRaw =
      tpl?.secondaryButtonUrl ?? fallback?.secondaryButtonUrl ?? '';
    const footerTextRaw =
      tpl?.footerText ||
      fallback?.footerText ||
      'Kanto MG — Le sanctuaire de la culture malgache.';
    const accentColor = tpl?.accentColor || fallback?.accentColor || '#4A6741';
    const senderName = tpl?.senderName || 'Kanto MG • Bêta Test';

    // 4. Remplacement des variables dynamiques {{key}} et épuration stricte des emojis natifs
    const subject = removeNativeEmojis(
      this.interpolate(subjectRaw, mergedVars),
    );
    const title = removeNativeEmojis(this.interpolate(titleRaw, mergedVars));
    const content = removeNativeEmojis(
      this.interpolate(contentRaw, mergedVars),
    );
    const buttonText = removeNativeEmojis(
      this.interpolate(buttonTextRaw, mergedVars),
    );
    const buttonUrl = this.interpolate(buttonUrlRaw, mergedVars);
    const secondaryButtonText = removeNativeEmojis(
      this.interpolate(secondaryButtonTextRaw, mergedVars),
    );
    const secondaryButtonUrl = this.interpolate(
      secondaryButtonUrlRaw,
      mergedVars,
    );
    const footerText = removeNativeEmojis(
      this.interpolate(footerTextRaw, mergedVars),
    );

    // 5. Construction du HTML officiel Kanto Terre & Encre
    const fullHtml = removeNativeEmojis(
      this.buildBrandedEmailHtml({
        title,
        contentHtml: content,
        buttonText,
        buttonUrl,
        secondaryButtonText,
        secondaryButtonUrl,
        footerText,
        accentColor,
        unsubscribeLink: mergedVars.unsubscribeLink,
      }),
    );

    const textContent = removeNativeEmojis(
      `${title}\n\n${this.stripHtml(content)}\n\n${buttonText ? `${buttonText}: ${buttonUrl}\n\n` : ''}${footerText}\n\nPour vous désinscrire : ${mergedVars.unsubscribeLink}`,
    );

    // 6. Expédition via Resend
    try {
      const rawFromEnv = process.env.RESEND_FROM_EMAIL || 'contact@gastsar.fr';
      const emailMatch =
        rawFromEnv.match(/<([^>]+)>/) ||
        rawFromEnv.match(
          /([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
        );
      const pureEmail = emailMatch
        ? emailMatch[1].trim()
        : rawFromEnv.replace(/^["']|["']$/g, '').trim();
      const cleanSenderName = (senderName || 'Kanto MG • Bêta Test')
        .replace(/[<>\r\n]/g, '')
        .trim();
      const from = `"${cleanSenderName}" <${pureEmail}>`;

      await this.resendService.sendEmail({
        to,
        from,
        subject,
        html: fullHtml,
        text: textContent,
        templateType: `BETA_${templateCode}`,
        bypassSuppression,
        metadata: {
          category: 'BETA_TESTING',
          templateCode,
          recipient: to,
        },
      });

      this.logger.log(
        `✉️ [BetaEmail] Modèle "${templateCode}" expédié à ${maskEmail(to)}`,
      );
      return { success: true, subject, to };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `❌ [BetaEmail] Échec envoi "${templateCode}" à ${maskEmail(to)} : ${msg}`,
      );
      throw err;
    }
  }

  /**
   * Supprime d'éventuels blocs d'étapes Android hérités dans les modèles BDD
   * d'inscription / rappel / désinscription (l'inscription email cible désormais iOS TestFlight).
   */
  private stripLegacyAndroidStepsBlock(html: string): string {
    let cleaned = html;
    const markerPattern =
      /<div[^>]*>\s*<div[^>]*>\s*Pour les appareils Android \(Google Play\)/i;

    let match = markerPattern.exec(cleaned);
    while (match) {
      const startIdx = match.index;
      const tagRegex = /<\/?div\b[^>]*>/gi;
      tagRegex.lastIndex = startIdx;

      let depth = 0;
      let endIdx = -1;
      let tagMatch: RegExpExecArray | null;

      while ((tagMatch = tagRegex.exec(cleaned)) !== null) {
        if (tagMatch[0].toLowerCase().startsWith('</div')) {
          depth--;
          if (depth === 0) {
            endIdx = tagMatch.index + tagMatch[0].length;
            break;
          }
        } else {
          depth++;
        }
      }

      if (endIdx === -1) break;
      cleaned = cleaned.slice(0, startIdx) + cleaned.slice(endIdx);
      match = markerPattern.exec(cleaned);
    }

    return cleaned
      .replace(/compte Google Play ou TestFlight/gi, 'accès TestFlight')
      .replace(/\(Google Play et\/ou TestFlight\)/gi, '(Apple TestFlight)')
      .replace(/\(Google Play \/ TestFlight\)/gi, '(Apple TestFlight)');
  }

  /**
   * Supprime les bordures latérales épaisses (border-left) et fonds pastel hérités
   * d'anciens modèles enregistrés en base pour garantir un rendu minimaliste homogène.
   */
  private normalizeLegacyBoxes(html: string): string {
    return html
      .replace(/border-left\s*:\s*[^;"']+;?/gi, '')
      .replace(
        /background-color\s*:\s*#(?:FBF9F5|FDF9F3|F4F7F2|F5F7FA|FDF7F7|FDF2F0|FDF6EB)\s*;?/gi,
        'background-color: #F9F8F5;',
      );
  }

  /**
   * Remplacement récursif des placeholders {{key}}.
   */
  private interpolate(text: string, vars: Record<string, string>): string {
    return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
      return vars[key] !== undefined ? vars[key] : match;
    });
  }

  /**
   * Génère le squelette HTML unifié et minimaliste fidèle au design system Kanto MG.
   */
  public buildBrandedEmailHtml(params: {
    title: string;
    contentHtml: string;
    buttonText?: string;
    buttonUrl?: string;
    secondaryButtonText?: string;
    secondaryButtonUrl?: string;
    footerText?: string;
    accentColor?: string;
    unsubscribeLink?: string;
  }): string {
    const isDanger =
      params.accentColor === '#C0392B' ||
      params.accentColor === KANTO_COLORS.terracotta;
    const primaryVariant = isDanger ? 'terracotta' : 'primary';

    const actionsHtml =
      params.buttonText && params.buttonUrl
        ? `
          <div style="margin-top: 22px;">
            ${renderButton({
              text: params.buttonText,
              url: params.buttonUrl,
              variant: primaryVariant,
              margin: '0 0 10px 0',
            })}
            ${
              params.secondaryButtonText && params.secondaryButtonUrl
                ? renderButton({
                    text: params.secondaryButtonText,
                    url: params.secondaryButtonUrl,
                    variant: 'outline',
                    margin: '0',
                  })
                : ''
            }
          </div>`
        : '';

    const noteFooterHtml =
      params.footerText || params.unsubscribeLink
        ? `<div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid ${KANTO_COLORS.divider}; font-size: 12px; line-height: 18px; color: ${KANTO_COLORS.textFootnote};">
            ${params.footerText ? `<div>${params.footerText}</div>` : ''}
            ${
              params.unsubscribeLink
                ? `<div style="margin-top: 6px;"><a href="${params.unsubscribeLink}" style="color: ${KANTO_COLORS.textMuted}; text-decoration: underline;">Se désinscrire de la bêta</a></div>`
                : ''
            }
          </div>`
        : '';

    const bodyHtml = `
      <h1 style="font-size: 19px; font-weight: 700; color: ${KANTO_COLORS.textPrimary}; margin: 0 0 16px 0; line-height: 26px; letter-spacing: -0.2px;">
        ${params.title}
      </h1>

      <div style="font-size: 14px; line-height: 23px; color: ${KANTO_COLORS.textSecondary};">
        ${params.contentHtml}
      </div>

      ${actionsHtml}
      ${noteFooterHtml}
    `;

    return renderEmailLayout({
      title: params.title,
      preheader: params.title,
      headerBadge: {
        label: 'Programme Bêta',
        variant: isDanger ? 'terracotta' : 'tanimbary',
      },
      contentHtml: bodyHtml,
    });
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>?/gm, '').trim();
  }
}
