import { z } from 'zod';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * Storage of a customer's phone numbers (CR-04 story 14.01, AQP-590; architecture note `cr04-customer-master-sizing.md` r7, sections 2.2 and 4.1): the table `customer_phones`, one row per number,
 * in the order the Admin typed them (`position`, 1-based, unique per customer). A phone number is personal data, class Confidential (NFR-002, NFR-041): this module is on the blocked list of the
 * engineer-import rule, so no Engineer-facing view can read it, and nothing here selects `*`.
 *
 * The list of a customer is replaced as a whole (delete, then insert in order, in the caller's transaction): the form and the import both hand over the full list, so one rule and one audit entry serve both
 * (sizing 4.1). The caller (the customer service) writes the legacy `customers.phone` and bumps `updated_at` in the same transaction (the dual write); this module touches nothing else.
 */

export interface CustomerPhoneMethods {
  /** The numbers of one customer in saved order. A plain read, or inside the caller's transaction when `tx` is given. An ID that is not a UUID has none. */
  phonesOfCustomer(customerId: string, tx?: Transaction): Promise<ReadonlyArray<string>>;
  /** Replaces the whole list of a customer, positions 1, 2, 3 ... in the order given. An empty list removes every number. The caller has trimmed and de-duplicated the list. */
  replaceCustomerPhones(customerId: string, numbers: ReadonlyArray<string>, tx: Transaction): Promise<void>;
}

const PHONE_ROWS = z.array(z.strictObject({ number: z.string() }));

const isUuid = (id: string): boolean => z.uuid().safeParse(id).success;

/** Builds the phone methods over a Prisma client. Every method turns a pool or statement timeout into `DatabaseBusyError`. */
export function createCustomerPhoneMethods(db: PrismaClient): CustomerPhoneMethods {
  return {
    phonesOfCustomer: (customerId, tx) =>
      withDatabaseErrors(async () => {
        if (!isUuid(customerId)) return [];
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT number FROM customer_phones WHERE customer_id = ${customerId}::uuid ORDER BY position`;
        return PHONE_ROWS.parse(rows).map((row) => row.number);
      }),

    replaceCustomerPhones: (customerId, numbers, tx) =>
      withDatabaseErrors(async () => {
        if (!isUuid(customerId)) throw new Error('Replacing phone numbers needs a customer ID.');
        const client = clientFor(db, tx);
        await client.$executeRaw`DELETE FROM customer_phones WHERE customer_id = ${customerId}::uuid`;
        if (numbers.length === 0) return;
        // One statement: `WITH ORDINALITY` numbers the array's elements 1, 2, 3 ... in the order given.
        await client.$executeRaw`
          INSERT INTO customer_phones (customer_id, position, number)
          SELECT ${customerId}::uuid, u.position::smallint, u.number
          FROM unnest(${[...numbers]}::text[]) WITH ORDINALITY AS u(number, position)`;
      }),
  };
}
