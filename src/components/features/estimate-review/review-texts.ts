/**
 * The words of SCR-06 "Estimate review" (STORY-06.02; UX spec SCR-06 "Content", "States", UX-02, UX-26, UX-53). They are written here, in the one place the review is built from, and never in
 * `estimate-texts.ts`, which the Engineer's first load carries whole: nothing in this folder reaches an Engineer (NFR-002; `tests/unit/estimate-review-architecture.test.ts`). A letter in a
 * sentence (BL, BG, H) is always a parameter, taken from the configuration version the figures belong to (FR-021, UX-26), never typed.
 */

import type { EstimateStatus } from '@/lib/estimate/state-machine';

/** What the customer's name field says on an estimate that has none (made before CR-01 item 6): the Change customer action sits beside it. */
export const REVIEW_NO_CUSTOMER = 'Not set';

/** The three tiles: the plain name, and the letter tag and file cell beside it (CR-02 item 5: the middle tile is the total Tool Cost, which has no column of its own). */
export const TILES_LABEL = 'Totals';
export const BL_NAME = 'Total Unit Production Price';
export const TOOL_COST_NAME = 'Tool Cost';
export const BO_NAME = 'Approved Quote Price';
export const fileCell = (letter: string): string => `File cell ${letter}2`;

/** What a tile or a row shows when it has no figure to show. */
export const NOT_CALCULATED = 'Not calculated';
export const CLEARED = 'Cleared';
/** The word where a figure cannot be worked out (a `null`, never a real 0): a total, or a row's figure (UX ruling of 20 Dec 2026, 12.1). The same text is `NOT_AVAILABLE` of the cost details' texts, which may not import this file. */
export const NOT_AVAILABLE = 'Not available';
export const APPROVED_NOT_SET = 'Not set yet';
export const APPROVED_NOT_SET_HINT = 'You set it when you approve.';
export const APPROVED_NOT_SET_CLEARED_HINT = 'You set it when you approve, after Recalculate.';
export const TOOL_COST_CLEARED_HINT = 'Cleared with the total.';
/** The line under BL while the figures are cleared (ux-spec v0.29, "BL tile line when cleared", final words from STORY-06.04). */
export const BL_CLEARED_HINT = 'An input changed, so every calculated figure is cleared. Press Recalculate to see them again.';

/**
 * The notices of the two states without a figure (SCR-06 "Not calculated" and "Total cleared"); both are live regions (`role="status"`). The words are the final ones of ux-spec v0.29 "SCR-06 interim and final words"
 * (STORY-06.04 AC-10): the button they name now works, so they say so. The not-calculated notice is exactly two sentences (the 0.28 third sentence is withdrawn: the two disabled buttons say it in their reasons).
 */
export const NOT_CALCULATED_NOTICE = 'The Engineer has not calculated this estimate yet. Press Calculate to see costs.';
export const CLEARED_NOTICE_TITLE = 'The total is cleared because an input changed.';
export const CLEARED_NOTICE_BODY =
  'Every calculated figure, on every row, is cleared with it. They show again after you press Recalculate. Until then Approve and lock and the Excel download stay off.';

/** The parts tree (UX-53, UX-29). */
export const TREE_TITLE = 'Parts tree';
export const COUNT_HIDDEN_LABEL = 'Count for the whole order';
export const COUNT_UNIT = 'nos';
export const TREE_CLEARED_LINE = 'Every calculated figure is cleared because an input changed. Press Recalculate to see them again.';
export const TREE_EMPTY = 'No parts yet.';
/** Under the figure sentence at the foot of the tree card while nothing is calculated (ux-spec 0.41, "Figure sentence: ruled", DEF-174). */
export const TREE_NOT_CALCULATED_LINE = 'No figures yet. They appear after Calculate.';
/** The link on each row to SCR-07 (STORY-06.03): its words, with the row named for a screen reader beside it. */
export const COST_DETAILS_LINK = 'View cost details';
export const treeLegend = (unitPriceLetter: string, countName: string): string =>
  `Each figure is that row's own ${unitPriceLetter}. The count for the whole order (${countName}) is shown beside it and is already included. The estimate total adds every row's ${unitPriceLetter}.`;
export const COUNT_FIELD_NAME = 'QTY per Assy';
/** The words a screen reader hears at the end of a figured row's link name while nothing is calculated (ux ruling of 20 Dec 2026, N-4; nothing is drawn in the figure's place). */
export const NO_FIGURE_YET = 'No figure yet';

/** "How the total is built" (AC-3, UX-02). */
export const BUILD_TITLE = 'How the total is built';
/** The words on the line of the collapsible section, one for each state (AQP-468, DEF-112; ux-expert ruling 2026-11-28): "Show" while it is closed, "Hide" while it is open. */
export const BUILD_SHOW = 'Show';
export const BUILD_HIDE = 'Hide';
/** The explanation at the top of the section (the mock-up's paragraph, up to the worked example), with the column letters of the calculation. */
export const buildExplanation = (countName: string, countLetter: string, unitPriceLetter: string): string =>
  `The Engineer types the count for the whole order on every row (${countName}, column ${countLetter}). Each row's cost (column ${unitPriceLetter}) already includes its own count, so the total is the ${unitPriceLetter} of every row added together. Nothing is multiplied by the rows above.`;
export const BUILD_REGION_LABEL = 'How the total is built, scrollable';
export const BUILD_CAPTION = 'One line for each row, with its count and its own figure, ending with the total';
export const BUILD_HEAD_SL_NO = 'Sl. No';
export const BUILD_HEAD_PART = 'Part';
export const BUILD_TOTAL_LABEL = (unitPriceLetter: string): string => `Total (the sum of the ${unitPriceLetter} column)`;
export const BUILD_EXAMPLE =
  'Worked example: if one lid costs 1, one pipe costs 1 and the frame row holds nothing, the total is 24 + 6 + 0 = 30.';
export const ROUNDING_SENTENCE =
  'Figures are shown to 2 decimals. Totals add the unrounded values and round once, so adding the shown figures by hand can differ by a few hundredths.';

/** The bar (AC-6). The first reason of each button is its words for `aria-describedby`. */
export const ACTIONS_LABEL = 'Actions';
export const CALCULATE_LABEL = 'Calculate';
export const RECALCULATE_LABEL = 'Recalculate';
export const APPROVE_LABEL = 'Approve and lock';
export const DOWNLOAD_LABEL = 'Download .xlsx';
/** What the control says while a press is under way (a polite live line, read by a screen reader), and when no usable answer came (STORY-06.04; UX spec SCR-06 "Loading" and "Error"). */
export const CALCULATING_LINE = 'Calculating. This takes a moment.';
/** The Error row of SCR-06 (ux-spec 0.30, DL-844 (6)). The press is a write, so it never says "Nothing was changed" (section 6.0). */
export const CALCULATE_FAILED = 'We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to.';
export const APPROVE_NOT_CALCULATED_REASON = 'Calculate first. Approving is available once the figures have been calculated.';
export const APPROVE_CLEARED_REASON = 'Recalculate first. Approving is available once the figures have been calculated again.';
/** A Draft with current figures (an estimate that was unlocked, STORY-06.08): the third of the reasons Approve and lock is off, ruled in ux-spec v0.31 (SCR-06, SCR-08 and SCR-16 words, ruling 3). The way on is Recalculate. */
export const APPROVE_DRAFT_REASON = 'Recalculate first. Approving is available once this Draft has been calculated again.';
/** The line under the button when the dialog's code did not arrive (the shared first-open failure line; the wording follows "The parts tree did not open." of SCR-05, assumption A-4 of STORY-06.06). */
export const APPROVE_FIRST_OPEN_FAILED = 'The approval window did not open. Check your connection and try again.';
/** Unlock replaces Approve once an estimate is approved (STORY-06.06 AC-5); it opens the dialog of SCR-09 (STORY-06.08). */
export const UNLOCK_LABEL = 'Unlock';
/** The line under the button when the dialog's code did not arrive (the shared first-open failure line, as the approval window's; assumption of STORY-06.08). */
export const UNLOCK_FIRST_OPEN_FAILED = 'The unlock window did not open. Check your connection and try again.';

/** Send back to Engineer (CR-02 AQP-521, DL-523): beside Approve on a Prepared estimate; it opens a dialog fetched on the first press, the unlock's code with the send-back's words. */
export const SEND_BACK_LABEL = 'Send back to Engineer';
export const SEND_BACK_FIRST_OPEN_FAILED = 'The send back window did not open. Check your connection and try again.';

/**
 * Mark as quoted (CR-01 item 7C, AQP-400; UX spec SCR-06 "Mark as quoted" and "Quoted"). The primary button of a Lead and an Admin beside Unlock on an approved estimate opens the dialog of `estimate-quote` (fetched on the
 * first press); once marked, the Quoted notice replaces the Approved one: who and when (IST), to whom the quote was sent, and that this is the last status. There is no wording for an undo: the way back is Unlock (A-CR01-3).
 */
export const MARK_QUOTED_LABEL = 'Mark as quoted';
export const MARK_QUOTED_FIRST_OPEN_FAILED = 'The mark as quoted window did not open. Check your connection and try again.';

/** The buttons of Ignore and Restore on SCR-06 (CR-01 item 7D, AQP-401; the ux-expert's comment 12944): the same words as the dialogs' own buttons. The lines say what to do when a dialog's code did not come. */
export const IGNORE_LABEL = 'Ignore RFQ';
export const IGNORE_FIRST_OPEN_FAILED = 'The ignore window did not open. Check your connection and try again.';
export const RESTORE_LABEL = 'Restore RFQ';
export const RESTORE_FIRST_OPEN_FAILED = 'The restore window did not open. Check your connection and try again.';
export const quotedNoticeTitle = (time: string, name: string): string => `Quoted on ${time} by ${name}.`;
export const QUOTED_NOTICE_TITLE_PLAIN = 'Quoted.';
export const quotedNoticeBody = (customerName: string | null): string =>
  `The quote was sent to ${customerName ?? 'the customer'}. This is the last status; the estimate stays locked at the approved figures.`;

/**
 * The Approved state of SCR-06 (STORY-06.06 AC-5; UX spec SCR-06 "Approved (Lead)" and the G3 screen): the notice with the approver and the time, and the two sentences the spec gives for what approval means.
 * `time` is written in IST (`formatIst`). A notice for an approved estimate with no approvals row (data made before approvals existed) says only that it is approved and locked.
 */
export const approvedNoticeTitle = (time: string, name: string): string => `Approved and locked on ${time} by ${name}.`;
export const APPROVED_NOTICE_TITLE_PLAIN = 'Approved and locked.';
export const APPROVED_NOTICE_BODY = 'Locked. Values stay as approved even if rates change later. Only the Admin can cancel an approval.';
/** The line under BO once approved: "Approved by Kiran Bose, 05/11/2026, 11:20 IST." (the tile adds "File cell BO2." itself). */
export const approvedByLine = (name: string, time: string): string => `Approved by ${name}, ${time}.`;
/**
 * The two lines BO adds for a price that differs from the calculated total (STORY-06.07 AC-3; UX spec SCR-06 "Content"): "₹ 29.99 lower than the calculated total (₹ 12,629.99)." and then "Reason given: …", or
 * "No reason given." when the Lead left it empty (UX-31). `amount` and `calculatedTotal` are figures already written as rupees ("₹ 29.99"), so this file stays free of imports; the sentence is written once
 * here, and the figures come from the approval row.
 */
export const overrideLine = (direction: 'lower' | 'higher', amount: string, calculatedTotal: string): string => `${amount} ${direction} than the calculated total (${calculatedTotal}).`;
export const reasonGivenLine = (reason: string): string => `Reason given: ${reason}`;
export const NO_REASON_GIVEN = 'No reason given.';

/**
 * An estimate that was unlocked (STORY-06.08 AC-3, AC-12; UX spec SCR-06 "Draft after unlock", UX-59, the SCR-09 mock-up): BO is the price approved earlier, labelled so, until a new approval replaces it. It is the approvals row's
 * price whatever the state of the figures, so clearing them never changes it.
 */
export const APPROVED_EARLIER_LABEL = 'Approved earlier';
export const APPROVED_EARLIER_STAYS = 'It stays until a new approval replaces it.';

/**
 * The notice of an unlocked Draft (STORY-06.08 AC-3; UX spec SCR-06 states "Draft after unlock" and "Unlocked and changed"): who, when and why, what the figures are, the price approved earlier, and whose queue the task is back in.
 * `time` is written in IST (`formatIst`). The words of the figures follow the state: current (nothing changed since), or cleared (an input has changed since). The reason is the Lead's own text.
 */
export const unlockedNoticeTitle = (time: string, name: string): string => `Unlocked on ${time} by ${name}.`;
export const unlockedReasonLine = (reason: string): string => `Reason: ${reason}`;
export const UNLOCKED_FIGURES_CURRENT = 'The figures below are still the ones from the approval. As soon as you change an input every calculated figure is cleared. Recalculate to bring them up to date.';
export const UNLOCKED_FIGURES_CLEARED = 'An input has changed since, so every calculated figure is cleared. Recalculate to bring them up to date.';
export const UNLOCKED_PRICE_STAYS = 'The price approved earlier stays until a new approval replaces it.';
export const unlockedQueueLine = (engineerName: string): string => `The task is back in ${engineerName}'s Open queue.`;
/**
 * Cancel approval (STORY-06.12; UX spec SCR-06 "Approved (Admin)", "Approval cancelled (Admin)" and "(Lead)", "Cancel approval on a Draft or Prepared estimate"). The danger button of the Admin opens the dialog of
 * `estimate-cancel` (fetched on the first press); a Lead sees no button and the line that says who can.
 */
export const CANCEL_APPROVAL_LABEL = 'Cancel approval';
export const CANCEL_FIRST_OPEN_FAILED = 'The cancel window did not open. Check your connection and try again.';
export const ONLY_ADMIN_CANCELS = 'Only the Admin can cancel an approval.';
/** BO's label once the approval was cancelled, in place of "Approved earlier": the price stays on screen until the Admin removes it (STORY-06.13) or a new approval replaces it. */
export const APPROVAL_CANCELLED_LABEL = 'Approval cancelled';
export const cancelledNoticeTitle = (time: string, name: string): string => `Approval cancelled on ${time} by ${name}.`;
export const cancelledReasonLine = (reason: string): string => `Reason: ${reason}`;
export const CANCELLED_PRICE_STAYS = 'The price stays on screen, marked "Approval cancelled", and is not in the Excel file.';
export const CANCELLED_ONLY_ADMIN_REMOVES = 'Only the Admin can remove it.';

/**
 * The sentence about the estimate in the notice of a cancelled approval (ux-spec v0.31): an approved estimate that was cancelled went to Draft ("The estimate is a Draft and the task is back in ... Open queue."); a Draft or a
 * Prepared estimate whose approval was kept through an unlock **stays** as it was ("The estimate stays a Draft and its task does not change."). The sentence is said only while it is true: after a Recalculate the
 * first one would be false for a Prepared estimate and is left out (an assumption of STORY-06.12, listed in the pull request).
 */
export function cancelledStatusLine(status: EstimateStatus, wasUnlocked: boolean, engineerName: string): string | null {
  if (status === 'DRAFT') return wasUnlocked ? 'The estimate stays a Draft and its task does not change.' : `The estimate is a Draft and the task is back in ${engineerName}'s Open queue.`;
  if (status === 'PREPARED' && wasUnlocked) return 'The estimate stays Prepared and its task does not change.';
  return null;
}
/**
 * Remove price (STORY-06.13; UX spec SCR-06 "Remove price (Admin)" and "Price removed"). The danger button of the Admin, beside the cancelled BO, opens the dialog of `estimate-remove-price` (fetched on the first press);
 * a Lead sees no button and "Only the Admin can remove it" in the cancelled notice. Once the price is removed, BO reads "Not set yet" and this notice says who removed it and when (IST), in the words of the spec.
 */
export const REMOVE_PRICE_LABEL = 'Remove price';
export const REMOVE_PRICE_FIRST_OPEN_FAILED = 'The remove price window did not open. Check your connection and try again.';
export const priceRemovedNoticeTitle = (time: string, name: string): string => `The approved price was removed on ${time} by ${name}.`;
export const PRICE_REMOVED_AUDIT_KEEPS = 'The audit log keeps it.';
export const PRICE_REMOVED_APPROVE_AGAIN = 'Approve again, after a Recalculate, to set a price.';
export const DOWNLOAD_NOT_CALCULATED_REASON ='Calculate or Recalculate first. There is no file until a calculation is current.';
export const calculatedLine = (at: string, configurationNumber: number): string => `Calculated ${at} · configuration version ${configurationNumber}`;

/**
 * The block of one row's inputs under the tiles (AQP-488, DEF-131; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 3.5 for the read-only words, 4.2 for the edit words). The words of its one notice by the estimate's
 * status and the state of its figures, the Ignored layer first (it wins over the status everywhere on this page). A Draft or a Prepared estimate that is not ignored can be corrected by a Lead or an Admin
 * (`canEditInputs`), so its notice says so; Approved, Quoted and ignored ones are read-only and say what to do to change an input.
 */
export const INPUTS_NOTICE_EDIT = 'You can correct inputs.';
export const INPUTS_NOTICE_EDIT_CURRENT = ' Any change clears every calculated figure; press Recalculate to see them again.';
export const INPUTS_NOTICE_EDIT_CLEARED = ' Every calculated figure is already cleared; press Recalculate when you have finished.';
/** A Draft may still be worked on by its Engineer. */
export const INPUTS_NOTICE_EDIT_DRAFT = ' The Engineer can change this estimate too.';
export const INPUTS_NOTICE_APPROVED = 'Read-only while approved. Unlock the estimate to change an input or the parts tree.';
export const INPUTS_NOTICE_QUOTED = 'Read-only while quoted. Unlock the estimate to change an input or the parts tree.';
export const INPUTS_NOTICE_IGNORED = 'Read-only while this RFQ is ignored. Restore it to change an input or the parts tree.';
/** The state of the figures the notice depends on: the costs view's own (`current`, `out-of-date` for cleared, `none` for never calculated). */
export type InputsFigures = 'current' | 'out-of-date' | 'none';
export const inputsNotice = (status: EstimateStatus, ignored: boolean, figures: InputsFigures): string => {
  if (ignored) return INPUTS_NOTICE_IGNORED;
  if (status === 'QUOTED') return INPUTS_NOTICE_QUOTED;
  if (status === 'APPROVED') return INPUTS_NOTICE_APPROVED;
  const state = figures === 'current' ? INPUTS_NOTICE_EDIT_CURRENT : figures === 'out-of-date' ? INPUTS_NOTICE_EDIT_CLEARED : '';
  return `${INPUTS_NOTICE_EDIT}${state}${status === 'DRAFT' ? INPUTS_NOTICE_EDIT_DRAFT : ''}`;
};
/** Said once, politely, after a row is chosen (RO-2); an editable block does not say "Read-only". */
export const showingInputs = (slNo: string, name: string, editable = false): string => `Showing the inputs of ${slNo} ${name}.${editable ? '' : ' Read-only.'}`;
/**
 * The words of the parts tree the Lead and the Admin edit (DEF-131 stage 2T; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7 (d)): the one polite status once the figures go from current to cleared by a change to the
 * parts; the reason the tree's buttons wait while Recalculate runs; and what is said when the open row was removed by someone else and the block shows another row.
 */
export const TREE_CLEARED_STATUS = 'The parts changed. Every calculated figure is cleared. Press Recalculate to see them again.';
export const TREE_CALCULATING = 'Calculating. This takes a moment.';
export const removedElsewhereLine = (slNo: string, shownSlNo: string): string => `${slNo} was removed by someone else. Showing ${shownSlNo}.`;
/** The row line under the form's title (3.3): the row's own figure and its count, the only Lead-only output beside the inputs. */
export const ROW_LINE_PREFIX = 'This row:';
export const rowLineFigures = (price: string, priceLetter: string, usd: string, eur: string): string => `${price} (${priceLetter}) · $ ${usd} · € ${eur}`;
export const rowLineCount = (count: string): string => `count ${count} ${COUNT_UNIT}`;
