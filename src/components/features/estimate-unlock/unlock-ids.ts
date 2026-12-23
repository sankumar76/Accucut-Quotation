/**
 * The ids of the unlock's places on SCR-06 and in SCR-09 (STORY-06.08), in a file of their own so the small client script of the Unlock button, the dialog (fetched on the first press) and the server component that
 * draws the notice share them without importing each other (a server file cannot read a value out of a client file). Pure constants, no import.
 */

/** The notice of an unlocked Draft ("Unlocked on ... by ..."): it holds focus when an unlock has just worked (`tabIndex` -1), so focus is not lost with the button that was pressed. */
export const UNLOCKED_NOTICE_ID = 'review-unlocked-notice';

/** The notice "The total is cleared because an input changed." of SCR-06 (DEF-168): it holds focus (`tabIndex` -1) when a send-back has just worked, and it is drawn whenever the figures are cleared. */
export const CLEARED_NOTICE_ID = 'review-cleared-notice';

/**
 * The notices a send-back can leave on the redrawn page, in the order the ux-expert gave (DEF-168): what is true now comes first (Ignored, Quoted, Approved, cleared, Unlocked). Written out here as literals, and not imported
 * from the folders that own them, so the Unlock button's script imports no other folder's ids; a unit test holds each one equal to its original.
 */
export const SEND_BACK_NOTICE_IDS: readonly string[] = ['review-ignored-notice', 'review-quoted-notice', 'review-approved-notice', CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID];

/** The reason field of the dialog, and the alert that stops the unlock (a deleted customer or material), which holds focus when it appears. */
export const UNLOCK_REASON_FIELD_ID = 'unlock-reason';
export const UNLOCK_BLOCKED_ALERT_ID = 'unlock-blocked-alert';
