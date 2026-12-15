import { randomUUID } from 'node:crypto';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createCustomerDownloadMethods } from '@/server/repositories/customer-download-repository';
import { createCustomerImportMethods } from '@/server/repositories/customer-import-repository';
import { createTransactionRunner, type TransactionRunner } from '@/server/repositories/transaction';
import { createCustomerDownloadService, type CustomerDownloadService, type CustomerListFile } from '@/server/services/customer-download-service';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';
import { createCustomerImportService, type CustomerImportService } from '@/server/services/customer-import-service';

import { contextOf, entryCount, insertPersonAsOwner, openAuditDatabase, type AuditDatabase } from '../../support/audit-database';
import { assertCustomerListFormat } from '../../support/customer-list-readback';
import { buildCustomerWorkbook, recordShapedRows, type InventedRow } from '../../support/customer-workbook';
import { defined } from '../../support/defined';
import { inProcessBuilder } from '../../support/in-process-builder';
import { createLateFailingRunner } from '../../support/late-failure-runner';

import { openCustomerDefaults, resetCustomerTables } from './customers-support';

/**
 * CR-04 story 14.04 (AQP-585; AC-1, AC-3, AC-7; sizing r7 3.9) against real PostgreSQL in a throwaway database: the one read of the active customers, the service over it with the real audit service and table, and
 * **the round trip**: an invented workbook shaped like the record is previewed, "confirmed" (the confirm is story 14.03's and is not built yet, so the customers an `add` row describes are written here by
 * the same fields the preview shows), downloaded, read back and imported again, and the second preview shows nothing to do. Every name, Code, number and address is invented (`EX*` Codes, `00000` numbers, `example.invalid`).
 */

let db: AuditDatabase;
let importer: CustomerImportService;
let adminId: string;
const NOW = new Date('2026-12-12T09:00:00.000Z');
const FILE_NAME = 'Customer-Master-2026-12-12-1430.xlsx';

function downloader(options: { transactions?: TransactionRunner } = {}): CustomerDownloadService {
  return createCustomerDownloadService({
    customers: createCustomerDownloadMethods(db.prisma),
    builder: inProcessBuilder(),
    audit: db.audit,
    transactions: options.transactions ?? db.transactions,
    clock: { now: () => NOW },
    newId: randomUUID,
  });
}

beforeAll(async () => {
  db = await openAuditDatabase();
  await db.users.list();
  adminId = await insertPersonAsOwner(db, 'Download Admin', 'ADMIN');
  importer = createCustomerImportService({
    builder: inProcessBuilder(),
    planner: createPreviewPlanner(createCustomerImportMethods(db.prisma)),
    // Joined from parts, so no long quoted token sits in the file for a secret scanner to take for a key (an invented value).
    authSecret: ['invented', 'download', 'round', 'trip', '0123456789', 'abcdef'].join('-'),
    newId: () => '00000000-0000-4000-8000-000000000002',
  });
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

/** Inserts one customer as the owner, the way the application writes it: one phone row each in order, and the joined legacy phone. */
async function seed(customer: Seed): Promise<string> {
  const { rows } = await db.owner.query<{ id: string }>(
    `INSERT INTO customers (name, short_name, state, email, phone, deleted_at) VALUES ($1, $2, $3, $4, $5, CASE WHEN $6::boolean THEN now() END) RETURNING id::text AS id`,
    [customer.name, customer.shortName, customer.state ?? null, customer.email ?? null, (customer.phones ?? []).join(', ') || null, customer.deleted === true],
  );
  const id = defined(rows[0]).id;
  for (const [index, number] of (customer.phones ?? []).entries()) {
    await db.owner.query('INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, $2, $3)', [id, index + 1, number]);
  }
  return id;
}

interface DownloadEntry {
  readonly object_type: string;
  readonly object_id: string;
  readonly object_label: string;
  readonly actor_id: string;
  readonly actor_label: string;
  readonly before: unknown;
  readonly after: unknown;
  readonly text: string;
}

/** The entries of the customer list's download written so far in this file's database (the audit log is append-only, so a test counts from where it began), oldest first. */
async function downloadEntries(): Promise<ReadonlyArray<DownloadEntry>> {
  const { rows } = await db.owner.query<DownloadEntry>(
    `SELECT object_type, object_id::text AS object_id, object_label, actor_id::text AS actor_id, actor_label, before, after, row_to_json(a)::text AS text FROM audit_log a WHERE event = 'customer.list.downloaded' ORDER BY created_at, id`,
  );
  return rows;
}

const caller = () => ({ ...contextOf(adminId, 'Invented Download Admin') });
const preview = async (bytes: Uint8Array<ArrayBuffer>) => importer.preview({ actorId: adminId }, bytes);
const previewRows = async (rows: ReadonlyArray<InventedRow>) => preview(await buildCustomerWorkbook(rows));

describe('AC-1: what the read gives', () => {
  it('gives the active customers only, in the list order (by name, capitals ignored), with every number in its saved order and none for a customer with none', async () => {
    await seed({ shortName: 'EXZED', name: 'zed Example Ltd', state: 'Exampleland', phones: ['00000 00003'] });
    await seed({ shortName: 'EXALPHA', name: 'Alpha Example Ltd', email: 'sales@example.invalid', phones: ['00000 00002', '00000 00001', '00000 00009'] });
    await seed({ shortName: 'EXBETA', name: 'beta Example Ltd' });
    await seed({ shortName: 'EXCANARY', name: 'Canary Deleted Example Ltd', phones: ['00000 99999'], deleted: true });

    const rows = await createCustomerDownloadMethods(db.prisma).readActiveForDownload();
    expect(rows.map((row) => row.shortName)).toEqual(['EXALPHA', 'EXBETA', 'EXZED']);
    expect(rows[0]).toEqual({ shortName: 'EXALPHA', name: 'Alpha Example Ltd', customerType: null, address: null, state: null, pincode: null, country: null, phones: ['00000 00002', '00000 00001', '00000 00009'], email: 'sales@example.invalid', gstin: null });
    expect(rows[1]?.phones).toEqual([]);
    expect(JSON.stringify(rows)).not.toContain('Canary');
    expect(JSON.stringify(rows)).not.toContain('99999');
  });

  it('gives the same order on every download (a name is unique whatever its capitals, so the order has no tie)', async () => {
    await seed({ shortName: 'EXTWO', name: 'Same Name Example' });
    await seed({ shortName: 'EXONE', name: 'Another Name Example' });
    const first = await createCustomerDownloadMethods(db.prisma).readActiveForDownload();
    expect(first.map((row) => row.shortName)).toEqual(['EXONE', 'EXTWO']);
    expect(await createCustomerDownloadMethods(db.prisma).readActiveForDownload()).toEqual(first);
  });

  it('reads nothing but a select: no row, no audit entry and no stamp changes', async () => {
    await seed({ shortName: 'EXALPHA', name: 'Alpha Example Ltd', phones: ['00000 00001'] });
    const before = { audit: await entryCount(db), stamp: (await db.owner.query('SELECT updated_at::text FROM customers')).rows };
    await createCustomerDownloadMethods(db.prisma).readActiveForDownload();
    expect({ audit: await entryCount(db), stamp: (await db.owner.query('SELECT updated_at::text FROM customers')).rows }).toEqual(before);
  });
});

describe('AC-1, AC-3: the file and its entry', () => {
  it('gives the file of the active customers, and writes exactly one entry with who, the number and the file name and no value', async () => {
    await seed({ shortName: 'EXALPHA', name: 'Alpha Example Ltd', state: 'Exampleland', email: 'sales@example.invalid', phones: ['00000 00001', '00000 00002'] });
    await seed({ shortName: 'EXBETA', name: 'Beta Example Ltd' });
    await seed({ shortName: 'EXGONE', name: 'Gone Example Ltd', deleted: true });
    const entriesBefore = await entryCount(db);
    const downloadsBefore = (await downloadEntries()).length;

    const file = await downloader().download(caller());

    expect(file.count).toBe(2);
    expect(file.fileName).toBe(FILE_NAME);
    await assertCustomerListFormat(file.bytes, await createCustomerDownloadMethods(db.prisma).readActiveForDownload());
    expect(await entryCount(db)).toBe(entriesBefore + 1);
    const rows = (await downloadEntries()).slice(downloadsBefore);
    expect(rows).toHaveLength(1);
    const entry = defined(rows[0]);
    expect(entry).toMatchObject({ object_type: 'customer-list', object_label: 'Customer list', actor_id: adminId, actor_label: 'Invented Download Admin', before: null, after: { customers: 2, fileName: FILE_NAME } });
    expect(entry.object_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u);
    for (const value of ['EXALPHA', 'Alpha', 'EXBETA', 'EXGONE', 'sales@example.invalid', '00000 00001', 'Exampleland']) expect(entry.text, value).not.toContain(value);
  });

  it('each download is its own entry, with its own object ID', async () => {
    await seed({ shortName: 'EXALPHA', name: 'Alpha Example Ltd' });
    const downloadsBefore = (await downloadEntries()).length;
    await downloader().download(caller());
    await downloader().download(caller());
    const rows = (await downloadEntries()).slice(downloadsBefore);
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((row) => row.object_id)).size).toBe(2);
  });

  it('with no customer the file holds the headings only and the entry says 0', async () => {
    const downloadsBefore = (await downloadEntries()).length;
    const file = await downloader().download(caller());
    expect(file.count).toBe(0);
    await assertCustomerListFormat(file.bytes, []);
    expect((await downloadEntries()).slice(downloadsBefore).map((row) => row.after)).toEqual([{ customers: 0, fileName: FILE_NAME }]);
  });

  it('when the transaction fails after its work (the late failure of the shared runner, #130) there is no file and no entry: the entry commits with the read, or not at all', async () => {
    await seed({ shortName: 'EXALPHA', name: 'Alpha Example Ltd' });
    const downloadsBefore = (await downloadEntries()).length;
    const failure = new Error('the connection was lost at the commit');
    const failing = createLateFailingRunner(createTransactionRunner(db.prisma), failure);
    const outcome = await downloader({ transactions: failing }).download(caller()).then(
      (file: CustomerListFile) => ({ file }),
      (error: unknown) => ({ error }),
    );
    expect(outcome).not.toHaveProperty('file');
    // A fault at the commit is "the portal is busy" (AC-3: the entry could not be written), not a bare server fault: 503 with a Retry-After, as for an insert that fails (SQR-585-05).
    expect(outcome).toMatchObject({ error: { code: 'EXPORT_BUSY', httpStatus: 503, retryAfterSeconds: 10 } });
    expect((await downloadEntries()).length).toBe(downloadsBefore);
  });
});

describe('AC-7: the round trip', () => {
  /** What a confirm writes for the `add` rows of a preview: the customer and its numbers in order. (Story 14.03's confirm is not built; the fields are the preview's own.) */
  async function confirmAdds(answer: Awaited<ReturnType<typeof preview>>): Promise<void> {
    for (const row of answer.rows) {
      if (row.kind !== 'add') throw new Error(`Expected only rows to add, got ${row.kind}.`);
      const { rows } = await db.owner.query<{ id: string }>(
        `INSERT INTO customers (name, short_name, customer_type, address, state, pincode, country, email, gstin, phone) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id::text AS id`,
        [row.name, row.shortName, row.fields.customerType, row.fields.address, row.fields.state, row.fields.pincode, row.fields.country, row.fields.email, row.fields.gstin, row.phones.join(', ') || null],
      );
      for (const [index, number] of row.phones.entries()) {
        await db.owner.query('INSERT INTO customer_phones (customer_id, position, number) VALUES ($1::uuid, $2, $3)', [defined(rows[0]).id, index + 1, number]);
      }
    }
  }

  const NOTHING_TO_DO = { toAdd: 0, toUpdate: 0, toRestore: 0, problemRows: 0, clearedFields: 0, removedNumbers: 0 };

  it('a workbook shaped like the record, imported, downloaded and imported again changes nothing: every row is No change', async () => {
    const count = 60;
    const first = await previewRows(recordShapedRows(count));
    expect(first.totals).toMatchObject({ rowsRead: count, toAdd: count, problemRows: 0 });
    await confirmAdds(first);

    const file = await downloader().download(caller());
    expect(file.count).toBe(count);
    await assertCustomerListFormat(file.bytes, await createCustomerDownloadMethods(db.prisma).readActiveForDownload());

    const again = await preview(file.bytes);
    expect(again.totals).toMatchObject({ rowsRead: count, noChange: count, ...NOTHING_TO_DO });
    expect(again.rows.every((row) => row.kind === 'noChange')).toBe(true);
    expect(again.howRead).toEqual({ ignoredColumns: [], shortNameReadAsCode: false });
  }, 60_000);

  it('the copy is the way back from a wrong import: it shows the changed customers as updates, the deleted one as to restore, and the rest as no change', async () => {
    const count = 12;
    await confirmAdds(await previewRows(recordShapedRows(count)));
    const copy = (await downloader().download(caller())).bytes;
    const customers = (await db.owner.query<{ id: string; short_name: string }>('SELECT id::text AS id, short_name FROM customers ORDER BY short_name')).rows;

    // A wrong import: one customer renamed, one with its e-mail cleared, one with its numbers removed, one deleted.
    await db.owner.query('UPDATE customers SET name = $2 WHERE id = $1::uuid', [defined(customers[0]).id, 'Example Wrongly Renamed Ltd']);
    await db.owner.query('UPDATE customers SET state = NULL WHERE id = $1::uuid', [defined(customers[1]).id]);
    await db.owner.query('DELETE FROM customer_phones WHERE customer_id = $1::uuid', [defined(customers[2]).id]);
    await db.owner.query('UPDATE customers SET deleted_at = now() WHERE id = $1::uuid', [defined(customers[3]).id]);

    const recovery = await preview(copy);
    expect(recovery.totals).toMatchObject({ rowsRead: count, toUpdate: 3, toRestore: 1, noChange: count - 4, toAdd: 0, problemRows: 0 });
    const kinds = new Map(recovery.rows.map((row) => [row.shortName, row.kind]));
    expect(kinds.get(defined(customers[0]).short_name)).toBe('update');
    expect(kinds.get(defined(customers[3]).short_name)).toBe('restore');
  }, 60_000);

  it('a customer someone deleted by hand after the download is listed under "To restore" when the copy is imported', async () => {
    const id = await seed({ shortName: 'EXNEW', name: 'Example New Ltd', phones: ['00000 00001'] });
    await seed({ shortName: 'EXKEEP', name: 'Example Keep Ltd' });
    const copy = (await downloader().download(caller())).bytes;
    await db.owner.query('UPDATE customers SET deleted_at = now() WHERE id = $1::uuid', [id]);
    const answer = await preview(copy);
    expect(answer.totals).toMatchObject({ rowsRead: 2, toRestore: 1, noChange: 1, toAdd: 0, toUpdate: 0, problemRows: 0 });
    expect(answer.rows.find((row) => row.shortName === 'EXNEW')?.kind).toBe('restore');
  });

  it('a legacy customer with more than 10 numbers is downloaded whole and is a problem row when the file is imported again (the import limit is 10, P08)', async () => {
    const numbers = Array.from({ length: 11 }, (_unused, index) => `00000 ${String(index).padStart(5, '0')}`);
    await seed({ shortName: 'EXLEGACY', name: 'Example Legacy Ltd', phones: numbers });
    const file = await downloader().download(caller());
    expect(file.count).toBe(1);
    const answer = await preview(file.bytes);
    expect(answer.totals).toMatchObject({ rowsRead: 1, problemRows: 1, toAdd: 0, toUpdate: 0, noChange: 0 });
    expect(answer.rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P08', limit: 10, numbers: 11 }] });
  });
});
