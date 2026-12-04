# DEF-175: `unlock.spec.ts:206` [mobile] fails on attempt 1: `#review-approve` stays disabled through the 15 s wait at `:225` after Recalculate, then the 30 s test time-out; passes on retry (watch W-939; Test, Sev-3, DL-552)

> Logged 2026-12-04 by qa-engineer on master's DL-550 ("log the Test Bug NOW": W-939's trigger fired as DL-549 (4) wrote it). Read only: nothing was run or re-run, no local browser (DL-233). The cause step is reported in the section below; the `master` push reading of run 47360647937 is added as an update when that run completes.

| Field | Value |
|-------|-------|
| Story / AC | The Lead's review page, STORY-06.08 (Unlock) AC-2, AC-3, AC-7, AC-11: the case "an input changed after the unlock clears every figure but not BO; a Recalculate brings the estimate back to Prepared with Approve on" |
| Severity | **Sev-3 Moderate, confirmed on the scale by QA (DL-552, 4 Dec; it was provisional under DL-550).** Not a G8 blocker |
| Priority | P3 |
| Type | **Test** (DL-552: a duration tail on slow shards; product not excluded only as server load on a slow runner) |
| Status | **Open, on the watch (W-939) with a pre-agreed remedy and triggers; no change now (DL-552).** The DL-550 (4) hold on DEF-174 slice squashes is LIFTED (residual: a slice whose run of record fails `:206` on attempt 1 on a normal-speed shard comes to master before its squash); DL-551's merge freeze is unchanged |
| Found by / date | CI, read by qa-engineer, 2026-12-04 (first seen by master on #939's run of record 47352322773, DL-549 (4); second on #942's run 47360165492, DL-550 (1)) |
| Build / commit | Occurrence 1: PR run 47352322773 (`pull_request`, #939, head `04705655`). Occurrence 2: PR run 47360165492 (`pull_request`, #942, DEF-174 slice 3a, head `7f39024f`; the merge ref held `904011e9`, not #939) |
| Environment | GitHub-hosted runner, shard 2 of 4 (the slow shard: 28.5 min and 29.0 min against 20.2 and 20.8 min on `master` pushes), [mobile] project, 360 px |
| Jira / GitHub | Jira **AQP-541** (priority Medium) / GitHub **#945**. Labels: Jira `ai-delivery`, `aiid-DEF-175`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-3`, `final-review`, `test`, `watch-w939`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Jira: relates to **AQP-540** (DEF-174; the page the slices change). Also relates to #934, DEF-144 and DEF-140. |

## Steps to Reproduce (CI only; no local reproduction was attempted)
1. Run `tests/e2e/unlock.spec.ts:206` at [mobile] on the CI's shard 2 with the runner under load.
2. The case opens an approved estimate, unlocks it through the API, saves a canary quantity, reloads the page, then presses Recalculate (`:224`) and expects `#review-approve` to be enabled (`:225`, 15 s `expect`).

## Expected Result
After the Recalculate answer and the page refresh, the estimate is PREPARED with current figures, and `#review-approve` is enabled well inside 15 s.

## Actual Result
On attempt 1 `#review-approve` stayed `disabled` (`aria-describedby="review-approve-reason"`) for every one of 23 polls, until the 30 s test time-out ended the wait. The retry passed (22.7 s in run 47352322773; the passing retry in run 47360165492 followed at 15:07:57Z).

## Evidence
| | Occurrence 1 (#939's run of record) | Occurrence 2 (#942's run) |
|---|---|---|
| Run / job | 47352322773, shard 2 (job 145107696144) | 47360165492, shard 2 (job 145135216396) |
| Attempt 1 | failed, 30.3 s | failed 15:07:25Z, 30.4 s |
| Retry | passed, 22.7 s | passed 15:07:57Z |
| Shard duration | 28.5 min (2 flaky: this and one other) | 29.0 min (1 failed and 2 flaky overall: `approve.spec.ts:312` [tablet] on the DEF-144 watch is the other flaky) |
| Failure | `expect(locator('#review-approve')).toBeEnabled()` failed at `:225`, received disabled; 15 s `expect`, then "Test timeout of 30000ms exceeded" | the same |
| Server line | one `[WebServer] ⨯ Error: The destination stream errored while writing data.` (digest 3305231884) about 0.9 s after the test ended | the same, at 15:07:26.4Z |

## Cause step (DL-550 (3)): what is known so far
- **(a) `master` readings:** none in the 24 shard logs of the six `master` pushes up to `904011e9` (master, DL-549 (4)); QA re-read `47337464294` and `47330019337` shard 2: `:206` [mobile] passed on attempt 1 at 19.9 s and 19.0 s. **`master` push 47360647937 (`18121a2f`, the trim): `:206` [mobile] PASSED on attempt 1 in 20.6 s** (shard 2, 19.4 min, a normal shard); W-939 did not fire on the `master` push. Later pushes: to be added as an update when each completes.
- **(b) Server lines around the Recalculate click:** the only server line near the failure is the "destination stream errored" line, 0.9 s after the test's end. It is the connection closing as the test is torn down (the same line appears at other 30 s timeouts), not a cause. **The server log carries no request lines, so QA cannot say whether Recalculate's request was answered, or when.** The two failing runs uploaded no trace or page snapshot (a failure that passes on retry keeps none), so the `review-approve-reason` text in the failing snapshot is not available either.
- **(c) Code read (at `origin/master`):** `#review-approve` is the disabled button of `ApproveControl` (`review-actions.tsx`), drawn whenever `approveOffer` is null, that is, unless the status is PREPARED with `costs.state === 'current'`, a calculation id and a total. After a press, `RecalculateButton` (`recalculate-button.tsx`) fetches its client by a bare `import()` on the first press, sends the request, then `router.refresh()` inside a transition; the page is redrawn by the server. So Approve stays disabled if the first-press chunk fetch fails or lags, if the Recalculate answer is late, or if the refresh has not landed. **None of the four DEF-174 slice PRs (#935, #941, #942, #938) touches `review-actions.tsx`, `recalculate-button.tsx`, `approveOffer` or the refresh;** they change the Lead's tree on the same page (`review-tree-editor.tsx` and its neighbours) and add a status read of the tree the page already reads for the seed. #939 changed only the row toolbar (`row-actions.tsx`, `row-actions-body.tsx`). Both failing runs had disjoint code (the trim; slice 3a without the trim). **No rule or refresh change was found; a slower page on shard 2 cannot be excluded.**
- **(c, continued) The slice developer's code read of #935, #941 and #942 (relayed by the orchestrator, 4 Dec; QA has not re-done it):** none of the three touches what keeps `#review-approve` disabled, which is `approveOffer(status, costs, customerName)` in `review-actions.tsx` (on only for a Prepared estimate whose figures are `current`, fed by the page read and refreshed by the Recalculate button's own page refresh). A diff of each branch against `master` shows changed source only in the tree rows and legends, the form look, and the page props and blocks; a grep of the added and removed lines of all three for approve, recalculat, router.refresh, review-refresh, reviewSaveGate, figuresCurrent and TOTALS_OUT finds 0 lines. The only island effect is one extra `completeness` read from the seed's tree (no new request) plus extra foot elements. **Slice 3b (#938) was not covered by that read.** QA's own check of #938 reached file names and the changed lines of four files only (it changes more files than the other slices: the review-edit shell, the tree column and `parts-tree-area.tsx`), so 3b is not cleared; the developer's read of 3b is still to be asked for.
- **(d) The case's own duration on passing runs:** [mobile] 19.9 s and 19.0 s on normal shard 2 (20.2 and 20.8 min), 22.7 s on the retry on slow shard 2; [tablet] 13.1 to 17.3 s; [desktop] 11.9 to 24.6 s (24.6 s on a slow shard 4, 27.6 min). The case uses about two thirds of its 30 s budget at [mobile] on a normal shard, and its last step waits 15 s after setup; on a slow shard, setup alone can take half the budget, which leaves the Recalculate answer less than the 15 s the `expect` names.
- **Reading so far:** the same signature as DEF-144's `approve.spec.ts:312` and DEF-140 on a slow shard (a long case at [mobile], then the budget), but a product effect on the Lead's review page is not excluded because the case's last step is the one a slower page would break. QA will not call it load until the `master` readings are in.

## Master's ruling and the watch triggers (DL-552, 4 Dec; QA confirmed the Sev-3 on the scale)
- **Type Test, Sev-3 Moderate confirmed; not a G8 blocker.** Scale (test plan section 6): Sev-3 fits, because no product symptom was seen (no price, data or cost effect, no AC failing in the product), the retry passed both times, and both failures ended at the 30 s test budget on slow shard 2 (28.5 and 29.0 min against about 20 min for the other shards of the same runs) while the 15 s `expect` at `:225` was still waiting. Sev-2 does not fit (nothing shows an AC or WCAG AA failure on the page); Sev-4 does not fit (a first-attempt failure on a gating watch costs a CI retry and a read each time). The only product angle left is server load on a slow runner; an after-G8 profile (the Recalculate request time against the test's start) tells the server's share from the runner's.
- **No budget change now.** **Pre-agreed remedy:** `test.slow()` on `unlock.spec.ts:206` only (as `estimate-tree.spec.ts:484` has), in its own tests-only PR under F1, no other wait, retry or time-out change; proof: `:206` on attempt 1 at three widths on the run of record and on the next two `master` pushes. **It fires on ANY of:** (a) an attempt-1 failure on a `master` push; (b) an attempt-1 failure on a normal-speed shard (within 1.1x of the same run's other shards); (c) three passing readings of 25 s or more (the DL-267 line); (d) two more PR-run failures before G8. **A failure ended by anything other than the 30 s budget cutting off the `:225` wait** (for example the 15 s `expect`, or a different line) is not covered by the remedy and goes to master the same day.
- **DEF-174 hold lifted (DL-552 (3)).** Residual: a slice whose run of record fails `:206` on attempt 1 on a normal-speed shard (trigger (b)) comes to master before its squash. DL-551's merge freeze is unchanged.
- **Watch log (QA reads (a) to (c) on every run; (d) counts PR runs):** `master` pushes: 47337464294 19.9 s, 47330019337 19.0 s, 47360647937 20.6 s, all [mobile] attempt 1, none failed. PR failures so far: 47352322773 and 47360165492 (both on slow shard 2, before this ruling; (d) counts "two more" from DL-552). Readings of 25 s or more: none passing at [mobile] (22.7 s on a slow shard's retry).
- **Update (4 Dec, two more PR runs):** #935's run 47372538785: `:206` [mobile] 24.1 s on attempt 1 (28.0 min shard 2). **#940's PLANT run 47372605724 (CSS plant): `:206` [mobile] FAILED on attempt 1 at the 30 s test timeout (30.3 s; shard 2, 31.0 min against 23.3, 19.3 and 20.0 min) with no `expect` call log in the shard summary, so the `:225` wait is not confirmed as the cause; the retry passed at 25.6 s** (one passing reading of 25 s or more, trigger (c)). Sent to master the same day (DL-552); whether a plant run counts toward trigger (d) is master's call.

## Suspected Area (optional)
`tests/e2e/unlock.spec.ts:206` (setup length at `:206` to `:224`, the 15 s `expect` at `:225` against the 30 s test budget); the Recalculate path on the review page (`recalculate-button.tsx`, the first-press `import()`, the refresh). If the readings show load only: master rules the Bug's lane (DL-550 (4)); if a product cause shows in a slice, that slice fixes it before its squash (DL-466).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on W-939's trigger, cause step reported in part | qa-engineer | 2026-12-04 | DL-550; this record |
| `master` push readings added (47360647937 and later) | qa-engineer | | update to this record |
| Cause decided (load, Test) and lane ruled; hold lifted; remedy and triggers pre-agreed | master | 2026-12-04 | DL-552 |
| Fixed (only if a trigger fires: `test.slow()` on `unlock.spec.ts:206`, own tests-only PR) | developer | | |
| Verified | qa-engineer | | |
