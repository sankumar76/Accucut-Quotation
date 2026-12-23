import { ChevronDown } from 'lucide-react';
import { createElement } from 'react';
import { renderToReadableStream, renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CostDetails } from '@/components/features/cost-details/cost-details';
import { CostTree, type CostTreeNode } from '@/components/features/cost-details/cost-tree';
import { Icon } from '@/components/shared/icon';
import { NODE_KIND_ICON, NodeKindIcon } from '@/components/shared/node-kind-icon';
import { NodeKindSpriteIcon } from '@/components/shared/node-kind-sprite-icon';
import { TREE_COLUMN_LAYOUT } from '@/components/shared/tree-column-panel';
import { NODE_KINDS, nodeKindLabel } from '@/lib/estimate/node-kinds';
import type { NodeCostsView } from '@/server/views/schemas/node-costs';

import { buildTree500 } from '../support/builders/tree500';
import { COST_ESTIMATE_ID, COST_FIRST_NODE_ID, createCostWorld } from '../support/cost-details-world';

/**
 * AQP-567 (DEF-200; NFR-009): total blocking time on `/estimates/<code>/costs/1.1.1` went over 200 ms because the page draws all 500 rows of the parts tree and React hydrates them in one task. Two changes, each
 * with its tests here, and no browser:
 *   A. the tree's list (not its panel or summary) is its own Suspense boundary, so React leaves its markup alone in the first pass and hydrates it afterwards in time slices (react-dom, `updateSuspenseComponent`: a complete boundary found while
 *      hydrating is given the offscreen lane, `536870912`, and its children are skipped);
 *   B. the bytes of each row, in the page's HTML and in the server-component payload (the same tree again as `self.__next_f` data), are cut, with every visible value and behaviour kept.
 * The measured sizes of the real payload are in the Dev Record; this file pins the shape that makes them small. Every name is invented.
 */

const LEAD = { id: '00000000-0000-4000-8000-0000000001ed', role: 'LEAD' } as const;
const CODE = 'Q-2099-0002';
const OPEN_SL_NO = '1.1.1';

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

/** The rows in the order the list draws them: a row, then the rows under it, each level in the order of the tree read. */
function readingOrder(nodes: ReadonlyArray<CostTreeNode>): ReadonlyArray<CostTreeNode> {
  const under = (parentId: string | null): ReadonlyArray<CostTreeNode> => nodes.filter((node) => node.parentId === parentId).flatMap((node) => [node, ...under(node.id)]);
  return under(null);
}

async function costDetails(tree: ReadonlyArray<CostTreeNode>) {
  const view: NodeCostsView = await createCostWorld({}).service.getNodeCosts(LEAD, COST_ESTIMATE_ID, COST_FIRST_NODE_ID);
  return createElement(CostDetails, { view, code: CODE, calculatedAt: '05/11/2026, 10:42 IST', tree });
}

const pageHtml = async (): Promise<string> => renderToString(await costDetails(TREE.slice(0, 6)));

describe('AQP-567 A: the list of the parts tree is a Suspense boundary of its own', () => {
  it('is written between a boundary start and a boundary end, which is what lets React hydrate it on its own after the rest of the page', async () => {
    const page = await pageHtml();
    const start = page.indexOf('<!--$-->');
    const end = page.indexOf('<!--/$-->');
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const inside = page.slice(start, end);
    // The list and only the list: its rows are in the boundary, and the panel, its summary and the sprite are not (SQR-567-09).
    expect(inside.includes('<nav aria-label="Parts tree"')).toBe(true);
    expect(inside.includes('data-part-row')).toBe(true);
    for (const outside of ['data-cost-tree', '<summary', '<defs>', 'data-cost-body']) expect(inside.includes(outside)).toBe(false);
    // The panel and its summary open before the boundary and the row's heading and stages follow it, so they hydrate with the page and their buttons work at once.
    expect(page.indexOf('data-cost-tree')).toBeLessThan(start);
    expect(page.indexOf('<summary')).toBeLessThan(start);
    expect(page.indexOf('data-cost-body')).toBeGreaterThan(end);
  });

  it('is one boundary, and it is complete: the tree is read before the page is drawn, so the fallback is never written', async () => {
    const page = await pageHtml();
    expect(page.match(/<!--\$-->/g)?.length).toBe(1);
    expect(page.includes('<!--$!-->')).toBe(false);
    expect(page.includes('<!--$?-->')).toBe(false);
  });
});

/** The Sl. No of the row the cost world opens: its first row. */
const FIRST_SL_NO = '1';
/** The tree of 500 rows, with the name of the row the cost world opens (its first row, 1) as long as a phone's summary line can hold twice over: it wraps there. */
const LONG_NAME = 'Invented bracket assembly with a deliberately long description that cannot fit on one line at a phone width';
const longNameTree = (): ReadonlyArray<CostTreeNode> => TREE.map((node) => (node.slNo === FIRST_SL_NO ? { ...node, label: LONG_NAME } : node));

describe('AQP-567 A, as the server streams it', () => {
  const streamed = async (): Promise<{ readonly shell: string; readonly aside: string }> => {
    const page = await new Response(await renderToReadableStream(await costDetails(longNameTree()))).text();
    const at = page.indexOf('<div hidden id="S:');
    expect(at).toBeGreaterThan(-1);
    return { shell: page.slice(0, at), aside: page.slice(at) };
  };

  it('sends the rows of the list after the rest of the page, as a boundary that completes by itself (React sets a boundary larger than its chunk size aside and fills it in with its own script)', async () => {
    const { shell, aside } = await streamed();
    expect(shell.includes('<!--$?-->')).toBe(true);
    // The shell has no row of the list, and what the Lead came for is in it.
    expect(shell.includes('<nav aria-label="Parts tree"')).toBe(false);
    expect(shell.includes('data-part-row')).toBe(false);
    expect(shell.includes('data-cost-body')).toBe(true);
    expect(shell.includes('Cost details for one row')).toBe(true);
    expect(aside.includes('<nav aria-label="Parts tree"')).toBe(true);
    expect(aside.includes('data-part-row')).toBe(true);
    expect(aside.includes('$RC("B:')).toBe(true);
  });

  it('has the closed panel and its summary, with the open row\'s long name, in the shell, so a phone does not move when the list arrives; only the list is set aside (SQR-567-09)', async () => {
    const { shell, aside } = await streamed();
    // The panel, its summary line (the title, and the open row's number and name) and the sprite are in the first paint, before the row's body.
    const panel = /<details data-cost-tree="" class="[^"]*">(<summary[^>]*>[\s\S]*?<\/summary>)<div class="[^"]*"><!--\$\?--><template id="B:\d+"><\/template><!--\/\$--><\/div><\/details>/.exec(shell);
    expect(panel).not.toBeNull();
    const summary = panel?.[1] ?? '';
    expect(summary.includes('Parts tree')).toBe(true);
    expect(summary).toContain(`· ${FIRST_SL_NO} ${LONG_NAME}`);
    expect(shell.includes('<defs>')).toBe(true);
    expect(shell.indexOf('<summary')).toBeLessThan(shell.indexOf('data-cost-body'));
    // Nothing of the panel is in the aside but the list: the boundary is the list's alone, and has no fallback of its own to hold a height (there is no copied height to go out of date).
    expect(aside.includes('data-cost-tree')).toBe(false);
    expect(aside.includes('<summary')).toBe(false);
    expect(aside.includes('<defs>')).toBe(false);
    expect(shell.includes('min-h-[calc(var(--control-h)+2px)]')).toBe(false);
  });

  it('keeps the row\'s body in its grid column while the list streams: from 1024 px the panel is the first and only thing in column 1, and the body, which follows it, is in column 2 (PRF-567-01)', async () => {
    const { shell } = await streamed();
    // The layout's children, in order, as the shell has them: the sprite (absolute, so out of the grid's placement), then the panel, then the body. There is no placeholder and no boundary mark between them.
    const layout = new RegExp(`<div class="${TREE_COLUMN_LAYOUT.replace(/[[\]()$.|*+?{}^\\]/g, '\\$&')}"><svg aria-hidden="true" width="0" height="0" class="absolute"><defs>[\\s\\S]*?</defs></svg><details data-cost-tree="" class="([^"]*)">[\\s\\S]*?</details><div data-cost-body`).exec(shell);
    expect(layout).not.toBeNull();
    // The tree is placed by order alone: it names no grid column or row. So it lands in the first column of the first row from 1024 px and the body in the second column beside it, and neither names a column, a row,
    // an order, a span or an absolute position that would put it elsewhere at a width.
    const placement = /(^|[\s:])(col-|row-|order-|absolute|fixed|float-|self-|justify-self|place-self)/;
    const panelClasses = layout?.[1] ?? '';
    expect(panelClasses).not.toBe('');
    expect(placement.test(panelClasses)).toBe(false);
    // The layout's columns are the grid the two share from 1024 px, and the panel's own breakpoint classes stay on the panel (sticky, with a height of its own).
    expect(TREE_COLUMN_LAYOUT.includes('min-[1024px]:grid-cols-[var(--tree-w)_minmax(0,1fr)]')).toBe(true);
    expect(panelClasses.includes('min-[1024px]:sticky')).toBe(true);
    // No other element stands before the body in the layout: nothing but the sprite and the panel is written ahead of it.
    expect(shell.includes('<div aria-hidden="true" class="min-h-')).toBe(false);
  });
});

describe('AQP-567 B: what each row of the tree costs', () => {
  const html = renderToStaticMarkup(createElement(CostTree, { code: CODE, nodes: TREE, openSlNo: OPEN_SL_NO }));
  const links = [...html.matchAll(/<a href="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g)].map((match) => ({ slNo: decodeURIComponent((match[1] as string).split('/costs/')[1] as string), tag: match[2] as string, inner: match[3] as string }));
  const visible = (fragment: string): string => fragment.replace(/<title>[^<]*<\/title>/g, '').replace(/<[^>]+>/g, '').trim();

  it('draws every row, in the reading order, with its number and name, the name and shape of its kind and the address of its cost details', () => {
    const expected = readingOrder(TREE);
    expect(links.map((link) => link.slNo)).toEqual(expected.map((node) => node.slNo));
    for (const [index, node] of expected.entries()) {
      const link = links[index] as (typeof links)[number];
      const siblings = TREE.filter((other) => other.parentId === node.parentId);
      expect(visible(link.inner)).toBe(`${node.slNo} ${node.label}`);
      expect(link.inner.includes(`data-node-kind="${node.nodeKind}"`)).toBe(true);
      expect(link.inner.includes(`aria-label="${nodeKindLabel(node, siblings)}"`)).toBe(true);
      expect(link.inner.includes(`<title>${nodeKindLabel(node, siblings)}</title>`)).toBe(true);
    }
    expect(html.match(/<li /g)?.length).toBe(TREE.length);
  });

  it('marks the open row, and only that one, with its fill, weight and bar; no other row carries those classes', () => {
    expect(links.filter((link) => link.tag.includes('aria-current="page"')).map((link) => link.slNo)).toEqual([OPEN_SL_NO]);
    expect(html.match(/shadow-\[inset_4px_0_0_var\(--primary\)\]/g)?.length).toBe(1);
    expect(html.includes('aria-[current=page]')).toBe(false);
    const open = links.find((link) => link.slNo === OPEN_SL_NO) as (typeof links)[number];
    for (const word of ['bg-surface', 'font-semibold', 'shadow-[inset_4px_0_0_var(--primary)]']) expect(open.tag.includes(word)).toBe(true);
  });

  it('writes no ID on the nested lists, which no button controls in this read-only tree', () => {
    expect(html.includes('parts-tree-branch-')).toBe(false);
    expect(html.includes('aria-controls')).toBe(false);
  });

  it('keeps an empty arrow cell on every leaf row, the size of the arrow cell, so the icons of a level line up', () => {
    const leaves = html.match(/<span aria-hidden="true" class="[^"]*" data-branch-arrow="none"><\/span>/g) ?? [];
    expect(leaves.length).toBeGreaterThan(0);
    for (const leaf of leaves) for (const word of ['min-h-(--control-h)', 'w-(--control-h)', 'fine-wide:min-h-(--compact-field-h)', 'fine-wide:w-s-5']) expect(leaf.includes(word)).toBe(true);
    const branches = html.match(/data-branch-arrow="open"/g)?.length ?? 0;
    expect(branches + leaves.length).toBe(TREE.length);
  });

  it('draws every icon as a pointer into one sprite written once: no client component and no copy of the lines in a row', () => {
    expect(html.includes('lucide')).toBe(false);
    // The lines are in the sprite alone (the four kinds and the chevron), and in none of the rows.
    const rows = html.slice(html.indexOf('<details'));
    expect(rows.includes('<path')).toBe(false);
    expect(html.match(/<use /g)?.length).toBe(TREE.length + (html.match(/data-branch-arrow="open"/g)?.length ?? 0));
    const ids = [...html.matchAll(/<g [^>]*id="([^"]+)"/g)].map((match) => match[1] as string);
    expect(ids).toHaveLength(NODE_KINDS.length + 1);
    expect(new Set(ids).size).toBe(ids.length);
    for (const reference of html.matchAll(/<use href="#([^"]+)"/g)) expect(ids).toContain(reference[1]);
  });

  it('gives each kind the lines lucide draws for it, at the stroke and size of the icon it replaces', () => {
    for (const kind of NODE_KINDS) {
      const id = `node-kind-${kind}`;
      const shape = new RegExp(`<g id="${id}"[^>]*>([\\s\\S]*?)</g>`).exec(html)?.[1] ?? '';
      // The very lines lucide draws for the kind: its own markup, between its `svg` tags.
      const lucide = renderToStaticMarkup(createElement(NODE_KIND_ICON[kind]));
      expect(shape).toBe(lucide.slice(lucide.indexOf('>') + 1, lucide.lastIndexOf('</svg>')));
      const group = new RegExp(`<g id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
      expect(group).toContain('stroke-width="1.75"');
      expect(group).toContain('stroke="currentColor"');
      expect(group).toContain('fill="none"');
      expect(group).toContain('stroke-linecap="round"');
      expect(group).toContain('stroke-linejoin="round"');
    }
    const row = links.find((link) => link.slNo === OPEN_SL_NO) as (typeof links)[number];
    const svg = /<svg[^>]*data-node-kind[^>]*>/.exec(row.inner)?.[0] ?? '';
    for (const word of ['width="18"', 'height="18"', 'viewBox="0 0 24 24"', 'role="img"']) expect(svg.includes(word)).toBe(true);
    expect(/<g id="cost-tree-chevron"[^>]*stroke-width="2"/.test(html)).toBe(true);
    expect(/<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><use href="#cost-tree-chevron"><\/use><\/svg>/.test(html)).toBe(true);
  });

  it('gives the arrow of an open branch the lines lucide draws for ChevronDown, at the size and stroke of the arrow it replaces (SQR-567-03 (a))', () => {
    const lucide = renderToStaticMarkup(createElement(Icon, { icon: ChevronDown, size: 'small' }));
    const shape = /<g id="cost-tree-chevron"[^>]*>([\s\S]*?)<\/g>/.exec(html)?.[1] ?? '';
    expect(shape).not.toBe('');
    // The very lines lucide draws, between its svg tags; and the stroke, size and box of its svg on the arrow's.
    expect(shape).toBe(lucide.slice(lucide.indexOf('>') + 1, lucide.lastIndexOf('</svg>')));
    const group = /<g id="cost-tree-chevron"[^>]*>/.exec(html)?.[0] ?? '';
    for (const word of ['stroke-width="2"', 'stroke="currentColor"', 'fill="none"', 'stroke-linecap="round"', 'stroke-linejoin="round"']) {
      expect(group).toContain(word);
      expect(lucide).toContain(word);
    }
    const arrow = /<svg[^>]*><use href="#cost-tree-chevron">/.exec(html)?.[0] ?? '';
    for (const word of ['width="16"', 'height="16"', 'viewBox="0 0 24 24"']) {
      expect(arrow).toContain(word);
      expect(lucide).toContain(word);
    }
  });

  it('draws a row\'s kind icon as NodeKindIcon does on SCR-05 and SCR-06: the same tile, the same name and tooltip, the same size, stroke and lines (SRS-567-05)', () => {
    const attribute = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
    for (const kind of NODE_KINDS) {
      const label = `An invented ${kind.toLowerCase()} label`;
      const own = renderToStaticMarkup(createElement(NodeKindIcon, { kind, label }));
      const sprite = renderToStaticMarkup(createElement(NodeKindSpriteIcon, { kind, label }));
      // The tile: the same span, with the same classes.
      expect(/^<span class="[^"]*">/.exec(sprite)?.[0]).toBe(/^<span class="[^"]*">/.exec(own)?.[0]);
      const ownSvg = /<svg[^>]*>/.exec(own)?.[0] ?? '';
      const spriteSvg = /<svg[^>]*>/.exec(sprite)?.[0] ?? '';
      for (const name of ['width', 'height', 'viewBox', 'role', 'aria-label', 'data-node-kind']) {
        expect(attribute(spriteSvg, name)).toBeDefined();
        expect(attribute(spriteSvg, name)).toBe(attribute(ownSvg, name));
      }
      expect(spriteSvg.includes('aria-hidden')).toBe(false);
      expect(ownSvg.includes('aria-hidden')).toBe(false);
      expect(sprite.includes(`<title>${label}</title>`)).toBe(true);
      expect(own.includes(`<title>${label}</title>`)).toBe(true);
      // The stroke and the lines: the sprite's shape has the stroke the icon has, and the lines of its own markup.
      const group = new RegExp(`<g id="node-kind-${kind}"[^>]*>([\\s\\S]*?)</g>`).exec(html);
      expect(group?.[0]).toContain(`stroke-width="${attribute(ownSvg, 'stroke-width')}"`);
      expect(group?.[1]).toBe(own.slice(own.indexOf('>', own.indexOf('<svg')) + 1, own.lastIndexOf('</svg>')).replace(/<title>[^<]*<\/title>$/, ''));
    }
  });

  it('keeps the sprite out of the way: it takes no room, is not read out and is not inside the foldable panel', () => {
    const sprite = /<svg[^>]*aria-hidden="true"[^>]*><defs>/.exec(html)?.[0] ?? '';
    expect(sprite).toContain('width="0"');
    expect(sprite).toContain('height="0"');
    expect(sprite).toContain('absolute');
    expect(html.indexOf('<defs>')).toBeLessThan(html.indexOf('<details'));
  });

  it('is cut to at most 1,150 bytes of HTML on each row of the 500 (it was 1,666; 1,079 now)', () => {
    expect(html.length / TREE.length).toBeLessThanOrEqual(1150);
  });
});
