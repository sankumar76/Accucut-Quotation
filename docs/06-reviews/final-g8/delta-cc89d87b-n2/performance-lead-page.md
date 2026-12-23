# Performance Read of the Lead's Review Page at N-double-prime `9b230d3b` (PRF-D-02, G8-C-DEF145CLS, PRF-NP-06 watch, DL-850 (7))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Date | 2026-12-19 |
| Jira | AQP-1 |
| Run read | Nightly **50437727636** (`workflow_dispatch`), branch `measure/prf-n2-lead`, head `4fe25d174063df98c5eeb3a218a2eca55209ed2c`, created 2026-12-19 03:27:53Z, completed 03:55:33Z. Lighthouse job **155626326083** ("Lighthouse reference run"): success, 27 min. Capacity and latency (155626326092), Sweep, keyboard flows and browsers (155626326058), Warm the Playwright cache (155626325836): success, not read here. "CI feedback time" (155626326044): failure, section 7. Graded under DL-842 (2) as DL-855 and DL-856 left it, and DL-850 (7) |
| Method | Read-only. `git fetch`, `git diff`, `git show` and `git patch-id` for the branch; `gh run view`, `gh run list`, the job logs through the jobs API (colour codes stripped), and the run's `lighthouse-reports` artifact through `gh run download`, into new folders in my session temporary folder. From the 150 reports I read numbers only (a small Node script in a separate folder, run on the JSON). I opened no HTML, ran no browser, built nothing, ran no test, and did not dispatch, re-run or cancel anything |
| Baselines | N-prime re-dispatch `performance-lead-page-redispatch.md` (run 50290035925, `9242cbf0`, benchmarkIndex 3518, interim); H1 (run 48479708495, `d11bcace`, benchmarkIndex 2876, in band) as quoted there |
| Status | **The read of record for the Lead's page at N-double-prime (DL-842 (4), DL-856 (1))** |
| **Verdict** | **PRF-D-02: MET. G8-C-DEF145CLS: MET. PRF-NP-06: stays closed, and the DL-856 watch finds nothing: not one of the 45 Wi-Fi and 45 Slow 4G Lead-page runs above 0, in any state.** The runner is **in band** (2850, +9.8 %), the first in-band read of the Lead's page since H1. **Two items go to master, neither a Major:** the 500-row Draft load reads **+10.03 %** over its last graded reading (DL-850 (7)(ii), on the letter), and the **500-row drag cost is not measured** by this run (DL-850 (7)(iii); the branch carries no drag file). No Blocker, Critical or Major |

## 1. Identity (DL-842 (2)(i), DL-855 (a) to (e), DL-889 (3))

| Check | Read | Result |
|---|---|---|
| Run head | `gh run view 50437727636`: `headSha` = `4fe25d174063df98c5eeb3a218a2eca55209ed2c`, `headBranch` = `measure/prf-n2-lead`, event `workflow_dispatch` | Pass |
| Branch from N-double-prime | `git rev-parse 4fe25d17^` = `9b230d3be87dae21fc12720f1d6b38171e57a89a`; `git merge-base --is-ancestor 9b230d3b 4fe25d17` true; one commit on top | Pass (DL-855 (a)) |
| Only the two measurement files | `git diff --numstat 9b230d3b 4fe25d17`: `lighthouserc.cjs` 17 / 1 and `scripts/seed-lighthouse-data.ts` 83 / 1, and nothing else (`--stat`: 2 files, +100 -2). No `src/`, no workflow, no drag-cost file | Pass (DL-855 (b)) |
| Patch-id | `git show 4fe25d17 \| git patch-id --stable` = `5429e026673e45e488d8604ad2d3bedd50526fd2`; `git show 9242cbf0 \| git patch-id --stable` = the same | Pass: the H1 patch |
| Never merged | `git branch -r --contains 4fe25d17` lists only `origin/measure/prf-n2-lead`; `git merge-base --is-ancestor 4fe25d17 origin/master` is false | Pass (DL-855 (c)) |
| One dispatch | `gh run list --branch measure/prf-n2-lead`: one run, 50437727636 | Pass (DL-855 (d)) |

So the product code under test is `9b230d3b` exactly, plus the two measurement files. **Identity: pass.**

## 2. Benchmark band (DL-842 (2)(ii)): IN BAND

| Profile | Median benchmarkIndex (B0 2,594.5) | Distance | The log's own verdict |
|---|---:|---:|---|
| Wi-Fi (pass or fail) | **2850** | **+9.8 %** | "comparable" |
| Slow 4G (report only) | 2806 | +8.2 % | "comparable" |

- Chromium 158.0.0.0, Lighthouse 13.6.0, mobile 360 x 800, simulated throttling, CPU slowdown 4, as at H1 and N-prime. The band is 2,335.05 to 2,853.95 (10 %). **2850 is inside it, 4 points from the upper edge**. My read of the 75 Wi-Fi reports gives a median of 2,849.5 and a range of 2,727.5 to 2,968; 41 of the 75 runs are individually inside the band.
- **The runner was fast, at the edge.** The first dispatch at N-prime read 3417 and the re-dispatch 3518; this one is about as fast as the master Nightly of the same hour (2822). Two states are not inside the band on their own medians: the gated pages `-0004` (2,909.5, +12.1 %) and `-0005` (2,945.5, +13.5 %) were measured while the runner was faster. DL-842 (2)(ii) judges the run's median, which is in band, so the run is graded. **As a cross-check I applied DL-719 (3)'s scaling to each gated page on its own benchmarkIndex** (an estimate): every gated figure stays at or under half its line.

| Gated state (Wi-Fi) | Page benchmarkIndex | LCP median | LCP scaled (estimate) | Half line | TBT median | TBT scaled (estimate) | Half line |
|---|---:|---:|---:|---:|---:|---:|---:|
| `-0001` 1 row, Draft | 2,839 | 265 | 290 | 1,000 | 26 | 28 | 100 |
| `-0002` 1 row, Prepared | 2,844.5 | 275 | 302 | 1,000 | 21 | 23 | 100 |
| `-0004` 53 rows, Draft | 2,909.5 | 315 | 353 | 1,000 | 1 | 1 | 100 |
| `-0005` 53 rows, Prepared | 2,945.5 | 320 | 363 | 1,000 | 9 | 10 | 100 |

- Nothing in the same run needs the scaling to pass; the table shows the result does not depend on the runner being fast.

## 3. Validity (DL-842 (2)(iii), DL-719 (1)(ii))

All **150 reports** (15 pages x 5 runs x 2 profiles): `finalDisplayedUrl` equals the requested URL (no sign-in redirect), first request status 200, no `runtimeError`. **Pass.**

**Element count** (identical on all five runs of a page, Wi-Fi): Draft **791 / 1,898 / 14,549**, Prepared **818 / 2,232 / 17,519**, Approved **804 / 2,122 / 16,515** at 1 / 53 / 500 rows. It rises from 1 to 53 to 500 rows in every state, so the real page was measured at the real size. The counts are exactly those of both N-prime dispatches (the delta is CSS, a class string and a message string, so no markup was added or removed). **Pass.**

## 4. Readings (Wi-Fi, pass or fail; median of 5, every run given)

Page key as before (invented data): `Q-2097-0001` to `-0003` 1 row Draft, Prepared, Approved; `-0004` to `-0006` 53 rows; `-0007` to `-0009` 500 rows. Source: the artifact's own reports.

| Page | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median | CLS, five runs |
|---|---|---:|---|---:|---|
| `-0001` 1 row, Draft (gated) | 265 / 281 / 256 / 261 / 283 | 265 | 80 / 29 / 19 / 26 / 21 | **26** | 0 / 0 / 0 / 0 / 0 |
| **`-0002` 1 row, Prepared (gated)** | 275 / 252 / 261 / 287 / 300 | **275** | 16 / 19 / 63 / 21 / 33 | **21** | 0 / 0 / 0 / 0 / 0 |
| `-0003` 1 row, Approved | 295 / 255 / 261 / 289 / 256 | 261 | 17 / 8 / 19 / 9 / 8 | 9 | 0 / 0 / 0 / 0 / 0 |
| `-0004` 53 rows, Draft (gated) | 315 / 291 / 290 / 324 / 324 | 315 | 1 / 7 / 7 / 1 / 0 | **1** | 0 / 0 / 0 / 0 / 0 |
| **`-0005` 53 rows, Prepared (gated)** | 320 / 299 / 319 / 329 / 320 | **320** | 19 / 7 / 4 / 9 / 24 | **9** | 0 / 0 / 0 / 0 / 0 |
| `-0006` 53 rows, Approved | 319 / 318 / 319 / 297 / 291 | 318 | **103** / 0 / 3 / 5 / 4 | 4 | 0 / 0 / 0 / 0 / 0 |
| `-0007` 500 rows, Draft (reported) | 384 / 370 / 385 / 384 / 442 | 384 | 321 / 382 / 324 / 346 / 329 | 329 | 0 / 0 / 0 / 0 / 0 |
| `-0008` 500 rows, Prepared (reported, PRF-G8-05) | 430 / 410 / 430 / 473 / 426 | 430 | 409 / 333 / 344 / 343 / 373 | 344 | 0 / 0 / 0 / 0 / 0 |
| `-0009` 500 rows, Approved (reported) | 411 / 428 / 425 / 411 / 428 | 425 | 286 / 323 / 324 / 439 / 323 | 323 | 0 / 0 / 0 / 0 / 0 |

(The runs are in the order of their fetch time; the medians equal the job log's table: `-0001` 265 / 26, `-0002` 275 / 21, `-0003` 261 / 9, `-0004` 315 / 1, `-0005` 320 / 9, `-0006` 318 / 4, `-0007` 384 / 329, `-0008` 430 / 344, `-0009` 425 / 323.)

**Grade against the lines (DL-842 (2)(iv)), Prepared, median of 5:**

| State | LCP (line 2,000 ms) | TBT (line 200 ms) | Result |
|---|---|---|---|
| 1 row | 275 ms (14 %) | 21 ms (11 %) | **MET** |
| 53 rows | 320 ms (16 %) | 9 ms (5 %) | **MET** |

The Draft states read LCP 265 / 315 ms and TBT 26 / 1 ms, also inside the lines. **No single run of the four gated states reaches 200 ms TBT or 2,000 ms LCP** (worst TBT 80 ms, in `-0001` run 1; worst LCP 329 ms). The one TBT run over 100 ms among the 1-row and 53-row pages is `-0006` run 1, 103 ms, an Approved page that is not gated. **No Major under PRF-NP-02's TBT or LCP trigger.**

Slow 4G (reported only, in band at 2806): Prepared 1 row LCP 828 / TBT 20; 53 rows 965 / 4; 500 rows Prepared **1,867 / 420**, which is 93.4 % of the 2,000 ms LCP line, as at H1 (1,866) and N-prime (1,864). Server response time, single user, Wi-Fi median: 1 row 33 / 35 / 32 ms, 53 rows 57 / 55 / 52, 500 rows 183 / 233 / 230. Inside 500 ms; the delta changed no server file.

## 5. CLS (G8-C-DEF145CLS, DL-842 (2)(v), and the DL-856 watch)

**Gated states** (`Q-2097-0001`, `-0002`, `-0004`, `-0005`): median of 5 and every run.

| State | Wi-Fi, five runs | Wi-Fi median | Slow 4G, five runs | Slow 4G median |
|---|---|---:|---|---:|
| `-0001` 1 row, Draft | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0002` 1 row, Prepared | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0004` 53 rows, Draft | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0005` 53 rows, Prepared | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |

**All four gated medians are 0.000, and every one of the 20 gated Wi-Fi runs (and the 20 Slow 4G runs) is exactly 0. G8-C-DEF145CLS: MET at N-double-prime.**

**The DL-856 (2) watch (all six states at 1 and 53 rows; any single run above 0 whose element is in `#review-actions` makes PRF-NP-06 a Minor; a median above 0.000 in a gated state is a Major; a single run above 0.1 anywhere comes to master the same day):**

- Draft, Prepared and Approved at 1 and 53 rows: **30 Wi-Fi runs and 30 Slow 4G runs, every one exactly 0.** No layout-shift element at all in any of them, so none in `#review-actions`.
- The 500-row pages (reported): 15 Wi-Fi and 15 Slow 4G runs, also 0.
- **The only run above 0 in the whole artifact (150 reports) is the Engineer's page `Q-2099-0001`: 0.0107 on all 10 runs**, element `div.lg:grid > main#main > div.flex > div.min-w-0`, the known reported figure (H1 0.011; N-prime 0.0107 on every run). It is not a Lead page, it is under 0.1, and it did not change.
- **PRF-NP-06 is not re-opened.** The two N-prime shifts (0.0158 once, 0.0015 once, both at 53 rows, both the sticky bar's button row on a cold font file) did not occur in any of the 90 Lead-page runs here (45 of each profile). I do not read this as proof the shift cannot happen; it is a count of 0 in 90 runs after the sticky-bar change of #1157 (the failed-Recalculate message rows).
- No single run of any Lead page above 0.1. Nothing comes to master under that term.

## 6. The 500-row terms of DL-850 (7)

### 6.1 Loading 500 rows (DL-850 (7)(ii)): "a median TBT more than 10 percent over its last reading comes to master the same day"

The last graded reading is the N-prime re-dispatch (50290035925). All values Wi-Fi, median of 5, as the job logs and reports give them.

| 500 rows | **N-double-prime 50437727636** (BI 2850) | N-prime re-dispatch 50290035925 (BI 3518) | N-prime first dispatch 50269784899 (unread; BI 3417) | H1 48479708495 (BI 2876) | Change vs the re-dispatch | Change vs H1 |
|---|---:|---:|---:|---:|---:|---:|
| Draft TBT | **329** | 299 | 370 | 388 | **+10.03 %** | -15.2 % |
| **Prepared TBT** (PRF-G8-05) | **344** | 489 | 475 | 415 | **-29.7 %** | -17.1 % |
| Approved TBT | **323** | 433 | 342 | 360 | **-25.4 %** | -10.3 % |
| Draft LCP | 384 | 371 | 371 | 371 | +3.5 % | +3.5 % |
| Prepared LCP | 430 | 411 | 411 | 426 | +4.6 % | +0.9 % |
| Approved LCP | 425 | 413 | 412 | 427 | +2.9 % | -0.5 % |
| Style and Layout, simulated ms (Draft / Prepared / Approved) | 134 / 206 / 209 | 160 / 265 / 253 | | | -16 % / -22 % / -17 % | |

**Grade on the letter: the rule fires for one cell, 500-row Draft TBT, +10.03 % (329 against 299 ms: 30 ms, three hundredths of a point over the line). It goes to master the same day (PRF-N2-07). Prepared and Approved are far under it.** The subject of PRF-G8-05 is Prepared, and that is 29.7 % faster than its last reading. I do not net the Draft cell away.

What I would put before master, as estimates:

- **The comparison is not like for like.** The last reading ran on a runner 23 % faster than this one (benchmarkIndex 3518 against 2850). A faster runner reads TBT lower, and a straight scaling of the re-dispatch to this runner (x 1.234) gives about 369 / 604 / 534 ms, against which this run is 11 %, 43 % and 40 % **lower** (scaling is rough: Style and Layout did not scale this way). Against the only in-band earlier reading, H1, all three states are lower (10 % to 17 %).
- **It is inside the spread of the run itself.** The five Draft runs read 321 / 382 / 324 / 346 / 329 ms: the run's own range, 61 ms, is 18.5 % of the median. A 10 % rule on a 300 ms figure is finer than the noise of five runs.
- **LCP rises 3 to 5 % against the re-dispatch** (and 0 to 3.5 % against H1), under the 10 % line, and the 500-row Slow 4G LCP is unchanged (1,867 against 1,864 and 1,866).
- The 500-row TBT is over 200 ms in every state and at every comparator; that is PRF-G8-05, a Minor and a known limit (DL-719 (6), DL-721: all estimates under about 250 rows). Nothing new.

### 6.2 Dragging the tree's width with 500 rows (DL-850 (7)(iii)): NOT MEASURED

DL-850 (7)(iii) asks for the long tasks of a drag of the handle at 500 rows, with a median frame over 50 ms a Minor and over 100 ms a Major (to the coordinator). **This run cannot read it, and I do not grade it** (PRF-N2-08):

- Lighthouse loads a page; it does not drag. The measurement branch is the two H1 files and nothing else (section 1); DL-889 (3)(b) records that it carries no drag-cost file. Adding one is a change DL-855 (b) allows for a measurement-only file outside `src/`, but a drag run needs a browser step the Nightly does not have (a workflow change is not covered by the clearance), and the brief forbids me any browser.
- **What I can bound, as an estimate.** The Lead's tree has the same handle as the Engineer's (`review-tree-column.tsx` uses `useTreeWidth`); a drag writes `--tree-w` once a frame on the grid (`use-tree-width.ts`, `requestAnimationFrame`), which changes every row's inline size, so every one of the 500 containers re-evaluates its queries and the rows re-lay-out. The added work from F-2 is the container evaluation (500 rows x at most 18 conditions: a few thousand numeric comparisons, **under 1 ms, estimate**) and a restyle of the rows that cross a threshold in that frame (a few at a time). The layout of the rows is the work that was already there. The page reads Style and Layout **206 ms at 500 rows Prepared** in this run, under the 4x simulated slowdown; if the audit scales the breakdown by that slowdown, as I believe it does for simulated throttling (I did not read Lighthouse's source), the whole page's style and layout, including the first style of 17,519 elements and every relayout of the load, is about **52 ms** of real time on this runner class. A drag frame does not rebuild the page, so I estimate its median at **15 to 50 ms** on a CPU of this class. **The top of that range touches the 50 ms Minor line and the bottom is a third of it; I cannot narrow it without a trace.** It is far under the 100 ms Major line on this estimate.
- **No baseline exists** either: the pre-F-2 drag at 500 rows (N-prime and before) was never traced (PRF-NP-03, PRF-N2-06).

## 7. "CI feedback time" fails by design (DL-286)

Log of job 155626326044: `npx tsx scripts/check-ci-time.ts` reports "CI feedback time of 'Stages 1 to 11' (only 7 runs, fewer than the 20 asked for): **p95 30 m 19 s** (target at most 10 m), **median 27 m 56 s** (early warning over 6 m)", then "p95 over 9 minutes (DL-095, DL-102): CI feedback is too slow", then `##[error]Process completed with exit code 1`. **Identical, line for line, to the master Nightly's job 155626132690** (and the same failure as at N-prime, p95 28 m 02 s over 6 runs, with one more run in the sample now). It measures other CI runs of "Stages 1 to 11", none of them this run or this branch, ran for about 35 seconds, and is **the only job** that makes the run's conclusion read "failure". Known and frozen (G8-C-CI, RISK-023, section 9 item 4); not counted. Confirmed: nothing new.

## 8. Grade

| Item | Grade | Reason |
|---|---|---|
| Identity (DL-842 (2)(i)) | Pass | Head `4fe25d17`, branch `measure/prf-n2-lead`, patch-id `5429e026...` equal to `9242cbf0`, two files, never merged, one dispatch |
| Band (DL-842 (2)(ii)) | **In band** (2850, +9.8 %; Slow 4G 2806, +8.2 %) | Cross-check by per-page scaling: every gated figure at or under half its line |
| Validity (DL-842 (2)(iii)) | Pass | 150 of 150 reports valid; elements rise 1 to 53 to 500 rows and equal the N-prime counts |
| **PRF-D-02** (TBT and LCP at 1 and 53 rows, Prepared) | **MET at N-double-prime** | LCP 275 / 320 ms; TBT 21 / 9 ms (medians); worst gated single run 80 ms TBT |
| **G8-C-DEF145CLS** | **MET at N-double-prime** | Four gated medians 0.000; all 20 gated runs 0 |
| **PRF-NP-02** | Stays closed | The route has read the page at all nine states in each of its three dispatches |
| **PRF-NP-06** and the DL-856 watch | **Stays closed; not re-opened** | 0 runs above 0 in the six states at 1 and 53 rows (60 runs) and at 500 rows (30), and none in `#review-actions` |
| DL-850 (7)(ii), 500-row load | **One cell goes to master: Draft TBT +10.03 % (PRF-N2-07)** | Prepared (PRF-G8-05) -29.7 %, Approved -25.4 %; against H1 all three are lower |
| DL-850 (7)(iii), 500-row drag | **Not measured (PRF-N2-08)** | Estimate 15 to 50 ms a frame; nothing to grade against 50 and 100 ms |
| PRF-G8-05 (500 rows Prepared) | Unchanged, Minor, known limit | TBT 344, LCP 430; Slow 4G LCP 1,867 (93.4 % of the line) |

**Findings in this read: Blocker 0, Critical 0, Major 0, Minor 0, Info 2 (PRF-N2-07, PRF-N2-08).**

| ID | Severity | Where | NFR | Issue | Evidence | Suggested route |
|----|----------|-------|-----|-------|----------|-----------------|
| **PRF-N2-07** | Info, **goes to master** by DL-850 (7)(ii) | Lead's review page at 500 rows, Draft (`Q-2097-0007`); measurement Nightly 50437727636, job 155626326083, Wi-Fi | NFR-011 (500 rows), PRF-G8-05 | Median TBT **329 ms against 299 ms** at the last graded reading (re-dispatch 50290035925): **+10.03 %**, over the pre-set 10 % | **CI** (artifact of both runs). Runs 321 / 382 / 324 / 346 / 329. The earlier reading came from a runner 23 % faster (3518 against 2850). Against H1 (in band) it is 15.2 % lower; Prepared and Approved are 29.7 % and 25.4 % lower than the re-dispatch | Master rules whether the re-dispatch (out of band, accepted under DL-719 (3)) is the "last reading" for the 10 % term, or H1 (in band). On my reading it is a runner effect and not a regression. No code change |
| **PRF-N2-08** | Info (evidence owed; becomes Minor above 50 ms, Major above 100 ms when measured) | Lead's tree, `review-tree-column.tsx`, `use-tree-width.ts`, `globals.css:524-547` | NFR-011 (500 rows) | The **500-row drag cost is not measured**. DL-850 (7)(iii) set the outcome before the read; this run cannot produce it | The branch has no drag file (DL-889 (3)(b)); Lighthouse does not drag. **Estimate** 15 to 50 ms a frame (section 6.2); the added container work is under 1 ms; the baseline was never traced either | One desktop trace by a person with a browser: a Lead's review page of 500 parts, drag the handle from 248 to 400 px and back, read the median frame and the long tasks; or master accepts the estimate and records the limit. A measurement-only drag file would need a new clearance (DL-855 (b); a workflow step is outside it). I cannot do it (no browser) |

## 9. Limits of this read

- The scaled figures in sections 2 and 6.1 are estimates (a straight multiplication by index over B0, as DL-719 (3) uses); the raw medians are measurements. This runner was **fast, near the edge**; the raw gated figures are still flattering by up to 10 %, and the scaled ones are the conservative reading.
- Section 6.2's drag range is an estimate from the page-load breakdown, not a trace.
- I did not read the capacity, sweep or warm-cache job logs of this run beyond their `success` conclusion (the capacity report is in the master Nightly's file: `performance.md`, section on capacity).
- **Artifact clean-up:** DL-719 (5) says to delete the zips and extracted files straight after. My brief forbids deleting, so I did not (DL-856 (4) waives this for the same reason). The download of this read is in `prf-n2-art-lead` (150 JSON and 150 HTML reports of invented estimates, about 160 MB unpacked) and `n2-lead-logs`, with the master Nightly's in `prf-n2-art-master` and `n2-master-logs`, a capacity report in `prf-n2-art-nprime-cap`, CI logs in `prf-n2-ci`, and my script in `prf-n2-scripts`, all new folders under my session temporary folder. Two empty folders, `n2-lead-art` and `n2-scripts`, were made by mistake. No report HTML or JSON was placed in the repo or opened in a browser; nothing from these folders may enter the repo or leave the PC.

## 10. Issues for other roles

| Role | Item |
|---|---|
| master | (1) Record PRF-D-02 and G8-C-DEF145CLS as MET at N-double-prime, PRF-NP-02 closed, PRF-NP-06 closed with the DL-856 watch clear. (2) Rule on PRF-N2-07: which reading is "last" for DL-850 (7)(ii) (the out-of-band re-dispatch or in-band H1). (3) Rule on PRF-N2-08: accept the estimate with the limit written down, or ask for a desktop trace. (4) Record that this run was in band at the upper edge (2850, 4 points under 2,854) and that the two later gated pages' own medians were above the band; the scaled cross-check passes |
| coordinator | If a measured drag figure is wanted, it needs a person with a browser; a measurement-only drag file on the branch needs a new clearance (DL-855 (b)). No further dispatch is needed for the Lead's page timing |
| delivery lead | Housekeeping: delete `measure/prf-n2-lead` and `measure/prf-d02-nprime` after master's grade (DL-855 (e), DL-889 (3)(e)); clear the temporary folders named above |
| developer (only if a drag trace later shows over 50 ms) | DL-850 (7)(iii)'s first fix: drop the blocks for levels 8 to 10 (`globals.css:535-537` and `545-547`) |

## Hand-off
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-cc89d87b-n2/performance-lead-page.md` (this file) and `performance.md` (the master Nightly and the code delta). Not added, committed or pushed
- Jira / GitHub updates: none (read-only; `gh run view`, `gh run list`, the jobs and artifacts API; `git fetch`, `git diff`, `git show`)
- Verdict: **PRF-D-02 MET and G8-C-DEF145CLS MET at N-double-prime; PRF-NP-02 stays closed; PRF-NP-06 stays closed, DL-856 watch clear (0 of 90 Lead-page runs).** Findings by severity in this file: Blocker 0, Critical 0, Major 0, Minor 0, Info 2 (PRF-N2-07, PRF-N2-08). Across both files: Blocker 0, Critical 0, Major 0, Minor 1 (PRF-N2-01), Info 7
- Runner: benchmarkIndex **2850 Wi-Fi (+9.8 %, in band, 4 points under the edge)**, 2806 Slow 4G (+8.2 %); Chromium 158.0.0.0
- Key figures (Wi-Fi, median of 5): Prepared 1 row **275 / 21**, 53 rows **320 / 9** (LCP / TBT ms); gated CLS medians **0.000**; 500 rows TBT **329 / 344 / 323** (Draft / Prepared / Approved), LCP 384 / 430 / 425
- Open questions: PRF-N2-07 and PRF-N2-08 for master (section 10)
- Risks raised: none new; RISK-060 can follow DL-834 (5) for the performance part on N-double-prime
- Tooling gaps: no browser, no trace: the drag cost (PRF-N2-08) and the scaled figures are estimates
- Recommended next agent: master, to record the grades and rule on PRF-N2-07 and PRF-N2-08; then the orchestrator for the freeze of N-double-prime
