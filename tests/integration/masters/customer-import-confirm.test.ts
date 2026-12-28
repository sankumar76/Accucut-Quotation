import { randomUUID } from 'node:crypto';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { reasonSentence } from '@/components/features/masters/customer-import-preview-texts';
import { customerOriginFrom } from '@/lib/masters/customer-origin';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';
import { createAuditRepository } from '@/server/repositories/audit-repository';
import { createCustomerImportMethods, type CustomerImportMethods } from '@/server/repositories/customer-import-repository';
import type { PrismaClient } from '@/server/repositories/prisma-client';
import { clientFor, createTransactionRunner, type TransactionRunner } from '@/server/repositories/transaction';
import { createAuditService } from '@/server/services/audit-service';
import { createCustomerOperations, type CustomerOperations } from '@/server/services/customer-service';
import { createCustomerImportConfirmer, type ConfirmCaller, type CustomerImportConfirmer } from '@/server/services/customer-import-confirm-service';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';
import { createCustomerImportService, type CustomerImportService } from '@/server/services/customer-import-service';

import { ADMIN_NAME, AUDIT_REQUEST_ID, insertPersonAsOwner, openAuditDatabase, type AuditDatabase } from '../../support/audit-database';
import { buildCustomerWorkbook, type InventedRow } from '../../support/customer-workbook';
import { defined } from '../../support/defined';
import { inProcessBuilder } from '../../support/in-process-builder';
import { createLateFailingRunner } from '../../support/late-failure-runner';
import { SEED_PROCESS_ITEMS } from '../../support/seed-config';

import { openCustomerDefaults, resetCustomerTables } from './customers-support';

/**
 * CR-04 story 14.03 (AQP-615 to AQP-618; AC-4 to AC-9; sizing r7 3.6, 3.7) against real PostgreSQL in a throwaway database: the real preview, the real confirm and the real audit service over the real transaction runner.
 * Proved here and not by the unit tests: a good file of adds, updates and restores is written in one transaction (a cleared field, the whole phone list, the rates, the Code spelling), the entry of each customer and the
 * summary are in the same transaction, a customer changed after the preview is P11 and the others are written, a writer that forgets to bump `updated_at` is caught by the counts check, a repeated or concurrent confirm
 * writes once and answers the first result, and a failure injected after each statement in turn, and a late failure of the transaction, leave every customer, phone, rate and audit row as it was.
 * Every name, Code, number and address is invented (`EX*` Codes, `00000` numbers, `example.invalid`).
 */

const SECRET = ['invented', 'import', 'confirm', 'secret', '0123456789', 'abcdef'].join('-');

let db: AuditDatabase;
let adminId: string;
let preview: CustomerImportService;
let confirmer: CustomerImportConfirmer;
let caller: ConfirmCaller;

function build(transactions: TransactionRunner, prisma: PrismaClient = db.prisma, customers: CustomerImportMethods = createCustomerImportMethods(prisma)): CustomerImportConfirmer {
  return createCustomerImportConfirmer({
    builder: inProcessBuilder(),
    transactions,
    customers,
    audit: createAuditService({ audit: createAuditRepository(prisma) }),
    authSecret: SECRET,
    newId: randomUUID,
    clock: { now: () => new Date() },
  });
}

beforeAll(async () => {
  db = await openAuditDatabase();
  adminId = await insertPersonAsOwner(db, 'Admin', 'ADMIN');
  caller = { actorId: adminId, actorLabel: ADMIN_NAME, requestId: AUDIT_REQUEST_ID };
  preview = createCustomerImportService({
    builder: inProcessBuilder(),
    planner: createPreviewPlanner(createCustomerImportMethods(db.prisma)),
    authSecret: SECRET,
    newId: randomUUID,
  });
  confirmer = build(db.transactions);
});

afterAll(async () => {
  await db.close();
});

/** The audit log is append-only and is not emptied between tests, so each test reads only the entries made after its own start. */
let startedAt: Date;
beforeEach(async () => {
  await openCustomerDefaults(db);
  startedAt = defined((await db.owner.query<{ now: Date }>('SELECT clock_timestamp() AS now')).rows[0]).now;
});
afterEach(async () => {
  await resetCustomerTables(db);
});

interface Seed {
  readonly shortName: string;
  readonly name: string;
  readonly state?: string;
  readonly address?: string;
  readonly gstin?: string;
  readonly email?: string;
  readonly phones?: ReadonlyArray<string>;
  readonly deleted?: boolean;
}

/** One customer with its rate rows, made an hour ago so that nothing about it is "after the preview". */
async function seed(customer: Seed): Promise<string> {
  const { rows } = await db.owner.query<{ id: string }>(
    `INSERT INTO customers (name, short_name, state, email, phone, address, gstin, deleted_at, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $7, $8, CASE WHEN $6::boolean THEN now() - interval '1 hour' END, now() - interval '1 hour', now() - interval '1 hour') RETURNING id::text AS id`,
    [customer.name, customer.shortName, customer.state ?? null, customer.email ?? null, (customer.phones ?? []).join(', ') || null, customer.deleted === true, customer.address ?? null, customer.gstin ?? null],
  );
  const id = defined(rows[0]).id;
  for (const [index, number] of (customer.phones ?? []).entries()) {
    await db.owner.query('INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, $2, $3)', [id, index + 1, number]);
  }
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT $1::uuid, id, default_value FROM process_items', [id]);
  return id;
}

const sheet = (rows: ReadonlyArray<InventedRow>) => buildCustomerWorkbook(rows);

interface Previewed {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly answer: CustomerImportPreview;
}

async function previewOf(rows: ReadonlyArray<InventedRow>): Promise<Previewed> {
  const bytes = await sheet(rows);
  return { bytes, answer: await preview.preview({ actorId: adminId }, bytes) };
}

const acknowledgedOf = (answer: CustomerImportPreview): string => JSON.stringify({ clearedFields: answer.totals.clearedFields, removedNumbers: answer.totals.removedNumbers });

const confirmWith = (who: CustomerImportConfirmer, previewed: Previewed, fileName = 'example-customers.xlsx'): Promise<CustomerImportResult> =>
  who.confirm(caller, { token: previewed.answer.token, acknowledged: acknowledgedOf(previewed.answer), fileName, bytes: previewed.bytes });

const confirm = (previewed: Previewed, fileName?: string) => confirmWith(confirmer, previewed, fileName);

interface CustomerRow {
  readonly id: string;
  readonly name: string;
  readonly short_name: string;
  readonly state: string | null;
  readonly email: string | null;
  readonly phone: string | null;
  readonly deleted: boolean;
}

async function customerByCode(code: string): Promise<CustomerRow> {
  const { rows } = await db.owner.query<CustomerRow>(
    'SELECT id::text AS id, name, short_name, state, email, phone, (deleted_at IS NOT NULL) AS deleted FROM customers WHERE lower(short_name) = lower($1)',
    [code],
  );
  return defined(rows[0], `customer ${code}`);
}

const phonesOf = async (id: string): Promise<ReadonlyArray<string>> =>
  (await db.owner.query<{ number: string }>('SELECT number FROM customer_phones WHERE customer_id = $1::uuid ORDER BY position', [id])).rows.map((row) => row.number);

const ratesOf = async (id: string): Promise<ReadonlyArray<string>> =>
  (await db.owner.query<{ value: string }>('SELECT value::text AS value FROM customer_rates WHERE customer_id = $1::uuid ORDER BY process_item_id', [id])).rows.map((row) => row.value);

interface AuditRow {
  readonly event: string;
  readonly object_type: string;
  readonly object_id: string;
  readonly object_label: string;
  readonly before: unknown;
  readonly after: unknown;
}

const auditRows = async (): Promise<ReadonlyArray<AuditRow>> =>
  (await db.owner.query<AuditRow>("SELECT event, object_type, object_id::text AS object_id, object_label, before, after FROM audit_log WHERE event <> 'user.created' AND created_at > $1 ORDER BY created_at, id", [startedAt])).rows;

/** Every row of the four tables, as one text, so that "identical to before" is one comparison. */
async function snapshot(): Promise<string> {
  const parts = await Promise.all([
    db.owner.query('SELECT id, name, short_name, phone, email, address, state, customer_type, pincode, country, gstin, deleted_at, created_at, updated_at FROM customers ORDER BY id'),
    db.owner.query('SELECT customer_id, position, number FROM customer_phones ORDER BY customer_id, position'),
    db.owner.query('SELECT customer_id, process_item_id, value, updated_at FROM customer_rates ORDER BY customer_id, process_item_id'),
    db.owner.query("SELECT id, event, object_id, before, after FROM audit_log WHERE event <> 'user.created' ORDER BY id"),
  ]);
  return JSON.stringify(parts.map((part) => part.rows));
}

/** A world with every kind of row: an add, an update that clears a field and removes numbers, a restore with a changed field, and a Code that only changes its capitals. */
async function seedWorld() {
  const valve = await seed({ shortName: 'EXVALVE', name: 'Example Valves Ltd', state: 'Example State', email: 'old@example.invalid', phones: ['00000 00001', '00000 00002'] });
  const old = await seed({ shortName: 'EXOLD', name: 'Example Olds Ltd', state: 'Old State', phones: ['00000 00003'], deleted: true });
  const lathe = await seed({ shortName: 'EXLATHE', name: 'Example Lathes Ltd', state: 'Lathe State' });
  const idle = await seed({ shortName: 'EXIDLE', name: 'Example Idles Ltd', state: 'Idle State', phones: ['00000 00009'] });
  await db.owner.query('UPDATE customer_rates SET value = 9.5 WHERE customer_id = $1::uuid AND process_item_id = (SELECT id FROM process_items ORDER BY id LIMIT 1)', [old]);
  return { valve, old, lathe, idle };
}

const worldRows = (): InventedRow[] => [
  { shortName: 'EXNEW', name: 'Example News Ltd', state: 'New State', mobile: '00000 00011, 00000 00012', email: 'new@example.invalid' },
  { shortName: 'EXVALVE', name: 'Example Valves Ltd', state: 'Example State' },
  { shortName: 'EXOLD', name: 'Example Olds Ltd', state: 'Restored State', mobile: '00000 00003' },
  { shortName: 'ExLathe', name: 'Example Lathes Ltd', state: 'Lathe State' },
  { shortName: 'EXIDLE', name: 'Example Idles Ltd', state: 'Idle State', mobile: '00000 00009' },
];

describe('a good file of adds, updates and restores (AC-4, AC-5, AC-8)', () => {
  it('writes every good row, clears the blank cells, takes the Code spelling, keeps the rates, and answers the counts beside the previewed totals', async () => {
    const world = await seedWorld();
    const previewed = await previewOf(worldRows());
    expect(previewed.answer.totals).toMatchObject({ toAdd: 1, toUpdate: 2, toRestore: 1, noChange: 1, clearedFields: 1, removedNumbers: 2 });
    const oldRates = await ratesOf(world.old);

    const result = await confirm(previewed, 'C:\\Users\\someone\\example-customers.xlsx');

    expect(result).toMatchObject({
      replayed: false,
      previewId: previewed.answer.previewId,
      fileName: 'example-customers.xlsx',
      previewed: { toAdd: 1, toUpdate: 2, restored: 1, noChange: 1, problemRows: 0, clearedFields: 1, removedNumbers: 2 },
      applied: { added: 1, updated: 2, restored: 1, noChange: 1, skipped: 0, clearedFields: 1, removedNumbers: 2 },
    });
    expect(result.added).toEqual([{ excelRow: 2, shortName: 'EXNEW', name: 'Example News Ltd' }]);
    expect(result.restored).toEqual([{ excelRow: 4, shortName: 'EXOLD', name: 'Example Olds Ltd' }]);

    const created = await customerByCode('EXNEW');
    expect(created).toMatchObject({ state: 'New State', email: 'new@example.invalid', phone: '00000 00011, 00000 00012', deleted: false });
    expect(await phonesOf(created.id)).toEqual(['00000 00011', '00000 00012']);
    const defaults = (await db.owner.query<{ value: string }>('SELECT default_value::text AS value FROM process_items ORDER BY id')).rows.map((row) => row.value);
    expect(await ratesOf(created.id)).toEqual(defaults);

    // The Email cell was blank: the field is cleared. The Mobile cell was blank: every number goes, the ones added by hand too, and the legacy column with them.
    expect(await customerByCode('EXVALVE')).toMatchObject({ email: null, phone: null, state: 'Example State' });
    expect(await phonesOf(world.valve)).toEqual([]);

    expect(await customerByCode('EXOLD')).toMatchObject({ deleted: false, state: 'Restored State' });
    expect(await ratesOf(world.old)).toEqual(oldRates);

    expect((await customerByCode('ExLathe')).short_name).toBe('ExLathe');
    expect(await customerByCode('EXIDLE')).toMatchObject({ state: 'Idle State', phone: '00000 00009' });
  });

  it('writes the entry of each customer and the one summary in the same transaction, with the Code and the Name and no other value', async () => {
    await seedWorld();
    const previewed = await previewOf(worldRows());
    await confirm(previewed);

    const rows = await auditRows();
    expect(rows.map((row) => row.event).sort()).toEqual(['customer.import.confirmed', 'master.created', 'master.edited', 'master.edited', 'master.restored']);
    const summary = defined(rows.find((row) => row.event === 'customer.import.confirmed'));
    expect(summary).toMatchObject({ object_type: 'customer-import', object_id: previewed.answer.previewId, object_label: 'Customer import, example-customers.xlsx' });
    expect(summary.before).toEqual({ toAdd: 1, toUpdate: 2, restored: 1, noChange: 1, problemRows: 0, clearedFields: 1, removedNumbers: 2 });
    expect(summary.after).toMatchObject({ fileName: 'example-customers.xlsx', applied: { added: 1, updated: 2, restored: 1 }, restored: [{ excelRow: 4, shortName: 'EXOLD' }] });

    const created = defined(rows.find((row) => row.event === 'master.created'));
    expect(created.object_type).toBe('customer');
    expect(created.after).toMatchObject({ name: 'Example News Ltd', shortName: 'EXNEW', via: 'import', details: ['state', 'email', 'phones'] });
    const restored = defined(rows.find((row) => row.event === 'master.restored'));
    expect(restored.after).toMatchObject({ name: 'Example Olds Ltd', shortName: 'EXOLD', via: 'import', details: ['state'] });
    const lathe = defined(rows.find((row) => row.event === 'master.edited' && (row.after as { shortName: string }).shortName === 'ExLathe'));
    expect(lathe.before).toMatchObject({ shortName: 'EXLATHE' });
    expect(lathe.after).toMatchObject({ shortName: 'ExLathe', details: ['shortName'] });

    // The customer page's origin line (SCR-27, AQP-594) reads these two entries as written: added by import, and restored by import; the edit of an existing customer shows no line.
    expect(customerOriginFrom({ event: created.event, after: created.after, createdAt: new Date() })).toMatchObject({ kind: 'added' });
    expect(customerOriginFrom({ event: restored.event, after: restored.after, createdAt: new Date() })).toMatchObject({ kind: 'restored' });
    expect(customerOriginFrom({ event: lathe.event, after: lathe.after, createdAt: new Date() })).toBeNull();

    // No contact value of any customer is in any entry (DL-735, DL-742).
    const text = JSON.stringify(rows);
    for (const value of ['new@example.invalid', 'old@example.invalid', '00000 00011', '00000 00001', 'New State', 'Restored State', 'Example State']) expect(text).not.toContain(value);
  });

  it('makes no entry for a customer whose row changes nothing, and none for a file with nothing to write but the one summary', async () => {
    await seed({ shortName: 'EXSAME', name: 'Example Sames Ltd', state: 'Same State' });
    const previewed = await previewOf([{ shortName: 'EXSAME', name: 'Example Sames Ltd', state: 'Same State' }]);
    const result = await confirm(previewed);
    expect(result.applied).toMatchObject({ added: 0, updated: 0, restored: 0, noChange: 1 });
    expect((await auditRows()).map((row) => row.event)).toEqual(['customer.import.confirmed']);
  });

  it('answers a second import of the same corrected file as "no change" for every row already saved', async () => {
    await seedWorld();
    await confirm(await previewOf(worldRows()));
    const again = await previewOf(worldRows());
    expect(again.answer.totals).toMatchObject({ toAdd: 0, toUpdate: 0, toRestore: 0, noChange: 5 });
  });
});

describe('a customer changed after the preview (AC-6)', () => {
  it('skips a hand-edited customer, a deleted one and a taken Code with P11, writes the others, and shows the applied totals below the previewed ones', async () => {
    const world = await seedWorld();
    const previewed = await previewOf([
      ...worldRows(),
      { shortName: 'EXTAKEN', name: 'Example Takens Ltd' },
    ]);
    // After the preview: a hand edit of EXVALVE, EXLATHE deleted, and the Code EXTAKEN made by someone else.
    await db.owner.query("UPDATE customers SET state = 'Hand Edit', updated_at = now() WHERE id = $1::uuid", [world.valve]);
    await db.owner.query('UPDATE customers SET deleted_at = now(), updated_at = now() WHERE id = $1::uuid', [world.lathe]);
    await seed({ shortName: 'EXTAKEN', name: 'Example Other Takens Ltd' });
    await db.owner.query("UPDATE customers SET created_at = now(), updated_at = now() WHERE short_name = 'EXTAKEN'");

    const result = await confirm(previewed);

    expect(result.skipped.map((row) => [row.excelRow, row.shortName, row.reasons.map((reason) => reason.code)])).toEqual([
      [3, 'EXVALVE', ['P11']],
      [5, 'ExLathe', ['P11']],
      [7, 'EXTAKEN', ['P11']],
    ]);
    // The three sentences of ux-spec 0.61: a customer changed (neither member), a customer deleted (it would now be brought back), and a Code that now belongs to a customer (it would now be updated, never "taken").
    expect(result.skipped.map((row) => row.reasons[0])).toEqual([
      { code: 'P11', column: 'Customer Code' },
      { code: 'P11', column: 'Customer Code', was: 'update', now: 'restore' },
      { code: 'P11', column: 'Customer Code', was: 'add', now: 'update' },
    ]);
    expect(result.applied).toMatchObject({ added: 1, updated: 0, restored: 1, skipped: 3, clearedFields: 0, removedNumbers: 0 });
    // The edited customer keeps its edit and its numbers; the others were written.
    expect(await customerByCode('EXVALVE')).toMatchObject({ state: 'Hand Edit', email: 'old@example.invalid' });
    expect(await phonesOf(world.valve)).toEqual(['00000 00001', '00000 00002']);
    expect(await customerByCode('EXNEW')).toMatchObject({ deleted: false });
    expect(await customerByCode('EXOLD')).toMatchObject({ deleted: false });
  });

  it('skips a restore row whose customer is no longer deleted', async () => {
    const world = await seedWorld();
    const previewed = await previewOf(worldRows());
    await db.owner.query('UPDATE customers SET deleted_at = NULL, updated_at = now() WHERE id = $1::uuid', [world.old]);
    const result = await confirm(previewed);
    expect(result.skipped).toEqual(expect.arrayContaining([expect.objectContaining({ shortName: 'EXOLD', reasons: [expect.objectContaining({ code: 'P11' })] })]));
    expect(result.applied.restored).toBe(0);
  });

  it('refuses the confirm when a writer that did not bump updated_at made the plan clear more than the token showed (409, nothing written)', async () => {
    await seed({ shortName: 'EXVALVE', name: 'Example Valves Ltd', email: 'old@example.invalid' });
    const quiet = await seed({ shortName: 'EXQUIET', name: 'Example Quiets Ltd', state: 'Quiet State' });
    // Both rows are updates at the preview: EXVALVE clears its e-mail address and EXQUIET its state, so 2 fields.
    const previewed = await previewOf([
      { shortName: 'EXVALVE', name: 'Example Valves Ltd' },
      { shortName: 'EXQUIET', name: 'Example Quiets Ltd' },
    ]);
    expect(previewed.answer.totals.clearedFields).toBe(2);
    // A buggy writer: it gave EXQUIET an e-mail address after the preview and did not touch `updated_at`, so the row is still an update, with one more field to clear than the token showed. The totals check is the tripwire.
    // (A writer that changes the action, say an add of the Code, is skipped as P11 by the planner and never reaches the tripwire.)
    await db.owner.query("UPDATE customers SET email = 'late@example.invalid' WHERE id = $1::uuid", [quiet]);
    const before = await snapshot();

    await expect(confirm(previewed)).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_CHANGED', httpStatus: 409 });
    expect(await snapshot()).toBe(before);
  });

  it('refuses the confirm when a writer that did not bump updated_at made the plan remove more numbers than the token showed (409, nothing written; SQR-584-16)', async () => {
    const valve = await seed({ shortName: 'EXVALVE', name: 'Example Valves Ltd', phones: ['+99 555 0101', '+99 555 0102'] });
    // The row is an update that keeps one number: it removes 1 number and clears no field.
    const previewed = await previewOf([{ shortName: 'EXVALVE', name: 'Example Valves Ltd', mobile: '+99 555 0101' }]);
    expect(previewed.answer.totals).toMatchObject({ toUpdate: 1, clearedFields: 0, removedNumbers: 1 });
    // A buggy writer: it added a third number after the preview and did not touch `updated_at`, so the row is still an update, now removing 2 numbers. Only the numbers leg of the totals check can see it.
    await db.owner.query("INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, 3, '+99 555 0103')", [valve]);
    const before = await snapshot();

    await expect(confirm(previewed)).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_CHANGED', httpStatus: 409 });
    expect(await snapshot()).toBe(before);
  });
});

/**
 * ADR-023 12.2.8 (STORY-14.03, AQP-584): each row written is bound to the action the preview showed. The swap the totals check could not see: row 2 was a problem row (its Name was held by another customer) and would
 * clear the same totals as row 3, an update. The holder is renamed and the customer of row 3 is edited before the confirm: row 3 is skipped, and row 2 must NOT be written in its place. The hand edits go through the
 * customer service, the path that bumps `updated_at` as in production.
 */
describe('a row is bound to the action the preview showed (ADR-023 12.2.8)', () => {
  let customerService: CustomerOperations;
  beforeAll(() => {
    customerService = createCustomerOperations({ masters: db.masterRepository, transactions: db.transactions, audit: db.audit });
  });

  const A_ADDRESS = '1 Example Road';
  const A_GSTIN = '00AAAAA0000A0Z0';
  const A_PHONE = '00000 00001';
  const C_ADDRESS = '2 Example Road';
  const C_EMAIL = 'gears@example.invalid';
  const C_PHONE = '00000 00003';
  const PROBLEM_THEN_UPDATE = { code: 'P11', column: 'Customer Code', was: 'problem', now: 'update' };

  async function setUp() {
    const a = await seed({ shortName: 'EXPUMP', name: 'Example Pumps', address: A_ADDRESS, gstin: A_GSTIN, phones: [A_PHONE] });
    const b = await seed({ shortName: 'EXBOLT', name: 'Example Valves Ltd' });
    const c = await seed({ shortName: 'EXGEAR', name: 'Example Gears', address: C_ADDRESS, email: C_EMAIL, phones: [C_PHONE] });
    // Row 2 is P06 at the preview (B holds the Name). Row 3 clears 2 fields and removes 1 number. Row 4 is an add.
    const previewed = await previewOf([
      { shortName: 'EXPUMP', name: 'Example Valves Ltd' },
      { shortName: 'EXGEAR', name: 'Example Gears' },
      { shortName: 'EXNEW', name: 'Example New Co' },
    ]);
    return { a, b, c, previewed };
  }

  const renameB = (id: string) => customerService.updateCustomer(caller, id, { name: 'Example Bolts Ltd' });
  const editCState = (id: string) => customerService.updateCustomer(caller, id, { state: 'Example State' });

  it('at the preview the token holds "pua", 2 fields to clear, 1 number to remove and no restore: the swap the totals check could not see', async () => {
    const { previewed } = await setUp();
    expect(previewed.answer.rows.map((row) => row.kind)).toEqual(['problem', 'update', 'add']);
    expect(previewed.answer.totals).toMatchObject({ toAdd: 1, toUpdate: 1, toRestore: 0, noChange: 0, problemRows: 1, clearedFields: 2, removedNumbers: 1 });
    const claims: unknown = JSON.parse(Buffer.from(previewed.answer.token.split('.')[0] ?? '', 'base64url').toString('utf8'));
    expect(claims).toMatchObject({ v: 2, intents: 'pua', clearedFields: 2, removedNumbers: 1, restored: 0 });
  });

  it('skips the problem row whose holder was renamed AND the update whose customer was edited, and clears nothing that was not previewed (assertions 1 to 5)', async () => {
    const { a, b, c, previewed } = await setUp();
    await renameB(b);
    await editCState(c);
    const result = await confirm(previewed);

    // 1. Zero unpreviewed clears.
    expect(await customerByCode('EXPUMP')).toMatchObject({ name: 'Example Pumps', phone: A_PHONE });
    expect((await db.owner.query<{ address: string | null; gstin: string | null }>('SELECT address, gstin FROM customers WHERE id = $1::uuid', [a])).rows[0]).toEqual({ address: A_ADDRESS, gstin: A_GSTIN });
    expect(await phonesOf(a)).toEqual([A_PHONE]);
    expect((await db.owner.query<{ address: string | null; email: string | null; state: string | null }>('SELECT address, email, state FROM customers WHERE id = $1::uuid', [c])).rows[0]).toEqual({ address: C_ADDRESS, email: C_EMAIL, state: 'Example State' });
    expect(await phonesOf(c)).toEqual([C_PHONE]);
    const viaImport = (row: AuditRow): boolean => typeof row.after === 'object' && row.after !== null && 'via' in row.after && row.after.via === 'import';
    const imported = (await auditRows()).filter((row) => row.event.startsWith('master.') && viaImport(row));
    expect(imported.map((row) => row.event)).toEqual(['master.created']);
    expect(imported.some((row) => [a, c].includes(row.object_id))).toBe(false);

    // 2. The skipped rows are reported, with exactly one reason each.
    expect(result.skipped.map((row) => [row.excelRow, row.shortName, row.reasons])).toEqual([
      [2, 'EXPUMP', [PROBLEM_THEN_UPDATE]],
      [3, 'EXGEAR', [{ code: 'P11', column: 'Customer Code' }]],
    ]);
    const first = defined(result.skipped[0]?.reasons[0]);
    expect(first).not.toHaveProperty('taken');
    expect(reasonSentence(first, {})).toBe('Changed after the preview: this row was to be skipped, and it would now be updated. Preview the file again and import this row.');

    // 3. The applied totals, and the added customer at the default rates.
    expect(result.applied).toEqual({ added: 1, updated: 0, restored: 0, noChange: 0, skipped: 2, clearedFields: 0, removedNumbers: 0, rowsWithWarnings: 0 });
    const created = await customerByCode('EXNEW');
    const defaults = (await db.owner.query<{ value: string }>('SELECT default_value::text AS value FROM process_items ORDER BY id')).rows.map((row) => row.value);
    expect(await ratesOf(created.id)).toEqual(defaults);

    // 4. The audit totals: all seven previewed, the applied side as the answer, the skipped rows with their reasons, and no value of A or C anywhere.
    const rows = await auditRows();
    const summary = defined(rows.find((row) => row.event === 'customer.import.confirmed'));
    expect(summary.before).toEqual({ toAdd: 1, toUpdate: 1, restored: 0, noChange: 0, problemRows: 1, clearedFields: 2, removedNumbers: 1 });
    expect(summary.after).toMatchObject({
      applied: result.applied,
      skipped: [
        { excelRow: 2, shortName: 'EXPUMP', reasons: [PROBLEM_THEN_UPDATE] },
        { excelRow: 3, shortName: 'EXGEAR', reasons: [{ code: 'P11', column: 'Customer Code' }] },
      ],
    });
    const text = JSON.stringify(rows);
    for (const canary of [A_ADDRESS, A_GSTIN, A_PHONE, C_ADDRESS, C_EMAIL, C_PHONE]) expect(text, canary).not.toContain(canary);

    // 5. A replay answers the first result and writes nothing.
    const before = await snapshot();
    const again = await confirm(previewed);
    expect(again.replayed).toBe(true);
    expect({ ...again, replayed: false }).toEqual(result);
    expect(again.previewed).toEqual({ toAdd: 1, toUpdate: 1, restored: 0, noChange: 0, problemRows: 1, clearedFields: 2, removedNumbers: 1 });
    expect(await snapshot()).toBe(before);
  });

  it('the rename alone: row 2 is skipped as before, and row 3 is written with exactly the previewed clears', async () => {
    const { a, b, c, previewed } = await setUp();
    await renameB(b);
    const result = await confirm(previewed);

    expect(result.skipped.map((row) => [row.excelRow, row.reasons])).toEqual([[2, [PROBLEM_THEN_UPDATE]]]);
    expect(result.applied).toMatchObject({ added: 1, updated: 1, skipped: 1, clearedFields: 2, removedNumbers: 1 });
    expect((await db.owner.query<{ address: string | null; email: string | null }>('SELECT address, email FROM customers WHERE id = $1::uuid', [c])).rows[0]).toEqual({ address: null, email: null });
    expect(await phonesOf(c)).toEqual([]);
    // A was never written: the swap would have cleared its address and GSTIN and removed its number.
    expect((await db.owner.query<{ address: string | null; gstin: string | null }>('SELECT address, gstin FROM customers WHERE id = $1::uuid', [a])).rows[0]).toEqual({ address: A_ADDRESS, gstin: A_GSTIN });
    expect(await phonesOf(a)).toEqual([A_PHONE]);
  });

  it('the margin: a customer written 10 s before the preview time, by a writer that was still running when the preview read, is skipped as changed (R-C4-15)', async () => {
    const { c, previewed } = await setUp();
    // The writer started 10 s before `previewedAt` and committed after the preview had read: its `updated_at` is earlier than `previewedAt`, and the preview did not see it.
    await db.owner.query("UPDATE customers SET state = 'Hand Edit', updated_at = $2::timestamptz - interval '10 seconds' WHERE id = $1::uuid", [c, previewed.answer.previewedAt]);
    const result = await confirm(previewed);
    expect(result.skipped.find((row) => row.excelRow === 3)?.reasons).toEqual([{ code: 'P11', column: 'Customer Code' }]);
    expect((await db.owner.query<{ address: string | null; state: string | null }>('SELECT address, state FROM customers WHERE id = $1::uuid', [c])).rows[0]).toEqual({ address: C_ADDRESS, state: 'Hand Edit' });
    expect(result.applied).toMatchObject({ clearedFields: 0, removedNumbers: 0 });
  });

  it('the margin is the whole 30 s: a customer written 25 s before the preview time is skipped as changed, so a margin cut in the service is seen (R-C4-15, SQR-584-17)', async () => {
    const { c, previewed } = await setUp();
    await db.owner.query("UPDATE customers SET state = 'Hand Edit', updated_at = $2::timestamptz - interval '25 seconds' WHERE id = $1::uuid", [c, previewed.answer.previewedAt]);
    const result = await confirm(previewed);
    expect(result.skipped.find((row) => row.excelRow === 3)?.reasons).toEqual([{ code: 'P11', column: 'Customer Code' }]);
    expect((await db.owner.query<{ address: string | null; state: string | null }>('SELECT address, state FROM customers WHERE id = $1::uuid', [c])).rows[0]).toEqual({ address: C_ADDRESS, state: 'Hand Edit' });
    expect(result.applied).toMatchObject({ clearedFields: 0, removedNumbers: 0 });
  });

  it('a customer written more than the margin before the preview is not flagged: that is the limit of what the margin catches, and the totals tripwire is the last guard', async () => {
    const { c, previewed } = await setUp();
    await db.owner.query("UPDATE customers SET state = 'Hand Edit', updated_at = $2::timestamptz - interval '31 seconds' WHERE id = $1::uuid", [c, previewed.answer.previewedAt]);
    // The row is still an update (its action is the one the preview showed) and now clears the State too, which the token never showed: the totals tripwire refuses the whole confirm, nothing written.
    const before = await snapshot();
    await expect(confirm(previewed)).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_CHANGED', httpStatus: 409 });
    expect(await snapshot()).toBe(before);
  });
});

describe('the rates of an add are the defaults in force at the Confirm (ADR-023 decision 11.2, Verification "Rates of an add")', () => {
  it('gives the new customer the new value when a default rate changes between the preview and the Confirm, with no 409, and its entry lists it', async () => {
    const previewed = await previewOf([{ shortName: 'EXNEW', name: 'Example News Ltd' }]);
    const item = defined(SEED_PROCESS_ITEMS[0]);
    await db.mastersService.updateProcessItem(caller, item.id, { defaultValue: '41.37' });

    const result = await confirm(previewed);

    expect(result.applied).toMatchObject({ added: 1, skipped: 0 });
    const created = await customerByCode('EXNEW');
    const { rows: rate } = await db.owner.query<{ value: string }>('SELECT trim_scale(value)::text AS value FROM customer_rates WHERE customer_id = $1::uuid AND process_item_id = $2::uuid', [created.id, item.id]);
    expect(rate).toEqual([{ value: '41.37' }]);
    const defaults = (await db.owner.query<{ value: string }>('SELECT default_value::text AS value FROM process_items ORDER BY id')).rows.map((row) => row.value);
    expect(await ratesOf(created.id)).toEqual(defaults);
    const added = defined((await auditRows()).find((row) => row.event === 'master.created' && row.object_id === created.id));
    expect(added.after).toMatchObject({ rates: expect.arrayContaining([expect.objectContaining({ processItemId: item.id, value: '41.37' })]) });
  });
});

describe('one press, one result (AC-7)', () => {
  it('answers the first result again for a confirm repeated after the commit, writes nothing, and reports no P11 for the rows it wrote', async () => {
    await seedWorld();
    const previewed = await previewOf(worldRows());
    const first = await confirm(previewed);
    const after = await snapshot();

    const second = await confirm(previewed);

    expect(second.replayed).toBe(true);
    expect({ ...second, replayed: false }).toEqual(first);
    expect(second.skipped).toEqual([]);
    expect(await snapshot()).toBe(after);
  });

  it('writes once when two confirms of one preview arrive together, and the other answers the first result', async () => {
    await seedWorld();
    const previewed = await previewOf(worldRows());
    const results = await Promise.all([confirm(previewed), confirm(previewed)]);
    expect(results.map((result) => result.replayed).sort()).toEqual([false, true]);
    expect((await auditRows()).filter((row) => row.event === 'customer.import.confirmed')).toHaveLength(1);
    expect((await auditRows()).filter((row) => row.event === 'master.created')).toHaveLength(1);
  });

  it('does not answer the result recorded for the same preview by another Admin: it writes, and answers its own result (the actor filter, SQR-584-19)', async () => {
    await seedWorld();
    const previewed = await previewOf(worldRows());
    // A former Admin's summary of this very preview (only one Admin is active at a time), written after it (the token binds a preview to its Admin, so this cannot happen through the routes; the filter by actor is defence in depth for the day it could).
    const other = await insertPersonAsOwner(db, 'Other Admin', 'ADMIN', false);
    await db.owner.query(
      `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, before, after, request_id)
       VALUES ($1::uuid, 'Invented Other Admin', 'customer.import.confirmed', 'customer-import', $2::uuid, 'Customer import, other.xlsx', NULL, NULL, $3)`,
      [other, previewed.answer.previewId, AUDIT_REQUEST_ID],
    );

    const result = await confirm(previewed);

    expect(result.replayed).toBe(false);
    expect(result.applied).toMatchObject({ added: 1, updated: 2, restored: 1 });
    expect(await customerByCode('EXNEW')).toMatchObject({ deleted: false });
    expect((await auditRows()).filter((row) => row.event === 'customer.import.confirmed' && row.object_id === previewed.answer.previewId)).toHaveLength(2);
  });

  it('does not answer the result of another preview of the same file', async () => {
    await seedWorld();
    const first = await previewOf(worldRows());
    await confirm(first);
    // A second preview of the same bytes has its own ID: it is a new import, not a replay, and everything is "no change".
    const second = await previewOf(worldRows());
    const result = await confirm(second);
    expect(result.replayed).toBe(false);
    expect(result.applied).toMatchObject({ added: 0, updated: 0, restored: 0, noChange: 5 });
  });
});

describe('all or nothing (AC-4)', () => {
  it('leaves every customer, phone, rate and audit row as it was when the transaction fails after its last step', async () => {
    await seedWorld();
    const previewed = await previewOf(worldRows());
    const before = await snapshot();
    const LATE = new RangeError('a failure after the last step');
    const failing = build(createLateFailingRunner(db.transactions, LATE));
    await expect(confirmWith(failing, previewed)).rejects.toBe(LATE);
    expect(await snapshot()).toBe(before);
  });

  it('leaves everything as it was when a failure is injected after each statement in turn, the restore statement and the audit statements included', async () => {
    await seedWorld();
    const previewed = await previewOf(worldRows());
    const before = await snapshot();
    const INJECTED = new RangeError('an injected failure');

    const counting = failingAfter(db.prisma, Number.POSITIVE_INFINITY, INJECTED);
    // A dry run that counts the statements, rolled back by one failure of its own after the work.
    const LATE = new RangeError('count only');
    await expect(confirmWith(build(createLateFailingRunner(createTransactionRunner(counting.client), LATE), counting.client), previewed)).rejects.toBe(LATE);
    const total = counting.statements();
    // Lock, rows, find, read, read of the clock, rows, adds, rates, updates, restores, phones, audit: at least eight statements, and never one per row.
    expect(total).toBeGreaterThanOrEqual(8);
    expect(total).toBeLessThan(30);
    expect(await snapshot()).toBe(before);

    for (let at = 1; at <= total; at += 1) {
      const injected = failingAfter(db.prisma, at, INJECTED);
      const error: unknown = await confirmWith(build(createTransactionRunner(injected.client), injected.client), previewed).catch((caught: unknown) => caught);
      expect(error, `the failure after statement ${String(at)}`).toBe(INJECTED);
      expect(await snapshot(), `the state after a failure after statement ${String(at)}`).toBe(before);
    }
  });

  it('answers 409 IMPORT_CONFLICT with no value of the file when a writer takes a Name while the import runs, and writes nothing', async () => {
    await seedWorld();
    const CANARY = ['CANARY', 'NAME', 'z4k'].join('_');
    const previewed = await previewOf([{ shortName: 'EXCANARY', name: CANARY }]);
    const real = createCustomerImportMethods(db.prisma);
    // A writer outside the lock order: the Name is taken inside the transaction, just before the import's own INSERT, so only the database's unique index can say no.
    const racing: CustomerImportMethods = {
      ...real,
      writeImport: async (tx, writes) => {
        await clientFor(db.prisma, tx).$executeRaw`INSERT INTO customers (name, short_name) VALUES (${CANARY}, 'EXRACER')`;
        return real.writeImport(tx, writes);
      },
    };
    const before = await snapshot();
    const error: unknown = await build(db.transactions, db.prisma, racing).confirm(caller, { token: previewed.answer.token, acknowledged: acknowledgedOf(previewed.answer), fileName: 'x.xlsx', bytes: previewed.bytes }).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: 'IMPORT_CONFLICT', httpStatus: 409, message: 'Something changed while importing. Preview the file again.' });
    expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toContain(CANARY);
    expect(await snapshot()).toBe(before);
  });
});

/**
 * A Prisma client that counts every statement of a transaction (a raw statement or a model call) and throws `failure` right after the `at`-th one has run, so the statement's effects are in the open transaction when it
 * fails. The test's own reads go through `db.owner`, never through this client.
 */
function failingAfter(real: PrismaClient, at: number, failure: Error): { readonly client: PrismaClient; statements(): number } {
  let count = 0;
  const intercept = <T extends object>(target: T): T =>
    new Proxy(target, {
      get(object, property, receiver) {
        const value: unknown = Reflect.get(object, property, receiver);
        if (typeof value !== 'function') return value;
        const run = value as (...args: unknown[]) => unknown;
        const counted = typeof property === 'string' && (property === '$executeRaw' || property === '$queryRaw' || property === 'create' || property === 'findMany');
        return (...args: unknown[]) => {
          const result = run.apply(object, args);
          if (!counted) return result;
          return Promise.resolve(result).then((done) => {
            count += 1;
            if (count === at) throw failure;
            return done;
          });
        };
      },
    });
  const client = new Proxy(real, {
    get(object, property, receiver) {
      const value: unknown = Reflect.get(object, property, receiver);
      if (property === '$transaction') {
        return (work: (inner: object) => Promise<unknown>, options: unknown) => (value as (w: unknown, o: unknown) => Promise<unknown>).call(object, (inner: object) => work(intercept(inner)), options);
      }
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(object) : value;
    },
  });
  return { client, statements: () => count };
}
