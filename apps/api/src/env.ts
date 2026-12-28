import { z } from 'zod';

/** T0.6: fails loudly on bad/missing config, same discipline as packages/config's loadEnv() - never a silent default for anything security-relevant. */
export const ApiEnv = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3001),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET must be at least 16 characters'),
  DEMO_MODE: z
    .string()
    .default('false')
    .transform((v) => v === '1' || v.toLowerCase() === 'true'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});
export type ApiEnv = z.infer<typeof ApiEnv>;

export function loadApiEnv(source: NodeJS.ProcessEnv = process.env): ApiEnv {
  const result = ApiEnv.safeParse(source);
  if (!result.success) {
    throw new Error(`apps/api: invalid environment - ${result.error.message}`);
  }
  return result.data;
}
