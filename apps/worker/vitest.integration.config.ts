import { defineConfig } from 'vitest/config';

/** Real Postgres, a real pg-boss instance - invoked only via `pnpm test:int` -> root `pnpm test:db`. */
export default defineConfig({
  test: {
    include: ['test/integration/**/*.int.test.ts'],
    environment: 'node',
    restoreMocks: true,
    testTimeout: 30000,
  },
});
