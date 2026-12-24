'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

import { deleteCheckpoint } from '@/lib/config/checkpoint-delete-client';
import { phaseAfterDeleteCheckpoint, type DeletePhase } from '@/lib/config/checkpoint-delete-phase';

/**
 * What the delete dialog of SCR-21 holds and does (CR-03 C3-7, AQP-675; AC-C37-3, AC-C37-5, AC-C37-6), apart from how it looks. It asks for the password and sends the delete; the server judges everything (the role,
 * whether the checkpoint is there or is the original configuration, whether another change holds it, the password). What to show for each answer is `lib/config/checkpoint-delete-phase.ts`, so it is tested without a browser.
 *
 * **The password** is an argument of `submit` and is never kept here: it is sent in the one request and the form clears it as soon as the answer is in. A wrong password stays in the confirm state with the screen's words
 * under the field; a checkpoint that is busy leaves the dialog open to try again; a checkpoint that is no longer in the list, and an answer that was lost, ask the screen to read the list again.
 */

export interface DeleteCheckpointTarget {
  readonly id: string;
  readonly name: string;
  /** The server's `current` flag: the checkpoint matches the current state, which the dialog warns about. */
  readonly current: boolean;
  /** The server's `kind`: an automatic "Before revert" checkpoint is the undo of one revert, which the dialog warns about. */
  readonly automatic: boolean;
  /** An ISO 8601 instant in UTC: for an automatic checkpoint, the time of the revert it undoes. */
  readonly savedAt: string;
}

export interface DeleteCheckpointInputs {
  readonly target: DeleteCheckpointTarget;
  /** The delete worked: the screen closes the dialog and says so. */
  readonly onDeleted: () => void;
  /** The checkpoint is not in the list any more (404): the screen closes the dialog and says so. */
  readonly onGone: () => void;
  /** The list is out of date, or no usable answer came: read it again so the page tells the truth. The dialog stays open with its sentence. */
  readonly onStale: () => void;
  /** True while the delete is under way. A ref, not state: a second press must not send a second request, and the dialog's shell reads it so the dialog cannot be dismissed meanwhile (the delete cannot be recalled). */
  readonly inFlightRef: RefObject<boolean>;
}

export function useDeleteCheckpoint({ target, onDeleted, onGone, onStale, inFlightRef }: DeleteCheckpointInputs) {
  const [phase, setPhase] = useState<DeletePhase>({ kind: 'confirm' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // The screen's callbacks are read when an answer comes, not when the dialog was opened.
  const callbacks = useRef({ onDeleted, onGone, onStale });
  useEffect(() => {
    callbacks.current = { onDeleted, onGone, onStale };
  });

  async function submit(password: string): Promise<void> {
    if (inFlightRef.current || password === '') return;
    inFlightRef.current = true;
    setPasswordError(null);
    setPhase({ kind: 'saving' });
    const change = phaseAfterDeleteCheckpoint(await deleteCheckpoint(target.id, password));
    inFlightRef.current = false;
    if ('deleted' in change) return callbacks.current.onDeleted();
    if ('gone' in change) return callbacks.current.onGone();
    setPasswordError(change.passwordError);
    setPhase(change.phase);
    if (change.stale) callbacks.current.onStale();
  }

  return { phase, passwordError, submit };
}

export type DeleteCheckpointState = ReturnType<typeof useDeleteCheckpoint>;
