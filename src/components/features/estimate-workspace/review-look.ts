import { QTY_PER_ASSY_HINT } from '@/lib/estimate/quantity-hint';
import type { FormField } from '@/lib/estimates/form-client';

/**
 * What turns the Engineer's part form into the Lead's and the Admin's read-only view (AQP-488, DEF-131 Stage 1; UX ruling `lead-admin-edit-inputs-2026-11-27.md` section 3). One prop on the same form, so there is
 * no second one (UD-1): no intro and no hints, "Not entered" for an empty value, the chosen surface treatments as chips and the Lead's notice in place of "can no longer be changed". Nothing here holds a figure: the
 * row's eyebrow, title and figure line are drawn on the server above the form (ruling 3.6), and the form is labelled by that title.
 */
export interface PartReview {
  /** The words of the one notice of the block (the page's, by status: `review-texts.ts`). */
  readonly notice: string;
  /** What is said once, politely, after a row is chosen: "Showing the inputs of 1.4 Top cover. Read-only." (a text the server wrote). */
  readonly showing: string;
  /** The id of the page's Calculate or Recalculate button, which Enter on the last field moves focus to (ED-6, DEF-167). The page writes it (the review's own id); the Engineer's form has no review look and uses the bar's. */
  readonly calculateId: string;
  /**
   * The page can change the part (a Draft or a Prepared estimate that is not ignored, DEF-174, ux-spec LT-8), though this form cannot save yet: the form that is drawn before the editing island takes its place. It then draws the
   * editing look (the intro, the hints, the treatments' list, no "Not entered"), as the island will, so the swap moves nothing. The island's own form has `editable` and needs no flag. Absent for a read-only page.
   */
  readonly editableLook?: boolean;
  /** The figures are current as the page was drawn (DEF-131 stage 2): a save that changes an input then clears them, and the island asks the page to be drawn again, once. */
  readonly figuresCurrent: boolean;
  /**
   * False when the open row changed without a press on a row of the tree (a row just added, the neighbour after a delete, the first row after one was removed by someone else): the title does not take the focus and the tree
   * does not fold, because the person is working in the tree and its own focus rules say where the focus goes. Absent (true) for the read-only page, where a row is only ever chosen by a press.
   */
  readonly byPress?: boolean;
  /** A save changed the part (DEF-131 stage 2): the island asks the page to be drawn again when that took the figures from current to cleared. Only the Lead's and the Admin's editable form gives one (`ReviewForm`, client code: the server hands none). */
  readonly onWrote?: (() => void) | undefined;
  /** A save was refused because the estimate was approved or taken out of the editable states elsewhere (ED-12): the form turns read-only. Given by `ReviewForm` alone. */
  readonly onLocked?: (() => void) | undefined;
}

/** The review look as the fields see it: what the server handed in, and whether a row was chosen after the page was drawn (the first paint steals no focus and says nothing). */
export type PartReviewState = PartReview & { readonly chosen: boolean };

/**
 * The field as the review look draws it: without its hint, except the QTY per Assy one (it says the count is for the whole order, which the Lead needs to read the figures). The same field object otherwise, so
 * labels, Excel letters, units and the order are the Engineer's.
 */
export const reviewField = (field: FormField): FormField => (field.hint === null || field.hint === QTY_PER_ASSY_HINT ? field : { ...field, hint: null });
