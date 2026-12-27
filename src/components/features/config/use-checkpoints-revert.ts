'use client';

import { useRef, useState } from 'react';

import type { CheckpointRow, RevertedCheckpoint } from '@/lib/config/checkpoints-client';

import { focusOpener, type Opener } from '../masters/master-opener';
import { useDialogOpener } from '../masters/use-dialog-opener';

import type { RevertDialogProps } from './revert-dialog';
import type { RevertTarget } from './use-revert';

/**
 * What SCR-21 holds around the revert dialog (STORY-08.06 AC-4, AC-7, AC-10; CR-03 AQP-674), apart from how it looks: which checkpoint's dialog is open, the notice after a revert with its undo, and where focus goes
 * when the dialog closes. The dialog's own code is **not** in the first load of the page (NFR-009, ADR-016): a bare `import()` on the first press of a Revert button, through the shared first-open loader
 * (`useDialogOpener`, architecture section 10); the type of its props is imported as a type only.
 *
 * **The base is the dialog's.** The dialog asks the portal what the revert would change and sends the revert on the base that answer showed (the configuration number and the opaque identity of the master data),
 * so the screen passes no base and compares nothing.
 *
 * **The undo.** After a revert the notice offers "Undo this revert": a revert like any other, to the automatic checkpoint the revert made (the ID the server answered), with the preview and the password again. The
 * checkpoint's name is read from the list when it is there; the dialog names it from the check's answer otherwise.
 *
 * **Focus.** The button that was pressed gets focus back when the dialog closes without a revert. After a revert the button may be gone (a Current row has none), so focus goes to the success notice (the screen
 * places it); while a notice is showing, nothing else takes focus, and a list error that appears later takes it itself.
 */

const loadDialog = () => import('./revert-dialog').then((module) => module.RevertDialog);

/** Remembers which button opened a dialog (a plain function, so the ref it is given is not mistaken for a hook value being modified). */
function remember(ref: { current: Opener | null }, value: Opener | null): void {
  ref.current = value;
}

const LOADER_ID = 'checkpoints-revert-dialog';
const REVERT_ACTION = 'revert';
const UNDO_ACTION = 'undo';

/** The notice after a revert: the checkpoint it went to, the configuration version the dialog showed as current, and the revert's own answer (its counts, its configuration version and the automatic checkpoint that undoes it). */
export interface RevertedNotice {
  readonly name: string;
  readonly baseVersion: number;
  readonly result: RevertedCheckpoint;
}

export interface CheckpointsRevertInputs {
  /** Reads the lists and the current version again, so what is on screen is the server's. */
  readonly readAgain: () => Promise<void>;
  /** The lists could not be read again: their error owns focus (it takes it on mount), so closing the dialog must not take it away (DEF-020). */
  readonly listFailed: boolean;
  /** The checkpoints as listed, to name the automatic checkpoint of an undo. */
  readonly rows: ReadonlyArray<CheckpointRow> | null;
}

export function useCheckpointsRevert({ readAgain, listFailed, rows }: CheckpointsRevertInputs) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState<RevertTarget | null>(null);
  const [notice, setNotice] = useState<RevertedNotice | null>(null);
  const returnToRef = useRef<Opener | null>(null);
  const { loader, pressed, opener, press } = useDialogOpener<RevertDialogProps>({ id: LOADER_ID, load: loadDialog });

  function openFor(from: Opener, target: RevertTarget, byKeyboard: boolean): void {
    const started = press(from, byKeyboard, () => {
      setOpened(target);
      setOpen(true);
    });
    if (!started) return;
    remember(returnToRef, from);
  }

  /** A Revert button of a row was pressed: open the dialog for that checkpoint. The dialog checks what the revert would change; the notice of an earlier revert stays until a revert is made. */
  function onRevert(row: CheckpointRow, byKeyboard: boolean): void {
    openFor({ itemId: row.id, action: REVERT_ACTION }, { checkpointId: row.id, name: row.name, undo: false }, byKeyboard);
  }

  /** "Undo this revert" was pressed: the same dialog, for the automatic checkpoint the revert made. */
  function onUndo(byKeyboard: boolean): void {
    if (notice === null) return;
    const id = notice.result.undoCheckpointId;
    openFor({ itemId: null, action: UNDO_ACTION }, { checkpointId: id, name: rows?.find((row) => row.id === id)?.name ?? null, undo: true }, byKeyboard);
  }

  /** The revert worked: close, say so above the list with its undo, read the lists again. The button that opened the dialog may be gone, so focus goes to the notice. */
  function onReverted(result: RevertedCheckpoint, name: string, baseVersion: number): void {
    remember(returnToRef, null);
    remember(opener, null);
    setOpen(false);
    setNotice({ name, baseVersion, result });
    void readAgain();
  }

  /** The lists are out of date, or no answer came: read them again behind the dialog, which stays open with its sentence. Focus stays where it is. */
  function onStale(): void {
    setNotice(null);
    void readAgain();
  }

  /** The check found the checkpoint gone (deleted in another window): read the lists again behind the dialog, which stays open with the server's sentence. The notice of an earlier revert stays. */
  function onGone(): void {
    void readAgain();
  }

  function onCloseAutoFocus(event: Event): void {
    // Radix has no trigger to return focus to, so it is placed here: the button that opened the dialog; after a revert the notice takes focus itself.
    event.preventDefault();
    if (returnToRef.current === null && notice !== null) return;
    focusOpener(returnToRef.current, listFailed);
  }

  return {
    open,
    setOpen,
    target: opened,
    notice,
    loader,
    pressedRowId: loader.pending && pressed?.action === REVERT_ACTION ? pressed.itemId : null,
    undoPressed: loader.pending && pressed?.action === UNDO_ACTION,
    onRevert,
    onUndo,
    onReverted,
    onStale,
    onGone,
    onCloseAutoFocus,
  };
}

export type CheckpointsRevert = ReturnType<typeof useCheckpointsRevert>;
