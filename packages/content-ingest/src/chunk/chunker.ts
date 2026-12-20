import type { RawPage } from '../pdf/extract.js';
import { layoutPage } from '../pdf/layout.js';
import { detectTables } from '../normalise/tables.js';

export interface Chunk {
  ordinal: number;
  /** NULL for content before the chapter's first heading - matches content_chunk.section_title's nullability. */
  sectionTitle: string | null;
  pageFrom: number;
  pageTo: number;
  /** The heading (if any) is duplicated as the first line here too (founder decision), so a consumer reading `text` alone stays self-describing. */
  text: string;
  /** Low-confidence reconstructions (tables, equation-like lines) for report.ts to surface - never silently trusted. */
  flags: string[];
}

interface Block {
  type: 'heading' | 'body' | 'table';
  pageNumber: number;
  text: string;
  lowConfidence?: boolean;
}

/**
 * NCERT reuses a fixed set of generic callout-box titles in every chapter
 * ("Probe and ponder", "Think like a scientist", "Note", "Ever heard of
 * ...") at the same font size as real numbered section headings -
 * confirmed real on chapter 9, where one of these appearing later in a
 * merged chunk silently overwrote the real section's title ("9.5 What Is
 * Density?" lost to "How do scientists define density?"). Only a line
 * starting with the chapter's own dotted section numbering is trusted as
 * a real section boundary; everything else heading-sized (callouts,
 * "Activity 9.1: ...") still renders inline but never becomes
 * section_title and never forces a chunk break.
 */
const SECTION_HEADING_PATTERN = /^\d+\.\d+(\.\d+)?\s+\S/;

/**
 * Below this, a heading alone doesn't justify flushing a new chunk - only
 * guards against a genuinely-empty leftover row (e.g. two numbered
 * headings back to back with no body between). Confirmed real that a
 * legitimate, substantial subsection can be ~130 words (chapter 9's
 * "9.5.2 Effect of temperature on density"); a higher threshold here
 * swallowed it whole into the next subsection's chunk, losing its title
 * entirely - worse than letting it be its own slightly-short chunk.
 */
const MIN_CHUNK_WORDS = 50;
/** Above this, force a flush even mid-section rather than letting one chunk grow unbounded. */
const TARGET_MAX_WORDS = 500;

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Lays out one page into a flat block sequence, splicing in any detected
 * table as a single atomic block in place of its caption + the raw lines
 * that made it up (so the table's own cell text isn't also emitted a
 * second time as ordinary body paragraphs).
 */
function pageBlocks(page: RawPage): Block[] {
  const tables = detectTables(page);
  const lines = layoutPage(page);
  const blocks: Block[] = [];

  let skipUntilY: number | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (skipUntilY !== null) {
      if (line.y > skipUntilY) continue;
      skipUntilY = null;
    }

    const table = tables.find((t) => t.caption === line.text);
    if (table) {
      blocks.push({ type: 'table', pageNumber: page.pageNumber, text: table.markdown, lowConfidence: table.lowConfidence });
      skipUntilY = table.bottomY;
      continue;
    }

    if (line.isHeading && SECTION_HEADING_PATTERN.test(line.text)) {
      // Word-wrapped headings span multiple lines (confirmed real: "9.2
      // How Much Solute Can a Fixed Amount of" / "Solvent Dissolve?") -
      // absorb same-font-size continuation lines so section_title isn't
      // left truncated mid-sentence. A same-sized but unrelated callout
      // title immediately after would be a different font size in
      // practice (confirmed: "Activity"-style callouts render at 15pt vs
      // this book's 16.3pt section headings), so this stays safe.
      let headingText = line.text;
      let j = i + 1;
      while (j < lines.length) {
        const next = lines[j]!;
        if (!next.isHeading || Math.abs(next.fontSize - line.fontSize) >= 0.5 || SECTION_HEADING_PATTERN.test(next.text)) {
          break;
        }
        headingText += ' ' + next.text;
        j++;
      }
      blocks.push({ type: 'heading', pageNumber: page.pageNumber, text: headingText });
      i = j - 1;
      continue;
    }

    blocks.push({ type: 'body', pageNumber: page.pageNumber, text: line.text });
  }

  return blocks;
}

/**
 * Groups a chapter's pages into section-aware chunks of ~300-500 words.
 * Tables are atomic (never split mid-table). A heading only breaks the
 * current chunk once it has reached MIN_CHUNK_WORDS - short standalone
 * sub-headings with little content of their own merge into the
 * surrounding chunk rather than producing a near-empty row; the schema
 * has one section_title per row, so in that merged case it reflects
 * whichever heading comes last in the chunk, consistent with "most
 * recently seen heading" being the rule everywhere else.
 */
export function chunkDocument(pages: RawPage[]): Chunk[] {
  const blocks = pages.flatMap(pageBlocks);
  const chunks: Chunk[] = [];

  let currentLines: string[] = [];
  let currentPages: number[] = [];
  let currentWords = 0;
  let sectionTitle: string | null = null;
  let ordinal = 0;
  let flags: string[] = [];

  const flush = () => {
    if (currentLines.length === 0) return;
    const text = currentLines.join('\n');
    for (const line of currentLines) {
      if ((line.match(/=/g) ?? []).length >= 2) {
        flags.push(`possibly mis-linearised equation: "${line.slice(0, 80)}"`);
      }
    }
    chunks.push({
      ordinal: ordinal++,
      sectionTitle,
      pageFrom: Math.min(...currentPages),
      pageTo: Math.max(...currentPages),
      text,
      flags,
    });
    currentLines = [];
    currentPages = [];
    currentWords = 0;
    flags = [];
  };

  for (const block of blocks) {
    if (block.type === 'heading') {
      if (currentWords >= MIN_CHUNK_WORDS) flush();
      sectionTitle = block.text;
      currentLines.push(block.text);
      currentPages.push(block.pageNumber);
      currentWords += wordCount(block.text);
      continue;
    }

    if (block.type === 'table') {
      if (currentWords >= TARGET_MAX_WORDS) flush();
      if (block.lowConfidence) {
        flags.push(`low-confidence table reconstruction on page ${block.pageNumber} - verify against the printed book`);
      }
      currentLines.push(block.text);
      currentPages.push(block.pageNumber);
      currentWords += wordCount(block.text);
      continue;
    }

    currentLines.push(block.text);
    currentPages.push(block.pageNumber);
    currentWords += wordCount(block.text);
    if (currentWords >= TARGET_MAX_WORDS) flush();
  }
  flush();

  return chunks;
}
