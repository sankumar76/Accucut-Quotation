import { describe, expect, it } from 'vitest';

import {
  buildRefusalMessage,
  buildReportMessage,
  CONNECT_RETRY_BUDGET_MILLISECONDS,
  CONNECT_RETRY_DELAY_MILLISECONDS,
  DEFAULT_WINDOW_SECONDS,
  describeFailure,
  EXIT_FAILED,
  EXIT_PASSED,
  EXIT_REFUSED,
  parseArguments,
  PASSED_MESSAGE,
  printable,
  runPreflight,
  SAMPLE_INTERVAL_MILLISECONDS,
  sessionsOf,
  stillHolding,
  type HoldingSession,
  type LockRow,
  type PreflightDatabase,
} from '../../scripts/lib/migrate-preflight';

/**
 * AQP-667 (ADR-025 Decisions 3 and 4; DEF-239): the pre-flight's decisions, exit codes and texts, over a fake database and a fake clock. The real
 * database cases (a holder of another role, the 10 s window, `--report` over a failed row) are in tests/integration/migrations/migrate-preflight.test.ts.
 * All names are invented.
 */

const HOLDER: LockRow = { pid: 4101, virtualTransaction: '5/17', role: 'accucut_app', applicationName: 'invented-query-screen', tableName: 'customers' };

interface Run {
  readonly code: number;
  readonly out: string;
  readonly error: string;
  readonly sleeps: number[];
  readonly samples: number;
  readonly connects: number;
}

/**
 * `samples` are the lock rows of the 1st, 2nd, ... reading; the last one repeats. A sample that is an Error is thrown. `connects` are what the 1st, 2nd, ... attempt to connect throws (`null`: it connects); the
 * last one repeats. The clock moves only by the sleeps and by `connectMilliseconds` per attempt.
 */
async function run(
  samples: ReadonlyArray<ReadonlyArray<LockRow> | Error>,
  options: { mode?: 'check' | 'report'; windowSeconds?: number; failed?: string | undefined | Error; connects?: ReadonlyArray<unknown>; connectMilliseconds?: number } = {},
): Promise<Run> {
  let samplesTaken = 0;
  let connectsTried = 0;
  let clock = 0;
  const sleeps: number[] = [];
  let out = '';
  let error = '';
  const database: PreflightDatabase = {
    connect: () => {
      const list = options.connects ?? [null];
      const next = list[Math.min(connectsTried, list.length - 1)];
      connectsTried += 1;
      clock += options.connectMilliseconds ?? 0;
      return next === null ? Promise.resolve() : Promise.reject(next);
    },
    sampleLocks: () => {
      const next = samples[Math.min(samplesTaken, samples.length - 1)];
      samplesTaken += 1;
      return next instanceof Error ? Promise.reject(next) : Promise.resolve(next ?? []);
    },
    failedMigration: () => (options.failed instanceof Error ? Promise.reject(options.failed) : Promise.resolve(options.failed)),
  };
  const code = await runPreflight(
    { mode: options.mode ?? 'check', windowSeconds: options.windowSeconds ?? DEFAULT_WINDOW_SECONDS },
    {
      database,
      now: () => clock,
      sleep: (milliseconds) => {
        clock += milliseconds;
        sleeps.push(milliseconds);
        return Promise.resolve();
      },
      output: { out: (text) => (out += text), error: (text) => (error += text) },
    },
  );
  return { code, out, error, sleeps, samples: samplesTaken, connects: connectsTried };
}

describe('sessionsOf and stillHolding', () => {
  it('groups the rows of one pid and transaction into one session, with its tables sorted and without repeats', () => {
    const rows: LockRow[] = [
      { ...HOLDER, tableName: 'customers' },
      { ...HOLDER, tableName: 'audit_log' },
      { ...HOLDER, tableName: 'customers' },
    ];
    expect(sessionsOf(rows)).toEqual([
      { pid: 4101, virtualTransaction: '5/17', role: 'accucut_app', applicationName: 'invented-query-screen', tables: ['audit_log', 'customers'] },
    ]);
  });

  it('keeps two sessions apart and lists them in pid order', () => {
    const sessions = sessionsOf([{ ...HOLDER, pid: 9000, virtualTransaction: '7/1' }, { ...HOLDER, pid: 4101 }]);
    expect(sessions.map((session) => session.pid)).toEqual([4101, 9000]);
  });

  it('treats a new transaction of the same pid as another session (so a busy session that keeps committing is not "the same")', () => {
    const before = sessionsOf([HOLDER]);
    const after = sessionsOf([{ ...HOLDER, virtualTransaction: '5/18' }]);
    expect(stillHolding(before, after)).toEqual([]);
    expect(stillHolding(before, before)).toEqual(before);
  });

  it('shows an unknown role and an empty application name without failing, and strips control characters from what a stranger chose', () => {
    const [session] = sessionsOf([{ ...HOLDER, role: null, applicationName: 'x\u001b[31m\nred', tableName: 'a\tb' }]);
    expect(session?.role).toBe('(unknown)');
    expect(session?.applicationName).toBe('x?[31m?red');
    expect(session?.tables).toEqual(['a?b']);
    expect(sessionsOf([{ ...HOLDER, applicationName: null }])[0]?.applicationName).toBe('');
  });

  it('cuts a long name at 63 characters (the length PostgreSQL allows)', () => {
    expect(printable('n'.repeat(200))).toHaveLength(63);
    expect(printable(undefined)).toBe('(unknown)');
    expect(printable('', 'none')).toBe('none');
  });
});

describe('the refusal text (ADR-025 Decision 3; AC-667-4)', () => {
  const session: HoldingSession = { pid: 4101, virtualTransaction: '5/17', role: 'accucut_app', applicationName: 'invented-query-screen', tables: ['audit_log', 'customers'] };

  it('is the text of the ADR, with the pid, the role, the application name and the tables', () => {
    expect(buildRefusalMessage([session], 10)).toBe(
      [
        'MIGRATIONS NOT STARTED. Nothing was changed.',
        'Another database session has kept a transaction open for at least 10 seconds while holding locks, and a migration would have to wait for it:',
        '  pid 4101   role accucut_app   application "invented-query-screen"   tables: audit_log, customers',
        'What to do: find who opened it. Most often it is a query screen or psql left inside a transaction, or a backup that is running.',
        'Ask them to finish it (COMMIT or ROLLBACK, or close the tool). If no one owns it, the database administrator ends it with',
        '  SELECT pg_terminate_backend(4101);',
        'Then run the update again. (ADR-025)',
        '',
      ].join('\n'),
    );
  });

  it('lists every session, with a pg_terminate_backend line for each, and says "them"', () => {
    const text = buildRefusalMessage([session, { ...session, pid: 4102, tables: ['materials'] }], 10);
    expect(text).toContain('Other database sessions have kept a transaction open');
    expect(text).toContain('wait for them:');
    expect(text).toContain('  pid 4101   role');
    expect(text).toContain('  pid 4102   role accucut_app   application "invented-query-screen"   tables: materials');
    expect(text).toContain('SELECT pg_terminate_backend(4101);');
    expect(text).toContain('SELECT pg_terminate_backend(4102);');
  });

  it('names the window it used', () => {
    expect(buildRefusalMessage([session], 3)).toContain('for at least 3 seconds');
  });
});

describe('the report text (ADR-025 Decision 4; AC-667-6)', () => {
  const session: HoldingSession = { pid: 4101, virtualTransaction: '5/17', role: 'accucut_app', applicationName: 'psql', tables: ['customers'] };

  it('names the migration, lists the sessions, and gives the resolve step', () => {
    expect(buildReportMessage('20261230100000_invented_probe', [session])).toBe(
      [
        'THE MIGRATIONS STOPPED at 20261230100000_invented_probe.',
        'If Prisma\'s message is "current transaction is aborted, commands ignored until end of transaction block", the real cause is hidden (DEF-163).',
        'Two causes are common: a lock wait longer than 5 seconds, or a statement that failed.',
        'Sessions holding locks now:',
        '  pid 4101   role accucut_app   application "psql"   tables: customers',
        'Every migration file since DEF-163 runs in one transaction, so nothing of this file was kept.',
        'Next: if a session is listed, end it as above. Then clear the failed mark (prisma migrate resolve --rolled-back 20261230100000_invented_probe;',
        'on the Windows server, follow the README section "If an update stopped during the migrations (P3009)", Way B) and run the update again.',
        'If no session is listed, find the failing statement on a copy of the database (same README section).',
        '',
      ].join('\n'),
    );
  });

  it('says "none" when no session holds a lock', () => {
    expect(buildReportMessage('20261230100000_invented_probe', [])).toContain('Sessions holding locks now: none');
  });

  it('still reports when no unfinished migration is recorded, and does not tell the operator to resolve one', () => {
    const text = buildReportMessage(undefined, []);
    expect(text).toContain('THE MIGRATIONS STOPPED. No unfinished migration is recorded');
    expect(text).not.toContain('migrate resolve');
  });

  it('strips control characters from the migration name', () => {
    expect(buildReportMessage('bad\u001b[2Jname', [])).toContain('THE MIGRATIONS STOPPED at bad?[2Jname.');
  });
});

describe('the check (AC-667-4, AC-667-5)', () => {
  it('passes at once, with one reading and no wait, when no session holds a lock', async () => {
    const result = await run([[]]);
    expect(result).toMatchObject({ code: EXIT_PASSED, out: PASSED_MESSAGE, error: '', sleeps: [], samples: 1 });
  });

  it('passes when the holder commits within 2 s: it waits 2 readings and stops', async () => {
    const result = await run([[HOLDER], [HOLDER], []]);
    expect(result.code).toBe(EXIT_PASSED);
    expect(result.sleeps).toEqual([SAMPLE_INTERVAL_MILLISECONDS, SAMPLE_INTERVAL_MILLISECONDS]);
    expect(result.error).toBe('');
  });

  it('refuses with exit 3 when the same session holds its locks for the whole window: 10 waits of 1 s and 11 readings', async () => {
    const result = await run([[HOLDER]]);
    expect(result.code).toBe(EXIT_REFUSED);
    expect(result.sleeps).toEqual(Array.from({ length: 10 }, () => 1_000));
    expect(result.samples).toBe(11);
    expect(result.out).toBe('');
    expect(result.error).toBe(buildRefusalMessage(sessionsOf([HOLDER]), 10));
  });

  it('refuses only the sessions that stayed: one that left and one that came late are not named', async () => {
    const leaver = { ...HOLDER, pid: 7001, virtualTransaction: '8/1' };
    const latecomer = { ...HOLDER, pid: 7002, virtualTransaction: '9/1' };
    const result = await run([[HOLDER, leaver], [HOLDER, latecomer]], { windowSeconds: 2 });
    expect(result.code).toBe(EXIT_REFUSED);
    expect(result.error).toContain('pid 4101');
    expect(result.error).not.toContain('pid 7001');
    expect(result.error).not.toContain('pid 7002');
  });

  it('passes when the session keeps its pid but starts a new transaction (it is not stuck, it is busy)', async () => {
    const result = await run([[HOLDER], [{ ...HOLDER, virtualTransaction: '5/18' }]], { windowSeconds: 5 });
    expect(result.code).toBe(EXIT_PASSED);
    expect(result.sleeps).toHaveLength(1);
  });

  it('uses the window it is given', async () => {
    const result = await run([[HOLDER]], { windowSeconds: 2 });
    expect(result.code).toBe(EXIT_REFUSED);
    expect(result.sleeps).toHaveLength(2);
    expect(result.error).toContain('at least 2 seconds');
  });

  it('fails with exit 1 and a plain message when the database cannot be read, and never prints the driver text (it can hold the connection string)', async () => {
    const result = await run([new Error('connect ECONNREFUSED postgresql://owner:CHANGE_ME@127.0.0.1:5432/x')]);
    expect(result.code).toBe(EXIT_FAILED);
    expect(result.error).toContain('MIGRATIONS NOT STARTED. Nothing was changed.');
    expect(result.error).toContain('could not connect to the database');
    expect(result.error).not.toMatch(/CHANGE_ME|postgresql:\/\/|ECONNREFUSED/);
    expect(result.out).toBe('');
  });

  it('fails with exit 1 when a later reading fails, and does not pass on the strength of the earlier ones', async () => {
    const result = await run([[HOLDER], new Error('terminating connection')]);
    expect(result.code).toBe(EXIT_FAILED);
  });
});

describe('--report (AC-667-6)', () => {
  it('takes two readings 1 s apart, reads the failed migration, prints the sessions that are in both, and exits 0', async () => {
    const result = await run([[HOLDER]], { mode: 'report', failed: '20261230100000_invented_probe' });
    expect(result.code).toBe(EXIT_PASSED);
    expect(result.sleeps).toEqual([SAMPLE_INTERVAL_MILLISECONDS]);
    expect(result.samples).toBe(2);
    expect(result.out).toBe(buildReportMessage('20261230100000_invented_probe', sessionsOf([HOLDER])));
    expect(result.error).toBe('');
  });

  // QLT-04: on the hosted target the old release keeps serving while the report runs, so one reading can catch its pool in the middle of a short statement. The report must not tell a person to end that.
  it('does not list a session seen once: one that left, one that came late, and one that started a new transaction', async () => {
    const portal = { ...HOLDER, pid: 7001, virtualTransaction: '8/1', applicationName: 'accucut-app' };
    const portalAgain = { ...portal, virtualTransaction: '8/2' };
    const leaver = { ...HOLDER, pid: 7002, virtualTransaction: '9/1' };
    const latecomer = { ...HOLDER, pid: 7003, virtualTransaction: '10/1' };
    const result = await run([[HOLDER, portal, leaver], [HOLDER, portalAgain, latecomer]], { mode: 'report', failed: '20261230100000_invented_probe' });
    expect(result.code).toBe(EXIT_PASSED);
    expect(result.out).toBe(buildReportMessage('20261230100000_invented_probe', sessionsOf([HOLDER])));
  });

  it('says "none" when the only holder of the first reading is gone at the second', async () => {
    const result = await run([[HOLDER], []], { mode: 'report', failed: '20261230100000_invented_probe' });
    expect(result.out).toContain('Sessions holding locks now: none');
  });

  it('takes the same two readings whatever the window is (the window belongs to the check)', async () => {
    const result = await run([[HOLDER]], { mode: 'report', windowSeconds: 60 });
    expect(result.sleeps).toEqual([SAMPLE_INTERVAL_MILLISECONDS]);
    expect(result.samples).toBe(2);
  });

  it('exits 1 when the second reading fails, and does not report on the strength of the first', async () => {
    const result = await run([[HOLDER], new Error('terminating connection')], { mode: 'report' });
    expect(result.code).toBe(EXIT_FAILED);
    expect(result.out).toBe('');
    expect(result.error).toContain('THE REPORT COULD NOT BE MADE');
  });

  it('prints "none" after one reading, with no wait, when nothing holds a lock', async () => {
    const result = await run([[]], { mode: 'report', failed: '20261230100000_invented_probe' });
    expect(result.out).toContain('Sessions holding locks now: none');
    expect(result).toMatchObject({ sleeps: [], samples: 1 });
  });

  it('exits 1 with a plain message when it cannot read the database, without the driver text', async () => {
    const result = await run([new Error('password authentication failed for user "accucut_owner"')], { mode: 'report' });
    expect(result.code).toBe(EXIT_FAILED);
    expect(result.error).toContain('THE REPORT COULD NOT BE MADE');
    expect(result.error).not.toContain('accucut_owner');
  });

  it('exits 1 when the failed migration cannot be read', async () => {
    const result = await run([[]], { mode: 'report', failed: new Error('relation does not exist') });
    expect(result.code).toBe(EXIT_FAILED);
  });
});

describe('the command line', () => {
  it('defaults to the check with the 10 s window', () => {
    expect(parseArguments([])).toEqual({ ok: true, options: { mode: 'check', windowSeconds: 10 } });
  });

  it('accepts --report and --window-seconds in either order', () => {
    expect(parseArguments(['--report'])).toEqual({ ok: true, options: { mode: 'report', windowSeconds: 10 } });
    expect(parseArguments(['--window-seconds=3', '--report'])).toEqual({ ok: true, options: { mode: 'report', windowSeconds: 3 } });
    expect(parseArguments(['--report', '--window-seconds=60'])).toEqual({ ok: true, options: { mode: 'report', windowSeconds: 60 } });
  });

  it('refuses a window outside 1 to 60 and an argument it does not know, without echoing the argument', () => {
    for (const argument of ['--window-seconds=0', '--window-seconds=61', '--window-seconds=999']) {
      const parsed = parseArguments([argument]);
      expect(parsed.ok).toBe(false);
      expect(parsed.ok ? '' : parsed.message).toContain('--window-seconds must be from 1 to 60');
    }
    for (const argument of ['--window-seconds=abc', '--window-seconds=', '--wait', 'postgresql://x:y@h/db']) {
      const parsed = parseArguments([argument]);
      expect(parsed.ok).toBe(false);
      expect(parsed.ok ? '' : parsed.message).toContain('Unknown argument');
      expect(parsed.ok ? '' : parsed.message).not.toContain(argument);
    }
  });
});

/** What the drivers throw: an error with a `code`, and a message that holds what must never be printed. */
const FAKE_URL = 'postgresql://accucut_owner:CHANGE_ME@db.invented.example:5432/accucut';
const failure = (code: string | undefined, message = `connect failed for ${FAKE_URL}`): Error => Object.assign(new Error(message), code === undefined ? {} : { code });
const NOT_PRINTED = /CHANGE_ME|postgresql:|db\.invented|accucut_owner|5432|connect failed/;

/** What Prisma throws for a refused query of the pg adapter (read from a run of Prisma 7.10.1; names invented). */
class PrismaClientKnownRequestError extends Error {
  readonly code = 'P2010';
  constructor(readonly meta: unknown) {
    super(`Raw query failed for ${FAKE_URL}`);
  }
}
class DriverAdapterError extends Error {
  constructor(override readonly cause: unknown) {
    super('DriverAdapterError');
  }
}
const prismaError = (cause: Record<string, unknown>): Error => new PrismaClientKnownRequestError({ driverAdapterError: new DriverAdapterError(cause) });

describe('the connection is waited for (DEF-243: the pre-flight is the first thing to run in a fresh pre-deploy container)', () => {
  it('connects before it reads anything, and says nothing about it when the first attempt works', async () => {
    const result = await run([[]]);
    expect(result).toMatchObject({ code: EXIT_PASSED, out: PASSED_MESSAGE, error: '', sleeps: [], connects: 1, samples: 1 });
  });

  it('tries again while the network is not there, then goes on, and says on which attempt the database answered', async () => {
    const result = await run([[]], { connects: [failure('ENOTFOUND'), failure('ECONNREFUSED'), null] });
    expect(result.code).toBe(EXIT_PASSED);
    expect(result.connects).toBe(3);
    expect(result.sleeps).toEqual([CONNECT_RETRY_DELAY_MILLISECONDS, CONNECT_RETRY_DELAY_MILLISECONDS]);
    expect(result.out).toBe(`migrate-preflight: the database answered on attempt 3, after about 2 s. The first attempt failed with code ENOTFOUND.\n${PASSED_MESSAGE}`);
    expect(result.error).toBe('');
  });

  it.each([
    ['ENOTFOUND', failure('ENOTFOUND')],
    ['EAI_AGAIN', failure('EAI_AGAIN')],
    ['ECONNREFUSED', failure('ECONNREFUSED')],
    ['ECONNRESET', failure('ECONNRESET')],
    ['EPIPE', failure('EPIPE')],
    ['ETIMEDOUT', failure('ETIMEDOUT')],
    ['ENETUNREACH', failure('ENETUNREACH')],
    ['EHOSTUNREACH', failure('EHOSTUNREACH')],
    ['EADDRNOTAVAIL', failure('EADDRNOTAVAIL')],
    ['the connect timeout of pg, which has no code', failure(undefined, 'timeout expired')],
    ['a connection that pg saw closed, which has no code', failure(undefined, 'Connection terminated unexpectedly')],
    ['an address list of which every address failed', new AggregateError([failure('ETIMEDOUT'), failure('ENETUNREACH')])],
  ])('tries again after %s', async (_name, error) => {
    const result = await run([[]], { connects: [error, null] });
    expect(result.code).toBe(EXIT_PASSED);
    expect(result.connects).toBe(2);
  });

  it.each([
    ['a wrong password', failure('28P01')],
    ['an untrusted certificate', failure('SELF_SIGNED_CERT_IN_CHAIN')],
    ['a database that does not exist', failure('3D000')],
    ['an error nobody knows', failure(undefined)],
    ['a database that is starting up', failure('57P03')],
    ['a server without SSL, which has no code', failure(undefined, 'The server does not support SSL connections')],
  ])('does not try again after %s: it is not a failure of the network', async (_name, error) => {
    const result = await run([[]], { connects: [error, null] });
    expect(result.code).toBe(EXIT_FAILED);
    expect(result.connects).toBe(1);
    expect(result.sleeps).toEqual([]);
    expect(result.samples).toBe(0);
  });

  it('gives up when the budget is spent, within 15 s, and states the attempts', async () => {
    const result = await run([[]], { connects: [failure('ENOTFOUND')] });
    expect(result.code).toBe(EXIT_FAILED);
    expect(result.connects).toBe(CONNECT_RETRY_BUDGET_MILLISECONDS / CONNECT_RETRY_DELAY_MILLISECONDS);
    expect(result.sleeps.reduce((sum, value) => sum + value, 0)).toBeLessThan(15_000);
    expect(result.error).toContain('MIGRATIONS NOT STARTED. Nothing was changed.\n');
    expect(result.error).toContain('could not connect to the database');
    expect(result.error).toContain('\nDiagnostic: step connect, attempts 12; Error code=ENOTFOUND\n');
    expect(result.error).not.toMatch(NOT_PRINTED);
    expect(result.samples).toBe(0);
  });

  it('counts the time the attempts themselves take against the budget', async () => {
    const result = await run([[]], { connects: [failure(undefined, 'timeout expired')], connectMilliseconds: 5_000 });
    expect(result.connects).toBe(2);
    expect(result.error).toContain('step connect, attempts 2; Error code=CONNECT_TIMEOUT');
  });

  it('waits in the same way for the report, and keeps its headline when it gives up', async () => {
    const answered = await run([[]], { mode: 'report', failed: '20261230100000_invented_probe', connects: [failure('EAI_AGAIN'), null] });
    expect(answered.code).toBe(EXIT_PASSED);
    expect(answered.out).toContain('THE MIGRATIONS STOPPED at 20261230100000_invented_probe.');
    const never = await run([[]], { mode: 'report', connects: [failure('ENOTFOUND')] });
    expect(never.code).toBe(EXIT_FAILED);
    expect(never.error).toContain('THE REPORT COULD NOT BE MADE');
    expect(never.error).toContain('Diagnostic: step connect, attempts 12; Error code=ENOTFOUND\n');
  });
});

describe('the first reading of the locks is tried once more after a failure of the network (it only reads)', () => {
  const unreachable = (): Error => prismaError({ kind: 'DatabaseNotReachable', host: 'db.invented.example', port: 5432 });
  const AGAIN = 'migrate-preflight: the first reading of the locks was tried again after: PrismaClientKnownRequestError code=P2010; DriverAdapterError; kind=DatabaseNotReachable\n';

  it('passes when the second attempt reads, and says that it tried again', async () => {
    const result = await run([unreachable(), []]);
    expect(result).toMatchObject({ code: EXIT_PASSED, error: '', samples: 2, sleeps: [CONNECT_RETRY_DELAY_MILLISECONDS] });
    expect(result.out).toBe(`${AGAIN}${PASSED_MESSAGE}`);
    expect(result.out).not.toMatch(NOT_PRINTED);
  });

  it.each([['ConnectionClosed'], ['SocketTimeout']])('tries again after the kind %s', async (kind) => {
    const result = await run([prismaError({ kind }), []]);
    expect(result).toMatchObject({ code: EXIT_PASSED, samples: 2 });
  });

  it('does so in the report too', async () => {
    const result = await run([unreachable(), []], { mode: 'report' });
    expect(result).toMatchObject({ code: EXIT_PASSED, samples: 2 });
    expect(result.out).toContain('THE MIGRATIONS STOPPED');
  });

  it('gives up after the second failure, with the diagnostic of the lock reading', async () => {
    const result = await run([unreachable()]);
    expect(result).toMatchObject({ code: EXIT_FAILED, samples: 2, out: '' });
    expect(result.error).toContain('Diagnostic: step lock reading; PrismaClientKnownRequestError code=P2010; DriverAdapterError; kind=DatabaseNotReachable\n');
    expect(result.error).not.toMatch(NOT_PRINTED);
  });
});

describe('the diagnostic line (DEF-243: the step and the error\'s class and code, never its text)', () => {
  it('names the lock reading when that fails after the connection, with what Prisma and the adapter say of it, and does not retry it', async () => {
    const error = prismaError({ kind: 'postgres', code: '42501', originalCode: '42501', message: `permission denied ${FAKE_URL}`, detail: FAKE_URL, hint: FAKE_URL });
    const result = await run([error]);
    expect(result.code).toBe(EXIT_FAILED);
    expect(result.error).toContain('\nDiagnostic: step lock reading; PrismaClientKnownRequestError code=P2010; DriverAdapterError; kind=postgres code=42501\n');
    expect(result.error).not.toMatch(NOT_PRINTED);
    expect(result.connects).toBe(1);
    expect(result.samples).toBe(1);
  });

  it('names the migration history when that fails', async () => {
    const result = await run([[]], { mode: 'report', failed: failure('42703') });
    expect(result.error).toContain('Diagnostic: step migration history; Error code=42703\n');
  });

  it('gives the adapter\'s kind for a network failure, and never the host or the port it carries', () => {
    const text = describeFailure(prismaError({ kind: 'DatabaseNotReachable', host: 'db.invented.example', port: 5432 }));
    expect(text).toBe('PrismaClientKnownRequestError code=P2010; DriverAdapterError; kind=DatabaseNotReachable');
  });

  it('gives the codes of the addresses that failed, each once', () => {
    expect(describeFailure(Object.assign(new AggregateError([failure('ETIMEDOUT'), failure('ETIMEDOUT'), failure('ENETUNREACH')]), { code: 'ETIMEDOUT' }))).toBe(
      'AggregateError code=ETIMEDOUT; Error code=ETIMEDOUT; Error code=ENETUNREACH',
    );
  });

  it('drops a code, a kind or a class name that is not a plain token, so that no text can ride in one', () => {
    const odd = Object.assign(new Error('x'), { code: FAKE_URL, kind: 'db.invented.example', originalCode: 'owner:CHANGE_ME' });
    expect(describeFailure(odd)).toBe('Error');
    class Strange extends Error {}
    Object.defineProperty(Strange, 'name', { value: FAKE_URL });
    expect(describeFailure(new Strange('x'))).toBe('(no class or code)');
    expect(describeFailure(FAKE_URL)).toBe('(no class or code)');
    expect(describeFailure(undefined)).toBe('(no class or code)');
  });

  it('ends on an error that is its own cause', () => {
    const loop: Error & { cause?: unknown } = failure('ECONNRESET');
    loop.cause = loop;
    expect(describeFailure(loop)).toBe('Error code=ECONNRESET');
  });
});
