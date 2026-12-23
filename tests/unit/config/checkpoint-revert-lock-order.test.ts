import { describe, expect, it } from 'vitest';

import { automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot, SnapshotMaterial } from '@/lib/config/master-snapshot';
import { removedMaterialIds } from '@/lib/config/revert-plan';
import type { ConfigRepository, ConfigVersionRecord } from '@/server/repositories/config-repository';
import type { MasterRevertRepository } from '@/server/repositories/master-revert-repository';
import type { TransactionOptions, TransactionRunner } from '@/server/repositories/transaction';
import { createAuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { REVERT_BASE_CHANGED_CODE } from '@/lib/errors';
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
  readonly locked: Array<ReadonlyArray<string>>;
}

/** The service over spies: a target that holds master data (`target`), today's masters (`today`), and every call of the revert's statements logged in order. */
function world(today: MasterSnapshot, target: MasterSnapshot, rejectTransactionWith?: unknown) {
  const recorded: Recorded = { events: [], isolations: [], locked: [] };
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
      return Promise.resolve({ id: TARGET_ID, name: 'Invented Unit Target', versionId: VERSION_ID, versionNumber: 1, masterSnapshotId: TARGET_SNAPSHOT_ID, kind: 'MANUAL' as const });
    },
    readStoredSnapshot: () => Promise.resolve(target),
  };
  const masterRevert: MasterRevertRepository = {
    lockMasters: () => {
      recorded.events.push('lock-masters');
      return Promise.resolve();
    },
    lockMaterialsForRemoval: (ids) => {
      recorded.events.push('lock-materials');
      recorded.locked.push(ids);
      return Promise.resolve();
    },
    countOpenEstimatesByMaterial: (_ids, tx) => {
      recorded.events.push(tx === undefined ? 'count-early' : 'count-under-locks');
      return Promise.resolve(new Map());
    },
    listHeldNames: () => Promise.resolve({ materials: [], treatments: [] }),
    applyMasterSnapshot: () => {
      recorded.events.push('apply');
      return Promise.resolve();
    },
  };
  const audit = createFakeAuditWorld();
  const transactions: TransactionRunner = {
    run: (work, options) => {
      recorded.isolations.push(options?.isolation);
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
      verifyStepUp: () => {
        recorded.events.push('password');
        return Promise.resolve();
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

  it('runs the target lock, the six table locks, the row locks on exactly those materials, then the count under the locks, then the apply; the early count (before the password) takes no lock', async () => {
    const w = world(today, target);
    await w.service.revertToCheckpoint(ADMIN, TARGET_ID, w.request);
    expect(w.recorded.events).toEqual(['count-early', 'password', 'lock-target', 'lock-masters', 'lock-materials', 'count-under-locks', 'apply']);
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
