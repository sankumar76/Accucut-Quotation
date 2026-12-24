'use client';

import { useRef, useState } from 'react';

import type { DeletedCheckpointRow, RestoredCheckpoint } from '@/lib/config/deleted-checkpoints-client';

import { focusOpener, type Opener } from '../masters/master-opener';
import { useDialogOpener } from '../masters/use-dialog-opener';

import type { RestoreCheckpointDialogProps } from './restore-checkpoint-dialog';
import type { RestoreTarget } from './use-restore';

/**
 * What Deleted checkpoints holds around the Restore dialog (CR-03, AQP-678), apart from how it looks: which checkpoint's dialog is open, the notice after a restore, and where focus goes when the dialog closes. The
 * dialog's own code is **not** in the first load of the page (NFR-009, ADR-016): a bare `import()` on the first press of a Restore button, through the shared first-open loader (`useDialogOpener`, architecture section
 * 10); the type of its props is imported as a type only.
 *
 * **Focus.** The button that was pressed gets focus back when the dialog closes without a restore. After a restore the row is gone from this list, so focus moves to the notice (`role="status"`, `tabindex="-1"`),
 * which the screen places and focuses once the list is read again.
 */

const loadDialog = () => import('./restore-checkpoint-dialog').then((module) => module.RestoreCheckpointDialog);

/** Remembers which button opened a dialog (a plain function, so the ref it is given is not mistaken for a hook value being modified). */
function remember(ref: { current: Opener | null }, value: Opener | null): void {
  ref.current = value;
}

const LOADER_ID = 'deleted-checkpoints-restore-dialog';
const RESTORE_ACTION = 'restore';

export interface CheckpointRestoreInputs {
  /** Reads the list again, so what is on screen is the server's. */
  readonly readAgain: () => Promise<void>;
  /** The list could not be read again: its error owns focus (it takes it on mount), so closing the dialog must not take it away (DEF-020). */
  readonly listFailed: boolean;
  /** True while the other dialog's code (Delete permanently) is still loading: a press is ignored then, so two modal dialogs are never open on top of each other (QLT-06 of the review of PR 1205). Read when the button is pressed. */
  readonly otherPending: () => boolean;
}

export function useCheckpointRestore({ readAgain, listFailed, otherPending }: CheckpointRestoreInputs) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<RestoreTarget | null>(null);
  const [restored, setRestored] = useState<RestoredCheckpoint | null>(null);
  const returnToRef = useRef<Opener | null>(null);
  const { loader, pressed, opener, press } = useDialogOpener<RestoreCheckpointDialogProps>({ id: LOADER_ID, load: loadDialog });

  /** A Restore button of a row was pressed: open the dialog for that checkpoint. */
  function onRestore(row: DeletedCheckpointRow, byKeyboard: boolean): void {
    if (otherPending()) return;
    const from: Opener = { itemId: row.id, action: RESTORE_ACTION };
    const started = press(from, byKeyboard, () => {
      setTarget({ id: row.id, name: row.name });
      setOpen(true);
    });
    if (!started) return;
    remember(returnToRef, from);
    setRestored(null);
  }

  /** The restore worked: close, say so above the list, read the list again. The row is gone, so focus does not return to its button; the screen moves it to the notice. */
  function onRestored(result: RestoredCheckpoint): void {
    remember(returnToRef, null);
    remember(opener, null);
    setOpen(false);
    setRestored(result);
    void readAgain();
  }

  /** The list is out of date, or no answer came: read it again behind the dialog, which stays open with its sentence. */
  function onStale(): void {
    setRestored(null);
    void readAgain();
  }

  function onCloseAutoFocus(event: Event): void {
    // Radix has no trigger to return focus to, so it is placed here. After a restore the notice takes it (the screen), so nothing is placed.
    event.preventDefault();
    if (returnToRef.current === null) return;
    focusOpener(returnToRef.current, listFailed);
  }

  return {
    open,
    setOpen,
    target,
    restored,
    clearRestored: () => setRestored(null),
    loader,
    pressedRowId: loader.pending && pressed?.action === RESTORE_ACTION ? pressed.itemId : null,
    onRestore,
    onRestored,
    onStale,
    onCloseAutoFocus,
  };
}

export type CheckpointRestore = ReturnType<typeof useCheckpointRestore>;
