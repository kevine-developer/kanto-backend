import { describe, it, expect } from '@jest/globals';
import {
  buildBanknoteChronology,
  buildHistoryDateChronology,
  buildNationalEmblemChronology,
  buildPresidentChronology,
  DEFAULT_PATRIMOINE_STEP_YEARS,
  DEFAULT_PRESIDENTS_STEP_YEARS,
  doesIntervalOverlapPeriod,
  generateDynamicPeriodsFromItems,
  getPeriodBucketStart,
  parsePeriodId,
  UNKNOWN_PERIOD_ID,
} from './chronology.util.js';
import {
  DEFAULT_BANKNOTES,
  DEFAULT_HISTORY_DATES,
  DEFAULT_NATIONAL_EMBLEMS,
  DEFAULT_PRESIDENTS,
} from '../constants/history-defaults.constant.js';

describe('chronology.util — Tranches 20 ans (Patrimoine & Présidents)', () => {
  it('classe les années ponctuelles dans les bonnes tranches de 20 ans aux bornes exactes', () => {
    expect(DEFAULT_PRESIDENTS_STEP_YEARS).toBe(20);
    expect(DEFAULT_PATRIMOINE_STEP_YEARS).toBe(20);

    // Pas de 10 ans configurable
    expect(getPeriodBucketStart(1959, 10)).toBe(1950);
    expect(getPeriodBucketStart(1960, 10)).toBe(1960);

    // Pas de 20 ans par défaut (Présidents, Billets, Grandes Dates, Emblèmes)
    expect(getPeriodBucketStart(1917, 20)).toBe(1900);
    expect(getPeriodBucketStart(1920, 20)).toBe(1920);
    expect(getPeriodBucketStart(1947, 20)).toBe(1940);
    expect(getPeriodBucketStart(1950, 20)).toBe(1940);
    expect(getPeriodBucketStart(1960, 20)).toBe(1960);
    expect(getPeriodBucketStart(1999, 20)).toBe(1980);
    expect(getPeriodBucketStart(2000, 20)).toBe(2000);

    // Bornes strictes [start, end)
    expect(doesIntervalOverlapPeriod(1960, 1960, 1940, 1960)).toBe(false);
    expect(doesIntervalOverlapPeriod(1960, 1960, 1960, 1980)).toBe(true);
    expect(doesIntervalOverlapPeriod(2000, 2000, 1980, 2000)).toBe(false);
    expect(doesIntervalOverlapPeriod(2000, 2000, 2000, 2020)).toBe(true);
  });

  it('gère les mandats présidentiels par tranches de 20 ans et sépare les deux mandats de Didier Ratsiraka', () => {
    // Exemple : 1985 à 2005 couvre 1980–2000 et 2000–2020 (pas de 20 ans)
    const syntheticChevauchement = buildPresidentChronology({
      id: 'president-test-1985-2005',
      republic: '2ème République',
      period: '1985 - 2005',
    });
    expect(syntheticChevauchement.periodBucketIds).toEqual([
      '1980-2000',
      '2000-2020',
    ]);
    expect(syntheticChevauchement.isMultiPeriod).toBe(true);

    // Didier Ratsiraka séparé en 2 mandats distincts :
    // 1) 2e République (1975-1993) -> 1960-1980, 1980-2000
    // 2) 3e République (1997-2002) -> 1980-2000, 2000-2020
    const ratsiraka2e = DEFAULT_PRESIDENTS.find((p) => p.id === 'ratsiraka')!;
    const ratsiraka2eChrono = buildPresidentChronology(ratsiraka2e);
    expect(ratsiraka2eChrono.spans).toHaveLength(1);
    expect(ratsiraka2eChrono.periodBucketIds).toEqual([
      '1960-1980',
      '1980-2000',
    ]);

    const ratsiraka3e = DEFAULT_PRESIDENTS.find(
      (p) => p.id === 'ratsiraka-3eme-rep',
    )!;
    const ratsiraka3eChrono = buildPresidentChronology(ratsiraka3e);
    expect(ratsiraka3eChrono.spans).toHaveLength(1);
    expect(ratsiraka3eChrono.periodBucketIds).toEqual([
      '1980-2000',
      '2000-2020',
    ]);
  });

  it('classe les billets par tranche de 20 ans selon l’année d’émission uniquement', () => {
    // Un billet émis en 1938 qui a circulé jusqu'en 1948 reste dans 1920–1940
    const note1938 = buildBanknoteChronology({
      id: 'custom-note-1938',
      valueAriary: 0,
      valueFmg: 100,
      series: 'COLONIAL',
      seriesLabelFr: 'Émission 1938',
      period: '1938 - 1948',
    });
    expect(note1938.emissionYear).toBe(1938);
    expect(note1938.circulationEndYear).toBe(1948);
    expect(note1938.periodBucketIds).toEqual(['1920-1940']);

    const colon1950 = DEFAULT_BANKNOTES.find(
      (b) => b.id === 'billet-colonial-1000f',
    )!;
    const colon1950Chrono = buildBanknoteChronology(colon1950);
    expect(colon1950Chrono.emissionYear).toBe(1950);
    expect(colon1950Chrono.periodBucketIds).toEqual(['1940-1960']);

    const noteUnknown = buildBanknoteChronology({
      id: 'custom-note-unknown',
      valueAriary: 500,
      valueFmg: 2500,
      series: 'SERIE_FMG',
      seriesLabelFr: 'Série sans date',
      period: 'Date inconnue',
    });
    expect(noteUnknown.isDateUnknown).toBe(true);
    expect(noteUnknown.periodBucketIds).toEqual([UNKNOWN_PERIOD_ID]);
  });

  it('génère dynamiquement les périodes de 20 ans pour les grandes dates et sceaux sans trous artificiels', () => {
    const enrichedDates = DEFAULT_HISTORY_DATES.map((d) => ({
      ...d,
      chronology: buildHistoryDateChronology(d),
    }));
    const { periods, unknownCount } = generateDynamicPeriodsFromItems(enrichedDates);
    expect(unknownCount).toBe(0);
    expect(periods.map((p) => p.id)).toEqual([
      '1800-1820',
      '1880-1900',
      '1940-1960',
      '1960-1980',
      '1980-2000',
      '2000-2020',
      '2020-2040',
    ]);
    expect(periods.every((p) => p.count > 0)).toBe(true);

    const enrichedEmblems = DEFAULT_NATIONAL_EMBLEMS.map((e) => ({
      ...e,
      chronology: buildNationalEmblemChronology(e),
    }));
    const emblemPeriods = generateDynamicPeriodsFromItems(enrichedEmblems);
    expect(emblemPeriods.periods.map((p) => p.id)).toEqual([
      '1860-1880',
      '1880-1900',
      '1900-1920',
      '1920-1940',
      '1940-1960',
      '1960-1980',
      '1980-2000',
      '2000-2020',
      '2020-2040',
    ]);
  });

  it('parsePeriodId accepte les tranches de 10, 20 et 50 ans', () => {
    expect(parsePeriodId('1970-1980')).toEqual({ startYear: 1970, endYear: 1980 });
    expect(parsePeriodId('1940–1960')).toEqual({ startYear: 1940, endYear: 1960 });
    expect(parsePeriodId('1950-2000')).toEqual({ startYear: 1950, endYear: 2000 });
    expect(parsePeriodId('ALL')).toBeNull();
    expect(parsePeriodId(UNKNOWN_PERIOD_ID)).toBeNull();
  });
});
