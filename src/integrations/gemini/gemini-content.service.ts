import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  FALLBACK_BANNER_THEMES,
  FallbackBannerThemeContent,
} from '../../marketing-banners/constants/fallback-banner-themes.constant.js';

export type BannerLanguageMode = 'MG_ONLY' | 'BILINGUAL' | 'FR_ONLY';

/**
 * Structure attendue en sortie de Gemini pour une bannière marketing.
 * Tous les champs sont bilingues (français + malgache).
 */
export interface GeneratedBannerContent {
  badgeFr: string;
  badgeMg: string;
  titleFr: string;
  titleMg: string;
  descriptionFr: string;
  descriptionMg: string;
  ctaFr: string;
  ctaMg: string;
  accentColor: string;
  deepLink: string;
  imageUrl?: string;
}

/**
 * Thèmes possibles pour varier les bannières générées.
 * Chaque thème correspond à un angle marketing différent de l'application Kanto.
 */
const BANNER_THEMES = [
  'apprentissage de la langue malgache (vocabulaire, proverbes)',
  'contes et récits traditionnels malgaches (angano)',
  'culture et patrimoine malgache (musique, danse, fady)',
  'quiz et jeux éducatifs sur Madagascar',
  'engagement communautaire et contributions des utilisateurs',
  'histoire et géographie de Madagascar',
  'kabary et art oratoire malgache',
  'poésie et littérature malgache',
  'défis linguistiques et gamification',
  "découverte des régions et dialectes de l'île",
] as const;

/**
 * Liens profonds disponibles dans l'application Kanto,
 * associés à leur thème pour permettre à Gemini de choisir le bon.
 */
const DEEP_LINKS: Record<string, string> = {
  vocabulaire: '/(tabs)/learn',
  proverbes: '/(tabs)/learn',
  contes: '/(tabs)/explore',
  culture: '/(tabs)/explore',
  quiz: '/(tabs)/play',
  jeux: '/(tabs)/play',
  communauté: '/(tabs)/community',
  contributions: '/(tabs)/community',
  histoire: '/(tabs)/explore',
  géographie: '/(tabs)/explore',
  kabary: '/(tabs)/explore',
  poésie: '/(tabs)/explore',
  défis: '/(tabs)/play',
  gamification: '/(tabs)/play',
  régions: '/(tabs)/explore',
  dialectes: '/(tabs)/learn',
};

@Injectable()
export class GeminiContentService {
  private readonly logger = new Logger(GeminiContentService.name);
  private ai: GoogleGenAI | null = null;

  private readonly model =
    process.env.GEMINI_CONTENT_MODEL?.trim() || 'gemini-3.8-flash';

  private readonly candidateModels: string[] = [
    process.env.GEMINI_CONTENT_MODEL?.trim(),
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
  ].filter((m, i, arr): m is string => Boolean(m) && arr.indexOf(m) === i);

  private static readonly PER_ATTEMPT_TIMEOUT_MS = 18_000;
  private static readonly TOTAL_GENERATION_TIMEOUT_MS = 50_000;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey?.trim()) {
      this.ai = new GoogleGenAI({ apiKey: apiKey.trim() });
      this.logger.log(
        `✅ [GeminiContent] Initialisé avec modèle: "${this.model}"`,
      );
    } else {
      this.logger.warn(
        '⚠️ [GeminiContent] GEMINI_API_KEY non configurée — génération IA désactivée.',
      );
    }
  }

  isConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY?.trim();
  }

  /**
   * Choisit un thème aléatoire parmi la liste pour varier les bannières.
   */
  pickRandomTheme(): string {
    const idx = Math.floor(Math.random() * BANNER_THEMES.length);
    return BANNER_THEMES[idx];
  }

  /**
   * Résout le deepLink le plus pertinent en fonction du thème choisi.
   */
  resolveDeepLink(theme: string): string {
    for (const [keyword, link] of Object.entries(DEEP_LINKS)) {
      if (theme.toLowerCase().includes(keyword)) {
        return link;
      }
    }
    return '/(tabs)/explore';
  }

  /**
   * Retourne un contenu de bannière prédéfini de haute qualité culturelle
   * en cas d'indisponibilité de Gemini (panne réseau, quota, fetch failed).
   */
  getFallbackBannerContent(
    theme: string,
    languageMode: BannerLanguageMode = 'BILINGUAL',
  ): GeneratedBannerContent {
    const cleanTheme = theme.trim().toLowerCase();

    let base: FallbackBannerThemeContent | undefined;

    // 1. Recherche par correspondance exacte ou partielle
    for (const [key, fallback] of Object.entries(FALLBACK_BANNER_THEMES)) {
      if (
        cleanTheme.includes(key.toLowerCase()) ||
        key.toLowerCase().includes(cleanTheme)
      ) {
        base = {
          ...fallback,
          deepLink: fallback.deepLink || this.resolveDeepLink(theme),
        };
        break;
      }
    }

    // 2. Recherche par mot-clé thématique
    if (!base) {
      if (
        cleanTheme.includes('culture') ||
        cleanTheme.includes('musique') ||
        cleanTheme.includes('danse') ||
        cleanTheme.includes('fady')
      ) {
        base =
          FALLBACK_BANNER_THEMES[
            'culture et patrimoine malgache (musique, danse, fady)'
          ];
      } else if (
        cleanTheme.includes('angano') ||
        cleanTheme.includes('conte')
      ) {
        base =
          FALLBACK_BANNER_THEMES[
            'contes et récits traditionnels malgaches (angano)'
          ];
      } else if (
        cleanTheme.includes('proverbe') ||
        cleanTheme.includes('langue')
      ) {
        base =
          FALLBACK_BANNER_THEMES[
            'apprentissage de la langue malgache (vocabulaire, proverbes)'
          ];
      } else {
        base =
          FALLBACK_BANNER_THEMES[
            'culture et patrimoine malgache (musique, danse, fady)'
          ];
      }
    }

    return {
      ...this.applyLanguageMode(base, languageMode),
      imageUrl: undefined,
    };
  }

  /**
   * Génère le contenu d'une bannière marketing via Gemini selon le mode de langue choisi.
   * Respecte un timeout strict (10s par tentative, 20s au total) pour éviter tout blocage
   * et remonte une erreur explicite si le service est indisponible.
   *
   * @param theme - Le thème marketing à utiliser pour la génération
   * @param languageMode - 'MG_ONLY' | 'BILINGUAL' | 'FR_ONLY'
   * @throws Error si la génération échoue, expire ou si le JSON retourné est invalide
   */
  async generateBannerContent(
    theme: string,
    languageMode: BannerLanguageMode = 'BILINGUAL',
  ): Promise<GeneratedBannerContent> {
    if (!this.ai) {
      throw new Error(
        'Service Gemini non initialisé (GEMINI_API_KEY manquante).',
      );
    }

    const prompt = this.buildPrompt(theme, languageMode);
    const deadline =
      Date.now() + GeminiContentService.TOTAL_GENERATION_TIMEOUT_MS;

    this.logger.log(
      `🎨 [GeminiContent] Génération bannière marketing — thème : "${theme}" (${languageMode})`,
    );

    let lastError: unknown;
    let primaryNonNotFoundError: unknown;

    for (const currentModel of this.candidateModels) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 1500) {
        lastError =
          primaryNonNotFoundError ||
          lastError ||
          new Error(
            "Délai d'attente dépassé (50s) lors de l'appel à Gemini AI.",
          );
        break;
      }

      const attemptTimeoutMs = Math.min(
        GeminiContentService.PER_ATTEMPT_TIMEOUT_MS,
        remainingMs,
      );

      try {
        const rawText = await this.callModelWithTimeout(
          currentModel,
          prompt,
          languageMode,
          attemptTimeoutMs,
        );
        return this.parseResponse(rawText, theme, languageMode);
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const cause = (err as any)?.cause?.message || (err as any)?.cause;
        const fullMsg = cause ? `${msg} (cause: ${cause})` : msg;
        const lowerMsg = fullMsg.toLowerCase();

        const isNotFound =
          msg.includes('404') ||
          msg.includes('NOT_FOUND') ||
          lowerMsg.includes('no longer available');

        if (!isNotFound && !primaryNonNotFoundError) {
          primaryNonNotFoundError = err;
        }

        this.logger.warn(
          `⚠️ [GeminiContent] Modèle "${currentModel}" indisponible (${fullMsg}). Passage immédiat au modèle suivant.`,
        );
      }
    }

    throw new Error(
      this.formatGeminiError(primaryNonNotFoundError || lastError),
    );
  }

  private async callModelWithTimeout(
    model: string,
    prompt: string,
    languageMode: BannerLanguageMode,
    timeoutMs: number,
  ): Promise<string> {
    if (!this.ai) {
      throw new Error('Service Gemini non initialisé.');
    }

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(
          new Error(
            `Délai d'attente dépassé (${Math.round(timeoutMs / 1000)}s) sur le modèle "${model}".`,
          ),
        );
      }, timeoutMs);
    });

    try {
      // 1. Utiliser l'API Interactions recommandée par Google lorsque disponible
      if (typeof this.ai.interactions?.create === 'function') {
        try {
          const interaction = await Promise.race([
            this.ai.interactions.create(
              {
                model,
                input: prompt,
                stream: false,
                store: false,
                generation_config: {
                  thinking_level: 'minimal',
                  max_output_tokens: 600,
                },
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: this.buildBannerJsonSchema(languageMode),
                },
              },
              {
                timeout: timeoutMs,
                maxRetries: 0,
                fetchOptions: { signal: controller.signal },
              },
            ),
            timeoutPromise,
          ]);

          const text =
            interaction &&
            typeof interaction === 'object' &&
            'output_text' in interaction &&
            typeof interaction.output_text === 'string'
              ? interaction.output_text
              : '';
          if (text.trim()) {
            return text;
          }
        } catch (interErr: unknown) {
          const interMsg =
            interErr instanceof Error
              ? interErr.message.toLowerCase()
              : typeof interErr === 'string'
                ? interErr.toLowerCase()
                : '';
          const isUnsupportedFormat =
            interMsg.includes('invalid_argument') ||
            interMsg.includes('400') ||
            interMsg.includes('schema');
          // Si le modèle est saturé (503), expiré (504/timeout) ou introuvable (404), propager directement
          // pour basculer sans attendre sur le modèle suivant.
          if (!isUnsupportedFormat) {
            throw interErr;
          }
        }
      }

      // 2. Fallback / exécution directe via models.generateContent (avec thinking MINIMAL)
      const response = await Promise.race([
        this.ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            temperature: 0.85,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            abortSignal: controller.signal,
          },
        }),
        timeoutPromise,
      ]);

      return response.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  private buildBannerJsonSchema(
    languageMode: BannerLanguageMode,
  ): Record<string, unknown> {
    const required =
      languageMode === 'MG_ONLY'
        ? ['badgeMg', 'titleMg', 'descriptionMg', 'ctaMg', 'accentColor']
        : languageMode === 'FR_ONLY'
          ? ['badgeFr', 'titleFr', 'descriptionFr', 'ctaFr', 'accentColor']
          : [
              'badgeFr',
              'badgeMg',
              'titleFr',
              'titleMg',
              'descriptionFr',
              'descriptionMg',
              'ctaFr',
              'ctaMg',
              'accentColor',
            ];

    const properties: Record<string, { type: string }> = {};
    for (const key of required) {
      properties[key] = { type: 'string' };
    }

    return {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    };
  }

  private formatGeminiError(err: unknown): string {
    const rawMsg =
      err instanceof Error ? err.message : typeof err === 'string' ? err : '';
    const rawCause =
      err && typeof err === 'object' && 'cause' in err
        ? (err as { cause?: unknown }).cause
        : undefined;
    const cause =
      rawCause instanceof Error
        ? rawCause.message
        : typeof rawCause === 'string'
          ? rawCause
          : '';
    const combined = `${rawMsg} ${cause}`.toLowerCase();

    if (
      combined.includes('504') ||
      combined.includes('deadline_exceeded') ||
      combined.includes('deadline expired')
    ) {
      return 'Le serveur Gemini a dépassé son délai de réponse (erreur 504 DEADLINE_EXCEEDED). Veuillez réessayer dans un moment.';
    }

    if (
      combined.includes('délai d’attente dépassé') ||
      combined.includes("délai d'attente dépassé") ||
      combined.includes('headers timeout') ||
      combined.includes('etimedout') ||
      combined.includes('aborted') ||
      combined.includes('timeout')
    ) {
      return "Délai d'attente dépassé (50s max) : le service Gemini met trop de temps à répondre.";
    }

    if (
      combined.includes('503') ||
      combined.includes('unavailable') ||
      combined.includes('high demand')
    ) {
      return 'Le modèle Gemini est temporairement surchargé (erreur 503 — indisponibilité passagère). Veuillez réessayer dans un moment.';
    }

    if (combined.includes('429') || combined.includes('resource_exhausted')) {
      return 'Quota de requêtes Gemini temporairement atteint (erreur 429).';
    }

    if (combined.includes('fetch failed') || combined.includes('enotfound')) {
      return 'Connexion réseau impossible vers le service Gemini (fetch failed).';
    }

    return rawMsg || 'Erreur inconnue lors de la génération Gemini.';
  }

  // ─── Privé ─────────────────────────────────────────────────────────────────

  private buildPrompt(
    theme: string,
    languageMode: BannerLanguageMode = 'BILINGUAL',
  ): string {
    if (languageMode === 'MG_ONLY') {
      return `Tu es un expert en marketing culturel et en langue malgache.
Tu dois créer une bannière marketing UNIQUEMENT EN MALGACHE pour l'application mobile Kanto, dédiée à la culture et à la langue malgache.

THÈME DE CETTE BANNIÈRE : ${theme}

Génère un objet JSON STRICT avec exactement ces champs (aucun champ supplémentaire, aucune explication) :

{
  "badgeMg": "Un badge court en malgache (2-3 mots, ex: Vaovao, Fikarohana)",
  "titleMg": "Un titre accrocheur en malgache (max 8 mots)",
  "descriptionMg": "Description engageante en malgache (1-2 phrases, max 100 caractères)",
  "ctaMg": "Texte du bouton d'action en malgache (1-3 mots, ex: Hizaha, Hilalao izao)",
  "accentColor": "Une couleur hexadécimale moderne et vive cohérente avec le thème (ex: #4F46E5, #059669, #D97706)"
}

RÈGLES IMPORTANTES :
- Tous les textes doivent être rédigés EXCLUSIVEMENT en malagasy officiel (IMERINA), naturel et grammaticalement irréprochable. Aucun mot français ni anglais.
- Ne génère aucune image ni URL d'image (le fond visuel utilise le Design System Kanto).
- L'accentColor doit être différente de #F59E0B (déjà utilisée).
- Le ton doit être chaleureux, culturel et engageant.
- Retourne UNIQUEMENT le JSON, sans texte avant ou après.`;
    }

    if (languageMode === 'FR_ONLY') {
      return `Tu es un expert en marketing culturel.
Tu dois créer une bannière marketing UNIQUEMENT EN FRANÇAIS pour l'application mobile Kanto, dédiée à la culture et à la langue malgache.

THÈME DE CETTE BANNIÈRE : ${theme}

Génère un objet JSON STRICT avec exactement ces champs (aucun champ supplémentaire, aucune explication) :

{
  "badgeFr": "Un badge court en français (2-3 mots, ex: Nouveau, Découverte, Défi du jour)",
  "titleFr": "Un titre accrocheur en français (max 8 mots)",
  "descriptionFr": "Description engageante en français (1-2 phrases, max 100 caractères)",
  "ctaFr": "Texte du bouton d'action en français (1-3 mots, ex: Découvrir, Jouer maintenant)",
  "accentColor": "Une couleur hexadécimale moderne et vive cohérente avec le thème (ex: #4F46E5, #059669, #D97706)"
}

RÈGLES IMPORTANTES :
- Tous les textes doivent être rédigés EXCLUSIVEMENT en français clair, soigné et accessible.
- Ne génère aucune image ni URL d'image (le fond visuel utilise le Design System Kanto).
- L'accentColor doit être différente de #F59E0B (déjà utilisée).
- Le ton doit être chaleureux, culturel et engageant.
- Retourne UNIQUEMENT le JSON, sans texte avant ou après.`;
    }

    return `Tu es un expert en marketing culturel et en langue malgache.
Tu dois créer une bannière marketing pour l'application mobile Kanto, dédiée à la culture et à la langue malgache.

THÈME DE CETTE BANNIÈRE : ${theme}

Génère un objet JSON STRICT avec exactement ces champs (aucun champ supplémentaire, aucune explication) :

{
  "badgeFr": "Un badge court (2-3 mots, ex: Nouveau, Découverte, Défi du jour)",
  "badgeMg": "Traduction malgache du badge (2-3 mots)",
  "titleFr": "Un titre accrocheur en français (max 8 mots)",
  "titleMg": "Traduction malgache du titre (max 8 mots)",
  "descriptionFr": "Description engageante en français (1-2 phrases, max 100 caractères)",
  "descriptionMg": "Traduction malgache de la description (1-2 phrases, max 100 caractères)",
  "ctaFr": "Texte du bouton d'action en français (1-3 mots, ex: Découvrir, Jouer maintenant)",
  "ctaMg": "Texte du bouton d'action en malgache (1-3 mots)",
  "accentColor": "Une couleur hexadécimale moderne et vive cohérente avec le thème (ex: #4F46E5, #059669, #D97706)"
}

RÈGLES IMPORTANTES :
- Le texte malgache doit être en malagasy officiel (IMERINA), naturel et correct grammaticalement.
- Évite les anglicismes et les accents étrangers en malgache.
- Ne génère aucune image ni URL d'image (le fond visuel utilise le Design System Kanto).
- L'accentColor doit être différente de #F59E0B (déjà utilisée).
- Le ton doit être chaleureux, culturel et engageant.
- Retourne UNIQUEMENT le JSON, sans texte avant ou après.`;
  }

  private parseResponse(
    rawText: string,
    theme: string,
    languageMode: BannerLanguageMode = 'BILINGUAL',
  ): GeneratedBannerContent {
    // Extraction du bloc JSON (au cas où Gemini ajouterait du texte malgré la consigne)
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(
        `[GeminiContent] Aucun JSON valide dans la réponse Gemini pour le thème "${theme}". Réponse brute : ${rawText.slice(0, 200)}`,
      );
    }

    let parsed: Record<string, string>;
    try {
      parsed = JSON.parse(jsonMatch[0]) as Record<string, string>;
    } catch {
      throw new Error(
        `[GeminiContent] JSON invalide retourné par Gemini pour le thème "${theme}": ${jsonMatch[0].slice(0, 200)}`,
      );
    }

    const required =
      languageMode === 'MG_ONLY'
        ? ['badgeMg', 'titleMg', 'descriptionMg', 'ctaMg', 'accentColor']
        : languageMode === 'FR_ONLY'
          ? ['badgeFr', 'titleFr', 'descriptionFr', 'ctaFr', 'accentColor']
          : [
              'badgeFr',
              'badgeMg',
              'titleFr',
              'titleMg',
              'descriptionFr',
              'descriptionMg',
              'ctaFr',
              'ctaMg',
              'accentColor',
            ];

    const missing = required.filter((f) => !parsed[f]);
    if (missing.length > 0) {
      throw new Error(
        `[GeminiContent] Champs manquants dans la réponse Gemini : ${missing.join(', ')}`,
      );
    }

    const resolved: GeneratedBannerContent = {
      badgeFr: parsed.badgeFr || parsed.badgeMg,
      badgeMg: parsed.badgeMg || parsed.badgeFr,
      titleFr: parsed.titleFr || parsed.titleMg,
      titleMg: parsed.titleMg || parsed.titleFr,
      descriptionFr: parsed.descriptionFr || parsed.descriptionMg,
      descriptionMg: parsed.descriptionMg || parsed.descriptionFr,
      ctaFr: parsed.ctaFr || parsed.ctaMg,
      ctaMg: parsed.ctaMg || parsed.ctaFr,
      accentColor: parsed.accentColor,
      deepLink: this.resolveDeepLink(theme),
    };

    return this.applyLanguageMode(resolved, languageMode);
  }

  private applyLanguageMode(
    content: GeneratedBannerContent,
    languageMode: BannerLanguageMode,
  ): GeneratedBannerContent {
    if (languageMode === 'MG_ONLY') {
      return {
        ...content,
        badgeFr: content.badgeMg,
        titleFr: content.titleMg,
        descriptionFr: content.descriptionMg,
        ctaFr: content.ctaMg,
      };
    }
    if (languageMode === 'FR_ONLY') {
      return {
        ...content,
        badgeMg: content.badgeFr,
        titleMg: content.titleFr,
        descriptionMg: content.descriptionFr,
        ctaMg: content.ctaFr,
      };
    }
    return content;
  }
}
