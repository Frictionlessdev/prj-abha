import type Anthropic from '@anthropic-ai/sdk';
import { resolveModelId } from '@abha/config';
import { toOutputFormatSchema } from '@abha/contracts';
import type { LlmRequest } from './llm.js';

export interface BuiltRequest {
  /** `fallbacks` only exists on the beta params shape - present here only when `betas` is non-empty. */
  params: Anthropic.Messages.MessageCreateParamsNonStreaming & {
    fallbacks?: Anthropic.Beta.Messages.BetaFallbacksParam;
  };
  /** Beta header required only when fallbacks are actually enabled for this call. */
  betas: string[];
}

export type BuildResult = { ok: true; request: BuiltRequest } | { ok: false; message: string };

export interface RequestBuilderOptions {
  fallbacksEnabled: boolean;
  inferenceGeo: string;
}

const FALLBACK_BETA_HEADER = 'server-side-fallback-2026-07-01';

/**
 * Converts an `LlmRequest` into the real SDK request shape. Model ids,
 * `output_config`, `thinking`, `inference_geo` and fallbacks are all
 * resolved here so no other module ever constructs an SDK params object by
 * hand (PRD §8.3; CLAUDE.md rules 4/5).
 */
export function buildMessageParams(req: LlmRequest, opts: RequestBuilderOptions): BuildResult {
  const lastMessage = req.messages.at(-1);
  if (lastMessage?.role === 'assistant') {
    return { ok: false, message: 'assistant prefill is not supported on these models (PRD §8.3)' };
  }

  // T10.1/D1: a tool loop and a single structured-output call are different
  // request shapes - mutually exclusive, not layered.
  if (req.tools && req.outputSchema) {
    return { ok: false, message: 'tools and outputSchema are mutually exclusive on one request' };
  }
  // Defence in depth beyond the type: `LlmToolChoice` can only type-check as
  // 'auto', but guard against a bypass (e.g. an `as any` cast) reaching here.
  if (req.toolChoice && req.toolChoice.type !== 'auto') {
    return { ok: false, message: `toolChoice must be 'auto' - forced tool choice is rejected by the API on Sonnet/Opus (PRD §8.3)` };
  }

  const system = req.system.map((block, i, arr) =>
    i === arr.length - 1 ? { ...block, cache_control: { type: 'ephemeral' as const } } : block,
  );

  const params: BuiltRequest['params'] = {
    model: resolveModelId(req.tier),
    max_tokens: req.maxTokens,
    messages: req.messages,
    system,
    inference_geo: opts.inferenceGeo,
    stream: false,
  };

  if (req.tools && req.tools.length > 0) {
    params.tools = req.tools.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.inputSchema as Anthropic.Messages.Tool.InputSchema,
      strict: true,
    }));
    params.tool_choice = {
      type: 'auto',
      disable_parallel_tool_use: req.toolChoice?.disableParallelToolUse,
    };
  }

  if (req.effort) {
    params.thinking = { type: 'adaptive' };
  }

  const outputConfig: Anthropic.Messages.OutputConfig = {};
  if (req.effort) outputConfig.effort = req.effort;
  if (req.outputSchema) {
    outputConfig.format = { type: 'json_schema', schema: toOutputFormatSchema(req.outputSchema) };
  }
  if (Object.keys(outputConfig).length > 0) params.output_config = outputConfig;

  // Haiku 5.5 has no server-side fallback (PRD §8.3) - only Sonnet/Opus get the field.
  const betas: string[] = [];
  if (opts.fallbacksEnabled && req.tier !== 'small') {
    betas.push(FALLBACK_BETA_HEADER);
    params.fallbacks = 'default';
  }

  return { ok: true, request: { params, betas } };
}
