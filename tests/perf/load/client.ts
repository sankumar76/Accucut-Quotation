import { performance } from 'node:perf_hooks';

import { z } from 'zod';

import { signIn } from '../../../scripts/lib/js-budget-http';

/**
 * The small HTTP client of the load script (STORY-10.09 AC-1, AC-10; test strategy 8.1 and 8.2). It uses `fetch` only, signs a person in the way the sign-in page does (the two calls of
 * `scripts/lib/js-budget-http.ts`), keeps the session cookie, sends the portal's own `Origin` with every call (a state-changing call from anywhere else is refused, CSRF), and times a
 * request as the client sees it: from just before `fetch` until the whole body has been read, which includes all the server's time. Nothing here prints a password or a cookie.
 */

/** A request that takes longer than this is a timeout, and counts as an error (NFR-011: no error and no timeout). */
export const REQUEST_TIMEOUT_MS = 30_000;

export type Failure = 'timeout' | 'network';

/** What came back, or what went wrong. `status` is 0 when the portal did not answer. */
export interface Reply {
  readonly status: number;
  /** Round trip in milliseconds. */
  readonly ms: number;
  /** The decoded size of the body (the body as the page code reads it, after the transport's compression is undone). */
  readonly bytes: number;
  readonly body: string;
  /** `performance.now()` at the moment the request left. */
  readonly startedAt: number;
  readonly failure?: Failure;
}

/** One signed-in person. The cookie changes when the portal sends a new one (a password change does). */
export interface Session {
  readonly baseUrl: string;
  readonly label: string;
  cookies: Map<string, string>;
}

function cookieHeader(cookies: ReadonlyMap<string, string>): string {
  return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
}

function parseCookieHeader(header: string): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const part of header.split(';')) {
    const at = part.indexOf('=');
    if (at > 0) cookies.set(part.slice(0, at).trim(), part.slice(at + 1).trim());
  }
  return cookies;
}

function keepNewCookies(session: Session, response: Response): void {
  for (const line of response.headers.getSetCookie()) {
    const pair = line.split(';')[0] ?? '';
    const at = pair.indexOf('=');
    if (at > 0) session.cookies.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
  }
}

/** Signs in and returns the session. The message of a failure names the step and the status, never a credential (`signIn`). */
export async function openSession(baseUrl: string, label: string, email: string, password: string): Promise<Session> {
  return { baseUrl, label, cookies: parseCookieHeader(await signIn(baseUrl, { email, password })) };
}

export interface CallOptions {
  /** A JSON body, for a call that sends one. */
  readonly json?: unknown;
  /** A multipart body (a picture). The content type, with its boundary, is set by `fetch`. */
  readonly form?: FormData;
}

/** One timed call. Never throws: a network failure or a timeout comes back as `status` 0 with the `failure`. */
export async function call(session: Session, method: string, path: string, options: CallOptions = {}): Promise<Reply> {
  const headers: Record<string, string> = { cookie: cookieHeader(session.cookies), origin: session.baseUrl, accept: path.startsWith('/api/') ? 'application/json' : 'text/html' };
  if (options.json !== undefined) headers['content-type'] = 'application/json';
  const init: RequestInit = { method, headers, redirect: 'manual', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
  if (options.json !== undefined) init.body = JSON.stringify(options.json);
  if (options.form !== undefined) init.body = options.form;
  const startedAt = performance.now();
  try {
    const response = await fetch(`${session.baseUrl}${path}`, init);
    const buffer = await response.arrayBuffer();
    const ms = performance.now() - startedAt;
    keepNewCookies(session, response);
    return { status: response.status, ms, bytes: buffer.byteLength, body: new TextDecoder().decode(buffer), startedAt };
  } catch (error) {
    const timedOut = error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return { status: 0, ms: performance.now() - startedAt, bytes: 0, body: '', startedAt, failure: timedOut ? 'timeout' : 'network' };
  }
}

/** The JSON of a reply, or `undefined` when the body is not JSON. */
export function jsonOf(reply: Reply): unknown {
  try {
    return JSON.parse(reply.body);
  } catch {
    return undefined;
  }
}

const PROBLEM_CODE = /^[A-Z][A-Z0-9_]{2,59}$/;

/** The `code` of a problem answer (for example `VALIDATION_FAILED`): a fixed identifier of the refusal, never a value. Undefined for any other body. */
export function problemCodeOf(reply: Reply): string | undefined {
  const body = jsonOf(reply);
  if (typeof body !== 'object' || body === null || !('code' in body) || typeof body.code !== 'string') return undefined;
  return PROBLEM_CODE.test(body.code) ? body.code : undefined;
}

/**
 * A status that is not the one expected, as a message that names the call, the status and the refusal's code, and holds no body (a body may carry a value). `detail` is more lines that the caller
 * has made from IDs only (`describeBlockedNodes`), added under the first.
 */
export class UnexpectedReply extends Error {
  constructor(what: string, status: number, expected: number, code?: string, detail?: string) {
    super(`${what} answered HTTP ${status}${code === undefined ? '' : ` (${code})`}, expected ${expected}${detail === undefined ? '' : `\n${detail}`}`);
    this.name = 'UnexpectedReply';
  }
}

/** One part that a refused Calculate names (422 `CALCULATE_BLOCKED`): its ID, its Sl. No and the IDs of its missing fields. Nothing else of the answer is kept. */
export interface BlockedNode {
  readonly nodeId: string;
  readonly slNo: string;
  readonly fieldIds: ReadonlyArray<string>;
}

const UUID_TEXT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SL_NO_TEXT = /^\d{1,5}(\.\d{1,5}){0,9}$/;

/**
 * Only IDs and Sl. Nos are let through, each by its shape, and the object schema drops every other key: the answer also carries each part's name and each field's label, which are never read
 * (the job log is public, NFR-002). A body with anything else in those places is not read at all.
 */
const blockedBody = z.object({
  parts: z.array(z.object({ nodeId: z.string().regex(UUID_TEXT), slNo: z.string().regex(SL_NO_TEXT), fields: z.array(z.object({ fieldId: z.string().regex(UUID_TEXT) })) })),
});

/** The parts named by a `CALCULATE_BLOCKED` answer, as IDs only; undefined for a body that is not that shape. */
export function blockedNodesOf(reply: Reply): ReadonlyArray<BlockedNode> | undefined {
  const parsed = blockedBody.safeParse(jsonOf(reply));
  if (!parsed.success) return undefined;
  return parsed.data.parts.map((part) => ({ nodeId: part.nodeId, slNo: part.slNo, fieldIds: part.fields.map((field) => field.fieldId) }));
}

const SHOWN_NODES = 10;
const SHOWN_FIELDS_PER_NODE = 6;
const SHOWN_FIELD_TOTALS = 10;

const countsText = (counts: ReadonlyMap<string, number>, limit: number, separator: string): string =>
  [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => `${name}${separator}${count}`)
    .join(', ');

/**
 * The blocking nodes of a refused Calculate as lines for the failure message: how many, by kind (`kinds` is the run's own record of each row's kind, by ID), which fields block how many rows, and the first
 * few rows with their fields. IDs, Sl. Nos and kinds only. A long list is cut, and the line says how much was left out.
 */
export function describeBlockedNodes(nodes: ReadonlyArray<BlockedNode>, kinds: ReadonlyMap<string, string> = new Map()): string {
  const byKind = new Map<string, number>();
  const byField = new Map<string, number>();
  for (const node of nodes) {
    const kind = kinds.get(node.nodeId) ?? 'unknown';
    byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
    for (const fieldId of node.fieldIds) byField.set(fieldId, (byField.get(fieldId) ?? 0) + 1);
  }
  const lines = [`${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'} blocked`, `  by kind: ${countsText(byKind, byKind.size, ' ')}`, `  by field: ${countsText(byField, SHOWN_FIELD_TOTALS, ' x')}`];
  for (const node of nodes.slice(0, SHOWN_NODES)) {
    const left = node.fieldIds.length - SHOWN_FIELDS_PER_NODE;
    lines.push(`  slNo ${node.slNo} (${kinds.get(node.nodeId) ?? 'unknown'}) ${node.nodeId}: ${node.fieldIds.slice(0, SHOWN_FIELDS_PER_NODE).join(', ')}${left > 0 ? `, and ${left} more fields` : ''}`);
  }
  if (nodes.length > SHOWN_NODES) lines.push(`  and ${nodes.length - SHOWN_NODES} more nodes`);
  return lines.join('\n');
}

/** Calls and demands the expected status. Used by the set-up, where a wrong answer means the data is not what the run needs. */
export async function mustCall(session: Session, what: string, method: string, path: string, expected: number, options: CallOptions = {}): Promise<Reply> {
  const reply = await call(session, method, path, options);
  if (reply.status !== expected) throw new UnexpectedReply(what, reply.status, expected, problemCodeOf(reply));
  return reply;
}
