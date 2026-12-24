import { CHECKPOINT_DELETED_EVENT, CHECKPOINT_RESTORED_EVENT } from '../../lib/config/checkpoint-audit-events';
import { PURGE_BUSY_MESSAGE, purgedAuditLabel } from '../../lib/config/checkpoint-purge';
import { DELETED_CHECKPOINT_NOT_FOUND_MESSAGE, RESTORE_BUSY_MESSAGE, restoredAuditLabel } from '../../lib/config/checkpoint-restore';
import type { CheckpointKind, CheckpointScope } from '../../lib/config/checkpoint';
import { hashMasterSnapshot } from '../../lib/config/master-snapshot-hash';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, ConflictError, NotFoundError } from '../../lib/errors';
import { isCurrentCheckpoint, scopeOfCheckpoint, type CheckpointRecord } from '../repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../repositories/config-repository';
import type { DeletedCheckpointRepository } from '../repositories/deleted-checkpoint-repository';
import type { MasterSnapshotRepository } from '../repositories/master-snapshot-repository';
import type { TransactionRunner } from '../repositories/transaction';

import type { AuditService } from './audit-service';
import { assertMayEditConfiguration, type ConfigEditCaller } from './config-edit-service';
import type { CheckpointView } from './config-checkpoint-service';
import type { StepUpService } from './step-up-service';

/**
 * The Deleted checkpoints view, Restore and Delete permanently (CR-03, AQP-678 and AQP-679; FR-142; ADR-022 Decisions 1 and 4 and Addendums 2 and 3; AC-CR3-27 to AC-CR3-29, AC-CR3-33; NFR-004, NFR-011). Both are for the Admin alone
 * (`assertMayEditConfiguration`, checked first, again, even though the route's manifest row refuses a Lead and an Engineer before this runs). Nothing this service answers holds a snapshot, a formula or a rate:
 * a checkpoint is a name, a number, a time, a person's name and, for the Admin, whether it matches the state the portal is in now.
 *
 * **A Restore has no name step** (Addendum 3 point 3, DL-959): a name is unique across the list and Deleted checkpoints together, so no listed checkpoint can hold a deleted one's name. Nothing here looks up
 * a name, maps a unique violation, or answers a name clash; a mixed-capitals name comes back unchanged.
 */

/** One deleted checkpoint as the screen reads it. It carries no name-clash state: there is no clash to show. */
export interface DeletedCheckpointView {
  readonly id: string;
  readonly name: string;
  readonly versionNumber: number;
  /** An ISO 8601 instant in UTC; the screen shows IST. */
  readonly savedAt: string;
  readonly savedBy: string | null;
  /** An ISO 8601 instant in UTC. */
  readonly deletedAt: string;
  readonly deletedBy: string;
  readonly kind: CheckpointKind;
  readonly scope: CheckpointScope;
  /** The server decides, with the function the main list uses (`isCurrentCheckpoint`). A configuration only checkpoint never matches. */
  readonly matchesCurrent: boolean;
}

export interface DeletedCheckpointsView {
  /** Newest deleted first. */
  readonly checkpoints: ReadonlyArray<DeletedCheckpointView>;
}

export interface RestoreCheckpointRequest {
  /** The Admin's own password (NFR-004). It reaches `verifyStepUp` and nowhere else. */
  readonly password: string;
}

export interface PurgeCheckpointRequest {
  /** The Admin's own password (NFR-004). It reaches `verifyStepUp` and nowhere else. */
  readonly password: string;
}

export interface RestoreCheckpointResult {
  /** The checkpoint as the main list shows it, listed again. */
  readonly checkpoint: CheckpointView;
}

export interface DeletedCheckpointService {
  /** `GET /config/checkpoints/deleted`: no body, no password, no lock, no audit entry. */
  listDeletedCheckpoints(caller: ConfigEditCaller): Promise<DeletedCheckpointsView>;
  /** `POST /config/checkpoints/deleted/{id}/restore`: after the checks and the password, one audit entry, written first, and the one-row un-hide, in one transaction. */
  restoreCheckpoint(caller: ConfigEditCaller, checkpointId: string, request: RestoreCheckpointRequest): Promise<RestoreCheckpointResult>;
  /**
   * `DELETE /config/checkpoints/deleted/{id}` (ADR-022 Addendum 2 point 4.3): after the checks and the password, one `READ COMMITTED` transaction that locks the row, writes the one `config.checkpoint_deleted`
   * entry and then calls `purge_hidden_checkpoint`. Answers nothing (204).
   */
  purgeCheckpoint(caller: ConfigEditCaller, checkpointId: string, request: PurgeCheckpointRequest): Promise<void>;
}

export interface DeletedCheckpointDependencies {
  readonly deleted: DeletedCheckpointRepository;
  /** The latest version's ID: what "Current" compares a checkpoint's version with. */
  readonly configurations: Pick<ConfigRepository, 'findLatestRef'>;
  /** Today's master data, read to judge "Current"; nothing is stored. */
  readonly snapshots: Pick<MasterSnapshotRepository, 'readMasterSnapshot'>;
  /** The password check of a Restore: the person's own password, on the one `stepup` key every password action shares. */
  readonly stepUp: Pick<StepUpService, 'verifyStepUp'>;
  readonly transactions: TransactionRunner;
  readonly audit: AuditService;
}

function notFound(): NotFoundError {
  return new NotFoundError(DELETED_CHECKPOINT_NOT_FOUND_MESSAGE, { code: CHECKPOINT_NOT_FOUND_CODE });
}

function checkpointView(row: CheckpointRecord, current: boolean): CheckpointView {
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

export function createDeletedCheckpointService({ deleted, configurations, snapshots, stepUp, transactions, audit }: DeletedCheckpointDependencies): DeletedCheckpointService {
  return {
    async listDeletedCheckpoints(caller) {
      assertMayEditConfiguration(caller.user);
      const rows = await deleted.listDeleted();
      const latest = await configurations.findLatestRef();
      const todayHash = hashMasterSnapshot(await snapshots.readMasterSnapshot());
      return {
        checkpoints: rows.map((row) => ({
          id: row.id,
          name: row.name,
          versionNumber: row.versionNumber,
          savedAt: row.createdAt.toISOString(),
          savedBy: row.createdByName,
          deletedAt: row.deletedAt.toISOString(),
          deletedBy: row.deletedBy,
          kind: row.kind,
          scope: scopeOfCheckpoint(row),
          matchesCurrent: latest !== null && isCurrentCheckpoint(row, latest.id, todayHash),
        })),
      };
    },

    /**
     * **A Restore, in this order** (ADR-022 Addendum 2 point 4; a refusal that can be known first costs no password try):
     *   1. the role;
     *   2. the checkpoint among the **deleted** ones: unknown, listed or gone is 404 `CHECKPOINT_NOT_FOUND`;
     *   3. **the password** on the shared `stepup` key: five wrong tries across every password action lock all of them (NFR-004);
     *   4. today's master data is read (no transaction) to judge "Current" for the answer;
     *   5. one transaction that holds the lock, the entry and the un-hide and nothing else: the row is locked `NOWAIT` (busy is 409 `CHECKPOINT_BUSY`, gone is 404), the `config.checkpoint_restored` entry is written,
     *      **then** the one-row un-hide, whose count must be exactly 1, so a fault at any point leaves no entry and no restore.
     */
    async restoreCheckpoint(caller, checkpointId, request) {
      assertMayEditConfiguration(caller.user);
      const found = await deleted.findDeleted(checkpointId);
      if (found === null) throw notFound();

      await stepUp.verifyStepUp(caller, request.password);

      // "Current" is judged here, after the password and before the transaction, as the list judges it: the builder opens its own consistent snapshot, the full master read does not run while the row is locked
      // (which would widen the window of a spurious 409 for a second restore or a permanent delete), and a fault in a read that changes nothing cannot undo a restore that was otherwise good (QLT-02). The
      // un-hide changes neither the version nor the master data, so the value is the same as one judged after it.
      const latest = await configurations.findLatestRef();
      const todayHash = hashMasterSnapshot(await snapshots.readMasterSnapshot());

      return await transactions.run(async (tx) => {
        const lock = await deleted.lockDeletedForRestore(checkpointId, tx);
        if (lock.status === 'busy') throw new ConflictError(RESTORE_BUSY_MESSAGE, { code: CHECKPOINT_BUSY_CODE });
        if (lock.status === 'gone') throw notFound();
        const locked = lock.checkpoint;
        await audit.record(tx, {
          event: CHECKPOINT_RESTORED_EVENT,
          actorId: caller.user.id,
          actorLabel: caller.user.name,
          requestId: caller.requestId,
          object: { id: locked.id, label: restoredAuditLabel(locked.name) },
          before: { kind: locked.kind, deletedAt: locked.deletedAt.toISOString() },
          after: { listed: true },
        });
        const changed = await deleted.restoreCheckpoint(locked.id, tx);
        // Never an entry without its restore, or a restore without its entry: any other count rolls the entry back, and is a fault of ours (500), not a refusal.
        if (changed !== 1) throw new Error(`A checkpoint restore changed ${String(changed)} rows; it must change exactly one.`);
        // The checkpoint is immutable but for this one change, so the row read before the password is the row that was restored.
        return { checkpoint: checkpointView(found, latest !== null && isCurrentCheckpoint(found, latest.id, todayHash)) };
      });
    },

    /**
     * **A permanent delete, in this order** (ADR-022 Addendum 2 point 4.3; a refusal that can be known first costs no password try):
     *   1. the role;
     *   2. the checkpoint among the **deleted** ones: unknown, listed, the original configuration (never deleted, so never here) or already removed is 404 `CHECKPOINT_NOT_FOUND`;
     *   3. **the password** on the shared `stepup` key;
     *   4. one transaction, **`READ COMMITTED`** (no isolation is named, so the function's orphan check takes a fresh snapshot after its table lock is granted, and the function refuses any other level):
     *      the row is locked `FOR UPDATE NOWAIT` (busy is 409 `CHECKPOINT_BUSY`, gone is 404), the `config.checkpoint_deleted` entry is written **first**, because the database refuses the removal
     *      without it, then `purge_hidden_checkpoint`. The function waits at most 200 ms for its table lock: that wait ends as `busy`, and the throw rolls the entry back, so nothing is written.
     * Never a removed checkpoint without its entry, and never an entry with the checkpoint still there after the commit.
     */
    async purgeCheckpoint(caller, checkpointId, request) {
      assertMayEditConfiguration(caller.user);
      const found = await deleted.findDeleted(checkpointId);
      if (found === null) throw notFound();

      await stepUp.verifyStepUp(caller, request.password);

      await transactions.run(async (tx) => {
        const lock = await deleted.lockDeletedForPurge(checkpointId, tx);
        if (lock.status === 'busy') throw new ConflictError(PURGE_BUSY_MESSAGE, { code: CHECKPOINT_BUSY_CODE });
        if (lock.status === 'gone') throw notFound();
        const locked = lock.checkpoint;
        await audit.record(tx, {
          event: CHECKPOINT_DELETED_EVENT,
          actorId: caller.user.id,
          actorLabel: caller.user.name,
          requestId: caller.requestId,
          object: { id: locked.id, label: purgedAuditLabel(locked.name) },
          before: { kind: locked.kind, savedAt: locked.savedAt.toISOString(), deletedAt: locked.deletedAt.toISOString() },
          after: { erased: true },
        });
        const outcome = await deleted.purgeCheckpoint(locked.id, tx);
        // Both of these throw inside the transaction, so the entry is rolled back with them: a refused delete writes no entry.
        if (outcome === 'busy') throw new ConflictError(PURGE_BUSY_MESSAGE, { code: CHECKPOINT_BUSY_CODE });
        if (outcome === 'gone') throw notFound();
      });
    },
  };
}
