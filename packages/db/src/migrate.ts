import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

export async function runMigrate(
  databaseUrl: string | undefined,
  io: { stdout: (s: string) => void; stderr: (s: string) => void } = {
    stdout: (s) => process.stdout.write(s),
    stderr: (s) => process.stderr.write(s),
  },
): Promise<number> {
  if (!databaseUrl || databaseUrl.trim() === '') {
    io.stderr('db:migrate: DATABASE_URL is not set. Copy .env.example to .env and fill it in.\n');
    return 1;
  }
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool);
  try {
    await migrate(db, { migrationsFolder: new URL('../migrations', import.meta.url).pathname });
    io.stdout('db:migrate: OK\n');
    return 0;
  } catch (err) {
    io.stderr(`db:migrate: ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  } finally {
    await pool.end();
  }
}

const entry = process.argv[1] ?? '';
if (/migrate\.(ts|js|mjs|cjs)$/.test(entry)) {
  void runMigrate(process.env.DATABASE_URL).then((code) => {
    process.exitCode = code;
  });
}
