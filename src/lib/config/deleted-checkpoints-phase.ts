import type { Outcome } from '../api-client';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '../errors';

import { stepUpFailedLine } from './checkpoint';
import type { Purged, RestoredCheckpoint } from './deleted-checkpoints-client';
import { restoreLockedLine } from './checkpoint-restore';

/**
 * What the Restore dialog of Deleted checkpoints shows after each answer of the server (CR-03, AQP-678; mock-up SCR-21 states `restorepwerr`, `restorelocked`, `restorebusy`), as pure rules so they can be tested
 * without a browser. Nothing here decides anything the server has not: it only chooses what to show for what the server said. `stale` is true when the restore may have gone through, so the list behind the dialog
 * may be out of date and the screen reads it again. A checkpoint that is gone (404) is not a state of the dialog: the dialog closes and the page says it (AQP-690, as Delete on the checkpoints page does).
 */

export type RestorePhase =
  /** The password is asked for. */
  | { readonly kind: 'confirm' }
  | { readonly kind: 'saving' }
  /** The step-up is blocked (429): the sentence; the Admin may try again later. The field and the button are off. */
  | { readonly kind: 'locked'; readonly message: string }
  /** Another change holds the checkpoint (409): the dialog stays open and the Admin tries again in a moment. */
  | { readonly kind: 'busy' }
  /** A refusal that a repeat cannot cure, other than a checkpoint that is gone: the server's sentence. */
  | { readonly kind: 'stopped'; readonly message: string }
  | { readonly kind: 'unconfirmed' };

/** What the dialog shows when the call did not work: the same for a Restore and for a permanent delete, whose refusals are the same codes (CR-03, AQP-679: "exactly as Restore"). */
export interface Unchanged {
  readonly phase: RestorePhase;
  readonly passwordError: string | null;
  readonly stale: boolean;
}

export type RestoreChange = { readonly restored: RestoredCheckpoint } | { readonly gone: true } | Unchanged;
export type PurgeChange = { readonly purged: Purged } | { readonly gone: true } | Unchanged;

/** After `POST /config/checkpoints/deleted/{id}/restore`. */
export function phaseAfterRestore(outcome: Outcome<RestoredCheckpoint>): RestoreChange {
  if (outcome.status === 'ok') return { restored: outcome.value };
  return unchangedAfter(outcome);
}

/** After `DELETE /config/checkpoints/deleted/{id}`. */
export function phaseAfterPurge(outcome: Outcome<Purged>): PurgeChange {
  if (outcome.status === 'ok') return { purged: outcome.value };
  return unchangedAfter(outcome);
}

const NOT_FOUND = 404;

function unchangedAfter(outcome: Exclude<Outcome<unknown>, { readonly status: 'ok' }>): { readonly gone: true } | Unchanged {
  if (outcome.status === 'failed') return { phase: { kind: 'unconfirmed' }, passwordError: null, stale: true };
  if (outcome.code === STEP_UP_FAILED_CODE) return { phase: { kind: 'confirm' }, passwordError: stepUpFailedLine(outcome.title), stale: false };
  if (outcome.code === STEP_UP_LOCKED_CODE) return { phase: { kind: 'locked', message: restoreLockedLine(outcome.title) }, passwordError: null, stale: false };
  if (outcome.code === CHECKPOINT_BUSY_CODE) return { phase: { kind: 'busy' }, passwordError: null, stale: false };
  // A checkpoint that is gone from Deleted checkpoints (restored or removed in another window).
  if (outcome.code === CHECKPOINT_NOT_FOUND_CODE || outcome.httpStatus === NOT_FOUND) return { gone: true };
  return { phase: { kind: 'stopped', message: outcome.title }, passwordError: null, stale: false };
}
