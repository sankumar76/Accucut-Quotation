import { z } from 'zod';

import type { CustomerListRow } from '../../lib/masters/customer-sheet-format';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * The one read of the customer list's download (STORY-14.04, AQP-585 AC-1; sizing r7 3.9): **the active customers** (`deleted_at IS NULL`), with the nine details of the import's columns and the phone numbers in
 * saved order, in the list's order (by name, case-insensitive, then name, then ID, so the order is the same on every download). One explicit-column query (no `*`, no ID, no rate: a rate is not in the file,
 * NFR-002): at 2,000 customers a few hundred KB. **A read, never a write.**
 *
 * Contact data of every active customer, class Confidential (NFR-002, NFR-041): its only caller is the Admin-only download service, and it is on the blocked list of the engineer-import rule with its sibling.
 */

export interface CustomerDownloadMethods {
  /** In the caller's transaction when one is given: the download's audit entry commits with the read it describes. */
  readActiveForDownload(tx?: Transaction): Promise<ReadonlyArray<CustomerListRow>>;
}

const ROWS = z.array(
  z.strictObject({
    shortName: z.string(),
    name: z.string(),
    customerType: z.string().nullable(),
    address: z.string().nullable(),
    state: z.string().nullable(),
    pincode: z.string().nullable(),
    country: z.string().nullable(),
    email: z.string().nullable(),
    gstin: z.string().nullable(),
    phones: z.array(z.string()),
  }),
);

/** Builds the download's read over a Prisma client. A pool or statement timeout becomes `DatabaseBusyError`. */
export function createCustomerDownloadMethods(db: PrismaClient): CustomerDownloadMethods {
  return {
    readActiveForDownload: (tx) =>
      withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT c.short_name AS "shortName", c.name, c.customer_type AS "customerType", c.address, c.state, c.pincode, c.country, c.email, c.gstin,
                 COALESCE((SELECT array_agg(p.number ORDER BY p.position) FROM customer_phones p WHERE p.customer_id = c.id), ARRAY[]::text[]) AS "phones"
          FROM customers c
          WHERE c.deleted_at IS NULL
          ORDER BY lower(c.name), c.name, c.id`;
        return ROWS.parse(rows);
      }),
  };
}
