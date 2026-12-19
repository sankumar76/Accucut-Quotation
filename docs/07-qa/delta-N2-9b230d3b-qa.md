# QA delta read: N-prime (`cc89d87b`) to N-double-prime (`9b230d3be87dae21fc12720f1d6b38171e57a89a`)

| Field | Value |
|-------|-------|
| Date / author | 2026-12-19, qa-engineer |
| Scope | The three merges after N-prime: #1156 `8999a282` (AQP-653 F-2 SCR-06 row wrap; AQP-658 DEF-231; AQP-661 DEF-234), #1158 `7eb85cff` (AQP-525 DEF-161 waits, test-only), #1157 `9b230d3b` (AQP-656 F-1/F-1d; AQP-659 DEF-232). `git diff cc89d87b 9b230d3b`: 29 files, +3,176 / -78; 3 under `src/` (`globals.css`, `review-row-line.tsx`, `review-texts.ts`), 26 under `tests/`. `git diff --stat cc89d87b 9b230d3b -- src/server/ src/lib/ src/app/api/ prisma/ package.json package-lock.json` is empty |
| Method | Read only: `git diff`, `git show`, `git grep`, `git rev-parse`, `gh run view`, `gh pr view`, `gh run list`, `gh api` job logs and one artifact (each into a new scratch folder, colour codes stripped, treated as untrusted), a Jira JQL read. **Nothing was built, run, dispatched, re-run or cancelled; no browser of any kind; no `.env*` path; no `.xlsx` opened.** Scripts that read the logs and the Lighthouse JSON are kept outside the download folders |
| Runs read | CI push **50437507785** (regression of record, 7 of 7 jobs `success`, attempt 1); Windows package **50437507775** (job 155625578668); Nightly **50437671855** (`workflow_dispatch`, `master`, attempt 1; jobs 155626132675, 155626132735, 155626132893, 155626132690); for DEF-161's tally, the E2E shards of 50359195496, 50412178611, 50412309021, 50419247196, 50429828401 and (the two `[DIAG-T]` runs are not re-read) |
| Not mine | The measurement Nightly 50437727636 and the Lighthouse reading for G8-C-DEF145CLS (reviewer-performance); the ux-expert's measured re-check (`docs/03-ux/rulings/n2-recheck-2026-12-19.md`, read and used below); run 50442141824 (#1162's prints, P0/P1/P2 under DL-895 (4), comes later) |

## 1. Verdict

**ACCEPT the delta.** No open Sev-1 or Sev-2 defect is new, and none changes: DEF-234 (Sev-2) stays closed; the open Sev-1 and Sev-2 records are as in section 6. Every AC or ruling term that the three PRs claim has at least one automated test that **passed on attempt 1** in the regression of record. The regression of record read clean: 3,006 passed, 176 skipped, 0 failed, 0 flaky, 0 `retry #`, 0 `✘`, 0 `Test timeout of`; Vitest 630 files / 13,627 and 811 / 19,547. DEF-231 and DEF-232 are verified by it (section 2.3). DEF-200 gets leg 1 (section 3). DEF-161 shows 0 events at its five sites; the G8 item is met, with no closure credit for finding 2 (section 4).

| Severity | New findings in this delta | Notes |
|----------|----------------------------|-------|
| Sev-1 | 0 | |
| Sev-2 | 0 | |
| Sev-3 | 0 | |
| Sev-4 | 0 new defects; 3 observations | O-1 skip count 144 to 176 (all by design, section 2.4); O-2 the cost view's TBT median is 138.5 ms on Nightly 50437671855 against 72.0 ms at N-prime (section 3); O-3 Jira lags the records (section 6) |

## 2. Item 1: the range mapped to stories and ACs

### 2.1 What each PR carries

| PR | Squash | Jira / GitHub | What it claims (the PR body, the rulings and the defect files) |
|----|--------|---------------|-----------------|
| #1156 | `8999a282` | AQP-653 (F-2), AQP-658 / #1151 (DEF-231), AQP-661 / #1155 (DEF-234) | F-2: the SCR-06 row wraps by its own width (18 `@container` blocks, ruling A5.29, DL-850), the cost line moves to the name's left edge; DEF-231: the vacuous SCR-06 baseline case is replaced by six cases that wait for the stored width and assert the rows found; DEF-234 (Sev-2, WCAG 2.2 SC 2.5.8): the "View cost details" link is a box of at least 24 px with a mouse (`fine-wide:inline-flex fine-wide:items-center fine-wide:min-h-[24px]`, `review-row-line.tsx`) |
| #1158 | `7eb85cff` | AQP-525 / #891 (DEF-161) | Test only: `expectPageTitle` (exact title) and `expectDialogSettled` (opacity 1, transform none, scale, rotate, translate at rest, rect still over two frames; DL-868 (3)) at the DEF-161 cases, each printing a `[DEF-161]` line |
| #1157 | `9b230d3b` | AQP-656 (F-1, F-1d), AQP-659 / #1152 (DEF-232); also DEF-161 waits at two more sites (DL-877) | F-1/F-1d (A5.28): the Engineer's SCR-05 row wraps with a finger and on phones (media query `(width < 768px), (width >= 1024px)`); (A) failed-Recalculate message as the first row of the action bar and the busy line a row beneath it (A2.10, A2.12, A2.13; TL-22, TL-23); DEF-232: `CALCULATE_FAILED` is the spec sentence; DL-860's Tab check on the dev and production servers; `expectPageTitle` at `overdue-bell.spec.ts` and `account.spec.ts` |

### 2.2 AC matrix (every row is the regression of record, CI 50437507785, attempt 1; "all 3" = [mobile], [tablet] and [desktop])

The stories' ACs live in Jira and the rulings; QA maps the terms those PRs name. Line numbers are at `9b230d3b`.

| Ref | Term | Test (file:line, project) | Result | Evidence in the logs |
|-----|------|---------------------------|--------|----------------------|
| F-2 (A5.29, DL-850), mouse | SCR-06 plain rows at level 3, 4, 5 at tree 248 to 400 px: wrap by own width, name column, lines, link height, cost-line left, 146 pins | `estimate-tree-deep-rows.spec.ts:570` [desktop] | **Pass** | `✓ ... :570`, attempt 1 |
| F-2, mouse, triangle | rows with the triangle at levels 3, 4, 5; icon and triangle on the name's line; DEF-229's cell is the only named exception | `:578` [desktop] | **Pass** | `✓ ... :578` |
| F-2, finger | plain rows (T 300 to 360, 1024 and 1366) | `:590` [desktop] | **Pass** | `✓ ... :590` |
| F-2, finger, triangle | triangle rows, finger | `:598` [desktop] | **Pass** | `✓ ... :598` |
| F-2, phones | 320 and 360 px, drawer open, plain rows | `:610` [desktop] | **Pass** | `✓ ... :610` |
| F-2, phones, triangle | triangle rows, phones | `:618` [desktop] | **Pass** | `✓ ... :618` |
| F-2 CSS | the 18 `@container` blocks and the media query are as ruled | `tests/unit/scr06-row-wrap-css.test.ts` (15), `tests/unit/review-assembly-row.test.ts` (6) | **Pass** | Vitest Stage 6 and Stage 11 |
| DEF-231 | the old baseline (`:533`) is replaced; each new case waits for the stored width and asserts its rows (header of `:536-545` at `9b230d3b`: "Each cell waits for ... the tree column at the stored width ... it asserts that its rows were found") | the six cases above | **Pass** | all six passed on [desktop]; the [mobile] and [tablet] copies skip by `OWN_WIDTH` |
| DEF-234 | axe, `target-size` included, at 1024 x 768 with a mouse in four states (never, cleared, unlocked, approved), no exception; link at least 24 px; WCAG 2.4.11 Tab check | `estimate-review-target-size.spec.ts:113` [desktop] | **Pass** | `✓ ... :113 (26.0s)` |
| DEF-234 | the class on the link | `estimate-tree-width-touch.spec.ts:236` (SCR-06, the same floor) and `review-assembly-row.test.ts` | **Pass** | both passed |
| F-1 / F-1d (A5.28), phones | SCR-05 at 320 x 640 and 360 x 800: blocked-Calculate rows at levels 4 and 5 wrap, plain rows stay, no word split more than once | `estimate-tree-wrap-touch.spec.ts:261` [desktop] | **Pass** | `✓ ... :261` |
| F-1 / F-1d, finger | 1024 x 768 and 1366 x 768, tree 300 to 400 px | `:288` [desktop], two cases (one per size) | **Pass** | both `✓` |
| F-1 CSS | media query and wrap rules | `tests/unit/engineer-row-wrap-css.test.ts` (5) | **Pass** | Vitest |
| F-1 touch floor, A5.26 and A5.27 (N-prime ACs, re-read) | SCR-05 mouse wrap, DEF-229 reproduced as the named exception | `estimate-tree-deep-rows.spec.ts:353`, `:405`, `:471`; `estimate-tree-width-touch.spec.ts:207`, `:276`, `:320` [desktop] | **Pass** | all `✓`. DEF-229's cell is still the only exception |
| (A) A2.10, A2.12, A2.13, TL-22, TL-23 | failed-Recalculate message is the first row of the bar, the busy line a row between it and the buttons, at 768, 1024, 1366 (mouse) in never, cleared, unlocked; at 360 and 320 (finger) in the same three states | `estimate-review-recalc-error.spec.ts:720` x 3 and `:730` x 3 [desktop] | **Pass** (6 of 6) | `✓` x 6; the file's 12 skips are the [mobile] and [tablet] copies (`OWN_WIDTH`, `:654`) |
| (A) CSS | the message rows' CSS | `tests/unit/review-action-bar-message-css.test.ts` (7) | **Pass** | Vitest |
| DL-860, Tab check | production server: Tab past the last stop leaves focus on the body | `estimate-review-recalc-error-production.spec.ts:29` [desktop]; `tests/unit/tab-stops-exception.test.ts` (4) | **Pass** | `✓ ... :29 (1.5s)` |
| DEF-232 | the sentence is exactly "We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to." with no "Nothing was changed" and no "reference" | `estimate-review-recalc-error.spec.ts` (`SENTENCE` `:28`, the `Nothing was changed|reference` check `:229`, run by `:720` and `:730`); `tests/unit/calculate-failed-text.test.ts` (2); `CALCULATE_FAILED` at `review-texts.ts:81` | **Pass** | `✓`; Vitest; the ux-expert measured the same sentence in 20 of 20 forced-500 and lost-answer cells |
| DEF-161 waits | exact title and dialog at rest before the scan at the five sites, three widths each | see section 4 | **Pass** (15 of 15 case runs) | section 4 |
| DEF-161 helpers | `expectPageTitle`, `expectDialogSettled`, the title literals | `tests/unit/axe-settle.test.ts` (42), `page-title-literals.test.ts` (4) | **Pass** | Vitest |
| Production-server look | the Lead's page on the production server | `estimate-review-production.spec.ts:30`, `:44` x 3 | **Pass** (6 of 6) | `✓` |
| `lead-warning.spec.ts` AC-5 (`:233`, DEF-192's watch) | Approve and lock approves the calculation that carries the warning | `lead-warning.spec.ts:233` x 3 | **Pass**, attempt 1 at all 3 | no DEF-192 sighting; DL-893's trigger (a second attempt-1 failure) did not fire |

### 2.3 Defects fixed in the range, read against the regression of record

| Defect | Fix | Reading | QA verdict |
|--------|-----|---------|-----------|
| **DEF-231** (Test, Sev-3, AQP-658 / #1151) | #1156: the baseline replaced by six cases that wait for the stored width, assert the rows and print `[F2]` lines | all six passed on [desktop] in the regression of record; the old case no longer exists (`git grep` at `9b230d3b`: the header at `:536-545` says it is replaced) | **Verified (CI)**. Record file updated. Jira AQP-658 is still To Do and #1151 open: recommended action below |
| **DEF-232** (Product, Sev-3, AQP-659 / #1152) | #1157: `CALCULATE_FAILED` is the 0.30 sentence | tests pass (above); the ux-expert measured the exact sentence in all 20 forced cases and no "Nothing was changed", no link, no button | **Verified (CI and the ux-expert's measurement)**. Jira AQP-659 To Do, #1152 |
| **DEF-234** (Product, Sev-2, AQP-661 / #1155) | #1156 | already closed Verified on #1156's merge-head run 50333165980 (18 Dec); `estimate-review-target-size.spec.ts:113` passes again on the push | stays **Closed** |
| DEF-229 (Sev-3, known limit) | none | reproduced as the named exception (the ux-expert, section 3 of the re-check: column 28, 4 lines, link 144 at 248 px) | stays open, known limit (A1, A2, B2) |
| DEF-233 (Sev-4) | none | confirmed not withdrawn (the ux-expert, section 5) | stays open, known limit (A5) |
| DEF-224 (Sev-4) | none | the ux-expert did not reproduce it locally (0 px at every width), asks for a CI retest; no CI test prints it at N-double-prime | stays open, known limit (B1) |

### 2.4 Skipped tests (H-12)

176 skipped (61 + 5 + 70 + 21 + 19) against 144 at N-prime: **+32**. By project: 38 [desktop] (unchanged), 66 [mobile], 72 [tablet]. By file the whole difference is explained: `estimate-tree-deep-rows.spec.ts` 16 to 26 (+10: the replaced baseline had 2 skips, the six F-2 cases have 12); `estimate-review-recalc-error.spec.ts` 12, `estimate-tree-wrap-touch.spec.ts` 6, `estimate-review-target-size.spec.ts` 2 and `estimate-review-recalc-error-production.spec.ts` 2 (new files, +22). The new files' conditions are all `test.skip(mobile or tablet, OWN_WIDTH)` (`estimate-review-target-size.spec.ts:114`, `estimate-tree-wrap-touch.spec.ts:262` and `:289`, `estimate-review-recalc-error.spec.ts:654`, `estimate-review-recalc-error-production.spec.ts:30`); `estimate-tree-deep-rows` uses the same gate. `estimate-tree-width-touch.spec.ts` stays at 8, `estimate-review-tree.spec.ts` at 18. **Proposal for H-12: "176 of 176 skips are by-design gates (width, pointer or project; 2 measurement-only)". 0 unexplained, 0 of a new kind.** (Per-file counts above are from the 176 `-` lines of the five logs; N-prime's per-file counts are from `nprime-evidence-qa.md` section 4.)

### 2.5 Weakening check

`git diff cc89d87b 9b230d3b -- tests` adds 26 files' worth of tests and removes 78 lines. The removals are the replaced SCR-06 baseline case (DEF-231, which was vacuous by its own admission, section 1 of `nprime-evidence-qa.md`), the `iconExceptionHolds`-style pins that the F-2 cases replace with exact pins (±1), and one-line import or comment edits. No rule, tag, scope or exclusion of the shared axe helper changed (`design-system.ts` is identical at `7eb85cff` and `9b230d3b`); `tests/unit/axe-settle.test.ts` is identical at both. No test was skipped, made soft or had a time-out raised to get green.

## 3. Item 2: DEF-200, leg 1 at N-double-prime (DL-889 (2), DL-813, DL-781 (iv), DL-806 (1))

**The count restarts at N-double-prime** because `cc89d87b..9b230d3b` touches `src/` (3 files), by the rule DL-834 (1) (g) applied at N-prime. N-prime's leg 1 (Nightly 50266727925) no longer counts.

**Run 50437671855.** Event `workflow_dispatch`, branch `master`, attempt 1, head `9b230d3be87dae21fc12720f1d6b38171e57a89a`, created 2026-12-19T03:27:17Z: it meets DL-813 (3) (a). `N` and `cc89d87b` are both ancestors of the head. No other Nightly on `master` was queued or running (the only other Nightly is the measurement run 50437727636 on `measure/prf-n2-lead`, a different ref and so a different concurrency group, DL-813 (3) (d)); this one was not cancelled. Conclusion `failure` only through "CI feedback time" (job 155626132690: p95 30 m 19 s over 7 runs against 10 m, the allowed red, G8-C-CI); the other four jobs are `success`: "Warm the Playwright cache" 155626132502, "Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)" 155626132675, "Capacity and latency (NFR-010, NFR-011)" 155626132735, "Lighthouse reference run" 155626132893. Read from the job log and the `lighthouse-reports` artifact (id 17288813795; 60 report JSON files).

| Criterion (DL-813 (3) (b)) | Reading | State |
|---|---|---|
| 1. benchmarkIndex at least 1,946 | 60 of 60 reports: minimum 2,720, maximum 2,885.5, median 2,835.5. The log: Wi-Fi median **2,822** (8.8 % from B0 2,594.5, comparable), Slow 4G **2,841** (9.5 %, comparable) | Met: the run is read |
| 2. Cost view `/estimates/Q-2099-0002/costs/1.1.1`, Wi-Fi TBT, median of 5 | Runs in fetch order (benchmarkIndex): 138.5 (2,836), 48.5 (2,811), 147.5 (2,779), 62.5 (2,766), 139.5 (2,805) ms; **median 138.5 ms** (the log's table: 139; LCP median 291 ms). **Range 48.5 to 147.5 ms (spread 99.0 ms); no run over 200 ms; the median is under 150 ms (by 11.5 ms)** | **Met. No watch note** (a single run over 200 ms or a median over 150 ms would be one). **Counts as leg 1 of 2 at N-double-prime** |
| 3. CLS on the cost view | 10 of 10 cost-view reports (5 Wi-Fi, 5 Slow 4G) read 0.0000 from `audits.cumulative-layout-shift`. The highest CLS in the run is `/estimates/Q-2099-0001` at 0.0107 (10 of 10 reports; the Engineer's workspace) | Met |
| 4. Slow 4G cost view (information) | 81.5, 88.2, 71.5, 107.5, 104.5 ms; median 88.2 ms (LCP median 952 ms); highest run 107.5 ms | Information |
| 5. `/masters/customers` (information) | Wi-Fi 17.5, 7.5, 55.7, 86.0, 101.0, median 55.7; Slow 4G median 77.0 | Information |

**Observation O-2 (not a watch note, for reviewer-performance and master).** The Wi-Fi cost-view median is 138.5 ms here against 72.0 ms at N-prime (Nightly 50266727925), at an almost identical runner (benchmarkIndex median 2,822 here, 2,832 there), and three of the five runs sit at 138.5 to 147.5 ms. The four readings on `master` so far: 83, 104.5, 72.0, 138.5 ms. The `src/` diff of the range is CSS for the SCR-06 review rows, one link class and one string; none of it is on the cost-view page by name, but `globals.css` gained 18 `@container` blocks and sits on every page. QA draws no conclusion and raises no defect: all terms are met, and the Lighthouse read is reviewer-performance's. If the second leg also reads over 100 ms, that reviewer may want the long tasks read.

**Other jobs of the same Nightly (NFR-010, NFR-011, NFR-016, NFR-018, NFR-019).** Sweep, keyboard flows and browsers: **165 passed, 0 failed, 0 flaky, 0 skipped** (setup 1, chromium 144, firefox 10, webkit 10; the five keyboard flows (AC-4) pass at chromium-360 and chromium-1366; the five journeys (AC-6) pass in Firefox and WebKit at 360 and 1366). Capacity and latency: NFR-011 500 customers x 50 rates: customers list p95 83 ms and one customer p95 131 ms against 500 ms, 0 errors in 2,000 requests; NFR-010 at 25 users: queue p95 9, tree 40, part form 6, cost details 50, part save 14 ms against 500 ms, 0 errors; with a 500-part export running: tree p95 463 ms and queue 185, part form 103, cost details 209 against 500 ms, 12 exports, 0 errors; 50 users (reported): 0 errors; own-password change p95 130 ms against 1,000 ms (reported). All pass.

**State.** Fix merged (met); pass at the frozen head: **Nightly 50437671855 at `9b230d3b` (met)**; Nightlies at N-double-prime: **1 of 2** (50437671855). Not a leg: the measurement Nightly 50437727636 (not on `master`), N-prime's 50266727925 (before the restart). The second leg is the next completed, read Nightly on `master` at a qualifying head, whatever started it (DL-813 (3) (c)). DEF-200 stays **open**; G8 does not wait (DL-806 (1)). Severity and priority unchanged (Sev-3, P3).

## 4. Item 3: DEF-161 in the regression of record, at the five sites (DL-867, DL-868, DL-877, DL-878, DL-882)

**Result.** CI 50437507785, five E2E shards (jobs 155625579054, 155625579046, 155625579031, 155625579075, 155625579013): **0 occurrences of `"id": "document-title"`, 0 of `color-contrast`, 0 `retry #`, 0 `✘`, 0 `flaky`** in all five logs. No `[DIAG-T]`, `title-diagnostic`, `recordTitleChanges`, `titleLog`, `printTitleDiagnostics`, `DIAG_TAG`, `stampScan` or `noteAnnouncer` exists in the tree at `9b230d3b` (`git grep`: 0 files each), and `design-system.ts` and `axe-settle.test.ts` are identical to `7eb85cff`: the run is not open to DL-882 (2)'s doubt about the recorder.

| Site (case, by title) | Finding it has shown | mobile | tablet | desktop | Title wait print |
|----|----|----|----|----|----|
| `estimate-review-tree.spec.ts:318` ED-37 "+" menu | 2 | `✓` | `✓` | `✓` | 3 of 3 "already met when the wait began" |
| `estimate-review-tree.spec.ts:333` ED-37 delete dialog | 2 | `✓` | `✓` | `✓` | title: 3 of 3 "already met"; **dialog: 3 of 3 "not met when the wait began", met after 215, 99 and 259 ms** (opacity 0.378, 0.906, 0.685 at first sight) |
| `estimate-tree-names.spec.ts:429` TS-9, TS-10, TS-16 (3 states) | 1 (contrast); 2 never | `✓` | `✓` | `✓` | title 9 of 9 "already met" (3 per width); **dialog: 3 of 3 "not met", met after 200, 221 and 211 ms** |
| `overdue-bell.spec.ts:98` AC-3, AC-7 | 2 | `✓` | `✓` | `✓` | 3 of 3 "already met" (path `/queue`, "Task queue · Accucut RFQ Portal") |
| `account.spec.ts:384` "a person the Admin adds ..." | 2 | `✓` | `✓` | `✓` | 3 of 3 "already met" (path `/account`, "Your account · Accucut RFQ Portal") |

All 15 case runs passed on attempt 1. The log holds 27 `[DEF-161]` lines (21 title, 6 dialog); no "NOT met" line, no timeout. `lead-warning` AC-5 passed attempt 1 at all 3 widths, so no DEF-192 sighting.

**Finding 2 (`document-title` on `html`; sites 1, 2, 4, 5 of the table):** **0 events at 12 case runs; no closure credit** (DL-882 (2), DL-878 (4a): the count for finding 2 restarts only when a change aimed at the mechanism is in, and the waits are checks and instruments, not the fix). **DL-861 (1)'s G8 item, "N-double-prime's push run clean on attempt 1", is met for finding 2.** QA notes that no title print shows a wait doing work (21 of 21 "already met"), so the mechanism reading (DL-867 (e) (iii), DL-877) has nothing from this run for the title waits; the diagnostic in #1162 is the route. The events on record since the waits went in are unchanged: `estimate-review-tree.spec.ts:318` [tablet] on 50419247196 (a covered site, DL-878 (4a)) and `account.spec.ts:382` [tablet] on 50412309021 (then an uncovered site).

**Finding 1 (`color-contrast` on `.bg-danger` in the alertdialog; TS-9):** **0 events at 3 case runs, and the mechanism reading is present: the dialog wait was "not met when the wait began" and met after 99 to 259 ms in 6 of 6 recordings** (ED-37 delete dialog 3, TS-9 3). **What counts for finding 1 under its rules:** DL-867 (e) (ii) asks for the next 10 runs that contain the fix with 0 attempt-1 events, counted by test title; DL-868 (1) counts only natural runs (`master` pushes, PR merge refs, Nightlies that run the E2E suite) whose head or merge ref contains the fix commit **and** whose own log shows the case ran; DL-878 (4a) says finding 1's count "goes on" after the finding-2 event; DL-882 (2) and DL-883 (d) exclude #1161's and #1162's own runs. **The regression of record is a natural `master` push, attempt 1, whose log shows TS-9 at all three widths passing with the dialog wait doing work: it counts, as run 6 of 10, with 0 events.**

| # | Run | Head | Why it counts | TS-9 (finding 1) | Finding-1 events |
|---|-----|------|---------------|------------------|-------------------|
| 1 | 50359195496 (PR #1158) | `2967eabe` | holds the amended settled-state check (DL-868 (3)) | 3 of 3 attempt 1 | 0 |
| 2 | 50412178611 (`master` push) | `7eb85cff` | #1158's squash | 3 of 3 | 0 |
| 3 | 50412309021 (PR #1157) | `945bb3a6` (holds `7eb85cff`) | red for other cases (the sticky-bar spec, since removed); TS-9 ran | 3 of 3 | 0 |
| 4 | 50419247196 (PR #1157) | `525c28a9` (holds `7eb85cff`) | red for other cases; TS-9 ran | 3 of 3 | 0 |
| 5 | 50429828401 (PR #1157) | `1593a204` (holds `7eb85cff`) | the run of record of #1157 | 3 of 3 | 0 |
| 6 | **50437507785 (`master` push)** | **`9b230d3b`** | **the regression of record** | **3 of 3** | **0** |

**Finding 1: 6 of 10 natural runs, 0 events; 4 to go.** Not counted, and why: 50353852583 (PR #1158 at `16850c4e`, before the amendment commit `2967eabe`; master may count it, which would make 7), the four cancelled runs of #1157 (50412235741, 50416578612, 50426642819, 50428500322), #1161's two runs (50427423375 and 50433245343, diagnostic), and #1162's runs. Closure may complete after G8 (DL-868 (1)). Finding 1 stays typed Test (the dialog's 200 ms fade-in); DEF-161 stays open, provisional Sev-3.

## 5. DEF-161 follow-on: #1162 against #1161's last head (the coordinator's request, DL-896 (3))

Read with `git` only: all objects were already in the repository, so no fetch was needed. #1162 is draft, head **`bf73528e341092ab9ddfca4b11ba72c13536c68a`**, branch `test/AQP-525-title-diag-r2`, one commit on `9b230d3b` (`git merge-base` = `9b230d3b`); #1161 is closed, last head **`826fe43a34032fc77bb4db0cf67e007c5506884e`**.

| Term | Check | Result |
|------|-------|--------|
| 7 paths: no diff | blob ids at `bf73528e` and `826fe43a` for `tests/e2e/support/title-diagnostic.ts` (1b9cab33), `tests/e2e/title-diagnostic-production.spec.ts` (26c48625), `tests/unit/title-diagnostic.test.ts` (9ade162f), `tests/e2e/estimate-review-tree.spec.ts` (6b96bbc6), `tests/e2e/estimate-tree-names.spec.ts` (7a23a6c6), `tests/e2e/support/design-system.ts` (fdef2a75), `tests/unit/axe-settle.test.ts` (1976daf8) | **7 of 7 identical** |
| `account.spec.ts`, `overdue-bell.spec.ts`: only the recorder lines | `git diff 9b230d3b bf73528e` on both: each adds exactly four lines, the import of `recordTitleChanges`, the `[DIAG-T]` comment, `const titleLog = await recordTitleChanges(page);` before `expectNoAxeViolations(page)` and `await titleLog.finish();` after it; the recorder sits **after** #1157's `expectPageTitle` and before the scan. The same four lines are what #1161 added to the two files at `826fe43a` | **Met** |
| Otherwise only what master `9b230d3b` brought | files that differ between `826fe43a` and `bf73528e`: 19; files that differ between `7eb85cff` and `9b230d3b`: 19; **the two lists are identical** (`comm` gives nothing either way). For the 17 files other than the two recorder files, the blob at `bf73528e` is the blob at `9b230d3b`. `git diff 9b230d3b bf73528e` lists exactly 9 files, the nine of #1161's diagnostic (the 7 above plus the two); nothing under `src/`, no configuration, CI, workflow or package file | **Met** |

**CONFIRMED.** One consequence for the removal list (DL-895 (3) C1): at `bf73528e` the eight search terms occur only in those nine files, and the removal must restore `design-system.ts` and `axe-settle.test.ts` to zero diff with master and drop the four recorder lines from each of `account.spec.ts` and `overdue-bell.spec.ts`. Run 50442141824's prints are not read here.

## 6. Item 4: the defect status table for G8, at N-double-prime

**Sources.** The records in `docs/07-qa/defects/` (231 files), the decision log, `docs/00-governance/g8-readiness-decisions.md`, and a Jira read (JQL: project AQP, Bug, status category not Done, priority Medium or higher; 57 issues). **Jira lags the records**: DEF-216 to DEF-219, DEF-223, DEF-225, DEF-227, DEF-231, DEF-232 and others show To Do while the fix is on `master`; several record files carry a "New" status row that was not updated after the fix. The Sev-3 count by record is therefore approximate, as `final-review-g8.md` says; the Sev-1 and Sev-2 rows are exact.

### 6.1 Open Sev-1 and Sev-2 (exact)

| Defect | Sev | Status at N-double-prime | Placement |
|--------|-----|--------------------------|-----------|
| **DEF-152** (AQP-508) | Sev-1 | Open: fixed on `master` (#845); CI proof passes at three widths; **the real-device half (H-1, E1 and E2) is the delivery lead's hand check** on the preview deployed from `9b230d3b`. E1 step 1 passed on an iPhone on 7 Dec; N-double-prime's H-1 is not yet run | G8 condition G8-C-DEF152-IOS (decision 2); blocks G8 until H-1 passes |
| **DEF-131** (AQP-488) | Sev-2 | Open: Row E verified in CI (ED-4, ED-6, ED-9); **ED-32 is a hand check (H-2)** | G8-C-FR064, "Open (team): built, proof owed"; H-2 |
| **DEF-087** (AQP-443) | Sev-2 | Open: fix merged (#730); Windows Stage 13 green; **real-hardware proof deferred with the local install** (option A) | listed as "fix merged and CI-proven; real-hardware proof deferred" (decision 5, KG-12); Pester 639 / 0 on the package of record |
| **DEF-163** | Sev-2 | Open in the record: fix merged; CI half met; rehearsal half (P3a, P4b, P4c) deferred with the install. (Jira shows it not open: reconcile) | same |
| **DEF-173** | Sev-2 | Open in the record: fixed (#940); update check deferred with the install. (Jira shows it not open: reconcile) | same |
| **DEF-171** (AQP-537) | Sev-2 | Open, **accepted in writing** (lists A and B, DL-544, DL-545); fix after G8 | decision 5 |
| DEF-234 (AQP-661) | Sev-2 | **Closed (Verified)** 18 Dec; still green on the push of record | G8-C-DEF234 Met |

**Open Sev-1: 1. Open Sev-2: 5 in the records (DEF-087, DEF-131, DEF-163, DEF-171, DEF-173; Jira shows 3, DEF-163 and DEF-173 not open there). None is new, none was changed by this delta, and none can be closed by code in the range.**

### 6.2 Open Sev-3 (by record; approximate), with the status at N-double-prime

| Group | IDs | Status at N-double-prime |
|-------|-----|--------------------------|
| **Fixed in this range, verified now** | DEF-231 (Test), DEF-232 (Product) | **Verified (CI)**, section 2.3; record files updated; Jira and GitHub need the transition (below) |
| **Accepted known limits, first update** | DEF-229 (Product; A1, A2, B2, B3), DEF-235 (Product; A9) | open, accepted by the delivery lead (DL-833, DL-848, DL-851, DL-890); no fix before G8; both carry the `known-limit` label |
| **Open, counted** | DEF-200 (Performance, NFR-009) | **leg 1 of 2 at N-double-prime** (section 3); G8 does not wait |
| **Open, DEF-161** | DEF-161 (Test / Product not excluded) | 0 events at the five sites in the regression of record; finding 1 6 of 10, finding 2 no credit (section 4) |
| **Fixed on `master`, hand looks pending (H-2 / H-6 look lines)** | DEF-216, DEF-223, DEF-225, DEF-227 (Product, conformance; #1131, #1144) | records still read "New"; the N-prime delta read them fixed and CI green; **reconcile the record status rows and Jira** |
| **Open Test defects (flake, budget, near-budget), hardening window or first update** | DEF-036, 043, 052, 057, 068, 071, 074, 082, 085, 088, 128, 140, 142, 144, 147, 155, 156, 157, 160, 162, 177 (regraded, Test), 181, 183, 186, 188, 192, 193, 194, 196, 197, 198, 199, 201, 202, 203, 204, 206, 207, 212, 213, 215, 230 | **No event in the regression of record: 0 retries, 0 failures in 3,006 passed**, so every flake watch was clean on this push. DEF-192's watch (`lead-warning.spec.ts:233`) and DEF-157's (`estimate-picture.spec.ts:440`) both passed on attempt 1 at all three widths. DEF-230's case (`estimate-tree.spec.ts:1074`) ran and passed (count stays 1 of 2). Each stays open on its own record; none is a G8 blocker (CLAUDE.md section 9; DL-806, DL-805) |
| **Open Product / UI Sev-3, first update or hardening window** | DEF-102, DEF-169, DEF-182 (known issue, iPhone lists), DEF-185 (stored width jump) | unchanged by the range; listed at G8 with the delivery lead's acceptance |
| Records that read open but are fixed on `master` (reconcile) | DEF-092, 096, 118, 121, 122, 125, 133, 139, 189 | "Fixed on `master` (reconciled 3 Dec)", Jira not closed |

Open Sev-4 by record: about 25 (including DEF-224, DEF-233 and DEF-236, section 7). The 57 Jira Bugs counted above are 1 Sev-1, 3 Sev-2 and 53 others of Medium or higher priority (about a dozen carry no severity label).

### 6.3 Recommended Jira and GitHub actions (not done by QA in this run)

1. Transition AQP-658 (DEF-231) and AQP-659 (DEF-232) to Done and close GitHub #1151 and #1152, with this report's section 2.3 as the comment. 2. Add the `known-limit` label to AQP-656 (already present) and confirm it on AQP-662 and AQP-663 (done 19 Dec, test plan 0.3.364). 3. Post the section 3 and 4 summaries on AQP-567 and AQP-525. 4. Reconcile the stale status rows listed above (QA's lane; not done in this delta).

## 7. Item 5: the known-limits list on the hand-check sheet

**Where it is.** `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-nprime.md` (the draft sheet for the delivery lead; it is still named for N-prime and no N-double-prime sheet exists yet). The list is in **section 1, "KNOWN LIMITS at N-double-prime ... (A1 to A10, B1 to B4)"**, placed straight after the KL-1 to KL-7 table and before "Not a known limit, so report it". It is **DL-890 (4) word for word**: A1 to A10, the line "Accepted just before N-prime and still open, for the same sheet:", B1 to B4, and "Not listed, because fixed: DEF-226, DEF-228, DEF-232, DEF-234". **One discrepancy to tell master:** the brief said to take the list from decision 5 of `g8-readiness-decisions.md`, but the A1 to B4 labels exist only in DL-890 (4); decision 5 holds the same items as unlabelled bullets (and the older ones). QA copied DL-890 (4) because it is the labelled text and says "QA copies (4) for the hand checks only". On the sheet, the new block states that for a check on N-double-prime it replaces KL-1 to KL-4 and keeps KL-5 to KL-7, and it adds a short QA note (not part of the verbatim list) on what the ux-expert measured: A5 stands, B1 did not reproduce locally, and A9's jump read 234 to 454 px.

**The package and the commit** (the coordinator's request) are in **section 0a of the same sheet, "Build and package of record at N-double-prime"**, each read by QA with `gh`: commit `9b230d3be87dae21fc12720f1d6b38171e57a89a` (run 50437507775 and run 50437507785 `headSha`); file `accucut-0.1.0-9b230d3-win-x64.zip`, 98.6 MB, SHA-256 `7ac341618089ba2e91de0b5c5f077518ba8f72a85d2c284742eef92a4d7ddb31` (the "Package:" line, job 155625578668 line 430; "SHA-256 ... matches." at lines 597 and 733); artifact `accucut-windows-package`, id 17288969294, 100,858,759 B, artifact digest `sha256:b420f7d299d60dcb8cc9756149e43ec0274d377016fd4f4ab4b84decdfcaa4cb` (it covers GitHub's zip wrapper only; the SHA-256 above is the one to check on the package file, DL-902 (i)), `expired: false`, expires 2027-01-02T03:39:20Z; run https://github.com/sankumar76/Accucut-Quotation/actions/runs/50437507775 (push, `master`, attempt 1, success); Pester "Tests Passed: 639, Failed: 0, Skipped: 0, Inconclusive: 0, NotRun: 0". All five values equal the coordinator's. Per DL-902 the sheet labels both hashes, gives the full digest, says that deploying is the delivery lead's act, carries no preview address or personal data, and repeats that KG-12 is unchanged.

**Sheet lines that are now wrong (the ux-expert's section 10, a sheet correction, not yet made).** L-6 and L-11 (SCR-06 name width) say 56 px at every tree width; the build now follows A5.29.6 (73 at T 248 and level 4, 125 at 300, 54.6 at 320). The failed-Recalculate line should read the 115 px bar and the sentence with no button; the finger's wrapped link is 54 px, not 52. The sheet's own header still says DRAFT and "N-prime"; making it a final N-double-prime sheet is the next step and needs the orchestrator's go (it also needs the preview commit written down at each check).

## 8. What blocks "ready for hand checks"

Nothing in QA's lane blocks it. The conditions that remain are not QA's to close:

1. **A preview deployed from `9b230d3b`** (or a later commit that differs only under `docs/**`, DL-836), with the commit written down at each check (DL-794 (1)). QA has not seen the deployment.
2. **The sheet must be finalised** (section 7, last paragraph): it is a DRAFT named for N-prime; the known-limits and package sections are in, the L-6, L-11 and Recalculate lines are not yet corrected.
3. **Still unread by QA, others' items under DL-894:** the measurement Nightly 50437727636 (reviewer-performance; G8-C-DEF145CLS), master's confirmation of this delta's DEF-200 and DEF-161 readings, and the three reviewers' deltas. N-double-prime is not frozen until those are read (DL-894).
4. **H-1 (DEF-152, Sev-1) and H-2 (DEF-131, Sev-2) are the delivery lead's hand checks**, as at N-prime.

## 9. Limits of this read

- Every "Pass" is the CI run of record, not a QA run. No browser, build or test was run by QA.
- The ACs of AQP-653, AQP-656 and AQP-525 are in Jira and the rulings; QA mapped the terms the PR bodies and rulings name, not a Jira AC list read line by line.
- The DEF-161 tally reads the five E2E shards of each run by test title; 25 logs were downloaded and read as data. The `[DIAG-T]` diagnostic runs (50427423375, 50433245343) were not re-read.
- The Sev-3 list is by record text, not Jira, and several record status rows are stale (section 6).
- Not read: the Lighthouse long tasks (reviewer-performance's), the measurement Nightly, the ux-expert's items not re-captured (C-10 to C-26 sweep, SCR-23, SCR-07 terms, the phone drawer after Calculate, DEF-232 case (d); `n2-recheck-2026-12-19.md` section 7).

## Issues for other roles

- **master:** (1) confirm finding 1's count (6 of 10) and whether `50353852583` (pre-amendment head) counts; (2) the A1 to B4 labels exist only in DL-890 (4), not in decision 5; (3) the cost view's TBT median of 138.5 ms (O-2) for reviewer-performance's read.
- **ux-expert:** the sheet corrections of your section 10 (L-6, L-11, the Recalculate bar, the 54 px link) are yours to word; DEF-224 needs a CI retest before it is closed or dropped from B1; A5.29.7's table (52) and A5.29.10b (54) disagree.
- **orchestrator:** the Jira and GitHub transitions in 6.3; the sheet's rename and finalisation; QA's file edits are committed by path in `records-u`, not pushed.
- **developer (first update):** DEF-161's mechanism fix for finding 2 (T1 route, #1162); DEF-192's step lines (DL-893 (4)).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/07-qa/delta-N2-9b230d3b-qa.md` (new), `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-nprime.md` (sections 0a and 1: package of record and the known-limits list), `docs/07-qa/defects/DEF-200-*.md`, `DEF-161-*.md`, `DEF-231-*.md`, `DEF-232-*.md`, `docs/07-qa/test-plan.md` (0.3.365)
- Jira / GitHub updates: none made (read only; recommended actions in 6.3)
- Open questions: none for the product-owner
- Risks raised: none new
- Recommended next agent: master (read this delta, DEF-200 leg 1 and DEF-161's count), then orchestrator (finalise the sheet and deploy the preview from `9b230d3b`)
