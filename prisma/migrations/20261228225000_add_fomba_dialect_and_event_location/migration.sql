-- CreateEnum
CREATE TYPE "EventLocationScope" AS ENUM ('MADAGASCAR', 'DIASPORA', 'ONLINE', 'HYBRID');

-- CreateEnum
CREATE TYPE "FombaCategory" AS ENUM ('FAMANGIANA', 'VODIONDRY', 'RAY_AMAN_DRENY', 'POLITESSE', 'TSODRANO', 'HOSPITALITE');

-- AlterTable
ALTER TABLE "contributions" ADD COLUMN     "dialectName" TEXT;

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "city" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "isOnline" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "locationScope" "EventLocationScope";

-- CreateTable
CREATE TABLE "fomba_protocols" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "FombaCategory" NOT NULL,
    "titleFr" TEXT NOT NULL,
    "titleMg" TEXT NOT NULL,
    "subtitleFr" TEXT,
    "subtitleMg" TEXT,
    "contextFr" TEXT NOT NULL,
    "contextMg" TEXT NOT NULL,
    "stepsJson" JSONB NOT NULL,
    "phrasesJson" JSONB NOT NULL,
    "dosFr" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "dosMg" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "avoidsFr" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "avoidsMg" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "regionNotesFr" TEXT,
    "regionNotesMg" TEXT,
    "relatedKabarySlug" TEXT,
    "relatedTrackSlug" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fomba_protocols_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fomba_protocols_slug_key" ON "fomba_protocols"("slug");

-- CreateIndex
CREATE INDEX "fomba_protocols_category_isPublished_idx" ON "fomba_protocols"("category", "isPublished");

-- CreateIndex
CREATE INDEX "fomba_protocols_orderIndex_idx" ON "fomba_protocols"("orderIndex");

-- CreateIndex
CREATE INDEX "contributions_region_idx" ON "contributions"("region");

-- CreateIndex
CREATE INDEX "contributions_dialectName_idx" ON "contributions"("dialectName");

-- CreateIndex
CREATE INDEX "dialect_variants_dialectName_idx" ON "dialect_variants"("dialectName");

-- CreateIndex
CREATE INDEX "events_locationScope_idx" ON "events"("locationScope");

-- CreateIndex
CREATE INDEX "events_country_idx" ON "events"("country");

-- CreateIndex
CREATE INDEX "events_city_idx" ON "events"("city");
