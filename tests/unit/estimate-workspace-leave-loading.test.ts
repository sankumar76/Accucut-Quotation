import { describe, expect, it } from 'vitest';

import { LEAVE_FIRST_LOAD_MESSAGE } from '@/components/features/estimate-workspace/estimate-texts';
import { LEAVE_BODY, LEAVE_TITLE } from '@/components/features/estimate-workspace/save-texts';

/**
 * DEF-178 (AQP-544; DL-555 (A)): while the leave guard's code is not here, the page asks with the browser's own `confirm`. Its words are the leave dialog's, held here so the two never differ: `save-texts.ts` holds the
 * words of every save control and is not imported into this page's first load (NFR-009), so the page keeps its own copy. The question itself is held by `tests/unit/first-load-leave.test.ts`, and in a browser by
 * `tests/e2e/estimate-leave-loading.spec.ts`.
 */

describe('DEF-178 (A): the words of the first-load confirm', () => {
  it('are the title and the body of the leave dialog, so the two never differ', () => {
    expect(LEAVE_FIRST_LOAD_MESSAGE).toBe(`${LEAVE_TITLE}\n\n${LEAVE_BODY}`);
  });
});
