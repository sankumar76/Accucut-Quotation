'use client';

import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { FormField } from '@/components/shared/form-field';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Notice } from '@/components/shared/notice';
import { PasswordInput } from '@/components/shared/password-input';
import { SubmitButton } from '@/components/shared/submit-button';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

import {
  BUSY_LINE,
  BUSY_TITLE,
  CLOSE_LABEL,
  NO_ANSWER_TITLE,
  PASSWORD_HINT,
  PASSWORD_LABEL,
} from './deleted-checkpoints-texts';
import {
  PURGE_EFFECTS,
  PURGE_EFFECTS_LABEL,
  PURGE_KEEP_LABEL,
  PURGE_LABEL,
  PURGE_LEAD,
  PURGE_MATCHES_NOTICE,
  PURGE_NO_ANSWER_LINE,
  PURGING_LABEL,
  PURGING_STATUS,
  purgeTitle,
  purgeUndoNotice,
} from './purge-checkpoint-texts';
import { usePurge, type PurgeState, type PurgeTarget } from './use-purge';

/**
 * The Delete permanently dialog of Deleted checkpoints (CR-03, AQP-679; ux-spec SCR-21 11.3; mock-up states `purge`, `purgecurrent`, `purgeauto`, `purgepwerr`, `purgelocked`, `purging`, `purgebusy`): an `alertdialog` over
 * the list. It is fetched on the first press of a Delete permanently button, through the overlay loader every dialog uses (`useFirstOpen`, architecture section 10), and is **not** in the first load of the page (NFR-009,
 * ADR-016). It says what the delete does, in the honest words (backup copies made before it still hold the checkpoint), shows the two warnings of DL-950 when the server's flag or the kind of the row make them true,
 * and asks for the Admin's password; the server judges everything (see `use-purge.ts`).
 *
 * Deleting permanently takes something away, so this is an `AlertDialog`: focus starts on its safe button, "Keep it in Deleted checkpoints", and Escape closes it with nothing sent; neither works while the delete is
 * under way. Radix has no trigger to return focus to, so the screen places it in `onCloseAutoFocus`.
 */

export interface PurgeCheckpointDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The checkpoint the dialog is about. It stays set after the dialog closes, so the text does not change while the panel fades out. */
  readonly target: PurgeTarget;
  readonly onPurged: () => void;
  readonly onGone: () => void;
  readonly onStale: () => void;
  readonly onCloseAutoFocus: (event: Event) => void;
}

const PASSWORD_FIELD_ID = 'purge-password';
const ALERT_ID = 'purge-alert';

type PurgePanelState = Pick<PurgeState, 'phase' | 'passwordError' | 'submit'>;

/** What the dialog draws: the two warnings, what the delete does, the password field and the notice of a refusal. It decides nothing: the phase and every sentence of a refusal come from the hook and the server. */
export function PurgePanel({ target, state }: { readonly target: PurgeTarget; readonly state: PurgePanelState }) {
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
      <AlertDialogHeader>
        <AlertDialogTitle className={BREAK_LONG_NAMES}>{purgeTitle(target.name)}</AlertDialogTitle>
        <AlertDialogDescription>{PURGE_LEAD}</AlertDialogDescription>
      </AlertDialogHeader>
      {target.matchesCurrent ? <Notice tone="warn">{PURGE_MATCHES_NOTICE}</Notice> : null}
      {target.automatic ? <Notice tone="warn">{purgeUndoNotice(new Date(target.savedAt))}</Notice> : null}
      {phase.kind === 'busy' ? (
        <Notice tone="danger" title={BUSY_TITLE}>
          {BUSY_LINE}
        </Notice>
      ) : null}
      <ul aria-label={PURGE_EFFECTS_LABEL} className="flex list-disc flex-col gap-s-1 pl-s-5 text-ink-2">
        {PURGE_EFFECTS.map((line) => (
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
          {PURGE_NO_ANSWER_LINE}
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
          {PURGING_STATUS}
        </p>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>
          {confirming ? PURGE_KEEP_LABEL : CLOSE_LABEL}
        </AlertDialogCancel>
        {confirming ? (
          <SubmitButton variant="danger" loading={pending} disabled={password === '' || locked !== null}>
            {pending ? PURGING_LABEL : PURGE_LABEL}
          </SubmitButton>
        ) : null}
      </AlertDialogFooter>
    </GuardedForm>
  );
}

/** The state mounts when the dialog opens and goes when it closes, so every opening starts with an empty password and the confirm state. */
function PurgeHost({ target, onPurged, onGone, onStale, inFlightRef }: Pick<PurgeCheckpointDialogProps, 'target' | 'onPurged' | 'onGone' | 'onStale'> & { readonly inFlightRef: RefObject<boolean> }) {
  const state = usePurge({ target, onPurged, onGone, onStale, inFlightRef });
  return <PurgePanel target={target} state={state} />;
}

export function PurgeCheckpointDialog(props: PurgeCheckpointDialogProps) {
  const inFlightRef = useRef(false);
  return (
    // Escape and the way out do nothing while the delete is under way (it cannot be recalled).
    <AlertDialog open={props.open} onOpenChange={(next) => (next || !inFlightRef.current ? props.onOpenChange(next) : undefined)}>
      <AlertDialogContent onCloseAutoFocus={props.onCloseAutoFocus}>
        <PurgeHost target={props.target} onPurged={props.onPurged} onGone={props.onGone} onStale={props.onStale} inFlightRef={inFlightRef} />
      </AlertDialogContent>
    </AlertDialog>
  );
}
