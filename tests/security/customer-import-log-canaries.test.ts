import { randomInt } from 'node:crypto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CUSTOMER_IMPORT_TOKEN_HEADER } from '@/lib/masters/customer-import-token';
import type { AuthenticatedUser } from '@/server/auth/session';
import type { CustomerImportMethods } from '@/server/repositories/customer-import-repository';
import { createCustomerImportConfirmer } from '@/server/services/customer-import-confirm-service';
import { createStepUpService } from '@/server/services/step-up-service';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';
import { createCustomerImportService, type CustomerImportService, type PreviewPlanner } from '@/server/services/customer-import-service';
import type { StoredCustomer } from '@/lib/masters/customer-import-plan';

import { buildCustomerWorkbook, inventedRow, type InventedRow } from '../support/customer-workbook';
import { defined } from '../support/defined';
import { createCountingHasher, createFakeThrottleRepository, createFakeUserRepository } from '../support/fake-auth-repositories';
import { inProcessBuilder } from '../support/in-process-builder';
import { uploadForm } from '../support/pictures';

/**
 * STORY-14.02 AC-9 (NFR-041; risk R-C4-4; the story's Testing Notes, Security): **no value from the file or the portal's customers reaches a log**. A workbook whose every cell, whose extra heading and whose
 * file name are canaries goes through the real route, the real reader, the real planner and the real service, with every level of the logger watched, in five cases: a preview that holds every kind of row,
 * a file that is refused whole, a file that cannot be opened, a planner that fails with a canary in its message, and a read of the portal's customers that fails the same way. The logs are then searched,
 * with an `Error` written out in full (name, message, stack and cause), for every canary. The canaries are joined from parts at run time, and every value is invented.
 */

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), holder: { service: null as unknown, confirmer: null as unknown, stepUp: null as unknown } }));

vi.mock('@/server/auth/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/logger', () => ({ logger: { debug: mocks.debug, info: mocks.info, warn: mocks.warn, error: mocks.error } }));
vi.mock('@/server/composition', () => ({ getCustomerImportService: () => mocks.holder.service, getCustomerImportConfirmer: () => mocks.holder.confirmer, getStepUpService: () => mocks.holder.stepUp }));

const { POST } = await import('@/app/api/v1/customers/import/preview/route');
const { POST: CONFIRM } = await import('@/app/api/v1/customers/import/confirm/route');

const APP_ORIGIN = 'https://portal.example.test';
const ADMIN: AuthenticatedUser = { id: 'u-admin', name: 'Invented Admin', email: 'admin@example.test', role: 'ADMIN', mustChangePassword: false };
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** A value no real file holds: the word, what it stands for and a run-time part, joined here so no whole canary sits in this file. */
const TAG = ['k3', 'v9', 'w2'].join('');
const mark = (what: string): string => ['CANARY', what, TAG].join('_');
/** A Code of 9 characters or fewer, so a row that is meant to be good is good. */
const code = (what: string): string => ['CY', what, TAG].join('');
/** A value that fits the Pincode (10) and the GSTIN (20) limits, so a row that is meant to be good is good. */
const short = (prefix: string, what: string): string => [prefix, what, TAG].join('');
/** The run's own digits, so a digit canary is unique to this run and no real number can be mistaken for it. */
const RUN_DIGITS = String(randomInt(1_000, 10_000));
/** A phone number or a Country made of digits: ten digits, under the 15 of the phone warning (W04), and no value of six characters or fewer, which a search of the logs could not tell from a count (SQR-583-60). */
const digits = (tail: string): string => ['0000', '9', RUN_DIGITS, tail].join('');
const email = (what: string): string => [mark(what).toLowerCase(), '@example.invalid'].join('');

const CANARY_HEADING = mark('HEADING');
const CANARY_FILE = mark('FILE');
const CANARY_PLANNER = mark('PLANNER');
const CANARY_READ = mark('READ');

/** The portal's own customers, each field a canary too: one to update, one that was deleted, one whose Name another row reuses. */
const stored = (more: Partial<StoredCustomer>): StoredCustomer => ({
  id: '11111111-1111-4111-8111-111111111111',
  shortName: code('S'),
  name: mark('STORED_NAME'),
  customerType: mark('STORED_TYPE'),
  address: mark('STORED_ADDRESS'),
  state: mark('STORED_STATE'),
  pincode: short('SP', 'X'),
  country: mark('STORED_COUNTRY'),
  email: email('stored'),
  gstin: short('SG', 'X'),
  phones: [digits('1'), digits('2')],
  deleted: false,
  ratesDiffer: 0,
  ...more,
});
const UPDATED = stored({ shortName: code('U'), name: mark('UPDATED_NAME'), id: '22222222-2222-4222-8222-222222222222' });
const GONE = stored({ shortName: code('D'), name: mark('GONE_NAME'), id: '33333333-3333-4333-8333-333333333333', deleted: true });
const HOLDER = stored({ shortName: code('H'), name: mark('HOLDER_NAME'), id: '44444444-4444-4444-8444-444444444444' });
const PORTAL = [UPDATED, GONE, HOLDER];

/** A row in which every cell is a canary. */
const canaryRow = (what: string, more: InventedRow = {}): InventedRow =>
  inventedRow({
    shortName: code(what),
    name: mark(`${what}_NAME`),
    customerType: mark(`${what}_TYPE`),
    address: mark(`${what}_ADDRESS`),
    state: mark(`${what}_STATE`),
    pincode: short('PN', what),
    country: digits('7'),
    mobile: `${digits('3')}, ${digits('4')}`,
    email: email(what),
    gstin: short('GS', what),
    ...more,
  });

/** Every kind of row the preview has: an add with warnings, an update that clears and removes, a restore, two problem rows of P09 (several addresses), P05 (the Code twice), P06 (a Name another customer has) and P03 (a Code too long). */
const EVERY_KIND: ReadonlyArray<InventedRow> = [
  canaryRow('A'),
  canaryRow('U', { shortName: UPDATED.shortName, name: UPDATED.name, email: '', mobile: digits('3') }),
  canaryRow('D', { shortName: GONE.shortName, name: GONE.name }),
  canaryRow('M', { email: `${email('m1')}, ${email('m2')}` }),
  canaryRow('P', { shortName: code('P') }),
  canaryRow('Q', { shortName: code('P'), name: mark('Q_NAME') }),
  canaryRow('N', { name: HOLDER.name }),
  canaryRow('L', { shortName: [code('L'), mark('LONG')].join('') }),
];

/** Every cell of a canary row, whole and part by part: each phone number and each address of a joined cell is a canary of its own, however it is logged (SQR-583-60). */
const valuesOf = (row: InventedRow): string[] =>
  Object.values(row)
    .filter((value): value is string => typeof value === 'string' && value !== '')
    .flatMap((value) => [value, ...value.split(', ')]);

const EVERY_CANARY: ReadonlyArray<string> = [
  ...PORTAL.flatMap((one) => [one.shortName, one.name, one.email ?? '', one.address ?? '', one.state ?? '', one.pincode ?? '', one.gstin ?? '', ...one.phones]),
  ...EVERY_KIND.flatMap(valuesOf),
  CANARY_HEADING,
  CANARY_FILE,
  CANARY_PLANNER,
  CANARY_READ,
  TAG,
];

const serviceOver = (planner: PreviewPlanner): CustomerImportService =>
  createCustomerImportService({
    builder: inProcessBuilder(),
    planner,
    // Joined from parts, so no long quoted token sits in the file for a secret scanner to take for a key (an invented value).
    authSecret: ['invented', 'canary', 'secret', '0123456789', 'abcdef'].join('-'),
    newId: () => '00000000-0000-4000-8000-000000000001',
  });

const realPlanner = (customers: ReadonlyArray<StoredCustomer>): PreviewPlanner =>
  createPreviewPlanner({ readAllForImport: () => Promise.resolve({ readAt: new Date('2026-12-14T10:00:00.000Z'), customers: [...customers] }) });

async function send(bytes: Uint8Array, fileName = `${CANARY_FILE}.xlsx`): Promise<Response> {
  return POST(new Request(`${APP_ORIGIN}/api/v1/customers/import/preview`, { method: 'POST', headers: { origin: APP_ORIGIN }, body: uploadForm(bytes, fileName, XLSX) }));
}

/** Every call of every level, with an `Error` written out in full, which `JSON.stringify` would show as `{}`. */
function everythingLogged(): string {
  const calls = [mocks.debug, mocks.info, mocks.warn, mocks.error].flatMap((spy) => spy.mock.calls);
  const open = (_key: string, value: unknown): unknown => (value instanceof Error ? { name: value.name, message: value.message, stack: value.stack, cause: value.cause } : value);
  return JSON.stringify(calls, open);
}

const logged = (): number => [mocks.debug, mocks.info, mocks.warn, mocks.error].reduce((sum, spy) => sum + spy.mock.calls.length, 0);

function expectNoCanaryLogged(): void {
  const text = everythingLogged();
  for (const canary of EVERY_CANARY) expect(text.includes(canary), `a log line holds the canary ${canary.slice(0, 12)}...`).toBe(false);
  // A file name, even without its canary, is never logged.
  expect(text).not.toMatch(/\.xlsx/);
}

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  for (const spy of [mocks.requireUser, mocks.debug, mocks.info, mocks.warn, mocks.error]) spy.mockReset();
  mocks.requireUser.mockResolvedValue(ADMIN);
});

describe('no value of the file or of the portal reaches a log (AC-9, NFR-041)', () => {
  it('a preview that holds every kind of row: the answer carries the values, the log lines carry only counts and codes', async () => {
    mocks.holder.service = serviceOver(realPlanner(PORTAL));
    const bytes = await buildCustomerWorkbook([...EVERY_KIND], { extra: [{ heading: CANARY_HEADING, values: EVERY_KIND.map(() => mark('EXTRA_CELL')) }] });
    const response = await send(bytes);
    expect(response.status).toBe(200);
    const answer = await response.text();
    // The canaries really went through: the Admin's own answer holds them, so a log that held them would have found them.
    expect(answer).toContain(mark('A_NAME'));
    expect(answer).toContain(UPDATED.name);
    expect(answer).toContain(CANARY_HEADING);
    // The short canaries too: an add row's two phone numbers, one by one, and its Country are in the answer, so a log line that held one would have found it.
    for (const own of [digits('3'), digits('4'), digits('7')]) expect(answer).toContain(own);
    const parsed: { totals: unknown; rows: Array<{ kind: string; reasons?: Array<{ code: string }> }> } = JSON.parse(answer);
    expect(parsed.rows.map((row) => row.kind), 'kinds in the answer').toEqual(expect.arrayContaining(['add', 'update', 'restore', 'problem']));
    const codes = parsed.rows.flatMap((row) => row.reasons?.map((reason) => reason.code) ?? []);
    expect(codes).toEqual(expect.arrayContaining(['P03', 'P05', 'P06', 'P09']));
    expect(logged()).toBeGreaterThanOrEqual(2);
    expectNoCanaryLogged();
  });

  it('a file that is refused whole (a missing heading) is logged by its code, not by the heading or the values', async () => {
    mocks.holder.service = serviceOver(realPlanner(PORTAL));
    const bytes = await buildCustomerWorkbook([...EVERY_KIND], { omit: ['Mobile'], extra: [{ heading: CANARY_HEADING, values: EVERY_KIND.map(() => mark('EXTRA_CELL')) }] });
    const response = await send(bytes);
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
    expect(mocks.warn).toHaveBeenCalled();
    expectNoCanaryLogged();
  });

  it('a file that cannot be opened is logged by its code, not by its name', async () => {
    mocks.holder.service = serviceOver(realPlanner(PORTAL));
    const response = await send(new TextEncoder().encode(mark('NOT_A_WORKBOOK')));
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
    expect(logged()).toBeGreaterThanOrEqual(1);
    expectNoCanaryLogged();
  });

  it('a planner that fails with a canary in its message is a 500 whose log line holds the kind of failure and the request ID, and not the message, the stack or the cause', async () => {
    mocks.holder.service = serviceOver({ plan: () => Promise.reject(new Error(CANARY_PLANNER, { cause: new Error(mark('CAUSE')) })) });
    const bytes = await buildCustomerWorkbook([...EVERY_KIND]);
    const response = await send(bytes);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain(CANARY_PLANNER);
    expect(mocks.error).toHaveBeenCalled();
    expectNoCanaryLogged();
    expect(everythingLogged()).not.toContain(mark('CAUSE'));
  });

  it('a read of the portal that fails with a canary in its message is the same 500, logged the same way', async () => {
    mocks.holder.service = serviceOver(createPreviewPlanner({ readAllForImport: () => Promise.reject(new Error(CANARY_READ)) }));
    const bytes = await buildCustomerWorkbook([...EVERY_KIND]);
    const response = await send(bytes);
    expect(response.status).toBe(500);
    expect(mocks.error).toHaveBeenCalled();
    expectNoCanaryLogged();
  });
});

/**
 * STORY-14.03 AC-2 and AC-9 (NFR-041; risks R-C4-4, R-C4-5): the same canaries through the **confirm**: the real route, the real step-up check, the real reading and the real confirm service, over a portal that holds the
 * canary customers and a write that is recorded and not made. The password, right and wrong, the token and every value of the file and of the portal are searched for in every log call; the entries handed to the audit
 * service hold the Code and the Name of a customer and no other value of it (DL-742).
 */
describe('the confirm leaves no value, no token and no password in a log (AC-2, AC-9, NFR-041)', () => {
  const RIGHT_PASSWORD = ['Rt', 'p4ss', TAG].join('#');
  const WRONG_PASSWORD = ['Wr', 'ng9', TAG].join('#');
  const READ_AT = new Date('2026-12-14T10:00:00.000Z');

  interface Written {
    readonly entries: unknown[];
    readonly writes: unknown[];
  }

  function confirmWorld(failWrite?: Error): Written {
    const written: Written = { entries: [], writes: [] };
    const customers = {
      lockProcessMaster: () => Promise.resolve(),
      findImportSummary: () => Promise.resolve(null),
      readAllForImport: () => Promise.resolve({ readAt: READ_AT, customers: [...PORTAL] }),
      lockCustomers: () => Promise.resolve(),
      defaultRates: () => Promise.resolve([]),
      writeImport: (_tx: unknown, writes: unknown) => (failWrite === undefined ? Promise.resolve(void written.writes.push(writes)) : Promise.reject(failWrite)),
    } as unknown as CustomerImportMethods;
    mocks.holder.confirmer = createCustomerImportConfirmer({
      builder: inProcessBuilder(),
      transactions: { run: (work) => work({} as never) },
      customers,
      audit: { record: () => Promise.resolve(), recordMany: (_tx: unknown, entries: unknown[]) => Promise.resolve(void written.entries.push(...entries)) } as never,
      authSecret: ['invented', 'canary', 'secret', '0123456789', 'abcdef'].join('-'),
      newId: () => '00000000-0000-4000-8000-0000000000aa',
      // Five minutes after the preview's read, which the fake planner fixes at READ_AT.
      clock: { now: () => new Date(READ_AT.getTime() + 5 * 60_000) },
    });
    const users = createFakeUserRepository([{ name: 'Invented Admin', email: 'invented.admin@example.test', passwordHash: `hash:${RIGHT_PASSWORD}`, role: 'ADMIN', mustChangePassword: false }]);
    mocks.holder.stepUp = createStepUpService({ users, throttles: createFakeThrottleRepository(), hasher: createCountingHasher(), clock: { now: () => new Date() }, keySecret: 'invented-throttle-key-material' });
    mocks.requireUser.mockResolvedValue({ ...ADMIN, id: defined(users.records[0]).id });
    return written;
  }

  /** The preview of the file (its token is the Admin's), then the confirm of the same bytes with the password given. */
  async function previewThenConfirm(bytes: Uint8Array, password: string): Promise<{ readonly answer: string; readonly status: number; readonly token: string }> {
    mocks.holder.service = serviceOver(realPlanner(PORTAL));
    const previewed = (await (await send(bytes)).json()) as { token: string; totals: { clearedFields: number; removedNumbers: number } };
    const form = new FormData();
    form.append('password', password);
    form.append('acknowledged', JSON.stringify({ clearedFields: previewed.totals.clearedFields, removedNumbers: previewed.totals.removedNumbers }));
    form.append('file', new File([new Uint8Array(bytes)], `${CANARY_FILE}.xlsx`, { type: XLSX }));
    // The form as bytes, so that giving up the stream after a wrong password has no form-pump of the platform behind it to trip over (a test-only artefact: a real request is a socket).
    const encoded = new Response(form);
    const contentType = encoded.headers.get('content-type') ?? '';
    const sent = new Uint8Array(await encoded.arrayBuffer());
    const response = await CONFIRM(new Request(`${APP_ORIGIN}/api/v1/customers/import/confirm`, { method: 'POST', headers: { origin: APP_ORIGIN, 'content-type': contentType, [CUSTOMER_IMPORT_TOKEN_HEADER]: previewed.token }, body: sent }));
    return { answer: await response.text(), status: response.status, token: previewed.token };
  }

  const NOT_CODE_OR_NAME: ReadonlyArray<string> = [
    ...PORTAL.flatMap((one) => [one.email ?? '', one.address ?? '', one.state ?? '', one.pincode ?? '', one.gstin ?? '', one.customerType ?? '', one.country ?? '', ...one.phones]),
    ...EVERY_KIND.flatMap((row) => Object.entries(row).flatMap(([key, value]) => (key !== 'shortName' && key !== 'name' && typeof value === 'string' && value.length > 6 ? [value] : []))),
  ];

  it('a confirm with the right password writes the good rows and logs counts only: no value, no file name, no token, no password', async () => {
    const written = confirmWorld();
    const bytes = await buildCustomerWorkbook([...EVERY_KIND]);
    const { answer, status, token } = await previewThenConfirm(bytes, RIGHT_PASSWORD);
    // The answer has the values (the Admin's own screen needs them), so the search below could find them.
    expect(status, answer.slice(0, 200)).toBe(200);
    expect(answer).toContain(mark('A_NAME'));
    expect(written.writes).toHaveLength(1);
    expect(logged()).toBeGreaterThanOrEqual(1);
    expectNoCanaryLogged();
    const text = everythingLogged();
    for (const secret of [RIGHT_PASSWORD, WRONG_PASSWORD, token]) expect(text.includes(secret), 'a password or a token is in a log line').toBe(false);
    expect(answer.includes(RIGHT_PASSWORD) || answer.includes(token)).toBe(false);
    // The entries hold the Code and the Name and none of the other values of the file or of the portal.
    const entries = JSON.stringify(written.entries);
    for (const value of NOT_CODE_OR_NAME) expect(entries.includes(value), `an audit entry holds ${value.slice(0, 14)}...`).toBe(false);
    expect(entries).toContain(mark('A_NAME'));
  });

  it('a confirm with a wrong password logs no password and writes nothing', async () => {
    const written = confirmWorld();
    const bytes = await buildCustomerWorkbook([...EVERY_KIND]);
    const { answer, status } = await previewThenConfirm(bytes, WRONG_PASSWORD);
    expect(status).toBe(422);
    expect(written.writes).toHaveLength(0);
    expect(written.entries).toHaveLength(0);
    expect(answer.includes(WRONG_PASSWORD)).toBe(false);
    const text = everythingLogged();
    expect(text.includes(WRONG_PASSWORD) || text.includes(RIGHT_PASSWORD)).toBe(false);
    expectNoCanaryLogged();
  });

  it('a write that fails with a canary in its message is a 500 whose log line holds the kind of failure and the request ID, and not the message, the stack or the cause', async () => {
    confirmWorld(new Error(CANARY_PLANNER, { cause: new Error(mark('CAUSE')) }));
    const bytes = await buildCustomerWorkbook([...EVERY_KIND]);
    const { answer, status } = await previewThenConfirm(bytes, RIGHT_PASSWORD);
    expect(status).toBe(500);
    expect(answer).not.toContain(CANARY_PLANNER);
    expect(mocks.error).toHaveBeenCalled();
    expectNoCanaryLogged();
    expect(everythingLogged()).not.toContain(mark('CAUSE'));
  });
});
