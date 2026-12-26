import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReviewEditShell, ReviewLockedShell } from '@/components/features/estimate-review-edit/review-edit-shell';

import nextConfig from '../../next.config';

/**
 * DEF-237 (AQP-664, WCAG 2.2 SC 2.4.2): on SCR-06 a press on a parts-tree row is a soft navigation (`?row=`), and the tab title was empty while it ran, so Next's route announcer read the page heading as well.
 * Next keys its head (and with it its `<title>`) by the search as well as the path, so a row press removes the title and mounts a new one, which can arrive later. The review's shells therefore keep a second `<title>`
 * with the same words: the page is not keyed by the search, so it stays mounted over the swap.
 *
 * What a browser alone can show (the title is never empty on the production server) is `tests/e2e/estimate-review-title-production.spec.ts`. These cases pin when the second title is drawn, what it says, and the pieces
 * of Next the reading rests on, so an upgrade of Next makes this file fail loudly and the reading is done again.
 */

/** Which side the render stands for. The node environment has no DOM, so the store's two snapshots are chosen here: the browser's after hydration, or the server's (and the hydrating draw's). */
const side = vi.hoisted(() => ({ inBrowser: false }));

vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return {
    ...react,
    useSyncExternalStore: <T,>(_subscribe: unknown, snapshot: () => T, serverSnapshot?: () => T): T => (side.inBrowser || serverSnapshot === undefined ? snapshot() : serverSnapshot()),
  };
});

const TITLE = 'Estimate · Accucut RFQ Portal';

type EditProps = Parameters<typeof ReviewEditShell>[0];
type LockedProps = Parameters<typeof ReviewLockedShell>[0];

// The island and the locked tree are fetched by an effect, which a static render does not run: only what the shell draws before its code arrives is read, so the rest of their props is left out.
const editShell = (): string => renderToStaticMarkup(createElement(ReviewEditShell, { tabTitle: TITLE, children: createElement('p', null, 'first paint') } as unknown as EditProps));
const lockedShell = (): string => renderToStaticMarkup(createElement(ReviewLockedShell, { tabTitle: TITLE, tree: createElement('p', null, 'tree'), form: createElement('p', null, 'form') } as unknown as LockedProps));

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

describe('DEF-237: the review keeps its tab title over a row press', () => {
  beforeEach(() => {
    side.inBrowser = false;
  });

  it.each([
    ['the editable review', editShell, '<p>first paint</p>'],
    ['the locked review', lockedShell, '<p>tree</p><p>form</p>'],
  ])('%s holds the page title once the page is up, beside what it drew before', (_name, render, firstPaint) => {
    side.inBrowser = true;
    const html = render();
    expect(html).toContain(`<title>${TITLE}</title>`);
    expect(html).toContain(firstPaint);
  });

  it.each([
    ['the editable review', editShell],
    ['the locked review', lockedShell],
  ])('%s draws no title on the server, so the HTML that is served holds one title', (_name, render) => {
    expect(render()).not.toContain('<title');
  });

  it('gives both shells the very title the page exports, as a tab shows it', () => {
    const review = read('src/components/features/estimate-review/estimate-review.tsx');
    expect(review).toMatch(/const TAB_TITLE = renderedTitle\(ESTIMATE_META_TITLE\);/);
    expect(review.match(/tabTitle=\{TAB_TITLE\}/g)).toHaveLength(2);
    expect(read('src/app/(portal)/estimates/[code]/page.tsx')).toMatch(/pageMetadata\(ESTIMATE_META_TITLE,/);
  });
});

describe('DEF-237: the pieces of Next that the reading rests on (an upgrade of Next must read them again)', () => {
  it('pins the Next version the reading was made on', () => {
    expect((JSON.parse(read('node_modules/next/package.json')) as { version: string }).version).toBe('16.4.5');
  });

  it('keys the head, which holds the metadata title, by the head\'s vary path, the search included', () => {
    expect(read('node_modules/next/dist/client/components/app-router.js')).toMatch(/createHeadKey\)\(root\.head\.varyPath\)/);
    const keys = read('node_modules/next/dist/client/components/router-reducer/create-segment-key.browser.js');
    expect(keys).toMatch(/function createHeadKey\(varyPath\) \{[\s\S]*?params = params\.parent;/);
  });

  it('sets neither cacheComponents nor experimental.ppr, under which the reading was not made (architect condition C2)', () => {
    const config = nextConfig as Record<string, unknown>;
    expect(config['cacheComponents']).toBeUndefined();
    expect((nextConfig.experimental ?? {}) as Record<string, unknown>).not.toHaveProperty('ppr');
    expect((nextConfig.experimental ?? {}) as Record<string, unknown>).not.toHaveProperty('cacheComponents');
  });
});
