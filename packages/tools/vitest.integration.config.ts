import { defineConfig } from 'vitest/config';

/**
 * Real Postgres (RLS-protected tables, plus the global, un-RLS'd content
 * tables - concept/content_chunk, from T1.1's real Science ingestion).
 * Same convention as packages/db, packages/providers and packages/agents.
 * Invoked only via `pnpm test:int` -> root `pnpm test:db`.
 */
export default defineConfig({
  test: {
    include: ['test/integration/**/*.int.test.ts'],
    environment: 'node',
    restoreMocks: true,
    testTimeout: 20000,
  },
});
