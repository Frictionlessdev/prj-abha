import { z } from 'zod';

export const WorkerEnv = z.object({
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});
export type WorkerEnv = z.infer<typeof WorkerEnv>;

export function loadWorkerEnv(source: NodeJS.ProcessEnv = process.env): WorkerEnv {
  const result = WorkerEnv.safeParse(source);
  if (!result.success) {
    throw new Error(`apps/worker: invalid environment - ${result.error.message}`);
  }
  return result.data;
}
