import { notFound } from 'next/navigation';

import { CustomerPage } from '@/components/features/masters/customer-page';
import { originTitle } from '@/components/features/masters/customer-record-texts';
import { CUSTOMERS_META_DESCRIPTION, customerAddedNotice } from '@/components/features/masters/customer-texts';
import { NotFoundError } from '@/lib/errors';
import { differCount } from '@/lib/masters/customers';
import { getMastersService } from '@/server/composition';
import { authorizePage } from '@/server/http/page-access';
import { pageMetadata } from '@/lib/page-metadata';

/** No customer name in the tab title (architecture section 8, FR-089: no customer name may enter any `<title>` or tag). */
export const metadata = pageMetadata('Customer', CUSTOMERS_META_DESCRIPTION);

interface PageProps {
  readonly params: Promise<{ readonly id: string }>;
  readonly searchParams: Promise<{ readonly [key: string]: string | ReadonlyArray<string> | undefined }>;
}

/**
 * SCR-27 "Customer page" (CR-04 story 14.01, AQP-594): the customer read-only first, and the same page as a form (`?edit=1`, the pencil of the list). The page checks the role first, with its own address, before it reads
 * the customer, so a real ID and an invented one are refused alike (CR-33). An ID that is no listed customer is SCR-26 "not found". The customer, its phone numbers and where it came from (its latest audit entry:
 * added or brought back by an import, or nothing) are read on the server for the first paint; the page then changes the customer through `/api/v1/customers/{id}` and shows what the server answered with.
 */
export default async function CustomerRoutePage({ params, searchParams }: PageProps) {
  await authorizePage('/masters/customers/[id]');
  const { id } = await params;
  const query = await searchParams;
  const service = getMastersService();
  const customer = await service.getCustomer(id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const found = await service.getCustomerOrigin(customer.id);
  const origin = found === null ? null : { kind: found.kind, title: originTitle(found) };
  return <CustomerPage initial={{ ...customer, warnings: [] }} origin={origin} startInEdit={query['edit'] === '1'} initialNotice={query['added'] === '1' ? customerAddedNotice(customer.name, differCount(customer.rates)) : null} />;
}
