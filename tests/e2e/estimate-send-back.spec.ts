import { expect, type Locator, type Page } from '@playwright/test';

import { approvedEstimate } from './support/approved-estimate';
import { readEstimateState, useFreshAddress } from './support/auth';
import { engineerWithEstimate, signInAs, signInAsLead } from './support/calculated-estimate';
import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { approveThroughTheApi, ignoreThroughTheApi, preparedEstimate, readReturn, sendBackThroughTheApi } from './support/sent-back';
import { test } from './support/test';

/**
 * CR-02 AQP-521 (Send back to Engineer; DL-523, FR-064; QLT-G-01 of the end review before G8; NFR-002, NFR-016 to NFR-018): the button, its dialog and what the page shows after, for a Lead at `/estimates/<code>`, at
 * 360x800, 768x1024 and 1366x768. Each test makes an Engineer of its own with an estimate that the Engineer has calculated **through the API** (`support/sent-back.ts`), so the 30 s of a test are spent on the send-back
 * and not on the page loads of the Engineer's screens. What it checks: the button is on a Prepared estimate and on no other (a Draft has none, an Approved one has Unlock); the dialog opens from it with focus on the
 * safe choice "Keep it prepared", asks for the reason, has no notice of what changed (a send-back has no preview), keeps focus inside, has no sideways scroll and no axe violation, and Escape sends nothing; an empty
 * reason and a reason over 500 characters show the shared rule's sentence under the field and send nothing; a good send-back shows "Sending back", then the Draft with the figures cleared in words, Recalculate as the
 * way on, Approve off and no Send back button, and the database holds the Draft, the calculation, and one audit entry with the reason; the Engineer then finds the estimate a Draft, editable, in the Open queue,
 * and sees no figure; an estimate approved in another window while the dialog was open is refused with the 409 and the page is drawn again as Approved with no audit entry; and an answer that never comes says it could
 * not confirm and leaves the estimate Prepared. The words are the product's (`unlock-texts.ts`, `review-texts.ts`), written out here and not imported. Every name and path is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const SLOW_MILLISECONDS = 800;
const SEND_BACK_ROUTE = '**/api/v1/estimates/*/send-back';
const REASON = 'The cutting length of the base plate is not what the drawing says.';
const INTRO = "Sending back returns the estimate to Draft, clears its figures and reopens the task in the Engineer's Open queue, so the inputs can be changed. It is logged with your reason.";
const REASON_HINT = 'Enter a reason. It is kept in the audit log.';
const UNCONFIRMED_START = 'We could not confirm that it was sent back.';
const CLEARED_TITLE = 'The total is cleared because an input changed.';
const CLEARED_BODY = 'Every calculated figure, on every row, is cleared with it. They show again after you press Recalculate. Until then Approve and lock and the Excel download stay off.';
const TILES_CLEARED = 'An input changed, so every calculated figure is cleared. Press Recalculate to see them again.';
const APPROVED_SENTENCE = 'This estimate is approved and locked. Unlock it first.';
const RUPEES = /^₹ [\d,]+\.\d{2}$/;
/** A rupee amount anywhere in a line: the Engineer's page has none (NFR-002). */
const MONEY = /₹ ?[\d,]+\.\d{2}/;

const tiles = (page: Page) => page.getByRole('region', { name: 'Totals' });
const sendBackButton = (page: Page) => page.locator('#review-send-back');
const dialogOf = (page: Page, code: string) => page.getByRole('alertdialog', { name: `Send back ${code} to the Engineer` });
const reasonOf = (dialog: Locator) => dialog.locator('#unlock-reason');
const submitOf = (dialog: Locator) => dialog.getByRole('button', { name: /^(Send back|Sending back)$/ });
const keepPreparedOf = (dialog: Locator) => dialog.getByRole('button', { name: 'Keep it prepared' });
const badgeOf = (page: Page) => page.locator('[data-slot="status-badge"]').first();
const clearedNotice = (page: Page) => page.getByRole('status').filter({ hasText: CLEARED_TITLE });

/**
 * DEF-168 (AQP-534; WCAG 2.2 SC 2.4.3 Focus Order): the first Tab press after the page is drawn again must go on from the notice that has focus, so it is not the body, not the "Skip to main content" link, and
 * it follows the notice in the document.
 */
async function expectTabGoesOnFrom(page: Page, notice: Locator): Promise<void> {
  await page.keyboard.press('Tab');
  const where = await notice.evaluate((element) => {
    const active = document.activeElement;
    return {
      body: active === null || active === document.body,
      skipLink: active?.matches('a[href="#main"]') ?? false,
      follows: active !== null && (element.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    };
  });
  expect(where).toEqual({ body: false, skipLink: false, follows: true });
}

/** A Prepared estimate (calculated by its Engineer through the API), opened as the Lead of the test, with the Send back button on and its script live. */
async function openedPrepared(page: Page, testInfo: Parameters<typeof preparedEstimate>[1]) {
  const prepared = await preparedEstimate(page, testInfo);
  const response = await page.goto(`/estimates/${prepared.code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${prepared.code}`);
  await expect(badgeOf(page)).toContainText('Prepared');
  await expect(sendBackButton(page)).toBeEnabled();
  await waitUntilHydrated(page, '#review-send-back');
  return prepared;
}

async function openDialog(page: Page, code: string): Promise<Locator> {
  await sendBackButton(page).click();
  const dialog = dialogOf(page, code);
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe('the button is on a Prepared estimate only', () => {
  test('a Draft that the Engineer has not calculated has no Send back button; its way on is Calculate', async ({ page }, testInfo) => {
    const { code } = await engineerWithEstimate(testInfo);
    await signInAsLead(page, testInfo);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
    await expect(badgeOf(page)).toContainText('Draft');
    // The page is drawn: its action bar has the Calculate button, and the Send back button is not there.
    await expect(page.locator('#review-calculate')).toHaveText('Calculate');
    await expect(sendBackButton(page)).toHaveCount(0);
  });

  test('an approved estimate has no Send back button; its way back is Unlock', async ({ page }, testInfo) => {
    const { code } = await approvedEstimate(page, testInfo);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
    await expect(badgeOf(page)).toContainText('Approved');
    await expect(page.locator('#review-unlock')).toBeEnabled();
    await expect(sendBackButton(page)).toHaveCount(0);
  });
});

test.describe('the dialog', () => {
  test('opens with focus on "Keep it prepared", asks for the reason, has no notice of what changed, keeps focus inside, scrolls no way sideways and has no axe violation; Escape sends nothing and gives focus back', async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    let sent = 0;
    await page.route(SEND_BACK_ROUTE, async (route) => {
      sent += 1;
      await route.continue();
    });
    await sendBackButton(page).focus();
    await page.keyboard.press('Enter');
    const dialog = dialogOf(page, code);
    await expect(dialog).toBeVisible();

    await expect(keepPreparedOf(dialog)).toBeFocused();
    await expect(dialog).toContainText(INTRO);
    await expect(dialog.getByLabel('Reason for sending back')).toBeVisible();
    await expect(dialog.getByText(REASON_HINT)).toBeVisible();
    await expect(reasonOf(dialog)).toHaveJSProperty('required', true);
    // A send-back is not an unlock: the dialog has no preview of what changed since an approval, and carries no figure.
    await expect(dialog).not.toContainText('since the approval');
    await expect(dialog).not.toContainText('₹');
    await expect(keepPreparedOf(dialog)).toBeEnabled();
    await expect(submitOf(dialog)).toBeEnabled();

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    // Tab stays inside the dialog: the reason, Keep it prepared, Send back, and round again.
    const inside = dialog.locator(':focus');
    for (let press = 0; press < 5; press += 1) {
      await page.keyboard.press('Tab');
      await expect(inside).toHaveCount(1);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(sendBackButton(page)).toBeFocused();
    expect(sent).toBe(0);
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
    expect((await readReturn(owner.id)).entries).toBe(0);
  });
});

test.describe('the reason', () => {
  test("an empty reason and a reason over 500 characters show the rule's sentence under the field, send nothing, and keep what was typed; focus goes to the field", async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    let sent = 0;
    await page.route(SEND_BACK_ROUTE, async (route) => {
      sent += 1;
      await route.continue();
    });
    const dialog = await openDialog(page, code);
    await submitOf(dialog).click();
    await expect(dialog.getByText('Enter a reason.', { exact: true })).toBeVisible();
    await expect(reasonOf(dialog)).toHaveAttribute('aria-invalid', 'true');
    await expect(reasonOf(dialog)).toBeFocused();

    // A reason of spaces is empty once trimmed.
    await reasonOf(dialog).fill('    ');
    await submitOf(dialog).click();
    await expect(dialog.getByText('Enter a reason.', { exact: true })).toBeVisible();

    const tooLong = 'x'.repeat(501);
    await reasonOf(dialog).fill(tooLong);
    await submitOf(dialog).click();
    await expect(dialog.getByText('Use 500 characters or fewer.', { exact: true })).toBeVisible();
    await expect(reasonOf(dialog)).toHaveValue(tooLong);
    await expect(reasonOf(dialog)).toBeFocused();
    expect(sent).toBe(0);
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
    expect((await readReturn(owner.id)).entries).toBe(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('a good send-back', () => {
  test('shows "Sending back" while it is under way, then the Draft with the figures cleared, Recalculate, Approve off and no Send back button; the database holds the Draft and one entry with the reason', async ({ page }, testInfo) => {
    const { code, owner, lead } = await openedPrepared(page, testInfo);
    await page.route(SEND_BACK_ROUTE, async (route) => {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, SLOW_MILLISECONDS);
      });
      await route.continue();
    });
    const dialog = await openDialog(page, code);
    await reasonOf(dialog).fill(`  ${REASON}  `);
    const answered = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${owner.id}/send-back`));
    await submitOf(dialog).click();
    await expect(dialog.getByRole('button', { name: 'Sending back' })).toBeDisabled();
    // The dialog cannot be dismissed while the request is under way.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    const response = await answered;
    expect(response.status()).toBe(200);
    // The answer is the new status and nothing else (NFR-002): no figure, no ID.
    expect(await response.json()).toEqual({ status: 'DRAFT' });

    await expect(dialog).toHaveCount(0);
    await expect(badgeOf(page)).toContainText('Draft');
    await expect(sendBackButton(page)).toHaveCount(0);
    // The figures are cleared, in words: the notice, the tiles and the parts tree say so, and no rupee figure is shown.
    const notice = clearedNotice(page);
    await expect(notice).toBeVisible();
    await expect(notice).toContainText(CLEARED_BODY);
    await expect(tiles(page)).toContainText('Cleared');
    await expect(tiles(page)).toContainText(TILES_CLEARED);
    await expect(tiles(page).getByText(RUPEES)).toHaveCount(0);
    await expect(page.getByText('How the total is built')).toHaveCount(0);
    // The way on is Recalculate; Approve is off until the figures are made again.
    await expect(page.locator('#review-calculate')).toHaveText('Recalculate');
    await expect(page.locator('#review-calculate')).toBeEnabled();
    await expect(page.locator('#review-approve')).toBeDisabled();

    // The Draft, the calculation it keeps, and one audit entry of the Lead with the reason as trimmed.
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 1 });
    expect(await readReturn(owner.id)).toEqual({ entries: 1, by: lead.id, before: { status: 'PREPARED' }, after: { status: 'DRAFT', reason: REASON } });
  });

  test('DEF-168: focus goes to the notice that says the total is cleared, not to the body, and the first Tab goes on from it', async ({ page }, testInfo) => {
    const { code } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();
    await expect(sendBackButton(page)).toHaveCount(0);
    await expect(badgeOf(page)).toContainText('Draft');

    const cleared = page.locator('#review-cleared-notice');
    await expect(cleared).toBeFocused();
    await expect(cleared).toHaveAttribute('tabindex', '-1');
    await expect(cleared).toContainText(CLEARED_TITLE);
    await expect(cleared.getByRole('status')).toHaveCount(1);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
    await expectTabGoesOnFrom(page, cleared);
  });

  test('the Engineer then finds the estimate a Draft that can be calculated again, in the Open queue, and sees no figure', async ({ page }, testInfo) => {
    const { code, owner } = await preparedEstimate(page, testInfo);
    // The Lead's send-back is made through the API, so the 30 s of this test are spent on the Engineer's side.
    expect(await sendBackThroughTheApi(page, owner.id, REASON)).toBe(200);

    await signInAs(page, owner);
    const own = await page.goto(`/estimates/${code}`);
    expect(own?.status()).toBe(200);
    await expect(page.locator('#calculate-button')).toHaveText('Calculate');
    await expect(badgeOf(page)).toContainText('Draft');
    await expect(page.getByText('Send back to Engineer')).toHaveCount(0);
    await expect(page.getByText(MONEY)).toHaveCount(0);

    // Open means Draft or Prepared: the queue follows the status, so the task is there with the word Draft.
    const queued = await page.goto('/queue');
    expect(queued?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('My tasks');
    const row = page.locator('[data-task-code]:visible', { hasText: code });
    await expect(row).toHaveCount(1);
    await expect(row.locator('[data-slot="status-badge"]')).toHaveText('Draft');
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 1 });
  });
});

test.describe('a refusal and a lost answer', () => {
  test('an estimate approved in another window while the dialog was open is not sent back: the 409 in the server\'s words, the page drawn again as Approved, and no audit entry', async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    // The same Lead presses Approve and lock in another window: the estimate is Approved.
    expect(await approveThroughTheApi(page, owner.id)).toBe(200);
    await reasonOf(dialog).fill(REASON);
    const answered = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${owner.id}/send-back`));
    await submitOf(dialog).click();
    const response = await answered;
    expect(response.status()).toBe(409);
    expect(await response.json()).toMatchObject({ code: 'ESTIMATE_APPROVED_IS_LOCKED', title: APPROVED_SENTENCE });

    // The page is out of date, so it is drawn again: the estimate is Approved and locked, and the button and its dialog are gone with it.
    await expect(page.locator('#review-approved-notice')).toBeVisible();
    await expect(badgeOf(page)).toContainText('Approved');
    await expect(sendBackButton(page)).toHaveCount(0);
    await expect(dialog).toHaveCount(0);
    expect(await readEstimateState(owner.id)).toEqual({ status: 'APPROVED', calculations: 1 });
    expect((await readReturn(owner.id)).entries).toBe(0);
  });

  test('DEF-168: after the 409 for an estimate approved in another window, focus is on the Approved notice and the first Tab goes on from it', async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    expect(await approveThroughTheApi(page, owner.id)).toBe(200);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();
    await expect(sendBackButton(page)).toHaveCount(0);

    const approved = page.locator('#review-approved-notice');
    await expect(approved).toBeFocused();
    await expect(approved).toHaveAttribute('tabindex', '-1');
    await expectTabGoesOnFrom(page, approved);
  });

  test('DEF-168: after the 409 for an estimate ignored in another window, focus is on the Ignored notice', async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    expect(await ignoreThroughTheApi(page, owner.id)).toBe(200);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();
    await expect(sendBackButton(page)).toHaveCount(0);

    const ignored = page.locator('#review-ignored-notice');
    await expect(ignored).toBeFocused();
    await expect(ignored).toHaveAttribute('tabindex', '-1');
  });

  test('DEF-168: after the 409 for an estimate sent back in another window (not prepared), focus is on the notice that says the total is cleared', async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    expect(await sendBackThroughTheApi(page, owner.id, REASON)).toBe(200);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();
    await expect(sendBackButton(page)).toHaveCount(0);

    await expect(page.locator('#review-cleared-notice')).toBeFocused();
    expect((await readReturn(owner.id)).entries).toBe(1);
  });

  test('an answer that never comes says it could not confirm, keeps the dialog and the reason, and leaves the estimate Prepared', async ({ page }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    await page.route(SEND_BACK_ROUTE, async (route) => {
      await route.abort('failed');
    });
    const dialog = await openDialog(page, code);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();

    await expect(dialog).toContainText(UNCONFIRMED_START);
    await expect(dialog).toContainText('An estimate can only be sent back once, so pressing again cannot send it back twice.');
    await expect(reasonOf(dialog)).toHaveValue(REASON);
    await expect(submitOf(dialog)).toBeEnabled();
    await expect(dialog).toBeVisible();
    await expect(badgeOf(page)).toContainText('Prepared');
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
    expect((await readReturn(owner.id)).entries).toBe(0);

    // DEF-168: the estimate is still Prepared and the button still there, so "Keep it prepared" gives focus back to it, and not to a notice or the heading.
    await keepPreparedOf(dialog).click();
    await expect(dialog).toHaveCount(0);
    await expect(sendBackButton(page)).toBeFocused();
  });
});
