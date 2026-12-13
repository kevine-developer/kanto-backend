/**
 * Utilitaires chronologiques et moteur de filtrage patrimonial — Kanto MG.
 *
 * Règles métier fondamentales :
 * 1. Périodes de 50 ans générées dynamiquement uniquement à partir des données disponibles.
 * 2. Bornes exactes :
 *    - Année ponctuelle `y` ∈ [start, start + 50) (ex. 1950 → 1950–2000, pas 1900–1950).
 *    - Plage [yStart, yEnd] chevauche [start, start + 50) ssi yStart < start + 50 et yEnd >= start.
 * 3. Billets : classement chronologique strict sur l'année d'émission (`emissionYear`),
 *    jamais sur la fin de circulation. Les billets sans année d'émission sont regroupés
 *    dans le filtre dédié aux dates inconnues (`UNKNOWN`).
 * 4. Présidents / Événements multi-années : un seul enregistrement en base, affiché dans
 *    toutes les périodes qu'il chevauche réellement (y compris les mandats discontinus).
 * 5. Indépendance vis-à-vis des fuseaux horaires : calculs basés sur années entières et ISO UTC.
 */

export const FIFTY_YEAR_STEP = 50;
export const DEFAULT_PRESIDENTS_STEP_YEARS = 20;
export const DEFAULT_PATRIMOINE_STEP_YEARS = 20;
export const ALLOWED_TIMELINE_STEPS = [5, 10, 20, 25, 50] as const;
export type AllowedTimelineStep = (typeof ALLOWED_TIMELINE_STEPS)[number];

export interface HistoryTimelineConfig {
  presidentsStepYears: number;
  banknotesStepYears: number;
  datesStepYears: number;
  emblemsStepYears: number;
}

export const DEFAULT_HISTORY_TIMELINE_CONFIG: HistoryTimelineConfig = {
  presidentsStepYears: DEFAULT_PRESIDENTS_STEP_YEARS,
  banknotesStepYears: DEFAULT_PATRIMOINE_STEP_YEARS,
  datesStepYears: DEFAULT_PATRIMOINE_STEP_YEARS,
  emblemsStepYears: DEFAULT_PATRIMOINE_STEP_YEARS,
};

export const UNKNOWN_PERIOD_ID = 'UNKNOWN';

export interface TimelinePeriodRange {
  id: string;
  startYear: number;
  endYear: number;
  label: string;
  count: number;
}

export interface YearSpan {
  startYear: number;
  endYear: number | null;
  startDate?: string | null;
  endDate?: string | null;
  isOngoing?: boolean;
}

export type PresidentRegimeType =
  | '1ERE_REPUBLIQUE'
  | '2EME_REPUBLIQUE'
  | '3EME_REPUBLIQUE'
  | '4EME_REPUBLIQUE'
  | 'TRANSITION'
  | 'AUTRE';

export type HistoryDateCategoryKey =
  | 'INDEPENDANCE_SOUVERAINETE'
  | 'HISTOIRE_POLITIQUE'
  | 'INSTITUTIONS_REFORMES'
  | 'PATRIMOINE_CULTURE'
  | 'EVENEMENTS_NATIONAUX';

export interface HistorySourceReference {
  title: string;
  organization: string;
  year?: string;
}

export interface PresidentTimelineMetadata {
  startDate: string | null;
  endDate: string | null;
  startYear: number | null;
  endYear: number | null;
  isOngoing: boolean;
  isDateUnknown: boolean;
  durationFr: string;
  durationMg: string;
  durationMonths: number;
  spans: YearSpan[];
  periodBucketIds: string[];
  isMultiPeriod: boolean;
  regimeType: PresidentRegimeType;
  regimeCategoryLabelFr: string;
  regimeCategoryLabelMg: string;
  historicalStatusFr: string;
  historicalStatusMg: string;
  contextFr?: string;
  contextMg?: string;
}

export interface BanknoteTimelineMetadata {
  emissionYear: number | null;
  emissionDateLabel: string;
  circulationStartYear: number | null;
  circulationEndYear: number | null;
  circulationPeriod: string;
  isCirculationOngoing: boolean;
  isDateUnknown: boolean;
  issuerFr: string;
  issuerMg: string;
  issuerKey: string;
  denominationValue: number;
  denominationCurrency: 'AR' | 'FMG' | 'FR';
  denominationLabel: string;
  circulationStatusFr: string;
  circulationStatusMg: string;
  periodBucketIds: string[];
}

export interface HistoryDateTimelineMetadata {
  date: string;
  startDate: string | null;
  endDate: string | null;
  startYear: number | null;
  endYear: number | null;
  isMultiYear: boolean;
  isDateUnknown: boolean;
  categoryKey: HistoryDateCategoryKey;
  category: string;
  categoryMg: string;
  eventTypeFr: string;
  eventTypeMg: string;
  periodBucketIds: string[];
  sources: HistorySourceReference[];
}

export interface NationalEmblemTimelineMetadata {
  startYear: number | null;
  endYear: number | null;
  isOngoing: boolean;
  isDateUnknown: boolean;
  regimeType: string;
  regimeLabelFr: string;
  regimeLabelMg: string;
  periodBucketIds: string[];
}

// ---------------------------------------------------------------------------
// Référentiel exact vérifié par ID (complément non destructif aux champs DB)
// ---------------------------------------------------------------------------
interface VerifiedPresidentDatesSpec {
  startDate: string;
  endDate: string | null;
  isOngoing?: boolean;
  spans: YearSpan[];
  historicalStatusFr: string;
  historicalStatusMg: string;
  contextFr?: string;
  contextMg?: string;
}

const VERIFIED_PRESIDENT_SPECS: Record<string, VerifiedPresidentDatesSpec> = {
  tsiranana: {
    startDate: '1959-05-01',
    endDate: '1972-10-11',
    spans: [{ startYear: 1959, endYear: 1972, startDate: '1959-05-01', endDate: '1972-10-11' }],
    historicalStatusFr: 'Président fondateur élu',
    historicalStatusMg: 'Filoha mpanorina voafidy',
    contextFr: 'Proclamation de la République (1958) et accession à l’Indépendance (26 juin 1960).',
    contextMg: 'Fijoroan’ny Repoblika (1958) sy Fahaleovantena (26 Jona 1960).',
  },
  ramanantsoa: {
    startDate: '1972-10-11',
    endDate: '1975-02-05',
    spans: [{ startYear: 1972, endYear: 1975, startDate: '1972-10-11', endDate: '1975-02-05' }],
    historicalStatusFr: 'Chef de l’État (Transition)',
    historicalStatusMg: 'Lehiben’ny Fanjakana (Tetezamita)',
    contextFr: 'Sortie de la zone Franc CFA et création du Franc Malgache souverain en 1973.',
    contextMg: 'Fialana tamin’ny Franc CFA sy fananganana ny Banky Foibe tamin’ny 1973.',
  },
  ratsimandrava: {
    startDate: '1975-02-05',
    endDate: '1975-02-11',
    spans: [{ startYear: 1975, endYear: 1975, startDate: '1975-02-05', endDate: '1975-02-11' }],
    historicalStatusFr: 'Chef de l’État (Directoire)',
    historicalStatusMg: 'Lehiben’ny Fanjakana',
    contextFr: 'Promoteur du Fokonolona et figure d’intégrité républicaine, assassiné après 6 jours.',
    contextMg: 'Mpitarika ny Fokonolona, maty novonoina rehefa nitondra 6 andro.',
  },
  andriamahazo: {
    startDate: '1975-02-12',
    endDate: '1975-06-15',
    spans: [{ startYear: 1975, endYear: 1975, startDate: '1975-02-12', endDate: '1975-06-15' }],
    historicalStatusFr: 'Président du Directoire Militaire',
    historicalStatusMg: 'Filohan’ny Directoire Miaramila',
    contextFr: 'Stabilisation intérimaire après l’assassinat du Colonel Ratsimandrava.',
    contextMg: 'Fitoniana vonjimaika taorian’ny nahafatesan’ny Kolonely Ratsimandrava.',
  },
  ratsiraka: {
    startDate: '1975-06-15',
    endDate: '1993-03-27',
    spans: [
      { startYear: 1975, endYear: 1993, startDate: '1975-06-15', endDate: '1993-03-27' },
    ],
    historicalStatusFr: 'Fondateur de la IIe République (RDM)',
    historicalStatusMg: 'Mpanorina ny Repoblika faha-2',
    contextFr: 'Conseil Suprême de la Révolution et République Démocratique de Madagascar (Boky Mena, 1975-1993).',
    contextMg: 'Filohan’ny Repoblika Demokratika Malagasy tamin’ny alalan’ny Boky Mena (1975-1993).',
  },
  'ratsiraka-3eme-rep': {
    startDate: '1997-02-09',
    endDate: '2002-07-05',
    spans: [
      { startYear: 1997, endYear: 2002, startDate: '1997-02-09', endDate: '2002-07-05' },
    ],
    historicalStatusFr: 'Président élu (IIIe République)',
    historicalStatusMg: 'Filoha voafidy (Repoblika faha-3)',
    contextFr: 'Retour au pouvoir par les urnes sous la IIIe République et révision constitutionnelle de 1998.',
    contextMg: 'Fiverenana voafidy tamin’ny Repoblika faha-3 sy fanitsiana ny Lalàmpanorenana 1998.',
  },
  zafy: {
    startDate: '1993-03-27',
    endDate: '1996-09-05',
    spans: [{ startYear: 1993, endYear: 1996, startDate: '1993-03-27', endDate: '1996-09-05' }],
    historicalStatusFr: 'Président élu (IIIe République)',
    historicalStatusMg: 'Filoha voafidy (Repoblika faha-3)',
    contextFr: 'Ouverture démocratique issue des Forces Vives et du référendum de 1992.',
    contextMg: 'Fanorenana ny demokrasia taorian’ny fitsapankevi-bahoaka 1992.',
  },
  ratsirahonana: {
    startDate: '1996-09-05',
    endDate: '1997-02-09',
    spans: [{ startYear: 1996, endYear: 1997, startDate: '1996-09-05', endDate: '1997-02-09' }],
    historicalStatusFr: 'Chef de l’État par intérim',
    historicalStatusMg: 'Filoha mpisolo toerana',
    contextFr: 'Intérim constitutionnel après l’empêchement définitif d’Albert Zafy.',
    contextMg: 'Fitondrana vonjimaika araka ny Lalàmpanorenana taorian’i Albert Zafy.',
  },
  ravalomanana: {
    startDate: '2002-05-06',
    endDate: '2009-03-17',
    spans: [{ startYear: 2002, endYear: 2009, startDate: '2002-05-06', endDate: '2009-03-17' }],
    historicalStatusFr: 'Président élu (IIIe République)',
    historicalStatusMg: 'Filoha voafidy (Repoblika faha-3)',
    contextFr: 'Réforme de l’Ariary (2003), plan MAP et investissements routiers majeurs.',
    contextMg: 'Fanovana ny vola ho Ariary (2003) sy ny fandaharan’asa MAP.',
  },
  'rajoelina-transition': {
    startDate: '2009-03-17',
    endDate: '2014-01-25',
    spans: [{ startYear: 2009, endYear: 2014, startDate: '2009-03-17', endDate: '2014-01-25' }],
    historicalStatusFr: 'Président de la Transition (HAT)',
    historicalStatusMg: 'Filohan’ny Tetezamita (HAT)',
    contextFr: 'Haute Autorité de Transition et adoption de la Constitution de la IVe République (2010).',
    contextMg: 'Fahefana Avon’ny Tetezamita sy Lalàmpanorenan’ny Repoblika faha-4 (2010).',
  },
  rajaonarimampianina: {
    startDate: '2014-01-25',
    endDate: '2018-09-07',
    spans: [{ startYear: 2014, endYear: 2018, startDate: '2014-01-25', endDate: '2018-09-07' }],
    historicalStatusFr: 'Président élu (IVe République)',
    historicalStatusMg: 'Filoha voafidy (Repoblika faha-4)',
    contextFr: 'Retour à l’ordre constitutionnel et Sommet de la Francophonie 2016.',
    contextMg: 'Fiverenana amin’ny rafitra ara-dalàna sy Frankôfônia 2016.',
  },
  rakotovao: {
    startDate: '2018-09-07',
    endDate: '2019-01-19',
    spans: [{ startYear: 2018, endYear: 2019, startDate: '2018-09-07', endDate: '2019-01-19' }],
    historicalStatusFr: 'Président par intérim (Art. 52)',
    historicalStatusMg: 'Filoha mpisolo toerana (And. 52)',
    contextFr: 'Intérim constitutionnel assuré par le Président du Sénat durant la présidentielle de 2018.',
    contextMg: 'Fitondrana vonjimaika notarihin’ny Filohan’ny Antenimierandoholona.',
  },
  rajoelina: {
    startDate: '2019-01-19',
    endDate: '2025-10-14',
    spans: [{ startYear: 2019, endYear: 2025, startDate: '2019-01-19', endDate: '2025-10-14' }],
    historicalStatusFr: 'Président élu (IVe République)',
    historicalStatusMg: 'Filoha voafidy (Repoblika faha-4)',
    contextFr: 'Deux mandats constitutionnels (2019-2023 et 2023-Oct. 2025), Plan Émergence Madagascar.',
    contextMg: 'Fe-potoana roa nifanesy tao amin’ny Repoblika faha-4 (2019-Oct. 2025).',
  },
  randrianirina: {
    startDate: '2025-10-17',
    endDate: null,
    isOngoing: true,
    spans: [{ startYear: 2025, endYear: null, startDate: '2025-10-17', endDate: null, isOngoing: true }],
    historicalStatusFr: 'Président de la Transition (Refondation)',
    historicalStatusMg: 'Filohan’ny Tetezamita (Fanavaozana)',
    contextFr: 'Investiture par la HCC le 17 octobre 2025 pour conduire la Refondation institutionnelle.',
    contextMg: 'Napetraky ny HCC tamin’ny 17 Oktobra 2025 hitondra ny Fanavaozana ara-panjakana.',
  },
};

const VERIFIED_BANKNOTE_EMISSIONS: Record<
  string,
  {
    emissionYear: number;
    circulationStartYear: number;
    circulationEndYear: number | null;
    isCirculationOngoing?: boolean;
  }
> = {
  'billet-colonial-1917-1f': { emissionYear: 1917, circulationStartYear: 1917, circulationEndYear: 1926 },
  'billet-colonial-500f': { emissionYear: 1925, circulationStartYear: 1925, circulationEndYear: 1950 },
  'billet-colonial-1000f': { emissionYear: 1950, circulationStartYear: 1950, circulationEndYear: 1960 },
  'billet-colonial-1950-500f': { emissionYear: 1950, circulationStartYear: 1950, circulationEndYear: 1951 },
  'billet-iem-1961-100f': { emissionYear: 1961, circulationStartYear: 1961, circulationEndYear: 1972 },
  'billet-fmg-1000': { emissionYear: 1961, circulationStartYear: 1961, circulationEndYear: 1972 },
  'billet-fmg-5000': { emissionYear: 1966, circulationStartYear: 1961, circulationEndYear: 1983 },
  'billet-bcrm-1974-5000f': { emissionYear: 1974, circulationStartYear: 1974, circulationEndYear: 1975 },
  'billet-fmg-10000': { emissionYear: 1983, circulationStartYear: 1983, circulationEndYear: 1994 },
  'billet-fmg-25000': { emissionYear: 1992, circulationStartYear: 1992, circulationEndYear: 2003 },
  'billet-ariary-2003-10000': { emissionYear: 2003, circulationStartYear: 2003, circulationEndYear: 2017 },
  'billet-ariary-2003-5000': { emissionYear: 2003, circulationStartYear: 2003, circulationEndYear: 2017 },
  'billet-bcm-2004-200ar': { emissionYear: 2004, circulationStartYear: 2004, circulationEndYear: 2006 },
  'billet-bcm-2007-5000ar': { emissionYear: 2007, circulationStartYear: 2007, circulationEndYear: 2015 },
  'billet-bcm-2007-10000ar': { emissionYear: 2007, circulationStartYear: 2007, circulationEndYear: 2015 },
  'billet-20000': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
  'billet-10000': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
  'billet-5000': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
  'billet-2000': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
  'billet-1000': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
  'billet-500': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
  'billet-100': { emissionYear: 2017, circulationStartYear: 2017, circulationEndYear: null, isCirculationOngoing: true },
};

const VERIFIED_DATE_SPECS: Record<
  string,
  {
    startDate: string;
    endDate?: string | null;
    categoryKey: HistoryDateCategoryKey;
    eventTypeFr: string;
    eventTypeMg: string;
    sources: HistorySourceReference[];
  }
> = {
  'date-1817': {
    startDate: '1817-10-23',
    categoryKey: 'INDEPENDANCE_SOUVERAINETE',
    eventTypeFr: 'Traité diplomatique',
    eventTypeMg: 'Fifanarahana iraisam-pirenena',
    sources: [
      { title: 'Traité anglo-malgache d’octobre 1817', organization: 'Archives Royales de Madagascar & Académie Malgache', year: '1817' },
    ],
  },
  'date-1896': {
    startDate: '1896-08-06',
    categoryKey: 'HISTOIRE_POLITIQUE',
    eventTypeFr: 'Acte législatif & rupture souveraine',
    eventTypeMg: 'Lalàna naha-zanatany',
    sources: [
      { title: 'Loi déclarant Madagascar et ses dépendances colonie française', organization: 'Journal Officiel de la République Française', year: '1896' },
    ],
  },
  'date-1947': {
    startDate: '1947-03-29',
    endDate: '1948-11-30',
    categoryKey: 'HISTOIRE_POLITIQUE',
    eventTypeFr: 'Insurrection patriotique (1947–1948)',
    eventTypeMg: 'Fikomiam-pirenena (1947–1948)',
    sources: [
      { title: 'Commémoration nationale du 29 mars 1947', organization: 'Archives Nationales de Madagascar', year: '1947' },
    ],
  },
  'date-1958': {
    startDate: '1958-10-14',
    categoryKey: 'INSTITUTIONS_REFORMES',
    eventTypeFr: 'Proclamation institutionnelle',
    eventTypeMg: 'Fananganana andrim-panjakana',
    sources: [
      { title: 'Proclamation de la République Malgache à Antananarivo', organization: 'Journal Officiel de Madagascar', year: '1958' },
    ],
  },
  'date-1960': {
    startDate: '1960-06-26',
    categoryKey: 'INDEPENDANCE_SOUVERAINETE',
    eventTypeFr: 'Proclamation de souveraineté',
    eventTypeMg: 'Fanambarana ny Fahaleovantena',
    sources: [
      { title: 'Acte solennel d’Indépendance de la République Malgache', organization: 'Présidence de la République / Mahamasina', year: '1960' },
    ],
  },
  'date-1975': {
    startDate: '1975-12-21',
    categoryKey: 'INSTITUTIONS_REFORMES',
    eventTypeFr: 'Référendum constitutionnel',
    eventTypeMg: 'Fitsapankevi-bahoaka',
    sources: [
      { title: 'Constitution de la République Démocratique Malgache', organization: 'Journal Officiel de la RDM', year: '1975' },
    ],
  },
  'date-1992': {
    startDate: '1992-08-19',
    categoryKey: 'INSTITUTIONS_REFORMES',
    eventTypeFr: 'Référendum démocratique',
    eventTypeMg: 'Lalàmpanorenana Repoblika III',
    sources: [
      { title: 'Constitution du 18 septembre 1992 (IIIe République)', organization: 'Haute Cour Constitutionnelle', year: '1992' },
    ],
  },
  'date-2010': {
    startDate: '2010-12-11',
    categoryKey: 'INSTITUTIONS_REFORMES',
    eventTypeFr: 'Promulgation constitutionnelle',
    eventTypeMg: 'Lalàmpanorenana Repoblika IV',
    sources: [
      { title: 'Constitution de la Quatrième République de Madagascar', organization: 'Haute Cour Constitutionnelle', year: '2010' },
    ],
  },
  'date-2025': {
    startDate: '2025-10-17',
    categoryKey: 'HISTOIRE_POLITIQUE',
    eventTypeFr: 'Transition & Refondation',
    eventTypeMg: 'Tetezamita & Fanavaozana',
    sources: [
      { title: 'Décision et investiture présidentielle du 17 octobre 2025', organization: 'Haute Cour Constitutionnelle (HCC)', year: '2025' },
    ],
  },
};

const DATE_CATEGORY_LABELS: Record<HistoryDateCategoryKey, { fr: string; mg: string }> = {
  INDEPENDANCE_SOUVERAINETE: {
    fr: 'Indépendance et souveraineté',
    mg: 'Fahaleovantena sy fiandrianana',
  },
  HISTOIRE_POLITIQUE: {
    fr: 'Histoire politique',
    mg: 'Tantara politika',
  },
  INSTITUTIONS_REFORMES: {
    fr: 'Institutions et réformes',
    mg: 'Andrim-panjakana sy fanavaozana',
  },
  PATRIMOINE_CULTURE: {
    fr: 'Patrimoine et culture',
    mg: 'Kolontsaina sy lova',
  },
  EVENEMENTS_NATIONAUX: {
    fr: 'Événements nationaux',
    mg: 'Zava-nitranga lehibe',
  },
};

// ---------------------------------------------------------------------------
// Fonctions pures de calcul sur les bornes de 50 ans
// ---------------------------------------------------------------------------

/** Retourne l'année de début de la tranche de `stepYears` ans contenant `year`. */
export function getPeriodBucketStart(
  year: number,
  stepYears = DEFAULT_PATRIMOINE_STEP_YEARS,
): number {
  const safeStep = stepYears > 0 ? stepYears : DEFAULT_PATRIMOINE_STEP_YEARS;
  return Math.floor(year / safeStep) * safeStep;
}

/** Formate l'identifiant et le libellé d'une période de `stepYears` ans. */
export function formatPeriodBucket(
  startYear: number,
  stepYears = DEFAULT_PATRIMOINE_STEP_YEARS,
): { id: string; label: string; startYear: number; endYear: number } {
  const safeStep = stepYears > 0 ? stepYears : DEFAULT_PATRIMOINE_STEP_YEARS;
  const endYear = startYear + safeStep;
  return {
    id: `${startYear}-${endYear}`,
    label: `${startYear}–${endYear}`,
    startYear,
    endYear,
  };
}

/** Parse un identifiant de période `"1950-2000"` ou `"1950–2000"`. */
export function parsePeriodId(periodId: string): { startYear: number; endYear: number } | null {
  if (!periodId || periodId === 'ALL' || periodId === UNKNOWN_PERIOD_ID) return null;
  const match = periodId.match(/^(\d{4})[-–](\d{4})$/);
  if (!match) return null;
  const startYear = Number(match[1]);
  const endYear = Number(match[2]);
  if (!Number.isFinite(startYear) || !Number.isFinite(endYear) || endYear <= startYear) {
    return null;
  }
  return { startYear, endYear };
}

/**
 * Détermine si un point ou intervalle [startYear, endYear] appartient à la période [periodStart, periodEnd).
 *
 * - Cas ponctuel (`endYear == null || endYear === startYear`) :
 *   `startYear >= periodStart && startYear < periodEnd`
 *   (ex: 1950 appartient à 1950–2000 et NON à 1900–1950).
 * - Cas d'intervalle (`endYear > startYear`, ex: mandat 1985–2005 ou événement 1947–1948) :
 *   `startYear < periodEnd && endYear >= periodStart`
 *   (ex: 1985–2005 chevauche 1950–2000 ET 2000–2050).
 */
export function doesIntervalOverlapPeriod(
  startYear: number,
  endYear: number | null,
  periodStart: number,
  periodEnd: number,
): boolean {
  if (!Number.isFinite(startYear)) return false;
  if (endYear === null || endYear <= startYear) {
    return startYear >= periodStart && startYear < periodEnd;
  }
  return startYear < periodEnd && endYear >= periodStart;
}

/** Extrait tous les identifiants de périodes de `stepYears` ans couverts par une liste de plages d'années. */
export function computePeriodBucketIdsFromSpans(
  spans: YearSpan[],
  stepYears = DEFAULT_PATRIMOINE_STEP_YEARS,
  referenceYear = new Date().getUTCFullYear(),
): string[] {
  const safeStep = stepYears > 0 ? stepYears : DEFAULT_PATRIMOINE_STEP_YEARS;
  const bucketSet = new Set<string>();
  for (const span of spans) {
    if (!Number.isFinite(span.startYear)) continue;
    const rawEnd =
      span.isOngoing && span.endYear === null
        ? Math.max(span.startYear, referenceYear)
        : span.endYear;

    if (rawEnd === null || rawEnd <= span.startYear) {
      const bucket = getPeriodBucketStart(span.startYear, safeStep);
      bucketSet.add(formatPeriodBucket(bucket, safeStep).id);
      continue;
    }

    const firstBucket = getPeriodBucketStart(span.startYear, safeStep);
    const lastBucket = getPeriodBucketStart(rawEnd, safeStep);
    for (let b = firstBucket; b <= lastBucket; b += safeStep) {
      if (doesIntervalOverlapPeriod(span.startYear, rawEnd, b, b + safeStep)) {
        bucketSet.add(formatPeriodBucket(b, safeStep).id);
      }
    }
  }
  return Array.from(bucketSet).sort((a, b) => a.localeCompare(b));
}

/** Parse des plages d'années depuis une chaîne libre (ex: "1975 - 1993 & 1997 - 2002", "Oct. 2025 - Présent", "Depuis 2011"). */
export function parseSpansFromText(raw?: string | null): YearSpan[] {
  if (!raw || !raw.trim()) return [];
  const normalized = raw.trim();
  const segments = normalized.split(/&|;/).map((s) => s.trim()).filter(Boolean);
  const spans: YearSpan[] = [];

  for (const segment of segments) {
    const years = Array.from(segment.matchAll(/\b(1[6-9]\d{2}|20\d{2}|21\d{2})\b/g)).map((m) => Number(m[1]));
    if (years.length === 0) continue;
    const isOngoing = /pr[ée]sent|en cours|actuel|depuis|\+/i.test(segment);
    if (years.length === 1) {
      spans.push({
        startYear: years[0],
        endYear: isOngoing ? null : years[0],
        isOngoing,
      });
    } else {
      spans.push({
        startYear: years[0],
        endYear: isOngoing ? null : years[years.length - 1],
        isOngoing,
      });
    }
  }
  return spans;
}

const MONTH_FR_NAMES = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

export function formatIsoDateForDisplay(isoDate: string | null | undefined, isMalagasy = false): string | null {
  if (!isoDate) return null;
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  if (isMalagasy) {
    const monthsMg = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'Mey', 'Jon.', 'Jol.', 'Aog.', 'Sep.', 'Okt.', 'Nov.', 'Des.'];
    return `${day} ${monthsMg[monthIdx]} ${year}`;
  }
  return `${day} ${MONTH_FR_NAMES[monthIdx]} ${year}`;
}

/** Calcule une durée humaine précise sans dépendance aux fuseaux horaires (UTC pur). */
export function computeDurationFromSpans(
  spans: YearSpan[],
  referenceYear = new Date().getUTCFullYear(),
  referenceMonth = new Date().getUTCMonth() + 1,
): { durationFr: string; durationMg: string; durationMonths: number } {
  if (!spans || spans.length === 0) {
    return { durationFr: 'Durée non précisée', durationMg: 'Tsy voafaritra', durationMonths: 0 };
  }

  let totalDays = 0;
  let totalMonths = 0;

  for (const span of spans) {
    if (span.startDate) {
      const start = new Date(`${span.startDate}T00:00:00Z`);
      const end = span.endDate
        ? new Date(`${span.endDate}T00:00:00Z`)
        : span.isOngoing
          ? new Date(Date.UTC(referenceYear, referenceMonth - 1, 1))
          : start;

      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end.getTime() >= start.getTime()) {
        const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
        totalDays += diffDays;
        totalMonths += Math.max(0, Math.round(diffDays / 30.4375));
      }
    } else if (Number.isFinite(span.startYear)) {
      const endY = span.isOngoing && span.endYear === null ? referenceYear : (span.endYear ?? span.startYear);
      const yearsDiff = Math.max(0, endY - span.startYear);
      totalMonths += yearsDiff * 12;
      totalDays += yearsDiff * 365;
    }
  }

  if (totalDays > 0 && totalDays < 30) {
    return {
      durationFr: `${totalDays} ${totalDays > 1 ? 'jours' : 'jour'}`,
      durationMg: `${totalDays} andro`,
      durationMonths: 0,
    };
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years === 0 && months === 0) {
    return { durationFr: 'Moins d’un mois', durationMg: 'Latsaky ny iray volana', durationMonths: 0 };
  }

  const partsFr: string[] = [];
  const partsMg: string[] = [];
  if (years > 0) {
    partsFr.push(`${years} ${years > 1 ? 'ans' : 'an'}`);
    partsMg.push(`${years} taona`);
  }
  if (months > 0) {
    partsFr.push(`${months} mois`);
    partsMg.push(`${months} volana`);
  }

  const hasOngoing = spans.some((s) => s.isOngoing);
  return {
    durationFr: hasOngoing ? `${partsFr.join(', ')} (en cours)` : partsFr.join(', '),
    durationMg: hasOngoing ? `${partsMg.join(' sy ')} (mitohy)` : partsMg.join(' sy '),
    durationMonths: totalMonths,
  };
}

// ---------------------------------------------------------------------------
// Enrichissement des Présidents
// ---------------------------------------------------------------------------
export function inferPresidentRegimeType(republic: string): {
  regimeType: PresidentRegimeType;
  labelFr: string;
  labelMg: string;
} {
  const rep = (republic || '').toLowerCase();
  if (rep.includes('transition') || rep.includes('hat') || rep.includes('refondation') || rep.includes('directoire')) {
    return { regimeType: 'TRANSITION', labelFr: 'Transition / Directoire', labelMg: 'Tetezamita' };
  }
  if (rep.includes('2ème') && rep.includes('3ème')) {
    return { regimeType: '2EME_REPUBLIQUE', labelFr: '2e & 3e Républiques', labelMg: 'Repoblika II & III' };
  }
  if (rep.includes('1ère') || rep.includes('1ere')) {
    return { regimeType: '1ERE_REPUBLIQUE', labelFr: '1ère République', labelMg: 'Repoblika I' };
  }
  if (rep.includes('2ème') || rep.includes('2eme')) {
    return { regimeType: '2EME_REPUBLIQUE', labelFr: '2ème République', labelMg: 'Repoblika II' };
  }
  if (rep.includes('3ème') || rep.includes('3eme')) {
    return { regimeType: '3EME_REPUBLIQUE', labelFr: '3ème République', labelMg: 'Repoblika III' };
  }
  if (rep.includes('4ème') || rep.includes('4eme')) {
    return { regimeType: '4EME_REPUBLIQUE', labelFr: '4ème République', labelMg: 'Repoblika IV' };
  }
  return { regimeType: 'AUTRE', labelFr: republic || 'Autre régime', labelMg: republic || 'Hafa' };
}

export function buildPresidentChronology(
  president: { id: string; republic: string; period: string },
  stepYears = DEFAULT_PRESIDENTS_STEP_YEARS,
  referenceYear = new Date().getUTCFullYear(),
): PresidentTimelineMetadata {
  const verified = VERIFIED_PRESIDENT_SPECS[president.id];
  const spans = verified ? verified.spans : parseSpansFromText(president.period);
  const startYear = spans.length > 0 ? spans[0].startYear : null;
  const lastSpan = spans.length > 0 ? spans[spans.length - 1] : null;
  const isOngoing = verified ? Boolean(verified.isOngoing) : Boolean(lastSpan?.isOngoing);
  const endYear = isOngoing ? null : (lastSpan?.endYear ?? lastSpan?.startYear ?? null);
  const isDateUnknown = spans.length === 0;

  const periodBucketIds = isDateUnknown
    ? [UNKNOWN_PERIOD_ID]
    : computePeriodBucketIdsFromSpans(spans, stepYears, referenceYear);

  const { durationFr, durationMg, durationMonths } = computeDurationFromSpans(spans, referenceYear);
  const regimeInfo = inferPresidentRegimeType(president.republic);

  return {
    startDate: verified?.startDate ?? null,
    endDate: verified?.endDate ?? null,
    startYear,
    endYear,
    isOngoing,
    isDateUnknown,
    durationFr,
    durationMg,
    durationMonths,
    spans,
    periodBucketIds,
    isMultiPeriod: periodBucketIds.filter((id) => id !== UNKNOWN_PERIOD_ID).length > 1,
    regimeType: regimeInfo.regimeType,
    regimeCategoryLabelFr: regimeInfo.labelFr,
    regimeCategoryLabelMg: regimeInfo.labelMg,
    historicalStatusFr:
      verified?.historicalStatusFr ||
      (regimeInfo.regimeType === 'TRANSITION' ? 'Autorité de Transition' : 'Président de la République'),
    historicalStatusMg:
      verified?.historicalStatusMg ||
      (regimeInfo.regimeType === 'TRANSITION' ? 'Tetezamita' : 'Filoham-pirenena'),
    contextFr: verified?.contextFr,
    contextMg: verified?.contextMg,
  };
}

// ---------------------------------------------------------------------------
// Enrichissement des Billets (séparation stricte Émission vs Circulation)
// ---------------------------------------------------------------------------
export function inferBanknoteIssuer(banknote: { series: string; seriesLabelFr?: string; period?: string; id?: string }): {
  issuerKey: string;
  issuerFr: string;
  issuerMg: string;
} {
  const s = (banknote.series || '').toUpperCase();
  const label = (banknote.seriesLabelFr || '').toLowerCase();
  const id = (banknote.id || '').toLowerCase();

  if (s === 'MDG105' || label.includes('colonie de madagascar') || id.includes('1917')) {
    return {
      issuerKey: 'GOUVERNEMENT_GENERAL',
      issuerFr: 'Gouvernement Général de Madagascar',
      issuerMg: 'Fitondrana Ankapobeny (Zanatany)',
    };
  }
  if (s === 'MDG150' || label.includes('comores')) {
    return {
      issuerKey: 'BANQUE_MADAGASCAR_COMORES',
      issuerFr: 'Banque de Madagascar et des Comores',
      issuerMg: 'Banky Madagasikara sy Kaomaoro',
    };
  }
  if (s === 'COLONIAL' || s === 'MDG100' || id.includes('colonial')) {
    if (label.includes('1925') || id.includes('500f')) {
      return {
        issuerKey: 'BANQUE_MADAGASCAR',
        issuerFr: 'Banque de Madagascar',
        issuerMg: 'Banky Madagasikara',
      };
    }
    return {
      issuerKey: 'IEM_COLONIAL',
      issuerFr: 'Institut d’Émission (Époque Coloniale)',
      issuerMg: 'Institut d’Émission (Zanatany)',
    };
  }
  if (s === 'MDG200' || s === 'MDG250' || label.includes('institut d’émission malgache') || label.includes("institut d'émission malgache")) {
    return {
      issuerKey: 'IEM',
      issuerFr: 'Institut d’Émission Malgache (IEM)',
      issuerMg: 'Institut d’Émission Malgache (IEM)',
    };
  }
  if (s === 'MDG300' || label.includes('banque centrale de la république malgache')) {
    return {
      issuerKey: 'BCRM',
      issuerFr: 'Banque Centrale de la République Malgache (BCRM)',
      issuerMg: 'Banky Foiben’ny Repoblika Malagasy',
    };
  }
  return {
    issuerKey: 'BCM',
    issuerFr: 'Banque Centrale de Madagascar (BCM)',
    issuerMg: 'Banky Foiben’i Madagasikara (BCM)',
  };
}

/**
 * Extrait l'année d'émission réelle d'un billet sans la confondre avec la période de circulation.
 * Exemple : si `period = "1945 - 1962"`, l'année d'émission est `1945` (donc tranche 1900–1950),
 * même si la circulation s'étend jusqu'en 1962.
 */
export function buildBanknoteChronology(
  banknote: {
    id: string;
    valueAriary: number;
    valueFmg: number;
    series: string;
    seriesLabelFr?: string;
    period: string;
  },
  stepYears = DEFAULT_PATRIMOINE_STEP_YEARS,
): BanknoteTimelineMetadata {
  const verified = VERIFIED_BANKNOTE_EMISSIONS[banknote.id];

  let emissionYear: number | null = verified?.emissionYear ?? null;
  let circulationStartYear: number | null = verified?.circulationStartYear ?? null;
  let circulationEndYear: number | null = verified?.circulationEndYear ?? null;
  let isCirculationOngoing = Boolean(verified?.isCirculationOngoing);

  if (emissionYear === null) {
    // Cherche d'abord une année d'émission explicite dans seriesLabelFr (ex: "(1966)", "(1983)")
    const labelSpans = parseSpansFromText(banknote.seriesLabelFr);
    const periodSpans = parseSpansFromText(banknote.period);

    if (periodSpans.length > 0) {
      circulationStartYear = periodSpans[0].startYear;
      isCirculationOngoing = Boolean(periodSpans[0].isOngoing);
      circulationEndYear = isCirculationOngoing ? null : periodSpans[0].endYear;
      emissionYear = periodSpans[0].startYear;
    } else if (labelSpans.length > 0) {
      emissionYear = labelSpans[0].startYear;
      circulationStartYear = labelSpans[0].startYear;
      circulationEndYear = labelSpans[0].endYear;
      isCirculationOngoing = Boolean(labelSpans[0].isOngoing);
    }
  }

  const isDateUnknown = emissionYear === null || !Number.isFinite(emissionYear);
  const periodBucketIds = isDateUnknown
    ? [UNKNOWN_PERIOD_ID]
    : [formatPeriodBucket(getPeriodBucketStart(emissionYear!, stepYears), stepYears).id];

  const issuer = inferBanknoteIssuer(banknote);
  const isColonial =
    (banknote.series || '').toUpperCase() === 'COLONIAL' ||
    (banknote.series || '').toUpperCase().startsWith('MDG1');
  const isFmgOnly =
    isColonial ||
    (banknote.series || '').toUpperCase() === 'SERIE_FMG' ||
    (banknote.series || '').toUpperCase() === 'MDG200' ||
    (banknote.series || '').toUpperCase() === 'MDG300';

  const denominationCurrency: 'AR' | 'FMG' | 'FR' = isColonial
    ? 'FR'
    : isFmgOnly
      ? 'FMG'
      : 'AR';
  const denominationValue =
    denominationCurrency === 'AR' ? banknote.valueAriary : banknote.valueFmg;
  const denominationLabel =
    denominationCurrency === 'FR'
      ? `${denominationValue.toLocaleString('fr-FR')} Francs`
      : denominationCurrency === 'FMG'
        ? `${denominationValue.toLocaleString('fr-FR')} Fmg`
        : `${denominationValue.toLocaleString('fr-FR')} Ar`;

  const circulationPeriod =
    banknote.period?.trim() ||
    (circulationStartYear
      ? isCirculationOngoing
        ? `${circulationStartYear} - Présent`
        : circulationEndYear && circulationEndYear !== circulationStartYear
          ? `${circulationStartYear} - ${circulationEndYear}`
          : String(circulationStartYear)
      : 'Non datée');

  return {
    emissionYear,
    emissionDateLabel: isDateUnknown ? 'Date d’émission inconnue' : String(emissionYear),
    circulationStartYear,
    circulationEndYear,
    circulationPeriod,
    isCirculationOngoing,
    isDateUnknown,
    issuerKey: issuer.issuerKey,
    issuerFr: issuer.issuerFr,
    issuerMg: issuer.issuerMg,
    denominationValue,
    denominationCurrency,
    denominationLabel,
    circulationStatusFr: isCirculationOngoing ? 'En circulation' : 'Démonétisé / Historique',
    circulationStatusMg: isCirculationOngoing ? 'Miasa ankehitriny' : 'Vola taloha',
    periodBucketIds,
  };
}

// ---------------------------------------------------------------------------
// Enrichissement des Grandes Dates Historiques
// ---------------------------------------------------------------------------
export function inferDateCategory(dateItem: { id: string; era?: string; titleFr?: string }): HistoryDateCategoryKey {
  const verified = VERIFIED_DATE_SPECS[dateItem.id];
  if (verified) return verified.categoryKey;
  const text = `${dateItem.era || ''} ${dateItem.titleFr || ''}`.toLowerCase();
  if (text.includes('indépendance') || text.includes('souveraineté') || text.includes('royaume')) {
    return 'INDEPENDANCE_SOUVERAINETE';
  }
  if (text.includes('constitution') || text.includes('institution') || text.includes('république') || text.includes('réforme')) {
    return 'INSTITUTIONS_REFORMES';
  }
  if (text.includes('culture') || text.includes('patrimoine') || text.includes('écriture')) {
    return 'PATRIMOINE_CULTURE';
  }
  if (text.includes('insurrection') || text.includes('annexion') || text.includes('transition') || text.includes('politique')) {
    return 'HISTOIRE_POLITIQUE';
  }
  return 'EVENEMENTS_NATIONAUX';
}

export function buildHistoryDateChronology(
  dateItem: { id: string; year: string; exactDate: string; era?: string; titleFr?: string },
  stepYears = DEFAULT_PATRIMOINE_STEP_YEARS,
  referenceYear = new Date().getUTCFullYear(),
): HistoryDateTimelineMetadata {
  const verified = VERIFIED_DATE_SPECS[dateItem.id];
  const parsedSpans = parseSpansFromText(`${dateItem.year || ''} ${dateItem.exactDate || ''}`);
  const spans: YearSpan[] = verified
    ? [
        {
          startYear: Number(verified.startDate.slice(0, 4)),
          endYear: verified.endDate ? Number(verified.endDate.slice(0, 4)) : Number(verified.startDate.slice(0, 4)),
          startDate: verified.startDate,
          endDate: verified.endDate ?? null,
        },
      ]
    : parsedSpans.length > 0
      ? [parsedSpans[0]]
      : [];

  const startYear = spans[0]?.startYear ?? null;
  const endYear = spans[0]?.endYear ?? startYear;
  const isDateUnknown = startYear === null;
  const isMultiYear = Boolean(startYear !== null && endYear !== null && endYear > startYear);
  const categoryKey = inferDateCategory(dateItem);
  const categoryLabels = DATE_CATEGORY_LABELS[categoryKey];

  const periodBucketIds = isDateUnknown
    ? [UNKNOWN_PERIOD_ID]
    : computePeriodBucketIdsFromSpans(spans, stepYears, referenceYear);

  return {
    date: verified?.startDate || dateItem.exactDate || dateItem.year,
    startDate: verified?.startDate || (startYear ? `${startYear}-01-01` : null),
    endDate: verified?.endDate || (endYear ? `${endYear}-12-31` : null),
    startYear,
    endYear,
    isMultiYear,
    isDateUnknown,
    categoryKey,
    category: categoryLabels.fr,
    categoryMg: categoryLabels.mg,
    eventTypeFr: verified?.eventTypeFr || dateItem.era || 'Jalon historique',
    eventTypeMg: verified?.eventTypeMg || dateItem.era || 'Vanin’andro manan-tantara',
    periodBucketIds,
    sources: verified?.sources || [
      {
        title: dateItem.titleFr || 'Archives historiques de Madagascar',
        organization: 'Référentiel Kanto MG',
        year: dateItem.year,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Enrichissement des Emblèmes & Sceaux d'État
// ---------------------------------------------------------------------------
export function buildNationalEmblemChronology(
  emblem: { id: string; period: string; government: string },
  stepYears = DEFAULT_PATRIMOINE_STEP_YEARS,
  referenceYear = new Date().getUTCFullYear(),
): NationalEmblemTimelineMetadata {
  const spans = parseSpansFromText(emblem.period);
  const startYear = spans[0]?.startYear ?? null;
  const isOngoing = Boolean(spans[0]?.isOngoing);
  const endYear = isOngoing ? null : (spans[0]?.endYear ?? startYear);
  const isDateUnknown = spans.length === 0;
  const gov = (emblem.government || '').toLowerCase();

  let regimeType = 'REPUBLIQUE';
  let regimeLabelFr = 'République';
  let regimeLabelMg = 'Repoblika';
  if (gov.includes('royaume') || gov.includes('fanjakan')) {
    regimeType = 'ROYAUTE';
    regimeLabelFr = 'Royauté';
    regimeLabelMg = 'Fanjakana Mpanjaka';
  } else if (gov.includes('colonie')) {
    regimeType = 'COLONIAL';
    regimeLabelFr = 'Période Coloniale';
    regimeLabelMg = 'Zanatany';
  } else if (gov.includes('primature') || gov.includes('premier ministre')) {
    regimeType = 'INSTITUTIONS';
    regimeLabelFr = 'Institutions & Primature';
    regimeLabelMg = 'Andrim-panjakana';
  }

  return {
    startYear,
    endYear,
    isOngoing,
    isDateUnknown,
    regimeType,
    regimeLabelFr,
    regimeLabelMg,
    periodBucketIds: isDateUnknown
      ? [UNKNOWN_PERIOD_ID]
      : computePeriodBucketIdsFromSpans(spans, stepYears, referenceYear),
  };
}

// ---------------------------------------------------------------------------
// Générateur de périodes dynamiques (aucune période vide inventée)
// ---------------------------------------------------------------------------
export function generateDynamicPeriodsFromItems<T extends { chronology: { periodBucketIds: string[] } }>(
  items: T[],
): { periods: TimelinePeriodRange[]; unknownCount: number } {
  const periodMap = new Map<string, { startYear: number; endYear: number; count: number }>();
  let unknownCount = 0;

  for (const item of items) {
    const seenForItem = new Set<string>();
    for (const bucketId of item.chronology.periodBucketIds) {
      if (seenForItem.has(bucketId)) continue;
      seenForItem.add(bucketId);

      if (bucketId === UNKNOWN_PERIOD_ID) {
        unknownCount++;
        continue;
      }
      const parsed = parsePeriodId(bucketId);
      if (parsed) {
        const key = `${parsed.startYear}-${parsed.endYear}`;
        const prev = periodMap.get(key);
        periodMap.set(key, {
          startYear: parsed.startYear,
          endYear: parsed.endYear,
          count: (prev?.count || 0) + 1,
        });
      }
    }
  }

  const periods: TimelinePeriodRange[] = Array.from(periodMap.entries())
    .sort((a, b) => a[1].startYear - b[1].startYear || a[1].endYear - b[1].endYear)
    .map(([id, info]) => ({
      id,
      startYear: info.startYear,
      endYear: info.endYear,
      label: `${info.startYear}–${info.endYear}`,
      count: info.count,
    }));

  return { periods, unknownCount };
}

export function applyTimelinePagination<T>(
  items: T[],
  page?: number,
  limit?: number,
): { items: T[]; total: number; page: number; limit: number; hasMore: boolean } {
  const total = items.length;
  const safeLimit = limit && limit > 0 ? Math.min(limit, 100) : total || 20;
  const safePage = page && page > 0 ? page : 1;
  const start = (safePage - 1) * safeLimit;
  const sliced = items.slice(start, start + safeLimit);
  return {
    items: sliced,
    total,
    page: safePage,
    limit: safeLimit,
    hasMore: start + sliced.length < total,
  };
}
