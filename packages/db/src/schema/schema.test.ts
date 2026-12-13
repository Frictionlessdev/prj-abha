import { getTableColumns, getTableName } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from './index';
import { CONCEPT_ID_REGEX, GLOBAL_TABLES, TENANT_ROOT, TENANT_TABLES } from '../tables';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const allTables = Object.values(schema).filter((v) => v instanceof PgTable) as PgTable<any>[];
const allTableNames = allTables.map((t) => getTableName(t));

describe('table classification (T0.2)', () => {
  it('exports exactly 35 tables', () => {
    expect(allTableNames.length).toBe(35);
  });

  it('every exported table appears in exactly one of TENANT_ROOT/TENANT_TABLES/GLOBAL_TABLES', () => {
    const classified = [...TENANT_ROOT, ...TENANT_TABLES, ...GLOBAL_TABLES];
    expect(new Set(classified).size).toBe(classified.length);
    expect([...allTableNames].sort()).toEqual([...classified].sort());
  });

  it('every tenant table (root + non-global) has a NOT NULL school_id, except the root', () => {
    for (const table of allTables) {
      const name = getTableName(table);
      const columns = getTableColumns(table);
      if ((TENANT_ROOT as readonly string[]).includes(name)) {
        expect(columns.schoolId, `${name} (tenant root) should have no school_id`).toBeUndefined();
      } else if ((TENANT_TABLES as readonly string[]).includes(name)) {
        expect(columns.schoolId, `${name} should have a school_id column`).toBeDefined();
        expect(columns.schoolId!.notNull, `${name}.school_id should be NOT NULL`).toBe(true);
      } else {
        expect(columns.schoolId, `${name} is global and should have no school_id`).toBeUndefined();
      }
    }
  });
});

describe('CONCEPT_ID_REGEX', () => {
  it.each(['CBSE8.MATH.CH01.C01', 'CBSE8.SCI.CH12.C03'])('accepts %s', (id) => {
    expect(CONCEPT_ID_REGEX.test(id)).toBe(true);
  });

  it.each([
    'cbse8.math.ch01.c01', // lowercase
    'CBSE9.MATH.CH01.C01', // wrong grade
    'CBSE8.MATH.CH1.C01', // single-digit chapter
    'CBSE8.ENG.CH01.C01', // unknown subject
    'CBSE8.MATH.CH01.C01x', // trailing garbage
  ])('rejects %s', (id) => {
    expect(CONCEPT_ID_REGEX.test(id)).toBe(false);
  });
});
