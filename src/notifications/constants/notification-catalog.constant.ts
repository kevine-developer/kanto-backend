export type NotificationTriggerType = 'EVENT' | 'CRON' | 'SMART_LOCAL';

export interface NotificationCatalogDefault {
  key: string;
  name: string;
  description: string;
  category:
    'culture' | 'game' | 'civic' | 'community' | 'system' | 'reward' | 'duel';
  triggerType: NotificationTriggerType;
  triggerLabel: string;
  channels: {
    push: boolean;
    inApp: boolean;
    email: boolean;
  };
  defaultEnabled: boolean;
  defaultTitleMg: string;
  defaultTitleFr: string;
  defaultMessageMg: string;
  defaultMessageFr: string;
  defaultBadgeText: string;
  defaultBadgeType: string;
  defaultIconName: string;
  defaultIconColor: string;
  defaultTargetRoute: string;
  smartChannelKey?: string;
  defaultHour?: number;
  defaultMinute?: number;
  defaultWeekday?: number;
  variables?: string[];
  sampleVariables?: Record<string, string | number>;
}

export function interpolateNotificationTemplate(
  template: string,
  variables?: Record<string, string | number | undefined | null>,
): string {
  if (!template || !variables) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, token: string) => {
    const val = variables[token];
    if (val === undefined || val === null) return match;
    return String(val);
  });
}

export const DEFAULT_NOTIFICATION_CATALOG: NotificationCatalogDefault[] = [
  // ─── RAPPELS INTELLIGENTS LOCAUX (MOBILE) ─────────────────────────────────
  {
    key: 'SMART_DAILY_CONTENT',
    name: 'Proverbe et sagesse du matin',
    description:
      'Rappel matinal quotidien pour découvrir l’Ohabolana ou le dicton du jour (annulé automatiquement si déjà consulté).',
    category: 'culture',
    triggerType: 'SMART_LOCAL',
    triggerLabel: 'Quotidien · 08h30 (local)',
    channels: { push: true, inApp: false, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Ohabolana anio',
    defaultTitleFr: 'Sagesse malgache du matin',
    defaultMessageMg:
      'Hanombohana ny tontolo andro : midira hamantatra ny ohabolana sy ny heviny lalina anio.',
    defaultMessageFr:
      'Un proverbe traditionnel vous attend pour éclairer votre journée. Prenez un instant pour le découvrir.',
    defaultBadgeText: 'Ohabolana',
    defaultBadgeType: 'new',
    defaultIconName: 'bulb-outline',
    defaultIconColor: '#C0392B',
    defaultTargetRoute: '/(tabs)/(home)',
    smartChannelKey: 'dailyContent',
    defaultHour: 8,
    defaultMinute: 30,
  },
  {
    key: 'SMART_DAILY_QUIZ',
    name: 'Quiz culturel de la pause midi',
    description:
      'Invitation quotidienne à répondre à une série de 5 questions sur Madagascar (annulée si un quiz a déjà été joué).',
    category: 'game',
    triggerType: 'SMART_LOCAL',
    triggerLabel: 'Quotidien · 12h30 (local)',
    channels: { push: true, inApp: false, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fanontaniana dimy anio',
    defaultTitleFr: 'Votre quiz culturel du jour',
    defaultMessageMg:
      'Maka minitra roa hampiasan-tsaina amin’ireo fanontaniana momba an’i Madagasikara.',
    defaultMessageFr:
      'Cinq questions courtes sur l’histoire, la langue et les traditions de Madagascar vous attendent.',
    defaultBadgeText: 'Quiz',
    defaultBadgeType: 'new',
    defaultIconName: 'help-circle-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/gamesAllScreen/quizGame',
    smartChannelKey: 'dailyQuiz',
    defaultHour: 12,
    defaultMinute: 30,
  },
  {
    key: 'SMART_SAVED_REVISION',
    name: 'Révision des favoris et expressions',
    description:
      'Rappel en fin d’après-midi uniquement si l’utilisateur possède des favoris ou un historique de lecture à revoir.',
    category: 'culture',
    triggerType: 'SMART_LOCAL',
    triggerLabel: 'Quotidien · 17h30 (local)',
    channels: { push: true, inApp: false, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Famerenana ireo teny voatahiry',
    defaultTitleFr: 'Révisez vos expressions favorites',
    defaultMessageMg:
      'Ireo ohabolana sy fomba fiteny notehirizinao dia miandry anao hohamafisina ao amin’ny fitadidiana.',
    defaultMessageFr:
      'Relisez quelques proverbes et expressions enregistrés pour les ancrer durablement.',
    defaultBadgeText: 'Famerenana',
    defaultBadgeType: 'info',
    defaultIconName: 'bookmark-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(tabs)/favoris',
    smartChannelKey: 'revision',
    defaultHour: 17,
    defaultMinute: 30,
  },
  {
    key: 'SMART_NEW_STORY',
    name: 'Nouveau conte (Angano) du soir',
    description:
      'Alerte du soir déclenchée uniquement lorsqu’un nouvel angano récent n’a pas encore été lu par l’utilisateur.',
    category: 'culture',
    triggerType: 'SMART_LOCAL',
    triggerLabel: 'Quotidien · 20h45 (local)',
    channels: { push: true, inApp: false, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Angano vaovao hariva',
    defaultTitleFr: 'Un nouveau conte à lire ce soir',
    defaultMessageMg:
      'Misy angano nentim-paharazana vaovao azo vakiana sy henoina ao amin’ny Kanto.',
    defaultMessageFr:
      'Un récit traditionnel malgache vient d’être publié. Prenez un moment au calme pour le découvrir.',
    defaultBadgeText: 'Angano',
    defaultBadgeType: 'new',
    defaultIconName: 'book-outline',
    defaultIconColor: '#C0392B',
    defaultTargetRoute: '/(screens)/categoriesAllScreen/conteListScreen',
    smartChannelKey: 'newStory',
    defaultHour: 20,
    defaultMinute: 45,
  },
  {
    key: 'SMART_WEEKLY_CHALLENGE',
    name: 'Défi culturel de la semaine',
    description:
      'Rappel hebdomadaire chaque lundi matin pour consulter les défis et tournois en cours.',
    category: 'game',
    triggerType: 'SMART_LOCAL',
    triggerLabel: 'Hebdomadaire · Lundi 09h30 (local)',
    channels: { push: true, inApp: false, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fanamby ara-kolontsaina vaovao',
    defaultTitleFr: 'Nouveau défi de la semaine',
    defaultMessageMg:
      'Manomboka ny herinandro vaovao : jereo ireo fanamby sy loka ara-kolontsaina azo atrehina.',
    defaultMessageFr:
      'La semaine démarre avec de nouveaux défis culturels. Lancez une partie ou rejoignez un événement.',
    defaultBadgeText: 'Fanamby',
    defaultBadgeType: 'streak',
    defaultIconName: 'flame-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/challenges',
    smartChannelKey: 'weeklyChallenge',
    defaultHour: 9,
    defaultMinute: 30,
    defaultWeekday: 2,
  },
  {
    key: 'SMART_HERITAGE_DISCOVERY',
    name: 'Découverte Patrimoine, Billets & Vintana',
    description:
      'Rappel hebdomadaire le jeudi soir vers les collections patrimoniales (Musée des billets, Présidents, Grandes dates, Vintana).',
    category: 'civic',
    triggerType: 'SMART_LOCAL',
    triggerLabel: 'Hebdomadaire · Jeudi 19h00 (local)',
    channels: { push: true, inApp: false, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Tantara sy Vintana ao amin’ny Kanto',
    defaultTitleFr: 'Explorez l’histoire et le patrimoine malgache',
    defaultMessageMg:
      'Tsidiho ny tranombakoka momba ny vola taratasy, ny daty manan-tantara na ny Vintana anio.',
    defaultMessageFr:
      'Parcourez le Musée des billets, la frise des grandes dates historiques ou votre Vintana du jour.',
    defaultBadgeText: 'Tantara',
    defaultBadgeType: 'civic',
    defaultIconName: 'compass-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(tabs)/explore',
    smartChannelKey: 'heritageDiscovery',
    defaultHour: 19,
    defaultMinute: 0,
    defaultWeekday: 5,
  },

  // ─── PROGRESSION, APPRENTISSAGE & SÉRIES (CRON / ÉVÉNEMENT) ───────────────
  {
    key: 'WELCOME',
    name: 'Bienvenue sur Kanto MG',
    description:
      'Envoyée une seule fois lors de la première progression enregistrée d’un nouvel utilisateur.',
    category: 'culture',
    triggerType: 'EVENT',
    triggerLabel: 'Première connexion authentifiée',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Tongasoa eto amin’ny Kanto',
    defaultTitleFr: 'Bienvenue sur Kanto MG',
    defaultMessageMg:
      'Faly mandray anao izahay. Diniho ny ohabolana, angano, kabary, lesona ary lalao mirakitra ny kolontsaina malagasy.',
    defaultMessageFr:
      'Nous sommes ravis de vous accueillir. Explorez les proverbes, contes, cours de langue, histoire et jeux traditionnels malgaches.',
    defaultBadgeText: 'Tongasoa',
    defaultBadgeType: 'new',
    defaultIconName: 'compass-outline',
    defaultIconColor: '#C0392B',
    defaultTargetRoute: '/(tabs)/(home)',
  },
  {
    key: 'LEVEL_UP',
    name: 'Montée de niveau XP',
    description:
      'Félicite l’utilisateur lorsqu’il franchit un nouveau palier d’expérience (avec bonus Vola éventuel).',
    category: 'reward',
    triggerType: 'EVENT',
    triggerLabel: 'Franchissement d’un niveau XP',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Ambaratonga vaovao : faha-{{newLevel}}',
    defaultTitleFr: 'Niveau {{newLevel}} atteint',
    defaultMessageMg:
      'Taratry ny fikirizanao izany. Niakatra ho ambaratonga faha-{{newLevel}} ianao{{coinsSuffixMg}}.',
    defaultMessageFr:
      'Votre progression continue. Vous venez d’atteindre le niveau {{newLevel}}{{coinsSuffixFr}}.',
    defaultBadgeText: 'Ambaratonga',
    defaultBadgeType: 'reward',
    defaultIconName: 'trophy-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(tabs)/profil',
    variables: ['newLevel', 'coinsReward', 'coinsSuffixMg', 'coinsSuffixFr'],
    sampleVariables: {
      newLevel: 5,
      coinsReward: 50,
      coinsSuffixMg: ' sady nahazo +50 Vola',
      coinsSuffixFr: ' avec un bonus de +50 Vola',
    },
  },
  {
    key: 'STREAK_MILESTONE',
    name: 'Palier de série quotidienne',
    description:
      'Célèbre les paliers de régularité (3, 7, 14, 30, 60, 90, 180 et 365 jours consécutifs).',
    category: 'culture',
    triggerType: 'EVENT',
    triggerLabel: 'Paliers de connexion quotidienne',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fahavitrihana : {{streakDays}} andro misesy',
    defaultTitleFr: 'Série active : {{streakDays}} jours consécutifs',
    defaultMessageMg:
      'Ny fikirizana no fototry ny fahalalana. Efa {{streakDays}} andro misesy ianao no nandalina ny kolontsaina malagasy.',
    defaultMessageFr:
      'Belle constance : vous explorez le patrimoine et la langue malgaches depuis {{streakDays}} jours d’affilée.',
    defaultBadgeText: 'Fahavitrihana',
    defaultBadgeType: 'streak',
    defaultIconName: 'flame-outline',
    defaultIconColor: '#E05615',
    defaultTargetRoute: '/(tabs)/profil',
    variables: ['streakDays'],
    sampleVariables: { streakDays: 7 },
  },
  {
    key: 'STREAK_RISK_REMINDER',
    name: 'Série en danger avant minuit',
    description:
      'Rappel automatique à 20h00 (heure de Madagascar) aux membres ayant une série ≥ 2 jours non encore validée aujourd’hui.',
    category: 'game',
    triggerType: 'CRON',
    triggerLabel: 'Cron quotidien · 20h00 EAT',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Aza avela ho tapaka ny andro faha-{{streakDays}}',
    defaultTitleFr: 'Préservez votre série de {{streakDays}} jours',
    defaultMessageMg:
      'Mbola manam-potoana ianao anio hitazomana ny fahavitrihanao : vakio ny ohabolana iray na mamalia quiz fohy.',
    defaultMessageFr:
      'Il reste encore un peu de temps aujourd’hui : consultez un proverbe ou jouez un quiz rapide pour garder votre série.',
    defaultBadgeText: 'Fahavitrihana',
    defaultBadgeType: 'streak',
    defaultIconName: 'flame-outline',
    defaultIconColor: '#E05615',
    defaultTargetRoute: '/(tabs)/(home)',
    variables: ['streakDays'],
    sampleVariables: { streakDays: 6 },
  },
  {
    key: 'LEARNING_SRS_REVIEW',
    name: 'Révisions espacées des cours (Apprendre)',
    description:
      'Rappel automatique à 18h30 (heure de Madagascar) lorsqu’un apprenant a des notions SRS arrivées à échéance.',
    category: 'culture',
    triggerType: 'CRON',
    triggerLabel: 'Cron quotidien · 18h30 EAT',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Famerenana lesona : teny {{dueCount}} miandry',
    defaultTitleFr: '{{dueCount}} révision(s) de cours prête(s)',
    defaultMessageMg:
      'Tonga ny fotoana famerenana ireo teny sy hevitra {{dueCount}} tao amin’ny lesona nianaranao.',
    defaultMessageFr:
      'Vous avez {{dueCount}} notion(s) à réviser dans votre parcours Apprendre pour consolider vos acquis.',
    defaultBadgeText: 'Fianarana',
    defaultBadgeType: 'info',
    defaultIconName: 'book-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(screens)/apprendre/reviews',
    variables: ['dueCount'],
    sampleVariables: { dueCount: 5 },
  },

  // ─── ÉVÉNEMENTS, DÉFIS & JEUX ────────────────────────────────────────────
  {
    key: 'MULTIPLAYER_CHALLENGE',
    name: 'Invitation à un duel multijoueur',
    description:
      'Notification immédiate lorsqu’un membre invite un ami sur une partie de Quiz, Vrai ou Faux ou Mot manquant.',
    category: 'duel',
    triggerType: 'EVENT',
    triggerLabel: 'Création d’un duel ciblé',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fanamby {{gameLabelMg}} avy amin’i {{playerName}}',
    defaultTitleFr: 'Défi {{gameLabelFr}} de {{playerName}}',
    defaultMessageMg:
      'Manasa anao hifaninana amin’ny {{gameLabelMg}} i {{playerName}}. Kaody fidirana : {{code}}.',
    defaultMessageFr:
      '{{playerName}} vous invite à une partie de {{gameLabelFr}}. Rejoignez le salon avec le code {{code}}.',
    defaultBadgeText: 'Fanamby',
    defaultBadgeType: 'duel',
    defaultIconName: 'game-controller-outline',
    defaultIconColor: '#E05615',
    defaultTargetRoute:
      '/(screens)/gamesAllScreen/multiplayerGame?code={{code}}',
    variables: ['playerName', 'gameLabelFr', 'gameLabelMg', 'code'],
    sampleVariables: {
      playerName: 'Ravo',
      gameLabelFr: 'Quiz',
      gameLabelMg: 'Quiz',
      code: 'KNT42',
    },
  },
  {
    key: 'EVENT_UPCOMING_24H',
    name: 'Rappel événement J-1 (24h avant)',
    description:
      'Préviens les inscrits moins de 24h avant l’ouverture d’un événement culturel ou tournoi.',
    category: 'community',
    triggerType: 'CRON',
    triggerLabel: 'Cron 15 min · Fenêtre J-1',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Hetsika manomboka rahampitso',
    defaultTitleFr: 'Événement demain : {{eventTitleFr}}',
    defaultMessageMg:
      'Rahampitso no manomboka ny hetsika « {{eventTitleMg}} ». Miomana handray anjara.',
    defaultMessageFr:
      'L’événement « {{eventTitleFr}} » débute dans moins de 24h. Préparez votre participation.',
    defaultBadgeText: 'Rahampitso',
    defaultBadgeType: 'info',
    defaultIconName: 'time-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/events/{{eventId}}',
    variables: ['eventId', 'eventTitleFr', 'eventTitleMg'],
    sampleVariables: {
      eventId: 'evt-demo',
      eventTitleFr: 'Grand Tournoi Ohabolana',
      eventTitleMg: 'Fifaninanana Ohabolana',
    },
  },
  {
    key: 'EVENT_STARTED',
    name: 'Ouverture d’un événement',
    description:
      'Alerte les participants inscrits au moment précis où l’événement passe au statut ACTIF.',
    category: 'game',
    triggerType: 'CRON',
    triggerLabel: 'Cron 15 min · Passage à ACTIF',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Nanomboka ny hetsika « {{eventTitleMg}} »',
    defaultTitleFr: 'L’événement « {{eventTitleFr}} » est ouvert',
    defaultMessageMg:
      'Efa misokatra ny hetsika « {{eventTitleMg}} ». Midira handray anjara dieny izao.',
    defaultMessageFr:
      'Les épreuves de « {{eventTitleFr}} » viennent de démarrer. Entrez dans l’arène dès maintenant.',
    defaultBadgeText: 'Nanomboka',
    defaultBadgeType: 'new',
    defaultIconName: 'play-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(screens)/events/{{eventId}}',
    variables: ['eventId', 'eventTitleFr', 'eventTitleMg'],
    sampleVariables: {
      eventId: 'evt-demo',
      eventTitleFr: 'Grand Tournoi Ohabolana',
      eventTitleMg: 'Fifaninanana Ohabolana',
    },
  },
  {
    key: 'EVENT_COMPLETED_RESULTS',
    name: 'Clôture et résultats d’un événement',
    description:
      'Notifie les participants lorsque l’événement est clôturé et que le classement final est consultable.',
    category: 'game',
    triggerType: 'CRON',
    triggerLabel: 'Cron 15 min · Clôture événement',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Nifarana ny hetsika : jereo ny vokatra',
    defaultTitleFr: 'Résultats disponibles : {{eventTitleFr}}',
    defaultMessageMg:
      'Nifarana ny hetsika « {{eventTitleMg}} ». Jereo ny filaharana sy ny vokatra azonao.',
    defaultMessageFr:
      'L’événement « {{eventTitleFr}} » est terminé. Consultez le classement final et vos résultats.',
    defaultBadgeText: 'Vokatra',
    defaultBadgeType: 'info',
    defaultIconName: 'trophy-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(screens)/events/{{eventId}}',
    variables: ['eventId', 'eventTitleFr', 'eventTitleMg'],
    sampleVariables: {
      eventId: 'evt-demo',
      eventTitleFr: 'Grand Tournoi Ohabolana',
      eventTitleMg: 'Fifaninanana Ohabolana',
    },
  },
  {
    key: 'EVENT_WAITLIST_PROMOTED',
    name: 'Place libérée sur événement',
    description:
      'Confirme automatiquement l’inscription d’un participant promu depuis la liste d’attente.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Promotion liste d’attente',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Voamarina ny fisoratanao amin’ny hetsika',
    defaultTitleFr: 'Place libérée : inscription confirmée',
    defaultMessageMg:
      'Nisy toerana afaka tamin’ny hetsika « {{eventTitleMg}} ». Voaray ho mpandray anjara ianao izao.',
    defaultMessageFr:
      'Une place s’est libérée pour « {{eventTitleFr}} ». Votre participation est désormais confirmée.',
    defaultBadgeText: 'Voamarina',
    defaultBadgeType: 'new',
    defaultIconName: 'checkmark-circle-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(screens)/events/{{eventId}}',
    variables: ['eventId', 'eventTitleFr', 'eventTitleMg'],
    sampleVariables: {
      eventId: 'evt-demo',
      eventTitleFr: 'Atelier Kabary',
      eventTitleMg: 'Atrikasa Kabary',
    },
  },
  {
    key: 'EVENT_REWARD_EARNED',
    name: 'Récompense d’événement réclamée',
    description:
      'Confirme l’attribution d’une récompense (XP ou Vola) suite à la participation à un événement.',
    category: 'reward',
    triggerType: 'EVENT',
    triggerLabel: 'Attribution de récompense événement',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Valisoa avy amin’ny hetsika voaray',
    defaultTitleFr: 'Récompense d’événement attribuée',
    defaultMessageMg:
      'Nahazo ny loka « {{rewardTitleMg}} » ianao tamin’ny hetsika « {{eventTitleMg}} ».',
    defaultMessageFr:
      'Vous avez reçu la récompense « {{rewardTitleFr}} » suite à l’événement « {{eventTitleFr}} ».',
    defaultBadgeText: 'Valisoa',
    defaultBadgeType: 'reward',
    defaultIconName: 'gift-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/events/{{eventId}}',
    variables: [
      'eventId',
      'eventTitleFr',
      'eventTitleMg',
      'rewardTitleFr',
      'rewardTitleMg',
    ],
    sampleVariables: {
      eventId: 'evt-demo',
      eventTitleFr: 'Grand Tournoi Ohabolana',
      eventTitleMg: 'Fifaninanana Ohabolana',
      rewardTitleFr: '+100 XP',
      rewardTitleMg: '+100 XP',
    },
  },
  {
    key: 'USER_QUIZ_CREATOR_REWARD',
    name: 'Récompense créateur de deck / quiz',
    description:
      'Récompense l’auteur d’un jeu personnalisé lorsqu’un palier de joueurs est atteint.',
    category: 'game',
    triggerType: 'EVENT',
    triggerLabel: 'Palier de joueurs sur deck UGC',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Valisoa mpamorona lalao : Vola sy XP',
    defaultTitleFr: 'Palier atteint sur votre jeu « {{quizTitle}} »',
    defaultMessageMg:
      'Nahazo +{{coinsReward}} Vola sy +{{xpReward}} XP ianao satria maro no nandalina ny lalao « {{quizTitle}} ».',
    defaultMessageFr:
      'Votre création « {{quizTitle}} » continue de plaire : vous recevez +{{coinsReward}} Vola et +{{xpReward}} XP.',
    defaultBadgeText: 'Valisoa',
    defaultBadgeType: 'reward',
    defaultIconName: 'trophy-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/ugc',
    variables: ['quizTitle', 'coinsReward', 'xpReward'],
    sampleVariables: {
      quizTitle: 'Histoire de l’Imerina',
      coinsReward: 30,
      xpReward: 50,
    },
  },

  // ─── COMMUNAUTÉ, AMIS, CONTRIBUTIONS & PARRAINAGE ────────────────────────
  {
    key: 'FRIEND_REQUEST_RECEIVED',
    name: 'Nouvelle demande d’ami',
    description: 'Prévient lorsqu’un membre envoie une invitation d’amitié.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Envoi d’une demande d’ami',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fangatahana ho namana vaovao',
    defaultTitleFr: 'Nouvelle demande d’ami',
    defaultMessageMg: 'Maniry ny ho namanao ao amin’ny Kanto i {{senderName}}.',
    defaultMessageFr:
      '{{senderName}} souhaite vous rejoindre en tant qu’ami sur Kanto MG.',
    defaultBadgeText: 'Fangatahana',
    defaultBadgeType: 'info',
    defaultIconName: 'person-add',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(tabs)/communaute',
    variables: ['senderName'],
    sampleVariables: { senderName: 'Hery' },
  },
  {
    key: 'FRIEND_REQUEST_ACCEPTED',
    name: 'Demande d’ami acceptée',
    description: 'Confirme que l’invitation d’amitié envoyée a été acceptée.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Acceptation d’amitié',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Namana vaovao nankatoavina',
    defaultTitleFr: 'Demande d’ami acceptée',
    defaultMessageMg:
      'Tafara-dia ao amin’ny Kanto ianao sy i {{friendName}}. Faly miara-mandalina ny kolontsaina.',
    defaultMessageFr:
      'Vous et {{friendName}} êtes désormais amis sur Kanto MG.',
    defaultBadgeText: 'Namana',
    defaultBadgeType: 'info',
    defaultIconName: 'people',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(tabs)/communaute',
    variables: ['friendName'],
    sampleVariables: { friendName: 'Miora' },
  },
  {
    key: 'FRIEND_ENCOURAGEMENT',
    name: 'Encouragement reçu d’un ami',
    description:
      'Signale la réception d’un encouragement quotidien (+1 XP partagé sous le signe du fihavanana).',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Envoi d’un encouragement',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fankaherezana avy amin’i {{senderName}}',
    defaultTitleFr: 'Encouragement de {{senderName}}',
    defaultMessageMg:
      'Nandefa fankaherezana ho anao i {{senderName}}. Nahazo +1 XP avy ianareo ho mariky ny fihavanana.',
    defaultMessageFr:
      '{{senderName}} vous encourage aujourd’hui. Vous gagnez chacun +1 XP sous le signe du fihavanana.',
    defaultBadgeText: '+1 XP',
    defaultBadgeType: 'reward',
    defaultIconName: 'heart',
    defaultIconColor: '#E05615',
    defaultTargetRoute: '/(tabs)/communaute',
    variables: ['senderName'],
    sampleVariables: { senderName: 'Tiana' },
  },
  {
    key: 'CONTRIBUTION_SUBMITTED',
    name: 'Contribution reçue (attente modération)',
    description:
      'Accuse réception lors de la soumission d’un proverbe, dicton ou contenu culturel.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Soumission d’une contribution',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Fandraisana anjara : voaray ny tolotrao',
    defaultTitleFr: 'Contribution bien reçue',
    defaultMessageMg:
      'Voaray ny fandraisana anjaranao (« {{preview}} ») ary eo am-pandinihan’ny ekipa izany.',
    defaultMessageFr:
      'Votre proposition (« {{preview}} ») a bien été enregistrée et est en cours de modération.',
    defaultBadgeText: 'Fandraisana anjara',
    defaultBadgeType: 'info',
    defaultIconName: 'document-text-outline',
    defaultIconColor: '#3B82F6',
    defaultTargetRoute: '/(screens)/profile/myContributions',
    variables: ['preview'],
    sampleVariables: { preview: 'Ny hazo tokana tsy mba ala' },
  },
  {
    key: 'CONTRIBUTION_APPROVED',
    name: 'Contribution approuvée et publiée',
    description:
      'Félicite le contributeur et confirme le gain d’XP lors de la validation par un modérateur.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Validation d’une contribution',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Nankatoavina ny fandraisana anjaranao',
    defaultTitleFr: 'Contribution approuvée et publiée',
    defaultMessageMg:
      'Navoaka ao amin’ny Kanto ny fandraisana anjaranao (« {{preview}} »). Nahazo +{{xpReward}} XP ianao.',
    defaultMessageFr:
      'Votre contribution (« {{preview}} ») est désormais publiée dans Kanto MG (+{{xpReward}} XP).',
    defaultBadgeText: 'Nekena',
    defaultBadgeType: 'new',
    defaultIconName: 'checkmark-circle-outline',
    defaultIconColor: '#4A6741',
    defaultTargetRoute: '/(screens)/profile/myContributions',
    variables: ['preview', 'xpReward'],
    sampleVariables: { preview: 'Ny hazo tokana tsy mba ala', xpReward: 50 },
  },
  {
    key: 'CONTRIBUTION_CHANGES_REQUESTED',
    name: 'Modifications demandées sur contribution',
    description:
      'Informe l’auteur des précisions ou corrections attendues avant publication.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Demande de révision modérateur',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Fanitsiana ilaina amin’ny tolotrao',
    defaultTitleFr: 'Ajustements souhaités sur votre contribution',
    defaultMessageMg:
      'Misy fanitsiana vitsivitsy angatahina momba ny « {{preview}} » : {{feedback}}',
    defaultMessageFr:
      'Des précisions sont attendues pour « {{preview}} » : {{feedback}}',
    defaultBadgeText: 'Fanitsiana',
    defaultBadgeType: 'info',
    defaultIconName: 'create-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/profile/myContributions',
    variables: ['preview', 'feedback'],
    sampleVariables: {
      preview: 'Ohabolana iray',
      feedback: 'Veuillez préciser la traduction française.',
    },
  },
  {
    key: 'CONTRIBUTION_REJECTED',
    name: 'Contribution non retenue',
    description:
      'Informe l’auteur avec le motif lorsque la proposition est refusée.',
    category: 'community',
    triggerType: 'EVENT',
    triggerLabel: 'Refus d’une contribution',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Fandraisana anjara tsy voatazona',
    defaultTitleFr: 'Contribution non retenue',
    defaultMessageMg:
      'Tsy voatazona tamin’ity indray mitoraka ity ny « {{preview}} ». {{feedback}}',
    defaultMessageFr:
      'Votre proposition (« {{preview}} ») n’a pas été retenue pour le moment. {{feedback}}',
    defaultBadgeText: 'Tsy voatazona',
    defaultBadgeType: 'info',
    defaultIconName: 'document-text-outline',
    defaultIconColor: '#64748B',
    defaultTargetRoute: '/(screens)/profile/myContributions',
    variables: ['preview', 'feedback'],
    sampleVariables: {
      preview: 'Ohabolana iray',
      feedback: 'Déjà présent dans le catalogue.',
    },
  },
  {
    key: 'REFERRAL_REWARD',
    name: 'Récompense de parrainage',
    description:
      'Prévient le parrain et le filleul dès qu’une inscription via lien d’invitation est validée.',
    category: 'reward',
    triggerType: 'EVENT',
    triggerLabel: 'Validation d’un parrainage',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Valisoa fanasana namana voaray',
    defaultTitleFr: 'Bonus parrainage attribué',
    defaultMessageMg:
      'Tafiditra soa aman-tsara ny fanasana namana. Voaray ny XP sy Vola valisoa.',
    defaultMessageFr:
      'Votre parrainage a été validé. Vos récompenses XP et Vola ont été créditées.',
    defaultBadgeText: 'Fanasana',
    defaultBadgeType: 'reward',
    defaultIconName: 'gift-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/profile/referral',
  },

  // ─── VIP & SÉCURITÉ DU COMPTE ────────────────────────────────────────────
  {
    key: 'USER_VIP_GRANTED',
    name: 'Activation du statut VIP',
    description:
      'Confirme l’activation du statut VIP et la suppression des publicités.',
    category: 'system',
    triggerType: 'EVENT',
    triggerLabel: 'Attribution VIP (Admin / Abonnement)',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Voaray soa aman-tsara ny sata VIP',
    defaultTitleFr: 'Votre statut VIP est activé',
    defaultMessageMg:
      'Misitraka ny tombontsoa VIP ianao ({{durationMg}}) : tsy misy dokambarotra intsony ao amin’ny fampiharana.',
    defaultMessageFr:
      'Votre accès VIP ({{durationFr}}) est actif : l’ensemble des publicités est désormais désactivé.',
    defaultBadgeText: 'VIP',
    defaultBadgeType: 'reward',
    defaultIconName: 'crown',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(tabs)/profil',
    variables: ['durationMg', 'durationFr'],
    sampleVariables: { durationMg: '30 andro', durationFr: '30 jours' },
  },
  {
    key: 'USER_VIP_EXTENDED',
    name: 'Prolongation du statut VIP',
    description:
      'Confirme l’ajout de jours supplémentaires à un accès VIP actif.',
    category: 'system',
    triggerType: 'EVENT',
    triggerLabel: 'Prolongation VIP (Admin)',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Nalava +{{addedDays}} andro ny VIP anao',
    defaultTitleFr: 'Statut VIP prolongé de +{{addedDays}} jours',
    defaultMessageMg:
      'Nahazo fanampiny +{{addedDays}} andro ny sata VIP anao. Misaotra manohana ny Kanto MG.',
    defaultMessageFr:
      'Votre statut VIP bénéficie de +{{addedDays}} jours supplémentaires. Merci pour votre soutien.',
    defaultBadgeText: 'VIP',
    defaultBadgeType: 'reward',
    defaultIconName: 'crown',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(tabs)/profil',
    variables: ['addedDays'],
    sampleVariables: { addedDays: 30 },
  },
  {
    key: 'USER_VIP_EXPIRING_SOON',
    name: 'Expiration VIP imminente (J-3)',
    description:
      'Rappel automatique 3 jours avant la fin de validité d’un statut VIP temporaire.',
    category: 'system',
    triggerType: 'CRON',
    triggerLabel: 'Cron quotidien 02h00 UTC (J-3)',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Ho tapitra afaka {{daysRemaining}} andro ny VIP anao',
    defaultTitleFr: 'Votre statut VIP expire dans {{daysRemaining}} jours',
    defaultMessageMg:
      'Hifarana tsy ho ela ny tombontsoa VIP anao. Voatahiry avokoa ny fandrosoanao sy ireo votoaty notehirizinao.',
    defaultMessageFr:
      'Votre avantage VIP arrive bientôt à échéance. Toutes vos progressions et favoris restent conservés.',
    defaultBadgeText: 'VIP',
    defaultBadgeType: 'info',
    defaultIconName: 'time-outline',
    defaultIconColor: '#C58B38',
    defaultTargetRoute: '/(screens)/subscription',
    variables: ['daysRemaining'],
    sampleVariables: { daysRemaining: 3 },
  },
  {
    key: 'USER_VIP_EXPIRED',
    name: 'Expiration du statut VIP',
    description:
      'Informe du retour automatique au statut Standard à l’échéance.',
    category: 'system',
    triggerType: 'CRON',
    triggerLabel: 'Cron quotidien 02h00 UTC',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Tapitra ny fe-potoana VIP anao',
    defaultTitleFr: 'Votre statut VIP a expiré',
    defaultMessageMg:
      'Niverina amin’ny sata Standard ny kaontinao. Voatahiry tanteraka ny fandrosoanao rehetra.',
    defaultMessageFr:
      'Votre compte est repassé au statut Standard. L’ensemble de votre progression est conservé.',
    defaultBadgeText: 'Standard',
    defaultBadgeType: 'info',
    defaultIconName: 'information-circle-outline',
    defaultIconColor: '#64748B',
    defaultTargetRoute: '/(tabs)/profil',
  },
  {
    key: 'USER_VIP_REVOKED',
    name: 'Révocation administrative VIP',
    description:
      'Informe lors du rétablissement manuel du compte au statut Standard.',
    category: 'system',
    triggerType: 'EVENT',
    triggerLabel: 'Action administrateur',
    channels: { push: true, inApp: true, email: false },
    defaultEnabled: true,
    defaultTitleMg: 'Fanavaozana ny satan’ny kaonty',
    defaultTitleFr: 'Mise à jour du statut de votre compte',
    defaultMessageMg:
      'Naverina amin’ny sata Standard ny kaontinao.{{reasonSuffix}}',
    defaultMessageFr:
      'Votre compte a été rétabli au statut Standard par l’administration.{{reasonSuffix}}',
    defaultBadgeText: 'Kaonty',
    defaultBadgeType: 'info',
    defaultIconName: 'information-circle-outline',
    defaultIconColor: '#64748B',
    defaultTargetRoute: '/(tabs)/profil',
    variables: ['reasonSuffix'],
    sampleVariables: { reasonSuffix: '' },
  },
  {
    key: 'SECURITY_PASSWORD_CHANGED',
    name: 'Sécurité : mot de passe modifié ou ajouté',
    description:
      'Alerte critique non désactivable lors d’une modification ou d’un ajout de mot de passe.',
    category: 'system',
    triggerType: 'EVENT',
    triggerLabel: 'Changement de mot de passe',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Fiarovana : novana ny tenimiafina',
    defaultTitleFr: 'Sécurité : mot de passe mis à jour',
    defaultMessageMg:
      'Voaova ny tenimiafin’ny kaontinao. Raha tsy ianao no nanao izany dia ovao haingana ary ampahafantaro ny ekipa.',
    defaultMessageFr:
      'Le mot de passe de votre compte Kanto a été modifié. Si vous n’êtes pas à l’origine de cette action, sécurisez votre compte.',
    defaultBadgeText: 'Fiarovana',
    defaultBadgeType: 'info',
    defaultIconName: 'shield-checkmark',
    defaultIconColor: '#C0392B',
    defaultTargetRoute: '/(screens)/profile/securitySettings',
  },
  {
    key: 'SECURITY_NEW_DEVICE_LOGIN',
    name: 'Sécurité : connexion sur un nouvel appareil',
    description:
      'Alerte critique non désactivable envoyée par notification et e-mail lorsqu’un compte se connecte sur un autre appareil.',
    category: 'system',
    triggerType: 'EVENT',
    triggerLabel: 'Nouvel appareil détecté',
    channels: { push: true, inApp: true, email: true },
    defaultEnabled: true,
    defaultTitleMg: 'Fiarovana : fidirana avy amin’ny fitaovana vaovao',
    defaultTitleFr: 'Sécurité : nouvelle connexion détectée',
    defaultMessageMg:
      'Niditra tamin’ny fitaovana vaovao ({{deviceLabel}}) ny kaontinao Kanto. Raha tsy ianao no nanao izany dia ovao haingana ny tenimiafinao.',
    defaultMessageFr:
      'Votre compte Kanto vient d’être connecté depuis un nouvel appareil ({{deviceLabel}}). Si ce n’était pas vous, sécurisez votre compte immédiatement.',
    defaultBadgeText: 'Fiarovana',
    defaultBadgeType: 'info',
    defaultIconName: 'shield-checkmark',
    defaultIconColor: '#C0392B',
    defaultTargetRoute: '/(screens)/profile/securitySettings',
    variables: ['deviceLabel'],
    sampleVariables: {
      deviceLabel: 'iPhone · Application Kanto',
    },
  },
];
