import { EventLocationScope } from '../../generated/prisma/client.js';
import {
  buildEventLocationFilterConditions,
  resolveEventLocationMetadata,
} from './event-location.util.js';

describe('Event Location Metadata & Filtering', () => {
  it('déduit MADAGASCAR et ville depuis un lieu physique à Madagascar', () => {
    const res = resolveEventLocationMetadata({
      location: 'Palais des Sports Mahamasina, Antananarivo',
    });
    expect(res).toEqual({
      locationScope: EventLocationScope.MADAGASCAR,
      country: 'Madagascar',
      city: 'Antananarivo',
      isOnline: false,
    });
  });

  it('déduit DIASPORA, pays et ville depuis une ville de la diaspora', () => {
    const res = resolveEventLocationMetadata({
      location: 'Salle festive Paris 13e',
    });
    expect(res).toEqual({
      locationScope: EventLocationScope.DIASPORA,
      country: 'France',
      city: 'Paris',
      isOnline: false,
    });
  });

  it('déduit ONLINE pour un événement applicatif ou visio', () => {
    const res = resolveEventLocationMetadata({
      location: 'Fampiharana Kanto MG',
    });
    expect(res).toEqual({
      locationScope: EventLocationScope.ONLINE,
      country: null,
      city: null,
      isOnline: true,
    });
  });

  it('respecte HYBRID lorsque lieu physique + flag en ligne sont combinés', () => {
    const res = resolveEventLocationMetadata({
      location: 'Lyon & Visio Zoom',
      locationScope: EventLocationScope.HYBRID,
      country: 'France',
      city: 'Lyon',
    });
    expect(res.locationScope).toBe(EventLocationScope.HYBRID);
    expect(res.isOnline).toBe(true);
    expect(res.country).toBe('France');
    expect(res.city).toBe('Lyon');
  });

  it('construit des conditions Prisma rétrocompatibles pour DIASPORA et MADAGASCAR', () => {
    const diasporaCond = buildEventLocationFilterConditions({
      locationScope: 'DIASPORA',
    });
    expect(diasporaCond.length).toBe(1);
    expect(diasporaCond[0].OR.length).toBeGreaterThan(3);

    const cityCond = buildEventLocationFilterConditions({
      city: 'Montréal',
    });
    expect(cityCond).toEqual([
      {
        OR: [
          { city: { contains: 'Montréal', mode: 'insensitive' } },
          { location: { contains: 'Montréal', mode: 'insensitive' } },
        ],
      },
    ]);
  });
});
