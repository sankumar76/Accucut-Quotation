import { expect, type Page, type TestInfo } from '@playwright/test';

import { APPROVE_NOT_CALCULATED_REASON, DOWNLOAD_NOT_CALCULATED_REASON } from '../../src/components/features/estimate-review/review-texts';

import { defined } from '../support/defined';

import { approvedEstimate } from './support/approved-estimate';
import { calculateWithoutThePage, engineerWithEstimate, signInAsLead } from './support/calculated-estimate';
import { expectNoAxeViolations, horizontalOverflow, widthOf } from './support/design-system';
import { columnReady } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { test } from './support/test';

/**
 * AQP-646 (DEF-219, conformance C-06): the action bar of SCR-06 is a sticky bar at the bottom of the window, as SCR-05's is (UX ruling `scr06-tree-look-2026-12-16.md`, Amendment 2, TL-15 to TL-21; ux-spec 0.68). The bar is one
 * row of buttons, `13 + 56 x rows` px high (69 px for one row), pinned to the bottom edge, with Approve and lock in view without scrolling, and nothing in it is text for the eye but the buttons' own words. **Heights are from the
 * ruling's arithmetic and are measured here for the first time**: where a measurement differs from a number of the ruling by more than 2 px, the measurement goes back to the ux-expert before a test changes. Each case gets
 * a task of its own through the API (DL-422); the invented Draft with a Main Assembly and one Part and nothing calculated is F-A. Every name and path is invented.
 */

/** The bar's box: one row is a 1 px top border, 12 px above and below and a 44 px button (A2.6); every row more is 56 px more (a 44 px button and the 12 px gap). */
const barHeightOf = (rows: number): number => 13 + 56 * rows;
const ONE_ROW = barHeightOf(1);
const ONE_ROW_AT_MOST = 76;
const TOLERANCE = 2;

interface BarShape {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly height: number;
  readonly position: string;
  readonly paddingLeft: number;
  readonly paddingRight: number;
  readonly buttons: ReadonlyArray<{ readonly label: string; readonly top: number; readonly left: number; readonly right: number }>;
  /** The distinct tops of the buttons (within 2 px of each other is one row). */
  readonly rowTops: ReadonlyArray<number>;
}

/** The bar as drawn: its box, its pinning and where each button is. The buttons and links of the bar only: the dialogs are not inside it, and a reason is a visually hidden paragraph. */
async function barShape(page: Page): Promise<BarShape> {
  return page.locator('#review-actions').evaluate((bar) => {
    const box = bar.getBoundingClientRect();
    const style = getComputedStyle(bar);
    const buttons = [...bar.querySelectorAll<HTMLElement>('button, a')].map((element) => {
      const rect = element.getBoundingClientRect();
      return { label: (element.textContent ?? '').trim(), top: rect.top, left: rect.left, right: rect.right };
    });
    const rowTops: number[] = [];
    for (const { top } of buttons) if (!rowTops.some((known) => Math.abs(known - top) <= 2)) rowTops.push(top);
    return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, height: box.height, position: style.position, paddingLeft: Number.parseFloat(style.paddingLeft), paddingRight: Number.parseFloat(style.paddingRight), buttons, rowTops };
  });
}

/** Waits until the page has measured the bar (`use-sticky-offsets.ts` publishes `--sticky-bottom` from an effect), so a focus before that is not read as a failure of the bar. */
async function barMeasured(page: Page): Promise<void> {
  await page.waitForFunction(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0);
}

/** The Lead's page of the F-A estimate (a Draft: a Main Assembly and a Part, nothing typed, nothing calculated), opened on the Part so the form below the tiles is the long one. */
async function openedFA(page: Page, testInfo: TestInfo, width: number | null): Promise<void> {
  const { code, estimateId } = await assignedTask(page, testInfo);
  await withParts(page, estimateId, 1);
  // The width is set before the page loads, so nothing is measured while the page lays itself out again.
  if (width !== null) await page.setViewportSize({ width, height: 768 });
  const response = await page.goto(`/estimates/${code}?row=1.1`);
  expect(response?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  await expect(page.locator('#review-actions')).toBeVisible();
  await barMeasured(page);
}

/** The focused control is not under the bottom bar (WCAG 2.4.11): its box and the bar's do not overlap from top to bottom. The top bars are `expectFocusedClearOfStickyBars`'s, which cannot tell the two columns apart. */
async function expectClearOfTheBar(page: Page, what: string): Promise<void> {
  const covered = await page.evaluate(() => {
    const focused = document.activeElement;
    const bar = document.querySelector('[data-sticky-bar="bottom"]');
    if (focused === null || focused === document.body || bar === null || bar.contains(focused)) return null;
    const box = focused.getBoundingClientRect();
    const rect = bar.getBoundingClientRect();
    return box.bottom > rect.top && box.top < rect.bottom ? `the focused control (${Math.round(box.top)} to ${Math.round(box.bottom)} px) lies under the bar (${Math.round(rect.top)} to ${Math.round(rect.bottom)} px)` : null;
  });
  expect(covered, `${what}: the focused control is clear of the bar`).toBeNull();
}

/** The rows of the bar are whole: `13 + 56 x rows` px, rows counted from the buttons' tops (TL-16, TL-17). Returns the rows. */
function expectWholeRows(shape: BarShape, what: string): number {
  const rows = shape.rowTops.length;
  expect(Math.abs(shape.height - barHeightOf(rows)), `${what}: ${shape.rowTops.length} row(s), the bar is ${shape.height} px high, 13 + 56 x ${rows} = ${barHeightOf(rows)} px`).toBeLessThanOrEqual(TOLERANCE);
  return rows;
}

test.describe('AQP-646 (C-06): the action bar of SCR-06 is a sticky bar at the bottom of the window', () => {
  // TL-15, TL-17, TL-18 and the AC of the defect: at the project's own width (360, 768 and 1366 px) and at 1024 px (desktop project only, it sets its own width).
  for (const width of [null, 1_024]) {
    test(`TL-15, TL-17, TL-18: on a long estimate the bar is pinned to the bottom, holds the buttons only in whole rows, Approve and lock is in view and the page is clean${width === null ? '' : ` at ${width} px with a mouse`}`, async ({ page }, testInfo) => {
      test.skip(width !== null && (testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet'), 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)');
      await openedFA(page, testInfo, width);
      const at = await widthOf(page);
      const label = `${at} px`;
      const viewport = defined(page.viewportSize());

      // A long page: there is something to scroll to, so a bar that is not pinned would be out of sight at the top.
      const scrollable = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      expect(scrollable, `${label}: the page is longer than the window`).toBeGreaterThan(200);

      const shape = await barShape(page);
      expect(shape.position, `${label}: the bar is sticky`).toBe('sticky');
      expect(Math.abs(shape.bottom - viewport.height), `${label}: with the page at its top, the bar's bottom (${shape.bottom}) is the window's bottom edge (${viewport.height})`).toBeLessThanOrEqual(1);

      const rows = expectWholeRows(shape, label);
      if (at >= 1_024) {
        // TL-15: F-A is four buttons in one row, 69 px (+/- 2) and at most 76 px, with the four buttons sharing a top; it holds no line, reason or sentence.
        expect(rows, `${label}: the four buttons of F-A share one row (their tops: ${shape.buttons.map((button) => Math.round(button.top)).join(', ')}; widths: ${shape.buttons.map((button) => `${button.label} ${Math.round(button.right - button.left)}`).join(', ')})`).toBe(1);
        expect(Math.abs(shape.height - ONE_ROW), `${label}: one row is ${ONE_ROW} px`).toBeLessThanOrEqual(TOLERANCE);
        expect(shape.height, `${label}: at most ${ONE_ROW_AT_MOST} px`).toBeLessThanOrEqual(ONE_ROW_AT_MOST);
      }
      expect(shape.buttons.map((button) => button.label), `${label}: the buttons of F-A, in the order of the design`).toEqual(['Ignore RFQ', 'Download .xlsx', 'Calculate', 'Approve and lock']);
      expect(shape.paddingLeft, `${label}: 16 px at the sides below 1280 px, 32 px from it`).toBe(at >= 1_280 ? 32 : 16);
      if (at < 768) {
        // TL-17 (the mock-up's rule below 768 px): the buttons fill their row, from the bar's inner left edge to its inner right edge.
        for (const top of shape.rowTops) {
          const row = shape.buttons.filter((button) => Math.abs(button.top - top) <= 2);
          expect(Math.abs(Math.min(...row.map((button) => button.left)) - (shape.left + shape.paddingLeft)), `${label}: the row at ${Math.round(top)} px starts at the bar's inner left edge`).toBeLessThanOrEqual(TOLERANCE);
          expect(Math.abs(Math.max(...row.map((button) => button.right)) - (shape.right - shape.paddingRight)), `${label}: the row at ${Math.round(top)} px ends at the bar's inner right edge`).toBeLessThanOrEqual(TOLERANCE);
        }
      }
      testInfo.annotations.push({ type: 'action bar', description: `${label}: ${rows} row(s), ${Math.round(shape.height)} px; ${shape.buttons.map((button) => `${button.label} ${Math.round(button.right - button.left)} px`).join(', ')}` });

      // Approve and lock (off, in a Draft) is in the window with the page at its top: no scrolling to find it.
      await expect(page.locator('#review-approve')).toBeInViewport({ ratio: 1 });

      // TL-18: the two disabled buttons are described by their reasons, which are in the page as visually hidden text (a box of 1 by 1 px), and the bar is as high as its buttons make it with or without them.
      await expect(page.locator('#review-approve')).toHaveAccessibleDescription(APPROVE_NOT_CALCULATED_REASON);
      await expect(page.locator('#review-download')).toHaveAccessibleDescription(DOWNLOAD_NOT_CALCULATED_REASON);
      for (const id of ['review-approve-reason', 'review-download-reason']) {
        const reason = page.locator(`#${id}`);
        await expect(reason).toHaveCount(1);
        const box = defined(await reason.boundingBox(), `${id} is drawn (it is not display: none)`);
        expect(box.width, `${id} is 1 px wide`).toBeLessThanOrEqual(1.01);
        expect(box.height, `${id} is 1 px high`).toBeLessThanOrEqual(1.01);
      }

      expect(await horizontalOverflow(page), `${label}: no sideways scroll`).toBe(0);
      await expectNoAxeViolations(page);
    });
  }

  // WCAG 2.4.11 (the focus is never hidden behind the bar): from the bar, Shift+Tab walks up through the last controls of the form, each of which the browser scrolls into view clear of the bar by the page's `scroll-padding-bottom`.
  test('a control that takes the focus is never under the bar (WCAG 2.4.11)', async ({ page }, testInfo) => {
    await openedFA(page, testInfo, null);
    await page.locator('#review-ignore').focus();
    await expectClearOfTheBar(page, 'on Ignore RFQ');
    for (let press = 1; press <= 14; press += 1) {
      await page.keyboard.press('Shift+Tab');
      await expectClearOfTheBar(page, `after Shift+Tab number ${press}`);
    }
  });

  // The bar follows the window through the page and at the end of it rests under the content: nothing of the form is left under the bar when the page is scrolled to its end.
  test('mid-page the bar is still on the bottom edge, and at the end of the page it rests under the last of the content, not over it', async ({ page }, testInfo) => {
    await openedFA(page, testInfo, null);
    const height = defined(page.viewportSize()).height;
    await page.evaluate(() => window.scrollTo(0, Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2)));
    await expect.poll(async () => Math.abs((await barShape(page)).bottom - height), { message: 'half way down the page the bar is on the bottom edge' }).toBeLessThanOrEqual(1);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    // At the end of the page the bar rests where the content before it ends, above `main`'s own bottom padding (16, 24 or 32 px: SCR-05's bar does the same), so the bottom edge is not where it is (CI run 49984992730: 16, 24 and 32 px).
    const padding = await page.locator('main').evaluate((main) => Number.parseFloat(getComputedStyle(main).paddingBottom));
    await expect.poll(async () => Math.abs(height - (await barShape(page)).bottom - padding), { message: `at the end of the page the bar is main's bottom padding (${padding} px) above the bottom edge` }).toBeLessThanOrEqual(1);
    const content = defined(await page.locator('[data-review-columns]').boundingBox());
    const bar = await barShape(page);
    expect(content.y + content.height, `the columns end (${Math.round(content.y + content.height)} px) above the bar's top (${Math.round(bar.top)} px)`).toBeLessThanOrEqual(bar.top + 1);
  });

  // The buttons of the bar are reached by Tab in the order they are drawn, and each is in the window when it has the focus.
  test('Tab walks the buttons of the bar in the order of the design, each in the window', async ({ page }, testInfo) => {
    await openedFA(page, testInfo, null);
    await page.locator('#review-ignore').focus();
    await expect(page.locator('#review-ignore')).toBeFocused();
    // Download is off in F-A, so Tab skips it: the next stop after Ignore RFQ is Calculate, then Approve and lock is off too, so the bar's last stop is Calculate.
    await page.keyboard.press('Tab');
    await expect(page.locator('#review-calculate')).toBeFocused();
    await expect(page.locator('#review-calculate')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#review-ignore')).toBeFocused();
    await expect(page.locator('#review-ignore')).toBeInViewport({ ratio: 1 });
  });

  // TL-16, TL-19: a Prepared estimate with current figures (Approve is live) has whole rows too, the calculated line is a visible line under the tiles and not in the bar, and focus on it is clear of the bar.
  test('TL-16, TL-19: Prepared, the bar is whole rows with Approve and lock in view, and the calculated line is under the tiles, outside the bar', async ({ page }, testInfo) => {
    test.slow();
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await signInAsLead(page, testInfo);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('#review-approve')).toBeEnabled();
    await barMeasured(page);
    const at = await widthOf(page);
    const label = `${at} px`;

    const shape = await barShape(page);
    expect(shape.position, `${label}: the bar is sticky`).toBe('sticky');
    const rows = expectWholeRows(shape, label);
    if (at >= 1_024) expect(rows, `${label}: never three rows at 1024 px and wider`).toBeLessThanOrEqual(2);
    expect(shape.buttons.map((button) => button.label), `${label}: the buttons of a Prepared estimate, in the order of the design`).toEqual(['Ignore RFQ', 'Download .xlsx', 'Send back to Engineer', 'Approve and lock']);
    testInfo.annotations.push({ type: 'action bar', description: `${label}: ${rows} row(s), ${Math.round(shape.height)} px; ${shape.buttons.map((button) => `${button.label} ${Math.round(button.right - button.left)} px`).join(', ')}` });
    await expect(page.locator('#review-approve')).toBeInViewport({ ratio: 1 });

    // TL-19: the line is the same element with its text, visible, outside the sticky element, 8 px (+/- 2) under the row of tiles, and focus on it is clear of the bar.
    const line = page.locator('#review-calculated');
    await expect(line).toBeVisible();
    await expect(line).toHaveText(/^Calculated .+ · configuration version \d+$/);
    await expect(page.locator('#review-actions').locator('#review-calculated')).toHaveCount(0);
    const tiles = defined(await page.locator('section[aria-label="Totals"]').boundingBox());
    const lineBox = defined(await line.boundingBox());
    expect(Math.abs(lineBox.y - (tiles.y + tiles.height) - 8), `${label}: the line is 8 px under the tiles (it is ${Math.round(lineBox.y - (tiles.y + tiles.height))} px)`).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(lineBox.x - tiles.x), `${label}: the line is left aligned with the tiles`).toBeLessThanOrEqual(1);
    await line.focus();
    await expect(line).toBeFocused();
    await expectClearOfTheBar(page, 'on the calculated line');

    expect(await horizontalOverflow(page), `${label}: no sideways scroll`).toBe(0);
    await expectNoAxeViolations(page);
  });

  // TL-16: an Approved estimate (Unlock takes Approve's place; Mark as quoted is the other way on) has whole rows and its way on in view.
  test('TL-16: Approved, the bar is whole rows with Unlock in view', async ({ page }, testInfo) => {
    test.slow();
    const { code } = await approvedEstimate(page, testInfo);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('#review-unlock')).toBeEnabled();
    await barMeasured(page);
    const at = await widthOf(page);
    const label = `${at} px`;

    const shape = await barShape(page);
    expect(shape.position, `${label}: the bar is sticky`).toBe('sticky');
    const rows = expectWholeRows(shape, label);
    if (at >= 1_024) expect(rows, `${label}: never three rows at 1024 px and wider`).toBeLessThanOrEqual(2);
    expect(shape.buttons.map((button) => button.label), `${label}: the buttons of an Approved estimate for a Lead, in the order of the design`).toEqual(['Ignore RFQ', 'Download .xlsx', 'Unlock', 'Mark as quoted']);
    testInfo.annotations.push({ type: 'action bar', description: `${label}: ${rows} row(s), ${Math.round(shape.height)} px; ${shape.buttons.map((button) => `${button.label} ${Math.round(button.right - button.left)} px`).join(', ')}` });
    await expect(page.locator('#review-unlock')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#review-calculated')).toBeVisible();
    expect(await horizontalOverflow(page), `${label}: no sideways scroll`).toBe(0);
    await expectNoAxeViolations(page);
  });

  // TL-21 (A2.6): a pinned bar never fills the view. At 1024 x 768 and 360 x 640 it is pinned; under 521 px of window height it is not (a 400 percent zoom of a laptop is 320 by 256 px), and it is pinned again when the window grows.
  test('TL-21: the bar is pinned at 1024 x 768 and at 360 x 640, is not pinned at 320 x 256, and is pinned again at 1024 x 768', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'it sets its own widths and heights: read once, in the desktop project');
    await openedFA(page, testInfo, 1_024);
    for (const [width, height, position] of [
      [1_024, 768, 'sticky'],
      [360, 640, 'sticky'],
      [320, 256, 'static'],
      [1_024, 768, 'sticky'],
    ] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(async () => (await barShape(page)).position, { message: `${width} x ${height}: the bar is ${position}` }).toBe(position);
    }
  });
});
