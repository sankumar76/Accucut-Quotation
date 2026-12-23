import { randomUUID } from 'node:crypto';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';
import { createAuditRepository } from '@/server/repositories/audit-repository';
import { createCustomerImportMethods, type CustomerImportMethods } from '@/server/repositories/customer-import-repository';
import { createAuditService } from '@/server/services/audit-service';
import { createCustomerImportConfirmer, type ConfirmCaller, type CustomerImportConfirmer } from '@/server/services/customer-import-confirm-service';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';
import { createCustomerImportService, type CustomerImportService } from '@/server/services/customer-import-service';

import { ADMIN_NAME, AUDIT_REQUEST_ID, insertPersonAsOwner, openAuditDatabase, type AuditDatabase } from '../../support/audit-database';
import { buildCustomerWorkbook, type InventedRow } from '../../support/customer-workbook';
import { defined } from '../../support/defined';
import { inProcessBuilder } from '../../support/in-process-builder';

import { openCustomerDefaults, resetCustomerTables } from './customers-support';

/**
 * CR-04 story 14.03 (AQP-584), SQR-584-15 of the combined review: the heaviest path of the confirm, against real PostgreSQL in a throwaway database (AC-4; NFR-037; sizing r7 3.2; test strategy 13.1).
 *   - A file of 2,000 invented rows is written through the real preview and the real confirm within the 30 s budget. The time is in the failure message, and CI fails only above 30 s, so a slow runner is not a false red below it.
 *   - The confirm races a parallel Process Master add, in both orders. Either one waits for the table lock the other holds and then runs; neither deadlocks, and no customer is left without a rate for an item (the "partial write").
 * Behind a connection pooler in transaction mode the same 2,000-row test was run once by hand; CI keeps the direct connection only (the coordinator's ruling on SQR-584-15).
 * Every name, Code and number is invented (`EX*` Codes, `+99 555 01nn` numbers, `example.test` addresses).
 */

const SECRET = ['invented', 'import', 'load', 'secret', '0123456789', 'abcdef'].join('-');

/** The agreed budget of the confirm (AC-4, NFR-037): one transaction, 30 s. */
const BUDGET_MILLISECONDS = 30_000;
/** The test's own limit: set-up, the preview and the confirm of 2,000 rows, well above the budget it asserts. */
const TEST_LIMIT_MILLISECONDS = 120_000;
const SEEDED = 2_000;
const UPDATED = 1_000;
const ADDED = 1_000;
const PROCESS_ITEMS_AT_START = 15;

let db: AuditDatabase;
let adminId: string;
let preview: CustomerImportService;
let caller: ConfirmCaller;

function build(customers: CustomerImportMethods = createCustomerImportMethods(db.prisma)): CustomerImportConfirmer {
  return createCustomerImportConfirmer({
    builder: inProcessBuilder(),
    transactions: db.transactions,
    customers,
    audit: createAuditService({ audit: createAuditRepository(db.prisma) }),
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
});

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await openCustomerDefaults(db);
});
afterEach(async () => {
  await resetCustomerTables(db);
});

interface Previewed {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly answer: CustomerImportPreview;
}

async function previewOf(rows: ReadonlyArray<InventedRow>): Promise<Previewed> {
  const bytes = await buildCustomerWorkbook(rows);
  return { bytes, answer: await preview.preview({ actorId: adminId }, bytes) };
}

const confirmWith = (who: CustomerImportConfirmer, previewed: Previewed): Promise<CustomerImportResult> =>
  who.confirm(caller, {
    token: previewed.answer.token,
    acknowledged: JSON.stringify({ clearedFields: previewed.answer.totals.clearedFields, removedNumbers: previewed.answer.totals.removedNumbers }),
    fileName: 'example-customers.xlsx',
    bytes: previewed.bytes,
  });

const count = async (sql: string, values: ReadonlyArray<string> = []): Promise<number> => Number(defined((await db.owner.query<{ n: string }>(sql, [...values])).rows[0]).n);

/** The Codes of the customers that lack a rate row for some item: the "partial write" of a customer made while an item was being added. Empty when every customer has every item. */
async function customersMissingARate(): Promise<ReadonlyArray<string>> {
  const { rows } = await db.owner.query<{ short_name: string }>(
    `SELECT c.short_name FROM customers c
     WHERE (SELECT count(*) FROM customer_rates r WHERE r.customer_id = c.id) <> (SELECT count(*) FROM process_items)
     ORDER BY c.short_name`,
  );
  return rows.map((row) => row.short_name);
}

/** Is any session of this database waiting for a lock? `pg_locks` is readable by every role, and so are the process IDs of `pg_stat_activity`. */
async function someoneIsWaitingForALock(): Promise<boolean> {
  const { rows } = await db.owner.query<{ waiting: number }>(
    `SELECT count(*)::int AS waiting FROM pg_locks l
     WHERE NOT l.granted AND l.pid IN (SELECT pid FROM pg_stat_activity WHERE datname = current_database())`,
  );
  return defined(rows[0]).waiting > 0;
}

async function waitUntilSomeoneWaits(what: string): Promise<void> {
  const deadline = Date.now() + 3_000;
  while (Date.now() < deadline) {
    if (await someoneIsWaitingForALock()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`${what} never waited for the table lock`);
}

/** A promise and the function that settles it: the gate a transaction holds its lock behind. */
function gateOf(): { readonly opened: Promise<void>; open(): void } {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
}

const phoneOf = (number: number): string => `+99 555 01${String(number % 100).padStart(2, '0')}`;

describe('a file of 2,000 rows (AC-4, NFR-037)', () => {
  it(
    'writes 1,000 updates and 1,000 adds in one transaction within 30 s, and the time is in the failure message',
    async () => {
      const stored = Array.from({ length: SEEDED }, (_, index) => ({ shortName: `EX${String(index).padStart(5, '0')}`, name: `Example Company Number ${index} Ltd` }));
      // Made an hour ago, so that no customer is "changed after the preview" (the margin is 30 s).
      await db.owner.query(
        `INSERT INTO customers (name, short_name, state, email, phone, created_at, updated_at)
         SELECT n, s, 'Example State', lower(s) || '@example.test', '+99 555 0101, +99 555 0102', now() - interval '1 hour', now() - interval '1 hour'
         FROM unnest($1::text[], $2::text[]) AS t(n, s)`,
        [stored.map((one) => one.name), stored.map((one) => one.shortName)],
      );
      await db.owner.query(
        `INSERT INTO customer_phones (customer_id, position, number)
         SELECT c.id, p.position, p.number FROM customers c CROSS JOIN (VALUES (1::smallint, '+99 555 0101'), (2::smallint, '+99 555 0102')) AS p(position, number)`,
      );
      await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, pi.id, pi.default_value FROM customers c CROSS JOIN process_items pi');

      // The first 1,000 stored customers are updated (the State changes, the Email goes, the two numbers are replaced); 1,000 new Codes are added with two numbers each.
      const file: InventedRow[] = [
        ...stored.slice(0, UPDATED).map((one, index) => ({ shortName: one.shortName, name: one.name, state: 'Other State', mobile: `${phoneOf(index)}, ${phoneOf(index + 1)}` })),
        ...Array.from({ length: ADDED }, (_, index) => ({
          shortName: `EXNEW${String(index).padStart(5, '0')}`,
          name: `Example New Company Number ${index} Ltd`,
          state: 'New State',
          mobile: `${phoneOf(index)}, ${phoneOf(index + 7)}`,
          email: `new${index}@example.test`,
        })),
      ];
      const previewed = await previewOf(file);
      expect(previewed.answer.totals).toMatchObject({ rowsRead: SEEDED, toAdd: ADDED, toUpdate: UPDATED, problemRows: 0, clearedFields: UPDATED });

      const started = performance.now();
      const result = await confirmWith(build(), previewed);
      const ms = Math.round(performance.now() - started);

      // The agreed budget is 30 s (AC-4, test strategy 13.1): the measured time is in the message, and a slow runner is not a false red below it.
      expect(ms, `the confirm of 2,000 rows (1,000 updates, 1,000 adds) against 2,000 stored customers took ${String(ms)} ms`).toBeLessThan(BUDGET_MILLISECONDS);
      expect(result).toMatchObject({ replayed: false, applied: { added: ADDED, updated: UPDATED, restored: 0, skipped: 0, clearedFields: UPDATED } });

      // All of it was written, in one transaction: customers, numbers, a full set of rates for each new customer, and one entry each plus the summary.
      expect(await count('SELECT count(*) AS n FROM customers')).toBe(SEEDED + ADDED);
      expect(await count("SELECT count(*) AS n FROM customers WHERE state = 'Other State'")).toBe(UPDATED);
      expect(await count('SELECT count(*) AS n FROM customer_phones')).toBe((SEEDED + ADDED) * 2);
      expect(await count('SELECT count(*) AS n FROM customer_rates')).toBe((SEEDED + ADDED) * PROCESS_ITEMS_AT_START);
      expect(await count("SELECT count(*) AS n FROM audit_log WHERE event IN ('master.created', 'master.edited') AND after->>'via' = 'import'")).toBe(ADDED + UPDATED);
      expect(await count("SELECT count(*) AS n FROM audit_log WHERE event = 'customer.import.confirmed' AND object_id = $1::uuid", [previewed.answer.previewId])).toBe(1);
    },
    TEST_LIMIT_MILLISECONDS,
  );
});

describe('the confirm against a parallel Process Master add (AC-4: the lock order)', () => {
  async function seedOne(): Promise<void> {
    await db.owner.query(
      `INSERT INTO customers (name, short_name, state, created_at, updated_at) VALUES ('Example Valves Ltd', 'EXVALVE', 'Example State', now() - interval '1 hour', now() - interval '1 hour')`,
    );
    await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, pi.id, pi.default_value FROM customers c CROSS JOIN process_items pi');
  }

  const added: InventedRow = { shortName: 'EXNEW', name: 'Example News Ltd', state: 'New State', mobile: '+99 555 0111' };
  /** An add and an update. The first test uses the add alone: an update would lock its customer row, and the row lock would make the confirm wait behind the add of a rate even without the table lock (the add gives that customer a rate row). */
  const file: ReadonlyArray<InventedRow> = [{ shortName: 'EXVALVE', name: 'Example Valves Ltd', state: 'Other State' }, added];

  it('waits for an add of a rate that holds the lock, and then writes: no deadlock, and the new customer has the new rate', async () => {
    await seedOne();
    const previewed = await previewOf([added]);

    // The add takes the table lock, makes the rate and gives it to every customer, then waits, uncommitted, behind a gate: it uses the real runner and the real repository.
    const gate = gateOf();
    const holding = gateOf();
    const adding = db.transactions.run(async (tx) => {
      await db.masterRepository.lockProcessItems(tx);
      const item = await db.masterRepository.createProcessItem({ name: 'Lock-Rate', unit: 'per kg', defaultValue: '1.37' }, tx);
      await db.masterRepository.addProcessItemToCustomers(item.id, tx);
      holding.open();
      await gate.opened;
    });
    try {
      await holding.opened;
      const confirming = confirmWith(build(), previewed);
      await waitUntilSomeoneWaits('the confirm');
      const settledEarly = await Promise.race([confirming.then(() => true, () => true), new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 300))]);
      expect(settledEarly, 'the confirm must wait for the Process Master lock').toBe(false);
      gate.open();
      await adding;
      const result = await confirming;
      expect(result.applied).toMatchObject({ added: 1, updated: 0, skipped: 0 });
    } finally {
      gate.open(); // a failed check above must not leave the add open until its time limit
      await adding.catch(() => undefined);
    }

    expect(await count('SELECT count(*) AS n FROM process_items')).toBe(PROCESS_ITEMS_AT_START + 1);
    // The customer the import added starts at the default of every item, the one added a moment earlier included.
    expect(await customersMissingARate()).toEqual([]);
    expect(await count("SELECT count(*) AS n FROM customers WHERE short_name = 'EXNEW'")).toBe(1);
  });

  it('holds the lock against an add of a rate that arrives meanwhile, which waits and then runs: no deadlock, and every customer, the imported one too, has the new rate', async () => {
    await seedOne();
    const previewed = await previewOf(file);

    // The confirm has taken the table lock and waits, uncommitted, just before its write.
    const real = createCustomerImportMethods(db.prisma);
    const gate = gateOf();
    const holding = gateOf();
    const gated: CustomerImportMethods = {
      ...real,
      writeImport: async (tx, writes) => {
        holding.open();
        await gate.opened;
        return real.writeImport(tx, writes);
      },
    };
    const confirming = confirmWith(build(gated), previewed);
    let adding: Promise<unknown> = Promise.resolve();
    try {
      await holding.opened;
      adding = db.mastersService.createProcessItem(caller, { name: 'Lock-Rate', unit: 'per kg', defaultValue: '1.37' });
      await waitUntilSomeoneWaits('the add of a rate');
      const settledEarly = await Promise.race([adding.then(() => true, () => true), new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 300))]);
      expect(settledEarly, 'the add of a rate must wait for the lock the confirm holds').toBe(false);
      gate.open();
      const result = await confirming;
      expect(result.applied).toMatchObject({ added: 1, updated: 1, skipped: 0 });
      await adding;
    } finally {
      gate.open();
      await confirming.catch(() => undefined);
      await adding.catch(() => undefined);
    }

    expect(await count('SELECT count(*) AS n FROM process_items')).toBe(PROCESS_ITEMS_AT_START + 1);
    expect(await customersMissingARate()).toEqual([]);
    expect(await count('SELECT count(*) AS n FROM customers')).toBe(2);
  });
});
