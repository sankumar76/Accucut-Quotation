'use client';

import { useRef, useState } from 'react';

import type { CheckpointRow } from '@/lib/config/checkpoints-client';

import { focusHeading, focusOpener, type Opener } from '../masters/master-opener';
import { useDialogOpener } from '../masters/use-dialog-opener';

import type { DeleteCheckpointDialogProps } from './delete-checkpoint-dialog';
import type { DeleteCheckpointTarget } from './use-delete-checkpoint';

/**
 * What SCR-21 holds around the delete dialog (CR-03 C3-7, AQP-675; AC-C37-6), apart from how it looks: which checkpoint's dialog is open, the notice after a delete or after a checkpoint that was already gone, and where
 * focus goes when the dialog closes. The dialog's own code is **not** in the first load of the page (NFR-009, ADR-016): a bare `import()` on the first press of a Delete button, through the shared first-open loader
 * (`useDialogOpener`, architecture section 10); the type of its props is imported as a type only.
 *
 * **Focus.** The button that was pressed gets focus back when the dialog closes without a delete. After a delete the row is gone, so focus goes to the notice (`tabindex="-1"`, ux-spec 0.87 item 8); the heading is the
 * fallback.
 */

const loadDialog = () => import('./delete-checkpoint-dialog').then((module) => module.DeleteCheckpointDialog);

/** Remembers which button opened a dialog (a plain function, so the ref it is given is not mistaken for a hook value being modified). */
function remember(ref: { current: Opener | null }, value: Opener | null): void {
  ref.current = value;
}

const LOADER_ID = 'checkpoints-delete-dialog';
const DELETE_ACTION = 'delete';
/** The id of the notice after a delete: the place focus goes to when the row is gone. */
export const DELETE_NOTICE_ID = 'checkpoint-delete-notice';

/** The notice after a delete: it worked, or the checkpoint was not in the list any more. Its name is the dialog's, kept after the dialog closes. */
export interface DeleteNotice {
  readonly kind: 'deleted' | 'gone';
  readonly name: string;
}

export interface CheckpointsDeleteInputs {
  /** Reads the list again, so what is on screen is the server's. */
  readonly readAgain: () => Promise<void>;
  /** The list could not be read again after a delete: its error owns focus (it takes it on mount), so closing the dialog must not take it away (DEF-020). */
  readonly listFailed: boolean;
}

export function useCheckpointsDelete({ readAgain, listFailed }: CheckpointsDeleteInputs) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<DeleteCheckpointTarget | null>(null);
  const [notice, setNotice] = useState<DeleteNotice | null>(null);
  const returnToRef = useRef<Opener | null>(null);
  const { loader, pressed, opener, press } = useDialogOpener<DeleteCheckpointDialogProps>({ id: LOADER_ID, load: loadDialog });

  /** A Delete button of a row was pressed: remember it, and open the dialog for that checkpoint. A second press while the code loads does nothing. */
  function onDelete(row: CheckpointRow, byKeyboard: boolean): void {
    const from: Opener = { itemId: row.id, action: DELETE_ACTION };
    const opened = press(from, byKeyboard, () => {
      setTarget({ id: row.id, name: row.name, current: row.current, automatic: row.kind === 'AUTO_BEFORE_REVERT', savedAt: row.savedAt });
      setOpen(true);
    });
    if (!opened) return;
    remember(returnToRef, from);
    setNotice(null);
  }

  /** The checkpoint is gone from the list (deleted by this dialog, or found already gone): close, say so above the list, read the list again. The row is gone, so focus goes to the notice. */
  function leave(kind: DeleteNotice['kind']): void {
    remember(returnToRef, null);
    remember(opener, null);
    setOpen(false);
    if (target !== null) setNotice({ kind, name: target.name });
    void readAgain();
  }

  /** The list is out of date, or no answer came: read it again behind the dialog, which stays open with its sentence. Focus stays where it is. */
  function onStale(): void {
    void readAgain();
  }

  function onCloseAutoFocus(event: Event): void {
    // Radix has no trigger to return focus to, so it is placed here: the button that opened the dialog, the notice when that row is gone, or the heading.
    event.preventDefault();
    if (returnToRef.current !== null) return focusOpener(returnToRef.current, listFailed);
    const note = document.getElementById(DELETE_NOTICE_ID);
    if (note !== null) note.focus();
    else if (!listFailed) focusHeading();
  }

  return {
    open,
    setOpen,
    target,
    notice,
    loader,
    pressedId: loader.pending ? (pressed?.itemId ?? null) : null,
    onDelete,
    onDeleted: () => leave('deleted'),
    onGone: () => leave('gone'),
    onStale,
    onCloseAutoFocus,
  };
}

export type CheckpointsDelete = ReturnType<typeof useCheckpointsDelete>;
