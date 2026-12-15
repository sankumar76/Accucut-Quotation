import { createElement } from 'react';
import { renderToReadableStream, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CostDetails } from '@/components/features/cost-details/cost-details';
import type { CostTreeNode } from '@/components/features/cost-details/cost-tree';
import type { NodeCostsView } from '@/server/views/schemas/node-costs';

import { buildTree500 } from '../support/builders/tree500';
import { COST_ESTIMATE_ID, COST_FIRST_NODE_ID, createCostWorld } from '../support/cost-details-world';

/**
 * AQP-567 (DEF-200; NFR-009): total blocking time on `/estimates/<code>/costs/1.1.1` went over 200 ms because the page draws all 500 rows of the parts tree and React hydrates them in one task. Fix, part A (no browser):
 * the tree is its own Suspense boundary, so React leaves its markup alone in the first pass and hydrates it afterwards in time slices (react-dom, `updateSuspenseComponent`: a complete boundary found while
 * hydrating is given the offscreen lane, `536870912`, and its children are skipped). Every name is invented.
 */

const LEAD = { id: '00000000-0000-4000-8000-0000000001ed', role: 'LEAD' } as const;
const CODE = 'Q-2099-0002';

/** The tree of the Lighthouse seed (`scripts/seed-lighthouse-data.ts`): the `tree500` fixture with the kind a migrated tree of that shape has, so the rows have the mix of the real page. */
function seededTree(): ReadonlyArray<CostTreeNode> {
  const { nodes } = buildTree500();
  const parents = new Set(nodes.map((node) => node.parentIndex));
  const idOf = (index: number): string => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
  return nodes.map((node) => ({
    id: idOf(node.index),
    parentId: node.parentIndex === null ? null : idOf(node.parentIndex),
    slNo: node.sl,
    nodeKind: node.depth === 1 ? 'MAIN_ASSEMBLY' : node.depth === 2 && parents.has(node.index) ? 'SUB_ASSEMBLY' : 'PART',
    label: `Invented part ${node.sl}`,
  }));
}

const TREE = seededTree();

async function costDetails(tree: ReadonlyArray<CostTreeNode>) {
  const view: NodeCostsView = await createCostWorld({}).service.getNodeCosts(LEAD, COST_ESTIMATE_ID, COST_FIRST_NODE_ID);
  return createElement(CostDetails, { view, code: CODE, calculatedAt: '05/11/2026, 10:42 IST', tree });
}

const pageHtml = async (): Promise<string> => renderToString(await costDetails(TREE.slice(0, 6)));

describe('AQP-567 A: the parts tree is a Suspense boundary of its own', () => {
  it('is written between a boundary start and a boundary end, which is what lets React hydrate it on its own after the rest of the page', async () => {
    const page = await pageHtml();
    const start = page.indexOf('<!--$-->');
    const end = page.indexOf('<!--/$-->');
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const inside = page.slice(start, end);
    expect(inside.includes('data-cost-tree')).toBe(true);
    expect(inside.includes('Parts tree')).toBe(true);
    // The tree and only the tree: the row's heading and stages are outside, so they hydrate with the page and their buttons work at once.
    expect(inside.includes('data-cost-body')).toBe(false);
    expect(page.indexOf('data-cost-body')).toBeGreaterThan(end);
  });

  it('is one boundary, and it is complete: the tree is read before the page is drawn, so the fallback is never written', async () => {
    const page = await pageHtml();
    expect(page.match(/<!--\$-->/g)?.length).toBe(1);
    expect(page.includes('<!--$!-->')).toBe(false);
    expect(page.includes('<!--$?-->')).toBe(false);
  });
});

describe('AQP-567 A, as the server streams it', () => {
  it('sends the 500 rows after the rest of the page, as a boundary that completes by itself (React sets a boundary larger than its chunk size aside and fills it in with its own script)', async () => {
    const page = await new Response(await renderToReadableStream(await costDetails(TREE))).text();
    const aside = page.indexOf('<div hidden id="S:');
    expect(aside).toBeGreaterThan(-1);
    const shell = page.slice(0, aside);
    expect(shell.includes('<!--$?-->')).toBe(true);
    expect(shell.includes('data-cost-tree')).toBe(false);
    // What the Lead came for is in the first part, and the tree follows it.
    expect(shell.includes('data-cost-body')).toBe(true);
    expect(shell.includes('Cost details for one row')).toBe(true);
    expect(page.slice(aside).includes('data-cost-tree')).toBe(true);
    expect(page.slice(aside).includes('$RC("B:')).toBe(true);
  });
});
