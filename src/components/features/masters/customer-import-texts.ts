import { CUSTOMER_IMPORT_HEADINGS } from '@/lib/masters/customer-import-headings';
import type { ImportRefusal } from '@/lib/masters/customer-import-preview';

/**
 * The words of SCR-28 "Customer import" that the screen files share (ux-spec 0.11.8; DL-754: build what is drawn). A refusal is written from the facts the server sent (headings, column letters, sheet names, counts)
 * and never from a cell's value, because the server never sends one.
 */

export const IMPORT_TITLE = 'Import customers from Excel';
export const IMPORT_DESCRIPTION = 'Add new customers, update known ones and bring deleted ones back, from your customer list. Nothing is saved until you confirm with your password.';
export const IMPORT_META_DESCRIPTION = 'Import customers from an Excel file after checking a preview.';
export const IMPORT_BUTTON = 'Import from Excel';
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
 * `Column L holds data`.
 */
export function namesList(names: ReadonlyArray<string>, quote = true): string {
  const shown = names.slice(0, NAMES_SHOWN).map((name) => (quote ? `"${name}"` : name));
  const more = names.length - shown.length;
  if (more > 0) return `${shown.join(', ')} and ${more} more`;
  const last = shown.at(-1);
  return shown.length < 2 || last === undefined ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${last}`;
}

/** A count with its thousands comma (2,413), the same in every browser locale. */
const countText = (count: number): string => count.toLocaleString('en-US');

const SHEET_FIX = 'Rename the sheet that holds your customers to Customer Master and choose the file again.';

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
      return `Row 1 of the sheet "Customer Master" has no column headed ${namesList(refusal.missing)}. All 11 headings of the template must be in row 1, in any order. ${REFUSED_END}`;
    case 'IMPORT_HEADING_TWICE':
      return refusal.synonymPair === true && refusal.headings.length === 1
        ? `Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. ${REFUSED_END}`
        : `Row 1 has ${namesList(refusal.headings)} more than once. Keep one column for each heading. ${REFUSED_END}`;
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
  /** The sentence of explanation under the chips. */
  readonly note: string | null;
}

const NO_DETAIL: RefusalDetail = { title: null, groups: [], note: null };
const chips = (names: ReadonlyArray<string>, tone: RefusalChip['tone']): RefusalChip[] => names.map((text) => ({ text, tone }));

/** The 11 headings of the template, as the spec's chips list them. */
const TEMPLATE_HEADINGS: ReadonlyArray<string> = CUSTOMER_IMPORT_HEADINGS.map((entry) => entry.heading);

/** The headings, sheets and columns the screen shows as chips under a refusal, from the same facts as the sentence (ux-spec 0.11.8, the three drawn header refusals and the sheet card). */
export function refusalDetail(refusal: ImportRefusal): RefusalDetail {
  switch (refusal.code) {
    case 'IMPORT_HEADING_MISSING':
      return {
        title: null,
        groups: [
          { label: `In the template, not in your file (${refusal.missing.length})`, chips: chips(refusal.missing, 'danger') },
          ...(refusal.extra.length === 0 ? [] : [{ label: `In your file, not in the template (${refusal.extra.length}). These are ignored.`, chips: chips(refusal.extra, 'neutral') }]),
          // The missing heading is marked by words as well as by colour: a colour alone is not a mark (SQR-583-20).
          { label: 'The 11 headings of the template', chips: TEMPLATE_HEADINGS.map((text) => (refusal.missing.includes(text) ? { text: `${text} (missing)`, tone: 'danger' as const } : { text, tone: 'neutral' as const })) },
        ],
        note: 'Capitals and spaces around a heading do not matter, and the columns can be in any order. A missing column is never read as empty cells, so a file with a column lost can never clear the data of your customers.',
      };
    case 'IMPORT_HEADING_TWICE':
      return refusal.synonymPair === true && refusal.headings.length === 1
        ? {
            title: null,
            groups: [{ label: 'Headings that mean the same column (1 pair)', chips: chips(['Customer Code', 'Customer Short Name'], 'danger') }],
            note: 'The portal accepts "Customer Short Name" in place of "Customer Code", but not both. Delete one of the two columns, or rename one, and choose the file again. A heading that appears twice in any other way is refused for the same reason.',
          }
        : { title: null, groups: [{ label: `Headings that appear more than once (${refusal.headings.length})`, chips: chips(refusal.headings, 'danger') }], note: null };
    case 'IMPORT_COLUMN_UNNAMED':
      return {
        title: null,
        groups: [{ label: '', chips: refusal.columns.map((letter) => ({ text: `Column ${letter}`, tone: 'danger' as const })) }],
        note: 'A column with data and no heading could be a column whose heading was lost, so it is not guessed at. A column with its own heading that is not in the template is fine: it is ignored.',
      };
    case 'IMPORT_SHEET_MISSING':
      return {
        title: WHAT_DOES_NOT_MATCH,
        groups: [
          { label: 'The sheet the portal needs (1)', chips: chips(['Customer Master'], 'danger') },
          ...(refusal.sheetNames.length === 0 ? [] : [{ label: `The sheets in your file (${refusal.sheetNames.length}). These are ignored.`, chips: chips(refusal.sheetNames, 'neutral') }]),
        ],
        note: null,
      };
    case 'IMPORT_FILE_UNREADABLE':
    case 'IMPORT_NO_ROWS':
    case 'IMPORT_TOO_MANY_ROWS':
      return NO_DETAIL;
  }
}
