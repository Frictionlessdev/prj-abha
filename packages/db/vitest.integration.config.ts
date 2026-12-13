import { defineConfig } from 'vitest/config';

/**
 * Separate from the root vitest.config.ts on purpose: these tests need a
 * real Postgres (DATABASE_URL) and must never be picked up by root
 * `pnpm test`/`pnpm verify`, which has to pass with no DB running (Q2).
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
