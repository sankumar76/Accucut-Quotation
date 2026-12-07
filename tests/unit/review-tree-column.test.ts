import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReviewColumnFirstPaint } from '@/components/features/estimate-review/review-column-first-paint';
import { ReviewTreeLocked } from '@/components/features/estimate-review-edit/review-tree-locked';
import { ReviewTreeColumn } from '@/components/features/estimate-review-edit/review-tree-column';
import type { TreeWidth } from '@/components/features/estimate-workspace/use-tree-width';
import type { CostsView } from '@/server/views/schemas/costs';

import { defined } from '../support/defined';
import { createReviewWorld, REVIEW_ESTIMATE_ID } from '../support/review-world';

import { QUANTITY_CASES } from './quantity/quantity-cases';

/**
 * DEF-174 slice 3b (AQP-540; UX spec 0.41 SCR-06 "Parts tree on SCR-06", LT-6): the Lead's and the Admin's parts tree is where the Engineer's is at each width: from 1024 px a persistent column (with the room for the
 * "Tree width" button and the handle), from 768 px a column with a "Parts tree" button that shows and hides it, below 768 px a full-width button that opens it as a drawer. What is pinned here is the structure and the
 * one thing the review adds to the Engineer's code: **the inputs block is never inside the tree's column**, so showing, hiding, toggling or resizing the column cannot unmount a form with text in it that is not saved
 * (the added check of DL-548; the browser proof is `tests/e2e/estimate-review-tree-area.spec.ts`). The widths and the drawer's focus are judged in a browser. Every name is invented.
 */

const viewport = vi.hoisted(() => ({ current: 'desktop' as 'phone' | 'tablet' | 'desktop' }));

vi.mock('@/components/shared/use-viewport', () => ({ useViewport: () => viewport.current }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }), usePathname: () => '/estimates/Q-2026-0318' }));

const LEAD = { id: '00000000-0000-4000-8000-0000000001ed', role: 'LEAD' } as const;
const CE1 = defined(QUANTITY_CASES.find((candidate) => candidate.id === 'CE-1'));

const RESIZE: TreeWidth = { width: 320, ceiling: 400, workspaceWidth: null, preview: () => undefined, commit: () => undefined };

const text = (html: string): string =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function column(selected: { slNo: string; name: string; kindLabel: string } | null = { slNo: '1.4', name: 'Top cover', kindLabel: 'Part' }): string {
  const tree = ({ headAction }: { readonly headAction: ReactNode }): ReactNode => createElement('nav', { 'aria-label': 'Parts tree' }, 'THE TREE', headAction);
  return renderToStaticMarkup(createElement(ReviewTreeColumn, { selected, resize: RESIZE, announce: () => undefined, controlsReady: false, renderTree: tree }));
}

beforeEach(() => {
  viewport.current = 'desktop';
});

describe('LT-6: the review column at each width', () => {
  it('1024 px and wider: the column is persistent, as tall as the page row so the panel can stick, with the Tree width button\'s place held and no toggle button', () => {
    const html = column();
    expect(html).toMatch(/<div id="parts-tree-column" class="[^"]*\blg:self-stretch\b[^"]*"/);
    expect(html).toMatch(/<div id="parts-tree-panel" class="[^"]*\blg:flex-1\b[^"]*">/);
    expect(html).toContain('THE TREE');
    expect(html).toContain('data-tree-width-slot');
    expect(html).not.toContain('aria-expanded');
    expect(html).not.toContain('aria-haspopup');
  });

  it('768 to 1023 px: a "Parts tree" button shows and hides the panel (aria-expanded, aria-controls), the tree is in the open panel, and there is no Tree width button', () => {
    viewport.current = 'tablet';
    const html = column();
    expect(html).toMatch(/<button[^>]*aria-expanded="true"[^>]*aria-controls="parts-tree-panel"|<button[^>]*aria-controls="parts-tree-panel"[^>]*aria-expanded="true"/);
    expect(text(html)).toContain('Hide parts tree');
    expect(html).toContain('id="parts-tree-panel"');
    expect(html).toContain('THE TREE');
    expect(html).not.toContain('data-tree-width-slot');
  });

  it('below 768 px: one full-width button names the open row and opens the tree as a drawer; the tree is not in the page until it is opened, and its code is not fetched before the first press', () => {
    viewport.current = 'phone';
    const html = column();
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*aria-expanded="false"|<button[^>]*aria-expanded="false"[^>]*aria-haspopup="dialog"/);
    expect(text(html)).toBe('Parts tree 1.4 Top cover');
    expect(html).not.toContain('THE TREE');
    expect(html).not.toContain('id="parts-tree-column"');
  });

  it('the button says only "Parts tree" while no row is open', () => {
    viewport.current = 'phone';
    expect(text(column(null))).toBe('Parts tree');
  });
});

describe('the inputs block is never inside the column (the added check of DL-548: no unsaved text is lost to opening, closing, toggling or resizing)', () => {
  async function locked(): Promise<{ readonly costs: CostsView }> {
    return { costs: await createReviewWorld({ rows: CE1.rows, bl: CE1.bl }).service.getCosts(LEAD, REVIEW_ESTIMATE_ID) };
  }

  it.each(['desktop', 'tablet', 'phone'] as const)('at %s: the form is in the page once, beside the column and not in it, whatever the column shows', async (width) => {
    viewport.current = width;
    const { costs } = await locked();
    const form = createElement('div', { id: 'row-inputs', 'data-test-form': '' }, 'TYPED TEXT');
    const html = renderToStaticMarkup(
      createElement(ReviewTreeLocked, {
        code: 'Q-2026-0318',
        state: costs.state,
        letters: costs.letters,
        nodes: costs.nodes,
        warned: [],
        selectedSlNo: costs.nodes[0]?.slNo ?? null,
        userId: LEAD.id,
        form,
      }),
    );
    expect(html.match(/data-test-form/g)).toHaveLength(1);
    // The column's box (the desktop and tablet wrapper, or the phone's button) closes before the form starts: the form is the wrapper's last child, not a child of the column.
    const formAt = html.indexOf('<div id="row-inputs"');
    const columnAt = html.indexOf('id="parts-tree-column"');
    if (width === 'phone') expect(columnAt).toBe(-1);
    else {
      const before = html.slice(html.lastIndexOf('<div', columnAt), formAt);
      expect(before.match(/<div/g)?.length).toBe(before.match(/<\/div>/g)?.length);
    }
    expect(html.slice(0, 120)).toContain('class="contents"');
  });
});

describe('the first paint holds the place of what the column draws (DL-465: nothing below moves when its code arrives; DEF-176: the same order of focus before and after)', () => {
  const button = { slNo: '1.4', name: 'Top cover', kindLabel: 'Part' };
  const firstPaint = (): string => renderToStaticMarkup(ReviewColumnFirstPaint({ button, children: createElement('div', { 'data-review-tree': '' }, 'THE TREE') }));

  it('DEF-176: has the "Parts tree" button of each width before the code of the column arrives, a real button in the tab order (not inert, not hidden from the screen readers) that names the open row, so Tab reaches it at once', () => {
    const html = firstPaint();
    const buttons = html.match(/<button[^>]*data-tree-stand-in[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const one of buttons) expect(one.slice(0, one.indexOf('>'))).not.toMatch(/\b(inert|tabindex|aria-hidden|disabled)=/);
    const phone = defined(buttons.find((one) => one.includes('aria-haspopup="dialog"')));
    expect(phone).toContain('min-[768px]:hidden');
    expect(text(phone)).toBe('Parts tree 1.4 Top cover');
    const tablet = defined(buttons.find((one) => one.includes('aria-controls="parts-tree-panel"')));
    expect(tablet).toMatch(/max-\[767px\]:hidden[^"]*min-\[1024px\]:hidden|min-\[1024px\]:hidden[^"]*max-\[767px\]:hidden/);
    expect(text(tablet)).toBe('Hide parts tree');
  });

  it('QLT-02: marks nothing busy: the review hides its figure tiles while anything in it is aria-busy, so a stand-in that says busy would hide the Totals and Tool Cost from the first paint until the column code arrives', () => {
    const html = firstPaint();
    expect(html).not.toMatch(/ aria-busy=/);
    for (const one of html.match(/<button[^>]*data-tree-stand-in[^>]*>/g) ?? []) expect(one).not.toMatch(/ aria-busy=/);
  });

  it('QLT-05: when the column code does not come (the shell marks its place data-column-gave-up) the tree is drawn below 768 px too and the two dead buttons are not', () => {
    const html = firstPaint();
    expect(html).toMatch(/<div id="parts-tree-panel" class="[^"]*\[\[data-column-gave-up\]_&amp;\]:max-\[767px\]:block/);
    const buttons = html.match(/<button[^>]*data-tree-stand-in[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const one of buttons) expect(one).toContain('[[data-column-gave-up]_&amp;]:hidden');
  });

  it('QLT-05: a press on the phone stand-in is kept for the column, once (the drawer opens when the column has mounted)', async () => {
    const { takeStandInPress } = await import('@/components/features/estimate-review-edit/tree-button-stand-in');
    expect(takeStandInPress()).toBe(false);
  });

  it('keeps the tree out of the page below 768 px (it is a drawer there), gives the open panel the id the tablet button controls, and makes its box as tall as the row from 1024 px, so the card can stick', () => {
    const html = firstPaint();
    expect(html).toMatch(/<div id="parts-tree-panel" class="[^"]*\bmax-\[767px\]:hidden\b[^"]*\bmin-\[1024px\]:flex-1\b[^"]*"><div data-review-tree/);
    expect(html).toMatch(/^<div class="[^"]*\bmin-\[1024px\]:self-stretch\b/);
  });

  it('is not the reserve of the editing tree: the Approved page still reserves nothing of that kind (PF-21f)', () => {
    expect(firstPaint()).not.toContain('data-review-tree-reserve');
  });
});
