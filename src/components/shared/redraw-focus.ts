/**
 * Where keyboard focus goes when an action button of SCR-06 leaves the page with the page being drawn again (WCAG 2.2 SC 2.4.3; DEF-168, DEF-170, DEF-171). The rule is the ux-expert's (UX spec SCR-06, "Focus after Unlock
 * and the other action buttons"): the button's own target if it is drawn; otherwise the first drawn of the notices that say what is true now, in a fixed order; otherwise the page heading. Never the page body, and never
 * the button, which the redraw takes away. Plain DOM reads and no import, so the buttons that share it add nothing to the page's first load (NFR-009).
 */

/**
 * The notices a redraw can leave on SCR-06, in the order the ux-expert gave (DEF-168): what is true now comes first (Ignored, Quoted, Approved, "total is cleared", Unlocked). Written out as literals, and not imported from the
 * folders that own them, so no button's script imports another folder's ids; `tests/unit/send-back-focus.test.ts` holds each one equal to its original.
 */
export const REDRAW_NOTICE_IDS: readonly string[] = ['review-ignored-notice', 'review-quoted-notice', 'review-approved-notice', 'review-cleared-notice', 'review-unlocked-notice'];

/** The first notice of the order that is drawn, else the page heading. */
export function sendBackFocusTarget(): HTMLElement | null {
  for (const id of REDRAW_NOTICE_IDS) {
    const notice = document.getElementById(id);
    if (notice !== null) return notice;
  }
  return document.querySelector<HTMLElement>('h1');
}

/** The place for focus when the button has gone: its own target (by id) if it is drawn, else the order, else the heading. */
export function focusTargetAfterRemoval(ownTargetId: string): HTMLElement | null {
  return document.getElementById(ownTargetId) ?? sendBackFocusTarget();
}
