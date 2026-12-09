import { basename } from 'node:path';

import { test, type BrowserContext, type Request, type TestInfo } from '@playwright/test';

/**
 * DEF-194 cause step (AQP-561, DL-647 (1), DL-665): a write request is sent and its answer is not shown by the page within the wait. This is a passive trace of every non-GET `/api/v1/` request a
 * context makes: the method, the path (with its IDs, which are fixture data), the time it was sent, and then the status and the time of its answer, or the reason it failed, or that it has had no
 * answer. It changes no request, no wait, no time-out, no retry and no assertion, and it never reads a body, a header or a query string (so no price, password or address can be printed).
 * It prints **only when a case did not end as expected**, one line tagged `[AQP-561 writes]`, from an `afterEach` (which runs after a time-out too). The line tells four things apart: no write was sent
 * (a client fault), a write sent and answered late (server load), a write answered but not shown (a client fault), and a write never answered. Kept until DEF-194 closes, then this file and its calls
 * are removed by a one-file PR. // [AQP-561 writes]
 */

const TAG = '[AQP-561 writes]'; // [AQP-561 writes]
/** The most writes one line lists, the latest ones, so that a long case cannot print a page of log. */
const MOST_WRITES = 30; // [AQP-561 writes]

interface WriteRecord { // [AQP-561 writes]
  readonly method: string; // [AQP-561 writes]
  readonly path: string; // [AQP-561 writes]
  readonly sentAt: number; // [AQP-561 writes]
  status?: number; // [AQP-561 writes]
  answeredAt?: number; // [AQP-561 writes]
  failure?: string; // [AQP-561 writes]
} // [AQP-561 writes]

const traces = new Set<WriteRecord[]>(); // [AQP-561 writes]
const traced = new WeakSet<BrowserContext>(); // [AQP-561 writes]

/** The path of a non-GET request to the portal's API, or null for any other request. */
function writePathOf(request: Request): string | null { // [AQP-561 writes]
  const method = request.method(); // [AQP-561 writes]
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null; // [AQP-561 writes]
  const { pathname } = new URL(request.url()); // [AQP-561 writes]
  return pathname.startsWith('/api/v1/') ? pathname : null; // [AQP-561 writes]
} // [AQP-561 writes]

/** Starts the trace of a context's writes (every page of it); a second call for the same context does nothing. */
export function traceWrites(context: BrowserContext): void { // [AQP-561 writes]
  if (traced.has(context)) return; // [AQP-561 writes]
  traced.add(context); // [AQP-561 writes]
  const writes: WriteRecord[] = []; // [AQP-561 writes]
  const pending = new WeakMap<Request, WriteRecord>(); // [AQP-561 writes]
  traces.add(writes); // [AQP-561 writes]
  context.on('request', (request) => { // [AQP-561 writes]
    const path = writePathOf(request); // [AQP-561 writes]
    if (path === null) return; // [AQP-561 writes]
    const record: WriteRecord = { method: request.method(), path, sentAt: Date.now() }; // [AQP-561 writes]
    pending.set(request, record); // [AQP-561 writes]
    writes.push(record); // [AQP-561 writes]
  }); // [AQP-561 writes]
  context.on('response', (response) => { // [AQP-561 writes]
    const record = pending.get(response.request()); // [AQP-561 writes]
    if (record === undefined) return; // [AQP-561 writes]
    record.status = response.status(); // [AQP-561 writes]
    record.answeredAt = Date.now(); // [AQP-561 writes]
  }); // [AQP-561 writes]
  context.on('requestfailed', (request) => { // [AQP-561 writes]
    const record = pending.get(request); // [AQP-561 writes]
    if (record !== undefined) record.failure = request.failure()?.errorText ?? 'unknown'; // [AQP-561 writes]
  }); // [AQP-561 writes]
  context.on('close', () => { // [AQP-561 writes]
    traces.delete(writes); // [AQP-561 writes]
  }); // [AQP-561 writes]
} // [AQP-561 writes]

function describeWrite(record: WriteRecord, now: number): string { // [AQP-561 writes]
  const head = `${record.method} ${record.path} sent=${String(record.sentAt)}`; // [AQP-561 writes]
  if (record.status !== undefined && record.answeredAt !== undefined) return `${head} status=${String(record.status)} answeredAfterMs=${String(record.answeredAt - record.sentAt)}`; // [AQP-561 writes]
  if (record.failure !== undefined) return `${head} failed=${record.failure}`; // [AQP-561 writes]
  return `${head} no answer after ${String(now - record.sentAt)} ms`; // [AQP-561 writes]
} // [AQP-561 writes]

/** Prints the one line of the writes the case made, if the case did not end as expected; a no-op for a case that passed. It never throws. */
export function reportWritesOfFailedCase(testInfo: TestInfo): void { // [AQP-561 writes]
  if (testInfo.status === testInfo.expectedStatus) return; // [AQP-561 writes]
  try { // [AQP-561 writes]
    const now = Date.now(); // [AQP-561 writes]
    const writes = [...traces].flat().sort((a, b) => a.sentAt - b.sentAt).slice(-MOST_WRITES); // [AQP-561 writes]
    const listed = writes.length === 0 ? 'no write was sent' : writes.map((record) => describeWrite(record, now)).join(' | '); // [AQP-561 writes]
    process.stdout.write(`${TAG} ${testInfo.project.name} ${basename(testInfo.file)}:${String(testInfo.line)} attempt=${String(testInfo.retry + 1)} ${String(testInfo.status)} contexts=${String(traces.size)} now=${String(now)} ${listed}${String.fromCharCode(10)}`); // [AQP-561 writes]
  } catch { // [AQP-561 writes]
    // A trace that cannot be printed must never change the result of the case. // [AQP-561 writes]
  } // [AQP-561 writes]
} // [AQP-561 writes]

/**
 * For the cases that use the `page` or `context` of the test: traces the writes of the test's own context and reports them when the case fails. Called once, at the top of a file or of a `describe`.
 * A case with a context of its own (a serial group's) calls `traceWrites(context)` itself, or gets it from `signedOutPage`; the report is the same.
 */
export function traceWritesOfEachCase(): void { // [AQP-561 writes]
  test.beforeEach(({ context }) => { // [AQP-561 writes]
    traceWrites(context); // [AQP-561 writes]
  }); // [AQP-561 writes]
  test.afterEach(({}, testInfo) => { // [AQP-561 writes]
    reportWritesOfFailedCase(testInfo); // [AQP-561 writes]
  }); // [AQP-561 writes]
} // [AQP-561 writes]
