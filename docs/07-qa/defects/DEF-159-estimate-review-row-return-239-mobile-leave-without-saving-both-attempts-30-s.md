# DEF-159: `estimate-review-row-return.spec.ts:239` [mobile] (QLT-811-01: a row added with the guard armed, "Leave without saving") failed both attempts at the 30 s budget on #868's run; provisional Sev-3, type undetermined, product not excluded (Jira AQP-515, GitHub #872)

| Field | Value |
|-------|-------|
| Story / AC | AQP-488 / #811 (DEF-131 stage 2T), the Lead's island with the leave guard; `tests/e2e/estimate-review-row-return.spec.ts` "The island follows the address and the leave guard still asks > QLT-811-01: a row is added (and opens) with the guard armed, text is typed in it, Back asks with that row and its text, and 'Leave without saving' leaves the page" (`:239`). The guard's "Leave without saving" path is DEF-149's ground (AQP-506) |
| Severity | **Sev-3 Moderate, provisional** (DL-518 (B)). It is a guard case, §9 (2) ground, so the grade is held until a traced reading: a wrong landing would be DEF-149's class (Sev-2) and a loss of typed text Sev-1. Neither is shown: on the retry Back had asked with the row and the text |
| Priority | P3; hardening window; blocks no PR on its own (an unrelated PR may use R21-868's one re-run, DL-518 (A)) |
| Type | **Undetermined; product not excluded.** The budget reading is likely (a case already over 25 s at tablet, GitHub #871, on a shard that ran 32.3 min against 17 to 26 min), but it is not proven |
| Status | **Open, 2026-11-30 (logged on master's DL-518 (B)).** Cause step owed after the demo (below). **The final regression's one-time re-run clause does NOT cover `:239` until the trace reads budget (DL-518 (C))** |
| Jira / GitHub | [AQP-515](https://sankumar76.atlassian.net/browse/AQP-515) / [#872](https://github.com/sankumar76/Accucut-Quotation/issues/872) (labels bug, sev-3, ai-delivery, final-review; Jira also aiid-DEF-159, agent-qa-engineer, hardening-window, product-not-ruled-out). Relates to AQP-506 (DEF-149, Done), AQP-488 (#811), GitHub #871 (tech-debt: island cases over 25 s at tablet, DL-495 (5), DL-513) and AQP-512 (DEF-156, the same budget class). Searched first: JQL on `aiid-DEF-159`, 'estimate-review-row-return' and 'row-return', and a GitHub search: only #871, #852, #849 and DEF-156, none covers this failure |
| Found by / date | CI (#868's PR run 46340780253, attempt 1, shard 1); logged by qa-engineer, 2026-11-30, on master's DL-518 |
| Build / commit | #868's head `2aa78e34` (test-only, `leave-guard-history.spec.ts`; 0 behind `master` `ff7837d5`). `:239` is #811's case, on `master` since `ff7837d5` (push 12, clean, with `:239` passing). #868 changes neither that spec nor any `src` |
| Environment | GitHub-hosted runner, `Stage 12: E2E (shard 1 of 4)`, Playwright Chromium, project `mobile` (360 x 800), `next dev` |

## What failed (run 46340780253, attempt 1, shard 1 [mobile]: 653 passed, 1 failed, 2 flaky, 32.3 min)
| Case | Attempt 1 | Retry |
|------|-----------|-------|
| **`:239`** (QLT-811-01, add a row with the guard armed) | ✘ **30.6 s**, a bare `Test timeout of 30000ms exceeded.` (no failed locator) | ✘ **32.0 s**: `Test timeout of 30000ms exceeded.` inside `expect(page).toHaveURL(/\/queue$/)` at `:159` (in `backAsksWithTheTextStill`, called from `:245`), `Received string: ""` (the page was closed by the time-out) |
| `:219` (DEF-149: three rows chosen by their links before Back) | ✘ 31.5 s (test time-out) | ✓ 31.3 s (flaky) |
| `estimate-review.spec.ts:298` (AC-6, not calculated) | ✘ 30.2 s (`toContainText` of the read-only notice in `#row-inputs`, 15 s, then the test budget) | ✓ 24.4 s (flaky) |
**What the retry shows:** the steps of `backAsksWithTheTextStill` before line 159 passed (Back asked, with the row and its text, and "Leave without saving" was pressed), and the time ran out waiting for the landing. **What is not shown:** whether the page would have landed on `/queue`.

## The shard's draw (QA, against `31015cce`, median per-test ratio, matched by project, file and title)
Shard 1: **1.18** (first 4 minutes 1.14), 31.8 min log span, 1 `Error: aborted` line. Shards 2 to 4 of the same run: 1.00 (16.8 min), 1.20 (18.6 min), 0.88 (22.9 min), all green. So shard 1 was a moderately slow draw and by far the longest shard (the run's other shards took 17 to 23 min; push 12's shards took 17 to 26 min).

## Readings of `:239` and `:219` (CI Chromium, attempt 1, mobile / tablet / desktop, s)
| Run | `:239` | `:219` |
|-----|--------|--------|
| Run of record 46326287291 (`21cf08cd`) | 20.3 / 26.7 / 19.0 | 21.2 / 26.8 / 20.6 |
| `master` push 12 `ff7837d5` (CI 46340696986) | 18.9 / 26.1 / 17.6 | 19.0 / 27.0 / 18.4 |
| **#868's run 46340780253, attempt 1** | **30.6 (red) and 32.0 (red)** / 14.7 / 24.9 | **31.5 (red), 31.3 (retry)** / 15.6 / 24.5 |
At [tablet] both cases sit at 26 to 27 s on a normal draw, over the 25 s target (GitHub #871); at [mobile] they read 19 to 21 s on normal draws and 31 to 32 s on this shard. (A retry printed as a pass at 31.3 s is the reporter's own figure.)

## The R21-868 re-run (shard 1, attempt 2)
**The R21-868 re-run of shard 1 (run 46340780253 attempt 2, job 141603671633, 03:02Z to 03:24Z): `success`, 656 passed, 0 failed, 0 flaky, 20.8 min, draw 0.77 (first 4 minutes 0.76), 2 `Error: aborted` lines.** `:239` [mobile] 18.2 s, `:219` [mobile] 18.8 s and `estimate-review:298` [mobile] 20.9 s, all attempt 1. Every job of the run is now `success`, so #868 can merge on DL-516's terms. The green re-run at a draw of 0.77 against the red at 1.18 reads as load, but it does not decide the type: the traced cause step still stands (DL-518 (3)).

## Pre-ruled outcomes of the cause step (master, DL-518 (3))
**Owed after the demo** (DL-516's PC rule: queued after #868's two-engine pass and DL-517's `:82` step; one heavy process at a time; quiet gate): `:239` [mobile, 360] x5 on `master`, plain, one worker, `--trace on`, recording each step's time and **the URL reached after "Leave without saving"**.
- **(i)** every run that reaches "Leave" lands on `/queue`, and any red is a time-out spread over set-up: **budget**. The Bug is re-typed Test (load), Sev-3.
- **(ii)** any run lands somewhere other than `/queue` (a wrong landing, a second dialog or a reload): **a #811 post-merge defect of DEF-149's class, Sev-2**, fixed before G8 (§9 (3)); it comes to master the same day.
- **(iii)** any loss of typed text: **Sev-1**, G8-blocking, the same day.
**Meanwhile:** #871's split of `:239` and `:219` is owed before the final regression (lane 2, test-only, DL-499 (4)'s terms: no assertion removed, no time-out change, each part at or under 25 s as a target at three widths); because they are guard cases it also gets a lane 3 two-engine pass, which can follow its merge (DL-516's order). #811 is not reopened: it is merged, and this is a `master` item attributed to its cases.

## Fix route
The split of #871 (above); the cause step decides the type. No time-out, retry or budget change (DL-404).

## Records
Jira AQP-515 and GitHub #872 created 2026-11-30 and cross-linked; test plan 0.3.197; DL-518; DEF-149 (AQP-506), DEF-150 (AQP-507), DEF-156 (AQP-512), DEF-131 (AQP-488). CI logs read: run 46340780253 attempt 1 (shard jobs 141591659475, 141591659269, 141591659234, 141591659383), run 46326287291, run 46340696986.
