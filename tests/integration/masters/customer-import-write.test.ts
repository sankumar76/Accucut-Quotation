import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { IMPORT_CONFLICT_CODE, IMPORT_CONFLICT_MESSAGE } from '@/lib/masters/customer-import-result';
import type { AddWrite, ChangeWrite } from '@/lib/masters/customer-import-writes';
import { createCustomerImportMethods, type CustomerImportMethods, type ImportWritePlan } from '@/server/repositories/customer-import-repository';
import { clientFor, IMPORT_TRANSACTION_BUDGET } from '@/server/repositories/transaction';

import { openAuditDatabase, type AuditDatabase } from '../../support/audit-database';
import { defined } from '../../support/defined';

import { openCustomerDefaults, resetCustomerTables } from './customers-support';

/**
 * CR-04 story 14.03 (AQP-615, AQP-616; AC-4, AC-5, AC-6; sizing r7 3.6, 3.10) against real PostgreSQL in a throwaway database: the import's own statements, one set-based statement for each kind of write.
 * Proved here: the changed-since-the-preview flags of the read, an add that starts at the current defaults, an update that clears a field and replaces the phone list (and writes the legacy `phone`), a restore that
 * keeps the rates it had, a Code spelling change that never clashes with the customer itself, the restore row count, a unique violation that answers a fixed 409 with no value in it, and the budget of the call.
 * Every name, Code and number is invented (`EX*` Codes, `00000` numbers).
 */

let db: AuditDatabase;
let repo: CustomerImportMethods;

beforeAll(async () => {
  db = await openAuditDatabase();
  repo = createCustomerImportMethods(db.prisma);
});

afterAll(async () => {
  await db.close();
});

beforeEach(() => openCustomerDefaults(db));
afterEach(() => resetCustomerTables(db));

interface Seed {
  readonly shortName: string;
  readonly name: string;
  readonly state?: string;
  readonly email?: string;
  readonly phones?: ReadonlyArray<string>;
  readonly deleted?: boolean;
}

/** Inserts one customer with the rate rows the application gives it (every item at its default) and returns its ID. */
async function seed(customer: Seed): Promise<string> {
  const { rows } = await db.owner.query<{ id: string }>(
    `INSERT INTO customers (name, short_name, state, email, phone, deleted_at)
     VALUES ($1, $2, $3, $4, $5, CASE WHEN $6::boolean THEN now() END) RETURNING id::text AS id`,
    [customer.name, customer.shortName, customer.state ?? null, customer.email ?? null, (customer.phones ?? []).join(', ') || null, customer.deleted === true],
  );
  const id = defined(rows[0]).id;
  for (const [index, number] of (customer.phones ?? []).entries()) {
    await db.owner.query('INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, $2, $3)', [id, index + 1, number]);
  }
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT $1::uuid, id, default_value FROM process_items', [id]);
  return id;
}

const NEW_ID = '00000000-0000-4000-8000-0000000000b1';

const add = (more: Partial<AddWrite> = {}): AddWrite & { readonly customerId: string } => ({
  kind: 'add',
  customerId: NEW_ID,
  excelRow: 2,
  shortName: 'EXNEW',
  name: 'Example News Ltd',
  customerType: null,
  address: null,
  state: 'Example State',
  pincode: null,
  country: null,
  email: 'new@example.invalid',
  gstin: null,
  phones: ['00000 00011', '00000 00012'],
  details: ['state', 'email', 'phones'],
  ...more,
});

const change = (kind: 'update' | 'restore', customerId: string, more: Partial<ChangeWrite> = {}): ChangeWrite => ({
  kind,
  excelRow: 3,
  customerId,
  shortName: 'EXPUMP',
  name: 'Example Pumps Pvt Ltd',
  previousName: 'Example Pumps Pvt Ltd',
  previousShortName: 'EXPUMP',
  set: {},
  phones: null,
  details: [],
  clearedFields: 0,
  removedNumbers: 0,
  ratesDiffer: 0,
  warnings: [],
  ...more,
});

const plan = (parts: Partial<ImportWritePlan>): ImportWritePlan => ({ adds: [], updates: [], restores: [], ...parts });

const writeInTransaction = (writes: ImportWritePlan) =>
  db.transactions.run(async (tx) => {
    await repo.lockProcessMaster(tx);
    await repo.writeImport(tx, writes);
  });

interface CustomerRow {
  readonly name: string;
  readonly short_name: string;
  readonly state: string | null;
  readonly email: string | null;
  readonly phone: string | null;
  readonly deleted: boolean;
}

async function customerRow(id: string): Promise<CustomerRow> {
  const { rows } = await db.owner.query<CustomerRow>('SELECT name, short_name, state, email, phone, (deleted_at IS NOT NULL) AS deleted FROM customers WHERE id = $1::uuid', [id]);
  return defined(rows[0]);
}

const phonesOf = async (id: string): Promise<ReadonlyArray<string>> =>
  (await db.owner.query<{ number: string }>('SELECT number FROM customer_phones WHERE customer_id = $1::uuid ORDER BY position', [id])).rows.map((row) => row.number);

const ratesOf = async (id: string): Promise<ReadonlyArray<string>> =>
  (await db.owner.query<{ value: string }>('SELECT value::text AS value FROM customer_rates WHERE customer_id = $1::uuid ORDER BY process_item_id', [id])).rows.map((row) => row.value);

describe('the read with the clock of the preview (AC-6)', () => {
  it('flags a customer changed after the preview and a customer made after it, and no other', async () => {
    const before = await seed({ shortName: 'EXOLDER', name: 'Example Olders Ltd' });
    const { readAt } = await repo.readAllForImport();
    const edited = await seed({ shortName: 'EXEDIT', name: 'Example Edits Ltd' });
    await db.owner.query("UPDATE customers SET created_at = now() - interval '1 hour' WHERE id = $1::uuid", [edited]);
    await db.owner.query('UPDATE customers SET state = $2, updated_at = now() WHERE id = $1::uuid', [edited, 'Changed']);
    const created = await seed({ shortName: 'EXMADE', name: 'Example Mades Ltd' });

    const read = await db.transactions.run((tx) => repo.readAllForImport({ tx, since: readAt }));
    const flags = new Map(read.customers.map((customer) => [customer.id, [customer.changedSincePreview, customer.createdSincePreview]]));
    expect(flags.get(before)).toEqual([false, false]);
    expect(flags.get(edited)).toEqual([true, false]);
    expect(flags.get(created)).toEqual([true, true]);
  });

  it('sets no flag when no clock is given (the preview)', async () => {
    await seed({ shortName: 'EXONE', name: 'Example Ones Ltd' });
    const read = await repo.readAllForImport();
    expect(read.customers.every((customer) => customer.changedSincePreview === undefined && customer.createdSincePreview === undefined)).toBe(true);
  });
});

describe('what is written (AC-4, AC-5)', () => {
  it('adds a customer at the current default rates with its phone list in order and the legacy phone joined', async () => {
    await writeInTransaction(plan({ adds: [add()] }));
    expect(await customerRow(NEW_ID)).toMatchObject({ name: 'Example News Ltd', short_name: 'EXNEW', state: 'Example State', email: 'new@example.invalid', phone: '00000 00011, 00000 00012', deleted: false });
    expect(await phonesOf(NEW_ID)).toEqual(['00000 00011', '00000 00012']);
    const defaults = (await db.owner.query<{ value: string }>('SELECT default_value::text AS value FROM process_items ORDER BY id')).rows.map((row) => row.value);
    expect(await ratesOf(NEW_ID)).toEqual(defaults);
  });

  it('updates only the columns that changed, clears a field given as null, replaces the phone list and keeps the rates', async () => {
    const id = await seed({ shortName: 'EXVALVE', name: 'Example Valves Ltd', state: 'Example State', email: 'old@example.invalid', phones: ['00000 00001', '00000 00002'] });
    await db.owner.query('UPDATE customer_rates SET value = 9.5 WHERE customer_id = $1::uuid AND process_item_id = (SELECT id FROM process_items ORDER BY id LIMIT 1)', [id]);
    const ratesBefore = await ratesOf(id);

    await writeInTransaction(plan({ updates: [change('update', id, { shortName: 'EXVALVE', name: 'Example Valves Ltd', set: { email: null }, phones: ['00000 00002', '00000 00003'] })] }));

    expect(await customerRow(id)).toMatchObject({ name: 'Example Valves Ltd', state: 'Example State', email: null, phone: '00000 00002, 00000 00003', deleted: false });
    expect(await phonesOf(id)).toEqual(['00000 00002', '00000 00003']);
    expect(await ratesOf(id)).toEqual(ratesBefore);
  });

  it('removes every number, the legacy phone too, when the new list is empty, and leaves a list that did not change alone', async () => {
    const all = await seed({ shortName: 'EXALL', name: 'Example Alls Ltd', phones: ['00000 00001'] });
    const same = await seed({ shortName: 'EXSAME', name: 'Example Sames Ltd', phones: ['00000 00005'] });
    await writeInTransaction(plan({ updates: [change('update', all, { shortName: 'EXALL', name: 'Example Alls Ltd', set: { state: 'Moved' }, phones: [] }), change('update', same, { shortName: 'EXSAME', name: 'Example Sames Ltd', set: { state: 'Moved' }, phones: null })] }));
    expect(await phonesOf(all)).toEqual([]);
    expect((await customerRow(all)).phone).toBeNull();
    expect(await phonesOf(same)).toEqual(['00000 00005']);
    expect((await customerRow(same)).phone).toBe('00000 00005');
  });

  it('takes the file\'s spelling of a Code in the same statement, without clashing with the customer itself, and bumps updated_at', async () => {
    const id = await seed({ shortName: 'EXLATHE', name: 'Example Lathes Ltd' });
    await db.owner.query("UPDATE customers SET updated_at = now() - interval '1 day' WHERE id = $1::uuid", [id]);
    await writeInTransaction(plan({ updates: [change('update', id, { shortName: 'ExLathe', name: 'Example Lathes Ltd', previousShortName: 'EXLATHE', set: { shortName: 'ExLathe' } })] }));
    expect((await customerRow(id)).short_name).toBe('ExLathe');
    const { rows } = await db.owner.query<{ fresh: boolean }>("SELECT updated_at > now() - interval '1 hour' AS fresh FROM customers WHERE id = $1::uuid", [id]);
    expect(defined(rows[0]).fresh).toBe(true);
  });

  it('restores a deleted customer in one statement: deleted_at cleared, the file\'s fields and phone list, the rates it had', async () => {
    const id = await seed({ shortName: 'EXOLD', name: 'Example Olds Ltd', state: 'Old State', phones: ['00000 00001'], deleted: true });
    await db.owner.query('UPDATE customer_rates SET value = 7.25 WHERE customer_id = $1::uuid AND process_item_id = (SELECT id FROM process_items ORDER BY id LIMIT 1)', [id]);
    const ratesBefore = await ratesOf(id);

    await writeInTransaction(plan({ restores: [change('restore', id, { shortName: 'EXOLD', name: 'Example Olds Ltd', set: { state: 'New State' }, phones: ['00000 00009'] })] }));

    expect(await customerRow(id)).toMatchObject({ state: 'New State', deleted: false, phone: '00000 00009' });
    expect(await phonesOf(id)).toEqual(['00000 00009']);
    expect(await ratesOf(id)).toEqual(ratesBefore);
  });

  it('does not touch a customer that is not in the plan, its numbers or its rates', async () => {
    const other = await seed({ shortName: 'EXOTHER', name: 'Example Others Ltd', phones: ['00000 00077'] });
    const ratesBefore = await ratesOf(other);
    await writeInTransaction(plan({ adds: [add()] }));
    expect(await phonesOf(other)).toEqual(['00000 00077']);
    expect(await ratesOf(other)).toEqual(ratesBefore);
    expect(await customerRow(other)).toMatchObject({ name: 'Example Others Ltd', phone: '00000 00077' });
  });
});

describe('what stops the write (AC-4, AC-5)', () => {
  it('refuses a restore of a customer that is not deleted any more: the row count is not the restore rows, 409 and nothing is written', async () => {
    const alive = await seed({ shortName: 'EXALIVE', name: 'Example Alives Ltd', state: 'Before' });
    const error: unknown = await writeInTransaction(plan({ adds: [add()], restores: [change('restore', alive, { shortName: 'EXALIVE', name: 'Example Alives Ltd', set: { state: 'After' } })] })).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: IMPORT_CONFLICT_CODE, httpStatus: 409, message: IMPORT_CONFLICT_MESSAGE });
    expect((await customerRow(alive)).state).toBe('Before');
    const { rows } = await db.owner.query('SELECT 1 FROM customers WHERE id = $1::uuid', [NEW_ID]);
    expect(rows).toHaveLength(0);
  });

  it('refuses an update of a customer that was deleted meanwhile: the same 409', async () => {
    const gone = await seed({ shortName: 'EXGONE', name: 'Example Gones Ltd', deleted: true });
    await expect(writeInTransaction(plan({ updates: [change('update', gone, { shortName: 'EXGONE', name: 'Example Gones Ltd', set: { state: 'X' } })] }))).rejects.toMatchObject({ code: IMPORT_CONFLICT_CODE });
  });

  it('answers a unique violation with the fixed 409, and the answer, the message and the cause hold no value of the file', async () => {
    const CANARY = ['CANARY', 'NAME', 'q7x'].join('_');
    await seed({ shortName: 'EXTAKEN', name: CANARY });
    const error: unknown = await writeInTransaction(plan({ adds: [add({ name: CANARY, shortName: 'EXBRANDNEW' })] })).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: IMPORT_CONFLICT_CODE, httpStatus: 409, message: IMPORT_CONFLICT_MESSAGE });
    expect((error as Error).cause).toBeUndefined();
    expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toContain(CANARY);
    const { rows } = await db.owner.query('SELECT 1 FROM customers WHERE id = $1::uuid', [NEW_ID]);
    expect(rows).toHaveLength(0);
  });

  it('answers a Code that differs only in capital letters from another customer the same way', async () => {
    await seed({ shortName: 'EXCASE', name: 'Example Cases Ltd' });
    await expect(writeInTransaction(plan({ adds: [add({ shortName: 'excase', name: 'Example Cases Two Ltd' })] }))).rejects.toMatchObject({ code: IMPORT_CONFLICT_CODE });
  });
});

describe('the budget of the call (AC-4)', () => {
  it('gives the transaction a statement limit of 30 s for itself only, and ends a statement that runs longer than a shorter one', async () => {
    const limit = async (tx: Parameters<typeof clientFor>[1]): Promise<string> => defined((await clientFor(db.prisma, tx).$queryRaw<Array<{ statement_timeout: string }>>`SHOW statement_timeout`)[0]).statement_timeout;
    expect(await db.transactions.run((tx) => limit(tx), { budget: IMPORT_TRANSACTION_BUDGET })).toBe('30s');
    expect(await db.transactions.run((tx) => limit(tx))).toBe('10s');
    const short = { maxWaitMilliseconds: 5_000, timeoutMilliseconds: 30_000, statementTimeoutMilliseconds: 200 };
    await expect(db.transactions.run((tx) => clientFor(db.prisma, tx).$queryRaw`SELECT pg_sleep(2)`, { budget: short })).rejects.toMatchObject({ code: 'DATABASE_BUSY', httpStatus: 503 });
  });
});
