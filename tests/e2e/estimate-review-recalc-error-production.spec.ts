import { expect } from '@playwright/test';

import { stopRoutes } from '../support/controls-route-handler';

import { useFreshAddress } from './support/auth';
import { waitUntilHydrated } from './support/design-system';
import { leadWithTask } from './support/production-lead';
import { PRODUCTION_URL } from './support/servers';
import { activeNow, focusAfterTheLastStop, nextStopAfter } from './support/tab-stops';
import { test } from './support/test';

/**
 * TL-23 (DL-849 (2), DL-857 (1e)) on the **production server** (`next start`, the build every user gets): after a failed press on Calculate, with the message shown and the refresh ended, Tab from the button goes past the last
 * stop of the page, and the focus is on the body (or on no element) and on nothing else, with no allowance. The development server's case (`estimate-review-recalc-error.spec.ts`) lets the focus be on the overlay host
 * the overlay's `<nextjs-portal>`, which the production build does not have (the case asserts the document has no `nextjs-portal` and no `script[data-nextjs-dev-overlay]`): this case is the proof that a real user's Tab never reaches an element of the page or a host that is not the browser's own. The state is the Lead's page of an
 * estimate never calculated, at 1366 x 768; the request is forced to answer 500. The Lead and the task are made through the API for this case alone, as in `estimate-review-production.spec.ts`. Every name and path is invented.
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

// A client address of this case's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const OWN_WIDTH = 'the width of this case is its own; it runs in the desktop project';
const RECALCULATE_ROUTE = '**/api/v1/estimates/*/recalculate';

test('TL-23 (DL-857 (1e)): never calculated, 1366 x 768, settled after a failed press: Tab past the last stop leaves the focus on the body, on the production server', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1_366, height: 768 });
  const { code } = await leadWithTask(page, testInfo);
  expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
  // The allowance of the development server's case cannot apply here: this is the production server.
  expect(new URL(page.url()).origin, 'this case runs on the production server').toBe(new URL(PRODUCTION_URL).origin);
  const button = page.locator('#review-calculate');
  await expect(page.locator('#review-actions')).toBeVisible();
  await waitUntilHydrated(page, '#review-calculate');
  await expect(page.locator('#review-actions [role="alert"]')).toHaveCount(0);
  // The page has no stop after the button (the same page as the development server's never-calculated state).
  expect(await nextStopAfter(page, 'review-calculate'), 'the page has no stop after Calculate before the error').toBe('none');

  try {
    await page.route(RECALCULATE_ROUTE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    await button.click();
    // Settled: the message is in the bar and the refresh that follows the failure has ended.
    await expect(page.locator('#review-actions [role="alert"]')).toHaveCount(1);
    await expect(button).toHaveAttribute('data-recalculating', 'false');
    await expect(button).toBeEnabled();
    await expect(button).toBeFocused();
    expect(await nextStopAfter(page, 'review-calculate'), 'the page has no stop after Calculate with the message shown').toBe('none');

    await page.keyboard.press('Tab');
    const reached = await activeNow(page);
    const after = await focusAfterTheLastStop(page);
    process.stdout.write(`[A] production Tab past the last stop: ${after.where}: ${after.facts}\n`);
    expect(after.where, `Tab went to ${reached}: on the production server the focus is on the body (or no element): ${after.facts}`).toBe('body');
    // DL-860 (b6): the production build draws no overlay, so the document has neither its portal nor its script.
    await expect(page.locator('nextjs-portal')).toHaveCount(0);
    await expect(page.locator('script[data-nextjs-dev-overlay]')).toHaveCount(0);
    await page.keyboard.press('Shift+Tab');
    await button.focus();
    await expect(button).toBeFocused();
  } finally {
    await stopRoutes(() => page.unrouteAll({ behavior: 'wait' }));
  }
});
