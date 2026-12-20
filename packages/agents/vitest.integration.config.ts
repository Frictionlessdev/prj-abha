import { defineConfig } from 'vitest/config';

/**
 * Real Postgres (RLS-protected agent_run/agent_step), real LlmGateway in
 * replay mode (no live calls) - same convention as packages/db and
 * packages/providers. Invoked only via `pnpm test:int` -> root `pnpm
 * test:db`.
 */
export default defineConfig({
  test: {
    include: ['test/integration/**/*.int.test.ts'],
    environment: 'node',
    restoreMocks: true,
    testTimeout: 20000,
  },
});
