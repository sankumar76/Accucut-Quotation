# DEF-193: `aqp-65-qa.spec.ts:72` [desktop] ("[AQP-65 SCR-25] a "did not open" notice that would be off-screen is scrolled into view") reached the 30 s test time-out inside `page.waitForLoadState('networkidle')` (`:78`), after the 24-user set-up loop, on attempt 1 of a `master` push (`ba5f586e`); the retry passed in 14.2 s; type Test (budget and wait), Sev-3, P3

> **Logged 2026-12-08 by qa-engineer on master's DL-647 (2)** (the recurrence that test plan 0.3.231 named: "no DEF unless it recurs on a non-plant run"). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | STORY-01.04 (Jira AQP-65, "Admin creates and deactivates users; one Admin", Done): QA's own G7 check of SCR-25, the "did not open" notice brought into view (`revealNearest`). **No AC is shown to fail:** the case passed on retry and passes at the other two widths |
| Severity | **Sev-3 Moderate** (master, DL-647 (2)). It fails once and passes on retry; it fails closed (a time-out, no wrong value) |
| Priority | **P2** (Jira High, label `sev-3`; raised from P3 by master's DL-662 (7), 8 Dec 2026: at its 30 s limit on a `master` push and again on a PR run). Earlier: P3 (Jira Medium). Hardening-window item (CLAUDE.md section 9 (3)); owner: the next free lane |
| Type | **Test (budget and wait)** |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no route is chosen before it, and a change to the `networkidle` wait needs master's word |
| Found by / date | CI, `master` push run 47956885037, read by qa-engineer, 2026-12-08 |
| Build / commit | `master` `ba5f586e` (#1007's squash; the spec is untouched by it) |
| Environment | GitHub-hosted runner, Stage 12 shard 3 of 4 (job 147108983451), project `desktop` (1366 px), draw **1.340** against `bb719000` (`leave-guard-history` excluded), `next dev`, 4 workers, 30 s test time-out, one retry |
| Jira / GitHub | [AQP-560](https://sankumar76.atlassian.net/browse/AQP-560) (Bug; labels `ai-delivery`, `aiid-DEF-193`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; relates to AQP-65 and AQP-1) / [#1018](https://github.com/sankumar76/Accucut-Quotation/issues/1018) (labels `bug`, `sev-3`, `ai-delivery`, `final-review`); cross-linked |

## Steps to Reproduce
CI only (CLAUDE.md section 9 (5): no local browser). Stage 12 shard 3 of a `master` push; the case is test 512 of the shard, about 19 minutes in, on a runner at draw 1.34.

## Expected Result
The case creates 24 disposable people, opens the Users page, waits for the network to be idle, refuses the dialogs' code, presses Edit on the last person and sees the "form did not open" notice scrolled into view; it passes at each width inside 30 s.

## Actual Result
Attempt 1 [desktop] ended at **31.8 s** with `page.waitForLoadState: Test timeout of 30000ms exceeded` at `aqp-65-qa.spec.ts:78` (the `networkidle` wait after `openUsers`); the **retry passed in 14.2 s** (test 554, 01:07:46Z).

## Evidence
`master` push run 47956885037 (attempt 1), shard 3 job 147108983451, 8 Dec 2026 UTC:
- Attempt 1: test 512, finished 01:07:30.2Z, 31.8 s, `✘`. Error: `Error: page.waitForLoadState: Test timeout of 30000ms exceeded.` with the code frame at `:78` (`await page.waitForLoadState('networkidle');`); the lines before it are `:76` `await openUsers(page);` and the loop at `:75`. No `expect` call log, no `[WebServer]` line in the 01:06:50Z to 01:07:50Z window, no trace.
- Retry: test 554, 14.2 s, passed. Same push, same case: **4.6 s [mobile]** (shard 1, draw 0.784), **10.6 s [tablet]** (shard 2, draw 1.283); the other case of the file (`:43`, `@one-width`) ended just before at 01:07:10Z after 12.3 s (test 511).
- The 24 `createDisposableUser` calls (`:73` to `:75`) run in the test body, not in a hook, so they count against the 30 s test time-out; the retry's 14.2 s is the whole case, loop included.
- **History:** `:72` [desktop] flaked on #812's run (27 Nov 2026, test plan 0.3.113); both attempts failed in #940's plant run (4 Dec, test plan 0.3.231; read as plant-related, "no DEF unless it recurs on a non-plant run"). This push is its first sighting on a `master` push, so the 0.3.231 trigger has happened.

## What the log shows, and what it cannot show
The time-out was **in** the `networkidle` wait: at the 30 s mark the `:78` call was pending, so the 24-user loop (`:75`) and `openUsers` (`:76`) had both finished before it. **The log does not say how long each took**, so it cannot tell a slow set-up loop (24 sign-up calls on a runner at draw 1.34) from a `networkidle` that did not settle (the Users page, or another worker's activity on the shared server, keeping a request in flight). The retry's total of 14.2 s says only that the same case can finish in under half the time.

## Suspected Area (leads, not findings)
(a) The set-up loop: 24 `createDisposableUser` calls in one body, on a loaded runner, with the other three workers writing at the same time. (b) The `networkidle` wait at `:78`: it needs 500 ms with no request, and the page's own background requests, or a slow first load of the Users page (the development server compiles it on first use), can delay it. (c) A runner stall on a shard at draw 1.34. None is established.

## Cause step (master, DL-647 (2)), before any test change
Separate the two time sources: **step lines** (a label and `Date.now()` only, no behaviour change, as the `[AQP-557 phases]` form of DL-634 (d)) or the existing log, so that one run shows the loop's seconds, `openUsers`' seconds and the `networkidle` wait's seconds. **No route is chosen before that.** `networkidle` is the guard for the premise stated at `:77` ("the dialogs' code cannot arrive"), so **changing it needs master's word**; moving the 24-user loop into a hook, or lowering `PEOPLE`, is a different test change and also waits for the cause step. No test change, re-run or skip is made to `:72` before the cause step is written here. QA does not change code.

## Proposed re-grade triggers (QA's proposal; master has set none)
An attempt-1 failure of `:72` at any width on a second `master` push, or a both-attempt failure on any run, comes to master (Sev-3 stays until then; a both-attempt failure on a `master` push goes to master and the delivery lead the same day).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-560, GitHub #1018) | qa-engineer | 2026-12-08 | this record; DL-647 (2) |
| Cause step (loop against `networkidle`) | developer (hardening window, next free lane) | | |
| Route chosen | master | | |
| Fixed | developer | | |
| Verified (attempt 1 at three widths on a `master` push, inside its 30 s budget) | qa-engineer | | |

## The `master` push 47966054302 (`f12403c7`): `aqp-65-qa.spec.ts:72` did not recur (8 Dec 2026 UTC; qa-engineer; test plan 0.3.293; CI job logs read with `gh`, nothing run or re-run)
`:72` passed attempt 1 at all three widths: **5.0 s [mobile] (draw 0.685), 10.9 s [tablet] (1.309), 13.5 s [desktop] (1.295)** raw (7.3 / 8.3 / 10.4 s at 1.0); 13.5 s [desktop] against 31.8 s on `ba5f586e` (1.340) and 14.2 s on its retry. No failed or flaky line in `aqp-65-qa.spec.ts`. The record stays open for the cause step; this is a recurrence-free read, not a closing one.

## The `master` push 47971562232 (`1e2b5adf`): `aqp-65-qa.spec.ts:72` did not recur (8 Dec 2026 UTC; qa-engineer; test plan 0.3.295; CI job logs read with `gh`, nothing run or re-run)
`:72` passed attempt 1 at all three widths: **3.7 s [mobile] (draw 0.650), 8.4 s [tablet] (1.092), 15.0 s [desktop] (1.400)** raw (5.7 / 7.7 / 10.7 s at 1.0), in the slowest shard of the push. No failed or flaky line in `aqp-65-qa.spec.ts`. The record stays open for the cause step.

## The `master` push of `cbd917bf` (CI 47976224332): no recurrence (8 Dec 2026 UTC; qa-engineer; test plan 0.3.297; CI job logs read with `gh`, nothing run or re-run)
`aqp-65-qa.spec.ts:72` passed attempt 1 at all three widths: 5.2 s [mobile], 10.4 s [tablet], 9.1 s [desktop] raw (the case took 30 s on `ba5f586e` [desktop]). A third push without a recurrence.

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
No recurrence: `aqp-65-qa.spec.ts:72` passed attempt 1 at all three widths (6.9 s [mobile], 5.8 s [tablet], 11.4 s [desktop] raw). A fourth push without a recurrence.

## Reading of the `master` push of `3c340817`, and #1036's PR run (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; CI job logs of run 48091490326 read with `gh`, saved as `qa17-s1..4`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
No recurrence on the master push: `aqp-65-qa.spec.ts:72` passed attempt 1 at all three widths (5.6 s [mobile], 7.9 s [tablet], 10.3 s [desktop] raw). A fifth push without a recurrence. **PR-run sighting (not a `master` push, so the trigger above is not reached):** #1036's final run (48091529924, head `4c637d97`) had `:72` [desktop] reach the 30 s test time-out inside `page.waitForLoadState('networkidle')` (`:78`) on attempt 1 (30.8 s; shard 3, test 508, about 15 min in); the retry passed in 11.2 s. Time-out mode (a test limit ran out). Counted as a second PR-run sighting of the same line; no re-grade.

## DL-662 (7): priority P2 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.307; master's DL-662, docs commit `88b9e049`)
Master: a case that reached its 30 s limit on a `master` push (`ba5f586e`, DL-647 (2)) and again on a PR run (#1036's, 48091529924) is past DL-655's over-30 s ground. **DEF-193 is P2** (Sev-3, type Test; Jira AQP-560 High). Route unchanged: the cause step first, and any change to the `networkidle` wait needs master's word. **Owner: dev938, after DEF-198 and ahead of DEF-204.**

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; run 48099291695, logs `qa19-s1..4`; draws [mobile] 0.722 (low), [tablet] 1.147 / 1.273, [desktop] 1.200 / 1.028; nothing run, DL-233; no kill by name, DL-629 (3))
No recurrence on the push: `aqp-65-qa.spec.ts:72` passed attempt 1 at three widths (4.2 s [mobile], 7.6 s [tablet], 11.9 s [desktop] raw). **Priority P2 (DL-662 (7)).**

## Second `master`-push sighting: the push of `0a65d92b`; comes to master the same day (8 Dec 2026 UTC; qa-engineer; test plan 0.3.309; CI job logs read with `gh`, saved under the scratchpad as `qa20-*` and `r20c/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`aqp-65-qa.spec.ts:72` [desktop], CI run 48187458458 (push), shard 3 (draw 1.250), 17.6 min into the shard (23:50:16Z; began 23:32:35Z): **attempt 1 hit the 30 s test time-out inside `page.waitForLoadState('networkidle')` (`:78`), 31.7 s**; the retry passed (13.8 s). **This is the second attempt-1 failure of `:72` on a `master` push** (first: `ba5f586e`, DL-647 (2)), the trigger QA proposed above ("an attempt-1 failure of `:72` at any width on a second `master` push comes to master"). It is time-out mode. DEF-193 is P2 (DL-662 (7)), owner dev938 after DEF-198; the cause step comes first and a change to the `networkidle` wait needs master's word. (Earlier sightings: #812's and #940's runs, and #1036's PR run 48091529924.)

## FIRST DL-666 measuring push: `bfcb4089` (CI 48215440531) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.313; nothing run or re-run, DL-233)
`aqp-65-qa.spec.ts:72` passed attempt 1 at three widths (4.4 s [mobile], 5.6 s [tablet], 6.0 s [desktop]); no `networkidle` time-out.

## SECOND DL-666 measuring push `9016d8f9` (CI 48223743833) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.314; nothing run or re-run, DL-233)
`aqp-65-qa.spec.ts:72` passed attempt 1 at three widths (3.5 s [mobile], 5.2 s [tablet], 5.5 s [desktop]); no `networkidle` time-out. Two measuring pushes, two passes at three widths each.

## Watch reading, `master` push `adf1966a` (CI 48229630953) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.316; nothing run or re-run, DL-233; no kill by name, DL-629 (3))
`aqp-65-qa:72` passed attempt 1 at three widths (5.3 s [mobile], 4.1 s [tablet], 6.0 s [desktop]). Three pushes in a row with no occurrence.

---
## First reading of the request print on `master`: the push of `33983d23` (CI 48251872339; batch 1, #1058's lines) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.322; CI job logs read with `gh`, saved as `r38/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`[AQP-560 requests]` lines print on `master` now (8 lines, attempt 1). **At "SCR-25 after the first load" every `networkidle` wait began with none in flight and ended quickly:** [tablet] 144 ms, [mobile] 46 ms, [desktop] 174 ms; **"AC-1 before the writes check" [desktop] ended after 1 ms, none in flight.** `aqp-65-qa.spec.ts:72` passed attempt 1 at three widths; no `networkidle` time-out, no named pending request. The cause step has its first readings on `master`: nothing to place yet; a failure with the print present is what decides the path.

---
## Prints on `02b6422d` (CI 48266190163) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.327)
No sighting. The unit (`aqp-65-qa.spec.ts:130`, "a did not open notice that would be off-screen is scrolled into view") passed attempt 1 at three widths ([desktop] 6.0 s, [tablet] 6.9 s, [mobile] 5.8 s). All 8 `[AQP-560 requests]` lines read "none in flight".

---
## Prints on `1e7ddb09` (CI 48296217230) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.329; the five shard logs of run 48296217230 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. The unit (`aqp-65-qa.spec.ts:130`) passed attempt 1 at three widths ([desktop] 4.8 s, [tablet] 4.9 s, [mobile] 4.9 s). All 8 `[AQP-560 requests]` lines read "none in flight".

---
## Prints on `bf40bb4f` (CI 48304089943) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.332; the five shard logs of run 48304089943 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. The unit (`aqp-65-qa.spec.ts:130`) passed at three widths ([desktop] 4.4 s, [tablet] 7.1 s, [mobile] 2.7 s). All 8 `[AQP-560 requests]` lines read "none in flight".

---
## Prints on `2d51342f` (CI 48309642043) and #1079's run (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.334; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. `aqp-65-qa.spec.ts:130` passed at three widths on both ([mobile] 3.4, [tablet] 7.6, [desktop] 3.5 s on the push). All 8 `[AQP-560 requests]` lines on the push (and all 8 on #1079's run) read "none in flight".

---
## Prints on `0a3266f2` (CI 48358278328) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.335; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. `aqp-65-qa.spec.ts:130` passed at three widths ([mobile] 5.6, [tablet] 6.4, [desktop] 3.4 s). All 8 `[AQP-560 requests]` lines read "none in flight".

---
## Prints on `41a4741c` (CI 48438649621) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.336; streamed, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. `aqp-65-qa.spec.ts:130` passed at three widths ([mobile] 2.9, [tablet] 7.8, [desktop] 5.4 s). All 8 `[AQP-560 requests]` lines read "none in flight".

---
## Prints on `02242e95` (CI 48443646461) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.337; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. `aqp-65-qa.spec.ts:130` passed at three widths ([tablet] 6.7, [desktop] 3.3, [mobile] 3.6 s). All 8 `[AQP-560 requests]` lines read "none in flight".

---
## Prints on `88f44441` (CI 48449399058) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.338; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
No sighting. `aqp-65-qa.spec.ts:130` passed at three widths ([desktop] 4.4, [tablet] 6.3, [mobile] 4.8 s). All 8 `[AQP-560 requests]` lines read "none in flight".
