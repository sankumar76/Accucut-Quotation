import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ReviewInputsGroup } from '@/components/features/estimate-review/review-inputs-group';
import { ReviewTree } from '@/components/features/estimate-review/review-tree';
import { TREE_CLEARED_LINE, TREE_NOT_CALCULATED_LINE } from '@/components/features/estimate-review/review-texts';
import { FORM_AREA_TITLE, FORM_AREA_TITLE_ID } from '@/components/features/estimate-workspace/estimate-texts';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { CostNode, CostsView } from '@/server/views/schemas/costs';

/**
 * DEF-174 slice 3a (AQP-540; ux-spec 0.41 LT-1, LT-7 and "Figure sentence: ruled"): the Lead's and the Admin's parts tree is the SCR-05 card: the head is "Parts tree" with the row count at its right (plain text, no
 * control in the head), the list is a `nav` named "Parts tree, N rows", the figure sentence is at the FOOT after both legends (with the cleared line or the not-calculated line directly after it), and the form block is a
 * group named "Parts and inputs". The panel stays a `details` element until slice 3b swaps it (LT-6). Rendered to markup, no browser. Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

const node = (id: string, parentId: string | null, slNo: string, nodeKind: NodeKind): CostNode => ({ id, parentId, slNo, nodeKind, name: `Name ${slNo}`, count: '2', figures: null });
const NODES: ReadonlyArray<CostNode> = [node('m1', null, '1', 'MAIN_ASSEMBLY'), node('s1', 'm1', '1.1', 'SUB_ASSEMBLY'), node('p1', 's1', '1.1.1', 'PART')];
const LETTERS = { count: 'H', unitPrice: 'BG', unitPriceUsd: 'BJ', unitPriceEur: 'BK', totalPrice: 'BL', pricePerToolCost: 'BN', approvedPrice: 'BO' };
const SENTENCE = "Each figure is that row's own BG. The count for the whole order (QTY per Assy) is shown beside it and is already included. The estimate total adds every row's BG.";

/** The markup with its apostrophes as written (React escapes `'` as `&#x27;`), so a sentence is looked for as it is said. */
const tree = (over: { readonly state?: CostsView['state']; readonly edit?: boolean; readonly nodes?: ReadonlyArray<CostNode> } = {}): string =>
  renderToStaticMarkup(createElement(ReviewTree, { code: 'Q-2026-0318', state: over.state ?? 'none', letters: LETTERS, nodes: over.nodes ?? NODES, warned: new Set<string>(), selectedSlNo: '1', ...(over.edit === undefined ? {} : { edit: over.edit }) })).replaceAll('&#x27;', "'");

const summaryOf = (html: string): string => html.slice(html.indexOf('<summary'), html.indexOf('</summary>'));

describe('LT-1: the card head is "Parts tree" with the row count at its right', () => {
  it('says the row count in plain text in the summary: "3 rows", "1 row"', () => {
    expect(summaryOf(tree())).toContain('Parts tree');
    expect(summaryOf(tree())).toContain('3 rows');
    expect(summaryOf(tree({ nodes: [node('m1', null, '1', 'MAIN_ASSEMBLY')] }))).toContain('1 row');
    expect(summaryOf(tree({ nodes: [node('m1', null, '1', 'MAIN_ASSEMBLY')] }))).not.toContain('1 rows');
  });

  it('has no control in the head (a control inside a summary is nested-interactive for axe): no button, link, input or role', () => {
    const summary = summaryOf(tree());
    for (const forbidden of ['<button', '<a ', '<input', '<select', 'role=', 'tabindex']) expect(summary, forbidden).not.toContain(forbidden);
  });

  it('is the SCR-05 card: the same radius, surface and shadow as `Card`, the head as `CardHeader` and the body padding as `CardContent`', () => {
    const html = tree();
    const details = html.slice(0, html.indexOf('>') + 1);
    expect(details).toContain('rounded-lg');
    expect(details).toContain('shadow-card');
    expect(details).not.toContain('rounded-md');
    expect(summaryOf(html)).toContain('gap-s-3');
    expect(summaryOf(html)).toContain('md:px-s-5');
    expect(html).toContain('md:p-s-5');
  });

  it('keeps the panel a `details` element open at every width for now (the swap and the fold belong to slice 3b, LT-6)', () => {
    expect(tree()).toMatch(/^<details open="" data-review-tree=""/);
  });
});

describe('LT-1: the list is a nav named with the count', () => {
  it('names the nav "Parts tree, 3 rows" and "Parts tree, 1 row"', () => {
    expect(tree()).toContain('<nav aria-label="Parts tree, 3 rows"');
    expect(tree({ nodes: [node('m1', null, '1', 'MAIN_ASSEMBLY')] })).toContain('<nav aria-label="Parts tree, 1 row"');
  });

  it('names the island\'s nav the same way: the panel takes the label and the island hands it the count', () => {
    expect(read('src/components/features/estimate-workspace/tree-panel.tsx')).toContain('review?.label ?? TREE_TITLE');
    expect(read('src/components/features/estimate-review-edit/review-tree-editor.tsx')).toMatch(/review=\{\{ renderRow, legends, label: /);
  });
});

describe('the figure sentence is at the foot, after both legends', () => {
  for (const edit of [false, true]) {
    it(`${edit ? 'an editable tree' : 'a read-only tree'}: the list, the row kinds, the row status, then the sentence; nothing of it above the list`, () => {
      const html = tree({ edit });
      expect(html).toContain(SENTENCE);
      expect(html.indexOf(SENTENCE)).toBeGreaterThan(html.indexOf('</nav>'));
      expect(html.indexOf(SENTENCE)).toBeGreaterThan(html.indexOf('data-tree-legend'));
      expect(html.indexOf(SENTENCE)).toBeGreaterThan(html.indexOf('data-status-legend'));
      expect(html.match(/Each figure is that row/g)).toHaveLength(1);
    });
  }

  it('says the cleared line directly after it while the figures are cleared, and not the not-calculated line', () => {
    const html = tree({ state: 'out-of-date' });
    expect(html.indexOf(TREE_CLEARED_LINE)).toBeGreaterThan(html.indexOf(SENTENCE));
    expect(html).not.toContain(TREE_NOT_CALCULATED_LINE);
  });

  it('says "No figures yet. They appear after Calculate." directly after it while nothing is calculated', () => {
    const html = tree({ state: 'none' });
    expect(TREE_NOT_CALCULATED_LINE).toBe('No figures yet. They appear after Calculate.');
    expect(html.indexOf(TREE_NOT_CALCULATED_LINE)).toBeGreaterThan(html.indexOf(SENTENCE));
    expect(html).not.toContain(TREE_CLEARED_LINE);
  });

  it('says only the sentence while the figures are current', () => {
    const html = tree({ state: 'current' });
    expect(html).toContain(SENTENCE);
    expect(html).not.toContain(TREE_CLEARED_LINE);
    expect(html).not.toContain(TREE_NOT_CALCULATED_LINE);
  });

  it('is in the island\'s foot too: the same element in the reading state and in the panel', () => {
    const island = read('src/components/features/estimate-review-edit/review-tree-editor.tsx');
    expect(island).toContain('TreeFootNotes');
    expect(read('src/components/features/estimate-review/review-tree.tsx')).toContain('export function TreeFootNotes');
  });
});

describe('LT-7: the form block is a group named "Parts and inputs"', () => {
  const html = renderToStaticMarkup(createElement(ReviewInputsGroup, { className: 'min-w-0' }, createElement('p', null, 'the form')));

  it('keeps the address `#row-inputs`, is a group named by a visually hidden title, and holds its children', () => {
    expect(html).toContain('id="row-inputs"');
    expect(html).toContain('role="group"');
    expect(html).toContain(`aria-labelledby="${FORM_AREA_TITLE_ID}"`);
    expect(html).toMatch(new RegExp(`<h2 id="${FORM_AREA_TITLE_ID}" class="sr-only">${FORM_AREA_TITLE}</h2>`));
    expect(html).toContain('the form');
  });

  it('is a card from 768 to 1023 px as SCR-05 draws its form area (`Card`: radius, border, surface, shadow, the card\'s padding) and has none of it on a phone or from 1024 px', () => {
    const tag = html.slice(0, html.indexOf('>') + 1);
    for (const token of ['md:max-lg:rounded-lg', 'md:max-lg:border', 'md:max-lg:border-border', 'md:max-lg:bg-surface', 'md:max-lg:shadow-card', 'md:max-lg:p-s-5']) expect(tag, token).toContain(token);
    // Nothing unconditional: the card look is only inside the 768 to 1023 px range.
    expect(tag).not.toMatch(/(^|\s)(border|rounded-lg|shadow-card|bg-surface|p-s-5)(\s|")/);
  });

  it('LT-7 and the picture box: with the card the Lead\'s form is laid out as the Engineer\'s, so the picture box follows the hint again (146, 130, 114 px) and the "unframed" flag is gone', () => {
    for (const file of ['src/components/features/estimate-workspace/part-fields.tsx', 'src/components/features/estimate-workspace/picture-slot.tsx', 'src/components/features/estimate-workspace/part-form-ghost.tsx']) {
      expect(read(file), file).not.toContain('unframed');
    }
  });

  it('is what both the server page and the island draw, so a first paint and the island are the same block', () => {
    expect(read('src/components/features/estimate-review/estimate-review.tsx')).toContain('<ReviewInputsGroup');
    expect(read('src/components/features/estimate-review-edit/review-tree-editor.tsx')).toContain('<ReviewInputsGroup');
  });
});
