export type MixDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

export interface MixEligibleQuestion {
  id: string;
  theme: string;
  difficulty?: string | null;
  levelNumber?: number | null;
}

export interface MixLevelBucket<T extends MixEligibleQuestion> {
  levelNumber: number;
  difficulty?: MixDifficulty;
  explicitLevel?: number;
  questions: T[];
  /** Pool complet de la même strate homogène (difficulté/niveau) pour varier lors des replays */
  stratumQuestions: T[];
}

export interface SelectBalancedMixOptions<T extends MixEligibleQuestion> {
  eligibleQuestions: readonly T[];
  questionCount: number;
  recentlyPlayedIds?: readonly string[];
  preferredIds?: readonly string[];
  rng?: () => number;
}

export interface SelectBalancedMixResult<T extends MixEligibleQuestion> {
  selected: T[];
  themeDistribution: Record<string, number>;
}

const DIFFICULTY_ORDER: MixDifficulty[] = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];

const DIFFICULTY_RANK: Record<MixDifficulty, number> = {
  EASY: 1,
  MEDIUM: 2,
  HARD: 3,
  EXPERT: 4,
};

/**
 * Normalise un libellé de thème/catégorie pour l'agrégation équitable.
 */
export function normalizeMixTheme(theme: string | null | undefined): string {
  const clean = (theme ?? '').trim();
  return clean.length > 0 ? clean : 'GENERAL';
}

/**
 * Normalise la difficulté métier d'une question vers les paliers Kanto.
 */
export function normalizeMixDifficulty(
  difficulty: string | null | undefined,
): MixDifficulty {
  const upper = (difficulty ?? 'EASY').trim().toUpperCase();
  if (upper === 'MEDIUM' || upper === 'INTERMEDIATE') return 'MEDIUM';
  if (upper === 'HARD' || upper === 'DIFFICULT') return 'HARD';
  if (upper === 'EXPERT') return 'EXPERT';
  return 'EASY';
}

/**
 * Mélange uniforme Fisher-Yates sans muter le tableau d'entrée.
 */
export function shuffleArrayWithRng<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Mélange aléatoirement la sélection et disloque les clusters thématiques adjacents
 * afin que le joueur ne ressente pas des mini-séries consécutives par thème.
 */
export function interleaveByThemeWithoutClusters<T>(
  items: readonly T[],
  getTheme: (item: T) => string,
  rng: () => number = Math.random,
): T[] {
  if (items.length <= 2) {
    return shuffleArrayWithRng(items, rng);
  }

  const mixed = shuffleArrayWithRng(items, rng);

  // Passe légère anti-adjacence : si i et i-1 partagent le même thème,
  // échanger i avec la première position suivante qui rompt la répétition.
  for (let i = 1; i < mixed.length; i++) {
    const prevTheme = getTheme(mixed[i - 1]);
    const currTheme = getTheme(mixed[i]);
    if (currTheme !== prevTheme) continue;

    let swapIdx = -1;
    for (let j = i + 1; j < mixed.length; j++) {
      const candidateTheme = getTheme(mixed[j]);
      if (candidateTheme !== prevTheme) {
        swapIdx = j;
        break;
      }
    }

    if (swapIdx === -1) {
      for (let j = 0; j < i - 1; j++) {
        const candidateTheme = getTheme(mixed[j]);
        const neighborBefore = j > 0 ? getTheme(mixed[j - 1]) : null;
        const neighborAfter = getTheme(mixed[j + 1]);
        if (
          candidateTheme !== prevTheme &&
          currTheme !== neighborBefore &&
          currTheme !== neighborAfter
        ) {
          swapIdx = j;
          break;
        }
      }
    }

    if (swapIdx !== -1) {
      [mixed[i], mixed[swapIdx]] = [mixed[swapIdx], mixed[i]];
    }
  }

  return mixed;
}

/**
 * Sélectionne `questionCount` questions de manière équilibrée entre tous les thèmes éligibles :
 * - Priorise les questions inédites (absentes de `recentlyPlayedIds`) dans chaque thème,
 *   et classe les déjà jouées de la plus ancienne à la plus récente ;
 * - Répartit équitablement les places par round-robin aléatoire (ex: 4 thèmes x 10 => 3,3,2,2) ;
 * - Adapte automatiquement si un thème possède peu de questions ou 0 question ;
 * - Refuse tout niveau incomplet si le total éligible est inférieur à `questionCount` ;
 * - Garantit zéro doublon et un ordre final aléatoire sans mini-séries thématiques.
 */
export function selectBalancedMixQuestions<T extends MixEligibleQuestion>({
  eligibleQuestions,
  questionCount,
  recentlyPlayedIds = [],
  preferredIds = [],
  rng = Math.random,
}: SelectBalancedMixOptions<T>): SelectBalancedMixResult<T> | null {
  if (questionCount <= 0) {
    return { selected: [], themeDistribution: {} };
  }

  // Déduplication stricte par ID
  const uniqueById = new Map<string, T>();
  for (const q of eligibleQuestions) {
    if (q?.id && !uniqueById.has(q.id)) {
      uniqueById.set(q.id, q);
    }
  }

  const deduped = Array.from(uniqueById.values());
  if (deduped.length < questionCount) {
    return null;
  }

  // Carte de récence : index 0 = la plus récemment jouée -> priorité la plus basse
  const recencyRank = new Map<string, number>();
  recentlyPlayedIds.forEach((id, idx) => {
    if (!recencyRank.has(id)) {
      recencyRank.set(id, idx);
    }
  });
  const preferredSet = new Set(preferredIds);

  // Regroupement par thème non vide (exclut naturellement les thèmes à 0 question)
  const themePools = new Map<string, T[]>();
  for (const q of deduped) {
    const themeKey = normalizeMixTheme(q.theme);
    const list = themePools.get(themeKey) ?? [];
    list.push(q);
    themePools.set(themeKey, list);
  }

  // Tri interne par thème :
  // 1. Inédites appartenant en priorité à la tranche du niveau (si applicable)
  // 2. Autres inédites de la même strate homogène
  // 3. Déjà jouées triées de la plus ancienne à la plus récente
  const orderedThemePools = new Map<string, T[]>();
  for (const [themeKey, pool] of themePools.entries()) {
    const unseenPreferred = pool.filter(
      (q) => !recencyRank.has(q.id) && preferredSet.has(q.id),
    );
    const unseenOther = pool.filter(
      (q) => !recencyRank.has(q.id) && !preferredSet.has(q.id),
    );
    const seen = pool.filter((q) => recencyRank.has(q.id));

    const sortedSeen = [...seen].sort(
      (a, b) => (recencyRank.get(b.id) ?? 0) - (recencyRank.get(a.id) ?? 0),
    );

    orderedThemePools.set(themeKey, [
      ...shuffleArrayWithRng(unseenPreferred, rng),
      ...shuffleArrayWithRng(unseenOther, rng),
      ...sortedSeen,
    ]);
  }

  // Allocation équilibrée par vagues (water-filling) : écart max <= 1 lorsque possible
  const themeKeys = shuffleArrayWithRng(
    Array.from(orderedThemePools.keys()),
    rng,
  );
  const quotas = new Map<string, number>(themeKeys.map((k) => [k, 0]));
  let allocated = 0;

  while (allocated < questionCount) {
    const availableThemes = themeKeys.filter(
      (k) => (quotas.get(k) ?? 0) < (orderedThemePools.get(k)?.length ?? 0),
    );
    if (availableThemes.length === 0) break;

    const remainingNeeded = questionCount - allocated;
    const waveOrder =
      remainingNeeded < availableThemes.length
        ? shuffleArrayWithRng(availableThemes, rng)
        : availableThemes;

    for (const k of waveOrder) {
      if (allocated >= questionCount) break;
      quotas.set(k, (quotas.get(k) ?? 0) + 1);
      allocated += 1;
    }
  }

  if (allocated < questionCount) {
    return null;
  }

  const selected: T[] = [];
  const themeDistribution: Record<string, number> = {};

  for (const k of themeKeys) {
    const quota = quotas.get(k) ?? 0;
    if (quota <= 0) continue;
    const pool = orderedThemePools.get(k) ?? [];
    selected.push(...pool.slice(0, quota));
    themeDistribution[k] = quota;
  }

  const finalOrder = interleaveByThemeWithoutClusters(
    selected,
    (item) => normalizeMixTheme(item.theme),
    rng,
  );

  return {
    selected: finalOrder,
    themeDistribution,
  };
}

/**
 * Partitionne un catalogue Mix Kanto en niveaux complets homogènes sans jamais mélanger :
 * - les niveaux explicites (`levelNumber`), lorsque le corpus utilise `levelNumber > 1`
 *   de manière structurée ;
 * - les niveaux de difficulté (`EASY -> MEDIUM -> HARD -> EXPERT`), lorsque les niveaux
 *   ne sont pas distingués par `levelNumber` (ex: 484 Vrai/Faux avec levelNumber=1 et 4 difficultés).
 *
 * Aucun niveau incomplet (< `questionCount`) n'est créé ni complété avec un autre niveau.
 */
export function buildMixKantoLevelBuckets<T extends MixEligibleQuestion>(
  allPublished: readonly T[],
  questionCount: number = 10,
): MixLevelBucket<T>[] {
  if (allPublished.length === 0 || questionCount <= 0) {
    return [];
  }

  // Détecter si le corpus utilise plusieurs levelNumber de manière structurée
  const byExplicitLevel = new Map<number, T[]>();
  for (const q of allPublished) {
    const lvl = q.levelNumber && q.levelNumber > 0 ? q.levelNumber : 1;
    const list = byExplicitLevel.get(lvl) ?? [];
    list.push(q);
    byExplicitLevel.set(lvl, list);
  }

  const distinctLevels = Array.from(byExplicitLevel.keys()).sort(
    (a, b) => a - b,
  );

  // Vérifier si `levelNumber = 1` regroupe plusieurs strates complètes de difficulté différentes
  // (cas typique d'un ancien seed où 400+ questions EASY/MEDIUM/HARD/EXPERT ont toutes levelNumber=1 par défaut).
  const levelOneItems = byExplicitLevel.get(1) ?? [];
  const levelOneDiffCounts = new Map<MixDifficulty, number>();
  for (const q of levelOneItems) {
    const diff = normalizeMixDifficulty(q.difficulty);
    levelOneDiffCounts.set(diff, (levelOneDiffCounts.get(diff) ?? 0) + 1);
  }
  const fullDiffStrataInLevelOne = DIFFICULTY_ORDER.filter(
    (d) => (levelOneDiffCounts.get(d) ?? 0) >= questionCount,
  );

  const useExplicitLevels =
    distinctLevels.length > 1 && fullDiffStrataInLevelOne.length <= 1;

  if (useExplicitLevels) {
    const buckets: MixLevelBucket<T>[] = [];
    for (const lvlNum of distinctLevels) {
      const lvlQuestions = byExplicitLevel.get(lvlNum) ?? [];
      if (lvlQuestions.length < questionCount) {
        // Cas D : niveau insuffisamment fourni -> ne pas exposer ni compléter ailleurs
        continue;
      }
      buckets.push({
        levelNumber: lvlNum,
        explicitLevel: lvlNum,
        questions: lvlQuestions,
        stratumQuestions: lvlQuestions,
      });
    }
    return buckets;
  }

  // Partitionnement strict par difficulté croissante (EASY -> MEDIUM -> HARD -> EXPERT).
  // Au sein de chaque difficulté homogène, on distribue équitablement par thème entre les
  // tranches complètes de `questionCount` pour garantir l'équilibre ET éviter les répétitions.
  const byDifficulty = new Map<MixDifficulty, T[]>();
  for (const d of DIFFICULTY_ORDER) {
    byDifficulty.set(d, []);
  }
  for (const q of allPublished) {
    const d = normalizeMixDifficulty(q.difficulty);
    byDifficulty.get(d)?.push(q);
  }

  const buckets: MixLevelBucket<T>[] = [];
  let currentLevelNumber = 1;

  for (const diff of DIFFICULTY_ORDER) {
    const diffQuestions = byDifficulty.get(diff) ?? [];
    const completeLevelsForDiff = Math.floor(
      diffQuestions.length / questionCount,
    );
    if (completeLevelsForDiff <= 0) {
      continue;
    }

    // Distribuer toutes les questions de cette difficulté de manière entrelacée par thème
    // afin que chaque sous-lot sliceQuestions[i] soit équilibré multi-thèmes et disjoint.
    const themeBuckets = new Map<string, T[]>();
    for (const q of diffQuestions) {
      const tk = normalizeMixTheme(q.theme);
      const list = themeBuckets.get(tk) ?? [];
      list.push(q);
      themeBuckets.set(tk, list);
    }
    const orderedKeys = Array.from(themeBuckets.keys()).sort();
    for (const tk of orderedKeys) {
      themeBuckets.get(tk)?.sort((a, b) => a.id.localeCompare(b.id));
    }

    const interleavedDiffPool: T[] = [];
    let idxInTheme = 0;
    while (interleavedDiffPool.length < diffQuestions.length) {
      let pushedInRound = false;
      for (const tk of orderedKeys) {
        const list = themeBuckets.get(tk);
        if (list && idxInTheme < list.length) {
          interleavedDiffPool.push(list[idxInTheme]);
          pushedInRound = true;
        }
      }
      if (!pushedInRound) break;
      idxInTheme += 1;
    }

    for (let i = 0; i < completeLevelsForDiff; i++) {
      const start = i * questionCount;
      const sliceQuestions = interleavedDiffPool.slice(
        start,
        start + questionCount,
      );
      buckets.push({
        levelNumber: currentLevelNumber,
        difficulty: diff,
        questions: sliceQuestions,
        stratumQuestions: diffQuestions,
      });
      currentLevelNumber += 1;
    }
  }

  return buckets;
}

/**
 * Résout le pool exact éligible pour un `targetLevelNumber` donné dans Mix Kanto.
 */
export function resolveMixKantoLevelBucket<T extends MixEligibleQuestion>(
  allPublished: readonly T[],
  targetLevelNumber: number,
  questionCount: number = 10,
): MixLevelBucket<T> | null {
  const buckets = buildMixKantoLevelBuckets(allPublished, questionCount);
  return buckets.find((b) => b.levelNumber === targetLevelNumber) ?? null;
}

/**
 * Utilitaire de comparaison de difficulté pour un tri ordonné cohérent.
 */
export function compareMixDifficulty(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  return (
    DIFFICULTY_RANK[normalizeMixDifficulty(a)] -
    DIFFICULTY_RANK[normalizeMixDifficulty(b)]
  );
}
