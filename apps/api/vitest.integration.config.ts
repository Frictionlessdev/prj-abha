import { defineConfig } from 'vitest/config';

/** Real Postgres, real buildApp() + app.inject() - same convention as every package's own test:int. Invoked only via `pnpm test:int` -> root `pnpm test:db`. */
export default defineConfig({
  test: {
    include: ['test/integration/**/*.int.test.ts'],
    environment: 'node',
    restoreMocks: true,
    testTimeout: 20000,
  },
});
