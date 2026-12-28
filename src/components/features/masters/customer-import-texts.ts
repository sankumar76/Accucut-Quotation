import { CUSTOMER_IMPORT_HEADINGS, renameGuesses, type ImportColumnKey } from '@/lib/masters/customer-import-headings';
import type { ImportPreviewTotals, ImportRefusal } from '@/lib/masters/customer-import-preview';

/**
 * The words of SCR-28 "Customer import" that the screen files share (ux-spec 0.11.8; DL-754: build what is drawn). A refusal is written from the facts the server sent (headings, column letters, sheet names, counts)
 * and never from a cell's value, because the server never sends one.
 */

export const IMPORT_TITLE = 'Import customers from Excel';
export const IMPORT_DESCRIPTION = 'Add new customers, update known ones and bring deleted ones back, from your customer list. Nothing is saved until you confirm with your password.';
export const IMPORT_META_DESCRIPTION = 'Import customers from an Excel file after checking a preview.';
export const IMPORT_STEPS = ['Choose the file', 'Check the preview', 'Result'] as const;

export const HOW_IT_WORKS_TITLE = 'How this import works';
export const HOW_IT_WORKS: ReadonlyArray<string> = [
  "An empty cell clears that field for the customer.",
  "The Mobile cell replaces all of a customer's phone numbers. An empty Mobile cell removes them all, including numbers added by hand.",
  'A Customer Code that belongs to a deleted customer brings that customer back, with the rates it had. You see these rows in their own group before you confirm.',
  'Customers that are not in the file are not changed. Nothing is deleted.',
  'Rates are never changed. A new customer starts at the current default rates.',
  'You confirm with your password on the next page. Nothing is saved until you do.',
];

export const FILE_CARD_TITLE = 'Choose the file';
export const DROP_TITLE = 'Drag an Excel file here, or choose it';
export const DROP_HINT = 'Excel workbook (.xlsx), up to 1 MB and 2,000 customers. The sheet must be named Customer Master.';
export const SHORT_HINT = 'Excel workbook (.xlsx), up to 1 MB and 2,000 customers.';
export const CHOOSE_FILE = 'Choose file';
export const REMOVE_FILE = 'Remove file';
export const PREVIEW_BUTTON = 'Preview import';
export const CHECKING_BUTTON = 'Checking the file';
export const CHOOSE_FIRST = 'Choose a file first.';
export const CANCEL = 'Cancel';
export const CHECKING_TITLE = 'Checking the file.';
export const CHECKING_TEXT = 'Nothing is saved while the file is checked.';

export const BUSY_TITLE = 'The portal is busy with other files.';
export const BUSY_TEXT = 'Wait a moment and press Preview import again. Nothing was changed.';
export const COULD_NOT_CHECK_TITLE = 'We could not check the file.';
export const COULD_NOT_CHECK_TEXT = 'Check your connection and try again. Nothing was changed.';
/**
 * The import was applied but the result view did not load (ux-spec 0.94, "Result not shown"; CR-04 final review STD-01). The words stay true when the confirm saved no customer, and never say that nothing was changed.
 */
export const RESULT_NOT_SHOWN_TITLE = 'The import finished, but we could not show the result.';
export const RESULT_NOT_SHOWN_TEXT = 'Its changes are saved. To see what was saved and any rows that were skipped, open the Audit log and look for the Customer import entry.';
export const OPEN_AUDIT_LOG = 'Open the Audit log';
export const BACK_TO_CUSTOMERS = 'Back to customers';
export const MALFORMED_UPLOAD_TEXT = 'We could not read the upload. Choose the file again, then press Preview import.';
export const NOT_XLSX_AFTER = 'is not an Excel Workbook (.xlsx). Save it as an Excel Workbook (.xlsx) and choose it again.';
export const OLD_XLS_AFTER = 'is an older Excel format. Save it as an Excel Workbook (.xlsx) and choose it again.';

export const REFUSED_TITLE = 'This file cannot be imported.';
export const REFUSED_END = 'No customer was read and nothing was changed.';
export const WHAT_DOES_NOT_MATCH = 'What does not match';
export const CHOOSE_ANOTHER_FILE = 'Choose another file';

const NAMES_SHOWN = 5;

/**
 * A list of names the way the spec writes it (ux-spec 0.11.13): `"A"`, `"A" and "B"`, `"A", "B" and "C"`; more than five show the first five and `and 3 more`. Column letters are written without quotes, as in
 * `Column L holds data`. `total` is for a list the server has already cut: how many there are in all.
 */
export function namesList(names: ReadonlyArray<string>, quote = true, total = names.length): string {
  const shown = names.slice(0, NAMES_SHOWN).map((name) => (quote ? `"${name}"` : name));
  const more = total - shown.length;
  if (more > 0) return `${shown.join(', ')} and ${more} more`;
  const last = shown.at(-1);
  return shown.length < 2 || last === undefined ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${last}`;
}

/** A count with its thousands comma (2,413), the same in every browser locale. */
const countText = (count: number): string => count.toLocaleString('en-US');

const SHEET_FIX = 'Rename the sheet that holds your customers to Customer Master and choose the file again.';

const PAIR_ENTRY = 'Customer Code or Customer Short Name';

/**
 * The headings that appear more than once, as the sentence, the chips and the count name them. When the pair `Customer Code` and `Customer Short Name` is present together with another repeated heading, the pair
 * is one entry, `Customer Code or Customer Short Name`, where the server's `Customer Code` stands (ux-spec 0.11.14 part 4). With the pair alone the screen uses the pair sentence and does not come here.
 */
function repeatedHeadings(refusal: Extract<ImportRefusal, { code: 'IMPORT_HEADING_TWICE' }>): string[] {
  return refusal.synonymPair === true ? refusal.headings.map((heading) => (heading === 'Customer Code' ? PAIR_ENTRY : heading)) : [...refusal.headings];
}

/** The sentence that says why a whole file was refused, from the facts the server sent (ux-spec 0.11.13: the cause, the next step, the end sentence). */
export function refusalSentence(refusal: ImportRefusal): string {
  switch (refusal.code) {
    case 'IMPORT_FILE_UNREADABLE':
      return `We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again. ${REFUSED_END}`;
    case 'IMPORT_TOO_MANY_ROWS':
      return `The sheet "Customer Master" has ${countText(refusal.rows)} customers. The limit is ${countText(refusal.limit)}. Split the file and import each part. ${REFUSED_END}`;
    case 'IMPORT_SHEET_MISSING': {
      const names = refusal.sheetNames;
      const its = names.length === 0 ? '' : names.length === 1 ? `Its only sheet is "${names[0]}". ` : `Its sheets are ${namesList(names)}. `;
      return `The workbook has no sheet named "Customer Master". ${its}${SHEET_FIX} ${REFUSED_END}`;
    }
    case 'IMPORT_NO_ROWS':
      return 'The sheet "Customer Master" has headings but no customers. Add your customers under the headings and choose the file again. Nothing was changed.';
    case 'IMPORT_HEADING_MISSING':
      return `Row 1 of the sheet "Customer Master" has no ${refusal.missing.length === 1 ? 'column' : 'columns'} headed ${namesList(refusal.missing)}. All 11 headings of the template must be in row 1, in any order. ${REFUSED_END}`;
    case 'IMPORT_HEADING_TWICE':
      return refusal.synonymPair === true && refusal.headings.length === 1
        ? `Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. ${REFUSED_END}`
        : `Row 1 has ${namesList(repeatedHeadings(refusal))} more than once. Keep one column for each heading. ${REFUSED_END}`;
    case 'IMPORT_MERGED_CELLS': {
      // A range is written as its first cell, "to", its last cell (ux-spec 0.94).
      const ranges = namesList(refusal.ranges.map((range) => range.replace(':', ' to ')), false, refusal.count);
      return `The sheet "Customer Master" has merged cells: ${ranges}. Unmerge them in Excel (Home, Merge & Center, Unmerge Cells). Only the first cell keeps the value, so type it into the other cells that need it, because an empty cell clears that field. Save the file and choose it again. ${REFUSED_END}`;
    }
    case 'IMPORT_COLUMN_UNNAMED': {
      const one = refusal.columns.length === 1;
      const letters = namesList(refusal.columns, false);
      return `${one ? `Column ${letters} holds` : `Columns ${letters} hold`} data but ${one ? 'has' : 'have'} no heading in row 1. Give ${one ? 'it a heading (the portal then ignores the column)' : 'them a heading (the portal then ignores the columns)'} or delete ${one ? 'it' : 'them'}. ${REFUSED_END}`;
    }
  }
}

export interface RefusalChip {
  readonly text: string;
  /** `danger` is what is wrong (a missing heading, a repeated one); `neutral` is what is only named. */
  readonly tone: 'danger' | 'neutral';
}

export interface RefusalGroup {
  readonly label: string;
  readonly chips: ReadonlyArray<RefusalChip>;
}

export interface RefusalDetail {
  /** The title of the card the groups sit in, when the spec draws one (`What does not match`). */
  readonly title: string | null;
  readonly groups: ReadonlyArray<RefusalGroup>;
  /** The paragraph of explanation under the groups: the rename guess and the note. It comes before the template list (the mock-up and 0.11.8; SQR-583-25). */
  readonly note: string | null;
  /** The 11 headings of the template, drawn last, after the paragraph (the three header refusals only). */
  readonly template: RefusalGroup | null;
}

const NO_DETAIL: RefusalDetail = { title: null, groups: [], template: null, note: null };
const chips = (names: ReadonlyArray<string>, tone: RefusalChip['tone']): RefusalChip[] => names.map((text) => ({ text, tone }));

/** The 11 headings of the template, as the spec's chips list them. */
const TEMPLATE_HEADINGS: ReadonlyArray<string> = CUSTOMER_IMPORT_HEADINGS.map((entry) => entry.heading);
const TEMPLATE_LABEL = 'The 11 headings, in the template';

/**
 * The 11 headings of the template with the faulty ones in red and marked in words (`(missing)`, `(repeated)`): a colour is never the only mark (ux-spec principle 4; SQR-583-20). The server's `Customer Code` stands for the
 * pair, so it is the heading marked when the pair is repeated.
 */
function templateGroup(marks: ReadonlyMap<string, string>): RefusalGroup {
  return { label: TEMPLATE_LABEL, chips: TEMPLATE_HEADINGS.map((heading) => (marks.has(heading) ? { text: `${heading} (${marks.get(heading)})`, tone: 'danger' as const } : { text: heading, tone: 'neutral' as const })) };
}

/** The faulty entries of the template list, each with the word that marks it (0.11.15 part 1). The heading twice case is below. */
function markAll(headings: ReadonlyArray<string>, mark: string): ReadonlyMap<string, string> {
  return new Map(headings.map((heading) => [heading, mark]));
}

/**
 * Heading twice (0.11.15 part 1): the template has no "Customer Short Name" entry, so "Customer Short Name" doubled stands for the "Customer Code" entry and says so, because the file has no "Customer Code" and a
 * plain "(repeated)" would say what the file does not hold. The pair (both names, or "Customer Code" twice) is "Customer Code (repeated)".
 */
function repeatedMarks(refusal: Extract<ImportRefusal, { code: 'IMPORT_HEADING_TWICE' }>): ReadonlyMap<string, string> {
  return new Map(refusal.headings.map((heading) => (heading === 'Customer Short Name' ? ['Customer Code', 'repeated as Customer Short Name'] : [heading, 'repeated'])));
}

const KEEP_NOTE =
  'Capitals and spaces around a heading do not matter, and the columns can be in any order. A missing column is never read as empty cells, so a file with a column lost can never clear the data of your customers.';
const PAIR_NOTE =
  'The portal accepts "Customer Short Name" in place of "Customer Code", but not both. Delete one of the two columns, or rename one, and choose the file again. A heading that appears twice in any other way is refused for the same reason.';
const UNNAMED_NOTE = 'A column with data and no heading could be a column whose heading was lost, so it is not guessed at. A column with its own heading that is not in the template is fine: it is ignored.';

/** The rename guess, in the words of the spec (0.11.14 part 1), or an empty string when the rule finds none. */
export function renameGuessSentence(missing: ReadonlyArray<string>, extra: ReadonlyArray<string>): string {
  const guesses = renameGuesses(missing, extra);
  if (guesses.length === 0) return '';
  const each = guesses.map((guess) => `"${guess.extra}" may be the "${guess.missing}" column renamed.`).join(' ');
  return `${each} Rename ${guesses.length === 1 ? 'it' : 'them'} back and choose the file again.`;
}

/** The headings, sheets and columns the screen shows as chips under a refusal, from the same facts as the sentence (ux-spec 0.11.8 and 0.11.14 part 2: the card `What does not match`). */
export function refusalDetail(refusal: ImportRefusal): RefusalDetail {
  switch (refusal.code) {
    case 'IMPORT_HEADING_MISSING': {
      const guess = renameGuessSentence(refusal.missing, refusal.extra);
      return {
        title: WHAT_DOES_NOT_MATCH,
        groups: [
          { label: `In the template, not in your file (${refusal.missing.length})`, chips: chips(refusal.missing, 'danger') },
          ...(refusal.extra.length === 0 ? [] : [{ label: `In your file, not in the template (${refusal.extra.length}). These are ignored.`, chips: chips(refusal.extra, 'neutral') }]),
        ],
        template: templateGroup(markAll(refusal.missing, 'missing')),
        note: guess === '' ? KEEP_NOTE : `${guess} ${KEEP_NOTE}`,
      };
    }
    case 'IMPORT_HEADING_TWICE': {
      const pairAlone = refusal.synonymPair === true && refusal.headings.length === 1;
      const named = repeatedHeadings(refusal);
      return {
        title: WHAT_DOES_NOT_MATCH,
        groups: [
          pairAlone
            ? { label: 'Headings that mean the same column (1 pair)', chips: chips(['Customer Code', 'Customer Short Name'], 'danger') }
            : { label: `Headings that appear more than once (${named.length})`, chips: chips(named, 'danger') },
        ],
        template: templateGroup(repeatedMarks(refusal)),
        note: refusal.synonymPair === true ? PAIR_NOTE : null,
      };
    }
    case 'IMPORT_COLUMN_UNNAMED':
      return {
        title: WHAT_DOES_NOT_MATCH,
        groups: [{ label: `Columns without a heading that hold data (${refusal.columns.length})`, chips: refusal.columns.map((letter) => ({ text: `Column ${letter}`, tone: 'danger' as const })) }],
        template: templateGroup(new Map()),
        note: UNNAMED_NOTE,
      };
    case 'IMPORT_SHEET_MISSING':
      return {
        title: WHAT_DOES_NOT_MATCH,
        groups: [
          { label: 'The sheet the portal needs (1)', chips: chips(['Customer Master'], 'danger') },
          ...(refusal.sheetNames.length === 0 ? [] : [{ label: `The sheets in your file (${refusal.sheetNames.length}). These are ignored.`, chips: chips(refusal.sheetNames, 'neutral') }]),
        ],
        template: null,
        note: null,
      };
    case 'IMPORT_FILE_UNREADABLE':
    case 'IMPORT_NO_ROWS':
    case 'IMPORT_TOO_MANY_ROWS':
    case 'IMPORT_MERGED_CELLS':
      return NO_DETAIL;
  }
}

/**
 * The static help "What the file must look like" (AQP-583 AC-11; ux-spec 0.11.8 "The file layout", 0.11.14 part 7), in the words of the SCR-28 mock-up. The paragraph is in three pieces so that the sheet's name is
 * set in bold. The download button and the sentences about the template are story 14.04's (AQP-585 AC-8) and are not here.
 */
export const FILE_HELP_SUMMARY = 'What the file must look like';
export const FILE_HELP_TABLE_TITLE = 'The 11 headings of the file';
export const FILE_HELP_PARAGRAPH: readonly [string, string, string] = [
  'One sheet named ',
  'Customer Master',
  '. Row 1 holds these 11 headings, each once, in columns A to K. Capitals and spaces around a heading do not matter, and the columns can be in any order. "Customer Short Name" is accepted in place of "Customer Code". Every heading must be there, even when its cells are empty; only Customer Code and Customer Name need a value. A column of your own, with its own heading, is ignored. A column with data and no heading is not accepted. Cells must not be merged. Every other row is one customer. Fonts, widths and colours do not matter.',
];

/** What each column holds, by its key: a record, so that a column added to the template cannot be left without words. */
const FILE_HELP_HOLDS: Readonly<Record<ImportColumnKey, string>> = {
  sNo: 'A row number. It is ignored.',
  shortName: "The Short name. It finds the customer: a known code updates it, a new code adds one, and the code of a deleted customer brings it back. Capital letters do not matter; the file's spelling is kept.",
  name: 'The name.',
  customerType: 'Any text.',
  address: 'The address.',
  state: 'Any text.',
  pincode: 'Stored as text, so a leading zero is kept.',
  country: 'Any text.',
  mobile: 'One or more phone numbers. Separate them with a comma, a semicolon, a slash or a line break.',
  email: 'One e-mail address. A cell with more than one address is a problem row.',
  gstin: 'Saved in capital letters.',
};

/** Only these two columns need a value (ux-spec 0.11.8 "The file layout": Customer Code and Customer Name only). */
const VALUE_REQUIRED: ReadonlyArray<ImportColumnKey> = ['shortName', 'name'];

export interface FileLayoutRow {
  readonly heading: string;
  readonly holds: string;
  readonly valueRequired: 'Yes' | 'No';
}

/** The 11 rows of the help table, from `CUSTOMER_IMPORT_HEADINGS` in the order of columns A to K. */
export function fileLayoutRows(): FileLayoutRow[] {
  return CUSTOMER_IMPORT_HEADINGS.map((entry) => ({ heading: entry.heading, holds: FILE_HELP_HOLDS[entry.key], valueRequired: VALUE_REQUIRED.includes(entry.key) ? 'Yes' : 'No' }));
}

/** The words of the Choose step when the Admin is back after a preview (SCR-28). Here, not with the preview's words, so the page's first load does not carry the lazy chunk's texts. */
export const CANCELLED_TEXT = 'The import was cancelled. Nothing was changed.';
export const EXPIRED_TITLE = 'This preview has expired.';
export const EXPIRED_TEXT = 'Previews are kept for 30 minutes and then discarded, so customer details do not stay in the portal. Nothing was changed. Choose the file again to check it.';

export const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

/** The polite announcement when the preview appears: `Preview ready: 5 to add, 4 to update, 2 problem rows.` Groups with no rows are left out; the problem rows come last, and the rows with no change are not announced. */
export function announcement(totals: ImportPreviewTotals): string {
  // Nothing would be written and nothing is skipped: every row already matches the portal (the "Nothing to import" state).
  if (totals.toAdd + totals.toUpdate + totals.toRestore + totals.problemRows === 0) return 'Preview ready: nothing to import.';
  const parts = [
    totals.toAdd > 0 ? `${totals.toAdd} to add` : null,
    totals.toUpdate > 0 ? `${totals.toUpdate} to update` : null,
    totals.toRestore > 0 ? `${totals.toRestore} to restore` : null,
    totals.problemRows > 0 ? plural(totals.problemRows, 'problem row', 'problem rows') : null,
  ].filter((part): part is string => part !== null);
  return `Preview ready: ${parts.join(', ')}.`;
}
