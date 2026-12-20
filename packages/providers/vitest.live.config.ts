import { defineConfig } from 'vitest/config';

/**
 * Separate from both the root vitest.config.ts and vitest.integration.config.ts
 * on purpose: these tests make one real, paid call per model to the live
 * Anthropic API and must never run under `pnpm verify`/`pnpm test` or
 * `pnpm test:db`. Invoked only via `pnpm --filter @abha/providers test:live`,
 * which the `llm-live-smoke` CI job calls, gated on `workflow_dispatch` and
 * the ANTHROPIC_API_KEY secret being present.
 */
export default defineConfig({
  test: {
    include: ['test/live/**/*.live.test.ts'],
    environment: 'node',
    restoreMocks: true,
    testTimeout: 30000,
  },
});
