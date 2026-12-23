import { CheckpointNameTakenError, CheckpointSameStateError, ConfigVersionChangedError, CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, CHECKPOINT_PROTECTED_CODE, ConflictError, DatabaseBusyError, FieldValidationError, NOTHING_TO_REVERT_CODE, NotFoundError, type CheckpointNamePlace } from '../../lib/errors';
import { CHECKPOINT_HIDDEN_EVENT } from '../../lib/config/checkpoint-audit-events';
import { CHECKPOINT_BUSY_MESSAGE, CHECKPOINT_NOT_FOUND_MESSAGE, CHECKPOINT_PROTECTED_MESSAGE, checkpointAuditLabel } from '../../lib/config/checkpoint-delete';
import {
  checkCheckpointName,
  CHECKPOINT_NAME_IN_DELETED_MESSAGE,
  CHECKPOINT_NAME_TAKEN_MESSAGE,
  CHECKPOINT_SAME_STATE_MESSAGE,
  NOTHING_TO_REVERT_MESSAGE,
  revertVersionChangedMessage,
  type CheckpointKind,
  type CheckpointScope,
} from '../../lib/config/checkpoint';
import { hashMasterSnapshot } from '../../lib/config/master-snapshot-hash';
import { planRevert, revertAuditObjectLabel, revertReason, unusableMessage } from '../../lib/config/revert';
import { isCurrentCheckpoint, isRetryableSaveConflict, scopeOfCheckpoint, type ConfigCheckpointRepository, type CheckpointRecord } from '../repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../repositories/config-repository';
import type { MasterRepository } from '../repositories/master-repository';
import type { MasterSnapshotRepository } from '../repositories/master-snapshot-repository';
import type { Transaction, TransactionRunner } from '../repositories/transaction';

import type { AuditService } from './audit-service';
import { assertMayEditConfiguration, type ConfigEditCaller } from './config-edit-service';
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
 * **A revert, in this order** (AC-4; a refusal costs nothing, and a target that cannot be reverted to never asks for a password):
 *   1. the role (above), then the target: 404 for a version that is none. A revert is by **version ID**, so an undo, which has no checkpoint, works (architecture section 16.4 item 8);
 *   2. the base version: 409 `CONFIG_VERSION_CHANGED` when the screen was opened on a version that is no longer the latest;
 *   3. the target against the current configuration: 409 `NOTHING_TO_REVERT` when its content is the same; then against today's Process master: 422 naming each field that reads a rate the master no longer has (AC-5);
 *   4. **the password**, through `verifyStepUp` on its own throttle key: 422 `STEP_UP_FAILED`, 429 `STEP_UP_LOCKED`;
 *   5. one transaction: the new version, **a copy of the target's snapshot** stored through the one writer `insertVersionAfter` (only if the version the checks read is still the latest, so two reverts, or a revert and a
 *      save, cannot both win: 409 `CONFIG_VERSION_CHANGED`, which also covers a save that landed while the password was being checked), and the audit entry `config.reverted`. A failure in either rolls back both.
 * A revert never edits or deletes a version, and touches no estimate, calculation, approval, master or image: a calculation names the version it was made with (NFR-026), so an approved estimate keeps its figures and
 * layout (AC-6), and a Draft uses the reverted layout from its next calculation. The password reaches `verifyStepUp` and nowhere else.
 */

/**
 * One checkpoint as the screen reads it: the name, the version it names, when it was saved and by whom, what it holds and whether it is the state the portal is in now (CR-03, AQP-670). No snapshot and no hash: a
 * checkpoint holds rates and prices, and the Admin is told only whether it matches.
 */
export interface CheckpointView {
  readonly id: string;
  readonly name: string;
  /** The version the checkpoint names. **Transitional**: the revert is by this ID until C3-3 (AQP-671) makes it by the checkpoint's own ID and removes this key. */
  readonly versionId: string;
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
}

export interface RevertResult {
  /** The number of the version the revert made. */
  readonly version: number;
  /** The number of the version whose snapshot it copied. */
  readonly copiedFrom: number;
  /** The ID of the version that was the latest just before: the target of "Revert to the version from before" (AC-7). */
  readonly undoVersionId: string;
}

/** `DELETE /config/checkpoints/{id}`: the person's own password, in the body and nowhere else. */
export interface DeleteCheckpointRequest {
  readonly password: string;
}

export interface ConfigCheckpointService {
  /** `GET /config/checkpoints`: every visible checkpoint, newest first, with the server's own "Current". */
  listCheckpoints(caller: ConfigEditCaller): Promise<CheckpointsView>;
  /** `POST /config/checkpoints`: a name for the latest version and the master data as they are now. No new version, no password, no audit entry. */
  saveCheckpoint(caller: ConfigEditCaller, request: SaveCheckpointRequest): Promise<CheckpointView>;
  /**
   * `DELETE /config/checkpoints/{id}` (CR-03, AQP-675; FR-141): hides one checkpoint, after the role, 404, 409 `CHECKPOINT_PROTECTED` for the original configuration and the password. One transaction: the row lock
   * (`NOWAIT`, 409 `CHECKPOINT_BUSY`), the one `config.checkpoint_hidden` entry, then the one-row hide. Answers nothing.
   */
  deleteCheckpoint(caller: ConfigEditCaller, checkpointId: string, request: DeleteCheckpointRequest): Promise<void>;
  /** `POST /config/versions/{id}/revert`: one new version equal to the target's snapshot, and its audit entry, after the checks and the password. */
  revert(caller: ConfigEditCaller, versionId: string, request: RevertRequest): Promise<RevertResult>;
}

export interface ConfigCheckpointDependencies {
  readonly configurations: ConfigRepository;
  readonly checkpoints: ConfigCheckpointRepository;
  /** The Process Master: its rates are the names a formula may use, which decide whether a target can still be used. */
  readonly masters: Pick<MasterRepository, 'listProcessItems'>;
  /** The master data a save stores and the list compares: the builder, and `upsertMasterSnapshot`, the only way to a snapshot ID. */
  readonly snapshots: Pick<MasterSnapshotRepository, 'readMasterSnapshot' | 'upsertMasterSnapshot'>;
  /** The password check of a revert (STORY-06.14): the person's own password, on its own throttle key. */
  readonly stepUp: Pick<StepUpService, 'verifyStepUp'>;
  readonly transactions: TransactionRunner;
  readonly audit: AuditService;
  /** The parsed-version cache; the process's own when none is given (`getCurrentVersion`). Tests pass one. */
  readonly cache?: ConfigVersionCache | undefined;
}

function viewOf(row: CheckpointRecord, current: boolean): CheckpointView {
  return {
    id: row.id,
    name: row.name,
    versionId: row.versionId,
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
async function versionOrNotFound(configurations: ConfigRepository, versionId: string, cache: ConfigVersionCache | undefined): Promise<ConfigVersion> {
  try {
    return await getVersionById(configurations, versionId, cache);
  } catch (error) {
    if (error instanceof ConfigVersionMissingError) throw new NotFoundError();
    throw error;
  }
}

export function createConfigCheckpointService({ configurations, checkpoints, masters, snapshots, stepUp, transactions, audit, cache }: ConfigCheckpointDependencies): ConfigCheckpointService {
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

    async revert(caller, versionId, request) {
      assertMayEditConfiguration(caller.user);
      const target = await versionOrNotFound(configurations, versionId, cache);
      const current = await getCurrentVersion(configurations, cache);
      if (request.baseVersion !== current.number) throw new ConfigVersionChangedError(current.number, revertVersionChangedMessage(current.number));

      const plan = planRevert({
        current: { id: current.id, number: current.number, snapshot: current.document },
        target: { id: target.id, number: target.number, snapshot: target.document },
        document: target.document,
        rates: (await masters.listProcessItems()).map(({ id, name }) => ({ id, name })),
      });
      if (!plan.ok) {
        if (plan.reason === 'nothing-to-revert') throw new ConflictError(NOTHING_TO_REVERT_MESSAGE, { code: NOTHING_TO_REVERT_CODE });
        throw new FieldValidationError(plan.fields.map((field) => ({ field: `${field.letter} ${field.label}`, message: unusableMessage(field) })));
      }

      // The password, after every check that can fail on the target and before anything is written: a wrong password costs one of five attempts, a target that cannot be used costs none.
      await stepUp.verifyStepUp(caller, request.password);

      return await transactions.run(async (tx) => {
        const name = await checkpoints.findNameOfVersion(target.id, tx);
        const stored = await configurations.insertVersionAfter({ baseNumber: current.number, snapshot: plan.snapshot, reason: revertReason(name, target.number), createdBy: caller.user.id }, tx);
        if (stored === null) {
          const latest = await configurations.findLatestRef(tx);
          const newest = latest?.number ?? current.number;
          throw new ConfigVersionChangedError(newest, revertVersionChangedMessage(newest));
        }
        await audit.record(tx, {
          event: 'config.reverted',
          actorId: caller.user.id,
          actorLabel: caller.user.name,
          requestId: caller.requestId,
          object: { id: target.id, label: revertAuditObjectLabel(name, target.number) },
          before: { version: current.number },
          after: { version: stored.number, copiedFrom: target.number },
        });
        return { version: stored.number, copiedFrom: target.number, undoVersionId: current.id };
      });
    },
  };
}
