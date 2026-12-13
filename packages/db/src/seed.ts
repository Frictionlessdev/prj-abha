import { Pool } from 'pg';

/**
 * Empty seed runner for T0.2 - connects, confirms the connection works, and
 * exits 0 without inserting anything. Curriculum seed data is T1.x; the
 * synthetic demo class/tenant is T8.1/T8.2. Any future seed data must be
 * synthetic (ADR-06) - never real student data (CLAUDE.md rule 1).
 */
export async function runSeed(
  databaseUrl: string | undefined,
  io: { stdout: (s: string) => void; stderr: (s: string) => void } = {
    stdout: (s) => process.stdout.write(s),
    stderr: (s) => process.stderr.write(s),
  },
): Promise<number> {
  if (!databaseUrl || databaseUrl.trim() === '') {
    io.stderr('db:seed: DATABASE_URL is not set. Copy .env.example to .env and fill it in.\n');
    return 1;
  }
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await pool.query('select 1');
    io.stdout('db:seed: no seed data in T0.2 (curriculum is T1.x, demo tenant is T8.1/T8.2)\n');
    return 0;
  } catch (err) {
    io.stderr(`db:seed: ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  } finally {
    await pool.end();
  }
}

const entry = process.argv[1] ?? '';
if (/seed\.(ts|js|mjs|cjs)$/.test(entry)) {
  void runSeed(process.env.DATABASE_URL).then((code) => {
    process.exitCode = code;
  });
}
