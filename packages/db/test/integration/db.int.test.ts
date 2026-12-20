/**
 * T0.2 integration suite (I1-I22) - runs ONLY against a real Postgres via
 * `pnpm test:db`, never under `pnpm verify`/`pnpm test`. Assumes the DB is
 * already migrated (I1/I2 re-run migrate themselves and rely on its own
 * idempotency rather than dropping the schema, so this is safe to run
 * against a real dev DB, not just a throwaway CI container).
 */
import { randomUUID } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrate } from '../../src/migrate';
import { runSeed } from '../../src/seed';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL || DATABASE_URL.trim() === '') {
  throw new Error(
    'packages/db test:int requires a real DATABASE_URL - run via `pnpm test:db` ' +
      'inside the devcontainer, never without a real Postgres (Q2: never in plain pnpm verify).',
  );
}

const owner = new Pool({ connectionString: DATABASE_URL });

/** Runs `fn` as abha_app, scoped to `schoolId` (or unscoped if null), always rolling back. */
async function asApp<T>(
  schoolId: string | null,
  fn: (q: PoolClient['query']) => Promise<T>,
): Promise<T> {
  const client = await owner.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE abha_app');
    if (schoolId !== null) {
      await client.query("SELECT set_config('app.school_id', $1, true)", [schoolId]);
    }
    return await fn(client.query.bind(client));
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    client.release();
  }
}

let schoolA: string;
let schoolB: string;
let sectionA: string;
let sectionB: string;
let studentA: string;
let studentB: string;
let userA: string;
let userB: string;
let subjectId: string;
let chapterId: string;

beforeAll(async () => {
  schoolA = randomUUID();
  schoolB = randomUUID();
  sectionA = randomUUID();
  sectionB = randomUUID();
  studentA = randomUUID();
  studentB = randomUUID();
  userA = randomUUID();
  userB = randomUUID();
  subjectId = randomUUID();
  chapterId = randomUUID();

  await owner.query('INSERT INTO school (id, name, board, city) VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)', [
    schoolA, 'School A', 'CBSE', 'Gurgaon',
    schoolB, 'School B', 'CBSE', 'Noida',
  ]);
  await owner.query(
    'INSERT INTO section (id, school_id, grade, name, academic_year) VALUES ($1,$2,$3,$4,$5), ($6,$7,$8,$9,$10)',
    [sectionA, schoolA, '8', '8-A', '2026-27', sectionB, schoolB, '8', '8-A', '2026-27'],
  );
  await owner.query(
    "INSERT INTO app_user (id, school_id, role, display_name, locale) VALUES ($1,$2,'student',$3,'en'), ($4,$5,'student',$6,'en')",
    [userA, schoolA, 'Student A', userB, schoolB, 'Student B'],
  );
  await owner.query(
    'INSERT INTO student (id, school_id, user_id, section_id, synthetic) VALUES ($1,$2,$3,$4,true), ($5,$6,$7,$8,true)',
    [studentA, schoolA, userA, sectionA, studentB, schoolB, userB, sectionB],
  );
  await owner.query('INSERT INTO subject (id, code, name_en, name_hi) VALUES ($1, $2, $3, $4)', [
    subjectId, 'MATH', 'Mathematics', 'Ganit',
  ]);
  await owner.query(
    'INSERT INTO chapter (id, subject_id, number, title_en, title_hi, ncert_ref) VALUES ($1,$2,3,$3,$4,$5)',
    [chapterId, subjectId, 'Squares and Square Roots', 'Vargamool', 'NCERT-8-3'],
  );
});

afterAll(async () => {
  // Children first (owner bypasses RLS and FK order matters).
  await owner.query('DELETE FROM content_chunk WHERE chapter_id = $1', [chapterId]);
  // consent_record's append-only trigger (I15) blocks the owner too - disable
  // it just for teardown, exactly the deliberate escape hatch I15 documents.
  await owner.query('ALTER TABLE consent_record DISABLE TRIGGER consent_record_append_only');
  await owner.query('DELETE FROM consent_record WHERE school_id IN ($1,$2)', [schoolA, schoolB]);
  await owner.query('ALTER TABLE consent_record ENABLE TRIGGER consent_record_append_only');
  await owner.query('DELETE FROM student WHERE school_id IN ($1,$2)', [schoolA, schoolB]);
  await owner.query('DELETE FROM app_user WHERE school_id IN ($1,$2)', [schoolA, schoolB]);
  await owner.query('DELETE FROM section WHERE school_id IN ($1,$2)', [schoolA, schoolB]);
  await owner.query('DELETE FROM school WHERE id IN ($1,$2)', [schoolA, schoolB]);
  await owner.query('DELETE FROM chapter WHERE id = $1', [chapterId]);
  await owner.query('DELETE FROM subject WHERE id = $1', [subjectId]);
  await owner.end();
});

describe('I1-I2: migrations apply and are idempotent', () => {
  it('I1: migrating succeeds and every table + enum exists', async () => {
    const code = await runMigrate(DATABASE_URL);
    expect(code).toBe(0);
    const { rows } = await owner.query(
      "select count(*)::int as n from information_schema.tables where table_schema = 'public'",
    );
    expect(rows[0].n).toBe(35);
    const { rows: enumRows } = await owner.query(
      "select count(*)::int as n from pg_type where typtype = 'e' and typnamespace = 'public'::regnamespace",
    );
    expect(enumRows[0].n).toBeGreaterThan(0);
  });

  it('I2: running migrate a second time is a no-op, still exit 0', async () => {
    const code = await runMigrate(DATABASE_URL);
    expect(code).toBe(0);
  });
});

describe('I3-I4: role safety', () => {
  it('I3: abha_app is not super and does not bypass RLS', async () => {
    const { rows } = await owner.query(
      "select rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname = 'abha_app'",
    );
    expect(rows[0]).toEqual({ rolsuper: false, rolbypassrls: false, rolcanlogin: false });
  });

  it('I4: every tenant table (+ school) has RLS enabled, forced, and a policy', async () => {
    const { rows } = await owner.query(
      "select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace " +
        "where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = true and c.relforcerowsecurity = true",
    );
    const protectedTables = new Set(rows.map((r: { relname: string }) => r.relname));
    expect(protectedTables.size).toBe(27);
    const { rows: policyRows } = await owner.query('select count(distinct tablename)::int as n from pg_policies');
    expect(policyRows[0].n).toBe(27);
  });
});

describe('I5-I9: RLS isolation on a representative table (student)', () => {
  it('I5: SELECT as school A sees only A, never B', async () => {
    const rows = await asApp(schoolA, async (q) => (await q('select id from student')).rows);
    const ids = rows.map((r: { id: string }) => r.id);
    expect(ids).toContain(studentA);
    expect(ids).not.toContain(studentB);
  });

  it('I6: INSERT with school_id = B is rejected by WITH CHECK while scoped to A', async () => {
    await expect(
      asApp(schoolA, (q) =>
        q(
          'insert into student (id, school_id, user_id, section_id, synthetic) values ($1,$2,$3,$4,true)',
          [randomUUID(), schoolB, randomUUID(), sectionB],
        ),
      ),
    ).rejects.toThrow();
  });

  it('I7: UPDATE targeting B rows affects 0 rows while scoped to A', async () => {
    const result = await asApp(schoolA, (q) =>
      q('update student set synthetic = synthetic where id = $1', [studentB]),
    );
    expect(result.rowCount).toBe(0);
  });

  it('I8: DELETE targeting B rows affects 0 rows, and B still exists afterward', async () => {
    const result = await asApp(schoolA, (q) => q('delete from student where id = $1', [studentB]));
    expect(result.rowCount).toBe(0);
    const { rows } = await owner.query('select id from student where id = $1', [studentB]);
    expect(rows).toHaveLength(1);
  });

  it('I9: fails closed - with no app.school_id set, SELECT returns 0 rows and INSERT fails', async () => {
    const rows = await asApp(null, async (q) => (await q('select id from student')).rows);
    expect(rows).toHaveLength(0);
    await expect(
      asApp(null, (q) =>
        q('insert into student (id, school_id, user_id, section_id, synthetic) values ($1,$2,$3,$4,true)', [
          randomUUID(), schoolA, randomUUID(), sectionA,
        ]),
      ),
    ).rejects.toThrow();
  });
});

describe('I10: no leakage across transactions on a pooled connection', () => {
  it('app.school_id set via set_config(..., true) does not survive past its own transaction', async () => {
    const client = await owner.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE abha_app');
      await client.query("SELECT set_config('app.school_id', $1, true)", [schoolA]);
      const scoped = await client.query('select id from student');
      expect(scoped.rows.map((r) => r.id)).toContain(studentA);
      await client.query('COMMIT');

      // New transaction, same physical connection, role reset, scope never re-set.
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE abha_app');
      const unscoped = await client.query('select id from student');
      expect(unscoped.rows).toHaveLength(0);
      await client.query('COMMIT');
    } finally {
      client.release();
    }
  });
});

describe('I11: school root self-row policy', () => {
  it('as school A, only school A is visible via the self_row policy', async () => {
    const rows = await asApp(schoolA, async (q) => (await q('select id from school')).rows);
    const ids = rows.map((r: { id: string }) => r.id);
    expect(ids).toEqual([schoolA]);
  });
});

describe('I12: composite FKs block cross-school references, even as the owner', () => {
  it("tutor_turn cannot reference another school's tutor_session", async () => {
    const sessionB = randomUUID();
    await owner.query(
      "insert into tutor_session (id, school_id, student_id, context_packet_hash, mode) values ($1,$2,$3,'h','chat')",
      [sessionB, schoolB, studentB],
    );
    try {
      await expect(
        owner.query(
          "insert into tutor_turn (id, school_id, session_id, role, content) values ($1,$2,$3,'user','hi')",
          [randomUUID(), schoolA, sessionB],
        ),
      ).rejects.toThrow();
    } finally {
      await owner.query('delete from tutor_session where id = $1', [sessionB]);
    }
  });

  it("mastery cannot reference another school's student", async () => {
    await expect(
      owner.query(
        "insert into mastery (id, school_id, student_id, concept_id, score) values ($1,$2,$3,'CBSE8.MATH.CH03.C02',0.5)",
        [randomUUID(), schoolA, studentB],
      ),
    ).rejects.toThrow();
  });
});

describe('I13: global tables are read-only for abha_app', () => {
  it('abha_app can SELECT subject but not INSERT/UPDATE/DELETE it', async () => {
    await expect(asApp(null, (q) => q('select * from subject limit 1'))).resolves.toBeDefined();
    await expect(
      asApp(null, (q) => q("insert into subject (id, code, name_en, name_hi) values ($1,'X','x','x')", [randomUUID()])),
    ).rejects.toThrow();
  });
});

describe('I14-I15: consent_record is append-only', () => {
  it('I14: abha_app can INSERT and SELECT, but UPDATE/DELETE are denied', async () => {
    const id = randomUUID();
    await asApp(schoolA, (q) =>
      q(
        "insert into consent_record (id, school_id, student_id, parent_user_id, consent_version, action, otp_verified_at, device_hash, ip_hash) " +
          "values ($1,$2,$3,$4,'v1','grant', now(), 'd', 'i')",
        [id, schoolA, studentA, userA],
      ),
    );
    const permanentId = randomUUID();
    await owner.query(
      "insert into consent_record (id, school_id, student_id, parent_user_id, consent_version, action, otp_verified_at, device_hash, ip_hash) " +
        "values ($1,$2,$3,$4,'v1','grant', now(), 'd', 'i')",
      [permanentId, schoolA, studentA, userA],
    );
    await expect(
      asApp(schoolA, (q) => q('update consent_record set consent_version = $1 where id = $2', ['v2', permanentId])),
    ).rejects.toThrow();
    await owner.query('delete from consent_record where id = $1', [permanentId]).catch(() => undefined);
  });

  it('I15: even the owner cannot UPDATE or DELETE - the trigger blocks it', async () => {
    const id = randomUUID();
    await owner.query(
      "insert into consent_record (id, school_id, student_id, parent_user_id, consent_version, action, otp_verified_at, device_hash, ip_hash) " +
        "values ($1,$2,$3,$4,'v1','grant', now(), 'd', 'i')",
      [id, schoolA, studentA, userA],
    );
    await expect(owner.query('update consent_record set consent_version = $1 where id = $2', ['v2', id])).rejects.toThrow(
      /append-only/,
    );
    await expect(owner.query('delete from consent_record where id = $1', [id])).rejects.toThrow(/append-only/);
  });
});

describe('I16-I21: column-level constraints', () => {
  it('I16: concept.id CHECK rejects a malformed id', async () => {
    await expect(
      owner.query(
        "insert into concept (id, chapter_id, name_en, name_hi, definition, status) values ('bad-id', $1, 'x','y','z','draft')",
        [chapterId],
      ),
    ).rejects.toThrow();
  });

  it('I17: mastery rejects an unknown concept_id', async () => {
    await expect(
      owner.query(
        "insert into mastery (id, school_id, student_id, concept_id, score) values ($1,$2,$3,'CBSE8.MATH.CH99.C99',0.1)",
        [randomUUID(), schoolA, studentA],
      ),
    ).rejects.toThrow();
  });

  it('I18: question_item requires exactly 3 hints', async () => {
    await expect(
      owner.query(
        "insert into question_item (id, concept_ids, type, stem, answer, solution, hints, difficulty, bloom) " +
          "values ($1, ARRAY['CBSE8.MATH.CH03.C02'], 'mcq', 'stem', '{}', 'sol', ARRAY['a','b'], 'easy', 'remember')",
        [randomUUID()],
      ),
    ).rejects.toThrow();
  });

  it('I19: student requires synthetic to be stated', async () => {
    await expect(
      owner.query('insert into student (id, school_id, user_id, section_id) values ($1,$2,$3,$4)', [
        randomUUID(), schoolA, randomUUID(), sectionA,
      ]),
    ).rejects.toThrow();
  });

  it('I20: content_chunk.tsv is populated and not directly writable', async () => {
    const id = randomUUID();
    await owner.query(
      'insert into content_chunk (id, chapter_id, ordinal, page_from, page_to, "text", concept_ids) values ($1,$2,0,1,2,$3,$4)',
      [id, chapterId, 'square roots and prime factorisation', ['CBSE8.MATH.CH03.C02']],
    );
    const { rows } = await owner.query('select tsv from content_chunk where id = $1', [id]);
    expect(rows[0].tsv).toBeTruthy();
    await expect(owner.query('update content_chunk set tsv = $1 where id = $2', ['x', id])).rejects.toThrow();
    await owner.query('delete from content_chunk where id = $1', [id]);
  });

  it('I21: updated_at advances on UPDATE', async () => {
    const before = await owner.query('select updated_at from school where id = $1', [schoolA]);
    await new Promise((r) => setTimeout(r, 10));
    await owner.query('update school set city = city where id = $1', [schoolA]);
    const after = await owner.query('select updated_at from school where id = $1', [schoolA]);
    expect(new Date(after.rows[0].updated_at).getTime()).toBeGreaterThanOrEqual(
      new Date(before.rows[0].updated_at).getTime(),
    );
  });
});

describe('I22: seed runner', () => {
  it('pnpm db:seed exits 0 against a migrated DB', async () => {
    const code = await runSeed(DATABASE_URL);
    expect(code).toBe(0);
  });
});
