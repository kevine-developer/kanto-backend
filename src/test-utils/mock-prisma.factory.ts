import { jest } from '@jest/globals';

/**
 * Factory de mock Prisma réutilisable pour les tests unitaires.
 *
 * Fournit un objet mock complet avec toutes les méthodes des modèles utilisés
 * dans l'application. Chaque méthode est un jest.fn() prêt à être configuré.
 *
 * Usage :
 *   const prismaMock = createPrismaMock();
 *   prismaMock.user.findUnique.mockResolvedValue({ id: '1', name: 'Test' });
 */

export type AsyncMockFn = jest.Mock<(...args: any[]) => Promise<any>>;

export type DeepMockModel = {
  findUnique: AsyncMockFn;
  findMany: AsyncMockFn;
  findFirst: AsyncMockFn;
  create: AsyncMockFn;
  update: AsyncMockFn;
  upsert: AsyncMockFn;
  delete: AsyncMockFn;
  deleteMany: AsyncMockFn;
  count: AsyncMockFn;
  updateMany: AsyncMockFn;
  aggregate: AsyncMockFn;
  groupBy: AsyncMockFn;
};

function createModelMock(): DeepMockModel {
  return {
    findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
    findMany: jest.fn<(...args: any[]) => Promise<any>>(),
    findFirst: jest.fn<(...args: any[]) => Promise<any>>(),
    create: jest.fn<(...args: any[]) => Promise<any>>(),
    update: jest.fn<(...args: any[]) => Promise<any>>(),
    upsert: jest.fn<(...args: any[]) => Promise<any>>(),
    delete: jest.fn<(...args: any[]) => Promise<any>>(),
    deleteMany: jest.fn<(...args: any[]) => Promise<any>>(),
    count: jest.fn<(...args: any[]) => Promise<any>>(),
    updateMany: jest.fn<(...args: any[]) => Promise<any>>(),
    aggregate: jest.fn<(...args: any[]) => Promise<any>>(),
    groupBy: jest.fn<(...args: any[]) => Promise<any>>(),
  };
}

export function createPrismaMock() {
  const mock = {
    // Auth / Users
    user: createModelMock(),
    userBlock: createModelMock(),
    friendship: createModelMock(),
    encouragement: createModelMock(),
    session: createModelMock(),
    account: createModelMock(),

    // Progression
    userProgress: createModelMock(),
    xpTransaction: createModelMock(),
    gameProgression: createModelMock(),

    // Jeux
    riddleQuestion: createModelMock(),
    riddleSession: createModelMock(),
    riddleAnswer: createModelMock(),
    trueFalseQuestion: createModelMock(),
    trueFalseSession: createModelMock(),
    trueFalseAnswer: createModelMock(),
    trueFalseGameProgress: createModelMock(),
    wordPuzzleLevel: createModelMock(),
    wordPuzzleSentence: createModelMock(),
    missingWordLevel: createModelMock(),
    missingWordQuestion: createModelMock(),
    challengeCatalog: createModelMock(),
    userPlayerChallenge: createModelMock(),
    userDailyChallenge: createModelMock(),

    // Contenu culturel
    item: createModelMock(),
    malagasyItem: createModelMock(),
    malagasyItemTheme: createModelMock(),
    dialectVariant: createModelMock(),
    author: createModelMock(),
    citation: createModelMock(),
    citationTheme: createModelMock(),
    conte: createModelMock(),
    kabary: createModelMock(),
    poesie: createModelMock(),
    recitation: createModelMock(),
    civicContent: createModelMock(),
    civicQuizQuestion: createModelMock(),
    civicQuizSession: createModelMock(),
    civicQuizAnswer: createModelMock(),

    // Interactions
    like: createModelMock(),
    favorite: createModelMock(),
    contribution: createModelMock(),

    // Badges
    badge: createModelMock(),
    userBadge: createModelMock(),

    // Leaderboard / Duel / UGC
    duelPlayer: createModelMock(),
    duelSession: createModelMock(),
    duelAnswer: createModelMock(),
    userQuizSet: createModelMock(),
    userQuestion: createModelMock(),

    // Vintana
    vintanaSign: createModelMock(),
    vintanaForecast: createModelMock(),

    // Misc
    theme: createModelMock(),
    lock: createModelMock(),
    moduleLock: createModelMock(),
    appUiLanguageConfig: createModelMock(),
    notification: createModelMock(),
    contributionAuditLog: createModelMock(),
    contentReport: createModelMock(),
    rakiTenyWord: createModelMock(),

    // Transactions Prisma
    $transaction: jest.fn<(...args: any[]) => Promise<any>>(),
    $connect: jest.fn<(...args: any[]) => Promise<any>>(),
    $disconnect: jest.fn<(...args: any[]) => Promise<any>>(),
  };

  mock.$transaction.mockImplementation((fnOrArray: any) => {
    if (typeof fnOrArray === 'function') {
      return fnOrArray(mock);
    }
    return Promise.all(fnOrArray);
  });

  return mock;
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
