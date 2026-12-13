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

const quoted = (names: ReadonlyArray<string>): string => names.map((name) => `"${name}"`).join(', ');

/** The sentence that says why a whole file was refused, from the facts the server sent. */
export function refusalSentence(refusal: ImportRefusal): string {
  switch (refusal.code) {
    case 'IMPORT_FILE_UNREADABLE':
      return `We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again. ${REFUSED_END}`;
    case 'IMPORT_TOO_MANY_ROWS':
      return `The sheet "Customer Master" has ${refusal.rows.toLocaleString('en-IN')} customers and the limit is ${refusal.limit.toLocaleString('en-IN')}. Split the file and import each part. ${REFUSED_END}`;
    case 'IMPORT_SHEET_MISSING':
      return `The file has no sheet named "Customer Master". ${refusal.sheetNames.length === 0 ? '' : `Its sheets are ${quoted(refusal.sheetNames)}. `}Rename the sheet and choose the file again. ${REFUSED_END}`;
    case 'IMPORT_NO_ROWS':
      return `The sheet "Customer Master" has headings and no customer. ${REFUSED_END}`;
    case 'IMPORT_HEADING_MISSING':
      return `Row 1 of the sheet "Customer Master" has no column headed ${quoted(refusal.missing)}. All 11 headings of the template must be in row 1, in any order. ${REFUSED_END}`;
    case 'IMPORT_HEADING_TWICE':
      return refusal.headings.length === 2 && refusal.headings.includes('Customer Code')
        ? `Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. ${REFUSED_END}`
        : `Row 1 has ${quoted(refusal.headings)} more than once. Keep one column for each heading. ${REFUSED_END}`;
    case 'IMPORT_COLUMN_UNNAMED':
      return `${refusal.columns.length === 1 ? `Column ${refusal.columns[0]} holds` : `Columns ${refusal.columns.join(', ')} hold`} data but ${refusal.columns.length === 1 ? 'has' : 'have'} no heading in row 1. Give ${refusal.columns.length === 1 ? 'it a heading (the portal then ignores the column)' : 'them a heading (the portal then ignores the columns)'} or delete ${refusal.columns.length === 1 ? 'it' : 'them'}. ${REFUSED_END}`;
  }
}
