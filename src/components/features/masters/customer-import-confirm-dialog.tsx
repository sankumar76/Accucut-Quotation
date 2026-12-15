'use client';

import { Lock } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import { FormField } from '@/components/shared/form-field';
import { FIELD_BOX } from '@/components/shared/form-layout';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Icon } from '@/components/shared/icon';
import { PasswordInput } from '@/components/shared/password-input';
import { SubmitButton } from '@/components/shared/submit-button';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { DIALOG_CANCEL, DIALOG_TITLE, dialogIntro, importButtonText, IMPORT_BUTTON_ID, IMPORTING, importingStatus, LOCKED_HINT, PASSWORD_LABEL } from './customer-import-confirm-texts';
import type { ConfirmState } from './use-customer-import';

/**
 * "Confirm the import with your password" (SCR-28; STORY-14.03 AC-3, AC-8; ux-spec 0.45): the dialog the Admin meets after Import. It holds the password box and nothing about the file; the server judges the password
 * before it reads anything else of the request (DL-739), so a wrong password says nothing about the file or the preview.
 *
 * **States.** Default (the box, "Cancel" and "Import N customers"); **Wrong password** (the box is emptied, takes focus and says "That password is not correct. Try again." under it, as its description; no role, ux-spec 0.60 part 3); **Too many wrong passwords** (the
 * box is off, with the 15-minute sentence in an alert (`role="alert"`: the box is off and cannot take focus, so nothing else would read it; AC-2, ux-spec 0.62 part 3) and a muted line about the preview's 30 minutes; only "Cancel" is left); **Importing** (the box and "Cancel" are off, the button is busy, "Importing 12 customers. Please wait.").
 * Escape and a click outside close it, except while importing: the request cannot be recalled. Focus goes to the box when the dialog opens and returns to Import when it closes. The dialog has no trigger element and the
 * action bar is held (every button off) while it is open, so Radix's own return would find a button that was off when the dialog opened and leave focus on the page: `focusImportButton` places it by the button's ID.
 *
 * The password is in the box and in the one request. The form is drawn again (so the box is empty) each time the answer changes what the dialog says, and the password is never put in the page, a link, storage or a log line from here.
 */

export interface ConfirmDialogProps {
  readonly state: ConfirmState;
  /** What the import does, in the preview's own numbers (the sentence under the title, and the button). */
  readonly totals: { readonly toAdd: number; readonly toUpdate: number; readonly toRestore: number; readonly clearedFields: number; readonly removedNumbers: number };
  readonly onSubmit: (password: string) => void;
  readonly onClose: () => void;
}

/**
 * `onCloseAutoFocus` of the dialog (ux-spec 0.45; AC-8): focus goes to the Import button, found by its ID once the bar is drawn again. When there is no such button (the import finished and the result took focus, or the
 * preview is out of date) nothing is focused here, so the focus the page chose is left alone. `find` is the document's lookup; a test gives its own.
 */
export function focusImportButton(event: Event, find: (id: string) => { focus: () => void } | null = (id) => document.getElementById(id)): void {
  event.preventDefault();
  find(IMPORT_BUTTON_ID)?.focus();
}

export function PasswordForm({ state, totals, onSubmit, onClose }: ConfirmDialogProps) {
  const importing = state.dialog === 'importing';
  const customers = totals.toAdd + totals.toUpdate + totals.toRestore;
  const [password, setPassword] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const boxId = useId();
  const lockedId = `${boxId}-locked`;
  const error = state.passwordError;

  // The form is new for each state of the dialog, so the box is empty; it takes focus when it can be typed in (a lockout turns it off).
  useEffect(() => {
    if (!importing && !state.locked) box.current?.focus();
  }, [importing, state.locked]);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // An empty box sends nothing (the screen says so); focus goes back to it so the Admin can type.
    if (password === '') box.current?.focus();
    onSubmit(password);
    // The password has gone in the one request: it is not kept in the page.
    setPassword('');
  };

  return (
    <GuardedForm noValidate onSubmit={submit} className="flex flex-col gap-s-4">
      <DialogHeader>
        <DialogTitle>{DIALOG_TITLE}</DialogTitle>
        <DialogDescription>{dialogIntro(totals.toAdd, totals.toUpdate, totals.toRestore, totals.clearedFields, totals.removedNumbers)}</DialogDescription>
      </DialogHeader>
      {/* One field, as SCR-28 "pwlocked" draws it: the sentence and the muted line sit under the box with the field's own gap (s-2), not as two more rows of the form. */}
      <div className={FIELD_BOX}>
        <FormField id={boxId} label={PASSWORD_LABEL} {...(error === null || state.locked ? {} : { error })}>
          {(control) => (
            <PasswordInput
              {...control}
              // The box is off, so it is described by the sentence but not marked invalid (the mock-up states no aria-invalid).
              {...(state.locked && error !== null ? { 'aria-describedby': lockedId } : {})}
              ref={box}
              name="password"
              autoComplete="current-password"
              disabled={importing || state.locked}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </FormField>
        {state.locked && error !== null ? (
          <p id={lockedId} role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">
            <Icon icon={Lock} size="hint" className="mt-px shrink-0" />
            {error}
          </p>
        ) : null}
        {state.locked ? <span className="text-label text-ink-2">{LOCKED_HINT}</span> : null}
      </div>
      {importing ? (
        <span role="status" className="text-label text-ink-2">
          {importingStatus(customers)}
        </span>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="secondary" disabled={importing} onClick={onClose}>
          {DIALOG_CANCEL}
        </Button>
        {state.locked ? null : (
          <SubmitButton loading={importing} {...(importing ? { 'aria-busy': true } : {})}>
            {importing ? IMPORTING : importButtonText(customers)}
          </SubmitButton>
        )}
      </DialogFooter>
    </GuardedForm>
  );
}

export function CustomerImportConfirmDialog(props: ConfirmDialogProps) {
  const { state, onClose } = props;
  const importing = state.dialog === 'importing';
  return (
    <Dialog open={state.dialog !== 'closed'} onOpenChange={(next) => (next || importing ? undefined : onClose())}>
      <DialogContent
        onEscapeKeyDown={(event) => importing && event.preventDefault()}
        onInteractOutside={(event) => importing && event.preventDefault()}
        // Focus goes to the password box (the form's own effect), not to the first control of the panel.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => focusImportButton(event)}
      >
        {/* A new form for each state, so the password box is empty after every answer. */}
        <PasswordForm key={`${state.dialog}|${state.passwordError ?? ''}|${String(state.locked)}`} {...props} />
      </DialogContent>
    </Dialog>
  );
}
