/**
 * The words of SCR-21 "Checkpoints and versions" (STORY-08.06; UX spec SCR-21 and its mock-up), in one place. The sentences the server decides (a name that is taken or missing, a wrong password, a block, a version that
 * moved on, a target that cannot be used) are the server's and are shown as they come; what is here is the screen's own: its title, its labels, its states and the revert dialog's text. A version number or a name is
 * never typed here: it is passed in. The words marked proposed in the story are the ux-expert's to rule on at the end review.
 */

export const CHECKPOINTS_TITLE = 'Checkpoints and versions';
/** The browser tab's title is shorter than the page's heading, as the mock-up's `<title>` is (DEF-250). */
export const CHECKPOINTS_META_TITLE = 'Checkpoints';
export const CHECKPOINTS_META_DESCRIPTION = 'Save named checkpoints of the configuration and master data, revert to one, delete one, and restore or delete permanently from Deleted checkpoints.';
export const CHECKPOINTS_DESCRIPTION = 'Save the configuration (fields and formulas) and the master data under a name, and go back to them later. Checkpoints never touch estimate data.';

/** The current version card. */
export const CURRENT_TITLE = 'Current configuration';
export const CURRENT_LOADING_LABEL = 'Loading the current configuration';
export const SEED_SAVED_BY = 'Original configuration';

/** `3 estimates` / `1 estimate`: the count of estimates whose current calculation was worked out with the current version. */
export const estimatesInUseLine = (count: number): string => (count === 1 ? '1 estimate' : `${String(count)} estimates`);

/** The save form. */
export const SAVE_LABEL = 'Save as a checkpoint';
export const SAVE_PLACEHOLDER = 'Name, for example Before AY insert';
export const SAVE_HINT = 'A checkpoint saves the configuration and the master data as they are now. It never changes an estimate.';
export const SAVE_BUTTON = 'Save checkpoint';
export const SAVING_BUTTON = 'Saving';
export const savedNotice = (name: string): string => `Checkpoint "${name}" saved.`;
export const SAVED_TITLE = 'Saved';

/**
 * The one help line and the same-state warning (CR-03, AQP-670; UX spec SCR-21 "Same-state warning", ADR-022 Addendum 1 point 7). The help line says what makes a version and that a checkpoint also holds the master data. The
 * warning is shown after the portal answers Save with 409 `CHECKPOINT_SAME_STATE`, which names the checkpoint that holds the state already (`sameAs`); the words say "are the same as", never "have not changed since", because
 * the state may have changed and come back. `name` is the checkpoint's name as listed, in straight double quotes and never shortened.
 */
export const VERSION_HELP =
  "A new version is made only when a formula is changed, a field is added or deleted, or you revert. A checkpoint also holds the master data: process rates, materials, exchange rates, the Treatment / Color list and each customer's own rates. A change to master data does not make a new version.";
export const SAME_STATE_TITLE = 'This state already has a checkpoint.';
export const sameStateSentence = (earlierName: string, newName: string): string =>
  `The fields, formulas and master data are the same as in checkpoint "${earlierName}". Save "${newName}" anyway?`;
export const SAVE_ANYWAY = 'Save anyway';
export const DO_NOT_SAVE = 'Do not save';
/** A refused name: the notice above the form (ux-spec 0.87, states Name missing, Name already used and Name in Deleted checkpoints) and the link of the last. The sentence under the field is the server's. */
export const CHOOSE_ANOTHER_NAME = 'Choose a different name.';
export const NOTHING_SAVED = 'Nothing was saved.';
export const DELETED_CHECKPOINTS_LINK = 'Open Deleted checkpoints';
export const SAVE_UNCONFIRMED_TITLE = 'The portal did not answer.';
export const SAVE_UNCONFIRMED = 'It is not known whether the checkpoint was saved. Look at the list before you try again.';

/** The list. */
export const LIST_TITLE = 'Saved checkpoints';
export const TABLE_CAPTION = 'Saved checkpoints';
export const TABLE_REGION_LABEL = 'Saved checkpoints, scrollable';
export const CARDS_LABEL = 'Saved checkpoints';
export const LOADING_LABEL = 'Loading checkpoints';
export const EMPTY_TITLE = 'No checkpoints yet';
export const EMPTY_DESCRIPTION = 'Save one before you change formulas or master data, so you can go back.';
export const LEGEND_CURRENT = 'means the configuration and the master data are the same as now.';
export const LEGEND_AUTOMATIC = 'means the portal saved it just before a revert, so that the revert can be undone.';
export const LEGEND_KEPT = 'The original configuration is always kept.';
export const ERROR_TITLE = 'We could not load the checkpoints';
export const ERROR_RETRY = 'Try again';
export const CURRENT_VERSION_TAG = 'Current';
export const AUTOMATIC_TAG = 'Automatic';
export const ALWAYS_KEPT_TAG = 'Always kept';
export const ALWAYS_KEPT_TITLE = 'The original configuration is always kept';
export const SEED_MADE = 'Made when the portal was installed';
export const REVERT_ROW_LABEL = 'Revert';

/** A dialog whose code did not arrive. The words of the revert dialog and of the notice after a revert are `revert-texts.ts` (CR-03, AQP-674). */
export const DIALOG_FAILED_LINE = 'The revert window did not open. Check your connection and try again.';
