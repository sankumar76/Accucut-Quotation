/**
 * The words and shapes of a checkpoint's delete (CR-03, AQP-675; FR-141; ADR-022 Decision 4 and Addendum 2; AC-CR3-18 to AC-CR3-26). A Delete **hides** the checkpoint: it moves to Deleted checkpoints and its record
 * is kept, so the words never say "erased" or "permanently" (AC-CR3-25). Pure text and types, so the service, the audit registry and the screen state the same sentence once.
 *
 * Nothing here holds a rate, a formula, a price or a snapshot: a checkpoint is a name, a kind, a scope and a person (NFR-002, NFR-042).
 */

import type { CheckpointKind, CheckpointScope } from './checkpoint';

/** The two kinds a checkpoint can be (`ck_config_checkpoints_kind`). The seed is not a kind: it is the row with no creator. The type is `CheckpointKind` in `checkpoint.ts`. */
export const CHECKPOINT_KINDS = ['MANUAL', 'AUTO_BEFORE_REVERT'] as const satisfies readonly CheckpointKind[];

/** What a checkpoint holds, as a word and never as a value: a row with a stored master state holds both, one without holds the configuration only (every row before CR-03, and the seed). */
export const CHECKPOINT_SCOPES = ['configuration-and-masters', 'configuration-only'] as const satisfies readonly CheckpointScope[];

/** The 404 `CHECKPOINT_NOT_FOUND`: an unknown checkpoint, or one that is deleted already. No password was asked for. */
export const CHECKPOINT_NOT_FOUND_MESSAGE = 'That checkpoint is not in the list.';

/** The 409 `CHECKPOINT_PROTECTED` (OQ-PM-38 A; the ux-expert's words): "Original configuration" is never deleted. No password was asked for, nothing changed, no entry written. */
export const CHECKPOINT_PROTECTED_MESSAGE = 'The original configuration cannot be deleted.';

/** The 409 `CHECKPOINT_BUSY` (ADR-022 Decision 4 step 5.1): a revert to the checkpoint, or another delete of it, is running. The delete does not wait. Nothing changed. */
export const CHECKPOINT_BUSY_MESSAGE = 'This checkpoint is in use by another change. Try again.';

/** `Checkpoint "Before AY insert"`: the object label of every audit entry about a checkpoint, the form `config.reverted` already uses. */
export function checkpointAuditLabel(name: string): string {
  return `Checkpoint "${name}"`;
}

/** What the `config.checkpoint_hidden` entry keeps as before: what kind of checkpoint it was, what it held (a word) and that it was listed. No value. */
export interface CheckpointHideAuditBefore {
  readonly kind: CheckpointKind;
  readonly scope: CheckpointScope;
  readonly listed: true;
}

const KIND_WORDS: Readonly<Record<CheckpointKind, string>> = { MANUAL: 'A manual checkpoint', AUTO_BEFORE_REVERT: 'An automatic "Before revert" checkpoint' };

/**
 * The two columns of SCR-16 for a Delete (ux-spec section 6 of SCR-21, 0.86): `Listed` and `Deleted: moved to Deleted checkpoints, record kept. A manual checkpoint`. It says what happened and the kind, never what
 * the checkpoint held (rule xii; the scope is kept in the entry for the audit and is not worded).
 */
export function describeCheckpointHide(before: CheckpointHideAuditBefore): { readonly before: string; readonly after: string } {
  return { before: 'Listed', after: `Deleted: moved to Deleted checkpoints, record kept. ${KIND_WORDS[before.kind]}` };
}
