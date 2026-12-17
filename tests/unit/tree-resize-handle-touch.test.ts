import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TreeResizeHandle } from '@/components/features/estimate-workspace/tree-resize-handle';
import { subscribeToTouch, touchSnapshot, TREE_TOUCH_SERVER_SNAPSHOT } from '@/components/features/estimate-workspace/use-tree-width-floor';
import type { TreeWidth } from '@/components/features/estimate-workspace/use-tree-width';
import { TREE_WIDTH_TOUCH_QUERY } from '@/lib/ui/tree-width-gestures';

/**
 * AQP-650 (DL-819 F-1; the route's tests U-8 and U-9): what the handle says on a touch screen from 1024 px and with a mouse. A static render reads the server snapshot of the pointer, so the floor hook is replaced here by
 * one that answers 300 (touch) or 240 (mouse), and the hook's own reading of `matchMedia` is tested through its two store functions. The keys, the drag and the choices are pure functions in
 * `tree-width-touch-floor.test.ts`; the browser is `tests/e2e/estimate-tree-width-touch.spec.ts`. Every value is invented.
 */

let floor = 248;
vi.mock('@/components/features/estimate-workspace/use-tree-width-floor', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/features/estimate-workspace/use-tree-width-floor')>()),
  useTreeWidthFloor: () => floor,
}));

const render = (width: number): string => {
  const resize: TreeWidth = { width, ceiling: 400, workspaceWidth: 1000, preview: () => undefined, commit: () => undefined };
  return renderToStaticMarkup(createElement(TreeResizeHandle, { resize, announce: () => undefined }));
};
const separatorOf = (html: string): string => html.match(/<div[^>]*role="separator"[^>]*>/)?.[0] ?? '';

afterEach(() => {
  floor = 248;
});

describe('U-8: the handle\'s own values', () => {
  it('with a finger, a stored 240 reads 300 in aria-valuemin, aria-valuenow and aria-valuetext, and the choice is Narrow', () => {
    floor = 300;
    const separator = separatorOf(render(240));
    expect(separator).toContain('aria-valuemin="300"');
    expect(separator).toContain('aria-valuenow="300"');
    expect(separator).toContain('aria-valuetext="Parts tree 300 pixels wide"');
    expect(separator).toContain('data-preset="narrow"');
    expect(separator).toContain('aria-valuemax="400"');
  });

  it('with a finger, 299 reads 300, 300 reads 300 and 301 reads 301', () => {
    floor = 300;
    expect(separatorOf(render(299))).toContain('aria-valuenow="300"');
    expect(separatorOf(render(300))).toContain('aria-valuenow="300"');
    expect(separatorOf(render(301))).toContain('aria-valuenow="301"');
  });

  it('with a mouse, 248 reads 248 in all three, a stored 240 reads 248, and 256 is the Narrow choice', () => {
    const separator = separatorOf(render(248));
    expect(separator).toContain('aria-valuemin="248"');
    expect(separator).toContain('aria-valuenow="248"');
    expect(separator).toContain('aria-valuetext="Parts tree 248 pixels wide"');
    expect(separatorOf(render(240))).toContain('aria-valuenow="248"');
    expect(separatorOf(render(256))).toContain('data-preset="narrow"');
    expect(separatorOf(render(248))).not.toContain('data-preset');
  });
});

describe('the floor hook reads the one query of the 12 px mix', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  afterEach(() => {
    if (original === undefined) Reflect.deleteProperty(globalThis, 'matchMedia');
    else Object.defineProperty(globalThis, 'matchMedia', original);
  });

  /** A `matchMedia` that remembers the query and the listener, and can be told the pointer changed. */
  function stub(initial: boolean): { readonly queries: string[]; readonly change: (matches: boolean) => void; readonly listeners: Set<() => void> } {
    const queries: string[] = [];
    const listeners = new Set<() => void>();
    let matches = initial;
    Object.defineProperty(globalThis, 'matchMedia', {
      configurable: true,
      value: (query: string) => {
        queries.push(query);
        return {
          get matches() {
            return matches;
          },
          addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
          removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
        };
      },
    });
    return {
      queries,
      listeners,
      change: (next) => {
        matches = next;
        for (const listener of listeners) listener();
      },
    };
  }

  it('is touch when the query matches, mouse when it does not, and the server snapshot is mouse', () => {
    const screen = stub(true);
    expect(touchSnapshot()).toBe(true);
    screen.change(false);
    expect(touchSnapshot()).toBe(false);
    expect(screen.queries.every((query) => query === TREE_WIDTH_TOUCH_QUERY)).toBe(true);
    expect(TREE_TOUCH_SERVER_SNAPSHOT).toBe(false);
  });

  it('tells a subscriber when the pointer or the width changes, and lets go on unsubscribe (a device that changes from a mouse to a finger changes the floor with it)', () => {
    const screen = stub(false);
    const seen = vi.fn();
    const stop = subscribeToTouch(seen);
    expect(screen.listeners.size).toBe(1);
    screen.change(true);
    expect(seen).toHaveBeenCalledTimes(1);
    stop();
    expect(screen.listeners.size).toBe(0);
  });
});
