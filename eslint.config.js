// @ts-check
// Flat ESLint config for the Abha monorepo.
// NOTE: uses ESM syntax - requires "type": "module" in the root package.json.
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.turbo/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.venv/**',
      'tooling/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    // T0.4/CLAUDE.md rule 4: the only place `@anthropic-ai/sdk` may be
    // imported. Every other package must go through packages/providers.
    files: ['**/*.ts'],
    ignores: ['packages/providers/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@anthropic-ai/sdk',
              message: 'Import the LLM gateway from @abha/providers instead (CLAUDE.md rule 4) - never the SDK directly outside packages/providers.',
            },
          ],
        },
      ],
    },
  },
  prettierConfig,
);
