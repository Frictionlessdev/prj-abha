import type { AgentTool } from '@abha/agents';
import type { Db } from '@abha/db';
import { createListConceptsTool } from './concepts/list-concepts.js';
import { createSearchGlossaryTool } from './glossary/search-glossary.js';
import type { GlossarySource } from './glossary/glossary-source.js';
import { createSearchNcertTool } from './ncert/search-ncert.js';
import { createGetTranscriptWindowTool } from './transcript/get-transcript-window.js';
import { createGetPacingTool } from './pacing/get-pacing.js';
import { createGetSectionMasteryTool } from './views/get-section-mastery.js';
import { createGetLessonCoverageTool } from './views/get-lesson-coverage.js';

/**
 * Every shared tool this task builds, in one place - what AC2's static
 * test (`registry.test.ts`) runs over, and what T3.2/T5.11/T5.12/T6.5
 * pick individual tools out of by name. `glossarySource` defaults to the
 * T10.2/D2 stub; T1.2 passes a real one once the glossary exists.
 */
export function createSharedTools(db: Db, glossarySource?: GlossarySource): AgentTool<unknown, unknown>[] {
  return [
    createListConceptsTool(db),
    createSearchGlossaryTool(glossarySource),
    createSearchNcertTool(db),
    createGetTranscriptWindowTool(db),
    createGetPacingTool(db),
    createGetSectionMasteryTool(db),
    createGetLessonCoverageTool(db),
  ] as AgentTool<unknown, unknown>[];
}
