import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import { createMasterSnapshotRepository, type MasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createTransactionRunner, type TransactionRunner } from '@/server/repositories/transaction';

import { insertPersonAsOwner } from '../../support/audit-database';
import { openAuthDatabase, type AuthDatabase } from '../../support/auth-database';

/**
 * CR-03 C3-1b (AQP-669): "the snapshot equals the tables", on real PostgreSQL in a throwaway database. The builder reads the five masters in one REPEATABLE READ transaction. Here the expected snapshot is
 * built a second way (plain `SELECT *` over the owner's connection, filtered and sorted in this file) and compared whole, so a wrong filter, a wrong column or a wrong order fails. All names and numbers are
 * invented (ADR-014); the rates are placeholders. No assertion message or test name carries a rate value (NFR-002).
 *
 * It needs no migration of CR-03: it reads tables that exist today.
 */

let db: AuthDatabase;
let snapshots: MasterSnapshotRepository;
let transactions: TransactionRunner;
let adminId: string;

const DELETED_AT_INPUT = '2026-12-01 10:00:00.123456+00';

const compareCodeUnits = (left: string, right: string): number => (left === right ? 0 : left < right ? -1 : 1);

async function insertOne(sql: string, values: ReadonlyArray<unknown>): Promise<string> {
  const { rows } = await db.owner.query<{ id: string }>(`${sql} RETURNING id::text AS id`, [...values]);
  const row = rows[0];
  if (row === undefined) throw new Error('The insert returned no row.');
  return row.id;
}

/** The snapshot the tables describe, built without the repository: `SELECT *`, the filters of the shape, the sorts in code. */
async function expectedFromTables(): Promise<MasterSnapshot> {
  const items = await db.owner.query<{ id: string; name: string; unit: string; default_value: string }>('SELECT id::text AS id, name, unit, default_value::text AS default_value FROM process_items');
  const rates = await db.owner.query<{ customer_id: string; process_item_id: string; value: string }>('SELECT customer_id::text AS customer_id, process_item_id::text AS process_item_id, value::text AS value FROM customer_rates');
  const materials = await db.owner.query<{
    id: string;
    material_in_drawing: string;
    material_considered: string | null;
    price_per_kg: string;
    specific_gravity: string;
    scrap_rate: string;
    is_system: boolean;
    is_hidden: boolean;
    deleted_at: Date | null;
  }>('SELECT id::text AS id, material_in_drawing, material_considered, price_per_kg::text AS price_per_kg, specific_gravity::text AS specific_gravity, scrap_rate::text AS scrap_rate, is_system, is_hidden, deleted_at FROM materials');
  const treatments = await db.owner.query<{ id: string; name: string; is_system: boolean }>('SELECT id::text AS id, name, is_system FROM treatments');
  const exchange = await db.owner.query<{ currency: string; inr_value: string }>('SELECT currency, inr_value::text AS inr_value FROM exchange_rates');

  const byId = <T extends { id: string }>(list: T[]): T[] => [...list].sort((left, right) => compareCodeUnits(left.id, right.id));
  const customerIds = [...new Set(rates.rows.map((row) => row.customer_id))].sort(compareCodeUnits);
  return {
    formatVersion: 1,
    processItems: byId(items.rows).map((row) => ({ id: row.id, name: row.name, unit: row.unit, defaultValue: row.default_value })),
    customerRates: customerIds.map((customerId) => ({
      customerId,
      rates: Object.fromEntries(rates.rows.filter((row) => row.customer_id === customerId).map((row) => [row.process_item_id, row.value])),
    })),
    materials: byId(materials.rows.filter((row) => !row.is_system && !row.is_hidden && row.deleted_at === null)).map((row) => ({
      id: row.id,
      materialInDrawing: row.material_in_drawing,
      materialConsidered: row.material_considered,
      pricePerKg: row.price_per_kg,
      specificGravity: row.specific_gravity,
      scrapRate: row.scrap_rate,
      // Live rows only (ADR-022 Addendum 4 point 1), so the member is always null.
      deletedAt: null,
    })),
    treatments: byId(treatments.rows.filter((row) => !row.is_system)).map((row) => ({ id: row.id, name: row.name })),
    exchangeRates: [...exchange.rows].sort((left, right) => compareCodeUnits(left.currency, right.currency)).map((row) => ({ currency: row.currency, inrValue: row.inr_value })),
  };
}

let firstItemId = '';
let secondItemId = '';
let liveCustomerId = '';
let deletedCustomerId = '';

beforeAll(async () => {
  db = await openAuthDatabase();
  snapshots = createMasterSnapshotRepository(db.prisma);
  transactions = createTransactionRunner(db.prisma);
  adminId = await insertPersonAsOwner(db, 'Snapshot Admin', 'ADMIN');

  firstItemId = await insertOne("INSERT INTO process_items (name, unit, default_value) VALUES ('Invented snapshot item one', 'per piece', 1.5)", []);
  secondItemId = await insertOne("INSERT INTO process_items (name, unit, default_value) VALUES ('Invented snapshot item two', 'percent', 0)", []);

  liveCustomerId = await insertOne("INSERT INTO customers (name, short_name, phone, email, address) VALUES ('Invented snapshot customer', 'SNAPCUST1', '+000 invented phone', 'snapshot@example.test', 'Invented street 1')", []);
  deletedCustomerId = await insertOne("INSERT INTO customers (name, short_name, deleted_at) VALUES ('Invented removed customer', 'SNAPCUST2', now())", []);
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) VALUES ($1, $2, 2.25), ($1, $3, 10), ($4, $2, 3)', [liveCustomerId, firstItemId, secondItemId, deletedCustomerId]);

  await db.owner.query(
    `INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate)
     VALUES ('Invented snapshot material', 'Invented grade', 3, 7.85, 0.5)`,
  );
  await db.owner.query(
    `INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate, deleted_at)
     VALUES ('Invented removed material', 'Invented removed grade', 4.5, 2.7, 1, $1::timestamptz)`,
    [DELETED_AT_INPUT],
  );
  await db.owner.query("INSERT INTO treatments (name) VALUES ('Invented snapshot treatment')");
  await db.owner.query("INSERT INTO exchange_rates (currency, inr_value, updated_by) VALUES ('USD', 83.5, $1), ('EUR', 90.25, $1)", [adminId]);
});

afterAll(async () => {
  await db.close();
});

describe('C3-1b: the snapshot equals the tables', () => {
  it('is, whole, what the five tables hold (a second reading of them, filtered and sorted in this file)', async () => {
    const snapshot = await snapshots.readMasterSnapshot();
    expect(snapshot).toEqual(await expectedFromTables());
  });

  it('is not empty on every list, so the equality above says something', async () => {
    const snapshot = await snapshots.readMasterSnapshot();
    expect(snapshot.processItems.length).toBeGreaterThanOrEqual(2);
    expect(snapshot.customerRates).toHaveLength(2);
    expect(snapshot.materials).toHaveLength(1);
    expect(snapshot.treatments.length).toBeGreaterThanOrEqual(1);
    expect(snapshot.exchangeRates).toHaveLength(2);
  });

  it('keeps each decimal as the text the column stores, never a number', async () => {
    const snapshot = await snapshots.readMasterSnapshot();
    const rates = snapshot.customerRates.find((entry) => entry.customerId === liveCustomerId)?.rates;
    expect(rates).toEqual({ [firstItemId]: '2.2500', [secondItemId]: '10.0000' });
    expect(snapshot.exchangeRates).toEqual([
      { currency: 'EUR', inrValue: '90.2500' },
      { currency: 'USD', inrValue: '83.5000' },
    ]);
    expect(snapshot.processItems.find((item) => item.id === firstItemId)?.defaultValue).toBe('1.5000');
  });

  it('leaves out the system rows and the hidden "Not applicable" row, which exist in the tables', async () => {
    const { rows: systemMaterials } = await db.owner.query<{ id: string }>('SELECT id::text AS id FROM materials WHERE is_system OR is_hidden');
    const { rows: systemTreatments } = await db.owner.query<{ id: string }>('SELECT id::text AS id FROM treatments WHERE is_system');
    expect(systemMaterials.length).toBeGreaterThan(0);
    expect(systemTreatments.length).toBeGreaterThan(0);
    const snapshot = await snapshots.readMasterSnapshot();
    const heldIds = new Set([...snapshot.materials.map((material) => material.id), ...snapshot.treatments.map((treatment) => treatment.id)]);
    for (const row of [...systemMaterials, ...systemTreatments]) expect(heldIds.has(row.id)).toBe(false);
  });

  it('holds live materials only (ADR-022 Addendum 4 point 1): a soft-deleted material is absent, which the table still holds, and a live one has a null deletedAt', async () => {
    const { rows } = await db.owner.query<{ n: number }>("SELECT count(*)::int AS n FROM materials WHERE material_in_drawing = 'Invented removed material' AND deleted_at IS NOT NULL");
    expect(rows[0]?.n).toBe(1);
    const snapshot = await snapshots.readMasterSnapshot();
    expect(snapshot.materials.find((material) => material.materialInDrawing === 'Invented removed material')).toBeUndefined();
    expect(snapshot.materials.every((material) => material.deletedAt === null)).toBe(true);
    expect(snapshot.materials.find((material) => material.materialInDrawing === 'Invented snapshot material')?.deletedAt).toBeNull();
  });

  it('names a customer by its ID alone: no name, phone, e-mail, address or stamp reaches the snapshot, and a removed customer keeps its rates', async () => {
    const snapshot = await snapshots.readMasterSnapshot();
    const text = JSON.stringify(snapshot);
    for (const forbidden of ['Invented snapshot customer', 'Invented removed customer', 'SNAPCUST', 'invented phone', 'snapshot@example.test', 'Invented street', 'created', 'updated']) {
      expect(text.includes(forbidden)).toBe(false);
    }
    expect(snapshot.customerRates.map((entry) => entry.customerId)).toContain(deletedCustomerId);
  });

  it('sorts every list by its ID in code-unit order (the currency for the exchange rates), the order the hash expects', async () => {
    const snapshot = await snapshots.readMasterSnapshot();
    const sorted = (ids: string[]) => ids.every((id, index) => index === 0 || compareCodeUnits(ids[index - 1] ?? '', id) < 0);
    expect(sorted(snapshot.processItems.map((item) => item.id))).toBe(true);
    expect(sorted(snapshot.customerRates.map((entry) => entry.customerId))).toBe(true);
    expect(sorted(snapshot.materials.map((material) => material.id))).toBe(true);
    expect(sorted(snapshot.treatments.map((treatment) => treatment.id))).toBe(true);
    expect(sorted(snapshot.exchangeRates.map((rate) => rate.currency))).toBe(true);
  });
});

describe('C3-1b: one state, one hash', () => {
  it('gives the same hash twice, and the same after a change the snapshot does not hold (a customer renamed, a rate row touched with the same value)', async () => {
    const before = hashMasterSnapshot(await snapshots.readMasterSnapshot());
    expect(hashMasterSnapshot(await snapshots.readMasterSnapshot())).toBe(before);
    await db.owner.query("UPDATE customers SET name = 'Invented snapshot customer renamed', phone = '+000 other phone' WHERE id = $1", [liveCustomerId]);
    await db.owner.query('UPDATE customer_rates SET value = value, updated_at = now() WHERE customer_id = $1', [liveCustomerId]);
    expect(hashMasterSnapshot(await snapshots.readMasterSnapshot())).toBe(before);
  });

  it('changes the hash when a rate changes by the smallest step the column holds, and back when it is put back', async () => {
    const before = hashMasterSnapshot(await snapshots.readMasterSnapshot());
    await db.owner.query('UPDATE customer_rates SET value = 2.2501 WHERE customer_id = $1 AND process_item_id = $2', [liveCustomerId, firstItemId]);
    const changed = hashMasterSnapshot(await snapshots.readMasterSnapshot());
    expect(changed).not.toBe(before);
    await db.owner.query('UPDATE customer_rates SET value = 2.25 WHERE customer_id = $1 AND process_item_id = $2', [liveCustomerId, firstItemId]);
    expect(hashMasterSnapshot(await snapshots.readMasterSnapshot())).toBe(before);
  });
});

describe('ADR-022 Addendum 4 point 1: a deleted material leaves no trace in the hash', () => {
  it('gives the hash it had before a material was added, once that material is deleted (save T, add, delete: T is Current again)', async () => {
    const before = hashMasterSnapshot(await snapshots.readMasterSnapshot());
    await db.owner.query("INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ('Invented added then deleted', 'Invented grade', 5, 7.2, 0.4)");
    const added = hashMasterSnapshot(await snapshots.readMasterSnapshot());
    expect(added).not.toBe(before);
    await db.owner.query("UPDATE materials SET deleted_at = now() WHERE material_in_drawing = 'Invented added then deleted'");
    expect(hashMasterSnapshot(await snapshots.readMasterSnapshot())).toBe(before);
  });
});

describe('C3-1b: one consistent moment', () => {
  it('reads on the caller\'s REPEATABLE READ transaction without seeing a write that commits in the middle, while a read outside it does', async () => {
    const inside = await transactions.run(
      async (tx) => {
        const first = await snapshots.readMasterSnapshot(tx);
        // Another connection commits a change after the transaction took its snapshot.
        await db.owner.query('UPDATE exchange_rates SET inr_value = 91.75 WHERE currency = $1', ['EUR']);
        const second = await snapshots.readMasterSnapshot(tx);
        return { first, second };
      },
      { isolation: 'repeatable-read' },
    );
    expect(inside.second).toEqual(inside.first);
    const after = await snapshots.readMasterSnapshot();
    expect(after.exchangeRates.find((rate) => rate.currency === 'EUR')?.inrValue).toBe('91.7500');
    expect(hashMasterSnapshot(after)).not.toBe(hashMasterSnapshot(inside.first));
    await db.owner.query('UPDATE exchange_rates SET inr_value = 90.25 WHERE currency = $1', ['EUR']);
  });
});
