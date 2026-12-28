/**
 * The pre-flight that runs right before `prisma migrate deploy` (ADR-025 Decisions 3 and 4; DEF-239; AQP-667), as pure logic over two injected
 * functions (read the lock holders now, read the failed migration), so every message and every exit code is unit tested without a database.
 * `scripts/migrate-preflight.ts` supplies the real database and the real clock.
 *
 * What it does. A migration that needs `ACCESS EXCLUSIVE` on a table waits for every other session that holds any lock on that table, and so does every
 * statement queued behind it. A session left `idle in transaction` (DEF-239: a web query screen that never sent its `ROLLBACK`) therefore stalls the
 * deploy, and on the hosted target the live portal as well. The pre-flight samples the granted table locks of other sessions once a second. If a sample
 * is empty it passes at once. If the same session in the same transaction is there in every sample for the whole window (10 s), it refuses (exit 3),
 * names the session, and has changed nothing.
 *
 * Why it samples and does not read `state` or `xact_start`. Those columns are blank for a session of another role unless the reader holds
 * `pg_read_all_stats`, and the owner role does not (and must not be given it: ADR-025 option M3). `pid`, the role and the application name are visible,
 * and so are all rows of `pg_locks`, so "the same transaction held its locks for the whole window" is read from what the owner may see.
 *
 * It waits for the connection (DEF-243). On the hosted target the pre-flight is the first thing to run in a fresh pre-deploy container, where the private
 * network may not answer yet. A failure of the network is tried again for a few seconds, and the first reading of the locks once more; any other failure is
 * not. When it gives up, or a reading fails, one more line names the step and the error's class and code, never its text.
 *
 * It only reads. It never ends a session, never runs `migrate resolve`, and never prints query text or a value: only a pid, a role, an application
 * name and table names, each stripped of control characters (the application name is chosen by whoever connected).
 */

/** Exit code: nothing is in the way (or the report was printed). */
export const EXIT_PASSED = 0;
/** Exit code: the database could not be read, or the command line was wrong. Nothing was changed. */
export const EXIT_FAILED = 1;
/** Exit code: a session is in the way. Nothing was changed. */
export const EXIT_REFUSED = 3;

/** How long the same session must hold its locks before the pre-flight refuses (ADR-025 Decision 3). */
export const DEFAULT_WINDOW_SECONDS = 10;
export const SAMPLE_INTERVAL_MILLISECONDS = 1_000;
/** How long the connection is waited for, counted from the first attempt. One attempt that is running when it ends may add its own connect timeout. */
export const CONNECT_RETRY_BUDGET_MILLISECONDS = 12_000;
export const CONNECT_RETRY_DELAY_MILLISECONDS = 1_000;
/** The longest window the command line accepts. The option exists for the tests; an operator never needs it. */
const MAXIMUM_WINDOW_SECONDS = 60;

/** One granted table lock of another session, as read from `pg_locks` joined to `pg_stat_activity`. */
export interface LockRow {
  readonly pid: number;
  /** `pg_locks.virtualtransaction`: changes with every transaction of the session, so "the same one" means one unbroken transaction. */
  readonly virtualTransaction: string;
  readonly role: string | null;
  readonly applicationName: string | null;
  readonly tableName: string;
}

/** One session and what it holds. */
export interface HoldingSession {
  readonly pid: number;
  readonly virtualTransaction: string;
  readonly role: string;
  readonly applicationName: string;
  readonly tables: ReadonlyArray<string>;
}

export interface PreflightDatabase {
  /** Opens one connection with the settings of the readings and closes it. Fails with the driver's own error. */
  connect(): Promise<void>;
  /** The table locks that other client sessions hold now (own pid and background workers left out). */
  sampleLocks(): Promise<ReadonlyArray<LockRow>>;
  /** The newest migration that was started and neither finished nor marked rolled back, or `undefined` when there is none (or no history table yet). */
  failedMigration(): Promise<string | undefined>;
}

export interface PreflightOutput {
  /** Printed text of a normal result (a pass, the report). */
  readonly out: (text: string) => void;
  /** Printed text of a refusal or a failure, where Prisma writes its own errors. */
  readonly error: (text: string) => void;
}

export interface PreflightDependencies {
  readonly database: PreflightDatabase;
  readonly sleep: (milliseconds: number) => Promise<void>;
  /** A clock in milliseconds; only differences are used. */
  readonly now: () => number;
  readonly output: PreflightOutput;
}

export interface PreflightOptions {
  readonly mode: 'check' | 'report';
  readonly windowSeconds: number;
}

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;
const SHOWN_LENGTH = 63;

/** Text that a stranger chose (an application name) or the database holds, made safe to print: control characters (a terminal escape, a line break) become `?`, and the length is bounded. */
export function printable(text: string | null | undefined, fallback = '(unknown)'): string {
  if (text === null || text === undefined || text === '') return fallback;
  return text.replace(CONTROL_CHARACTERS, '?').slice(0, SHOWN_LENGTH);
}

function sessionKey(session: { readonly pid: number; readonly virtualTransaction: string }): string {
  return `${session.pid}/${session.virtualTransaction}`;
}

/** The rows of one sample, grouped into sessions: one per pid and transaction, its tables sorted and without repeats. In pid order. */
export function sessionsOf(rows: ReadonlyArray<LockRow>): HoldingSession[] {
  const byKey = new Map<string, { row: LockRow; tables: Set<string> }>();
  for (const row of rows) {
    const key = sessionKey(row);
    const entry = byKey.get(key) ?? { row, tables: new Set<string>() };
    entry.tables.add(printable(row.tableName, '(unnamed table)'));
    byKey.set(key, entry);
  }
  return [...byKey.values()]
    .map(({ row, tables }) => ({
      pid: row.pid,
      virtualTransaction: row.virtualTransaction,
      role: printable(row.role),
      applicationName: printable(row.applicationName, ''),
      tables: [...tables].sort(),
    }))
    .sort((a, b) => a.pid - b.pid || a.virtualTransaction.localeCompare(b.virtualTransaction));
}

/** The sessions of `current` that were also in `previous`: the same pid in the same transaction. The tables are the latest ones. */
export function stillHolding(previous: ReadonlyArray<HoldingSession>, current: ReadonlyArray<HoldingSession>): HoldingSession[] {
  const before = new Set(previous.map(sessionKey));
  return current.filter((session) => before.has(sessionKey(session)));
}

function sessionLine(session: HoldingSession): string {
  return `  pid ${session.pid}   role ${session.role}   application "${session.applicationName}"   tables: ${session.tables.join(', ')}`;
}

/** Decision 3's refusal text. `sessions` is never empty. */
export function buildRefusalMessage(sessions: ReadonlyArray<HoldingSession>, windowSeconds: number = DEFAULT_WINDOW_SECONDS): string {
  const subject = sessions.length === 1 ? 'Another database session has' : 'Other database sessions have';
  const pronoun = sessions.length === 1 ? 'it' : 'them';
  return [
    'MIGRATIONS NOT STARTED. Nothing was changed.',
    `${subject} kept a transaction open for at least ${windowSeconds} seconds while holding locks, and a migration would have to wait for ${pronoun}:`,
    ...sessions.map(sessionLine),
    'What to do: find who opened it. Most often it is a query screen or psql left inside a transaction, or a backup that is running.',
    'Ask them to finish it (COMMIT or ROLLBACK, or close the tool). If no one owns it, the database administrator ends it with',
    ...sessions.map((session) => `  SELECT pg_terminate_backend(${session.pid});`),
    'Then run the update again. (ADR-025)',
    '',
  ].join('\n');
}

/** Decision 4's report text, printed after Prisma's own error. `failedMigration` is the name Prisma left unfinished, or `undefined`. */
export function buildReportMessage(failedMigration: string | undefined, sessions: ReadonlyArray<HoldingSession>): string {
  const stopped =
    failedMigration === undefined
      ? 'THE MIGRATIONS STOPPED. No unfinished migration is recorded in _prisma_migrations, so the stop came before a file started (for example the database could not be reached).'
      : `THE MIGRATIONS STOPPED at ${printable(failedMigration)}.`;
  const holding =
    sessions.length === 0 ? ['Sessions holding locks now: none'] : ['Sessions holding locks now:', ...sessions.map(sessionLine)];
  const next =
    failedMigration === undefined
      ? 'Next: if a session is listed, end it as above, then run the update again. If none is listed, read the log above for the cause.'
      : [
          'Next: if a session is listed, end it as above. Then clear the failed mark (prisma migrate resolve --rolled-back ' + printable(failedMigration) + ';',
          'on the Windows server, follow the README section "If an update stopped during the migrations (P3009)", Way B) and run the update again.',
          'If no session is listed, find the failing statement on a copy of the database (same README section).',
        ].join('\n');
  return [
    stopped,
    'If Prisma\'s message is "current transaction is aborted, commands ignored until end of transaction block", the real cause is hidden (DEF-163).',
    'Two causes are common: a lock wait longer than 5 seconds, or a statement that failed.',
    ...holding,
    'Every migration file since DEF-163 runs in one transaction, so nothing of this file was kept.',
    next,
    '',
  ].join('\n');
}

export const PASSED_MESSAGE = 'migrate-preflight: no other session holds a table lock; the migrations may start.\n';

const CANNOT_READ_MESSAGE = [
  'MIGRATIONS NOT STARTED. Nothing was changed.',
  'The pre-flight could not connect to the database or read its sessions. Check MIGRATE_DATABASE_URL and that PostgreSQL is running, then run the update again.',
  '',
].join('\n');

const CANNOT_REPORT_MESSAGE = [
  'THE REPORT COULD NOT BE MADE: the database could not be read after the stop.',
  'Check MIGRATE_DATABASE_URL and that PostgreSQL is running. Prisma\'s message above is all there is.',
  '',
].join('\n');

/**
 * The first reading, taken again once, after one interval, when the network is what failed: the connection just answered, and a reading changes nothing
 * (DEF-243, QLT-05).
 */
async function firstReading({ database, sleep, output }: PreflightDependencies): Promise<ReadonlyArray<LockRow>> {
  try {
    return await database.sampleLocks();
  } catch (error) {
    if (!isNetworkFailure(error)) throw error;
    await sleep(CONNECT_RETRY_DELAY_MILLISECONDS);
    const rows = await database.sampleLocks();
    output.out(`migrate-preflight: the first reading of the locks was tried again after: ${describeFailure(error)}\n`);
    return rows;
  }
}

/**
 * The sessions the report lists: those in both of two readings, one interval apart (QLT-04). On the hosted target the old release serves during the
 * step, so one reading can catch its own pool inside a short statement, and the report's advice is to end what it lists. An empty first reading ends
 * it at once.
 */
async function sessionsHoldingNow(dependencies: PreflightDependencies): Promise<HoldingSession[]> {
  const { database, sleep } = dependencies;
  const first = sessionsOf(await firstReading(dependencies));
  if (first.length === 0) return first;
  await sleep(SAMPLE_INTERVAL_MILLISECONDS);
  return stillHolding(first, sessionsOf(await database.sampleLocks()));
}

/** Failures of the network itself, as Node names them. The name may not resolve, or nothing may listen or answer, for the first seconds of a container. */
const TRANSIENT_NETWORK_CODES: ReadonlySet<string> = new Set([
  'ENOTFOUND',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'EADDRNOTAVAIL',
]);

/** The messages of `pg` for a connection that failed without a code, and the code we give them. The message is compared, never printed. */
const PG_MESSAGE_CODES: ReadonlyMap<string, string> = new Map([
  ['timeout expired', 'CONNECT_TIMEOUT'],
  ['Connection terminated due to connection timeout', 'CONNECT_TIMEOUT'],
  ['Connection terminated unexpectedly', 'CONNECTION_CLOSED'],
]);

/** The same failures as Prisma's adapter names them: it replaces the Node code of a reading by its own kind. */
const TRANSIENT_ADAPTER_KINDS: ReadonlySet<string> = new Set(['DatabaseNotReachable', 'ConnectionClosed', 'SocketTimeout']);

/** What a part of an error may hold to be printed: a plain token, so that no sentence, host, URL or password phrase can pass. */
const CLASS_NAME = /^[A-Z][A-Za-z0-9]{0,59}$/;
const ERROR_CODE = /^[A-Z0-9_]{2,40}$/;
const ADAPTER_KIND = /^[A-Za-z]{3,40}$/;
/** How far the causes of an error are followed. Prisma's are three deep. */
const MAXIMUM_CAUSE_DEPTH = 5;

function tokenOf(value: unknown, shape: RegExp): string | undefined {
  return typeof value === 'string' && shape.test(value) ? value : undefined;
}

interface ErrorFacts {
  readonly className: string | undefined;
  readonly code: string | undefined;
  readonly kind: string | undefined;
}

/**
 * The safe facts of an error and of what caused it, outermost first: the class name, the code and the adapter's kind. Reads `originalCode` (the SQLSTATE that
 * Prisma's adapter keeps), `errors` (every address of a name that failed), `meta.driverAdapterError` (where Prisma puts the adapter's error) and `cause`.
 */
function factsOf(error: unknown, depth = 0, seen = new Set<unknown>()): ErrorFacts[] {
  if (typeof error !== 'object' || error === null || depth > MAXIMUM_CAUSE_DEPTH || seen.has(error)) return [];
  seen.add(error);
  const fields = error as { code?: unknown; originalCode?: unknown; kind?: unknown; message?: unknown; cause?: unknown; errors?: unknown; meta?: unknown };
  const className = tokenOf(error.constructor?.name, CLASS_NAME);
  const own: ErrorFacts = {
    className: className === 'Object' ? undefined : className,
    code: tokenOf(fields.originalCode, ERROR_CODE) ?? tokenOf(fields.code, ERROR_CODE) ?? (typeof fields.message === 'string' ? PG_MESSAGE_CODES.get(fields.message) : undefined),
    kind: tokenOf(fields.kind, ADAPTER_KIND),
  };
  const causes = [
    ...(Array.isArray(fields.errors) ? fields.errors : []),
    (fields.meta as { driverAdapterError?: unknown } | null | undefined)?.driverAdapterError,
    fields.cause,
  ];
  return [own, ...causes.flatMap((cause) => factsOf(cause, depth + 1, seen))];
}

/** The class and code of an error and of its causes, and nothing of its message, host or connection string. */
export function describeFailure(error: unknown): string {
  const parts = factsOf(error)
    .map(({ className, code, kind }) => {
      const words = [className, code === undefined ? undefined : `code=${code}`].filter((word) => word !== undefined).join(' ');
      return [kind === undefined ? undefined : `kind=${kind}`, words === '' ? undefined : words].filter((word) => word !== undefined).join(' ');
    })
    .filter((part) => part !== '');
  return [...new Set(parts)].join('; ') || '(no class or code)';
}

function isNetworkFailure(error: unknown): boolean {
  return factsOf(error).some(
    ({ code, kind }) =>
      (code !== undefined && (TRANSIENT_NETWORK_CODES.has(code) || code === 'CONNECT_TIMEOUT' || code === 'CONNECTION_CLOSED')) ||
      (kind !== undefined && TRANSIENT_ADAPTER_KINDS.has(kind)),
  );
}

type Connection =
  | { readonly connected: true; readonly attempts: number; readonly waitedMilliseconds: number; readonly firstCode: string }
  | { readonly connected: false; readonly attempts: number; readonly error: unknown };

/** Connects, and tries again while the network is what fails and the budget lasts (DEF-243). */
async function connectWithRetry({ database, sleep, now }: PreflightDependencies): Promise<Connection> {
  const started = now();
  let firstCode = '';
  for (let attempts = 1; ; attempts += 1) {
    try {
      await database.connect();
      return { connected: true, attempts, waitedMilliseconds: now() - started, firstCode };
    } catch (error) {
      if (attempts === 1) firstCode = factsOf(error).find(({ code }) => code !== undefined)?.code ?? '';
      if (!isNetworkFailure(error) || now() - started + CONNECT_RETRY_DELAY_MILLISECONDS >= CONNECT_RETRY_BUDGET_MILLISECONDS) {
        return { connected: false, attempts, error };
      }
      await sleep(CONNECT_RETRY_DELAY_MILLISECONDS);
    }
  }
}

/** The whole pre-flight. Returns the exit code; never throws for a database problem. */
export async function runPreflight(options: PreflightOptions, dependencies: PreflightDependencies): Promise<number> {
  const { database, sleep, output } = dependencies;
  const headline = options.mode === 'report' ? CANNOT_REPORT_MESSAGE : CANNOT_READ_MESSAGE;
  let step: 'lock reading' | 'migration history' = 'lock reading';
  try {
    const connection = await connectWithRetry(dependencies);
    if (!connection.connected) {
      output.error(`${headline}Diagnostic: step connect, attempts ${connection.attempts}; ${describeFailure(connection.error)}\n`);
      return EXIT_FAILED;
    }
    if (connection.attempts > 1) {
      const seconds = Math.round(connection.waitedMilliseconds / 1_000);
      const first = connection.firstCode === '' ? '' : ` The first attempt failed with code ${connection.firstCode}.`;
      output.out(`migrate-preflight: the database answered on attempt ${connection.attempts}, after about ${seconds} s.${first}\n`);
    }

    if (options.mode === 'report') {
      const sessions = await sessionsHoldingNow(dependencies);
      step = 'migration history';
      output.out(buildReportMessage(await database.failedMigration(), sessions));
      return EXIT_PASSED;
    }

    let candidates = sessionsOf(await firstReading(dependencies));
    for (let second = 0; candidates.length > 0 && second < options.windowSeconds; second += 1) {
      await sleep(SAMPLE_INTERVAL_MILLISECONDS);
      candidates = stillHolding(candidates, sessionsOf(await database.sampleLocks()));
    }
    if (candidates.length === 0) {
      output.out(PASSED_MESSAGE);
      return EXIT_PASSED;
    }
    output.error(buildRefusalMessage(candidates, options.windowSeconds));
    return EXIT_REFUSED;
  } catch (error) {
    // Never the driver's text: it can carry the connection string. The step, the class and the code are what the operator gets (DEF-243).
    output.error(`${headline}Diagnostic: step ${step}; ${describeFailure(error)}\n`);
    return EXIT_FAILED;
  }
}

export const USAGE = 'Usage: migrate-preflight [--report]\n';

export type ParsedArguments =
  | { readonly ok: true; readonly options: PreflightOptions }
  | { readonly ok: false; readonly message: string };

/**
 * `--report` takes two samples one interval apart (after a failed deploy) and lists the sessions that are in both.
 * `--window-seconds=<1 to 60>` shortens or lengthens the check's wait; it is for the tests, and the default (10) is what both targets run.
 */
export function parseArguments(argv: ReadonlyArray<string>): ParsedArguments {
  let mode: PreflightOptions['mode'] = 'check';
  let windowSeconds = DEFAULT_WINDOW_SECONDS;
  for (const argument of argv) {
    const window = /^--window-seconds=(\d{1,3})$/.exec(argument);
    if (argument === '--report') {
      mode = 'report';
    } else if (window !== null) {
      windowSeconds = Number(window[1]);
      if (windowSeconds < 1 || windowSeconds > MAXIMUM_WINDOW_SECONDS) {
        return { ok: false, message: `--window-seconds must be from 1 to ${MAXIMUM_WINDOW_SECONDS}.\n${USAGE}` };
      }
    } else {
      return { ok: false, message: `Unknown argument.\n${USAGE}` };
    }
  }
  return { ok: true, options: { mode, windowSeconds } };
}
