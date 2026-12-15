import { z } from 'zod';

import { CUSTOMER_LIST_FILE_NAME } from '../../../lib/export/customer-list-file-name';
import { CUSTOMER_COUNT_HEADER } from '../../../lib/masters/customer-list-download';
import { XLSX_MIME } from '../../export/export-model';

/**
 * The customer list route's answer (STORY-14.04, AQP-585 AC-1 to AC-3): the MIME type of a workbook (never text or CSV), its bytes, the dated name (`customerListFileName`'s shape and no other, so no customer value
 * can reach a header) and the one extra header, the number of customers. One strict schema: a key that is not named is an error. `withRoute` turns it into the attachment (`file-response.ts`).
 */
export const customerListFileSchema = z.strictObject({
  mime: z.literal(XLSX_MIME),
  bytes: z.instanceof(Uint8Array),
  fileName: z.string().regex(CUSTOMER_LIST_FILE_NAME),
  headers: z.strictObject({ [CUSTOMER_COUNT_HEADER]: z.string().regex(/^\d{1,7}$/u) }),
});
