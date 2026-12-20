export interface ChapterReport {
  number: number;
  titleEn: string | null;
  titleEnSource: 'extracted' | 'override' | 'missing';
  titleEnLowConfidence: boolean;
  titleHi: string | null;
  /** 'not_pursued': founder decision (20 Dec) - Manav Rachna is English-medium, and real Hindi PDF extraction is confirmed broken across two independent engines. Distinct from 'missing' (a to-do) - this is a decided outcome. */
  titleHiSource: 'extracted' | 'override' | 'missing' | 'not_pursued';
  chunkCount: number;
  pageRange: [number, number] | null;
  chunksInserted: number;
  chunksUpdated: number;
  chunksUnchanged: number;
  chunksDeleted: number;
  flags: string[];
}

export interface RunReport {
  subjectCode: string;
  startedAt: string;
  dryRun: boolean;
  chapters: ChapterReport[];
}

/** Human-readable run report - printed to stdout and also what the manual acceptance pass (spot-checking a few chapters against the printed book) works from. */
export function printReport(
  report: RunReport,
  io: { stdout: (s: string) => void } = { stdout: (s) => process.stdout.write(s) },
): void {
  io.stdout(`\nIngestion report - subject ${report.subjectCode} (${report.startedAt})${report.dryRun ? ' [DRY RUN, nothing written]' : ''}\n`);
  io.stdout(`${'='.repeat(70)}\n`);

  for (const ch of report.chapters) {
    io.stdout(`\nChapter ${ch.number} (${ch.titleEnSource}): ${ch.titleEn ?? '(English title extraction failed)'}`);
    io.stdout(ch.titleEnLowConfidence ? ' [low confidence - verify against the printed book]\n' : '\n');
    const hindiTitleText =
      ch.titleHi ?? (ch.titleHiSource === 'not_pursued' ? '(not pursued - English-medium school, decision 20 Dec)' : '(missing - add title_hi_override to manifest.json)');
    io.stdout(`  Hindi title (${ch.titleHiSource}): ${hindiTitleText}\n`);
    io.stdout(`  Chunks: ${ch.chunkCount}${ch.pageRange ? ` (pages ${ch.pageRange[0]}-${ch.pageRange[1]})` : ''}\n`);
    io.stdout(
      `  DB: +${ch.chunksInserted} inserted, ~${ch.chunksUpdated} updated, =${ch.chunksUnchanged} unchanged, -${ch.chunksDeleted} deleted stale\n`,
    );
    if (ch.flags.length > 0) {
      io.stdout('  Flagged for review:\n');
      for (const flag of ch.flags) io.stdout(`    - ${flag}\n`);
    }
  }

  const totalFlags = report.chapters.reduce((n, c) => n + c.flags.length, 0);
  io.stdout(`\n${report.chapters.length} chapter(s) processed, ${totalFlags} item(s) flagged for manual review.\n`);
}
