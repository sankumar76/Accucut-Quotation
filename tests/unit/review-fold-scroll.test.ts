import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { TREE_COLUMN_PANEL } from '@/components/shared/tree-column-panel';

/**
 * DEF-174 slice 1 (AQP-540), found by the AC-6 "choosing the second row" case at 768 px (axe `target-size` on the tree's `summary`): below 1024 px the review's parts tree folds after a row is chosen, and the scroll
 * that follows (the form's title takes the focus) must not leave the folded panel's summary under the sticky top bar, where the bar's buttons overlap it. The summary is the way back to the tree and says which row is
 * open, so after the fold it is scrolled to just below the bar. The panel's scroll margin is the bar's height (`--sticky-top`, measured by `use-sticky-offsets`; the top bar's own height until it is). Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

describe('the folded tree panel stays clear of the sticky top bar', () => {
  it('the panel carries the bar\'s height as its scroll margin, for every page that has the column (SCR-06 and SCR-07)', () => {
    expect(TREE_COLUMN_PANEL).toContain('scroll-mt-[var(--sticky-top,var(--topbar-h))]');
  });

  it('the fold scrolls the panel into view, after it is closed and only below 1024 px', () => {
    const source = read('src/components/features/estimate-workspace/part-fields.tsx').replaceAll('\r\n', '\n');
    const fold = source.slice(source.indexOf("window.matchMedia(WIDE).matches) return;"));
    expect(fold).toContain("panel?.removeAttribute('open');");
    expect(fold.indexOf("panel?.removeAttribute('open');")).toBeLessThan(fold.indexOf("panel?.scrollIntoView({ block: 'nearest' });"));
  });
});
