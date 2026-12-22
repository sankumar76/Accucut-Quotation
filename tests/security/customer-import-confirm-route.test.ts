import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConflictError, ExportBusyError, ForbiddenError, UnauthorizedError } from '@/lib/errors';
import { CUSTOMER_IMPORT_TOKEN_HEADER } from '@/lib/masters/customer-import-token';
import type { AuthenticatedUser } from '@/server/auth/session';
import { stepUpThrottleKey } from '@/server/auth/throttle-key';
import type { CustomerImportConfirmer } from '@/server/services/customer-import-confirm-service';
import { createStepUpService, type StepUpService } from '@/server/services/step-up-service';

import { defined } from '../support/defined';
import { createCountingHasher, createFakeThrottleRepository, createFakeUserRepository, type FakeThrottleRepository, type FakeUserRepository } from '../support/fake-auth-repositories';

/**
 * STORY-14.03 AC-2 (AQP-613; DL-739; sizing r7 3.6.1; ADR-023 decision 3; risks R-C4-5, R-C4-11): the confirm route's order of refusal, through the real `withRoute`, the real step-up service over fake people, and
 * a request body that arrives **in two chunks** so the test can see when the rest of it is read. The order is: signed out (401), not an Admin (403, nothing of the body read), a body that does not begin with the
 * `password` part (400 `MALFORMED_UPLOAD`, no attempt counted), the password (422 or 429, **the rest of the body never taken from the connection**), and only then the rest of the body, the platform's parser and the
 * confirm itself. Every password, name and token here is invented.
 */

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  holder: { stepUp: null as unknown, confirmer: null as unknown },
}));

vi.mock('@/server/auth/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/logger', () => ({ logger: { debug: mocks.debug, info: mocks.info, warn: mocks.warn, error: mocks.error } }));
vi.mock('@/server/composition', () => ({ getStepUpService: () => mocks.holder.stepUp, getCustomerImportConfirmer: () => mocks.holder.confirmer }));

const { POST } = await import('@/app/api/v1/customers/import/confirm/route');

const APP_ORIGIN = 'https://portal.example.test';
const URL_OF_ROUTE = `${APP_ORIGIN}/api/v1/customers/import/confirm`;
const KEY_SECRET = 'invented-throttle-key-material';
const RIGHT = ['Tn4#vLm8', 'Qz', 'right'].join('@');
const WRONG = ['Not', 'the', 'right', '1!'].join('-');
const TOKEN = ['invented', 'token', 'value'].join('.');
const FILE_BYTES = new TextEncoder().encode('PK invented workbook bytes');
const BOUNDARY = '----invented-boundary-0123456789';
const ACKNOWLEDGED = JSON.stringify({ clearedFields: 2, removedNumbers: 3 });

let users: FakeUserRepository;
let throttles: FakeThrottleRepository;
let stepUp: StepUpService;
let adminId: string;
let user: AuthenticatedUser;
const confirm = vi.fn();

const RESULT = {
  version: 2,
  replayed: false,
  previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
  fileName: 'example.xlsx',
  previewed: { toAdd: 1, toUpdate: 0, restored: 0, noChange: 0, problemRows: 0, clearedFields: 0, removedNumbers: 0 },
  applied: { added: 1, updated: 0, restored: 0, noChange: 0, skipped: 0, clearedFields: 0, removedNumbers: 0, rowsWithWarnings: 0 },
  added: [{ excelRow: 2, shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd' }],
  restored: [],
  skipped: [],
  warnings: [],
};

beforeEach(() => {
  for (const spy of [mocks.requireUser, mocks.debug, mocks.info, mocks.warn, mocks.error, confirm]) spy.mockReset();
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  users = createFakeUserRepository([{ name: 'Invented Admin', email: 'invented.admin@example.test', passwordHash: `hash:${RIGHT}`, role: 'ADMIN', mustChangePassword: false }]);
  throttles = createFakeThrottleRepository();
  stepUp = createStepUpService({ users, throttles, hasher: createCountingHasher(), clock: { now: () => new Date('2026-12-14T10:00:00.000Z') }, keySecret: KEY_SECRET });
  adminId = defined(users.records[0]).id;
  user = { id: adminId, name: 'Invented Admin', email: 'invented.admin@example.test', role: 'ADMIN', mustChangePassword: false };
  mocks.requireUser.mockResolvedValue(user);
  confirm.mockResolvedValue(RESULT);
  mocks.holder.stepUp = stepUp;
  mocks.holder.confirmer = { confirm } satisfies CustomerImportConfirmer;
});

const encoder = new TextEncoder();
const part = (name: string, value: string | Uint8Array, filename?: string): Uint8Array[] => [
  encoder.encode(`--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"${filename === undefined ? '' : `; filename="${filename}"`}\r\n${filename === undefined ? '' : 'Content-Type: application/octet-stream\r\n'}\r\n`),
  typeof value === 'string' ? encoder.encode(value) : value,
  encoder.encode('\r\n'),
];
const joined = (pieces: ReadonlyArray<Uint8Array>): Uint8Array => {
  const out = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.byteLength, 0));
  let at = 0;
  for (const piece of pieces) {
    out.set(piece, at);
    at += piece.byteLength;
  }
  return out;
};

/** A body of the confirm: the parts in the order given, closed. */
const bodyOf = (...parts: ReadonlyArray<Uint8Array[]>): Uint8Array => joined([...parts.flat(), encoder.encode(`--${BOUNDARY}--\r\n`)]);
const goodBody = (password = RIGHT): Uint8Array => bodyOf(part('password', password), part('acknowledged', ACKNOWLEDGED), part('file', FILE_BYTES, 'example.xlsx'));

interface Streamed {
  readonly request: Request;
  /** How many chunks were taken from the stream, and whether it was cancelled. */
  readonly pulled: () => number;
  readonly cancelled: () => boolean;
}

/** The request, whose body is handed over **one chunk at a time**: the first holds the password part and the opening of the next, the second the rest. */
function streamed(bytes: Uint8Array, options: { readonly headers?: Record<string, string>; readonly firstChunkEndsAfter?: string; readonly declareLength?: boolean } = {}): Streamed {
  const marker = encoder.encode(options.firstChunkEndsAfter ?? `\r\n--${BOUNDARY}\r\n`);
  let split = bytes.byteLength;
  for (let at = 0; at + marker.byteLength <= bytes.byteLength; at += 1) {
    if (marker.every((byte, offset) => bytes[at + offset] === byte)) {
      split = at + marker.byteLength;
      break;
    }
  }
  const chunks = [bytes.subarray(0, split), bytes.subarray(split)].filter((chunk) => chunk.byteLength > 0);
  let pulls = 0;
  let isCancelled = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks[pulls];
      pulls += 1;
      if (next === undefined) controller.close();
      else controller.enqueue(next);
    },
    cancel() {
      isCancelled = true;
    },
    // Nothing is read ahead: a pull is a read someone asked for.
  }, { highWaterMark: 0 });
  const request = new Request(URL_OF_ROUTE, {
    method: 'POST',
    headers: {
      origin: APP_ORIGIN,
      'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
      [CUSTOMER_IMPORT_TOKEN_HEADER]: TOKEN,
      ...(options.declareLength === true ? { 'content-length': String(bytes.byteLength) } : {}),
      ...options.headers,
    },
    body,
    // Node needs this to send a stream.
    duplex: 'half',
  } as RequestInit);
  return { request, pulled: () => pulls, cancelled: () => isCancelled };
}

const send = (bytes: Uint8Array, options?: Parameters<typeof streamed>[1]) => {
  const call = streamed(bytes, options);
  return POST(call.request).then((response) => ({ response, call }));
};

const failuresOf = (): number | undefined => throttles.rows.get(stepUpThrottleKey(KEY_SECRET, adminId))?.failures;

async function problemOf(response: Response): Promise<{ status: number; code?: string; title?: string }> {
  return (await response.json()) as { status: number; code?: string; title?: string };
}

const everythingLogged = (): string => {
  const calls = [mocks.debug, mocks.info, mocks.warn, mocks.error].flatMap((spy) => spy.mock.calls);
  return JSON.stringify(calls, (_key, value: unknown) => (value instanceof Error ? { name: value.name, message: value.message, stack: value.stack, cause: value.cause } : value));
};

describe('the order of refusal (AC-2)', () => {
  it('a signed-out caller is 401 and nothing of the body is read', async () => {
    mocks.requireUser.mockRejectedValue(new UnauthorizedError());
    const { response, call } = await send(goodBody());
    expect(response.status).toBe(401);
    expect(call.pulled()).toBe(0);
    expect(confirm).not.toHaveBeenCalled();
  });

  it.each(['LEAD', 'ENGINEER'] as const)('a %s is 403 before a byte of the body is read, no password is checked and no attempt is counted', async (role) => {
    mocks.requireUser.mockResolvedValue({ ...user, role });
    const { response, call } = await send(goodBody());
    expect(response.status).toBe(403);
    expect(call.pulled()).toBe(0);
    expect(failuresOf()).toBeUndefined();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('a request from another origin is refused before anything else', async () => {
    const { response, call } = await send(goodBody(), { headers: { origin: 'https://evil.example.test' } });
    expect(response.status).toBe(403);
    expect(call.pulled()).toBe(0);
  });

  it('a wrong password is 422 "That password is not correct.", counts one attempt, cancels the stream and never reads the rest of the body, the token or the file', async () => {
    const { response, call } = await send(goodBody(WRONG));
    expect(response.status).toBe(422);
    expect(await problemOf(response)).toMatchObject({ code: 'STEP_UP_FAILED', title: 'That password is not correct.' });
    expect(call.pulled()).toBe(1);
    expect(call.cancelled()).toBe(true);
    expect(failuresOf()).toBe(1);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('a wrong password with a bad token and a file that is not a file is still only the password answer: nothing about the rest is said', async () => {
    const bytes = bodyOf(part('password', WRONG), part('acknowledged', 'not json'), part('file', 'x', 'a.xlsx'));
    const { response } = await send(bytes, { headers: { [CUSTOMER_IMPORT_TOKEN_HEADER]: 'garbage' } });
    expect(response.status).toBe(422);
    expect(await problemOf(response)).toMatchObject({ code: 'STEP_UP_FAILED' });
  });

  it('five wrong passwords block the sixth, even with the right password: 429 STEP_UP_LOCKED, the body not read', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) expect((await send(goodBody(WRONG))).response.status).toBe(422);
    const { response, call } = await send(goodBody());
    expect(response.status).toBe(429);
    expect(await problemOf(response)).toMatchObject({ code: 'STEP_UP_LOCKED' });
    expect(call.pulled()).toBe(1);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('shares the step-up count with every other protected action: five failures here block a formula edit, and five failures there block an import', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) await send(goodBody(WRONG));
    await expect(stepUp.verifyStepUp({ user: { id: adminId }, requestId: 'req-x' }, RIGHT)).rejects.toMatchObject({ code: 'STEP_UP_LOCKED' });

    throttles.rows.clear();
    for (let attempt = 0; attempt < 5; attempt += 1) await stepUp.verifyStepUp({ user: { id: adminId }, requestId: 'req-x' }, WRONG).catch(() => undefined);
    const { response } = await send(goodBody());
    expect(response.status).toBe(429);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('a right password ends the run of failures', async () => {
    await send(goodBody(WRONG));
    expect(failuresOf()).toBe(1);
    expect((await send(goodBody())).response.status).toBe(200);
    expect(failuresOf()).toBe(0);
  });
});

describe('a body that is not a confirm (AC-2)', () => {
  const malformed = async (bytes: Uint8Array, contentType?: string) => {
    const { response, call } = await send(bytes, contentType === undefined ? {} : { headers: { 'content-type': contentType } });
    expect(response.status).toBe(400);
    expect(await problemOf(response)).toMatchObject({ code: 'MALFORMED_UPLOAD' });
    // Nothing was counted against the Admin, no password was checked, and the stream was given up.
    expect(failuresOf()).toBeUndefined();
    // A body that is not read at all (no boundary, not multipart) has nothing to give up; one that was begun is cancelled.
    expect(call.pulled() === 0 || call.cancelled()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  };

  it('a body whose first part is the file is 400 MALFORMED_UPLOAD, with no attempt counted', async () => {
    await malformed(bodyOf(part('file', FILE_BYTES, 'example.xlsx'), part('password', RIGHT), part('acknowledged', ACKNOWLEDGED)));
  });

  it('a body whose first part is not named password is 400', async () => {
    await malformed(bodyOf(part('acknowledged', ACKNOWLEDGED), part('password', RIGHT), part('file', FILE_BYTES, 'example.xlsx')));
  });

  it('a password part that carries a file name is 400', async () => {
    await malformed(bodyOf(part('password', RIGHT, 'password.txt'), part('acknowledged', ACKNOWLEDGED), part('file', FILE_BYTES, 'example.xlsx')));
  });

  it('a body with a preamble before the first delimiter is 400', async () => {
    await malformed(joined([encoder.encode('preamble\r\n'), goodBody()]));
  });

  it('a request that is not multipart is 400', async () => {
    await malformed(goodBody(), 'application/json');
  });

  it('a request with no boundary is 400', async () => {
    await malformed(goodBody(), 'multipart/form-data');
  });
});

describe('after the password (AC-2: the platform parser must agree)', () => {
  it('a body of four parts, or a repeated password, is 400 MALFORMED_UPLOAD, and the confirm is never called', async () => {
    for (const bytes of [
      bodyOf(part('password', RIGHT), part('acknowledged', ACKNOWLEDGED), part('file', FILE_BYTES, 'a.xlsx'), part('extra', 'x')),
      bodyOf(part('password', RIGHT), part('password', WRONG), part('file', FILE_BYTES, 'a.xlsx')),
      bodyOf(part('password', RIGHT), part('acknowledged', ACKNOWLEDGED)),
    ]) {
      const { response } = await send(bytes);
      expect(response.status).toBe(400);
      expect(await problemOf(response)).toMatchObject({ code: 'MALFORMED_UPLOAD' });
    }
    expect(confirm).not.toHaveBeenCalled();
  });

  it('hands the confirm the token header, the acknowledged text, the file name and the file, and the Admin as the actor, and answers 200 with the result', async () => {
    const { response } = await send(goodBody());
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toMatch(/no-store/);
    expect(await response.json()).toEqual(RESULT);
    expect(confirm).toHaveBeenCalledTimes(1);
    const [caller, input] = defined(confirm.mock.calls[0]) as [Record<string, string>, { token: string | null; acknowledged: string; fileName: string; bytes: Uint8Array }];
    expect(caller).toMatchObject({ actorId: adminId, actorLabel: 'Invented Admin' });
    expect(caller.requestId).toMatch(/\S/);
    expect(input).toMatchObject({ token: TOKEN, acknowledged: ACKNOWLEDGED, fileName: 'example.xlsx' });
    expect(Array.from(input.bytes)).toEqual(Array.from(FILE_BYTES));
  });

  it('sends no token header as null, and the confirm answers its own 409', async () => {
    confirm.mockRejectedValue(new ConflictError('This preview has expired.', { code: 'IMPORT_PREVIEW_EXPIRED' }));
    const call = streamed(goodBody());
    call.request.headers.delete(CUSTOMER_IMPORT_TOKEN_HEADER);
    const response = await POST(call.request);
    expect(response.status).toBe(409);
    expect(await problemOf(response)).toMatchObject({ code: 'IMPORT_PREVIEW_EXPIRED', title: 'This preview has expired.' });
    expect(defined(confirm.mock.calls[0])[1]).toMatchObject({ token: null });
  });

  it("answers another Admin's token as 403 and a busy pool as 503 with Retry-After", async () => {
    confirm.mockRejectedValueOnce(new ForbiddenError());
    expect((await send(goodBody())).response.status).toBe(403);
    confirm.mockRejectedValueOnce(new ExportBusyError());
    const { response } = await send(goodBody());
    expect(response.status).toBe(503);
    expect(response.headers.get('retry-after')).toMatch(/^\d+$/);
  });
});

describe('the size (AC-2: counted from the first byte)', () => {
  it('refuses a declared length over the cap with 413 before any byte is read', async () => {
    const { response, call } = await send(goodBody(), { headers: { 'content-length': String(1_100_000) } });
    expect(response.status).toBe(413);
    expect(await problemOf(response)).toMatchObject({ code: 'IMPORT_FILE_TOO_LARGE' });
    expect(call.pulled()).toBe(0);
    expect(failuresOf()).toBeUndefined();
  });

  it('refuses a body that grows past the cap after the password with 413, having cancelled the stream', async () => {
    const big = new Uint8Array(1_048_576 + 10).fill(65);
    const { response, call } = await send(bodyOf(part('password', RIGHT), part('acknowledged', ACKNOWLEDGED), part('file', big, 'big.xlsx')));
    expect(response.status).toBe(413);
    expect(call.cancelled()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });
});

describe('what no log, answer or error holds (NFR-041, AC-2)', () => {
  it('holds neither the wrong nor the right password, nor the token, in any log line or answer', async () => {
    const answers: string[] = [];
    for (const password of [WRONG, RIGHT]) {
      const { response } = await send(goodBody(password));
      answers.push(await response.text());
    }
    confirm.mockRejectedValueOnce(new ConflictError('Something changed while importing. Preview the file again.', { code: 'IMPORT_CONFLICT' }));
    answers.push(await (await send(goodBody())).response.text());
    const text = [everythingLogged(), ...answers].join('\n');
    for (const secret of [WRONG, RIGHT, TOKEN]) expect(text.includes(secret), 'a secret is in a log line or an answer').toBe(false);
  });
});
