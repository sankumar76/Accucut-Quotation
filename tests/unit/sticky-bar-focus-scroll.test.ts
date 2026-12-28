import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * DEF-235 (AQP-662): keyboard focus onto a control inside a sticky bar (Tab or Shift+Tab onto Calculate in the review bar of SCR-06) scrolled the page 326 to 945 px with no press and no message.
 *
 * **Cause.** `html` has `scroll-padding-top` and `scroll-padding-bottom` set to the height of the sticky bars (`use-sticky-offsets.ts`), so that a focused control is never hidden behind a bar (WCAG 2.4.11). A
 * control that is inside a bar lies in that padding itself: the browser's scroll on focus takes it for a control that is hidden, and scrolls the page until it is clear of the bar, which it cannot be, so the page goes as
 * far as it can. A control of a bar is in view by the bar's own pinning. Its `scroll-margin` on the side of the bar is the padding with its sign changed, so the padding does not count for it.
 *
 * The cases are a browser's (`tests/e2e/estimate-review-sticky-focus.spec.ts`); this reads the stylesheet, as no browser is at hand here, and holds the one place the rule is written to its two numbers: the margin is
 * exactly the padding of the same edge, so one cannot be changed without the other. Every name is invented.
 */

const CSS = readFileSync(fileURLToPath(new URL('../../src/app/globals.css', import.meta.url)), 'utf8').replaceAll('\r\n', '\n');

/** The declaration block of the first rule whose selector list contains `selector`. */
function ruleWith(selector: string): { readonly selectors: string; readonly body: string } {
  const at = CSS.indexOf(selector);
  expect(at, `a rule with the selector ${selector}`).toBeGreaterThanOrEqual(0);
  const open = CSS.indexOf('{', at);
  const close = CSS.indexOf('\n  }', open);
  const start = CSS.lastIndexOf('}', at) + 1;
  return { selectors: CSS.slice(start, open).trim(), body: CSS.slice(open + 1, close).trim() };
}

/** The value of a declaration in a block, whitespace folded to single spaces. */
function valueOf(body: string, property: string): string {
  const match = new RegExp(`${property}:\\s*([^;]+);`).exec(body);
  expect(match, `${property} is declared`).not.toBeNull();
  return (match?.[1] ?? '').replace(/\s+/g, ' ').trim();
}

const html = ruleWith('html {').body;

describe('a control inside a sticky bar is not scrolled for by the page\'s scroll padding (DEF-235)', () => {
  it.each([
    ['bottom', 'scroll-margin-bottom', 'scroll-padding-bottom'],
    ['top', 'scroll-margin-top', 'scroll-padding-top'],
  ])('the %s bar: the control\'s %s is the negative of the page\'s %s, so the padding does not count for it', (edge, margin, padding) => {
    const rule = ruleWith(`[data-sticky-bar='${edge}'] :where(`);
    expect(valueOf(rule.body, margin)).toBe(`calc(-1 * ${valueOf(html, padding)})`);
  });

  it.each(['bottom', 'top'])('the %s bar itself, and every kind of control that can take the focus inside it, has the margin', (edge) => {
    const { selectors } = ruleWith(`[data-sticky-bar='${edge}'] :where(`);
    // The bar is a target too: the review bar takes focus when the page puts it there.
    expect(selectors).toContain(`[data-sticky-bar='${edge}'],`);
    for (const control of ['a', 'button', 'input', 'select', 'textarea', 'summary', '[tabindex]']) {
      expect(selectors, `${control} inside the ${edge} bar`).toMatch(new RegExp(`[(, ]${control.replace(/[[\]]/g, '\\$&')}[,)]`));
    }
  });

  it('each bar has the margin of its own edge only, so a bottom bar does not move the top and a top bar does not move the bottom', () => {
    expect(ruleWith(`[data-sticky-bar='bottom'] :where(`).body).not.toContain('scroll-margin-top');
    expect(ruleWith(`[data-sticky-bar='top'] :where(`).body).not.toContain('scroll-margin-bottom');
  });
});

/**
 * DEF-236 (AQP-663): from 1024 px, keyboard focus onto the first link of the side navigation scrolled the page 6 px at each visit.
 *
 * **Cause.** The same padding, met from outside every bar. The side navigation starts under the top bar, and no other bar is over it (the section strip and the action bars are in the `main` column), but
 * `scroll-padding` holds for the whole width of the window. With the section strip the top padding is 126 px and the first link starts at 120 px, so the browser took it for a hidden control and scrolled the page,
 * which cannot move a link of a pinned column.
 *
 * **Why the padding and not the link's margin.** The `aside` scrolls by itself on a low window, and a negative `scroll-margin` on a link would count in that scroll too and leave the link cut off. So the page's padding
 * is nought while the focus is in the `aside`, and it is back before the browser scrolls for the next control outside it. The browser cases are in `tests/e2e/estimate-review-sticky-focus.spec.ts`.
 */
describe('the page\'s scroll padding does not count while the focus is in the side navigation (DEF-236)', () => {
  const SIDE_NAV = 'html:has(aside[data-on-dark]:focus-within)';
  const SHELL = readFileSync(fileURLToPath(new URL('../../src/components/shared/app-shell.tsx', import.meta.url)), 'utf8');

  it.each(['scroll-padding-top', 'scroll-padding-bottom'])('has no %s then', (padding) => {
    expect(valueOf(ruleWith(`${SIDE_NAV} {`).body, padding)).toBe('0');
  });

  it('names the side navigation that the app shell draws', () => {
    expect(SHELL).toContain('<aside data-on-dark="" ');
  });

  it('gives no control of the side navigation a scroll margin, so the aside\'s own scroll still shows the whole of it', () => {
    const selectorLists = [...CSS.matchAll(/([^{}]*)\{[^{}]*scroll-margin[^{}]*\}/g)].map((match) => match[1] ?? '');
    expect(selectorLists.length, 'the rules that set a scroll margin are read').toBeGreaterThan(0);
    for (const selectors of selectorLists) expect(selectors.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/aside/);
  });
});
