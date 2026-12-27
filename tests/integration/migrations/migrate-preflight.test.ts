import { spawn } from 'node:child_process';
import { connect, createServer, type AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';

import { Client } from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { POOL_SETTINGS, probeConnection } from '../../../src/server/repositories/prisma-client';
import { createEmptyScratchDatabase, type ScratchDatabase } from '../../support/scratch-database';

/**
 * AQP-667 (ADR-025 Decisions 3 and 4; DEF-239; DL-951 C1): `scripts/migrate-preflight.ts` run as a real process against a scratch database.
 *
 * DL-951 C1: the pre-flight runs as the OWNER role, which has no `pg_read_all_stats`, and the session in the way is a DIFFERENT role (the runtime
 * role, as a provider's query screen would be another role). A holder under the owner role would pass this test even if "no extra privilege is
 * needed" were false, because a role always sees its own sessions in full. The first case proves that the owner cannot see the holder's state.
 *
 * Every name is invented. The 10 s window is real in one case (a) and shortened with `--window-seconds` elsewhere.
 */

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SCRIPT = 'scripts/migrate-preflight.ts';
/** The same flags as the hosted pre-deploy command and the other migrate-step scripts (architecture section 10). */
const NODE_ARGUMENTS = ['--conditions=react-server', '--import', 'tsx', SCRIPT];

const PROBE_TABLE = 'probe_locked';
const HOLDER_APPLICATION = 'invented-query-screen';
/** Text of the holder's last statement. It must never be printed (AC-667-4, AC-667-6: no query text, no value). */
const QUERY_MARKER = 'zz-invented-marker-zz';

const REAL_WINDOW_MILLISECONDS = 10_000;
const TEST_TIMEOUT_MILLISECONDS = 90_000;

interface ProcessResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly output: string;
  readonly milliseconds: number;
}

interface Holder {
  readonly client: Client;
  readonly pid: number;
}

let database: ScratchDatabase | undefined;
const holders: Holder[] = [];

function scratch(): ScratchDatabase {
  if (database === undefined) throw new Error('The scratch database was not made.');
  return database;
}

function runPreflight(args: ReadonlyArray<string>, environment: Record<string, string | undefined> = { MIGRATE_DATABASE_URL: scratch().ownerUrl }): Promise<ProcessResult> {
  const base = { ...process.env };
  // The script reads only MIGRATE_DATABASE_URL; start from a clean slate so a stray setting cannot help it.
  delete base['MIGRATE_DATABASE_URL'];
  delete base['DATABASE_URL'];
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...NODE_ARGUMENTS, ...args], { cwd: ROOT, env: { ...base, ...environment } });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr, output: `${stdout}${stderr}`, milliseconds: Date.now() - started }));
  });
}

async function withOwner<T>(action: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: scratch().ownerUrl });
  await client.connect();
  try {
    return await action(client);
  } finally {
    await client.end();
  }
}

/**
 * Waits until the running pre-flight has finished a reading of the locks, and fails if the process ends first. Its session is of the owner role, so an
 * owner observer sees its state and its last statement.
 */
async function waitForReading(running: Promise<ProcessResult>): Promise<void> {
  let ended: ProcessResult | undefined;
  void running.then((result) => (ended = result));
  await withOwner(async (observer) => {
    for (;;) {
      const { rows } = await observer.query(
        `SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND application_name = $1 AND state = 'idle' AND query LIKE '%pg_locks%'`,
        [POOL_SETTINGS.script.applicationName],
      );
      if (rows.length > 0) return;
      if (ended !== undefined) throw new Error(`The pre-flight ended before a reading was seen:\n${ended.output}`);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  });
}

/** A session that has read the probe table inside a transaction and stays idle, under the given URL. */
async function openHolder(url: string, applicationName: string = HOLDER_APPLICATION): Promise<Holder> {
  const client = new Client({ connectionString: url, application_name: applicationName });
  await client.connect();
  await client.query('BEGIN');
  await client.query(`SELECT '${QUERY_MARKER}' AS marker, count(*) FROM "${PROBE_TABLE}"`);
  const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
  const holder = { client, pid: rows[0]?.pid ?? 0 };
  holders.push(holder);
  return holder;
}

/**
 * A port in front of the scratch database that drops its first `drops` connections and then passes the rest on: what a private network does to a container
 * that has only just started (DEF-243). Counted in connections, not in time, so the run is the same on a slow machine.
 */
async function lateDatabase(drops: number): Promise<{ readonly url: string; readonly close: () => Promise<void> }> {
  const target = new URL(scratch().ownerUrl);
  let seen = 0;
  const server = createServer((incoming) => {
    seen += 1;
    if (seen <= drops) {
      incoming.destroy();
      return;
    }
    const outgoing = connect(Number(target.port || '5432'), target.hostname);
    incoming.on('error', () => outgoing.destroy());
    outgoing.on('error', () => incoming.destroy());
    incoming.pipe(outgoing).pipe(incoming);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = new URL(target);
  url.hostname = '127.0.0.1';
  url.port = String((server.address() as AddressInfo).port);
  return { url: url.href, close: () => new Promise((resolve) => server.close(() => resolve())) };
}

async function migrationHistoryExists(): Promise<boolean> {
  return withOwner(async (client) => (await client.query<{ present: boolean }>(`SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS present`)).rows[0]?.present === true);
}

beforeEach(async () => {
  database = await createEmptyScratchDatabase();
  await withOwner(async (client) => {
    await client.query(`CREATE TABLE "${PROBE_TABLE}" ("id" integer NOT NULL)`);
    // The runtime role may read it, as it reads every table (a role script grants this by default privileges in the real database).
    await client.query(`GRANT SELECT ON "${PROBE_TABLE}" TO accucut_app`);
  });
});

afterEach(async () => {
  const owned = database;
  database = undefined;
  const open = holders.splice(0);
  try {
    // Ending the holders first lets the database be dropped at once; a failure to end one must not hide the drop.
    await Promise.allSettled(open.map(({ client }) => client.end()));
  } finally {
    if (owned !== undefined) await owned.drop();
  }
});

describe('migrate-preflight over a holder of another role (DL-951 C1; AC-667-4)', { timeout: TEST_TIMEOUT_MILLISECONDS }, () => {
  it('(a) refuses with exit 3 after about 10 s, names pid, role, application and table, prints no query text, changes nothing and ends no session; the owner has no privilege to read the holder', async () => {
    // The premise of C1, proved first: the pre-flight's role is not a superuser and not a member of pg_read_all_stats, and so it cannot read the other role's state.
    const holder = await openHolder(scratch().runtimeUrl);
    const view = await withOwner(async (client) => {
      const role = await client.query<{ super: boolean; stats: boolean; me: string }>(
        `SELECT rolsuper AS super, pg_has_role(current_user, 'pg_read_all_stats', 'member') AS stats, current_user AS me FROM pg_roles WHERE rolname = current_user`,
      );
      const seen = await client.query<{ usename: string; state: string | null; query: string }>('SELECT usename, state, query FROM pg_stat_activity WHERE pid = $1', [holder.pid]);
      return { role: role.rows[0], seen: seen.rows[0] };
    });
    expect(view.role).toEqual({ super: false, stats: false, me: 'accucut_owner' });
    expect(view.seen?.usename).toBe('accucut_app');
    expect(view.seen?.state).toBeNull();
    expect(view.seen?.query).not.toContain(QUERY_MARKER);

    const result = await runPreflight([]);

    expect(result.status).toBe(3);
    expect(result.milliseconds).toBeGreaterThanOrEqual(REAL_WINDOW_MILLISECONDS - 1_000);
    expect(result.milliseconds).toBeLessThan(REAL_WINDOW_MILLISECONDS + 30_000);
    expect(result.stderr).toContain('MIGRATIONS NOT STARTED. Nothing was changed.');
    expect(result.stderr).toContain(`pid ${holder.pid}`);
    expect(result.stderr).toContain('role accucut_app');
    expect(result.stderr).toContain(`application "${HOLDER_APPLICATION}"`);
    expect(result.stderr).toContain(`tables: ${PROBE_TABLE}`);
    expect(result.stderr).toContain(`SELECT pg_terminate_backend(${holder.pid});`);
    expect(result.stderr).toContain('at least 10 seconds');
    expect(result.output).not.toContain(QUERY_MARKER);
    expect(result.output).not.toContain('accucut_owner');
    // Nothing was written: no migration history, and the holder is still there and still in its transaction (the pre-flight never ends a session).
    expect(await migrationHistoryExists()).toBe(false);
    const after = await holder.client.query<{ marker: string }>(`SELECT '${QUERY_MARKER}' AS marker`);
    expect(after.rows[0]?.marker).toBe(QUERY_MARKER);
  });

  it('(a2) refuses a holder under the OWNER role too, and names the one that stayed, not the one that left', async () => {
    const stays = await openHolder(scratch().ownerUrl, 'invented-owner-tool');
    const leaves = await openHolder(scratch().runtimeUrl, 'invented-short-visit');
    setTimeout(() => void leaves.client.query('COMMIT').catch(() => undefined), 700);

    const result = await runPreflight(['--window-seconds=4']);

    expect(result.status).toBe(3);
    expect(result.stderr).toContain(`pid ${stays.pid}`);
    expect(result.stderr).toContain('application "invented-owner-tool"');
    expect(result.stderr).not.toContain(`pid ${leaves.pid}`);
    expect(result.stderr).toContain('at least 4 seconds');
  });

  it('(a3) does not refuse a session that only reads in short transactions and keeps committing', async () => {
    const client = new Client({ connectionString: scratch().runtimeUrl, application_name: 'invented-busy-app' });
    await client.connect();
    let busy = true;
    const loop = (async () => {
      while (busy) {
        await client.query(`SELECT count(*) FROM "${PROBE_TABLE}"`);
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    })();
    try {
      const result = await runPreflight(['--window-seconds=3']);
      expect(result.status).toBe(0);
    } finally {
      busy = false;
      await loop;
      await client.end();
    }
  });
});

describe('migrate-preflight on a normal moment (AC-667-5)', { timeout: TEST_TIMEOUT_MILLISECONDS }, () => {
  it('(b) reads the holder, waits, and passes when it commits within 2 s', async () => {
    const holder = await openHolder(scratch().runtimeUrl);
    const running = runPreflight([]);
    // The 1.5 s start only after a reading made while the holder held. A timer from before the process started could end during its start-up, and the
    // case then never had a holder to see (QLT-01).
    await waitForReading(running);
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await holder.client.query('COMMIT');

    const result = await running;

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('no other session holds a table lock');
    expect(result.stderr).toBe('');
    // It stopped at the first empty reading, long before the 10 s window ended (the start of the process itself takes a few seconds on a busy machine).
    expect(result.milliseconds).toBeLessThan(REAL_WINDOW_MILLISECONDS + 20_000);
  });

  it('(c) passes on an empty or quiet database without waiting out a long window, and leaves out its own sessions', async () => {
    const result = await runPreflight(['--window-seconds=60']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('no other session holds a table lock');
    expect(result.stderr).toBe('');
    expect(result.milliseconds).toBeLessThan(45_000);
    expect(await migrationHistoryExists()).toBe(false);
  });
});

describe('migrate-preflight --report (AC-667-6)', { timeout: TEST_TIMEOUT_MILLISECONDS }, () => {
  /** The history table as Prisma makes it, with the row of a migration that started and did not finish. */
  async function leaveFailedMigration(name: string): Promise<void> {
    await withOwner(async (client) => {
      await client.query(`CREATE TABLE "_prisma_migrations" (
        "id" varchar(36) PRIMARY KEY NOT NULL,
        "checksum" varchar(64) NOT NULL,
        "finished_at" timestamptz,
        "migration_name" varchar(255) NOT NULL,
        "logs" text,
        "rolled_back_at" timestamptz,
        "started_at" timestamptz NOT NULL DEFAULT now(),
        "applied_steps_count" integer NOT NULL DEFAULT 0
      )`);
      await client.query(`INSERT INTO "_prisma_migrations" ("id", "checksum", "migration_name") VALUES ('00000000-0000-4000-8000-000000000001', 'invented', $1)`, [name]);
    });
  }

  it('(d) names the failed migration and the session that holds a lock now, does not wait out the window, and exits 0', async () => {
    await leaveFailedMigration('20261230100000_invented_probe');
    const holder = await openHolder(scratch().runtimeUrl);

    const result = await runPreflight(['--report', '--window-seconds=60']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('THE MIGRATIONS STOPPED at 20261230100000_invented_probe.');
    expect(result.stdout).toContain('Sessions holding locks now:');
    expect(result.stdout).toContain(`pid ${holder.pid}   role accucut_app   application "${HOLDER_APPLICATION}"   tables: ${PROBE_TABLE}`);
    expect(result.stdout).toContain('prisma migrate resolve --rolled-back 20261230100000_invented_probe;');
    expect(result.stdout).toContain('(DEF-163)');
    expect(result.milliseconds).toBeLessThan(45_000);
  });

  it('(d1) lists the session that stays and not one caught inside a short transaction, as the portal\'s own pool is while the old release serves (QLT-04)', async () => {
    await leaveFailedMigration('20261230100000_invented_probe');
    const stuck = await openHolder(scratch().ownerUrl, 'invented-owner-tool');
    // It holds a lock on the table nearly all the time, so almost every single reading finds it; no transaction of it lives for the 1 s between two readings.
    const pool = new Client({ connectionString: scratch().runtimeUrl, application_name: POOL_SETTINGS.app.applicationName });
    await pool.connect();
    let busy = true;
    const transaction = async (): Promise<void> => {
      await pool.query('BEGIN');
      await pool.query(`SELECT count(*) FROM "${PROBE_TABLE}"`);
      await new Promise((resolve) => setTimeout(resolve, 200));
      await pool.query('COMMIT');
    };
    const loop = (async () => {
      while (busy) await transaction();
    })();
    try {
      const result = await runPreflight(['--report']);

      expect(result.status).toBe(0);
      expect(result.stdout).toContain(`pid ${stuck.pid}   role accucut_owner   application "invented-owner-tool"   tables: ${PROBE_TABLE}`);
      expect(result.stdout).not.toContain(POOL_SETTINGS.app.applicationName);
    } finally {
      busy = false;
      await loop;
      await pool.end();
    }
  });

  it('(d2) says "none" when no session holds a lock, and reports the failed migration alone', async () => {
    await leaveFailedMigration('20261230100000_invented_probe');

    const result = await runPreflight(['--report']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Sessions holding locks now: none');
    expect(result.stdout).toContain('THE MIGRATIONS STOPPED at 20261230100000_invented_probe.');
  });

  it('(d3) does not name a migration that was marked rolled back or finished, and does not fail when there is no history table', async () => {
    const without = await runPreflight(['--report']);
    expect(without.status).toBe(0);
    expect(without.stdout).toContain('No unfinished migration is recorded');

    await leaveFailedMigration('20261230100000_invented_probe');
    await withOwner((client) => client.query(`UPDATE "_prisma_migrations" SET rolled_back_at = now()`));
    const resolved = await runPreflight(['--report']);
    expect(resolved.status).toBe(0);
    expect(resolved.stdout).toContain('No unfinished migration is recorded');
    expect(resolved.stdout).not.toContain('20261230100000_invented_probe');
  });

  it('(e) holds no query text and no value, in the refusal and in the report', async () => {
    await openHolder(scratch().runtimeUrl);
    await leaveFailedMigration('20261230100000_invented_probe');

    const refused = await runPreflight(['--window-seconds=2']);
    const report = await runPreflight(['--report']);

    expect(refused.status).toBe(3);
    for (const text of [refused.output, report.output]) {
      expect(text).not.toContain(QUERY_MARKER);
      expect(text).not.toMatch(/count\(\*\)|FROM "/);
      expect(text).not.toMatch(/postgres(ql)?:\/\//);
    }
  });
});

describe('migrate-preflight cannot read the database (AC-667-6)', { timeout: TEST_TIMEOUT_MILLISECONDS }, () => {
  it('exits 1 with a plain message and no connection string when the server does not answer', async () => {
    const result = await runPreflight([], { MIGRATE_DATABASE_URL: 'postgresql://owner:invented-pass@127.0.0.1:1/none' });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('MIGRATIONS NOT STARTED. Nothing was changed.');
    expect(result.stderr).toContain('could not connect to the database');
    // DEF-243: tried again, then one line with the step, the class and the code; never the driver's message, the host or the URL.
    expect(result.stderr).toMatch(/\nDiagnostic: step connect, attempts ([2-9]|1[0-2]); Error code=ECONNREFUSED\n/);
    expect(result.output).not.toMatch(/invented-pass|postgresql:\/\/|127\.0\.0\.1|connect ECONNREFUSED/);
  });

  it('waits for a database that does not answer at first, says on which attempt it did, and passes (DEF-243)', async () => {
    const late = await lateDatabase(2);
    try {
      const result = await runPreflight([], { MIGRATE_DATABASE_URL: late.url });
      expect(result.status, result.output).toBe(0);
      expect(result.stdout).toMatch(/^migrate-preflight: the database answered on attempt 3, after about \d+ s\. The first attempt failed with code (ECONNRESET|EPIPE|CONNECTION_CLOSED)\.\n/);
      expect(result.stdout).toContain('the migrations may start');
      expect(result.stderr).toBe('');
    } finally {
      await late.close();
    }
  });

  it('does not try again when the password is wrong, and names the SQLSTATE only (DEF-243)', async () => {
    const url = new URL(scratch().ownerUrl);
    url.password = 'invented-wrong-password';
    const result = await runPreflight([], { MIGRATE_DATABASE_URL: url.href });
    expect(result.status, result.output).toBe(1);
    expect(result.stderr).toMatch(/\nDiagnostic: step connect, attempts 1; (\w+ )?code=28P01\n/);
    expect(result.output).not.toMatch(/invented-wrong-password|postgresql:\/\/|accucut_owner|password authentication/);
  });

  it('connects and closes again when the database answers (the probe in this process, for the coverage of src)', async () => {
    await expect(probeConnection('script', scratch().ownerUrl)).resolves.toBeUndefined();
  });

  it('exits 1 and names the missing setting, never a value, when MIGRATE_DATABASE_URL is not set', async () => {
    const result = await runPreflight([], {});

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('MIGRATE_DATABASE_URL (missing)');
  });

  it('exits 1 on an argument it does not know', async () => {
    const result = await runPreflight(['--wait']);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Unknown argument');
  });
});
