import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stripComments } from '../support/css-tokens';

/**
 * TL-22 and TL-23 (UX ruling A2.10, A2.12, A2.13; DL-844 C7, DL-847): the failed-Recalculate message and the busy line that follows it are rows of the action bar of their own, by CSS alone (no markup change, 0 B of JavaScript).
 * A unit test cannot measure a row (`tests/e2e/estimate-review-recalc-error.spec.ts` does); what is judged here is what a measurement cannot: that the rules are the ruling's, unlayered (the utilities of the alert are in a layer and
 * would beat a layered rule), and that the busy-line rule sets only the properties an idle sr-only paragraph ignores: a `display`, `position`, `margin`, `padding`, `width` or `height` there would un-hide the empty line.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const raw = readFileSync(`${ROOT}src/app/globals.css`, 'utf8').replaceAll('\r\n', '\n');
const css = stripComments(raw);

const WRAPPER = ".review-action-bar > div:has(> [data-slot='alert'])";
const ALERT = ".review-action-bar > div > [data-slot='alert']";

/** The declarations of the one rule whose selector is `selector` (exactly, at the start of a line). */
function declarationsOf(selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
  if (start === -1) return '';
  const open = css.indexOf('{', start);
  return css.slice(open + 1, css.indexOf('}', open)).trim();
}

describe('the message is the first row of the bar (A2.10.2, A2.12 item 4, A2.13.2)', () => {
  it('the wrapper that holds it stops being a box, and the button gets its own width back', () => {
    expect(declarationsOf(WRAPPER)).toBe('display: contents;');
    expect(declarationsOf(`${WRAPPER} > button`)).toBe('width: auto;');
  });

  it('the alert is the first row: order -2, the whole inner width, 8 by 12 px, 12 on 16 px, a 16 px icon, a five-line clamp painted only', () => {
    expect(declarationsOf(ALERT)).toBe('order: -2; flex: 0 0 100%; min-width: 0; padding: var(--s-2) var(--s-3); gap: var(--s-2); font-size: var(--fs-label); line-height: var(--lh-label);');
    expect(declarationsOf(`${ALERT} > svg`)).toBe('width: 16px; height: 16px; margin-top: 0;');
    expect(declarationsOf(`${ALERT} [data-slot='alert-description']`)).toBe('display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; overflow: hidden;');
  });

  it('below 768 px the button keeps the grow the bar gives every other item', () => {
    expect(css).toMatch(/@media \(max-width: 767px\) \{\n {2}\.review-action-bar > div:has\(> \[data-slot='alert'\]\) > button \{ flex: 1 1 auto; \}\n\}/);
  });
});

describe('the busy line is a row between the message and the buttons (A2.13.2)', () => {
  const line = declarationsOf(`${WRAPPER} > p`);

  it('is order -1 and the whole inner width, so it falls between the message (-2) and the buttons (0)', () => {
    expect(line).toBe('order: -1; flex: 0 0 100%; min-width: 0;');
  });

  it('sets nothing the idle sr-only paragraph would show: no display, position, margin, padding, width, height or type', () => {
    expect(line).not.toMatch(/(?:^|;)\s*(?:display|position|margin|padding|width|height|font-size|line-height|color)\s*:/);
  });
});

describe('where the rules are', () => {
  it('are unlayered: none of them is inside an @layer block', () => {
    const at = css.indexOf(`\n${WRAPPER} { display: contents; }`);
    expect(at).toBeGreaterThan(-1);
    for (const layer of css.matchAll(/^@layer [^{\n]+\{$/gm)) {
      const opens = layer.index ?? 0;
      const closes = css.indexOf('\n}\n', opens);
      expect(opens < at && closes > at, `the rules are outside ${layer[0]}`).toBe(false);
    }
  });

  it('say their reach in a comment: A2.10, A2.12, A2.13, and that the busy-line rule never sets display, position, margin, padding, width or height', () => {
    const comment = /\/\*([^*]|\*(?!\/))*\*\/\s*\.review-action-bar > div:has\(> \[data-slot='alert'\]\) \{ display: contents; \}/.exec(raw)?.[0] ?? '';
    expect(comment).toContain('A2.13');
    expect(comment).toMatch(/never set display, position, margin, padding, width or height/);
  });
});
