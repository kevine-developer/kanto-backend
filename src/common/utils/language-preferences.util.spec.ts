import { BadRequestException } from '@nestjs/common';
import {
  buildNextUiLanguageConfig,
  formatAppUiLanguageConfig,
  normalizeLocale,
  normalizePreferredContentLanguages,
  resolveEffectiveUiLocale,
} from './language-preferences.util.js';

describe('language-preferences.util — Séparation UI vs Contenus', () => {
  describe('normalizeLocale', () => {
    it('normalise fr/fr-FR et mg/mg-MG en codes canoniques', () => {
      expect(normalizeLocale('fr')).toBe('fr');
      expect(normalizeLocale('FR-fr')).toBe('fr');
      expect(normalizeLocale('mg')).toBe('mg');
      expect(normalizeLocale('mg_MG')).toBe('mg');
    });

    it('retourne null pour les valeurs invalides ou vides', () => {
      expect(normalizeLocale('')).toBeNull();
      expect(normalizeLocale('en')).toBeNull();
      expect(normalizeLocale(undefined)).toBeNull();
    });
  });

  describe('normalizePreferredContentLanguages', () => {
    it('préserve l’ordre de préférence utilisateur et déduplique sans dépendre de la config UI', () => {
      expect(normalizePreferredContentLanguages(['fr', 'mg', 'fr'])).toEqual([
        'fr',
        'mg',
      ]);
      expect(normalizePreferredContentLanguages(['fr'])).toEqual(['fr']);
      expect(normalizePreferredContentLanguages([])).toEqual(['mg', 'fr']);
    });
  });

  describe('buildNextUiLanguageConfig', () => {
    const initial = formatAppUiLanguageConfig(['fr', 'mg'], 'fr');

    it('permet de changer defaultUiLocale quand les deux langues sont actives', () => {
      const res = buildNextUiLanguageConfig(
        { enabledUiLocales: ['fr', 'mg'], defaultUiLocale: 'mg' },
        initial,
      );
      expect(res.enabledUiLocales).toEqual(['fr', 'mg']);
      expect(res.defaultUiLocale).toBe('mg');
      expect(res.defaultLanguage).toBe('mg');
    });

    it('bascule automatiquement defaultUiLocale si la langue par défaut actuelle est désactivée', () => {
      const res = buildNextUiLanguageConfig({ fr: false }, initial);
      expect(res.enabledUiLocales).toEqual(['mg']);
      expect(res.defaultUiLocale).toBe('mg');
      expect(res.fr).toBe(false);
      expect(res.mg).toBe(true);
    });

    it('interdit la désactivation de la dernière langue UI active (Scénario E)', () => {
      expect(() =>
        buildNextUiLanguageConfig({ enabledUiLocales: [] }, initial),
      ).toThrow(BadRequestException);

      const onlyMg = formatAppUiLanguageConfig(['mg'], 'mg');
      expect(() => buildNextUiLanguageConfig({ mg: false }, onlyMg)).toThrow(
        BadRequestException,
      );
    });

    it('refuse un defaultUiLocale explicitement exclu de enabledUiLocales', () => {
      expect(() =>
        buildNextUiLanguageConfig(
          { enabledUiLocales: ['mg'], defaultUiLocale: 'fr' },
          initial,
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('resolveEffectiveUiLocale', () => {
    it('retourne la préférence utilisateur si active (Scénarios A et B)', () => {
      const res = resolveEffectiveUiLocale('mg', {
        enabledUiLocales: ['fr', 'mg'],
        defaultUiLocale: 'fr',
      });
      expect(res).toEqual({
        requestedUiLocale: 'mg',
        effectiveUiLocale: 'mg',
        wasFallbackApplied: false,
      });
    });

    it('applique le repli sur defaultUiLocale puis première langue active si préférée désactivée (Scénarios C et D)', () => {
      const resC = resolveEffectiveUiLocale('fr', {
        enabledUiLocales: ['mg'],
        defaultUiLocale: 'mg',
      });
      expect(resC).toEqual({
        requestedUiLocale: 'fr',
        effectiveUiLocale: 'mg',
        wasFallbackApplied: true,
      });

      const resD = resolveEffectiveUiLocale('mg', {
        enabledUiLocales: ['fr'],
        defaultUiLocale: 'fr',
      });
      expect(resD).toEqual({
        requestedUiLocale: 'mg',
        effectiveUiLocale: 'fr',
        wasFallbackApplied: true,
      });
    });
  });
});
