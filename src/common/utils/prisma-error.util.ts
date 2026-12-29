/**
 * Helpers typés pour identifier les codes d'erreur Prisma sans `any` ni chaînes magiques dispersées.
 */
export function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}

/**
 * Indique si l'erreur correspond à une violation de contrainte d'unicité Prisma (P2002).
 */
export function isPrismaUniqueError(error: unknown): boolean {
  return isPrismaErrorCode(error, 'P2002');
}
