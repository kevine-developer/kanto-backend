/**
 * Supprime les diacritiques et accents Unicode d'une chaîne de texte.
 */
export function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Transforme une chaîne de texte en slug URL sécurisé et normalisé.
 * Supprime les diacritiques, accents, caractères spéciaux et espaces consécutifs.
 */
export function slugify(text: string): string {
  return stripDiacritics(text.toString().toLowerCase())
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
}
