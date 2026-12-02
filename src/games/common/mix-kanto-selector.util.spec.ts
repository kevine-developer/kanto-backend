import {
  buildMixKantoLevelBuckets,
  interleaveByThemeWithoutClusters,
  resolveMixKantoLevelBucket,
  selectBalancedMixQuestions,
  type MixEligibleQuestion,
} from './mix-kanto-selector.util.js';

function makeQuestions(
  countsByTheme: Record<string, number>,
  options: { difficulty?: string; levelNumber?: number; prefix?: string } = {},
): MixEligibleQuestion[] {
  const result: MixEligibleQuestion[] = [];
  for (const [theme, count] of Object.entries(countsByTheme)) {
    for (let i = 1; i <= count; i++) {
      result.push({
        id: `${options.prefix ?? 'q'}_${theme}_${options.levelNumber ?? 1}_${options.difficulty ?? 'EASY'}_${i}`,
        theme,
        difficulty: options.difficulty ?? 'EASY',
        levelNumber: options.levelNumber ?? 1,
      });
    }
  }
  return result;
}

describe('Mix Kanto Selector — Sélection équilibrée multi-thèmes et isolation des niveaux', () => {
  it('1 & 2. Répartit équitablement 10 questions sur 4 thèmes égaux (3, 3, 2, 2)', () => {
    const level1Questions = makeQuestions({
      CULTURE: 10,
      HISTOIRE: 10,
      GEOGRAPHIE: 10,
      LANGUE: 10,
    });

    const result = selectBalancedMixQuestions({
      eligibleQuestions: level1Questions,
      questionCount: 10,
    });

    expect(result).not.toBeNull();
    expect(result!.selected).toHaveLength(10);

    const counts = Object.values(result!.themeDistribution).sort(
      (a, b) => b - a,
    );
    expect(counts).toEqual([3, 3, 2, 2]);
    expect(Object.keys(result!.themeDistribution)).toHaveLength(4);
  });

  it('3 & 6. Respecte strictement le niveau demandé et la difficulté sans jamais mélanger les paliers', () => {
    const lvl1Easy = makeQuestions(
      { CULTURE: 10, HISTOIRE: 10, GEOGRAPHIE: 10, LANGUE: 10 },
      { difficulty: 'EASY', levelNumber: 1, prefix: 'l1' },
    );
    const lvl2Medium = makeQuestions(
      { CULTURE: 5, HISTOIRE: 5, GEOGRAPHIE: 5, LANGUE: 5 },
      { difficulty: 'MEDIUM', levelNumber: 2, prefix: 'l2' },
    );
    const lvl3HardIncomplete = makeQuestions(
      { CULTURE: 2, HISTOIRE: 3 },
      { difficulty: 'HARD', levelNumber: 3, prefix: 'l3' },
    );

    const corpus = [...lvl1Easy, ...lvl2Medium, ...lvl3HardIncomplete];
    const buckets = buildMixKantoLevelBuckets(corpus, 10);

    // Seuls les niveaux 1 (40) et 2 (20) atteignent 10 questions ; niveau 3 (5) est exclu
    expect(buckets.map((b) => b.levelNumber)).toEqual([1, 2]);

    const bucket1 = resolveMixKantoLevelBucket(corpus, 1, 10)!;
    expect(bucket1).not.toBeNull();
    expect(bucket1.stratumQuestions.every((q) => q.levelNumber === 1)).toBe(
      true,
    );
    expect(bucket1.stratumQuestions.every((q) => q.difficulty === 'EASY')).toBe(
      true,
    );

    const pickedLvl1 = selectBalancedMixQuestions({
      eligibleQuestions: bucket1.stratumQuestions,
      questionCount: 10,
    })!;
    expect(pickedLvl1.selected.every((q) => q.levelNumber === 1)).toBe(true);

    const bucket2 = resolveMixKantoLevelBucket(corpus, 2, 10)!;
    const pickedLvl2 = selectBalancedMixQuestions({
      eligibleQuestions: bucket2.stratumQuestions,
      questionCount: 10,
    })!;
    expect(pickedLvl2.selected.every((q) => q.levelNumber === 2)).toBe(true);
    expect(pickedLvl2.selected.every((q) => q.difficulty === 'MEDIUM')).toBe(
      true,
    );

    // Niveau 3 insuffisant (5 < 10) ne doit JAMAIS être complété avec des questions du niveau 1 ou 2
    expect(resolveMixKantoLevelBucket(corpus, 3, 10)).toBeNull();
  });

  it('4 & 5. Garantit zéro doublon et disloque les séries consécutives par thème', () => {
    const questions = makeQuestions({
      CULTURE: 10,
      HISTOIRE: 10,
      GEOGRAPHIE: 10,
      LANGUE: 10,
    });

    const result = selectBalancedMixQuestions({
      eligibleQuestions: questions,
      questionCount: 10,
    })!;

    const uniqueIds = new Set(result.selected.map((q) => q.id));
    expect(uniqueIds.size).toBe(10);

    // Vérifier qu'on ne forme jamais une mini-série de 3 questions identiques d'affilée
    for (let i = 2; i < result.selected.length; i++) {
      const sameTriplet =
        result.selected[i].theme === result.selected[i - 1].theme &&
        result.selected[i].theme === result.selected[i - 2].theme;
      expect(sameTriplet).toBe(false);
    }

    // Même sur une liste initialement groupée [A,A,A,B,B,B,C,C,D,D], interleave disloque les blocs
    const clustered = [
      ...makeQuestions({ CULTURE: 3, HISTOIRE: 3, GEOGRAPHIE: 2, LANGUE: 2 }),
    ];
    const interleaved = interleaveByThemeWithoutClusters(
      clustered,
      (q) => q.theme,
      () => 0.42,
    );
    let maxRun = 1;
    let run = 1;
    for (let i = 1; i < interleaved.length; i++) {
      run = interleaved[i].theme === interleaved[i - 1].theme ? run + 1 : 1;
      if (run > maxRun) maxRun = run;
    }
    expect(maxRun).toBe(1);
  });

  it('7. Cas B & Cas C : gère les thèmes peu fournis et thèmes vides sans bloquer', () => {
    // Cas B : Culture n'a qu'1 question, Langue 2, Histoire 10, Géographie 10
    const unbalanced = makeQuestions({
      CULTURE: 1,
      HISTOIRE: 10,
      GEOGRAPHIE: 10,
      LANGUE: 2,
      PATRIMOINE: 0, // Cas C : 0 question éligible
    });

    const result = selectBalancedMixQuestions({
      eligibleQuestions: unbalanced,
      questionCount: 10,
    })!;

    expect(result.selected).toHaveLength(10);
    // Culture (1) et Langue (2) ne bloquent pas et sont pleinement exploités
    expect(result.themeDistribution.CULTURE).toBe(1);
    expect(result.themeDistribution.LANGUE).toBe(2);
    // Les 7 places restantes vont à Histoire et Géographie (4 et 3)
    expect(
      result.themeDistribution.HISTOIRE + result.themeDistribution.GEOGRAPHIE,
    ).toBe(7);
    expect(Math.abs(result.themeDistribution.HISTOIRE - result.themeDistribution.GEOGRAPHIE)).toBeLessThanOrEqual(1);
    expect(result.themeDistribution.PATRIMOINE).toBeUndefined();
  });

  it('7b. Cas D : refuse un niveau dont le total éligible est inférieur au quota requis', () => {
    const insufficient = makeQuestions({
      CULTURE: 3,
      HISTOIRE: 3,
      GEOGRAPHIE: 3,
    }); // Total = 9 < 10

    const result = selectBalancedMixQuestions({
      eligibleQuestions: insufficient,
      questionCount: 10,
    });
    expect(result).toBeNull();
  });

  it('8. Une nouvelle partie privilégie les questions inédites et renouvelle la sélection', () => {
    const level1Questions = makeQuestions({
      CULTURE: 10,
      HISTOIRE: 10,
      GEOGRAPHIE: 10,
      LANGUE: 10,
    });

    const game1 = selectBalancedMixQuestions({
      eligibleQuestions: level1Questions,
      questionCount: 10,
      recentlyPlayedIds: [],
    })!;
    const game1Ids = game1.selected.map((q) => q.id);

    // 2e partie en fournissant l'historique de la partie 1
    const game2 = selectBalancedMixQuestions({
      eligibleQuestions: level1Questions,
      questionCount: 10,
      recentlyPlayedIds: game1Ids,
    })!;
    const game2Ids = new Set(game2.selected.map((q) => q.id));

    // Avec 40 questions disponibles pour 10 places, aucune question de game1 ne doit revenir en game2
    const overlap = game1Ids.filter((id) => game2Ids.has(id));
    expect(overlap).toHaveLength(0);
    expect(Object.keys(game2.themeDistribution)).toHaveLength(4);
  });

  it('10. Partitionne proprement un catalogue de type Vrai/Faux (levelNumber=1 partout, 4 difficultés) sans mélange inter-difficultés', () => {
    const easy = makeQuestions(
      { CULT: 20, GEO: 20, HIST: 20, LITT: 20, PROV: 20, GEN: 20 },
      { difficulty: 'EASY', levelNumber: 1, prefix: 'tf' },
    );
    const medium = makeQuestions(
      { CULT: 20, GEO: 20, HIST: 20, LITT: 20, PROV: 20, GEN: 20 },
      { difficulty: 'MEDIUM', levelNumber: 1, prefix: 'tf' },
    );
    const hard = makeQuestions(
      { CULT: 20, GEO: 20, HIST: 20, LITT: 20, PROV: 20, GEN: 20 },
      { difficulty: 'HARD', levelNumber: 1, prefix: 'tf' },
    );

    const allQuestions = [...easy, ...medium, ...hard];
    const buckets = buildMixKantoLevelBuckets(allQuestions, 10);

    // 120 EASY => 12 niveaux EASY (1..12), 120 MEDIUM => niveaux 13..24, 120 HARD => 25..36
    expect(buckets).toHaveLength(36);
    expect(buckets[0].difficulty).toBe('EASY');
    expect(buckets[11].difficulty).toBe('EASY');
    expect(buckets[12].difficulty).toBe('MEDIUM');
    expect(buckets[24].difficulty).toBe('HARD');

    // Chaque bucket individuel possède les 6 thèmes équilibrés
    const themesLvl1 = new Set(buckets[0].questions.map((q) => q.theme));
    expect(themesLvl1.size).toBe(6);

    // Niveau 1 vs Niveau 2 pour un joueur sans historique restent disjoints
    const ids1 = new Set(buckets[0].questions.map((q) => q.id));
    const overlap12 = buckets[1].questions.filter((q) => ids1.has(q.id));
    expect(overlap12).toHaveLength(0);
  });
});
