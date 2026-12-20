import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { LlmGateway, LlmRequest, LlmResult } from '@abha/providers';
import { createRunContext } from './binding.js';
import { runLoop } from './loop.js';
import { defineTool } from './registry.js';
import type { AgentSpec } from './types.js';

const CTX = createRunContext({ schoolId: 's', sectionId: 'sec', date: '2026-12-20', trigger: { kind: 'turn', ref: 'r' } });

function usage() {
  return { inputTokens: 10, outputTokens: 5, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 };
}

/** A gateway whose `complete()` returns one scripted result per call, in order. */
function scriptedGateway(results: LlmResult<unknown>[]): LlmGateway {
  let i = 0;
  return {
    async complete<T>() {
      const result = results[i++];
      if (!result) throw new Error('scriptedGateway: ran out of scripted results');
      return result as LlmResult<T>;
    },
    async *stream() {
      throw new Error('not used in these tests');
    },
    async submitBatch() {
      throw new Error('not used in these tests');
    },
    async collectBatch() {
      throw new Error('not used in these tests');
    },
  };
}

function okResult(overrides: Partial<Extract<LlmResult<unknown>, { ok: true }>> = {}): LlmResult<unknown> {
  return { ok: true, data: '', usage: usage(), model: 'm', stopReason: 'end_turn', ...overrides };
}

const baseSpec: Omit<AgentSpec<{ summary: string }>, 'tools' | 'limits' | 'output'> = {
  id: 'A6',
  version: 'v1',
  tier: 'small',
  fallback: async (_ctx, reason) => ({ summary: `fallback:${reason}` }),
};

describe('runLoop', () => {
  it('terminates on end_turn with the final text as data when no output schema is set', async () => {
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [], limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 } };
    const gateway = scriptedGateway([okResult({ data: 'hello', content: [{ type: 'text', text: 'hello' }] })]);
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'hi' }] }, { gateway });
    expect(outcome).toMatchObject({ status: 'ok', output: 'hello', steps: 1 });
  });

  it('parses and validates the final structured output when an output schema is set', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      ...baseSpec,
      tools: [],
      limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 },
      output: z.object({ summary: z.string() }),
    };
    const gateway = scriptedGateway([okResult({ content: [{ type: 'text', text: '{"summary":"done"}' }] })]);
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'hi' }] }, { gateway });
    expect(outcome).toMatchObject({ status: 'ok', output: { summary: 'done' } });
  });

  it('runs a tool_use call, sends exactly one tool_result user message, and continues the loop', async () => {
    const tool = defineTool({ name: 'get_fact', description: 'x', input: z.object({ topic: z.string() }), access: 'read', run: async (i) => ({ fact: `about ${i.topic}` }) });
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [tool], limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 1000 } };

    const gateway = scriptedGateway([
      okResult({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'get_fact', input: { topic: 'frogs' } }] }),
      okResult({ data: 'final answer', content: [{ type: 'text', text: 'final answer' }] }),
    ]);

    const completeSpy = vi.spyOn(gateway, 'complete');
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'tell me about frogs' }] }, { gateway });

    expect(outcome).toMatchObject({ status: 'ok', output: 'final answer', steps: 2 });
    const secondCallReq = completeSpy.mock.calls[1]?.[0] as LlmRequest;
    const toolResultMessage = secondCallReq.messages.at(-1);
    expect(toolResultMessage?.role).toBe('user');
    expect(Array.isArray(toolResultMessage?.content) && toolResultMessage.content).toHaveLength(1);
  });

  it('wraps tool results with the untrusted-data wrapper (AC4) before sending them back', async () => {
    const tool = defineTool({ name: 'echo', description: 'x', input: z.object({ text: z.string() }), access: 'read', run: async (i) => i.text });
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [tool], limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 1000 } };

    const gateway = scriptedGateway([
      okResult({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'echo', input: { text: 'hi' } }] }),
      okResult({ data: 'done', content: [{ type: 'text', text: 'done' }] }),
    ]);
    const completeSpy = vi.spyOn(gateway, 'complete');
    await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'x' }] }, { gateway });

    const secondCallReq = completeSpy.mock.calls[1]?.[0] as LlmRequest;
    const toolResultBlock = (secondCallReq.messages.at(-1)?.content as Array<{ content: string }>)[0]!;
    expect(toolResultBlock.content).toMatch(/^<tool_result_data tool="echo" trust="untrusted">/);
  });

  it('marks a failed tool call isError:true and continues the loop rather than aborting', async () => {
    const tool = defineTool({ name: 'boom', description: 'x', input: z.object({}), access: 'read', run: async () => { throw new Error('boom'); } });
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [tool], limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 1000 } };

    const gateway = scriptedGateway([
      okResult({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'boom', input: {} }] }),
      okResult({ data: 'recovered', content: [{ type: 'text', text: 'recovered' }] }),
    ]);
    const completeSpy = vi.spyOn(gateway, 'complete');
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'x' }] }, { gateway });

    expect(outcome.status).toBe('ok');
    const secondCallReq = completeSpy.mock.calls[1]?.[0] as LlmRequest;
    const toolResultBlock = (secondCallReq.messages.at(-1)?.content as Array<{ is_error?: boolean }>)[0]!;
    expect(toolResultBlock.is_error).toBe(true);
  });

  it('continues the loop on pause_turn, counting it as a step', async () => {
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [], limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 } };
    const gateway = scriptedGateway([
      okResult({ stopReason: 'pause_turn', content: [{ type: 'text', text: 'partial' }] }),
      okResult({ data: 'finished', content: [{ type: 'text', text: 'finished' }] }),
    ]);
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'x' }] }, { gateway });
    expect(outcome).toMatchObject({ status: 'ok', output: 'finished', steps: 2 });
  });

  it('stops with reason max_steps once the step cap is reached, before making the call that would exceed it', async () => {
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [], limits: { maxSteps: 1, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 } };
    // Script 2 results, but only 1 should ever be consumed (limit stops before the 2nd call).
    const gateway = scriptedGateway([
      okResult({ stopReason: 'pause_turn', content: [{ type: 'text', text: 'partial' }] }),
      okResult({ data: 'should never be reached' }),
    ]);
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'x' }] }, { gateway });
    expect(outcome).toEqual({ status: 'stopped', reason: 'max_steps', steps: 1, costPaise: expect.any(Number) });
  });

  it('routes a refusal result to a stopped outcome with reason "refusal"', async () => {
    const spec: AgentSpec<{ summary: string }> = { ...baseSpec, tools: [], limits: { maxSteps: 3, maxInr: 1000, timeoutMs: 10_000, maxToolResultBytes: 100 } };
    const gateway = scriptedGateway([{ ok: false, kind: 'refusal', message: 'no' }]);
    const outcome = await runLoop(spec, CTX, { system: [], messages: [{ role: 'user', content: 'x' }] }, { gateway });
    expect(outcome).toMatchObject({ status: 'stopped', reason: 'refusal' });
  });
});
