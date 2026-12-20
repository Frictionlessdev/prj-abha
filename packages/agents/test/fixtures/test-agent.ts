import { z } from 'zod';
import { defineTool } from '../../src/registry.js';
import type { AgentLimitsSpec, AgentRunContext, AgentSpec } from '../../src/types.js';

/**
 * T10.1/D3 (founder-approved, 20 Dec): the harness needs *a* test agent to
 * prove AC1-AC4 - not a real A1-A4 agent. `agent_run`'s `agent_id` enum
 * only allows A1-A6 (no migration this task), so this writes `agent_id =
 * 'A6'` with a distinct test-only version, confined to tests - it is never
 * exported from `src/index.ts`, so it cannot reach production wiring.
 */

export const getFactTool = defineTool({
  name: 'get_fact',
  description: 'Look up a canned fact about a topic.',
  input: z.object({ topic: z.string() }),
  access: 'read',
  async run(input) {
    return { fact: `A fact about ${input.topic}.` };
  },
});

export const searchNotesTool = defineTool({
  name: 'search_notes',
  description: 'Search canned notes for a query.',
  input: z.object({ query: z.string() }),
  access: 'read',
  async run(input) {
    return { results: [`note matching "${input.query}"`] };
  },
});

export const saveNoteTool = defineTool({
  name: 'save_note',
  description: "Save a note as this run's own artifact.",
  input: z.object({ text: z.string() }),
  access: 'write_own_artifact',
  async run(input, ctx: AgentRunContext) {
    return { saved: true, text: input.text, schoolId: ctx.schoolId };
  },
});

export const flagForReviewTool = defineTool({
  name: 'flag_for_review',
  description: 'Flag something for a teacher to review.',
  input: z.object({ reason: z.string() }),
  access: 'write_flag',
  async run(input) {
    return { flagged: true, reason: input.reason };
  },
});

/** A tool deliberately built to always throw, for exercising the tool-error path. */
export const explodingTool = defineTool({
  name: 'exploding_tool',
  description: 'Always throws, for testing the tool-error path.',
  input: z.object({}),
  access: 'read',
  async run() {
    throw new Error('exploding_tool always fails');
  },
});

export const TEST_AGENT_OUTPUT_SCHEMA = z.object({ summary: z.string() });

export const TEST_AGENT_LIMITS: AgentLimitsSpec = {
  maxSteps: 3,
  maxInr: 100, // paise - see AgentLimitsSpec's own doc comment on the maxInr naming/units
  timeoutMs: 5_000,
  maxToolResultBytes: 256,
};

export function createTestAgentSpec(overrides: Partial<AgentSpec<{ summary: string }>> = {}): AgentSpec<{ summary: string }> {
  return {
    id: 'A6',
    version: 'harness-test-v1',
    tier: 'small',
    tools: [getFactTool, searchNotesTool, saveNoteTool, flagForReviewTool, explodingTool],
    limits: TEST_AGENT_LIMITS,
    output: TEST_AGENT_OUTPUT_SCHEMA,
    async fallback(_ctx, reason) {
      return { summary: `fallback: deterministic summary (${reason})` };
    },
    ...overrides,
  };
}
