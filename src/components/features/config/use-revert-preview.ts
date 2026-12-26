'use client';

import { useEffect, useRef, useState } from 'react';

import { listIsStaleAfterPreview, phaseAfterPreview, type PreviewPhase } from '@/lib/config/revert-dialog-model';
import { readRevertPreview } from '@/lib/config/revert-preview-client';

/**
 * The check that runs when the revert dialog opens (CR-03, AQP-674 C3-5; ux-spec 0.88 SCR-21 item 3): `GET .../revert-preview` for the checkpoint. It only reads: it asks no password, costs no try and writes nothing,
 * so a failed check can be repeated freely ("Try again" goes back to Checking). The dialog's state is mounted when the dialog opens and goes when it closes, so an answer that arrives after the dialog was closed is
 * dropped (the effect's cleanup), and so is the answer of an earlier try when a newer one has started. A 404 for a checkpoint of the list (deleted in another window) asks the screen to read the list again (`onGone`,
 * QLT-06 of issue 1213); the dialog stays open with the server's sentence.
 */
export function useRevertPreview(checkpointId: string, undo: boolean, onGone: () => void) {
  const [phase, setPhase] = useState<PreviewPhase>({ kind: 'checking' });
  const [attempt, setAttempt] = useState(0);
  // The screen's callback is read when the answer comes, not when the dialog was opened.
  const callbacks = useRef({ onGone });
  useEffect(() => {
    callbacks.current = { onGone };
  });

  useEffect(() => {
    let live = true;
    void readRevertPreview(checkpointId).then((outcome) => {
      if (!live) return;
      const next = phaseAfterPreview(outcome);
      setPhase(next);
      if (listIsStaleAfterPreview(next, undo)) callbacks.current.onGone();
    });
    return () => {
      live = false;
    };
  }, [checkpointId, undo, attempt]);

  /** "Try again" after a failed check: back to Checking, and a new request. */
  function retry(): void {
    setPhase({ kind: 'checking' });
    setAttempt((count) => count + 1);
  }

  return { phase, retry };
}

export type RevertPreviewState = ReturnType<typeof useRevertPreview>;
