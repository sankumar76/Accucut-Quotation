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
 *   - `countLockedEstimates` counts the **Approved and Quoted** estimates (both carry a live approval and both can be unlocked, `state-machine.ts`) whose parts name a material the revert removes. It reads the parts' materials
 *     as Unlock's `MATERIAL_DELETED` check does (`estimate-repository.ts`, `lockMaterialsInUse`: a UUID in a part's inputs as a JSON string, in lower case), without the lock, so the count and that refusal agree.
 *
 * **Counts only**: no estimate code, name, figure or snapshot value is selected, returned or logged (NFR-002, NFR-036). The ignored layer is not a status (ADR-019), so an ignored Draft is still open, as in the delete guards.
 * Class Restricted: the statements read calculations and the parts of estimates, so this file is on the Engineer import-rule block list. Every caller must check the role first.
 */

export interface OpenEstimateCounts {
  readonly draft: number;
  readonly prepared: number;
}

export interface RevertPreviewRepository {
  /** `SET TRANSACTION READ ONLY` on the preview's transaction. Call it first, before any other statement: from then on the database refuses every write and every row lock in it. */
  holdReadOnly(tx: Transaction): Promise<void>;
  /** Open estimates whose latest calculation used a key the revert changes, by status (see the header). Zero without a statement when no key changes. */
  countOpenEstimates(keys: RevertChangedKeys, tx: Transaction): Promise<OpenEstimateCounts>;
  /** Approved and Quoted estimates whose parts use one of these materials (the ones the revert removes). Zero without a statement when there are none. */
  countLockedEstimates(removedMaterialIds: ReadonlySet<string>, tx: Transaction): Promise<number>;
}

const OPEN_COUNT_ROWS = z.array(z.strictObject({ status: z.enum(['DRAFT', 'PREPARED']), count: z.number().int().nonnegative() }));
const LOCKED_COUNT_ROWS = z.array(z.strictObject({ count: z.number().int().nonnegative() }));

/** The keys of the snapshot's `exchangeRates` object (`usd`, `eur`) for the currencies of the master snapshot (`USD`, `EUR`). Any other currency is none of a calculation's keys and matches nothing. */
function snapshotCurrencyKeys(currencies: ReadonlySet<string>): ReadonlyArray<string> {
  return [...currencies].map((currency) => currency.toLowerCase()).filter((key) => key === 'usd' || key === 'eur');
}

/** Every (customer, item) cell the revert changes, flat, so the whole set is one parameter. */
function changedCells(keys: RevertChangedKeys): string {
  const cells: Array<{ customerId: string; itemId: string }> = [];
  for (const [customerId, items] of keys.customerRates) for (const itemId of items) cells.push({ customerId, itemId });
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
            JOIN jsonb_to_recordset(${changedCells(keys)}::jsonb) AS k("customerId" text, "itemId" text)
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

    countLockedEstimates(removedMaterialIds, tx) {
      if (removedMaterialIds.size === 0) return Promise.resolve(0);
      return withDatabaseErrors(async () => {
        // The reading of `lockMaterialsInUse`: every UUID in a part's inputs, as a JSON string, in lower case; here matched against the removed materials' IDs instead of read from `materials`.
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT count(DISTINCT e.id)::int AS "count"
          FROM estimates e
          JOIN estimate_nodes n ON n.estimate_id = e.id
          CROSS JOIN LATERAL regexp_matches(lower(n.inputs::text), '"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"', 'g') AS found
          WHERE e.status IN ('APPROVED', 'QUOTED')
            AND found[1] IN (SELECT lower(removed.id) FROM jsonb_array_elements_text(${JSON.stringify([...removedMaterialIds])}::jsonb) AS removed(id))`;
        return LOCKED_COUNT_ROWS.parse(rows)[0]?.count ?? 0;
      });
    },
  };
}
