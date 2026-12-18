export interface SeedRegion23 {
  code: string;
  slug: string;
  name: string;
  capital: string;
  provinceCode:
    | 'ANTANANARIVO'
    | 'FIANARANTSOA'
    | 'TOAMASINA'
    | 'MAHAJANGA'
    | 'TOLIARA'
    | 'ANTSIRANANA';
  provinceName: string;
  districts: string[];
  areaKm2: number;
  latitude: number;
  longitude: number;
  svgRegionId: string;
  orderIndex: number;
  descriptionFr: string;
  descriptionMg: string;
}

/**
 * Les 23 régions officielles de Madagascar (incluant la scission Vatovavy / Fitovinany,
 * Loi n° 2021-010 ; la création d'Ambatosoa par la Loi n° 2023-012 est signalée dans la fiche
 * historique d'Analanjirofo en attendant son plein déploiement institutionnel).
 */
export const MADAGASCAR_23_REGIONS: SeedRegion23[] = [
  // Province d'Antananarivo
  {
    code: 'MG-ANALAMANGA',
    slug: 'analamanga',
    name: 'Analamanga',
    capital: 'Antananarivo',
    provinceCode: 'ANTANANARIVO',
    provinceName: "Province d'Antananarivo",
    districts: [
      'Ambohidratrimo',
      'Andramasina',
      'Anjozorobe',
      'Ankazobe',
      'Antananarivo-Atsimondrano',
      'Antananarivo-Avaradrano',
      'Antananarivo-Renivohitra',
      'Manjakandriana',
    ],
    areaKm2: 17343,
    latitude: -18.8792,
    longitude: 47.5079,
    svgRegionId: 'region-analamanga',
    orderIndex: 1,
    descriptionFr:
      'Région des Hautes Terres abritant la capitale nationale Antananarivo, la colline sacrée d’Ambohimanga (UNESCO) et les anciens Rova.',
    descriptionMg:
      'Faritra ao afovoan-tany misy ny renivohitra Antananarivo sy ny tendrombohitra masina Ambohimanga (UNESCO).',
  },
  {
    code: 'MG-VAKINANKARATRA',
    slug: 'vakinankaratra',
    name: 'Vakinankaratra',
    capital: 'Antsirabe',
    provinceCode: 'ANTANANARIVO',
    provinceName: "Province d'Antananarivo",
    districts: [
      'Ambatolampy',
      'Antanifotsy',
      'Antsirabe I',
      'Antsirabe II',
      'Betafo',
      'Faratsiho',
      'Mandoto',
    ],
    areaKm2: 16599,
    latitude: -19.8659,
    longitude: 47.0333,
    svgRegionId: 'region-vakinankaratra',
    orderIndex: 2,
    descriptionFr:
      'Massif volcanique de l’Ankaratra (Tsiafajavona, 2 643 m), lacs de cratère (Tritriva, Andraikiba), thermalisme et grenier agricole central.',
    descriptionMg:
      "Faritra eo ambanin'ny tangoron-tendrombohitra Ankaratra (Tsiafajavona 2 643 m), farihin'i Tritriva sy Antsirabe.",
  },
  {
    code: 'MG-ITASY',
    slug: 'itasy',
    name: 'Itasy',
    capital: 'Miarinarivo',
    provinceCode: 'ANTANANARIVO',
    provinceName: "Province d'Antananarivo",
    districts: ['Arivonimamo', 'Miarinarivo', 'Soavinandriana'],
    areaKm2: 6993,
    latitude: -19.0167,
    longitude: 46.7667,
    svgRegionId: 'region-itasy',
    orderIndex: 3,
    descriptionFr:
      'Plus petite région du pays par la superficie, célèbre pour le lac Itasy, les chutes de la Lily et les récits d’origine liés à Ranoro et aux Vazimba.',
    descriptionMg:
      "Faritra kely indrindra eto Madagasikara nefa manan-karena ara-boajanahary sy ara-lovantsofina (farihin'Itasy, ranomasin'i Lily).",
  },
  {
    code: 'MG-BONGOLAVA',
    slug: 'bongolava',
    name: 'Bongolava',
    capital: 'Tsiroanomandidy',
    provinceCode: 'ANTANANARIVO',
    provinceName: "Province d'Antananarivo",
    districts: ['Fenoarivobe', 'Tsiroanomandidy'],
    areaKm2: 16688,
    latitude: -18.7697,
    longitude: 46.0465,
    svgRegionId: 'region-bongolava',
    orderIndex: 4,
    descriptionFr:
      'Région de transition entre les Hautes Terres et le Moyen-Ouest, grand carrefour pastoral et agricole autour de Tsiroanomandidy.',
    descriptionMg:
      "Faritra mampitohy ny afovoan-tany sy ny andrefana afovoany, foiben'ny fiompiana sy fambolena lehibe.",
  },

  // Province de Fianarantsoa
  {
    code: 'MG-HAUTE_MATSIATRA',
    slug: 'haute-matsiatra',
    name: 'Haute Matsiatra',
    capital: 'Fianarantsoa',
    provinceCode: 'FIANARANTSOA',
    provinceName: 'Province de Fianarantsoa',
    districts: [
      'Ambalavao',
      'Ambohimahasoa',
      'Fianarantsoa',
      'Ikalamavony',
      'Isandra',
      'Lalangina',
      'Vohibato',
    ],
    areaKm2: 21080,
    latitude: -21.4536,
    longitude: 47.0857,
    svgRegionId: 'region-haute-matsiatra',
    orderIndex: 5,
    descriptionFr:
      'Cœur historique du pays Betsileo autour de Fianarantsoa, du massif de l’Andringitra (pic Boby, 2 658 m) et des rizières en gradins.',
    descriptionMg:
      "Fon'ny tanin'ny Betsileo manodidina an'i Fianarantsoa, ny valan-javaboarin'Andringitra (Imarivolanitra) ary ny tanimbary an-tanety.",
  },
  {
    code: 'MG-AMORON_I_MANIA',
    slug: 'amoron-i-mania',
    name: "Amoron'i Mania",
    capital: 'Ambositra',
    provinceCode: 'FIANARANTSOA',
    provinceName: 'Province de Fianarantsoa',
    districts: ['Ambatofinandrahana', 'Ambositra', 'Fandriana', 'Manandriana'],
    areaKm2: 16141,
    latitude: -20.5333,
    longitude: 47.25,
    svgRegionId: 'region-amoron-i-mania',
    orderIndex: 6,
    descriptionFr:
      'Capitale de la marqueterie et de la sculpture sur bois Zafimaniry (Patrimoine culturel immatériel de l’UNESCO) et berceau du savika.',
    descriptionMg:
      'Renivohitry ny asa tanana hazo sy ny sary sokitra Zafimaniry (UNESCO) ary ny fomba fanao savika.',
  },
  {
    code: 'MG-VATOVAVY',
    slug: 'vatovavy',
    name: 'Vatovavy',
    capital: 'Mananjary',
    provinceCode: 'FIANARANTSOA',
    provinceName: 'Province de Fianarantsoa',
    districts: ['Ifanadiana', 'Mananjary', 'Nosy Varika'],
    areaKm2: 12775,
    latitude: -21.2303,
    longitude: 48.3417,
    svgRegionId: 'region-vatovavy',
    orderIndex: 7,
    descriptionFr:
      'Créée par la Loi n° 2021-010 (scission de Vatovavy-Fitovinany), elle abrite Mananjary, le rite septennal du Sambatra et le parc de Ranomafana.',
    descriptionMg:
      "Faritra niforona tamin'ny Lalàna 2021-010, ahitana an'i Mananjary, ny fomba fanao Sambatra ary ny valan-javaboarin'i Ranomafana.",
  },
  {
    code: 'MG-FITOVINANY',
    slug: 'fitovinany',
    name: 'Fitovinany',
    capital: 'Manakara',
    provinceCode: 'FIANARANTSOA',
    provinceName: 'Province de Fianarantsoa',
    districts: ['Ikongo', 'Manakara', 'Vohipeno'],
    areaKm2: 7960,
    latitude: -22.1333,
    longitude: 48.0167,
    svgRegionId: 'region-fitovinany',
    orderIndex: 8,
    descriptionFr:
      'Créée par la Loi n° 2021-010 autour de Manakara et Vohipeno ; foyer des manuscrits anciens Sorabe et du papier Antemoro.',
    descriptionMg:
      "Faritra niforona tamin'ny Lalàna 2021-010 manodidina an'i Manakara sy Vohipeno ; tanindrazan'ny Sorabe sy ny taratasy Antemoro.",
  },
  {
    code: 'MG-IHOROMBE',
    slug: 'ihorombe',
    name: 'Ihorombe',
    capital: 'Ihosy',
    provinceCode: 'FIANARANTSOA',
    provinceName: 'Province de Fianarantsoa',
    districts: ['Iakora', 'Ihosy', 'Ivohibe'],
    areaKm2: 26391,
    latitude: -22.4029,
    longitude: 46.1258,
    svgRegionId: 'region-ihorombe',
    orderIndex: 9,
    descriptionFr:
      'Vaste plateau pastoral du pays Bara traversé par la RN7, abritant les canyons gréseux du Parc national de l’Isalo près de Ranohira.',
    descriptionMg:
      "Lembalemba malalaka ao amin'ny tanin'ny Bara, ahitana ny valan-javaboarin'Isalo sy ny vatolampy miavaka.",
  },
  {
    code: 'MG-ATSIMO_ATSINANANA',
    slug: 'atsimo-atsinanana',
    name: 'Atsimo-Atsinanana',
    capital: 'Farafangana',
    provinceCode: 'FIANARANTSOA',
    provinceName: 'Province de Fianarantsoa',
    districts: [
      'Befotaka',
      'Farafangana',
      'Midongy-Atsimo',
      'Vangaindrano',
      'Vondrozo',
    ],
    areaKm2: 18863,
    latitude: -22.8222,
    longitude: 47.8262,
    svgRegionId: 'region-atsimo-atsinanana',
    orderIndex: 10,
    descriptionFr:
      'Côte sud-est verdoyante allant jusqu’aux forêts humides de Midongy-du-Sud et aux rivières côtières de Farafangana et Vangaindrano.',
    descriptionMg:
      'Faritra atsimo-atsinanana manankarena ala mando (Midongy-Atsimo) sy renirano madio.',
  },

  // Province de Toamasina
  {
    code: 'MG-ATSINANANA',
    slug: 'atsinanana',
    name: 'Atsinanana',
    capital: 'Toamasina',
    provinceCode: 'TOAMASINA',
    provinceName: 'Province de Toamasina',
    districts: [
      'Antanambao Manampotsy',
      'Brickaville',
      'Mahanoro',
      'Marolambo',
      'Toamasina I',
      'Toamasina II',
      'Vatomandry',
    ],
    areaKm2: 21934,
    latitude: -18.1492,
    longitude: 49.4023,
    svgRegionId: 'region-atsinanana',
    orderIndex: 11,
    descriptionFr:
      'Façade maritime orientale centrée sur Toamasina, premier port de Madagascar, et le canal historique des Pangalanes.',
    descriptionMg:
      "Morontsiraka atsinanana misy an'i Toamasina, seranan-tsambo voalohany eto Madagasikara, sy ny lakandranon'i Pangalanes.",
  },
  {
    code: 'MG-ANALANJIROFO',
    slug: 'analanjirofo',
    name: 'Analanjirofo',
    capital: 'Fenoarivo Atsinanana',
    provinceCode: 'TOAMASINA',
    provinceName: 'Province de Toamasina',
    districts: [
      'Fenoarivo Atsinanana',
      'Mananara-Avaratra',
      'Maroantsetra',
      'Nosy Boraha (Sainte-Marie)',
      'Soanierana Ivongo',
      'Vavatenina',
    ],
    areaKm2: 21930,
    latitude: -17.3667,
    longitude: 49.4167,
    svgRegionId: 'region-analanjirofo',
    orderIndex: 12,
    descriptionFr:
      'Littoral du girofle, baie d’Antongil, réserve de biosphère de Mananara-Nord et île Sainte-Marie (Nosy Boraha). Note : la Loi n° 2023-012 prévoit le détachement de Maroantsetra et Mananara-Avaratra en région Ambatosoa.',
    descriptionMg:
      "Tanin'ny jirofo, Helodranon'Antongila ary Nosy Boraha. Fanamarihana: ny Lalàna 2023-012 dia manomana ny famoronana ny faritra Ambatosoa (Maroantsetra sy Mananara-Avaratra).",
  },
  {
    code: 'MG-ALAOTRA_MANGORO',
    slug: 'alaotra-mangoro',
    name: 'Alaotra-Mangoro',
    capital: 'Ambatondrazaka',
    provinceCode: 'TOAMASINA',
    provinceName: 'Province de Toamasina',
    districts: [
      'Ambatondrazaka',
      'Amparafaravola',
      'Andilamena',
      'Anosibe An’ala',
      'Moramanga',
    ],
    areaKm2: 31948,
    latitude: -17.8333,
    longitude: 48.4167,
    svgRegionId: 'region-alaotra-mangoro',
    orderIndex: 13,
    descriptionFr:
      'Premier grenier à riz autour du lac Alaotra (plus grand lac du pays), forêts humides d’Andasibe-Mantadia et lieu de mémoire de Moramanga (1947).',
    descriptionMg:
      "Faritra famatsiam-bary lehibe indrindra manodidina ny farihin'Alaotra, Andasibe-Mantadia ary Moramanga.",
  },

  // Province de Mahajanga
  {
    code: 'MG-BOENY',
    slug: 'boeny',
    name: 'Boeny',
    capital: 'Mahajanga',
    provinceCode: 'MAHAJANGA',
    provinceName: 'Province de Mahajanga',
    districts: [
      'Ambatoboeny',
      'Mahajanga I',
      'Mahajanga II',
      'Marovoay',
      'Mitsinjo',
      'Soalala',
    ],
    areaKm2: 31046,
    latitude: -15.7167,
    longitude: 46.3167,
    svgRegionId: 'region-boeny',
    orderIndex: 14,
    descriptionFr:
      'Cœur de l’ancien royaume sakalava du Boina : embouchure de la Betsiboka, parc d’Ankarafantsika, lac Kinkony (Ramsar) et baie de Baly (Angonoka).',
    descriptionMg:
      "Fanjakana Sakalava Boeny fahiny, vavan'i Betsiboka, Ankarafantsika, farihy Kinkony ary helodranon'i Baly.",
  },
  {
    code: 'MG-SOFIA',
    slug: 'sofia',
    name: 'Sofia',
    capital: 'Antsohihy',
    provinceCode: 'MAHAJANGA',
    provinceName: 'Province de Mahajanga',
    districts: [
      'Analalava',
      'Antsohihy',
      'Bealanana',
      'Befandriana-Avaratra',
      'Mampikony',
      'Mandritsara',
      'Port-Bergé (Boriziny)',
    ],
    areaKm2: 50100,
    latitude: -14.8796,
    longitude: 47.9875,
    svgRegionId: 'region-sofia',
    orderIndex: 15,
    descriptionFr:
      'Territoire majeur du peuple Tsimihety dans le Nord-Ouest, étendu des hautes terres du massif du Tsaratanana aux plaines de la rivière Sofia.',
    descriptionMg:
      "Tanin'ny Tsimihety ao avaratra-andrefana, hatrany Tsaratanana ka hatrany amin'ny morontsirak'Analalava.",
  },
  {
    code: 'MG-BETSIBOKA',
    slug: 'betsiboka',
    name: 'Betsiboka',
    capital: 'Maevatanana',
    provinceCode: 'MAHAJANGA',
    provinceName: 'Province de Mahajanga',
    districts: ['Kandreho', 'Maevatanana', 'Tsaratanana'],
    areaKm2: 30025,
    latitude: -16.95,
    longitude: 46.8333,
    svgRegionId: 'region-betsiboka',
    orderIndex: 16,
    descriptionFr:
      'Traversée par les fleuves Ikopa et Betsiboka le long de la RN4, zone de plaines aurifères et de savanes de l’Ouest central.',
    descriptionMg:
      'Faritra lalovan’ny renirano Ikopa sy Betsiboka, mampitohy an’Antananarivo sy Mahajanga.',
  },
  {
    code: 'MG-MELAKY',
    slug: 'melaky',
    name: 'Melaky',
    capital: 'Maintirano',
    provinceCode: 'MAHAJANGA',
    provinceName: 'Province de Mahajanga',
    districts: [
      'Ambatomainty',
      'Antsalova',
      'Besalampy',
      'Maintirano',
      'Morafenobe',
    ],
    areaKm2: 38852,
    latitude: -18.0667,
    longitude: 44.0167,
    svgRegionId: 'region-melaky',
    orderIndex: 17,
    descriptionFr:
      'Région occidentale côtière réputée pour les cathédrales calcaires des Tsingy de Bemaraha (UNESCO) et les gorges du fleuve Manambolo.',
    descriptionMg:
      "Faritra andrefana misy ny Tsingy de Bemaraha (UNESCO) sy ny hantsan'ny renirano Manambolo.",
  },

  // Province de Toliara
  {
    code: 'MG-ATSIMO_ANDREFANA',
    slug: 'atsimo-andrefana',
    name: 'Atsimo-Andrefana',
    capital: 'Toliara',
    provinceCode: 'TOLIARA',
    provinceName: 'Province de Toliara',
    districts: [
      'Ampanihy Ouest',
      'Ankazoabo Sud',
      'Benenitra',
      'Beroroha',
      'Betioky Sud',
      'Morombe',
      'Sakaraha',
      'Toliara I',
      'Toliara II',
    ],
    areaKm2: 66236,
    latitude: -23.35,
    longitude: 43.6667,
    svgRegionId: 'region-atsimo-andrefana',
    orderIndex: 18,
    descriptionFr:
      'Plus vaste région de Madagascar : Grand Récif de Toliara, cultures Vezo, Mahafaly et Masikoro, parc de Tsimanampesotse et massif du Makay.',
    descriptionMg:
      "Faritra lehibe indrindra eto Madagasikara : haran-dranomasin'i Toliara, Vezo sy Mahafaly, Tsimanampesotse ary Makay.",
  },
  {
    code: 'MG-ANDROY',
    slug: 'androy',
    name: 'Androy',
    capital: 'Ambovombe',
    provinceCode: 'TOLIARA',
    provinceName: 'Province de Toliara',
    districts: ['Ambovombe-Androy', 'Bekily', 'Beloha', 'Tsiombe'],
    areaKm2: 19317,
    latitude: -25.1786,
    longitude: 46.0872,
    svgRegionId: 'region-androy',
    orderIndex: 19,
    descriptionFr:
      'Point le plus méridional de l’île (Cap Sainte-Marie / Tanjona Vohimena), berceau du fourré épineux à Didiereaceae et de la tradition orale Antandroy.',
    descriptionMg:
      "Tendrony atsimo indrindra amin'ny Nosy (Tanjona Vohimena), faritra misy ala feno tsilo sy ny kolontsaina Antandroy.",
  },
  {
    code: 'MG-ANOSY',
    slug: 'anosy',
    name: 'Anosy',
    capital: 'Taolagnaro (Fort-Dauphin)',
    provinceCode: 'TOLIARA',
    provinceName: 'Province de Toliara',
    districts: ['Amboasary-Atsimo', 'Betroka', 'Taolagnaro'],
    areaKm2: 25731,
    latitude: -25.0325,
    longitude: 46.9833,
    svgRegionId: 'region-anosy',
    orderIndex: 20,
    descriptionFr:
      'Carrefour climatique du Sud-Est autour de Fort-Dauphin (Taolagnaro), protégeant le gradient écologique unique du Parc national d’Andohahela.',
    descriptionMg:
      "Faritra atsimo-atsinanana manodidina an'i Taolagnaro, ahitana ny valan-javaboarin'Andohahela.",
  },
  {
    code: 'MG-MENABE',
    slug: 'menabe',
    name: 'Menabe',
    capital: 'Morondava',
    provinceCode: 'TOLIARA',
    provinceName: 'Province de Toliara',
    districts: [
      'Belo-sur-Tsiribihina',
      'Mahabo',
      'Manja',
      'Miandrivazo',
      'Morondava',
    ],
    areaKm2: 46121,
    latitude: -20.2844,
    longitude: 44.3177,
    svgRegionId: 'region-menabe',
    orderIndex: 21,
    descriptionFr:
      'Berceau historique du royaume sakalava du Menabe et du rite royal du Fitampoha ; Allée des Baobabs (*Adansonia grandidieri*) et forêt de Kirindy.',
    descriptionMg:
      "Fototry ny fanjakana Sakalava Menabe sy ny fomba fanao Fitampoha ; lalana malazan'ireo zaha (Baobab).",
  },

  // Province d'Antsiranana
  {
    code: 'MG-DIANA',
    slug: 'diana',
    name: 'Diana',
    capital: 'Antsiranana (Diego-Suarez)',
    provinceCode: 'ANTSIRANANA',
    provinceName: "Province d'Antsiranana",
    districts: [
      'Ambanja',
      'Ambilobe',
      'Antsiranana I',
      'Antsiranana II',
      'Nosy Be',
    ],
    areaKm2: 19266,
    latitude: -12.2797,
    longitude: 49.2917,
    svgRegionId: 'region-diana',
    orderIndex: 22,
    descriptionFr:
      'Pointe septentrionale englobant la baie d’Antsiranana, la Montagne d’Ambre, les Tsingy de l’Ankarana, Nosy Be (Lokobe) et le massif du Tsaratanana.',
    descriptionMg:
      "Faritra avaratra indrindra ahitana ny helodranon'Antsiranana, Ankarana, Montagne d'Ambre, Nosy Be ary Tsaratanana.",
  },
  {
    code: 'MG-SAVA',
    slug: 'sava',
    name: 'Sava',
    capital: 'Sambava',
    provinceCode: 'ANTSIRANANA',
    provinceName: "Province d'Antsiranana",
    districts: ['Andapa', 'Antalaha', 'Sambava', 'Vohémar'],
    areaKm2: 25518,
    latitude: -14.2667,
    longitude: 50.1667,
    svgRegionId: 'region-sava',
    orderIndex: 23,
    descriptionFr:
      'Acronyme de Sambava, Antalaha, Vohémar et Andapa ; capitale mondiale de la vanille Bourbon, parc du Marojejy et presqu’île de Masoala.',
    descriptionMg:
      "Fanafohezana ny Sambava, Antalaha, Vohémar, Andapa ; renivohitry ny lavanila ary valan-javaboarin'i Marojejy.",
  },
];
