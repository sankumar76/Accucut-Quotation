import { randomInt } from 'node:crypto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthenticatedUser } from '@/server/auth/session';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';
import { createCustomerImportService, type CustomerImportService, type PreviewPlanner } from '@/server/services/customer-import-service';
import type { StoredCustomer } from '@/lib/masters/customer-import-plan';

import { buildCustomerWorkbook, inventedRow, type InventedRow } from '../support/customer-workbook';
import { inProcessBuilder } from '../support/in-process-builder';
import { uploadForm } from '../support/pictures';

/**
 * STORY-14.02 AC-9 (NFR-041; risk R-C4-4; the story's Testing Notes, Security): **no value from the file or the portal's customers reaches a log**. A workbook whose every cell, whose extra heading and whose
 * file name are canaries goes through the real route, the real reader, the real planner and the real service, with every level of the logger watched, in five cases: a preview that holds every kind of row,
 * a file that is refused whole, a file that cannot be opened, a planner that fails with a canary in its message, and a read of the portal's customers that fails the same way. The logs are then searched,
 * with an `Error` written out in full (name, message, stack and cause), for every canary. The canaries are joined from parts at run time, and every value is invented.
 */

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), holder: { service: null as unknown } }));

vi.mock('@/server/auth/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/logger', () => ({ logger: { debug: mocks.debug, info: mocks.info, warn: mocks.warn, error: mocks.error } }));
vi.mock('@/server/composition', () => ({ getCustomerImportService: () => mocks.holder.service }));

const { POST } = await import('@/app/api/v1/customers/import/preview/route');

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
