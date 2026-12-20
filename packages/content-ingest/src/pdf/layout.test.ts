import { describe, expect, it } from 'vitest';
import { layoutPage } from './layout.js';
import type { RawPage, RawTextItem } from './extract.js';

function item(str: string, overrides: Partial<RawTextItem> = {}): RawTextItem {
  return { str, fontSize: 12, x: 0, y: 0, width: str.length * 6, hasEOL: false, ...overrides };
}

const PAGE_HEIGHT = 800;

describe('layoutPage', () => {
  it('strips small-font text inside the top and bottom margin bands (running headers/footers)', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('Chapter 3 — Health', { fontSize: 9, x: 0, y: 780 }), // top margin, small font: header
        item('42', { fontSize: 9, x: 0, y: 20 }), // bottom margin, small font: page number
        item('Real body text here', { fontSize: 12, x: 0, y: 400 }), // body
      ],
    };
    const lines = layoutPage(page);
    expect(lines.map((l) => l.text)).toEqual(['Real body text here']);
  });

  it('does not strip body-sized text that happens to fall in the margin band', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [item('Large text near the edge', { fontSize: 12, x: 0, y: 785 })],
    };
    const lines = layoutPage(page);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.text).toBe('Large text near the edge');
  });

  it('flags lines above the heading font threshold and not lines at or below it', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('9.1 A Real Heading', { fontSize: 16.3, x: 0, y: 500 }),
        item('Ordinary body text.', { fontSize: 12, x: 0, y: 450 }),
      ],
    };
    const lines = layoutPage(page);
    expect(lines.find((l) => l.text.includes('Heading'))?.isHeading).toBe(true);
    expect(lines.find((l) => l.text.includes('Ordinary'))?.isHeading).toBe(false);
  });

  it('reconstructs left-to-right reading order even when items arrive out of x order', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('world', { x: 50, y: 400, width: 30 }),
        item('hello', { x: 0, y: 400, width: 30 }),
      ],
    };
    const lines = layoutPage(page);
    expect(lines[0]?.text).toBe('hello world');
  });

  it('groups a sub/superscript riding a few points off the main baseline into the same line', () => {
    // Confirmed real on chapter 9: "kg/m" + a separate raised "3" item ~4pt above baseline.
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('kg/m', { fontSize: 12, x: 0, y: 400, width: 24 }),
        item('3', { fontSize: 6.6, x: 24, y: 404, width: 4 }),
        item('.', { fontSize: 11.4, x: 28, y: 400, width: 3 }),
      ],
    };
    const lines = layoutPage(page);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.text).toBe('kg/m³.');
  });

  it('drops lines that normalise to empty text', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [item('   ', { x: 0, y: 400 })],
    };
    expect(layoutPage(page)).toHaveLength(0);
  });
});
