import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TreeRow } from '@/components/features/estimate-review/review-tree-row';
import { TREE_FOOT } from '@/components/shared/tree-chrome';
import { TREE_CARD_STICKY } from '@/components/shared/tree-column-panel';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { CostNode, CostsView } from '@/server/views/schemas/costs';

import { defined } from '../support/defined';

/**
 * DEF-174 slice 3a, "Even rows" (ux-spec 0.41, SCR-06 "Parts tree on SCR-06", LT-2), as amended by the UX ruling of 16 Dec 2026 (`scr06-tree-look-2026-12-16.md`, DEF-216 / AQP-643, C-01, C-02, C-05): a Lead's row looks like the
 * Engineer's. The first line is the Engineer's (kind tile, number, name, status icon). **The second line is two sub-lines, each drawn only when it has something to hold**: sub-line 1 (the count at the left, the "Quantity 0" mark,
 * the figure at the right), 24 px; sub-line 2 (the "View cost details" link, alone, only while the figures are current), 24 px with a mouse from 1024 px and 44 px otherwise. A count that was not typed draws nothing, and an
 * assembly with no count and no figure has no second line at all (TL-1 to TL-5). The sub-lines start at the left edge of the name (the row is one grid of four columns, the link and the sub-lines share them: a grid `subgrid`,
 * so the alignment is by construction and needs no measuring). The pixels are judged in a browser (`estimate-review-tree.spec.ts`, TL-6 to TL-14). Rendered to markup, no browser. Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

const node = (id: string, slNo: string, nodeKind: NodeKind, figures: CostNode['figures'], count: string | null = '2'): CostNode => ({ id, parentId: null, slNo, nodeKind, name: `Name ${slNo}`, count, figures });
const FIGURES = { unitPrice: '12.5', unitPriceUsd: '0.15', unitPriceEur: '0.14' };
const PART = node('p1', '1.1', 'PART', FIGURES);
const ASSEMBLY = node('m1', '1', 'MAIN_ASSEMBLY', null);
const PART_NO_COUNT = node('p2', '1.2', 'PART', FIGURES, null);
const ASSEMBLY_NO_COUNT = node('m2', '2', 'MAIN_ASSEMBLY', null, null);
/** A figured Part whose figure cannot be worked out: its BG is null, or it has no figures at all (QLT-N3-01, QLT-N3-06). */
const PART_NULL_PRICE = node('p3', '1.3', 'PART', { ...FIGURES, unitPrice: null });
const PART_NO_FIGURES = node('p4', '1.4', 'PART', null);
const STATES: ReadonlyArray<CostsView['state']> = ['none', 'out-of-date', 'current'];

/** `status: false` is a row whose status the island has not read yet (no `completeness`); `missing` is a row a refused Recalculate named. The default state is "none": a case that is about a figure passes its state. */
const row = (over: { readonly node?: CostNode; readonly state?: CostsView['state']; readonly selected?: boolean; readonly warned?: boolean; readonly status?: boolean; readonly missing?: boolean } = {}): string =>
  renderToStaticMarkup(
    createElement(TreeRow, {
      node: over.node ?? PART,
      kindLabel: 'Part',
      state: over.state ?? 'none',
      code: 'Q-2026-0318',
      warned: over.warned ?? false,
      selected: over.selected ?? false,
      ...(over.status === false ? {} : { completeness: 'PARTIAL' as const }),
      ...(over.missing === undefined ? {} : { missing: over.missing }),
    }),
  ).replaceAll('&#x27;', "'");

/** Everything from the start of the second line (sub-line 1, then sub-line 2 if it is drawn) to the end of the row. */
const secondLine = (html: string): string => html.slice(html.indexOf('data-tree-fig=""'));
/** Sub-line 1 alone: its element has no `div` inside, so it ends at the first closing `div`. Empty when the row has none. */
const subLine1 = (html: string): string => {
  const from = html.indexOf('data-tree-fig=""');
  return from < 0 ? '' : html.slice(from, html.indexOf('</div>', from));
};
/** Sub-line 2 alone (the link's own line). Empty when the row has none. */
const subLine2 = (html: string): string => {
  const from = html.indexOf('data-tree-cost-link=""');
  return from < 0 ? '' : html.slice(from, html.indexOf('</div>', from));
};
const openingTag = (html: string, marker: string): string => {
  const from = html.indexOf(marker);
  return html.slice(html.lastIndexOf('<', from), html.indexOf('>', from));
};
const dashes = (html: string): number => (html.match(/—/g) ?? []).length;
/** The row without its figure cell, which is the last thing in sub-line 1: from `data-tree-figure` to the end of that line. */
const outsideFigure = (html: string): string => {
  const from = html.indexOf('data-tree-figure=""');
  return from < 0 ? html : html.slice(0, from) + html.slice(html.indexOf('</div>', from));
};

describe('the row is one grid, so the sub-lines start under the name', () => {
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

  it('starts sub-line 1 and sub-line 2 in the third column (under the name, not under the arrow or the tile) and runs to the last', () => {
    expect(html).toMatch(/<div data-tree-fig="" class="[^"]*\bcol-start-3\b[^"]*\bcol-span-2\b/);
    expect(row({ state: 'current' })).toMatch(/<div data-tree-cost-link="" class="[^"]*\bcol-start-3\b[^"]*\bcol-span-2\b/);
  });

  it('has no margin above the sub-lines: no row gap in the grid and none on either line', () => {
    const current = row({ state: 'current' });
    const root = current.slice(0, current.indexOf('>') + 1);
    expect(root).not.toMatch(/\bgap-y-|\bgap-s-|\bgap-\[/);
    for (const marker of ['data-tree-fig=""', 'data-tree-cost-link=""']) expect(openingTag(current, marker), marker).not.toMatch(/\bmt-|\bpt-|\bmy-/);
  });
});

// TL-1, ux ruling 16 Dec 2026 section 1: a count that was not typed is not drawn. No dash, no "Not entered", no hidden words. Since the ruling of 20 Dec 2026 (`scr06-no-dash-2026-12-20.md`, N-1) no dash is drawn anywhere while nothing is calculated.
describe('TL-1: a count that was not typed draws nothing (DEF-216)', () => {
  for (const [what, which] of [['an assembly', ASSEMBLY_NO_COUNT], ['a Part', PART_NO_COUNT]] as const) {
    for (const state of STATES) {
      it(`${what} in the state "${state}" has no count words, no "nos" and no dash outside the figure's cell`, () => {
        const html = row({ node: which, state });
        expect(html).not.toContain('Count for the whole order');
        expect(html).not.toMatch(/\bnos\b/);
        expect(dashes(outsideFigure(html)), 'no dash outside data-tree-figure').toBe(0);
      });
    }
  }

  it('N-1: a Part with nothing calculated, with or without a count, has no dash at all in the row, no figure cell and (with no count) no sub-line 1', () => {
    for (const which of [PART_NO_COUNT, PART]) {
      const html = row({ node: which, state: 'none' });
      expect(dashes(html), which.slNo).toBe(0);
      expect(html, which.slNo).not.toContain('data-tree-figure');
    }
    expect(row({ node: PART_NO_COUNT, state: 'none' })).not.toContain('data-tree-fig');
  });

  it('a typed count is still drawn, with its hidden words, in every state and for both kinds', () => {
    for (const state of STATES) {
      for (const which of [PART, ASSEMBLY]) {
        const line = subLine1(row({ node: which, state }));
        expect(line, state).toContain('Count for the whole order: ');
        expect(line, state).toContain('2 nos');
      }
    }
  });
});

// TL-2, ruling section 1 and 2, N-2 (20 Dec 2026): sub-line 1 is drawn when the row has a count, is warned, or is figured with figures to show (not while nothing is calculated); otherwise it is not drawn at all.
describe('TL-2: no sub-line when there is nothing to put on it (DEF-216)', () => {
  it('an assembly with no count and no figures has no second line in any state: its row is the Engineer\'s row', () => {
    for (const state of STATES) {
      const html = row({ node: ASSEMBLY_NO_COUNT, state });
      expect(html, state).not.toContain('data-tree-fig');
      expect(html, state).not.toContain('data-tree-cost-link');
      expect(html, state).not.toContain('View cost details');
    }
  });

  it('an assembly with a count has the count alone on sub-line 1: no dash and no figure cell, whatever the state', () => {
    for (const state of STATES) {
      const html = row({ node: ASSEMBLY, state });
      const line = subLine1(html);
      expect(line, state).toContain('2 nos');
      expect(line, state).not.toContain('—');
      expect(html, state).not.toContain('data-tree-figure');
      expect(html, state).not.toContain('data-tree-cost-link');
    }
  });

  it('a warned assembly with no count has sub-line 1 for its "Quantity 0" mark alone', () => {
    const html = row({ node: ASSEMBLY_NO_COUNT, state: 'current', warned: true });
    expect(subLine1(html)).toContain('Quantity 0');
    expect(html).not.toContain('Count for the whole order');
  });

  it('N-2: a Part with no count and no warning has no sub-line 1 while nothing is calculated (R-0: the Engineer\'s row), and has it when the figures are cleared and when they are current', () => {
    expect(row({ node: PART_NO_COUNT, state: 'none' })).not.toContain('data-tree-fig');
    for (const state of ['out-of-date', 'current'] as const) expect(row({ node: PART_NO_COUNT, state }), state).toContain('data-tree-fig=""');
  });

  it('N-5: a Part with a count and nothing calculated has the count alone on sub-line 1, as an assembly does: the hidden words and "2 nos", no figure cell, no dash, nothing at the right', () => {
    const html = row({ node: PART, state: 'none' });
    const line = subLine1(html);
    expect(line).toContain('Count for the whole order: ');
    expect(line).toContain('2 nos');
    expect(line).not.toContain('—');
    expect(html).not.toContain('data-tree-figure');
    expect(html).not.toContain('data-tree-cost-link');
    expect(Array.from(line.matchAll(/<span/g))).toHaveLength(2);
  });

  it('N-2: a warned Part with no count and nothing calculated has sub-line 1 for its "Quantity 0" mark alone', () => {
    const html = row({ node: PART_NO_COUNT, state: 'none', warned: true });
    expect(subLine1(html)).toContain('Quantity 0');
    expect(html).not.toContain('data-tree-figure');
  });
});

// TL-3, ruling section 1: the link is drawn only when the figures are current, because that is the only state in which the page it opens has anything to show. It is sub-line 2, after sub-line 1 and not inside it.
describe('TL-3: "View cost details" only while the figures are current, on its own sub-line (DEF-216)', () => {
  it('a Part with nothing calculated, and one with the figures cleared, have no cost-details link', () => {
    for (const state of ['none', 'out-of-date'] as const) {
      const html = row({ node: PART, state });
      expect(html, state).not.toContain('View cost details');
      expect(html, state).not.toContain('data-tree-cost-link');
    }
  });

  it('a Part with current figures has the link, with the row in its hidden name, in an element of its own that comes after sub-line 1 and is not inside it', () => {
    const html = row({ node: PART, state: 'current' });
    expect(html).toContain('View cost details');
    expect(subLine1(html)).not.toContain('View cost details');
    expect(subLine2(html)).toContain('View cost details');
    expect(subLine2(html)).toContain(' for 1.1 Name 1.1');
    expect(html.indexOf('data-tree-cost-link=""')).toBeGreaterThan(html.indexOf('data-tree-fig=""'));
    expect(subLine2(html)).toContain('href="/estimates/Q-2026-0318/costs/1.1"');
  });

  it('an assembly with no figures never has it, in any state', () => {
    for (const state of STATES) expect(row({ node: ASSEMBLY, state }), state).not.toContain('View cost details');
  });

  it('an older assembly record that still holds figures (A1b) is figured and has the link while current', () => {
    const older = node('m3', '3', 'MAIN_ASSEMBLY', FIGURES);
    expect(row({ node: older, state: 'current' })).toContain('View cost details');
  });
});

// TL-4, ruling section 1 and 2: what each cell looks like. Sub-line 1 holds text only (24 px, no target); the link's own line is the target (the link keeps the shared rule and its 24 px line height with a mouse).
describe('TL-4: the figure cell and the heights of the two sub-lines (DEF-216)', () => {
  it('draws the figure of a current row in the figure\'s own weight and colour: semibold, ink, right-aligned in tabular numerals', () => {
    const html = row({ state: 'current' });
    const cell = openingTag(html, 'data-tree-figure=""');
    expect(cell).toMatch(/\bfont-semibold\b/);
    expect(cell).toMatch(/\btext-ink\b/);
    expect(cell).not.toMatch(/\bfont-normal\b|\btext-ink-2\b/);
    expect(cell).toContain('ml-auto');
    expect(cell).toContain('tabular-nums');
    expect(html).toContain('12.50');
  });

  it('N-1: draws nothing where the figure goes while nothing is calculated: no figure cell, no dash, no hidden words in the row (the words are in the link\'s name)', () => {
    for (const which of [PART, PART_NO_COUNT]) {
      const html = row({ node: which, state: 'none' });
      expect(html, which.slNo).not.toContain('data-tree-figure');
      expect(dashes(html), which.slNo).toBe(0);
      expect(html.replace(/aria-label="[^"]*"/, ''), which.slNo).not.toContain('No figure yet');
    }
  });

  // The ruling's N-1 and (c) of master's binding terms: `data-tree-figure` is in the markup only when the state is not "none", for every kind of row and every combination of count and warning.
  it('draws a `data-tree-figure` element only when the state is not "none": a figured row has it in "out-of-date" and "current", never in "none"; an assembly without figures never has it', () => {
    for (const which of [PART, PART_NO_COUNT, PART_NULL_PRICE, PART_NO_FIGURES]) {
      for (const warned of [false, true]) {
        for (const state of STATES) {
          const drawn = row({ node: which, state, warned }).includes('data-tree-figure=""');
          expect(drawn, `${which.slNo} in "${state}"${warned ? ', warned' : ''}`).toBe(state !== 'none');
        }
      }
    }
    for (const state of STATES) expect(row({ node: ASSEMBLY, state, warned: true }), state).not.toContain('data-tree-figure');
  });

  it('keeps the italic "Cleared" of the cleared row as built, and no dash', () => {
    const html = row({ state: 'out-of-date' });
    expect(subLine1(html)).toMatch(/<span class="italic">Cleared<\/span>/);
    expect(dashes(html)).toBe(0);
  });

  // QLT-N3-01 (UX ruling of 20 Dec 2026, section 14 "Amendment 4", F-1 to F-4; DL-919 C4): in "current" a row whose figure cannot be worked out says the italic "Not available" in the same figure cell, never a dash. The test is `=== null`, so a real zero stays a figure.
  describe('QLT-N3-01: a current row whose figure is null says the italic "Not available" in its figure cell (F-1 to F-4)', () => {
    /** What is inside the figure cell: the cell is the last thing in sub-line 1, so it ends where the line does. */
    const cellContent = (html: string): string => /<span data-tree-figure="" class="[^"]*">(.*)<\/span>\s*$/s.exec(subLine1(html))?.[1] ?? '';
    const labelOf = (html: string): string => /<a [^>]*aria-label="([^"]*)"/.exec(html)?.[1] ?? '';
    const NO_FIGURE_ROWS = [
      ['F-1: a figured Part whose unit price is null, with a count', PART_NULL_PRICE],
      ['F-1: a figured Part whose unit price is null, with no count', node('p3', '1.3', 'PART', { ...FIGURES, unitPrice: null }, null)],
      ['F-2: a figured Part with no figures at all, with a count', PART_NO_FIGURES],
      ['F-2: a figured Part with no figures at all, with no count', node('p4', '1.4', 'PART', null, null)],
    ] as const;

    for (const [what, which] of NO_FIGURE_ROWS) {
      it(`${what}: the cell holds the italic words "Not available" and no dash, keeps its own classes, and the cost-details link is still drawn`, () => {
        const html = row({ node: which, state: 'current' });
        expect(cellContent(html)).toBe('<span class="italic">Not available</span>');
        expect(dashes(html), 'no dash in the row').toBe(0);
        expect(html).not.toContain('>—<');
        const tokens = (openingTag(html, 'data-tree-figure=""').match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);
        for (const token of ['font-semibold', 'text-ink', 'ml-auto', 'tabular-nums']) expect(tokens, token).toContain(token);
        expect(html, 'F-4: the cost details are still one press away').toContain('data-tree-cost-link=""');
        expect(subLine2(html)).toContain('View cost details');
      });
    }

    // F-3: a stored zero is the text "0" or "0.00", never null, so it is a figure. A truthiness or numeric test would turn it into the words.
    for (const unitPrice of ['0', '0.00']) {
      it(`F-3: a real zero (unit price '${unitPrice}') is a figure: the cell holds 0.00, not the words, and no dash`, () => {
        const html = row({ node: node('p5', '1.5', 'PART', { ...FIGURES, unitPrice }), state: 'current' });
        expect(cellContent(html)).toBe('0.00');
        expect(html).not.toContain('Not available');
        expect(dashes(html)).toBe(0);
      });
    }

    it('14.2: the row link\'s name is the name of the same row with a figure, with no words added and no sr-only text added', () => {
      const withFigure = row({ node: node('p3', '1.3', 'PART', FIGURES), state: 'current' });
      const withoutFigure = row({ node: PART_NULL_PRICE, state: 'current' });
      expect(labelOf(withoutFigure)).toBe('Part 1.3 Name 1.3, Some inputs entered');
      expect(labelOf(withoutFigure)).toBe(labelOf(withFigure));
      expect(labelOf(withoutFigure)).not.toContain('No figure yet');
      expect(labelOf(withoutFigure)).not.toContain('Not available');
      expect(withoutFigure.match(/sr-only/g)?.length, 'the same number of sr-only spans').toBe(withFigure.match(/sr-only/g)?.length);
    });

    it('F-4: the other states stay as they were: "out-of-date" still says the italic "Cleared", "none" draws no cell, and an assembly without figures has none in "current"', () => {
      for (const which of [PART_NULL_PRICE, PART_NO_FIGURES]) {
        const cleared = row({ node: which, state: 'out-of-date' });
        expect(cellContent(cleared), which.slNo).toBe('<span class="italic">Cleared</span>');
        expect(cleared, which.slNo).not.toContain('Not available');
        const none = row({ node: which, state: 'none' });
        expect(none, which.slNo).not.toContain('data-tree-figure');
        expect(none, which.slNo).not.toContain('Not available');
      }
      const assembly = row({ node: ASSEMBLY, state: 'current' });
      expect(assembly).not.toContain('data-tree-figure');
      expect(assembly).not.toContain('Not available');
    });
  });

  it('makes sub-line 1 24 px least height on every layout and no longer the 44 px control height', () => {
    const tag = openingTag(row({ state: 'current' }), 'data-tree-fig=""');
    expect(tag).toMatch(/\bmin-h-\[24px\]/);
    expect(tag).not.toContain('min-h-(--control-h)');
    expect(tag).not.toContain('fine-wide:min-h-');
  });

  // Amendment 1 (A1.4, A1.6): at 360 and 768 px a row has 256 px, so sub-line 1 wraps once when its boxes do not fit and the figure drops to a line of its own, at the right. These pins keep the wrap from being lost by a later edit.
  it('lets sub-line 1 wrap once, with the figure on its own line at the right (flex-wrap, gap-y-s-1, the figure cell ml-auto)', () => {
    const html = row({ state: 'current' });
    const tokens = openingTag(html, 'data-tree-fig=""').match(/class="([^"]*)"/)?.[1]?.split(/\s+/) ?? [];
    expect(tokens).toContain('flex');
    expect(tokens).toContain('flex-wrap');
    expect(tokens).toContain('gap-y-s-1');
    expect((openingTag(html, 'data-tree-figure=""').match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/)).toContain('ml-auto');
  });

  it('keeps the link\'s own rule (`TOUCH_LINK`: 44 px for a finger and below 1024 px) and its 24 px line with a mouse, and does not give sub-line 2 a height of its own', () => {
    const html = row({ state: 'current' });
    const tokens = (/<a href="\/estimates[^"]*" class="([^"]*)"/.exec(subLine2(html))?.[1] ?? '').split(/\s+/);
    for (const token of ['inline-flex', 'min-h-(--control-h)', 'fine-wide:inline', 'fine-wide:min-h-0', 'fine-wide:leading-[24px]']) expect(tokens, token).toContain(token);
    expect(openingTag(html, 'data-tree-cost-link=""')).not.toMatch(/\bmin-h-|\bh-\[|\bh-\(/);
  });
});

// TL-5: the three cases that pinned the first rule ("every row has the second line", "as high for the assembly as for the Part", "the assembly has no figure and no link; the Part has both places") are replaced by the cases above.
describe('the figure is at the right, in tabular numerals, and the line is never a second colour for the open row', () => {
  it('draws the figure last in sub-line 1, right-aligned, with tabular numerals', () => {
    const line = subLine1(row({ state: 'current' }));
    const figure = line.indexOf('data-tree-figure=""');
    expect(figure).toBeGreaterThan(line.indexOf('nos'));
    expect(line.slice(figure, figure + 160)).toMatch(/ml-auto/);
    expect(line.slice(figure, figure + 160)).toContain('tabular-nums');
    expect(line).toContain('12.50');
  });

  it('keeps the count and the "Quantity 0" mark at the left, before the figure, and the cost-details link after both on its own sub-line', () => {
    const html = row({ state: 'current', warned: true });
    const line = subLine1(html);
    expect(line.indexOf('2 nos')).toBeLessThan(line.indexOf('Quantity 0'));
    expect(line.indexOf('Quantity 0')).toBeLessThan(line.indexOf('data-tree-figure=""'));
    expect(html.indexOf('data-tree-figure=""')).toBeLessThan(html.indexOf('View cost details'));
  });

  it('puts the figure (the italic "Cleared") at the right with nothing at the left when the count was not typed', () => {
    const line = subLine1(row({ node: PART_NO_COUNT, state: 'out-of-date' }));
    expect(line.indexOf('data-tree-figure=""')).toBeGreaterThan(-1);
    expect(line.slice(0, line.indexOf('data-tree-figure=""'))).not.toContain('<span class="tabular-nums">');
    expect(openingTag(line, 'data-tree-figure=""')).toContain('ml-auto');
  });

  it('says the italic "Cleared" when the figures are cleared, and nothing visible in the row when nothing is calculated (N-1, N-3)', () => {
    const cleared = secondLine(row({ state: 'out-of-date' }));
    expect(cleared).toMatch(/<span class="italic">Cleared<\/span>/);
    expect(secondLine(row({ state: 'none' }))).not.toContain('—');
  });

  // N-4 (ruling of 20 Dec 2026 section 4): the words "No figure yet" are said in the row link's accessible name, at its very end, for a figured row in "none" and for no other row. The link's name hides the words inside it from a screen reader, so a span inside it
  // would be silent, and a span in sub-line 1 would bring the sub-line back.
  describe('N-4: the accessible name of the row link ends with "No figure yet" for a figured row while nothing is calculated, and only then', () => {
    const nameOf = (html: string): string => /<a [^>]*aria-label="([^"]*)"/.exec(html)?.[1] ?? '';
    const named = (over: Parameters<typeof row>[0]): string => nameOf(row(over));

    it('puts the words last: after the kind, the number, the name and the status ("Part 1.1 Name 1.1, Some inputs entered, No figure yet")', () => {
      expect(named({ state: 'none' })).toBe('Part 1.1 Name 1.1, Some inputs entered, No figure yet');
    });

    it('puts the words after "Missing inputs" when a refused Recalculate named the row', () => {
      expect(named({ state: 'none', missing: true })).toBe('Part 1.1 Name 1.1, Some inputs entered, Missing inputs, No figure yet');
    });

    it('says them with no status words when the island has not read the tree yet', () => {
      expect(named({ state: 'none', status: false })).toBe('Part 1.1 Name 1.1, No figure yet');
    });

    it('says them whether or not a count was typed', () => {
      expect(named({ node: PART_NO_COUNT, state: 'none' })).toBe('Part 1.2 Name 1.2, Some inputs entered, No figure yet');
    });

    it('adds nothing in "out-of-date" and "current": the row says "Cleared" or the figure, visibly', () => {
      for (const state of ['out-of-date', 'current'] as const) expect(named({ state }), state).toBe('Part 1.1 Name 1.1, Some inputs entered');
    });

    it('adds nothing for an assembly recorded without figures, in any state: it never had a figure cell', () => {
      for (const state of STATES) expect(named({ node: ASSEMBLY, state }), state).not.toContain('No figure yet');
    });

    it('still starts with the kind and says the visible text word for word (WCAG 2.5.3), the words being added after it', () => {
      const html = row({ state: 'none' });
      expect(nameOf(html).startsWith('Part 1.1 Name 1.1')).toBe(true);
    });
  });

  it('draws no US dollar and euro words in the row (the box of the open row says them: "This row")', () => {
    expect(row({ state: 'current' })).not.toContain('In US dollars');
  });

  it('is the same second line for the open row: no class of either sub-line changes with `selected`', () => {
    for (const state of STATES) {
      const open = secondLine(row({ selected: true, state })).replace(/aria-current="true"/g, '');
      expect(open, state).toBe(secondLine(row({ selected: false, state })));
    }
  });
});

describe('the server tree and the island draw the rows with this one component', () => {
  it('the island imports it, so the two cannot drift', () => {
    expect(read('src/components/features/estimate-review-edit/review-tree-editor.tsx')).toContain("from '../estimate-review/review-tree-row'");
  });
});

describe('with a mouse from 1024 px the sub-lines are 24 px and the link is a target of 24 px (CI run 47388148490: axe target-size, row heights 60, 62, 62)', () => {
  it('the cost-details link is 24 px high with a mouse by its line height (WCAG 2.5.8: the first line is next to it, so the spacing exemption does not apply), and keeps the shared rule of the link (`TOUCH_LINK`) as it is', () => {
    const tokens = (/<a href="\/estimates[^"]*" class="([^"]*)"/.exec(secondLine(row({ state: 'current' })))?.[1] ?? '').split(/\s+/);
    expect(tokens).toContain('fine-wide:leading-[24px]');
    for (const token of ['inline-flex', 'min-h-(--control-h)', 'fine-wide:inline', 'fine-wide:min-h-0']) expect(tokens, token).toContain(token);
  });

  it('the figure does not make its row higher than the sub-line\'s least height: its line is 24 px with a mouse', () => {
    expect(openingTag(row({ state: 'current' }), 'data-tree-figure=""')).toContain('fine-wide:leading-[24px]');
  });
});

describe('the row\'s bottom space is the row\'s, not a sub-line\'s (CI run 47388148490: touch row heights 88, 92, 92)', () => {
  it('has the 4 px under the row on the row itself, so each sub-line is as high as its own least height', () => {
    const html = row({ state: 'current' });
    const root = html.slice(0, html.indexOf('>') + 1);
    expect(root).toMatch(/\bpb-s-1\b/);
    for (const marker of ['data-tree-fig=""', 'data-tree-cost-link=""']) expect(openingTag(html, marker), marker).not.toMatch(/\bpb-|\bp-s|\bpy-/);
  });
});

// C-05 (ruling section 4 rules 1 to 3; the browser proof is TL-10 and TL-11 in `estimate-review-tree.spec.ts`): the card is a maximum height, not a fixed one, so it is as tall as its content when that fits and scrolls to its end when it
// does not. Nothing in the chain that draws it may fix a height or clip.
describe('C-05: the tree card is a maximum height with a scroll of its own, never a fixed height or a clip', () => {
  const FIXED_OR_CLIP = /(^|:)(h|min-h)-|overflow-hidden|overflow-clip|overflow-x-hidden/;

  it('the sticky card has a max-height and overflow-y: auto from 1024 px, and no height of its own', () => {
    const classes = TREE_CARD_STICKY.split(/\s+/);
    expect(classes.some((name) => name.startsWith('min-[1024px]:max-h-')), 'a max-height').toBe(true);
    expect(classes).toContain('min-[1024px]:overflow-y-auto');
    for (const name of classes) expect(name, name).not.toMatch(FIXED_OR_CLIP);
  });

  // CI run 49939004993, TL-10: scrollHeight 620 against clientHeight 616 at 1366 x 768. `--sticky-top` is the top bar plus the form's section strip (sticky in the other column), so a card that used it lost about 70 px.
  it('the sticky card counts the top bar alone for its top and its maximum height: `--sticky-top` holds the section strip of the form column, which is beside the card', () => {
    const [top, maxHeight] = [TREE_CARD_STICKY.split(/\s+/).find((name) => name.startsWith('min-[1024px]:top-')), TREE_CARD_STICKY.split(/\s+/).find((name) => name.startsWith('min-[1024px]:max-h-'))];
    expect(top).toBe('min-[1024px]:top-(--topbar-h)');
    expect(maxHeight).toContain('100dvh-var(--topbar-h)');
    expect(maxHeight).not.toContain('--sticky-top');
  });

  // CI run 49984992730, TL-10 at 1024 and 1366 x 768 with the action bar of C-06: scrollHeight 620, clientHeight 609. `--sticky-bottom` is the bar (69 px) plus the hook's 8 px of clearance for a focus ring, and the card also kept
  // its own 16 px: 77 + 16 left 611 px for a card of 622. The card is not a focus target that needs the clearance, so the clearance is its gap above the bar: nothing more is taken (UX ruling 16 Dec 2026, section 4 rule 6, A2.6).
  it('the sticky card ends above the action bar by the bar\'s own clearance and takes no gap of its own on top of it (C-06, TL-10)', () => {
    const maxHeight = defined(TREE_CARD_STICKY.split(/\s+/).find((name) => name.startsWith('min-[1024px]:max-h-')));
    expect(maxHeight).toBe('min-[1024px]:max-h-[calc(100dvh-var(--topbar-h)-var(--sticky-bottom,var(--s-2)))]');
    expect(maxHeight).not.toContain('--s-4');
  });

  it('the card\'s frame and its foot fix no height and clip nothing', () => {
    const frame = read('src/components/features/estimate-review/review-tree.tsx');
    expect(frame.match(/className=("[^"]*"|\{[^}]*\})/g)?.filter((attribute) => FIXED_OR_CLIP.test(attribute)) ?? []).toEqual([]);
    for (const name of TREE_FOOT.split(/\s+/)) expect(name, name).not.toMatch(FIXED_OR_CLIP);
  });
});
