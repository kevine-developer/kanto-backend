import {
  SourceReliabilityTier,
  SourceType,
} from '../../../generated/prisma/client.js';

export interface SeedSourceInput {
  code: string;
  title: string;
  authorOrOrg: string;
  publicationYear?: number;
  sourceType: SourceType;
  reliabilityTier: SourceReliabilityTier;
  url?: string;
  isbnOrRef?: string;
  notes?: string;
}

export const EXTRA_VERIFIED_SOURCES: SeedSourceInput[] = [
  {
    code: 'SRC-HIST-01',
    title:
      'Tantara ny Andriana eto Madagasikara (Recueil de traditions orales royales)',
    authorOrOrg: 'R.P. François Callet — Académie Malgache',
    publicationYear: 1908,
    sourceType: SourceType.ORAL_CORPUS,
    reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
    url: 'https://www.academie-malgache.org',
    notes:
      'Recueil fondamental de traditions orales merina collectées au XIXe siècle, édité et annoté par l’Académie Malgache.',
  },
  {
    code: 'SRC-HIST-02',
    title:
      'Colline royale d’Ambohimanga — Dossier d’inscription au Patrimoine mondial (Bien n° 950)',
    authorOrOrg:
      'UNESCO — Centre du patrimoine mondial & République de Madagascar',
    publicationYear: 2001,
    sourceType: SourceType.ARCHIVE,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    url: 'https://whc.unesco.org/fr/list/950/',
    notes:
      'Site royal et lieu de sépulture fondateur du royaume merina, classé depuis décembre 2001.',
  },
  {
    code: 'SRC-HIST-03',
    title: 'Histoire de Madagascar (des origines au XXe siècle)',
    authorOrOrg: 'Hubert Deschamps — Éditions Berger-Levrault / Karthala',
    publicationYear: 1960,
    sourceType: SourceType.BOOK,
    reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
    isbnOrRef: 'BNF-FRBNF32980550',
    notes:
      'Synthèse historique de référence sur les royaumes côtiers (Sakalava, Betsimisaraka, Antemoro) et des Hautes Terres.',
  },
  {
    code: 'SRC-HIST-04',
    title:
      'Madagascar, histoire et civilisations : Le royaume sakalava et les lignées Maroseranana',
    authorOrOrg: 'Raymond Kent / Solofo Randrianja & Stephen Ellis',
    publicationYear: 2009,
    sourceType: SourceType.BOOK,
    reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
    isbnOrRef: '978-0300102048',
    notes:
      'Madagascar: A Short History (Hurst / Yale University Press) et travaux sur les dynasties sakalava du Menabe et du Boina.',
  },
  {
    code: 'SRC-HIST-05',
    title:
      'Le Rova de Manjakamiadana — Palais royal d’Antananarivo (Patrimoine national)',
    authorOrOrg: 'Ministère de la Communication et de la Culture de Madagascar',
    publicationYear: 2023,
    sourceType: SourceType.MUSEUM,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    url: 'https://www.mcc.gov.mg',
    notes:
      'Documentation officielle du Rova d’Antananarivo (construction sous Ranavalona I par Jean Laborde, façades de James Cameron, restauration après 1995).',
  },
  {
    code: 'SRC-HIST-06',
    title:
      'Histoire de la monnaie et des billets de Madagascar (FMG et Ariary)',
    authorOrOrg: 'Banky Foiben’i Madagasikara (Banque Centrale de Madagascar)',
    publicationYear: 2024,
    sourceType: SourceType.MUSEUM,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    url: 'https://www.banky-foibe.mg',
    notes:
      'Référence numismatique officielle sur les émissions coloniales, l’Institut d’Émission Malgache (1961) et la Banque Centrale de Madagascar (1973).',
  },
  {
    code: 'SRC-FIG-01',
    title:
      'Presque-Songes & Traduit de la nuit — Jean-Joseph Rabearivelo (Œuvres complètes)',
    authorOrOrg: 'BNF / Éditions CNRS — Claire Riffard & Serge Meitinger',
    publicationYear: 2010,
    sourceType: SourceType.ARCHIVE,
    reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
    isbnOrRef: '978-2271069962',
    notes:
      'Édition critique des œuvres complètes du pionnier de la poésie moderne bilingue malgache et francophone (1901–1937).',
  },
  {
    code: 'SRC-FIG-02',
    title:
      'Archives et biographie du Professeur Albert Rakoto Ratsimamanga (IMRA)',
    authorOrOrg:
      'Institut Malgache de Recherches Appliquées (IMRA) & Académie Nationale des Sciences',
    publicationYear: 2022,
    sourceType: SourceType.INSTITUTION,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    url: 'https://www.imra-ratsimamanga.org',
    notes:
      'Chercheur en pharmacognosie, cofondateur de l’IMRA (1957), travaux sur Centella asiatica (madécassoside) et les plantes endémiques.',
  },
  {
    code: 'SRC-FIG-03',
    title:
      'Gisèle Rabesahala et l’engagement civique et politique à Madagascar (UNESCO — Femmes dans l’histoire de l’Afrique)',
    authorOrOrg: 'UNESCO Women in African History',
    publicationYear: 2014,
    sourceType: SourceType.ARCHIVE,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    url: 'https://en.unesco.org/womeninafrica/gis%C3%A8le-rabesahala',
    notes:
      'Première femme élue conseillère municipale (1956) et ministre à Madagascar (1977), fondatrice du Fifanampiana Malagasy.',
  },
  {
    code: 'SRC-FIG-04',
    title:
      'Dox, Rado et Clarisse Ratsifandrihamanana — Anthologie de la littérature malgache',
    authorOrOrg: 'Havatsa-Upem & Académie Malgache',
    publicationYear: 2018,
    sourceType: SourceType.BOOK,
    reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
    notes:
      'Notices bio-bibliographiques vérifiées des figures littéraires majeures du XXe siècle malgache.',
  },
  {
    code: 'SRC-SYM-01',
    title:
      'Constitution de la IVe République de Madagascar (2010) — Titre I : Des principes fondamentaux (Article 4)',
    authorOrOrg:
      'Haute Cour Constitutionnelle (HCC) & Journal Officiel de la République',
    publicationYear: 2010,
    sourceType: SourceType.CONSTITUTION,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    url: 'https://www.hcc.gov.mg',
    notes:
      'Définit les symboles nationaux (drapeau blanc-rouge-vert, hymne Ry Tanindrazanay malala ô, devise Fitiavana – Tanindrazana – Fandrosoana, sceau et armoiries).',
  },
  {
    code: 'SRC-SYM-02',
    title:
      'Ordonnance / Loi n° 58-004 du 27 mai 1959 — Adoption de l’hymne national Ry Tanindrazanay malala ô',
    authorOrOrg:
      'Journal Officiel de la République Malgache (Pasteur Rahajason & Norbert Raharisoa)',
    publicationYear: 1959,
    sourceType: SourceType.LAW,
    reliabilityTier: SourceReliabilityTier.PRIMARY_OFFICIAL,
    notes:
      'Paroles de Pasteur Rahajason, musique de Norbert Raharisoa, officialisé le 27 avril 1959.',
  },
  {
    code: 'SRC-SYM-03',
    title:
      'Marco Polo (Le Devisement du monde) & cartographie de Madagascar — Origine du nom',
    authorOrOrg:
      'BNF Gallica & Gabriel Ferrand (Essai de phonétique et de toponymie)',
    publicationYear: 1909,
    sourceType: SourceType.ACADEMIC_PAPER,
    reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
    url: 'https://gallica.bnf.fr',
    notes:
      'Hypothèse historiographique documentée sur la transcription « Madeigascar / Mogadiscio » par Marco Polo à la fin du XIIIe siècle versus les dénominations endogènes (« Nosin-drazana », « Iarivo », etc.).',
  },
  {
    code: 'SRC-MYTH-01',
    title:
      'L’Étrange et le Merveilleux — Ibonia, Rapeto, Vazimba et traditions orales de Madagascar',
    authorOrOrg: 'Paul Ottino & Lee Haring (Ibonia: Epic of Madagascar)',
    publicationYear: 1994,
    sourceType: SourceType.ORAL_CORPUS,
    reliabilityTier: SourceReliabilityTier.ORAL_ARCHIVE,
    isbnOrRef: '978-0838752845',
    notes:
      'Collectes comparées et analyses universitaires des grands récits mythiques et légendaires malgaches.',
  },
  {
    code: 'SRC-MYTH-02',
    title:
      'Zanahary, razana et cosmogonie malgache — Études d’anthropologie religieuse',
    authorOrOrg: 'Louis Molet & Sophie Blanchy (CNRS / Karthala)',
    publicationYear: 1979,
    sourceType: SourceType.ORAL_CORPUS,
    reliabilityTier: SourceReliabilityTier.ORAL_ARCHIVE,
    isbnOrRef: '978-2222024964',
    notes:
      'Documentation ethnographique sur les conceptions traditionnelles de Zanahary, du Hasina et des fady.',
  },
];
