import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CostDetails } from '@/components/features/cost-details/cost-details';
import { ReviewTree } from '@/components/features/estimate-review/review-tree';
import type { CostsView } from '@/server/views/schemas/costs';
import type { NodeCostsView } from '@/server/views/schemas/node-costs';

import { defined } from '../support/defined';
import { COST_ESTIMATE_ID, COST_FIRST_NODE_ID, createCostWorld } from '../support/cost-details-world';
import { createReviewWorld, REVIEW_ESTIMATE_ID } from '../support/review-world';

import { QUANTITY_CASES } from './quantity/quantity-cases';

/**
 * AQP-567 (SQR-567-10): from 1024 px the cost view's parts tree is a column that fills when its list streams in, so on a row whose body is shorter than the window the document has no scrollbar at first and gets one when
 * the list arrives; with classic scrollbars (Windows) the whole page then moved sideways by the bar's width. The document is what scrolls on these pages (the app shell has no scroll container of its own), so the room
 * of the scrollbar is kept on `html`, **for the cost view alone**: `html:has([data-cost-tree])`, where `data-cost-tree` is the mark of the tree's panel, which is in the shell and so in the first paint. No script, no class
 * on another page. The widths and the scrollbar as drawn are the browser's; this file pins the rule, the mark and that nothing else asks for it. Every name is invented.
 */

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const LEAD = { id: '00000000-0000-4000-8000-0000000001ed', role: 'LEAD' } as const;
const CE1 = defined(QUANTITY_CASES.find((candidate) => candidate.id === 'CE-1'));

/** The rules of a stylesheet as `[selector, declarations]`, with comments removed and no nesting (the file's rules at the top level or in one `@layer`). */
function rulesOf(css: string): ReadonlyArray<readonly [string, string]> {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...plain.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)].map((match) => [(match[1] ?? '').trim().replace(/\s+/g, ' '), (match[2] ?? '').trim()] as const);
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === 'generated' ? [] : sourceFiles(path);
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

describe('SQR-567-10: the cost view keeps the room of the scrollbar, so the page does not move sideways when the tree streams in', () => {
  it('asks for it on the document, for a page that has the cost tree\'s panel and no other', () => {
    const asking = rulesOf(read('src/app/globals.css')).filter(([, declarations]) => /scrollbar-gutter\s*:/.test(declarations));
    expect(asking).toHaveLength(1);
    const [selector, declarations] = defined(asking[0]);
    expect(selector).toBe('html:has([data-cost-tree])');
    expect(declarations).toMatch(/^scrollbar-gutter:\s*stable;?$/);
  });

  it('asks for it from 1024 px only: the menu drawer below it locks the page\'s scrolling and adds the bar\'s width as a margin, so the room would be taken twice (SQR-567-13)', () => {
    const plain = read('src/app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(plain).toMatch(/@media \(min-width: 1024px\) \{\s*html:has\(\[data-cost-tree\]\) \{\s*scrollbar-gutter: stable;\s*\}\s*\}/);
  });

  it('is asked for nowhere else: no other stylesheet, and no script or component writes scrollbar-gutter', () => {
    const others = sourceFiles(join(ROOT, 'src'))
      .map((path) => relative(ROOT, path).replaceAll('\\', '/'))
      .filter((name) => name !== 'src/app/globals.css' && /scrollbar-gutter|\[scrollbar-gutter/.test(read(name)));
    expect(others).toEqual([]);
  });

  // That the panel is in the streamed shell, and so in the first paint, is pinned by cost-tree-payload.test.ts ("has the closed panel and its summary ... in the shell"); this renderer does not stream.
  it('marks the cost view\'s tree panel once when the page has a tree and not at all when it has none (SQR-567-14)', async () => {
    const view: NodeCostsView = await createCostWorld({}).service.getNodeCosts(LEAD, COST_ESTIMATE_ID, COST_FIRST_NODE_ID);
    const tree = [{ id: '00000000-0000-4000-8000-000000000001', parentId: null, slNo: '1', nodeKind: 'MAIN_ASSEMBLY', label: 'Invented assembly' }] as const;
    const withTree = renderToStaticMarkup(createElement(CostDetails, { view, code: 'Q-2026-0318', calculatedAt: '05/11/2026, 10:42 IST', tree }));
    expect(withTree.match(/data-cost-tree=""/g)).toHaveLength(1);
    // A cost page with no tree has no column, so nothing to stream and no mark.
    expect(renderToStaticMarkup(createElement(CostDetails, { view, code: 'Q-2026-0318', calculatedAt: '05/11/2026, 10:42 IST' }))).not.toContain('data-cost-tree');
  });

  it('does not reach the Lead\'s review page: its tree has no such mark, and no Suspense boundary of this fix is on it', async () => {
    const costs: CostsView = await createReviewWorld({ rows: CE1.rows, bl: CE1.bl }).service.getCosts(LEAD, REVIEW_ESTIMATE_ID);
    const review = renderToStaticMarkup(
      createElement(ReviewTree, { code: 'Q-2026-0318', state: costs.state, letters: costs.letters, nodes: costs.nodes, warned: new Set<string>(), selectedSlNo: defined(costs.nodes[0]).slNo, edit: true }),
    );
    expect(review).not.toContain('data-cost-tree');
    const marked = sourceFiles(join(ROOT, 'src'))
      .map((path) => relative(ROOT, path).replaceAll('\\', '/'))
      .filter((name) => name.endsWith('.tsx') && /data-cost-tree/.test(read(name)));
    expect(marked).toEqual(['src/components/features/cost-details/cost-tree.tsx']);
  });
});
