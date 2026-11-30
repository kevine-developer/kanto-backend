import { BadRequestException } from '@nestjs/common';

export type SupportedLocale = 'fr' | 'mg';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = [
  'fr',
  'mg',
] as const;
export const DEFAULT_UI_LOCALE: SupportedLocale = 'fr';
export const DEFAULT_CONTENT_LANGUAGES: SupportedLocale[] = ['mg', 'fr'];

export interface AppUiLanguageConfigDto {
  enabledUiLocales: SupportedLocale[];
  defaultUiLocale: SupportedLocale;
  /** Champs conservés pour rétrocompatibilité API */
  fr: boolean;
  mg: boolean;
  activeLanguages: SupportedLocale[];
  defaultLanguage: SupportedLocale;
}

export interface UpdateAppUiLanguageConfigInput {
  enabledUiLocales?: string[];
  defaultUiLocale?: string;
  fr?: boolean;
  mg?: boolean;
  defaultLanguage?: string;
}

export interface ResolvedUiLocaleResult {
  requestedUiLocale: SupportedLocale | null;
  effectiveUiLocale: SupportedLocale;
  wasFallbackApplied: boolean;
}

/**
 * Normalise un code de langue vers 'fr' | 'mg', ou null si absent/invalide.
 */
export function normalizeLocale(value: unknown): SupportedLocale | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().toLowerCase();
  if (
    cleaned === 'fr' ||
    cleaned.startsWith('fr-') ||
    cleaned.startsWith('fr_')
  ) {
    return 'fr';
  }
  if (
    cleaned === 'mg' ||
    cleaned.startsWith('mg-') ||
    cleaned.startsWith('mg_')
  ) {
    return 'mg';
  }
  return null;
}

/**
 * Normalisestrictement une liste de langues UI en rejetant toute valeur inconnue.
 */
export function parseStrictLocalesList(
  values: unknown,
  fieldName: string,
): SupportedLocale[] {
  if (!Array.isArray(values)) {
    throw new BadRequestException(
      `Le champ "${fieldName}" doit être un tableau de langues ('fr' ou 'mg').`,
    );
  }

  const normalized: SupportedLocale[] = [];
  for (const item of values) {
    const loc = normalizeLocale(item);
    if (!loc) {
      throw new BadRequestException(
        `Langue non prise en charge dans "${fieldName}" : "${String(item)}". Valeurs autorisées : 'fr', 'mg'.`,
      );
    }
    if (!normalized.includes(loc)) {
      normalized.push(loc);
    }
  }

  return normalized;
}

/**
 * Normalise la liste des langues préférées pour les contenus (sans jamais dépendre de la config UI).
 */
export function normalizePreferredContentLanguages(
  values: unknown,
): SupportedLocale[] {
  if (!Array.isArray(values) || values.length === 0) {
    return [...DEFAULT_CONTENT_LANGUAGES];
  }

  const normalized: SupportedLocale[] = [];
  for (const item of values) {
    const loc = normalizeLocale(item);
    if (loc && !normalized.includes(loc)) {
      normalized.push(loc);
    }
  }

  return normalized.length > 0 ? normalized : [...DEFAULT_CONTENT_LANGUAGES];
}

/**
 * Résout la langue d'interface effective d'un utilisateur en fonction de la configuration globale.
 * Ordre de priorité strict :
 * 1. Préférence utilisateur si elle est autorisée dans enabledUiLocales
 * 2. defaultUiLocale configuré par l'administrateur si autorisé
 * 3. Première langue active dans enabledUiLocales
 * 4. Repli de sécurité ultime sur 'fr'
 */
export function resolveEffectiveUiLocale(
  preferredUiLocale: unknown,
  config: {
    enabledUiLocales: SupportedLocale[];
    defaultUiLocale: SupportedLocale;
  },
): ResolvedUiLocaleResult {
  const activeLocales =
    config.enabledUiLocales.length > 0
      ? config.enabledUiLocales
      : [DEFAULT_UI_LOCALE];

  const defaultLocale = activeLocales.includes(config.defaultUiLocale)
    ? config.defaultUiLocale
    : activeLocales[0];

  const requested = normalizeLocale(preferredUiLocale);

  if (requested && activeLocales.includes(requested)) {
    return {
      requestedUiLocale: requested,
      effectiveUiLocale: requested,
      wasFallbackApplied: false,
    };
  }

  return {
    requestedUiLocale: requested,
    effectiveUiLocale: defaultLocale,
    wasFallbackApplied: requested !== null,
  };
}

/**
 * Construit un objet de réponse normalisé pour la configuration globale des langues UI.
 */
export function formatAppUiLanguageConfig(
  enabledLocalesInput: unknown,
  defaultLocaleInput: unknown,
): AppUiLanguageConfigDto {
  const parsed: SupportedLocale[] = Array.isArray(enabledLocalesInput)
    ? enabledLocalesInput
        .map((v) => normalizeLocale(v))
        .filter((v): v is SupportedLocale => v !== null)
    : [];

  const uniqueEnabled: SupportedLocale[] = [];
  for (const loc of SUPPORTED_LOCALES) {
    if (parsed.includes(loc) && !uniqueEnabled.includes(loc)) {
      uniqueEnabled.push(loc);
    }
  }

  // Sécurité : au moins une langue UI doit exister en sortie
  if (uniqueEnabled.length === 0) {
    uniqueEnabled.push('fr', 'mg');
  }

  const parsedDefault = normalizeLocale(defaultLocaleInput);
  const defaultUiLocale: SupportedLocale =
    parsedDefault && uniqueEnabled.includes(parsedDefault)
      ? parsedDefault
      : uniqueEnabled[0];

  return {
    enabledUiLocales: uniqueEnabled,
    defaultUiLocale,
    fr: uniqueEnabled.includes('fr'),
    mg: uniqueEnabled.includes('mg'),
    activeLanguages: [...uniqueEnabled],
    defaultLanguage: defaultUiLocale,
  };
}

/**
 * Valide et calcule la nouvelle configuration globale des langues d'interface (UI uniquement).
 * Garantit qu'au moins une langue UI reste active et que defaultUiLocale reste cohérente.
 */
export function buildNextUiLanguageConfig(
  input: UpdateAppUiLanguageConfigInput,
  current: AppUiLanguageConfigDto,
): AppUiLanguageConfigDto {
  let nextFr = current.fr;
  let nextMg = current.mg;

  if (input.enabledUiLocales !== undefined) {
    const strictLocales = parseStrictLocalesList(
      input.enabledUiLocales,
      'enabledUiLocales',
    );
    nextFr = strictLocales.includes('fr');
    nextMg = strictLocales.includes('mg');
  } else {
    if (input.fr !== undefined) nextFr = Boolean(input.fr);
    if (input.mg !== undefined) nextMg = Boolean(input.mg);
  }

  if (!nextFr && !nextMg) {
    throw new BadRequestException(
      "Impossible de désactiver toutes les langues : au moins une langue d'interface ('fr' ou 'mg') doit obligatoirement rester active.",
    );
  }

  const nextEnabled: SupportedLocale[] = [];
  if (nextFr) nextEnabled.push('fr');
  if (nextMg) nextEnabled.push('mg');

  const requestedDefaultRaw =
    input.defaultUiLocale !== undefined
      ? input.defaultUiLocale
      : input.defaultLanguage;

  let nextDefault: SupportedLocale;

  if (requestedDefaultRaw !== undefined) {
    const parsedDefault = normalizeLocale(requestedDefaultRaw);
    if (!parsedDefault) {
      throw new BadRequestException(
        `Langue par défaut invalide : "${String(requestedDefaultRaw)}". Valeurs autorisées : 'fr', 'mg'.`,
      );
    }
    if (!nextEnabled.includes(parsedDefault)) {
      throw new BadRequestException(
        `La langue d'interface par défaut ("${parsedDefault}") doit figurer parmi les langues UI actives.`,
      );
    }
    nextDefault = parsedDefault;
  } else if (nextEnabled.includes(current.defaultUiLocale)) {
    nextDefault = current.defaultUiLocale;
  } else {
    // Repli automatique lorsque la langue par défaut précédente vient d'être désactivée
    nextDefault = nextEnabled[0];
  }

  return formatAppUiLanguageConfig(nextEnabled, nextDefault);
}
