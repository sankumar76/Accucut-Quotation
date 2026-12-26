import { hashRevertBase } from '../../lib/config/master-snapshot-hash';
import { planMasterRevert, removedMaterialIds, type RevertTargetConfiguration } from '../../lib/config/revert-plan';
import type {
  CheckpointScope,
  ConfigurationCopy,
  RevertBase,
  RevertEstimateCounts,
  RevertMasterCounts,
  RevertRefusals,
} from '../../lib/config/revert-plan-types';
import { CHECKPOINT_NOT_FOUND_CODE, NotFoundError } from '../../lib/errors';
import type { ConfigCheckpointRepository } from '../repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../repositories/config-repository';
import type { MasterRepository } from '../repositories/master-repository';
import type { MasterRevertRepository } from '../repositories/master-revert-repository';
import type { MasterSnapshotRepository } from '../repositories/master-snapshot-repository';
import type { RevertPreviewRepository } from '../repositories/revert-preview-repository';
import type { TransactionRunner } from '../repositories/transaction';

import { assertMayEditConfiguration, type ConfigEditCaller } from './config-edit-service';
import { getCurrentVersion, getVersionById, type ConfigVersionCache } from './config-service';

/**
 * The revert preview (CR-03, AQP-672 C3-3b; ADR-022 Addendum 1 points 1, 2 and 5; PRD rule (i), AC-CR3-8, AC-CR3-12, AC-CR3-13, AC-CR3-15; FR-078, FR-080; NFR-002, NFR-033, NFR-036): what a revert to a checkpoint would
 * change, before the Admin types a password. **Read only, and it asks for nothing**: no password, no step-up try, no lock, no row written and no audit entry (nothing changed).
 *
 * **Restricted** (ADR-008, NFR-002): it reads today's master data and the checkpoint's stored copy, which hold every rate and price, so this file is blocked for every Engineer view
 * (`tests/security/engineer-import-rule.test.ts`). The manifest row is for the Admin alone, so `withRoute` answers a Lead and an Engineer 403 and a signed-out caller 401, and the method refuses a role that is not
 * the Admin **again before it reads anything** (`assertMayEditConfiguration`). The answer holds names, version numbers, counts and one opaque hash, never a value (`config-revert-preview.ts`).
 *
 * **In this order**: the role; then, in **one `REPEATABLE READ READ ONLY` transaction** (so the base and every count come from one moment, and the database itself refuses a write or a row lock): the listed checkpoint
 * by ID, else 404 `CHECKPOINT_NOT_FOUND` (unknown or hidden: the same answer, AC-CR3-19); the two configurations; for a checkpoint with master data, today's master snapshot and its hash (the base the revert sends
 * back) and the checkpoint's stored copy; then **`planMasterRevert`, the pure plan the revert itself runs** (`config-checkpoint-service.ts`), so a preview and a revert on one base give the same list counts
 * (AC-C33b-3); and, for a plan that is ready, the two estimate counts. A refusal and a revert with nothing to change are facts about the state, not errors of the request: a **200** with `outcome`. The only errors are
 * 401, 403, 404 and the 503 `DATABASE_BUSY` that every database call can give.
 *
 * `masters` and `estimates` are null for a configuration only checkpoint (its revert touches no master) and for an outcome that is not `ready`; `refusals` is non-null only for `refused`. The estimate counts are not
 * part of the base: a Calculate between the preview and the revert can change them, and the revert answers its own (Addendum 1 point 2).
 */

/** The sentence of the 404, the same as the revert's for a checkpoint that is none or is not listed (`config-checkpoint-service.ts`; a test holds the two equal). */
const CHECKPOINT_NOT_FOUND_MESSAGE = 'That checkpoint is not in the list.';

export type RevertPreviewOutcome = 'ready' | 'nothing-to-revert' | 'refused';

/** What the preview answers (Addendum 1 point 1). Counts, names and version numbers only. */
export interface RevertPreview {
  readonly checkpoint: { readonly id: string; readonly name: string; readonly scope: CheckpointScope };
  readonly outcome: RevertPreviewOutcome;
  readonly base: RevertBase;
  readonly configuration: ConfigurationCopy | null;
  readonly masters: RevertMasterCounts | null;
  readonly estimates: RevertEstimateCounts | null;
  readonly refusals: RevertRefusals | null;
}

export interface ConfigRevertPreviewService {
  /** `GET /config/checkpoints/{id}/revert-preview`: what the revert would change, read only. */
  previewRevert(caller: ConfigEditCaller, checkpointId: string): Promise<RevertPreview>;
}

export interface ConfigRevertPreviewDependencies {
  readonly configurations: ConfigRepository;
  /** The listed checkpoint by ID (no lock: the preview's transaction is read only) and the stored copy it holds. */
  readonly checkpoints: Pick<ConfigCheckpointRepository, 'findVisibleTarget' | 'readStoredSnapshot'>;
  /** The Process Master's IDs and names, read on the preview's transaction: the rates a configuration only target's formulas may read. */
  readonly masters: Pick<MasterRepository, 'listProcessItemNames'>;
  /** The two plan inputs only the database knows: which removed materials an open estimate uses, and which names rows outside every snapshot hold. */
  readonly masterRevert: Pick<MasterRevertRepository, 'listHeldNames' | 'listCustomerIds'>;
  /** Today's master data (the C3-1b builder), read on the preview's transaction. */
  readonly masterSnapshots: Pick<MasterSnapshotRepository, 'readMasterSnapshot'>;
  /** The read-only mark and the two estimate-count statements. */
  readonly previews: RevertPreviewRepository;
  readonly transactions: TransactionRunner;
  /** The parsed-version cache; the process's own when none is given. Tests pass one. */
  readonly cache?: ConfigVersionCache | undefined;
}

export function createConfigRevertPreviewService({ configurations, checkpoints, masters, masterRevert, masterSnapshots, previews, transactions, cache }: ConfigRevertPreviewDependencies): ConfigRevertPreviewService {
  return {
    async previewRevert(caller, checkpointId) {
      // `async`, so the refusal of a role is a rejected promise like every other error, not a throw before one exists.
      assertMayEditConfiguration(caller.user);
      return await transactions.run(
        async (tx): Promise<RevertPreview> => {
          await previews.holdReadOnly(tx);
          const checkpoint = await checkpoints.findVisibleTarget(checkpointId, tx);
          if (checkpoint === null) throw new NotFoundError(CHECKPOINT_NOT_FOUND_MESSAGE, { code: CHECKPOINT_NOT_FOUND_CODE });

          // The reads of the revert's own plan (`readAndPlan`), on this one snapshot. A configuration only checkpoint has no master data to compare, and its formulas are checked against today's Process Master.
          const withMasters = checkpoint.masterSnapshotId !== null;
          const current = await getCurrentVersion(configurations, cache, tx);
          const target = await getVersionById(configurations, checkpoint.versionId, cache, tx);
          const currentMasters = withMasters ? await masterSnapshots.readMasterSnapshot(tx) : null;
          const targetMasters = withMasters ? await checkpoints.readStoredSnapshot(checkpoint.masterSnapshotId ?? '', tx) : null;
          const removed = currentMasters !== null && targetMasters !== null ? removedMaterialIds(currentMasters, targetMasters) : [];
          // One pass over the parts for the revert's refusal (a) and for `lockedBlocked`: the same materials, the ones the plan removes (`changedKeys.removedMaterials` is this list).
          const used = await previews.countEstimatesUsingMaterials(removed, tx);
          // The same read as the revert's, so the preview counts the cells of a customer with no rate row (AQP-685, QLT-03) and the base it returns holds that customer.
          const customerIds = withMasters ? await masterRevert.listCustomerIds(tx) : [];
          const targetConfiguration: RevertTargetConfiguration = { id: target.id, number: target.number, snapshot: target.document, document: target.document };
          const plan = planMasterRevert({
            current: { id: current.id, number: current.number, snapshot: current.document },
            target: targetConfiguration,
            currentMasters,
            targetMasters,
            rates: withMasters ? [] : (await masters.listProcessItemNames(tx)).map(({ id, name }) => ({ id, name })),
            openEstimatesByMaterial: used.openByMaterial,
            heldNames: targetMasters !== null ? await masterRevert.listHeldNames(targetMasters.materials.map((row) => row.id), tx) : { materials: [], treatments: [] },
            customerIds,
          });

          const base: RevertBase = { version: current.number, masterState: currentMasters === null ? null : hashRevertBase(currentMasters, customerIds) };
          const scope: CheckpointScope = withMasters ? 'configuration-and-masters' : 'configuration-only';
          const identity = { id: checkpoint.id, name: checkpoint.name, scope };
          if (plan.outcome === 'nothing-to-revert') return { checkpoint: identity, outcome: plan.outcome, base, configuration: null, masters: null, estimates: null, refusals: null };
          if (plan.outcome === 'refused') return { checkpoint: identity, outcome: plan.outcome, base, configuration: null, masters: null, estimates: null, refusals: plan.refusals };

          // Ready. The estimate counts need the keys the plan says it changes, which a configuration only plan does not hold (it changes no master).
          let estimates: RevertEstimateCounts | null = null;
          if (plan.changedKeys !== null) {
            const open = await previews.countOpenEstimates(plan.changedKeys, tx);
            estimates = { draft: open.draft, prepared: open.prepared, lockedBlocked: used.locked };
          }
          return { checkpoint: identity, outcome: plan.outcome, base, configuration: plan.configuration, masters: plan.masters, estimates, refusals: null };
        },
        { isolation: 'repeatable-read' },
      );
    },
  };
}
