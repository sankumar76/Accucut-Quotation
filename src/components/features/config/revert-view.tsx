import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { FormField } from '@/components/shared/form-field';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Notice } from '@/components/shared/notice';
import { PasswordInput } from '@/components/shared/password-input';
import { SubmitButton } from '@/components/shared/submit-button';
import { AlertDialogCancel, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DELETED_CHECKPOINTS_PATH } from '@/lib/config/checkpoint';
import { dialogShape, dialogState, focusTargetAfterAnswer, retryKeepingFocus, titleKind, type CancelKind, type PreviewPhase } from '@/lib/config/revert-dialog-model';

import { RevertDetails, RevertLead } from './revert-body';
import {
  BACK_TO_LIST,
  checkDoneLine,
  CLOSE_LABEL,
  KEEP_LABEL,
  NOTHING_TITLE,
  OPEN_DELETED,
  PASSWORD_HINT,
  PASSWORD_LABEL,
  refusedTitle,
  REVERT_LABEL,
  REVERT_UNCONFIRMED,
  REVERTING_LABEL,
  revertTitle,
  TRY_AGAIN,
  UNDO_DELETED_TITLE,
} from './revert-texts';
import type { RevertState, RevertTarget } from './use-revert';

/**
 * What the revert dialog of SCR-21 draws (STORY-08.06 AC-4, AC-7, AC-10; CR-03 AQP-674 C3-5): one dialog whose body changes with the answer of the check and then of the revert (ux-spec 0.88 item 3). It decides nothing:
 * which state it is, and what each state offers, are `lib/config/revert-dialog-model.ts`; the sentences of a refusal come from the server.
 *
 * **Focus and keys (AC-10).** The dialog is an `alertdialog`. One form and one footer hold every state, so the safe button (**Keep the current state**, or **Back to the list** when the dialog only informs) is the same
 * element through all of them: it takes focus when the dialog opens and keeps it when the answer arrives, so a keyboard user is not moved into the password field before reading the counts. A password the server
 * refused is emptied and takes focus back with its sentence under the field (which the field's `aria-describedby` reads out). A pause (the field and Revert are disabled) is an alert that is read out while **Keep the
 * current state** holds focus (ux-spec 0.88 item 3), and so is a state that takes the field and Revert away. The password is held here and cleared as soon as it is sent, whatever the answer is. The check is announced politely: a status line replaces the checking text with "The check is done"; a refusal that comes after the password says its own line there.
 */

const PASSWORD_FIELD_ID = 'revert-password';
const PLACEHOLDER_LINES = 3;

type RevertPanelState = Pick<RevertState, 'phase' | 'passwordError' | 'submit'>;

export interface RevertPanelProps {
  readonly target: RevertTarget;
  readonly preview: PreviewPhase;
  readonly onRetry: () => void;
  readonly revert: RevertPanelState;
}

const CANCEL_LABELS: Readonly<Record<CancelKind, string>> = { keep: KEEP_LABEL, back: BACK_TO_LIST, close: CLOSE_LABEL };

function titleFor(kind: ReturnType<typeof titleKind>, name: string | null): string {
  if (kind === 'refused') return refusedTitle(name);
  if (kind === 'nothing') return NOTHING_TITLE;
  if (kind === 'undo-deleted') return UNDO_DELETED_TITLE;
  return revertTitle(name);
}

/** Three grey lines in place of the counts while the portal checks. */
function Placeholders() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-s-2">
      {Array.from({ length: PLACEHOLDER_LINES }, (_, index) => (
        <Skeleton key={index} className="h-s-4 w-full" />
      ))}
    </div>
  );
}

export function RevertPanel({ target, preview, onRetry, revert }: RevertPanelProps) {
  const { phase, passwordError } = revert;
  const [password, setPassword] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const safeButton = useRef<HTMLButtonElement>(null);
  const state = dialogState(preview, phase, target.undo);
  const shape = dialogShape(state, phase);
  const answered = preview.kind === 'answered' ? preview.preview : null;
  const pending = phase.kind === 'saving';
  // A refusal that names its points and came back from the revert itself, not from the check: the password had been typed.
  const afterPassword = phase.kind === 'refused';
  const locked = phase.kind === 'locked' ? phase.message : null;
  const message = phase.kind === 'stopped' ? phase.message : phase.kind === 'unconfirmed' ? REVERT_UNCONFIRMED : preview.kind === 'gone' ? preview.message : null;
  const name = answered?.checkpoint.name ?? target.name;

  // A refused password takes focus back to the field, empty, ready to be typed again. A pause, and a state that removes the password field and Revert (something changed, a refusal after the password, no answer),
  // leave one button: focus goes to it and not to the dialog (the field that had it is disabled or gone).
  const focusTarget = focusTargetAfterAnswer(state, phase, passwordError);
  useEffect(() => {
    if (pending) return;
    if (focusTarget === 'password') field.current?.focus();
    else if (focusTarget === 'safe-button') safeButton.current?.focus();
  }, [pending, focusTarget, passwordError, locked]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (shape.primary !== 'revert' || pending || password === '') return;
    const sent = password;
    setPassword('');
    await revert.submit(sent);
  }

  return (
    <GuardedForm noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-s-4">
      <AlertDialogHeader>
        <AlertDialogTitle className={BREAK_LONG_NAMES}>{titleFor(titleKind(state), name)}</AlertDialogTitle>
        <AlertDialogDescription asChild>
          <div {...(state === 'checking' ? { role: 'status', 'aria-busy': true } : {})}>
            <RevertLead state={state} preview={answered} message={message} afterPassword={afterPassword} />
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
      {state === 'checking' ? <Placeholders /> : null}
      <p role="status" className="sr-only">
        {checkDoneLine(state, afterPassword)}
      </p>
      <RevertDetails state={state} preview={answered} refusals={phase.kind === 'refused' ? phase.refusals : null} />
      {locked === null ? null : <Notice tone="danger">{locked}</Notice>}
      {shape.password ? (
        <FormField id={PASSWORD_FIELD_ID} label={PASSWORD_LABEL} hint={PASSWORD_HINT} {...(passwordError === null ? {} : { error: passwordError })}>
          {(control) => (
            <PasswordInput {...control} ref={field} name="password" autoComplete="current-password" required disabled={pending || locked !== null} value={password} onChange={(event) => setPassword(event.target.value)} />
          )}
        </FormField>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel ref={safeButton} disabled={pending}>{CANCEL_LABELS[shape.cancel]}</AlertDialogCancel>
        {shape.primary === 'revert' || shape.primary === 'revert-disabled' ? (
          <SubmitButton variant="danger" loading={pending} disabled={shape.primary === 'revert-disabled' || password === ''}>
            {pending ? REVERTING_LABEL : REVERT_LABEL}
          </SubmitButton>
        ) : null}
        {shape.primary === 'try-again' ? (
          <Button type="button" onClick={() => retryKeepingFocus(safeButton.current, onRetry)}>
            {TRY_AGAIN}
          </Button>
        ) : null}
        {shape.primary === 'open-deleted' ? (
          <Button asChild>
            <Link href={DELETED_CHECKPOINTS_PATH}>{OPEN_DELETED}</Link>
          </Button>
        ) : null}
      </AlertDialogFooter>
    </GuardedForm>
  );
}
