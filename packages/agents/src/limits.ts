import type { LlmRequest } from '@abha/providers';
import { estimateCostPaise } from '@abha/providers';
import type { AgentLimitsSpec } from './types.js';

export interface LimitsState {
  steps: number;
  spentPaise: number;
  startedAt: number;
}

export function createLimitsState(now: () => number = Date.now): LimitsState {
  return { steps: 0, spentPaise: 0, startedAt: now() };
}

export type LimitFailureReason = 'max_steps' | 'max_inr' | 'timeout';
export type LimitCheckResult = { ok: true } | { ok: false; reason: LimitFailureReason };

/**
 * Checked before every model call (PRD §6A.5 item 3) - stops the loop
 * *before* spending anything past a limit, never after. `nextReq` is the
 * exact request about to be sent, so the cost estimate uses the real
 * price table `packages/providers` itself uses (no second, drifting copy
 * of the pricing logic).
 */
export function checkLimits(
  state: LimitsState,
  limits: AgentLimitsSpec,
  nextReq: Pick<LlmRequest, 'tier' | 'system' | 'messages' | 'maxTokens'> & Partial<LlmRequest>,
  now: () => number = Date.now,
): LimitCheckResult {
  if (state.steps >= limits.maxSteps) return { ok: false, reason: 'max_steps' };

  const estimate = estimateCostPaise(nextReq.tier, nextReq as LlmRequest);
  if (state.spentPaise + estimate > limits.maxInr) return { ok: false, reason: 'max_inr' };

  if (now() - state.startedAt > limits.timeoutMs) return { ok: false, reason: 'timeout' };

  return { ok: true };
}

export function recordStep(state: LimitsState, actualCostPaise: number): LimitsState {
  return { ...state, steps: state.steps + 1, spentPaise: state.spentPaise + actualCostPaise };
}

/**
 * Truncates on a byte boundary and appends an explicit note, so a caller
 * can always tell truncated content from genuinely short content. A plain
 * `Buffer.subarray().toString('utf-8')` does NOT cleanly drop a slice that
 * lands mid-character - it inserts a U+FFFD replacement character instead
 * (confirmed real: caught by this module's own test on an emoji string) -
 * so this backs off up to 3 bytes (the most a single UTF-8 character can
 * need beyond a 1-byte slice) until the decode is clean.
 */
export function truncateToolResult(content: string, maxBytes: number): string {
  const totalBytes = Buffer.byteLength(content, 'utf-8');
  if (totalBytes <= maxBytes) return content;

  const buf = Buffer.from(content, 'utf-8');
  let sliceLen = maxBytes;
  while (sliceLen > 0 && buf.subarray(0, sliceLen).toString('utf-8').includes('�')) {
    sliceLen--;
  }

  const truncated = buf.subarray(0, sliceLen).toString('utf-8');
  return `${truncated}\n[truncated: ${maxBytes} of ${totalBytes} bytes]`;
}
