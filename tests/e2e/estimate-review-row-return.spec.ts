import { expect, type Browser, type BrowserContext, type Page, type TestInfo } from '@playwright/test';

import { CLEARED_NOTICE_TITLE, TREE_CLEARED_LINE } from '../../src/components/features/estimate-review/review-texts';

import { assignedEstimate } from './support/assigned-estimate';
import { control, isPatchOfInputs, nextSave, NUMBER_RULE, partForm } from './support/part-form';
import { closeDrawer, columnReady, countPageReads, countPartReads, openTreePanel, reviewButton } from './support/review-tree';
import { DEVELOPMENT_URL } from './support/servers';
import { test } from './support/test';

/**
 * DL-470 (3): the Lead's page is seeded with the open row's data (DEF-141, #827) and editable (DEF-131, #806). **A row that is edited, left, and opened again shows what was saved, and the next save is accepted.** The
 * form of a row is keyed by the row, so opening a row again mounts it afresh; if that mount started from the page's first snapshot (the seed) it would show the values from before the edit, and the next save would be
 * refused 409 because it carries the revision of the snapshot. This is the case as a Lead on a Prepared estimate: edit row 1 and let it save, open row 1.1, open row 1 again, expect the saved value and a second
 * save that goes through.
 *
 * The estimate is made through the API by the set-up Lead for the set-up Engineer (**no person is made**, DL-422) and is Prepared (a Lead may correct the inputs of a Prepared estimate).
 *
 * DEF-131 Row E, GitHub 918 items 1 and 2 (QA's final regression of 3 Dec 2026): the two data-path checks that had no case on the Lead's page. **ED-4**, the 30-second save: a typed value is saved by the tick while the
 * box keeps focus, and a value the rule refuses is not sent (a Draft and a Prepared estimate; the tick is Playwright's clock, as in `estimate-autosave.spec.ts`). **ED-9**, the refused-value variant: "-5" typed, its box
 * left, another row pressed: the page asks "Leave without saving?", nothing was sent, "Keep editing" keeps the row, the text and the message, and "Leave without saving" opens the pressed row without it. Both are
 * made the same way as the cases above (no person).
 */

const FIRST = 'Invented description, first save';
const SECOND = 'Invented description, second save';
const description = (page: Page) => page.getByRole('textbox', { name: /Description/ }).first();
const treePanel = (page: Page) => page.locator('[data-review-tree]');
const rowLink = (page: Page, row: string) => treePanel(page).locator(`a[href*="row=${row}#row-inputs"]`).first();
/** Below 1024 px the tree is the Engineer's panel (768 px) or drawer (360 px, DEF-174 slice 3b): it is opened before a row is chosen. */
async function chooseRow(page: Page, row: string): Promise<void> {
  await openTreePanel(page);
  await rowLink(page, row).click();
}
/** A write of the row's inputs: the answer to the form's save of a value. */
const savedAnswer = (page: Page) => page.waitForResponse((response) => response.request().method() !== 'GET' && /\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+(\/inputs)?$/.test(new URL(response.url()).pathname));

/** A context and a page of the project's own (its signed-in state, address and width) for a serial group of cases that share one page, as `leave-guard-history.spec.ts` and `approve-override.spec.ts` do (AQP-488, GitHub issue 871). */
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

test.describe('DL-470 (3): a row opened again shows what was saved', () => {
  test('edit row 1 and save, open row 1.1, open row 1 again: the saved text is shown, and a further save is not refused', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, true);
    await page.goto(`/estimates/${code}`);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    await expect(page.locator('#part-form-title')).toContainText('1');

    // Edit row 1 and let it save (leaving the box saves it). The first save of a Prepared estimate clears its figures and the island reads the page once: that read is waited for, so it is not counted with the presses.
    const first = savedAnswer(page);
    const drawnAgain = page.waitForResponse((response) => response.request().method() === 'GET' && response.url().includes('/estimates/' + code) && response.url().includes('_rsc='));
    await description(page).fill(FIRST);
    await description(page).blur();
    expect((await first).status(), 'the first save').toBe(200);
    await drawnAgain;

    // Open the part under it, then row 1 again. Each press is one read of the page and no read of the part: the row takes the seed of the page its link drew (DL-496 (4)).
    const pageReads = countPageReads(page);
    const partReads = countPartReads(page);
    await chooseRow(page, '1.1');
    await expect(page).toHaveURL(/row=1\.1/);
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    await expect(description(page)).toBeEnabled();
    expect(pageReads(), 'one read of the page for the press').toBe(1);
    expect(partReads(), 'no read of the part after the press').toBe(0);
    await chooseRow(page, '1');
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    await expect(description(page)).toBeEnabled();
    expect(pageReads(), 'one more read of the page for the second press').toBe(2);
    expect(partReads(), 'no read of the part after the second press').toBe(0);

    // The form shows what was saved, not the page's first snapshot.
    await expect(description(page)).toHaveValue(FIRST);

    // And the next save carries the right revision: it is accepted.
    const second = savedAnswer(page);
    await description(page).fill(SECOND);
    await description(page).blur();
    const answer = await second;
    expect(answer.status(), 'the second save (409 would be a stale revision)').toBe(200);
    await expect(description(page)).toHaveValue(SECOND);
  });
});

/**
 * DEF-210 (AQP-578; DL-697 (1)), print-only: the cause step for QLT-811-02 below, which failed both attempts of a master push at [mobile] in assertion mode (`#part-form-title` kept "1.1 · ..." for 15 s where "1 ·" was expected, once after
 * `page.goBack()` and once right after the case's own `history.pushState`). At each step of the case, and every 250 ms for 2 s after the `pushState`, one line tagged `[AQP-578 steps]` is printed on **every** attempt: the page address (the
 * estimate's code replaced by `:id`, then the search and the hash), the text of `#part-form-title` (cut to 60 characters; invented data), `history.length`, and whether `__NA` (the mark Next puts on the history state of an address it
 * wrote) is in `history.state`. It only reads the page: nothing is awaited but the read itself, and a read that fails prints one line and fails nothing. Remove it when DEF-210 is closed.
 */
function rowReturnLines(page: Page, testInfo: TestInfo): { readonly step: (label: string) => Promise<void>; readonly pollAfterPush: () => void } {
  const startedAt = Date.now();
  const step = async (label: string): Promise<void> => {
    if (page.isClosed()) return;
    const head = `[AQP-578 steps] ${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | ${label} | at +${String(Date.now() - startedAt)} ms`;
    try {
      const read = await page.evaluate(() => {
        const title = document.querySelector('#part-form-title');
        const state: unknown = window.history.state;
        const marked = typeof state === 'object' && state !== null && '__NA' in state;
        const path = window.location.pathname.replace(/[/]estimates[/][^/]+/, '/estimates/:id');
        return { address: path + window.location.search + window.location.hash, title: title === null ? 'no title' : (title.textContent ?? '').trim().slice(0, 60), length: window.history.length, marked };
      });
      process.stdout.write(`${head} | address ${read.address} | title "${read.title}" | history.length ${String(read.length)} | __NA ${read.marked ? 'present' : 'absent'}\n`);
    } catch (error) {
      process.stdout.write(`${head} | the read failed: ${error instanceof Error ? error.message.split(String.fromCharCode(10))[0] ?? 'unknown' : 'unknown'}\n`);
    }
  };
  return {
    step,
    pollAfterPush: () => {
      for (let after = 250; after <= 2_000; after += 250) setTimeout(() => void step(`${String(after)} ms after the pushState`), after);
    },
  };
}

test.describe('The island follows the address and the leave guard still asks', () => {
  /** What the guard says and its two answers (the Engineer's own cases hold the words: estimate-save.spec.ts). */
  const leaveDialog = (page: Page) => page.getByRole('alertdialog', { name: 'Leave without saving?' });

  test('Back with a value typed and not saved asks "Leave without saving?", keeps the typed value and the open row after "Keep editing", and leaves after "Leave without saving"', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, true);
    await page.goto('/queue');
    await page.goto('/estimates/' + code);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    // A save that cannot go through keeps the value typed and not saved, which is what arms the guard.
    await page.route((url) => isPatchOfInputs(url.toString(), 'PATCH'), (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()));
    await description(page).fill(FIRST);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();

    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(page).toHaveURL(new RegExp('/estimates/' + code));
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(description(page)).toHaveValue(FIRST);
    await expect(page.locator('#part-form-title')).toContainText('1');

    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(page).toHaveURL(/\/queue$/);
  });

  /** The island has replaced the first paint and the open row's form is ready to be typed in. */
  async function ready(page: Page): Promise<void> {
    await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
    await columnReady(page);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
    await expect(description(page)).toBeEnabled();
  }

  /** The saves that cannot go through: what is typed after this stays typed and not saved (the gate is dirty). Answers the way to let them through again. */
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

  /** The open row's Description while the dialog is up: the dialog hides the rest of the page from the accessibility tree, so the box is found by the tree it is in, hidden or not. */
  const descriptionBehindDialog = (page: Page) => page.getByRole('textbox', { name: /Description/, includeHidden: true }).first();

  /**
   * Back is pressed with the guard armed and text typed and not saved: the dialog asks, with the row and the text still on the screen (QLT-811-01); "Keep editing" keeps the guard armed, so a second Back asks again; then
   * the person leaves: "Leave without saving" goes to the page before, and "Save draft and leave" saves and goes there (DEF-149: the guard counted its entries wrongly once the island had rewritten the address). `finish` 'keep'
   * stays on the page instead; `once` stops after the first "Keep editing".
   */
  async function backAsksWithTheTextStill(page: Page, title: RegExp, typed: string, finish: 'once' | 'keep' | 'leave' | 'save', allowSaves: () => void = () => undefined): Promise<void> {
    await firstBackAsks(page, title, typed);
    // `once`: the question, with the row and the text, and "Keep editing"; the second Back and the ways out are the other cases' (the move case already pays for the Prepared estimate's refresh).
    if (finish === 'once') return;
    await secondBackAsks(page, typed, finish, allowSaves);
  }

  /** The first half of the above: Back asks with the row and the text still on the screen, and "Keep editing" keeps both (the guard stays armed). */
  async function firstBackAsks(page: Page, title: RegExp, typed: string): Promise<void> {
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(page.locator('#part-form-title')).toHaveText(title);
    await expect(descriptionBehindDialog(page)).toHaveValue(typed);
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(page.locator('#part-form-title')).toHaveText(title);
    await expect(description(page)).toHaveValue(typed);
  }

  /** The second half: a second Back asks again with the text still there, then the way out (`keep` stays, `save` saves and leaves, `leave` leaves without saving). */
  async function secondBackAsks(page: Page, typed: string, finish: 'keep' | 'leave' | 'save', allowSaves: () => void = () => undefined): Promise<void> {
    await page.evaluate(() => window.history.back());
    await expect(leaveDialog(page)).toBeVisible();
    await expect(descriptionBehindDialog(page)).toHaveValue(typed);
    if (finish === 'keep') {
      await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
      await expect(leaveDialog(page)).toHaveCount(0);
      await expect(description(page)).toHaveValue(typed);
      return;
    }
    if (finish === 'save') {
      allowSaves();
      await leaveDialog(page).getByRole('button', { name: 'Save draft and leave', exact: true }).click();
    } else {
      await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    }
    await expect(page).toHaveURL(/\/queue$/);
  }

  /**
   * An estimate with a third row (made through the API, with no menu to drive: the menus of the tree are the Engineer's and are covered by their own cases), opened at row 1.1 by its address from the queue, edited and
   * saved: the guard has armed itself and stays armed. **A Draft estimate** unless the case is about the Prepared one (`prepared`): a Draft has no Calculate to set up and does not read itself again after its first save, so
   * the case keeps its meaning (the history, the guard and the typed text do not depend on the figures being current, as in leave-guard-history.spec.ts) and takes about 6 s less (DL-229, DL-404: no `test.slow()`).
   * Answers its code.
   */
  async function openAndSaveARow(page: Page, testInfo: TestInfo, prepared = false): Promise<string> {
    const { code, estimateId } = await assignedEstimate(page, testInfo, prepared);
    const headers = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
    const tree = (await (await page.request.get(DEVELOPMENT_URL + '/api/v1/estimates/' + estimateId + '/tree')).json()) as { nodes: ReadonlyArray<{ id: string; slNo: string }> };
    const main = tree.nodes.find((node) => node.slNo === '1');
    const third = await page.request.post(DEVELOPMENT_URL + '/api/v1/estimates/' + estimateId + '/nodes', { headers, data: { parentId: main?.id ?? null, nodeKind: 'PART' } });
    expect(third.status(), 'a second part under row 1').toBe(201);
    await page.goto('/queue');
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.1 ·/);
    await ready(page);
    const saved = savedAnswer(page);
    // The first save of a Prepared estimate clears its figures, and the island asks the page to be drawn again once: that answer is waited for (no sleep), so it cannot land under a menu opened next.
    const drawnAgain = prepared ? page.waitForResponse((response) => response.request().method() === 'GET' && response.url().includes('/estimates/' + code) && response.url().includes('_rsc=')) : Promise.resolve(null);
    await description(page).fill(FIRST);
    await description(page).blur();
    expect((await saved).status(), 'the first save').toBe(200);
    await drawnAgain;
    return code;
  }

  /** Another row is chosen by its link (the guard is armed, so it takes the click and the router replaces its entry); the open row's form is the new row's. */
  async function chooseByLink(page: Page, slNo: string): Promise<void> {
    await chooseRow(page, slNo);
    await expect(page.locator('#part-form-title')).toHaveText(new RegExp('^' + slNo.replace('.', '\\.') + ' ·'));
    await ready(page);
  }

  /** Text typed in the open row whose save cannot go through. */
  async function typeAndFail(page: Page, text: string): Promise<void> {
    await description(page).fill(text);
    await description(page).blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  }

  test('DEF-149, QLT-811-01: another row is chosen by its link with the guard armed, text is typed, Back asks with that row and its text, and "Leave without saving" leaves the page', async ({ page }, testInfo) => {
    await openAndSaveARow(page, testInfo);
    await chooseByLink(page, '1.2');
    await failSaves(page);
    await typeAndFail(page, 'Typed and not saved');
    await backAsksWithTheTextStill(page, /^1\.2 ·/, 'Typed and not saved', 'leave');
  });

  test('DEF-149: the same steps, and "Save draft and leave" saves and leaves the page', async ({ page }, testInfo) => {
    await openAndSaveARow(page, testInfo);
    await chooseByLink(page, '1.2');
    const allowSaves = await failSaves(page);
    await typeAndFail(page, 'Typed and saved on the way out');
    await backAsksWithTheTextStill(page, /^1\.2 ·/, 'Typed and saved on the way out', 'save', allowSaves);
  });

  /**
   * The case of three rows chosen by their links was flaky on a loaded runner (GitHub issue 871, DL-518): a serial group on one page, the set-up (a task, row 1.1 saved) in a hook and the three steps as three cases, in the original order. Every
   * assertion of the one case is in one of them, "Leave without saving" landing on the queue is the last; the limit is not touched. A retry re-runs the group.
   */
  test.describe('DEF-149: three rows are chosen by their links before Back: Back asks, and "Leave without saving" still leaves the page', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      await openAndSaveARow(page, testInfo);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('three rows are chosen by their links with the guard armed, and text is typed that is not saved', async () => {
      await chooseByLink(page, '1.2');
      await chooseByLink(page, '1');
      await chooseByLink(page, '1.2');
      await failSaves(page);
      await typeAndFail(page, 'Typed after three choices');
    });

    test('Back asks with that row and its text still on the screen, and "Keep editing" keeps them', async () => {
      await firstBackAsks(page, /^1\.2 ·/, 'Typed after three choices');
    });

    test('a second Back asks again, and "Leave without saving" still leaves the page', async () => {
      await secondBackAsks(page, 'Typed after three choices', 'leave');
    });
  });

  /** A part under row 1 by the "+" of the row (a menu: the Part item reads Sub-part once the row holds a part); the new row opens. */
  async function addUnderRowOne(page: Page, slNo: string): Promise<void> {
    await openTreePanel(page);
    await reviewButton(page, 'Add under', '1').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: /^(Part|Sub-part)$/ }).click();
    await expect(page.locator('#part-form-title')).toHaveText(new RegExp('^' + slNo.replace('.', '\\.') + ' ·'));
    // Below 768 px the drawer stays open after a "+" (no row was pressed) and is a modal over the form: it is closed to type.
    await closeDrawer(page);
    await expect(page.locator('form[data-part-form]')).toBeVisible();
  }

  /**
   * The case of a row added with the guard armed took 32 s and failed twice on a loaded mobile runner (GitHub issue 871, DL-518): a serial group on one page, the set-up (a task, row 1.1 saved, row 1 chosen, the saves failing) in two hooks (each
   * has its own limit) and the three steps as three cases, in the original order. Every assertion of the one case is in one of them, "Leave without saving" landing on the queue is the last; the limit is not touched. A retry re-runs the group.
   */
  test.describe('QLT-811-01: a row is added (and opens) with the guard armed, text is typed in it, Back asks with that row and its text, and "Leave without saving" leaves the page', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      await openAndSaveARow(page, testInfo);
    });

    test.beforeAll(async () => {
      await chooseByLink(page, '1');
      await failSaves(page);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('a row is added (and opens) with the guard armed, and text is typed in it that is not saved', async () => {
      await addUnderRowOne(page, '1.3');
      await typeAndFail(page, 'Typed in the new row');
    });

    test('Back asks with that row and its text still on the screen, and "Keep editing" keeps them', async () => {
      await firstBackAsks(page, /^1\.3 ·/, 'Typed in the new row');
    });

    test('a second Back asks again, and "Leave without saving" leaves the page', async () => {
      await secondBackAsks(page, 'Typed in the new row', 'leave');
    });
  });

  /**
   * The case of a row moved so that the open row is renumbered failed both attempts on a loaded runner (GitHub issue 871, DL-518): a serial group on one page, the set-up (a task, row 1.1 saved, the saves failing) in two hooks (each has its
   * own limit) and the three steps as three cases, in the original order. Every assertion of the one case is in one of them; the limit is not touched. A retry re-runs the group.
   */
  test.describe('QLT-811-01: a row is moved so that the open row is renumbered, text is typed, Back asks with that part and its text still on the screen', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      await openAndSaveARow(page, testInfo);
    });

    test.beforeAll(async () => {
      await failSaves(page);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('the open row is moved down and renumbered 1.2, and the page is read for that row', async () => {
      await openTreePanel(page);
      await reviewButton(page, 'Move', '1.1').focus();
      await page.keyboard.press('Enter');
      // The guard is armed, so a move that renumbers the open row has it give the page's own history entry the new address: it steps off its entry and the router writes row 1.2 (a read of the page for that row). That is
      // waited for (an event, no sleep): a key pressed in the few frames between the island's own row change and the guard's hold on the fields would be typed into a form the guard is already stepping away from.
      const repaired = page.waitForResponse((response) => response.request().method() === 'GET' && response.url().includes('_rsc=') && response.url().includes('row=1.2'));
      await page.getByRole('menuitem', { name: 'Move down', exact: true }).click();
      await expect(page.locator('#part-form-title')).toHaveText(/^1\.2 ·/);
      await repaired;
      await closeDrawer(page);
    });

    test('text is typed in the renumbered row and not saved', async () => {
      await typeAndFail(page, 'Typed after the move');
    });

    test('Back asks with that part and its text still on the screen, and "Keep editing" keeps them', async () => {
      await firstBackAsks(page, /^1\.2 ·/, 'Typed after the move');
    });
  });

  test('QLT-811-01: "Keep editing" after Back keeps the open row, its text and the guard (a later Back asks again)', async ({ page }, testInfo) => {
    await openAndSaveARow(page, testInfo);
    await chooseByLink(page, '1.2');
    await failSaves(page);
    await typeAndFail(page, 'Typed, then kept');
    await backAsksWithTheTextStill(page, /^1\.2 ·/, 'Typed, then kept', 'keep');
  });

  /** "Keep editing" on the question: the dialog goes, and the open row and what was typed are still there. */
  async function keepEditing(page: Page, title: RegExp, typed: string): Promise<void> {
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await closeDrawer(page);
    await expect(page.locator('#part-form-title')).toHaveText(title);
    await expect(description(page)).toHaveValue(typed);
  }

  test('QLT-811-01: another row is pressed with text typed and not saved: the page asks, "Keep editing" keeps the row and the text, "Leave without saving" opens the pressed row', async ({ page }, testInfo) => {
    await openAndSaveARow(page, testInfo);
    await failSaves(page);
    await typeAndFail(page, 'Typed, then another row pressed');
    await chooseRow(page, '1.2');
    await keepEditing(page, /^1\.1 ·/, 'Typed, then another row pressed');
    await chooseRow(page, '1.2');
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.2 ·/);
    await ready(page);
    await expect(description(page)).not.toHaveValue('Typed, then another row pressed');
  });

  test('ED-9 (DEF-131 Row E, #918 item 2): "-5" typed in a number box and its box left, another row pressed: the page asks "Leave without saving?" with nothing sent; "Keep editing" keeps the row, the text and the message; "Leave without saving" opens the pressed row, and the value was never saved', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, false);
    let saves = 0;
    page.on('request', (request) => {
      if (isPatchOfInputs(request.url(), request.method())) saves += 1;
    });
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.1 ·/);
    await ready(page);
    // The rule refuses it when the box is left: the words, `aria-invalid`, and the text stays. Nothing is sent, and the form still counts it as typed and not saved, so it guards the way out.
    const length = control(page, 'J');
    await expect(length).toBeEnabled();
    await length.fill('-5');
    await length.blur();
    await expect(length).toHaveAttribute('aria-invalid', 'true');
    await expect(partForm(page).getByText(NUMBER_RULE)).toBeVisible();

    await chooseRow(page, '1');
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.1 ·/);
    await expect(length).toHaveValue('-5');
    await expect(length).toHaveAttribute('aria-invalid', 'true');
    await expect(partForm(page).getByText(NUMBER_RULE)).toBeVisible();

    await chooseRow(page, '1');
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(page.locator('form[data-part-form]')).toBeVisible();

    // The value was not saved: row 1.1 opened again shows the box as the server holds it, and no save was sent at any step.
    await chooseRow(page, '1.1');
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.1 ·/);
    await ready(page);
    await expect(control(page, 'J')).toHaveValue('');
    expect(saves, 'no save of the refused value was sent').toBe(0);
  });

  /** The 30-second save is driven by Playwright's clock, installed before the page opens so the page's one timer is a fake one: no case waits 30 real seconds (the Engineer's own case is `estimate-autosave.spec.ts`, AQP-344). */
  const TICK_MS = 30_000;

  /**
   * ED-4 (DEF-131 Row E, #918 item 1), as the Lead: a number is typed and its box is not left; the tick saves it (200) while the box keeps focus and its text is not rewritten ("7.5", not "7.50"); a value the rule
   * cannot read ("1.234") is not sent by the tick and says nothing until the box is left. On a Prepared estimate the first save takes its figures to cleared, and the page reads itself again once (the tree's line says so).
   */
  async function tickOnTheLeadsPage(page: Page, testInfo: TestInfo, prepared: boolean): Promise<void> {
    const { code } = await assignedEstimate(page, testInfo, prepared);
    let saves = 0;
    page.on('request', (request) => {
      if (isPatchOfInputs(request.url(), request.method())) saves += 1;
    });
    await page.clock.install();
    await page.goto('/estimates/' + code + '?row=1.1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.1 ·/);
    await ready(page);
    const length = control(page, 'J');
    await expect(length).toBeEnabled();

    // 7.5 and not 12.5: a Prepared estimate's part already holds 12.50 (the set-up's invented number), and a value equal after normalisation is not a change, so the tick would rightly send nothing (ED-4 of the ruling).
    await length.fill('7.5');
    const saved = nextSave(page, 'J');
    await page.clock.fastForward(TICK_MS);
    expect(await saved, 'the tick saves what was typed').toBe(200);
    expect(saves).toBe(1);
    // The tree's own line is in the page from 768 px; below it the tree is the drawer, which is closed (and opening it would take the focus off the box), so the page's own notice says it ("The total is cleared because an input changed"; the tree's polite status is only for a change of the parts).
    if (prepared) {
      if ((page.viewportSize()?.width ?? 0) < 768) await expect(page.getByRole('status').filter({ hasText: CLEARED_NOTICE_TITLE })).toHaveCount(1);
      else await expect(page.getByText(TREE_CLEARED_LINE)).toBeVisible();
    }
    await expect(length).toBeFocused();
    await expect(length).toHaveValue('7.5');
    await expect(partForm(page).getByRole('alert')).toHaveCount(0);

    // A value the rule refuses is still being typed: nothing is sent and nothing is said; the message comes when the box is left.
    await length.fill('1.234');
    await page.clock.fastForward(TICK_MS);
    await page.waitForTimeout(300);
    expect(saves, 'the tick sent no refused value').toBe(1);
    await expect(partForm(page).getByText(NUMBER_RULE)).toHaveCount(0);
    await expect(length).toBeFocused();
    await length.blur();
    await expect(partForm(page).getByText(NUMBER_RULE)).toBeVisible();
    expect(saves).toBe(1);
  }

  test('ED-4 (DEF-131 Row E, #918 item 1): on a Draft estimate the 30-second tick saves what the Lead typed and keeps focus; a value the rule refuses is not sent', async ({ page }, testInfo) => {
    await tickOnTheLeadsPage(page, testInfo, false);
  });

  test('ED-4 (DEF-131 Row E, #918 item 1): on a Prepared estimate the 30-second tick saves what the Lead typed, the figures are cleared once, and a value the rule refuses is not sent', async ({ page }, testInfo) => {
    await tickOnTheLeadsPage(page, testInfo, true);
  });

  test('QLT-811-01: a row is added with text typed and not saved: the page asks first, "Keep editing" keeps the row and the text, "Leave without saving" adds the row and opens it', async ({ page }, testInfo) => {
    await openAndSaveARow(page, testInfo);
    await failSaves(page);
    await typeAndFail(page, 'Typed, then a row added');
    const addPart = async (): Promise<void> => {
      await openTreePanel(page);
      await reviewButton(page, 'Add under', '1').focus();
      await page.keyboard.press('Enter');
      await page.getByRole('menuitem', { name: /^(Part|Sub-part)$/ }).click();
    };
    await addPart();
    await keepEditing(page, /^1\.1 ·/, 'Typed, then a row added');
    await addPart();
    await expect(leaveDialog(page)).toBeVisible();
    await leaveDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(leaveDialog(page)).toHaveCount(0);
    await closeDrawer(page);
    await expect(page.locator('#part-form-title')).toHaveText(/^1\.3 ·/);
    await ready(page);
    await expect(description(page)).not.toHaveValue('Typed, then a row added');
  });

  test('QLT-811-09: the list of a refused Recalculate belongs to its estimate: after a soft navigation to another one there is none', async ({ page }, testInfo) => {
    const refused = await assignedEstimate(page, testInfo, false);
    const other = await assignedEstimate(page, testInfo, false);
    const headers = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
    // A part with no inputs makes the Recalculate of the first estimate refuse, naming it.
    expect((await page.request.post(DEVELOPMENT_URL + '/api/v1/estimates/' + refused.estimateId + '/nodes', { headers, data: { parentId: null, nodeKind: 'MAIN_ASSEMBLY' } })).status(), 'a main assembly with no inputs').toBe(201);
    await page.goto('/estimates/' + refused.code, { waitUntil: 'domcontentloaded' });
    await ready(page);
    await page.locator('#review-calculate').click();
    const notice = page.getByText(/missing inputs/);
    await expect(notice.first()).toBeVisible();
    // A soft navigation: the router's own, with no load of the page between, so the module that holds the list lives on.
    await page.evaluate('window.next.router.push(' + JSON.stringify('/estimates/' + other.code) + ')');
    await expect(page).toHaveURL(new RegExp('/estimates/' + other.code));
    await ready(page);
    await expect(notice).toHaveCount(0);
  });

  test('QLT-811-02: with nothing typed, Back and Forward move the island: an address written for row 1.1 moves nothing (it is no choice of the person), then Back shows row 1, then Forward shows row 1.1', async ({ page }, testInfo) => {
    const { code } = await assignedEstimate(page, testInfo, true);
    const lines = rowReturnLines(page, testInfo); // [AQP-578 steps]
    try {
      await page.goto('/estimates/' + code + '?row=1', { waitUntil: 'domcontentloaded' });
      await lines.step('after the goto'); // [AQP-578 steps]
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await lines.step('title read 1'); // [AQP-578 steps]
      await ready(page);
      await lines.step('after ready'); // [AQP-578 steps]
      await lines.step('before the pushState'); // [AQP-578 steps]
      await page.evaluate(() => window.history.pushState(null, '', '?row=1.1#row-inputs'));
      lines.pollAfterPush(); // [AQP-578 steps]
      await lines.step('right after the pushState'); // [AQP-578 steps]
      // A write of the address that nobody asked for (what a late refresh does) leaves the row where it is.
      await expect(page).toHaveURL(/row=1\.1#row-inputs$/);
      await lines.step('address read'); // [AQP-578 steps]
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await lines.step('title read 2'); // [AQP-578 steps]
      await expect(page.locator('form[data-part-form]')).toBeVisible();
      await lines.step('form seen 1'); // [AQP-578 steps]
      await page.goBack();
      await lines.step('after goBack'); // [AQP-578 steps]
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
      await lines.step('title read 3'); // [AQP-578 steps]
      await expect(page.locator('form[data-part-form]')).toBeVisible();
      await lines.step('form seen 2'); // [AQP-578 steps]
      await page.goForward();
      await lines.step('after goForward'); // [AQP-578 steps]
      await expect(page.locator('#part-form-title')).toHaveText(/^1\.1 ·/);
      await lines.step('title read 4'); // [AQP-578 steps]
      await expect(page.locator('form[data-part-form]')).toBeVisible();
      await lines.step('form seen 3'); // [AQP-578 steps]
    } finally {
      await lines.step('end of the case'); // [AQP-578 steps]
    }
  });
});
