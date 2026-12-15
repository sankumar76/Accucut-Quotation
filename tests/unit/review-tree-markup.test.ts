import { ChevronDown } from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ReviewTree } from '@/components/features/estimate-review/review-tree';
import { Icon } from '@/components/shared/icon';
import { NodeKindIcon } from '@/components/shared/node-kind-icon';
import { NODE_KINDS } from '@/lib/estimate/node-kinds';
import type { CostsView } from '@/server/views/schemas/costs';

import { defined } from '../support/defined';
import { createReviewWorld, REVIEW_ESTIMATE_ID } from '../support/review-world';

import { QUANTITY_CASES } from './quantity/quantity-cases';

/**
 * AQP-567 (DEF-200, SQR-567-03 (c)): the read-only parts tree is shared (`PartsTreeList`), and the cost view's fix changed two things in it that the Lead's review tree also draws: the empty arrow cell of a leaf row no
 * longer centres what it does not hold, and a list with no arrow button writes no `id`. QA proved by a one-off markup comparison with `master` that these are the only differences and that the icons are the same.
 * This file keeps that proof: the review tree as the page first draws it (`edit` false) and as it holds the island's place (`edit` true: the same read-only list, with the reserves), with invented rows.
 */

const LEAD = { id: '00000000-0000-4000-8000-0000000001ed', role: 'LEAD' } as const;
const CE1 = defined(QUANTITY_CASES.find((candidate) => candidate.id === 'CE-1'));

async function reviewTree(edit: boolean): Promise<string> {
  const costs: CostsView = await createReviewWorld({ rows: CE1.rows, bl: CE1.bl }).service.getCosts(LEAD, REVIEW_ESTIMATE_ID);
  return renderToStaticMarkup(
    createElement(ReviewTree, { code: 'Q-2026-0318', state: costs.state, letters: costs.letters, nodes: costs.nodes, warned: new Set<string>(), selectedSlNo: defined(costs.nodes[0]).slNo, edit }),
  );
}

describe.each([
  ['the first paint', false],
  ['the island\'s place', true],
])('AQP-567 SQR-567-03 (c): the review tree, %s', (_name, edit) => {
  it('keeps the size classes on the empty arrow cell of a leaf row and gives it no flex or centring class', async () => {
    const markup = await reviewTree(edit);
    const leaves = [...markup.matchAll(/<span aria-hidden="true" class="([^"]*)" data-branch-arrow="none"><\/span>/g)].map((match) => (match[1] ?? '').split(/\s+/));
    expect(leaves.length).toBeGreaterThan(0);
    for (const classes of leaves) {
      expect(classes).toEqual(expect.arrayContaining(['min-h-(--control-h)', 'w-(--control-h)', 'fine-wide:min-h-(--compact-field-h)', 'fine-wide:w-s-5']));
      for (const centring of ['flex', 'items-center', 'justify-center', 'shrink-0']) expect(classes).not.toContain(centring);
    }
  });

  it('writes no id on a nested list and no aria-controls, which no button of a read-only tree names', async () => {
    const markup = await reviewTree(edit);
    expect(markup).toContain('<ul');
    expect(markup).not.toMatch(/<ul[^>]*\sid=/);
    expect(markup).not.toContain('parts-tree-branch-');
    expect(markup).not.toContain('aria-controls');
  });

  it('draws the same icons as before: lucide\'s own kind icon on every row and lucide\'s chevron on every branch, with no sprite', async () => {
    const markup = await reviewTree(edit);
    expect(markup).not.toContain('<use');
    const kindIcons = [...markup.matchAll(/<svg[^>]*data-node-kind="([A-Z_]+)"[^>]*>[\s\S]*?<\/svg>/g)];
    expect(kindIcons.length).toBeGreaterThan(0);
    for (const [svg, kind] of kindIcons) {
      const label = /aria-label="([^"]*)"/.exec(svg)?.[1];
      expect(NODE_KINDS.some((known) => known === kind)).toBe(true);
      const expected = renderToStaticMarkup(createElement(NodeKindIcon, { kind: defined(NODE_KINDS.find((known) => known === kind)), ...(label === undefined ? {} : { label }) }));
      expect(expected).toContain(svg);
      expect(svg).toContain('class="lucide');
    }
    const chevron = renderToStaticMarkup(createElement(Icon, { icon: ChevronDown, size: 'small' }));
    const open = markup.match(/data-branch-arrow="open"/g)?.length ?? 0;
    expect(open).toBeGreaterThan(0);
    expect(markup.split(chevron).length - 1).toBe(open);
  });
});
