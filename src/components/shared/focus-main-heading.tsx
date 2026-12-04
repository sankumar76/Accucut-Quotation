'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

import { isSignInAddress, tabWasSignedIn } from '@/lib/auth/tab-session';

/**
 * Moves focus to the page's heading when the page appears, so a keyboard or screen-reader user starts at what the page says
 * (STORY-01.06 AC-6: the "Session ended" page and the "Session ended" state of the sign-in page). It draws nothing. It reads
 * the heading by its place, the one `h1` inside `main`, so the page does not need to pass a reference through a server component.
 */
export function FocusMainHeading() {
  useEffect(() => {
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, []);
  return null;
}

/**
 * Shows the "Session ended" card (SCR-26) only in the tab whose session ended (DEF-172, `tab-session.ts`). A tab that was never signed in
 * (no marker in its own `sessionStorage`) is a new tab or browser that only has the dead cookie: it shows nothing and goes to the plain
 * sign-in screen at `signInPath` (the address the card's own action leads to, already checked on the server, and checked again here against an
 * allow-list: the sign-in page only).
 *
 * It is decided in the browser, after hydration, on purpose: Next.js draws this page on the client when it is shown for `unauthorized()`,
 * where an inline script in the markup is not run. `useSyncExternalStore` gives the server and the first client render the same answer (show
 * the card), then reads the marker, so there is no hydration mismatch and no state set in an effect. Storage that cannot be read shows the card.
 *
 * It lives in this file, and not in a file of its own, for the bytes (PRF-01, NFR-009): a second client module that the "Session ended" page uses
 * gets a chunk group of its own, which repeated the icon and link code and added 4.2 KB gzip to the first load of every page. One client module is one chunk.
 */
function subscribe(): () => void {
  return () => undefined;
}

function readMarker(): boolean | null {
  return tabWasSignedIn();
}

function beforeTheBrowserIsAsked(): boolean | null {
  return null;
}

export function SessionEndedGate({ signInPath, children }: Readonly<{ signInPath: string; children: ReactNode }>) {
  const signedIn = useSyncExternalStore(subscribe, readMarker, beforeTheBrowserIsAsked);
  const leave = signedIn === false && isSignInAddress(signInPath);
  useEffect(() => {
    if (leave) window.location.replace(signInPath);
  }, [leave, signInPath]);
  return leave ? null : <>{children}</>;
}
