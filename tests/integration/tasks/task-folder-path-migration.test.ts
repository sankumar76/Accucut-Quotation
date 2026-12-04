import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createMigratedScratchDatabase, type ScratchDatabase } from '../../support/scratch-database';

/**
 * DEF-173 (AQP-539): the migration `20261204100000_task_folder_path_free_text` against real PostgreSQL. The UNC-only CHECK is gone, a not-blank and no-control-character CHECK takes its place, the
 * 500-character limit stays, and the rollback note in the file's own header is run from the file (not copied) to show it works once the rows allow it. Every name and path is invented.
 */

const MIGRATION = readFileSync(fileURLToPath(new URL('../../../prisma/migrations/20261204100000_task_folder_path_free_text/migration.sql', import.meta.url)), 'utf8');
/** The statements of the header's rollback note, read from the file: the lines that begin with three spaces after the comment mark. */
const ROLLBACK = MIGRATION.split(/\r?\n/)
  .filter((line) => /^--   ALTER .*;$/.test(line))
  .map((line) => line.slice('--   '.length));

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
    const statements = MIGRATION.split(/\r?\n/).filter((line) => !line.startsWith('--') && line.trim() !== '');
    expect(statements[0]).toBe('BEGIN;');
    expect(statements.at(-1)).toBe('COMMIT;');
  });

  it('has a rollback note of two statements in its header', () => {
    expect(ROLLBACK).toHaveLength(2);
  });
});

describe('the constraints it leaves', () => {
  it('drops the UNC-only CHECK, adds the text CHECK and keeps the length CHECK', async () => {
    const names = await constraintNames();
    expect(names).not.toContain('ck_tasks_folder_path_is_unc');
    expect(names).toEqual(expect.arrayContaining(['ck_tasks_folder_path_text', 'ck_tasks_folder_path_length']));
  });

  it('keeps a UNC path, a drive path and a web address as text, and refuses a blank one and one with a control character', async () => {
    for (const path of ['\\\\server\\share\\RFQ-1', 'C:\\Projects\\RFQ-1', 'Z:\\Shared', 'https://example.test/rfq']) await insertTask(path);
    for (const path of ['', ' \t ', 'C:\\a\nb', 'C:\\a\rb', 'C:\\a\tb']) await expect(insertTask(path), JSON.stringify(path)).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_text' });
    await expect(insertTask(`C:\\${'a'.repeat(500)}`)).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_length' });
  });
});

describe('the rollback note', () => {
  it('cannot be applied while a task has a drive path or a web address, and works once every path is a UNC path', async () => {
    await owner.query('BEGIN');
    try {
      await expect(owner.query(ROLLBACK.join(' '))).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_is_unc' });
    } finally {
      await owner.query('ROLLBACK');
    }
    await owner.query("UPDATE tasks SET folder_path = '\\\\server\\share\\corrected' WHERE folder_path !~ '^\\\\\\\\[^\\\\]+\\\\[^\\\\]+'");
    for (const statement of ROLLBACK) await owner.query(statement);
    expect(await constraintNames()).toContain('ck_tasks_folder_path_is_unc');
    expect(await constraintNames()).not.toContain('ck_tasks_folder_path_text');
    await expect(insertTask('C:\\Projects\\RFQ-2')).rejects.toMatchObject({ constraint: 'ck_tasks_folder_path_is_unc' });
  });
});
