import {
  ADDRESS_MAX_LENGTH,
  canonicalGstin,
  canonicalPhoneList,
  customerDetailProblem,
  CUSTOMER_AUDIT_DETAILS,
  EMAIL_MAX_LENGTH,
  controlCharacterMessage,
  EMAIL_SEVERAL_MESSAGE,
  HIDDEN_OR_CONTROL,
  holdsSeveralAddresses,
  PHONE_MAX_LENGTH,
  tooLongMessage,
  type CustomerAuditDetail,
} from './customer-details';
import { DECIMAL_TEXT_MESSAGE, DECIMAL_TEXT_PATTERN, MASTER_NAME_MAX_LENGTH, NAME_TOO_LONG_MESSAGE, normaliseDecimalText, withLeadingZero } from './master-rules';

/**
 * What the Customers screens (SCR-12) and their routes share (STORY-02.02; SPEC section 4.2, architecture sections 5.1 and 6): the limits, the
 * words, and the checks of a typed field and of a typed rate. Pure and without zod, so the page does not carry them (NFR-009) and a client
 * component may import it. The server states the same rules again in `src/server/views/schemas/customers.ts`, which imports the limits and the
 * words from here, so a limit or a sentence is written once.
 *
 * The name and, since CR-01 item 6 (AQP-390), the short name are required (OQ-UX-04). The limits of the three contact fields are the build's own, because neither the architecture nor the
 * ux-spec gives one: they keep a pasted block of text out of a column, and are generous for a real phone number, address or e-mail address.
 */

/** The longest customer name. The same limit as every master's name (`master-rules.ts`). */
export const CUSTOMER_NAME_MAX_LENGTH = MASTER_NAME_MAX_LENGTH;
/**
 * The longest customer short name: the first part of the Excel file name (CR01-9). A proposal (A-CR01-4) that is one constant: the form, the schema, the message and the hint follow it. The
 * database allows 20 (`ck_customers_short_name_length`), so raising it up to there is a code-only change; lowering it leaves longer stored values valid, and the next edit of such a row is
 * refused until it is shortened.
 */
export const CUSTOMER_SHORT_NAME_MAX_LENGTH = 10;
// The limits of the contact fields and of the five CR-04 details (Type, State, Pincode, Country, GSTIN), the warnings and the phone list are in `customer-details.ts` (CR-04, AQP-589); the old names stay here for the callers
// that had them. The address limit is 500 since CR-04 (it was 300): a code-only change, the column is unbounded.
export { ADDRESS_MAX_LENGTH, EMAIL_MAX_LENGTH, PHONE_MAX_LENGTH, tooLongMessage };

/** AC-1: the words of the refusals, as the ux-spec SCR-12 gives them. */
export const CUSTOMER_NAME_REQUIRED_MESSAGE = 'Enter the customer name.';
export const CUSTOMER_NAME_TAKEN_MESSAGE = 'A customer with this name already exists.';
/** The short name's words (CR-01 item 6). The message for a taken short name names no other customer. */
export const SHORT_NAME_REQUIRED_MESSAGE = 'Enter a short name.';
export const SHORT_NAME_TOO_LONG_MESSAGE = `Keep the short name under ${CUSTOMER_SHORT_NAME_MAX_LENGTH} characters.`;
export const SHORT_NAME_CONTROL_MESSAGE = controlCharacterMessage('short name');
export const SHORT_NAME_TAKEN_MESSAGE = 'A customer with this short name already exists.';
export const EMAIL_FORMAT_MESSAGE = 'Enter an e-mail address like name@company.com.';
export const NOTHING_TO_CHANGE_CUSTOMER_MESSAGE = 'Change at least one of the details or a rate.';


/** The fields of the Details card, in the order the form draws them, so focus goes to the first one with a message. */
export const CUSTOMER_FIELD_NAMES = ['name', 'shortName', 'phone', 'email', 'address'] as const;
export type CustomerFieldName = (typeof CUSTOMER_FIELD_NAMES)[number];

/** The three contact fields: the audit entry names the ones that changed, never what they hold (architecture section 8). */
export const CONTACT_FIELD_NAMES = ['phone', 'email', 'address'] as const;
export type ContactFieldName = (typeof CONTACT_FIELD_NAMES)[number];

/** The Details card as the form holds it: text, with an empty string for a contact field that is not given. */
export type CustomerValues = { readonly [Field in CustomerFieldName]: string };

export type CustomerErrors = Readonly<Partial<Record<CustomerFieldName, string>>>;

/** A customer's details as stored: a contact field that is not given is `null`. */
export interface CustomerDetails {
  readonly name: string;
  /** Required, unique ignoring letter case, kept as typed (trimmed). Class Internal: not contact data. */
  readonly shortName: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly address: string | null;
  /**
   * CR-04 (AQP-582): the five new details and the phone list. A side that does not carry one of them (`undefined`) reads as empty, so a caller written before CR-04 compiles and reports no change for it. The
   * repository and the page always carry all six; they stop being optional when the last caller of the old shape is gone.
   */
  readonly customerType?: string | null | undefined;
  readonly state?: string | null | undefined;
  readonly pincode?: string | null | undefined;
  readonly country?: string | null | undefined;
  readonly gstin?: string | null | undefined;
  readonly phones?: ReadonlyArray<string> | undefined;
}

/** The part of the details a request asks to set. A contact field given as `null` is cleared. */
export interface CustomerFields {
  readonly name?: string | undefined;
  readonly shortName?: string | undefined;
  readonly phone?: string | null | undefined;
  readonly email?: string | null | undefined;
  readonly address?: string | null | undefined;
  readonly customerType?: string | null | undefined;
  readonly state?: string | null | undefined;
  readonly pincode?: string | null | undefined;
  readonly country?: string | null | undefined;
  readonly gstin?: string | null | undefined;
  /** The whole list as the page holds it: it replaces the stored one, order included (BR-099). */
  readonly phones?: ReadonlyArray<string> | undefined;
}

/** The one form in which a name is stored and compared: compatibility forms folded, surrounding spaces removed, runs of spaces made one. */
export function canonicalCustomerName(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

/** The one form in which a short name is stored: surrounding spaces removed, and nothing else changed (it is shown and used as typed; the file-name builder cleans it for a file). */
export function canonicalShortName(value: string): string {
  return value.trim();
}

/** The stored form of a contact field: surrounding spaces removed, and `null` when nothing is left. */
export function contactValue(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/** The message under the name field, or `null`: required, and at most 100 characters in the stored (canonical) form (AC-1). */
export function customerNameProblem(value: string): string | null {
  const trimmed = canonicalCustomerName(value);
  if (trimmed === '') return CUSTOMER_NAME_REQUIRED_MESSAGE;
  if (trimmed.length > CUSTOMER_NAME_MAX_LENGTH) return NAME_TOO_LONG_MESSAGE;
  return customerNameControlProblem(value);
}

/** A name is one line of visible text. Judged on what was typed: the canonical form turns a line break or a tab into a space, so it would hide them (SQR-15). */
export function customerNameControlProblem(value: string): string | null {
  return HIDDEN_OR_CONTROL.test(value.trim()) ? controlCharacterMessage('customer name') : null;
}

/** Nothing a person can see: spaces, control and format characters only. */
const NOTHING_VISIBLE = /^[\s\p{Cc}\p{Cf}]*$/u;

/** The message under the short-name field, or `null`: required, any printable text without a control character, and at most `CUSTOMER_SHORT_NAME_MAX_LENGTH` characters (a letter outside the basic plane counts as one, as the database counts). */
export function shortNameProblem(value: string): string | null {
  const stored = canonicalShortName(value);
  if (NOTHING_VISIBLE.test(stored)) return SHORT_NAME_REQUIRED_MESSAGE;
  if (Array.from(stored).length > CUSTOMER_SHORT_NAME_MAX_LENGTH) return SHORT_NAME_TOO_LONG_MESSAGE;
  return HIDDEN_OR_CONTROL.test(stored) ? SHORT_NAME_CONTROL_MESSAGE : null;
}

/** The message under the phone field, or `null`: at most 30 characters; a phone number is otherwise free text (AC-1). */
export function phoneProblem(value: string): string | null {
  return value.trim().length > PHONE_MAX_LENGTH ? tooLongMessage(PHONE_MAX_LENGTH) : null;
}

/** One `@` between two parts without spaces, and a dot in the part after it: "looks like an address", the whole of the check (AC-1). */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

/** The message under the e-mail field, or `null`: optional, at most 254 characters, and it must look like an address (AC-1). */
export function emailProblem(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  if (trimmed.length > EMAIL_MAX_LENGTH) return tooLongMessage(EMAIL_MAX_LENGTH);
  if (holdsSeveralAddresses(trimmed)) return EMAIL_SEVERAL_MESSAGE;
  if (HIDDEN_OR_CONTROL.test(trimmed)) return EMAIL_FORMAT_MESSAGE;
  return EMAIL_PATTERN.test(trimmed) ? null : EMAIL_FORMAT_MESSAGE;
}

/** The message under the address field, or `null`: optional, at most 500 characters (AC-1; 300 before CR-04). */
export function addressProblem(value: string): string | null {
  return customerDetailProblem('address', value);
}

const FIELD_CHECKS: Readonly<Record<CustomerFieldName, (value: string) => string | null>> = {
  name: customerNameProblem,
  shortName: shortNameProblem,
  phone: phoneProblem,
  email: emailProblem,
  address: addressProblem,
};

/** The message for one field of the Details card, or null. */
export function customerFieldProblem(field: CustomerFieldName, value: string): string | null {
  return FIELD_CHECKS[field](value);
}

/** The messages under the fields of the Details card, or none. Only the shape is checked here; whether a name is free is the server's. */
export function customerFormProblems(values: CustomerValues): CustomerErrors {
  const found: { -readonly [Field in CustomerFieldName]?: string } = {};
  for (const field of CUSTOMER_FIELD_NAMES) {
    const problem = customerFieldProblem(field, values[field]);
    if (problem !== null) found[field] = problem;
  }
  return found;
}

/** The Details card of a new customer is empty; an edit starts from the customer's own details. */
export function initialCustomerValues(original: CustomerDetails | null): CustomerValues {
  return { name: original?.name ?? '', shortName: original?.shortName ?? '', phone: original?.phone ?? '', email: original?.email ?? '', address: original?.address ?? '' };
}

/** The errors without the one for `field`, once the person has changed that field. */
export function withoutCustomerError(errors: CustomerErrors, field: CustomerFieldName): CustomerErrors {
  return Object.fromEntries(Object.entries(errors).filter(([name]) => name !== field));
}

/** The fields that are plain text beside the name, the short name and the contact fields: CR-04's five details, minus GSTIN, which has its own canonical form. */
const NEW_TEXT_DETAILS = ['customerType', 'state', 'pincode', 'country'] as const;

/**
 * What really changes when `wanted` is applied to a customer's details: only a field that is given and differs (the name compared in its
 * canonical form but with letter case kept, so "acme" to "Acme" counts; a contact field compared as stored, so "" and `null` are one value).
 * An empty result changes nothing, writes no entry on the server and sends no request from the screen. The one rule of both.
 */
export function detailChangesFrom(before: CustomerDetails, wanted: CustomerFields): CustomerFields {
  const changes: { -readonly [Field in keyof CustomerFields]: CustomerFields[Field] } = {};
  if (wanted.name !== undefined && canonicalCustomerName(wanted.name) !== before.name) changes.name = canonicalCustomerName(wanted.name);
  // The short name is compared as stored, letter case kept: "acme" to "ACME" is a change.
  if (wanted.shortName !== undefined && canonicalShortName(wanted.shortName) !== before.shortName) changes.shortName = canonicalShortName(wanted.shortName);
  for (const field of CONTACT_FIELD_NAMES) {
    const given = wanted[field];
    if (given !== undefined && contactValue(given) !== before[field]) changes[field] = contactValue(given);
  }
  for (const field of NEW_TEXT_DETAILS) {
    const given = wanted[field];
    if (given !== undefined && contactValue(given) !== (before[field] ?? null)) changes[field] = contactValue(given);
  }
  // GSTIN is stored in capital letters, so "00aaaaa0000a1z0" and "00AAAAA0000A1Z0" are one value.
  if (wanted.gstin !== undefined && canonicalGstin(wanted.gstin) !== canonicalGstin(before.gstin)) changes.gstin = canonicalGstin(wanted.gstin);
  // The phone list is compared as stored: trimmed, no empty row, no exact repeat, order kept. A different order is a change.
  if (wanted.phones !== undefined) {
    const list = canonicalPhoneList(wanted.phones);
    const stored = canonicalPhoneList(before.phones ?? []);
    if (list.length !== stored.length || list.some((number, index) => number !== stored[index])) changes.phones = list;
  }
  return changes;
}

/**
 * The names an audit entry keeps for a set of changes: the nine of `CUSTOMER_AUDIT_DETAILS`, in their order, **never a value** (AC-7). The name is not one of them. The legacy `phone` field of an older
 * caller counts as `phones`, so an edit made through it is still named.
 */
export function changedAuditDetails(changes: CustomerFields): ReadonlyArray<CustomerAuditDetail> {
  return CUSTOMER_AUDIT_DETAILS.filter((detail) => {
    if (detail === 'phones') return changes.phones !== undefined || changes.phone !== undefined;
    return changes[detail] !== undefined;
  });
}

/** The names of the contact fields a set of changes touches, in the order of the form. */
export function changedContactFields(changes: CustomerFields): ReadonlyArray<ContactFieldName> {
  return CONTACT_FIELD_NAMES.filter((field) => changes[field] !== undefined);
}

/** The body of an add or an edit for what was typed: the name in its canonical form and a contact field as `null` when it is empty. */
export function customerBody(values: CustomerValues): {
  readonly name: string;
  readonly shortName: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly address: string | null;
} {
  return { name: canonicalCustomerName(values.name), shortName: canonicalShortName(values.shortName), phone: contactValue(values.phone), email: contactValue(values.email), address: contactValue(values.address) };
}

// ---- Rates (AC-2) ------------------------------------------------------------------------------------------------------------

/** One of the customer's rates beside the Process Master's current default for it. The values are decimal text with at least two decimals. */
export interface CustomerRate {
  readonly processItemId: string;
  readonly name: string;
  readonly unit: string;
  readonly defaultValue: string;
  readonly value: string;
}

/** The message for a typed rate, or null: a number of 0 or more with up to 2 decimals, for every rate, a percent rate included (AC-2 as amended, SPEC D-24). */
export function rateProblem(value: string): string | null {
  return DECIMAL_TEXT_PATTERN.test(withLeadingZero(value.trim())) ? null : DECIMAL_TEXT_MESSAGE;
}

/** A typed rate as the stored text: no leading zeros and two decimals, so "0.5" and "00.50" are one value. Must satisfy `rateProblem` first. */
export function rateText(value: string): string {
  return normaliseDecimalText(value);
}

/** Does the customer's value differ from the Process Master's default? Both are compared as stored text, so "11" and "11.00" are one value. */
export function differsFromDefault(rate: Pick<CustomerRate, 'defaultValue' | 'value'>): boolean {
  return rateText(rate.value) !== rateText(rate.defaultValue);
}

/** How many of the rates differ from their default: the number SCR-12's list shows. */
export function differCount(rates: ReadonlyArray<Pick<CustomerRate, 'defaultValue' | 'value'>>): number {
  return rates.filter(differsFromDefault).length;
}
