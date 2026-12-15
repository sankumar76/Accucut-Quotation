import type { ReactNode } from 'react';

import { CUSTOMER_ACTIONS_LABEL } from './customer-record-texts';

export interface CustomerActionBarProps {
  /** The status line at the left: what the form is, drawn as text and not announced on every keystroke. */
  readonly status: string;
  /** Cancel (a button or a link) and the submit button. */
  readonly children: ReactNode;
}

/**
 * The action bar of the customer form, shared by the edit page and the New customer page (SCR-27, ux-spec 0.49): the status text, Cancel and the primary button, sticky at the bottom of the window so
 * a message that appears above never moves it. It is a measured bar (`data-sticky-bar`), so the page's `scroll-padding` keeps a focused field clear of it (WCAG 2.4.11).
 *
 * A mouse press on a button takes focus from the field being typed in, and that blur shows the field's format message and moves the content below it; with the bar in the flow the button was no longer
 * under the pointer when it was released, and the click was lost. The bar ignores the press that would move focus (`preventDefault` on `mousedown`): the field keeps focus, nothing moves, the click arrives,
 * and the submit checks every field at once. Keyboard, touch and screen readers are unchanged; a button still takes focus from the keyboard.
 */
export function CustomerActionBar({ status, children }: CustomerActionBarProps) {
  return (
    <div role="region" aria-label={CUSTOMER_ACTIONS_LABEL} data-sticky-bar="bottom" className="sticky bottom-0 z-(--z-bar) flex flex-wrap items-center justify-between gap-s-3 border-t border-border bg-surface p-s-3">
      <p className="text-ink-2" aria-live="off">
        {status}
      </p>
      <div className="flex flex-wrap gap-s-2 max-sm:w-full max-sm:[&>*]:flex-1" onMouseDown={(event) => event.preventDefault()}>
        {children}
      </div>
    </div>
  );
}
