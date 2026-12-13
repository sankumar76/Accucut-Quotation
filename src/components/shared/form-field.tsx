import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';

import { FIELD_BOX, HINT_TEXT } from './form-layout';
import { Icon } from './icon';

/** What the control must receive so the label, hint and error are tied to it for assistive technology. */
export interface FieldControlProps {
  readonly id: string;
  readonly 'aria-describedby': string | undefined;
  readonly 'aria-invalid': true | undefined;
}

export interface FormFieldProps {
  /** Unique on the page; the control gets it as its `id`. */
  readonly id: string;
  readonly label: string;
  /** Shown beside the label, for example a column tag. */
  readonly tag?: ReactNode;
  /** The tag comes before the label (the estimate form's column letter, which a screen reader then reads first: "Excel column J, Length"). Default: after. */
  readonly tagFirst?: boolean;
  readonly hint?: string;
  /** The label is read by assistive technology but not drawn: for a field in a table cell, where the column heading and the row name say what it is. */
  readonly labelHidden?: boolean;
  /** A warning (CR-04): amber text with an alert icon in the hint slot. It never blocks a save and does not set `aria-invalid`; an error, when there is one, replaces it. */
  readonly warning?: string;
  /** The error message. Its presence sets `aria-invalid` on the control and shows the icon and the text. */
  readonly error?: string;
  readonly children: (control: FieldControlProps) => ReactNode;
}

/**
 * One label above each field, the hint below it in label size, then the error in the error red with an
 * alert icon (UX spec section 6.0 "Forms"). The control is created by the caller from the props this passes
 * in, so `aria-describedby` and `aria-invalid` are always wired.
 */
export function FormField({ id, label, tag, tagFirst = false, hint, labelHidden = false, warning, error, children }: FormFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const warningId = `${id}-warning`;
  const shownWarning = error === undefined ? warning : undefined;
  const describedBy = [hint === undefined ? undefined : hintId, shownWarning === undefined ? undefined : warningId, error === undefined ? undefined : errorId]
    .filter((value): value is string => value !== undefined)
    .join(' ');

  return (
    <div className={FIELD_BOX}>
      <Label htmlFor={id} className={labelHidden ? 'sr-only' : undefined}>
        {tagFirst ? tag : null}
        {tagFirst && tag !== undefined ? ' ' : null}
        {label}
        {tagFirst ? null : tag}
      </Label>
      {children({
        id,
        'aria-describedby': describedBy === '' ? undefined : describedBy,
        'aria-invalid': error === undefined ? undefined : true,
      })}
      {hint === undefined ? null : (
        <p id={hintId} className={HINT_TEXT}>
          {hint}
        </p>
      )}
      {shownWarning === undefined ? null : (
        <p id={warningId} className="flex items-start gap-s-1 text-label font-semibold text-accent-ink">
          <Icon icon={TriangleAlert} size="hint" className="mt-px shrink-0" />
          {shownWarning}
        </p>
      )}
      {error === undefined ? null : (
        <p id={errorId} className="flex items-start gap-s-1 text-label font-semibold text-danger">
          <Icon icon={CircleAlert} size="hint" className="mt-px shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
