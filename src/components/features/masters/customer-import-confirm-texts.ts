import { STEP_UP_LOCKED_MESSAGE, withSharedLockSentence } from '@/lib/auth/step-up';

import { plural } from './customer-import-texts';

/**
 * The words of SCR-28's confirm and result (STORY-14.03 AC-3, AC-8; ux-spec 0.45; the mock-up SCR-28.html; DL-754: build what is drawn). Client-safe: no zod and no server import. A sentence that names a count takes the
 * number from the answer or from the preview the Admin holds, never from a template.
 */

export const IMPORT_FAILED_TITLE = 'We could not finish the import.';
export const IMPORT_FAILED_TEXT =
  'Check your connection and try again in a moment. Importing is all or nothing. If the first try did go through, pressing Import again shows its result and does not apply it twice. Your preview is kept for 30 minutes.';
export const OUT_OF_DATE_TITLE = 'The file or the data changed since the preview.';
export const OUT_OF_DATE_TEXT =
  'Nothing was changed. A customer may have been edited, added, deleted or given a name that is now taken, since you previewed or while the import ran. Preview the file again to see what it would do now.';
export const OUT_OF_DATE_BAR = 'This preview is out of date, so Import is not available.';
export const PREVIEW_AGAIN = 'Preview again';

/** The tick box and the line under it (UXQ-2: shown only when the preview clears a field or removes a phone number). */
export const tickBoxText = (clearedFields: number, removedNumbers: number): string =>
  `I have checked the ${plural(clearedFields, 'field', 'fields')} and ${plural(removedNumbers, 'phone number', 'phone numbers')} that will be cleared or removed.`;
export const TICK_TO_CONTINUE = 'Tick the box to continue.';

/** The ID of the action bar's Import button: the password dialog puts focus back on it when it closes (it has no trigger element of its own). */
export const IMPORT_BUTTON_ID = 'customer-import-import-button';

export const importButtonText = (customers: number): string => `Import ${plural(customers, 'customer', 'customers')}`;
/** The status line of the action bar while the dialog is open: what the import does, in the preview's own numbers. */
export const barSummary = (add: number, update: number, restore: number, skipped: number): string => `Adds ${add}, updates ${update}, brings back ${restore}, skips ${skipped}.`;
/** A preview whose rows are all problems writes nothing: the button stays, off, and this is its reason. It names the control that does the work, Cancel import (ux-spec 0.60 part 2). */
export const NOTHING_TO_WRITE = 'No row can be imported. Fix the problem rows in your file, then press Cancel import and choose the file again.';

export const DIALOG_TITLE = 'Confirm the import with your password';
export const dialogIntro = (add: number, update: number, restore: number, clearedFields: number, removedNumbers: number): string =>
  `This import adds ${add}, updates ${update} and brings back ${restore} customers, clears ${plural(clearedFields, 'field', 'fields')} and removes ${plural(removedNumbers, 'phone number', 'phone numbers')}. Enter your password to continue.`;
export const PASSWORD_LABEL = 'Your password';
export const WRONG_PASSWORD = 'That password is not correct. Try again.';
/** The server's sentence for a block, then the one sentence every password dialog adds because the lock is shared by every action that asks for the password (AC-CR3-37; DEF-241, AQP-686). */
export const LOCKED_PASSWORD = withSharedLockSentence(STEP_UP_LOCKED_MESSAGE);
export const LOCKED_HINT = 'The preview is kept for 30 minutes. If it has run out when you can try again, preview the file again.';
export const DIALOG_CANCEL = 'Cancel';
export const IMPORTING = 'Importing';
export const importingStatus = (customers: number): string => `Importing ${plural(customers, 'customer', 'customers')}. Please wait.`;

export const REPLAYED_TITLE = 'This is the result of your first confirm.';
export const REPLAYED_TEXT = 'The import was already applied, so it was not applied again. Nothing more was changed.';

/** "5 added, 4 updated and 2 brought back" (zero groups are left out only when all are zero: the line is then "no customers were changed"). */
function savedGroups(added: number, updated: number, restored: number): string {
  const groups = [`${added} added`, `${updated} updated`, `${restored} brought back`];
  return `${groups.slice(0, -1).join(', ')} and ${groups[groups.length - 1] ?? ''}`;
}

export interface ResultWords {
  readonly title: string;
  readonly text: string;
  readonly tone: 'success' | 'warn';
}

/** The notice at the top of the result: "Import finished." with the counts, or "Import finished. 7 rows were skipped." in amber (ux-spec 0.45). */
export function resultWords(applied: { readonly added: number; readonly updated: number; readonly restored: number; readonly noChange: number; readonly skipped: number }): ResultWords {
  const saved = applied.added + applied.updated + applied.restored;
  const matched = applied.noChange === 0 ? '' : ` ${plural(applied.noChange, 'customer already matched', 'customers already matched')} the file.`;
  const savedText = saved === 0 ? 'No customer was changed.' : `${plural(saved, 'customer was', 'customers were')} saved: ${savedGroups(applied.added, applied.updated, applied.restored)}.`;
  if (applied.skipped === 0) return { title: 'Import finished.', text: `${savedText}${matched} The changes are in the audit log.`, tone: 'success' };
  return {
    title: `Import finished. ${plural(applied.skipped, 'row was', 'rows were')} skipped.`,
    text: `${savedText}${matched} Fix the skipped rows in your file and import it again: rows that are already saved will show as no change. The changes are in the audit log.`,
    tone: 'warn',
  };
}

export const RESULT_TILES = ['Added', 'Updated', 'Brought back', 'No change', 'Skipped'] as const;
export const COMPARE_TITLE = 'Applied and previewed';
export const COMPARE_LINE = 'What was saved, beside what the preview showed. A row that changed after the preview is skipped, so a total can be lower than previewed.';
export const COMPARE_CAPTION = 'Applied totals beside the previewed totals';
export const COMPARE_REGION = 'Applied totals beside the previewed totals, scrollable';
export const COMPARE_ROWS = ['Customers added', 'Customers updated', 'Customers brought back', 'Fields cleared', 'Phone numbers removed', 'Rows skipped'] as const;
export const ADDED_LINE = 'Each starts at the current default rates. Each is in the audit log.';
export const RESTORED_LINE = 'Each is in the audit log as "restored by import".';
export const MISTAKE_LEAD = 'Added or brought back by mistake?';
export const MISTAKE_TEXT = ' Delete the customer by hand on the Customers list. Importing a copy does not delete it again.';
export const UNDO_TITLE = 'If this import was wrong';
export const UNDO_FIRST_AFTER = '. The customers this import updated go back to the details, phone numbers and short name spelling they had in that copy.';
export const UNDO_SECOND = 'Customers this import added or brought back stay when you import the copy. They are listed above.';
export const UNDO_THIRD = 'The audit log records which fields changed, not their values. Importing the copy also overwrites any hand edit made to those customers since the copy was made.';
export const SKIPPED_TITLE = 'Skipped rows';
export const SKIPPED_LINE = 'Fix these rows in your file and import it again. Rows that are already saved will show as no change.';
export const WARNINGS_TITLE = 'Imported with a warning';
export const warningsLine = (rows: number): string =>
  `${plural(rows, 'row was', 'rows were')} saved as typed. Correct ${rows === 1 ? 'it' : 'them'} in your file or on the customer's page. Each line gives the Excel row, the Short name and the column.`;
export const IMPORT_ANOTHER = 'Import another file';

/** The words of a result badge in "Applied and previewed": the applied total beside a previewed one that differs. */
export const compareBadge = (previewed: number, applied: number): 'Lower' | 'Higher' | null => (applied < previewed ? 'Lower' : applied > previewed ? 'Higher' : null);

export const addedTitle = (count: number): string => `Customers added (${count})`;
export const restoredTitle = (count: number): string => `Customers brought back (${count})`;
export const restoredRates = (differ: number): string => (differ === 0 ? 'Every rate at its default, as it was' : `${plural(differ, 'rate differs', 'rates differ')} from the defaults, as they were`);
export const UNCHANGED = 'Unchanged';

/** A warning in the result's own words: "Row 3, EXFORGE, Country: ..." (the rows were saved as typed). */
export function savedWarningSentence(warning: { readonly code: string; readonly column: string | null }, country: string | null): string {
  switch (warning.code) {
    case 'W01':
      return 'GSTIN is not 15 characters or not in the GSTIN format.';
    case 'W02':
      return 'Pincode is not 6 digits.';
    case 'W03':
      return `Country is only digits${country === null ? '' : ` (${country})`}. Check that it is a country and not a pincode.`;
    default:
      return 'Mobile has a number with more than 15 digits or a letter. It may be two numbers run together. Saved as one number.';
  }
}
