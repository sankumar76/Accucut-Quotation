# DEF-158: `estimate-warning.spec.ts` `:80`, `:99`, `:117`, `:145`, `:156` and `:181` [tablet] time out at the 30 s budget in shard 2 on slow draws (both attempts on #858's, #863's and #801's PR runs); a load cluster beside the approve cases (Test, load; product not excluded; Sev-3; Jira AQP-514, GitHub #869)

| Field | Value |
|-------|-------|
| Story / AC | The estimate warning dialog (before a Calculate): `tests/e2e/estimate-warning.spec.ts`, AC-6 "the dialog names the row and offers the two choices" (`:80` "Go back"; `:99` "Calculate anyway" answers exactly {status, message} and turns the page to "Prepared"; `:117` "Calculate anyway" after a changed 409), AC-6 "what happens while Calculate anyway is on its way, and when it fails" (`:145`, `:156`), AC-9 "keyboard, focus and accessibility" (`:181`) |
| Severity | **Sev-3 Moderate** (DL-511 (C)). The cases pass on a normal draw (22 to 25 s) and fail only when shard 2 is slow; no product fault is shown |
| Priority | P3; hardening window; blocks no PR on its own (DL-511) |
| Type | **Test (load); product not excluded** until a reading at a normal draw (a shard draw of 1.10 or less), as DL-511 (4) wrote |
| Status | **Open, 2026-11-29** (logged on master's DL-511 (C), after search-before-create: no Bug covered these cases). **2026-12-03 (DL-536 (9) (a)): `:99` [tablet] joins the case list; #801's run 47138888363 is an occurrence at a draw of 1.58; Sev-3 stays (the escalation needs a draw of 1.10 or less); see "Update 2026-12-03" below** |
| Jira / GitHub | [AQP-514](https://sankumar76.atlassian.net/browse/AQP-514) / [#869](https://github.com/sankumar76/Accucut-Quotation/issues/869) (labels bug, sev-3, ai-delivery, final-review; Jira also aiid-DEF-158, agent-qa-engineer, test, hardening-window). Relates to DEF-140 (AQP-497), DEF-144 (AQP-501), DEF-036 (`Error: aborted`) and RISK-031. Searched first: JQL on `aiid-DEF-158` and 'estimate-warning' (only closed, unrelated Bugs), and GitHub (#862, #859, #725, #585 and closed ones; none covers these cases) |
| Found by / date | CI (PR runs 46270895814 and 46307754987); logged by qa-engineer, 2026-11-29 |
| Build / commit | #858's PR run: head `2d02930b`; #863's PR run: head `fecd77c6`, on `master` with #860 (`6da36170`). Neither PR changes the warning dialog |
| Environment | GitHub-hosted runner, `Stage 12: E2E (shard 2 of 4)`, Playwright Chromium, project `tablet` (768 x 1024), `next dev` |

## What failed (attempt 1 of each run; draws are the shard's median per-test ratio against `31015cce`, by project, file and title)
| Run | Shard 2 | Cases |
|-----|---------|-------|
| **#858's PR run 46270895814**, head `2d02930b` | draw **1.51** (first 4 min 1.39), 27.1 min | **`:117`, `:145`, `:156`, `:181` failed BOTH attempts**, within about 15 s of each other (14:29:15Z to 14:30:04Z): `:117` `page.waitForResponse` (the Calculate POST) at 30 s; `:145` `locator.click` of "Calculate anyway" at 30 s; `:156` `locator.click` of the row link at 30 s; `:181` `toBeFocused` on "Go back" at 30 s. `:80` passed. The same shard had `approve-override:314`, `approve:312` and `estimate-review-row-return:29` red. 4 `Error: aborted` lines |
| **#863's PR run 46307754987**, head `fecd77c6` | draw **1.57** (first 4 min 1.48), 27.7 min | **`:80` failed BOTH attempts** (30.3 s and 31.6 s: `toHaveCount(0)` of the alertdialog at `:84`, 'Received: undefined', after "Go back"); **`:117` flaky** (attempt 1 30.3 s at `waitForResponse`, retry 23.6 s); `:145` 23.9 s, `:156` 25.1 s, `:181` 22.3 s passed. The same shard had `approve-override:314` red on both attempts and `approve:312`, `approve:369`, `review-download:69` flaky. 5 `Error: aborted` and 3 `destination stream errored` lines |
**Where the five cases pass:** 22 to 25 s at a normal draw (the three on #863's run above), so they sit 5 to 8 s under the budget and lose it when the shard runs 1.5 times slower.

**The re-run of shard 2 (R21-863, attempt 2 of run 46307754987, 21:11Z to 21:35Z): `success`, 632 passed, 0 flaky, 22.6 min, draw 1.33 (first 4 minutes 1.22).** All five cases passed attempt 1: `:80` 25.8 s, `:117` 22.3 s, `:145` 22.7 s, `:156` 22.0 s, `:181` 22.3 s (4 `Error: aborted` lines). `:80` at 25.8 s is the closest to the budget.

## Reading (master, DL-511 (4))
Load: the Calculate POST (and the approve POST in the approve cases) is slow on a loaded runner, which is RISK-031's effect. The server's `Error: aborted` lines are the known consequence of pages closing at a time-out (compare DEF-036). The same shard and the same minutes carry the approve cases (DEF-140, DEF-144). **Product is not excluded** until a reading at a draw of 1.10 or less, because the dialog's own state (`alertdialog` not found, then not closing) is what the cases read.

## Expected / actual
Expected: each case passes attempt 1 inside 30 s. Actual: on a slow shard 2 the dialog or the POST answer is not there in time, and the case runs to the budget on both attempts.

## Steps to reproduce
Not on demand; it needs a shard at a draw of about 1.5. No local run (CLAUDE.md section 9 (5); the PC's browsers belong to one lane at a time, DL-500 (7)).

## Fix route (hardening window)
1. A cause by a local traced run once a lane has the PC (does the warning dialog's POST or its close wait on something the loaded server answers late?).
2. A test-side fix only if the cause is in the cases' set-up (as DEF-155 and DEF-156 did): shorten or split; no assertion removed.
3. **No time-out, retry or budget change (DL-404).**
**Proof:** the cases pass attempt 1 on the fix PR's run and on the next two `master` pushes, and none of the five fails both attempts at a draw of 1.10 or less. **Escalation:** a both-attempt failure of any of the five at a draw of 1.10 or less comes to master the same day.

## Records
Jira AQP-514 and GitHub #869 created 2026-11-29 and cross-linked; test plan 0.3.193; DL-511 (C), DL-499 (1) (the #858 run), DL-479 (12) (f).

## Update 2026-12-03, #801's run 47138888363 (qa-engineer; DL-536 (9) (a); test plan 0.3.216; records only, from DL-536, which master read from the job logs; QA read no log in this step)
**`:99` [tablet] joins the case list** (a new member; same describe and same helper lines). Its title is 'AC-6: "Calculate anyway" answers exactly {status, message} and turns the page to "Prepared" with the one message'.
| Run | Shard 2 | Cases |
|-----|---------|-------|
| **#801's PR run 47138888363** (G-MD-1; head `f6bed87d`, 1 commit behind `master`; attempt 1 started 15:28Z; two files only: `deploy/windows/README.md` and `tests/unit/windows-readme-first-use.test.ts`) | `4 failed, 4 flaky, 19 skipped, 659 passed (32.3 m)`, 667 tests (job 144368584924); draw **1.58** (median per-test ratio against `e2483eb6`'s push shard 2, job 144356380512, 19.5 min; 626 matched tests; q25 1.38, q75 1.83; first 4 minutes 1.53): 1.58 times `master`'s shard 2, slow from the start | **`:99`, `:117` and `:145` [tablet] failed BOTH attempts**, each at 30.3 to 31.8 s, at the shared set-up lines `:44` (part form visible), `:45` (control E enabled) and `:52` (`waitForResponse` on Calculate). **`:181` flaky** (retry 24.1 s) |
- **Escalation not met:** a both-attempt failure at a draw of 1.10 or less comes to master the same day; this one is at 1.58. **DEF-158 stays Sev-3, type Test (load), product not excluded; no new DEF** (master, DL-536 (9) (a)).
- **No re-run** of shard 2 (DL-536 (II)): R21 does not fit (the reds are three `estimate-warning` cases and `estimate-tree.spec.ts:915`, and `approve:312` failed before the approve), and the head is behind `master`. The updated head's full run is the run of record. The same run's new signature `estimate-tree.spec.ts:915` [tablet] is W-915 in the test plan, not this defect.
- **Other flaky on the run, recorded as occurrences with the draw:** `unlock.spec.ts:204` [mobile] (DEF-141's profile), `approve.spec.ts:312` [tablet] (`#review-approve` at `:223`, before the approve: not the stall signature; DEF-144's watch), `estimate-treatments.spec.ts:91` [tablet] (retry 30.5 s). Also `approve.spec.ts:312` [desktop] on #912's run 47142050291, shard 3 (attempt 1 a 30 s time-out at `:341`, passed on retry; the third PR-run occurrence of the day, DEF-144's watch).
- **Server lines, no DEF:** 6 "The destination stream errored while writing data.", 2 `uncaughtException: Error: aborted` and 1 `Error: aborted`: the same count as the green `master` push shard 2 of `e2483eb6` (6, 2, 1); the server kept serving (DL-232, DEF-036).

## Update 2026-12-04 (qa-engineer; the first `master` push after #926, run 47294944061)
- **One occurrence, flaky, not both attempts:** `estimate-warning.spec.ts:117` [tablet], shard 2: attempt 1 failed at 30.2 s with `page.waitForResponse` timing out at `:133` (the second Calculate POST), the retry passed in 26.0 s. Shard 2 took 29 min against 22 min on the base push (about 1.3 times slower: not a draw of 1.10 or less); the other tablet warning cases ran 27.5 to 29.0 s (`:99`, `:145`, `:156`, `:181`) and `:80` 22.6 s, all passes. **Escalation not met** (a both-attempt failure at a draw of 1.10 or less); DEF-158 stays Sev-3, type Test (load). No re-run (DL-233). It is not a DEF-168 case and not in a file #926 changed (DL-541 (5), DL-542 (5)).
