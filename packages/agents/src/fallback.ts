import type { StopReason } from './loop.js';
import type { AgentRunContext, AgentSpec } from './types.js';

/**
 * T10.1/D6 (founder-approved, 20 Dec): maps a loop `StopReason` to
 * `agent_run.status` + `fallback_reason` - `agent_step.kind` stays
 * `model | tool` only (no migration this task), so every terminal outcome
 * lives entirely on `agent_run`'s own two fields.
 */
export function mapStopReasonToStatus(reason: StopReason): { status: 'stopped_budget' | 'fallback'; fallbackReason: string } {
  if (reason === 'max_steps' || reason === 'max_inr' || reason === 'timeout') {
    return { status: 'stopped_budget', fallbackReason: reason };
  }
  if (reason === 'refusal' || reason === 'max_tokens') {
    return { status: 'fallback', fallbackReason: reason };
  }
  // `provider_error:<code>` and any future variant.
  return { status: 'fallback', fallbackReason: `error:${reason.slice('provider_error:'.length)}` };
}

export type FallbackOutcome<TOut> = { ok: true; output: TOut } | { ok: false; error: string };

/**
 * Invokes the agent's declared deterministic fallback. Never silently
 * swallows a throw from the fallback itself - that is a distinct terminal
 * state (`agent_run.status = 'error'`), not another 'fallback'.
 */
export async function invokeFallback<TOut>(
  spec: AgentSpec<TOut>,
  ctx: AgentRunContext,
  reason: string,
): Promise<FallbackOutcome<TOut>> {
  try {
    const output = await spec.fallback(ctx, reason);
    return { ok: true, output };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
