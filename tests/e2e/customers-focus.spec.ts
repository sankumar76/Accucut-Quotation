import { expect } from '@playwright/test';

import {
  ADD,
  EMAIL_FORMAT,
  errorSummary,
  expectSummaryFocused,
  FIRST_RATE,
  followSummaryLink,
  makeCustomer,
  NAME_REQUIRED,
  newCustomerName,
  openCustomerForEdit,
  openNewCustomer,
  PERCENT_RATE,
  RATE_DECIMALS,
  rateInput,
  rateRow,
  saveButton,
  SHORT_NAME_REQUIRED,
} from './support/customers';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';
import { afterOneFrame, pressWithKeyboard, recordFocus } from './support/treatments';

/**
 * STORY-02.02 T7 (AC-8; DL-135, DL-150 (8), the DEF-020 guard): where focus goes on SCR-12, at 360x800, 768x1024 and 1366x768 on the development server,
 * signed in as the E2E Admin.
 *
 *   - Focus moves only on a refusal (DL-135): a refusal that names two fields, then typing in the first. The whole focus sequence is recorded, because a
 *     single look at `document.activeElement` passes for a fault that takes focus a moment after the error appeared. The Add customer dialog and the
 *     customer's page each have one such test. This is the two-field case that the Treatment / Color form (one field) cannot make.
 *   - CR-04 story 14.01: the Add customer dialog is gone (the New customer page replaced it), so the read of the list after an add no longer exists; the read
 *     after a delete (the same `useReadAgain`, DL-153, DEF-020) keeps its own focus tests with the delete dialogs.
 *
 * Each test works on customers it makes for itself. The words are written out in `support/customers.ts`.
 */

test.use({ storageState: ADMIN_STATE });

test.describe('focus moves only on a refusal (DL-135)', () => {
  test('on the New customer page: after a refusal naming Short name, Customer name and E-mail, typing in the first keeps focus there and every letter; no element takes focus while typing', async ({ page }) => {
    await openNewCustomer(page);
    await page.getByLabel('E-mail').fill('not-an-address');
    // The button is pressed with the keyboard: leaving the E-mail field shows its format message (format rules run on blur), which moves the button under a pointer.
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    await expect(page.getByText(NAME_REQUIRED).first()).toBeVisible();
    await expect(page.getByText(EMAIL_FORMAT).first()).toBeVisible();
    await expectSummaryFocused(page, 3);
    await followSummaryLink(page, SHORT_NAME_REQUIRED, page.getByLabel('Short name'));

    const focusLog = await recordFocus(page);
    await page.keyboard.type('abcdef');
    await expect(page.getByLabel('Short name')).toBeFocused();
    await expect(page.getByLabel('Short name')).toHaveValue('abcdef');
    // Typing clears the message of the control typed in, and only that one: the other messages stay, and focus did not go to their fields.
    await expect(page.getByText(EMAIL_FORMAT).first()).toBeVisible();
    await expect(page.getByText(NAME_REQUIRED).first()).toBeVisible();
    await afterOneFrame(page);
    expect(focusLog).toEqual([]);
  });

  test("on the customer's page in edit mode: after a refusal naming two rates (three decimals on each), typing in the first keeps focus there and every letter; no element takes focus while typing", async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomerForEdit(page, customer);
    const first = rateInput(page, customer, FIRST_RATE);
    await first.fill('1.234');
    await rateInput(page, customer, PERCENT_RATE).fill('11.555');
    await saveButton(page).click();
    await expect(rateRow(page, FIRST_RATE).getByText(RATE_DECIMALS)).toBeVisible();
    await expect(rateRow(page, PERCENT_RATE).getByText(RATE_DECIMALS)).toBeVisible();
    await expectSummaryFocused(page, 2);
    await errorSummary(page).getByRole('link', { name: RATE_DECIMALS }).first().click();
    await expect(first).toBeFocused();

    const focusLog = await recordFocus(page);
    await first.press('ControlOrMeta+A');
    await page.keyboard.type('2.5');
    await expect(first).toBeFocused();
    await expect(first).toHaveValue('2.5');
    await expect(rateRow(page, FIRST_RATE).getByText(RATE_DECIMALS)).toHaveCount(0);
    await expect(rateRow(page, PERCENT_RATE).getByText(RATE_DECIMALS)).toBeVisible();
    await afterOneFrame(page);
    expect(focusLog).toEqual([]);
  });
});
