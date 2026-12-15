/**
 * The words of the customer list's download on SCR-12 and SCR-28 (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.6 and 0.11.8; DL-735, DL-754: build what is drawn). Client-safe: no import. A sentence is built from the
 * facts the answer carries (the file's name and the number of customers) and never from a customer's value, because the page never has one.
 */

export const DOWNLOAD_LABEL = 'Download the current list';
export const PREPARING_LABEL = 'Preparing the list';
export const DOWNLOAD_AGAIN = 'Download again';
export const TRY_AGAIN = 'Try again';

/** Where a download control is drawn, which decides its words: the list's header (SCR-12), the card of every preview (SCR-28), the file help's details, and the whole-file refusal page. */
export type DownloadPlace = 'list' | 'card' | 'help' | 'refusal';

/**
 * Whether a place says that the file was downloaded. SCR-12 and the preview card do (ux-spec 0.11.6, 0.11.8). **OPEN QUESTION to the delivery lead (ux-spec 0.11.14 part 8): the refusal page and the file help
 * have no success line drawn**, so they say none until it is answered; the button then returns to its own label and the browser's own download bar is the only sign. Flip a place here, and add its words to
 * `customer-list-download-notice.tsx`, when the answer is given.
 * TODO(AQP-585, ux-spec 0.11.14 part 8): ask the delivery lead whether the refusal page and the file help show the success line.
 */
export const SUCCESS_LINE_SHOWN: Readonly<Record<DownloadPlace, boolean>> = { list: true, card: true, help: false, refusal: false };

/** "was downloaded." with the file's name, as the title of the success notice. */
export const downloadedTitle = (fileName: string): string => `${fileName} was downloaded.`;

/** What the file holds, in words, after "It holds ": the customers when there are some, the headings only when there are none, and no number when the answer carried none. */
export function heldText(count: number | null): string {
  if (count === null) return 'your active customers';
  if (count === 0) return 'the headings only';
  return `your ${count} active ${count === 1 ? 'customer' : 'customers'}`;
}

export const listDownloadedBody = (count: number | null): string => `It holds ${heldText(count)}, in the same columns as the import file. Deleted customers are not in it. The download is in the audit log.`;
export const cardDownloadedBody = (count: number | null): string => `It holds ${heldText(count)}. Keep it until you have checked the import.`;

export const FAILED_TITLE = 'We could not prepare the list.';
export const LIST_FAILED_BODY = 'Check your connection and try again. Nothing was changed.';
export const CARD_FAILED_BODY = 'Check your connection and try again. Nothing was changed. You can still import without the copy.';

export const BUSY_TITLE = 'The portal is busy with other files.';
export const BUSY_BODY = 'Wait a moment and choose Download the current list again. Nothing was changed.';

/** Under the Search box (the mock-up's `dl-note`, which names the file; the button's description). */
export const LIST_NOTE =
  'Download the current list gives an Excel file (Customer-Master-<date>-<time>.xlsx) of your active customers in the import format. Deleted customers are not in it. It is also the template for an import.';
export const SELECT_NOTE = 'Select a customer to see all of its details, phone numbers and rates.';
export const EMPTY_LIST_NOTE = 'With no customers yet, Download the current list gives the headings only. Use it as your template.';

export const CARD_TITLE = 'Download the current list first';
export const CARD_NOTE =
  'The copy holds your active customers only, in the same columns as the import file (sheet "Customer Master", S.No to GSTIN), so you can edit it and import it again. Deleted customers are not in it. The file is named Customer-Master-<date>-<time>.xlsx, for example Customer-Master-2026-12-12-1430.xlsx. The download is in the audit log.';

/** The line the file help's details add after the button (AQP-585 AC-8). */
export const HELP_TEMPLATE_LINE =
  'The current list is also the template. It holds your active customers only, in these columns, so you can edit it and import it again. Deleted customers are not in it. With no customers yet it holds the headings only. It is named Customer-Master-<date>-<time>.xlsx. Only an Admin can download it, and each download is in the audit log.';

/** What the preview's totals say the import does to what is already saved: only what applies, in the spec's order (cleared fields, removed numbers, customers brought back). */
export interface CardTotals {
  readonly clearedFields: number;
  readonly removedNumbers: number;
  readonly toRestore: number;
}

const counted = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

/** The first paragraph of the card: the sentence about what the import does is there only when something applies, and names only what applies. */
export function cardIntro(totals: CardTotals): string {
  const parts: string[] = [];
  if (totals.clearedFields > 0) parts.push(`clears ${counted(totals.clearedFields, 'field', 'fields')}`);
  if (totals.removedNumbers > 0) parts.push(`removes ${counted(totals.removedNumbers, 'phone number', 'phone numbers')}`);
  if (totals.toRestore > 0) parts.push(`brings back ${counted(totals.toRestore, 'deleted customer', 'deleted customers')}`);
  const what = parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  const middle = what === '' ? '' : ` This import ${what}.`;
  return `Keep a copy of your customers as they are now, before you confirm.${middle} If it turns out wrong, import this copy and the customers it updated go back to how they were.`;
}
