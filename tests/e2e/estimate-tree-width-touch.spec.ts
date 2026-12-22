import { expect, type Page, type TestInfo } from '@playwright/test';

import { E2E_ENGINEER } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import {
  calculateDeepEstimate,
  costLinkExceptionHolds,
  deepEstimate,
  expectToolbarsInside,
  expectTreeIntact,
  LONG_NAME,
  mostBreaksInAWord,
  near,
  openedByTheEngineer,
  readRows,
  readReviewFaces,
  rowOf,
  ROWS,
  showEngineerTree,
  showReviewTree,
  sidewaysScroll,
  treeBoxProblems,
  TEN_DIGITS,
  NINE_DIGITS,
  userIdOf,
  type DeepEstimate,
} from './support/deep-tree';
import { waitForForm } from './support/part-form';
import { columnReady } from './support/review-tree';
import { test } from './support/test';
import { column, DEFAULT_WIDTH, expectWidth, FORM_MINIMUM, handleOf, hitAreaOf, layout, MAXIMUM, MINIMUM, storageKey, store, stored, TOUCH_MINIMUM, widthButton } from './support/tree-width';

/**
 * AQP-650 (DL-819 F-1, DL-820 C3, C4, DL-821, DL-822; architect's route `tree-width-touch-min-route-2026-12-17.md`, tests E-1 to E-7; UX ruling Amendment 5, A5.12 to A5.19, A5.21; DEF-227): the least width of the parts tree
 * is 300 px on a touch screen from 1024 px and 248 px with a mouse (it was 240), the largest is 400 px for both; the handle, the Home key, the left arrow, the drag and the Narrow choice follow the floor of the pointer
 * they are used with; a stored number below the floor is shown as the floor and never rewritten. Both resizable trees (SCR-05, the Engineer's, and SCR-06, the Lead's) are read, at 1024 and 1366 px. The 300 px width is then read
 * for the deep rows (A5.13, C4), and the mouse minimum for the rows that DEF-227 names (A5.21). Every case sets its own widths, so it runs in the desktop project. All the checks of DEF-227 are strict (at most 1 px): none
 * is a recording. Every name is invented.
 */

/** One line to the run's output (the numbers the PR reports are read from it). */
const print = (text: string): void => { process.stdout.write(`${text}\n`); };

const OWN_WIDTH = 'the widths of this case are its own; it runs in the desktop project';
/** The least a window from 1024 px gives the workspace is 548 px (E-7): the floor never meets the ceiling. */
const WORKSPACE_FOR_FLOOR = TOUCH_MINIMUM + 16 + FORM_MINIMUM;

interface View {
  readonly name: 'SCR-05' | 'SCR-06';
  readonly ownerId: string;
  /** The workspace element whose content width is the room (the ceiling is that less the gap and the form). */
  readonly workspace: string;
  readonly open: (row?: string) => Promise<void>;
}

async function engineerView(page: Page, estimate: DeepEstimate): Promise<View> {
  return {
    name: 'SCR-05',
    ownerId: await userIdOf(E2E_ENGINEER.email),
    workspace: '#parts-tree-column',
    // The Engineer is signed in by the case (once); this loads the workspace again.
    open: async () => {
      const response = await page.goto(`/estimates/${estimate.code}`);
      expect(response?.status()).toBe(200);
      await waitForForm(page, 'MAIN_ASSEMBLY');
      await expect(handleOf(page)).toBeVisible();
    },
  };
}

function leadView(page: Page, estimate: DeepEstimate): View {
  return {
    name: 'SCR-06',
    ownerId: estimate.lead.id,
    workspace: '[data-review-columns]',
    open: async (row) => {
      const response = await page.goto(`/estimates/${estimate.code}${row === undefined ? '' : `?row=${row}`}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
      await columnReady(page);
      await expect(handleOf(page)).toBeVisible();
    },
  };
}

/** Stores a width, loads the page again so the tree reads it, and waits for the handle. */
async function loadWith(page: Page, view: View, value: string | null, row?: string): Promise<void> {
  // The page must be on the portal's own address to reach its storage: load it once if it is not on the estimate yet.
  if (!page.url().includes('/estimates/')) await view.open(row);
  await page.evaluate((key) => window.localStorage.removeItem(key), storageKey(view.ownerId));
  if (value !== null) await store(page, storageKey(view.ownerId), value);
  await view.open(row);
}

const readStored = (page: Page, view: View): Promise<string | null> => stored(page, view.ownerId);

/** The handle's four numbers: what it says it is, and what the column is (they are one number, A5.16). */
async function expectHandle(page: Page, min: number, shown: number, where: string): Promise<void> {
  await expectWidth(page, shown);
  await expect(handleOf(page), `${where}: aria-valuemin`).toHaveAttribute('aria-valuemin', String(min));
  await expect(handleOf(page), `${where}: aria-valuemax`).toHaveAttribute('aria-valuemax', String(MAXIMUM));
}

/** E-7 (A5.16 (3)): the workspace's content width, printed for the PR, and the room it leaves the form beside a tree at the floor. */
async function expectRoomForTheFloor(page: Page, view: View, width: number): Promise<void> {
  // Read with the tree at the floor (a stored 300), not at whatever the case before it left: the form has the most room there, so it is read at the one width the ruling names (A5.16 (3)).
  await loadWith(page, view, '300');
  const workspace = await page.locator(view.workspace).evaluate((element) => (element.id === 'parts-tree-column' ? (element.parentElement ?? element) : element).getBoundingClientRect().width);
  const room = await layout(page);
  print(`[E-7] ${view.name} at ${width} px: workspace ${workspace.toFixed(1)} px, tree ${room.tree.toFixed(1)} px, form ${room.form.toFixed(1)} px (the floor needs ${WORKSPACE_FOR_FLOOR} px)`);
  expect(workspace, `${view.name} at ${width} px: the workspace leaves room for a floor of 300 px, the gap and the form`).toBeGreaterThanOrEqual(WORKSPACE_FOR_FLOOR);
  expect(room.form, `${view.name} at ${width} px: the form beside a tree of ${room.tree.toFixed(0)} px`).toBeGreaterThanOrEqual(FORM_MINIMUM - 1);
}

/** The whole of F-1 with a finger, on one tree (E-1 to E-5, E-7), at 1024 and 1366 px. */
async function touchFloor(page: Page, view: View): Promise<void> {
  for (const width of [1_024, 1_366]) {
    await page.setViewportSize({ width, height: 768 });
    // E-1: 299 shows 300, 300 shows 300, 301 shows 301, a stored 240 shows 300 (and stays 240 in storage), 400 shows 400. At 1366 px the two that matter.
    const cases = width === 1_024 ? [['299', 300], ['300', 300], ['301', 301], ['240', 300], ['400', 400]] as const : ([['240', 300], ['299', 300]] as const);
    for (const [value, shown] of cases) {
      await loadWith(page, view, value);
      const where = `${view.name} at ${width} px with a finger, stored ${value}`;
      // E-2: the handle's own numbers are the floor's, never under 300.
      await expectHandle(page, TOUCH_MINIMUM, shown, where);
      expect(await readStored(page, view), `${where}: looking rewrites nothing`).toBe(value);
      await expect(handleOf(page), `${where}: aria-valuetext`).toHaveAttribute('aria-valuetext', `Parts tree ${shown} pixels wide`);
    }
    await expectRoomForTheFloor(page, view, width);
  }

  await page.setViewportSize({ width: 1_024, height: 768 });
  // E-3: Home and Left at the floor with a stored 240 change nothing and store nothing; Home from 320 gives 300 and stores it.
  await loadWith(page, view, '240');
  await handleOf(page).focus();
  await page.keyboard.press('Home');
  await expectHandle(page, TOUCH_MINIMUM, 300, 'Home with a stored 240');
  expect(await readStored(page, view), 'Home at the floor stores nothing').toBe('240');
  await page.keyboard.press('ArrowLeft');
  await expectHandle(page, TOUCH_MINIMUM, 300, 'Left at the floor');
  expect(await readStored(page, view), 'Left at the floor stores nothing').toBe('240');
  await page.keyboard.press('ArrowRight');
  await expectWidth(page, 316);
  expect(await readStored(page, view), 'Right is a change and is stored').toBe('316');
  await loadWith(page, view, '320');
  await handleOf(page).focus();
  await page.keyboard.press('Home');
  await expectWidth(page, 300);
  expect(await readStored(page, view), 'Home from 320 stores 300').toBe('300');

  // E-4: a drag far to the left stops at 300, and Escape during a drag goes back to where it began.
  // Every write to the width's key (setItem and removeItem) is counted from the page's start, by a wrapper that every later load of the page gets; the count is read after Escape and the button going up.
  await page.addInitScript((watched) => {
    const writes: string[] = [];
    (window as typeof window & { __treeWidthWrites?: string[] }).__treeWidthWrites = writes;
    const { setItem, removeItem } = Storage.prototype;
    Storage.prototype.setItem = function (this: Storage, name: string, value: string): void {
      if (name === watched) writes.push('setItem');
      setItem.call(this, name, value);
    };
    Storage.prototype.removeItem = function (this: Storage, name: string): void {
      if (name === watched) writes.push('removeItem');
      removeItem.call(this, name);
    };
  }, storageKey(view.ownerId));
  await loadWith(page, view, '320');
  // The press is on the hit area, in its first 200 px (the column is taller than the window, so its middle is below the fold), as the one drag of estimate-tree-width.spec.ts does.
  await hitAreaOf(page).hover();
  const box = defined(await hitAreaOf(page).boundingBox());
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(box.height / 2, 200);
  // The count starts here, so the page's own writes while it loaded are not part of it.
  await page.evaluate(() => { (window as typeof window & { __treeWidthWrites?: string[] }).__treeWidthWrites?.splice(0); });
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= 8; step += 1) await page.mouse.move(x - step * 20, y);
  await expect.poll(async () => Math.round(await column(page).evaluate((element) => element.getBoundingClientRect().width)), { message: 'a drag far to the left stops at 300' }).toBe(300);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expectWidth(page, 320);
  // Escape ends the drag where it began and stores nothing: the number in storage is the 320 the case put there, not 300 (the drag's own end) and not removed.
  expect(await readStored(page, view), 'Escape stored nothing: the stored width is still the 320 it began with').toBe('320');
  // And nothing was written at all (not a write of 320 over 320, not a remove and a set): the drag, Escape and the button going up made no call on the key.
  expect(await page.evaluate(() => (window as typeof window & { __treeWidthWrites?: string[] }).__treeWidthWrites ?? null), 'no setItem or removeItem on the width key after Escape and the button going up').toEqual([]);

  // E-5: "Narrow (300 px)", chosen, gives 300, stores it and says so; it is the checked one when the stored 240 shows 300.
  await loadWith(page, view, '240');
  await widthButton(page).click();
  const group = page.getByRole('radiogroup', { name: 'Tree width' });
  await expect(group.getByRole('radio', { name: 'Narrow (300 px)' }), 'Narrow is checked when the shown width is 300').toBeChecked();
  await group.getByRole('radio', { name: 'Standard (320 px)' }).click();
  await expectWidth(page, DEFAULT_WIDTH);
  await group.getByRole('radio', { name: 'Narrow (300 px)' }).click();
  await expectWidth(page, 300);
  expect(await readStored(page, view), 'Narrow stores 300').toBe('300');
  await expect(page.getByRole('status').filter({ hasText: 'Parts tree width' })).toHaveText('Parts tree width: narrow, 300 pixels.');
}

function defined<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('a value that should be there is not');
  return value;
}

test.describe('the touch floor of the tree width, 300 px (F-1)', () => {
  test.use({ hasTouch: true });

  test('E-1 to E-5, E-7, A5.13 (SCR-05, Draft): with a finger from 1024 px the least width is 300, in the handle, the keys, the drag and Narrow; at 300 px the deep rows and the toolbars fit', async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1_024, height: 768 });
    const estimate = await deepEstimate(page, testInfo);
    await openedByTheEngineer(page, estimate);
    const view = await engineerView(page, estimate);
    await touchFloor(page, view);

    // A5.13 at 300 px (SCR-05): the name column of level 3 and 4, the lines of the two names, the toolbar of a level-3 and a level-4 Part inside its row, nothing scrolls sideways.
    await page.setViewportSize({ width: 1_024, height: 768 });
    await loadWith(page, view, '300');
    const rows = await readRows(await showEngineerTree(page));
    // DL-852 (b1), (b2): the name column is the name's content box (its box less its own padding: A5.26 gives the Engineer's name a 26 px right padding for the status icon, so the box alone is not the column), 63.0 and 44.0 px
    // (A5.23), with the box (89.0 and 70.0 px, +/-1) and the 26 px padding asserted beside it.
    for (const [slNo, column, box] of [[ROWS.level3.usual, 63.0, 89.0], [ROWS.level4.usual, 44.0, 70.0]] as const) {
      const name = rowOf(rows, slNo).name;
      expect(near(name.column, column), `the name column at ${slNo} is ${name.column.toFixed(1)} px (its box ${name.width.toFixed(1)} px less its padding), the ruling says ${column} px (A5.23)`).toBe(true);
      expect(near(name.width, box, 1), `the name's box at ${slNo} is ${name.width.toFixed(1)} px, ${box} px (+/-1)`).toBe(true);
      expect(name.paddingRight, `the name's right padding at ${slNo} is the status icon's room, 26 px (A5.26)`).toBe(26);
    }
    for (const slNo of ['1.1.3', '1.1.1.2']) expect(rowOf(rows, slNo).name.lines.length, `"Invented text" at ${slNo} takes at most two lines (${rowOf(rows, slNo).name.lines.join(' / ')})`).toBeLessThanOrEqual(2);
    expect(rowOf(rows, '1.1.4').name.lines.length, 'the 28-character name at level 3 takes at most 3 lines at 300 px (A5.18)').toBeLessThanOrEqual(3);
    expect(rowOf(rows, '1.1.1.3').name.lines.length, 'the 28-character name at level 4 takes at most 5 lines at 300 px (A5.18)').toBeLessThanOrEqual(5);
    for (const slNo of ['1.1.4', '1.1.1.3']) expect(mostBreaksInAWord(rowOf(rows, slNo).name.lines, LONG_NAME), `no word of the long name is broken twice at ${slNo}`).toBeLessThanOrEqual(1);
    await expectToolbarsInside(page, { width: 1_024, height: 768, mouse: false }, 'M');
    await expectTreeIntact(page, 'SCR-05 at 300 px');
  });

  test('E-1 to E-5, E-7, A5.13, C4 (SCR-06): the same floor on the Lead\'s tree; at 300 px the figures fit or hang by the ruling, and the open (semibold) row at level 4 takes at most two lines', async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1_024, height: 768 });
    const estimate = await deepEstimate(page, testInfo);
    await calculateDeepEstimate(page, estimate);
    const view = leadView(page, estimate);
    await touchFloor(page, view);

    // A5.13 and C4: 300 px, the row 1.1.1.2 ("Invented text", level 4, a nine-digit figure) open.
    await page.setViewportSize({ width: 1_024, height: 768 });
    await loadWith(page, view, '300', ROWS.level4.usual);
    const rows = await readRows(await showReviewTree(page));
    const open = rowOf(rows, ROWS.level4.usual);
    expect(open.selected, 'row 1.1.1.2 is the open row').toBe(true);
    expect(open.name.lines.length, `C4: the open (semibold) "Invented text" at level 4 takes ${open.name.lines.length} lines (${open.name.lines.join(' / ')}), at most 2`).toBeLessThanOrEqual(2);
    expect(mostBreaksInAWord(open.name.lines, 'Invented text'), 'no word of the open row is broken twice').toBeLessThanOrEqual(1);
    // DL-854 (2a): the name column is read as its content box (the box less its computed left and right padding), at the values A5.23 gives; these rows are not wrapped at a finger's 300 px, so their padding-right is 0 (a wrapped Lead's row has 26 or 50 px, A5.29), and a difference here is a moved row.
    for (const [slNo, expected] of [[ROWS.level3.usual, 63.0], [ROWS.level4.short, 44.0]] as const) {
      const name = rowOf(rows, slNo).name;
      expect(name.paddingRight, `row ${slNo}: the name's padding-right is ${name.paddingRight} px, 0 on a row that has not wrapped (A5.29)`).toBe(0);
      expect(near(name.column, expected), `row ${slNo}: the name column (content box) is ${name.column.toFixed(1)} px, the ruling says ${expected.toFixed(1)} px (A5.23)`).toBe(true);
    }
    expect(rowOf(rows, '1.1.4').name.lines.length, 'the 28-character name at level 3, at most 3 lines').toBeLessThanOrEqual(3);
    expect(rowOf(rows, '1.1.1.3').name.lines.length, 'the 28-character name at level 4, at most 5 lines').toBeLessThanOrEqual(5);
    // The figures (A5.13): the usual one fits at level 3 and hangs 5.0 at level 4; the ten-digit one fits at level 3 (3.0 px spare) and hangs 16.0 at level 4 (A5.24, DL-826 (1), CI's whole-pixel figures at 12 px: 75.0 and 86.0 px against rooms of 89.0 and 70.0); the count is one line and 47.0 px.
    for (const [slNo, expected] of [[ROWS.level3.usual, 0], [ROWS.level4.usual, 5.0], [ROWS.level3.ten, 0], [ROWS.level4.ten, 16.0]] as const) {
      const row = rowOf(rows, slNo);
      const text = row.figure?.text ?? '';
      expect(TEN_DIGITS.test(text) || NINE_DIGITS.test(text), `row ${slNo} holds a figure of nine or ten digits (${text})`).toBe(true);
      const hang = Math.max(0, (row.line1?.left ?? 0) - (row.figure?.left ?? 0));
      expect(near(hang, expected), `row ${slNo}: the figure ${text} hangs ${hang.toFixed(1)} px left, the ruling says ${expected} px`).toBe(true);
      expect(row.figure?.left ?? -1, `row ${slNo}: the figure stays inside the row`).toBeGreaterThanOrEqual(row.linkLeft - 1);
      expect(row.count?.lines, `row ${slNo}: the count is on one line`).toBe(1);
      expect(near((row.count?.right ?? 0) - (row.count?.left ?? 0), 47.0, 1), `row ${slNo}: the count is ${((row.count?.right ?? 0) - (row.count?.left ?? 0)).toFixed(1)} px wide, the ruling says 47.0 px (A5.24)`).toBe(true);
    }
    await expectTreeIntact(page, 'SCR-06 at 300 px');
  });
});

test('E-6, DEF-227 (b): with a mouse the least width is 248 px (a stored 240 to 247 shows 248 and is not rewritten), Home, Left and Narrow are the mouse\'s, and at 248 and 256 px nothing scrolls sideways or is cut, on both trees', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_366, height: 768 });
  const estimate = await deepEstimate(page, testInfo);
  await calculateDeepEstimate(page, estimate);

  const engineer = await engineerView(page, estimate);
  await signInAs(page, E2E_ENGINEER);
  const lead = leadView(page, estimate);
  for (const view of [lead, engineer]) {
    if (view === lead) await signInAs(page, estimate.lead);
    else await signInAs(page, E2E_ENGINEER);
    for (const width of [1_024, 1_366]) {
      await page.setViewportSize({ width, height: 768 });
      // A5.15, DL-822, UX-AC-15.8 (c): 247 and 240 show 248, 248 shows 248, 249 shows 249; clearing gives 320. The stored number is never rewritten. A stored number under 240 or over 400 is OQ-15.8-a (open): it is not asserted here.
      const cases = width === 1_024 ? ([['240', MINIMUM], ['247', MINIMUM], ['248', MINIMUM], ['249', 249]] as const) : ([['240', MINIMUM]] as const);
      for (const [value, shown] of cases) {
        await loadWith(page, view, value);
        await expectHandle(page, MINIMUM, shown, `${view.name} at ${width} px with a mouse, stored ${value}`);
        expect(await readStored(page, view), `stored ${value} is not rewritten by looking`).toBe(value);
      }
      await loadWith(page, view, null);
      await expectHandle(page, MINIMUM, DEFAULT_WIDTH, `${view.name} at ${width} px, nothing stored`);
    }
    // Home and Left with a mouse are 248; a stored 240 is not rewritten by either; Narrow is 256 and says so.
    await page.setViewportSize({ width: 1_024, height: 768 });
    await loadWith(page, view, '240');
    await handleOf(page).focus();
    await page.keyboard.press('Home');
    await expectHandle(page, MINIMUM, MINIMUM, `${view.name}: Home with a mouse`);
    await page.keyboard.press('ArrowLeft');
    await expectWidth(page, MINIMUM);
    await widthButton(page).click();
    const group = page.getByRole('radiogroup', { name: 'Tree width' });
    await expect(group.getByRole('radio', { name: 'Narrow (256 px)' })).toBeVisible();
    await group.getByRole('radio', { name: 'Narrow (256 px)' }).click();
    await expectWidth(page, 256);
    await expect(page.getByRole('status').filter({ hasText: 'Parts tree width' })).toHaveText('Parts tree width: narrow, 256 pixels.');
    await expectRoomForTheMouse(page, view, view === lead);
  }

});

test('DEF-227 (a), A5.21, DL-822: with a mouse at 248, 256, 280 and 290 px the count-only rows at level 3 and 4 and the ten-digit figure at level 4 are inside their rows, strictly, and nothing of the Lead\'s tree is cut', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_366, height: 768 });
  const estimate = await deepEstimate(page, testInfo);
  await calculateDeepEstimate(page, estimate);
  const lead = leadView(page, estimate);
  // DEF-227 (A5.21, DL-822): the Lead's tree at 248, 256, 280 and 290 px with a mouse, level 3 and level 4 (A5.23 and A5.24 moved the one-line point of level 4 from 286.5 to 285.0 px, so 286 and 287 would be 1.0 px from it: 280 and 290 are 5.0 px either side). Every check is strict, and the readings are printed.
  await signInAs(page, estimate.lead);
  await page.setViewportSize({ width: 1_366, height: 768 });
  for (const value of ['248', '256', '280', '290']) {
    await loadWith(page, lead, value);
    // N-2 (DEF-231 audit): the width the case names is the width the page has, so the line terms below cannot be met by the first paint's 320 px.
    await expectWidth(page, Number(value));
    const nav = await showReviewTree(page);
    const rows = await readRows(nav);
    const faces = await readReviewFaces(nav);
    const scrolls = await sidewaysScroll(page);
    const card = await page.locator('[data-review-tree]').evaluate((element) => element.scrollWidth - element.clientWidth);
    print(`[DEF-227] with a mouse at ${value} px: card scrollWidth - clientWidth = ${card}, page = ${scrolls['page']}, all = ${JSON.stringify(scrolls)}`);
    print(`[DEF-227] SCR-06 with a mouse at ${value} px: boxes cut or wider than themselves = ${JSON.stringify(await treeBoxProblems(page))}`);
    await expectTreeIntact(page, `SCR-06 at ${value} px with a mouse`, costLinkExceptionHolds(Number(value), true));

    // (a): the count-only row at level 4 (1.1.1.4) and level 3 (1.1.1): the count is inside its row; where it does not fit it hangs left and its right edge is the room's right edge.
    const levelFour = rowOf(rows, ROWS.level4Assembly);
    const levelThree = rowOf(rows, ROWS.level3Assembly);
    // F-2 (A5.29, DL-850 (6) b): a plain row wraps below 112 + 14 x level, so level 3 is wrapped at 248 and 256 px (T under 270) and level 4 at all four widths (T under 305).
    for (const [row, room, wrapsBelow] of [[levelFour, Number(value) - 238.0, 305], [levelThree, Number(value) - 203.0, 270]] as const) {
      expect(row.count, `${row.slNo} has a count and no figure`).not.toBeNull();
      expect(row.figure, `${row.slNo} has no figure`).toBeNull();
      const count = defined(row.count);
      const line = defined(row.line1);
      const face = defined(faces.find((candidate) => candidate.slNo === row.slNo));
      const wrapped = face.name.top >= face.tile.bottom - 1;
      print(`[DEF-227] SCR-06 with a mouse at ${value} px: row ${row.slNo} (level ${row.level}) ${wrapped ? 'wrapped' : 'on one line'}, the count is ${count.lines} line, at +${(count.left - face.link.left).toFixed(1)} px, ends ${(face.link.right - count.right).toFixed(1)} px inside the link`);
      expect(wrapped, `${row.slNo} at ${value} px is ${Number(value) < wrapsBelow ? 'wrapped' : 'on one line'} (a plain row of level ${row.level} wraps below a tree of ${wrapsBelow} px)`).toBe(Number(value) < wrapsBelow);
      expect(count.left, `${row.slNo} at ${value} px: the count's left edge is inside the row (limit: the link's left edge)`).toBeGreaterThanOrEqual(row.linkLeft - 1);
      expect(count.right, `${row.slNo} at ${value} px: the count ends inside its row`).toBeLessThanOrEqual(line.right - 8 + 1);
      if (wrapped) {
        // C12 (F2-5): in a wrapped row the count starts at the link's left edge + 4 (+/-1) and ends at most at the link's right edge - 8 (+1).
        expect(near(count.left, face.link.left + 4, 1), `${row.slNo} at ${value} px: the count starts at ${count.left.toFixed(1)} px, the link's left edge + 4 is ${(face.link.left + 4).toFixed(1)} px`).toBe(true);
        expect(count.right, `${row.slNo} at ${value} px: the count ends at ${count.right.toFixed(1)} px, at most the link's right edge - 8 (${(face.link.right - 8).toFixed(1)} px, +1)`).toBeLessThanOrEqual(face.link.right - 8 + 1);
      } else if (room < 24) {
        expect(near(count.right, line.right - 8, 1), `${row.slNo} at ${value} px: the count ends at the room's right edge (${(line.right - 8).toFixed(1)} px), it ends at ${count.right.toFixed(1)} px`).toBe(true);
      }
    }
    // A5.29.6 and DL-850 (6) b: the count is on one line at every one of the four widths (it was two lines at level 3 under 250 px and at level 4 under 285 px, in the room of the unwrapped row; the wrapped row's room is R - 12).
    expect(levelThree.count?.lines, `the count at level 3 at ${value} px`).toBe(1);
    expect(levelFour.count?.lines, `the count at level 4 at ${value} px`).toBe(1);

    // (b): the ten-digit figure at level 4 stays within the link's left edge, with 1 px (DL-822): at 248 px it has 7.0 px to spare by arithmetic (A5.23, A5.24, DL-826; it was 2.2 before CI measured the figure at 96.0 px; 2.2 in the fractional advances of the earlier readings). If CI reads it past that, this is not to be loosened: the case stops and goes to master.
    const ten = rowOf(rows, ROWS.level4.ten);
    expect(TEN_DIGITS.test(ten.figure?.text ?? ''), 'row 1.1.1.1 holds a figure of ten digits').toBe(true);
    expect(ten.figure?.left ?? -1, `the ten-digit figure at level 4 at ${value} px starts at ${ten.figure?.left.toFixed(1)} px, the link's left edge is ${ten.linkLeft.toFixed(1)} px`).toBeGreaterThanOrEqual(ten.linkLeft - 1);
    const nine = rowOf(rows, ROWS.level4.usual);
    expect(nine.figure?.left ?? -1, `the nine-digit figure at level 4 at ${value} px stays inside the row`).toBeGreaterThanOrEqual(nine.linkLeft - 1);
  }
});

/** The Engineer's and the Lead's card with a mouse at 248 and 256 px: nothing scrolls sideways (DEF-227 T1), the numbers printed. */
async function expectRoomForTheMouse(page: Page, view: View, lead: boolean): Promise<void> {
  for (const value of ['248', '256']) {
    await loadWith(page, view, value);
    // N-1 (DEF-231 audit): the width the case names is the width the page has, so the terms below are not met by the first paint's 320 px.
    await expectWidth(page, Number(value));
    const scrolls = await sidewaysScroll(page);
    // The Engineer's tree has no exception (A5.26): its page and its body read 0 at 248 and 256 px.
    if (!lead) {
      expect(scrolls['page'], `${view.name} at ${value} px with a mouse: the page scrolls sideways by ${scrolls['page']} px`).toBe(0);
      expect(scrolls['body'], `${view.name} at ${value} px with a mouse: the body scrolls sideways by ${scrolls['body']} px`).toBe(0);
    }
    print(`[DEF-227] ${view.name} with a mouse at ${value} px: ${JSON.stringify(scrolls)}, boxes cut or wider than themselves = ${JSON.stringify(await treeBoxProblems(page))}`);
    // DL-825 (5), DL-827, DEF-224 (the DL's decision of 18 Dec, first update): the Lead's tree with a mouse at 248 to 320 px has that exception; the Engineer's tree has none of it. The icon of the Engineer's row has no exception (DEF-228, A5.26): it is 0 px past the row at every width.
    await expectTreeIntact(page, `${view.name} at ${value} px with a mouse`, costLinkExceptionHolds(Number(value), lead));
  }
}
