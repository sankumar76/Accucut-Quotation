import { expect, test, type Browser, type BrowserContext, type Page, type Response, type TestInfo } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../support/customer-canary';
import { defined } from '../support/defined';
import { canaryTaskCodeFor } from '../support/estimate-recipe';

// `useFreshAddress` is a helper of this suite whose name starts with `use` but is not a React hook; the alias keeps the hooks rule from reading it as one.
import { ensureCanaryCustomers, ensureCanaryMaterials, makeCanaryEstimateCalculable, readEstimateState, saveCanaryQuantity, setCanaryQuantity, useFreshAddress as setFreshAddress } from './support/auth';
import { horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { ALPHA_MATERIAL, control, expectFormAccessible, signInAsNewEngineer, waitForForm } from './support/part-form';

/**
 * STORY-05.12 T5 (AC-6, AC-9; UX-36; FR-104): the quantity warning on SCR-05 for an Engineer, at 360x800, 768x1024 and 1366x768 on the development server. Each test signs in as a person of its own
 * with a complete draft whose one part has 0 in QTY per Assy. The first press is answered with the 409 and the alert dialog "Check the quantity on 1 row" opens with focus on "Go back"; "Go back" and
 * Escape change nothing and leave the estimate a draft; a row's link takes the person to its field; "Calculate anyway" turns the page to "Prepared" with the one message; a list that changed in between
 * is shown with the words that say so and nothing is calculated; axe finds 0 violations with the dialog open; all of it by keyboard alone. The words are the UX spec's and the story's, written out
 * here and not imported, so a changed sentence fails a test. What the database holds is judged in `tests/integration/calc/warn.test.ts`. Every name and path is invented.
 */

/** Timestamps only (DL-631 (b)): the list reporter does not print hooks. Removed before the squash. */ // TIMING-TEMP
let timingTag = ''; // TIMING-TEMP
const stamp = (label: string): void => { process.stdout.write(`TIMING-TEMP ${timingTag} ${label} ${Date.now()}
`); }; // TIMING-TEMP

const SENTENCE = 'Cost will be calculated based on the input fields and sent for review/approval.';
const DIALOG_TITLE = 'Check the quantity on 1 row';
const DIALOG_DESCRIPTION = 'You can go back and change the count, or go ahead.';
const ROW_LINE = 'QTY per Assy is 0 on 1 Invented text. That row will cost 0 in this estimate.';
const CHANGED = 'The list changed. Something changed after you pressed Calculate, so this is the new list. Check it again.';
const ALPHA_CUSTOMER_ID = defined(CUSTOMER_CANARIES[0]).id;

const calculateButton = (page: Page) => page.locator('#calculate-button');
const dialog = (page: Page) => page.getByRole('alertdialog');
const goBack = (page: Page) => dialog(page).getByRole('button', { name: 'Go back', exact: true });
const goAhead = (page: Page) => dialog(page).getByRole('button', { name: 'Calculate anyway', exact: true });
const isCalculate = (response: Response): boolean => response.request().method() === 'POST' && /\/api\/v1\/estimates\/[^/]+\/calculate$/.test(new URL(response.url()).pathname);

/**
 * A context and a page of this case's own, signed in as nobody (the case signs in as a person of its own), at the project's width and address, for a serial group of one case whose set-up is the hook (DEF-158, DL-632 (b); the
 * pattern of `leave-guard-history.spec.ts`). The client address is this group's own, so the sign-in limit of one run never counts against another.
 */
async function warnedPage(browser: Browser, testInfo: TestInfo): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
  const { baseURL, viewport, hasTouch } = testInfo.project.use;
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    ...(baseURL === undefined ? {} : { baseURL }),
    ...(viewport === undefined ? {} : { viewport }),
    ...(hasTouch === undefined ? {} : { hasTouch }),
  });
  await setFreshAddress(context);
  return { context, page: await context.newPage() };
}

/**
 * Opens the workspace with a complete part that has 0 in QTY per Assy, as the database now has it. The database is made ready BEFORE the page is first opened, so the form is loaded once (it was loaded, written to and
 * reloaded): the customer, the Part kind and the complete inputs are the one write of `makeCanaryEstimateCalculable`, and the form is the same form with the same waits (DEF-158, a set-up cut that keeps every assertion).
 */
async function openWarned(page: Page, testInfo: TestInfo): Promise<{ readonly id: string }> {
  await ensureCanaryCustomers();
  await ensureCanaryMaterials();
  stamp('hook loaders'); // TIMING-TEMP
  const owner = await signInAsNewEngineer(page, testInfo);
  stamp('hook signed-in'); // TIMING-TEMP
  await makeCanaryEstimateCalculable(owner.id, ALPHA_MATERIAL.id, ALPHA_CUSTOMER_ID);
  stamp('hook calculable'); // TIMING-TEMP
  await setCanaryQuantity(owner.id, '0');
  stamp('hook quantity'); // TIMING-TEMP
  await page.goto(`/estimates/${canaryTaskCodeFor(owner.id)}`);
  stamp('hook goto'); // TIMING-TEMP
  await waitForForm(page);
  stamp('hook form'); // TIMING-TEMP
  await expect(control(page, 'E')).toBeEnabled();
  return owner;
}

/**
 * A serial group of one case on one page, its set-up in the group's hook (DEF-158, DL-632 (b); c3b's pattern, DL-404): the hook is `openWarned` and nothing else; `run` is the whole case, unbroken, with every assertion and wait it had.
 * The hook has its own limit and no reload lies between it and the case. A retry re-runs the group, hook included, with a person of its own. The case keeps its title.
 */
function warnedCase(group: string, title: string, run: (page: Page, owner: { readonly id: string }) => Promise<void>): void {
  test.describe(`${group} (DEF-158): a serial group of one case, its set-up in the hook`, () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let owner: { readonly id: string };

    test.beforeAll(async ({ browser }, testInfo) => {
      timingTag = `${testInfo.project.name} ${group}`; // TIMING-TEMP
      stamp('hook begin'); // TIMING-TEMP
      ({ context, page } = await warnedPage(browser, testInfo));
      stamp('hook page'); // TIMING-TEMP
      owner = await openWarned(page, testInfo);
      stamp('hook ready'); // TIMING-TEMP
    });

    test.afterAll(async () => {
      await context.close();
    });

    test(title, async () => {
      stamp('case begin'); // TIMING-TEMP
      await run(page, owner);
      stamp('case end'); // TIMING-TEMP
    });
  });
}

/** Presses Calculate with the mouse and waits for the answer. A press before the page has its scripts does nothing (the early tap, DEF-013), so the button is waited for first. */
async function pressAndExpectWarning(page: Page): Promise<void> {
  await waitUntilHydrated(page, '#calculate-button', 'onClick');
  stamp('case hydrated'); // TIMING-TEMP
  const answered = page.waitForResponse(isCalculate);
  await calculateButton(page).click();
  expect((await answered).status()).toBe(409);
  stamp('case 409'); // TIMING-TEMP
  await expect(dialog(page)).toBeVisible();
  stamp('case dialog'); // TIMING-TEMP
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  expect(await horizontalOverflow(page), 'the page scrolls sideways').toBeLessThanOrEqual(0);
}

test.describe('AC-6: the dialog names the row and offers the two choices', () => {
  warnedCase('first press', 'AC-6: the first press opens "Check the quantity on 1 row" with the sentence, the row as a link, "Go back" and "Calculate anyway", and writes nothing', async (page, owner) => {
    await pressAndExpectWarning(page);

    await expect(dialog(page).getByRole('heading', { name: DIALOG_TITLE })).toBeVisible();
    await expect(dialog(page)).toContainText(DIALOG_DESCRIPTION);
    await expect(dialog(page).getByRole('link', { name: ROW_LINE })).toBeVisible();
    await expect(goBack(page)).toBeVisible();
    await expect(goAhead(page)).toBeVisible();
    await expect(dialog(page)).not.toContainText(CHANGED);
    // The warning says nothing about rates, prices or formulas.
    expect((await dialog(page).innerText()).toLowerCase()).not.toMatch(/rate|price|formula/);

    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 0 });
    await expect(page.locator('[data-slot="status-badge"]').first()).toContainText('Draft');
  });

  warnedCase('go back', 'AC-6: "Go back" closes the dialog, changes nothing, leaves the estimate a draft and puts focus back on Calculate', async (page, owner) => {
    await pressAndExpectWarning(page);
    await goBack(page).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(calculateButton(page)).toBeFocused();
    await expect(calculateButton(page)).toHaveText('Calculate');
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 0 });
  });

  warnedCase('row link', 'AC-6: a row\'s link takes the person to its QTY per Assy field, and nothing is calculated', async (page, owner) => {
    await pressAndExpectWarning(page);
    await dialog(page).getByRole('link', { name: ROW_LINE }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(control(page, 'H')).toBeFocused();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 0 });
  });

  warnedCase('calculate anyway', 'AC-6: "Calculate anyway" answers exactly {status, message} and turns the page to "Prepared" with the one message', async (page, owner) => {
    await pressAndExpectWarning(page);
    const answered = page.waitForResponse(isCalculate);
    await goAhead(page).click();
    const response = await answered;
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: 'PREPARED', message: SENTENCE });

    await expect(dialog(page)).toHaveCount(0);
    const notice = page.locator('[data-calculate-prepared]');
    await expect(notice).toBeFocused();
    await expect(notice).toContainText(SENTENCE);
    await expect(page.locator('[data-slot="status-badge"]').first()).toContainText('Prepared');
    await expect(calculateButton(page)).toBeDisabled();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  });

  warnedCase('changed after the 409', 'AC-6 (AC-4): when something changed after the 409, "Calculate anyway" shows the new list with the words that say so, and nothing is calculated; the next press goes through', async (page, owner) => {
    await pressAndExpectWarning(page);
    // A save from another tab: the revision goes up, so the acknowledgement the dialog holds is stale.
    await saveCanaryQuantity(owner.id, '0');
    const asked = page.waitForResponse(isCalculate);
    await goAhead(page).click();
    expect((await asked).status()).toBe(409);
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toContainText(CHANGED);
    await expect(dialog(page).getByRole('link', { name: ROW_LINE })).toBeVisible();
    // Review SQR-01 of AQP-318: the new list is announced (a live region) and focus is back on the safe choice, not lost with the button that was pressed.
    await expect(dialog(page).getByRole('alert')).toContainText(CHANGED);
    await expect(goBack(page)).toBeFocused();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 0 });

    const answered = page.waitForResponse(isCalculate);
    await goAhead(page).click();
    expect((await answered).status()).toBe(200);
    await expect(calculateButton(page)).toHaveText('Prepared');
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  });
});

/** True for the press that carries the acknowledgement ("Calculate anyway"), false for the first press. */
const isAcknowledged = (request: { postData(): string | null }): boolean => request.postData()?.includes('acknowledge') === true;

test.describe('AC-6: what happens while "Calculate anyway" is on its way, and when it fails', () => {
  warnedCase('acknowledged press fails', 'AC-6 (review SQR-03 of AQP-318): when the acknowledged press fails, the dialog closes, the page says so and focus is on Calculate', async (page, owner) => {
    await pressAndExpectWarning(page);
    await page.route('**/api/v1/estimates/*/calculate', (route) => (isAcknowledged(route.request()) ? route.abort() : route.continue()));
    await goAhead(page).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByText('Calculate did not go through')).toBeVisible();
    await expect(calculateButton(page)).toBeFocused();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 0 });
  });

  warnedCase('held press', 'AC-6 (review SQR-04 of AQP-318): while "Calculate anyway" is on its way a row link does nothing, so the person is not taken to a field while the estimate is prepared under them', async (page, owner) => {
    await pressAndExpectWarning(page);
    // The acknowledged press is held at the server's door until the test lets it go.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/v1/estimates/*/calculate', async (route) => {
      if (isAcknowledged(route.request())) await held;
      await route.continue();
    });
    await goAhead(page).click();
    await expect(dialog(page).getByRole('link', { name: ROW_LINE })).toHaveAttribute('aria-disabled', 'true');
    // Playwright treats `aria-disabled` as disabled and would wait for it to clear, so the click is forced: it is a click a pointer or a screen reader can still make.
    await dialog(page).getByRole('link', { name: ROW_LINE }).click({ force: true });
    await expect(dialog(page)).toBeVisible();
    await expect(control(page, 'H')).not.toBeFocused();
    release();
    await expect(calculateButton(page)).toHaveText('Prepared');
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  });
});

test.describe('AC-9: keyboard, focus and accessibility', () => {
  warnedCase('keyboard', 'AC-9: by keyboard alone: Enter on Calculate opens the dialog with focus on "Go back"; Escape closes it with nothing sent; the next Enter and Tab to "Calculate anyway" submit', async (page, owner) => {
    await waitUntilHydrated(page, '#calculate-button', 'onClick');
    await calculateButton(page).focus();
    const asked = page.waitForResponse(isCalculate);
    await page.keyboard.press('Enter');
    expect((await asked).status()).toBe(409);
    await expect(dialog(page)).toBeVisible();
    // Focus starts on the safe choice.
    await expect(goBack(page)).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(calculateButton(page)).toBeFocused();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 0 });

    const askedAgain = page.waitForResponse(isCalculate);
    await page.keyboard.press('Enter');
    expect((await askedAgain).status()).toBe(409);
    await expect(goBack(page)).toBeFocused();
    // The focus stays inside the dialog: Tab goes from "Go back" to "Calculate anyway" (the row link comes before them in the order of the page).
    await page.keyboard.press('Tab');
    await expect(goAhead(page)).toBeFocused();
    const answered = page.waitForResponse(isCalculate);
    await page.keyboard.press('Enter');
    expect((await answered).status()).toBe(200);
    await expect(page.locator('[data-calculate-prepared]')).toBeFocused();
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  });

  warnedCase('axe', 'AC-9: axe finds 0 violations with the dialog open and in the list that changed, and the page does not scroll sideways', async (page, owner) => {
    await pressAndExpectWarning(page);
    await expectFormAccessible(page);
    await expectNoSidewaysScroll(page);

    await saveCanaryQuantity(owner.id, '0');
    const asked = page.waitForResponse(isCalculate);
    await goAhead(page).click();
    expect((await asked).status()).toBe(409);
    await expect(dialog(page)).toContainText(CHANGED);
    await expectFormAccessible(page);
    await expectNoSidewaysScroll(page);
  });
});
