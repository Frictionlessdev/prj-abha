/**
 * Fixture process for the loadEnv integration test - deliberately NOT a
 * .test.ts file, so vitest never tries to run it directly. Prints OK or
 * FAIL and exits accordingly, so the parent test can assert on a real
 * process boundary rather than an in-process function call.
 */
import { loadEnv } from '../env.js';

try {
  const env = loadEnv(process.env);
  process.stdout.write(`OK ${JSON.stringify(env)}\n`);
  process.exit(0);
} catch (err) {
  process.stderr.write(`FAIL ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
}
