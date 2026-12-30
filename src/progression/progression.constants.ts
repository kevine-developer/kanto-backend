/**
 * Constantes et règles économiques régissant les XP, niveaux, séries (flammes)
 * et Vola (pièces de monnaie Kanto).
 * Source unique de vérité partagée entre progression, défis, badges et decks UGC.
 */

export interface CoinsEconomyConfig {
  /** Distribution des pièces active ou en pause administrative */
  enabled: boolean;
  /** Multiplicateur appliqué aux gains de montée de niveau */
  levelUpCoinsMultiplier: number;
  /** Bonus de pièces pour 7 jours consécutifs */
  streakBonus7: number;
  /** Bonus de pièces pour 14 jours consécutifs */
  streakBonus14: number;
  /** Bonus de pièces pour 30 jours consécutifs */
  streakBonus30: number;
  /** Taux de conversion XP -> Vola (ex: 1000 XP = 1 Vola) */
  xpPerCoinRatio: number;
  /** [UGC] Plafond journalier de Vola par créateur (défaut : 3 Vola/jour max) */
  ugcDailyCoinsCap: number;
  /** [UGC] Nombre de nouveaux joueurs uniques requis pour déclencher 1 Vola (défaut : 5) */
  ugcPlaysPerCoin: number;
  /** [UGC] Optionnel rétrocompatible */
  ugcCooldownHours?: number;
  /** [UGC] Optionnel rétrocompatible */
  ugcMaxCoinsPerDeck?: number;
}

export const DEFAULT_COINS_ECONOMY_CONFIG: CoinsEconomyConfig = {
  enabled: true,
  levelUpCoinsMultiplier: 1,
  streakBonus7: 1,
  streakBonus14: 2,
  streakBonus30: 5,
  xpPerCoinRatio: 1000,
  ugcDailyCoinsCap: 3,
  ugcPlaysPerCoin: 5,
};

export const REDIS_COINS_CONFIG_KEY = 'system:coins:config';

/** Bonus XP par palier de streak (jours consécutifs), plafonné à 7 (max 35 XP/jour) */
export const STREAK_XP_BONUS = [0, 5, 10, 15, 20, 25, 30, 35] as const;

/** Paliers déclenchant une notification de flamme */
export const STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 60, 90, 180, 365] as const;

/** Garde-fous d'intégrité anti-triche */
export const MAX_SINGLE_SYNC_TX_XP = 500;
export const MAX_SYNC_BATCH_SIZE = 100;
export const MAX_REPLACE_XP = 100_000;
export const MAX_VIRGIN_REPLACE_XP = 300;
export const MAX_VIRGIN_GAME_UNLOCK_INDEX = 20;
export const MAX_REPLACE_COINS = 5_000;
export const MAX_REPLACE_STREAK = 365;
export const MAX_ADMIN_XP_DELTA = 100_000;
export const MAX_READING_ITEM_XP = 3;
export const MAX_DAILY_READING_XP = 30;
export const MAX_STAGE_GAME_XP = 120;
export const MAX_TIMELINE_COMPLETIONS_PER_HOUR = 8;

/** Préfixes de transactions XP devant être strictement uniques par utilisateur */
export const DEDUPABLE_XP_SOURCE_PREFIXES = [
  'reading_time:',
  'ugc_play:',
  'ugc_deck:',
  'ugc_play_royalty:',
  'daily_login:',
  'PLAYER_CHALLENGE_',
  'GAME_DAILY_CHALLENGE:',
  'badge:',
] as const;

export function isDedupableXpSource(source?: string | null): boolean {
  if (!source) return false;
  return DEDUPABLE_XP_SOURCE_PREFIXES.some((prefix) =>
    source.startsWith(prefix),
  );
}

export const LEVEL_THRESHOLDS = [
  { level: 0, minXp: 0 },
  { level: 1, minXp: 200 },
  { level: 2, minXp: 500 },
  { level: 3, minXp: 1000 },
  { level: 4, minXp: 1800 },
  { level: 5, minXp: 3000 },
  { level: 6, minXp: 4800 },
  { level: 7, minXp: 7400 },
  { level: 8, minXp: 11000 },
  { level: 9, minXp: 16000 },
  { level: 10, minXp: 23000 },
] as const;

/**
 * Calcule le niveau à partir de l'XP total (identique au frontend).
 * Gère les niveaux 0 à 10 et la progression infinie au-delà du niveau 10 :
 * - Niv 11 = 23000 + 9000 = 32000
 * - Niv 12 = 32000 + 11000 = 43000
 * - Niv 13 = 43000 + 13000 = 56000
 */
export function calculateLevelFromXp(xp: number): number {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.ceil(xp)) : 0;
  if (safeXp < 200) {
    return 0;
  }

  let currentLevel = 0;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      currentLevel = LEVEL_THRESHOLDS[i].level;
      break;
    }
  }

  if (safeXp >= 23000) {
    let lvl = 10;
    let threshold = 23000;
    let step = 9000;
    while (safeXp >= threshold + step) {
      threshold += step;
      lvl++;
      step += 2000;
    }
    currentLevel = lvl;
  }

  return currentLevel;
}

/**
 * Bonus de pièces lors d'une montée de niveau.
 * Rareté culturelle maximale : progression de 1 à 6 Vola par niveau (plafond 10 × multiplicateur).
 */
export function calculateLevelUpCoins(level: number, multiplier = 1): number {
  if (!Number.isFinite(level) || level <= 0) return 0;
  const safeMultiplier = Number.isFinite(multiplier)
    ? Math.max(0, multiplier)
    : 1;
  const base = Math.min(10, Math.max(1, Math.floor(level / 2) + 1));
  return Math.floor(base * safeMultiplier);
}

/**
 * Calcule le total de Vola octroyé lors du franchissement de niveaux entre previousLevel et newLevel.
 */
export function calculateLevelTransitionCoins(
  previousLevel: number,
  newLevel: number,
  config: CoinsEconomyConfig = DEFAULT_COINS_ECONOMY_CONFIG,
): number {
  if (!config.enabled || newLevel <= previousLevel) return 0;
  let total = 0;
  for (let lvl = Math.max(0, previousLevel) + 1; lvl <= newLevel; lvl++) {
    total += calculateLevelUpCoins(lvl, config.levelUpCoinsMultiplier);
  }
  return total;
}
