# DEF-183: `masters-table-actions.spec.ts:409` (SCR-14 Users axe scan of the forced table, DEF-021, AQP-245 AC-5) runs near its 30 s budget and timed out at 1024 and 1366 px on a slow shard

> **Logged 2026-12-06 by qa-engineer under master's DL-583 (2). Read only: the job logs were read with `gh`; nothing was run, no local browser (DL-233).** Sev-3, type Test (near-budget), for the hardening window.

| Field | Value |
|-------|-------|
| Story / AC | STORY-10.21 (AQP-245, Done) AC-5: the axe scan of the forced table on SCR-14 Users; DEF-021 (the Edit button outside the visible table, 768 to 1270 px); DEF-047 (AQP-376, the same cases split out of the layout case, closed 2026-11-20) |
| Severity | **Sev-3 Moderate.** No product path is shown: the cases passed at 768 px on the run that failed, and every width passes on `master`. A time-out of a test, not a wrong result. Master graded it in DL-583 (2) |
| Priority | P3 (Jira Medium; labels `sev-3`, `test`, `near-budget`, `hardening-window`, `final-review`) |
| Type | **Test (near-budget).** `#941` (DEF-174 slice 2) has no code path to SCR-14 (master's import-graph read, DL-583 (1)) |
| Status | **New / Open (2026-12-06).** For the hardening window: a split or budget fix as DL-449 (3) (c) allows. Closes when the three cases pass on attempt 1 at three widths on a `master` push with every case at or below the 20 s line of DL-259 (3), or as master rules |
| Found by / date | qa-engineer, 2026-12-06, on master's DL-583 (2): PR #941's run of record 47616736674 (shard 4, attempt 1) |
| Build / commit | PR #941 head `552f2a42` (the red run); `master` `739ee091` (the near-budget readings) |
| Environment | GitHub-hosted runners, Stage 12 (`next dev`, Chromium, the [desktop] project at 768, 1024 and 1366 px); shard 4 of 4. Read with `gh api repos/.../actions/jobs/<id>/logs` |
| Jira / GitHub | Jira **AQP-549** (priority Medium) / GitHub **#969**. Labels: Jira `ai-delivery`, `aiid-DEF-183`, `agent-qa-engineer`, `bug`, `final-review`, `hardening-window`, `near-budget`, `sev-3`, `test`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review` |

## What the cases do (`tests/e2e/masters-table-actions.spec.ts:409` onward, on `master` `739ee091`)
Three cases, one per width in `AXE_WIDTHS` (768, 1024, 1366 px), titled "AC-5: at N px axe finds no violation on the forced table, after a Tab through the long-name row". Each: opens the Users screen at that width (`openScreen`), forces the table wider than its region, focuses the region, presses Tab, checks the first action button has the focus, tabs through the long-name row, and then runs axe on the **whole page** (`expectNoAxeViolations`). Their own header comment (from DEF-047, #527) says the scan "costs what the page holds, and by now the list holds some 170 people", and that the scan was split out of the layout case because it added 8 to 12 s to it.

## Evidence
**The red run: PR #941, run 47616736674 (head `552f2a42`, `pull_request`, attempt 1), shard 4 (job 145978460971).** The shard ran 31.1 min of Playwright, against 25.5 min on shard 3; the four Stage 12 jobs took 23.2, 21.4, 27.0 and 32.6 min (shards 1 to 4, from their start and end times). In it:

| Case | Attempt 1 | Retry |
|---|---|---|
| `:409` at 768 px | **passed, 28.4 s** (1.6 s from the budget) | - |
| `:409` at 1024 px | **timed out, 31.4 s** (`Test timeout of 30000ms exceeded.`) | **timed out, 38.5 s** |
| `:409` at 1366 px | **timed out, 31.3 s** | **timed out, 37.4 s** |

The two failures end the job red (2 failed, 1 flaky, 698 passed). The other shards of that run passed. The same shard also held one flaky case, `estimate-review-tree.spec.ts:148` (a different record, DEF-161). **The error is the 30 s test budget running out, not an axe finding:** the log has no violation list for them, only the time-out line and the error context.

**The same three cases on `master`, attempt 1, all passing (768 / 1024 / 1366 px, s):**

| `master` push | Run | 768 | 1024 | 1366 |
|---|---|---|---|---|
| `bb719000` | 47597107820 | 16.3 | 15.0 | 15.1 |
| `255e1566` | 47608346567 | 19.9 | 20.2 | 21.5 |
| `739ee091` | 47614095554 | 25.6 | 25.3 | 24.9 |

(Times read from the shard logs of the three runs.) **They rose by 4 to 5 s on each of the last two pushes** and sit at about 83 % of the budget on `739ee091` (the 25 s line of DL-257 (A) is passed at 768 px). The cases cost 15 s each when DEF-047 closed (readings of 15.6 / 14.9 / 15.6 on `5d6d72b`, section A of the near-budget list of the test plan) and reached 25.2 s once on 20 Nov before the split.

**The counted re-run of #941 (run 47616736674, attempt 2, DL-583 (1); shard 4 job 145994418898, 32.1 min of Playwright, 699 passed, 0 failed, 2 flaky, neither of them `:409`):** `:409` passed at **28.8 s (768 px), 26.7 s (1024 px) and 26.4 s (1366 px)** on attempt 1 of that job. That is 1.2 s from the budget at 768 px, on a shard that ran longer than the one that failed (31.1 min). The re-run shows the cases pass when the shard is not worse than that; it does not show room.

## After #970 merged (6 Dec 2026; qa-engineer; CI job logs read, nothing run; master's DL-597 (2))
- **Closure term, clarified by master (DL-597 (2)):** DEF-183 closes when a `master` push shows every width at or below 20 s **after projection to the worst draw** (case time x 1.65 / shard draw), not on the raw figure alone. Until then it **stays OPEN** and is **listed at G8 as an open Sev-3 test-time defect**; W-409-28 continues.
- **The case moved:** #970 squashed as `f607cc73`; the three cases are now at `masters-table-actions.spec.ts:487` (the watch follows them by title, "SCR-14 Users: axe scan of the forced table").
- **Readings on `master` (attempt 1, three widths 768 / 1024 / 1366 px):** push 47675249955 (`f607cc73`), shard 4 (18.9 min): **15.0 / 13.3 / 13.7 s** (master's draw 1.00; projected 24.8 / 21.9 / 22.6 s per DL-597 (2)); push 47699502096 (`db578b35`, #943, docs only): **14.1 / 13.4 / 13.9 s** (shard minutes 18.8 / 21.4 / 26.2 / 27.3 for shards 4, 2, 3, 1). W-409-28 (the 28 s line) not fired on either.
- **Reading on `master` push 47738873159 (`def433de`, #975's squash, test-only; (7 Dec 2026 UTC; qa-engineer; test plan 0.3.265; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)):** the Users axe case by title (`masters-table-actions.spec.ts:487`), shard 4 (job 146365196185), draw **1.48** (604 pairs, the spec excluded), attempt 1: **21.3 s (768 px) / 20.0 s (1024) / 19.9 s (1366)**; projected to 1.65: **23.8 / 22.3 / 22.2 s**. W-409-28 (28 s) not fired. **Not closed:** above the 20 s term after projection (DL-597 (2)). Normalised to draw 1.0 the three are 14.4 / 13.5 / 13.4 s, against 15.0 / 13.3 / 13.7 s on `f607cc73`, so the case did not grow and the raw rise is the shard's draw.
- **Reading on `master` push 47747242415 (`41f021d1`, #979, docs-only; (7 Dec 2026 UTC; qa-engineer; test plan 0.3.267; CI job logs read with `gh`, nothing run, no local browser, DL-233)):** the Users axe case by title, shard 4 (job 146391751814), draw **1.03** (604 pairs), attempt 1: **17.7 s (768 px) / 14.6 s (1024) / 16.7 s (1366)**; projected to 1.65: **28.4 / 23.5 / 26.8 s**. W-409-28 (28 s raw) not fired. **Not closed** (above 20 s projected). Normalised to draw 1.0: 17.2 / 14.2 / 16.2 s, against 14.4 / 13.5 / 13.4 s on `def433de`; **the 768 px projection (28.4 s) is the highest of the readings** (24.8, 21.9, 22.6 on `f607cc73`; 23.8, 22.3, 22.2 on `def433de`). One read at an ordinary draw, no grade change; shown to master in the test plan 0.3.267 entry.

## Reading
The cases are a budget defect in waiting, which a slow shard turned into a red. #941 changes the estimate review files and `shared/form-layout.ts`, which SCR-14 does not import. **What QA does not know:** why the cases rose from 15 to 25 s across three pushes (the shard's load is a draw; the rising figure at all three widths on the same push is the more telling; the page the scan reads, the Users list, grows with the users the cases ahead of it create in the same shard; this was not checked). QA does not claim a cause.

## Route (master, DL-583 (2))
Hardening window: a split of each case (the Tab walk and the scan apart) or a budget fix (DL-449 (3) (c); the scan keeps the suite's rules and the whole page, as the cases' own header comment says of DEF-047). **Trigger:** any attempt-1 time-out of `:409` on a `master` push goes to master the same day. QA reads `:409` at three widths on every `master` push until the fix.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-549, GitHub #969) | qa-engineer | 2026-12-06 | this record; DL-583 (2) |
| Fixed (a split or a budget fix, in the hardening window) | developer | | |
| Regression test added | developer | | |
| Verified (three widths on attempt 1 on a `master` push, each at or below 20 s) | qa-engineer | | |

## Reading of the `master` push 47750315333 (`e2a2670e`) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.271)
`masters-table-actions.spec.ts:487` (the Users axe case) passed attempt 1 at its three desktop-project widths: **23.7 / 24.9 / 21.7 s** raw (shard 4, draw 1.56), projected to 1.65 **25.1 / 26.3 / 23.0 s**. W-409-28 (28 s raw) is **not fired**; the projected term of 20 s is not met on this reading (DEF-183 stays open); no regrade.

## Reading of the `master` push 47755553552 (`e8c43255`, #980's squash) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.272)
`masters-table-actions.spec.ts:487` (the Users axe case) passed attempt 1 at its three widths: **22.9 / 24.0 / 23.7 s** raw (shard 4, draw 1.58), projected to 1.65 **23.9 / 25.0 / 24.7 s**. W-409-28 (28 s raw) not fired; the 20 s projected closure term is not met (DEF-183 stays open); no regrade.

## Reading of the `master` push 47768250888 (`97869b2e`, #938 squashed; first push after #938) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.273)
`masters-table-actions.spec.ts:487` (the Users axe case) passed attempt 1 at its three widths: **16.9 / 17.3 / 15.9 s** raw (shard 4, draw 1.21), projected to 1.65 **23.1 / 23.6 / 21.7 s**. W-409-28 (28 s raw) not fired; the 20 s projected closure term is still not met (best 21.7 s); DEF-183 stays open; no regrade.

## Reading of the `master` push 47817520503 (`3098c9ec`, #991 squashed; attempt 1; Windows package 47817520297 `success`) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.282; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
`masters-table-actions.spec.ts:487` (the Users axe case), shard 4 (draw 1.043), attempt 1, [desktop] at its three viewport widths: **13.9 s (768 px) / 13.7 s (1024 px) / 13.4 s (1366 px)** raw, projected to 1.65 **22.0 / 21.7 / 21.2 s**. W-409-28 (28 s raw) not fired. The 20 s projected closure term is not met (best 21.2 s); DEF-183 stays open; no regrade.