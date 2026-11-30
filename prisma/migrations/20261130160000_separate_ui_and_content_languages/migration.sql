-- ============================================================
-- Migration non destructive : séparation stricte Langue d'Interface (UI) vs Langue des Contenus
-- Préserve 100 % des utilisateurs et contenus existants.
-- ============================================================

-- 1. Préférences utilisateur distinctes (UI vs Contenus)
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "uiLocale" TEXT DEFAULT 'fr';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "preferredContentLanguages" TEXT[] NOT NULL DEFAULT ARRAY['mg', 'fr']::TEXT[];

-- 2. Configuration globale dédiée aux langues d'interface (UI uniquement)
CREATE TABLE IF NOT EXISTS "app_ui_language_configs" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "enabledUiLocales" TEXT[] NOT NULL DEFAULT ARRAY['fr', 'mg']::TEXT[],
  "defaultUiLocale" TEXT NOT NULL DEFAULT 'fr',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "app_ui_language_configs_pkey" PRIMARY KEY ("id")
);

-- 3. Reprise idempotente de la configuration existante depuis module_locks si présente
DO $$
DECLARE
  fr_active BOOLEAN := TRUE;
  mg_active BOOLEAN := TRUE;
  next_locales TEXT[] := ARRAY[]::TEXT[];
  next_default TEXT := 'fr';
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_locks') THEN
    SELECT COALESCE(BOOL_AND(NOT "isLocked" AND "isVisible"), TRUE)
      INTO fr_active
      FROM "module_locks"
      WHERE "key" = 'language:fr';

    SELECT COALESCE(BOOL_AND(NOT "isLocked" AND "isVisible"), TRUE)
      INTO mg_active
      FROM "module_locks"
      WHERE "key" = 'language:mg';
  END IF;

  IF NOT fr_active AND NOT mg_active THEN
    fr_active := TRUE;
  END IF;

  IF fr_active THEN
    next_locales := array_append(next_locales, 'fr');
  END IF;
  IF mg_active THEN
    next_locales := array_append(next_locales, 'mg');
  END IF;

  IF fr_active THEN
    next_default := 'fr';
  ELSE
    next_default := 'mg';
  END IF;

  INSERT INTO "app_ui_language_configs" ("id", "enabledUiLocales", "defaultUiLocale")
  VALUES ('default', next_locales, next_default)
  ON CONFLICT ("id") DO NOTHING;
END $$;
