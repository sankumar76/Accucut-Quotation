'use client';

import { useSearchParams } from 'next/navigation';

import { arrivalNotice, opensInEdit } from '@/lib/masters/customer-leave-address';

import type { PageNotice } from './master-texts';

export interface Arrival {
  /** The form opens (`?edit=1` on arrival). */
  readonly opened: boolean;
  /** The notice of the arrival after an Add, or `null`. */
  readonly notice: PageNotice | null;
  /** 1 when the page starts with a notice that takes focus, else 0 (SQR-17). */
  readonly noticeFocus: 0 | 1;
}

/**
 * What the customer page was ARRIVED at with (CR-04 story 14.01, SQR-29, SQR-32; ux-spec 0.51 and 0.52): the form opens, and the "was added" notice shows, only when the payload says so AND the address the router
 * holds says so too. On arrival (the pencil's push, the redirect after an Add, a link, a bookmark) the two agree. Back and Forward restore the payload the entry was first drawn from, which still carries the form and
 * the notice, with the address the entry has now, which the page made plain on arrival; neither may come back then. The address can only suppress, never create: the notice is built on the server, and the address alone
 * never makes it appear. It reads the router's address, which is the restored one, and not `window.location`, which a push has not yet written when the page first renders. Two reads, `edit` and `added`, and no other.
 */
export function useArrival(startInEdit: boolean, payloadNotice: PageNotice | null): Arrival {
  const opened = opensInEdit(startInEdit, useSearchParams().get('edit'));
  const arrival = arrivalNotice(payloadNotice, useSearchParams().get('added'));
  return { opened, ...arrival };
}
