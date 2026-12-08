# DEF-187: `master` push `e2a2670e` went red on shard 2: `estimate-treatments.spec.ts:220` [tablet] failed both attempts, `:165` [tablet] and `remove-price.spec.ts:256` [mobile] failed attempt 1, all by the 30 s test time-out

> **Logged 2026-12-07 by qa-engineer** while reading the `master` push run for the standing watches (a `master` push CI run that ended red). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | `estimate-treatments.spec.ts` AC-3, AC-4, AC-5 (Treatment / Color), cases :165 and :220; `remove-price.spec.ts` AC-4 (wrong password), case :256 |
| Severity | **Sev-3 Moderate, provisional** (qa-engineer; master grades). Fails closed (a red required check on `master`); each case passes in other runs; no wrong result is shown to a person as far as the evidence shows. **Re-grade** if the cause turns out to be product (a request that hangs on the server) |
| Priority | P2 (it turned a `master` push red; Jira Medium) |
| Type | **Test (probable), product not excluded**; the cause is not known |
| Status | **REOPENED, re-typed as a test budget item (DL-637 (1)); to become FIXED at #1012's squash, not Closed (DL-642 (e)).** Earlier: **REOPENED on the DL-632 (d) line (7 Dec 2026; qa-engineer; for master's word): `estimate-treatments:220` [mobile] read 24.0 s raw on the `e20c4687` push at draw 0.972, 24.7 s at a draw of 1.0; `:165` [mobile] 20.3 s at 1.0. No attempt-1 failure.** Earlier: **CLOSED (2026-12-07; qa-engineer) on master's DL-627 (2):** the bar "attempt 1 under 25 s at their widths on a `master` push" is RAW; met on `3098c9ec` (highest raw 19.7 s; no failure in the family since `e2a2670e`). DL-608 (2)'s regrade trigger survives closure: an attempt-1 failure in the family on a `master` push reopens it the same day. |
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

## The `master` push 47848004901 (`e20c4687`): the family at three widths; the DL-632 (d) line is reached at [mobile] (7 Dec 2026 UTC; qa-engineer; test plan 0.3.288; CI job logs of run 47848004901 read with `gh`, nothing run or re-run, no local browser, DL-233)
All three cases passed attempt 1 at all three widths; no failure in the family. draws against `bb719000` (DL-599 (4); `leave-guard-history` excluded as the spec under study; all-matched figures within 0.002): shard 1 **0.972**, shard 2 **1.077**, shard 3 **1.042**, shard 4 **1.037**. Raw / norm to draw 1.0 (raw / draw) / projected to 1.65, [mobile] / [tablet] / [desktop]: **`estimate-treatments:165`** 19.7 / 13.4 / 10.4 s raw, **20.3** / 12.4 / 10.0 s at 1.0, 33.4 / 20.5 / 16.5 s; **`:220`** 24.0 / 18.6 / 11.3 s raw, **24.7** / 17.3 / 10.9 s at 1.0, 40.7 / 28.5 / 18.0 s; `remove-price:256` 16.5 / 14.4 / 14.2 s raw, 15.3 / 13.8 / 13.7 at 1.0, 25.3 / 22.8 / 22.6 s. **DL-632 (d) reads DL-627 (2)'s 20 s line at a normalised draw of 1.0 and says a reading of 20 s or more at draw 1.0 reopens DEF-187 the same day (DL-608 (2)). `:220` [mobile] (24.7 s) and `:165` [mobile] (20.3 s) are over it, at a draw of 0.972, so QA reopens the record as the line is written.** Raw was 18.0 s (`:165`) and 19.1 s (`:220`) on `3098c9ec` (draw 0.943): per unit of draw `:220` is +22 % and `:165` +6 %. It is **not a stall** (no failure; the three cases run at pace, DL-608 (2)'s test is a wait at the time-out) and no regrade is proposed; the Sev-3 grade stands (type undetermined). **For master's word:** whether the reading reopens the record for the hardening window with DEF-184's list, or is noted against the line. Records only; nothing was filed or closed in Jira or GitHub by this step (AQP-553 is Done, #984 is closed).

## Master's DL-642: #1012 may squash; Fixed at the squash; the closing rule (7 Dec 2026 UTC; qa-engineer; test plan 0.3.290; records only, from master's DL-642 (commit `81a677d9`) as relayed; nothing run, no log read)
**#1012** (head `075bc8b1`, run 47881389004, fully green; `tests/e2e/estimate-treatments.spec.ts` and a new `support/signed-out-page.ts`; no `src`, no `ci.yml`): `:165` becomes a serial group of one (hook: page, treatment insert, `openForm`; case: the rest, unbroken); `:220` becomes a serial group with one hook and two cases (the split is kept, DL-642 (c)). Readings of record on the PR run: the worst unit is `:165`'s case at 18.9 s projected [mobile], every unit at every width at or under 25 s (before: 33.4 s and 40.7 s); the [mobile] draw was 0.715, under 0.8, so the pass is conservative. Stamps converted to `[AQP-553 phases]` (kept until the DEF closes). Squash by DL-641's procedure, one PR at a time after #1008.
**Status after the squash: FIXED, not Closed. QA marks it Verified and closes it on the first `master` push on which every unit passes attempt 1 at three widths, each at or under 25 s projected (DL-623).** A draw under 0.9 counts neither way; an attempt-1 failure always counts; no regrade. **An attempt-1 failure on a `master` push at a draw of 1.10 or less goes to master the same day, and for DEF-187 it also reopens the stall question (DL-608 (2)).** **Closing also needs the `[AQP-553 phases]` stamps removed by a one-file test-only PR, with the grep shown** (DL-634 (d) form).

| Step | By | Date | Ref |
|------|----|------|-----|
| Fixed (test-only; hook pattern; projections in the PR) | lane-def158 | at the #1012 squash | #1012, head `075bc8b1` |
| Verified and Closed (first qualifying `master` push; every unit attempt 1 at three widths, at or under 25 s projected) | qa-engineer | | |
| Stamp removal (`[AQP-553 phases]`, one-file PR, grep shown) | developer | | part of the closing condition |

## The `master` push 47956885037 (`ba5f586e`, #1007's squash): the family at three widths, before #1012 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.291; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233; **not a closing reading**)
draws against `bb719000` (DL-599 (4); `leave-guard-history` excluded): shard 1 **0.784**, shard 2 **1.283**, shard 3 **1.340**, shard 4 **1.233**. **Attempt 1 passed for all three cases at all three widths; no failure in the family** (DL-608 (2)'s stall question is not raised). **No `[AQP-553 phases]` line is on `master`** (0 lines in the four shard logs; #1012 is open, head `721ba2bd`): these are the pre-#1012 shapes (`:165` and `:220` still single cases), so they cannot Verify the fix. Raw / norm to draw 1.0 / projected to 1.65, [mobile] (`estimate-treatments` shard 1; `remove-price` shard 2) / [tablet] (shards 2 and 3) / [desktop] (shard 4):
- **`estimate-treatments:165`** 11.4 / 16.1 / 17.3 s raw, 14.5 / 12.5 / 14.0 s at 1.0, 24.0 / 20.7 / 23.2 s projected.
- **`estimate-treatments:220`** 15.8 / 19.8 / 15.9 s raw, **20.2** / 15.4 / 12.9 s at 1.0, 33.3 / 25.5 / 21.3 s projected. `:220` [mobile] is again at DL-632 (d)'s 20 s line at a normalised draw of 1.0 (24.7 s on `e20c4687`), at a draw of 0.784, where the norm is less reliable; the record is already reopened and typed a test budget item (DL-637 (1)); nothing new is triggered.
- **`remove-price:256`** 24.9 / 23.5 / 17.3 s raw, 19.4 / 17.5 / 14.0 s at 1.0, 32.0 / 28.9 / 23.2 s projected. [mobile] is **19.4 s at 1.0, just under the 20 s line** (15.3 s at 1.0 on `e20c4687`: +27 % per unit of draw; 16.5 s raw then, 24.9 s now).
- **Same file, not on this record's list: `remove-price.spec.ts:300`** (the 409 case) 29.1 / 21.2 / 17.1 s raw, 22.7 / 15.8 / 13.9 s at 1.0, 37.4 / 26.1 / 22.9 s projected: **[mobile] passed attempt 1 at 29.1 s, 97 % of its 30 s budget** (shard 2, test 35, 2.5 minutes into the shard, draw 1.283; no `slow()` in the file). No rule names `:300`; it is recorded for master's information and goes on the watch list with the family (DL-642 (e)).
The push is not clean for RISK-031 (DL-645). Closing rule unchanged (DL-642 (e)): Fixed at #1012's squash, Verified on the first `master` push on which every unit passes attempt 1 at three widths at or under 25 s projected; the `[AQP-553 phases]` removal PR follows.

## Master's DL-647 (6): `remove-price.spec.ts:300` [mobile] on the near-budget watch list, with a pre-stated DEF trigger (8 Dec 2026 UTC; qa-engineer; test plan 0.3.292; records only, from master's DL-647 (commit `4c44ea7f`) as relayed; nothing run)
`remove-price.spec.ts:300` (the 409 case) [mobile] passed attempt 1 at **29.1 s raw** on `ba5f586e` (shard 2, draw 1.283; 97 % of its 30 s budget; see the section above). **It is on QA's near-budget watch list now. Pre-stated trigger:** **an attempt-1 failure of `:300` on any run, or a second raw reading of 25 s or more on a `master` push, opens a DEF** (Sev-3, "Test, product NOT excluded", because removing a price is a data action; cause step first). The first raw reading of 25 s or more is the 29.1 s above. QA reads `:300` at three widths on every `master` push read until G8 (raw, at 1.0, projected). The same file's `:256` stays under this record's DEF-187 line (19.4 s at 1.0 [mobile] on `ba5f586e`).
