import { BadRequestException } from '@nestjs/common';

export type InfoBannerVariant = 'heritage' | 'courses';
export type InfoBannerGroup = 'heritage' | 'courses';

export interface InfoBannerPlacementDefinition {
  key: string;
  group: InfoBannerGroup;
  variant: InfoBannerVariant;
  labelFr: string;
  labelMg: string;
  screenFr: string;
  defaultEnabled: boolean;
}

export interface InfoBannerPlacementState extends InfoBannerPlacementDefinition {
  enabled: boolean;
}

export interface InfoBannerConfigDto {
  globalEnabled: boolean;
  placements: Record<string, boolean>;
  items: InfoBannerPlacementState[];
  activeCount: number;
  totalCount: number;
}

export interface UpdateInfoBannerConfigInput {
  globalEnabled?: boolean;
  placements?: Record<string, boolean>;
}

/**
 * Catalogue canonique de tous les emplacements mobiles où le bandeau d'information
 * (vérification des textes, traductions et cours) peut être activé ou désactivé.
 */
export const INFO_BANNER_PLACEMENTS: readonly InfoBannerPlacementDefinition[] =
  [
    {
      key: 'proverbe',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Proverbes & Sagesses',
      labelMg: 'Ohabolana',
      screenFr: 'Liste des proverbes',
      defaultEnabled: true,
    },
    {
      key: 'expression',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Expressions imagées',
      labelMg: 'Oha-pitenenana',
      screenFr: 'Liste des expressions',
      defaultEnabled: true,
    },
    {
      key: 'dicton',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Dictons populaires',
      labelMg: 'Fomba fiteny',
      screenFr: 'Liste des dictons',
      defaultEnabled: true,
    },
    {
      key: 'citation',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Citations & Auteurs',
      labelMg: "Tenin'olon-kendry",
      screenFr: 'Liste des citations',
      defaultEnabled: true,
    },
    {
      key: 'conte',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Contes & Légendes',
      labelMg: 'Angano sy Tantara',
      screenFr: 'Liste des contes',
      defaultEnabled: true,
    },
    {
      key: 'discours',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Discours & Kabary',
      labelMg: 'Kabary Malagasy',
      screenFr: 'Liste des discours',
      defaultEnabled: true,
    },
    {
      key: 'poesie',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Poésies & Hainteny',
      labelMg: 'Tononkalo',
      screenFr: 'Liste des poésies',
      defaultEnabled: true,
    },
    {
      key: 'recitation',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Récitations & Éloquence',
      labelMg: 'Tsianjery',
      screenFr: 'Liste des récitations',
      defaultEnabled: true,
    },
    {
      key: 'raki-teny',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Mots Rares & Insolites',
      labelMg: 'Raki-teny Miafina',
      screenFr: 'Dictionnaire Raki-teny',
      defaultEnabled: true,
    },
    {
      key: 'slam',
      group: 'heritage',
      variant: 'heritage',
      labelFr: 'Slam Poésie',
      labelMg: 'Slam Malagasy',
      screenFr: 'Liste des slams',
      defaultEnabled: true,
    },
    {
      key: 'courses:catalog',
      group: 'courses',
      variant: 'courses',
      labelFr: 'Catalogue des cours',
      labelMg: 'Ireo lalam-pianarana',
      screenFr: 'Onglet Apprendre (Catalogue)',
      defaultEnabled: true,
    },
    {
      key: 'courses:track',
      group: 'courses',
      variant: 'courses',
      labelFr: "Fiche d'un parcours",
      labelMg: 'Lalam-pianarana',
      screenFr: "Détail d'un parcours de cours",
      defaultEnabled: true,
    },
    {
      key: 'courses:lesson',
      group: 'courses',
      variant: 'courses',
      labelFr: "Lecture d'une leçon",
      labelMg: "Votoatin'ny lesona",
      screenFr: "Écran de lecture d'une leçon",
      defaultEnabled: true,
    },
  ] as const;

const KNOWN_PLACEMENT_KEYS = new Set(
  INFO_BANNER_PLACEMENTS.map((item) => item.key),
);

export function getDefaultPlacementsMap(
  enabledValue?: boolean,
): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const item of INFO_BANNER_PLACEMENTS) {
    map[item.key] =
      enabledValue !== undefined ? enabledValue : item.defaultEnabled;
  }
  return map;
}

/**
 * Normalise la configuration des bandeaux d'information avec toutes les clés connues.
 */
export function formatInfoBannerConfig(
  globalEnabledInput: unknown,
  placementsInput: unknown,
): InfoBannerConfigDto {
  const globalEnabled =
    typeof globalEnabledInput === 'boolean' ? globalEnabledInput : true;

  const rawPlacements =
    placementsInput &&
    typeof placementsInput === 'object' &&
    !Array.isArray(placementsInput)
      ? (placementsInput as Record<string, unknown>)
      : {};

  const placements: Record<string, boolean> = {};
  for (const def of INFO_BANNER_PLACEMENTS) {
    const rawVal = rawPlacements[def.key];
    placements[def.key] =
      typeof rawVal === 'boolean' ? rawVal : def.defaultEnabled;
  }

  const items: InfoBannerPlacementState[] = INFO_BANNER_PLACEMENTS.map(
    (def) => ({
      ...def,
      enabled: placements[def.key],
    }),
  );

  const activeCount = globalEnabled
    ? items.filter((item) => item.enabled).length
    : 0;

  return {
    globalEnabled,
    placements,
    items,
    activeCount,
    totalCount: INFO_BANNER_PLACEMENTS.length,
  };
}

/**
 * Calcule la prochaine configuration à partir d'une action Admin :
 * - Switch global seul (`globalEnabled` sans `placements`) : active ou désactive tous les emplacements.
 * - Switches individuels (`placements`) : met à jour uniquement les clés fournies et ajuste `globalEnabled`.
 */
export function buildNextInfoBannerConfig(
  input: UpdateInfoBannerConfigInput,
  current: InfoBannerConfigDto,
): InfoBannerConfigDto {
  if (!input || typeof input !== 'object') {
    return current;
  }

  const hasPlacementsUpdate = input.placements !== undefined;

  if (hasPlacementsUpdate) {
    if (
      !input.placements ||
      typeof input.placements !== 'object' ||
      Array.isArray(input.placements)
    ) {
      throw new BadRequestException(
        'Le champ "placements" doit être un objet clé/booléen.',
      );
    }

    const nextPlacements: Record<string, boolean> = {
      ...current.placements,
    };

    for (const [key, val] of Object.entries(input.placements)) {
      if (!KNOWN_PLACEMENT_KEYS.has(key)) {
        throw new BadRequestException(
          `Emplacement de bandeau inconnu : "${key}".`,
        );
      }
      if (typeof val !== 'boolean') {
        throw new BadRequestException(
          `La valeur de l'emplacement "${key}" doit être un booléen.`,
        );
      }
      nextPlacements[key] = val;
    }

    const hasAnyEnabled = Object.values(nextPlacements).some(Boolean);
    const nextGlobalEnabled =
      input.globalEnabled !== undefined ? input.globalEnabled : hasAnyEnabled;

    return formatInfoBannerConfig(nextGlobalEnabled, nextPlacements);
  }

  if (input.globalEnabled !== undefined) {
    const nextGlobal = Boolean(input.globalEnabled);
    return formatInfoBannerConfig(
      nextGlobal,
      getDefaultPlacementsMap(nextGlobal),
    );
  }

  return current;
}
