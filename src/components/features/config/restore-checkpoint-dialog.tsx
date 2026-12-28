'use client';

import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { FormField } from '@/components/shared/form-field';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Notice } from '@/components/shared/notice';
import { PasswordInput } from '@/components/shared/password-input';
import { SubmitButton } from '@/components/shared/submit-button';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { RestoredCheckpoint } from '@/lib/config/deleted-checkpoints-client';

import {
  BUSY_LINE,
  BUSY_TITLE,
  CLOSE_LABEL,
  KEEP_LABEL,
  NO_ANSWER_TITLE,
  PASSWORD_HINT,
  PASSWORD_LABEL,
  RESTORE_EFFECTS,
  RESTORE_EFFECTS_LABEL,
  RESTORE_LABEL,
  RESTORE_LEAD,
  RESTORE_NO_ANSWER_LINE,
  RESTORING_LABEL,
  RESTORING_STATUS,
  restoreTitle,
} from './deleted-checkpoints-texts';
import { useRestore, type RestoreState, type RestoreTarget } from './use-restore';

/**
 * The Restore dialog of Deleted checkpoints (CR-03, AQP-678; ux-spec SCR-21 item 12; mock-up states `restore`, `restorepwerr`, `restorelocked`, `restoring`, `restorebusy`): a `dialog` over the list of deleted
 * checkpoints. It is fetched on the first press of a Restore button, through the overlay loader every dialog uses (`useFirstOpen`, architecture section 10), and is **not** in the first load of the page (NFR-009,
 * ADR-016). It says what a restore does and asks for the Admin's password; the server judges everything (see `use-restore.ts`).
 *
 * Restoring puts a checkpoint back and loses nothing, so this is a `Dialog`, not an `alertdialog`; its safe button, "Keep it deleted", still takes focus when it opens, and Escape closes it with nothing sent.
 * Neither works while the restore is under way. Radix has no trigger to return focus to, so the screen places it in `onCloseAutoFocus`.
 */

export interface RestoreCheckpointDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The checkpoint the dialog is about. It stays set after the dialog closes, so the text does not change while the panel fades out. */
  readonly target: RestoreTarget;
  readonly onRestored: (result: RestoredCheckpoint) => void;
  readonly onGone: () => void;
  readonly onStale: () => void;
  readonly onCloseAutoFocus: (event: Event) => void;
}

const PASSWORD_FIELD_ID = 'restore-password';
const ALERT_ID = 'restore-alert';

type RestorePanelState = Pick<RestoreState, 'phase' | 'passwordError' | 'submit'>;

/** What the dialog draws: what a restore does, in four sentences, the password field and the notice of a refusal. It decides nothing: the phase and every sentence of a refusal come from the hook and the server. */
export function RestorePanel({ target, state, keepRef }: { readonly target: RestoreTarget; readonly state: RestorePanelState; readonly keepRef: RefObject<HTMLButtonElement | null> }) {
  const { phase, passwordError } = state;
  const [password, setPassword] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const confirming = phase.kind === 'confirm' || phase.kind === 'busy' || phase.kind === 'saving' || phase.kind === 'locked';
  const pending = phase.kind === 'saving';
  const locked = phase.kind === 'locked' ? phase.message : null;
  const stopped = phase.kind === 'stopped' ? phase.message : null;

  // A refused password takes focus back to the field, empty, ready to be typed again; a block takes it to the alert, which says why.
  useEffect(() => {
    if (pending) return;
    if (locked !== null) alert.current?.focus();
    else if (passwordError !== null) field.current?.focus();
  }, [pending, passwordError, locked]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!confirming || pending || locked !== null || password === '') return;
    const sent = password;
    setPassword('');
    await state.submit(sent);
  }

  return (
    <GuardedForm noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-s-4">
      <DialogHeader>
        <DialogTitle className={BREAK_LONG_NAMES}>{restoreTitle(target.name)}</DialogTitle>
        <DialogDescription>{RESTORE_LEAD}</DialogDescription>
      </DialogHeader>
      {phase.kind === 'busy' ? (
        <Notice tone="danger" title={BUSY_TITLE}>
          {BUSY_LINE}
        </Notice>
      ) : null}
      <ul aria-label={RESTORE_EFFECTS_LABEL} className="flex list-disc flex-col gap-s-1 pl-s-5 text-ink-2">
        {RESTORE_EFFECTS.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {locked === null ? null : (
        <div id={ALERT_ID} ref={alert} tabIndex={-1} className="rounded-md">
          <Notice tone="danger">{locked}</Notice>
        </div>
      )}
      {phase.kind === 'unconfirmed' ? (
        <Notice tone="danger" title={NO_ANSWER_TITLE}>
          {RESTORE_NO_ANSWER_LINE}
        </Notice>
      ) : null}
      {stopped === null ? null : <Notice tone="danger">{stopped}</Notice>}
      {confirming ? (
        <FormField id={PASSWORD_FIELD_ID} label={PASSWORD_LABEL} hint={PASSWORD_HINT} {...(passwordError === null ? {} : { error: passwordError })}>
          {(control) => (
            <PasswordInput {...control} ref={field} name="password" autoComplete="current-password" required disabled={pending || locked !== null} value={password} onChange={(event) => setPassword(event.target.value)} />
          )}
        </FormField>
      ) : null}
      {pending ? (
        <p role="status" className="text-label text-ink-2">
          {RESTORING_STATUS}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose asChild>
          <Button ref={keepRef} variant="secondary" disabled={pending}>
            {confirming ? KEEP_LABEL : CLOSE_LABEL}
          </Button>
        </DialogClose>
        {confirming ? (
          <SubmitButton loading={pending} disabled={password === '' || locked !== null}>
            {pending ? RESTORING_LABEL : RESTORE_LABEL}
          </SubmitButton>
        ) : null}
      </DialogFooter>
    </GuardedForm>
  );
}

/** The state mounts when the dialog opens and goes when it closes, so every opening starts with an empty password and the confirm state. */
function RestoreHost({ target, onRestored, onGone, onStale, inFlightRef, keepRef }: Pick<RestoreCheckpointDialogProps, 'target' | 'onRestored' | 'onGone' | 'onStale'> & { readonly inFlightRef: RefObject<boolean>; readonly keepRef: RefObject<HTMLButtonElement | null> }) {
  const state = useRestore({ target, onRestored, onGone, onStale, inFlightRef });
  return <RestorePanel target={target} state={state} keepRef={keepRef} />;
}

export function RestoreCheckpointDialog(props: RestoreCheckpointDialogProps) {
  const inFlightRef = useRef(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  return (
    // Escape and the way out do nothing while the restore is under way (it cannot be recalled).
    <Dialog open={props.open} onOpenChange={(next) => (next || !inFlightRef.current ? props.onOpenChange(next) : undefined)}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          // The safe button takes focus, as the alertdialog of a revert does by itself.
          event.preventDefault();
          keepRef.current?.focus();
        }}
        onCloseAutoFocus={props.onCloseAutoFocus}
      >
        <RestoreHost target={props.target} onRestored={props.onRestored} onGone={props.onGone} onStale={props.onStale} inFlightRef={inFlightRef} keepRef={keepRef} />
      </DialogContent>
    </Dialog>
  );
}
