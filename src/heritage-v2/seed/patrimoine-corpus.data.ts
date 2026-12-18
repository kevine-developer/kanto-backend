import {
  EpistemicStatus,
  HeritageDisplayLayout,
  HeritageEntryType,
  HeritagePole,
  HeritageRelationType,
  HeritageTranslationStatus,
} from '../../../generated/prisma/client.js';

export interface SeedCategoryInput {
  slug: string;
  pole: HeritagePole;
  titleFr: string;
  titleMg: string;
  subtitleFr: string;
  subtitleMg: string;
  descriptionFr: string;
  descriptionMg: string;
  icon: string;
  accentColor: string;
  defaultLayout: HeritageDisplayLayout;
  orderIndex: number;
}

export interface SeedTranslationBlock {
  status: HeritageTranslationStatus;
  title: string;
  subtitle?: string;
  summary: string;
  keyFacts: string[];
  epistemicNote?: string;
  sections: {
    type:
      | 'context'
      | 'facts'
      | 'oralTradition'
      | 'heritage'
      | 'quote'
      | 'keyFigure';
    title: string;
    body: string;
  }[];
}

export interface SeedEntryInput {
  slug: string;
  categorySlug: string;
  entryType: HeritageEntryType;
  epistemicStatus: EpistemicStatus;
  era?: string;
  startYear?: number;
  endYear?: number;
  displayPeriod?: string;
  regionName?: string;
  latitude?: number;
  longitude?: number;
  authorName?: string;
  conteSlug?: string;
  lessonSlugs?: string[];
  sourceCodes: { code: string; detail?: string }[];
  metadata?: Record<string, unknown>;
  isFeatured?: boolean;
  orderIndex: number;
  fr: SeedTranslationBlock;
  mg: SeedTranslationBlock;
}

export interface SeedRelationInput {
  fromSlug: string;
  toSlug: string;
  relationType: HeritageRelationType;
  labelFr: string;
  labelMg: string;
}

export const HERITAGE_V2_CATEGORIES: SeedCategoryInput[] = [
  // Pôle A
  {
    slug: 'royaumes-et-lignees',
    pole: HeritagePole.HISTORY_KINGDOMS,
    titleFr: 'Royaumes anciens & Lignées',
    titleMg: 'Fanjakana fahiny sy Tarana-mpanjaka',
    subtitleFr: 'Sakalava, Betsimisaraka, Imerina, Betsileo',
    subtitleMg: 'Sakalava, Betsimisaraka, Imerina, Betsileo',
    descriptionFr:
      'Origines et essor des grands ensembles politiques précoloniaux à travers toute l’île.',
    descriptionMg:
      "Ny niandohana sy ny fandrosoan'ireo fanjakana malagasy talohan'ny vanimpotoanan'ny fanjanahantany.",
    icon: 'Crown',
    accentColor: '#9C4221',
    defaultLayout: HeritageDisplayLayout.TIMELINE,
    orderIndex: 1,
  },
  {
    slug: 'souverains-et-rova',
    pole: HeritagePole.HISTORY_KINGDOMS,
    titleFr: 'Souverains & Palais royaux',
    titleMg: 'Mpanjaka sy Rova masina',
    subtitleFr: 'Rois, reines, Rova et diplomatie royale',
    subtitleMg: 'Mpanjaka nifandimby, Rova ary fifandraisana iraisam-pirenena',
    descriptionFr:
      'Règnes majeurs, palais sacrés (Ambohimanga, Manjakamiadana) et alliances historiques.',
    descriptionMg:
      'Ireo mpanjaka sy lapa manan-tantara toy ny Rova Ambohimanga sy Manjakamiadana.',
    icon: 'Landmark',
    accentColor: '#8B3A1E',
    defaultLayout: HeritageDisplayLayout.TIMELINE,
    orderIndex: 2,
  },
  {
    slug: 'presidents-republiques',
    pole: HeritagePole.HISTORY_KINGDOMS,
    titleFr: 'Présidents & Républiques',
    titleMg: 'Filoham-pirenena sy Repoblika',
    subtitleFr: 'De la Ire République à nos jours',
    subtitleMg: 'Hatramin’ny Repoblika I ka hatramin’izao',
    descriptionFr:
      'Chefs d’État, transitions et républiques successives depuis 1959.',
    descriptionMg:
      "Ireo filoham-pirenena sy tetezamita nifandimby hatramin'ny fahaleovantena.",
    icon: 'Flag',
    accentColor: '#2A6B3D',
    defaultLayout: HeritageDisplayLayout.TIMELINE,
    orderIndex: 3,
  },
  {
    slug: 'grandes-dates-historiques',
    pole: HeritagePole.HISTORY_KINGDOMS,
    titleFr: 'Grandes Dates Historiques',
    titleMg: 'Daty Manan-tantara',
    subtitleFr: 'Repères chronologiques majeurs de Madagascar',
    subtitleMg: 'Zava-nisy lehibe nanamarika ny tantara',
    descriptionFr:
      'Événements fondateurs, soulèvements civiques, indépendance et dates nationales.',
    descriptionMg:
      'Ireo vanim-potoana sy daty nanamarika ny fiandrianana sy ny tantaram-pirenena.',
    icon: 'Clock',
    accentColor: '#B71C1C',
    defaultLayout: HeritageDisplayLayout.TIMELINE,
    orderIndex: 4,
  },

  // Pôle B
  {
    slug: 'heros-et-figures-civiques',
    pole: HeritagePole.GREAT_FIGURES,
    titleFr: 'Figures civiques & Pionnières',
    titleMg: 'Olo-malaza sy Vehivavy mpisava lalana',
    subtitleFr: 'Indépendance, droits humains et engagement public',
    subtitleMg: 'Fahalalahana, zon’olombelona ary fanompoana ny tanindrazana',
    descriptionFr:
      'Personnalités ayant marqué l’émancipation civique, politique et sociale de Madagascar.',
    descriptionMg:
      "Ireo Malagasy nitolona ho an'ny fahafahana, ny fitovian-jo ary ny fampandrosoana.",
    icon: 'Award',
    accentColor: '#C58B38',
    defaultLayout: HeritageDisplayLayout.PORTRAIT,
    orderIndex: 1,
  },
  {
    slug: 'ecrivains-et-poetes',
    pole: HeritagePole.GREAT_FIGURES,
    titleFr: 'Écrivains, Poètes & Penseurs',
    titleMg: 'Mpanoratra sy Poeta malaza',
    subtitleFr: 'Littérature malgache, tononkalo et humanisme',
    subtitleMg: 'Haisoratra malagasy, tononkalo ary fahendrena',
    descriptionFr:
      'Portraits des grands poètes, dramaturges et penseurs littéraires reliés au répertoire des citations.',
    descriptionMg:
      'Ireo poeta sy mpanoratra lehibe nampiroborobo ny teny malagasy sy ny haisoratra.',
    icon: 'Feather',
    accentColor: '#A16207',
    defaultLayout: HeritageDisplayLayout.PORTRAIT,
    orderIndex: 2,
  },
  {
    slug: 'scientifiques-et-pionniers',
    pole: HeritagePole.GREAT_FIGURES,
    titleFr: 'Scientifiques & Chercheurs',
    titleMg: 'Mpahay siansa sy Mpanavao',
    subtitleFr: 'Médecine, recherche et pharmacopée malgache',
    subtitleMg: 'Fitsaboana, fikarohana ary zava-maniry fanafody',
    descriptionFr:
      'Savants malgaches reconnus à l’échelle internationale pour leurs travaux scientifiques.',
    descriptionMg:
      "Ireo manam-pahaizana sy mpikaroka malagasy nitondra avo ny anaran'i Madagasikara.",
    icon: 'Microscope',
    accentColor: '#0F766E',
    defaultLayout: HeritageDisplayLayout.PORTRAIT,
    orderIndex: 3,
  },

  // Pôle C
  {
    slug: 'provinces-et-regions',
    pole: HeritagePole.GEOGRAPHY_HERITAGE,
    titleFr: '6 Provinces & 23 Régions',
    titleMg: 'Faritany 6 sy Faritra 23',
    subtitleFr: 'Territoires, chefs-lieux et districts',
    subtitleMg: 'Renivohitra, distrika ary fomba amam-panao',
    descriptionFr:
      'Cartographie des six provinces historiques et des vingt-trois régions officielles de Madagascar.',
    descriptionMg:
      "Sarin-tany sy famaritana ireo faritany 6 sy faritra 23 mandrafitra an'i Madagasikara.",
    icon: 'Map',
    accentColor: '#4A6741',
    defaultLayout: HeritageDisplayLayout.MAP,
    orderIndex: 1,
  },
  {
    slug: 'reliefs-fleuves-et-lacs',
    pole: HeritagePole.GEOGRAPHY_HERITAGE,
    titleFr: 'Reliefs, Fleuves & Lacs',
    titleMg: 'Tendrombohitra, Renirano sy Farihy',
    subtitleFr: 'Massifs, bassins fluviaux et littoral',
    subtitleMg: 'Tangoron-tendrombohitra, renirano lehibe ary morontsiraka',
    descriptionFr:
      'Sommets majeurs (Maromokotro, Pic Boby), fleuves (Mangoky, Betsiboka) et grands lacs.',
    descriptionMg:
      "Ireo tendrombohitra avo, renirano lava ary farihy lehibe eto amin'ny Nosy.",
    icon: 'Mountain',
    accentColor: '#2E7D32',
    defaultLayout: HeritageDisplayLayout.MAP,
    orderIndex: 2,
  },
  {
    slug: 'parcs-nationaux-et-especes',
    pole: HeritagePole.GEOGRAPHY_HERITAGE,
    titleFr: 'Parcs & Espèces endémiques',
    titleMg: 'Valan-javaboary sy Zavaboary manokana',
    subtitleFr: 'Aires protégées, faune, flore et pharmacopée',
    subtitleMg: 'Faritra arovana, biby sy zava-maniry tsy manam-paharoa',
    descriptionFr:
      'Biens naturels classés UNESCO, parcs nationaux MNP, lémuriens, baobabs et espèces endémiques.',
    descriptionMg:
      'Ireo valan-javaboary voasokajy UNESCO sy ireo biby na zava-maniry tsy hita afa-tsy eto Madagasikara.',
    icon: 'Leaf',
    accentColor: '#1B5E20',
    defaultLayout: HeritageDisplayLayout.MAP,
    orderIndex: 3,
  },

  // Pôle D
  {
    slug: 'symboles-et-constitutions',
    pole: HeritagePole.SYMBOLS_IDENTITY,
    titleFr: 'Symboles, Constitutions & État',
    titleMg: 'Marika, Lalàmpanorenana sy Fanjakana',
    subtitleFr: 'Drapeau, hymne, armoiries et textes fondamentaux',
    subtitleMg: 'Saina, hiram-pirenena, mari-piandrianana ary andrim-panjakana',
    descriptionFr:
      'Symboles officiels de la République, origine du nom Madagascar et repères constitutionnels.',
    descriptionMg:
      "Mariky ny fiandrianam-pirenena, niandohan'ny anarana Madagasikara ary ireo Lalàmpanorenana.",
    icon: 'ShieldCheck',
    accentColor: '#2C4075',
    defaultLayout: HeritageDisplayLayout.MUSEUM,
    orderIndex: 1,
  },
  {
    slug: 'musee-des-billets',
    pole: HeritagePole.SYMBOLS_IDENTITY,
    titleFr: 'Musée des Billets & Monnaies',
    titleMg: 'Tahiry momba ny Vola Malagasy',
    subtitleFr: 'Du Franc Malgache à l’Ariary',
    subtitleMg: 'Hatramin’ny Franc Malagasy ka hatramin’ny Ariary',
    descriptionFr:
      'Collection numismatique chronologique des billets émis à Madagascar, avers, revers et iconographie.',
    descriptionMg:
      'Tahiry araka ny vanim-potoana momba ny vola taratasy nivoaka teto Madagasikara.',
    icon: 'Coins',
    accentColor: '#1E3A8A',
    defaultLayout: HeritageDisplayLayout.MUSEUM,
    orderIndex: 2,
  },

  // Pôle E
  {
    slug: 'cosmogonie-et-mythes-fondateurs',
    pole: HeritagePole.MYTHS_LEGENDARY,
    titleFr: 'Cosmogonie, Légendes & Contes',
    titleMg: 'Angano fototra, Lovantsofina sy Finoana',
    subtitleFr: 'Zanahary, Vazimba, héros légendaires',
    subtitleMg: 'Zanahary, Vazimba ary olo-malaza amin’ny angano',
    descriptionFr:
      'Récits fondateurs, géants légendaires et figures de la tradition orale, clairement distingués de l’histoire archivée.',
    descriptionMg:
      "Tantara nentin-drazana am-bava, angano momba ny nahariana ary olo-malaza amin'ny lovantsofina.",
    icon: 'BookOpen',
    accentColor: '#7A4E2D',
    defaultLayout: HeritageDisplayLayout.NARRATIVE,
    orderIndex: 1,
  },
];

export const HERITAGE_V2_ENTRIES: SeedEntryInput[] = [
  // ===================== PÔLE A — HISTOIRE & ROYAUMES =====================
  {
    slug: 'royaume-sakalava-menabe-boina',
    categorySlug: 'royaumes-et-lignees',
    entryType: HeritageEntryType.KINGDOM,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XVIe – XIXe siècle',
    startYear: 1550,
    endYear: 1820,
    displayPeriod: 'v. 1550 – XIXe s.',
    regionName: 'Menabe',
    latitude: -20.28,
    longitude: 44.32,
    lessonSlugs: ['les-grands-royaumes-cotiers-sakalava-et-betsimisaraka'],
    sourceCodes: [
      { code: 'SRC-HIST-03', detail: 'Chapitres sur les royaumes de l’Ouest' },
      { code: 'SRC-HIST-04', detail: 'Dynastie Maroseranana' },
    ],
    metadata: {
      regionSpan: 'Menabe & Boina (Côte Ouest)',
      dynasty: 'Maroseranana',
    },
    isFeatured: true,
    orderIndex: 1,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Les royaumes Sakalava du Menabe et du Boina',
      subtitle: 'Essor de la dynastie Maroseranana sur la façade occidentale',
      summary:
        'Fondés à partir du XVIe siècle sous l’impulsion de la lignée des Maroseranana, les royaumes Sakalava du Menabe (sud-ouest) et du Boina (nord-ouest) structurèrent la majeure partie de l’Ouest malgache avant l’expansion merina.',
      keyFacts: [
        'Andriandahifotsy unifia et étendit le Menabe au XVIIe siècle le long du littoral occidental.',
        'Son fils Andriamandisoarivo fonda ensuite le royaume du Boina vers le nord-ouest.',
        'La mémoire royale demeure célébrée lors du rite sacré du Fitampoha (bain des reliques).',
      ],
      epistemicNote:
        'Les dates exactes antérieures au XVIIe siècle reposent sur le croisement des généalogies orales et des archives maritimes.',
      sections: [
        {
          type: 'context',
          title: 'Rayonnement politique occidental',
          body: 'À la croisée des échanges maritimes de l’océan Indien et de la côte est-africaine, les royaumes sakalava contrôlaient ports, cheptels et routes fluviales du Mangoky jusqu’à la baie de Bombetoka.',
        },
        {
          type: 'heritage',
          title: 'Transmission et rituels royaux',
          body: 'La figure de l’ampanjaka (souverain) et les reliques dynastiques (dady) restent centrales dans la vie culturelle du Menabe et du Boina, incarnant la continuité entre ancêtres et vivants.',
        },
      ],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Fanjakana Sakalava Menabe sy Boina',
      subtitle: "Fanjakan'ny tarana-mpanjaka Maroseranana tany andrefana",
      summary:
        "Niorina nanomboka tamin'ny taonjato faha-16 teo ambany fitarihan'ny tarana-mpanjaka Maroseranana ny fanjakana Sakalava tany Menabe sy Boina, izay nanjaka tamin'ny morontsiraka andrefana manontolo.",
      keyFacts: [
        'I Andriandahifotsy no nanitatra ny fanjakana Menabe tamin’ny taonjato faha-17.',
        'I Andriamandisoarivo zanany no nanorina ny fanjakana Sakalava Boina tany avaratra-andrefana.',
        'Mbola velona mandraka ankehitriny ny fomba fanao Fitampoha ho fahatsiarovana ireo mpanjaka razambe.',
      ],
      epistemicNote:
        'Mifototra amin’ny lovantsofina voarakitra sy ny tahirin-tsoratra tany amorontsiraka ireo daty alohan’ny taonjato faha-17.',
      sections: [
        {
          type: 'context',
          title: 'Toerana stratejika ara-barotra',
          body: 'Nifehy ny seranan-tsambo andrefana sy ny varotra an-dranomasina tamin’ny Ranomasimbe Indianina ny fanjakana Sakalava, ary nampiroborobo ny fiompiana omby sy ny rafi-piarahamonina matanjaka.',
        },
      ],
    },
  },
  {
    slug: 'confederation-betsimisaraka',
    categorySlug: 'royaumes-et-lignees',
    entryType: HeritageEntryType.KINGDOM,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XVIIIe siècle',
    startYear: 1712,
    endYear: 1817,
    displayPeriod: 'v. 1712 – 1817',
    regionName: 'Analanjirofo',
    latitude: -17.37,
    longitude: 49.42,
    lessonSlugs: ['les-grands-royaumes-cotiers-sakalava-et-betsimisaraka'],
    sourceCodes: [{ code: 'SRC-HIST-03' }],
    metadata: { founder: 'Ratsimilaho (Ramaromanompo)' },
    isFeatured: false,
    orderIndex: 2,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'La Confédération Betsimisaraka de Ratsimilaho',
      subtitle: '« Ceux qui sont nombreux et ne se séparent pas »',
      summary:
        'Au début du XVIIIe siècle, Ratsimilaho unifia les chefferies de la côte orientale autour de Fenoarivo afin de résister aux incursions et sécuriser le littoral oriental : ainsi naquit l’appellation Betsimisaraka.',
      keyFacts: [
        'Ratsimilaho reçut le nom de règne Ramaromanompo (« celui qui est servi par beaucoup »).',
        'Fenoarivo Atsinanana et Foulepointe (Mahavelona) furent des pôles diplomatiques majeurs.',
      ],
      sections: [
        {
          type: 'facts',
          title: 'Une fédération littorale originale',
          body: 'Contrairement à une conquête centralisée rigide, la confédération betsismisaraka reposait sur des pactes d’alliance unissant clans du Nord et du Sud de la côte Est sous l’autorité arbitrale de Ratsimilaho.',
        },
      ],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: "Ny Fikambanan'ny Fanjakana Betsimisaraka",
      subtitle: '« Ireo maro tsy misaraka » notarihin-dRatsimilaho',
      summary:
        "Teo am-piandohan'ny taonjato faha-18, nanambatra ireo fanjakana madinika teny amin'ny morontsiraka atsinanana i Ratsimilaho (Ramaromanompo), ka nahatonga ny anarana hoe Betsimisaraka.",
      keyFacts: [
        'Fenoarivo Atsinanana sy Mahavelona no foiben’ny fahefana sy fifanakalozana.',
        'Nifamatotra tamin’ny dina sy fihavanana ny firaisankinan’ireo foko teny amin’ny morontsiraka atsinanana.',
      ],
      sections: [
        {
          type: 'facts',
          title: 'Firaisankina niaro ny morontsiraka',
          body: 'Nahavita nandrindra ny fifampiraharahana ara-barotra sy niaro ny mponina tamin’ny fanafihana avy any ivelany i Ratsimilaho.',
        },
      ],
    },
  },
  {
    slug: 'andrianampoinimerina',
    categorySlug: 'souverains-et-rova',
    entryType: HeritageEntryType.SOVEREIGN,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Royaume d’Imerina',
    startYear: 1787,
    endYear: 1810,
    displayPeriod: '1787 – 1810',
    regionName: 'Analamanga',
    latitude: -18.7586,
    longitude: 47.5619,
    authorName: 'Andrianampoinimerina',
    lessonSlugs: ['histoire-et-souverains-andrianampoinimerina-radama'],
    sourceCodes: [
      {
        code: 'SRC-HIST-01',
        detail: 'Livre IV – Règne d’Andrianampoinimerina',
      },
      { code: 'SRC-HIST-02' },
    ],
    metadata: { royalCapital: 'Ambohimanga puis Antananarivo' },
    isFeatured: true,
    orderIndex: 3,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Andrianampoinimerina',
      subtitle: 'L’unificateur des Hautes Terres et bâtisseur de l’État merina',
      summary:
        'Monté sur le trône d’Ambohimanga vers 1787, Ramboasalama prit le nom d’Andrianampoinimerina (« le Prince au cœur de l’Imerina »). Il mit fin aux guerres féodales, structura les fokonolona, aménagea les plaines rizicoles et fit d’Antananarivo sa capitale.',
      keyFacts: [
        'Organisa les douze collines sacrées de l’Imerina.',
        'Instaura le droit foncier, la lutte contre la famine et les assemblées de fokonolona.',
        'Prononça la célèbre maxime : « Ny ranomasina no valam-parihiko » (La mer est la limite de ma rizière).',
      ],
      sections: [
        {
          type: 'facts',
          title: 'Administration, agriculture et justice',
          body: 'Sous son règne furent endiguées les crues de l’Ikopa pour transformer le Betsimitatatra en vaste grenier rizicole, accompagné d’un code oral transmis par ses kabary publics.',
        },
        {
          type: 'quote',
          title: 'Parole mémorable',
          body: '« Ny ranomasina no valam-parihiko » — La mer est la digue qui borde ma rizière.',
        },
      ],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Andrianampoinimerina',
      subtitle:
        'Mpanjaka nanambatra an’Imerina ary nanorina fanjakana matanjaka',
      summary:
        "Niakatra teo amin'ny seza fiandrianana tao Ambohimanga tamin'ny 1787 i Ramboasalama ka nantsoina hoe Andrianampoinimerina. Nampitsahatra ny ady an-trano izy, nandrindra ny fokonolona ary nanitatra ny tanimbary Betsimitatatra.",
      keyFacts: [
        'Nampiray ny vohitra roa ambin’ny folo tao Imerina.',
        'Nametraka fitsipika momba ny tany, ny rariny sy hitsiny ary ny tsena.',
        'Nanambara ny ohabolana malaza hoe : « Ny ranomasina no valam-parihiko ».',
      ],
      sections: [
        {
          type: 'quote',
          title: 'Teny manan-tantara',
          body: '« Ny ranomasina no valam-parihiko » — Ny farihin’ny fanjakana dia hatrany amin’ny morontsiraka manodidina ny nosy.',
        },
      ],
    },
  },
  {
    slug: 'radama-i',
    categorySlug: 'souverains-et-rova',
    entryType: HeritageEntryType.SOVEREIGN,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Royaume de Madagascar',
    startYear: 1810,
    endYear: 1828,
    displayPeriod: '1810 – 1828',
    regionName: 'Analamanga',
    lessonSlugs: ['histoire-et-souverains-andrianampoinimerina-radama'],
    sourceCodes: [{ code: 'SRC-HIST-01' }, { code: 'SRC-HIST-03' }],
    isFeatured: false,
    orderIndex: 4,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Radama Ier',
      subtitle:
        'Reconnaissance internationale, écoles et alphabet latin malgache (1823)',
      summary:
        'Successeur d’Andrianampoinimerina, Radama Ier ouvrit Madagascar aux relations diplomatiques internationales (traité de 1817 avec la Grande-Bretagne portant sur l’abolition de la traite maritime), fonda des écoles et adopta officiellement en 1823 l’alphabet latin pour écrire le malgache.',
      keyFacts: [
        'Codification orthographique de la langue malgache (1823) : les voyelles à l’européenne, les consonnes à l’anglaise.',
        'Création d’une armée structurée et d’ateliers techniques royaux.',
      ],
      sections: [
        {
          type: 'facts',
          title: 'Ouverture diplomatique et scolarisation',
          body: 'Les premières écoles publiques royales permirent l’essor de l’imprimerie à Antananarivo dès la fin des années 1820, faisant passer la langue malgache d’une tradition majoritairement orale (ou Sorabe) à une large diffusion imprimée.',
        },
      ],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Radama I',
      subtitle:
        'Fanavaozana ara-panabeazana sy fanoratana ny teny malagasy (1823)',
      summary:
        "Nandimby an'Andrianampoinimerina tamin'ny 1810 i Radama I. Nampiditra ny fampianarana an-tsekoly sy ny fifandraisana ara-diplaomatika izy, ary namoaka ny fitsipika ofisialy hanoratana ny teny malagasy amin'ny abidy latina tamin'ny 1823.",
      keyFacts: [
        'Fampiharana ofisialy ny abidy latina ho an’ny teny malagasy (1823).',
        'Fifanekena tamin’ny 1817 hanafoanana ny varotra andevo an-dranomasina.',
      ],
      sections: [
        {
          type: 'facts',
          title: 'Fanabeazana sy fanontana printy',
          body: 'Noho ny fananganana sekoly sy milina fanontam-pirinty teto Antananarivo no nanombohan’ny famokarana boky tamin’ny teny malagasy.',
        },
      ],
    },
  },
  {
    slug: 'ranavalona-i',
    categorySlug: 'souverains-et-rova',
    entryType: HeritageEntryType.SOVEREIGN,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Royaume de Madagascar',
    startYear: 1828,
    endYear: 1861,
    displayPeriod: '1828 – 1861',
    regionName: 'Analamanga',
    lessonSlugs: ['les-reines-illustres-ranavalona'],
    sourceCodes: [{ code: 'SRC-HIST-03' }, { code: 'SRC-HIST-05' }],
    isFeatured: true,
    orderIndex: 5,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ranavalona Ire (Mpanjaka Rabodonandrianampoinimerina)',
      subtitle: 'Souveraineté intransigeante et essor industriel de Mantasoa',
      summary:
        'Reine de Madagascar de 1828 à 1861, Ranavalona Ire fit de la défense de l’indépendance nationale et des coutumes ancestrales la priorité absolue de son règne, tout en soutenant les industries métallurgiques et artisanales de Mantasoa et l’édification du grand palais Manjakamiadana.',
      keyFacts: [
        'Répandit le principe d’autonomie industrielle à Mantasoa (hauts-fourneaux, verrerie, savonnerie).',
        'Fit construire Manjakamiadana par Jean Laborde (charpente monumentale en bois précieux, 1839).',
        'Repoussa en 1845 l’attaque franco-britannique devant Tamatave (Toamasina).',
      ],
      sections: [
        {
          type: 'heritage',
          title: 'Une figure majeure et débattue de l’historiographie',
          body: 'Longtemps décrite de façon unilatérale par la littérature coloniale, son règne est aujourd’hui analysé avec nuance par les historiens malgaches qui soulignent sa ferme volonté de préserver la souveraineté face aux pressions impériales.',
        },
      ],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ranavalona I',
      subtitle: 'Fiarovana ny fiandrianam-pirenena sy ny orinasa tao Mantasoa',
      summary:
        'Nanjaka nandritra ny 33 taona (1828–1861) i Ranavalona I. Niaro mafy ny fahaleovantena sy ny fomban-drazana izy, ary nanangana ny Rova Manjakamiadana sy ny foibe indostrialy tao Mantasoa.',
      keyFacts: [
        'Nanangana ny lapa lehibe Manjakamiadana (1839).',
        'Nahomby niaro an’i Toamasina tamin’ny fanafihana vahiny tamin’ny 1845.',
      ],
      sections: [
        {
          type: 'heritage',
          title: 'Fijery ara-tantara ankehitriny',
          body: 'Ankehitriny dia asongadin’ny mpahay tantara ny ezaka nataony hampandroso ny asa tanana sy hiaro ny tanindrazana tsy ho fehezin’ny vahiny.',
        },
      ],
    },
  },
  {
    slug: 'ranavalona-iii',
    categorySlug: 'souverains-et-rova',
    entryType: HeritageEntryType.SOVEREIGN,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Fin du Royaume & Annexion',
    startYear: 1883,
    endYear: 1897,
    displayPeriod: '1883 – 1897',
    regionName: 'Analamanga',
    lessonSlugs: ['les-reines-illustres-ranavalona'],
    sourceCodes: [{ code: 'SRC-HIST-03' }],
    isFeatured: false,
    orderIndex: 6,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ranavalona III',
      subtitle: 'Dernière souveraine de Madagascar (1883–1897)',
      summary:
        'Montée sur le trône en 1883 à l’âge de 21 ans pendant la première guerre franco-malgache, Ranavalona III gouverna aux côtés du Premier ministre Rainilaiarivony jusqu’à l’abolition de la monarchie en 1897 et son exil à La Réunion puis à Alger, où elle s’éteignit en 1917.',
      keyFacts: [
        'Dernière monarque du Royaume de Madagascar avant la loi d’annexion française de 1896.',
        'Ses restes furent rapatriés à Antananarivo en octobre 1938 et inhumés au Rova.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ranavalona III',
      subtitle: 'Mpanjakavavy farany teto Madagasikara (1883–1897)',
      summary:
        "Niakatra teo amin'ny fiandrianana tamin'ny 1883 i Ranavalona III. Taorian'ny fanafoanana ny fitondram-panjaka tamin'ny 1897 dia natao sesitany tany La Réunion sy Alger izy, ary nodimandry tany tamin'ny 1917.",
      keyFacts: [
        'Nampodiana teto Antananarivo ny taolam-balony tamin’ny taona 1938.',
      ],
      sections: [],
    },
  },
  {
    slug: 'colline-royale-ambohimanga',
    categorySlug: 'souverains-et-rova',
    entryType: HeritageEntryType.HISTORICAL_PLACE,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Patrimoine mondial UNESCO',
    startYear: 1700,
    endYear: 2026,
    displayPeriod: 'XVIIIe s. – présent',
    regionName: 'Analamanga',
    latitude: -18.7586,
    longitude: 47.5619,
    lessonSlugs: ['les-collines-sacrees-et-ambohimanga'],
    sourceCodes: [
      {
        code: 'SRC-HIST-02',
        detail: 'Inscription UNESCO 2001, Critères (iii)(iv)(vi)',
      },
    ],
    isFeatured: true,
    orderIndex: 7,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Colline royale d’Ambohimanga',
      subtitle:
        'Premier bien malgache inscrit au Patrimoine mondial culturel (UNESCO, 2001)',
      summary:
        'Située à une vingtaine de kilomètres au nord-est d’Antananarivo, la colline boisée d’Ambohimanga réunit l’ancien Rova fortifié de murs de chaux et de pierre sèche, le palais en bois Mahandrihono d’Andrianampoinimerina, des portes monumentales à disque de pierre (vavahady) et des bassins sacrés.',
      keyFacts: [
        'Inscrite sur la Liste du patrimoine mondial de l’UNESCO en 2001.',
        'Symbole vivant d’identité culturelle, de souveraineté et de fihavanana.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Vohitra masina Ambohimanga',
      subtitle: 'Vakoka maneran-tany voasoratra ao amin’ny UNESCO (2001)',
      summary:
        "Eo amin'ny 21 km avaratra-atsinanan'Antananarivo no misy ny Rova Ambohimanga, fonenan'Andrianampoinimerina sy ny lapan-kazo Mahandrihono ary ireo vavahady vato boribory.",
      keyFacts: [
        'Voasoratra ho Vakoka iraisam-pirenena ao amin’ny UNESCO hatramin’ny 2001.',
      ],
      sections: [],
    },
  },
  {
    slug: 'rova-manjakamiadana',
    categorySlug: 'souverains-et-rova',
    entryType: HeritageEntryType.HISTORICAL_PLACE,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XIXe – XXIe siècle',
    startYear: 1839,
    endYear: 2023,
    displayPeriod: '1839 – Restauration 2023',
    regionName: 'Analamanga',
    latitude: -18.9236,
    longitude: 47.5321,
    lessonSlugs: ['les-collines-sacrees-et-ambohimanga'],
    sourceCodes: [{ code: 'SRC-HIST-05' }],
    isFeatured: false,
    orderIndex: 8,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Rova d’Antananarivo (Palais de Manjakamiadana)',
      subtitle:
        'Siège historique de la couronne malgache au sommet d’Analamanga',
      summary:
        'Surplombant Antananarivo depuis la colline d’Analamanga, le palais de Manjakamiadana fut élevé en bois sous Ranavalona Ire (1839) puis gainé de pierre de taille par James Cameron sous Ranavalona II. Gravement touché par l’incendie du 6 novembre 1995, le complexe royal a rouvert au public après restauration.',
      keyFacts: [
        'Réunit Manjakamiadana, Besakana, Tranovola, Mahitsielafanjaka, Manampisoa et les tombeaux royaux.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ny Rova Antananarivo (Manjakamiadana)',
      subtitle: "Lapan'ny mpanjaka teo ambonin'Analamanga",
      summary:
        "Naorina tamin'ny hazo tamin'ny 1839 teo ambany fitondran-dRanavalona I ary nofonosina vato voasikotra tamin'ny andron-dRanavalona II. Taorian'ny firehetana tamin'ny 1995 dia naverina amin'ny endriny sy nosokafana ho an'ny besinimaro indray.",
      keyFacts: [
        'Ahitana an’i Manjakamiadana, Besakana, Mahitsielafanjaka ary ireo fasan’ny mpanjaka.',
      ],
      sections: [],
    },
  },

  // ===================== PÔLE B — GRANDES FIGURES =====================
  {
    slug: 'jean-joseph-rabearivelo',
    categorySlug: 'ecrivains-et-poetes',
    entryType: HeritageEntryType.PERSONALITY,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XXe siècle — Littérature',
    startYear: 1901,
    endYear: 1937,
    displayPeriod: '1901 – 1937',
    regionName: 'Analamanga',
    authorName: 'Jean-Joseph Rabearivelo',
    sourceCodes: [{ code: 'SRC-FIG-01', detail: 'Œuvres complètes CNRS/BNF' }],
    isFeatured: true,
    orderIndex: 1,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Jean-Joseph Rabearivelo',
      subtitle:
        'Fondateur de la poésie moderne bilingue malgache et francophone',
      summary:
        'Né à Antananarivo en 1901, Jean-Joseph Rabearivelo a révolutionné la poésie de l’océan Indien en mariant l’imagerie des hainteny ancestraux à une écriture moderne bilingue dans *Presque-Songes* et *Traduit de la nuit*.',
      keyFacts: [
        'Pionnier reconnu de la modernité poétique africaine et malgache.',
        'A traduit et adapté sa propre poésie entre le malgache et le français.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Jean-Joseph Rabearivelo',
      subtitle: 'Rain’ny tononkalo maoderina malagasy sy frantsay',
      summary:
        "Teraka tao Antananarivo tamin'ny 1901, nahay nampifandray ny hainteny nentindrazana sy ny tononkalo maoderina i Rabearivelo tao amin'ny « Presque-Songes » sy « Traduit de la nuit ».",
      keyFacts: [
        'Nandika ny tonokalony tamin’ny teny roa (malagasy sy frantsay).',
      ],
      sections: [],
    },
  },
  {
    slug: 'albert-rakoto-ratsimamanga',
    categorySlug: 'scientifiques-et-pionniers',
    entryType: HeritageEntryType.PERSONALITY,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XXe siècle — Sciences',
    startYear: 1907,
    endYear: 2001,
    displayPeriod: '1907 – 2001',
    regionName: 'Analamanga',
    authorName: 'Albert Rakoto Ratsimamanga',
    lessonSlugs: ['l-imra-et-le-pr-ratsimamanga-science-et-tradition'],
    sourceCodes: [{ code: 'SRC-FIG-02' }, { code: 'SRC-28' }],
    isFeatured: true,
    orderIndex: 2,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Pr. Albert Rakoto Ratsimamanga',
      subtitle: 'Savants, pharmacologue et cofondateur de l’IMRA (1957)',
      summary:
        'Médecin et chercheur de renommée internationale, le Pr. Albert Rakoto Ratsimamanga a consacré sa vie à la valorisation scientifique de la pharmacopée traditionnelle malgache, cofondant en 1957 l’Institut Malgache de Recherches Appliquées (IMRA) avec son épouse Suzanne Urverg-Ratsimamanga.',
      keyFacts: [
        'Travaux majeurs sur le *Centella asiatica* (*Talapetraka*, à l’origine de médicaments cicatrisants).',
        'A défendu l’alliance rigoureuse entre savoirs ancestraux et recherche clinique moderne.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Pr. Albert Rakoto Ratsimamanga',
      subtitle: 'Mpahay siansa sy mpanorina ny IMRA (1957)',
      summary:
        "Dokotera sy mpikaroka malaza maneran-tany i Pr. Rakoto Ratsimamanga. Nanorina ny IMRA tamin'ny 1957 izy mba handinihana ara-tsiansa ny zava-maniry fanafody malagasy toy ny Talapetraka (Centella asiatica).",
      keyFacts: [
        'Nampandroso ny fikarohana ara-panafody nentin-drazana ho lasa fanafody ekena maneran-tany.',
      ],
      sections: [],
    },
  },
  {
    slug: 'gisele-rabesahala',
    categorySlug: 'heros-et-figures-civiques',
    entryType: HeritageEntryType.PERSONALITY,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XXe siècle — Engagement civique',
    startYear: 1929,
    endYear: 2011,
    displayPeriod: '1929 – 2011',
    regionName: 'Analamanga',
    authorName: 'Gisèle Rabesahala',
    sourceCodes: [{ code: 'SRC-FIG-03' }],
    isFeatured: true,
    orderIndex: 3,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Gisèle Rabesahala',
      subtitle:
        'Pionnière des droits humains et première femme ministre de Madagascar',
      summary:
        'Militante anticoloniale dès l’après-1947, fondatrice du comité d’entraide Fifanampiana Malagasy pour soutenir les prisonniers politiques et leurs familles, Gisèle Rabesahala fut en 1956 la première Malgache élue conseillère municipale puis en 1977 la première femme ministre de la République.',
      keyFacts: [
        'Honorée par l’UNESCO dans la collection « Femmes dans l’histoire de l’Afrique ».',
        'Ministre de la Culture et de l’Art révolutionnaire de 1977 à 1991.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Gisèle Rabesahala',
      subtitle: 'Vehivavy voalohany minisitra sy mpanohana ny zon’olombelona',
      summary:
        "Nanorina ny Fifanampiana Malagasy hanampiana ny gadra politika taorian'ny 1947 izy, voafidy ho mpanolotsaina monisipaly tamin'ny 1956 ary lasa vehivavy malagasy voalohany voatendry ho minisitra tamin'ny 1977.",
      keyFacts: [
        'Nosafidian’ny UNESCO ho isan’ireo vehivavy nanamarika ny tantaran’i Afrika.',
      ],
      sections: [],
    },
  },
  {
    slug: 'rado-georges-andriamanantena',
    categorySlug: 'ecrivains-et-poetes',
    entryType: HeritageEntryType.PERSONALITY,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XXe – XXIe siècle — Poésie',
    startYear: 1923,
    endYear: 2008,
    displayPeriod: '1923 – 2008',
    authorName: 'Rado (Georges Andriamanantena)',
    sourceCodes: [{ code: 'SRC-FIG-04' }],
    isFeatured: false,
    orderIndex: 4,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Rado (Georges Andriamanantena)',
      subtitle: 'Poète majeur du verbe malgache (*Dinitra*)',
      summary:
        'Journaliste et poète emblématique, Georges Andriamanantena dit Rado a magnifié l’amour de la patrie, la justice sociale et la beauté de la langue malgache dans des recueils devenus classiques comme *Dinitra*, *Andro Vaovao* et *Zo*.',
      keyFacts: [
        'Membre de l’Académie Malgache et figure de l’union des poètes Havatsa-Upem.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Rado (Georges Andriamanantena)',
      subtitle: 'Poeta lehibe nanandratra ny teny malagasy (*Dinitra*)',
      summary:
        "Mpanao gazety sady poeta sangany, naneho ny fitiavan-tanindrazana sy ny hatsaran'ny teny malagasy tao amin'ny « Dinitra » sy « Zo » i Rado.",
      keyFacts: ['Mpikambana tao amin’ny Akademia Malagasy.'],
      sections: [],
    },
  },
  {
    slug: 'clarisse-ratsifandrihamanana',
    categorySlug: 'ecrivains-et-poetes',
    entryType: HeritageEntryType.PERSONALITY,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'XXe siècle — Littérature',
    startYear: 1926,
    endYear: 1987,
    displayPeriod: '1926 – 1987',
    authorName: 'Clarisse Ratsifandrihamanana',
    sourceCodes: [{ code: 'SRC-FIG-04' }],
    isFeatured: false,
    orderIndex: 5,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Clarisse Andriamampandry Ratsifandrihamanana',
      subtitle: 'Romancière et grande dame des lettres malgaches',
      summary:
        'Auteure de romans réalistes (*Ny Zanako*, *Velona ho an’ny hafa*) et de poèmes d’inspiration humaniste, Clarisse Ratsifandrihamanana fut une voix majeure de la littérature écrite en malgache et membre de l’Académie Malgache.',
      keyFacts: [
        'Son œuvre explore l’éducation, la solidarité familiale et la condition féminine à Madagascar.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Clarisse Ratsifandrihamanana',
      subtitle: 'Mpanoratra tantara foronina malaza (*Ny Zanako*)',
      summary:
        "Namoaka tantara foronina sy tononkalo manandanja i Clarisse Ratsifandrihamanana, mpanoratra mpikambana tao amin'ny Akademia Malagasy.",
      keyFacts: ['Mpanoratra ny « Ny Zanako ».'],
      sections: [],
    },
  },

  // ===================== PÔLE C — GÉOGRAPHIE & PATRIMOINE =====================
  {
    slug: 'massif-tsaratanana-maromokotro',
    categorySlug: 'reliefs-fleuves-et-lacs',
    entryType: HeritageEntryType.NATURAL_SITE,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Patrimoine naturel',
    regionName: 'Diana',
    latitude: -13.99,
    longitude: 48.96,
    lessonSlugs: ['le-relief-de-la-grande-ile-et-tsaratanana'],
    sourceCodes: [{ code: 'SRC-13' }, { code: 'SRC-21' }],
    metadata: { elevationMeters: 2876 },
    isFeatured: true,
    orderIndex: 1,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Massif du Tsaratanana & Pic Maromokotro (2 876 m)',
      subtitle: 'Toit volcanique de Madagascar au Nord de l’île',
      summary:
        'Culminant à 2 876 mètres au pic Maromokotro, le massif du Tsaratanana forme le sommet le plus élevé de Madagascar. Protégé en Réserve Naturelle Intégrale, il joue un rôle hydrologique vital pour le Nord et le Nord-Ouest (sources du Sambirano et de la Mahavavy du Nord).',
      keyFacts: [
        'Altitude maximale de Madagascar : 2 876 m (Maromokotro), devant le Pic Boby (2 658 m) et le Tsiafajavona (2 643 m).',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Tangoron-tendrombohitra Tsaratanana (Maromokotro 2 876 m)',
      subtitle: 'Tampony avo indrindra eto Madagasikara',
      summary:
        "Eo amin'ny 2 876 metatra ny haavon'ny tendrombohitra Maromokotro ao amin'ny Tsaratanana, faritra avaratr'i Madagasikara. Io no loharanon'ny renirano lehibe any avaratra.",
      keyFacts: [
        'Maromokotro (2 876 m) no tendrony avo indrindra eto amin’ny Nosy.',
      ],
      sections: [],
    },
  },
  {
    slug: 'tsingy-de-bemaraha',
    categorySlug: 'parcs-nationaux-et-especes',
    entryType: HeritageEntryType.NATURAL_SITE,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Patrimoine mondial UNESCO',
    startYear: 1990,
    endYear: 2026,
    displayPeriod: 'UNESCO depuis 1990',
    regionName: 'Melaky',
    latitude: -18.67,
    longitude: 44.78,
    lessonSlugs: [
      'la-geologie-sacree-saphir-et-tsingy',
      'les-parcs-nationaux-et-corridors-ecologiques',
    ],
    sourceCodes: [
      { code: 'SRC-14', detail: 'Bien UNESCO 494' },
      { code: 'SRC-27' },
    ],
    isFeatured: true,
    orderIndex: 2,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Tsingy de Bemaraha & Forêts sèches de l’Andrefana',
      subtitle:
        'Cathédrales karstiques inscrites au Patrimoine mondial de l’UNESCO',
      summary:
        'Situé dans la région Melaky, le massif calcaire du Bemaraha forme un labyrinthe spectaculaire d’aiguilles rocheuses acérées (*tsingy*, « là où l’on ne peut marcher pieds nus ») dominant les gorges du fleuve Manambolo. Inscrit à l’UNESCO en 1990, le bien fut élargi en 2023 en bien sériel sous le nom « Les forêts sèches de l’Andrefana ».',
      keyFacts: [
        'Extension sérielle UNESCO approuvée en septembre 2023 incluant Ankarafantsika, Ankarana, Analamerana, Mikea et Tsimanampesotse.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Tsingy de Bemaraha sy Ala main’Andrefana',
      subtitle: 'Vakoka voajanahary iraisam-pirenena (UNESCO 1990 & 2023)',
      summary:
        "Ao amin'ny faritra Melaky no ahitana ireo vatolampy maranitra Tsingy de Bemaraha. Tafiditra tao amin'ny UNESCO hatramin'ny 1990 izy ary nitarina tamin'ny 2023 hanambatra ireo ala maina any Andrefana.",
      keyFacts: [
        'Nampidirina tamin’ny faritra arovana andrefana maromaro tamin’ny 2023.',
      ],
      sections: [],
    },
  },
  {
    slug: 'allee-des-baobabs-menabe',
    categorySlug: 'parcs-nationaux-et-especes',
    entryType: HeritageEntryType.NATURAL_SITE,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Patrimoine naturel',
    regionName: 'Menabe',
    latitude: -20.2509,
    longitude: 44.4184,
    lessonSlugs: ['l-arche-de-noe-isolee-du-gondwana'],
    sourceCodes: [{ code: 'SRC-08' }],
    metadata: { scientificName: 'Adansonia grandidieri' },
    isFeatured: true,
    orderIndex: 3,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Allée des Baobabs (*Adansonia grandidieri*)',
      subtitle: 'Les « Renala » (mères de la forêt) du Menabe',
      summary:
        'Près de Morondava dans le Menabe, ces baobabs géants endémiques (*Adansonia grandidieri*, appelés *Renala* en malgache) peuvent atteindre 30 mètres de haut. Madagascar abrite six des huit espèces de baobabs connues dans le monde, toutes six strictement endémiques.',
      keyFacts: [
        '6 espèces strictement endémiques sur les 8 espèces de baobabs existant sur Terre.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: "Lalan'ny Zaha na Renala (Allée des Baobabs)",
      subtitle: 'Zava-maniry manokana ao Menabe (*Adansonia grandidieri*)',
      summary:
        "Eo akaikin'i Morondava no misy ireo hazo Renala lehibe mety hahatratra 30 m. Karazana baobab enina amin'ny valo eto an-tany no tsy hita afa-tsy eto Madagasikara ihany.",
      keyFacts: [
        'Karazany 6 amin’ny 8 maneran-tany no tsy misy afa-tsy eto Madagasikara.',
      ],
      sections: [],
    },
  },
  {
    slug: 'catharanthus-roseus-pervenche',
    categorySlug: 'parcs-nationaux-et-especes',
    entryType: HeritageEntryType.ENDEMIC_SPECIES,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Flore médicinale endémique',
    regionName: 'Anosy',
    latitude: -24.95,
    longitude: 46.85,
    lessonSlugs: ['la-pervenche-de-madagascar-victoire-contre-le-cancer'],
    sourceCodes: [{ code: 'SRC-28' }, { code: 'SRC-FIG-02' }],
    metadata: { scientificName: 'Catharanthus roseus' },
    isFeatured: false,
    orderIndex: 4,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'La Pervenche de Madagascar (*Catharanthus roseus*)',
      subtitle:
        'Plante endémique *Vonipotsy / Tsitsiry* à la source de traitements majeurs',
      summary:
        'Originaire du Sud de Madagascar, la pervenche rose (*Catharanthus roseus*) a permis l’isolement dans les années 1950 de deux alcaloïdes majeurs — la vinblastine et la vincristine — utilisés mondialement en hématologie et oncologie.',
      keyFacts: [
        'Exemple emblématique de la valeur scientifique de la biodiversité malgache.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ny Pervenche Malagasy (*Catharanthus roseus*)',
      subtitle: 'Zava-maniry fanafody nipoiran’ny fitsaboana maneran-tany',
      summary:
        "Avy any atsimon'i Madagasikara ny Vonipotsy (*Catharanthus roseus*), izay nahitana ny singa vinblastine sy vincristine ampiasaina hitsaboana aretina mafy maneran-tany.",
      keyFacts: [
        'Porofon’ny harena ara-pikarohana ao amin’ny zava-maniry malagasy.',
      ],
      sections: [],
    },
  },

  // ===================== PÔLE D — SYMBOLES & IDENTITÉ NATIONALE =====================
  {
    slug: 'drapeau-national-madagascar',
    categorySlug: 'symboles-et-constitutions',
    entryType: HeritageEntryType.NATIONAL_SYMBOL,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Symboles de la République',
    startYear: 1958,
    endYear: 2026,
    displayPeriod: 'Adopté en 1958',
    lessonSlugs: ['symboles-nationaux-et-identite-republicaine'],
    sourceCodes: [
      { code: 'SRC-SYM-01', detail: 'Constitution 2010, Article 4' },
    ],
    metadata: {
      adoptionDate: '1958-10-14',
      colors: ['Blanc', 'Rouge', 'Vert'],
    },
    isFeatured: true,
    orderIndex: 1,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Le Drapeau national de la République de Madagascar',
      subtitle: 'Blanc, rouge et vert — adopté le 14 octobre 1958',
      summary:
        'Adopté le 14 octobre 1958 lors de la proclamation de la République Malgache, l’emblème national se compose d’une bande verticale blanche côté hampe et de deux bandes horizontales rouge (en haut) et verte (en bas). Selon l’interprétation civique traditionnelle, ces trois couleurs symbolisent la pureté et la souveraineté (blanc), le courage et la mémoire des anciens royaumes (rouge), ainsi que l’espérance et la fertilité des territoires (vert).',
      keyFacts: [
        'Consacré à l’article 4 de la Constitution de 2010.',
        'L’ancien drapeau rouge et blanc figurait déjà sur les bannières royales merina au XIXe siècle, complété par le vert en 1958.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: "Ny Sainam-pirenen'i Madagasikara",
      subtitle: 'Fotsy, Mena ary Maitso — nolaniana tamin’ny 14 Oktobra 1958',
      summary:
        "Nankatoavina tamin'ny 14 Oktobra 1958 tamin'ny fanambarana ny Repoblika Malagasy. Ny fotsy eo amin'ny tahony dia maneho ny fahadiovana sy ny fiandrianana, ny mena ambony ny herim-po sy ny tantara, ary ny maitso ambany ny fanantenana sy ny tany lonaka.",
      keyFacts: [
        'Voasoratra ao amin’ny andininy faha-4 ao amin’ny Lalàmpanorenana.',
      ],
      sections: [],
    },
  },
  {
    slug: 'hymne-national-ry-tanindrazanay',
    categorySlug: 'symboles-et-constitutions',
    entryType: HeritageEntryType.NATIONAL_SYMBOL,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Symboles de la République',
    startYear: 1959,
    endYear: 2026,
    displayPeriod: 'Adopté le 27 avril 1959',
    authorName: 'Pasteur Rahajason',
    lessonSlugs: ['symboles-nationaux-et-identite-republicaine'],
    sourceCodes: [
      { code: 'SRC-SYM-01', detail: 'Article 4' },
      { code: 'SRC-SYM-02', detail: 'Loi 58-004' },
    ],
    isFeatured: true,
    orderIndex: 2,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Hymne national : « Ry Tanindrazanay malala ô »',
      subtitle:
        'Paroles de Pasteur Rahajason — Musique de Norbert Raharisoa (1959)',
      summary:
        'Adopté officiellement le 27 avril 1959, « Ry Tanindrazanay malala ô » (« Ô Notre Chère Terre des Ancêtres ») est une prière et un serment d’unité nationale invocant Dieu (Zanahary), l’amour de la patrie et la solidarité fraternelle.',
      keyFacts: [
        'Paroles écrites par le pasteur et poète Rahajason.',
        'Musique composée par le professeur Norbert Raharisoa.',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Hiram-pirenena : « Ry Tanindrazanay malala ô »',
      subtitle: "Tonon'ny Pasitera Rahajason — Feon'i Norbert Raharisoa (1959)",
      summary:
        "Nolanian'ny Antenimiera ho hiram-pirenena ofisialy tamin'ny 27 Aprily 1959. Vavaka sy fanoloran-tena ho an'ny firaisankina, ny fihavanana ary ny fitiavana ny tanin-drazana.",
      keyFacts: [
        "Nosoratan'i Pasitera Rahajason sy noforonin'i Norbert Raharisoa ny feony.",
      ],
      sections: [],
    },
  },
  {
    slug: 'sceau-et-armoiries-madagascar',
    categorySlug: 'symboles-et-constitutions',
    entryType: HeritageEntryType.NATIONAL_SYMBOL,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Symboles de la République',
    startYear: 1959,
    endYear: 2026,
    displayPeriod: '1959 – présent',
    lessonSlugs: ['sceaux-et-emblemes-d-etat-a-travers-l-histoire'],
    sourceCodes: [{ code: 'SRC-SYM-01', detail: 'Article 4' }],
    isFeatured: false,
    orderIndex: 3,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Sceau de l’État, Armoiries & Devise nationale',
      subtitle:
        '« Fitiavana – Tanindrazana – Fandrosoana » (Amour – Patrie – Progrès)',
      summary:
        'Les armoiries de la République associent un disque central présentant la carte de Madagascar entre les feuilles d’un ravenala (arbre du voyageur), posé sur une tête stylisée de zébu entourée de deux épis de riz et couronné de « Repoblikan’i Madagasikara ». La devise actuelle (IVe République) est « Fitiavana – Tanindrazana – Fandrosoana ».',
      keyFacts: [
        'Les devises successives ont reflété l’histoire des quatre Républiques (Liberté-Patrie-Progrès, Patrie-Révolution-Socialisme, Patrie-Liberté-Justice, puis Amour-Patrie-Progrès).',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Mari-piandrianana sy Teny filamatry ny Repoblika',
      subtitle: '« Fitiavana – Tanindrazana – Fandrosoana »',
      summary:
        "Hita eo amin'ny mari-piandrianam-pirenena ny sarintanin'i Madagasikara, ny ravinala, ny lohan'omby ary ny salohim-bary. Ny teny filamatry ny Repoblika fahefatra dia « Fitiavana – Tanindrazana – Fandrosoana ».",
      keyFacts: [
        'Voafaritra ao amin’ny Andininy faha-4 ao amin’ny Lalàmpanorenana 2010.',
      ],
      sections: [],
    },
  },
  {
    slug: 'origine-nom-madagascar',
    categorySlug: 'symboles-et-constitutions',
    entryType: HeritageEntryType.HISTORICAL_DATE,
    epistemicStatus: EpistemicStatus.HISTORICAL_HYPOTHESIS,
    era: 'Toponymie & Historiographie',
    startYear: 1298,
    endYear: 1600,
    displayPeriod: 'XIIIe – XVIe siècle',
    sourceCodes: [{ code: 'SRC-SYM-03' }],
    isFeatured: false,
    orderIndex: 4,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'L’origine discutée du nom « Madagascar »',
      subtitle:
        'Entre le récit de Marco Polo (« Madeigascar ») et les noms endogènes',
      summary:
        'Contrairement à une idée reçue simplifiée, l’appellation « Madagascar » n’est pas issue des langues malgaches : l’hypothèse la plus retenue par les historiens et philologues attribue sa diffusion européenne à une confusion géographique dans le récit de Marco Polo (1298) entre l’île australe et la cité de Mogadiscio (*Madeigascar*). Sur l’île même, les anciens royaumes se désignaient par leurs territoires ou par « Nosin-drazana » (l’Île des Ancêtres), avant l’adoption de *Madagasikara* dans l’usage national.',
      keyFacts: [
        'Première occurrence européenne écrite dans le Devisement du monde de Marco Polo sous la forme « Madeigascar ».',
        'En malgache moderne, la forme adaptée et officielle est « Madagasikara ».',
      ],
      epistemicNote:
        'Classé en hypothèse historiographique : si la filiation par le texte de Marco Polo fait large consensus chez les philologues, des débats subsistent sur les appellations portuaires arabes médiévales (« Qumr / Al-Qamar »).',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: "Ny niavian'ny anarana hoe « Madagasikara »",
      subtitle:
        "Teo amin'ny lahatsoratr'i Marco Polo sy ireo anarana nentindrazana",
      summary:
        "Araka ny fikarohan'ny mpahay teny sy tantara, ny anarana hoe « Madagascar » dia niainga tamin'ny fampifangaroana anarana tao amin'ny bokin'i Marco Polo (1298) (« Madeigascar »). Teo amin'ny mponina an-toerana kosa dia nantsoina hoe « Nosin-drazana » na araka ny fanjakany tsirairay ilay nosy talohan'ny nampiasana ny hoe « Madagasikara ».",
      keyFacts: [
        'Voarakitra voalohany tao amin’ny soratr’i Marco Polo tamin’ny faran’ny taonjato faha-13.',
      ],
      epistemicNote:
        'Petra-kevitra ara-tantara eken’ny maro an’isa nefa mbola iadian-kevitra momba ireo anarana arabo tamin’ny taonjato antonony (Al-Qamar).',
      sections: [],
    },
  },
  {
    slug: 'quatre-republiques-constitutions',
    categorySlug: 'symboles-et-constitutions',
    entryType: HeritageEntryType.CONSTITUTION,
    epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
    era: 'Histoire constitutionnelle',
    startYear: 1959,
    endYear: 2026,
    displayPeriod: '1959 – 2010',
    lessonSlugs: ['constitution-et-fondements-de-la-republique'],
    sourceCodes: [{ code: 'SRC-SYM-01' }],
    isFeatured: false,
    orderIndex: 5,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Les Quatre Républiques et Constitutions de Madagascar',
      subtitle: 'Repères institutionnels depuis 1959',
      summary:
        'L’histoire constitutionnelle contemporaine de Madagascar s’articule autour de quatre Républiques : la Ire République (Constitution du 29 avril 1959), la IIe République (Charte et Constitution du 31 décembre 1975), la IIIe République (Constitution du 18 septembre 1992) et la IVe République (Constitution promulguée le 11 décembre 2010).',
      keyFacts: [
        '29 avril 1959 : Constitution de la Ire République.',
        '31 décembre 1975 : Constitution de la IIe République (République démocratique de Madagascar).',
        '18 septembre 1992 : Constitution de la IIIe République (parlementaire puis semi-présidentielle).',
        '11 décembre 2010 : Constitution actuelle de la IVe République (régime semi-présidentiel).',
      ],
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ny Repoblika Efatra sy ireo Lalàmpanorenana',
      subtitle: "Dingana ara-dalàna hatramin'ny 1959 ka hatramin'ny 2010",
      summary:
        "Nifandimby teto Madagasikara ny Lalàmpanorenan'ny Repoblika I (29 Aprily 1959), Repoblika II (31 Desambra 1975), Repoblika III (18 Septambra 1992) ary ny Repoblika IV ankehitriny (11 Desambra 2010).",
      keyFacts: [
        '1959, 1975, 1992 ary 2010 ireo datin’ny Lalàmpanorenan’ny Repoblika efatra.',
      ],
      sections: [],
    },
  },

  // ===================== PÔLE E — MYTHES, LÉGENDES & TRADITIONS ORALES =====================
  {
    slug: 'zanahary-cosmogonie-malgache',
    categorySlug: 'cosmogonie-et-mythes-fondateurs',
    entryType: HeritageEntryType.MYTH,
    epistemicStatus: EpistemicStatus.ANCESTRAL_BELIEF,
    era: 'Cosmogonie ancestrale',
    lessonSlugs: ['le-hasina-energie-sacree-et-force-vitale-universelle'],
    sourceCodes: [{ code: 'SRC-MYTH-02' }],
    isFeatured: true,
    orderIndex: 1,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Zanahary et la cosmogonie traditionnelle malgache',
      subtitle:
        'Représentation du Créateur et de l’ordre sacré du monde (*Hasina*)',
      summary:
        'Dans la spiritualité et les traditions ancestrales malgaches, *Zanahary* (ou *Andriamanitra* / *Andriananahary*) désigne le Principe Créateur suprême à l’origine de la vie, du souffle et de l’harmonie cosmique, honoré à travers les prières aux ancêtres (*razana*) qui servent d’intercesseurs entre le visible et l’invisible.',
      keyFacts: [
        'Les récits de création attribuent souvent la séparation de l’argile corporelle (terre) et du souffle de vie (*fofonaina*) à l’œuvre de Zanahary.',
        'L’ordre éthique s’articule autour du *hasina* (force sacrée), du *fady* (interdit protecteur) et du respect des *razana*.',
      ],
      epistemicNote:
        'Croyance ancestrale & cosmogonie orale : ces représentations varient selon les régions de l’île et relèvent du patrimoine spirituel traditionnel.',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Zanahary sy ny finoana nentin-drazana malagasy',
      subtitle: 'Mpahary izao tontolo izao sy ny Hasina masina',
      summary:
        "Ao amin'ny kolontsaina sy ny finoana nentin-drazana malagasy, i Zanahary (na Andriananahary) no Mpahary ny aina sy ny fandaminana izao tontolo izao, miaraka amin'ny fanelanelanan'ny razana.",
      keyFacts: [
        'Mifandray amin’ny foto-kevitra momba ny Hasina, ny Fady ary ny Fihavanana.',
      ],
      epistemicNote:
        'Finoana sy lovantsofina nentin-drazana miovaova isam-paritra.',
      sections: [],
    },
  },
  {
    slug: 'les-vazimba-memoire-et-legende',
    categorySlug: 'cosmogonie-et-mythes-fondateurs',
    entryType: HeritageEntryType.ORAL_TRADITION,
    epistemicStatus: EpistemicStatus.ORAL_TRADITION,
    era: 'Tradition orale ancienne',
    lessonSlugs: ['les-vazimba-et-kalanoro-esprits-premiers'],
    sourceCodes: [{ code: 'SRC-HIST-01' }, { code: 'SRC-MYTH-01' }],
    isFeatured: false,
    orderIndex: 2,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Les Vazimba dans la mémoire orale et l’histoire',
      subtitle:
        'Distinction entre premiers habitants historiques et figures sacrées de l’invisible',
      summary:
        'Les traditions orales des Hautes Terres et de l’Ouest évoquent les *Vazimba* comme les plus anciens occupants de l’intérieur de Madagascar avant l’essor des royaumes classiques. Avec le temps, les récits populaires ont entouré leur mémoire de sacralité, associant certains lieux d’eau et rochers (*doany vazimba*) à des esprits protecteurs ou redoutés.',
      keyFacts: [
        'Les généalogies anciennes évoquent des reines vazimba telles que Rafohy et Rangita sur les Hautes Terres.',
        'L’archéologie et l’anthropologie distinguent prudemment les populations anciennes réelles des motifs mythiques tardifs.',
      ],
      epistemicNote:
        'Tradition orale à la frontière de l’histoire ancienne et du récit sacré.',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ny Vazimba eo amin’ny lovantsofina sy ny tantara',
      subtitle: 'Mpialoha lalana teo amin’ny tany sy fitehirizana ny hasina',
      summary:
        "Araka ny lovantsofina, ny Vazimba no mponina tranainy indrindra tao afovoan-tany sy tany andrefana. Niova ho fanajana masina amin'ny toerana manokana (doany) izany tatỳ aoriana.",
      keyFacts: [
        'Mpanjakavavy Rafohy sy Rangita dia voatonona ao amin’ny lovantsofina.',
      ],
      epistemicNote: 'Lovantsofina mifampitohy amin’ny fikarohana ara-tantara.',
      sections: [],
    },
  },
  {
    slug: 'rapeto-et-rasoalao-geants',
    categorySlug: 'cosmogonie-et-mythes-fondateurs',
    entryType: HeritageEntryType.LEGEND,
    epistemicStatus: EpistemicStatus.LEGEND,
    era: 'Légendes des Hautes Terres',
    regionName: 'Itasy',
    conteSlug: 'rapeto-sy-rasoala-6',
    sourceCodes: [{ code: 'SRC-MYTH-01' }],
    isFeatured: false,
    orderIndex: 3,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Rapeto et Rasoalao : les géants bâtisseurs',
      subtitle: 'Récit légendaire des reliefs d’Ambohimanga à l’Itasy',
      summary:
        'Dans les récits légendaires des Hautes Terres, Rapeto et son épouse Rasoalao étaient des géants bienfaisants capables d’enjamber des vallées, dont les pas et ouvrages auraient façonné lacs et collines de l’Itasy et du Vakinankaratra.',
      keyFacts: [
        'Relie directement la géographie volcanique de l’Itasy à la mémoire poétique des ancêtres.',
        'Récit disponible en version conte (Angano) avec lecture bilingue dans Kanto.',
      ],
      epistemicNote: 'Récit légendaire et étiologique populaire (Angano).',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Rapeto sy Rasoalao : ny goavambe tao afovoan-tany',
      subtitle:
        'Angano manazava ny endriky ny tendrombohitra sy ny farihy Itasy',
      summary:
        "Ao amin'ny angano malagasy, Rapeto sy Rasoalao vadiny dia goavambe nanana hery mahagaga, ka ny dian-tongony sy ny asa nataony no voalaza fa namolavola ny vohitra sy ny farihy sasany tao Itasy.",
      keyFacts: [
        'Misy fampitohizana mivantana amin’ny Angano « Rapeto sy Rasoalao » ao amin’ny Kanto.',
      ],
      epistemicNote: 'Angano sy lovantsofina nentin-drazana.',
      sections: [],
    },
  },
  {
    slug: 'ranoro-ondine-du-lac-itasy',
    categorySlug: 'cosmogonie-et-mythes-fondateurs',
    entryType: HeritageEntryType.LEGEND,
    epistemicStatus: EpistemicStatus.LEGEND,
    era: 'Légendes de l’Itasy',
    regionName: 'Itasy',
    latitude: -19.06,
    longitude: 46.78,
    lessonSlugs: ['ranoro-la-fee-ondine-du-lac-d-itasy'],
    sourceCodes: [{ code: 'SRC-MYTH-01' }],
    isFeatured: false,
    orderIndex: 4,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ranoro, la dame des eaux sacrées',
      subtitle:
        'L’alliance légendaire, l’oubli d’un serment et l’interdit (*fady*) du sel',
      summary:
        'Figure légendaire célèbre entre Antehiroka (près d’Antananarivo) et le lac Itasy, Ranoro accepta d’épouser un chef local à la stricte condition que nul ne prononce le mot « sel » (*sira*). Lorsque le serment fut brisé par inadvertance, elle disparut dans les eaux, laissant une descendance prestigieuse et des interdits respectés jusqu’à nos jours.',
      keyFacts: [
        'Illustre le thème fondamental de la parole donnée (*teny nomena*) et du respect des *fady*.',
      ],
      epistemicNote: 'Légende et tradition ancestrale des lignées Antehiroka.',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ranoro sy ny ranomasin’Itasy',
      subtitle: 'Tantara momba ny fanekena sy ny fadin’ny sira',
      summary:
        "Mpifehy ny rano masina i Ranoro. Nanaiky hanambady izy raha toa ka tsy tononina ny teny hoe « sira ». Rehefa nisy nandika tsy nahy izany fady izany dia niverina tao anaty rano izy, ka lasa fototry ny fady mbola hajaina hatramin'izao.",
      keyFacts: ['Maneho ny lanjan’ny fitandremana ny teny sy ny fady.'],
      epistemicNote: 'Angano sy lovantsofina momba an’i Antehiroka sy Itasy.',
      sections: [],
    },
  },
  {
    slug: 'epopee-d-ibonia',
    categorySlug: 'cosmogonie-et-mythes-fondateurs',
    entryType: HeritageEntryType.MYTH,
    epistemicStatus: EpistemicStatus.ORAL_TRADITION,
    era: 'Épopée orale traditionnelle',
    lessonSlugs: ['l-epopee-heroique-d-ibonia'],
    sourceCodes: [{ code: 'SRC-MYTH-01' }],
    isFeatured: true,
    orderIndex: 5,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'L’épopée d’Ibonia (*Iboniamasiboniamanoro*)',
      subtitle: 'Grand récit épique de l’oralité malgache',
      summary:
        'Transmise oralement pendant des siècles et recueillie dès le XIXe siècle, l’épopée d’Ibonia raconte les épreuves initiatiques d’un héros prédestiné qui doit reconquérir sa fiancée Rampela face au rival Raivato, condensant poétique des hainteny, énigmes et art oratoire.',
      keyFacts: [
        'Reconnue par les chercheurs comme l’un des chefs-d’œuvre de la littérature orale de l’océan Indien.',
      ],
      epistemicNote:
        'Épopée orale littéraire et mythologique (Patrimoine immatériel).',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ny tantaran’Ibonia (*Iboniamasiboniamanoro*)',
      subtitle: 'Tonon-tantara malaza ao amin’ny haisoratra am-bava malagasy',
      summary:
        "Nampitaina am-bava nandritra ny taonjato maro ary voarakitra tamin'ny taonjato faha-19, ny tantaran'Ibonia dia mitantara ny ady sy ny fahendren'ilay mahery fo namonjy an'i Rampela.",
      keyFacts: [
        'Anisan’ny sangan’asa lehibe indrindra amin’ny haisoratra am-bava eto Madagasikara.',
      ],
      epistemicNote: 'Haisoratra am-bava sy lovantsofina.',
      sections: [],
    },
  },
  {
    slug: 'ikotofetsy-sy-imahaka',
    categorySlug: 'cosmogonie-et-mythes-fondateurs',
    entryType: HeritageEntryType.LEGEND,
    epistemicStatus: EpistemicStatus.LEGEND,
    era: 'Contes populaires malgaches',
    conteSlug: 'ikotofetsy-sy-imahaka-1',
    sourceCodes: [{ code: 'SRC-MYTH-01' }],
    isFeatured: false,
    orderIndex: 6,
    fr: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ikotofetsy sy Imahakà',
      subtitle: 'Les célèbres compères facétieux du folklore populaire',
      summary:
        'Figures incontournables des contes (*Angano*) de Madagascar, Ikotofetsy et Imahakà incarnent l’esprit de ruse, d’autodérision et de critique sociale par la satire : leurs mésaventures mettent en garde contre l’avidité et soulignent la vigilance morale.',
      keyFacts: [
        'Directement relié au conte audio « Ikotofetsy sy Imahakà » dans la bibliothèque Angano de Kanto.',
      ],
      epistemicNote: 'Folklore satirique et récits populaires (Angano).',
      sections: [],
    },
    mg: {
      status: HeritageTranslationStatus.PUBLISHED,
      title: 'Ikotofetsy sy Imahakà',
      subtitle: 'Ireo mpanao hafetsena malaza ao amin’ny angano malagasy',
      summary:
        "Tantara mampihomehy sady manome lesona ara-piarahamonina ny tantaran'Ikotofetsy sy Imahakà, izay fampianarana tsy ho voafitaky ny fitiavan-tena.",
      keyFacts: [
        'Hita sy azo henoina mivantana ao amin’ny Angano « Ikotofetsy sy Imahakà ».',
      ],
      epistemicNote: 'Angano sy tantara am-bava.',
      sections: [],
    },
  },
];

export const HERITAGE_V2_RELATIONS: SeedRelationInput[] = [
  {
    fromSlug: 'andrianampoinimerina',
    toSlug: 'radama-i',
    relationType: HeritageRelationType.SUCCESSOR,
    labelFr: 'Successeur direct sur le trône',
    labelMg: 'Mpandimby mivantana',
  },
  {
    fromSlug: 'radama-i',
    toSlug: 'ranavalona-i',
    relationType: HeritageRelationType.SUCCESSOR,
    labelFr: 'Succède à Radama Ier (1828)',
    labelMg: 'Nandimby an-dRadama I',
  },
  {
    fromSlug: 'andrianampoinimerina',
    toSlug: 'colline-royale-ambohimanga',
    relationType: HeritageRelationType.LOCATED_IN,
    labelFr: 'Siège royal originel (Ambohimanga)',
    labelMg: 'Renivohitra voalohany tao Ambohimanga',
  },
  {
    fromSlug: 'ranavalona-i',
    toSlug: 'rova-manjakamiadana',
    relationType: HeritageRelationType.ORIGIN_OF,
    labelFr: 'Fit bâtir Manjakamiadana en 1839',
    labelMg: 'Nampanao an’i Manjakamiadana (1839)',
  },
  {
    fromSlug: 'drapeau-national-madagascar',
    toSlug: 'hymne-national-ry-tanindrazanay',
    relationType: HeritageRelationType.CONTEMPORARY,
    labelFr: 'Symboles fondateurs de la République',
    labelMg: 'Marika niara-nolaniana tamin’ny Repoblika',
  },
  {
    fromSlug: 'drapeau-national-madagascar',
    toSlug: 'sceau-et-armoiries-madagascar',
    relationType: HeritageRelationType.CONTEMPORARY,
    labelFr: 'Consacrés à l’Article 4 de la Constitution',
    labelMg: 'Voarakitra ao amin’ny Andininy faha-4',
  },
];
