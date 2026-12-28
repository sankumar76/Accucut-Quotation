import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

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

/** The links of the side navigation (from 1024 px). */
const SIDE_LINKS = 'aside[data-on-dark] a';

/**
 * How far the first and the last link of the side navigation lie inside the page's scroll padding, in px (above 0 is the condition of DEF-236). Read from the measured offsets and not from the computed padding,
 * which is nought while the focus is in the side navigation.
 */
function linksInsidePadding(page: Page): Promise<{ readonly first: number; readonly last: number }> {
  return page.evaluate((selector) => {
    const links = document.querySelectorAll<HTMLElement>(selector);
    const offset = (name: string): number => Number.parseFloat(document.documentElement.style.getPropertyValue(name));
    const first = links[0]?.getBoundingClientRect();
    const last = links[links.length - 1]?.getBoundingClientRect();
    return {
      first: first === undefined ? -1 : offset('--sticky-top') - first.top,
      last: last === undefined ? -1 : last.bottom - (window.innerHeight - offset('--sticky-bottom')),
    };
  }, SIDE_LINKS);
}

/** Puts the page in the middle of its room, so it could move either way, and answers where it came to rest. */
async function scrolledHalfWay(page: Page): Promise<number> {
  await page.evaluate(() => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - window.innerHeight) / 2)));
  const at = await settledScroll(page);
  expect(at, 'the page is scrolled, so a jump up would show').toBeGreaterThan(ROOM_ABOVE);
  return at;
}

/** Room the page needs above and below where it rests: the defect moved it 6 px at a time. */
const ROOM_ABOVE = 40;

const focusInPlace = (target: Locator): Promise<void> => target.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));

const pageScrollPadding = (page: Page): Promise<string> => page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop);

/** Each project runs at a desktop width of its own, so the case runs three times and never skips: the side navigation is there from 1024 px. */
const DESKTOP_SIZES: Readonly<Record<string, { readonly width: number; readonly height: number }>> = {
  mobile: { width: 1024, height: 768 },
  tablet: { width: 1280, height: 800 },
  desktop: { width: 1366, height: 768 },
};

/** The action bar stops being pinned in a window of 520 px or less (globals.css), so the low window stays above that. */
const LOWEST_PINNED_HEIGHT = 524;

/**
 * DEF-236 (AQP-663): from 1024 px, keyboard focus onto the first link of the side navigation scrolled the page 6 px at each visit. The link starts under the top bar, but the page's scroll padding also counts the
 * section strip of the part form, which is over the `main` column only, so the link lay inside the padding and the browser scrolled for it in vain. The same holds at the other edge on a low window, for a link
 * beside the action bar. The page now has no scroll padding while the focus is in the side navigation (globals.css).
 */
test.describe('keyboard focus into the side navigation (DEF-236)', () => {
  test('Tab and Shift+Tab onto its links do not move the page, at the top or beside the action bar of a low window, and the padding is back when the focus leaves', async ({ page }, testInfo) => {
    const size = DESKTOP_SIZES[testInfo.project.name] ?? { width: 1366, height: 768 };
    await page.setViewportSize(size);
    await openedFA(page, testInfo);
    await expect(page.locator('[data-part-form] [data-section-strip]')).toBeVisible();
    // The defect's condition. If a change of layout ends it, this case would pass on nothing: it has to be looked at again.
    await expect.poll(async () => (await linksInsidePadding(page)).first, { message: 'the first link lies inside the top padding' }).toBeGreaterThan(0);
    const links = page.locator(SIDE_LINKS);
    let before = await scrolledHalfWay(page);

    // Into the side navigation from the stop before it, the last control of the top bar.
    await focusInPlace(page.locator("header[data-sticky-bar='top'] :is(a, button)").last());
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
    expect(await settledScroll(page), 'Tab from the top bar onto the first link: the page stays').toBe(before);

    await page.keyboard.press('Tab');
    await expect(links.nth(1)).toBeFocused();
    expect(await settledScroll(page), 'Tab onto the second link: the page stays').toBe(before);

    await page.keyboard.press('Shift+Tab');
    await expect(links.first()).toBeFocused();
    expect(await settledScroll(page), 'Shift+Tab back onto the first link: the page stays').toBe(before);
    await expect(links.first()).toBeInViewport({ ratio: 1 });

    // Outside the side navigation the page keeps a focused control clear of the bars again (WCAG 2.4.11).
    expect(await pageScrollPadding(page), 'no padding while the focus is in the side navigation').toBe('0px');
    await focusInPlace(page.locator('#review-calculate'));
    const measured = await page.evaluate(() => document.documentElement.style.getPropertyValue('--sticky-top'));
    expect(await pageScrollPadding(page), 'the padding is back').toBe(measured);

    // The other edge: a window so low that the last link lies beside the action bar.
    const lastBottom = await links.last().evaluate((element) => Math.ceil(element.getBoundingClientRect().bottom));
    await page.setViewportSize({ width: size.width, height: Math.max(lastBottom + 16, LOWEST_PINNED_HEIGHT) });
    await expect.poll(async () => (await linksInsidePadding(page)).last, { message: 'the last link lies inside the bottom padding' }).toBeGreaterThan(0);
    before = await scrolledHalfWay(page);
    const count = await links.count();
    await focusInPlace(links.nth(count - 2));
    await page.keyboard.press('Tab');
    await expect(links.last()).toBeFocused();
    expect(await settledScroll(page), 'Tab onto the last link: the page stays').toBe(before);
    await expect(links.last()).toBeInViewport({ ratio: 1 });
  });
});
