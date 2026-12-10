import { expect, type Browser, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test';
import { z } from 'zod';

import { createDisposableUser, readApproval, readEstimateState, useFreshAddress, useFreshAddress as setFreshAddress } from './support/auth';
import { APPROVED_PRICE } from './support/approved-estimate';
import { calculateAsEngineer, calculateWithoutThePage, engineerWithEstimate, signInAs, signInAsLead } from './support/calculated-estimate';
import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { DEVELOPMENT_URL } from './support/servers';
import { traceWritesOfEachCase } from './support/write-trace'; // [AQP-561 writes]
import { test } from './support/test';

/**
 * STORY-06.07 (AC-1 to AC-8; FR-103, FR-011, FR-062, D-18; NFR-002, NFR-016 to NFR-018): a price that differs from the calculated total, with an optional reason, in SCR-08 and SCR-06, for a Lead at
 * `/estimates/<code>`, at 360x800, 768x1024 and 1366x768. Each test makes an Engineer of its own with an estimate (the recipe of the confidentiality scan), has the Engineer calculate it through the portal, and
 * opens the same address as a Lead. What they check: the warning that names the difference and the reason field (label, hint) appear only while the price differs, and go when it is the total again; no sideways
 * scroll and no axe violation in that state; an override with no reason and one with a reason are kept (the row and the audit entry, read from the database) and shown next to BO in the spec's words; a reason
 * over 500 characters, or holding a hidden character, is refused under its field in the browser and by the server with what was typed kept; a price equal to the total is no override and sends and keeps no
 * reason; a price of 0 is accepted; the Engineer sees neither the reason nor the difference. The words are the UX spec's (v0.30), written out here and not imported. Every name and path is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

traceWritesOfEachCase(); // [AQP-561 writes]

// Test IDs: the ids of the review's button, notice and the dialog's two fields (`approve-ids.ts`, `approve-dialog.tsx`), written once.
const APPROVE_BUTTON_ID = '#review-approve';
const APPROVED_NOTICE_ID = '#review-approved-notice';
const PRICE_FIELD_ID = '#approve-price';
const REASON_FIELD_ID = '#approve-reason';
const APPROVE_ROUTE = '**/api/v1/estimates/*/approve';

const RUPEES = /^₹ [\d,]+\.\d{2}$/;
const PAISE_DIGITS = 2;
const HALF_RUPEE = 50n;
const ONE_PAISA = 1n;
const MAX_REASON = 500;
const ONE_OVER = MAX_REASON + 1;

const INFO_LINE = 'If you change the price, the difference is recorded as an override. You can add a reason for it; the reason is optional.';
const NOTE_TAIL = 'A different price is recorded as an override with your name, the time, the calculated total, the price you set and your reason, if you give one.';
const REASON_LABEL = 'Reason for the different price (Optional)';
const REASON_HINT = 'You can leave this empty. If you give one, it is kept with the override in the audit log and shown next to the Approved Quote Price. Up to 500 characters.';
const TOO_LONG_MESSAGE = 'Use 500 characters or fewer.';
const HIDDEN_CHARACTER_MESSAGE = 'Use letters, numbers and punctuation only.';
const PRICE_MESSAGE = 'Enter a price in rupees, 0 or more, with up to 2 decimals.';
const NO_REASON_GIVEN = 'No reason given.';
const JSON_HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
const costsShape = z.object({ calculationId: z.string().min(1) });
const REASON = 'Rounded down to a whole hundred for the customer quote.';
const ZERO_WIDTH_JOINER = '‍';

const tiles = (page: Page) => page.getByRole('region', { name: 'Totals' });
const approveButton = (page: Page) => page.locator(APPROVE_BUTTON_ID);
const dialogOf = (page: Page) => page.getByRole('dialog', { name: 'Approve and lock' });
const priceField = (page: Page) => dialogOf(page).locator(PRICE_FIELD_ID);
const reasonField = (page: Page) => dialogOf(page).locator(REASON_FIELD_ID);
const submitOf = (page: Page) => dialogOf(page).getByRole('button', { name: /^(Approve and lock|Approving)$/ });

/**
 * A calculated estimate opened as a Lead, with the figures current and Approve and lock on. The Engineer calculates on their own page, unless `throughTheApi` is set: a case whose subject is what the Lead
 * does has the Engineer's Calculate sent without loading a page, so it opens one page (DEF-050).
 */
async function openedAsLead(page: Page, testInfo: Parameters<typeof signInAsLead>[1], throughTheApi = false) {
  const { owner, code } = await calculatedByTheEngineer(page, testInfo, throughTheApi);
  await leadOpens(page, testInfo, code);
  return { owner, code };
}

/** The first half of `openedAsLead`: an Engineer of the test's own with an estimate, calculated through the portal. */
async function calculatedByTheEngineer(page: Page, testInfo: Parameters<typeof signInAsLead>[1], throughTheApi = false) {
  const { owner, code } = await engineerWithEstimate(testInfo);
  if (throughTheApi) await calculateWithoutThePage(page, owner);
  else await calculateAsEngineer(page, owner, code);
  return { owner, code };
}

/** The second half of `openedAsLead`: the Lead signs in and opens the estimate, with the figures current and Approve and lock on. */
async function leadOpens(page: Page, testInfo: Parameters<typeof signInAsLead>[1], code: string): Promise<void> {
  await signInAsLead(page, testInfo);
  const response = await page.goto(`/estimates/${code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
  await expect(approveButton(page)).toBeEnabled();
  await waitUntilHydrated(page, APPROVE_BUTTON_ID);
}

/**
 * A context and a page of the test's own, for a serial group of cases that share one page (AQP-497, DEF-140; as `leave-guard-history.spec.ts` and `estimate-tree-names.spec.ts` do): no stored sign-in and a client address
 * of its own, as every case of this file has.
 */
async function groupPage(browser: Browser, testInfo: TestInfo): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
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

/** The calculated total as the BL tile shows it ("₹ 12,629.99"), and the same without the sign and the grouping ("12629.99"): what the field starts as. */
async function totalAsShown(page: Page): Promise<string> {
  const figure = tiles(page).getByText(RUPEES).first();
  const first = (await figure.innerText()).trim();
  if (first !== '') return first;
  return totalOnceTheReviewIsNotBusy(page, figure);
}

/**
 * DEF-172 (AQP-538), the blank first read of the BL figure (run 47608481424, `:211` at desktop, twice): the tiles were `visibility: hidden` while any element of the review was `aria-busy="true"`
 * (`figure-tiles.tsx`), and since QLT-G8-01 (AQP-579, #1091) they are hidden only while the review recalculates (the Recalculate button sets `data-recalculating` together with its `aria-busy`), so a blank read means a recalculation was under way at that moment (before #1091: that something in the review was busy). This says which element, prints ONE line (the `[AQP-387 timing]` style) whether the case
 * passes or fails, waits for nothing in the review to be busy, and reads again. A review still busy after 1,000 ms FAILS the case, naming the busy elements: a screen that stays blank is a defect that must never pass quietly.
 */
const BUSY_LIMIT_MS = 1_000;

async function totalOnceTheReviewIsNotBusy(page: Page, figure: Locator): Promise<string> {
  const started = Date.now();
  const busy = await page.locator('main [aria-busy="true"]').evaluateAll((elements) =>
    elements.map((element) => {
      const name = element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 60);
      return `<${element.tagName.toLowerCase()} id="${element.id}" data-action="${element.getAttribute('data-action') ?? ''}" name="${name}">`;
    }),
  );
  const seen = await figure.evaluate((element) => ({ text: element.textContent ?? '', visibility: getComputedStyle(element).visibility }));
  const cleared = await page
    .waitForFunction(() => document.querySelector('main [aria-busy="true"]') === null, undefined, { timeout: BUSY_LIMIT_MS })
    .then(() => Date.now() - started)
    .catch(() => null);
  const again = (await figure.innerText()).trim();
  const verdict = cleared === null ? `STILL BUSY after ${String(BUSY_LIMIT_MS)} ms` : `nothing busy after ${String(cleared)} ms`;
  const info = test.info();
  process.stdout.write(
    `[AQP-538 blank BL figure] ${info.project.name} | attempt ${String(info.retry + 1)} | busy at the first read: ${busy.length === 0 ? 'none' : busy.join(' ')} | BL textContent "${seen.text.trim()}" visibility ${seen.visibility} | ${verdict} | read again "${again}"\n`,
  );
  if (cleared === null) throw new Error(`The review was still busy ${String(BUSY_LIMIT_MS)} ms after the BL figure read blank (the figure skeleton belongs to a recalculation, data-recalculating, not to any busy element): ${busy.join(' ')}`);
  if (again === '') throw new Error(`The BL figure stayed blank although nothing in the review was busy (first read: ${busy.length === 0 ? 'no busy element' : busy.join(' ')})`);
  return again;
}

const plain = (shown: string): string => shown.replace('₹ ', '').replaceAll(',', '');

/** `total` moved by `paise` (a negative number moves it down), as rupees and paise: the price a test types. Whole-number arithmetic, independent of the product's. */
function moved(total: string, paise: bigint): string {
  const digits = (BigInt(total.replace('.', '')) + paise).toString().padStart(PAISE_DIGITS + 1, '0');
  return `${digits.slice(0, -PAISE_DIGITS)}.${digits.slice(-PAISE_DIGITS)}`;
}

async function openDialog(page: Page): Promise<Locator> {
  await approveButton(page).click();
  const dialog = dialogOf(page);
  await expect(dialog).toBeVisible();
  await expect(priceField(page)).toBeFocused();
  return dialog;
}

/**
 * A Lead of the test's own approves the Engineer's calculated estimate at `APPROVED_PRICE` with a reason (with spaces round it, as the first two cases type it), through the API and in a browser context of its
 * own, so the Engineer stays signed in on the test's page: the Engineer signs in once in the case (DEF-050). The context is closed afterwards.
 */
async function approvedWithAReasonBesideThePage(browser: Browser, testInfo: TestInfo, ownerId: string): Promise<void> {
  const context = await browser.newContext({ baseURL: DEVELOPMENT_URL, storageState: { cookies: [], origins: [] } });
  try {
    await setFreshAddress(context);
    const beside = await context.newPage();
    await signInAs(beside, await createDisposableUser('axe', testInfo, 'LEAD'));
    const costs = await beside.request.get(`/api/v1/estimates/${ownerId}/costs`);
    expect(costs.status(), "the Lead's read of the costs").toBe(200);
    const { calculationId } = costsShape.parse(await costs.json());
    const approved = await beside.request.post(`/api/v1/estimates/${ownerId}/approve`, { headers: JSON_HEADERS, data: { calculationId, price: APPROVED_PRICE, reason: `  ${REASON}  ` } });
    expect(approved.status(), 'the approval with a reason').toBe(200);
  } finally {
    await context.close();
  }
}

/** Presses Approve and lock and waits for the server's answer to it. */
async function approveAndWait(page: Page, estimateId: string) {
  const answered = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${estimateId}/approve`));
  await submitOf(page).click();
  return answered;
}

test.describe('AC-1: a price that differs shows the warning and the optional reason', () => {
  test('the warning names the difference, the reason field has its label and hint, and both go when the price is the total again; no sideways scroll, no axe violation', async ({ page }, testInfo) => {
    await openedAsLead(page, testInfo);
    const shown = await totalAsShown(page);
    const total = plain(shown);
    const dialog = await openDialog(page);

    // The Default state: the information line, and no reason field.
    await expect(dialog).toContainText(INFO_LINE);
    await expect(reasonField(page)).toHaveCount(0);

    await priceField(page).fill(moved(total, -HALF_RUPEE));
    await expect(dialog).toContainText(`This price is ₹ 0.50 lower than the calculated total. ${NOTE_TAIL}`);
    await expect(dialog).not.toContainText(INFO_LINE);
    await expect(reasonField(page)).toBeVisible();
    await expect(dialog.getByLabel(REASON_LABEL)).toHaveCount(1);
    await expect(dialog).toContainText(REASON_HINT);
    await expect(reasonField(page)).toHaveValue('');
    await expect(reasonField(page)).toBeEnabled();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    await priceField(page).fill(moved(total, ONE_PAISA));
    await expect(dialog).toContainText(`This price is ₹ 0.01 higher than the calculated total. ${NOTE_TAIL}`);

    // The price is the total again: the note and the field go, and the information line returns.
    await priceField(page).fill(total);
    await expect(reasonField(page)).toHaveCount(0);
    await expect(dialog).toContainText(INFO_LINE);
    await expect(dialog).not.toContainText('This price is');

    // A price that is not a price is not a difference: no field either.
    await priceField(page).fill('abc');
    await expect(reasonField(page)).toHaveCount(0);
  });
});

test.describe('AC-2: an override with no reason', () => {
  test('is accepted: `is_override` is true and `override_reason` null, BO says how far it is from the total and "No reason given."', async ({ page }, testInfo) => {
    const { owner } = await openedAsLead(page, testInfo);
    const shown = await totalAsShown(page);
    const lower = moved(plain(shown), -HALF_RUPEE);
    await openDialog(page);
    await priceField(page).fill(lower);
    const response = await approveAndWait(page, owner.id);
    expect(response.status()).toBe(200);
    // The answer is the status, the price and the time, and nothing of the reason or the total.
    expect(Object.keys((await response.json()) as object).sort()).toEqual(['approvedAt', 'approvedPrice', 'status']);

    await expect(dialogOf(page)).toHaveCount(0);
    await expect(page.locator(APPROVED_NOTICE_ID)).toBeVisible();
    await expect(tiles(page)).toContainText(`₹ 0.50 lower than the calculated total (${shown}).`);
    await expect(tiles(page)).toContainText(NO_REASON_GIVEN);
    await expect(tiles(page)).not.toContainText('Reason given:');
    expect(await readApproval(owner.id)).toEqual({ approvedPrice: lower, calculatedBl: plain(shown), isOverride: true, overrideReason: null, entryReason: null });
    expect(await readEstimateState(owner.id)).toEqual({ status: 'APPROVED', calculations: 1 });
  });
});

test.describe('AC-3, AC-7: an override with a reason', () => {
  test('the reason is kept trimmed, in the row and in the audit entry', async ({ page }, testInfo) => {
    const { owner } = await openedAsLead(page, testInfo, true);
    const shown = await totalAsShown(page);
    const higher = moved(plain(shown), ONE_PAISA);
    await openDialog(page);
    await priceField(page).fill(higher);
    await reasonField(page).fill(`  ${REASON}  `);
    const response = await approveAndWait(page, owner.id);
    expect(response.status()).toBe(200);

    await expect(dialogOf(page)).toHaveCount(0);
    expect(await readApproval(owner.id)).toEqual({ approvedPrice: higher, calculatedBl: plain(shown), isOverride: true, overrideReason: REASON, entryReason: REASON });
  });

  test('the reason is shown next to BO, with the difference', async ({ page }, testInfo) => {
    const { owner } = await openedAsLead(page, testInfo, true);
    const shown = await totalAsShown(page);
    const higher = moved(plain(shown), ONE_PAISA);
    await openDialog(page);
    await priceField(page).fill(higher);
    await reasonField(page).fill(`  ${REASON}  `);
    await approveAndWait(page, owner.id);

    await expect(tiles(page)).toContainText(`₹ 0.01 higher than the calculated total (${shown}).`);
    await expect(tiles(page)).toContainText(`Reason given: ${REASON}`);
    await expect(tiles(page)).not.toContainText(NO_REASON_GIVEN);
  });

  test('the Engineer sees neither the reason nor the difference, and the costs are refused', async ({ page, browser }, testInfo) => {
    // The override and its reason are made through the API (the first two cases judge the dialog and the approval); the Engineer signs in once, calculates without a page, and opens the page once.
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await approvedWithAReasonBesideThePage(browser, testInfo, owner.id);

    // The Engineer, on the same address, is told it is approved and locked and sees no price, no difference and no reason (FR-011, NFR-002); `/costs` is refused.
    const own = await page.goto(`/estimates/${code}`);
    expect(own?.status()).toBe(200);
    await expect(page.getByText('Approved and locked.', { exact: true })).toBeVisible();
    const html = await page.content();
    for (const hidden of [REASON, 'than the calculated total', 'Reason given', NO_REASON_GIVEN]) expect(html, hidden).not.toContain(hidden);
    const costs = await page.evaluate(async (id) => (await fetch(`/api/v1/estimates/${id}/costs`)).status, owner.id);
    expect(costs).toBe(403);
  });
});

test.describe('AC-4: a reason of 501 characters, or with a hidden character', () => {
  /**
   * Its set-up (an Engineer, the estimate, the Engineer's Calculate, the Lead, the page, the dialog) and its three steps took 25 s and more on a loaded runner (DEF-140, DL-512): a serial group on one page, the set-up in two hooks (each has its own
   * limit) and the three steps as three cases, in the original order. Every assertion is in one of them. A retry re-runs the group.
   */
  test.describe('is refused under its field in the browser, with nothing sent and what was typed kept; the server refuses it too; 500 characters go through', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let code = '';
    let owner: Awaited<ReturnType<typeof calculatedByTheEngineer>>['owner'];
    let lower = '';
    let sent = 0;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await groupPage(browser, testInfo));
      ({ owner, code } = await calculatedByTheEngineer(page, testInfo));
    });

    test.beforeAll(async ({}, testInfo) => {
      await leadOpens(page, testInfo, code);
      const shown = await totalAsShown(page);
      lower = moved(plain(shown), -HALF_RUPEE);
      await page.route(APPROVE_ROUTE, async (route) => {
        sent += 1;
        await route.continue();
      });
      await openDialog(page);
      await priceField(page).fill(lower);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('a reason of 501 characters, and one with a hidden character, are refused under the field in the browser, with nothing sent and what was typed kept', async () => {
      // 501 characters: the spec's sentence under the field, focus on it, the text kept, nothing sent.
      await reasonField(page).fill('x'.repeat(ONE_OVER));
      await submitOf(page).click();
      await expect(dialogOf(page).getByText(TOO_LONG_MESSAGE)).toBeVisible();
      await expect(reasonField(page)).toHaveAttribute('aria-invalid', 'true');
      await expect(reasonField(page)).toBeFocused();
      await expect(reasonField(page)).toHaveValue('x'.repeat(ONE_OVER));
      await expect(priceField(page)).toHaveValue(lower);
      expect(sent).toBe(0);

      // A hidden character (a zero-width joiner, DL-219): refused the same way, with the shared sentence.
      await reasonField(page).fill(`Round${ZERO_WIDTH_JOINER}ed`);
      await submitOf(page).click();
      await expect(dialogOf(page).getByText(HIDDEN_CHARACTER_MESSAGE)).toBeVisible();
      await expect(reasonField(page)).toBeFocused();
      expect(sent).toBe(0);
      expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
    });

    test('the server refuses the same text itself, whatever the browser does: a 422 under reason, and nothing is written', async () => {
      // The server refuses the same text itself, whatever the browser does: a 422 under `reason`, and nothing is written.
      const refused = await page.evaluate(async (id) => {
        const costs = (await (await fetch(`/api/v1/estimates/${id}/costs`)).json()) as { calculationId: string };
        const answer = await fetch(`/api/v1/estimates/${id}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ calculationId: costs.calculationId, price: '1.00', reason: 'x'.repeat(501) }),
        });
        return { status: answer.status, body: (await answer.json()) as { errors?: Array<{ field: string; message: string }> } };
      }, owner.id);
      expect(refused.status).toBe(422);
      expect(refused.body.errors).toEqual([{ field: 'reason', message: TOO_LONG_MESSAGE }]);
      expect(await readApproval(owner.id)).toBeNull();
    });

    test('500 characters is the limit and is kept', async () => {
      // 500 characters is the limit and is kept.
      await reasonField(page).fill('x'.repeat(MAX_REASON));
      const response = await approveAndWait(page, owner.id);
      expect(response.status()).toBe(200);
      await expect(dialogOf(page)).toHaveCount(0);
      expect(await readApproval(owner.id)).toMatchObject({ approvedPrice: lower, isOverride: true, overrideReason: 'x'.repeat(MAX_REASON), entryReason: 'x'.repeat(MAX_REASON) });
    });
  });
});

test.describe('AC-5: a price equal to the calculated total is not an override', () => {
  test('the reason field goes with the difference and no reason is sent or kept; BO shows neither a difference nor a reason line', async ({ page }, testInfo) => {
    const { owner } = await openedAsLead(page, testInfo);
    const shown = await totalAsShown(page);
    const total = plain(shown);
    const bodies: unknown[] = [];
    await page.route(APPROVE_ROUTE, async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.continue();
    });
    await openDialog(page);
    // A reason is typed for a different price, then the price goes back to the total: the field is hidden, so the reason is not sent.
    await priceField(page).fill(moved(total, -HALF_RUPEE));
    await reasonField(page).fill(REASON);
    await priceField(page).fill(total);
    await expect(reasonField(page)).toHaveCount(0);
    const response = await approveAndWait(page, owner.id);
    expect(response.status()).toBe(200);

    expect(bodies).toHaveLength(1);
    expect(Object.keys(bodies[0] as object).sort()).toEqual(['calculationId', 'price']);
    await expect(dialogOf(page)).toHaveCount(0);
    await expect(tiles(page)).toContainText(shown);
    await expect(tiles(page)).not.toContainText('than the calculated total');
    await expect(tiles(page)).not.toContainText(NO_REASON_GIVEN);
    await expect(tiles(page)).not.toContainText('Reason given:');
    expect(await readApproval(owner.id)).toEqual({ approvedPrice: total, calculatedBl: total, isOverride: false, overrideReason: null, entryReason: undefined });
  });
});

test.describe('AC-6, AC-8: the price itself', () => {
  /**
   * Its set-up and its two steps (the text, the price of 0) took 26 to 31 s on a loaded desktop (DEF-140, DL-512): a serial group on one page, the set-up in two hooks and the two steps as two cases, in the original order. Every
   * assertion is in one of them. A retry re-runs the group.
   */
  test.describe('text is refused with the spec\'s sentence and no reason field; a price of 0 is accepted as an override', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let code = '';
    let owner: Awaited<ReturnType<typeof calculatedByTheEngineer>>['owner'];
    let shown = '';

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await groupPage(browser, testInfo));
      ({ owner, code } = await calculatedByTheEngineer(page, testInfo));
    });

    test.beforeAll(async ({}, testInfo) => {
      await leadOpens(page, testInfo, code);
      shown = await totalAsShown(page);
      await openDialog(page);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('text is refused with the spec\'s sentence and no reason field, and nothing is approved', async () => {
      await priceField(page).fill('abc');
      await submitOf(page).click();
      await expect(dialogOf(page).getByText(PRICE_MESSAGE)).toBeVisible();
      await expect(reasonField(page)).toHaveCount(0);
      expect(await readApproval(owner.id)).toBeNull();
    });

    test('a price of 0 is accepted as an override', async () => {
      await priceField(page).fill('0');
      await expect(dialogOf(page)).toContainText(`This price is ${shown} lower than the calculated total.`);
      const response = await approveAndWait(page, owner.id);
      expect(response.status()).toBe(200);
      await expect(dialogOf(page)).toHaveCount(0);
      await expect(tiles(page)).toContainText('₹ 0.00');
      await expect(tiles(page)).toContainText(`${shown} lower than the calculated total (${shown}).`);
      expect(await readApproval(owner.id)).toMatchObject({ approvedPrice: '0.00', isOverride: true, overrideReason: null });
    });
  });
});
