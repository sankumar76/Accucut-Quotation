import { formatIst } from '@/lib/time';

/**
 * The words of the delete dialog and notices of SCR-21 (CR-03 C3-7, AQP-675; ux-spec 0.87 item 5 and the mock-up `SCR-21.html`), in one place. A Delete **hides**: the checkpoint moves to Deleted checkpoints and its record is
 * kept, so the words never say "erased", "permanently" or "cannot be restored", and, since the name rule of DL-959, **they never say the name can be used again**: it stays taken while the checkpoint is in Deleted
 * checkpoints (AC-C37-6). A name or a date is never typed here: it is passed in. Names and times only: no rate, price, formula or value is spoken anywhere on this screen (NFR-002, NFR-042).
 */

/** The title of the dialog: `Delete checkpoint "Before AY insert"?` */
export const deleteCheckpointTitle = (name: string): string => `Delete checkpoint "${name}"?`;

/** The plain body of every row: where it goes, what that means, and that the record is kept. */
export const DELETE_LEAD = 'The checkpoint moves to Deleted checkpoints. It is no longer in the list, and you cannot revert to it until you restore it there. Its record is kept for the audit trail.';

/** The three lines under it, before the one about the name. */
export const DELETE_EFFECTS: ReadonlyArray<string> = [
  'You can restore it from Deleted checkpoints.',
  'The configuration, the master data and every estimate stay as they are.',
  'The delete is written to the audit log.',
];

/** The fourth line (0.87, DL-959): the name stays taken. */
export const nameStaysTakenLine = (name: string): string => `The name "${name}" stays taken while the checkpoint is in Deleted checkpoints, so a new checkpoint cannot use it.`;

/** A checkpoint that matches the current state (the row's `current` is true): the warning comes first. */
export const CURRENT_WARNING =
  'This checkpoint matches the current state. After you change anything, you cannot go back to it while it is deleted. You can restore it from Deleted checkpoints.';

/**
 * An automatic "Before revert" checkpoint: the warning names the revert it undoes by the date and time it was saved, as dd/mm/yyyy and hh:mm with no comma, no "IST" and no dash (the mock-up's `02/11/2026 11:30`).
 * The sentence is true of every automatic checkpoint: it is the undo of one revert.
 */
export const undoWarning = (when: string): string =>
  `This checkpoint is the undo for the revert of ${when}. While it is deleted, you cannot undo that revert. You can restore it from Deleted checkpoints.`;

/** `02/11/2026 11:30`, from the time the checkpoint was saved (IST, as every time on the screen). */
export const revertMoment = (savedAt: string): string => formatIst(new Date(savedAt)).replace(', ', ' ').replace(/ IST$/, '');

export const DELETE_PASSWORD_LABEL = 'Your password';
export const DELETE_PASSWORD_HINT = 'The password you sign in with. It is asked each time.';
export const DELETE_KEEP_LABEL = 'Keep checkpoint';
export const DELETE_LABEL = 'Delete checkpoint';
export const DELETING_LABEL = 'Deleting';
/** Read politely while the delete is under way (`role="status"`). */
export const DELETING_STATUS = 'Deleting the checkpoint. Please wait.';
export const DELETE_CLOSE_LABEL = 'Close';

/** The dialog stays open: a revert to the checkpoint, or another delete of it, is running (409 `CHECKPOINT_BUSY`). */
export const BUSY_TITLE = 'This checkpoint is being used by another change.';
export const BUSY_LINE = 'Wait a moment, then try again.';

/** The dialog stays open: no usable answer came. It never says "Nothing was changed." (0.21). */
export const NO_ANSWER_TITLE = 'The portal did not answer.';
export const NO_ANSWER_LINE = 'It is not known whether the checkpoint was deleted. Look at the list before you try again.';

/** The success notice above the list (`role="status"`): the dialog has closed, the list is read again and the row is gone. */
export const deletedTitle = (name: string): string => `Checkpoint "${name}" deleted.`;
export const DELETED_LINE =
  'It moved to Deleted checkpoints. It is no longer in the list, and you cannot revert to it until you restore it there. Its record is kept for the audit trail. A new checkpoint cannot use its name while it is there.';

/** The list was out of date and the checkpoint is not there (404): a warning notice, and the list is up to date. */
export const goneTitle = (name: string): string => `Checkpoint "${name}" is no longer in the list.`;
export const GONE_LINE = 'It may already have been deleted in another window. The list is up to date.';

/** The Delete button of a row: the checkpoint's name follows it for a screen reader ("Delete checkpoint Before AY insert"). */
export const DELETE_ROW_LABEL = 'Delete';
export const DELETE_ROW_SR = 'checkpoint';

/** What the Delete button says when the dialog's code did not come (the first-open failure line). */
export const DELETE_DIALOG_FAILED_LINE = 'The delete window did not open. Check your connection and try again.';
