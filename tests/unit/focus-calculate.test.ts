import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CALCULATE_BUTTON_ID, focusCalculate } from '@/components/features/estimate-workspace/calculate-button';
import { REVIEW_CALCULATE_ID } from '@/components/features/estimate-review/review-ids';

/**
 * DEF-167 (AQP-533; DEF-131 check ED-6): Enter on the last field of a part form moves focus to the page's Calculate button and never presses it. The Engineer's button is `#calculate-button`; the Lead's and
 * the Admin's is `#review-calculate`, and the form is told which one through `PartReview.calculateId`. The document is a stand-in with the one method the helper uses, so the test runs with no browser; the
 * browser path on the Lead's page is `tests/e2e/estimate-review.spec.ts` (ED-6) and on the Engineer's `tests/e2e/estimate-form-sections.spec.ts` (AC-6). The scans below pin the wiring of that name
 * from the review's own constant to the form's key handler, so a page that builds the form's review look without it does not compile, and one that hands another id fails here. Every name is invented.
 */

interface FakeButton {
  focus: () => void;
  matches: (selector: string) => boolean;
}

let focused: string[] = [];
let looked: string[] = [];
let present: Readonly<Record<string, FakeButton>> = {};

const button = (name: string, disabled = false): FakeButton => ({
  focus: () => focused.push(name),
  matches: (selector) => disabled && selector === ':disabled',
});

beforeEach(() => {
  focused = [];
  looked = [];
  present = {};
  vi.stubGlobal('document', {
    getElementById: (id: string) => {
      looked.push(id);
      return present[id] ?? null;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('focusCalculate', () => {
  it('looks for the Engineer\'s button when no id is given, focuses it and says so', () => {
    present = { [CALCULATE_BUTTON_ID]: button('engineer') };
    expect(focusCalculate()).toBe(true);
    expect(looked).toEqual(['calculate-button']);
    expect(focused).toEqual(['engineer']);
  });

  it('ED-6, DEF-167: on the review it looks for the Lead\'s Recalculate button by the id it was given and never for the Engineer\'s', () => {
    present = { [REVIEW_CALCULATE_ID]: button('lead') };
    expect(focusCalculate(REVIEW_CALCULATE_ID)).toBe(true);
    expect(looked).toEqual(['review-calculate']);
    expect(focused).toEqual(['lead']);
  });

  it('takes the button of the id it was given and leaves another page\'s button alone', () => {
    present = { [CALCULATE_BUTTON_ID]: button('engineer'), [REVIEW_CALCULATE_ID]: button('lead') };
    expect(focusCalculate(REVIEW_CALCULATE_ID)).toBe(true);
    expect(focused).toEqual(['lead']);
  });

  it('answers false and focuses nothing when the button is not there (the caller then keeps its own fallback)', () => {
    expect(focusCalculate(REVIEW_CALCULATE_ID)).toBe(false);
    expect(focusCalculate()).toBe(false);
    expect(focused).toEqual([]);
  });

  it('answers false and focuses nothing when the button is disabled', () => {
    present = { [REVIEW_CALCULATE_ID]: button('lead', true) };
    expect(focusCalculate(REVIEW_CALCULATE_ID)).toBe(false);
    expect(focused).toEqual([]);
  });
});

describe('the name of the Lead\'s button, from the review to the form (DEF-167)', () => {
  const read = (path: string): string => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');
  const FIELDS = read('src/components/features/estimate-workspace/part-fields.tsx');
  const PAGE_BUILDER = read('src/components/features/estimate-review/estimate-review.tsx');
  const ISLAND_BUILDER = read('src/components/features/estimate-review-edit/review-tree-editor.tsx');
  const ACTIONS = read('src/components/features/estimate-review/review-actions.tsx');

  it('is "review-calculate", and the Recalculate button is drawn with that constant', () => {
    expect(REVIEW_CALCULATE_ID).toBe('review-calculate');
    expect(ACTIONS).toMatch(/<RecalculateButton\s+id=\{REVIEW_CALCULATE_ID\}/);
  });

  it('is handed to the form by the page (the read-only and the Approved or Quoted block) and by the editing island', () => {
    expect(PAGE_BUILDER).toMatch(/calculateId: REVIEW_CALCULATE_ID,/);
    expect(ISLAND_BUILDER).toMatch(/calculateId: REVIEW_CALCULATE_ID,/);
  });

  it('is what the form\'s Enter handler moves focus to on the last field, and the Engineer\'s form (no review look) keeps the bar\'s button', () => {
    expect(FIELDS).toMatch(/moveOnEnter\(event, titleElement\(\), review\?\.calculateId\)/);
    expect(FIELDS).toMatch(/if \(!focusCalculate\(calculateId\)\) title\?\.focus\(\);/);
    // The Engineer's `review` is undefined, so `focusCalculate(undefined)` takes its default: the Engineer's button.
    present = { [CALCULATE_BUTTON_ID]: button('engineer') };
    expect(focusCalculate(undefined)).toBe(true);
    expect(focused).toEqual(['engineer']);
  });
});
