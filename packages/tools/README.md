# @abha/tools

Shared, scoped `AgentTool`s (T10.2, PRD line 1345) - the 7 real tool categories the
task names, built on T10.1's harness (`defineTool`, `AgentRunContext`). Consumed by
later tasks (T3.2 builds A2, T5.11 builds A3, T5.12 builds A1's own extra tools,
T6.5 builds A4) - this package builds the tools, not any agent.

## Usage

```ts
import { createSharedTools } from '@abha/tools';
import { createClient } from '@abha/db';

const db = createClient();
const tools = createSharedTools(db); // optionally createSharedTools(db, realGlossarySource) once T1.2 lands
// pass a subset of `tools` into an AgentSpec.tools array
```

Deterministic checkers (A3's own job, never model-callable - see D3 below) are
exported separately:

```ts
import { checkNumeric, checkAlgebraic, checkMcq, checkUnits } from '@abha/tools';
```

## The 7 tools

| Tool | Table(s) | RLS? |
|---|---|---|
| `list_concepts` | `concept` (global, approved-only) | No - `concept`/`chapter`/`subject` have no `school_id` at all |
| `search_glossary` | none (stub, see D2) | n/a |
| `search_ncert` | `content_chunk` (global, real T1.1 data) | No - same as above |
| `get_transcript_window` | `lesson`, `transcript_segment` | Yes, via `withTenant` |
| `get_pacing` | `pacing_entry`, `chapter`, `subject` | Yes |
| `get_section_mastery` | `mastery`, `student` (aggregated) | Yes |
| `get_lesson_coverage` | `lesson`, `subject` | Yes |

## Founder decisions baked into this implementation (21 Dec)

- **D1** `get_student_facts(pseudoId, date)` is **not built here** - it conflicts
  with rule 12 as literally named in the PRD. Deferred to T6.5 with a no-argument
  signature (facts for the section bound in context); needs a small §6A.3 wording
  amendment, not built yet.
- **D2** `search_glossary` ships now against a `GlossarySource` interface; the
  default (`stubGlossarySource`) always returns `{ matches: [], note: '...' }`
  since T1.2 (glossary generation) hasn't run. T1.2 passes a real source into
  `createSharedTools(db, realSource)` later - no shape change needed.
- **D3** The deterministic checkers (`checkNumeric`/`checkAlgebraic`/`checkMcq`/
  `checkUnits`) are plain exported functions, not `AgentTool`s - an `AgentTool`
  version would let the model supply its own expected-answer argument, but the
  answer key must come from the item record, never the model.
- **D4** `get_section_mastery` and `get_lesson_coverage` are built now (typed
  query functions through `withTenant`, no `CREATE VIEW` migration - a Postgres
  view would need `security_invoker` to not bypass RLS). `get_struggle_clusters`
  (needs ≥30% threshold logic) and `get_flags` are deferred to T6.5.
- **D5** No tool takes a `date` argument, even where the PRD literally shows one
  (`get_pacing(date)`) - rule 12 takes date from `AgentRunContext` like tenant/
  section/pseudo_id. This also fixed a real pre-existing gap in T10.1's own
  static check: `FORBIDDEN_FIELD_PATTERN` never actually matched a `date` field,
  despite `AgentTool`'s own doc comment already promising it would.
- **D6** Real tables, real schema, synthetic seeded rows for tests - same
  precedent as T10.1. Two real gaps found and corrected against the original
  plan (not guessed): `concept` has **0 real rows today** (T1.3 hasn't run) -
  `list_concepts` genuinely returns `[]` until then, which is correct empty-
  table behaviour, not a bug. `content_chunk` has **no approval/status column
  at all** (unlike `concept`), so `search_ncert` reads every ingested chunk -
  NCERT content was never put behind the same review gate AI-generated concepts
  are.

## Known limitations (accepted for this PoC, not silently hidden)

- **`get_transcript_window` resolves "the" lesson by section+date, earliest
  period first** - `AgentRunContext` has no `lessonId`, and a section can have
  more than one lesson per day (different subjects/periods). Fine for today's
  single-subject-per-run usage; revisit (likely by adding `lessonId` to the
  context) once T3.2 needs to run against a specific lesson.
- **`get_lesson_coverage` reports `lesson.status` only, not `lesson_extraction`'s
  actual payload** - the real "what was covered" data (T3.2's A2 output) has 0
  rows today and its JSON shape is T3.2's own concern, not this task's.
  `lesson.status` already distinguishes not-yet-extracted from
  extracted/reviewed without needing that join.
- **`count(*)` needs an explicit `::int` cast** in `get_section_mastery` -
  Postgres returns `bigint` for `count()`, which `node-postgres` returns as a
  string (to avoid precision loss) rather than a JS number. Caught by the
  integration test, not assumed.
- **The mathjs security hardening disables `import`/`createUnit` only**, not
  `evaluate`/`parse` as first proposed - disabling `parse` breaks
  `symbolicEqual` itself, which calls `parse` internally (confirmed by actually
  running it, not guessed). `import` is the real arbitrary-code injection
  vector for untrusted expression text; `createUnit` has no legitimate use
  here either.
- **`pacing_entry`/`transcript_segment`/`mastery`/`lesson` all have 0 real rows
  today** - T1.6/H-03 (recordings)/T4.1 haven't run. Every DB-backed tool here
  queries the real schema regardless; integration tests seed synthetic rows
  (rule 1) to prove the query and RLS scoping are correct, not to fake real
  usage.
