import type { LlmGateway } from '@abha/providers';
import { invokeFallback, mapStopReasonToStatus } from './fallback.js';
import { runLoop, type InitialRequest } from './loop.js';
import type { TraceWriter } from './trace.js';
import type { AgentRunContext, AgentRuntime, AgentSpec } from './types.js';

export interface RuntimeDeps {
  gateway: LlmGateway;
  trace: TraceWriter;
  now?: () => number;
}

/**
 * How `input: unknown` becomes the loop's first request. §8.7's `AgentSpec`
 * has no field for this - it's silent on where a system prompt comes from,
 * since that's agent-specific business logic a generic harness can't own.
 * Necessary, additive extension point (same engineering-judgment class as
 * D4's stream() stub), not a tradeoff with real alternatives: there's no
 * other way for a generic harness to turn opaque `input: unknown` into a
 * prompt.
 */
export type BuildInitialRequest = (spec: AgentSpec<unknown>, ctx: AgentRunContext, input: unknown) => InitialRequest;

export function createAgentRuntime(deps: RuntimeDeps, buildInitialRequest: BuildInitialRequest): AgentRuntime {
  return {
    async run(spec, ctx, input) {
      const runId = await deps.trace.startRun(spec.id, spec.version, ctx);
      const initial = buildInitialRequest(spec as AgentSpec<unknown>, ctx, input);

      const outcome = await runLoop(spec, ctx, initial, {
        gateway: deps.gateway,
        now: deps.now,
        onStep: (step) => deps.trace.recordStep(runId, ctx.schoolId, step),
      });

      if (outcome.status === 'ok') {
        await deps.trace.finishRun(runId, ctx.schoolId, { status: 'ok', steps: outcome.steps, costPaise: outcome.costPaise });
        return { output: outcome.output, runId, usedFallback: false };
      }

      const { status, fallbackReason } = mapStopReasonToStatus(outcome.reason);
      const fb = await invokeFallback(spec, ctx, fallbackReason);

      if (!fb.ok) {
        // D6: a fallback that itself throws is a distinct terminal state -
        // 'error', never silently swallowed, rethrown to the caller.
        await deps.trace.finishRun(runId, ctx.schoolId, { status: 'error', steps: outcome.steps, costPaise: outcome.costPaise, fallbackReason });
        throw new Error(`agent ${spec.id} stopped (${fallbackReason}) and its fallback also threw: ${fb.error}`);
      }

      await deps.trace.finishRun(runId, ctx.schoolId, { status, steps: outcome.steps, costPaise: outcome.costPaise, fallbackReason });
      return { output: fb.output, runId, usedFallback: true };
    },

    stream(_spec, _ctx, _messages) {
      // D4 (founder-approved, 20 Dec): stubbed until T5.2, when A1 actually
      // needs it - keeps T10.1 scoped to the harness itself.
      throw new Error('AgentRuntime.stream() is not implemented yet (T10.1/D4) - lands with T5.2.');
    },
  };
}
