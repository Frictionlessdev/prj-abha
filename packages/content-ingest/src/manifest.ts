import { access, readFile } from 'node:fs/promises';
import path from 'node:path';

export interface ManifestChapter {
  number: number;
  fileEn: string;
  fileHi: string;
  titleEn: string | null;
  titleHi: string | null;
  /**
   * Authoritative English title from a source outside the PDF itself (e.g.
   * the school's own curriculum/pacing document) - preferred over the
   * PDF's own extracted title whenever present, since the chapter-opener
   * page's graphic design can't be parsed reliably for every chapter
   * (confirmed real: chapters 3 and 12 fail extraction outright, several
   * others pick up a stray chapter-number digit or drop a word under a
   * decorative watermark).
   */
  titleEnOverride?: string;
  /** Founder-entered escape hatch for a chapter whose Hindi title fails the Devanagari well-formedness check. Never auto-translated. */
  titleHiOverride?: string;
}

export interface ManifestSubject {
  book: { en: string; hi: string } | null;
  confirmed: boolean;
  languages: Record<string, { dir: string; frontMatter: string }>;
  chapters: ManifestChapter[];
}

export interface Manifest {
  subjects: Record<string, ManifestSubject>;
}

export class ManifestError extends Error {}

/** Loads content/ncert/manifest.json and validates it enough to run ingestion safely - fails loudly, never guesses. */
export async function loadManifest(manifestPath: string): Promise<Manifest> {
  let raw: string;
  try {
    raw = await readFile(manifestPath, 'utf-8');
  } catch (err) {
    throw new ManifestError(`cannot read manifest at ${manifestPath}: ${(err as Error).message}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new ManifestError(`manifest at ${manifestPath} is not valid JSON: ${(err as Error).message}`);
  }

  if (typeof parsed !== 'object' || parsed === null || !('subjects' in parsed)) {
    throw new ManifestError(`manifest at ${manifestPath} is missing a "subjects" object`);
  }

  return parsed as Manifest;
}

/** Resolves and validates a subject's chapter file pairs exist on disk before any PDF is opened - fails fast with a clear list rather than failing mid-run on chapter 7 of 13. */
export async function resolveSubjectFiles(
  manifest: Manifest,
  subjectCode: string,
  contentRoot: string,
): Promise<{ chapter: ManifestChapter; pathEn: string; pathHi: string }[]> {
  const subject = manifest.subjects[subjectCode];
  if (!subject) {
    throw new ManifestError(`manifest has no subject "${subjectCode}"`);
  }
  if (!subject.confirmed) {
    throw new ManifestError(
      `subject "${subjectCode}" is not confirmed in the manifest - PDFs not in hand yet, refusing to ingest`,
    );
  }
  if (subject.chapters.length === 0) {
    throw new ManifestError(`subject "${subjectCode}" has no chapters listed in the manifest`);
  }

  const subjectRoot = path.join(contentRoot, subjectCode);
  const resolved: { chapter: ManifestChapter; pathEn: string; pathHi: string }[] = [];
  const missing: string[] = [];

  for (const chapter of subject.chapters) {
    const pathEn = path.join(subjectRoot, chapter.fileEn);
    const pathHi = path.join(subjectRoot, chapter.fileHi);
    for (const [label, p] of [
      ['English', pathEn],
      ['Hindi', pathHi],
    ] as const) {
      try {
        await access(p);
      } catch {
        missing.push(`chapter ${chapter.number} ${label}: ${p}`);
      }
    }
    resolved.push({ chapter, pathEn, pathHi });
  }

  if (missing.length > 0) {
    throw new ManifestError(`missing source PDF(s) listed in the manifest:\n${missing.join('\n')}`);
  }

  return resolved;
}
