import { describe, expect, it } from 'vitest';

import {
  buildRefusalMessage,
  buildReportMessage,
  DEFAULT_WINDOW_SECONDS,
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
}

/** `samples` are the lock rows of the 1st, 2nd, ... reading; the last one repeats. A sample that is an Error is thrown. */
async function run(
  samples: ReadonlyArray<ReadonlyArray<LockRow> | Error>,
  options: { mode?: 'check' | 'report'; windowSeconds?: number; failed?: string | undefined | Error } = {},
): Promise<Run> {
  let samplesTaken = 0;
  const sleeps: number[] = [];
  let out = '';
  let error = '';
  const database: PreflightDatabase = {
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
      sleep: (milliseconds) => {
        sleeps.push(milliseconds);
        return Promise.resolve();
      },
      output: { out: (text) => (out += text), error: (text) => (error += text) },
    },
  );
  return { code, out, error, sleeps, samples: samplesTaken };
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
