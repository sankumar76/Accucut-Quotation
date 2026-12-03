# DEF-165: The scheduled Nightly on `master` has had "Capacity and latency (NFR-010, NFR-011)" and "Lighthouse reference run" red every night since 1 Dec (load run: HTTP 422 CALCULATE_BLOCKED; Lighthouse: 404 on `/estimates/Q-2099-0002/costs/1`), so there is no NFR-009, NFR-010 or NFR-011 reading at the `master` head (Jira AQP-531, GitHub #911)

| Field | Value |
|-------|-------|
| Story / AC | No story. NFR-009 (Lighthouse key screens, STORY-10.10 / AQP-169, G8-C-NFR9, GitHub #485 closed) and NFR-010 / NFR-011 (load, capacity and volume run, STORY-10.09 / AQP-371, GitHub #573 closed). Origin of the break: the CR-02 changes of 30 Nov (AQP-516 #879 and #884, AQP-517 #873, AQP-518 #881), suspected, not shown |
| Severity | **Sev-2 Major, provisional** (QA's grade). Reasons: (1) these two jobs are the only measurement of NFR-009, NFR-010 and NFR-011 at the `master` head, and the final regression and the G8 recommendation need a reading there (GitHub #573 and #485 were closed on exactly these jobs); (2) they have been red two nights running and neither is a required check (branch protection requires only "Stages 1 to 11"), so nothing signals it; (3) CLAUDE.md section 9 item 3 fixes every Sev-2 in the hardening window. **Not Sev-1:** no data, cost (NFR-002), security or customer-facing effect is shown. **Not Sev-3:** a missing NFR measurement at the release head is a G8 evidence gap, not a cosmetic or one-off test fault. Re-grade to Sev-3 if the 422 is shown to be a harness-only fault and both jobs are green again before the final regression |
| Priority | **P2.** Target: **final regression / hardening window, before G8.** The Lighthouse half is a one-line, trivial change that is ours |
| Type | **Test** (the nightly harness: the key-screen address and the load run's data). **Product excluded for the 422 (DL-536 (5), 3 Dec):** the same product code answers Calculate 200 once the seed types the assemblies' required fields (DL-533 (5) concurred on the cause). The question "should a blank assembly block Calculate?" stays where DL-533 (2) (b) (ii) and (5) put it. Earlier: product not excluded until the blocking fields were read |
| Status | **Open, Sev-2 PROVISIONAL (2026-12-03, DL-536 (5), test plan 0.3.216): neither closed nor re-graded.** #912's PR-head Nightly (run 47142050060, head `bf44b6d7`) has both jobs green with figures (below), but AC-A asks for a green **`master`** Nightly and AC-E for QA's record of it. **Closes when #912 is squashed, the orchestrator has dispatched the Nightly on `master` (or the next scheduled night runs), both jobs are green with figures, and QA has recorded them with the run ID and head.** QA is to be sent the run ID. If either job is red on that run, master re-reads it the same day. Earlier: New (filed 2026-12-03; QA read CI logs with `gh` only, ran no test and no build) |
| Jira / GitHub | [AQP-531](https://sankumar76.atlassian.net/browse/AQP-531) / [#911](https://github.com/sankumar76/Accucut-Quotation/issues/911) (GitHub labels bug, sev-2, ai-delivery, ci; Jira labels ai-delivery, aiid-DEF-165, agent-qa-engineer, hardening-window, bug, sev-2, ci, test, final-review; Jira priority High; linked "relates to" AQP-1) |
| Found by / date | qa-engineer, 2026-12-03, on the orchestrator's request to find out whether the red Nightly was tracked |
| Build / commit | Nightly 46702545544 on `master` e4d7e6dd (1 Dec) and 46987713808 on `master` 371cf89e (2 Dec). Last green for both jobs: 46394393193 on 037f82b2 (30 Nov) |
| Environment | GitHub-hosted `ubuntu-24.04` runner, Postgres 17 service, the `next start` production build with the invented volume data of `scripts/seed-lighthouse-data.ts` (500 customers, 25,000 rates, 200 materials, 300 queue tasks, two estimates of 500 parts, one calculated). Scheduled run (event `schedule`) |

## Steps to Reproduce
1. Open the run of 1 Dec or 2 Dec in the Actions tab: https://github.com/sankumar76/Accucut-Quotation/actions/runs/46702545544 or https://github.com/sankumar76/Accucut-Quotation/actions/runs/46987713808.
2. Open the job "Capacity and latency (NFR-010, NFR-011)", step "Load, capacity and volume run (NFR-010, NFR-011)", and read the last lines.
3. Open the job "Lighthouse reference run", steps "Lighthouse, Wi-Fi profile (pass or fail)", "Lighthouse, Slow 4G profile (report only)" and "Summary (LCP, TBT, benchmarkIndex, Chromium version)".
4. Compare with the run of 30 Nov (46394393193), where both jobs are green.

## Expected Result
Both jobs finish green on `master`, and print their measured figures (the 25-user load, capacity and volume readings for NFR-010 and NFR-011; LCP and Total Blocking Time of the five key screens for NFR-009).

## Actual Result
- **Capacity and latency:** the load run stops at its Calculate press: `load run failed: pressing Calculate answered HTTP 422 (CALCULATE_BLOCKED), expected 200`. The route log line is `POST /api/v1/estimates/[id]/calculate status 422 code CALCULATE_BLOCKED "route refused"`. No figure is printed.
- **Lighthouse reference run:** four key screens are measured (`/queue`, `/assign`, `/masters/customers`, `/estimates/Q-2099-0001`). The fifth, `http://localhost:3000/estimates/Q-2099-0002/costs/1`, fails at "Run #1": `ERRORED_DOCUMENT_REQUEST ... (Status code: 404)`, `Lighthouse failed with exit code 1`. The Wi-Fi step fails, and the Slow 4G and Summary steps fail with it.
- Both nights are the same.

## Failing jobs, night by night (the whole Nightly)
| Night | Run | Failing jobs |
|---|---|---|
| 6 Nov | 42184012235 | CI feedback time (isolated; 7 to 14 Nov green) |
| 15 Nov to 29 Nov (15 nights) | 43691700905, 43827548147, 44053417462, 44267833415, 44490538538, 44703275771, 44884087674, 45000631649, 45143360826, 45379138587, 45589276473, 45792571776, 45975588483, 46127951354, 46244062119 | CI feedback time only |
| 30 Nov | 46394393193 | CI feedback time; Sweep, keyboard flows and browsers (`keyboard-flows.spec.ts:154`, 2 failed and 173 passed) |
| 1 Dec | 46702545544 | CI feedback time; **Capacity and latency**; **Lighthouse reference run** |
| 2 Dec | 46987713808 | CI feedback time; **Capacity and latency**; **Lighthouse reference run** |

First red night of the whole Nightly streak: **15 Nov** (first run 43691700905: p95 13 m 06 s, median 10 m 45 s over 9 runs, against 10 m and 6 m). First red night of the two jobs of this defect: **1 Dec**.

## Already tracked (not part of this defect)
- **CI feedback time** (2 Dec: p95 31 m 35 s, median 28 m 21 s over 10 runs): frozen and accepted under CLAUDE.md section 9 item 4, DL-286 (a, b, c), DL-504, DL-519 (D), RISK-023, GitHub #328 (the window counts fewer than 20 runs) and post-G8 item PG-CI-1; named in the G8 recommendation as G8-C-CI. Not duplicated here.
- **Sweep `keyboard-flows.spec.ts:154` (30 Nov):** a deterministic test defect from #811's new "Actions for ..." group (substring match of the name "Actions"), ruled in DL-519 (C); the exact-name locator landed in #877 (6c0917d1) before the 1 Dec run, and the sweep is green on 1 and 2 Dec. No further action.

## Evidence
- Run 46987713808, job "Capacity and latency (NFR-010, NFR-011)", 2026-12-02T22:45:01Z: `load run failed: pressing Calculate answered HTTP 422 (CALCULATE_BLOCKED), expected 200`. Run 46702545544, 2026-12-01T17:25:35Z: the same line.
- Run 46987713808, job "Lighthouse reference run", 2026-12-02T22:47:52Z to 22:48:08Z: `Running Lighthouse 5 time(s) on http://localhost:3000/estimates/Q-2099-0002/costs/1`, then `Status code: 404`. Run 46702545544, 2026-12-01T17:28:37Z to 17:28:53Z: the same.
- The seed step of the same job succeeded on 2 Dec: `seed-lighthouse-data: the data was made (500 customers, 25,000 rates, 200 materials, 300 queue tasks, two estimates of 500 parts, one calculated).` So the seed's own Calculate passed; the cost-details page is what answers 404.
- `lighthouserc.cjs` line 40 (on `origin/master`): `{ path: '/estimates/Q-2099-0002/costs/1', role: 'ADMIN' }`. `scripts/seed-lighthouse-data.ts` line 132: depth 1 is made a `MAIN_ASSEMBLY`, a depth-2 node with a child a `SUB_ASSEMBLY`, every other node a `PART`.
- Commit `588d0274` (#884, AQP-516, CC2-01): "an assembly recorded with no outputs has no cost details: a 404 ... `if (Object.keys(stored.outputs).length === 0) throw new NotFoundError()`", and its message names the rule of CR-02 item 1 (#879): an assembly row of a calculation is recorded with no outputs.
- Commits on `master` between the last green head (037f82b2) and the first red head (e4d7e6dd), which QA read by title only: #873, #874, #876, #878, #879, #881, #884 and others.

## Suspected Area (optional)
1. **Lighthouse (probable, one line):** the fifth key-screen address points at row 1 of the calculated estimate, which the seed makes a Main Assembly; since #879 and #884 that row has no cost details and the page is a 404 by design. Name a Part row of `Q-2099-0002` instead (the Slow 4G, Wi-Fi and summary steps then run), keep `tests/unit/lighthouserc.test.ts` and `tests/unit/lighthouse-data.test.ts` tying the address to the seed, and check the role and the row against the cost-details page's own rule for which rows have a link (`rowsWithoutDetails`, #884). QA read this from the files; it has not been run.
2. **Load run (not pinned):** the 422 is a blank-input block. The log does not show which fields. The load script's typing was changed by #881 ("the load script types only into rows that take a value"), and the assembly rules by #879 and #873, so a row the new rules treat as needing a value (or a new Sub-Assembly nesting) may be left blank. First step for the developer: print the 422 body's blocking nodes and fields in the load run's failure line (a log-only change), then decide whether the harness or the product is wrong. Do not weaken the Calculate rule or the load run's expectation of 200.

## Acceptance checks (for the fix; QA verifies each)
1. **AC-A (green with figures).** A Nightly run on `master` (workflow_dispatch or the next scheduled night) has both jobs green, and each prints its readings: the NFR-010 and NFR-011 figures from the load, capacity and volume run, and LCP and TBT for the five key screens.
2. **AC-B (the cost-details key screen is real).** The fifth key screen opens a row that has cost details (a Part of the calculated estimate), for the role named in `lighthouserc.cjs`; the unit tests that tie `lighthouserc.cjs` to the seed pass unchanged in meaning.
3. **AC-C (load run).** The load run's Calculate answers 200. If a 422 is a real block, the failure line names the blocking nodes and fields (no secrets, invented data only).
4. **AC-D (nothing loosened).** No job, step or check is removed, no threshold raised, no `continue-on-error` or `if:` added to hide the red, and the required status checks on `master` are unchanged.
5. **AC-E (recorded).** The NFR-009, NFR-010 and NFR-011 figures of that green run are written into the final regression report (QA) with the run ID and head.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |

## Update 2026-12-03, final regression (qa-engineer; test plan 0.3.213)
- **Nightly 47136314214** (dispatched on `master` `e2483eb6`, after #910): both jobs red again with the same two signatures. #910 changed neither.
- **#912's Nightly PR run 47137303223** (head `b697d14e`): "Lighthouse reference run" is **green** (the Part-row address fixes that half). "Capacity and latency" is still red, and #912's new log lines name the blocked rows: `72 nodes blocked; by kind: SUB_ASSEMBLY 44, MAIN_ASSEMBLY 28; by field: five fields x72`.
- **Reading, from the code only (nothing was run):** an assembly keeps eight fields (CR-02), and Calculate still needs the required ones among them (`src/lib/estimate/calculate-check.ts`, scope from `assembly-fields.ts`). The load seeder `tests/perf/load/seed-estimates.ts` writes values only to `writableParts`, which skips every assembly (`!isAssemblyKind`). The 72 assembly rows therefore keep their in-scope required fields empty and Calculate answers 422. That is a harness fault (type Test). The product's check works as designed. The product exclusion is reasoned from the code and is proved only when the capacity job is green on a fix.
- **Still open, Sev-2 provisional.** Closes when both jobs are green on a `master` Nightly and QA has read one NFR-009, NFR-010 and NFR-011 figure set at a head that holds #910. Suggested fix: the seeder fills each assembly's own required fields (Part Model, Material in Drawing, Material Considered, Treatment / Color, Qty / Assy), then re-run the Nightly on #912.
- **Waiver candidate?** Only with the delivery lead's word, and not recommended: the figures are the only NFR-009/010/011 reading at the head. If waived, G8-C-NFR9 and G8-C-NFR10 (b) would rest on the rehearsal-machine readings (P10) and the last green Nightly of 30 Nov (`46394393193`, `037f82b2`) alone.

## Update 2026-12-03, #912's Nightly (qa-engineer; DL-536 (5), (6); test plan 0.3.216; records only: the figures are the orchestrator's brief, which match DL-536's; QA read no job log in this step and ran nothing)
**Run 47142050060** (PR #912, AQP-531; head `bf44b6d7` on merge base `e2483eb6`; attempt 1, `pull_request`; its merge ref carries the frozen head's `src`): "Capacity and latency (NFR-010, NFR-011)" and "Lighthouse reference run" both **success**. "CI feedback time" `failure` is the accepted, non-required DL-286 job (G8-C-CI). Runner AMD EPYC 7763 x 4, 15.6 GB (DL-536). **This is a PR-head reading. It does not close AC-A or AC-E.** #912 changes eight harness files and nothing under `src/`, `prisma/`, `deploy/`, packages or `next.config.*` (master, DL-536 (1)).

| Reading (p95 ms; limit 500 ms) | At 25 users | At 25 users with an export running (AC-4) |
|---|---|---|
| Queue | 28 | 217 |
| Parts tree | 83 | **437** (87 % of the line; max 543) |
| Part form | 24 | 69 |
| Cost details | 60 | 251 |
| Part save | 42 | not reported |
| Customers list (NFR-011) | 95 | n/a |
| One customer (NFR-011) | 155 | n/a |

- **Export:** p50 2,587 ms and p95 2,897 ms over 11 builds of 500 parts with 50 pictures (reported only; it closes neither G8-C-NFR10 (b) nor PRF-F-04).
- **Errors:** 0 at 25 users. At 50 users all lines are reported and none judged (DL-536: costs review p95 546 ms).
- **Lighthouse (cost screen `costs/1.1.1`), LCP / TBT ms:** Wi-Fi **384 / 86** (pass-or-fail profile; within LCP 2 s and TBT 200 ms); Slow 4G **1,182 / 137** (report only). Per DL-536 the other Wi-Fi lines are `/queue` 313 / 5, `/assign` 293 / 0, customers 291 / 35, workspace `Q-2099-0001` 194 / 30, `/about` 192 / 0; benchmarkIndex 2,850 (9.8 % from B0, comparable).
- **Margin note, not a finding (DL-536 (4)):** the tree read during an export is 437 ms (396 ms on 30 Nov). If the `master` Nightly reads any judged line over its limit, it is a new defect (DL-276 (4)) and comes to master the same day.
- **What this changes:** AC-B (the fifth key screen is a Part row) and AC-C (Calculate answers 200) are met on the PR-head run; AC-D (nothing loosened) is master's reading of the diff (no workflow, job, step, threshold, `continue-on-error`, `if:` or required check changed). **AC-A and AC-E wait for the `master` Nightly.** Regrade: none; Sev-2 provisional stays (its open item is the Sev-2 reason itself, a reading at the `master` head).
- **G8 conditions (DL-536 (6)):** G8-C-NFR9 is met in substance (all five key screens inside LCP 2 s and TBT 200 ms, Wi-Fi) and closes formally when QA confirms the figures against the `master` Nightly's Lighthouse log. G8-C-NFR10 (a) was met on DL-407 and is untouched; **G8-C-NFR10 (b) is still owed** (rehearsal P10); PRF-F-04 (#575) and G8-C-PRF811-NFR9 stay open. T5 is read on the `master` Nightly and does not fire if it is green by the end of Sat 5 Dec. PRF-G-01 closes at #912's squash (master, DL-536 (4)); QA records the figures above with the run ID and head.
