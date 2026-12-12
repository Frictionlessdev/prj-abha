import { describe, expect, it } from 'vitest';
import {
  PLACEHOLDER_OWNERS,
  isPlaceholderCommand,
  resolvePlaceholder,
  runPlaceholder,
} from './placeholder.js';

const EXPECTED: Record<string, string> = {
  'db:migrate': 'T0.2',
  'db:seed': 'T0.2',
  e2e: 'T9.1',
  eval: 'T9.1',
  'demo:reset': 'T8.2',
  dev: 'T0.6',
};

function run(command?: string): { code: number; stderr: string } {
  let stderr = '';
  const argv = ['node', 'scripts/placeholder.ts'];
  if (command !== undefined) argv.push(command);
  const code = runPlaceholder(argv, { stderr: (t) => (stderr += t) });
  return { code, stderr };
}

describe('placeholder runner (D4/Q4)', () => {
  it('maps exactly the six placeholder commands to their owning tasks', () => {
    expect({ ...PLACEHOLDER_OWNERS }).toEqual(EXPECTED);
  });

  it.each(Object.entries(EXPECTED))(
    '"%s" exits 1 and names owning task %s on stderr',
    (command, owner) => {
      const { code, stderr } = run(command);
      expect(code).toBe(1);
      expect(stderr).toContain(command);
      expect(stderr).toContain(owner);
      expect(stderr.endsWith('\n')).toBe(true);
    },
  );

  it('an unknown command also exits 1 with a clear message', () => {
    const { code, stderr } = run('not-a-command');
    expect(code).toBe(1);
    expect(stderr).toMatch(/unknown command "not-a-command"/);
    expect(isPlaceholderCommand('not-a-command')).toBe(false);
  });

  it('a missing command exits 1 (never a silent no-op)', () => {
    const { code, stderr } = run();
    expect(code).toBe(1);
    expect(stderr).toMatch(/no command given/);
    expect(resolvePlaceholder('').exitCode).toBe(1);
  });

  it('does not treat Object.prototype keys as placeholders', () => {
    expect(isPlaceholderCommand('toString')).toBe(false);
    expect(resolvePlaceholder('toString').message).toMatch(/unknown command/);
  });
});
