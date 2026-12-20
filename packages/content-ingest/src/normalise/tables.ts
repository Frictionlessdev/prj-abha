import type { RawPage, RawTextItem } from '../pdf/extract.js';
import { groupIntoLines, layoutPage } from '../pdf/layout.js';
import { applySubSuperscripts } from './math.js';

export interface DetectedTable {
  caption: string;
  markdown: string;
  /** True when the reconstruction isn't fully trusted - report.ts surfaces these for a human to check against the printed page rather than silently accepting a possibly-wrong table. */
  lowConfidence: boolean;
  /** PDF-point y bounds (page-local) consumed by this table, so chunker.ts can exclude these raw lines from normal paragraph flow. */
  topY: number;
  bottomY: number;
}

const CAPTION_PATTERN = /^Table\s+\d+(\.\d+)?\s*[:.]/i;
/** Column-aligned-run detection: a gap this wide between two item x-starts on the same visual row marks a new column. */
const COLUMN_GAP_PT = 25;
/** NCERT activity tables number their data rows ("1. Stone", "2. Metal key ...") - the first such row marks the header/data boundary. */
const ROW_LABEL_PATTERN = /^\d+\.?$/;

function clusterColumns(xs: number[]): number[] {
  const sorted = [...new Set(xs)].sort((a, b) => a - b);
  const bands: number[] = [];
  for (const x of sorted) {
    if (bands.length === 0 || x - bands.at(-1)! > COLUMN_GAP_PT) bands.push(x);
  }
  return bands;
}

/** Nearest band, not "first band at or before x" - a header sub-label (e.g. "(A)") often sits a little right of its column's main x, closer to the next data row's band than to its own if matched one-directionally. */
function bandIndexOf(x: number, bands: number[]): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < bands.length; i++) {
    const dist = Math.abs(x - bands[i]!);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

function cellText(row: RawTextItem[], bandIndex: number, bands: number[]): string {
  return row
    .filter((item) => bandIndexOf(item.x, bands) === bandIndex)
    .map((item) => item.str)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Null means no row-label was found anywhere (low-confidence guess needed) - distinct from a confident real index that just happens to also be 1. */
function findHeaderRowCount(rows: RawTextItem[][]): number | null {
  for (let i = 0; i < rows.length; i++) {
    const leftmost = [...rows[i]!].sort((a, b) => a.x - b.x)[0];
    if (leftmost && ROW_LABEL_PATTERN.test(leftmost.str.trim())) return i;
  }
  return null;
}

function buildTable(caption: string, regionItemsRaw: RawTextItem[]): DetectedTable {
  const regionItems = regionItemsRaw.filter((item) => item.str.trim() !== '');
  const visualRows = groupIntoLines(regionItems)
    .map((row) => applySubSuperscripts([...row].sort((a, b) => a.x - b.x)))
    .sort((a, b) => b[0]!.y - a[0]!.y);

  const topY = Math.max(...regionItems.map((i) => i.y));
  const bottomY = Math.min(...regionItems.map((i) => i.y));

  if (visualRows.length < 2) {
    return { caption, markdown: '', lowConfidence: true, topY, bottomY };
  }

  const foundHeaderRowCount = findHeaderRowCount(visualRows);
  const headerRowCount = Math.max(foundHeaderRowCount ?? 1, 1);
  const headerRows = visualRows.slice(0, headerRowCount);
  const dataRows = visualRows.slice(headerRowCount);

  // Data rows are single-line and cleanly aligned - a much more reliable
  // source of column x-bands than the header, whose wrapped sub-labels
  // (e.g. "(A)" under a 4-line-wrapped header) jitter in x. Falls back to
  // the header's own x values only if there are no data rows to anchor on.
  const bandSourceItems = dataRows.length > 0 ? dataRows.flat() : headerRows.flat();
  const bands = clusterColumns(bandSourceItems.map((i) => i.x));
  const headerCells = bands.map((_, bi) =>
    headerRows
      .map((row) => cellText(row, bi, bands))
      .filter(Boolean)
      .join(' ')
      .trim(),
  );
  const dataRowCells = dataRows.map((row) => bands.map((_, bi) => cellText(row, bi, bands)));

  const lowConfidence =
    bands.length < 2 ||
    dataRowCells.length === 0 ||
    foundHeaderRowCount === null ||
    dataRowCells.some((row) => row.every((cell) => cell === ''));

  const markdown = [
    `| ${headerCells.join(' | ')} |`,
    `| ${bands.map(() => '---').join(' | ')} |`,
    ...dataRowCells.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n');

  return { caption, markdown, lowConfidence, topY, bottomY };
}

/**
 * Finds "Table N.N: ..." captions on a page and reconstructs the
 * column-aligned content below each one (down to the next heading or
 * table caption) as a GitHub Markdown table. Confirmed real on chapter 9's
 * Table 9.2: column x-bands line up cleanly between a wrapped multi-line
 * header and single-line data rows. Anything that doesn't fit that shape
 * is still emitted, but flagged `lowConfidence` for manual review rather
 * than silently trusted.
 */
export function detectTables(page: RawPage): DetectedTable[] {
  const lines = layoutPage(page);
  const tables: DetectedTable[] = [];

  for (let i = 0; i < lines.length; i++) {
    const caption = lines[i]!;
    if (!CAPTION_PATTERN.test(caption.text)) continue;

    let endY = -Infinity;
    for (let j = i + 1; j < lines.length; j++) {
      const candidate = lines[j]!;
      if (candidate.isHeading || CAPTION_PATTERN.test(candidate.text)) {
        endY = candidate.y;
        break;
      }
    }

    const regionItems = page.items.filter((item) => item.y < caption.y && item.y > endY);
    if (regionItems.length === 0) continue;

    tables.push(buildTable(caption.text, regionItems));
  }

  return tables;
}
