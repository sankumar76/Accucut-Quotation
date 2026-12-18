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
