import { describe, expect, it } from 'vitest';

import { automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { CHECKPOINT_SAME_STATE_CODE, DatabaseBusyError } from '@/lib/errors';
import type { ConfigRepository } from '@/server/repositories/config-repository';
import { createTransactionHandle } from '@/server/repositories/transaction';
import { createAuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';

import { createFakeAuditWorld } from '../../support/fake-audit';
import { createFakeCheckpointRepository, type FakeCheckpointRepository } from '../../support/fake-checkpoints';
import { createFakeConfigRepository, FAKE_CONFIG_VERSION_ID } from '../../support/fake-config';
import { createFakeMasterSnapshotRepository, inventedMasterState, type FakeMasterSnapshotRepository } from '../../support/fake-master-snapshots';
import { createFakeRevertMasters } from '../../support/fake-revert-masters';

/**
 * AQP-670 (CR-03 C3-2), AC-C32-1 to AC-C32-5 and AC-C32-7 at the rules, with no database: what a save stores (the checkpoint and its master snapshot, through `upsertMasterSnapshot`), the order of its refusals (role, name
 * rules, name taken, same state, then the write: a refusal writes nothing), the server's own "Current" and "protected", the same-state check that is the list's own function, a hidden checkpoint that no read sees, and the
 * one retry of a save on a conflict a second run cures. The real tables, the rollback of a refused save and the races are `tests/integration/config/checkpoints-save-list.test.ts`. Every name is invented.
 */

const ADMIN: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000a1', name: 'Invented Admin', role: 'ADMIN' }, requestId: 'req-0000aaaa' };
const LEAD: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000b1', name: 'Invented Lead', role: 'LEAD' }, requestId: 'req-0000bbbb' };
const ENGINEER: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000c1', name: 'Invented Engineer', role: 'ENGINEER' }, requestId: 'req-0000cccc' };

interface World {
  readonly service: ConfigCheckpointService;
  readonly checkpoints: FakeCheckpointRepository;
  readonly snapshots: FakeMasterSnapshotRepository;
  readonly configurations: ConfigRepository;
  readonly runs: { transactions: number };
}

/** The shape Prisma gives a raw query PostgreSQL refused, as read from a real database. */
const prismaRaw = (originalCode: string, constraint?: string): Error =>
  Object.assign(new Error(`Raw query failed. Code: \`${originalCode}\`.`), {
    code: 'P2010',
    meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode, ...(constraint === undefined ? {} : { constraint: { index: constraint } }) } } },
  });

function world(options: { readonly failUpsert?: (attempt: number) => Error | null } = {}): World {
  const configurations = createFakeConfigRepository();
  const snapshots = createFakeMasterSnapshotRepository();
  const checkpoints = createFakeCheckpointRepository(configurations, [], snapshots.hashOf);
  const audit = createFakeAuditWorld();
  const runs = { transactions: 0 };
  let upserts = 0;
  const service = createConfigCheckpointService({
    configurations,
    checkpoints,
    masters: { listProcessItems: () => Promise.resolve([]) },
    masterRevert: createFakeRevertMasters().masterRevert,
    nameAutomaticCheckpoint: automaticCheckpointName,
    snapshots: {
      readMasterSnapshot: snapshots.readMasterSnapshot,
      upsertMasterSnapshot: (tx, snapshot, createdBy) => {
        upserts += 1;
        const failure = options.failUpsert?.(upserts) ?? null;
        return failure === null ? snapshots.upsertMasterSnapshot(tx, snapshot, createdBy) : Promise.reject(failure);
      },
    },
    stepUp: { verifyStepUp: () => Promise.resolve() },
    transactions: {
      run: (work, runOptions) => {
        runs.transactions += 1;
        expect(runOptions).toEqual({ isolation: 'repeatable-read' });
        return audit.transactions.run(work, runOptions);
      },
    },
    audit: createAuditService({ audit: audit.audit }),
    cache: createConfigVersionCache(),
  });
  return { service, checkpoints, snapshots, configurations, runs };
}

type Refusal = Error & { code?: string; httpStatus?: number; sameAs?: { id: string; name: string } };
const rejection = async (promise: Promise<unknown>): Promise<Refusal> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error('Expected a refusal.');
};

describe('AC-C32-1: a save holds the configuration and the master data', () => {
  it('stores the checkpoint with the snapshot that upsertMasterSnapshot returned, one transaction at REPEATABLE READ', async () => {
    const w = world();
    const saved = await w.service.saveCheckpoint(ADMIN, { name: 'Invented first' });
    expect(w.snapshots.calls).toEqual({ reads: 1, upserts: 1 });
    expect(w.snapshots.stored.size).toBe(1);
    const row = w.checkpoints.rows[0];
    expect(row?.masterSnapshotId).toBe([...w.snapshots.stored.values()][0]?.id);
    expect(row?.createdBy).toBe(ADMIN.user.id);
    expect(saved).toMatchObject({ name: 'Invented first', versionNumber: 1, kind: 'MANUAL', scope: 'configuration-and-masters', current: true, protected: false, savedBy: 'Invented Admin' });
    expect(w.runs.transactions).toBe(1);
  });
});

describe('AC-C32-4 and the order of a save: role, name rules, name taken, same state, then the write', () => {
  it('refuses a Lead and an Engineer 403 before it reads or writes anything', async () => {
    const w = world();
    for (const caller of [LEAD, ENGINEER]) {
      expect(await rejection(w.service.saveCheckpoint(caller, { name: 'Invented' }))).toMatchObject({ httpStatus: 403 });
      expect(await rejection(w.service.listCheckpoints(caller))).toMatchObject({ httpStatus: 403 });
    }
    expect(w.snapshots.calls).toEqual({ reads: 0, upserts: 0 });
    expect(w.runs.transactions).toBe(0);
    expect(w.checkpoints.rows).toEqual([]);
  });

  it('refuses a name that breaks the rules 422 before it opens a transaction', async () => {
    const w = world();
    expect(await rejection(w.service.saveCheckpoint(ADMIN, { name: '   ' }))).toMatchObject({ httpStatus: 422 });
    expect(w.runs.transactions).toBe(0);
    expect(w.snapshots.calls).toEqual({ reads: 0, upserts: 0 });
  });

  it('answers 409 CHECKPOINT_NAME_TAKEN before the same-state warning, and writes no snapshot', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented taken' });
    const writes = w.snapshots.calls.upserts;
    // The state is the same as the first one's too: the name is checked first, so the Admin never confirms the warning and is then refused for the name.
    expect(await rejection(w.service.saveCheckpoint(ADMIN, { name: 'INVENTED TAKEN' }))).toMatchObject({
      httpStatus: 409,
      code: 'CHECKPOINT_NAME_TAKEN',
      where: 'listed',
      message: 'A checkpoint with this name already exists. Names must be unique.',
    });
    expect(await rejection(w.service.saveCheckpoint(ADMIN, { name: 'invented  taken', confirmSameState: true }))).toMatchObject({ code: 'CHECKPOINT_NAME_TAKEN', where: 'listed' });
    expect(w.snapshots.calls.upserts).toBe(writes);
    expect(w.checkpoints.rows).toHaveLength(1);
  });

  it('answers 409 CHECKPOINT_NAME_TAKEN with where deleted and the delivery lead\'s sentence for the name of a deleted checkpoint, before the same-state warning, and writes nothing (DL-959)', async () => {
    const w = world();
    const first = await w.service.saveCheckpoint(ADMIN, { name: 'Invented in the bin' });
    w.checkpoints.hide(first.id);
    const writes = w.snapshots.calls.upserts;
    for (const request of [{ name: 'Invented in the bin' }, { name: 'INVENTED  IN THE BIN', confirmSameState: true }]) {
      expect(await rejection(w.service.saveCheckpoint(ADMIN, request))).toMatchObject({
        httpStatus: 409,
        code: 'CHECKPOINT_NAME_TAKEN',
        where: 'deleted',
        message: 'A checkpoint with this name is in Deleted checkpoints.',
      });
    }
    expect(w.snapshots.calls.upserts).toBe(writes);
    expect(w.checkpoints.rows).toHaveLength(1);
  });

  it('says where listed when the insert itself finds the name taken (the backstop of the unique index), and keeps the sentence true', async () => {
    const w = world();
    // Another request stored the name after this one looked: the lookup saw nothing, the insert returns null.
    const insert = w.checkpoints.insertCheckpoint;
    w.checkpoints.insertCheckpoint = () => {
      w.checkpoints.insertCheckpoint = insert;
      return Promise.resolve(null);
    };
    expect(await rejection(w.service.saveCheckpoint(ADMIN, { name: 'Invented backstop' }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', where: 'listed' });
  });

  it('answers 409 CHECKPOINT_SAME_STATE naming the newest checkpoint of that state, and writes nothing', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented older' });
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented newer', confirmSameState: true });
    const writes = w.snapshots.calls.upserts;
    const refusal = await rejection(w.service.saveCheckpoint(ADMIN, { name: 'Invented third' }));
    expect(refusal).toMatchObject({ httpStatus: 409, code: CHECKPOINT_SAME_STATE_CODE, message: 'This state already has a checkpoint.' });
    expect(refusal.sameAs).toEqual({ id: w.checkpoints.rows[1]?.id, name: 'Invented newer' });
    expect(w.snapshots.calls.upserts).toBe(writes);
    expect(w.checkpoints.rows).toHaveLength(2);
  });

  it('saves the same state again when the request confirms, with the one snapshot the state has', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented one' });
    const second = await w.service.saveCheckpoint(ADMIN, { name: 'Invented two', confirmSameState: true });
    expect(second.current).toBe(true);
    expect(w.snapshots.stored.size).toBe(1);
    expect(w.checkpoints.rows.map((row) => row.masterSnapshotId)).toEqual([...w.snapshots.stored.values()].flatMap((row) => [row.id, row.id]));
  });

  it('does not warn when the master data changed since, or when the configuration did', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented before a rate change' });
    w.snapshots.today = inventedMasterState('2.0000');
    expect(await w.service.saveCheckpoint(ADMIN, { name: 'Invented after a rate change' })).toMatchObject({ current: true });
    expect(w.snapshots.stored.size).toBe(2);
    await w.configurations.insertVersionAfter({ baseNumber: 1, snapshot: {}, reason: 'Invented', createdBy: ADMIN.user.id }, createTransactionHandle());
    expect(await w.service.saveCheckpoint(ADMIN, { name: 'Invented after a formula change' })).toMatchObject({ versionNumber: 2 });
  });

  it('warns again after a change that came back (the state is the same, whatever happened between)', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented original rate' });
    w.snapshots.today = inventedMasterState('2.0000');
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented changed rate' });
    w.snapshots.today = inventedMasterState('1.0000');
    const refusal = await rejection(w.service.saveCheckpoint(ADMIN, { name: 'Invented back again' }));
    expect(refusal.sameAs?.name).toBe('Invented original rate');
  });
});

describe('AC-C32-2: the list, with the server\'s own Current and protected', () => {
  it('marks Current exactly the rows that name the latest version and hold today\'s master data, newest first, with the shape of the story', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented a' });
    w.snapshots.today = inventedMasterState('2.0000');
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented b' });
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented c', confirmSameState: true });
    const { checkpoints } = await w.service.listCheckpoints(ADMIN);
    expect(checkpoints.map((row) => [row.name, row.current])).toEqual([
      ['Invented c', true],
      ['Invented b', true],
      ['Invented a', false],
    ]);
    for (const row of checkpoints) expect(Object.keys(row).sort()).toEqual(['current', 'id', 'kind', 'name', 'protected', 'savedAt', 'savedBy', 'scope', 'versionNumber']);
  });

  it('never marks a configuration only checkpoint Current, even when it names the latest version', async () => {
    const w = world();
    w.checkpoints.rows.push({
      id: '00000000-0000-4000-8000-0ddd0000ffff',
      name: 'Invented old checkpoint',
      versionId: FAKE_CONFIG_VERSION_ID,
      versionNumber: 1,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      createdByName: 'Invented Admin',
      createdBy: ADMIN.user.id,
      kind: 'MANUAL',
      masterSnapshotId: null,
      contentHash: null,
    });
    const { checkpoints } = await w.service.listCheckpoints(ADMIN);
    expect(checkpoints).toEqual([expect.objectContaining({ name: 'Invented old checkpoint', scope: 'configuration-only', current: false, protected: false })]);
    // And it is not "the same state" either: a save is not warned about it.
    expect(await w.service.saveCheckpoint(ADMIN, { name: 'Invented new checkpoint' })).toMatchObject({ current: true });
  });

  it('says protected exactly when no person saved the row, and reads today\'s master data once for the whole list', async () => {
    const w = world();
    w.checkpoints.rows.push({
      id: '00000000-0000-4000-8000-0ddd00000000',
      name: 'Original configuration',
      versionId: FAKE_CONFIG_VERSION_ID,
      versionNumber: 1,
      createdAt: new Date('2026-10-01T00:00:00.000Z'),
      createdByName: null,
      createdBy: null,
      kind: 'MANUAL',
      masterSnapshotId: null,
      contentHash: null,
    });
    for (const name of ['Invented p', 'Invented q', 'Invented r']) await w.service.saveCheckpoint(ADMIN, { name, confirmSameState: true });
    const before = w.snapshots.calls.reads;
    const { checkpoints } = await w.service.listCheckpoints(ADMIN);
    expect(w.snapshots.calls.reads - before).toBe(1);
    expect(checkpoints.map((row) => [row.name, row.protected])).toEqual([
      ['Invented r', false],
      ['Invented q', false],
      ['Invented p', false],
      ['Original configuration', true],
    ]);
  });

  it('carries the kind of an automatic checkpoint', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Invented manual' });
    const automatic = await w.checkpoints.insertCheckpoint({ name: "Before revert to 'Invented manual'", createdBy: ADMIN.user.id, versionId: (await w.configurations.findLatestRef())?.id ?? '', masterSnapshotId: null, kind: 'AUTO_BEFORE_REVERT' });
    expect(automatic).not.toBeNull();
    const { checkpoints } = await w.service.listCheckpoints(ADMIN);
    expect(checkpoints.map((row) => row.kind)).toEqual(['AUTO_BEFORE_REVERT', 'MANUAL']);
  });
});

describe('AC-C32-5 and DL-959: a hidden checkpoint is in no read of the service but the name check', () => {
  it('is left out of the list, of Current and of the same-state warning, but not of the name check (DL-959)', async () => {
    const w = world();
    const first = await w.service.saveCheckpoint(ADMIN, { name: 'Invented to hide' });
    w.checkpoints.hide(first.id);
    expect((await w.service.listCheckpoints(ADMIN)).checkpoints).toEqual([]);
    // Same state as the hidden row: no warning. Same name as the hidden row: still taken, and the answer says where.
    expect(await rejection(w.service.saveCheckpoint(ADMIN, { name: 'INVENTED TO HIDE' }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', where: 'deleted' });
    expect(w.checkpoints.rows).toHaveLength(1);
    const again = await w.service.saveCheckpoint(ADMIN, { name: 'Invented another name' });
    expect(again.id).not.toBe(first.id);
    expect((await w.service.listCheckpoints(ADMIN)).checkpoints.map((row) => row.name)).toEqual(['Invented another name']);
  });
});

describe('the retry of a save (C7): once, on a conflict a second run cures', () => {
  it.each([
    ['a serialization failure (40001)', () => prismaRaw('40001')],
    ['the snapshot foreign key failing (23503)', () => prismaRaw('23503', 'fk_config_checkpoints_master_snapshot_id')],
  ])('runs the whole transaction again after %s, and stores one checkpoint', async (_name, failure) => {
    const w = world({ failUpsert: (attempt) => (attempt === 1 ? failure() : null) });
    expect(await w.service.saveCheckpoint(ADMIN, { name: 'Invented retried' })).toMatchObject({ name: 'Invented retried' });
    expect(w.runs.transactions).toBe(2);
    expect(w.checkpoints.rows).toHaveLength(1);
  });

  it('answers 503 DATABASE_BUSY when the second run fails the same way', async () => {
    const w = world({ failUpsert: () => prismaRaw('40001') });
    const refusal = await rejection(w.service.saveCheckpoint(ADMIN, { name: 'Invented busy' }));
    expect(refusal).toBeInstanceOf(DatabaseBusyError);
    expect(refusal).toMatchObject({ httpStatus: 503, code: 'DATABASE_BUSY' });
    expect(w.runs.transactions).toBe(2);
    expect(w.checkpoints.rows).toEqual([]);
  });

  it('does not run again for another failure, a foreign key of another constraint, or a refusal of the rules', async () => {
    for (const failure of [new Error('invented failure'), prismaRaw('23503', 'fk_config_checkpoints_config_version_id')]) {
      const w = world({ failUpsert: () => failure });
      await rejection(w.service.saveCheckpoint(ADMIN, { name: 'Invented once' }));
      expect(w.runs.transactions).toBe(1);
    }
    const refused = world();
    await refused.service.saveCheckpoint(ADMIN, { name: 'Invented kept' });
    await rejection(refused.service.saveCheckpoint(ADMIN, { name: 'Invented kept' }));
    expect(refused.runs.transactions).toBe(2);
  });
});
