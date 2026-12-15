import { z } from 'zod';

import type { CustomerListRow } from '../../lib/masters/customer-sheet-format';

/**
 * What the export thread is given to write the customer list (STORY-14.04, AQP-585; sizing r7 3.9): the customers as the download writes them, nothing else. It is the second **write** task of the thread, told
 * apart from an estimate's model by its `task` member (`thread-protocol.ts`). The thread reads it **through its schema**, never assuming it (the data comes in as `unknown`), and the schema is strict: a customer with
 * a key that is not named (a rate, an ID) is refused, so nothing but the eleven columns' values can reach the file (NFR-002, NFR-041).
 */

export const BUILD_CUSTOMER_LIST_TASK = 'build-customer-list';

const text = z.string();
const optionalText = z.string().nullable();

export const customerListRowSchema = z.strictObject({
  shortName: text,
  name: text,
  customerType: optionalText,
  address: optionalText,
  state: optionalText,
  pincode: optionalText,
  country: optionalText,
  phones: z.array(text),
  email: optionalText,
  gstin: optionalText,
});

export const customerListModelSchema = z.strictObject({ customers: z.array(customerListRowSchema) });

/** The task as the thread receives it. */
export const buildCustomerListTaskSchema = z.strictObject({ task: z.literal(BUILD_CUSTOMER_LIST_TASK), customers: z.array(customerListRowSchema) });

export interface CustomerListModel {
  readonly customers: ReadonlyArray<CustomerListRow>;
}

export interface BuildCustomerListTask extends CustomerListModel {
  readonly task: typeof BUILD_CUSTOMER_LIST_TASK;
}

/** Whether a thread's data is this task (by its `task` member; the schema is checked afterwards). */
export function isBuildCustomerListTask(data: unknown): boolean {
  return typeof data === 'object' && data !== null && 'task' in data && data.task === BUILD_CUSTOMER_LIST_TASK;
}
