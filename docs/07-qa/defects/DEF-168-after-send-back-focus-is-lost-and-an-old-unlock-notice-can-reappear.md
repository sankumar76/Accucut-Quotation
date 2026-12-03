# DEF-168: After a good Send back (and after the 409 redraw) keyboard focus is lost, because the focus target `#review-unlocked-notice` exists only after an unlock; and, in one edge, the page then shows the OLD unlock notice (Jira AQP-534, GitHub #923)

| Field | Value |
|-------|-------|
| Story / AC | AQP-521 "Send back to Engineer" (CR-02, DL-523; fixes #913 / QLT-G-01 via #915). **No AC names focus** (AQP-521's description and DL-523 (3) have no focus clause; the ux-spec has no Send back entry yet), so this is a conformance defect against the project-wide rule in ux-spec section 8 (Accessibility, Focus): "Dialogs: focus in, trapped, returned", and against the component's own stated promise ("so it is not lost", `unlock-button.tsx` header). Raised by master in **DL-535 (4) and (5)** |
| Severity | **Sev-3 Moderate, PROVISIONAL** (both parts). Part A: nothing is lost and every action stays reachable by Tab, axe passes at three widths, no WCAG 2.2 AA failure is shown yet. **Becomes a provisional Sev-2 the same day if the first Tab press after a good send-back restarts at the top of the page (skip link or top bar): WCAG 2.2 SC 2.4.3 Focus Order, Level A (DL-535 (4) trigger).** Then it goes to master and, because master cannot waive a Sev-2, to the delivery lead. Part B: wrong statement of who did what, no price or data effect (test plan section 6, Sev-3: "wrong wording or state that does not mislead about a price") |
| Priority | P3. Hardening window label kept for the records; **master's DL-535 (4): not marked for a fix before G8 (F6) unless the trigger fires**, accepted in writing for G8, fixed in the first update after G8 |
| Type | **Product** (keyboard focus; Part B: wrong state shown). Part B also needs a ux-expert ruling (see Suspected Area) |
| Status | **New** (filed 2026-12-03; QA read the code at `master` df8e94d9 only, nothing was run. The browser reading that decides the grade is **pending**: see "Pending reading" below and `g8-regression-summary.md` section 13) |
| Jira / GitHub | Jira AQP-534 / GitHub #923. Labels: Jira `ai-delivery`, `aiid-DEF-168`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-3`, `final-review`, `product`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Relates to AQP-521, #913, #915; QLT-G-03 (the "sent back" notice, product-manager and ux-expert, after G8) |
| Found by / date | Master (DL-535 (4), (5), code read); graded and filed by qa-engineer, 2026-12-03 |
| Build / commit | `master` df8e94d9 (`unlock-button.tsx`, `unlocked-notice.tsx`, `estimate-review.tsx` are unchanged since the frozen head e2483eb6; #915 added tests only) |
| Environment | Code reading with `git show origin/master:<path>`. No browser, build or test was run |

## Part A: focus is lost after a send-back

### Steps to Reproduce
1. Read `src/components/features/estimate-unlock/unlock-button.tsx` lines 81 to 95. `onUnlocked` and `onStale` both set `focusAfter.current = UNLOCKED_NOTICE_ID` (`'review-unlocked-notice'`, `unlock-ids.ts:7`). `onCloseAutoFocus` focuses `focusAfter.current`, else the button. The unmount cleanup (lines 49 to 54) focuses `focusAfter.current` if it differs from the button's id.
2. Read `src/components/features/estimate-review/unlocked-notice.tsx` lines 32 to 34 and `estimate-review.tsx` line 230: the element with that id is drawn only when `unlock !== null && isDraft`, and `unlock` is the latest approval's unlock. An estimate that was **never approved** (the ordinary send-back case: Prepared, never approved) has no approval, so the element does not exist.
3. By hand, to confirm (needs a browser, not run): sign in as a Lead, open a Prepared estimate that was never approved, press Send back, type a reason, press Send back in the dialog. Then run `document.activeElement` in the console and press Tab once.

### Expected Result
Focus returns to a place on the redrawn page that the person can carry on from (ux-spec section 8: "returned"), as it does after an unlock, where it goes to the notice.

### Actual Result
(By reading.) The dialog closes and `onCloseAutoFocus` finds no `#review-unlocked-notice`, so it focuses the Send back button. The redraw then removes that button (a Draft has no Send back); the cleanup again finds no target. Focus falls to the document (`document.activeElement` is `body`). The same happens after the 409 redraw as Approved (`onStale` sets the same target; an estimate never unlocked has no such element). Nothing is lost, every action is still reachable by Tab, axe passes at three widths (DL-535 (4)).

### Evidence
The line references above. A search of `tests/` finds no focus assertion after a send-back: `tests/e2e/estimate-send-back.spec.ts` "a good send-back" (lines 169 to 209) reads the badge, tiles, Recalculate, Approve, the stored status and the audit entry, and the Escape case (line 129) reads focus only on the cancel path.

### Pending reading (decides Sev-3 or Sev-2)
Where does the **first Tab** land after a good send-back and after the 409 redraw, at 360, 768 and 1366 px in Chromium? **If it lands on the skip link or the top bar: SC 2.4.3, provisional Sev-2, to master the same day.** If it lands in the action bar or on the control after it: stays Sev-3. QA's expectation, **stated as a hypothesis and not as a result**: Chromium keeps a "sequential focus navigation starting point" where a removed focused element was, so the first Tab is likely to land on the control that follows the removed button. Nobody has read it. The way to read it is `g8-regression-summary.md` section 13: a probe case for CI (recommended), with the exact assertion.

## Part B: the edge "approved, unlocked, prepared again, SENT BACK" shows the old unlock notice (code read, not run)

### Steps to Reproduce (by reading)
1. `approval-repository.ts` `findLatestApproval` (lines 10 to 57) returns the estimate's **latest approval row, whatever the status**, with its `unlock` columns. An unlock only sets the three columns on that row (`markUnlocked`, `unlock-service.ts:150`); nothing clears them later, and the page says "The price approved earlier stays until a new approval replaces it" (`review-texts.ts:143`). A new approval row is written only by Approve.
2. `estimate-review-service.ts` lines 198 to 201 carry that `unlock` into the costs view; `estimate-review.tsx` line 230 passes `unlock={costs.approval === null || costs.approval.cancel !== null ? null : costs.approval.unlock}` and `isDraft={header.status === 'DRAFT'}` to `UnlockedNotice`.
3. `UnlockedNotice` returns null only if `unlock === null || !isDraft` (`unlocked-notice.tsx:33`). Its own header says it is hidden once the estimate is Prepared again ("the sentence about the queue stops being true once the estimate is Prepared again").
4. `sendBack` (`estimate-status-service.ts` `sendBack`) moves PREPARED to DRAFT, bumps the inputs revision and writes an audit entry. It does **not** touch the approval row.
5. So the sequence Approve, Unlock (Draft; notice shown, correct), the estimate is prepared again (Prepared; notice hidden), then Send back (Draft) gives: `unlock !== null`, `cancel === null`, `isDraft` true, **the old notice is drawn again**.

### Expected Result
After a send-back the Lead sees a statement about the send-back (QLT-G-03 may add one), or at least not a statement that the estimate was unlocked just now.

### Actual Result
(By reading, master's reading confirmed.) The page shows the title "Unlocked on `<the old unlock's date, IST>` by `<the old unlocker>`." with the line "Reason: `<the old unlock's reason>`" (when the reason is not null), the figures-cleared sentence, the price-stays sentence and "The task is back in `<Engineer>`'s Open queue." The send-back's own reason is shown nowhere (it is in the audit entry only). **Focus is not lost in this case:** the element `#review-unlocked-notice` exists on the redraw, so the cleanup in `unlock-button.tsx:49-54` focuses it. The Lead is therefore taken to a notice about a different event, (drawn as a `status` region). The estimate is correctly a Draft with its figures cleared, so nothing is wrong with the data. It ends when the estimate is approved again (a new approval row has no unlock).

### Grade
Sev-3, provisional. It states who did what and when wrongly, with no price effect and no data effect. The component's design ("a Draft after an unlock") did not consider a send-back, so the choice (hide the notice after a send-back, or replace it with a "sent back" notice) is a **ux-expert** decision, taken together with QLT-G-03. If the ux-expert rules the old notice intended, QA lowers this part to Sev-4. If the ruling splits the two parts, Part B moves to its own DEF.

### Evidence
The line references above. No test covers it: `estimate-review-screen.test.ts` (lines 486, 547, 554, 622, 650) covers the notice on a Draft after an unlock and its absence in other states, and `estimate-send-back.spec.ts` sends back only an estimate that was never approved.

## Suspected Area
- Part A: `unlock-button.tsx` `focusAfter` (a target that exists on the redrawn page for a send-back and for the 409 redraw: ux-expert names it first, DL-535 (4): the redrawn page's notice or `h1`, decided together with QLT-G-03's notice).
- Part B: `estimate-review.tsx` line 230 / `unlocked-notice.tsx` (condition), or a Sent back notice (QLT-G-03). Note `src/` changes on `/estimates/[code]` cost bytes (193,941 B against the 194,000 B ceiling, 59 B of headroom, DL-535) and a regression repeat while the freeze holds.
- Tests: add to `estimate-send-back.spec.ts` the focus assertion after the good send-back and the 409 redraw, the **Quoted case** (the button is absent on Quoted; DL-535 (3) residual), and a case for the edge of Part B (needs an approved, unlocked, prepared-again, sent-back estimate; `approveThroughTheApi` and an API unlock make it cheap).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Browser reading of the first Tab (decides Sev-3 or Sev-2) | CI probe (developer) or delivery lead | | `g8-regression-summary.md` section 13 |
| ux-expert names the focus target and rules on the notice (Part B, QLT-G-03) | ux-expert | | |
| Fixed | developer | | after G8 unless the trigger fires |
| Regression test added (focus, Quoted, the edge) | developer | | |
| Verified (QA reads the first green `master` push) | qa-engineer | | |
