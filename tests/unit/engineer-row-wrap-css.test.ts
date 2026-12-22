import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stripComments } from '../support/css-tokens';

/**
 * F-1 and F-1d (UX ruling A5.28, DL-843 C5): the wrapped row of the Engineer's tree (A5.26, A5.27) reaches the phones (below 768 px) and the finger (from 1024 px) as well as the mouse, with the five rules unchanged. A unit
 * test cannot measure a row (`tests/e2e/estimate-tree-wrap-touch.spec.ts` does); what is judged here is what a measurement cannot: the one media query, the five rules in it, that it is unlayered, and that nothing keys the
 * rules on a pointer any more.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const raw = readFileSync(`${ROOT}src/app/globals.css`, 'utf8').replaceAll('\r\n', '\n');
const css = stripComments(raw);

const PRELUDE = '@media (width < 768px), (width >= 1024px) {';
const start = css.indexOf(PRELUDE);
const block = start === -1 ? '' : css.slice(start, css.indexOf('\n}\n', start));

describe('the wrapped row of the Engineer\'s tree reaches the phones and the finger (A5.28.1)', () => {
  it('has the one media query: below 768 px, and from 1024 px with any pointer; 768 to 1023 px is not reached', () => {
    expect(start).toBeGreaterThan(-1);
    expect(css.indexOf(PRELUDE, start + 1), 'one block, not two').toBe(-1);
  });

  it('keeps the five rules of A5.26 and A5.27 as they were, character for character', () => {
    for (const rule of [
      'a[data-part-id] { flex-wrap: wrap; row-gap: var(--s-1); }',
      'a[data-part-id] > [data-sl-no] + span { flex: 1 1 62px; padding-right: 26px; }',
      'a[data-part-id] > [data-completeness] { margin-left: -26px; }',
      'a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; max-width: 100%; }',
      'a[data-part-id]:has(> svg:not([data-completeness])) > [data-completeness] { margin-left: -50px; }',
    ]) {
      expect(block, rule).toContain(rule);
    }
  });

  it('no rule of the Engineer\'s row is keyed on the mouse any more, and the old query is gone', () => {
    expect(css).not.toContain('@media (width >= 1024px) and (pointer: fine) {\n  a[data-part-id]');
    expect(block).not.toContain('pointer');
  });

  it('is unlayered: the utilities of the link are in a layer and lose to it', () => {
    for (const layer of css.matchAll(/^@layer [^{\n]+\{$/gm)) {
      const opens = layer.index ?? 0;
      const closes = css.indexOf('\n}\n', opens);
      expect(opens < start && closes > start, `the block is outside ${layer[0]}`).toBe(false);
    }
  });

  it('says its reach in the comment above it: phones, the finger from 1024 px, and that DEF-229\'s exception is the mouse\'s alone (C5)', () => {
    const comment = /\/\*([^*]|\*(?!\/))*\*\/\s*@media \(width < 768px\), \(width >= 1024px\) \{/.exec(raw)?.[0] ?? '';
    expect(comment).toMatch(/phones/);
    expect(comment).toMatch(/finger/);
    expect(comment).toMatch(/768 to 1023/);
    expect(comment).toMatch(/DEF-229/);
    expect(comment).not.toContain('touch, phones and 768 px are not reached');
  });
});
