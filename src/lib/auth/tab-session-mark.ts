import { TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE } from './tab-session';

/** In the browser: marks this tab as one that has been signed in (DEF-172, `tab-session.ts`). Does nothing where storage is blocked. */
export function markTabSignedIn(): void {
  try {
    sessionStorage.setItem(TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE);
  } catch {
    // Storage blocked: the tab simply has no marker, and an ended session is then shown the plain sign-in screen.
  }
}
