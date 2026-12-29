/**
 * Clés et préfixes de cache Redis standardisés pour l'application Kanto.
 */
export const CACHE_KEYS = {
  // Items (Proverbes, expressions, dictons)
  ITEMS_LIST_PATTERN: 'kanto:items:*',
  ITEMS_LIST_PREFIX: 'kanto:items:list:',
  ITEMS_DETAIL_PREFIX: 'kanto:items:detail:',

  // Proverbe du jour
  DAILY_PATTERN: 'kanto:daily:*',
  DAILY_CURRENT: 'kanto:daily:current',
  DAILY_ARCHIVE: 'kanto:daily:archive',

  // Citations
  CITATIONS_LIST_PATTERN: 'kanto:citations:*',
  CITATIONS_LIST_PREFIX: 'kanto:citations:list:',
  CITATIONS_DETAIL_PREFIX: 'kanto:citations:detail:',

  // Contes
  CONTES_LIST_PATTERN: 'kanto:contes:*',
  CONTES_LIST_PREFIX: 'kanto:contes:list:',
  CONTES_DETAIL_PREFIX: 'kanto:contes:detail:',

  // Kabary
  KABARY_LIST_PATTERN: 'kanto:kabary:*',
  KABARY_LIST_PREFIX: 'kanto:kabary:list:',
  KABARY_DETAIL_PREFIX: 'kanto:kabary:detail:',

  // Locks (Modules verrouillés)
  LOCKS_ALL: 'kanto:locks:all',
  LOCKS_PUBLIC: 'kanto:locks:public',
  LOCKS_DETAIL_PREFIX: 'kanto:locks:detail:',
  LOCKS_UI_LANGUAGES: 'ui_languages:config',
  LOCKS_INFO_BANNERS: 'info_banners:config',

  // Statut compte utilisateur (AccountStatusGuard)
  USER_STATUS_PATTERN: 'user:status:*',
  USER_STATUS_PREFIX: 'user:status:',

  // Notifications
  NOTIFICATIONS_PREFIX: 'kanto:notifications:',
  NOTIFICATIONS_CATALOG_OVERRIDES: 'notifications:catalog_overrides_v1',

  // Poésies
  POESIES_LIST_PATTERN: 'kanto:poesies:*',
  POESIES_LIST_PREFIX: 'kanto:poesies:list:',
  POESIES_DETAIL_PREFIX: 'kanto:poesies:detail:',

  // Récitations
  RECITATIONS_LIST_PATTERN: 'kanto:recitations:*',
  RECITATIONS_LIST_PREFIX: 'kanto:recitations:list:',
  RECITATIONS_DETAIL_PREFIX: 'kanto:recitations:detail:',

  // Contenus Civiques
  CIVIC_LIST_PATTERN: 'kanto:civic:*',
  CIVIC_LIST_PREFIX: 'kanto:civic:list:',
  CIVIC_DETAIL_PREFIX: 'kanto:civic:detail:',

  // Quiz Civique
  CIVIC_QUIZ_LIST_PATTERN: 'kanto:civic-quiz:*',
  CIVIC_QUIZ_LIST_PREFIX: 'kanto:civic-quiz:list:',
  CIVIC_QUIZ_DETAIL_PREFIX: 'kanto:civic-quiz:detail:',

  // Histoire & Emblèmes
  HISTORY_LIST_PATTERN: 'kanto:history:*',
  HISTORY_LIST_PREFIX: 'kanto:history:list:',
  HISTORY_TIMELINE_CONFIG: 'kanto:history:timeline-config',

  // Vrai ou Faux (Jeux)
  TRUE_FALSE_PATTERN: 'kanto:true-false:*',
  TRUE_FALSE_STATS: 'kanto:true-false:stats',
  TRUE_FALSE_COUNTS: 'kanto:true-false:counts',
  TRUE_FALSE_LIST_PREFIX: 'kanto:true-false:list:',

  // Devinettes (Riddles)
  RIDDLE_PATTERN: 'kanto:riddle:*',
  RIDDLE_QUESTIONS_PREFIX: 'kanto:riddle:questions:',

  // Patrimoine & Atlas Unifié V2
  HERITAGE_V2_PATTERN: 'kanto:heritage-v2:*',
  HERITAGE_V2_POLES: 'kanto:heritage-v2:poles:',
  HERITAGE_V2_LIST_PREFIX: 'kanto:heritage-v2:list:',
  HERITAGE_V2_DETAIL_PREFIX: 'kanto:heritage-v2:detail:',
  HERITAGE_V2_REGIONS: 'kanto:heritage-v2:regions:',
  HERITAGE_V2_DAILY_PREFIX: 'kanto:heritage-v2:daily:',

  // Recherche globale transversale
  SEARCH_GLOBAL_PATTERN: 'kanto:search:*',
  SEARCH_GLOBAL_PREFIX: 'kanto:search:q:',

  // Fomba Malagasy (Savoir-vivre & Protocoles)
  FOMBA_PATTERN: 'kanto:fomba:*',
  FOMBA_LIST_PREFIX: 'kanto:fomba:list:',
  FOMBA_DETAIL_PREFIX: 'kanto:fomba:detail:',

  // Classement joueurs (préfixe versionné conservé pour invalidation immédiate)
  LEADERBOARD_PATTERN: 'leaderboard:cache:*',
  LEADERBOARD_PREFIX: 'leaderboard:cache:v3:',
} as const;

export const CACHE_TTL = {
  LEADERBOARD: 60, // 1 minute pour absorber les pics sans figer le classement
  SHORT: 60 * 5, // 5 minutes
  TEN_MINUTES: 60 * 10, // 10 minutes
  MEDIUM: 60 * 30, // 30 minutes
  LONG: 60 * 60 * 24, // 24 heures
} as const;
