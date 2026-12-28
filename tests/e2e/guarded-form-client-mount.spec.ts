import { expect, type Page } from '@playwright/test';

import { makeCustomer, newCustomerName, openCustomers, rowOf } from './support/customers';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * DEF-205 (AQP-572), the UX ruling's F-4, and reviewer-quality's QLT-04 (#1052): a form that the CLIENT draws (a dialog opened by a press, a page reached by a link inside the app) is never held. Only a form that is
 * in the server's HTML is held until it is hydrated, because only that form can be pressed before React has taken it. If a client-drawn form started disabled, its submit button would be dim for a frame, and on a
 * slow phone a person who pressed at once would press a dead button. The existing dialog cases would not see a frame of `disabled`, because Playwright's actionability check waits it out; so a MutationObserver
 * reads the button at the moment it is inserted, before the browser paints.
 */

const SUBMIT_IN_A_GUARDED_FORM = '[data-guarded-form] button[type="submit"]';

/** Starts recording, for every submit button of a guarded form that is added to the page from now on, whether it was disabled when it was added. */
async function recordInsertedSubmitButtons(page: Page): Promise<void> {
  await page.evaluate((selector) => {
    const seen: boolean[] = [];
    Reflect.set(window, '__insertedSubmitButtons', seen);
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          const found = node.matches(selector) ? [node, ...node.querySelectorAll(selector)] : [...node.querySelectorAll(selector)];
          for (const button of found) if (button instanceof HTMLButtonElement) seen.push(button.disabled);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }, SUBMIT_IN_A_GUARDED_FORM);
}

async function insertedSubmitButtons(page: Page): Promise<boolean[]> {
  return page.evaluate(() => {
    const seen: unknown = Reflect.get(window, '__insertedSubmitButtons');
    return Array.isArray(seen) ? seen.map(Boolean) : [];
  });
}

test.describe('a form the client draws is never held (F-4)', () => {
  test.use({ storageState: ADMIN_STATE });

  test('the New customer page, reached by the Add customer link inside the app, is drawn with its submit button enabled', async ({ page }) => {
    await openCustomers(page);
    await recordInsertedSubmitButtons(page);
    await page.locator('main a[data-action="add"]').click();
    await expect(page.getByRole('heading', { level: 1, name: 'New customer' })).toBeVisible();
    await expect(page.locator(SUBMIT_IN_A_GUARDED_FORM)).toBeVisible();
    const inserted = await insertedSubmitButtons(page);
    expect(inserted.length, 'the page\'s submit button was seen when it was added').toBeGreaterThan(0);
    expect(inserted, 'no submit button of a client-drawn form was disabled when it was added').not.toContain(true);
  });

  test('the customer page in edit mode, reached by the pencil inside the app, is drawn with its submit button enabled', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomers(page, customer.name);
    await recordInsertedSubmitButtons(page);
    await rowOf(page, customer.name).getByRole('button', { name: `Edit ${customer.name}` }).click();
    await expect(page.getByRole('heading', { level: 1, name: customer.name })).toBeVisible();
    await expect(page.locator(SUBMIT_IN_A_GUARDED_FORM)).toBeVisible();
    const inserted = await insertedSubmitButtons(page);
    expect(inserted.length, 'the page\'s submit button was seen when it was added').toBeGreaterThan(0);
    expect(inserted, 'no submit button of a client-drawn form was disabled when it was added').not.toContain(true);
  });
});
