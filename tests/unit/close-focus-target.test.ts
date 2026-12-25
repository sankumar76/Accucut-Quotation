import { describe, expect, it } from 'vitest';

import { closeFocusTarget } from '@/components/features/estimate-workspace/close-focus-target';

/**
 * DEF-240 (AQP-684): below 768 px, once a row of the review's tree has been chosen, the closing drawer's `onCloseAutoFocus` gives the focus back to the "Parts tree" button only when the focus is LOST. The row
 * arriving (a client navigation) may already have put the form's title in focus before that handler runs; the handler used to take the focus to the button unconditionally and the title was left without it for good.
 * The browser's order of the drawer's removal, the row's arrival and the handler's timer is not forced by any test; this holds the rule that makes every order end with the title in focus. Elements are plain objects
 * here: no document is needed.
 */

const BODY = { closest: () => null };

/** An element: `inside` names the landmark it sits in, as `closest` would answer. */
function element(inside: 'dialog' | null = null) {
  return { closest: (selector: string) => (inside !== null && selector === `[role="${inside}"]` ? {} : null) };
}

describe('closeFocusTarget (DEF-240): where the closing drawer sends the focus', () => {
  it('the focus is lost (nothing has it): the button takes it', () => {
    expect(closeFocusTarget(null, BODY)).toBe('button');
  });

  it('the focus is on the page itself (the body): the button takes it', () => {
    expect(closeFocusTarget(BODY, BODY)).toBe('button');
  });

  it('the focus is still inside a dialog (the drawer that is closing): the button takes it', () => {
    expect(closeFocusTarget(element('dialog'), BODY)).toBe('button');
  });

  it.each(['the form title (the row arrived first)', 'a field the person moved on to', 'the "Parts tree" button itself'])('%s already has the focus: it is kept, not taken to the button', () => {
    expect(closeFocusTarget(element(), BODY)).toBe('keep');
  });

  it('an element in some other landmark than a dialog is kept', () => {
    const inMenu = { closest: (selector: string) => (selector === '[role="menu"]' ? {} : null) };
    expect(closeFocusTarget(inMenu, BODY)).toBe('keep');
  });
});
