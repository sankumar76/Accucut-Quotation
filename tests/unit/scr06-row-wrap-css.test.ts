import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stripComments } from '../support/css-tokens';

/**
 * AQP-653 (F-2; UX ruling `scr06-tree-look-2026-12-16.md` Amendment 5, A5.29; decision DL-850 C5, C7, C13): the Lead's row (SCR-06) wraps by its own width, in CSS only (0 B of JavaScript, no markup change). A unit test cannot measure a row:
 * the measured values are `tests/e2e/estimate-tree-deep-rows.spec.ts`. What is judged here is what a measurement cannot: that the 18 `@container` blocks are there with the limits the arithmetic of the ruling gives (the row width under which
 * the name column would be under 41 px), that each block's chain of `[data-part-row]` is as long as its level, that the five consumer rules hold the fallbacks that make a row that does not wrap "byte for byte as it is", that the rules
 * are unlayered (a utility class would beat a layered rule) and that the comment above them says what they reach.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const raw = readFileSync(`${ROOT}src/app/globals.css`, 'utf8').replaceAll('\r\n', '\n');
const css = stripComments(raw);

interface Block {
  readonly limit: number;
  readonly selector: string;
  readonly declarations: string;
}

/** Every `@container (width < Npx) { selector { declarations } }` of the file, each written on one line. */
const blocks: ReadonlyArray<Block> = Array.from(css.matchAll(/^@container \(width < ([^)]*)\) \{ ([^{}]+) \{ ([^{}]*) \} \}$/gm)).map((match) => ({
  limit: Number.parseFloat(match[1] ?? ''),
  selector: (match[2] ?? '').trim(),
  declarations: (match[3] ?? '').trim(),
}));

const chain = (depth: number): string => Array.from({ length: depth }, () => '[data-part-row]').join(' ');
const TRIANGLE_HAS = ':has(> a > span:last-child > svg:not([data-completeness]))';

const plain = blocks.filter((block) => !block.selector.includes(':has('));
const triangle = blocks.filter((block) => block.selector.includes(':has('));

describe('the 18 container blocks of the Lead\'s row (A5.29.3)', () => {
  it('are 18: eight for a plain row (level 3 to 10) and ten for a row with the triangle (level 1 to 10)', () => {
    expect(plain).toHaveLength(8);
    expect(triangle).toHaveLength(10);
    expect(blocks).toHaveLength(18);
    expect((css.match(/@container/g) ?? []).length, 'no other container query is written').toBe(18);
  });

  it('hold the limit 112 + 14 x level for a plain row, level 3 to 10: 154, 168, 182, 196, 210, 224, 238, 252 px', () => {
    expect(plain.map((block) => block.limit)).toEqual([3, 4, 5, 6, 7, 8, 9, 10].map((level) => 112 + 14 * level));
    expect(plain.map((block) => block.limit)).toEqual([154, 168, 182, 196, 210, 224, 238, 252]);
  });

  it('hold the limit 136 + 14 x level for a row with the triangle, level 1 to 10: 150, 164, 178, 192, 206, 220, 234, 248, 262, 276 px', () => {
    expect(triangle.map((block) => block.limit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => 136 + 14 * level));
    expect(triangle.map((block) => block.limit)).toEqual([150, 164, 178, 192, 206, 220, 234, 248, 262, 276]);
  });

  it('take a :where() chain of as many [data-part-row] as the level (a row of level L is inside L of them, so the block of level d reaches every row of level d and deeper), on the row\'s children', () => {
    for (const [index, block] of plain.entries()) {
      const level = index + 3;
      expect(block.selector, `plain, level ${level}`).toBe(`:where(${chain(level)}) [data-review-row] > *`);
    }
    for (const [index, block] of triangle.entries()) {
      const level = index + 1;
      expect(block.selector, `triangle, level ${level}`).toBe(`:where(${chain(level)}) [data-review-row]${TRIANGLE_HAS} > *`);
    }
  });

  it('have :has() in the triangle blocks only (it makes each of them more specific than every plain block, so a row in both takes the 50 px values)', () => {
    expect(plain.every((block) => !block.selector.includes(':has('))).toBe(true);
    expect(triangle.every((block) => block.selector.includes(TRIANGLE_HAS))).toBe(true);
  });

  it('have no var() in their prelude (a container query cannot read a custom property)', () => {
    for (const match of css.matchAll(/^@container [^{]*\{/gm)) expect(match[0], match[0]).not.toContain('var(');
  });

  it('write the wrapped values: a flex link, a row gap of one step, the name alone on its line, the cost line over all four columns, 4 px of padding, and the 26 px (50 px with the triangle) the icon takes, given back by a negative margin', () => {
    for (const block of plain) {
      expect(block.declarations).toBe('--lw-d: flex; --lw-g: var(--s-1); --lw-n: 1 1 100%; --lw-c: 1 / -1; --lw-l: var(--s-1); --lw-p: 26px; --lw-m: -26px;');
    }
    for (const block of triangle) {
      expect(block.declarations).toBe('--lw-d: flex; --lw-g: var(--s-1); --lw-n: 1 1 100%; --lw-c: 1 / -1; --lw-l: var(--s-1); --lw-p: 50px; --lw-m: -50px;');
    }
  });
});

describe('the five consumer rules hold today\'s value as the fallback, so a row that does not wrap is as it is (A5.29.3, DL-850 C13)', () => {
  it('each row is a container of its inline size', () => {
    expect(css).toContain('[data-review-row] { container-type: inline-size; }');
  });

  it('the link is a grid (the subgrid of the row) unless the block says flex, with no row gap of its own (normal is 0 in a grid) and flex-wrap, which a grid ignores', () => {
    expect(css).toContain('[data-review-row] > a[data-row-link] { display: var(--lw-d, grid); flex-wrap: wrap; row-gap: var(--lw-g, normal); }');
  });

  it('the name keeps flex: 1 1 0% (flex-1) and no padding', () => {
    expect(css).toContain('[data-review-row] > a[data-row-link] > [data-row-name] { flex: var(--lw-n, 1 1 0%); padding-right: var(--lw-p, 0px); }');
  });

  it('the status wrapper keeps no margin, and only when it holds the status icon', () => {
    expect(css).toContain('[data-review-row] > a[data-row-link] > span:last-child:has(> [data-completeness]) { margin-left: var(--lw-m, 0px); }');
  });

  it('the figure line and the cost-details link keep columns 3 and 4 and no padding', () => {
    expect(css).toContain('[data-review-row] > :is([data-tree-fig], [data-tree-cost-link]) { grid-column: var(--lw-c, 3 / span 2); padding-left: var(--lw-l, 0px); }');
  });

  it('the fallbacks are the five values the markup\'s classes give today: grid, 1 1 0%, 0px, 3 / span 2, 0px', () => {
    const fallbacks = Array.from(css.matchAll(/var\(--lw-[a-z], ([^)]*)\)/g)).map((match) => match[1]);
    for (const value of ['grid', '1 1 0%', '0px', '3 / span 2']) expect(fallbacks, value).toContain(value);
    // Every consumer's fallback, by variable.
    const byName = new Map(Array.from(css.matchAll(/var\((--lw-[a-z]), ([^)]*)\)/g)).map((match) => [match[1] ?? '', match[2] ?? ''] as const));
    expect(Object.fromEntries(byName)).toEqual({ '--lw-d': 'grid', '--lw-g': 'normal', '--lw-n': '1 1 0%', '--lw-p': '0px', '--lw-m': '0px', '--lw-c': '3 / span 2', '--lw-l': '0px' });
  });
});

describe('where the rules are (C5)', () => {
  it('are unlayered: none of them is inside an @layer block', () => {
    for (const marker of ['[data-review-row] { container-type: inline-size; }', '@container (width < 154px)', '@container (width < 150px)']) {
      const at = css.indexOf(marker);
      expect(at, marker).toBeGreaterThan(-1);
      for (const layer of css.matchAll(/^@layer [^{\n]+\{$/gm)) {
        const opens = layer.index ?? 0;
        const closes = css.indexOf('\n}\n', opens);
        expect(opens < at && closes > at, `${marker} is outside the block ${layer[0]}`).toBe(false);
      }
    }
  });

  it('the comment above the block says what it reaches ("Every look is reached"): every look, the Lead\'s rows only, by the row\'s own width; and the A5.26 block no longer says the Lead\'s row is not reached', () => {
    expect(raw).toContain('A5.29');
    expect(raw).toMatch(/Every look is reached \(mouse, finger, phones\)/);
    expect(raw).toContain('the Lead\'s row is the A5.29 block\'s');
    expect(raw).not.toContain('the Lead\'s row (a grid, no data-part-id), touch, phones and 768 px are not reached');
  });
});
