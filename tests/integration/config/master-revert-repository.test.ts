import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { customersToDefault } from '@/lib/config/revert-plan';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import { createMasterRevertRepository, MASTER_APPLY_STEPS, MASTER_LOCK_ORDER, type MasterApplyStep } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';

import { type AuditDatabase, insertPersonAsOwner, openAuditDatabase } from '../../support/audit-database';
import { defined } from '../../support/defined';

/**
 * AQP-671 tasks T3 and T4 (AC-C33a-2, AC-C33a-3, AC-C33a-4): the set-based apply of a snapshot to the five masters and the six table locks, against real PostgreSQL in a throwaway database, as the runtime role
 * (`accucut_app`: no DELETE on materials, no DELETE on exchange rates). The property is a round trip: read today's state with the C3-1b builder, change everything the revert must undo, apply the first state, read again
 * and compare. Every name is invented, and every figure is a placeholder (ADR-014).
 */

let db: AuditDatabase;
let admin: string;
let tagNumber = 0;

const builder = () => createMasterSnapshotRepository(db.prisma);
const repository = () => createMasterRevertRepository(db.prisma);
const read = (): Promise<MasterSnapshot> => builder().readMasterSnapshot();

async function one<T>(sql: string, values: unknown[] = []): Promise<T> {
  const { rows } = await db.owner.query(sql, values);
  return defined(rows[0]) as T;
}

/** Everything the six tables hold, with every column and stamp, as one digest each: a rolled back apply leaves every one of them as it was. */
async function fingerprint(): Promise<Record<string, string>> {
  const tables = ['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates', 'audit_log'];
  const result: Record<string, string> = {};
  for (const table of tables) {
    const row = await one<{ digest: string }>(`SELECT coalesce(md5(string_agg(t::text, '|' ORDER BY t::text)), 'empty') AS digest FROM ${table} t`);
    result[table] = row.digest;
  }
  return result;
}

async function addItem(name: string, defaultValue: string): Promise<string> {
  const { id } = await one<{ id: string }>('INSERT INTO process_items (name, unit, default_value) VALUES ($1, $2, $3) RETURNING id::text', [name, 'unit', defaultValue]);
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, $1::uuid, $2 FROM customers c', [id, defaultValue]);
  return id;
}

async function addCustomer(name: string): Promise<string> {
  const { id } = await one<{ id: string }>('INSERT INTO customers (name, short_name) VALUES ($1, left(md5($1), 10)) RETURNING id::text', [name]);
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT $1::uuid, p.id, p.default_value FROM process_items p', [id]);
  return id;
}

async function addMaterial(name: string, price: string, deleted = false): Promise<string> {
  const { id } = await one<{ id: string }>(
    `INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate, deleted_at)
     VALUES ($1, 'Invented considered', $2, '7.8000', '5.0000', CASE WHEN $3 THEN now() - interval '1 day' ELSE NULL END) RETURNING id::text`,
    [name, price, deleted],
  );
  return id;
}

async function addTreatment(name: string): Promise<string> {
  return (await one<{ id: string }>('INSERT INTO treatments (name) VALUES ($1) RETURNING id::text', [name])).id;
}

interface World {
  readonly items: { readonly one: string; readonly two: string; readonly three: string };
  readonly customers: { readonly first: string; readonly second: string };
  readonly materials: { readonly one: string; readonly two: string; readonly deleted: string };
  readonly treatments: { readonly one: string; readonly two: string; readonly three: string };
  readonly tag: string;
}

/** A small state of its own (unique names), on top of whatever earlier tests left: two customers, three items, three materials (one deleted), three treatments and both exchange rates. */
async function buildWorld(): Promise<World> {
  tagNumber += 1;
  const tag = `T${String(tagNumber)}`;
  const items = { one: await addItem(`Invented ${tag} process one`, '1.0000'), two: await addItem(`Invented ${tag} process two`, '2.0000'), three: await addItem(`Invented ${tag} process three`, '3.0000') };
  const customers = { first: await addCustomer(`Invented ${tag} customer one`), second: await addCustomer(`Invented ${tag} customer two`) };
  await db.owner.query('UPDATE customer_rates SET value = $3 WHERE customer_id = $1::uuid AND process_item_id = $2::uuid', [customers.first, items.one, '1.2500']);
  const materials = { one: await addMaterial(`Invented ${tag} alloy one`, '11.0000'), two: await addMaterial(`Invented ${tag} alloy two`, '12.0000'), deleted: await addMaterial(`Invented ${tag} alloy gone`, '13.0000', true) };
  const treatments = { one: await addTreatment(`Invented ${tag} treatment one`), two: await addTreatment(`Invented ${tag} treatment two`), three: await addTreatment(`Invented ${tag} treatment three`) };
  await db.owner.query(
    `INSERT INTO exchange_rates (currency, inr_value, updated_by) VALUES ('USD', '80.0000', $1::uuid), ('EUR', '90.0000', $1::uuid)
     ON CONFLICT (currency) DO UPDATE SET inr_value = EXCLUDED.inr_value`,
    [admin],
  );
  return { items, customers, materials, treatments, tag };
}

/** Changes every master the way the Admin's own saves would, so a revert has something to undo in every list and every step. Returns the ID of the customer added after. */
async function disturb(world: World): Promise<{ readonly lateCustomer: string; readonly lateItem: string; readonly lateMaterial: string }> {
  const { items, customers, materials, treatments, tag } = world;
  // Process items: swap two names, change a default, delete one (its cells first, as the Process Master save does), add one.
  await db.owner.query('UPDATE process_items SET name = $2 WHERE id = $1::uuid', [items.one, `~swap ${tag}`]);
  await db.owner.query("UPDATE process_items SET name = $2 WHERE id = $1::uuid", [items.two, `Invented ${tag} process one`]);
  await db.owner.query("UPDATE process_items SET name = $2 WHERE id = $1::uuid", [items.one, `Invented ${tag} process two`]);
  await db.owner.query("UPDATE process_items SET default_value = '8.0000' WHERE id = $1::uuid", [items.two]);
  await db.owner.query('DELETE FROM customer_rates WHERE process_item_id = $1::uuid', [items.three]);
  await db.owner.query('DELETE FROM process_items WHERE id = $1::uuid', [items.three]);
  const lateItem = await addItem(`Invented ${tag} process late`, '4.0000');
  // Customer rates: a changed cell, and a customer added after.
  await db.owner.query("UPDATE customer_rates SET value = '6.5000' WHERE customer_id = $1::uuid AND process_item_id = $2::uuid", [customers.second, items.two]);
  const lateCustomer = await addCustomer(`Invented ${tag} customer late`);
  // Materials: swap two names, change a price, undelete one, add one.
  await db.owner.query("UPDATE materials SET material_in_drawing = $2 WHERE id = $1::uuid", [materials.one, `~tmp ${tag}`]);
  await db.owner.query("UPDATE materials SET material_in_drawing = $2 WHERE id = $1::uuid", [materials.two, `Invented ${tag} alloy one`]);
  await db.owner.query("UPDATE materials SET material_in_drawing = $2, price_per_kg = '99.0000' WHERE id = $1::uuid", [materials.one, `Invented ${tag} alloy two`]);
  await db.owner.query('UPDATE materials SET deleted_at = NULL WHERE id = $1::uuid', [materials.deleted]);
  const lateMaterial = await addMaterial(`Invented ${tag} alloy late`, '14.0000');
  // Treatments: swap two names, delete one, add one.
  await db.owner.query("UPDATE treatments SET name = $2 WHERE id = $1::uuid", [treatments.one, `~tmp ${tag}`]);
  await db.owner.query("UPDATE treatments SET name = $2 WHERE id = $1::uuid", [treatments.two, `Invented ${tag} treatment one`]);
  await db.owner.query("UPDATE treatments SET name = $2 WHERE id = $1::uuid", [treatments.one, `Invented ${tag} treatment two`]);
  await db.owner.query('DELETE FROM treatments WHERE id = $1::uuid', [treatments.three]);
  await addTreatment(`Invented ${tag} treatment late`);
  // Exchange rates.
  await db.owner.query("UPDATE exchange_rates SET inr_value = '81.0000' WHERE currency = 'USD'");
  return { lateCustomer, lateItem, lateMaterial };
}

async function apply(target: MasterSnapshot, afterStep?: (step: MasterApplyStep) => void): Promise<void> {
  await db.transactions.run(async (tx) => {
    await repository().lockMasters(tx);
    const today = await builder().readMasterSnapshot(tx);
    // The apply reads the customer cells from the stored row (AQP-671 A4), so the target is stored first, as the revert's own target is.
    const { id: snapshotId } = await builder().upsertMasterSnapshot(tx, target, admin);
    await repository().applyMasterSnapshot(target, admin, tx, { snapshotId, customersToDefault: customersToDefault(today, target), ...(afterStep === undefined ? {} : { afterStep }) });
  });
}

/**
 * Two things a revert leaves that the target does not hold, by design: a customer added after the checkpoint (it keeps its values) and a material added after it (soft-deleted, so it is still listed, with its
 * deletion time). The comparison drops both, and the tests of each say what is left.
 */
const withoutLate = (snapshot: MasterSnapshot, late: { readonly customer: string; readonly material: string }): MasterSnapshot => ({
  ...snapshot,
  customerRates: snapshot.customerRates.filter((entry) => entry.customerId !== late.customer),
  materials: snapshot.materials.filter((row) => row.id !== late.material),
});

beforeAll(async () => {
  db = await openAuditDatabase();
  admin = await insertPersonAsOwner(db, 'Revert Admin', 'ADMIN');
}, 120_000);
afterAll(() => db.close());

describe('AC-C33a-2: an apply makes the five masters equal the target', () => {
  it('the round trip: after changes to every list, the state read back has the target\'s hash (a swap of two names in each of three lists included)', async () => {
    const world = await buildWorld();
    const target = await read();
    const { lateCustomer, lateMaterial } = await disturb(world);
    const late = { customer: lateCustomer, material: lateMaterial };
    expect(hashMasterSnapshot(withoutLate(await read(), late))).not.toBe(hashMasterSnapshot(withoutLate(target, late)));

    await apply(target);

    const after = await read();
    expect(hashMasterSnapshot(withoutLate(after, late))).toBe(hashMasterSnapshot(withoutLate(target, late)));
    expect(withoutLate(after, late)).toEqual(withoutLate(target, late));
    // The material added after is soft-deleted in the table (read from the table: a snapshot that no longer lists the row would answer undefined, and undefined passes not.toBeNull(); ADR-022 Addendum 4, DL-961 C22).
    const late_ = await one<{ deleted: boolean }>('SELECT deleted_at IS NOT NULL AS deleted FROM materials WHERE id = $1::uuid', [lateMaterial]);
    expect(late_.deleted).toBe(true);
  });

  it('process items come back with their original IDs, and the item added after goes with its customer rates', async () => {
    const world = await buildWorld();
    const target = await read();
    const { lateItem } = await disturb(world);
    await apply(target);
    const ids = (await read()).processItems.map((item) => item.id);
    expect(ids).toContain(world.items.three);
    expect(ids).not.toContain(lateItem);
    expect((await one<{ n: string }>('SELECT count(*)::text AS n FROM customer_rates WHERE process_item_id = $1::uuid', [lateItem])).n).toBe('0');
  });

  it('a customer added after keeps its values and gets the restored default for an item that came back', async () => {
    const world = await buildWorld();
    const target = await read();
    const { lateCustomer, lateItem } = await disturb(world);
    await db.owner.query("UPDATE customer_rates SET value = '7.7000' WHERE customer_id = $1::uuid AND process_item_id = $2::uuid", [lateCustomer, world.items.one]);
    await apply(target);
    const cells = defined((await read()).customerRates.find((entry) => entry.customerId === lateCustomer)).rates;
    expect(cells[world.items.one]).toBe('7.7000');
    expect(cells[world.items.three]).toBe('3.0000');
    expect(Object.hasOwn(cells, lateItem)).toBe(false);
  });

  it('a material added after is soft-deleted, not removed (the runtime role has no DELETE), and one deleted at the checkpoint and undeleted since is deleted again', async () => {
    const world = await buildWorld();
    const target = await read();
    const { lateMaterial } = await disturb(world);
    await apply(target);
    const row = await one<{ deleted: boolean }>('SELECT deleted_at IS NOT NULL AS deleted FROM materials WHERE id = $1::uuid', [lateMaterial]);
    expect(row.deleted).toBe(true);
    const again = await one<{ deleted: boolean }>('SELECT deleted_at IS NOT NULL AS deleted FROM materials WHERE id = $1::uuid', [world.materials.deleted]);
    expect(again.deleted).toBe(true);
    const price = await one<{ price: string }>('SELECT price_per_kg::text AS price FROM materials WHERE id = $1::uuid', [world.materials.one]);
    expect(price.price).toBe('11.0000');
  });

  it('a material the target holds as live and today holds as deleted comes back live', async () => {
    const world = await buildWorld();
    await db.owner.query('UPDATE materials SET deleted_at = NULL WHERE id = $1::uuid', [world.materials.deleted]);
    const target = await read();
    await db.owner.query('UPDATE materials SET deleted_at = now() WHERE id = $1::uuid', [world.materials.deleted]);
    await apply(target);
    expect((await one<{ live: boolean }>('SELECT deleted_at IS NULL AS live FROM materials WHERE id = $1::uuid', [world.materials.deleted])).live).toBe(true);
  });

  it('an exchange rate the target does not hold is kept; one it holds is restored', async () => {
    await buildWorld();
    const target = await read();
    await db.owner.query("UPDATE exchange_rates SET inr_value = '95.0000' WHERE currency IN ('USD', 'EUR')");
    const withoutEur: MasterSnapshot = { ...target, exchangeRates: target.exchangeRates.filter((rate) => rate.currency === 'USD') };
    await apply(withoutEur);
    const rows = (await db.owner.query<{ currency: string; value: string }>('SELECT currency, inr_value::text AS value FROM exchange_rates ORDER BY currency')).rows;
    expect(rows).toEqual([{ currency: 'EUR', value: '95.0000' }, { currency: 'USD', value: '80.0000' }]);
  });

  it('system rows are never touched: the hidden "Not applicable" material and the system treatments are as they were', async () => {
    const world = await buildWorld();
    const target = await read();
    await disturb(world);
    const systemDigest = async () => (await one<{ digest: string }>("SELECT md5(coalesce((SELECT string_agg(m::text, '|' ORDER BY m::text) FROM materials m WHERE m.is_system OR m.is_hidden), '') || coalesce((SELECT string_agg(r::text, '|' ORDER BY r::text) FROM treatments r WHERE r.is_system), '')) AS digest")).digest;
    const systemBefore = await systemDigest();
    await apply(target);
    const systemAfter = await systemDigest();
    expect(systemAfter).toBe(systemBefore);
  });

  it('a row whose values equal the target\'s is not written (its updated_at stays)', async () => {
    const world = await buildWorld();
    const target = await read();
    const stamp = async () => (await one<{ at: string }>('SELECT updated_at::text AS at FROM process_items WHERE id = $1::uuid', [world.items.one])).at;
    const before = await stamp();
    await db.owner.query("UPDATE process_items SET default_value = '8.0000' WHERE id = $1::uuid", [world.items.two]);
    await apply(target);
    expect(await stamp()).toBe(before);
  });

  it('an apply of today\'s own state changes nothing at all (idempotent)', async () => {
    await buildWorld();
    const target = await read();
    const before = await fingerprint();
    await apply(target);
    expect(await fingerprint()).toEqual(before);
  });
});

describe('AQP-671 A4 (architect analysis): the customer cells are read from the stored snapshot, not sent again', () => {
  it('restores the cells of the stored row by its ID even when the call carries no cells of its own: a changed cell is put back, a cell added after is removed', async () => {
    const world = await buildWorld();
    const target = await read();
    await db.owner.query("UPDATE customer_rates SET value = '6.5000' WHERE customer_id = $1::uuid AND process_item_id = $2::uuid", [world.customers.second, world.items.two]);
    const lateItem = await addItem(`Invented ${world.tag} process cell late`, '4.0000');
    await db.transactions.run(async (tx) => {
      await repository().lockMasters(tx);
      const { id: snapshotId } = await builder().upsertMasterSnapshot(tx, target, admin);
      await repository().applyMasterSnapshot({ ...target, customerRates: [] }, admin, tx, { snapshotId, customersToDefault: [] });
    });
    const cell = async (customer: string, item: string): Promise<string | undefined> => (await db.owner.query<{ value: string }>('SELECT value::text AS value FROM customer_rates WHERE customer_id = $1::uuid AND process_item_id = $2::uuid', [customer, item])).rows[0]?.value;
    expect(await cell(world.customers.second, world.items.two)).toBe(defined(target.customerRates.find((row) => row.customerId === world.customers.second)).rates[world.items.two]);
    // The item added after is not in the stored row, so its cells go with its removal (step 1), not with the cells step.
    expect(await cell(world.customers.second, lateItem)).toBeUndefined();
  });

  it('refuses an ID that names no stored snapshot, before it writes anything', async () => {
    await buildWorld();
    const target = await read();
    const before = await fingerprint();
    await expect(
      db.transactions.run(async (tx) => {
        await repository().lockMasters(tx);
        await repository().applyMasterSnapshot(target, admin, tx, { snapshotId: '00000000-0000-4000-8000-00000000dead', customersToDefault: [] });
      }),
    ).rejects.toThrow(/snapshot/i);
    expect(await fingerprint()).toEqual(before);
  });
});

describe('AC-C33a-3: all or nothing, one case per step', () => {
  it('names thirteen steps in the order they run', () => {
    expect(MASTER_APPLY_STEPS).toHaveLength(13);
  });

  for (const step of MASTER_APPLY_STEPS) {
    it(`a fault after "${step}" leaves every master, every rate and the audit log byte for byte as they were`, async () => {
      const world = await buildWorld();
      const target = await read();
      await disturb(world);
      const before = await fingerprint();
      const fault = new Error(`Injected fault after ${step}.`);

      await expect(
        apply(target, (done) => {
          if (done === step) throw fault;
        }),
      ).rejects.toBe(fault);

      expect(await fingerprint()).toEqual(before);
    });
  }
});

describe('AC-C33a-4: the locks', () => {
  it('locks the six tables in the order of the story', () => {
    expect([...MASTER_LOCK_ORDER]).toEqual(['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates']);
  });

  it('holds SHARE ROW EXCLUSIVE on all six until the transaction ends: a master write waits and is refused by a 200 ms lock timeout, and a plain read is not held up', async () => {
    const world = await buildWorld();
    await db.runtime.query("SET lock_timeout = '200ms'");
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let held: () => void = () => undefined;
    const locked = new Promise<void>((resolve) => {
      held = resolve;
    });
    const holder = db.transactions.run(async (tx) => {
      await repository().lockMasters(tx);
      held();
      await gate;
    });
    await locked;
    try {
      const modes = (
        await db.owner.query<{ relation: string }>(
          "SELECT c.relname AS relation FROM pg_locks l JOIN pg_class c ON c.oid = l.relation WHERE l.mode = 'ShareRowExclusiveLock' AND l.granted AND c.relname = ANY($1::text[]) ORDER BY 1",
          [[...MASTER_LOCK_ORDER]],
        )
      ).rows.map((row) => row.relation);
      expect([...modes].sort()).toEqual([...MASTER_LOCK_ORDER].sort());

      const refusal = await db.runtime.query("UPDATE process_items SET unit = 'unit' WHERE id = $1::uuid", [world.items.one]).catch((error: unknown) => error as { code?: string });
      expect((refusal as { code?: string }).code).toBe('55P03');
      await db.runtime.query('SELECT count(*) FROM process_items');
    } finally {
      release();
      await holder;
      await db.runtime.query('RESET lock_timeout');
    }
  });

  it('two reverts serialise: the second waits for the first to commit, then runs', async () => {
    await buildWorld();
    const order: string[] = [];
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let held: () => void = () => undefined;
    const locked = new Promise<void>((resolve) => {
      held = resolve;
    });
    const first = db.transactions.run(async (tx) => {
      await repository().lockMasters(tx);
      order.push('first holds');
      held();
      await gate;
      order.push('first ends');
    });
    await locked;
    const second = db.transactions.run(async (tx) => {
      await repository().lockMasters(tx);
      order.push('second holds');
    });
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const waiting = await db.owner.query("SELECT 1 FROM pg_locks WHERE NOT granted AND mode = 'ShareRowExclusiveLock'");
      if (waiting.rowCount !== null && waiting.rowCount > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(order).toEqual(['first holds']);
    release();
    await Promise.all([first, second]);
    expect(order).toEqual(['first holds', 'first ends', 'second holds']);
  });
});

describe('AC-C33a-1: the reads the refusal needs', () => {
  it('lists the names held by rows no snapshot restores (the system and hidden materials, the system treatments), and no ordinary row', async () => {
    const tag = `H${String((tagNumber += 1))}`;
    await db.owner.query("INSERT INTO treatments (name, is_system) VALUES ($1, true)", [`Invented ${tag} system treatment`]);
    await db.owner.query("INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate, is_hidden) VALUES ($1, 'Invented considered', '1.0000', '7.8000', '5.0000', true)", [`Invented ${tag} hidden material`]);
    const ordinary = await addTreatment(`Invented ${tag} ordinary treatment`);
    const held = await repository().listHeldNames([]);
    expect(held.treatments).toContain(`Invented ${tag} system treatment`);
    expect(held.materials).toContain(`Invented ${tag} hidden material`);
    expect(held.treatments).not.toContain(`Invented ${tag} ordinary treatment`);
    expect(ordinary).toEqual(expect.any(String));
  });

  it('ADR-022 Addendum 4 point 5: also the names of soft-deleted materials the target does not hold, and not one the target holds (it comes back as itself)', async () => {
    const tag = `D${String((tagNumber += 1))}`;
    const gone = await addMaterial(`Invented ${tag} deleted and not held`, '1.0000', true);
    const comesBack = await addMaterial(`Invented ${tag} deleted and held`, '1.0000', true);
    const live = await addMaterial(`Invented ${tag} live`, '1.0000');
    const held = await repository().listHeldNames([comesBack, live]);
    expect(held.materials).toContain(`Invented ${tag} deleted and not held`);
    expect(held.materials).not.toContain(`Invented ${tag} deleted and held`);
    expect(held.materials).not.toContain(`Invented ${tag} live`);
    expect(gone).toEqual(expect.any(String));
  });
});

describe('AQP-682: the labels of the customers a revert writes entries for', () => {
  it('reads the name and Code of each customer that exists in one statement, names only, and leaves out an ID that is no row', async () => {
    const tag = `L${String((tagNumber += 1))}`;
    const first = await addCustomer(`Invented ${tag} customer one`);
    const second = await addCustomer(`Invented ${tag} customer two`);
    const unknown = '00000000-0000-4000-8000-0000000000ff';
    const labels = await db.transactions.run((tx) => repository().listCustomerLabels([first, second, unknown], tx));
    expect([...labels.keys()].sort()).toEqual([first, second].sort());
    expect(labels.get(first)).toEqual({ name: `Invented ${tag} customer one`, shortName: expect.any(String) });
    expect(Object.keys(defined(labels.get(second))).sort()).toEqual(['name', 'shortName']);
  });

  it('sends no query for an empty list', async () => {
    expect(await db.transactions.run((tx) => repository().listCustomerLabels([], tx))).toEqual(new Map());
  });
});
