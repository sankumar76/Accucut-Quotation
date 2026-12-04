# DEF-168: After a Send back (a good one, and the 409 redraw) keyboard focus is lost, because the focus target `#review-unlocked-notice` exists only after an unlock; on the 409 redraw the first Tab restarts at the skip link (WCAG 2.2 SC 2.4.3, Level A) (Jira AQP-534, GitHub #923)

> The file name still says "an old unlock notice can reappear": that was Part B, which **moved to [DEF-169](DEF-169-after-send-back-the-old-unlock-notice-reappears-on-an-approved-unlocked-prepared-again-estimate.md) (Jira AQP-535, GitHub #925) on master's DL-537 (9) and (10)**. The file name is kept so that the links in Jira, GitHub and the decision log still resolve. DEF-168 is now Part A only and can close on the focus fix.

| Field | Value |
|-------|-------|
| Story / AC | AQP-521 "Send back to Engineer" (CR-02, DL-523; fixes #913 / QLT-G-01 via #915). **No AC names focus** (AQP-521's description and DL-523 (3) have no focus clause; the ux-spec has no Send back entry yet), so this is a conformance defect against the project-wide rule in ux-spec section 8 (Accessibility, Focus): "Dialogs: focus in, trapped, returned", against WCAG 2.2 SC 2.4.3 Focus Order (Level A) on the 409 path, and against the component's own stated promise ("so it is not lost", `unlock-button.tsx` header). Raised by master in **DL-535 (4)**; graded by master in **DL-537** |
| Severity | **Sev-2 Major, CONFIRMED (DL-537 (3), (10)). DEF-168 as a whole is Sev-2.** **The 409 redraw path is Sev-2:** the first Tab after the redraw lands on the "Skip to main content" link (`isSkipLink` true, `inMain` false) at 360, 768 and 1366 px, and again on each retry: WCAG 2.2 SC 2.4.3 Focus Order, Level A, which is inside the AA bar of test plan section 6 ("a WCAG 2.2 AA violation on a delivered screen"). **The good send-back path is Sev-3, CONFIRMED:** the trigger did not fire there (the first Tab lands on `BUTTON#review-ignore` "Ignore RFQ", inside `main`); focus is still lost (`active` is `BODY`), which breaks ux-spec section 8 ("returned") but shows no WCAG failure. The good path is marked "fix before G8" under F6 only because it shares the fix's lines (DL-537 (A)). **The DL-535 (4) trigger covers both paths** ("after a good send-back and after the 409 redraw"); the earlier text of this line, which stated it for the good send-back only, was wrong and is corrected here |
| Priority | **P2.** Master cannot waive a Sev-2 (CLAUDE.md section 9 (3), DL-535 (4), DL-537 (B)): it is **fixed before G8 unless the delivery lead accepts it in writing**. Master recommends the fix. **The delivery lead chose the fix: fix before G8, fix PR #926 (DL-538, on DL-537's terms; DL-538 note (11): the unlocked notice stays fifth in the focus order).** The UX spec rule is in docs PR #919 |
| Type | **Product** (keyboard focus) |
| Status | **CLOSED, Verified (4 Dec 2026).** Fixed by PR #926 (squash `7ae8dce1`, branch `fix/AQP-534-send-back-focus`; DL-538, merge ruling DL-542). Verified on the first `master` push after the squash, CI run 47294944061 (`push`, run attempt 1, `success`): the 4 new cases (`estimate-send-back.spec.ts:228`, `:291`, `:305`, `:318`) and `:111` passed on attempt 1 at 360, 768 and 1366 px (15 of 15, no retry); Stage 11b `/estimates/[code]` 194,031 B (69 B under DL-541's 194,100 B); the SCR-06 re-read is green. Detail: `g8-regression-summary.md` section 6.6. Jira AQP-534 Done (comment 13922), GitHub #923 closed. Part B is DEF-169 (AQP-535, #925), QLT-01 is #927, and the pre-existing sibling on Unlock's stale path (QLT-02) is **DEF-170** (AQP-536, #928). Earlier status: Open, Sev-2 confirmed (3 Dec 2026), see the table below. |
| Jira / GitHub | Jira AQP-534 (priority **High**, label `sev-2`) / GitHub #923 (label `sev-2`). Jira labels: `ai-delivery`, `aiid-DEF-168`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-2`, `final-review`, `product`; GitHub `bug`, `sev-2`, `ai-delivery`, `final-review`. Relates to AQP-521, #913, #915; **DEF-169 (AQP-535, #925)**; probe PR #924 (closed unmerged) |
| Found by / date | Master (DL-535 (4), (5), code read); graded and filed by qa-engineer, 2026-12-03; re-graded on the probe reading by master's DL-537, 2026-12-03 |
| Build / commit | Filed against `master` df8e94d9. The probe ran on head `6554bbfe` of PR #924, merge base `df8e94d9`; `git diff e2483eb6 origin/master` over `src`, `prisma`, `package.json` and `next.config.*` is empty (DL-537 (1)), so the probe read the frozen product. `unlock-button.tsx` is unchanged since the frozen head e2483eb6 |
| Environment | CI, GitHub-hosted runner, Chromium, Playwright at the project's three widths (360x800 mobile, 768x1024 tablet, 1366x768 desktop). QA ran nothing on the PC |

## Part A: focus is lost after a send-back

### Steps to Reproduce
1. Read `src/components/features/estimate-unlock/unlock-button.tsx` lines 81 to 95. `onUnlocked` and `onStale` both set `focusAfter.current = UNLOCKED_NOTICE_ID` (`'review-unlocked-notice'`, `unlock-ids.ts:7`). `onCloseAutoFocus` focuses `focusAfter.current`, else the button. The unmount cleanup (lines 49 to 54) focuses `focusAfter.current` if it differs from the button's id.
2. Read `src/components/features/estimate-review/unlocked-notice.tsx` lines 32 to 34 and `estimate-review.tsx` line 230: the element with that id is drawn only when `unlock !== null && isDraft`, and `unlock` is the latest approval's unlock. An estimate that was **never approved** (the ordinary send-back case: Prepared, never approved) has no approval, so the element does not exist.
3. **Good send-back:** sign in as a Lead, open a Prepared estimate that was never approved, press Send back, type a reason, press Send back in the dialog. Run `document.activeElement` in the console and press Tab once.
4. **409 redraw:** as 3, but approve the estimate in another window (or through the API) while the Send back dialog is open, then press Send back in the dialog. The answer is 409, the page is redrawn as Approved. Read `document.activeElement` and press Tab once. (`onStale` is also the "no answer came" path, so a concurrent approval is not the only way to reach it: DL-537 (2).)

### Expected Result
Focus returns to a defined place on the redrawn page that the person can carry on from (ux-spec section 8: "returned"; WCAG 2.2 SC 2.4.3: the next Tab continues from there, inside the page, and not from the top of the document).

### Actual Result (read in CI, nine readings)
Focus is lost on both paths at all three widths: `document.activeElement` is `BODY` with an empty id. The first Tab then lands:
- **Good send-back:** on `BUTTON#review-ignore` "Ignore RFQ" (the control after the removed Send back button), `inMain` true, `isSkipLink` false. Sev-3, no WCAG failure shown.
- **409 redraw:** on `A` "Skip to main content" (the skip link), `inMain` false, `isSkipLink` true, on the first attempt and again on each retry. **SC 2.4.3, Sev-2.**

Nothing is lost, every action stays reachable by Tab, axe passes at three widths, and mouse and touch use are not affected (DL-537 (3) weighs this in the recommendation, not in the grade).

**Why the two paths differ (master's code read, DL-537 (2): an inference, not a reading).** On a Prepared estimate the Send back wrapper is followed by Mark quoted (absent here) and then `IgnoreButton` (`review-actions.tsx` lines 285 to 302). On the good path `onCloseAutoFocus` (`unlock-button.tsx:91-95`) leaves focus on the Send back button before the redraw removes it, and Chromium's sequential starting point stays at that place, so the next Tab reaches the control after it. On the 409 path `onStale` (`unlock-button.tsx:86-90`) keeps the dialog open and refreshes the page; the redraw as Approved removes the Send back wrapper together with the open dialog that held focus, neither `#review-unlocked-notice` nor the button exists any more, and the sequential start falls back to the top of the document.

### The nine `DEF-168 READING` lines (CI run 47154484839, `pull_request`, PR #924, head `6554bbfe`, conclusion failure as designed)
Source: the cleaned run log, lines 9122 to 12614, one line per test per width, in log order. `active` is `{tag: BODY, id: ""}` in all nine (its `name` and `text` hold a script nonce from the document body and are not recorded here). `firstTab` is where the first Tab press landed.

| # | Log line | Time (UTC, 2026-12-03) | Shard | Width | Path | `firstTab` | `inMain` | `isSkipLink` | Trigger |
|---|----------|------------------------|-------|-------|------|------------|----------|--------------|---------|
| 1 | 9122 | 17:03:00.004 | 3 | 1366 | good send-back | `BUTTON#review-ignore` "Ignore RFQ" | true | false | not fired |
| 2 | 9124 | 17:03:04.738 | 3 | 1366 | 409 redraw | `A` "Skip to main content" | false | true | **fired** |
| 3 | 9139 | 17:03:21.095 | 3 | 1366 | 409 redraw, retry | `A` "Skip to main content" | false | true | **fired** |
| 4 | 10800 | 16:59:03.852 | 2 | 768 | 409 redraw | `A` "Skip to main content" | false | true | **fired** |
| 5 | 10801 | 16:59:04.028 | 2 | 768 | good send-back | `BUTTON#review-ignore` "Ignore RFQ" | true | false | not fired |
| 6 | 10810 | 16:59:22.799 | 2 | 768 | 409 redraw, retry | `A` "Skip to main content" | false | true | **fired** |
| 7 | 12602 | 16:53:40.516 | 1 | 360 | good send-back | `BUTTON#review-ignore` "Ignore RFQ" | true | false | not fired |
| 8 | 12604 | 16:53:44.726 | 1 | 360 | 409 redraw | `A` "Skip to main content" | false | true | **fired** |
| 9 | 12614 | 16:54:04.729 | 1 | 360 | 409 redraw, retry | `A` "Skip to main content" | false | true | **fired** |

Reading the run (DL-537 (1)): Stages 1 to 11b success (unit 12,715 and 18,619 passed). E2E shard 4: 673 passed. Shards 1, 2 and 3 each show `1 failed`, and in each the one failure is `def168-focus-probe.spec.ts:149` "after the 409 redraw" ([mobile], [tablet], [desktop]). Passed 674 + 673 + 684 + 673 = 2,704 = 2,701 (the base, DL-535 (1)) + the 3 good-path probe cases. No flaky line. The red is the probe's intended red: the two trigger assertions (`isSkipLink` false, `inMain` true) were set in advance in `g8-regression-summary.md` section 13, which says red on them is a reading and not a probe defect.

The probe source is kept in `docs/07-qa/def168-evidence/def168-focus-probe.spec.ts.txt`, as `.txt`, so that it is not run. Draft PR #924 ("PROBE, do not merge") was closed unmerged on 2026-12-03; its branch `probe/AQP-534-def168-focus` is kept.

### Evidence
The line references above; CI run 47154484839 and the nine readings; no focus assertion exists in `tests/` today: `tests/e2e/estimate-send-back.spec.ts` "a good send-back" (lines 169 to 209) reads the badge, tiles, Recalculate, Approve, the stored status and the audit entry, and the Escape case (line 129) reads focus only on the cancel path.

## Suspected Area
- `src/components/features/estimate-unlock/unlock-button.tsx` lines 46 to 54 (the unmount cleanup) and 81 to 95 (`onUnlocked`, `onStale`, `onCloseAutoFocus`): the focus target. DL-537 (4) fix scope (if the delivery lead chooses the fix): after a good send-back, focus goes to a defined target on the redrawn Draft page; after the 409 or stale redraw, to a defined target on the redrawn page in whatever state it is drawn; the unlock path keeps `#review-unlocked-notice` unchanged; **the send-back target is never `#review-unlocked-notice`**. The ux-expert names the target(s) first and records them in the SCR-06 Send back entry of the ux-spec. At most one more file (the one that draws the target, if it needs an `id` or `tabIndex={-1}`). Not in scope: the request, the routes and services, the step-up, the `router.refresh()` calls, the Quoted case (the DL-535 (3) residual stays after G8), any wait, retry or time-out. Stage 11b's 194,000 B ceiling on `/estimates/[code]` is not raised (193,941 B, 59 B of headroom); if the fix does not fit, it stops and comes to master the same day (RISK-020, ARCH-R11).
- Tests (DL-537 (6)): the probe's assertions become permanent cases in `tests/e2e/estimate-send-back.spec.ts`, in "a good send-back" and in the Approve-first race case, at three widths: (a) after the redraw `document.activeElement` is the named target, checked by id (not BODY); (b) the first Tab lands inside `main#main` and not on `a[href="#main"]`. The developer shows (a) and (b) red on the current head, then green with the fix. Existing assertions stay unchanged; no `retries`, budget, wait or time-out change (DL-404).
- Review: one combined security-and-quality review before the squash (CLAUDE.md section 9 (2); DL-537 (5)), because `unlock-button.tsx` drives both Unlock and Send back.
- Regression (DL-537 (7), F3): the final regression is not repeated in full; the fix's PR run of record and the first `master` push after the squash are the two full E2E runs; QA re-reads on that push only the SCR-06 review-action rows (Send back, Unlock, the Approve-first race, the axe scans on SCR-06) and verifies DEF-168 there. The install rehearsal is not repeated.
- **Part B (the old unlock notice) is not in this defect: see DEF-169.**

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Browser reading of the first Tab at 360, 768 and 1366 px, both paths | CI probe (PR #924, closed unmerged) | 2026-12-03 | run 47154484839, head `6554bbfe`; nine readings above; source in `docs/07-qa/def168-evidence/` |
| Graded: Sev-2 confirmed (409 path), Sev-3 confirmed (good path), P2 | master | 2026-12-03 | DL-537 |
| Delivery lead chooses: fix before G8, or written acceptance for G8 | delivery lead | 2026-12-03 | **Fix before G8**, recorded by master as DL-538; fix PR #926 |
| ux-expert names the focus target(s) in the SCR-06 Send back entry of the ux-spec | ux-expert | 2026-12-04 | on `master` `dc385045`, ux-spec SCR-06 "Send back to Engineer", the Focus bullet (DL-542 (4)) |
| Tests first: (a) and (b) red on the current head, then green | developer | 2026-12-03 | red-first run 47247416489 on `587252ce` (`:228`, `:291`, `:305`, `:318` at three widths); green on run 47276000706 (attempt 1) |
| Fixed | developer | 2026-12-04 | PR #926, squash `7ae8dce1` |
| Combined security-and-quality review | reviewer(s), master | 2026-12-04 | `docs/06-reviews/AQP-534/combined.md`: APPROVE WITH COMMENTS, 0 Blocker, 0 Critical, 0 Major; master's merge ruling DL-542 |
| Verified (QA reads the first green `master` push after the squash: SCR-06 rows and DEF-168) | qa-engineer | 2026-12-04 | `master` push run 47294944061 (head `7ae8dce1`, attempt 1): 15 of 15 on attempt 1; Stage 11b 194,031 B; SCR-06 rows green (section 6.6). **Closed.** |
