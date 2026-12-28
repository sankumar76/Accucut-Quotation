import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot, hashRevertBase } from '@/lib/config/master-snapshot-hash';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createRevertPreviewRepository } from '@/server/repositories/revert-preview-repository';
import type { AnyAuditEntryInput, AuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigRevertPreviewService } from '@/server/services/config-revert-preview-service';
import { createConfigStructureService } from '@/server/services/config-structure-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../../support/audit-database';
import { openApprovedWorld, type ApprovedWorld } from '../../support/approved-world';
import { createTestHasher } from '../../support/builders/user';
import { defined } from '../../support/defined';
import { inputAfterAx } from '../../support/insert-specs';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../../support/revert-dependencies';

/**
 * AQP-682 (CLS-01, DL-966; AC-F5 to AC-F8; ADR-022 Addendum 4 point 2 (b) and (c)) at the service, against real PostgreSQL in a throwaway database, as the runtime role, with the real step-up, the real audit service and the real
 * master services: **a revert writes one `master.*` entry for each master record it changed, inside its own transaction**. The masters are changed through the Admin's services (which write their own entries, under another
 * request ID), a checkpoint on the earlier state is reverted to, and the entries of the revert's own request ID are read back from the log. A revert that changes nothing in the masters, a checkpoint without master data and
 * the Original configuration write none; an entry that cannot be written takes the whole revert back. Every name and password is invented, and every figure is a placeholder (ADR-014).
 */

let world: ApprovedWorld;
let checkpoints: ConfigCheckpointService;
let structure: ReturnType<typeof createConfigStructureService>;
let admin: ConfigEditCaller;
let counter = 0;
/** The request ID of the first revert, whose entries the second case reads. */
let firstRevertRequest = '';

const RIGHT = 'Tn4#vLm8@Qz-masterAudit';

const db = () => world.db;
const configurations = () => createConfigRepository(db().prisma);
const readMasters = () => createMasterSnapshotRepository(db().prisma).readMasterSnapshot();
/** The base the preview would give for today's masters, by the product's own function: the snapshot's hash, plus any customer with no rate row. */
const masterStateNow = async (): Promise<string> => hashRevertBase(await readMasters(), await createMasterRevertRepository(db().prisma).listCustomerIds());

function buildCheckpoints(audit: AuditService = db().audit): ConfigCheckpointService {
  const real = createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  return createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: createConfigCheckpointRepository(db().prisma),
    masters: db().masterRepository,
    ...revertDependenciesOver(db().prisma),
    stepUp: real,
    transactions: db().transactions,
    audit,
    cache: createConfigVersionCache(),
  });
}

/** The Admin's call of a revert, with a request ID of its own so the entries it wrote can be told from the ones the master services wrote while the test changed the masters. */
function revertCaller(): ConfigEditCaller {
  counter += 1;
  return { user: admin.user, requestId: `req-f682${counter.toString(16).padStart(4, '0')}` };
}

const latestNumber = async (): Promise<number> => defined((await db().owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions')).rows[0]).number;
/** The request the screen sends: the version and, for a checkpoint with master data, the hash of today's masters (none for a configuration only checkpoint). */
const requestNow = async (withMasters = true) => ({ password: RIGHT, baseVersion: await latestNumber(), baseMasterState: withMasters ? await masterStateNow() : null });

interface LogRow {
  readonly event: string;
  readonly object_type: string;
  readonly object_id: string;
  readonly object_label: string;
  readonly before: Record<string, unknown> | null;
  readonly after: Record<string, unknown> | null;
}

/** The `master.*` entries one request wrote, in a fixed order. */
const masterEntriesOf = async (requestId: string): Promise<ReadonlyArray<LogRow>> =>
  (
    await db().owner.query<LogRow>(
      "SELECT event, object_type, object_id::text, object_label, before, after FROM audit_log WHERE request_id = $1 AND event LIKE 'master.%' ORDER BY object_type, object_label, event",
      [requestId],
    )
  ).rows;
const revertEntriesOf = async (requestId: string): Promise<number> => Number(defined((await db().owner.query<{ count: string }>("SELECT count(*) FROM audit_log WHERE request_id = $1 AND event = 'config.reverted'", [requestId])).rows[0]).count);

/** Every row of the tables a revert writes, as one digest each, with the tables that hold its own record. A rollback leaves each of them as it was. */
async function fingerprint(tables: ReadonlyArray<string> = ['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates', 'config_versions', 'config_checkpoints', 'master_snapshots', 'audit_log']): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const table of tables) {
    const { rows } = await db().owner.query<{ digest: string }>(`SELECT coalesce(md5(string_agg(t::text, '|' ORDER BY t::text)), 'empty') AS digest FROM ${table} t`);
    result[table] = defined(rows[0]).digest;
  }
  return result;
}
const MASTER_TABLES = ['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates'] as const;

const masterCheckpoint = (name: string): Promise<string> => saveMasterCheckpointByHand(db(), admin.user.id, name);

/** A checkpoint that holds no master data (a row saved before CR-03), on the latest configuration version. */
async function configurationOnlyCheckpoint(name: string): Promise<string> {
  const { rows } = await db().owner.query<{ id: string }>(
    'INSERT INTO config_checkpoints (name, config_version_id, created_by) SELECT $1::text, id, $2::uuid FROM config_versions ORDER BY number DESC LIMIT 1 RETURNING id::text AS id',
    [name, admin.user.id],
  );
  return defined(rows[0]).id;
}

/** A new configuration version, so a revert to a checkpoint taken before it has a configuration to restore. */
async function disturbConfiguration(): Promise<void> {
  counter += 1;
  await structure.insertFields(admin, { spec: inputAfterAx({ label: `Invented Audit Input ${String(counter)}` }), baseVersion: await latestNumber() });
}

const bumped = (value: string): string => String(Number(value) + 1);

beforeAll(async () => {
  world = await openApprovedWorld();
  const cache = createConfigVersionCache();
  const real = createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  structure = createConfigStructureService({ configurations: configurations(), masters: db().masterRepository, stepUp: real, transactions: db().transactions, audit: db().audit, cache });
  checkpoints = buildCheckpoints();
  await db().owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createTestHasher().hash(RIGHT), world.admin.actorId]);
  admin = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000f682' };
}, 300_000);

afterAll(async () => {
  await world.db.close();
});

describe('AC-F5: one master.* entry for each master record the revert changed, in the revert\'s own transaction', () => {
  it('writes one entry per record for every master changed, in one batch, and fewer entries than the notice\'s total (a customer\'s rates and the pair of currencies are one record each)', async () => {
    const masters = db().mastersService;
    // The state to go back to: a material and a treatment that stay, one of each that will be deleted, and the exchange rates.
    const kept = await masters.createMaterial(world.admin, { materialInDrawing: 'Invented Audit Kept', materialConsidered: 'Invented Kept Grade', pricePerKg: '10', specificGravity: '7.85', scrapRate: '5' });
    const gone = await masters.createMaterial(world.admin, { materialInDrawing: 'Invented Audit Deleted Later', materialConsidered: 'Invented Gone Grade', pricePerKg: '12', specificGravity: '7.85', scrapRate: '6' });
    const treatmentKept = await masters.createTreatment(world.admin, { name: 'Invented Audit Treatment Kept' });
    const treatmentGone = await masters.createTreatment(world.admin, { name: 'Invented Audit Treatment Deleted Later' });
    await masters.saveExchangeRates(world.admin, { usd: '80.00', eur: '90.00' });
    const target = await masterCheckpoint('Invented Audit Baseline');
    const before = await readMasters();

    // Every master changed after it: a process item and a customer's rates, a material changed, added and deleted, a treatment renamed, added and deleted, and both exchange rates.
    const item = defined((await masters.listProcessItems())[0]);
    await masters.updateProcessItem(world.admin, item.id, { defaultValue: bumped(item.defaultValue) });
    const customer = await masters.getCustomer(db().customerId);
    await masters.updateCustomer(world.admin, db().customerId, { rates: customer.rates.slice(0, 2).map((rate) => ({ processItemId: rate.processItemId, value: bumped(rate.value) })) });
    await masters.updateMaterial(world.admin, kept.id, { pricePerKg: '999' });
    await masters.createMaterial(world.admin, { materialInDrawing: 'Invented Audit Added Later', materialConsidered: 'Invented Added Grade', pricePerKg: '14', specificGravity: '7.85', scrapRate: '7' });
    await masters.deleteMaterial(world.admin, gone.id);
    await masters.updateTreatment(world.admin, treatmentKept.id, { name: 'Invented Audit Treatment Renamed' });
    await masters.createTreatment(world.admin, { name: 'Invented Audit Treatment Added Later' });
    await masters.deleteTreatment(world.admin, treatmentGone.id);
    await masters.saveExchangeRates(world.admin, { usd: '123.45', eur: '234.56' });

    const batches: number[] = [];
    const spied: AuditService = {
      ...db().audit,
      recordMany: (tx, entries: ReadonlyArray<AnyAuditEntryInput>) => {
        batches.push(entries.length);
        return db().audit.recordMany(tx, entries);
      },
    };
    const caller = revertCaller();
    firstRevertRequest = caller.requestId;
    const answer = await buildCheckpoints(spied).revertToCheckpoint(caller, target, await requestNow());
    expect(hashMasterSnapshot(await readMasters())).toBe(hashMasterSnapshot(before));

    const rows = await masterEntriesOf(caller.requestId);
    const summary = rows.map((row) => `${row.object_type}:${row.event}`).sort();
    expect(summary).toEqual(
      [
        'customer:master.edited',
        'exchange_rate:master.edited',
        'material:master.created',
        'material:master.edited',
        'material:master.deleted',
        'process_item:master.edited',
        'treatment:master.created',
        'treatment:master.edited',
        'treatment:master.deleted',
      ].sort(),
    );
    expect(rows.filter((row) => row.object_type === 'material').map((row) => row.object_label).sort()).toEqual(['Invented Audit Added Later', 'Invented Audit Deleted Later', 'Invented Audit Kept']);
    // One batch, inside the revert's transaction. The notice counts cells and currencies, so its total is more than the records: a customer's two rates and the two currencies are one record each.
    expect(batches).toEqual([rows.length]);
    const counts = Object.values(defined(answer.masters));
    expect(counts.reduce((sum, list) => sum + list.changed + list.added + list.removed, 0)).toBeGreaterThan(rows.length);
    expect(await revertEntriesOf(caller.requestId)).toBe(1);
  });

  it('each entry holds the state before and the state it went back to, as an ordinary master edit does, with the customer\'s rates that changed only', async () => {
    const rows = await masterEntriesOf(firstRevertRequest);
    const exchange = defined(rows.find((row) => row.object_type === 'exchange_rate'));
    expect(exchange.before).toEqual({ usd: '123.4500', eur: '234.5600' });
    expect(exchange.after).toEqual({ usd: '80.0000', eur: '90.0000' });
    const customer = defined(rows.find((row) => row.object_type === 'customer'));
    const was = (customer.before as { rates: Array<{ processItemId: string; value: string }> }).rates;
    const now = (customer.after as { rates: Array<{ processItemId: string; value: string }> }).rates;
    expect(was.length).toBeGreaterThan(0);
    expect(now.map((rate) => rate.processItemId)).toEqual(was.map((rate) => rate.processItemId));
    for (const [index, rate] of was.entries()) expect(rate.value).not.toBe(defined(now[index]).value);
    expect(rows.find((row) => row.object_label === 'Invented Audit Added Later')?.after).toBeNull();
    expect(rows.find((row) => row.object_label === 'Invented Audit Deleted Later')?.before).toBeNull();
  });
});

describe('AC-F6: none when nothing changes in the masters, and none for a checkpoint without master data', () => {
  it('a revert whose master lists already equal the checkpoint\'s writes the revert\'s own entry and no master entry', async () => {
    const target = await masterCheckpoint('Invented Audit Equal Masters');
    await disturbConfiguration();
    const caller = revertCaller();
    const answer = await checkpoints.revertToCheckpoint(caller, target, await requestNow());
    expect(answer).toMatchObject({ scope: 'configuration-and-masters' });
    expect(await revertEntriesOf(caller.requestId)).toBe(1);
    expect(await masterEntriesOf(caller.requestId)).toEqual([]);
  });

  it('a configuration only checkpoint writes no master entry, and leaves the masters as they are however they changed since', async () => {
    const target = await configurationOnlyCheckpoint('Invented Audit Configuration Only');
    await disturbConfiguration();
    await db().mastersService.createTreatment(world.admin, { name: 'Invented Audit Treatment After Config Only' });
    const masters = await fingerprint(MASTER_TABLES);
    const caller = revertCaller();
    const answer = await checkpoints.revertToCheckpoint(caller, target, await requestNow(false));
    expect(answer).toMatchObject({ scope: 'configuration-only', masters: null });
    expect(await revertEntriesOf(caller.requestId)).toBe(1);
    expect(await masterEntriesOf(caller.requestId)).toEqual([]);
    expect(await fingerprint(MASTER_TABLES)).toEqual(masters);
  });
});

describe('AC-F7: none on a revert to the Original configuration (Q-del-5 = A)', () => {
  it('writes no master entry, and the masters are left as they are', async () => {
    // The seed checkpoint no person saved (`created_by` is NULL), on the first version, as an install has it; a test database starts without one.
    const original = defined(
      (
        await db().owner.query<{ id: string }>(
          "INSERT INTO config_checkpoints (name, config_version_id, created_by) SELECT 'Invented Original configuration', id, NULL FROM config_versions WHERE number = 1 RETURNING id::text AS id",
        )
      ).rows[0],
    ).id;
    await disturbConfiguration();
    await db().mastersService.createTreatment(world.admin, { name: 'Invented Audit Treatment After Original' });
    const masters = await fingerprint(MASTER_TABLES);
    const caller = revertCaller();
    const answer = await checkpoints.revertToCheckpoint(caller, original, await requestNow(false));
    expect(answer).toMatchObject({ scope: 'configuration-only', masters: null });
    expect(await revertEntriesOf(caller.requestId)).toBe(1);
    expect(await masterEntriesOf(caller.requestId)).toEqual([]);
    expect(await fingerprint(MASTER_TABLES)).toEqual(masters);
  });
});

describe('AC-F8: an entry that cannot be written takes the whole revert back', () => {
  /** A checkpoint, then masters and the configuration changed, so the revert has a version, an apply and master entries to write. */
  async function prepare(): Promise<string> {
    const masters = db().mastersService;
    const kept = await masters.createTreatment(world.admin, { name: `Invented Audit Rollback ${String(counter)}` });
    const target = await masterCheckpoint(`Invented Audit Rollback Target ${String(counter)}`);
    await masters.updateTreatment(world.admin, kept.id, { name: `Invented Audit Rollback Renamed ${String(counter)}` });
    await masters.saveExchangeRates(world.admin, { usd: `${String(150 + counter)}.10`, eur: `${String(250 + counter)}.20` });
    await disturbConfiguration();
    return target;
  }

  it('when the batch of master entries fails, nothing is written: no master change, no version, no automatic checkpoint, no config.reverted', async () => {
    const target = await prepare();
    const before = await fingerprint();
    const failing = buildCheckpoints({ ...db().audit, recordMany: () => Promise.reject(new Error('Invented audit failure.')) });
    await expect(failing.revertToCheckpoint(revertCaller(), target, await requestNow())).rejects.toThrow('Invented audit failure.');
    expect(await fingerprint()).toEqual(before);
  });

  it('when the revert\'s own entry fails after the master entries were written, those are taken back too', async () => {
    const target = await prepare();
    const before = await fingerprint();
    let written = 0;
    const failing = buildCheckpoints({
      ...db().audit,
      recordMany: async (tx, entries) => {
        await db().audit.recordMany(tx, entries);
        written = entries.length;
      },
      record: () => Promise.reject(new Error('Invented audit failure.')),
    });
    await expect(failing.revertToCheckpoint(revertCaller(), target, await requestNow())).rejects.toThrow('Invented audit failure.');
    expect(written).toBeGreaterThan(0);
    expect(await fingerprint()).toEqual(before);
  });
});

describe('AQP-685 (QLT-03): a customer with no rate row at all gets the default for every restored item, and the preview, the result and the history all count it', () => {
  it('reproduces the steps of the review: a customer made when the Process Master held none of the items has no rate row, and the revert gives it one cell per item at the checkpoint\'s default', async () => {
    const masters = db().mastersService;
    const item = defined((await masters.listProcessItems())[0]);
    const target = await masterCheckpoint('Invented Audit Default Rates');
    await masters.updateProcessItem(world.admin, item.id, { defaultValue: bumped(item.defaultValue) });
    // The customer: a row in `customers` with no `customer_rates` row, as one made while the Process Master was empty has. It is in no snapshot, today's or the checkpoint's.
    const created = await db().owner.query<{ id: string }>("INSERT INTO customers (name, short_name) VALUES ('Invented Audit Empty Customer', 'AUDEMPTY') RETURNING id::text AS id");
    const customerId = defined(created.rows[0]).id;
    const cellsOf = async () =>
      (
        await db().owner.query<{ item: string; value: string; fallback: string }>(
          'SELECT cr.process_item_id::text AS item, cr.value::text AS value, p.default_value::text AS fallback FROM customer_rates cr JOIN process_items p ON p.id = cr.process_item_id WHERE cr.customer_id = $1::uuid',
          [customerId],
        )
      ).rows;
    expect(await cellsOf()).toEqual([]);
    const items = (await readMasters()).processItems.length;

    // The preview, before: it counts the customer's cells (it must not understate what the revert changes).
    const prepared = createConfigRevertPreviewService({
      configurations: createConfigRepository(db().prisma),
      checkpoints: createConfigCheckpointRepository(db().prisma),
      masters: db().masterRepository,
      masterRevert: createMasterRevertRepository(db().prisma),
      masterSnapshots: createMasterSnapshotRepository(db().prisma),
      previews: createRevertPreviewRepository(db().prisma),
      transactions: db().transactions,
      cache: createConfigVersionCache(),
    });
    const preview = await prepared.previewRevert(admin, target);
    expect(preview).toMatchObject({ outcome: 'ready' });
    expect(defined(preview.masters).customerRates.added).toBe(items);

    const caller = revertCaller();
    // The base is the preview's, as the screen sends it: it covers the customer that has no rate row.
    const answer = await checkpoints.revertToCheckpoint(caller, target, { password: RIGHT, baseVersion: preview.base.version, baseMasterState: preview.base.masterState });
    // The result is the preview's counts, and holds the customer's cells.
    expect(answer.masters).toEqual(preview.masters);
    // One cell per item, at the default the revert restored.
    const cells = await cellsOf();
    expect(cells).toHaveLength(items);
    expect(cells.every((cell) => cell.value === cell.fallback)).toBe(true);
    // And the history names the customer, with no rate before and every rate after.
    const entry = defined((await masterEntriesOf(caller.requestId)).find((row) => row.object_id === customerId));
    expect(entry).toMatchObject({ event: 'master.edited', object_type: 'customer', object_label: 'Invented Audit Empty Customer' });
    expect((entry.before as { rates: unknown[] }).rates).toEqual([]);
    expect((entry.after as { rates: unknown[] }).rates).toHaveLength(items);
  });
});

/** The rates of a customer's `master.edited` entry, one side, as `item=value`. */
const ratesOfEntry = (state: Record<string, unknown> | null): string[] => (defined(state ?? undefined)['rates'] as Array<{ processItemId: string; value: string }>).map((rate) => `${rate.processItemId}=${rate.value}`);

/** Every `customer_rates` row of one item, as the customer's ID and the value: what the apply really wrote or removed. */
const rowsOfItem = async (itemId: string): Promise<ReadonlyArray<{ readonly customer: string; readonly value: string }>> =>
  (await db().owner.query<{ customer: string; value: string }>('SELECT customer_id::text AS customer, value::text AS value FROM customer_rates WHERE process_item_id = $1::uuid ORDER BY customer_id', [itemId])).rows;

/** The customers' entries of one revert, one for each customer of `rows`, in the same order. */
const customerEntriesOf = async (requestId: string, rows: ReadonlyArray<{ readonly customer: string }>): Promise<ReadonlyArray<LogRow>> => {
  const entries = (await masterEntriesOf(requestId)).filter((row) => row.object_type === 'customer');
  expect(entries.map((row) => row.object_id).sort()).toEqual(rows.map((row) => row.customer));
  return rows.map((row) => defined(entries.find((entry) => entry.object_id === row.customer)));
};

describe('QLT-04 of the review of PR 1216: the apply\'s two customer rules, the entries compared with the customer_rates rows', () => {
  it('a process item added after the checkpoint goes with every customer\'s cell for it: one entry per cell that was removed, with its value on the before side only', async () => {
    const masters = db().mastersService;
    const target = await masterCheckpoint('Invented Audit Removed Item');
    const item = await masters.createProcessItem(world.admin, { name: 'Invented Audit Added Rate', unit: 'per piece', defaultValue: '7' });
    const before = await rowsOfItem(item.id);
    expect(before.length).toBeGreaterThan(0);

    const caller = revertCaller();
    await checkpoints.revertToCheckpoint(caller, target, await requestNow());

    expect(await rowsOfItem(item.id)).toEqual([]);
    expect((await masterEntriesOf(caller.requestId)).filter((row) => row.object_type === 'process_item').map((row) => [row.object_id, row.event])).toEqual([[item.id, 'master.deleted']]);
    const entries = await customerEntriesOf(caller.requestId, before);
    for (const [index, row] of before.entries()) {
      const entry = defined(entries[index]);
      expect(ratesOfEntry(entry.before)).toEqual([`${item.id}=${row.value}`]);
      expect(ratesOfEntry(entry.after)).toEqual([]);
    }
  });

  it('a customer added after the checkpoint gets the restored default for an item that comes back, and its entry names exactly the cell written', async () => {
    const masters = db().mastersService;
    const item = await masters.createProcessItem(world.admin, { name: 'Invented Audit Restored Rate', unit: 'per piece', defaultValue: '9' });
    const target = await masterCheckpoint('Invented Audit Restored Item');
    await masters.deleteProcessItem(world.admin, item.id);
    const added = await masters.createCustomer(world.admin, { name: 'Invented Audit Later Customer', shortName: 'AUDLATER', phone: null, email: null, address: null });
    expect(await rowsOfItem(item.id)).toEqual([]);

    const caller = revertCaller();
    await checkpoints.revertToCheckpoint(caller, target, await requestNow());

    const after = await rowsOfItem(item.id);
    expect(after.find((row) => row.customer === added.id)?.value).toBe('9.0000');
    const entries = await customerEntriesOf(caller.requestId, after);
    for (const [index, row] of after.entries()) {
      const entry = defined(entries[index]);
      expect(ratesOfEntry(entry.before)).toEqual([]);
      expect(ratesOfEntry(entry.after)).toEqual([`${item.id}=${row.value}`]);
    }
  });
});
