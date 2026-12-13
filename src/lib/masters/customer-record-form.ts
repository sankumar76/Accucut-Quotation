import {
  canonicalPhoneList,
  customerDetailProblem,
  customerWarningFor,
  PHONES_LIMIT_MESSAGE,
  PHONES_MAX_COUNT,
  phoneEntryProblem,
  phonesProblem,
  type CustomerWarningText,
} from './customer-details';
import {
  addressProblem,
  customerNameProblem,
  detailChangesFrom,
  emailProblem,
  shortNameProblem,
  type CustomerDetails,
  type CustomerFields,
} from './customers';

/**
 * What the customer page (view, edit) and the New customer page hold and check before anything is sent (CR-04 story 14.01, AQP-593 and AQP-595; SCR-27, ux-spec 0.11.7). Pure, so the rules are tested without
 * a browser and the screens only draw. Only the shape is checked here, by the same functions the server states them with (one rule, BR-092); whether a Code or a name is free is the server's.
 *
 * The nine details are text; a phone number is one row of the phone editor, with a key of its own so a row keeps its place while its neighbours are removed or added. Messages are keyed by the field name,
 * by `phones` (the list as a whole) or by `phone:<key>` (one row); warnings by the same keys.
 */

/** The nine details in the order of the form (ux-spec "Fields"): the Code and the Name first, then the optional ones. */
export const RECORD_FIELDS = ['shortName', 'name', 'customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin'] as const;
export type RecordField = (typeof RECORD_FIELDS)[number];

/** The nine details as the form holds them: text, an empty string for one that is not given. */
export type RecordValues = { readonly [Field in RecordField]: string };

export const EMPTY_RECORD_VALUES: RecordValues = { shortName: '', name: '', customerType: '', address: '', state: '', pincode: '', country: '', email: '', gstin: '' };

/** One row of the phone editor. `saved` rows came from the server (a new row is badged `New`); a `removed` row is struck through until Save, with Undo. */
export interface PhoneEntry {
  readonly key: string;
  readonly text: string;
  readonly saved: boolean;
  readonly removed: boolean;
}

/** The messages under the controls, by `RecordField`, `phones` or `phoneKey(key)`. */
export type RecordMessages = Readonly<Partial<Record<string, string>>>;

export const PHONES_KEY = 'phones';
export const phoneKey = (key: string): string => `phone:${key}`;

/** What the page needs of a customer to start its form: the details as stored (`null` for not given) and the numbers in saved order. */
export type RecordSource = Pick<CustomerDetails, 'name' | 'shortName' | 'email' | 'address' | 'customerType' | 'state' | 'pincode' | 'country' | 'gstin'> & {
  readonly phones: ReadonlyArray<string>;
};

/** The form's values for a customer, or the empty form for a new one. */
export function recordValuesOf(source: RecordSource | null): RecordValues {
  if (source === null) return EMPTY_RECORD_VALUES;
  return {
    shortName: source.shortName,
    name: source.name,
    customerType: source.customerType ?? '',
    address: source.address ?? '',
    state: source.state ?? '',
    pincode: source.pincode ?? '',
    country: source.country ?? '',
    email: source.email ?? '',
    gstin: source.gstin ?? '',
  };
}

/** The phone rows for a customer's saved numbers; a counter makes the keys, so the list is the same on the server and in the browser. */
export function phoneEntriesOf(phones: ReadonlyArray<string>): ReadonlyArray<PhoneEntry> {
  return phones.map((text, index) => ({ key: `s${index}`, text, saved: true, removed: false }));
}

/** The numbers a Save sends: the rows not removed, trimmed, a row left empty dropped (BR-099), exact repeats dropped, order kept. */
export function keptPhones(entries: ReadonlyArray<PhoneEntry>): ReadonlyArray<string> {
  return canonicalPhoneList(entries.filter((entry) => !entry.removed).map((entry) => entry.text));
}

/** How many numbers are on the page and count towards the limit of 10: the rows not removed (an empty one too, as it is a row the person added). */
export function countedPhoneRows(entries: ReadonlyArray<PhoneEntry>): number {
  return entries.filter((entry) => !entry.removed).length;
}

/** The sentence that stands beside `Add phone number` at the limit (disabled with the reason in words), or `null`. */
export function addPhoneBlockedMessage(entries: ReadonlyArray<PhoneEntry>): string | null {
  return countedPhoneRows(entries) >= PHONES_MAX_COUNT ? PHONES_LIMIT_MESSAGE : null;
}

/** The message of a detail, or `null`: the one function the server uses (BR-092). */
export function recordFieldProblem(field: RecordField, value: string): string | null {
  switch (field) {
    case 'shortName':
      return shortNameProblem(value);
    case 'name':
      return customerNameProblem(value);
    case 'email':
      return value.trim() === '' ? null : emailProblem(value.trim());
    case 'address':
      return value.trim() === '' ? null : addressProblem(value.trim());
    case 'customerType':
    case 'state':
    case 'pincode':
    case 'country':
    case 'gstin':
      return value.trim() === '' ? null : customerDetailProblem(field, value.trim());
  }
}

/** The message of one phone row as typed (two numbers in one row, a control character, over 30 characters), or `null`; an empty row has none. The one rule a blur and a Save both use (SQR-04). */
export function phoneRowProblem(text: string): string | null {
  return text.trim() === '' ? null : phoneEntryProblem(text.trim());
}

/** The messages for what was typed: each detail, and each phone row by its key; the list as a whole when it is over 10 numbers. Nothing is checked on a removed row. */
export function recordProblems(values: RecordValues, entries: ReadonlyArray<PhoneEntry>): RecordMessages {
  const found: Record<string, string> = {};
  for (const field of RECORD_FIELDS) {
    const problem = recordFieldProblem(field, values[field]);
    if (problem !== null) found[field] = problem;
  }
  for (const entry of entries) {
    if (entry.removed) continue;
    const problem = phoneRowProblem(entry.text);
    if (problem !== null) found[phoneKey(entry.key)] = problem;
  }
  const tooMany = phonesProblem(keptPhones(entries));
  if (tooMany !== null) found[PHONES_KEY] = tooMany;
  return found;
}

/** The keys of every control in the order of the page, so focus goes to the first one with a message. */
export function recordFieldOrder(entries: ReadonlyArray<PhoneEntry>): ReadonlyArray<string> {
  return [...RECORD_FIELDS, ...entries.map((entry) => phoneKey(entry.key)), PHONES_KEY];
}

/** The warning (W01 to W04) of one detail as typed, or `null`. A warning never blocks a Save (BR-089). */
export function recordFieldWarning(field: RecordField, value: string): CustomerWarningText | null {
  return field === 'gstin' || field === 'pincode' || field === 'country' ? customerWarningFor(field, value.trim()) : null;
}

/** The warning of one phone row as typed, or `null`. */
export function phoneWarning(text: string): CustomerWarningText | null {
  return customerWarningFor('phone', text.trim());
}

/** What an add and the comparison of a save are made of: the nine details and the numbers (never the legacy `phone` text). */
export type NewCustomerBodyOfRecord = Omit<CustomerFields, 'name' | 'shortName' | 'phone'> & { readonly name: string; readonly shortName: string; readonly phone?: undefined };

/** The body of an add: every detail as typed, `null` for one left empty, and the numbers. The Code and the Name are in the form the server stores them in. */
export function newCustomerBody(values: RecordValues, entries: ReadonlyArray<PhoneEntry>): NewCustomerBodyOfRecord {
  const text = (field: RecordField): string | null => (values[field].trim() === '' ? null : values[field].trim());
  return {
    name: values.name.trim(),
    shortName: values.shortName.trim(),
    customerType: text('customerType'),
    address: text('address'),
    state: text('state'),
    pincode: text('pincode'),
    country: text('country'),
    email: text('email'),
    gstin: text('gstin'),
    phones: keptPhones(entries),
  };
}

/** What really changed on the page; an empty object for nothing. The one rule the server uses (`detailChangesFrom`), so "nothing to save" here and "no entry" there agree. */
export function recordChanges(original: RecordSource & { readonly phone?: string | null | undefined }, values: RecordValues, entries: ReadonlyArray<PhoneEntry>): CustomerFields {
  const before: CustomerDetails = { ...original, phone: original.phone ?? null };
  return detailChangesFrom(before, newCustomerBody(values, entries));
}

/** The server's messages for the controls this page has: a detail by name, the list by `phones`, and `phones.<index>` as the row it was in what was sent. */
export function serverRecordErrors(fields: Readonly<Record<string, string>>, entries: ReadonlyArray<PhoneEntry>): RecordMessages {
  const found: Record<string, string> = {};
  // The server numbers what it read: the rows in order, an empty one and a repeat of an earlier row dropped, as `keptPhones` sends them (SQR-18).
  const seen = new Set<string>();
  const sent = entries.filter((entry) => {
    const number = entry.text.trim();
    if (entry.removed || number === '' || seen.has(number)) return false;
    seen.add(number);
    return true;
  });
  for (const [field, message] of Object.entries(fields)) {
    const index = /^phones\.(\d+)$/.exec(field)?.[1];
    const row = index === undefined ? undefined : sent[Number(index)];
    if (row !== undefined) found[phoneKey(row.key)] = message;
    else if (field === PHONES_KEY) found[PHONES_KEY] = message;
    else if (RECORD_FIELDS.some((name) => name === field)) found[field] = message;
  }
  return found;
}

/** The messages without the one for `key`, once the person has changed that control. */
export function withoutRecordMessage(messages: RecordMessages, key: string): RecordMessages {
  return Object.fromEntries(Object.entries(messages).filter(([name]) => name !== key));
}

/** Is the new Code the same letters as the old one in other case? Then the dialog says only the capital letters change (BR-095, DL-741). */
export function isCapitalsOnlyChange(from: string, to: string): boolean {
  return from !== to && from.toLowerCase() === to.toLowerCase();
}
