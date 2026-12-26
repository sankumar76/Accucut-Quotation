'use client';

import { useRef, type RefObject } from 'react';

import { AlertDialog, AlertDialogContent } from '@/components/ui/alert-dialog';
import type { RevertedCheckpoint } from '@/lib/config/checkpoints-client';

import { RevertPanel } from './revert-view';
import { useRevert, type RevertTarget } from './use-revert';
import { useRevertPreview } from './use-revert-preview';

/**
 * The revert dialog of SCR-21 (STORY-08.06 AC-4, AC-7, AC-10; CR-03 AQP-674 C3-5; UX spec SCR-21 item 3): an alertdialog over the list of checkpoints. It is fetched on the first press of a Revert button, through the overlay
 * loader every dialog uses (`useFirstOpen`, architecture section 10), and is **not** in the first load of the page (NFR-009, ADR-016). It opens at once and asks the portal for a preview (it only reads); then it says what
 * a revert does, or that there is nothing to revert, or what must be fixed first, and asks for the Admin's password only when a revert is possible. The server judges everything (see `use-revert.ts`).
 *
 * It is an AlertDialog, so focus starts on the safe choice and Escape closes it with nothing sent; neither works while the revert is under way. Radix has no trigger to return focus to, so the screen places it in
 * `onCloseAutoFocus`.
 */

export interface RevertDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The checkpoint the dialog is about. It stays set after the dialog closes, so the text does not change while the panel fades out. */
  readonly target: RevertTarget;
  /** The revert worked: the revert's answer, the name of the checkpoint (as the check answered it) and the configuration version the check showed as current. */
  readonly onReverted: (result: RevertedCheckpoint, name: string, baseVersion: number) => void;
  readonly onStale: () => void;
  /** The check answered 404 for a checkpoint of the list: it was deleted elsewhere, so the screen reads the list again (and keeps the notice of an earlier revert). */
  readonly onGone: () => void;
  readonly onCloseAutoFocus: (event: Event) => void;
}

/** The state mounts when the dialog opens and goes when it closes, so every opening starts with a new check, an empty password and the confirm state, and an answer that comes late is dropped. */
function RevertHost({ target, onReverted, onStale, onGone, inFlightRef }: Pick<RevertDialogProps, 'target' | 'onReverted' | 'onStale' | 'onGone'> & { readonly inFlightRef: RefObject<boolean> }) {
  const check = useRevertPreview(target.checkpointId, target.undo, onGone);
  const answered = check.phase.kind === 'answered' ? check.phase.preview : null;
  const revert = useRevert({ target, base: answered?.base ?? null, onReverted: (result) => onReverted(result, answered?.checkpoint.name ?? target.name ?? '', answered?.base.version ?? 0), onStale, inFlightRef });
  return <RevertPanel target={target} preview={check.phase} onRetry={check.retry} revert={revert} />;
}

export function RevertDialog(props: RevertDialogProps) {
  const inFlightRef = useRef(false);
  return (
    // Escape and the way out do nothing while the revert is under way (it cannot be recalled).
    <AlertDialog open={props.open} onOpenChange={(next) => (next || !inFlightRef.current ? props.onOpenChange(next) : undefined)}>
      <AlertDialogContent className="max-w-(--dialog-wide-w)" onCloseAutoFocus={props.onCloseAutoFocus}>
        <RevertHost target={props.target} onReverted={props.onReverted} onStale={props.onStale} onGone={props.onGone} inFlightRef={inFlightRef} />
      </AlertDialogContent>
    </AlertDialog>
  );
}
