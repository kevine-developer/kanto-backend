import { FombaCategory } from '../../generated/prisma/client.js';

export interface FombaStepItem {
  stepNumber: number;
  titleFr: string;
  titleMg: string;
  descriptionFr: string;
  descriptionMg: string;
  tipFr?: string;
  tipMg?: string;
}

export interface FombaPhraseItem {
  situationFr: string;
  situationMg: string;
  phraseMg: string;
  phonetic?: string;
  translationFr: string;
  whoSaysFr?: string;
  whoSaysMg?: string;
}

export interface FombaProtocolSeed {
  slug: string;
  category: FombaCategory;
  titleFr: string;
  titleMg: string;
  subtitleFr: string;
  subtitleMg: string;
  contextFr: string;
  contextMg: string;
  stepsJson: FombaStepItem[];
  phrasesJson: FombaPhraseItem[];
  dosFr: string[];
  dosMg: string[];
  avoidsFr: string[];
  avoidsMg: string[];
  regionNotesFr: string;
  regionNotesMg: string;
  relatedKabarySlug?: string;
  relatedTrackSlug?: string;
  orderIndex: number;
  isFeatured: boolean;
}

export const FOMBA_SEED_PROTOCOLS: FombaProtocolSeed[] = [
  {
    slug: 'famangiana-mana-manjo',
    category: FombaCategory.FAMANGIANA,
    titleFr: 'Le Famangiana : Visite de condoléances',
    titleMg: 'Ny Famangiana mana-manjo',
    subtitleFr: 'Savoir quoi dire et comment se tenir avec justesse lors d’un deuil',
    subtitleMg: 'Torolalana mazava momba ny fihetsika sy ny teny fampiononana mendrika',
    contextFr:
      "Le Famangiana est un devoir sacré de Fihavanana : venir réconforter une famille endeuillée compte plus que de longs discours. Nul besoin d'être un orateur confirmé : une présence calme, une parole brève et sincère et un geste de solidarité (fotsimbary) suffisent pleinement.",
    contextMg:
      "Adidin'ny fihavanana masina ny famangiana mana-manjo. Tsy ilaina ny lahateny lava manahirana : ny fahatongavana am-pahendrena, ny teny fampiononana tsotra avy amin'ny fo ary ny fanomezana kely (fotsimbary) no zava-dehibe indrindra.",
    stepsJson: [
      {
        stepNumber: 1,
        titleFr: 'Tenue sobre & entrée discrète',
        titleMg: 'Fitafiana maotina sy fidirana am-pahatoniana',
        descriptionFr:
          'Portez des vêtements sobres et discrets. À l’entrée, saluez sobrement sans éclats de voix et prenez place là où l’on vous invite à vous asseoir.',
        descriptionMg:
          'Manao fitafiana maotina sy tsotra. Midira moramora tsy mitabataba ary mipetraha eo amin’ny toerana anasana anao.',
      },
      {
        stepNumber: 2,
        titleFr: 'Prononcer les mots de réconfort',
        titleMg: 'Manolotra ny teny fampiononana',
        descriptionFr:
          'Exprimez brièvement votre compassion envers les proches et la famille. Si vous êtes un groupe, une seule personne peut parler au nom de tous.',
        descriptionMg:
          'Lazao fohy ny fiaraha-miory. Raha maromaro no miaraka mamangy dia olona iray no misolo vava ny rehetra.',
        tipFr: 'Une phrase courte et chaleureuse vaut mieux qu’un long discours improvisé.',
        tipMg: 'Aleo teny fohy nefa feno hatsaram-panahy toy izay resaka lava be.',
      },
      {
        stepNumber: 3,
        titleFr: 'Remettre l’enveloppe ou le geste de solidarité',
        titleMg: 'Manolotra ny fotsimbary (fanampiana)',
        descriptionFr:
          'Il est d’usage d’apporter une petite enveloppe de soutien (« fotsimbary » ou participation aux frais) remise discrètement de la main droite ou des deux mains.',
        descriptionMg:
          'Fomba mahazatra ny manolotra fotsimbary na valopy kely hanampiana ny fianakaviana, atolotra am-panajana amin’ny tanana ankavanana na tanana roa.',
      },
      {
        stepNumber: 4,
        titleFr: 'Écouter puis prendre congé calmement',
        titleMg: 'Mihaino ary mandao am-pilaminana',
        descriptionFr:
          'Laissez la famille répondre avec ses mots (« Misaotra nahafoy fotoana »), partagez un silence ou un thé sobre si proposé, puis prenez congé sans vous attarder.',
        descriptionMg:
          'Henoy ny tenin’ny fianakaviana ary aza mijanona ela loatra mba tsy hahavizana ny mana-manjo.',
      },
    ],
    phrasesJson: [
      {
        situationFr: 'Formule universelle de réconfort',
        situationMg: 'Fampiononana mahazatra sy tsotra',
        phraseMg: "Mampionona anareo tompoko, mahereza fa izahay miaraka aminareo.",
        phonetic: 'mam-pi-ou-nou-na a-na-re-ou toum-pou-kou, ma-he-re-za',
        translationFr: 'Nous vous présentons nos condoléances, soyez forts, nous sommes à vos côtés.',
        whoSaysFr: 'Visiteur / Visiteuse',
        whoSaysMg: 'Ny mpamangy',
      },
      {
        situationFr: 'Lorsqu’on remet le soutien (Fotsimbary)',
        situationMg: 'Rehefa manolotra ny fotsimbary',
        phraseMg: 'Indro fotsimbary kely ho fanamaivanana ny fahoriana, tompoko.',
        phonetic: 'in-drou fout-sim-ba-ri ke-li',
        translationFr: 'Voici une modeste participation pour alléger cette épreuve.',
        whoSaysFr: 'Visiteur / Représentant du groupe',
        whoSaysMg: 'Ny solontenan’ny mpamangy',
      },
      {
        situationFr: 'Réponse habituelle de la famille',
        situationMg: 'Valin-tenin’ny mana-manjo',
        phraseMg: 'Misaotra indrindra nahatsiaro sy nanome voninahitra anay.',
        phonetic: 'mi-saw-tra in-drin-dra',
        translationFr: 'Merci infiniment d’avoir pensé à nous et de nous avoir honorés de votre présence.',
        whoSaysFr: 'Famille en deuil',
        whoSaysMg: 'Ny fianakaviana mana-manjo',
      },
    ],
    dosFr: [
      'Privilégier une voix douce, une attitude humble et des paroles brèves.',
      'Adapter le montant du fotsimbary à ses moyens réels : c’est le geste du cœur qui compte.',
      'À distance (diaspora), envoyer un message écrit bienveillant ou déléguer un proche à Madagascar.',
    ],
    dosMg: [
      'Miresaka am-panajana, feo tony ary fohy.',
      'Arakaraka ny fahafahana no atolotra fa ny firaisan-kina no lehibe.',
      'Raha lavitra dia mandefa teny fampiononana na maniraka havana hisolo tena.',
    ],
    avoidsFr: [
      'Ne pas poser de questions insistantes sur les circonstances détaillées du décès.',
      'Éviter les tenues voyantes, les rires bruyants et les photos non autorisées.',
      'Ne pas utiliser le téléphone pendant le moment de recueillement.',
    ],
    avoidsMg: [
      'Fadio ny manontany antsipiriany manelingelina momba ny fahalasanana.',
      'Fadio ny fihomehezana mafy, fitafiana marevaka na fakana sary tsy nahazoana alalana.',
      'Aza mampiasa finday mandritra ny fotoam-pampiononana.',
    ],
    regionNotesFr:
      "Sur les Hautes Terres, on parle souvent de « fotsimbary ». Sur les côtes (Sakalava, Betsimisaraka, Sud), le soutien collectif peut prendre le nom de « tsangan-drano » ou d'offrandes communautaires partagées par le village.",
    regionNotesMg:
      'Any afovoan-tany dia « fotsimbary » no iantsoana azy, fa any amin’ny morontsiraka dia misy ny fiaraha-mientan’ny fokonolona sy ny fombam-paritra samihafa.',
    relatedKabarySlug: 'kabary-fampiononana',
    relatedTrackSlug: 'fahendrena-sy-fihavanana',
    orderIndex: 1,
    isFeatured: true,
  },
  {
    slug: 'vodiondry-etiquette-fiancailles',
    category: FombaCategory.VODIONDRY,
    titleFr: 'Le Vodiondry : Fiançailles & Demande en mariage',
    titleMg: 'Ny Vodiondry sy ny Fangataham-bady',
    subtitleFr: 'Comprendre chaque moment de la cérémonie sans se sentir perdu',
    subtitleMg: 'Fantaro tsirairay ireo dingana amin’ny vodiondry am-pilaminana',
    contextFr:
      "Littéralement « le derrière du mouton » (morceau d'honneur offert autrefois aux parents de la mariée), le Vodiondry scelle officiellement l'union de deux familles devant les aînés. Même si un Mpikabary anime les échanges oratoires, connaître les 4 temps clés rassure les mariés et les invités de la diaspora.",
    contextMg:
      'Ny Vodiondry no lanonana mamatotra ny fihavanana eo amin’ny fianakaviana roa tonta eo anatrehan’ny Ray aman-dReny. Na misy mpikabary aza dia manampy betsaka ny mpivady sy ny vahiny ny fahatakarana ny dingana efatra lehibe.',
    stepsJson: [
      {
        stepNumber: 1,
        titleFr: 'Arrivée des Mpangataka (famille du fiancé)',
        titleMg: 'Fahatongavan’ny Mpangataka',
        descriptionFr:
          'La délégation du fiancé arrive avec des présents symboliques et son porte-parole, puis s’excuse de venir déranger le foyer (Fialan-tsiny).',
        descriptionMg:
          'Tonga miaraka amin’ny fanomezana sy ny mpikabary ny fianakavian’ny lehilahy, ary mangataka alalana hiditra am-panajana.',
      },
      {
        stepNumber: 2,
        titleFr: 'Joutes poétiques (Kabary) bienveillantes',
        titleMg: 'Fifanakalozan-teny sy Kabary',
        descriptionFr:
          'Les deux orateurs dialoguent avec humour et proverbes pour évoquer le couple. L’objectif n’est jamais d’humilier mais de célébrer l’harmonie.',
        descriptionMg:
          'Mifamaly teny feno ohabolana sy hatsikana kanto ny mpikabary roa tonta hanandratana ny fitiavan’ny mpivady.',
      },
      {
        stepNumber: 3,
        titleFr: 'Remise du Vodiondry & des présents aux parents',
        titleMg: 'Fanolorana ny Vodiondry sy ny ala-volo fotsy',
        descriptionFr:
          'On remet solennellement le Vodiondry (aujourd’hui symbolisé par une enveloppe d’honneur) aux parents et on offre l’« ala-volo fotsy » en reconnaissance de l’éducation reçue.',
        descriptionMg:
          'Atolotra am-panajana ho an’ny ray aman-dreny ny vodiondry sy ny ala-volo fotsy ho fisaorana tamin’ny fitaizana.',
      },
      {
        stepNumber: 4,
        titleFr: 'Tsodrano & Repas de Fihavanana',
        titleMg: 'Tsodrano sy Fiaraha-misakafo',
        descriptionFr:
          'Les Ray aman-dreny prononcent leur bénédiction (Tsodrano), posent la bague ou scellent l’accord, et tout le monde partage un repas fraternel.',
        descriptionMg:
          'Manome tsodrano ny Ray aman-dReny alohan’ny hifampizarana sakafo iraisan’ny fianakaviana roa.',
      },
    ],
    phrasesJson: [
      {
        situationFr: 'Remercier les parents de la fiancée',
        situationMg: 'Fisaorana ny ray aman-drenin’ny ampakarina',
        phraseMg: 'Misaotra indrindra tompoko nanolotra ny zanakareo ho havanay.',
        phonetic: 'mi-saw-tra in-drin-dra toum-pou-kou',
        translationFr: 'Merci infiniment d’accueillir notre union et de faire de nos deux familles une seule parenté.',
        whoSaysFr: 'Famille du fiancé / Jeune couple',
        whoSaysMg: 'Ny fianakaviana mpangataka',
      },
      {
        situationFr: 'Phrase simple si vous prenez la parole',
        situationMg: 'Teny tsotra raha mandray fitenenana',
        phraseMg: 'Miala tsiny raha misy teny tsy tomombana, fa feno fitiavana ny fonay.',
        phonetic: 'mi-a-la tsi-ni ra-ha mi-si te-ni',
        translationFr: 'Veuillez excuser nos maladresses éventuelles, nos cœurs sont emplis de sincérité et de respect.',
        whoSaysFr: 'Fiancé(e) / Proche diaspora',
        whoSaysMg: 'Ny olon-tiana na havana',
      },
    ],
    dosFr: [
      'Préparer des enveloppes distinctes et étiquetées proprement (Vodiondry, parents, grands-parents) à l’avance.',
      'Impliquer les aînés dès l’organisation pour valider les particularités familiales ou régionales.',
      'Prévoir une tenue élégante (lamba ou tenue de cérémonie) adaptée à la solennité.',
    ],
    dosMg: [
      'Omano mialoha ny valopy tsirairay voamarika mazava.',
      'Mifampidiniha amin’ny zokiolona mialoha mba hanajana ny fombam-pianakaviana.',
      'Mitafia lamba na fitafiana mendrika ny hasin’ny lanonana.',
    ],
    avoidsFr: [
      'Ne pas couper la parole au Mpikabary pendant le rituel officiel.',
      'Ne pas oublier les excuses rituelles (Miala tsiny) avant de formuler une demande importante.',
    ],
    avoidsMg: [
      'Fadio ny manapaka teny ny mpikabary eo am-pitenenana.',
      'Aza adino ny miala tsiny sy manome haja ny Ray aman-dReny alohan’ny fangatahana.',
    ],
    regionNotesFr:
      'Selon les régions (Fianarantsoa, côtes, diaspora), les noms des présents diffèrent (« tandra », « fanomezan-kaja », « orim-bato »), mais le principe d’honorer les parents reste identique.',
    regionNotesMg:
      'Miova araka ny faritra ny anaran’ny fanomezana (tandra, orim-bato…), fa ny fototra dia ny fanajana sy fankasitrahana ny ray aman-dreny.',
    relatedKabarySlug: 'kabary-am-panambadiana-fangatahana',
    relatedTrackSlug: 'diaspora-et-racines-malgaches',
    orderIndex: 2,
    isFeatured: true,
  },
  {
    slug: 'respect-ray-aman-dreny',
    category: FombaCategory.RAY_AMAN_DRENY,
    titleFr: 'S’adresser aux Ray aman-dreny (Les Aînés)',
    titleMg: 'Ny Fanajana ny Ray aman-dReny',
    subtitleFr: 'Codes de respect, salutations familiales et prise de parole sereine',
    subtitleMg: 'Fomba firesaka sy fiarahabana mendrika eo anatrehan’ny zokiolona',
    contextFr:
      "Le terme « Ray aman-dreny » (littéralement « père et mère ») désigne non seulement les parents, mais aussi les grands-parents, oncles, tantes et aînés respectés de la communauté. S'adresser à eux avec douceur et déférence ouvre toutes les portes et rassure aussitôt les familles.",
    contextMg:
      "Tsy ny niteraka ihany no atao hoe Ray aman-dReny, fa ireo zokiolona sy olobe mendri-kaja rehetra. Ny fahaizana miresaka am-panajana amin'izy ireo no manamafy ny fifankatiavana sy ny hajam-pianakaviana.",
    stepsJson: [
      {
        stepNumber: 1,
        titleFr: 'Saluer les aînés en premier',
        titleMg: 'Miarahaba ny zokiolona aloha',
        descriptionFr:
          'En entrant dans une maison ou une salle, commencez par saluer les personnes les plus âgées en utilisant « Tompoko » ou le titre affectueux adapté (Dada, Neny, Dadabe, Bebe, Zoky).',
        descriptionMg:
          'Rehefa miditra trano dia ny zokiolona hatrany no arahabaina voalohany amin’ny teny manaja toa ny « Tompoko » na anaram-pihavanana.',
      },
      {
        stepNumber: 2,
        titleFr: 'Dire « Azafady » avant de passer ou d’intervenir',
        titleMg: 'Mitia teny « Azafady » sy « Miala tsiny »',
        descriptionFr:
          'Si vous devez passer devant quelqu’un, incliniez légèrement le buste avec un « Azafady tompoko ». Avant un conseil ou une question délicate, dites « Miala tsiny ».',
        descriptionMg:
          'Miondreha kely sy mitenena hoe « Azafady tompoko » raha handalo eo alohan’olona. Ampiasao ny « Miala tsiny » alohan’ny fanontaniana saro-pady.',
      },
      {
        stepNumber: 3,
        titleFr: 'Donner et recevoir des deux mains',
        titleMg: 'Mandray sy manolotra amin’ny tanana roa',
        descriptionFr:
          'Lorsqu’un aîné vous tend un objet, une boisson ou un présent, recevez-le de la main droite soutenue par la gauche (ou des deux mains).',
        descriptionMg:
          'Rehefa mandray zavatra avy amin’ny Ray aman-dReny dia ampiasao ny tanana roa na ny havanana tohanan’ny havia.',
      },
    ],
    phrasesJson: [
      {
        situationFr: 'Saluer un aîné avec chaleur et respect',
        situationMg: 'Miarahaba zokiolona am-panajana',
        phraseMg: 'Manahoana tompoko, mba salama tsara ve ianareo ?',
        phonetic: 'ma-na-hou-a-na toum-pou-kou',
        translationFr: 'Bonjour Monsieur/Madame, comment allez-vous ?',
        whoSaysFr: 'Jeune / Invité(e)',
        whoSaysMg: 'Ny tanora na vahiny',
      },
      {
        situationFr: 'Demander la permission de parler',
        situationMg: 'Mangataka fitenenana',
        phraseMg: 'Azafady tompoko, mahazo mandray fitenenana kely ve aho ?',
        phonetic: 'a-za-fa-di toum-pou-kou',
        translationFr: 'Excusez-moi s’il vous plaît, puis-je dire quelques mots ?',
        whoSaysFr: 'Participant(e)',
        whoSaysMg: 'Ny mpanatrika',
      },
    ],
    dosFr: [
      'Écouter jusqu’au bout les conseils (« anatra ») d’un aîné même si l’on a un avis différent.',
      'Proposer spontanément le meilleur siège ou servir les aînés en premier à table.',
    ],
    dosMg: [
      'Mihaino hatramin’ny farany ny anatra atolotry ny zokiolona.',
      'Manolotra toerana tsara sy manompo ny zokiolona aloha eo am-pisakafoanana.',
    ],
    avoidsFr: [
      'Ne pas pointer du doigt une personne âgée ou un lieu sacré.',
      'Éviter d’appeler un aîné uniquement par son prénom sans marque de respect (« Ramose », « Madame », « Zoky », « Tompoko »).',
    ],
    avoidsMg: [
      'Fadio ny manondro zokiolona amin’ny rantsan-tànana.',
      'Aza miantso mivantana ny zokiolona amin’ny anarany fotsiny tsy misy teny manaja.',
    ],
    regionNotesFr:
      'Dans le Nord et sur les côtes, on remplace souvent « Tompoko » par un ton chaleureux (« Akory zoky e », « Karakory anareo Ray aman-dreny »), tout en gardant la même déférence envers les aînés.',
    regionNotesMg:
      'Any avaratra sy morontsiraka dia ampiasaina matetika ny teny hoe « Zoky » na « Ray aman-dreny » miaraka amin’ny tsiky sy fanajana.',
    relatedTrackSlug: 'fahendrena-sy-fihavanana',
    orderIndex: 3,
    isFeatured: false,
  },
  {
    slug: 'politesse-azafady-miala-tsiny',
    category: FombaCategory.POLITESSE,
    titleFr: 'Azafady, Miala tsiny & Misaotra : L’art du tact',
    titleMg: 'Ny fahaiza-miteny : Azafady, Miala tsiny, Misaotra',
    subtitleFr: 'Maîtriser les 3 piliers de la bienséance malgache au quotidien',
    subtitleMg: 'Ireo teny telo andry iankinan’ny fahalalam-pomba andavanandro',
    contextFr:
      "En malgache, la politesse cherche toujours à préserver l'harmonie (« Haja ») avant même qu'un malaise ne surgisse. Savoir distinguer « Azafady » (préventif / courtois) de « Miala tsiny » (excuse réparatrice ou rituelle) transforme immédiatement vos échanges.",
    contextMg:
      'Eo amin’ny kolontsaina malagasy, ny fahalalam-pomba dia mitandro ny fihavanana mialoha sy mandritra ny fifandraisana. Manamora ny resaka rehetra ny fanavahana ny « Azafady » sy ny « Miala tsiny ».',
    stepsJson: [
      {
        stepNumber: 1,
        titleFr: '« Aza fady / Azafady » : s’il vous plaît & pardon préventif',
        titleMg: 'Azafady : fangatahana sy fanajana mialoha',
        descriptionFr:
          'S’utilise pour attirer l’attention avec tact, demander son chemin, demander un service ou s’excuser par avance avant de passer devant quelqu’un.',
        descriptionMg:
          'Ampiasaina rehefa hanontany lalana, hangataka zavatra na handalo eo anoloan’olona.',
      },
      {
        stepNumber: 2,
        titleFr: '« Miala tsiny » : lever le reproche avec humilité',
        titleMg: 'Miala tsiny : fanetren-tena sy fialan-tsiny',
        descriptionFr:
          'S’utilise lorsqu’on a commis une maladresse, qu’on est en retard, ou en ouverture solennelle de parole devant un public pour reconnaître sa modestie.',
        descriptionMg:
          'Ampiasaina rehefa tara, nisy fahadisoana kely, na eo am-panombohana lahateny eo anatrehan’ny olona maro.',
      },
      {
        stepNumber: 3,
        titleFr: '« Misaotra » & réponses bienveillantes',
        titleMg: 'Misaotra sy ny valiny mendrika',
        descriptionFr:
          'Pour remercier chaleureusement, dites « Misaotra indrindra » ou « Misaotra betsaka ». À celui qui vous remercie, répondez avec grâce : « Tsy misy fisaorana » (de rien) ou « Miaraka mahazo soa ».',
        descriptionMg:
          'Rehefa misaotra dia « Misaotra indrindra », ary rehefa mamaly dia « Tsy misy fisaorana tompoko ».',
      },
    ],
    phrasesJson: [
      {
        situationFr: 'Demander son chemin ou un renseignement',
        situationMg: 'Hanontany lalana na torohevitra',
        phraseMg: 'Azafady tompoko, aiza ho aiza ny làlana mankany... ?',
        phonetic: 'a-za-fa-di toum-pou-kou, eye-za hou eye-za',
        translationFr: 'Excusez-moi s’il vous plaît, où se trouve la route vers... ?',
      },
      {
        situationFr: 'S’excuser d’un léger retard',
        situationMg: 'Miala tsiny noho ny fahatarana',
        phraseMg: 'Miala tsiny indrindra tompoko raha somary tara kely.',
        phonetic: 'mi-a-la tsi-ni in-drin-dra',
        translationFr: 'Je vous prie de bien vouloir m’excuser pour ce léger retard.',
      },
    ],
    dosFr: [
      'Toujours accompagner sa phrase d’un sourire sincère et d’un regard posé.',
      'En cas d’hésitation en langue malgache, commencer par « Azafady tompoko » : l’intention respectueuse est immédiatement appréciée.',
    ],
    dosMg: [
      'Ampiaraho amin’ny tsiky sy hatsaram-panahy hatrany ny fiarahabana.',
      'Raha tsy dia mahay teny malagasy tsara dia ampy ny « Azafady tompoko » hanehoana fanajana.',
    ],
    avoidsFr: [
      'Éviter d’interpeller quelqu’un sèchement (« Hé ! » ou « Eh toi »).',
      'Ne pas passer entre deux personnes âgées en discussion sans dire « Azafady ».',
    ],
    avoidsMg: [
      'Fadio ny miantso olona masiaka na tsy misy azafady.',
      'Aza mandalo eo anelanelan’olona roa miresaka raha tsy nilaza « Azafady ».',
    ],
    regionNotesFr:
      'Sur la côte Est et dans le Nord, on entend parfois « Aza fady anao » ou « Mifona » selon la gravité, tandis que « Misaotra mare » renforce le remerciement.',
    regionNotesMg:
      'Any amin’ny faritra sasany dia heno koa ny « Aza fady anao » na « Mifona » ho fanamafisana ny fialan-tsiny.',
    relatedTrackSlug: 'fondamentaux-langue-malgache',
    orderIndex: 4,
    isFeatured: false,
  },
  {
    slug: 'tsodrano-benedictions-ancestrales',
    category: FombaCategory.TSODRANO,
    titleFr: 'Le Tsodrano : Bénédiction des parents & départs',
    titleMg: 'Ny Tsodrano sy ny Tso-drano Masina',
    subtitleFr: 'Sens profond de l’eau pure, des vœux et de la protection familiale',
    subtitleMg: 'Ny hevitry ny tsodrano alohan’ny dia lavitra, fanambadiana na tetikasa',
    contextFr:
      "Le Tsodrano (littéralement « souffler sur l'eau ») est la bénédiction la plus noble transmise par les parents et les aînés avant un grand voyage, un départ à l'étranger (diaspora), un examen ou un mariage. Elle relie celui qui part au foyer et à la bienveillance de Zanahary et des Razana.",
    contextMg:
      'Ny Tsodrano no fitahiana masina atolotry ny ray aman-dreny sy ny zokiolona rehefa misy handeha lavitra, hanao fanadinana na hanorina tokantrano. Mamatotra ny fitiavan’ny fianakaviana amin’izay mandeha izany.',
    stepsJson: [
      {
        stepNumber: 1,
        titleFr: 'Moment calme en famille (avant le départ)',
        titleMg: 'Fotoana mangina eo anivon’ny fianakaviana',
        descriptionFr:
          'Avant un départ important (études, voyage, mariage), les proches se réunissent calmement autour des parents ou grands-parents.',
        descriptionMg:
          'Mivory mangina manodidina ny ray aman-dreny na dadabe sy bebe ny fianakaviana alohan’ny dia lehibe.',
      },
      {
        stepNumber: 2,
        titleFr: 'Paroles de vœux (Mirary soa) & symbolique de l’eau',
        titleMg: 'Teny firariantsoa sy rano madio',
        descriptionFr:
          'Les aînés prononcent des souhaits de réussite, de santé et d’unité (souvent en bénissant symboliquement avec de l’eau pure ou d’une voix posée).',
        descriptionMg:
          'Manonona firariantsoa fahasalamana, fahombiazana sy fihavanana ny zokiolona.',
      },
      {
        stepNumber: 3,
        titleFr: 'Acquiescement fraternel (« Hany / Amen / Ho tahian’Andriamanitra »)',
        titleMg: 'Fanekena am-pinoana ny tsodrano',
        descriptionFr:
          'Le bénéficiaire et l’assistance accueillent la bénédiction avec gratitude et humilité.',
        descriptionMg:
          'Mandray ny tsodrano am-panetren-tena sy fisaorana izay voakasika.',
      },
    ],
    phrasesJson: [
      {
        situationFr: 'Bénédiction d’un parent avant un voyage ou projet',
        situationMg: 'Tsodranon’ny ray aman-dreny alohan’ny dia',
        phraseMg: 'Masina ianao zanako, handeha hahita soa, tsy ho solafaka fa hotahian’Andriamanitra.',
        phonetic: 'ma-si-na ya-now za-na-kou',
        translationFr: 'Sois béni(e) mon enfant, pars vers le bien, sans trébucher, sous la protection divine.',
        whoSaysFr: 'Parents / Aînés',
        whoSaysMg: 'Ny Ray aman-dReny',
      },
      {
        situationFr: 'Demander la bénédiction des aînés avant de partir',
        situationMg: 'Mangataka tsodrano alohan’ny handehanana',
        phraseMg: 'Miala tsiny tompoko fa handeha lavitra, koa mangataka ny tsodranonareo.',
        phonetic: 'man-ga-ta-ka ni tsou-dra-nou-na-re-ou',
        translationFr: 'Avec votre permission chers aînés, je pars en voyage et sollicite votre bénédiction.',
        whoSaysFr: 'Voyageur / Jeune',
        whoSaysMg: 'Izay handeha',
      },
    ],
    dosFr: [
      'Prendre le temps d’appeler ou de rendre visite à ses parents/aînés avant un long départ.',
      'Conserver une attitude respectueuse et reconnaissante durant la bénédiction.',
    ],
    dosMg: [
      'Makà fotoana hitsidihana na hiantsoana ny ray aman-dreny alohan’ny handehanana lavitra.',
      'Mandray am-panajana sy fisaorana hatrany ny teny soa atolotra.',
    ],
    avoidsFr: [
      'Partir sur un long projet en omettant de prévenir ses parents ou dans la précipitation.',
    ],
    avoidsMg: [
      'Fadio ny mandeha lavitra an-kamehana tsy misy fampandrenesana sy tsodrano avy amin’ny fianakaviana.',
    ],
    regionNotesFr:
      'Dans certaines lignées traditionnelles, l’eau pure contenue dans une assiette blanche (« lovia fotsy ») ou une tasse symbolise la pureté sans tache du chemin souhaité.',
    regionNotesMg:
      'Amin’ny fianakaviana sasany dia apetraka eo amin’ny lovia fotsy ny rano madio ho mariky ny fahadiovan’ny fo sy ny lalana diavina.',
    relatedTrackSlug: 'traditions-et-rites-ancestraux',
    orderIndex: 5,
    isFeatured: false,
  },
  {
    slug: 'fandraisam-bahiny-hospitalite',
    category: FombaCategory.HOSPITALITE,
    titleFr: 'Fandraisam-bahiny : Accueil & Hospitalité',
    titleMg: 'Ny Fandraisam-bahiny sy ny Sakafo',
    subtitleFr: 'L’étiquette du foyer, le présent du voyageur et le partage du repas',
    subtitleMg: 'Fomba fandraisana vahiny, solombodim-bary ary fifampizarana',
    contextFr:
      "À Madagascar, recevoir un hôte est un honneur (« Ny vahiny no masoandro »). Que vous accueilliez chez vous ou soyez invité(e) dans une famille à Madagascar ou dans la diaspora, quelques attentions simples créent une ambiance immédiatement chaleureuse.",
    contextMg:
      "Eo amin’ny Malagasy, voninahitra lehibe ny mandray vahiny. Na ianao no mandray na ianao no vahiny, ireo fihetsika tsotra ireo no mampisy hafanana sy fihavanana ao an-tokantrano.",
    stepsJson: [
      {
        stepNumber: 1,
        titleFr: 'Accueillir avec le cœur (« Mandrosoa tompoko »)',
        titleMg: 'Mandrosoa am-pitiavana',
        descriptionFr:
          'L’hôte invite à entrer chaleureusement et offre d’abord de quoi se rafraîchir (un verre d’eau ou une boisson chaude selon l’heure).',
        descriptionMg:
          'Manasa hiditra tsara ny tompon-trano ary manolotra rano mangatsiaka na zava-pisotro mafana aloha.',
      },
      {
        stepNumber: 2,
        titleFr: 'Le geste du visiteur (« Mafon-tanana / Solombodim-bary »)',
        titleMg: 'Ny fanomezan’ny vahiny (Mafon-tanana)',
        descriptionFr:
          'Ne pas arriver les mains vides quand on rend visite à une famille (fruits, pâtisseries, café ou modeste présent pour les aînés) est très apprécié.',
        descriptionMg:
          'Fomba tsara ny mitondra zavatra kely (voankazo, mofomamy, na mafon-tanana) rehefa mamangy tokantrano.',
      },
      {
        stepNumber: 3,
        titleFr: 'Au moment du repas (« Mazotoa homana »)',
        titleMg: 'Eo am-pisakafoanana',
        descriptionFr:
          'Laissez les aînés et les hôtes inviter à commencer, souhaitez bon appétit (« Mazotoa homana tompoko ! ») et goûtez avec plaisir même en petite quantité.',
        descriptionMg:
          'Andraso ny zokiolona hanomboka, miraria « Mazotoa homana ! » ary mankafiza ny sakafo aroso.',
      },
    ],
    phrasesJson: [
      {
        situationFr: 'Inviter quelqu’un à entrer chez soi',
        situationMg: 'Manasa vahiny hiditra',
        phraseMg: 'Mandrosoa tompoko, ataovy toy ny ao aminareo ny trano !',
        phonetic: 'man-drou-sou-a toum-pou-kou',
        translationFr: 'Entrez je vous en prie, faites comme chez vous !',
      },
      {
        situationFr: 'Souhaiter bon appétit & remercier après le repas',
        situationMg: 'Aloha sy aorian’ny sakafo',
        phraseMg: 'Mazotoa homana tompoko ! — Misaotra betsaka, voky tsara izahay.',
        phonetic: 'ma-zou-tou-a hou-ma-na',
        translationFr: 'Bon appétit ! — Merci beaucoup, nous avons très bien mangé.',
      },
    ],
    dosFr: [
      'Souhaiter « Tongava soa » à l’arrivée et accompagner un invité jusqu’au portail (« Manatitra ») à son départ.',
      'Accepter l’eau ou le thé proposé : même une gorgée honore l’hospitalité de l’hôte.',
    ],
    dosMg: [
      'Miara-dia manatitra ny vahiny eo am-pialana.',
      'Manaiky ny rano na dite atolotra ho fanajana ny tompon-trano.',
    ],
    avoidsFr: [
      'Refuser sèchement tout rafraîchissement sans explication bienveillante.',
      'Gaspiller le riz (« vary »), considéré traditionnellement comme sacré et nourricier.',
    ],
    avoidsMg: [
      'Fadio ny mandà mafy tsy misy fanazavana ny zavatra atolotry ny tompon-trano.',
      'Fadio ny manary na mandraraka vary amin’ny tany satria masina ny vary.',
    ],
    regionNotesFr:
      'Dans les campagnes et régions côtières, offrir un verre d’eau fraîche dès l’arrivée s’appelle « mamadika fofon’aina » : permettre au voyageur de reprendre son souffle avant d’échanger les nouvelles.',
    regionNotesMg:
      'Any ambanivohitra sy morontsiraka, ny fanolorana rano mangatsiaka voalohany dia antsoina hoe « mamadika fofon’aina ».',
    relatedTrackSlug: 'diaspora-et-racines-malgaches',
    orderIndex: 6,
    isFeatured: true,
  },
];
