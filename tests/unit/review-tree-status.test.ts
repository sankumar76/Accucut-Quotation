import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { completenessOf } from '@/app/(portal)/estimates/[code]/part-form-seed';
import { ReviewTree } from '@/components/features/estimate-review/review-tree';
import { TreeRow } from '@/components/features/estimate-review/review-tree-row';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { Completeness } from '@/lib/estimates/tree-client';
import type { CostNode } from '@/server/views/schemas/costs';

/**
 * DEF-174 slice 1 (AQP-540): the Lead's and the Admin's parts tree shows each row's status icon and the "Row status" legend, in every status of the estimate, with the Engineer's words (STORY-05.11 AC-4). The status is
 * an input fact (how much of the part's inputs is filled), never a figure: it is joined to the costs view's rows by ID and never enters `CostNode` or the costs schema (NFR-002). A row with no known status draws no icon, and
 * never the "No inputs yet" of a guess. Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

const node = (id: string, parentId: string | null, slNo: string, nodeKind: NodeKind): CostNode => ({ id, parentId, slNo, nodeKind, name: `Name ${slNo}`, count: '2', figures: null });
const NODES: ReadonlyArray<CostNode> = [node('m1', null, '1', 'MAIN_ASSEMBLY'), node('s1', 'm1', '1.1', 'SUB_ASSEMBLY'), node('p1', 's1', '1.1.1', 'PART'), node('p2', 's1', '1.1.2', 'PART')];
const LETTERS = { count: 'H', unitPrice: 'BG', unitPriceUsd: 'BJ', unitPriceEur: 'BK', totalPrice: 'BL', pricePerToolCost: 'BN', approvedPrice: 'BO' };

const WORDS: Record<Completeness, string> = { COMPLETE: 'All inputs entered', PARTIAL: 'Some inputs entered', EMPTY: 'No inputs yet' };
const STATUS: Readonly<Record<string, Completeness>> = { m1: 'PARTIAL', s1: 'COMPLETE', p1: 'EMPTY', p2: 'COMPLETE' };

const row = (completeness: Completeness | undefined, over: { readonly missing?: boolean } = {}): string =>
  renderToStaticMarkup(createElement(TreeRow, { node: node('p1', 's1', '1.1.1', 'PART'), kindLabel: 'Part', state: 'none', code: 'Q-2026-0318', warned: false, selected: false, ...(completeness === undefined ? {} : { completeness }), ...over }));

const tree = (over: { readonly edit?: boolean; readonly completeness?: Readonly<Record<string, Completeness>>; readonly nodes?: ReadonlyArray<CostNode> } = {}): string =>
  renderToStaticMarkup(createElement(ReviewTree, { code: 'Q-2026-0318', state: 'none', letters: LETTERS, nodes: over.nodes ?? NODES, warned: new Set<string>(), selectedSlNo: '1', ...over }));

describe('a row of the review\'s tree shows its status', () => {
  for (const completeness of ['COMPLETE', 'PARTIAL', 'EMPTY'] as const) {
    it(`${completeness}: the icon follows the name on the first line, and the link's own name says the status (and, nothing being calculated, "No figure yet" last: N-4)`, () => {
      const html = row(completeness);
      expect(html).toContain(`data-completeness="${completeness}"`);
      expect(html).toContain(`aria-label="Part 1.1.1 Name 1.1.1, ${WORDS[completeness]}, No figure yet"`);
      expect(html.indexOf('Name 1.1.1</span>')).toBeLessThan(html.indexOf('data-completeness='));
      // The second line (count, figure) is the review's own and is not touched here; nothing is calculated in this state, so there is no cost-details link (UX ruling of 16 Dec 2026, DEF-216).
      expect(html).not.toContain('View cost details');
    });
  }

  it('draws no icon and keeps the old name when the status is not known (the island has not read the tree yet, or the page\'s read failed)', () => {
    const html = row(undefined);
    expect(html).not.toContain('data-completeness');
    expect(html).toContain('aria-label="Part 1.1.1 Name 1.1.1, No figure yet"');
    expect(html).not.toContain('No inputs yet');
  });

  it('says "Missing inputs" in the link\'s name and draws the triangle after the status icon, for a row a refused Recalculate named', () => {
    const html = row('EMPTY', { missing: true });
    expect(html).toContain('aria-label="Part 1.1.1 Name 1.1.1, No inputs yet, Missing inputs, No figure yet"');
    expect(html.indexOf('data-completeness=')).toBeLessThan(html.indexOf('lucide-triangle-alert'));
  });
});

describe('the read-only tree (Approved, Quoted, ignored, and the first paint of an editable one) shows the statuses and the Row status legend', () => {
  it('draws each row\'s own status from the map handed in, by ID', () => {
    const html = tree({ completeness: STATUS });
    for (const [id, completeness] of Object.entries(STATUS)) {
      const slNo = NODES.find((candidate) => candidate.id === id)?.slNo ?? '';
      const link = html.split('<a ').find((part) => part.includes(`>${slNo}</span>`)) ?? '';
      expect(link, id).toContain(`data-completeness="${completeness}"`);
    }
    expect(html.match(/data-completeness=/g)).toHaveLength(NODES.length);
  });

  it('draws the Row status legend after the legend of the row kinds, with the four entries and the Engineer\'s words', () => {
    const html = tree({ completeness: STATUS });
    expect(html).toContain('data-tree-legend');
    expect(html).toMatch(/<section[^>]*aria-label="Row status"[^>]*data-status-legend=""|<section[^>]*data-status-legend=""[^>]*aria-label="Row status"/);
    expect(html.indexOf('data-tree-legend')).toBeLessThan(html.indexOf('data-status-legend'));
    const legend = html.slice(html.indexOf('data-status-legend'));
    for (const words of ['All inputs entered', 'Some inputs entered', 'No inputs yet', 'Missing inputs']) expect(legend).toContain(words);
  });

  it('draws the legend and no icon when the page has no statuses (its read failed): nothing is guessed', () => {
    const html = tree();
    expect(html).toContain('data-status-legend');
    expect(html).not.toContain('data-completeness=');
  });

  it('holds the legend in the foot of an editable tree too, after the invisible "Add main assembly" room, and adds no second reserve', () => {
    const html = tree({ edit: true, completeness: STATUS });
    const foot = html.slice(html.indexOf('Add main assembly'));
    expect(foot).toContain('data-tree-legend');
    expect(foot).toContain('data-status-legend');
    expect(foot.indexOf('data-tree-legend')).toBeLessThan(foot.indexOf('data-status-legend'));
    expect(html.match(/data-review-tree-reserve=""/g)).toHaveLength(NODES.length + 1);
    expect(html.match(/data-status-legend/g)).toHaveLength(1);
  });

  it('draws no row of an empty tree and so no legend (as before)', () => {
    const html = tree({ nodes: [] });
    expect(html).not.toContain('data-status-legend');
  });
});

describe('the map of statuses the page builds from the seed\'s tree (NFR-002: an input fact, joined by ID)', () => {
  const body = { nodes: NODES.map((entry) => ({ id: entry.id, parentId: entry.parentId, slNo: entry.slNo, label: entry.name, nodeKind: entry.nodeKind, completeness: STATUS[entry.id], revision: 1 })), nodeId: null };

  it('reads each row\'s status by its ID', () => {
    expect(completenessOf(body)).toEqual(STATUS);
  });

  it('is undefined for a tree that could not be read, so no icon is drawn', () => {
    expect(completenessOf(undefined)).toBeUndefined();
    expect(completenessOf(null)).toBeUndefined();
    expect(completenessOf({ nodes: [{ id: 'x' }] })).toBeUndefined();
    expect(completenessOf('nothing')).toBeUndefined();
  });

  it('never enters the costs view: the schema of a cost row holds no status, and the page joins the two', () => {
    expect(read('src/server/views/schemas/costs.ts')).not.toMatch(/completeness/i);
    expect(read('src/server/services/estimate-review-service.ts')).not.toMatch(/completeness/i);
  });
});

describe('the editing island draws the same status', () => {
  const source = read('src/components/features/estimate-review-edit/review-tree-editor.tsx');

  it('takes each row\'s status from the tree it holds, which a save updates, and draws none while the tree has not been read', () => {
    expect(source).toMatch(/completeness=\{reading \? undefined : part\.completeness\}/);
  });

  it('draws the Row status legend beside the legend of the row kinds, in the reading state and in the panel', () => {
    // One element (a smaller script), used in the reading state's foot and handed to the panel.
    expect(source.match(/<StatusLegend \/>/g)).toHaveLength(1);
    expect(source).toMatch(/<TreeLegend \/>\s*<StatusLegend \/>/);
    expect(source).toContain('{legends}');
    expect(source).toMatch(/review=\{\{ renderRow, legends, label: treeLabel \}\}/);
    expect(source).not.toMatch(/legends: <TreeLegend \/>/);
  });

  it('adds no prop to the shell or the island: nothing new is sent to the browser as code (the first load of the page is the budget\'s)', () => {
    expect(source).not.toMatch(/readonly completeness\??:/);
    expect(read('src/components/features/estimate-review-edit/review-edit-shell.tsx')).not.toContain('completeness');
  });
});
