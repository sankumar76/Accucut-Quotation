/**
 * Which tab has been signed in (DEF-172, STORY-01.06 AC-3). The session cookie is shared by every tab of the browser and outlives the
 * 12 hours by days, so a new tab with that cookie looks, to the server, exactly like the tab whose session ended. `sessionStorage` is
 * the one thing that belongs to a single tab: a tab that has been signed in writes this marker, and the "Your session ended" page
 * shows its notice only where the marker is. A fresh tab or browser has none and gets the plain sign-in screen.
 *
 * The marker says nothing about who the person is or whether they may do anything; it only chooses between two sets of words. The
 * session itself, its 12 hours and every check on the server are untouched. Plain data and one small function, with no server import,
 * so the sign-in form can load it. The scripts that read and write it before the page is interactive are in `tab-session-scripts.ts`.
 */
export const TAB_SIGNED_IN_KEY = 'aqp-tab-signed-in';
export const TAB_SIGNED_IN_VALUE = '1';

/** In the browser: marks this tab as one that has been signed in. Does nothing where storage is blocked or there is no browser. */
export function markTabSignedIn(): void {
  try {
    sessionStorage.setItem(TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE);
  } catch {
    // Storage blocked: the tab simply has no marker, and an ended session is then shown the plain sign-in screen.
  }
}
