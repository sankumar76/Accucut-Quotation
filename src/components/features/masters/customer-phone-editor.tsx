import { CircleAlert, Plus, Trash2, Undo2 } from 'lucide-react';

import { FormField } from '@/components/shared/form-field';
import { Icon } from '@/components/shared/icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { addPhoneBlockedMessage, phoneKey, PHONES_KEY, type PhoneEntry, type RecordMessages } from '@/lib/masters/customer-record-form';

import {
  ADD_PHONE,
  ADD_PHONE_ID,
  NEW_BADGE,
  NO_PHONES_YET,
  phoneInputId,
  phoneLabel,
  PHONES_LIMIT_ID,
  removedPhoneText,
  removePhoneLabel,
  undoRemoveLabel,
  UNDO,
} from './customer-record-texts';
import { BREAK_LONG_NAMES } from './master-texts';

/**
 * The phone list of the customer form (SCR-27 "Phone numbers", UR-062): one row for each number, an input with its own visible label ("Phone number 2"), a Remove button named for its row, and Add phone number.
 * A saved number that is removed stays in the list, struck through, with Undo, until Save; a number added and removed before Save is just gone. At 10 numbers Add is disabled and the reason stands beside it in
 * words. A row left empty is dropped on Save without a message (BR-099). It holds no state: the form's hook owns the rows, the messages and the warnings.
 */

export interface CustomerPhoneEditorProps {
  readonly entries: ReadonlyArray<PhoneEntry>;
  readonly messages: RecordMessages;
  readonly warnings: Readonly<Record<string, string>>;
  readonly disabled?: boolean;
  readonly onChange: (key: string, text: string) => void;
  readonly onBlur: (key: string, position: number) => void;
  readonly onAdd: () => void;
  readonly onRemove: (key: string) => void;
  readonly onUndo: (key: string) => void;
}

/** `blocked` is the 10-number limit: Undo would put an eleventh number back, so it is disabled and described by the reason, like Add (SQR-13). */
function RemovedRow({ entry, position, onUndo, disabled, blocked }: { readonly entry: PhoneEntry; readonly position: number; readonly onUndo: () => void; readonly disabled: boolean; readonly blocked: boolean }) {
  return (
    <li data-phone-row={entry.key} data-removed="" className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-s-2 rounded-md border border-dashed border-border-strong px-s-3 py-s-2">
      <span className={cn('text-ink-2 line-through', BREAK_LONG_NAMES)}>{entry.text}</span>
      <span className={cn('text-label text-ink-2', BREAK_LONG_NAMES)}>{removedPhoneText(position, entry.text)}</span>
      <Button type="button" variant="secondary" aria-label={undoRemoveLabel(position)} disabled={disabled || blocked} {...(blocked ? { 'aria-describedby': PHONES_LIMIT_ID } : {})} onClick={onUndo}>
        <Icon icon={Undo2} />
        {UNDO}
      </Button>
    </li>
  );
}

export function CustomerPhoneEditor({ entries, messages, warnings, disabled = false, onChange, onBlur, onAdd, onRemove, onUndo }: CustomerPhoneEditorProps) {
  const blocked = addPhoneBlockedMessage(entries);
  const listError = messages[PHONES_KEY];
  return (
    <div className="flex flex-col gap-s-3">
      {entries.length === 0 ? <p className="text-ink-2">{NO_PHONES_YET}</p> : null}
      {entries.length === 0 ? null : (
        <ul className="flex flex-col gap-s-3">
          {entries.map((entry, index) => {
            const position = index + 1;
            if (entry.removed) return <RemovedRow key={entry.key} entry={entry} position={position} disabled={disabled} blocked={blocked !== null} onUndo={() => onUndo(entry.key)} />;
            const error = messages[phoneKey(entry.key)];
            const warning = warnings[phoneKey(entry.key)];
            return (
              <li key={entry.key} data-phone-row={entry.key} className="flex items-end gap-s-2">
                <div className="min-w-0 flex-1">
                  <FormField
                    id={phoneInputId(entry.key)}
                    label={phoneLabel(position)}
                    tag={entry.saved ? undefined : <Badge tone="info" className="ml-s-2" aria-hidden="true">{NEW_BADGE}</Badge>}
                    {...(warning === undefined ? {} : { warning })}
                    {...(error === undefined ? {} : { error })}
                  >
                    {(control) => (
                      <Input
                        {...control}
                        type="tel"
                        inputMode="tel"
                        name={`phone-${position}`}
                        autoComplete="off"
                        readOnly={disabled}
                        value={entry.text}
                        onChange={(event) => onChange(entry.key, event.target.value)}
                        onBlur={() => onBlur(entry.key, position)}
                      />
                    )}
                  </FormField>
                </div>
                <Button type="button" variant="secondary" size="icon" aria-label={removePhoneLabel(position)} disabled={disabled} onClick={() => onRemove(entry.key)}>
                  <Icon icon={Trash2} />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {listError === undefined ? null : (
        <p role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">
          <Icon icon={CircleAlert} size="hint" className="mt-px shrink-0" />
          {listError}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-s-3">
        <Button
          id={ADD_PHONE_ID}
          type="button"
          variant="secondary"
          disabled={disabled || blocked !== null}
          {...(blocked === null ? {} : { 'aria-describedby': PHONES_LIMIT_ID })}
          // A mouse press must not take focus from the row being typed in: that blur can show the row's message or take a notice away, the button moves before it is released, and the click is lost (ux-spec 0.49). The new row takes focus itself.
          onMouseDown={(event) => event.preventDefault()}
          onClick={onAdd}
        >
          <Icon icon={Plus} />
          {ADD_PHONE}
        </Button>
        {blocked === null ? null : (
          <span id={PHONES_LIMIT_ID} className="text-label text-ink-2">
            {blocked}
          </span>
        )}
      </div>
    </div>
  );
}
