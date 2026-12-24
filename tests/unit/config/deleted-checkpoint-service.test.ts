import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { StepUpFailed, StepUpLocked } from '@/lib/errors';
import type { AuditRepository } from '@/server/repositories/audit-repository';
import { createTransactionHandle, type TransactionOptions } from '@/server/repositories/transaction';
import { createAuditService } from '@/server/services/audit-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createDeletedCheckpointService, type DeletedCheckpointService } from '@/server/services/deleted-checkpoint-service';

import { createFakeAuditWorld } from '../../support/fake-audit';
import { createFakeCheckpointRepository, type FakeCheckpointRepository } from '../../support/fake-checkpoints';
import { createFakeConfigRepository, FAKE_CONFIG_VERSION_ID } from '../../support/fake-config';
import { createFakeDeletedCheckpointRepository, type FakeDeletedCheckpointRepository } from '../../support/fake-deleted-checkpoints';
import { createFakeMasterSnapshotRepository, inventedMasterState, type FakeMasterSnapshotRepository } from '../../support/fake-master-snapshots';

/**
 * CR-03 C3-8 (AQP-678), AC-C38-1 to AC-C38-4 and AC-C38-7 at the rules, with no database: who may list and restore (the Admin alone, checked again before anything is read), what the Deleted list holds (the one
 * `matchesCurrent` function, no `nameInUse`), the order of a Restore's checks (role, the checkpoint among the deleted ones, the password, then the transaction: a refusal costs no password try), that a Restore has
 * **no name step** (Addendum 3 point 3), and the one audit entry written before the one-row un-hide. The real table, the guard, the interleavings and the faults against a database are
 * `tests/integration/config/checkpoints-restore.test.ts`. Every name is invented.
 */

const ADMIN: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000a1', name: 'Invented Admin', role: 'ADMIN' }, requestId: 'req-0000aaaa' };
const LEAD: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000b1', name: 'Invented Lead', role: 'LEAD' }, requestId: 'req-0000bbbb' };
const ENGINEER: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000c1', name: 'Invented Engineer', role: 'ENGINEER' }, requestId: 'req-0000cccc' };
const RIGHT = 'Invented-right-password-1';

interface World {
  readonly service: DeletedCheckpointService;
  readonly checkpoints: FakeCheckpointRepository;
  readonly deleted: FakeDeletedCheckpointRepository;
  readonly snapshots: FakeMasterSnapshotRepository;
  readonly audit: ReturnType<typeof createFakeAuditWorld>;
  readonly passwords: string[];
  /** The order in which the effects of a Restore or a permanent delete happened: `entry`, `unhide`, `purge`. */
  readonly effects: string[];
  /** Every step of a Restore in the order it ran: `password`, `read` (today's master data, with no transaction), `read-in-transaction`, `lock`, `entry`, `unhide`. */
  readonly sequence: string[];
  /** The options each transaction was started with: a permanent delete's must name no isolation, so it is READ COMMITTED (DL-957 C12). */
  readonly runOptions: Array<TransactionOptions | undefined>;
  /** The next password check fails with this error. */
  stepUpFailure: Error | null;
}

function world(): World {
  const configurations = createFakeConfigRepository();
  const snapshots = createFakeMasterSnapshotRepository();
  const checkpoints = createFakeCheckpointRepository(configurations, [], snapshots.hashOf);
  const deleted = createFakeDeletedCheckpointRepository(checkpoints);
  const audit = createFakeAuditWorld();
  const effects: string[] = [];
  const sequence: string[] = [];
  const passwords: string[] = [];
  const runOptions: Array<TransactionOptions | undefined> = [];
  const auditRepository: AuditRepository = {
    ...audit.audit,
    append: (row, tx) => {
      effects.push('entry');
      sequence.push('entry');
      return audit.audit.append(row, tx);
    },
    appendMany: (rows, tx) => {
      effects.push('entry');
      sequence.push('entry');
      return audit.audit.appendMany(rows, tx);
    },
  };
  const unhide = deleted.restoreCheckpoint;
  deleted.restoreCheckpoint = (id, tx) => {
    effects.push('unhide');
    sequence.push('unhide');
    return unhide(id, tx);
  };
  const lock = deleted.lockDeletedForRestore;
  deleted.lockDeletedForRestore = (id, tx) => {
    sequence.push('lock');
    return lock(id, tx);
  };
  const purge = deleted.purgeCheckpoint;
  deleted.purgeCheckpoint = (id, tx) => {
    effects.push('purge');
    return purge(id, tx);
  };
  const state = { stepUpFailure: null as Error | null };
  const w: World = {
    service: createDeletedCheckpointService({
      deleted,
      configurations,
      snapshots: {
        readMasterSnapshot: (tx) => {
          sequence.push(tx === undefined ? 'read' : 'read-in-transaction');
          return snapshots.readMasterSnapshot(tx);
        },
      },
      stepUp: {
        verifyStepUp: (_caller, password) => {
          passwords.push(password);
          sequence.push('password');
          const failure = state.stepUpFailure;
          return failure === null ? Promise.resolve() : Promise.reject(failure);
        },
      },
      transactions: {
        run: (work, options) => {
          runOptions.push(options);
          return audit.transactions.run(work, options);
        },
      },
      audit: createAuditService({ audit: auditRepository }),
    }),
    checkpoints,
    deleted,
    snapshots,
    audit,
    passwords,
    effects,
    sequence,
    runOptions,
    get stepUpFailure() {
      return state.stepUpFailure;
    },
    set stepUpFailure(value) {
      state.stepUpFailure = value;
    },
  };
  return w;
}

interface Added {
  readonly id: string;
}

/** Stores a checkpoint of the fake world for the latest version: with the master data of `state` (or none, configuration only), as a person (`by`) or as the seed (`''`). */
async function add(w: World, name: string, options: { readonly state?: ReturnType<typeof inventedMasterState> | null; readonly kind?: 'MANUAL' | 'AUTO_BEFORE_REVERT'; readonly by?: string } = {}): Promise<Added> {
  const state = options.state === undefined ? w.snapshots.today : options.state;
  const masterSnapshotId = state === null ? null : (await w.snapshots.upsertMasterSnapshot(createTransactionHandle(), state, ADMIN.user.id)).id;
  const row = await w.checkpoints.insertCheckpoint({ name, createdBy: options.by ?? ADMIN.user.id, versionId: FAKE_CONFIG_VERSION_ID, masterSnapshotId, kind: options.kind ?? 'MANUAL' });
  if (row === null) throw new Error('The fake refused the name.');
  return { id: row.id };
}

type Refusal = Error & { code?: string; httpStatus?: number };
const rejection = async (promise: Promise<unknown>): Promise<Refusal> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error('Expected a refusal.');
};

describe('AC-C38-1: the Deleted checkpoints list', () => {
  it('refuses a Lead and an Engineer 403 before it reads anything', async () => {
    const w = world();
    for (const caller of [LEAD, ENGINEER]) expect(await rejection(w.service.listDeletedCheckpoints(caller))).toMatchObject({ httpStatus: 403 });
    expect(w.deleted.calls).toEqual({ lists: 0, finds: 0, locks: 0, restores: 0, purgeLocks: 0, purges: 0 });
    expect(w.snapshots.calls.reads).toBe(0);
  });

  it('is empty when nothing is deleted', async () => {
    const w = world();
    await add(w, 'Invented listed');
    expect(await w.service.listDeletedCheckpoints(ADMIN)).toEqual({ checkpoints: [] });
  });

  it('lists exactly the deleted rows, newest deleted first, with the shape of AC-CR3-27 and no nameInUse', async () => {
    const w = world();
    const matching = await add(w, 'Invented matches now');
    const older = await add(w, 'Invented older', { state: inventedMasterState('7.0000') });
    const automatic = await add(w, "Before revert to 'Invented older', 02/11/2026, 15:55 IST", { kind: 'AUTO_BEFORE_REVERT', state: null });
    await add(w, 'Invented stays listed');
    w.deleted.deleteForTest(older.id, 'Invented First Deleter', new Date('2026-11-10T09:00:00.000Z'));
    w.deleted.deleteForTest(matching.id, 'Invented Second Deleter', new Date('2026-11-12T09:00:00.000Z'));
    w.deleted.deleteForTest(automatic.id, 'Invented Admin', new Date('2026-11-11T09:00:00.000Z'));
    const { checkpoints } = await w.service.listDeletedCheckpoints(ADMIN);
    expect(checkpoints.map((row) => row.name)).toEqual(['Invented matches now', "Before revert to 'Invented older', 02/11/2026, 15:55 IST", 'Invented older']);
    expect(Object.keys(checkpoints[0] ?? {}).sort()).toEqual(['deletedAt', 'deletedBy', 'id', 'kind', 'matchesCurrent', 'name', 'savedAt', 'savedBy', 'scope', 'versionNumber']);
    expect(checkpoints[0]).toMatchObject({ id: matching.id, deletedBy: 'Invented Second Deleter', deletedAt: '2026-11-12T09:00:00.000Z', kind: 'MANUAL', scope: 'configuration-and-masters', matchesCurrent: true, savedBy: 'Invented Admin', versionNumber: 1 });
    expect(checkpoints[1]).toMatchObject({ id: automatic.id, kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-only', matchesCurrent: false });
    expect(checkpoints[2]).toMatchObject({ id: older.id, matchesCurrent: false, scope: 'configuration-and-masters' });
    for (const row of checkpoints) expect(row).not.toHaveProperty('nameInUse');
  });

  it('judges matchesCurrent with the function the main list uses: a configuration only row is never one, whatever its version', async () => {
    const w = world();
    const only = await add(w, 'Invented configuration only', { state: null });
    w.deleted.deleteForTest(only.id);
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints[0]).toMatchObject({ scope: 'configuration-only', matchesCurrent: false });
  });
});

describe('AC-C38-3: the order of a Restore, and no name step', () => {
  it('refuses a Lead and an Engineer 403 before it reads anything or asks for a password', async () => {
    const w = world();
    const row = await add(w, 'Invented deleted');
    w.deleted.deleteForTest(row.id);
    for (const caller of [LEAD, ENGINEER]) expect(await rejection(w.service.restoreCheckpoint(caller, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 403 });
    expect(w.deleted.calls).toEqual({ lists: 0, finds: 0, locks: 0, restores: 0, purgeLocks: 0, purges: 0 });
    expect(w.passwords).toEqual([]);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for an unknown ID and for a listed one, and costs no password try', async () => {
    const w = world();
    const listed = await add(w, 'Invented listed');
    for (const id of ['00000000-0000-4000-8000-0ddd0000ffff', listed.id]) {
      expect(await rejection(w.service.restoreCheckpoint(ADMIN, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    }
    expect(w.passwords).toEqual([]);
    expect(w.deleted.calls.locks).toBe(0);
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('asks for the password after the checkpoint is found, and a wrong or locked password changes nothing and writes nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented deleted');
    w.deleted.deleteForTest(row.id);
    for (const failure of [new StepUpFailed('Invented wrong sentence.'), new StepUpLocked('Invented locked sentence.')]) {
      w.stepUpFailure = failure;
      expect(await rejection(w.service.restoreCheckpoint(ADMIN, row.id, { password: 'Invented-wrong-1' }))).toBe(failure);
    }
    expect(w.passwords).toEqual(['Invented-wrong-1', 'Invented-wrong-1']);
    expect(w.deleted.calls.locks).toBe(0);
    expect(w.deleted.calls.restores).toBe(0);
    expect(w.audit.audit.committed).toEqual([]);
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints.map((each) => each.id)).toEqual([row.id]);
  });

  it('has no name step: a deleted checkpoint with capital letters in its name comes back under exactly that name', async () => {
    const w = world();
    const row = await add(w, 'MiXeD Case NAME 2026');
    w.deleted.deleteForTest(row.id);
    const result = await w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect(result.checkpoint.name).toBe('MiXeD Case NAME 2026');
    expect(w.passwords).toEqual([RIGHT]);
  });

  it('answers 409 CHECKPOINT_BUSY when another change holds the row, after the password, and writes nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented held');
    w.deleted.deleteForTest(row.id);
    w.deleted.hold(row.id);
    expect(await rejection(w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY', message: 'This checkpoint is in use by another change. Try again.' });
    expect(w.passwords).toEqual([RIGHT]);
    expect(w.effects).toEqual([]);
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('answers 404 when the row was restored or removed between the look-up and the lock, and writes nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented gone meanwhile');
    w.deleted.deleteForTest(row.id);
    const find = w.deleted.findDeleted;
    w.deleted.findDeleted = async (id, tx) => {
      const found = await find(id, tx);
      await w.deleted.restoreCheckpoint(id, createTransactionHandle());
      w.effects.length = 0;
      return found;
    };
    expect(await rejection(w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(w.effects).toEqual([]);
    expect(w.audit.audit.committed).toEqual([]);
  });
});

describe('Addendum 3 point 3: a Restore can never meet a name clash, so its code has no name step', () => {
  it.each(['src/server/services/deleted-checkpoint-service.ts', 'src/server/repositories/deleted-checkpoint-repository.ts'])('%s has no name check, no takenBy, no nameInUse and no 23505 mapping', (file) => {
    const source = readFileSync(file, 'utf8');
    for (const forbidden of ['findNameHolder', 'NAME_TAKEN', 'nameInUse', 'takenBy', '23505', 'uniqueViolationOf']) expect(source, forbidden).not.toContain(forbidden);
  });
});

describe('AC-C38-2 and AC-C38-4: what a Restore writes, in what order, all or nothing', () => {
  it('writes exactly one config.checkpoint_restored entry, before the one-row un-hide, with the kind and the time of the delete and no value', async () => {
    const w = world();
    const row = await add(w, 'Invented deleted', { kind: 'AUTO_BEFORE_REVERT' });
    const deletedAt = w.deleted.deleteForTest(row.id, 'Invented Deleter');
    await w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect(w.effects).toEqual(['entry', 'unhide']);
    const entries = w.audit.audit.committed;
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      event: 'config.checkpoint_restored',
      actorId: ADMIN.user.id,
      objectType: 'config_checkpoint',
      objectId: row.id,
      objectLabel: 'Checkpoint "Invented deleted"',
      before: { kind: 'AUTO_BEFORE_REVERT', deletedAt: deletedAt.toISOString() },
      after: { listed: true },
    });
    expect(Object.keys(entries[0]?.before as object).sort()).toEqual(['deletedAt', 'kind']);
  });

  it('answers the main list\'s row shape, listed again, and Current when it holds today\'s state on the latest version', async () => {
    const w = world();
    const row = await add(w, 'Invented current again');
    w.deleted.deleteForTest(row.id);
    const result = await w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect(Object.keys(result.checkpoint).sort()).toEqual(['current', 'id', 'kind', 'name', 'protected', 'savedAt', 'savedBy', 'scope', 'versionId', 'versionNumber']);
    expect(result.checkpoint).toMatchObject({ id: row.id, name: 'Invented current again', current: true, protected: false, scope: 'configuration-and-masters', kind: 'MANUAL', versionNumber: 1, savedBy: 'Invented Admin' });
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints).toEqual([]);
    expect((await w.checkpoints.listCheckpoints()).map((each) => each.id)).toEqual([row.id]);
  });

  it('is not Current when the master data changed since, and a configuration only checkpoint is restored as configuration only and never Current', async () => {
    const w = world();
    const moved = await add(w, 'Invented moved on', { state: inventedMasterState('5.0000') });
    const only = await add(w, 'Invented configuration only', { state: null });
    w.deleted.deleteForTest(moved.id);
    w.deleted.deleteForTest(only.id);
    expect((await w.service.restoreCheckpoint(ADMIN, moved.id, { password: RIGHT })).checkpoint).toMatchObject({ current: false, scope: 'configuration-and-masters' });
    expect((await w.service.restoreCheckpoint(ADMIN, only.id, { password: RIGHT })).checkpoint).toMatchObject({ current: false, scope: 'configuration-only' });
  });

  it('stores no snapshot and reads none for the row: only today\'s master data is read, once', async () => {
    const w = world();
    const row = await add(w, 'Invented untouched');
    w.deleted.deleteForTest(row.id);
    const before = { ...w.snapshots.calls };
    await w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect(w.snapshots.calls).toEqual({ reads: before.reads + 1, upserts: before.upserts });
  });

  it('a fault between the entry and the un-hide leaves no entry', async () => {
    const w = world();
    const row = await add(w, 'Invented fault between');
    w.deleted.deleteForTest(row.id);
    w.deleted.failRestoreWith = new Error('invented fault');
    expect(await rejection(w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ message: 'invented fault' });
    expect(w.audit.audit.committed).toEqual([]);
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints.map((each) => each.id)).toEqual([row.id]);
  });

  it.each([0, 2])('an un-hide that changes %i rows rolls the entry back and is a fault of ours, not a refusal', async (changed) => {
    const w = world();
    const row = await add(w, 'Invented wrong count');
    w.deleted.deleteForTest(row.id);
    w.deleted.restoreChanges = changed;
    const fault = await rejection(w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT }));
    expect(fault.httpStatus).toBeUndefined();
    expect(fault.message).toContain('exactly one');
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('reads today\'s master data after the password and before the transaction, with no transaction handle, so the row is never locked while the builder reads (QLT-02)', async () => {
    const w = world();
    const row = await add(w, 'Invented read before');
    w.deleted.deleteForTest(row.id);
    await w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect(w.sequence).toEqual(['password', 'read', 'lock', 'entry', 'unhide']);
    expect(w.sequence).not.toContain('read-in-transaction');
  });

  it('a fault in the read of today\'s master data comes before the lock: nothing is locked and nothing is written, and the checkpoint stays deleted', async () => {
    const w = world();
    const row = await add(w, 'Invented fault before');
    w.deleted.deleteForTest(row.id);
    const read = w.snapshots.readMasterSnapshot;
    w.snapshots.readMasterSnapshot = () => Promise.reject(new Error('invented read fault'));
    expect(await rejection(w.service.restoreCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ message: 'invented read fault' });
    expect(w.sequence).toEqual(['password', 'read']);
    expect(w.audit.audit.committed).toEqual([]);
    w.snapshots.readMasterSnapshot = read;
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints.map((each) => each.id)).toEqual([row.id]);
  });
});

describe('AC-C39-2: the order of a permanent delete, refusals before the password', () => {
  it('refuses a Lead and an Engineer 403 before it reads anything or asks for a password', async () => {
    const w = world();
    const row = await add(w, 'Invented deleted');
    w.deleted.deleteForTest(row.id);
    for (const caller of [LEAD, ENGINEER]) expect(await rejection(w.service.purgeCheckpoint(caller, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 403 });
    expect(w.deleted.calls).toEqual({ lists: 0, finds: 0, locks: 0, restores: 0, purgeLocks: 0, purges: 0 });
    expect(w.passwords).toEqual([]);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for an unknown ID, a listed checkpoint, the original configuration and one already purged, with no password try and no entry', async () => {
    const w = world();
    const listed = await add(w, 'Invented listed');
    const seed = await add(w, 'Original configuration', { by: '' });
    const purged = await add(w, 'Invented purged earlier');
    w.deleted.deleteForTest(purged.id);
    await w.service.purgeCheckpoint(ADMIN, purged.id, { password: RIGHT });
    w.passwords.length = 0;
    const entriesBefore = w.audit.audit.committed.length;
    for (const id of ['00000000-0000-4000-8000-0ddd0000ffff', listed.id, seed.id, purged.id]) {
      expect(await rejection(w.service.purgeCheckpoint(ADMIN, id, { password: RIGHT })), id).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    }
    expect(w.passwords).toEqual([]);
    expect(w.deleted.calls.purgeLocks).toBe(1);
    expect(w.audit.audit.committed).toHaveLength(entriesBefore);
  });

  it('asks for the password after the checkpoint is found; a wrong or a locked password changes nothing and writes nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented deleted');
    w.deleted.deleteForTest(row.id);
    for (const failure of [new StepUpFailed('Invented wrong sentence.'), new StepUpLocked('Invented locked sentence.')]) {
      w.stepUpFailure = failure;
      expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: 'Invented-wrong-1' }))).toBe(failure);
    }
    expect(w.passwords).toEqual(['Invented-wrong-1', 'Invented-wrong-1']);
    expect(w.deleted.calls.purgeLocks).toBe(0);
    expect(w.deleted.calls.purges).toBe(0);
    expect(w.audit.audit.committed).toEqual([]);
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints.map((each) => each.id)).toEqual([row.id]);
  });
});

describe('AC-C39-1 and AC-C39-3: what a permanent delete writes, in what order, all or nothing', () => {
  it('writes exactly one config.checkpoint_deleted entry, before the function, with the kind and both dates and no value, and answers nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented deleted', { kind: 'AUTO_BEFORE_REVERT' });
    const saved = w.checkpoints.rows.find((each) => each.id === row.id)?.createdAt;
    const deletedAt = w.deleted.deleteForTest(row.id, 'Invented Deleter');
    expect(await w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT })).toBeUndefined();
    expect(w.effects).toEqual(['entry', 'purge']);
    const entries = w.audit.audit.committed;
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      event: 'config.checkpoint_deleted',
      actorId: ADMIN.user.id,
      objectType: 'config_checkpoint',
      objectId: row.id,
      objectLabel: 'Checkpoint "Invented deleted"',
      before: { kind: 'AUTO_BEFORE_REVERT', savedAt: saved?.toISOString(), deletedAt: deletedAt.toISOString() },
      after: { erased: true },
    });
    expect(Object.keys(entries[0]?.before as object).sort()).toEqual(['deletedAt', 'kind', 'savedAt']);
    expect(w.passwords).toEqual([RIGHT]);
  });

  it('removes the checkpoint from the list of the deleted ones and from every read, and leaves the name free', async () => {
    const w = world();
    const row = await add(w, 'Before audit');
    w.deleted.deleteForTest(row.id);
    await w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints).toEqual([]);
    expect(await w.checkpoints.findNameHolder('before AUDIT')).toBeNull();
    expect(await w.deleted.findDeleted(row.id)).toBeNull();
  });

  it('runs in one transaction that names no isolation, so it is READ COMMITTED (DL-957 C12)', async () => {
    const w = world();
    const row = await add(w, 'Invented isolation');
    w.deleted.deleteForTest(row.id);
    w.runOptions.length = 0;
    await w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT });
    expect(w.runOptions).toHaveLength(1);
    expect(w.runOptions[0]?.isolation).toBeUndefined();
  });

  it('answers 409 CHECKPOINT_BUSY when another change holds the row, after the password, and writes nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented held');
    w.deleted.deleteForTest(row.id);
    w.deleted.hold(row.id);
    expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY', message: 'This checkpoint is in use by another change. Try again.' });
    expect(w.passwords).toEqual([RIGHT]);
    expect(w.effects).toEqual([]);
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('answers 409 CHECKPOINT_BUSY when the function could not take its table lock in time, and the entry goes with it: nothing is written', async () => {
    const w = world();
    const row = await add(w, 'Invented queued');
    w.deleted.deleteForTest(row.id);
    w.deleted.purgeAnswers = 'busy';
    expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_BUSY' });
    expect(w.effects).toEqual(['entry', 'purge']);
    expect(w.audit.audit.committed).toEqual([]);
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints.map((each) => each.id)).toEqual([row.id]);
  });

  it('answers 404 when the function finds no hidden checkpoint (gone since the lock), and the entry goes with it', async () => {
    const w = world();
    const row = await add(w, 'Invented gone');
    w.deleted.deleteForTest(row.id);
    w.deleted.purgeAnswers = 'gone';
    expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('answers 404 when the row was restored or removed between the look-up and the lock, and writes nothing', async () => {
    const w = world();
    const row = await add(w, 'Invented gone meanwhile');
    w.deleted.deleteForTest(row.id);
    const find = w.deleted.findDeleted;
    w.deleted.findDeleted = async (id, tx) => {
      const found = await find(id, tx);
      await w.deleted.restoreCheckpoint(id, createTransactionHandle());
      w.effects.length = 0;
      return found;
    };
    expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(w.effects).toEqual([]);
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('a fault inside the function leaves no entry and the checkpoint still deleted', async () => {
    const w = world();
    const row = await add(w, 'Invented fault inside');
    w.deleted.deleteForTest(row.id);
    w.deleted.failPurgeWith = new Error('invented fault');
    expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ message: 'invented fault' });
    expect(w.audit.audit.committed).toEqual([]);
    expect((await w.service.listDeletedCheckpoints(ADMIN)).checkpoints.map((each) => each.id)).toEqual([row.id]);
  });

  it('an entry that cannot be written stops the function from being called', async () => {
    const w = world();
    const row = await add(w, 'Invented entry fault');
    w.deleted.deleteForTest(row.id);
    w.audit.audit.append = () => Promise.reject(new Error('invented audit fault'));
    expect(await rejection(w.service.purgeCheckpoint(ADMIN, row.id, { password: RIGHT }))).toMatchObject({ message: 'invented audit fault' });
    expect(w.deleted.calls.purges).toBe(0);
  });
});

describe('the code of a permanent delete', () => {
  it('has no name step, no DELETE statement and no table lock of its own: the one function does the removing', () => {
    for (const file of ['src/server/services/deleted-checkpoint-service.ts', 'src/server/repositories/deleted-checkpoint-repository.ts']) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/\bDELETE\s+FROM\b/i);
      expect(source, file).not.toMatch(/\bLOCK\s+TABLE\b/i);
    }
    expect(readFileSync('src/server/repositories/deleted-checkpoint-repository.ts', 'utf8')).toContain('public.purge_hidden_checkpoint(');
  });
});
