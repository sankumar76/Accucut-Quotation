'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

import { isSignInAddress, tabWasSignedIn } from '@/lib/auth/tab-session';

/**
 * Shows the "Session ended" card (SCR-26) only in the tab whose session ended (DEF-172, `tab-session.ts`). A tab that was never signed in
 * (no marker in its own `sessionStorage`) is a new tab or browser that only has the dead cookie: it shows nothing and goes to the plain
 * sign-in screen at `signInPath` (the address the card's own action leads to, already checked on the server, and checked again here against an allow-list: the sign-in page only).
 *
 * It is decided in the browser, after hydration, on purpose: Next.js draws this page on the client when it is shown for `unauthorized()`,
 * where an inline script in the markup is not run (the first design, run 47341213229). `useSyncExternalStore` gives the server and the
 * first client render the same answer (show the card), then reads the marker, so there is no hydration mismatch and no state set in an effect.
 * Storage that cannot be read shows the card, as it was before.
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
