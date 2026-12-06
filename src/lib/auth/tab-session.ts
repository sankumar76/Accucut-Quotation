/**
 * Which tab has been signed in (DEF-172, STORY-01.06 AC-3). The session cookie is shared by every tab of the browser and outlives the
 * 12 hours by days, so a new tab with that cookie looks, to the server, exactly like the tab whose session ended. `sessionStorage` is
 * the one thing that belongs to a single tab: a tab that has been signed in writes this marker, and the "Your session ended" page
 * shows its notice only where the marker is. A fresh tab or browser has none and gets the plain sign-in screen.
 *
 * The marker says nothing about who the person is or whether they may do anything; it only chooses between two sets of words. The
 * session itself, its 12 hours and every check on the server are untouched. Plain data and small functions, with no server import. What
 * the "Session ended" page loads is only this file (every page loads it, so it holds only what that page reads: PRF-01); the writer is in
 * `tab-session-mark.ts` for the sign-in form, and the script that writes it before a signed-in page is interactive is in `tab-session-scripts.ts`.
 */
export const TAB_SIGNED_IN_KEY = 'aqp-tab-signed-in';
export const TAB_SIGNED_IN_VALUE = '1';

/**
 * Has this tab been signed in? False only when storage can be read and holds no marker: a tab that cannot say (storage blocked) is
 * treated as the tab whose session ended, so the person still gets the notice, as before DEF-172, and is never sent in a loop.
 */
export function tabWasSignedIn(): boolean {
  try {
    return sessionStorage.getItem(TAB_SIGNED_IN_KEY) === TAB_SIGNED_IN_VALUE;
  } catch {
    return true;
  }
}

/**
 * The only address the "Session ended" gate goes to: the sign-in page, `/sign-in`, with or without a query (an allow-list, QLT-02). The query is
 * what `signInPathFor` writes (`callbackUrl=` and a percent-encoded path), so it may hold only printable ASCII: no space, tab, line break or
 * other control character, and no backslash, which a browser reads as a slash.
 */
const SIGN_IN_ADDRESS = /^\/sign-in(?:\?[!-\[\]-~]*)?$/;

export function isSignInAddress(address: string): boolean {
  return SIGN_IN_ADDRESS.test(address);
}
