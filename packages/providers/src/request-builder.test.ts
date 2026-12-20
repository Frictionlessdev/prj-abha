import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { resolveModelId } from '@abha/config';
import { buildMessageParams } from './request-builder.js';
import type { LlmRequest } from './llm.js';

function baseRequest(overrides: Partial<LlmRequest> = {}): LlmRequest {
  return {
    purpose: 'synthetic.chat',
    tier: 'small',
    system: [{ type: 'text', text: 'You are a helpful tutor.' }],
    messages: [{ role: 'user', content: 'Hello' }],
    maxTokens: 256,
    ...overrides,
  };
}

const OPTS = { fallbacksEnabled: false, inferenceGeo: 'global' };

describe('buildMessageParams', () => {
  it('resolves the model id via resolveModelId, never a literal', () => {
    const result = buildMessageParams(baseRequest({ tier: 'mid' }), OPTS);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.request.params.model).toBe(resolveModelId('mid'));
  });

  it('puts cache_control on the last system block only', () => {
    const result = buildMessageParams(
      baseRequest({ system: [{ type: 'text', text: 'first' }, { type: 'text', text: 'last' }] }),
      OPTS,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      const system = result.request.params.system as Array<{ text: string; cache_control?: unknown }>;
      expect(system[0]?.cache_control).toBeUndefined();
      expect(system[1]?.cache_control).toEqual({ type: 'ephemeral' });
    }
  });

  it('builds output_config.format from a zod schema', () => {
    const schema = z.object({ answer: z.string() });
    const result = buildMessageParams(baseRequest({ outputSchema: schema, effort: 'low' }), OPTS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.request.params.output_config?.format?.type).toBe('json_schema');
      expect(result.request.params.output_config?.effort).toBe('low');
    }
  });

  it('sets thinking to adaptive only when effort is requested, and never sends budget_tokens', () => {
    const withEffort = buildMessageParams(baseRequest({ effort: 'medium' }), OPTS);
    const withoutEffort = buildMessageParams(baseRequest({}), OPTS);
    expect(withEffort.ok && withEffort.request.params.thinking).toEqual({ type: 'adaptive' });
    expect(withoutEffort.ok && withoutEffort.request.params.thinking).toBeUndefined();
    const serialized = JSON.stringify(withEffort.ok ? withEffort.request.params : {});
    expect(serialized).not.toContain('budget_tokens');
  });

  it('never sets a forced tool_choice', () => {
    const result = buildMessageParams(baseRequest({}), OPTS);
    expect(result.ok && result.request.params.tool_choice).toBeUndefined();
  });

  it('rejects assistant prefill (final message role assistant)', () => {
    const result = buildMessageParams(
      baseRequest({ messages: [{ role: 'user', content: 'Hi' }, { role: 'assistant', content: 'The answer is (' }] }),
      OPTS,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/prefill/);
  });

  it('sets inference_geo explicitly from config, always present', () => {
    const result = buildMessageParams(baseRequest({}), { fallbacksEnabled: false, inferenceGeo: 'global' });
    expect(result.ok && result.request.params.inference_geo).toBe('global');
  });

  it('adds fallbacks and the beta header only when enabled AND the tier is not small (Haiku has no fallback)', () => {
    const smallWithFallbacks = buildMessageParams(baseRequest({ tier: 'small' }), { fallbacksEnabled: true, inferenceGeo: 'global' });
    const midWithFallbacks = buildMessageParams(baseRequest({ tier: 'mid' }), { fallbacksEnabled: true, inferenceGeo: 'global' });
    const midWithoutFallbacks = buildMessageParams(baseRequest({ tier: 'mid' }), OPTS);

    expect(smallWithFallbacks.ok && smallWithFallbacks.request.betas).toEqual([]);
    expect(smallWithFallbacks.ok && smallWithFallbacks.request.params.fallbacks).toBeUndefined();

    expect(midWithFallbacks.ok && midWithFallbacks.request.betas).toEqual(['server-side-fallback-2026-07-01']);
    expect(midWithFallbacks.ok && midWithFallbacks.request.params.fallbacks).toBe('default');

    expect(midWithoutFallbacks.ok && midWithoutFallbacks.request.betas).toEqual([]);
    expect(midWithoutFallbacks.ok && midWithoutFallbacks.request.params.fallbacks).toBeUndefined();
  });
});

describe('buildMessageParams - tool support (T10.1/D1)', () => {
  const tools = [{ name: 'get_hint', description: 'Get a hint', inputSchema: { type: 'object', properties: { level: { type: 'number' } } } }];

  it('maps tools to the SDK shape with strict:true and input_schema', () => {
    const result = buildMessageParams(baseRequest({ tools }), OPTS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.request.params.tools).toEqual([
        { name: 'get_hint', description: 'Get a hint', input_schema: tools[0]!.inputSchema, strict: true },
      ]);
      expect(result.request.params.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: undefined });
    }
  });

  it('rejects tools combined with outputSchema - mutually exclusive request shapes', () => {
    const result = buildMessageParams(baseRequest({ tools, outputSchema: z.object({ x: z.string() }) }), OPTS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/mutually exclusive/);
  });

  it('rejects a non-auto toolChoice at runtime, defence in depth beyond the type', () => {
    const result = buildMessageParams(
      baseRequest({ tools, toolChoice: { type: 'any' } as unknown as LlmRequest['toolChoice'] }),
      OPTS,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/auto/);
  });

  it('does not set tools/tool_choice at all when no tools are requested', () => {
    const result = buildMessageParams(baseRequest({}), OPTS);
    expect(result.ok && result.request.params.tools).toBeUndefined();
    expect(result.ok && result.request.params.tool_choice).toBeUndefined();
  });
});
