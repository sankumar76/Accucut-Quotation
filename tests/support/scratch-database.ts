import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from 'pg';

/**
 * A throwaway database for tests of immutable tables (test strategy section 4).
 *
 * `config_versions` and its kin cannot be emptied, even by the owner (that is the point of them), so a
 * test that needs an empty table or its own history cannot share the development database. This creates
 * a new database next to it, applies every migration to it as the owner, and drops it afterwards.
 *
 * It is only ever created on the server the test settings name, which the global set-up has already
 * checked is local, CI or staging (`db-guard.ts`). Needs the owner role to hold CREATEDB, which the role
 * script gives it.
 */

const OWNER_ROLE = 'accucut_owner';
const RUNTIME_ROLE = 'accucut_app';
const MIGRATIONS_DIRECTORY = fileURLToPath(new URL('../../prisma/migrations/', import.meta.url));
const NAME_RANDOM_BYTES = 6;

/**
 * DDL (`CREATE DATABASE`, `DROP DATABASE`, `GRANT`) cannot take bind parameters, so these statements are built
 * by interpolation. That is safe here because every interpolated value is internal: a name generated below
 * from random bytes and checked against this pattern before it is used, and two constant role names.
 */
const SCRATCH_NAME = /^aqp_scratch_[0-9a-f]+$/;

function assertScratchName(name: string): void {
  if (!SCRATCH_NAME.test(name)) throw new Error('Unexpected scratch database name.');
}

export interface ScratchDatabase {
  /** Connection URL of the owner role (what `ensure-seed-version` uses). */
  readonly ownerUrl: string;
  /** Connection URL of the runtime role (what `app` and `worker` use). */
  readonly runtimeUrl: string;
  /** Drops the database. Call it in `afterAll`. */
  drop(): Promise<void>;
}

function requiredUrl(name: 'MIGRATE_DATABASE_URL' | 'DATABASE_URL'): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`${name} is not set. Start the test database first: docker compose -f compose.dev.yml up -d db`);
  }
  return value;
}

function withDatabase(connectionUrl: string, database: string): string {
  const url = new URL(connectionUrl);
  url.pathname = `/${database}`;
  return url.toString();
}

/** Migration folders in order, as Prisma applies them. The folder name starts with a timestamp. */
function migrationFolders(): string[] {
  return readdirSync(MIGRATIONS_DIRECTORY)
    .filter((name) => statSync(join(MIGRATIONS_DIRECTORY, name)).isDirectory())
    .sort();
}

/** The text of one migration folder's file. */
export function readMigrationScript(folder: string): string {
  return readFileSync(join(MIGRATIONS_DIRECTORY, folder, 'migration.sql'), 'utf8');
}

async function withClient<T>(url: string, action: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    return await action(client);
  } finally {
    await client.end();
  }
}

/**
 * An EMPTY database: nothing applied, not even the role grants. For a test that runs a migration tool of its own
 * against it (DEF-163: the real `prisma migrate deploy`). Drop it in `afterAll`.
 */
export async function createEmptyScratchDatabase(): Promise<ScratchDatabase> {
  const ownerBase = requiredUrl('MIGRATE_DATABASE_URL');
  const runtimeBase = requiredUrl('DATABASE_URL');
  const name = `aqp_scratch_${randomBytes(NAME_RANDOM_BYTES).toString('hex')}`;
  assertScratchName(name);

  await withClient(ownerBase, (client) => client.query(`CREATE DATABASE "${name}"`));
  return {
    ownerUrl: withDatabase(ownerBase, name),
    runtimeUrl: withDatabase(runtimeBase, name),
    drop: () => dropScratchDatabase(ownerBase, name),
  };
}

export interface MigratedScratchOptions {
  /**
   * Stop before this migration folder: it and every later one are not applied. For a test that needs a database as an earlier release left it (rows in place), then applies the migration under test itself with
   * `applyMigration` (CR-03 C3-1: checkpoints saved before master data was part of them).
   */
  readonly stopBefore?: string;
}

/** Applies one migration folder to a scratch database, as the owner, the way the other migrations were applied. */
export async function applyMigration(database: ScratchDatabase, folder: string): Promise<void> {
  await withClient(database.ownerUrl, (client) => client.query(readMigrationScript(folder)));
}

export async function createMigratedScratchDatabase(options: MigratedScratchOptions = {}): Promise<ScratchDatabase> {
  const scratch = await createEmptyScratchDatabase();
  const folders = migrationFolders();
  if (options.stopBefore !== undefined && !folders.includes(options.stopBefore)) {
    await scratch.drop();
    throw new Error('The migration to stop before is not a folder of prisma/migrations.');
  }
  const stop = options.stopBefore === undefined ? folders.length : folders.indexOf(options.stopBefore);
  try {
    await withClient(scratch.ownerUrl, async (client) => {
      // What the role script sets up in the main database: the runtime role may use the schema and
      // reads and writes what the owner creates; a migration then takes rights away per table.
      await client.query(`GRANT USAGE ON SCHEMA public TO ${RUNTIME_ROLE}`);
      await client.query(
        `ALTER DEFAULT PRIVILEGES FOR ROLE ${OWNER_ROLE} IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${RUNTIME_ROLE}`,
      );
      for (const folder of folders.slice(0, stop)) await client.query(readMigrationScript(folder));
    });
  } catch (error) {
    await scratch.drop();
    throw error;
  }
  return scratch;
}

/** PostgreSQL's code for "permission denied" (insufficient_privilege). */
const PERMISSION_DENIED = '42501';
const DROP_ATTEMPTS = 20;
const DROP_RETRY_DELAY_MILLISECONDS = 500;

function isPermissionDenied(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === PERMISSION_DENIED;
}

/**
 * Drops a scratch database. `WITH (FORCE)` ends the owner's own sessions, but the owner may not end a superuser's
 * background process, and on a busy machine an autovacuum worker is often still in a freshly migrated database
 * (DEF-003). It leaves on its own within moments, so a refusal for that reason is tried again, a bounded number of
 * times, instead of failing the test file in its teardown.
 */
async function dropScratchDatabase(ownerBase: string, name: string): Promise<void> {
  assertScratchName(name);
  for (let attempt = 1; ; attempt += 1) {
    try {
      await withClient(ownerBase, (client) => client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`));
      return;
    } catch (error) {
      if (!isPermissionDenied(error) || attempt >= DROP_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, DROP_RETRY_DELAY_MILLISECONDS));
    }
  }
}
