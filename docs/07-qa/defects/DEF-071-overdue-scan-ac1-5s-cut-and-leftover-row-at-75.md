# DEF-071: `overdue-scan.test.ts` AC-1 times out at Vitest's 5 s in Stage 11 (:56), and the next case then reads a leftover row (:75), on PR #632's run of record 45125512077 (head 9f59beb3); type Test, product excluded (DL-333)

| Field | Value |
|-------|-------|
| Story / AC | The overdue scan (`performOverdueScan`, the task-overdue e-mail rows) is owned by the stories behind `tests/integration/jobs/overdue-scan.test.ts` (describe "AC-1: one outbox row per task and deadline, by user ID"). **No AC is shown to fail:** case (a) ran out of time before it could assert, and case (b) read a row that belongs to (a); the rule itself (Cc to the Lead) is deterministic and passed on both earlier green runs read (DL-333 (2)) |
| Severity | **Sev-3 Moderate** (qa-engineer, 2026-11-23, on master's DL-333 (3)): a Test-type defect that fails closed (a red Stage 11 on a PR run), one occurrence, no product behaviour affected. Same grade as DEF-052 (the same class) |
| Priority | P3 (Jira Medium, label `sev-3`). **No lane now** (DL-333 (3), DL-266 (5): one occurrence, PR runs pass, the budget is not thin). Not a G8 blocker: it goes on the "open, not blocking, listed" line, and test plan section 6 applies at G8 (DL-333 (5)) |
| Type | **Test, product excluded** (DL-333 (2)): #632 changes nothing under `src/` (2 files, `package.json` and `package-lock.json`); the same cases passed on the same code on both green runs read; #642's mail helper is not on the failing path |
| Status | **REOPENED 2026-12-08 (qa-engineer, on master's relay: the DL-333 (3) watch fired on #1037's PR run 48063153890, a 5 s cut at `overdue-scan.test.ts:175`; it comes to master; see the last section).** Earlier: **CLOSED 2026-11-24 (UTC; qa-engineer): fixed by #664 (AQP-414, head c3b102bc, squash `d17f0e3f`); the proof of DL-333 (3) is met (section "Closing reading" at the end). Two known limits stated by the PR are recorded there. Watch to G8: a 5 s cut in `overdue-scan*.test.ts`, or a wrong-row failure in the file, reopens it and comes to master.** Earlier: **Open** (logged 2026-11-23), second-occurrence trigger armed |
| Jira / GitHub | [AQP-414](https://sankumar76.atlassian.net/browse/AQP-414) / [#644](https://github.com/sankumar76/Accucut-Quotation/issues/644). Jira "relates to" AQP-1 (Intake) and AQP-382 (DEF-052); cross-linked (comment on AQP-414). Labels `ai-delivery`, `aiid-DEF-071`, `bug`, `sev-3`, `final-review`, `agent-qa-engineer`; priority Medium. DEF-071 was free: no file in `docs/07-qa/defects/`, JQL `labels = "aiid-DEF-071"` found nothing, GitHub search for "DEF-071" found nothing |
| Risk / rule | RISK-031 (open at 9): run 45125512077 is a **PR run**, so it counts on neither trigger (a) nor trigger (b), which read `master` push runs; no re-score (DL-333 (5)). QA lists it in the ledger as a Stage 11 time-out-mode occurrence on a PR run (test plan section 7, a later task). A `master` push red on this file would be a Stage 11 time-out-mode red under trigger (a) |
| Found by / date | CI (PR run), found by master reading the log (DL-333 (1)); logged by qa-engineer 2026-11-23. Log lines re-read by QA on 2026-11-23 (job 137528825530, ANSI stripped) |
| Build / commit | PR #632 (`chore/AQP-1-next-16.4.6-vitest-5.1`) head **9f59beb3**, 0 behind `master` **06d5d56a**; Next 16.4.6, Vitest / `@vitest/coverage-v8` 5.1.0 (`master` is on 5.0.5 since #16, 55e21986) |
| Environment | GitHub Actions `ubuntu-latest`, Stage 11 (`npx vitest run tests/unit tests/integration tests/security tests/acceptance --coverage`): 638 test files, 268.38 s, one worker per file (`Isolate 638 workers spawned`), a scratch database per file, `retry: 0`, no `testTimeout` in `vitest.config.ts` (Vitest's 5 s default; `hookTimeout` 120 s); invented data only |

## Steps to Reproduce
Not reproducible on demand: one occurrence in CI. QA ran nothing locally (CI is the project's run path; no code or test was changed).
1. Read the job log: `gh api repos/sankumar76/Accucut-Quotation/actions/jobs/137528825530/logs --allow-escape-sequences` (run 45125512077, job "Stages 1 to 11b", step "Stage 11 ...").
2. Compare with the same three files on a green run, for example `master` push 45125449394, job 137528621551 (Vitest 5.0.5), and #632's earlier head f0d99902, run 45123584369, job 137522712936 (Vitest 5.1.0).

## Expected Result
Each case of `overdue-scan.test.ts` finishes in well under 1 s (the other 15 cases read 10 to 127 ms), and each case reads only the rows its own world wrote, so a row left by an earlier case can neither pass nor fail it.

## Actual Result
```
 ❯ tests/integration/jobs/overdue-scan.test.ts (17 tests | 2 failed) 6647ms          (06:45:58.91Z)
FAIL  tests/integration/jobs/overdue-scan.test.ts > AC-1: one outbox row per task and deadline, by user ID > writes task-overdue:<taskId>:<deadlineAtUtc>, To the Engineer and Cc the Lead, and no ...
Error: Test timed out in 5000ms.                       (:56, reporter 5,028 ms)
FAIL  tests/integration/jobs/overdue-scan.test.ts > AC-1: ... > copies the Admin when the Admin assigned the task
AssertionError: expected [ Array(1) ] to deeply equal [ Array(1) ]     (:75:50, 338 ms; expected [09dc27e9-...], received [2ad4fd20-...])

Test Files  1 failed | 637 passed (638)      Tests  2 failed | 16223 passed (16225)      Duration  268.38s
```
Stage 6 (`RUN v5.1.0`): `473 passed`, `10603 passed`, equal to the `master` push's 473 and 10,603 (DL-320 M5 holds). The failing job is "Stages 1 to 11b"; the fan-in "Stages 1 to 11" is red as a consequence (DL-333).

## Evidence
Source: DL-333 (1) (master's reading of job 137528825530), re-checked by QA against the same log on 2026-11-23: the `overdue-scan.test.ts` file line (2331), both `FAIL` blocks (2700, 2713), `Test Files` / `Tests` / `Duration` (2735 to 2738) and Stage 6's counts (1153, 1154) read as above.

**1. Three files, one window.** They started within 0.4 s of each other (about 06:45:52Z), were the only files running in that window, and each lost about 5 s at the same time:

| File | Ended (Z, 06:45:) | File time | Slowest case in the window |
|------|------|------|------|
| `tests/integration/tasks/close-reopen.test.ts` (14 tests) | 58.50 | 6,434 ms | "PREPARED: in Open..." 5,136 ms |
| `tests/integration/jobs/overdue-scan-rules.test.ts` (11 tests) | 58.69 | 6,773 ms | "shows markup in a title..." 5,170 ms |
| `tests/integration/jobs/overdue-scan.test.ts` (17 tests) | 58.91 | 6,647 ms | AC-1 "writes task-overdue:..." timed out at 5,000 ms |

On the green runs the same three files run side by side and end fast: `master` 45125449394 (Vitest 5.0.5) 2,153 / 1,534 / 1,853 ms; #632's f0d99902, 45123584369 (Vitest 5.1.0) 3,024 / 1,940 / 3,286 ms. So the runner scheduled them the same way on both versions. The PostgreSQL log in the job has no error, lock or terminate line between 06:45:20Z and 06:46:00Z, only checkpoint lines: a server-side wait can be neither shown nor excluded (DL-333 (1)).

**2. Code read on `master` 06d5d56a (master, DL-333 (1)).** Case (a)'s body is `seed` (`tests/support/overdue-world.ts:123`, four owner-role statements), `scan()` (`performOverdueScan`) and `outboxRows()`; no mail-capture call. `openMailpit` (`tests/support/mail-capture.ts`, as changed by #642) opens nothing on the network, and #642 did not change `overdue-world.ts`. `close-reopen.test.ts` does not import the mail capture at all. The scan path has no wait, sleep or lock (the only lock in the area is `FOR UPDATE SKIP LOCKED` in the outbox claim, which the scan does not use).

**3. Not a code regression (product excluded).** #632 changes `package.json` and `package-lock.json` only. The same cases passed on the same code twice. In this file run the AC-9 case (500 tasks) took 368 ms. A product fault in the Cc rule would fail (b) every time, not once.

**4. (b) is a consequence of (a), not a second cause (DL-333 (2)).** Vitest does not stop a timed-out test's body. It keeps running while (b)'s `beforeEach` (`resetWorld`, which deletes the rows) and (b)'s own body run, so a late write from (a) can land in (b)'s world. The received value is one UUID, which matches (a)'s Cc `[leadId]`. The run does not log `leadId`, so this is a lead, not a finding.

**5. Cause class, as ruled.** A short shared stall (CI host or PostgreSQL) in one Stage 11 window, the DL-266 / DEF-052 shape. Vitest 5.1.0 is not excluded on one draw (it passed this file once, on f0d99902), but no evidence points to it. What separates the remaining classes (DL-333 (2)): (i) a 5 s cut of a database-using Stage 11 case on any Vitest 5.0.5 run settles "load"; (ii) a second such cut on a 5.1.0 run with none on any 5.0.5 run read in the same period makes Vitest 5.1.0 the leading reading; (iii) host versus PostgreSQL cannot be told apart without server statistics, and that tooling is frozen (CLAUDE.md section 9 item 4).

## Scope (DL-333 (3))
1. The 5 s cut of a load-sensitive integration case.
2. The test-isolation weakness: a timed-out case can write into the next case's world, so one cut becomes two failures, the second with a wrong value that looks like a product fault. The case, the world and the leak are on `master` (Vitest 5.0.5), so `master` is exposed to it through load.

## Second-occurrence trigger (DL-333 (3))
Any of these, on any run (PR or `master` push): a 5 s cut in `overdue-scan.test.ts` or `overdue-scan-rules.test.ts`; a wrong-row failure at `overdue-scan.test.ts:75`; or a similar `[0]` read. The Bug then takes the next free lane for a test-only fix, after the items DL-329 (8) and DL-330 (4) have already queued, and it never pauses a CR-01 story. QA reads every Stage 11 log for 5 s cuts in database tests from now on (project-state "QA to do on resume"), and the #632 merge condition reads both `overdue-scan*` files and records the three files' durations and the Stage 11 total (DL-333 (4) (iii), (iv)).

## Fix route (binding when it starts; DL-333 (3))
- **Test files only:** `tests/integration/jobs/overdue-scan*.test.ts` and `tests/support/overdue-world.ts`. Each case reads only its own rows (its task's ID or idempotency key), so a row left by an earlier case can neither pass nor fail it.
- **No** `testTimeout`, per-test budget, retry, skip or `.concurrent` change; every assertion is kept.
- A change to `scratch-database.ts`, `auth-database.ts`, `src/` or `vitest.config.ts` comes to master first (DL-266 (4)).
- **Proof:** the file is green on the fix PR's run of record and on the first `master` push after it, and the PR body shows that a planted leftover row from another task does not change the case's result.
- No fix on #632 (it keeps its "package files only" basis, DL-320 (3), M6), no re-run of 45125512077 or 45097669695, no empty commit or manual dispatch (DL-333 (4)).

## Suspected Area (optional)
A shared stall of the CI host or PostgreSQL in one Stage 11 window (DL-266 shape), plus a test-isolation weakness: cases in `overdue-scan.test.ts` read rows by position (`[0]`) in a world that a timed-out earlier case can still write into.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer (not started; waits for the second-occurrence trigger) | | |
| Regression test added | developer (planted leftover row from another task does not change the result) | | |
| Verified | qa-engineer | | |

## For master
None asked. DL-333 (B) rules the grade, the scope, the trigger and the fix limits; QA only records them. Open for QA's later task: test plan section 7 ledger line for run 45125512077 and the "Vitest 5.0.5 to 5.1.0" wording fix (DL-333 (5)).

## Closing reading (qa-engineer, 2026-11-24 UTC): fix PR #664 and the first `master` push after the squash
**CLOSED.** Fix PR #664 (AQP-414, branch `fix/AQP-414-overdue-scan-own-rows`, head c3b102bc) was squash-merged as `d17f0e3f` on its run of record 45305826763 (every job `success`, 0 behind). Its scope is the one DL-333 (3) set: test files only (`tests/integration/jobs/overdue-scan*.test.ts`, `tests/support/overdue-world.ts`; a new `ownOutboxRows`, the old `outboxRows` kept because five other files import it); no `scratch-database.ts`, `auth-database.ts`, `src/`, config, CI or package change; no budget, retry, skip or `.concurrent` change.

| Reading | Result |
|---|---|
| First `master` push after the squash: run **45310834947** (`d17f0e3f`, 2026-11-24 02:13Z) | `run_attempt` 1; every job `success`; "Windows package" `success` |
| Stage 12 | shards `570 / 570 / 552 / 567 passed` (skips 4 / 4 / 21 / 7 as before), **0 flaky, 0 failed**; 0 `[AQP-341 stored-values diagnostic]`, 0 `[AQP-343 renumber diagnostic]` lines |
| Stage 11 ("Stages 1 to 11b") | unit 494 files / 11,041 tests; overall **665 files / 16,854 tests passed** in 206.8 s; **0 five-second cuts**, 0 Mailpit lines |
| The files of DL-333 (4) (iii) | `tests/integration/jobs/overdue-scan.test.ts` (17 tests) **1,533 ms**; `tests/integration/jobs/overdue-scan-rules.test.ts` (11 tests) **1,530 ms**; `tests/integration/tasks/close-reopen.test.ts` (14 tests) **1,201 ms**; `tests/unit/jobs/overdue-scan.test.ts` (20 tests) 18 ms: all green |

**Proof met:** the file is green on the fix PR's run of record and on the first `master` push after the squash; the PR body shows that a planted leftover row from another task does not change a case's result (per the PR body, not re-run by QA). Earlier push 45303206514 (`1fe1581b`) was also clean (shards `570 / 567 / 570 / 552`, 0 flaky, 0 failed).

**Two known limits, stated by the PR and kept here (not defects, not hidden):**
1. **`jobRuns()` is not scoped to a case.** A `job_runs` row holds counts and a status and, by design (AC-8), nothing about a task, so nothing tells its owner. The cases that read it (AC-3, AC-6, AC-8) are not changed. A late scan from an earlier, timed-out case could still add a `job_runs` row to those three cases. The failure seen on the run (PR #632, 45125512077) did not touch it. No ticket is proposed (Sev-3 test hygiene, no failure seen on it).
2. **A seed made after the reset counts as the current case's.** "Own" means "a code reserved after this case's reset". A late write by a timed-out case that makes a new `seed()` call after the reset (reserving a code in the new generation) would count as own; the shape in the log (one late `seed` plus `scan`, tasks reserved before the reset) is covered. A case cannot know which case a late helper call belongs to without a case identity, which would need a Vitest-level change (master first, DL-266 (4)).

**Watch to G8 (the DL-333 (3) trigger stays armed):** a 5 s cut in `overdue-scan.test.ts` or `overdue-scan-rules.test.ts`, or a wrong-row failure at its old `:75` shape, on any run, reopens DEF-071 and comes to master. QA reads every Stage 11 log for 5 s cuts.

## REOPENED: the DL-333 (3) watch fires, a 5 s cut at `overdue-scan.test.ts:175` on #1037's PR run 48063153890 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.302; the Stage 11 log of job 147466165933 read with `gh`, ANSI stripped; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**Watch text (DL-333 (3), kept at the closing reading):** "a 5 s cut in `overdue-scan.test.ts` or `overdue-scan-rules.test.ts`, or a wrong-row failure at its old `:75` shape, on any run, reopens DEF-071 and comes to master."
**Occurrence.** PR #1037 (AQP-553 stamp removal, head `ec894fa4`, `pull_request`; its only file is `tests/e2e/estimate-treatments.spec.ts`, nothing under `src/`), run **48063153890**, job **147466165933** ("Stages 1 to 11b"), step "Stage 11: integration tests against PostgreSQL": **1 failed | 19057 passed (786 files, 302.0 s; started 13:04:37Z)**. The failed test is `tests/integration/jobs/overdue-scan.test.ts` > "AC-4 (A-09): a changed deadline is reported again, once > reports the new deadline when it also passes, and not before", **"Error: Test timed out in 5000ms."** at **`overdue-scan.test.ts:175:3`** (the `it(`, 13:06:22Z). The four E2E shards passed.
**What the log shows:**
| Reading | Value |
|---|---|
| The file | `tests/integration/jobs/overdue-scan.test.ts` (17 tests, **1 failed, 16 passed**) **6,898 ms**, reported 13:06:22Z (it was 1,533 ms on the closing reading, run 45310834947) |
| The failed case | the AC-4 (A-09) case (`:175`): seeds a task past its deadline, then calls `minute()` four times (a controlled clock) and reads `messagesFor` three times and `ownOutboxRows` once; it is **not** the AC-1 case of the first occurrence (`:56`) and the cut is the Vitest default 5 s (no `testTimeout`); the rest of the file (about 1.9 s) is consistent with the 6.9 s total |
| `overdue-scan-rules.test.ts` (11 tests) | **1,986 ms**, reported 13:06:15Z (closing reading 1,530 ms): slightly slower, passed |
| `close-reopen.test.ts` (14 tests) | **1,605 ms**, reported 13:08:01Z (closing reading 1,201 ms): **1 min 39 s after** the scan file; not in its window; passed |
| Other files in the same seconds | the integration files reported 13:06:12Z to 13:06:28Z took 0.8 to 4.1 s each (for example `reorder` 3.9 s, `refusal` 3.7 s, `costs` 4.1 s at 13:06:27Z, `layout` 1.4 s); the file-duration median of the run is 39 ms and the 90th percentile 1,372 ms; no file in that window shows a stall like the scan file's |
| Wrong-row failure | **none**: one failure only, the 5 s cut; the 16 other cases of the file passed, including the cases after the cut (the shape DEF-071's #664 fix covers: a leftover row read by the next case at the old `:75`) |
| Mailpit | 0 lines |
| PostgreSQL ERROR lines in the log (13:05:18Z to 13:05:19Z, `email_outbox` check constraints) | the negative cases of another file, 64 s before this one; not on this file's path |
**Reading (facts, not a cause):** a 5 s cut on a different case of the same file, with the rest of the file passing and the neighbouring files (`overdue-scan-rules`, `close-reopen`) at normal duration and not in the same window, so it is **not the DL-266 / DEF-052 shared-stall shape** on this log (that shape had several files lose time together). **Type stays Test, product excluded** (#1037 changes one E2E spec and nothing under `src/` or `tests/integration`; the case itself is not touched). **It is a PR run**, so it counts on neither RISK-031 trigger (a) or (b), which read `master` push runs; a `master` push red on this file would be a Stage 11 time-out-mode red.
**Status: REOPENED, Sev-3, P3 unchanged, and it COMES TO MASTER** (the watch's own terms). #664's scoping of own rows is not contradicted (no wrong-row failure); what recurred is the 5 s cut, which #664 did not change (it set no budget). Nothing is proposed beyond master's ruling.

## Master's DL-657: DEF-071 gets a lane (P3); the `23301f3d` push read for the watch (8 Dec 2026 UTC; qa-engineer; test plan 0.3.303)
**DL-657 (commit 090c7cec):** DL-333 (3)'s second-occurrence trigger fired as written, so DEF-071 gets a lane: **P3, cause step first, queued after the P2 items** (DEF-195, DEF-199, DEF-194 on lane-def158; DEF-197, DEF-188, DEF-198 on dev938), on whichever lane frees first. **Cause step:** tagged step durations in `overdue-scan.test.ts:175`, plus one read of `pg_locks` and `pg_stat_activity` past 3 s; test files only. **A lock or transaction wait makes it Product (scan concurrency), Sev-3, to master the same day** ("product excluded" is provisional). **A cut on a `master` push, or a second PR-run cut, makes it P2** and comes to master the same day. It is not a G8 blocker.
**Reading of the `master` push of `23301f3d` (CI 48067759681; "Stages 1 to 11b" job 147482170516):** Stage 11 **19,058 passed, 786 files, 0 failed, 0 cuts ("timed out in 5000ms": 0)**. The files: `overdue-scan.test.ts` (17 tests) **1,988 ms**, `overdue-scan-rules.test.ts` (11) **2,086 ms**, `close-reopen.test.ts` (14) **1,748 ms**, `tests/unit/jobs/overdue-scan.test.ts` 40 to 52 ms (closing reading: 1,533 / 1,530 / 1,201 ms). **The watch did not fire on a `master` push; DEF-071 stays P3.** #1021's PR run 48067785243 (job 147482264692) also has 0 cuts (19,058 passed; the file 1,464 ms, rules 1,512 ms, close-reopen 1,206 ms): no second PR-run cut.

## The `master` push of `bfa0a3fd` (CI 48074554732) and DL-657's watch (8 Dec 2026 UTC; qa-engineer; test plan 0.3.304)
Stage 11 (job 147505953395): **19,058 passed, 786 files, 0 failed, 0 five-second cuts.** The files: `overdue-scan.test.ts` (17 tests) **3,594 ms**, `overdue-scan-rules.test.ts` (11) **4,090 ms**, `close-reopen.test.ts` (14) **1,814 ms**, the unit file 24 to 30 ms. **Both overdue files ran 2 to 3 times slower than on the last three readings (1.5 to 2.1 s) and the suite took 307 s (302 s on #1037's run)**; the file-duration median is 40 ms and the 90th percentile 1,460 ms; in the seconds before the scan file the integration files took 3.0 to 4.4 s each (`outbox-send` 4.2 s, `totals` 4.4 s, `daily-digest` 3.2 s) and `rows-and-pictures` 18.9 s: **a loaded runner, with the two overdue files in the same window as heavy files**, no cut. **The watch did not fire on the `master` push; DEF-071 stays P3.** Worth noting for the cause step: the file's duration moves with load (1.5 s, 2.0 s, 3.6 s, 6.9 s on four runs).

## The `master` push of `11173c74` (CI 48084570631) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.305)
Stage 11: **19,058 passed, 0 failed, 0 five-second cuts.** `overdue-scan.test.ts` **1,702 ms**, `overdue-scan-rules.test.ts` 1,520 ms, `close-reopen.test.ts` 1,915 ms. The watch did not fire; DEF-071 stays P3 (lane behind lane-def158's and dev938's P2 queues, DL-659 (3)).

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
Watch: **0 five-second cuts** in Stage 11 (`timed out in 5000ms` count 0; 605 and 786 test files passed, 13138 and 19058 tests); `overdue-scan` and `close-reopen` units passed (1.7 to 1.9 s). Not a cut, so no change to the lane (DL-657).

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; CI job logs read with `gh`, saved as `qa19-*`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**0 five-second cuts** in Stage 11 (`timed out in 5000ms` count 0; 605 and 786 test files, 13138 and 19058 tests passed); no change to the lane (DL-657).
