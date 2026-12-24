import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { isCurrentCheckpoint, createConfigCheckpointRepository, type ConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository, type MasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';

import { insertPersonAsOwner } from '../../support/audit-database';
import { type CalculationDatabase, openCalculationDatabase } from '../../support/calculation-database';
import { defined } from '../../support/defined';

/**
 * AQP-670 (CR-03 C3-2), AC-C32-1 to AC-C32-6 against real PostgreSQL in a throwaway database, as the runtime role, through the real service and repositories: a save stores the checkpoint with its master snapshot and
 * no configuration version; a save refused after its snapshot was written (the unique index beating the name check) leaves the `master_snapshots` row count as it was (C7 (ii)); the same-state warning and the list's "Current"
 * are one function over real hashes; a configuration only row is never Current; a hidden checkpoint is in no read but the name check (one test per repository method); a name is unique across listed and deleted rows (DL-959), also under concurrency, and a hide frees
 * nothing; two saves racing for one name give one 201 and one 409; and the one retry on a serialization failure (`40001`) really runs against PostgreSQL. Every name and value is invented.
 */

let db: CalculationDatabase;
let service: ConfigCheckpointService;
let checkpointRepository: ConfigCheckpointRepository;
let snapshotRepository: MasterSnapshotRepository;
let admin: ConfigEditCaller;
let latestVersionId = '';
let counter = 0;
/** A hook the wrapped builder runs after its read, once, for the test of the retry. */
const afterRead: { run: (() => Promise<void>) | null; reads: number; barrier: { parties: number; arrived: number; release: () => void; wait: Promise<void> } | null } = { run: null, reads: 0, barrier: null };

const uniqueName = (label: string): string => `Invented ${label} ${String((counter += 1))}`;
const count = async (table: 'master_snapshots' | 'config_checkpoints' | 'config_versions' | 'audit_log'): Promise<number> =>
  Number((await db.owner.query<{ n: string }>(`SELECT count(*)::text AS n FROM ${table}`)).rows[0]?.n);
const snapshotOf = async (checkpointId: string): Promise<{ master_snapshot_id: string | null; content_hash: string | null; created_by: string | null }> =>
  defined(
    (
      await db.owner.query<{ master_snapshot_id: string | null; content_hash: string | null; created_by: string | null }>(
        'SELECT c.master_snapshot_id::text, s.content_hash, c.created_by::text FROM config_checkpoints c LEFT JOIN master_snapshots s ON s.id = c.master_snapshot_id WHERE c.id = $1::uuid',
        [checkpointId],
      )
    ).rows[0],
  );

/** Changes one master (a rate), as the owner, so today's hash differs from every earlier one. */
async function changeMasterData(): Promise<void> {
  counter += 1;
  await db.owner.query("UPDATE exchange_rates SET inr_value = inr_value + 0.5 WHERE currency = 'USD'");
}

/** Hides a checkpoint the way the runtime role does: the audit entry first, then the update, in one transaction. */
async function hide(checkpointId: string, options: { commit: boolean } = { commit: true }): Promise<void> {
  await db.runtime.query('BEGIN');
  await db.runtime.query(
    `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
     VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_hidden', 'config_checkpoint', $2::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0d')`,
    [admin.user.id, checkpointId],
  );
  await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [checkpointId, admin.user.id]);
  if (options.commit) await db.runtime.query('COMMIT');
}

beforeAll(async () => {
  db = await openCalculationDatabase();
  checkpointRepository = createConfigCheckpointRepository(db.prisma);
  const realSnapshots = createMasterSnapshotRepository(db.prisma);
  snapshotRepository = {
    ...realSnapshots,
    async readMasterSnapshot(tx) {
      const snapshot = await realSnapshots.readMasterSnapshot(tx);
      afterRead.reads += 1;
      const hook = afterRead.run;
      afterRead.run = null;
      if (hook !== null) await hook();
      const gate = afterRead.barrier;
      if (gate !== null) {
        gate.arrived += 1;
        if (gate.arrived >= gate.parties) gate.release();
        await gate.wait;
      }
      return snapshot;
    },
  };
  service = createConfigCheckpointService({
    configurations: createConfigRepository(db.prisma),
    checkpoints: checkpointRepository,
    masterRevert: createMasterRevertRepository(db.prisma),
    snapshots: snapshotRepository,
    nameAutomaticCheckpoint: automaticCheckpointName,
    masters: db.masterRepository,
    stepUp: { verifyStepUp: () => Promise.resolve() },
    transactions: db.transactions,
    audit: db.audit,
    cache: createConfigVersionCache(),
  });
  const id = await insertPersonAsOwner(db, 'Save List Admin', 'ADMIN');
  admin = { user: { id, name: 'Invented Save List Admin', role: 'ADMIN' }, requestId: 'req-0000c32a' };
  latestVersionId = db.configVersionId;
}, 120_000);

beforeEach(() => {
  afterRead.run = null;
  afterRead.barrier = null;
});

afterAll(async () => {
  await db.close();
});

describe('AC-C32-1 and AC-C32-3: a save holds the configuration and the master data, and writes no version', () => {
  it('stores the checkpoint with the master snapshot of today, made through upsertMasterSnapshot, and no configuration version and no audit entry', async () => {
    await changeMasterData();
    const versions = await count('config_versions');
    const entries = await count('audit_log');
    const saved = await service.saveCheckpoint(admin, { name: uniqueName('first') });
    const stored = await snapshotOf(saved.id);
    const today = await snapshotRepository.readMasterSnapshot();
    expect(stored.content_hash).toBe(hashMasterSnapshot(today));
    expect(stored.created_by).toBe(admin.user.id);
    expect(saved).toMatchObject({ kind: 'MANUAL', scope: 'configuration-and-masters', current: true, protected: false, versionNumber: 1 });
    expect(await count('config_versions')).toBe(versions);
    expect(await count('audit_log')).toBe(entries);
    const row = (await db.owner.query<{ snapshot: unknown }>('SELECT snapshot FROM master_snapshots WHERE id = $1::uuid', [defined(stored.master_snapshot_id)])).rows[0];
    expect(row?.snapshot).toEqual(today);
  });

  it('a master save writes no snapshot, no checkpoint and no version (NFR-010: the master save is not slowed by CR-03)', async () => {
    const before = { snapshots: await count('master_snapshots'), checkpoints: await count('config_checkpoints'), versions: await count('config_versions') };
    await changeMasterData();
    await db.owner.query("INSERT INTO treatments (name) VALUES ('Invented save-list treatment')");
    expect({ snapshots: await count('master_snapshots'), checkpoints: await count('config_checkpoints'), versions: await count('config_versions') }).toEqual(before);
  });
});

describe('AC-C32-4: the same-state warning, over real hashes', () => {
  it('refuses a second save of the same state with sameAs, writes nothing, and saves with the confirmation sharing the one snapshot', async () => {
    await changeMasterData();
    const first = await service.saveCheckpoint(admin, { name: uniqueName('state a') });
    const before = { snapshots: await count('master_snapshots'), checkpoints: await count('config_checkpoints') };
    await expect(service.saveCheckpoint(admin, { name: uniqueName('state a again') })).rejects.toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_SAME_STATE', sameAs: { id: first.id, name: first.name } });
    expect({ snapshots: await count('master_snapshots'), checkpoints: await count('config_checkpoints') }).toEqual(before);
    const second = await service.saveCheckpoint(admin, { name: uniqueName('state a confirmed'), confirmSameState: true });
    expect(await count('master_snapshots')).toBe(before.snapshots);
    expect((await snapshotOf(second.id)).master_snapshot_id).toBe((await snapshotOf(first.id)).master_snapshot_id);
  });

  it('does not warn after a master change, and warns again when the change is undone', async () => {
    const original = await service.saveCheckpoint(admin, { name: uniqueName('before rate'), confirmSameState: true });
    await db.owner.query("UPDATE exchange_rates SET inr_value = inr_value + 1 WHERE currency = 'EUR'");
    await expect(service.saveCheckpoint(admin, { name: uniqueName('after rate') })).resolves.toMatchObject({ current: true });
    await db.owner.query("UPDATE exchange_rates SET inr_value = inr_value - 1 WHERE currency = 'EUR'");
    await expect(service.saveCheckpoint(admin, { name: uniqueName('rate back') })).rejects.toMatchObject({ code: 'CHECKPOINT_SAME_STATE', sameAs: { id: original.id } });
  });

  it('still knows a state after a material was added and deleted since (ADR-022 Addendum 4 point 1): T is Current in the list, and a save is 409 CHECKPOINT_SAME_STATE naming T', async () => {
    const saved = await service.saveCheckpoint(admin, { name: uniqueName('before material'), confirmSameState: true });
    counter += 1;
    const materialName = `Invented added then deleted ${String(counter)}`;
    await db.owner.query('INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ($1, $1, 5, 7.2, 0.4)', [materialName]);
    // While the material is live the state is another one: T is not Current.
    expect((await service.listCheckpoints(admin)).checkpoints.find((row) => row.id === saved.id)).toMatchObject({ current: false });
    await db.owner.query('UPDATE materials SET deleted_at = now() WHERE material_in_drawing = $1', [materialName]);
    expect((await service.listCheckpoints(admin)).checkpoints.find((row) => row.id === saved.id)).toMatchObject({ current: true });
    await expect(service.saveCheckpoint(admin, { name: uniqueName('after the deleted material') })).rejects.toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_SAME_STATE', sameAs: { id: saved.id, name: saved.name } });
  });
});

describe('AC-C32-2: the list, with the server\'s Current and protected', () => {
  it('marks Current exactly the rows that hold today\'s state on the latest version, newest first, and no configuration only row, with protected only for the seed row', async () => {
    await changeMasterData();
    const older = await service.saveCheckpoint(admin, { name: uniqueName('listed older') });
    await changeMasterData();
    const current = await service.saveCheckpoint(admin, { name: uniqueName('listed current') });
    // A row from before CR-03 (no snapshot) on the latest version, and the original checkpoint (saved by nobody).
    const old = await db.owner.query<{ id: string }>("INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id::text", [uniqueName('listed old'), latestVersionId, admin.user.id]);
    const seed = await db.owner.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, NULL) RETURNING id::text', [uniqueName('listed seed'), latestVersionId]);
    const { checkpoints } = await service.listCheckpoints(admin);
    const byId = new Map(checkpoints.map((row) => [row.id, row]));
    expect(byId.get(current.id)).toMatchObject({ current: true, scope: 'configuration-and-masters', protected: false });
    expect(byId.get(older.id)).toMatchObject({ current: false, scope: 'configuration-and-masters' });
    expect(byId.get(defined(old.rows[0]).id)).toMatchObject({ current: false, scope: 'configuration-only', protected: false });
    expect(byId.get(defined(seed.rows[0]).id)).toMatchObject({ current: false, scope: 'configuration-only', protected: true });
    const times = checkpoints.map((row) => row.savedAt);
    expect([...times].sort().reverse()).toEqual(times);
    expect(checkpoints.every((row) => !('contentHash' in row))).toBe(true);
  });

  it('is decided by the one function the same-state check uses', async () => {
    const hash = hashMasterSnapshot(await snapshotRepository.readMasterSnapshot());
    const rows = await checkpointRepository.listCheckpoints();
    const matching = rows.filter((row) => isCurrentCheckpoint(row, latestVersionId, hash));
    expect(matching.length).toBeGreaterThan(0);
    const { checkpoints } = await service.listCheckpoints(admin);
    expect(checkpoints.filter((row) => row.current).map((row) => row.id).sort()).toEqual(matching.map((row) => row.id).sort());
  });
});

describe('AC-C32-5: a hidden checkpoint is in no read but the name check, one test for each repository method', () => {
  let hiddenId = '';
  let hiddenName = '';

  beforeAll(async () => {
    await changeMasterData();
    hiddenName = uniqueName('to hide');
    hiddenId = (await service.saveCheckpoint(admin, { name: hiddenName })).id;
    await hide(hiddenId);
  });

  it('listCheckpoints leaves it out', async () => {
    expect((await checkpointRepository.listCheckpoints()).map((row) => row.id)).not.toContain(hiddenId);
    expect((await service.listCheckpoints(admin)).checkpoints.map((row) => row.id)).not.toContain(hiddenId);
  });

  it('findNameOfVersion (the revert lookup) does not name it', async () => {
    const version = (await db.owner.query<{ id: string }>("INSERT INTO config_versions (number, snapshot, reason) VALUES (2, '{\"invented\": true}'::jsonb, 'Invented hidden-lookup version') RETURNING id::text")).rows[0];
    const versionId = defined(version).id;
    const only = (await db.owner.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id::text', [uniqueName('lookup'), versionId, admin.user.id])).rows[0];
    expect(await checkpointRepository.findNameOfVersion(versionId)).not.toBeNull();
    await hide(defined(only).id);
    expect(await checkpointRepository.findNameOfVersion(versionId)).toBeNull();
  });

  it('is never Current and never the checkpoint of the same-state warning', async () => {
    // Its state is today's: were it visible, a save would be refused with sameAs naming it.
    const saved = await service.saveCheckpoint(admin, { name: uniqueName('after the hidden one') });
    expect(saved.current).toBe(true);
    const { checkpoints } = await service.listCheckpoints(admin);
    expect(checkpoints.some((row) => row.id === hiddenId)).toBe(false);
  });

  it('holds its name (DL-959): a save of it in any letter case is 409 where deleted with the delivery lead\'s sentence, and no snapshot or checkpoint row is written', async () => {
    await changeMasterData();
    const snapshots = await count('master_snapshots');
    const checkpoints = await count('config_checkpoints');
    for (const name of [hiddenName, hiddenName.toUpperCase(), `  ${hiddenName.toLowerCase()}  `]) {
      await expect(service.saveCheckpoint(admin, { name, confirmSameState: true })).rejects.toMatchObject({
        httpStatus: 409,
        code: 'CHECKPOINT_NAME_TAKEN',
        where: 'deleted',
        message: 'A checkpoint with this name is in Deleted checkpoints.',
      });
    }
    expect(await count('master_snapshots')).toBe(snapshots);
    expect(await count('config_checkpoints')).toBe(checkpoints);
  });

  it('findNameHolder tells the place of a name and nothing of the row: deleted, listed (in any letter case) or nobody', async () => {
    const listedName = uniqueName('holder listed');
    await service.saveCheckpoint(admin, { name: listedName, confirmSameState: true });
    expect(await checkpointRepository.findNameHolder(hiddenName)).toBe('deleted');
    expect(await checkpointRepository.findNameHolder(hiddenName.toUpperCase())).toBe('deleted');
    expect(await checkpointRepository.findNameHolder(listedName.toUpperCase())).toBe('listed');
    expect(await checkpointRepository.findNameHolder(uniqueName('holder nobody'))).toBeNull();
  });

  it('findHeldNamePositions answers for a whole list in one statement: the positions of the names a checkpoint holds, listed or deleted, in any letter case, and none for a list nobody holds (AQP-671 A1)', async () => {
    const listedName = uniqueName('held positions listed');
    await service.saveCheckpoint(admin, { name: listedName, confirmSameState: true });
    const names = [uniqueName('held positions free one'), hiddenName.toUpperCase(), uniqueName('held positions free two'), listedName.toLowerCase(), `  ${listedName}  `.trim()];
    expect(await db.transactions.run((tx) => checkpointRepository.findHeldNamePositions(names, tx))).toEqual([1, 3, 4]);
    expect(await db.transactions.run((tx) => checkpointRepository.findHeldNamePositions([uniqueName('held positions nobody')], tx))).toEqual([]);
    expect(await db.transactions.run((tx) => checkpointRepository.findHeldNamePositions([], tx))).toEqual([]);
  });

  it('a hidden row\'s hidden_by is never in a row the repository returns', async () => {
    for (const row of await checkpointRepository.listCheckpoints()) expect(Object.keys(row)).not.toContain('hiddenBy');
  });
});

describe('AC-C32-6 and DL-959: a name is unique across listed and deleted rows under concurrency', () => {
  it('save versus hide: the name stays taken whichever commits first, and an insert that waited on the uncommitted hide is refused as null', async () => {
    await changeMasterData();
    const name = uniqueName('save versus hide');
    const hidden = (await service.saveCheckpoint(admin, { name })).id;
    const snapshotId = defined((await snapshotOf(hidden)).master_snapshot_id);
    await hide(hidden, { commit: false });
    // The repository insert is the backstop: it waits on the uncommitted hide of the row that holds the name (ON CONFLICT against the full index) and, once the hide commits, still finds the name taken: a hide frees nothing.
    const waiting = db.transactions.run((tx) => checkpointRepository.insertCheckpoint({ name: name.toUpperCase(), createdBy: admin.user.id, versionId: latestVersionId, masterSnapshotId: snapshotId }, tx));
    await new Promise((resolve) => setTimeout(resolve, 300));
    await db.runtime.query('COMMIT');
    expect(await waiting).toBeNull();
    // The service answers the same, and says the name is now in Deleted checkpoints.
    await expect(service.saveCheckpoint(admin, { name: name.toUpperCase(), confirmSameState: true })).rejects.toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', where: 'deleted' });
  });

  it('ON CONFLICT DO NOTHING is the backstop: a name another request stored first is refused as null, and nothing else is stored', async () => {
    await changeMasterData();
    const name = uniqueName('backstop');
    const snapshotId = defined((await snapshotOf((await service.saveCheckpoint(admin, { name: uniqueName('backstop seed') })).id)).master_snapshot_id);
    const rows = await count('config_checkpoints');
    await db.runtime.query('BEGIN');
    await db.runtime.query('INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id) VALUES ($1, $2::uuid, $3::uuid, $4::uuid)', [name, latestVersionId, admin.user.id, snapshotId]);
    const waiting = db.transactions.run((tx) => checkpointRepository.insertCheckpoint({ name: name.toUpperCase(), createdBy: admin.user.id, versionId: latestVersionId, masterSnapshotId: snapshotId }, tx));
    await new Promise((resolve) => setTimeout(resolve, 300));
    await db.runtime.query('COMMIT');
    expect(await waiting).toBeNull();
    // Only the row the other request stored.
    expect(await count('config_checkpoints')).toBe(rows + 1);
  });

  it('a refused save whose new snapshot was already written rolls the snapshot back (C7 (ii))', async () => {
    await changeMasterData();
    const name = uniqueName('rollback');
    await service.saveCheckpoint(admin, { name });
    // A state the portal has not stored yet, and a checkpoint list that does not show the taken name (as a list read before another save committed would not): the service gets as far as the snapshot write, and the unique index refuses.
    await changeMasterData();
    const before = await count('master_snapshots');
    const blind = createConfigCheckpointService({
      configurations: createConfigRepository(db.prisma),
      checkpoints: { ...checkpointRepository, findNameHolder: () => Promise.resolve(null), listCheckpoints: () => Promise.resolve([]) },
      masterRevert: createMasterRevertRepository(db.prisma),
      snapshots: snapshotRepository,
      nameAutomaticCheckpoint: automaticCheckpointName,
      masters: db.masterRepository,
      stepUp: { verifyStepUp: () => Promise.resolve() },
      transactions: db.transactions,
      audit: db.audit,
      cache: createConfigVersionCache(),
    });
    await expect(blind.saveCheckpoint(admin, { name: name.toUpperCase() })).rejects.toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', where: 'listed' });
    expect(await count('master_snapshots')).toBe(before);
  });

  it('two saves racing for one name give one 201 and one 409 CHECKPOINT_NAME_TAKEN, and one stored row', async () => {
    await changeMasterData();
    const name = uniqueName('race');
    const rows = await count('config_checkpoints');
    const outcomes = await Promise.allSettled([service.saveCheckpoint(admin, { name }), service.saveCheckpoint(admin, { name })]);
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    const refused = outcomes.find((outcome): outcome is PromiseRejectedResult => outcome.status === 'rejected');
    expect(refused?.reason).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', where: 'listed' });
    expect(await count('config_checkpoints')).toBe(rows + 1);
  });

  it('two saves of one new state under different names, both past the same-state check, store one snapshot and at least one checkpoint (a second may be refused as the same state after its retry)', async () => {
    await changeMasterData();
    const snapshots = await count('master_snapshots');
    let release: () => void = () => undefined;
    afterRead.barrier = { parties: 2, arrived: 0, release: () => release(), wait: new Promise<void>((resolve) => void (release = resolve)) };
    const outcomes = await Promise.allSettled([service.saveCheckpoint(admin, { name: uniqueName('twin left') }), service.saveCheckpoint(admin, { name: uniqueName('twin right') })]);
    afterRead.barrier = null;
    expect(outcomes.some((outcome) => outcome.status === 'fulfilled')).toBe(true);
    for (const outcome of outcomes) if (outcome.status === 'rejected') expect(outcome.reason).toMatchObject({ code: 'CHECKPOINT_SAME_STATE' });
    expect(await count('master_snapshots')).toBe(snapshots + 1);
  });
});

describe('the one retry of a save, against PostgreSQL (C7)', () => {
  it('runs the whole transaction again when another request stored the same new state after this one began (40001), and stores one checkpoint and one snapshot', async () => {
    await changeMasterData();
    const name = uniqueName('serialization retry');
    const snapshots = await count('master_snapshots');
    const checkpoints = await count('config_checkpoints');
    const readsBefore = afterRead.reads;
    afterRead.run = async () => {
      // Another save of this very state commits its snapshot while this save's transaction is open: invisible to it, and in the way of its insert.
      const today = await realRead();
      await db.owner.query("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, $2::jsonb, $3::uuid) ON CONFLICT (content_hash) DO NOTHING", [hashMasterSnapshot(today), JSON.stringify(today), admin.user.id]);
    };
    const saved = await service.saveCheckpoint(admin, { name });
    expect(saved).toMatchObject({ name, current: true });
    // The first run read, hit the snapshot another request stored (40001), and the second run read again and found it.
    expect(afterRead.reads - readsBefore).toBe(2);
    expect(await count('config_checkpoints')).toBe(checkpoints + 1);
    expect(await count('master_snapshots')).toBe(snapshots + 1);
  });
});

/** The builder without the hook, for the test above. */
async function realRead() {
  return createMasterSnapshotRepository(db.prisma).readMasterSnapshot();
}
