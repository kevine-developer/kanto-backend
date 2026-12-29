/**
 * Échappe les caractères HTML spéciaux afin de prévenir toute injection XSS
 * dans les vues serveur et gabarits e-mail.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
