# DEF-169: After a Send back, an estimate that was approved, unlocked and prepared again shows the OLD unlock notice (Jira AQP-535, GitHub #925); split from DEF-168

| Field | Value |
|-------|-------|
| Story / AC | AQP-521 "Send back to Engineer" (CR-02, DL-523). **No AC names this case** (AQP-521's description and DL-523 (3) say nothing about the unlock notice after a send-back; the ux-spec has no Send back entry for it yet), so this is a defect in what the page states, against the intent in the component's own header (`unlocked-notice.tsx`: the sentence about the queue "stops being true once the estimate is Prepared again"). Raised by master in DL-535 (5); **split from DEF-168 by master's DL-537 (9) and (10)** because the two parts have different grades and different timings |
| Severity | **Sev-3 Moderate, PROVISIONAL.** A wrong statement of who did what and when; no price effect, no data effect (test plan section 6, Sev-3: "wrong wording or state that does not mislead about a price"). If the ux-expert rules the old notice intended, QA lowers it to Sev-4 |
| Priority | P3. **Fixed after G8, together with QLT-G-03** (the "sent back" notice). **Accepted by master in writing for G8 (DL-535 (5)); NOT marked "fix before G8" under F6 (DL-537 (9))** |
| Type | **Product** (wrong state shown). Needs a ux-expert ruling (see Suspected Area) |
| Status | **New** (split and filed 2026-12-03. QA read the code at `master` df8e94d9 only; nothing was run) |
| Jira / GitHub | Jira **AQP-535** / GitHub **#925**. Jira labels: `ai-delivery`, `aiid-DEF-169`, `agent-qa-engineer`, `bug`, `sev-3`, `final-review`, `product`. GitHub labels: `bug`, `sev-3`, `final-review`, `ai-delivery`. Jira links: relates to **AQP-534** (DEF-168) and **AQP-521**. Also relates to QLT-G-03 |
| Found by / date | Master (DL-535 (5), code read); graded and filed by qa-engineer; moved out of DEF-168 on DL-537, 2026-12-03 |
| Build / commit | `master` df8e94d9 (`unlocked-notice.tsx`, `estimate-review.tsx` unchanged since the frozen head e2483eb6; #915 added tests only) |
| Environment | Code reading with `git show origin/master:<path>`. No browser, build or test was run |

## The edge: approved, unlocked, prepared again, then SENT BACK (code read, not run)

### Steps to Reproduce (by reading)
1. `approval-repository.ts` `findLatestApproval` (lines 10 to 57) returns the estimate's **latest approval row, whatever the status**, with its `unlock` columns. An unlock only sets the three columns on that row (`markUnlocked`, `unlock-service.ts:150`); nothing clears them later, and the page says "The price approved earlier stays until a new approval replaces it" (`review-texts.ts:143`). A new approval row is written only by Approve.
2. `estimate-review-service.ts` lines 198 to 201 carry that `unlock` into the costs view; `estimate-review.tsx` line 230 passes `unlock={costs.approval === null || costs.approval.cancel !== null ? null : costs.approval.unlock}` and `isDraft={header.status === 'DRAFT'}` to `UnlockedNotice`.
3. `UnlockedNotice` returns null only if `unlock === null || !isDraft` (`unlocked-notice.tsx:33`). Its own header says it is hidden once the estimate is Prepared again.
4. `sendBack` (`estimate-status-service.ts` `sendBack`) moves PREPARED to DRAFT, bumps the inputs revision and writes an audit entry. It does **not** touch the approval row.
5. So the sequence Approve, Unlock (Draft; notice shown, correct), the estimate is prepared again (Prepared; notice hidden), then Send back (Draft) gives: `unlock !== null`, `cancel === null`, `isDraft` true, **the old notice is drawn again**.

### Expected Result
After a send-back the Lead sees a statement about the send-back (QLT-G-03 may add one), or at least not a statement that the estimate was unlocked just now.

### Actual Result
(By reading; master's reading confirmed.) The page shows the title "Unlocked on `<the old unlock's date, IST>` by `<the old unlocker>`." with the line "Reason: `<the old unlock's reason>`" (when the reason is not null), the figures-cleared sentence, the price-stays sentence and "The task is back in `<Engineer>`'s Open queue." The send-back's own reason is shown nowhere (it is in the audit entry only). The estimate is correctly a Draft with its figures cleared, so nothing is wrong with the data. It ends when the estimate is approved again (a new approval row has no unlock).

**Focus in this edge (as of `master` df8e94d9):** the element `#review-unlocked-notice` exists on the redraw, so the cleanup in `unlock-button.tsx:49-54` focuses it: the Lead is taken to a notice about a different event (a `status` region). **After the DEF-168 focus fix this changes (DL-537 (9)):** the send-back target is never `#review-unlocked-notice`, so focus no longer goes to the old notice. The old notice itself still shows until the ux-expert's ruling is built; the fix does not touch its condition (`estimate-review.tsx:230`, `unlocked-notice.tsx:33`).

### Grade
Sev-3, provisional. It states who did what and when wrongly, with no price effect and no data effect. The component's design ("a Draft after an unlock") did not consider a send-back, so the choice (hide the notice after a send-back, or replace it with a "sent back" notice) is a **ux-expert** decision, taken together with QLT-G-03. If the ux-expert rules the old notice intended, QA lowers this to Sev-4.

### Evidence
The line references above. No test covers it: `estimate-review-screen.test.ts` (lines 486, 547, 554, 622, 650) covers the notice on a Draft after an unlock and its absence in other states, and `estimate-send-back.spec.ts` sends back only an estimate that was never approved.

## Suspected Area
`estimate-review.tsx` line 230 / `unlocked-notice.tsx` (the condition), or a "Sent back" notice (QLT-G-03). A `src/` change on `/estimates/[code]` costs bytes (stage 11b ceiling 194,000 B; the DEF-168 fix may use the 59 B of headroom that DL-535 recorded at 193,941 B) and a regression repeat while the freeze holds, which is why this part waits until after G8.

Test to add with the fix: an E2E case in `estimate-send-back.spec.ts` for the edge (`approveThroughTheApi` and an API unlock make the set-up cheap: approve, unlock, prepare again, send back, read the notice).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| ux-expert rules on the notice after a send-back (hide, or "sent back" notice), with QLT-G-03 | ux-expert, product-manager | | |
| Fixed | developer | | after G8 |
| Regression test added (the edge) | developer | | |
| Verified (QA reads the first green `master` push after the fix) | qa-engineer | | |
