'use client';

import { useSearchParams } from 'next/navigation';

import { opensInEdit } from '@/lib/masters/customer-leave-address';

/**
 * Whether the customer page opens in edit mode: the payload says so (`startInEdit`) and the address the router holds says `?edit=1` too (CR-04 story 14.01, SQR-29; ux-spec 0.51). On arrival (the pencil's push, a
 * link, a bookmark) the two agree. Back and Forward restore the payload the entry was first drawn from, which still says `?edit=1`, with the address the entry has now, which the page made plain on arrival; the form
 * must not open again then. It reads the router's address (`useSearchParams`), which is the restored one, and not `window.location`, which a pencil's push has not yet written when the page first renders.
 * A hook of its own, because the Added notice must never be read from the address (`customers-error-pages.test.ts`): this reads `edit` only.
 */
export function useOpensInEdit(startInEdit: boolean): boolean {
  return opensInEdit(startInEdit, useSearchParams().get('edit'));
}
