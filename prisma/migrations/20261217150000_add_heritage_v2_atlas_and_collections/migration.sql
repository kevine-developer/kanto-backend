-- CreateEnum
CREATE TYPE "HeritagePole" AS ENUM ('HISTORY_KINGDOMS', 'GREAT_FIGURES', 'GEOGRAPHY_HERITAGE', 'SYMBOLS_IDENTITY', 'MYTHS_LEGENDARY');

-- CreateEnum
CREATE TYPE "HeritageDisplayLayout" AS ENUM ('TIMELINE', 'MAP', 'MUSEUM', 'GRID', 'PORTRAIT', 'NARRATIVE');

-- CreateEnum
CREATE TYPE "HeritageEntryType" AS ENUM ('KINGDOM', 'DYNASTY', 'SOVEREIGN', 'HISTORICAL_PLACE', 'PERSONALITY', 'PROVINCE', 'REGION', 'NATURAL_SITE', 'ENDEMIC_SPECIES', 'NATIONAL_SYMBOL', 'CONSTITUTION', 'INSTITUTION', 'HISTORICAL_DATE', 'BANKNOTE', 'PRESIDENT', 'MYTH', 'LEGEND', 'ORAL_TRADITION');

-- CreateEnum
CREATE TYPE "EpistemicStatus" AS ENUM ('HISTORICAL_FACT', 'HISTORICAL_HYPOTHESIS', 'ORAL_TRADITION', 'LEGEND', 'ANCESTRAL_BELIEF');

-- CreateEnum
CREATE TYPE "ContentLocale" AS ENUM ('FR', 'MG');

-- CreateEnum
CREATE TYPE "HeritageTranslationStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "HeritageRelationType" AS ENUM ('PREDECESSOR', 'SUCCESSOR', 'DYNASTY_LINK', 'LOCATED_IN', 'ORIGIN_OF', 'CONTEMPORARY', 'RELATED_CONTE', 'RELATED_THEME');

-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('BOOK', 'ARCHIVE', 'CONSTITUTION', 'LAW', 'ACADEMIC_PAPER', 'ORAL_CORPUS', 'INSTITUTION', 'MUSEUM');

-- CreateEnum
CREATE TYPE "SourceReliabilityTier" AS ENUM ('PRIMARY_OFFICIAL', 'ACADEMIC_VERIFIED', 'CURATED_EDITORIAL', 'ORAL_ARCHIVE');

-- CreateEnum
CREATE TYPE "TargetContentType" AS ENUM ('HERITAGE_ENTRY', 'ITEM', 'CONTE', 'KABARY', 'POESIE', 'RECITATION', 'CITATION', 'LEARNING_LESSON');



ALTER TABLE "civic_quiz_questions" ADD COLUMN     "heritageEntryId" TEXT;

ALTER TABLE "content_reports" ADD COLUMN     "heritageEntryId" TEXT;

ALTER TABLE "favorites" ADD COLUMN     "heritageEntryId" TEXT,
ADD COLUMN     "targetId" TEXT,
ADD COLUMN     "targetType" "TargetContentType";


ALTER TABLE "likes" ADD COLUMN     "heritageEntryId" TEXT;

ALTER TABLE "regions" ADD COLUMN     "areaKm2" INTEGER,
ADD COLUMN     "code" TEXT,
ADD COLUMN     "districts" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "orderIndex" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "provinceCode" TEXT,
ADD COLUMN     "provinceName" TEXT,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "svgRegionId" TEXT;

ALTER TABLE "riddle_questions" ADD COLUMN     "heritageEntryId" TEXT;

ALTER TABLE "true_false_questions" ADD COLUMN     "heritageEntryId" TEXT;

ALTER TABLE "view_histories" ADD COLUMN     "heritageEntryId" TEXT,
ADD COLUMN     "targetId" TEXT,
ADD COLUMN     "targetType" "TargetContentType";



-- CreateTable
CREATE TABLE "heritage_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "pole" "HeritagePole" NOT NULL,
    "parentId" TEXT,
    "titleFr" TEXT NOT NULL,
    "titleMg" TEXT NOT NULL,
    "subtitleFr" TEXT,
    "subtitleMg" TEXT,
    "descriptionFr" TEXT,
    "descriptionMg" TEXT,
    "icon" TEXT,
    "accentColor" TEXT,
    "coverImageUrl" TEXT,
    "defaultLayout" "HeritageDisplayLayout" NOT NULL DEFAULT 'GRID',
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "heritage_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "heritage_entries" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "entryType" "HeritageEntryType" NOT NULL,
    "epistemicStatus" "EpistemicStatus" NOT NULL DEFAULT 'HISTORICAL_FACT',
    "era" TEXT,
    "startYear" INTEGER,
    "endYear" INTEGER,
    "displayPeriod" TEXT,
    "regionId" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "imageUrl" TEXT,
    "imageUrlVerso" TEXT,
    "imageCredit" TEXT,
    "imageLicense" TEXT,
    "audioUrl" TEXT,
    "authorId" TEXT,
    "linkedConteId" TEXT,
    "legacySourceTable" TEXT,
    "legacySourceId" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "likesCount" INTEGER NOT NULL DEFAULT 0,
    "shareCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "heritage_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "heritage_entry_translations" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "locale" "ContentLocale" NOT NULL,
    "status" "HeritageTranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "summary" TEXT NOT NULL,
    "sections" JSONB NOT NULL DEFAULT '[]',
    "keyFacts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "epistemicNote" TEXT,
    "publishedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "heritage_entry_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sources" (
    "id" TEXT NOT NULL,
    "code" TEXT,
    "title" TEXT NOT NULL,
    "authorOrOrg" TEXT NOT NULL,
    "publicationYear" INTEGER,
    "sourceType" "SourceType" NOT NULL DEFAULT 'ACADEMIC_PAPER',
    "reliabilityTier" "SourceReliabilityTier" NOT NULL DEFAULT 'ACADEMIC_VERIFIED',
    "url" TEXT,
    "isbnOrRef" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "heritage_entry_sources" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "citationDetail" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "heritage_entry_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "heritage_relations" (
    "id" TEXT NOT NULL,
    "fromEntryId" TEXT NOT NULL,
    "toEntryId" TEXT NOT NULL,
    "relationType" "HeritageRelationType" NOT NULL,
    "labelFr" TEXT,
    "labelMg" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "heritage_relations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "heritage_learning_links" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "noteFr" TEXT,
    "noteMg" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "heritage_learning_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_collections" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "shareSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_collection_items" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "targetType" "TargetContentType" NOT NULL,
    "targetId" TEXT NOT NULL,
    "heritageEntryId" TEXT,
    "note" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_collection_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "heritage_categories_slug_key" ON "heritage_categories"("slug");

-- CreateIndex
CREATE INDEX "heritage_categories_pole_isActive_orderIndex_idx" ON "heritage_categories"("pole", "isActive", "orderIndex");

-- CreateIndex
CREATE INDEX "heritage_categories_parentId_idx" ON "heritage_categories"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "heritage_entries_slug_key" ON "heritage_entries"("slug");

-- CreateIndex
CREATE INDEX "heritage_entries_categoryId_orderIndex_idx" ON "heritage_entries"("categoryId", "orderIndex");

-- CreateIndex
CREATE INDEX "heritage_entries_entryType_epistemicStatus_idx" ON "heritage_entries"("entryType", "epistemicStatus");

-- CreateIndex
CREATE INDEX "heritage_entries_startYear_endYear_idx" ON "heritage_entries"("startYear", "endYear");

-- CreateIndex
CREATE INDEX "heritage_entries_regionId_idx" ON "heritage_entries"("regionId");

-- CreateIndex
CREATE INDEX "heritage_entries_authorId_idx" ON "heritage_entries"("authorId");

-- CreateIndex
CREATE INDEX "heritage_entries_linkedConteId_idx" ON "heritage_entries"("linkedConteId");

-- CreateIndex
CREATE INDEX "heritage_entries_isFeatured_idx" ON "heritage_entries"("isFeatured");

-- CreateIndex
CREATE UNIQUE INDEX "heritage_entries_legacySourceTable_legacySourceId_key" ON "heritage_entries"("legacySourceTable", "legacySourceId");

-- CreateIndex
CREATE INDEX "heritage_entry_translations_locale_status_idx" ON "heritage_entry_translations"("locale", "status");

-- CreateIndex
CREATE INDEX "heritage_entry_translations_title_idx" ON "heritage_entry_translations"("title");

-- CreateIndex
CREATE UNIQUE INDEX "heritage_entry_translations_entryId_locale_key" ON "heritage_entry_translations"("entryId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "sources_code_key" ON "sources"("code");

-- CreateIndex
CREATE INDEX "sources_sourceType_reliabilityTier_idx" ON "sources"("sourceType", "reliabilityTier");

-- CreateIndex
CREATE INDEX "heritage_entry_sources_entryId_idx" ON "heritage_entry_sources"("entryId");

-- CreateIndex
CREATE INDEX "heritage_entry_sources_sourceId_idx" ON "heritage_entry_sources"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "heritage_entry_sources_entryId_sourceId_key" ON "heritage_entry_sources"("entryId", "sourceId");

-- CreateIndex
CREATE INDEX "heritage_relations_fromEntryId_idx" ON "heritage_relations"("fromEntryId");

-- CreateIndex
CREATE INDEX "heritage_relations_toEntryId_idx" ON "heritage_relations"("toEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "heritage_relations_fromEntryId_toEntryId_relationType_key" ON "heritage_relations"("fromEntryId", "toEntryId", "relationType");

-- CreateIndex
CREATE INDEX "heritage_learning_links_entryId_idx" ON "heritage_learning_links"("entryId");

-- CreateIndex
CREATE INDEX "heritage_learning_links_lessonId_idx" ON "heritage_learning_links"("lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "heritage_learning_links_entryId_lessonId_key" ON "heritage_learning_links"("entryId", "lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "user_collections_shareSlug_key" ON "user_collections"("shareSlug");

-- CreateIndex
CREATE INDEX "user_collections_userId_createdAt_idx" ON "user_collections"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "user_collection_items_collectionId_orderIndex_idx" ON "user_collection_items"("collectionId", "orderIndex");

-- CreateIndex
CREATE INDEX "user_collection_items_heritageEntryId_idx" ON "user_collection_items"("heritageEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "user_collection_items_collectionId_targetType_targetId_key" ON "user_collection_items"("collectionId", "targetType", "targetId");

-- CreateIndex
CREATE INDEX "civic_quiz_questions_heritageEntryId_idx" ON "civic_quiz_questions"("heritageEntryId");

-- CreateIndex
CREATE INDEX "content_reports_heritageEntryId_idx" ON "content_reports"("heritageEntryId");

-- CreateIndex
CREATE INDEX "favorites_targetType_targetId_idx" ON "favorites"("targetType", "targetId");

-- CreateIndex
CREATE UNIQUE INDEX "favorites_userId_heritageEntryId_key" ON "favorites"("userId", "heritageEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "favorites_userId_targetType_targetId_key" ON "favorites"("userId", "targetType", "targetId");

-- CreateIndex
CREATE UNIQUE INDEX "likes_userId_heritageEntryId_key" ON "likes"("userId", "heritageEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "regions_code_key" ON "regions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "regions_slug_key" ON "regions"("slug");

-- CreateIndex
CREATE INDEX "regions_provinceCode_orderIndex_idx" ON "regions"("provinceCode", "orderIndex");

-- CreateIndex
CREATE INDEX "riddle_questions_heritageEntryId_idx" ON "riddle_questions"("heritageEntryId");

-- CreateIndex
CREATE INDEX "true_false_questions_heritageEntryId_idx" ON "true_false_questions"("heritageEntryId");

-- CreateIndex
CREATE INDEX "view_histories_heritageEntryId_idx" ON "view_histories"("heritageEntryId");

-- AddForeignKey
ALTER TABLE "civic_quiz_questions" ADD CONSTRAINT "civic_quiz_questions_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "true_false_questions" ADD CONSTRAINT "true_false_questions_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riddle_questions" ADD CONSTRAINT "riddle_questions_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_categories" ADD CONSTRAINT "heritage_categories_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "heritage_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entries" ADD CONSTRAINT "heritage_entries_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "heritage_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entries" ADD CONSTRAINT "heritage_entries_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entries" ADD CONSTRAINT "heritage_entries_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "authors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entries" ADD CONSTRAINT "heritage_entries_linkedConteId_fkey" FOREIGN KEY ("linkedConteId") REFERENCES "contes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entry_translations" ADD CONSTRAINT "heritage_entry_translations_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entry_sources" ADD CONSTRAINT "heritage_entry_sources_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_entry_sources" ADD CONSTRAINT "heritage_entry_sources_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_relations" ADD CONSTRAINT "heritage_relations_fromEntryId_fkey" FOREIGN KEY ("fromEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_relations" ADD CONSTRAINT "heritage_relations_toEntryId_fkey" FOREIGN KEY ("toEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_learning_links" ADD CONSTRAINT "heritage_learning_links_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage_learning_links" ADD CONSTRAINT "heritage_learning_links_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "learning_lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_collections" ADD CONSTRAINT "user_collections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_collection_items" ADD CONSTRAINT "user_collection_items_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "user_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_collection_items" ADD CONSTRAINT "user_collection_items_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "likes" ADD CONSTRAINT "likes_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "view_histories" ADD CONSTRAINT "view_histories_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_heritageEntryId_fkey" FOREIGN KEY ("heritageEntryId") REFERENCES "heritage_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;


