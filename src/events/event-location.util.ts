import { EventLocationScope } from '../../generated/prisma/client.js';

export interface ResolvedEventLocation {
  locationScope: EventLocationScope;
  country: string | null;
  city: string | null;
  isOnline: boolean;
}

const MADAGASCAR_CITY_MAP: Array<{ pattern: RegExp; city: string }> = [
  { pattern: /\b(antananarivo|tana|ivato|analakely|anosy)\b/i, city: 'Antananarivo' },
  { pattern: /\b(toamasina|tamatave)\b/i, city: 'Toamasina' },
  { pattern: /\b(mahajanga|majunga)\b/i, city: 'Mahajanga' },
  { pattern: /\b(fianarantsoa|fianar)\b/i, city: 'Fianarantsoa' },
  { pattern: /\b(antsiranana|di[eé]go|diego-suarez)\b/i, city: 'Antsiranana' },
  { pattern: /\b(toliara|tul[eé]ar)\b/i, city: 'Toliara' },
  { pattern: /\b(antsirabe)\b/i, city: 'Antsirabe' },
  { pattern: /\b(nosy[\s-]*be)\b/i, city: 'Nosy Be' },
  { pattern: /\b(morondava)\b/i, city: 'Morondava' },
  { pattern: /\b(tolagnaro|fort[\s-]*dauphin)\b/i, city: 'Tolagnaro' },
  { pattern: /\b(sainte[\s-]*marie|nosy[\s-]*boraha)\b/i, city: 'Sainte-Marie' },
  { pattern: /\b(ambohimanga)\b/i, city: 'Ambohimanga' },
];

const DIASPORA_LOCATION_MAP: Array<{
  pattern: RegExp;
  country: string;
  city?: string;
}> = [
  { pattern: /\b(paris|ile-de-france|idf)\b/i, country: 'France', city: 'Paris' },
  { pattern: /\b(lyon)\b/i, country: 'France', city: 'Lyon' },
  { pattern: /\b(marseille)\b/i, country: 'France', city: 'Marseille' },
  { pattern: /\b(toulouse)\b/i, country: 'France', city: 'Toulouse' },
  { pattern: /\b(bordeaux)\b/i, country: 'France', city: 'Bordeaux' },
  { pattern: /\b(lille)\b/i, country: 'France', city: 'Lille' },
  { pattern: /\b(saint[\s-]*denis|la r[eé]union|reunion)\b/i, country: 'La Réunion', city: 'Saint-Denis' },
  { pattern: /\b(france)\b/i, country: 'France' },
  { pattern: /\b(montr[eé]al)\b/i, country: 'Canada', city: 'Montréal' },
  { pattern: /\b(qu[eé]bec)\b/i, country: 'Canada', city: 'Québec' },
  { pattern: /\b(ottawa|toronto|canada)\b/i, country: 'Canada' },
  { pattern: /\b(gen[eè]ve)\b/i, country: 'Suisse', city: 'Genève' },
  { pattern: /\b(lausanne|suisse)\b/i, country: 'Suisse' },
  { pattern: /\b(bruxelles|belgique)\b/i, country: 'Belgique', city: 'Bruxelles' },
  { pattern: /\b(londres|london|uk|royaume[\s-]*uni)\b/i, country: 'Royaume-Uni', city: 'Londres' },
];

const ONLINE_PATTERN =
  /\b(en ligne|online|virtuel|visio|zoom|meet|teams|discord|youtube|fampiharana kanto|kanto live|an-tserasera|webinaire|livestream)\b/i;

export function resolveEventLocationMetadata(input: {
  location?: string | null;
  locationScope?: EventLocationScope | string | null;
  country?: string | null;
  city?: string | null;
  isOnline?: boolean | null;
}): ResolvedEventLocation {
  const rawLoc = (input.location || '').trim();
  const explicitCountry = input.country?.trim() || null;
  const explicitCity = input.city?.trim() || null;

  const isExplicitOnline = Boolean(input.isOnline) || ONLINE_PATTERN.test(rawLoc);

  // 1. Si scope explicitement fourni
  if (input.locationScope) {
    const scope = input.locationScope as EventLocationScope;
    if (scope === EventLocationScope.ONLINE) {
      return {
        locationScope: EventLocationScope.ONLINE,
        country: explicitCountry,
        city: explicitCity,
        isOnline: true,
      };
    }
    return {
      locationScope: scope,
      country:
        explicitCountry ||
        (scope === EventLocationScope.MADAGASCAR ? 'Madagascar' : null),
      city: explicitCity,
      isOnline:
        scope === EventLocationScope.HYBRID
          ? true
          : Boolean(input.isOnline ?? false),
    };
  }

  // 2. Déduction non destructive depuis les champs texte pour les événements existants
  for (const m of MADAGASCAR_CITY_MAP) {
    if (m.pattern.test(rawLoc) || (explicitCity && m.pattern.test(explicitCity))) {
      return {
        locationScope: isExplicitOnline
          ? EventLocationScope.HYBRID
          : EventLocationScope.MADAGASCAR,
        country: explicitCountry || 'Madagascar',
        city: explicitCity || m.city,
        isOnline: isExplicitOnline,
      };
    }
  }

  if (/\bmadagascar\b/i.test(rawLoc) || /^madagascar$/i.test(explicitCountry || '')) {
    return {
      locationScope: isExplicitOnline
        ? EventLocationScope.HYBRID
        : EventLocationScope.MADAGASCAR,
      country: 'Madagascar',
      city: explicitCity,
      isOnline: isExplicitOnline,
    };
  }

  for (const d of DIASPORA_LOCATION_MAP) {
    if (
      d.pattern.test(rawLoc) ||
      (explicitCity && d.pattern.test(explicitCity)) ||
      (explicitCountry && d.pattern.test(explicitCountry))
    ) {
      return {
        locationScope: isExplicitOnline
          ? EventLocationScope.HYBRID
          : EventLocationScope.DIASPORA,
        country: explicitCountry || d.country,
        city: explicitCity || d.city || null,
        isOnline: isExplicitOnline,
      };
    }
  }

  if (explicitCountry && explicitCountry.toLowerCase() !== 'madagascar') {
    return {
      locationScope: isExplicitOnline
        ? EventLocationScope.HYBRID
        : EventLocationScope.DIASPORA,
      country: explicitCountry,
      city: explicitCity,
      isOnline: isExplicitOnline,
    };
  }

  return {
    locationScope: EventLocationScope.ONLINE,
    country: explicitCountry,
    city: explicitCity,
    isOnline: true,
  };
}

export function buildEventLocationFilterConditions(params: {
  locationScope?: string;
  country?: string;
  city?: string;
}): any[] {
  const conditions: any[] = [];
  const scope = params.locationScope?.trim().toUpperCase();

  if (scope && scope !== 'ALL') {
    if (scope === 'ONLINE') {
      conditions.push({
        OR: [
          { locationScope: { in: [EventLocationScope.ONLINE, EventLocationScope.HYBRID] } },
          { isOnline: true },
          { location: { contains: 'En ligne', mode: 'insensitive' } },
          { location: { contains: 'Kanto', mode: 'insensitive' } },
          { location: null },
        ],
      });
    } else if (scope === 'MADAGASCAR') {
      conditions.push({
        OR: [
          { locationScope: EventLocationScope.MADAGASCAR },
          { country: { equals: 'Madagascar', mode: 'insensitive' } },
          { location: { contains: 'Madagascar', mode: 'insensitive' } },
          { location: { contains: 'Antananarivo', mode: 'insensitive' } },
          { location: { contains: 'Toamasina', mode: 'insensitive' } },
          { location: { contains: 'Mahajanga', mode: 'insensitive' } },
          { location: { contains: 'Fianarantsoa', mode: 'insensitive' } },
          { location: { contains: 'Antsiranana', mode: 'insensitive' } },
          { location: { contains: 'Toliara', mode: 'insensitive' } },
          { location: { contains: 'Antsirabe', mode: 'insensitive' } },
          { location: { contains: 'Nosy Be', mode: 'insensitive' } },
        ],
      });
    } else if (scope === 'DIASPORA') {
      conditions.push({
        OR: [
          { locationScope: EventLocationScope.DIASPORA },
          {
            AND: [
              { country: { not: null } },
              { country: { not: 'Madagascar' } },
            ],
          },
          { location: { contains: 'Paris', mode: 'insensitive' } },
          { location: { contains: 'Lyon', mode: 'insensitive' } },
          { location: { contains: 'France', mode: 'insensitive' } },
          { location: { contains: 'Montréal', mode: 'insensitive' } },
          { location: { contains: 'Montreal', mode: 'insensitive' } },
          { location: { contains: 'Canada', mode: 'insensitive' } },
          { location: { contains: 'Réunion', mode: 'insensitive' } },
          { location: { contains: 'Suisse', mode: 'insensitive' } },
          { location: { contains: 'Bruxelles', mode: 'insensitive' } },
          { location: { contains: 'Diaspora', mode: 'insensitive' } },
        ],
      });
    } else if (scope === 'HYBRID') {
      conditions.push({ locationScope: EventLocationScope.HYBRID });
    }
  }

  if (params.country && params.country.trim()) {
    const c = params.country.trim();
    conditions.push({
      OR: [
        { country: { contains: c, mode: 'insensitive' } },
        { location: { contains: c, mode: 'insensitive' } },
      ],
    });
  }

  if (params.city && params.city.trim()) {
    const city = params.city.trim();
    conditions.push({
      OR: [
        { city: { contains: city, mode: 'insensitive' } },
        { location: { contains: city, mode: 'insensitive' } },
      ],
    });
  }

  return conditions;
}
