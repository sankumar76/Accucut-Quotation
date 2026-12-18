import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stripComments } from '../support/css-tokens';

/**
 * DEF-235 (AQP-662, DL-874): keyboard focus onto a control in a sticky bar made the page jump, because the browser's own scroll for a focused element fought the page's `scroll-padding` (`html` keeps a focused field clear of
 * the bars by `scroll-padding-top: var(--sticky-top)` and `scroll-padding-bottom: var(--sticky-bottom)`, and a control that is IN a bar sits in that padding). The fix is CSS only (0 B of JavaScript): the bar and everything in it
 * carries an equal negative scroll margin on the bar's own edge, which cancels the padding for it and for nothing else. It is keyed on the attribute `use-sticky-offsets.ts` measures, never on a class name, so a bar added later
 * is covered by giving it the attribute. A unit test cannot scroll a page (`tests/e2e/sticky-bar-focus.spec.ts` does); what is judged here is what a measurement cannot: the two rules, their selectors, that they are unlayered
 * and that the four bars of the product carry the attribute.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (relative: string): string => readFileSync(`${ROOT}${relative}`, 'utf8').replaceAll('\r\n', '\n');
const raw = read('src/app/globals.css');
const css = stripComments(raw);

/** The declarations of the one rule whose selector list is exactly `selectors` (one selector per line, at the start of a line). */
function declarationsOf(selectors: string): string {
  const start = css.indexOf(`\n${selectors} {`);
  if (start === -1) return '';
  const open = css.indexOf('{', start);
  return css.slice(open + 1, css.indexOf('}', open)).trim();
}

describe('a control in a sticky bar is not scrolled by the page\'s scroll padding (DEF-235)', () => {
  it('the bottom bar and all of its descendants take a bottom scroll margin that cancels the bottom scroll padding', () => {
    expect(declarationsOf("[data-sticky-bar='bottom'],\n[data-sticky-bar='bottom'] *")).toBe('scroll-margin-bottom: calc(-1 * var(--sticky-bottom, 0px));');
  });

  it('the top bars and all of their descendants take a top scroll margin that cancels the top scroll padding', () => {
    expect(declarationsOf("[data-sticky-bar='top'],\n[data-sticky-bar='top'] *")).toBe('scroll-margin-top: calc(-1 * var(--sticky-top, 0px));');
  });

  it('is keyed on the attribute the page measures, and on no class name', () => {
    expect(read('src/components/shared/use-sticky-offsets.ts')).toContain("const BAR_SELECTOR = '[data-sticky-bar]';");
    const block = css.slice(css.indexOf("[data-sticky-bar='bottom'],"), css.indexOf('}', css.indexOf("[data-sticky-bar='top'],")) + 1);
    expect(block).toContain("[data-sticky-bar='bottom']");
    expect(block).toContain("[data-sticky-bar='top']");
    expect(block).not.toMatch(/(?:^|[\s,>+~])\.[a-z]/);
    expect(block).not.toContain('#');
  });

  it('cancels the very padding the page sets: the same two variables as `html`\'s scroll padding', () => {
    expect(css).toContain('scroll-padding-top: var(--sticky-top, calc(var(--topbar-h) + var(--s-2)));');
    expect(css).toContain('scroll-padding-bottom: var(--sticky-bottom, var(--s-2));');
  });

  it('is unlayered, as the padding it cancels is not inside a layer rule that could lose to it', () => {
    const at = css.indexOf("[data-sticky-bar='bottom'],");
    expect(at).toBeGreaterThan(-1);
    for (const layer of css.matchAll(/^@layer [^{\n]+\{$/gm)) {
      const opens = layer.index ?? 0;
      const closes = css.indexOf('\n}\n', opens);
      expect(opens < at && closes > at, `the rules are outside ${layer[0]}`).toBe(false);
    }
  });

  it('says why in a comment: DEF-235, the fight with the scroll padding, and that a bar is given the attribute', () => {
    const comment = /\/\*([^*]|\*(?!\/))*\*\/\s*\[data-sticky-bar='bottom'\],/.exec(raw)?.[0] ?? '';
    expect(comment).toContain('DEF-235');
    expect(comment).toMatch(/scroll-padding/);
    expect(comment).toMatch(/data-sticky-bar/);
  });
});

describe('the four bars of the product carry the attribute the rules are keyed on', () => {
  it.each([
    ['src/components/shared/header.tsx', 'data-sticky-bar="top"'],
    ['src/components/features/estimate-workspace/section-strip.tsx', 'data-sticky-bar="top"'],
    ['src/components/features/estimate-review/review-actions.tsx', 'data-sticky-bar="bottom"'],
    ['src/components/features/estimate-workspace/calculate-bar.tsx', 'data-sticky-bar="bottom"'],
  ])('%s has %s', (file, attribute) => {
    expect(read(file)).toContain(attribute);
  });

  it('no other file of the product sets the attribute, so a fifth bar is a decision of its own', () => {
    const files = readdirSync(`${ROOT}src`, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.tsx'))
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => /data-sticky-bar="(?:top|bottom)"/.test(read(`src/${file}`)))
      .sort();
    expect(files).toEqual(['components/features/estimate-review/review-actions.tsx', 'components/features/estimate-workspace/calculate-bar.tsx', 'components/features/estimate-workspace/section-strip.tsx', 'components/shared/header.tsx']);
  });
});
