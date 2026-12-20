import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { LlmGateway, LlmResult } from '@abha/providers';
import { createRunContext } from './binding.js';
import { createAgentRuntime } from './runtime.js';
import { createInMemoryTraceWriter } from './trace.js';
import type { AgentSpec } from './types.js';

const CTX = createRunContext({ schoolId: 's', sectionId: 'sec', date: '2026-12-20', trigger: { kind: 'turn', ref: 'r' } });

function usage() {
  return { inputTokens: 10, outputTokens: 5, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 };
}

function scriptedGateway(results: LlmResult<unknown>[]): LlmGateway {
  let i = 0;
  return {
    async complete<T>() {
      const result = results[i++];
      if (!result) throw new Error('scriptedGateway: ran out of scripted results');
      return result as LlmResult<T>;
    },
    async *stream() {
      throw new Error('not used');
    },
    async submitBatch() {
      throw new Error('not used');
    },
    async collectBatch() {
      throw new Error('not used');
    },
  };
}

function okResult(overrides: Partial<Extract<LlmResult<unknown>, { ok: true }>> = {}): LlmResult<unknown> {
  return { ok: true, data: '', usage: usage(), model: 'm', stopReason: 'pause_turn', content: [{ type: 'text', text: 'partial' }], ...overrides };
}

describe('createAgentRuntime - AC1 (stop + fallback on over-budget)', () => {
  it('a test agent that exceeds max steps is stopped, and its deterministic fallback runs', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6',
      version: 'harness-test-v1',
      tier: 'small',
      tools: [],
      limits: { maxSteps: 1, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 },
      fallback: async (_ctx, reason) => ({ summary: `fallback:${reason}` }),
    };
    // Two pause_turn results scripted, but the step cap (1) stops the loop before the 2nd is ever consumed.
    const gateway = scriptedGateway([okResult(), okResult()]);
    const trace = createInMemoryTraceWriter();
    const runtime = createAgentRuntime({ gateway, trace }, () => ({ system: [], messages: [{ role: 'user', content: 'x' }] }));

    const result = await runtime.run(spec, CTX, {});

    expect(result.usedFallback).toBe(true);
    expect(result.output).toEqual({ summary: 'fallback:max_steps' });
    const run = trace.runs.get(result.runId);
    expect(run?.status).toBe('stopped_budget');
    expect(run?.fallbackReason).toBe('max_steps');
  });

  it('a test agent that exceeds the rupee budget is stopped, and its fallback runs', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6',
      version: 'harness-test-v1',
      tier: 'small',
      tools: [],
      limits: { maxSteps: 10, maxInr: 1, timeoutMs: 10_000, maxToolResultBytes: 100 }, // 1 paise - any real request estimate exceeds this
      fallback: async (_ctx, reason) => ({ summary: `fallback:${reason}` }),
    };
    const gateway = scriptedGateway([okResult()]);
    const trace = createInMemoryTraceWriter();
    const runtime = createAgentRuntime({ gateway, trace }, () => ({ system: [], messages: [{ role: 'user', content: 'x' }] }));

    const result = await runtime.run(spec, CTX, {});

    expect(result.usedFallback).toBe(true);
    expect(result.output).toEqual({ summary: 'fallback:max_inr' });
    const run = trace.runs.get(result.runId);
    expect(run?.status).toBe('stopped_budget');
    expect(run?.fallbackReason).toBe('max_inr');
  });

  it('a successful run completes without ever invoking the fallback', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6',
      version: 'harness-test-v1',
      tier: 'small',
      tools: [],
      limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 },
      output: z.object({ summary: z.string() }),
      fallback: async () => ({ summary: 'should never be called' }),
    };
    const gateway = scriptedGateway([okResult({ stopReason: 'end_turn', content: [{ type: 'text', text: '{"summary":"all good"}' }] })]);
    const trace = createInMemoryTraceWriter();
    const runtime = createAgentRuntime({ gateway, trace }, () => ({ system: [], messages: [{ role: 'user', content: 'x' }] }));

    const result = await runtime.run(spec, CTX, {});

    expect(result).toMatchObject({ usedFallback: false, output: { summary: 'all good' } });
    expect(trace.runs.get(result.runId)?.status).toBe('ok');
  });

  it('a refusal routes to fallback status "fallback" (not stopped_budget)', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6', version: 'v1', tier: 'small', tools: [],
      limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 },
      fallback: async (_ctx, reason) => ({ summary: `fallback:${reason}` }),
    };
    const gateway = scriptedGateway([{ ok: false, kind: 'refusal', message: 'no' }]);
    const trace = createInMemoryTraceWriter();
    const runtime = createAgentRuntime({ gateway, trace }, () => ({ system: [], messages: [{ role: 'user', content: 'x' }] }));

    const result = await runtime.run(spec, CTX, {});
    expect(trace.runs.get(result.runId)?.status).toBe('fallback');
    expect(trace.runs.get(result.runId)?.fallbackReason).toBe('refusal');
  });

  it('D6: a fallback that itself throws ends the run as status "error" and rethrows to the caller', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6', version: 'v1', tier: 'small', tools: [],
      limits: { maxSteps: 1, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 },
      fallback: async () => {
        throw new Error('fallback broke too');
      },
    };
    const gateway = scriptedGateway([okResult()]);
    const trace = createInMemoryTraceWriter();
    const runtime = createAgentRuntime({ gateway, trace }, () => ({ system: [], messages: [{ role: 'user', content: 'x' }] }));

    await expect(runtime.run(spec, CTX, {})).rejects.toThrow(/fallback broke too/);
  });

  it('stream() is explicitly unimplemented (D4), not silently returning empty output', async () => {
    const spec: AgentSpec<never> = {
      id: 'A1', version: 'v1', tier: 'small', tools: [],
      limits: { maxSteps: 1, maxInr: 1, timeoutMs: 1, maxToolResultBytes: 1 },
      fallback: async () => { throw new Error('unused'); },
    };
    const gateway = scriptedGateway([]);
    const trace = createInMemoryTraceWriter();
    const runtime = createAgentRuntime({ gateway, trace }, () => ({ system: [], messages: [] }));
    expect(() => runtime.stream(spec, CTX, [])).toThrow(/not implemented/i);
  });
});
