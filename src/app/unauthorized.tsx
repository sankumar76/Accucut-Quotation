import { headers } from 'next/headers';

import { SignInAgainAction } from '@/components/features/system-pages/sign-in-again-action';
import { SystemPageCard } from '@/components/features/system-pages/system-page';
import { SystemPageFrame } from '@/components/features/system-pages/system-page-frame';
import { RETURN_PATH_HEADER, SIGN_IN_PATH, signInPathFor } from '@/lib/auth/return-path';
import { SESSION_ENDED_GATE_SCRIPT } from '@/lib/auth/tab-session-scripts';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata = pageMetadata('Session ended', 'Your session ended. Sign in again to continue.');

/**
 * SCR-26 "Session ended" (STORY-01.06 AC-3). Next.js renders it, with status 401, when a page asks who is signed in and finds a
 * session that ended (`unauthorized()` in `requireUserOrRedirect`; `experimental.authInterrupts`, as for `forbidden()`). It is
 * the same for everyone and shows nothing about the page that was asked for. Its one action leads to the sign-in page and,
 * after signing in, back to that page if it is a same-origin relative path of this portal: the address is the one `proxy.ts`
 * recorded, and it goes through `signInPathFor`, so anything else is dropped.
 *
 * Only the tab whose session ended shows it (DEF-172). The cookie is shared by every tab and outlives the 12 hours, so a new tab or browser reaches this
 * page too; the script ahead of the card sends a tab that was never signed in (no marker in its own `sessionStorage`, `tab-session.ts`) to the plain sign-in
 * screen, at the same address this card's action leads to. With no scripts, or storage that cannot be read, the card stays, as it always was.
 *
 * Heading focus: the notice is announced by its role, and focus moves to the heading once the page is interactive (the card does it,
 * so the focus code travels with the card's own chunk and not as a separate piece of the shell every page loads, PRF-01).
 */
export default async function Unauthorized() {
  const asked = (await headers()).get(RETURN_PATH_HEADER) ?? SIGN_IN_PATH;
  const signIn = signInPathFor(asked);
  return (
    <SystemPageFrame>
      <script data-sign-in={signIn} dangerouslySetInnerHTML={{ __html: SESSION_ENDED_GATE_SCRIPT }} />
      <SystemPageCard kind="session-ended" action={<SignInAgainAction href={signIn} />} />
    </SystemPageFrame>
  );
}
