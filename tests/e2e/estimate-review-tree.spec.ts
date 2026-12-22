import { expect, type APIRequestContext, type Locator, type Page, type TestInfo } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../support/customer-canary';
import { defined } from '../support/defined';
import { TREE_NOT_CALCULATED_LINE } from '../../src/components/features/estimate-review/review-texts';
import { deleteGuardOf } from '../../src/lib/estimates/tree-moves';

import { E2E_ENGINEER, E2E_LEAD, E2E_PASSWORD, ensureCanaryCustomers, insertPrivateMaterial, makeEstimateCalculable, signInWithoutThePage, useFreshAddress } from './support/auth';
import { calculateWithoutThePage, engineerWithEstimate, signInAs, signInAsLead } from './support/calculated-estimate';
import { ESTIMATE_PAGE_TITLE, expectDialogSettled, expectPageTitle } from './support/axe-settle';
import { expectFocusedClearOfStickyBars, expectNoAxeViolations, horizontalOverflow } from './support/design-system';
import { ignoreThroughTheApi } from './support/ignored';
import { control, fieldIdOf, nextSave } from './support/part-form';
import { addMainAssemblyButton, chooseRow, closeDrawer, columnReady, openEngineerWindow, openTreePanel, readTreeThrough, reviewButton, reviewCard, reviewRow, reviewTree } from './support/review-tree';
import { DEVELOPMENT_URL } from './support/servers';
import { test } from './support/test';

/**
 * DEF-131 stage 2T, the checks of the parts tree on SCR-06 that the long Lead cases could not hold in 30 s (UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7 (d), 4.3 item 4; ED-22, ED-25, ED-27, ED-28). **One check per case, no
 * person made** (DL-422): the signed-in Lead of the set-up project and the E2E Engineer are used as they are, and each case gets a task of its own through `POST /api/v1/tasks` (the estimate is empty and in Draft, with the
 * customer chosen), which the Lead's requests then give the rows the case needs. The page is the Lead's, at three widths on the development server. Every name and path is invented.
 */

const HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
const CUSTOMER = defined(CUSTOMER_CANARIES[0]);
const FUTURE = '2099-12-31T10:00';

interface Made {
  readonly code: string;
  readonly estimateId: string;
}

/** A task for the E2E Engineer made by the signed-in Lead through the API: an empty Draft estimate with the customer chosen. */
async function assignedTask(page: Page, testInfo: TestInfo): Promise<Made> {
  await ensureCanaryCustomers();
  const context = (await (await page.request.get(`${DEVELOPMENT_URL}/api/v1/options/assign-context`)).json()) as { engineers: ReadonlyArray<{ id: string; name: string }> };
  const engineer = defined(context.engineers.find((candidate) => candidate.name === E2E_ENGINEER.name));
  const created = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
    headers: HEADERS,
    data: { engineerId: engineer.id, customerId: CUSTOMER.id, folderPath: `\\\\e2e-server\\e2e-share\\RFQ-${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`, deadline: FUTURE, title: 'Invented tree case', subject: 'Invented subject' },
  });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { code: string; estimate: { id: string } };
  return { code: task.code, estimateId: task.estimate.id };
}

/** Adds a row through the API as the Lead does with the "+" (the same request); returns the ID of the new row. */
async function addRow(api: APIRequestContext, estimateId: string, parentId: string | null, nodeKind: 'MAIN_ASSEMBLY' | 'PART'): Promise<string> {
  const added = await api.post(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes`, { headers: HEADERS, data: { parentId, nodeKind } });
  expect(added.status()).toBe(201);
  return defined(((await added.json()) as { nodeId: string | null }).nodeId);
}

/** A main assembly (1) with `parts` Parts under it (1.1, 1.2, ...). */
async function withParts(page: Page, estimateId: string, parts: number): Promise<void> {
  const main = await addRow(page.request, estimateId, null, 'MAIN_ASSEMBLY');
  for (let index = 0; index < parts; index += 1) await addRow(page.request, estimateId, main, 'PART');
}

/** The page of the estimate as the Lead opens it, with the editing island up (its tree controls are the sign). */
async function openedByTheLead(page: Page, code: string, row?: string): Promise<void> {
  const response = await page.goto(`/estimates/${code}${row === undefined ? '' : `?row=${row}`}`);
  expect(response?.status()).toBe(200);
  // The editing island is up once the first paint's reserve is gone; below 1024 px the "Parts tree" button is a stand-in until the column's code has arrived (DEF-176), and from 1024 px the tree is in the page with its foot.
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  if ((page.viewportSize()?.width ?? 1_366) >= 1024) await expect(addMainAssemblyButton(page)).toBeVisible();
}

/** Sets one input (the field of column `letter`) of rows through the API, as the form's save does: `values` is by Sl. No. */
async function typeInputs(page: Page, estimateId: string, letter: string, values: Readonly<Record<string, string>>): Promise<void> {
  for (const [slNo, value] of Object.entries(values)) {
    // Read again before each save: a save changes the revision of what it writes, and the next one carries the revision it reads.
    const row = defined((await readTreeThrough(page.request, estimateId)).find((candidate) => candidate.slNo === slNo));
    const saved = await page.request.patch(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes/${row.id}/inputs`, { headers: HEADERS, data: { revision: row.revision, values: { [fieldIdOf(letter)]: value } } });
    expect(saved.status(), `column ${letter} of ${slNo} is saved`).toBe(200);
  }
}

/** Sets the count (QTY per Assy, column H) of rows through the API: `counts` is by Sl. No. */
const typeCounts = (page: Page, estimateId: string, counts: Readonly<Record<string, string>>): Promise<void> => typeInputs(page, estimateId, 'H', counts);

/**
 * Gives every row of the estimate every input Calculate needs (a count of 12.50 among them), types the Machining Cost (AP, a figure typed straight into the row's cost) of the rows named, and has the set-up Engineer press Calculate, as
 * `assignedEstimates` does; the Lead is signed in again at the end. Machining Cost is the lever on the row's own figure: with the seeded rates at 0 the unit price is (cost per piece) x the count, so the figure follows it.
 * The material is a cheap one of the case's own (price 137.37 a kg, as the specs of the rates use): the canary Material Alpha costs about 13.5 lakh a piece (price 917,373.37 a kg), which alone is a figure of eight digits before the point
 * for a count of 12.5, so no lever below it could make a figure of seven. With the cheap material the figure is the Machining Cost times the count, plus a few thousand rupees.
 */
async function calculatedWithMachiningCost(page: Page, estimateId: string, machiningCosts: Readonly<Record<string, string>>): Promise<void> {
  await makeEstimateCalculable(estimateId, await insertPrivateMaterial({ pricePerKg: '137.37', specificGravity: '7.37', scrapRate: '27.37' }));
  await typeInputs(page, estimateId, 'AP', machiningCosts);
  await signInAs(page, E2E_ENGINEER);
  const calculated = await page.request.post(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/calculate`, { headers: HEADERS });
  expect(calculated.status(), 'the Engineer\'s Calculate').toBe(200);
  await signInAs(page, E2E_LEAD);
}

/**
 * The look of the Lead's tree (UX ruling of 16 Dec 2026, `scr06-tree-look-2026-12-16.md` section 2). A row is its first line (36 px with a mouse from 1024 px, 44 px otherwise), sub-line 1 (24 px, when it is drawn), sub-line 2 (the cost-details link:
 * 24 px with a mouse from 1024 px, 44 px otherwise, when it is drawn), the row's own 4 px, and the toolbar slot (40 px from 1024 px and 48 px below it with a mouse; 48 px on the open row only for a finger). Measured +/-2 px.
 */
interface Band {
  readonly slNo: string;
  /** R-0: no second line; R-1: sub-line 1 only; R-2: both sub-lines. */
  readonly kind: 'R-0' | 'R-1' | 'R-2';
  readonly height: number;
  /** The height of sub-line 1 (0 when the row has none). */
  readonly line1: number;
  /** Sub-line 1 wrapped: the figure's top is at or below the bottom of the element before it (the count or the Quantity tag). A row with no figure, or with nothing before it, is never wrapped (ruling, Amendment 1, A1.6). */
  readonly wrapped: boolean;
  /** The room of sub-line 1: its width less the 8 px of right padding. */
  readonly room: number;
  /** What sub-line 1 holds on one line: every box in it and the 12 px gap between neighbours (the count, the tag, the figure). */
  readonly need: number;
  /** The figure's right edge, and the right edge of the row's status mark (null when there is no figure, or no mark). */
  readonly figureRight: number | null;
  readonly markRight: number | null;
  readonly selected: boolean;
}


/** The box of each row of the open tree (the item's first `div`: the arrow cell, the first line, the sub-lines and the toolbar slot, not the rows below it), in order. */
function bandsOf(page: Page): Promise<Band[]> {
  return reviewTree(page)
    .locator('li[data-part-row] > div')
    .evaluateAll((boxes) =>
      boxes.map((box) => {
        const line = box.querySelector('[data-tree-fig]');
        const parts = line === null ? [] : Array.from(line.children).map((part) => part.getBoundingClientRect());
        const figure = box.querySelector('[data-tree-figure]')?.getBoundingClientRect() ?? null;
        // The figure is the last box of the line; the one before it is the count or the tag.
        const before = figure === null ? undefined : parts[parts.length - 2];
        return {
          slNo: box.querySelector('[data-sl-no]')?.textContent?.trim() ?? '',
          kind: box.querySelector('[data-tree-cost-link]') !== null ? ('R-2' as const) : line !== null ? ('R-1' as const) : ('R-0' as const),
          height: box.getBoundingClientRect().height,
          line1: line?.getBoundingClientRect().height ?? 0,
          wrapped: figure !== null && before !== undefined && figure.top >= before.bottom - 1,
          room: line === null ? 0 : line.getBoundingClientRect().width - 8,
          // 12 px between neighbours: `gap-x-s-3`.
          need: parts.reduce((sum, part) => sum + part.width, 0) + 12 * Math.max(0, parts.length - 1),
          figureRight: figure?.right ?? null,
          markRight: box.querySelector('[data-completeness]')?.getBoundingClientRect().right ?? null,
          selected: box.querySelector('a[aria-current="true"]') !== null,
        };
      }),
    );
}

interface PointerOf {
  /** The pointer hovers and points finely (`mouse:`, globals.css). */
  readonly mouse: boolean;
  readonly wide: boolean;
  /** Below 768 px: the tree is the drawer, 288 px wide with 16 px of padding, so 256 px for a row (`--drawer-w`; the ruling's 316 px is not the drawer's width). */
  readonly phone: boolean;
}

const pointerOf = (page: Page): Promise<PointerOf> =>
  page.evaluate(() => ({ mouse: window.matchMedia('(hover: hover) and (pointer: fine)').matches, wide: window.matchMedia('(min-width: 1024px)').matches, phone: window.matchMedia('(max-width: 767px)').matches }));

/**
 * Sub-line 1 is 24 px on one line. When the figure drops to its own line it is the count's line (16 px), the 4 px gap and the figure's line: 42 px where the figure's line is 22 px (below 1024 px, and with a finger; Amendment 1, A1.4) and
 * 44 px with a mouse from 1024 px, where the figure's line is 24 px (`fine-wide:leading-[24px]`, `review-tree-row.tsx`; Amendment 3, A3.3).
 */
const SUB_LINE_1 = 24;
const wrappedSubLine1 = (pointer: PointerOf): number => (pointer.mouse && pointer.wide ? 44 : 42);

/** The table of section 2 of the ruling, with A1.5 below 1024 px and with a finger, and A3.4 for a mouse from 1024 px: a wrapped sub-line 1 makes an R-1 or R-2 row 18 px taller, and 20 px taller with a mouse from 1024 px (Amendment 3, A3.3). */
function expectedRowHeight(kind: Band['kind'], pointer: PointerOf, selected: boolean, wrapped: boolean): number {
  const fineWide = pointer.mouse && pointer.wide;
  const firstLine = fineWide ? 36 : 44;
  const subLine1 = kind === 'R-0' ? 0 : 24;
  const subLine2 = kind === 'R-2' ? (fineWide ? 24 : 44) : 0;
  const slot = pointer.mouse || selected ? (fineWide ? 40 : 48) : 0;
  return firstLine + subLine1 + subLine2 + 4 + slot + (wrapped && kind !== 'R-0' ? wrappedSubLine1(pointer) - SUB_LINE_1 : 0);
}

function expectBandsOfTheRuling(bands: ReadonlyArray<Band>, pointer: PointerOf): void {
  for (const band of bands) {
    // The wrap is itself checked against the arithmetic (A1.6): no wrap with room to spare, no overflow when it does not fit. This holds at every width and with either pointer: from 1024 px with a mouse a row that fits stays on one line
    // (F-C's rows have room to spare) and a figure of one crore or more beside a count wraps (F-G); no row is promised never to wrap there (Amendment 3, A3.4; DL-817 (1)).
    if (band.figureRight !== null) {
      const text = `row ${band.slNo}: the boxes of sub-line 1 need ${Math.round(band.need)} px of ${Math.round(band.room)} px`;
      if (band.need <= band.room - 2) expect(band.wrapped, `${text}, so it does not wrap`).toBe(false);
      if (band.need > band.room + 2) expect(band.wrapped, `${text}, so it wraps`).toBe(true);
    }
    if (band.line1 > 0) expect(Math.abs(band.line1 - (band.wrapped ? wrappedSubLine1(pointer) : SUB_LINE_1)), `row ${band.slNo}: sub-line 1 is ${band.line1} px, ${band.wrapped ? `wrapped: ${wrappedSubLine1(pointer)} px` : 'on one line: 24 px'}`).toBeLessThanOrEqual(2);
    if (band.wrapped && band.figureRight !== null && band.markRight !== null) expect(Math.abs(band.figureRight - band.markRight), `row ${band.slNo}: the wrapped figure ends where the status mark ends`).toBeLessThanOrEqual(2);
    const expected = expectedRowHeight(band.kind, pointer, band.selected, band.wrapped);
    expect(Math.abs(band.height - expected), `row ${band.slNo} (${band.kind}${band.selected ? ', the open row' : ''}${band.wrapped ? ', wrapped' : ''}) is ${band.height} px high, the ruling says ${expected} px`).toBeLessThanOrEqual(2);
  }
}

/**
 * WCAG 2.4.11 for a two-column page: the focused control is not under a sticky bar that is over it. `expectFocusedClearOfStickyBars` compares heights only, and the form's section strip is a sticky bar in the other column (CI run
 * 49939004993: the focused toolbar button at 462 to 498 px and the strip at 493 to 547 px, side by side), so a bar counts here only when it also overlaps the control from left to right.
 */
async function expectFocusClearOfBarsAbove(page: Page): Promise<void> {
  const covered = await page.evaluate(() => {
    const focused = document.activeElement;
    if (focused === null || focused === document.body) return null;
    const box = focused.getBoundingClientRect();
    for (const bar of document.querySelectorAll('[data-sticky-bar]')) {
      const rect = bar.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const over = box.bottom > rect.top && box.top < rect.bottom && box.right > rect.left && box.left < rect.right;
      if (over) return `the focused control (${Math.round(box.top)} to ${Math.round(box.bottom)} px) lies under the ${bar.getAttribute('data-sticky-bar') ?? 'unnamed'} sticky bar (${Math.round(rect.top)} to ${Math.round(rect.bottom)} px)`;
    }
    return null;
  });
  expect(covered, 'the focused control is clear of every sticky bar over it').toBeNull();
}

/** The dashes the tree draws: text that is only a dash. The ruling allows none, in any state (TL-7; UX ruling of 20 Dec 2026, N-1: a figure cell is never a dash, it is not drawn while nothing is calculated). */
function strayDashes(page: Page): Promise<string[]> {
  return reviewTree(page).evaluate((nav) => {
    const found: string[] = [];
    const walker = document.createTreeWalker(nav, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text !== null; text = walker.nextNode()) {
      if (/^\s*[-\u2013\u2014]\s*$/.test(text.textContent ?? '')) found.push(text.textContent ?? '');
    }
    return found;
  });
}

const dashesIn = (locator: Locator): Promise<number> => locator.evaluate((element) => (element.textContent?.match(/\u2014/g) ?? []).length);

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly height: number;
}

interface RowGeometry {
  readonly row: { readonly height: number };
  readonly link: Box | null;
  readonly name: Box | null;
  readonly line: Box | null;
  readonly icon: Box | null;
  readonly figure: Box | null;
}

/** The boxes of each row of the open tree (`div[data-review-row]`): the row, the link, the name, sub-line 1, the status icon and the figure cell. A box is null when the row has no such element. */
function geometryOf(rows: Locator): Promise<RowGeometry[]> {
  return rows.evaluateAll((elements) =>
    elements.map((row) => {
      const box = (selector: string) => {
        const found = row.querySelector(selector);
        if (found === null) return null;
        const rect = found.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, height: rect.height };
      };
      return { row: { height: row.getBoundingClientRect().height }, link: box('a'), name: box('[data-row-name]'), line: box('[data-tree-fig]'), icon: box('svg[data-completeness]'), figure: box('[data-tree-figure]') };
    }),
  );
}

/** The terms of a row that has sub-line 1 (a count typed): it is 24 px high, starts at the left edge of the name with no margin above it, and the status icon is on the first line (DEF-174 slice 3a, TL-6; moved here from F-A, which has none since the ruling of 20 Dec 2026). */
function expectSubLineTerms(entry: RowGeometry, where: string): void {
  const [link, name, line, icon] = [defined(entry.link), defined(entry.name), defined(entry.line), defined(entry.icon)];
  expect(Math.abs(line.height - 24), `${where}: sub-line 1 is 24 px high on every layout`).toBeLessThanOrEqual(2);
  expect(Math.abs(line.left - name.left), `${where}: sub-line 1 starts at the left edge of the name`).toBeLessThanOrEqual(1);
  expect(Math.abs(line.top - link.bottom), `${where}: no margin between the first line and sub-line 1`).toBeLessThanOrEqual(1);
  expect(icon.top, `${where}: the status icon is on the first line`).toBeGreaterThanOrEqual(link.top - 1);
  expect(icon.bottom, `${where}: the status icon is on the first line`).toBeLessThanOrEqual(link.bottom + 1);
}

test.describe('the parts tree on SCR-06, one check each', () => {
  test('ED-22: a row is moved up with the handle\'s menu and the keyboard alone: it is renumbered, said, and its handle keeps the focus', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    await openedByTheLead(page, code);
    await openTreePanel(page);

    await reviewButton(page, 'Move', '1.2').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Move up', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status').filter({ hasText: /renumbered to 1\.1/ })).toHaveCount(1);
    await expect(reviewButton(page, 'Move', '1.1')).toBeFocused();
  });

  test('ED-25: Calculate refused for a Part with blank inputs names the part in a summary, its link opens the row, and the blank field says what to do', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code);

    await page.locator('#review-calculate').click();
    const summary = page.locator('[data-calculate-summary]');
    await expect(summary).toContainText('missing inputs');
    const toField = summary.getByRole('listitem').filter({ hasText: '1.1' }).getByRole('link').first();
    await toField.focus();
    await page.keyboard.press('Enter');
    await openTreePanel(page);
    await expect(reviewRow(page, '1.1')).toHaveAttribute('aria-current', 'true');
    await expect(page.getByText('Enter this value.').first()).toBeVisible();
  });

  test('ED-27: the row the Lead has open is deleted by another request: the next save answers 404, the block shows the first row and says so once', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    await openedByTheLead(page, code, '1.2');
    await openTreePanel(page);
    await expect(reviewRow(page, '1.2')).toHaveAttribute('aria-current', 'true');
    await closeDrawer(page);

    const rows = await readTreeThrough(page.request, estimateId);
    const open = defined(rows.find((row) => row.slNo === '1.2'));
    const guard = deleteGuardOf(rows, open.id);
    const removed = await page.request.delete(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes/${open.id}?revision=${String(open.revision)}&parts=${String(guard.parts)}&subtree=${guard.subtree}`, { headers: HEADERS });
    expect(removed.status()).toBe(200);

    // The Description box of the form (column D; the first box is the Sl. No, which is read-only).
    const field = control(page, 'D');
    await expect(field).toBeEnabled();
    await expect(field).not.toHaveAttribute('aria-readonly', 'true');
    await field.fill('9');
    await field.blur();
    await expect(page.getByRole('status').filter({ hasText: '1.2 was removed by someone else. Showing 1.' })).toHaveCount(1);
    await openTreePanel(page);
    await expect(reviewRow(page, '1')).toHaveAttribute('aria-current', 'true');
  });

  test('ED-28: the Engineer reads the rows the Lead added, with no figure in them', async ({ page, browser }, testInfo) => {
    const { estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);

    const window = await browser.newContext({ baseURL: DEVELOPMENT_URL });
    try {
      await useFreshAddress(window);
      const engineerPage = await window.newPage();
      await signInWithoutThePage(engineerPage, E2E_ENGINEER.email, E2E_PASSWORD);
      const rows = await readTreeThrough(engineerPage.request, estimateId);
      expect(rows.map((row) => row.slNo)).toEqual(['1', '1.1']);
      expect(JSON.stringify(rows)).not.toMatch(/figures|unitPrice|price/i);
    } finally {
      await window.close();
    }
  });

  test('ED-34: the "+" menu opens in line and is not clipped by the column, with no sideways scroll', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 0);
    await openedByTheLead(page, code);

    await openTreePanel(page);
    await reviewRow(page, '1').click();
    await openTreePanel(page);
    await reviewButton(page, 'Add under', '1').click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    const box = defined(await menu.boundingBox());
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) + 1);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('ED-37: axe finds nothing serious with the "+" menu open', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 0);
    await openedByTheLead(page, code);

    await openTreePanel(page);
    await reviewRow(page, '1').click();
    await openTreePanel(page);
    await reviewButton(page, 'Add under', '1').click();
    await expect(page.getByRole('menu')).toBeVisible();
    // DEF-161 (DL-867): the title is waited for, by the exact string the route sets, just before the scan; no dialog is open here, so no dialog wait.
    await expectPageTitle(page, ESTIMATE_PAGE_TITLE);
    await expectNoAxeViolations(page);
  });

  test('ED-37: axe finds nothing serious with the delete dialog open', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code);

    await openTreePanel(page);
    await reviewRow(page, '1').click();
    await openTreePanel(page);
    await reviewButton(page, 'Delete', '1').click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    // DEF-161 (DL-867): the title by its exact string, then the dialog and its overlay at rest (opacity 1, no transform), just before the scan.
    await expectPageTitle(page, ESTIMATE_PAGE_TITLE);
    await expectDialogSettled(page);
    await expectNoAxeViolations(page);
  });

  test('ED-7: a value typed and not yet left is saved before Recalculate sends its request', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');

    const field = control(page, 'D');
    await expect(field).toBeEnabled();
    await expect(field).not.toHaveAttribute('aria-readonly', 'true');
    await field.fill('Invented bracket');
    const order: string[] = [];
    page.on('response', (response) => {
      const request = response.request();
      if (request.method() === 'PATCH' && /\/nodes\/[^/]+\/inputs$/.test(response.url())) order.push('saved');
      if (request.method() === 'POST' && response.url().endsWith('/recalculate')) order.push('calculated');
    });
    const asked = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${estimateId}/recalculate`));
    await page.locator('#review-calculate').click();
    await asked;
    // The press is the click that leaves the field, and it asks the form to send what it shows, so the value may go twice (the second changes nothing); every save is answered before the request.
    expect(order.at(-1)).toBe('calculated');
    expect(order.length).toBeGreaterThan(1);
  });

  test('ED-8: in a Draft the Engineer saves the part after the Lead opened it: the Lead\'s save is refused as changed elsewhere, with the two choices, and nothing is overwritten silently', async ({ page, browser }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');
    const field = control(page, 'H');
    await expect(field).toBeEnabled();
    await expect(field).not.toHaveAttribute('aria-readonly', 'true');

    const engineer = await openEngineerWindow(browser, E2E_ENGINEER);
    try {
      const part = defined((await readTreeThrough(engineer.api, estimateId)).find((row) => row.slNo === '1.1'));
      const written = await engineer.api.patch(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes/${part.id}/inputs`, { headers: HEADERS, data: { revision: part.revision, values: { [fieldIdOf('H')]: '5' } } });
      expect(written.status(), 'the Engineer saves the part').toBe(200);
    } finally {
      await engineer.close();
    }
    await field.fill('3');
    await field.blur();
    await expect(page.getByText('This part was changed somewhere else.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keep what I typed' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use the newer values' })).toBeVisible();
  });

  // DEF-174 (AQP-540) slice 1: the Lead's tree shows each row's status as the Engineer's does (STORY-05.11 AC-4) and the Row status legend is in the foot. The icon follows a save with no reload (the island holds the tree and a save
  // updates it), and the link's own name says the status, so a screen reader hears it.
  test('DEF-174: the row\'s status icon follows a save with no reload, its link says the status, and the Row status legend names the four statuses', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');
    await openTreePanel(page);

    const row = reviewRow(page, '1.1');
    await expect(row.locator('[data-completeness="EMPTY"]')).toHaveCount(1);
    await expect(row).toHaveAccessibleName(/, No inputs yet, No figure yet$/);
    const legend = page.getByRole('region', { name: 'Row status' });
    await expect(legend.getByRole('listitem')).toHaveText(['All inputs entered', 'Some inputs entered', 'No inputs yet', 'Missing inputs']);
    // The kinds first, then the status, as on the Engineer's screen.
    const kinds = defined(await page.locator('[data-tree-legend]').boundingBox());
    const status = defined(await legend.boundingBox());
    expect(status.y).toBeGreaterThanOrEqual(kinds.y + kinds.height - 1);

    // Below 768 px the drawer is a modal over the form: the value is typed with it closed and the row is read with it open again.
    await closeDrawer(page);
    const saved = nextSave(page, 'H');
    const field = control(page, 'H');
    await expect(field).toBeEnabled();
    await field.fill('3');
    await field.blur();
    expect(await saved).toBe(200);
    await openTreePanel(page);
    await expect(row.locator('[data-completeness="PARTIAL"]')).toHaveCount(1);
    await expect(row).toHaveAccessibleName(/, Some inputs entered, No figure yet$/);
    await expect(row.locator('svg[data-completeness]')).toHaveAttribute('aria-hidden', 'true');
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await closeDrawer(page);
    // axe is read from the top of the page: typing into the field scrolled it, and below 1024 px the tree is stacked above the form, so a tree row can be left partly under the sticky top bar, whose buttons then overlap
    // it (target-size). That is the page being scrolled, not a fault of the row (slice 3a made the card a few dozen px taller and showed it).
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectFocusedClearOfStickyBars(page);
    await expectNoAxeViolations(page);
  });

  // DEF-174 (AQP-540) slice 3a, "Even rows" (ux-spec 0.41, SCR-06 "Parts tree on SCR-06", LT-2), as amended by the UX rulings of 16 Dec 2026 (DEF-216 / AQP-643) and of 20 Dec 2026 (`scr06-no-dash-2026-12-20.md`, N-1, N-2): rows of one kind and one state are
  // the same height, and a row has a second line only when it has something to put on it. F-A here: an assembly and two Parts, nothing typed, nothing calculated. Nothing is drawn for a Part under its name (no count, no figure, no dash), so each
  // Part is the Engineer's row, as high as the assembly. The terms of a second line (24 px, under the name, no margin above it, the status icon on the first line) are read on F-B, where the counts are typed.
  test('DEF-174, DEF-216: even rows: the Parts are as high as one another and as the assembly (none has a second line, no figure cell, no dash), and the open row has a fill of its own', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    await openedByTheLead(page, code, '1.1');
    await openTreePanel(page);

    const rows = reviewTree(page).locator('[data-review-row]');
    await expect(rows).toHaveCount(3);
    const geometry = await geometryOf(rows);
    expect(geometry).toHaveLength(3);
    // Rows of one kind and one state are as high as one another, and a row with no count has no second line, whatever its kind: the two Parts are as high as the assembly (+/-2).
    const [assembly, ...parts] = geometry;
    expect(parts, 'two Parts').toHaveLength(2);
    for (const entry of [defined(assembly), ...parts]) {
      expect(entry.line, 'a row with no count and no warning has no second line').toBeNull();
      expect(entry.figure, 'and no figure cell').toBeNull();
    }
    const heights = parts.map((entry) => entry.row.height);
    expect(Math.max(...heights) - Math.min(...heights), `the Parts' row heights ${heights.join(', ')} px`).toBeLessThanOrEqual(1);
    expect(Math.abs(defined(parts[0]).row.height - defined(assembly).row.height), 'a Part is as high as the assembly: neither has a second line').toBeLessThanOrEqual(2);
    for (const entry of [defined(assembly), ...parts]) expect(defined(entry.icon).top, 'the status icon is on the first line').toBeGreaterThanOrEqual(defined(entry.link).top - 1);
    // QLT-02: on the white card the open row has a fill of its own (the Engineer's --surface-2) and is not the card's colour.
    const fills = await page.locator('[data-review-tree]').evaluate((card) => {
      const open = card.querySelector('a[aria-current="true"]');
      return { open: open === null ? null : getComputedStyle(open).backgroundColor, card: getComputedStyle(card).backgroundColor };
    });
    expect(fills.open, 'the open row is there').not.toBeNull();
    expect(fills.open, 'the open row has a fill of its own').not.toBe(fills.card);
    expect(await strayDashes(page), 'no dash is drawn in the tree').toEqual([]);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  // TL-6, TL-7 (UX ruling of 16 Dec 2026, section 5; DEF-216 / AQP-643; amended 20 Dec 2026, N-1, N-2): F-A is a Draft with nothing typed and nothing calculated, an assembly "1" and a Part "1.1". The band is as ruled: both rows are the Engineer's row
  // (80 px with a mouse from 1024 px, 48 px for a finger, 96 px for a finger when it is the open row). No dash is drawn anywhere in the tree.
  test('TL-6, TL-7 (DEF-216): nothing typed, nothing calculated: both rows are the Engineer\'s row, the heights of the ruling, and no dash is drawn anywhere', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');
    await openTreePanel(page);

    const first = await bandsOf(page);
    expect(first.map((entry) => entry.kind), 'F-A: neither row has a second line').toEqual(['R-0', 'R-0']);
    expectBandsOfTheRuling(first, await pointerOf(page));
    expect(await strayDashes(page), 'no dash is drawn').toEqual([]);
    expect(await dashesIn(reviewRow(page, '1').locator('xpath=ancestor::div[@data-review-row]')), 'the assembly row draws no dash at all').toBe(0);
    expect(await dashesIn(reviewRow(page, '1.1').locator('xpath=ancestor::div[@data-review-row]')), 'the Part row draws no dash at all').toBe(0);

    // The assembly is the open row now (a finger: its toolbar slot is held; a mouse: the same as before).
    await chooseRow(page, '1');
    const second = await bandsOf(page);
    expectBandsOfTheRuling(second, await pointerOf(page));
    expect(await strayDashes(page), 'no dash is drawn, with the assembly open').toEqual([]);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  // The narrowest width of the mouse's rows: the same F-A read again at 1024 px (the desktop project sets it; the phone and the tablet read their own width in the case above).
  test('TL-6, TL-7 (DEF-216): at 1024 px with a mouse the same two rows are 80 and 80 px and no dash is drawn', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)');
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');
    await openTreePanel(page);

    await page.setViewportSize({ width: 1_024, height: 768 });
    await expect(addMainAssemblyButton(page)).toBeVisible();
    expectBandsOfTheRuling(await bandsOf(page), await pointerOf(page));
    expect(await strayDashes(page), '1024 px: no dash is drawn').toEqual([]);
  });

  // N-4 and (c) of master's binding terms (UX ruling of 20 Dec 2026): in a Draft the words "No figure yet" are said by the link's name, at its end, for a figured row and for no other; the name still starts with what is seen, so axe's
  // label-content-name-mismatch holds with the tree open.
  test('N-4 (DEF-216): a Draft with the tree open: a Part\'s link name ends "No figure yet", an assembly\'s does not, and axe is clean (the name still starts with the visible text)', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');
    await openTreePanel(page);

    await expect(reviewRow(page, '1.1')).toHaveAccessibleName(/^Part 1\.1 .*, No figure yet$/);
    await expect(reviewRow(page, '1')).not.toHaveAccessibleName(/No figure yet/);
    // The words are in no element of the row: nothing visible, and nothing a screen reader reads apart from the link's name.
    await expect(reviewTree(page).getByText('No figure yet')).toHaveCount(0);
    // Read from the top of the page, as the other axe cases of this file do.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectNoAxeViolations(page);
  });

  test('TL-6 (DEF-216): the same with the counts typed: the assembly and the Part each show their count alone (no figure cell, no dash), as one another, under the name with no margin above it', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await typeCounts(page, estimateId, { '1': '2', '1.1': '4' });
    await openedByTheLead(page, code, '1.1');
    await openTreePanel(page);

    const bands = await bandsOf(page);
    expect(bands.map((entry) => entry.kind), 'F-B: both rows have sub-line 1 only').toEqual(['R-1', 'R-1']);
    expectBandsOfTheRuling(bands, await pointerOf(page));
    const lines = reviewTree(page).locator('[data-tree-fig]');
    await expect(lines).toHaveCount(2);
    await expect(lines.nth(0)).toHaveText('Count for the whole order: 2 nos');
    // N-1, N-5: the Part's line holds its count alone, in the same words as the assembly's, and no figure cell.
    await expect(lines.nth(1)).toHaveText('Count for the whole order: 4 nos');
    await expect(reviewTree(page).locator('[data-tree-figure]')).toHaveCount(0);
    expect(await strayDashes(page), 'no dash is drawn').toEqual([]);
    // The terms of a second line, moved here from F-A (DEF-174 slice 3a, TL-6): 24 px, at the left edge of the name, no margin above it, the status icon on the first line.
    const geometry = await geometryOf(reviewTree(page).locator('[data-review-row]'));
    expect(geometry).toHaveLength(2);
    for (const entry of geometry) expectSubLineTerms(entry, 'F-B');
  });

  // TL-8, TL-13 (DEF-216): F-C, a calculated estimate: a figured row has sub-line 1 (count at the left, figure at the right, 24 px) and sub-line 2 (the link alone, 44 px for a finger and below 1024 px, 24 px with a mouse from 1024 px).
  test('TL-6, TL-8, TL-13 (DEF-216): calculated: sub-line 1 is one line of 24 px, the link is alone on sub-line 2 and a target of 44 px (24 px with a mouse from 1024 px); no sideways scroll; axe is clean', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await signInAsLead(page, testInfo);
    expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
    await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
    await columnReady(page);
    await openTreePanel(page);

    const bands = await bandsOf(page);
    const pointer = await pointerOf(page);
    expect(bands.some((entry) => entry.kind === 'R-2'), 'a figured row with current figures has both sub-lines').toBe(true);
    expectBandsOfTheRuling(bands, pointer);
    const wideMouse = pointer.mouse && pointer.wide;
    const figured = reviewTree(page).locator('[data-review-row]').filter({ has: page.locator('[data-tree-cost-link]') }).first();
    const [line1, line2, link, figure] = await Promise.all([figured.locator('[data-tree-fig]').boundingBox(), figured.locator('[data-tree-cost-link]').boundingBox(), figured.locator('[data-tree-cost-link] a').boundingBox(), figured.locator('[data-tree-figure]').boundingBox()]);
    const wrapped = defined(bands.find((entry) => entry.kind === 'R-2')).wrapped;
    expect(Math.abs(defined(line1).height - (wrapped ? wrappedSubLine1(pointer) : SUB_LINE_1)), wrapped ? `sub-line 1 is wrapped: the count on the first line, the figure on the second, ${wrappedSubLine1(pointer)} px` : 'sub-line 1 is one line of 24 px').toBeLessThanOrEqual(2);
    expect(Math.abs(defined(line2).height - (wideMouse ? 24 : 44)), wideMouse ? 'sub-line 2 is 24 px with a mouse from 1024 px' : 'sub-line 2 is 44 px for a finger and below 1024 px').toBeLessThanOrEqual(2);
    expect(defined(line2).y, 'the link is on a line of its own, under sub-line 1').toBeGreaterThanOrEqual(defined(line1).y + defined(line1).height - 1);
    expect(defined(link).height, 'the link is a target of its least size').toBeGreaterThanOrEqual(wideMouse ? 24 : 44);
    expect(defined(link).width, 'and at least 24 px wide').toBeGreaterThanOrEqual(24);
    expect(defined(link).x + defined(link).width, 'the link is the only thing on its line: it ends before the line does').toBeLessThanOrEqual(defined(line2).x + defined(line2).width + 1);
    expect(defined(figure).y, 'the figure is on sub-line 1').toBeLessThan(defined(line1).y + defined(line1).height);
    const clipped = await reviewTree(page).locator('[data-tree-fig], [data-tree-cost-link]').evaluateAll((lines) => lines.filter((line) => line.scrollWidth > line.clientWidth + 1).length);
    expect(clipped, 'no text of a sub-line is clipped').toBe(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    expect(await strayDashes(page), 'no dash is drawn while calculated').toEqual([]);
    // Read from the top of the page, as the DEF-079 case does: scrolling the link into view leaves another link of the page under a sticky bar.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectNoAxeViolations(page);
  });

  // F-G (ruling Amendment 3, A3.1 to A3.5; DL-817 (1)): from 1024 px with a mouse the row's room for sub-line 1 is 151.4 px at level 2. A count of `12.5 nos` (47.1 px) and a figure of nine digits (about 30 lakh, as `30,04,452.50`, 88.2 px, with the 12 px gap
  // 147.3 px) fit on one line: the row is 128 px. The same count and a figure of ten digits, one crore or more (about 3 crore, as `3,00,04,452.50`, 100.8 px, 159.9 px) do not fit: sub-line 1 wraps once, it is 44 px (the count 16, the gap 4, the figure's line 24)
  // and the row is 148 px (+20, not +18). The pair holds the boundary from both sides. The figures are made by the Machining Cost typed into each Part, on a cheap material (the seeded rates are 0, so the unit price is the cost per piece times the count: the Machining Cost and a few hundred rupees of material), and the
  // figure's own text is read first, so a fixture that stopped making ten and nine digits would say so and not be taken for a wrong height. Desktop project only: it sets its own width (one case for each of the two widths, as TL-10 and TL-11).
  for (const width of [1_366, 1_024]) {
    test(`TL-8, F-G (DEF-216, DL-817): at ${width} px with a mouse a ten-digit figure beside 12.5 nos wraps once (sub-line 1 44 px, row 148 px) and a nine-digit figure stays on one line (24 px, row 128 px)`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)');
      const { code, estimateId } = await assignedTask(page, testInfo);
      await withParts(page, estimateId, 2);
      await calculatedWithMachiningCost(page, estimateId, { '1.1': '2400000.00', '1.2': '240000.00' });
      await openedByTheLead(page, code);

      await page.setViewportSize({ width, height: 768 });
      await expect(addMainAssemblyButton(page)).toBeVisible();
      const rowBox = (slNo: string): Locator => reviewRow(page, slNo).locator('xpath=ancestor::div[@data-review-row]');
      await expect(rowBox('1.1').locator('[data-tree-figure]'), 'row 1.1 holds a figure of ten digits (eight before the point)').toHaveText(/^\d,\d{2},\d{2},\d{3}\.\d{2}$/);
      await expect(rowBox('1.2').locator('[data-tree-figure]'), 'row 1.2 holds a figure of nine digits (seven before the point)').toHaveText(/^\d{2},\d{2},\d{3}\.\d{2}$/);
      for (const slNo of ['1.1', '1.2']) await expect(rowBox(slNo).locator('[data-tree-fig]'), `row ${slNo} has the count 12.5`).toContainText('12.5 nos');

      const pointer = await pointerOf(page);
      expect(pointer.mouse && pointer.wide, `${width} px is read with a mouse from 1024 px`).toBe(true);
      const bands = await bandsOf(page);
      // The biconditional, and the heights of the ruling, for every row of the tree.
      expectBandsOfTheRuling(bands, pointer);
      // And the two numbers of A3.4 and A3.5 by themselves, so they are pinned and not only derived: the ten-digit row, wrapped, and the nine-digit row, on one line.
      const tenDigits = defined(bands.find((entry) => entry.slNo === '1.1'));
      const nineDigits = defined(bands.find((entry) => entry.slNo === '1.2'));
      expect(tenDigits.wrapped, `row 1.1 needs ${Math.round(tenDigits.need)} px of ${Math.round(tenDigits.room)} px and wraps`).toBe(true);
      expect(Math.abs(tenDigits.line1 - 44), `row 1.1: sub-line 1 is ${tenDigits.line1} px, wrapped: 44 px`).toBeLessThanOrEqual(2);
      expect(Math.abs(tenDigits.height - 148), `row 1.1 is ${tenDigits.height} px high, 148 px`).toBeLessThanOrEqual(2);
      expect(nineDigits.wrapped, `row 1.2 needs ${Math.round(nineDigits.need)} px of ${Math.round(nineDigits.room)} px and stays on one line`).toBe(false);
      expect(Math.abs(nineDigits.line1 - 24), `row 1.2: sub-line 1 is ${nineDigits.line1} px, on one line: 24 px`).toBeLessThanOrEqual(2);
      expect(Math.abs(nineDigits.height - 128), `row 1.2 is ${nineDigits.height} px high, 128 px`).toBeLessThanOrEqual(2);
    });
  }

  // TL-14 (DEF-216): the keyboard order inside a row is unchanged: the row's link, then "View cost details", then the toolbar's buttons, and the focus is never under a sticky bar.
  test('TL-14 (DEF-216): calculated: the Tab order of a row is its link, "View cost details", then its toolbar, and the focus is clear of the sticky bars', async ({ page }, testInfo) => {
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await signInAsLead(page, testInfo);
    expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
    await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
    await columnReady(page);
    await openTreePanel(page);

    const figured = reviewTree(page).locator('[data-part-row]').filter({ has: page.locator('[data-tree-cost-link]') }).first();
    await figured.locator('a[data-row-link]').focus();
    await page.keyboard.press('Tab');
    await expect(figured.locator('[data-tree-cost-link] a')).toBeFocused();
    await expectFocusClearOfBarsAbove(page);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('[data-row-toolbar]') !== null), 'the next stop is in the row\'s toolbar').toBe(true);
    await expectFocusClearOfBarsAbove(page);
  });

  // TL-9 (DEF-216; the no-shift rule of the 27 Nov ruling): a row never changes height when the pointer comes onto it or goes to its toolbar. Mouse only: a finger has no hover.
  for (const slNo of ['1', '1.1']) {
    test(`TL-9 (DEF-216): with a mouse the rows keep their height with the pointer over row ${slNo} and over its toolbar button`, async ({ page }, testInfo) => {
      const { code, estimateId } = await assignedTask(page, testInfo);
      await withParts(page, estimateId, 1);
      await openedByTheLead(page, code, '1.1');
      await openTreePanel(page);
      test.skip(!(await pointerOf(page)).mouse, 'a finger has no hover: the toolbar is on the open row alone');

      await page.mouse.move(0, 0);
      const idle = (await bandsOf(page)).map((entry) => entry.height);
      await reviewRow(page, slNo).hover();
      expect((await bandsOf(page)).map((entry) => entry.height), `the pointer over row ${slNo}`).toEqual(idle);
      await reviewButton(page, 'Move', slNo).hover();
      expect((await bandsOf(page)).map((entry) => entry.height), `the pointer over the toolbar of row ${slNo}`).toEqual(idle);
    });
  }

  // PW-1 (UX ruling of 20 Dec 2026, section 11.2; decision 3): the page is wider. `--page-max` is 1600 px (it was 1320), the cap of `main` in `app-shell.tsx`; from 1024 px the menu is a column of 248 px, so `main` is
  // `min(1600, W - 248)` wide (1600 at 1920, centred in the 1672 px beside the menu: its left edge 248 + 36 = 284) and its content is 64 px less (32 px of padding each side): 1536. The columns and the action bar are as wide as the content,
  // each of the three tiles is at least 400 px, the tree keeps its stored width (320 here, never above 400: its maximum is a limit on the stored width, not a share of the page) and nothing scrolls sideways. Every look at or below
  // 1568 px is unchanged (the 1366 and 1024 cases of this file read it). Desktop project only: it sets its own width.
  test('PW-1 (decision 3): at 1920 x 1080 the page is 1600 px wide, the columns and the action bar 1536 px, each tile at least 400 px, the tree at its stored width, and nothing scrolls sideways', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)');
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await signInAsLead(page, testInfo);
    await page.setViewportSize({ width: 1_920, height: 1_080 });
    expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
    await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
    await columnReady(page);
    await expect(reviewTree(page)).toBeVisible();

    const read = await page.evaluate(() => {
      const boxOf = (selector: string): { readonly left: number; readonly width: number; readonly height: number } | null => {
        const element = document.querySelector(selector);
        if (element === null) return null;
        const rect = element.getBoundingClientRect();
        return { left: rect.left, width: rect.width, height: rect.height };
      };
      return { width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, main: boxOf('main#main'), columns: boxOf('[data-review-columns]'), bar: boxOf('#review-actions'), tree: boxOf('#parts-tree-column') };
    });
    const tiles = await page.getByRole('region', { name: 'Totals' }).locator('[data-slot="card"]').evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().width));
    const expected = Math.min(1_600, read.width - 248);
    const [main, columns, bar, tree] = [defined(read.main), defined(read.columns), defined(read.bar), defined(read.tree)];
    process.stdout.write(`[PW-1] 1920 x 1080: W ${read.width}, main ${main.width.toFixed(1)} px wide from ${main.left.toFixed(1)}, columns ${columns.width.toFixed(1)}, action bar ${bar.width.toFixed(1)} x ${bar.height.toFixed(1)}, tree ${tree.width.toFixed(1)}, tiles ${tiles.map((width) => width.toFixed(1)).join(' / ')} (information only: the new look)\n`);
    expect(Math.abs(main.width - expected), `main is ${main.width} px wide, ${expected} px expected (min(1600, W - 248))`).toBeLessThanOrEqual(1);
    expect(Math.abs(main.left - (248 + (read.width - 248 - expected) / 2)), `main starts at ${main.left} px, 284 px expected (centred beside the menu)`).toBeLessThanOrEqual(1);
    expect(Math.abs(columns.width - (expected - 64)), `the columns are ${columns.width} px wide, ${expected - 64} px expected (main less 64)`).toBeLessThanOrEqual(1);
    expect(Math.abs(bar.width - (expected - 64)), `the action bar is ${bar.width} px wide, ${expected - 64} px expected`).toBeLessThanOrEqual(1);
    expect(tiles, 'three tiles').toHaveLength(3);
    for (const width of tiles) expect(width, `a tile is ${width} px wide, at least 400`).toBeGreaterThanOrEqual(400);
    expect(tiles.reduce((sum, width) => sum + width, 0), 'the tiles together are within the columns\' width').toBeLessThanOrEqual(columns.width + 1);
    expect(Math.abs(tree.width - 320), `the tree is ${tree.width} px wide, its stored width (320 by default)`).toBeLessThanOrEqual(1);
    expect(tree.width, 'the tree is never above its maximum of 400').toBeLessThanOrEqual(401);
    expect(read.scroll, 'the page does not scroll sideways').toBeLessThanOrEqual(read.width);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  // TL-10 (DEF-216, C-05; ruling section 4 rules 1 and 5): with a mouse at 1366 and at 1024 px the invented two-row Draft (F-A) fits in the card: no inner scroll, and both legends, the figure sentence and "No figures yet. They appear after
  // Calculate." are inside the card and above the action bar. The window is scrolled until the card is stuck under the top bar (its top at 64 px), as a person scrolling the page leaves it. Desktop project only: it sets its own two widths.
  for (const width of [1_366, 1_024]) {
    test(`TL-10 (DEF-216, C-05): the legends and both sentences of the two-row Draft are in view at ${width} px with a mouse`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)');
      const { code, estimateId } = await assignedTask(page, testInfo);
      await withParts(page, estimateId, 1);
      await openedByTheLead(page, code);

      await page.setViewportSize({ width, height: 768 });
      await expect(addMainAssemblyButton(page)).toBeVisible();
      // `scrollIntoView` stops at the page's scroll padding (`--sticky-top`, which holds the form's section strip), so the card would sit at 126 px and not at 64 (CI run 49991832263, DL-817). The window is scrolled so that the
      // columns' top is at the top bar's 64 px: the card, the first thing in them, is then stuck there, which is where its maximum height is the one that counts.
      const card = reviewCard(page);
      const TOP_BAR = 64;
      await page.evaluate((top) => window.scrollTo(0, window.scrollY + (document.querySelector('[data-review-columns]')?.getBoundingClientRect().top ?? top) - top), TOP_BAR);
      await expect.poll(async () => Math.abs(defined(await card.boundingBox()).y - TOP_BAR), { message: `${width} px: the card is stuck under the top bar (top ${TOP_BAR} px)` }).toBeLessThanOrEqual(1);
      const cardBox = defined(await card.boundingBox());
      const fits = await card.evaluate((element) => ({ scroll: element.scrollHeight, client: element.clientHeight, maxHeight: Number.parseFloat(getComputedStyle(element).maxHeight) }));
      expect(fits.scroll, `${width} px: the card does not scroll (scrollHeight ${fits.scroll}, clientHeight ${fits.client})`).toBeLessThanOrEqual(fits.client);
      // With the action bar in place (AQP-646, C-06; ruling Amendment 2 and DL-817): the bar is 69 px, `--sticky-bottom` is the bar and its 8 px of clearance (77), the card's maximum is 627 px for a card of 622, and the card
      // ends at least 7 px above the bar (5 px to spare in the height, 8 px of clearance as the gap).
      const barBox = defined(await page.locator('#review-actions').boundingBox(), 'the action bar is drawn');
      expect(Math.abs(barBox.height - 69), `${width} px: the bar is ${barBox.height} px high, 69`).toBeLessThanOrEqual(2);
      const stickyBottom = await page.evaluate(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')));
      expect(Math.abs(stickyBottom - 77), `${width} px: --sticky-bottom is ${stickyBottom} px, 77`).toBeLessThanOrEqual(2);
      expect(Math.abs(fits.maxHeight - 627), `${width} px: the card's maximum height is ${fits.maxHeight} px, 627`).toBeLessThanOrEqual(2);
      expect(barBox.y - (cardBox.y + cardBox.height), `${width} px: the card ends at least 7 px above the action bar (bar top ${Math.round(barBox.y)} px, card bottom ${Math.round(cardBox.y + cardBox.height)} px)`).toBeGreaterThanOrEqual(7);
      // The card also holds the panel's live region, an empty `<p role="status" class="sr-only">` (tree-panel.tsx, CI run 49956735696: three paragraphs, not two). It is not a sentence of the foot, so it is left out here.
      const notes = card.locator('p:not([role="status"])');
      await expect(notes).toHaveCount(2);
      await expect(notes.nth(1)).toHaveText(TREE_NOT_CALCULATED_LINE);
      for (const [what, locator] of [
        ['the kinds legend', card.locator('[data-tree-legend]')],
        ['the Row status legend', card.getByRole('region', { name: 'Row status' })],
        ['the figure sentence', notes.nth(0)],
        ['the "No figures yet" sentence', notes.nth(1)],
      ] as const) {
        const box = defined(await locator.boundingBox(), `${what} is drawn`);
        expect(box.y, `${width} px: ${what} is inside the card (top)`).toBeGreaterThanOrEqual(cardBox.y - 1);
        expect(box.y + box.height, `${width} px: ${what} is inside the card (bottom)`).toBeLessThanOrEqual(cardBox.y + cardBox.height + 1);
        expect(box.y + box.height, `${width} px: ${what} is inside the window and above the action bar`).toBeLessThanOrEqual(barBox.y + 1);
      }
    });
  }

  // TL-11 (DEF-216, C-05; ruling section 4 rules 2 and 3): a tree taller than the card scrolls inside it and the scroll reaches the end: the last line is fully inside with the card's own bottom padding (16 px) below it, nothing is cut.
  for (const width of [1_366, 1_024]) {
    test(`TL-11 (DEF-216, C-05): a tall tree scrolls inside the card to its end at ${width} px, the last sentence has its bottom padding and nothing is cut`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)');
      const { code, estimateId } = await assignedTask(page, testInfo);
      await withParts(page, estimateId, 11);
      await openedByTheLead(page, code);

      await page.setViewportSize({ width, height: 768 });
      await expect(addMainAssemblyButton(page)).toBeVisible();
      await page.locator('[data-review-columns]').evaluate((columns) => columns.scrollIntoView({ block: 'start' }));
      const reach = await reviewCard(page).evaluate((card) => {
        const fits = card.scrollHeight <= card.clientHeight;
        card.scrollTop = card.scrollHeight;
        const last = card.querySelector('p:last-of-type')?.getBoundingClientRect();
        const bottom = card.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(card).borderBottomWidth);
        return { fits, gap: last === undefined ? Number.NaN : bottom - last.bottom };
      });
      expect(reach.fits, `${width} px: twelve rows are taller than the card, which therefore scrolls`).toBe(false);
      expect(reach.gap, `${width} px: at the end of the scroll the last sentence is fully inside, with the card's bottom padding below it`).toBeGreaterThanOrEqual(15);
    });
  }

  // DEF-174 (AQP-540) slice 2 (ux-spec 0.41 LT-8): the Lead's editable block is the Engineer's form, so a surface treatment can be chosen, is saved on its own as the Engineer's is, and shows as chosen.
  test('DEF-174: a Lead chooses a surface treatment in the Engineer\'s list, it is saved, and the intro line and the list\'s hint are there', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');

    const inputs = page.locator('#row-inputs');
    await expect(inputs).toContainText('Every field is needed to Calculate. Enter 0 where a part needs nothing. Numbers allow up to 2 decimals.');
    await expect(inputs).toContainText('Choose every treatment this part needs. Choose none if it needs none.');
    await expect(inputs.getByText('Not entered')).toHaveCount(0);

    const trigger = inputs.getByRole('button', { name: /^Surface treatments/ });
    await expect(trigger).toContainText('None selected');
    await trigger.click();
    const list = page.getByRole('dialog', { name: 'Surface treatments' });
    await expect(list).toBeVisible();
    const saved = nextSave(page, 'AA');
    await list.getByRole('checkbox', { name: /Primer$/ }).click();
    expect(await saved).toBe(200);
    await page.keyboard.press('Escape');
    await expect(trigger).toContainText('1 selected: Primer');
    // The scan reads the page at its top. Playwright's click and its retries around the bottom action bar (C-06) leave the form scrolled so that fields lie partly under the top bar, and axe's target-size then counts the
    // brand link of the bar as their neighbour (CI run 49984992730, tablet). What is scanned is the page, not where a click left the scroll.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectNoAxeViolations(page);
  });

  // DEF-174 (AQP-540) slice 3a, LT-7 (ux-spec 0.41): the form block is the group "Parts and inputs" and is drawn as SCR-05 draws its form area: a card (border, radius, shadow, the card's padding) from 768 to 1023 px, and plain on a phone and from
  // 1024 px. With the card the Lead's block is laid out as the Engineer's form is, so the picture's box is the Engineer's too: 146 px below 768 px, 130 px from 768 px, 114 px from 1024 px (read from the control, as `estimate-picture.spec.ts` does).
  test('DEF-174: the form block is a card from 768 to 1023 px and plain below and above, and its picture box is the Engineer\'s', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    await openedByTheLead(page, code, '1.1');

    const width = page.viewportSize()?.width ?? 0;
    const framed = width >= 768 && width < 1024;
    const group = page.getByRole('group', { name: 'Parts and inputs' });
    await expect(group).toHaveAttribute('id', 'row-inputs');
    const look = await group.evaluate((element) => {
      const style = getComputedStyle(element);
      return { border: Number.parseFloat(style.borderTopWidth), padding: Number.parseFloat(style.paddingTop), radius: Number.parseFloat(style.borderTopLeftRadius), shadow: style.boxShadow };
    });
    expect(look.border > 0, `the group's border is ${String(look.border)} px at ${String(width)} px`).toBe(framed);
    expect(look.padding > 0, `the group's padding is ${String(look.padding)} px at ${String(width)} px`).toBe(framed);
    expect(look.radius > 0, `the group's radius is ${String(look.radius)} px at ${String(width)} px`).toBe(framed);
    expect(look.shadow !== 'none', `the group's shadow is ${look.shadow} at ${String(width)} px`).toBe(framed);

    const box = page.locator('#row-inputs [data-picture-zone][role="group"]');
    await expect(box).toBeVisible();
    const expected = width < 768 ? 146 : width < 1024 ? 130 : 114;
    const height = defined(await box.boundingBox()).height;
    expect(Math.abs(height - expected), `the picture box is ${String(height)} px at ${String(width)} px, the Engineer's is ${String(expected)}`).toBeLessThanOrEqual(3);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  // DEF-174 (AQP-540) slice 3a guard: the ENGINEER's parts tree on SCR-05 is unchanged (ux-spec 0.41: "one tree, two readers", the Engineer's tree is the reference). The first line of its rows moved to the component the Lead's rows share; this
  // measures the Engineer's own rows at the project's width and holds the numbers of the design that was there before: a row is as high as a control (44 px on a touch layout, 36 px with a mouse from 1024 px), the tile starts 4 px in from the
  // link's left edge, the number 8 px after the tile, the name 8 px after the number, the status icon ends 8 px before the link's right edge and is centred in the link. It passes on master as well as after the change.
  test('DEF-174: the Engineer\'s parts tree keeps its geometry: row height, tile, number, name and status icon in the same places', async ({ page, browser }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const { viewport, hasTouch } = testInfo.project.use;
    const engineerWindow = await browser.newContext({ baseURL: DEVELOPMENT_URL, ...(viewport === undefined || viewport === null ? {} : { viewport }), ...(hasTouch === undefined ? {} : { hasTouch }) });
    try {
      await useFreshAddress(engineerWindow);
      const engineerPage = await engineerWindow.newPage();
      await signInWithoutThePage(engineerPage, E2E_ENGINEER.email, E2E_PASSWORD);
      const response = await engineerPage.goto(`/estimates/${code}`);
      expect(response?.status()).toBe(200);
      if ((engineerPage.viewportSize()?.width ?? 1_000) <= 767) await engineerPage.getByRole('button', { name: /^Parts tree/ }).click();
      const links = reviewTree(engineerPage).getByRole('link');
      await expect(links).toHaveCount(3);
      await expect(links.first().locator('svg[data-completeness]')).toBeVisible();
      const fineWide = await engineerPage.evaluate(() => window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches);
      const geometry = await links.evaluateAll((elements) =>
        elements.map((link) => {
          const rect = (element: Element | null) => {
            if (element === null) return null;
            const box = element.getBoundingClientRect();
            return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, height: box.height };
          };
          return { link: rect(link), tile: rect(link.children[0] ?? null), number: rect(link.querySelector('[data-sl-no]')), name: rect(link.children[2] ?? null), icon: rect(link.querySelector('svg[data-completeness]')) };
        }),
      );
      expect(geometry).toHaveLength(3);
      for (const entry of geometry) {
        const [link, tile, number, name, icon] = [defined(entry.link), defined(entry.tile), defined(entry.number), defined(entry.name), defined(entry.icon)];
        expect(link.height, `a row is as high as a control (${fineWide ? '36' : '44'} px)`).toBeGreaterThanOrEqual(fineWide ? 35.5 : 43.5);
        expect(link.height, 'a row is not taller than a control plus its own padding').toBeLessThanOrEqual(fineWide ? 40 : 52);
        expect(Math.abs(tile.left - link.left - 4), 'the tile starts 4 px in').toBeLessThanOrEqual(1);
        expect(Math.abs(number.left - tile.right - 8), 'the number is 8 px after the tile').toBeLessThanOrEqual(1);
        expect(Math.abs(name.left - number.right - 8), 'the name is 8 px after the number').toBeLessThanOrEqual(1);
        expect(Math.abs(link.right - icon.right - 8), 'the status icon ends 8 px before the link\'s right edge').toBeLessThanOrEqual(1);
        expect(Math.abs((icon.top + icon.bottom) / 2 - (link.top + link.bottom) / 2), 'the status icon is centred in the row').toBeLessThanOrEqual(1);
      }
      const heights = geometry.map((entry) => defined(entry.link).height);
      expect(Math.max(...heights) - Math.min(...heights), 'every row is as high as the others').toBeLessThanOrEqual(1);
    } finally {
      await engineerWindow.close();
    }
  });

  // AQP-496 (DEF-138, DL-446; master's check of the read-only drop-downs, which was a step of the Lead's AC-1 case while that block was read-only: for a Lead it is editable now, so it runs on a block that still is read-only, an ignored estimate).
  test('AQP-496: in a read-only block a drop-down neither opens nor changes, by touch, mouse or keys, and nothing is sent', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 1);
    expect(await ignoreThroughTheApi(page, estimateId, 'Not taken forward, an invented reason.')).toBe(200);
    const response = await page.goto(`/estimates/${code}?row=1.1`);
    expect(response?.status()).toBe(200);
    const form = page.locator('#row-inputs form[data-part-form]');
    await expect(form).toBeVisible();
    const writes: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
    });
    // By touch (360 and 768) it is tapped; with a mouse (1366) it is clicked and then given Space, Enter, the arrows, Alt+Down and a typed letter. Each must leave the value, raise no change event and open no list.
    // QA's guard (AQP-491): a drop-down with one option has nothing to change to, so the "no change" checks would test nothing for it. Every drop-down gets every check (read-only, dashed, not open, no change event, nothing sent), and the guard is
    // an assertion on the set: at least one has two options or more, so the checks test something (QLT-806-11).
    const all = form.locator('select:not([disabled])');
    const total = await all.count();
    expect(total, 'drop-downs in the read-only inputs').toBeGreaterThan(0);
    let withTwoOptions = 0;
    for (let index = 0; index < total; index += 1) if ((await all.nth(index).locator('option').count()) >= 2) withTwoOptions += 1;
    expect(withTwoOptions, 'drop-downs with two options or more in the read-only inputs').toBeGreaterThan(0);
    await page.evaluate(() => document.addEventListener('change', () => document.documentElement.setAttribute('data-select-changed', ''), true));
    // The `:open` check below proves nothing in a browser that does not know the selector (it would pass silently), so the browser is asked first.
    expect(await page.evaluate(() => CSS.supports('selector(:open)')), 'the browser knows :open').toBe(true);
    const touch = (page.viewportSize()?.width ?? 0) < 1024;
    for (let index = 0; index < total; index += 1) {
      const select = all.nth(index);
      const kept = await select.inputValue();
      if (touch) {
        await select.tap();
      } else {
        await select.click();
        for (const key of [' ', 'Enter', 'ArrowDown', 'ArrowUp', 'Alt+ArrowDown', 'a']) await page.keyboard.press(key);
      }
      await expect(select).toHaveValue(kept);
      await expect(select).toHaveAttribute('aria-readonly', 'true');
      // AQP-491 (DEF-138): it is drawn as the read-only boxes beside it are, dashed, so it does not look editable.
      await expect(select).toHaveCSS('border-top-style', 'dashed');
      expect(await select.evaluate((element) => { try { return element.matches(':open'); } catch { return false; } }), 'the list is not open').toBe(false);
    }
    await expect(page.locator('html')).not.toHaveAttribute('data-select-changed', '');
    expect(writes).toEqual([]);
  });
});
