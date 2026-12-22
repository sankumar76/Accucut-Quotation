import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * DL-860 (b1), (b5), (b6), (b7): the one element Tab may reach after the page's last stop, on the development server only, is the overlay's `<nextjs-portal>` as that server draws it (body > script[data-nextjs-dev-overlay="true"]
 * > nextjs-portal, the only portal in the document). The classification runs in the browser, so this guards its source: all four conditions are written, nothing wider is (no `closest`, no other host), the comments say where the
 * portal is, and the production case asserts that the document has no portal and no overlay script.
 */

const read = (relative: string): string => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const stops = read('../e2e/support/tab-stops.ts');
const production = read('../e2e/estimate-review-recalc-error-production.spec.ts');
const development = read('../e2e/estimate-review-recalc-error.spec.ts');

/** The line of the exception's condition. */
const verdict = stops.split('\n').find((line) => line.includes('const isOverlay')) ?? '';

describe('the exception after the last stop (DL-860 (b))', () => {
  it('applies only when the element is a nextjs-portal in the overlay script in the body, and the only portal', () => {
    expect(verdict).toContain("element.tagName === 'NEXTJS-PORTAL'");
    expect(verdict).toContain("parent?.tagName === 'SCRIPT'");
    expect(verdict).toContain("parent.getAttribute('data-nextjs-dev-overlay') === 'true'");
    expect(verdict).toContain('parent.parentElement === document.body');
    expect(verdict).toContain('portals === 1');
  });

  it('is not widened: no closest, no second host, no depth walk', () => {
    expect(stops).not.toContain('.closest(');
    expect(stops).not.toMatch(/while\s*\(/);
    expect(stops.match(/NEXTJS-PORTAL/g)?.length).toBe(1);
  });

  it('says where the portal is: a child of the overlay script, which is a child of the body', () => {
    expect(stops).toContain('script[data-nextjs-dev-overlay="true"]');
    expect(stops).not.toContain('a direct child of the body');
    expect(development).not.toContain('a direct child of the body');
    expect(development).toContain('script[data-nextjs-dev-overlay="true"]');
  });

  it('is checked against the development origin before it is used, and the production case asserts no portal and no overlay script', () => {
    expect(development).toContain("expect(new URL(page.url()).origin, 'the overlay host is allowed on the development server only')");
    expect(production).toContain("page.locator('nextjs-portal')");
    expect(production).toContain("page.locator('script[data-nextjs-dev-overlay]')");
    expect(production).toMatch(/toHaveCount\(0\)/);
  });
});
