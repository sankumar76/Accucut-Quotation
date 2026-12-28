import { AUTOMATIC_NAME_MAX_ATTEMPT } from '../../lib/config/auto-checkpoint-name';
import { CHECKPOINT_HIDDEN_EVENT } from '../../lib/config/checkpoint-audit-events';
import { CHECKPOINT_BUSY_MESSAGE, CHECKPOINT_NOT_FOUND_MESSAGE, CHECKPOINT_PROTECTED_MESSAGE, checkpointAuditLabel } from '../../lib/config/checkpoint-delete';
import {
  checkCheckpointName,
  CHECKPOINT_NAME_IN_DELETED_MESSAGE,
  CHECKPOINT_NAME_TAKEN_MESSAGE,
  CHECKPOINT_SAME_STATE_MESSAGE,
  NOTHING_TO_REVERT_MESSAGE,
  type CheckpointKind,
  type CheckpointScope,
} from '../../lib/config/checkpoint';
import type { MasterSnapshot } from '../../lib/config/master-snapshot';
import { hashMasterSnapshot, hashRevertBase } from '../../lib/config/master-snapshot-hash';
import type { ConfigDocument } from '../../lib/fields/schema';
import { customersToDefault, planMasterRevert, removedMaterialIds, type RevertTargetConfiguration } from '../../lib/config/revert-plan';
import type { AutomaticCheckpointNamer, MasterRevertPlan, RevertMasterCounts, RevertResult as MasterRevertResult } from '../../lib/config/revert-plan-types';
import {
  CheckpointNameTakenError,
  CheckpointSameStateError,
  CHECKPOINT_BUSY_CODE,
  CHECKPOINT_NOT_FOUND_CODE,
  CHECKPOINT_PROTECTED_CODE,
  ConflictError,
  DatabaseBusyError,
  FieldValidationError,
  NOTHING_TO_REVERT_CODE,
  NotFoundError,
  RevertBaseChangedError,
  RevertRefusedError,
  type CheckpointNamePlace,
} from '../../lib/errors';
import { revertAuditObjectLabel, revertReason } from '../../lib/config/revert';
import {
  isCurrentCheckpoint,
  isRetryableSaveConflict,
  scopeOfCheckpoint,
  type CheckpointRecord,
  type CheckpointTarget,
  type ConfigCheckpointRepository,
} from '../repositories/config-checkpoint-repository';
import { isConcurrencyFailure, isTransactionClosed, translateDatabaseError } from '../repositories/database-errors';
import type { ConfigRepository } from '../repositories/config-repository';
import type { MasterRepository } from '../repositories/master-repository';
import type { MasterRevertRepository } from '../repositories/master-revert-repository';
import type { MasterSnapshotRepository } from '../repositories/master-snapshot-repository';
import { REVERT_TRANSACTION_BUDGET, type Transaction, type TransactionRunner } from '../repositories/transaction';

import type { AuditService } from './audit-service';
import { assertMayEditConfiguration, type ConfigEditCaller } from './config-edit-service';
import { revertMasterEntries } from './revert-audit-entries';
import { customerRateChanges, revertRowChanges } from './revert-row-changes';
import { ConfigVersionMissingError, getCurrentVersion, getVersionById, type ConfigVersion, type ConfigVersionCache } from './config-service';
import type { StepUpService } from './step-up-service';

/**
 * Checkpoints and revert (STORY-08.06; FR-077, FR-078, FR-080, FR-011, FR-079; NFR-002, NFR-004, NFR-007, NFR-026; BR-005, BR-012; SPEC sections 8.3 and 14 item 8; architecture sections 4.5, 5.1, 6 rows "Checkpoints" and
 * "Revert", and 8): the Admin names the configuration as it is now, lists the names, and goes back to one, with their own password.
 *
 * **Restricted** (ADR-008, NFR-002): a revert reads whole snapshots, so it is blocked for every Engineer view (`tests/security/engineer-import-rule.test.ts`). Who may call is decided before it is reached (the manifest
 * rows are for the Admin alone, so `withRoute` answers a Lead and an Engineer 403 and a signed-out caller 401), and every method refuses a role that is not the Admin **again before it reads anything**
 * (`assertMayEditConfiguration`). Nothing this service answers holds a snapshot, a formula or a rate: a checkpoint is a name, a number, a time and a person's name.
 *
 * **Saving a checkpoint** names the version that is the latest when the insert runs, in one statement. It stores **no version**, asks **no password** (FR-080 lists only revert) and writes **no audit entry**: nothing in
 * the configuration changed, and the checkpoint row itself records who and when, immutably (decision D-1 of the story).
 *
 * **A revert** (ADR-022 Addendum 5 point 1, which replaces Addendum 3 point 7f's order) is **one transaction** (`READ COMMITTED`, DL-960 C14; its own time budget, `REVERT_TRANSACTION_BUDGET`), and nothing is read before it: after
 * the role (above) its statements run in this order, and a refusal at any step rolls the whole back and has asked no password.
 *   1. the target checkpoint `FOR SHARE`: 404 `CHECKPOINT_NOT_FOUND` for a checkpoint that is none or is hidden (an undo is a checkpoint like any other); a hide or a permanent delete that got there first makes this a
 *      404, and one that comes later waits for the revert;
 *   2. the six master tables `SHARE ROW EXCLUSIVE`;
 *   3. the one read, under those locks: the versions, today's master data and its hash, and the target's stored snapshot. 409 `REVERT_BASE_CHANGED` when the screen was opened on a version or a master state that is no longer today's;
 *   4. a row lock on every material the apply will remove, in ID order (only when there is one), and only then
 *   5. the count of the open estimates that use them (QLT-01);
 *   6. the plan: 409 `NOTHING_TO_REVERT` when the target equals today, 422 `REVERT_REFUSED` naming what blocks it (a material in use by an open estimate, a name collision, a field without a rate);
 *   7. **the password**, through `verifyStepUp` on its own throttle key and its own connection: 422 `STEP_UP_FAILED`, 429 `STEP_UP_LOCKED`, 401 for a person no longer active. The check does not take part in the transaction, so the attempt it
 *      reserves stays counted when the revert rolls back, and a right password clears the failures whatever happens next;
 *   8. today's state stored as the automatic checkpoint; 9. **a copy of the target's snapshot** as the new version through `insertVersionAfter` (409 `REVERT_BASE_CHANGED` if the latest version is no longer the one the plan
 *      read); 10. the set-based apply of the five masters, then one `master.*` audit entry for each master record it changed (AQP-682, one batched insert; none for a target without master data); 11. the audit entry `config.reverted`; commit. A failure anywhere rolls back all of it.
 * A revert never edits or deletes a version, and touches no estimate, calculation, approval or image: a calculation names the version it was made with (NFR-026), so an approved estimate keeps its figures and
 * layout (AC-6), and a Draft uses the reverted layout from its next calculation. It does write the masters (a checkpoint with master data) and a material it removes is soft-deleted, never erased. The password reaches
 * `verifyStepUp` and nowhere else.
 */

/**
 * One checkpoint as the screen reads it: the name, the version it names, when it was saved and by whom, what it holds and whether it is the state the portal is in now (CR-03, AQP-670). No snapshot and no hash: a
 * checkpoint holds rates and prices, and the Admin is told only whether it matches.
 */
export interface CheckpointView {
  readonly id: string;
  readonly name: string;
  readonly versionNumber: number;
  /** An ISO 8601 instant in UTC; the screen shows IST. */
  readonly savedAt: string;
  /** The name of the person who saved it; `null` for the seed checkpoint, which no person saved. */
  readonly savedBy: string | null;
  readonly kind: CheckpointKind;
  readonly scope: CheckpointScope;
  /** The server decides (`isCurrentCheckpoint`): the screen compares nothing. A configuration only checkpoint is never Current. */
  readonly current: boolean;
  /** True exactly for the original checkpoint, which no person saved and which cannot be deleted. */
  readonly protected: boolean;
}

export interface CheckpointsView {
  /** Newest first. */
  readonly checkpoints: ReadonlyArray<CheckpointView>;
}

export interface SaveCheckpointRequest {
  readonly name: string;
  /** True when the Admin chose to save a state that a checkpoint holds already (the 409 `CHECKPOINT_SAME_STATE` was shown and confirmed). */
  readonly confirmSameState?: boolean | undefined;
}

export interface RevertRequest {
  /** The password of the step-up, in the body of the revert and nowhere else. */
  readonly password: string;
  /** The number of the configuration version the screen showed as current. The revert is made only if it still is. */
  readonly baseVersion: number;
  /** The opaque identity of the master data the screen showed (the preview's `base.masterState`); `null` for a configuration only checkpoint. The revert is made only if it still is. Never shown, parsed or logged. */
  readonly baseMasterState: string | null;
}

/** What the revert answers: the shapes of the preview (Addendum 1 point 1), counts and IDs only. */
export type RevertResult = MasterRevertResult;

/** `DELETE /config/checkpoints/{id}`: the person's own password, in the body and nowhere else. */
export interface DeleteCheckpointRequest {
  readonly password: string;
}

export interface ConfigCheckpointService {
  /** `GET /config/checkpoints`: every visible checkpoint, newest first, with the server's own "Current". */
  listCheckpoints(caller: ConfigEditCaller): Promise<CheckpointsView>;
  /** `POST /config/checkpoints`: a name for the latest version and the master data as they are now. No new version, no password, no audit entry. */
  saveCheckpoint(caller: ConfigEditCaller, request: SaveCheckpointRequest): Promise<CheckpointView>;
  /** `POST /config/checkpoints/{id}/revert`: the configuration and, for a checkpoint with master data, the five masters, restored in one transaction, after the checks and the password. */
  revertToCheckpoint(caller: ConfigEditCaller, checkpointId: string, request: RevertRequest): Promise<RevertResult>;
  /**
   * `DELETE /config/checkpoints/{id}` (CR-03, AQP-675; FR-141): hides one checkpoint, after the role, 404, 409 `CHECKPOINT_PROTECTED` for the original configuration and the password. One transaction: the row lock
   * (`NOWAIT`, 409 `CHECKPOINT_BUSY`), the one `config.checkpoint_hidden` entry, then the one-row hide. Answers nothing.
   */
  deleteCheckpoint(caller: ConfigEditCaller, checkpointId: string, request: DeleteCheckpointRequest): Promise<void>;
}

export interface ConfigCheckpointDependencies {
  readonly configurations: ConfigRepository;
  readonly checkpoints: ConfigCheckpointRepository;
  /** The Process Master: its rates are the names a formula may use, which decide whether a configuration only target can still be used. */
  readonly masters: Pick<MasterRepository, 'listProcessItems'>;
  /** The reads and writes of the five masters a revert makes (the locks, the apply, the open-estimate counts, the names held by system rows). */
  readonly masterRevert: MasterRevertRepository;
  /**
   * The master data a save stores, the list compares and a revert reads (under the table locks), and `upsertMasterSnapshot`, the only way to a snapshot ID: DL-957 C7 allows exactly two runtime callers, the save and
   * the revert's automatic checkpoint, both in the caller's transaction.
   */
  readonly snapshots: Pick<MasterSnapshotRepository, 'readMasterSnapshot' | 'upsertMasterSnapshot'>;
  /** The name of the automatic "Before revert" checkpoint (`automaticCheckpointName`, pure). */
  readonly nameAutomaticCheckpoint: AutomaticCheckpointNamer;
  /** The password check of a revert (STORY-06.14): the person's own password, on its own throttle key. */
  readonly stepUp: Pick<StepUpService, 'verifyStepUp'>;
  readonly transactions: TransactionRunner;
  readonly audit: AuditService;
  /** The parsed-version cache; the process's own when none is given (`getCurrentVersion`). Tests pass one. */
  readonly cache?: ConfigVersionCache | undefined;
}

/** The sentence of the 409 `REVERT_BASE_CHANGED`: the same for a version, a master change and a deadlock, and with no number and no value in it. */
export const REVERT_BASE_CHANGED_MESSAGE = 'The configuration or the master data changed while this window was open. Close it and look again.';

/** The sentence of the 422 `REVERT_REFUSED`. The groups carry the names. */
const REVERT_REFUSED_MESSAGE = 'This checkpoint cannot be restored as it is.';

/** What a revert reads under the master locks, and the plan made from it. */
interface RevertState {
  readonly current: ConfigVersion;
  readonly target: ConfigVersion;
  /** Today's master data, always read: the automatic checkpoint stores it, whatever the target holds. */
  readonly currentMasters: MasterSnapshot;
  readonly targetMasters: MasterSnapshot | null;
  /** The identity of today's master data as the base holds it (`hashRevertBase`), for a target with master data; `null` for a configuration only target. */
  readonly masterState: string | null;
  /** Every customer row, read under the locks, for a target with master data (`[]` otherwise): the customers the apply gives the restored defaults to are among them, snapshot or not (AQP-685). */
  readonly customerIds: ReadonlyArray<string>;
  readonly plan: MasterRevertPlan;
}


function viewOf(row: CheckpointRecord, current: boolean): CheckpointView {
  return {
    id: row.id,
    name: row.name,
    versionNumber: row.versionNumber,
    savedAt: row.createdAt.toISOString(),
    savedBy: row.createdByName,
    kind: row.kind,
    scope: scopeOfCheckpoint(row),
    current,
    protected: row.createdBy === null,
  };
}

/** A save runs once and, on a conflict a second run cures (`isRetryableSaveConflict`), once more. */
const SAVE_ATTEMPTS = 2;

/** The 409 for a name that a checkpoint holds, with the sentence for the place it is in. */
function nameTaken(where: CheckpointNamePlace): CheckpointNameTakenError {
  return new CheckpointNameTakenError(where, where === 'deleted' ? CHECKPOINT_NAME_IN_DELETED_MESSAGE : CHECKPOINT_NAME_TAKEN_MESSAGE);
}

/** The version with this ID, parsed (and cached like every version), or the 404 of an ID that is none. */
async function versionOrNotFound(configurations: ConfigRepository, versionId: string, cache: ConfigVersionCache | undefined, tx?: Transaction): Promise<ConfigVersion> {
  try {
    return await getVersionById(configurations, versionId, cache, tx);
  } catch (error) {
    if (error instanceof ConfigVersionMissingError) throw new NotFoundError();
    throw error;
  }
}

const notFound = (): NotFoundError => new NotFoundError(CHECKPOINT_NOT_FOUND_MESSAGE, { code: CHECKPOINT_NOT_FOUND_CODE });

export function createConfigCheckpointService({
  configurations,
  checkpoints,
  masters,
  masterRevert,
  snapshots,
  nameAutomaticCheckpoint,
  stepUp,
  transactions,
  audit,
  cache,
}: ConfigCheckpointDependencies): ConfigCheckpointService {
  /**
   * Steps 3 to 6 of the revert (ADR-022 Addendum 5 point 1), the one and only read: under the master locks, in the revert's own transaction, it reads the versions and today's master data, checks the base (409
   * `REVERT_BASE_CHANGED`), reads the target's stored snapshot, row-locks the materials the apply will remove, counts the open estimates that use them and plans.
   */
  async function readAndPlan(checkpoint: CheckpointTarget, request: RevertRequest, tx: Transaction): Promise<RevertState> {
    const snapshotId = checkpoint.masterSnapshotId;
    const withMasters = snapshotId !== null;
    const current = await getCurrentVersion(configurations, cache, tx);
    const target = await versionOrNotFound(configurations, checkpoint.versionId, cache, tx);
    const currentMasters = await snapshots.readMasterSnapshot(tx);
    // Every customer row, read here, under the six table locks and in this transaction, not taken from the snapshot: a customer with no rate row is in no snapshot (AQP-685, QLT-03). It is part of the base too.
    const customerIds = withMasters ? await masterRevert.listCustomerIds(tx) : [];
    const masterState = withMasters ? hashRevertBase(currentMasters, customerIds) : null;
    if (request.baseVersion !== current.number || request.baseMasterState !== masterState) throw new RevertBaseChangedError(REVERT_BASE_CHANGED_MESSAGE);

    const targetMasters = snapshotId === null ? null : await checkpoints.readStoredSnapshot(snapshotId, tx);
    const planCurrentMasters = withMasters ? currentMasters : null;
    const removed = planCurrentMasters !== null && targetMasters !== null ? removedMaterialIds(planCurrentMasters, targetMasters) : [];
    // Step 4: under the table locks and before the count, every material the apply will remove is row-locked, so a part save in flight is waited for and then counted.
    if (removed.length > 0) await masterRevert.lockMaterialsForRemoval(removed, tx);
    const targetConfiguration: RevertTargetConfiguration = { id: target.id, number: target.number, snapshot: target.document, document: target.document };
    const plan = planMasterRevert({
      current: { id: current.id, number: current.number, snapshot: current.document },
      target: targetConfiguration,
      currentMasters: planCurrentMasters,
      targetMasters,
      rates: withMasters ? [] : (await masters.listProcessItems(tx)).map(({ id, name }) => ({ id, name })),
      openEstimatesByMaterial: await masterRevert.countOpenEstimatesByMaterial(removed, tx),
      heldNames: targetMasters !== null ? await masterRevert.listHeldNames(targetMasters.materials.map((row) => row.id), tx) : { materials: [], treatments: [] },
      customerIds,
    });
    return { current, target, currentMasters, targetMasters, masterState, customerIds, plan };
  }

  /** A plan that is not `ready` is the answer of the revert: 409 for nothing to revert, 422 for a refusal. */
  function assertReady(plan: MasterRevertPlan): asserts plan is Extract<MasterRevertPlan, { outcome: 'ready' }> {
    if (plan.outcome === 'nothing-to-revert') throw new ConflictError(NOTHING_TO_REVERT_MESSAGE, { code: NOTHING_TO_REVERT_CODE });
    if (plan.outcome === 'refused') throw new RevertRefusedError(plan.refusals, REVERT_REFUSED_MESSAGE);
  }

  /** The plan's counts as the entry stores them: an exchange rate is never added or removed by a revert, so those two are the literal 0 (the plan itself never counts them). */
  function auditCounts(counts: RevertMasterCounts | null) {
    return counts === null ? null : { ...counts, exchangeRates: { changed: counts.exchangeRates.changed, added: 0 as const, removed: 0 as const } };
  }

  /**
   * The `master.*` entries of the revert, one for each master record it changed (AQP-682, CLS-01; AC-C34-2, AC-F5), written in the revert's own transaction with one batched `recordMany`: if any entry is refused or cannot be
   * written the whole revert rolls back (AC-F8). The rows come from today's state (read under the master locks, before the apply) and the target's, by the same rules as the apply; a customer's name and Code are read here, as a
   * snapshot names a customer by ID only. A revert that changes no master record, and a target without master data, write none (AC-F6, AC-F7).
   */
  async function recordMasterEntries(caller: ConfigEditCaller, currentMasters: MasterSnapshot, targetMasters: MasterSnapshot, customerIds: ReadonlyArray<string>, tx: Transaction): Promise<void> {
    const customers = customerRateChanges(currentMasters, targetMasters, customerIds);
    const labels = await masterRevert.listCustomerLabels(customers.map((change) => change.customerId), tx);
    const rows = revertRowChanges(currentMasters, targetMasters, customers, labels);
    if (rows.length === 0) return;
    await audit.recordMany(tx, revertMasterEntries({ actorId: caller.user.id, actorLabel: caller.user.name, requestId: caller.requestId }, rows));
  }

  /** The new version, a copy of the target's snapshot, only if the version the plan read is still the latest (two reverts, or a revert and a save, cannot both win). Its number. */
  async function insertRevertedVersion(caller: ConfigEditCaller, checkpoint: CheckpointTarget, current: { readonly number: number }, target: { readonly number: number; readonly document: ConfigDocument }, tx: Transaction): Promise<number> {
    const reason = revertReason(checkpoint.kind === 'AUTO_BEFORE_REVERT' ? null : checkpoint.name, target.number);
    const stored = await configurations.insertVersionAfter({ baseNumber: current.number, snapshot: target.document, reason, createdBy: caller.user.id }, tx);
    if (stored === null) throw new RevertBaseChangedError(REVERT_BASE_CHANGED_MESSAGE);
    return stored.number;
  }

  /** Today's state, stored by its hash, as the automatic checkpoint "before the revert" (ADR-022 7f step 7). The name is tried with a counter until one is free. */
  async function saveUndoCheckpoint(caller: ConfigEditCaller, targetName: string, versionId: string, today: MasterSnapshot, tx: Transaction): Promise<string> {
    const at = await checkpoints.readTransactionTime(tx);
    const { id: masterSnapshotId } = await snapshots.upsertMasterSnapshot(tx, today, caller.user.id);
    const insert = (attempt: number): Promise<string | null> =>
      checkpoints.insertAutomaticCheckpoint({ name: nameAutomaticCheckpoint({ targetName, at, attempt }), createdBy: caller.user.id, versionId, masterSnapshotId }, tx);
    // The first name is free in every ordinary revert: one insert, no lookup.
    const first = await insert(1);
    if (first !== null) return first;
    // It is held (the same target reverted twice in a minute, a deleted undo point, an Admin's own checkpoint of that name). The database says in one statement which of the other names are held, case ignored as the unique index does; the
    // insert of the first free one still decides (AQP-671 A1, ADR-022 Addendum 3 point 7a): its `ON CONFLICT DO NOTHING` meets the index over every checkpoint, listed and deleted (DL-959), so a refusal is a row that holds exactly that name
    // (another request took it after the lookup) and the lookup is asked again from the next try. 999 held names are 3 round trips, not 1,000. A name never stops a revert (AC-CR3-29).
    for (let from = 2; from <= AUTOMATIC_NAME_MAX_ATTEMPT; ) {
      const names = Array.from({ length: AUTOMATIC_NAME_MAX_ATTEMPT - from + 1 }, (_, offset) => nameAutomaticCheckpoint({ targetName, at, attempt: from + offset }));
      const held = new Set(await checkpoints.findHeldNamePositions(names, tx));
      const free = names.findIndex((_name, position) => !held.has(position));
      if (free === -1) break;
      const attempt = from + free;
      const id = await insert(attempt);
      if (id !== null) return id;
      from = attempt + 1;
    }
    // Only a defect reaches the backstop (every name up to the last held, or an insert that fails for another reason and is counted as a clash), and then it is an integrity error that rolls the revert back.
    throw new Error('No free name was found for the automatic checkpoint.');
  }

  /**
   * Step 7 on its own connection. A database error of that connection (a deadlock or serialization failure of the throttle write, a statement or pool timeout, a transaction Prisma ended) is "busy, try again", not "the base moved": it
   * must not reach the revert's concurrency branch, which answers 409 `REVERT_BASE_CHANGED` for this transaction's own statements. `StepUpFailed`, `StepUpLocked`, `UnauthorizedError` and any other error pass through unchanged.
   */
  async function verifyStepUpOrBusy(caller: ConfigEditCaller, password: string): Promise<void> {
    try {
      await stepUp.verifyStepUp(caller, password);
    } catch (error) {
      if (isConcurrencyFailure(error) || isTransactionClosed(error)) throw new DatabaseBusyError({ cause: error });
      throw translateDatabaseError(error);
    }
  }

  async function revertInTransaction(caller: ConfigEditCaller, checkpointId: string, request: RevertRequest, tx: Transaction): Promise<RevertResult> {
    // Step 1, the first statement: the visible checkpoint, `FOR SHARE`. A permanent delete or a hide waits for this transaction, and one that got there first makes this a 404 that writes nothing (DL-952 C2, C3).
    const checkpoint = await checkpoints.lockVisibleTarget(checkpointId, tx);
    if (checkpoint === null) throw notFound();
    // Step 2: the six master tables.
    await masterRevert.lockMasters(tx);
    // Steps 3 to 6: the one read and the plan. A base that moved is 409 `REVERT_BASE_CHANGED`, a target equal to today is 409 `NOTHING_TO_REVERT`, one that cannot be used is 422 `REVERT_REFUSED`: each rolls back and no password was asked.
    const state = await readAndPlan(checkpoint, request, tx);
    assertReady(state.plan);
    const { current, target, currentMasters, targetMasters, customerIds, plan } = state;

    // Step 7: the password, only now that the revert is known to be possible. `verifyStepUp` is called without `tx`: it uses its own pooled connection, so the attempt it reserves (and, on a right password, the failures it clears)
    // is committed whatever the revert does next, and a wrong password still costs an attempt after the rollback. 422 `STEP_UP_FAILED` and 429 `STEP_UP_LOCKED` leave the transaction as themselves and release every lock.
    await verifyStepUpOrBusy(caller, request.password);

    // Step 8: before any change, today's state as the automatic checkpoint (always with master data, even for a configuration only target).
    const undoCheckpointId = await saveUndoCheckpoint(caller, checkpoint.name, current.id, currentMasters, tx);

    const version = plan.configuration === null ? current.number : await insertRevertedVersion(caller, checkpoint, current, target, tx);
    // The customer cells are read by the database from the stored snapshot row, not sent again (AQP-671 A4): that row is the one the locked checkpoint names, which is the state `targetMasters` was read from.
    if (plan.masters !== null && targetMasters !== null && checkpoint.masterSnapshotId !== null) {
      await masterRevert.applyMasterSnapshot(targetMasters, caller.user.id, tx, { snapshotId: checkpoint.masterSnapshotId, customersToDefault: customersToDefault(customerIds, targetMasters) });
      // One `master.*` entry for each record the apply changed, before the revert's own entry (AQP-682).
      await recordMasterEntries(caller, currentMasters, targetMasters, customerIds, tx);
    }

    await audit.record(tx, {
      event: 'config.reverted',
      actorId: caller.user.id,
      actorLabel: caller.user.name,
      requestId: caller.requestId,
      object: { id: target.id, label: revertAuditObjectLabel(checkpoint.name, target.number) },
      before: { version: current.number },
      after: { version, copiedFrom: plan.configuration === null ? null : target.number, masters: plan.masters !== null, counts: auditCounts(plan.masters) },
    });
    const scope: CheckpointScope = checkpoint.masterSnapshotId === null ? 'configuration-only' : 'configuration-and-masters';
    return {
      scope,
      configuration: plan.configuration === null ? null : { copiedFrom: plan.configuration.copiedFrom, version },
      masters: plan.masters satisfies RevertMasterCounts | null,
      // The open and locked estimate counts after the apply are C3-3b's statements; until they are wired the answer carries none.
      estimates: null,
      undoCheckpointId,
    };
  }

  /**
   * One run of the save, in one `REPEATABLE READ` transaction (C7), in this order, so a refusal writes nothing: the latest version; the name among every checkpoint, listed or deleted (409 `CHECKPOINT_NAME_TAKEN`, with
   * `where`); today's master data and its hash; the same-state check, by the same function the list uses (409 `CHECKPOINT_SAME_STATE` unless confirmed); then the snapshot row and the checkpoint row. A refusal after the snapshot row (the unique
   * index beating the name check) rolls it back with the rest.
   */
  async function saveOnce(caller: ConfigEditCaller, name: string, confirmSameState: boolean, tx: Transaction): Promise<CheckpointView> {
    const latest = await configurations.findLatestRef(tx);
    if (latest === null) throw new ConfigVersionMissingError();
    // One name across the list and Deleted checkpoints (DL-959), asked of the database with the unique index's own `lower()`, so the check and the index cannot disagree.
    const holder = await checkpoints.findNameHolder(name, tx);
    if (holder !== null) throw nameTaken(holder);
    const visible = await checkpoints.listCheckpoints(tx);

    const today = await snapshots.readMasterSnapshot(tx);
    const todayHash = hashMasterSnapshot(today);
    // The list is newest first, so the first match is the newest checkpoint that holds this state.
    const same = visible.find((row) => isCurrentCheckpoint(row, latest.id, todayHash));
    if (same !== undefined && !confirmSameState) throw new CheckpointSameStateError({ id: same.id, name: same.name }, CHECKPOINT_SAME_STATE_MESSAGE);

    const { id: masterSnapshotId } = await snapshots.upsertMasterSnapshot(tx, today, caller.user.id);
    const stored = await checkpoints.insertCheckpoint({ name, createdBy: caller.user.id, versionId: latest.id, masterSnapshotId }, tx);
    // The backstop (another request stored the name after the lookup): a listed holder is the safe thing to say, and its sentence is true in either place.
    if (stored === null) throw nameTaken('listed');
    // It names the latest version and holds today's master data, so it is Current by the definition itself.
    return viewOf(stored, true);
  }

  return {
    async listCheckpoints(caller) {
      assertMayEditConfiguration(caller.user);
      const rows = await checkpoints.listCheckpoints();
      const latest = await configurations.findLatestRef();
      // Today's master data is read and hashed once for the whole list.
      const todayHash = hashMasterSnapshot(await snapshots.readMasterSnapshot());
      return { checkpoints: rows.map((row) => viewOf(row, latest !== null && isCurrentCheckpoint(row, latest.id, todayHash))) };
    },

    async saveCheckpoint(caller, request) {
      assertMayEditConfiguration(caller.user);
      const checked = checkCheckpointName(request.name);
      if (!checked.ok) throw new FieldValidationError([{ field: 'name', message: checked.message }]);
      for (let attempt = 1; ; attempt += 1) {
        try {
          return await transactions.run((tx) => saveOnce(caller, checked.name, request.confirmSameState === true, tx), { isolation: 'repeatable-read' });
        } catch (error) {
          if (!isRetryableSaveConflict(error)) throw error;
          // The second run reads the database afresh. If that fails the same way, the portal is busy: the Admin may try again.
          if (attempt >= SAVE_ATTEMPTS) throw new DatabaseBusyError({ cause: error });
        }
      }
    },

    /**
     * **A delete, in this order** (ADR-022 Decision 4 and Addendum 2 point 1; AC-CR3-20, AC-CR3-24; a refusal that can be known first costs no password try):
     *   1. the role (above);
     *   2. the **listed** checkpoint by ID: unknown or deleted is 404 `CHECKPOINT_NOT_FOUND`, one answer for both;
     *   3. the original configuration (`created_by IS NULL`): 409 `CHECKPOINT_PROTECTED`, before the password (OQ-PM-38 A);
     *   4. **the password** on the same `stepup` key as a revert and every other password action: five wrong tries across all of them lock all of them (NFR-004);
     *   5. one transaction: the row lock `FOR NO KEY UPDATE NOWAIT` (a revert to it holds `FOR SHARE`, another delete holds this lock: 409 `CHECKPOINT_BUSY` at once, nothing waited for; a row hidden meanwhile is 404),
     *      **the audit entry, then the hide**: the database refuses a hide whose `config.checkpoint_hidden` entry is not written yet (the guard of C3-1), so the entry comes first, and the hide must change exactly one row.
     * A fault anywhere rolls back both. It reads no snapshot, takes no master lock and writes no version, estimate, calculation, approval or other checkpoint (rule x item 4). The entry holds the checkpoint's name in its
     * label, its kind and what it held as a word, and no value (NFR-042).
     */
    async deleteCheckpoint(caller, checkpointId, request) {
      assertMayEditConfiguration(caller.user);
      const found = await checkpoints.findListedForDelete(checkpointId);
      if (found === null) throw new NotFoundError(CHECKPOINT_NOT_FOUND_MESSAGE, { code: CHECKPOINT_NOT_FOUND_CODE });
      if (found.isOriginal) throw new ConflictError(CHECKPOINT_PROTECTED_MESSAGE, { code: CHECKPOINT_PROTECTED_CODE });

      await stepUp.verifyStepUp(caller, request.password);

      await transactions.run(async (tx) => {
        const lock = await checkpoints.lockListedForHide(checkpointId, tx);
        if (lock.status === 'busy') throw new ConflictError(CHECKPOINT_BUSY_MESSAGE, { code: CHECKPOINT_BUSY_CODE });
        if (lock.status === 'gone') throw new NotFoundError(CHECKPOINT_NOT_FOUND_MESSAGE, { code: CHECKPOINT_NOT_FOUND_CODE });
        const locked = lock.checkpoint;
        // The row cannot become the original, but the lock read it, and the rule is the same one line.
        if (locked.isOriginal) throw new ConflictError(CHECKPOINT_PROTECTED_MESSAGE, { code: CHECKPOINT_PROTECTED_CODE });
        await audit.record(tx, {
          event: CHECKPOINT_HIDDEN_EVENT,
          actorId: caller.user.id,
          actorLabel: caller.user.name,
          requestId: caller.requestId,
          object: { id: locked.id, label: checkpointAuditLabel(locked.name) },
          before: { kind: locked.kind, scope: locked.scope, listed: true },
          after: { listed: false },
        });
        const changed = await checkpoints.hideCheckpoint({ id: locked.id, hiddenBy: caller.user.id }, tx);
        // Never a hidden checkpoint without its entry, or an entry without its hide: any other count rolls the entry back, and is a fault of ours (500), not a refusal.
        if (changed !== 1) throw new Error(`A checkpoint hide changed ${String(changed)} rows; it must change exactly one.`);
      });
    },

    async revertToCheckpoint(caller, checkpointId, request) {
      assertMayEditConfiguration(caller.user);
      try {
        // READ COMMITTED is pinned (DL-960 C14): the count after the row locks must take a fresh snapshot, and a manual save of the automatic name that commits meanwhile must be found, not raise 40001.
        // The budget is the revert's own: a legitimately long transaction at the NFR-011 volume, as the import's confirm is (see `REVERT_TRANSACTION_BUDGET`).
        return await transactions.run((tx) => revertInTransaction(caller, checkpointId, request, tx), { isolation: 'read-committed', budget: REVERT_TRANSACTION_BUDGET });
      } catch (error) {
        // Busy already (step 7's connection): its cause chain may hold a deadlock code, which must not be read as a moved base below.
        if (error instanceof DatabaseBusyError) throw error;
        // The transaction ran past its budget (Prisma ends it with P2028, for example when step 7 waited for a pooled connection while the locks were held): busy, the same answer as a lock wait that timed out. Nothing was written.
        if (isTransactionClosed(error)) throw new DatabaseBusyError({ cause: error });
        // A deadlock or a serialization failure met a concurrent change: the same answer as a base that moved, and nothing was written. Step 7's own database errors never get here as such (see `verifyStepUpOrBusy`).
        if (isConcurrencyFailure(error)) throw new RevertBaseChangedError(REVERT_BASE_CHANGED_MESSAGE, { cause: error });
        throw error;
      }
    },
  };
}
