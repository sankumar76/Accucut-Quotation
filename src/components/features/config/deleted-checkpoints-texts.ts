/**
 * The words of the Deleted checkpoints view and its Restore dialog (CR-03, AQP-678; ux-spec SCR-21 items 11 and 12, mock-up SCR-21 states `bin`, `binempty`, `binloading`, `binerror`, `restore` and its variants), written once so
 * the page, its error boundary, the dialogs and the tests say the same sentence. A restore never says "erased" or "permanently": nothing is lost by it. The permanent delete (CR-03, AQP-679; ux-spec 11.3) never says
 * "erased everywhere": backup copies made before it still hold the checkpoint, and the words say so (ADR-022 Addendum 2 point 2).
 */


export const DELETED_TITLE = 'Deleted checkpoints';
export const DELETED_META_DESCRIPTION = 'Restore a deleted checkpoint of the worksheet configuration and master data.';
export const DELETED_DESCRIPTION =
  'Checkpoints you deleted wait here. Restore one to put it back in the list, or delete it permanently. Nothing here changes the configuration, the master data or any estimate.';
export const BACK_LABEL = 'Checkpoints';
/** The address of the Checkpoints screen: the back link and the link of the notice after a restore. */
export const CHECKPOINTS_PATH = '/config/checkpoints';
export const LIST_TITLE = 'Checkpoints you deleted, newest first';
export const TABLE_CAPTION = 'Deleted checkpoints, newest deleted first';
export const TABLE_REGION_LABEL = 'Deleted checkpoints, newest deleted first, scrollable';
export const CARDS_LABEL = 'Deleted checkpoints';
export const LOADING_LABEL = 'Loading deleted checkpoints';
export const EMPTY_TITLE = 'No deleted checkpoints';
export const EMPTY_DESCRIPTION = 'When you delete a checkpoint it waits here. You can restore it, or delete it permanently.';
export const ERROR_TITLE = 'We could not load the deleted checkpoints';
export const ERROR_DESCRIPTION = 'Try again. Nothing was changed.';
export const ERROR_RETRY = 'Try again';

/** The way in from the Checkpoints screen: a button, to the right of the "Saved checkpoints" heading. */
export const OPEN_BUTTON = 'Deleted checkpoints';

export const MANUAL_TAG = 'Manual';
export const AUTOMATIC_TAG = 'Automatic';
export const MATCHES_CURRENT_TAG = 'Matches the current state';
export const RESTORE_ROW_LABEL = 'Restore';
export const restoreRowAriaLabel = (name: string): string => `Restore checkpoint ${name}`;
export const PURGE_ROW_LABEL = 'Delete permanently';
/** The name of the row's button starts with its visible words (WCAG 2.5.3): `Delete permanently: <name>`, as the mock-up draws it. */
export const purgeRowAriaLabel = (name: string): string => `${PURGE_ROW_LABEL}: ${name}`;

export const FOOTNOTE =
  'A checkpoint stays here until you restore it or delete it permanently. The portal never empties this list by itself, and there is no way to delete them all at once.';
export const FOOTNOTE_MATCHES = 'means the configuration and the master data are the same as now.';
export const FOOTNOTE_AUTOMATIC = 'means the portal saved it just before a revert.';

export const savedLine = (when: string, by: string | null): string => (by === null ? `Saved ${when}` : `Saved ${when} by ${by}`);
export const deletedLine = (when: string, by: string): string => `Deleted ${when} by ${by}`;

// ---- The Restore dialog -------------------------------------------------------------------------------------------------------------------------------
export const restoreTitle = (name: string): string => `Restore checkpoint "${name}"?`;
export const RESTORE_LEAD =
  'The checkpoint goes back in the list exactly as it was saved: the same name, the same date and time, and the same contents. Nothing is copied from the portal as it is now.';
export const RESTORE_EFFECTS: ReadonlyArray<string> = [
  'You can revert to it again.',
  'The fields and formulas, the master data and every estimate stay as they are now. A restore changes none of them.',
  'The restore is written to the audit log.',
];
export const RESTORE_EFFECTS_LABEL = 'What a restore does';
export const PASSWORD_LABEL = 'Your password';
export const PASSWORD_HINT = 'The password you sign in with. It is asked each time.';
export const KEEP_LABEL = 'Keep it deleted';
export const CLOSE_LABEL = 'Close';
export const RESTORE_LABEL = 'Restore checkpoint';
export const RESTORING_LABEL = 'Restoring';
export const RESTORING_STATUS = 'Restoring the checkpoint. Please wait.';
export const BUSY_TITLE = 'This checkpoint is being used by another change.';
export const BUSY_LINE = 'Wait a moment, then try again.';
/** No usable answer came (ux-spec SCR-21 item 7): the title of both dialogs of this page, and the Restore's line. The permanent delete's line travels with its dialog. */
export const NO_ANSWER_TITLE = 'The portal did not answer.';
export const RESTORE_NO_ANSWER_LINE = 'It is not known whether the checkpoint was restored. Look at Deleted checkpoints and the list before you try again.';
export const DIALOG_FAILED_LINE = 'The restore window did not open. Check your connection and try again.';

// ---- The Delete permanently dialog: its words are in `purge-checkpoint-texts.ts`, so they travel with the dialog and not with the page (NFR-009) ----
export const PURGE_DIALOG_FAILED_LINE = 'The delete window did not open. Check your connection and try again.';

// ---- After a permanent delete ----------------------------------------------------------------------------------------------------------------------------
export const purgedTitle = (name: string): string => `Checkpoint "${name}" deleted permanently.`;
export const PURGED_LINE = 'It is removed from the live database, so it can no longer be restored in the portal. Backup copies made before now still hold it.';

// ---- A Restore or a permanent delete of a checkpoint that is gone (404) --------------------------------------------------------------------------------
export const goneTitle = (name: string): string => `Checkpoint "${name}" is no longer in Deleted checkpoints.`;
export const GONE_LINE = 'It may already have been restored, or removed, in another window. The list is up to date.';

// ---- After a restore ----------------------------------------------------------------------------------------------------------------------------------
export const restoredTitle = (name: string): string => `Checkpoint "${name}" restored.`;
export const RESTORED_LINE = 'It is back in the list with the name, date and time it had, and you can revert to it again.';
export const OPEN_LIST_LINK = 'Open the checkpoints list';
