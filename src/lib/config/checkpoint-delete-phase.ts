import type { Outcome } from '../api-client';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '../errors';
import { withSharedLockSentence } from '../auth/step-up';

import { stepUpFailedLine } from './checkpoint';

/**
 * What the delete dialog of SCR-21 shows after each answer of the server (CR-03 C3-7, AQP-675; AC-C37-3, AC-C37-6; ux-spec 0.87 item 5), as pure rules so they can be tested without a browser. A delete answers 204, a wrong
 * password under the field, a block (with what was not done and the shared sentence, AC-C37-9), a checkpoint that another change holds, a checkpoint that is no longer in the list, any other refusal in the server's words,
 * or a lost answer. Nothing here decides anything the server has not. `stale` is true when the list behind the dialog is out of date or the delete may have gone through, so the screen reads it again.
 */

export type DeletePhase =
  /** The password is asked for. */
  | { readonly kind: 'confirm' }
  | { readonly kind: 'saving' }
  /** The step-up is blocked (429): the server's sentence, what was not done, and the shared sentence. The password field and Delete are off. */
  | { readonly kind: 'locked'; readonly message: string }
  /** A revert to the checkpoint, or another delete of it, is running (409 `CHECKPOINT_BUSY`): the dialog stays open and the Admin may try again. */
  | { readonly kind: 'busy' }
  /** A refusal that a repeat cannot cure, in the server's words (the original configuration, a role that is gone, a body the server did not accept). */
  | { readonly kind: 'stopped'; readonly message: string }
  /** No usable answer came: it is not known whether the checkpoint was deleted. */
  | { readonly kind: 'unconfirmed' };

export type DeleteChange = { readonly deleted: true } | { readonly gone: true } | { readonly phase: DeletePhase; readonly passwordError: string | null; readonly stale: boolean };

/** What the dialog adds to the server's sentence for a lock: the lock is checked before the delete starts, so the checkpoint is where it was (ux-spec 0.87 item 5), and then the shared sentence. */
export const deleteLockedMessage = (serverSentence: string): string => withSharedLockSentence(`${serverSentence} The checkpoint is still in the list.`);

const NOT_FOUND = 404;

/** After `DELETE /api/v1/config/checkpoints/{id}`. */
export function phaseAfterDeleteCheckpoint(outcome: Outcome<true>): DeleteChange {
  if (outcome.status === 'ok') return { deleted: true };
  if (outcome.status === 'failed') return { phase: { kind: 'unconfirmed' }, passwordError: null, stale: true };
  if (outcome.code === STEP_UP_FAILED_CODE) return { phase: { kind: 'confirm' }, passwordError: stepUpFailedLine(outcome.title), stale: false };
  if (outcome.code === STEP_UP_LOCKED_CODE) return { phase: { kind: 'locked', message: deleteLockedMessage(outcome.title) }, passwordError: null, stale: false };
  if (outcome.code === CHECKPOINT_BUSY_CODE) return { phase: { kind: 'busy' }, passwordError: null, stale: false };
  if (outcome.code === CHECKPOINT_NOT_FOUND_CODE || outcome.httpStatus === NOT_FOUND) return { gone: true };
  return { phase: { kind: 'stopped', message: outcome.title }, passwordError: null, stale: true };
}
