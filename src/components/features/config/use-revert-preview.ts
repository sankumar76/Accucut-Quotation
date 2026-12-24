'use client';

import { useEffect, useState } from 'react';

import { phaseAfterPreview, type PreviewPhase } from '@/lib/config/revert-dialog-model';
import { readRevertPreview } from '@/lib/config/revert-preview-client';

/**
 * The check that runs when the revert dialog opens (CR-03, AQP-674 C3-5; ux-spec 0.88 SCR-21 item 3): `GET .../revert-preview` for the checkpoint. It only reads: it asks no password, costs no try and writes nothing,
 * so a failed check can be repeated freely ("Try again" goes back to Checking). The dialog's state is mounted when the dialog opens and goes when it closes, so an answer that arrives after the dialog was closed is
 * dropped (the effect's cleanup), and so is the answer of an earlier try when a newer one has started.
 */
export function useRevertPreview(checkpointId: string) {
  const [phase, setPhase] = useState<PreviewPhase>({ kind: 'checking' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    void readRevertPreview(checkpointId).then((outcome) => {
      if (live) setPhase(phaseAfterPreview(outcome));
    });
    return () => {
      live = false;
    };
  }, [checkpointId, attempt]);

  /** "Try again" after a failed check: back to Checking, and a new request. */
  function retry(): void {
    setPhase({ kind: 'checking' });
    setAttempt((count) => count + 1);
  }

  return { phase, retry };
}

export type RevertPreviewState = ReturnType<typeof useRevertPreview>;
