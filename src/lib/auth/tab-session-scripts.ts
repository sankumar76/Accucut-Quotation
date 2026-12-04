import { TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE } from './tab-session';

/**
 * The two inline scripts of DEF-172 (see `tab-session.ts`). Server layouts and pages import them only, so their text is never part of
 * the browser's JavaScript, and an inline script has no `src`, so it does not count against the budget (test strategy 10.1). The Content
 * Security Policy allows each by the SHA-256 hash of its exact text, computed from these constants (`src/lib/security/csp.ts`, DEF-054),
 * so a page must render a constant as it is, with nothing added around it. Both are plain ES5 text, and neither reads user data, reads
 * a cookie or sends a request.
 */

/**
 * In the portal frame (every signed-in page): marks this tab as one that has been signed in. A move inside the app after sign-in does
 * not run it again, which is why the sign-in form marks the tab too (`markTabSignedIn`).
 */
export const TAB_SIGNED_IN_MARK_SCRIPT = `try{sessionStorage.setItem(${JSON.stringify(TAB_SIGNED_IN_KEY)},${JSON.stringify(TAB_SIGNED_IN_VALUE)})}catch(e){}`;

/**
 * On the "Session ended" page (SCR-26), ahead of the card: a tab with no marker has never been signed in, so it is not the tab whose
 * session ended, and it goes to the plain sign-in screen instead (`location.replace`, so the back button does not return to this page).
 * The address is read from the `data-sign-in` attribute of the script's own element, where the server wrote the checked sign-in path;
 * it is used only if it is a path of this portal (one slash, then not another slash or a backslash). Storage that cannot be read, or an
 * address that does not pass, leave the page as it is, with its notice.
 */
export const SESSION_ENDED_GATE_SCRIPT = `(function(){try{if(sessionStorage.getItem(${JSON.stringify(TAB_SIGNED_IN_KEY)})===${JSON.stringify(TAB_SIGNED_IN_VALUE)})return}catch(e){return}var s=document.currentScript,t=s&&s.getAttribute('data-sign-in');if(t&&t.charAt(0)==='/'&&t.charAt(1)!=='/'&&t.charAt(1)!=='\\\\')location.replace(t)})();`;
