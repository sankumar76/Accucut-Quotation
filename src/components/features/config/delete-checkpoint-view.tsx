import { useEffect, useRef, useState, type FormEvent } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { FormField } from '@/components/shared/form-field';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Notice } from '@/components/shared/notice';
import { PasswordInput } from '@/components/shared/password-input';
import { SubmitButton } from '@/components/shared/submit-button';
import { AlertDialogCancel, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

import {
  BUSY_LINE,
  BUSY_TITLE,
  CURRENT_WARNING,
  DELETE_CLOSE_LABEL,
  DELETE_EFFECTS,
  DELETE_KEEP_LABEL,
  DELETE_LABEL,
  DELETE_LEAD,
  DELETE_PASSWORD_HINT,
  DELETE_PASSWORD_LABEL,
  deleteCheckpointTitle,
  DELETING_LABEL,
  DELETING_STATUS,
  nameStaysTakenLine,
  NO_ANSWER_LINE,
  NO_ANSWER_TITLE,
  revertMoment,
  undoWarning,
} from './delete-checkpoint-texts';
import type { DeleteCheckpointState, DeleteCheckpointTarget } from './use-delete-checkpoint';

/**
 * What the delete dialog of SCR-21 draws (CR-03 C3-7, AQP-675; AC-C37-5, AC-C37-6, AC-C37-9; ux-spec 0.87 item 5 and the mock-up): the warning for a checkpoint that matches the current state and for an automatic "Before revert"
 * one (the current-state one first when both apply), the plain body that says where the checkpoint goes and that its name stays taken, the password, and the notices of busy, no answer and lock. It decides nothing: the phase
 * and every sentence of a refusal come from the hook and the server (`use-delete-checkpoint.ts`, `lib/config/checkpoint-delete-phase.ts`).
 *
 * **Focus and keys.** The dialog is an `alertdialog`. One form and one footer hold every state, so the safe button, "Keep checkpoint", is the same element through all of them: it takes focus when the dialog opens. A password
 * the server refused is emptied and takes focus back with its sentence under the field; a lock is a danger alert under the (disabled) field and holds focus. The password is held here and cleared as soon as it is sent.
 */

const PASSWORD_FIELD_ID = 'delete-checkpoint-password';
const ALERT_ID = 'delete-checkpoint-alert';

type DeletePanelState = Pick<DeleteCheckpointState, 'phase' | 'passwordError' | 'submit'>;

/** The warnings of the two kinds of checkpoint that the Admin should think twice about; both when both are true, the current-state one first. */
function Warnings({ target }: { readonly target: DeleteCheckpointTarget }) {
  return (
    <>
      {target.current ? <Notice tone="warn">{CURRENT_WARNING}</Notice> : null}
      {target.automatic ? <Notice tone="warn">{undoWarning(revertMoment(target.savedAt))}</Notice> : null}
    </>
  );
}

export function DeleteCheckpointPanel({ target, state }: { readonly target: DeleteCheckpointTarget; readonly state: DeletePanelState }) {
  const { phase, passwordError } = state;
  const [password, setPassword] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const stopped = phase.kind === 'stopped' ? phase.message : null;
  const pending = phase.kind === 'saving';
  const locked = phase.kind === 'locked' ? phase.message : null;
  // A refused password takes focus back to the field, empty, ready to be typed again; a lock takes it to the alert, which says why.
  useEffect(() => {
    if (pending) return;
    if (locked !== null) alert.current?.focus();
    else if (passwordError !== null) field.current?.focus();
  }, [pending, passwordError, locked]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (stopped !== null || locked !== null || pending || password === '') return;
    const sent = password;
    setPassword('');
    await state.submit(sent);
  }

  return (
    <GuardedForm noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-s-4">
      <AlertDialogHeader>
        <AlertDialogTitle className={BREAK_LONG_NAMES}>{deleteCheckpointTitle(target.name)}</AlertDialogTitle>
      </AlertDialogHeader>
      {phase.kind === 'busy' ? (
        <Notice tone="danger" title={BUSY_TITLE}>
          {BUSY_LINE}
        </Notice>
      ) : null}
      {phase.kind === 'unconfirmed' ? (
        <Notice tone="danger" title={NO_ANSWER_TITLE}>
          {NO_ANSWER_LINE}
        </Notice>
      ) : null}
      {stopped === null ? null : <Notice tone="danger">{stopped}</Notice>}
      {/* One description: the warnings first, then the opening paragraph, so a screen reader hears the warnings when the dialog opens and the paragraph once (review QLT-06). */}
      <AlertDialogDescription asChild>
        <div className="flex flex-col gap-s-4">
          <Warnings target={target} />
          <p className="text-ink">{DELETE_LEAD}</p>
        </div>
      </AlertDialogDescription>
      <ul className="flex list-disc flex-col gap-s-1 pl-s-5 text-ink-2">
        {DELETE_EFFECTS.map((line) => (
          <li key={line}>{line}</li>
        ))}
        <li className={BREAK_LONG_NAMES}>{nameStaysTakenLine(target.name)}</li>
      </ul>
      {stopped === null ? (
        <FormField id={PASSWORD_FIELD_ID} label={DELETE_PASSWORD_LABEL} hint={DELETE_PASSWORD_HINT} {...(passwordError === null ? {} : { error: passwordError })}>
          {(control) => (
            <PasswordInput
              {...control}
              ref={field}
              name="password"
              autoComplete="current-password"
              required
              disabled={pending || locked !== null}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </FormField>
      ) : null}
      {locked === null ? null : (
        <div id={ALERT_ID} ref={alert} tabIndex={-1} className="rounded-md">
          <Notice tone="danger">{locked}</Notice>
        </div>
      )}
      {pending ? (
        <p role="status" className="sr-only">
          {DELETING_STATUS}
        </p>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>{stopped === null ? DELETE_KEEP_LABEL : DELETE_CLOSE_LABEL}</AlertDialogCancel>
        {stopped === null ? (
          <SubmitButton variant="danger" loading={pending} disabled={password === '' || locked !== null}>
            {pending ? DELETING_LABEL : DELETE_LABEL}
          </SubmitButton>
        ) : null}
      </AlertDialogFooter>
    </GuardedForm>
  );
}
