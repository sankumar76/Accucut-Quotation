import { formatIst } from '@/lib/time';

/**
 * The words of the Delete permanently dialog (CR-03, AQP-679; ux-spec SCR-21 11.3), written once so the dialog and the tests say the same sentence. They are in a file of their own, imported only by the dialog, so they
 * travel with the dialog's code and not with the page's first load (NFR-009, ADR-016). The words the page itself shows (the row button's name, the notice after a delete) are `deleted-checkpoints-texts.ts`.
 * It never says "erased everywhere": backup copies made before the delete still hold the checkpoint, and the words say so (ADR-022 Addendum 2 point 2).
 */

export const purgeTitle = (name: string): string => `Delete "${name}" permanently?`;
export const PURGE_LEAD = 'This deletes the checkpoint permanently. It can no longer be restored in the portal.';
export const PURGE_EFFECTS: ReadonlyArray<string> = [
  'The checkpoint is removed from the live database. Backup copies made before now still hold it, and restoring one of those backups brings it back.',
  'Any master-data copy saved with it is erased too, unless another checkpoint, in the list or in Deleted checkpoints, uses the same copy. A shared copy stays until the last checkpoint that uses it is deleted permanently.',
  'The configuration, the master data and every estimate stay as they are.',
  'This is written to the audit log. Earlier entries about the checkpoint stay as they were written.',
];
export const PURGE_EFFECTS_LABEL = 'What deleting permanently does';
export const PURGE_KEEP_LABEL = 'Keep it in Deleted checkpoints';
export const PURGE_LABEL = 'Delete permanently';
export const PURGING_LABEL = 'Deleting';
export const PURGING_STATUS = 'Deleting the checkpoint. Please wait.';
/** The delivery lead's sentence (DL-950), exact: shown above the text when the server says the checkpoint matches the current state. */
export const PURGE_MATCHES_NOTICE = 'This checkpoint matches the current state. After you change anything you cannot go back to it.';
/** The delivery lead's sentence (DL-950), exact, for an automatic "Before revert" checkpoint. The date and time are the row's saved time: `dd/mm/yyyy hh:mm`, no comma and no "IST". */
export const purgeUndoNotice = (savedAt: Date): string => `This checkpoint is the undo for the revert of ${formatIst(savedAt).replace(', ', ' ').replace(/ IST$/, '')}. After you delete it you cannot undo that revert.`;
/** No usable answer came (ux-spec SCR-21 item 7): the line under the page's shared title. */
export const PURGE_NO_ANSWER_LINE = 'It is not known whether the checkpoint was deleted permanently. Look at Deleted checkpoints and the list before you try again.';

