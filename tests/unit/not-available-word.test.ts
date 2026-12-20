import { describe, expect, it } from 'vitest';

import { NOT_AVAILABLE as COST_DETAILS_NOT_AVAILABLE } from '@/components/features/cost-details/cost-details-texts';
import { NOT_AVAILABLE as REVIEW_NOT_AVAILABLE } from '@/components/features/estimate-review/review-texts';

/**
 * UX ruling of 20 Dec 2026, section 12.1 (DL-915, DL-916): one word, "Not available", stands where a figure cannot be worked out (a `null`, never a real 0). It is written in two places, because the cost-details screen may not import
 * the review's texts (`cost-details-architecture.test.ts`), and this one pin says the two are the same word.
 */
describe('NOT_AVAILABLE: the word for a figure that cannot be worked out', () => {
  it('is "Not available" in the review\'s texts and in the cost details\' texts, and the two are equal', () => {
    expect(REVIEW_NOT_AVAILABLE).toBe('Not available');
    expect(COST_DETAILS_NOT_AVAILABLE).toBe('Not available');
    expect(COST_DETAILS_NOT_AVAILABLE).toBe(REVIEW_NOT_AVAILABLE);
  });
});
