import { afterEach, describe, expect, it, vi } from 'vitest';

import { APPROVED_NOTICE_ID } from '@/components/features/estimate-approve/approve-ids';
import { IGNORED_NOTICE_ID } from '@/components/features/estimate-ignore/ignore-ids';
import { QUOTED_NOTICE_ID } from '@/components/features/estimate-quote/mark-quoted-ids';
import { CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID } from '@/components/features/estimate-unlock/unlock-ids';
import { REDRAW_NOTICE_IDS, focusTargetAfterRemoval, sendBackFocusTarget } from '@/components/shared/redraw-focus';

/**
 * DEF-168 (AQP-534, WCAG 2.2 SC 2.4.3): where keyboard focus goes when the Send back button leaves the page, whatever the redraw drew. The rule is the ux-expert's: the FIRST element that exists, in this order:
 * Ignored, Quoted, Approved, "The total is cleared ...", Unlocked, and then the page's `h1`. The lookup is written here without a browser: a stand-in document holds the ids that "are drawn". The behaviour in a browser
 * (the dialog, the redraw, the first Tab press, the lost answer) is `tests/e2e/estimate-send-back.spec.ts`. Every name is invented.
 */

const HEADING = { tag: 'h1' };

/** A stand-in for `document`: `getElementById` finds the ids that are drawn, and `querySelector('h1')` finds the heading when there is one. */
function drawn(ids: readonly string[], heading: object | null = HEADING): void {
  vi.stubGlobal('document', {
    getElementById: (id: string) => (ids.includes(id) ? { id } : null),
    querySelector: (selector: string) => (selector === 'h1' ? heading : null),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('the ids of the notices', () => {
  it('holds the literals of the lookup equal to the constants of the folders that own them, in the order of the rule', () => {
    expect(REDRAW_NOTICE_IDS).toEqual([IGNORED_NOTICE_ID, QUOTED_NOTICE_ID, APPROVED_NOTICE_ID, CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID]);
  });

  it('names the new notice of cleared figures, and the five of the rule are five different places', () => {
    expect(CLEARED_NOTICE_ID).toBe('review-cleared-notice');
    expect(new Set([IGNORED_NOTICE_ID, QUOTED_NOTICE_ID, APPROVED_NOTICE_ID, CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID]).size).toBe(5);
  });
});

describe('sendBackFocusTarget: the first notice that exists, then the heading', () => {
  const ORDER = [IGNORED_NOTICE_ID, QUOTED_NOTICE_ID, APPROVED_NOTICE_ID, CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID];

  it('with every notice drawn, goes to the Ignored notice', () => {
    drawn(ORDER);
    expect(sendBackFocusTarget()).toEqual({ id: IGNORED_NOTICE_ID });
  });

  it('goes down the rule one notice at a time as the ones above are not drawn', () => {
    for (let first = 0; first < ORDER.length; first += 1) {
      drawn(ORDER.slice(first));
      expect(sendBackFocusTarget(), ORDER[first]).toEqual({ id: ORDER[first] });
    }
  });

  it('with no notice drawn, goes to the page heading', () => {
    drawn([]);
    expect(sendBackFocusTarget()).toBe(HEADING);
  });

  it('prefers the cleared notice to the unlocked one (approved, unlocked, prepared again, then sent back)', () => {
    drawn([UNLOCKED_NOTICE_ID, CLEARED_NOTICE_ID]);
    expect(sendBackFocusTarget()).toEqual({ id: CLEARED_NOTICE_ID });
  });

  it('prefers an Approved notice (approved in another window) to the cleared one', () => {
    drawn([APPROVED_NOTICE_ID, CLEARED_NOTICE_ID]);
    expect(sendBackFocusTarget()).toEqual({ id: APPROVED_NOTICE_ID });
  });

  it('is null, and never the button, when not even a heading is drawn', () => {
    drawn([], null);
    expect(sendBackFocusTarget()).toBeNull();
  });
});

describe('focusTargetAfterRemoval (DEF-171): the own target if drawn, else the order, else the heading', () => {
  it('goes to the own target even when a notice of the order is drawn above it in the rule', () => {
    drawn(['review-cancelled-notice', IGNORED_NOTICE_ID]);
    expect(focusTargetAfterRemoval('review-cancelled-notice')).toEqual({ id: 'review-cancelled-notice' });
  });

  it('goes down the order when the own target is not drawn', () => {
    drawn([APPROVED_NOTICE_ID, UNLOCKED_NOTICE_ID]);
    expect(focusTargetAfterRemoval('review-cancelled-notice')).toEqual({ id: APPROVED_NOTICE_ID });
  });

  it('goes to the heading when neither is drawn', () => {
    drawn([]);
    expect(focusTargetAfterRemoval('review-cancelled-notice')).toBe(HEADING);
  });
});
