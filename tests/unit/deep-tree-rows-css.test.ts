import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stripComments } from '../support/css-tokens';

/**
 * AQP-650 (DEF-223, DEF-225; DL-819, DL-820 C1; UX ruling `scr06-tree-look-2026-12-16.md` Amendment 5, A5.9 with rule 1 as A5.17 changes it): the three looks of the deep rows of the parts tree are rules of the style sheet, keyed on
 * the hooks the shared list already has, so SCR-05, SCR-06 and SCR-07 all take them and no class string is added to a first-load file. A unit test cannot measure a row: the measured values are
 * `tests/e2e/estimate-tree-deep-rows.spec.ts`. What is judged here is what a measurement cannot: that the rules are there, unlayered (the utilities layer would beat a layered rule), on the existing hooks and not on
 * `data-review-tree` alone, and that the sizes they ask for are the tokens.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const css = stripComments(readFileSync(`${ROOT}src/app/globals.css`, 'utf8').replaceAll('\r\n', '\n'));

/** The text of an at-rule's block, from its first line to the closing brace at column 0 (the file's own style: a nested rule is indented). */
function blockOf(prelude: string): string {
  const start = css.indexOf(prelude);
  if (start === -1) return '';
  return css.slice(start, css.indexOf('\n}\n', start));
}

describe('the rules that move a too-wide figure to the left (H), as A5.9 and A5.17 write them', () => {
  it('rule 1 holds the count and the tag of a row that has a figure on one line, and a row with no figure keeps today\'s wrap (C1)', () => {
    expect(css).toContain('[data-tree-fig]:has(> [data-tree-figure]) > :not([data-tree-figure]) { white-space: nowrap; }');
    // The old selector, which also held a count-only row (F-2), is not there.
    expect(css).not.toMatch(/\[data-tree-fig\] > :not\(\[data-tree-figure\]\) \{/);
  });

  it('rule 2 packs a figured line to the end and rule 3 puts the free space before the figure', () => {
    expect(css).toContain('[data-tree-fig]:has(> [data-tree-figure]) { justify-content: flex-end; }');
    expect(css).toContain('[data-tree-fig] > :has(+ [data-tree-figure]) { margin-right: auto; }');
  });
});

describe('DEF-227 (a), ruling A5.21: a count that is alone on its line hangs left when it does not fit, and stays where it is when it does', () => {
  it('a row with no figure and one child (the count) is packed to the end and given the free space after it', () => {
    expect(css).toContain('[data-tree-fig]:not(:has(> [data-tree-figure])):has(> :only-child) { justify-content: flex-end; }');
    expect(css).toContain('[data-tree-fig]:not(:has(> [data-tree-figure])) > :only-child { margin-right: auto; }');
  });
});

describe('look A: below 768 px the rows from level 3 start where level 2 starts (A5.1, A5.9)', () => {
  const block = blockOf('@media (width < 768px) {');

  it('takes the margin, the padding and the line of the list of a row of level 2 or deeper, through the shared list\'s own hooks', () => {
    expect(block).toContain('[data-part-row] [data-part-row] > ul { margin-left: 0; padding-left: 0; border-left-width: 0; }');
  });
});

describe('look M: from 1024 px with a finger the nesting stays, the step is 5 px and the deep rows are 12 px (A5.1, A5.9)', () => {
  const block = blockOf('@media (width >= 1024px) and (not (pointer: fine)) {');

  it('keeps the step to 4 px of margin and the 1 px line, from level 3', () => {
    expect(block).toContain('[data-part-row] [data-part-row] > ul { margin-left: var(--s-1); }');
  });

  it('sets the name and the figure of a deep row to the label size, 12 px and 16 px, and nothing smaller (T9)', () => {
    expect(block).toContain('[data-part-row] [data-part-row] > ul [data-sl-no] + span,');
    expect(block).toContain('[data-part-row] [data-part-row] > ul [data-tree-figure] { font-size: var(--fs-label); line-height: var(--lh-label); }');
  });
});

describe('where the rules are', () => {
  it('are unlayered: none of them is inside an @layer block', () => {
    for (const marker of ['[data-tree-fig]:has(> [data-tree-figure])', '@media (width < 768px) {', '@media (width >= 1024px) and (not (pointer: fine)) {']) {
      const at = css.indexOf(marker);
      expect(at, marker).toBeGreaterThan(-1);
      // A layer block starts with `@layer name {` at column 0 and ends with the next `}` at column 0.
      for (const layer of css.matchAll(/^@layer [^{\n]+\{$/gm)) {
        const opens = layer.index ?? 0;
        const closes = css.indexOf('\n}\n', opens);
        expect(opens < at && closes > at, `${marker} is outside the block ${layer[0]}`).toBe(false);
      }
    }
  });

  it('are not keyed on data-review-tree alone, and the ruling\'s old A4.6 selector is not used', () => {
    const rules = [blockOf('@media (width < 768px) {'), blockOf('@media (width >= 1024px) and (not (pointer: fine)) {')].join('\n');
    expect(rules).not.toContain('data-review-tree');
  });

  it('no size below the label size is written in the rules: no px font size of 11 or less', () => {
    const rules = [blockOf('@media (width < 768px) {'), blockOf('@media (width >= 1024px) and (not (pointer: fine)) {')].join('\n');
    expect(rules).not.toMatch(/font-size:\s*(?:\d|1[01])px/);
  });
});
