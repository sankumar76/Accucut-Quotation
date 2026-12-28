import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { hashMasterSnapshot, hashRevertBase } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import type { AutomaticCheckpointNamer } from '@/lib/config/revert-plan-types';
import { UNLOCK_MATERIAL_DELETED_MESSAGE } from '@/lib/estimate/unlock-words';
import { MATERIAL_DELETED_CODE } from '@/lib/estimate/calculate-words';
import { StepUpFailed, StepUpLocked } from '@/lib/errors';
import { systemClock } from '@/lib/time';
import { stepUpThrottleKey } from '@/server/auth/throttle-key';
import { createConfigCheckpointRepository, type ConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createCustomerImportMethods } from '@/server/repositories/customer-import-repository';
import type { TransactionRunner } from '@/server/repositories/transaction';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import type { AuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigStructureService } from '@/server/services/config-structure-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createCustomerImportConfirmer } from '@/server/services/customer-import-confirm-service';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';
import { createCustomerImportService } from '@/server/services/customer-import-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { auditOf, currentCalculationOf, requestFor, statusOf, untilALockWaits } from '../../support/approval-helpers';
import { approvedValuesOf, calculatedEstimateOf, changeTheMasters, openApprovedWorld, totalOfANewCalculation, type ApprovedWorld } from '../../support/approved-world';
import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher } from '../../support/builders/user';
import { buildCustomerWorkbook } from '../../support/customer-workbook';
import { defined } from '../../support/defined';
import { inputAfterAx } from '../../support/insert-specs';
import { createHoldingRunner } from '../../support/hold-before-commit';
import { inProcessBuilder } from '../../support/in-process-builder';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../../support/revert-dependencies';

/**
 * AQP-671 (CR-03 C3-3a; ADR-022 Decision 3 and Addenda 1 and 2; DL-952 C2 and C3, DL-957 C6) at the service, against real PostgreSQL in a throwaway database, as the runtime role, with the real step-up, the real
 * audit service and the real master services: **a revert to a checkpoint that holds master data**. A checkpoint is saved on today's masters; the Admin's services then change every master and store a version; the
 * revert brings both back in one transaction, after an automatic checkpoint of today's state, and its undo brings today's state back exactly. What it must not do is what is asserted around it: an open estimate
 * using a material it would remove refuses it before any password, an approved estimate and its file are untouched, a Draft's next calculation reads the restored rates, a failed audit entry takes everything back
 * (the masters, the snapshot, the automatic checkpoint), two reverts or a revert and a master edit leave one winner and no half state, and a revert that holds the checkpoint row takes the permanent delete's lock
 * test (DL-957 C6 case 5) in both orders. Every name and password is invented, and every figure is a placeholder (ADR-014).
 *
 * A revert takes the six table locks before it reads anything, so it does not meet the `40001` that `upsertMasterSnapshot` can raise under REPEATABLE READ when C3-2's save races another writer: the revert's own
 * conflicts are `40P01` (answered as 409 `REVERT_BASE_CHANGED`) and `55P03` (a lock not granted within a lock timeout: not in `isConcurrencyFailure`, so it is not answered as 409; only a test role with a `lock_timeout` raises it).
 */

let world: ApprovedWorld;
let checkpoints: ConfigCheckpointService;
let structure: ReturnType<typeof createConfigStructureService>;
let admin: ConfigEditCaller;
const asked = { count: 0 };

const RIGHT = 'Tn4#vLm8@Qz-masters';
const WRONG = 'Not-the-right-1!';
const REASON = 'Invented reason for the unlock.';
const LOCK_NOT_AVAILABLE = '55P03';

const db = () => world.db;
const configurations = () => createConfigRepository(db().prisma);
const builder = () => createMasterSnapshotRepository(db().prisma);
const readMasters = (): Promise<MasterSnapshot> => builder().readMasterSnapshot();
/** The base the preview would give for today's masters, by the product's own function: the snapshot's hash, plus any customer with no rate row. */
const masterStateNow = async (): Promise<string> => hashRevertBase(await readMasters(), await createMasterRevertRepository(db().prisma).listCustomerIds());

function stepUp() {
  const real = createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  return {
    verifyStepUp: (caller: Parameters<typeof real.verifyStepUp>[0], password: string) => {
      asked.count += 1;
      return real.verifyStepUp(caller, password);
    },
  };
}

/** The checkpoint service over the real repositories, with the real step-up and the audit service. */
function buildCheckpoints(over: { audit?: AuditService; namer?: AutomaticCheckpointNamer; transactions?: TransactionRunner; at?: Date; checkpoints?: ConfigCheckpointRepository } = {}): ConfigCheckpointService {
  const real = stepUp();
  return createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: over.checkpoints ?? createConfigCheckpointRepository(db().prisma),
    masters: db().masterRepository,
    ...revertDependenciesOver(db().prisma),
    ...(over.namer === undefined ? {} : { nameAutomaticCheckpoint: over.namer }),
    // `at` pins the time in the automatic name, so a test can plant the names the revert will try (the real name reads the transaction's own minute).
    ...(over.at === undefined ? {} : { nameAutomaticCheckpoint: ({ targetName, attempt }: { targetName: string; attempt: number }) => automaticCheckpointName({ targetName, at: defined(over.at), attempt }) }),
    stepUp: real,
    transactions: over.transactions ?? db().transactions,
    audit: over.audit ?? db().audit,
    cache: createConfigVersionCache(),
  });
}

/** An audit service whose `record` (the last statement of the revert) stops until `release` is called, so the revert's transaction stays open with every lock it holds. */
function holdingAudit(): { readonly audit: AuditService; readonly reached: Promise<void>; readonly release: () => void } {
  let release: () => void = () => undefined;
  let reach: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const reached = new Promise<void>((resolve) => {
    reach = resolve;
  });
  return {
    audit: {
      ...db().audit,
      record: async (tx, entry) => {
        reach();
        await held;
        return db().audit.record(tx, entry);
      },
    },
    reached,
    release,
  };
}

const masterCheckpoint = (name: string): Promise<string> => saveMasterCheckpointByHand(db(), admin.user.id, name);

const countOf = async (table: string): Promise<number> => Number(defined((await db().owner.query<{ count: string }>(`SELECT count(*) FROM ${table}`)).rows[0]).count);
const latestNumber = async (): Promise<number> => defined((await db().owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions')).rows[0]).number;
const versionSnapshot = async (number: number): Promise<unknown> => defined((await db().owner.query<{ snapshot: unknown }>('SELECT snapshot FROM config_versions WHERE number = $1', [number])).rows[0]).snapshot;
const revertEntries = async () =>
  (await db().owner.query<{ before: unknown; after: Record<string, unknown> }>("SELECT before, after FROM audit_log WHERE event = 'config.reverted' ORDER BY created_at, id")).rows;

/** Every row of the tables a revert writes, as one digest each, plus the three tables that hold its own record. A refusal or a rollback leaves each of them as it was. */
async function fingerprint(): Promise<Record<string, string>> {
  const tables = ['process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates', 'config_versions', 'config_checkpoints', 'master_snapshots', 'audit_log', 'estimates', 'estimate_nodes', 'calculations', 'approvals'];
  const result: Record<string, string> = {};
  for (const table of tables) {
    const { rows } = await db().owner.query<{ digest: string }>(`SELECT coalesce(md5(string_agg(t::text, '|' ORDER BY t::text)), 'empty') AS digest FROM ${table} t`);
    result[table] = defined(rows[0]).digest;
  }
  return result;
}

/** The target state: the masters that were there when the baseline checkpoint was saved, and the id of the material and the exchange rate the tests touch. */
const state = {
  baseline: '',
  baselineMasters: undefined as unknown as MasterSnapshot,
  baselineTotal: '',
  disturbedMasters: undefined as unknown as MasterSnapshot,
  disturbedTotal: '',
  materialId: '',
  lateEstimate: undefined as unknown as Awaited<ReturnType<typeof calculatedEstimateOf>>,
  undoCheckpointId: '',
  approvedBefore: undefined as unknown as Awaited<ReturnType<typeof approvedValuesOf>>,
};

beforeAll(async () => {
  world = await openApprovedWorld();
  const real = stepUp();
  const cache = createConfigVersionCache();
  structure = createConfigStructureService({ configurations: configurations(), masters: db().masterRepository, stepUp: real, transactions: db().transactions, audit: db().audit, cache });
  checkpoints = buildCheckpoints();
  await db().owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createTestHasher().hash(RIGHT), world.admin.actorId]);
  admin = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000beef' };

  // The baseline: an estimate over a material of its own, calculated, and a checkpoint on the masters as they are.
  const first = await calculatedEstimateOf(world);
  state.materialId = first.materialId;
  state.baselineTotal = await totalOfANewCalculation(world, state.materialId);
  state.baseline = await masterCheckpoint('Invented Masters Baseline');
  state.baselineMasters = await readMasters();

  // Every master changed through the Admin's services, a material and a treatment added with an estimate that uses them (open: Prepared), and a version stored.
  await changeTheMasters(world, state.materialId);
  state.lateEstimate = await calculatedEstimateOf(world);
  state.disturbedTotal = await totalOfANewCalculation(world, state.materialId);
  await structure.insertFields(admin, { spec: inputAfterAx({ label: 'Invented Masters Input' }), baseVersion: await latestNumber() });
  state.disturbedMasters = await readMasters();
}, 300_000);

afterAll(async () => {
  await world.db.close();
});

describe('the disturbance is real, so the revert has something to undo', () => {
  it('the figures a calculation reads from the masters changed, and today\'s masters are not the baseline\'s', () => {
    expect(state.disturbedTotal).not.toBe(state.baselineTotal);
    expect(hashMasterSnapshot(state.disturbedMasters)).not.toBe(hashMasterSnapshot(state.baselineMasters));
  });
});

describe('AC-C33a-1: a revert that would remove a material an open estimate uses is refused before the password, and nothing is written', () => {
  it('answers 422 REVERT_REFUSED with the material\'s name and the number of open estimates, and no figure; asks no password; every table is as it was', async () => {
    const before = await fingerprint();
    asked.count = 0;
    const refusal = (await checkpoints
      .revertToCheckpoint(admin, state.baseline, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })
      .catch((error: unknown) => error)) as Error & { refusals?: { materialsInUse: { total: number; rows: Array<{ name: string; openEstimates: number }> } } };
    expect(refusal).toMatchObject({ httpStatus: 422, code: 'REVERT_REFUSED' });
    expect(defined(refusal.refusals).materialsInUse).toEqual({ total: 1, rows: [{ name: state.lateEstimate.materialName, openEstimates: 1 }] });
    expect(Object.keys(defined(refusal.refusals)).sort()).toEqual(['fieldsWithoutRate', 'materialsInUse', 'nameCollisions']);
    expect(JSON.stringify(defined(refusal.refusals).materialsInUse)).not.toMatch(/price|scrap|gravity/i);
    expect(asked.count).toBe(0);
    expect(await fingerprint()).toEqual(before);
  });

  it('answers 409 REVERT_BASE_CHANGED, before the refusal, for a master state that is not today\'s (a master changed since the window was opened)', async () => {
    const before = await fingerprint();
    await expect(
      checkpoints.revertToCheckpoint(admin, state.baseline, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: hashMasterSnapshot(state.baselineMasters) }),
    ).rejects.toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    expect(await fingerprint()).toEqual(before);
  });

  it('a wrong password for a revert that is allowed stores nothing either (the estimate is approved first, so the material is no longer in use)', async () => {
    const calculation = await currentCalculationOf(db(), state.lateEstimate.estimateId);
    await db().approvalService.approve(world.lead, state.lateEstimate.estimateId, requestFor(db(), calculation));
    state.approvedBefore = await approvedValuesOf(world, state.lateEstimate.estimateId);
    const before = await fingerprint();
    await expect(checkpoints.revertToCheckpoint(admin, state.baseline, { password: WRONG, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })).rejects.toBeInstanceOf(StepUpFailed);
    expect(await fingerprint()).toEqual(before);
  });
});

describe('AC-C33a-2 to AC-C33a-8: the revert of configuration and masters, in one transaction after an automatic checkpoint', () => {
  let stateBefore: MasterSnapshot;
  let answer: Awaited<ReturnType<ConfigCheckpointService['revertToCheckpoint']>>;
  let estimateTables: Record<string, string>;

  it('answers the preview shapes: the configuration copy, the counts of each master list, and the undo checkpoint; the password is asked once', async () => {
    stateBefore = await readMasters();
    const tables = await fingerprint();
    estimateTables = Object.fromEntries(['estimates', 'estimate_nodes', 'calculations', 'approvals'].map((table) => [table, defined(tables[table])]));
    asked.count = 0;
    answer = await checkpoints.revertToCheckpoint(admin, state.baseline, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: hashMasterSnapshot(stateBefore) });
    expect(asked.count).toBe(1);
    expect(answer).toMatchObject({ scope: 'configuration-and-masters', configuration: { copiedFrom: 1, version: 3 }, estimates: null });
    const masters = defined(answer.masters);
    expect(masters.processRates.changed).toBeGreaterThan(0);
    expect(masters.materials.removed).toBe(1);
    expect(masters.treatments.removed).toBeGreaterThan(0);
    expect(masters.exchangeRates.changed).toBeGreaterThan(0);
    state.undoCheckpointId = answer.undoCheckpointId;
  });

  it('brings the masters back to the baseline exactly: the hash is the baseline\'s, the material added after is soft-deleted in the table and no longer in the snapshot (ADR-022 Addendum 4: live materials only)', async () => {
    expect(hashMasterSnapshot(await readMasters())).toBe(hashMasterSnapshot(state.baselineMasters));
    const { rows } = await db().owner.query<{ deleted: boolean }>('SELECT deleted_at IS NOT NULL AS deleted FROM materials WHERE id = $1::uuid', [state.lateEstimate.materialId]);
    expect(rows).toEqual([{ deleted: true }]);
    expect(await versionSnapshot(3)).toEqual(await versionSnapshot(1));
  });

  it('stored today\'s state as the automatic checkpoint first: its snapshot is the state before the revert, on the version that was latest, by the Admin', async () => {
    const { rows } = await db().owner.query<{ name: string; version: number; kind: string; created_by: string; content_hash: string }>(
      `SELECT c.name, v.number AS version, c.kind, c.created_by::text, s.content_hash
       FROM config_checkpoints c JOIN config_versions v ON v.id = c.config_version_id JOIN master_snapshots s ON s.id = c.master_snapshot_id WHERE c.id = $1::uuid`,
      [state.undoCheckpointId],
    );
    expect(rows).toEqual([{ name: expect.stringMatching(/^Before revert to 'Invented Masters Baseline', /), version: 2, kind: 'AUTO_BEFORE_REVERT', created_by: admin.user.id, content_hash: hashMasterSnapshot(stateBefore) }]);
  });

  it('wrote one config.reverted entry with the counts and the undo checkpoint, and no price, rate, formula or password', async () => {
    const entry = defined((await revertEntries()).at(-1));
    expect(entry.before).toEqual({ version: 2 });
    expect(entry.after).toEqual({ version: 3, copiedFrom: 1, masters: true, counts: answer.masters });
    expect(JSON.stringify(entry)).not.toMatch(/password|formula|price/i);
    expect(JSON.stringify(entry)).not.toContain(RIGHT);
  });

  it('touched no estimate, calculation or approval, and the approved estimate shows and exports exactly what it did', async () => {
    const tables = await fingerprint();
    for (const [table, digest] of Object.entries(estimateTables)) expect(tables[table], table).toBe(digest);
    expect(await approvedValuesOf(world, state.lateEstimate.estimateId)).toEqual(state.approvedBefore);
  });

  it('a Draft\'s next calculation reads the restored rates: the total is the baseline\'s again, and not the disturbed one', async () => {
    expect(await totalOfANewCalculation(world, state.materialId)).toBe(state.baselineTotal);
  });

  it('Unlock of the approved estimate whose material the revert soft-deleted is 409 MATERIAL_DELETED, in the unlock\'s words, with nothing written', async () => {
    const before = await fingerprint();
    await expect(world.unlock.unlock(world.lead, state.lateEstimate.estimateId, { reason: REASON, audit: auditOf(db()) })).rejects.toMatchObject({
      httpStatus: 409,
      code: MATERIAL_DELETED_CODE,
      message: UNLOCK_MATERIAL_DELETED_MESSAGE,
    });
    expect(await fingerprint()).toEqual(before);
    expect(await statusOf(db(), state.lateEstimate.estimateId)).toBe('APPROVED');
  });

  it('undoes it: a revert to the automatic checkpoint brings back the state from before, exactly (the same hash), and the version content of version 2', async () => {
    const undo = await checkpoints.revertToCheckpoint(admin, state.undoCheckpointId, { password: RIGHT, baseVersion: 3, baseMasterState: await masterStateNow() });
    expect(undo).toMatchObject({ scope: 'configuration-and-masters', configuration: { copiedFrom: 2, version: 4 } });
    expect(undo.undoCheckpointId).not.toBe(state.undoCheckpointId);
    expect(hashMasterSnapshot(await readMasters())).toBe(hashMasterSnapshot(stateBefore));
    expect(await versionSnapshot(4)).toEqual(await versionSnapshot(2));
    // The material the revert soft-deleted is back, (the configuration of version 2 has an input a new estimate must fill in, so no new calculation is made here).
    expect((await db().owner.query('SELECT 1 FROM materials WHERE id = $1::uuid AND deleted_at IS NULL', [state.lateEstimate.materialId])).rowCount).toBe(1);
  });
});

describe('AC-C33a-8: a revert that changes the masters only, and the same again', () => {
  let target = '';

  it('stores no version when the configuration is the same: the answer says so, the version stays, and the entry has no copiedFrom', async () => {
    target = await masterCheckpoint('Invented Masters Only');
    await db().owner.query("UPDATE exchange_rates SET inr_value = '77.7700' WHERE currency = 'USD'");
    const versions = await countOf('config_versions');
    const answer = await checkpoints.revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() });
    expect(answer).toMatchObject({ scope: 'configuration-and-masters', configuration: null });
    expect(defined(answer.masters).exchangeRates).toEqual({ changed: 1, added: 0, removed: 0 });
    expect(await countOf('config_versions')).toBe(versions);
    expect(defined((await revertEntries()).at(-1)).after).toMatchObject({ version: 4, copiedFrom: null, masters: true });
  });

  it('the same revert again is 409 NOTHING_TO_REVERT, asks no password and stores nothing', async () => {
    const before = await fingerprint();
    asked.count = 0;
    await expect(checkpoints.revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })).rejects.toMatchObject({
      httpStatus: 409,
      code: 'NOTHING_TO_REVERT',
    });
    expect(asked.count).toBe(0);
    expect(await fingerprint()).toEqual(before);
  });
});

describe('AC-C33a-7: the whole is one transaction, and two writers leave one winner', () => {
  let target = '';

  async function disturbOnce(value: string): Promise<void> {
    await db().owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'USD'", [value]);
  }

  it('a failed audit entry takes everything back: the masters, the snapshot, the automatic checkpoint and the version are as they were', async () => {
    target = await masterCheckpoint('Invented Rollback Target');
    await disturbOnce('55.5500');
    const before = await fingerprint();
    const failing = buildCheckpoints({ audit: { ...db().audit, record: () => Promise.reject(new Error('Invented audit failure.')) } });
    await expect(failing.revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })).rejects.toThrow('Invented audit failure.');
    expect(await fingerprint()).toEqual(before);
  });

  it('two reverts from the same base at once: one wins, the other is 409 REVERT_BASE_CHANGED, and one automatic checkpoint is stored (they queue on the table locks, so no gate is needed to make it a race)', async () => {
    const [first, second] = [buildCheckpoints(), buildCheckpoints()];
    const request = { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() };
    const automatic = await countOf('config_checkpoints');
    const outcomes = await Promise.allSettled([first.revertToCheckpoint(admin, target, request), second.revertToCheckpoint(admin, target, request)]);
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(defined(outcomes.find((outcome): outcome is PromiseRejectedResult => outcome.status === 'rejected')).reason).toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    expect(await countOf('config_checkpoints')).toBe(automatic + 1);
    expect(hashMasterSnapshot(await readMasters())).toBe(hashMasterSnapshot(await snapshotOf(target)));
  });

  it('a master edit that commits while the revert waits for the table locks wins: the revert sees the new state under the locks and is 409 REVERT_BASE_CHANGED, with nothing stored', async () => {
    await disturbOnce('56.5600');
    const request = { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() };
    await db().owner.query('BEGIN');
    try {
      await db().owner.query("UPDATE exchange_rates SET inr_value = '66.6600' WHERE currency = 'USD'");
      const reverting = checkpoints.revertToCheckpoint(admin, target, request).then(
        () => undefined,
        (error: unknown) => error,
      );
      await untilALockWaits(db());
      await db().owner.query('COMMIT');
      expect(await reverting).toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    } finally {
      await db().owner.query('ROLLBACK').catch(() => undefined);
    }
    const { rows } = await db().owner.query<{ value: string }>("SELECT inr_value::text AS value FROM exchange_rates WHERE currency = 'USD'");
    expect(rows).toEqual([{ value: '66.6600' }]);
  });

  async function snapshotOf(checkpointId: string): Promise<MasterSnapshot> {
    const { rows } = await db().owner.query<{ snapshot: MasterSnapshot }>('SELECT s.snapshot FROM config_checkpoints c JOIN master_snapshots s ON s.id = c.master_snapshot_id WHERE c.id = $1::uuid', [checkpointId]);
    return defined(rows[0]).snapshot;
  }
});

describe('DL-952 C3 and DL-957 C6 (j): a revert that holds its checkpoint, against the hide and the permanent delete', () => {
  const PURGE = 'SELECT public.purge_hidden_checkpoint($1::uuid)';
  let counter = 0;

  /** A state no checkpoint holds yet (a unique exchange rate), a checkpoint on it, and that checkpoint hidden, as the service's order is: the entry, then the UPDATE. */
  async function hiddenCheckpointOnToday(): Promise<{ id: string; snapshotId: string }> {
    counter += 1;
    await db().owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'USD'", [`${String(30 + counter)}.1234`]);
    const id = await masterCheckpoint(`Invented Hidden ${String(counter)}`);
    await auditEntry('config.checkpoint_hidden', id);
    await db().runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin.user.id]);
    const { rows } = await db().owner.query<{ snapshotId: string }>('SELECT master_snapshot_id::text AS "snapshotId" FROM config_checkpoints WHERE id = $1::uuid', [id]);
    return { id, snapshotId: defined(rows[0]).snapshotId };
  }

  async function auditEntry(event: string, checkpointId: string): Promise<void> {
    await db().runtime.query(
      `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
       VALUES ($1::uuid, 'Invented Admin', $2, 'config_checkpoint', $3::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0d')`,
      [admin.user.id, event, checkpointId],
    );
  }

  const exists = async (table: 'config_checkpoints' | 'master_snapshots', id: string): Promise<boolean> => (await db().owner.query(`SELECT 1 FROM ${table} WHERE id = $1::uuid`, [id])).rowCount === 1;

  /** A visible target to revert to, which differs from today's state and has today's configuration, so the revert is a masters-only one. */
  async function visibleTarget(name: string): Promise<string> {
    const id = await masterCheckpoint(name);
    await db().owner.query("UPDATE exchange_rates SET inr_value = '9.9900' WHERE currency = 'USD'");
    return id;
  }

  it('(a) the revert holds the row FOR SHARE first: a hide of that checkpoint waits for it (lock timeout), and goes through once the revert has committed; then a revert to it is 404 and writes nothing', async () => {
    const target = await visibleTarget('Invented Held Target');
    const holding = holdingAudit();
    const reverting = buildCheckpoints({ audit: holding.audit })
      .revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })
      .then(
        () => undefined,
        (error: unknown) => error,
      );
    await holding.reached;
    await auditEntry('config.checkpoint_hidden', target);
    await db().runtime.query("SET lock_timeout = '300ms'");
    await expect(db().runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [target, admin.user.id])).rejects.toMatchObject({ code: LOCK_NOT_AVAILABLE });
    await db().runtime.query('RESET lock_timeout');
    holding.release();
    expect(await reverting).toBeUndefined();
    await db().runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [target, admin.user.id]);

    const before = await fingerprint();
    await expect(checkpoints.revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })).rejects.toMatchObject({
      httpStatus: 404,
      code: 'CHECKPOINT_NOT_FOUND',
    });
    expect(await fingerprint()).toEqual(before);
  });

  it('(j) revert first: the revert has stored its automatic checkpoint first: the permanent delete of a hidden checkpoint on the same state cannot take the table lock (55P03), the snapshot stays, and the revert commits referring to it', async () => {
    const target = await masterCheckpoint('Invented Purge Race Target');
    // Today's state is then the one the hidden checkpoint holds (a rate no other checkpoint has), so the revert's automatic checkpoint names that same snapshot row.
    const hidden = await hiddenCheckpointOnToday();
    await auditEntry('config.checkpoint_deleted', hidden.id);
    const holding = holdingAudit();
    const reverting = buildCheckpoints({ audit: holding.audit })
      .revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })
      .then(
        (answer) => answer,
        (error: unknown) => error,
      );
    await holding.reached;
    await expect(db().runtime.query(PURGE, [hidden.id])).rejects.toMatchObject({ code: LOCK_NOT_AVAILABLE });
    holding.release();
    const answer = (await reverting) as { undoCheckpointId?: string };
    expect(answer.undoCheckpointId).toEqual(expect.any(String));
    expect(await exists('master_snapshots', hidden.snapshotId)).toBe(true);
    const { rows } = await db().owner.query<{ snapshotId: string }>('SELECT master_snapshot_id::text AS "snapshotId" FROM config_checkpoints WHERE id = $1::uuid', [answer.undoCheckpointId]);
    expect(rows).toEqual([{ snapshotId: hidden.snapshotId }]);
    // The delete is not lost: once the revert has committed it goes through, and the snapshot stays because the automatic checkpoint still holds it.
    await db().runtime.query(PURGE, [hidden.id]);
    expect(await exists('config_checkpoints', hidden.id)).toBe(false);
    expect(await exists('master_snapshots', hidden.snapshotId)).toBe(true);
  });

  it('(j) purge first: the permanent delete committed first: the revert stores the snapshot again under the same hash, and commits', async () => {
    const target = await masterCheckpoint('Invented Purge First Target');
    const hidden = await hiddenCheckpointOnToday();
    await auditEntry('config.checkpoint_deleted', hidden.id);
    await db().runtime.query(PURGE, [hidden.id]);
    expect(await exists('master_snapshots', hidden.snapshotId)).toBe(false);
    const today = await masterStateNow();
    const answer = await checkpoints.revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: today });
    const { rows } = await db().owner.query<{ hash: string }>('SELECT s.content_hash AS hash FROM config_checkpoints c JOIN master_snapshots s ON s.id = c.master_snapshot_id WHERE c.id = $1::uuid', [answer.undoCheckpointId]);
    expect(rows).toEqual([{ hash: today }]);
  });

  /** The state of every table a revert writes but the checkpoints (a hide changes those), as digests. */
  async function stableFingerprint(): Promise<Record<string, string>> {
    return Object.fromEntries(Object.entries(await fingerprint()).filter(([table]) => table !== 'config_checkpoints'));
  }

  it('(b) a hide holds its row lock and the revert waits at FOR SHARE: once the hide commits the revert is 404 CHECKPOINT_NOT_FOUND from the locking read, and writes nothing (DL-952 C2)', async () => {
    const target = await visibleTarget('Invented Hide Held Target');
    await auditEntry('config.checkpoint_hidden', target);
    const request = { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() };
    const before = await stableFingerprint();
    const automatic = await countOf('config_checkpoints');
    let reverting: Promise<unknown> = Promise.resolve();
    await db().runtime.query('BEGIN');
    try {
      await db().runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [target, admin.user.id]);
      // The pre-password read still sees the checkpoint as listed (the hide is not committed); only the locking read can find it hidden.
      reverting = checkpoints.revertToCheckpoint(admin, target, request).then(
        () => undefined,
        (error: unknown) => error,
      );
      await untilALockWaits(db());
      await db().runtime.query('COMMIT');
    } finally {
      await db().runtime.query('ROLLBACK').catch(() => undefined);
    }
    expect(await reverting).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(await stableFingerprint()).toEqual(before);
    expect(await countOf('config_checkpoints')).toBe(automatic);
  });

  /** How many lock requests of this database wait now (the purge, and a save queued behind it). */
  async function waiterCount(): Promise<number> {
    const { rows } = await db().owner.query<{ n: number }>(
      'SELECT count(*)::int AS n FROM pg_locks l WHERE NOT l.granted AND l.pid IN (SELECT pid FROM pg_stat_activity WHERE datname = current_database())',
    );
    return defined(rows[0]).n;
  }

  /** The service's permanent delete, as one transaction on the runtime connection: the entry, then the function; a refusal rolls the entry back. Answers 'deleted' or the error's SQLSTATE. */
  async function purgeInTransaction(checkpointId: string): Promise<string> {
    await db().runtime.query('BEGIN');
    try {
      await auditEntry('config.checkpoint_deleted', checkpointId);
      await db().runtime.query(PURGE, [checkpointId]);
      await db().runtime.query('COMMIT');
      return 'deleted';
    } catch (error) {
      await db().runtime.query('ROLLBACK');
      return String((error as { code?: unknown }).code);
    }
  }

  const deletedEntries = async (checkpointId: string): Promise<number> =>
    (await db().owner.query("SELECT 1 FROM audit_log WHERE event = 'config.checkpoint_deleted' AND object_id = $1::uuid", [checkpointId])).rowCount ?? 0;

  /** A revert held open after its automatic checkpoint (ROW EXCLUSIVE on master_snapshots, held to commit), and the permanent delete of a hidden checkpoint on the same state queued behind it. */
  async function revertHeldWithPurgeQueued(label: string) {
    const target = await masterCheckpoint(`Invented ${label} Target`);
    const hidden = await hiddenCheckpointOnToday();
    // A first save pays the cold costs (connection, plans) so the one that races the purge reaches its lock well inside the function's 200 ms, also on a loaded machine.
    await checkpoints.saveCheckpoint(admin, { name: `Invented ${label} Warm-up`, confirmSameState: true });
    const holding = holdingAudit();
    const reverting = buildCheckpoints({ audit: holding.audit })
      .revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })
      .then(
        (answer) => answer,
        (error: unknown) => error,
      );
    await holding.reached;
    let purging = purgeInTransaction(hidden.id);
    await untilALockWaits(db());
    const startedSave = performance.now();
    let saveSettled = false;
    const saving = checkpoints.saveCheckpoint(admin, { name: `Invented ${label} Save`, confirmSameState: true }).then(
      (view) => ({ view, waitedMilliseconds: performance.now() - startedSave }),
      (error: unknown) => ({ error }),
    );
    void saving.then(() => {
      saveSettled = true;
    });
    // The save has to reach its lock while a purge request is still queued, and the function's own 200 ms limit (DL-957 C6) is shorter than the save's reads take on a loaded machine. So a purge that was refused before the
    // save got there is asked again, until both wait: the purge for the revert's ROW EXCLUSIVE, the save behind the purge's queued request. Every refused attempt is asserted to be the 55P03 of a revert that holds the lock.
    const deadline = Date.now() + 15_000;
    for (;;) {
      if ((await waiterCount()) >= 2) break;
      if (saveSettled) throw new Error('The save finished before it queued behind a purge request: the race was missed (a machine too loaded for the 200 ms window).');
      if (Date.now() > deadline) throw new Error('The purge and the save did not queue together.');
      const state = await Promise.race([purging, new Promise<string>((resolve) => setTimeout(() => resolve('pending'), 5))]);
      if (state !== 'pending') {
        expect(state).toBe(LOCK_NOT_AVAILABLE);
        purging = purgeInTransaction(hidden.id);
      }
    }
    return { hidden, holding, reverting, purging, saving };
  }

  const SAVE_MARGIN_MILLISECONDS = 1_500;
  const PURGE_LOCK_TIMEOUT_MILLISECONDS = 200;

  it('(j) case 5a, the revert stays open past 200 ms: the purge is refused (55P03, nothing written, the checkpoint stays deleted), the queued save completes while the revert is still open within the lock timeout and a margin, and the revert commits; no 40P01', async () => {
    const { hidden, holding, reverting, purging, saving } = await revertHeldWithPurgeQueued('Case5a');
    expect(await purging).toBe(LOCK_NOT_AVAILABLE);
    const saved = await saving;
    expect(saved, 'the save was refused or failed').toHaveProperty('view');
    expect(('waitedMilliseconds' in saved ? saved.waitedMilliseconds : Number.POSITIVE_INFINITY)).toBeLessThan(PURGE_LOCK_TIMEOUT_MILLISECONDS + SAVE_MARGIN_MILLISECONDS);
    // The save finished while the revert still holds its transaction open: the revert has not answered.
    const stillOpen = await Promise.race([reverting.then(() => 'answered'), Promise.resolve('open')]);
    expect(stillOpen).toBe('open');
    expect(await exists('config_checkpoints', hidden.id)).toBe(true);
    expect(await deletedEntries(hidden.id)).toBe(0);
    holding.release();
    const answer = (await reverting) as { undoCheckpointId?: string };
    expect(answer.undoCheckpointId, 'the revert did not commit').toEqual(expect.any(String));
    expect(await exists('master_snapshots', hidden.snapshotId)).toBe(true);
  });

  it('(j) case 5b, the revert commits inside 200 ms: the purge then commits (its snapshot stays, the revert\'s automatic checkpoint names it), and the queued save completes; no 40P01', async () => {
    // The purge function waits 200 ms for its lock (DL-957 C6): on a machine so loaded that the revert cannot commit inside it, the purge is refused and the scenario did not happen. That is asked again, twice at most;
    // the last attempt must hold.
    const ATTEMPTS = 3;
    let scenario = await revertHeldWithPurgeQueued('Case5b-1');
    let answer: { undoCheckpointId?: string } = {};
    for (let attempt = 1; ; attempt += 1) {
      scenario.holding.release();
      answer = (await scenario.reverting) as { undoCheckpointId?: string };
      expect(answer.undoCheckpointId, 'the revert did not commit').toEqual(expect.any(String));
      const outcome = await scenario.purging;
      if (outcome === 'deleted' || attempt >= ATTEMPTS) {
        expect(outcome, 'the purge did not get its lock: the revert was slower than the purge lock timeout').toBe('deleted');
        break;
      }
      expect(await scenario.saving, 'the save was refused or failed').toHaveProperty('view');
      scenario = await revertHeldWithPurgeQueued(`Case5b-${String(attempt + 1)}`);
    }
    const { hidden, saving } = scenario;
    const saved = await saving;
    expect(saved, 'the save was refused or failed').toHaveProperty('view');
    expect(await exists('config_checkpoints', hidden.id)).toBe(false);
    expect(await deletedEntries(hidden.id)).toBe(1);
    expect(await exists('master_snapshots', hidden.snapshotId)).toBe(true);
    const { rows } = await db().owner.query<{ snapshotId: string }>('SELECT master_snapshot_id::text AS "snapshotId" FROM config_checkpoints WHERE id = $1::uuid', [answer.undoCheckpointId]);
    expect(rows).toEqual([{ snapshotId: hidden.snapshotId }]);
  });
});

describe('DL-960 C14 (AC-CR3-29): a manual save of the exact automatic name, held open, while the revert stores its automatic checkpoint', () => {
  let round = 0;

  /** A target, then a changed state with a checkpoint stored on it (so neither the held save nor the revert waits for the other's snapshot row), and the automatic name the revert will try first. */
  async function setUp(): Promise<{ target: string; name: string; namer: AutomaticCheckpointNamer }> {
    round += 1;
    const target = await masterCheckpoint(`Invented C14 Target ${String(round)}`);
    await db().owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'USD'", [`${String(40 + round)}.7777`]);
    await masterCheckpoint(`Invented C14 Today ${String(round)}`);
    const name = `Invented Held Automatic Name ${String(round)}`;
    return { target, name, namer: ({ attempt }) => (attempt === 1 ? name : `${name} (${String(attempt)})`) };
  }

  const nameOf = async (checkpointId: string): Promise<{ name: string; kind: string }> =>
    defined((await db().owner.query<{ name: string; kind: string }>('SELECT name, kind FROM config_checkpoints WHERE id = $1::uuid', [checkpointId])).rows[0]);

  it.each([
    { how: 'commits', commits: true },
    { how: 'rolls back', commits: false },
  ])('the holder $how: the revert waits for the name, then names its undo point (2) or the base name, and is never stopped by a name or a 40001 (READ COMMITTED)', async ({ commits }) => {
    const { target, name, namer } = await setUp();
    let release: () => void = () => undefined;
    let abandon: (error: Error) => void = () => undefined;
    const hold = new Promise<void>((resolve, reject) => {
      release = resolve;
      abandon = reject;
    });
    let reached: () => void = () => undefined;
    const isHolding = new Promise<void>((resolve) => {
      reached = resolve;
    });
    // A real REPEATABLE READ save of the exact name, with its work done and its transaction open.
    const holder = buildCheckpoints({ transactions: createHoldingRunner(db(), hold, reached) })
      .saveCheckpoint(admin, { name, confirmSameState: true })
      .then(
        () => 'saved',
        () => 'rolled back',
      );
    await Promise.race([isHolding, holder]);

    const reverting = buildCheckpoints({ namer })
      .revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })
      .then(
        (answer) => answer,
        (error: unknown) => error,
      );
    // The revert's insert of the same name waits for the holder's uncommitted row.
    await untilALockWaits(db());
    if (commits) release();
    else abandon(new Error('Invented rollback of the held save.'));
    expect(await holder).toBe(commits ? 'saved' : 'rolled back');
    const answer = (await reverting) as { undoCheckpointId?: string };
    expect(answer.undoCheckpointId, 'the revert was stopped').toEqual(expect.any(String));
    expect(await nameOf(defined(answer.undoCheckpointId))).toEqual({ name: commits ? `${name} (2)` : name, kind: 'AUTO_BEFORE_REVERT' });
    const manual = await db().owner.query("SELECT 1 FROM config_checkpoints WHERE name = $1 AND kind = 'MANUAL'", [name]);
    expect(manual.rowCount).toBe(commits ? 1 : 0);
  });
});

describe('DL-961 C22 (ADR-022 Addendum 4): a name held by a deleted material is refusal (b), and "Current" implies nothing to revert, not the reverse', () => {
  const requestOf = async (password = RIGHT) => ({ password, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() });
  const currentOf = async (id: string): Promise<boolean> => defined((await checkpoints.listCheckpoints(admin)).checkpoints.find((row) => row.id === id)).current;

  it('M1 is "X" at T and later renamed "Y", M2 takes "X" and is deleted: the revert is 422 REVERT_REFUSED naming "X" in nameCollisions, changes nothing, and is not a 500', async () => {
    const insert = async (name: string): Promise<string> =>
      defined(
        (
          await db().owner.query<{ id: string }>(
            "INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ($1, 'Invented considered', '3.0000', '7.8000', '5.0000') RETURNING id::text AS id",
            [name],
          )
        ).rows[0],
      ).id;
    const m1 = await insert('Invented C22 name X');
    const target = await masterCheckpoint('Invented C22 Name Target');
    await db().owner.query("UPDATE materials SET material_in_drawing = 'Invented C22 name Y' WHERE id = $1::uuid", [m1]);
    const m2 = await insert('Invented C22 name X');
    await db().owner.query('UPDATE materials SET deleted_at = now() WHERE id = $1::uuid', [m2]);

    const before = await fingerprint();
    asked.count = 0;
    const refusal = (await checkpoints.revertToCheckpoint(admin, target, await requestOf()).catch((error: unknown) => error)) as Error & {
      refusals?: { nameCollisions: { total: number; rows: Array<{ list: string; name: string }> } };
    };
    expect(refusal).toMatchObject({ httpStatus: 422, code: 'REVERT_REFUSED' });
    expect(defined(refusal.refusals).nameCollisions.rows).toEqual([{ list: 'materials', name: 'Invented C22 name X' }]);
    expect(asked.count).toBe(0);
    expect(await fingerprint()).toEqual(before);
  });

  it('the developer\'s case (C21): a revert soft-deletes a material added after T, and then T is Current in the list and a save is warned (409 CHECKPOINT_SAME_STATE naming T)', async () => {
    const target = await masterCheckpoint('Invented C21 Target');
    const material = defined(
      (
        await db().owner.query<{ id: string }>(
          "INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ('Invented C21 late material', 'Invented considered', '3.0000', '7.8000', '5.0000') RETURNING id::text AS id",
        )
      ).rows[0],
    ).id;
    expect(await currentOf(target)).toBe(false);
    const answer = await checkpoints.revertToCheckpoint(admin, target, await requestOf());
    expect(defined(answer.masters).materials).toEqual({ changed: 0, added: 0, removed: 1 });
    expect((await db().owner.query('SELECT 1 FROM materials WHERE id = $1::uuid AND deleted_at IS NOT NULL', [material])).rowCount).toBe(1);
    expect(await currentOf(target)).toBe(true);
    await expect(checkpoints.saveCheckpoint(admin, { name: 'Invented C21 Save' })).rejects.toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_SAME_STATE' });
    // And a revert to it again is nothing to revert, in both directions of the rule.
    await expect(checkpoints.revertToCheckpoint(admin, target, await requestOf())).rejects.toMatchObject({ httpStatus: 409, code: 'NOTHING_TO_REVERT' });
  });

  it('Current implies nothing to revert: a checkpoint saved on today\'s state is Current, and a revert to it is 409 NOTHING_TO_REVERT', async () => {
    const target = await masterCheckpoint('Invented C22 Current');
    expect(await currentOf(target)).toBe(true);
    await expect(checkpoints.revertToCheckpoint(admin, target, await requestOf())).rejects.toMatchObject({ httpStatus: 409, code: 'NOTHING_TO_REVERT' });
  });

  it('not the reverse: a customer added after T (with its rates) and an exchange rate set after T make T not Current, and a revert to T is still 409 NOTHING_TO_REVERT', async () => {
    const eur = defined((await db().owner.query<{ inr_value: string }>("SELECT inr_value::text AS inr_value FROM exchange_rates WHERE currency = 'EUR'")).rows[0]).inr_value;
    await db().owner.query("DELETE FROM exchange_rates WHERE currency = 'EUR'");
    const target = await masterCheckpoint('Invented C22 Not The Reverse');
    expect(await currentOf(target)).toBe(true);

    const customer = defined(
      (await db().owner.query<{ id: string }>("INSERT INTO customers (name, short_name) VALUES ('Invented C22 customer', 'C22C') RETURNING id::text AS id")).rows[0],
    ).id;
    await db().owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT $1::uuid, p.id, p.default_value FROM process_items p', [customer]);
    await db().owner.query("INSERT INTO exchange_rates (currency, inr_value, updated_by) VALUES ('EUR', $1, $2::uuid)", [eur, admin.user.id]);

    expect(await currentOf(target)).toBe(false);
    await expect(checkpoints.revertToCheckpoint(admin, target, await requestOf())).rejects.toMatchObject({ httpStatus: 409, code: 'NOTHING_TO_REVERT' });
  });
});

describe('AC-CR3-29 (DL-959, ADR-022 Addendum 3 point 7a): a revert is never stopped by the name of its automatic checkpoint', () => {
  const PURGE = 'SELECT public.purge_hidden_checkpoint($1::uuid)';
  const AT = new Date('2026-12-23T08:30:00.000Z');
  /** The two cases that walk the whole run of 1000 names make one insert for each, one after the other, so they get more than the default 5 s. */
  const LONG = 60_000;
  let counter = 0;

  /** The name the revert to `target` tries on its `attempt`-th try, for the pinned time. */
  const triedName = (target: string, attempt: number): string => automaticCheckpointName({ targetName: target, at: AT, attempt });

  /** A checkpoint on today's masters, then a master changed to a value no other test uses, so a revert to the checkpoint has something to undo. Returns the checkpoint's ID. */
  async function target(name: string): Promise<string> {
    const id = await masterCheckpoint(name);
    counter += 1;
    await db().owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'USD'", [`${String(70 + counter)}.4321`]);
    return id;
  }

  /** Rows that hold the names, in one statement: listed ones, or deleted ones (hidden by the Admin) when `deleted` is true. A name is held by a deleted row exactly as by a listed one: the index covers every row. */
  async function hold(names: ReadonlyArray<string>, deleted: boolean): Promise<void> {
    await db().owner.query(
      `INSERT INTO config_checkpoints (name, config_version_id, created_by, hidden_at, hidden_by)
       SELECT n, (SELECT id FROM config_versions ORDER BY number DESC LIMIT 1), $2::uuid, CASE WHEN $3::boolean THEN now() END, CASE WHEN $3::boolean THEN $2::uuid END
       FROM unnest($1::text[]) AS n`,
      [names, admin.user.id, deleted],
    );
  }

  const revert = async (checkpointId: string, over: { at?: Date; checkpoints?: ConfigCheckpointRepository } = { at: AT }) =>
    buildCheckpoints(over).revertToCheckpoint(admin, checkpointId, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() });

  const undoRow = async (id: string) => defined((await db().owner.query<{ name: string; kind: string; hidden: boolean }>('SELECT name, kind, hidden_at IS NOT NULL AS hidden FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]);
  const rowsNamed = async (name: string) => (await db().owner.query<{ hidden: boolean }>('SELECT hidden_at IS NOT NULL AS hidden FROM config_checkpoints WHERE lower(name) = lower($1) ORDER BY hidden_at NULLS FIRST', [name])).rows;

  it('a deleted checkpoint holds the name the revert would use: the revert still stores its undo point, with (2), and the deleted checkpoint is unchanged', async () => {
    const name = 'Invented Name Deleted';
    const id = await target(name);
    await hold([triedName(name, 1)], true);
    const answer = await revert(id);
    expect(await undoRow(answer.undoCheckpointId)).toEqual({ name: triedName(name, 2), kind: 'AUTO_BEFORE_REVERT', hidden: false });
    expect(await rowsNamed(triedName(name, 1))).toEqual([{ hidden: true }]);
  });

  it('listed and deleted checkpoints hold the first three names: the undo point is named with (4)', async () => {
    const name = 'Invented Name Mixed';
    const id = await target(name);
    await hold([triedName(name, 1), triedName(name, 3)], false);
    await hold([triedName(name, 2)], true);
    const answer = await revert(id);
    expect((await undoRow(answer.undoCheckpointId)).name).toBe(triedName(name, 4));
    for (const attempt of [1, 2, 3]) expect(await rowsNamed(triedName(name, attempt))).toHaveLength(1);
  });

  it('a deleted name in another letter case counts too (the index folds case)', async () => {
    const name = 'Invented Name Case';
    const id = await target(name);
    await hold([triedName(name, 1).toUpperCase()], true);
    const answer = await revert(id);
    expect((await undoRow(answer.undoCheckpointId)).name).toBe(triedName(name, 2));
  });

  it('a purged name is free again: a deleted checkpoint is deleted permanently, and the next revert takes that very name, with no counter', async () => {
    const name = 'Invented Name Purged';
    const id = await target(name);
    await hold([triedName(name, 1)], true);
    const held = defined((await db().owner.query<{ id: string }>('SELECT id::text AS id FROM config_checkpoints WHERE name = $1', [triedName(name, 1)])).rows[0]).id;
    await db().runtime.query(
      `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
       VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_deleted', 'config_checkpoint', $2::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0d')`,
      [admin.user.id, held],
    );
    await db().runtime.query(PURGE, [held]);
    expect(await rowsNamed(triedName(name, 1))).toEqual([]);
    const answer = await revert(id);
    expect((await undoRow(answer.undoCheckpointId)).name).toBe(triedName(name, 1));
  });

  it('999 names held, listed and deleted: the undo point takes the last try, (1000), and the revert commits', async () => {
    const name = 'Invented Name Last Try';
    const id = await target(name);
    const names = Array.from({ length: 999 }, (_, index) => triedName(name, index + 1));
    await hold(names.filter((_, index) => index % 2 === 0), false);
    await hold(names.filter((_, index) => index % 2 === 1), true);
    const answer = await revert(id);
    expect((await undoRow(answer.undoCheckpointId)).name).toBe(triedName(name, 1000));
  }, LONG);

  it('999 names held: three round trips for the name, not a thousand (AQP-671 A1): the first insert is refused, one lookup shows which names are held, the insert of the free one commits', async () => {
    const name = 'Invented Name Three Trips';
    const id = await target(name);
    await hold(Array.from({ length: 999 }, (_, index) => triedName(name, index + 1)), false);
    const real = createConfigCheckpointRepository(db().prisma);
    const tried: string[] = [];
    let lookups = 0;
    const counting: ConfigCheckpointRepository = {
      ...real,
      insertAutomaticCheckpoint: (checkpoint, tx) => {
        tried.push(checkpoint.name);
        return real.insertAutomaticCheckpoint(checkpoint, tx);
      },
      findHeldNamePositions: (names, tx) => {
        lookups += 1;
        return real.findHeldNamePositions(names, tx);
      },
    };
    const answer = await revert(id, { at: AT, checkpoints: counting });
    expect(tried).toEqual([triedName(name, 1), triedName(name, 1000)]);
    expect(lookups).toBe(1);
    expect((await undoRow(answer.undoCheckpointId)).name).toBe(triedName(name, 1000));
  });

  it('all 1000 names held (only a defect can cause it): an integrity error, not a refusal for a name, and everything is taken back', async () => {
    const name = 'Invented Name Backstop';
    const id = await target(name);
    await hold(Array.from({ length: 1000 }, (_, index) => triedName(name, index + 1)), true);
    const before = await fingerprint();
    const failure = await revert(id).then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toHaveProperty('httpStatus');
    expect(await fingerprint()).toEqual(before);
  }, LONG);

  it('with the real clock the same holds: the names of the minute the revert runs in are tried, whatever the minute', async () => {
    const name = 'Invented Name Clock';
    const id = await target(name);
    const first = await revert(id, {});
    await db().owner.query("UPDATE exchange_rates SET inr_value = '88.8888' WHERE currency = 'USD'");
    const second = await revert(id, {});
    const [one, two] = [await undoRow(first.undoCheckpointId), await undoRow(second.undoCheckpointId)];
    expect(one.name).toMatch(/^Before revert to 'Invented Name Clock', \d\d\/\d\d\/\d{4}, \d\d:\d\d IST( \(2\))?$/);
    expect(two.name).not.toBe(one.name);
    expect(two.name.startsWith("Before revert to 'Invented Name Clock', ")).toBe(true);
  });
});

describe('ADR-022 Addendum 5 point 1 (DL-962 C30): the password is checked inside the revert transaction, after the plan, on its own connection', () => {
  const throttleKey = (): string => stepUpThrottleKey(KEY_SECRET, admin.user.id);
  const failures = async (): Promise<number> => (await db().owner.query<{ failures: number }>('SELECT failures FROM login_throttles WHERE key_hash = $1', [throttleKey()])).rows[0]?.failures ?? 0;
  const clearThrottle = async (): Promise<void> => void (await db().owner.query('DELETE FROM login_throttles WHERE key_hash = $1', [throttleKey()]));
  const failingAudit = (): AuditService => ({ ...db().audit, record: () => Promise.reject(new Error('Invented audit failure.')) });
  let counter = 0;
  let target = '';

  /** A checkpoint on today's masters, then a master changed to a value no other test uses, so a revert to the checkpoint has something to undo; the step-up count starts at nothing. */
  async function prepare(): Promise<void> {
    counter += 1;
    target = await masterCheckpoint(`Invented Addendum Five ${String(counter)}`);
    await db().owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'USD'", [`${String(90 + counter)}.2468`]);
    await clearThrottle();
    asked.count = 0;
  }

  const requestWith = async (password: string) => ({ password, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() });

  /** True when a write to a master table commits at once, as the runtime role: a lock the revert still held would refuse it within the 200 ms lock timeout (55P03). */
  async function aMasterWriteCommitsAtOnce(): Promise<boolean> {
    await db().runtime.query("SET lock_timeout = '200ms'");
    try {
      await db().runtime.query("UPDATE exchange_rates SET inr_value = inr_value WHERE currency = 'USD'");
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === LOCK_NOT_AVAILABLE) return false;
      throw error;
    } finally {
      await db().runtime.query('RESET lock_timeout');
    }
  }

  const rejectionOf = (promise: Promise<unknown>): Promise<unknown> =>
    promise.then(
      () => undefined,
      (error: unknown) => error,
    );

  it('(a) a wrong password inside the transaction is 422 StepUpFailed, leaves the failure counted and the locks released (a master write right after it commits without waiting), and writes nothing', async () => {
    await prepare();
    const before = await fingerprint();
    const failure = await rejectionOf(checkpoints.revertToCheckpoint(admin, target, await requestWith(WRONG)));
    expect(failure).toBeInstanceOf(StepUpFailed);
    expect(failure).toMatchObject({ httpStatus: 422 });
    expect(asked.count).toBe(1);
    expect(await failures()).toBe(1);
    expect(await aMasterWriteCommitsAtOnce()).toBe(true);
    expect(await fingerprint()).toEqual(before);
  });

  it('(b) and (d) the sixth try is 429 StepUpLocked, even with the right password, and rolls back the same way: every lock released, the count kept, nothing written', async () => {
    await prepare();
    for (let attempt = 0; attempt < 5; attempt += 1) expect(await rejectionOf(checkpoints.revertToCheckpoint(admin, target, await requestWith(WRONG)))).toBeInstanceOf(StepUpFailed);
    expect(await failures()).toBe(5);
    const before = await fingerprint();
    const failure = await rejectionOf(checkpoints.revertToCheckpoint(admin, target, await requestWith(RIGHT)));
    expect(failure).toBeInstanceOf(StepUpLocked);
    expect(failure).toMatchObject({ httpStatus: 429 });
    expect(await failures()).toBeGreaterThanOrEqual(5);
    expect(await aMasterWriteCommitsAtOnce()).toBe(true);
    expect(await fingerprint()).toEqual(before);
    await clearThrottle();
  });

  it('(c) a base that changed before the revert read it is 409 REVERT_BASE_CHANGED with the throttle untouched, and so is a target equal to today (409 NOTHING_TO_REVERT)', async () => {
    await prepare();
    // A checkpoint on the disturbed state: reverting to it is nothing to revert.
    const same = await masterCheckpoint(`Invented Addendum Five same ${String(counter)}`);
    const before = await fingerprint();
    expect(await rejectionOf(checkpoints.revertToCheckpoint(admin, target, { password: WRONG, baseVersion: await latestNumber(), baseMasterState: 'a'.repeat(64) }))).toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    expect(await rejectionOf(checkpoints.revertToCheckpoint(admin, target, { password: WRONG, baseVersion: (await latestNumber()) + 1, baseMasterState: await masterStateNow() }))).toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    expect(await rejectionOf(checkpoints.revertToCheckpoint(admin, same, await requestWith(WRONG)))).toMatchObject({ httpStatus: 409, code: 'NOTHING_TO_REVERT' });
    expect(asked.count).toBe(0);
    expect(await failures()).toBe(0);
    expect(await fingerprint()).toEqual(before);
  });

  it('(f) a right password followed by a failure later in the transaction leaves the throttle cleared and nothing of the revert written', async () => {
    await prepare();
    expect(await rejectionOf(checkpoints.revertToCheckpoint(admin, target, await requestWith(WRONG)))).toBeInstanceOf(StepUpFailed);
    expect(await rejectionOf(checkpoints.revertToCheckpoint(admin, target, await requestWith(WRONG)))).toBeInstanceOf(StepUpFailed);
    expect(await failures()).toBe(2);
    const before = await fingerprint();
    const failing = buildCheckpoints({ audit: failingAudit() });
    await expect(failing.revertToCheckpoint(admin, target, await requestWith(RIGHT))).rejects.toThrow('Invented audit failure.');
    expect(await failures()).toBe(0);
    expect(await fingerprint()).toEqual(before);
    expect(await aMasterWriteCommitsAtOnce()).toBe(true);
  });

  it('while a master writer holds its lock the revert waits for it before it asks for the password: the writer rolled back, the revert goes on to the password; the writer committed, it is 409 and no password was asked (DL-952 C3)', async () => {
    await prepare();
    // Rolled back: the revert gets its locks, sees today as the request showed it, and asks for the password (wrong here, so nothing changes).
    const request = await requestWith(WRONG);
    await db().owner.query('BEGIN');
    let outcome: Promise<unknown>;
    try {
      await db().owner.query("UPDATE exchange_rates SET inr_value = '71.7100' WHERE currency = 'USD'");
      outcome = rejectionOf(checkpoints.revertToCheckpoint(admin, target, request));
      await untilALockWaits(db());
      expect(asked.count).toBe(0);
    } finally {
      await db().owner.query('ROLLBACK');
    }
    expect(await outcome).toBeInstanceOf(StepUpFailed);
    expect(asked.count).toBe(1);

    // Committed: the revert's base is not today's any more.
    await clearThrottle();
    asked.count = 0;
    const second = await requestWith(WRONG);
    await db().owner.query('BEGIN');
    let committed: Promise<unknown>;
    try {
      await db().owner.query("UPDATE exchange_rates SET inr_value = '72.7200' WHERE currency = 'USD'");
      committed = rejectionOf(checkpoints.revertToCheckpoint(admin, target, second));
      await untilALockWaits(db());
    } finally {
      await db().owner.query('COMMIT');
    }
    expect(await committed).toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    expect(asked.count).toBe(0);
    expect(await failures()).toBe(0);
  });
});

/**
 * QLT-01 of the final CR-03 review: the other order of "a master writer against a revert". The revert holds its table locks and has applied everything; a customer is then created, by hand or by the import's
 * Confirm. Both creation paths lock `process_items` **before** they read the items, so each waits for the revert and gives the new customer the restored items at their restored defaults. A path that read the
 * items first would give it cells of a removed item (a foreign key error) or miss a restored one.
 */
describe('QLT-01: a customer created while the revert holds its locks waits for it, then starts at the restored rates', () => {
  const IMPORT_SECRET = ['invented', 'qlt01', 'import', 'secret', '0123456789', 'abcdef'].join('-');

  /** A checkpoint, and then every way the item list can differ from it: one item deleted (the revert restores it), one added (it removes it), one default changed (it puts it back). */
  async function disturbedTarget(label: string): Promise<{ readonly target: string; readonly restored: string; readonly removed: string; readonly changed: string }> {
    const masters = db().buildMastersService();
    const item = async (kind: string, defaultValue: string): Promise<string> => (await masters.createProcessItem(world.admin, { name: `Invented ${label} ${kind} Rate`, unit: 'per piece', defaultValue })).id;
    const restored = await item('Restored', '3');
    const changed = await item('Changed', '4');
    const target = await masterCheckpoint(`Invented ${label} Creation Target`);
    await masters.deleteProcessItem(world.admin, restored);
    const removed = await item('Added', '5');
    await masters.updateProcessItem(world.admin, changed, { defaultValue: '6' });
    return { target, restored, removed, changed };
  }

  /** Waits until a session of this database is waiting for a lock on `process_items` itself: the first lock a creation must ask for. */
  async function untilAWaitOnProcessItems(): Promise<void> {
    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const { rowCount } = await db().owner.query(
        `SELECT 1 FROM pg_locks WHERE NOT granted AND locktype = 'relation' AND relation = 'process_items'::regclass AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`,
      );
      if (rowCount !== 0) return;
      await new Promise<void>((resolve) => setTimeout(resolve, 25));
    }
    throw new Error('Nothing waited for process_items: the creation did not take its lock first.');
  }

  /** Runs `create` while the revert to `target` is stopped at its last statement, with every lock held; then lets the revert commit. */
  async function createWhileTheRevertHolds<T>(target: string, create: () => Promise<T>): Promise<T> {
    const holding = holdingAudit();
    const reverting = buildCheckpoints({ audit: holding.audit })
      .revertToCheckpoint(admin, target, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: await masterStateNow() })
      .then(
        () => undefined,
        (error: unknown) => error,
      );
    await Promise.race([holding.reached, reverting.then((error) => Promise.reject(new Error(`The revert ended before it was held: ${String(error)}`)))]);
    let ended = false;
    const creating = create().finally(() => {
      ended = true;
    });
    // Handled here so a failure before the await below is not an unhandled rejection; the await still throws it.
    creating.catch(() => undefined);
    try {
      await untilAWaitOnProcessItems();
      expect(ended).toBe(false);
    } finally {
      holding.release();
    }
    expect(await reverting).toBeUndefined();
    return creating;
  }

  async function cellsOf(customerId: string): Promise<Map<string, string>> {
    const { rows } = await db().owner.query<{ item: string; value: string }>('SELECT process_item_id::text AS item, value::text AS value FROM customer_rates WHERE customer_id = $1::uuid', [customerId]);
    return new Map(rows.map((row) => [row.item, row.value]));
  }

  async function expectRestoredRates(customerId: string, items: { readonly restored: string; readonly removed: string; readonly changed: string }): Promise<void> {
    const { rows } = await db().owner.query<{ item: string; value: string }>('SELECT id::text AS item, default_value::text AS value FROM process_items');
    const cells = await cellsOf(customerId);
    expect(cells).toEqual(new Map(rows.map((row) => [row.item, row.value])));
    expect(Number(cells.get(items.restored))).toBe(3);
    expect(Number(cells.get(items.changed))).toBe(4);
    expect(cells.has(items.removed)).toBe(false);
  }

  it('createCustomer, as the Add customer page calls it', async () => {
    const items = await disturbedTarget('Hand');
    const created = await createWhileTheRevertHolds(items.target, () =>
      db().buildMastersService().createCustomer(world.admin, { name: 'Invented Waiting Customer', shortName: 'WAITHAND', phone: null, email: null, address: null }),
    );
    await expectRestoredRates(created.id, items);
  });

  it("the import's Confirm of a new customer, previewed before the revert began", async () => {
    const items = await disturbedTarget('Import');
    const bytes = await buildCustomerWorkbook([{ shortName: 'EXWAITING', name: 'Example Waitings Ltd' }]);
    const customers = createCustomerImportMethods(db().prisma);
    const preview = await createCustomerImportService({ builder: inProcessBuilder(), planner: createPreviewPlanner(customers), authSecret: IMPORT_SECRET, newId: randomUUID }).preview({ actorId: world.admin.actorId }, bytes);
    const confirmer = createCustomerImportConfirmer({ builder: inProcessBuilder(), transactions: db().transactions, customers, audit: db().audit, authSecret: IMPORT_SECRET, newId: randomUUID, clock: systemClock });
    const result = await createWhileTheRevertHolds(items.target, () =>
      confirmer.confirm(
        { actorId: world.admin.actorId, actorLabel: world.admin.actorLabel, requestId: 'req-0000e689' },
        { token: preview.token, acknowledged: JSON.stringify({ clearedFields: preview.totals.clearedFields, removedNumbers: preview.totals.removedNumbers }), fileName: 'example-customers.xlsx', bytes },
      ),
    );
    expect(result.applied).toMatchObject({ added: 1 });
    const { rows } = await db().owner.query<{ id: string }>("SELECT id::text AS id FROM customers WHERE short_name = 'EXWAITING'");
    await expectRestoredRates(defined(rows[0]).id, items);
  });
});
