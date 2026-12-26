import type { Outcome } from '../api-client';
import { isRecord } from '../api-client';
import { CHECKPOINT_NAME_TAKEN_CODE, CHECKPOINT_SAME_STATE_CODE, REVERT_BASE_CHANGED_CODE, REVERT_REFUSED_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '../errors';

import { stepUpFailedLine, stepUpLockedLine } from './checkpoint';
import type { CheckpointRow, RevertedCheckpoint } from './checkpoints-client';
import { readRefusals } from './revert-preview-client';
import type { RevertRefusals } from './revert-plan-types';

/**
 * What SCR-21 shows after each answer of the server (STORY-08.06 AC-2, AC-4, AC-7), as pure rules so they can be tested without a browser. A save answers the saved checkpoint, or the sentence for the name field; a
 * revert answers the success with its undo, a wrong password under the field, a block, a refusal that a repeat cannot cure, or a lost answer. Nothing here decides anything the server has not: it only chooses what to
 * show for what the server said. `stale` is true when the lists behind the screen are out of date or the change may have gone through, so the screen reads them again.
 */

export type RevertPhase =
  /** The password is asked for. */
  | { readonly kind: 'confirm' }
  | { readonly kind: 'saving' }
  /** The step-up is blocked (429): the sentence; the Admin may try again later. */
  | { readonly kind: 'locked'; readonly message: string }
  /** The revert was refused because the configuration or the master data moved since the preview (409 `REVERT_BASE_CHANGED`): the dialog shows its own fixed words and one way out; nothing was changed (ux-spec 0.88 SCR-21 item 3). */
  | { readonly kind: 'changed' }
  /** A refusal that a repeat cannot cure: the server's sentence (nothing to revert, a target that cannot be used, a checkpoint that is gone). */
  | { readonly kind: 'stopped'; readonly message: string }
  /** The target cannot be used (422 `REVERT_REFUSED`) and the answer names why, as the check does: the groups of names, shown as the check's refusal is. The server judges this before it asks for the password (QLT-05 of issue 1213). */
  | { readonly kind: 'refused'; readonly refusals: RevertRefusals }
  | { readonly kind: 'unconfirmed' };

export type SaveChange =
  | { readonly saved: CheckpointRow }
  /** The sentence for the name field. `inDeleted` is true only when the server said (`where: 'deleted'`) that a deleted checkpoint holds the name: the screen then offers the way to Deleted checkpoints. */
  | { readonly nameError: string; readonly inDeleted?: true }
  /** A checkpoint holds this state already (409 `CHECKPOINT_SAME_STATE`): the warning names it, and the Admin saves anyway or does not. Nothing was written. */
  | { readonly sameState: { readonly name: string } }
  | { readonly unconfirmed: true };

/** The name of the checkpoint the 409 `sameAs` member names, or `null` when the answer does not name one. */
function sameAsName(body: Readonly<Record<string, unknown>>): string | null {
  const sameAs = body['sameAs'];
  return isRecord(sameAs) && typeof sameAs['name'] === 'string' && sameAs['name'] !== '' ? sameAs['name'] : null;
}

/** After `POST /config/checkpoints`. A same-state refusal is the warning; any other refusal is said under the name field, in the server's words, and a name in Deleted checkpoints also says so by its `where` member (DL-959), never by its words. */
export function phaseAfterSave(outcome: Outcome<CheckpointRow>): SaveChange {
  if (outcome.status === 'ok') return { saved: outcome.value };
  if (outcome.status === 'failed') return { unconfirmed: true };
  if (outcome.code === CHECKPOINT_SAME_STATE_CODE) {
    const name = sameAsName(outcome.body);
    if (name !== null) return { sameState: { name } };
  }
  const nameError = outcome.fields['name'] ?? outcome.title;
  if (outcome.code === CHECKPOINT_NAME_TAKEN_CODE && outcome.body['where'] === 'deleted') return { nameError, inDeleted: true };
  return { nameError };
}

export type RevertChange = { readonly reverted: RevertedCheckpoint } | { readonly phase: RevertPhase; readonly passwordError: string | null; readonly stale: boolean };

/** The refusals after which the lists behind the dialog are out of date: the screen reads them again. A base that changed is not one: the dialog does not reload the list by itself (AC-C35-3). */
const NOT_WHAT_THE_SCREEN_SHOWED = new Set<string>(['NOTHING_TO_REVERT']);

/** After `POST /config/checkpoints/{id}/revert`. */
export function phaseAfterRevert(outcome: Outcome<RevertedCheckpoint>): RevertChange {
  if (outcome.status === 'ok') return { reverted: outcome.value };
  if (outcome.status === 'failed') return { phase: { kind: 'unconfirmed' }, passwordError: null, stale: true };
  if (outcome.code === STEP_UP_FAILED_CODE) return { phase: { kind: 'confirm' }, passwordError: stepUpFailedLine(outcome.title), stale: false };
  if (outcome.code === STEP_UP_LOCKED_CODE) return { phase: { kind: 'locked', message: stepUpLockedLine(outcome.title) }, passwordError: null, stale: false };
  if (outcome.code === REVERT_BASE_CHANGED_CODE) return { phase: { kind: 'changed' }, passwordError: null, stale: false };
  // The refusal of a target that cannot be used carries the same three groups as the check (`refusals`): they are shown, not a generic sentence. Without them (or of another shape) the server's one title is shown.
  if (outcome.code === REVERT_REFUSED_CODE) {
    const refusals = readRefusals(outcome.body['refusals']);
    if (refusals !== null) return { phase: { kind: 'refused', refusals }, passwordError: null, stale: false };
  }
  // A 422 for a target that cannot be used names each field in its own sentence (`errors`); the title of that error type is a generic "Check the values", so the sentences are what is shown. Any other refusal is the server's one title.
  const sentences = Object.values(outcome.fields);
  const message = outcome.httpStatus === 422 && sentences.length > 0 ? sentences.join(' ') : outcome.title;
  return { phase: { kind: 'stopped', message }, passwordError: null, stale: NOT_WHAT_THE_SCREEN_SHOWED.has(outcome.code) || outcome.httpStatus === 404 };
}
