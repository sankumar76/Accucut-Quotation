import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { E2E_ENGINEER } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import {
  addBlankParts,
  BLANK_PARTS,
  deepEstimate,
  mostBreaksInAWord,
  near,
  readRowFaces,
  readRows,
  ROWS,
  SHORT_NAME,
  sidewaysScroll,
  treeBoxProblems,
  userIdOf,
  type RowFace,
  type RowReading,
} from './support/deep-tree';
import { waitUntilHydrated } from './support/design-system';
import { isPhone, showTree, tree, waitForForm } from './support/part-form';
import { columnWidth, storageKey, store } from './support/tree-width';
import { test } from './support/test';

/**
 * F-1 and F-1d (UX ruling `scr06-tree-look-2026-12-16.md` A5.28, DL-838, DL-843 conditions C1 to C6; DEF-229): the Engineer's row (SCR-05) WRAPS on phones (below 768 px) and with a finger (from 1024 px) by the same law as with a mouse
 * (A5.26, A5.27): if the name cannot have 36 px on the line of the tile and the number, the name and the status icon (and the triangle) go together to a second line. The looks are the 320 x 640 and 360 x 800 phones (the drawer)
 * and 1024 x 768 and 1366 x 768 with a finger at a stored tree width of 300, 310, 320, 330, 360 and 400 px. The rows are the fixture's own: the Main Assembly and its Sub-Assembly (levels 1 and 2) and the three blank Parts
 * of `addBlankParts` (levels 3, 4 and 5, "Invented text", numbers "1.1.6", "1.1.1.5" and "1.1.1.4.1"), read twice: plain, and then flagged after a blocked Calculate, which puts the triangle after the status icon of each of the three.
 *
 * Every cell asserts, with no exception (DEF-229's is the mouse's alone): both marks inside the name's vertical span, their centres within 2 px and the triangle after the icon; the name's box inside the link (right at most the
 * link's right edge less 8, +1; left at least the link's left edge plus 4, -1); the page and the body 0, the nav and every ancestor `li` at most 1 and no box of the tree cut or wider than itself; a name column of at least 34 px and
 * no word in more than two line boxes; and the link's height as the lines and the state make it. The box, the column and the link's height are the ruling's, +/-2 for a row the rule changes and +/-1 for one it does not (C2), the
 * lines EQUAL (C1). At the edge cells (the law within about 5 px, so either state meets every term) the state is not asserted, only the terms and a cap on the link's height (C4). The preconditions are asserted (C6): the
 * stored width is applied (or the drawer is open and still) and every row the cell reads was found, plain and flagged. Each cell prints a line, `[F-1] ...`, so CI gives the measured values. Every name is invented.
 */

const OWN_WIDTH = 'the widths of this case are its own; it runs in the desktop project';
const print = (text: string): void => { process.stdout.write(`${text}\n`); };

/** The fixture's rows by level: the Main Assembly, its Sub-Assembly, and the three blank Parts. */
const SL_NOS = ['1', ROWS.level2, BLANK_PARTS.level3, BLANK_PARTS.level4, BLANK_PARTS.level5] as const;
type Level = 1 | 2 | 3 | 4 | 5;
const LEVELS: ReadonlyArray<Level> = [1, 2, 3, 4, 5];
/** The fixture: the eleven rows of `deepEstimate` and the three blank Parts. */
const ROW_COUNT = 14;
/** The name's text column is never under 36 px (+/-2); a word is in at most two line boxes (broken once). */
const COLUMN_LEAST = 34;

/**
 * What a cell is asserted against. `null` is "not asserted". `wrapped`: the state (null at an edge cell). `linkAtMost`: the cap at an edge cell (C4). `tolerance`: +/-1 for a row the rule does not change (C2), +/-2 for one it
 * does (and for the flagged rows' modelled heights, DL-843 (5)).
 */
interface Want {
  readonly wrapped: boolean | null;
  readonly box: number | null;
  readonly column: number | null;
  readonly lines: number | null;
  readonly link: number | null;
  readonly linkAtMost: number | null;
  readonly tolerance: number;
}
/** A row the rule does not change: one line, as master draws it today (C2). */
const today = (box: number, column: number, lines: number | null, link: number | null): Want => ({ wrapped: false, box, column, lines, link, linkAtMost: null, tolerance: 1 });
/** A row the rule changes: the name and the icon on a second line of their own. */
const wrapped = (box: number, column: number, lines: number, link: number): Want => ({ wrapped: true, box, column, lines, link, linkAtMost: null, tolerance: 2 });
/** An edge cell: the law is within a few px, so either state meets every term; only the terms and the cap on the link's height are asserted. */
const edge = (linkAtMost: number): Want => ({ wrapped: null, box: null, column: null, lines: null, link: null, linkAtMost, tolerance: 2 });

type Cells = Readonly<Partial<Record<Level, Want>>>;

/**
 * The phones (A5.28.2, A5.28.3, A5.28.4, set C): the link is 180.6 px (320 px, the drawer is 88vw) or 187 px (360 px) at every level from 2, and 25 px more at level 1; a row's box is the link less 12 (padding), 40 (the tile, the
 * status icon's room and the gaps) and the number (7 px a character); the plain column is the box less 26 (the icon's room), the flagged column the box less 50. The levels 1 to 4 plain are the ruling's A5.8 readings
 * (A5.23), level 5 at 360 is "as today". The lines of "Invented text" are 2 for every column from 43.6 to 74 px (the readings of A5.8 and of F-1).
 */
const PHONES = {
  320: {
    plain: { 1: today(146.6, 120.6, null, null), 2: today(107.6, 81.6, null, null), 3: today(93.6, 67.6, 2, 52), 4: today(79.6, 53.6, 2, 52), 5: edge(76) } satisfies Cells,
    flagged: { 3: today(93.6, 43.6, 2, 52), 4: wrapped(168.6, 118.6, 1, 58), 5: wrapped(168.6, 118.6, 1, 58) } satisfies Cells,
    height: 640,
  },
  360: {
    plain: { 1: today(153, 127, null, null), 2: today(114, 88, null, null), 3: today(100, 74, 2, 52), 4: today(86, 60, 2, 52), 5: today(72, 46, 2, 52) } satisfies Cells,
    flagged: { 3: today(100, 50, 2, 52), 4: edge(76), 5: wrapped(175, 125, 1, 58) } satisfies Cells,
    height: 800,
  },
} as const;

/**
 * With a finger from 1024 px (A5.28.2): the link is T - 94, T - 119, T - 124, T - 129 and T - 134 at levels 1 to 5, so a row's box (the link less 12, 40 and the number) is T less these offsets, and the plain column is the box less 26.
 * Level 5 plain (F-1d): T = 300 wraps (box 154, column 128, one line, 52), T = 310 is an edge (the law is 1 px away), T = 320 and wider as today (320: column 45, 2 lines, r). The lines are those the readings fix by the column:
 * 12 px type has 2 lines from 38 to 69 px and 1 from 80 px; the two columns in between (73 px at level 3, T = 310, and 74 px at level 4, T = 330) are not pinned, and print.
 */
const FINGER_BOX_LESS = [153, 192, 211, 230, 249] as const;
const FINGER_LINES: Readonly<Record<3 | 4 | 5, Readonly<Record<number, number | null>>>> = {
  3: { 300: 2, 310: null, 320: 1, 330: 1, 360: 1, 400: 1 },
  4: { 300: 2, 310: 2, 320: 2, 330: null, 360: 1, 400: 1 },
  5: { 320: 2, 360: 1, 400: 1 },
};
const FINGER_WIDTHS = [300, 310, 320, 330, 360, 400] as const;
type FingerWidth = (typeof FINGER_WIDTHS)[number];

function fingerPlain(value: FingerWidth): Cells {
  const box = (level: Level): number => value - (FINGER_BOX_LESS[level - 1] ?? 0);
  const cell = (level: 3 | 4 | 5): Want => today(box(level), box(level) - 26, FINGER_LINES[level][value] ?? null, 44);
  return {
    1: today(box(1), box(1) - 26, null, null),
    2: today(box(2), box(2) - 26, null, null),
    3: cell(3),
    4: cell(4),
    5: value === 300 ? wrapped(154, 128, 1, 52) : value === 310 ? edge(58) : cell(5),
  };
}

/** The flagged rows with a finger (A5.28.3 as DL-843 C3 corrects it): box, column, lines, link. */
const FINGER_FLAGGED: Readonly<Record<FingerWidth, Cells>> = {
  300: { 3: edge(54), 4: wrapped(159, 109, 1, 52), 5: wrapped(154, 104, 1, 52) },
  310: { 3: today(99, 49, 2, 44), 4: wrapped(169, 119, 1, 52), 5: wrapped(164, 114, 1, 52) },
  320: { 3: today(109, 59, 2, 44), 4: edge(54), 5: wrapped(174, 124, 1, 52) },
  330: { 3: today(119, 69, 2, 44), 4: today(100, 50, 2, 44), 5: wrapped(184, 134, 1, 52) },
  360: { 3: today(149, 99, 1, 44), 4: today(130, 80, 1, 44), 5: today(111, 61, 2, 44) },
  400: { 3: today(189, 139, 1, 44), 4: today(170, 120, 1, 44), 5: today(151, 101, 1, 44) },
};

/** A press on Calculate is the request the button sends. */
const isCalculate = (response: Response): boolean => response.request().method() === 'POST' && /\/api\/v1\/estimates\/[^/]+\/calculate$/.test(new URL(response.url()).pathname);

/** Waits until a box has stopped moving (a drawer slides in), so what is read is the open drawer's place. */
async function settled(locator: Locator): Promise<void> {
  let last = '';
  await expect
    .poll(async () => {
      const now = JSON.stringify(await locator.boundingBox());
      const same = now === last;
      last = now;
      return same;
    }, { message: 'the box has stopped moving', intervals: [100], timeout: 10_000 })
    .toBe(true);
}

/** The tree is on screen with its rows: a phone's drawer is opened and waited out (C6), the card from 1024 px is there. */
async function openTree(page: Page): Promise<Locator> {
  await showTree(page);
  if (isPhone(page)) {
    await expect(page.getByRole('dialog')).toBeVisible();
    await settled(page.getByRole('dialog'));
  }
  const nav = tree(page);
  await expect(nav.locator('li[data-part-row]'), 'every row of the fixture is in the tree').toHaveCount(ROW_COUNT);
  return nav;
}

/** The Engineer opens the draft with the stored width (null: nothing stored) and waits until the column has it (C6, DEF-231). */
async function openAtWidth(page: Page, code: string, ownerId: string, value: number | null): Promise<void> {
  if (!page.url().includes('/estimates/')) expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
  await page.evaluate((key) => window.localStorage.removeItem(key), storageKey(ownerId));
  if (value !== null) await store(page, storageKey(ownerId), String(value));
  expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
  await waitForForm(page, 'MAIN_ASSEMBLY');
  if (value !== null) await expect.poll(() => columnWidth(page), { message: `the tree column has the stored width, ${value} px` }).toBe(value);
}

/** Calculate is blocked by the three blank Parts: the answer is 422 and each of them has the triangle after its status icon. */
async function blockCalculate(page: Page, where: string): Promise<void> {
  await waitUntilHydrated(page, '#calculate-button', 'onClick');
  const answered = page.waitForResponse(isCalculate);
  await page.locator('#calculate-button').click();
  expect((await answered).status(), `${where}: Calculate is blocked by the three blank parts`).toBe(422);
}

/** T1 at one look: nothing scrolls sideways (the page and the body 0, a scroller or an ancestor `li` at most 1) and no box of the tree is cut or wider than itself, with no exception. */
async function overflowFailures(page: Page, where: string): Promise<string[]> {
  const failures: string[] = [];
  for (const [name, amount] of Object.entries(await sidewaysScroll(page))) {
    if (name !== 'text boxes' && amount > (name === 'page' || name === 'body' ? 0 : 1)) failures.push(`${where}: ${name} scrolls sideways by ${amount} px`);
  }
  for (const problem of await treeBoxProblems(page)) failures.push(`${where}: ${problem}`);
  return failures;
}

/** The terms every cell keeps (DL-838 (2), A5.28.9 1 to 4, DL-843 (6) "on every cell"). */
function termFailures(where: string, row: RowReading, face: RowFace, flagged: boolean, original: string | null): string[] {
  const failures: string[] = [];
  if (row.name.column < COLUMN_LEAST) failures.push(`${where}: the name's text column is ${row.name.column.toFixed(1)} px, at least ${COLUMN_LEAST} px (36 +/-2)`);
  if (original !== null && mostBreaksInAWord(row.name.lines, original) > 1) failures.push(`${where}: a word of "${original}" is in more than two line boxes (${row.name.lines.join(' / ')})`);
  // Never alone: each mark is inside the name's vertical span, +/-2 (a mark on a line of its own is outside it).
  const marks: ReadonlyArray<readonly [string, RowFace['icon']]> = [['status icon', face.icon], ['triangle', flagged ? face.triangle : null]];
  for (const [label, mark] of marks) {
    if (mark === null) {
      if (label === 'status icon') failures.push(`${where}: no status icon (every Engineer row has one)`);
      continue;
    }
    if (mark.top < face.name.top - 2 || mark.bottom > face.name.bottom + 2) failures.push(`${where}: the ${label} (${mark.top.toFixed(1)} to ${mark.bottom.toFixed(1)} px) is not inside the name's span (${face.name.top.toFixed(1)} to ${face.name.bottom.toFixed(1)} px): it is on a line of its own`);
  }
  if (flagged) {
    if (face.triangle === null) failures.push(`${where}: no triangle: Calculate did not name this part`);
    else if (face.icon !== null) {
      const centres = [(face.icon.top + face.icon.bottom) / 2, (face.triangle.top + face.triangle.bottom) / 2];
      if (Math.abs((centres[0] ?? 0) - (centres[1] ?? 0)) > 2) failures.push(`${where}: the icon and the triangle are not on one line (centres ${(centres[0] ?? 0).toFixed(1)} and ${(centres[1] ?? 0).toFixed(1)} px, within 2)`);
      if (face.triangle.left < face.icon.right - 0.5) failures.push(`${where}: the triangle starts at ${face.triangle.left.toFixed(1)} px, before the icon ends (${face.icon.right.toFixed(1)} px)`);
    }
  } else if (face.triangle !== null) {
    failures.push(`${where}: a triangle on a row that is plain`);
  }
  // The name is inside the row by its box: the link's 8 px right padding and 4 px left padding, within 1 px.
  if (face.name.right > face.link.right - 8 + 1) failures.push(`${where}: the name's box ends ${(face.name.right - (face.link.right - 8)).toFixed(1)} px past the link's inner right edge`);
  if (face.name.left < face.link.left + 4 - 1) failures.push(`${where}: the name's box starts ${(face.link.left + 4 - face.name.left).toFixed(1)} px before the link's inner left edge`);
  return failures;
}

/**
 * Reads the tree once and judges the levels of `cells` against it: the terms on each, the state, the values and the link's height where the cell has them, the link's height as the lines make it, and T1 at the end. The
 * rows are asserted to have been found (C6): a row that is missing is a failure and not a skipped cell.
 */
async function judge(page: Page, nav: Locator, look: string, treeWidth: string, kind: 'plain' | 'flagged', cells: Cells, failures: string[]): Promise<void> {
  const rows = await readRows(nav);
  const faces = await readRowFaces(nav);
  for (const level of LEVELS) {
    const want = cells[level];
    if (want === undefined) continue;
    const slNo = SL_NOS[level - 1] ?? '';
    const row = rows.find((candidate) => candidate.slNo === slNo);
    const face = faces.find((candidate) => candidate.slNo === slNo);
    const where = `${look}, T=${treeWidth}, level ${level} (${slNo}), ${kind}`;
    if (row === undefined || face === undefined) {
      failures.push(`${where}: the row was not found in the tree (${rows.map((entry) => entry.slNo).join(', ')})`);
      continue;
    }
    if (row.level !== level) failures.push(`${where}: the row is at level ${row.level}`);
    const isWrapped = face.name.top >= face.tile.bottom - 1;
    print(`[F-1] ${look} T=${treeWidth} L${level} ${kind}: ${isWrapped ? 'wrapped' : 'one line'}, box ${row.name.width.toFixed(1)}, column ${row.name.column.toFixed(1)}, ${row.name.lines.length} lines "${row.name.lines.join(' / ')}", link ${row.linkHeight.toFixed(1)}`);
    failures.push(...termFailures(where, row, face, kind === 'flagged', level >= 3 ? SHORT_NAME : null));
    // The link's height is what the state and the lines make it: a wrapped row is 4 + 24 + 4 + the lines + 4, one that is not is 8 + the lines and at least 44 (the finger's and the phone's target, NFR-017).
    const lineHeight = row.name.lineHeight;
    const made = isWrapped ? 36 + lineHeight * row.name.lines.length : Math.max(44, 8 + lineHeight * row.name.lines.length);
    if (!near(row.linkHeight, made, 3)) failures.push(`${where}: the link is ${row.linkHeight.toFixed(1)} px high, ${row.name.lines.length} lines of ${lineHeight} px in a ${isWrapped ? 'wrapped' : 'one-line'} row make ${made.toFixed(1)} px`);
    if (want.linkAtMost !== null && row.linkHeight > want.linkAtMost) failures.push(`${where}: the link is ${row.linkHeight.toFixed(1)} px high, at most ${want.linkAtMost} px (edge cell, DL-843 C4)`);
    if (want.wrapped !== null && isWrapped !== want.wrapped) failures.push(`${where}: ${isWrapped ? 'wrapped' : 'on one line'}, the ruling says ${want.wrapped ? 'wrapped' : 'one line'}`);
    if (want.box !== null && !near(row.name.width, want.box, want.tolerance)) failures.push(`${where}: the name's box is ${row.name.width.toFixed(1)} px, ${want.box} px (+/-${want.tolerance})`);
    if (want.column !== null && !near(row.name.column, want.column, want.tolerance)) failures.push(`${where}: the name's column is ${row.name.column.toFixed(1)} px, ${want.column} px (+/-${want.tolerance})`);
    if (want.lines !== null && row.name.lines.length !== want.lines) failures.push(`${where}: "${SHORT_NAME}" takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), ${want.lines}`);
    if (want.link !== null && !near(row.linkHeight, want.link, want.tolerance)) failures.push(`${where}: the link is ${row.linkHeight.toFixed(1)} px high, ${want.link} px (+/-${want.tolerance})`);
  }
  failures.push(...(await overflowFailures(page, `${look}, T=${treeWidth}, ${kind}`)));
}

test.describe('F-1, F-1d: the Engineer\'s row wraps on phones and with a finger', () => {
  test.use({ hasTouch: true });

  test('F-1, F-1d (A5.28): SCR-05 on a 320 x 640 and a 360 x 800 phone: the blocked-Calculate rows of levels 4 and 5 wrap, the plain rows stay, no word is split twice, both marks stay on the name\'s line, nothing scrolls sideways', async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 320, height: 640 });
    const estimate = await deepEstimate(page, testInfo);
    await addBlankParts(page, estimate);
    const ownerId = await userIdOf(E2E_ENGINEER.email);
    await signInAs(page, E2E_ENGINEER);
    const failures: string[] = [];
    for (const width of [320, 360] as const) {
      const look = PHONES[width];
      await page.setViewportSize({ width, height: look.height });
      await openAtWidth(page, estimate.code, ownerId, null);
      const plain = await openTree(page);
      await judge(page, plain, `${width} px phone`, '-', 'plain', look.plain, failures);
      // The drawer is shut for the press: it would cover the bar, and the triangle is client state that a reload takes away.
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await blockCalculate(page, `${width} px phone`);
      const flagged = await openTree(page);
      await expect(flagged.getByRole('link').filter({ hasText: 'Missing inputs' }).first()).toBeVisible();
      await judge(page, flagged, `${width} px phone`, '-', 'flagged', look.flagged, failures);
    }
    expect(failures, 'the Engineer\'s rows on the 320 and 360 px phones (the failures of both widths together)').toEqual([]);
  });

  for (const width of [1_024, 1_366] as const) {
    test(`F-1, F-1d (A5.28): SCR-05 with a finger at ${width} x 768 and a tree of 300 to 400 px: the rows that cannot give the name 36 px wrap, the others do not move, no word is split twice, both marks stay on the name's line, nothing scrolls sideways`, async ({ page }, testInfo: TestInfo) => {
      test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
      test.setTimeout(300_000);
      await page.setViewportSize({ width, height: 768 });
      const estimate = await deepEstimate(page, testInfo);
      await addBlankParts(page, estimate);
      const ownerId = await userIdOf(E2E_ENGINEER.email);
      await signInAs(page, E2E_ENGINEER);
      await page.setViewportSize({ width, height: 768 });
      const failures: string[] = [];
      for (const value of FINGER_WIDTHS) {
        await openAtWidth(page, estimate.code, ownerId, value);
        const plain = await openTree(page);
        await judge(page, plain, `${width} px finger`, String(value), 'plain', fingerPlain(value), failures);
        await blockCalculate(page, `${width} px finger, T=${value}`);
        const flagged = await openTree(page);
        await expect(flagged.getByRole('link').filter({ hasText: 'Missing inputs' }).first()).toBeVisible();
        // The stored width is still the one that was applied before the press (C6).
        expect(await columnWidth(page), `${width} px finger: the tree column is still ${value} px after the press`).toBe(value);
        await judge(page, flagged, `${width} px finger`, String(value), 'flagged', FINGER_FLAGGED[value], failures);
      }
      expect(failures, `the Engineer's rows with a finger at ${width} px, a tree of 300 to 400 px (the failures of all widths together)`).toEqual([]);
    });
  }
});
