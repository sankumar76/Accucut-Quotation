import { expect, type Page, type TestInfo } from '@playwright/test';

import { columnReady } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { test } from './support/test';

/**
 * DEF-235 (AQP-662): keyboard focus onto a control inside a sticky bar scrolled the page 326 to 945 px with no press and no message. SCR-06's review action bar is a sticky bar at the bottom of the window
 * (`.review-action-bar`, `data-sticky-bar="bottom"`); the page's `scroll-padding-bottom` is the bar's height, so Calculate, which lies in that padding, was taken for a hidden control and the browser scrolled the
 * page as far as it could. The control's `scroll-margin-bottom` is now that padding with its sign changed (globals.css; `tests/unit/sticky-bar-focus-scroll.test.ts` holds the two together). Here the keys are
 * pressed in a browser, at the three widths of the projects, on a page that has room to scroll: Tab onto Calculate and Shift+Tab back onto Ignore RFQ and again onto Calculate leave the page where it was.
 * The estimate is F-A of `estimate-review-action-bar.spec.ts` (a Draft with a Main Assembly and one Part, nothing calculated), made with a task of its own through the API. Every name is invented.
 */

/** How far the page may scroll at least, so a jump would show: the defect moved it 326 px and more. */
const ROOM_TO_SCROLL = 100;

/** Waits until the page has measured the bar (`use-sticky-offsets.ts` publishes `--sticky-bottom` from an effect), so a focus before that is not read as a failure of the bar. */
async function barMeasured(page: Page): Promise<void> {
  await page.waitForFunction(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0);
}

async function openedFA(page: Page, testInfo: TestInfo): Promise<void> {
  const { code, estimateId } = await assignedTask(page, testInfo);
  await withParts(page, estimateId, 1);
  const response = await page.goto(`/estimates/${code}?row=1.1`);
  expect(response?.status()).toBe(200);
  await columnReady(page);
  await expect(page.locator('#review-actions')).toBeVisible();
  await barMeasured(page);
}

const scrollY = (page: Page): Promise<number> => page.evaluate(() => Math.round(window.scrollY));

/** The page has settled where it is: the same scroll position twice, a frame apart, so a scroll that the browser makes after the key is read. */
async function settledScroll(page: Page): Promise<number> {
  let last = await scrollY(page);
  for (let frame = 0; frame < 10; frame += 1) {
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const now = await scrollY(page);
    if (now === last && frame >= 2) return now;
    last = now;
  }
  return last;
}

test.describe('keyboard focus into the review action bar (DEF-235)', () => {
  test('Tab onto Calculate, and Shift+Tab back onto Ignore RFQ and again onto Calculate, do not move the page, and Calculate is in the window', async ({ page }, testInfo) => {
    await openedFA(page, testInfo);
    const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    expect(room, 'the page has room to scroll, so a jump would show').toBeGreaterThan(ROOM_TO_SCROLL);

    // The first stop is focused without scrolling, as the defect's probe did, so the page is where the person left it.
    await page.locator('#review-ignore').evaluate((element) => element.focus({ preventScroll: true }));
    await expect(page.locator('#review-ignore')).toBeFocused();
    const before = await settledScroll(page);

    await page.keyboard.press('Tab');
    await expect(page.locator('#review-calculate')).toBeFocused();
    expect(await settledScroll(page), 'Tab onto Calculate: the page stays').toBe(before);
    await expect(page.locator('#review-calculate')).toBeInViewport({ ratio: 1 });

    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#review-ignore')).toBeFocused();
    expect(await settledScroll(page), 'Shift+Tab onto Ignore RFQ: the page stays').toBe(before);

    await page.keyboard.press('Tab');
    await expect(page.locator('#review-calculate')).toBeFocused();
    expect(await settledScroll(page), 'Tab onto Calculate again: the page stays').toBe(before);
  });
});
