import { z } from 'zod';

import { ConflictError } from '../../lib/errors';
import type { StoredCustomer } from '../../lib/masters/customer-import-plan';
import { IMPORT_CONFLICT_CODE, IMPORT_CONFLICT_MESSAGE } from '../../lib/masters/customer-import-result';
import type { AddWrite, ChangeWrite } from '../../lib/masters/customer-import-writes';

import { trimDecimalText } from './decimal-text';
import { uniqueViolationOf, withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * The one read of the customer import's preview (STORY-14.02; sizing r7 3.3.2 "Checks against the portal", 3.4; ADR-023): **every customer, deleted ones included**, with the importable details, the phone numbers
 * in saved order, whether it is deleted and how many of its rates differ from the defaults (a count, never a rate, so a restore row can say "2 rates differ from the defaults, as they were"). An explicit select
 * (no `*`): the ID, the Code, the Name, the five details, E-mail, Address, the numbers, `deleted_at` as a flag and the count. At 2,000 customers it is one query of a few hundred KB. **A read, never a write.**
 *
 * Contact data of every customer, class Confidential (NFR-002, NFR-041): this module is on the blocked list of the engineer-import rule and its only caller is the Admin-only import planner.
 *
 * `readAt` is the database's `now()` taken **before** the customers are read, so a customer changed after it has an `updated_at` later than the preview's `previewedAt` and the confirm treats it as changed (P11):
 * a clock taken after the read could hide a change made between the two.
 */

export interface CustomerImportRead {
  readonly readAt: Date;
  readonly customers: ReadonlyArray<StoredCustomer>;
}

/** An add with the ID the application made for it (the confirm makes the IDs, so the rates and the audit entry can name the customer before the statement runs). */
export interface ImportAdd extends AddWrite {
  readonly customerId: string;
}

/** What the confirm writes, by kind. Built from the plan by `writesOf`; the IDs of an update or a restore are the ones the plan matched. */
export interface ImportWritePlan {
  readonly adds: ReadonlyArray<ImportAdd>;
  readonly updates: ReadonlyArray<ChangeWrite>;
  readonly restores: ReadonlyArray<ChangeWrite>;
}

/** One Process Master item at its default, as the audit entry of an add lists it. Decimal text with at least two decimals. */
export interface ImportDefaultRate {
  readonly processItemId: string;
  readonly name: string;
  readonly unit: string;
  readonly value: string;
}

export interface ReadForImportOptions {
  /** The confirm reads in its transaction. Without it the read is the preview's: on its own. */
  readonly tx?: Transaction;
  /** The preview's `previewedAt`: a customer whose `updated_at` (or `created_at`) is later is flagged `changedSincePreview` (`createdSincePreview`). Without it no flag is set. */
  readonly since?: Date;
}

export interface CustomerImportMethods {
  readAllForImport(options?: ReadForImportOptions): Promise<CustomerImportRead>;
  /**
   * The Process Master table lock, **first** (STORY-14.03 AC-4; PRF-01): the same lock every customer writer takes before it touches a row, so no hand edit, Process Master change or reset can interleave with the
   * import, and none can deadlock with it.
   */
  lockProcessMaster(tx: Transaction): Promise<void>;
  /** The Process Master's items at their current defaults, in the order of the Process Master: the rates a new customer starts at, which the add's audit entry lists as a hand add's does. */
  defaultRates(tx: Transaction): Promise<ReadonlyArray<ImportDefaultRate>>;
  /** Then the rows the import will write, in ID order, deleted ones included (a restore's customer is deleted: this query does not filter on `deleted_at`). */
  lockCustomers(tx: Transaction, ids: ReadonlyArray<string>): Promise<void>;
  /**
   * The summary entry of an earlier confirm of this preview by this Admin, or `null` (STORY-14.03 AC-7, sizing r7 3.6 step 3.1a): `event = 'customer.import.confirmed' AND object_id = previewId AND actor_id = actor AND
   * created_at >= previewedAt`, read under the lock so a second confirm of one preview sees the first one's committed entry. Returns its stored `before` and `after`.
   */
  findImportSummary(tx: Transaction, query: { readonly previewId: string; readonly actorId: string; readonly since: Date }): Promise<{ readonly before: unknown; readonly after: unknown } | null>;
  /**
   * The writes of one confirm, **set-based**: about six statements whatever the number of rows, in the caller's transaction. An update or a restore that does not change exactly one customer each (the customer was
   * deleted, or is not deleted any more) is `IMPORT_CONFLICT`, and so is a unique violation; both answer 409 with fixed words and **no PostgreSQL detail**, and the caller's transaction rolls back (AC-4).
   */
  writeImport(tx: Transaction, writes: ImportWritePlan): Promise<void>;
}

const NOW_ROW = z.tuple([z.strictObject({ readAt: z.date() })]);

const CUSTOMER_ROWS = z.array(
  z.strictObject({
    id: z.string(),
    shortName: z.string(),
    name: z.string(),
    customerType: z.string().nullable(),
    address: z.string().nullable(),
    state: z.string().nullable(),
    pincode: z.string().nullable(),
    country: z.string().nullable(),
    email: z.string().nullable(),
    gstin: z.string().nullable(),
    deleted: z.boolean(),
    phones: z.array(z.string()),
    differ: z.number().int().nonnegative(),
  }),
);

const FLAGGED_ROWS = z.array(
  CUSTOMER_ROWS.element.extend({ changed: z.boolean(), created: z.boolean() }),
);

const RATE_ROWS = z.array(z.strictObject({ processItemId: z.string(), name: z.string(), unit: z.string(), value: z.string() }));

const SUMMARY_ROWS = z.array(z.strictObject({ before: z.unknown(), after: z.unknown() }));

/** The customer JSON the set-based statements read: only the columns that the plan sets are present, so a column that is left out stays as it is. */
const NULLABLE_COLUMNS = ['customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin'] as const;

/** The legacy `customers.phone`: the numbers joined with ", " (the dual write), `null` for none. */
const joined = (phones: ReadonlyArray<string>): string | null => (phones.length === 0 ? null : phones.join(', '));

/** The rows of one change statement as JSON: the ID and `cols`, which holds exactly the columns to set (a cleared one as JSON `null`). */
function changeRows(writes: ReadonlyArray<ChangeWrite>): string {
  return JSON.stringify(
    writes.map((write) => ({ id: write.customerId, cols: { ...write.set, ...(write.phones === null ? {} : { phone: joined(write.phones) }) } })),
  );
}

/** Every customer that is added, with its phone numbers in order. */
const addRows = (adds: ReadonlyArray<ImportAdd>): string =>
  JSON.stringify(
    adds.map((add) => ({
      id: add.customerId,
      name: add.name,
      shortName: add.shortName,
      phone: joined(add.phones),
      ...Object.fromEntries(NULLABLE_COLUMNS.map((column) => [column, add[column]])),
    })),
  );

const conflict = (): ConflictError => new ConflictError(IMPORT_CONFLICT_MESSAGE, { code: IMPORT_CONFLICT_CODE });

/**
 * One change statement, for updates (`restore = false`: the customer must not be deleted) or restores (`restore = true`: it must be deleted, and `deleted_at` is cleared). A column is set only when its name is in the
 * row's `cols`, so the same statement serves every row whatever columns it changes; `->>` gives SQL NULL for a JSON null, which is how a field is cleared. `jsonb_exists` is the function form of the `?` operator,
 * which a bound statement cannot carry. The count of the rows it changed is returned.
 */
async function changeStatement(client: ReturnType<typeof clientFor>, writes: ReadonlyArray<ChangeWrite>, restore: boolean): Promise<number> {
  if (writes.length === 0) return 0;
  return client.$executeRaw`
    UPDATE customers c SET
      name = CASE WHEN jsonb_exists(u.cols, 'name') THEN u.cols->>'name' ELSE c.name END,
      short_name = CASE WHEN jsonb_exists(u.cols, 'shortName') THEN u.cols->>'shortName' ELSE c.short_name END,
      customer_type = CASE WHEN jsonb_exists(u.cols, 'customerType') THEN u.cols->>'customerType' ELSE c.customer_type END,
      address = CASE WHEN jsonb_exists(u.cols, 'address') THEN u.cols->>'address' ELSE c.address END,
      state = CASE WHEN jsonb_exists(u.cols, 'state') THEN u.cols->>'state' ELSE c.state END,
      pincode = CASE WHEN jsonb_exists(u.cols, 'pincode') THEN u.cols->>'pincode' ELSE c.pincode END,
      country = CASE WHEN jsonb_exists(u.cols, 'country') THEN u.cols->>'country' ELSE c.country END,
      email = CASE WHEN jsonb_exists(u.cols, 'email') THEN u.cols->>'email' ELSE c.email END,
      gstin = CASE WHEN jsonb_exists(u.cols, 'gstin') THEN u.cols->>'gstin' ELSE c.gstin END,
      phone = CASE WHEN jsonb_exists(u.cols, 'phone') THEN u.cols->>'phone' ELSE c.phone END,
      deleted_at = CASE WHEN ${restore}::boolean THEN NULL ELSE c.deleted_at END,
      updated_at = now()
    FROM jsonb_to_recordset(${changeRows(writes)}::jsonb) AS u(id uuid, cols jsonb)
    WHERE c.id = u.id AND (c.deleted_at IS NOT NULL) = ${restore}::boolean`;
}

/** The phone lists that change: a customer's old rows go and its new list is inserted in order, in two statements for all of them (adds have no old rows). */
async function phoneStatements(client: ReturnType<typeof clientFor>, lists: ReadonlyArray<{ readonly id: string; readonly phones: ReadonlyArray<string> }>, replaced: ReadonlyArray<string>): Promise<void> {
  if (replaced.length > 0) await client.$executeRaw`DELETE FROM customer_phones WHERE customer_id = ANY(${replaced}::uuid[])`;
  const numbered = lists.filter((list) => list.phones.length > 0);
  if (numbered.length === 0) return;
  await client.$executeRaw`
    INSERT INTO customer_phones (customer_id, position, number)
    SELECT l.id, n.position::smallint, n.number
    FROM jsonb_to_recordset(${JSON.stringify(numbered.map((list) => ({ id: list.id, phones: list.phones })))}::jsonb) AS l(id uuid, phones jsonb)
    CROSS JOIN LATERAL jsonb_array_elements_text(l.phones) WITH ORDINALITY AS n(number, position)`;
}

async function writeStatements(client: ReturnType<typeof clientFor>, writes: ImportWritePlan): Promise<void> {
  if (writes.adds.length > 0) {
    await client.$executeRaw`
      INSERT INTO customers (id, name, short_name, phone, customer_type, address, state, pincode, country, email, gstin)
      SELECT a.id, a.name, a."shortName", a.phone, a."customerType", a.address, a.state, a.pincode, a.country, a.email, a.gstin
      FROM jsonb_to_recordset(${addRows(writes.adds)}::jsonb) AS a(id uuid, name text, "shortName" text, phone text, "customerType" text, address text, state text, pincode text, country text, email text, gstin text)`;
    // SPEC section 4.2 rule 1: a new customer starts at the current default of every Process Master item. The table lock is held, so no item can appear or go in between.
    await client.$executeRaw`
      INSERT INTO customer_rates (customer_id, process_item_id, value)
      SELECT c.id, pi.id, pi.default_value FROM process_items pi CROSS JOIN unnest(${writes.adds.map((add) => add.customerId)}::uuid[]) AS c(id)`;
  }
  // Each statement must change exactly the customers it was given: a customer deleted since the plan (an update), or brought back since (a restore), makes the whole confirm a conflict (sizing r7 3.6 step 3.3).
  if ((await changeStatement(client, writes.updates, false)) !== writes.updates.length) throw conflict();
  if ((await changeStatement(client, writes.restores, true)) !== writes.restores.length) throw conflict();
  const changed = [...writes.updates, ...writes.restores].filter((write) => write.phones !== null);
  await phoneStatements(
    client,
    [...writes.adds.map((add) => ({ id: add.customerId, phones: add.phones })), ...changed.map((write) => ({ id: write.customerId, phones: write.phones ?? [] }))],
    changed.map((write) => write.customerId),
  );
}

/** Builds the import's statements over a Prisma client. A pool or statement timeout becomes `DatabaseBusyError`. */
export function createCustomerImportMethods(db: PrismaClient): CustomerImportMethods {
  return {
    readAllForImport: ({ tx, since } = {}) =>
      withDatabaseErrors(async () => {
        const client = clientFor(db, tx);
        const [{ readAt }] = NOW_ROW.parse(await client.$queryRaw`SELECT now() AS "readAt"`);
        const clock = since ?? null;
        const rows = await client.$queryRaw`
          SELECT c.id::text AS "id", c.short_name AS "shortName", c.name, c.customer_type AS "customerType", c.address, c.state, c.pincode, c.country, c.email, c.gstin,
                 (c.deleted_at IS NOT NULL) AS "deleted",
                 COALESCE((SELECT array_agg(p.number ORDER BY p.position) FROM customer_phones p WHERE p.customer_id = c.id), ARRAY[]::text[]) AS "phones",
                 (SELECT count(*) FROM customer_rates cr JOIN process_items pi ON pi.id = cr.process_item_id WHERE cr.customer_id = c.id AND cr.value <> pi.default_value)::int AS "differ",
                 COALESCE(c.updated_at > ${clock}::timestamptz, false) AS "changed",
                 COALESCE(c.created_at > ${clock}::timestamptz, false) AS "created"
          FROM customers c
          ORDER BY c.id`;
        const customers = FLAGGED_ROWS.parse(rows).map(({ differ, changed, created, ...rest }): StoredCustomer => ({
          ...rest,
          ratesDiffer: differ,
          ...(since === undefined ? {} : { changedSincePreview: changed, createdSincePreview: created }),
        }));
        return { readAt, customers };
      }),

    lockProcessMaster: (tx) =>
      withDatabaseErrors(async () => {
        await clientFor(db, tx).$executeRaw`LOCK TABLE process_items IN SHARE ROW EXCLUSIVE MODE`;
      }),

    defaultRates: (tx) =>
      withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`SELECT id::text AS "processItemId", name, unit, default_value::text AS "value" FROM process_items ORDER BY created_at, id`;
        return RATE_ROWS.parse(rows).map((row) => ({ ...row, value: trimDecimalText(row.value) }));
      }),

    lockCustomers: (tx, ids) =>
      withDatabaseErrors(async () => {
        if (ids.length === 0) return;
        await clientFor(db, tx).$queryRaw`SELECT id FROM customers WHERE id = ANY(${[...ids]}::uuid[]) ORDER BY id FOR UPDATE`;
      }),

    findImportSummary: (tx, { previewId, actorId, since }) =>
      withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT "before", "after" FROM audit_log
          WHERE event = 'customer.import.confirmed' AND object_id = ${previewId}::uuid AND actor_id = ${actorId}::uuid AND created_at >= ${since}::timestamptz
          ORDER BY created_at, id LIMIT 1`;
        return SUMMARY_ROWS.parse(rows)[0] ?? null;
      }),

    writeImport: (tx, writes) =>
      withDatabaseErrors(async () => {
        try {
          await writeStatements(clientFor(db, tx), writes);
        } catch (error) {
          // A unique violation is a race with a writer outside the lock order, or a Code that differs in capitals the database folds differently (sizing r7 1.1). The answer is fixed: PostgreSQL's `detail` quotes the
          // key, which is a customer's Name or Code, so neither it nor the error that held it is kept.
          if (uniqueViolationOf(error) !== null) throw conflict();
          throw error;
        }
      }),
  };
}
