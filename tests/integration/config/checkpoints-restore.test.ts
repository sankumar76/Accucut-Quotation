import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { documentsEqual } from '@/lib/config/revert';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createDeletedCheckpointRepository, type DeletedCheckpointRepository } from '@/server/repositories/deleted-checkpoint-repository';
import { createMasterSnapshotRepository, type MasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import type { TransactionRunner } from '@/server/repositories/transaction';
import type { AuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigStructureService, type ConfigStructureService } from '@/server/services/config-structure-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createDeletedCheckpointService, type DeletedCheckpointService } from '@/server/services/deleted-checkpoint-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher, insertUser } from '../../support/builders/user';
import { type CalculationDatabase, openCalculationDatabase } from '../../support/calculation-database';
import { defined } from '../../support/defined';
import { inputAfterAx } from '../../support/insert-specs';
import { revertDependenciesOver } from '../../support/revert-dependencies';
import { seedFieldAt } from '../../support/seed-config';

/**
 * CR-03 C3-8 (AQP-678), AC-C38-1 to AC-C38-4 and AC-C38-7 against real PostgreSQL in a throwaway database, as the runtime role, through the real services and repositories, with the real step-up service and its real
 * throttle: the list of the deleted checkpoints (newest deleted first, `matchesCurrent` over real hashes, a configuration only row never matching, no `nameInUse`); a restore that brings the row back exactly as
 * it was (every column but the two hide columns unchanged, the audit entry written before the one-row un-hide, and the guard of C3-1 refusing an un-hide without it); a revert to a restored checkpoint that equals the
 * revert to a twin that was never deleted; a name with capital letters that is never refused; the order of the checks (a refusal before the password costs no try); faults between and after the entry and the update; the
 * interleavings (e) restore against a permanent delete in both orders, (f) two restores and (i) restore against a hide; and the timed run with 100 deleted checkpoints. Every name and password is invented.
 */

let db: CalculationDatabase;
let service: DeletedCheckpointService;
let checkpoints: ConfigCheckpointService;
let structure: ConfigStructureService;
let deleted: DeletedCheckpointRepository;
let snapshots: MasterSnapshotRepository;
let admin: ConfigEditCaller;
let counter = 0;
const extra: Client[] = [];

const RIGHT = 'Tn4#vLm8@Qz-right';
const WRONG = 'Not-the-right-1!';
const uniqueName = (label: string): string => `Invented ${label} ${String((counter += 1))}`;
const configurations = () => createConfigRepository(db.prisma);

function stepUp() {
  return createStepUpService({ users: db.users, throttles: db.throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
}

function build(over: { deleted?: DeletedCheckpointRepository; audit?: AuditService; snapshots?: MasterSnapshotRepository; transactions?: TransactionRunner } = {}): DeletedCheckpointService {
  return createDeletedCheckpointService({
    deleted: over.deleted ?? deleted,
    configurations: configurations(),
    snapshots: over.snapshots ?? snapshots,
    stepUp: stepUp(),
    transactions: over.transactions ?? db.transactions,
    audit: over.audit ?? db.audit,
  });
}

/** A second connection as the runtime role, for the interleavings (the first is `db.runtime`). */
async function connection(): Promise<Client> {
  const client = new Client({ connectionString: db.database.runtimeUrl });
  await client.connect();
  extra.push(client);
  return client;
}

/** A gate: `wait` resolves when `release` is called. */
function gate(): { wait: Promise<void>; release: () => void } {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

/** An audit service that holds its caller at `record` until the gate opens: the restore's row lock is held meanwhile (the lock is its first statement). */
function gatedAudit(held: Promise<void>, arrived: () => void): AuditService {
  return {
    ...db.audit,
    async record(tx, entry) {
      arrived();
      await held;
      return db.audit.record(tx, entry);
    },
  };
}

const count = async (event: string, objectId?: string): Promise<number> =>
  Number((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM audit_log WHERE event = $1 AND ($2::uuid IS NULL OR object_id = $2::uuid)', [event, objectId ?? null])).rows[0]?.n);

const rowOf = async (id: string): Promise<Record<string, unknown> | undefined> =>
  (await db.owner.query<{ row: Record<string, unknown> }>('SELECT to_jsonb(c) - \'hidden_at\' - \'hidden_by\' AS row FROM config_checkpoints c WHERE id = $1::uuid', [id])).rows[0]?.row;
const hiddenAt = async (id: string): Promise<string | null | undefined> => (await db.owner.query<{ h: string | null }>('SELECT hidden_at::text AS h FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]?.h;

/** Hides a checkpoint the way the runtime role does: the audit entry first, then the one-row update, in one transaction. */
async function hide(id: string, client: Client = db.runtime, options: { commit: boolean } = { commit: true }): Promise<void> {
  await client.query('BEGIN');
  await client.query(
    `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
     VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_hidden', 'config_checkpoint', $2::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0d')`,
    [admin.user.id, id],
  );
  await client.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin.user.id]);
  if (options.commit) await client.query('COMMIT');
}

/** Saves a checkpoint of today's state (the same-state warning is confirmed) and returns its ID. */
async function save(name: string): Promise<string> {
  return (await checkpoints.saveCheckpoint(admin, { name, confirmSameState: true })).id;
}
async function savedAndDeleted(label: string): Promise<{ id: string; name: string }> {
  const name = uniqueName(label);
  const id = await save(name);
  await hide(id);
  return { id, name };
}

async function changeMasterData(): Promise<void> {
  await db.owner.query("UPDATE exchange_rates SET inr_value = inr_value + 0.5 WHERE currency = 'USD'");
}

const rejection = async (promise: Promise<unknown>): Promise<Error & { code?: string; httpStatus?: number }> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error('Expected a refusal.');
};

beforeAll(async () => {
  db = await openCalculationDatabase();
  deleted = createDeletedCheckpointRepository(db.prisma);
  snapshots = createMasterSnapshotRepository(db.prisma);
  checkpoints = createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: createConfigCheckpointRepository(db.prisma),
    ...revertDependenciesOver(db.prisma),
    snapshots,
    masters: db.masterRepository,
    stepUp: stepUp(),
    transactions: db.transactions,
    audit: db.audit,
    cache: createConfigVersionCache(),
  });
  structure = createConfigStructureService({ configurations: configurations(), masters: db.masterRepository, stepUp: stepUp(), transactions: db.transactions, audit: db.audit, cache: createConfigVersionCache() });
  service = build();
  const { id } = await insertUser(db.users, createTestHasher(), { email: 'restore@example.test', name: 'Invented Restore Admin', role: 'ADMIN', password: RIGHT });
  admin = { user: { id, name: 'Invented Restore Admin', role: 'ADMIN' }, requestId: 'req-0000c38a' };
}, 120_000);

afterAll(async () => {
  await Promise.all(extra.map((client) => client.end()));
  await db.close();
});

describe('AC-C38-1: the list of the deleted checkpoints', () => {
  it('is empty before anything is deleted', async () => {
    expect(await service.listDeletedCheckpoints(admin)).toEqual({ checkpoints: [] });
  });

  it('holds a deleted checkpoint with its saver and deleter, newest deleted first, and a listed one is not in it', async () => {
    const first = await savedAndDeleted('first deleted');
    await new Promise((resolve) => setTimeout(resolve, 20));
    const second = await savedAndDeleted('second deleted');
    const listed = await save(uniqueName('still listed'));
    const { checkpoints: rows } = await service.listDeletedCheckpoints(admin);
    const ids = rows.map((row) => row.id);
    expect(ids.indexOf(second.id)).toBeLessThan(ids.indexOf(first.id));
    expect(ids).not.toContain(listed);
    const mine = defined(rows.find((row) => row.id === first.id));
    expect(Object.keys(mine).sort()).toEqual(['deletedAt', 'deletedBy', 'id', 'kind', 'matchesCurrent', 'name', 'savedAt', 'savedBy', 'scope', 'versionNumber']);
    expect(mine).toMatchObject({ name: first.name, deletedBy: 'Invented Restore Admin', savedBy: 'Invented Restore Admin', kind: 'MANUAL', scope: 'configuration-and-masters', versionNumber: 1 });
    expect(Number.isNaN(Date.parse(mine.deletedAt))).toBe(false);
  });

  it('judges matchesCurrent over the real hashes with the function of the main list, and a configuration only checkpoint never matches', async () => {
    const current = await savedAndDeleted('matches now');
    const only = (await db.owner.query<{ id: string }>("INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id::text", [uniqueName('config only'), db.configVersionId, admin.user.id])).rows[0];
    await hide(defined(only).id);
    const read = async () => (await service.listDeletedCheckpoints(admin)).checkpoints;
    expect(defined((await read()).find((row) => row.id === current.id))).toMatchObject({ matchesCurrent: true });
    expect(defined((await read()).find((row) => row.id === defined(only).id))).toMatchObject({ matchesCurrent: false, scope: 'configuration-only' });
    await changeMasterData();
    expect(defined((await read()).find((row) => row.id === current.id))).toMatchObject({ matchesCurrent: false });
  });

  it('writes no audit entry', async () => {
    const total = async (): Promise<number> => Number((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM audit_log')).rows[0]?.n);
    const entries = await total();
    await service.listDeletedCheckpoints(admin);
    expect(await total()).toBe(entries);
  });

  it('does not list the original configuration, whose row can never be deleted', async () => {
    const original = defined((await db.owner.query<{ id: string }>("INSERT INTO config_checkpoints (name, config_version_id) VALUES ($1, $2::uuid) RETURNING id::text", [uniqueName('original stand-in'), db.configVersionId])).rows[0]).id;
    // The guard of C3-1 refuses to hide a checkpoint that no person saved, entry or not.
    await expect(hide(original).finally(() => db.runtime.query('ROLLBACK'))).rejects.toBeDefined();
    expect(await hiddenAt(original)).toBeNull();
    expect((await service.listDeletedCheckpoints(admin)).checkpoints.map((row) => row.id)).not.toContain(original);
  });
});

describe('AC-C38-2 and AC-C38-4: a restore brings the row back exactly as it was, with its one entry written first', () => {
  it('shows the checkpoint again with every column but the two hide columns unchanged, one entry, and the answer the main list gives', async () => {
    const name = uniqueName('round trip');
    const id = await save(name);
    const before = await rowOf(id);
    const listedBefore = (await checkpoints.listCheckpoints(admin)).checkpoints.find((row) => row.id === id);
    await hide(id);
    expect((await checkpoints.listCheckpoints(admin)).checkpoints.map((row) => row.id)).not.toContain(id);
    const entries = await count('config.checkpoint_restored', id);
    const answer = await service.restoreCheckpoint(admin, id, { password: RIGHT });
    expect(await hiddenAt(id)).toBeNull();
    expect(await rowOf(id)).toEqual(before);
    expect(await count('config.checkpoint_restored', id)).toBe(entries + 1);
    expect((await checkpoints.listCheckpoints(admin)).checkpoints.find((row) => row.id === id)).toEqual(listedBefore);
    expect(answer.checkpoint).toEqual(listedBefore);
    expect((await service.listDeletedCheckpoints(admin)).checkpoints.map((row) => row.id)).not.toContain(id);
  });

  it('writes the entry with the object, the kind and when it was deleted, the actor and no password or value', async () => {
    const { id, name } = await savedAndDeleted('entry words');
    const when = (await db.owner.query<{ at: string }>("SELECT to_char(hidden_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"') AS at FROM config_checkpoints WHERE id = $1::uuid", [id])).rows[0]?.at;
    await service.restoreCheckpoint(admin, id, { password: RIGHT });
    const entry = defined(
      (await db.owner.query<{ actor_id: string; object_type: string; object_label: string; before: unknown; after: unknown }>(
        "SELECT actor_id::text, object_type, object_label, before, after FROM audit_log WHERE event = 'config.checkpoint_restored' AND object_id = $1::uuid",
        [id],
      )).rows[0],
    );
    expect(entry).toMatchObject({ actor_id: admin.user.id, object_type: 'config_checkpoint', object_label: `Checkpoint "${name}"`, after: { listed: true } });
    expect(entry.before).toEqual({ kind: 'MANUAL', deletedAt: when });
    expect(JSON.stringify(entry)).not.toContain(RIGHT);
    expect(JSON.stringify(entry)).not.toMatch(/password|rate|formula|snapshot/i);
  });

  it('is refused by the guard of the database when the entry is not written first, and allowed with it (the order the service keeps)', async () => {
    const { id } = await savedAndDeleted('guard order');
    await expect(db.runtime.query('UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = $1::uuid', [id])).rejects.toBeDefined();
    expect(await hiddenAt(id)).not.toBeNull();
    await service.restoreCheckpoint(admin, id, { password: RIGHT });
    expect(await hiddenAt(id)).toBeNull();
  });

  it('can be repeated: delete, restore, delete, restore, with one entry for each restore', async () => {
    const id = await save(uniqueName('twice'));
    await hide(id);
    await service.restoreCheckpoint(admin, id, { password: RIGHT });
    await hide(id);
    await service.restoreCheckpoint(admin, id, { password: RIGHT });
    expect(await hiddenAt(id)).toBeNull();
    expect(await count('config.checkpoint_restored', id)).toBe(2);
  });

  it('restores a name with capital letters unchanged, and never refuses it for its name', async () => {
    const id = await save('MiXeD Case NAME 2026');
    await hide(id);
    const answer = await service.restoreCheckpoint(admin, id, { password: RIGHT });
    expect(answer.checkpoint.name).toBe('MiXeD Case NAME 2026');
    expect((await rowOf(id))?.['name']).toBe('MiXeD Case NAME 2026');
  });

  it('restores a configuration only checkpoint as configuration only, and never as Current', async () => {
    const only = defined((await db.owner.query<{ id: string }>("INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id::text", [uniqueName('config only restore'), db.configVersionId, admin.user.id])).rows[0]).id;
    await hide(only);
    const answer = await service.restoreCheckpoint(admin, only, { password: RIGHT });
    expect(answer.checkpoint).toMatchObject({ scope: 'configuration-only', current: false });
  });

  it('changes no configuration version, no master data and no estimate', async () => {
    const id = await save(uniqueName('nothing else'));
    await hide(id);
    const tables = ['config_versions', 'exchange_rates', 'materials', 'estimates', 'master_snapshots'];
    const counts = async (): Promise<Array<string | undefined>> => {
      const found: Array<string | undefined> = [];
      // One query at a time on the one connection.
      for (const table of tables) found.push((await db.owner.query<{ n: string }>(`SELECT count(*)::text AS n FROM ${table}`)).rows[0]?.n);
      return found;
    };
    const before = await counts();
    await service.restoreCheckpoint(admin, id, { password: RIGHT });
    expect(await counts()).toEqual(before);
  });
});

describe('AC-C38-2: a revert to a restored checkpoint equals a revert to a twin that was never deleted', () => {
  it('makes a version equal to the target\'s snapshot, named for the checkpoint, either way', async () => {
    await structure.insertFields(admin, { spec: inputAfterAx({ label: 'Invented Twin Input' }), baseVersion: 1 });
    const twinName = uniqueName('twin never deleted');
    const restoredName = uniqueName('twin restored');
    const twin = await checkpoints.saveCheckpoint(admin, { name: twinName, confirmSameState: true });
    const other = await checkpoints.saveCheckpoint(admin, { name: restoredName, confirmSameState: true });
    expect(twin.versionNumber).toBe(2);
    expect(other.versionNumber).toBe(2);
    await hide(other.id);
    await service.restoreCheckpoint(admin, other.id, { password: RIGHT });
    // Move the configuration on, so each revert has something to do.
    const AL = seedFieldAt('AL');
    const edit = await import('@/server/services/config-edit-service');
    const editing = edit.createConfigEditService({ configurations: configurations(), masters: db.masterRepository, calculations: db.calculations, stepUp: stepUp(), transactions: db.transactions, audit: db.audit, cache: createConfigVersionCache() });
    const latest = async (): Promise<number> => Number(defined((await db.owner.query<{ n: number }>('SELECT max(number) AS n FROM config_versions')).rows[0]).n);
    const versionTwo = defined((await db.owner.query<{ snapshot: unknown }>('SELECT snapshot FROM config_versions WHERE number = 2')).rows[0]).snapshot;
    const reasons: string[] = [];
    for (const target of [twin, other]) {
      await editing.saveFormula(admin, AL.id, { text: `P * Cutting-Rate-per-Sec * ${String(3 + reasons.length)}`, password: RIGHT, baseVersion: await latest() });
      const base = await latest();
      const made = await checkpoints.revertToCheckpoint(admin, target.id, { password: RIGHT, baseVersion: base, baseMasterState: hashMasterSnapshot(await snapshots.readMasterSnapshot()) });
      const configuration = defined(made.configuration);
      expect(configuration.copiedFrom).toBe(2);
      const row = defined((await db.owner.query<{ snapshot: unknown; reason: string }>('SELECT snapshot, reason FROM config_versions WHERE number = $1', [configuration.version])).rows[0]);
      expect(documentsEqual(row.snapshot, versionTwo)).toBe(true);
      reasons.push(row.reason);
    }
    // A revert is by the checkpoint's own ID (CR-03), so each revert is named for its own target, and the sentence is the same shape for a twin and a restored one.
    expect(reasons[0]).toBe(`Reverted to checkpoint "${twinName}" (version 2)`);
    expect(reasons[1]).toBe(`Reverted to checkpoint "${restoredName}" (version 2)`);
  });
});

describe('AC-C38-3: the order of the checks, over the real step-up service', () => {
  it('answers 404 for an unknown ID and for a listed checkpoint, before the password, and writes nothing', async () => {
    const listed = await save(uniqueName('listed for 404'));
    const entries = await count('config.checkpoint_restored');
    for (const id of ['00000000-0000-4000-8000-00000000dead', listed]) expect(await rejection(service.restoreCheckpoint(admin, id, { password: WRONG }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await count('config.checkpoint_restored')).toBe(entries);
  });

  it('answers a wrong password 422 STEP_UP_FAILED, leaves the checkpoint deleted and writes no entry', async () => {
    const { id } = await savedAndDeleted('wrong password');
    const entries = await count('config.checkpoint_restored');
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: WRONG }))).toMatchObject({ httpStatus: 422, code: 'STEP_UP_FAILED' });
    expect(await hiddenAt(id)).not.toBeNull();
    expect(await count('config.checkpoint_restored')).toBe(entries);
  });
});

describe('AC-C38-4: all or nothing, over faults between and after the entry and the update', () => {
  it('a fault between the entry and the update leaves the checkpoint deleted and no entry', async () => {
    const { id } = await savedAndDeleted('fault between');
    const failing = build({ deleted: { ...deleted, restoreCheckpoint: () => Promise.reject(new Error('invented fault between')) } });
    expect(await rejection(failing.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented fault between' });
    expect(await hiddenAt(id)).not.toBeNull();
    expect(await count('config.checkpoint_restored', id)).toBe(0);
  });

  it('a fault in the read of today\'s master data comes before the lock: the checkpoint stays deleted and no entry is written', async () => {
    const { id } = await savedAndDeleted('fault read');
    const failing = build({ snapshots: { ...snapshots, readMasterSnapshot: () => Promise.reject(new Error('invented fault read')) } });
    expect(await rejection(failing.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented fault read' });
    expect(await hiddenAt(id)).not.toBeNull();
    expect(await count('config.checkpoint_restored', id)).toBe(0);
  });

  it('a fault after both the entry and the un-hide, inside the transaction, rolls both back', async () => {
    const { id } = await savedAndDeleted('fault after');
    const failing = build({
      transactions: {
        run: (work, options) =>
          db.transactions.run(async (tx) => {
            await work(tx);
            throw new Error('invented fault after both');
          }, options),
      },
    });
    expect(await rejection(failing.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented fault after both' });
    expect(await hiddenAt(id)).not.toBeNull();
    expect(await count('config.checkpoint_restored', id)).toBe(0);
  });

  it('a row restored and committed on another connection between the look-up and the lock is 404, with no new entry: the lock reads only deleted rows (QLT-05)', async () => {
    const { id } = await savedAndDeleted('restored meanwhile');
    const racing = build({
      deleted: {
        ...deleted,
        findDeleted: async (checkpointId, tx) => {
          const found = await deleted.findDeleted(checkpointId, tx);
          await service.restoreCheckpoint(admin, checkpointId, { password: RIGHT });
          return found;
        },
      },
    });
    expect(await rejection(racing.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await hiddenAt(id)).toBeNull();
    // Only the first restore wrote an entry.
    expect(await count('config.checkpoint_restored', id)).toBe(1);
  });

  it('an audit entry that cannot be written leaves the checkpoint deleted', async () => {
    const { id } = await savedAndDeleted('fault entry');
    const failing = build({ audit: { ...db.audit, record: () => Promise.reject(new Error('invented audit fault')) } });
    expect(await rejection(failing.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented audit fault' });
    expect(await hiddenAt(id)).not.toBeNull();
  });

  it('an un-hide that changes no row is a fault of ours, and the entry goes with it', async () => {
    const { id } = await savedAndDeleted('count zero');
    const failing = build({ deleted: { ...deleted, restoreCheckpoint: () => Promise.resolve(0) } });
    const fault = await rejection(failing.restoreCheckpoint(admin, id, { password: RIGHT }));
    expect(fault.httpStatus).toBeUndefined();
    expect(await count('config.checkpoint_restored', id)).toBe(0);
    expect(await hiddenAt(id)).not.toBeNull();
  });
});

describe('AC-C38-7: the interleavings (e), (f) and (i), with a second connection', () => {
  /** Runs the permanent delete as the service would (the entry, then the function) and answers `purged`, or the SQLSTATE that refused it: a test asserts which, not only that it failed (QLT-04). */
  async function purgeAttempt(client: Client, id: string): Promise<string> {
    await client.query('BEGIN');
    try {
      await client.query(
        `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
         VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_deleted', 'config_checkpoint', $2::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0e')`,
        [admin.user.id, id],
      );
      await client.query('SELECT public.purge_hidden_checkpoint($1::uuid)', [id]);
      await client.query('COMMIT');
      return 'purged';
    } catch (error) {
      await client.query('ROLLBACK');
      return error instanceof Error && 'code' in error && typeof error.code === 'string' ? error.code : 'no code';
    }
  }

  it('(e) a permanent delete holds the row first: the restore is 409 CHECKPOINT_BUSY, nothing waits, and after the delete commits it is 404', async () => {
    const { id } = await savedAndDeleted('purge first');
    const purging = await connection();
    await purging.query('BEGIN');
    await purging.query(
      `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
       VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_deleted', 'config_checkpoint', $2::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0f')`,
      [admin.user.id, id],
    );
    await purging.query('SELECT public.purge_hidden_checkpoint($1::uuid)', [id]);
    const started = Date.now();
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    expect(Date.now() - started).toBeLessThan(5_000);
    await purging.query('COMMIT');
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await count('config.checkpoint_restored', id)).toBe(0);
  });

  it('(e) a restore holds the row first: the permanent delete is refused, and after the restore commits it is refused too, because the checkpoint is listed', async () => {
    const { id } = await savedAndDeleted('restore first');
    const held = gate();
    const reached = gate();
    const restoring = build({ audit: gatedAudit(held.wait, reached.release) }).restoreCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    const purging = await connection();
    // The restore holds the row: the function's delete waits for it and gives up at its own 200 ms lock_timeout (55P03). After the commit the row is listed, so no hidden checkpoint matches (P0002).
    expect(await purgeAttempt(purging, id)).toBe('55P03');
    held.release();
    await restoring;
    expect(await purgeAttempt(purging, id)).toBe('P0002');
    expect(await hiddenAt(id)).toBeNull();
    expect(await rowOf(id)).toBeDefined();
  });

  it('(f) two restores of one checkpoint: one 200 with one entry, the other 409 CHECKPOINT_BUSY, and the checkpoint is listed once', async () => {
    const { id } = await savedAndDeleted('two restores');
    const held = gate();
    const reached = gate();
    const first = build({ audit: gatedAudit(held.wait, reached.release) }).restoreCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    held.release();
    expect((await first).checkpoint.id).toBe(id);
    expect(await count('config.checkpoint_restored', id)).toBe(1);
    expect(await hiddenAt(id)).toBeNull();
    // A third one, now that the checkpoint is listed, is a 404.
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404 });
  });

  it('(i) a hide that is still open: the restore sees a listed checkpoint and is 404; once the hide commits, the restore works', async () => {
    const id = await save(uniqueName('hide open'));
    const hiding = await connection();
    await hide(id, hiding, { commit: false });
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    await hiding.query('COMMIT');
    expect((await service.restoreCheckpoint(admin, id, { password: RIGHT })).checkpoint.id).toBe(id);
  });

  it('(i) a restore that holds the row first: a hide of the same checkpoint finds it deleted, not listed, and changes nothing', async () => {
    const { id } = await savedAndDeleted('restore then hide');
    const held = gate();
    const reached = gate();
    const restoring = build({ audit: gatedAudit(held.wait, reached.release) }).restoreCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    const hiding = await connection();
    const locked = await hiding.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid AND hidden_at IS NULL FOR NO KEY UPDATE NOWAIT', [id]);
    expect(locked.rowCount).toBe(0);
    held.release();
    await restoring;
    expect(await hiddenAt(id)).toBeNull();
  });
});

describe('NFR-011: the list and the restore at the volume of the target, 100 deleted checkpoints, p95 of 1 s or less', () => {
  const P95_LIMIT_MS = 1_000;
  const SAMPLES = 20;
  const p95 = (milliseconds: number[]): number => [...milliseconds].sort((a, b) => a - b)[Math.ceil(0.95 * milliseconds.length) - 1] ?? Number.POSITIVE_INFINITY;

  it('lists 100 deleted checkpoints and restores one of them, each within the budget', async () => {
    const ids: string[] = [];
    for (let index = 0; index < 100; index += 1) {
      const id = defined((await db.owner.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id::text', [uniqueName('volume'), db.configVersionId, admin.user.id])).rows[0]).id;
      await hide(id);
      ids.push(id);
    }
    expect((await service.listDeletedCheckpoints(admin)).checkpoints.length).toBeGreaterThanOrEqual(100);
    const listing: number[] = [];
    for (let sample = 0; sample < SAMPLES; sample += 1) {
      const started = performance.now();
      await service.listDeletedCheckpoints(admin);
      listing.push(performance.now() - started);
    }
    const restoring: number[] = [];
    for (const id of ids.slice(0, SAMPLES)) {
      const started = performance.now();
      await service.restoreCheckpoint(admin, id, { password: RIGHT });
      restoring.push(performance.now() - started);
    }
    expect(p95(listing)).toBeLessThanOrEqual(P95_LIMIT_MS);
    expect(p95(restoring)).toBeLessThanOrEqual(P95_LIMIT_MS);
  }, 120_000);
});

describe('AC-C38-3: five wrong passwords in a row lock the step-up, and nothing is restored', () => {
  it('answers 429 STEP_UP_LOCKED from the sixth try, even with the right password', async () => {
    const { id } = await savedAndDeleted('lock out');
    for (let attempt = 0; attempt < 5; attempt += 1) expect(await rejection(service.restoreCheckpoint(admin, id, { password: WRONG }))).toMatchObject({ code: 'STEP_UP_FAILED' });
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 429, code: 'STEP_UP_LOCKED' });
    expect(await hiddenAt(id)).not.toBeNull();
    expect(await count('config.checkpoint_restored', id)).toBe(0);
  });
});
