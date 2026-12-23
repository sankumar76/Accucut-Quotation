# Delta Review — Performance — N-prime `cc89d87b` to N-double-prime `9b230d3b` (master Nightly and code delta)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review type | Small delta review of the final-review phase (CLAUDE.md section 9 item 3). Baselines: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/performance.md` (the last delta) and `performance-lead-page-redispatch.md` |
| Range | `master` `cc89d87b` to N-double-prime `9b230d3be87dae21fc12720f1d6b38171e57a89a`: three commits, `8999a282` (#1156, F-2 SCR-06 row wrap), `7eb85cff` (#1158, test-only) and `9b230d3b` (#1157, F-1 and F-1d Engineer wrap on touch and phones, failed-Recalculate message rows). The head IS #1157's squash (DL-889 (1)) |
| Size | 29 files, +3,176 / -78. **Three files under `src/`**: `src/app/globals.css` (+39 / -3), `src/components/features/estimate-review/review-row-line.tsx` (+1 / -1), `review-texts.ts` (+2 / -1). The other 26 are tests (E2E, unit, support). `git diff --numstat cc89d87b 9b230d3b -- src/server src/lib src/app/api prisma scripts package.json package-lock.json lighthouserc.cjs .github` is **empty** |
| Runs read | **Nightly 50437671855**: `workflow_dispatch`, branch `master`, head `9b230d3be87dae21fc12720f1d6b38171e57a89a`, created 2026-12-19 03:27:17Z, completed. This is the DEF-200 leg and the NFR-009 to NFR-011 read of record. Jobs: Lighthouse reference run 155626132893 (success), Capacity and latency 155626132735 (success), Sweep, keyboard flows and browsers 155626132675 (success), Warm the Playwright cache 155626132502 (success), "CI feedback time" 155626132690 (failure, section 7). CI push run 50437507785 (head `9b230d3b`, 7 of 7 jobs success) for Stage 11b and job wall times |
| Method | Read-only. `git fetch`, `git diff`, `git show`, `git grep`; `gh run view`, the jobs API and the run's artifacts (`gh run download`) into **new folders** in my session temporary folder; a small Node script (kept in a separate folder, run on the JSON only) for the per-run figures. I opened no HTML, no `.xlsx`, ran no browser, build, test, container or `npm`. I did not dispatch, re-run or cancel anything |
| Date | 2026-12-19 |
| Jira | AQP-1 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. The product delta is CSS (the Lead's row wraps by container query; the Engineer's wrap now also reaches phones), one class string and one message string. **Every figure of record reads as it did at N-prime or better, on a comparable runner** (benchmarkIndex 2822 Wi-Fi, 8.8 % from B0, in the band). One Minor stays open (PRF-N2-01: 36 B of headroom on `/estimates/[code]`) and five Info. "CI feedback time" is the same known p95 failure as at N-prime (G8-C-CI), not something new |

## Count by severity

| Severity | Count | IDs |
|----------|------:|-----|
| Blocker | 0 | |
| Critical | 0 | |
| Major | 0 | |
| Minor | 1 | PRF-N2-01 |
| Info | 5 | PRF-N2-02, PRF-N2-03, PRF-N2-04, PRF-N2-05, PRF-N2-06 |

PRF-N2-01 carries PRF-NP-01 and PRF-D-01. PRF-N2-04 carries PRF-NP-05 and PRF-D-05. PRF-N2-05 carries PRF-D-04. PRF-N2-06 carries PRF-NP-03. The Lead-page findings of the measurement Nightly (PRF-N2-07 and PRF-N2-08) are in `performance-lead-page.md` of this folder. Nothing else carried from the baseline moves: PRF-F-04 (#575) and PRF-G8-02 to PRF-G8-05 stand as written, and no file under `src/server` changed.

## NFR impact

| NFR | Risk from the delta | Findings |
|-----|---------------------|----------|
| NFR-009 first-load JavaScript (200,000 B gzip; `/estimates/[code]` 197,000 B by DL-613) | **Low, and still tight on one route.** **196,964 B** on CI push run 50437507785: **+1 B** from N-prime's 196,963 B, **36 B** under DL-613's ceiling, 3,036 B under CI's 200,000. The other 22 route lines are identical to N-prime's | PRF-N2-01 |
| NFR-009 LCP 2,000 ms / TBT 200 ms | **Low.** Master Nightly, Wi-Fi, median of 5: Admin queue 310 / 3, assign 297 / 0, customers 291 / 56, **Engineer's 500-part page 201 / 19** (N-prime 200 / 27), cost view 291 / **139**. All under both lines. The cost view's TBT is 11 ms under the DEF-200 watch line of 150 (PRF-N2-02). The Lead's page is read in the measurement Nightly, not here | PRF-N2-02, PRF-N2-06 |
| NFR-010 API p95 under 500 ms at 25 users | **None from the code.** No server, repository, route or schema file changed. Capacity job green. The AC-4 line "tree while a 500-part export runs" reads p95 **463 ms** on this run's runner class (92.6 % of the line), against 232 ms at N-prime on a faster CPU class | PRF-N2-03 |
| NFR-011 500 customers x 50 rates | **None.** customers list p95 83 ms, one customer p95 131 ms (line 500 ms), green | none |
| NFR-011 500 rows (Lead's tree) | Read in the measurement Nightly | PRF-N2-07, PRF-N2-08 (other file) |
| CI feedback time (test strategy 10.5; frozen to G8 by section 9 item 4) | Slightly worse, already red by design (G8-C-CI). p95 30 m 19 s, median 27 m 56 s over 7 runs | PRF-N2-04 |

## What the product delta does, read for cost

| File | Change | Cost reading |
|------|--------|--------------|
| `src/app/globals.css` +39 / -3 | (a) six rules for the failed-Recalculate message and the busy line in `.review-action-bar`; (b) the Engineer's wrap block `a[data-part-id]` moves from `@media (width >= 1024px) and (pointer: fine)` to `@media (width < 768px), (width >= 1024px)`, so it **now reaches phones and touch from 1024 px**; (c) **the Lead's row wraps by container query**: `[data-review-row] { container-type: inline-size }`, four consumer rules (each with today's value as the fallback), and 18 `@container` blocks (9 plain, 9 triangle), each with a `:where()` ancestor chain of up to 10 `[data-part-row]` | See the five checks below |
| `review-row-line.tsx` | three Tailwind classes on the "View cost details" link | The Lead's page only. Adds bytes to the class string of a file in the `/estimates/[code]` first load: the route reads **+1 B** |
| `review-texts.ts` | `CALCULATE_FAILED` is a longer sentence (+1 line) | A string constant; negligible |

**Checks of the CSS, in order of what could cost most:**

1. **`container-type: inline-size` on every Lead row (500 containers at 500 rows).** It gives each row layout and style containment and makes the browser evaluate container queries during layout, so a page of 500 rows has 500 containers and 500 small style passes inside layout. **Measured, not only argued:** the Lead's page at 500 rows reads Style and Layout 134 / 206 / 209 ms (Draft / Prepared / Approved, simulated 4x slowdown, Wi-Fi, median of 5, measurement Nightly 50437727636) against 160 / 265 / 253 ms at N-prime (re-dispatch 50290035925, a runner 35.6 % faster), and TBT is 10 % to 17 % lower than the last in-band reading (H1: 388 / 415 / 360 ms). I see no cost at load that rises above the run-to-run spread. The detail is in `performance-lead-page.md`.
2. **Universal rightmost selectors on every page.** The 18 container blocks end in `> *`, so they sit in the universal bucket and are tried against every element that is restyled, on every route, not only the review page. Blink fails each try on the first test (is the parent `[data-review-row]`?), so I expect a few nanoseconds an element (estimate). **Measured:** pages that have no review row read the same Style and Layout as at N-prime. Wi-Fi medians, N-prime Nightly 50266727925 against 50437671855: `/masters/customers` (19,666 elements) 259 to 255 ms, `/queue` 124 to 117, `/assign` 91 to 86, cost view (6,709 elements) 199 to 200, `/about` 23 to 22. No page moved by more than the spread of its own five runs. No finding.
3. **`:has()` in the nine triangle blocks and in the new message rules.** All are relative **child** tests (`:has(> a > span:last-child > svg:not([data-completeness]))`, `:has(> [data-slot='alert'])`): three levels at most, bounded to the row's own children, invalidated only when that row's status icon or triangle changes. The message rules are keyed on `.review-action-bar > div`, a handful of elements. No finding.
4. **The Engineer's wrap now reaches phones (width under 768 px), which is the NFR-009 Lighthouse profile (360 x 800).** N-prime's report said the profile was not reached; **it is now**. Master Nightly: the Engineer's 500-part page reads LCP 201 / TBT 19 ms Wi-Fi (N-prime 200 / 27) and 638 / 26 Slow 4G (642 / 29), Style and Layout 114 ms (117), CLS 0.0107 on all 10 runs (unchanged). **Caveat, PRF-N2-06:** on a phone the tree sits in a drawer; I did not verify whether the Lighthouse load lays out the closed drawer's 500 rows, so the cost of an **open** drawer with the wrap rules at 500 rows is not read.
5. **Drag of the tree's width.** The Lead's tree has the same handle as the Engineer's (`review-tree-column.tsx` uses `useTreeWidth`; `--tree-w` is written once per animation frame on the grid, `use-tree-width.ts`). Each frame now also re-evaluates the container conditions of the rows whose width changed (500 rows, at most 18 conditions each, a few thousand comparisons, **under 1 ms, estimate**) and restyles only rows that cross a threshold. The layout of the tree itself was there before. **Not measured** (no browser, and the measurement branch carries no drag file): PRF-N2-08 in `performance-lead-page.md`.

Not found anywhere in the product diff (`src/`): a query, fetch, timer, listener, cache, loop over a collection, new dependency or new script. The JavaScript change is one class string and one message string.

## First-load JavaScript, per route (CI, gzip, Stage 11b)

Read from the job log of **CI push run 50437507785, head `9b230d3b`, job "Stages 1 to 11b" (155625578740), success**, against N-prime's job 155038121833 (master run 50266603012, which my last delta read).

| Route | N-prime `cc89d87b` | **N-double-prime `9b230d3b`** | Change | Headroom to CI's 200,000 | To DL-613's 197,000 |
|---|---:|---:|---:|---:|---:|
| `/estimates/[code]` | 196,963 | **196,964** | **+1** | 3,036 | **36** |
| `/queue` | 195,741 | 195,741 | 0 | 4,259 | (RISK-020 trigger 198,000: 2,259) |
| `/assign` | 187,729 | 187,729 | 0 | 12,271 | |
| `/masters/customers` | 182,615 | 182,615 | 0 | 17,385 | |
| `/account` | 173,388 | 173,388 | 0 | 26,612 | |
| `/estimates/[code]/costs/[slNo]` | 169,042 | 169,042 | 0 | 30,958 | |

I compared **all 23 route lines** by number: **22 are identical, one moved: `/estimates/[code]`, +1 B**. Every route reads PASS against 200,000. The brief's "196,964 B, unchanged" is right against #1157's own run (DL-894 (e)); against N-prime it is one byte more, from the added class names in `review-row-line.tsx`. A style sheet is not counted by Stage 11b.

## Nightly 50437671855 on master at `9b230d3b`: Lighthouse, capacity, the others

### Runner and validity

| Item | Wi-Fi (pass or fail) | Slow 4G (report only) |
|---|---|---|
| Median benchmarkIndex (the log's own line; B0 2,594.5, band 2,335 to 2,854) | **2822, 8.8 % from B0: comparable. IN BAND** | 2841, 9.5 %: comparable. In band |
| Raw runs (30 per profile, my read of the reports) | 2,725.5 to 2,868.5; 25 of 30 inside the band | 2,720 to 2,885.5; 23 of 30 inside |
| Chromium / Lighthouse | 158.0.0.0 / 13.6.0, mobile 360 x 800, simulated throttling, CPU slowdown 4 | same |
| Validity (DL-719 (1)(ii)) | 60 of 60 reports: `finalDisplayedUrl` equals the requested URL, first request status 200, no `runtimeError` | same |

For comparison, N-prime's Nightly read 2832 (9.2 %). **Same runner class, no scaling needed.**

### Readings, median of 5 (LCP ms / TBT ms), every run given

| Page | Run 50437671855 Wi-Fi, LCP runs | LCP | TBT runs | **TBT** | N-prime 50266727925 | H1 (run 48479424231) | Line |
|---|---|---:|---|---:|---|---|---|
| `/queue` (Admin) | 303 / 309 / 310 / 311 / 311 | 310 | 14 / 2 / 4 / 2 / 3 | 3 | 308 / 7 | 295 / 5 | 2,000 / 200 |
| `/assign` (Admin) | 297 / 293 / 298 / 292 / 300 | 297 | 0 / 0 / 0 / 0 / 0 | 0 | 297 / 0 | 294 / 0 | 2,000 / 200 |
| `/masters/customers` (Admin, 500 customers) | 291 / 292 / 292 / 291 / 291 | 291 | 18 / 8 / 56 / 86 / 101 | **56** | 291 / 90 | 291 / 32 | 2,000 / 200 (watch 100, PRF-F-03) |
| **`/estimates/Q-2099-0001` (Engineer, 500 parts)** | 219 / 195 / 211 / 201 / 199 | **201** | 42 / 53 / 18 / 19 / 16 | **19** | 200 / 27 | 210 / 45 | 2,000 / 200 |
| **`/estimates/Q-2099-0002/costs/1.1.1` (Admin)** | 318 / 291 / 291 / 318 / 291 | 291 | 139 / 49 / 147 / 63 / 140 | **139** | 315 / 72 | 374 / 105 | 2,000 / 200 (DEF-200: 200, watch 150) |
| `/about` (reported) | 194 / 195 / 198 / 198 / 196 | 196 | 0 / 0 / 28 / 31 / 0 | 0 | 201 / 0 | 197 / 6 | |

| Page (Slow 4G, reported only) | LCP / TBT, run 50437671855 | N-prime | H1 |
|---|---|---|---|
| `/queue` | 969 / 2 | 972 / 4 | 968 / 7 |
| `/assign` | 952 / 0 | 956 / 0 | 956 / 0 |
| `/masters/customers` | 1,101 / 77 | 1,100 / 40 | 1,101 / 55 |
| Engineer's 500 parts | 638 / 26 | 642 / 29 | 645 / 85 |
| Cost view | 952 / 88 | 980 / 82 | 1,188 / 82 |
| `/about` | 641 / 0 | 638 / 0 | 644 / 0 |

**All five key screens pass both lines.** **CLS:** 0 on every run of every page except the Engineer's page, which reads **0.0107 on all 10 runs** (5 Wi-Fi, 5 Slow 4G), the known reported figure (H1 0.011, N-prime 0.0107), element `div.lg:grid > main#main > div.flex > div.min-w-0`. Server response time (Wi-Fi median): queue 41 ms, customers 91, cost view 107, Engineer's 14; N-prime 39, 100, 118, 15.

### DEF-200: the cost view (leg 1 of 2 at N-double-prime, DL-889 (2), DL-813 (3))

| Item | Reading |
|---|---|
| Rule (DL-813 (3)(b)) | Median of 5 Wi-Fi TBT at most 200 ms; a benchmarkIndex below 1,946 is unread; a single run over 200 ms or a median over 150 ms is a watch note, not a fail |
| Runner | benchmarkIndex 2822 (8.8 %), in band, far above 1,946 |
| **Median TBT** | **139 ms**. **At most 200: the reading passes** |
| Spread | 139 / 49 / 147 / 63 / 140. Highest single run 147 ms. **No run over 200 ms. The median is under 150, so no watch note by the rule**, but only by 11 ms |
| Against earlier readings | N-prime 72 (73 / 95 / 64 / 72 / 30), H1 105. The median is **67 ms higher than N-prime** on a comparable runner |
| Is it the code? | **No evidence that it is, and three reasons to think it is not.** (i) No file reachable from the cost view changed: its first-load JavaScript is 169,042 B at both heads, and none of the three `src/` files is on its route. (ii) Its main-thread work is the same: Style and Layout 200 ms (N-prime 199), Script Evaluation 257 (247), Script Parsing 108 (109), Parse HTML and CSS 97 (103). The extra TBT sits in the browser's own "Other" bucket, which ranged 329 to 529 ms across these five runs. (iii) **The same code, same head, read by the measurement Nightly a few seconds later on another runner: 124 / 66 / 114 / 74 / 76, median 76** (LCP 317). Two runners, same commit, 63 ms apart |
| LCP | 291 ms (N-prime 315, H1 374): better |

I record DEF-200's leg 1 as **a pass on the reading rule, with a watch**: 139 ms is under the 150 ms line, its runs split into two groups (three at 139 to 147, two at 49 to 63), and the next leg could land over 150 on the same code. That would be a watch note by DL-813 (3)(b), not a fail. QA records the count.

### Capacity and latency (job 155626132735, success)

Machine on this run: **AMD EPYC 7763, 4 vCPU**. N-prime's run was on an Intel Xeon 6973P-C; the measurement Nightly of this head was on an AMD EPYC 9V74. **Three runs, three CPU classes**, so the figures below move with the runner, not the code (no server file changed).

| Line (p95 ms; line 500 ms) | **N-double-prime master (EPYC 7763)** | N-prime (Xeon 6973P-C) | N-double-prime measurement run (EPYC 9V74) |
|---|---:|---:|---:|
| NFR-011 customers list / one customer | 83 / 131 | 63 / 110 | 57 / 90 |
| NFR-010, 25 users: queue / tree / part form / cost details / part save | 9 / 40 / 6 / 50 / 14 | 10 / 41 / 7 / 37 / 14 | 17 / 49 / 11 / 40 / 42 |
| Throughput at 25 users, NFR-011 | 101.1 req/s | 140.9 | 125.5 |
| **AC-4, 25 users while a 500-part export runs: queue / tree / part form / cost details** | 185 / **463** / 103 / 209 | 129 / 232 / 47 / 181 | 123 / 273 / 12 / 169 |
| Exports completed in the window (reported) | 12 (p50 2,354 ms) | 18 (p50 1,547) | 16 (p50 1,847) |
| Own-password change p95 (reported, line 1,000) | 130 | 91 | 124 |
| Errors, every line | 0 | 0 | 0 |

All "pass" lines pass. The one to watch is AC-4's tree line at 463 ms (PRF-N2-03). The sweep, keyboard flows and browsers job and the warm-cache job are success; I did not read their logs (they are not performance lines).

## What I checked and found sound

| Area | Read | Result |
|------|------|--------|
| Database, I/O, network | `git diff --name-only` | No file under `src/server`, `src/lib`, `src/app/api`, `prisma/`, `scripts/`, `lighthouserc.cjs` or the workflows. No query, index, fetch, timeout, retry or pool setting changed |
| Memory | The diff | No cache, map, listener, observer or closure added; the JavaScript change is one class string and one message string |
| No forced reflow, no script | The diff under `src/` | The row "decides from its own width" in CSS, the cheapest way (no `ResizeObserver` per row, 0 B of JavaScript, as DL-850 (1) says) |
| Fallbacks | `globals.css` the four consumer rules | Each reads a custom property with today's value as the fallback, so a row that does not wrap computes the same layout as before; I did not run it (the E2E tests do) |
| Reach of the message rules | `globals.css` the six new `.review-action-bar` rules | They match only in the failed-Recalculate error path and the busy line after it (`:has(> [data-slot='alert'])`); an idle bar is not touched |
| Windows package and CI | Not in this delta's performance scope | The package of record is master's (DL-894 (d)); I did not re-read it |

## "CI feedback time" in both Nightlies (DL-286, G8-C-CI)

Both runs fail the same job with the same message. Log of job 155626132690 (master run) and of job 155626326044 (measurement run), the step `npx tsx scripts/check-ci-time.ts`:

> CI feedback time of "Stages 1 to 11" (only 7 runs, fewer than the 20 asked for): **p95 30 m 19 s** (target at most 10 m), **median 27 m 56 s** (early warning over 6 m). ... p95 over 9 minutes (DL-095, DL-102): CI feedback is too slow. `##[error]Process completed with exit code 1.`

**Confirmed: it is the known frozen item, not a new failure.** It measures the wall-clock of other CI runs of "Stages 1 to 11" against a 10-minute p95; it runs for under a minute, measures none of this run's code, and is **the only job** that makes either run's conclusion read "failure". At N-prime (run 50266727925) it read p95 28 m 02 s, median 24 m 45 s over 6 runs. **It is the same failure, 2 m 17 s worse at p95 and 3 m 11 s worse at the median, over one more run** (PRF-N2-04). It needs written acceptance under section 9 item 4 at sign-off (G8-C-CI, RISK-023); I do not grade it.

## Findings

| ID | Severity | File:line (`9b230d3b`) | NFR | Issue | Why (evidence and estimate) | Suggested fix |
|----|----------|------------------------|-----|-------|-----------------------------|---------------|
| **PRF-N2-01** | Minor (watch, with a written trigger; RISK-060; carries PRF-NP-01 and PRF-D-01) | `scripts/lib/js-budget.ts:12,40` (`DEFAULT_LIMIT_BYTES` 200,000; `ROUTE_LIMITS` empty); route `/estimates/[code]` (Stage 11b, job 155625578740) | NFR-009 | `/estimates/[code]` reads **196,964 B gzip: 36 B under DL-613's 197,000 B**. It was 196,963 B at N-prime, so **#1156 to #1158 moved it by +1 B** (the added class names in `review-row-line.tsx`). CI still does not enforce 197,000 (it reads "limit 200,000", headroom 3,036) | **CI** (23 route lines, 22 identical, one +1 B). The margin is smaller than one more class string; a PR that adds a class, an import or a `'use client'` file in this route's first load can cross 197,000 B and **no check fails**; DL-613 (2) sends such a PR to the delivery lead | No code change. Until G8: the orchestrator reads Stage 11b of every PR that touches a file reachable from this route's first load and sends a figure above 196,999 B to the delivery lead. After G8: put the ceiling in `ROUTE_LIMITS` (PRF-G8-03, PRF-G8-04). **Becomes Major** if a PR merges above 197,000 B without the delivery lead's word |
| PRF-N2-02 | Info (watch) | Cost view `/estimates/[code]/costs/[slNo]`; no source file | NFR-009, DEF-200 | The DEF-200 leg reads **median TBT 139 ms** (limit 200, watch 150): a pass, 11 ms under the watch line, and 67 ms higher than N-prime's 72 on a comparable runner | **CI** (artifact of run 50437671855). Runs 139 / 49 / 147 / 63 / 140; the same code read 76 on the measurement run's runner; route bytes and Style and Layout unchanged. The rise sits in the browser's "Other" bucket | None. The next leg could exceed 150; that would be a watch note, not a fail (DL-813 (3)(b)). QA records the per-run spread |
| PRF-N2-03 | Info (watch) | Capacity and latency job (155626132735), AC-4 "tree" line while a 500-part export runs | NFR-010 | The tree line reads **p95 463 ms against the 500 ms line (92.6 %)** on this run's runner (EPYC 7763), a pass. On the measurement run's runner (EPYC 9V74) the same code reads 273 ms, and at N-prime on a Xeon 6973P-C it read 232 ms | **CI** (three capacity reports). No server file changed; the export count in the window fell from 18 to 12 and the export p50 rose from 1,547 to 2,354 ms, which is the same slower-CPU shape. The run is graded on a runner that "is not the production host" (OQ-3 in the report) | None for the code. A runner of this class can put a green line within 40 ms of its limit with no product change; note for sign-off that the capacity line is a CI-runner figure. After G8: print the CPU class next to each line in the summary and read the line against runs on the same class |
| PRF-N2-04 | Info (CI feedback; frozen to G8; carries PRF-NP-05 and PRF-D-05) | CI wall time (jobs API); `tests/e2e/**` and `tests/unit/**` (+3,134 lines of tests in the range) | CI feedback time | "CI feedback time" reads **p95 30 m 19 s, median 27 m 56 s** over 7 runs (N-prime p95 28 m 02 s, median 24 m 45 s over 6). Slowest E2E shard of the push run: 25 m 05 s (shard 5), against 23 m 36 s (shard 2) at N-prime | **CI** (job log; jobs API of runs 50437507785 and 50266603012). The range touches 26 test files and adds four new E2E specs (about 1,270 lines) to a suite that already misses its target | None: CI feedback work is frozen to G8 (section 9 item 4). Note for the post-G8 CI list (PG-CI-1) |
| PRF-N2-05 | Info (carries PRF-D-04) | `src/app/globals.css` (+39 / -3; 11,187 B of added source) | NFR-009 | The global sheet grows again. The 18 container blocks are 6,994 B of source and **about 0.8 KB gzip** (a gzip of the blocks alone is 795 B); with the other added rules **about 0.8 to 1.0 KB gzip in the built sheet, estimate** (the build removes the long comments, which are most of the 11 KB). The sheet is cached and read by every route | **Estimate** from `gzip -9` of the added text. At the Slow 4G profile's 1,475 kbit/s this is about 5 ms on a first visit, under 1 ms on Wi-Fi; not part of Stage 11b. Pages that do not use the rules read no worse (check 2 above) | None for G8. If the sheet is split after G8, the Lead's block (the 18 container rules) is the one that applies to a single route |
| PRF-N2-06 | Info (unmeasured profile; carries PRF-NP-03) | `src/app/globals.css:514-522` (the Engineer's wrap block, now `@media (width < 768px), (width >= 1024px)`); `tree-node.tsx:40` | NFR-009 | The wrap rules now reach phones and a finger from 1024 px, so they are inside the NFR-009 Lighthouse profile. The page reads **no worse** (201 / 19 ms, 638 / 26 Slow 4G, Style and Layout 114 ms vs 117). **Not read:** an **open** phone drawer with 500 rows, and a finger at 1024 px with 500 rows | **Estimate:** 4 or 5 flex items a row, a child-only `:has()`, no script; the cost of the wrap pass is tens of microseconds a row (about 5 to 10 ms for 500 rows, once a layout). I do not know whether the Lighthouse load lays out a closed drawer's rows | None for G8. One trace of a phone-width page with the drawer open at 500 parts would close it (a browser, so not mine, and not now). I do not expect a finding |

## Notes on the Minor finding

**PRF-N2-01** is the same watch as at N-prime, read on the run it asked for (the push run of the final squash). It is one byte worse (36 B left, from 37 B). It stays Minor because no check can fail on it. If a hardening PR touches anything on the route's first load before G8, its Stage 11b line decides.

## Issues for other roles

| To | Issue |
|----|-------|
| master / QA | DEF-200 leg 1 of 2 at N-double-prime reads 139 ms median, runs 139 / 49 / 147 / 63 / 140, benchmarkIndex 2822, in band: a pass with a watch (PRF-N2-02). The measurement Nightly of the same head reads the cost view at 76 ms; it is not a leg (DL-813 (3)(a)) |
| master | G8-C-CI: "CI feedback time" is the only red job in both Nightlies, p95 30 m 19 s, median 27 m 56 s; written acceptance at sign-off (PRF-N2-04) |
| product-manager | PRD NFR-009 row: record 197,000 B (DL-613) for `/estimates/[code]` (PRF-G8-04, still open), and say whether the check is to enforce it. PRD NFR-010 gives no CPU class for the capacity line (PRF-N2-03); assumption used: the line is read on the CI runner it ran on |
| reviewer-quality (not verified by running) | The 18 container blocks repeat a long declaration list and a `:where()` chain by hand (112 + 14 d, 136 + 14 d); `tests/unit/scr06-row-wrap-css.test.ts` pins them. A maintainability point, not a performance one |

## Hand-off
- Status: COMPLETE
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity in this file: Blocker 0, Critical 0, Major 0, Minor 1 (PRF-N2-01), Info 5 (PRF-N2-02 to PRF-N2-06). With `performance-lead-page.md`: Info 2 more (PRF-N2-07, PRF-N2-08); totals Blocker 0, Critical 0, Major 0, Minor 1, Info 7
- Figures of record: `/estimates/[code]` **196,964 B** gzip on CI run 50437507785 (+1 B from N-prime, 36 B under 197,000). Master Nightly 50437671855: benchmarkIndex **2822 Wi-Fi (8.8 %, in band)** and 2841 Slow 4G (9.5 %); Engineer's page **201 / 19**; cost view **291 / 139** (DEF-200 leg 1 of 2: pass, watch); customers 291 / 56; queue 310 / 3; assign 297 / 0
- "CI feedback time": confirmed the same known p95 failure (p95 30 m 19 s, median 27 m 56 s over 7 runs) in both Nightlies; the only red job in each
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-cc89d87b-n2/performance.md` (this file; not added, committed or pushed)
- Jira / GitHub updates: none made (read-only `gh run view`, the jobs and artifacts API of runs 50437671855, 50437727636, 50437507785, 50266603012, 50266727925)
- Open questions: none new
- Risks raised: RISK-060 still reads "36 B left" (PRF-N2-01); no new risk
- Tooling gaps: no browser, no trace: the wrap cost on an open phone drawer and the 500-row drag are estimates (PRF-N2-06, PRF-N2-08). The CSS bytes are an estimate from `gzip -9` of the added source. Downloads are in new folders in my session temporary folder (`prf-n2-art-master`, `prf-n2-art-lead`, `prf-n2-art-nprime-cap`, `prf-n2-ci`, `prf-n2-scripts`, `n2-master-logs`, `n2-lead-logs`; also two empty folders, `n2-lead-art` and `n2-scripts`, made by mistake), left in place because `rm` is not allowed; they hold invented estimates and CI logs only, and go on the delivery lead's housekeeping list (DL-856 (4))
- Recommended next agent: master. Record DEF-200's leg 1 and the Nightly of record, then read `performance-lead-page.md` for the Lead's page (two items go to master there)
