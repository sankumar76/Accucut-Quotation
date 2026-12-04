import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createMigratedScratchDatabase, type ScratchDatabase } from '../../support/scratch-database';

/**
 * DEF-173 (AQP-539): the migration `20261204100000_task_folder_path_free_text` against real PostgreSQL. The UNC-only CHECK is gone, a CHECK that names its characters (no locale class) takes its place,
 * the 500-character limit stays, and the file is applied **over rows that were written under the old CHECK**, the way an update of an installed database does (the rows an install could hold include a C1
 * character and U+2028, which the old rule allowed). The optional rollback statements in the header are run from the file (not copied). Every name and path is invented.
 *
 * The tests run in order and share one database: the first two read the state after all migrations; the third puts the old CHECK back and the fourth applies the file again over what the old CHECK let in.
 */

const MIGRATION = readFileSync(fileURLToPath(new URL('../../../prisma/migrations/20261204100000_task_folder_path_free_text/migration.sql', import.meta.url)), 'utf8');
/** The statements of the header's rollback note, read from the file: the lines that begin with three spaces after the comment mark. */
const ROLLBACK = MIGRATION.split(/\r?\n/)
  .filter((line) => /^--   ALTER .*;$/.test(line))
  .map((line) => line.slice('--   '.length));
const CODE_LINES = MIGRATION.split(/\r?\n/).filter((line) => !line.startsWith('--') && line.trim() !== '');
const UNC_ONLY = String.raw`folder_path !~ '^\\\\[^\\]+\\[^\\]+'`;

let scratch: ScratchDatabase;
let owner: Client;
let userId = '';
let counter = 0;

const insertTask = (folderPath: string) => {
  counter += 1;
  return owner.query(
    `INSERT INTO tasks (code, engineer_id, assigned_by, folder_path, deadline_at, title, subject) VALUES ($1, $2::uuid, $2::uuid, $3, '2026-12-10T10:00:00Z', 'Invented task', 'Invented subject')`,
    [`Q-2026-${String(9300 + counter)}`, userId, folderPath],
  );
};
const constraintNames = async (): Promise<string[]> => {
  const { rows } = await owner.query<{ conname: string }>(`SELECT conname FROM pg_constraint WHERE conrelid = 'tasks'::regclass AND contype = 'c' ORDER BY conname`);
  return rows.map((row) => row.conname);
};
const storedPaths = async (): Promise<string[]> => {
  const { rows } = await owner.query<{ folder_path: string }>('SELECT folder_path FROM tasks ORDER BY code');
  return rows.map((row) => row.folder_path);
};

beforeAll(async () => {
  scratch = await createMigratedScratchDatabase();
  owner = new Client({ connectionString: scratch.ownerUrl });
  await owner.connect();
  const { rows } = await owner.query<{ id: string }>("INSERT INTO users (name, email, password_hash, role, is_active) VALUES ('Invented Lead', 'lead.folder-path@example.com', 'invented-hash', 'LEAD', true) RETURNING id::text");
  userId = rows[0]?.id ?? '';
});

afterAll(async () => {
  await owner.end();
  await scratch.drop();
});

describe('the migration file', () => {
  it('wraps itself in one transaction: BEGIN; as its first statement and COMMIT; as its last (DEF-163)', () => {
    expect(CODE_LINES[0]).toBe('BEGIN;');
    expect(CODE_LINES.at(-1)).toBe('COMMIT;');
  });

  it('names its characters and uses no locale class in a statement, and says that the rollback is a restore of the backup', () => {
    expect(CODE_LINES.join('\n')).not.toMatch(/\[:[a-z]+:\]/);
    expect(MIGRATION).toMatch(/restore of the pre-update backup/);
    expect(ROLLBACK).toHaveLength(2);
  });
});

describe('the constraints it leaves', () => {
  it('drops the UNC-only CHECK, adds the text CHECK and keeps the length CHECK', async () => {
    const names = await constraintNames();
    expect(names).not.toContain('ck_tasks_folder_path_is_unc');
    expect(names).toEqual(expect.arrayContaining(['ck_tasks_folder_path_text', 'ck_tasks_folder_path_length']));
  });

  it('keeps a UNC path, a drive path and a web address as text, refuses a blank one and one with a C0 control character or DEL, and is looser than the code (a C1 character is the code\'s to refuse)', async () => {
    for (const path of ['\\\\server\\share\\RFQ-1', 'C:\\Projects\\RFQ-1', 'Z:\\Shared', 'https://example.test/rfq', 'C:\\a\u0085b']) await insertTask(path);
    for (const path of ['', '   ', ' \t ', 'C:\\a\nb', 'C:\\a\rb', 'C:\\a\tb', 'C:\\a\u0001b', 'C:\\a\u001Fb', 'C:\\a\u007Fb']) {
      await expect(insertTask(path), JSON.stringify(path)).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_text' });
    }
    await expect(insertTask(`C:\\${'a'.repeat(500)}`)).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_length' });
  });
});

describe('the optional rollback statements of the header', () => {
  it('cannot put the old CHECK back while a task has a path that is not a UNC path, and can once none has', async () => {
    await owner.query('BEGIN');
    try {
      await expect(owner.query(ROLLBACK.join(' '))).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_is_unc' });
    } finally {
      await owner.query('ROLLBACK');
    }
    expect((await storedPaths()).length).toBeGreaterThan(0);
    await owner.query(`DELETE FROM tasks WHERE ${UNC_ONLY}`);
    for (const statement of ROLLBACK) await owner.query(statement);
    expect(await constraintNames()).toContain('ck_tasks_folder_path_is_unc');
    expect(await constraintNames()).not.toContain('ck_tasks_folder_path_text');
    await expect(insertTask('C:\\Projects\\RFQ-2')).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_is_unc' });
  });
});

describe('the file applied over rows written under the old CHECK (the update of an installed database)', () => {
  const OLD_ROWS: ReadonlyArray<string> = [
    '\\\\server\\share',
    '\\\\server\\share\\folder\\',
    '\\\\file-server.example.test\\rfq\\2026\\RFQ 123 (new)\\',
    '\\\\server\\share\\Zeichnung für Gehäuse',
    '\\\\192.0.2.10\\drawings$\\RFQ-9',
    '\\\\server\\share\\with a C1 character \u0085 in it',
    '\\\\server\\share\\with a line separator \u2028 in it',
    `\\\\server\\share\\${'a'.repeat(500 - '\\\\server\\share\\'.length)}`,
  ];

  it('succeeds in one message, leaves every row as it was, and then keeps the new CHECK', async () => {
    await owner.query('DELETE FROM tasks');
    for (const path of OLD_ROWS) await insertTask(path);
    const before = await storedPaths();
    expect(before).toHaveLength(OLD_ROWS.length);

    await owner.query(MIGRATION);

    expect(await storedPaths()).toEqual(before);
    const names = await constraintNames();
    expect(names).toContain('ck_tasks_folder_path_text');
    expect(names).not.toContain('ck_tasks_folder_path_is_unc');
    await insertTask('D:\\Projects\\RFQ-3');
    await expect(insertTask('D:\\a\nb')).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_text' });
  });
});
