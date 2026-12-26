import type { DialogState } from '@/lib/config/revert-dialog-model';
import type { ListCounts, RevertEstimateCounts, RevertMasterCounts } from '@/lib/config/revert-preview-client';

/**
 * The words of the revert dialog and of the notice after a revert (CR-03, AQP-674 C3-5; ux-spec 0.88 SCR-21 items 3 and 4), in one place. The sentences the server decides (a wrong password, a block, a refusal of a target that
 * cannot be used) are the server's and are shown as they come; what is here is the screen's own. A name, a version number and a count are never typed here: they are passed in. **No rate, price, formula, estimate name or
 * figure has a place in any sentence** (NFR-002): the sentences hold names of lists, numbers of estimates and versions, and the names of master rows the server sends in a refusal. Every sentence is true in every case it can
 * appear in (ux-spec 0.88 item 14): for example "Nothing to revert" says what the revert does, not how two states compare.
 */

/** The dialog's title: the name of the checkpoint, or, for the automatic checkpoint of an undo before the check has answered with its name, the plain words. */
export const revertTitle = (name: string | null): string => (name === null ? 'Revert to the automatic checkpoint?' : `Revert to "${name}"?`);
export const refusedTitle = (name: string | null): string => (name === null ? 'Cannot revert yet' : `Cannot revert to "${name}" yet`);
export const NOTHING_TITLE = 'Nothing to revert';
export const UNDO_DELETED_TITLE = 'This undo point was deleted';

/** The buttons. */
export const KEEP_LABEL = 'Keep the current state';
export const BACK_TO_LIST = 'Back to the list';
export const TRY_AGAIN = 'Try again';
export const CLOSE_LABEL = 'Close';
export const REVERT_LABEL = 'Revert';
export const REVERTING_LABEL = 'Reverting';
export const OPEN_DELETED = 'Open Deleted checkpoints';

/** Checking, and the failed check. The check only reads: "nothing was changed" is certain, and the password was not asked for. */
export const CHECKING_LINE = 'Checking what this revert would change. This check does not change anything.';
export const CHECK_DONE_LINE = 'The check is done. What this revert changes is below.';
export const CHECK_DONE_NOTHING_LINE = 'The check is done. Nothing to revert.';
export const CHECK_DONE_REFUSED_LINE = 'The check is done. Cannot revert yet. The points to fix are below.';
/** The line of a refusal that came after the password (the delivery lead's words, 2026-12-25). */
export const LATE_REFUSED_DONE_LINE = 'The revert has not started. The points to fix are below.';

/**
 * The polite line that tells a screen reader how the check ended (the delivery lead's words, 2026-12-24; the region is on the page, empty, from the first render). It is chosen from the state of the check and
 * not from the phase of the password, so it is the same through saving, a wrong password and a lockout and is announced once; a new check (Try again, or the dialog opened again) announces it again. The one change after a press of Revert is a refusal that names its points (`afterPassword`), which says its own line and does not speak of the check.
 */
export function checkDoneLine(state: DialogState, afterPassword: boolean): string {
  if (state === 'ready') return CHECK_DONE_LINE;
  if (state === 'nothing-to-revert') return CHECK_DONE_NOTHING_LINE;
  if (state === 'refused') return afterPassword ? LATE_REFUSED_DONE_LINE : CHECK_DONE_REFUSED_LINE;
  return '';
}
export const CHECK_FAILED_TITLE = 'We could not check what this revert would change.';
export const CHECK_FAILED_LINE = 'The portal is busy or did not answer. This was only a check: nothing was changed, and your password was not asked for. Try again.';

/** The revert's own 409 `REVERT_BASE_CHANGED` (replaces the 0.84 sentence, which must not be built). */
export const CHANGED_TITLE = 'Something changed since you opened this.';
export const CHANGED_LINE = 'Close this window and open Revert again to see the new counts. Nothing was changed.';

/** Nothing to revert. For a checkpoint that holds master data the words say what the revert does (item 14); for a configuration only checkpoint they speak of fields and formulas alone. */
export const NOTHING_LEAD = 'Nothing to revert.';
export const NOTHING_MASTERS = 'A revert to this checkpoint would change nothing.';
export const nothingConfigurationOnly = (name: string): string =>
  `The fields and formulas of "${name}" are the same as they are now. This checkpoint holds the configuration only, so there is no master data to restore either.`;

/** The undo point that was deleted (404 at the preview of the undo). True whether it is in Deleted checkpoints or was deleted permanently. */
export const UNDO_DELETED_ALERT = 'The checkpoint that would undo this revert was deleted.';
export const UNDO_DELETED_LINE =
  'This revert cannot be undone from here. If the checkpoint is in Deleted checkpoints, restore it there first, then revert to it. If it was deleted permanently, it can no longer be restored in the portal. Nothing was changed, and your password was not asked for.';

/** A checkpoint that holds master data. */
export const LEAD_FULL = 'The fields and formulas and the master data go back to the way they were when this checkpoint was saved. It is done in one step: either all of it changes, or none of it.';
export const LEAD_MASTERS_ONLY =
  'The master data goes back to the way it was when this checkpoint was saved. The fields and formulas are the same as they are now, so they do not change. It is done in one step: either all of it changes, or none of it.';
export const CHANGES_LABEL = 'What changes';
export const UNCHANGED_LABEL = 'What does not change';
export const copiedLine = (copiedFrom: number, newVersion: number): string => `Fields and formulas: version ${String(copiedFrom)} is copied as a new version ${String(newVersion)}.`;
export const noConfigurationChangeLine = (version: number): string => `Fields and formulas: no change. The configuration stays at version ${String(version)}, and no new version is made.`;
export const MASTER_COUNTS_LINE = 'Master data, as counts. No value is shown here.';
export const COUNTS_CAPTION = 'Master data this revert changes, counts only';
/** The name of the region that scrolls the counts table sideways (SCR-21 mock-up). */
export const COUNTS_REGION_LABEL = `${COUNTS_CAPTION}, scrollable`;
export const COUNTS_HEADINGS = { list: 'Master list', changed: 'Changed', added: 'Added', removed: 'Removed' } as const;
export const NOT_TOUCHED_LINE = 'Estimates, approvals and the audit log are not touched. Nothing is recalculated.';
export const NOT_PART_LINE = 'Customer names and contact details, and the mail settings, are not part of a checkpoint and stay as they are.';
export const UNDO_HEADING = 'Undo';
export const UNDO_LINE = 'Before it changes anything, the portal saves the current state as an automatic checkpoint. Revert to that one to undo this revert.';

/** A checkpoint that holds the fields and formulas only (the one "Configuration only" note). It says what the checkpoint holds, not when it was saved. */
export const CONFIG_ONLY_TITLE = 'Configuration only: master data is not changed.';
export const CONFIG_ONLY_LINE = 'This checkpoint holds the fields and formulas only. Only the fields and formulas go back; the rates, materials and lists stay as they are now.';
export const CONFIG_ONLY_NOT_TOUCHED = 'Estimates are not touched. Approved estimates keep the layout and values they were approved with.';
export const CONFIG_ONLY_DRAFTS = 'A draft estimate uses the reverted layout from its next calculation.';

/** The five lists, in the order of the preview. */
export const LIST_LABELS: ReadonlyArray<readonly [keyof RevertMasterCounts, string]> = [
  ['processRates', 'Process rates'],
  ['customerRates', 'Customer rates'],
  ['materials', 'Materials'],
  ['treatments', 'Treatment / Color list'],
  ['exchangeRates', 'Exchange rates'],
];

const plural = (count: number, one: string, many: string): string => `${String(count)} ${count === 1 ? one : many}`;

/** The Draft and Prepared estimates that use master data that changes, in one sentence (each kind only when above 0), or `null`. The words say "use", not "will use". */
export function openEstimatesLine(estimates: RevertEstimateCounts): string | null {
  const parts = [estimates.draft > 0 ? plural(estimates.draft, 'Draft estimate', 'Draft estimates') : null, estimates.prepared > 0 ? plural(estimates.prepared, 'Prepared estimate', 'Prepared estimates') : null].filter((part) => part !== null);
  if (parts.length === 0) return null;
  const single = estimates.draft + estimates.prepared === 1;
  return `${parts.join(' and ')} ${single ? 'uses' : 'use'} master data that changes. ${single ? 'It keeps its figures' : 'They keep their figures'} until ${single ? 'its' : 'their'} next Calculate, which uses the restored values.`;
}

/** The Approved and Quoted estimates that use a material that is removed (`lockedBlocked` counts both together), or `null`. */
export function lockedEstimatesLine(estimates: RevertEstimateCounts): string | null {
  const count = estimates.lockedBlocked;
  if (count === 0) return null;
  return count === 1
    ? '1 estimate that is Approved or Quoted uses a material that is removed. It keeps its figures, but it cannot be unlocked until that material is back.'
    : `${String(count)} estimates that are Approved or Quoted use a material that is removed. They keep their figures, but they cannot be unlocked until that material is back.`;
}

/** Refusals. The server judges them before it checks the password, so none costs a try. */
export const REFUSED_LEAD = 'The revert has not started, and your password was not asked for. Fix the points below, then try again.';
/** The refusal that came after the password was typed and sent: it was not checked (the delivery lead's words, 2026-12-25). */
export const LATE_REFUSED_LEAD = 'The revert has not started, and your password was not checked. Fix the points below, then try again.';
export const MATERIALS_IN_USE_HEADING = 'A material that this checkpoint does not have is in use';
export const MATERIALS_IN_USE_LINE = 'Open estimates (Draft or Prepared) still use it, so it cannot be removed.';
export const materialInUseRow = (name: string, openEstimates: number): string => `${name}: used by ${plural(openEstimates, 'open estimate', 'open estimates')}`;
export const NAME_COLLISIONS_HEADING = 'A name would be used twice';
export const NAME_COLLISIONS_LINE = 'A name that comes back with this checkpoint is already taken by a row that the checkpoint does not have. Rename or remove the newer row first.';
const COLLISION_KINDS = { 'process-items': 'process rate', materials: 'material', treatments: 'treatment' } as const;
export const nameCollisionRow = (list: keyof typeof COLLISION_KINDS, name: string): string => {
  const kind = COLLISION_KINDS[list];
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)} "${name}": a ${kind} with this name was added since`;
};
export const FIELDS_WITHOUT_RATE_HEADING = "A field reads a rate that the Process master no longer has";
export const FIELDS_WITHOUT_RATE_LINE = "This checkpoint holds the configuration only, so its fields are checked against today's Process master. Adding the rate again does not help, because the portal treats it as a new rate. First revert to a checkpoint saved with master data while the rate still existed, then to this one. The first revert changes the master data too. If neither the list nor Deleted checkpoints has such a checkpoint, this one cannot be reverted to.";
export const fieldWithoutRateRow = (letter: string, label: string): string => `${letter} ${label}`;
export const andMoreLine = (more: number): string => `and ${String(more)} more. Fix these first, then try again to see the rest.`;

/** The password step. */
export const PASSWORD_LABEL = 'Your password';
export const PASSWORD_HINT = 'The password you sign in with. It is asked each time.';
export const REVERT_UNCONFIRMED = 'The portal did not answer, so it is not known whether the revert went through. Look at the current configuration before you try again.';

/** After a revert (the success notice, with the revert's own counts, which can differ from the dialog's estimate counts by a Calculate made in between). */
export const revertedTitle = (name: string, configurationVersion: number, madeVersion: boolean): string =>
  madeVersion ? `Reverted to "${name}". The configuration is now version ${String(configurationVersion)}.` : `Reverted to "${name}". The configuration stays at version ${String(configurationVersion)}.`;
export const MASTERS_RESTORED_LINE = 'Master data restored, as counts:';
export const MASTERS_ONLY_LINE = 'The fields and formulas did not change, so no new version was made. Master data restored, as counts:';
export const countsLine = (label: string, counts: ListCounts): string => `${label}: ${String(counts.changed)} changed, ${String(counts.added)} added, ${String(counts.removed)} removed`;
export const ESTIMATES_UNCHANGED = 'Estimates are unchanged.';

/** The sentences about open and locked estimates in the success notice (each only when its count is above 0). */
export function resultEstimateSentences(estimates: RevertEstimateCounts): ReadonlyArray<string> {
  const open = [estimates.draft > 0 ? plural(estimates.draft, 'Draft estimate', 'Draft estimates') : null, estimates.prepared > 0 ? plural(estimates.prepared, 'Prepared estimate', 'Prepared estimates') : null].filter((part) => part !== null);
  const sentences: string[] = [];
  if (open.length > 0) {
    const single = estimates.draft + estimates.prepared === 1;
    sentences.push(`${open.join(' and ')} ${single ? 'uses' : 'use'} the restored values from ${single ? 'its' : 'their'} next Calculate.`);
  }
  if (estimates.lockedBlocked > 0) {
    sentences.push(
      estimates.lockedBlocked === 1
        ? '1 estimate that is Approved or Quoted cannot be unlocked until the material that was removed is back.'
        : `${String(estimates.lockedBlocked)} estimates that are Approved or Quoted cannot be unlocked until the material that was removed is back.`,
    );
  }
  return sentences;
}

export const UNDO_QUESTION = 'Changed your mind? ';
export const UNDO_LINK = 'Undo this revert';
export const UNDO_AFTER = '. It opens the revert dialog for the automatic checkpoint saved a moment ago.';
/** After a configuration only revert (DEF-242, ux-spec 0.92): its undo checkpoint holds the master data as it was just before, so restoring it brings that back and drops later changes to it. */
export const UNDO_AFTER_CONFIGURATION_ONLY = `${UNDO_AFTER} The undo also restores master data as it was just before this revert, so later changes to it can be lost.`;
