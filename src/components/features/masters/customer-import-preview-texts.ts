import type { StoredReason } from '@/lib/masters/customer-import-result';

import { plural } from './customer-import-texts';
import type {
  CustomerImportPreview,
  ImportField,
  ImportNowAction,
  ImportPreviewRow,
  ImportPreviewTotals,
  ImportReason,
  ImportWarning,
  ImportWasAction,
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
export const CLEAR_FILTER = 'Show only rows that clear or remove data';
/** Beside the box when it is disabled: no row of To update loses data. */
export const NO_ROW_LOSES_DATA = 'No row here clears or removes data.';

/**
 * Whether a row of To update or To restore loses data: it clears a field or removes a phone number (R-C4-1). The one test behind the amber edge, the filter, the box's enabled state and the opening tab (ux-spec 0.58 part 1).
 * It lives here, and not beside the answer's schemas, because those build zod and the lazy preview chunk must stay free of it.
 */
export const losesData = (row: { readonly clearedFields: number; readonly phones: { readonly removedCount: number } }): boolean => row.clearedFields > 0 || row.phones.removedCount > 0;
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

/**
 * The tab the preview opens on (AC-6, UXA-13): the rows that lose or skip something come first, because a wrong file that empties fields is the main risk of the feature (R-C4-1).
 * To update when a row clears a field or removes a number, then To restore, then Problems, then To add, then To update; No change when nothing else has rows.
 */
export function firstTab(preview: { readonly totals: ImportPreviewTotals; readonly rows: ReadonlyArray<ImportPreviewRow> }): PreviewTab {
  const { totals, rows } = preview;
  if (rows.some((row) => row.kind === 'update' && losesData(row))) return 'update';
  if (totals.toRestore > 0) return 'restore';
  if (totals.problemRows > 0) return 'problems';
  if (totals.toAdd > 0) return 'add';
  if (totals.toUpdate > 0) return 'update';
  return 'noChange';
}

/** True when nothing would be written and nothing is wrong: every row matches the portal. */
export const nothingToImport = (totals: ImportPreviewTotals): boolean => totals.toAdd + totals.toUpdate + totals.toRestore === 0 && totals.problemRows === 0;

export interface SummaryLink {
  readonly tab: PreviewTab;
  /** `See the rows to update`; a second link of the same line is written without the word See (`the rows to restore`). */
  readonly label: string;
}

/** One line of the summary notice: the bold lead clause (`null` for the warnings line, which has none), the rest of the sentence, and the links to the groups it counts (ux-spec 0.57 part 5). */
export interface SummaryLine {
  readonly lead: string | null;
  readonly rest: string;
  readonly links: ReadonlyArray<SummaryLink>;
}

const LINK_TEXT: Readonly<Record<PreviewTab, string>> = {
  add: 'the rows to add',
  update: 'the rows to update',
  restore: 'the rows to restore',
  problems: 'the problem rows',
  warnings: 'the warnings',
  noChange: 'the rows with no change',
};

const linksTo = (tabs: ReadonlyArray<PreviewTab>): ReadonlyArray<SummaryLink> => tabs.map((tab, index) => ({ tab, label: index === 0 ? `See ${LINK_TEXT[tab]}` : LINK_TEXT[tab] }));

/** The bullets of "Check these before you confirm.", in the drawn order and the future tense (the preview writes nothing). A line shows only when its count is above 0; the links go to each group that holds a row the line counts. */
export function summaryLines(preview: Pick<CustomerImportPreview, 'totals' | 'rows'>): ReadonlyArray<SummaryLine> {
  const { totals, rows } = preview;
  const changed = rows.filter((row): row is Extract<ImportPreviewRow, { kind: 'update' | 'restore' }> => row.kind === 'update' || row.kind === 'restore');
  const groupsOf = (counts: (row: Extract<ImportPreviewRow, { kind: 'update' | 'restore' }>) => boolean): ReadonlyArray<PreviewTab> =>
    (['update', 'restore'] as const).filter((kind) => changed.some((row) => row.kind === kind && counts(row)));
  const lines: SummaryLine[] = [];
  if (totals.clearedFields > 0) {
    const fields = totals.clearedFields;
    lines.push({
      lead: `${plural(fields, 'field', 'fields')} will be cleared on ${plural(totals.customersWithClearedFields, 'customer', 'customers')},`,
      rest: fields === 1 ? ' because its cell in the file is empty.' : ' because their cells in the file are empty.',
      links: linksTo(groupsOf((row) => row.clearedFields > 0)),
    });
  }
  if (totals.removedNumbers > 0) {
    lines.push({
      lead: `${plural(totals.removedNumbers, 'phone number', 'phone numbers')} will be removed from ${plural(totals.customersWithRemovedNumbers, 'customer', 'customers')}.`,
      rest: ' The Mobile cell replaces every number the portal holds, including numbers added by hand.',
      links: linksTo(groupsOf((row) => row.phones.removedCount > 0)),
    });
  }
  if (totals.toRestore > 0) {
    const one = totals.toRestore === 1;
    lines.push({
      lead: `${plural(totals.toRestore, 'deleted customer', 'deleted customers')} will be brought back,`,
      rest: ` with the rates ${one ? 'it' : 'they'} had, and updated from the file.`,
      links: linksTo(['restore']),
    });
  }
  if (totals.spellingChanges > 0) {
    lines.push({
      lead: `${totals.spellingChanges === 1 ? '1 short name changes' : `${totals.spellingChanges} short names change`} in capital letters only.`,
      rest: " It is the same customer; the file's spelling is kept.",
      links: linksTo(groupsOf((row) => row.spellingChange !== null)),
    });
  }
  if (totals.problemRows > 0) {
    // With no row to add, update or restore the other rows are not imported: the sentence says what is true (ux-spec 0.60 part 2).
    const imported = totals.toAdd + totals.toUpdate + totals.toRestore > 0;
    lines.push({ lead: `${plural(totals.problemRows, 'problem row', 'problem rows')} will be skipped.`, rest: imported ? ' The other rows are imported.' : ' No other row is imported.', links: linksTo(['problems']) });
  }
  if (totals.rowsWithWarnings > 0) {
    const one = totals.rowsWithWarnings === 1;
    lines.push({ lead: null, rest: `${one ? '1 row has a warning. It is' : `${totals.rowsWithWarnings} rows have a warning. They are`} imported as typed.`, links: linksTo(['warnings']) });
  }
  return lines;
}

const NAMES_SHOWN = 5;

/** The lines of "How your file was read" (the notice is drawn only when there is at least one): the ignored columns first, named as the file spells them (no quotation marks, the first five and then `and N more`), then the synonym (ux-spec 0.57 part 4). */
export function howReadLines(howRead: CustomerImportPreview['howRead']): ReadonlyArray<string> {
  const lines: string[] = [];
  const ignored = howRead.ignoredColumns;
  if (ignored.length > 0) {
    const shown = ignored.slice(0, NAMES_SHOWN).join(', ');
    const names = ignored.length > NAMES_SHOWN ? `${shown} and ${ignored.length - NAMES_SHOWN} more` : shown;
    lines.push(
      ignored.length === 1
        ? `1 column is not in the template and was ignored: ${names}. Nothing from it is saved.`
        : `${ignored.length} columns are not in the template and were ignored: ${names}. Nothing from them is saved.`,
    );
  }
  if (howRead.shortNameReadAsCode) lines.push('The column "Customer Short Name" was read as Customer Code.');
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

/**
 * The three sentences of P11, the problem of the confirm (ux-spec 0.60 part 1, 0.61 part 2). P11 is the one reason that is not fixed in the file: the Admin goes to the portal and looks at the Customers list. Only a Name can be
 * taken now (a Code is how a row finds its own customer, ADR-023 12.2.3), so the first sentence names the name alone.
 */
export const P11_TAKEN = 'Changed after the preview: this name was taken by another customer in the meantime. Check the Customers list and import this row again.';
export const P11_CHANGED_OR_DELETED = 'Changed after the preview: this customer was changed or deleted in the meantime. Check the Customers list and import this row again.';

/** What the preview showed, in the names the screen already uses for the groups: fixed words, never typed text, so no pair can produce a word outside the lists (ux-spec 0.61 part 2). */
const WAS_WORDS: Readonly<Record<ImportWasAction, string>> = { add: 'added', update: 'updated', restore: 'brought back', problem: 'skipped', noChange: 'left as it is' };
const NOW_WORDS: Readonly<Record<Exclude<ImportNowAction, 'noChange'>, string>> = { add: 'added', update: 'updated', restore: 'brought back' };

/**
 * The third P11 sentence: a row whose action is not the one the preview showed. A row that would now be written ends `Preview the file again and import this row.`; a row that now changes nothing ends
 * `Nothing more is needed for it.` (the right action is none). `null` for a pair of equal actions: a row whose action is the same as in the preview is never given it.
 */
export function actionChangedSentence(was: ImportWasAction, now: ImportNowAction): string | null {
  if (was === now) return null;
  if (now === 'noChange') return `Changed after the preview: this row was to be ${WAS_WORDS[was]}, and it now matches the portal. Nothing more is needed for it.`;
  return `Changed after the preview: this row was to be ${WAS_WORDS[was]}, and it would now be ${NOW_WORDS[now]}. Preview the file again and import this row.`;
}

/** The sentence of one reason (P01 to P10). `row` is the problem row it is on, which carries the one cell the spec quotes (the Email cell of P09). */
export function reasonSentence(reason: ImportReason | StoredReason, row: { readonly emailCell?: string | null | undefined }): string {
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
      return `The name is already used by the ${reason.holderDeleted === true ? 'deleted customer' : 'customer'} with short name ${reason.holderCode ?? ''}${reason.restoring === true ? ', so this deleted customer is not brought back' : ''}.`;
    case 'P08':
      if (reason.numbers !== undefined) return `This row has ${reason.numbers} phone numbers. A customer can have up to ${reason.limit ?? 10}.`;
      if (column === 'Mobile') return `A phone number in Mobile is longer than ${reason.limit ?? 30} characters. If the cell holds more than one number, separate them with a comma, a semicolon or a line break.`;
      return `${column} is longer than ${reason.limit ?? 100} characters.`;
    case 'P09':
      if (reason.several === true) return `Email has more than one e-mail address ("${row.emailCell ?? ''}"). One e-mail address per customer. Keep one address in the cell.`;
      return 'Email is not an e-mail address.';
    case 'P10':
      if (reason.why === 'fraction') return `${column} has digits after the decimal point.`;
      if (reason.why === 'negative' || reason.why === 'unsafe') return `${column} holds a negative number or a number that is too large to be kept exactly. Format the cell as Text and type it again.`;
      return `${column} holds a date, a true or false value or an error. Enter text or a number.`;
    case 'P11':
      // The confirm's own problem (a row that changed after the preview): it never comes in a preview, and the result screen draws it (STORY-14.03). Three sentences, chosen in this order (ux-spec 0.60 part 1, 0.61 part 2).
      if (reason.taken === true) return P11_TAKEN;
      return (reason.was === undefined || reason.now === undefined ? null : actionChangedSentence(reason.was, reason.now)) ?? P11_CHANGED_OR_DELETED;
    default:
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

/** The icon a badge draws before its words (the view maps each name to a lucide icon): an alert, a minus, a pencil and an undo arrow, as in the mock-up. */
export type CardBadgeIcon = 'alert' | 'minus' | 'edit' | 'undo';

export interface CardBadge {
  readonly text: string;
  readonly tone: 'warn' | 'info';
  readonly icon: CardBadgeIcon;
}

/** The badges on the header of an update or restore card (AC-6), in the order of the mock-up: restore, spelling, fields cleared, numbers removed (ux-spec 0.59, SQR-583-58 (b)). The count of removed numbers is always said, also when every number goes ("Removes 2 phone numbers"); the After cell says "All phone numbers will be removed". */
export function cardBadges(row: Extract<ImportPreviewRow, { kind: 'update' | 'restore' }>): ReadonlyArray<CardBadge> {
  const badges: CardBadge[] = [];
  if (row.kind === 'restore') badges.push({ text: 'Deleted customer, comes back', tone: 'info', icon: 'undo' });
  if (row.spellingChange !== null) badges.push({ text: 'Short name spelling changes', tone: 'info', icon: 'edit' });
  if (row.clearedFields > 0) badges.push({ text: plural(row.clearedFields, 'field cleared', 'fields cleared'), tone: 'warn', icon: 'alert' });
  if (row.phones.removedCount > 0) badges.push({ text: `Removes ${plural(row.phones.removedCount, 'phone number', 'phone numbers')}`, tone: 'warn', icon: 'minus' });
  return badges;
}

/** The muted label in the header of a card that clears no field and removes no number. */
export const NO_FIELD_CLEARED = 'No field is cleared';

export const SPELLING_FOOT = (from: string, to: string): string => `Excel file names made after this import start with ${to}. Earlier files keep ${from}.`;
export const RATES_FOOT = (differ: number): string =>
  differ === 0 ? 'Comes back with the rates it had: every rate is at its default. An import never changes rates.' : `Comes back with the rates it had: ${plural(differ, 'rate differs', 'rates differ')} from the defaults. An import never changes rates.`;
