import { expect, test, type Browser, type BrowserContext, type Page, type Request, type Response, type TestInfo } from '@playwright/test';

import { CLEARED, CLEARED_NOTICE_TITLE, TREE_CLEARED_LINE } from '../../src/components/features/estimate-review/review-texts';
import { INPUT_HELD_LINE, INPUT_STUCK_BUTTON, INPUT_STUCK_LINE, INPUT_STUCK_SENTENCE } from '../../src/components/features/estimate-workspace/input-held-texts';

import { assignedEstimate, draftEstimateOfTheStoredLead } from './support/assigned-estimate';
import { changePrivateMaterial, E2E_ENGINEER, insertPrivateMaterial } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import { isPatchOfInputs } from './support/part-form';
import { closeDrawer, openTreePanel } from './support/review-tree';

/**
 * DEF-149 (AQP-506; DL-476): **the leave guard keeps count of its own history entry across a link to another row of the same page.** On the Lead's review (the guarded editable form of #806) the guard puts one extra
 * entry of the page's address on top of the history when something is first typed, and stays armed after it is saved. A press on another row's link while it is armed was taken by the guard, which then forgot the
 * entry was there: the next thing typed put a second one on, so the way out of a Back (two steps back) landed on the same estimate page, and "Leave without saving" or "Save draft and leave" did not leave.
 *
 * The case, as the Lead does it: open row 1.1 from the queue, edit a field and leave it (saved), press the link of another row, type into that row (the save cannot go through, so the text stays typed and not
 * saved), press Back (the dialog asks), "Keep editing" (a second Back asks again), and then each way out. The page the person came from is the queue, and it must be the page they are on after "Leave without
 * saving" and after "Save draft and leave" (which saves first). Run at the three widths by the three projects. **The person ledger is +0 (DL-422):** the task is made through the API by the set-up's Lead for the
 * set-up's Engineer. Every name and path is invented.
 */

const FIRST = 'Invented description, first save';
const TYPED = 'Invented text typed in the second row';

/** A label and the time, nothing else (DL-634): the list reporter does not print hooks, so the phases of the hooked groups are read from these lines. Kept until DEF-191 closes; a later one-file PR removes them. */ // [AQP-557 phases]
const stamp = (label: string): void => { process.stdout.write(`[AQP-557 phases] ${label} ${Date.now()}\n`); }; // [AQP-557 phases]
/**
 * DEF-188 (AQP-554; DL-650 (1), DL-617's LATE or STUCK question): step lines for the second half of c3b, print-only, tagged `[AQP-554 steps]`, printed on every attempt (a pass is as informative as a failure). At each step, and again 1, 5 and 10 s after the Forward
 * was made, they print the time since the Forward, the address, the form title (cut to 60 characters), the form's `data-part-id` (the one value that says which row the fields belong to) and whether the form is there; and, from passive listeners, the page's
 * read of `?row=1.1` (sent, answered with its status, finished or failed, with times). They route nothing, wait for nothing and assert nothing; no price, address of a person or typed text is printed. The lines stay until DEF-188 closes.
 */
interface RowLines {
  begin(): void;
  step(label: string): Promise<void>;
  after(label: string, ms: number): void;
  settle(): Promise<void>;
  stop(): void;
}

function rowLines(page: Page, testInfo: TestInfo): RowLines {
  let started = 0;
  let watching = false;
  const pending: Promise<void>[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  const sent = new Map<Request, number>();
  const isRowRead = (request: Request): boolean => {
    const url = new URL(request.url());
    return url.pathname.startsWith('/estimates/') && url.searchParams.get('row') === '1.1';
  };
  const print = (what: string): void => {
    process.stdout.write(`[AQP-554 steps] ${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | c3b second half | +${String(Date.now() - started)} ms | ${what}\n`);
  };
  const onRequest = (request: Request): void => {
    if (!watching || !isRowRead(request)) return;
    sent.set(request, Date.now());
    print(`request sent: ${request.method()} ${request.resourceType()} ${new URL(request.url()).pathname}${new URL(request.url()).searchParams.has('_rsc') ? ' (rsc)' : ''} row=1.1`);
  };
  const onResponse = (response: Response): void => {
    if (!watching || !isRowRead(response.request())) return;
    print(`response: ${String(response.status())} for the request sent at +${String((sent.get(response.request()) ?? started) - started)} ms`);
  };
  const onFinished = (request: Request): void => {
    if (watching && isRowRead(request)) print(`request finished (sent at +${String((sent.get(request) ?? started) - started)} ms)`);
  };
  const onFailed = (request: Request): void => {
    if (watching && isRowRead(request)) print(`request FAILED (sent at +${String((sent.get(request) ?? started) - started)} ms)`);
  };
  page.on('request', onRequest);
  page.on('response', onResponse);
  page.on('requestfinished', onFinished);
  page.on('requestfailed', onFailed);

  const read = async (): Promise<string> => {
    const state = await page
      .evaluate(() => {
        const form = document.querySelector('form[data-part-form]');
        return {
          title: (document.querySelector('#part-form-title')?.textContent ?? '').trim().slice(0, 60),
          partId: form?.getAttribute('data-part-id') ?? null,
          form: form !== null,
        };
      })
      .catch(() => null);
    return state === null
      ? `address ${new URL(page.url()).pathname}${new URL(page.url()).search} | the page could not be read`
      : `address ${new URL(page.url()).pathname}${new URL(page.url()).search} | title "${state.title}" | data-part-id ${state.partId ?? 'none'} | form ${state.form ? 'present' : 'absent'}`;
  };

  return {
    begin() {
      started = Date.now();
      watching = true;
    },
    async step(label) {
      print(`${label} | ${await read()}`);
    },
    after(label, ms) {
      timers.push(
        setTimeout(() => {
          pending.push(
            read().then((what) => {
              print(`${label} | ${what}`);
            }),
          );
        }, ms),
      );
    },
    /** A timer that has not fired by the end of the case is dropped (the end-of-case line says as much); one that has fired is let finish. */
    async settle() {
      timers.forEach((timer) => clearTimeout(timer));
      await Promise.allSettled(pending);
    },
    stop() {
      watching = false;
      page.off('request', onRequest);
      page.off('response', onResponse);
      page.off('requestfinished', onFinished);
      page.off('requestfailed', onFailed);
    },
  };
}
const description = (page: Page) => page.getByRole('textbox', { name: /Description/ }).first();
/** The open row's Description while the dialog is up: the dialog hides the rest of the page from the accessibility tree, so the box is found by the tree it is in, hidden or not. */
const descriptionBehindDialog = (page: Page) => page.getByRole('textbox', { name: /Description/, includeHidden: true }).first();
const leaveDialog = (page: Page) => page.getByRole('alertdialog', { name: 'Leave without saving?' });
/** The tree card: in the page from 768 px, in the phone's drawer once it is open (`openTreePanel`). */
const treePanel = (page: Page) => page.locator('[data-review-tree]');
const rowLink = (page: Page, row: string) => treePanel(page).locator(`a[href*="row=${row}#row-inputs"]`).first();
const savedAnswer = (page: Page) => page.waitForResponse((response) => response.request().method() !== 'GET' && /\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+(\/inputs)?$/.test(new URL(response.url()).pathname));

/**
 * The page reads itself again a short while after the first save of a Prepared estimate (`review-form.tsx`: the save takes its figures to cleared, then `router.refresh()`). Next writes the router's address into the
 * current history entry when that read commits, so a link pressed before it has committed can be undone by it. The cases wait for the read to have COMMITTED before the next step (QLT-845-07): not for its answer, which
 * arrives before the page is drawn, but for what the read draws, the tree's line that says the figures are cleared. **DL-482 (7): these are settle waits, not a fix.** Whether DEF-150 (a row link pressed in the quiet period after a save is undone by that read) is a defect on `master` is UNCONFIRMED: QA did not reproduce it at desktop and tablet, and the signature first put down to it (after Back and "Keep editing", the first row's text) was QLT-845-08. If DEF-150 is confirmed, its fix removes these waits; if not, they stay. They are in the set-ups only, wait on an event and not on a timer, and no assertion of the guard depends on them.
 */
async function pageRead(page: Page): Promise<void> {
  // The line is the foot of the tree: in the page from 768 px, in the drawer below that (DEF-174 slice 3b), so the drawer is opened to read it and closed again, as a person who looks at the tree would.
  await openTreePanel(page);
  await expect(page.getByText(TREE_CLEARED_LINE)).toBeVisible();
  await closeDrawer(page);
}

/** The row on screen: the first word of the title of the part form ("1" or "1.1"), or null where the page has no such title. Read before a dialog's button is pressed, since the page may leave. */
async function rowOnScreen(page: Page): Promise<string | null> {
  const title = page.locator('#part-form-title');
  if ((await title.count()) === 0) return null;
  const text = (await title.first().innerText()).trim();
  return text.split(/[\s·]+/)[0] ?? null;
}

/**
 * "Save draft and leave" saved what was typed (DL-482 (8) (a), QLT-845-17): the save was answered 200, it carried the text that was typed, and the server, read back, holds that text on the part of **the row that was on
 * screen** (its `slNo` is the row's), not just some value on some part. The text was typed in the row on screen when Back was pressed (QLT-845-08), so a row that Back had drawn instead, with its fields unmounted, would have
 * left nothing to save, or something else.
 */
async function expectStoredOnTheWayOut(page: Page, answer: Response, row: string | null): Promise<void> {
  expect(answer.status(), 'the typed text is saved on the way out').toBe(200);
  const sent = answer.request().postDataJSON() as { readonly values: Readonly<Record<string, string>> };
  expect(Object.values(sent.values), 'the save carried the text that was typed').toContain(TYPED);
  const read = await page.request.get(new URL(answer.url()).pathname.replace(/\/inputs$/, ''));
  expect(read.status(), 'the part is read back').toBe(200);
  const stored = (await read.json()) as { readonly slNo: string; readonly inputs: ReadonlyArray<{ readonly fieldId: string; readonly value: string }> };
  if (row !== null) expect(stored.slNo, 'the part that holds it is the row that was on screen').toBe(row);
  const held = Object.fromEntries(stored.inputs.map((entry) => [entry.fieldId, entry.value]));
  for (const [fieldId, value] of Object.entries(sent.values)) expect(held[fieldId], `the server holds ${fieldId}`).toBe(value);
  expect(Object.values(held), 'the typed text is stored').toContain(TYPED);
}

/** Below 1024 px the tree is the Engineer's panel (768 px) or drawer (360 px, DEF-174 slice 3b): it is opened before a row is chosen. */
async function chooseRow(page: Page, row: string): Promise<void> {
  await openTreePanel(page);
  await rowLink(page, row).click();
}

/** The saves that cannot go through: what is typed after this stays typed and not saved. Answers the way to let them through again. */
async function failSaves(page: Page): Promise<() => void> {
  let failing = true;
  await page.route(
    (url) => isPatchOfInputs(url.toString(), 'PATCH'),
    (route) => (failing && route.request().method() === 'PATCH' ? route.abort() : route.continue()),
  );
  return () => {
    failing = false;
  };
}

/** Row 1.1 is opened by its address from the queue, edited and saved (the guard has armed itself and stays armed); then another row's link is pressed and text is typed there that cannot be saved. */
async function typedInTheSecondRow(page: Page, code: string, prepared = true): Promise<() => void> {
  await page.goto('/queue');
  await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#part-form-title')).toContainText('1.1');
  await expect(page.locator('form[data-part-form]')).toBeVisible();
  await expect(description(page)).toBeEnabled();
  const saved = savedAnswer(page);
  await description(page).fill(FIRST);
  await description(page).blur();
  expect((await saved).status(), 'the first save').toBe(200);
  // DL-482 (7), DEF-150 (UNCONFIRMED on master): a settle wait, not a fix. The row link is pressed after the page's own read has committed, so a read that lands late cannot be what this case measures. The no-wait case below covers the quick press.
  // A Draft estimate does not read itself again after its first save, so there is nothing to settle (and no cleared line to wait for).
  if (prepared) await pageRead(page);
  // QLT-845-12: nothing is unsaved at this moment (the first save was answered 200), so the history length read here is the guard's: the page's entry and the guard's entry on top.
  const lengthAtTheLink = await page.evaluate(() => window.history.length);
  await chooseRow(page, '1');
  await expect(page).toHaveURL(/row=1#row-inputs$/);
  await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
  await expect(description(page)).toBeEnabled();
  const allow = await failSaves(page);
  await description(page).fill(TYPED);
  await description(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  // DL-487: the guard stepped off its entry for the link and pushed a fresh one on the page's own entry when this was typed; the old one it left ahead was cut by that push. So the length is what it was at the link:
  // a second entry (the way a guard that forgot its entry behaves, DEF-149) would make it one longer. It holds only because nothing was unsaved at the link (QLT-845-12).
  expect(await page.evaluate(() => window.history.length), 'typing in the second row put no second guard entry on the history').toBe(lengthAtTheLink);
  return allow;
}

/** Back asks with the text still there; "Keep editing"; a second Back asks again. */
async function backTwiceAsks(page: Page): Promise<void> {
  const lengthBefore = await page.evaluate(() => window.history.length);
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
  await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
  await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
  await expect(leaveDialog(page)).toHaveCount(0);
  await expect(description(page)).toHaveValue(TYPED);
  // QLT-845-08: the row on screen is still the second row, whose address is the page's, and Back and "Keep editing" added no entry and took none away.
  await expect(page).toHaveURL(/row=1#row-inputs$/);
  await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
  expect(await page.evaluate(() => window.history.length), 'Back and "Keep editing" change no history entry').toBe(lengthBefore);
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
  await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
}

/**
 * The row link is pressed **before anything is typed**, so the guard is not armed and the page's own link takes the click: it replaces the page's entry (the row links of the tree replace; they never stack an entry of the
 * same page below the one the guard's push sits on). Then text is typed that cannot be saved, Back asks, and each way out lands on the page the test came from.
 */
async function typedAfterAnEarlyRowLink(page: Page, code: string): Promise<() => void> {
  await page.goto('/queue');
  await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#part-form-title')).toContainText('1.1');
  await expect(page.locator('form[data-part-form]')).toBeVisible();
  await expect(description(page)).toBeEnabled();
  await chooseRow(page, '1');
  await expect(page).toHaveURL(/row=1#row-inputs$/);
  await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
  await expect(description(page)).toBeEnabled();
  const allow = await failSaves(page);
  await description(page).fill(TYPED);
  await description(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  return allow;
}

test.describe('DEF-149: a row link pressed before anything is typed', () => {
  test('Back, then "Leave without saving": the queue, not the earlier row of the same page', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await typedAfterAnEarlyRowLink(page, code);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/\/queue$/);
  });

  test('Back, then "Save draft and leave": the queue, with the typed text saved first', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    const allowSaves = await typedAfterAnEarlyRowLink(page, code);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
    allowSaves();
    const row = await rowOnScreen(page);
    const saved = savedAnswer(page);
    await leaveDialog(page).getByRole('button', { name: 'Save draft and leave', exact: true }).click();
    await expectStoredOnTheWayOut(page, await saved, row);
    await expect(page).toHaveURL(/\/queue$/);
  });
});

test.describe('DL-482 (7), DL-487 c1: a row link pressed as soon as the first save is answered (no wait for the page\'s read), then typing at once', () => {
  // The person's timing: the page asks to read itself again 300 ms after the first save of a Prepared estimate (DEF-150, unconfirmed), and a Lead can press a row link inside that time and start typing as soon as the box
  // is editable. The set-ups elsewhere in this file wait for that read as a settle wait; these cases do not wait for it, so what the person can do is covered whichever way DEF-150 goes.
  /** The preconditions of both cases (DEF-191, DL-632): the queue is the page before, and row 1.1 of the task is open with its form editable. The hook of each case's group runs it. */
  async function openedForTheQuickLink(page: Page, code: string): Promise<void> {
    await page.goto('/queue');
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    await expect(description(page)).toBeEnabled();
  }

  /** The two hooks of a c1 case (DL-634 (a)), each with its own limit: the Prepared estimate (one hook), then the page opened on it (the other). */
  function quickLinkHooks(): ReadonlyArray<(page: Page, testInfo: TestInfo) => Promise<void>> {
    let code = '';
    return [
      async (page, testInfo) => {
        code = (await assignedEstimate(page, testInfo, true)).code;
      },
      async (page) => openedForTheQuickLink(page, code),
    ];
  }

  /** The quick press, unbroken: the first save, the row link pressed as soon as it is answered, and the typing at once. */
  async function linkedAndTypedAtOnce(page: Page): Promise<void> {
    const saved = savedAnswer(page);
    await description(page).fill(FIRST);
    await description(page).blur();
    expect((await saved).status(), 'the first save').toBe(200);
    // No wait for the page's read here: the row link is pressed at once, and the box typed in as soon as it is editable.
    // QLT-27 (round 3): the case asserts that the press fell inside the quiet period, at every width: at the moment of the press, in the page itself, the tree's line that says the figures are cleared (what the page's own read draws) is not there yet.
    if ((page.viewportSize()?.width ?? 1_366) >= 768) await expect(page.getByRole('region', { name: 'Totals' })).not.toContainText(CLEARED);
    await openTreePanel(page);
    await page.evaluate((line) => {
      window.addEventListener(
        'click',
        (event) => {
          if (event.target instanceof Element && event.target.closest('a[href*="#row-inputs"]') !== null) (window as unknown as { __clearedAtPress?: boolean }).__clearedAtPress = document.body.textContent?.includes(line) === true;
        },
        { capture: true, once: true },
      );
    }, TREE_CLEARED_LINE);
    await rowLink(page, '1').click();
    expect(await page.evaluate(() => (window as unknown as { __clearedAtPress?: boolean }).__clearedAtPress), "the press fell before the page's own read had drawn its line").toBe(false);
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(description(page)).toBeEnabled();
    await failSaves(page);
    await description(page).fill(TYPED);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  }

  hookedCase(
    'c1, Back and "Keep editing"',
    'the new row\'s address and the typed text are there after Back and "Keep editing", and no history entry was added or taken away',
    quickLinkHooks(),
    async (page) => {
    await linkedAndTypedAtOnce(page);
    const lengthBefore = await historyLength(page);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(description(page)).toHaveValue(TYPED);
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    expect(await historyLength(page), 'Back and "Keep editing" change no history entry').toBe(lengthBefore);
    },
  );

  hookedCase(
    'c1, Leave without saving',
    '"Leave without saving" lands exactly on the page before',
    quickLinkHooks(),
    async (page) => {
    await linkedAndTypedAtOnce(page);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/\/queue$/);
    },
  );
});

test.describe('DL-487 c2, c3: two quick row links; Back and Forward with nothing typed', () => {
  /**
   * DEF-191 (AQP-557, DL-631 (b)): c2's preconditions (the Draft task, row 1.1 opened from the queue, the arming save) are the hook of a serial group of this one case, on one page, as c3b's are (DL-404); the hook has its own limit.
   * The case is the whole sequence, unbroken, from the held read through Leave, with every assertion and wait where it was. No reload lies between the hook and the case. A retry re-runs the group, hook included.
   */
  test.describe('c2 (DEF-191): a serial group of one case, its preconditions in the hook', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      stamp('c2 hook begin'); // [AQP-557 phases]
      ({ context, page } = await sharedPage(browser, testInfo));
      stamp('c2 hook page'); // [AQP-557 phases]
      const { code } = await draftEstimateOfTheStoredLead(page, testInfo);
      stamp('c2 hook task'); // [AQP-557 phases]
      await armed(page, code, '1.1', false);
      stamp('c2 hook armed'); // [AQP-557 phases]
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('c2: two row links in quick succession resolve to the last one; typing there, Back and "Leave without saving" land exactly on the page before', async () => {
      stamp('c2 case begin'); // [AQP-557 phases]
      // QLT-27 (round 3): the first link's change is provably not drawn when the second is pressed: its read is held, and the row on screen is still 1.1. Below 1024 px the tree is opened again first (a press on a row closed it), which can take longer than the first read, so without the hold the second press could land after the first change had been drawn and the case would then check nothing.
      const held = await holdRowRead(page, '1');
      await chooseRow(page, '1');
      await held.reached;
      await expect(page.locator('#part-form-title')).toContainText('1.1');
      await expect(page).not.toHaveURL(/row=1#row-inputs$/);
      // The second link is pressed at once, without waiting for the first to be drawn (below 1024 px the tree is opened again first: a press on a row closed it).
      await openTreePanel(page);
      await rowLink(page, '1.1').click();
      held.release();
      await expect(page).toHaveURL(/row=1\.1#row-inputs$/);
      await expect(page.locator('#part-form-title')).toContainText('1.1');
      await expect(description(page)).toBeEnabled();
      await failSaves(page);
      await description(page).fill(TYPED);
      await description(page).blur();
      await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
      await page.evaluate(() => window.history.back());
      await expect(leaveDialog(page)).toBeVisible();
      await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
      await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
      await expect(page).toHaveURL(/\/queue$/);
      stamp('c2 case end'); // [AQP-557 phases]
    });
  });

  test('c3a: a row link, then Back with nothing typed, lands exactly on the page before with no question', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await armed(page, code, '1.1', false);
    await chooseRow(page, '1');
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(/\/queue$/);
    await expect(leaveDialog(page)).toHaveCount(0);
  });

  /**
   * c3b (QLT-845-21) is one history walk: a row link, Back, a Forward to the page's own entry, and a second Forward to the guard's old entry. Its set-up (the task, the queue, the estimate, the first save) and its three
   * waits for a history move took 23 to 36 s on a loaded desktop (DL-498, the three-head comparison: the same on master, on #811 before and after #855), more than the 30 s limit, so it is split at the Forward to
   * the page's own entry into two cases that share one page, as `estimate-tree-names.spec.ts` shares one: the set-up is a hook with its own limit, and each case is a part of the walk. Every assertion of the one case is
   * in one of them; the limit is not touched (DL-404, DL-499).
   */
  test.describe('c3b (QLT-845-21): a row link, then Back and Forward with nothing typed', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let code = '';
    let lines: RowLines | undefined; // [AQP-554 steps]

    test.beforeAll(async ({ browser }, testInfo) => {
      const { baseURL, viewport, hasTouch, storageState } = testInfo.project.use;
      context = await browser.newContext({
        ...(storageState === undefined ? {} : { storageState }),
        ...(baseURL === undefined ? {} : { baseURL }),
        ...(viewport === undefined ? {} : { viewport }),
        ...(hasTouch === undefined ? {} : { hasTouch }),
      });
      page = await context.newPage();
      lines = rowLines(page, testInfo); // [AQP-554 steps]
      // A Draft estimate does not read itself again after its first save, so there is no settle wait to pay for. The case needs a guard that is armed and clean, a row link, and the history of the page, none of which depends on the figures being current.
      code = (await assignedEstimate(page, testInfo, false)).code;
      await armed(page, code, '1.1', false);
    });

    test.afterAll(async () => {
      await lines?.settle(); // [AQP-554 steps]
      lines?.stop(); // [AQP-554 steps]
      await context.close();
    });

    test('c3b (QLT-845-21), first half: a row link, then Back and Forward with nothing typed: the page entry shows the row of the link with its form and no question', async () => {
      await chooseRow(page, '1');
      await expect(page).toHaveURL(/row=1#row-inputs$/);
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await page.evaluate(() => window.history.back());
      await expect(page).toHaveURL(/\/queue$/);
      await page.evaluate(() => window.history.forward());
      // P, the page's own entry: the row of the link, not the stale row the guard's entry carries.
      await expect(page).toHaveURL(/row=1#row-inputs$/);
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await expect(page.locator('form[data-part-form]')).toBeVisible();
      await expect(leaveDialog(page)).toHaveCount(0);
    });

    test('c3b (QLT-845-21), second half: a Forward made directly from the page entry reaches the guard\'s old entry, which shows an estimate row of this task, with no question and nothing lost', async () => {
      const steps = lines; // [AQP-554 steps]
      steps?.begin(); // [AQP-554 steps]
      await steps?.step('before the Forward'); // [AQP-554 steps]
      try {
        // A Forward made directly from P: the stale entry of the guard that lay ahead (DL-487 (2) (iii)); it is a row of this page, drawn with its form.
        await page.evaluate(() => window.history.forward());
        steps?.after('1 s after the Forward', 1_000); // [AQP-554 steps]
        steps?.after('5 s after the Forward', 5_000); // [AQP-554 steps]
        steps?.after('10 s after the Forward', 10_000); // [AQP-554 steps]
        await steps?.step('Forward made'); // [AQP-554 steps]
        await expect(page).toHaveURL(new RegExp('/estimates/' + code + '\\?row=1\\.1'));
        await steps?.step('address reached'); // [AQP-554 steps]
        await expect(page.locator('#part-form-title')).toContainText('1.1');
        await steps?.step('title reached'); // [AQP-554 steps]
        await expect(page.locator('form[data-part-form]')).toBeVisible();
        await expect(leaveDialog(page)).toHaveCount(0);
      } finally {
        await steps?.step('end of the case'); // [AQP-554 steps]
      }
    });
  });
});

/** A clean page: the row opened from the queue, nothing typed, so the guard is not armed. */
async function openedClean(page: Page, code: string, row = '1.1'): Promise<void> {
  await page.goto('/queue');
  await page.goto('/estimates/' + code + `?row=${row}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#part-form-title')).toContainText(row);
  await expect(page.locator('form[data-part-form]')).toBeVisible();
  await expect(description(page)).toBeEditable();
}

/**
 * Holds the page's read of one row (its `_rsc` request) until `release()`, so a link to that row has been pressed and its write is still owed. `reached` is settled when the request is held. The hold is the
 * set-up of DL-488 u2 to u4; it adds no wait to the page and changes no budget (DL-404).
 */
async function holdRowRead(page: Page, row: string): Promise<{ readonly release: () => void; readonly reached: Promise<void>; readonly failed: Promise<void> }> {
  let release: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    release = resolve;
  });
  let reach: () => void = () => undefined;
  const reached = new Promise<void>((resolve) => {
    reach = resolve;
  });
  const isIt = (url: URL): boolean => url.pathname.startsWith('/estimates/') && url.searchParams.has('_rsc') && url.searchParams.get('row') === row;
  // The held request ends as failed when the document that asked for it goes (a load): the event, not a wait.
  const failed = new Promise<void>((resolve) => {
    page.on('requestfailed', (request) => {
      if (isIt(new URL(request.url()))) resolve();
    });
  });
  await page.route(isIt, async (route) => {
    reach();
    await opened;
    // The page may be gone by now (a load): the continue then has nothing to continue.
    await route.continue().catch(() => undefined);
  });
  return { release, reached, failed };
}

/** Text that cannot be saved is typed in the row on screen, Back asks with the text still there, "Keep editing" keeps the row and the text, and "Leave without saving" lands exactly on the queue. */
async function typedBackKeepAndLeave(page: Page, row: string, withHash = true): Promise<void> {
  await typedUnsaved(page);
  await backKeepAndLeave(page, row, withHash);
}

/** Text that cannot be saved is typed in the row on screen: the save fails and says so. */
async function typedUnsaved(page: Page): Promise<void> {
  await failSaves(page);
  await description(page).fill(TYPED);
  await description(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
}

/** Back asks with the text still there, "Keep editing" keeps the row and the text, and "Leave without saving" lands exactly on the queue. */
async function backKeepAndLeave(page: Page, row: string, withHash = true): Promise<void> {
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
  await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
  await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
  await expect(leaveDialog(page)).toHaveCount(0);
  await expect(description(page)).toHaveValue(TYPED);
  // A row a link took the page to has `#row-inputs` in its address; a page opened by its address and loaded again has none.
  await expect(page).toHaveURL(new RegExp(`row=${row.replace('.', '\\.')}${withHash ? '#row-inputs' : ''}$`));
  await expect(page.locator('#part-form-title')).toContainText(row);
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
  await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
  await expect(page).toHaveURL(/\/queue$/);
}

/** The notice and its button after 5 s, outside the form and before it (UX ruling leave-guard-slow-row-notice R1 to R3). */
async function expectTheNotice(page: Page, formWidth: number): Promise<void> {
  await expect(page.locator('[data-input-held-slow]')).toBeVisible();
  // UX ruling R4: the notice does not take a column of its own beside the form (the form's card is a flex row on the Engineer's page), so the form keeps its width; R5: the button is its own width, not the notice's.
  const formBox = await page.locator('form[data-part-form]').boundingBox();
  expect(Math.abs((formBox?.width ?? 0) - formWidth), 'the form keeps its width when the notice comes').toBeLessThanOrEqual(1);
  const noticeBox = await page.locator('[data-input-held-region] > div').boundingBox();
  const buttonBox = await page.locator('[data-input-held-reload]').boundingBox();
  expect(buttonBox?.width ?? Infinity, 'the button is not as wide as the notice').toBeLessThan((noticeBox?.width ?? 0) - 40);
  await expect(page.locator('[data-input-held-slow]')).toHaveText(INPUT_STUCK_SENTENCE);
  await expect(page.locator('[data-input-held-region] + form[data-part-form]')).toHaveCount(1);
  await expect(page.locator('p[data-input-held-line]')).toHaveText(INPUT_STUCK_LINE);
  await expect(page.locator('[data-input-held-reload]')).toBeVisible();
  await expect(page.locator('[data-input-held-reload]')).toHaveText(INPUT_STUCK_BUTTON);
  // The notice carries no live role of its own: the one polite line is the only live voice.
  await expect(page.locator('[data-input-held-region] [role="alert"]')).toHaveCount(0);
  await expect(page.locator('form[data-part-form]')).toHaveAttribute('aria-busy', 'true');
  await expect(description(page)).toHaveAttribute('readonly', '');
}

/** The console lines of Next's hard-navigation fallback seen on this page (QLT-845-23). */
const fallbacksOf = (page: Page): string[] => {
  const lines: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('Falling back to browser navigation')) lines.push(message.text());
  });
  return lines;
};

/** A key every 500 ms through a hold of about `ms`: no character is accepted into the box (it is read-only), and the focus stays where it is. */
async function keysThroughTheHold(page: Page, ms: number): Promise<void> {
  const before = await description(page).inputValue();
  await description(page).focus();
  for (let elapsed = 0; elapsed < ms; elapsed += 500) {
    await page.keyboard.press('Z');
    await page.waitForTimeout(500);
  }
  await expect(description(page)).toHaveValue(before);
}

test.describe('DL-488 u2, u3, u4 (QLT-845-19): a row link whose write is still owed', () => {
  /**
   * DEF-191 (AQP-557, DL-628): the set-up of u2 (a Draft task, the page opened clean on its row 1.1 from the queue) is the hook of a serial group of this one case, on one page, as c3b's is (DL-404); the hook has its own limit.
   * The case is the whole sequence, unsplit, with every assertion where it was. A retry re-runs the group, hook included.
   */
  test.describe('u2 (DEF-191): a serial group of one case, its set-up in the hook', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      stamp('u2 hook begin'); // [AQP-557 phases]
      ({ context, page } = await sharedPage(browser, testInfo));
      stamp('u2 hook page'); // [AQP-557 phases]
      const { code } = await draftEstimateOfTheStoredLead(page, testInfo);
      stamp('u2 hook task'); // [AQP-557 phases]
      await openedClean(page, code);
      stamp('u2 hook opened'); // [AQP-557 phases]
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('u2 (the unarmed superseded link): clean page, row 1\'s read held, row 1 pressed, then row 1.1 (the row on screen), released, typed: Back asks, Keep editing keeps row 1.1 and the text, Leave lands on the queue', async () => {
      stamp('u2 case begin'); // [AQP-557 phases]
      await u2Sequence(page);
      stamp('u2 case end'); // [AQP-557 phases]
    });
  });

  test('u3: with row 1\'s read held, no key is accepted into the form (readonly and aria-readonly, never disabled), the form is busy, and the one polite line is said; once it has landed, typing in row 1 is guarded', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedClean(page, code);
    const held = await holdRowRead(page, '1');
    await chooseRow(page, '1');
    await held.reached;
    const form = page.locator('form[data-part-form]');
    await expect(description(page)).toHaveAttribute('readonly', '');
    await expect(description(page)).toHaveAttribute('aria-readonly', 'true');
    await expect(description(page)).not.toBeDisabled();
    await expect(form).toHaveAttribute('aria-busy', 'true');
    // A person types into the held box: the focus is there (readonly keeps it) and every key is refused, not accepted and then dropped.
    const before = await description(page).inputValue();
    await description(page).focus();
    await page.keyboard.type(TYPED);
    await expect(description(page)).toHaveValue(before);
    // 300 ms or more: the one polite line (UX ruling on AQP-506).
    // The line is the one live voice, in a region directly before the form and outside it, with no aria-busy of its own (QLT-845-26; UX ruling leave-guard-slow-row-notice R1, R2).
    await expect(page.locator('p[data-input-held-line]')).toHaveText(INPUT_HELD_LINE);
    await expect(page.locator('[data-input-held-region] + form[data-part-form]')).toHaveCount(1);
    await expect(page.locator('[data-input-held-region]')).not.toHaveAttribute('aria-busy', /.*/);
    await expect(form.locator('p[data-input-held-line]')).toHaveCount(0);
    // Not yet 5 s: no notice (R3).
    await expect(page.locator('[data-input-held-slow]')).toHaveCount(0);
    held.release();
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(description(page)).toBeEditable();
    await expect(form).not.toHaveAttribute('aria-busy', 'true');
    await typedBackKeepAndLeave(page, '1');
  });

  test('#853 (DL-496 (4)): while row 1\'s read is held, a key on its way into the form is cancelled at the document (a beforeinput that reaches the field, not only the readonly of the box), and once the write has landed none is', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedClean(page, code);
    // The same cancelable event a typed key, a paste or a drop raises before the field takes the text. It is dispatched at the box, as the browser does, and answers whether anything cancelled it.
    const cancelled = (): Promise<boolean> =>
      description(page).evaluate((box) => {
        const event = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: 'x' });
        box.dispatchEvent(event);
        return event.defaultPrevented;
      });
    expect(await cancelled(), 'nothing is held: nothing is refused').toBe(false);
    const held = await holdRowRead(page, '1');
    await chooseRow(page, '1');
    await held.reached;
    await expect(description(page)).toHaveAttribute('readonly', '');
    expect(await cancelled(), 'the guard holds the fields: the key is cancelled at the document').toBe(true);
    held.release();
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(description(page)).toBeEditable();
    expect(await cancelled(), 'the write has landed and the hold has ended: nothing is refused, with no timer').toBe(false);
    await typedBackKeepAndLeave(page, '1');
  });

  test('u4 (the slow-save case, not DL-488\'s trap: a row link waits for every save in flight): the link waits for the save, the row changes when it has landed, typing in the new row is guarded, and nothing is lost', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await armed(page, code, '1.1', false);
    let finish: () => void = () => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    let reach: () => void = () => undefined;
    const reached = new Promise<void>((resolve) => {
      reach = resolve;
    });
    await page.route(
      (url) => isPatchOfInputs(url.toString(), 'PATCH'),
      async (route) => {
        if (route.request().method() === 'PATCH') {
          reach();
          await finished;
        }
        await route.continue();
      },
    );
    await description(page).fill('Invented text, second save');
    await description(page).blur();
    await reached;
    await chooseRow(page, '1');
    // The page waits for the save in flight before it lets the link through: row 1.1 is still shown.
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    finish();
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(description(page)).toBeEditable();
    await failSaves(page);
    await description(page).fill(TYPED);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await backTwiceAsks(page);
  });
});

test.describe('DL-489 u5a, u5b, u4f (QLT-845-25): a row write that is slow, and a failed save before a row change', () => {
  test.describe('u5a: row 1\'s read held for about 6.5 s: a key every 500 ms is accepted into no box, the notice shows after 5 s; after the release the row is editable within 2.5 s, typing is guarded, Back asks, Keep editing keeps row 1 and the text, Leave lands on the queue', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let formWidth = 0;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      formWidth = await u5aSetUp(page, (await assignedEstimate(page, testInfo, false)).code);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('the hold of row 1\'s read: no key accepted, the notice, the release: row 1 is editable within 2.5 s and the notice is gone', async () => {
      await u5aHold(page, formWidth, true);
    });

    test('after the hold: typing is guarded, Back asks, Keep editing keeps row 1 and the text, Leave lands on the queue', async () => {
      await typedBackKeepAndLeave(page, '1');
    });
  });

  // DL-492 (after DL-490, QLT-845-29): any unload cancels the held read, and Next then falls back to a hard navigation to the address it was asked for. The button therefore loads that same address, the row being
  // opened (`location.replace` of the in-flight link's href), so whichever navigation wins the final document is that row after one load. The navigation type is not asserted: either racer may produce the document.
  // A "Falling back to browser navigation" line is expected in u5b and u5b-plain after the press, recorded and not asserted; everywhere else the rule of zero stands (u6a to u6d).

  /** A page the Lead reached by a tree row link: opened on row 1, then row 1.1's link pressed, so the address ends `?row=1.1#row-inputs`. */
  async function reachedByRowLink(page: Page, code: string): Promise<void> {
    await openedClean(page, code, '1');
    await chooseRow(page, '1.1');
    await expect(page).toHaveURL(/row=1\.1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    await expect(description(page)).toBeEditable();
  }

  /** The button is a full load of the row that was being opened: the marker of the old document is gone, the address is row 1 (the hash may be kept or not), the title is row 1's, the history is no longer, and the held read ended as failed. */
  async function expectLoadedTheRowBeingOpened(page: Page, held: { readonly failed: Promise<void> }, lengthBefore: number, testInfo: TestInfo, fallbacks: string[]): Promise<void> {
    await page.evaluate(() => Reflect.set(window, '__sameDocument', true));
    await page.locator('[data-input-held-reload]').click();
    await page.waitForFunction(() => Reflect.get(window, '__sameDocument') !== true);
    await expect(page).toHaveURL(/row=1(#row-inputs)?$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    expect(await historyLength(page), 'the load added no entry').toBe(lengthBefore);
    await expect(description(page)).toBeEditable({ timeout: 2500 });
    await held.failed;
    // Recorded, not asserted (DL-492): Next's fallback runs in WebKit and Firefox when the load cancels the held read.
    testInfo.annotations.push({ type: 'fallback-lines', description: String(fallbacks.length) });
  }

  test.describe('u5b: from a row link (?row=1.1#row-inputs): the hold of row 1\'s read, then "Reload the page" is one full load of the row being opened (the marker is gone, ?row=1, title 1, history unchanged, editable within 2.5 s)', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let fallbacks: string[] = [];
    let formWidth = 0;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      const { code } = await assignedEstimate(page, testInfo, false);
      await reachedByRowLink(page, code);
      fallbacks = fallbacksOf(page);
      formWidth = (await page.locator('form[data-part-form]').boundingBox())?.width ?? 0;
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('the hold of row 1\'s read, the notice, and the button loads the row being opened', async ({}, testInfo) => {
      const held = await holdRowRead(page, '1');
      await chooseRow(page, '1');
      await held.reached;
      // The notice comes 5 s after the press; u5a holds a key stream through the hold, so this case only waits for it.
      await expectTheNotice(page, formWidth);
      await expectLoadedTheRowBeingOpened(page, held, await historyLength(page), testInfo, fallbacks);
      held.release();
    });
  });

  test.describe('u5b-plain: from a page opened by its address (?row=1.1, no #): the same hold and the same load of the row being opened', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let fallbacks: string[] = [];
    let formWidth = 0;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      const { code } = await assignedEstimate(page, testInfo, false);
      await openedClean(page, code);
      fallbacks = fallbacksOf(page);
      formWidth = (await page.locator('form[data-part-form]').boundingBox())?.width ?? 0;
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('the hold of row 1\'s read, the notice, and the button loads the row being opened', async ({}, testInfo) => {
      const held = await holdRowRead(page, '1');
      await chooseRow(page, '1');
      await held.reached;
      await expectTheNotice(page, formWidth);
      await expectLoadedTheRowBeingOpened(page, held, await historyLength(page), testInfo, fallbacks);
      held.release();
    });
  });

  // What u5b does after the load, on its own (QLT-845-31: the hold alone is 5 s, so the typing is not run behind it): a page loaded at an address ending `#row-inputs`, as the button leaves it, guards what is typed.
  test.describe('u5b, after the load: a page loaded at ?row=1#row-inputs guards typing: Back asks, Keep editing keeps row 1 and the text, Leave lands on the queue', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      const { code } = await assignedEstimate(page, testInfo, false);
      await page.goto('/queue');
      await page.goto(`/estimates/${code}?row=1#row-inputs`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await expect(description(page)).toBeEditable();
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('typing that cannot be saved is typed in row 1', async () => {
      await typedUnsaved(page);
    });

    test('Back asks, Keep editing keeps row 1 and the text, Leave lands on the queue', async () => {
      await backKeepAndLeave(page, '1');
    });
  });

  test.describe('u5c (the route the reviewer found, probe 6): from a row link, with row 1\'s read held, a script\'s location.replace(location.href) is a fragment navigation: the fields stay read-only, no key of a stream (one per frame, over a second) is accepted, the guard pushes no entry; after the release row 1 is editable within 2.5 s, typing is guarded, and Back asks with the text kept', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      await reachedByRowLink(page, (await assignedEstimate(page, testInfo, false)).code);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('the read of row 1 is held and a script replaces the address: a fragment navigation, the fields stay read-only, no key is accepted, no entry is pushed; after the release row 1 is editable', async () => {
      const held = await holdRowRead(page, '1');
      await chooseRow(page, '1');
      await held.reached;
      await expect(description(page)).toHaveAttribute('readonly', '');
      const lengthBefore = await historyLength(page);
      await page.evaluate(() => {
        Reflect.set(window, '__sameDocument', true);
        window.location.replace(window.location.href);
      });
      // Nothing loaded: the marker is there. One key per animation frame for a second and a bit.
      await description(page).focus();
      const before = await description(page).inputValue();
      for (let frame = 0; frame < 75; frame += 1) {
        await page.keyboard.press('Z');
        await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
      }
      expect(await page.evaluate(() => Reflect.get(window, '__sameDocument')), 'a fragment navigation loads nothing').toBe(true);
      await expect(description(page)).toHaveAttribute('readonly', '');
      await expect(description(page)).toHaveValue(before);
      expect(await historyLength(page), 'the guard pushed no entry').toBe(lengthBefore);
      held.release();
      await expect(page).toHaveURL(/row=1#row-inputs$/);
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await expect(description(page)).toBeEditable({ timeout: 2500 });
      await expect(description(page)).not.toHaveValue(/Z/);
    });

    test('after the hold: typing is guarded, Back asks, Keep editing keeps row 1 and the text, Leave lands on the queue', async () => {
      await typedBackKeepAndLeave(page, '1');
    });
  });

  test('u4f: the old row\'s save fails, another row\'s link is pressed, the dialog asks, "Leave without saving" shows the new row; typing there (the save fails) is guarded: Back asks, Keep editing keeps the new row and the text, and Leave lands exactly on the queue', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedClean(page, code);
    await failSaves(page);
    await description(page).fill(FIRST);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await chooseRow(page, '1');
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(description(page)).toBeEditable();
    await typedBackKeepAndLeave(page, '1');
  });
});

test.describe('DL-491 u6a, u6b, u6c (QLT-845-23): the review\'s refresh of the page and a Leave', () => {
  /**
   * The review's refresh (`router.refresh()`, 300 ms after a save that renamed the row or cleared the figures) is an `_rsc` fetch of the page's own address. It is held until `release()`, which the cases call after "Leave" is
   * pressed: that is the refresh whose fetch a `go(-2)` would cut in the middle (WebKit cancels it, and Next's answer is a hard navigation to the address the page had). `reached()` says whether it was asked for.
   */
  async function holdPageRefresh(page: Page, code: string): Promise<{ readonly release: () => void; readonly reached: Promise<void>; readonly wasAsked: () => boolean }> {
    let release: () => void = () => undefined;
    const opened = new Promise<void>((resolve) => {
      release = resolve;
    });
    let asked = false;
    let reach: () => void = () => undefined;
    const reached = new Promise<void>((resolve) => {
      reach = resolve;
    });
    await page.route(
      (url) => url.pathname === `/estimates/${code}` && url.searchParams.has('_rsc'),
      async (route) => {
        asked = true;
        reach();
        await opened;
        await route.continue().catch(() => undefined);
      },
    );
    return { release, reached, wasAsked: () => asked };
  }

  /** The landing is exact, the document is the same one (a soft navigation: the marker set on it is still there), and the router did not fall back to a hard navigation. */
  async function expectLeftSoftly(page: Page, fallbacks: string[]): Promise<void> {
    await expect(page).toHaveURL(new RegExp(`${QUEUE_OF_TASK.source}`));
    expect(await markerIsSet(page), 'a soft navigation: nothing was loaded').toBe(true);
    expect(fallbacks, 'the router did not fall back to a hard navigation').toEqual([]);
  }

  const partNo = (page: Page) => page.getByRole('textbox', { name: /Part No/ }).first();

  test('u6a: the row name is left with a text whose save fails: no refresh is asked for; Back, "Leave without saving" lands exactly on the queue by a soft navigation', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedFromTheQueue(page, code);
    const fallbacks = fallbacksOf(page);
    const refresh = await holdPageRefresh(page, code);
    await failSaves(page);
    await description(page).fill(TYPED);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expectLeftSoftly(page, fallbacks);
    refresh.release();
    // A save that did not land arms no refresh (DL-491 (b)).
    expect(refresh.wasAsked(), 'no refresh was asked for').toBe(false);
  });

  test('u6b: the row name is saved (its refresh is asked for and held in flight), another field is left unsaved; Back, "Leave without saving": the way out waits for the refresh for at most 1 s and lands exactly on the queue by a soft navigation', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedFromTheQueue(page, code);
    const fallbacks = fallbacksOf(page);
    const refresh = await holdPageRefresh(page, code);
    const saved = savedAnswer(page);
    await description(page).fill(FIRST);
    await description(page).blur();
    expect((await saved).status(), 'the name is saved').toBe(200);
    // The refresh is asked for once the save has landed, and its fetch is in flight when the person leaves.
    await refresh.reached;
    await failSaves(page);
    await partNo(page).fill(TYPED);
    await partNo(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expectLeftSoftly(page, fallbacks);
    refresh.release();
  });

  test('u6d (QLT-845-32): "Leave without saving" to the queue, the estimate opened again by its link with no full load, a row renamed: the page reads itself again, so the figures are cleared and the new name shows (the leave flag did not outlive the leave)', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, true);
    await openedFromTheQueue(page, code);
    const allow = await failSaves(page);
    await description(page).fill(TYPED);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(QUEUE_OF_TASK);
    allow();
    // The estimate is opened again by the queue's own link: the same document, so the gate of the review is the same object as on the first visit.
    await page.locator(`a[href="/estimates/${encodeURIComponent(code)}"]:visible`).first().click();
    await expect(page).toHaveURL(/\/estimates\/[^/?#]+$/);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    expect(await markerIsSet(page), 'the estimate was opened again by the router and not by a load').toBe(true);
    const RENAMED = 'Invented new name of the row';
    // The estimate is Prepared, so the Totals tiles show figures: what they show now is what the refresh has to take away.
    const totals = page.getByRole('region', { name: 'Totals' });
    await expect(totals).toBeVisible();
    await expect(totals).not.toContainText(CLEARED);
    const figuresBefore = await totals.innerText();
    const saved = savedAnswer(page);
    await description(page).fill(RENAMED);
    await description(page).blur();
    expect((await saved).status(), 'the new name is saved').toBe(200);
    // The refresh that the save asks for ran. The line that says "cleared" is drawn from the save's own answer and shows even when the page was not read again, so it proves nothing here: the TILES are what shows it
    // (the designed cleared state: "Cleared" and the notice), the old figures are gone, and the tree's row has the new name.
    await pageRead(page);
    await expect(totals).toContainText(CLEARED);
    await expect(page.getByText(CLEARED_NOTICE_TITLE)).toBeVisible();
    expect(await totals.innerText(), 'the tiles no longer show the old figures').not.toBe(figuresBefore);
    await openTreePanel(page);
    await expect(treePanel(page)).toContainText(RENAMED);
  });

  test('u6c: the same, with "Save draft and leave": the draft is saved, the way out waits for the refresh for at most 1 s, and it lands exactly on the queue by a soft navigation', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedFromTheQueue(page, code);
    const fallbacks = fallbacksOf(page);
    const refresh = await holdPageRefresh(page, code);
    const saved = savedAnswer(page);
    await description(page).fill(FIRST);
    await description(page).blur();
    expect((await saved).status(), 'the name is saved').toBe(200);
    await refresh.reached;
    const allow = await failSaves(page);
    await partNo(page).fill(TYPED);
    await partNo(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    allow();
    const draft = savedAnswer(page);
    await leaveDialog(page).getByRole('button', { name: 'Save draft and leave', exact: true }).click();
    expect((await draft).status(), 'the draft is saved').toBe(200);
    await expectLeftSoftly(page, fallbacks);
    refresh.release();
  });
});

// The cases whose set-up is the Prepared estimate (the real shape of DEF-149, DL-434: a Lead edits a Prepared estimate and its figures clear) and the same cases on a Draft estimate, which has no Engineer sign-in, no Calculate and
// no first-save read to wait for, so the file fits the desktop shard (QLT-845-31). Each Draft case keeps its meaning because what it asserts is the history, the guard and the typed text, none of which depends on the
// figures being current; the Prepared variants of the three core shapes are in the describe below.

/** The sequence of u2, from a clean page: row 1's read held, row 1 pressed, then row 1.1 (the row on screen), released, typed, Back asks, Keep editing, Leave. One unbroken sequence, in the one case that runs it (DL-628). */
async function u2Sequence(page: Page): Promise<void> {
  const held = await holdRowRead(page, '1');
  await chooseRow(page, '1');
  await held.reached;
  // The row on screen is still 1.1: the link back to it is pressed before row 1 has been drawn (the guard takes it and writes it once row 1 has landed).
  await chooseRow(page, '1.1');
  held.release();
  await expect(page).toHaveURL(/row=1\.1#row-inputs$/);
  await expect(page.locator('#part-form-title')).toContainText('1.1');
  // The hold ends with the write, not by its 5 s fail-open end (QLT-845-24): the real links end in `#row-inputs`, so the link back to the row on screen has to be taken by the guard like any other.
  await expect(description(page)).toBeEditable({ timeout: 2500 });
  await typedBackKeepAndLeave(page, '1.1');
}

/** The set-up of u5a: a task, row 1.1 opened from the queue with nothing typed. Answers the width of the form (the notice must not widen it). */
async function u5aSetUp(page: Page, code: string): Promise<number> {
  await openedClean(page, code);
  return (await page.locator('form[data-part-form]').boundingBox())?.width ?? 0;
}

/**
 * The hold of u5a, from the page the set-up left. `full`: the Draft twin, which holds a key stream for the whole 6.5 s; not `full`: the Prepared variant, which holds it as long as it takes for the notice to be there at 5 s. The
 * tail (type, Back, Keep editing, a second Back, Leave) is the next case of the Draft group, and "u5a, after the hold" of the Prepared one (QLT-845-31, AQP-512).
 */
async function u5aHold(page: Page, formWidth: number, full: boolean): Promise<void> {
  const held = await holdRowRead(page, '1');
  await chooseRow(page, '1');
  await held.reached;
  // The Draft twin holds a key every 500 ms for about 6.5 s; the Prepared variant (the real shape of the hold) holds the stream only as long as it takes for the notice to be there at 5 s (QLT-845-31).
  await keysThroughTheHold(page, full ? 6500 : 5500);
  await expectTheNotice(page, formWidth);
  held.release();
  await expect(page).toHaveURL(/row=1#row-inputs$/);
  await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
  await expect(description(page)).toBeEditable({ timeout: 2500 });
  // No key of the stream reached row 1's box either, and the notice went with the hold (R3).
  await expect(description(page)).not.toHaveValue(/Z/);
  await expect(page.locator('[data-input-held-slow]')).toHaveCount(0);
}

/** Text that cannot be saved is typed in the row on screen, one Back asks with the text still there, and "Leave without saving" lands exactly on the queue. */
async function typedAskedOnceAndLeft(page: Page): Promise<void> {
  await failSaves(page);
  await description(page).fill(TYPED);
  await description(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
  await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
  await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
  await expect(page).toHaveURL(/\/queue$/);
}

async function saveDraftCase(page: Page, testInfo: TestInfo, prepared: boolean, twice: boolean): Promise<void> {
  const { code } = await assignedEstimate(page, testInfo, prepared);
  const allowSaves = await typedInTheSecondRow(page, code, prepared);
  if (twice) await backTwiceAsks(page);
  else await backAsksOnce(page);
  await saveDraftAndLeave(page, allowSaves);
}

/** One Back, and the dialog asks. */
async function backAsksOnce(page: Page): Promise<void> {
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
}

/**
 * "Save draft and leave" from the dialog that is up: the saves are let through, the answer of the save is waited for (QLT-845-07), and what it says is read **as soon as it is here**, before the page leaves: its status, and what was
 * sent. Nothing of the response is read after the page has gone (AQP-512: a response read after a leave, or on a test that has run out of time, is "disposed"). The server is then asked for the part, through the API, which does not need the page.
 */
async function saveDraftAndLeave(page: Page, allowSaves: () => void): Promise<void> {
  const row = await rowOnScreen(page);
  const saved = savedAnswer(page);
  allowSaves();
  await leaveDialog(page).getByRole('button', { name: 'Save draft and leave', exact: true }).click();
  await expectStoredOnTheWayOut(page, await saved, row);
  await expect(page).toHaveURL(/\/queue$/);
}

/**
 * A serial group of one case on one page, its preconditions in the group's hooks (DEF-191, DL-632; c3b's pattern, DL-404): the `setUps` make the estimate and open the page, one hook each, `run` is the whole case, unbroken, with every assertion and wait
 * it had. The hook has its own limit and no reload lies between it and the case. A retry re-runs the group, hook included. The case keeps its own title.
 */
function hookedCase(group: string, title: string, setUps: ReadonlyArray<(page: Page, testInfo: TestInfo) => Promise<void>>, run: (page: Page) => Promise<void>): void {
  test.describe(`${group} (DEF-191): a serial group of one case, its preconditions in the hook`, () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    // One `beforeAll` for each step of the set-up, each with its own limit (DL-634 (a)); the first also makes the shared page.
    setUps.forEach((setUp, index) => {
      const hook = `hook${index + 1}`;
      test.beforeAll(async ({ browser }, testInfo) => {
        stamp(`${group} ${hook} begin`); // [AQP-557 phases]
        if (index === 0) {
          ({ context, page } = await sharedPage(browser, testInfo));
          stamp(`${group} ${hook} page`); // [AQP-557 phases]
        }
        await setUp(page, testInfo);
        stamp(`${group} ${hook} ready`); // [AQP-557 phases]
      });
    });

    test.afterAll(async () => {
      await context.close();
    });

    test(title, async () => {
      stamp(`${group} case begin`); // [AQP-557 phases]
      await run(page);
      stamp(`${group} case end`); // [AQP-557 phases]
    });
  });
}

/** A context and a page of the project's own (its signed-in state, address and width) for a serial group of cases that share one page, as `estimate-tree-names.spec.ts` shares one (AQP-512). */
async function sharedPage(browser: Browser, testInfo: TestInfo): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
  const { baseURL, viewport, hasTouch, storageState } = testInfo.project.use;
  const context = await browser.newContext({
    ...(storageState === undefined ? {} : { storageState }),
    ...(baseURL === undefined ? {} : { baseURL }),
    ...(viewport === undefined ? {} : { viewport }),
    ...(hasTouch === undefined ? {} : { hasTouch }),
  });
  return { context, page: await context.newPage() };
}

test.describe('DL-434: the same three core cases on a Prepared estimate (the real shape of DEF-149: a Lead edits a Prepared estimate and its figures clear)', () => {
  hookedCase(
    'u2 on a Prepared estimate',
    'u2 on a Prepared estimate: the unarmed superseded link, then Back asks, Keep editing keeps row 1.1 and the text, Leave lands on the queue',
    [async (page, testInfo) => openedClean(page, (await assignedEstimate(page, testInfo, true)).code)],
    u2Sequence,
  );

  /**
   * The Prepared variant goes through the first save's read (the settle wait of DL-482 (7)) and asks once, not twice: the Draft variant above asks twice, and the second Back adds nothing to this case. It ran 29 to 33 s on a
   * loaded tablet (AQP-512, DEF-156), so it is a serial group on one page: its set-up is two hooks (each has its own limit), and the Back that asks and the "Save draft and leave" that saves are its two cases. Every
   * assertion of the one case is in one of them; the limit is not touched. A retry re-runs the group.
   */
  test.describe('"Save draft and leave" saves what was typed and leaves the page, on a Prepared estimate', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let code = '';
    let allowSaves: () => void = () => undefined;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      code = (await assignedEstimate(page, testInfo, true)).code;
    });

    test.beforeAll(async () => {
      allowSaves = await typedInTheSecondRow(page, code, true);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('Back asks, with what was typed behind the dialog', async () => {
      await backAsksOnce(page);
    });

    test('"Save draft and leave" saves what was typed, on the row on screen, and leaves the page', async () => {
      await saveDraftAndLeave(page, allowSaves);
    });
  });

  // The hold of the Prepared u5a (QLT-845-31), 30.4 s on a loaded tablet in the same run (AQP-512): a serial group on one page, its set-up (a task, row 1.1 opened) in a hook and the hold, the notice and the release in the case.
  test.describe('u5a on a Prepared estimate: the hold of row 1\'s read, no key accepted, the notice, the release: row 1 is editable within 2.5 s and the notice is gone', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let formWidth = 0;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      formWidth = await u5aSetUp(page, (await assignedEstimate(page, testInfo, true)).code);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('the hold of row 1\'s read: no key accepted, the notice, the release: row 1 is editable within 2.5 s and the notice is gone', async () => {
      await u5aHold(page, formWidth, false);
    });
  });

  // The tail of the Prepared u5a, on its own (QLT-845-31): the page a hold ends on is `?row=1#row-inputs`; on a Prepared estimate typing there is guarded and Back asks.
  test('u5a, after the hold, on a Prepared estimate: row 1 at ?row=1#row-inputs guards typing: Back asks with the text kept, Leave lands on the queue', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, true);
    await page.goto('/queue');
    await page.goto(`/estimates/${code}?row=1#row-inputs`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(description(page)).toBeEditable();
    await typedAskedOnceAndLeft(page);
  });
});


// Evidence for the pull request and for NFR-019, recorded with the browser's version: whether a listener added to the window with `capture: true` runs before one added without it in this browser. No code of the product
// depends on the answer (DL-487: option A, which did, was withdrawn); this only records it, so a later reader sees what each engine does. It asserts nothing about the value.
test.describe('engine order of window listeners (evidence only)', () => {
  test('records the order for this browser', async ({ page, browser, browserName }, testInfo) => {
    await page.goto('about:blank');
    const captureFirst = await page.evaluate(() => {
      const order: string[] = [];
      const bubble = (): void => void order.push('bubble');
      const capture = (): void => void order.push('capture');
      window.addEventListener('leave-guard-order-probe', bubble);
      window.addEventListener('leave-guard-order-probe', capture, true);
      window.dispatchEvent(new Event('leave-guard-order-probe'));
      window.removeEventListener('leave-guard-order-probe', bubble);
      window.removeEventListener('leave-guard-order-probe', capture, true);
      return order[0] === 'capture';
    });
    testInfo.annotations.push({ type: 'engine-order', description: `${browserName} ${browser.version()}: on the window, the capture listener runs first = ${String(captureFirst)}` });
    expect(typeof captureFirst).toBe('boolean');
  });
});

test.describe('DEF-149: Back after a link to another row of the same page', () => {
  // The landing address is exact: the page before the estimate page is the queue, so a way out that goes one entry too far (to the page before the queue) is a failure and not "the page is left" (DL-476 note 7).
  test('Back, then "Leave without saving": the queue, and no entry further back', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await typedInTheSecondRow(page, code, false);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/\/queue$/);
  });

  test('Back, Back again with the dialog up, then "Leave without saving": the queue, not the entry before it (the overshoot)', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await typedInTheSecondRow(page, code, false);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/\/queue$/);
  });

  test('Back, then "Save draft and leave": the queue, and the typed text is saved first', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    const allowSaves = await typedInTheSecondRow(page, code, false);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    allowSaves();
    const row = await rowOnScreen(page);
    const saved = savedAnswer(page);
    await leaveDialog(page).getByRole('button', { name: 'Save draft and leave', exact: true }).click();
    await expectStoredOnTheWayOut(page, await saved, row);
    await expect(page).toHaveURL(/\/queue$/);
  });

  test('"Leave without saving" leaves the page: the one before is shown', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await typedInTheSecondRow(page, code, false);
    await backTwiceAsks(page);
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/\/queue$/);
  });

  test('"Save draft and leave" saves what was typed and leaves the page', async ({ page }, testInfo) => {
    await saveDraftCase(page, testInfo, false, true);
  });

  test('"Keep editing" keeps the guard armed: the page stays, the text stays, and a later Back asks again', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await typedInTheSecondRow(page, code, false);
    await backTwiceAsks(page);
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(description(page)).toHaveValue(TYPED);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(page).toHaveURL(/\/estimates\//);
  });
});

/**
 * DL-476 note 8, R1: **a link to a place on the page adds no history entry while the guard is installed.** The browser pushes one for it (the skip link `#main`, the rates-changed notice's `#review-calculate`), and the
 * guard's way out (two steps back from its own entry) then lands on the page itself. The guard does such a jump itself: it replaces the `#` of the address and moves scroll and focus (`leave-guard.ts`, `onFragmentClick`).
 * Each case lands on the exact address of the page before (`/queue`), with both choices of the dialog. Cases (vii) to (ix) of the ruling, and the one it did not name: a jump made while the page was still clean, before
 * the first keystroke (an entry made then would sit under the guard's entry). The person ledger is still +0 (the set-up's Lead and Engineer; the material of (vii) is not a person).
 */

const CHOICES = ['Leave without saving', 'Save draft and leave'] as const;

/** The page's history length: a jump that added an entry would show here. */
const historyLength = (page: Page): Promise<number> => page.evaluate(() => window.history.length);

/** Opens the estimate from the queue (so the queue is the page before it), edits a field and leaves it: saved, and the guard has armed itself and stays armed. */
async function armed(page: Page, code: string, row: string | null = '1.1', prepared = true): Promise<void> {
  await page.goto('/queue');
  await page.goto('/estimates/' + code + (row === null ? '' : `?row=${row}`), { waitUntil: 'domcontentloaded' });
  if (row !== null) await expect(page.locator('#part-form-title')).toContainText(row);
  await expect(page.locator('form[data-part-form]')).toBeVisible();
  await expect(description(page)).toBeEnabled();
  const saved = savedAnswer(page);
  await description(page).fill(FIRST);
  await description(page).blur();
  expect((await saved).status(), 'the first save').toBe(200);
  // DL-482 (7), DEF-150 (UNCONFIRMED on master): a settle wait, not a fix. A Prepared estimate reads itself again after its first save and draws the line that says its figures are cleared; what is pressed next waits for that read. A Draft does not read itself again.
  if (prepared) await pageRead(page);
}

/**
 * The guard is armed by typing that cannot be saved (QLT-845-10): no save goes through, so the page does not clear its figures and read itself again, and a notice that only a page with current figures draws (the
 * rates-changed notice) stays. Answers the way to let the saves through again. No wait is added.
 */
async function armedUnsaved(page: Page, code: string, row = '1.1'): Promise<() => void> {
  await page.goto('/queue');
  await page.goto('/estimates/' + code + `?row=${row}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#part-form-title')).toContainText(row);
  await expect(page.locator('form[data-part-form]')).toBeVisible();
  await expect(description(page)).toBeEnabled();
  const allow = await failSaves(page);
  await description(page).fill(FIRST);
  await description(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  return allow;
}

/** After a jump: text that cannot be saved is typed, Back asks with the text still there, and the chosen way out lands on the page before. A case that armed the guard by failing saves already passes its way to let them through. */
async function typeBackAndLeave(page: Page, choice: (typeof CHOICES)[number], alreadyFailing?: () => void): Promise<void> {
  const allow = alreadyFailing ?? (await failSaves(page));
  await description(page).fill(TYPED);
  await description(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  await page.evaluate(() => window.history.back());
  await expect(leaveDialog(page)).toBeVisible();
  await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
  allow();
  const row = await rowOnScreen(page);
  const saved = choice === 'Save draft and leave' ? savedAnswer(page) : null;
  await leaveDialog(page).getByRole('button', { name: choice, exact: true }).click();
  if (saved !== null) await expectStoredOnTheWayOut(page, await saved, row);
  await expect(page).toHaveURL(/\/queue$/);
}

for (const choice of CHOICES) {
  test.describe(`DEF-149 (R1): a link to a place on the page, then Back and "${choice}"`, () => {
    test('(viii) the skip link, with the guard armed: no entry is added, and the way out is the queue', async ({ page }, testInfo) => {
      const { code } = await assignedEstimate(page, testInfo, false);
      await armed(page, code, '1.1', false);
      const before = await historyLength(page);
      // The skip link is the first stop of the page; the Description field has the focus after the save, so the link is given the focus here and pressed with Enter.
      await page.evaluate(() => (document.querySelector('a[href="#main"]') as HTMLElement | null)?.focus());
      await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);
      expect(await historyLength(page), 'the jump added no history entry').toBe(before);
      await typeBackAndLeave(page, choice);
    });

    test('(xi) the skip link while the page is still clean, then the first keystroke: no entry sits under the guard\'s, and the way out is the queue', async ({ page }, testInfo) => {
      const { code } = await assignedEstimate(page, testInfo, false);
      await page.goto('/queue');
      await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#part-form-title')).toContainText('1.1');
      await expect(description(page)).toBeEnabled();
      const before = await historyLength(page);
      await page.evaluate(() => (document.querySelector('a[href="#main"]') as HTMLElement | null)?.focus());
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);
      expect(await historyLength(page), 'the jump added no history entry').toBe(before);
      await typeBackAndLeave(page, choice);
    });

    test('(vii) the rates-changed notice\'s link, pressed with Enter with the guard armed: Recalculate has the focus, the address ends #review-calculate, no entry is added, and the way out is the queue', async ({ page }, testInfo) => {
      const materialId = await insertPrivateMaterial({ pricePerKg: '137.37', specificGravity: '7.37', scrapRate: '27.37' });
      const { code } = await assignedEstimate(page, testInfo, true, materialId);
      await changePrivateMaterial(materialId, { pricePerKg: '9137.73', specificGravity: '7.37', scrapRate: '27.37' });
      // QLT-845-10: the notice is drawn only while the figures are current, so the guard is armed by typing that is not saved (the figures stay), not by a save that clears them.
      const allow = await armedUnsaved(page, code);
      const notice = page.getByRole('status').filter({ hasText: 'Rates changed since this was calculated.' });
      await expect(notice).toBeVisible();
      const link = notice.getByRole('link', { name: 'Recalculate' });
      const before = await historyLength(page);
      await link.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#review-calculate$/);
      await expect(page.locator('#review-calculate')).toBeFocused();
      expect(await historyLength(page), 'the jump added no history entry').toBe(before);
      await typeBackAndLeave(page, choice, allow);
    });

    test('(ix) the Engineer\'s page, armed, a section-strip link: no entry is added, the section\'s heading has the focus, and the way out is the queue', async ({ page }, testInfo) => {
      const { code } = await assignedEstimate(page, testInfo, false);
      await signInAs(page, E2E_ENGINEER);
      await armed(page, code, null, false);
      const before = await historyLength(page);
      const addressBefore = page.url();
      const strip = page.locator('[data-section-strip] a').nth(1);
      // QLT-845-11 (PF-24b): the link names its section's heading; its own handler moves the focus there and prevents the default, so the address does not change either.
      const named = (await strip.getAttribute('href')) ?? '';
      expect(named, 'the strip link names a heading on the page').toMatch(/^#.+/);
      await strip.click();
      expect(await historyLength(page), 'the jump added no history entry').toBe(before);
      await expect(page.locator(`[id="${named.slice(1)}"]`)).toBeFocused();
      expect(page.url(), 'the strip writes no hash').toBe(addressBefore);
      await typeBackAndLeave(page, choice);
    });
  });
}

test.describe('PF-23, PF-24 (ux ruling, section 11): the behaviour of the links', () => {
  test('PF-23a: three rows chosen by their links, then Back with nothing typed, shows the page before the review and not the previous row', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await page.goto('/queue');
    await page.goto('/estimates/' + code, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    for (const row of ['1', '1.1', '1']) {
      await chooseRow(page, row);
      await expect(page).toHaveURL(new RegExp(`row=${row.replace('.', '\\.')}#row-inputs$`));
    }
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(/\/queue$/);
  });

  test('PF-23b: a Ctrl-click on a row link opens it in a new tab, and this page\'s address is unchanged', async ({ page, context }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    const here = page.url();
    await openTreePanel(page);
    const opened = context.waitForEvent('page');
    await rowLink(page, '1').click({ modifiers: ['Control'] });
    const tab = await opened;
    await expect(tab).toHaveURL(/row=1#row-inputs$/);
    expect(page.url(), 'this page\'s address is unchanged').toBe(here);
  });

  test('PF-24a and PF-24c: the skip link with Enter, then Tab: focus is inside main, the address ends #main and the history is no longer; with nothing unsaved Back leaves with no question', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await page.goto('/queue');
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    const before = await historyLength(page);
    await page.evaluate(() => (document.querySelector('a[href="#main"]') as HTMLElement | null)?.focus());
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    expect(await historyLength(page), 'the jump added no history entry').toBe(before);
    await page.keyboard.press('Tab');
    const inMain = await page.evaluate(() => document.activeElement instanceof Element && document.activeElement.closest('main') !== null && document.activeElement.getAttribute('href') !== '#main');
    expect(inMain, 'the next Tab lands on something inside main').toBe(true);
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/queue$/);
  });
});

/**
 * QLT-845-09: the queue and the estimate are ONE document, or a value on the window cannot show whether a traversal loaded the page again. The queue is opened by its address (one load), a marker is set on its window, and
 * the estimate is reached by pressing the task's link in the queue (a router push, no load). `?q=` makes the Lead's queue show this task whatever else the shared database holds.
 */
const MARKER = '__stillTheSamePage';
const queueOf = (code: string): string => `/queue?q=${encodeURIComponent(code)}`;
const QUEUE_OF_TASK = /\/queue\?q=[^#]+$/;
const markerIsSet = (page: Page): Promise<unknown> => page.evaluate((name) => Reflect.get(window, name), MARKER);

async function openedFromTheQueue(page: Page, code: string): Promise<void> {
  await page.goto(queueOf(code));
  const link = page.locator(`a[href="/estimates/${encodeURIComponent(code)}"]:visible`).first();
  await expect(link).toBeVisible();
  await page.evaluate((name) => Reflect.set(window, name, true), MARKER);
  await link.click();
  await expect(page).toHaveURL(/\/estimates\/[^/?#]+$/);
  await expect(page.locator('form[data-part-form]')).toBeVisible();
  expect(await markerIsSet(page), 'the estimate was opened by the router and not by a load').toBe(true);
}

/** The skip link, pressed with Enter: the guard rewrites the address with a `#` and adds no entry. */
async function skipLinkJump(page: Page): Promise<void> {
  await page.evaluate(() => (document.querySelector('a[href="#main"]') as HTMLElement | null)?.focus());
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
}

test.describe('R1: the # a jump writes is a real entry of the router', () => {
  test('Back and Forward through the entry the jump rewrote are soft navigations: Next keeps its router state, and nothing is loaded again', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedFromTheQueue(page, code);
    await skipLinkJump(page);
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(QUEUE_OF_TASK);
    expect(await markerIsSet(page), 'Back out of the rewritten entry was a soft navigation').toBe(true);
    await page.evaluate(() => window.history.forward());
    await expect(page).toHaveURL(/\/estimates\/[^/?#]+#main$/);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    expect(await markerIsSet(page), 'Forward into the rewritten entry was a soft navigation').toBe(true);
    expect(await page.evaluate(() => performance.getEntriesByType('navigation').length), 'one document load in all').toBe(1);
  });

  test('typed text and the guard survive Back out of the rewritten entry: the dialog asks, the text is behind it, nothing is loaded again, and "Keep editing" shows the text', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    await openedFromTheQueue(page, code);
    await skipLinkJump(page);
    await expect(description(page)).toBeEnabled();
    await failSaves(page);
    await description(page).fill(TYPED);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(descriptionBehindDialog(page)).toHaveValue(TYPED);
    expect(await markerIsSet(page), 'Back to the guard was a soft navigation').toBe(true);
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(description(page)).toHaveValue(TYPED);
    expect(await markerIsSet(page), 'still the same document after "Keep editing"').toBe(true);
  });
});

test.describe('R1: the # a jump writes survives the page being read again', () => {
  test('the skip link, then a save that makes the page read itself again (router.refresh): the address still ends #main, with the row', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, true);
    await page.goto('/queue');
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    await expect(description(page)).toBeEnabled();
    await page.evaluate(() => (document.querySelector('a[href="#main"]') as HTMLElement | null)?.focus());
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    // The first save of a Prepared estimate takes its figures to cleared, and the page then reads itself again (`review-form.tsx`: a refresh a short while after the save).
    const saved = savedAnswer(page);
    await description(page).fill(FIRST);
    await description(page).blur();
    expect((await saved).status(), 'the save').toBe(200);
    // The read has COMMITTED when the page draws what it brought: the tree's line that says the figures are cleared. Only then is the address read, so it cannot pass before the router has written its own.
    await pageRead(page);
    await expect(description(page)).toHaveValue(FIRST);
    await expect(page).toHaveURL(/row=1\.1.*#main$/);
  });
});
