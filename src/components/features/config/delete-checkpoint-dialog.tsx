'use client';

import { useRef, type RefObject } from 'react';

import { AlertDialog, AlertDialogContent } from '@/components/ui/alert-dialog';

import { DeleteCheckpointPanel } from './delete-checkpoint-view';
import { useDeleteCheckpoint, type DeleteCheckpointTarget } from './use-delete-checkpoint';

/**
 * The delete dialog of SCR-21 (CR-03 C3-7, AQP-675; AC-C37-5, AC-C37-6; ux-spec 0.87 item 5): an alertdialog over the list of checkpoints. It is fetched on the first press of a Delete button, through the overlay loader every
 * dialog uses (`useDialogOpener`, architecture section 10), and is **not** in the first load of the page (NFR-009, ADR-016). It says where the checkpoint goes and asks for the Admin's password; the server judges everything
 * (see `use-delete-checkpoint.ts`).
 *
 * It is an AlertDialog, so focus starts on the safe choice, "Keep checkpoint", and Escape closes it with nothing sent; neither works while the delete is under way. Radix has no trigger to return focus to, so the screen
 * places it in `onCloseAutoFocus`.
 */

export interface DeleteCheckpointDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The checkpoint the dialog is about. It stays set after the dialog closes, so the text does not change while the panel fades out. */
  readonly target: DeleteCheckpointTarget;
  /** The delete worked. */
  readonly onDeleted: () => void;
  /** The checkpoint is not in the list any more (404). */
  readonly onGone: () => void;
  /** The list is out of date, or no usable answer came: read it again. */
  readonly onStale: () => void;
  readonly onCloseAutoFocus: (event: Event) => void;
}

/** The state mounts when the dialog opens and goes when it closes, so every opening starts with an empty password and the confirm state. */
function DeleteCheckpointHost({ target, onDeleted, onGone, onStale, inFlightRef }: Pick<DeleteCheckpointDialogProps, 'target' | 'onDeleted' | 'onGone' | 'onStale'> & { readonly inFlightRef: RefObject<boolean> }) {
  const state = useDeleteCheckpoint({ target, onDeleted, onGone, onStale, inFlightRef });
  return <DeleteCheckpointPanel target={target} state={state} />;
}

export function DeleteCheckpointDialog(props: DeleteCheckpointDialogProps) {
  const inFlightRef = useRef(false);
  return (
    // Escape and the way out do nothing while the delete is under way (it cannot be recalled).
    <AlertDialog open={props.open} onOpenChange={(next) => (next || !inFlightRef.current ? props.onOpenChange(next) : undefined)}>
      <AlertDialogContent onCloseAutoFocus={props.onCloseAutoFocus}>
        <DeleteCheckpointHost target={props.target} onDeleted={props.onDeleted} onGone={props.onGone} onStale={props.onStale} inFlightRef={inFlightRef} />
      </AlertDialogContent>
    </AlertDialog>
  );
}
