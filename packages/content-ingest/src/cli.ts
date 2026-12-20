import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@abha/db';
import { loadManifest, resolveSubjectFiles } from './manifest.js';
import { extractPdf } from './pdf/extract.js';
import { extractChapterTitle } from './pdf/title.js';
import { chunkDocument } from './chunk/chunker.js';
import { upsertChapterWithChunks, upsertSubject } from './load/upsert.js';
import { printReport, type ChapterReport, type RunReport } from './report.js';

const SUBJECT_NAMES: Record<string, { en: string; hi: string }> = {
  SCI: { en: 'Science', hi: 'विज्ञान' },
  MATH: { en: 'Mathematics', hi: 'गणित' },
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const CONTENT_ROOT = path.join(REPO_ROOT, 'content/ncert');
const MANIFEST_PATH = path.join(CONTENT_ROOT, 'manifest.json');

function parseArgs(argv: string[]): { subject: string | null; dryRun: boolean } {
  let subject: string | null = null;
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--subject') subject = argv[++i] ?? null;
    else if (argv[i] === '--dry-run') dryRun = true;
  }
  return { subject, dryRun };
}

export async function runIngest(argv: string[]): Promise<number> {
  const { subject: subjectCode, dryRun } = parseArgs(argv);
  if (!subjectCode) {
    process.stderr.write('usage: pnpm ingest --subject <CODE> [--dry-run]\n');
    return 1;
  }
  if (!SUBJECT_NAMES[subjectCode]) {
    process.stderr.write(`unknown subject "${subjectCode}" - no name mapping in cli.ts\n`);
    return 1;
  }

  const manifest = await loadManifest(MANIFEST_PATH);
  const resolved = await resolveSubjectFiles(manifest, subjectCode, CONTENT_ROOT);
  const bookLabel = manifest.subjects[subjectCode]?.book?.en ?? subjectCode;
  const subjectName = SUBJECT_NAMES[subjectCode]!;

  const db = dryRun ? null : createClient();
  if (db) await upsertSubject(db, { code: subjectCode, nameEn: subjectName.en, nameHi: subjectName.hi });

  const chapters: ChapterReport[] = [];

  for (const { chapter, pathEn } of resolved) {
    const docEn = await extractPdf(pathEn);
    const chunks = chunkDocument(docEn.pages);

    const titleEnResult = await extractChapterTitle(pathEn, 'en');

    const flags: string[] = [];
    for (const chunk of chunks) flags.push(...chunk.flags);

    // Hindi title extraction is deliberately not attempted (founder decision,
    // 20 Dec): Manav Rachna is English-medium and all terms are taught in
    // English, and the real "Jigyasa" PDFs' Devanagari extraction is
    // confirmed broken via two independent engines (pdfjs-dist, poppler),
    // not fixable by switching libraries. `chapter.title_hi` stays NULL by
    // decision, not as an open gap - a manifest `titleHiOverride` still wins
    // if one is ever added (e.g. when Hindi tutoring/digest work resumes),
    // kept working for forward compatibility even though none exist today.
    const titleHi = chapter.titleHiOverride ?? null;
    const titleHiSource: ChapterReport['titleHiSource'] = chapter.titleHiOverride ? 'override' : 'not_pursued';

    // An override always wins, even over a "successful" extraction - the
    // PDF's own chapter-opener page layout isn't consistent enough to
    // trust blindly (confirmed real: chapter 9 extracted a non-null,
    // non-flagged title that was still missing a whole clause).
    let titleEn = titleEnResult.title;
    let titleEnSource: ChapterReport['titleEnSource'] = titleEn ? 'extracted' : 'missing';
    if (chapter.titleEnOverride) {
      titleEn = chapter.titleEnOverride;
      titleEnSource = 'override';
    } else {
      if (titleEnResult.lowConfidence) {
        flags.push(`English title looks truncated - verify against the printed book`);
      }
      if (!titleEnResult.title) {
        flags.push(`English title extraction failed outright - chapter opener page layout not recognised`);
      }
    }

    const resolvedTitleEn = titleEn ?? `Chapter ${chapter.number}`;

    let upsertCounts = { chapterInserted: false, chunksInserted: 0, chunksUpdated: 0, chunksUnchanged: 0, chunksDeleted: 0 };
    if (db) {
      upsertCounts = await upsertChapterWithChunks(
        db,
        {
          subjectCode,
          number: chapter.number,
          titleEn: resolvedTitleEn,
          titleHi,
          ncertRef: `${bookLabel} — Chapter ${chapter.number}`,
        },
        chunks,
      );
    }

    const pages = chunks.flatMap((c) => [c.pageFrom, c.pageTo]);
    chapters.push({
      number: chapter.number,
      titleEn,
      titleEnSource,
      titleEnLowConfidence: Boolean(titleEnResult.lowConfidence) && titleEnSource !== 'override',
      titleHi,
      titleHiSource,
      chunkCount: chunks.length,
      pageRange: pages.length > 0 ? [Math.min(...pages), Math.max(...pages)] : null,
      ...upsertCounts,
      flags,
    });
  }

  const report: RunReport = {
    subjectCode,
    startedAt: new Date().toISOString(),
    dryRun,
    chapters,
  };
  printReport(report);

  return 0;
}

const entry = process.argv[1] ?? '';
if (/cli\.(ts|js|mjs|cjs)$/.test(entry)) {
  void runIngest(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
