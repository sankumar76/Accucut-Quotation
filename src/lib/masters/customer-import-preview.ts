import { z } from 'zod';

import { UNREADABLE_WHY } from './customer-import-cells';
import { CUSTOMER_IMPORT_MAX_FILE_BYTES, CUSTOMER_IMPORT_MAX_ROWS, CUSTOMER_IMPORT_MERGED_RANGES_NAMED, CUSTOMER_IMPORT_PREVIEW_VERSION, IMPORT_FILE_TOO_LARGE_MESSAGE } from './customer-import-limits';

// Written in `customer-import-limits.ts`, which has no import, so the page's client code can read them without zod; re-exported so every other file reads them from here as before.
export { CUSTOMER_IMPORT_MAX_FILE_BYTES, CUSTOMER_IMPORT_MAX_ROWS, CUSTOMER_IMPORT_PREVIEW_VERSION, IMPORT_FILE_TOO_LARGE_MESSAGE };

/**
 * The answer of `POST /api/v1/customers/import/preview` (STORY-14.02, AQP-599; sizing r7 sections 3.3 to 3.5; ux-spec 0.47 SCR-28): the one shape the import screen (14.02), the confirm
 * screens (14.03) and the download card (14.04) are all built against, agreed in this story's first commit so that they can proceed in parallel.
 *
 * Pure and without server imports, so a client component may import it (NFR-009). The server answers through the strict schemas below, so a key the schema does not name never leaves
 * (NFR-002). **Nothing here carries a cell value in a reason or a warning** (DL-622 (6) (i), NFR-041): a reason names the Excel row, the Customer Code and the heading, and the screen shows
 * the cell from the parsed row, never from the reason. The preview as a whole is private to the Admin who started it (BR-083): it is streamed, `no-store`, and never logged.
 */

/** `CUSTOMER_IMPORT_PREVIEW_VERSION` (2, ADR-023 12.2.2) is bumped when the shape of the answer or of the token changes, so a screen and a server of two releases never read each other's shape as their own. It is written in `customer-import-limits.ts` and re-exported above. */

/** The fixed life of a preview: 30 minutes from the moment it was made (ASSUMPTION-84, NFR-041). */
export const CUSTOMER_IMPORT_PREVIEW_LIFE_MINUTES = 30;

/** The zip directory's declared limits, checked before the workbook reader is given the file (sizing 3.2). */
export const CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES = 20 * 1_048_576;
export const CUSTOMER_IMPORT_MAX_ZIP_ENTRIES = 64;

/** The two fixed sentences that finish a whole-file refusal and open the cause (AC-3). */
export const CUSTOMER_IMPORT_NOTHING_READ_SENTENCE = 'No customer was read and nothing was changed.';

/**
 * The closed lists of the catalogue: P01 to P06 and P08 to P10 are the problems of the preview (P07 is retired and is never re-used, DL-740), P11 is the problem of the confirm (a row that changed
 * after the preview, 14.03), W01 to W04 are the warnings. Which of them stops a row is the one table `CR04_CHECK_KIND` (14.01); this file only names the codes a reason may carry.
 */
export const IMPORT_PROBLEM_CODES = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P08', 'P09', 'P10', 'P11'] as const;
export const IMPORT_WARNING_CODES = ['W01', 'W02', 'W03', 'W04'] as const;
export type ImportProblemCode = (typeof IMPORT_PROBLEM_CODES)[number];
export type ImportWarningCode = (typeof IMPORT_WARNING_CODES)[number];

/** The importable fields that a diff names (Code and Name never clear: P01, P02). The phone list is its own member of a row, because it is a list. */
export const IMPORT_FIELDS = ['shortName', 'name', 'customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin'] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];

/** The actions a P11 names when the action of a row is not the one the preview showed (ADR-023 12.2.4): what the preview showed (`was`) and what the row would now be (`now`). Names of actions, never a cell value (NFR-041). */
export const IMPORT_WAS_ACTIONS = ['add', 'update', 'restore', 'noChange', 'problem'] as const;
export const IMPORT_NOW_ACTIONS = ['add', 'update', 'restore', 'noChange'] as const;
export type ImportWasAction = (typeof IMPORT_WAS_ACTIONS)[number];
export type ImportNowAction = (typeof IMPORT_NOW_ACTIONS)[number];

const excelRow = z.number().int().min(2);
const count = z.number().int().min(0);
/** An Excel heading, a Customer Code or a Customer name as the file spells it. Class Internal: never contact data (DR-016). */
const text = z.string();

/**
 * Why a row is a problem. Row number, Code (a name, not contact data) and heading, and **no cell value**. The extra members are the facts the sentence needs: `limit` (P03, P08), `several`
 * (P09, more than one address in the cell), `otherRow` and `otherCode` (P05; P06 against another row of the file), `holderCode` and `holderDeleted` (P06 against a customer of the portal),
 * and `numbers` (P08, how many phone numbers the row has).
 */
export const importReasonSchema = z.strictObject({
  code: z.enum(IMPORT_PROBLEM_CODES),
  column: text.nullable(),
  limit: count.optional(),
  several: z.literal(true).optional(),
  otherRow: excelRow.optional(),
  otherCode: text.optional(),
  holderCode: text.optional(),
  holderDeleted: z.literal(true).optional(),
  numbers: count.optional(),
  /** P10: why the cell could not be read, so the screen can say `has digits after the decimal point` for a fraction and the general sentence for the rest. Never the value. */
  why: z.enum(UNREADABLE_WHY).optional(),
  /** P06 on a row that would bring a deleted customer back: the sentence says that this deleted customer is not brought back. */
  restoring: z.literal(true).optional(),
  /** P11 on a row that was an add: the Code or the Name was taken after the preview. Without it (and without `was` and `now`), a customer the row would change was changed or deleted. Only the confirm makes a P11 (STORY-14.03). */
  taken: z.literal(true).optional(),
  /** P11 on a row whose action changed after the preview: the action the preview showed, and the one the row would now have. They come together, and only on this P11 (ADR-023 12.2.4). */
  was: z.enum(IMPORT_WAS_ACTIONS).optional(),
  now: z.enum(IMPORT_NOW_ACTIONS).optional(),
});
export type ImportReason = z.infer<typeof importReasonSchema>;

/** Why a row is imported with a warning: the row it is on is carried by the row, the heading is here. No value. */
export const importWarningSchema = z.strictObject({
  code: z.enum(IMPORT_WARNING_CODES),
  column: text,
});
export type ImportWarning = z.infer<typeof importWarningSchema>;

/** One field that changes: the stored value and the value the file gives, in stored form. A cleared field has `after: null` and `cleared: true`. */
export const importFieldChangeSchema = z.strictObject({
  field: z.enum(IMPORT_FIELDS),
  before: z.string().nullable(),
  after: z.string().nullable(),
  cleared: z.boolean(),
});
export type ImportFieldChange = z.infer<typeof importFieldChangeSchema>;

/** One phone number of an update or a restore, as it is shown: `kept` (in the portal and in the cell), `new` (in the cell only), or `removed` (in the portal only, even when another number takes its place). */
export const importPhoneSchema = z.strictObject({
  number: z.string(),
  status: z.enum(['kept', 'new', 'removed']),
});
export type ImportPhone = z.infer<typeof importPhoneSchema>;

/** The phone list of a row that is updated or restored. `changed` is false when the cell's list equals the stored list, order included. `allRemoved` is an empty cell over a non-empty list. */
export const importPhoneListSchema = z.strictObject({
  changed: z.boolean(),
  /** The portal's numbers in the order it holds them, when the list changed (empty otherwise): the left column of the card, and the only way to show a change of order alone (ux-spec 0.57 part 8). */
  stored: z.array(z.string()),
  entries: z.array(importPhoneSchema),
  removedCount: count,
  allRemoved: z.boolean(),
});
export type ImportPhoneList = z.infer<typeof importPhoneListSchema>;

/** The Code of a customer as the file spells it and as the portal holds it, when the two differ in capital letters only (DL-741). The Excel file names made after the import use `to`. */
export const importSpellingChangeSchema = z.strictObject({ from: text, to: text });
export type ImportSpellingChange = z.infer<typeof importSpellingChangeSchema>;

const rowBase = { excelRow, shortName: text, name: text, warnings: z.array(importWarningSchema) };

/** A customer the file adds: every field as it will be saved, and the phone list in order. Nothing is stored yet. */
export const importAddRowSchema = z.strictObject({
  kind: z.literal('add'),
  ...rowBase,
  fields: z.strictObject({
    customerType: z.string().nullable(),
    address: z.string().nullable(),
    state: z.string().nullable(),
    pincode: z.string().nullable(),
    country: z.string().nullable(),
    email: z.string().nullable(),
    gstin: z.string().nullable(),
  }),
  phones: z.array(z.string()),
});

const changedRowBase = {
  ...rowBase,
  /** The customer's Code as it is stored, when the file's spelling differs from it in capital letters only. `null` for an unchanged spelling. */
  spellingChange: importSpellingChangeSchema.nullable(),
  changes: z.array(importFieldChangeSchema),
  phones: importPhoneListSchema,
  /** Fields that this row clears, so the screen need not count `changes` again. */
  clearedFields: count,
};

/** A known, active customer the file changes. A row that changes nothing is `noChange`, never an update. */
export const importUpdateRowSchema = z.strictObject({ kind: z.literal('update'), ...changedRowBase });

/**
 * A deleted customer the file brings back (DL-740). `storedName` is the Name it was deleted with (Code and Name before Confirm), shown in the column "Held for the deleted customer";
 * `ratesDiffer` is how many of its rates differ from the defaults (a number, never a rate: rates never appear in a diff). A restore row with no field change is still a restore.
 */
export const importRestoreRowSchema = z.strictObject({
  kind: z.literal('restore'),
  ...changedRowBase,
  storedName: text,
  ratesDiffer: count,
});

/** A known customer whose every importable field and phone list equal the file's. Nothing is written for it (BR-085). */
export const importNoChangeRowSchema = z.strictObject({ kind: z.literal('noChange'), ...rowBase });

/**
 * A row that is skipped. `shortName` and `name` are `null` when the cell is empty (the screen says `Empty`). `emailCell` is the one place a cell is shown beside its reason: the P09 sentence quotes the
 * cell the Admin has to fix, taken from the parsed row and carried **only on this row**, never in a reason, a log line or an error.
 */
export const importProblemRowSchema = z.strictObject({
  kind: z.literal('problem'),
  excelRow,
  shortName: text.nullable(),
  name: text.nullable(),
  reasons: z.array(importReasonSchema).min(1),
  emailCell: z.string().optional(),
});

export const importPreviewRowSchema = z.discriminatedUnion('kind', [
  importAddRowSchema,
  importUpdateRowSchema,
  importRestoreRowSchema,
  importNoChangeRowSchema,
  importProblemRowSchema,
]);
export type ImportPreviewRow = z.infer<typeof importPreviewRowSchema>;
export type ImportPreviewRowKind = ImportPreviewRow['kind'];

/**
 * The totals of the tiles and of the summary notice (sizing 3.4, "The preview answer"). The first three of the second line are the counts that are signed into the token
 * (`clearedFields`, `removedNumbers`, `restored`), so the server and not the browser holds what the Admin was shown.
 */
export const importPreviewTotalsSchema = z.strictObject({
  rowsRead: count,
  toAdd: count,
  toUpdate: count,
  toRestore: count,
  noChange: count,
  problemRows: count,
  rowsWithWarnings: count,
  clearedFields: count,
  /** The customers (updated or restored) that have at least one field cleared. */
  customersWithClearedFields: count,
  removedNumbers: count,
  /** The customers (updated or restored) that lose at least one phone number. */
  customersWithRemovedNumbers: count,
  /** Customers whose Code changes in capital letters only. */
  spellingChanges: count,
});
export type ImportPreviewTotals = z.infer<typeof importPreviewTotalsSchema>;

/** What the reader noticed about the file's layout and the screen says in "How your file was read": the extra headed columns that were ignored, and the synonym that was read as the Code. */
export const importHowReadSchema = z.strictObject({
  ignoredColumns: z.array(text),
  shortNameReadAsCode: z.boolean(),
});
export type ImportHowRead = z.infer<typeof importHowReadSchema>;

/**
 * The preview. `token` is the signed proof that this Admin previewed this exact file (`customer-import-token.ts`); the screen keeps it, with the `File`, and sends both to the confirm. `previewId`,
 * `previewedAt` and `expiresAt` are the token's own claims, repeated in plain form so the screen can show "kept for 30 minutes" without reading the token.
 */
export const customerImportPreviewSchema = z.strictObject({
  version: z.literal(CUSTOMER_IMPORT_PREVIEW_VERSION),
  token: z.string().min(1),
  previewId: z.uuid(),
  previewedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  totals: importPreviewTotalsSchema,
  howRead: importHowReadSchema,
  /** Every row that was read, in the order of the file. The screen groups them by `kind` into its six tabs (the Warnings tab is the rows with a warning). */
  rows: z.array(importPreviewRowSchema),
});
export type CustomerImportPreview = z.infer<typeof customerImportPreviewSchema>;

/**
 * The refusals of a whole file, each with the facts its state needs. The code is the `code` of the problem answer (the HTTP statuses are in `IMPORT_REFUSAL_STATUS`); no refusal carries a cell value
 * or the file's name. The sentence `No customer was read and nothing was changed.` is added by the screen to the header refusals (AC-3).
 *
 *  - `IMPORT_FILE_UNREADABLE` (422): not a zip, a damaged archive, a password-protected workbook, a zip directory over the 20 MB or 64-entry limit, or a reader that ended. The screen says `We could not open the file.`
 *  - `IMPORT_TOO_MANY_ROWS` (422): more than 2,000 data rows. `rows` is how many the sheet has.
 *  - `IMPORT_SHEET_MISSING` (422): no sheet "Customer Master". `sheetNames` are the sheets the workbook has (the Admin's own sheet names).
 *  - `IMPORT_NO_ROWS` (422): the sheet has headings and no customers.
 *  - `IMPORT_HEADING_MISSING` (422): `missing` are the template headings the file lacks, `extra` the headed columns that are not in the template; `renamedFrom` is never guessed here.
 *  - `IMPORT_HEADING_TWICE` (422): `headings` are the headings that appear more than once, each by the template's spelling, except that a synonym that stands alone (`Customer Short Name` twice, with no `Customer Code`) is named as it is, since `Customer Code` is not in the file (SQR-583-18). When the heading and its synonym are both in the file, the pair is named once, as `Customer Code`, and `synonymPair: true` says so, so the screen can word it as the pair (a heading twice any other way carries no such flag).
 *  - `IMPORT_COLUMN_UNNAMED` (422): `columns` are the letters of the columns that hold data and have no heading.
 *  - `IMPORT_MERGED_CELLS` (422): merged cells cover a data column. `ranges` are the first five such ranges (`E3:F3`), by top row and then left column; `count` is how many there are.
 *  - `IMPORT_FILE_TOO_LARGE` (413) and the 400 `MALFORMED_UPLOAD` are the upload's own refusals and carry no member.
 */
export const IMPORT_REFUSAL_CODES = [
  'IMPORT_FILE_UNREADABLE',
  'IMPORT_TOO_MANY_ROWS',
  'IMPORT_SHEET_MISSING',
  'IMPORT_NO_ROWS',
  'IMPORT_HEADING_MISSING',
  'IMPORT_HEADING_TWICE',
  'IMPORT_COLUMN_UNNAMED',
  'IMPORT_MERGED_CELLS',
] as const;
export type ImportRefusalCode = (typeof IMPORT_REFUSAL_CODES)[number];

export const IMPORT_FILE_TOO_LARGE_CODE = 'IMPORT_FILE_TOO_LARGE';
/** The code of a body that is not one upload (decision 8 of ADR-023: `MALFORMED_UPLOAD`, not the picture upload's `MALFORMED_REQUEST`). */
export const MALFORMED_UPLOAD_CODE = 'MALFORMED_UPLOAD';

export const importRefusalSchema = z.discriminatedUnion('code', [
  z.strictObject({ code: z.literal('IMPORT_FILE_UNREADABLE') }),
  z.strictObject({ code: z.literal('IMPORT_TOO_MANY_ROWS'), rows: count, limit: z.literal(CUSTOMER_IMPORT_MAX_ROWS) }),
  z.strictObject({ code: z.literal('IMPORT_SHEET_MISSING'), sheetNames: z.array(text) }),
  z.strictObject({ code: z.literal('IMPORT_NO_ROWS') }),
  z.strictObject({ code: z.literal('IMPORT_HEADING_MISSING'), missing: z.array(text).min(1), extra: z.array(text) }),
  z.strictObject({ code: z.literal('IMPORT_HEADING_TWICE'), headings: z.array(text).min(1), synonymPair: z.literal(true).optional() }),
  z.strictObject({ code: z.literal('IMPORT_COLUMN_UNNAMED'), columns: z.array(z.string().regex(/^[A-Z]{1,3}$/)).min(1) }),
  z.strictObject({
    code: z.literal('IMPORT_MERGED_CELLS'),
    ranges: z.array(z.string().regex(/^[A-Z]{1,3}[0-9]{1,7}:[A-Z]{1,3}[0-9]{1,7}$/)).min(1).max(CUSTOMER_IMPORT_MERGED_RANGES_NAMED),
    count: z.number().int().positive(),
  }),
]);
export type ImportRefusal = z.infer<typeof importRefusalSchema>;

/** The HTTP status of each refusal: 422 for the file's content (the request was well formed), 413 for its size (`IMPORT_FILE_TOO_LARGE_CODE`). */
export const IMPORT_REFUSAL_STATUS = 422;

/** The words of the refusals that are not made of the file's own facts. Each ends the way the spec says. */
export const IMPORT_FILE_UNREADABLE_MESSAGE = 'We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again.';
