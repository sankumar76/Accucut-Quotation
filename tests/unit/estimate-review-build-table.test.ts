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
