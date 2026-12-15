import type { ChangeEvent } from 'react';

import { FormField } from '@/components/shared/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RECORD_FIELDS, type RecordField, type RecordMessages, type RecordValues } from '@/lib/masters/customer-record-form';

import { RECORD_FIELD_IDS, RECORD_HINTS, RECORD_LABELS } from './customer-record-texts';

/**
 * The nine details of a customer as a form (SCR-27 "Fields"): one label above each field, the hint below it, then the warning (amber) and the error (red). Used by the New customer page and the edit mode of the
 * customer page, so the labels, ids and input kinds are written once. It holds no state. The new fields have **no `maxlength` attribute** (a value too long shows its message and is never cut, as in the import);
 * the Short name has none either, as built (its message says "under 10 characters"). No field is auto-completed: these are other people's details.
 */

export interface CustomerRecordFieldsProps {
  readonly values: RecordValues;
  readonly messages: RecordMessages;
  readonly warnings: Readonly<Record<string, string>>;
  readonly disabled?: boolean;
  readonly onChange: (field: RecordField, value: string) => void;
  readonly onBlur: (field: RecordField) => void;
}

/** The fields that need a keyboard of their own on a phone. */
const INPUT_KINDS: Readonly<Partial<Record<RecordField, { readonly type?: 'email'; readonly inputMode?: 'email' | 'numeric' }>>> = {
  email: { type: 'email', inputMode: 'email' },
};

export function CustomerRecordFields({ values, messages, warnings, disabled = false, onChange, onBlur }: CustomerRecordFieldsProps) {
  return (
    <>
      {RECORD_FIELDS.map((field) => {
        const error = messages[field];
        const warning = warnings[field];
        const hint = RECORD_HINTS[field];
        const props = {
          id: RECORD_FIELD_IDS[field],
          label: RECORD_LABELS[field],
          ...(hint === undefined ? {} : { hint }),
          ...(warning === undefined ? {} : { warning }),
          ...(error === undefined ? {} : { error }),
        };
        return (
          <div key={field} className={field === 'address' ? 'md:col-span-2 xl:col-span-3' : undefined}>
            <FormField {...props}>
              {(control) =>
                field === 'address' ? (
                  <Textarea
                    {...control}
                    name={field}
                    rows={3}
                    autoComplete="off"
                    readOnly={disabled}
                    value={values[field]}
                    onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(field, event.target.value)}
                    onBlur={() => onBlur(field)}
                  />
                ) : (
                  <Input
                    {...control}
                    {...INPUT_KINDS[field]}
                    name={field}
                    autoComplete="off"
                    required={field === 'name' || field === 'shortName'}
                    readOnly={disabled}
                    value={values[field]}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(field, event.target.value)}
                    onBlur={() => onBlur(field)}
                  />
                )
              }
            </FormField>
          </div>
        );
      })}
    </>
  );
}
