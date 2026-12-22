import { z } from 'zod';

import { canonicalPhoneList, customerDetailProblem, PHONES_LIMIT_MESSAGE, PHONES_MAX_COUNT, phoneEntryProblem, phonesProblem, type LIMITED_DETAIL_FIELDS } from '../../../lib/masters/customer-details';
import {
  addressProblem,
  canonicalCustomerName,
  CUSTOMER_NAME_MAX_LENGTH,
  customerNameControlProblem,
  CUSTOMER_NAME_REQUIRED_MESSAGE,
  emailProblem,
  NOTHING_TO_CHANGE_CUSTOMER_MESSAGE,
  SHORT_NAME_REQUIRED_MESSAGE,
  shortNameProblem,
  canonicalShortName,
} from '../../../lib/masters/customers';
import { DECIMAL_TEXT_MESSAGE, DECIMAL_TEXT_PATTERN, NAME_TOO_LONG_MESSAGE, withLeadingZero } from '../../../lib/masters/master-rules';

/**
 * The contract of the Customer routes (STORY-02.02, architecture section 6 "Customers" and "Reset customer"). Every body, path parameter and answer is
 * a strict object: a key that is not named is an error, so nothing is sent that is not meant to be, and a client cannot set a field the route does not
 * offer (NFR-002). The limits and the messages are the ones the screen uses (`src/lib/masters/customers.ts`) and are shown under the field they name.
 * Whether a name is free, and whether a typed rate belongs to the customer (the item is the service's to look up), are the
 * service's: a schema cannot see the other customers or the Process Master.
 *
 * These are the Admin's schemas, and they carry the contact details and the rates. The estimate form's list is `schemas/options.ts`, which carries an
 * ID and a name and nothing else.
 */

/** The name in its stored (canonical) form, and the limits are checked on that form, as the screen and the service check them (QLT-04): one rule in one place. */
const name = z
  .string({ error: CUSTOMER_NAME_REQUIRED_MESSAGE })
  .superRefine((value, context) => {
    const problem = customerNameControlProblem(value);
    if (problem !== null) context.addIssue({ code: 'custom', message: problem });
  })
  .transform(canonicalCustomerName)
  .pipe(z.string().min(1, CUSTOMER_NAME_REQUIRED_MESSAGE).max(CUSTOMER_NAME_MAX_LENGTH, NAME_TOO_LONG_MESSAGE));

/**
 * The short name as stored (trimmed, as typed), checked by the screen's own rule (`shortNameProblem`): required, at most `CUSTOMER_SHORT_NAME_MAX_LENGTH` characters, no control character
 * (CR-01 item 6). The schema and the form say the same words because it is one function; the number is in one constant. Whether it is free is the service's, from the database's index.
 */
const shortName = z
  .string({ error: SHORT_NAME_REQUIRED_MESSAGE })
  .transform(canonicalShortName)
  .superRefine((value, context) => {
    const problem = shortNameProblem(value);
    if (problem !== null) context.addIssue({ code: 'custom', message: problem });
  });

/** A check of the screen's (`phoneProblem`, `emailProblem`, `addressProblem`) as a zod refinement, so the schema and the form say the same words. */
function contactField(problemOf: (value: string) => string | null) {
  return z
    .string()
    .superRefine((value, context) => {
      const problem = problemOf(value);
      if (problem !== null) context.addIssue({ code: 'custom', message: problem });
    })
    .nullable();
}

const email = contactField(emailProblem);
const address = contactField(addressProblem);

/** One of the five new details (CR-04): a nullable string, judged by the one limit of the shared lib (never cut, never a `maxlength`). */
function newDetail(field: Exclude<(typeof LIMITED_DETAIL_FIELDS)[number], 'address'>) {
  return z
    .string()
    .superRefine((value, context) => {
      const problem = customerDetailProblem(field, value);
      if (problem !== null) context.addIssue({ code: 'custom', message: problem });
    })
    .nullable();
}

const customerType = newDetail('customerType');
const state = newDetail('state');
const pincode = newDetail('pincode');
const country = newDetail('country');
const gstin = newDetail('gstin');

/**
 * The phone list as the page holds it (CR-04, sizing 4.1): the full list, in order. It is read in its stored form (each entry trimmed, blanks and exact repeats dropped), and the limits are checked on that
 * form: at most 10 numbers, each at most 30 characters. The legacy single `phone` is not a key of any body any more; the server writes it (the dual write).
 */
/** The page sends the rows it keeps, so a list a long way over the limit is a hand-made request: refused before it is read, with the limit's own sentence (SQR-15). Blank and repeated rows still count here, hence not exactly 10. */
const MAX_PHONE_ROWS_PER_REQUEST = PHONES_MAX_COUNT * 10;

const phones = z
  .array(z.string())
  .max(MAX_PHONE_ROWS_PER_REQUEST, PHONES_LIMIT_MESSAGE)
  .transform(canonicalPhoneList)
  .superRefine((list, context) => {
    const tooMany = phonesProblem(list);
    if (tooMany !== null) context.addIssue({ code: 'custom', message: tooMany });
    list.forEach((number, index) => {
      const problem = phoneEntryProblem(number);
      if (problem !== null) context.addIssue({ code: 'custom', message: problem, path: [index] });
    });
  });

/** A rate to set (AC-2): the Process Master item and the value as decimal text, never a JSON number (coding standards section 10). */
const rateChange = z.strictObject({
  processItemId: z.uuid('Not a rate ID.').transform((id) => id.toLowerCase()),
  value: z.string({ error: DECIMAL_TEXT_MESSAGE }).trim().transform(withLeadingZero).pipe(z.string().regex(DECIMAL_TEXT_PATTERN, DECIMAL_TEXT_MESSAGE)),
});

/** At most as many rates as there are Process Master items could ever be sent; 200 is far above that and keeps a body small. */
const MAX_RATES_PER_REQUEST = 200;

const rates = z
  .array(rateChange)
  .max(MAX_RATES_PER_REQUEST)
  .refine((list) => new Set(list.map((entry) => entry.processItemId)).size === list.length, { message: 'Each rate can be set once.' });

const rateRow = z.strictObject({
  processItemId: z.string().min(1),
  name: z.string().min(1),
  unit: z.string().min(1),
  defaultValue: z.string().min(1),
  value: z.string().min(1),
});

/** A row of SCR-12's list: the details and how many of the customer's rates differ from the defaults. */
export const customerSummarySchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  differ: z.number().int().nonnegative(),
});

export const customersResponseSchema = z.strictObject({ customers: z.array(customerSummarySchema).readonly() });

/** A customer with every rate beside its default: SCR-12's edit page. */
export const customerSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  customerType: z.string().nullable(),
  state: z.string().nullable(),
  pincode: z.string().nullable(),
  country: z.string().nullable(),
  gstin: z.string().nullable(),
  phones: z.array(z.string()).readonly(),
  rates: z.array(rateRow).readonly(),
});

/** A warning (W01 to W04) as a save answers it: the field and the code, and no value (BR-089: a warning never refuses). */
const warning = z.strictObject({ field: z.enum(['gstin', 'pincode', 'country', 'phones']), code: z.enum(['W01', 'W02', 'W03', 'W04']) });

/** What `POST` and `PATCH` answer: the customer as saved, and the warnings of what was saved. */
export const savedCustomerSchema = customerSchema.extend({ warnings: z.array(warning).readonly() });

/** `POST /api/v1/customers/{id}/reset-rates` (AC-3): the customer as it is now, and how many rates were replaced. */
export const resetCustomerResponseSchema = z.strictObject({ customer: customerSchema, count: z.number().int().nonnegative() });

/**
 * `POST /api/v1/customers` (AC-1): the name and the short name are required; a contact field may be left out or null. `rates` (DL-754: the New customer page draws the rates card) are the same entries
 * as an edit's and judged by the same rules; a rate left out starts at the current default.
 */
export const createCustomerBodySchema = z.strictObject({
  name,
  shortName,
  email: email.optional(),
  address: address.optional(),
  customerType: customerType.optional(),
  state: state.optional(),
  pincode: pincode.optional(),
  country: country.optional(),
  gstin: gstin.optional(),
  phones: phones.optional(),
  rates: rates.optional(),
});

/** `PATCH /api/v1/customers/{id}` (AC-2): any of the details and the rates to set; at least one field. */
export const updateCustomerBodySchema = z
  .strictObject({ name, shortName, email, address, customerType, state, pincode, country, gstin, phones, rates })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: NOTHING_TO_CHANGE_CUSTOMER_MESSAGE });

/**
 * The path parameter of `/api/v1/customers/{id}`: a UUID, or the request is refused as invalid before anything is looked up. It is written in lower
 * case, the way PostgreSQL returns an ID.
 */
export const customerIdParamsSchema = z.strictObject({ id: z.uuid('Not a customer ID.').transform((id) => id.toLowerCase()) });
