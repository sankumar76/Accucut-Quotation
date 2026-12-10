import { expect, type Browser, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test';

import { readEstimateState, saveCanaryQuantity, useFreshAddress, useFreshAddress as setFreshAddress } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import { APPROVED_PRICE, approvedEstimate, cancelThroughTheApi, readUnlock, signInAsTheAdmin, unlockThroughTheApi } from './support/approved-estimate';
import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { defined } from '../support/defined';
import { DEVELOPMENT_URL } from './support/servers';
import { ignoreThroughTheApi } from './support/sent-back';
import { traceWrites, traceWritesOfEachCase } from './support/write-trace'; // [AQP-561 writes]
import { test } from './support/test';

/**
 * STORY-06.08 (AC-1 to AC-5, AC-7, AC-9 to AC-12; FR-063, NFR-002, NFR-016 to NFR-018): Unlock, SCR-09 and SCR-06 after it, for a Lead at `/estimates/<code>`, at 360x800, 768x1024 and 1366x768. Each test makes an
 * Engineer of its own with an estimate and has it calculated and approved **through the API** (`support/approved-estimate.ts`), so the 30 s of a test are spent on the unlock and not on the three page loads
 * of the approval. What it checks: the dialog opens from the Unlock button with focus on the safe choice, the required reason and the notice of what changed since the approval, keeps focus inside, has no
 * sideways scroll and no axe violation; an empty reason and a reason over 500 characters show the spec's sentence under the field and send nothing; a good unlock shows "Unlocking", then the Draft with the
 * notice (who, when, why, the figures still the approval's, the price approved earlier, whose queue), BO labelled "Approved earlier", Recalculate as the primary action and Approve off; the Engineer then
 * sees the estimate editable and no price (a test of its own, after the Lead's, on the same estimate: DEF-043); an input changed after the unlock clears every figure but not BO, and a Recalculate brings the estimate back to Prepared; a deleted customer stops the dialog
 * before the reason is typed; and an estimate unlocked in another window while the dialog was open is not unlocked twice. The unlocks are made by Leads of the tests' own, never by the Admin, so the audit
 * screen's list of "Approval cancelled" (no story has raised it yet) is not touched. The words are the UX spec's (v0.31), written out here and not imported. Every name and path is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

traceWritesOfEachCase(); // [AQP-561 writes]

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const SLOW_MILLISECONDS = 800;
const UNLOCK_ROUTE = '**/api/v1/estimates/*/unlock';
const PREVIEW_ROUTE = '**/api/v1/estimates/*/unlock-preview';
const REASON = 'The customer asked for a new fixture.';
const NOTHING_OR_CHANGED = /Nothing has changed in the configuration or the rates since approval\.|Things have changed since this estimate was approved\./;
const FIGURES_CURRENT = 'The figures below are still the ones from the approval.';
const FIGURES_CLEARED = 'An input has changed since, so every calculated figure is cleared. Recalculate to bring them up to date.';
const PRICE_STAYS = 'The price approved earlier stays until a new approval replaces it.';
const CUSTOMER_DELETED = 'The customer chosen for this estimate was deleted, so the estimate cannot be unlocked. The approval was not changed.';
const RUPEES_APPROVED = '₹ 48,271.37';

const tiles = (page: Page) => page.getByRole('region', { name: 'Totals' });
const unlockButton = (page: Page) => page.locator('#review-unlock');
const dialogOf = (page: Page, code: string) => page.getByRole('alertdialog', { name: `Unlock ${code}` });
const reasonOf = (dialog: Locator) => dialog.locator('#unlock-reason');
const submitOf = (dialog: Locator) => dialog.getByRole('button', { name: /^(Unlock|Unlocking)$/ });
const keepLockedOf = (dialog: Locator) => dialog.getByRole('button', { name: 'Keep it locked' });
const noticeOf = (page: Page) => page.locator('#review-unlocked-notice');

/** An estimate approved through the API, then opened as the Lead who approved it, with the Unlock button on and its script live. */
async function openedApproved(page: Page, testInfo: Parameters<typeof approvedEstimate>[1]) {
  const approved = await approvedEstimate(page, testInfo);
  const response = await page.goto(`/estimates/${approved.code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${approved.code}`);
  await expect(unlockButton(page)).toBeEnabled();
  await waitUntilHydrated(page, '#review-unlock');
  return approved;
}

async function openDialog(page: Page, code: string): Promise<Locator> {
  await unlockButton(page).click();
  const dialog = dialogOf(page, code);
  await expect(dialog).toBeVisible();
  return dialog;
}

/**
 * A browser context and a page of a hook (DEF-206, AQP-573; DL-688 (1)): the set-up of a serial group of one case or of a pair runs in its `beforeAll`, which has a limit of its own, on one page, as AC-5's group below does (DL-667 (2)(iv)).
 * The context has no sign-in and a client address of its own, like the cases' own, and the write trace of the group's cases is kept (`[AQP-561 writes]`).
 */
async function newGroupPage(browser: Browser, testInfo: TestInfo): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
  const { baseURL, viewport, hasTouch } = testInfo.project.use;
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    ...(baseURL === undefined ? {} : { baseURL }),
    ...(viewport === undefined ? {} : { viewport }),
    ...(hasTouch === undefined ? {} : { hasTouch }),
  });
  await setFreshAddress(context);
  traceWrites(context); // [AQP-561 writes]
  return { context, page: await context.newPage() };
}

/** The phase lines of DEF-206 (AQP-573), print-only: how long each part of a group took, counted from `begin`. The list reporter does not print hooks. They stay until DEF-206 closes. */
function phaseStamps(): { readonly begin: () => void; readonly at: (testInfo: TestInfo, label: string) => void } { // [AQP-573 phases]
  let begun = 0; // [AQP-573 phases]
  return {
    begin: () => { begun = Date.now(); }, // [AQP-573 phases]
    at: (testInfo, label) => { process.stdout.write(`[AQP-573 phases] ${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | ${label} | +${String(Date.now() - begun)} ms\n`); }, // [AQP-573 phases]
  };
}

/**
 * DEF-206 tier 1 (AQP-573; DL-688 (1)): this case took 28.4 s raw at [tablet], at the head of shard 4 (the cold compile of the review page), under the 30 s limit. Its set-up (the estimate approved through the API and the review page opened as the
 * Lead) is the hook of a serial group of this one case, on one page, as AC-5's is below: the hook has a limit of its own, so a cold compile counts against it and not against the case. The case keeps every statement it had, in its order,
 * from the route to the last read of the store, with every assertion unchanged; no time-out, retry, `slow()` or wait change. A retry re-runs the group, hook included. The `[AQP-573 phases]` lines stay until DEF-206 closes.
 */
test.describe('AC-1, AC-9: the dialog', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let approved: Awaited<ReturnType<typeof openedApproved>> | undefined;
  const phases = phaseStamps(); // [AQP-573 phases]

  test.beforeAll(async ({ browser }, testInfo) => {
    ({ context, page } = await newGroupPage(browser, testInfo));
    phases.begin(); // [AQP-573 phases]
    approved = await openedApproved(page, testInfo);
    phases.at(testInfo, 'AC-1 hook: the estimate approved through the API, the review page opened'); // [AQP-573 phases]
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('opens with focus on "Keep it locked", asks for the reason, tells what changed since the approval, keeps focus inside, scrolls no way sideways and has no axe violation; Escape sends nothing and gives focus back', async ({}, testInfo) => {
    phases.at(testInfo, 'AC-1 case begin'); // [AQP-573 phases]
    const { code, owner } = defined(approved, 'the approved estimate');
    let sent = 0;
    await page.route(UNLOCK_ROUTE, async (route) => {
      sent += 1;
      await route.continue();
    });
    await unlockButton(page).focus();
    await page.keyboard.press('Enter');
    const dialog = dialogOf(page, code);
    await expect(dialog).toBeVisible();

    await expect(keepLockedOf(dialog)).toBeFocused();
    await expect(dialog).toContainText(`Unlocking returns the estimate to Draft so inputs can be changed, and reopens the task in`);
    await expect(dialog).toContainText(`${owner.name}'s Open queue. The unlock is logged with your reason.`);
    await expect(dialog.getByLabel('Reason for unlocking')).toBeVisible();
    await expect(dialog.getByText('Enter a reason. It is kept in the audit log.')).toBeVisible();
    await expect(reasonOf(dialog)).toHaveJSProperty('required', true);
    // The notice of what changed is the preview's answer: counts and version numbers, never a value. The shared database may have moved since, so either of its two sentences is the right one.
    await expect(dialog.getByText(NOTHING_OR_CHANGED)).toBeVisible();
    await expect(dialog).not.toContainText('₹');
    await expect(keepLockedOf(dialog)).toBeEnabled();
    await expect(submitOf(dialog)).toBeEnabled();

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    // Tab stays inside the dialog: the reason, Keep it locked, Unlock, and round again.
    const inside = dialog.locator(':focus');
    for (let press = 0; press < 5; press += 1) {
      await page.keyboard.press('Tab');
      await expect(inside).toHaveCount(1);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(unlockButton(page)).toBeFocused();
    expect(sent).toBe(0);
    expect(await readEstimateState(owner.id)).toEqual({ status: 'APPROVED', calculations: 1 });
    phases.at(testInfo, 'AC-1 case end'); // [AQP-573 phases]
  });
});

test.describe('AC-4: the reason', () => {
  test('an empty reason and a reason over 500 characters show the spec\'s sentence under the field, send nothing, and keep what was typed; focus goes to the field', async ({ page }, testInfo) => {
    const { code, owner } = await openedApproved(page, testInfo);
    let sent = 0;
    await page.route(UNLOCK_ROUTE, async (route) => {
      sent += 1;
      await route.continue();
    });
    const dialog = await openDialog(page, code);
    await submitOf(dialog).click();
    await expect(dialog.getByText('Enter a reason.', { exact: true })).toBeVisible();
    await expect(reasonOf(dialog)).toHaveAttribute('aria-invalid', 'true');
    await expect(reasonOf(dialog)).toBeFocused();

    const tooLong = 'x'.repeat(501);
    await reasonOf(dialog).fill(tooLong);
    await submitOf(dialog).click();
    await expect(dialog.getByText('Use 500 characters or fewer.', { exact: true })).toBeVisible();
    await expect(reasonOf(dialog)).toHaveValue(tooLong);
    await expect(reasonOf(dialog)).toBeFocused();
    expect(sent).toBe(0);
    expect(await readEstimateState(owner.id)).toEqual({ status: 'APPROVED', calculations: 1 });
    expect((await readUnlock(owner.id))?.unlockedBy).toBeNull();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('AC-2, AC-3, AC-7, AC-11: a good unlock', () => {
  // DEF-043 (AQP-346, DL-370): one test did the Lead's unlock through the dialog and then the Engineer's page load, and at 360 px on a loaded runner the whole of it passed 30 s at the Engineer's
  // last step (`#calculate-button`). The two halves are now two tests, each with its own 30 s, and every assertion of the one test is in one of them. They are a serial group because the Engineer half
  // reads the estimate the Lead half unlocked: a test of its own would make two more people (an Engineer and a Lead) in a shard whose `users.spec.ts:58` counts every person made before it (DEF-053,
  // DL-367). A serial group retries together, so a retry makes its estimate again. No other test of the file reads the variable.
  let unlocked: { readonly code: string; readonly owner: Awaited<ReturnType<typeof approvedEstimate>>['owner'] } | undefined;

  // DEF-206 tier 1 (AQP-573; DL-688 (1)): the Lead half took 25.4 s raw at [tablet], at the head of shard 4. Its set-up (the estimate approved through the API and the review page opened as the Lead) is the hook of this serial pair, on one
  // page, as AC-5's is below, so a cold compile counts against the hook's own limit and not the case's. The pair keeps its two tests and every statement of both, in their order; the Engineer half signs in on its own page, as before.
  test.describe('the Lead, then the Engineer', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let approved: Awaited<ReturnType<typeof openedApproved>> | undefined;
    const phases = phaseStamps(); // [AQP-573 phases]

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await newGroupPage(browser, testInfo));
      phases.begin(); // [AQP-573 phases]
      approved = await openedApproved(page, testInfo);
      phases.at(testInfo, 'AC-2 hook: the estimate approved through the API, the review page opened'); // [AQP-573 phases]
    });

    test.afterAll(async () => {
      await context.close();
    });


    test('shows "Unlocking" while it is under way, then the Draft with the notice, BO "Approved earlier", Recalculate and Approve off', async ({}, testInfo) => {
      phases.at(testInfo, 'AC-2 case begin'); // [AQP-573 phases]
      const { code, owner, lead } = defined(approved, 'the approved estimate');
      await page.route(UNLOCK_ROUTE, async (route) => {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, SLOW_MILLISECONDS);
        });
        await route.continue();
      });
      const dialog = await openDialog(page, code);
      await reasonOf(dialog).fill(`  ${REASON}  `);
      const answered = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${owner.id}/unlock`));
      await submitOf(dialog).click();
      await expect(dialog.getByRole('button', { name: 'Unlocking' })).toBeDisabled();
      // The dialog cannot be dismissed while the request is under way.
      await page.keyboard.press('Escape');
      await expect(dialog).toBeVisible();
      const response = await answered;
      expect(response.status()).toBe(200);
      expect(Object.keys((await response.json()) as object).sort()).toEqual(['status', 'unlockedAt']);

      await expect(dialog).toHaveCount(0);
      const notice = noticeOf(page);
      await expect(notice).toBeVisible();
      await expect(notice).toContainText(`by ${lead.name}.`);
      await expect(notice).toContainText(/Unlocked on \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} IST by /);
      await expect(notice).toContainText(`Reason: ${REASON}`);
      await expect(notice).toContainText(FIGURES_CURRENT);
      await expect(notice).toContainText(PRICE_STAYS);
      await expect(notice).toContainText(`The task is back in ${owner.name}'s Open queue.`);
      await expect(notice).toBeFocused();
      // BO is the price approved earlier, labelled so; Approve is off until the figures are made again; Recalculate is the way on, though the figures are current (AC-11).
      await expect(tiles(page)).toContainText(RUPEES_APPROVED);
      await expect(tiles(page)).toContainText('Approved earlier');
      await expect(page.locator('#review-approve')).toBeDisabled();
      await expect(page.locator('#review-calculate')).toHaveText('Recalculate');
      await expect(page.locator('#review-calculate')).toBeEnabled();
      await expect(unlockButton(page)).toHaveCount(0);
      expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 1 });
      expect(await readUnlock(owner.id)).toEqual({ approvedPrice: APPROVED_PRICE, unlockedBy: lead.id, reason: REASON, entries: 1 });
      unlocked = { code, owner };
      // STORY-07.07: Download is now the link (no reason line under it), so the page is shorter and the focused notice leaves the folder link half behind the sticky top bar at 768 px. The scan reads the page where it stands, so it is made from the top, as after a page load (the same step as insert-field.spec.ts).
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectNoAxeViolations(page);
      phases.at(testInfo, 'AC-2 case end'); // [AQP-573 phases]
    });

    test('AC-7: the Engineer finds the estimate the Lead unlocked editable again and sees no price', async ({ page }) => {
      const left = unlocked;
      if (left === undefined) throw new Error('The Lead half left no unlocked estimate to read.');
      const { code, owner } = left;
      // AC-7: the Engineer, on an address of its own and with no page of the Lead's before it, finds the estimate editable again and sees no price (NFR-002).
      await signInAs(page, owner);
      const own = await page.goto(`/estimates/${code}`);
      expect(own?.status()).toBe(200);
      await expect(page.locator('#calculate-button')).toHaveText('Calculate');
      await expect(page.getByText('Approved and locked.', { exact: true })).toHaveCount(0);
      await expect(page.getByText('48,271.37')).toHaveCount(0);
      await expect(page.getByText('Approved Quote Price')).toHaveCount(0);
      await expect(page.getByText('Approved earlier')).toHaveCount(0);
    });
  });

  test('an input changed after the unlock clears every figure but not BO; a Recalculate brings the estimate back to Prepared with Approve on', async ({ page }, testInfo) => {
    // Slow by what it does (AQP-541, DEF-175, W-939): approve, unlock, save an input, reload, then a Recalculate and the page's redraw before Approve comes back on, as
    // the long cases of estimate-tree.spec.ts (AQP-340). Measured on attempt 1: 14.7 to 22.4 s on normal shards at three widths, and 30.3 s, ended by the 30 s budget, on slow
    // shard 2 at [mobile] (master push 47529033886, PR run 47531674656) while the 15 s wait for Approve was still running. Three times the default, for this test only.
    test.slow();
    const { code, owner } = await openedApproved(page, testInfo);
    // Another window unlocks, and an input changes: the page is read after both.
    expect(await unlockThroughTheApi(page, owner.id, REASON)).toBe(200);
    await saveCanaryQuantity(owner.id, '7');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);

    const notice = noticeOf(page);
    await expect(notice).toContainText(FIGURES_CLEARED);
    await expect(notice).not.toContainText(FIGURES_CURRENT);
    // AC-12: BO still shows the price approved earlier, while BL and every calculated figure is cleared.
    await expect(tiles(page)).toContainText(RUPEES_APPROVED);
    await expect(tiles(page)).toContainText('Approved earlier');
    await expect(page.locator('#review-approve')).toBeDisabled();
    await expect(page.locator('#review-calculate')).toHaveText('Recalculate');
    await waitUntilHydrated(page, '#review-calculate');

    await page.locator('#review-calculate').click();
    await expect(page.locator('#review-approve')).toBeEnabled();
    await expect(notice).toHaveCount(0);
    await expect(tiles(page)).toContainText('Approved earlier');
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 2 });
  });
});

test.describe('AC-10: a customer deleted after the approval', () => {
  test('the preview\'s 409 stops the dialog before the reason is typed: the server\'s sentence in a danger alert with focus on it, Unlock off, and "Keep it locked" is the way out', async ({ page }, testInfo) => {
    const { code, owner } = await openedApproved(page, testInfo);
    await page.route(PREVIEW_ROUTE, async (route) => {
      await route.fulfill({
        status: 409,
        contentType: 'application/problem+json',
        body: JSON.stringify({ type: 'about:blank', title: CUSTOMER_DELETED, status: 409, code: 'CUSTOMER_DELETED' }),
      });
    });
    const dialog = await openDialog(page, code);
    const alert = dialog.locator('#unlock-blocked-alert');
    await expect(alert).toContainText(CUSTOMER_DELETED);
    await expect(alert).toBeFocused();
    await expect(submitOf(dialog)).toBeDisabled();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    await keepLockedOf(dialog).click();
    await expect(dialog).toHaveCount(0);
    await expect(unlockButton(page)).toBeFocused();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'APPROVED', calculations: 1 });
  });
});

/**
 * DEF-206 tier 1 (AQP-573; DL-667 (2)(iv)): this case needed 27.4 s raw (30.6 s and a time-out at `#review-unlocked-notice` on attempt 1 of a `master` push, draw 1.582). Its set-up (the estimate approved through the API and the
 * review page opened as the Lead; then the dialog opened) is the hooks of a serial group of this one case, on one page, as c3b's is (DL-404; DEF-191's pattern, DL-631 (b), DL-634 (a)): each hook has its own limit. The case keeps every
 * statement it had from the notice of what changed to the last read of the store, in its order, with every assertion unchanged; no time-out, retry, `slow()` or wait change. A retry re-runs the group, hooks included. The phase lines
 * `[AQP-573 phases]` say how long each part took (the list reporter does not print hooks); the write trace `[AQP-561 writes]` prints the case's writes if it fails (DL-667 (2)(iv): a write unanswered or answered but not shown
 * moves the case to DEF-194 under its Sev-2 line). Both stay until their DEFs close.
 */
test.describe('AC-5: an estimate unlocked in another window while the dialog was open (DEF-206: a serial group of one case, its set-up in the hooks)', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let approved: Awaited<ReturnType<typeof openedApproved>> | undefined;
  let dialog: Locator;
  let begun = 0; // [AQP-573 phases]
  const phase = (label: string): void => { process.stdout.write(`[AQP-573 phases] ${label} | +${String(Date.now() - begun)} ms\n`); }; // [AQP-573 phases]

  test.beforeAll(async ({ browser }, testInfo) => {
    const { baseURL, viewport, hasTouch } = testInfo.project.use;
    context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
      ...(baseURL === undefined ? {} : { baseURL }),
      ...(viewport === undefined ? {} : { viewport }),
      ...(hasTouch === undefined ? {} : { hasTouch }),
    });
    await useFreshAddress(context);
    traceWrites(context); // [AQP-561 writes]
    page = await context.newPage();
    begun = Date.now(); // [AQP-573 phases]
    approved = await openedApproved(page, testInfo);
    phase(`${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | hook 1: the estimate approved through the API, the review page opened`); // [AQP-573 phases]
  });

  test.beforeAll(async ({}, testInfo) => {
    dialog = await openDialog(page, defined(approved, 'the approved estimate').code);
    phase(`${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | hook 2: the dialog opened`); // [AQP-573 phases]
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('is not unlocked twice: the second press is the 409, the page is drawn again, and the notice holds the first reason', async ({}, testInfo) => {
    phase(`${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | case begin`); // [AQP-573 phases]
    const { owner, lead } = defined(approved, 'the approved estimate');
    await expect(dialog.getByText(NOTHING_OR_CHANGED)).toBeVisible();
    // Someone presses Unlock in another window: the estimate is a Draft.
    expect(await unlockThroughTheApi(page, owner.id, 'Done in another window.')).toBe(200);
    await reasonOf(dialog).fill('Done in this window.');
    await submitOf(dialog).click();

    const notice = noticeOf(page);
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('Reason: Done in another window.');
    await expect(notice).not.toContainText('Done in this window.');
    await expect(dialog).toHaveCount(0);
    expect(await readUnlock(owner.id)).toEqual({ approvedPrice: APPROVED_PRICE, unlockedBy: lead.id, reason: 'Done in another window.', entries: 1 });
    phase(`${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | case end`); // [AQP-573 phases]
  });
});

/**
 * DEF-170 (AQP-536; WCAG 2.2 SC 2.4.3 Focus Order): when the Unlock press is refused because the estimate changed in another window (the approval was cancelled, or the estimate was ignored), the page is drawn again
 * without the Unlock button and without the notice of an unlock. Focus must then go to the place that says what is true now (the Ignored notice, or the page heading when there is none), not to the body, and the
 * first Tab press must not restart at the top of the page: it lands inside `main` and not on the "Skip to main content" link.
 */
async function expectFirstTabInsideMain(page: Page): Promise<void> {
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => {
    const active = document.activeElement;
    return { skipLink: active?.matches('a[href="#main"]') ?? false, inMain: active?.closest('main#main') != null };
  });
  expect(where).toEqual({ skipLink: false, inMain: true });
}

/** The Admin cancels the estimate's approval in a browser context of its own (another window), so the Lead's page and its open dialog stay as they are. The context is closed afterwards. */
async function cancelledBeside(browser: Browser, ownerId: string): Promise<void> {
  const context = await browser.newContext({ baseURL: DEVELOPMENT_URL, storageState: { cookies: [], origins: [] } });
  try {
    await setFreshAddress(context);
    const beside = await context.newPage();
    await signInAsTheAdmin(beside);
    expect(await cancelThroughTheApi(beside, ownerId, 'Cancelled in another window.'), "the Admin's cancel").toBe(200);
  } finally {
    await context.close();
  }
}

test.describe('DEF-170: where focus goes when the Unlock press is refused and the page is drawn again', () => {
  test('an approval cancelled in another window: the press is the 409, focus goes to the page heading and not the body, and the first Tab goes on inside main', async ({ page, browser }, testInfo) => {
    const { code, owner } = await openedApproved(page, testInfo);
    const dialog = await openDialog(page, code);
    await cancelledBeside(browser, owner.id);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();

    // The page is drawn again as a Draft with its approval cancelled: the Unlock button and its dialog are gone, and no notice of an unlock is drawn, so the heading is where focus goes.
    await expect(dialog).toHaveCount(0);
    await expect(unlockButton(page)).toHaveCount(0);
    await expect(noticeOf(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expectFirstTabInsideMain(page);
  });

  test('an estimate ignored in another window: the press is the 409, focus goes to the Ignored notice and not the body, and the first Tab goes on inside main', async ({ page }, testInfo) => {
    const { code, owner } = await openedApproved(page, testInfo);
    const dialog = await openDialog(page, code);
    expect(await ignoreThroughTheApi(page, owner.id)).toBe(200);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();

    await expect(dialog).toHaveCount(0);
    await expect(unlockButton(page)).toHaveCount(0);
    const ignored = page.locator('#review-ignored-notice');
    await expect(ignored).toBeFocused();
    await expect(ignored).toHaveAttribute('tabindex', '-1');
    await expectFirstTabInsideMain(page);
  });
});
