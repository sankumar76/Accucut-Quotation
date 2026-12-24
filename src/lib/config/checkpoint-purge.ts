import { formatIst } from '../time';

import type { CheckpointKind } from './checkpoint';
import { CHECKPOINT_KIND_WORDS } from './checkpoint-restore';

/**
 * The words and shapes of Delete permanently (CR-03, AQP-679; FR-142; ADR-022 Addendum 2 points 2, 4.3 and 5; AC-CR3-30, AC-CR3-33, AC-CR3-34). A permanent delete removes a checkpoint from the live database, and
 * the master-data copy stored for it unless another checkpoint uses it. It says **"removed from the portal"**, never "erased everywhere": a backup made before it still holds the checkpoint (the DL-528 test).
 * Pure text and types, so the service, the audit registry and the screen state the same sentence once.
 *
 * Nothing here holds a rate, a formula, a price or a snapshot: a checkpoint is a name, a kind and a person (NFR-002, NFR-042).
 */

/** The 409 `CHECKPOINT_BUSY` of a permanent delete: another restore or permanent delete of it holds the row, or the table lock of the function was not granted in time. Nothing was written; the call did not wait. */
export const PURGE_BUSY_MESSAGE = 'This checkpoint is in use by another change. Try again.';

/** `Checkpoint "Before AY insert"`: the object label of the entry, the same form as a hide and a restore. */
export function purgedAuditLabel(name: string): string {
  return `Checkpoint "${name}"`;
}

/** What the `config.checkpoint_deleted` entry keeps as before: the kind, when it was saved and when it was deleted (ISO 8601 instants in UTC). No value, and the entry stays readable after the checkpoint is gone. */
export interface CheckpointPurgeAuditBefore {
  readonly kind: CheckpointKind;
  readonly savedAt: string;
  readonly deletedAt: string;
}

/**
 * The two columns of SCR-16 for a permanent delete (ux-spec SCR-21 part 6): `Deleted` and `Removed from the portal. A manual checkpoint, saved 30/10/2026, 11:15 IST, deleted 02/11/2026, 10:10 IST. This entry stays
 * when the checkpoint is gone`. It says what happened, the kind and the two dates, and never what the checkpoint held (rule xii).
 */
export function describeCheckpointPurge(before: CheckpointPurgeAuditBefore): { readonly before: string; readonly after: string } {
  return {
    before: 'Deleted',
    after: `Removed from the portal. ${CHECKPOINT_KIND_WORDS[before.kind]}, saved ${formatIst(new Date(before.savedAt))}, deleted ${formatIst(new Date(before.deletedAt))}. This entry stays when the checkpoint is gone`,
  };
}
