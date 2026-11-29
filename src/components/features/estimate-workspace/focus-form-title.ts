import { PART_FORM_ATTRIBUTE, PART_FORM_TITLE_ID } from './field-ids';

/**
 * The title focus of a tap on a row in the phone drawer (AQP-490, AQP-509), in a module of its own that only `parts-tree-drawer.tsx` reads: the drawer is fetched on the first press of "Parts tree" and the focus is asked for
 * only after it has closed, so this code is not in the first load of `/estimates/[code]` (NFR-009, DL-503). It is the same code that was in `focus-field.ts`, called at the same moment.
 */

/**
 * Where the focus is when the person has already moved on from a tap on a row: in the drawer opened again, in a menu or in a dialog that is OPEN (`data-state="open"`). The drawer that the tap is closing is still a dialog
 * for a moment, with `data-state="closed"`, and the focus may still be in it: that is not moving on, and the title takes the focus.
 */
const MOVED_ON_SELECTOR = '[role="menu"][data-state="open"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';

/** What ends the wait of the open that is pending: it stops watching the page and the focus. At most one open is pending. */
let pendingTitleFocus: (() => void) | null = null;

/** Lets go of the title focus that is waiting for a form (the tree is leaving the page, or another open replaces it). Does nothing when none is waiting. */
export function cancelPendingTitleFocus(): void {
  pendingTitleFocus?.();
}

/**
 * A tap on a row in the phone drawer opens its form (AQP-490, DEF-133; UX ruling 2026-11-26 item 3 point 7: "tapping the row closes the drawer and shows the form"): the form's title, not a field, takes the focus once that part's
 * form is on the page. A field would put a finger's keyboard on the screen before the person has chosen to type; the title (`tabindex="-1"`) tells a screen reader which part it is (WCAG 2.4.3) and leaves Tab to go to the first
 * field. Looked for inside the form of this part (`data-part-id`), as `focusFieldWhenPresent` does.
 *
 * It is driven by the page, not by the clock (AQP-509, DEF-153): when the title is not there yet, it waits for a change of the page and looks again, with **no time after which it lets go**, because how long the part's read takes is not
 * known (7 to 10 s were seen) and a title that comes late must still get the focus (the DL-489 lesson: a timer that gives up is a way to lose the thing it was for). What ends the wait: the title took the focus; the focus is, or
 * goes, in a menu or a dialog that is open, or anywhere else (the person moved on, so the title is not taken from them, and a menu is not closed under their click, run 45945851576, `estimate-tree-names.spec.ts` NAME-1, phone);
 * another open replaces this one; or the tree leaves the page (`cancelPendingTitleFocus`).
 */
export function focusFormTitleWhenPresent(partId: string): void {
  cancelPendingTitleFocus();
  const titleSelector = `[${PART_FORM_ATTRIBUTE}][data-part-id="${CSS.escape(partId)}"] #${PART_FORM_TITLE_ID}`;
  /** True when the wait is over: the title was focused, or the person is somewhere that is not to be taken from. */
  const look = (): boolean => {
    const layer = document.activeElement?.closest(MOVED_ON_SELECTOR);
    if (layer !== null && layer !== undefined) return true;
    const title = document.querySelector<HTMLElement>(titleSelector);
    if (title === null) return false;
    title.focus();
    return true;
  };
  if (look()) return;
  const observer = new MutationObserver(() => {
    if (look()) stop();
  });
  // A focus event reaching the document after the press is the person's: another field or control took the focus, so the title is no longer wanted.
  const moved = (): void => stop();
  function stop(): void {
    observer.disconnect();
    document.removeEventListener('focusin', moved, true);
    if (pendingTitleFocus === stop) pendingTitleFocus = null;
  }
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('focusin', moved, true);
  pendingTitleFocus = stop;
}
