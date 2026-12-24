import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { MATERIAL_DELETED_CODE } from '@/lib/estimate/calculate-words';
import { FieldValidationError } from '@/lib/errors';
import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createEstimateNodeRepository } from '@/server/repositories/estimate-node-repository';
import { createEstimateRepository } from '@/server/repositories/estimate-repository';
import { createImageRepository } from '@/server/repositories/image-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import type { TransactionRunner } from '@/server/repositories/transaction';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache, getCurrentVersion, getVersionById } from '@/server/services/config-service';
import { CHOOSE_MATERIAL_MESSAGE } from '@/server/services/estimate-inputs';
import { createEstimateService, type EstimateService, type EstimateViewer } from '@/server/services/estimate-service';
import { createStepUpService } from '@/server/services/step-up-service';
import { createUnlockService, type UnlockService } from '@/server/services/unlock-service';

import { auditOf, currentCalculationOf, engineerOf, requestFor, untilALockWaits } from '../../support/approval-helpers';
import { openApprovedWorld, type ApprovedWorld } from '../../support/approved-world';
import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher } from '../../support/builders/user';
import { completePartInputs } from '../../support/complete-part';
import { idOf } from '../../support/calculation-database';
import { defined } from '../../support/defined';
import { createHoldingRunner } from '../../support/hold-before-commit';
import { makePart } from '../../support/make-part';
import { seedConfig } from '../../support/seed-config';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../../support/revert-dependencies';

/**
 * AQP-671, #1203 review QLT-01 (Critical) and ADR-022 Addendum 3 point 7f, against real PostgreSQL in a throwaway database, as the runtime role, with the real revert service, the real estimate service and the real
 * Unlock: **the revert locks the materials it will remove before it counts the open estimates that use them**, so refusal (a) (BR-053: no open estimate is left using a deleted material) cannot be bypassed by a part
 * save that is in flight. A part writer holds its material `FOR SHARE`, which does not conflict with the revert's table locks, so only a row lock taken by the revert (`lockMaterialsForRemoval`, step 4 of the statement
 * order, after the six table locks and before the count) makes the revert wait for the save and count what it saved.
 *
 * Three fixed interleavings (point 7f's tests), each with the held side finishing its work and waiting, uncommitted, until the test lets it go (`tests/support/hold-before-commit.ts`):
 *   1. **a part save first**: the revert waits on the material, the save commits, and the revert is refused (422 `REVERT_REFUSED`, the material named) with every table as it was;
 *   2. **the revert first**: a part save naming the material waits for it, the revert commits, and the save is refused with "Choose a material" (the material is deleted);
 *   3. **an Unlock whose parts name two materials the revert removes**, in both orders: no `40P01` (every multi-material lock in the product is taken in ascending ID order), and each side's answer is as designed.
 *
 * Every name, password and figure is invented (ADR-014).
 */

let world: ApprovedWorld;
let checkpoints: ConfigCheckpointService;
let admin: ConfigEditCaller;
let counter = 0;

const RIGHT = 'Tn4#vLm8@Qz-material-lock';
const REASON = 'Invented reason for the unlock.';
const MATERIAL_FIELD = idOf('E');

const db = () => world.db;
const readMasters = () => createMasterSnapshotRepository(db().prisma).readMasterSnapshot();
const configurations = () => createConfigRepository(db().prisma);

/** The checkpoint service over the real repositories, on the transaction runner given (the real one, or one that holds before commit). */
function buildCheckpoints(transactions: TransactionRunner = db().transactions): ConfigCheckpointService {
  return createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: createConfigCheckpointRepository(db().prisma),
    masters: db().masterRepository,
    ...revertDependenciesOver(db().prisma),
    stepUp: createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET }),
    transactions,
    audit: db().audit,
    cache: createConfigVersionCache(),
  });
}

/** The estimate service over the transaction runner given: the part save of these tests. */
const estimateServiceOver = (transactions: TransactionRunner): EstimateService =>
  createEstimateService({
    estimates: createEstimateRepository(db().prisma),
    nodes: createEstimateNodeRepository(db().prisma),
    images: createImageRepository(db().prisma),
    transactions,
    materials: db().masterRepository,
    currentConfiguration: () => Promise.resolve(seedConfig),
    configurationById: () => Promise.resolve(seedConfig),
  });

/** The unlock service of the world, over the transaction runner given. */
function unlockOver(transactions: TransactionRunner): UnlockService {
  const cache = createConfigVersionCache();
  return createUnlockService({
    estimates: db().estimates,
    approvals: db().approvals,
    calculations: db().calculations,
    masters: db().masterRepository,
    configuration: { current: () => getCurrentVersion(configurations(), cache), byId: (id: string) => getVersionById(configurations(), id, cache) },
    transactions,
    workflow: { transition: db().estimateService.transition, audit: db().audit },
  });
}

const gate = () => {
  let release: () => void = () => undefined;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let reachedHolding: () => void = () => undefined;
  const isHolding = new Promise<void>((resolve) => {
    reachedHolding = resolve;
  });
  return { hold, release, isHolding, reachedHolding };
};

/** Is any session of this database waiting for a lock? */
async function someoneIsWaitingForALock(): Promise<boolean> {
  const { rows } = await db().owner.query<{ waiting: number }>(
    `SELECT count(*)::int AS waiting FROM pg_locks l WHERE NOT l.granted AND l.pid IN (SELECT pid FROM pg_stat_activity WHERE datname = current_database())`,
  );
  return defined(rows[0]).waiting > 0;
}

/** Every row of the tables a revert writes, as one digest each. A refusal leaves each of them as it was. */
async function fingerprint(): Promise<Record<string, string>> {
  const tables = ['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates', 'config_versions', 'config_checkpoints', 'master_snapshots', 'audit_log'];
  const result: Record<string, string> = {};
  for (const table of tables) {
    const { rows } = await db().owner.query<{ digest: string }>(`SELECT coalesce(md5(string_agg(t::text, '|' ORDER BY t::text)), 'empty') AS digest FROM ${table} t`);
    result[table] = defined(rows[0]).digest;
  }
  return result;
}

const latestNumber = async (): Promise<number> => defined((await db().owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions')).rows[0]).number;
const requestNow = async () => ({ password: RIGHT, baseVersion: await latestNumber(), baseMasterState: hashMasterSnapshot(await readMasters()) });
const isDeleted = async (materialId: string): Promise<boolean> =>
  defined((await db().owner.query<{ deleted: boolean }>('SELECT deleted_at IS NOT NULL AS deleted FROM materials WHERE id = $1::uuid', [materialId])).rows[0]).deleted;

/** A checkpoint on today's masters, and then `count` materials added after it: the revert to the checkpoint removes each of them. */
async function baselineThenMaterials(count: number): Promise<{ readonly baseline: string; readonly materials: ReadonlyArray<{ readonly id: string; readonly name: string }> }> {
  counter += 1;
  const baseline = await saveMasterCheckpointByHand(db(), admin.user.id, `Invented Lock Baseline ${String(counter)}`);
  const materials: Array<{ id: string; name: string }> = [];
  for (let index = 0; index < count; index += 1) {
    const created = await db().mastersService.createMaterial(world.admin, {
      materialInDrawing: `Invented lock plate ${String(counter)}-${String(index + 1)}`,
      materialConsidered: 'Invented lock steel',
      pricePerKg: '60',
      specificGravity: '7.85',
      scrapRate: '25',
    });
    materials.push({ id: created.id, name: created.materialInDrawing });
  }
  return { baseline, materials };
}

/** A Draft estimate of the Engineer's with one empty part, which a part save then gives a material. */
async function draftWithEmptyPart(): Promise<{ readonly estimateId: string; readonly nodeId: string; readonly viewer: EstimateViewer }> {
  const estimateId = await db().addEstimate({ engineer: true });
  const nodeId = await makePart(db().owner, await db().addPart(estimateId, { parentId: null, sortIndex: 0, inputs: {} }));
  return { estimateId, nodeId, viewer: engineerOf(db()) };
}

const partInputs = async (nodeId: string): Promise<unknown> => defined((await db().owner.query<{ inputs: unknown }>('SELECT inputs FROM estimate_nodes WHERE id = $1::uuid', [nodeId])).rows[0]).inputs;
const revisionOf = async (nodeId: string): Promise<number> => defined((await db().owner.query<{ revision: number }>('SELECT revision FROM estimate_nodes WHERE id = $1::uuid', [nodeId])).rows[0]).revision;

/** An estimate whose two parts name two different materials, calculated and approved: an Unlock of it locks both materials. */
async function approvedOver(materials: ReadonlyArray<{ readonly id: string }>): Promise<string> {
  const treatment = await db().mastersService.createTreatment(world.admin, { name: `Invented lock gloss ${String(counter)}` });
  const estimateId = await db().addEstimate({ engineer: true });
  let parentId: string | null = null;
  for (const [index, material] of materials.entries()) {
    const inputs = {
      ...completePartInputs(),
      [MATERIAL_FIELD]: material.id,
      [idOf('G')]: { id: treatment.id, text: treatment.name },
      [idOf('H')]: '3',
      [idOf('AP')]: '10',
      [idOf('D')]: `Invented lock part ${String(index + 1)}`,
    };
    parentId = await db().addPart(estimateId, { parentId, sortIndex: 0, inputs });
  }
  await db().service.calculate(engineerOf(db()), estimateId);
  await db().approvalService.approve(world.lead, estimateId, requestFor(db(), await currentCalculationOf(db(), estimateId)));
  return estimateId;
}

beforeAll(async () => {
  world = await openApprovedWorld();
  await db().owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createTestHasher().hash(RIGHT), world.admin.actorId]);
  admin = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000beef' };
  checkpoints = buildCheckpoints();
}, 300_000);

afterAll(async () => {
  await world.db.close();
});

describe('QLT-01 (Critical), a part save first: the revert waits for the material the save holds, counts what the save stored, and is refused', () => {
  it('answers 422 REVERT_REFUSED with the material named, leaves the material live and every table as it was', async () => {
    const { baseline, materials } = await baselineThenMaterials(1);
    const material = defined(materials[0]);
    const part = await draftWithEmptyPart();
    const saving = gate();
    const save = estimateServiceOver(createHoldingRunner(db(), saving.hold, saving.reachedHolding)).saveInputs(part.viewer, part.estimateId, {
      nodeId: part.nodeId,
      revision: await revisionOf(part.nodeId),
      values: { [MATERIAL_FIELD]: material.id },
    });
    // If the save fails before it holds, the race rejects with its error and the test says why.
    await Promise.race([saving.isHolding, save]);

    const request = await requestNow();
    const before = await fingerprint();
    const reverting = checkpoints.revertToCheckpoint(admin, baseline, request).then(
      () => undefined,
      (error: unknown) => error,
    );
    // The revert has taken its table locks and waits on the material the save holds; only then is the save let go.
    await untilALockWaits(db());
    saving.release();
    await save;
    const refusal = (await reverting) as (Error & { refusals?: { materialsInUse: { total: number; rows: Array<{ name: string; openEstimates: number }> } } }) | undefined;

    expect(refusal, 'the revert was not refused: it removed a material that a part save named').toMatchObject({ httpStatus: 422, code: 'REVERT_REFUSED' });
    expect(defined(refusal?.refusals).materialsInUse).toEqual({ total: 1, rows: [{ name: material.name, openEstimates: 1 }] });
    expect(await isDeleted(material.id)).toBe(false);
    expect(await partInputs(part.nodeId)).toEqual({ [MATERIAL_FIELD]: material.id });
    expect(await fingerprint()).toEqual(before);
  });
});

describe('QLT-01, the revert first: a part save that names a material the revert has removed waits for it, and is refused', () => {
  it('the save finds the material deleted once the revert commits ("Choose a material"), and the part keeps no material', async () => {
    const { baseline, materials } = await baselineThenMaterials(1);
    const material = defined(materials[0]);
    const part = await draftWithEmptyPart();
    const reverting = gate();
    const revert = buildCheckpoints(createHoldingRunner(db(), reverting.hold, reverting.reachedHolding)).revertToCheckpoint(admin, baseline, await requestNow());
    await Promise.race([reverting.isHolding, revert]);

    let saveDone = false;
    const save = estimateServiceOver(db().transactions)
      .saveInputs(part.viewer, part.estimateId, { nodeId: part.nodeId, revision: await revisionOf(part.nodeId), values: { [MATERIAL_FIELD]: material.id } })
      .finally(() => {
        saveDone = true;
      });
    await expect.poll(async () => saveDone || (await someoneIsWaitingForALock()), { message: 'the save waits for the material the revert has locked, or has finished' }).toBe(true);
    expect(saveDone, 'the save did not wait for the revert').toBe(false);
    // The refusal is captured before the release, so it is never an unhandled rejection (DEF-039).
    const refused = save.catch((error: unknown) => error);
    reverting.release();
    await revert;
    const refusal = await refused;

    expect(refusal).toBeInstanceOf(FieldValidationError);
    expect(refusal instanceof FieldValidationError && refusal.fields).toEqual([{ field: MATERIAL_FIELD, message: CHOOSE_MATERIAL_MESSAGE }]);
    expect(await isDeleted(material.id)).toBe(true);
    expect(await partInputs(part.nodeId)).toEqual({});
  });
});

describe('QLT-01, ascending order: an Unlock whose parts name two materials the revert removes, started in both orders, meets no deadlock', () => {
  it('the Unlock first: it holds both materials, the revert waits, then counts the estimate the Unlock has opened and refuses (422), and nothing is deleted', async () => {
    const { baseline, materials } = await baselineThenMaterials(2);
    const estimateId = await approvedOver(materials);
    const unlocking = gate();
    const unlock = unlockOver(createHoldingRunner(db(), unlocking.hold, unlocking.reachedHolding)).unlock(world.lead, estimateId, { reason: REASON, audit: auditOf(db()) });
    await Promise.race([unlocking.isHolding, unlock]);

    const request = await requestNow();
    const reverting = checkpoints.revertToCheckpoint(admin, baseline, request).then(
      () => undefined,
      (error: unknown) => error,
    );
    await untilALockWaits(db());
    unlocking.release();
    await unlock;
    const refusal = (await reverting) as (Error & { refusals?: { materialsInUse: { total: number } } }) | undefined;

    expect(refusal, 'no deadlock, and no revert over an estimate the Unlock has just opened').toMatchObject({ httpStatus: 422, code: 'REVERT_REFUSED' });
    expect(defined(refusal?.refusals).materialsInUse.total).toBe(2);
    for (const material of materials) expect(await isDeleted(material.id)).toBe(false);
  });

  it('the revert first: it holds both materials, the Unlock waits at the lower ID, then finds a material deleted (409 MATERIAL_DELETED), and the estimate stays approved', async () => {
    const { baseline, materials } = await baselineThenMaterials(2);
    const estimateId = await approvedOver(materials);
    const reverting = gate();
    const revert = buildCheckpoints(createHoldingRunner(db(), reverting.hold, reverting.reachedHolding)).revertToCheckpoint(admin, baseline, await requestNow());
    await Promise.race([reverting.isHolding, revert]);

    let unlockDone = false;
    const unlock = unlockOver(db().transactions)
      .unlock(world.lead, estimateId, { reason: REASON, audit: auditOf(db()) })
      .finally(() => {
        unlockDone = true;
      });
    await expect.poll(async () => unlockDone || (await someoneIsWaitingForALock()), { message: 'the Unlock waits for a material the revert has locked, or has finished' }).toBe(true);
    expect(unlockDone, 'the Unlock did not wait for the revert').toBe(false);
    const refused = unlock.catch((error: unknown) => error);
    reverting.release();
    await revert;

    expect(await refused).toMatchObject({ httpStatus: 409, code: MATERIAL_DELETED_CODE });
    for (const material of materials) expect(await isDeleted(material.id)).toBe(true);
    const { rows } = await db().owner.query<{ status: string }>('SELECT status::text AS status FROM estimates WHERE id = $1::uuid', [estimateId]);
    expect(rows).toEqual([{ status: 'APPROVED' }]);
  });
});
