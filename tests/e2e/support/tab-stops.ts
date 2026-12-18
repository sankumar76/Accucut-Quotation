import type { Page } from '@playwright/test';

/**
 * Where Tab goes from one control of a page, read from the page's own order (a link, an enabled button or a field that is drawn). Shared by the cases that check the keyboard path of a bar (TL-23, DL-849 (2), DL-857 (1)).
 */

/** The element Tab goes to after the element with `id`, as the page's order has it: its tag, ID and text, or `none` when nothing follows it. */
export const nextStopAfter = (page: Page, id: string): Promise<string> =>
  page.evaluate((from) => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
      (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible',
    );
    const at = candidates.findIndex((element) => element.id === from);
    const next = candidates[at + 1];
    return next === undefined ? 'none' : `${next.tagName.toLowerCase()}#${next.id}:${(next.textContent ?? '').trim().slice(0, 30)}`;
  }, id);

/** The element that has the focus now: its tag, ID and text. */
export const activeNow = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const element = document.activeElement;
    return element === null ? 'none' : `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`;
  });

/**
 * Where the focus is when Tab has gone past the page's last stop: `body` (or no element), `dev-tools` (the development server's overlay host, `<nextjs-portal>`, a direct child of the body: DL-857 (1a), the one element
 * allowed there, and only on the development server), or `page` (any other element: a stop that was inserted, or a host that is not the overlay's).
 */
export const focusAfterTheLastStop = (page: Page): Promise<{ readonly where: 'body' | 'dev-tools' | 'page'; readonly facts: string }> =>
  page.evaluate(() => {
    const element = document.activeElement;
    // The facts are read in the same step as the verdict, so a failure says exactly what was found: the element and its parent (tag and attributes), whether it is in the document, and how many overlay hosts the page has.
    const describe = (node: Element | null): string => (node === null ? 'none' : `${node.tagName.toLowerCase()}[${node.getAttributeNames().map((name) => `${name}="${(node.getAttribute(name) ?? '').slice(0, 40)}"`).join(' ')}]`);
    const facts = `active element ${describe(element)}, its parent ${describe(element?.parentElement ?? null)}, connected ${String(element?.isConnected ?? false)}, ${document.querySelectorAll('nextjs-portal').length} nextjs-portal elements, the body has ${document.body.children.length} children`;
    if (element === null || element === document.body) return { where: 'body' as const, facts };
    return { where: element.tagName === 'NEXTJS-PORTAL' && element.parentElement === document.body ? ('dev-tools' as const) : ('page' as const), facts };
  });
