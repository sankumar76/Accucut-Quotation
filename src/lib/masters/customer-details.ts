/**
 * The rules of a customer's details beyond the name and the short name, in one pure module (CR-04 story 14.01, AQP-582, AQP-589; architecture note `cr04-customer-master-sizing.md` r7, sections 2.1 to 2.3, 3.3.2
 * and 3.7). The customer form, the customer routes and the Excel import all use it (BR-092), so the page and the import cannot drift: the limits, the words, the warnings W01 to W04, the split of a list of phone
 * numbers, the canonical forms and the nine names the audit entry keeps. Pure and without zod, so a client component may import it (NFR-009).
 *
 * **No limit here is a database bound** (Q-49, DL-736): the columns are unbounded `TEXT`, a value that is over its limit is refused by the form, the route or the import row and is never cut, and raising or
 * lowering a limit is a change to this file only.
 */

// ---- Limits (ASSUMPTION-87; the field table of ux-spec SCR-27) ------------------------------------------------------------------

export const CUSTOMER_TYPE_MAX_LENGTH = 40;
export const ADDRESS_MAX_LENGTH = 500;
export const STATE_MAX_LENGTH = 60;
export const PINCODE_MAX_LENGTH = 10;
export const COUNTRY_MAX_LENGTH = 60;
/** The longest e-mail address there can be (RFC 5321: 254 characters). One address per customer (DL-736). */
export const EMAIL_MAX_LENGTH = 254;
/** 20, not 15, so a malformed value can be warned about (W01) and still saved as typed, never cut. */
export const GSTIN_MAX_LENGTH = 20;
/** One phone entry; one Mobile cell is held to the same limits because the cell is the customer's whole list (BR-099). */
export const PHONE_MAX_LENGTH = 30;
export const PHONES_MAX_COUNT = 10;

/**
 * A control character (a line break, a tab, NUL) or a hidden format character (a zero-width space, a joiner, a bidi override). One rule for the short name, every detail, the phone rows and the import's P04, so the
 * form, the route and the import cannot drift (SQR-15). A zero-width character would make two values that look alike differ, and NUL is a database error (22021) that must be a 422 and never a 500.
 */
export const HIDDEN_OR_CONTROL = /[\p{Cc}\p{Cf}]/u;
/** The same, for a value that may span lines (the address): a line break is allowed there. */
const HIDDEN_OR_CONTROL_BESIDES_LINE_BREAKS = /[^\P{Cc}\n\r]|\p{Cf}/u;

/** "Enter the state without line breaks, hidden characters or other control characters.": the one sentence of every single-line field, with the field named (ux-spec 0.50). */
export const controlCharacterMessage = (fieldWords: string): string => `Enter the ${fieldWords} without line breaks, hidden characters or other control characters.`;
/** The address may hold several lines, so it does not say "line breaks". */
export const ADDRESS_CONTROL_MESSAGE = 'Enter the address without hidden characters or other control characters. You can use more than one line.';
/** One phone row holds one number (SQR-04): a line break does not make a second number, and the form never splits or cuts what was typed. */
export const PHONE_ONE_PER_ROW_MESSAGE = 'Enter one phone number per row. Use Add phone number for the next one.';
export const PHONE_CONTROL_MESSAGE = 'Enter the phone number without hidden characters or other control characters.';
/** What ends one number in a Mobile cell (`splitPhoneList`): a comma, a semicolon, a slash or a line break. A phone row that holds one is refused, so what the form saves and what the import reads cannot differ. */
const PHONE_SEPARATOR = /[,;/\r\n]/;

/** "Use 40 characters or fewer.": the one sentence of every limit of the field table. */
export const tooLongMessage = (limit: number): string => `Use ${limit} characters or fewer.`;
/** Beside the disabled Add button at 10 numbers, and the refusal of an eleventh from the route. */
export const PHONES_LIMIT_MESSAGE = `A customer can have up to ${PHONES_MAX_COUNT} phone numbers.`;
/** The E-mail box holds two addresses, for example separated by a semicolon (DL-736). */
export const EMAIL_SEVERAL_MESSAGE = 'Enter one e-mail address. A customer has one.';

/** The details that have a length limit and no other rule (E-mail has its own check, `emailProblem`). */
export const LIMITED_DETAIL_FIELDS = ['customerType', 'address', 'state', 'pincode', 'country', 'gstin'] as const;
export type LimitedDetailField = (typeof LIMITED_DETAIL_FIELDS)[number];

/** The words that name each detail in the control-character sentence. */
const DETAIL_WORDS: Readonly<Record<Exclude<LimitedDetailField, 'address'>, string>> = {
  customerType: 'customer type',
  state: 'state',
  pincode: 'pincode',
  country: 'country',
  gstin: 'GSTIN',
};

const DETAIL_LIMITS: Readonly<Record<LimitedDetailField, number>> = {
  customerType: CUSTOMER_TYPE_MAX_LENGTH,
  address: ADDRESS_MAX_LENGTH,
  state: STATE_MAX_LENGTH,
  pincode: PINCODE_MAX_LENGTH,
  country: COUNTRY_MAX_LENGTH,
  gstin: GSTIN_MAX_LENGTH,
};

/** The limit of a field, for a message that names it and for the form's hints. */
export function detailLimit(field: LimitedDetailField): number {
  return DETAIL_LIMITS[field];
}

/** Does the value hold a control or hidden character? A line break is allowed in an address and nowhere else. The form, the route and the import (P04) all ask this. */
export function hasHiddenOrControlCharacter(field: LimitedDetailField, value: string): boolean {
  const stored = value.trim();
  return field === 'address' ? HIDDEN_OR_CONTROL_BESIDES_LINE_BREAKS.test(stored) : HIDDEN_OR_CONTROL.test(stored);
}

/** The message under a detail, or `null`: optional, at most its limit in the stored (trimmed) form, and no control or hidden character. The value is never cut. */
export function customerDetailProblem(field: LimitedDetailField, value: string): string | null {
  const limit = DETAIL_LIMITS[field];
  const stored = value.trim();
  if (stored.length > limit) return tooLongMessage(limit);
  if (!hasHiddenOrControlCharacter(field, stored)) return null;
  return field === 'address' ? ADDRESS_CONTROL_MESSAGE : controlCharacterMessage(DETAIL_WORDS[field]);
}

/**
 * The message under one phone entry, or `null`: one number (no comma, semicolon, slash or line break, which would be several), no control or hidden character, and at most 30 characters; an empty row is dropped on
 * Save without a message. Never splits and never cuts: a refused value stays as typed (SQR-04). The form, the route and the import use this one function, so `canonicalPhoneList(rows)` of the accepted rows equals
 * `splitPhoneList` of the joined cell.
 */
export function phoneEntryProblem(value: string): string | null {
  const stored = value.trim();
  if (PHONE_SEPARATOR.test(stored)) return PHONE_ONE_PER_ROW_MESSAGE;
  if (HIDDEN_OR_CONTROL.test(stored)) return PHONE_CONTROL_MESSAGE;
  return stored.length > PHONE_MAX_LENGTH ? tooLongMessage(PHONE_MAX_LENGTH) : null;
}

/** The message for a whole list of entries, or `null`: at most 10 numbers, counted after the empty rows are dropped. */
export function phonesProblem(entries: ReadonlyArray<string>): string | null {
  return canonicalPhoneList(entries).length > PHONES_MAX_COUNT ? PHONES_LIMIT_MESSAGE : null;
}

/**
 * True when the text holds two or more things that each look like the start of an address, separated by white space, a comma, a semicolon, a slash or a bar: two addresses (DL-736). A single malformed address such as
 * "name@@company.com" is not "several". The import's problem row P09 carries this as the detail `several`, so the screen can say "One e-mail address per customer".
 */
export function holdsSeveralAddresses(value: string): boolean {
  return value.split(/[\s,;/|]+/).filter((part) => part.includes('@')).length > 1;
}

// ---- Canonical forms ----------------------------------------------------------------------------------------------------------

/** GSTIN is stored in capital letters, trimmed; `null` when nothing is left (BR-090). */
export function canonicalGstin(value: string | null | undefined): string | null {
  const trimmed = value?.trim().toUpperCase() ?? '';
  return trimmed === '' ? null : trimmed;
}

/**
 * The phone list as it is stored: each entry trimmed, an empty entry dropped, the first copy of an exact repeat kept, and the order kept (BR-099). The form's rows and the import's cell both end here.
 */
export function canonicalPhoneList(entries: ReadonlyArray<string>): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const entry of entries) {
    const number = entry.trim();
    if (number === '' || seen.has(number)) continue;
    seen.add(number);
    list.push(number);
  }
  return list;
}

/**
 * The one split of a Mobile cell (ASSUMPTION-82, BR-099), used by the import, the form and the download. A piece ends at a comma, a semicolon, a slash or a line break (CR, LF or CRLF); a space, a hyphen, a
 * bracket, a dot or a leading `+` belongs to the number. Each piece is trimmed, an empty piece is dropped, the first copy of an exact repeat is kept and the order is kept. Nothing is ever cut or counted here:
 * the limits are checked afterwards (P08).
 *
 * The migration `20261213100000_customer_master_details` states the same split in SQL (`regexp_split_to_table(phone, '[,;/\r\n]+')`), and an integration test runs both on the same strings.
 */
export function splitPhoneList(text: string): string[] {
  return canonicalPhoneList(text.split(/[,;/\r\n]+/));
}

/** The stored numbers a new list takes away, by exact text, in the stored order: what the import's preview counts as "numbers removed" (BR-100). */
export function phonesRemoved(before: ReadonlyArray<string>, after: ReadonlyArray<string>): string[] {
  const kept = new Set(after);
  return before.filter((number) => !kept.has(number));
}

// ---- Warnings W01 to W04 (BR-089, BR-092): they never refuse, the value is saved as typed -----------------------------------------

export type Cr04WarningCode = 'W01' | 'W02' | 'W03' | 'W04';
/** The values that can carry a warning: a phone entry is `phone`; in a route's answer the field is `phones`. */
export type WarningValueField = 'gstin' | 'pincode' | 'country' | 'phone';
export interface CustomerWarningText {
  readonly code: Cr04WarningCode;
  readonly message: string;
}
/** A warning as a route answers it: `{ field, code }` and no value. */
export interface CustomerWarning {
  readonly field: 'gstin' | 'pincode' | 'country' | 'phones';
  readonly code: Cr04WarningCode;
}

/** 2 digits, 5 letters, 4 digits, 1 letter, 1 letter or digit from 1 to 9 or A to Z, the letter Z, 1 letter or digit (CR04-W01). Judged on the capital-letter form. */
const GSTIN_FORMAT = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const SIX_DIGITS = /^[0-9]{6}$/;
const ONLY_DIGITS = /^[0-9]+$/;
const PHONE_DIGIT_LIMIT = 15;

const GSTIN_WARNING = 'This is not 15 characters in the GSTIN format. It will be saved as typed.';
const PINCODE_WARNING = 'This is not 6 digits. It will be saved as typed.';
const COUNTRY_WARNING = 'This is only digits. Check that it is a country and not a pincode. It will be saved as typed.';
const PHONE_DIGITS_WARNING = 'This has more than 15 digits, so it may be two numbers run together. It will be saved as typed.';
const PHONE_LETTER_WARNING = 'This contains a letter. It will be saved as typed.';

/** The warning for one typed value, or `null`: an empty value never warns. The form shows it on blur; the route and the import use the same function. */
export function customerWarningFor(field: WarningValueField, value: string | null | undefined): CustomerWarningText | null {
  const typed = value?.trim() ?? '';
  if (typed === '') return null;
  switch (field) {
    case 'gstin':
      return GSTIN_FORMAT.test(typed.toUpperCase()) ? null : { code: 'W01', message: GSTIN_WARNING };
    case 'pincode':
      return SIX_DIGITS.test(typed) ? null : { code: 'W02', message: PINCODE_WARNING };
    case 'country':
      return ONLY_DIGITS.test(typed) ? { code: 'W03', message: COUNTRY_WARNING } : null;
    case 'phone':
      if (/\p{L}/u.test(typed)) return { code: 'W04', message: PHONE_LETTER_WARNING };
      return typed.replace(/[^0-9]/g, '').length > PHONE_DIGIT_LIMIT ? { code: 'W04', message: PHONE_DIGITS_WARNING } : null;
  }
}

/** Every warning of a record as a route answers it: GSTIN, Pincode, Country, and one for each phone entry that has one. */
export function customerWarnings(record: {
  readonly gstin?: string | null | undefined;
  readonly pincode?: string | null | undefined;
  readonly country?: string | null | undefined;
  readonly phones?: ReadonlyArray<string> | undefined;
}): CustomerWarning[] {
  const found: CustomerWarning[] = [];
  const single = [
    ['gstin', customerWarningFor('gstin', record.gstin)],
    ['pincode', customerWarningFor('pincode', record.pincode)],
    ['country', customerWarningFor('country', record.country)],
  ] as const;
  for (const [field, warning] of single) if (warning !== null) found.push({ field, code: warning.code });
  for (const number of record.phones ?? []) {
    const warning = customerWarningFor('phone', number);
    if (warning !== null) found.push({ field: 'phones', code: warning.code });
  }
  return found;
}

// ---- The closed lists of the import (BR-088, BR-089): problem or warning is one line each -----------------------------------------

export type Cr04CheckKind = 'problem' | 'warning';

/**
 * P01 to P11 are problems and W01 to W04 are warnings (catalogue, "Problem rows and warnings"). P07 is retired (a deleted customer's Code is restored, DL-740) and its code is not re-used. A ruling that turns a
 * warning into a problem, or the reverse, is a one-line change here (sizing 3.3.2). W04 stays a warning (DL-624 (2)); only P08 (a limit) and P10 (an unreadable cell) make a phone cell a problem.
 */
export const CR04_CHECK_KIND = {
  P01: 'problem',
  P02: 'problem',
  P03: 'problem',
  P04: 'problem',
  P05: 'problem',
  P06: 'problem',
  P08: 'problem',
  P09: 'problem',
  P10: 'problem',
  P11: 'problem',
  W01: 'warning',
  W02: 'warning',
  W03: 'warning',
  W04: 'warning',
} as const satisfies Readonly<Record<string, Cr04CheckKind>>;

export type Cr04CheckCode = keyof typeof CR04_CHECK_KIND;

export function isCr04Problem(code: Cr04CheckCode): boolean {
  return CR04_CHECK_KIND[code] === 'problem';
}

/**
 * One reason or warning of a row: the code, the column and, for a limit, the limit. **It never carries the cell's value** (RISK-048, sizing 3.3.2); the preview shows the value from the parsed row. `several` is
 * the P09 detail for a cell with more than one address (DL-736), so the screen can say "One e-mail address per customer".
 */
export interface Cr04Reason {
  readonly code: Cr04CheckCode;
  readonly column: string;
  readonly limit?: number;
  readonly several?: true;
}

// ---- What the audit entry names (AC-7, sizing 3.7) ------------------------------------------------------------------------------

/**
 * The field names a customer entry keeps in `details`: exactly nine, in this order, matched one to one with the words of SCR-16 "Customer entries" (the map is in `audit-events.ts`). `name` is not one of them:
 * a Name change shows through the Name values the entry keeps. A name is stored here, a value never is.
 */
export const CUSTOMER_AUDIT_DETAILS = ['shortName', 'customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin', 'phones'] as const;
export type CustomerAuditDetail = (typeof CUSTOMER_AUDIT_DETAILS)[number];
