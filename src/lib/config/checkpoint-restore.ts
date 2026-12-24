import { withSharedLockSentence } from '../auth/step-up';
import { formatIst } from '../time';

import type { CheckpointKind } from './checkpoint';

/**
 * The words and shapes of Deleted checkpoints and Restore (CR-03, AQP-678; FR-142; ADR-022 Addendum 2 points 3 to 5 and Addendum 3 point 3; AC-CR3-27 to AC-CR3-29, AC-CR3-33). A Restore puts a deleted checkpoint back
 * in the list as it was saved: the same name, date, time and contents. It is **never refused for its name**, because a name is unique across the list and Deleted checkpoints together (DL-959), so there is no name
 * sentence here. Pure text and types, so the service, the audit registry and the screen state the same sentence once.
 *
 * Nothing here holds a rate, a formula, a price or a snapshot: a checkpoint is a name, a kind and a person (NFR-002, NFR-042).
 */

/** The 404 `CHECKPOINT_NOT_FOUND` of a Restore: an ID that is none, one that is listed, or one that is gone (restored or deleted permanently meanwhile). No password was asked for. */
export const DELETED_CHECKPOINT_NOT_FOUND_MESSAGE = 'That checkpoint is not in Deleted checkpoints.';

/** The 409 `CHECKPOINT_BUSY` of a Restore (ADR-022 Addendum 2 point 4.2 step 5.1): another restore, or a permanent delete, of the same checkpoint is running. The call did not wait; nothing changed. */
export const RESTORE_BUSY_MESSAGE = 'This checkpoint is in use by another change. Try again.';

/** `Checkpoint "Before AY insert"`: the object label of an audit entry about a checkpoint, the form `config.reverted` already uses. */
export function restoredAuditLabel(name: string): string {
  return `Checkpoint "${name}"`;
}

/** What the `config.checkpoint_restored` entry keeps as before: what kind of checkpoint it was and when it was deleted (an ISO 8601 instant in UTC). No value. */
export interface CheckpointRestoreAuditBefore {
  readonly kind: CheckpointKind;
  readonly deletedAt: string;
}

/** The kind of a checkpoint in the words of SCR-16: the restore's entry and the permanent delete's entry say it the same way. */
export const CHECKPOINT_KIND_WORDS: Readonly<Record<CheckpointKind, string>> = { MANUAL: 'A manual checkpoint', AUTO_BEFORE_REVERT: 'An automatic "Before revert" checkpoint' };

/**
 * The two columns of SCR-16 for a Restore (ux-spec SCR-21 part 6, 0.86): `Deleted` and `Listed: put back in the list as it was saved. A manual checkpoint, deleted 02/11/2026, 15:55 IST`. It says what happened, the kind
 * and when it was deleted, and never what the checkpoint held (rule xii).
 */
export function describeCheckpointRestore(before: CheckpointRestoreAuditBefore): { readonly before: string; readonly after: string } {
  return { before: 'Deleted', after: `Listed: put back in the list as it was saved. ${CHECKPOINT_KIND_WORDS[before.kind]}, deleted ${formatIst(new Date(before.deletedAt))}` };
}

/** The sentence of a block under the password field: the server's own, then that the checkpoint is still deleted, then the shared sentence (DL-955 (3)). */
export function restoreLockedLine(serverSentence: string): string {
  return withSharedLockSentence(`${serverSentence} The checkpoint is still in Deleted checkpoints.`);
}
