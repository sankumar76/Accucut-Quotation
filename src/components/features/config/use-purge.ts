'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

import { purgeDeletedCheckpoint } from '@/lib/config/deleted-checkpoints-client';
import { phaseAfterPurge, type RestorePhase } from '@/lib/config/deleted-checkpoints-phase';

/**
 * What the Delete permanently dialog of Deleted checkpoints holds and does (CR-03, AQP-679), apart from how it looks. It is the Restore dialog's state (`use-restore.ts`) for the other verb: it asks for the password and
 * sends the delete; the server judges everything (the role, whether the checkpoint is still deleted, the password, whether another change holds it). The phases and the words of each refusal are the restore's, because
 * the refusals are the same codes (`lib/config/deleted-checkpoints-phase.ts`).
 *
 * **The password** is an argument of `submit` and is never kept here: it is sent in the one request and the form clears it as soon as it is sent. A wrong password stays in the confirm state with the screen's words
 * under the field. A busy checkpoint keeps the dialog open to try again. A checkpoint that is gone closes the dialog and the screen says so; an answer that was lost asks the screen to read the list again.
 */

/** The checkpoint the dialog is about, with what the two warnings of ux-spec 11.3 need: the server's flag and the kind and saved time of the row. Nothing here is a value of the configuration. */
export interface PurgeTarget {
  readonly id: string;
  readonly name: string;
  readonly matchesCurrent: boolean;
  readonly automatic: boolean;
  /** An ISO 8601 instant in UTC; the warning for an automatic checkpoint writes it in IST. */
  readonly savedAt: string;
}

export interface PurgeInputs {
  readonly target: PurgeTarget;
  /** The delete worked: the screen closes the dialog and says so. */
  readonly onPurged: () => void;
  /** The checkpoint is not in Deleted checkpoints any more (404): the screen closes the dialog and says so. */
  readonly onGone: () => void;
  /** The list is out of date, or no usable answer came: read it again so the page tells the truth. The dialog stays open with its sentence. */
  readonly onStale: () => void;
  /** True while the delete is under way. A ref, not state: a second press must not send a second request, and the dialog's shell reads it so the dialog cannot be dismissed meanwhile. */
  readonly inFlightRef: RefObject<boolean>;
}

export function usePurge({ target, onPurged, onGone, onStale, inFlightRef }: PurgeInputs) {
  const [phase, setPhase] = useState<RestorePhase>({ kind: 'confirm' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // The screen's callbacks are read when an answer comes, not when the dialog was opened.
  const callbacks = useRef({ onPurged, onGone, onStale });
  useEffect(() => {
    callbacks.current = { onPurged, onGone, onStale };
  });

  async function submit(password: string): Promise<void> {
    if (inFlightRef.current || password === '') return;
    inFlightRef.current = true;
    setPasswordError(null);
    setPhase({ kind: 'saving' });
    const change = phaseAfterPurge(await purgeDeletedCheckpoint(target.id, password));
    inFlightRef.current = false;
    if ('purged' in change) return callbacks.current.onPurged();
    if ('gone' in change) return callbacks.current.onGone();
    setPasswordError(change.passwordError);
    setPhase(change.phase);
    if (change.stale) callbacks.current.onStale();
  }

  return { phase, passwordError, submit };
}

export type PurgeState = ReturnType<typeof usePurge>;
