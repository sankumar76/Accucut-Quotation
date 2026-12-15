import { describe, expect, it } from 'vitest';

import { FieldValidationError } from '@/lib/errors';
import { createAuditService } from '@/server/services/audit-service';
import { createMastersService } from '@/server/services/masters-service';

import { customerSide } from '../support/customer-audit-side';
import { defined } from '../support/defined';
import { createFakeAuditWorld } from '../support/fake-audit';
import { createFakeMasterRepository, seedRecords } from '../support/fake-masters';
import { seedConfig } from '../support/seed-config';
import { refusal } from '../support/user-service-fixture';

/**
 * CR-04 story 14.01 (AQP-582; AQP-590; AC-1, AC-2, AC-6, AC-7, AC-8) over in-memory storage and the real audit service: the five new details and the phone list are saved and read back, the legacy
 * `phone` follows the list (the dual write), the audit entry names the fields and holds no value, a limit refuses with the field's message, and a refused save stores nothing. The real tables, the
 * `updated_at` bump and the late failure are `tests/integration/masters/customer-details.test.ts`. Every name, number and address is invented.
 */

const CONTEXT = { actorId: '00000000-0000-4000-8000-abcdef000001', actorLabel: 'Invented Admin', requestId: 'req-0a0b0c0d' } as const;

function build() {
  const world = createFakeAuditWorld();
  const masters = createFakeMasterRepository(seedRecords().map((record, index) => ({ ...record, defaultValue: `${index + 1}.37` })));
  const service = createMastersService({
    masters,
    transactions: world.transactions,
    audit: createAuditService({ audit: world.audit }),
    currentConfiguration: () => Promise.resolve(seedConfig),
  });
  return { world, masters, service };
}

const NEW = { name: 'Invented Pumps Pvt Ltd', shortName: 'INVPUMP', phone: null, email: null, address: null } as const;

describe('an add with the new details and a phone list (AC-1)', () => {
  it('stores the five details and the numbers in typed order, and joins them with ", " into the legacy phone', async () => {
    const { masters, service } = build();
    const created = await service.createCustomer(CONTEXT, {
      ...NEW,
      customerType: 'OEM',
      state: 'Invented State',
      pincode: '000001',
      country: 'Invented Land',
      gstin: '00aaaaa0000a1z0',
      phones: ['+99 555 0101', ' +99 555 0102 ', '+99 555 0101', ''],
    });
    expect(created.phones).toEqual(['+99 555 0101', '+99 555 0102']);
    expect(created).toMatchObject({ customerType: 'OEM', state: 'Invented State', pincode: '000001', country: 'Invented Land', gstin: '00AAAAA0000A1Z0', phone: '+99 555 0101, +99 555 0102' });
    expect(defined(masters.customers[0]).phones).toEqual(['+99 555 0101', '+99 555 0102']);
    expect((await service.getCustomer(created.id)).phones).toEqual(['+99 555 0101', '+99 555 0102']);
  });

  it('reads an older caller\'s phone as a list through the one split, so "a, b" is two numbers', async () => {
    const { service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, phone: '+99 555 0101; +99 555 0102' });
    expect(created.phones).toEqual(['+99 555 0101', '+99 555 0102']);
    expect(created.phone).toBe('+99 555 0101, +99 555 0102');
  });

  it('stores a detail left out or blank as not given, never as an empty text', async () => {
    const { service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, state: '   ' });
    expect(created).toMatchObject({ customerType: null, state: null, pincode: null, country: null, gstin: null, phone: null });
    expect(created.phones).toEqual([]);
  });
});

describe('the limits refuse with the field\'s own message and store nothing (AC-8, BR-092)', () => {
  it.each([
    ['customerType', 41, 'Use 40 characters or fewer.'],
    ['address', 501, 'Use 500 characters or fewer.'],
    ['state', 61, 'Use 60 characters or fewer.'],
    ['pincode', 11, 'Use 10 characters or fewer.'],
    ['country', 61, 'Use 60 characters or fewer.'],
    ['gstin', 21, 'Use 20 characters or fewer.'],
  ] as const)('%s over its limit', async (field, length, message) => {
    const { masters, service } = build();
    const error = await refusal(service.createCustomer(CONTEXT, { ...NEW, [field]: 'x'.repeat(length) }));
    expect(error).toBeInstanceOf(FieldValidationError);
    expect(error).toMatchObject({ fields: [{ field, message }] });
    expect(masters.customers).toHaveLength(0);
  });

  it('an eleventh phone number, and a number over 30 characters, name the list and the entry', async () => {
    const { masters, service } = build();
    const eleven = Array.from({ length: 11 }, (_, index) => `+99 555 01${String(index).padStart(2, '0')}`);
    expect(await refusal(service.createCustomer(CONTEXT, { ...NEW, phones: eleven }))).toMatchObject({ fields: [{ field: 'phones', message: 'A customer can have up to 10 phone numbers.' }] });
    expect(await refusal(service.createCustomer(CONTEXT, { ...NEW, phones: ['1'.repeat(31)] }))).toMatchObject({ fields: [{ field: 'phones.0', message: 'Use 30 characters or fewer.' }] });
    expect(masters.customers).toHaveLength(0);
  });

  it('two e-mail addresses in one are refused with the one-address message', async () => {
    const { service } = build();
    expect(await refusal(service.createCustomer(CONTEXT, { ...NEW, email: 'a@example.test, b@example.test' }))).toMatchObject({
      fields: [{ field: 'email', message: 'Enter one e-mail address. A customer has one.' }],
    });
  });

  it('a malformed GSTIN, pincode or country is saved: W01 to W03 warn and never block (BR-089)', async () => {
    const { service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, gstin: 'NOT-A-GSTIN', pincode: '12', country: '91' });
    expect(created).toMatchObject({ gstin: 'NOT-A-GSTIN', pincode: '12', country: '91' });
  });
});

describe('an edit changes the list and the legacy phone together (AC-2, sizing 2.5)', () => {
  it('replaces the list, keeps the order given, and rewrites the joined phone', async () => {
    const { masters, service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, phones: ['+99 555 0101', '+99 555 0102'] });
    const saved = await service.updateCustomer(CONTEXT, created.id, { phones: ['+99 555 0102', '+99 555 0103'] });
    expect(saved.phones).toEqual(['+99 555 0102', '+99 555 0103']);
    expect(defined(masters.customers[0])).toMatchObject({ phones: ['+99 555 0102', '+99 555 0103'], phone: '+99 555 0102, +99 555 0103' });
  });

  it('removing every number clears the list and the legacy phone', async () => {
    const { masters, service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, phones: ['+99 555 0101'] });
    await service.updateCustomer(CONTEXT, created.id, { phones: [] });
    expect(defined(masters.customers[0])).toMatchObject({ phones: [], phone: null });
  });

  it('a new order of the same numbers is a change, and the same list again is none', async () => {
    const { world, service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, phones: ['+99 555 0101', '+99 555 0102'] });
    const entries = world.audit.committed.length;
    await service.updateCustomer(CONTEXT, created.id, { phones: ['+99 555 0101', '+99 555 0102'] });
    expect(world.audit.committed).toHaveLength(entries);
    await service.updateCustomer(CONTEXT, created.id, { phones: ['+99 555 0102', '+99 555 0101'] });
    expect(world.audit.committed).toHaveLength(entries + 1);
  });

  it('a legacy phone in a change is read as the list it means', async () => {
    const { masters, service } = build();
    const created = await service.createCustomer(CONTEXT, NEW);
    await service.updateCustomer(CONTEXT, created.id, { phone: '+99 555 0101 / +99 555 0102' });
    expect(defined(masters.customers[0]).phones).toEqual(['+99 555 0101', '+99 555 0102']);
  });

  it('a refused edit changes nothing and writes no entry', async () => {
    const { world, masters, service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, phones: ['+99 555 0101'], state: 'Invented State' });
    const entries = world.audit.committed.length;
    await refusal(service.updateCustomer(CONTEXT, created.id, { state: 'x'.repeat(61), phones: ['+99 555 0199'] }));
    expect(defined(masters.customers[0])).toMatchObject({ phones: ['+99 555 0101'], state: 'Invented State' });
    expect(world.audit.committed).toHaveLength(entries);
  });
});

describe('the audit entry names the fields and holds no value (AC-7, DL-742)', () => {
  it('an edit lists the names of what changed, with the Code and Name only, and no phone, address or GSTIN anywhere in the entry', async () => {
    const { world, service } = build();
    const created = await service.createCustomer(CONTEXT, NEW);
    const entries = world.audit.committed.length;
    await service.updateCustomer(CONTEXT, created.id, { gstin: '00AAAAA0000A1Z0', address: '12 Invented Road', phones: ['+99 555 0188'], customerType: 'OEM' });
    const entry = defined(world.audit.committed[entries]);
    expect(entry.event).toBe('master.edited');
    expect(customerSide(entry.after).details).toEqual(['customerType', 'address', 'gstin', 'phones']);
    expect(customerSide(entry.before).details).toEqual(['customerType', 'address', 'gstin', 'phones']);
    expect(customerSide(entry.after)).toMatchObject({ name: NEW.name, shortName: NEW.shortName });
    const stored = JSON.stringify([entry.before, entry.after]);
    for (const value of ['+99 555 0188', '12 Invented Road', '00AAAAA0000A1Z0', 'OEM']) expect(stored).not.toContain(value);
  });

  it('an add names the fields that were given, a hand add carries no via, and a reset names none', async () => {
    const { world, service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, state: 'Invented State', phones: ['+99 555 0101'] });
    const added = defined(world.audit.committed.at(-1));
    expect(added.event).toBe('master.created');
    expect(customerSide(added.after).details).toEqual(['state', 'phones']);
    expect(customerSide(added.after).via).toBeUndefined();
    await service.updateCustomer(CONTEXT, created.id, { rates: [{ processItemId: '00000000-0000-4000-8000-000400000001', value: '9.5' }] });
    expect(customerSide(defined(world.audit.committed.at(-1)).after).details).toEqual([]);
  });
});

describe('the rates of an add (DL-754: the New customer page draws the rates card)', () => {
  const FIRST_ITEM = '00000000-0000-4000-8000-000400000001';

  it('lists the rates a new customer would start with: every Process Master item in its order, at its current default', async () => {
    const { masters, service } = build();
    const listed = await service.listDefaultRates();
    expect(listed.map((rate) => rate.processItemId)).toEqual(masters.records.map((item) => item.id));
    for (const rate of listed) expect(rate.value).toBe(rate.defaultValue);
    expect(defined(listed[0]).defaultValue).toBe('1.37');
  });

  it('sets the typed rates that differ in the same add, keeps the rest at the default, and writes one entry that lists the values it was created with', async () => {
    const { world, service } = build();
    const created = await service.createCustomer(CONTEXT, { ...NEW, rates: [{ processItemId: FIRST_ITEM, value: '9.5' }, { processItemId: defined((await service.listDefaultRates())[1]).processItemId, value: '2.37' }] });
    expect(created.rates.filter((rate) => rate.value !== rate.defaultValue).map((rate) => [rate.processItemId, rate.value])).toEqual([[FIRST_ITEM, '9.50']]);
    expect(world.audit.committed).toHaveLength(1);
    expect(customerSide(defined(world.audit.committed[0]).after).rates.find((rate) => rate.processItemId === FIRST_ITEM)?.value).toBe('9.50');
    expect((await service.getCustomer(created.id)).rates.find((rate) => rate.processItemId === FIRST_ITEM)?.value).toBe('9.50');
  });

  it('refuses a bad typed value under rates.<index>.value before anything is stored, and a rate that is no longer an item with RATES_CHANGED', async () => {
    const { masters, world, service } = build();
    const bad = await refusal(service.createCustomer(CONTEXT, { ...NEW, rates: [{ processItemId: FIRST_ITEM, value: '1.234' }] }));
    expect(bad).toBeInstanceOf(FieldValidationError);
    expect(bad).toMatchObject({ fields: [{ field: 'rates.0.value' }] });
    expect(masters.customers).toHaveLength(0);
    expect(world.audit.committed).toHaveLength(0);
    const gone = await refusal(service.createCustomer(CONTEXT, { ...NEW, rates: [{ processItemId: '00000000-0000-4000-8000-00000000dead', value: '1.00' }] }));
    expect(gone).toMatchObject({ code: 'RATES_CHANGED' });
    // The database rolls the add back with the refused rate; the fake keeps no transaction, so only the audit (which commits with the transaction) shows it here.
    expect(world.audit.committed).toHaveLength(0);
  });
});
