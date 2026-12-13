import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { splitPhoneList } from '@/lib/masters/customer-details';

import { createMigratedScratchDatabase, type ScratchDatabase } from '../../support/scratch-database';

/**
 * CR-04 story 14.01 (AQP-582, AQP-588; AC-8; NFR-039; sizing r7 2.1 to 2.5 and 4.4): the migration `20261213100000_customer_master_details` against real PostgreSQL, over a database that already holds customers.
 * The scratch database has every migration applied, so the test first runs the **rollback note written in the migration's own header** (the statements are read from the file, not copied), which gives back the
 * schema as it was before. It then plants the customers an install could hold and runs the migration file again, in one message, as the other migration tests do (DEF-163). It also proves the rollback note, the
 * previous image's queries on the new schema, and `scripts/sql/cr04-phone-resync.sql` (twice in a row). A draft migration is applied to throwaway databases only (DL-746 (4)). Every value is invented.
 *
 * The tests run in order and share one database.
 */

const MIGRATION_NAME = '20261213100000_customer_master_details';
const migration = readFileSync(fileURLToPath(new URL(`../../../prisma/migrations/${MIGRATION_NAME}/migration.sql`, import.meta.url)), 'utf8');
const resync = readFileSync(fileURLToPath(new URL('../../../scripts/sql/cr04-phone-resync.sql', import.meta.url)), 'utf8');
/** The statements of the header's rollback note, read from the file: the lines that begin with three spaces after the comment mark. */
const ROLLBACK = migration
  .split(/\r?\n/)
  .filter((line) => /^--   (?:DROP|ALTER|DELETE) .*;$/.test(line))
  .map((line) => line.slice('--   '.length));
const CODE = migration
  .split(/\r?\n/)
  .filter((line) => !line.startsWith('--') && line.trim() !== '')
  .join('\n');

const NEW_COLUMNS = ['customer_type', 'state', 'pincode', 'country', 'gstin'];
const OLD_COLUMNS = ['address', 'created_at', 'deleted_at', 'email', 'id', 'name', 'phone', 'short_name', 'updated_at'];
const ELEVEN = Array.from({ length: 11 }, (_, index) => `0000${index + 10}`).join(', ');

/** [name, short name, phone, deleted]: the numbers an install could hold, one case each (every separator, a repeat, empty pieces, spaces, a leading +, blank, null, a deleted customer, a legacy value over a limit). */
const PLANTED: ReadonlyArray<readonly [string, string, string | null, boolean]> = [
  ['Invented One Number', 'INV01', '00000 00001', false],
  ['Invented Comma', 'INV02', '00000 00001, 00000 00002', false],
  ['Invented Semicolon', 'INV03', '00000 00001;00000 00002', false],
  ['Invented Slash', 'INV04', '00000 00001/00000 00002', false],
  ['Invented Line Feed', 'INV05', '00000 00001\n00000 00002', false],
  ['Invented Crlf', 'INV06', '00000 00001\r\n00000 00002', false],
  ['Invented Repeat', 'INV07', '00000 00002, 00000 00001, 00000 00002', false],
  ['Invented Empty Pieces', 'INV08', ' , ;00000 00001; ,', false],
  ['Invented Spaces', 'INV09', '   00000 00001   ', false],
  ['Invented Plus', 'INV10', '+99 555 0110', false],
  ['Invented Blank', 'INV11', '   ', false],
  ['Invented Null', 'INV12', null, false],
  ['Invented Deleted', 'INV13', '00000 00007; 00000 00008', true],
  ['Invented Eleven', 'INV14', ELEVEN, false],
  ['Invented Long Piece', 'INV15', '9'.repeat(40), false],
  // SQR-05: the white space of String.prototype.trim, not only the ASCII spaces (a tab, a no-break space, a byte-order mark, an ideographic space), and a piece of nothing else.
  ['Invented Tab', 'INV16', '\t00000 00001\t, \t', false],
  ['Invented Nbsp', 'INV17', '\u00A000000 00001\u00A0, \u00A0\u00A0, 00000 00001, 00000 00002', false],
  ['Invented Bom', 'INV18', '\uFEFF00000 00001\uFEFF; \uFEFF', false],
  ['Invented Wide', 'INV19', '\u300000000 00001\u3000/\u2003 /\u200900000 00002', false],
];

let scratch: ScratchDatabase;
let owner: Client;
let runtime: Client;
const ids = new Map<string, string>();
let constraintsBefore: string[] = [];
let phoneBefore = new Map<string, string | null>();

async function rows<T extends Record<string, unknown>>(sql: string, values: ReadonlyArray<unknown> = []): Promise<T[]> {
  return (await owner.query<T>(sql, [...values])).rows;
}
const customerColumns = async () => (await rows<{ column_name: string }>(`SELECT column_name FROM information_schema.columns WHERE table_name = 'customers' ORDER BY column_name`)).map((row) => row.column_name);
const customerConstraints = async () => (await rows<{ conname: string }>(`SELECT conname FROM pg_constraint WHERE conrelid = 'customers'::regclass ORDER BY conname`)).map((row) => row.conname);
const phonesOf = async (shortName: string) =>
  (await rows<{ number: string }>(`SELECT p.number FROM customer_phones p JOIN customers c ON c.id = p.customer_id WHERE c.short_name = $1 ORDER BY p.position`, [shortName])).map((row) => row.number);
const positionsOf = async (shortName: string) =>
  (await rows<{ position: number }>(`SELECT p.position FROM customer_phones p JOIN customers c ON c.id = p.customer_id WHERE c.short_name = $1 ORDER BY p.position`, [shortName])).map((row) => row.position);

beforeAll(async () => {
  scratch = await createMigratedScratchDatabase();
  owner = new Client({ connectionString: scratch.ownerUrl });
  runtime = new Client({ connectionString: scratch.runtimeUrl });
  await owner.connect();
  await runtime.connect();
  // The scratch database applies the SQL files itself, so it has no Prisma bookkeeping table; the last rollback statement forgets the migration, so it gets one here.
  await owner.query(`CREATE TABLE "_prisma_migrations" ("migration_name" TEXT NOT NULL)`);
  await owner.query(`INSERT INTO "_prisma_migrations" ("migration_name") VALUES ($1), ('20261204100000_task_folder_path_free_text')`, [MIGRATION_NAME]);
});

afterAll(async () => {
  await runtime.end();
  await owner.end();
  await scratch.drop();
});

describe('the migration file (AC-8)', () => {
  it('wraps itself in one transaction: BEGIN; as its first statement and COMMIT; as its last (DEF-163)', () => {
    const lines = CODE.split('\n');
    expect(lines[0]).toBe('BEGIN;');
    expect(lines.at(-1)).toBe('COMMIT;');
  });

  it('is expand only: no drop, rename, column type change, NOT NULL or CHECK on a column of customers, and no TRUNCATE or DELETE of data (DL-746 (6))', () => {
    expect(CODE).not.toMatch(/\bDROP\b/i);
    expect(CODE).not.toMatch(/\bRENAME\b/i);
    expect(CODE).not.toMatch(/\bSET\s+NOT\s+NULL\b/i);
    expect(CODE).not.toMatch(/\bALTER\s+COLUMN\b/i);
    expect(CODE).not.toMatch(/\bTRUNCATE\b(?!\s+ON)/i);
    expect(CODE).not.toMatch(/\bDELETE\s+FROM\b/i);
    expect(CODE).not.toMatch(/^\s*UPDATE\s/im);
    expect(CODE).not.toMatch(/ALTER TABLE "customers"[^;]*(?:NOT NULL|CHECK|char_length|varchar)/i);
  });

  it('has a rollback note of four statements, in reverse order: the index, the table, the five columns, and the migration forgotten', () => {
    expect(ROLLBACK).toEqual([
      'DROP INDEX "idx_audit_log_object";',
      'DROP TABLE "customer_phones";',
      'ALTER TABLE "customers" DROP COLUMN "customer_type", DROP COLUMN "state", DROP COLUMN "pincode", DROP COLUMN "country", DROP COLUMN "gstin";',
      `DELETE FROM "_prisma_migrations" WHERE "migration_name" = '${MIGRATION_NAME}';`,
    ]);
  });
});

describe('the rollback note, the plant and the migration over existing customers (run in order, in one database)', () => {
  it('the rollback note gives back the schema as it was: no new column, no table, no index, and the migration forgotten', async () => {
    for (const statement of ROLLBACK) await owner.query(statement);
    expect(await customerColumns()).toEqual(OLD_COLUMNS);
    expect((await rows(`SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_phones'`)).length).toBe(0);
    expect((await rows(`SELECT 1 FROM pg_indexes WHERE indexname = 'idx_audit_log_object'`)).length).toBe(0);
    expect((await rows(`SELECT migration_name FROM "_prisma_migrations"`)).map((row) => row.migration_name)).toEqual(['20261204100000_task_folder_path_free_text']);
  });

  it('plants the customers an install could hold, with their phone as one text', async () => {
    for (const [name, shortName, phone, deleted] of PLANTED) {
      const { rows: created } = await owner.query<{ id: string }>(
        `INSERT INTO customers (name, short_name, phone, email, address, deleted_at) VALUES ($1, $2, $3, 'sales@example.invalid', 'Plot 0, Example Road', ${deleted ? 'now()' : 'NULL'}) RETURNING id::text`,
        [name, shortName, phone],
      );
      ids.set(shortName, created[0]?.id ?? '');
    }
    expect(ids.size).toBe(PLANTED.length);
    constraintsBefore = await customerConstraints();
    phoneBefore = new Map((await rows<{ short_name: string; phone: string | null }>('SELECT short_name, phone FROM customers')).map((row) => [row.short_name, row.phone]));
  });

  it('applies the migration file in one message', async () => {
    await owner.query(migration);
    await owner.query(`INSERT INTO "_prisma_migrations" ("migration_name") VALUES ($1)`, [MIGRATION_NAME]);
  });

  it('adds exactly five nullable, unbounded TEXT columns to customers, no other column, no CHECK, and starts them empty', async () => {
    const columns = await rows<{ column_name: string; data_type: string; is_nullable: string; character_maximum_length: number | null }>(
      `SELECT column_name, data_type, is_nullable, character_maximum_length FROM information_schema.columns WHERE table_name = 'customers' AND column_name = ANY($1) ORDER BY column_name`,
      [NEW_COLUMNS],
    );
    expect(columns.map((column) => column.column_name)).toEqual([...NEW_COLUMNS].sort());
    for (const column of columns) {
      expect(column, column.column_name).toMatchObject({ data_type: 'text', is_nullable: 'YES', character_maximum_length: null });
    }
    expect(await customerColumns()).toEqual([...OLD_COLUMNS, ...NEW_COLUMNS].sort());
    expect(await customerConstraints()).toEqual(constraintsBefore);
    const filled = await rows(`SELECT 1 FROM customers WHERE customer_type IS NOT NULL OR state IS NOT NULL OR pincode IS NOT NULL OR country IS NOT NULL OR gstin IS NOT NULL`);
    expect(filled).toHaveLength(0);
  });

  it('creates customer_phones with its foreign key, UNIQUE (customer_id, position), position >= 1 and a non-blank number', async () => {
    const names = (await rows<{ conname: string; contype: string }>(`SELECT conname, contype FROM pg_constraint WHERE conrelid = 'customer_phones'::regclass ORDER BY conname`)).map((row) => `${row.contype}:${row.conname}`);
    expect(names).toEqual([
      'c:ck_customer_phones_number_not_blank',
      'c:ck_customer_phones_position_positive',
      'f:fk_customer_phones_customer_id',
      'p:customer_phones_pkey',
      'u:uq_customer_phones_customer_id_position',
    ]);
    const id = ids.get('INV01') ?? '';
    await expect(owner.query(`INSERT INTO customer_phones (customer_id, position, number) VALUES ($1, 0, '00000 00099')`, [id])).rejects.toMatchObject({ code: '23514' });
    await expect(owner.query(`INSERT INTO customer_phones (customer_id, position, number) VALUES ($1, 5, '   ')`, [id])).rejects.toMatchObject({ code: '23514' });
    await expect(owner.query(`INSERT INTO customer_phones (customer_id, position, number) VALUES ($1, 1, '00000 00099')`, [id])).rejects.toMatchObject({ code: '23505' });
    await expect(owner.query(`INSERT INTO customer_phones (customer_id, position, number) VALUES ('00000000-0000-4000-8000-000000000000', 1, '00000 00099')`)).rejects.toMatchObject({ code: '23503' });
  });

  it('grants the runtime role SELECT, INSERT, UPDATE and DELETE on customer_phones and no TRUNCATE; it still has no DELETE on customers', async () => {
    const can = async (table: string, privilege: string) => (await rows<{ ok: boolean }>(`SELECT has_table_privilege('accucut_app', $1, $2) AS ok`, [table, privilege]))[0]?.ok;
    for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) expect(await can('customer_phones', privilege), privilege).toBe(true);
    expect(await can('customer_phones', 'TRUNCATE')).toBe(false);
    expect(await can('customers', 'DELETE')).toBe(false);
    expect(await can('customers', 'TRUNCATE')).toBe(false);
  });

  it('copies every phone, deleted customers included, as one entry per piece in order with exact repeats kept once, and the SQL split equals splitPhoneList (the mandatory test)', async () => {
    for (const [, shortName, phone] of PLANTED) {
      expect(await phonesOf(shortName), shortName).toEqual(splitPhoneList(phone ?? ''));
    }
    expect(await phonesOf('INV02')).toEqual(['00000 00001', '00000 00002']);
    expect(await phonesOf('INV07')).toEqual(['00000 00002', '00000 00001']);
    expect(await phonesOf('INV13')).toEqual(['00000 00007', '00000 00008']);
    expect(await phonesOf('INV10')).toEqual(['+99 555 0110']);
    expect(await phonesOf('INV11')).toEqual([]);
    expect(await phonesOf('INV12')).toEqual([]);
  });

  it('numbers the positions 1, 2, 3 ... after empty pieces and repeats are dropped', async () => {
    expect(await positionsOf('INV07')).toEqual([1, 2]);
    expect(await positionsOf('INV08')).toEqual([1]);
    expect(await positionsOf('INV14')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('copies a legacy value over a limit as it is and never cuts it (11 pieces, a 40-character piece)', async () => {
    expect(await phonesOf('INV14')).toHaveLength(11);
    expect(await phonesOf('INV15')).toEqual(['9'.repeat(40)]);
  });

  it('leaves customers.phone, the name, the e-mail and the address exactly as they were, and writes no audit entry', async () => {
    const after = new Map((await rows<{ short_name: string; phone: string | null }>('SELECT short_name, phone FROM customers')).map((row) => [row.short_name, row.phone]));
    expect(after).toEqual(phoneBefore);
    const unchanged = await rows(`SELECT 1 FROM customers WHERE email <> 'sales@example.invalid' OR address <> 'Plot 0, Example Road'`);
    expect(unchanged).toHaveLength(0);
    const audit = await rows<{ count: string }>('SELECT count(*)::text AS count FROM audit_log');
    expect(audit[0]?.count).toBe('0');
  });

  it('creates idx_audit_log_object on (object_type, object_id, created_at DESC, id DESC), read from the catalogue', async () => {
    const columns = await rows<{ column_name: string; descending: boolean; position: number }>(
      `SELECT a.attname AS column_name, (i.indoption[k.n - 1]::int & 1) = 1 AS descending, k.n::int AS position
       FROM pg_index i
       JOIN pg_class c ON c.oid = i.indexrelid
       JOIN pg_class t ON t.oid = i.indrelid
       CROSS JOIN LATERAL generate_series(1, i.indnatts) AS k(n)
       JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[k.n - 1]
       WHERE c.relname = 'idx_audit_log_object' AND t.relname = 'audit_log'
       ORDER BY k.n`,
    );
    expect(columns.map((column) => [column.column_name, column.descending])).toEqual([
      ['object_type', false],
      ['object_id', false],
      ['created_at', true],
      ['id', true],
    ]);
  });
});

describe('the previous image keeps working on the new schema (AC-8)', () => {
  it("runs the previous image's queries: its list, insert, update of the phone, and the audit read", async () => {
    // What the image before CR-04 sends: the columns it knows, nothing of the new ones.
    const { rows: inserted } = await runtime.query<{ id: string }>(
      `INSERT INTO customers (name, short_name, phone, email, address) VALUES ('Invented Old Image', 'OLDIMG', '00000 00041, 00000 00042', NULL, NULL) RETURNING id::text`,
    );
    const id = inserted[0]?.id ?? '';
    await runtime.query(`UPDATE customers SET phone = '00000 00043', updated_at = now() WHERE id = $1::uuid`, [id]);
    const listed = await runtime.query(`SELECT id::text, name, short_name, phone, email, address FROM customers WHERE deleted_at IS NULL ORDER BY lower(name)`);
    expect(listed.rows.some((row: { short_name: string; phone: string }) => row.short_name === 'OLDIMG' && row.phone === '00000 00043')).toBe(true);
    expect(await phonesOf('OLDIMG')).toEqual([]);
  });
});

describe('the phone resync script (idempotent)', () => {
  const resyncOnce = async (rollbackTime: string) => {
    await owner.query(`SET cr04.rollback_time = '${rollbackTime}'`);
    await owner.query(resync);
  };

  it('refuses to run without the time of the rollback and changes nothing', async () => {
    await owner.query('RESET cr04.rollback_time');
    const before = await phonesOf('INV02');
    await expect(owner.query(resync)).rejects.toThrow();
    await owner.query('ROLLBACK').catch(() => undefined);
    expect(await phonesOf('INV02')).toEqual(before);
  });

  it('replaces the list of a customer changed after the rollback time, from customers.phone, and leaves the others', async () => {
    await owner.query(`UPDATE customers SET updated_at = '2026-12-01T00:00:00Z'`);
    await owner.query(`UPDATE customers SET updated_at = '2026-12-15T00:00:00Z' WHERE short_name = 'OLDIMG'`);
    await owner.query(`UPDATE customers SET phone = '00000 00051; 00000 00052', updated_at = '2026-12-21T00:00:00Z' WHERE short_name = 'INV02'`);
    await owner.query(`UPDATE customers SET phone = '00000 00061', updated_at = '2026-12-10T00:00:00Z' WHERE short_name = 'INV03'`);
    const untouched = await phonesOf('INV03');
    await resyncOnce('2026-12-20T00:00:00Z');
    expect(await phonesOf('INV02')).toEqual(['00000 00051', '00000 00052']);
    expect(await phonesOf('INV03')).toEqual(untouched);
    expect(await phonesOf('OLDIMG')).toEqual([]);
  });

  it('gives the same rows when it runs a second time in a row', async () => {
    const snapshot = async () => rows(`SELECT c.short_name, p.position, p.number FROM customer_phones p JOIN customers c ON c.id = p.customer_id ORDER BY c.short_name, p.position`);
    const first = await snapshot();
    await resyncOnce('2026-12-20T00:00:00Z');
    expect(await snapshot()).toEqual(first);
  });

  it('brings in the customer changed through the previous image when its time is later', async () => {
    await resyncOnce('2026-12-01T12:00:00Z');
    expect(await phonesOf('OLDIMG')).toEqual(['00000 00043']);
  });
});

describe('the rollback note proven on the migrated database, and the migration again over what is left', () => {
  it('takes the schema back, with the _prisma_migrations step last, and the customers and their phone text survive', async () => {
    for (const statement of ROLLBACK) await owner.query(statement);
    expect(await customerColumns()).toEqual(OLD_COLUMNS);
    expect((await rows(`SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_phones'`)).length).toBe(0);
    expect((await rows(`SELECT 1 FROM pg_indexes WHERE indexname = 'idx_audit_log_object'`)).length).toBe(0);
    expect((await rows(`SELECT migration_name FROM "_prisma_migrations"`)).map((row) => row.migration_name)).toEqual(['20261204100000_task_folder_path_free_text']);
    const kept = await rows<{ phone: string }>(`SELECT phone FROM customers WHERE short_name = 'INV02'`);
    expect(kept[0]?.phone).toBe('00000 00051; 00000 00052');
  });

  it('can be applied again over those customers, and the copy follows the phone text as it is now', async () => {
    await owner.query(migration);
    expect(await phonesOf('INV02')).toEqual(['00000 00051', '00000 00052']);
    expect(await phonesOf('OLDIMG')).toEqual(['00000 00043']);
  });
});
