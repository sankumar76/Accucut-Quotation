# DEF-162: `estimate-review.spec.ts:93` [desktop] (AC-1, a Lead's calculated estimate): after "Delete 2 rows" the alertdialog stays open for 30 s; both attempts on #895's run, attempt 1 on `master` `e8e579f6`; provisional Sev-3, product not excluded (data path) (Jira AQP-526, GitHub #896)

| Field | Value |
|-------|-------|
| Story / AC | AQP-488 / #811 (DEF-131 Row E-T: the Lead's parts tree and its delete). `tests/e2e/estimate-review.spec.ts` "AC-1, AC-2, AC-3: a calculated estimate, as a Lead > AC-1: the tiles show BL in rupees, the total Tool Cost in rupees and BO ..." (`:93`). The step that fails: `:160` presses "Delete 2 rows", `:161` `await expect(dialog).toHaveCount(0)` |
| Severity | **Sev-3 Moderate, provisional** (DL-526 note (6), relayed). It is a data path (a delete), so the grade is held until the cause step; a stored-rows-against-screen disagreement would be Sev-2 or Sev-1 the same day |
| Priority | P3; hardening window; a both-attempt failure on a `master` push goes to master at once |
| Type | **Undetermined; product not excluded.** Either the delete was never answered, or its answer did not reach the page (lane 2's reading of the log); either a slow answer or a UI-state fault |
| Status | **Open, 2026-12-01 (filed on master's DL-526 note (6), relayed, after search-before-create: nothing covers it)** |
| Jira / GitHub | [AQP-526](https://sankumar76.atlassian.net/browse/AQP-526) / [#896](https://github.com/sankumar76/Accucut-Quotation/issues/896) (labels bug, sev-3, ai-delivery, final-review; Jira also aiid-DEF-162, agent-qa-engineer, hardening-window, product-not-ruled-out, data-path). Relates to AQP-488 (#811), AQP-521 (#890, Send back), AQP-517 (#885, tree indent and hint), DEF-036 (`Error: aborted`) and DEF-161 |
| Found by / date | CI (#895's PR run and master push 24); logged by qa-engineer, 2026-12-01 |
| Environment | CI, `Stage 12: E2E (shard 4 of 4)`, Playwright Chromium, project `desktop` (1366), `next dev` |

## The case and the failure
After "Delete 2 rows" is pressed (`:160`: `reviewButton(page, 'Delete', '2')`, then the dialog's "Delete 2 rows" button), `expect(dialog).toHaveCount(0)` at `:161` fails: `getByRole('alertdialog', { name: /^Delete 2 .+?$/ })` **Expected 0, Received 1**, "5 x locator resolved to 1 element", then `Test timeout of 30000ms exceeded.` The steps after it (`2 rows deleted` at `:162`, the rows gone at `:163`, focus on row 1 at `:164`) are never reached.

## Occurrences
| # | Run | Where | Result |
|---|-----|-------|--------|
| 1 | **#895's PR run 46584909134** (head `3a7808a9`, a lockfile-only `cross-spawn` 7.0.6 to 7.1.0 bump, branch `fix/AQP-1-cross-spawn-advisory`; base `22f92ce0`, so it carries #890 and #885), run attempt 1, shard 4 [desktop], **draw 0.98 (first 4 minutes 1.10)**, job 28 m 45 s (Playwright 26.6 min) | `:93` **failed BOTH attempts**: 30.3 s and 32.0 s (the log's lines at 05:50:30Z and 05:51:07Z) | The same shard had `estimate-picture:115` and `estimate-review-tree:148` (ED-37, `document-title`, see DEF-161) flaky. **Attempt 1 ends with three `[WebServer] Error: aborted` / `code: 'ECONNRESET'` lines at the very instant of the time-out (05:50:30.88Z), the known teardown shape (DEF-036). Attempt 2 shows no server error.** No traces or artefacts are uploaded, so the log is the only evidence |
| 2 | **`master` push 24 `e8e579f6`** (#890, CI 46538874231), shard 4 [desktop], draw 0.81 | attempt 1 **30.3 s** (the same 30 s time-out), retry **28.9 s** (passed) | Recorded in test plan 0.3.202 as a 30 s time-out; the failing line was not read then |
| - | `master` `22f92ce0`'s own run (#885) | passed (relayed) | |
| - | The 10 other `master` pushes read since 29 Nov | `:93` [desktop] passed attempt 1 at 14.4 to 24.5 s (mobile 12.7 to 24.5 s, tablet 15.4 to 28.1 s) | |
The cases are the same at the three widths; only [desktop] has failed.

## What is and is not known
- It fails at **normal draws** (0.98 and 0.81), so "a slow shard" does not explain it by itself.
- #895's change cannot reach the page (a lockfile). The PR's run carries master as of `22f92ce0`: the page changes since the case last passed everywhere are **#890 (Send back, `e8e579f6`)** and **#885 (the tree indent and the Sub-Assembly hint, `22f92ce0`)**. **Both are linked as suspects.** #885's diff is small (3 files, 4 insertions and 4 deletions: a stale comment, a hint string, the indent and one unit test), so the weaker suspect; #890 changed the review page and the unlock dialog.
- Two readings (lane 2's): the delete was never answered, or its answer did not reach the page. The log cannot tell them apart.

## Cause step (owed after the demo hold; one heavy process at a time; lane 3)
Run `:93` x5 traced on desktop. Record **the delete's answer and its time, the rows actually stored afterwards, and when the dialog closes.** **Pre-set outcomes (master, DL-526 note (6)):**
- Rows deleted but the dialog closes late: a **UI-state fault**, fixed before G8.
- The dialog closes and the rows are gone, and the red is only slow set-up: **load** (re-typed Test (load), Sev-3).
- Stored rows and the UI disagree: a **data defect**, graded Sev-2 or Sev-1 the same day, to master.
**Until then:** if `:93` fails both attempts on a `master` push, it goes to master at once.

## Candidate hardening item (observation)
**CI uploads no Playwright traces for failed runs**, which makes a diagnosis like this one hard: the log is the only evidence. Candidate: upload traces (and the error context) on failure. It is a CI change for after G8, unless master pulls it forward (the CI feedback-time freeze of DL-519 (D) applies to measurement and tooling stories; this one is a reading aid).

## Records
Jira AQP-526 and GitHub #896 created 2026-12-01 and cross-linked; test plan 0.3.205. CI logs read: run 46584909134 (shard 4 job 142428517132, attempt 1), run 46538874231.
