import { TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE } from './tab-session';

/**
 * The inline script of DEF-172 (see `tab-session.ts`). The server layout imports it only, so its text is never part of
 * the browser's JavaScript, and an inline script has no `src`, so it does not count against the budget (test strategy 10.1). The Content
 * Security Policy allows it by the SHA-256 hash of its exact text, computed from this constant (`src/lib/security/csp.ts`, DEF-054),
 * so the layout must render the constant as it is, with nothing added around it. It is plain ES5 text and reads no user data and no cookie and sends no request.
 */

/**
 * In the portal frame (every signed-in page): marks this tab as one that has been signed in. A move inside the app after sign-in does
 * not run it again, which is why the sign-in form marks the tab too (`markTabSignedIn`).
 */
export const TAB_SIGNED_IN_MARK_SCRIPT = `try{sessionStorage.setItem(${JSON.stringify(TAB_SIGNED_IN_KEY)},${JSON.stringify(TAB_SIGNED_IN_VALUE)})}catch(e){}`;
