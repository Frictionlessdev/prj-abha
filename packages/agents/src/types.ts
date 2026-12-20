import type { z } from 'zod';
import type { LlmRequest, LlmStreamEvent, ModelTier } from '@abha/providers';

/**
 * PRD §8.7, corrected against the live doc (the Engineering Lead's plan was
 * written without doc access and approximated this interface - checked
 * directly and fixed 3 real discrepancies before implementation: `access`
 * is a flat 4-value enum including `calls_agent` (not a 2-value + separate
 * field split), `trigger` was missing entirely, and the field is `input`
 * (not `schema`).
 */
export interface AgentRunContext {
  schoolId: string;
  sectionId: string;
  date: string;
  /** Student-scoped agents only (A1-A3); section-level agents (A4) leave this unset. */
  pseudoId?: string;
  trigger: { kind: 'job' | 'turn'; ref: string };
}

/**
 * `calls_agent` tools (e.g. A1's `grade_answer`, which calls A3) are still
 * tools from the harness's point of view - the called agent is just
 * another bounded step, never a supervisor the model can invoke freely.
 */
export type AgentToolAccess = 'read' | 'write_own_artifact' | 'write_flag' | 'calls_agent';

export interface AgentTool<I, O> {
  name: string;
  description: string;
  /** Strict; must not contain student/tenant/section/date identifiers - AC2 is a static test over this. */
  input: z.ZodType<I>;
  access: AgentToolAccess;
  run(input: I, ctx: AgentRunContext): Promise<O>;
}

/**
 * Re-exported here instead of importing `Anthropic.MessageParam` directly
 * in this package (rule 4: `@anthropic-ai/sdk` may only be imported inside
 * `packages/providers` - this package's own eslint config inherits that
 * restriction). Structurally identical to what §8.7 names.
 */
export type AgentMessageParam = LlmRequest['messages'][number];

/**
 * §8.7 names this `AgentStreamEvent` without ever defining its shape
 * anywhere in the PRD - a real spec gap, not something missed in research.
 * Since `stream()` is stubbed in T10.1 (D4) and only becomes real in T5.2
 * when A1 needs it, this is a reasonable placeholder (identical shape to
 * the LLM-level stream event) rather than a guess at agent-specific event
 * types nothing in this task actually needs yet.
 */
export type AgentStreamEvent = LlmStreamEvent;

export interface AgentLimitsSpec {
  maxSteps: number;
  /**
   * T10.1/D(maxInr units): named `maxInr` per §8.7's literal text, but
   * holds integer paise, matching every other money value in this
   * codebase (`packages/config/budgets.ts`, `agents.ts`) - the PRD's field
   * name is a minor spec inconsistency, not a real unit change. Never
   * compare this against a rupee float.
   */
  maxInr: number;
  timeoutMs: number;
  maxToolResultBytes: number;
}

export interface AgentSpec<TOut> {
  id: 'A1' | 'A2' | 'A3' | 'A4' | 'A6';
  /** Bumped on any prompt/tool change; recorded in `agent_run.agent_version` (PRD §8.7). */
  version: string;
  tier: ModelTier;
  tools: AgentTool<unknown, unknown>[];
  limits: AgentLimitsSpec;
  /** Final structured output, via a submit_* tool or `output_config.format` - optional, since not every agent produces one (e.g. A1's chat turns). */
  output?: z.ZodType<TOut>;
  fallback(ctx: AgentRunContext, reason: string): Promise<TOut>;
}

export interface AgentRunResult<TOut> {
  output: TOut;
  runId: string;
  usedFallback: boolean;
}

export interface AgentRuntime {
  run<TOut>(spec: AgentSpec<TOut>, ctx: AgentRunContext, input: unknown): Promise<AgentRunResult<TOut>>;
  /** A1 only. Stubbed (throws `NotImplemented`) until T5.2 - see D4. */
  stream(spec: AgentSpec<never>, ctx: AgentRunContext, messages: AgentMessageParam[]): AsyncIterable<AgentStreamEvent>;
}
