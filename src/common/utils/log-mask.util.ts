/**
 * Masque une adresse e-mail pour les journaux (logs) sans exposer de donnée personnelle en clair.
 * Ex : "kevine.dev@kanto.mg" -> "kev***@kanto.mg"
 */
export function maskEmailForLog(email?: string | null): string {
  const clearEmail = typeof email === 'string' ? email.trim() : '';
  if (!clearEmail || !clearEmail.includes('@')) {
    return '—';
  }

  const [username, domain] = clearEmail.split('@');
  if (!domain) {
    return '—';
  }

  let maskedUser: string;
  if (username.length <= 2) {
    maskedUser = `${username[0]}***`;
  } else if (username.length <= 4) {
    maskedUser = `${username.slice(0, 2)}***`;
  } else {
    maskedUser = `${username.slice(0, 3)}***`;
  }

  return `${maskedUser}@${domain}`;
}
