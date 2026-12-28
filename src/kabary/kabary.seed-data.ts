export interface KabarySeedStepData {
  stepNumber: number;
  stepNameMg: string;
  stepNameFr: string;
  explanationMg?: string | null;
  explanationFr?: string | null;
  textMg: string;
  textFr: string;
}

export interface KabarySeedEntry {
  id: string;
  title: string;
  titleFr: string;
  subtitle?: string | null;
  subtitleFr?: string | null;
  occasion: string;
  occasionFr?: string | null;
  speakerRoleMg?: string | null;
  speakerRoleFr?: string | null;
  recipientRoleMg?: string | null;
  recipientRoleFr?: string | null;
  region?: string | null;
  illustration?: string | null;
  isFeatured?: boolean;
  concludingProverbMg?: string | null;
  concludingProverbFr?: string | null;
  etiquetteNotesMg?: string | null;
  etiquetteNotesFr?: string | null;
  steps: KabarySeedStepData[];
}

const DEFAULT_KABARY_ILLUSTRATION =
  'https://res.cloudinary.com/dhe585mze/image/upload/v1752952347/Photoroom-20250719_204052441_vlyahm.png';

/**
 * Corpus officiel initial réunissant les grands genres de l'art oratoire malgache :
 * Kabary (Hautes Terres / national) et Rasavolagna (côte Est & Nord-Est).
 */
export const KABARY_RASAVOLAGNA_SEED: KabarySeedEntry[] = [
  {
    id: 'KABARY-001',
    title: 'Kabary am-panambadiana : Fangatahana',
    titleFr: 'Discours de fiançailles et demande en mariage',
    subtitle: 'Ny fomba fiteny rehefa mangataka ny ampakarina',
    subtitleFr: 'Le discours traditionnel pour demander la main de la mariée',
    occasion: 'Fampakaram-bady',
    occasionFr: 'Mariage traditionnel / Fiançailles',
    speakerRoleMg: "Mpandahateny avy amin'ny tovolahy (Mpangataka)",
    speakerRoleFr: 'Orateur de la famille du marié',
    recipientRoleMg: "Fianakavian'ny ampakarina",
    recipientRoleFr: 'Famille de la mariée',
    region: 'Imerina / Afovoan-tany',
    illustration: DEFAULT_KABARY_ILLUSTRATION,
    isFeatured: true,
    concludingProverbMg:
      'Ny firaisankina no hery, ary ny fihavanana no lova sarobidy indrindra.',
    concludingProverbFr:
      "L'union fait la force, et la fraternité (Fihavanana) est le plus précieux des héritages.",
    etiquetteNotesMg:
      'Aoka ho tony ny fitenenana, aza mihoa-pefy, ary mitafia lamba landy na fitafiana mendrika fomban-drazana.',
    etiquetteNotesFr:
      "Parlez d'une voix posée et respectueuse, évitez toute précipitation et portez le lamba traditionnel.",
    steps: [
      {
        stepNumber: 1,
        stepNameMg: 'Fialan-tsiny am-bava',
        stepNameFr: 'Les excuses préliminaires (Fialan-tsiny)',
        explanationMg:
          "Fomba fanao alohan'ny handraisana fitenenana mba hanajana ireo zoky sy olobe eo an-toerana.",
        explanationFr:
          'Étape rituelle obligatoire pour demander humblement la permission de parler devant les aînés et les dignitaires.',
        textMg:
          "Mialon-tsiny tompoko, miala tsiny eo anatrehan'Andriamanitra Andriananahary, miala tsiny eo anatrehan'ny Razana nitarika ny aina, ary miala tsiny eo anatrehan'ny masoandro amam-bolana.\n\nTsy ny fahaizana mandaha-teny loatra akory no hitsanganako eto anivonareo Ray aman-dReny sy Olobe, fa ny adidy sy ny teny napetraka no mahatonga ahy hisolo vava ny fianakaviana.",
        textFr:
          "Je présente mes plus humbles excuses, devant le Créateur, devant les Ancêtres bienveillants et devant cette honorable assemblée.\n\nCe n'est point par vanité ou par maîtrise oratoire que je me tiens devant vous chers aînés, mais pour porter fidèlement la voix et le devoir de notre famille.",
      },
      {
        stepNumber: 2,
        stepNameMg: 'Arahaba sy Tsodrano',
        stepNameFr: 'Salutations et bénédictions solennelles',
        explanationMg: 'Fiarahabana ny mpanatrika sy fanomezana hasina ny toerana.',
        explanationFr:
          'Salutations chaleureuses accordées à chaque membre et invocation des bénédictions.',
        textMg:
          'Manolotra ny arahaba manokan-tena ho anareo Ray aman-dReny niteraka, ny Havana manodidina, ary ny Fiaraha-monina rehetra vory eto anio.\n\nHo salama anie ny vatanareo, ho lava andro iainana, ary hahita fahombiazana amin’izay rehetra kasaina.',
        textFr:
          'Nous adressons nos salutations respectueuses aux parents, à la parentèle réunie et à toute la communauté présente ce jour.\n\nQue la santé, la longévité et la prospérité accompagnent tous vos projets.',
      },
      {
        stepNumber: 3,
        stepNameMg: "Ny Votoatin'ny Kabary (Fangatahana)",
        stepNameFr: 'Le cœur du discours (La demande en mariage)',
        explanationMg:
          "Famelabelarana ny anton-dian'ny fianakaviana sy fiderana ny soa toavina ananan'ilay tovovavy.",
        explanationFr:
          "Exposé du motif de la visite : célébrer l'amour et demander formellement l'union.",
        textMg:
          "Ny anton-dia tompoko dia tsy inona fa nahita rano madio teto an-tanànanareo ny zanakay ka maniry hisotro ; nahita voninkazo kanto ka maniry hioty.\n\nTonga izahay manatona anareo am-panajana, maniry ny hikambanan'ny fianakaviantsika roa tonta ho iray, toy ny rano sy vary : an-tsaha tsy mifandao, an-tanàna tsy mifandao.",
        textFr:
          "La raison de notre venue, vénérables aînés, est simple : notre fils a trouvé une source d'eau pure dans votre demeure et souhaite s'y abreuver ; il a aperçu une fleur rare et désire en prendre soin.\n\nNous venons à vous avec humilité, désireux d'unir nos deux familles pour ne former qu'une seule entité, à l'image du riz et de l'eau : inséparables aux champs comme au village.",
      },
      {
        stepNumber: 4,
        stepNameMg: 'Fisaorana sy Famaranana',
        stepNameFr: 'Remerciements et conclusion',
        explanationMg:
          "Famaranana amin'ny teny mamy sy fanolorana ny feo ho an'ny ankilany.",
        explanationFr: 'Clôture chaleureuse en passant la parole aux hôtes.',
        textMg:
          "Misaotra betsaka tompoko tamin'ny fandraisana am-pitiavana sy am-panajana. Mametraka ny teny eo am-pelatananareo izahay, ary manome toerana ny valin-teny feno fahendrena avy aminareo.",
        textFr:
          'Nous vous remercions infiniment pour cet accueil chaleureux et bienveillant. Nous remettons nos paroles entre vos mains bienveillantes et attendons avec déférence votre sage réponse.',
      },
    ],
  },
  {
    id: 'KABARY-002',
    title: "Kabary fisaorana amin'ny fotoam-pifaliana",
    titleFr: "Discours de remerciement lors d'une célébration",
    subtitle: 'Fanehoana fankasitrahana ny vahiny sy ny mpanampy',
    subtitleFr: 'Expression de gratitude envers les invités et bienfaiteurs',
    occasion: 'Fisaorana / Fety',
    occasionFr: 'Célébration / Fête familiale',
    speakerRoleMg: 'Tompon-draharaha (Ray aman-dReny)',
    speakerRoleFr: 'Maître de maison / Parents',
    recipientRoleMg: 'Ireo Vahiny rehetra tonga nanome voninahitra',
    recipientRoleFr: 'Tous les invités et convives',
    region: 'Madagasikara iray manontolo',
    illustration: DEFAULT_KABARY_ILLUSTRATION,
    isFeatured: true,
    concludingProverbMg:
      'Ny fisaorana toy ny volamena : tsy lany latsa-bidy, mampifaly ny fo.',
    concludingProverbFr:
      "La gratitude est comme l'or : elle ne perd jamais de sa valeur et réjouit le cœur.",
    etiquetteNotesMg:
      'Aoka haseho amin’ny endrika mitsiky sy feno hafaliana ny fisaorana.',
    etiquetteNotesFr:
      'Adressez vos remerciements avec un visage souriant et une bienveillance communicative.',
    steps: [
      {
        stepNumber: 1,
        stepNameMg: "Fisaorana an'Andriamanitra",
        stepNameFr: 'Gratitude envers le Créateur',
        explanationMg: 'Fanomezana voninahitra ny Tompo noho ny andro tsara.',
        explanationFr:
          "Rendre grâce pour la tenue de l'événement et la météo favorable.",
        textMg:
          "Dera sy laza no atolotra an'Andriamanitra Andriananahary, nahatontosa izao andro manan-tantara izao tao anatin'ny fiadanana sy ny fifaliana.",
        textFr:
          "Louange et gloire au Créateur, qui a permis la pleine réussite de cette journée mémorable dans la paix et l'allégresse.",
      },
      {
        stepNumber: 2,
        stepNameMg: 'Fisaorana ireo Vahiny',
        stepNameFr: 'Remerciements chaleureux aux invités',
        explanationMg: 'Fankasitrahana ny ezaka sy ny fanatrehana.',
        explanationFr:
          "Témoignage de reconnaissance pour la présence et l'honneur accordé.",
        textMg:
          'Misaotra anareo havana sy sakaiza tonga maro namaly ny antso. Ny fahatongavanareo no nanome haja sy hasina ity lanonana ity.\n\nIzay nandrava fotoana, izay nanao sorona ny harerahana, dia mankasitraka indrindra tompoko.',
        textFr:
          'Merci à vous chers parents et amis venus si nombreux à notre invitation. Votre présence donne tout son éclat et son honneur à cette fête.\n\nÀ tous ceux qui ont aménagé leur emploi du temps et bravé la fatigue, nous disons du fond du cœur merci.',
      },
      {
        stepNumber: 3,
        stepNameMg: 'Tsodrano sy Faran-teny',
        stepNameFr: 'Bénédiction et vœux de retour',
        explanationMg: "Firariantsoa ho an'ny fodian'ny rehetra.",
        explanationFr: 'Vœux de bon retour en sécurité dans chaque foyer.',
        textMg:
          "Mandra-pihaona amin'ny manaraka tompoko, ho soa aman-tsara anie ny fodian'ny tsirairay any amin'ny tokatranony avy.",
        textFr:
          'Dans l’attente de nos prochaines retrouvailles, que chacun rentre en toute quiétude et bénédiction dans son foyer.',
      },
    ],
  },
  {
    id: 'KABARY-003',
    title: 'Rasavôlagna fanolorana : Fandraisana vahiny any Atsinanana',
    titleFr: "Rasavolagna de présentation et d'accueil (Côte Est)",
    subtitle: 'Haikanto am-bava Betsimisaraka hanolorana hasina sy fandraisana vahiny',
    subtitleFr:
      'Art oratoire traditionnel oriental (Rasavolagna fanolorana) pour accueillir les hôtes',
    occasion: 'Rasavolagna fanolorana',
    occasionFr: 'Rasavolagna — Présentation & Accueil',
    speakerRoleMg: 'Tangalamena na Mpitarika Rasavôlagna',
    speakerRoleFr: 'Aîné coutumier (Tangalamena) ou orateur',
    recipientRoleMg: 'Ireo Vahiny sy Zoky olobe tonga mamangy',
    recipientRoleFr: 'Hôtes de marque et assemblée du village',
    region: 'Betsimisaraka / Atsinanana & Analanjirofo',
    illustration: DEFAULT_KABARY_ILLUSTRATION,
    isFeatured: true,
    concludingProverbMg:
      'Volagna tsara lahatra mahavory olona, fihavanana maharitra mandrakizay.',
    concludingProverbFr:
      'Une parole bien agencée rassemble les cœurs et rend le Fihavanana durable.',
    etiquetteNotesMg:
      "Amin'ny Rasavôlagna any Atsinanana dia mirindra am-panajana ny feo, miaraka amin'ny fihainoana ny Tangalamena sy ny fanajana ny fomban-tany.",
    etiquetteNotesFr:
      "Dans le Rasavolagna de la côte Est, l'écoute attentive des Tangalamena et le respect strict du protocole d'hospitalité priment.",
    steps: [
      {
        stepNumber: 1,
        stepNameMg: 'Azafady sy Antson-dRazana',
        stepNameFr: "Demande d'autorisation et invocation ancestrale",
        explanationMg:
          'Fanolorana ny azafady amin’i Zagnahary, ireo Razana ary ny Tangalamena mialoha ny handraisana volagna.',
        explanationFr:
          "Avant toute prise de parole en Rasavolagna, l'orateur demande la permission au Créateur (Zagnahary), aux ancêtres et aux anciens présents.",
        textMg:
          "Azafady Zagnahary, azafady ireo Razana niandohana, azafady ry Tangalamena sy Ray aman-dReny mitazona ny fomba.\n\nTsy misandratra ambony tsy akory ny tena raha mandray ny volagna eto anivon'ny trano, fa manatanteraka ny anjara sy ny fihavanana nolovaina tamin'ny Ntaolo.",
        textFr:
          "Avec votre permission, Zagnahary Créateur, avec votre permission vénérés Ancêtres, et avec le respect dû aux Tangalamena et aînés gardiens de la coutume.\n\nSi je prends la parole dans cette assemblée, ce n'est point par orgueil, mais pour honorer le devoir d'hospitalité et de fraternité transmis par nos anciens.",
      },
      {
        stepNumber: 2,
        stepNameMg: 'Fiarahabana (« Akory aby anareo ! »)',
        stepNameFr: 'Salutations côtières et vœux de paix',
        explanationMg:
          "Fiarahabana amin'ny teny malefaka any Atsinanana ho an'ireo vahiny tonga namakivaky ny tany sy ny rano.",
        explanationFr:
          'Accueil chaleureux dans le parler oriental, saluant le trajet accompli par les invités.',
        textMg:
          'Akory aby anareo vahiny manan-kaja sy havana tonga avy lavitra ! Mirary ny fahasalamana sy ny fiadanana ho anareo izahay.\n\nNa lavidavitra aza ny lalana nizorana, ny fo mitady fihavanana dia mahita toerana mandray am-pitiavana foana eto aminay.',
        textFr:
          'Comment allez-vous, honorables invités et parents venus de loin ! Nous vous souhaitons santé et paix.\n\nMême lorsque la route est longue, un cœur qui recherche le Fihavanana trouve toujours chez nous une demeure accueillante.',
      },
      {
        stepNumber: 3,
        stepNameMg: 'Fanolorana sy Fampifanatonana',
        stepNameFr: "Présentation de l'offrande d'honneur",
        explanationMg:
          "Fanambarana ny antony nandraisana ary fanolorana ny tolotra mariky ny fifanajana.",
        explanationFr:
          "Exposé de la raison de la rencontre et présentation symbolique de l'offrande d'accueil.",
        textMg:
          'Indro atolotra anareo am-pifaliana ny fandraisana mendrika ny vahiny, mariky ny fo madio tsy misy olakolaka.\n\nRaha ny vary sy ny rano iaraha-misotro no mamelona ny vatana, ny volagna tsara lahatra sy ny fifanajana kosa no mamelona ny fihavanana.',
        textFr:
          "Voici ce que nous vous présentons dans la joie pour honorer votre visite, en signe d'un cœur pur et sans détour.\n\nSi le partage du repas nourrit le corps, les paroles bien ordonnées du Rasavolagna et le respect mutuel nourrissent le lien fraternel.",
      },
      {
        stepNumber: 4,
        stepNameMg: 'Tsodrano sy Fanolorana ny feo',
        stepNameFr: 'Bénédiction et passage de la parole',
        explanationMg:
          "Famaranana amin'ny tsodrano sy fanomezana fitenenana ho an'ny vahiny hamaly.",
        explanationFr:
          'Clôture du discours par une bénédiction (Tsodrano) avant de laisser répondre l’orateur des visiteurs.',
        textMg:
          'Dia mahasoava, mahatsarà ary ho tafita soa amin’izay rehetra atao isika rehetra. Atolotray anareo ankehitriny ny valin-teny sy ny anjara volagna.',
        textFr:
          'Que la prospérité, la paix et la réussite nous accompagnent tous. Nous vous confions à présent la parole pour votre réponse.',
      },
    ],
  },
  {
    id: 'KABARY-004',
    title: "Rasavôlagna fisaorana amin'ny Tsaboraha",
    titleFr: "Rasavolagna de gratitude lors d'une cérémonie Tsaboraha",
    subtitle:
      "Tenim-pankasitrahana sy tsodrano eo anatrehan'ny fokonolona sy ny Tangalamena",
    subtitleFr:
      'Discours rituel de remerciement communautaire dans la tradition Betsimisaraka et Sihanaka',
    occasion: 'Rasavolagna fisaorana (Tsaboraha)',
    occasionFr: 'Rasavolagna — Gratitude & Tsaboraha',
    speakerRoleMg: "Tangalamena na Solontenan'ny Fianakaviana",
    speakerRoleFr: 'Tangalamena ou porte-parole familial',
    recipientRoleMg: 'Ny Fokonolona, ny Havana ary ny Mpiara-monina',
    recipientRoleFr: 'Communauté villageoise, parents et alliés',
    region: 'Betsimisaraka & Sihanaka',
    illustration: DEFAULT_KABARY_ILLUSTRATION,
    isFeatured: true,
    concludingProverbMg:
      'Tsy misy mahavita tena irery fa ny firaisan-kina no mampandroso.',
    concludingProverbFr:
      "Nul ne réussit seul ; c'est l'entraide communautaire qui bâtit la prospérité.",
    etiquetteNotesMg:
      "Amin'ny Tsaboraha, ny Rasavôlagna fisaorana dia atao am-pahendrena rehefa vita ny lanonana sy ny fiaraha-misakafo.",
    etiquetteNotesFr:
      "Lors d'un Tsaboraha, le Rasavolagna de remerciement est prononcé avec solennité à l'issue des rites principaux et du repas partagé.",
    steps: [
      {
        stepNumber: 1,
        stepNameMg: "Joro sy Fisaorana an'i Zagnahary",
        stepNameFr: 'Action de grâce envers Zagnahary et les Ancêtres',
        explanationMg:
          'Fanambarana fa vita soa aman-tsara ny fotoana lehibe niarahana.',
        explanationFr:
          'Ouverture rituelle rendant grâce pour le bon déroulement de la cérémonie coutumière.',
        textMg:
          "Misaotra an'i Zagnahary nahary tany sy lanitra, ary mankasitraka ireo Razana nitahy ka nahavitana izao Tsaboraha izao tao anatin'ny filaminana sy ny firaisankina.",
        textFr:
          "Nous rendons grâce à Zagnahary, créateur du ciel et de la terre, et honorons nos Ancêtres grâce auxquels cette cérémonie du Tsaboraha s'est déroulée dans l'harmonie et la concorde.",
      },
      {
        stepNumber: 2,
        stepNameMg: 'Fisaorana ny Tangalamena sy ny Fokonolona',
        stepNameFr: 'Reconnaissance envers les aînés et la communauté',
        explanationMg:
          "Fisaorana manokana ireo niara-nientana sy nanampy tamin'ny fanomanana.",
        explanationFr:
          'Remerciement appuyé à tous ceux qui ont contribué par leur présence, leurs conseils et leur soutien.',
        textMg:
          "Tsy ho vitan'ny olona iray ny raharaha toy izao raha tsy teo ny tanana nifandray sy ny fo nitambatra.\n\nMankasitraka indrindra ny Tangalamena nitari-dalana, ireo zoky olobe, ireo tanora niasa mafy, ary ianareo rehetra tonga nanome voninahitra ity fotoana ity.",
        textFr:
          "Une telle assemblée n'aurait pu s'accomplir par un seul homme sans vos mains unies et vos cœurs solidaires.\n\nToute notre gratitude aux Tangalamena qui nous ont guidés, aux aînés, aux jeunes qui se sont dévoués, et à chacun d'entre vous qui a honoré ce rassemblement.",
      },
      {
        stepNumber: 3,
        stepNameMg: 'Tsodrano sy Firariantsoa',
        stepNameFr: 'Bénédiction finale (Tsodrano)',
        explanationMg:
          'Fizarana tsodrano mba ho salama sy hiroborobo ny mpandray anjara tsirairay.',
        explanationFr:
          'Vœux rituels de santé, de récoltes abondantes et de protection mutuelle.',
        textMg:
          "Ho tahian'i Zagnahary anie ny tanànantsika, ho vokatra ny voly, ho salama ny ankizy sy ny lehibe, ary hitombo hatrany ny fihavanantsika tsy ho rava.",
        textFr:
          'Que Zagnahary bénisse nos villages, que les récoltes soient fécondes, que petits et grands demeurent en santé et que notre solidarité grandisse à jamais.',
      },
    ],
  },
  {
    id: 'KABARY-005',
    title: 'Rasavôlagna fangatahana vady (Fomba Betsimisaraka)',
    titleFr: 'Rasavolagna de demande en mariage (Tradition côtière)',
    subtitle:
      "Ny lahavolana fanao amin'ny fanambarana ny fikasan'ny fianakaviana roa tonta",
    subtitleFr:
      "Discours d'alliance familiale selon l'art oratoire de la côte Est",
    occasion: 'Rasavolagna / Fampakaram-bady',
    occasionFr: 'Rasavolagna — Alliance & Mariage',
    speakerRoleMg: "Mpitarika Rasavôlagna avy amin'ny lahy",
    speakerRoleFr: 'Orateur envoyé par la famille du fiancé',
    recipientRoleMg: "Ray aman-dReny sy Fianakavian'ny zazavavy",
    recipientRoleFr: 'Parents et famille élargie de la fiancée',
    region: 'Côte Est (Betsimisaraka)',
    illustration: DEFAULT_KABARY_ILLUSTRATION,
    isFeatured: false,
    concludingProverbMg:
      'Ny fianakaviana roa mikambana toy ny rano sy ny sira : tsy misaraka fa mifameno.',
    concludingProverbFr:
      "Deux familles unies sont comme l'eau et le sel : elles ne s'opposent pas mais se complètent.",
    etiquetteNotesMg:
      "Tandremo ny fomba fiteny malefaka sy ny fanajana ireo zokibe eo amin'ny lafiny roa.",
    etiquetteNotesFr:
      "Veillez à employer un ton respectueux envers les aînés des deux familles tout au long de l'échange.",
    steps: [
      {
        stepNumber: 1,
        stepNameMg: 'Fialan-tsiny sy Fiarahabana',
        stepNameFr: "Demande d'audience et salutations respectueuses",
        explanationMg:
          "Fanolorana azafady amin'ny fianakavian'ny tovovavy sy fanajana ny rafitra ara-pianakaviana.",
        explanationFr:
          "Ouverture humble respectant la hiérarchie familiale de l'hôte avant d'exposer le dessein du mariage.",
        textMg:
          "Azafady aminareo Ray aman-dReny, azafady aminareo zoky sy zandry vory etoana. Tonga manatona am-panetren-tena izahay solontenan'ny fianakavian'ilay tovolahy.",
        textFr:
          'Avec votre permission chers parents, aînés et cadets réunis ici. Nous venons vers vous avec humilité au nom de la famille du jeune homme.',
      },
      {
        stepNumber: 2,
        stepNameMg: 'Fanambarana ny Fangatahana',
        stepNameFr: "Exposé poétique de la demande d'union",
        explanationMg:
          'Fampiasana sary an-teny sy ohabolana hanazavana ny faniriana hanambady.',
        explanationFr:
          "Formulation imagée célébrant l'accord des cœurs et l'union durable des deux lignées.",
        textMg:
          "Nifanena ny fijery ary nifanaraka ny fon'ny zanakareo sy ny zanakay. Ka tonga izahay mangataka ny tso-drano sy ny fanekenareo mba hiray trano sy hiray fianakaviana ny tanora roa.",
        textFr:
          "Les regards de nos deux enfants se sont croisés et leurs cœurs se sont accordés. Nous venons aujourd'hui solliciter votre consentement et votre bénédiction afin que ces deux jeunes gens fondent un foyer et unissent nos familles.",
      },
      {
        stepNumber: 3,
        stepNameMg: 'Fanamafisana ny Fihavanana',
        stepNameFr: 'Engagement de fraternité et attente de réponse',
        explanationMg:
          "Fanolorana ny teny farany eo am-pelatanan'ny fianakavian'ny tovovavy.",
        explanationFr:
          'Remise respectueuse de la parole aux parents de la fiancée pour recevoir leur réponse et leurs conseils.',
        textMg:
          "Ny fitiavana matotra no mampiray azy ireo, ary ny fihavanana no ho fototry ny rohim-pihavanan'ny taranaka. Miandry am-panajana ny teny tsara avy aminareo izahay.",
        textFr:
          'Un amour sincère les unit, et le Fihavanana scellera les liens entre nos deux lignées. Nous recevrons avec respect la sage parole que vous voudrez bien nous adresser.',
      },
    ],
  },
];
