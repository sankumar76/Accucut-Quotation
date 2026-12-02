import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createEmptyScratchDatabase, type ScratchDatabase } from '../../support/scratch-database';

/**
 * DEF-163 (AQP-527), architecture note `migration-transactions-note.md` section 6 (T2): what the REAL `prisma migrate deploy`
 * does with a migration file that fails partway, and why every new migration file wraps itself in `BEGIN;` and `COMMIT;`.
 *
 * Our other migration tests run a file with `client.query(file)`, which sends the whole text as one message, and PostgreSQL
 * runs that as one implicit transaction. Prisma 7.4.0 and later does not: it sends each statement of the file on its own, so
 * each commits by itself. These tests run the CLI that ships in `node_modules` against an empty scratch database, with a
 * throwaway project (schema, config and one invented migration), so they pin what the installed version does and fail when an
 * upgrade changes it. Every name below is invented; nothing of the real schema is used.
 */

const PRISMA_CLI = fileURLToPath(new URL('../../../node_modules/prisma/build/index.js', import.meta.url));
const MIGRATION = '20261201000000_probe';
/** The first statement works; the second names a table that does not exist, so the file stops there. */
const FIRST = 'CREATE TABLE "probe_first" ("id" integer NOT NULL);';
const FAILING = 'ALTER TABLE "probe_missing" ADD COLUMN "extra" integer;';
const UNWRAPPED = `${FIRST}\n${FAILING}\n`;
const WRAPPED = `BEGIN;\n${FIRST}\n${FAILING}\nCOMMIT;\n`;
const WRAPPED_FIXED = `BEGIN;\n${FIRST}\nCREATE TABLE "probe_second" ("id" integer NOT NULL);\nCOMMIT;\n`;

/** Starting the schema engine and talking to the database takes longer than a test's default 5 s, most of all on a cold machine. */
const CLI_TIMEOUT_MILLISECONDS = 90_000;
const TEST_TIMEOUT_MILLISECONDS = 180_000;

interface CliResult {
  readonly status: number | null;
  /** Standard output and standard error together: Prisma writes its error report to either. */
  readonly output: string;
}

interface MigrationRow {
  readonly finished: boolean;
  readonly rolled_back: boolean;
}

let database: ScratchDatabase | undefined;
let project: string | undefined;

/** The scratch database of this test; a test that runs without one is a set-up failure, and says so. */
function scratch(): ScratchDatabase {
  if (database === undefined) throw new Error('The scratch database was not made.');
  return database;
}

function projectDirectory(): string {
  if (project === undefined) throw new Error('The probe project was not made.');
  return project;
}

function writeMigration(sql: string): void {
  writeFileSync(join(projectDirectory(), 'migrations', MIGRATION, 'migration.sql'), sql);
}

/** A project of its own: a schema with a datasource only, a config that reads the owner URL from the environment, and one migration. */
function createProject(sql: string): string {
  const directory = mkdtempSync(join(tmpdir(), 'aqp-migrate-probe-'));
  mkdirSync(join(directory, 'migrations', MIGRATION), { recursive: true });
  writeFileSync(join(directory, 'schema.prisma'), 'datasource db {\n  provider = "postgresql"\n}\n');
  writeFileSync(join(directory, 'migrations', 'migration_lock.toml'), 'provider = "postgresql"\n');
  writeFileSync(
    join(directory, 'prisma.config.mjs'),
    `export default {\n  schema: ${JSON.stringify(join(directory, 'schema.prisma'))},\n  migrations: { path: ${JSON.stringify(join(directory, 'migrations'))} },\n  datasource: { url: process.env.MIGRATE_DATABASE_URL },\n};\n`,
  );
  project = directory;
  writeMigration(sql);
  return directory;
}

function prisma(...args: string[]): CliResult {
  const result = spawnSync(process.execPath, [PRISMA_CLI, ...args, '--config', join(projectDirectory(), 'prisma.config.mjs')], {
    cwd: projectDirectory(),
    encoding: 'utf8',
    timeout: CLI_TIMEOUT_MILLISECONDS,
    env: {
      ...process.env,
      MIGRATE_DATABASE_URL: scratch().ownerUrl,
      CHECKPOINT_DISABLE: '1',
      PRISMA_HIDE_UPDATE_MESSAGE: '1',
      NO_COLOR: '1',
    },
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

async function query<T extends Record<string, unknown>>(sql: string): Promise<T[]> {
  const client = new Client({ connectionString: scratch().ownerUrl });
  await client.connect();
  try {
    return (await client.query<T>(sql)).rows;
  } finally {
    await client.end();
  }
}

async function tableExists(name: string): Promise<boolean> {
  const rows = await query<{ present: boolean }>(`SELECT to_regclass('public.${name}') IS NOT NULL AS present`);
  return rows[0]?.present === true;
}

async function migrationRows(): Promise<MigrationRow[]> {
  return query<MigrationRow & Record<string, unknown>>(
    `SELECT finished_at IS NOT NULL AS finished, rolled_back_at IS NOT NULL AS rolled_back FROM _prisma_migrations WHERE migration_name = '${MIGRATION}' ORDER BY started_at`,
  );
}

beforeEach(async () => {
  project = undefined;
  database = await createEmptyScratchDatabase();
});

afterEach(async () => {
  // The database is dropped even when the folder cannot be removed (the engine may still be exiting on Windows), and the folder is removed even when the drop fails.
  const folder = project;
  const owned = database;
  project = undefined;
  database = undefined;
  try {
    if (owned !== undefined) await owned.drop();
  } finally {
    if (folder !== undefined) rmSync(folder, { recursive: true, force: true });
  }
});

describe('the real `prisma migrate deploy` over a file that fails partway (DEF-163)', { timeout: TEST_TIMEOUT_MILLISECONDS }, () => {
  it('(i) a file with no wrap: the statement before the failure stays committed, and the next deploy stops at P3009 (this is what Prisma 7.4 and later does)', async () => {
    createProject(UNWRAPPED);

    const first = prisma('migrate', 'deploy');

    expect(first.status).not.toBe(0);
    expect(await tableExists('probe_first')).toBe(true);
    expect(await migrationRows()).toEqual([{ finished: false, rolled_back: false }]);

    const second = prisma('migrate', 'deploy');

    expect(second.status).not.toBe(0);
    expect(second.output).toContain('P3009');
  });

  it('(ii) the same file wrapped in BEGIN; and COMMIT;: nothing of it is committed, and after `migrate resolve --rolled-back` a fixed file deploys cleanly', async () => {
    createProject(WRAPPED);

    const failed = prisma('migrate', 'deploy');

    expect(failed.status).not.toBe(0);
    // What Prisma shows: the error of the aborted transaction, not the cause (the failing statement's own error is lost, because Prisma writes its log row on the same aborted connection). The README says so.
    expect(failed.output).toContain('current transaction is aborted, commands ignored until end of transaction block');
    expect(failed.output).not.toContain('probe_missing');
    expect(await tableExists('probe_first')).toBe(false);
    expect(await migrationRows()).toEqual([{ finished: false, rolled_back: false }]);

    const resolved = prisma('migrate', 'resolve', '--rolled-back', MIGRATION);

    expect(resolved.status).toBe(0);
    expect(await migrationRows()).toEqual([{ finished: false, rolled_back: true }]);

    writeMigration(WRAPPED_FIXED);
    const fixed = prisma('migrate', 'deploy');

    expect(fixed.status).toBe(0);
    expect(await tableExists('probe_first')).toBe(true);
    expect(await tableExists('probe_second')).toBe(true);
    expect(await migrationRows()).toEqual([
      { finished: false, rolled_back: true },
      { finished: true, rolled_back: false },
    ]);
  });
});
