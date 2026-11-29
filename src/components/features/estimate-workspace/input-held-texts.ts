/**
 * The words of the leave guard's hold on the form's fields (DL-488, DL-489). They are in their own file, read only by `part-fields.tsx` (which is fetched after the page is up), and not in `estimate-texts.ts`, which the
 * first load of `/estimates/[code]` carries whole (NFR-009, DL-496): a word in that file is paid for by every first load, whether or not a row is ever held.
 */
/** The one polite line said when the form's fields have been held for 300 ms or more while the row is opened (DL-488 (iv); UX ruling leave-guard-slow-row-notice R1): nothing is said for a shorter hold, and nothing on release. */
export const INPUT_HELD_LINE = 'Opening the row. You can type again in a moment.';

/** What the same live line says from 5 s on, in place of the one above (UX ruling R1): the sentence of the notice, and the way out. */
export const INPUT_STUCK_LINE = 'This row is taking a while to open. Press Reload the page to try again.';

/** The notice when a row write has been owed for 5 s or more, and its one button (DL-489): the fields stay held, and the button loads the current address again. */
export const INPUT_STUCK_SENTENCE = 'This row is taking a while to open.';
export const INPUT_STUCK_BUTTON = 'Reload the page';
