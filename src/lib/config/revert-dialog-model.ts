import type { Outcome } from '../api-client';

import type { RevertPhase } from './checkpoints-phase';
import type { RevertPreview } from './revert-preview-client';

/**
 * What the revert dialog of SCR-21 is showing, as pure rules so every state can be tested without a browser (CR-03, AQP-674 C3-5; ux-spec 0.88 SCR-21 item 3). The dialog is one dialog whose body changes with the
 * answer of the preview and then of the revert; this file chooses which state that is, and what each state offers (a password or not, which buttons). It decides nothing the server has not: the outcome of the preview
 * (`ready`, `nothing-to-revert`, `refused`), the scope of the checkpoint and every count are the server's. The screen compares nothing.
 *
 * `preview` is the check that runs when the dialog opens (it only reads: no password, no try, no write). `revert` is the state after a press of Revert.
 */

export type PreviewPhase =
  | { readonly kind: 'checking' }
  /** 503, or no answer: only a check, so "nothing was changed" is certain and the password was never asked for. */
  | { readonly kind: 'check-failed' }
  /** A refusal of the check (404 `CHECKPOINT_NOT_FOUND`, or any other): the server's own sentence. */
  | { readonly kind: 'gone'; readonly httpStatus: number; readonly message: string }
  | { readonly kind: 'answered'; readonly preview: RevertPreview };

/** After `GET .../revert-preview`. */
export function phaseAfterPreview(outcome: Outcome<RevertPreview>): PreviewPhase {
  if (outcome.status === 'ok') return { kind: 'answered', preview: outcome.value };
  if (outcome.status === 'failed') return { kind: 'check-failed' };
  return { kind: 'gone', httpStatus: outcome.httpStatus, message: outcome.title };
}

/**
 * The check answered 404 for a checkpoint that the list still shows (it was deleted in another window): the list is out of date, so the screen reads it again (QLT-06 of issue 1213). An undo point is not it: it has its own
 * words ("This undo point was deleted"), and the notice that offers the undo stays as it is.
 */
export function listIsStaleAfterPreview(phase: PreviewPhase, undo: boolean): boolean {
  return phase.kind === 'gone' && phase.httpStatus === 404 && !undo;
}

export type DialogState =
  | 'checking'
  | 'check-failed'
  | 'ready'
  | 'nothing-to-revert'
  | 'refused'
  | 'changed'
  /** The revert was stopped after the password (a target that cannot be used, nothing to revert, no answer): the server's or the screen's sentence. */
  | 'stopped'
  /** The check was refused and the checkpoint is not an undo point: the server's sentence. */
  | 'gone'
  /** The check of an undo point answered 404: deleted, or deleted permanently (ux-spec 0.88 item 11.4). */
  | 'undo-deleted';

const NOT_FOUND = 404;

export function dialogState(preview: PreviewPhase, revert: RevertPhase, undo: boolean): DialogState {
  if (revert.kind === 'changed') return 'changed';
  if (revert.kind === 'refused') return 'refused';
  if (revert.kind === 'stopped' || revert.kind === 'unconfirmed') return 'stopped';
  if (preview.kind === 'checking') return 'checking';
  if (preview.kind === 'check-failed') return 'check-failed';
  if (preview.kind === 'gone') return undo && preview.httpStatus === NOT_FOUND ? 'undo-deleted' : 'gone';
  return preview.preview.outcome === 'ready' ? 'ready' : preview.preview.outcome;
}

/** The three bodies of a ready revert: the master data and a new version; the master data only (the fields and formulas are the same); the configuration only. */
export type ReadyShape = 'full' | 'masters-only' | 'configuration-only';

export function readyShape(preview: RevertPreview): ReadyShape {
  if (preview.checkpoint.scope === 'configuration-only') return 'configuration-only';
  return preview.configuration === null ? 'masters-only' : 'full';
}

/** The title is `Revert to "<name>"?` in every state except these. */
export type TitleKind = 'revert' | 'refused' | 'nothing' | 'undo-deleted';

export function titleKind(state: DialogState): TitleKind {
  if (state === 'refused') return 'refused';
  if (state === 'nothing-to-revert') return 'nothing';
  if (state === 'undo-deleted') return 'undo-deleted';
  return 'revert';
}

/** A state that takes away the password field and Revert, so the button that had focus is gone: focus moves to the one button the dialog still offers (Back to the list, or Close). */
export function movesFocusToSafeButton(state: DialogState): boolean {
  return state === 'changed' || state === 'stopped';
}

/** Where focus goes when an answer arrives: back to the password field after a refused password, or to the safe button when the field and Revert are gone or disabled (a pause, something changed, a stop). */
export type FocusTarget = 'password' | 'safe-button' | null;

export function focusTargetAfterAnswer(state: DialogState, revert: RevertPhase, passwordError: string | null): FocusTarget {
  // A refusal after the password takes the field and Revert away, as a stop does: the one button left takes the focus.
  if (revert.kind === 'locked' || revert.kind === 'refused') return 'safe-button';
  if (passwordError !== null) return 'password';
  return movesFocusToSafeButton(state) ? 'safe-button' : null;
}

/** Try again unmounts as soon as the check starts again, so focus is placed on the safe button first (ux-spec 0.88 items 3 and 8: focus stays on Keep the current state). */
export function retryKeepingFocus(safeButton: { focus: () => void } | null, retry: () => void): void {
  safeButton?.focus();
  retry();
}

/** The safe button: "Keep the current state" while a password may still be asked for, "Back to the list" when the dialog only informs (a refusal that names its points is one, whether the check or the revert answered it), "Close" after a revert that was stopped. */
export type CancelKind = 'keep' | 'back' | 'close';

/** The other button: Revert (disabled while the check runs, or while the password is blocked), Try again after a failed check, a link to Deleted checkpoints for a deleted undo point, or none. */
export type PrimaryKind = 'revert' | 'revert-disabled' | 'try-again' | 'open-deleted' | null;

export interface DialogShape {
  readonly cancel: CancelKind;
  readonly primary: PrimaryKind;
  /** The password field is drawn only when the answer is ready, and stays while the password is asked for or the pause is shown (disabled then). */
  readonly password: boolean;
}

export function dialogShape(state: DialogState, revert: RevertPhase): DialogShape {
  switch (state) {
    case 'checking':
      return { cancel: 'keep', primary: 'revert-disabled', password: false };
    case 'check-failed':
      return { cancel: 'keep', primary: 'try-again', password: false };
    case 'ready':
      return { cancel: 'keep', primary: revert.kind === 'locked' ? 'revert-disabled' : 'revert', password: true };
    case 'undo-deleted':
      return { cancel: 'back', primary: 'open-deleted', password: false };
    case 'stopped':
      return { cancel: 'close', primary: null, password: false };
    case 'nothing-to-revert':
    case 'refused':
    case 'changed':
    case 'gone':
      return { cancel: 'back', primary: null, password: false };
  }
}
