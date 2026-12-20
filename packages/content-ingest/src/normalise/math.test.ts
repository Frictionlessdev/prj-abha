import { describe, expect, it } from 'vitest';
import { applySubSuperscripts } from './math.js';
import type { RawTextItem } from '../pdf/extract.js';

function item(str: string, overrides: Partial<RawTextItem> = {}): RawTextItem {
  return { str, fontSize: 12, x: 0, y: 0, width: str.length * 6, hasEOL: false, ...overrides };
}

describe('applySubSuperscripts', () => {
  it('merges a small raised digit into the preceding item as a Unicode superscript', () => {
    const result = applySubSuperscripts([
      item('cm', { fontSize: 12, x: 0, y: 100, width: 12 }),
      item('3', { fontSize: 7, x: 12, y: 104, width: 4 }),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]?.str).toBe('cm³');
  });

  it('merges a small lowered digit into the preceding item as a Unicode subscript', () => {
    const result = applySubSuperscripts([
      item('H', { fontSize: 12, x: 0, y: 100, width: 8 }),
      item('2', { fontSize: 7, x: 8, y: 96, width: 4 }),
      item('O', { fontSize: 12, x: 12, y: 100, width: 8 }),
    ]);
    expect(result.map((r) => r.str).join('')).toBe('H₂O');
  });

  it('falls back to a LaTeX-style wrap for a multi-letter exponent with no Unicode form', () => {
    const result = applySubSuperscripts([
      item('x', { fontSize: 12, x: 0, y: 100, width: 6 }),
      item('th', { fontSize: 7, x: 6, y: 104, width: 6 }),
    ]);
    expect(result[0]?.str).toBe('x^{th}');
  });

  it('leaves same-size items untouched (no false positive on ordinary text)', () => {
    const items = [item('normal', { fontSize: 12, x: 0, y: 100 }), item('text', { fontSize: 12, x: 40, y: 100 })];
    expect(applySubSuperscripts(items)).toHaveLength(2);
  });

  it('does not merge a small item whose baseline is not actually offset', () => {
    const result = applySubSuperscripts([
      item('ab', { fontSize: 12, x: 0, y: 100, width: 12 }),
      item('c', { fontSize: 7, x: 12, y: 100, width: 4 }), // small font, but same baseline - not a script
    ]);
    expect(result).toHaveLength(2);
  });
});
