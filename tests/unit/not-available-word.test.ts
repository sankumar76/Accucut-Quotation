import { describe, expect, it } from 'vitest';

import { NOT_AVAILABLE as COST_DETAILS_NOT_AVAILABLE } from '@/components/features/cost-details/cost-details-texts';
import { NOT_AVAILABLE as REVIEW_NOT_AVAILABLE } from '@/components/features/estimate-review/review-texts';
import { WORKING_NOT_AVAILABLE } from '@/lib/estimate/cost-working';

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

// UX ruling of 20 Dec 2026, 15.9.2 (DL-921 E2): the third copy of the word is the one a worked line prints for an operand with no value; `lib` may not import the screens' texts, so this pin says it is the same word.
describe('WORKING_NOT_AVAILABLE: the word a worked line prints for an operand with no value', () => {
  it('is "Not available", and equal to the word of the review and of the cost details', () => {
    expect(WORKING_NOT_AVAILABLE).toBe('Not available');
    expect(WORKING_NOT_AVAILABLE).toBe(REVIEW_NOT_AVAILABLE);
    expect(WORKING_NOT_AVAILABLE).toBe(COST_DETAILS_NOT_AVAILABLE);
  });
});
