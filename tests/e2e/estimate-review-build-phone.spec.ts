import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

import { defined } from '../support/defined';

import { E2E_ENGINEER, useFreshAddress } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import { deepEstimate, ROWS, type DeepEstimate } from './support/deep-tree';
import { expectNoAxeViolations } from './support/design-system';
import { fieldIdOf } from './support/part-form';
import { DEVELOPMENT_URL } from './support/servers';
import { test } from './support/test';

/**
 * AQP-643 (UX ruling `scr06-no-dash-2026-12-20.md`, section 16 "Amendment 6", terms A1 to A7; DL-926 C3): "How the total is built" on SCR-06 is one card for each row below 768 px, and the same table from 768 px. The Lead opens a calculated estimate of the
 * deep fixture (`support/deep-tree.ts`: a Main Assembly, Sub-Assemblies, Parts; two of its names are replaced here by the ruling's fixture names, one Part has 0 in QTY per Assy and so the mark "Quantity 0"), opens the panel, and the page is MEASURED
 * (Range rectangles, box edges, computed styles): the words of the Part column have one rectangle each (A1), nothing scrolls sideways and the BG is inside the screen (A2), the BG reads as one column (A3), empty cells draw nothing (A4), the order and place of a card
 * (A5), still a table for assistive technology, with axe clean (A6), and from 768 px the table is the table it was (A7 (iii) and (iv)). The look of the phone is judged at 360 px (the `mobile` project) and at 320 px; each case sets the widths it needs and
 * runs in the project of its width (the others skip it). The wording and the figures are the product's: only the layout is under test. Every name is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
const LONG_DESCRIPTION = 'Polycarbonate cover with hexagonal vent slots';
const LONG_WORD = 'Polycarbonate';
/** The rows of the deep fixture that carry the ruling's names (the second and the fourth Part of level 3) and the zero count (the fifth, `ROWS.level3.tiny`). */
const DESCRIBED_ROW = ROWS.level3.ten;
const WORD_ROW = ROWS.level3.short;
const WARNED_ROW = ROWS.level3.tiny;
const COUNT_LETTER = 'H';
const DESCRIPTION_LETTER = 'D';
const COUNT_LABEL = 'QTY per Assy';
const PRICE_LABEL = 'BG';
const PANEL_TITLE = 'How the total is built';
const REGION_NAME = 'How the total is built, scrollable';
const EDGE = 0.5;

async function typeInput(page: Page, estimateId: string, slNo: string, letter: string, value: string): Promise<void> {
  const read = await page.request.get(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/tree`);
  expect(read.status()).toBe(200);
  const row = defined(((await read.json()) as { nodes: ReadonlyArray<{ id: string; slNo: string; revision: number }> }).nodes.find((candidate) => candidate.slNo === slNo));
  const saved = await page.request.patch(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes/${row.id}/inputs`, { headers: HEADERS, data: { revision: row.revision, values: { [fieldIdOf(letter)]: value } } });
  expect(saved.status(), `column ${letter} of ${slNo} is saved`).toBe(200);
}

/** The deep fixture as a Prepared estimate with the ruling's rows (16.8 "Fixture"): two names, a Part with 0 in QTY per Assy that the Engineer goes ahead past, and the Lead signed in again. */
async function calculatedEstimate(page: Page, testInfo: TestInfo): Promise<DeepEstimate> {
  const estimate = await deepEstimate(page, testInfo);
  await typeInput(page, estimate.estimateId, DESCRIBED_ROW, DESCRIPTION_LETTER, LONG_DESCRIPTION);
  await typeInput(page, estimate.estimateId, WORD_ROW, DESCRIPTION_LETTER, LONG_WORD);
  await typeInput(page, estimate.estimateId, WARNED_ROW, COUNT_LETTER, '0');
  await signInAs(page, E2E_ENGINEER);
  const url = `${DEVELOPMENT_URL}/api/v1/estimates/${estimate.estimateId}/calculate`;
  const asked = await page.request.post(url, { headers: HEADERS });
  expect(asked.status(), 'the first press is asked about the 0').toBe(409);
  const { inputsRevision } = (await asked.json()) as { inputsRevision: number };
  const went = await page.request.post(url, { headers: HEADERS, data: { acknowledge: { inputsRevision } } });
  expect(went.status(), 'the Calculate anyway of the Engineer').toBe(200);
  await signInAs(page, estimate.lead);
  return estimate;
}

/** The Lead's page of the estimate with "How the total is built" open, and its region. */
async function openPanel(page: Page, code: string): Promise<Locator> {
  const response = await page.goto(`/estimates/${code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${code}`);
  // The read-only tree is replaced by the editing island a moment after the first paint (AQP-488): measure the page that stays.
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: new RegExp(`^${PANEL_TITLE}`) }) });
  await panel.locator('summary').click();
  await expect(panel).toHaveAttribute('open', '');
  const region = page.getByRole('region', { name: REGION_NAME });
  await expect(region).toBeVisible();
  return region;
}

const resize = (page: Page, width: number, height = 800): Promise<void> => page.setViewportSize({ width, height });

interface CellBox {
  readonly text: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly height: number;
}

interface Reading {
  readonly region: { readonly left: number; readonly right: number; readonly scrollWidth: number; readonly clientWidth: number; readonly scrollLeft: number };
  readonly page: { readonly scrollWidth: number; readonly innerWidth: number };
  /** The cells of every body row (Sl. No, Part, count, BG) and of the total row (its label and its figure). */
  readonly rows: ReadonlyArray<ReadonlyArray<CellBox>>;
  readonly total: ReadonlyArray<CellBox>;
}

/** The boxes of every cell as the browser lays them out now. */
const read = (region: Locator): Promise<Reading> =>
  region.evaluate((root): Reading => {
    const box = (element: Element): CellBox => {
      const rect = element.getBoundingClientRect();
      return { text: (element.textContent ?? '').trim(), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, height: rect.height };
    };
    const bounds = root.getBoundingClientRect();
    const total = root.querySelector('tbody > tr[data-build-total]');
    return {
      region: { left: bounds.left, right: bounds.right, scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, scrollLeft: root.scrollLeft },
      page: { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth },
      rows: [...root.querySelectorAll('tbody > tr:not([data-build-total])')].map((row) => [...row.children].map(box)),
      total: total === null ? [] : [...total.children].map(box),
    };
  });

interface PartCell {
  readonly text: string;
  /** Each word of the cell (a run with no space and no hyphen, hidden text left out): how many rectangles it has (1 = on one line), and its edges. */
  readonly words: ReadonlyArray<{ readonly word: string; readonly rects: number; readonly left: number; readonly right: number }>;
  /** The distinct line tops over the whole text of the cell. */
  readonly lines: number;
}

/** A1: the words of the Part column of every body row, as lines of the browser. */
const readPartWords = (region: Locator): Promise<PartCell[]> =>
  region.evaluate((root): PartCell[] =>
    [...root.querySelectorAll('tbody > tr:not([data-build-total]) > td:nth-child(2)')].map((cell) => {
      const words: Array<PartCell['words'][number]> = [];
      const tops = new Set<number>();
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const holder = node.parentElement;
        if (holder !== null && holder.closest('.sr-only') !== null) continue;
        for (const match of (node.textContent ?? '').matchAll(/[^\s-]+/g)) {
          const start = match.index ?? 0;
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, start + match[0].length);
          const rects = [...range.getClientRects()];
          for (const rect of rects) tops.add(Math.round(rect.top));
          words.push({ word: match[0], rects: rects.length, left: Math.min(...rects.map((rect) => rect.left)), right: Math.max(...rects.map((rect) => rect.right)) });
        }
      }
      return { text: (cell.textContent ?? '').trim(), words, lines: tops.size };
    }),
  );

/** The first row that has a count and a price of its own: a card with both lines. */
const fullRow = (reading: Reading): ReadonlyArray<CellBox> => defined(reading.rows.find((cells) => (cells[2]?.text ?? '') !== '' && /^[\d,]+\.\d{2}$/.test(cells[3]?.text ?? '')));

async function expectNoBrokenWords(region: Locator, width: number): Promise<void> {
  const cells = await readPartWords(region);
  const bounds = (await read(region)).region;
  expect(cells.length).toBeGreaterThan(5);
  for (const cell of cells) {
    for (const word of cell.words) {
      expect(word.rects, `"${word.word}" in "${cell.text}" at ${width} px is on one line`).toBe(1);
      expect(word.right, `"${word.word}" at ${width} px is inside the region`).toBeLessThanOrEqual(bounds.right + EDGE);
      expect(word.left).toBeGreaterThanOrEqual(bounds.left - EDGE);
    }
  }
  // Not vacuous: at 320 px some name did wrap, so the words above were judged on more than one line.
  if (width <= 320) expect(cells.some((cell) => cell.lines >= 2), 'a Part cell of two lines or more').toBe(true);
  expect(cells.some((cell) => cell.words.some((word) => word.word === LONG_WORD)), 'the one-long-word name is in the table').toBe(true);
}

function expectInsideAndNoSidewaysScroll(reading: Reading, width: number): void {
  expect(reading.region.scrollWidth, `the region does not scroll sideways at ${width} px`).toBeLessThanOrEqual(reading.region.clientWidth);
  expect(reading.region.scrollLeft).toBe(0);
  expect(reading.page.scrollWidth, `the page does not scroll sideways at ${width} px`).toBeLessThanOrEqual(reading.page.innerWidth);
  const figures = [...reading.rows.map((cells) => cells[3]), reading.total.at(-1)].filter((cell): cell is CellBox => cell !== undefined && cell.text !== '');
  expect(figures.length, 'there are prices to judge').toBeGreaterThan(3);
  for (const cell of figures) {
    expect(cell.left, `"${cell.text}" starts inside the screen`).toBeGreaterThanOrEqual(0);
    expect(cell.right, `"${cell.text}" ends inside the screen`).toBeLessThanOrEqual(reading.page.innerWidth);
    expect(cell.right).toBeLessThanOrEqual(reading.region.right + EDGE);
  }
}

/** A3: the prices and the total's figure end on one line down the page. */
function expectOneColumn(reading: Reading, width: number): void {
  const rights = [...reading.rows.map((cells) => cells[3]), reading.total.at(-1)].filter((cell): cell is CellBox => cell !== undefined && cell.text !== '').map((cell) => cell.right);
  expect(Math.max(...rights) - Math.min(...rights), `the right edges of the BG column at ${width} px`).toBeLessThanOrEqual(1);
}

/** A5: the order of the cells and where they sit on a card. */
function expectCardOrder(reading: Reading): void {
  const [sl, part, count, price] = fullRow(reading);
  expect(sl?.text).toMatch(/^\d+(\.\d+)*$/);
  expect(part?.text).toMatch(/^(Main Assembly|Sub-Assembly|Part|Sub-part|Fastener)/);
  expect(count?.text).toMatch(/^[\d,]+(\.\d+)?$/);
  expect(price?.text).toMatch(/^[\d,]+\.\d{2}$/);
  expect(Math.abs(defined(sl).top - defined(part).top), 'Sl. No and Part share a line').toBeLessThanOrEqual(2);
  expect(defined(count).top, 'the count is under the Part').toBeGreaterThanOrEqual(defined(part).bottom - EDGE);
  expect(defined(price).right, 'the price is to the right of the count').toBeGreaterThan(defined(count).right);
}

interface BlankReading {
  readonly blankedBefore: ReadonlyArray<string>;
  readonly blankedHeights: ReadonlyArray<number>;
  readonly countLabel: string;
  readonly wordBefore: string;
  readonly wordLines: number;
  readonly wordRight: number;
  readonly assemblyBefore: string;
  readonly assemblyHeight: number;
  readonly assemblyCountHeight: number;
}

/**
 * A4: empty cells draw nothing. The cases the product cannot reach (14.4) are made in the page: one Part row loses the text of its count and of its price (a whole line 2 with nothing in it), another gets the word in its price. An assembly's price cell is empty as
 * it comes. The CSS is what is under test.
 */
const readEmptyCells = (region: Locator): Promise<BlankReading> =>
  region.evaluate((root): BlankReading => {
    const rows = [...root.querySelectorAll('tbody > tr:not([data-build-total])')].filter((row) => [...row.children].every((cell, index) => index < 2 || (cell.textContent ?? '').trim() !== ''));
    const [blanked, worded] = [rows[0], rows[1]];
    const assembly = [...root.querySelectorAll('tbody > tr:not([data-build-total])')].find((row) => (row.children[3]?.textContent ?? '').trim() === '' && (row.children[2]?.textContent ?? '').trim() !== '');
    if (blanked === undefined || worded === undefined || assembly === undefined) throw new Error('the fixture has no Part rows and assembly row to judge');
    const [assemblyCount, assemblyPrice] = [assembly.children[2], assembly.children[3]];
    if (assemblyCount === undefined || assemblyPrice === undefined) throw new Error('the assembly row has no count and price cells');
    const cellsToBlank = [blanked.children[2], blanked.children[3]].filter((cell): cell is Element => cell !== undefined);
    for (const cell of cellsToBlank) cell.textContent = '';
    const [wordedCount, price] = [worded.children[2], worded.children[3]];
    if (wordedCount === undefined || price === undefined) throw new Error('the row has no count and price cells');
    price.textContent = 'Not available';
    const range = document.createRange();
    range.selectNodeContents(price);
    const rects = [...range.getClientRects()];
    const content = (cell: Element): string => getComputedStyle(cell, '::before').content;
    return {
      blankedBefore: cellsToBlank.map(content),
      blankedHeights: cellsToBlank.map((cell) => cell.getBoundingClientRect().height),
      countLabel: content(wordedCount),
      wordBefore: content(price),
      wordLines: new Set(rects.map((rect) => Math.round(rect.top))).size,
      wordRight: Math.max(...rects.map((rect) => rect.right)),
      assemblyBefore: content(assemblyPrice),
      assemblyHeight: assemblyPrice.getBoundingClientRect().height,
      assemblyCountHeight: assemblyCount.getBoundingClientRect().height,
    };
  });

async function expectEmptyCellsDrawNothing(region: Locator): Promise<void> {
  const cells = await readEmptyCells(region);
  const bounds = (await read(region)).region;
  expect(cells.blankedBefore, 'a blanked count and price cell have no label').toEqual(['none', 'none']);
  expect(cells.blankedHeights, 'and no height: the line is empty').toEqual([0, 0]);
  expect(cells.countLabel.startsWith(`"${COUNT_LABEL}"`), `a count that is there has its label: ${cells.countLabel}`).toBe(true);
  expect(cells.wordBefore.startsWith(`"${PRICE_LABEL}"`), `the word has its label: ${cells.wordBefore}`).toBe(true);
  expect(cells.wordLines, 'the word is on one line').toBe(1);
  expect(cells.wordRight).toBeLessThanOrEqual(bounds.right + EDGE);
  // An assembly's price cell is empty as it comes and draws no label. A grid item stretches to the line it shares with the count, so it is no taller than that cell and adds no height of its own.
  expect(cells.assemblyBefore).toBe('none');
  expect(cells.assemblyHeight).toBeLessThanOrEqual(cells.assemblyCountHeight + EDGE);
}

interface CardEnd {
  readonly gap: number;
  readonly own: number;
}

/**
 * C14 (DL-927): the card of a row whose line 2 is empty ends at its name line plus the row's own padding and hairline, so the gap between the lines is 0 as well as each empty cell. Read relative to the row's own box, never as an exact height (16.8 "not asserted").
 * `gap` is the row's bottom less the lower of its two line-1 cells; `own` is the row's padding-bottom plus its border-bottom width. The row is found the way A4 finds an assembly (a count and no price) or a Part row (both).
 */
const readCardEnd = (region: Locator, kind: 'assembly' | 'part'): Promise<CardEnd> =>
  region.evaluate((root, which): CardEnd => {
    const text = (cell: Element | undefined): string => (cell?.textContent ?? '').trim();
    const row = [...root.querySelectorAll('tbody > tr:not([data-build-total])')].find((candidate) =>
      which === 'assembly' ? text(candidate.children[2]) !== '' && text(candidate.children[3]) === '' : text(candidate.children[2]) !== '' && text(candidate.children[3]) !== '',
    );
    const [sl, part] = [row?.children[0], row?.children[1]];
    if (row === undefined || sl === undefined || part === undefined) throw new Error(`the fixture has no ${which} row to judge`);
    const style = getComputedStyle(row);
    return {
      gap: row.getBoundingClientRect().bottom - Math.max(sl.getBoundingClientRect().bottom, part.getBoundingClientRect().bottom),
      own: parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth),
    };
  }, kind);

interface BlankedCardEnd extends CardEnd {
  readonly before: ReadonlyArray<string>;
  readonly heights: ReadonlyArray<number>;
}

/** Empties the count cell (and, for a Part row, the price cell too) of the same row `readCardEnd` read, reads it, and puts the cells back as they were. */
const readBlankedCardEnd = (region: Locator, kind: 'assembly' | 'part'): Promise<BlankedCardEnd> =>
  region.evaluate((root, which): BlankedCardEnd => {
    const text = (cell: Element | undefined): string => (cell?.textContent ?? '').trim();
    const row = [...root.querySelectorAll('tbody > tr:not([data-build-total])')].find((candidate) =>
      which === 'assembly' ? text(candidate.children[2]) !== '' && text(candidate.children[3]) === '' : text(candidate.children[2]) !== '' && text(candidate.children[3]) !== '',
    );
    const [sl, part, count, price] = [row?.children[0], row?.children[1], row?.children[2], row?.children[3]];
    if (row === undefined || sl === undefined || part === undefined || count === undefined || price === undefined) throw new Error(`the fixture has no ${which} row to judge`);
    const kept = [count.innerHTML, price.innerHTML];
    count.textContent = '';
    if (which === 'part') price.textContent = '';
    const style = getComputedStyle(row);
    const reading = {
      gap: row.getBoundingClientRect().bottom - Math.max(sl.getBoundingClientRect().bottom, part.getBoundingClientRect().bottom),
      own: parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth),
      before: [count, price].map((cell) => getComputedStyle(cell, '::before').content),
      heights: [count, price].map((cell) => cell.getBoundingClientRect().height),
    };
    count.innerHTML = kept[0] ?? '';
    price.innerHTML = kept[1] ?? '';
    return reading;
  }, kind);

/** C14 (i) to (iv) for an assembly row, and (iv) for a Part row with its count and price emptied (A4's case). */
async function expectEmptyLineTwoTakesNoGap(region: Locator): Promise<void> {
  const assembly = await readCardEnd(region, 'assembly');
  expect(assembly.gap, `an assembly row's line 2 is drawn before any edit, so the measure can move (gap ${assembly.gap}, own ${assembly.own})`).toBeGreaterThan(assembly.own + 30);
  const blankedAssembly = await readBlankedCardEnd(region, 'assembly');
  expect(blankedAssembly.before, 'an assembly with no count: neither line-2 cell draws a label').toEqual(['none', 'none']);
  expect(blankedAssembly.heights, 'and both are 0 high').toEqual([0, 0]);
  expect(Math.abs(blankedAssembly.gap - blankedAssembly.own), `the card ends at its name line plus its own padding and hairline (gap ${blankedAssembly.gap}, own ${blankedAssembly.own})`).toBeLessThanOrEqual(EDGE);
  const blankedPart = await readBlankedCardEnd(region, 'part');
  expect(Math.abs(blankedPart.gap - blankedPart.own), `a Part row with an empty line 2 ends the same way (gap ${blankedPart.gap}, own ${blankedPart.own})`).toBeLessThanOrEqual(EDGE);
}

/** The roles of the table as a screen reader counts them. */
async function roleCounts(region: Locator): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const role of ['table', 'row', 'columnheader', 'cell'] as const) counts[role] = await region.getByRole(role).count();
  return counts;
}

interface Display {
  readonly table: string;
  readonly body: string;
  readonly row: string;
  readonly cell: string;
  readonly cellLabels: ReadonlyArray<string>;
  readonly headRow: string;
  readonly head: string;
}

/** A7 (iii) and (iv): how the table, its body, a body row and a cell are displayed now, and whether any cell draws a label. */
const readDisplay = (region: Locator): Promise<Display> =>
  region.evaluate((root): Display => {
    const style = (element: Element | null): CSSStyleDeclaration => getComputedStyle(defined(element));
    const defined = <T>(value: T | null | undefined): T => {
      if (value === null || value === undefined) throw new Error('the table is missing a part');
      return value;
    };
    return {
      table: style(root.querySelector('table')).display,
      body: style(root.querySelector('tbody')).display,
      row: style(root.querySelector('tbody > tr:not([data-build-total])')).display,
      cell: style(root.querySelector('tbody > tr > td')).display,
      cellLabels: [...root.querySelectorAll('td')].map((cell) => getComputedStyle(cell, '::before').content),
      headRow: style(root.querySelector('thead > tr')).position,
      head: style(root.querySelector('thead')).position,
    };
  });

const AS_A_TABLE = { table: 'table', body: 'table-row-group', row: 'table-row', cell: 'table-cell', headRow: 'static', head: 'static' } as const;

async function expectTheTable(region: Locator, width: number): Promise<void> {
  const shown = await readDisplay(region);
  expect(shown, `the table is the table at ${width} px`).toMatchObject(AS_A_TABLE);
  expect(new Set(shown.cellLabels), `no cell draws a label at ${width} px`).toEqual(new Set(['none']));
}

test.describe('AQP-643, section 16: How the total is built on a phone', () => {
  test.slow();

  test('A1 to A6: at 360 and at 320 px each row is a card: every word of a name is whole, the BG is on screen with no sideways scroll, empty cells draw nothing, and it is still a table (axe clean)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'the phone widths of this case are its own; it runs in the mobile project');
    const region = await openPanel(page, (await calculatedEstimate(page, testInfo)).code);
    const counts360 = await roleCounts(region);

    for (const width of [360, 320]) {
      await resize(page, width, width === 320 ? 640 : 800);
      await expect(region).toBeVisible();
      const reading = await read(region);
      await expectNoBrokenWords(region, width);
      expectInsideAndNoSidewaysScroll(reading, width);
      expectOneColumn(reading, width);
      expectCardOrder(reading);
      expect(await roleCounts(region), `the roles are the same at ${width} px`).toEqual(counts360);
      await expectNoAxeViolations(page);
    }
    // The DOM edits of A4 come last: they change the table the other terms read.
    await expectEmptyCellsDrawNothing(region);
    // C14 (DL-927), after the A4 reads, at both widths: the cells it empties are put back, so the second width reads the same rows.
    for (const width of [360, 320]) {
      await resize(page, width, width === 320 ? 640 : 800);
      await expect(region).toBeVisible();
      await expectEmptyLineTwoTakesNoGap(region);
    }
  });
});

test.describe('AQP-643, section 16: the table from 768 px', () => {
  test.slow();

  test('A7 (iii) and (iv): at 768 px it is the table it was, a card at 767 px and the table again at 768 px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet', 'the widths of this case are its own; it runs in the tablet project');
    const region = await openPanel(page, (await calculatedEstimate(page, testInfo)).code);
    await expectTheTable(region, 768);
    await resize(page, 767, 1024);
    expect((await readDisplay(region)).row, 'a body row is a grid at 767 px').toBe('grid');
    await resize(page, 768, 1024);
    expect((await readDisplay(region)).row, 'a body row is a table row at 768 px').toBe('table-row');
    await expectTheTable(region, 768);
  });

  test('A6, A7 (iii): at 1366 and 1920 px it is the table it was, and the roles count the same from 1366 down to 320 px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'the widths of this case are its own; it runs in the desktop project');
    const region = await openPanel(page, (await calculatedEstimate(page, testInfo)).code);
    await expectTheTable(region, 1366);
    const counts = await roleCounts(region);
    expect(counts['table']).toBe(1);
    expect(counts['columnheader']).toBe(4);
    await resize(page, 1920, 1080);
    await expectTheTable(region, 1920);
    for (const [width, height] of [[360, 800], [320, 640]] as const) {
      await resize(page, width, height);
      expect(await roleCounts(region), `the roles are the same at ${width} px`).toEqual(counts);
    }
  });
});
