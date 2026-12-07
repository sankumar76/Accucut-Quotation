# DEF-187: `master` push `e2a2670e` went red on shard 2: `estimate-treatments.spec.ts:220` [tablet] failed both attempts, `:165` [tablet] and `remove-price.spec.ts:256` [mobile] failed attempt 1, all by the 30 s test time-out

> **Logged 2026-12-07 by qa-engineer** while reading the `master` push run for the standing watches (a `master` push CI run that ended red). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | `estimate-treatments.spec.ts` AC-3, AC-4, AC-5 (Treatment / Color), cases :165 and :220; `remove-price.spec.ts` AC-4 (wrong password), case :256 |
| Severity | **Sev-3 Moderate, provisional** (qa-engineer; master grades). Fails closed (a red required check on `master`); each case passes in other runs; no wrong result is shown to a person as far as the evidence shows. **Re-grade** if the cause turns out to be product (a request that hangs on the server) |
| Priority | P2 (it turned a `master` push red; Jira Medium) |
| Type | **Test (probable), product not excluded**; the cause is not known |
| Status | **CLOSED (2026-12-07; qa-engineer) on master's DL-627 (2):** the bar "attempt 1 under 25 s at their widths on a `master` push" is RAW; met on `3098c9ec` (highest raw 19.7 s; no failure in the family since `e2a2670e`). DL-608 (2)'s regrade trigger survives closure: an attempt-1 failure in the family on a `master` push reopens it the same day. |
| Found by / date | CI, read by qa-engineer, 2026-12-07 |
| Build / commit | `master` `e2a2670e` (#978's squash; parent `41f021d1`; the only file changed since is `tests/e2e/estimate-cleared.spec.ts`, +78 lines, which none of the three cases touch) |
| Environment | GitHub-hosted runner, run 47750315333, Stage 12 shard 2 (job 146402997749), `next dev`, Chromium |
| Jira / GitHub | Jira **AQP-553** (priority Medium) / GitHub **#984**. Labels: Jira `ai-delivery`, `aiid-DEF-187`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Relates to DEF-048, DEF-049, DEF-070 (the closed `estimate-treatments` records, other cases) and to RISK-031 |

## Steps to Reproduce (CI only; no local reproduction was attempted)
Run Stage 12 shard 2 of a `master` push. The three cases ran in order: `remove-price:256` [mobile] at about 04:42Z; `estimate-treatments:165` [tablet] at 05:06:02Z to 05:06:32Z and `:220` [tablet] at 05:06:17Z to 05:06:47Z; the retries at 05:07:06Z (`:165`) and 05:07:24Z (`:220`).

## Expected Result
Each case passes on attempt 1 well inside 30 s. On `41f021d1` they passed in 16.0 to 17.1 s (`:256`, three widths), 20.9 s (`:165` [tablet]) and 18.9 s (`:220` [tablet]); on `bb719000` in 13.2 to 16.4, 17.7 and 15.0 s.

## Actual Result
| Case | Attempt 1 | Retry #1 | Where it stopped |
|------|-----------|----------|------------------|
| `estimate-treatments:220` [tablet] | failed, 30.3 s | **failed, 32.3 s** | attempt 1: `apiRequestContext.get: Test timeout of 30000ms exceeded` at `:249` (`page.request.get(.../nodes/<id>)`, the "asking for the deleted ID again" step); retry: `Test timeout of 30000ms exceeded` |
| `estimate-treatments:165` [tablet] | failed, 29.6 s | passed, **29.8 s** | `treatmentsLoaded` (`:67`, called from `:176`): `expect.poll` for more than 2 options in the treatment list got **0** until the time-out |
| `remove-price:256` [mobile] | failed, 30.3 s | passed, 25.3 s | `expect(#review-price-removed-notice).toBeVisible()` at `:277` after the step-up's right password was submitted: element not found, 15 s expect time-out, then the 30 s test time-out |

The job's own tally: **1 failed, 2 flaky, 702 passed**. `:220` failing twice made the job fail, and the gate job "Stages 1 to 11" failed with it ("Require every needed job to have succeeded"); shards 1, 3 and 4 and the Windows package run 47750315337 passed. Every message is `Test timeout of 30000ms exceeded` (with the 15 s expect time-out inside `:256`).

## Evidence
- Run 47750315333, job 146402997749 (shard 2; shard draw 1.36, DL-599 note (4)); logs read with `gh run view 47750315333 --job 146402997749 --log`.
- Shard 2's neighbours in the same minutes ran at normal pace: `estimate-treatments:121` 13.9 s, `:151` 14.1 s, `:91` 23.6 s, `:206` 14.5 s, `:181` 21.8 s, `:259` 15.5 s, `:274` 16.6 s, all passed attempt 1. The two `estimate-treatments` failures overlap in time (05:06:17Z to 05:06:47Z and 05:06:02Z to 05:06:32Z), so they ran side by side; QA did not establish on which workers.
- The "destination stream errored" lines (a RISK-031 marker, not shown to be the cause): 7 / 6 / 6 / 4 on shards 1 to 4.
- `:165`'s retry passed at 29.8 s, 0.2 s under the time-out: the stall was still there on the retry.

## What is not known
(1) Whether the **server** stopped answering for about a minute on shard 2 (`:220` hung inside a plain `page.request.get`; `:165` never got the treatment list; `:256` never got the removal's notice) or only the runner was slow; the job log shows no server error line. (2) Why the three cases sit in two windows (04:42Z and 05:06 to 05:07Z) of one shard. (3) Whether this is RISK-031's runner-load class or a product problem; QA does not claim either, and does not claim any RISK-031 trigger. (4) Whether it comes back: it is **one run**.

## Route (proposed, for master)
Master grades it and rules whether a re-run of the failed job is allowed (QA did not re-run anything). QA reads the three cases at three widths on every `master` push from now until G8, and logs any second attempt-1 failure of the family the same day. No retry, timeout, budget or assertion change is proposed; the fix, if one is needed, is the developer's, in the hardening window.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-553, GitHub #984) | qa-engineer | 2026-12-07 | this record |
| Graded and routed | master | | |
| Fixed, if needed | developer | | |
| Verified (the three cases attempt 1 under 25 s at their widths on a `master` push) | qa-engineer | 2026-12-07 | `master` push 47817520503 (`3098c9ec`), raw (DL-627 (2)): `:165` 18.0 / 11.4 / 9.8 s, `:220` 19.1 / 19.7 / 12.8 s, `remove-price:256` 13.4 / 13.3 / 14.9 s; highest 19.7 s |

## Reading of the `master` push 47755553552 (`e8c43255`, #980's squash) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.272; DL-608)
Run 47755553552 (attempt 1; Windows package run 47755553705 also green): **Stage 12 has no failed job and no flaky line (705 / 705 / 717 / 705 passed), and the three cases passed attempt 1 at all three widths:** `estimate-treatments:165` **10.5 / 13.9 / 16.0 s**, `:220` **11.5 / 17.2 / 16.1 s**, `remove-price:256` **15.8 / 12.0 / 21.9 s** (mobile / tablet / desktop). Under DL-608 (3) **the push counts as recovered**; RISK-031's clean-push count is **1 of 2** (master's). "Destination stream errored" lines: 9 / 8 / 5 / 4 on shards 1 to 4. The record stays open (hardening window; the regrade trigger of DL-608 (2) stands: a second `master` push with an attempt-1 failure in this family); QA reads the three cases on every `master` push until G8. Fix table: "Graded and routed" is master's DL-608 (Sev-3, type undetermined).

## Reading of the `master` push 47768250888 (`97869b2e`, #938 squashed; first push after #938) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.273)
The three cases passed attempt 1 at three widths: `estimate-treatments:165` **16.1 / 19.7 / 15.4 s**, `:220` **16.4 / 20.7 / 15.8 s**, `remove-price:256` **14.8 / 14.4 / 21.6 s** (mobile / tablet / desktop). No failure in the family, so DL-608's regrade trigger is not met. The run had two flaky lines in other files (see DEF-174); whether the push counts toward RISK-031's clean-push count is master's. "Destination stream errored" lines 10 / 5 / 9 / 5.

## Reading of the `master` push 47817520503 (`3098c9ec`, #991 squashed; attempt 1; Windows package 47817520297 `success`) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.282; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
The three cases passed attempt 1 at all three widths (mobile / tablet / desktop, raw): `estimate-treatments:165` **18.0 / 11.4 / 9.8 s**, `:220` **19.1 / 19.7 / 12.8 s**, `remove-price:256` **13.4 / 13.3 / 14.9 s** (all under 25 s raw; projected to 1.65: 31.5 / 18.4 / 15.5 s, 33.4 / 31.7 / 20.2 s, 21.6 / 21.9 / 23.6 s; shards 1 to 4 as in the draw list above). No failure in the family: DL-608 (2)'s regrade trigger is not met. The run has no failed and no flaky line. The record stays open (hardening window); the verification row ("attempt 1 under 25 s at their widths") is met on raw times, and QA does not close it without master's word because the bar is not stated as raw or projected.

## CLOSED (master's DL-627 (2)) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.283; records only, CI job logs read with `gh`, nothing run, no local browser, DL-233)
Master ruled the bar RAW: it was written for a stall defect (DL-608 (2)) and checks that the cases run at normal pace with no stall; a projection answers a budget question, which is DEF-184's. Met on the `master` push 47817520503 (`3098c9ec`): all three cases passed attempt 1 at all three widths, highest raw 19.7 s (`:220` [tablet]), and no failure in the family since `e2a2670e`. **The projected readings moved to DEF-184's list** (ungraded; recorded with each push until G8): `:165` 31.5 s [mobile]; `:220` 33.4 s [mobile] and 31.7 s [tablet]. They are not a new DEF while raw stays under 20 s. Jira AQP-553: Done. GitHub #984: not closed by QA (403).

## GitHub #984 closed (7 Dec 2026 UTC; qa-engineer; test plan 0.3.284)
Comment posted and the issue closed as completed through the `gh` CLI: DEF-187 is CLOSED (DL-627 (2)), Jira AQP-553 Done.