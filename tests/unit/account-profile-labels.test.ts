import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { AccountScreen } from '@/components/features/account/account-screen';

/**
 * AQP-647 (DEF-220; DL-816 (1)): SCR-23 "Account", the profile card. The mock-up (`docs/03-ux/screens/SCR-23.html`, `screens.css` `dl.meta`) is a two-column grid,
 * `max-content 1fr`, with a 16 px column gap: the label column is as wide as its widest label (about 36 px for "E-mail") and every value starts 52 px after the labels'
 * left edge. #1130 turned the dead class `md:w-24` into `md:w-[96px]`, which draws: a 96 px label column and a value 112 px away. The label must have no fixed width from
 * `md`. Below `md` the label stays above its value, as it did at N (DL-816 (1): that stacking is a separate item). The geometry itself is read in
 * `tests/e2e/account.spec.ts` at 768, 1024 and 1366 px. Every name is invented.
 */

const markup = renderToStaticMarkup(
  createElement(AccountScreen, { name: 'Priya Nair', email: 'priya.nair@example.test', roleLabel: 'Engineer', mustChange: false }),
);

/** The class list of the first element with this tag, or of the first `<div>` directly inside the `<dl>` for `row`. */
function classesOf(pattern: RegExp): string[] {
  const found = pattern.exec(markup);
  if (found === null) throw new Error(`no element for ${String(pattern)}`);
  return (found[1] ?? '').split(/\s+/).filter((word) => word !== '');
}

const list = (): string[] => classesOf(/<dl class="([^"]*)"/);
const row = (): string[] => classesOf(/<dl [^>]*><div class="([^"]*)"/);
const labels = (): string[][] => [...markup.matchAll(/<dt class="([^"]*)"/g)].map((match) => (match[1] ?? '').split(/\s+/));
const values = (): string[][] => [...markup.matchAll(/<dd class="([^"]*)"/g)].map((match) => (match[1] ?? '').split(/\s+/));

/** A class that gives an element a width of its own at any size: `w-`, `min-w-`, `max-w-`, `basis-`, `size-`, fixed or in brackets, under any variant. */
const FIXED_WIDTH = /^(?:[\w-]+:)*(?:w|min-w|max-w|basis|size)-/;

describe('AQP-647 / DEF-220: the profile labels on SCR-23 take the mock-up\'s grid from md', () => {
  it('shows the three labels and their values', () => {
    expect(labels()).toHaveLength(3);
    expect(values()).toHaveLength(3);
    for (const text of ['Name', 'E-mail', 'Role', 'Priya Nair', 'priya.nair@example.test', 'Engineer']) expect(markup).toContain(text);
  });

  it('the label has no width of its own at any size (md:w-24 became md:w-[96px] in #1130)', () => {
    for (const classes of labels()) expect(classes.filter((word) => FIXED_WIDTH.test(word))).toEqual([]);
    for (const classes of labels()) expect(classes).not.toContain('md:shrink-0');
  });

  it('from md the list is the mock-up\'s grid, max-content then the rest, with the 16 px column gap', () => {
    const classes = list();
    expect(classes).toContain('md:grid');
    expect(classes).toContain('md:grid-cols-[max-content_1fr]');
    expect(classes).toContain('md:gap-x-s-4');
  });

  it('from md the rows add no box of their own, so the labels share one column and the values start at one place', () => {
    expect(row()).toContain('md:contents');
    expect(row()).not.toContain('md:flex-row');
  });

  it('below md nothing changed since N: a column of rows, the label above its value', () => {
    expect(list()).toEqual(expect.arrayContaining(['flex', 'flex-col', 'gap-s-3']));
    expect(row()).toEqual(expect.arrayContaining(['flex', 'min-w-0', 'flex-col', 'gap-s-1']));
  });
});
