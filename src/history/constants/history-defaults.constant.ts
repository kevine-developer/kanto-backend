/**
 * Constantes initiales des données du module Histoire, Mémoire & Patrimoine de Madagascar
 * Utilisées pour le bootstrap automatique et les scripts de seed (PostgreSQL).
 */

export interface DefaultCivicLesson {
  id: string;
  category: string[];
  titleFr: string;
  titleMg: string;
  descriptionFr: string;
  descriptionMg: string;
  imageUrl?: string | null;
  status: boolean;
  orderIndex: number;
}

export interface DefaultPresident {
  id: string;
  name: string;
  titleFr: string;
  titleMg: string;
  republic: string;
  republicMg: string;
  period: string;
  quoteFr?: string | null;
  quoteMg?: string | null;
  bioFr: string;
  bioMg: string;
  achievementsFr: string[];
  achievementsMg: string[];
  badgeColor?: string;
  imageUrl?: string | null;
  orderIndex: number;
  status: 'PUBLISHED';
}

export interface DefaultBanknote {
  id: string;
  valueAriary: number;
  valueFmg: number;
  titleFr: string;
  titleMg: string;
  series: string;
  seriesLabelFr: string;
  seriesLabelMg: string;
  period: string;
  colorLight: string;
  colorDark: string;
  obverseDescriptionFr?: string | null;
  obverseDescriptionMg?: string | null;
  reverseDescriptionFr?: string | null;
  reverseDescriptionMg?: string | null;
  symbolismFr?: string | null;
  symbolismMg?: string | null;
  securityFeaturesFr?: string[];
  imageUrl?: string | null;
  imageUrlVerso?: string | null;
  isComingSoon?: boolean;
  orderIndex: number;
  status: 'PUBLISHED';
}

export interface BanknoteHistoricalSeriesMeta {
  code: string;
  numizonId?: string;
  labelFr: string;
  labelMg: string;
  period: string;
  institutionFr: string;
  institutionMg: string;
  currencyType: 'FRANC_COLONIAL' | 'FMG' | 'ARIARY';
  colorLight: string;
  colorDark: string;
}

export const HISTORICAL_BANKNOTE_SERIES: Record<
  string,
  BanknoteHistoricalSeriesMeta
> = {
  MDG105: {
    code: 'MDG105',
    numizonId: 'MDG105',
    labelFr: 'Colonie de Madagascar (1917)',
    labelMg: 'Zanatany Madagasikara (1917)',
    period: '1917',
    institutionFr: 'Gouvernement Général de Madagascar',
    institutionMg: 'Fitondrana Ankapobeny Madagasikara',
    currencyType: 'FRANC_COLONIAL',
    colorLight: '#5A4A2A',
    colorDark: '#7A6540',
  },
  MDG100: {
    code: 'MDG100',
    numizonId: 'MDG100',
    labelFr: 'Banque de Madagascar (1926-1947)',
    labelMg: 'Banky Madagasikara (1926-1947)',
    period: '1926 - 1947',
    institutionFr: 'Banque de Madagascar',
    institutionMg: 'Banky Madagasikara',
    currencyType: 'FRANC_COLONIAL',
    colorLight: '#6B4A1E',
    colorDark: '#8C6330',
  },
  MDG150: {
    code: 'MDG150',
    numizonId: 'MDG150',
    labelFr: 'Banque de Madagascar et des Comores (1950-1951)',
    labelMg: 'Banky Madagasikara sy Kaomaoro (1950-1951)',
    period: '1950 - 1951',
    institutionFr: 'Banque de Madagascar et des Comores',
    institutionMg: 'Banky Madagasikara sy Kaomaoro',
    currencyType: 'FRANC_COLONIAL',
    colorLight: '#4A3B2C',
    colorDark: '#6B543E',
  },
  MDG200: {
    code: 'MDG200',
    numizonId: 'MDG200',
    labelFr: "Institut d'Émission Malgache (1961)",
    labelMg: "Institut d'Émission Malgache (1961)",
    period: '1961',
    institutionFr: "Institut d'Émission Malgache",
    institutionMg: "Institut d'Émission Malgache",
    currencyType: 'FMG',
    colorLight: '#2A6B3D',
    colorDark: '#3D9455',
  },
  MDG250: {
    code: 'MDG250',
    numizonId: 'MDG250',
    labelFr: "Institut d'Émission Malgache (1964-1970)",
    labelMg: "Institut d'Émission Malgache (1964-1970)",
    period: '1964 - 1970',
    institutionFr: "Institut d'Émission Malgache (1ère République)",
    institutionMg: "Institut d'Émission Malgache (Repoblika Voalohany)",
    currencyType: 'FMG',
    colorLight: '#3D6B4A',
    colorDark: '#5A9465',
  },
  MDG300: {
    code: 'MDG300',
    numizonId: 'MDG300',
    labelFr: 'Banque Centrale de la République Malgache (1974-1975)',
    labelMg: "Banky Foiben'ny Repoblika Malagasy (1974-1975)",
    period: '1974 - 1975',
    institutionFr: 'Banque Centrale de la République Malgache',
    institutionMg: "Banky Foiben'ny Repoblika Malagasy",
    currencyType: 'FMG',
    colorLight: '#4A5D6E',
    colorDark: '#677E94',
  },
  MDG400: {
    code: 'MDG400',
    numizonId: 'MDG400',
    labelFr: 'Banque Centrale de Madagascar (1983-1993)',
    labelMg: "Banky Foiben'i Madagasikara (1983-1993)",
    period: '1983 - 1993',
    institutionFr: 'Banque Centrale de Madagascar (2ème République)',
    institutionMg: "Banky Foiben'i Madagasikara (Repoblika Faharoa)",
    currencyType: 'FMG',
    colorLight: '#8C5030',
    colorDark: '#B87050',
  },
  MDG450: {
    code: 'MDG450',
    numizonId: 'MDG450',
    labelFr: 'Banque Centrale de Madagascar (1994-1998)',
    labelMg: "Banky Foiben'i Madagasikara (1994-1998)",
    period: '1994 - 1998',
    institutionFr: 'Banque Centrale de Madagascar (3ème République)',
    institutionMg: "Banky Foiben'i Madagasikara (Repoblika Fahatelo)",
    currencyType: 'FMG',
    colorLight: '#7A6330',
    colorDark: '#A38B4A',
  },
  MDG460: {
    code: 'MDG460',
    numizonId: 'MDG460',
    labelFr: 'Banque Centrale de Madagascar (2003)',
    labelMg: "Banky Foiben'i Madagasikara (2003)",
    period: '2003',
    institutionFr: 'Banque Centrale de Madagascar (Réforme Ariary 2003)',
    institutionMg: "Banky Foiben'i Madagasikara (Fiovana Ariary 2003)",
    currencyType: 'ARIARY',
    colorLight: '#5C3D7A',
    colorDark: '#7A5AA3',
  },
  MDG465: {
    code: 'MDG465',
    numizonId: 'MDG465',
    labelFr: 'Banque Centrale de Madagascar (2004-2006)',
    labelMg: "Banky Foiben'i Madagasikara (2004-2006)",
    period: '2004 - 2006',
    institutionFr: 'Banque Centrale de Madagascar',
    institutionMg: "Banky Foiben'i Madagasikara",
    currencyType: 'ARIARY',
    colorLight: '#6B4370',
    colorDark: '#945D9A',
  },
  MDG470: {
    code: 'MDG470',
    numizonId: 'MDG470',
    labelFr: 'Banque Centrale de Madagascar (2007)',
    labelMg: "Banky Foiben'i Madagasikara (2007)",
    period: '2007',
    institutionFr: 'Banque Centrale de Madagascar',
    institutionMg: "Banky Foiben'i Madagasikara",
    currencyType: 'ARIARY',
    colorLight: '#35667A',
    colorDark: '#4B8BA6',
  },
  MDG475: {
    code: 'MDG475',
    numizonId: 'MDG475',
    labelFr: 'Banque Centrale de Madagascar (2007-2015)',
    labelMg: "Banky Foiben'i Madagasikara (2007-2015)",
    period: '2007 - 2015',
    institutionFr: 'Banque Centrale de Madagascar',
    institutionMg: "Banky Foiben'i Madagasikara",
    currencyType: 'ARIARY',
    colorLight: '#70539B',
    colorDark: '#513C70',
  },
  SERIE_2017: {
    code: 'SERIE_2017',
    numizonId: 'MDG500',
    labelFr: 'Banque Centrale de Madagascar (2017 - Présent)',
    labelMg: "Banky Foiben'i Madagasikara (2017 - Ankehitriny)",
    period: '2017 - Présent',
    institutionFr: 'Banque Centrale de Madagascar (Série 2017)',
    institutionMg: "Banky Foiben'i Madagasikara (Andiany 2017)",
    currencyType: 'ARIARY',
    colorLight: '#2C4075',
    colorDark: '#3E5AA1',
  },
  COLONIAL: {
    code: 'COLONIAL',
    numizonId: 'MDG100',
    labelFr: 'Période Coloniale — Franc Malgache (1925-1960)',
    labelMg: 'Vanim-potoana Zanatany — Faranka Malagasy (1925-1960)',
    period: '1925 - 1960',
    institutionFr: "Banque de Madagascar / Institut d'Émission",
    institutionMg: "Banky Madagasikara / Institut d'Émission",
    currencyType: 'FRANC_COLONIAL',
    colorLight: '#6B4A1E',
    colorDark: '#8C6330',
  },
  SERIE_FMG: {
    code: 'SERIE_FMG',
    numizonId: 'MDG250',
    labelFr: 'Franc Malgache — Républiques (1960-2003)',
    labelMg: 'Faranka Malagasy — Repoblika (1960-2003)',
    period: '1960 - 2003',
    institutionFr: "Institut d'Émission / Banque Centrale",
    institutionMg: "Institut d'Émission / Banky Foibe",
    currencyType: 'FMG',
    colorLight: '#78350F',
    colorDark: '#A16207',
  },
  SERIE_2003: {
    code: 'SERIE_2003',
    numizonId: 'MDG460',
    labelFr: 'Série 2003 — Transition FMG vers Ariary',
    labelMg: 'Andiany 2003 — Fiovana FMG ho Ariary',
    period: '2003 - 2017',
    institutionFr: 'Banque Centrale de Madagascar',
    institutionMg: "Banky Foiben'i Madagasikara",
    currencyType: 'ARIARY',
    colorLight: '#5C3D7A',
    colorDark: '#7A5AA3',
  },
};

export interface DefaultProvinceBlason {
  id: string;
  province: string;
  chefLieu: string;
  titleFr: string;
  titleMg: string;
  color: string;
  bgLight: string;
  borderLight: string;
  descriptionFr: string;
  descriptionMg: string;
  symbols: Array<{
    labelFr: string;
    labelMg: string;
    meaningFr: string;
    meaningMg: string;
  }>;
  keyFactsFr: string[];
  keyFactsMg: string[];
  imageUrl?: string | null;
  orderIndex: number;
  status: 'PUBLISHED';
}

export interface DefaultNatureEmblem {
  id: string;
  nameFr: string;
  nameMg: string;
  scientificName: string;
  type: string;
  statusFr: string;
  statusMg: string;
  descriptionFr: string;
  descriptionMg: string;
  culturalRoleFr: string;
  culturalRoleMg: string;
  proverbMg?: string | null;
  proverbFr?: string | null;
  accentColor?: string;
  imageUrl?: string | null;
  orderIndex: number;
  status: 'PUBLISHED';
}

export interface DefaultHistoryDate {
  id: string;
  year: string;
  exactDate: string;
  titleFr: string;
  titleMg: string;
  era: string;
  summaryFr: string;
  summaryMg: string;
  impactFr: string;
  impactMg: string;
  accentColor?: string;
  imageUrl?: string | null;
  orderIndex: number;
  status: 'PUBLISHED';
}

export interface DefaultNationalEmblem {
  id: string;
  period: string;
  imageUrl?: string | null;
  government: string;
  descriptionFr: string;
  descriptionMg?: string | null;
  notesFr?: string | null;
  notesMg?: string | null;
  orderIndex: number;
  status: 'PUBLISHED';
}

// =========================================================================
// 1. LEÇONS CIVIQUES & EXPLORATION THÉMATIQUE (11 leçons)
// =========================================================================
export const DEFAULT_CIVIC_LESSONS: DefaultCivicLesson[] = [
  {
    id: 'presidents-histoire',
    category: ['histoire', 'politique', 'république'],
    titleFr: 'Les Présidents de Madagascar',
    titleMg: 'Ireo Filoham-pirenena',
    descriptionFr:
      "Chronologie complète des chefs d'État de 1959 à nos jours, leurs citations et leurs mandats.",
    descriptionMg:
      "Tantaran'ireo filoha nifandimby nitondra ny Repoblika nanomboka tamin'ny 1959 ka hatramin'izao.",
    imageUrl:
      'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 0,
  },
  {
    id: 'billets-monnaies',
    category: ['culture-histoire', 'économie', 'patrimoine'],
    titleFr: 'Musée des Billets Malgaches',
    titleMg: 'Ireo Vola Taratasy Malagasy',
    descriptionFr:
      "L'art numismatique, le passage du Franc Malgache à l'Ariary et les symboles illustrés.",
    descriptionMg:
      "Ny tantara sy ny hevitr'ireo sary sy marika voasokitra amin'ny vola taratasy Ariary sy FMG.",
    imageUrl:
      'https://images.unsplash.com/photo-1621981386864-7221bc360f09?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 1,
  },
  {
    id: 'blasons-provinces',
    category: ['culture-histoire', 'territoire'],
    titleFr: 'Blasons des 6 Provinces',
    titleMg: 'Mari-paritany Enina',
    descriptionFr:
      "Découvrez les armoiries, les emblèmes et l'identité des six provinces de Madagascar.",
    descriptionMg:
      "Diniho ny tantara sy ny hevitr'ireo marika mandravaka ny faritany 6 eto Madagasikara.",
    imageUrl:
      'https://images.unsplash.com/photo-1524654458049-e36be0721fa2?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 2,
  },
  {
    id: 'nature-emblemes',
    category: ['écologie', 'nature', 'culture-histoire'],
    titleFr: 'Nature & Emblèmes Vivants',
    titleMg: 'Harena Voajanahary & Biby',
    descriptionFr:
      'Le Ravinala, les Baobabs séculaires, le Maki et le Zébu : trésors de notre biodiversité.',
    descriptionMg:
      "Ny Ravinala, ny Renala, ny Gidro ary ny Omby : reharehan'ny harena voajanahary malagasy.",
    imageUrl:
      'https://images.unsplash.com/photo-1574063413132-355dbfd83e25?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 3,
  },
  {
    id: 'dates-histoire',
    category: ['histoire', 'culture-histoire'],
    titleFr: 'Grandes Dates de la Nation',
    titleMg: "Vanin'andro Manan-tantara",
    descriptionFr:
      'Revivez les moments clés et les jalons patriotiques qui ont façonné le destin de Madagascar.',
    descriptionMg:
      "Ireo andro manan-danja nanamarika ny tantara, ny ady ho an'ny fahafahana ary ny firenena.",
    imageUrl:
      'https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 4,
  },
  {
    id: 'emblemes-sceaux',
    category: ['histoire', 'culture-histoire', 'république'],
    titleFr: "Sceaux & Emblèmes d'État",
    titleMg: 'Tombo-kase & Mari-panjakana',
    descriptionFr:
      'Périodes, illustrations officielles, gouvernements successifs et notes historiques des sceaux nationaux.',
    descriptionMg:
      "Ireo mari-piandrianana, tombo-kase ofisialy ary ny teny filamatra nifandimby teo amin'ny tantaram-pirenena.",
    imageUrl:
      'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 5,
  },
  {
    id: 'symboles-histoire',
    category: ['culture-histoire', 'valeurs'],
    titleFr: 'Nos Symboles & Notre Histoire',
    titleMg: 'Marika sy Tantara Ireharehantsika',
    descriptionFr:
      "Découvre le drapeau tricolore, l'hymne national, le fihavanana et notre mémoire collective.",
    descriptionMg:
      'Fantaro ny sainam-pirenena, ny hira, ny fihavanana ary ny tantara iombonana.',
    imageUrl:
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 6,
  },
  {
    id: 'institutions',
    category: ['institutions'],
    titleFr: 'Qui Fait Quoi ?',
    titleMg: 'Iza no Manao Inona ?',
    descriptionFr:
      'Le rôle du Président, des députés, du gouvernement et des institutions républicaines.',
    descriptionMg:
      "Asan'ny filoha, solombavambahoaka, ary ireo andrim-panjakana mpanapa-kevitra.",
    imageUrl:
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 7,
  },
  {
    id: 'citoyennete-droits-vote',
    category: ['citoyenneté', 'valeurs'],
    titleFr: 'Tes Droits, Tes Devoirs !',
    titleMg: 'Zo sy Adidy Nao',
    descriptionFr:
      "Comprends tes droits fondamentaux, la liberté d'expression et l'importance civique du vote.",
    descriptionMg:
      'Fantaro ny zo, fahalalahana miteny ary ny maha-zava-dehibe ny fifidianana.',
    imageUrl:
      'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 8,
  },
  {
    id: 'vivre-ensemble',
    category: ['valeurs', 'citoyenneté'],
    titleFr: 'Vivre Ensemble en Harmonie',
    titleMg: 'Miaina Miaraka Am-pilaminana',
    descriptionFr:
      'Respect mutuel, tolérance, solidarité et pratique ancestrale du valin-tanana.',
    descriptionMg:
      "Fifanajana, fandeferana, firaisankina ary ny soatoavina malagasy amin'ny valin-tanana.",
    imageUrl:
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 9,
  },
  {
    id: 'ecologie-civisme',
    category: ['écologie', 'citoyenneté', 'valeurs'],
    titleFr: 'Agir pour la Terre & la Société',
    titleMg: "Mihetsika ho an'ny Tany sy ny Fiarahamonina",
    descriptionFr:
      'Les bons gestes écologiques et citoyens : protection de la faune, propreté et reboisement.',
    descriptionMg:
      'Fihetsika tsara ho an’ny tontolo iainana sy ny tanàna: fikajiana ny natiora sy ny fahadiovana.',
    imageUrl:
      'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&auto=format&fit=crop&q=80',
    status: true,
    orderIndex: 10,
  },
];

// =========================================================================
// 2. LES PRÉSIDENTS & CHEFS D'ÉTAT DE MADAGASCAR (1959 - Présent, chronologique)
// =========================================================================
export const DEFAULT_PRESIDENTS: DefaultPresident[] = [
  {
    id: 'tsiranana',
    name: 'Philibert Tsiranana',
    titleFr: "Père de l'Indépendance",
    titleMg: "Rain'ny Fahaleovantena",
    republic: '1ère République',
    republicMg: 'Repoblika Voalohany',
    period: '1959 - 1972',
    quoteFr: '« La paix est le premier capital d’une nation. »',
    quoteMg: '« Ny fandriampahalemana no fototry ny fampandrosoana. »',
    bioFr:
      "Instituteur originaire d'Anahidrano (Majunga), il proclame l'indépendance de Madagascar le 26 juin 1960 et fonde le Parti Social Démocrate (PSD). Il prône un socialisme pragmatique et le développement agricole.",
    bioMg:
      "Mpampianatra avy any Anahidrano (Mahajanga), nanambara ny fahaleovantenan'i Madagasikara tamin'ny 26 jona 1960. Nitarika ny antoko PSD ary nanandratra ny fambolena sy ny fihavanana.",
    achievementsFr: [
      "Proclamation de l'Indépendance nationale (26 Juin 1960)",
      'Création des infrastructures universitaires et scolaires provinciales',
      "Mise en place de l'administration républicaine moderne",
    ],
    achievementsMg: [
      'Fanambarana ny Fahaleovantena (26 Jona 1960)',
      'Fananganana sekoly sy oniversite manerana ny Nosy',
      'Fandaminana ny fitantanan-draharaham-panjakana',
    ],
    badgeColor: '#2A6B3D',
    imageUrl: null,
    orderIndex: 0,
    status: 'PUBLISHED',
  },
  {
    id: 'ramanantsoa',
    name: 'Général Gabriel Ramanantsoa',
    titleFr: 'Chef du Gouvernement Militaire',
    titleMg: "Lehiben'ny Governemanta Miaramila",
    republic: 'Transition Militaire',
    republicMg: 'Tetezamita Miaramila',
    period: '1972 - 1975',
    quoteFr:
      '« C’est dans la discipline et la rigueur que le pays se relève. »',
    quoteMg:
      '« Amin’ny filaminana sy ny fitsipi-pifehezana no hanarenana ny firenena. »',
    bioFr:
      'Général de division diplômé de Saint-Cyr, il reçoit les pleins pouvoirs du Président Tsiranana à la suite des événements de mai 1972. Il amorce la renégociation des accords de coopération et la malgachisation.',
    bioMg:
      "Jeneraly nahazo fiofanana tao Saint-Cyr, nandray ny fahefana feno taorian'ny hetsika tamin'ny Mey 1972. Nanomboka ny fandinihana indray ny fiaraha-miasa sy ny fanagasiana.",
    achievementsFr: [
      'Renégociation des accords de coopération franco-malgaches (1973)',
      'Sortie de la zone Franc CFA et création de la Banque Centrale',
      "Réforme de la politique d'enseignement national",
    ],
    achievementsMg: [
      "Fandinihana indray ny fifanarahana tamin'ny Frantsay (1973)",
      'Fialana tamin’ny faritra Franc CFA sy famoronana ny Banky Foibe',
      'Fanavaozana ny fampianarana malagasy',
    ],
    badgeColor: '#4A5D6E',
    imageUrl: null,
    orderIndex: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'ratsimandrava',
    name: 'Colonel Richard Ratsimandrava',
    titleFr: 'Héros National du Fokonolona',
    titleMg: "Maherifon'ny Fokonolona",
    republic: 'Transition Militaire (6 Jours)',
    republicMg: 'Tetezamita Miaramila (6 Andro)',
    period: '5 - 11 Février 1975',
    quoteFr: '« Tsy hiamboho adidy aho, mon Général ! »',
    quoteMg: '« Tsy hiamboho adidy aho, mon Général ! »',
    bioFr:
      'Officier intègre et visionnaire, il théorise la maîtrise populaire du développement par le Fokonolona. Son mandat tragique de 6 jours est interrompu par son assassinat le 11 février 1975 à Ambohijatovo.',
    bioMg:
      "Manamboninahitra mendrika sy nahitsy, nanandratra ny Fokonolona ho fototry ny fampandrosoana. Nisy namono tamin'ny fomba mampalahelo tamin'ny 11 febroary 1975 tao Ambohijatovo.",
    achievementsFr: [
      'Consécration constitutionnelle du rôle décisionnel du Fokonolona',
      "Doctrine de l'auto-développement villageois et communautaire",
      'Symbole impérissable du sens du devoir républicain',
    ],
    achievementsMg: [
      'Fampanjakana ny Fokonolona sy ny fitsinjaram-pahefana',
      'Fampandrosoana miainga eny ifotony',
      'Fakan-tahaka amin’ny fitiavan-tanindrazana sy tsy fiambohoana adidy',
    ],
    badgeColor: '#9B3D3D',
    imageUrl: null,
    orderIndex: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'andriamahazo',
    name: 'Général Gilles Andriamahazo',
    titleFr: 'Président du Directoire Militaire',
    titleMg: "Filohan'ny Direktoara Miaramila",
    republic: 'Transition Militaire (Directoire)',
    republicMg: 'Tetezamita Miaramila (Direktoara)',
    period: 'Fév. - Juin 1975',
    quoteFr: '« Maintenir la cohésion nationale dans l’épreuve. »',
    quoteMg: '« Mitandro ny firaisam-pirenena ao anatin’ny fitsapana. »',
    bioFr:
      "Désigné à la tête du Directoire Militaire après l'assassinat du Colonel Richard Ratsimandrava, il assure l'ordre républicain et la stabilité de l'État pendant quatre mois avant de transmettre le pouvoir en juin 1975.",
    bioMg:
      "Nitarika ny Direktoara Miaramila taorian'ny nahafatesan'ny Kolonely Richard Ratsimandrava. Niantoka ny filaminam-panjakana nandritra ny efa-bolana talohan'ny namindrana ny fahefana tamin'ny Jona 1975.",
    achievementsFr: [
      'Préservation de la paix civile après la crise de février 1975',
      'Organisation de la continuité institutionnelle et administrative',
      'Transmission pacifique du pouvoir au Conseil Suprême de la Révolution',
    ],
    achievementsMg: [
      'Fiarovana ny filaminam-bahoaka taorian’ny Febroary 1975',
      'Fiantohana ny fitohizan’ny raharaham-panjakana',
      'Famindram-pahefana tamim-pilaminana tamin’ny Jona 1975',
    ],
    badgeColor: '#5B6770',
    imageUrl: null,
    orderIndex: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'ratsiraka',
    name: 'Didier Ratsiraka',
    titleFr: 'Fondateur de la 2ème République',
    titleMg: 'Mpanorina ny Repoblika Faharoa',
    republic: '2ème République',
    republicMg: 'Repoblika Faharoa',
    period: '1975 - 1993',
    quoteFr: '« La souveraineté de Madagascar est inaliénable. »',
    quoteMg:
      '« Tsy azo amidy na ovana ny fiandrianam-pirenen’i Madagasikara. »',
    bioFr:
      "Officier de marine surnommé l'Amiral, il accède au pouvoir en juin 1975 à la tête du Conseil Suprême de la Révolution et fonde la République Démocratique de Madagascar avec la Charte de la Révolution Socialiste (Boky Mena). Il dirige le pays durant toute la IIème République jusqu'à la transition démocratique de 1991-1993.",
    bioMg:
      "Manamboninahitra amin'ny Tafika an-dranomasina, nandray ny fitondrana tamin'ny Jona 1975 ary nanorina ny Repoblika Demokratika Malagasy tamin'ny alalan'ny Boky Mena. Nitarika ny Repoblika Faharoa hatramin'ny Martsa 1993.",
    achievementsFr: [
      'Adoption de la Charte de la Révolution Socialiste (Boky Mena, 1975)',
      'Création des universités décentralisées et diplomatie du non-alignement',
      "Construction du Palais d'État d'Iavoloha et des infrastructures nationales",
    ],
    achievementsMg: [
      'Fampiharana ny Boky Mena sy ny Repoblika Demokratika Malagasy (1975)',
      'Fananganana ny oniversite eny amin’ny faritany sy diplaomasia tsy miandany',
      'Fanorenana ny Lapam-panjakana Iavoloha sy rafitra nasionaly maro',
    ],
    badgeColor: '#8C4820',
    imageUrl: null,
    orderIndex: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'zafy',
    name: 'Professeur Albert Zafy',
    titleFr: 'Apôtre de la Démocratie & Fampihavanana',
    titleMg: 'Mpampianatra ny Demokrasia sy Fampihavanana',
    republic: '3ème République',
    republicMg: 'Repoblika Fahatelo',
    period: '1993 - 1996',
    quoteFr:
      '« Sans réconciliation nationale sincère, aucun essor n’est durable. »',
    quoteMg:
      '« Tsy misy fampandrosoana vanona raha tsy misy fampihavanana marina. »',
    bioFr:
      "Chirurgien thoracique de renommée mondiale surnommé « L'Homme au chapeau de paille », il conduit le mouvement des Forces Vives de 1991 et instaure un régime parlementaire prônant la réconciliation nationale.",
    bioMg:
      'Dokotera mpandidy fo malaza eran-tany, nitarika ny Hery Velona tamin’ny 1991. Nampihatra ny demokrasia parlemantera sy ny fampihavanam-pirenena marina.',
    achievementsFr: [
      'Adoption de la Constitution pluraliste de la 3ème République',
      'Création du Comité de Réconciliation Nationale (CRN)',
      'Liberté totale de la presse et du paysage audiovisuel',
    ],
    achievementsMg: [
      'Fandrafetana ny Lalàmpanorenana demokratika tamin’ny 1992',
      'Fametrahana ny fahalalahan’ny asa fanaovan-gazety sy ny fanehoan-kevitra',
      'Fisokafana tanteraka amin’ny hevitra marolafy',
    ],
    badgeColor: '#B57C1E',
    imageUrl: null,
    orderIndex: 5,
    status: 'PUBLISHED',
  },
  {
    id: 'ratsirahonana',
    name: 'Norbert Ratsirahonana',
    titleFr: 'Président par Intérim',
    titleMg: 'Filohan’ny Repoblika Mpisolo toerana',
    republic: '3ème République (Intérim)',
    republicMg: 'Repoblika Fahatelo (Vonjy maika)',
    period: 'Sept. 1996 - Fév. 1997',
    quoteFr: '« Le respect de la Constitution garantit la stabilité de la Nation. »',
    quoteMg: '« Ny fanajana ny Lalàmpanorenana no miantoka ny fitoniam-pirenena. »',
    bioFr:
      "Premier ministre et ancien président de la Haute Cour Constitutionnelle, il assure l'intérim de la présidence après l'empêchement du Professeur Albert Zafy et organise dans le calme l'élection présidentielle anticipée de 1996.",
    bioMg:
      "Praiminisitra sady Filohan'ny Fitsarana Avo momba ny Lalàmpanorenana teo aloha, nisolo toerana vonjimaika taorian'ny fanalana ny Profesora Albert Zafy ary nikarakara ny fifidianana filoham-pirenena tamin'ny 1996.",
    achievementsFr: [
      'Assurance de la transition constitutionnelle apaisée en 1996-1997',
      'Organisation du scrutin présidentiel démocratique et passation pacifique',
      'Maintien de la continuité des institutions judiciaires et républicaines',
    ],
    achievementsMg: [
      'Fiantohana ny filaminana ara-panjakana tamin’ny 1996-1997',
      'Fikarakarana ny fifidianana filoham-pirenena sy famindram-pahefana milamina',
      'Fiarovana ny fitohizan’ny andrim-panjakana repoblikana',
    ],
    badgeColor: '#6D5A7A',
    imageUrl: null,
    orderIndex: 6,
    status: 'PUBLISHED',
  },
  {
    id: 'ratsiraka-3eme-rep',
    name: 'Didier Ratsiraka',
    titleFr: 'Président de la 3ème République',
    titleMg: 'Filohan’ny Repoblika Fahatelo',
    republic: '3ème République',
    republicMg: 'Repoblika Fahatelo',
    period: '1997 - 2002',
    quoteFr: '« Il faut construire une République humaniste et écologique. »',
    quoteMg:
      '« Mila manangana Repoblika mandala ny maha-olona sy ny tontolo iainana isika. »',
    bioFr:
      "Vainqueur de l'élection présidentielle de 1996 au suffrage universel, l'Amiral Didier Ratsiraka revient à la magistrature suprême en février 1997 sous la IIIème République. Son mandat met l'accent sur la libéralisation économique, la révision constitutionnelle de 1998 et le projet des provinces autonomes jusqu'à la crise de 2002.",
    bioMg:
      "Voafidy tamin'ny fifidianana filoham-pirenena tamin'ny 1996 ary nandray ny fahefana tamin'ny Febroary 1997 tao anatin'ny Repoblika Fahatelo. Nampiroborobo ny fanavaozana ara-toekarena sy ny faritany mizakatena tamin'ny 1998 talohan'ny krizy tamin'ny 2002.",
    achievementsFr: [
      'Élection présidentielle de 1996 et retour démocratique en février 1997',
      'Révision constitutionnelle de 1998 instituant les provinces autonomes',
      "Relance des programmes de libéralisation économique et d'ouverture extérieure",
    ],
    achievementsMg: [
      'Fiverenana teo amin’ny fitondrana tamin’ny alalan’ny fifidianana demokratika (Feb. 1997)',
      'Fanitsiana ny Lalàmpanorenana tamin’ny 1998 nametraka ny faritany mizakatena',
      'Fampiroboroboana ny toekarena misokatra sy ny fifandraisana iraisam-pirenena',
    ],
    badgeColor: '#8C4820',
    imageUrl: null,
    orderIndex: 7,
    status: 'PUBLISHED',
  },
  {
    id: 'ravalomanana',
    name: 'Marc Ravalomanana',
    titleFr: 'Bâtisseur & Madagascar Action Plan',
    titleMg: 'Mpanorina sy Madagasikara Am-perinasa',
    republic: '3ème République',
    republicMg: 'Repoblika Fahatelo',
    period: '2002 - 2009',
    quoteFr: '« Aza matahotra, minoa fotsiny ihany ! »',
    quoteMg: '« Aza matahotra, minoa fotsiny ihany ! »',
    bioFr:
      "Entrepreneur autodidacte fondateur du groupe Tiko et ancien maire d'Antananarivo, il accède à la présidence en 2002. Son mandat est marqué par une croissance économique forte, la réhabilitation routière massive et le plan MAP.",
    bioMg:
      'Mpamorona ny orinasa Tiko sady Ben’ny tanànan’Antananarivo teo aloha. Nampiroborobo ny fotodrafitrasa, ny fanamboaran-dalana ary ny fanabeazana tamin’ny alalan’ny MAP.',
    achievementsFr: [
      "Adoption de l'Ariary comme monnaie officielle unique (2003)",
      'Réhabilitation et bitumage de milliers de kilomètres de routes nationales',
      'Lancement du Madagascar Action Plan (MAP) et essor agricole',
    ],
    achievementsMg: [
      'Famerenana ny Ariary ho vola ofisialy tokana (2003)',
      'Fanamboarana lalam-pirenena an’arivony kilometatra',
      'Fampiharana ny fandaharan’asa MAP sy fanampiana ny tantsaha',
    ],
    badgeColor: '#1E6B6B',
    imageUrl: null,
    orderIndex: 8,
    status: 'PUBLISHED',
  },
  {
    id: 'rajoelina-transition',
    name: 'Andry Nirina Rajoelina',
    titleFr: 'Président de la Haute Autorité de Transition',
    titleMg: "Filohan'ny Fahefana Avon'ny Tetezamita",
    republic: 'Transition (HAT)',
    republicMg: 'Tetezamita (HAT)',
    period: '2009 - 2014',
    quoteFr: '« Ny fitiavan-tanindrazana no hery mampiray antsika. »',
    quoteMg: '« Ny fitiavan-tanindrazana no hery mampiray antsika. »',
    bioFr:
      "Maire d'Antananarivo élu en 2007, il prend la tête de la Haute Autorité de Transition (HAT) en mars 2009 après la crise politique. Il pilote la transition institutionnelle, fait adopter par référendum la Constitution de la IVème République en 2010 et organise les élections de 2013 sans s'y présenter.",
    bioMg:
      "Ben'ny tanànan'Antananarivo voafidy tamin'ny 2007, nitarika ny Fahefana Avon'ny Tetezamita (HAT) tamin'ny Martsa 2009. Nanatanteraka ny fitsapankevi-bahoaka nametraka ny Repoblika faha-4 tamin'ny 2010 ary nikarakara ny fifidianana tamin'ny 2013.",
    achievementsFr: [
      'Présidence de la Haute Autorité de Transition (2009-2014)',
      'Promulgation de la Constitution de la IVème République (11 Décembre 2010)',
      'Création des hôpitaux Manara-penitra et organisation des élections de 2013',
    ],
    achievementsMg: [
      'Fitarihana ny Fahefana Avon’ny Tetezamita (2009-2014)',
      "Fampandaniana ny Lalàmpanorenan'ny Repoblika faha-4 (11 Desambra 2010)",
      'Fanorenana hopitaly manara-penitra sy fikarakarana ny fifidianana 2013',
    ],
    badgeColor: '#C57B27',
    imageUrl: null,
    orderIndex: 9,
    status: 'PUBLISHED',
  },
  {
    id: 'rajaonarimampianina',
    name: 'Hery Rajaonarimampianina',
    titleFr: 'Premier Président élu de la 4ème Rép.',
    titleMg: 'Filoha Voalohany voafidin’ny Repoblika Faha-4',
    republic: '4ème République',
    republicMg: 'Repoblika Fahaefatra',
    period: '2014 - 2018',
    quoteFr:
      '« Le redressement de notre patrie exige la réconciliation et l’apaisement. »',
    quoteMg:
      '« Ny fanarenana ny firenena dia mitaky fitoniana sy fifanatonana. »',
    bioFr:
      "Expert-comptable et ministre des Finances, il est élu premier président constitutionnel de la IVe République en décembre 2013 (investi en janvier 2014). Il assure le retour à l'ordre constitutionnel et réintègre Madagascar dans le concert des nations.",
    bioMg:
      "Manampahaizana momba ny kaonty sy Minisitry ny Vola teo aloha. Filoha voalohany voafidy tamin'ny Repoblika faha-4, namerina an'i Madagasikara teo amin'ny sehatra iraisam-pirenena.",
    achievementsFr: [
      "Retour à l'ordre constitutionnel reconnu par la communauté internationale",
      'Organisation réussie du XVIe Sommet de la Francophonie à Antananarivo (2016)',
      'Lancement de la nouvelle série moderne de billets en Ariary (2017)',
    ],
    achievementsMg: [
      "Famerenana an'i Madagasikara teo anivon'ny fianakaviambe iraisam-pirenena",
      'Fandraisana ny Fihaonana an-tampon’ny Frankôfônia tamin’ny 2016',
      'Famoahana ireo vola taratasy vaovao amin’ny Ariary tamin’ny 2017',
    ],
    badgeColor: '#2F4A75',
    imageUrl: null,
    orderIndex: 10,
    status: 'PUBLISHED',
  },
  {
    id: 'rakotovao',
    name: 'Rivo Rakotovao',
    titleFr: 'Président par Intérim (Président du Sénat)',
    titleMg: 'Filohan’ny Repoblika Mpisolo toerana',
    republic: '4ème République (Intérim)',
    republicMg: 'Repoblika Fahaefatra (Vonjy maika)',
    period: 'Sept. 2018 - Janv. 2019',
    quoteFr:
      '« La continuité de l’État repose sur le respect du calendrier électoral. »',
    quoteMg:
      '« Ny fitohizan’ny Fanjakana dia miankina amin’ny fanajana ny fifidianana. »',
    bioFr:
      "Président du Sénat, il assure conformément à l'article 52 de la Constitution l'intérim de la Présidence de la République à la suite de la démission de Hery Rajaonarimampianina pour se présenter à l'élection de 2018.",
    bioMg:
      "Filohan'ny Antenimierandoholona, nandray ny fitondrana vonjimaika araka ny andininy faha-52 amin'ny Lalàmpanorenana taorian'ny fametraham-pialan'i Hery Rajaonarimampianina hiatrika ny fifidianana 2018.",
    achievementsFr: [
      "Application stricte de l'article 52 de la Constitution de 2010",
      'Supervision impartiale des deux tours de l’élection présidentielle de 2018',
      'Passation démocratique du pouvoir en janvier 2019',
    ],
    achievementsMg: [
      'Fampiharana ara-dalàna ny andininy faha-52 amin’ny Lalàmpanorenana',
      'Fandrindrana ny fihodinana roa tamin’ny fifidianana filoham-pirenena 2018',
      'Famindram-pahefana demokratika tamin’ny Janoary 2019',
    ],
    badgeColor: '#516B8A',
    imageUrl: null,
    orderIndex: 11,
    status: 'PUBLISHED',
  },
  {
    id: 'rajoelina',
    name: 'Andry Nirina Rajoelina',
    titleFr: 'Président de la 4ème République',
    titleMg: "Filohan'ny Repoblika Fahaefatra",
    republic: '4ème République',
    republicMg: 'Repoblika Fahaefatra',
    period: '2019 - Oct. 2025',
    quoteFr: '« Ensemble pour l’émergence et le développement de Madagascar. »',
    quoteMg: '« Miaraka ho amin’ny fampandrosoana haingana an’i Madagasikara. »',
    bioFr:
      'Élu au suffrage universel en décembre 2018 (investi en janvier 2019) puis réélu en novembre 2023 pour un second mandat constitutionnel de la IVème République. Il initie le Plan Émergence Madagascar (PEM) et de grands chantiers d’infrastructures avant sa destitution en octobre 2025 à la suite d’une mobilisation populaire.',
    bioMg:
      "Voafidy ho Filohan'ny Repoblika faha-4 tamin'ny Desambra 2018 (nandray ny toerana tamin'ny Janoary 2019) ary voafidy indray tamin'ny Novambra 2023. Nitarika ny Plan Émergence Madagascar (PEM) talohan'ny nialany teo amin'ny fitondrana tamin'ny Oktobra 2025.",
    achievementsFr: [
      'Lancement du Plan Émergence Madagascar (PEM) — mandats 2019-2023 et 2023-2025',
      'Réalisations d’infrastructures (stade Barea Mahamasina, écoles, rocades, téléphérique)',
      'Fin de mandat anticipée en octobre 2025 suite à la crise politique et populaire',
    ],
    achievementsMg: [
      'Fampiharana ny fandaharan’asa PEM nandritra ny fe-potoana 2019-2025',
      'Fananganana fotodrafitrasa (Kianja Barea, sekoly, lalam-baovao, teleferika)',
      'Fiafaran’ny fitondrana tamin’ny Oktobra 2025 taorian’ny hetsi-bahoaka',
    ],
    badgeColor: '#D94E28',
    imageUrl: null,
    orderIndex: 12,
    status: 'PUBLISHED',
  },
  {
    id: 'randrianirina',
    name: 'Colonel Michaël Randrianirina',
    titleFr: 'Président de la Transition (Refondation)',
    titleMg: "Filohan'ny Tetezamita (Fanavaozana)",
    republic: 'Transition (Refondation)',
    republicMg: 'Tetezamita (Fanavaozana)',
    period: 'Oct. 2025 - Présent',
    quoteFr:
      '« La refondation républicaine doit replacer l’intérêt du peuple au centre. »',
    quoteMg:
      '« Ny fanavaozana ny Repoblika dia tokony hametraka ny tombontsoam-bahoaka ho lohalaharana. »',
    bioFr:
      'Officier supérieur et ancien commandant du CAPSAT, il est confirmé par la Haute Cour Constitutionnelle et investi le 17 octobre 2025 en tant que Président de la Transition (« Refondation de la République de Madagascar ») après la chute du gouvernement en octobre 2025, avec pour feuille de route la réforme des institutions et la préparation des futurs scrutins.',
    bioMg:
      "Manamboninahitra ambony sy komandin'ny CAPSAT teo aloha, neken'ny Fitsarana Avo momba ny Lalàmpanorenana ary napetraka tamin'ny 17 Oktobra 2025 ho Filohan'ny Tetezamita (« Fanavaozana ny Repoblikan'i Madagasikara ») hanomana ny fanavaozana ara-panjakana sy ny fifidianana.",
    achievementsFr: [
      'Investiture officielle par la Haute Cour Constitutionnelle le 17 octobre 2025',
      'Lancement des consultations nationales pour la Refondation institutionnelle',
      'Révision du cadre électoral avec la CENI en vue d’un retour à l’ordre constitutionnel',
    ],
    achievementsMg: [
      'Fandraisana fahefana neken’ny HCC tamin’ny 17 Oktobra 2025',
      'Fanombohana ny dinika nasionaly ho amin’ny Fanavaozana ara-panjakana',
      'Fanomanana ny fanavaozana ny lalàm-pifidianana sy ny fiverenana amin’ny rafitra ara-dalàna',
    ],
    badgeColor: '#3A5F47',
    imageUrl: null,
    orderIndex: 13,
    status: 'PUBLISHED',
  },
];

// =========================================================================
// 3. LES BILLETS DE MADAGASCAR — Histoire monétaire complète
//    Ère coloniale → FMG → Ariary
// =========================================================================
export const DEFAULT_BANKNOTES: DefaultBanknote[] = [
  // ── SÉRIE ARIARY 2017 (Série actuelle) ───────────────────────────────────
  {
    id: 'billet-20000',
    valueAriary: 20000,
    valueFmg: 100000,
    titleFr: 'Madagascar Moderne & Énergie',
    titleMg: 'Madagasikara Mandroso & Angovo',
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#2C4075',
    colorDark: '#3E5AA1',
    obverseDescriptionFr:
      'Usine de nickel-cobalt Sherritt Ambatovy, pylônes haute tension et infrastructure industrielle moderne.',
    obverseDescriptionMg:
      'Orinasa Ambatovy mikarakara nikely sy kobalta, tsatokazo herinaratra ary fampandrosoana indostrialy.',
    reverseDescriptionFr:
      "Gousses de vanille de la région Sava, boutons de girofle et poivre de Madagascar — épices d'exportation mondiale.",
    reverseDescriptionMg:
      'Lavanila avy any Sava, jirofo ary dipoavatra malagasy, vokatra masaka fanondranana maneran-tany.',
    symbolismFr:
      "Plus grosse coupure jamais émise à Madagascar. Elle symbolise la transition industrielle et l'excellence agricole de la vanille malgache, première au monde.",
    symbolismMg:
      "Vola taratasy lehibe indrindra eto Madagasikara, maneho ny firoboroboan'ny orinasa sy ny lavanila malaza eran-tany.",
    securityFeaturesFr: [
      'Fil de sécurité à fenêtre changeant de couleur (violet→vert)',
      'Fleur de vanille en filigrane transparent visible en contre-jour',
      'Encre à iridescence dynamique sur la valeur nominale',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 0,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-10000',
    valueAriary: 10000,
    valueFmg: 50000,
    titleFr: 'Port de Toamasina & Valiha Nationale',
    titleMg: "Seranan'i Toamasina sy Valiha Malagasy",
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#9B3D3D',
    colorDark: '#C25555',
    obverseDescriptionFr:
      'Port autonome de Toamasina (SPAT) avec porte-conteneurs, grues modernes et terminal pétrolier.',
    obverseDescriptionMg:
      "Seranan'i Toamasina miaraka amin'ny sambo mpitondra kaontenera, fitaovana goavana sy seranana solika.",
    reverseDescriptionFr:
      'Valiha traditionnelle malgache et ensemble de sculptures Zafimaniry classées UNESCO.',
    reverseDescriptionMg:
      "Valiha nentim-paharazana sy sary sokitra Zafimaniry eken'ny UNESCO.",
    symbolismFr:
      "Célèbre l'ouverture maritime de l'île : 80 % du commerce international transite par Toamasina. La Valiha incarne l'âme musicale et l'identité culturelle nationale.",
    symbolismMg:
      "Maneho ny fisokafana amin'izao tontolo izao — 80% ny entana any amin'ny seranana — ary ny Valiha maneho ny haikanto sy ny toe-panahin'ny malagasy.",
    securityFeaturesFr: [
      'Bande holographique brillante à effets de couleur',
      'Filigrane tête de zébu et motif géométrique merina',
      'Numérotation en encre magnétique invisible',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-5000',
    valueAriary: 5000,
    valueFmg: 25000,
    titleFr: 'Allée des Baobabs & Forêt Primaire',
    titleMg: "Lalan'ny Renala sy Ala Voajanahary",
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#3B6E4A',
    colorDark: '#529465',
    obverseDescriptionFr:
      "L'Allée des Baobabs de Morondava (Adansonia grandidieri) au coucher du soleil — site naturel iconique.",
    obverseDescriptionMg:
      "Ny Lalan'ny Renala any Morondava (Adansonia grandidieri) amin'ny filentehan'ny masoandro.",
    reverseDescriptionFr:
      'Cascade naturelle préservée et forêt tropicale humide primaire de la côte Est.',
    reverseDescriptionMg: 'Riandrano madio sy ala mikitroka voaaro atsinanana.',
    symbolismFr:
      "Consacré au sanctuaire naturel. Madagascar abrite 6 des 8 espèces de baobabs au monde. Le Renala (mère de la forêt) est symbole de résistance et d'éternité.",
    symbolismMg:
      "Fanomezam-boninahitra ny harena voajanahary. Madagasikara manana 6 amin'ny karazana Renala 8 maneran-tany.",
    securityFeaturesFr: [
      "Bande de sécurité iridescente changeant d'angle",
      'Filigrane baobab visible en contre-jour',
      'Micro-impressions lisibles à la loupe',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-2000',
    valueAriary: 2000,
    valueFmg: 10000,
    titleFr: 'Lémuriens & Biodiversité Endémique',
    titleMg: 'Gidro sy Harena Biby Miavaka',
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#995C23',
    colorDark: '#C47C35',
    obverseDescriptionFr:
      'Maki Catta (Lemur catta) dans son habitat naturel du Sud. 90 % de la faune malgache est endémique.',
    obverseDescriptionMg:
      "Hira (Maki Catta) eo amin'ny fonenany any atsimo. 90% ny biby malagasy dia tsy misy afa-tsy eto.",
    reverseDescriptionFr:
      'Tortue étoilée endémique (Astrochelys radiata) et végétation du bush épineux du Grand Sud.',
    reverseDescriptionMg:
      'Sokake (Astrochelys radiata) sy zavamaniry tsilo avy any atsimo.',
    symbolismFr:
      'Rappel citoyen : Madagascar, 8e hotspot mondial de biodiversité. Chaque espèce perdue est irréversible. Ce billet est un pacte de préservation.',
    symbolismMg:
      "Mampahatsiahy ny maha-toerana feno harena voajanahary an'i Madagasikara. Ny biby very dia very mandrakizay.",
    securityFeaturesFr: [
      'Micro-impressions haute précision sur le pelage du lémurien',
      'Motif de lémurien fluorescent sous lumière UV',
      'Numéros en relief tactile pour les malvoyants',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-1000',
    valueAriary: 1000,
    valueFmg: 5000,
    titleFr: 'Ravinala & Ponts de la Nation',
    titleMg: 'Ravinala sy Tetezana Mahery',
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#35667A',
    colorDark: '#4B8BA6',
    obverseDescriptionFr:
      "Pont suspendu moderne reliant les Hautes Terres et l'Arbre du voyageur (Ravenala madagascariensis).",
    obverseDescriptionMg:
      'Tetezana mampitohy ny faritra ary ny hazo Ravinala (Ravenala madagascariensis).',
    reverseDescriptionFr:
      'Oiseaux chanteurs endémiques (Coua et Vanga) et végétation riveraine luxuriante.',
    reverseDescriptionMg:
      'Vorona mpihira malagasy (Coua sy Vanga) sy zava-maitso manamorona ny rano.',
    symbolismFr:
      "Le Ravinala, emblème national qui figure sur le sceau de la République. Il incarne l'hospitalité : ses bases retiennent l'eau pour les voyageurs assoiffés.",
    symbolismMg:
      'Ny Ravinala, mariky ny Repoblika, maneho ny fampihavanana sy ny fanohanana ny mpandeha.',
    securityFeaturesFr: [
      'Filigrane Ravinala en deux niveaux de densité',
      'Transvision recto-verso parfaitement alignée',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-500',
    valueAriary: 500,
    valueFmg: 2500,
    titleFr: 'Artisanat Vezo & Pêche Ancestrale',
    titleMg: 'Asa Tanana Vezo sy Jono Nentin-drazana',
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#6B4370',
    colorDark: '#945D9A',
    obverseDescriptionFr:
      'Pirogue Vezo à balancier naviguant sur le canal de Mozambique, maîtres de la navigation traditionnelle.',
    obverseDescriptionMg:
      "Lakam-pihany Vezo misy vilo amin'ny lakandranon'i Mozambika.",
    reverseDescriptionFr:
      'Tisserande malgache confectionnant des nattes et paniers en raphia — artisanat ancestral protégé.',
    reverseDescriptionMg:
      "Mpanenona malagasy manao tsihy sy sobika amin'ny rofia — asa tanana nentim-paharazana.",
    symbolismFr:
      'Hommage aux pêcheurs Vezo, nomades de la mer, et aux artisanes qui perpétuent les techniques ancestrales de tressage du raphia.',
    symbolismMg:
      'Fanomezam-boninahitra ireo Vezo mpanjono eny anaty ranomasina sy ireo mpanao asa tanana mitahiry ny fahaiza-manao nolovaina.',
    securityFeaturesFr: [
      'Encre scintillante changeante (doré→vert)',
      'Fil de sécurité continu intégré dans le papier',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 5,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-100',
    valueAriary: 100,
    valueFmg: 500,
    titleFr: 'Paysages des Hautes Terres',
    titleMg: 'Tany Avo sy Varimbazaha',
    series: 'SERIE_2017',
    seriesLabelFr: 'Série 2017 « Madagascar & ses Richesses »',
    seriesLabelMg: 'Andiany 2017 « Madagasikara sy ny Harenany »',
    period: '2017 - Présent',
    colorLight: '#5C7A4A',
    colorDark: '#7AA35E',
    obverseDescriptionFr:
      'Rizières en terrasses des Hautes Terres centrales, travaillées à la main depuis des siècles par le peuple Betsileo.',
    obverseDescriptionMg:
      "Tanimbary amin'ny tanety voakarakara an-tanan-tsoratra hatramin'ny ela ny Betsileo.",
    reverseDescriptionFr:
      'Femme portant un chapeau Kisaly et champ de riz Vary Fotsy des plateaux.',
    reverseDescriptionMg:
      "Vehivavy mitafy satroka Kisaly eo anilan'ny tany fambolena vary fotsy.",
    symbolismFr:
      "Le riz (vary) est l'âme de la civilisation malgache. « Tsy maintsy mihinam-bary ny malagasy » — manger le riz, c'est vivre en malgache.",
    symbolismMg:
      "« Tsy maintsy mihinam-bary ny malagasy » — ny vary no fototry ny fiainan'ny malagasy.",
    securityFeaturesFr: [
      'Filigrane tête de zébu simplifié',
      'Numérotation en encre à détection UV',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 6,
    status: 'PUBLISHED',
  },

  // ── SÉRIE FMG — ARIARY 2003 (Transition) ────────────────────────────────
  {
    id: 'billet-ariary-2003-10000',
    valueAriary: 10000,
    valueFmg: 50000,
    titleFr: 'Reine Ranavalona III & Palais de la Reine',
    titleMg: "Mpanjakavavy Ranavalona III sy Rovan'i Manjakamiadana",
    series: 'SERIE_2003',
    seriesLabelFr: 'Série 2003 — Transition FMG vers Ariary',
    seriesLabelMg: 'Andiany 2003 — Fiovana FMG ho Ariary',
    period: '2003 - 2017',
    colorLight: '#5C3D7A',
    colorDark: '#7A5AA3',
    obverseDescriptionFr:
      'Portrait de la Reine Ranavalona III, dernière reine de Madagascar, aux traits nobles et à la coiffe traditionnelle royale.',
    obverseDescriptionMg:
      "Sarin'ny Mpanjakavavy Ranavalona III, farany tamin'ireo mpanjaka, mitafy satro-boninahitra nentim-paharazana.",
    reverseDescriptionFr:
      "Le Rova d'Antananarivo (Manjakamiadana) — palais royal sur les hauteurs de la capitale.",
    reverseDescriptionMg:
      "Ny Rovan'i Manjakamiadana tany Antananarivo — lapa nisy ny mpanjaka.",
    symbolismFr:
      'Billet charnière entre deux ères monétaires. Il rend hommage à la royauté merina tout en initiant la population à la nouvelle monnaie Ariary imposée par la réforme de 2003.',
    symbolismMg:
      "Vola taratasy mpifanakalo ny andana roa. Manolotra voninahitra ny fanjakana merina sady manomana ny vahoaka ho an'ny Ariary.",
    securityFeaturesFr: [
      'Bande de sécurité métallisée intégrée',
      'Filigrane portrait Ranavalona en contre-jour',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 7,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-ariary-2003-5000',
    valueAriary: 5000,
    valueFmg: 25000,
    titleFr: 'Zébu Royal & Agriculture Betsileo',
    titleMg: 'Omby Mpanjaka sy Fambolena Betsileo',
    series: 'SERIE_2003',
    seriesLabelFr: 'Série 2003 — Transition FMG vers Ariary',
    seriesLabelMg: 'Andiany 2003 — Fiovana FMG ho Ariary',
    period: '2003 - 2017',
    colorLight: '#7A4A1E',
    colorDark: '#A06430',
    obverseDescriptionFr:
      "Zébu aux longues cornes en lyre symbolisant la prospérité, flanqué d'épis de riz dorés.",
    obverseDescriptionMg:
      "Omby malagasy misy tandroka lava miendrika valiha, miaraka amin'ny salohim-bary volamena.",
    reverseDescriptionFr:
      'Paysannes Betsileo dans leurs rizières en terrasses du Vakinankaratra.',
    reverseDescriptionMg:
      "Vehivavy Betsileo miasa amin'ny tanimbary amin'ny tanety any Vakinankaratra.",
    symbolismFr:
      'Le zébu est le pilier civilisationnel malgache — présent aux mariages, circumcisions, labours et funérailles. Sa valeur dépasse toute monnaie.',
    symbolismMg:
      "Ny omby no fototry ny fari-piainana malagasy — eo foana amin'ny fampakaram-bady, famorana, fambolem-bary ary fandevenana.",
    securityFeaturesFr: [
      'Encre magnétique sur la valeur nominale',
      'Micro-texte : « Banque Centrale de Madagascar »',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 8,
    status: 'PUBLISHED',
  },

  // ── SÉRIE FMG — Franc Malgache (1961 - 2003) ────────────────────────────
  {
    id: 'billet-fmg-25000',
    valueAriary: 5000,
    valueFmg: 25000,
    titleFr: 'Indépendance & Fondateurs de la République',
    titleMg: 'Fahaleovantena sy Mpanorina ny Repoblika',
    series: 'SERIE_FMG',
    seriesLabelFr: 'Franc Malgache — 3ème République (1992)',
    seriesLabelMg: 'Faranka Malagasy — Repoblika Fahatelo (1992)',
    period: '1992 - 2003',
    colorLight: '#7A6330',
    colorDark: '#A38B4A',
    obverseDescriptionFr:
      'Armoiries de la République Malgache avec le Ravinala, le zébu et la devise nationale.',
    obverseDescriptionMg:
      "Mari-piandrianana ny Repoblika Malagasy miaraka amin'ny Ravinala, omby ary ny teny filamatra.",
    reverseDescriptionFr:
      "Vue panoramique du Rova d'Antananarivo et des 12 collines sacrées de l'Imerina.",
    reverseDescriptionMg:
      "Fijery panoramika ny Rova sy ireo vohitra masina 12 amin'ny Imerina.",
    symbolismFr:
      "Dernier grand billet FMG avant la réforme monétaire de 2003. Il synthétise l'identité républicaine malgache et le symbole de la continuité nationale.",
    symbolismMg:
      "Vola taratasy FMG farany lehibe talohan'ny fanavaozana vola tamin'ny 2003. Maneho ny maha-repoblika sy ny fitohin'ny firenena.",
    securityFeaturesFr: [
      'Fil de sécurité magnétique intégré',
      'Filigrane tête de zébu en double densité',
      'Numérotation en encre à détection infrarouge',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 9,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-fmg-10000',
    valueAriary: 2000,
    valueFmg: 10000,
    titleFr: 'Zébu & Femme Malgache Merina',
    titleMg: 'Omby sy Vehivavy Malagasy Merina',
    series: 'SERIE_FMG',
    seriesLabelFr: 'Franc Malgache — 2ème République (1983)',
    seriesLabelMg: 'Faranka Malagasy — Repoblika Faharoa (1983)',
    period: '1983 - 1994',
    colorLight: '#8C5030',
    colorDark: '#B87050',
    obverseDescriptionFr:
      'Femme merina en tenue traditionnelle (lamba mena) et coiffure à nattes, symbole de la dignité féminine.',
    obverseDescriptionMg:
      "Vehivavy merina mitafy lamba mena nentim-paharazana miaraka amin'ny volo voafatotra, mariky ny hasina vehivavy.",
    reverseDescriptionFr:
      "Troupeau de zébus dans les plaines de l'Ouest — richesse ancestrale et patrimoine vivant.",
    reverseDescriptionMg:
      "Omby betsaka any amin'ny tany lemaka atsinanana — harena nentim-paharazana velona.",
    symbolismFr:
      'Émis sous la 2ème République de Didier Ratsiraka, ce billet incarne le socialisme agraire malgache et valorise la femme rurale comme pilier de la société.',
    symbolismMg:
      "Navoaka tamin'ny andron'ny Repoblika Faharoa, maneho ny sosialisma sy ny maha-zava-dehibe ny vehivavy any an-tsaha.",
    securityFeaturesFr: [
      'Fil de sécurité métallique fin',
      'Filigrane portrait de femme en contre-jour',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 10,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-fmg-5000',
    valueAriary: 1000,
    valueFmg: 5000,
    titleFr: 'Paysage & Agriculture Traditionnelle',
    titleMg: 'Tany Malagasy sy Fambolena Nentim-paharazana',
    series: 'SERIE_FMG',
    seriesLabelFr: 'Franc Malgache — 1ère République (1966)',
    seriesLabelMg: 'Faranka Malagasy — Repoblika Voalohany (1966)',
    period: '1961 - 1983',
    colorLight: '#3D6B4A',
    colorDark: '#5A9465',
    obverseDescriptionFr:
      'Paysage agraire de la vallée du Mangoro avec rizières inondées et silhouette de palais colonial.',
    obverseDescriptionMg:
      "Nosy Mangoro miaraka amin'ny tanimbary mando sy ny faritry ny fanjakana taloha.",
    reverseDescriptionFr:
      "Scène de moisson collective (firaisankina) et battage du riz — pratique ancestrale de l'entraide malgache.",
    reverseDescriptionMg:
      "Fijinjana vary nataon'ny maro (firaisankina) — fomban-drazana ny valin-tanana sy fiaraha-miasa.",
    symbolismFr:
      "Premier billet FMG émis après l'Indépendance de 1960. Il affirme la souveraineté monétaire de la nouvelle République et rompt avec le Franc CFA colonial.",
    symbolismMg:
      "Vola taratasy FMG voalohany taorian'ny Fahaleovantena 1960. Maneho ny fiandrianam-pirenena sy ny fisaraham-bazana amin'ny Franc CFA.",
    securityFeaturesFr: [
      'Filigrane simplifié de la Banque Centrale',
      'Papier sécurisé avec fibres de sécurité colorées',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 11,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-fmg-1000',
    valueAriary: 200,
    valueFmg: 1000,
    titleFr: 'Philibert Tsiranana & Indépendance',
    titleMg: 'Philibert Tsiranana sy Fahaleovantena',
    series: 'SERIE_FMG',
    seriesLabelFr: 'Franc Malgache — Indépendance 1960',
    seriesLabelMg: 'Faranka Malagasy — Fahaleovantena 1960',
    period: '1961 - 1972',
    colorLight: '#2A6B3D',
    colorDark: '#3D9455',
    obverseDescriptionFr:
      "Portrait du Président Philibert Tsiranana, Père de l'Indépendance, sur fond vert de la nouvelle République.",
    obverseDescriptionMg:
      "Sarin'ny Filoha Philibert Tsiranana, Rain'ny Fahaleovantena, eo ambony fony maitso ny Repoblika Vaovao.",
    reverseDescriptionFr:
      'Scène rurale malgache avec femmes au travail dans les rizières et le Ravinala en arrière-plan.',
    reverseDescriptionMg:
      "Sarin'ny tany malagasy miaraka amin'ny vehivavy miasa amin'ny tanimbary sy Ravinala.",
    symbolismFr:
      "Billet symbole de la naissance de la nation souveraine. Tsiranana proclame l'Indépendance le 26 juin 1960. Son portrait incarne l'espoir et la fierté du peuple malgache libre.",
    symbolismMg:
      "Vola taratasy maneho ny fahaterahan'ny firenena. Tsiranana nanambara ny Fahaleovantena tamin'ny 26 Jona 1960.",
    securityFeaturesFr: [
      'Papier de sécurité à fibres aléatoires colorées',
      'Impression taille-douce en relief tactile',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 12,
    status: 'PUBLISHED',
  },

  // ── ÈRE COLONIALE — Institut d'Émission de Madagascar (1925-1960) ────────
  {
    id: 'billet-colonial-1000f',
    valueAriary: 200,
    valueFmg: 1000,
    titleFr: "Billet Colonial — Institut d'Émission 1950",
    titleMg: "Vola Taratasy Zanatany — Institut d'Émission 1950",
    series: 'COLONIAL',
    seriesLabelFr: 'Période Coloniale — Franc Malgache (1925-1960)',
    seriesLabelMg: 'Vanim-potoana Zanatany — Faranka Malagasy (1925-1960)',
    period: '1950 - 1960',
    colorLight: '#6B4A1E',
    colorDark: '#8C6330',
    obverseDescriptionFr:
      "Allégorie coloniale avec femme en tenue traditionnelle et symboles de l'Empire français — scène de travail agricole imposée par l'administration coloniale.",
    obverseDescriptionMg:
      "Sary fampisehoana ny fanjanahan-tany miaraka amin'ny vehivavy mitafy sy marika frantsay.",
    reverseDescriptionFr:
      'Carte de Madagascar et représentation des "richesses" coloniales : café, vanille, girofle. L\'île comme réservoir de matières premières.',
    reverseDescriptionMg:
      'Saritany Madagasikara sy ny harena "zanatany" : kafe, lavanila, jirofo — ny Nosy toy ny toerana fanontam-pamokaram-barotra.',
    symbolismFr:
      "Billet émis par l'administration coloniale française. Il symbolise l'extraction économique et l'aliénation monétaire. Sa disparition en 1960 marque la reconquête de la souveraineté.",
    symbolismMg:
      "Vola navoaka ny fanjakana frantsay. Maneho ny fandrobana ara-toekarena sy ny fanagejan'ny vola. Ny fialana azy tamin'ny 1960 no namaritra ny famerenana ny fiandrianana.",
    securityFeaturesFr: [
      'Impression typographique classique sur papier coton',
      "Filigrane simple de l'Institut d'Émission de Madagascar (IEM)",
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 13,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-colonial-500f',
    valueAriary: 100,
    valueFmg: 500,
    titleFr: 'Billet Colonial — Banque de Madagascar 1925',
    titleMg: 'Vola Taratasy Zanatany — Banky 1925',
    series: 'COLONIAL',
    seriesLabelFr: 'Période Coloniale — Banque de Madagascar (1925)',
    seriesLabelMg: 'Vanim-potoana Zanatany — Banky (1925)',
    period: '1925 - 1950',
    colorLight: '#5A4A2A',
    colorDark: '#7A6540',
    obverseDescriptionFr:
      'Premier billet officiel de la Banque de Madagascar. Imprimé en France, il circule uniquement dans la haute administration coloniale.',
    obverseDescriptionMg:
      "Vola taratasy ofisialy voalohany ny Banky Madagasikara. Natonta tany Frantsa, nampiasaina tao amin'ny fitantana zanatany ihany.",
    reverseDescriptionFr:
      "Représentation de la « Grande Île » vue depuis la France métropolitaine : ressources, main-d'œuvre et richesses exotiques.",
    reverseDescriptionMg:
      'Fanehoana ny « Nosy Lehibe » araka ny fijery frantsay : harena, asa sy vokatra hita eto.',
    symbolismFr:
      "Le plus ancien billet connu en circulation à Madagascar. Il témoigne du système d'extraction coloniale et de la dépendance monétaire forcée qui perdurera jusqu'en 1960.",
    symbolismMg:
      "Vola taratasy tranainy indrindra nalefa teto Madagasikara. Maneho ny rafi-kofaka zanatany sy ny fahateren'ny vola hatramin'ny 1960.",
    securityFeaturesFr: [
      'Papier coton spécial imprimerie de la Banque de France',
      'Impression lithographique manuelle sur recto et verso',
      "Numérotation manuelle à l'encre sépia",
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 14,
    status: 'PUBLISHED',
  },
  // ── ÉMISSIONS HISTORIQUES NUMIZON ─────────────────────────────────────────
  {
    id: 'billet-colonial-1917-1f',
    valueAriary: 0,
    valueFmg: 1,
    titleFr: 'Colonie de Madagascar — Bon de Caisse 1 Franc (1917)',
    titleMg: 'Zanatany Madagasikara — Bon de Caisse 1 Faranka (1917)',
    series: 'MDG105',
    seriesLabelFr: 'Colonie de Madagascar (1917)',
    seriesLabelMg: 'Zanatany Madagasikara (1917)',
    period: '1917',
    colorLight: '#5A4A2A',
    colorDark: '#7A6540',
    obverseDescriptionFr:
      "Bon de caisse d'urgence émis par le Gouvernement Général de Madagascar pendant la Première Guerre mondiale suite à la pénurie de monnaie métallique.",
    obverseDescriptionMg:
      "Taratasy fampiasa vonjimaika navoakan'ny Fitondrana Frantsay tamin'ny Ady Lehibe Voalohany noho ny fahalanian'ny vola vy.",
    reverseDescriptionFr:
      'Mentions légales coloniales et valeur faciale en gros caractères typographiques.',
    reverseDescriptionMg:
      'Soratra ara-dalàna zanatany sy sanda ara-bola voasokitra mazava.',
    symbolismFr:
      "Monnaie de nécessité d'une époque de crise mondiale, premier témoignage d'émission fiduciaire locale à Madagascar.",
    symbolismMg:
      "Vola nampiasaina tamin'ny fotoan-tsarotra, porofo voalohany ny fampiasana vola taratasy teo an-toerana.",
    securityFeaturesFr: [
      'Cachet officiel du Gouvernement Général de Madagascar',
      "Numérotation typographique à l'encre noire",
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 15,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-colonial-1950-500f',
    valueAriary: 0,
    valueFmg: 500,
    titleFr: 'Banque de Madagascar et des Comores — 500 Francs (1950)',
    titleMg: 'Banky Madagasikara sy Kaomaoro — 500 Faranka (1950)',
    series: 'MDG150',
    seriesLabelFr: 'Banque de Madagascar et des Comores (1950-1951)',
    seriesLabelMg: 'Banky Madagasikara sy Kaomaoro (1950-1951)',
    period: '1950 - 1951',
    colorLight: '#4A3B2C',
    colorDark: '#6B543E',
    obverseDescriptionFr:
      'Figures allégoriques féminines, végétation tropicale et mention conjointe des Comores.',
    obverseDescriptionMg:
      "Sarin'ny vehivavy maneho ny harena voajanahary sy ny Nosy Kaomaoro.",
    reverseDescriptionFr:
      "Paysages côtiers de l'océan Indien et navires marchands.",
    reverseDescriptionMg:
      "Morontsiraka amin'ny ranomasimbe Indiana sy sambo mpitatitra entana.",
    symbolismFr:
      "Témoigne de l'intégration de Madagascar et des Comores dans une même zone monétaire d'après-guerre.",
    symbolismMg:
      "Mampiseho ny fampiraisana an'i Madagasikara sy Kaomaoro tao anatin'ny faritra ara-bola iray.",
    securityFeaturesFr: [
      'Filigrane tête de femme malgache en contre-jour',
      'Impression taille-douce de la Banque de France',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 16,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-iem-1961-100f',
    valueAriary: 20,
    valueFmg: 100,
    titleFr: "Institut d'Émission Malgache — 100 Francs (1961)",
    titleMg: "Institut d'Émission Malgache — 100 Faranka (1961)",
    series: 'MDG200',
    seriesLabelFr: "Institut d'Émission Malgache (1961)",
    seriesLabelMg: "Institut d'Émission Malgache (1961)",
    period: '1961',
    colorLight: '#2A6B3D',
    colorDark: '#3D9455',
    obverseDescriptionFr:
      "Billet de transition émis immédiatement après l'Indépendance nationale du 26 juin 1960 par le nouvel Institut d'Émission Malgache.",
    obverseDescriptionMg:
      "Vola taratasy tetezamita navoaka taorian'ny Fahaleovantena 26 jona 1960 tamin'ny alalan'ny Institut d'Émission Malgache.",
    reverseDescriptionFr:
      "Faune et flore de l'île rouge avec début des mentions bilingues.",
    reverseDescriptionMg:
      "Biby sy zavamaniry malagasy miaraka amin'ny soratra amin'ny teny roa.",
    symbolismFr:
      'Premier pas de la souveraineté monétaire de la toute jeune République Malgache.',
    symbolismMg:
      "Dingana voalohany teo amin'ny fiandrianam-pirenena ara-bola an'ny Repoblika Malagasy.",
    securityFeaturesFr: [
      "Filigrane officiel de l'Institut d'Émission",
      'Papier sécurisé à fibres colorées',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 17,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-bcrm-1974-5000f',
    valueAriary: 1000,
    valueFmg: 5000,
    titleFr: 'Banque Centrale de la République Malgache — 5 000 FMG (1974)',
    titleMg: "Banky Foiben'ny Repoblika Malagasy — 5 000 Faranka (1974)",
    series: 'MDG300',
    seriesLabelFr: 'Banque Centrale de la République Malgache (1974-1975)',
    seriesLabelMg: "Banky Foiben'ny Repoblika Malagasy (1974-1975)",
    period: '1974 - 1975',
    colorLight: '#4A5D6E',
    colorDark: '#677E94',
    obverseDescriptionFr:
      'Émission historique consécutive à la création de la Banque Centrale en 1973 et à la rupture avec la zone Franc CFA.',
    obverseDescriptionMg:
      "Vola manan-tantara taorian'ny nananganana ny Banky Foibe tamin'ny 1973 sy ny fialana tamin'ny Franc CFA.",
    reverseDescriptionFr:
      'Scène de développement agricole et paysans malgaches au travail.',
    reverseDescriptionMg:
      'Fampandrosoana ny fambolena sy tantsaha malagasy miasa an-tsaha.',
    symbolismFr:
      "Affirmation solennelle de l'indépendance monétaire intégrale voulue par le Général Ramanantsoa et le Colonel Ratsimandrava.",
    symbolismMg:
      "Fanehoana ny fahaleovantena ara-bola feno notarihin'ny Jeneraly Ramanantsoa sy Kolonely Ratsimandrava.",
    securityFeaturesFr: [
      'Fil de sécurité magnétique intégré',
      'Filigrane tête de zébu haute densité',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 18,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-bcm-2004-200ar',
    valueAriary: 200,
    valueFmg: 1000,
    titleFr: 'Banque Centrale de Madagascar — 200 Ariary (2004)',
    titleMg: "Banky Foiben'i Madagasikara — 200 Ariary (2004)",
    series: 'MDG465',
    seriesLabelFr: 'Banque Centrale de Madagascar (2004-2006)',
    seriesLabelMg: "Banky Foiben'i Madagasikara (2004-2006)",
    period: '2004 - 2006',
    colorLight: '#6B4370',
    colorDark: '#945D9A',
    obverseDescriptionFr:
      "Petite coupure introduite pour faciliter la vie quotidienne et le rendu de monnaie lors du passage définitif à l'Ariary.",
    obverseDescriptionMg:
      "Vola madinika nampidirina hanamorana ny fiainana andavanandro amin'ny fampiasana ny Ariary.",
    reverseDescriptionFr:
      'Artisanat malgache et scènes de village des plateaux.',
    reverseDescriptionMg: "Asa tanana sy fiainan'ny mponina eny ambanivohitra.",
    symbolismFr:
      'Appropriation populaire de la nouvelle monnaie nationale par toutes les couches sociales.',
    symbolismMg:
      "Fandraisan'ny vahoaka rehetra an-tanana ny vola vaovao Ariary.",
    securityFeaturesFr: [
      'Filigrane tête de zébu simplifié',
      'Encre réagissant sous rayonnement UV',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 19,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-bcm-2007-5000ar',
    valueAriary: 5000,
    valueFmg: 25000,
    titleFr: 'Banque Centrale de Madagascar — 5 000 Ariary (2007)',
    titleMg: "Banky Foiben'i Madagasikara — 5 000 Ariary (2007)",
    series: 'MDG470',
    seriesLabelFr: 'Banque Centrale de Madagascar (2007)',
    seriesLabelMg: "Banky Foiben'i Madagasikara (2007)",
    period: '2007',
    colorLight: '#35667A',
    colorDark: '#4B8BA6',
    obverseDescriptionFr:
      'Émission de 2007 avec renforcement des dispositifs anti-contrefaçon et impression modernisée.',
    obverseDescriptionMg:
      "Andiany 2007 misy fanamafisana ny fiarovana amin'ny hosoka sy fanatsarana ny fanontana.",
    reverseDescriptionFr: 'Forêt de baobabs et flore des régions semi-arides.',
    reverseDescriptionMg: "Ala Renala sy zavamaniry any amin'ny faritra maina.",
    symbolismFr: 'Consolidation de la stabilité fiduciaire nationale.',
    symbolismMg: "Fanamafisana ny fitokisana amin'ny volam-pirenena.",
    securityFeaturesFr: [
      'Bande de sécurité scintillante bicolore',
      "Filigrane portrait d'enfant malgache et zébu",
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 20,
    status: 'PUBLISHED',
  },
  {
    id: 'billet-bcm-2007-10000ar',
    valueAriary: 10000,
    valueFmg: 50000,
    titleFr: 'Banque Centrale de Madagascar — 10 000 Ariary (2007-2015)',
    titleMg: "Banky Foiben'i Madagasikara — 10 000 Ariary (2007-2015)",
    series: 'MDG475',
    seriesLabelFr: 'Banque Centrale de Madagascar (2007-2015)',
    seriesLabelMg: "Banky Foiben'i Madagasikara (2007-2015)",
    period: '2007 - 2015',
    colorLight: '#70539B',
    colorDark: '#513C70',
    obverseDescriptionFr:
      'Série stabilisée de grande valeur ayant circulé pendant toute la période précédant la refonte de 2017.',
    obverseDescriptionMg:
      "Vola lehibe nampiasaina nandritra ny fotoana naharitra talohan'ny andiany 2017.",
    reverseDescriptionFr:
      "Palais royal du Rova d'Antananarivo rénové et patrimoine historique.",
    reverseDescriptionMg:
      "Lapan'ny Rovan'i Manjakamiadana narenina sy lova manan-tantara.",
    symbolismFr: "Continuité de l'État et fierté de l'histoire malgache.",
    symbolismMg: "Fitohizan'ny Fanjakana sy reharehan'ny tantara malagasy.",
    securityFeaturesFr: [
      'Filigrane Ranavalona haute précision',
      'Fil de sécurité fenêtré argenté',
      'Transvision recto/verso parfaite',
    ],
    imageUrl: null,
    imageUrlVerso: null,
    orderIndex: 21,
    status: 'PUBLISHED',
  },
];
// =========================================================================
// 4. BLASONS & ARMOIRIES DES 6 PROVINCES
// =========================================================================
export const DEFAULT_PROVINCE_BLASONS: DefaultProvinceBlason[] = [
  {
    id: 'antananarivo',
    province: 'Antananarivo',
    chefLieu: 'Antananarivo (Iarivo)',
    titleFr: 'Province des Mille & des Collines Sacrées',
    titleMg: "Faritanin'Iarivo sy ny Vohitra Masina",
    color: '#8B2E2E',
    bgLight: '#FBF0F0',
    borderLight: '#E8C8C8',
    descriptionFr:
      "Cœur politique et historique des hautes terres centrales, la province d'Antananarivo est le berceau du Royaume d'Imerina unifié par Andrianampoinimerina autour des 12 collines sacrées.",
    descriptionMg:
      "Foiben'ny fitondrana sy ny tantara teo anivon'ny fari-tany afovoany, toerana nampiraisan'Andrianampoinimerina an'Imerina tamin'ny alalan'ny vohitra masina 12.",
    symbols: [
      {
        labelFr: 'La Tête de Zébu Royale',
        labelMg: "Lohan'omby mpanjaka",
        meaningFr:
          "Symbole de prospérité, d'autorité bienveillante et pilier de la société agraire.",
        meaningMg:
          "Mariky ny fiandrianana, ny harena ary ny asa tany teo amin'ny fiarahamonina.",
      },
      {
        labelFr: 'Les 7 Collines Sacrées',
        labelMg: 'Ireo Vohitra Masina',
        meaningFr:
          'Représentées sur le blason pour honorer la mémoire des souverains et la terre des ancêtres.',
        meaningMg:
          "Maneho ny tantaran'ireo mpanjaka sy ny hasin'ny tanindrazana.",
      },
      {
        labelFr: 'La Fleur de Lys & Couronne',
        labelMg: 'Satro-boninahitra',
        meaningFr:
          "Héritage des armoiries municipales historiques d'Antananarivo accordées en 1897.",
        meaningMg:
          'Lova ara-panjakana sy mari-pamantarana ny renivohitry ny Nosy.',
      },
    ],
    keyFactsFr: [
      'Altitude moyenne : 1 280 m',
      "Site du Rova d'Antananarivo (Manjakamiadana)",
      'Capitale économique, universitaire et diplomatique',
    ],
    keyFactsMg: [
      'Haavo ambonin’ny ranomasina : 1 280 m',
      'Toeran’ny Rovan’i Manjakamiadana',
      'Foiben’ny toekarena sy ny fampianarana ambony',
    ],
    imageUrl: null,
    orderIndex: 0,
    status: 'PUBLISHED',
  },
  {
    id: 'antsiranana',
    province: 'Antsiranana (Diego Suarez)',
    chefLieu: 'Antsiranana',
    titleFr: 'La Porte du Nord & la 2e Plus Grande Baie du Monde',
    titleMg: 'Vavahadin’ny Avaratra & Helodrano Faharoa Eran-tany',
    color: '#2C5B7A',
    bgLight: '#EFF6FA',
    borderLight: '#C7DCED',
    descriptionFr:
      'Bordée par l’océan Indien et le canal de Mozambique, Antsiranana abrite la majestueuse baie de Diego Suarez, le Mont Français, les Tsingy Rouges et la montagne d’Ambre.',
    descriptionMg:
      'Voahodidin’ny ranomasina roa, ahitana ny helodrano lehibe indrindra maneran-tany, ny Tsingy Mena ary ny Tendrombohitra Ambre.',
    symbols: [
      {
        labelFr: 'L’Ancre de Marine & la Baie',
        labelMg: 'Vankon-tsambo sy Helodrano',
        meaningFr:
          'Rappelle la vocation navale et stratégique exceptionnelle du port naturel du Nord.',
        meaningMg:
          'Maneho ny seranantsambo voajanahary sy ny tantaran’ny tafika an-dranomasina.',
      },
      {
        labelFr: 'Le Pain de Sucre (Nosy Lonjo)',
        labelMg: 'Nosy Lonjo (Vatomainty)',
        meaningFr:
          'Îlot conique sacré émergeant de la baie, lieu de rituels traditionnels et de respect.',
        meaningMg:
          'Nosy kely masina anaty rano fanaovana joro sy fomban-drazana.',
      },
      {
        labelFr: 'Fleurs d’Ylang-Ylang & Girofle',
        labelMg: 'Voninkazo Ylang-Ylang & Jirofo',
        meaningFr:
          'Richesse agricole parfumée du Nord et de l’île voisine de Nosy Be.',
        meaningMg: 'Harena manitra mampalaza ny faritra avaratra sy Nosy Be.',
      },
    ],
    keyFactsFr: [
      'Deuxième plus grande baie naturelle du monde après Rio',
      'Berceau de la culture Sakalava et Antankarana',
      'Parc National de la Montagne d’Ambre (forêt tropicale d’altitude)',
    ],
    keyFactsMg: [
      'Helodrano voajanahary faharoa lehibe indrindra maneran-tany',
      'Tanin’ny Sakalava sy Antankarana',
      'Valan-javaboary Tendrombohitra Ambre',
    ],
    imageUrl: null,
    orderIndex: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'fianarantsoa',
    province: 'Fianarantsoa',
    chefLieu: 'Fianarantsoa',
    titleFr: 'Terre du Savoir, des Rizières & de la Vigne',
    titleMg: 'Tanin’ny Fahalalana, ny Tanimbary sy ny Voaloboka',
    color: '#3B6E4A',
    bgLight: '#F0F7F2',
    borderLight: '#C6E3CE',
    descriptionFr:
      'Baptisée « Là où l’on apprend le bien », Fianarantsoa est réputée pour ses écoles prestigieuses, ses rizières en terrasses taillées à la main et l’artisanat Zafimaniry classé à l’UNESCO.',
    descriptionMg:
      '« Toerana ianarana ny soa », malaza amin’ny sekoly ambony, ny tanimbary amin’ny tanety voakarakara ary ny asan-tànana Zafimaniry eken’ny UNESCO.',
    symbols: [
      {
        labelFr: 'Les Terrasses de Rizières',
        labelMg: 'Tanimbary voatety',
        meaningFr:
          'Le génie agraire du peuple Betsileo, bâtisseurs émérites des plus belles rizières du pays.',
        meaningMg:
          'Fahaiza-manao miavaka an’ny Betsileo amin’ny fanamboarana tanimbary an-tendrombohitra.',
      },
      {
        labelFr: 'Le Livre & la Plume du Savoir',
        labelMg: 'Boky sy Pene fianarana',
        meaningFr:
          'Hommage au rôle historique de la province dans l’éducation et la haute culture littéraire.',
        meaningMg:
          'Fanamarihana ny lazan’ny faritra amin’ny fampianarana sy ny fahaizana.',
      },
      {
        labelFr: 'La Grappe de Raisin & le Thé',
        labelMg: 'Voaloboka sy Dite Sahambavy',
        meaningFr:
          'Unique région viticole de Madagascar (Ambalavao) et plantations de thé de Sahambavy.',
        meaningMg: 'Toerana tokana mamokatra divay sy dite eto Madagasikara.',
      },
    ],
    keyFactsFr: [
      'Patrimoine mondial UNESCO du travail du bois Zafimaniry',
      'Ligne de chemin de fer historique FCE (Fianarantsoa-Côte Est)',
      'Falaises spectaculaires d’Isalo et d’Andringitra',
    ],
    keyFactsMg: [
      'Haikanto Zafimaniry voasoratra ao amin’ny UNESCO',
      'Lalam-by manan-tantara FCE mampitohy amin’ny ranomasina',
      'Tendrombohitra Andringitra sy Isalo',
    ],
    imageUrl: null,
    orderIndex: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'mahajanga',
    province: 'Mahajanga (Majunga)',
    chefLieu: 'Mahajanga',
    titleFr: 'La Cité des Fleurs & du Grand Baobab',
    titleMg: 'Tanànan’ny Voninkazo sy ny Renala Be',
    color: '#A05A20',
    bgLight: '#FBF3ED',
    borderLight: '#ECCFBC',
    descriptionFr:
      "Bordée par les eaux chaudes du canal de Mozambique à l'embouchure du fleuve Betsiboka, Mahajanga est une ville cosmopolite et chaleureuse, carrefour historique du commerce maritime Sakalava et arabo-swahili.",
    descriptionMg:
      "Manamorona ny lakandranon'i Mozambika sy ny renirano Betsiboka, tanàna mafana sy be mpirahalahy, fihaonan'ny foko maro sy ny tantara Sakalava.",
    symbols: [
      {
        labelFr: 'Le Grand Baobab Séculaire',
        labelMg: 'Ny Renala Be amoron-dranomasina',
        meaningFr:
          'Arbre gigantesque de plus de 14 mètres de circonférence au bord de mer, cœur battant de la ville.',
        meaningMg:
          'Hazo goavana manan-tantara maherin’ny 14 metatra ny manodidina azy, reharehan’ny tanàna.',
      },
      {
        labelFr: 'La Boutre à Voile (Dhow)',
        labelMg: 'Ny Lakam-be sy ny Sambokely',
        meaningFr:
          'Navire traditionnel à voiles triangulaires sillonnant les côtes occidentales depuis des siècles.',
        meaningMg:
          'Sambokely nentim-paharazana nampiasaina tamin’ny varotra an-dranomasina hatry ny ela.',
      },
      {
        labelFr: 'Le Reliquaire Royal (Doany)',
        labelMg: 'Ny Doany sy ny Fitampoha',
        meaningFr:
          'Rituels royaux Sakalava du bain des reliques assurant la protection et la continuité de la lignée.',
        meaningMg:
          'Fomban-drazana fandroana ny taolam-balon’ireo mpanjaka Sakalava.',
      },
    ],
    keyFactsFr: [
      'Parc National d’Ankarafantsika et Tsingy de Namoroka',
      'Coucher de soleil légendaire sur le bord de mer',
      'Grottes sacrées d’Anjohibe aux stalactites géantes',
    ],
    keyFactsMg: [
      'Valan-javaboary Ankarafantsika sy Tsingin’i Namoroka',
      'Filentehan’ny masoandro malaza eny amin’ny « Bord »',
      'Zohy masin’Anjohibe',
    ],
    imageUrl: null,
    orderIndex: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'toamasina',
    province: 'Toamasina (Tamatave)',
    chefLieu: 'Toamasina',
    titleFr: 'Le Poumon Économique & la Côte Épicée',
    titleMg: 'Fidiran’ny Toekarena & Morontsiraka Manitra',
    color: '#246B6B',
    bgLight: '#EEF7F7',
    borderLight: '#C2E5E5',
    descriptionFr:
      'Premier port de commerce de Madagascar, Toamasina s’étend le long de la côte Est tropicale, traversée par le mythique Canal des Pangalanes et bordée de forêts de girofliers, de litchis et de vanille.',
    descriptionMg:
      'Seranantsambo voalohany eto Madagasikara, mamakivaky ny morontsiraka atsinanana sy ny Lakandranon’ny Pangalanes, manankarena jirofo, letisia ary lavanila.',
    symbols: [
      {
        labelFr: 'Le Port de Commerce & le Navire',
        labelMg: 'Seranamboninahitra sy Sambo',
        meaningFr:
          'Par où transitent plus de 80% du commerce international de Madagascar.',
        meaningMg:
          'Fidirana sy fivoahan’ny 80% amin’ny entana ara-barotra iraisam-pirenena.',
      },
      {
        labelFr: 'L’Arbre du Voyageur (Ravinala)',
        labelMg: 'Hazo Ravinala',
        meaningFr:
          'Particulièrement abondant sur les coteaux verdoyants de la côte Est bien arrosée.',
        meaningMg:
          'Maniry betsaka amin’ny tendrombohitra maitso mavana atsinanana.',
      },
      {
        labelFr: 'Le Clou de Girofle & le Litchi',
        labelMg: 'Jirofo sy Letisia',
        meaningFr:
          'Richesses agricoles qui font de Madagascar le premier exportateur mondial.',
        meaningMg:
          'Vokatra manome laza an’i Madagasikara eo amin’ny tsena iraisam-pirenena.',
      },
    ],
    keyFactsFr: [
      'Canal des Pangalanes long de plus de 600 kilomètres',
      'Île Sainte-Marie (Nosy Boraha), sanctuaire mondial des baleines à bosse',
      'Climat tropical humide assurant une végétation luxuriante',
    ],
    keyFactsMg: [
      'Lakandranon’ny Pangalanes mirefy 600 km mahery',
      'Nosy Boraha (Sainte-Marie), fandalovan’ny trozona',
      'Toetrandro mando manome zava-maniry maitso lalandava',
    ],
    imageUrl: null,
    orderIndex: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'toliara',
    province: 'Toliara (Tuléar)',
    chefLieu: 'Toliara',
    titleFr: 'Le Grand Sud Ensoleillé & le Peuple de la Mer',
    titleMg: 'Atsimo Mafana sy Ireo Mponin’ny Ranomasina',
    color: '#B54522',
    bgLight: '#FCF2EF',
    borderLight: '#F2CEBF',
    descriptionFr:
      'Terre du soleil éternel, des forêts d’épineux (Didiereaceae), des tombeaux Mahafaly richement décorés d’Aloalo et des marins Vezo naviguant sur la grande barrière de corail.',
    descriptionMg:
      'Tanin’ny masoandro tsy maty, ala tsilo miavaka, fasan’ny Mahafaly misy Aloalo voasokitra ary ny Vezo mpitaingina onja amin’ny haran-dranomasina.',
    symbols: [
      {
        labelFr: 'L’Aloalo Mahafaly',
        labelMg: 'Ny Aloalo',
        meaningFr:
          'Poteau funéraire en bois sculpté de motifs géométriques racontant la vie et le statut du défunt.',
        meaningMg:
          'Hazo voasokitra ambony fasana mitantara ny fiainan’ny maty sy ny hasin’ny razana.',
      },
      {
        labelFr: 'La Pirogue Vezo à Balancier',
        labelMg: 'Lakam-pihany misy Vilo',
        meaningFr:
          'Emblème des nomades de la mer, maîtres de la navigation sur le lagon du Sud-Ouest.',
        meaningMg:
          'Mariky ny Vezo tompon-dranomasina mahay miasa onja sy manarato.',
      },
      {
        labelFr: 'Le Soleil Flamboyant du Tropique',
        labelMg: 'Masoandro am-paravodilanitra',
        meaningFr:
          'Traversée par le tropique du Capricorne, c’est la région la plus ensoleillée de Madagascar.',
        meaningMg: 'Faritra mafana indrindra lalovan’ny fehin-tany Adijady.',
      },
    ],
    keyFactsFr: [
      'Troisième plus grand récif corallien de la planète',
      'Biodiversité florale à 95% endémique dans le bush épineux',
      'Tradition sacrée des tombeaux et des troupeaux de zébus',
    ],
    keyFactsMg: [
      'Haran-dranomasina fahatelo lehibe indrindra maneran-tany',
      '95% amin’ny zavamaniry ao an’ala tsilo dia tsy misy afa-tsy eto',
      'Fomban-drazana masina momba ny fandevenana sy ny omby',
    ],
    imageUrl: null,
    orderIndex: 5,
    status: 'PUBLISHED',
  },
];

// =========================================================================
// 5. FAUNE & FLORE EMBLÉMATIQUES (6 emblèmes du sanctuaire vivant)
// =========================================================================
export const DEFAULT_NATURE_EMBLEMS: DefaultNatureEmblem[] = [
  {
    id: 'ravinala',
    nameFr: "L'Arbre du Voyageur",
    nameMg: 'Ny Ravinala',
    scientificName: 'Ravenala madagascariensis',
    type: 'FLORA',
    statusFr: 'Emblème National de Madagascar',
    statusMg: 'Marika Ofisialin’ny Firenena',
    descriptionFr:
      'Plante endémique majestueuse formant un éventail parfait de feuilles géantes. Sa base creuse retient une eau de pluie pure que les voyageurs pouvaient boire pour étancher leur soif, d’où son surnom universel.',
    descriptionMg:
      'Zavamaniry mampalaza an’i Madagasikara manana ravina miendrika fikopahana. Mitahiry rano madio azo sotroina eny am-potony ka manavotra ny mpandalo.',
    culturalRoleFr:
      "Figure sur le sceau officiel de la République de Madagascar et le logo historique d'Air Madagascar. Ses feuilles robustes (ravina) servent traditionnellement de toiture et d'assiettes de fête.",
    culturalRoleMg:
      'Hita eo amin’ny kianjan’ny Repoblika sy ny fiaramanidina malagasy. Ny ravin-dravinala dia atao tafo amin’ny trano nentim-paharazana sy fihinanan-kanina.',
    proverbMg:
      '« Toy ny ravinala : an-tsaha manome aloka, an-tanàna manome tafo. »',
    proverbFr:
      '« Comme le ravinala : aux champs il donne l’ombre, au village il donne le toit. »',
    accentColor: '#2D7048',
    imageUrl: null,
    orderIndex: 0,
    status: 'PUBLISHED',
  },
  {
    id: 'baobab',
    nameFr: 'Le Baobab (Mère de la Forêt)',
    nameMg: 'Ny Renala',
    scientificName: 'Adansonia grandidieri / za / rubrostipa',
    type: 'FLORA',
    statusFr: '6 espèces endémiques sur 8 au monde',
    statusMg: 'Karazana 6 amin’ny 8 maneran-tany',
    descriptionFr:
      'Géant millénaire aux allures d’arbre planté à l’envers. Madagascar est le sanctuaire mondial des baobabs. L’espèce la plus célèbre, l’Adansonia grandidieri, s’élève jusqu’à 30 mètres de hauteur à Morondava.',
    descriptionMg:
      'Hazo goavana maharitra aman-jato taonany maro, toy ny natsimbadika ny fakany. Madagasikara no manana karazana Renala be indrindra maneran-tany.',
    culturalRoleFr:
      'Arbre sacré habité par les esprits ancestraux. Les villageois y déposent des offrandes (voky) et l’écorce sert à fabriquer des cordages très résistants sans abattre l’arbre.',
    culturalRoleMg:
      'Hazo masina ipetrahan’ny fanahin’ny razana. Tsy azo kapaina amin’ny fomba tsotra ary ny hodiny dia anaovana kofehy mafy dia mafy.',
    proverbMg:
      '« Ny Renala tsy mba maniry an-tsena, fa any an-ala vao mahita azy. »',
    proverbFr:
      '« Le grand baobab ne pousse pas au marché, c’est dans la forêt profonde qu’on le trouve. »',
    accentColor: '#8C4F1A',
    imageUrl: null,
    orderIndex: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'lemurien',
    nameFr: 'Le Lémurien Maki Catta',
    nameMg: 'Ny Maki Catta (Hira)',
    scientificName: 'Lemur catta',
    type: 'FAUNA',
    statusFr: 'Primate 100% Endémique',
    statusMg: 'Biby Tsy Misy Afa-tsy Eto',
    descriptionFr:
      'Célèbre lémurien à la queue annelée de 13 bandes blanches et 14 bandes noires. Vivant au sol et dans les arbres du Sud malgache, il prend d’étonnants « bains de soleil » assis en lotus le matin.',
    descriptionMg:
      'Gidro malaza manana rambo misy tsipika mainty sy fotsy mifandimby. Mipetraka any amin’ny faritra atsimo, tia mianina andro maraina toy ny olona misaintsaina.',
    culturalRoleFr:
      'Considéré dans de nombreuses régions comme un frère de l’homme (fady ny mamono azy). Il incarne la fragilité et la splendeur unique de la biodiversité malgache.',
    culturalRoleMg:
      'Fady amin’ny faritra maro ny mamono azy satria heverina ho manam-pihavanana amin’ny olombelona. Rehareha lehibe ho an’ny fizahan-tany.',
    proverbMg:
      '« Gidro miadana an-ala : tsy mba manao fanahy ratsy fa miaro ny toerany. »',
    proverbFr:
      '« Le lémurien tranquille en forêt ne cherche querelle à personne, il préserve son domaine. »',
    accentColor: '#9C6328',
    imageUrl: null,
    orderIndex: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'zebu',
    nameFr: 'Le Zébu Bossu Malgache',
    nameMg: 'Ny Omby Malagasy',
    scientificName: 'Bos taurus indicus',
    type: 'FAUNA',
    statusFr: 'Symbole de Force & de Richesse',
    statusMg: 'Mariky ny Harena sy ny Fiarahamonina',
    descriptionFr:
      'Reconnaissable à sa bosse graisseuse et à ses longues cornes arquées en lyre. Plus qu’un animal d’élevage, le zébu est le pilier économique, spirituel et social de la civilisation malgache.',
    descriptionMg:
      'Omby manana trafo sy tandroka lava miendrika valiha. Tsy biby fiompy fotsiny fa fototry ny fari-piainana, ny hasina ary ny fombafomba malagasy rehetra.',
    culturalRoleFr:
      'Présent à chaque étape de la vie : mariage (vodiondry), circoncision, labours des rizières (tany manitsaka), cérémonies funéraires et discours royaux (Kabary).',
    culturalRoleMg:
      'Eo foana amin’ny fotoan-dehibe : fampakaram-bady, famorana, fampandehanana tanimbary, fandevenana ary kabary am-pahibemaso.',
    proverbMg: '« Ny omby fisaorana, ny hena fisotroan-dronono. »',
    proverbFr:
      '« Le zébu est l’expression de la gratitude, son don honore celui qui le reçoit. »',
    accentColor: '#A63838',
    imageUrl: null,
    orderIndex: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'cameleon',
    nameFr: 'Le Caméléon de Madagascar',
    nameMg: 'Ny Tana / Tanalahy',
    scientificName: 'Furcifer pardalis / Brookesia micra',
    type: 'FAUNA',
    statusFr: 'Madagascar abrite la moitié des espèces mondiales',
    statusMg: 'Ny antsasaky ny tana maneran-tany dia eto',
    descriptionFr:
      'Maître du camouflage, capable de changer de couleur selon son humeur et la lumière. Madagascar abrite à la fois le plus grand caméléon (Parson) et le plus minuscule vertébré connu au monde (Brookesia).',
    descriptionMg:
      'Biby mahay miova loko araka ny toetr’andro sy ny fihetseham-pony. Eto no ahitana ny tana lehibe indrindra sy ny kely indrindra maneran-tany.',
    culturalRoleFr:
      'Modèle de sagesse et de circonspection proverbiale. Ses yeux indépendants lui permettent de regarder le passé d’un côté et l’avenir de l’autre sans précipitation.',
    culturalRoleMg:
      'Maneho ny fahendrena : ny masony iray mijery ny lasa, ny iray mijery ny hoavy. Modely amin’ny fahamalinana sy fahaiza-miaina.',
    proverbMg: '« Toy ny tana : mijery aloha, mijery aoriana vao mandia. »',
    proverbFr:
      '« Tel le caméléon : il regarde devant, il regarde derrière avant d’avancer un pas. »',
    accentColor: '#438258',
    imageUrl: null,
    orderIndex: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'orchidee',
    nameFr: "L'Orchidée Comète (Étoile de Madagascar)",
    nameMg: 'Ny Voronkazo / Angraecum',
    scientificName: 'Angraecum sesquipedale',
    type: 'FLORA',
    statusFr: 'Fleur Mythique de Darwin',
    statusMg: 'Voninkazo Miavaka Laza Eran-tany',
    descriptionFr:
      'Splendide orchidée blanche aux pétales cireux en forme d’étoile. Elle possède un éperon nectarifère de près de 30 cm de long. Charles Darwin avait prédit l’existence d’un papillon géant capable de la polliniser 40 ans avant sa découverte.',
    descriptionMg:
      'Orkide fotsy madio miendrika kintana. Manana lava-bavony mahatratra 30 sm. Charles Darwin dia efa nilaza mialoha ny fisian’ny lolo lehibe mitsentsitra azy 40 taona talohan’ny nahitana izany.',
    culturalRoleFr:
      'Symbole de pureté, de mystère et d’élégance naturelle. Fleur emblématique protégée des forêts côtières de l’Est.',
    culturalRoleMg:
      'Mariky ny fahadiovana, ny haingo voajanahary ary ny zava-miafina mahavariana amin’ny natiora malagasy.',
    proverbMg:
      '« Ny voninkazo tsara tarehy tsy mba mitabataba, fa ny fofony no manintona. »',
    proverbFr:
      '« La belle fleur ne fait point de tapage, c’est son doux parfum qui attire le regard. »',
    accentColor: '#2F6E7A',
    imageUrl: null,
    orderIndex: 5,
    status: 'PUBLISHED',
  },
];

// =========================================================================
// 6. GRANDES DATES DE LA NATION MALGACHE (Jalons historiques & constitutionnels)
// =========================================================================
export const DEFAULT_HISTORY_DATES: DefaultHistoryDate[] = [
  {
    id: 'date-1817',
    year: '1817',
    exactDate: '23 Octobre 1817',
    titleFr: 'Traité d’Amitié & Reconnaissance du Royaume',
    titleMg: 'Fifanarahana Fihavanana & Fankatoavana ny Fanjakana',
    era: 'Royaume de Madagascar',
    summaryFr:
      'Le Roi Radama Ier signe avec le gouverneur britannique Farquhar un traité historique qui abolit l’exportation d’esclaves et reconnaît Radama comme « Roi de Madagascar ».',
    summaryMg:
      'Nanao sonia fifanarahana tamin’ny governora anglisy ny Mpanjaka Radama I, nampitsahatra ny fivarotana andevo ary nankatoavina ho « Mpanjakan’i Madagasikara ».',
    impactFr:
      "Introduction de l'écriture latine du malgache, de l'imprimerie et de l'école moderne.",
    impactMg:
      'Fampidirana ny soratra latina ho an’ny teny malagasy, ny fanaovan-gazety sy ny sekoly.',
    accentColor: '#2F5C75',
    imageUrl: null,
    orderIndex: 0,
    status: 'PUBLISHED',
  },
  {
    id: 'date-1896',
    year: '1896',
    exactDate: '6 Août 1896',
    titleFr: 'Loi d’Annexion & Fin de la Royauté',
    titleMg: 'Lalàna Naha-zanatany & Faran’ny Fanjakana',
    era: 'Période Coloniale',
    summaryFr:
      'Le parlement français déclare Madagascar colonie française. La reine Ranavalona III est exilée à la Réunion puis à Alger, mettant fin à des siècles de royauté unifiée.',
    summaryMg:
      'Nambaran’ny fanjakana frantsay ho zanatany i Madagasikara. Nalefa sesitany tany Alger ny Mpanjakavavy Ranavalona III ka nifarana teo ny fitondrana mpanjaka.',
    impactFr:
      'Début de la résistance des Menalamba et perte temporaire de la souveraineté.',
    impactMg: 'Fiandohan’ny hetsika Menalamba sy fiarovana ny fiandrianana.',
    accentColor: '#5B4468',
    imageUrl: null,
    orderIndex: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'date-1947',
    year: '1947',
    exactDate: '29 Mars 1947',
    titleFr: 'L’Insurrection Patriotique Nationale',
    titleMg: 'Ny Fikomian’ny Maherifon’ny 1947',
    era: 'Lutte pour la Liberté',
    summaryFr:
      'Soulèvement héroïque du peuple malgache (MDRM et patriotes) contre le régime colonial pour exiger l’indépendance immédiate. La répression sanglante fit des dizaines de milliers de martyrs.',
    summaryMg:
      'Fikatrohana mahery vaika nataon’ireo tia tanindrazana nanerana ny Nosy nitakiana ny fahafahana. Nahafatesana maherifo an’aliny maro ho an’ny firenena.',
    impactFr:
      'Journée nationale du souvenir des martyrs (Mahery fo) et réveil décisif de la conscience anticoloniale.',
    impactMg:
      'Andro fahatsiarovana ireo Mahery Fon’ny firenena maty ho an’ny tanindrazana.',
    accentColor: '#9B3D3D',
    imageUrl: null,
    orderIndex: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'date-1958',
    year: '1958',
    exactDate: '14 Octobre 1958',
    titleFr: 'Proclamation de la République Malgache',
    titleMg: 'Fijoroan’ny Repoblika Malagasy',
    era: 'Fondation des Institutions',
    summaryFr:
      'Adoption du statut d’État membre de la Communauté et création officielle de la République Malgache, avec son drapeau blanc-rouge-vert et son hymne « Ry Tanindrazanay Malala ô ».',
    summaryMg:
      'Famoronana ofisialy ny Repoblika Malagasy, niaraka tamin’ny sainam-pirenena fotsy-mena-maitso sy ny hiram-pirenena « Ry Tanindrazanay Malala ô ».',
    impactFr:
      'Naissance de l’État de droit républicain et choix des symboles nationaux.',
    impactMg:
      'Fipoiran’ny fanjakana repoblikanina sy ny marika famantarana ny firenena.',
    accentColor: '#8C4F1A',
    imageUrl: null,
    orderIndex: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'date-1960',
    year: '1960',
    exactDate: '26 Juin 1960',
    titleFr: "Proclamation de l'Indépendance",
    titleMg: 'Fanambarana ny Fahaleovantena',
    era: 'Naissance de la République Moderne',
    summaryFr:
      'Après 64 années de colonisation française, Madagascar recouvre solennellement sa souveraineté nationale au stade de Mahamasina, sous la présidence de Philibert Tsiranana.',
    summaryMg:
      'Taorian’ny 64 taona naha-zanatany, niverina tamin’i Madagasikara ny fiandrianam-pirenena teny amin’ny kianjan’i Mahamasina teo ambany fitarihan’ny Filoha Philibert Tsiranana.',
    impactFr:
      'Fête nationale annuelle célébrée par tous les Malgaches dans le monde entier.',
    impactMg:
      'Fetim-pirenena ankalazaina isan-taona manerana an’izao tontolo izao.',
    accentColor: '#2A6B3D',
    imageUrl: null,
    orderIndex: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'date-1975',
    year: '1975',
    exactDate: '21 Décembre 1975',
    titleFr: 'Proclamation de la Deuxième République',
    titleMg: 'Fananganana ny Repoblika Faharoa',
    era: 'République Démocratique Malgache',
    summaryFr:
      'Adoption par référendum de la Charte de la Révolution Socialiste et de la Constitution instituant la République Démocratique de Madagascar sous la présidence de Didier Ratsiraka.',
    summaryMg:
      'Fankatoavana tamin’ny fitsapankevi-bahoaka ny Boky Mena sy ny Lalàmpanorenan’ny Repoblika Demokratikan’i Madagasikara.',
    impactFr:
      'Réorganisation administrative autour des Fokonolona et des collectivités décentralisées.',
    impactMg:
      'Fandaminana vaovao ny fitantanana mifototra amin’ny Fokonolona sy ny fitsinjaram-pahefana.',
    accentColor: '#9E3D36',
    imageUrl: null,
    orderIndex: 5,
    status: 'PUBLISHED',
  },
  {
    id: 'date-1992',
    year: '1992',
    exactDate: '19 Août 1992',
    titleFr: 'Constitution de la Troisième République',
    titleMg: 'Lalàmpanorenan’ny Repoblika Fahatelo',
    era: 'Ouverture Démocratique',
    summaryFr:
      'À l’issue des mobilisations des Forces Vives, le peuple adopte par référendum la Constitution de la IIIe République ouvrant l’ère du multipartisme intégral.',
    summaryMg:
      'Taorian’ny tolona nataon’ny Hery Velona, nankatoavin’ny vahoaka ny Lalàmpanorenan’ny Repoblika faha-3 nametraka ny fahalalahana ara-politika sy ny antoko maro.',
    impactFr:
      'Alternance démocratique et refondation du cadre pluraliste malgache.',
    impactMg:
      'Fifandimbiasana ara-demokrasia sy fanamafisana ny fahalalahana maneho hevitra.',
    accentColor: '#3A7D5C',
    imageUrl: null,
    orderIndex: 6,
    status: 'PUBLISHED',
  },
  {
    id: 'date-2010',
    year: '2010',
    exactDate: '11 Décembre 2010',
    titleFr: 'Promulgation de la IVème République',
    titleMg: 'Fampandaniana ny Repoblika Fahaefatra',
    era: 'IVème République',
    summaryFr:
      'Promulgation de la Constitution de la Quatrième République adoptée par référendum en novembre 2010, réorganisant les institutions autour du bicaméralisme et des collectivités territoriales.',
    summaryMg:
      'Famoahana ny Lalàmpanorenan’ny Repoblika faha-4 izay nankatoavina tamin’ny fitsapankevi-bahoaka tamin’ny Novambra 2010.',
    impactFr:
      'Cadre constitutionnel de la vie politique malgache de 2010 à 2025.',
    impactMg:
      'Rafitra ara-dalàmpanorenana nitondra ny fiainam-pirenena nanomboka ny 2010 hatramin’ny 2025.',
    accentColor: '#2F4A75',
    imageUrl: null,
    orderIndex: 7,
    status: 'PUBLISHED',
  },
  {
    id: 'date-2025',
    year: '2025',
    exactDate: '17 Octobre 2025',
    titleFr: 'Transition & Refondation de la République',
    titleMg: 'Tetezamita & Fanavaozana ny Repoblika',
    era: 'Transition (Refondation)',
    summaryFr:
      'Après la mobilisation nationale d’octobre 2025, la Haute Cour Constitutionnelle investit le Colonel Michaël Randrianirina comme Président de la Transition chargée de la Refondation institutionnelle.',
    summaryMg:
      'Taorian’ny hetsi-bahoaka tamin’ny Oktobra 2025, napetraky ny HCC tamin’ny 17 Oktobra 2025 ny Kolonely Michaël Randrianirina hitondra ny Fanavaozana ara-panjakana.',
    impactFr:
      'Lancement d’un cycle de réformes constitutionnelles et électorales.',
    impactMg:
      'Fanombohana ny dinika nasionaly sy ny fanavaozana ny lalàm-pifidianana.',
    accentColor: '#3A5F47',
    imageUrl: null,
    orderIndex: 8,
    status: 'PUBLISHED',
  },
];

// =========================================================================
// 7. EMBLÈMES & SCEAUX D'ÉTAT HISTORIQUES (5 sceaux républicains & royaux)
// =========================================================================
export const DEFAULT_NATIONAL_EMBLEMS: DefaultNationalEmblem[] = [
  {
    id: 'embleme-1868-ranavalona-ii',
    period: '1868 - 1883',
    government:
      "Royaume de Madagascar (sous Ranavalona II) / Fanjakan'i Madagasikara",
    descriptionFr:
      "Écu écartelé au 1 d'argent au zébu de sable, au 2 d'argent au ravinala de sinople, au 3 d'argent au bouclier et sagaies de sable, au 4 d'argent au riz de sinople, et sur le tout de cendres en croix au centre et aux bords azur. Surmonté de la couronne de Ranavalona Ire en timbre, avec en tenants, en dextre, un marchand vêtu d'un dishdasha, et senestre, un soldat merina en tenue d'apparat.",
    descriptionMg:
      "Ampinga mizara efatra : omby mainty amin'ny fotsy, ravinala maitso, ampinga sy lefona fiarovana, ary salohim-bary maitso. Eo amboniny ny satro-boninahitry Ranavalona I, tohanan'ny mpivarotra sy miaramila merina manao fanamiana manetriketrika.",
    notesFr:
      "Le tout repose sur un cylindre de sable gravé de la devise historique : « Tsy adidiko izaho irery, fa adidiko izaho sy ianao » (Ce n'est pas mon devoir à moi seul, mais notre devoir à vous et à moi).",
    notesMg:
      "Miorina amin'ny teny filamatra manan-tantara : « Tsy adidiko izaho irery, fa adidiko izaho sy ianao ».",
    imageUrl: null,
    orderIndex: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-1883-ranavalona-iii',
    period: '1883 - 1897',
    government:
      "Royaume de Madagascar (sous Ranavalona III) / Fanjakan'i Madagasikara",
    descriptionFr:
      "Écu d'azur, au soleil d'or figuré, chargé d'un aigle de sable (Voromahery) couronné de gueules ; en pointe, cinq étoiles d'or ; à la couronne de laurier de sinople en orle, le point de jonction chargé d'une étoile d'argent à cinq rais, ajourée d'or.",
    descriptionMg:
      'Ampinga manga ahitana masoandro volamena misy Voromahery misatro-boninahitra mena ; kintana volamena dimy eo ambany ; fehezam-boninkazo laorie maitso ary kintana volafotsy dimy rantsana.',
    notesFr:
      "Armoiries royales sous Ranavalona III, symbole d'autorité souveraine et de résistance nationale avant l'annexion coloniale française de 1896.",
    notesMg:
      "Mari-piandrianana tamin'ny andron-dRanavalona III, mariky ny fahefana mpanjaka sy ny fiarovana ny tanindrazana.",
    imageUrl: null,
    orderIndex: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-1897-colonie',
    period: '1897 - 1959',
    government: 'Colonie de Madagascar et dépendances (Gouvernement Général)',
    descriptionFr:
      "Sceau du Gouvernement Général de Madagascar et dépendances : Écu de gueules gravé des initiales officielles du gouvernement général avec les attributs administratifs de l'époque.",
    descriptionMg:
      "Tombo-kase sy mari-panjakana tamin'ny fanjanahan-tany : ampinga mena misy ny soratra voalohan'ny Governemanta Jeneraly sy ny mari-pamantarana frantsay.",
    notesFr:
      "Utilisé sur l'ensemble des actes officiels, décrets et sceaux administratifs de la colonie jusqu'à la proclamation de la République autonome en 1958.",
    notesMg:
      "Nampiasaina tamin'ny taratasim-panjakana rehetra teto Madagasikara talohan'ny fahaleovantena.",
    imageUrl: null,
    orderIndex: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-1959-premiere-republique',
    period: '1959 - 1976',
    government: 'Première République (Repoblika Malagasy)',
    descriptionFr:
      "Écu d'argent au ravinala feuillé de sinople (vert) avec pour supports des feuilles et épis de riz d'or, soutenu par une tête de zébu de sable au centre.",
    descriptionMg:
      "Ampinga volafotsy misy ravinala maitso, fehezin'ny ravina sy salohim-bary volamena, tohanan'ny lohan'omby mainty eo afovoany.",
    notesFr:
      'Marqué de la devise officielle : « Fahafahana - Tanindrazana - Fandrosoana » (Liberté - Patrie - Progrès) et surmonté du cri : « Repoblika Malagasy ». Adopté sous la présidence de Philibert Tsiranana.',
    notesMg:
      "Misy ny teny filamatra : « Fahafahana - Tanindrazana - Fandrosoana » ary teny fiantsoana : « Repoblika Malagasy ». Nolaniana tamin'ny fitondran'i Philibert Tsiranana.",
    imageUrl: null,
    orderIndex: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-1976-deuxieme-republique',
    period: '1976 - 1993',
    government:
      'Deuxième République / République Démocratique Malgache (Repoblika Demokratika Malagasy)',
    descriptionFr:
      "Écu orangé au soleil levant de gueules, roue dentée de sable (l'industrie), bêche d'or (angady pour le paysan), fusil d'or (pour le militaire) et porte-plume de gueules (pour le travailleur intellectuel), support de feuilles de riz d'or.",
    descriptionMg:
      "Mari-piandrianana sosialista : masoandro mena miposaka, kodiarana indostrialy, angady (ho an'ny tantsaha), basy volamena (ho an'ny miaramila) ary penina (ho an'ny mpiasa saina), voahodidina salohim-bary.",
    notesFr:
      "Surmonté de l'Étoile rouge en cimier et du cri « Repoblika Demokratika Malagasy ». Devise : « Tanindrazana - Tolom-piavotana - Fahafahana » (Patrie - Révolution - Liberté). Adopté par ordonnance le 6 février 1976 sous Didier Ratsiraka.",
    notesMg:
      'Misy kintana mena eo ambony sy teny fiantsoana « Repoblika Demokratika Malagasy ». Teny filamatra : « Tanindrazana - Tolom-piavotana - Fahafahana ». Nampiharina ny 6 Febroary 1976.',
    imageUrl: null,
    orderIndex: 5,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-1993-troisieme-republique',
    period: '1993 - 1998',
    government: 'Troisième République (Repoblikan’i Madagasikara)',
    descriptionFr:
      "Écu d'argent avec la topographie de l'île en gueules (rouge), surmontée d'un arbre du voyageur (ravinala) feuillé de sinople, sur un pavage de sinople en terrasse, feuilles de riz de sinople en supports et tête de zébu de gueules en soutien.",
    descriptionMg:
      "Ampinga volafotsy ahitana ny sarintanin'ny Nosy miloko mena, ravinala maitso misandrahaka, salohim-bary maitso ary lohan'omby mena eo ambany.",
    notesFr:
      "Surmonté du cri « Repoblikan'i Madagasikara ». Devise : « Tanindrazana - Fahafahana - Fahamarinana » (Patrie - Liberté - Justice). Symbole de la renaissance démocratique sous Albert Zafy.",
    notesMg:
      "Teny fiantsoana « Repoblikan'i Madagasikara ». Teny filamatra : « Tanindrazana - Fahafahana - Fahamarinana ». Mariky ny vanim-potoana nentin'i Albert Zafy.",
    imageUrl: null,
    orderIndex: 6,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-1998-troisieme-republique-revisee',
    period: '1998 - 2011',
    government: 'Troisième République Révisée (Repoblikan’i Madagasikara)',
    descriptionFr:
      "Écu d'argent avec la topographie de l'île en gueules, feuillée de sinople, le tout sur fond d'or, sur un pavage d'or en terrasse, aux supports de feuilles de riz de sinople et au zébu de gueules en soutien.",
    descriptionMg:
      "Diska volamena ahitana ny sarintanin'i Madagasikara mena, ravinala maitso, salohim-bary ary lohan'omby mena eo ambany.",
    notesFr:
      "Surmonté du cri « Repoblikan'i Madagasikara ». Devise révisée : « Tanindrazana - Fahafahana - Fandrosoana » (Patrie - Liberté - Progrès). Modification adoptée suite à la révision constitutionnelle de 1998.",
    notesMg:
      "Teny filamatra : « Tanindrazana - Fahafahana - Fandrosoana ». Fanovana nentin'ny fanitsiana ny Lalàmpanorenana tamin'ny 1998.",
    imageUrl: null,
    orderIndex: 7,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-2011-quatrieme-republique',
    period: 'Depuis 2011',
    government: 'Quatrième République (Repoblikan’i Madagasikara)',
    descriptionFr:
      "Sceau officiel de la République : Disque d'argent et d'or arborant en son centre la silhouette géographique de Madagascar en rouge, surmontée du Ravinala épanoui en éventail, avec au bas une tête de zébu rouge encadrée de gerbes et épis de riz dorés.",
    descriptionMg:
      "Tombo-kase ofisialin'ny Repoblika : Diska volamena misy ny sarintanin'i Madagasikara mena eo afovoany, ravinala maitso misokatra eo ambony, lohan'omby mena ary salohim-bary volamena eo ambany.",
    notesFr:
      'En haut la légende « Repoblikan’i Madagasikara ». En bas, la devise républicaine : « Fitiavana, Tanindrazana, Fandrosoana » (Amour, Patrie, Progrès). Gardien officiel : le Ministre de la Justice, Garde des Sceaux.',
    notesMg:
      'Eo ambony : « Repoblikan’i Madagasikara ». Eo ambany ny teny filamatra : « Fitiavana, Tanindrazana, Fandrosoana ». Mpitahiry ny Tombo-kase : ny Minisitry ny Fitsarana.',
    imageUrl: null,
    orderIndex: 8,
    status: 'PUBLISHED',
  },
  {
    id: 'embleme-2011-premier-ministre',
    period: 'Depuis 2011',
    government:
      'Primature / Sceau du Premier Ministre (Repoblikan’i Madagasikara)',
    descriptionFr:
      'Sceau officiel du Premier ministre chef du gouvernement, décliné des armoiries de la IVe République avec mentions institutionnelles et attributs républicains de la Primature.',
    descriptionMg:
      "Tombo-kase ofisialin'ny Praiminisitra lehiben'ny governemanta, namboarina manokana avy amin'ny mari-panjakan'ny Repoblika faha-4 miaraka amin'ny soratry ny Primatiora.",
    notesFr:
      'Arboré depuis 2011 sur les correspondances officielles, ordonnances, décrets et arrêtés primatoriaux.',
    notesMg:
      "Apetaka amin'ny didim-panjakana sy taratasin'ny Praiminisitra manomboka tamin'ny 2011.",
    imageUrl: null,
    orderIndex: 9,
    status: 'PUBLISHED',
  },
];
