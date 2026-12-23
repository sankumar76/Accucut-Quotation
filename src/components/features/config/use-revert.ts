'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

import { revertToCheckpoint, type RevertedCheckpoint } from '@/lib/config/checkpoints-client';
import { phaseAfterRevert, type RevertPhase } from '@/lib/config/checkpoints-phase';
import type { RevertBase } from '@/lib/config/revert-preview-client';

/**
 * What the revert dialog of SCR-21 holds and does once the check has answered "ready" (STORY-08.06 AC-4, AC-7, AC-10; CR-03 AQP-674), apart from how it looks. It asks for the password and sends the revert **on the base
 * the check showed** (the configuration number and the opaque identity of the master data); the server judges everything (the role, the target, the base, whether the target can be used, the password). What to show for each
 * answer is `lib/config/checkpoints-phase.ts`, so it is tested without a browser.
 *
 * **The password** is an argument of `submit` and is never kept here: it is sent in the one request and the form clears it as soon as the answer is in. A wrong password stays in the confirm state with the screen's
 * words under the field. A refusal that says the lists are out of date, and an answer that was lost, ask the screen to read the lists again. **A base that changed does not**: the dialog says so in its own words and
 * the Admin opens Revert again (AC-C35-3); nothing is written.
 */

export interface RevertTarget {
  /** The checkpoint to revert to. The revert is by this ID; the undo of a revert is the automatic checkpoint that revert made. */
  readonly checkpointId: string;
  /** The checkpoint's name as the list shows it, or `null` when the screen does not have it (the check answers with it). */
  readonly name: string | null;
  /** True for the "Undo this revert" link: the check of an undo point can answer 404 when that checkpoint was deleted. */
  readonly undo: boolean;
}

export interface RevertInputs {
  readonly target: RevertTarget;
  /** The base the check showed, or `null` until it has answered: nothing is sent without it. */
  readonly base: RevertBase | null;
  /** The revert worked: the screen closes the dialog and says so. */
  readonly onReverted: (result: RevertedCheckpoint) => void;
  /** The lists are out of date, or no usable answer came: read them again so the page tells the truth. The dialog stays open with its sentence. */
  readonly onStale: () => void;
  /** True while the revert is under way. A ref, not state: a second press must not send a second request, and the dialog's shell reads it so the dialog cannot be dismissed meanwhile. */
  readonly inFlightRef: RefObject<boolean>;
}

export function useRevert({ target, base, onReverted, onStale, inFlightRef }: RevertInputs) {
  const [phase, setPhase] = useState<RevertPhase>({ kind: 'confirm' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // The screen's callbacks are read when an answer comes, not when the dialog was opened.
  const callbacks = useRef({ onReverted, onStale });
  useEffect(() => {
    callbacks.current = { onReverted, onStale };
  });

  async function submit(password: string): Promise<void> {
    if (inFlightRef.current || password === '' || base === null) return;
    inFlightRef.current = true;
    setPasswordError(null);
    setPhase({ kind: 'saving' });
    const change = phaseAfterRevert(await revertToCheckpoint(target.checkpointId, password, base.version, base.masterState));
    inFlightRef.current = false;
    if ('reverted' in change) return callbacks.current.onReverted(change.reverted);
    setPasswordError(change.passwordError);
    setPhase(change.phase);
    if (change.stale) callbacks.current.onStale();
  }

  return { phase, passwordError, submit };
}

export type RevertState = ReturnType<typeof useRevert>;
