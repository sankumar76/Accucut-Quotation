import { z } from 'zod';

import type { StoredCustomer } from '../../lib/masters/customer-import-plan';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';

/**
 * The one read of the customer import's preview (STORY-14.02; sizing r7 3.3.2 "Checks against the portal", 3.4; ADR-023): **every customer, deleted ones included**, with the importable details, the phone numbers
 * in saved order, whether it is deleted and how many of its rates differ from the defaults (a count, never a rate, so a restore row can say "2 rates differ from the defaults, as they were"). An explicit select
 * (no `*`): the ID, the Code, the Name, the five details, E-mail, Address, the numbers, `deleted_at` as a flag and the count. At 2,000 customers it is one query of a few hundred KB. **A read, never a write.**
 *
 * Contact data of every customer, class Confidential (NFR-002, NFR-041): this module is on the blocked list of the engineer-import rule and its only caller is the Admin-only import planner.
 *
 * `readAt` is the database's `now()` taken **before** the customers are read, so a customer changed after it has an `updated_at` later than the preview's `previewedAt` and the confirm treats it as changed (P11):
 * a clock taken after the read could hide a change made between the two.
 */

export interface CustomerImportRead {
  readonly readAt: Date;
  readonly customers: ReadonlyArray<StoredCustomer>;
}

export interface CustomerImportMethods {
  readAllForImport(): Promise<CustomerImportRead>;
}

const NOW_ROW = z.tuple([z.strictObject({ readAt: z.date() })]);

const CUSTOMER_ROWS = z.array(
  z.strictObject({
    id: z.string(),
    shortName: z.string(),
    name: z.string(),
    customerType: z.string().nullable(),
    address: z.string().nullable(),
    state: z.string().nullable(),
    pincode: z.string().nullable(),
    country: z.string().nullable(),
    email: z.string().nullable(),
    gstin: z.string().nullable(),
    deleted: z.boolean(),
    phones: z.array(z.string()),
    differ: z.number().int().nonnegative(),
  }),
);

/** Builds the import's read over a Prisma client. A pool or statement timeout becomes `DatabaseBusyError`. */
export function createCustomerImportMethods(db: PrismaClient): CustomerImportMethods {
  return {
    readAllForImport: () =>
      withDatabaseErrors(async () => {
        const [{ readAt }] = NOW_ROW.parse(await db.$queryRaw`SELECT now() AS "readAt"`);
        const rows = await db.$queryRaw`
          SELECT c.id::text AS "id", c.short_name AS "shortName", c.name, c.customer_type AS "customerType", c.address, c.state, c.pincode, c.country, c.email, c.gstin,
                 (c.deleted_at IS NOT NULL) AS "deleted",
                 COALESCE((SELECT array_agg(p.number ORDER BY p.position) FROM customer_phones p WHERE p.customer_id = c.id), ARRAY[]::text[]) AS "phones",
                 (SELECT count(*) FROM customer_rates cr JOIN process_items pi ON pi.id = cr.process_item_id WHERE cr.customer_id = c.id AND cr.value <> pi.default_value)::int AS "differ"
          FROM customers c
          ORDER BY c.id`;
        const customers = CUSTOMER_ROWS.parse(rows).map(({ differ, ...rest }): StoredCustomer => ({ ...rest, ratesDiffer: differ }));
        return { readAt, customers };
      }),
  };
}
