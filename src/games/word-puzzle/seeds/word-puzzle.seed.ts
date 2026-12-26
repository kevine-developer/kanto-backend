export interface SeedSentence {
  orderIndex: number;
  malagasy: string;
  french: string;
  hint: string;
  explanationMg: string;
  explanationFr: string;
}

export interface SeedWordPuzzleLevel {
  levelNumber: number;
  titleMg: string;
  titleFr: string;
  description: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';
  passThreshold: number;
  totalSentences: number;
  sentences: SeedSentence[];
}

export const INITIAL_WORD_PUZZLE_LEVELS: SeedWordPuzzleLevel[] = [
  {
    levelNumber: 1,
    titleMg: 'Firaisankina sy Fihavanana',
    titleFr: 'Solidarité et Harmonie',
    description: 'Ny firaisankina no herin’ny Malagasy.',
    difficulty: 'EASY',
    passThreshold: 5,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: 'Izay mitambatra vato ary izay misaraka fasika',
        french: "L'union fait la force",
        hint: 'mitambatra',
        explanationMg:
          'Mampiseho fa ny firaisan-kina no herin’ny fiaraha-monina.',
        explanationFr:
          'Unis nous sommes solides comme des pierres, séparés nous nous dispersons comme du sable.',
      },
      {
        orderIndex: 2,
        malagasy: 'Ny fihavanana no sarobidy indrindra',
        french: 'La concorde est le bien le plus précieux',
        hint: 'sarobidy',
        explanationMg:
          'Ny fifandraisana tsara eo amin’ny olombelona no fototry ny fiainana.',
        explanationFr:
          'La solidarité et le lien fraternel dépassent toute richesse matérielle.',
      },
      {
        orderIndex: 3,
        malagasy: 'Ny rano sy ny vary tsy mifandao',
        french: "L'eau et le riz sont inséparables",
        hint: 'mifandao',
        explanationMg:
          'Fanehoana ny firaisan-kinan’ny olona roa mifankatia sy mifanampy.',
        explanationFr: 'Symbolise une union inséparable et harmonieuse.',
      },
      {
        orderIndex: 4,
        malagasy: 'Akanga maro tsy vakin’amboa',
        french: 'Une bande de pintades ne craint pas le chien',
        hint: 'vakin’amboa',
        explanationMg:
          'Raha maro ny olona miara-mientana dia tsy misy afaka mampitahotra azy.',
        explanationFr:
          'Le nombre et la cohésion permettent de résister à toute menace.',
      },
      {
        orderIndex: 5,
        malagasy: 'Tondro tokana tsy mahazo hao',
        french: "Un seul doigt n'attrape pas un pou",
        hint: 'mahazo',
        explanationMg: 'Tsy afaka manao zavatra lehibe ny olona iray samirery.',
        explanationFr:
          'On ne peut pas accomplir seul ce qui demande la coopération.',
      },
      {
        orderIndex: 6,
        malagasy: 'Hazo tokana tsy mba ala',
        french: 'Un seul arbre ne fait pas une forêt',
        hint: 'ala',
        explanationMg: 'Mila ny hafa mandrakariva ny tsirairay.',
        explanationFr: "L'individu a toujours besoin du groupe.",
      },
      {
        orderIndex: 7,
        malagasy: 'Aleo very tsikalakalam-bola toy izay very fihavanana',
        french: "Mieux vaut perdre de l'argent que l'amitié",
        hint: 'fihavanana',
        explanationMg: 'Ny vola mety ho lany fa ny fifankatiavana mitoetra.',
        explanationFr:
          "L'amitié et la paix valent plus que les richesses matérielles.",
      },
      {
        orderIndex: 8,
        malagasy: 'Valala zato mitovy vava',
        french: 'Cent sauterelles ont la même bouche',
        hint: 'mitovy',
        explanationMg: 'Maneho ny fitovian-kevitra sy ny fifanarahana.',
        explanationFr: 'Décrit une voix unanime et solidaire.',
      },
      {
        orderIndex: 9,
        malagasy: 'Afo maro mitsipaka tsy maty',
        french: 'Des braises réunies ne s’éteignent pas',
        hint: 'afo',
        explanationMg: 'Ny fifanohanana no mampaharitra ny hery.',
        explanationFr: "L'entraide entretient la force et la flamme commune.",
      },
      {
        orderIndex: 10,
        malagasy: 'Ny firaisankina no mandresy ny sakana rehetra',
        french: "L'union surmonte tous les obstacles",
        hint: 'mandresy',
        explanationMg: 'Tsy misy olana tsy voavaha rehefa miara-miasa.',
        explanationFr:
          'La force collective permet de triompher de toute difficulté.',
      },
    ],
  },
  {
    levelNumber: 2,
    titleMg: 'Fahendrena sy Fanabeazana',
    titleFr: 'Sagesse et Éducation',
    description: 'Ny fahendrena no lova tsara indrindra.',
    difficulty: 'MEDIUM',
    passThreshold: 5,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: 'Aza manao am-pihavanana kitoatoa',
        french: "Ne traite pas l'amitié avec légèreté",
        hint: 'kitoatoa',
        explanationMg: 'Fampianarana hanaja ny fifandraisana sy ny fihavanana.',
        explanationFr: 'Il faut cultiver les relations avec soin et sincérité.',
      },
      {
        orderIndex: 2,
        malagasy: 'Ny fahendrena no harena tsy mety lany',
        french: 'La sagesse est un trésor inépuisable',
        hint: 'harena',
        explanationMg: 'Ny fahalalana no fananana maharitra indrindra.',
        explanationFr: 'La sagesse et le savoir ne peuvent jamais être perdus.',
      },
      {
        orderIndex: 3,
        malagasy: 'Ny teny toy ny atody ka raha vaky tsy azo raofina intsony',
        french:
          'Les paroles sont comme des œufs : cassées, on ne peut plus les ramasser',
        hint: 'atody',
        explanationMg:
          'Mitandrema amin’ny teny aloaky ny vava fa miteraka takaitra.',
        explanationFr:
          'Il faut peser ses paroles car les blessures verbales sont irréversibles.',
      },
      {
        orderIndex: 4,
        malagasy: 'Aleo ratsy fihary toy izay ratsy fihavanana',
        french: 'Mieux vaut manquer de biens que de bienveillance',
        hint: 'fihary',
        explanationMg: 'Ny soatoavina ara-panahy no ambonin’ny harena.',
        explanationFr: 'La bonté de cœur est supérieure aux avoirs financiers.',
      },
      {
        orderIndex: 5,
        malagasy: 'Mianara tsara dieny mbola tanora',
        french: 'Apprends bien tant que tu es jeune',
        hint: 'tanora',
        explanationMg:
          'Ny fahatanorana no fotoana mety indrindra hanovozana fahaizana.',
        explanationFr:
          'La jeunesse est le moment privilégié pour acquérir les connaissances.',
      },
      {
        orderIndex: 6,
        malagasy: 'Ny marina mitovy amin’ny kintana tsy mety maty',
        french: 'La vérité est comme les étoiles, elle ne s’éteint jamais',
        hint: 'marina',
        explanationMg: 'Mibaliaka hatrany ny fahamarinana na ela aza.',
        explanationFr: 'La vérité finit toujours par triompher de l’obscurité.',
      },
      {
        orderIndex: 7,
        malagasy: 'Ny hendry mieritreritra alohan’ny hitenenana',
        french: 'Le sage réfléchit avant de parler',
        hint: 'hendry',
        explanationMg: 'Tsy maika miteny ny olona hendry.',
        explanationFr: 'La maîtrise de la parole est la marque de la sagesse.',
      },
      {
        orderIndex: 8,
        malagasy: 'Ny kely vita anio tsara noho ny lehibe kasaina ampitso',
        french: 'Un peu fait aujourd’hui vaut mieux que beaucoup prévu demain',
        hint: 'kely',
        explanationMg:
          'Fandavana ny fitarazohana sy ny fahanginana amin’ny asa.',
        explanationFr:
          'L’action immédiate l’emporte toujours sur la procrastination.',
      },
      {
        orderIndex: 9,
        malagasy: 'Ny fanetren-tena no fiaingana mankany amin’ny voninahitra',
        french: "L'humilité est le chemin vers la grandeur",
        hint: 'fanetren-tena',
        explanationMg: 'Ny olona manetry tena no asandratra.',
        explanationFr:
          "L'humilité authentique conduit au respect et à l'élévation.",
      },
      {
        orderIndex: 10,
        malagasy: 'Ny fanabeazana no fanalahidin’ny hoavy mamirapiratra',
        french: "L'éducation est la clé d'un avenir radieux",
        hint: 'fanabeazana',
        explanationMg: 'Ny sekoly sy ny fahendrena no manangana ny firenena.',
        explanationFr:
          "L'instruction forge l'avenir et la prospérité d'une nation.",
      },
    ],
  },
  {
    levelNumber: 3,
    titleMg: 'Tantara sy Tenin’ny Mpanjaka',
    titleFr: 'Histoire et Paroles Royales',
    description:
      'Ireo teny soa nanamarika ny tantara sy ny fahendren’ny Ntaolo.',
    difficulty: 'MEDIUM',
    passThreshold: 5,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: 'Ny ranomasina no valamparihiko',
        french: 'La mer est la limite de ma rizière',
        hint: 'tenin-mpanjaka',
        explanationMg:
          "Teny malaza nataon'Andrianampoinimerina hampiray an'i Madagasikara.",
        explanationFr:
          "Célèbre maxime attribuée à Andrianampoinimerina exprimant l'unité de l'île.",
      },
      {
        orderIndex: 2,
        malagasy: 'Izaho tsy manana havana afa-tsy ny marina',
        french: "Je n'ai d'autre parent que la vérité",
        hint: 'fahamarinana',
        explanationMg:
          'Fanehoana ny fitsarana tsy mitongilana eo anatrehan’ny lalàna sy ny marina.',
        explanationFr:
          "Affirme que la justice et l'impartialité priment sur les liens de famille.",
      },
      {
        orderIndex: 3,
        malagasy: 'Ny tany sy ny fanjakana dia lova masina',
        french: 'La patrie et la souveraineté sont un héritage sacré',
        hint: 'firenena',
        explanationMg:
          'Adidy iombonana ny miaro sy mikolokolo ny tanindrazana.',
        explanationFr:
          'Devoir collectif de préserver la terre et la souveraineté transmises par les ancêtres.',
      },
      {
        orderIndex: 4,
        malagasy: 'Ny soa atao levenam-bola',
        french: "Le bien accompli est un trésor enfoui pour l'avenir",
        hint: 'asa soa',
        explanationMg:
          'Ny asa tsara atao amin’ny hafa dia mitondra valisoa mandrakariva.',
        explanationFr:
          'Les actes de bonté et de générosité finissent toujours par porter leurs fruits.',
      },
      {
        orderIndex: 5,
        malagasy: 'Ny lamba tantsoroka mariky ny haja',
        french: "Le lamba drapé sur l'épaule est signe de dignité",
        hint: 'fitafy nentim-paharazana',
        explanationMg:
          'Mariky ny fanajana ny razana sy ny fahamendrehana ny fitondrana lamba.',
        explanationFr:
          'Le port traditionnel du lamba incarne la noblesse et le respect des coutumes.',
      },
      {
        orderIndex: 6,
        malagasy: 'Ny teny nomena tsy azo averina intsony',
        french: 'La parole donnée ne peut plus être reprise',
        hint: 'fanomezan-toky',
        explanationMg:
          'Zava-masina teo amin’ny Ntaolo ny fanajana ny teny natao.',
        explanationFr:
          'Chez les anciens, tenir sa promesse engage directement son honneur.',
      },
      {
        orderIndex: 7,
        malagasy: 'Ny fahamarinana no fototry ny fandriampahalemana',
        french: 'La justice est le fondement de la paix',
        hint: 'fiadanana',
        explanationMg:
          'Tsy misy filaminana maharitra raha tsy misy fahitsiana sy rariny.',
        explanationFr:
          'Il ne peut y avoir de paix durable sans équité ni respect du droit.',
      },
      {
        orderIndex: 8,
        malagasy: 'Ny tantara no jiro manazava ny hoavy',
        french: "L'histoire est la lumière qui éclaire l'avenir",
        hint: 'fahatsiarovana',
        explanationMg:
          'Ny fahalalana ny lasa no manampy handray fanapahan-kevitra tsara.',
        explanationFr:
          'Comprendre le passé permet de mieux bâtir les générations futures.',
      },
      {
        orderIndex: 9,
        malagasy: 'Ny firenena miray no mandroso',
        french: 'Une nation unie est une nation qui progresse',
        hint: 'firaisan-kina',
        explanationMg:
          'Ny fifampitokisana sy ny fiaraha-mientana no mampandroso ny tany.',
        explanationFr:
          'La cohésion nationale demeure le moteur du développement commun.',
      },
      {
        orderIndex: 10,
        malagasy: 'Ny fanajana ny razana no maha Malagasy',
        french: 'Le respect des ancêtres forge notre identité',
        hint: 'lovantsofina',
        explanationMg:
          'Manome haja ny lova ara-tsaina sy ara-kolontsaina navelan’ireo teo aloha.',
        explanationFr:
          'Honorer les ancêtres préserve la mémoire vivante et les valeurs culturelles.',
      },
    ],
  },
  {
    levelNumber: 4,
    titleMg: 'Fiaraha-monina sy Faharetana',
    titleFr: 'Société et Persévérance',
    description:
      'Ohabolana momba ny faharetana, ny fitandremana ary ny rariny.',
    difficulty: 'HARD',
    passThreshold: 5,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: 'Ny omby tandroka no fihazona ary ny olona teny',
        french: "On retient le zébu par ses cornes et l'homme par sa parole",
        hint: 'fampanantenana',
        explanationMg:
          'Ny teny avoakan’ny vava no porofon’ny maha-azo itokisana ny olona.',
        explanationFr:
          "La crédibilité d'une personne se mesure au respect de ses engagements.",
      },
      {
        orderIndex: 2,
        malagasy: 'Ny fihavanana toy ny kofehy manify',
        french: 'La fraternité est fragile comme un fil ténu',
        hint: 'fitandremana',
        explanationMg:
          'Mila kolokoloina sy arovana hatrany ny fifandraisana tsara.',
        explanationFr:
          'Les liens humains demandent une attention et un respect constants.',
      },
      {
        orderIndex: 3,
        malagasy: 'Lalina ny ranomasina fa lalina kokoa ny eritreritra',
        french: "La mer est profonde, mais la pensée humaine l'est davantage",
        hint: 'saina',
        explanationMg:
          'Tsy hita maso ny ao an-tsain’ny olona koa ilaina ny fifampiresahana.',
        explanationFr:
          "Les intentions profondes d'une personne ne se devinent pas au premier regard.",
      },
      {
        orderIndex: 4,
        malagasy:
          'Aza ny lohasaha mangina no heverina fa Andriamanitra an-tampon’ny loha',
        french:
          'Ne te crois pas seul dans la vallée silencieuse, Dieu veille au-dessus',
        hint: 'fanajana',
        explanationMg:
          'Fampitandremana mba hanao ny marina na dia tsy misy mahita aza.',
        explanationFr:
          'Invite à conserver son intégrité morale même loin du regard des autres.',
      },
      {
        orderIndex: 5,
        malagasy:
          'Ny vola toy ny ranon’orana ka tsy mitoetra amin’ny tany iray',
        french:
          "L'argent est comme l'eau de pluie : il ne reste pas au même endroit",
        hint: 'fiovaovana',
        explanationMg:
          'Mety hiova ny harena koa aza mirehareha fa mahaiza manetry tena.',
        explanationFr:
          'La richesse est changeante ; la sagesse invite à la modestie et au partage.',
      },
      {
        orderIndex: 6,
        malagasy: 'Tsy ny haingana no mahatratra fa ny maharitra',
        french:
          "Ce n'est pas le plus pressé qui réussit, mais le plus persévérant",
        hint: 'faharetana',
        explanationMg:
          'Ny fikirizana sy ny fahavononana maharitra no tena mitondra fandresena.',
        explanationFr:
          'La constance et la patience mènent plus sûrement au but que la précipitation.',
      },
      {
        orderIndex: 7,
        malagasy: 'Ny zava-tsarotra tsy resy amin’ny hakamoana',
        french: 'Les difficultés ne se vainquent pas par la paresse',
        hint: 'ezaka',
        explanationMg:
          'Mila fandraisana andraikitra sy asa mivaingana ny fandresena olana.',
        explanationFr:
          "Seuls l'effort et la détermination permettent de surmonter les obstacles.",
      },
      {
        orderIndex: 8,
        malagasy: 'Ny teny marina tsy ilaina haingon-teny maro',
        french: "La vérité n'a pas besoin de longs ornements",
        hint: 'fahatsorana',
        explanationMg:
          'Mazava sy tsotra hatrany ny resaka miorina amin’ny fahamarinana.',
        explanationFr:
          'Une parole sincère se suffit à elle-même sans artifice superflu.',
      },
      {
        orderIndex: 9,
        malagasy: 'Ny adala no tsy miova rehefa diso',
        french: "Seul l'insensé refuse de changer après une erreur",
        hint: 'fanitsiana',
        explanationMg:
          'Mariky ny fahendrena ny fahaizana mandray lesona sy manitsy tena.',
        explanationFr:
          'Reconnaître ses torts pour progresser est la marque du sage.',
      },
      {
        orderIndex: 10,
        malagasy: 'Ny hendry tsy manao an-jambany fa mandinika tsara',
        french: "Le sage n'agit pas à l'aveugle, il réfléchit d'abord",
        hint: 'fandinihana',
        explanationMg:
          'Ilaina ny mihevitra ny vokany alohan’ny handraisana fanapahan-kevitra.',
        explanationFr:
          'La prudence et la réflexion précèdent toujours une action juste.',
      },
    ],
  },
  {
    levelNumber: 5,
    titleMg: 'Hainteny sy Fahendrena Lalina',
    titleFr: 'Poétique et Haute Sagesse',
    description: 'Teny kanto sy ohabolana lalina mandalina ny fiainana.',
    difficulty: 'EXPERT',
    passThreshold: 5,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: 'Aza misaotra zaza tsy teraka',
        french: "Ne remercie pas pour un enfant qui n'est pas encore né",
        hint: 'fahamailoana',
        explanationMg:
          'Aza maika miravoravo amin’ny zavatra mbola tsy azo antoka tanteraka.',
        explanationFr:
          "Il ne faut pas célébrer une réussite avant qu'elle ne soit réellement acquise.",
      },
      {
        orderIndex: 2,
        malagasy: 'Ny rahona mandalo fa ny lanitra mitoetra',
        french: 'Les nuages passent, mais le ciel demeure',
        hint: 'fanantenana',
        explanationMg:
          'Mandalo ny fitsapana sy ny alahelo fa ny soa marina dia maharitra.',
        explanationFr:
          'Les épreuves sont temporaires tandis que les valeurs profondes perdurent.',
      },
      {
        orderIndex: 3,
        malagasy: 'Ny tsy mahay tsy mba mahamenatra fa ny tsy mianatra',
        french: "Ignorer n'est pas honteux, refuser d'apprendre l'est",
        hint: 'fianarana',
        explanationMg:
          'Famporisihana hanovo fahalalana mandrakariva amin’ny fiainana.',
        explanationFr:
          'La véritable sagesse consiste à rester curieux et humble face au savoir.',
      },
      {
        orderIndex: 4,
        malagasy: 'Ny fitiavana tsy mba voavidy vola',
        french: "L'amour sincère ne s'achète pas avec de l'argent",
        hint: 'fo',
        explanationMg:
          'Ny fifankatiavana marina dia vokatry ny fo madio sy ny fifanajana.',
        explanationFr:
          'Les liens authentiques naissent de la sincérité, jamais du calcul matériel.',
      },
      {
        orderIndex: 5,
        malagasy: 'Ny fahalemem-panahy mandresy ny fahatezerana',
        french: 'La douceur triomphe de la colère',
        hint: 'fihavanana',
        explanationMg:
          'Ny teny malefaka sy ny fahatoniana no mandrava ny disadisa.',
        explanationFr:
          'Une réponse calme apaise les tensions bien mieux que la violence.',
      },
      {
        orderIndex: 6,
        malagasy: 'Raha lavo ny iray dia atsangano amin’ny tanana roa',
        french: "Si l'un tombe, relève-le à deux mains",
        hint: 'fifampitondrana',
        explanationMg:
          'Fampianarana hanohana ny namana rehefa tojo fahasahiranana.',
        explanationFr:
          "L'entraide véritable consiste à soutenir généreusement celui qui traverse une épreuve.",
      },
      {
        orderIndex: 7,
        malagasy: 'Ny volana sy ny kintana manazava ny alina',
        french: 'La lune et les étoiles illuminent la nuit',
        hint: 'lanitra',
        explanationMg:
          'Na ao anatin’ny haizina aza dia misy hatrany ny hazavana kely mitarika.',
        explanationFr:
          "Image poétique rappelant que l'espoir éclaire même les moments sombres.",
      },
      {
        orderIndex: 8,
        malagasy: 'Ny olona mahay mihaino no tena manan-tsaina',
        french: 'Celui qui sait écouter est véritablement sage',
        hint: 'sofina',
        explanationMg:
          'Ny fihainoana ny hafa no varavarana mankany amin’ny fahatakarana lalina.',
        explanationFr:
          "L'écoute attentive enrichit le jugement et renforce le respect mutuel.",
      },
      {
        orderIndex: 9,
        malagasy: 'Aza mitsara olona raha tsy mahafantatra ny lalany',
        french: 'Ne juge personne sans connaître son chemin',
        hint: 'hatsaram-panahy',
        explanationMg:
          'Ny tsirairay dia manana tantara sy ady atrehana tsy hita ety ivelany.',
        explanationFr:
          'Invite à la bienveillance avant de porter un jugement sur autrui.',
      },
      {
        orderIndex: 10,
        malagasy: 'Ny fahasalamana no harena lehibe indrindra eto an-tany',
        french: 'La santé est la plus grande richesse sur terre',
        hint: 'vatana',
        explanationMg:
          'Tsy misy zava-dehibe azo tontosaina raha tsy salama ny vatana sy ny saina.',
        explanationFr:
          'Sans la santé du corps et de l’esprit, toute richesse matérielle reste vaine.',
      },
    ],
  },
  {
    levelNumber: 6,
    titleMg: 'Ohabolana sy Fomba Malagasy',
    titleFr: 'Proverbes et Coutumes',
    description: 'Ireo fehezanteny sy ohabolana feno fahendrena malagasy.',
    difficulty: 'EXPERT',
    passThreshold: 5,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy:
          'Aleo very tsikalakalam-bola toy izay very tsikalakalam-pihavanana',
        french: "Mieux vaut perdre de l'argent qu'un lien fraternel",
        hint: 'fihavanana',
        explanationMg:
          'Ambony lavitra noho ny vola sy ny harena ny fihavanana.',
        explanationFr:
          "L'amitié et la fraternité sont infiniment plus précieuses que l'argent.",
      },
      {
        orderIndex: 2,
        malagasy: 'Ny marina toy ny kofehy manify',
        french: 'La vérité est comme un fil ténu',
        hint: 'fahamarinana',
        explanationMg:
          'Tsy tapaka mandrakizay ny marina na dia miseho ho osa aza.',
        explanationFr:
          'La vérité semble fragile mais elle ne rompt jamais face au mensonge.',
      },
      {
        orderIndex: 3,
        malagasy: 'Aza manao fihavanam-bato raha mikodia mifanoto',
        french: "N'ayez pas une amitié comme deux pierres qui s'entrechoquent",
        hint: 'fifampitondrana',
        explanationMg:
          'Ny fihavanana dia tokony hitondra fiadanana fa tsy fifandonana.',
        explanationFr:
          "L'amitié véritable apaise les différends au lieu de créer des heurts.",
      },
      {
        orderIndex: 4,
        malagasy: 'Izay mahaditra ny ahitra mahazo ny omby',
        french: 'La patience mène au succès mérité',
        hint: 'faharetana',
        explanationMg:
          'Ny fikirizana sy ny faharetana no mitondra any amin’ny fandresena.',
        explanationFr:
          "La persévérance dans le travail permet d'atteindre les objectifs fixés.",
      },
      {
        orderIndex: 5,
        malagasy: 'Ny tsara fihaviana mahazo fitoerana',
        french: 'Celui qui se conduit bien est toujours bien accueilli',
        hint: 'fahaiza-miaina',
        explanationMg:
          'Ny fahaiza-miaina sy ny fanajana no manokatra varavarana rehetra.',
        explanationFr:
          'La politesse et la bienveillance assurent le respect partout.',
      },
      {
        orderIndex: 6,
        malagasy: 'Lasa ny vahiny mena maso',
        french: "Le feu ardent s'éteint et laisse place à la cendre",
        hint: 'ankamantatra poetika',
        explanationMg:
          'Sary an-tsaina malagasy milaza ny fiovana sy ny zava-mandalo.',
        explanationFr:
          "Image poétique traditionnelle évoquant le feu qui s'éteint et la cendre qui reste.",
      },
      {
        orderIndex: 7,
        malagasy: 'Mifankatiava toy ny rano sy ny vary',
        french: "Aimez-vous comme le riz et l'eau",
        hint: 'firaisana',
        explanationMg:
          'Faniriana fihavanana sy firaisan-tsaina tsy manam-petra.',
        explanationFr:
          'Bénédiction traditionnelle souhaitant une entente parfaite et durable.',
      },
      {
        orderIndex: 8,
        malagasy: 'Aza ny harena no katsahina voalohany',
        french: "Ne cherchez pas d'abord la richesse matérielle",
        hint: 'soatoavina',
        explanationMg:
          'Ny fanahy maha-olona sy ny fifanajana no mialoha ny vola.',
        explanationFr:
          "L'éthique et la générosité doivent toujours guider les actions.",
      },
      {
        orderIndex: 9,
        malagasy: "Ny firaisankina no herin'ny vahoaka",
        french: "L'union fait la force du peuple",
        hint: 'firenena',
        explanationMg: 'Raha miray saina ny rehetra dia mivoatra ny firenena.',
        explanationFr:
          "L'effort collectif partagé construit la prospérité commune.",
      },
      {
        orderIndex: 10,
        malagasy: 'Ny fihavanana no lova tsara indrindra',
        french: 'La fraternité est le plus bel héritage',
        hint: 'lova',
        explanationMg:
          'Ny fifandraisana mafy orina sy ny fifanampiana no mitoetra mandrakizay.',
        explanationFr:
          'Le lien fraternel durable vaut mieux que tout bien matériel transmis.',
      },
    ],
  },
  // =========================================================================
  // NIVEAU 7 — Proverbes & Citations Kanto (Citations & MalagasyItem en base)
  // =========================================================================
  {
    levelNumber: 7,
    titleMg: 'Ohabolana sy Tenin-drazana',
    titleFr: 'Proverbes & Citations Kanto',
    description:
      'Citations littéraires malgaches et proverbes authentiques tirés des collections Kanto.',
    difficulty: 'MEDIUM',
    passThreshold: 6,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: "Andrianiko ny teniko, ny an'ny hafa koa feheziko.",
        french:
          'Je tiens ma langue en souveraine estime, et je maîtrise aussi celles des autres.',
        hint: 'Fitiavana ny teny malagasy (Henri Rahaingoson)',
        explanationMg:
          'Teny manan-danja avy amin’i Henri Rahaingoson (Di...) mamporisika ny fanajana ny teny reny sy ny fianarana tenim-pirenena hafa.',
        explanationFr:
          'Célèbre maxime d’Henri Rahaingoson (Di...) célébrant la dignité de la langue malgache et l’ouverture aux autres langues.',
      },
      {
        orderIndex: 2,
        malagasy: 'Aza manao fitia mifono avona',
        french: "Ne mettez pas de l'orgueil dans votre amour.",
        hint: 'Fanetren-tena eo amin’ny fifankatiavana',
        explanationMg:
          'Ny fitiavana marina dia miaraka amin’ny fanetren-tena sy ny fahalemem-panahy fa tsy miavonavona.',
        explanationFr:
          'L’affection véritable exclut l’arrogance et s’exprime dans l’humilité et le respect mutuel.',
      },
      {
        orderIndex: 3,
        malagasy: "Tsy misy mafy tsy laitran'ny zoto",
        french: "À cœur vaillant rien d'impossible (tout cède à l'ardeur).",
        hint: 'Fahazotoana sy fikirizana',
        explanationMg:
          'Ny finiavana sy ny asa mafy mitohy dia mandresy izay rehetra heverina ho sarotra indrindra.',
        explanationFr:
          'Avec de la détermination et une ardeur constante, même les obstacles les plus durs cèdent.',
      },
      {
        orderIndex: 4,
        malagasy: 'Ny alina mitondra fisainana',
        french: 'La nuit apporte la réflexion.',
        hint: 'Fandinihana alohan’ny fanapahan-kevitra',
        explanationMg:
          'Ilaina ny maka fotoana hieritreretana lalina ao anatin’ny fahanginana mialoha ny hanapahana hevitra lehibe.',
        explanationFr:
          'Le recul nocturne et le calme aident à mûrir une décision sage avant d’agir.',
      },
      {
        orderIndex: 5,
        malagasy: 'Aza atao tery vay manta',
        french: 'Ne forcez pas les choses avant leur maturité.',
        hint: 'Faharetana sy fotoana mety',
        explanationMg:
          'Tsy tokony hanery zavatra tsy mbola masaka na tsy mbola tonga amin’ny fotoanany.',
        explanationFr:
          'Il faut respecter le temps nécessaire à chaque chose plutôt que de précipiter ce qui n’est pas prêt.',
      },
      {
        orderIndex: 6,
        malagasy: 'Aza manao masaka atakalo manta',
        french: "N'échangez pas ce qui est mûr contre ce qui est cru.",
        hint: 'Fahaiza-mandanjalanja ny soa efa azo',
        explanationMg:
          'Fampitandremana tsy hamoy ny zavatra efa tsara sy azo antoka mba hanoloana azy amin’ny tsy mbola matotra.',
        explanationFr:
          'Mise en garde contre le fait de sacrifier un acquis sûr pour une promesse encore incertaine.',
      },
      {
        orderIndex: 7,
        malagasy: 'Ny vola toy ny vahiny, tonga anio, lasa rahampitso.',
        french:
          "L'argent est comme un visiteur : il arrive aujourd'hui et demain il repart.",
        hint: 'Harena mandalo tsy maharitra',
        explanationMg:
          'Mampianatra fahaiza-mitantana sy tsy hiantehitra be loatra amin’ny vola mandalo ihany.',
        explanationFr:
          'Invite à la prudence financière et à ne pas fonder toute sa sécurité sur la seule richesse matérielle.',
      },
      {
        orderIndex: 8,
        malagasy: 'Aleo mandà tsy handeha toy izay hanaiky tsy ho lasa',
        french: "Il vaut mieux refuser d'aller que dire oui et ne pas agir.",
        hint: 'Tenim-pahamarinana sy fahavononana',
        explanationMg:
          'Aleo milaza mazava izay tsy ho vita toy izay manome toky poakaty tsy tanterahina.',
        explanationFr:
          'La sincérité dans le refus vaut mieux qu’une promesse non tenue.',
      },
      {
        orderIndex: 9,
        malagasy: 'Ny tongo-karena tsy mba votra',
        french: 'Les pas vers la prospérité ne doivent jamais reculer.',
        hint: 'Fandrosoana tsy mihemotra',
        explanationMg:
          'Famporisihana hanohy hatrany ny fiezahana sy tsy hihemotra rehefa mikatsaka fandrosoana.',
        explanationFr:
          'Encourage la constance dans l’effort et l’élan vers la prospérité sans céder au découragement.',
      },
      {
        orderIndex: 10,
        malagasy:
          "Ny teny sy ny sain'ny firenena iray dia mifaningotra aina hatrany.",
        french:
          "La langue et l'esprit d'une nation ont leurs vies intimement entrelacées.",
        hint: 'Randja Zanamihoatra, ny fiteny sy ny saina',
        explanationMg:
          'Fehezantenin’i Randja Zanamihoatra mampifamatotra ny teny malagasy sy ny fanahin’ny firenena.',
        explanationFr:
          'Pensée de Randja Zanamihoatra soulignant le lien vital entre la langue d’un peuple et son identité profonde.',
      },
    ],
  },
  // =========================================================================
  // NIVEAU 8 — Langue Vivante & Raki-teny (Cours Apprendre & RakiTenyWord)
  // =========================================================================
  {
    levelNumber: 8,
    titleMg: 'Teny Velona sy Raki-teny',
    titleFr: 'Langue Vivante & Raki-teny',
    description:
      'Phrases authentiques issues des fiches Raki-teny et des leçons de malgache Kanto.',
    difficulty: 'MEDIUM',
    passThreshold: 6,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy: 'Hajao ny ambioka fa io no antoky ny vokatra.',
        french:
          'Préservez le grain de semence, car il est le garant de la récolte.',
        hint: 'Voa tehirizina ho amin’ny taona manaraka',
        explanationMg:
          'Ao amin’ny Raki-teny Kanto, ny « ambioka » dia ny voa velona sy sarobidy tehirizina ho an’ny fafy ho avy.',
        explanationFr:
          'Dans le Raki-teny de Kanto, « ambioka » désigne la semence précieuse préservée pour garantir les récoltes futures.',
      },
      {
        orderIndex: 2,
        malagasy:
          'Mianara tsara sany mbola manam-potoana sy fahatanorana ianao.',
        french:
          'Étudie bien tandis que tu disposes encore de temps et de jeunesse.',
        hint: 'Dieny mbola misy ny fotoana',
        explanationMg:
          'Ny teny « sany » dia midika hoe mandritra ny fotoana mbola misy na dieny mbola.',
        explanationFr:
          'Le mot « sany » signifie « tant que », « tandis qu’il est encore temps ».',
      },
      {
        orderIndex: 3,
        malagasy:
          "Mamy ny tafasiry rehefa mivory ny fianakaviana amin'ny hariva.",
        french:
          'Douce est la causerie lorsque la famille se rassemble le soir.',
        hint: 'Fifampiresahana milamina am-pirahalahiana',
        explanationMg:
          'Ny « tafasiry » dia resaka milamina sy mafana eo anivon’ny fianakaviana na ny mpinamana.',
        explanationFr:
          'Le mot « tafasiry » évoque une conversation chaleureuse et sereine au sein de la famille ou des intimes.',
      },
      {
        orderIndex: 4,
        malagasy: "Fahendrena lehibe ny mahalala onony amin'ny fitenenana.",
        french:
          'C’est une grande sagesse que de garder la juste mesure en parlant.',
        hint: 'Fahalalana ny fetra antonony',
        explanationMg:
          'Ny « onony » dia ny fahaizana mifehy tena sy mijanona eo amin’ny fetra antonony.',
        explanationFr:
          '« Onony » désigne la tempérance, la modération et le sens de la juste mesure.',
      },
      {
        orderIndex: 5,
        malagasy: "Ravoravo ny mponina tamin'ny fahatongavan'ny rano madio.",
        french:
          "Les habitants étaient remplis de joie à l'arrivée de l'eau potable.",
        hint: 'Hafaliana lalina sy miramirana',
        explanationMg:
          'Ny « ravoravo » dia milaza olona feno hafaliana lalina sy miramirana tsy misy ahiahy.',
        explanationFr:
          '« Ravoravo » exprime une joie sereine, radieuse et communicative.',
      },
      {
        orderIndex: 6,
        malagasy: "Anisan'ny fihetseham-po lalina ny embona ny tanindrazana.",
        french:
          'La nostalgie de la terre des ancêtres est une émotion profonde.',
        hint: 'Fanimaniana mamelovelo ao am-po',
        explanationMg:
          'Ny « embona » dia fahatsiarovana amim-pitiavana sy alahelo malefaka ny tany niaviana na ny havana lavitra.',
        explanationFr:
          'Dans le Raki-teny, « embona » décrit une nostalgie tendre et mélancolique envers l’être aimé ou le pays natal.',
      },
      {
        orderIndex: 7,
        malagasy: 'Ny fahaizana mihaino no fahendrena fa tsy kindriandrina.',
        french: 'Savoir écouter est sagesse, non pas témérité arrogante.',
        hint: 'Fanajana sy fahalalam-pomba',
        explanationMg:
          'Ny « kindriandrina » dia fihetsika fahasahiana diso toerana sy fandikana fahalalam-pomba.',
        explanationFr:
          '« Kindriandrina » désigne une arrogance frivole ou une bravade irrespectueuse envers les aînés.',
      },
      {
        orderIndex: 8,
        malagasy:
          "Tamin'ny alalan'ny angaredona no nahavitan'ny fokonolona ny fefiloha.",
        french:
          "C'est grâce à l'effort collectif que le village acheva la digue.",
        hint: 'Asa iombonana miray hery',
        explanationMg:
          'Ny « angaredona » dia ny fiaraha-mientana sy hery iray amin’ny asa iombonana.',
        explanationFr:
          'Dans le Raki-teny, « angaredona » exprime un effort collectif intense et unanime.',
      },
      {
        orderIndex: 9,
        malagasy:
          'Manao ahoana tompoko, azafady aiza ny lalana mankany an-tsena?',
        french: 'Bonjour, excusez-moi, quel est le chemin vers le marché ?',
        hint: 'Fiarahabana sy fanontaniana lalana',
        explanationMg:
          'Fehezanteny fototra avy amin’ny lesona fiarahabana sy fametrahana fanontaniana.',
        explanationFr:
          'Expression courante issue des cours Kanto combinant salutation respectueuse et demande d’itinéraire.',
      },
      {
        orderIndex: 10,
        malagasy: 'Tonga soa eto an-tanàna ianareo ry havana malala.',
        french: 'Soyez les bienvenus dans le village, chers parents et amis.',
        hint: 'Fandraisana vahiny am-pitiavana',
        explanationMg:
          'Fiteny malagasy mahazatra hanehoana fandraisana mafana sy fihavanana.',
        explanationFr:
          'Formule d’hospitalité chaleureuse tirée des cours de bienvenue de Kanto.',
      },
    ],
  },
  // =========================================================================
  // NIVEAU 9 — Patrimoine, Régions & Nature (Heritage V2, Blasons & Emblèmes)
  // =========================================================================
  {
    levelNumber: 9,
    titleMg: 'Vakoka, Faritra sy Zavaboary',
    titleFr: 'Patrimoine, Régions & Nature',
    description:
      'Régions, sites classés UNESCO, espèces endémiques et symboles nationaux de Kanto.',
    difficulty: 'HARD',
    passThreshold: 6,
    totalSentences: 10,
    sentences: [
      {
        orderIndex: 1,
        malagasy:
          "Ny Ravinala dia zavamaniry kanto mampalaza an'i Madagasikara.",
        french:
          "L'arbre du voyageur est une plante emblématique qui illustre Madagascar.",
        hint: 'Hazan’ny mpandeha mitahiry rano',
        explanationMg:
          'Ny Ravinala (Ravenala madagascariensis) dia mariky ny fampiantranoana sy ny faritra malagasy.',
        explanationFr:
          'Le Ravinala (Ravenala madagascariensis), dont la base retient l’eau de pluie, est un emblème végétal de Madagascar.',
      },
      {
        orderIndex: 2,
        malagasy: 'Ny Renala na baobaba dia maniry any Menabe.',
        french: 'Le baobab, mère de la forêt, pousse dans le Menabe.',
        hint: 'Ala malaza any Morondava',
        explanationMg:
          'Misy karazany enina tsy fahita afa-tsy eto Madagasikara amin’ireo baobaba valo eran-tany.',
        explanationFr:
          'Six des huit espèces mondiales de baobabs sont strictement endémiques à Madagascar, notamment près de Morondava.',
      },
      {
        orderIndex: 3,
        malagasy: 'Ny Maki Catta dia biby tsy fahita afa-tsy eto Madagasikara.',
        french: 'Le lémurien Maki Catta est un animal exclusif à Madagascar.',
        hint: 'Gidro manana rambo fotsy sy mainty',
        explanationMg:
          'Ny Maki Catta (Lemur catta) dia biby mampiavaka ny zavaboarin’ny faritra atsimo.',
        explanationFr:
          'Le Maki Catta (Lemur catta) est un lémurien protégé et 100 % endémique de la Grande Île.',
      },
      {
        orderIndex: 4,
        malagasy: 'Ny sainam-pirenena malagasy dia fotsy, mena ary maitso.',
        french: 'Le drapeau national malgache est blanc, rouge et vert.',
        hint: 'Saina nolaniana ny 14 oktobra 1958',
        explanationMg:
          'Nolaniana tamin’ny 14 oktobra 1958 ny sainam-pirenena ahitana loko fotsy, mena ary maitso.',
        explanationFr:
          'Adopté le 14 octobre 1958 et inscrit à l’article 4 de la Constitution de 2010.',
      },
      {
        orderIndex: 5,
        malagasy:
          'Fitiavana, Tanindrazana, Fandrosoana no teny filamatry ny Repoblika.',
        french:
          'Amour, Patrie, Progrès est la devise nationale de la République.',
        hint: 'Teny filamatra ao amin’ny Repoblika fahaefatra',
        explanationMg:
          'Io no teny filamatra ofisialin’ny Repoblikan’i Madagasikara araka ny Lalàmpanorenana.',
        explanationFr:
          'Devise officielle de la IVe République inscrite aux côtés des armoiries et du sceau de l’État.',
      },
      {
        orderIndex: 6,
        malagasy: "Ny vohitra masin'i Ambohimanga dia vakoka arovan'ny UNESCO.",
        french:
          "La colline sacrée d'Ambohimanga est un patrimoine protégé par l'UNESCO.",
        hint: 'Natao vakoka iraisam-pirenena tamin’ny 2001',
        explanationMg:
          'Vohitra manan-tantara eo avaratra atsinanan’Antananarivo, nambara ho vakoka UNESCO tamin’ny 2001.',
        explanationFr:
          'Inscrite au patrimoine mondial de l’UNESCO en 2001, Ambohimanga abrite le palais Mahandrihono et les bassins royaux.',
      },
      {
        orderIndex: 7,
        malagasy: "Ny Tsingy de Bemaraha dia ao amin'ny faritra Melaky.",
        french: 'Les Tsingy de Bemaraha se trouvent dans la région Melaky.',
        hint: 'Vatolampy maranitra any andrefana',
        explanationMg:
          'Nosoratana tao amin’ny UNESCO tamin’ny 1990 ary tafiditra amin’ny alan’Andrefana ny Tsingy de Bemaraha.',
        explanationFr:
          'Massif calcaire inscrit à l’UNESCO en 1990, élargi en 2023 dans « Les forêts sèches de l’Andrefana ».',
      },
      {
        orderIndex: 8,
        malagasy:
          "Ny hazo kanto Zafimaniry dia mampalaza ny faritra Amoron'i Mania.",
        french:
          "La sculpture sur bois Zafimaniry illustre la région Amoron'i Mania.",
        hint: 'Asan-tanana eken’ny UNESCO manodidina an’Ambositra',
        explanationMg:
          'Ny taohazo Zafimaniry manodidina an’Ambositra dia eken’ny UNESCO ho vakoka ara-kolontsaina tsy azo tsapain-tanana.',
        explanationFr:
          'Le savoir-faire de marqueterie et sculpture Zafimaniry est inscrit au patrimoine immatériel de l’UNESCO.',
      },
      {
        orderIndex: 9,
        malagasy: "Ny farihy Itasy no tantaran'i Ranoro sy i Rapeto.",
        french:
          'Le lac Itasy abrite les récits légendaires de Ranoro et Rapeto.',
        hint: 'Faritra kely indrindra manana tantara fahiny',
        explanationMg:
          'Ny faritra Itasy no mampifamatotra ireo angano malaza momba an’i Rapeto sy Ranoro.',
        explanationFr:
          'La région Itasy, la plus petite de Madagascar, associe paysages volcaniques et récits fondateurs de Ranoro et Rapeto.',
      },
      {
        orderIndex: 10,
        malagasy: 'Ny fitiavanay anao tsy miala fa ho anao doria.',
        french:
          'Notre amour pour toi ne s’efface jamais mais demeure tien pour toujours.',
        hint: 'Tononkalon’ny hiram-pirenena (Pasteur Rahajason)',
        explanationMg:
          'Andininy malaza ao amin’ny « Ry Tanindrazanay malala ô » nosoratan’i Pasteur Rahajason.',
        explanationFr:
          'Vers célèbres de l’hymne national « Ry Tanindrazanay malala ô », écrits par le pasteur Rahajason (musique de Norbert Raharisoa, 1959).',
      },
    ],
  },
];
