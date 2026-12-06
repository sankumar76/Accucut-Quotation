import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { TREE_CARD_STICKY, TREE_COLUMN_PANEL } from '@/components/shared/tree-column-panel';

/**
 * DEF-174 slice 1 (AQP-540), found by the AC-6 "choosing the second row" case at 768 px (axe `target-size` on the tree's `summary`): below 1024 px the review's parts tree gets out of the way after a row is chosen, and the scroll
 * that follows (the form's title takes the focus) must not leave what holds the focus under the sticky top bar, where the bar's buttons overlap it. Slice 1 did it by folding the `details` panel and scrolling its summary to
 * just below the bar. **Slice 3b (ux-spec 0.41 LT-6) replaces the panel**: the tablet's panel closes and the phone's drawer closes when a row is chosen, and the form's title takes the focus (the browser proof, with the
 * focus read against the sticky bars, is `estimate-review.spec.ts` AC-6 and `estimate-review-tree-area.spec.ts`). The scroll margin that protected the summary stays on the card and the panel. Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8').replaceAll('\r\n', '\n');
const MARGIN = 'scroll-mt-[var(--sticky-top,var(--topbar-h))]';

describe('the tree gets out of the way after a row is chosen, and what takes the focus stays clear of the sticky top bar', () => {
  it('the panel (SCR-07) and the card (SCR-06) carry the bar\'s height as their scroll margin', () => {
    expect(TREE_COLUMN_PANEL).toContain(MARGIN);
    expect(TREE_CARD_STICKY).toContain(MARGIN);
  });

  it('there is no fold left in the part form: it no longer reaches into the tree panel (a `details` that is not there), the column closes the tree instead', () => {
    const fields = read('src/components/features/estimate-workspace/part-fields.tsx');
    expect(fields).not.toContain('removeAttribute(\'open\')');
    expect(fields).not.toContain('[data-review-tree]');
    // The form's title takes the focus after a row is chosen (the part of the old fold that stays): the page's scroll-padding keeps it clear of the bars.
    expect(fields).toContain('titleElement()?.focus()');
  });

  it('a press on a row of the review closes the tablet\'s panel (`collapseOnOpen`) and the phone\'s drawer, and from 1024 px the column stays as it is', () => {
    const column = read('src/components/features/estimate-workspace/tree-column.tsx');
    expect(column).toContain("if (collapseOnOpen && viewport === 'tablet') setPanelOpen(false);");
    expect(column).toContain("if (viewport === 'phone') {");
    const review = read('src/components/features/estimate-review-edit/review-tree-column.tsx');
    expect(review).toContain('collapseOnOpen');
    // Both the panel and the drawer take the same press of a row's link (a mouse, a finger or Enter), read on the window before the leave guard, which may take the press over.
    expect(review).toContain('rowLinks');
    expect(column).toContain("window.addEventListener('click', onPress, true);");
    // Only the row's own link (the cost details link of the same row leaves the page and must not close anything).
    expect(column).toContain("closest('a[data-row-link]')");
    expect(read('src/components/features/estimate-review/review-tree-row.tsx')).toContain('data-row-link=""');
  });
});
