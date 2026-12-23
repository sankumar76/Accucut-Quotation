import { CUSTOMER_COUNT_HEADER } from '@/lib/masters/customer-list-download';
import { getCustomerDownloadService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { customerListFileSchema } from '@/server/views/schemas/customer-list';

/** Building the file is the thread's work and the read is one query, so a minute is a wide margin (sizing r7 3.9). Next.js reads these two names from the route module. */
export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * `GET /api/v1/customers/export` (STORY-14.04, AQP-585 AC-1 to AC-5; sizing r7 3.9; ADR-023 decisions 7 and 11): the customer list as an Excel file, in the import's own columns. **Admin only, refused before anything is
 * read** (the manifest row; a Lead or an Engineer gets 403, a signed-out caller 401). It answers the file as an attachment, `no-store`, with the dated name `Customer-Master-<YYYY-MM-DD>-<HHmm>.xlsx` and the number of customers in
 * \`${CUSTOMER_COUNT_HEADER}\`, so the page can say "It holds your 7 active customers". No CSV is offered. One audit entry is written before the file leaves, and a busy pool or an entry that cannot be written is 503
 * `EXPORT_BUSY` with `Retry-After` and no file. Nothing of a customer is logged.
 */
export const GET = withRoute({
  route: '/api/v1/customers/export',
  method: 'GET',
  download: true,
  output: customerListFileSchema,
  handler: async ({ user, requestId }) => {
    const file = await getCustomerDownloadService().download({ actorId: user.id, actorLabel: user.name, requestId });
    return { mime: file.mime, bytes: file.bytes, fileName: file.fileName, headers: { [CUSTOMER_COUNT_HEADER]: String(file.count) } };
  },
});
