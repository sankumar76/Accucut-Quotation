import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ReviewRowLine } from '@/components/features/estimate-review/review-row-line';
import { TreeRow } from '@/components/features/estimate-review/review-tree-row';
import type { CostsView } from '@/server/views/schemas/costs';

/**
 * CR-02 item 1 (AQP-516, QLT-21): the review shows an Assembly row without a price and without the way to its cost details **only when its calculation was recorded without figures** (made under the rule). A row
 * of an older calculation keeps its figures (A1b: an existing estimate is unchanged until it is recalculated), so its rows still add up to the total.
 */

const LETTERS: CostsView['letters'] = { count: 'H', unitPrice: 'BG', unitPriceUsd: 'BJ', unitPriceEur: 'BK', totalPrice: 'BL', pricePerToolCost: 'BN', approvedPrice: 'BO' };
const FIGURES = { unitPrice: '12.50', unitPriceUsd: '0.15', unitPriceEur: '0.14' };
const node = (nodeKind: 'MAIN_ASSEMBLY' | 'PART', figures: typeof FIGURES | null): CostsView['nodes'][number] => ({ id: 'n1', parentId: null, slNo: '1', nodeKind, name: 'Hopper', count: '2', figures });

const line = (row: CostsView['nodes'][number]): string => renderToStaticMarkup(createElement(ReviewRowLine, { code: 'Q-2026-0001', node: row, state: 'current', letters: LETTERS, warned: false }));
/** The row line in a state other than `current`, with the count the case gives it. */
const lineIn = (row: CostsView['nodes'][number], state: CostsView['state'], warned = false): string => renderToStaticMarkup(createElement(ReviewRowLine, { code: 'Q-2026-0001', node: row, state, letters: LETTERS, warned }));
const textOf = (html: string): string => html.replace(/<[^>]+>/g, '');
const treeRow = (row: CostsView['nodes'][number]): string =>
  renderToStaticMarkup(createElement(TreeRow, { node: row, kindLabel: row.nodeKind === 'PART' ? 'Part' : 'Main Assembly', state: 'current', code: 'Q-2026-0001', warned: false, selected: false }));

describe('the row line under the title of a row', () => {
  it('shows the count and nothing else for an Assembly recorded without figures: no price, no cost details', () => {
    const html = line(node('MAIN_ASSEMBLY', null));
    expect(html).toContain('2 nos');
    expect(html).not.toContain('This row');
    expect(html).not.toContain('/costs/1');
  });

  it('keeps the price and the cost details of an Assembly of an older calculation, as it was', () => {
    const html = line(node('MAIN_ASSEMBLY', FIGURES));
    expect(html).toContain('This row');
    expect(html).toContain('/costs/1');
  });

  it('is unchanged for a Part', () => {
    expect(line(node('PART', FIGURES))).toContain('/costs/1');
  });

  // UX ruling of 20 Dec 2026, 11.1 R-1 to R-6: up to two parts, joined by " · " only when both are present; the figure part carries "This row:"; a missing count draws nothing.
  it('R-2, R-6: reads "This row: ₹ ... (BG) · $ ... · € ... · count 2 nos" with the link when current', () => {
    const html = line(node('PART', FIGURES));
    expect(textOf(html)).toContain('This row: ₹ 12.50 (BG) · $ 0.15 · € 0.14 · count 2 nos');
    expect(html).toContain('View cost details');
  });

  it('R-2, R-6: reads "This row: Cleared · count 2 nos" with no link when cleared', () => {
    const html = lineIn(node('PART', FIGURES), 'out-of-date');
    expect(textOf(html)).toBe('This row: Cleared · count 2 nos');
    expect(html).not.toContain('<a ');
  });

  it('R-2, R-3, R-6: reads "count 2 nos" alone, with no "This row", no dash and no link, when nothing is calculated', () => {
    for (const row of [node('PART', FIGURES), node('PART', null)]) {
      const html = lineIn(row, 'none');
      expect(textOf(html)).toBe('count 2 nos');
      expect(html).not.toContain('—');
      expect(html).not.toContain('<a ');
    }
  });

  it('R-1, R-3: a missing count draws nothing and no separator: "This row: Cleared" alone, and no "count —" in any state', () => {
    const noCount = { ...node('PART', FIGURES), count: null };
    expect(textOf(lineIn(noCount, 'out-of-date'))).toBe('This row: Cleared');
    expect(textOf(lineIn(noCount, 'current'))).toBe('This row: ₹ 12.50 (BG) · $ 0.15 · € 0.14View cost details');
    for (const state of ['none', 'out-of-date', 'current'] as const) expect(lineIn(noCount, state)).not.toContain('count —');
  });

  it('R-5: nothing at all (no paragraph) when there is no figure part, no count part, no warning and no link', () => {
    expect(lineIn({ ...node('PART', FIGURES), count: null }, 'none')).toBe('');
    expect(lineIn({ ...node('MAIN_ASSEMBLY', null), count: null }, 'none')).toBe('');
    expect(lineIn({ ...node('MAIN_ASSEMBLY', null), count: null }, 'current')).toBe('');
  });

  it('R-4: an assembly recorded without figures keeps its count alone in every state, and a warned row keeps its "Quantity 0" mark', () => {
    for (const state of ['none', 'out-of-date', 'current'] as const) {
      expect(textOf(lineIn(node('MAIN_ASSEMBLY', null), state)), state).toBe('count 2 nos');
      expect(textOf(lineIn(node('MAIN_ASSEMBLY', null), state, true)), state).toContain('Quantity 0');
    }
    expect(lineIn({ ...node('PART', FIGURES), count: null }, 'none', true)).toContain('Quantity 0');
  });

  // UX ruling of 20 Dec 2026, 12.2 item 4 (DL-915, DL-916): a figure of the line that cannot be worked out (`null`) says "Not available" in plain text, the sign and the letter staying; no dash is drawn; a figure that is there is as before.
  it('12.2 item 4: a dollar figure of null reads "$ Not available", both reads "$ Not available · € Not available", a rupee figure of null reads "Not available (BG)", and no dash is drawn', () => {
    const withFigures = (figures: { unitPrice: string | null; unitPriceUsd: string | null; unitPriceEur: string | null }) => ({ ...node('PART', FIGURES), figures });
    const read = (html: string): string => textOf(html).replace('View cost details', '');
    expect(read(line(withFigures({ ...FIGURES, unitPriceUsd: null })))).toBe('This row: ₹ 12.50 (BG) · $ Not available · € 0.14 · count 2 nos');
    expect(read(line(withFigures({ ...FIGURES, unitPriceUsd: null, unitPriceEur: null })))).toBe('This row: ₹ 12.50 (BG) · $ Not available · € Not available · count 2 nos');
    expect(read(line(withFigures({ ...FIGURES, unitPrice: null })))).toBe('This row: Not available (BG) · $ 0.15 · € 0.14 · count 2 nos');
    for (const figures of [{ ...FIGURES, unitPriceUsd: null }, { unitPrice: null, unitPriceUsd: null, unitPriceEur: null }]) {
      const html = line(withFigures(figures));
      expect(html).not.toContain('—');
      expect(html, 'plain text: no italic and no hidden words').not.toMatch(/italic|sr-only/);
      expect(html).toContain('View cost details');
    }
    // A figure that is there, and a real 0, are as before.
    expect(read(line(withFigures({ unitPrice: '0', unitPriceUsd: '0.00', unitPriceEur: '0' })))).toBe('This row: ₹ 0.00 (BG) · $ 0.00 · € 0.00 · count 2 nos');
  });

  it('R-7: adds no words for a screen reader (no visually hidden text in the line, in any state)', () => {
    for (const state of ['none', 'out-of-date', 'current'] as const) expect(lineIn(node('PART', FIGURES), state), state).not.toContain('sr-only');
  });

  it('R-6: draws the link in every state only for current, and only for a figured row', () => {
    for (const state of ['none', 'out-of-date'] as const) expect(lineIn(node('PART', FIGURES), state), state).not.toContain('View cost details');
    expect(lineIn(node('MAIN_ASSEMBLY', null), 'current')).not.toContain('View cost details');
  });
});

describe('the cost-details link of the row line (DEF-234, AQP-661: WCAG 2.5.8 target size with a mouse)', () => {
  const link = (): string => /<a [^>]*>/.exec(line(node('PART', FIGURES)))?.[0] ?? '';
  const classes = (): ReadonlyArray<string> => /class="([^"]*)"/.exec(link())?.[1]?.split(' ') ?? [];

  it('is a 24 px high flex box with a mouse from 1024 px (the inline link of TOUCH_LINK is not a box that min-height can grow)', () => {
    expect(classes()).toEqual(expect.arrayContaining(['fine-wide:inline-flex', 'fine-wide:items-center', 'fine-wide:min-h-[24px]']));
    expect(classes(), 'the plain inline look of TOUCH_LINK is replaced, not kept beside it').not.toContain('fine-wide:inline');
    expect(classes(), 'the zero minimum height of TOUCH_LINK is replaced').not.toContain('fine-wide:min-h-0');
  });

  it('keeps the 44 px of a finger and of the phones (TOUCH_LINK is not changed)', () => {
    expect(classes()).toEqual(expect.arrayContaining(['inline-flex', 'min-h-(--control-h)', 'items-center']));
  });
});

describe('the row of the review tree', () => {
  it('has no price and no cost details link for an Assembly recorded without figures, and has both for an older record and for a Part', () => {
    expect(treeRow(node('MAIN_ASSEMBLY', null))).not.toContain('/costs/1');
    expect(treeRow(node('MAIN_ASSEMBLY', FIGURES))).toContain('/costs/1');
    expect(treeRow(node('PART', FIGURES))).toContain('/costs/1');
    expect(treeRow(node('MAIN_ASSEMBLY', null))).toContain('2');
  });
});
