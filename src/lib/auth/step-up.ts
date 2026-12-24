import { BLOCK_MINUTES } from './change-password';

/**
 * The words of the step-up check (STORY-06.14, ADR-009; SCR-18's password dialog and every protected action use them), written once so the
 * server's problem body and the dialogs say the same sentence. One sentence for every wrong case: it never says whether the password was
 * empty, too long, someone else's or just mistyped. Pure, so a page may import it.
 */

export const STEP_UP_FAILED_MESSAGE = 'That password is not correct.';
export const STEP_UP_LOCKED_MESSAGE = `Too many wrong passwords. Try again in ${BLOCK_MINUTES} minutes.`;

/**
 * The sentence every password dialog adds when it tells the person that password checks are paused (CR-03, AQP-675, AC-CR3-37; DL-955 (3)). One lock, on the `stepup` key, is shared by every action that asks for the
 * password (formula save, field delete, a revert and its undo, a delete, a restore and a permanent delete, and the three actions of the estimate and user screens: Cancel approval, Remove price and the Admin hand-over; NFR-004), so a
 * pause started on one action pauses the others. SCR-18, SCR-20, every SCR-21 dialog, and the SCR-06 and SCR-14 dialogs of those three actions use this one text; a dialog that is added later adds it with `withSharedLockSentence`.
 */
export const STEP_UP_SHARED_LOCK_SENTENCE = 'Other actions that ask for your password are paused for that time too.';

/** What a dialog says about a lock, with the shared sentence last. A line that already ends with it is returned as it is. */
export function withSharedLockSentence(line: string): string {
  return line.endsWith(STEP_UP_SHARED_LOCK_SENTENCE) ? line : `${line} ${STEP_UP_SHARED_LOCK_SENTENCE}`;
}
