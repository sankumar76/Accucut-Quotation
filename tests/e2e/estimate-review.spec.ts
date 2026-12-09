import { expect, test, type Browser, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test';

import { defined } from '../support/defined';

import { createDisposableUser, E2E_ADMIN, makeNodeAPart, readEstimateState, useFreshAddress } from './support/auth';
import { controlIdFor } from '../../src/components/features/estimate-workspace/field-ids';
import { calculateWithoutThePage, engineerWithEstimate, signInAs } from './support/calculated-estimate';
import { expectFocusedClearOfStickyBars, expectNoAxeViolations, horizontalOverflow, waitForAnimationsToFinish } from './support/design-system';
import { ignoreThroughTheApi } from './support/ignored';
import { control } from './support/part-form';
import {
  addMainAssemblyButton,
  chooseRow,
  CLEARED_STATUS,
  closeDrawer,
  columnReady,
  countPageReads,
  countPartReads,
  expectTreeControls,
  expectTreeFolded,
  openTreePanel,
  phoneButton,
  readTreeThrough,
  reviewButton,
  reviewCard,
  reviewRow,
  slNumbersOf,
} from './support/review-tree';
import { DEVELOPMENT_URL } from './support/servers';
import { expectLinkTarget, isTouchLayout } from './support/touch-link';

/**
 * STORY-06.02 T6 (AC-1 to AC-6, AC-9): the estimate review, SCR-06, for a Lead and an Admin at `/estimates/<code>`, at 360x800, 768x1024 and 1366x768 on the development server. Each test makes
 * an Engineer of its own with an estimate (the recipe of the confidentiality scan), has the Engineer calculate it through the portal, and opens the same address as a Lead. What it checks: the three
 * tiles, each with its file cell once; each row's own figure and count; "How the total is built" ending with the figure of the BL tile; the not-calculated state with its disabled buttons and
 * their reasons; that an Engineer who opens the same address gets their own workspace and a 403 from `/costs`; no sideways scroll and no axe violation. The words are the UX spec's and the story's,
 * written out here and not imported. The figures themselves are held by `tests/unit/estimate-review-*.test.ts` against the constructed cases, and the cost scan reads the same page as an Engineer
 * (`canary-scan.spec.ts`). Every name and path is invented.
 *
 * Set-up (AQP-415, DEF-072): the Engineer and the Lead are signed in with the two calls the sign-in page makes, and the Engineer's Calculate is the request the button sends, **without** the sign-in screen, the queue
 * and the Engineer's workspace page (`support/calculated-estimate.ts`). The subject here is the review page, and those page loads were most of a case's 30 s on the development server of a loaded runner (a
 * set-up of 18 to 20 s at 768 px, before the case's own steps and its one axe scan of AC-9). The sign-in screen is judged by `sign-in.spec.ts`.
 */

test.use({ storageState: { cookies: [], origins: [] } });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const PHONE_MAX = 767;
const FIGURE = /^[\d,]+\.\d{2}$/;
const RUPEES = /^₹ [\d,]+\.\d{2}$/;

async function openAsLead(page: Page, testInfo: TestInfo, code: string, role: 'LEAD' | 'ADMIN' = 'LEAD'): Promise<void> {
  // There is one active Admin in the database (the E2E Admin of the setup project), so an Admin is not made for the test.
  const person = role === 'ADMIN' ? E2E_ADMIN : await createDisposableUser('axe', testInfo, role);
  await signInAs(page, person);
  const response = await page.goto(`/estimates/${code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
  // A Draft or a Prepared estimate draws the read-only tree first and the editing island takes its place a moment later (AQP-488): what a case does to the tree (folds it, measures it) is done on the one that stays, so wait for the swap (the first paint holds a reserve that goes with it).
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  // Below 1024 px the "Parts tree" button is a stand-in that does nothing until the column's code has arrived (DEF-176): a case presses the real one.
  await columnReady(page);
}

const tiles = (page: Page) => page.getByRole('region', { name: 'Totals' });
/** CR-02 item 5: the first two tiles each hold one rupee figure: the Total Unit Production Price (BL) and the total Tool Cost. */
const totalTile = (page: Page) => tiles(page).locator('[data-slot="card"]').filter({ hasText: 'Total Unit Production Price' });
const toolCostTile = (page: Page) => tiles(page).locator('[data-slot="card"]').filter({ hasText: 'Tool Cost' });
/** The tree card: in the page at 768 px and wider, in the phone's drawer once it is open (`openTreePanel`). */
const treePanel = (page: Page) => reviewCard(page);
const buildPanel = (page: Page) => page.locator('details').filter({ has: page.locator('summary', { hasText: /^How the total is built/ }) });
const isPhone = (page: Page): boolean => (page.viewportSize()?.width ?? 1_000) <= PHONE_MAX;

/** A context and a page of the project's own (its signed-in state, address and width) for a serial group of cases that share one page, as `leave-guard-history.spec.ts` and `estimate-review-row-return.spec.ts` do (AQP-488, GitHub issue 871). */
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

/**
 * AQP-465 (DEF-108; ux-expert ruling 2026-11-28) and AQP-488 (DEF-131 Stage 1; ruling 2026-11-27 section 3.8): "How the total is built" is above the two columns at every width, under the tiles, which stay full width. The
 * columns are the parts tree and the inputs of the open row: from 1024 px the tree is a column 320 px wide (the SCR-05 tree's width) at the left, sticky, with the inputs at its right, starting at the same height; below
 * 1024 px the two are stacked, the tree first, and the tree folds. Judged from the boxes as drawn.
 */
async function expectColumns(page: Page): Promise<void> {
  const inputs = page.locator('#row-inputs');
  const width = page.viewportSize()?.width ?? 0;
  // Below 768 px the tree is the drawer, so what is stacked above the inputs is the "Parts tree" button that opens it (LT-6); from 768 px it is the card.
  const treeItem = width < 768 ? phoneButton(page) : treePanel(page);
  const [tilesBox, treeBox, buildBox, inputsBox] = await Promise.all([tiles(page).boundingBox(), treeItem.boundingBox(), buildPanel(page).boundingBox(), inputs.boundingBox()]);
  if (tilesBox === null || treeBox === null || buildBox === null || inputsBox === null) throw new Error('a box is missing');
  expect(buildBox.y).toBeGreaterThanOrEqual(tilesBox.y + tilesBox.height - 1);
  expect(treeBox.y).toBeGreaterThanOrEqual(buildBox.y + buildBox.height - 1);
  if (width >= 1024) {
    expect(Math.abs(treeBox.width - 320)).toBeLessThanOrEqual(1);
    expect(inputsBox.x).toBeGreaterThanOrEqual(treeBox.x + treeBox.width - 1);
    expect(Math.abs(inputsBox.y - treeBox.y)).toBeLessThanOrEqual(1);
    await expect(treePanel(page)).toHaveCSS('position', 'sticky');
  } else {
    expect(inputsBox.y).toBeGreaterThanOrEqual(treeBox.y + treeBox.height - 1);
    if (width >= 768) await expect(treePanel(page)).toHaveCSS('position', 'static');
  }
}

test.describe('AC-1, AC-2, AC-3: a calculated estimate, as a Lead', () => {
  test('AC-1: the tiles show BL in rupees, the total Tool Cost in rupees and BO, BL and BO each with a letter tag and a file cell once', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await openAsLead(page, testInfo, code);

    // AQP-452 (DEF-110; UX spec SCR-06, the mock-up): a breadcrumb "Task queue / <code>", one meta line (title, subject, customer with Change customer, who entered it and who assigned it), the due pill, Copy path;
    // the three-column customer card and the Task folder card are gone.
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.getByRole('link', { name: 'Task queue' })).toHaveAttribute('href', '/queue');
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText(code);
    const main = page.getByRole('main');
    await expect(main).toContainText(/Subject: .* · .*Entered by .* · Assigned by /);
    await expect(main.getByText(/^Due /)).toBeVisible();
    await expect(main.getByRole('button', { name: 'Copy path' })).toBeVisible();
    await expect(main.getByText('Task folder')).toHaveCount(0);
    await expect(main.getByText('Customer Short Name')).toHaveCount(0);

    await expect(tiles(page)).toContainText('Total Unit Production Price');
    // CR-02 item 5: the middle tile is the total Tool Cost (no column of its own); BN stays in the Excel file only.
    await expect(tiles(page)).toContainText('Tool Cost');
    await expect(tiles(page)).not.toContainText('Price per Tool Cost');
    await expect(tiles(page)).toContainText('Approved Quote Price');
    for (const cell of ['File cell BL2', 'File cell BO2']) await expect(tiles(page).getByText(cell)).toHaveCount(1);
    await expect(tiles(page).getByText('Not set yet', { exact: true })).toHaveCount(1);
    for (const letter of ['BL', 'BO']) await expect(tiles(page).getByText(`Excel column ${letter}`, { exact: true })).toHaveCount(1);
    await expect(totalTile(page).locator('p').filter({ hasText: RUPEES })).toHaveCount(1);
    await expect(toolCostTile(page).locator('p').filter({ hasText: RUPEES })).toHaveCount(1);
    await expect(tiles(page).getByText(RUPEES)).toHaveCount(2);

    // DEF-131 stage 2T (ruling 2026-11-27 4.7; ED-18, ED-21, ED-23, ED-24, ED-30, ED-33): a Lead changes the parts of a Prepared estimate. The tree has its controls once the island has read it and no resize handle; "Add main assembly"
    // adds a row last, opens it, gives its link the focus and says so; every figure is cleared, the page is read once and the change is said once; deleting it asks first, with the safe choice focused and no password; the
    // estimate stays Prepared.
    await expectTreeControls(page);
    const pageReads = countPageReads(page);
    await addMainAssemblyButton(page).click();
    await expect(reviewRow(page, '2')).toHaveAttribute('aria-current', 'true');
    await expect(reviewRow(page, '2')).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: 'Added 2 Main Assembly. Type a Description to name it.' })).toHaveCount(1);
    // Below 768 px the drawer is a modal: what is behind it (the page's own statuses) is read once it is closed.
    await closeDrawer(page);
    await expect(page.getByRole('status').filter({ hasText: CLEARED_STATUS })).toHaveCount(1);
    await expect(tiles(page).getByText(RUPEES)).toHaveCount(0);
    await expect(page.locator('#review-calculate')).toHaveText('Recalculate');
    await expect(page.locator('#review-approve')).toBeDisabled();
    await expect(page.locator('#review-download')).toBeDisabled();
    await expect.poll(pageReads).toBe(1);

    // A row chosen by its link is the page's own navigation: exactly one read of the page for each press, and no read of the part after it (the row takes the seed of that page, DL-496 (4)).
    const partReads = countPartReads(page);
    await chooseRow(page, '2');
    await expect.poll(pageReads).toBe(2);
    expect(partReads(), 'no part is read after a press').toBe(0);
    await reviewButton(page, 'Delete', '2').click();
    const dialog = page.getByRole('alertdialog', { name: /^Delete 2 .+?$/ });
    await expect(dialog.getByRole('button', { name: 'Keep it' })).toBeFocused();
    await expect(dialog.getByRole('textbox')).toHaveCount(0);
    // ED-26 (4.7 (d) 4): while the dialog is open another session of the same Lead adds a Part under the row. The Delete that was asked for one row is refused, nothing is deleted, the tree is read again and the notice says so;
    // the next delete names the two rows and removes them in one step.
    const rowTwo = defined((await readTreeThrough(page.request, owner.id)).find((row) => row.slNo === '2'));
    const added = await page.request.post(`/api/v1/estimates/${owner.id}/nodes`, { headers: { origin: DEVELOPMENT_URL }, data: { parentId: rowTwo.id, nodeKind: 'PART' } });
    expect(added.status(), 'another session adds a Part under the row').toBe(201);
    await dialog.getByRole('button', { name: 'Delete row' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('The parts were changed by someone else. The tree has been refreshed. Check it and try again.')).toBeVisible();
    expect(await slNumbersOf(page)).toEqual(['1', '2', '2.1']);
    await chooseRow(page, '2');
    await expect.poll(pageReads).toBe(3);
    expect(partReads(), 'no part is read after a press').toBe(0);
    await reviewButton(page, 'Delete', '2').click();
    await dialog.getByRole('button', { name: 'Delete 2 rows' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('2 rows deleted')).toHaveCount(1);
    await expect(reviewRow(page, '2')).toHaveCount(0);
    await expect(reviewRow(page, '1')).toBeFocused();
    // The figures were already cleared, so the second change reads the page no more and says nothing more (once per change from current to cleared). The 3 are the make-up asserted above: the one read of the first change
    // and one for each of the two presses (the leave guard counts the router's writes of a row, GitHub issue 845).
    expect(pageReads()).toBe(3);
    await closeDrawer(page);
    await expect(page.getByRole('status').filter({ hasText: CLEARED_STATUS })).toHaveCount(1);
    expect(await readEstimateState(owner.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  });

  test('AC-2: every row shows its own figure with its count beside it, and the legend says so', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await openAsLead(page, testInfo, code);
    await openTreePanel(page);

    const rows = treePanel(page).locator('[data-part-row]');
    await expect(rows).toHaveCount(1);
    // DEF-174 (AQP-540): the row has the Engineer's status mark (a part that was calculated has every input), the link's name says it, and the Row status legend is in the foot beside the legend of the row kinds.
    await expect(rows.first().locator('[data-completeness="COMPLETE"]')).toHaveCount(1);
    await expect(rows.first().getByRole('link').first()).toHaveAccessibleName(/, All inputs entered$/);
    await expect(treePanel(page).getByRole('region', { name: 'Row status' }).getByRole('listitem')).toHaveCount(4);
    // DEF-174 slice 3a (ux-spec 0.41 LT-1, LT-7, "Figure sentence: ruled"): the card head holds the row count as text, the list is named with it, the figure sentence is under both legends, and the form block is the group "Parts and inputs".
    await expect(treePanel(page).getByRole('heading', { name: 'Parts tree' })).toBeVisible();
    await expect(treePanel(page)).toContainText('1 row');
    await expect(treePanel(page).getByRole('navigation', { name: 'Parts tree, 1 row' })).toBeVisible();
    const statusLegend = defined(await treePanel(page).getByRole('region', { name: 'Row status' }).boundingBox());
    const figureSentence = defined(await treePanel(page).getByText("Each figure is that row's own BG.").boundingBox());
    expect(figureSentence.y).toBeGreaterThanOrEqual(statusLegend.y + statusLegend.height - 1);
    await expect(rows.first()).toContainText(/\d+(\.\d+)? nos/);
    await expect(rows.first().locator('span').filter({ hasText: FIGURE }).last()).toBeVisible();
    await expect(treePanel(page)).toContainText("Each figure is that row's own BG. The count for the whole order (QTY per Assy) is shown beside it and is already included. The estimate total adds every row's BG.");
    await expect(page.getByText('Σ')).toHaveCount(0);

    // AQP-488 (DEF-131; ruling 2026-11-27, RO-1, RO-9, RO-10, RO-11, RO-14, ED-1 to ED-3): each row's first line is a link to its inputs, the first row is open, and the block beside the tree is the Engineer's form, which a Lead can correct
    // while the estimate is Prepared: a region named by its title, the notice of 4.2, the row line with the row's own figure, no intro and no Save draft or Calculate, and a value typed and left is saved and clears every figure.
    const open = treePanel(page).locator('a[aria-current="true"]');
    await expect(open).toHaveCount(1);
    await expect(open).toHaveAttribute('href', /\?row=1#row-inputs$/);
    // The form is read with the drawer closed (below 768 px it is a modal over the page).
    await closeDrawer(page);
    await expect(page.getByRole('group', { name: 'Parts and inputs' })).toHaveAttribute('id', 'row-inputs');
    const inputs = page.locator('#row-inputs');
    const form = inputs.locator('form[data-part-form]');
    await expect(form).toBeVisible();
    await expect(inputs.locator('#part-form-title')).toContainText('1');
    await expect(form).toHaveAccessibleName(/^1/);
    await expect(inputs).toContainText('You can correct inputs. Any change clears every calculated figure; press Recalculate to see them again.');
    await expect(inputs.locator('[data-row-line]')).toContainText(/^This row: ₹ [\d,]+\.\d{2} \(B[A-Z]\) · \$ ([\d,]+\.\d{2}|—) · € ([\d,]+\.\d{2}|—) · count [\d,.]+ nos/);
    // DEF-174 slice 2 (ux-spec 0.41 LT-8): while the estimate is editable the block is the Engineer's form: the intro line is there, an empty box does not say "Not entered", and the surface treatments are the list button.
    await expect(inputs).toContainText('Every field is needed to Calculate. Enter 0 where a part needs nothing. Numbers allow up to 2 decimals.');
    await expect(inputs.getByText('Not entered')).toHaveCount(0);
    await expect(inputs.getByRole('button', { name: /^Surface treatments/ })).toBeVisible();
    // The Engineer's Save draft and Calculate are not on this form: the page's own Recalculate is the one way to calculate.
    await expect(inputs.getByRole('button', { name: /^(Save draft|Calculate)$/ })).toHaveCount(0);
    // RO-3 (QLT-800-04): each value the part holds is the value shown, compared by field ID: the part is read as the Lead through the same route the form uses, and every box (a number, a text) shows what it holds. A number is
    // shown as SCR-05 shows it after saving (two decimals), so numbers are compared as numbers.
    // The fields arrive after the form's code and its definition: the boxes are compared once they are there.
    await expect(form.getByRole('textbox', { name: /Length/ }).first()).toBeVisible();
    const held = await page.evaluate(async (id) => {
      const response = await fetch(`/api/v1/estimates/${id}/nodes/${id}`);
      return { status: response.status, inputs: ((await response.json()) as { inputs: ReadonlyArray<{ fieldId: string; value: string }> }).inputs };
    }, owner.id);
    expect(held.status).toBe(200);
    let compared = 0;
    for (const { fieldId, value: stored } of held.inputs) {
      const box = form.locator(`input#${controlIdFor(fieldId)}, textarea#${controlIdFor(fieldId)}`);
      if ((await box.count()) === 0 || stored === '') continue;
      const shown = await box.inputValue();
      if (/^-?\d+(\.\d+)?$/.test(stored)) expect(Number(shown), `field ${fieldId}`).toBe(Number(stored));
      else expect(shown, `field ${fieldId}`).toBe(stored);
      compared += 1;
    }
    expect(compared, 'boxes compared with what the part holds').toBeGreaterThan(3);

    // ED-2, ED-3: a value typed and left is saved (a PATCH, 200), the figures are cleared once and the page is drawn again with focus where it was: the tiles read Cleared, and the one polite line says so.
    const length = form.getByRole('textbox', { name: /Length/ }).first();
    await expect(length).toBeEnabled();
    await expect(length).not.toHaveAttribute('aria-readonly', 'true');
    const saved = page.waitForResponse((response) => response.request().method() === 'PATCH' && /\/nodes\/[^/]+\/inputs$/.test(response.url()));
    await length.fill('123.45');
    await length.blur();
    expect((await saved).status()).toBe(200);
    await expect(length).toHaveValue('123.45');
    await expect(tiles(page).getByText('Cleared', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Saved. Every calculated figure is cleared. Press Recalculate to see them again.' })).toHaveCount(1);
    await expect(inputs).toContainText('You can correct inputs. Every calculated figure is already cleared; press Recalculate when you have finished.');
  });

  test('AC-3: "How the total is built" lists the row and ends with the total, which is the figure of the BL tile, under the example and the rounding sentence', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await openAsLead(page, testInfo, code);

    await expect(buildPanel(page)).not.toHaveAttribute('open', '');
    // AQP-468 (DEF-112; ux-expert ruling 2026-11-28): the whole line is the control, with the heading, a chevron and the word "Show" while it is closed and "Hide" while it is open.
    const toggle = buildPanel(page).locator('summary');
    // `toHaveText` reads the text of the element, hidden words included: the heading comes first, and what is seen is judged by the two checks below.
    await expect(toggle).toHaveText(/^How the total is built/);
    await expect(toggle.getByText('Show', { exact: true })).toBeVisible();
    await expect(toggle.getByText('Hide', { exact: true })).toBeHidden();
    await toggle.click();
    await expect(toggle.getByText('Hide', { exact: true })).toBeVisible();
    await expect(toggle.getByText('Show', { exact: true })).toBeHidden();
    const table = page.getByRole('region', { name: 'How the total is built, scrollable' });
    await expect(table).toBeVisible();
    for (const heading of ['Sl. No', 'Part', 'QTY per Assy']) await expect(table.getByRole('columnheader', { name: new RegExp(heading, 'i') })).toBeVisible();
    const totalRow = table.getByRole('row').filter({ hasText: 'Total (the sum of the BG column)' });
    const total = (await totalRow.getByRole('cell').last().innerText()).trim();
    expect(total).toMatch(FIGURE);
    await expect(tiles(page)).toContainText(`₹ ${total}`);
    await expect(buildPanel(page)).toContainText('Worked example: if one lid costs 1, one pipe costs 1 and the frame row holds nothing, the total is 24 + 6 + 0 = 30.');
    await expect(buildPanel(page)).toContainText('Figures are shown to 2 decimals. Totals add the unrounded values and round once');
    // AQP-491 (DEF-134, DEF-135): the example and the rounding sentence stand above the table, and a Part cell names the kind before the name (a row with no name shows its kind once).
    const exampleBox = defined(await buildPanel(page).getByText(/^Worked example:/).boundingBox());
    const roundingBox = defined(await buildPanel(page).getByText(/^Figures are shown to 2 decimals/).boundingBox());
    const tableBox = defined(await table.boundingBox());
    expect(exampleBox.y + exampleBox.height).toBeLessThanOrEqual(tableBox.y + 1);
    expect(roundingBox.y + roundingBox.height).toBeLessThanOrEqual(tableBox.y + 1);
    for (const cell of await table.getByRole('row').nth(1).getByRole('cell').nth(1).allInnerTexts()) expect(cell).toMatch(/^(Main Assembly|Sub-Assembly|Part|Sub-part|Fastener)(: \S.*)?$/);
    await expect(buildPanel(page)).toContainText("The Engineer types the count for the whole order on every row (QTY per Assy, column H). Each row's cost (column BG) already includes its own count, so the total is the BG of every row added together. Nothing is multiplied by the rows above.");
    await expectColumns(page);
  });

  /**
   * AC-2 took 25 to 27 s of its 30 s on a loaded runner, and its delete part ran into the limit on 4 of 80 attempts (DL-625, DEF-184's rule): the same serial group on one page as the case of AC-6 below (GitHub issue 871, DL-518). The
   * set-up (the Engineer's estimate and its Calculate, the Admin's page) is a hook with its own limit, and the three steps (the totals and the inputs block; the tree and the "+" menu; the "-" and its question) are three cases, in the original order.
   * Every assertion of the one case is in one of them; the limit is not touched. A retry re-runs the group.
   */
  test.describe('AC-2: an Admin sees the same review', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      const { owner, code } = await engineerWithEstimate(testInfo);
      await calculateWithoutThePage(page, owner);
      await openAsLead(page, testInfo, code, 'ADMIN');
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('AC-2: an Admin sees the same review: the totals, and the inputs block that an Admin may correct', async () => {
      await expect(tiles(page)).toContainText('File cell BL2');
      // The Admin sees the same inputs block as the Lead and may correct it while the estimate is Prepared (FR-116; ux ruling lead-admin-edit-inputs, UD-1 brought back): the field takes input and the block does not say "Read-only".
      await expect(page.locator('#row-inputs form[data-part-form]')).toBeVisible();
      const field = control(page, 'J');
      await expect(field).toBeEnabled();
      await expect(field).not.toHaveAttribute('aria-readonly', 'true');
      await expect(page.locator('#row-inputs')).not.toContainText('Read-only');
      await expect(page.locator('#row-inputs')).toContainText('You can correct inputs.');
    });

    test('AC-2: an Admin sees the same review: the keyboard alone adds a Part under a new Main Assembly', async () => {
      // ED-20, ED-23, ED-35 (ruling 2026-11-27 4.7): an Admin works the tree with the keyboard alone after the first press. The "+" of a Main Assembly offers exactly the kinds that may go under it, a Part is added with the arrows and
      // Enter, and "-" asks first (no password) and removes the row and the Part under it in one step. (The move by the handle, ED-22, is the Engineer's own control and is held by `estimate-tree.spec.ts`; this case is at the limit of its time.)
      await expectTreeControls(page);
      await addMainAssemblyButton(page).click();
      // The mouse stays where the click left it, and the "+" menu opens under that point when the page moves (DEF-188, DL-619, DL-625): the pointer is parked in the page's top corner, outside the tree, so only the keyboard drives the menu.
      await page.mouse.move(0, 0);
      await expect(reviewRow(page, '2')).toBeFocused();
      // The menu opens with its first item highlighted and the arrows move down it (Sub-Assembly, Part or Sub-part, Fastener): the keyboard alone, with no mouse and no focus call on an item.
      const addUnder = async (slNo: string, steps: number, kind: RegExp): Promise<void> => {
        await reviewButton(page, 'Add under', slNo).focus();
        await page.keyboard.press('Enter');
        const menu = page.getByRole('menu');
        if (slNo === '2') {
          await expect(menu.getByRole('menuitem')).toHaveCount(3);
          for (const kindName of [/^Sub-Assembly/, /^(Part|Sub-part)/, /^Fastener/]) await expect(menu.getByRole('menuitem', { name: kindName })).toHaveCount(1);
        }
        await expect(menu.getByRole('menuitem').first()).toBeFocused();
        for (let step = 0; step < steps; step += 1) await page.keyboard.press('ArrowDown');
        await expect(menu.getByRole('menuitem', { name: kind })).toBeFocused();
        await page.keyboard.press('Enter');
      };
      await addUnder('2', 1, /^Part/);
      await expect(page.getByRole('status').filter({ hasText: /^Added 2.1 Part. Type a Description to name it./ })).toHaveCount(1);
    });

    test('AC-2: an Admin sees the same review: "-" asks first and removes the row and the Part under it in one step', async () => {
      await reviewButton(page, 'Delete', '2').focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('alertdialog', { name: /^Delete 2 .+?$/ });
      await expect(dialog.getByRole('button', { name: 'Keep it' })).toBeFocused();
      await expect(dialog.getByRole('textbox')).toHaveCount(0);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await expect(dialog).toHaveCount(0);
      await expect(page.getByText('2 rows deleted')).toHaveCount(1);
      expect(await slNumbersOf(page)).toEqual(['1']);
    });
  });
});

test.describe('AC-6: not calculated', () => {
  /**
   * The case took 25 s and more and failed both attempts on a loaded runner (GitHub issue 871, DL-518): a serial group on one page, the set-up (the Engineer's estimate and second row, the Lead's page) in a hook and the three steps (the notice and the
   * buttons; choosing the second row; the refused value and the Ignored estimate) as three cases, in the original order. Every assertion of the one case is in one of them; the limit is not touched. A retry re-runs the group.
   */
  test.describe('shows the notice as a status, "Not calculated", dashes, Calculate as the primary button, and Approve and Download off with their reasons', () => {
    test.describe.configure({ mode: 'serial' });

    let context: BrowserContext;
    let page: Page;
    let owner: Awaited<ReturnType<typeof engineerWithEstimate>>['owner'];
    let code = '';

    test.beforeAll(async ({ browser }, testInfo) => {
      ({ context, page } = await sharedPage(browser, testInfo));
      ({ owner, code } = await engineerWithEstimate(testInfo));
      // A second row (AQP-488; not a person, so the ledger of persons stays as it was): the Engineer adds a main assembly with the request the "+" sends, before the Lead opens the page.
      await signInAs(page, owner);
      const added = await page.request.post(`/api/v1/estimates/${owner.id}/nodes`, { headers: { origin: DEVELOPMENT_URL }, data: { parentId: null, nodeKind: 'MAIN_ASSEMBLY' } });
      expect(added.status(), 'the Engineer adds a second row').toBe(201);
      // The Lead types into this row below, and a Main Assembly keeps eight fields: the row is a Part (`makeCanaryRootAPart` in `support/auth.ts` says why).
      await makeNodeAPart(defined(((await added.json()) as { nodeId: string | null }).nodeId));
      await openAsLead(page, testInfo, code);
    });

    test.afterAll(async () => {
      await context.close();
    });

    test('shows the notice as a status, "Not calculated", dashes, Calculate as the primary button, and Approve and Download off with their reasons', async () => {
      const notice = page.getByRole('status').filter({ hasText: 'The Engineer has not calculated this estimate yet.' });
      await expect(notice).toBeVisible();
      // AC-10 (STORY-06.04; ux-spec v0.29 "SCR-06 interim and final words"): exactly two sentences, the second naming the button, which now works. The third sentence of 0.28 is gone.
      await expect(notice).toHaveText('The Engineer has not calculated this estimate yet. Press Calculate to see costs.');
      await expect(tiles(page)).toContainText('Not calculated');
      await expect(page.getByText('How the total is built')).toHaveCount(0);
      await expect(page.getByText('Calculating from this screen is not available yet.')).toHaveCount(0);
      await expect(page.locator('#review-calculate')).toHaveText('Calculate');
      await expect(page.locator('#review-calculate')).toBeEnabled();
      for (const [button, label] of [['review-approve', 'Approve and lock'], ['review-download', 'Download .xlsx']] as const) {
        const control = page.locator(`#${button}`);
        await expect(control).toHaveText(label);
        await expect(control).toBeDisabled();
        const reasonId = await control.getAttribute('aria-describedby');
        expect(reasonId, button).not.toBeNull();
        await expect(page.locator(`#${reasonId ?? 'missing'}`)).toBeVisible();
      }
      await expect(page.locator('#review-approve-reason')).toHaveText('Calculate first. Approving is available once the figures have been calculated.');
      await expect(page.locator('#review-download-reason')).toHaveText('Calculate or Recalculate first. There is no file until a calculation is current.');
    });

    test('choosing the second row moves the choice, the focus, the status line and the fold, and the page is as clean for axe as before', async () => {
      const inputs = page.locator('#row-inputs');
      // AQP-488 (DEF-131 Stage 1; ruling 2026-11-27, RO-2, RO-15, RO-16, RO-17): choosing the second row. The first is open to begin with; the link goes to ?row=2#row-inputs, `aria-current` moves, the focus is on the form's
      // title, the choice is said once, below 1024 px the tree folds, and the page is as clean for axe as before. The state is "not calculated", so the row line has a dash and the count.
      await expect(inputs.locator('form[data-part-form]')).toBeVisible();
      await expect(inputs.locator('[data-row-line]')).toContainText(/^This row: — · count /);
      await expect(inputs.getByRole('status').filter({ hasText: 'Showing the inputs of' })).toHaveCount(0);
      await openTreePanel(page);
      await expect(treePanel(page).locator('a[aria-current="true"]')).toHaveAttribute('href', /\?row=1#row-inputs$/);
      await treePanel(page).locator('a[href$="?row=2#row-inputs"]').click();
      // A Draft is editable, so the row is chosen in place (the island writes `?row=` with no navigation and no hash); the link keeps its address all the same.
      await expect(page).toHaveURL(/\?row=2(#row-inputs)?$/);
      // Below 1024 px the tree is out of the way once a row is chosen (the drawer closes, the panel closes: LT-6; the fold of the `details` panel it replaces), and the form's title holds the focus.
      await expectTreeFolded(page);
      await expect(inputs.locator('#part-form-title')).toContainText('2');
      await expect(page.locator('#part-form-title')).toBeFocused();
      await expect(inputs.getByRole('status').filter({ hasText: /^Showing the inputs of 2 [^.]*\.$/ })).toHaveCount(1);
      // A Draft can be corrected by a Lead, so the line does not say "Read-only" (DEF-131 stage 2).
      await expect(inputs.getByRole('status').filter({ hasText: 'Read-only' })).toHaveCount(0);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      // DL-553: the form's title holds the focus at this scan, so it must lie clear of every sticky bar before the page is read (DEF-174 slice 1's protection of what takes the focus after a choice, kept when the fold went).
      await expectFocusedClearOfStickyBars(page);
      await expectNoAxeViolations(page);
      // The tree opened again says which row is open, and the page is as clean for axe with the drawer (360 px) or the panel (768 px) open as it was closed.
      await openTreePanel(page);
      await expect(treePanel(page).locator('a[aria-current="true"]')).toHaveAttribute('href', /\?row=2#row-inputs$/);
      if ((page.viewportSize()?.width ?? 0) < 1024) await expectNoAxeViolations(page);
      // The cases after this one read the form: the drawer is closed (a modal over the page below 768 px).
      await closeDrawer(page);
    });

    test('ED-6 (DEF-167): Enter on the last field of the Lead\'s block moves focus to Calculate and does not press it', async () => {
      // The same rule as the Engineer's form (STORY-05.09 AC-9; `estimate-form-sections.spec.ts` AC-6), with the review's own button: the last typed field is Remarks (AJ), and Enter there puts focus on #review-calculate. It is not
      // pressed (no request to Recalculate) and the page does not move. Nothing is typed, so nothing is saved by this case.
      const address = page.url();
      let recalculates = 0;
      page.on('request', (request) => {
        if (request.method() === 'POST' && request.url().endsWith('/recalculate')) recalculates += 1;
      });
      const last = control(page, 'AJ');
      await expect(last).toBeEnabled();
      await last.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#review-calculate')).toBeFocused();
      await expect(page.locator('#review-calculate')).toHaveText('Calculate');
      await expect(page.locator('#review-calculate')).not.toHaveAttribute('aria-busy', 'true');
      expect(recalculates, 'Enter moved to Calculate and did not press it').toBe(0);
      expect(page.url()).toBe(address);
    });

    test('a value the rule refuses is told under its field, and an estimate ignored in another window makes the block read-only with what was typed kept', async () => {
      const inputs = page.locator('#row-inputs');
      // ED-17 (DEF-131 stage 2): a value the rule refuses is told under its field in the Engineer's words (the icon, the text, `aria-invalid`, `aria-describedby`), what was typed stays, and axe still finds nothing.
      const length = control(page, 'J');
      await expect(length).toBeEnabled();
      await length.fill('-5');
      await length.blur();
      await expect(length).toHaveAttribute('aria-invalid', 'true');
      await expect(inputs.getByText('Enter 0 or more, with up to 2 decimals.')).toBeVisible();
      await expect(length).toHaveValue('-5');
      await expectNoAxeViolations(page);

      // ED-12: the estimate is ignored in another window while this page is open. The next save is refused with the 409, the block turns read-only in the words of the Ignored layer, and what was typed stays on screen.
      await length.fill('12.5');
      expect(await ignoreThroughTheApi(page, owner.id, 'Not taken forward, an invented reason.')).toBe(200);
      await length.blur();
      await expect(inputs).toContainText('Read-only while this RFQ is ignored. Restore it to change an input or the parts tree.');
      // The box shows what was typed, formatted as the form does when a field is left.
      await expect(length).toHaveValue(/^12.5(0)?$/);
      await expect(length).toHaveAttribute('aria-readonly', 'true');
    });
  });
});

test.describe('AC-5 (NFR-002): an Engineer at the same address', () => {
  test('the owner gets their own workspace and no review; `/costs` is the fixed 403 and holds no figure; another Engineer gets "not found"', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);

    const own = await page.goto(`/estimates/${code}`);
    expect(own?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
    await expect(page.getByText('Total Unit Production Price')).toHaveCount(0);
    await expect(page.getByText('File cell')).toHaveCount(0);
    await expect(page.locator('#review-approve')).toHaveCount(0);
    // AQP-488 (NFR-002): the Engineer gets no inputs block of the review, no row line and no row links, at the address with or without `?row=`.
    for (const path of [`/estimates/${code}`, `/estimates/${code}?row=1`]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('#row-inputs')).toHaveCount(0);
      await expect(page.getByText('This row:')).toHaveCount(0);
      await expect(page.getByText('You can correct inputs.')).toHaveCount(0);
      await expect(page.locator('a[href*="row="]')).toHaveCount(0);
      await expect(page.getByText(/This row: ₹/)).toHaveCount(0);
    }

    const refused = await page.evaluate(async (id) => {
      const response = await fetch(`/api/v1/estimates/${id}/costs`);
      return { status: response.status, body: await response.text() };
    }, owner.id);
    expect(refused.status).toBe(403);
    expect(JSON.parse(refused.body)).toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(refused.body).not.toMatch(/state|totals|figures|totalPrice|nodes/);

    const other = await createDisposableUser('scan', testInfo);
    await signInAs(page, other);
    const foreign = await page.goto(`/estimates/${code}`);
    expect(foreign?.status()).toBe(404);
    await expect(page.getByText('Total Unit Production Price')).toHaveCount(0);
  });

  test('a Lead is answered by `/costs` with the state and the figures, and nobody signed in is 401', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await openAsLead(page, testInfo, code);
    const answer = await page.evaluate(async (id) => {
      const response = await fetch(`/api/v1/estimates/${id}/costs`);
      return { status: response.status, body: await response.text() };
    }, owner.id);
    expect(answer.status).toBe(200);
    expect(JSON.parse(answer.body)).toMatchObject({ state: 'current', configurationNumber: expect.any(Number), totals: { totalPrice: expect.stringMatching(/^\d+(\.\d+)?$/) } });

    await page.context().clearCookies();
    const signedOut = await page.request.get(`/api/v1/estimates/${owner.id}/costs`);
    expect(signedOut.status()).toBe(401);
  });
});

test.describe('AC-9: layout and accessibility', () => {
  test('a calculated estimate: no sideways scroll, tiles stack on a phone and sit side by side from 768, the tree folds away, axe finds nothing', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await openAsLead(page, testInfo, code);

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    const box = async (index: number) => defined(await tiles(page).locator('[data-slot="card"]').nth(index).boundingBox());
    const first = await box(0);
    const second = await box(1);
    const third = await box(2);
    if (isPhone(page)) {
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1);
      expect(third.y).toBeGreaterThanOrEqual(second.y + second.height - 1);
    } else {
      expect(Math.abs(second.y - first.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(third.y - first.y)).toBeLessThanOrEqual(1);
    }

    // The tree where the width puts it (LT-6; the foldable `details` panel it replaces): below 768 px a "Parts tree" button opens it as a drawer and Escape closes it, from 768 to 1023 px the same button shows and hides the panel,
    // from 1024 px the card stays and has no button. The scans of the open and the closed tree are below.
    const rows = treePanel(page).locator('[data-part-row]');
    const width = page.viewportSize()?.width ?? 0;
    if (width < 1024) {
      if (width < 768) {
        await expect(rows).toHaveCount(0);
        await openTreePanel(page);
        await expect(rows.first()).toBeVisible();
        await expectNoAxeViolations(page);
        await closeDrawer(page);
        await expect(rows).toHaveCount(0);
      } else {
        await expect(rows.first()).toBeVisible();
        const toggle = page.locator('button[aria-controls="parts-tree-panel"]');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(rows).toHaveCount(0);
        await expectNoAxeViolations(page);
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(rows.first()).toBeVisible();
      }
    } else {
      await expect(page.locator('button[aria-controls="parts-tree-panel"]')).toHaveCount(0);
      await expect(phoneButton(page)).toHaveCount(0);
      await expect(rows.first()).toBeVisible();
    }

    await buildPanel(page).locator('summary').click();
    await expect(page.getByRole('region', { name: 'How the total is built, scrollable' })).toBeVisible();
    // The block of the open row is on the page, its form read, when the scan runs (RO-15, RO-17).
    await expect(page.locator('#row-inputs form[data-part-form]')).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    // (The tree's menu, dialog and fold at three widths with axe, ED-34 and ED-37, are cases of their own in `estimate-review-tree.spec.ts`: this case is at the limit of its 30 s.)
  });

  test('not calculated: no sideways scroll and axe finds nothing', async ({ page }, testInfo) => {
    const { code } = await engineerWithEstimate(testInfo);
    await openAsLead(page, testInfo, code);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });
});

/**
 * DEF-079 (AQP-422; NFR-017 as ruled on 2026-11-24): "View cost details" is the way from a row of the parts tree to SCR-07, so on a touch layout (below 1024 px, or a coarse pointer at any width) it is a control: at least
 * 44 px high by a least height, a tap at its top or bottom edge lands on it, its text keeps its size, the page does not scroll sideways and axe is clean. With a mouse from 1024 px it keeps the height of its line.
 * The desktop project reads it again with a finger at 1280 px, a landscape tablet.
 */
/**
 * DL-654 (DEF-079, AQP-422): the cause step for the edge-tap check of "View cost details" that failed attempt 1 on two PR runs and passed on retry. `expectLinkTarget` reads the link's box and asks `document.elementFromPoint` at 2 px
 * inside its top and bottom edges. The probe below wraps `elementFromPoint` for the length of that call and, for each of the two edge points, records the link's bounding box at that moment and the element found (tag, role and
 * accessible name only: the name is an `aria-label`, or the text of a link or a button cut to 40 characters; no other data). It passes every answer through unchanged and adds no assertion, wait, time-out or retry. One line is printed per check,
 * tagged `[AQP-422 edge-tap]`, whether the check passes or not, so a failing attempt can be told from a passing one: a box that moved between the read and the tap (a layout still moving) from an element that is another control.
 * The lines stay until the new DEF closes.
 *
 * DL-667 (1) (DEF-201, AQP-568): the line is extended for the third signature (the box 177 px to the left of its place at the start of the check, attempt 1 only). Each record, and a snapshot taken when the probe is installed, also carries
 * `scrollX`; the document's `scrollWidth` and `clientWidth`; the nearest ancestor that scrolls sideways (its `scrollLeft`) and the nearest ancestor with a `scrollLeft` other than 0; the link's box one animation frame later; and the nearest
 * ancestor whose computed `transform` is not `none` (its tag, id, transform and `data-state`: a sheet or drawer still sliding in would show there).
 *
 * DL-672 (DEF-201, AQP-568): the line of run 48227611906 showed the sheet of the parts tree at `translate(-117.72px)`, `data-state="open"`, with the link's box 6.7 px off the left edge at [mobile]: the drawer was still sliding in when the edge points were read.
 * So the check waits first for the animations of the page to finish (`waitForAnimationsToFinish`, the DEF-009 helper: the ones that end by themselves, with no bound of its own), before the probe is installed and before the box is read. Both edge checks and every
 * assertion are unchanged; no time-out, retry or `slow()` change.
 */
const EDGE_TAP_TAG = '[AQP-422 edge-tap]';

interface EdgeBox {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

interface EdgeAncestor {
  readonly tag: string;
  readonly id: string;
  readonly scrollLeft?: number;
  readonly scrollWidth?: number;
  readonly clientWidth?: number;
  readonly transform?: string;
  readonly state?: string | null;
}

/** What the page looks like sideways at one moment (DL-667 (1)). */
interface EdgeSideways {
  readonly box: EdgeBox;
  readonly scrollX: number;
  readonly docScrollWidth: number;
  readonly docClientWidth: number;
  readonly scroller: EdgeAncestor | null;
  readonly scrolled: EdgeAncestor | null;
  readonly transformed: EdgeAncestor | null;
}

interface EdgeProbeRecord extends EdgeSideways {
  readonly y: number;
  readonly scrollY: number;
  readonly inTheLink: boolean;
  readonly hit: { readonly tag: string; readonly role: string | null; readonly name: string | null } | null;
  /** The link's box one animation frame after the call; filled in by the page, so not read-only. */
  boxNextFrame: EdgeBox | null;
}

async function expectLinkTargetWithStepLine(page: Page, testInfo: TestInfo, what: string, link: Locator): Promise<void> {
  await test.step('wait for the tree drawer to finish sliding in before the edge reads (DEF-201)', () => waitForAnimationsToFinish(page));
  const installed = await link
    .evaluate((element) => {
      const holder = window as unknown as { __aqp422?: { readonly restore: () => void; readonly records: EdgeProbeRecord[]; readonly atInstall: EdgeSideways } };
      const original = Document.prototype.elementFromPoint;
      const records: EdgeProbeRecord[] = [];
      const round = (value: number): number => Math.round(value * 10) / 10;
      const boxOf = (): EdgeBox => {
        const box = element.getBoundingClientRect();
        return { top: round(box.top), bottom: round(box.bottom), left: round(box.left), width: round(box.width), height: round(box.height) };
      };
      const nearest = (test: (ancestor: Element) => boolean): Element | null => {
        for (let ancestor = element.parentElement; ancestor !== null; ancestor = ancestor.parentElement) if (test(ancestor)) return ancestor;
        return null;
      };
      const named = (ancestor: Element | null, extra: (ancestor: Element) => Partial<EdgeAncestor>): EdgeAncestor | null =>
        ancestor === null ? null : { tag: ancestor.tagName.toLowerCase(), id: ancestor.id, ...extra(ancestor) };
      const sideways = (): EdgeSideways => ({
        box: boxOf(),
        scrollX: round(window.scrollX),
        docScrollWidth: document.documentElement.scrollWidth,
        docClientWidth: document.documentElement.clientWidth,
        scroller: named(
          nearest((ancestor) => ancestor.scrollWidth > ancestor.clientWidth && ['auto', 'scroll', 'hidden'].includes(getComputedStyle(ancestor).overflowX)),
          (ancestor) => ({ scrollLeft: round(ancestor.scrollLeft), scrollWidth: ancestor.scrollWidth, clientWidth: ancestor.clientWidth }),
        ),
        scrolled: named(
          nearest((ancestor) => ancestor.scrollLeft !== 0),
          (ancestor) => ({ scrollLeft: round(ancestor.scrollLeft) }),
        ),
        transformed: named(
          nearest((ancestor) => getComputedStyle(ancestor).transform !== 'none'),
          (ancestor) => ({ transform: getComputedStyle(ancestor).transform, state: ancestor.getAttribute('data-state') }),
        ),
      });
      const describe = (hit: Element | null): EdgeProbeRecord['hit'] => {
        if (hit === null) return null;
        const tag = hit.tagName.toLowerCase();
        const implicit: Record<string, string> = { a: 'link', button: 'button', input: 'textbox', select: 'combobox', summary: 'button' };
        const text = tag === 'a' || tag === 'button' ? (hit.textContent ?? '').trim().slice(0, 40) : null;
        return { tag, role: hit.getAttribute('role') ?? implicit[tag] ?? null, name: hit.getAttribute('aria-label') ?? text };
      };
      Document.prototype.elementFromPoint = function (this: Document, x: number, y: number): Element | null {
        const hit = original.call(this, x, y);
        const record: EdgeProbeRecord = {
          y: round(y),
          ...sideways(),
          scrollY: round(window.scrollY),
          inTheLink: hit !== null && element.contains(hit),
          hit: describe(hit),
          boxNextFrame: null,
        };
        records.push(record);
        window.requestAnimationFrame(() => {
          record.boxNextFrame = boxOf();
        });
        return hit;
      };
      holder.__aqp422 = {
        records,
        atInstall: sideways(),
        restore: () => {
          Document.prototype.elementFromPoint = original;
        },
      };
      return true;
    })
    .catch(() => false);
  try {
    await expectLinkTarget(page, what, link);
  } finally {
    if (installed) {
      const { records, atInstall } = await page
        .evaluate(() => {
          const holder = window as unknown as { __aqp422?: { readonly restore: () => void; readonly records: EdgeProbeRecord[]; readonly atInstall: EdgeSideways } };
          holder.__aqp422?.restore();
          return { records: holder.__aqp422?.records ?? [], atInstall: holder.__aqp422?.atInstall ?? null };
        })
        .catch(() => ({ records: [] as EdgeProbeRecord[], atInstall: null }));
      // The two edge points of the check are 2 px inside the top and the bottom of the box it read; any other call of the page's own is left out.
      const edges = records.filter((record) => Math.abs(record.y - (record.box.top + 2)) < 0.5 || Math.abs(record.y - (record.box.bottom - 2)) < 0.5);
      process.stdout.write(
        `${EDGE_TAP_TAG} ${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | ${what} at ${String(page.viewportSize()?.width ?? 0)} px | at install ${JSON.stringify(atInstall)} | ${JSON.stringify(edges)}\n`,
      );
    }
  }
}

test.describe('DEF-079: "View cost details" is a 44 px control on a touch layout (NFR-017)', () => {
  async function openCalculated(page: Page, testInfo: TestInfo): Promise<Locator> {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await openAsLead(page, testInfo, code);
    await openTreePanel(page);
    return treePanel(page).getByRole('link', { name: /^View cost details for / });
  }

  test('at the width of the project: the link is a control on a touch layout and keeps its line with a mouse; no sideways scroll; axe finds nothing', async ({ page }, testInfo) => {
    const link = await openCalculated(page, testInfo);
    await expect(link).toHaveCount(1);
    await expectLinkTargetWithStepLine(page, testInfo, '"View cost details"', link);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    // Reading the link scrolled it into view, and at 768 px that leaves another link of the page (the folder's) half behind the sticky top bar, which axe reads as a target too small (target-size): where it falls moves with the
    // lines above it (AQP-488 moved the build panel above the tree). The scan is the whole page from its top, with no rule excluded; the link has been read above (the same pattern as estimate-save, AQP-452).
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(link).toHaveCount(1);
    await expectNoAxeViolations(page);
  });

  test.describe('with a coarse pointer at 1280 px', () => {
    test.use({ hasTouch: true, viewport: { width: 1280, height: 800 } });

    test('a landscape tablet: the link is 44 px high although the width is 1024 px or more', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'the same 1280 px case in every project; read once, in the desktop project (the other two read their own width above)');
      const link = await openCalculated(page, testInfo);
      expect(await page.evaluate(() => window.matchMedia('(pointer: coarse)').matches), 'the context has a coarse pointer').toBe(true);
      expect(await isTouchLayout(page), 'a coarse pointer is a touch layout at any width').toBe(true);
      await expectLinkTargetWithStepLine(page, testInfo, '"View cost details"', link);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  });
});
