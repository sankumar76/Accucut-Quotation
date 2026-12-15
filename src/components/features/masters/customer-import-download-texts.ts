import { heldText, thousands } from './customer-list-download-texts';

/**
 * The words that only the import screen (SCR-28) draws for the customer list's download (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.8 and 0.11.14): the card of a preview, the file help's details and the whole-file
 * refusal page. They are kept apart from `customer-list-download-texts.ts` so that the list page (SCR-12, held to 200 KB of first-load JavaScript, NFR-009) does not carry them. Client-safe.
 */

export const DOWNLOAD_AGAIN = 'Download again';
export const TRY_AGAIN = 'Try again';

/** The places of the import screen (SCR-28) that draw the download, which decide its words: the card of every preview, the file help's details, and the whole-file refusal page. (The list page's are in `customer-list-download-texts.ts`.) */
export type ImportDownloadPlace = 'card' | 'help' | 'refusal';

/**
 * The one line the refusal page and the file help say after a download (the delivery lead's answer to ux-spec 0.11.14 part 8): what the list holds and that it is the template. The count is the real one of the
 * `X-Customer-Count` header, singular and plural; when the header is missing or not a count, `count` is `null` and the line names no number ("your active customers"), so a wrong number is never shown.
 */
export const templateLine = (count: number | null): string => `It holds ${heldText(count)}. Use it as the template for your file.`;

export const cardDownloadedBody = (count: number | null): string => `It holds ${heldText(count)}. Keep it until you have checked the import.`;

export const CARD_FAILED_BODY = 'Check your connection and try again. Nothing was changed. You can still import without the copy.';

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

const counted = (count: number, one: string, many: string): string => `${thousands(count)} ${count === 1 ? one : many}`;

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
