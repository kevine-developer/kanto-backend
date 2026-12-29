import { sanitizeCsvCell } from './csv.util.js';
import { maskEmailForLog } from './log-mask.util.js';
import { escapeHtml } from './html.util.js';
import { startOfUtcDay, toUtcDateKey } from './date.util.js';

describe('Shared backend common utils', () => {
  describe('sanitizeCsvCell', () => {
    it('neutralizes CSV formula prefixes (CWE-1236) and escapes quotes', () => {
      expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe(
        '"\'=CMD|""/C calc""!A0"',
      );
      expect(sanitizeCsvCell('+1+1')).toBe('"\'+1+1"');
      expect(sanitizeCsvCell(' -2+3')).toBe('"\' -2+3"');
      expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
      expect(sanitizeCsvCell(null)).toBe('""');
      expect(sanitizeCsvCell('Manao ahoana')).toBe('"Manao ahoana"');
    });
  });

  describe('maskEmailForLog', () => {
    it('masks email addresses safely for logs', () => {
      expect(maskEmailForLog('ab@kanto.mg')).toBe('a***@kanto.mg');
      expect(maskEmailForLog('jean@kanto.mg')).toBe('je***@kanto.mg');
      expect(maskEmailForLog('kevine.dev@kanto.mg')).toBe('kev***@kanto.mg');
      expect(maskEmailForLog('invalid')).toBe('—');
      expect(maskEmailForLog(null)).toBe('—');
    });
  });

  describe('escapeHtml', () => {
    it('escapes HTML special characters and nullish values', () => {
      expect(escapeHtml('<script>"x"&\'y\'</script>')).toBe(
        '&lt;script&gt;&quot;x&quot;&amp;&#039;y&#039;&lt;/script&gt;',
      );
      expect(escapeHtml(undefined)).toBe('');
    });
  });

  describe('date.util', () => {
    it('computes UTC start of day and YYYY-MM-DD key', () => {
      const sample = new Date('2026-12-29T20:15:30.456Z');
      expect(startOfUtcDay(sample).toISOString()).toBe(
        '2026-12-29T00:00:00.000Z',
      );
      expect(toUtcDateKey(sample)).toBe('2026-12-29');
    });
  });
});
