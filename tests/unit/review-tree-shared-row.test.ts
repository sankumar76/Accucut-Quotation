import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TreeRow } from '@/components/features/estimate-review/review-tree-row';
import { TreeNode } from '@/components/features/estimate-workspace/tree-node';
import type { CostNode } from '@/server/views/schemas/costs';
import type { PartItem } from '@/lib/estimates/tree-client';

/**
 * DEF-174 slice 3a, review QLT-01 (1) and QLT-02 (ux-spec 0.41 LT-2): the first line of a Lead's row is the Engineer's first line, **drawn by the same component** (`TreeRowFace` for what is in the link, `TREE_ROW_LINK`
 * for the link's look), so the two cannot differ: the kind tile, the number, the name, the status icon, and the open row's fill (`--surface-2`) and 4 px bar and the hover fill, which on the white card are the colours that show
 * (the Lead's old `bg-surface` is the card's own white and showed nothing). Rendered to markup, no browser. Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

const PART: PartItem = { id: 'p1', parentId: null, slNo: '1.1', label: 'Top cover', nodeKind: 'PART', completeness: 'PARTIAL', revision: 1 };
const COST: CostNode = { id: 'p1', parentId: null, slNo: '1.1', nodeKind: 'PART', name: 'Top cover', count: '2', figures: null };

const engineer = (selected: boolean): string => renderToStaticMarkup(createElement(TreeNode, { part: PART, kindLabel: 'Part', selected, onChoose: () => undefined }));
const lead = (selected: boolean): string =>
  renderToStaticMarkup(createElement(TreeRow, { node: COST, kindLabel: 'Part', state: 'none', code: 'Q-2026-0318', warned: false, selected, completeness: 'PARTIAL' }));

const linkOf = (html: string): string => html.slice(html.indexOf('<a '), html.indexOf('</a>') + 4);
const classesOf = (tag: string): ReadonlyArray<string> => (/class="([^"]*)"/.exec(tag)?.[1] ?? '').split(/\s+/).filter((token) => token !== '');
const innerOf = (link: string): string => link.slice(link.indexOf('>') + 1, link.lastIndexOf('</a>'));

describe('the first line is the Engineer\'s, by one component', () => {
  it('both rows draw what is in the link with the shared face, and neither keeps its own copy of the tile, number, name and status', () => {
    for (const file of ['src/components/features/estimate-workspace/tree-node.tsx', 'src/components/features/estimate-review/review-tree-row.tsx']) {
      const source = read(file);
      expect(source, file).toContain('<TreeRowFace');
      expect(source, file).toContain('TREE_ROW_LINK');
      expect(source, file).not.toContain('<NodeKindIcon');
      expect(source, file).not.toContain('<CompletenessMark');
    }
  });

  it("what is in the link is the same markup for the same row, but for the three things the Lead's grid needs (pin corrected in this PR, ux ruling A: the Engineer's markup is master's and the Lead adapts): a space between the number and the name, the name marked data-row-name, and the status in one wrapper", () => {
    const [a, b] = [innerOf(linkOf(engineer(false))), innerOf(linkOf(lead(false)))];
    expect(a.length).toBeGreaterThan(100);
    const WRAPPER = '<span class="flex items-center gap-s-2">';
    expect(b).toContain(WRAPPER);
    const unwrapped = b.replace(WRAPPER, '').replace(/<\/span>$/, '');
    const withoutGridParts = unwrapped.replace(' data-row-name=""', '').replace('</span> <span', '</span><span');
    expect(withoutGridParts).toBe(a);
  });

  it("the Engineer's link has none of the three, and so is what it was on master", () => {
    const inner = innerOf(linkOf(engineer(false)));
    expect(inner).not.toContain('data-row-name');
    expect(inner).not.toContain('gap-s-2">');
    expect(inner).not.toContain('</span> <span');
  });

  it("the link has the same look: every class of the Engineer's link is the Lead's but the flex row (and its gap), which the Lead's grid replaces, and the Lead adds only its place in the row's grid", () => {
    const [e, l] = [classesOf(linkOf(engineer(false))), classesOf(linkOf(lead(false)))];
    expect(e.length).toBeGreaterThan(5);
    expect(e).toContain('flex');
    expect(l).not.toContain('flex');
    for (const token of e.filter((token) => token !== 'flex' && token !== 'gap-s-2')) expect(l, token).toContain(token);
    const extra = l.filter((token) => !e.includes(token));
    expect(extra.sort(), `the Lead's extra classes: ${extra.join(' ')}`).toEqual(['col-span-4', 'gap-x-s-2', 'grid', 'grid-cols-subgrid']);
  });
});

describe('QLT-02: the open row and the hover on the white card show', () => {
  it('uses the Engineer\'s open-row fill and 4 px bar and hover fill, and none of the white `bg-surface` that the card is', () => {
    const link = linkOf(lead(true));
    expect(link).toContain('aria-current="true"');
    const tokens = classesOf(link);
    expect(tokens).toContain('aria-[current=true]:bg-surface-2');
    expect(tokens).toContain('aria-[current=true]:shadow-[inset_var(--s-1)_0_0_var(--primary)]');
    expect(tokens).toContain('aria-[current=true]:font-semibold');
    expect(tokens).toContain('hover:bg-surface-2');
    expect(tokens).not.toContain('bg-surface');
    expect(tokens).not.toContain('hover:bg-surface');
    expect(tokens.some((token) => token.startsWith('shadow-[inset_3px'))).toBe(false);
  });

  it('the Engineer\'s link and the Lead\'s open row carry the same attribute, so one rule colours both', () => {
    expect(linkOf(engineer(true))).toContain('aria-current="true"');
    expect(linkOf(lead(true))).toContain('aria-current="true"');
  });
});

describe('WCAG 2.5.3 (axe label-content-name-mismatch): the review link has a name of its own, so what is seen is in it', () => {
  /** What axe reads as the link's visible text: the link's inner markup with the visually hidden words and the `<title>` tooltips taken out and every tag removed (a tag adds no space; only a space in the markup does). */
  const seen = (html: string): string =>
    innerOf(linkOf(html))
      .replace(/<title>[^<]*<\/title>/g, '')
      .replace(/<span class="sr-only">[^<]*<\/span>/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const nameOf = (html: string): string => /aria-label="([^"]*)"/.exec(linkOf(html))?.[1] ?? '';

  it('says the number and the name with a space between them, as the name does ("1.1 Top cover"), so the visible text is part of the name', () => {
    const html = lead(false);
    expect(seen(html)).toBe('1.1 Top cover');
    expect(nameOf(html)).toContain(seen(html));
  });
});
