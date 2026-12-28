import { defineConfig } from 'vitest/config';

export default defineConfig({
  // apps/web's .tsx tests use the automatic JSX runtime (no `import React` needed per file) - harmless elsewhere, since only .tsx files invoke the JSX transform at all.
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    include: [
      'scripts/**/*.test.ts',
      'tests/**/*.test.ts',
      'packages/**/src/**/*.test.ts',
      'apps/**/src/**/*.test.ts',
      'apps/**/src/**/*.test.tsx',
    ],
    exclude: ['**/node_modules/**', '**/dist/**', '**/.turbo/**', '**/coverage/**'],
    environment: 'node',
    // React component tests (apps/web) need a DOM; everything else stays
    // fast, real Node - never jsdom for server/API/worker logic.
    environmentMatchGlobs: [['apps/web/src/**/*.test.tsx', 'jsdom']],
    setupFiles: ['apps/web/test/setup.ts'],
    restoreMocks: true,
  },
});
