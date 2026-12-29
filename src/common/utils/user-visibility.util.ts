/**
 * Source unique de vérité pour la visibilité publique, la confidentialité
 * et la présentation anonymisée des comptes utilisateurs côté mobile/public.
 *
 * Respecte le principe DRY afin d'éviter toute divergence entre
 * classement, recherche, profils publics, événements, amis, badges et deep links.
 */

export const NON_ADMIN_USER_WHERE = {
  role: { not: 'ADMIN' as const },
} as const;

export const NOT_BANNED_USER_WHERE = {
  OR: [{ banned: null }, { banned: false }],
};

/**
 * Filtre de base pour tout membre éligible à apparaître publiquement (ni admin, ni banni).
 */
export function buildPublicMemberUserWhere() {
  return {
    ...NON_ADMIN_USER_WHERE,
    ...NOT_BANNED_USER_WHERE,
  };
}

/**
 * Filtre pour les classements publics (global et événements) :
 * exclut les admins, les bannis et les membres ayant désactivé `showInLeaderboard`.
 */
export function buildLeaderboardUserWhere() {
  return {
    ...buildPublicMemberUserWhere(),
    showInLeaderboard: true,
  };
}

/**
 * Filtre pour la recherche, les profils publics et les deep links :
 * exclut les admins, les bannis et les membres ayant désactivé `isProfileDiscoverable`.
 */
export function buildDiscoverableUserWhere() {
  return {
    ...buildPublicMemberUserWhere(),
    isProfileDiscoverable: true,
  };
}

/**
 * Masque l'identité d'un utilisateur pour respecter la vie privée (RGPD).
 * Ex : "Jean Dupont" -> "Jean D.", "@jeandupont" -> "@jea***"
 */
export function formatMaskedName(
  name?: string | null,
  username?: string | null,
): string {
  if (username && username.trim()) {
    const u = username.trim().replace(/^@/, '');
    if (u.length <= 3) return `@${u}`;
    return `@${u.slice(0, 3)}***`;
  }
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const firstName = parts[0];
    const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
    return `${firstName} ${lastInitial}.`;
  }
  return 'Membre Kanto';
}

/**
 * Formate un identifiant public cohérent (ex: "@rakoto_jean") avec repli sûr.
 */
export function formatPublicHandle(
  name?: string | null,
  username?: string | null,
): string {
  const cleanUsername = username?.trim();
  if (cleanUsername) {
    return cleanUsername.startsWith('@') ? cleanUsername : `@${cleanUsername}`;
  }
  const cleanName = (name || 'membre_kanto').trim().toLowerCase();
  return `@${cleanName.replace(/\s+/g, '_')}`;
}

/**
 * Retourne la série quotidienne visible selon la préférence `showStreakPublicly`.
 */
export function getVisibleStreakDays(
  streakDays?: number | null,
  showStreakPublicly?: boolean | null,
  isOwner = false,
): number {
  if (!isOwner && showStreakPublicly === false) {
    return 0;
  }
  return streakDays ?? 0;
}
