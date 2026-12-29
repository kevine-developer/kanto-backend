import { describe, it, expect } from '@jest/globals';
import {
  buildDiscoverableUserWhere,
  buildLeaderboardUserWhere,
  buildPublicMemberUserWhere,
  formatMaskedName,
  formatPublicHandle,
  getVisibleStreakDays,
} from './user-visibility.util.js';

describe('user-visibility.util', () => {
  it('construit des filtres cohérents excluant admins, bannis et préférences masquées', () => {
    expect(buildPublicMemberUserWhere()).toEqual({
      role: { not: 'ADMIN' },
      OR: [{ banned: null }, { banned: false }],
    });
    expect(buildLeaderboardUserWhere()).toEqual({
      role: { not: 'ADMIN' },
      showInLeaderboard: true,
      OR: [{ banned: null }, { banned: false }],
    });
    expect(buildDiscoverableUserWhere()).toEqual({
      role: { not: 'ADMIN' },
      isProfileDiscoverable: true,
      OR: [{ banned: null }, { banned: false }],
    });
  });

  it('masque les noms et pseudos conformément à la politique RGPD', () => {
    expect(formatMaskedName('Jean Dupont', null)).toBe('Jean D.');
    expect(formatMaskedName('Soa', null)).toBe('Soa');
    expect(formatMaskedName('Jean Dupont', '@jeandupont')).toBe('@jea***');
    expect(formatMaskedName('Jean', 'ab')).toBe('@ab');
    expect(formatMaskedName(null, null)).toBe('Membre Kanto');
  });

  it('formate un identifiant public cohérent avec repli sûr', () => {
    expect(formatPublicHandle('Rakoto Jean', null)).toBe('@rakoto_jean');
    expect(formatPublicHandle('Rakoto', 'rakoto_mg')).toBe('@rakoto_mg');
    expect(formatPublicHandle('Rakoto', '@rakoto_mg')).toBe('@rakoto_mg');
  });

  it('masque la série quotidienne uniquement pour les tiers lorsque showStreakPublicly vaut false', () => {
    expect(getVisibleStreakDays(12, false, false)).toBe(0);
    expect(getVisibleStreakDays(12, false, true)).toBe(12);
    expect(getVisibleStreakDays(12, true, false)).toBe(12);
    expect(getVisibleStreakDays(undefined, true, false)).toBe(0);
  });
});
