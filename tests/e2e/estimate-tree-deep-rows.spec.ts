import { expect, type Page, type TestInfo } from '@playwright/test';

import { defined } from '../support/defined';

import { E2E_ENGINEER } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import {
  calculateDeepEstimate,
  COST_NAME_COLUMN,
  deepEstimate,
  expectToolbarsInside,
  addBlankParts,
  addLevelFiveRow,
  BLANK_PARTS,
  expectTreeIntact,
  HANG,
  LONG_NAME,
  LEVEL_FIVE_ROW,
  LONG_NAME_LINES,
  lookKey,
  mostBreaksInAWord,
  NAME_COLUMN,
  near,
  openedByTheEngineer,
  NINE_DIGITS,
  readRowFaces,
  readRows,
  rowOf,
  ROWS,
  showCostTree,
  showEngineerTree,
  showReviewTree,
  sidewaysScroll,
  SHORT_NAME,
  SHORT_NAME_LINES,
  type Setting,
  smallestText,
  stepFrom,
  TEN_DIGITS,
  TINY_FIGURE,
  treeBoxProblems,
  userIdOf,
  type DeepEstimate,
  type LookKey,
  type RowFace,
  type RowReading,
} from './support/deep-tree';
import { waitUntilHydrated } from './support/design-system';
import { showTree, tree, waitForForm } from './support/part-form';
import { FINGER_WIDTHS, isCalculate, limitOf, MOUSE_WIDTHS, readLeadCells } from './support/lead-wrap';
import { columnReady } from './support/review-tree';
import { storageKey, store } from './support/tree-width';
import { test } from './support/test';

/**
 * AQP-650 (DEF-223, DEF-225; DL-818 T1 to T8, DL-819 T9 to T11, DL-820 C1 to C5, DL-821; UX ruling `scr06-tree-look-2026-12-16.md` Amendment 5, A5.8 to A5.19): the deep rows (levels 3 and 4) of the parts tree in the
 * Engineer's tree (SCR-05, Draft and Prepared), the Lead's review tree (SCR-06) and the cost-details tree (SCR-07), in the three looks: A (below 768 px, flat after level 2), M (from 1024 px with a finger, nested with
 * a 5 px step and 12 px type) and U (a mouse from 1024 px, and 768 px with either pointer, unchanged, with the hang H for a figure that does not fit). Every value is the ruling's, +/-2 px (DL-816); the tree is 320 px wide
 * (the default). One person-and-estimate each: a Lead of the case's own assigns the E2E Engineer the ten-row tree of `support/deep-tree.ts`, which is read as the Engineer in Draft, calculated, and read again as
 * the Engineer (Prepared) and as the Lead (SCR-06 and SCR-07). Every case sets its own width, so it runs in the desktop project (the others skip), and is slow (four pages at two or three widths). Every name is invented.
 */

const OWN_WIDTH = 'the widths of this case are its own; it runs in the desktop project';
const MINIMUM_TEXT = 12;

const print = (text: string): void => { process.stdout.write(`${text}\n`); };
/** The gap between the count and the figure on sub-line 1 (`gap-x-s-3`) and the sub-line's right padding (`pr-s-2`). */
const LINE_GAP = 12;
const LINE_PADDING = 8;

type Screen = 'SCR-05' | 'SCR-06' | 'SCR-07';

/** Everything the three trees have in common: the staircase, the type, the name column, the lines of a name, no sideways scroll, nothing under 12 px (T1, T5, T9, T10, T11). */
function expectCommon(rows: ReadonlyArray<RowReading>, screen: Screen, setting: Setting, look: LookKey): void {
  const where = `${screen}, ${look}, ${setting.width} px, ${setting.mouse ? 'a mouse' : 'a finger'}`;
  // T-3: the left edge of each level against the level before it.
  const items = ['1', ROWS.level2, ROWS.level3Assembly, ROWS.level4.ten].map((slNo) => rowOf(rows, slNo));
  for (let level = 1; level <= 3; level += 1) {
    const step = (items[level]?.itemLeft ?? 0) - (items[level - 1]?.itemLeft ?? 0);
    expect(near(step, stepFrom(look, level)), `${where}: level ${level + 1} starts ${step.toFixed(1)} px right of level ${level}, the ruling says ${stepFrom(look, level)} px`).toBe(true);
  }
  // T9 and the type of each row: 12 px in look M from level 3 and 14 px elsewhere; the line is 16 px in look M's deep rows.
  for (const row of rows) {
    const small = look === 'M' && row.level >= 3;
    expect(row.name.fontSize, `${where}: the name of ${row.slNo} is ${small ? 12 : 14} px`).toBeCloseTo(small ? 12 : 14, 1);
    if (small) expect(row.name.lineHeight, `${where}: the name of ${row.slNo} has a line of 16 px`).toBeCloseTo(16, 1);
    if (row.figure !== null) expect(row.figure.fontSize, `${where}: the figure of ${row.slNo} is ${small ? 12 : 14} px`).toBeCloseTo(small ? 12 : 14, 1);
    const column = (screen === 'SCR-07' ? COST_NAME_COLUMN : NAME_COLUMN)[look][row.level - 1];
    if (column !== undefined && row.level <= 4) expect(near(row.name.column, column), `${where}: the name column of ${row.slNo} (level ${row.level}) is ${row.name.column.toFixed(1)} px, the ruling says ${column} px`).toBe(true);
  }
  // T5, T10: the 13-character name at most two lines, and the lines the ruling sets; the 28-character name within the limit; no word broken more than once.
  const shortLines = screen === 'SCR-07' ? { A360: [[1, 1], [1, 1]], A320: [[1, 1], [1, 2]], U768: [[1, 1], [1, 1]], Umouse: [[1, 1], [1, 1]], M: [[1, 1], [1, 1]] }[look] : SHORT_NAME_LINES[look];
  for (const [slNo, name, index] of [['1.1.3', SHORT_NAME, 0], ['1.1.1.2', SHORT_NAME, 1]] as const) {
    const row = rowOf(rows, slNo);
    const [least, most] = shortLines[index] ?? [1, 2];
    expect(row.name.lines.length, `${where}: "${name}" at level ${index + 3} takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), the ruling says ${least} to ${most}`).toBeGreaterThanOrEqual(least);
    expect(row.name.lines.length, `${where}: "${name}" at level ${index + 3} takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), the ruling says ${least} to ${most}`).toBeLessThanOrEqual(Math.min(most, 2));
    expect(mostBreaksInAWord(row.name.lines, name), `${where}: no word of "${name}" is broken twice`).toBeLessThanOrEqual(1);
  }
  const longLimit = screen === 'SCR-07' ? (look === 'M' ? ([2, 2] as const) : undefined) : LONG_NAME_LINES[look];
  for (const [slNo, index] of [['1.1.4', 0], ['1.1.1.3', 1]] as const) {
    const row = rowOf(rows, slNo);
    const limit = longLimit?.[index];
    if (limit !== undefined) expect(row.name.lines.length, `${where}: "${LONG_NAME}" at level ${index + 3} takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), at most ${limit}`).toBeLessThanOrEqual(limit);
    expect(mostBreaksInAWord(row.name.lines, LONG_NAME), `${where}: no word of "${LONG_NAME}" is broken twice (${row.name.lines.join(' / ')})`).toBeLessThanOrEqual(1);
  }
}

/** The figures and the counts of the Lead's rows (T2, T3, T4, T6, LV-3): inside the row, ending at the status mark, hanging by the ruling's number, the count on one line, the sub-line within its heights. */
function expectFigures(rows: ReadonlyArray<RowReading>, setting: Setting, look: LookKey): void {
  const where = `SCR-06, ${look}, ${setting.width} px, ${setting.mouse ? 'a mouse' : 'a finger'}`;
  const wideMouse = setting.mouse && setting.width >= 1024;
  for (const row of rows) {
    if (row.count !== null) {
      expect(row.count.lines, `${where}: the count of ${row.slNo} is on one line`).toBe(1);
      expect(near(row.count.right - row.count.left, 47.0, 1), `${where}: the count of ${row.slNo} ("12.5 nos") is ${(row.count.right - row.count.left).toFixed(1)} px wide, the ruling says 47.0 px (A5.24)`).toBe(true);
      expect(row.count.left, `${where}: the count of ${row.slNo} starts inside the row`).toBeGreaterThanOrEqual(row.linkLeft - 1);
      expect(row.count.right, `${where}: the count of ${row.slNo} ends inside the row`).toBeLessThanOrEqual(row.rowRight + 1);
    }
    if (row.line1 !== null) {
      const countWidth = row.count === null ? 0 : row.count.right - row.count.left;
      const room = row.line1.right - row.line1.left - LINE_PADDING;
      // A5.24, DL-826: the rooms of every row are printed (levels 1 and 2 are derived in the ruling, not read, and the next run settles them).
      print(`[A5.24] ${where}: row ${row.slNo} (level ${row.level}): the room is ${room.toFixed(1)} px, the count ${countWidth.toFixed(1)} px, the figure ${row.figure === null ? 'none' : `${row.figure.width.toFixed(1)} px`}, sub-line 1 is ${row.line1.height.toFixed(1)} px`);
      // DL-825 (6), A5.24 section 5: one height for each look and row, +/-2 (T4, T6). A row with a count and a figure that do not fit side by side is two lines (A 42, M 36, a mouse from 1024 px 44); one that fits, and a row with a count alone, is one line (24); every row at 768 px is one line.
      const expectedLine1 = row.figure === null || TINY_FIGURE.test(row.figure.text) || look === 'U768' ? 24 : look === 'M' ? 36 : wideMouse ? 44 : 42;
      expect(near(row.line1.height, expectedLine1), `${where}: sub-line 1 of ${row.slNo} is ${row.line1.height.toFixed(1)} px, the ruling says ${expectedLine1} px (A5.24)`).toBe(true);
      if (row.figure !== null) {
        // The wrap is also read from the measured widths, with no band (the fixture has no row within 18 px of an edge): wrapped exactly when the count, the 12 px gap and the figure need more than the room.
        const need = countWidth + LINE_GAP + row.figure.width;
        expect(row.line1.height > 30, `${where}: row ${row.slNo}: the count (${countWidth.toFixed(1)} px) and the figure (${row.figure.width.toFixed(1)} px) need ${need.toFixed(1)} px of a room of ${room.toFixed(1)} px, so sub-line 1 is ${need > room ? 'wrapped' : 'one line'} and it is ${row.line1.height.toFixed(1)} px`).toBe(need > room);
      }
    }
    // The cost-details line (DL-825 (4), DL-821 (5), DEF-224 / LV-5b): never more than two lines, and its height is read, bounded and then summed into the row's height below. With a mouse from 1024 px the link is inline text of a 24 px line (`fine-wide:leading-[24px]`, no minimum height): one line is 24 px and two are 48 px, and the line is 90 px wide at level 4 in a tree of 320 px (A5.23), narrower than its label, so a level 4 row is two lines (48 px) and every other row is one (24 px). Otherwise (a finger, or below 1024 px) the link is `TOUCH_LINK`: inline-flex with a minimum height of 44 px (`--control-h`) and the label's line of 16 px (`--lh-label`), so one line and two lines both read 44 px and three lines read 48 px: at least 44 and at most 44 + 2 px (two lines of 16 px are inside the 44 px box).
    if (row.costLinkHeight !== null) {
      if (wideMouse) {
        const expectedHeight = row.level === 4 ? 48 : 24;
        expect(near(row.costLinkHeight, expectedHeight), `${where}: the cost-details line of ${row.slNo} (level ${row.level}) is ${row.costLinkHeight.toFixed(1)} px, the ruling says ${expectedHeight} px (${expectedHeight / 24} line${expectedHeight > 24 ? 's' : ''} of 24 px; DL-825 (4))`).toBe(true);
      } else {
        expect(row.costLinkHeight, `${where}: the cost-details line of ${row.slNo} is ${row.costLinkHeight.toFixed(1)} px, at least 44 px (NFR-017)`).toBeGreaterThanOrEqual(43);
        expect(row.costLinkHeight, `${where}: the cost-details line of ${row.slNo} is ${row.costLinkHeight.toFixed(1)} px, at most two lines (44 px: two lines of 16 px are inside the minimum height; three would be 48 px; DL-821 (5))`).toBeLessThanOrEqual(46);
      }
    }
    // The row's height by its parts (T6): the link, sub-line 1, the cost-details line (as it is read: a wrapped line makes the row 24 px higher, the same as on master), the row's 4 px and the toolbar's line (a mouse; the open row for a finger).
    if (row.line1 !== null || row.hasCostLink) {
      const slot = setting.mouse || row.selected ? (wideMouse ? 40 : 48) : 0;
      const expected = row.linkHeight + (row.line1?.height ?? 0) + (row.costLinkHeight ?? 0) + 4 + slot;
      expect(near(row.rowHeight, expected, 3), `${where}: row ${row.slNo} is ${row.rowHeight.toFixed(1)} px high, its parts make ${expected.toFixed(1)} px (link ${row.linkHeight.toFixed(1)}, sub-line 1 ${(row.line1?.height ?? 0).toFixed(1)}, cost link ${row.costLinkHeight === null ? 'none' : row.costLinkHeight.toFixed(1)}, ${row.parts})`).toBe(true);
    }
    if (row.figure === null) continue;
    expect(row.figure.left, `${where}: the figure of ${row.slNo} (${row.figure.text}) starts inside the row`).toBeGreaterThanOrEqual(row.linkLeft - 1);
    if (row.markRight !== null) expect(near(row.figure.right, row.markRight), `${where}: the figure of ${row.slNo} ends at ${row.figure.right.toFixed(1)} px, the status mark at ${row.markRight.toFixed(1)} px`).toBe(true);
    const hang = Math.max(0, (row.line1?.left ?? row.figure.left) - row.figure.left);
    const index = row.level === 3 ? 0 : 1;
    const expected = TEN_DIGITS.test(row.figure.text) ? HANG[look].ten[index] : NINE_DIGITS.test(row.figure.text) ? HANG[look].usual[index] : 0;
    expect(near(hang, expected ?? 0), `${where}: the figure ${row.figure.text} of ${row.slNo} hangs ${hang.toFixed(1)} px left, the ruling says ${expected} px (the figure is ${row.figure.width.toFixed(1)} px wide, sub-line 1 is ${((row.line1?.right ?? 0) - (row.line1?.left ?? 0)).toFixed(1)} px wide from ${(row.line1?.left ?? 0).toFixed(1)}, the figure starts at ${row.figure.left.toFixed(1)}, the link at ${row.linkLeft.toFixed(1)}, the row ends at ${row.rowRight.toFixed(1)})`).toBe(true);
  }
  // The fixture's figures are what the ruling's are (so a changed fixture says so and is not taken for a wrong hang).
  expect(TEN_DIGITS.test(rowOf(rows, ROWS.level4.ten).figure?.text ?? ''), 'row 1.1.1.1 holds a figure of ten digits').toBe(true);
  expect(NINE_DIGITS.test(rowOf(rows, ROWS.level4.usual).figure?.text ?? ''), 'row 1.1.1.2 holds a figure of nine digits').toBe(true);
  expect(TEN_DIGITS.test(rowOf(rows, ROWS.level3.ten).figure?.text ?? ''), 'row 1.1.2 holds a figure of ten digits').toBe(true);
  expect(NINE_DIGITS.test(rowOf(rows, ROWS.level3.usual).figure?.text ?? ''), 'row 1.1.3 holds a figure of nine digits').toBe(true);
  expect(TINY_FIGURE.test(rowOf(rows, ROWS.level3.tiny).figure?.text ?? ''), `row 1.1.5 holds a figure of three digits and a point (it is "${rowOf(rows, ROWS.level3.tiny).figure?.text ?? ''}")`).toBe(true);
}

/** The names' rows: the link is as high as its lines make it, at least the target's height (T6, SCR-05 and SCR-06). */
function expectLinkHeights(rows: ReadonlyArray<RowReading>, setting: Setting, look: LookKey): void {
  const least = setting.mouse && setting.width >= 1024 ? 36 : 44;
  for (const row of rows) {
    const expected = Math.max(least, 8 + row.name.lines.length * row.name.lineHeight);
    expect(near(row.linkHeight, expected, 3), `${look}, ${setting.width} px: the link of ${row.slNo} is ${row.linkHeight.toFixed(1)} px high, ${row.name.lines.length} lines of ${row.name.lineHeight} px make ${expected.toFixed(1)} px`).toBe(true);
  }
}

async function expectNothingScrolls(page: Page, where: string): Promise<void> {
  await expectTreeIntact(page, where);
}

async function setSize(page: Page, setting: Setting): Promise<void> {
  await page.setViewportSize({ width: setting.width, height: setting.height });
}

/**
 * One look, all four views, at each of the settings. The trees are read in the order that matches the estimate's state: the Engineer's Draft (with the toolbars), then Calculate, then the Engineer's Prepared and the Lead's
 * SCR-06 and SCR-07.
 */
async function readTheLook(page: Page, testInfo: TestInfo, settings: ReadonlyArray<Setting>): Promise<void> {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(180_000);
  const first = settings[0];
  if (first === undefined) throw new Error('a look has a setting');
  await setSize(page, first);
  const estimate = await deepEstimate(page, testInfo);

  await openedByTheEngineer(page, estimate);
  for (const setting of settings) {
    await setSize(page, setting);
    const look = lookKey(setting.width, setting.mouse);
    const nav = await showEngineerTree(page);
    const rows = await readRows(nav);
    expectCommon(rows, 'SCR-05', setting, look);
    expectLinkHeights(rows, setting, look);
    expect(await smallestText(nav), `SCR-05, ${look}, ${setting.width} px: no text is under ${MINIMUM_TEXT} px`).toBeGreaterThanOrEqual(MINIMUM_TEXT - 0.01);
    await expectNothingScrolls(page, `SCR-05 in Draft, ${look}, ${setting.width} px`);
    await expectToolbarsInside(page, setting, look);
  }

  await calculateDeepEstimate(page, estimate);
  await openedByTheEngineer(page, estimate);
  for (const setting of settings) {
    await setSize(page, setting);
    const look = lookKey(setting.width, setting.mouse);
    const nav = await showEngineerTree(page);
    const rows = await readRows(nav);
    expectCommon(rows, 'SCR-05', setting, look);
    expectLinkHeights(rows, setting, look);
    await expectNothingScrolls(page, `SCR-05 Prepared, ${look}, ${setting.width} px`);
  }

  await signInAs(page, estimate.lead);
  const response = await page.goto(`/estimates/${estimate.code}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  for (const setting of settings) {
    await setSize(page, setting);
    const look = lookKey(setting.width, setting.mouse);
    const nav = await showReviewTree(page);
    const rows = await readRows(nav);
    // DL-854 (1b): the look cases print the Lead's rows, with the margin of each against the wrap limit of A5.29 (112 + 14 x level, the fixture has no triangle), so the look cases and the F-2 cells can be read side by side. A margin under 2 px at any of them goes to master.
    for (const row of rows.filter((candidate) => candidate.level >= 3)) {
      const width = row.rowRight - row.linkLeft;
      const margin = width - limitOf('plain', row.level);
      process.stdout.write(
        `[F2-look] ${look} ${setting.width}${setting.mouse ? ' mouse' : ' finger'} ${row.slNo} L${row.level}: row ${width.toFixed(1)} px, limit ${limitOf('plain', row.level)} px, margin ${margin.toFixed(1)} px${Math.abs(margin) < 2 ? ' MARGIN UNDER 2 PX' : ''}, ` +
          `${margin < 0 ? 'would wrap' : 'one line'}, column ${row.name.column.toFixed(1)} px, lines ${row.name.lines.length}, link ${row.linkHeight.toFixed(1)} px\n`,
      );
    }
    expectCommon(rows, 'SCR-06', setting, look);
    expectLinkHeights(rows, setting, look);
    expectFigures(rows, setting, look);
    expect(await smallestText(nav), `SCR-06, ${look}, ${setting.width} px: no text is under ${MINIMUM_TEXT} px`).toBeGreaterThanOrEqual(MINIMUM_TEXT - 0.01);
    await expectNothingScrolls(page, `SCR-06, ${look}, ${setting.width} px`);
  }

  const costs = await page.goto(`/estimates/${estimate.code}/costs/${ROWS.level4.usual}`);
  expect(costs?.status()).toBe(200);
  for (const setting of settings) {
    await setSize(page, setting);
    const look = lookKey(setting.width, setting.mouse);
    const nav = await showCostTree(page);
    const rows = await readRows(nav);
    expectCommon(rows, 'SCR-07', setting, look);
    expect(await smallestText(nav), `SCR-07, ${look}, ${setting.width} px: no text is under ${MINIMUM_TEXT} px`).toBeGreaterThanOrEqual(MINIMUM_TEXT - 0.01);
    await expectNothingScrolls(page, `SCR-07, ${look}, ${setting.width} px`);
  }
}

test.describe('the deep rows with a finger', () => {
  test.use({ hasTouch: true });

  test('DEF-223, DEF-225 (look A, 360 x 800): below 768 px the rows from level 3 start where level 2 starts, the figures hang left by the ruling, the names fit, nothing scrolls sideways', async ({ page }, testInfo) => {
    await readTheLook(page, testInfo, [{ width: 360, height: 800, mouse: false }]);
  });

  test('DEF-223, DEF-225 (look A, 320 x 640): below 768 px the rows from level 3 start where level 2 starts, the figures hang left by the ruling, the names fit, nothing scrolls sideways', async ({ page }, testInfo) => {
    await readTheLook(page, testInfo, [{ width: 320, height: 640, mouse: false }]);
  });

  test('DEF-223, DEF-225 (look M): from 1024 px with a finger the nesting stays with a 5 px step, the deep rows are 12 px, every figure fits, nothing scrolls sideways, at 1024 and 1366 px (and 768 px, look U)', async ({ page }, testInfo) => {
    await readTheLook(page, testInfo, [
      { width: 1_024, height: 768, mouse: false },
      { width: 1_366, height: 768, mouse: false },
      { width: 768, height: 1_024, mouse: false },
    ]);
  });
});

test.describe('the deep rows with a mouse', () => {
  test('DEF-223, DEF-225 (look U): with a mouse from 1024 px and at 768 px the look is unchanged and a figure that does not fit hangs left, nothing scrolls sideways', async ({ page }, testInfo) => {
    await readTheLook(page, testInfo, [
      { width: 1_024, height: 768, mouse: true },
      { width: 1_366, height: 768, mouse: true },
      { width: 768, height: 1_024, mouse: true },
    ]);
  });
});

/**
 * DEF-226, DEF-228 (UX ruling A5.26, DL-829 to DL-831): the Engineer's row (SCR-05) with a mouse from 1024 px WRAPS. When the name cannot have 36 px on the line of the tile and the number, the name and the status icon go together to
 * a second line (level 4 below a tree of 300 px, level 3 below 265, levels 1 and 2 never at 248 or wider). The rules, for levels 3 and 4: (1) no word is broken more than once (it is in at most two line boxes); (2) the name's text column
 * (its box less the 26 px it reserves for the icon) is at least 36 px, +/-2; (3) the lines of the two names are at most the ruling's table; (4) a wrapped row has its name at or below the tile, and the status icon is inside the name's
 * vertical span (so it is never on a line of its own) and inside the link's right edge; (5) the icon is 0 px past the row at every width from 248 to 400 px (DEF-228: there is no exception any more) and nothing scrolls sideways (T1).
 * The row heights are printed (`[A5.26] ...`): CI measures them, they are then fixed at +/-2 (DL-825 (6)). A level 5 row is the second case; the Lead's tree (SCR-06) is read by the cases of F-2 (A5.29) at the end of this file. Every name is invented.
 */
/** The two breakpoints are read one pixel either side and at the edge itself (299, 300, 301 for level 4; 264, 265, 266 for level 3). */
const ENGINEER_WIDTHS = [248, 252, 256, 264, 265, 266, 280, 292, 299, 300, 301, 320, 400] as const;
/** The most lines (A5.26 section 3): [the 13-character name, the 28-character name] for a level 4 row and for a level 3 row, at the six widths the DL names (DL-830 (5)). */
const LINE_LIMITS: Readonly<Record<number, { readonly level4: readonly [number, number]; readonly level3: readonly [number, number] }>> = {
  248: { level4: [2, 3], level3: [2, 3] },
  256: { level4: [2, 3], level3: [2, 3] },
  264: { level4: [2, 3], level3: [2, 3] },
  280: { level4: [2, 3], level3: [3, 7] },
  292: { level4: [2, 3], level3: [3, 5] },
  320: { level4: [2, 5], level3: [2, 3] },
};
/** The name column on the first line is never under this (36 px, +/-2, A5.26 section 2). */
const NAME_COLUMN_LEAST = 34;

/**
 * The terms every row of the Engineer's tree with a mouse keeps, wrapped or not (A5.26 section 3 (1) (2) (4), DEF-228, DL-830 (3), DL-821), read for one row: the name's text column is at least 36 px (+/-2); the status icon is there, 0 px past the link's and the row's right edge,
 * and inside the name's vertical span (so it is never on a line of its own); the triangle of a part Calculate found a blank in follows the same two rules; a wrapped row's name starts at or below the tile; and no word of the name is broken more than once. Returns the failures, named by `where`. `def229` is the one accepted exception (DEF-229, AQP-656, a G8 known limit, the delivery lead's decision (A) of 18 Dec): the level 5 triangle row at a tree of 248 px, where the line cannot give the name 36 px; it skips the column floor and the one-split rule ONLY, the caller asserts their measured values instead.
 */
function faceTerms(where: string, row: RowReading, face: RowFace, wrapped: boolean, original: string | undefined, def229 = false): string[] {
  const failures: string[] = [];
  if (!def229 && row.name.column < NAME_COLUMN_LEAST) failures.push(`${where}: the name's text column is ${row.name.column.toFixed(1)} px, at least 36 px (+/-2) (A5.26 section 2)`);
  const marks: ReadonlyArray<readonly [string, RowFace['icon']]> = [['status icon', face.icon], ['triangle', face.triangle]];
  for (const [label, mark] of marks) {
    if (mark === null) {
      if (label === 'status icon') failures.push(`${where}: no status icon (every Engineer row has one)`);
      continue;
    }
    // DEF-228: 0 px past the row (the link's edge and the row's own), at every width; and inside the name's vertical span, so it is never on a line of its own.
    if (mark.right > face.link.right + 0.5) failures.push(`${where}: the ${label} ends ${(mark.right - face.link.right).toFixed(1)} px past the link's right edge (DEF-228: 0 px)`);
    if (mark.right > face.liRight + 0.5) failures.push(`${where}: the ${label} ends ${(mark.right - face.liRight).toFixed(1)} px past the row's right edge (DEF-228: 0 px)`);
    if (mark.top < face.name.top - 2 || mark.bottom > face.name.bottom + 2) failures.push(`${where}: the ${label} (${mark.top.toFixed(1)} to ${mark.bottom.toFixed(1)} px) is not inside the name's span (${face.name.top.toFixed(1)} to ${face.name.bottom.toFixed(1)} px): it is on a line of its own (DL-830 (3))`);
  }
  if (wrapped && face.name.top < face.tile.bottom - 1) failures.push(`${where}: wrapped, but the name starts above the tile's bottom`);
  if (!def229 && original !== undefined && mostBreaksInAWord(row.name.lines, original) > 1) failures.push(`${where}: a word of "${original}" is broken more than once (${row.name.lines.join(' / ')}) (DL-821)`);
  return failures;
}

/** T1 and DEF-228 at one width: nothing scrolls sideways (the page and the body read 0) and no box of the tree is cut or wider than itself, with no exception. */
async function overflowFailures(page: Page, value: number): Promise<string[]> {
  const failures: string[] = [];
  const scrolls = await sidewaysScroll(page);
  for (const [name, amount] of Object.entries(scrolls)) {
    if (name !== 'text boxes' && amount > (name === 'page' || name === 'body' ? 0 : 1)) failures.push(`${value} px: ${name} scrolls sideways by ${amount} px`);
  }
  for (const problem of await treeBoxProblems(page)) failures.push(`${value} px: ${problem}`);
  return failures;
}

/** Opens the draft at a stored tree width with a mouse; the Engineer is signed in. */
async function openAtWidth(page: Page, code: string, ownerId: string, value: number): Promise<void> {
  if (!page.url().includes('/estimates/')) expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
  await page.evaluate((key) => window.localStorage.removeItem(key), storageKey(ownerId));
  await store(page, storageKey(ownerId), String(value));
  expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
  await waitForForm(page, 'MAIN_ASSEMBLY');
}

test('DEF-226, DEF-228 (A5.26): SCR-05, a mouse at 1024 px, the tree at 248 to 400 px: the row wraps by its own rule, the names break at most once, the icon is inside its row and never alone', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_024, height: 768 });
  const estimate = await deepEstimate(page, testInfo);
  const ownerId = await userIdOf(E2E_ENGINEER.email);
  await signInAs(page, E2E_ENGINEER);
  await page.setViewportSize({ width: 1_024, height: 768 });
  const failures: string[] = [];
  for (const value of ENGINEER_WIDTHS) {
    await openAtWidth(page, estimate.code, ownerId, value);
    const nav = await showEngineerTree(page);
    const rows = await readRows(nav);
    const faces = await readRowFaces(nav);
    for (const row of rows) {
      const face = faces.find((candidate) => candidate.slNo === row.slNo);
      const where = `${value} px: row ${row.slNo} (level ${row.level})`;
      if (face === undefined) {
        failures.push(`${where}: no link of the Engineer's row was found`);
        continue;
      }
      const wrapped = face.name.top >= face.tile.bottom - 1;
      print(`[A5.26] SCR-05 ${value} px ${row.slNo} (level ${row.level}): ${wrapped ? 'wrapped' : 'one line'}, link ${row.linkHeight.toFixed(1)} px, row ${row.rowHeight.toFixed(1)} px, name box ${row.name.width.toFixed(1)} px (column ${row.name.column.toFixed(1)} px), ${row.name.lines.length} lines "${row.name.lines.join(' / ')}"`);
      // T7: levels 1 and 2 never wrap at 248 px or wider.
      if (row.level <= 2 && wrapped) failures.push(`${where}: wrapped, levels 1 and 2 never do at 248 px or wider (A5.26 section 1)`);
      if (row.level < 3) continue;
      // The rule's own edge: level 4 wraps below 300 px, level 3 below 265 px. At the edge itself (300 px at level 4, 265 px at level 3: the link is as wide as the rule asks) the wrap state is read and not judged; every other term below still holds there, and the 13-character name takes at most 3 lines there (A5.26 section 3: the name column is exactly 36 px, "Inve / nted / text").
      const atEdge = (row.level === 4 && value === 300) || (row.level === 3 && value === 265);
      if (!atEdge) {
        const expected = row.level === 4 ? value < 300 : value < 265;
        if (wrapped !== expected) failures.push(`${where}: ${wrapped ? 'wrapped' : 'on one line'}, the rule says ${expected ? 'wrapped' : 'one line'} (level 4 wraps below 300 px, level 3 below 265 px)`);
      }
      // The link's height, measured by CI run 50219340003 and equal to the ruling's model (A5.26 section 2): a wrapped row is 36 + 22 per line of the name (58, 80, 102), a row on one line is 8 + 22 per line but not under 36 (36, 52, 74, 118, 140), +/-2 (DL-825 (6)).
      const lines = row.name.lines.length;
      const height = wrapped ? 36 + 22 * lines : Math.max(36, 8 + 22 * lines);
      if (!near(row.linkHeight, height)) failures.push(`${where}: the link is ${row.linkHeight.toFixed(1)} px high, ${height} px (${wrapped ? 'wrapped' : 'one line'}, ${lines} line${lines === 1 ? '' : 's'} of the name; A5.26 section 2)`);
      const original = ROWS.names[row.slNo as keyof typeof ROWS.names];
      failures.push(...faceTerms(where, row, face, wrapped, original));
      if (original === undefined) continue;
      if (atEdge && original === SHORT_NAME && row.name.lines.length > 3) failures.push(`${where}: at the breakpoint itself "${original}" takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), at most 3`);
      const limits = LINE_LIMITS[value];
      if (limits !== undefined) {
        const [short, long] = row.level === 4 ? limits.level4 : limits.level3;
        const most = original === SHORT_NAME ? short : long;
        if (row.name.lines.length > most) failures.push(`${where}: "${original}" takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), at most ${most} (A5.26 section 3)`);
      }
    }
    failures.push(...(await overflowFailures(page, value)));
  }
  expect(failures, 'the Engineer\'s wrapped row at 248 to 400 px, read at every width (the failures of all widths together)').toEqual([]);
});

test('DEF-226 (A5.26 (b)): SCR-05, a mouse at 1024 px, a level 5 row at 248 to 320 px: the icon is never alone and the 13-character name takes at most two lines', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_024, height: 768 });
  const estimate = await deepEstimate(page, testInfo);
  await addLevelFiveRow(page, estimate);
  const ownerId = await userIdOf(E2E_ENGINEER.email);
  await signInAs(page, E2E_ENGINEER);
  await page.setViewportSize({ width: 1_024, height: 768 });
  const failures: string[] = [];
  for (const value of [248, 256, 264, 280, 292, 320]) {
    await openAtWidth(page, estimate.code, ownerId, value);
    await showTree(page);
    const nav = tree(page);
    await expect(nav.locator('li[data-part-row]')).toHaveCount(12);
    const row = rowOf(await readRows(nav), LEVEL_FIVE_ROW);
    const face = (await readRowFaces(nav)).find((candidate) => candidate.slNo === LEVEL_FIVE_ROW);
    const where = `${value} px: row ${LEVEL_FIVE_ROW} (level ${row.level})`;
    if (face === undefined) {
      failures.push(`${where}: no link of the Engineer's row was found`);
      continue;
    }
    const wrapped = face.name.top >= face.tile.bottom - 1;
    print(`[A5.26] SCR-05 level 5 ${value} px ${LEVEL_FIVE_ROW}: ${wrapped ? 'wrapped' : 'one line'}, link ${row.linkHeight.toFixed(1)} px, row ${row.rowHeight.toFixed(1)} px, name box ${row.name.width.toFixed(1)} px (column ${row.name.column.toFixed(1)} px), ${row.name.lines.length} lines "${row.name.lines.join(' / ')}", scrolls = ${JSON.stringify(await sidewaysScroll(page))}`);
    // A5.26 (b): a level 5 row keeps the same terms as levels 3 and 4 (the name column, the icon 0 px past the row and never alone, no word broken twice, and no overflow or clip with no exception). The tile overflow below 265 px (ruling (c), a Sev-4 known limit) is NOT excepted here: if a term fails only because of it, it is reported, not hidden.
    failures.push(...faceTerms(where, row, face, wrapped, SHORT_NAME));
    // A level 5 row wraps below 335 px, so at every width here (A5.26 section 1), and its link is the height CI measured (run 50219340003), +/-2: 100 px at 248 to 264 (the tile and the number are wider than the link there, the known Sev-4 limit of A5.26 section 5), 80 px at 280, 58 px at 292 and 320.
    if (!wrapped) failures.push(`${where}: on one line, a level 5 row wraps below 335 px`);
    const level5Height = value <= 264 ? 100 : value === 280 ? 80 : 58;
    if (!near(row.linkHeight, level5Height)) failures.push(`${where}: the link is ${row.linkHeight.toFixed(1)} px high, ${level5Height} px (A5.26)`);
    if (row.name.lines.length > 2) failures.push(`${where}: "${SHORT_NAME}" takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), at most 2`);
    failures.push(...(await overflowFailures(page, value)));
  }
  expect(failures, 'the level 5 row at 248 to 320 px (the failures of all widths together)').toEqual([]);
});

/** One cell of the triangle rows' table (A5.27 (iv), set C): the state, the name's box and text column, the lines of "Invented text" and the link's height. `ownLine`: the number is on a line of its own below the tile. */
interface TriangleCell {
  readonly wrapped: boolean;
  readonly ownLine: boolean;
  readonly box: number;
  readonly column: number;
  readonly lines: number;
  readonly link: number;
}
const cell = (wrapped: boolean, box: number, column: number, lines: number, link: number, ownLine = false): TriangleCell => ({ wrapped, ownLine, box, column, lines, link });
/**
 * A5.27 (iv), by the width of the tree and the level of the row: 3 (1.1.6), 4 (1.1.1.5), 5 (1.1.1.4.1). The wrap rule is that W (the link less 12) is under 126 + the number's width: level 3 under T = 289, level 4 under 324, level 5 under 359, so none of the seven widths is at an edge.
 * Read in CI run 50227297774 or 50219340003 (M) except the level 5 cells at 248 and 256 and the heights marked m in the ruling (modelled, fixed from the first CI run at +/-2: DL-825 (6)).
 */
const TRIANGLE_ROWS: Readonly<Record<number, readonly [TriangleCell, TriangleCell, TriangleCell]>> = {
  248: [cell(true, 120, 70, 2, 80), cell(true, 99, 49, 2, 80), cell(true, 78, 28, 4, 144, true)],
  256: [cell(true, 128, 78, 2, 80), cell(true, 107, 57, 2, 80), cell(true, 86, 36, 3, 122, true)],
  264: [cell(true, 136, 86, 1, 58), cell(true, 115, 65, 2, 80), cell(true, 94, 44, 2, 100, true)],
  280: [cell(true, 152, 102, 1, 58), cell(true, 131, 81, 2, 80), cell(true, 110, 60, 2, 80)],
  300: [cell(false, 97, 47, 2, 52), cell(true, 151, 101, 1, 58), cell(true, 130, 80, 2, 80)],
  320: [cell(false, 117, 67, 2, 52), cell(true, 171, 121, 1, 58), cell(true, 150, 100, 1, 58)],
  400: [cell(false, 197, 147, 1, 36), cell(false, 162, 112, 1, 36), cell(false, 127, 77, 2, 52)],
};

/**
 * The triangle variant (A5.26 section 2, the 50 px reserve of the status icon and the triangle; A5.27, DL-832): three blank Parts (a level 3, a level 4 and a level 5 row, named with the short name, no input) make Calculate blocked, so each of them has the triangle after its status
 * icon. At a mouse of 1024 px and a tree of 248, 256, 264, 280, 300, 320 and 400 px each of the three is STRICT, with no exception: the same terms as the plain rows (`faceTerms`: the name column at least 36 +/-2, no word broken more than once, the icon and the triangle inside the row and the
 * name's span), the two marks on one line (their vertical centres within 2 px, the triangle after the icon), the name's box inside the row (not only its text), no overflow or clip, and the state, the number's line, the box, the column, the lines and the link's height of the ruling's table (+/-2).
 * The one exception is DEF-229 (AQP-656, Sev-3, a G8 known limit; DL-832 (2), the delivery lead's decision (A)): the level 5 row at 248 px has a 28 px column and 4 lines ("Inv / ent / ed / text"), so for that row at that width only the column floor and the one-split rule are replaced by their measured values.
 */
test('DEF-226 (A5.26 triangle variant, A5.27): SCR-05, a mouse at 1024 px, Calculate blocked: the status icon and the triangle of a level 3, 4 and 5 row stay inside the row and never alone, at 248 to 400 px', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_024, height: 768 });
  const estimate = await deepEstimate(page, testInfo);
  await addBlankParts(page, estimate);
  const ownerId = await userIdOf(E2E_ENGINEER.email);
  await signInAs(page, E2E_ENGINEER);
  await page.setViewportSize({ width: 1_024, height: 768 });
  const failures: string[] = [];
  for (const [value, cells] of Object.entries(TRIANGLE_ROWS).map(([key, entry]) => [Number(key), entry] as const)) {
    await openAtWidth(page, estimate.code, ownerId, value);
    // The triangle is client state from the blocked answer: it is there after the press and gone after a reload, so every width presses again.
    await waitUntilHydrated(page, '#calculate-button', 'onClick');
    const answered = page.waitForResponse(isCalculate);
    await page.locator('#calculate-button').click();
    expect((await answered).status(), `${value} px: Calculate is blocked by the three blank parts`).toBe(422);
    await showTree(page);
    const nav = tree(page);
    await expect(nav.locator('li[data-part-row]')).toHaveCount(14);
    await expect(nav.getByRole('link').filter({ hasText: 'Missing inputs' }).first()).toBeVisible();
    const rows = await readRows(nav);
    const faces = await readRowFaces(nav);
    for (const [index, slNo] of [BLANK_PARTS.level3, BLANK_PARTS.level4, BLANK_PARTS.level5].entries()) {
      const row = rowOf(rows, slNo);
      const face = faces.find((candidate) => candidate.slNo === slNo);
      const expected = defined(cells[index]);
      const where = `${value} px: row ${slNo} (level ${row.level}, with the triangle)`;
      if (face === undefined) {
        failures.push(`${where}: no link of the Engineer's row was found`);
        continue;
      }
      const wrapped = face.name.top >= face.tile.bottom - 1;
      const ownLine = face.number.top >= face.tile.bottom - 1;
      print(`[A5.27] SCR-05 triangle ${value} px ${slNo} (level ${row.level}): ${wrapped ? 'wrapped' : 'one line'}${ownLine ? ', number on its own line' : ''}, link ${row.linkHeight.toFixed(1)} px, name box ${row.name.width.toFixed(1)} px (column ${row.name.column.toFixed(1)} px), ${row.name.lines.length} lines "${row.name.lines.join(' / ')}"`);
      // DEF-229 (AQP-656, Sev-3, a G8 known limit, decision (A) of 18 Dec): the level 5 triangle row at 248 px has a 28 px column and 4 lines, "Inv / ent / ed / text", with "Invented" broken twice. Its column and its splits are asserted as the values A5.27 gives (+/-2); every other term of the row, and every other row and width, stays strict.
      const def229 = value === 248 && slNo === BLANK_PARTS.level5;
      failures.push(...faceTerms(where, row, face, wrapped, SHORT_NAME, def229));
      if (def229) {
        if (!near(row.name.column, 28)) failures.push(`${where}: DEF-229: the name's column is ${row.name.column.toFixed(1)} px, 28 px (+/-2) (A5.27 (iv))`);
        if (mostBreaksInAWord(row.name.lines, SHORT_NAME) !== 2) failures.push(`${where}: DEF-229: "Invented" is broken ${mostBreaksInAWord(row.name.lines, SHORT_NAME)} times (${row.name.lines.join(' / ')}), 2 times (A5.27 (iv): "Inv / ent / ed / text")`);
      }
      // The two marks are on one line (the name's last line), the triangle after the icon (A5.27 (v) 1).
      if (face.triangle === null) {
        failures.push(`${where}: no triangle: Calculate did not name this part`);
      } else if (face.icon !== null) {
        const centres = [(face.icon.top + face.icon.bottom) / 2, (face.triangle.top + face.triangle.bottom) / 2];
        if (Math.abs((centres[0] ?? 0) - (centres[1] ?? 0)) > 2) failures.push(`${where}: the icon and the triangle are not on one line (centres ${(centres[0] ?? 0).toFixed(1)} and ${(centres[1] ?? 0).toFixed(1)} px, within 2)`);
        if (face.triangle.left < face.icon.right - 0.5) failures.push(`${where}: the triangle starts at ${face.triangle.left.toFixed(1)} px, before the icon ends (${face.icon.right.toFixed(1)} px)`);
      }
      // The name is inside the row by its box, not only its text (A5.27 (v) 2): the link's 8 px right padding and 4 px left padding, within 1 px.
      if (face.name.right > face.link.right - 8 + 1) failures.push(`${where}: the name's box ends ${(face.name.right - (face.link.right - 8)).toFixed(1)} px past the link's inner right edge`);
      if (face.name.left < face.link.left + 4 - 1) failures.push(`${where}: the name's box starts ${(face.link.left + 4 - face.name.left).toFixed(1)} px before the link's inner left edge`);
      // The state, the number's line, the box, the column, the lines and the link's height, as the ruling's table (+/-2; the lines equal).
      if (wrapped !== expected.wrapped) failures.push(`${where}: ${wrapped ? 'wrapped' : 'on one line'}, the table says ${expected.wrapped ? 'wrapped' : 'one line'} (A5.27 (iv))`);
      if (ownLine !== expected.ownLine) failures.push(`${where}: the number is ${ownLine ? 'on a line of its own' : "on the tile's line"}, the table says ${expected.ownLine ? 'a line of its own' : "the tile's line"} (A5.27 (iv))`);
      if (!near(row.name.width, expected.box)) failures.push(`${where}: the name's box is ${row.name.width.toFixed(1)} px, ${expected.box} px (A5.27 (iv))`);
      if (!near(row.name.column, expected.column)) failures.push(`${where}: the name's column is ${row.name.column.toFixed(1)} px, ${expected.column} px (A5.27 (iv))`);
      if (row.name.lines.length !== expected.lines) failures.push(`${where}: "${SHORT_NAME}" takes ${row.name.lines.length} lines (${row.name.lines.join(' / ')}), ${expected.lines} (A5.27 (iv))`);
      if (!near(row.linkHeight, expected.link)) failures.push(`${where}: the link is ${row.linkHeight.toFixed(1)} px high, ${expected.link} px (A5.27 (iv))`);
    }
    failures.push(...(await overflowFailures(page, value)));
  }
  expect(failures, 'the rows with the triangle at 248 to 400 px (the failures of all widths together)').toEqual([]);
});

/**
 * AQP-653 F-2 (UX ruling A5.29, DL-850 C1 to C14; DEF-231 / AQP-658): the Lead's row (SCR-06) WRAPS by its own width, in every look, as the Engineer's row does, and its cost line moves left with it. A grid cannot wrap, so below the limits of
 * the ruling the name column was 0 to 36 px and a name read one letter a line (the old baseline case here claimed 56 px at 248 to 320 px; it read the page before the stored width was applied, DEF-231, and it is REPLACED by these cases). A row
 * whose name column would be under 41 px (36 + a margin of 5) goes to the wrapped form: the kind tile and the number, then the name with the status icon at its right end, then the cost line under the name, from its left edge. Plain rows
 * wrap below 112 + 14 x level and rows with the triangle (a refused Recalculate named them) below 136 + 14 x level, on the row's own width (a container query), so a mouse, a finger and the phones all take it.
 *
 * Six cases, by what is read: the plain rows (calculated, with the cost-details line) and the rows with the triangle (a Draft, a refused Recalculate), each with a mouse (the tree at 248 to 400 px, 1024 px wide), with a finger (1024 and 1366 px,
 * the tree at 300 to 360 px) and on the phones (320 x 640 and 360 x 800, the drawer open). Every cell prints one line (`[F2] <look> T=<T> L<level> plain|triangle <slNo>: box, column, lines, link, cost-line left`) BEFORE anything is asserted;
 * the failures of all cells are asserted together at the end (DL-850 C11: the first CI run is the before-print, and its "as today" cells are then pinned at +/-1: `PINNED` in `support/lead-wrap.ts`). Each cell waits for what it reads (C6): the island, the
 * tree column at the stored width (the phones: the open drawer) and, for the triangle, the refusal; it asserts that its rows were found. Every name is invented.
 */
const WIDE_MOUSE = { width: 1_024, height: 768 } as const;
const FINGER_SIZES = [{ width: 1_024, height: 768 }, { width: 1_366, height: 768 }] as const;
const PHONE_SIZES = [{ width: 320, height: 640 }, { width: 360, height: 800 }] as const;
const SCR06_TITLE = 'F-2 (A5.29, DL-850): SCR-06';

/** The plain rows: the deep estimate with its level 5 Part, calculated, so each row has its cost-details line. */
async function plainEstimate(page: Page, testInfo: TestInfo): Promise<DeepEstimate> {
  await page.setViewportSize(WIDE_MOUSE);
  const estimate = await deepEstimate(page, testInfo, { levelFive: true });
  await calculateDeepEstimate(page, estimate);
  return estimate;
}

/** The rows with the triangle: the deep estimate as a Draft with three blank Parts (levels 3, 4 and 5); the Lead is signed in and each cell presses Recalculate, which is refused and names them. */
async function triangleEstimate(page: Page, testInfo: TestInfo): Promise<DeepEstimate> {
  await page.setViewportSize(WIDE_MOUSE);
  const estimate = await deepEstimate(page, testInfo);
  await addBlankParts(page, estimate);
  return estimate;
}

test.describe('the Lead\'s row wraps with a mouse', () => {
  test(`${SCR06_TITLE}, a mouse at 1024 px, the tree at 248 to 400 px, plain rows at level 3, 4 and 5: the row wraps below its limit, the name and the cost line follow the ruling's table`, async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    const estimate = await plainEstimate(page, testInfo);
    const failures = await readLeadCells(page, estimate, { look: 'mouse', form: 'plain', viewports: [WIDE_MOUSE], widths: MOUSE_WIDTHS });
    expect(failures, 'the Lead\'s plain rows with a mouse at 248 to 400 px (the failures of all cells together)').toEqual([]);
  });

  test(`${SCR06_TITLE}, a mouse at 1024 px, the tree at 248 to 400 px, rows with the triangle at level 3, 4 and 5: the row wraps below its limit, the icon and the triangle stay on the name's line`, async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    const estimate = await triangleEstimate(page, testInfo);
    const failures = await readLeadCells(page, estimate, { look: 'mouse', form: 'triangle', viewports: [WIDE_MOUSE], widths: MOUSE_WIDTHS });
    expect(failures, 'the Lead\'s rows with the triangle with a mouse at 248 to 400 px (the failures of all cells together)').toEqual([]);
  });
});

test.describe('the Lead\'s row wraps with a finger', () => {
  test.use({ hasTouch: true });

  test(`${SCR06_TITLE}, a finger at 1024 and 1366 px, the tree at 300 to 360 px, plain rows at level 3, 4 and 5`, async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    const estimate = await plainEstimate(page, testInfo);
    const failures = await readLeadCells(page, estimate, { look: 'finger', form: 'plain', viewports: FINGER_SIZES, widths: FINGER_WIDTHS });
    expect(failures, 'the Lead\'s plain rows with a finger at 300 to 360 px (the failures of all cells together)').toEqual([]);
  });

  test(`${SCR06_TITLE}, a finger at 1024 and 1366 px, the tree at 300 to 360 px, rows with the triangle at level 3, 4 and 5`, async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    const estimate = await triangleEstimate(page, testInfo);
    const failures = await readLeadCells(page, estimate, { look: 'finger', form: 'triangle', viewports: FINGER_SIZES, widths: FINGER_WIDTHS });
    expect(failures, 'the Lead\'s rows with the triangle with a finger at 300 to 360 px (the failures of all cells together)').toEqual([]);
  });
});

test.describe('the Lead\'s row wraps on the phones', () => {
  test.use({ hasTouch: true });

  test(`${SCR06_TITLE}, phones of 320 x 640 and 360 x 800 px, the drawer open, plain rows at level 3, 4 and 5`, async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    const estimate = await plainEstimate(page, testInfo);
    const failures = await readLeadCells(page, estimate, { look: 'phone', form: 'plain', viewports: PHONE_SIZES, widths: [] });
    expect(failures, 'the Lead\'s plain rows on the phones (the failures of all cells together)').toEqual([]);
  });

  test(`${SCR06_TITLE}, phones of 320 x 640 and 360 x 800 px, the drawer open, rows with the triangle at level 3, 4 and 5`, async ({ page }, testInfo: TestInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
    test.setTimeout(300_000);
    const estimate = await triangleEstimate(page, testInfo);
    const failures = await readLeadCells(page, estimate, { look: 'phone', form: 'triangle', viewports: PHONE_SIZES, widths: [] });
    expect(failures, 'the Lead\'s rows with the triangle on the phones (the failures of all cells together)').toEqual([]);
  });
});
