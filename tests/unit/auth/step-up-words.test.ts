import { describe, expect, it } from 'vitest';

import { BLOCK_MINUTES } from '@/lib/auth/change-password';
import { STEP_UP_FAILED_MESSAGE, STEP_UP_LOCKED_MESSAGE, STEP_UP_SHARED_LOCK_SENTENCE, withSharedLockSentence } from '@/lib/auth/step-up';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-9 (AC-CR3-37; DL-955 (3); NFR-004): the lock after too many wrong passwords is shared by every action that asks for the password, and every dialog that says the checks are paused
 * adds one sentence that says so. The sentence is written once, here in `lib/auth/step-up.ts`, so SCR-18, SCR-20 and every SCR-21 dialog (this story's Delete, the revert's, Restore and Delete permanently) import the
 * same text. Wiring it into the dialogs is screen work; the lock itself is not changed, and `tests/integration/config/checkpoints-delete.test.ts` proves one lock refuses a second action with the same message and time.
 */

describe('the shared lock sentence (AC-C37-9)', () => {
  it('is the delivery lead\'s sentence, word for word', () => {
    expect(STEP_UP_SHARED_LOCK_SENTENCE).toBe('Other actions that ask for your password are paused for that time too.');
  });

  it('is added after what the dialog already says, with one space, and never twice', () => {
    const line = `${STEP_UP_LOCKED_MESSAGE} The checkpoint is still in the list.`;
    expect(withSharedLockSentence(line)).toBe(`${line} ${STEP_UP_SHARED_LOCK_SENTENCE}`);
    expect(withSharedLockSentence(withSharedLockSentence(line))).toBe(withSharedLockSentence(line));
  });

  it('gives the delivery lead\'s whole lock line for the Delete dialog', () => {
    expect(withSharedLockSentence(`${STEP_UP_LOCKED_MESSAGE} The checkpoint is still in the list.`)).toBe(
      'Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in the list. Other actions that ask for your password are paused for that time too.',
    );
  });

  it('changes neither the server\'s sentence for a lock nor the one for a wrong password (the lock itself is not changed)', () => {
    expect(STEP_UP_LOCKED_MESSAGE).toBe(`Too many wrong passwords. Try again in ${String(BLOCK_MINUTES)} minutes.`);
    expect(STEP_UP_LOCKED_MESSAGE).not.toContain(STEP_UP_SHARED_LOCK_SENTENCE);
    expect(STEP_UP_FAILED_MESSAGE).toBe('That password is not correct.');
  });
});
