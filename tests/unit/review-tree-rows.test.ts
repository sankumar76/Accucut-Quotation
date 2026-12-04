import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TreeRow } from '@/components/features/estimate-review/review-tree-row';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { CostNode, CostsView } from '@/server/views/schemas/costs';

/**
 * DEF-174 slice 3a, "Even rows" (ux-spec 0.41, SCR-06 "Parts tree on SCR-06", LT-2, and the paragraph "Even rows (3a)"): a Lead's row looks like the Engineer's. The first line is the Engineer's (kind tile, number, name,
 * status icon); **every row has the second line**, even a row with no figure; the second line starts at the left edge of the name (the row is one grid of four columns, the link and the second line share them: a grid
 * `subgrid`, so the alignment is by construction and needs no measuring), is one line with no margin above it, has its count at the left and its figure at the right under the status-icon column in tabular
 * numerals, and never changes colour for the open row. Below 1024 px, or with a coarse pointer, the second line is as high as the cost-details link (44 px, NFR-017) for **every** row, so a row without that link is no
 * shorter. The pixels are judged in a browser (`estimate-review-tree.spec.ts`, the "even rows" case). Rendered to markup, no browser. Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

const node = (id: string, slNo: string, nodeKind: NodeKind, figures: CostNode['figures']): CostNode => ({ id, parentId: null, slNo, nodeKind, name: `Name ${slNo}`, count: '2', figures });
const PART = node('p1', '1.1', 'PART', { unitPrice: '12.5', unitPriceUsd: '0.15', unitPriceEur: '0.14' });
const ASSEMBLY = node('m1', '1', 'MAIN_ASSEMBLY', null);

const row = (over: { readonly node?: CostNode; readonly state?: CostsView['state']; readonly selected?: boolean; readonly warned?: boolean } = {}): string =>
  renderToStaticMarkup(createElement(TreeRow, { node: over.node ?? PART, kindLabel: 'Part', state: over.state ?? 'none', code: 'Q-2026-0318', warned: over.warned ?? false, selected: over.selected ?? false, completeness: 'PARTIAL' })).replaceAll('&#x27;', "'");

const secondLine = (html: string): string => html.slice(html.indexOf('data-tree-fig=""'));

describe('the row is one grid, so the second line starts under the name', () => {
  const html = row();

  it('is a grid of four columns (tile, number, name, status icon) and the link takes all four as a subgrid', () => {
    expect(html).toMatch(/^<div data-review-row="" class="[^"]*\bgrid\b[^"]*grid-cols-\[auto_auto_minmax\(0,1fr\)_auto\]/);
    const link = /<a [^>]*class="([^"]*)"/.exec(html)?.[1] ?? '';
    for (const token of ['col-span-4', 'grid', 'grid-cols-subgrid']) expect(link.split(/\s+/), token).toContain(token);
  });

  it('puts the name in the third column and the status icon in the fourth, on the first line (inside the link)', () => {
    const link = html.slice(html.indexOf('<a '), html.indexOf('</a>'));
    expect(link).toContain('data-row-name=""');
    expect(link).toContain('data-completeness="PARTIAL"');
    expect(link.indexOf('data-row-name')).toBeLessThan(link.indexOf('data-completeness'));
  });

  it('starts the second line in the third column (under the name, not under the arrow or the tile) and runs to the last', () => {
    expect(html).toMatch(/<div data-tree-fig="" class="[^"]*\bcol-start-3\b[^"]*\bcol-span-2\b/);
  });

  it('has no margin above the second line: no row gap in the grid and none on the line', () => {
    const root = html.slice(0, html.indexOf('>') + 1);
    expect(root).not.toMatch(/\bgap-y-|\bgap-s-|\bgap-\[/);
    expect(secondLine(html).slice(0, secondLine(html).indexOf('>'))).not.toMatch(/\bmt-|\bpt-|\bmy-/);
  });
});

describe('every row has the second line', () => {
  it('a Part with a figure and an assembly with none both have it, with the count at the left', () => {
    for (const html of [row({ node: PART }), row({ node: ASSEMBLY })]) {
      expect(html).toContain('data-tree-fig=""');
      expect(secondLine(html)).toContain('Count for the whole order: ');
      expect(secondLine(html)).toContain('2 nos');
    }
  });

  it('is as high for the assembly as for the Part: the same line, on a touch layout the same least height as the cost-details link has (44 px) and with a mouse from 1024 px 24 px (WCAG 2.5.8: the standalone link is a target of at least 24 px)', () => {
    for (const html of [row({ node: PART }), row({ node: ASSEMBLY })]) {
      const line = secondLine(html).slice(0, secondLine(html).indexOf('>'));
      expect(line).toContain('min-h-(--control-h)');
      expect(line).toContain('fine-wide:min-h-[24px]');
    }
  });

  it('the assembly has no figure and no cost-details link; the Part has both places', () => {
    expect(secondLine(row({ node: ASSEMBLY }))).not.toContain('View cost details');
    expect(secondLine(row({ node: ASSEMBLY }))).not.toContain('data-tree-figure');
    expect(secondLine(row({ node: PART }))).toContain('View cost details');
    expect(secondLine(row({ node: PART }))).toContain('data-tree-figure=""');
  });
});

describe('the figure is at the right, in tabular numerals, and the line is never a second colour for the open row', () => {
  it('draws the figure last in the line, right-aligned, with tabular numerals', () => {
    const line = secondLine(row({ state: 'current' }));
    const figure = line.indexOf('data-tree-figure=""');
    expect(figure).toBeGreaterThan(line.indexOf('View cost details'));
    expect(line.slice(figure, figure + 160)).toMatch(/ml-auto/);
    expect(line.slice(figure, figure + 160)).toContain('tabular-nums');
    expect(line).toContain('12.50');
  });

  it('keeps the left group (count, the "Quantity 0" mark, the cost-details link) before the figure', () => {
    const line = secondLine(row({ state: 'current', warned: true }));
    expect(line.indexOf('2 nos')).toBeLessThan(line.indexOf('Quantity 0'));
    expect(line.indexOf('Quantity 0')).toBeLessThan(line.indexOf('View cost details'));
    expect(line.indexOf('View cost details')).toBeLessThan(line.indexOf('data-tree-figure=""'));
  });

  it('says a dash with the hidden words "No figure yet" when nothing is calculated, and the italic "Cleared" when the figures are cleared', () => {
    const none = secondLine(row({ state: 'none' }));
    expect(none).toContain('No figure yet');
    expect(none).toContain('—');
    const cleared = secondLine(row({ state: 'out-of-date' }));
    expect(cleared).toMatch(/<span class="italic">Cleared<\/span>/);
  });

  it('draws no US dollar and euro words in the row (the box of the open row says them: "This row")', () => {
    expect(row({ state: 'current' })).not.toContain('In US dollars');
  });

  it('is the same line for the open row: no class of the line changes with `selected`', () => {
    const open = secondLine(row({ selected: true })).replace(/aria-current="true"/g, '');
    expect(open).toBe(secondLine(row({ selected: false })));
  });
});

describe('the server tree and the island draw the rows with this one component', () => {
  it('the island imports it, so the two cannot drift', () => {
    expect(read('src/components/features/estimate-review-edit/review-tree-editor.tsx')).toContain("from '../estimate-review/review-tree-row'");
  });
});

describe('with a mouse from 1024 px the second line is the same height in every row and its link is a target of 24 px (CI run 47388148490: axe target-size, row heights 60, 62, 62)', () => {
  const classesIn = (html: string, marker: string): ReadonlyArray<string> => {
    const from = html.indexOf(marker);
    const open = html.slice(html.lastIndexOf('<', from), html.indexOf('>', from));
    return (/class="([^"]*)"/.exec(open)?.[1] ?? '').split(/\s+/);
  };

  it('the cost-details link is 24 px high with a mouse by its line height (WCAG 2.5.8: the first line is next to it, so the spacing exemption does not apply), and keeps the shared rule of the link (`TOUCH_LINK`) as it is', () => {
    const tokens = (/<a [^>]*class="([^"]*)"/.exec(secondLine(row()))?.[1] ?? '').split(/\s+/);
    expect(tokens).toContain('fine-wide:leading-[24px]');
    for (const token of ['inline-flex', 'min-h-(--control-h)', 'fine-wide:inline', 'fine-wide:min-h-0']) expect(tokens, token).toContain(token);
  });

  it('the figure does not make its row higher than a row with none: its line is 24 px with a mouse, as the second line\'s least height is', () => {
    expect(classesIn(row(), 'data-tree-figure')).toContain('fine-wide:leading-[24px]');
  });
});

describe('the row\'s bottom space is the row\'s, not the second line\'s (CI run 47388148490: touch row heights 88, 92, 92)', () => {
  it('has the 4 px under the row on the row itself, so the second line is as high as its least height whether or not it holds the 44 px cost-details link', () => {
    const html = row();
    const root = html.slice(0, html.indexOf('>') + 1);
    expect(root).toMatch(/\bpb-s-1\b/);
    expect(secondLine(html).slice(0, secondLine(html).indexOf('>'))).not.toMatch(/\bpb-|\bp-s|\bpy-/);
  });
});
