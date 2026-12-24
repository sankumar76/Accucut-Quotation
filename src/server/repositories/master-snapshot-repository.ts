import { z } from 'zod';

import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot, type SnapshotCustomerRates } from '../../lib/config/master-snapshot';
import { digestMasterSnapshot } from '../../lib/config/master-snapshot-hash';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, createTransactionRunner, type Transaction } from './transaction';

/**
 * The builder of the master snapshot (CR-03, AQP-669 C3-1b; ADR-022 Decision 1 point 6 and Decision 3; sizing note section 2). It reads the five masters in **one `REPEATABLE READ` transaction**, so
 * what it returns is one consistent moment: a master write that commits while it reads is not half seen. The builder only reads; `upsertMasterSnapshot` below is the one function of the application that writes `master_snapshots` (a source scan fails CI on a second one).
 *
 * What the snapshot holds is the explicit column list of `lib/config/master-snapshot.ts`; this file names each column once, so a column added to a master later is not in a snapshot until someone adds it
 * here and to that shape. A row that comes back with a key the shape does not know is refused (strict schemas below), not passed on.
 *   - `process_items`: all rows. `customer_rates`: every row, grouped by customer ID: the customer's name and contact details are never read (the snapshot names a customer by its ID alone).
 *   - `materials`: live rows only (ADR-022 Addendum 4 point 1): not the system rows, not the hidden "Not applicable" row, and not the soft-deleted ones. A deleted material is not master data the Admin sees or can choose, and
 *     only a revert brings one back, from a checkpoint that holds its own values. With it left out, "save T, add a material, delete it" gives T's hash again, so T is Current. `deletedAt` stays in the shape and is always `null` here.
 *   - `treatments`: not the system rows ("Other", "Not applicable"). `exchange_rates`: the rows there are (none to two).
 *   - Every list is sorted by its ID (the currency for the exchange rates) in the database: the lower-case hexadecimal text of a UUID sorts the same as its bytes, so the order is the one the hash expects.
 *   - A decimal is read with `::text`, the form PostgreSQL stores for a `Decimal(18,4)` ("2.2500"), and never becomes a JavaScript number.
 *
 * Class Restricted (NFR-002): the result holds rates and prices. It is for the Admin's services only, so this file is on the Engineer import-rule block list, and it is never logged or put in an answer.
 * Every caller must check the role first (`assertMayEditConfiguration`); this layer does not know who is asking.
 */

export interface MasterSnapshotRepository {
  /**
   * The five masters as one `MasterSnapshot`. Without `tx` it opens its own `REPEATABLE READ` transaction, which is how a save reads (C3-2). With `tx` it reads on the caller's transaction and the caller owns the
   * consistency: the revert (C3-3) takes the master table locks first and reads under them, so no writer can commit between the five reads.
   */
  readMasterSnapshot(tx?: Transaction): Promise<MasterSnapshot>;
  /**
   * The ONLY way to a snapshot ID (ADR-022 Addendum 2 point 3; AQP-670). Stores the state under the SHA-256 of its canonical JSON, which this function computes itself (a caller cannot hand in a hash that does not
   * match), and returns the ID of the row: the new one, or the one a state with the same hash already has. `tx` is required: the row and the checkpoint that names it are one transaction, so a refused save leaves no
   * row, and the checkpoint insert that follows sees it. Two requests racing for a new state both get the one row (`ON CONFLICT DO NOTHING`, then a read of the winner). In a `REPEATABLE READ` transaction a winner that
   * committed after this one began cannot be read: PostgreSQL then raises `40001`, and the save retries the whole transaction once (`isRetryableSaveConflict`).
   */
  upsertMasterSnapshot(tx: Transaction, snapshot: MasterSnapshot, createdBy: string): Promise<{ readonly id: string }>;
}

const PROCESS_ITEM_ROW = z.strictObject({ id: z.uuid(), name: z.string(), unit: z.string(), defaultValue: z.string() });
const CUSTOMER_RATE_ROW = z.strictObject({ customerId: z.uuid(), processItemId: z.uuid(), value: z.string() });
const MATERIAL_ROW = z.strictObject({
  id: z.uuid(),
  materialInDrawing: z.string(),
  materialConsidered: z.string().nullable(),
  pricePerKg: z.string(),
  specificGravity: z.string(),
  scrapRate: z.string(),
  deletedAt: z.string().nullable(),
});
const TREATMENT_ROW = z.strictObject({ id: z.uuid(), name: z.string() });
const EXCHANGE_RATE_ROW = z.strictObject({ currency: z.string(), inrValue: z.string() });

/** Customer-rate rows come sorted by customer, then by item; one customer's rows are next to each other. */
function groupByCustomer(rows: ReadonlyArray<z.infer<typeof CUSTOMER_RATE_ROW>>): ReadonlyArray<SnapshotCustomerRates> {
  const grouped: Array<{ readonly customerId: string; readonly rates: Record<string, string> }> = [];
  for (const row of rows) {
    const last = grouped[grouped.length - 1];
    if (last !== undefined && last.customerId === row.customerId) {
      last.rates[row.processItemId] = row.value;
    } else {
      grouped.push({ customerId: row.customerId, rates: { [row.processItemId]: row.value } });
    }
  }
  return grouped;
}

const SNAPSHOT_ID_ROW = z.strictObject({ id: z.uuid() });

/** The one writer of `master_snapshots` in application code. */
async function upsertMasterSnapshot(db: PrismaClient, tx: Transaction, snapshot: MasterSnapshot, createdBy: string): Promise<{ readonly id: string }> {
  const client = clientFor(db, tx);
  // The text the hash was made from, once per snapshot object (A3): what is stored is what was hashed, and the text is not built a second time. `jsonb` normalises key order, so the stored value does not depend on it.
  const { hash: contentHash, canonical: content } = digestMasterSnapshot(snapshot);
  const inserted = z.array(SNAPSHOT_ID_ROW).parse(
    await client.$queryRaw`
      INSERT INTO master_snapshots (content_hash, snapshot, created_by)
      VALUES (${contentHash}::text, ${content}::jsonb, ${createdBy}::uuid)
      ON CONFLICT (content_hash) DO NOTHING
      RETURNING id::text AS "id"`,
  );
  const stored = inserted[0];
  if (stored !== undefined) return { id: stored.id };
  const existing = z.array(SNAPSHOT_ID_ROW).parse(await client.$queryRaw`SELECT id::text AS "id" FROM master_snapshots WHERE content_hash = ${contentHash}::text`)[0];
  // A row that was there when the insert met it cannot be gone a statement later (the rows are immutable and only an unreferenced one is purged, C6): if it is, the caller's retry starts again.
  if (existing === undefined) throw new Error('The master snapshot that holds this state could not be read after it was found.');
  return { id: existing.id };
}

export function createMasterSnapshotRepository(db: PrismaClient): MasterSnapshotRepository {
  async function read(tx: Transaction): Promise<MasterSnapshot> {
    const client = clientFor(db, tx);
    // Parameterless: no value reaches these statements. Run one after the other, not together: one transaction is one connection.
    const processItems = await client.$queryRaw`
      SELECT id::text AS "id", name AS "name", unit AS "unit", default_value::text AS "defaultValue"
      FROM process_items
      ORDER BY id`;
    const customerRates = await client.$queryRaw`
      SELECT customer_id::text AS "customerId", process_item_id::text AS "processItemId", value::text AS "value"
      FROM customer_rates
      ORDER BY customer_id, process_item_id`;
    const materials = await client.$queryRaw`
      SELECT id::text AS "id", material_in_drawing AS "materialInDrawing", material_considered AS "materialConsidered",
             price_per_kg::text AS "pricePerKg", specific_gravity::text AS "specificGravity", scrap_rate::text AS "scrapRate",
             to_char(deleted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "deletedAt"
      FROM materials
      WHERE NOT is_system AND NOT is_hidden AND deleted_at IS NULL
      ORDER BY id`;
    const treatments = await client.$queryRaw`
      SELECT id::text AS "id", name AS "name"
      FROM treatments
      WHERE NOT is_system
      ORDER BY id`;
    const exchangeRates = await client.$queryRaw`
      SELECT currency AS "currency", inr_value::text AS "inrValue"
      FROM exchange_rates
      ORDER BY currency`;
    return {
      formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION,
      processItems: z.array(PROCESS_ITEM_ROW).parse(processItems),
      customerRates: groupByCustomer(z.array(CUSTOMER_RATE_ROW).parse(customerRates)),
      materials: z.array(MATERIAL_ROW).parse(materials),
      treatments: z.array(TREATMENT_ROW).parse(treatments),
      exchangeRates: z.array(EXCHANGE_RATE_ROW).parse(exchangeRates),
    };
  }

  return {
    readMasterSnapshot(tx) {
      // A timeout of the database becomes `DatabaseBusyError` here, as in every repository (architecture ruling R4). The runner wraps its own transaction the same way.
      if (tx !== undefined) return withDatabaseErrors(() => read(tx));
      return createTransactionRunner(db).run(read, { isolation: 'repeatable-read' });
    },

    upsertMasterSnapshot(tx, snapshot, createdBy) {
      return withDatabaseErrors(() => upsertMasterSnapshot(db, tx, snapshot, createdBy));
    },
  };
}
