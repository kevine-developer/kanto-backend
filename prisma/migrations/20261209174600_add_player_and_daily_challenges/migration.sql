-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ChallengeCategory" AS ENUM ('QUIZ', 'RIDDLE', 'TRUE_FALSE', 'CULTURE', 'REVISION', 'GENERAL');

-- CreateTable
CREATE TABLE "challenge_catalog" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "titleFr" TEXT NOT NULL,
    "titleMg" TEXT NOT NULL,
    "descriptionFr" TEXT NOT NULL,
    "descriptionMg" TEXT NOT NULL,
    "category" "ChallengeCategory" NOT NULL,
    "actionType" TEXT NOT NULL,
    "validationRule" JSONB NOT NULL DEFAULT '{}',
    "targetCount" INTEGER NOT NULL DEFAULT 1,
    "xpReward" INTEGER NOT NULL DEFAULT 25,
    "coinsReward" INTEGER NOT NULL DEFAULT 0,
    "durationHours" INTEGER NOT NULL DEFAULT 24,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "challenge_catalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_player_challenges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'AVAILABLE',
    "currentProgress" INTEGER NOT NULL DEFAULT 0,
    "targetCount" INTEGER NOT NULL,
    "xpReward" INTEGER NOT NULL,
    "coinsReward" INTEGER NOT NULL DEFAULT 0,
    "rewardClaimed" BOOLEAN NOT NULL DEFAULT false,
    "assignedDateKey" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Indian/Antananarivo',
    "processedEvents" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_player_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_daily_challenges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Indian/Antananarivo',
    "challengeType" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "titleFr" TEXT NOT NULL,
    "titleMg" TEXT NOT NULL,
    "badgeLabelFr" TEXT NOT NULL,
    "badgeLabelMg" TEXT NOT NULL,
    "promptFr" TEXT NOT NULL,
    "promptMg" TEXT NOT NULL,
    "options" JSONB NOT NULL DEFAULT '[]',
    "correctAnswer" TEXT NOT NULL,
    "correctAnswerIndex" INTEGER,
    "explanationFr" TEXT,
    "explanationMg" TEXT,
    "clue" TEXT,
    "coverImage" TEXT,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'AVAILABLE',
    "attemptsCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "userAnswer" TEXT,
    "isCorrect" BOOLEAN,
    "xpReward" INTEGER NOT NULL DEFAULT 15,
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_daily_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "challenge_catalog_code_key" ON "challenge_catalog"("code");

-- CreateIndex
CREATE INDEX "challenge_catalog_isActive_sortOrder_idx" ON "challenge_catalog"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "challenge_catalog_actionType_idx" ON "challenge_catalog"("actionType");

-- CreateIndex
CREATE INDEX "user_player_challenges_userId_status_idx" ON "user_player_challenges"("userId", "status");

-- CreateIndex
CREATE INDEX "user_player_challenges_userId_assignedDateKey_idx" ON "user_player_challenges"("userId", "assignedDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "user_player_challenges_userId_challengeId_key" ON "user_player_challenges"("userId", "challengeId");

-- CreateIndex
CREATE INDEX "user_daily_challenges_userId_dateKey_idx" ON "user_daily_challenges"("userId", "dateKey" DESC);

-- CreateIndex
CREATE INDEX "user_daily_challenges_userId_status_idx" ON "user_daily_challenges"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_daily_challenges_userId_dateKey_key" ON "user_daily_challenges"("userId", "dateKey");

-- CreateIndex
CREATE UNIQUE INDEX "user_daily_challenges_userId_challengeType_questionId_key" ON "user_daily_challenges"("userId", "challengeType", "questionId");

-- AddForeignKey
ALTER TABLE "user_player_challenges" ADD CONSTRAINT "user_player_challenges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_player_challenges" ADD CONSTRAINT "user_player_challenges_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "challenge_catalog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_daily_challenges" ADD CONSTRAINT "user_daily_challenges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
