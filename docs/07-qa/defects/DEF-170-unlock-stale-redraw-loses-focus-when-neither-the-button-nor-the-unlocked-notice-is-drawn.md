# DEF-170: Unlock's stale path (409 or no answer) can leave keyboard focus on the page body, because it targets `#review-unlocked-notice` only and that notice is not drawn when an approval is cancelled or the estimate is ignored in another window (WCAG 2.2 SC 2.4.3, Level A; pre-existing on master; the DEF-168 class on the Unlock action; found as QLT-02) (Jira AQP-536, GitHub #928)

> Raised 2026-12-04 by qa-engineer on master's DL-542 (7) request, before master's G8 recommendation.

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.08 (Unlock), AQP-521 / DEF-168 (the same class on Send back). No AC names focus: conformance defect against ux-spec section 8 ("Dialogs: focus in, trapped, returned") and WCAG 2.2 SC 2.4.3 Focus Order (Level A), the same basis as DEF-168 (DL-537 (3)). |
| Severity | **Sev-2 Major, PROVISIONAL (code read, 4 Dec 2026; no browser reading yet).** Basis: test plan section 6 puts "a WCAG 2.2 AA violation on a delivered screen" at Sev-2 (SC 2.4.3 is Level A, inside AA), and the mechanism is the one DEF-168's 409 path showed in nine CI readings (BODY after the redraw, first Tab on the skip link at 360, 768 and 1366 px, DL-537 (1), (3)). "The same evidence must give the same decision" (DL-537 (3)). The narrowness of the path (a second person or window acts while the dialog is open) is weighed in the recommendation, not the grade (DL-537 (3)). **What would lower it:** a CI probe in the form of #924 reading focus inside `main#main` on either path below. It is the one thing that is inferred, not read. |
| Priority | **P2.** A Sev-2 cannot be waived by master (CLAUDE.md section 9 (3), DL-537 (B)): it goes to the delivery lead, who either has it fixed before G8 or accepts it in writing for G8. |
| Type | **Product** (keyboard focus). Pre-existing on `master`, unchanged by #926 (DL-542 (7)). |
| Status | **Open (4 Dec 2026), raised to master and the delivery lead the same day.** |
| Jira / GitHub | Jira AQP-536 (priority High) / GitHub #928. Labels: Jira `ai-delivery`, `aiid-DEF-170`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-2`, `final-review`, `product`; GitHub `bug`, `sev-2`, `ai-delivery`, `final-review`. Relates to AQP-534 / DEF-168 (#923), AQP-521, #926, #927 (QLT-01). |
| Found by / date | reviewer-quality QLT-02 (Info, `docs/06-reviews/AQP-534/combined.md`); reachability and grade by qa-engineer, 2026-12-04 (DL-542 (7)) |
| Build / commit | `master` `7ae8dce1` (the #926 squash). `unlock-button.tsx` lines 60 to 62 and 98 to 103 are as read. |
| Environment | Code read at `origin/master` `7ae8dce1`. No browser run (CLAUDE.md section 9 (5); no local browser). |

## Steps to Reproduce (by code read: every step is a file and line, and the two paths need two people or two windows)
`UnlockButton` without `sendBack` (the Unlock of an Approved or Quoted estimate) sets `leaving.current = true` in `onStale` (lines 98 to 103) and the unmount cleanup (lines 58 to 63) then does `document.getElementById(UNLOCKED_NOTICE_ID)?.focus()`. When that id is not drawn, the call does nothing and focus is left on the page body (the open dialog and the button that held it are removed by the redraw, as in DEF-168).

`#review-unlocked-notice` is drawn only when `unlock !== null && isDraft` (`unlocked-notice.tsx:33`, `estimate-review.tsx` line 230: `unlock` is the latest approval's unlock, and is `null` when that approval was cancelled). The Unlock button is drawn only while `isLocked(status)` (`review-actions.tsx`, the `isLocked ? <UnlockButton> : <ApproveControl>` slot). So the Unlock button goes and the notice is absent on these two paths, both reachable:

1. **Approval cancelled in another window.** A Lead opens Unlock on an Approved estimate. An Admin cancels the approval (`cancel-approval-service.ts`: APPROVED goes to DRAFT; the cancel is stored). The Lead presses Unlock in the dialog. The server refuses (`ESTIMATE_NOT_APPROVED`, 409, `unlock-service.ts` line 77). `unlock-dialog.tsx` lines 96 to 101 shows the refusal and calls `onStale()`. The page is drawn again as a Draft with the approval cancelled: the slot now holds `ApproveControl`, so `UnlockButton` unmounts, and `UnlockedNotice` gets `unlock = null` (`estimate-review.tsx` line 230), so no `#review-unlocked-notice`. Focus is on BODY.
2. **Estimate ignored in another window.** A Lead opens Unlock on an Approved estimate (`ignoreOffer` allows Ignore on Approved, `review-actions.tsx` line 109). Another Lead or the Admin ignores it. The Lead presses Unlock. The state machine refuses every event but RESTORE on an ignored estimate (`ESTIMATE_IGNORED`, 409, `state-machine.ts` lines 232 to 247). `onStale()` as above. The redraw draws no action bar while ignored (`estimate-review.tsx`, `isIgnored ? null : <ReviewActions>`), so the Unlock button unmounts, and the unlocked notice is not drawn (the approval stands, so `unlock` is `null`). `#review-ignored-notice` is drawn but is not in Unlock's lookup. Focus is on BODY.
3. (Also reaches it, with two outside events.) Unlocked in another window and then prepared again: a Prepared estimate draws neither the Unlock button nor the unlocked notice (`isDraft` is false).

The reached-by-design cases are fine: an estimate unlocked in another window and still a Draft has the notice (`unlock.spec.ts` line 256 asserts the notice), and a Quoted estimate keeps its Unlock button (`isLocked` includes QUOTED), so nothing unmounts.

### Expected Result
Focus returns to a defined place on the redrawn page, inside `main#main`, that says what is true now (the same rule as ux-spec SCR-06 "Send back to Engineer", Focus bullet: Ignored, Quoted, Approved, "total is cleared", Unlocked, in that order, else the page heading, never the page body).

### Actual Result (by code read)
`getElementById('review-unlocked-notice')` returns `null`, `?.focus()` is skipped, and `document.activeElement` is BODY. The first Tab then goes to the skip link ("Skip to main content"), the same reading as DEF-168's 409 path. Nothing is lost, every action stays reachable, mouse and touch are not affected, and no price or data effect.

## Suspected Area
`src/components/features/estimate-unlock/unlock-button.tsx` lines 60 to 62 (the cleanup's Unlock branch). Not touched by #926 on purpose (DL-537 (4): "no change to unlock behaviour"; the reviewer's optional item 5 was not taken).

**A fix, for the developer to scope (not a ruling):** keep the Unlock behaviour where the notice exists and reuse the lookup from #926 only as the fallback, for example `(document.getElementById(UNLOCKED_NOTICE_ID) ?? sendBackFocusTarget())?.focus()`. Bytes are unmeasured and the page is 69 B under the 194,100 B ceiling of DL-541 (194,031 B on run 47294944061), so it is read against the ceiling before any push (DL-468 (2)); a trim is a decision for master and the delivery lead. Tests: two E2E cases beside `unlock.spec.ts:256` (Admin cancels, and ignored, while the dialog is open), each asserting focus on `#review-approved-notice`-class targets by id and the first Tab inside `main#main`; a unit case that `sendBackFocusTarget` is the fallback only when the unlocked notice is absent.

## What master and the delivery lead decide (CLAUDE.md section 9 (3), DL-537 (B))
This is a Sev-2: fix before G8 (a `src/` change to the frozen review page after the regression, in the component #926 just changed, with 69 B of byte headroom, a new run of record and a scoped re-read), or written acceptance for G8 (listed at G8 as an open Sev-2 accepted by the delivery lead, with known-issue text for the release notes: "If an estimate is cancelled or ignored elsewhere while the Unlock box is open, keyboard focus returns to the top of the page; press Tab to reach the page again") and a fix in the first update. QA's view of the proportion, for the recommendation and not the grade: the same as DEF-168's 409 path, which the delivery lead chose to fix (DL-538); the two paths here need an Admin's cancel or an Ignore while a Lead has the Unlock box open, which is no rarer than DEF-168's concurrent approval. Whether a CI probe is run first is master's call: it would turn "provisional" into "confirmed" at the cost of a run.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Found as QLT-02 (Info) in the combined review of #926 | reviewer-quality | 2026-12-04 | `docs/06-reviews/AQP-534/combined.md` |
| Reachability and grade: two reachable paths, Sev-2 provisional by code read | qa-engineer | 2026-12-04 | this record |
| Master's grading, probe (if any), delivery lead's choice | master / delivery lead | | |
| Fixed | developer | | |
| Verified | qa-engineer | | |
