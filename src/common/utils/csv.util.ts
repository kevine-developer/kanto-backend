/**
 * Protection contre l'injection de formules dans les exports CSV (CWE-1236).
 * Neutralise les préfixes `=, +, -, @, \t, \r` avec une apostrophe et échappe les guillemets.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }

  let str: string;
  if (typeof value === 'string') {
    str = value;
  } else if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    str = String(value);
  } else if (value instanceof Date) {
    str = value.toISOString();
  } else {
    str = JSON.stringify(value) ?? '';
  }

  if (/^[=+\-@\t\r]/.test(str.trimStart()) || /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}
