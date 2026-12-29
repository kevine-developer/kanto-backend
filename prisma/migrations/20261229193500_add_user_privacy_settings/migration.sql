-- ============================================================
-- Migration non destructive : réglages de confidentialité utilisateur
-- Préserve 100 % des utilisateurs et données existantes (tous TRUE par défaut).
-- ============================================================

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "showInLeaderboard" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS "isProfileDiscoverable" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS "allowFriendRequests" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS "showStreakPublicly" BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS "users_showInLeaderboard_idx" ON "users" ("showInLeaderboard");
CREATE INDEX IF NOT EXISTS "users_isProfileDiscoverable_idx" ON "users" ("isProfileDiscoverable");
