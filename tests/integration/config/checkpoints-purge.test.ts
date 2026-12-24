import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { systemClock } from '@/lib/time';
import { createPasswordHasher } from '@/server/auth/password-hasher';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createDeletedCheckpointRepository, type DeletedCheckpointRepository } from '@/server/repositories/deleted-checkpoint-repository';
import { createMasterSnapshotRepository, type MasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import type { TransactionRunner } from '@/server/repositories/transaction';
import type { AuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createDeletedCheckpointService, type DeletedCheckpointService } from '@/server/services/deleted-checkpoint-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher, insertUser } from '../../support/builders/user';
import { type CalculationDatabase, openCalculationDatabase } from '../../support/calculation-database';
import { untilQueuedOnSnapshots } from '../../support/checkpoint-guard-database';
import { defined } from '../../support/defined';
import { revertDependenciesOver } from '../../support/revert-dependencies';

/**
 * CR-03 C3-9 (AQP-679), AC-C39-1 to AC-C39-3, AC-C39-5 to AC-C39-7 against real PostgreSQL in a throwaway database, as the runtime role, through the real services and repositories, with the real step-up service and its
 * real throttle (ADR-022 Addendum 2 points 2, 4.3 and 6, Addendum 3 points 4 and 7; DL-957 C6 and C12). The function itself, its guard and its privileges are `checkpoint-purge.test.ts` and
 * `checkpoint-purge-races.test.ts` (C3-1); this file proves the service path:
 *
 *   - AC-C39-1 the row goes, and its snapshot only when no checkpoint, listed or deleted, still uses it; every other table and every earlier audit row is identical (a shared and an unshared copy, both orders);
 *   - AC-C39-2 the refusals before the password (unknown, listed, the original configuration, already purged) cost no step-up try and write no entry;
 *   - AC-C39-3 one entry, written first, then the function, in one READ COMMITTED transaction; a fault between them, inside the function and after both leaves both or neither;
 *   - AC-C39-5 a purged name is free again: refused 409 `deleted` before the purge commits, saved (201, a new identity) after;
 *   - AC-C39-6 the interleavings (e) with a restore, (f) two permanent deletes, (j) cases 1, 2 and 5 against a save and against a held writer standing in for a revert (cases 3 and 4 need the revert's automatic checkpoint,
 *     C3-3a, and wait for it), (k) two purges that share a snapshot, in both orders, and (l) a save against a purge of the checkpoint holding its name;
 *   - AC-C39-7 a permanent delete at the volume of NFR-011 (100 checkpoints) is p95 1 s or less.
 *
 * The order of two sessions is fixed by `pg_locks` or by a gate, never by a sleep. Every name and password is invented.
 */

let db: CalculationDatabase;
let service: DeletedCheckpointService;
let checkpoints: ConfigCheckpointService;
let deleted: DeletedCheckpointRepository;
let snapshots: MasterSnapshotRepository;
let admin: ConfigEditCaller;
let counter = 0;
const extra: Client[] = [];
const asked = { count: 0 };

const RIGHT = 'Tn4#vLm8@Qz-right';
const WRONG = 'Not-the-right-1!';
const uniqueName = (label: string): string => `Invented ${label} ${String((counter += 1))}`;
const configurations = () => createConfigRepository(db.prisma);

function stepUp() {
  const real = createStepUpService({ users: db.users, throttles: db.throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  return {
    ...real,
    verifyStepUp: (caller: Parameters<typeof real.verifyStepUp>[0], password: string) => {
      asked.count += 1;
      return real.verifyStepUp(caller, password);
    },
  };
}

function build(over: { deleted?: DeletedCheckpointRepository; audit?: AuditService; transactions?: TransactionRunner } = {}): DeletedCheckpointService {
  return createDeletedCheckpointService({
    deleted: over.deleted ?? deleted,
    configurations: configurations(),
    snapshots,
    stepUp: stepUp(),
    transactions: over.transactions ?? db.transactions,
    audit: over.audit ?? db.audit,
  });
}

/** The save service, with its snapshot repository replaceable so a test can hold a save between its upsert and its commit. */
function buildCheckpoints(over: { snapshots?: MasterSnapshotRepository } = {}): ConfigCheckpointService {
  return createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: createConfigCheckpointRepository(db.prisma),
    ...revertDependenciesOver(db.prisma),
    snapshots: over.snapshots ?? snapshots,
    masters: db.masterRepository,
    stepUp: stepUp(),
    transactions: db.transactions,
    audit: db.audit,
    cache: createConfigVersionCache(),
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

const INVENTED_ROLLBACK = 'invented rollback';

/**
 * An audit service that holds its caller at `record` until the gate opens: the row lock of a restore or a permanent delete is held meanwhile (the lock is its first statement). With `rollback` the holder fails when the
 * gate opens instead of going on, so its transaction rolls back and the lock is let go with nothing written (QLT-03 of the review of #1205).
 */
function gatedAudit(held: Promise<void>, arrived: () => void, rollback = false): AuditService {
  return {
    ...db.audit,
    async record(tx, entry) {
      arrived();
      await held;
      if (rollback) throw new Error(INVENTED_ROLLBACK);
      return db.audit.record(tx, entry);
    },
  };
}

/**
 * A repository that holds a permanent delete **after the function ran**: its row delete and its table lock (`SHARE ROW EXCLUSIVE`) are held, uncommitted, until the gate opens. With `rollback` the holder fails when the
 * gate opens, so the row delete, the snapshot delete and the entry are all rolled back (QLT-03 of the review of #1205).
 */
function heldAfterFunction(held: Promise<void>, arrived: () => void, rollback = false): DeletedCheckpointRepository {
  return {
    ...deleted,
    async purgeCheckpoint(id, tx) {
      const outcome = await deleted.purgeCheckpoint(id, tx);
      arrived();
      await held;
      if (rollback) throw new Error(INVENTED_ROLLBACK);
      return outcome;
    },
  };
}

/** A snapshot repository that holds a save **after its upsert** (it holds `ROW EXCLUSIVE` on `master_snapshots`, and has not inserted its checkpoint) until the gate opens. */
function heldAfterUpsert(held: Promise<void>, arrived: () => void): MasterSnapshotRepository {
  return {
    ...snapshots,
    async upsertMasterSnapshot(tx, snapshot, createdBy) {
      const stored = await snapshots.upsertMasterSnapshot(tx, snapshot, createdBy);
      arrived();
      await held;
      return stored;
    },
  };
}

const count = async (event: string, objectId?: string): Promise<number> =>
  Number((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM audit_log WHERE event = $1 AND ($2::uuid IS NULL OR object_id = $2::uuid)', [event, objectId ?? null])).rows[0]?.n);
const exists = async (table: 'config_checkpoints' | 'master_snapshots', id: string): Promise<boolean> => (await db.owner.query(`SELECT 1 FROM ${table} WHERE id = $1::uuid`, [id])).rowCount === 1;
const snapshotOf = async (id: string): Promise<string> => defined((await db.owner.query<{ s: string | null }>('SELECT master_snapshot_id::text AS s FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]).s ?? '';
const hashOf = async (snapshotId: string): Promise<string> => defined((await db.owner.query<{ h: string }>('SELECT content_hash AS h FROM master_snapshots WHERE id = $1::uuid', [snapshotId])).rows[0]).h;

/** One md5 over every row of a table (as text, in a fixed order), so "identical" is a comparison and not a count. `except` leaves one checkpoint or snapshot out. */
async function fingerprint(table: string, except?: string): Promise<string> {
  const filter = except === undefined ? '' : `WHERE t.id <> '${except}'::uuid`;
  return defined((await db.owner.query<{ h: string }>(`SELECT md5(coalesce(string_agg(t::text, E'\\n' ORDER BY t::text), '')) AS h FROM ${table} t ${filter}`)).rows[0]).h;
}
const OTHER_TABLES = ['config_versions', 'exchange_rates', 'materials', 'estimates', 'calculations', 'users'] as const;
async function fingerprints(options: { exceptCheckpoint?: string; exceptSnapshot?: string } = {}): Promise<Record<string, string>> {
  const found: Record<string, string> = {};
  for (const table of OTHER_TABLES) found[table] = await fingerprint(table);
  found['config_checkpoints'] = await fingerprint('config_checkpoints', options.exceptCheckpoint);
  found['master_snapshots'] = await fingerprint('master_snapshots', options.exceptSnapshot);
  return found;
}
/** Every audit row written up to `cut`, as one md5: after a purge the same rows must give the same md5 (no earlier entry is changed or removed). */
const auditFingerprint = async (cut: Date): Promise<string> =>
  defined((await db.owner.query<{ h: string }>("SELECT md5(coalesce(string_agg(a::text, E'\\n' ORDER BY a.id), '')) AS h FROM audit_log a WHERE a.created_at <= $1", [cut])).rows[0]).h;
const databaseNow = async (): Promise<Date> => defined((await db.owner.query<{ t: Date }>('SELECT clock_timestamp() AS t')).rows[0]).t;

/** Hides a checkpoint the way the runtime role does: the audit entry first, then the one-row update, in one transaction. */
async function hide(id: string, client: Client = db.runtime): Promise<void> {
  await client.query('BEGIN');
  await client.query(
    `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
     VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_hidden', 'config_checkpoint', $2::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0d')`,
    [admin.user.id, id],
  );
  await client.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin.user.id]);
  await client.query('COMMIT');
}

/** Saves a checkpoint of today's state (the same-state warning is confirmed) and returns its ID. */
async function save(name: string, by: ConfigCheckpointService = checkpoints): Promise<string> {
  return (await by.saveCheckpoint(admin, { name, confirmSameState: true })).id;
}
async function savedAndDeleted(label: string): Promise<{ id: string; name: string }> {
  const name = uniqueName(label);
  const id = await save(name);
  await hide(id);
  return { id, name };
}

/** A state no earlier checkpoint holds: a rate moves, so a save stores a new snapshot. */
async function changeMasterData(): Promise<void> {
  await db.owner.query("UPDATE exchange_rates SET inr_value = inr_value + 0.5 WHERE currency = 'USD'");
}

/** A held writer standing in for a revert (C3-3a is not on this base): it holds `ROW EXCLUSIVE` on `master_snapshots` exactly as the revert's upsert does, optionally with an automatic checkpoint naming the snapshot. */
async function openWriter(snapshotId: string, withCheckpoint: boolean): Promise<Client> {
  const writer = await connection();
  await writer.query('BEGIN');
  // The conflict makes it a no-op, but it takes the lock whether or not it inserts (ADR-022 Addendum 2 point 2).
  await writer.query("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, '{}'::jsonb, $2::uuid) ON CONFLICT (content_hash) DO NOTHING", [await hashOf(snapshotId), admin.user.id]);
  if (withCheckpoint) {
    const version = defined((await db.owner.query<{ id: string }>('SELECT id::text AS id FROM config_versions ORDER BY number DESC LIMIT 1')).rows[0]).id;
    await writer.query("INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id, kind) VALUES ($1, $2::uuid, $3::uuid, $4::uuid, 'AUTO_BEFORE_REVERT')", [
      uniqueName('writer undo point'),
      version,
      admin.user.id,
      snapshotId,
    ]);
  }
  return writer;
}

const rejection = async (promise: Promise<unknown>): Promise<Error & { code?: string; httpStatus?: number; where?: string }> => {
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
  checkpoints = buildCheckpoints();
  service = build();
  const { id } = await insertUser(db.users, createTestHasher(), { email: 'purge@example.test', name: 'Invented Purge Admin', role: 'ADMIN', password: RIGHT });
  admin = { user: { id, name: 'Invented Purge Admin', role: 'ADMIN' }, requestId: 'req-0000c39a' };
}, 120_000);

afterAll(async () => {
  for (const client of extra) await client.query('ROLLBACK').catch(() => undefined);
  await Promise.all(extra.map((client) => client.end()));
  await db.close();
});

describe('AC-C39-1: a permanent delete removes the record, and the stored copy only when nothing else uses it', () => {
  it('an unshared copy: the row and its snapshot are gone, every other row and every earlier audit entry is identical, the answer is nothing, and no screen or request finds it', async () => {
    await changeMasterData();
    const { id, name } = await savedAndDeleted('unshared');
    const snapshotId = await snapshotOf(id);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    const before = await fingerprints({ exceptCheckpoint: id, exceptSnapshot: snapshotId });
    const cut = await databaseNow();
    const auditBefore = await auditFingerprint(cut);
    const entries = defined((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM audit_log')).rows[0]).n;

    expect(await service.purgeCheckpoint(admin, id, { password: RIGHT })).toBeUndefined();

    expect(await exists('config_checkpoints', id)).toBe(false);
    expect(await exists('master_snapshots', snapshotId)).toBe(false);
    expect(await fingerprints({ exceptCheckpoint: id, exceptSnapshot: snapshotId })).toEqual(before);
    expect(await auditFingerprint(cut)).toBe(auditBefore);
    expect(Number(defined((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM audit_log')).rows[0]).n)).toBe(Number(entries) + 1);
    // Nothing finds it: not the list, not Deleted checkpoints, not a restore, not another permanent delete.
    expect((await checkpoints.listCheckpoints(admin)).checkpoints.map((row) => row.id)).not.toContain(id);
    expect((await service.listDeletedCheckpoints(admin)).checkpoints.map((row) => row.id)).not.toContain(id);
    // One after the other: two promises made together would leave the second rejected while the first is awaited, which the runner reports as unhandled.
    for (const attempt of [() => service.restoreCheckpoint(admin, id, { password: RIGHT }), () => service.purgeCheckpoint(admin, id, { password: RIGHT })]) {
      expect(await rejection(attempt())).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    }
    // The entry names the checkpoint by its name and stays readable after it is gone.
    expect(defined((await db.owner.query<{ object_label: string }>("SELECT object_label FROM audit_log WHERE event = 'config.checkpoint_deleted' AND object_id = $1::uuid", [id])).rows[0]).object_label).toBe(`Checkpoint "${name}"`);
  });

  it.each(['first', 'second'] as const)('a shared copy: the snapshot stays while a checkpoint, listed or deleted, still uses it, and goes with the last (the %s saved is purged first)', async (firstPurged) => {
    await changeMasterData();
    const first = await savedAndDeleted('shared a');
    const second = await savedAndDeleted('shared b');
    const snapshotId = await snapshotOf(first.id);
    expect(await snapshotOf(second.id)).toBe(snapshotId);
    const [early, late] = firstPurged === 'first' ? [first, second] : [second, first];

    const before = await fingerprints({ exceptCheckpoint: early.id });
    await service.purgeCheckpoint(admin, early.id, { password: RIGHT });
    expect(await exists('config_checkpoints', early.id)).toBe(false);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    expect(await fingerprints({ exceptCheckpoint: early.id })).toEqual(before);

    await service.purgeCheckpoint(admin, late.id, { password: RIGHT });
    expect(await exists('master_snapshots', snapshotId)).toBe(false);
  });

  it('a snapshot used by a listed checkpoint stays when the deleted one that shared it is purged', async () => {
    await changeMasterData();
    const listed = await save(uniqueName('listed sharer'));
    const gone = await savedAndDeleted('deleted sharer');
    const snapshotId = await snapshotOf(listed);
    expect(await snapshotOf(gone.id)).toBe(snapshotId);
    await service.purgeCheckpoint(admin, gone.id, { password: RIGHT });
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    expect((await checkpoints.listCheckpoints(admin)).checkpoints.map((row) => row.id)).toContain(listed);
  });

  it('a configuration only checkpoint (no snapshot) is purged and leaves every snapshot as it was', async () => {
    const only = defined(
      (await db.owner.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id::text', [uniqueName('config only'), db.configVersionId, admin.user.id])).rows[0],
    ).id;
    await hide(only);
    const before = await fingerprint('master_snapshots');
    await service.purgeCheckpoint(admin, only, { password: RIGHT });
    expect(await exists('config_checkpoints', only)).toBe(false);
    expect(await fingerprint('master_snapshots')).toBe(before);
  });

  it('the function returns void, and the repository reads the call as no value: it answers exactly purged for a hidden row with its entry, and gone for an ID no hidden checkpoint has', async () => {
    const { id, name } = await savedAndDeleted('void result');
    const entry = {
      event: 'config.checkpoint_deleted' as const,
      actorId: admin.user.id,
      actorLabel: admin.user.name,
      requestId: admin.requestId,
      object: { id, label: `Checkpoint "${name}"` },
      before: { kind: 'MANUAL' as const, savedAt: new Date().toISOString(), deletedAt: new Date().toISOString() },
      after: { erased: true as const },
    };
    // One transaction per call: a PostgreSQL error inside a transaction (the function's P0002) aborts it, so a second call in the same transaction could never commit the first.
    expect(
      await db.transactions.run(async (tx) => {
        await db.audit.record(tx, entry);
        return deleted.purgeCheckpoint(id, tx);
      }),
    ).toBe('purged');
    expect(await exists('config_checkpoints', id)).toBe(false);
    expect(await count('config.checkpoint_deleted', id)).toBe(1);
    // The transaction of a `gone` is aborted inside: the caller must throw, and the service does.
    expect(await db.transactions.run((tx) => deleted.purgeCheckpoint('00000000-0000-4000-8000-00000000dead', tx))).toBe('gone');
  });
});

describe('AC-C39-2: only from Deleted checkpoints, refusals before the password', () => {
  it('answers 404 for an unknown ID, a listed checkpoint, the original configuration and one already purged, asks for no password, and writes no entry', async () => {
    const listed = await save(uniqueName('listed for 404'));
    // The original configuration is the row no person saved (`created_by` null); this database has none, so one stands in for it.
    const seed = defined((await db.owner.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id) VALUES ($1, $2::uuid) RETURNING id::text', [uniqueName('original stand-in'), db.configVersionId])).rows[0]).id;
    const purged = await savedAndDeleted('purged earlier');
    await service.purgeCheckpoint(admin, purged.id, { password: RIGHT });
    const entries = await count('config.checkpoint_deleted');
    asked.count = 0;
    for (const id of ['00000000-0000-4000-8000-00000000dead', listed, seed, purged.id]) {
      expect(await rejection(service.purgeCheckpoint(admin, id, { password: WRONG })), id).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    }
    expect(asked.count).toBe(0);
    expect(await count('config.checkpoint_deleted')).toBe(entries);
    expect(await exists('config_checkpoints', seed)).toBe(true);
    expect(await exists('config_checkpoints', listed)).toBe(true);
  });

  it('answers a wrong password 422 STEP_UP_FAILED: the checkpoint stays deleted and no entry is written', async () => {
    const { id } = await savedAndDeleted('wrong password');
    const entries = await count('config.checkpoint_deleted');
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: WRONG }))).toMatchObject({ httpStatus: 422, code: 'STEP_UP_FAILED' });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await count('config.checkpoint_deleted')).toBe(entries);
  });
});

describe('AC-C39-3: one entry, written first, then the function, in one READ COMMITTED transaction; both or neither', () => {
  it('writes one config.checkpoint_deleted entry with the kind and the two dates, the actor and the name, and no password, value or snapshot', async () => {
    const { id, name } = await savedAndDeleted('entry words');
    const dates = defined((await db.owner.query<{ saved: string; deleted: string }>("SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"') AS saved, to_char(hidden_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"') AS deleted FROM config_checkpoints WHERE id = $1::uuid", [id])).rows[0]);
    await service.purgeCheckpoint(admin, id, { password: RIGHT });
    expect(await count('config.checkpoint_deleted', id)).toBe(1);
    const entry = defined(
      (await db.owner.query<{ actor_id: string; object_type: string; object_label: string; before: unknown; after: unknown }>(
        "SELECT actor_id::text, object_type, object_label, before, after FROM audit_log WHERE event = 'config.checkpoint_deleted' AND object_id = $1::uuid",
        [id],
      )).rows[0],
    );
    expect(entry).toMatchObject({ actor_id: admin.user.id, object_type: 'config_checkpoint', object_label: `Checkpoint "${name}"`, after: { erased: true } });
    expect(entry.before).toEqual({ kind: 'MANUAL', savedAt: dates.saved, deletedAt: dates.deleted });
    expect(JSON.stringify(entry)).not.toContain(RIGHT);
    expect(JSON.stringify(entry)).not.toMatch(/password|rate|formula|snapshot/i);
  });

  it('runs in one transaction that names no isolation (READ COMMITTED), and the function refuses any other level, so a repeatable-read call removes nothing', async () => {
    const { id } = await savedAndDeleted('isolation');
    const seen: Array<string | undefined> = [];
    const spying: TransactionRunner = {
      run: (work, options) => {
        seen.push(options?.isolation);
        return db.transactions.run(work, options);
      },
    };
    await build({ transactions: spying }).purgeCheckpoint(admin, id, { password: RIGHT });
    expect(seen).toEqual([undefined]);

    const other = await savedAndDeleted('isolation refused');
    const refused = await rejection(
      db.transactions.run(
        async (tx) => {
          await db.audit.record(tx, {
            event: 'config.checkpoint_deleted',
            actorId: admin.user.id,
            actorLabel: admin.user.name,
            requestId: admin.requestId,
            object: { id: other.id, label: `Checkpoint "${other.name}"` },
            before: { kind: 'MANUAL', savedAt: new Date().toISOString(), deletedAt: new Date().toISOString() },
            after: { erased: true },
          });
          return deleted.purgeCheckpoint(other.id, tx);
        },
        { isolation: 'repeatable-read' },
      ),
    );
    expect(refused.message).toMatch(/READ COMMITTED only/);
    expect(await exists('config_checkpoints', other.id)).toBe(true);
    expect(await count('config.checkpoint_deleted', other.id)).toBe(0);
  });

  it('a fault between the entry and the function leaves the checkpoint and writes no entry', async () => {
    const { id } = await savedAndDeleted('fault between');
    const failing = build({ deleted: { ...deleted, purgeCheckpoint: () => Promise.reject(new Error('invented fault between')) } });
    expect(await rejection(failing.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented fault between' });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await count('config.checkpoint_deleted', id)).toBe(0);
  });

  it('a fault inside the function (the entry names another object, so the guard refuses the delete) leaves the checkpoint and no entry', async () => {
    const { id } = await savedAndDeleted('fault inside');
    const other = '00000000-0000-4000-8000-0000000000fa';
    const failing = build({ audit: { ...db.audit, record: (tx, entry) => db.audit.record(tx, { ...entry, object: { id: other, label: 'Checkpoint "Invented elsewhere"' } }) } });
    const fault = await rejection(failing.purgeCheckpoint(admin, id, { password: RIGHT }));
    expect(fault.httpStatus).toBeUndefined();
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await count('config.checkpoint_deleted', other)).toBe(0);
  });

  it('a fault after both the entry and the function, inside the transaction, rolls both back: never a purged checkpoint without its entry, never an entry with the checkpoint still there', async () => {
    await changeMasterData();
    const { id } = await savedAndDeleted('fault after');
    const snapshotId = await snapshotOf(id);
    const failing = build({
      transactions: {
        run: (work, options) =>
          db.transactions.run(async (tx) => {
            await work(tx);
            throw new Error('invented fault after both');
          }, options),
      },
    });
    expect(await rejection(failing.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented fault after both' });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    expect(await count('config.checkpoint_deleted', id)).toBe(0);
  });

  it('an audit entry that cannot be written stops the function from running', async () => {
    const { id } = await savedAndDeleted('fault entry');
    const failing = build({ audit: { ...db.audit, record: () => Promise.reject(new Error('invented audit fault')) } });
    expect(await rejection(failing.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ message: 'invented audit fault' });
    expect(await exists('config_checkpoints', id)).toBe(true);
  });

  it('a row restored and committed between the look-up and the lock is 404, with no deleted entry', async () => {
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
    expect(await rejection(racing.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await count('config.checkpoint_deleted', id)).toBe(0);
  });
});

describe('AC-C39-5 and (l): a purged name is free again, and a save against a purge of the checkpoint holding that name', () => {
  it('refuses the save 409 where "deleted" while the purge is open, without waiting for it; after the purge commits the same save is 201 with a new identity and time, and the audit trail tells the two apart', async () => {
    const first = await savedAndDeleted('before AUDIT');
    const held = gate();
    const reached = gate();
    const purging = build({ deleted: heldAfterFunction(held.wait, reached.release) }).purgeCheckpoint(admin, first.id, { password: RIGHT });
    await reached.wait;

    // (l), purge first: the row is deleted but not committed, so the name is still taken as the save sees it, and it never waits on the purge's row.
    const name = first.name.toLowerCase();
    const refused = await rejection(checkpoints.saveCheckpoint(admin, { name, confirmSameState: true }));
    expect(refused).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', where: 'deleted' });

    held.release();
    await purging;
    const second = await checkpoints.saveCheckpoint(admin, { name, confirmSameState: true });
    expect(second.id).not.toBe(first.id);
    expect(new Date(second.savedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
    // Two different checkpoints had the one name: the first is told by the entry of its permanent delete (its label and ID), the second is listed.
    const deletedEntry = defined((await db.owner.query<{ object_id: string; object_label: string }>("SELECT object_id::text, object_label FROM audit_log WHERE event = 'config.checkpoint_deleted' AND object_id = $1::uuid", [first.id])).rows[0]);
    expect(deletedEntry.object_label).toBe(`Checkpoint "${first.name}"`);
    expect((await checkpoints.listCheckpoints(admin)).checkpoints.map((row) => row.id)).toContain(second.id);
    expect(deletedEntry.object_id).not.toBe(second.id);
  });

  it('(l) a save whose look-up follows the commit is 201 at once: the name is free the moment the purge commits', async () => {
    const first = await savedAndDeleted('purged then saved');
    await service.purgeCheckpoint(admin, first.id, { password: RIGHT });
    const again = await checkpoints.saveCheckpoint(admin, { name: first.name.toUpperCase(), confirmSameState: true });
    expect(again.name).toBe(first.name.toUpperCase());
    expect(again.id).not.toBe(first.id);
  });
});

describe('AC-C39-6 (e) and (f): the same checkpoint at the same time', () => {
  it('(e) a permanent delete holds the row first: a restore is 409 CHECKPOINT_BUSY and waits for nothing, and after the delete commits it is 404', async () => {
    const { id } = await savedAndDeleted('purge then restore');
    const held = gate();
    const reached = gate();
    const purging = build({ audit: gatedAudit(held.wait, reached.release) }).purgeCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    const started = Date.now();
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    expect(Date.now() - started).toBeLessThan(5_000);
    held.release();
    await purging;
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await count('config.checkpoint_deleted', id)).toBe(1);
    expect(await count('config.checkpoint_restored', id)).toBe(0);
  });

  it('(e) a restore holds the row first: the permanent delete is 409 CHECKPOINT_BUSY, nothing is written, and after the restore commits it is 404 (the checkpoint is listed)', async () => {
    const { id } = await savedAndDeleted('restore then purge');
    const held = gate();
    const reached = gate();
    const restoring = build({ audit: gatedAudit(held.wait, reached.release) }).restoreCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    expect(await count('config.checkpoint_deleted', id)).toBe(0);
    held.release();
    await restoring;
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await exists('config_checkpoints', id)).toBe(true);
  });

  it('(f) two permanent deletes of one checkpoint: one 204 with one entry, the other 409 CHECKPOINT_BUSY, and a later one 404', async () => {
    const { id } = await savedAndDeleted('two purges');
    const held = gate();
    const reached = gate();
    const first = build({ audit: gatedAudit(held.wait, reached.release) }).purgeCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    held.release();
    expect(await first).toBeUndefined();
    expect(await count('config.checkpoint_deleted', id)).toBe(1);
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
  });
});

describe('AC-C39-6 (j) and (k): the snapshot lock, against a save, a held writer standing in for a revert, and another purge', () => {
  it('(j) case 1, a save first: the save holds ROW EXCLUSIVE after its upsert, the purge queues behind it, the save commits, and the purge sees the new checkpoint: the snapshot stays', async () => {
    await changeMasterData();
    const { id } = await savedAndDeleted('writer first');
    const snapshotId = await snapshotOf(id);
    const held = gate();
    const reached = gate();
    const saving = save(uniqueName('writer first save'), buildCheckpoints({ snapshots: heldAfterUpsert(held.wait, reached.release) }));
    await reached.wait;
    const purging = service.purgeCheckpoint(admin, id, { password: RIGHT });
    await untilQueuedOnSnapshots(db);
    held.release();
    const newId = await saving;
    expect(await purging).toBeUndefined();
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    expect(await snapshotOf(newId)).toBe(snapshotId);
    expect(await exists('config_checkpoints', id)).toBe(false);
  });

  it('(j) case 2, the purge first: it holds the table lock after its function, a save of the same state waits, and after the purge commits the save stores the state again under a new snapshot ID: no checkpoint is left without its copy', async () => {
    await changeMasterData();
    const { id } = await savedAndDeleted('purge first');
    const snapshotId = await snapshotOf(id);
    const held = gate();
    const reached = gate();
    const purging = build({ deleted: heldAfterFunction(held.wait, reached.release) }).purgeCheckpoint(admin, id, { password: RIGHT });
    await reached.wait;
    const saving = save(uniqueName('purge first save'));
    await untilQueuedOnSnapshots(db);
    held.release();
    await purging;
    const newId = await saving;
    expect(await exists('master_snapshots', snapshotId)).toBe(false);
    const newSnapshot = await snapshotOf(newId);
    expect(newSnapshot).not.toBe(snapshotId);
    expect(await exists('master_snapshots', newSnapshot)).toBe(true);
    expect(await hashOf(newSnapshot)).toBeDefined();
  });

  it('(j) case 5a: a held writer (a revert) stays open past 200 ms, the purge queues and gives up with 409 CHECKPOINT_BUSY and writes nothing, and a save that arrives meanwhile completes while the writer is still open (no 40P01)', async () => {
    await changeMasterData();
    const { id } = await savedAndDeleted('case 5a');
    const snapshotId = await snapshotOf(id);
    const writer = await openWriter(snapshotId, false);
    await changeMasterData();
    const started = Date.now();
    const purging = rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }));
    await untilQueuedOnSnapshots(db);
    const saving = save(uniqueName('case 5a save'));
    const busy = await purging;
    expect(busy).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    // Nothing is written: the checkpoint is still deleted, the entry went with the rolled back transaction, and the snapshot is there.
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await count('config.checkpoint_deleted', id)).toBe(0);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    // The save finishes while the writer is open: the purge's request is gone, and ROW EXCLUSIVE does not conflict with ROW EXCLUSIVE.
    const savedId = await saving;
    expect(await exists('config_checkpoints', savedId)).toBe(true);
    expect(Date.now() - started).toBeLessThan(10_000);
    await writer.query('COMMIT');
    // The checkpoint is purgeable again once the writer is done (a correct password is not a failed try).
    await service.purgeCheckpoint(admin, id, { password: RIGHT });
    expect(await exists('config_checkpoints', id)).toBe(false);
  });

  it('(j) case 5b: the held writer commits inside 200 ms with an automatic checkpoint that names the snapshot: the purge commits and the snapshot stays', async () => {
    await changeMasterData();
    const { id } = await savedAndDeleted('case 5b');
    const snapshotId = await snapshotOf(id);
    const writer = await openWriter(snapshotId, true);
    const purging = service.purgeCheckpoint(admin, id, { password: RIGHT });
    await untilQueuedOnSnapshots(db);
    await writer.query('COMMIT');
    expect(await purging).toBeUndefined();
    expect(await exists('config_checkpoints', id)).toBe(false);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
  });

  it('(j) case 5b, nothing names the snapshot: the purge commits, removes it, and a save of the same state afterwards stores it again, so no listed checkpoint is left without its stored copy', async () => {
    await changeMasterData();
    const { id } = await savedAndDeleted('case 5b bare');
    const snapshotId = await snapshotOf(id);
    const writer = await openWriter(snapshotId, false);
    const purging = service.purgeCheckpoint(admin, id, { password: RIGHT });
    await untilQueuedOnSnapshots(db);
    await writer.query('COMMIT');
    await purging;
    expect(await exists('master_snapshots', snapshotId)).toBe(false);
    const savedId = await save(uniqueName('case 5b bare save'));
    expect(await exists('master_snapshots', await snapshotOf(savedId))).toBe(true);
    const orphans = await db.owner.query('SELECT 1 FROM config_checkpoints c WHERE c.master_snapshot_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM master_snapshots s WHERE s.id = c.master_snapshot_id)');
    expect(orphans.rowCount).toBe(0);
  });

  it.each([['first'], ['second']] as const)('(k) two purges of rows that share a snapshot, the %s one held open: no orphan, the lock is ShareRowExclusiveLock, and the snapshot goes with the last', async (heldOne) => {
    await changeMasterData();
    const a = await savedAndDeleted('shared k a');
    const b = await savedAndDeleted('shared k b');
    const snapshotId = await snapshotOf(a.id);
    const [holder, waiter] = heldOne === 'first' ? [a, b] : [b, a];
    const held = gate();
    const reached = gate();
    const holding = build({ deleted: heldAfterFunction(held.wait, reached.release) }).purgeCheckpoint(admin, holder.id, { password: RIGHT });
    await reached.wait;
    const mode = await db.owner.query<{ mode: string }>("SELECT mode FROM pg_locks WHERE granted AND relation = 'public.master_snapshots'::regclass AND mode = 'ShareRowExclusiveLock'");
    expect(mode.rowCount).toBeGreaterThan(0);
    const waiting = service.purgeCheckpoint(admin, waiter.id, { password: RIGHT });
    await untilQueuedOnSnapshots(db);
    held.release();
    await holding;
    await waiting;
    expect(await exists('config_checkpoints', a.id)).toBe(false);
    expect(await exists('config_checkpoints', b.id)).toBe(false);
    expect(await exists('master_snapshots', snapshotId)).toBe(false);
  });
});

describe('AC-C39-6: a holder that rolls back, instead of committing', () => {
  const entriesOf = (event: string, id: string) => count(event, id);
  const stillDeleted = async (id: string): Promise<boolean> => (await service.listDeletedCheckpoints(admin)).checkpoints.some((row) => row.id === id);

  it('(e) a restore holds the row and rolls back: the permanent delete meanwhile is 409, the checkpoint is still deleted with no entry, and the permanent delete then succeeds with one entry', async () => {
    const { id } = await savedAndDeleted('restore rolls back');
    const held = gate();
    const reached = gate();
    const restoring = rejection(build({ audit: gatedAudit(held.wait, reached.release, true) }).restoreCheckpoint(admin, id, { password: RIGHT }));
    await reached.wait;
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    held.release();
    expect(await restoring).toMatchObject({ message: INVENTED_ROLLBACK });
    expect(await stillDeleted(id)).toBe(true);
    expect(await entriesOf('config.checkpoint_restored', id)).toBe(0);
    expect(await entriesOf('config.checkpoint_deleted', id)).toBe(0);
    expect(await service.purgeCheckpoint(admin, id, { password: RIGHT })).toBeUndefined();
    expect(await exists('config_checkpoints', id)).toBe(false);
    expect(await entriesOf('config.checkpoint_deleted', id)).toBe(1);
  });

  it('(e) a permanent delete holds the row and rolls back: the restore meanwhile is 409, nothing was deleted and no entry written, and the restore then succeeds with one entry', async () => {
    const { id } = await savedAndDeleted('purge rolls back');
    const held = gate();
    const reached = gate();
    const purging = rejection(build({ audit: gatedAudit(held.wait, reached.release, true) }).purgeCheckpoint(admin, id, { password: RIGHT }));
    await reached.wait;
    expect(await rejection(service.restoreCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    held.release();
    expect(await purging).toMatchObject({ message: INVENTED_ROLLBACK });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await entriesOf('config.checkpoint_deleted', id)).toBe(0);
    await service.restoreCheckpoint(admin, id, { password: RIGHT });
    expect(await stillDeleted(id)).toBe(false);
    expect(await entriesOf('config.checkpoint_restored', id)).toBe(1);
    expect(await entriesOf('config.checkpoint_deleted', id)).toBe(0);
  });

  it('(f) the first permanent delete rolls back while a second is refused 409: afterwards a permanent delete succeeds and writes exactly one entry', async () => {
    const { id } = await savedAndDeleted('first purge rolls back');
    const held = gate();
    const reached = gate();
    const first = rejection(build({ audit: gatedAudit(held.wait, reached.release, true) }).purgeCheckpoint(admin, id, { password: RIGHT }));
    await reached.wait;
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    held.release();
    expect(await first).toMatchObject({ message: INVENTED_ROLLBACK });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await entriesOf('config.checkpoint_deleted', id)).toBe(0);
    expect(await service.purgeCheckpoint(admin, id, { password: RIGHT })).toBeUndefined();
    expect(await exists('config_checkpoints', id)).toBe(false);
    expect(await entriesOf('config.checkpoint_deleted', id)).toBe(1);
  });

  it('(k) two purges that share a snapshot, the holder (past its function, with the table lock) rolls back: the waiter commits and the snapshot STAYS, because the holder\'s row is still there; the holder then goes and takes the copy with it (NFR-045)', async () => {
    await changeMasterData();
    const a = await savedAndDeleted('rollback k a');
    const b = await savedAndDeleted('rollback k b');
    const snapshotId = await snapshotOf(a.id);
    expect(await snapshotOf(b.id)).toBe(snapshotId);
    const held = gate();
    const reached = gate();
    const holding = rejection(build({ deleted: heldAfterFunction(held.wait, reached.release, true) }).purgeCheckpoint(admin, a.id, { password: RIGHT }));
    await reached.wait;
    const waiting = service.purgeCheckpoint(admin, b.id, { password: RIGHT });
    await untilQueuedOnSnapshots(db);
    held.release();
    expect(await holding).toMatchObject({ message: INVENTED_ROLLBACK });
    expect(await waiting).toBeUndefined();
    // The holder rolled back: its row, its entry and its place among the users of the copy are all still there, so the waiter must not have taken the copy.
    expect(await exists('config_checkpoints', a.id)).toBe(true);
    expect(await exists('config_checkpoints', b.id)).toBe(false);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    expect(await entriesOf('config.checkpoint_deleted', a.id)).toBe(0);
    expect(await entriesOf('config.checkpoint_deleted', b.id)).toBe(1);
    // No listed or deleted checkpoint is left without its copy.
    expect((await db.owner.query('SELECT 1 FROM config_checkpoints c WHERE c.master_snapshot_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM master_snapshots s WHERE s.id = c.master_snapshot_id)')).rowCount).toBe(0);
    await service.purgeCheckpoint(admin, a.id, { password: RIGHT });
    expect(await exists('master_snapshots', snapshotId)).toBe(false);
  });
});

describe('AC-C39-7 (NFR-011): a permanent delete at the volume of the target, 100 deleted checkpoints, p95 of 1 s or less, with the password at the production cost and the snapshot delete included', () => {
  const P95_LIMIT_MS = 1_000;
  const SAMPLES = 20;
  const p95 = (milliseconds: number[]): number => [...milliseconds].sort((a, b) => a - b)[Math.ceil(0.95 * milliseconds.length) - 1] ?? Number.POSITIVE_INFINITY;

  /** A stored copy of about the size of NFR-011's (25,000 rate rows, about 1.6 MB of JSON, which PostgreSQL stores out of line): the owner inserts it, since a real save of that size needs that many rows. */
  async function bigSnapshot(label: string): Promise<string> {
    return defined(
      (
        await db.owner.query<{ id: string }>(
          `INSERT INTO master_snapshots (content_hash, snapshot, created_by)
           SELECT md5($1::text || 'a') || md5($1::text || 'b'), jsonb_build_object('padding', (SELECT string_agg(md5($1::text || g::text), '') FROM generate_series(1, 50000) g)), $2::uuid
           RETURNING id::text`,
          [label, admin.user.id],
        )
      ).rows[0],
    ).id;
  }
  async function checkpointOn(snapshotId: string): Promise<string> {
    return defined(
      (await db.owner.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id) VALUES ($1, $2::uuid, $3::uuid, $4::uuid) RETURNING id::text', [uniqueName('volume'), db.configVersionId, admin.user.id, snapshotId])).rows[0],
    ).id;
  }

  it('lists 100 deleted checkpoints and deletes 20 of them permanently, each with a stored copy of its own that goes with it, each call within the budget; the 80 that share a copy keep it until the last', async () => {
    // The password is checked at the cost production uses (64 MiB, three passes), not the test hasher's: the one active Admin's stored hash is replaced for this case by one with that cost (the check reads the cost from
    // the hash), and put back after. A second Admin cannot be added: only one may be active.
    const testHash = defined((await db.owner.query<{ h: string }>('SELECT password_hash AS h FROM users WHERE id = $1::uuid', [admin.user.id])).rows[0]).h;
    await db.owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createPasswordHasher().hash(RIGHT), admin.user.id]);
    try {
      await timedRun();
    } finally {
      await db.owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [testHash, admin.user.id]);
    }
  }, 300_000);

  async function timedRun(): Promise<void> {
    const timedAdmin = admin;
    const sampled: Array<{ id: string; snapshotId: string }> = [];
    for (let index = 0; index < SAMPLES; index += 1) {
      const snapshotId = await bigSnapshot(uniqueName('sampled copy'));
      sampled.push({ id: await checkpointOn(snapshotId), snapshotId });
    }
    // 80 more rows on one shared copy: the volume of the list, and the orphan check that finds the copy still in use.
    await changeMasterData();
    const first = await save(uniqueName('volume shared first'));
    const sharedSnapshot = await snapshotOf(first);
    const shared = [first];
    for (let index = 1; index < 80; index += 1) shared.push(await checkpointOn(sharedSnapshot));
    for (const { id } of sampled) await hide(id);
    for (const id of shared) await hide(id);
    expect((await service.listDeletedCheckpoints(admin)).checkpoints.length).toBeGreaterThanOrEqual(100);

    const listing: number[] = [];
    for (let sample = 0; sample < SAMPLES; sample += 1) {
      const started = performance.now();
      await service.listDeletedCheckpoints(admin);
      listing.push(performance.now() - started);
    }
    const purging: number[] = [];
    for (const { id, snapshotId } of sampled) {
      const started = performance.now();
      await service.purgeCheckpoint(timedAdmin, id, { password: RIGHT });
      purging.push(performance.now() - started);
      // The path timed includes the snapshot delete: the copy goes with its one checkpoint.
      expect(await exists('master_snapshots', snapshotId)).toBe(false);
    }
    expect(p95(listing)).toBeLessThanOrEqual(P95_LIMIT_MS);
    expect(p95(purging)).toBeLessThanOrEqual(P95_LIMIT_MS);

    // Untimed: the shared copy stays while any of its 80 checkpoints is left, and goes with the last.
    for (const id of shared.slice(0, -1)) await service.purgeCheckpoint(admin, id, { password: RIGHT });
    expect(await exists('master_snapshots', sharedSnapshot)).toBe(true);
    await service.purgeCheckpoint(admin, defined(shared.at(-1)), { password: RIGHT });
    expect(await exists('master_snapshots', sharedSnapshot)).toBe(false);
  }
});

describe('AC-C39-4: five wrong passwords in a row lock the step-up, and nothing is deleted permanently', () => {
  it('answers 429 STEP_UP_LOCKED from the sixth try, even with the right password, and deletes nothing', async () => {
    const { id } = await savedAndDeleted('lock out');
    for (let attempt = 0; attempt < 5; attempt += 1) expect(await rejection(service.purgeCheckpoint(admin, id, { password: WRONG }))).toMatchObject({ code: 'STEP_UP_FAILED' });
    expect(await rejection(service.purgeCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 429, code: 'STEP_UP_LOCKED' });
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await count('config.checkpoint_deleted', id)).toBe(0);
  });
});
