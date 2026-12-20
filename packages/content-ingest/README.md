# @abha/content-ingest

Ingests NCERT PDFs (T1.1) into `chapter` and `content_chunk`. Science-only for
now (`SCI`); Maths is added later by extending `content/ncert/manifest.json`
and re-running the same pipeline, not a separate code path.

## Usage

```
pnpm --filter @abha/content-ingest ingest --subject SCI [--dry-run]
```

`--dry-run` runs the full pipeline (extraction, chunking, title extraction)
and prints the run report, but never touches the database.

Reads `content/ncert/manifest.json` and expects the paired English/Hindi PDFs
it lists to already exist on disk (gitignored - not tracked in this repo).

## How it works

- `pdf/extract.ts` - thin wrapper around pdfjs-dist's per-page text extraction.
- `pdf/layout.ts` - reconstructs reading order (items aren't always left-to-
  right in pdfjs-dist's raw array), strips running headers/footers, flags
  heading-sized lines. Thresholds are empirically derived from the real
  Science PDFs, not guessed - see the file's own comments for the numbers.
- `normalise/math.ts` - merges a small, baseline-offset item into the
  preceding item as a Unicode sub/superscript where one exists, else a
  LaTeX-style `^{...}`/`_{...}` fallback.
- `normalise/tables.ts` - finds "Table N.N: ..." captions and reconstructs the
  column-aligned content below as a GitHub Markdown table, using the data
  rows (more reliably aligned than a wrapped header) to anchor column bands.
  Anything uncertain is flagged `lowConfidence`, never silently trusted.
- `normalise/devanagari.ts` - syntactic well-formedness check for extracted
  Hindi text. Catches glyph-soup corruption from a legacy-encoded font; it
  cannot catch valid-but-wrong-word corruption (documented limitation).
- `chunk/chunker.ts` - groups a chapter into ~300-500 word chunks. Only a line
  starting with the chapter's own dotted section numbering (`9.1`, `9.5.2`)
  is trusted as a real section boundary - NCERT reuses generic callout titles
  ("Probe and ponder", "Note") at the same font size as real headings, and an
  earlier design let those silently overwrite the real section title.
- `ids.ts` - deterministic UUIDv5 ids (subject/chapter/chunk), the core
  idempotency mechanism for re-ingestion.
- `load/upsert.ts` - per-chapter transaction, upserts on the natural key
  (`chapter.subject_id+number`, `content_chunk.chapter_id+ordinal`), never
  overwrites `concept_ids` (T1.3 owns that), deletes stale higher-ordinal
  chunks left over from a re-run that produced fewer chunks than before.

## Known limitations (accepted for this PoC, not silently hidden)

- A sidebar callout sharing a line's baseline y with the main text column can
  get merged into one line (no multi-column layout awareness).
- Chapter-opener title extraction is a font-size-window heuristic; it fails
  outright on a couple of chapters with an unusual infographic-collage
  opener page, and can include a stray decorative chapter-number digit on a
  few others. Flagged in the run report (`lowConfidence` / extraction
  failure), not silently wrong.
- A genuine 2D stacked equation (e.g. a fraction laid out as three separate
  text rows rather than inline text) doesn't linearise correctly - flagged
  as a possibly-mis-linearised line rather than attempting full 2D layout.
- Hindi title extraction is deliberately not attempted (founder decision, 20
  Dec): Manav Rachna is English-medium and all terms are taught in English.
  `chapter.title_hi` stays NULL for every chapter by decision, not as an open
  gap. This isn't a workaround for a fixable bug: confirmed via two
  independent extraction engines (pdfjs-dist, poppler's `pdftotext`) that the
  real "Jigyasa" PDFs' Devanagari text doesn't round-trip cleanly through
  per-glyph text extraction - a genuine complex-script-shaping limitation
  (conjunct half-forms and reordered matras), not a library-specific bug.
  The `hi/` PDFs, the Devanagari well-formedness checker
  (`normalise/devanagari.ts`), and `titleHiOverride` in the manifest schema
  are all kept working, not removed, for when Hindi tutoring/digest work
  resumes (FR-TUT-01, FR-LOOP-01) - that work generates Hindi text itself
  rather than extracting it from this PDF, so it's unaffected by this gap.
