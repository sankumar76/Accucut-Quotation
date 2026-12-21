import { describe, expect, it } from 'vitest';

import { PREVIEW_NOT_AVAILABLE as EDITOR_PREVIEW_NOT_AVAILABLE } from '@/components/features/config/formula-editor-texts';
import { NOT_AVAILABLE as COST_DETAILS_NOT_AVAILABLE } from '@/components/features/cost-details/cost-details-texts';
import { NOT_AVAILABLE as REVIEW_NOT_AVAILABLE } from '@/components/features/estimate-review/review-texts';
import { PREVIEW_NOT_AVAILABLE as LIBRARY_PREVIEW_NOT_AVAILABLE } from '@/lib/config/formula-preview';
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

// UX ruling of 20 Dec 2026, 17.2 and B5 (DL-926 (3)): the fourth and fifth copies of the word are the Admin's formula preview. The editor's text (a client module that may not import the server library) and the library's answer (which may not
// import the screens' texts) are two constants; this pin says both are the same word as the three above.
describe('PREVIEW_NOT_AVAILABLE: the word of the Admin\'s formula preview, in the editor\'s texts and in the library', () => {
  it('is "Not available" in both places, and equal to the word of the review, the cost details and the worked lines', () => {
    expect(EDITOR_PREVIEW_NOT_AVAILABLE).toBe('Not available');
    expect(LIBRARY_PREVIEW_NOT_AVAILABLE).toBe('Not available');
    expect(EDITOR_PREVIEW_NOT_AVAILABLE).toBe(LIBRARY_PREVIEW_NOT_AVAILABLE);
    for (const other of [REVIEW_NOT_AVAILABLE, COST_DETAILS_NOT_AVAILABLE, WORKING_NOT_AVAILABLE]) {
      expect(EDITOR_PREVIEW_NOT_AVAILABLE).toBe(other);
      expect(LIBRARY_PREVIEW_NOT_AVAILABLE).toBe(other);
    }
  });
});
