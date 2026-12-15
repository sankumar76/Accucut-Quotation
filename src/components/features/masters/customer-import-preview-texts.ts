import { plural } from './customer-import-texts';
import type {
  CustomerImportPreview,
  ImportField,
  ImportPreviewRow,
  ImportPreviewTotals,
  ImportReason,
  ImportWarning,
} from '@/lib/masters/customer-import-preview';

/**
 * The words of SCR-28's second step, "Check the preview" (STORY-14.02 AC-5 to AC-8, AC-10; ux-spec 0.11.8 and the mock-up SCR-28.html; DL-754: build what is drawn). Client-safe: types only from the preview schema,
 * no zod. A reason or a warning arrives with no cell value, so a sentence is built from the facts it carries (the row, the Code, the heading, a limit) and, where the spec quotes a cell, from the parsed row of the
 * same answer (the Email cell of a P09 row, the Country of a W03 row).
 */

export const PREVIEW_HEADING = 'Check the preview';
export const NOTHING_TITLE = 'Nothing to import.';
export const NOTHING_TEXT = 'Every row already matches the portal, so there is nothing to add or change. Nothing was changed.';
export const BACK_TO_CUSTOMERS = 'Back to customers';
export const CANCEL_IMPORT = 'Cancel import';
export const SUMMARY_TITLE = 'Check these before you confirm.';
export const HOW_READ_TITLE = 'How your file was read';
export const SHOW_MORE = 'Show 50 more';
export const PAGE_SIZE = 50;
export const CLEAR_FILTER = 'Show only rows that clear data';
export const ACTIONS_REGION = 'Import actions';

export type PreviewTab = 'add' | 'update' | 'restore' | 'problems' | 'warnings' | 'noChange';

export const TAB_ORDER: ReadonlyArray<PreviewTab> = ['add', 'update', 'restore', 'problems', 'warnings', 'noChange'];

export const TAB_LABEL: Readonly<Record<PreviewTab, string>> = {
  add: 'To add',
  update: 'To update',
  restore: 'To restore',
  problems: 'Problems',
  warnings: 'Warnings',
  noChange: 'No change',
};

export const PANEL_HEADING: Readonly<Record<PreviewTab, string>> = {
  add: 'Rows to add',
  update: 'Rows to update',
  restore: 'Rows to restore',
  problems: 'Problem rows',
  warnings: 'Warnings',
  noChange: 'No change',
};

export const PANEL_LINE: Readonly<Record<PreviewTab, string>> = {
  add: 'New customers. Each starts at the current default rates.',
  update: "Only fields that change are listed. An empty cell clears a field. A short name that differs in capital letters only is an update: the file's spelling is kept. Rates are never changed.",
  restore: 'These Customer Codes belong to customers that were deleted. Confirming brings each one back with the rates it had, and updates it from the file.',
  problems: 'These rows are skipped. Fix them in your file and import again.',
  warnings: "These rows are imported as typed. Check them in your file, or on the customer's page after the import.",
  noChange: 'These rows already match the portal. Nothing is written for them.',
};

export const EMPTY_PANEL: Readonly<Record<PreviewTab, string>> = {
  add: 'No rows to add.',
  update: 'No rows to update.',
  restore: 'No rows to restore.',
  problems: 'No problem rows.',
  warnings: 'No warnings.',
  noChange: 'No rows without a change.',
};

/** The tile captions, in the order of the mock-up. */
export function tiles(totals: ImportPreviewTotals): ReadonlyArray<{ readonly label: string; readonly value: number }> {
  return [
    { label: 'Rows in the file', value: totals.rowsRead },
    { label: 'To add', value: totals.toAdd },
    { label: 'To update', value: totals.toUpdate },
    { label: 'To restore', value: totals.toRestore },
    { label: 'No change', value: totals.noChange },
    { label: 'Problem rows, skipped', value: totals.problemRows },
  ];
}

export const tabCount = (tab: PreviewTab, totals: ImportPreviewTotals): number =>
  ({ add: totals.toAdd, update: totals.toUpdate, restore: totals.toRestore, problems: totals.problemRows, warnings: totals.rowsWithWarnings, noChange: totals.noChange })[tab];

/** The tab the preview opens on: the first one that has rows, so the Admin never opens on an empty panel. */
export function firstTab(totals: ImportPreviewTotals): PreviewTab {
  return TAB_ORDER.find((tab) => tabCount(tab, totals) > 0) ?? 'noChange';
}

/** True when nothing would be written and nothing is wrong: every row matches the portal. */
export const nothingToImport = (totals: ImportPreviewTotals): boolean => totals.toAdd + totals.toUpdate + totals.toRestore === 0 && totals.problemRows === 0;

export interface SummaryLine {
  readonly text: string;
  /** The tab the line links to. */
  readonly tab: PreviewTab;
}

/** The bullets of "Check these before you confirm." (the notice is drawn only when there is at least one). */
export function summaryLines(totals: ImportPreviewTotals): ReadonlyArray<SummaryLine> {
  const lines: SummaryLine[] = [];
  if (totals.problemRows > 0) lines.push({ tab: 'problems', text: `${plural(totals.problemRows, 'row is a problem and is', 'rows are problems and are')} skipped.` });
  if (totals.toRestore > 0) lines.push({ tab: 'restore', text: `${plural(totals.toRestore, 'deleted customer comes', 'deleted customers come')} back.` });
  if (totals.clearedFields > 0) {
    lines.push({ tab: 'update', text: `${plural(totals.clearedFields, 'field is', 'fields are')} cleared on ${plural(totals.customersWithClearedFields, 'customer', 'customers')}, because the cell is empty.` });
  }
  if (totals.removedNumbers > 0) {
    lines.push({ tab: 'update', text: `${plural(totals.removedNumbers, 'phone number is', 'phone numbers are')} removed from ${plural(totals.customersWithRemovedNumbers, 'customer', 'customers')}.` });
  }
  if (totals.spellingChanges > 0) lines.push({ tab: 'update', text: `${plural(totals.spellingChanges, 'Customer Code changes', 'Customer Codes change')} in capital letters only.` });
  if (totals.rowsWithWarnings > 0) lines.push({ tab: 'warnings', text: `${plural(totals.rowsWithWarnings, 'row has a warning', 'rows have warnings')}. They are imported as typed.` });
  return lines;
}

/** The lines of "How your file was read" (the notice is drawn only when there is at least one). */
export function howReadLines(howRead: CustomerImportPreview['howRead']): ReadonlyArray<string> {
  const lines: string[] = [];
  if (howRead.shortNameReadAsCode) lines.push('The column "Customer Short Name" was read as Customer Code.');
  if (howRead.ignoredColumns.length > 0) lines.push(`${howRead.ignoredColumns.length === 1 ? 'This column is' : 'These columns are'} not part of the import and ${howRead.ignoredColumns.length === 1 ? 'was' : 'were'} ignored: ${howRead.ignoredColumns.map((heading) => `"${heading}"`).join(', ')}.`);
  return lines;
}

/** `File example.xlsx 48 KB. The preview is kept for 30 minutes.` */
export const fileLine = (name: string, size: string): string => `File ${name} ${size}. The preview is kept for 30 minutes.`;

export const showingText = (shown: number, total: number): string => `Showing ${shown} of ${total} rows.`;
export const moreShownText = (count: number): string => `${count} more rows shown`;

/** The labels of the importable fields in a diff, as the headings of the file name them. */
export const FIELD_LABEL: Readonly<Record<ImportField, string>> = {
  shortName: 'Customer Code',
  name: 'Customer Name',
  customerType: 'Customer Type',
  address: 'Address',
  state: 'State',
  pincode: 'Pincode',
  country: 'Country',
  email: 'Email',
  gstin: 'GSTIN',
};

/** The sentence of one reason (P01 to P10). `row` is the problem row it is on, which carries the one cell the spec quotes (the Email cell of P09). */
export function reasonSentence(reason: ImportReason, row: Extract<ImportPreviewRow, { kind: 'problem' }>): string {
  const column = reason.column ?? 'This cell';
  switch (reason.code) {
    case 'P01':
      return 'Customer Code is empty.';
    case 'P02':
      return 'Customer Name is empty.';
    case 'P03':
      return `Customer Code is longer than ${reason.limit ?? 10} characters.`;
    case 'P04':
      return `${column} has a character that cannot be printed (a hidden or control character).`;
    case 'P05':
      return `This Customer Code is also on row ${reason.otherRow ?? '?'}, as ${reason.otherCode ?? ''}. Capital letters do not make a different code. Both rows are skipped.`;
    case 'P06':
      if (reason.otherRow !== undefined) return `The name is already used by row ${reason.otherRow} of this file (${reason.otherCode ?? ''}).`;
      if (reason.restoring === true) return `The name is already used by the customer with short name ${reason.holderCode ?? ''}, so this deleted customer is not brought back.`;
      return `The name is already used by the customer with short name ${reason.holderCode ?? ''}${reason.holderDeleted === true ? ' (deleted)' : ''}.`;
    case 'P08':
      if (reason.numbers !== undefined) return `This row has ${reason.numbers} phone numbers. A customer can have up to ${reason.limit ?? 10}.`;
      if (column === 'Mobile') return `A number in Mobile is longer than ${reason.limit ?? 30} characters.`;
      return `${column} is longer than ${reason.limit ?? 100} characters.`;
    case 'P09':
      if (reason.several === true) return `Email has more than one e-mail address ("${row.emailCell ?? ''}"). One e-mail address per customer. Keep one address in the cell.`;
      return 'Email is not an e-mail address.';
    case 'P10':
      if (reason.why === 'fraction') return `${column} has digits after the decimal point.`;
      if (reason.why === 'negative' || reason.why === 'unsafe') return `${column} holds a negative number or one that is too large. Enter it as text.`;
      return `${column} holds a date, a true or false value or an error. Enter text or a number.`;
    default:
      // P11 is the confirm's problem (a row that changed after the preview) and never comes in a preview.
      return `${column} has a problem.`;
  }
}

/** The Country of a row that has one, for the W03 sentence, which quotes it. */
function countryOf(row: ImportPreviewRow): string | null {
  if (row.kind === 'add') return row.fields.country;
  if (row.kind === 'update' || row.kind === 'restore') return row.changes.find((change) => change.field === 'country')?.after ?? null;
  return null;
}

/** The sentence of one warning (W01 to W04). */
export function warningSentence(warning: ImportWarning, row: ImportPreviewRow): string {
  switch (warning.code) {
    case 'W01':
      return 'GSTIN is not 15 characters or not in the GSTIN format. It is imported as typed.';
    case 'W02':
      return 'Pincode is not 6 digits. It is imported as typed.';
    case 'W03': {
      const country = countryOf(row);
      return `Country is only digits${country === null ? '' : ` (${country})`}. Check that it is a country and not a pincode. It is imported as typed.`;
    }
    default:
      return "Mobile has a number with more than 15 digits or a letter. It may be two numbers run together. It is imported as one number: fix it on the customer's page.";
  }
}

/** The badges on the header of an update or restore card. */
export function cardBadges(row: Extract<ImportPreviewRow, { kind: 'update' | 'restore' }>): ReadonlyArray<{ readonly text: string; readonly tone: 'warn' | 'info' | 'neutral' }> {
  const badges: Array<{ text: string; tone: 'warn' | 'info' | 'neutral' }> = [];
  if (row.kind === 'restore') badges.push({ text: 'Deleted customer, comes back', tone: 'info' });
  if (row.clearedFields > 0) badges.push({ text: plural(row.clearedFields, 'field cleared', 'fields cleared'), tone: 'warn' });
  if (row.phones.removedCount > 0) badges.push({ text: row.phones.allRemoved ? 'Removes all phone numbers' : `Removes ${plural(row.phones.removedCount, 'phone number', 'phone numbers')}`, tone: 'warn' });
  if (row.spellingChange !== null) badges.push({ text: 'Short name spelling changes', tone: 'neutral' });
  return badges;
}

export const SPELLING_FOOT = (to: string): string => `Excel file names made after this import start with ${to}. Earlier files keep the old spelling.`;
export const RATES_FOOT = (differ: number): string =>
  differ === 0 ? 'Comes back with the rates it had: every rate is at its default. An import never changes rates.' : `Comes back with the rates it had: ${plural(differ, 'rate differs', 'rates differ')} from the defaults. An import never changes rates.`;
