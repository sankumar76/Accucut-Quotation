import { describe, expect, it } from 'vitest';

import { CALCULATE_FAILED } from '@/components/features/estimate-review/review-texts';

/**
 * DEF-232 (D-2, DL-844 (6), ruling A2.12 item 2; ux-spec SCR-06 "Error", version 0.30): the sentence under a failed Recalculate is the spec's. The press is a write, so something may have been saved and "Nothing was changed" can be false
 * (ux-spec section 6.0 forbids it). The words are written out here from the spec, not copied from the product, so a changed sentence fails a test. Every name is invented.
 */
describe('the failed-Recalculate sentence (D-2)', () => {
  it('is the spec\'s sentence, word for word', () => {
    expect(CALCULATE_FAILED).toBe('We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to.');
  });

  it('does not say that nothing was changed, and does not offer a reference', () => {
    expect(CALCULATE_FAILED).not.toContain('Nothing was changed');
    expect(CALCULATE_FAILED).not.toMatch(/reference/i);
  });
});
