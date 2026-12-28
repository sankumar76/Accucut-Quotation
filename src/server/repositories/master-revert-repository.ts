import { z } from 'zod';

import type { MasterSnapshot } from '../../lib/config/master-snapshot';
import type { HeldNames } from '../../lib/config/revert-plan';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * The master-data writes of a revert to a checkpoint (CR-03, AQP-671 tasks T3 and T4; ADR-022 Decision 3 and Addendum 1 point 1; sizing note section 2 "The revert is one transaction"). Two methods, both for the
 * Admin's revert service only, both on the caller's transaction (a revert is one transaction: the locks, the re-read, the apply and the audit entry commit together or not at all):
 *
 *   - `lockMasters` takes `LOCK TABLE ... IN SHARE ROW EXCLUSIVE MODE` on the six tables the revert writes, **in one fixed order** (the same mode every master writer already uses, so a master save and a revert queue behind
 *     each other and never deadlock on the order; two reverts serialise on the first table). Plain reads are not held up. A caller reads the masters and their hash **after** this, under the locks.
 *   - `applyMasterSnapshot` makes the five masters equal the target, **set-based**: every statement carries the whole list as one `jsonb_to_recordset` parameter (the customer-rate cells are read from the stored snapshot row by
 *     its ID instead, `ApplyMasterSnapshotOptions.snapshotId`), so the work is a fixed number of statements however many rows there are (NFR-033, R-C3-1: 500 customers x 50 items is 25,000 rate cells), and a name is never
 *     built into SQL (every value is a parameter).
 *
 * **What it writes** (the counts of `lib/config/revert-plan.ts` follow from the same rules): process items come back with their original IDs, and the ones the target lacks go with their customer rates (the runtime role
 * may delete them); a customer in the target gets exactly the target's cells, and a customer the target lacks keeps its values and gets the item's restored default for an item that came back; a material is restored or
 * undeleted, and one the target does not hold live is **soft-deleted** (the runtime role has no DELETE on `materials`, and its name stays held); treatments the target lacks are deleted (system rows are never in a snapshot and
 * never touched: the database's own trigger refuses them); an exchange rate is upserted and **a currency the target lacks is kept** (a rate is never unset).
 *
 * **Names are renamed in two phases** (a swap of two names must not trip the unique index half way): every row of the target whose name differs first takes a placeholder no real name can equal (a `~` and its own ID),
 * and the write that follows sets the final name. A write changes a row only where a value differs, so an unchanged row keeps its `updated_at`.
 *
 * Each statement is one **step** with a name. `afterStep` is the seam of the fault-injection tests (AC-C33a-3): it runs after each step, inside the transaction, and a test makes it throw to prove that nothing of the
 * steps before it is left behind.
 *
 * Class Restricted (NFR-002): the target holds rates and prices. It is never logged, and an error that leaves this file carries no value (`withDatabaseErrors` keeps the driver's own error, which names a constraint and
 * a row ID but not a value). This file is on the Engineer import-rule block list.
 */

/** The steps of an apply, in the order they run. */
export const MASTER_APPLY_STEPS = [
  'process-items-remove',
  'process-items-rename',
  'process-items-write',
  'customer-rates-trim',
  'customer-rates-write',
  'customer-rates-defaults',
  'materials-rename',
  'materials-write',
  'materials-soft-delete',
  'treatments-remove',
  'treatments-rename',
  'treatments-write',
  'exchange-rates-write',
] as const;

export type MasterApplyStep = (typeof MASTER_APPLY_STEPS)[number];

export interface ApplyMasterSnapshotOptions {
  /**
   * The stored snapshot row (`master_snapshots.id`) the target was read from, which is the row of the checkpoint the revert goes to. The customer-rate cells are the bulk of a snapshot (25,000 at the planning volume), and the
   * three statements that write them read them from that row by this ID, so they are not sent to the database again for each statement (AQP-671 A4, architect analysis). The caller owns that `target` and the row are the same state;
   * a row that does not exist is refused before anything is written.
   */
  readonly snapshotId: string;
  /** The customers the target does not hold, **every customer row** the revert read under its locks that no snapshot cell of the target names (`customersToDefault` in `revert-plan.ts`, from `listCustomerIds`): each gets the restored default for a cell it lacks, one with no rate row at all included (QLT-04 of the review of PR 1203; QLT-03 of the review of PR 1216, AQP-685). */
  readonly customersToDefault: ReadonlyArray<string>;
  /** Runs after each step, inside the transaction. For the fault-injection tests only; production passes nothing. */
  readonly afterStep?: (step: MasterApplyStep) => void | Promise<void>;
}

export interface MasterRevertRepository {
  /** Takes the six master table locks (`SHARE ROW EXCLUSIVE`), in the fixed order below, until the transaction ends. */
  lockMasters(tx: Transaction): Promise<void>;
  /** Makes the five masters equal `target`, in the steps above, on the caller's transaction. `actorId` is the person recorded on an exchange rate. */
  applyMasterSnapshot(target: MasterSnapshot, actorId: string, tx: Transaction, options: ApplyMasterSnapshotOptions): Promise<void>;
  /**
   * Step 4 of the revert's statement order (ADR-022 Addendum 3 point 7f, QLT-01 of the review of PR 1203): takes a row lock (`FOR UPDATE`, in ascending ID order, the order of every multi-material lock in the product) on every
   * material the apply will remove, **after** the six table locks and **before** the open estimates that use them are counted. A part writer holds its material `FOR SHARE`, which the table locks do not conflict with, so
   * this is what makes the revert wait for a part save in flight and count what it saved; one that starts later waits for the revert and then finds the material deleted. Does nothing for an empty list.
   */
  lockMaterialsForRemoval(materialIds: ReadonlyArray<string>, tx: Transaction): Promise<void>;
  /**
   * For each of these materials, how many **open** estimates (Draft or Prepared, BR-053) use it, in one statement; a material nobody uses is not in the map. The reading is the delete guard's (`material-repository.ts`:
   * the material's ID as JSON text in a part's inputs), for the refusal "a material the revert removes is used by an open estimate". Counts only: no estimate code, no figure.
   */
  countOpenEstimatesByMaterial(materialIds: ReadonlyArray<string>, tx?: Transaction): Promise<ReadonlyMap<string, number>>;
  /**
   * The names rows outside the snapshot hold: the system and hidden materials, the system treatments, **and the soft-deleted materials the target does not hold** (ADR-022 Addendum 4 point 5, DL-961 C22). They are taken
   * in the unique index though never restored, so a name that comes back cannot be the same, and a clash with one must be refusal (b), not a `23505` (a 500) at the apply. A deleted material whose ID the target holds is
   * left out: it comes back as itself. Today's snapshot lists live materials only, so these names are not in it. Names only.
   */
  listHeldNames(targetMaterialIds: ReadonlyArray<string>, tx?: Transaction): Promise<HeldNames>;
  /**
   * The name and Code of each of these customers that exists (a customer deleted since is still a row), in one statement, for the label of the `master.*` entry the revert writes for it (AQP-682, CLS-01): a snapshot names a
   * customer by ID only. A customer that is no row is not in the map. Names only: no contact detail, no rate.
   */
  listCustomerLabels(customerIds: ReadonlyArray<string>, tx: Transaction): Promise<ReadonlyMap<string, { readonly name: string; readonly shortName: string }>>;
  /**
   * The ID of every customer row, deleted ones included (a customer is never erased), in ID order, in one statement (AQP-685, QLT-03): the revert reads it **inside its transaction, under the table locks**, so a customer created while the
   * Process Master was empty, which has no `customer_rates` row and so is in no snapshot, still gets the restored default for each item that comes back. IDs only: no name, no contact detail.
   */
  listCustomerIds(tx?: Transaction): Promise<ReadonlyArray<string>>;
}

/** The order the six tables are locked in. Every other writer locks one of them, so any order is safe against them; two reverts need the same order, which this is. */
export const MASTER_LOCK_ORDER = ['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates'] as const;

type ApplyClient = ReturnType<typeof clientFor>;
type StepDone = (step: MasterApplyStep) => Promise<void>;

/** 1. Process items the target lacks go, with their customer rates; the rest are renamed out of the way of a swap, then written. */
async function applyProcessItems(client: ApplyClient, target: MasterSnapshot, done: StepDone): Promise<void> {
  const items = JSON.stringify(target.processItems);
  await client.$executeRaw`
    DELETE FROM customer_rates WHERE process_item_id NOT IN (SELECT t.id FROM jsonb_to_recordset(${items}::jsonb) AS t(id uuid))`;
  await client.$executeRaw`
    DELETE FROM process_items WHERE id NOT IN (SELECT t.id FROM jsonb_to_recordset(${items}::jsonb) AS t(id uuid))`;
  await done('process-items-remove');

  await client.$executeRaw`
    UPDATE process_items p SET name = '~' || p.id::text, updated_at = now()
    FROM jsonb_to_recordset(${items}::jsonb) AS t(id uuid, name text)
    WHERE p.id = t.id AND p.name <> t.name`;
  await done('process-items-rename');

  await client.$executeRaw`
    INSERT INTO process_items (id, name, unit, default_value)
    SELECT t.id, t.name, t.unit, t."defaultValue"::numeric
    FROM jsonb_to_recordset(${items}::jsonb) AS t(id uuid, name text, unit text, "defaultValue" text)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, unit = EXCLUDED.unit, default_value = EXCLUDED.default_value, updated_at = now()
    WHERE (process_items.name, process_items.unit, process_items.default_value) IS DISTINCT FROM (EXCLUDED.name, EXCLUDED.unit, EXCLUDED.default_value)`;
  await done('process-items-write');
}

/**
 * 2. Customer rates. A customer the target holds gets exactly the target's cells: a cell it lists is written, one it does not list goes. `customersToDefault` are the customers the target does not hold (the plan's own
 * list, taken from today's state before any step ran, because step 1 has already removed the cells of a removed item and a customer whose every cell was one of those has no row left to find them by).
 */
async function applyCustomerRates(client: ApplyClient, snapshotId: string, customersToDefault: ReadonlyArray<string>, done: StepDone): Promise<void> {
  // The cells of the stored snapshot (`customerRates` is a list of `{ customerId, rates: { itemId: value } }`), one row each. The same expansion opens each of the three statements below: it is read by the database, never sent.
  await client.$executeRaw`
    WITH t AS (
      SELECT (c.entry ->> 'customerId')::uuid AS customer_id, r.item_id::uuid AS item_id
      FROM master_snapshots s
      CROSS JOIN LATERAL jsonb_array_elements(s.snapshot -> 'customerRates') AS c(entry)
      CROSS JOIN LATERAL jsonb_each_text(c.entry -> 'rates') AS r(item_id, value)
      WHERE s.id = ${snapshotId}::uuid)
    DELETE FROM customer_rates cr
    WHERE cr.customer_id IN (SELECT customer_id FROM t)
      AND NOT EXISTS (SELECT 1 FROM t WHERE t.customer_id = cr.customer_id AND t.item_id = cr.process_item_id)`;
  await done('customer-rates-trim');

  // Only the cells that differ are written, as one join (not one index probe per cell): an UPDATE of the rows whose value changes, then an INSERT of the cells the customer lacks. A customer that no longer exists has no
  // rows to restore: the join to `customers` leaves its cells out.
  await client.$executeRaw`
    WITH t AS (
      SELECT (c.entry ->> 'customerId')::uuid AS customer_id, r.item_id::uuid AS item_id, r.value AS value
      FROM master_snapshots s
      CROSS JOIN LATERAL jsonb_array_elements(s.snapshot -> 'customerRates') AS c(entry)
      CROSS JOIN LATERAL jsonb_each_text(c.entry -> 'rates') AS r(item_id, value)
      WHERE s.id = ${snapshotId}::uuid)
    UPDATE customer_rates cr SET value = t.value::numeric, updated_at = now()
    FROM t
    WHERE cr.customer_id = t.customer_id AND cr.process_item_id = t.item_id AND cr.value IS DISTINCT FROM t.value::numeric`;
  await client.$executeRaw`
    WITH t AS (
      SELECT (c.entry ->> 'customerId')::uuid AS customer_id, r.item_id::uuid AS item_id, r.value AS value
      FROM master_snapshots s
      CROSS JOIN LATERAL jsonb_array_elements(s.snapshot -> 'customerRates') AS c(entry)
      CROSS JOIN LATERAL jsonb_each_text(c.entry -> 'rates') AS r(item_id, value)
      WHERE s.id = ${snapshotId}::uuid)
    INSERT INTO customer_rates (customer_id, process_item_id, value)
    SELECT t.customer_id, t.item_id, t.value::numeric
    FROM t
    JOIN customers c ON c.id = t.customer_id
    WHERE NOT EXISTS (SELECT 1 FROM customer_rates cr WHERE cr.customer_id = t.customer_id AND cr.process_item_id = t.item_id)
    ON CONFLICT (customer_id, process_item_id) DO NOTHING`;
  await done('customer-rates-write');

  // A customer the target does not hold keeps its values and gets the item's (restored) default for a cell it lacks, which is an item that came back.
  const defaulted = JSON.stringify(customersToDefault);
  await client.$executeRaw`
    INSERT INTO customer_rates (customer_id, process_item_id, value)
    SELECT c.id, p.id, p.default_value
    FROM jsonb_array_elements_text(${defaulted}::jsonb) AS h(id)
    JOIN customers c ON c.id = h.id::uuid
    CROSS JOIN process_items p
    WHERE NOT EXISTS (SELECT 1 FROM customer_rates cr WHERE cr.customer_id = c.id AND cr.process_item_id = p.id)
    ON CONFLICT (customer_id, process_item_id) DO NOTHING`;
  await done('customer-rates-defaults');
}

/** 3. Materials. System and hidden rows are never in a snapshot and never touched. */
async function applyMaterials(client: ApplyClient, target: MasterSnapshot, done: StepDone): Promise<void> {
  const materials = JSON.stringify(target.materials);
  await client.$executeRaw`
    UPDATE materials m SET material_in_drawing = '~' || m.id::text, updated_at = now()
    FROM jsonb_to_recordset(${materials}::jsonb) AS t(id uuid, "materialInDrawing" text)
    WHERE m.id = t.id AND NOT m.is_system AND NOT m.is_hidden AND m.material_in_drawing <> t."materialInDrawing"`;
  await done('materials-rename');

  await client.$executeRaw`
    INSERT INTO materials (id, material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate, deleted_at)
    SELECT t.id, t."materialInDrawing", t."materialConsidered", t."pricePerKg"::numeric, t."specificGravity"::numeric, t."scrapRate"::numeric, t."deletedAt"::timestamptz
    FROM jsonb_to_recordset(${materials}::jsonb)
      AS t(id uuid, "materialInDrawing" text, "materialConsidered" text, "pricePerKg" text, "specificGravity" text, "scrapRate" text, "deletedAt" text)
    ON CONFLICT (id) DO UPDATE SET material_in_drawing = EXCLUDED.material_in_drawing, material_considered = EXCLUDED.material_considered, price_per_kg = EXCLUDED.price_per_kg,
      specific_gravity = EXCLUDED.specific_gravity, scrap_rate = EXCLUDED.scrap_rate, deleted_at = EXCLUDED.deleted_at, updated_at = now()
    WHERE NOT materials.is_system AND NOT materials.is_hidden
      AND (materials.material_in_drawing, materials.material_considered, materials.price_per_kg, materials.specific_gravity, materials.scrap_rate, materials.deleted_at)
        IS DISTINCT FROM (EXCLUDED.material_in_drawing, EXCLUDED.material_considered, EXCLUDED.price_per_kg, EXCLUDED.specific_gravity, EXCLUDED.scrap_rate, EXCLUDED.deleted_at)`;
  await done('materials-write');

  await client.$executeRaw`
    UPDATE materials SET deleted_at = now(), updated_at = now()
    WHERE NOT is_system AND NOT is_hidden AND deleted_at IS NULL
      AND id NOT IN (SELECT t.id FROM jsonb_to_recordset(${materials}::jsonb) AS t(id uuid))`;
  await done('materials-soft-delete');
}

/** 4. Treatments. */
async function applyTreatments(client: ApplyClient, target: MasterSnapshot, done: StepDone): Promise<void> {
  const treatments = JSON.stringify(target.treatments);
  await client.$executeRaw`
    DELETE FROM treatments WHERE NOT is_system AND id NOT IN (SELECT t.id FROM jsonb_to_recordset(${treatments}::jsonb) AS t(id uuid))`;
  await done('treatments-remove');

  await client.$executeRaw`
    UPDATE treatments r SET name = '~' || r.id::text, updated_at = now()
    FROM jsonb_to_recordset(${treatments}::jsonb) AS t(id uuid, name text)
    WHERE r.id = t.id AND NOT r.is_system AND r.name <> t.name`;
  await done('treatments-rename');

  await client.$executeRaw`
    INSERT INTO treatments (id, name)
    SELECT t.id, t.name FROM jsonb_to_recordset(${treatments}::jsonb) AS t(id uuid, name text)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, updated_at = now()
    WHERE NOT treatments.is_system AND treatments.name IS DISTINCT FROM EXCLUDED.name`;
  await done('treatments-write');
}

/** 5. Exchange rates: a rate the target holds is written; one it does not hold ("not set" then) is kept. */
async function applyExchangeRates(client: ApplyClient, target: MasterSnapshot, actorId: string, done: StepDone): Promise<void> {
  const exchangeRates = JSON.stringify(target.exchangeRates);
  await client.$executeRaw`
    INSERT INTO exchange_rates (currency, inr_value, updated_by)
    SELECT t.currency, t."inrValue"::numeric, ${actorId}::uuid
    FROM jsonb_to_recordset(${exchangeRates}::jsonb) AS t(currency text, "inrValue" text)
    ON CONFLICT (currency) DO UPDATE SET inr_value = EXCLUDED.inr_value, updated_by = EXCLUDED.updated_by, updated_at = now()
    WHERE exchange_rates.inr_value IS DISTINCT FROM EXCLUDED.inr_value`;
  await done('exchange-rates-write');
}

const CUSTOMER_ID_ROWS = z.array(z.strictObject({ id: z.uuid() }));
const CUSTOMER_LABEL_ROWS = z.array(z.strictObject({ id: z.uuid(), name: z.string(), shortName: z.string() }));

const OPEN_ESTIMATE_COUNT_ROWS = z.array(z.strictObject({ id: z.uuid(), openEstimates: z.number().int().positive() }));

export function createMasterRevertRepository(db: PrismaClient): MasterRevertRepository {
  return {
    listHeldNames(targetMaterialIds, tx) {
      return withDatabaseErrors(async () => {
        const client = clientFor(db, tx);
        const materials = await client.$queryRaw`
          SELECT material_in_drawing AS "name" FROM materials
          WHERE is_system OR is_hidden OR (deleted_at IS NOT NULL AND NOT (id = ANY(${[...targetMaterialIds]}::uuid[])))`;
        const treatments = await client.$queryRaw`SELECT name AS "name" FROM treatments WHERE is_system`;
        const names = z.array(z.strictObject({ name: z.string() }));
        return { materials: names.parse(materials).map((row) => row.name), treatments: names.parse(treatments).map((row) => row.name) };
      });
    },

    listCustomerIds(tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`SELECT id::text AS "id" FROM customers ORDER BY id`;
        return CUSTOMER_ID_ROWS.parse(rows).map((row) => row.id);
      });
    },

    listCustomerLabels(customerIds, tx) {
      if (customerIds.length === 0) return Promise.resolve(new Map());
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT id::text AS "id", name AS "name", short_name AS "shortName" FROM customers WHERE id = ANY(${[...customerIds]}::uuid[])`;
        return new Map(CUSTOMER_LABEL_ROWS.parse(rows).map((row) => [row.id, { name: row.name, shortName: row.shortName }]));
      });
    },

    countOpenEstimatesByMaterial(materialIds, tx) {
      if (materialIds.length === 0) return Promise.resolve(new Map());
      return withDatabaseErrors(async () => {
        // A part uses a material when its inputs hold the ID as a quoted, lower-case JSON string, the form PostgreSQL prints one in. Each part of the open estimates is turned to lower case and cut at its quotation
        // marks **once**, and `= ANY` looks each piece up in a hash of the IDs: a piece between two marks equals an ID exactly when the text holds that ID between quotation marks. Not one search for each
        // (part, material) pair, which grows with the materials removed (AQP-689). The preview's count (`revert-preview-repository.ts`) reads the parts the same way.
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT piece.id AS "id", count(DISTINCT e.id)::int AS "openEstimates"
          FROM estimates e
          JOIN estimate_nodes n ON n.estimate_id = e.id
          CROSS JOIN LATERAL string_to_table(lower(n.inputs::text), '"') AS piece(id)
          WHERE e.status IN ('DRAFT', 'PREPARED')
            AND piece.id = ANY(${materialIds.map((id) => id.toLowerCase())}::text[])
          GROUP BY piece.id`;
        return new Map(OPEN_ESTIMATE_COUNT_ROWS.parse(rows).map((row) => [row.id, row.openEstimates]));
      });
    },

    lockMaterialsForRemoval(materialIds, tx) {
      if (materialIds.length === 0) return Promise.resolve();
      return withDatabaseErrors(async () => {
        // Parameterised: the IDs are one array. `ORDER BY id` makes the lock order the same for every transaction that locks several materials, so none can hold a higher ID while it waits for a lower one.
        await clientFor(db, tx).$queryRaw`SELECT id FROM materials WHERE id = ANY(${[...materialIds]}::uuid[]) ORDER BY id FOR UPDATE`;
      });
    },

    lockMasters(tx) {
      // A fixed list of identifiers: no caller value reaches the statement, so the unsafe form is safe here (a table name cannot be a parameter).
      return withDatabaseErrors(async () => {
        await clientFor(db, tx).$executeRawUnsafe(`LOCK TABLE ${MASTER_LOCK_ORDER.join(', ')} IN SHARE ROW EXCLUSIVE MODE`);
      });
    },

    applyMasterSnapshot(target, actorId, tx, options) {
      return withDatabaseErrors(async () => {
        const client = clientFor(db, tx);
        const done = async (step: MasterApplyStep): Promise<void> => {
          await options.afterStep?.(step);
        };
        // The row the customer cells are read from must exist: without it the three statements would find no cell, change nothing and look like a revert that worked. Nothing is written before this.
        const stored = z.array(z.strictObject({ found: z.number().int() })).parse(await client.$queryRaw`SELECT 1::int AS "found" FROM master_snapshots WHERE id = ${options.snapshotId}::uuid`);
        if (stored.length === 0) throw new Error('The master snapshot to apply is not stored.');
        // Five lists, one function each, in the order the steps are named (MASTER_APPLY_STEPS).
        await applyProcessItems(client, target, done);
        await applyCustomerRates(client, options.snapshotId, options.customersToDefault, done);
        await applyMaterials(client, target, done);
        await applyTreatments(client, target, done);
        await applyExchangeRates(client, target, actorId, done);
      });
    },
  };
}
