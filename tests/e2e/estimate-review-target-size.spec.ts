import { expect, type Page, type TestInfo } from '@playwright/test';

import { approvedEstimate, unlockThroughTheApi } from './support/approved-estimate';
import { saveCanaryQuantity } from './support/auth';
import { calculateWithoutThePage, engineerWithEstimate, signInAsLead } from './support/calculated-estimate';
import { expectNoAxeViolations } from './support/design-system';
import { columnReady, reviewTree } from './support/review-tree';
import { test } from './support/test';
import { columnWidth, DEFAULT_WIDTH } from './support/tree-width';

/**
 * AQP-653 (the axe target-size failure of the Lead's review page, found with F-2): with a mouse from 1024 px the "View cost details" link of a row is a line of 24 px with no minimum height, and axe's `target-size` rule (WCAG 2.5.8) reads it
 * as too small beside its neighbours. The page is scanned at 1024 x 768 with a mouse (`pointer: fine`) in all four states of an estimate: never calculated, cleared (calculated, then a save from another tab), unlocked (approved, then
 * unlocked) and approved. There is no exception and no rule is left out, so `target-size` is checked. Each state waits for the island and for the tree column at its stored width (nothing is stored: the standard 320 px) before it scans.
 * Every name and path is invented.
 */

const OWN_WIDTH = 'the widths of this case are its own; it runs in the desktop project';

/**
 * The "View cost details" links of the row line (`[data-row-line] a`): how high each is, and which sticky bar (`[data-sticky-bar]`) each one overlaps. With a mouse from 1024 px the link was an inline box of a 24 px line with no
 * minimum height (a `min-height` does not apply to an inline box), so it must be a box of its own and at least 24 px high (WCAG 2.5.8), and clear of every sticky bar (WCAG 2.4.11).
 */
function readLinks(page: Page): Promise<{ readonly heights: number[]; readonly overlaps: string[] }> {
  return page.evaluate(() => {
    const bars = Array.from(document.querySelectorAll('[data-sticky-bar]')).map((bar) => ({ name: bar.getAttribute('data-sticky-bar') ?? 'bar', box: bar.getBoundingClientRect() }));
    const links = Array.from(document.querySelectorAll('[data-row-line] a'));
    const overlaps: string[] = [];
    for (const link of links) {
      const box = link.getBoundingClientRect();
      for (const bar of bars) {
        if (box.width > 0 && box.height > 0 && bar.box.height > 0 && box.bottom > bar.box.top && box.top < bar.box.bottom && box.right > bar.box.left && box.left < bar.box.right) overlaps.push(`${(link.textContent ?? '').trim()} at ${box.top.toFixed(1)} to ${box.bottom.toFixed(1)} px is under the ${bar.name} bar (${bar.box.top.toFixed(1)} to ${bar.box.bottom.toFixed(1)} px)`);
      }
    }
    return { heights: links.map((link) => link.getBoundingClientRect().height), overlaps };
  });
}

type State = 'never' | 'cleared' | 'unlocked' | 'approved';
const STATES: ReadonlyArray<State> = ['never', 'cleared', 'unlocked', 'approved'];

/** The Lead's estimate in one state, with the Lead signed in. Returns the estimate's code. */
async function made(page: Page, testInfo: TestInfo, state: State): Promise<string> {
  if (state === 'unlocked' || state === 'approved') {
    const approved = await approvedEstimate(page, testInfo);
    if (state === 'unlocked') expect(await unlockThroughTheApi(page, approved.owner.id, 'Invented reason to unlock.')).toBe(200);
    return approved.code;
  }
  const { owner, code } = await engineerWithEstimate(testInfo);
  if (state === 'cleared') {
    await calculateWithoutThePage(page, owner);
    // A save from another tab: the revision goes up and every figure is cleared.
    await saveCanaryQuantity(owner.id, '3');
  }
  await signInAsLead(page, testInfo);
  return code;
}

test('the Lead\'s review page has no axe violation, target-size included, with a mouse at 1024 px, in each of the four states (never calculated, cleared, unlocked, approved)', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_024, height: 768 });
  for (const state of STATES) {
    const code = await made(page, testInfo, state);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status(), `${state}: the page loads`).toBe(200);
    // The island and the tree column are up, at the width the page stores for this person (none: the standard width), before the scan.
    await columnReady(page);
    await expect(reviewTree(page), `${state}: the parts tree is drawn`).toBeVisible();
    await expect.poll(() => columnWidth(page), { message: `${state}: the tree column has the standard width` }).toBe(DEFAULT_WIDTH);
    // The link is a box of at least 24 px (not only a class), and clear of every sticky bar where the scan sees it and at the top of the page.
    for (const place of ['where the scan reads it', 'at the top']) {
      if (place === 'at the top') await page.evaluate(() => window.scrollTo(0, 0));
      const links = await readLinks(page);
      expect(links.heights.length, `${state}: the row line has its cost-details link`).toBeGreaterThan(0);
      process.stdout.write(`[DEF-234] ${state}, ${place}: cost-details link heights ${links.heights.map((height) => height.toFixed(2)).join(', ')} px\n`);
      // DL-854 (8a): at least 24 less 0.01 (a float guard only; the fix sets a 24 px minimum height, which renders 24.0, and a looser floor would pass a 23.6 px target that fails WCAG 2.5.8).
      expect(links.heights.filter((height) => height < 24 - 0.01), `${state}: every cost-details link is at least 24 px high (heights ${links.heights.map((height) => height.toFixed(2)).join(', ')})`).toEqual([]);
      expect(links.overlaps, `${state}: no cost-details link is under a sticky bar ${place}`).toEqual([]);
    }
    await expectNoAxeViolations(page);
  }
});
