import {
  ContentLocale,
  EpistemicStatus,
  HeritageDisplayLayout,
  HeritagePole,
  HeritageTranslationStatus,
} from '../../generated/prisma/client.js';

export interface PoleDefinition {
  pole: HeritagePole;
  slug: string;
  orderIndex: number;
  icon: string;
  accentColor: string;
  defaultLayout: HeritageDisplayLayout;
  titleFr: string;
  titleMg: string;
  subtitleFr: string;
  subtitleMg: string;
  descriptionFr: string;
  descriptionMg: string;
}

export const HERITAGE_POLES_META: Record<HeritagePole, PoleDefinition> = {
  HISTORY_KINGDOMS: {
    pole: HeritagePole.HISTORY_KINGDOMS,
    slug: 'histoire-royaumes',
    orderIndex: 1,
    icon: 'Crown',
    accentColor: '#9C4221',
    defaultLayout: HeritageDisplayLayout.TIMELINE,
    titleFr: 'Histoire & Royaumes',
    titleMg: 'Tantara sy Fanjakana',
    subtitleFr: 'Lignées royales, souverains, Rova et républiques',
    subtitleMg: 'Fanjakana nifandimby, mpanjaka, Rova ary ny Repoblika',
    descriptionFr:
      'Parcourez les royaumes anciens, les palais sacrés, la période coloniale et les républiques successives à travers la chronologie de Madagascar.',
    descriptionMg:
      "Fantaro ny tantaran'ireo fanjakana nialoha ny fanjanahantany, ireo Rova sy lapa, ary ny dingana lehibe nodiavin'i Madagasikara.",
  },
  GREAT_FIGURES: {
    pole: HeritagePole.GREAT_FIGURES,
    slug: 'grandes-figures',
    orderIndex: 2,
    icon: 'Award',
    accentColor: '#C58B38',
    defaultLayout: HeritageDisplayLayout.PORTRAIT,
    titleFr: 'Grandes Figures',
    titleMg: 'Olo-manan-kaja & Mpisava lalana',
    subtitleFr: 'Héros, écrivains, scientifiques, femmes d’exception',
    subtitleMg: 'Mahery fo, mpanoratra, mpahay siansa ary vehivavy niavaka',
    descriptionFr:
      'Portraits documentés des personnalités politiques, intellectuelles, littéraires, artistiques et scientifiques qui ont façonné Madagascar.',
    descriptionMg:
      "Tantara sy zava-bitan'ireo Malagasy nandray anjara tamin'ny fandrosoana ara-tsaina, ara-tsiansa, ara-kanto sy ara-politika.",
  },
  GEOGRAPHY_HERITAGE: {
    pole: HeritagePole.GEOGRAPHY_HERITAGE,
    slug: 'geographie-patrimoine',
    orderIndex: 3,
    icon: 'Compass',
    accentColor: '#4A6741',
    defaultLayout: HeritageDisplayLayout.MAP,
    titleFr: 'Géographie & Patrimoine',
    titleMg: 'Jeografia sy Harem-pirenena',
    subtitleFr:
      '6 provinces, 23 régions, parcs nationaux et espèces endémiques',
    subtitleMg:
      'Faritany 6, Faritra 23, valan-javaboary ary zava-maniry manokana',
    descriptionFr:
      'Explorez les six provinces historiques, les vingt-trois régions actuelles, leurs districts, massifs montagneux, fleuves et trésors naturels.',
    descriptionMg:
      'Tsidiho ireo faritany 6 sy faritra 23 eto Madagasikara, ny tendrombohitra sy renirano, ary ny harena voajanahary tsy hita raha tsy eto.',
  },
  SYMBOLS_IDENTITY: {
    pole: HeritagePole.SYMBOLS_IDENTITY,
    slug: 'symboles-identite',
    orderIndex: 4,
    icon: 'ShieldCheck',
    accentColor: '#2C4075',
    defaultLayout: HeritageDisplayLayout.MUSEUM,
    titleFr: 'Symboles & Identité',
    titleMg: 'Marika sy Fombam-pirenena',
    subtitleFr:
      'Drapeau, hymne, armoiries, billets, constitutions et institutions',
    subtitleMg:
      'Saina, hiram-pirenena, mari-piandrianana, vola taratasy ary Lalàmpanorenana',
    descriptionFr:
      'Cabinet muséal des symboles nationaux, billets historiques malgaches, grandes dates civiques et repères constitutionnels.',
    descriptionMg:
      "Tahiry ofisialin'ny mariky ny fiandrianam-pirenena, ny tantaran'ny vola malagasy, ny daty manan-tantara ary ireo andrim-panjakana.",
  },
  MYTHS_LEGENDARY: {
    pole: HeritagePole.MYTHS_LEGENDARY,
    slug: 'mythes-legendes',
    orderIndex: 5,
    icon: 'BookOpen',
    accentColor: '#7A4E2D',
    defaultLayout: HeritageDisplayLayout.NARRATIVE,
    titleFr: 'Mythes & Traditions orales',
    titleMg: 'Angano, Lovantsofina sy Finoana nentin-drazana',
    subtitleFr: 'Cosmogonie, Zanahary, Vazimba, récits légendaires et valeurs',
    subtitleMg:
      'Zanahary, Vazimba, tantara am-bava ary ny fahendrena nentin-drazana',
    descriptionFr:
      'Découverte respectueuse des récits fondateurs, légendes régionales et traditions orales, distinctement qualifiés selon leur statut de transmission.',
    descriptionMg:
      "Famantarana ny angano fototra, ny lovantsofina isam-paritra ary ny finoana nentin-drazana, miaraka amin'ny fanavahana mazava avy amin'ny tantara voasoratra.",
  },
};

export const EPISTEMIC_META: Record<
  EpistemicStatus,
  {
    labelFr: string;
    labelMg: string;
    shortFr: string;
    shortMg: string;
    requiresSourceToPublish: boolean;
  }
> = {
  HISTORICAL_FACT: {
    labelFr: 'Fait historique documenté',
    labelMg: 'Zava-misy ara-tantara voaporofo',
    shortFr: 'Fait historique',
    shortMg: 'Tantara voamarina',
    requiresSourceToPublish: true,
  },
  HISTORICAL_HYPOTHESIS: {
    labelFr: 'Hypothèse historiographique',
    labelMg: 'Fandinihana na petra-kevitra ara-tantara',
    shortFr: 'Hypothèse scientifique',
    shortMg: 'Petra-kevitra',
    requiresSourceToPublish: false,
  },
  ORAL_TRADITION: {
    labelFr: 'Tradition orale (Lovantsofina)',
    labelMg: 'Lovantsofina nifandovana',
    shortFr: 'Tradition orale',
    shortMg: 'Lovantsofina',
    requiresSourceToPublish: false,
  },
  LEGEND: {
    labelFr: 'Récit légendaire populaire',
    labelMg: 'Angano sy tantara malaza',
    shortFr: 'Légende',
    shortMg: 'Angano / Tantara malaza',
    requiresSourceToPublish: false,
  },
  ANCESTRAL_BELIEF: {
    labelFr: 'Croyance & Cosmogonie ancestrale',
    labelMg: 'Finoana sy fomba amam-panao nentin-drazana',
    shortFr: 'Croyance ancestrale',
    shortMg: 'Finoana nentin-drazana',
    requiresSourceToPublish: false,
  },
};

export function normalizeContentLocale(lang?: string | null): ContentLocale {
  const clean = String(lang || 'fr')
    .trim()
    .toLowerCase();
  if (clean === 'mg' || clean === 'mlg') {
    return ContentLocale.MG;
  }
  return ContentLocale.FR;
}

export interface TranslationSelectionResult<
  T extends { locale: ContentLocale; status: HeritageTranslationStatus },
> {
  active: T | null;
  isFallback: boolean;
  requestedLocale: ContentLocale;
  availableLocales: ContentLocale[];
}

export function selectPublishedTranslation<
  T extends { locale: ContentLocale; status: HeritageTranslationStatus },
>(
  translations: T[],
  requestedLocale: ContentLocale,
  strictLocale = false,
): TranslationSelectionResult<T> {
  const published = translations.filter(
    (t) => t.status === HeritageTranslationStatus.PUBLISHED,
  );
  const availableLocales = published.map((t) => t.locale);

  const exact = published.find((t) => t.locale === requestedLocale) || null;
  if (exact) {
    return {
      active: exact,
      isFallback: false,
      requestedLocale,
      availableLocales,
    };
  }

  if (strictLocale || published.length === 0) {
    return {
      active: null,
      isFallback: false,
      requestedLocale,
      availableLocales,
    };
  }

  return {
    active: published[0],
    isFallback: true,
    requestedLocale,
    availableLocales,
  };
}

export interface DynamicTimelineBucket {
  id: string;
  startYear: number | null;
  endYear: number | null;
  label: string;
  count: number;
}

export function buildDynamicTimelineBuckets(
  items: { startYear: number | null; endYear: number | null }[],
  stepYears = 50,
): DynamicTimelineBucket[] {
  const step = Math.max(10, Math.min(100, stepYears));
  const map = new Map<number, number>();
  let unknownCount = 0;

  for (const item of items) {
    if (item.startYear === null || item.startYear === undefined) {
      unknownCount += 1;
      continue;
    }
    const yStart = item.startYear;
    const yEnd = item.endYear ?? item.startYear;
    const minBucket = Math.floor(yStart / step) * step;
    const maxBucket = Math.floor(yEnd / step) * step;

    for (let b = minBucket; b <= maxBucket; b += step) {
      const bEnd = b + step;
      if (yStart < bEnd && yEnd >= b) {
        map.set(b, (map.get(b) || 0) + 1);
      }
    }
  }

  const buckets: DynamicTimelineBucket[] = Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([start, count]) => ({
      id: `${start}-${start + step}`,
      startYear: start,
      endYear: start + step,
      label: `${start} – ${start + step}`,
      count,
    }));

  if (unknownCount > 0) {
    buckets.push({
      id: 'UNKNOWN',
      startYear: null,
      endYear: null,
      label: 'Dates non précisées',
      count: unknownCount,
    });
  }

  return buckets;
}
