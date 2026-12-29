export const DEFAULT_TIMEZONE = 'Indian/Antananarivo';

/**
 * Valide un fuseau horaire IANA et retourne 'Indian/Antananarivo' par défaut.
 */
export function normalizeTimezone(tz?: string): string {
  if (!tz || typeof tz !== 'string') return DEFAULT_TIMEZONE;
  const trimmed = tz.trim();
  if (!trimmed) return DEFAULT_TIMEZONE;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return trimmed;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

/**
 * Retourne le début de journée UTC (00:00:00.000Z) correspondant à la date donnée.
 */
export function startOfUtcDay(date: Date = new Date()): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

/**
 * Retourne la clé de date UTC au format YYYY-MM-DD.
 */
export function toUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}

/**
 * Retourne la date locale au format YYYY-MM-DD dans le fuseau horaire donné.
 */
export function getLocalDateKey(
  date: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const safeTz = normalizeTimezone(timeZone);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Calcule le décalage UTC (en ms) d'un fuseau horaire à un instant donné.
 */
function getTimezoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  const hour = get('hour') === 24 ? 0 : get('hour');
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    hour,
    get('minute'),
    get('second'),
  );
  return asUtc - date.getTime();
}

/**
 * Calcule l'instant exact de fin de journée (23:59:59.999) pour dateKey dans timeZone.
 */
export function getEndOfLocalDay(
  dateKey: string,
  timeZone: string = DEFAULT_TIMEZONE,
): Date {
  const safeTz = normalizeTimezone(timeZone);
  const [y, m, d] = dateKey.split('-').map(Number);
  const approxEndUtc = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 0));
  const offset = getTimezoneOffsetMs(approxEndUtc, safeTz);
  return new Date(approxEndUtc.getTime() - offset + 999);
}
