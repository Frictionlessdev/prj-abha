import { defineConfig, devices } from '@playwright/test';

/**
 * T0.6/D2: runs against a real `next build && next start` (not dev mode) -
 * localhost counts as a secure context for Chrome's PWA installability
 * checks, matching the real production build everywhere else. Requires the
 * real API (apps/api) running separately on API_URL - not started here,
 * since it also needs a real dev Postgres.
 */
export default defineConfig({
  testDir: 'test/e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
  },
  webServer: {
    command: 'pnpm build && pnpm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      DEMO_MODE: 'true',
      API_URL: process.env.API_URL ?? 'http://localhost:3001',
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
