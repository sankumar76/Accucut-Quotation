import { istIsoDateOf, istTimeInputOf } from '../time';

/**
 * The name of the customer list's download (STORY-14.04 AC-4; BR-098; ux-spec I-13 (g)): `Customer-Master-<YYYY-MM-DD>-<HHmm>.xlsx` in IST, for example `Customer-Master-2026-12-12-1430.xlsx`. The date and the
 * time are the only parts: **no customer value is ever in it**. It is a sibling of `exportFileName` (`file-name.ts`), which names an estimate's workbook, and passes the same `isExportFileName` check, so the one
 * file response writes it. Pure, so the browser and the server could share it.
 */

const STEM = 'Customer-Master';
const EXTENSION = '.xlsx';

/** A name `customerListFileName` makes, and no other: the audit entry keeps only a name of this shape, so no customer value can be put there (STORY-14.04 AC-3). */
export const CUSTOMER_LIST_FILE_NAME = /^Customer-Master-\d{4}-\d{2}-\d{2}-\d{4}\.xlsx$/u;

export function customerListFileName(now: Date): string {
  // Both helpers throw a RangeError for an invalid date: a mistake in the code.
  const time = istTimeInputOf(now).replace(':', '');
  return `${STEM}-${istIsoDateOf(now)}-${time}${EXTENSION}`;
}
