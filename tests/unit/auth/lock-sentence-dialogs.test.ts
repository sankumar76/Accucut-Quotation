import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { cancelLockedMessage } from '@/components/features/estimate-cancel/cancel-texts';
import { removeLockedMessage } from '@/components/features/estimate-remove-price/remove-texts';
import { stepUpLockedLine as formulaLockedLine } from '@/components/features/config/formula-editor-texts';
import { LOCKED_PASSWORD as importLockedMessage } from '@/components/features/masters/customer-import-confirm-texts';
import { handOverLockedMessage } from '@/components/features/users/hand-over-texts';
import { STEP_UP_LOCKED_MESSAGE, STEP_UP_SHARED_LOCK_SENTENCE, withSharedLockSentence } from '@/lib/auth/step-up';
import { stepUpLockedLine as revertLockedLine } from '@/lib/config/checkpoint';
import { stepUpLockedLine as fieldDeleteLockedLine } from '@/lib/config/field-delete-words';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-9 (AC-CR3-37; ux-spec 0.87 and 0.88 item 12; NFR-004): every password dialog that says the checks are paused ends with the one shared sentence, in the words the mock-ups draw. The lock itself and
 * the server's own sentence are not changed (`step-up-words.test.ts`). The dialogs of SCR-21 that this story adds (Delete) are in `tests/unit/config-checkpoints-delete-screen.test.ts`. The words are written out here from the
 * spec, not imported, so a changed sentence fails a test.
 */

const SERVER = 'Too many wrong passwords. Try again in 15 minutes.';
const SHARED = 'Other actions that ask for your password are paused for that time too.';

describe('the shared sentence on every password dialog that says the checks are paused (AC-C37-9)', () => {
  it.each([
    ['SCR-18 (formula save)', formulaLockedLine, `${SERVER} Your formula is kept. ${SHARED}`],
    ['SCR-20 (field delete)', fieldDeleteLockedLine, `${SERVER} The field was not deleted. ${SHARED}`],
    ['SCR-21 (revert and its undo; the words of the approved mock-up and of ux-spec 0.88 item 3)', revertLockedLine, `${SERVER} The state is unchanged. ${SHARED}`],
    ['SCR-06 Cancel approval', cancelLockedMessage, `${SERVER} The approval was not cancelled. ${SHARED}`],
    ['SCR-06 Remove price', removeLockedMessage, `${SERVER} The price was not removed. ${SHARED}`],
    ['SCR-14 Admin hand-over', handOverLockedMessage, `${SERVER} The Admin role was not handed over. ${SHARED}`],
  ])('%s says the server\'s sentence, what was not done, and the shared sentence last', (_dialog, line, expected) => {
    expect(STEP_UP_LOCKED_MESSAGE).toBe(SERVER);
    expect(STEP_UP_SHARED_LOCK_SENTENCE).toBe(SHARED);
    expect(line(STEP_UP_LOCKED_MESSAGE)).toBe(expected);
  });

  // DEF-241 (AQP-686): the customer import's Confirm (SCR-28) says the checks are paused too, so it ends with the shared sentence like the nine actions above. Its line is a constant, built from the server's sentence.
  it('SCR-28 customer import Confirm says the server\'s sentence and the shared sentence last (DEF-241)', () => {
    expect(importLockedMessage).toBe(`${SERVER} ${SHARED}`);
    expect(importLockedMessage).toBe(withSharedLockSentence(STEP_UP_LOCKED_MESSAGE));
  });

  it.each([
    ['src/components/features/estimate-cancel/cancel-dialog.tsx', 'cancelLockedMessage(outcome.title)'],
    ['src/components/features/estimate-remove-price/remove-dialog.tsx', 'removeLockedMessage(outcome.title)'],
    ['src/components/features/users/hand-over-dialog.tsx', 'handOverLockedMessage(outcome.title)'],
  ])('%s shows the lock in the words above, not the server\'s sentence alone', (file, call) => {
    expect(readFileSync(file, 'utf8')).toContain(call);
  });
});
