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
 *
 * Case (iv) is AQP-667 (ADR-025, DEF-239): a wrapped file that waits for a lock another session holds fails within seconds, because its second
 * statement is `SET LOCAL lock_timeout`, and keeps nothing.
 */

const PRISMA_CLI = fileURLToPath(new URL('../../../node_modules/prisma/build/index.js', import.meta.url));
const MIGRATION = '20261201000000_probe';
/** The first statement works; the second names a table that does not exist, so the file stops there. */
const FIRST = 'CREATE TABLE "probe_first" ("id" integer NOT NULL);';
const FAILING = 'ALTER TABLE "probe_missing" ADD COLUMN "extra" integer;';
const UNWRAPPED = `${FIRST}\n${FAILING}\n`;
const WRAPPED = `BEGIN;\n${FIRST}\n${FAILING}\nCOMMIT;\n`;
/** A table that already exists, and a session that holds a lock on it (case iv). */
const LOCKED_TABLE = 'probe_locked';
const LOCK_WAIT = '1s';
/** The first migration makes the table (Prisma refuses a database that has tables and no history, P3005); the second, newer one waits for a lock on it. */
const SECOND_MIGRATION = '20261201000100_probe_locked_alter';
const CREATE_LOCKED = `BEGIN;\nSET LOCAL lock_timeout = '${LOCK_WAIT}';\nCREATE TABLE "${LOCKED_TABLE}" ("id" integer NOT NULL);\nCOMMIT;\n`;
const LOCKED_ALTER = `BEGIN;\nSET LOCAL lock_timeout = '${LOCK_WAIT}';\nALTER TABLE "${LOCKED_TABLE}" ADD COLUMN "extra" integer;\nCOMMIT;\n`;
/**
 * The blocked deploy must end within this much more than a CLI call that is not blocked (AC-667-3 says "under 15 s"). Starting the Prisma CLI alone takes
 * 10 to 20 s on a busy machine, so the limit is measured over a baseline call made in the same test and not against the clock alone. Without the bound
 * in the file the deploy would wait for ever, and the CLI's own 90 s limit would end it.
 */
const BLOCKED_DEPLOY_EXTRA_MILLISECONDS = 10_000;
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

async function columnExists(table: string, column: string): Promise<boolean> {
  const rows = await query<{ present: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${table}' AND column_name = '${column}') AS present`,
  );
  return rows[0]?.present === true;
}

async function tableExists(name: string): Promise<boolean> {
  const rows = await query<{ present: boolean }>(`SELECT to_regclass('public.${name}') IS NOT NULL AS present`);
  return rows[0]?.present === true;
}

async function migrationRows(name: string = MIGRATION): Promise<MigrationRow[]> {
  return query<MigrationRow & Record<string, unknown>>(
    `SELECT finished_at IS NOT NULL AS finished, rolled_back_at IS NOT NULL AS rolled_back FROM _prisma_migrations WHERE migration_name = '${name}' ORDER BY started_at`,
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

  it('(iv) a wrapped file with SET LOCAL lock_timeout that waits on a lock another session holds: it fails in seconds, keeps nothing, shows the masked error, and deploys once the lock is gone (AQP-667 AC-667-3)', async () => {
    createProject(CREATE_LOCKED);
    expect(prisma('migrate', 'deploy').status).toBe(0);
    expect(await tableExists(LOCKED_TABLE)).toBe(true);
    mkdirSync(join(projectDirectory(), 'migrations', SECOND_MIGRATION), { recursive: true });
    writeFileSync(join(projectDirectory(), 'migrations', SECOND_MIGRATION, 'migration.sql'), LOCKED_ALTER);

    // The holder: a transaction that has read the table and then sits idle, as the provider's query screen left one (DEF-239).
    const holder = new Client({ connectionString: scratch().ownerUrl, application_name: 'invented-holder' });
    await holder.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT * FROM "${LOCKED_TABLE}"`);

      const baselineStarted = Date.now();
      prisma('migrate', 'status');
      const baseline = Date.now() - baselineStarted;

      const started = Date.now();
      const blocked = prisma('migrate', 'deploy');
      const elapsed = Date.now() - started;

      expect(blocked.status).not.toBe(0);
      expect(elapsed, `the blocked deploy took ${elapsed} ms, a call that is not blocked ${baseline} ms`).toBeLessThan(baseline + BLOCKED_DEPLOY_EXTRA_MILLISECONDS);
      // What Prisma shows is the masked error of the aborted transaction, not the lock timeout (DEF-163 and ADR-025 context point 4): this is why the pre-flight and its report exist.
      expect(blocked.output).toContain('current transaction is aborted, commands ignored until end of transaction block');
      expect(await columnExists(LOCKED_TABLE, 'extra')).toBe(false);
      expect(await migrationRows(SECOND_MIGRATION)).toEqual([{ finished: false, rolled_back: false }]);
    } finally {
      await holder.query('ROLLBACK');
      await holder.end();
    }

    const resolved = prisma('migrate', 'resolve', '--rolled-back', SECOND_MIGRATION);
    expect(resolved.status).toBe(0);

    const deployed = prisma('migrate', 'deploy');

    expect(deployed.status).toBe(0);
    expect(await columnExists(LOCKED_TABLE, 'extra')).toBe(true);
    expect(await migrationRows(SECOND_MIGRATION)).toEqual([
      { finished: false, rolled_back: true },
      { finished: true, rolled_back: false },
    ]);
  });
});
