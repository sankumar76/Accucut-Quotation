import { expect, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test';

import { approvedEstimate } from './support/approved-estimate';
import { useFreshAddress, useFreshAddress as setFreshAddress } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import { expectNoAxeViolations, horizontalOverflow, isDesktopProject, TOUCH_TARGET, waitUntilHydrated } from './support/design-system';
import { ignoreEstimate, markQuotedThroughTheApi, readQuote } from './support/quoted';
import { ignoreThroughTheApi } from './support/sent-back';
import { DEVELOPMENT_URL } from './support/servers';
import { test } from './support/test';

/**
 * CR-01 item 7C (AQP-400; AC-1 to AC-6, AC-9; FR-110; NFR-016 to NFR-018): Mark as quoted, SCR-06 and its dialog, for a Lead at `/estimates/<code>`, at 360x800, 768x1024 and 1366x768. Each test makes an Engineer of its own with an
 * estimate and has it calculated and approved **through the API** (`support/approved-estimate.ts`), so the 30 s of a test are spent on the mark and not on the page loads of the approval. What it checks: the dialog opens from the
 * button with focus on the safe choice "Not yet", says that the quote has been sent, that only Unlock can reverse it and what the download marker says, keeps focus inside, has no sideways scroll, no axe violation and
 * 44 px targets below 1024 px, and Escape sends nothing; a good mark shows "Marking as quoted", then the Quoted notice with who and when, the status Quoted, Unlock still offered and Approve, Mark as quoted and the Approved
 * notice gone, and the task in the Closed tab as Quoted, while the Engineer sees the status word and nothing of who marked it; a second press made in another window is the 409, treated as done; an ignored estimate is not
 * offered the button and is refused by the route; an Engineer is refused by the route; and Unlock takes a Quoted estimate back to Draft, with no "not quoted" or undo anywhere. The words are the UX spec's and the story's,
 * written out here and not imported. Every name and path is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const SLOW_MILLISECONDS = 800;
const MARK_ROUTE = '**/api/v1/estimates/*/quoted';
const UNLOCK_REASON = 'The customer asked for a new fixture.';
const NO_UNDO = 'This cannot be undone, except by Unlock.';
const NOT_APPROVED_SENTENCE = 'This estimate has not been approved.';
const UNCONFIRMED_START = 'We could not confirm that the estimate was marked as quoted.';
const INTRO = /Do this once the quote has been sent to .+\. The status becomes Quoted, with your name and the time\./;

const markButton = (page: Page) => page.locator('#review-mark-quoted');
const unlockButton = (page: Page) => page.locator('#review-unlock');
const dialogOf = (page: Page, code: string) => page.getByRole('alertdialog', { name: `Mark ${code} as quoted?` });
const notYetOf = (dialog: Locator) => dialog.getByRole('button', { name: 'Not yet' });
const submitOf = (dialog: Locator) => dialog.getByRole('button', { name: /^(Mark as quoted|Marking as quoted)$/ });
const noticeOf = (page: Page) => page.locator('#review-quoted-notice');
const badgeOf = (page: Page) => page.locator('[data-slot="status-badge"]').first();

/** A label and the time, nothing else (DEF-207, DL-665 (3)): the phases of the "a good mark" case are read from these lines to see which one is long. No assertion, wait or time-out depends on them. Kept until DEF-207 closes; a later one-file PR removes them. */ // [AQP-574 phases]
const stamp = (label: string): void => { process.stdout.write(`[AQP-574 phases] ${label} ${Date.now()}\n`); }; // [AQP-574 phases]

/** An estimate approved through the API, then opened as the Lead who approved it, with the Mark as quoted button on and its script live. */
async function openedApproved(page: Page, testInfo: Parameters<typeof approvedEstimate>[1]) {
  stamp(`${testInfo.project.name} set-up begin`); // [AQP-574 phases]
  const approved = await approvedEstimate(page, testInfo);
  stamp(`${testInfo.project.name} approved through the API`); // [AQP-574 phases]
  const response = await page.goto(`/estimates/${approved.code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${approved.code}`);
  await expect(markButton(page)).toBeEnabled();
  await waitUntilHydrated(page, '#review-mark-quoted');
  stamp(`${testInfo.project.name} estimate page open and live`); // [AQP-574 phases]
  return approved;
}

async function openDialog(page: Page, code: string): Promise<Locator> {
  await markButton(page).click();
  const dialog = dialogOf(page, code);
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe('AC-1, AC-4, AC-9: the dialog', () => {
  test('opens with focus on "Not yet", says the quote has been sent, that only Unlock can reverse it and the download marker, keeps focus inside, scrolls no way sideways, has no axe violation and 44 px targets below 1024 px; Escape sends nothing and gives focus back', async ({ page }, testInfo) => {
    const { code, owner } = await openedApproved(page, testInfo);
    let sent = 0;
    await page.route(MARK_ROUTE, async (route) => {
      sent += 1;
      await route.continue();
    });
    await expect(markButton(page)).toHaveText('Mark as quoted');
    await expect(unlockButton(page)).toBeVisible();
    await markButton(page).focus();
    await page.keyboard.press('Enter');
    const dialog = dialogOf(page, code);
    await expect(dialog).toBeVisible();

    await expect(notYetOf(dialog)).toBeFocused();
    await expect(dialog).toContainText(INTRO);
    await expect(dialog).toContainText(NO_UNDO);
    await expect(dialog.locator('[data-slot="download-chip"]')).toContainText('Not downloaded');
    await expect(submitOf(dialog)).toBeEnabled();
    await expect(dialog).not.toContainText(/not quoted|unmark|undo the/i);

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    if (!isDesktopProject(testInfo.project.name)) {
      for (const control of [notYetOf(dialog), submitOf(dialog)]) expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    }

    // Tab stays inside the dialog: Not yet, Mark as quoted, and round again.
    const inside = dialog.locator(':focus');
    for (let press = 0; press < 4; press += 1) {
      await page.keyboard.press('Tab');
      await expect(inside).toHaveCount(1);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(markButton(page)).toBeFocused();
    expect(sent).toBe(0);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'APPROVED', quotedBy: null, quotedAtSet: false, entries: 0 });
  });
});

/**
 * DEF-207 (AQP-574, DL-665 (3)): the phase stamps of run 48216641212 put the set-up (the approval through the API and the page load, about 8 s of 15 to 19 s) at about half of this case, at all three widths. It is a serial group
 * of this one case on one page, as `estimate-review-tree-area.spec.ts` does (DEF-189): the hook makes the approved estimate and opens it as the Lead, unchanged, and the case keeps the mark, the reads, the axe scan and the Closed
 * tab. A hook has a time-out of its own, so the case's 30 s are for the case. A retry runs the group again, hook included, with an estimate of its own.
 */
test.describe('AC-2, AC-5, AC-7: a good mark', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext | undefined;
  let page: Page;
  let approved: Awaited<ReturnType<typeof openedApproved>>;

  test.beforeAll(async ({ browser }, testInfo) => {
    const { baseURL, viewport, hasTouch } = testInfo.project.use;
    // The file's own state (nobody signed in; `approvedEstimate` signs in) and a client address of its own, as the file's `beforeEach` gives every case.
    context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
      ...(baseURL === undefined ? {} : { baseURL }),
      ...(viewport === undefined ? {} : { viewport }),
      ...(hasTouch === undefined ? {} : { hasTouch }),
    });
    await useFreshAddress(context);
    page = await context.newPage();
    stamp(`${testInfo.project.name} hook begin`); // [AQP-574 phases]
    approved = await openedApproved(page, testInfo);
    stamp(`${testInfo.project.name} hook ready`); // [AQP-574 phases]
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test('shows "Marking as quoted" while it is under way, then the Quoted notice with who and when, the status Quoted, Unlock still offered and nothing else of the approval\'s actions; the task is in the Closed tab as Quoted', async () => {
    const { code, owner, lead } = approved;
    await page.route(MARK_ROUTE, async (route) => {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, SLOW_MILLISECONDS);
      });
      await route.continue();
    });
    const dialog = await openDialog(page, code);
    stamp('mark: dialog open'); // [AQP-574 phases]
    const answered = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${owner.id}/quoted`));
    await submitOf(dialog).click();
    await expect(dialog.getByRole('button', { name: 'Marking as quoted' })).toBeDisabled();
    // The dialog cannot be dismissed while the request is under way.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    const response = await answered;
    stamp('mark: answered'); // [AQP-574 phases]
    expect(response.status()).toBe(200);
    const answer = (await response.json()) as { status: string; quoted: Record<string, unknown> };
    expect(Object.keys(answer).sort()).toEqual(['quoted', 'status']);
    expect(Object.keys(answer.quoted).sort()).toEqual(['at', 'byName']);

    await expect(dialog).toHaveCount(0);
    stamp('mark: dialog closed'); // [AQP-574 phases]
    const notice = noticeOf(page);
    await expect(notice).toBeVisible();
    await expect(notice).toContainText(`by ${lead.name}.`);
    await expect(notice).toContainText(/Quoted on \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} IST by /);
    await expect(notice).toContainText('This is the last status; the estimate stays locked at the approved figures.');
    await expect(notice).toBeFocused();
    await expect(badgeOf(page)).toHaveAttribute('data-status', 'QUOTED');
    await expect(badgeOf(page)).toHaveText('Quoted');
    // The estimate stays locked as an approved one: Unlock is the way back, Approve and Mark as quoted are gone, the Approved notice is replaced, and the file is still there.
    await expect(markButton(page)).toHaveCount(0);
    await expect(page.locator('#review-approve')).toHaveCount(0);
    await expect(page.locator('#review-approved-notice')).toHaveCount(0);
    await expect(unlockButton(page)).toBeVisible();
    await expect(page.locator('#review-download')).toBeVisible();
    await expect(page.getByText(/not quoted|unmark/i)).toHaveCount(0);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'QUOTED', quotedBy: lead.id, quotedAtSet: true, entries: 1, entry: { actorId: lead.id, before: { status: 'APPROVED' }, after: { status: 'QUOTED' } } });
    stamp('notice and status read, database read'); // [AQP-574 phases]
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    stamp('axe done'); // [AQP-574 phases]

    // The Closed tab: the task stays closed, now as Quoted.
    await page.goto(`/queue?tab=closed&assignedBy=anyone&q=${encodeURIComponent(code)}`);
    stamp('closed tab: goto returned'); // [AQP-574 phases]
    const row = page.locator(`[data-task-code="${code}"]:visible`);
    await expect(row).toBeVisible();
    stamp('closed tab: row visible'); // [AQP-574 phases]
    await expect(row.locator('[data-slot="status-badge"]')).toHaveAttribute('data-status', 'QUOTED');
    await expect(row.locator('[data-slot="status-badge"]')).toHaveText('Quoted');
    stamp('closed tab: badge read, end'); // [AQP-574 phases]

  });
});

test.describe('AC-8: what the Engineer is told', () => {
  test('the Engineer reads the status word Quoted on their own task, and no notice, no name of who marked it and no time of it', async ({ page }, testInfo) => {
    const { code, owner, lead } = await approvedEstimate(page, testInfo);
    // The mark is made through the API as another window would send it: this test is about what the Engineer is shown, and the mark itself is the test above.
    expect(await markQuotedThroughTheApi(page, owner.id)).toBe(200);
    await signInAs(page, owner);
    const own = await page.goto(`/estimates/${code}`);
    expect(own?.status()).toBe(200);
    await expect(badgeOf(page)).toHaveAttribute('data-status', 'QUOTED');
    await expect(badgeOf(page)).toHaveText('Quoted');
    await expect(page.locator('#review-quoted-notice')).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toContain(lead.name);
    expect(await page.locator('main').innerText()).not.toMatch(/Quoted on /);
  });
});

test.describe('AC-3, AC-4: the dialog when the mark is refused or no answer comes', () => {
  test('a refusal keeps the server\'s sentence in view with focus on it and nothing is written; the page is drawn again only when the dialog is closed, and focus lands on the action bar', async ({ page }, testInfo) => {
    const { code, owner } = await openedApproved(page, testInfo);
    await page.route(MARK_ROUTE, async (route) => {
      await route.fulfill({
        status: 409,
        contentType: 'application/problem+json',
        body: JSON.stringify({ type: 'about:blank', title: NOT_APPROVED_SENTENCE, status: 409, code: 'ESTIMATE_NOT_APPROVED' }),
      });
    });
    const dialog = await openDialog(page, code);
    await submitOf(dialog).click();
    const alert = dialog.locator('#mark-quoted-alert');
    await expect(alert).toContainText(NOT_APPROVED_SENTENCE);
    await expect(alert).toBeFocused();
    // The sentence stays: nothing redraws the page behind it, and a repeat is off.
    await expect(submitOf(dialog)).toBeDisabled();
    await expect(dialog).toBeVisible();
    await expect(alert).toContainText(NOT_APPROVED_SENTENCE);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'APPROVED', quotedBy: null, quotedAtSet: false, entries: 0 });

    await notYetOf(dialog).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('#review-actions')).toBeFocused();
  });

  test('no answer shows the "could not confirm" sentence and turns the button back on; a second press then marks it once', async ({ page }, testInfo) => {
    const { code, owner, lead } = await openedApproved(page, testInfo);
    await page.route(MARK_ROUTE, async (route) => {
      await route.abort();
    });
    const dialog = await openDialog(page, code);
    await submitOf(dialog).click();
    await expect(dialog).toContainText(UNCONFIRMED_START);
    await expect(dialog).toContainText('pressing again cannot mark it twice');
    await expect(submitOf(dialog)).toBeEnabled();
    expect(await readQuote(owner.id)).toMatchObject({ status: 'APPROVED', quotedBy: null, entries: 0 });

    await page.unroute(MARK_ROUTE);
    await submitOf(dialog).click();
    await expect(noticeOf(page)).toBeVisible();
    await expect(dialog).toHaveCount(0);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'QUOTED', quotedBy: lead.id, entries: 1 });
  });
});

test.describe('AC-3: a second press', () => {
  test('made in another window while the dialog was open is the 409, treated as done: the page is drawn again, the notice shows, and there is one mark and one entry', async ({ page }, testInfo) => {
    const { code, owner, lead } = await openedApproved(page, testInfo);
    const dialog = await openDialog(page, code);
    // Someone presses Mark as quoted in another window: the estimate is QUOTED.
    expect(await markQuotedThroughTheApi(page, owner.id)).toBe(200);
    await submitOf(dialog).click();

    await expect(noticeOf(page)).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(markButton(page)).toHaveCount(0);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'QUOTED', quotedBy: lead.id, entries: 1 });
  });
});

/** The same Lead ignores the estimate in a browser context of its own (another window), so the page under test and its open dialog stay as they are. The context is closed afterwards. */
async function ignoredBeside(browser: Browser, lead: Parameters<typeof signInAs>[1], estimateId: string): Promise<void> {
  const context = await browser.newContext({ baseURL: DEVELOPMENT_URL, storageState: { cookies: [], origins: [] } });
  try {
    await setFreshAddress(context);
    const beside = await context.newPage();
    await signInAs(beside, lead);
    expect(await ignoreThroughTheApi(beside, estimateId), "the Lead's Ignore in the other window").toBe(200);
  } finally {
    await context.close();
  }
}

/**
 * DEF-171 (AQP-537; WCAG 2.2 SC 2.4.3 Focus Order; review QLT-02): the estimate is ignored in another window while the Mark as quoted dialog is open. The press is refused (409, the server's sentence stays in the dialog);
 * closing the dialog draws the page again with no action bar and no button, and focus goes to the Ignored notice, which says what is true now, and not to the page body. The first Tab press then lands inside `main`,
 * not on the skip link.
 */
test.describe('DEF-171: where focus goes when the estimate was ignored in another window while the dialog was open', () => {
  test('the press is refused, and when the dialog is closed focus goes to the Ignored notice and the first Tab goes on inside main', async ({ page, browser }, testInfo) => {
    const { code, owner, lead } = await openedApproved(page, testInfo);
    const dialog = await openDialog(page, code);
    await ignoredBeside(browser, lead, owner.id);
    await submitOf(dialog).click();
    await expect(dialog.locator('#mark-quoted-alert')).toBeVisible();

    await notYetOf(dialog).click();
    await expect(dialog).toHaveCount(0);
    await expect(markButton(page)).toHaveCount(0);
    const ignored = page.locator('#review-ignored-notice');
    await expect(ignored).toBeFocused();
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => {
      const active = document.activeElement;
      return { skipLink: active?.matches('a[href="#main"]') ?? false, inMain: active?.closest('main#main') != null };
    });
    expect(where).toEqual({ skipLink: false, inMain: true });
    expect(await readQuote(owner.id)).toMatchObject({ status: 'APPROVED', quotedBy: null, quotedAtSet: false, entries: 0 });
  });
});

test.describe('AC-1, AC-2, AC-3: who is offered it and who is refused', () => {
  test('an ignored approved estimate has no button (the action bar is not drawn while it is ignored, CR-01 item 7D), and the route refuses it as 409 ESTIMATE_IGNORED, writing nothing', async ({ page }, testInfo) => {
    const { code, owner, lead } = await approvedEstimate(page, testInfo);
    await ignoreEstimate(owner.id, lead.id);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
    await expect(page.locator('#review-ignored-notice')).toBeVisible();
    await expect(page.locator('#review-actions')).toHaveCount(0);
    await expect(unlockButton(page)).toHaveCount(0);
    await expect(markButton(page)).toHaveCount(0);
    expect(await markQuotedThroughTheApi(page, owner.id)).toBe(409);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'APPROVED', quotedBy: null, quotedAtSet: false, entries: 0 });
  });

  test('an Engineer is refused by the route with 403, whatever the estimate is, and has no button on their own page', async ({ page }, testInfo) => {
    const { code, owner } = await approvedEstimate(page, testInfo);
    await signInAs(page, owner);
    expect(await markQuotedThroughTheApi(page, owner.id)).toBe(403);
    expect(await markQuotedThroughTheApi(page, '00000000-0000-4000-8000-00000000dead')).toBe(403);
    const own = await page.goto(`/estimates/${code}`);
    expect(own?.status()).toBe(200);
    await expect(markButton(page)).toHaveCount(0);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'APPROVED', quotedBy: null, quotedAtSet: false, entries: 0 });
  });
});

test.describe('AC-6: the only way back is Unlock', () => {
  test('a Quoted estimate is offered Unlock as an Approved one is, and unlocking returns it to Draft with the marker cleared; there is no other undo on the screen', async ({ page }, testInfo) => {
    const { code, owner, lead } = await approvedEstimate(page, testInfo);
    expect(await markQuotedThroughTheApi(page, owner.id)).toBe(200);
    expect(await readQuote(owner.id)).toMatchObject({ status: 'QUOTED', quotedBy: lead.id });
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(noticeOf(page)).toBeVisible();
    await expect(unlockButton(page)).toBeEnabled();
    await expect(markButton(page)).toHaveCount(0);
    await expect(page.getByText(/not quoted|unmark|undo/i)).toHaveCount(0);
    await waitUntilHydrated(page, '#review-unlock');

    await unlockButton(page).click();
    const dialog = page.getByRole('alertdialog', { name: `Unlock ${code}` });
    await expect(dialog).toBeVisible();
    await dialog.locator('#unlock-reason').fill(UNLOCK_REASON);
    await dialog.getByRole('button', { name: /^(Unlock|Unlocking)$/ }).click();

    await expect(page.locator('#review-unlocked-notice')).toBeVisible();
    await expect(noticeOf(page)).toHaveCount(0);
    await expect(markButton(page)).toHaveCount(0);
    await expect(badgeOf(page)).toHaveAttribute('data-status', 'DRAFT');
    expect(await readQuote(owner.id)).toMatchObject({ status: 'DRAFT', quotedBy: null, quotedAtSet: false, entries: 1 });
  });
});
