/**
 * Normalise et enrichit les termes de recherche oratoire malgache
 * (apostrophes et variantes orthographiques Rasavolagna / Rasavôlagna / Rasavôlana).
 */
export function expandOratorySearchTerms(rawSearch: string): string[] {
  const trimmed = rawSearch.trim();
  if (!trimmed) return [];

  const straight = trimmed.replace(/[’‘`]/g, "'");
  const curly = trimmed.replace(/'/g, '’');
  const terms = new Set<string>([trimmed, straight, curly]);

  const folded = straight
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (folded.includes('rasavol')) {
    terms.add('Rasavôlagna');
    terms.add('Rasavolagna');
    terms.add('Rasavôlana');
    terms.add('Rasavolana');
  }

  return Array.from(terms);
}
