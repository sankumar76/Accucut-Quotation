import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import { customersToDefault } from '@/lib/config/revert-plan';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';

import { type AuditDatabase, insertPersonAsOwner, openAuditDatabase } from '../../support/audit-database';
import { defined } from '../../support/defined';

/**
 * AQP-671, #1203 review QLT-04, against real PostgreSQL in a throwaway database, as the runtime role: the defaults step of the apply gives a customer added after the checkpoint the restored default for an item that
 * came back, **also when every cell the customer held belonged to an item the target lacks**. The customer then has no row left once step 1 has removed those cells, so a list of "customers that still hold a cell"
 * read from the table would miss it, and the plan (which counts the cell as added) would disagree with the writes; the list comes from the plan's own input instead (`customersToDefault`). In its own file because the
 * test empties the Process Master of everything but its own two items, which the other files' worlds must not meet. Every name is invented, and every figure is a placeholder (ADR-014).
 */

let db: AuditDatabase;
let admin: string;

const read = (): Promise<MasterSnapshot> => createMasterSnapshotRepository(db.prisma).readMasterSnapshot();

beforeAll(async () => {
  db = await openAuditDatabase();
  admin = await insertPersonAsOwner(db, 'Defaults Admin', 'ADMIN');
}, 120_000);

afterAll(() => db.close());

describe('QLT-04: a customer whose every cell belongs to a removed item still gets the restored default', () => {
  it('the target holds item A only, today holds item B only and a customer created after the checkpoint with a cell for B: after the apply the customer has A at its default, and exactly that row', async () => {
    // Today: the Process Master holds item B alone, and customer C holds one cell, for B.
    await db.owner.query('DELETE FROM customer_rates');
    await db.owner.query('DELETE FROM process_items');
    const itemB = defined((await db.owner.query<{ id: string }>("INSERT INTO process_items (name, unit, default_value) VALUES ('Invented defaults item B', 'unit', '2.0000') RETURNING id::text AS id")).rows[0]).id;
    const customer = defined((await db.owner.query<{ id: string }>("INSERT INTO customers (name, short_name) VALUES ('Invented defaults customer', 'DEFC') RETURNING id::text AS id")).rows[0]).id;
    await db.owner.query("INSERT INTO customer_rates (customer_id, process_item_id, value) VALUES ($1::uuid, $2::uuid, '2.5000')", [customer, itemB]);
    const today = await read();

    // The target: item A (a different ID) and no customer rates at all (the customer was created after).
    const itemA = randomUUID();
    const target: MasterSnapshot = { ...today, processItems: [{ id: itemA, name: 'Invented defaults item A', unit: 'unit', defaultValue: '4.0000' }], customerRates: [] };
    expect(customersToDefault(today, target)).toEqual([customer]);

    await db.transactions.run(async (tx) => {
      const repository = createMasterRevertRepository(db.prisma);
      await repository.lockMasters(tx);
      const { id: snapshotId } = await createMasterSnapshotRepository(db.prisma).upsertMasterSnapshot(tx, target, admin);
      await repository.applyMasterSnapshot(target, admin, tx, { snapshotId, customersToDefault: customersToDefault(today, target) });
    });

    const { rows } = await db.owner.query<{ item: string; value: string }>('SELECT process_item_id::text AS item, value::text AS value FROM customer_rates WHERE customer_id = $1::uuid ORDER BY process_item_id', [customer]);
    expect(rows).toEqual([{ item: itemA, value: '4.0000' }]);
  });
});
