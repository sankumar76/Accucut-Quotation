'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { SKELETON_DELAY_MS } from '@/components/shared/states';
import { useAfterDelay } from '@/components/shared/use-after-delay';

/**
 * Opening a page from a list with a pending state (SQR-08, ux-spec 0.50): the navigation is a transition, and `pending` turns true once the page has not arrived after 300 ms (the rule of section 6.0 "Loading"), so
 * the screen can show the page's Loading state in place of the list. An answer that comes sooner shows nothing. It is a state on the client, so the page needs no `loading.tsx` (TD-06: a refused role must still be a
 * real 403). A second press while the page is on its way changes nothing.
 */
export function usePendingOpen() {
  const router = useRouter();
  const [navigating, startNavigating] = useTransition();
  const pending = useAfterDelay(navigating, SKELETON_DELAY_MS);

  function open(href: string): void {
    if (navigating) return;
    startNavigating(() => router.push(href));
  }

  return { pending, open };
}
