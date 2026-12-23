/**
 * The words of the customer list's download on SCR-12, which are the words of the whole control (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.6 and 0.11.8; DL-735, DL-754: build what is drawn). Client-safe: no import. The words that only the import screen draws (the card of a preview, the file help, the refusal page and the card's own button labels) are in `customer-import-download-texts.ts`, so the list's first load does not carry them (NFR-009). A sentence is built from the
 * facts the answer carries (the file's name and the number of customers) and never from a customer's value, because the page never has one.
 */

export const DOWNLOAD_LABEL = 'Download the current list';
export const PREPARING_LABEL = 'Preparing the list';

/** "was downloaded." with the file's name, as the title of the success notice. */
export const downloadedTitle = (fileName: string): string => `${fileName} was downloaded.`;

/** A count of 1,000 or more is written with its thousands comma ("1,240"), as the over-2,000 refusal writes its numbers (ux-spec 0.11.18 part 2 (a)). */
export const thousands = (count: number): string => count.toLocaleString('en-US');

/** The ids of the two notes that describe the header button: under the Search box when the list has a customer, in the empty card when it has none (ux-spec 0.11.18 part 2 (d)). */
export const DOWNLOAD_NOTE_ID = 'customer-download-note';
export const EMPTY_NOTE_ID = 'customer-download-empty-note';

/**
 * The note that describes the header button, or none when neither note is in the page, so the button never points at an id that does not exist (WCAG 4.1.2; SQR-585-09). The line under the Search box is drawn by the screen
 * whenever the list has a customer, unless the customer page is opening (its skeleton replaces the whole card). The empty card's note is drawn only when the list shows its empty state: not its load error, not its skeleton.
 */
export function downloadNoteId(page: { readonly hasCustomers: boolean; readonly opening: boolean; readonly failed: boolean; readonly skeleton: boolean }): string | undefined {
  if (page.opening) return undefined;
  if (page.hasCustomers) return DOWNLOAD_NOTE_ID;
  return page.failed || page.skeleton ? undefined : EMPTY_NOTE_ID;
}

/** What the file holds, in words, after "It holds ": the customers when there are some, the headings only when there are none, and no number when the answer carried none. */
export function heldText(count: number | null): string {
  if (count === null) return 'your active customers';
  if (count === 0) return 'the headings only';
  return `your ${thousands(count)} active ${count === 1 ? 'customer' : 'customers'}`;
}

export const listDownloadedBody = (count: number | null): string => `It holds ${heldText(count)}, in the same columns as the import file. Deleted customers are not in it. The download is in the audit log.`;

export const FAILED_TITLE = 'We could not prepare the list.';
export const LIST_FAILED_BODY = 'Check your connection and try again. Nothing was changed.';

export const BUSY_TITLE = 'The portal is busy with other files.';
export const BUSY_BODY = 'Wait a moment and choose Download the current list again. Nothing was changed.';

/** Under the Search box (the mock-up's `dl-note`, which names the file; the button's description). */
export const LIST_NOTE =
  'Download the current list gives an Excel file (Customer-Master-<date>-<time>.xlsx) of your active customers in the import format. Deleted customers are not in it. It is also the template for an import.';
export const SELECT_NOTE = 'Select a customer to see all of its details, phone numbers and rates.';
export const EMPTY_LIST_NOTE = 'With no customers yet, Download the current list gives the headings only. Use it as your template.';
