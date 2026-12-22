import { textOf, type ImportCell } from './customer-import-cells';
import { CUSTOMER_IMPORT_HEADINGS, IMPORT_DATA_KEYS, type ImportDataKey } from './customer-import-headings';
import type { ImportReason, ImportWarning } from './customer-import-preview';
import type { RawImportRow } from './customer-import-reading';
import {
  canonicalGstin,
  customerWarningFor,
  detailLimit,
  EMAIL_MAX_LENGTH,
  EMAIL_SEVERAL_MESSAGE,
  HIDDEN_OR_CONTROL,
  PHONE_MAX_LENGTH,
  PHONES_MAX_COUNT,
  splitPhoneList,
  type LimitedDetailField,
} from './customer-details';
import { canonicalCustomerName, CUSTOMER_NAME_MAX_LENGTH, CUSTOMER_SHORT_NAME_MAX_LENGTH, emailProblem, EMAIL_FORMAT_MESSAGE } from './customers';

/**
 * The checks of one row of the import file (STORY-14.02 AC-4, AC-8; BR-088, BR-089, BR-092; sizing r7 3.3.2): P01 to P04 and P08 to P10, and the warnings W01 to W04. Pure.
 *
 * **One set of rules.** Every limit, every canonical form and every warning is read from the rules the customer form and the customer routes already use (`customer-details.ts`, `customers.ts`), so the
 * import and the page cannot drift (BR-092). A row collects **every** reason, in the order of the columns, never only the first. A reason names the Excel row (carried by the row), the heading and, for a limit,
 * the limit: **never the cell's value** (RISK-048, NFR-041). The one place a cell is kept beside its reason is `emailCell`, set only for P09 with several addresses, so that the screen can quote the cell the Admin
 * has to fix; it is on the parsed row and is never put into a reason, a log line or an error.
 *
 * The cross-row checks (P05, and P06 against the other rows and the portal) need the whole file and the stored customers and are made by the planner (`customer-import-plan.ts`).
 */

/**
 * P04: does the stored (trimmed) value hold a control or hidden character? A line break is allowed in an address and nowhere else. It asks `HIDDEN_OR_CONTROL`, the rule of the customer form and routes (BR-092),
 * after turning each line break of an address into a space, which gives the same answer as the address rule of `customerDetailProblem` (every control character but `\n` and `\r`, and every format character).
 * A space and not nothing: taking the break out would put the characters on its two sides side by side, and a lone high surrogate before it and a lone low surrogate after it would join into one hidden character
 * that the form never sees (SQR-583-78).
 */
const hasHiddenOrControlCharacter = (field: LimitedDetailField, value: string): boolean => {
  const stored = value.trim();
  return HIDDEN_OR_CONTROL.test(field === 'address' ? stored.replace(/[\r\n]/g, ' ') : stored);
};

/** The heading of each data column, as the file states it and as a reason names it. */
const headingOf = (key: ImportDataKey): string => CUSTOMER_IMPORT_HEADINGS.find((entry) => entry.key === key)?.heading ?? key;
export const HEADING_OF: Readonly<Record<ImportDataKey, string>> = {
  shortName: headingOf('shortName'),
  name: headingOf('name'),
  customerType: headingOf('customerType'),
  address: headingOf('address'),
  state: headingOf('state'),
  pincode: headingOf('pincode'),
  country: headingOf('country'),
  mobile: headingOf('mobile'),
  email: headingOf('email'),
  gstin: headingOf('gstin'),
};

export interface ParsedImportRow {
  readonly excelRow: number;
  /** The Code as typed, trimmed; `null` for an empty or an unreadable cell. */
  readonly shortName: string | null;
  /** The Name in its canonical form; `null` for an empty or an unreadable cell. */
  readonly name: string | null;
  readonly customerType: string | null;
  readonly address: string | null;
  readonly state: string | null;
  readonly pincode: string | null;
  readonly country: string | null;
  readonly email: string | null;
  /** The GSTIN in capital letters. */
  readonly gstin: string | null;
  /** The Mobile cell split into numbers, in order, an exact repeat kept once. */
  readonly phones: ReadonlyArray<string>;
  /** The Email cell as typed, only when it holds several addresses (P09, `several`). */
  readonly emailCell: string | null;
  readonly reasons: ReadonlyArray<ImportReason>;
  readonly warnings: ReadonlyArray<ImportWarning>;
}

const DETAIL_KEYS: ReadonlyArray<Extract<ImportDataKey, LimitedDetailField>> = ['customerType', 'address', 'state', 'pincode', 'country', 'gstin'];

const unreadableOf = (cell: ImportCell): Extract<ImportCell, { kind: 'unreadable' }> | null => (cell.kind === 'unreadable' ? cell : null);

/** The column's checks in the order of the file: the Code, the Name, then the six details, Mobile and Email as the file's columns come. */
export function checkImportRow(row: RawImportRow): ParsedImportRow {
  const reasons: ImportReason[] = [];
  const text = (key: ImportDataKey): string | null => textOf(row.cells[key]);
  let emailCell: string | null = null;

  for (const key of IMPORT_DATA_KEYS) {
    const column = HEADING_OF[key];
    const cell = row.cells[key];
    const bad = unreadableOf(cell);
    if (bad !== null) {
      reasons.push({ code: 'P10', column, why: bad.why });
      continue;
    }
    const value = text(key);

    if (key === 'shortName') {
      if (value === null || HIDDEN_ONLY.test(value)) reasons.push({ code: 'P01', column });
      else {
        if (Array.from(value).length > CUSTOMER_SHORT_NAME_MAX_LENGTH) reasons.push({ code: 'P03', column, limit: CUSTOMER_SHORT_NAME_MAX_LENGTH });
        if (HIDDEN_OR_CONTROL.test(value)) reasons.push({ code: 'P04', column });
      }
    } else if (key === 'name') {
      if (value === null) reasons.push({ code: 'P02', column });
      else {
        if (canonicalCustomerName(value).length > CUSTOMER_NAME_MAX_LENGTH) reasons.push({ code: 'P08', column, limit: CUSTOMER_NAME_MAX_LENGTH });
        if (HIDDEN_OR_CONTROL.test(value)) reasons.push({ code: 'P04', column });
      }
    } else if (key === 'mobile') {
      if (value !== null) reasons.push(...phoneReasons(column, splitPhoneList(value)));
    } else if (key === 'email') {
      if (value !== null) {
        const problem = emailProblem(value);
        if (problem === EMAIL_SEVERAL_MESSAGE) {
          reasons.push({ code: 'P09', column, several: true });
          emailCell = value;
        } else if (problem === EMAIL_FORMAT_MESSAGE) reasons.push({ code: 'P09', column });
        else if (problem !== null) reasons.push({ code: 'P08', column, limit: EMAIL_MAX_LENGTH });
      }
    } else if (value !== null && isDetail(key)) {
      if (value.length > detailLimit(key)) reasons.push({ code: 'P08', column, limit: detailLimit(key) });
      if (hasHiddenOrControlCharacter(key, value)) reasons.push({ code: 'P04', column });
    }
  }

  const gstin = canonicalGstin(text('gstin'));
  const mobile = text('mobile');
  const phones = mobile === null ? [] : splitPhoneList(mobile);
  const name = text('name');
  const parsed = {
    excelRow: row.excelRow,
    shortName: text('shortName'),
    name: name === null ? null : canonicalCustomerName(name),
    customerType: text('customerType'),
    address: text('address'),
    state: text('state'),
    pincode: text('pincode'),
    country: text('country'),
    email: text('email'),
    gstin,
    phones,
    emailCell,
    reasons,
  };
  return { ...parsed, warnings: reasons.length > 0 ? [] : warningsOf(parsed) };
}

/** A Code that holds nothing a person can see (hidden and control characters, spaces) is as empty as an empty cell (the form says the same: `shortNameProblem`). */
const HIDDEN_ONLY = /^[\s\p{Cc}\p{Cf}]*$/u;

function isDetail(key: ImportDataKey): key is Extract<ImportDataKey, LimitedDetailField> {
  return DETAIL_KEYS.some((one) => one === key);
}

/** P08 (more than 10 numbers, or one number over 30 characters) and P04 (a hidden or control character in a number) of the Mobile cell. Each reason is given once. */
function phoneReasons(column: string, numbers: ReadonlyArray<string>): ImportReason[] {
  const found: ImportReason[] = [];
  if (numbers.length > PHONES_MAX_COUNT) found.push({ code: 'P08', column, limit: PHONES_MAX_COUNT, numbers: numbers.length });
  if (numbers.some((number) => number.length > PHONE_MAX_LENGTH)) found.push({ code: 'P08', column, limit: PHONE_MAX_LENGTH });
  if (numbers.some((number) => HIDDEN_OR_CONTROL.test(number))) found.push({ code: 'P04', column });
  return found;
}

/** W01 to W04 for a row that is good, by the form's own rule, in the order of the file's columns; W04 once for the row. The value is never in a warning. */
function warningsOf(parsed: Pick<ParsedImportRow, 'pincode' | 'country' | 'gstin' | 'phones'>): ImportWarning[] {
  const found: ImportWarning[] = [];
  const pincode = customerWarningFor('pincode', parsed.pincode);
  const country = customerWarningFor('country', parsed.country);
  const gstin = customerWarningFor('gstin', parsed.gstin);
  if (pincode !== null) found.push({ code: 'W02', column: HEADING_OF.pincode });
  if (country !== null) found.push({ code: 'W03', column: HEADING_OF.country });
  if (parsed.phones.some((number) => customerWarningFor('phone', number) !== null)) found.push({ code: 'W04', column: HEADING_OF.mobile });
  if (gstin !== null) found.push({ code: 'W01', column: HEADING_OF.gstin });
  return found;
}
