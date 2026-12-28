'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

import { restoreDeletedCheckpoint, type RestoredCheckpoint } from '@/lib/config/deleted-checkpoints-client';
import { phaseAfterRestore, type RestorePhase } from '@/lib/config/deleted-checkpoints-phase';

/**
 * What the Restore dialog of Deleted checkpoints holds and does (CR-03, AQP-678), apart from how it looks. It asks for the password and sends the restore; the server judges everything (the role, whether the
 * checkpoint is still deleted, the password, whether another change holds it). What to show for each answer is `lib/config/deleted-checkpoints-phase.ts`, so it is tested without a browser.
 *
 * **The password** is an argument of `submit` and is never kept here: it is sent in the one request and the form clears it as soon as it is sent. A wrong password stays in the confirm state with the screen's words under
 * the field. A busy checkpoint keeps the dialog open to try again. A checkpoint that is gone closes the dialog and the screen says so. An answer that was lost asks the screen to read the list again, because the restore
 * may have gone through.
 */

export interface RestoreTarget {
  readonly id: string;
  readonly name: string;
}

export interface RestoreInputs {
  readonly target: RestoreTarget;
  /** The restore worked: the screen closes the dialog and says so. */
  readonly onRestored: (result: RestoredCheckpoint) => void;
  /** The checkpoint is not in Deleted checkpoints any more (404): the screen closes the dialog and says so. */
  readonly onGone: () => void;
  /** The list is out of date, or no usable answer came: read it again so the page tells the truth. The dialog stays open with its sentence. */
  readonly onStale: () => void;
  /** True while the restore is under way. A ref, not state: a second press must not send a second request, and the dialog's shell reads it so the dialog cannot be dismissed meanwhile. */
  readonly inFlightRef: RefObject<boolean>;
}

export function useRestore({ target, onRestored, onGone, onStale, inFlightRef }: RestoreInputs) {
  const [phase, setPhase] = useState<RestorePhase>({ kind: 'confirm' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // The screen's callbacks are read when an answer comes, not when the dialog was opened.
  const callbacks = useRef({ onRestored, onGone, onStale });
  useEffect(() => {
    callbacks.current = { onRestored, onGone, onStale };
  });

  async function submit(password: string): Promise<void> {
    if (inFlightRef.current || password === '') return;
    inFlightRef.current = true;
    setPasswordError(null);
    setPhase({ kind: 'saving' });
    const change = phaseAfterRestore(await restoreDeletedCheckpoint(target.id, password));
    inFlightRef.current = false;
    if ('restored' in change) return callbacks.current.onRestored(change.restored);
    if ('gone' in change) return callbacks.current.onGone();
    setPasswordError(change.passwordError);
    setPhase(change.phase);
    if (change.stale) callbacks.current.onStale();
  }

  return { phase, passwordError, submit };
}

export type RestoreState = ReturnType<typeof useRestore>;
