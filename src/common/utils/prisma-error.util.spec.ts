import { describe, it, expect } from '@jest/globals';
import { isPrismaErrorCode, isPrismaUniqueError } from './prisma-error.util.js';

describe('prisma-error.util', () => {
  it('détecte les erreurs Prisma P2002 et autres codes sans cast dangereux', () => {
    expect(isPrismaUniqueError({ code: 'P2002' })).toBe(true);
    expect(isPrismaUniqueError({ code: 'P2025' })).toBe(false);
    expect(isPrismaErrorCode({ code: 'P2025' }, 'P2025')).toBe(true);
    expect(isPrismaUniqueError(null)).toBe(false);
    expect(isPrismaUniqueError('P2002')).toBe(false);
  });
});
