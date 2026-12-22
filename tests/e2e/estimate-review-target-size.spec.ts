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
 * DL-858: the scan reads each link where it is clear of the sticky bars (scrolled into the middle of the viewport), the link at rest at the top is printed as information only, and WCAG 2.4.11 is checked by the keyboard (one Tab from the element before the lowest
 * link: the link has the focus, is clear of every bar and is inside the viewport; soft assertions, so the scan still runs after a failure of it). Every name and path is invented.
 */

const OWN_WIDTH = 'the widths of this case are its own; it runs in the desktop project';

interface Rect {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

/** One "View cost details" link of the row line (`[data-row-line] a`) as it is now: its box, the sticky bars (`[data-sticky-bar]`) with their boxes, the bars it overlaps, whether it is inside the viewport, whether it has the focus, and where the page is scrolled. */
interface Reading {
  readonly scrollY: number;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly link: Rect & { readonly height: number };
  readonly bars: ReadonlyArray<Rect & { readonly name: string }>;
  readonly covered: ReadonlyArray<string>;
  readonly inside: boolean;
  readonly focused: boolean;
}

const rectOf = (reading: Reading): string => `link ${reading.link.top.toFixed(1)} to ${reading.link.bottom.toFixed(1)} px (${reading.link.height.toFixed(2)} high); ${reading.bars.map((bar) => `${bar.name} ${bar.top.toFixed(1)} to ${bar.bottom.toFixed(1)} px`).join(', ')}; scrollY ${reading.scrollY.toFixed(1)}, viewport ${reading.viewport.height} px high`;

/**
 * Reads the link number `index` of the row line. With a mouse from 1024 px the link was an inline box of a 24 px line with no minimum height (a `min-height` does not apply to an inline box), so it must be a box of its own and at least 24 px high
 * (WCAG 2.5.8); it must also be clear of every sticky bar (a bar with no height is not one) and inside the viewport where it is read (WCAG 2.4.11). `scroll` puts the link in the middle of the viewport first (DL-858 (3a)).
 */
function readLink(page: Page, index: number, scroll: 'centre' | 'none'): Promise<Reading> {
  return page.evaluate(
    ([at, how]) => {
      const links = Array.from(document.querySelectorAll<HTMLElement>('[data-row-line] a'));
      const link = links[at as number];
      if (link === undefined) throw new Error(`no link number ${at}`);
      if (how === 'centre') link.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const box = link.getBoundingClientRect();
      const bars = Array.from(document.querySelectorAll('[data-sticky-bar]')).map((bar) => {
        const rect = bar.getBoundingClientRect();
        return { name: bar.getAttribute('data-sticky-bar') ?? 'bar', top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
      });
      const covered = bars
        .filter((bar) => bar.bottom - bar.top > 0 && box.width > 0 && box.height > 0 && box.bottom > bar.top && box.top < bar.bottom && box.right > bar.left && box.left < bar.right)
        .map((bar) => `${(link.textContent ?? '').trim()} at ${box.top.toFixed(1)} to ${box.bottom.toFixed(1)} px is under the ${bar.name} bar (${bar.top.toFixed(1)} to ${bar.bottom.toFixed(1)} px)`);
      return {
        scrollY: window.scrollY,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        link: { top: box.top, bottom: box.bottom, left: box.left, right: box.right, height: box.height },
        bars,
        covered,
        inside: box.top >= 0 && box.bottom <= window.innerHeight && box.left >= 0 && box.right <= window.innerWidth,
        focused: document.activeElement === link,
      };
    },
    [index, scroll] as const,
  );
}

/**
 * WCAG 2.4.11 by the keyboard (DL-858 (3c)): focuses the element just before link number `index` in Tab order, without scrolling, then returns what a read says. The caller presses Tab. The tabbable elements are the visible ones with `tabIndex >= 0`,
 * in document order (no `tabindex` above 0 is used on this page).
 */
function focusBefore(page: Page, index: number): Promise<string> {
  return page.evaluate((at) => {
    const link = document.querySelectorAll<HTMLElement>('[data-row-line] a')[at];
    if (link === undefined) throw new Error(`no link number ${at}`);
    const tabbable = Array.from(document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex]')).filter(
      (element) => !element.hasAttribute('disabled') && element.tabIndex >= 0 && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden',
    );
    const position = tabbable.indexOf(link);
    const before = tabbable[position - 1];
    if (position < 1 || before === undefined) throw new Error(`the link is number ${position} in Tab order: there is nothing before it`);
    before.focus({ preventScroll: true });
    return `${before.tagName.toLowerCase()}${before.id === '' ? '' : `#${before.id}`} (number ${position - 1} of ${tabbable.length} in Tab order)`;
  }, index);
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
    const count = await page.locator('[data-row-line] a').count();
    // UX ruling of 20 Dec 2026, 11.1 R-6: the row line draws the cost-details link only while the figures are current (unlocked, approved). Never calculated and cleared have none, so there is no link to read, to Tab to or to measure there;
    // the axe scan, target-size included, still runs on the page in those two states.
    if (state === 'never' || state === 'cleared') {
      expect(count, `${state}: the row line has no cost-details link (the figures are not current)`).toBe(0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectNoAxeViolations(page);
      continue;
    }
    expect(count, `${state}: the row line has its cost-details link`).toBeGreaterThan(0);
    // DL-858 (3b), at the page's top, as information only (the page at rest has the link under the bottom bar at 768 px: not a failure of WCAG 2.4.11, which is about the component that has the focus).
    await page.evaluate(() => window.scrollTo(0, 0));
    for (let index = 0; index < count; index += 1) {
      const top = await readLink(page, index, 'none');
      process.stdout.write(`[DEF-234] ${state}, link ${index}, at the top (information only): ${rectOf(top)}${top.covered.length === 0 ? ', clear' : `, covered: ${top.covered.join('; ')}`}\n`);
    }
    // DL-858 (3c), WCAG 2.4.11 by the keyboard: from the page's top, the element before the lowest link has the focus (no scrolling), one Tab, and the link has the focus, clear of every bar and inside the viewport. The print is before and after.
    await page.evaluate(() => window.scrollTo(0, 0));
    const lowest = (await Promise.all(Array.from({ length: count }, async (_, index) => ({ index, bottom: (await readLink(page, index, 'none')).link.bottom })))).reduce((best, next) => (next.bottom > best.bottom ? next : best));
    const before = await readLink(page, lowest.index, 'none');
    const from = await focusBefore(page, lowest.index);
    await page.keyboard.press('Tab');
    const after = await readLink(page, lowest.index, 'none');
    process.stdout.write(`[DEF-234] ${state}, Tab check on link ${lowest.index} from ${from}: before ${rectOf(before)}; after ${rectOf(after)}; focused ${after.focused}\n`);
    expect.soft(after.focused, `${state}: one Tab from ${from} reaches the cost-details link`).toBe(true);
    expect.soft(after.covered, `${state}: the focused cost-details link is clear of every sticky bar after Tab (WCAG 2.4.11); ${rectOf(after)}`).toEqual([]);
    expect.soft(after.inside, `${state}: the focused cost-details link is inside the viewport after Tab; ${rectOf(after)}`).toBe(true);
    // DL-858 (3a): each link is scrolled into the middle of the viewport, between the bars, and read there: a box of at least 24 px (not only a class), clear of every bar, inside the viewport. The scan runs at each link's position, with no exception and no rule left out.
    for (let index = 0; index < count; index += 1) {
      const read = await readLink(page, index, 'centre');
      process.stdout.write(`[DEF-234] ${state}, link ${index}, where the scan reads it: ${rectOf(read)}\n`);
      // DL-854 (8a): at least 24 less 0.01 (a float guard only; the fix sets a 24 px minimum height, which renders 24.0, and a looser floor would pass a 23.6 px target that fails WCAG 2.5.8).
      expect(read.link.height, `${state}: the cost-details link is at least 24 px high`).toBeGreaterThanOrEqual(24 - 0.01);
      expect(read.covered, `${state}: no cost-details link is under a sticky bar where the scan reads it; ${rectOf(read)}`).toEqual([]);
      expect(read.inside, `${state}: the cost-details link is inside the viewport where the scan reads it; ${rectOf(read)}`).toBe(true);
      await expectNoAxeViolations(page);
    }
  }
});

