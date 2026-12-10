/**
 * What the E2E watch for Content Security Policy violations (`tests/e2e/support/test.ts`, QLT-01 of #1052, DL-664, DL-674) does with one violation, kept out of the Playwright file so a unit test can read it.
 * A violation is written `directive blocked-address @ document-address`, with each address cut to its origin and path: a query or a fragment can carry a reset token.
 */

/** A `blob:` address is `blob:` and the address of the page that made it (`blob:http://host/<id>`): that address is cut as any other, and anything else (an opaque blob) is cut to `blob:`. */
function blobAddress(inner: string): string {
  try {
    const parsed = new URL(inner);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? `blob:${parsed.origin}${parsed.pathname}` : 'blob:';
  } catch {
    return 'blob:';
  }
}

/** Cuts an address to its origin and path. A word that is not an address (`inline`, `eval`) is kept as it is. An address with no origin (`data:`, `about:`) is cut to its scheme, because its path is its content. */
export function withoutQuery(address: string): string {
  try {
    const parsed = new URL(address);
    if (parsed.protocol === 'blob:') return blobAddress(parsed.pathname);
    return parsed.origin === 'null' ? parsed.protocol : `${parsed.origin}${parsed.pathname}`;
  } catch {
    return address;
  }
}

/** One violation as it is recorded and printed. */
export function describeViolation(directive: string, blocked: string, document: string): string {
  return `${directive} ${withoutQuery(blocked)} @ ${withoutQuery(document)}`;
}

/** The directive a recorded violation names: its first word. */
export function directiveOf(entry: string): string {
  return entry.split(' ')[0] ?? '';
}

/**
 * Judges a test's violations against the directives it said it expects (`expectCspViolations`; none by default). Returns what is wrong, one sentence each, or an empty list:
 * a violation of a directive the test did not expect, and an expected directive that was never reported (a control that sees nothing proves nothing). A report `held` from outside any test
 * is named as a problem of its own and is NOT counted as seen: it cannot make a control pass, and it fails whichever test is handed it.
 */
export function judgeViolations(recorded: ReadonlyArray<string>, expected: ReadonlyArray<string>, held: ReadonlyArray<string> = []): string[] {
  const problems: string[] = [];
  if (held.length > 0) problems.push(`the test was handed Content Security Policy violations that were held from outside any test (a page of a beforeAll, or one still reporting after an earlier test), so they are not its own and cannot meet what it expects: ${held.join('; ')}`);
  const unexpected = recorded.filter((entry) => !expected.includes(directiveOf(entry)));
  if (unexpected.length > 0) problems.push(`the page reported Content Security Policy violations the test did not expect: ${unexpected.join('; ')}`);
  const seen = new Set(recorded.map(directiveOf));
  const missing = expected.filter((directive) => !seen.has(directive));
  if (missing.length > 0) problems.push(`the test expected a violation of ${missing.join(', ')} and none was reported, so the policy or the watch is not doing its work`);
  return problems;
}

/**
 * One test's record of violations. Reports come in from the page until the test is judged: `close()` returns what was recorded so far and ends the record. A report that comes in after
 * that is handed to `onLate` (the run prints it) and is never part of a verdict, so a late report cannot make a test pass on one run and fail on the next.
 */
export class ViolationLog {
  private readonly entries: string[] = [];
  private readonly heldEntries: string[] = [];
  private closed = false;
  private readonly onLate: (entry: string) => void;

  constructor(onLate: (entry: string) => void) {
    this.onLate = onLate;
  }

  /** A report of the test's own: it counts towards the verdict. */
  record(entry: string): void {
    if (this.closed) this.onLate(entry);
    else this.entries.push(entry);
  }

  /** A report held from outside any test (see `ViolationSink`): it is marked, named by the verdict, and never counts towards an expected directive. */
  recordHeld(entry: string): void {
    if (this.closed) this.onLate(entry);
    else this.heldEntries.push(entry);
  }

  /** What was held from outside any test and handed to this test. */
  held(): string[] {
    return [...this.heldEntries];
  }

  /** Ends the record and returns the reports of the test's own. */
  close(): string[] {
    this.closed = true;
    return [...this.entries];
  }
}

/** Longest a round trip in one page may take: a page that is closing or hung must not hold the end of the test. */
export const FLUSH_LIMIT_MS = 2000;

/**
 * Runs each round trip (a no-op evaluated in an open page) and waits for all of them, so a report the page sent before its round trip is answered has arrived. A failing or slow round trip
 * (the page closed meanwhile) is ignored after `limitMs`; it never throws. This narrows the window for a late report; it does not promise to close it (see `ViolationLog`).
 */
export async function flushReports(roundTrips: ReadonlyArray<() => Promise<unknown>>, limitMs: number = FLUSH_LIMIT_MS): Promise<void> {
  await Promise.all(
    roundTrips.map(async (roundTrip) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const limit = new Promise<void>((done) => {
        timer = setTimeout(done, limitMs);
      });
      try {
        await Promise.race([roundTrip().then(() => undefined, () => undefined), limit]);
      } finally {
        clearTimeout(timer);
      }
    }),
  );
}

/**
 * Where the reports of every context of a worker go (QLT-1085-01, #1086). A worker runs one test at a time. `begin()` starts the record of the test that is about to run and `end()` stops it;
 * `reporter()` is called when a context is made, and gives that context its way in:
 * - a context made while a test is running (the one Playwright makes for it, one it makes itself) belongs to that test: its reports always go to that test's record. After the verdict they
 *   are late, printed and never counted (see `ViolationLog`);
 * - a context made outside a test (a `beforeAll`) belongs to the group: its reports go to the test that is running, and a report that comes while no test is running (a page of a `beforeAll`
 *   that loads before the first test, or one that is still reporting after the last test of the group) is held and given to the NEXT test of the worker, MARKED as held: the test is judged with it
 *   (it fails, naming the entry as held from outside any test, because nothing says whose it is) and it never counts towards a directive the test expects.
 *   A report held when the worker ends has no test left to judge it: `takeHeld()` hands it over to be printed, and it never fails a run.
 */
export class ViolationSink {
  private current: ViolationLog | undefined;
  private held: string[] = [];

  /** Starts the record of the next test, which begins with whatever was held since the last one. */
  begin(onLate: (entry: string) => void): ViolationLog {
    const log = new ViolationLog(onLate);
    for (const entry of this.held) log.recordHeld(entry);
    this.held = [];
    this.current = log;
    return log;
  }

  /** Stops the record of the running test. */
  end(): void {
    this.current = undefined;
  }

  /** The way in for one new context, decided by whether a test is running now. */
  reporter(): (entry: string) => void {
    const owner = this.current;
    return (entry) => {
      const target = owner ?? this.current;
      if (target === undefined) this.held.push(entry);
      else target.record(entry);
    };
  }

  /** What is held with no test left to judge it. */
  takeHeld(): string[] {
    const held = this.held;
    this.held = [];
    return held;
  }
}
