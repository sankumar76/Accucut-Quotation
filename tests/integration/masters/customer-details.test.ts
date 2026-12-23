import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { splitPhoneList } from '@/lib/masters/customer-details';
import { createTransactionRunner } from '@/server/repositories/transaction';

import { contextOf, entriesFor, entryCount, insertPersonAsOwner, openAuditDatabase, type AuditDatabase } from '../../support/audit-database';
import { customerSide } from '../../support/customer-audit-side';
import { defined } from '../../support/defined';
import { createLateFailingRunner } from '../../support/late-failure-runner';
import { refusal } from '../../support/user-service-fixture';

import { openCustomerDefaults, resetCustomerTables } from './customers-support';

/**
 * CR-04 story 14.01 (AQP-582, AQP-590; AC-1, AC-2, AC-4, AC-6, AC-7, AC-8, C4-3) against real PostgreSQL in a throwaway database: the five new details and the phone list over the real repositories.
 * What is proved here and not by the unit tests: the numbers are stored one row each in typed order and read back in it, `customers.phone` is the list joined with ", " and `updated_at` moves on every
 * change of the numbers (the dual write), a change and its entry commit together or not at all, the entry holds no value (checked on the stored text), the limits of the lib are the only limits (a long
 * value is stored whole), `master.restored` is written by the real audit service and read back, and the origin line reads the latest entry through `idx_audit_log_object`. Every name and number is invented.
 */

let db: AuditDatabase;
let adminId: string;
const by = () => contextOf(adminId);

const NEW = { name: 'Invented Pumps Pvt Ltd', shortName: 'INVPUMP', phone: null, email: null, address: null } as const;

beforeAll(async () => {
  db = await openAuditDatabase();
  adminId = await insertPersonAsOwner(db, 'Admin', 'ADMIN');
  await db.users.list();
});

afterAll(async () => {
  await db.close();
});

beforeEach(() => openCustomerDefaults(db));
afterEach(() => resetCustomerTables(db));

const phoneRows = async (customerId: string) =>
  (await db.owner.query<{ position: number; number: string }>('SELECT position, number FROM customer_phones WHERE customer_id = $1::uuid ORDER BY position', [customerId])).rows;

const customerRow = async (customerId: string) =>
  defined(
    (
      await db.owner.query<{ phone: string | null; customer_type: string | null; state: string | null; pincode: string | null; country: string | null; gstin: string | null; updated_at: Date }>(
        'SELECT phone, customer_type, state, pincode, country, gstin, updated_at FROM customers WHERE id = $1::uuid',
        [customerId],
      )
    ).rows[0],
  );

describe('an add stores the details and the numbers (AC-1, C4-3)', () => {
  it('writes the five details, one row per number in typed order, and the joined legacy phone', async () => {
    const created = await db.mastersService.createCustomer(by(), {
      ...NEW,
      customerType: 'OEM',
      state: 'Invented State',
      pincode: '000001',
      country: 'Invented Land',
      gstin: '00aaaaa0000a1z0',
      phones: ['+99 555 0102', '+99 555 0101'],
    });
    expect(await phoneRows(created.id)).toEqual([
      { position: 1, number: '+99 555 0102' },
      { position: 2, number: '+99 555 0101' },
    ]);
    expect(await customerRow(created.id)).toMatchObject({ phone: '+99 555 0102, +99 555 0101', customer_type: 'OEM', state: 'Invented State', pincode: '000001', country: 'Invented Land', gstin: '00AAAAA0000A1Z0' });
    const read = await db.mastersService.getCustomer(created.id);
    expect(read.phones).toEqual(['+99 555 0102', '+99 555 0101']);
    expect(read).toMatchObject({ customerType: 'OEM', state: 'Invented State', pincode: '000001', country: 'Invented Land', gstin: '00AAAAA0000A1Z0' });
  });

  it('keeps a long value whole: the limits are the lib\'s and the database has none (Q-49)', async () => {
    const long = 'x'.repeat(4_000);
    const created = await db.owner.query<{ id: string }>("INSERT INTO customers (name, short_name, state) VALUES ('Invented Long', 'INVLONG', $1) RETURNING id::text AS id", [long]);
    expect(defined((await customerRow(defined(created.rows[0]).id)).state)).toHaveLength(4_000);
  });
});

describe('an edit replaces the list and moves updated_at (AC-2, dual write)', () => {
  it('replaces the numbers, joins them into the legacy phone and bumps updated_at', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0101', '+99 555 0102'] });
    const first = (await customerRow(created.id)).updated_at;
    await new Promise((resolve) => setTimeout(resolve, 20));
    await db.mastersService.updateCustomer(by(), created.id, { phones: ['+99 555 0103'] });
    expect(await phoneRows(created.id)).toEqual([{ position: 1, number: '+99 555 0103' }]);
    const row = await customerRow(created.id);
    expect(row.phone).toBe('+99 555 0103');
    expect(row.updated_at.getTime()).toBeGreaterThan(first.getTime());
  });

  it('removing every number leaves no row and a null legacy phone', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0101'] });
    await db.mastersService.updateCustomer(by(), created.id, { phones: [] });
    expect(await phoneRows(created.id)).toEqual([]);
    expect((await customerRow(created.id)).phone).toBeNull();
  });

  it('the legacy joined phone splits back into the same list (one rule for the copy, the list and the page)', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0101', '+99 555 0102', '+99 555 0103'] });
    expect(splitPhoneList(defined((await customerRow(created.id)).phone))).toEqual((await phoneRows(created.id)).map((row) => row.number));
  });

  it('a number repeated or a position taken twice is refused by the table, not the service', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0101'] });
    await expect(db.owner.query("INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, 1, '+99 555 0109')", [created.id])).rejects.toMatchObject({
      constraint: 'uq_customer_phones_customer_id_position',
    });
    await expect(db.owner.query("INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, 2, '   ')", [created.id])).rejects.toMatchObject({
      constraint: 'ck_customer_phones_number_not_blank',
    });
  });
});

describe('a change and its entry commit together or not at all (AC-6, DEF-017)', () => {
  it('a failure after the entry was written leaves the old numbers, the old legacy phone and no entry', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0101'] });
    const entries = await entryCount(db);
    const failure = new Error('a failure after the entry was written');
    const failing = db.buildMastersService({ transactions: createLateFailingRunner(createTransactionRunner(db.prisma), failure) });
    await expect(failing.updateCustomer(by(), created.id, { phones: ['+99 555 0102'], state: 'Invented State' })).rejects.toThrow(failure.message);
    expect(await phoneRows(created.id)).toEqual([{ position: 1, number: '+99 555 0101' }]);
    expect(await customerRow(created.id)).toMatchObject({ phone: '+99 555 0101', state: null });
    expect(await entryCount(db)).toBe(entries);
  });

  it('a refused save (a limit) changes nothing and writes no entry', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0101'] });
    const entries = await entryCount(db);
    await refusal(db.mastersService.updateCustomer(by(), created.id, { phones: ['+99 555 0102'], state: 'x'.repeat(61) }));
    expect(await phoneRows(created.id)).toEqual([{ position: 1, number: '+99 555 0101' }]);
    expect(await entryCount(db)).toBe(entries);
  });
});

describe('the audit entry holds names and no value (AC-7, DL-742)', () => {
  it('an add and an edit store the Code and the Name, the field names, and none of the values, on the stored text', async () => {
    const created = await db.mastersService.createCustomer(by(), { ...NEW, phones: ['+99 555 0177'], address: '7 Invented Road', gstin: '00AAAAA0000A1Z0', email: 'invented@example.test' });
    await db.mastersService.updateCustomer(by(), created.id, { phones: ['+99 555 0178'], state: 'Invented State', pincode: '000042' });
    const entries = (await entriesFor(db, created.id)).filter((entry) => entry.event !== 'master.restored');
    expect(entries.map((entry) => entry.event)).toEqual(['master.created', 'master.edited']);
    expect(customerSide(defined(entries[0]).after).details).toEqual(['address', 'email', 'gstin', 'phones']);
    expect(customerSide(defined(entries[1]).after).details).toEqual(['state', 'pincode', 'phones']);
    for (const entry of entries) {
      const text = `${entry.before_text ?? ''}${entry.after_text ?? ''}`;
      for (const value of ['+99 555 0177', '+99 555 0178', '7 Invented Road', '00AAAAA0000A1Z0', 'invented@example.test', 'Invented State', '000042']) expect(text).not.toContain(value);
      expect(text).toContain(NEW.name);
    }
  });
});

describe('master.restored and the origin line (AC-4, sizing 3.7 and 4.4)', () => {
  const base = { name: NEW.name, shortName: NEW.shortName, rates: [] };
  const restoreState = { ...base, details: ['state' as const], via: 'import' as const };
  const object = (customerId: string) => ({ id: customerId, label: NEW.name });

  /** The entries the import's confirm step writes, through the real audit service (the import itself is story 14.04). */
  async function writeRestore(customerId: string) {
    await db.transactions.run((tx) => db.audit.record(tx, { event: 'master.restored', objectType: 'customer', object: object(customerId), ...by(), before: { ...base, details: [] }, after: restoreState }));
  }

  async function writeImportAdd(customerId: string) {
    await db.transactions.run((tx) => db.audit.record(tx, { event: 'master.created', objectType: 'customer', object: object(customerId), ...by(), before: null, after: { ...base, details: [], via: 'import' as const } }));
  }

  it('writes a master.restored entry through the real audit service, read back with its state and via import', async () => {
    const created = await db.mastersService.createCustomer(by(), NEW);
    await writeRestore(created.id);
    const entry = defined((await entriesFor(db, created.id)).find((row) => row.event === 'master.restored'));
    expect(entry).toMatchObject({ object_type: 'customer', object_label: NEW.name });
    expect(customerSide(entry.after)).toMatchObject({ via: 'import', details: ['state'] });
  });

  it('reads the latest entry only: none, a hand add, an import add, a restore, then a later edit hiding it', async () => {
    const created = await db.mastersService.createCustomer(by(), NEW);
    expect(await db.mastersService.getCustomerOrigin(created.id)).toBeNull();
    const none = await db.owner.query<{ id: string }>("INSERT INTO customers (name, short_name) VALUES ('Invented No Entry', 'NOENTRY') RETURNING id::text AS id");
    expect(await db.mastersService.getCustomerOrigin(defined(none.rows[0]).id)).toBeNull();
    await writeImportAdd(created.id);
    expect(await db.mastersService.getCustomerOrigin(created.id)).toMatchObject({ kind: 'added' });
    await writeRestore(created.id);
    expect(await db.mastersService.getCustomerOrigin(created.id)).toMatchObject({ kind: 'restored' });
    await db.mastersService.updateCustomer(by(), created.id, { state: 'Invented State' });
    expect(await db.mastersService.getCustomerOrigin(created.id)).toBeNull();
  });
});

describe('an add with the rates typed on the New customer page (DL-754)', () => {
  const ratesOf = async (customerId: string) =>
    (
      await db.owner.query<{ process_item_id: string; value: string; default_value: string }>(
        `SELECT cr.process_item_id::text AS process_item_id, cr.value::text AS value, pi.default_value::text AS default_value
         FROM customer_rates cr JOIN process_items pi ON pi.id = cr.process_item_id WHERE cr.customer_id = $1::uuid`,
        [customerId],
      )
    ).rows;
  const customerCount = async () => Number(defined((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM customers')).rows[0]).n);

  it('stores the typed rate beside the defaults copied for the rest, with one entry, so the list counts one that differs', async () => {
    const [first] = await db.mastersService.listDefaultRates();
    const item = defined(first);
    const created = await db.mastersService.createCustomer(by(), { ...NEW, rates: [{ processItemId: item.processItemId, value: '99.5' }] });
    const stored = await ratesOf(created.id);
    expect(stored).toHaveLength((await db.mastersService.listDefaultRates()).length);
    expect(stored.filter((row) => Number(row.value) !== Number(row.default_value)).map((row) => [row.process_item_id, Number(row.value)])).toEqual([[item.processItemId, 99.5]]);
    expect((await entriesFor(db, created.id)).map((entry) => entry.event)).toEqual(['master.created']);
    const listed = (await db.mastersService.listCustomers()).find((row) => row.id === created.id);
    expect(listed?.differ).toBe(1);
  });

  it('a late failure after the rate was set stores no customer, no number, no rate and no entry', async () => {
    const [first] = await db.mastersService.listDefaultRates();
    const entries = await entryCount(db);
    const failure = new Error('a failure after the entry was written');
    const failing = db.buildMastersService({ transactions: createLateFailingRunner(createTransactionRunner(db.prisma), failure) });
    await expect(failing.createCustomer(by(), { ...NEW, phones: ['+99 555 0101'], rates: [{ processItemId: defined(first).processItemId, value: '99.5' }] })).rejects.toThrow(failure.message);
    expect(await customerCount()).toBe(0);
    expect(Number(defined((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM customer_rates')).rows[0]).n)).toBe(0);
    expect(await entryCount(db)).toBe(entries);
  });

  it('a rate that is no longer a Process Master item refuses the add with RATES_CHANGED and stores nothing', async () => {
    const entries = await entryCount(db);
    const error = await refusal(db.mastersService.createCustomer(by(), { ...NEW, rates: [{ processItemId: '00000000-0000-4000-8000-00000000dead', value: '1.00' }] }));
    expect(error).toMatchObject({ code: 'RATES_CHANGED' });
    expect(await customerCount()).toBe(0);
    expect(await entryCount(db)).toBe(entries);
  });
});
