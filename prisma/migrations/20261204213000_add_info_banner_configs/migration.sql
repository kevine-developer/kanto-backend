-- ============================================================
-- Migration non destructive : configuration des bandeaux d'information
-- Préserve 100 % des données existantes et initialise la config par défaut.
-- ============================================================

CREATE TABLE IF NOT EXISTS "info_banner_configs" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "globalEnabled" BOOLEAN NOT NULL DEFAULT true,
  "placements" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "info_banner_configs_pkey" PRIMARY KEY ("id")
);

INSERT INTO "info_banner_configs" ("id", "globalEnabled", "placements")
VALUES (
  'default',
  true,
  '{"proverbe":true,"expression":true,"dicton":true,"citation":true,"conte":true,"discours":true,"poesie":true,"recitation":true,"raki-teny":true,"slam":true,"courses:catalog":true,"courses:track":true,"courses:lesson":true}'::jsonb
)
ON CONFLICT ("id") DO NOTHING;
