import type { RawTextItem } from '../pdf/extract.js';

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵',
  '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', 'n': 'ⁿ', 'i': 'ⁱ',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅',
  '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎',
};

/**
 * Confirmed real on chapter 9 ("kg/m" + a separate raised "3"): a
 * sub/superscript glyph renders at a noticeably smaller font than the base
 * text it attaches to.
 */
const SMALL_FONT_RATIO = 0.75;
/** Minimum baseline y-offset (points) for a small glyph to count as raised/lowered rather than just jitter. */
const BASELINE_OFFSET_MIN = 1.5;

function toScriptChars(token: string, map: Record<string, string>): string | null {
  let out = '';
  for (const ch of token) {
    const mapped = map[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

/**
 * Merges small, baseline-offset items (sub/superscripts) into the
 * preceding item's text within one line, in x-sorted order. Uses real
 * Unicode sub/superscript characters when every character of the token has
 * one (digits, +-=()); falls back to a LaTeX-style `^{...}`/`_{...}` wrap
 * for anything else (e.g. multi-letter exponents), rather than silently
 * dropping the distinction between "m3" and "m³".
 */
export function applySubSuperscripts(xSortedLineItems: RawTextItem[]): RawTextItem[] {
  if (xSortedLineItems.length === 0) return xSortedLineItems;

  const bodyFontSize = Math.max(...xSortedLineItems.map((i) => i.fontSize));
  const baselineY = xSortedLineItems.find((i) => i.fontSize === bodyFontSize)?.y ?? xSortedLineItems[0]!.y;

  const result: RawTextItem[] = [];
  for (const item of xSortedLineItems) {
    const isSmall = item.fontSize <= bodyFontSize * SMALL_FONT_RATIO;
    const offset = item.y - baselineY;
    const prev = result.at(-1);

    if (isSmall && prev && Math.abs(offset) >= BASELINE_OFFSET_MIN && item.str.trim() !== '') {
      const isSuperscript = offset > 0;
      const map = isSuperscript ? SUPERSCRIPT_MAP : SUBSCRIPT_MAP;
      const scripted = toScriptChars(item.str, map) ?? (isSuperscript ? `^{${item.str}}` : `_{${item.str}}`);
      prev.str += scripted;
      prev.width += item.width;
      continue;
    }
    result.push({ ...item });
  }
  return result;
}
