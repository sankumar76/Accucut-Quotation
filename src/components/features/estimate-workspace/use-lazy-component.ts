'use client';

import { useCallback, useEffect, useState, type ComponentType } from 'react';

interface LazyState<Props> {
  readonly Component: ComponentType<Props> | null;
  readonly failed: boolean;
  /** The second try failed too: nothing more is asked for until the caller presses "Try again". `failed` alone is true as soon as the first fetch fails, while the second try may still be on its way. */
  readonly gaveUp: boolean;
}

/**
 * Fetches a component's code after the page is up, by a bare `import()` (NFR-009: `/estimates/[code]` is held to 200 KB of first-load JavaScript, and this page has no room left in it, so what
 * nobody needs before the first press leaves the first load). The code is asked for as soon as the page has mounted, so it is normally here long before it is needed, and it is not in the scripts
 * the page names. `Component` is `null` until it arrives, and `failed` says the fetch did not come (the caller shows a plain fallback). A fetch that fails is asked for again when `needed` turns true (the person is waiting for it), once and not in a loop: when that second try fails too `gaveUp` is set (DEF-179), and a caller that has something to say about it says it from `gaveUp`, never from `failed`, which is already true while the second try is in flight. It is not `React.lazy` or
 * `next/dynamic`, for the same reason as the overlay loader (`use-first-open.ts`): a rejected lazy component cannot be tried again.
 */
export function useLazyComponent<Props>(
  load: () => Promise<ComponentType<Props>>,
  needed: boolean,
): { readonly Component: ComponentType<Props> | null; readonly failed: boolean; readonly gaveUp: boolean; readonly retry: () => void } {
  const [state, setState] = useState<LazyState<Props>>({ Component: null, failed: false, gaveUp: false });
  // Giving up lasts only while the need does (QLT-22): a caller whose `needed` has gone back to false is asked for the code once more when it turns true again, as it was before DEF-179. A caller that is always
  // in need (the autosave) never gets here, so its notice stays. Adjusting the state while rendering is the pattern React documents for this; it is guarded, so it settles on the next pass.
  if (!needed && state.gaveUp) setState({ Component: null, failed: true, gaveUp: false });
  // The caller's "Try again" (STORY-05.13 AC-4): back to "not asked for yet", which asks for the code once more. The hook alone asks again only the once, when the first fetch fails.
  const retry = useCallback((): void => setState((current) => (current.Component === null ? { Component: null, failed: false, gaveUp: false } : current)), []);
  useEffect(() => {
    if (state.Component !== null || state.gaveUp || (state.failed && !needed)) return;
    let live = true;
    void load().then(
      (Component) => {
        if (live) setState({ Component, failed: false, gaveUp: false });
      },
      () => {
        if (live) setState((current) => (current.gaveUp ? current : { Component: null, failed: true, gaveUp: current.failed }));
      },
    );
    return () => {
      live = false;
    };
  }, [state, needed, load]);
  return { Component: state.Component, failed: state.failed, gaveUp: state.gaveUp, retry };
}
