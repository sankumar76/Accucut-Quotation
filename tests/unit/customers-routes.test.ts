import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { logger } from '@/lib/logger';

import { customerSide } from '../support/customer-audit-side';
import { CUSTOMER_CANARIES, CUSTOMER_CANARY_DETAIL_VALUES, CUSTOMER_CANARY_PHONE, CUSTOMER_RECIPE_ID } from '../support/customer-canary';
import { defined } from '../support/defined';
import { fakeCustomer } from '../support/fake-customers';
import { harness, holdSessionClock, releaseSessionClock } from '../support/session-harness';

/**
 * STORY-02.02 T4 (AC-1, AC-2, AC-3, AC-5, AC-6), through the real `withRoute`, the real session and the real masters service over in-memory storage: what
 * each body must look like, what each refusal says (in the words of AC-1 and AC-2, under the field they name), that a save and a reset that change nothing
 * write no entry, that the reset answers with the count, and that `/options/customers` carries an ID and a name and nothing else for every role.
 * Who may call is `tests/security`. Every name, address and number is invented.
 */

vi.mock('next-auth', async () => ({ getServerSession: (await import('../support/session-harness')).harness.getServerSession }));
vi.mock('next/headers', async () => ({ headers: (await import('../support/session-harness')).harness.headers }));
vi.mock('next/navigation', async () => {
  const { harness: shared } = await import('../support/session-harness');
  return { redirect: shared.redirect, forbidden: shared.forbidden, notFound: shared.notFound };
});
vi.mock('next/server', () => ({ connection: () => Promise.resolve() }));
vi.mock('@/lib/logger', () => ({ logger: { debug: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), cache: <T>(fn: T): T => fn }));
vi.mock('@/server/composition', async () => {
  const { harness: shared } = await import('../support/session-harness');
  return { getAuthOptions: () => ({}), getUserRepository: () => shared.users, getMastersService: () => shared.mastersService };
});

const ORIGIN = 'https://portal.example.test';
const ALPHA = CUSTOMER_RECIPE_ID;
const UNKNOWN_ID = '00000000-0000-4000-8000-00000000dead';
/** The first seed item (a per-second rate) and the first percent item. */
const FIRST_ITEM = '00000000-0000-4000-8000-000400000001';
const PERCENT_ITEM = '00000000-0000-4000-8000-000400000013';

const { GET, POST } = await import('@/app/api/v1/customers/route');
const { PATCH } = await import('@/app/api/v1/customers/[id]/route');
const { POST: RESET } = await import('@/app/api/v1/customers/[id]/reset-rates/route');
const { GET: GET_OPTIONS } = await import('@/app/api/v1/options/customers/route');

const record = z.record(z.string(), z.unknown());

function request(method: string, body?: unknown, path = '/api/v1/customers'): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: { origin: ORIGIN, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const withId = (id: string) => ({ params: Promise.resolve({ id }) });

/** The field messages of a 422, by field. `code` is the machine-readable reason: the generic one, or the one a name refusal carries. */
async function fieldMessages(response: Response, code = 'VALIDATION_FAILED'): Promise<Record<string, string>> {
  const body = record.parse(await response.json());
  expect(body['code']).toBe(code);
  return Object.fromEntries(z.array(z.object({ field: z.string(), message: z.string() })).parse(body['errors']).map((entry) => [entry.field, entry.message]));
}

const entriesSince = (count: number) => harness.auditWorld.audit.committed.slice(count);

beforeAll(holdSessionClock);
afterAll(releaseSessionClock);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', ORIGIN);
  harness.signInAs('ADMIN');
  // Every test starts from the canary customer and nothing else, with every default at 0.00, whatever an earlier test added or changed.
  for (const item of harness.masters.records) item.defaultValue = '0.00';
  harness.masters.customers.splice(
    0,
    harness.masters.customers.length,
    ...CUSTOMER_CANARIES.map((canary) => ({
      ...fakeCustomer(harness.masters.records, canary.name, Object.fromEntries(canary.rates.map((rate) => [rate.processItemId, rate.value])), { phone: canary.phone, shortName: 'CANARYA' }),
      id: canary.id,
    })),
  );
});

describe('GET /api/v1/customers (AC-1)', () => {
  it('lists each customer with its details and how many rates differ, and no other key', async () => {
    const response = await GET(request('GET'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const customers = z.array(record).parse(record.parse(await response.json())['customers']);
    expect(customers).toEqual([{ id: ALPHA, name: 'Canary-Customer-Alpha', shortName: 'CANARYA', phone: CUSTOMER_CANARY_PHONE, email: null, address: null, differ: 2 }]);
    // CR-04 (sizing 4.1): the list keeps today's columns and adds no field of the new details or the phone list.
    expect(Object.keys(defined(customers[0])).sort()).toEqual(['address', 'differ', 'email', 'id', 'name', 'phone', 'shortName']);
  });
});

describe('POST /api/v1/customers (AC-1, AC-6)', () => {
  it('adds a customer with a name and a short name only: 201, both trimmed, 15 rates at the current default, and exactly one master.created entry with object_type customer', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await POST(request('POST', { name: '  Invented Works ', shortName: ' IW ' }));
    expect(response.status).toBe(201);
    const body = record.parse(await response.json());
    expect(body).toMatchObject({ id: expect.any(String), name: 'Invented Works', shortName: 'IW', phone: null, email: null, address: null, customerType: null, state: null, pincode: null, country: null, gstin: null, phones: [], warnings: [] });
    expect(z.array(record).parse(body['rates'])).toHaveLength(15);
    for (const rate of z.array(record).parse(body['rates'])) {
      expect(Object.keys(rate).sort()).toEqual(['defaultValue', 'name', 'processItemId', 'unit', 'value']);
      expect(rate['value']).toBe(rate['defaultValue']);
    }
    const entries = entriesSince(before);
    expect(entries.map((row) => [row.event, row.objectType, row.objectLabel])).toEqual([['master.created', 'customer', 'Invented Works']]);
    expect(entries[0]).toMatchObject({ before: null, after: { name: 'Invented Works', shortName: 'IW', details: [] } });
  });

  it('keeps the details given and records their names in the entry and never their values', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await POST(
      request('POST', { name: 'Invented Works', shortName: 'IW', phones: ['+99 555 0142'], email: 'buying@invented.example.test', address: null, state: 'Invented State', gstin: '00aaaaa0000a1z0' }),
    );
    expect(response.status).toBe(201);
    expect(record.parse(await response.json())).toMatchObject({
      phone: '+99 555 0142',
      phones: ['+99 555 0142'],
      email: 'buying@invented.example.test',
      address: null,
      state: 'Invented State',
      gstin: '00AAAAA0000A1Z0',
    });
    const entry = defined(entriesSince(before)[0]);
    expect(entry.after).toMatchObject({ details: ['state', 'email', 'gstin', 'phones'] });
    expect(JSON.stringify(entry)).not.toMatch(/555 0142|invented\.example|Invented State|00AAAAA/i);
  });

  it('puts no customer value into the log, whether the request is accepted or refused (AC-7)', async () => {
    const canary = {
      name: 'Canary-Log-Works',
      shortName: 'CLOG',
      phones: ['+99 555 0188'],
      email: 'canary-log@example.test',
      address: 'Canary-Log-Address',
      state: 'Canary-Log-State',
      gstin: 'canary-log-gstin',
      customerType: 'Canary-Log-Type',
      pincode: 'clogpin',
      country: 'Canary-Log-Land',
    };
    for (const level of [logger.debug, logger.warn, logger.error]) vi.mocked(level).mockClear();
    expect((await POST(request('POST', canary))).status).toBe(201);
    const refused = { ...canary, name: 'Canary-Log-Refused', shortName: 'CLOG2', email: 'canary-log-not-an-address', phones: ['+99 555 0188, +99 555 0189'] };
    expect((await POST(request('POST', refused))).status).toBe(422);
    expect((await POST(request('POST', { ...canary, name: 'Canary\u0000Log' }))).status).toBe(422);
    const logged = JSON.stringify([logger.debug, logger.warn, logger.error].flatMap((level) => vi.mocked(level).mock.calls));
    for (const value of [...Object.values(canary).flat(), 'Canary-Log-Refused', 'canary-log-not-an-address', '555 0189']) expect(logged, value).not.toContain(value);
  });

  it('refuses the legacy phone field and any unknown field with 422, and stores nothing (strict schema)', async () => {
    const customers = harness.masters.customers.length;
    for (const extra of [{ phone: '+99 555 0142' }, { telephone: '+99 555 0142' }]) {
      const response = await POST(request('POST', { name: 'Invented Works', shortName: 'IW', ...extra }));
      expect(response.status).toBe(422);
    }
    expect(harness.masters.customers).toHaveLength(customers);
  });

  it('answers with the warnings of what was saved, as field and code and no value: W01 to W04 never refuse (BR-089)', async () => {
    const response = await POST(
      request('POST', { name: 'Invented Works', shortName: 'IW', gstin: 'NOT-A-GSTIN', pincode: '12', country: '91', phones: ['+99 555 0142', 'call office'] }),
    );
    expect(response.status).toBe(201);
    const body = record.parse(await response.json());
    expect(body['warnings']).toEqual([
      { field: 'gstin', code: 'W01' },
      { field: 'pincode', code: 'W02' },
      { field: 'country', code: 'W03' },
      { field: 'phones', code: 'W04' },
    ]);
    expect(JSON.stringify(body['warnings'])).not.toMatch(/NOT-A-GSTIN|call office/);
  });

  it('checks the 100-character limit on the stored (canonical) name, as the form does: 101 characters with one double space is 100 once stored (QLT-04)', async () => {
    const response = await POST(request('POST', { name: `${'A'.repeat(49)}  ${'B'.repeat(50)}`, shortName: 'AB' }));
    expect(response.status).toBe(201);
    expect(record.parse(await response.json())['name']).toBe(`${'A'.repeat(49)} ${'B'.repeat(50)}`);
  });

  it('still refuses a name that is over 100 characters in its stored form (QLT-04)', async () => {
    const response = await POST(request('POST', { name: `${'A'.repeat(50)} ${'B'.repeat(50)}`, shortName: 'AB' }));
    expect(response.status).toBe(422);
    expect((await fieldMessages(response))['name']).toBe('Use 100 characters or fewer.');
  });

  it.each([
    ['a blank name', { name: '   ' }, 'name', 'Enter the customer name.'],
    ['a missing name', {}, 'name', 'Enter the customer name.'],
    ['a name that is not text', { name: 7 }, 'name', 'Enter the customer name.'],
    ['a name over 100 characters', { name: 'x'.repeat(101) }, 'name', 'Use 100 characters or fewer.'],
    ['a missing short name', { name: 'Invented Works' }, 'shortName', 'Enter a short name.'],
    ['a blank short name', { name: 'Invented Works', shortName: '   ' }, 'shortName', 'Enter a short name.'],
    ['a short name that is not text', { name: 'Invented Works', shortName: 7 }, 'shortName', 'Enter a short name.'],
    ['a short name over 10 characters', { name: 'Invented Works', shortName: 'S'.repeat(11) }, 'shortName', 'Keep the short name under 10 characters.'],
    ['a short name with a line break', { name: 'Invented Works', shortName: 'A\nB' }, 'shortName', 'Enter the short name without line breaks, hidden characters or other control characters.'],
    ['a short name with a hidden character', { name: 'Invented Works', shortName: 'AC\u200bME' }, 'shortName', 'Enter the short name without line breaks, hidden characters or other control characters.'],
    ['an e-mail address with no @', { name: 'Invented Works', shortName: 'IW', email: 'not-an-address' }, 'email', 'Enter an e-mail address like name@company.com.'],
    ['an e-mail address with no dot after the @', { name: 'Invented Works', shortName: 'IW', email: 'name@company' }, 'email', 'Enter an e-mail address like name@company.com.'],
    ['an e-mail address with a space', { name: 'Invented Works', shortName: 'IW', email: 'na me@company.com' }, 'email', 'Enter an e-mail address like name@company.com.'],
    ['a phone number over 30 characters', { name: 'Invented Works', shortName: 'IW', phones: ['9'.repeat(31)] }, 'phones.0', 'Use 30 characters or fewer.'],
    ['an eleventh phone number', { name: 'Invented Works', shortName: 'IW', phones: Array.from({ length: 11 }, (_, index) => `+99 555 01${String(index).padStart(2, '0')}`) }, 'phones', 'A customer can have up to 10 phone numbers.'],
    ['a customer type over 40 characters', { name: 'Invented Works', shortName: 'IW', customerType: 'x'.repeat(41) }, 'customerType', 'Use 40 characters or fewer.'],
    ['a state over 60 characters', { name: 'Invented Works', shortName: 'IW', state: 'x'.repeat(61) }, 'state', 'Use 60 characters or fewer.'],
    ['a pincode over 10 characters', { name: 'Invented Works', shortName: 'IW', pincode: '1'.repeat(11) }, 'pincode', 'Use 10 characters or fewer.'],
    ['a country over 60 characters', { name: 'Invented Works', shortName: 'IW', country: 'x'.repeat(61) }, 'country', 'Use 60 characters or fewer.'],
    ['a GSTIN over 20 characters', { name: 'Invented Works', shortName: 'IW', gstin: 'x'.repeat(21) }, 'gstin', 'Use 20 characters or fewer.'],
    ['two e-mail addresses in one box', { name: 'Invented Works', shortName: 'IW', email: 'a@invented.example.test; b@invented.example.test' }, 'email', 'Enter one e-mail address. A customer has one.'],
    ['an address over 500 characters', { name: 'Invented Works', shortName: 'IW', address: 'x'.repeat(501) }, 'address', 'Use 500 characters or fewer.'],
    // SQR-04: one phone row is one number, whatever separator it holds; the value is refused as typed and never split.
    ['a phone row with a comma', { name: 'Invented Works', shortName: 'IW', phones: ['+99 555 0101, +99 555 0102'] }, 'phones.0', 'Enter one phone number per row. Use Add phone number for the next one.'],
    ['a phone row with a semicolon', { name: 'Invented Works', shortName: 'IW', phones: ['+99 555 0101;+99 555 0102'] }, 'phones.0', 'Enter one phone number per row. Use Add phone number for the next one.'],
    ['a phone row with a slash', { name: 'Invented Works', shortName: 'IW', phones: ['+99 555 0101/0102'] }, 'phones.0', 'Enter one phone number per row. Use Add phone number for the next one.'],
    ['a phone row with a line break', { name: 'Invented Works', shortName: 'IW', phones: ['+99 555 0101', '+99 555 0102\n+99 555 0103'] }, 'phones.1', 'Enter one phone number per row. Use Add phone number for the next one.'],
    // SQR-15: control and hidden characters are a 422 under their own field, NUL included (it is a database error, never a 500).
    ['a NUL in a customer name', { name: 'Invented\u0000Works', shortName: 'IW' }, 'name', 'Enter the customer name without line breaks, hidden characters or other control characters.'],
    ['a line break in a customer name', { name: 'Invented\nWorks', shortName: 'IW' }, 'name', 'Enter the customer name without line breaks, hidden characters or other control characters.'],
    ['a NUL in a customer type', { name: 'Invented Works', shortName: 'IW', customerType: 'O\u0000EM' }, 'customerType', 'Enter the customer type without line breaks, hidden characters or other control characters.'],
    ['a tab in a state', { name: 'Invented Works', shortName: 'IW', state: 'Invented\tState' }, 'state', 'Enter the state without line breaks, hidden characters or other control characters.'],
    ['a zero-width space in a pincode', { name: 'Invented Works', shortName: 'IW', pincode: '00\u200b001' }, 'pincode', 'Enter the pincode without line breaks, hidden characters or other control characters.'],
    ['a NUL in a country', { name: 'Invented Works', shortName: 'IW', country: 'Invented\u0000Land' }, 'country', 'Enter the country without line breaks, hidden characters or other control characters.'],
    ['a NUL in a GSTIN', { name: 'Invented Works', shortName: 'IW', gstin: '00AAAAA0000A1Z\u0000' }, 'gstin', 'Enter the GSTIN without line breaks, hidden characters or other control characters.'],
    ['a NUL in an e-mail address', { name: 'Invented Works', shortName: 'IW', email: 'na\u0000me@example.test' }, 'email', 'Enter an e-mail address like name@company.com.'],
    ['a NUL in an address', { name: 'Invented Works', shortName: 'IW', address: 'Plot 0,\u0000Invented Road' }, 'address', 'Enter the address without hidden characters or other control characters. You can use more than one line.'],
    ['a NUL in a phone row', { name: 'Invented Works', shortName: 'IW', phones: ['+99 555 01\u000001'] }, 'phones.0', 'Enter the phone number without hidden characters or other control characters.'],
    ['a hand-made list of 101 phone rows', { name: 'Invented Works', shortName: 'IW', phones: Array.from({ length: 101 }, () => '') }, 'phones', 'A customer can have up to 10 phone numbers.'],
  ])('refuses %s with 422, names the field, and stores nothing', async (_what, body, field, message) => {
    const entries = harness.auditWorld.audit.committed.length;
    const customers = harness.masters.customers.length;
    const response = await POST(request('POST', body));
    expect(response.status).toBe(422);
    expect((await fieldMessages(response))[field]).toBe(message);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    expect(harness.masters.customers).toHaveLength(customers);
  });

  it('refuses a name another customer has, ignoring letter case, in the words of AC-1, and stores nothing', async () => {
    const entries = harness.auditWorld.audit.committed.length;
    const response = await POST(request('POST', { name: 'canary-customer-ALPHA', shortName: 'ZZ' }));
    expect(response.status).toBe(422);
    expect(await fieldMessages(response, 'NAME_TAKEN')).toEqual({ name: 'A customer with this name already exists.' });
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
  });

  it('refuses a short name another customer has, ignoring letter case, under shortName, naming no other customer, and stores and audits nothing (AC-14)', async () => {
    const entries = harness.auditWorld.audit.committed.length;
    const response = await POST(request('POST', { name: 'Invented Works', shortName: 'canarya' }));
    expect(response.status).toBe(422);
    expect(await fieldMessages(response, 'NAME_TAKEN')).toEqual({ shortName: 'A customer with this short name already exists.' });
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    expect(harness.masters.customers).toHaveLength(1);
  });

  it('keeps the short name of a deleted customer taken (the unique index covers every row)', async () => {
    const deleted = defined(harness.masters.customers[0]);
    deleted.deleted = true;
    const response = await POST(request('POST', { name: 'Invented Works', shortName: 'CanaryA' }));
    expect(response.status).toBe(422);
    expect(await fieldMessages(response, 'NAME_TAKEN')).toEqual({ shortName: 'A customer with this short name already exists.' });
  });

  it('refuses a key the route does not offer (a strict body), such as a deleted flag or an ID', async () => {
    for (const extra of [{ deletedAt: '2026-01-01' }, { id: ALPHA }, { rates: 'all' }]) {
      expect((await POST(request('POST', { name: 'Invented Works', shortName: 'IW', ...extra }))).status).toBe(422);
    }
    expect(harness.masters.customers).toHaveLength(1);
  });
});

describe('POST /api/v1/customers with rates typed on the New customer page (DL-754)', () => {
  it('stores the typed rates that differ and leaves every other rate at the default, in one master.created entry that lists the rates it was created with', async () => {
    harness.masters.records.forEach((item, index) => (item.defaultValue = `${index + 1}.00`));
    const before = harness.auditWorld.audit.committed.length;
    const response = await POST(request('POST', { name: 'Invented Works', shortName: 'IW', rates: [{ processItemId: FIRST_ITEM, value: '9.5' }, { processItemId: PERCENT_ITEM, value: '12' }] }));
    expect(response.status).toBe(201);
    const rates = z.array(record).parse(record.parse(await response.json())['rates']);
    expect(rates).toHaveLength(15);
    expect(rates.find((rate) => rate['processItemId'] === FIRST_ITEM)).toMatchObject({ value: '9.50', defaultValue: '1.00' });
    expect(rates.find((rate) => rate['processItemId'] === PERCENT_ITEM)?.['value']).toBe('12.00');
    expect(rates.filter((rate) => rate['value'] !== rate['defaultValue'])).toHaveLength(2);
    const entries = entriesSince(before);
    expect(entries.map((row) => row.event)).toEqual(['master.created']);
    const listed = customerSide(defined(entries[0]).after).rates;
    expect(listed).toHaveLength(15);
    expect(listed.find((rate) => rate.processItemId === FIRST_ITEM)?.value).toBe('9.50');
  });

  it('a rate typed as its default, and an empty list, store the same as no rates at all', async () => {
    harness.masters.records.forEach((item, index) => (item.defaultValue = `${index + 1}.00`));
    const response = await POST(request('POST', { name: 'Invented Works', shortName: 'IW', rates: [{ processItemId: FIRST_ITEM, value: '1' }] }));
    expect(response.status).toBe(201);
    expect(z.array(record).parse(record.parse(await response.json())['rates']).filter((rate) => rate['value'] !== rate['defaultValue'])).toHaveLength(0);
    expect((await POST(request('POST', { name: 'Other Works', shortName: 'OW', rates: [] }))).status).toBe(201);
  });

  it.each([
    ['three decimals', { processItemId: FIRST_ITEM, value: '1.234' }],
    ['a negative number', { processItemId: FIRST_ITEM, value: '-1' }],
    ['text', { processItemId: PERCENT_ITEM, value: 'many' }],
  ])('refuses a rate with %s with 422 under the rate, and stores and audits nothing', async (_what, rate) => {
    const entries = harness.auditWorld.audit.committed.length;
    const response = await POST(request('POST', { name: 'Invented Works', shortName: 'IW', rates: [rate] }));
    expect(response.status).toBe(422);
    expect(await fieldMessages(response)).toEqual({ 'rates.0.value': 'Enter a number, 0 or more, with up to 2 decimals.' });
    expect(harness.masters.customers).toHaveLength(1);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
  });

  it('answers 409 RATES_CHANGED for a rate that is no longer a Process Master item, 422 for a rate named twice or a body that is not a list, and adds nobody', async () => {
    const gone = await POST(request('POST', { name: 'Invented Works', shortName: 'IW', rates: [{ processItemId: UNKNOWN_ID, value: '1.00' }] }));
    expect(gone.status).toBe(409);
    expect(record.parse(await gone.json())['code']).toBe('RATES_CHANGED');
    const twice = [{ processItemId: FIRST_ITEM, value: '1.00' }, { processItemId: FIRST_ITEM, value: '2.00' }];
    expect((await POST(request('POST', { name: 'Invented Works', shortName: 'IW', rates: twice }))).status).toBe(422);
    expect((await POST(request('POST', { name: 'Invented Works', shortName: 'IW', rates: [{ processItemId: FIRST_ITEM, value: '1.00', extra: true }] }))).status).toBe(422);
  });
});

describe('PATCH /api/v1/customers/{id}: the short name (CR-01 item 6, AC-14, AC-17)', () => {
  it('changes the short name: 200, one master.edited entry with the short name before and after, no contact name and no rate', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await PATCH(request('PATCH', { shortName: ' NewShort ' }, `/api/v1/customers/${ALPHA}`), withId(ALPHA));
    expect(response.status).toBe(200);
    expect(record.parse(await response.json())).toMatchObject({ shortName: 'NewShort' });
    const entries = entriesSince(before);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      event: 'master.edited',
      before: { name: 'Canary-Customer-Alpha', shortName: 'CANARYA', details: ['shortName'], rates: [] },
      after: { name: 'Canary-Customer-Alpha', shortName: 'NewShort', details: ['shortName'], rates: [] },
    });
  });

  it('writes nothing for the same short name again, with the same case and spaces around it', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await PATCH(request('PATCH', { shortName: ' CANARYA ' }, `/api/v1/customers/${ALPHA}`), withId(ALPHA));
    expect(response.status).toBe(200);
    expect(entriesSince(before)).toHaveLength(0);
  });

  it('refuses a short name that is blank, too long or taken by another customer, ignoring letter case, with the field named', async () => {
    harness.masters.customers.push(fakeCustomer(harness.masters.records, 'Invented Second', {}, { shortName: 'SECOND' }));
    const path = `/api/v1/customers/${ALPHA}`;
    expect((await fieldMessages(await PATCH(request('PATCH', { shortName: ' ' }, path), withId(ALPHA))))['shortName']).toBe('Enter a short name.');
    expect((await fieldMessages(await PATCH(request('PATCH', { shortName: 'S'.repeat(11) }, path), withId(ALPHA))))['shortName']).toBe('Keep the short name under 10 characters.');
    const taken = await PATCH(request('PATCH', { shortName: 'second' }, path), withId(ALPHA));
    expect(taken.status).toBe(422);
    expect(await fieldMessages(taken, 'NAME_TAKEN')).toEqual({ shortName: 'A customer with this short name already exists.' });
  });
});

describe('PATCH /api/v1/customers/{id} (AC-2, AC-6)', () => {
  it('sets a rate: 200, the customer as it is now, and one master.edited entry with only that rate, old value before and new value after', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await PATCH(request('PATCH', { rates: [{ processItemId: FIRST_ITEM, value: '8.5' }] }, `/api/v1/customers/${ALPHA}`), withId(ALPHA));
    expect(response.status).toBe(200);
    const rates = z.array(record).parse(record.parse(await response.json())['rates']);
    expect(rates.find((rate) => rate['processItemId'] === FIRST_ITEM)?.['value']).toBe('8.50');
    const entry = defined(entriesSince(before)[0]);
    expect(entry).toMatchObject({ event: 'master.edited', objectType: 'customer', objectLabel: 'Canary-Customer-Alpha' });
    expect(entry.before).toMatchObject({ details: [], rates: [{ processItemId: FIRST_ITEM, value: '881.37' }] });
    expect(entry.after).toMatchObject({ details: [], rates: [{ processItemId: FIRST_ITEM, value: '8.50' }] });
  });

  it('changes the name and clears the numbers with an empty list, and names the changed fields on both sides of the entry', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await PATCH(request('PATCH', { name: 'Renamed Works', phones: [], email: 'new@invented.example.test' }), withId(ALPHA));
    expect(response.status).toBe(200);
    expect(record.parse(await response.json())).toMatchObject({ name: 'Renamed Works', phone: null, phones: [], email: 'new@invented.example.test' });
    const entry = defined(entriesSince(before)[0]);
    expect(entry).toMatchObject({ objectLabel: 'Renamed Works', before: { name: 'Canary-Customer-Alpha', details: ['email', 'phones'] }, after: { name: 'Renamed Works', details: ['email', 'phones'] } });
  });

  it('refuses the legacy phone field on a change with 422, and changes nothing', async () => {
    const response = await PATCH(request('PATCH', { phone: '+99 555 0142' }), withId(ALPHA));
    expect(response.status).toBe(422);
    expect(defined(harness.masters.customers[0]).phone).toBe(CUSTOMER_CANARY_PHONE);
  });

  it('writes no entry for a save that changes nothing: the same values, rates typed as stored', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const same = await PATCH(request('PATCH', { name: ' Canary-Customer-Alpha ', phones: [CUSTOMER_CANARY_PHONE], rates: [{ processItemId: FIRST_ITEM, value: '881.37' }] }), withId(ALPHA));
    expect(same.status).toBe(200);
    expect(entriesSince(before)).toEqual([]);
  });

  it.each([
    ['three decimals', { processItemId: FIRST_ITEM, value: '1.234' }, 'Enter a number, 0 or more, with up to 2 decimals.'],
    ['a negative number', { processItemId: FIRST_ITEM, value: '-1' }, 'Enter a number, 0 or more, with up to 2 decimals.'],
    ['text', { processItemId: FIRST_ITEM, value: 'many' }, 'Enter a number, 0 or more, with up to 2 decimals.'],
    ['three decimals on a percent rate', { processItemId: PERCENT_ITEM, value: '11.555' }, 'Enter a number, 0 or more, with up to 2 decimals.'],
  ])('refuses a rate with %s with 422 under the rate, and changes nothing', async (_what, rate, message) => {
    const entries = harness.auditWorld.audit.committed.length;
    const response = await PATCH(request('PATCH', { rates: [rate] }), withId(ALPHA));
    expect(response.status).toBe(422);
    expect(await fieldMessages(response)).toEqual({ 'rates.0.value': message });
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
  });

  it('accepts a whole number and a number with decimals on a percent rate, and zero on any rate', async () => {
    const response = await PATCH(request('PATCH', { rates: [{ processItemId: PERCENT_ITEM, value: '12.5' }, { processItemId: FIRST_ITEM, value: '0' }] }), withId(ALPHA));
    expect(response.status).toBe(200);
    const rates = z.array(record).parse(record.parse(await response.json())['rates']);
    expect(rates.find((rate) => rate['processItemId'] === PERCENT_ITEM)?.['value']).toBe('12.50');
    expect(rates.find((rate) => rate['processItemId'] === FIRST_ITEM)?.['value']).toBe('0.00');
  });

  it('answers 409 RATES_CHANGED for a rate the customer does not have, and 422 for a body that is empty, has an unknown key, or names a rate twice', async () => {
    const gone = await PATCH(request('PATCH', { rates: [{ processItemId: UNKNOWN_ID, value: '1.00' }] }), withId(ALPHA));
    expect(gone.status).toBe(409);
    expect(record.parse(await gone.json())['code']).toBe('RATES_CHANGED');
    expect((await PATCH(request('PATCH', {}), withId(ALPHA))).status).toBe(422);
    expect((await PATCH(request('PATCH', { deletedAt: null }), withId(ALPHA))).status).toBe(422);
    const twice = [{ processItemId: FIRST_ITEM, value: '1.00' }, { processItemId: FIRST_ITEM, value: '2.00' }];
    expect((await PATCH(request('PATCH', { rates: twice }), withId(ALPHA))).status).toBe(422);
  });

  it('answers 404 for an unknown ID, and 422 for one that is not a UUID', async () => {
    expect((await PATCH(request('PATCH', { name: 'Anything' }), withId(UNKNOWN_ID))).status).toBe(404);
    expect((await PATCH(request('PATCH', { name: 'Anything' }), withId('not-an-id'))).status).toBe(422);
  });
});

describe('POST /api/v1/customers/{id}/reset-rates (AC-3, AC-6)', () => {
  it('resets every rate that differs to the current default: 200, the customer and the count, and one master.edited entry with no contact and only those rates', async () => {
    const before = harness.auditWorld.audit.committed.length;
    const response = await RESET(request('POST', undefined, `/api/v1/customers/${ALPHA}/reset-rates`), withId(ALPHA));
    expect(response.status).toBe(200);
    const body = record.parse(await response.json());
    expect(body['count']).toBe(2);
    const rates = z.array(record).parse(record.parse(body['customer'])['rates']);
    expect(rates.every((rate) => rate['value'] === rate['defaultValue'])).toBe(true);
    const entry = defined(entriesSince(before)[0]);
    expect(entry).toMatchObject({ event: 'master.edited', objectType: 'customer', before: { details: [] }, after: { details: [] } });
    expect(customerSide(entry.before).rates).toHaveLength(2);
  });

  it('is idempotent: the second reset is a count of 0 and writes no entry', async () => {
    await RESET(request('POST'), withId(ALPHA));
    const before = harness.auditWorld.audit.committed.length;
    const response = await RESET(request('POST'), withId(ALPHA));
    expect(response.status).toBe(200);
    expect(record.parse(await response.json())['count']).toBe(0);
    expect(entriesSince(before)).toEqual([]);
  });

  it('answers 404 for an unknown ID and writes nothing', async () => {
    const entries = harness.auditWorld.audit.committed.length;
    expect((await RESET(request('POST'), withId(UNKNOWN_ID))).status).toBe(404);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
  });
});

describe('GET /api/v1/options/customers (AC-5)', () => {
  it.each(['ADMIN', 'LEAD', 'ENGINEER'] as const)('as %s: IDs and names only, through a strict schema, with no contact detail and no rate', async (role) => {
    harness.signInAs(role);
    const response = await GET_OPTIONS(request('GET', undefined, '/api/v1/options/customers'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const text = await response.text();
    const body = record.parse(JSON.parse(text));
    expect(Object.keys(body)).toEqual(['options']);
    expect(z.array(record).parse(body['options'])).toEqual([{ id: ALPHA, name: 'Canary-Customer-Alpha' }]);
    for (const secret of [CUSTOMER_CANARY_PHONE, ...CUSTOMER_CANARY_DETAIL_VALUES, '881.37', '882.37']) expect(text).not.toContain(secret);
  });
});
