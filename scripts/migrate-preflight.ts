/**
 * The migration pre-flight (ADR-025 Decisions 3, 4 and 6; DEF-239; AQP-667). Its rules and texts are in `scripts/lib/migrate-preflight.ts`; this file
 * is the part that talks to PostgreSQL and the clock.
 *
 * Runs right before `prisma migrate deploy`, as the owner role (`MIGRATE_DATABASE_URL`), on both targets:
 *   - the Windows install, update and restore (`Invoke-AccucutMigration`, bundled as `migrate\migrate-preflight.mjs`);
 *   - the hosted pre-deploy step (the order is in the story's pull request and in hosting section 12.2).
 *
 *   node --conditions=react-server --import tsx scripts/migrate-preflight.ts            exit 0: nothing is in the way. Exit 3: a session is in the way
 *                                                                                       (named, with what to do). Exit 1: the database could not be read.
 *                                                                                       A network failure is tried again for about 12 s first (DEF-243), and a
 *                                                                                       line "Diagnostic: step ...; <class> code=<code>" says what failed.
 *   node --conditions=react-server --import tsx scripts/migrate-preflight.ts --report   after a failed `migrate deploy`: names the unfinished migration and the
 *                                                                                       sessions that hold locks in two readings 1 s apart.
 *
 * It only reads. It does not end a session and does not run `migrate resolve`: both stay a person's decision. It prints no query text and no value, and of
 * an error only its class and code, never its message, the host or the connection string.
 * It needs no privilege beyond connecting (`pg_locks` is readable by every role, and `pid`, the role and the application name of other roles' sessions are visible).
 */
import { loadMigrateEnv } from '../src/lib/env';
import { createPrismaClient, probeConnection } from '../src/server/repositories/prisma-client';
import {
  EXIT_FAILED,
  parseArguments,
  runPreflight,
  type LockRow,
  type PreflightDatabase,
} from './lib/migrate-preflight';

interface LockRecord {
  readonly pid: number;
  readonly virtual_transaction: string;
  readonly role: string | null;
  readonly application_name: string | null;
  readonly table_name: string;
}

interface MigrationRecord {
  readonly migration_name: string;
}

type Client = ReturnType<typeof createPrismaClient>;

function databaseOf(client: Client, url: string): PreflightDatabase {
  return {
    connect: () => probeConnection('script', url),

    async sampleLocks(): Promise<ReadonlyArray<LockRow>> {
      // Granted table locks of other sessions in this database. Own pid out (the pool's own readings). Autovacuum workers out: they give way to a lock request by themselves,
      // and a worker has no role (its `usename` is null). `backend_type` cannot be used for this: another role's row shows it as null to a role without `pg_read_all_stats`.
      // Catalogs and TOAST out (every session touches them). A static statement: no value is bound.
      const records = await client.$queryRaw<LockRecord[]>`
        SELECT l.pid::int AS pid,
               l.virtualtransaction::text AS virtual_transaction,
               a.usename::text AS role,
               a.application_name::text AS application_name,
               c.relname::text AS table_name
          FROM pg_locks l
          JOIN pg_class c ON c.oid = l.relation
          JOIN pg_namespace n ON n.oid = c.relnamespace
          JOIN pg_stat_activity a ON a.pid = l.pid
         WHERE l.locktype = 'relation'
           AND l.granted
           AND l.database = (SELECT oid FROM pg_database WHERE datname = current_database())
           AND l.pid <> pg_backend_pid()
           AND a.usename IS NOT NULL
           AND c.relkind IN ('r', 'p', 'm')
           AND n.nspname NOT IN ('pg_catalog', 'information_schema')
           AND n.nspname !~ '^pg_toast'
         ORDER BY l.pid, c.relname`;
      return records.map((record) => ({
        pid: record.pid,
        virtualTransaction: record.virtual_transaction,
        role: record.role,
        applicationName: record.application_name,
        tableName: record.table_name,
      }));
    },

    async failedMigration(): Promise<string | undefined> {
      // The history table does not exist before the first migration; that is "none", not an error.
      const [present] = await client.$queryRaw<Array<{ present: boolean }>>`SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS present`;
      if (present?.present !== true) return undefined;
      const [row] = await client.$queryRaw<MigrationRecord[]>`
        SELECT migration_name::text AS migration_name
          FROM public._prisma_migrations
         WHERE finished_at IS NULL AND rolled_back_at IS NULL
         ORDER BY started_at DESC
         LIMIT 1`;
      return row?.migration_name;
    },
  };
}

async function main(): Promise<number> {
  const parsed = parseArguments(process.argv.slice(2));
  if (!parsed.ok) {
    process.stderr.write(parsed.message);
    return EXIT_FAILED;
  }

  let url: string;
  try {
    url = loadMigrateEnv().MIGRATE_DATABASE_URL;
  } catch (error) {
    // The message names the variable and the rule, never a value (src/lib/env.ts).
    const message = error instanceof Error ? error.message : 'unknown error';
    process.stderr.write(`MIGRATIONS NOT STARTED. Nothing was changed.\nmigrate-preflight failed: ${message}\n`);
    return EXIT_FAILED;
  }

  const client = createPrismaClient('script', url);
  try {
    return await runPreflight(parsed.options, {
      database: databaseOf(client, url),
      sleep: (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
      now: () => performance.now(),
      output: { out: (text) => void process.stdout.write(text), error: (text) => void process.stderr.write(text) },
    });
  } finally {
    await client.$disconnect().catch(() => undefined);
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    process.stderr.write('MIGRATIONS NOT STARTED. Nothing was changed.\nmigrate-preflight failed unexpectedly.\n');
    process.exitCode = EXIT_FAILED;
  },
);
