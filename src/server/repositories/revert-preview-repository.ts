import { z } from 'zod';

import type { RevertChangedKeys } from '../../lib/config/revert-plan-types';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * The reads of the revert preview that only the preview makes (CR-03, AQP-672 C3-3b; ADR-022 Addendum 1 point 1; AC-C33b-1, AC-C33b-4; PRD AC-CR3-8 and AC-CR3-12): the read-only mark of its transaction and the two
 * estimate-count statements. Every method takes the preview's own transaction, which is `REPEATABLE READ`, so the counts and the base come from one moment. A new file, beside `master-revert-repository.ts`, so the
 * revert's repository (C3-3a) is not touched.
 *
 *   - `holdReadOnly` makes the transaction `READ ONLY`, as the first statement of the callback: from then on the database itself refuses an `INSERT`, `UPDATE`, `DELETE` and `SELECT ... FOR SHARE`, so a preview that
 *     wrote, took a row lock or was handed a writer by mistake would fail, not write.
 *   - `countOpenEstimates` counts the **open** estimates (Draft or Prepared, BR-053) whose **latest calculation** used a key the revert changes, in **one grouped statement**: the estimate's `current_calculation_id` is its
 *     latest calculation, and `calculations.master_snapshot` holds the customer's ID, the IDs of the rates and of the materials it used, and the two exchange rates. A key is matched by ID, and an exchange rate is
 *     "used" when the calculation recorded one for that currency (its value is tested for null in the database and never returned). An open estimate with no calculation has no figures to keep and is not counted.
 *   - `countEstimatesUsingMaterials` reads the parts of the estimates once, for the materials the revert removes, and gives two counts from that one pass: the **open** estimates (Draft or Prepared) that use each material,
 *     which is the revert's refusal (a) and what `countOpenEstimatesByMaterial` of the revert's repository gives for it; and the **Approved and Quoted** estimates (both carry a live approval and both can be unlocked,
 *     `state-machine.ts`) that use any of them, which is the preview's `lockedBlocked`. A part uses a material when its inputs hold the ID as a quoted lower-case JSON string, the text reading of Unlock's
 *     `MATERIAL_DELETED` check (`estimate-repository.ts`, `lockMaterialsInUse`) and of the revert's own scan, without a lock. One pass, because the scan of every part is the larger cost at the planning ceiling,
 *     and one that does not grow with the number of materials (AQP-689, PRF-01): each part's text is turned to lower case and cut at its quotation marks **once**, and the pieces are looked up in the set of IDs. A
 *     piece between two marks equals an ID exactly when the text holds that ID between quotation marks.
 *
 * **Counts only**: no estimate code, name, figure or snapshot value is selected, returned or logged (NFR-002, NFR-036). The ignored layer is not a status (ADR-019), so an ignored Draft is still open, as in the delete guards.
 * Class Restricted: the statements read calculations and the parts of estimates, so this file is on the Engineer import-rule block list. Every caller must check the role first.
 */

export interface OpenEstimateCounts {
  readonly draft: number;
  readonly prepared: number;
}

export interface MaterialUse {
  /** Material ID (lower case) to the number of Draft and Prepared estimates whose parts use it. */
  readonly openByMaterial: ReadonlyMap<string, number>;
  /** Approved and Quoted estimates whose parts use at least one of the materials. */
  readonly locked: number;
}

export interface RevertPreviewRepository {
  /** `SET TRANSACTION READ ONLY` on the preview's transaction. Call it first, before any other statement: from then on the database refuses every write and every row lock in it. */
  holdReadOnly(tx: Transaction): Promise<void>;
  /** Open estimates whose latest calculation used a key the revert changes, by status (see the header). Zero without a statement when no key changes. */
  countOpenEstimates(keys: RevertChangedKeys, tx: Transaction): Promise<OpenEstimateCounts>;
  /**
   * For the materials the revert removes (lower-case IDs): the open estimates that use each one (only the ones used appear), and how many Approved and Quoted estimates use any of them. Empty and zero without a
   * statement when there are none.
   */
  countEstimatesUsingMaterials(removedMaterialIds: ReadonlyArray<string>, tx: Transaction): Promise<MaterialUse>;
}

const OPEN_COUNT_ROWS = z.array(z.strictObject({ status: z.enum(['DRAFT', 'PREPARED']), count: z.number().int().nonnegative() }));
/** One row for each removed material an open estimate uses (`id`), and one with no `id` for the locked estimates that use any of them. */
const MATERIAL_USE_ROWS = z.array(z.strictObject({ id: z.string().nullable(), estimates: z.number().int().nonnegative() }));

/** The keys of the snapshot's `exchangeRates` object (`usd`, `eur`) for the currencies of the master snapshot (`USD`, `EUR`). Any other currency is none of a calculation's keys and matches nothing. */
function snapshotCurrencyKeys(currencies: ReadonlySet<string>): ReadonlyArray<string> {
  return [...currencies].map((currency) => currency.toLowerCase()).filter((key) => key === 'usd' || key === 'eur');
}

const CUSTOMER_ID_ROWS = z.array(z.strictObject({ id: z.string() }));

/** Every (customer, item) cell the revert changes, for the customers given, flat, so the whole set is one parameter. */
function changedCells(keys: RevertChangedKeys, customers: ReadonlySet<string>): string {
  const cells: Array<{ customerId: string; itemId: string }> = [];
  for (const [customerId, items] of keys.customerRates) {
    if (!customers.has(customerId)) continue;
    for (const itemId of items) cells.push({ customerId, itemId });
  }
  return JSON.stringify(cells);
}

export function createRevertPreviewRepository(db: PrismaClient): RevertPreviewRepository {
  return {
    holdReadOnly(tx) {
      // A fixed statement: no caller value reaches it.
      return withDatabaseErrors(async () => {
        await clientFor(db, tx).$executeRawUnsafe('SET TRANSACTION READ ONLY');
      });
    },

    countOpenEstimates(keys, tx) {
      const currencies = snapshotCurrencyKeys(keys.exchangeRates);
      if (keys.customerRates.size === 0 && keys.materials.size === 0 && currencies.length === 0) return Promise.resolve({ draft: 0, prepared: 0 });
      return withDatabaseErrors(async () => {
        // The cells are sent only for the customers the open estimates name: at the planning ceiling the revert changes 25,000 cells, and the parameter's parse was the largest cost of this statement. A cell of
        // any other customer matches no estimate, so the count is the same.
        const named = CUSTOMER_ID_ROWS.parse(
          await clientFor(db, tx).$queryRaw`
            SELECT DISTINCT c.master_snapshot -> 'customer' ->> 'id' AS "id"
            FROM estimates e JOIN calculations c ON c.id = e.current_calculation_id
            WHERE e.status IN ('DRAFT', 'PREPARED') AND c.master_snapshot -> 'customer' ->> 'id' IS NOT NULL`,
        );
        const customers = new Set(named.map((row) => row.id));
        // Three ways to be affected, one grouped statement. Each is a join of the open estimates' latest calculation against one parameter holding the changed keys; no snapshot value leaves the database.
        const rows = await clientFor(db, tx).$queryRaw`
          WITH open AS (
            SELECT e.id AS id, e.status::text AS status, c.master_snapshot AS snap
            FROM estimates e
            JOIN calculations c ON c.id = e.current_calculation_id
            WHERE e.status IN ('DRAFT', 'PREPARED')
          ), hit AS (
            SELECT o.id
            FROM open o
            CROSS JOIN LATERAL jsonb_array_elements(o.snap -> 'rates') AS r(item)
            JOIN jsonb_to_recordset(${changedCells(keys, customers)}::jsonb) AS k("customerId" text, "itemId" text)
              ON k."customerId" = o.snap -> 'customer' ->> 'id' AND k."itemId" = r.item ->> 'id'
            UNION
            SELECT o.id
            FROM open o
            CROSS JOIN LATERAL jsonb_array_elements(o.snap -> 'materials') AS m(item)
            WHERE m.item ->> 'id' IN (SELECT jsonb_array_elements_text(${JSON.stringify([...keys.materials])}::jsonb))
            UNION
            SELECT o.id
            FROM open o
            CROSS JOIN LATERAL jsonb_array_elements_text(${JSON.stringify(currencies)}::jsonb) AS currency(key)
            WHERE o.snap -> 'exchangeRates' ->> currency.key IS NOT NULL
          )
          SELECT o.status AS "status", count(*)::int AS "count"
          FROM open o
          WHERE o.id IN (SELECT id FROM hit)
          GROUP BY o.status`;
        const counts = new Map(OPEN_COUNT_ROWS.parse(rows).map((row) => [row.status, row.count]));
        return { draft: counts.get('DRAFT') ?? 0, prepared: counts.get('PREPARED') ?? 0 };
      });
    },

    countEstimatesUsingMaterials(removedMaterialIds, tx) {
      if (removedMaterialIds.length === 0) return Promise.resolve({ openByMaterial: new Map(), locked: 0 });
      return withDatabaseErrors(async () => {
        // Only the parts of the four statuses are read, and each once: `lower` and `string_to_table` are arguments of the lateral call, so they run once a part, and `= ANY` looks each piece up in a hash of the
        // IDs. Not one `position` for each (part, material) pair (20 s for 35 materials over 17,500 parts, past the 10 s statement limit), and not a regular expression over each part's UUIDs (5 ms a part).
        const rows = MATERIAL_USE_ROWS.parse(
          await clientFor(db, tx).$queryRaw`
            WITH used AS (
              SELECT piece.id AS id, e.id AS estimate_id, e.status IN ('DRAFT', 'PREPARED') AS open
              FROM estimates e
              JOIN estimate_nodes n ON n.estimate_id = e.id
              CROSS JOIN LATERAL string_to_table(lower(n.inputs::text), '"') AS piece(id)
              WHERE e.status IN ('DRAFT', 'PREPARED', 'APPROVED', 'QUOTED')
                AND piece.id = ANY(${removedMaterialIds.map((id) => id.toLowerCase())}::text[])
              GROUP BY piece.id, e.id
            )
            SELECT u.id AS "id", count(*)::int AS "estimates" FROM used u WHERE u.open GROUP BY u.id
            UNION ALL
            SELECT NULL AS "id", count(DISTINCT u.estimate_id)::int AS "estimates" FROM used u WHERE NOT u.open`,
        );
        const openByMaterial = new Map<string, number>();
        let locked = 0;
        for (const row of rows) {
          if (row.id === null) locked = row.estimates;
          else openByMaterial.set(row.id, row.estimates);
        }
        return { openByMaterial, locked };
      });
    },
  };
}
