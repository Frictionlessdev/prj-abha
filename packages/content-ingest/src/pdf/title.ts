import { extractPdf } from './extract.js';
import { layoutPage } from './layout.js';
import { checkDevanagari } from '../normalise/devanagari.js';

/**
 * Chapter-opening-page title heights observed on the real Science PDFs:
 * the title itself renders at 26-32pt across 2-3 lines; a decorative
 * chapter-number watermark/label (e.g. "Investigative 1") can render even
 * larger (40pt+) and land, in y order, between the title's lines. Capping
 * the window at TITLE_FONT_MAX excludes that watermark.
 */
const TITLE_FONT_MIN = 20;
const TITLE_FONT_MAX = 35;

export interface TitleExtraction {
  title: string | null;
  /** Only set when titleLang is 'hi' and the extracted text failed the Devanagari well-formedness check. */
  malformedReason?: string;
  /**
   * True when the title looks suspiciously short to have been fully
   * captured. Confirmed real on chapter 3 ("Health:"): chapter-opener page
   * design is not consistent across the book - some chapters continue the
   * title in an oversized stylized word that lands above TITLE_FONT_MAX
   * and gets excluded (indistinguishable, by font size alone, from the
   * unrelated decorative "Investigative 1"-style chapter-number labels
   * seen on other chapters). Rather than guess which case a given chapter
   * is, flag short extractions for the manual spot-check pass to verify
   * against the printed book.
   */
  lowConfidence?: boolean;
}

const LOW_CONFIDENCE_WORD_COUNT = 3;

/**
 * Extracts a chapter's title from its opening page: scanning top-to-bottom,
 * collect lines within TITLE_FONT_MIN..MAX (skipping over any larger
 * decorative watermark line interleaved between them - confirmed real on
 * chapter 1, where a 43pt "Investigative 1" label sits between two 26pt
 * title lines), stopping at the first line below TITLE_FONT_MIN (the next,
 * differently-sized heading, e.g. "Probe and ponder" at 18pt).
 *
 * For Hindi, the extracted text is validated as well-formed Devanagari
 * Unicode first - the real "Jigyasa" PDFs use a legacy font encoding that
 * pdfjs-dist decodes into glyph soup, confirmed across chapters 1/3/7, so
 * this check is expected to fail loudly on all of them until a human
 * supplies `title_hi_override` in manifest.json.
 */
export async function extractChapterTitle(
  filePath: string,
  lang: 'en' | 'hi',
): Promise<TitleExtraction> {
  const doc = await extractPdf(filePath);
  const firstPage = doc.pages[0];
  if (!firstPage) return { title: null };

  const allLines = layoutPage(firstPage);
  const titleLines: string[] = [];
  for (const line of allLines) {
    if (line.fontSize > TITLE_FONT_MAX) continue;
    if (line.fontSize < TITLE_FONT_MIN) break;
    titleLines.push(line.text);
  }
  if (titleLines.length === 0) return { title: null };

  const title = titleLines.join(' ').replace(/\s+/g, ' ').trim();

  if (lang === 'hi') {
    const check = checkDevanagari(title);
    if (!check.wellFormed) return { title: null, malformedReason: check.reason };
  }

  const lowConfidence = title.split(' ').length < LOW_CONFIDENCE_WORD_COUNT;
  return lowConfidence ? { title, lowConfidence } : { title };
}
