import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ReviewActions, type ReviewActionsProps } from '@/components/features/estimate-review/review-actions';

/**
 * AQP-646 (DEF-219, conformance C-06): the action bar of SCR-06 is a sticky bar at the bottom of the window, as SCR-05's is (UX ruling scr06-tree-look-2026-12-16, Amendment 2, A2.2 to A2.7; ux-spec 0.68).
 * Rendered to markup with no browser: the heights (TL-15 to TL-17), the pinning (TL-21) and the focus (TL-19) are `tests/e2e/estimate-review-action-bar.spec.ts`. Every name is invented.
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }), usePathname: () => '/estimates/Q-2026-0318' }));

const GLOBALS_CSS = readFileSync(fileURLToPath(new URL('../../src/app/globals.css', import.meta.url)), 'utf8');

const DEFAULTS: ReviewActionsProps = {
  estimateId: '00000000-0000-4000-8000-000000000318',
  code: 'Q-2026-0318',
  state: 'none',
  status: 'DRAFT',
  approve: null,
  cancel: null,
  remove: null,
  ratesChanged: false,
  quote: null,
  ignore: true,
};

const APPROVE_OFFER: NonNullable<ReviewActionsProps['approve']> = {
  calculationId: '00000000-0000-4000-8000-0000000000c1',
  calculatedTotal: '12600.00',
  totalLetter: 'BL',
  customerName: 'Invented Customer',
  approvedLetter: 'BO',
  warningRows: [],
  ratesLine: null,
};

const bar = (overrides: Partial<ReviewActionsProps> = {}): string => renderToStaticMarkup(createElement(ReviewActions, { ...DEFAULTS, ...overrides }));

/** The words a sighted reader sees in the bar: the markup less every visually hidden element and every tag. */
const visibleText = (html: string): string[] =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<p[^>]*class="[^"]*\bsr-only\b[^"]*"[^>]*>[\s\S]*?<\/p>/g, '')
    .split(/<[^>]+>/)
    .map((piece) => piece.trim())
    .filter((piece) => piece !== '');

const NOT_CALCULATED_APPROVE = 'Calculate first. Approving is available once the figures have been calculated.';
const CLEARED_APPROVE = 'Recalculate first. Approving is available once the figures have been calculated again.';
const DRAFT_APPROVE = 'Recalculate first. Approving is available once this Draft has been calculated again.';
const DOWNLOAD_OFF = 'Calculate or Recalculate first. There is no file until a calculation is current.';

describe('AQP-646 (C-06): the bar is a measured sticky bar at the bottom', () => {
  it('TL-15: carries data-sticky-bar="bottom", the short bar class, and keeps its id, group role and label (the focus target and the name the tests find it by)', () => {
    const html = bar();
    const root = /<div[^>]*id="review-actions"[^>]*>/.exec(html)?.[0] ?? '';
    expect(root).toContain('data-sticky-bar="bottom"');
    expect(root).toContain('role="group"');
    expect(root).toContain('aria-label="Actions"');
    expect(root).toContain('tabindex="-1"');
    expect(root).toMatch(/class="[^"]*\breview-action-bar\b/);
  });

  it('TL-15: F-A (a Draft, nothing calculated) is four buttons, in the mock-up order, and not one other visible word', () => {
    expect(visibleText(bar())).toEqual(['Ignore RFQ', 'Download .xlsx', 'Calculate', 'Approve and lock']);
  });

  it('TL-15, A2.7: the calculated line is not in the bar (ReviewActions no longer takes it); the page draws it under the tiles', () => {
    const html = bar();
    expect(html).not.toContain('review-calculated');
    expect(html).not.toContain('Calculated');
  });

  it('A2.5: "Only the Admin can cancel an approval." is not in the bar for a Lead on a Draft or Prepared estimate with a kept approval', () => {
    for (const status of ['DRAFT', 'PREPARED'] as const) {
      const html = bar({ status, state: 'out-of-date', cancel: { kind: 'lead' } });
      expect(html).not.toContain('Only the Admin can cancel an approval.');
      expect(html).not.toContain('review-cancel-reason');
    }
  });

  it('mock-up order: Ignore RFQ, Download, Recalculate, Send back, Approve; and for an approved estate Unlock, Mark as quoted, Cancel approval', () => {
    const prepared = bar({ status: 'PREPARED', state: 'current', approve: APPROVE_OFFER, ratesChanged: true });
    expect(visibleText(prepared)).toEqual(['Ignore RFQ', 'Download .xlsx', 'Recalculate', 'Send back to Engineer', 'Approve and lock']);
    const approved = bar({
      status: 'APPROVED',
      state: 'current',
      cancel: { kind: 'admin', approvalId: '00000000-0000-4000-8000-0000000000a1', engineerName: 'Invented Priya' },
      quote: { customerName: 'Invented Customer', download: 'unavailable' },
    });
    expect(visibleText(approved)).toEqual(['Ignore RFQ', 'Download .xlsx', 'Unlock', 'Mark as quoted', 'Cancel approval']);
  });
});

describe('AQP-646 (A2.2, TL-18): a disabled button\'s reason is text for assistive technology, in the DOM beside the button', () => {
  const CASES: ReadonlyArray<readonly [string, Partial<ReviewActionsProps>, string, string | null]> = [
    ['never calculated', { state: 'none', status: 'DRAFT' }, NOT_CALCULATED_APPROVE, DOWNLOAD_OFF],
    ['cleared', { state: 'out-of-date', status: 'PREPARED' }, CLEARED_APPROVE, DOWNLOAD_OFF],
    ['unlocked, figures current (a Draft)', { state: 'current', status: 'DRAFT' }, DRAFT_APPROVE, null],
    ['unlocked and changed', { state: 'out-of-date', status: 'DRAFT' }, CLEARED_APPROVE, DOWNLOAD_OFF],
  ];

  it.each(CASES)('%s: the exact words, visually hidden and not hidden, directly after the button that points at them', (_name, overrides, approveReason, downloadReason) => {
    const html = bar(overrides);
    const approve = /<button[^>]*id="review-approve"[^>]*>[\s\S]*?<\/button>/.exec(html)?.[0] ?? '';
    expect(approve).toContain('disabled=""');
    expect(approve).toContain('aria-describedby="review-approve-reason"');
    expect(html).toContain(`</button><p id="review-approve-reason" class="sr-only">${approveReason}</p>`);
    if (downloadReason === null) {
      expect(html).not.toContain('review-download-reason');
    } else {
      expect(/<button[^>]*id="review-download"[^>]*>/.exec(html)?.[0]).toContain('aria-describedby="review-download-reason"');
      expect(html).toContain(`</button><p id="review-download-reason" class="sr-only">${downloadReason}</p>`);
    }
    // Real text in the page: never `hidden`, `display:none`, `visibility:hidden`, `invisible` or `aria-hidden` on the reasons.
    for (const reason of html.match(/<p id="review-(?:approve|download)-reason"[^>]*>/g) ?? []) {
      expect(reason).not.toMatch(/hidden|invisible|display|visibility/);
    }
  });

  it('a reason takes no height: nothing in the bar shows it (F-A reads four words only)', () => {
    expect(visibleText(bar({ state: 'none', status: 'DRAFT' }))).not.toContain(NOT_CALCULATED_APPROVE);
    expect(visibleText(bar({ state: 'out-of-date', status: 'PREPARED' }))).not.toContain(DOWNLOAD_OFF);
  });
});

describe('AQP-646 (A2.6, TL-21): the bar\'s box in the stylesheet', () => {
  const rule = (selector: string): string => new RegExp(`${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(GLOBALS_CSS)?.[1] ?? '';

  it('is sticky at the bottom with the mock-up\'s box: a 1 px top border, 12 px above and below, 16 px at the sides, 12 px between buttons, buttons to the right', () => {
    const css = rule('.review-action-bar');
    expect(css).toMatch(/position:\s*sticky/);
    expect(css).toMatch(/bottom:\s*0/);
    expect(css).toMatch(/z-index:\s*var\(--z-bar\)/);
    expect(css).toMatch(/border-top:\s*1px solid var\(--border-strong\)/);
    expect(css).toMatch(/padding:\s*var\(--s-3\) var\(--s-4\)/);
    expect(css).toMatch(/gap:\s*var\(--s-3\)/);
    expect(css).toMatch(/flex-wrap:\s*wrap/);
    expect(css).toMatch(/justify-content:\s*flex-end/);
    // No border below or at the sides, no vertical margin: 13 + 56 x rows (A2.6).
    expect(css).not.toMatch(/border-bottom|border:|margin/);
  });

  it('32 px at the sides from 1280 px', () => {
    expect(GLOBALS_CSS).toMatch(/@media \(min-width: 1280px\)\s*\{\s*\.review-action-bar\s*\{\s*padding-inline:\s*var\(--s-6\);?\s*\}\s*\}/);
  });

  it('is static in a window under 521 px high, where a pinned bar would fill the view (400 percent zoom, 1.4.10)', () => {
    expect(GLOBALS_CSS).toMatch(/@media \(max-height: 520px\)\s*\{\s*\.review-action-bar\s*\{\s*position:\s*static;?\s*\}\s*\}/);
  });

  it('fills the row with the buttons below 768 px, as the mock-up does (flex: 1 1 auto)', () => {
    expect(GLOBALS_CSS).toMatch(/@media \(max-width: 767px\)\s*\{\s*\.review-action-bar\s*>\s*\*\s*\{\s*flex:\s*1 1 auto;?\s*\}\s*\}/);
  });
});
