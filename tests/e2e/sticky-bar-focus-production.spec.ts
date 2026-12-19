import { expect, type Page } from '@playwright/test';

import { useFreshAddress, E2E_ENGINEER, E2E_PASSWORD, signInWithoutThePage } from './support/auth';
import { waitUntilHydrated } from './support/design-system';
import { waitForForm } from './support/part-form';
import { leadWithTask } from './support/production-lead';
import { PRODUCTION_URL } from './support/servers';
import { metered, scrolledToMiddle, scrollY, settle, stopsAround, takeScroll, trackScroll } from './support/sticky-focus';
import { activeNow, focusAfterTheLastStop } from './support/tab-stops';
import { test } from './support/test';

/**
 * DEF-235 (AQP-662, DL-874, DL-875 (4)(ii)) on the **production server** (`next start`, the build every user gets): the step that comes back into a bar with Shift+Tab from the stop after it, for the two bars that end
 * their page, the review's action bar (the last control is Calculate) and the Engineer's calculate bar. On the development server nothing of the page follows these bars: only the overlay does, and the overlay is never a
 * stop (`sticky-bar-focus.spec.ts` declares `after: 'production'` for them and hands the step to this file). The production build draws no overlay, so here the step runs: the focus is on the last control, Tab goes past the
 * last stop of the page (the focus is on the body, as TL-23 shows), and Shift+Tab comes back onto the last control, with the page where it was (within 1 px, at every scroll event of the two keys).
 * Set up as `estimate-review-recalc-error-production.spec.ts` does it (DL-860): the production server, its own client address, a Lead and a task made through the API for these cases alone, at 1366 x 768 (the width of this
 * file is its own, so it runs in the desktop project). Every name and path is invented.
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const OWN_WIDTH = 'the width of this case is its own; it runs in the desktop project';

/**
 * Tab from the last control of `scope` goes past the last stop of the page and Shift+Tab comes back onto that control, and the page does not move for either key. The page is scrolled to its middle first, so a jump has
 * somewhere to go. `what` names the bar in every failure message.
 */
async function comesBackIntoTheBar(page: Page, scope: string, what: string): Promise<void> {
  const { inside } = await stopsAround(page, scope, 'none');
  const last = inside[inside.length - 1] ?? '';
  expect(inside.length, `${what}: the stops of ${scope}: ${inside.join(' | ')}`).toBeGreaterThanOrEqual(1);
  const from = await scrolledToMiddle(page, 200);
  await trackScroll(page);
  // The page's order ends with the bar: nothing follows its last control (the production build has no overlay to follow it).
  const around = await stopsAround(page, scope, 'last');
  expect(around.after, `${what}: no stop follows the last control of ${scope} on the production server`).toBeNull();
  expect(await activeNow(page), `${what}: the focus is on the last control`).toBe(last);
  await expect(page.locator('nextjs-portal')).toHaveCount(0);
  await expect(page.locator('script[data-nextjs-dev-overlay]')).toHaveCount(0);

  await takeScroll(page);
  await page.keyboard.press('Tab');
  await settle(page);
  const left = await focusAfterTheLastStop(page);
  expect(left.where, `${what}: Tab went past the last stop, the focus is on the body: ${left.facts}`).toBe('body');
  const afterTab = [await scrollY(page), ...(await takeScroll(page))];
  expect(Math.max(...afterTab.map((y) => Math.abs(y - from))), `${what}: the page did not move for Tab (seen ${afterTab.map((y) => y.toFixed(1)).join(', ')} from ${from.toFixed(1)})`).toBeLessThanOrEqual(1);

  await page.keyboard.press('Shift+Tab');
  await settle(page);
  const afterBack = [await scrollY(page), ...(await takeScroll(page))];
  expect(await activeNow(page), `${what}: Shift+Tab came back onto the last control`).toBe(last);
  expect(Math.max(...afterBack.map((y) => Math.abs(y - from))), `${what}: the page did not move for Shift+Tab (seen ${afterBack.map((y) => y.toFixed(1)).join(', ')} from ${from.toFixed(1)})`).toBeLessThanOrEqual(1);
}

test.describe('DEF-235 on the production server: Shift+Tab comes back into the bar that ends the page', () => {
  test('the review action bar on the Lead\'s page (Calculate is the last control)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1_366, height: 768 });
    const { code } = await leadWithTask(page, testInfo);
    expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
    expect(new URL(page.url()).origin, 'this case runs on the production server').toBe(new URL(PRODUCTION_URL).origin);
    await expect(page.locator('#review-actions')).toBeVisible();
    await waitUntilHydrated(page, '#review-calculate');
    await metered(page);
    await comesBackIntoTheBar(page, '#review-actions', 'review action bar');
  });

  test('the Engineer\'s calculate bar on SCR-05', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1_366, height: 768 });
    // The Lead makes the task (assigned to the E2E Engineer); the Engineer then opens it on its first part.
    const { code } = await leadWithTask(page, testInfo);
    await page.context().clearCookies();
    await signInWithoutThePage(page, E2E_ENGINEER.email, E2E_PASSWORD);
    expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
    expect(new URL(page.url()).origin, 'this case runs on the production server').toBe(new URL(PRODUCTION_URL).origin);
    await waitForForm(page);
    await expect(page.locator('[data-calculate-bar]')).toBeVisible();
    await waitUntilHydrated(page, '#calculate-button');
    await metered(page);
    await comesBackIntoTheBar(page, '[data-calculate-bar]', 'calculate bar');
  });
});
