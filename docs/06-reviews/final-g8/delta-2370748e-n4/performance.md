# Delta Review — Performance — N-triple-prime `2370748e` to N-quadruple-prime `eeec4222` (PR #1180, AQP-643): source and Stage 11b read (parts 1 and 2a)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review type | Small delta review of the final-review phase (CLAUDE.md section 9 item 3). **Part 1** (code and Stage 11b) and **part 2a** (the measurement Nightly 50721229133; section 5) are written. **Part 2b (master DEF-200 leg 1, Nightly 50724711778; section 5.9) is read. Part 2c (the one cleared re-dispatch, Nightly 50726205947; section 5.10) is read. Master DEF-200 leg 2 (Nightly 50729575108) is pending.** Baseline: `docs/06-reviews/final-g8/delta-9b230d3b-n3/performance.md` (`2370748e`). Terms: DL-613, DL-918 to DL-925; RISK-060 |
| Range | `master` `2370748edd2e46c7c0e971fce7b4f3683dd3160e` to **`eeec42227edc1f6bdac8bb743e5398bdab1b66f6`**, one commit: the squash of #1180 (AQP-643, "No bare dashes left on SCR-06/07 and the export preview"). `git rev-parse` of `eeec4222^{tree}` and of the PR head `c261f60f^{tree}` is the same object (`19b27aa0`), and `git diff --stat c261f60f eeec4222` is empty, so the PR's run tested what was merged |
| Size | 12 files, +644 / -38. **Six files under `src/`** (`cost-details-texts.ts`, `estimate-export.tsx`, `build-table.tsx`, `review-tree-row.tsx`, `cost-working.ts`, all display text or cell content) and six test files (one E2E spec: one added assertion; five unit files). Nothing under `src/server`, `src/app`, `prisma/`, `scripts/`, `.github/`, `package*.json`, `lighthouserc.cjs` or `globals.css` |
| Runs read | **Master push CI 50720900733** (head `eeec4222`, `push`, `success`, 7 jobs): Stage 11b is job **156512670102**, log lines 3250 to 3252 and 3264. **PR #1180 run of record CI 50716073517** (`pull_request`, head `c261f60f`, `success`): Stage 11b is job **156497429920**, log lines 3299 to 3301 and 3313; it built the merge ref `78c9f0e3` (`c261f60f` into `2370748e`), whose tree equals the head's (DL-924). Baseline read for comparison: master push CI 50682016125 at `2370748e`, job 156389544628, log lines 3301 to 3303 (it had no log when I wrote the last delta; it has now). **Measurement Nightly 50721229133** (`workflow_dispatch`, branch `measure/prf-n4-lead`, head `88c86b6d491d32e25b1ac9b11f1b18715871410b`): jobs 156513725980 (Lighthouse), 156513726272 (Sweep), 156513726321 (Capacity), 156513726273 (CI feedback time), read in section 5. **Master DEF-200 leg 1, Nightly 50724711778 on `eeec4222`** (`workflow_dispatch`, master): jobs 156524778380 (Lighthouse), 156524778581 (Capacity), 156524778624 (Sweep), 156524778580 (CI feedback time), read in section 5.9. **Re-dispatch 50726205947 of the measurement branch (part 2c)**: jobs 156529508098 (Lighthouse), 156529508048 (Capacity), 156529508318 (Sweep), 156529507749 (CI feedback time), read in section 5.10. **Master DEF-200 leg 2, Nightly 50729575108: in progress, not read** |
| Method | Read-only. `git diff`, `git show`, `git grep`, `git rev-parse` on the refs; `gh run view` and the jobs API. Part 2a adds four more job logs and the run's `lighthouse-reports` and `capacity-report` artifacts (`gh run download`, read-only; numbers read by a small script in a separate folder, no HTML report opened). The first three job logs were fetched with `gh api .../actions/jobs/<id>/logs --allow-escape-sequences` into folders of the session temporary folder, colour codes stripped, and read as data (untrusted). No browser, build, server, Lighthouse, test run or `npm`. A comment-stripped `gzip -9` of the old and new source of five files, for the size estimate (labelled as an estimate) |
| Date | 2026-12-20 |
| Jira | AQP-1 (AQP-643) |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. **Stage 11b reads `/estimates/[code]` 196,965 B: +1 B from `2370748e` (196,964), 35 B under DL-613's 197,000 B, which is not raised.** `/estimates/[code]/costs/[slNo]` 169,042 B and `/estimates/[code]/export` 170,611 B are both exactly as at `2370748e` (0 B). The master push run and the PR run agree to the byte on all three. One Minor stays open (PRF-N4-01, the 35 B watch). **Part 2a (measurement Nightly 50721229133): PRF-D-02 MET** (Prepared 1 row LCP 252 / TBT 82 ms; 53 rows 310 / 59), **G8-C-DEF145CLS MET** (four gated medians 0.000; all 150 reports 0 except the known Engineer's page 0.0107), capacity and sweep green. **The runner was slow: benchmarkIndex 2015 Wi-Fi (-22.3 %), above the 1,946 floor, outside the 10 % window of DL-842 (2)(ii) (PRF-N4-07).** **Two items go to master: the 500-row load TBT reads +67 % / +117 % / +81 % over N-double-prime (550 / 746 / 586 ms; DL-850 (7)(ii); PRF-N4-06), which I read as the runner, and the band question.** **Part 2b (master DEF-200 leg 1, Nightly 50724711778, benchmarkIndex 2131, 17.9 % slow, above the 1,946 floor): cost-view median TBT 76 ms (worst run 96; limit 200, watch 150): PASS, watch not triggered; capacity and sweep green.** **Part 2c (re-dispatch 50726205947, benchmarkIndex 3789, +46 %, the fast side): PRF-D-02 MET again (Prepared 1 row 263 / 13, 53 rows 310 / 6), G8-C-DEF145CLS MET again (all 0); the 500-row TBT is 248 / 373 / 259 ms against the first reading's 550 / 746 / 586 and N-double-prime's 329 / 344 / 323 (-25 % / +8.4 % / -20 %): no cell fires the 10 % rule, and the pair supports "runner" for PRF-N4-06 (one residual: Prepared +8.4 %, inside the old run's own spread).** **Pending, not read:** master DEF-200 leg 2 (Nightly 50729575108) |

## Count by severity

| Severity | Count | IDs |
|----------|------:|-----|
| Blocker | 0 | |
| Critical | 0 | |
| Major | 0 | |
| Minor | 1 | PRF-N4-01 |
| Info | 7 | PRF-N4-02, PRF-N4-03, PRF-N4-04, PRF-N4-05, PRF-N4-06, PRF-N4-07, PRF-N4-08 |

PRF-N4-01 carries PRF-N3-01 (and PRF-N2-01, PRF-NP-01, PRF-D-01). PRF-N4-05 carries PRF-N3-05. PRF-N4-08 carries PRF-N2-03. **PRF-N2-08 (the tree-width drag, waived by DL-907) and DEF-237 carry unchanged**: no resize, width, layout or CSS file is in the range. PRF-N3-02 to PRF-N3-04 (the row line is lazy; the lazy chunk's growth; the unmeasured Lead-page figures) stand as written; PRF-N3-04 is closed by the measurement run (section 5: PRF-D-02 and G8-C-DEF145CLS MET). PRF-F-04 (#575) and PRF-G8-02 to PRF-G8-05 stand as written.

## NFR impact

| NFR | Risk from the delta | Findings |
|-----|---------------------|----------|
| NFR-009 first-load JavaScript (200,000 B gzip; `/estimates/[code]` 197,000 B by DL-613 and RISK-060) | **Low, but the tightest it has been: 35 B of room.** `/estimates/[code]` **196,965 B** (+1 B from `2370748e`, 35 B under 197,000, 3,035 B under CI's 200,000). `/costs/[slNo]` **169,042 B** (0 B, 30,958 B headroom). `/estimates/[code]/export` **170,611 B** (0 B, 29,389 B headroom). All 24 rows PASS in both runs | PRF-N4-01, PRF-N4-02 |
| NFR-009 LCP 2,000 ms / TBT 200 ms | **Low; measured (section 5), on a slow, a mid and a fast runner (BI 2015, 2131, 3789).** **DEF-200 leg 1: cost view 76 ms (watch 150, limit 200).** Prepared 1 row LCP 252 / TBT 82 ms, 53 rows 310 / 59 (lines 2,000 / 200); no gated run reaches 200 ms TBT (worst 149); CLS 0.000 in every gated state. Element counts of Prepared and Approved equal N-double-prime's exactly, so #1180 added no element | PRF-N4-03, PRF-N4-04, PRF-N4-07 |
| NFR-010 API p95 under 500 ms at 25 users | **None; measured twice (measurement run and master leg 1).** No server, repository, route or schema file changed. Capacity jobs green in all three runs: every judged line pass at 25 users (leg 1: queue 8, tree 32, part form 6, cost details 31, part save 12 ms p95; measurement run 9, 36, 7, 34, 14; re-dispatch 12, 44, 8, 49, 19) and during a 500-part export (worst 206, 247 and **458 ms on the EPYC 7763 host: 91.6 % of the line, PRF-N4-08**) | PRF-N4-04 |
| NFR-011 500 rows (Lead's tree) | **Reported, not judged; the first reading was the runner.** 500-row load TBT: first reading (BI 2015) 550 / 746 / 586 ms, +67 % / +117 % / +81 % over N-double-prime; **re-dispatch (BI 3789) 248 / 373 / 259 ms, -25 % / +8.4 % / -20 %: no cell fires the 10 % rule.** Over 200 in every state (PRF-G8-05, a known limit). LCP flat in both. Capacity (500 customers x 50 rates) p95 67 and 112 ms, pass | PRF-N4-06 |
| CI feedback time (frozen to G8, section 9 item 4) | **Better on the push pair (not a trend).** Stages 1 to 11b 514 s against 614 s, slowest shard 27 m 54 s against 28 m 38 s. The Nightly job reads p95 30 m 19 s, as at N-double-prime: known (G8-C-CI) | PRF-N4-05 |

## 1. Stage 11b, the three routes (the orchestrator's brief; DL-613; RISK-060)

Fetched and read by me: job 156512670102 (master push, head `eeec4222`), job 156497429920 (PR run, merge ref `78c9f0e3`, tree `19b27aa0`) and, for the baseline, job 156389544628 (master push at `2370748e`). `scripts/lib/js-budget.ts` output:

| Route | `2370748e` (push run 50682016125) | **Master push run 50720900733 at `eeec4222`** | **PR run 50716073517 (tree `19b27aa0`)** | Change from `2370748e` | Limit in the check | Headroom in the check | To DL-613's 197,000 |
|-------|-------------------:|-------------------:|-------------------:|-------:|-------------------:|---------:|---------:|
| `/estimates/[code]` | 196,964 | **196,965** | **196,965** | **+1** | 200,000 | 3,035 | **35** |
| `/estimates/[code]/costs/[slNo]` | 169,042 | **169,042** | **169,042** | **0** | 200,000 | 30,958 | n/a |
| `/estimates/[code]/export` | 170,611 | **170,611** | **170,611** | **0** | 200,000 | 29,389 | n/a |
| All other 21 route lines | (as in the baseline run) | PASS | PASS | not compared line by line | 200,000 | | |

Both runs close with "JS budget: all 24 rows are within their limit (default 200,000 bytes gzip)" (master log line 3264, PR log line 3313). **The brief's three figures (196,965; 169,042; 170,611) are what the logs print**, in both runs. (The third route's name in the log is `/estimates/[code]/export`, not `/export`.) The brief says the PR run of record is "at `c261f60f`"; the job's checkout is the merge ref `78c9f0e3` (parents `2370748e` and `c261f60f`), which DL-924 records, and its tree is the squash's tree, so the two runs have one build input and one answer.

**Is the +1 B explained?** The source says it should be 0, so I looked for a reason:

| Changed `src/` file | Where it runs | In the first-load scripts of `/estimates/[code]`? |
|---------------------|---------------|-----------------------------------------------------|
| `build-table.tsx` | Imported by `estimate-review.tsx:31`, a server component (no `'use client'`); it adds the import of `assembly-kind.ts`, a one-line file with no imports | **No** (server only) |
| `review-tree-row.tsx` | Imported by `review-tree.tsx:19` (server) and by `review-tree-editor.tsx`, which `review-edit-shell.tsx:11` loads by a bare `import()` | **No** (lazy editor chunk; PRF-N3-02) |
| `cost-details-texts.ts`, `cost-working.ts` | Server only: `cost-details.tsx`, `stage-panel.tsx`, `working-line.tsx` (no `'use client'`), `cost-details-service.ts` (a server service; the only importer of `cost-working.ts`) and the SCR-07 `page.tsx` (metadata title) | **No** |
| `estimate-export.tsx` | Imported by `estimates/[code]/export/page.tsx`; no `'use client'` | **No** (and it is a different route) |

No changed file is in the first-load scripts of the route, so no source byte of the route's scripts moved. **A 1 B change is then most likely the build's own bookkeeping: `review-tree-row.tsx` is in the lazy editor chunk, so that chunk's content hash changes, and a hash is a string the page's runtime or manifest chunk carries; hex of a new value can gzip 1 B differently.** That is a hypothesis; I did not build and cannot show it. It fits what I saw at `2370748e` (three changed client-visible files, 0 B) only as a coin that landed otherwise. **What it means for the watch:** a PR that changes no first-load source can still move this figure by a byte or two, up or down.

## 2. The lazy chunk and the server files (estimates)

I stripped comments and blank lines from the old and new source of each changed file and ran `gzip -9` on the text. It is source, not the minified build, so it overstates. Session temporary folder, a new folder, files of my own making from `git show`.

| File | Source, comments removed | `gzip -9` of that source | Where it ships |
|------|-------------------------:|-------------------------:|----------------|
| `review-tree-row.tsx` | 4,610 B to 4,726 B (+116) | 1,741 B to 1,772 B (**+31**) | **Lazy editor chunk** (and the server's HTML) |
| `build-table.tsx` | 4,324 B to 4,651 B (+327) | 1,400 B to 1,497 B (+97) | Server only: no browser byte |
| `cost-working.ts` | 12,066 B to 12,180 B (+114) | 3,342 B to 3,372 B (+30) | Server only |
| `cost-details-texts.ts` | 4,903 B to 5,112 B (+209) | 1,912 B to 1,964 B (+52) | Server only |
| `estimate-export.tsx` | 14,604 B to 14,644 B (+40) | 3,329 B to 3,330 B (+1) | Server only |

The editor chunk grows by **about +20 to +30 B gzip after minification (estimate)**; it is fetched after first paint and is not in Stage 11b. Nothing else reaches the browser as script.

## 3. What the code does at scale (item: complexity, memory, I/O)

| Path | Change | Cost at the NFR sizes |
|------|--------|-----------------------|
| `build-table.tsx` `priceOf(node)` (new, `:111-115`) | One `isAssemblyKind` test (two string compares) and a `null` test per row, in place of `formatFigure(...)`. An untyped count and an assembly's price give an empty cell | O(rows), O(1) per row, same as before. 500 rows: a few microseconds. Drawn only while the figures are `current`, on the server. An empty cell is 3 B smaller than an em dash; a `null` price is "Not available" (13 B) against a dash (3 B), +10 B for each such row |
| `review-tree-row.tsx` `figureOf` (`:34-38`) | A `null` price in `current` draws `<span class="italic">Not available</span>` (one element, and its text) instead of a dash. `italic` is a class the file already used (`CLEARED`); `globals.css` is not in the range | One more element on a row that has a `null` price. The seeded configuration never produces one (DL-920: BG = BB+BC+BD+BE+BF reads no rate), so for the 500-row Lead tree the expected count is **zero** extra elements; even if all 500 rows were `null`, it is +500 elements against the 4,000 to 8,000 the tree already draws (estimate), and the same on the server tree and in the island, so no swap shift |
| `cost-details-texts.ts` `figureOrWord`, `valueText`, `workingLine` | One call and one compare per line of the SCR-07 page | O(lines of one part), tens to low hundreds. Negligible |
| `cost-working.ts` `fourPlaces`, `operandTextOf` | A constant replaces `NO_FIGURE` in the operand text; no new loop, no new object | Same as before. `buildCostWorking` is the read behind the cost view; its arithmetic, and the check against the stored figure, are not in the diff |
| `estimate-export.tsx` (export preview) | `row.x === null ? null : formatFigure(row.x)` in three cells | Same work. The preview's rows are as many as the estimate's parts (up to 500); the markup is 3 B smaller where a cell is now empty |
| Database, I/O, network | `git diff --name-only` | No query, index, fetch, timeout, retry, pool or route changed |
| Memory | The diff | No cache, map, listener, timer or closure kept. New JavaScript: `figureOrWord` and `priceOf` (pure functions) and one string constant, `WORKING_NOT_AVAILABLE` (the third copy of the word, pinned equal to the other two in `not-available-word.test.ts`) |
| Raw HTML and RSC payload, 500 rows | A `null` price or total is +10 B each; an empty cell is -3 B each | Worst case a few KB raw, and it is repeated text, so gzip makes it smaller still. In the seeded configuration it is a net saving for assembly rows. It cannot move first-load JavaScript |

## 4. Carry-over (the tree width, the title, the page width)

`globals.css`, `use-tree-width.ts`, `tree-resize-handle.tsx`, `use-tree-width-floor.ts`, `review-tree-column.tsx`, every `page.tsx`, `layout.tsx` and metadata file: **none is in the range** (`git diff --stat 2370748e eeec4222` lists the 12 files above). The width reading of the last delta (section 4 there) and the drag reading (PRF-N2-08, DEF-237) stand unchanged. `COST_DETAILS_META_TITLE` is imported by the SCR-07 page from `cost-details-texts.ts`; the diff changes `RULES_ROUNDING` and the figure functions, not the title constants.

## 5. Nightly reads (part 2a: the measurement Nightly 50721229133; part 2b, master DEF-200 leg 1, is in 5.9; part 2c, the one re-dispatch, is in 5.10; DEF-200 leg 2 is pending)

**Nightly reads: part 2a (5.1 to 5.8), part 2b (5.9) and part 2c (5.10) are read; master DEF-200 leg 2 (Nightly 50729575108) is pending (5.11).** The measurement run is read from its four job logs (jobs API, colour codes stripped, read as data) and from its `lighthouse-reports` and `capacity-report` artifacts (`gh run download`, read-only, into new folders of the session temporary folder; I read numbers only, with a small script kept in a separate folder, and opened no HTML report). Graded under DL-855 and DL-842 (2) as DL-925 (f) says. **This run is never a DEF-200 leg** (DL-910 (7) (v)); the cost-view line below is context only.

### 5.1 Identity (DL-855 (a) to (e), DL-925)

| Check | Read | Result |
|-------|------|--------|
| Run | `gh run view 50721229133`: `workflow_dispatch`, branch `measure/prf-n4-lead`, head `88c86b6d491d32e25b1ac9b11f1b18715871410b`; `gh run list --branch measure/prf-n4-lead`: this one run | Pass (one dispatch) |
| Parent | `git rev-parse origin/measure/prf-n4-lead^` = `eeec42227edc1f6bdac8bb743e5398bdab1b66f6` | Pass (the product code under test is `eeec4222` exactly) |
| Two files only | `git diff --numstat eeec4222 origin/measure/prf-n4-lead`: `lighthouserc.cjs` 17 / 1, `scripts/seed-lighthouse-data.ts` 83 / 1, nothing else | Pass |
| Patch-id | `git show ... | git patch-id --stable` = `5429e026673e45e488d8604ad2d3bedd50526fd2`, the H1 patch | Pass |
| Never merged | `git merge-base --is-ancestor origin/measure/prf-n4-lead origin/master`: false | Pass |
| Jobs | Lighthouse reference run 156513725980, Sweep 156513726272, Capacity and latency 156513726321: success. "CI feedback time" 156513726273: failure (5.6). Warm the Playwright cache 156513726230: success | The run reads "failure" only because of the known job |

### 5.2 Runner band (the brief's line: out of band if under 1,946)

| Profile | Median benchmarkIndex (B0 2,594.5) | Distance | Against the 1,946 floor | Against DL-842 (2)(ii)'s 10 % window (2,335 to 2,854) |
|---------|-----------------------------------:|---------:|-------------------------|-------------------------------------------------------|
| Wi-Fi (pass or fail) | **2015** (log; my script on the 75 reports: 2015, range 1,880 to 2,059) | **-22.3 %** | **Above it by 69: IN BAND** | Outside, on the slow side (no fast-side exception applies) |
| Slow 4G (report only) | **2007** (my script: 2006.5, range 1,925 to 2,058) | -22.7 % | Above it by 61: in band | Outside |

- **By the floor the brief names, the runner is in band** and nothing is unread. 13 of the 150 runs are individually under 1,946, none of them a median. The log's own words are "comparable".
- **By DL-842 (2)(ii)'s 10 % window, as it was applied at N-double-prime (2850), the runner is out of band, and on the slow side.** I record it and do not grade silently: master says which window governs a run on the slow side (PRF-N4-07). It does not change what I can say about the pass lines: **a slow runner reads TBT and LCP higher, so every figure below is pessimistic, and the gated figures pass even so.** (DL-719 (3)'s scaling only lowers a figure on a fast runner; I did not apply it.) The run is a single dispatch; a second dispatch is not covered by DL-855 (d) unless master or the coordinator says so.
- Chromium 158 and Lighthouse as before. Mobile 360 x 800, 5 runs a page, 15 pages, 75 reports a profile.

### 5.3 Validity (DL-842 (2)(iii))

All **150 reports** (15 pages x 5 runs x 2 profiles): `finalDisplayedUrl` equals the requested URL, first request status 200, no `runtimeError`. **Element counts** (the same on all five runs of a page): Draft **791 / 1,755 / 13,203**, Prepared **818 / 2,232 / 17,519**, Approved **804 / 2,122 / 16,515** at 1 / 53 / 500 rows: they rise from 1 to 53 to 500 rows in every state, so the real page was measured at the real size. **Prepared and Approved equal the N-double-prime counts exactly (2,232 / 17,519 and 2,122 / 16,515): #1180 added no element to a `current` page, as PRF-N4-03 expected.** Draft is lower than at N-double-prime (1,898 and 14,549 then; **143 and 1,346 fewer at 53 and 500 rows**): that is the `none`-state change of #1178 (no figure cell while nothing is calculated), which the Lead-page fixtures had not yet measured; my estimate for it (PRF-N3-03: about 1,000 to 2,000 fewer at 500 figured rows) holds. **Pass.**

### 5.4 Readings, Wi-Fi (pass or fail; median of 5, every run given; source: the artifact's own reports, equal to the job log's table)

Page key (invented data): `Q-2097-0001` to `-0003` 1 row (Draft, Prepared, Approved); `-0004` to `-0006` 53 rows; `-0007` to `-0009` 500 rows. N-double-prime is run 50437727636 (benchmarkIndex 2850).

| Page | LCP, five runs (ms) | LCP median (N-double-prime) | TBT, five runs (ms) | TBT median (N-double-prime) | CLS, five runs |
|------|---------------------|---------------------------:|---------------------|---------------------------:|----------------|
| `-0001` 1 row, Draft (gated) | 282 / 308 / 252 / 263 / 280 | **280** (265) | 86 / 62 / 106 / 75 / 85 | **85** (26) | 0 / 0 / 0 / 0 / 0 |
| **`-0002` 1 row, Prepared (gated)** | 252 / 287 / 251 / 288 / 251 | **252** (275) | 82 / 78 / 101 / 83 / 66 | **82** (21) | 0 / 0 / 0 / 0 / 0 |
| `-0003` 1 row, Approved | 389 / 255 / 252 / 252 / 252 | 252 (261) | 50 / 36 / 37 / 57 / 28 | 37 (9) | 0 / 0 / 0 / 0 / 0 |
| `-0004` 53 rows, Draft (gated) | 292 / 334 / 292 / 292 / 329 | **292** (315) | 30 / 27 / 35 / 29 / 22 | **29** (1) | 0 / 0 / 0 / 0 / 0 |
| **`-0005` 53 rows, Prepared (gated)** | 292 / 332 / 292 / 334 / 310 | **310** (320) | 149 / 41 / 89 / 58 / 59 | **59** (9) | 0 / 0 / 0 / 0 / 0 |
| `-0006` 53 rows, Approved | 311 / 292 / 292 / 293 / 292 | 292 (318) | 27 / 22 / 43 / 28 / 49 | 28 (4) | 0 / 0 / 0 / 0 / 0 |
| `-0007` 500 rows, Draft (reported) | 390 / 371 / 371 / 395 / 372 | 372 (384) | 508 / 559 / 559 / 432 / 550 | **550** (329) | 0 / 0 / 0 / 0 / 0 |
| `-0008` 500 rows, Prepared (reported, PRF-G8-05) | 412 / 412 / 412 / 437 / 411 | 412 (430) | 672 / 806 / 748 / 746 / 703 | **746** (344) | 0 / 0 / 0 / 0 / 0 |
| `-0009` 500 rows, Approved (reported) | 435 / 435 / 434 / 434 / 412 | 434 (425) | 598 / 612 / 582 / 576 / 586 | **586** (323) | 0 / 0 / 0 / 0 / 0 |

**Grade against the lines (DL-842 (2)(iv)), Prepared, median of 5:**

| State | LCP (line 2,000 ms) | TBT (line 200 ms) | Result |
|-------|---------------------|-------------------|--------|
| 1 row | 252 ms (13 %) | 82 ms (41 %) | **MET** |
| 53 rows | 310 ms (16 %) | 59 ms (30 %) | **MET** |

**PRF-D-02: MET at N-quadruple-prime**, on a runner 22 % slower than the one it was last met on. The Draft states read LCP 280 / 292 and TBT 85 / 29, also inside. **No single run of the four gated states reaches 200 ms TBT or 2,000 ms LCP** (worst TBT 149 ms, `-0005` run 1; worst LCP 334 ms). The gated TBT medians are higher than at N-double-prime (85, 82, 29, 59 against 26, 21, 1, 9) and the same rise is on pages this range did not touch (5.6), so I read it as the runner. Slow 4G (report only, in band at 2007): Prepared 1 row LCP 802 / TBT 75; 53 rows 953 / 72; 500 rows **1,852 / 666** (92.6 % of the 2,000 ms LCP line, as at N-double-prime 1,867). Server response time, single user, Wi-Fi median: 1 row 42 / 44 / 35 ms, 53 rows 57 / 80 / 62 ms, 500 rows 240 / 332 / 343 ms (inside 500 ms; the range changed no server route).

### 5.5 CLS (G8-C-DEF145CLS, DL-842 (2)(v), the DL-856 watch)

| State | Wi-Fi, five runs | Wi-Fi median | Slow 4G, five runs | Slow 4G median |
|-------|------------------|-------------:|--------------------|---------------:|
| `-0001` 1 row, Draft (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0002` 1 row, Prepared (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0004` 53 rows, Draft (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0005` 53 rows, Prepared (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |

**G8-C-DEF145CLS: MET at N-quadruple-prime.** All four gated medians are 0.000, and every one of the 20 gated Wi-Fi runs and 20 Slow 4G runs is exactly 0. **The DL-856 watch is clear:** all nine Lead-page states, 45 Wi-Fi and 45 Slow 4G runs, read exactly 0 (no layout-shift element at all, so none in `#review-actions`); no single run of a Lead page is above 0.1. **The only run above 0 in the 150 reports is the Engineer's page `Q-2099-0001`: 0.0107 on all 10 runs**, the known reported figure (H1 0.011, N-prime and N-double-prime 0.0107), unchanged. This also covers the Draft pages whose rows changed in #1178 (`-0001`, `-0004`, `-0007`): 0 in all 30 runs. **PRF-NP-06 stays closed.**

### 5.6 The 500-row terms of DL-850 (7)

**Loading 500 rows (DL-850 (7)(ii): "a median TBT more than 10 percent over its last reading comes to master the same day").** The last graded reading is N-double-prime's (run 50437727636, benchmarkIndex 2850; DL-856's grade of it stands). Wi-Fi, median of 5:

| 500 rows | **N-quadruple-prime 50721229133** (BI 2015) | N-double-prime 50437727636 (BI 2850) | Change | Linear scaling of the old reading to this runner (x 1.414, estimate) |
|----------|-----------:|-----------:|-------:|-------:|
| Draft TBT | **550** | 329 | **+67.2 %** | about 465 |
| **Prepared TBT** (PRF-G8-05) | **746** | 344 | **+116.9 %** | about 487 |
| Approved TBT | **586** | 323 | **+81.4 %** | about 457 |
| Draft / Prepared / Approved LCP | 372 / 412 / 434 | 384 / 430 / 425 | -3.1 % / -4.2 % / +2.1 % | |
| Slow 4G LCP (Draft / Prepared / Approved) | 1,422 / 1,852 / 1,852 | 1,401 / 1,867 / 1,866 | +1.5 % / -0.8 % / -0.7 % | |

**Grade on the letter: the rule fires for all three cells.** It goes to master the same day (PRF-N4-06), and I do not net any cell away. What I put before master, as evidence and estimate:

- **The runner explains the direction and most of the size.** It is 29 % slower on index (2015 against 2850), and TBT counts only the part of each task over 50 ms, so it rises faster than the CPU slows. **Pages this range did not touch, on the same runner class, rose by as much or more.** Wi-Fi medians, this run against the N-double-prime measurement run: Engineer's 500-part page 60 against 25 ms (x 2.4), customers list 149 against 48 (x 3.1), cost view 135 against 76 (x 1.8). The Lead-page ratios are x 1.7, x 2.2 and x 1.8. Single-user server response at 500 rows rose 31 to 49 % (240 / 332 / 343 ms against 183 / 233 / 230), in step with the runner ratio (x 1.41).
- **The page the browser draws did not change.** Prepared and Approved have exactly the N-double-prime element counts (17,519 and 16,515); Draft has fewer (13,203, from #1178). LCP at 500 rows is flat to within 4 % on Wi-Fi and 1.5 % on Slow 4G. The first-load JavaScript of the route is +1 B (section 1).
- **The viewport rules out #1178's 1600 px page width as a cause** (5.6a): the run is laid out at 360 px, where the cap does not bind, and the same viewport gave the N-double-prime reading. It also means the run **does not measure** the wide layout.
- **The change is not isolated by this run.** It was one dispatch, on one slow runner, and the old reading came from a different one; I cannot say a few percent of the rise is not code. Draft is also read for the first time with the #1178 change. A reading on an in-band runner would settle it, and that is a dispatch I may not make (DL-855 (d)).
- **The 500-row TBT is over 200 ms in every state and at every comparator.** That is PRF-G8-05, a Minor and a known limit (DL-719 (6): all estimates under about 250 rows). Nothing new in kind.

**Dragging the tree's width with 500 rows (DL-850 (7)(iii)): still NOT MEASURED** (PRF-N2-08). Lighthouse does not drag, and the branch carries no drag file. Nothing in this range touches the handle, the width hook or the grid, so the estimate of 15 to 50 ms a frame (N-double-prime, section 6.2) stands unchanged.

### 5.6a Is the Lighthouse viewport wide enough for #1178's 1600 px page width? (the coordinator's question on PRF-N4-06)

**No. The width change cannot explain the rise, and this run cannot see it at all.**

| Question | Read | Answer |
|----------|------|--------|
| The run's viewport | `lighthouserc.cjs` at `88c86b6d`, line 89: `screenEmulation: { mobile: true, width: 360, height: 800, deviceScaleFactor: 1.75, disabled: false }`, `formFactor: 'mobile'`, `throttlingMethod: 'simulate'`, CPU slowdown 4. **The reports agree:** all 150 (75 Wi-Fi, 75 Slow 4G) carry `configSettings.screenEmulation` 360 x 800, scale 1.75, mobile, with the Moto G user agent | The page is laid out at **360 CSS px** on every page and every run |
| What #1178 changed | `git diff 9b230d3b 2370748e -- src/app/globals.css`: one line, `--page-max: 1320px` to `1600px` (still one line at `eeec4222`, `globals.css:62`). Its only reader is `app-shell.tsx:125`: `max-w-(--page-max)` on `main` | A cap on `main`'s width |
| Where the cap can bind | The cap binds only when `main` is wider than it: a viewport above the 248 px menu plus the cap, **1,848 px at 1600 (1,568 px at the old 1320)** | **360 px is 1,488 px short of 1,848** (and 1,208 px short of the old 1,568). At 360 px `main` is 360 px wide whichever cap is set, so the old and the new cap lay out the same |
| The wide two-column review layout | `TREE_COLUMN_LAYOUT` (`tree-column-panel.ts:13`, used at `estimate-review.tsx:269`) is `flex flex-col` and becomes a grid only at `min-[1024px]`; `globals.css:505-509` (the finger-width template) sits in `@media (width >= 1024px)` | Not applied at 360 px: the tree is one column, full width, with no tree/table split to widen |
| Row containers | The only `container-type` is `[data-review-row]`; its width is the tree column's, not `main`'s (PRF-N3 section 4) | Same at 360 px as before #1178 |

So **the wider page, tree and table of #1178 are not in this measurement**: at 360 px it lays out exactly as at `9b230d3b`, where N-double-prime read the page at the same viewport (same patch, same file). **A wide-viewport rendering cost, if there is one, is not measured by this run, in either direction.** The 500-row figures here therefore tell us nothing, good or bad, about the 1600 px layout, and the rise in them cannot come from it. What changed in the markup of the measured pages is #1178's `none` state (Draft, fewer elements) and #1180's cells (no element in a `current` page with no `null` figure): the element counts in 5.3 show it.

**What I can say about the desktop, as a source read and an estimate, not a measurement** (the same reading as the last delta, section 4): at 1,920 px the container widths of the 500 rows do not depend on `main`; there are no more columns in the tree or the tiles; the form's `auto-fill` grid fits more columns per line, which is the same or less layout work; a wider build table wraps less. I expect no extra cost per row, but **no desktop viewport has ever been run for the 500-row Lead page** (the Lighthouse profile is the phone one: `lighthouserc.cjs:88-89`), so the claim stays an estimate. If the coordinator wants it measured, it needs a desktop-width run of the Lead's 500-row page, which this Nightly cannot make: that is a change to `lighthouserc.cjs` on a measurement branch (DL-855 (b) allows measurement-only files outside `src/`) and a clearance, which is the coordinator's and master's to give.

### 5.7 The other Nightly legs of this run

| Leg | Job | Result | Reading |
|-----|-----|--------|---------|
| Capacity and latency (NFR-010, NFR-011) | 156513726321 | **success**, all judged lines `pass`, 0 errors on every line | NFR-010 at 25 users, p95 ms (line 500): queue 9, tree 36, part form 7, cost details 34, part save 14; costs review (extra) 68. While a 500-part export runs: queue 138, tree 247, part form 35, cost details 149 (all under 500). NFR-011 (500 customers x 50 rates): customers list p95 67, one customer 112. Own-password change p95 94 ms (reported against 1,000). 50 users (reported): tree 39, cost details 38, costs review 84. The runner is the same slow one (Xeon 6975P-C x 4, 15.3 GB), so these are not flattering. **No server file changed in the range** |
| Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019) | 156513726272 | **success**, 165 passed, 0 failed, 0 flaky, 0 skipped (chromium 144, firefox 10, webkit 10, setup 1) | |
| Lighthouse reference run (NFR-009) | 156513725980 | **success**, 15 pages, 75 reports a profile | 5.4 |
| Cost view line (context only; this run is **not** a DEF-200 leg) | 156513725980 | Wi-Fi median **135 ms** TBT (runs 116 / 138 / 177 / 135 / 109), LCP 292 ms; Slow 4G TBT 125, LCP 953 ms | 15 ms under the 150 watch line, 65 ms under 200, on a runner 22 % slow. At the N-double-prime measurement run it read 76 ms |

### 5.8 "CI feedback time" (job 156513726273): fails by design

`scripts/check-ci-time.ts` reports "CI feedback time of 'Stages 1 to 11' (only 8 runs, fewer than the 20 asked for): **p95 30 m 19 s** (target at most 10 m), **median 27 m 54 s** (early warning over 6 m)", then "p95 over 9 minutes (DL-095, DL-102): CI feedback is too slow", then `##[error]Process completed with exit code 1`. The p95 is the **same as at N-double-prime** (30 m 19 s; one more run in the sample now, median 27 m 54 s against 27 m 56 s). It measures other CI runs of "Stages 1 to 11" (newest, run 50716073517), none of them this run, ran for about 55 seconds, and is **the only job** that makes the run read "failure". Known and frozen (G8-C-CI, RISK-023, section 9 item 4); not counted. Confirmed: nothing new.

### 5.9 Part 2b: master DEF-200 leg 1, Nightly 50724711778 on `master` `eeec4222`

Read from the four job logs (jobs API, colour codes stripped, read as data) and the run's `lighthouse-reports` and `capacity-report` artifacts (numbers only). **Identity:** `gh run view 50724711778`: `workflow_dispatch`, branch `master`, head `eeec42227edc1f6bdac8bb743e5398bdab1b66f6` (equal to `origin/master`), created 2026-12-21 03:57:56Z. Jobs: Lighthouse reference run 156524778380, Capacity and latency 156524778581, Sweep 156524778624, Warm the Playwright cache: success. "CI feedback time" 156524778580: failure (the known item, below). Per DL-813 (3)(c) a read Nightly on `master` at a qualifying head counts, whatever started it, and this is **leg 1 at N-quadruple-prime** (the count restarted on the `src` change, DL-910 (b)); master records it.

**Runner:** median benchmarkIndex **2131** Wi-Fi (my script: 2131.25; range 1,921 to 2,496 over 30 reports; **17.9 % from B0 2,594.5**, "comparable") and **2307** Slow 4G (11.1 %). **Above the 1,946 floor: the leg is read, not unread** (DL-781 (i)). It is the same slow side as the measurement run (2015), a little faster. The cost-view page's own five runs had a median index of 2,396.

**Viewport and settings** (the same as the measurement run): all 60 reports carry 360 x 800, scale 1.75, mobile, simulated throttling, CPU slowdown 4.

**Wi-Fi, median of 5** (every run given):

| Page | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median | CLS |
|------|---------------------|-----------:|---------------------|-----------:|-----|
| Queue (Admin) | 326 / 292 / 296 / 294 / 316 | 296 | 13 / 12 / 13 / 30 / 21 | **13** | 0 |
| Assign | 293 / 295 / 293 / 295 / 294 | 294 | 1 / 0 / 4 / 1 / 0 | **1** | 0 |
| Customers master | 292 / 292 / 292 / 291 / 292 | 292 | 38 / 58 / 84 / 101 / 58 | **58** | 0 |
| Engineer's 500-part page `Q-2099-0001` | 231 / 218 / 230 / 203 / 224 | 224 | 51 / 45 / 147 / 45 / 53 | **51** | 0.0107 on all five (known, unchanged) |
| **Cost view `Q-2099-0002/costs/1.1.1` (DEF-200)** | 325 / 321 / 292 / 319 / 325 | **321** | **58 / 76 / 96 / 67 / 87** | **76** | 0 |
| About | 213 / 199 / 206 / 208 / 204 | 206 | 0 / 0 / 3 / 0 / 0 | 0 | 0 |

**DEF-200 cost-view line: median TBT 76 ms (limit 200, watch 150).** A pass with 124 ms of room, 74 ms under the watch line. **No single run reaches 200 ms (worst 96 ms) and none is over the 150 watch line.** The spread is 38 ms (58 to 96). It is at the level of the N-double-prime measurement run (76 ms) and well under the N-double-prime master leg (139 ms; PRF-N2-02), on a runner 17.9 % slow where that leg's was in band at 2822. **PRF-N2-02's watch is not triggered.** Slow 4G (report only): cost view TBT 58 (runs 212 / 55 / 55 / 58 / 102; one single run over 200 on Slow 4G, which is not graded), LCP 952. The measurement run's cost view read 135 ms on a slower runner (5.7), so the code is not the variable.

**Unchanged pages against the N-double-prime master Nightly** (BI 2822; Wi-Fi LCP / TBT): queue 296 / 13 (310 / 3), assign 294 / 1 (297 / 0), customers 292 / 58 (291 / 56), Engineer's 500-part page 224 / 51 (201 / 19). All under 2,000 ms and 200 ms with room; the Engineer's page TBT is up 32 ms and the same page read 60 ms in the measurement run (25 ms at N-double-prime), the same direction as the runner. No run is over 200 ms; the worst single run is 147 ms (the Engineer's page, run 3).

**NFR-010 and NFR-011 (Capacity and latency, job 156524778581): success, every judged line `pass`, 0 errors on every line.** p95 ms (line 500):
- 25 users: queue 8, tree 32, part form 6, cost details 31, part save 12; costs review (extra, reported) 73.
- While a 500-part export runs: queue 106, tree 206, part form 27, cost details 135 (17 to 21 exports of 500 parts, 1,359 ms median, reported).
- NFR-011, 500 customers x 50 rates: customers list p95 56, one customer 85. Saturation (reported): 143.5 requests a second at 25 users.
- 50 users (reported, not judged): tree 37, cost details 38, costs review 87. Own-password change p95 79 ms (reported against 1,000).
These are slightly better than the measurement run's (tree 36 and 247 during an export, cost details 34 and 149), on a slightly faster runner. No server file changed in the range.

**Sweep (job 156524778624): success, 165 passed, 0 failed, 0 flaky, 0 skipped** (the same as the measurement run).

**"CI feedback time" (job 156524778580): fails by design.** p95 **30 m 19 s**, median 27 m 54 s over 8 runs, then "p95 over 9 minutes (DL-095, DL-102): CI feedback is too slow" and exit code 1: identical, to the figure, to the measurement run and to N-double-prime. Known and frozen (G8-C-CI, RISK-023); not counted. It is the only failing job.

### 5.10 Part 2c: the one re-dispatch of the measurement branch, Nightly 50726205947

Read from the four job logs (jobs API, colour codes stripped, read as data) and the run's `lighthouse-reports` and `capacity-report` artifacts (numbers only, the same script as 5.4). **Identity:** `gh run view 50726205947`: `workflow_dispatch`, branch `measure/prf-n4-lead`, head `88c86b6d491d32e25b1ac9b11f1b18715871410b` (`git ls-remote`: the branch is still at that commit; parent `eeec4222`, two files, patch-id `5429e026…`, as in 5.1), created 2026-12-21 04:10:54Z. `gh run list --branch measure/prf-n4-lead`: exactly two runs, 50721229133 and this one, the one re-dispatch the coordinator cleared. Jobs: Lighthouse reference run 156529508098, Capacity and latency 156529508048, Sweep 156529508318, Warm the Playwright cache: success. "CI feedback time" 156529507749: failure (the known item, 5.8). **Never a DEF-200 leg** (DL-910 (7) (v)).

**Runner.** Median benchmarkIndex **3789 Wi-Fi (my script: 3788.5; +46.0 % from B0 2,594.5)** and **3783 Slow 4G (+45.8 %)**; range 3,318 to 4,005, **0 of 150 runs under 1,946**. **The log's own words are "NOT COMPARABLE (more than 25 % away). Re-run; if it happens again, take a new baseline."** This is the fast side. It is 33 % faster than N-double-prime's 2850 and 88 % faster than the first reading's 2015, so the two readings of this branch sit on either side of the band. By the 1,946 floor it is read; by DL-842 (2)(ii)'s 10 % window it is outside, **but DL-719 (3)'s fast-side exception applies and is met:** every gated LCP and TBT median, scaled by 3788.5 / 2594.5 (x 1.46), is under half its line (estimate, same method as at N-double-prime):

| Gated state (Wi-Fi) | LCP raw | LCP scaled | Half line | TBT raw | TBT scaled | Half line |
|---|---:|---:|---:|---:|---:|---:|
| `-0001` 1 row, Draft | 254 | 371 | 1,000 | 19 | 28 | 100 |
| `-0002` 1 row, Prepared | 263 | 384 | 1,000 | 13 | 19 | 100 |
| `-0004` 53 rows, Draft | 309 | 451 | 1,000 | 0 | 0 | 100 |
| `-0005` 53 rows, Prepared | 310 | 453 | 1,000 | 6 | 9 | 100 |

Master rules whether this reading is graded (PRF-N4-07 is updated). The viewport is the same 360 x 800 (all 150 reports), simulated throttling, CPU slowdown 4. **Validity: 150 of 150 reports** at the requested URL, status 200, no runtime error; **element counts identical to the first reading** (Draft 791 / 1,755 / 13,203, Prepared 818 / 2,232 / 17,519, Approved 804 / 2,122 / 16,515): the same page was measured.

**PRF-D-02: MET again.** Prepared 1 row LCP **263** / TBT **13** ms; 53 rows **310 / 6**. Draft 254 / 19 and 309 / 0. No single gated run reaches 200 ms TBT (worst 55 ms, `-0001` run 3) or 2,000 ms LCP (worst 332). **G8-C-DEF145CLS: MET again.** All four gated medians 0.000 and all 20 gated Wi-Fi (and 20 Slow 4G) runs exactly 0; all 45 Wi-Fi and all 45 Slow 4G Lead-page runs read 0; the only non-zero CLS in the 150 reports is the Engineer's page, 0.0107 on all 10 runs (known, unchanged).

**The 500-row load (DL-850 (7)(ii)), Wi-Fi, median of 5, every run given:**

| 500 rows | **Re-dispatch 50726205947** (BI 3789) | Five runs | **First reading 50721229133** (BI 2015) | N-double-prime 50437727636 (BI 2850) | Re-dispatch against the first | Re-dispatch against N-double-prime |
|---|---:|---|---:|---:|---:|---:|
| Draft TBT (`-0007`) | **248** | 249 / 253 / 237 / 238 / 248 | 550 | 329 | **-54.9 %** | **-24.6 %** |
| **Prepared TBT** (`-0008`, PRF-G8-05) | **373** | 406 / 390 / 354 / 373 / 361 | 746 | 344 | **-50.0 %** | **+8.4 %** |
| Approved TBT (`-0009`) | **259** | 230 / 259 / 244 / 300 / 314 | 586 | 323 | **-55.8 %** | **-19.8 %** |
| LCP (Draft / Prepared / Approved) | 370 / 410 / 423 | | 372 / 412 / 434 | 384 / 430 / 425 | -0.5 % / -0.5 % / -2.5 % | -3.6 % / -4.7 % / -0.5 % |
| Slow 4G LCP | 1,416 / 1,863 / 1,850 | | 1,422 / 1,852 / 1,852 | 1,401 / 1,867 / 1,866 | | |
| Slow 4G TBT | 268 / 380 / 242 | | 542 / 666 / 672 | 316 / 420 / 328 | | |
| Server response, single user | 140 / 208 / 201 ms | | 240 / 332 / 343 | 183 / 233 / 230 | | |

Against the **N-prime re-dispatch** (50290035925, benchmarkIndex 3518, the last fast-side reading before this, 299 / 489 / 433 ms) it reads 248 / 373 / 259: **-17 %, -24 %, -40 %**.

**Against the 10 % rule on this reading: no cell fires.** The largest is Prepared at **+8.4 %** over N-double-prime, two points under the line, on a runner 33 % faster. All three are over 200 ms (PRF-G8-05, the known limit: Prepared 373 ms; Slow 4G LCP 1,863 ms is 93.2 % of the 2,000 ms line, as at N-double-prime).

**The untouched pages, Wi-Fi TBT median (ms):**

| Page (not changed by #1178 or #1180) | N-double-prime measurement run (BI 2850) | First reading (BI 2015) | Re-dispatch (BI 3789) |
|---|---:|---:|---:|
| Engineer's 500-part page `Q-2099-0001` | 25 | 60 | **24** |
| Cost view `Q-2099-0002/costs/1.1.1` | 76 | 135 | **38** |
| Customers master | 48 | 149 | **27** |
| Queue | 52 | 22 | **3** |
| Assign | 0 | 9 | **0** |
| *Lead 500 rows: Draft / Prepared / Approved* | *329 / 344 / 323* | *550 / 746 / 586* | ***248 / 373 / 259*** |

Between the first reading and this one the untouched pages fell to 0.14 to 0.40 of their first values (assign 0 from 9) and the three Lead pages to 0.44 to 0.50. Between N-double-prime and this reading, the untouched pages are at or below their N-double-prime values (0.06 to 0.96; the Engineer's page 0.96) and the Lead pages at 0.75, 1.08 and 0.80.

**Does the pair support "runner" or "code" for PRF-N4-06? Runner, for the breach; with one residual I cannot rule out.**
- **Same code, same page, same viewport, two runners.** Nothing differs between 50721229133 and 50726205947 except the machine (head, branch, patch, 360 px, element counts all equal). The first reading's +67 % / +117 % / +81 % over N-double-prime fell to -25 % / +8 % / -20 % when the index went from 2015 to 3789. **A code regression of that size would not vanish when the runner got faster.** The TBT of this page moves with the machine, as the untouched pages show.
- **Not one cell is over the rule on the fast runner**, and two of three are well under N-double-prime, where #1178's `none` change (fewer elements in Draft) is also visible.
- **The residual:** Prepared reads 373 ms against 344, **+8.4 %**, on a runner 33 % faster than N-double-prime's, where Draft and Approved read 20 to 25 % lower. That one cell is the only one not lower. It is inside the spread that N-double-prime's own five runs had (333 to 409 ms, 22 % of the median; this run's 354 to 406), and above it by 29 ms. It is under the 10 % line. **I cannot say from two runs that Prepared at 500 rows has not risen by a few percent;** I can say it is not the +117 % of the first reading, and that the page's element count is exactly N-double-prime's (17,519). The seeded page has no `null` figure, so #1180's new branch is not drawn in it (PRF-N4-03). A desktop-width run is a separate question (5.6a).
- So: **PRF-N4-06's rule fired on the first reading and does not fire on the re-dispatch; the cause of the first reading is the runner.** Master rules on both.

**Capacity and latency (job 156529508048): success, every judged line `pass`, 0 errors.** The machine is an **AMD EPYC 7763** x 4 (the first reading's was a Xeon 6975P-C, leg 1's an EPYC 9V45), the class of the N-double-prime master Nightly. p95 ms (line 500): 25 users: queue 12, tree 44, part form 8, cost details 49, part save 19; costs review (extra) 74. **While a 500-part export runs: queue 180, tree 458, part form 95, cost details 229** (12 exports, 2,420 ms median, reported). NFR-011 (500 customers x 50 rates): customers list p95 79, one customer 127. 50 users (reported): tree 112, cost details 124, costs review 322. Own-password change p95 132 ms (reported against 1,000). **The AC-4 tree line reads 458 ms, 91.6 % of the 500 ms line: 463 ms (92.6 %) on the same machine class at N-double-prime (PRF-N2-03)**, against 206 to 247 ms on the other two machine classes: the line follows the host, not the code, and no server file changed (PRF-N4-08).

**Sweep (job 156529508318): success, 165 passed, 0 failed, 0 flaky, 0 skipped.** **"CI feedback time" (job 156529507749):** the known failure, p95 30 m 19 s, median 27 m 54 s over 8 runs, exit code 1, identical to the other two runs; the only failing job (G8-C-CI, frozen).

### 5.11 Still pending

| Item | Needs | Note for the read |
|------|-------|-------------------|
| Master DEF-200 leg 2 (Nightly 50729575108 on master `eeec4222`, dispatched, in progress when I looked) | The run to finish; the orchestrator's message | Same reading as leg 1 (5.9): cost-view median TBT at most 200 ms, watch 150; a benchmarkIndex under 1,946 is unread. Leg 1 read 76 ms |

## 6. What I checked and found sound

| Area | Read | Result |
|------|------|--------|
| Tests added | `tests/unit/**` (+600 / -13 lines) | Unit files only (`vitest`), plus one added line in `estimate-review-tree.spec.ts:616` (`strayDashes`, a page read in a test that already walks the tree): no measurable CI cost |
| Cost confidentiality (NFR-002) | Read for performance's sake only | No figure moves to a new place; the words replace dashes in cells that already held figures. Not my area (reviewer-standards) |
| Observability | The diff | No new critical path; nothing to time |

## Findings

| ID | Severity | File:line (`eeec4222`) | NFR | Issue | Why (evidence and estimate) | Suggested fix |
|----|----------|------------------------|-----|-------|-----------------------------|---------------|
| **PRF-N4-01** | Minor (watch, with a written trigger; RISK-060; carries PRF-N3-01) | `scripts/lib/js-budget.ts:12,40` (`DEFAULT_LIMIT_BYTES` 200,000; `ROUTE_LIMITS` empty); route `/estimates/[code]` (master push log line 3250; PR log line 3299) | NFR-009 | `/estimates/[code]` reads **196,965 B gzip, 35 B under DL-613's 197,000 B**, +1 B from `2370748e`, and the limit is not raised. CI still reads "limit 200,000, headroom 3,035" and would not fail a PR that crossed 197,000 | **CI** (both runs, the same figure). No first-load source file changed, so the +1 B is most likely a hash in a runtime or manifest chunk after `review-tree-row.tsx` (lazy) changed (hypothesis, not proven). A first-load change of a few dozen bytes (an import, a string, a class) would cross the line with no check failing; and a PR that touches only lazy or server files can still move the figure by a byte or two | No code change. Until G8, as at N-triple-prime: the orchestrator reads Stage 11b of every PR that touches a file reachable from the route's first load, **and a figure above 197,000 B goes to the delivery lead (DL-613 (2))**. Master records 35 B in RISK-060. Product-manager: say whether CI is to enforce 197,000 (PRF-G8-04, still open) |
| PRF-N4-02 | Info (a hypothesis to keep honest) | `review-tree-row.tsx:34-38`; `review-edit-shell.tsx:11` | NFR-009 | The +1 B has no source cause in first load. The lazy editor chunk grows by about +20 to +30 B gzip (estimate, +31 B of comment-stripped source gzip before minification) | **Estimate** from `gzip -9` of old and new source. It is fetched after first paint and is not in Stage 11b. The five other changed `src/` files are server only | None. If the figure moves again with no first-load change, read the manifest and runtime chunks of the two builds (a build task for after G8, not now) |
| PRF-N4-03 | Info | `review-tree-row.tsx:34-38`; `build-table.tsx:94,111-115`; `estimate-export.tsx:164,214-215` | NFR-009, NFR-011 | A `null` figure now draws a word and, in the tree, a `<span>`. An empty count or an assembly's price is an empty cell | **Source read.** The seeded configuration yields no `null` unit price (DL-920), so the 500-row tree draws the same element count; a worst case of all 500 rows `null` is +500 elements and about +10 B of markup each (estimate). The server tree and the island draw the same row, so no swap shift | None. The Nightly's gated CLS and 500-row TBT (section 5) are the check |
| PRF-N4-04 | Info | `cost-details-texts.ts:79-92`; `cost-working.ts:114-123,199-218` | NFR-010 | The cost view's text functions add one call and a compare per line; the worked-line text uses a constant | **Source read, and measured:** O(lines of one part); the arithmetic and the stored-figure check are untouched. No query, no route. **DEF-200 leg 1 reads the cost view at 76 ms median TBT (worst run 96), 74 ms under the watch line** (PRF-N2-02 not triggered) | None. Leg 2 is the next Nightly on master |
| PRF-N4-05 | Info (CI feedback; frozen to G8; carries PRF-N3-05) | CI wall times (jobs API): runs 50720900733, 50716073517, 50682016125 | CI feedback time | **Push runs, like for like:** at `eeec4222` Stages 1 to 11b **514 s** (03:24:19 to 03:32:53), slowest E2E shard **27 m 54 s** (shard 3); at `2370748e` **614 s** and **28 m 38 s** (shard 3). **PR run of record:** 541 s and a slowest shard of **29 m 59 s** (shard 5; a PR run is not like for like with a push run). Every master shard passed with 0 failed | **CI** (jobs API, `started_at` to `completed_at`). The range adds 600 lines of unit tests and one E2E assertion; the push pair is 100 s and 44 s better, which is cache and runner noise rather than a change of ours | None: CI feedback work is frozen to G8 (section 9 item 4). Read the Nightly's "CI feedback time" p95 when it runs |
| PRF-N4-06 | Info, **goes to master** by DL-850 (7)(ii) (a reported figure; PRF-G8-05 is the known limit) | Lead's review page at 500 rows (`Q-2097-0007` to `-0009`); measurement Nightly 50721229133, job 156513725980, Wi-Fi | NFR-011, NFR-009 | **First reading (50721229133, BI 2015):** median TBT **550 / 746 / 586 ms** (Draft / Prepared / Approved) against **329 / 344 / 323** at the last graded reading (N-double-prime, run 50437727636): **+67.2 % / +116.9 % / +81.4 %**, over the pre-set 10 % in all three cells. **Re-dispatch (50726205947, BI 3789, same head, 5.10): 248 / 373 / 259 ms: -24.6 % / +8.4 % / -19.8 % against N-double-prime, and -55 % / -50 % / -56 % against the first reading; no cell over 10 %** | **CI** (the artifact's reports and the job log table agree). The runner read benchmarkIndex 2015 against 2850 (x 1.41 slower). Pages this range did not touch rose by as much or more on the same runner class (Engineer's 500-part page 25 to 60 ms, customers list 48 to 149, cost view 76 to 135). Prepared and Approved element counts are unchanged (17,519 and 16,515) and 500-row LCP is within 4 %; server response rose 31 to 49 %, in step with the runner. **The two readings together support "runner" for the breach:** the same code, page, viewport and element counts read 50 to 56 % lower when the index rose from 2015 to 3789, and the untouched pages fell the same way. **One residual: Prepared +8.4 % on a runner 33 % faster, inside the first N-double-prime run's own spread (333 to 409 ms) and under the line, which two runs cannot rule out as a small real rise.** **The Lighthouse viewport is 360 x 800 (`lighthouserc.cjs:89`, and in all 150 reports), 1,488 px below the 1,848 px at which #1178's 1600 px cap binds, so the width change is not in this measurement** | Master rules on both readings. **The coordinator's one re-dispatch is read (5.10).** The page width of #1178 is **not** a candidate: the viewport is 360 px, where the 1600 px cap cannot bind (5.6a), so it cannot explain the rise; the run also cannot show any cost of the wide layout. On my reading the first reading is the runner and not a regression; the re-dispatch does not fire the rule. No code change; if master wants the Prepared residual closed, it needs a third reading on a mid-index runner or a desktop-width run, each a new clearance |
| PRF-N4-07 | Info (a record for master; no action on the code) | Run 50721229133, Lighthouse job log, the line "Median benchmarkIndex 2015, 22.3 % from B0 2595" | NFR-009 | Wi-Fi median benchmarkIndex **2015** (-22.3 %), Slow 4G 2007 (-22.7 %). **First reading: above the 1,946 floor** that DEF-200 and the brief use (in band); **below the 2,335 lower edge of DL-842 (2)(ii)'s 10 % window**, on the slow side where DL-719 (3)'s exception does not apply. **Re-dispatch: 3789 Wi-Fi (+46.0 %), 3783 Slow 4G (+45.8 %): the log says "NOT COMPARABLE (more than 25 % away)"; on the fast side, where DL-719 (3)'s exception is met** (every gated median scaled to B0 is under half its line, 5.10) | **CI** (job log, and my script on the 150 reports: medians 2015 and 2006.5; 13 of 150 runs individually under 1,946, none a median). A slow runner makes TBT and LCP read higher, so a pass on it is a pass with margin; the gated figures pass | Master states which window governs a run on each side (the pair sits at -22 % and +46 %), and records both indices with the grades. A re-dispatch, if master wants one, is the coordinator's call |
| PRF-N4-08 | Info (watch; carries PRF-N2-03) | Capacity and latency job 156529508048 (re-dispatch), AC-4 "tree" line while a 500-part export runs | NFR-010 | The tree line reads **p95 458 ms against the 500 ms line (91.6 %)**, a pass. Machine: AMD EPYC 7763 x 4. The same line read **463 ms** at N-double-prime on the same machine class, **206 ms** in leg 1 (EPYC 9V45) and **247 ms** in the first reading (Xeon 6975P-C) | **CI** (three capacity reports, the machine line of each). The Nightly lands on whichever host the pool gives it; no server file changed in the range. 5 ms lower than at N-double-prime | None. As PRF-N2-03: the production host is not the CI runner (OQ-3). Read the line with its machine named; a reading near 500 ms on this host class is the host |

## Issues for other roles

| To | Issue |
|----|-------|
| master | (0) **Parts 2a and 2c:** record PRF-D-02 and G8-C-DEF145CLS as MET at N-quadruple-prime on two readings (5.4, 5.5, 5.10); count DEF-200 leg 1 (76 ms, 5.9); rule on PRF-N4-06 (the first reading fires the 500-row TBT term in all three cells; the re-dispatch fires none; the pair supports "runner", with Prepared +8.4 % as a residual) and on PRF-N4-07 (the bands: 2015 on the slow side, 3789 on the fast side with DL-719 (3) met). (1) RISK-060 now reads **35 B** of room on `/estimates/[code]` (196,965 B), not 36 B; the limit is not raised. (2) PRF-N4-01: a lazy-only change moved the figure by +1 B; the tripwire's watch is still by hand. (3) The brief and DL-924 say the PR run of record is "at `c261f60f`"; the job built the merge ref `78c9f0e3` (same tree `19b27aa0`), as DL-924 (1) says. No action |
| orchestrator | Send me master DEF-200 leg 2 (Nightly 50729575108) when it ends; section 5.11 stays open until then. **Parts 2b (5.9) and 2c (5.10) are read.** My downloads are in the session temporary folder (eleven job logs, the artifacts of three runs and a small estimate folder; CI output and source copies only; nothing was opened in a browser) |
| product-manager | PRD NFR-009 row: record 197,000 B (DL-613) for `/estimates/[code]` and say whether CI is to enforce it (PRF-G8-04, still open) |

## Hand-off
- Status: COMPLETE for parts 1, 2a, 2b and 2c (source, Stage 11b of both runs, the measurement Nightly 50721229133, master DEF-200 leg 1 Nightly 50724711778, and the re-dispatch 50726205947). **Pending by design:** master DEF-200 leg 2 (Nightly 50729575108, in progress), section 5.11
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 1 (PRF-N4-01), Info 7 (PRF-N4-02 to PRF-N4-08)
- Figures of record: head **`eeec42227edc1f6bdac8bb743e5398bdab1b66f6`**. Stage 11b (master push run 50720900733, PR run 50716073517, identical): `/estimates/[code]` **196,965 B** (**35 B under 197,000**), `/costs/[slNo]` **169,042 B**, `/export` **170,611 B**. Measurement Nightly 50721229133 (`measure/prf-n4-lead` `88c86b6d`, parent `eeec4222`): benchmarkIndex **2015 Wi-Fi (-22.3 %)**, 2007 Slow 4G; **PRF-D-02 MET** (Prepared 1 row LCP 252 / TBT 82 ms, 53 rows 310 / 59); **G8-C-DEF145CLS MET** (gated medians 0.000, all Lead-page runs 0); 500-row TBT 550 / 746 / 586 ms (PRF-N4-06, to master). **DEF-200 leg 1 (Nightly 50724711778, master `eeec4222`, benchmarkIndex 2131, 17.9 % slow, above the 1,946 floor): cost-view median TBT 76 ms (runs 58 / 76 / 96 / 67 / 87), limit 200, watch 150: PASS.** **Re-dispatch 50726205947 (benchmarkIndex 3789, +46 %): PRF-D-02 and G8-C-DEF145CLS MET again; 500-row TBT 248 / 373 / 259 ms, no cell over the 10 % rule; the pair supports "runner" for PRF-N4-06 (residual: Prepared +8.4 %)**
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-2370748e-n4/performance.md` (this file; not committed)
- Jira / GitHub updates: none made (read-only `gh run view`, `gh run list`, the jobs API, `gh run download` of two artifacts, `git fetch` of the measurement branch)
- Open questions: PRF-N4-06 and PRF-N4-07 for master (PRF-N4-08 is a watch)
- Risks raised: RISK-060 reads 35 B of room (PRF-N4-01); no new risk
- Tooling gaps: no browser or trace by rule: the +1 B cause, the chunk growth, the element counts of the code and the drag cost are estimates; the 500-row TBT cannot be separated from the slow runner without an in-band reading
- Recommended next agent: orchestrator. Send me master DEF-200 leg 2 (Nightly 50729575108) when it finishes; master then records the grades, counts DEF-200 legs (leg 1: 76 ms) and rules on PRF-N4-06 and PRF-N4-07
