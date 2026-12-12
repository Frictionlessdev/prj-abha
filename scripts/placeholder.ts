/**
 * Shared runner for root scripts that are not implemented yet (D4/Q4).
 *
 * Usage (from package.json):  tsx scripts/placeholder.ts <command>
 *
 * Every placeholder writes a clear message to stderr naming the task that
 * owns the real implementation and exits 1. It is never a silent no-op.
 */

export const PLACEHOLDER_OWNERS = {
  'db:migrate': 'T0.2',
  'db:seed': 'T0.2',
  e2e: 'T9.1',
  eval: 'T9.1',
  'demo:reset': 'T8.2',
  dev: 'T0.6',
} as const satisfies Record<string, string>;

export type PlaceholderCommand = keyof typeof PLACEHOLDER_OWNERS;

export interface PlaceholderResult {
  /** Always 1: a placeholder never succeeds. */
  exitCode: 1;
  /** Message to write to stderr. */
  message: string;
}

export function isPlaceholderCommand(command: string): command is PlaceholderCommand {
  return Object.prototype.hasOwnProperty.call(PLACEHOLDER_OWNERS, command);
}

/** Pure core logic: map a command name to its stderr message and exit code. */
export function resolvePlaceholder(command: string | undefined): PlaceholderResult {
  if (command === undefined || command === '') {
    return {
      exitCode: 1,
      message:
        'placeholder: no command given. Usage: tsx scripts/placeholder.ts <command>. ' +
        `Known placeholders: ${Object.keys(PLACEHOLDER_OWNERS).join(', ')}.`,
    };
  }
  if (!isPlaceholderCommand(command)) {
    return {
      exitCode: 1,
      message:
        `placeholder: unknown command "${command}". ` +
        `Known placeholders: ${Object.keys(PLACEHOLDER_OWNERS).join(', ')}.`,
    };
  }
  const owner = PLACEHOLDER_OWNERS[command];
  return {
    exitCode: 1,
    message: `"pnpm ${command}" is not implemented yet - it is owned by task ${owner}.`,
  };
}

export interface PlaceholderIo {
  stderr: (text: string) => void;
}

/** Runs the placeholder against an argv array and returns the exit code. */
export function runPlaceholder(argv: readonly string[], io: PlaceholderIo): number {
  const result = resolvePlaceholder(argv[2]);
  io.stderr(`${result.message}\n`);
  return result.exitCode;
}

/* Thin CLI entry point. Detected via argv so it works under both ESM and CJS. */
const entry = process.argv[1] ?? '';
if (/placeholder\.(ts|js|mjs|cjs)$/.test(entry)) {
  process.exitCode = runPlaceholder(process.argv, {
    stderr: (text) => process.stderr.write(text),
  });
}
