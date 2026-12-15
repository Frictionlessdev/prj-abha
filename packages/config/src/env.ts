import { z } from '@abha/contracts';

/**
 * T0.5/D1: PROVIDER_MODE's PRD prose says it "defaults to replay" (FR-DEMO-02),
 * but this task's own acceptance criteria require loading to fail loudly if
 * it's missing. Resolution: no default here - `replay` is declared
 * explicitly in .env.example and every deployed environment instead, so the
 * operational default stays the same but is never silent.
 */
const EnvSchema = z.object({
  DEMO_MODE: z.enum(['0', '1']),
  PROVIDER_MODE: z.enum(['live', 'record', 'replay']),
  ALLOW_OVERSPEND: z.enum(['0', '1']).optional().default('0'),
});

export type Env = z.infer<typeof EnvSchema>;

/**
 * Validates `process.env` (or an injected source, for tests). Throws a single
 * error naming every missing or invalid variable - never a silent default
 * for DEMO_MODE/PROVIDER_MODE. Call this explicitly where a process boots;
 * nothing in this package calls it at import time.
 */
export function loadEnv(source: Readonly<Record<string, string | undefined>> = process.env): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`@abha/config loadEnv: invalid environment - ${problems}`);
  }
  return result.data;
}
