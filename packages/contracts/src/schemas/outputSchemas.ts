import type { z } from 'zod';
import { LessonExtraction } from './extraction.js';
import { RevisionPlan } from './plan.js';
import { GuardrailVerdict } from './guardrail.js';
import { DigestFacts, GradeResult, SectionInsights } from './agent.js';

/**
 * The six schemas that are model OUTPUTS - the only ones safe to pass
 * through `toOutputFormatSchema()`. `ContextPacket` is tutor INPUT, never a
 * model output, and is deliberately not a member of this registry (T0.3/D2).
 */
export const OUTPUT_SCHEMAS = {
  LessonExtraction,
  RevisionPlan,
  GuardrailVerdict,
  GradeResult,
  DigestFacts,
  SectionInsights,
} as const satisfies Record<string, z.ZodType>;
