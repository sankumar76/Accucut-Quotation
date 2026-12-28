import { describe, expect, it } from 'vitest';

import { automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { hashMasterSnapshot, hashRevertBase } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot, SnapshotMaterial } from '@/lib/config/master-snapshot';
import { removedMaterialIds } from '@/lib/config/revert-plan';
import type { ConfigRepository, ConfigVersionRecord } from '@/server/repositories/config-repository';
import type { MasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { REVERT_TRANSACTION_BUDGET, type TransactionOptions, type TransactionRunner } from '@/server/repositories/transaction';
import { createAuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { REVERT_BASE_CHANGED_CODE, StepUpFailed, StepUpLocked, UnauthorizedError } from '@/lib/errors';
import { createConfigVersionCache } from '@/server/services/config-service';

import { defined } from '../../support/defined';
import { createFakeAuditWorld } from '../../support/fake-audit';
import { createFakeCheckpointRepository } from '../../support/fake-checkpoints';
import { createFakeMasterSnapshotRepository, inventedMasterState } from '../../support/fake-master-snapshots';
import { SEED_PROCESS_ITEMS, seedConfig } from '../../support/seed-config';

/**
 * AQP-671, #1203 review QLT-01 and ADR-022 Addendum 3 point 7f, at the rules and with no database: the **order of the revert's statements** under the master locks (the target `FOR SHARE`, the six table locks, the
 * re-plan, and, new, the row locks on every material the apply will remove, before the open estimates that use them are counted), that a revert that removes no material takes no such lock, and that the revert runs in
 * READ COMMITTED (DL-960 C14): the count must see what a part save that held a material has committed, which a single REPEATABLE READ snapshot would not. What the locks do against a part save and an Unlock is
 * `tests/integration/config/checkpoint-revert-material-lock.test.ts`, against PostgreSQL. Every name is invented.
 */

const ADMIN: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000a1', name: 'Invented Admin', role: 'ADMIN' }, requestId: 'req-0000aaaa' };
const VERSION_ID = '00000000-0000-4000-8000-0ccc00000001';
const TARGET_ID = '00000000-0000-4000-8000-0ddd00000001';
const TARGET_SNAPSHOT_ID = '00000000-0000-4000-8000-0eee0000ff01';
const RIGHT = 'Invented-right-password-1';

const material = (id: string, over: Partial<SnapshotMaterial> = {}): SnapshotMaterial => ({
  id,
  materialInDrawing: `Invented unit plate ${id.slice(-2)}`,
  materialConsidered: 'Invented unit steel',
  pricePerKg: '1.0000',
  specificGravity: '1.0000',
  scrapRate: '1.0000',
  deletedAt: null,
  ...over,
});

const KEPT = '00000000-0000-4000-8000-0000000000e1';
const ADDED_LATER = '00000000-0000-4000-8000-0000000000e3';
const DELETED_THEN = '00000000-0000-4000-8000-0000000000e2';

/** The seed's Process Master (the configuration reads its rates), with an invented default each, and the materials given. */
const withMaterials = (materials: ReadonlyArray<SnapshotMaterial>): MasterSnapshot => ({
  ...inventedMasterState(),
  processItems: SEED_PROCESS_ITEMS.map((item) => ({ id: item.id, name: item.name, unit: 'per piece', defaultValue: '1.0000' })),
  materials,
});

interface Recorded {
  readonly events: string[];
  readonly isolations: Array<TransactionOptions['isolation'] | undefined>;
  readonly budgets: Array<TransactionOptions['budget'] | undefined>;
  readonly locked: Array<ReadonlyArray<string>>;
  /** The IDs of the stored snapshots read, in order: one read, under the locks (Addendum 5 point 1). */
  readonly storedReads: string[];
  /** The number of arguments of every `verifyStepUp` call: the caller and the password, never a transaction (C30 (g)). */
  readonly stepUpArguments: number[];
  /** The transaction the table locks were taken on and the one the customers were listed on: they must be one, the revert's own (QLT-03 of the review of PR 1218). */
  readonly lockTx: unknown[];
  readonly customerListTx: unknown[];
  /** The options of every apply: the apply reads the customer cells from the stored snapshot it is told (A4), so that ID must be the locked checkpoint's. */
  readonly applied: Array<Parameters<MasterRevertRepository['applyMasterSnapshot']>[3]>;
}

/** The service over spies: a target that holds master data (`target`), today's masters (`today`), and every call of the revert's statements logged in order. */
interface WorldOptions {
  readonly stepUpFails?: Error;
  readonly targetHidden?: boolean;
  readonly openEstimatesByMaterial?: ReadonlyMap<string, number>;
  /** Every customer row today, as the revert lists them; none by default. */
  readonly customerIds?: ReadonlyArray<string>;
}

function world(today: MasterSnapshot, target: MasterSnapshot, rejectTransactionWith?: unknown, options: WorldOptions = {}) {
  const recorded: Recorded = { events: [], isolations: [], budgets: [], locked: [], storedReads: [], stepUpArguments: [], lockTx: [], customerListTx: [], applied: [] };
  const versions: ConfigVersionRecord[] = [{ id: VERSION_ID, number: 1, snapshot: seedConfig, createdBy: null, reason: 'Invented', createdAt: new Date('2026-11-05T09:00:00.000Z') }];
  const configurations: ConfigRepository = {
    insertSeedVersionIfNone: () => Promise.resolve(false),
    insertVersionAfter: () => Promise.resolve(null),
    findLatestRef: () => Promise.resolve({ id: VERSION_ID, number: 1 }),
    findById: () => Promise.resolve(versions[0] ?? null),
    readVersionUse: () => Promise.resolve({ savedByName: null, estimatesInUse: 0 }),
  };
  const snapshots = createFakeMasterSnapshotRepository(today);
  const fake = createFakeCheckpointRepository(configurations, [
    { id: TARGET_ID, name: 'Invented Unit Target', versionId: VERSION_ID, versionNumber: 1, createdAt: new Date('2026-11-02T00:00:00.000Z'), createdByName: 'Invented Admin', createdBy: ADMIN.user.id, kind: 'MANUAL', masterSnapshotId: TARGET_SNAPSHOT_ID, contentHash: null },
  ]);
  const checkpoints = {
    ...fake,
    findVisibleTarget: () => Promise.resolve({ id: TARGET_ID, name: 'Invented Unit Target', versionId: VERSION_ID, versionNumber: 1, masterSnapshotId: TARGET_SNAPSHOT_ID, kind: 'MANUAL' as const }),
    lockVisibleTarget: () => {
      recorded.events.push('lock-target');
      if (options.targetHidden === true) return Promise.resolve(null);
      return Promise.resolve({ id: TARGET_ID, name: 'Invented Unit Target', versionId: VERSION_ID, versionNumber: 1, masterSnapshotId: TARGET_SNAPSHOT_ID, kind: 'MANUAL' as const });
    },
    readStoredSnapshot: (snapshotId: string) => {
      recorded.storedReads.push(snapshotId);
      return Promise.resolve(target);
    },
  };
  const masterRevert: MasterRevertRepository = {
    lockMasters: (tx) => {
      recorded.events.push('lock-masters');
      recorded.lockTx.push(tx);
      return Promise.resolve();
    },
    lockMaterialsForRemoval: (ids) => {
      recorded.events.push('lock-materials');
      recorded.locked.push(ids);
      return Promise.resolve();
    },
    countOpenEstimatesByMaterial: (_ids, tx) => {
      recorded.events.push(tx === undefined ? 'count-early' : 'count-under-locks');
      return Promise.resolve(options.openEstimatesByMaterial ?? new Map());
    },
    listHeldNames: () => Promise.resolve({ materials: [], treatments: [] }),
    listCustomerIds: (tx) => {
      recorded.events.push('list-customers');
      recorded.customerListTx.push(tx);
      return Promise.resolve(options.customerIds ?? []);
    },
    listCustomerLabels: () => Promise.resolve(new Map()),
    applyMasterSnapshot: (_target, _actor, _tx, applyOptions) => {
      recorded.applied.push(applyOptions);
      recorded.events.push('apply');
      return Promise.resolve();
    },
  };
  const audit = createFakeAuditWorld();
  const transactions: TransactionRunner = {
    run: (work, options) => {
      recorded.isolations.push(options?.isolation);
      recorded.budgets.push(options?.budget);
      if (rejectTransactionWith !== undefined) return Promise.reject(rejectTransactionWith instanceof Error ? rejectTransactionWith : new Error('rejected'));
      return audit.transactions.run((tx) => work(tx), options);
    },
  };
  const service = createConfigCheckpointService({
    configurations,
    checkpoints,
    masters: { listProcessItems: () => Promise.resolve([]) },
    masterRevert,
    snapshots,
    nameAutomaticCheckpoint: automaticCheckpointName,
    stepUp: {
      verifyStepUp: (...given: unknown[]) => {
        recorded.events.push('password');
        recorded.stepUpArguments.push(given.length);
        return options.stepUpFails === undefined ? Promise.resolve() : Promise.reject(options.stepUpFails);
      },
    },
    transactions,
    audit: createAuditService({ audit: audit.audit }),
    cache: createConfigVersionCache(),
  });
  const request = { password: RIGHT, baseVersion: 1, baseMasterState: hashMasterSnapshot(today) };
  return { service, recorded, request };
}

describe('QLT-01: the revert locks the materials it will remove, after the table locks and before it counts', () => {
  const today = withMaterials([material(KEPT), material(ADDED_LATER), material(DELETED_THEN)]);
  // The target holds KEPT live and DELETED_THEN already deleted, and does not hold ADDED_LATER at all: the revert removes two live rows of two kinds.
  const target = withMaterials([material(KEPT), material(DELETED_THEN, { deletedAt: '2026-11-01T00:00:00.000Z' })]);

  it('removedMaterialIds names both kinds: a live material the target lacks, and a live material the target holds as deleted', () => {
    expect([...removedMaterialIds(today, target)].sort()).toEqual([ADDED_LATER, DELETED_THEN].sort());
  });

  it('runs the target lock, the six table locks, the row locks on exactly those materials, the count under the locks, then the password, then the apply (Addendum 5 point 1: no early read, no count before the locks)', async () => {
    const w = world(today, target);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.events).toEqual(['lock-target', 'lock-masters', 'list-customers', 'lock-materials', 'count-under-locks', 'password', 'apply']);
    expect([...defined(w.recorded.locked[0])].sort()).toEqual([ADDED_LATER, DELETED_THEN].sort());
  });

  it('takes no row lock when no material is removed', async () => {
    const same = withMaterials([material(KEPT)]);
    const changed: MasterSnapshot = { ...same, processItems: same.processItems.map((item) => ({ ...item, defaultValue: '2.0000' })) };
    const w = world(changed, same);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.events).not.toContain('lock-materials');
    expect(w.recorded.events).toContain('apply');
  });

  it('runs the revert in READ COMMITTED (DL-960 C14): the count after the row locks must take a fresh snapshot', async () => {
    const w = world(today, target);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.isolations).toEqual(['read-committed']);
  });
});

describe('AQP-671 (architect analysis, transaction budget): the revert transaction has its own budget', () => {
  it('runs with REVERT_TRANSACTION_BUDGET (5 s to wait, 20 s to run, 10 s per statement): at the NFR-011 volume the revert is a legitimately long transaction, as the import\'s confirm is, and the runner\'s 10 s default was set for short ones (DL-962 C33)', async () => {
    const w = world(withMaterials([material(KEPT), material(ADDED_LATER)]), withMaterials([material(KEPT)]));
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.budgets).toEqual([REVERT_TRANSACTION_BUDGET]);
  });
});

describe('AQP-671 A4 (architect analysis): the apply reads the customer cells from the stored snapshot', () => {
  it('is told the ID of the snapshot the locked checkpoint names, and sends no cells of its own', async () => {
    const w = world(withMaterials([material(KEPT), material(ADDED_LATER)]), withMaterials([material(KEPT)]));
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.applied).toHaveLength(1);
    expect(defined(w.recorded.applied[0]).snapshotId).toBe(TARGET_SNAPSHOT_ID);
  });
});

describe('Addendum 5 point 1 (DL-962 C30, C32): one read under the locks, the password after the plan', () => {
  const today = withMaterials([material(KEPT), material(ADDED_LATER)]);
  const target = withMaterials([material(KEPT)]);

  it('reads the target\'s stored snapshot once, under the locks: no early read, so the interim reuse of the snapshot (A2) is gone', async () => {
    const w = world(today, target);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.storedReads).toEqual([TARGET_SNAPSHOT_ID]);
  });

  it('(g) calls verifyStepUp once, without a transaction (two arguments: the caller and the password), after the plan and before any write', async () => {
    const w = world(today, target);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.stepUpArguments).toEqual([2]);
    const events = w.recorded.events;
    expect(events.indexOf('password')).toBeGreaterThan(events.indexOf('count-under-locks'));
    expect(events.indexOf('password')).toBeLessThan(events.indexOf('apply'));
  });

  it('a checkpoint that is none or hidden is 404 at the first statement: no table lock, no read, no password', async () => {
    const w = world(today, target, undefined, { targetHidden: true });
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request)).rejects.toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(w.recorded.events).toEqual(['lock-target']);
    expect(w.recorded.storedReads).toEqual([]);
  });

  it('a base that moved is 409 REVERT_BASE_CHANGED after the locks and before the password is asked', async () => {
    const w = world(today, target);
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, { ...w.request, baseVersion: 2 })).rejects.toMatchObject({ httpStatus: 409, code: REVERT_BASE_CHANGED_CODE });
    expect(w.recorded.events).toEqual(['lock-target', 'lock-masters', 'list-customers']);
    expect(w.recorded.stepUpArguments).toEqual([]);
  });

  it('a target equal to today is 409 NOTHING_TO_REVERT: the password is not asked, and nothing is applied', async () => {
    const same = world(today, today);
    await expect(same.service.revertToCheckpoint(ADMIN, TARGET_ID, same.request)).rejects.toMatchObject({ httpStatus: 409, code: 'NOTHING_TO_REVERT' });
    expect(same.recorded.stepUpArguments).toEqual([]);
    expect(same.recorded.events).not.toContain('apply');
  });

  it('a target that cannot be used is 422 REVERT_REFUSED at the count, under the locks: the password is not asked, and nothing is applied (#1203 review SQ-04)', async () => {
    const refused = world(today, target, undefined, { openEstimatesByMaterial: new Map([[ADDED_LATER, 1]]) });
    await expect(refused.service.revertToCheckpoint(ADMIN, TARGET_ID, refused.request)).rejects.toMatchObject({ httpStatus: 422, code: 'REVERT_REFUSED' });
    expect(refused.recorded.stepUpArguments).toEqual([]);
    expect(refused.recorded.events).toEqual(['lock-target', 'lock-masters', 'list-customers', 'lock-materials', 'count-under-locks']);
  });

  it('lists the customers on the revert\'s own transaction, under the six table locks and before the password (QLT-03 of the review of PR 1218)', async () => {
    const w = world(today, target);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    const events = w.recorded.events;
    expect(events.indexOf('list-customers')).toBeGreaterThan(events.indexOf('lock-masters'));
    expect(events.indexOf('list-customers')).toBeLessThan(events.indexOf('password'));
    expect(w.recorded.customerListTx).toHaveLength(1);
    expect(w.recorded.customerListTx[0]).toBeDefined();
    expect(w.recorded.customerListTx[0]).toBe(w.recorded.lockTx[0]);
  });

  it('a customer with no rate row that is not in the base the screen showed is 409 REVERT_BASE_CHANGED before the password; the base that holds it goes through (QLT-02 of the review of PR 1218)', async () => {
    const created = '00000000-0000-4000-8000-0000000000f1';
    const stale = world(today, target, undefined, { customerIds: [created] });
    // `stale.request` is the base of a preview made before the customer existed: the snapshot's hash, which a customer with no rate row does not move.
    await expect(stale.service.revertToCheckpoint(ADMIN, TARGET_ID, stale.request)).rejects.toMatchObject({ httpStatus: 409, code: REVERT_BASE_CHANGED_CODE });
    expect(stale.recorded.stepUpArguments).toEqual([]);
    expect(stale.recorded.events).not.toContain('apply');

    const seen = world(today, target, undefined, { customerIds: [created] });
    await seen.service.revertToCheckpoint(ADMIN, TARGET_ID, { ...seen.request, baseMasterState: hashRevertBase(today, [created]) });
    expect(seen.recorded.events).toContain('apply');
  });

  const STEP_UP_ERRORS: ReadonlyArray<readonly [string, Error, number]> = [
    ['StepUpFailed', new StepUpFailed('That password is not correct.'), 422],
    ['StepUpLocked', new StepUpLocked('Too many wrong passwords.'), 429],
    ['UnauthorizedError (the person is no longer active)', new UnauthorizedError(), 401],
  ];

  it.each(STEP_UP_ERRORS)('(e) %s raised inside the transaction reaches the route as itself, never as REVERT_BASE_CHANGED, and nothing is applied', async (_name, error, status) => {
    const w = world(today, target, undefined, { stepUpFails: error });
    const failure = await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request).then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(failure).toBe(error);
    expect(failure).toHaveProperty('httpStatus', status);
    expect(w.recorded.events).not.toContain('apply');
  });
});

describe('QLT-05: a lost race inside the revert transaction is REVERT_BASE_CHANGED (409), nothing else is', () => {
  const today = withMaterials([material(KEPT), material(ADDED_LATER)]);
  const target = withMaterials([material(KEPT)]);
  const LOST_RACES: ReadonlyArray<readonly [string, Error]> = [
    ['a top-level 40P01', Object.assign(new Error('deadlock detected'), { code: '40P01' })],
    ['a top-level 40001', Object.assign(new Error('could not serialize access'), { code: '40001' })],
    ['Prisma P2034', Object.assign(new Error('write conflict'), { code: 'P2034' })],
    ['the P2010 raw shape (cause 40P01)', Object.assign(new Error('Raw query failed.'), { code: 'P2010', meta: { driverAdapterError: { cause: { originalCode: '40P01' } } } })],
    ['a wrapper whose cause is a deadlock', new Error('wrapper', { cause: Object.assign(new Error('deadlock detected'), { code: '40P01' }) })],
  ];

  it.each(LOST_RACES)('answers 409 REVERT_BASE_CHANGED for %s', async (_name, error) => {
    const w = world(today, target, error);
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request)).rejects.toMatchObject({ httpStatus: 409, code: REVERT_BASE_CHANGED_CODE });
  });

  it('lets any other error through unchanged', async () => {
    const error = Object.assign(new Error('boom'), { code: '23505' });
    const w = world(today, target, error);
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request)).rejects.toBe(error);
  });
});

describe('#1203 review SQ-01 and SQ-02: a busy database is 503, never a generic 500 and never REVERT_BASE_CHANGED', () => {
  const today = withMaterials([material(KEPT), material(ADDED_LATER)]);
  const target = withMaterials([material(KEPT)]);

  it.each([
    ['Prisma P2028 (the transaction ran past its budget)', Object.assign(new Error('Transaction already closed'), { code: 'P2028' })],
    ['a wrapper whose cause is P2028', new Error('wrapper', { cause: Object.assign(new Error('Transaction already closed'), { code: 'P2028' }) })],
  ])('SQ-01: %s from the revert transaction is 503 DATABASE_BUSY', async (_name, error) => {
    const w = world(today, target, error);
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request)).rejects.toMatchObject({ httpStatus: 503, code: 'DATABASE_BUSY', cause: error });
  });

  it.each([
    ['a deadlock (40P01)', Object.assign(new Error('deadlock detected'), { code: '40P01' })],
    ['a serialization failure (40001)', Object.assign(new Error('could not serialize access'), { code: '40001' })],
    ['a transaction Prisma ended (P2028)', Object.assign(new Error('Transaction already closed'), { code: 'P2028' })],
    ['a statement PostgreSQL cancelled (57014)', Object.assign(new Error('canceling statement due to statement timeout'), { code: '57014' })],
    ['a pool that did not give a connection in time', new Error('timeout exceeded when trying to connect')],
  ])('SQ-02: %s raised by the password check is 503 DATABASE_BUSY, not REVERT_BASE_CHANGED, and nothing is applied', async (_name, error) => {
    const w = world(today, target, undefined, { stepUpFails: error });
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request)).rejects.toMatchObject({ httpStatus: 503, code: 'DATABASE_BUSY', cause: error });
    expect(w.recorded.events).not.toContain('apply');
  });

  it('SQ-02: an error of the password check that is none of those passes through unchanged', async () => {
    const error = new Error('boom');
    const w = world(today, target, undefined, { stepUpFails: error });
    await expect(w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request)).rejects.toBe(error);
  });
});
