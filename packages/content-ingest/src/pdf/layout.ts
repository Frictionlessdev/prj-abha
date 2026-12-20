import type { RawPage, RawTextItem } from './extract.js';
import { applySubSuperscripts } from '../normalise/math.js';

/**
 * Thresholds derived empirically by probing the real Grade 8 Science
 * "Curiosity" PDFs (hecu101.pdf, hecu103.pdf) - see docs/STATUS.md T1.1
 * notes. Not from any spec: NCERT doesn't publish a layout grammar, so this
 * is a heuristic validated against the real 13 chapters during the manual
 * acceptance pass, not a guarantee for other books.
 */
export const BODY_FONT_SIZE = 12;
export const HEADING_FONT_MIN = 12.5;
export const HEADER_FOOTER_FONT_MAX = 10;
export const MARGIN_BAND_PT = 90;

/** One reconstructed line of body text, in top-to-bottom reading order. */
export interface Line {
  pageNumber: number;
  /** Baseline y of the line (PDF points, larger = higher on the page). */
  y: number;
  /** Median font size of the items making up the line. */
  fontSize: number;
  text: string;
  isHeading: boolean;
}

/**
 * Flat, not font-size-scaled: real line leading in this book is never
 * below ~10pt even for the smallest (9pt header/footer) text, but a
 * superscript glyph's baseline can sit ~4pt off its line's main baseline
 * (confirmed real on chapter 9) - scaling tolerance down for small fonts
 * would split those back out into their own line.
 */
const LINE_Y_TOLERANCE = 5;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

/**
 * Groups items sharing a baseline into lines, tolerant of sub/superscripts
 * riding the same line. Exported so tables.ts can reuse the same row
 * grouping when reconstructing a table region's raw items.
 */
export function groupIntoLines(items: RawTextItem[]): RawTextItem[][] {
  const sorted = [...items].sort((a, b) => b.y - a.y);
  const lines: RawTextItem[][] = [];

  for (const item of sorted) {
    const current = lines.at(-1);
    if (current) {
      const anchorY = current[0]!.y;
      if (Math.abs(item.y - anchorY) <= LINE_Y_TOLERANCE) {
        current.push(item);
        continue;
      }
    }
    lines.push([item]);
  }

  return lines;
}

/** Sorts a line's items left-to-right and joins them, inserting a space across real word gaps. */
function renderLineText(lineItems: RawTextItem[]): string {
  const sorted = applySubSuperscripts([...lineItems].sort((a, b) => a.x - b.x));
  let text = '';
  let prevEndX: number | null = null;

  for (const item of sorted) {
    if (prevEndX !== null) {
      const gap = item.x - prevEndX;
      if (gap > item.fontSize * 0.25) text += ' ';
    }
    text += item.str;
    prevEndX = item.x + item.width;
  }

  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Reconstructs a page's text into reading-order lines, stripping running
 * headers/footers (small font inside the top/bottom margin band) and
 * flagging headings (font size above the body-text threshold). Blank lines
 * (table bullet glyphs etc. that normalise away to nothing) are dropped.
 *
 * Known limitation (observed on real pages, accepted for this PoC): a
 * sidebar callout sharing a baseline y with the main text column gets
 * merged into one line, since this is a flat Y-then-X sort with no
 * multi-column awareness. Rare enough in the source textbook not to be
 * worth a column-detection pass for Sprint 1.
 */
export function layoutPage(page: RawPage): Line[] {
  const rawLines = groupIntoLines(page.items);
  const lines: Line[] = [];

  for (const lineItems of rawLines) {
    const text = renderLineText(lineItems);
    if (!text) continue;

    const fontSize = median(lineItems.map((i) => i.fontSize));
    const y = Math.max(...lineItems.map((i) => i.y));

    const inMarginBand = y > page.height - MARGIN_BAND_PT || y < MARGIN_BAND_PT;
    if (inMarginBand && fontSize <= HEADER_FOOTER_FONT_MAX) continue;

    lines.push({
      pageNumber: page.pageNumber,
      y,
      fontSize,
      text,
      isHeading: fontSize > HEADING_FONT_MIN,
    });
  }

  return lines;
}

export function layoutDocument(pages: RawPage[]): Line[] {
  return pages.flatMap(layoutPage);
}
