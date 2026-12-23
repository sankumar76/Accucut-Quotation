import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { BuildTable } from '@/components/features/estimate-review/build-table';
import type { CostsView } from '@/server/views/schemas/costs';

/**
 * UX ruling of 20 Dec 2026 (`scr06-no-dash-2026-12-20.md`), section 15 "Amendment 5" (AQP-643): SCR-06's "How the total is built" has no bare dash. An untyped count is a truly empty cell (no text, no hidden text);
 * a row price that cannot be worked out, and a total that cannot, say plain "Not available" (a bare text node, not italic); an assembly recorded without figures has no price by design and keeps an empty price cell;
 * a real 0 is a figure. The real `BuildTable` is rendered with invented rows. Words are written out here, not imported.
 */

type Node = CostsView['nodes'][number];
const LETTERS: CostsView['letters'] = { count: 'H', unitPrice: 'BG', unitPriceUsd: 'BJ', unitPriceEur: 'BK', totalPrice: 'BL', pricePerToolCost: 'BN', approvedPrice: 'BO' };
const FIGURES = (unitPrice: string | null): NonNullable<Node['figures']> => ({ unitPrice, unitPriceUsd: null, unitPriceEur: null });

let sequence = 0;
const part = (over: Partial<Node> = {}): Node => {
  sequence += 1;
  return { id: `n-${sequence}`, parentId: null, slNo: String(sequence), nodeKind: 'PART', name: `Bracket ${sequence}`, count: '6', figures: FIGURES('4'), ...over };
};

const render = (nodes: readonly Node[], totalPrice: string | null = '30'): string =>
  renderToStaticMarkup(createElement(BuildTable, { letters: LETTERS, nodes, totalPrice, warned: new Set<string>() }));

const cellsOfRows = (html: string): string[][] => html.split('<tr').slice(1).map((row) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((match) => match[1] ?? '')).filter((cells) => cells.length > 0);
/** The inner HTML of the four data cells of each row of the parts, in order (the header row has `th`; the total row is read by `totalOf`). */
const rowsOf = (html: string): string[][] => cellsOfRows(html).slice(0, -1);
/** The inner HTML of the total's own cell (the last cell of the last row). */
const totalOf = (html: string): string | undefined => cellsOfRows(html).at(-1)?.at(-1);
/** The opening tags of the cells of the last row. */
const lastRowOpeningTags = (html: string): string[] => [...(html.split('<tr').at(-1) ?? '').matchAll(/<td[^>]*>/g)].map((match) => match[0]);

describe('15.1: an untyped count is a truly empty cell', () => {
  it('count null: the count cell is exactly empty, and the row holds no dash, no hidden text and no non-breaking space', () => {
    const html = render([part({ count: null })]);
    const row = rowsOf(html)[0] ?? [];
    expect(row[2]).toBe('');
    const rowHtml = html.split('<tr')[2] ?? '';
    expect(rowHtml).not.toContain('—');
    expect(rowHtml).not.toContain('sr-only');
    expect(rowHtml).not.toContain('&nbsp;');
    expect(rowHtml).not.toContain('aria-hidden');
  });

  it('a count that is there is drawn, and a real 0 is a figure and not an empty cell (the test is `=== null`)', () => {
    const rows = rowsOf(render([part({ count: '6' }), part({ count: '0' }), part({ count: '0.0000' })]));
    expect(rows.map((cells) => cells[2])).toEqual(['6', '0', '0']);
  });
});

describe('15.2: the price cell', () => {
  it('a Part whose price is null says plain "Not available" (no tag inside the cell)', () => {
    const row = rowsOf(render([part({ figures: FIGURES(null) })]))[0] ?? [];
    expect(row[3]).toBe('Not available');
  });

  it('a Part with no figures at all says "Not available" as well (never a dash)', () => {
    const html = render([part({ figures: null })]);
    expect((rowsOf(html)[0] ?? [])[3]).toBe('Not available');
    expect(html).not.toContain('—');
  });

  it('a real 0 is a figure: "0", "0.0" and "0.0000" draw 0.00 and not the word', () => {
    const rows = rowsOf(render([part({ figures: FIGURES('0') }), part({ figures: FIGURES('0.0') }), part({ figures: FIGURES('0.0000') })]));
    expect(rows.map((cells) => cells[3])).toEqual(['0.00', '0.00', '0.00']);
  });

  it('a price that is there is drawn as before', () => {
    expect((rowsOf(render([part({ figures: FIGURES('1234.5') })]))[0] ?? [])[3]).toBe('1,234.50');
  });

  it('a Main Assembly and a Sub-Assembly recorded without figures have an empty price cell, and their count still shows', () => {
    const rows = rowsOf(render([part({ nodeKind: 'MAIN_ASSEMBLY', figures: null, count: '2' }), part({ nodeKind: 'SUB_ASSEMBLY', figures: null, count: '3' })]));
    expect(rows.map((cells) => cells[3])).toEqual(['', '']);
    expect(rows.map((cells) => cells[2])).toEqual(['2', '3']);
  });

  it('an assembly that has figures (an older record) draws its figure; one whose price is null says the word', () => {
    const rows = rowsOf(render([part({ nodeKind: 'MAIN_ASSEMBLY', figures: FIGURES('7') }), part({ nodeKind: 'SUB_ASSEMBLY', figures: FIGURES(null) })]));
    expect(rows.map((cells) => cells[3])).toEqual(['7.00', 'Not available']);
  });
});

describe('15.2: the total cell', () => {
  it('total null: the last cell is exactly "Not available", plain, and keeps its semibold weight', () => {
    const html = render([part()], null);
    expect(totalOf(html)).toBe('Not available');
    const tag = lastRowOpeningTags(html).at(-1) ?? '';
    expect(tag).toContain('font-semibold');
    expect(tag).toContain('text-right');
    expect(html).not.toContain('italic');
  });

  it('a total that is there is drawn, and a real 0 is a figure', () => {
    expect(totalOf(render([part()], '30'))).toBe('30.00');
    expect(totalOf(render([part()], '0'))).toBe('0.00');
  });
});

describe('15: the whole table holds no dash', () => {
  it('with an untyped count, a null price, an assembly, a figure-less Part and a null total in one table', () => {
    const html = render([part({ count: null }), part({ figures: FIGURES(null) }), part({ figures: null }), part({ nodeKind: 'MAIN_ASSEMBLY', figures: null }), part({ figures: FIGURES('0') })], null);
    expect(html).not.toContain('—');
    expect(html).not.toContain('&mdash;');
  });
});

/**
 * UX ruling of 20 Dec 2026, section 16 "Amendment 6" (AQP-643; DL-926 C1, C3): below 768 px "How the total is built" is drawn as one card per row, by CSS and by attributes alone. These two pins prove that nothing from 768 px moves:
 * (i) the markup keeps every class (a fixed fixture, rendered as `eeec4222` rendered it, equals the golden string once the added attributes are taken away), and (ii) the one new CSS block is inside `@media (width < 768px)` and is the end of the
 * file. The golden string was captured from the clean `eeec4222` render before the change, and this commit's `src` is that tree.
 */

const ADDED_ATTRIBUTES = [/ data-build-table=""/g, / data-build-total=""/g, / data-label="[^"]*"/g, / role="(?:table|rowgroup|row|columnheader|cell)"/g];
/** The added attributes taken away. The `region` role of the wrapper (`table.tsx`) is not one of them, so it stays (DL-926 (2)(b), correction 1). */
const withoutAddedAttributes = (html: string): string => ADDED_ATTRIBUTES.reduce((text, pattern) => text.replace(pattern, ''), html);

const GOLDEN_NODES: ReadonlyArray<Node> = [
  { id: 'g-1', parentId: null, slNo: '1', nodeKind: 'MAIN_ASSEMBLY', name: 'Control cabinet assembly', count: '12.5', figures: null },
  { id: 'g-2', parentId: 'g-1', slNo: '1.1', nodeKind: 'SUB_ASSEMBLY', name: 'Door frame', count: '2', figures: null },
  { id: 'g-3', parentId: 'g-2', slNo: '1.1.1', nodeKind: 'PART', name: 'Polycarbonate cover with hexagonal vent slots', count: '12.5', figures: FIGURES('92131.79') },
  { id: 'g-4', parentId: 'g-2', slNo: '1.1.2', nodeKind: 'PART', name: 'Polycarbonate', count: null, figures: FIGURES(null) },
  { id: 'g-5', parentId: 'g-2', slNo: '1.1.3', nodeKind: 'PART', name: '', count: '0', figures: FIGURES('0') },
  { id: 'g-6', parentId: 'g-1', slNo: '1.2', nodeKind: 'PART', name: 'Corner gusset', count: '3', figures: null },
];

/** The render of `GOLDEN_NODES` at `eeec4222` (an assembly row with no price, an untyped count, a price that is not there, a row named by its kind alone and marked "Quantity 0", and a total), one tag a line so a change reads in a diff. */
const GOLDEN_MARKUP = [
  '<details class="group/build rounded-md border border-border bg-surface">',
  '<summary class="flex min-h-(--control-h) cursor-pointer list-none items-center gap-s-2 px-s-4 text-body font-semibold text-ink [&amp;::-webkit-details-marker]:hidden">',
  '<span class="min-w-0 flex-1">How the total is built</span>',
  '<span class="flex shrink-0 items-center gap-s-1 text-label font-normal text-ink-2">',
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down transition-transform group-open/build:rotate-180" aria-hidden="true">',
  '<path d="m6 9 6 6 6-6">',
  '</path>',
  '</svg>',
  '<span class="group-open/build:hidden">Show</span>',
  '<span class="hidden group-open/build:inline">Hide</span>',
  '</span>',
  '</summary>',
  '<div class="flex flex-col gap-s-3 px-s-4 pb-s-4">',
  '<p class="text-label text-ink-2">The Engineer types the count for the whole order on every row (QTY per Assy, column H). Each row&#x27;s cost (column BG) already includes its own count, so the total is the BG of every row added together. Nothing is multiplied by the rows above.</p>',
  '<p class="text-label text-ink-2">Worked example: if one lid costs 1, one pipe costs 1 and the frame row holds nothing, the total is 24 + 6 + 0 = 30.</p>',
  '<p class="text-label text-ink-2">Figures are shown to 2 decimals. Totals add the unrounded values and round once, so adding the shown figures by hand can differ by a few hundredths.</p>',
  '<div data-slot="table-container" role="region" aria-label="How the total is built, scrollable" tabindex="0" class="relative w-full overflow-x-auto">',
  '<table data-slot="table" class="w-full border-collapse text-body">',
  '<caption class="sr-only">One line for each row, with its count and its own figure, ending with the total</caption>',
  '<thead data-slot="table-header">',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<th data-slot="table-head" scope="col" class="border-b border-border bg-surface-2 px-s-4 py-s-3 text-left text-label font-semibold tracking-wider whitespace-nowrap text-ink-2 uppercase">Sl. No</th>',
  '<th data-slot="table-head" scope="col" class="border-b border-border bg-surface-2 px-s-4 py-s-3 text-left text-label font-semibold tracking-wider whitespace-nowrap text-ink-2 uppercase">Part</th>',
  '<th data-slot="table-head" scope="col" class="border-b border-border bg-surface-2 px-s-4 py-s-3 text-label font-semibold tracking-wider whitespace-nowrap text-ink-2 uppercase text-right">',
  '<span class="inline-flex items-center gap-s-1">QTY per Assy<span class="inline-flex h-s-5 items-center rounded-sm px-s-1 font-mono text-label leading-none font-medium bg-nav text-on-fill">',
  '<span class="sr-only">Excel column </span>H</span>',
  '</span>',
  '</th>',
  '<th data-slot="table-head" scope="col" class="border-b border-border bg-surface-2 px-s-4 py-s-3 text-label font-semibold tracking-wider whitespace-nowrap text-ink-2 uppercase text-right">',
  '<span class="inline-flex h-s-5 items-center rounded-sm px-s-1 font-mono text-label leading-none font-medium bg-surface-2 text-ink-2">',
  '<span class="sr-only">Excel column </span>BG</span>',
  '</th>',
  '</tr>',
  '</thead>',
  '<tbody data-slot="table-body">',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle tabular-nums">1</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle min-w-0 [overflow-wrap:anywhere]">Main Assembly: Control cabinet assembly</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">12.5</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">',
  '</td>',
  '</tr>',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle tabular-nums">1.1</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle min-w-0 [overflow-wrap:anywhere]">Sub-Assembly: Door frame</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">2</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">',
  '</td>',
  '</tr>',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle tabular-nums">1.1.1</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle min-w-0 [overflow-wrap:anywhere]">Sub-part: Polycarbonate cover with hexagonal vent slots</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">12.5</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">92,131.79</td>',
  '</tr>',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle tabular-nums">1.1.2</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle min-w-0 [overflow-wrap:anywhere]">Sub-part: Polycarbonate</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">',
  '</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">Not available</td>',
  '</tr>',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle tabular-nums">1.1.3</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle min-w-0 [overflow-wrap:anywhere]">',
  '<span class="font-normal text-ink-2 italic">Sub-part<span class="sr-only">, no description yet</span>',
  '</span> <span data-quantity-tag="" class="inline-flex shrink-0 items-center gap-s-1 rounded-sm border border-accent-line bg-accent-soft px-s-1 text-label font-semibold text-accent-ink">',
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-triangle-exclamation-point lucide-alert-triangle lucide-triangle-alert shrink-0" aria-hidden="true">',
  '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3">',
  '</path>',
  '<path d="M12 9v4">',
  '</path>',
  '<path d="M12 17h.01">',
  '</path>',
  '</svg>Quantity 0</span>',
  '</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">0</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">0.00</td>',
  '</tr>',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle tabular-nums">1.2</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle min-w-0 [overflow-wrap:anywhere]">Part: Corner gusset</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">3</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right tabular-nums">Not available</td>',
  '</tr>',
  '<tr data-slot="table-row" class="border-b border-border last:border-b-0">',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle font-semibold" colSpan="3">Total (the sum of the BG column)</td>',
  '<td data-slot="table-cell" class="px-s-4 py-s-3 align-middle text-right font-semibold tabular-nums">3,68,527.15</td>',
  '</tr>',
  '</tbody>',
  '</table>',
  '</div>',
  '</div>',
  '</details>',
].join('');

describe('16.8 A7 (i): the classes did not move (the markup at eeec4222)', () => {
  it('takes away the attributes of Amendment 6 and never the wrapper\'s own role, and nothing else', () => {
    const sample = '<table data-build-table="" role="table"><tr role="row" data-build-total=""><td role="cell" data-label="BG">x</td></tr></table><div role="region"></div>';
    expect(withoutAddedAttributes(sample)).toBe('<table><tr><td>x</td></tr></table><div role="region"></div>');
  });

  it('renders the fixed fixture exactly as eeec4222 rendered it, once the added attributes are taken away', () => {
    const html = renderToStaticMarkup(createElement(BuildTable, { letters: LETTERS, nodes: GOLDEN_NODES, totalPrice: '368527.15', warned: new Set(['g-5']) }));
    expect(withoutAddedAttributes(html)).toBe(GOLDEN_MARKUP);
  });
});

const CSS = readFileSync(fileURLToPath(new URL('../../src/app/globals.css', import.meta.url)), 'utf8').replaceAll('\r\n', '\n');
const BLOCK_MARKER = '/* "How the total is built" on a phone';
const SOURCE_FOLDER = fileURLToPath(new URL('../../src/', import.meta.url));

describe('16.8 A7 (ii): the CSS is scoped, and nothing else names the table', () => {
  const at = CSS.indexOf(`\n${BLOCK_MARKER}`) + 1;
  const block = at > 0 ? CSS.slice(at) : '';
  const afterComment = block.slice(block.indexOf('*/') + 2).trim();

  it('has the block, its comment first, and nothing before it names the table', () => {
    expect(at, 'the comment line that starts the block of section 16.6').toBeGreaterThan(0);
    expect(CSS.slice(0, at)).not.toContain('data-build-table');
  });

  it('is one `@media (width < 768px)` block from the comment to the end of the file: the brace depth is back to 0 only at the last character', () => {
    expect(afterComment.startsWith('@media (width < 768px) {')).toBe(true);
    let depth = 0;
    const depths = [...afterComment].map((character) => {
      if (character === '{') depth += 1;
      if (character === '}') depth -= 1;
      return depth;
    });
    expect(depths.at(-1)).toBe(0);
    // From the opening brace of the query to just before its closing one the depth is above 0: no second top-level rule follows the block.
    expect(depths.slice(afterComment.indexOf('{'), -1).every((value) => value > 0)).toBe(true);
    expect(afterComment.endsWith('}')).toBe(true);
  });

  it('holds only rules for the build table, one on each line', () => {
    const rules = afterComment.split('\n').slice(1, -1);
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule.trim().startsWith('[data-build-table]'), rule).toBe(true);
  });

  it('is named in no file of src but the table and the style sheet', () => {
    const named = readdirSync(SOURCE_FOLDER, { recursive: true, encoding: 'utf8' })
      .map((path) => path.replaceAll('\\', '/'))
      .filter((path) => /\.(?:tsx?|css)$/.test(path))
      .filter((path) => readFileSync(`${SOURCE_FOLDER}${path}`, 'utf8').includes('data-build-table'))
      .sort();
    expect(named).toEqual(['app/globals.css', 'components/features/estimate-review/build-table.tsx']);
  });
});

/**
 * UX ruling of 20 Dec 2026, 16.7 and 16.8 (AQP-643; DL-926 C3): the attributes that make the card layout and keep the table a table. Attributes only: no class, no text and no element is added, changed or removed (the golden markup above says so). The labels of the
 * two figure cells come from the same names that build the desktop heading (`COUNT_FIELD_NAME`, the unit price's column letter), never typed in a style sheet. The CSS itself is judged in a browser by `tests/e2e/estimate-review-build-phone.spec.ts`.
 */

const GOLDEN_HTML = renderToStaticMarkup(createElement(BuildTable, { letters: LETTERS, nodes: GOLDEN_NODES, totalPrice: '368527.15', warned: new Set(['g-5']) }));
/** The opening tags of one element name, in order (`<tr data-slot="table-row" ...>`). */
const openingTags = (html: string, element: string): string[] => [...html.matchAll(new RegExp(`<${element}(?= )[^>]*>`, 'g'))].map((match) => match[0]);
/** The opening tags of the cells of each body row, in order. */
const rowsOfOpeningTags = (html: string): string[][] => html.split('<tr').slice(1).map((row) => [...row.matchAll(/<td[^>]*>/g)].map((match) => match[0])).filter((cells) => cells.length > 0);

describe('16.7: the table, its groups, rows, headings and cells carry their own roles, and the card layout hooks', () => {
  it('names the table for the style sheet and by role', () => {
    const [table = ''] = openingTags(GOLDEN_HTML, 'table');
    expect(table).toContain('data-build-table=""');
    expect(table).toContain('role="table"');
    expect(GOLDEN_HTML.match(/data-build-table=""/g)).toHaveLength(1);
  });

  it('gives the heading group and the body group the role rowgroup', () => {
    expect(openingTags(GOLDEN_HTML, 'thead')[0]).toContain('role="rowgroup"');
    expect(openingTags(GOLDEN_HTML, 'tbody')[0]).toContain('role="rowgroup"');
  });

  it('gives every row the role row (the heading row, each body row and the total row), and the total row alone its mark', () => {
    const rows = openingTags(GOLDEN_HTML, 'tr');
    expect(rows).toHaveLength(1 + GOLDEN_NODES.length + 1);
    for (const tag of rows) expect(tag).toContain('role="row"');
    expect(rows.filter((tag) => tag.includes('data-build-total=""'))).toHaveLength(1);
    expect(rows.at(-1)).toContain('data-build-total=""');
  });

  it('gives the four heading cells the role columnheader, and every data cell the role cell', () => {
    const heads = openingTags(GOLDEN_HTML, 'th');
    expect(heads).toHaveLength(4);
    for (const tag of heads) expect(tag).toContain('role="columnheader"');
    const cells = openingTags(GOLDEN_HTML, 'td');
    expect(cells).toHaveLength(GOLDEN_NODES.length * 4 + 2);
    for (const tag of cells) expect(tag).toContain('role="cell"');
  });

  it('labels the count cell with the count field\'s name and the price cell with the price\'s column letter of every body row, and no other cell', () => {
    const rows = rowsOfOpeningTags(GOLDEN_HTML);
    expect(rows).toHaveLength(GOLDEN_NODES.length + 1);
    for (const cells of rows.slice(0, -1)) {
      expect(cells).toHaveLength(4);
      expect(cells[0]).not.toContain('data-label');
      expect(cells[1]).not.toContain('data-label');
      expect(cells[2]).toContain('data-label="QTY per Assy"');
      expect(cells[3]).toContain('data-label="BG"');
    }
    for (const tag of rows.at(-1) ?? []) expect(tag).not.toContain('data-label');
  });

  it('takes the price label from the letters it is given, not from a word in the markup', () => {
    const html = renderToStaticMarkup(createElement(BuildTable, { letters: { ...LETTERS, unitPrice: 'ZZ' }, nodes: GOLDEN_NODES, totalPrice: '1', warned: new Set<string>() }));
    expect(html.match(/data-label="ZZ"/g)).toHaveLength(GOLDEN_NODES.length);
    expect(html).not.toContain('data-label="BG"');
  });

  it('keeps the wrapper\'s own region role and its name (the one tab stop of the table)', () => {
    expect(GOLDEN_HTML).toContain('<div data-slot="table-container" role="region" aria-label="How the total is built, scrollable" tabindex="0"');
  });

  it('puts the attributes on the cells and never inside them: an untyped count and an assembly\'s price are still empty cells, and the word is still the bare text', () => {
    const rows = rowsOf(GOLDEN_HTML);
    expect(rows.map((cells) => cells[2])).toEqual(['12.5', '2', '12.5', '', '0', '3']);
    expect(rows.map((cells) => cells[3])).toEqual(['', '', '92,131.79', 'Not available', '0.00', 'Not available']);
  });
});

describe('16.6: the one CSS block draws a card for each row below 768 px, and nothing else', () => {
  const at = CSS.indexOf(`\n${BLOCK_MARKER}`) + 1;
  const block = at > 0 ? CSS.slice(at) : '';
  const rule = (selector: string): string => block.split('\n').find((line) => line.trim().startsWith(selector)) ?? '';

  it('is inside a media query on the width alone, with no other query, no layer and no important', () => {
    expect(block).toContain('@media (width < 768px) {');
    expect(block.match(/@media|@container|@layer|@supports/g)).toEqual(['@media']);
    expect(block).not.toContain('!important');
  });

  it('draws each body row as a grid in the order Sl. No, Part, count, price, with the heading row and the total as the other two rules', () => {
    expect(rule('[data-build-table] > tbody > tr:not([data-build-total]) {')).toContain("grid-template-areas: 'sl part part' 'count count price'");
    expect(rule('[data-build-table] > tbody > tr:not([data-build-total]) {')).toContain('display: grid');
    for (const [child, area] of [['1', 'sl'], ['2', 'part'], ['3', 'count'], ['4', 'price']] as const) {
      expect(rule(`[data-build-table] > tbody > tr:not([data-build-total]) > td:nth-child(${child})`)).toContain(`grid-area: ${area};`);
    }
    expect(rule('[data-build-table] > tbody > tr[data-build-total] {')).toContain('background: var(--surface-2)');
  });

  it('hides the heading row the way the app hides text for assistive technology: clipped to 1 px, never display none and never visibility hidden', () => {
    const head = rule('[data-build-table] > thead');
    expect(head).toContain('position: absolute');
    expect(head).toContain('width: 1px');
    expect(head).toContain('clip: rect(0, 0, 0, 0)');
    expect(block).not.toContain('display: none');
    expect(block).not.toContain('visibility');
  });

  it('draws the label only while the cell has content, from the attribute, with an empty alternative for assistive technology after the plain form', () => {
    const label = rule('[data-build-table] td[data-label]:not(:empty)::before');
    expect(label).toContain('content: attr(data-label); content: attr(data-label) / \'\';');
  });

  it('puts no order, no absolute cell and no reversed flow in a row, so the reading order is the order on the screen', () => {
    expect(block).not.toMatch(/\border:/);
    expect(block).not.toContain('row-reverse');
    expect(block.match(/position:/g)).toHaveLength(1);
  });
});
