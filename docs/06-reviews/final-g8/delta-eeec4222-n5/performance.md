# Delta Review — Performance — N-quadruple-prime `eeec4222` to N-5 `543cb520` (PR #1182, AQP-643): source, Stage 11b, CSS and the measurement Nightly and master DEF-200 leg 1 (parts 1, 2a and 2b)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review type | Small delta review of the final-review phase (CLAUDE.md section 9 item 3). Baseline: `docs/06-reviews/final-g8/delta-2370748e-n4/performance.md` (`eeec4222`). Terms: DL-613, DL-926 (C8 binds this review), DL-925; RISK-060 |
| Range | `master` `eeec42227edc1f6bdac8bb743e5398bdab1b66f6` to **`543cb5209a25ce718ec5084fb7ce2b02a56b6368`**, one commit: the squash of #1182 (AQP-643, "Phone build table as cards, and Not available on the Admin formula preview (O-1, Amendments 6 and 7)"). `git rev-parse` of the PR head `e0110f91^{tree}` and of `543cb520^{tree}` is the same object (`e3078c55`), and `master` has no commit between `eeec4222` and `543cb520`, so the PR's run tested what was merged |
| Size | 18 files, +1,032 / -63. **Eight files under `src/`**: `globals.css` (+17 lines, one appended block), `build-table.tsx`, `fields-table.tsx`, `formula-editor.tsx`, `formula-editor-texts.ts`, `formula-preview.tsx`, `formula-editor-client.ts` (a comment), `formula-preview.ts`. The other ten are tests (three E2E specs, one new at 427 lines; unit and integration). Nothing under `src/server`, `src/app` (other than the CSS), `prisma/`, `scripts/`, `.github/`, `package*.json` or `lighthouserc.cjs` |
| Runs read | **PR run of record CI 50737573162** (`pull_request`, branch `fix/AQP-643-phone-table`, head `e0110f9124cf5de32f278f6c6fc9742ee53e1b7a`, `success`, 7 jobs): Stage 11b is job **156565490869**, log lines 3430 to 3432, 3426 to 3428 and 3444. It built the merge ref `d7934c6f` (the head into `eeec4222`; the head was cut from `eeec4222` and master did not move, so its tree is the head's: an inference, the merge ref is GitHub's and I did not fetch it). Baseline: master push CI 50720900733 at `eeec4222`, job 156512670102, log lines 3250 to 3252 and 3246 to 3248. **Master push CI 50742183282 at `543cb520`: `in_progress` when I read it, so its Stage 11b has no reading yet. Pending.** **Measurement Nightly 50742698156** (`workflow_dispatch`, branch `measure/prf-n5-lead`, head `f44c1c924b609e47179404928d8a9ad251652b2b`, parent `543cb520`): jobs 156581392251 (Lighthouse), 156581392326 (Capacity), 156581392095 (Sweep), 156581392463 (CI feedback time), read in section 5. **Master DEF-200 leg 1 on `543cb520`: dispatched, not read** |
| Method | Read-only. `git diff`, `git show`, `git grep`, `git rev-parse` on the refs; `gh run view` and the artifacts API. The PR run's Stage 11b log was already in the session temporary folder (I read it as data, colour codes stripped, 24 PASS lines compared to the baseline run's 24 by `diff`). No browser, build, server, Lighthouse, test run or `npm`. A `gzip -9` of the appended CSS block, of its minified form and of the whole `globals.css` before and after, for the CSS figures (source, not the built file: labelled as estimates) |
| Date | 2026-12-21 |
| Jira | AQP-1 (AQP-643) |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. **Stage 11b reads `/estimates/[code]` 196,965 B: 0 B from `eeec4222`, 35 B under DL-613's 197,000 B, which is not raised.** `/estimates/[code]/costs/[slNo]` 169,042 B and `/estimates/[code]/export` 170,611 B are both unchanged (0 B). Of all 24 rows only the two config routes moved: `/config/fields` **-28 B** (178,348) and `/config/fields/[id]/formula` **+13 B** (172,410), each with more than 21,000 B of headroom. **C8 (CSS, which Stage 11b does not count):** the appended `globals.css` block is **2,022 B raw, 740 B gzip alone (+446 B gzip in the whole file, estimate)**, about **1.6 KB raw and 0.5 KB gzip minified (estimate)**; **no new class name is in the diff, so I find no growth beyond the block (by source; CI does not expose the built stylesheet).** Two Minors: **PRF-N5-01 (the 35 B watch) and PRF-N5-06 (the 500-row Prepared TBT does NOT close the PRF-N4-06 residual: the measurement run was in the +/-10 % window at benchmarkIndex 2837 and read Prepared 514 ms against the 378 ms closing line, +49.4 % over N-double-prime; it went to master the same day and is ruled a Minor watch under PRF-G8-05 and KG-10 by DL-932, 5.13).** **Part 2a (measurement Nightly 50742698156): PRF-D-02 MET** (Prepared 1 row LCP 288 / TBT 19 ms; 53 rows 305 / 9), **G8-C-DEF145CLS MET** (all gated medians 0.000), capacity and sweep green, and the phone-card CSS shows no cost at 360 px (the build panel is closed in the Lighthouse flow, so no card is drawn). **Pending, not read:** master DEF-200 leg 1 on `543cb520`, master push run 50742183282's Stage 11b, and DEF-200 leg 2 |

## Count by severity

| Severity | Count | IDs |
|----------|------:|-----|
| Blocker | 0 | |
| Critical | 0 | |
| Major | 0 | |
| Minor | 2 | PRF-N5-01, PRF-N5-06 |
| Info | 4 | PRF-N5-02, PRF-N5-03, PRF-N5-04, PRF-N5-05 |

PRF-N5-01 carries PRF-N4-01 (and PRF-N3-01, PRF-N2-01). PRF-N5-05 carries PRF-N4-05. PRF-N5-06 carries PRF-N4-06 and PRF-G8-05. **PRF-N4-06 (the 500-row Prepared TBT residual) is NOT closed (PRF-N5-06, section 5.6); PRF-N4-07 (the bands) is applied as DL-926 (7)(b) rules it (section 5.2).** PRF-N4-08 (the AC-4 tree line follows the capacity host) and PRF-N2-08 (the tree-width drag, waived by DL-907) carry unchanged: no resize, width, tree or capacity file is in the range. PRF-F-04 (#575) and PRF-G8-02 to PRF-G8-05 stand as written.

## NFR impact

| NFR | Risk from the delta | Findings |
|-----|---------------------|----------|
| NFR-009 first-load JavaScript (200,000 B gzip; `/estimates/[code]` 197,000 B by DL-613 and RISK-060) | **Low, still tight on one route.** `/estimates/[code]` **196,965 B** (0 B, 35 B under 197,000, 3,035 B under CI's 200,000). `/costs/[slNo]` 169,042 (0), `/export` 170,611 (0). `/config/fields` 178,348 (-28; 21,652 headroom), `/config/fields/[id]/formula` 172,410 (+13; 27,590 headroom), `/config/fields/new` 172,873 (0). The other 18 rows are equal to the byte. All 24 PASS. **Master push run: pending** | PRF-N5-01, PRF-N5-03 |
| NFR-009 CSS (no budget set; DL-926 C8: reported, not gated) | **Low.** One appended block, 2,022 B raw, about 0.5 KB gzip minified (estimate), on every route; no new utility class. Render-blocking, and loaded by all 15 Lighthouse pages | PRF-N5-02 |
| NFR-009 LCP 2,000 ms / TBT 200 ms | **Low; measured (section 5), in the window (benchmarkIndex 2837).** Prepared 1 row LCP 288 / TBT 19 ms, 53 rows 305 / 9 (lines 2,000 / 200); no gated run reaches 200 ms TBT (worst 51); CLS 0.000 in every gated state. The new CSS block, and the 100 B a row of markup, show no cost at 1 and 53 rows (equal to the N-double-prime readings) | PRF-N5-02, PRF-N5-04 |
| NFR-010 API p95 under 500 ms at 25 users | **None.** No server, repository, route or schema file changed. `formula-preview.ts` changes the text of "no figure" | none |
| NFR-011 500 rows (Lead's tree and table) | **A watch, and a reading over its closing line.** 500-row load TBT, Wi-Fi: Draft 267, **Prepared 514**, Approved 409 ms (N-double-prime 329 / 344 / 323): -18.8 % / **+49.4 %** / +26.6 %. The residual of PRF-N4-06 does not close (Prepared over 378 ms). All over 200 ms in every state (PRF-G8-05, a known limit); LCP flat. The open panel on a phone is still unmeasured (the panel is closed in the Lighthouse flow) | PRF-N5-06 |
| CI feedback time (frozen to G8, section 9 item 4) | **Slower on the PR pair (not a trend).** Stages 1 to 11b 760 s against 541 s; slowest shard 27 m 28 s against 29 m 59 s. A 427-line E2E spec is new | PRF-N5-05 |

## 1. Stage 11b, the routes (DL-613; RISK-060)

Fetched earlier and read by me: PR run job 156565490869 (merge ref `d7934c6f`) against master push job 156512670102 (`eeec4222`). `scripts/lib/js-budget.ts` output, all 24 rows compared by `diff` of the two PASS blocks:

| Route | `eeec4222` (push run 50720900733) | **PR run 50737573162** | Change | Limit in the check | Headroom | To DL-613's 197,000 |
|-------|-------------------:|-------------------:|-------:|-------------------:|---------:|---------:|
| `/estimates/[code]` | 196,965 | **196,965** | **0** | 200,000 | 3,035 | **35** |
| `/estimates/[code]/costs/[slNo]` | 169,042 | **169,042** | **0** | 200,000 | 30,958 | n/a |
| `/estimates/[code]/export` | 170,611 | **170,611** | **0** | 200,000 | 29,389 | n/a |
| `/config/fields` | 178,376 | **178,348** | **-28** | 200,000 | 21,652 | n/a |
| `/config/fields/[id]/formula` | 172,397 | **172,410** | **+13** | 200,000 | 27,590 | n/a |
| `/config/fields/new` | 172,873 | **172,873** | **0** | 200,000 | 27,127 | n/a |
| All other 18 rows | as in the baseline | equal to the byte | 0 | 200,000 | | |

The closing line reads "JS budget: all 24 rows are within their limit (default 200,000 bytes gzip)" (log line 3444). **The brief's three figures (196,965; 169,042; 170,611) are what the log prints.**

**Which changed files reach first-load scripts, from the source at `543cb520`:**

| Changed file | Runs where | In the first-load scripts? | Measured |
|--------------|-----------|----------------------------|----------|
| `build-table.tsx` (the roles, `data-` attributes) | Imported by `estimate-review.tsx:31`, a server component; no `'use client'` | **No** (server only: markup, not script) | `/estimates/[code]` 0 B |
| `fields-table.tsx` | `'use client'`; imported by `fields-screen.tsx:22` | **Yes, `/config/fields`** | **-28 B**: the faint-dash `span` (its class string and the dash) is gone; no string is added |
| `formula-editor.tsx` | `'use client'`; the screen of `/config/fields/[id]/formula` | **Yes, that route** | with the two below, **+13 B** |
| `formula-preview.tsx` | `'use client'`; imported by `formula-editor.tsx:38` | **Yes, that route** | as above |
| `formula-editor-texts.ts` | Imported by the client files and by the route's `page.tsx` | **Yes, that route** | one added constant, `PREVIEW_NOT_AVAILABLE` ("Not available", 13 B of text), net of the dash `span` removed in `formula-editor.tsx` |
| `formula-preview.ts` | Imported by `config-edit-service.ts` (server) | No | n/a |
| `formula-editor-client.ts` | The client reads it, but the change is a comment | No effect | n/a |
| `globals.css` | A style sheet, not counted by Stage 11b (section 2) | No | n/a |

The two config routes moved by 28 B and 13 B each way, as the source predicts: a string added, a `span` and its classes removed. Neither is near a limit. **`/estimates/[code]` is untouched at the byte level, as the source also predicts** (the only changed file it reaches is server-only). This also means the `+1 B` I could not explain at `eeec4222` (PRF-N4-02) did not recur here: no lazy chunk of this route changed this time either.

**Master push run on `543cb520`: READ (5.10).** CI 50742183282, job 156579730519 ("Stages 1 to 11b"): the six rows above are the same to the byte (`/estimates/[code]` 196,965, 35 B under 197,000).

## 2. The CSS (DL-926 C8)

**Stage 11b does not measure CSS** (`scripts/lib/js-budget.ts` counts `<script src>` and script preloads; stylesheet links are skipped), so a green 11b says nothing about it. NFR-009 sets no CSS budget: reported, not gated. Three parts, as C8 asks.

**(i) The block's own bytes, from the diff.** `git diff eeec4222 543cb520 -- src/app/globals.css` adds 17 lines at the end of the file (a blank line, one comment, one `@media (width < 768px)` block of 14 rules). Source, as it stands:

| Measure | Raw | gzip -9 | Note |
|---------|----:|--------:|------|
| The 17 added lines, as written (with the comment) | **2,022 B** | **740 B** | On its own: a short text gzips worse than inside a larger file |
| The same, comment removed | 1,735 B | n/a | The built stylesheet carries no comment |
| The same, comments removed and whitespace collapsed (a stand-in for the minified form) | **about 1,575 B** | **about 538 B** | **Estimate**: my own crude collapse, not the build's minifier |
| The whole `globals.css`, before / after | 33,551 / 35,573 B (+2,022) | 10,024 / 10,470 B (**+446 B**) | The marginal gzip cost of the block inside the file |

DL-926's own figure ("about 2.1 KB raw, about 0.6 KB gzip") is the same order: **2,022 B raw, and between 0.45 and 0.74 KB gzip depending on the form.**

**(ii) The built global stylesheet, from CI.** **CI does not expose it.** The Stage 11b log prints route tables and the JS budget but no CSS chunk size (a search of the log for "css" finds nothing that is a size), and the run has no artifacts (`gh api .../runs/50737573162/artifacts` is empty). So (i) stands as the figure, **labelled an estimate: about +1.6 KB raw and about +0.5 KB gzip in the minified global stylesheet, on every route.** To read the real figure, someone with a build must diff `.next/static/css/*.css` between `eeec4222` and `543cb520`; I did not (no build by rule).

**Growth beyond the block (the finding C8 names): none found by source.** The block adds no class name, and neither does any other `src/` change: every `className` in the diff's added lines is a string already used (`sr-only`, `text-right`, `tabular-nums`, `min-w-0`, `font-semibold`); the added attributes are `role`, `data-build-table`, `data-build-total` and `data-label`, which Tailwind does not read as utilities. Removed: `text-ink-3` on two dash `span`s, still used elsewhere. So no new Tailwind utility is generated. **Unverified by a build.**

**(iii) Its effect as render-blocking CSS.** Read in the measurement run (section 5): LCP, TBT and CLS under PRF-D-02 and G8-C-DEF145CLS. As a source read: the Lighthouse pages load at 360 px, so the media query matches; their selectors name `[data-build-table]`, which exists only on a `current` page (Prepared and Approved), inside a `details` that is closed, so those pages pay the parse and the selector index but draw no card. The cost of a larger stylesheet on the critical path is a few hundred bytes of gzip over a 10 KB file: well under what Lighthouse's own run-to-run spread can show (TBT medians moved by tens of ms between runner classes in the last run).

## 3. What the code does at scale

| Path | Change | Cost at the NFR sizes |
|------|--------|-----------------------|
| `build-table.tsx` markup (server) | Explicit `role` on the table, its groups, rows, headers and cells; `data-build-table`, `data-build-total`; `data-label` on two cells a row (`QTY per Assy`, the BG letter) | **About 100 B of markup more per build row** (10 for `role="row"`, 4 x 12 for the cell roles, about 26 and 16 for the two labels; estimate). At 500 rows: **about +50 KB raw HTML, and a like amount in the RSC payload** (about +100 KB raw together). Repeated identical attributes gzip to a few bytes each, so **about +2 to +4 KB on the wire (estimate)**. No element is added: the DOM count of a `current` page is unchanged (17,519 and 16,515 at 500 rows, as measured). The panel is drawn only while the figures are `current` and the server renders it either way |
| The phone layout (`globals.css`, below 768 px) | `table`, `tbody` and rows become `display: block` and `grid`; the header is clipped; two cells a row gain a `::before` from `data-label` | **Only when the panel is open on a phone.** At 500 rows that is 500 grid containers and up to 1,000 pseudo-elements instead of one table. **Not measured** (no Lighthouse run opens the panel). Estimate: automatic table layout is replaced by block and grid, which is no more work per cell and often less, so I expect the open panel to cost the same or less than the table did; I cannot show it without a trace |
| Selectors | `[data-build-table] > tbody > tr:not([data-build-total]) > td:nth-child(n)` and `td[data-label]:not(:empty)::before` | The key selector is the last compound, `td:nth-child(n)` and `td[data-label]`; a page carries up to 2,000 `td` in the table, matched only while the panel is rendered. A few thousand cheap checks: under 1 ms (estimate) |
| `fields-table.tsx`, `formula-editor.tsx` | The dash `span` and its classes are gone; an `sr-only` `span` stays | One element fewer on each input row of the fields list and in the "Shows in" line. Fewer, not more |
| `formula-preview.tsx`, `formula-preview.ts`, `formula-editor-texts.ts` | One extra comparison per operand (`figure === NO_FIGURE`) and a constant for the word; the server's `previewFormula` uses its own copy of the constant (pinned equal in `not-available-word.test.ts`) | O(operands of one formula), a handful. No query, no loop, no new state |
| Database, I/O, network | `git diff --name-only` | No query, index, fetch, timeout, retry, pool or route changed |
| Memory | The diff | No cache, map, listener, timer or closure kept |

## 4. Carry-over (the tree width, the title, the page width)

`use-tree-width.ts`, `tree-resize-handle.tsx`, `review-tree-column.tsx`, `review-tree-row.tsx`, every `page.tsx`, `layout.tsx` and metadata file, and `lighthouserc.cjs`: **none is in the range.** `globals.css` changes only by the one appended block, after the last container-query rule of the tree; the block's selectors (`[data-build-table]`, `[data-build-total]`) are disjoint from the tree's (`[data-review-row]`, `[data-part-row]`). The width reading of the last delta (the 1600 px cap binds only above 1,848 px; the Lighthouse viewport is 360 px) stands. PRF-N2-08 and DEF-237 carry unchanged.

## 5. Nightly reads (part 2a: the measurement Nightly 50742698156; part 2b: master DEF-200 leg 1 at N-5 is in 5.9; leg 2 is in 5.11)

**Nightly reads: part 2a (5.1 to 5.8), part 2b, master DEF-200 leg 1 at N-5 (5.9), and part 2c, Stage 11b of the master push run (5.10), are read; part 2d, the candidate DEF-200 leg 2 (scheduled Nightly 50749545261, 5.11), is read; and part 3, the PRF-N5 trace run (50752521254, 5.12), is read (information only).** The measurement run is read from its four job logs (jobs API, colour codes stripped, read as data) and from its `lighthouse-reports` and `capacity-report` artifacts (`gh run download`, read-only, into new folders of the session temporary folder; numbers only, by the script used at N-quadruple-prime, no HTML report opened). Graded as DL-926 (7) rules. **This run is never a DEF-200 leg** (DL-910 (7) (v)).

### 5.1 Identity (DL-855 (a) to (e), DL-929)

| Check | Read | Result |
|-------|------|--------|
| Run | `gh run view 50742698156`: `workflow_dispatch`, branch `measure/prf-n5-lead`, head `f44c1c924b609e47179404928d8a9ad251652b2b`, created 2026-12-21 06:24:52Z; `gh run list --branch measure/prf-n5-lead`: this one run | Pass (one dispatch) |
| Parent | `git rev-parse origin/measure/prf-n5-lead^` = `543cb5209a25ce718ec5084fb7ce2b02a56b6368` | Pass (the product code under test is `543cb520` exactly) |
| Two files only | `git diff --numstat 543cb520 origin/measure/prf-n5-lead`: `lighthouserc.cjs` 17 / 1, `scripts/seed-lighthouse-data.ts` 83 / 1, nothing else | Pass |
| Patch-id | `git show ... | git patch-id --stable` = `5429e026673e45e488d8604ad2d3bedd50526fd2`, the H1 patch | Pass |
| Never merged | `git merge-base --is-ancestor origin/measure/prf-n5-lead origin/master`: false | Pass |
| Jobs | Lighthouse reference run 156581392251, Capacity and latency 156581392326, Sweep 156581392095, Warm the Playwright cache 156581392361: success. "CI feedback time" 156581392463: failure (5.8) | The run reads "failure" only because of the known job |

### 5.2 Runner band (DL-926 (7)(b), PRF-N4-07)

| Profile | Median benchmarkIndex (B0 2,594.5) | Distance | The log's own verdict | Window of DL-709 (d) as amended by DL-719 (3) (2,335 to 2,854) |
|---------|-----------------------------------:|---------:|-----------------------|-----------------------------------------------------------------|
| Wi-Fi (pass or fail) | **2837** (my script on the 75 reports: 2836.5; range 2,690 to 2,898) | **+9.3 %** | "comparable" | **Inside**, 17 points under the upper edge |
| Slow 4G (report only) | **2800** (my script: 2800; range 2,654 to 2,876.5) | +7.9 % | "comparable" | Inside |

**The band that applies is the 10 % window of the gated Lead-page terms (PRF-D-02, G8-C-DEF145CLS), and this run is in it**: no scaling is needed, the raw figures are graded. **For the third PRF-N4-06 reading the rule is the in-window rule: Prepared at most 378 ms closes the residual.** 0 of the 150 runs is under the 1,946 floor, so the run is also read on the DEF-200 rule. As at N-double-prime, several pages' own medians sit above the upper edge (`-0001` 2,857, `-0002` 2,878, `-0007` 2,857) and the run's median is graded. The viewport and settings are the same as before: all 150 reports carry 360 x 800, scale 1.75, mobile, simulated throttling, CPU slowdown 4. **This is the first in-window reading of the Lead's 500-row pages since N-double-prime.**

### 5.3 Validity (DL-842 (2)(iii))

All **150 reports**: `finalDisplayedUrl` equals the requested URL, status 200, no `runtimeError`. **Element counts**, the same on all five runs of a page and **identical to the N-quadruple-prime readings**: Draft **791 / 1,755 / 13,203**, Prepared **818 / 2,232 / 17,519**, Approved **804 / 2,122 / 16,515** at 1 / 53 / 500 rows. They rise from 1 to 53 to 500 rows in every state: the real page was measured at the real size. **Pass.**

### 5.4 Readings, Wi-Fi (pass or fail; median of 5, every run given; source: the artifact's own reports, equal to the job log's table)

Page key (invented data): `Q-2097-0001` to `-0003` 1 row (Draft, Prepared, Approved); `-0004` to `-0006` 53 rows; `-0007` to `-0009` 500 rows.

| Page | LCP, five runs (ms) | LCP median (N-double-prime) | TBT, five runs (ms) | TBT median (N-double-prime) | CLS, five runs |
|------|---------------------|---------------------------:|---------------------|---------------------------:|----------------|
| `-0001` 1 row, Draft (gated) | 286 / 286 / 258 / 294 / 288 | **286** (265) | 22 / 17 / 19 / 36 / 25 | **22** (26) | 0 / 0 / 0 / 0 / 0 |
| **`-0002` 1 row, Prepared (gated)** | 299 / 260 / 291 / 251 / 288 | **288** (275) | 19 / 19 / 20 / 19 / 28 | **19** (21) | 0 / 0 / 0 / 0 / 0 |
| `-0003` 1 row, Approved | 262 / 282 / 263 / 263 / 280 | 263 (261) | 10 / 9 / 12 / 8 / 8 | 9 (9) | 0 / 0 / 0 / 0 / 0 |
| `-0004` 53 rows, Draft (gated) | 313 / 350 / 295 / 312 / 319 | **313** (315) | 3 / 11 / 1 / 5 / 0 | **3** (1) | 0 / 0 / 0 / 0 / 0 |
| **`-0005` 53 rows, Prepared (gated)** | 328 / 318 / 291 / 291 / 305 | **305** (320) | 9 / 9 / 13 / 6 / 19 | **9** (9) | 0 / 0 / 0 / 0 / 0 |
| `-0006` 53 rows, Approved | 291 / 320 / 321 / 292 / 291 | 292 (318) | 38 / 0 / 6 / 51 / 18 | 18 (4) | 0 / 0 / 0 / 0 / 0 |
| `-0007` 500 rows, Draft (reported) | 388 / 384 / 386 / 384 / 386 | 386 (384) | 293 / 253 / 348 / 247 / 267 | **267** (329) | 0 / 0 / 0 / 0 / 0 |
| `-0008` 500 rows, Prepared (reported, PRF-G8-05) | 424 / 429 / 426 / 424 / 425 | 425 (430) | 514 / 480 / 427 / 601 / 534 | **514** (344) | 0 / 0 / 0 / 0 / 0 |
| `-0009` 500 rows, Approved (reported) | 425 / 425 / 410 / 411 / 411 | 411 (425) | 491 / 409 / 447 / 380 / 380 | **409** (323) | 0 / 0 / 0 / 0 / 0 |

**Grade against the lines (DL-842 (2)(iv)), Prepared, median of 5:**

| State | LCP (line 2,000 ms) | TBT (line 200 ms) | Result |
|-------|---------------------|-------------------|--------|
| 1 row | 288 ms (14 %) | 19 ms (10 %) | **MET** |
| 53 rows | 305 ms (15 %) | 9 ms (5 %) | **MET** |

**PRF-D-02: MET at N-5**, on a runner in the window, with no scaling. The Draft states read LCP 286 / 313 and TBT 22 / 3, also inside. **No single run of the four gated states reaches 200 ms TBT (worst 36 ms, `-0001` run 4) or 2,000 ms LCP (worst 350 ms).** Slow 4G (report only, in the window at 2800): Prepared 1 row LCP 830 / TBT 26; 53 rows 967 / 60; **500 rows 1,851 / 504** (92.6 % of the 2,000 ms LCP line, as at every earlier read). Server response time, single user, Wi-Fi median: 1 row 33 / 39 / 35 ms, 53 rows 47 / 64 / 54 ms, 500 rows 178 / 254 / 239 ms (N-double-prime 183 / 233 / 230): inside 500 ms, the range changed no server route.

### 5.5 CLS (G8-C-DEF145CLS, DL-842 (2)(v), the DL-856 watch)

| State | Wi-Fi, five runs | Wi-Fi median | Slow 4G, five runs | Slow 4G median |
|-------|------------------|-------------:|--------------------|---------------:|
| `-0001` 1 row, Draft (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0002` 1 row, Prepared (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0004` 53 rows, Draft (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0005` 53 rows, Prepared (gated) | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |

**G8-C-DEF145CLS: MET at N-5**, as DL-926 (7)(b) grades it (the medians of the gated states). All four gated medians are 0.000, every one of the 20 gated Wi-Fi and 20 Slow 4G runs is exactly 0, and **all nine Lead-page states, 45 Wi-Fi and 45 Slow 4G runs, read exactly 0** (no layout-shift element at all, so none in `#review-actions`; none above 0.1). **The only run above 0 in the 150 reports is the Engineer's page `Q-2099-0001`: 0.0107 on all 10 runs**, the known figure, unchanged. The phone-card block and the added attributes cause no layout shift on a `current` page at 360 px. **PRF-NP-06 stays closed.**

### 5.6 The third PRF-N4-06 reading (DL-926 (7)(a))

**The rule.** The comparator is N-double-prime 50437727636 (benchmarkIndex 2850), Prepared 500-row TBT 344 ms. **In the 10 % window, at most 378 ms (344 + 10 %) closes the residual, and more than that comes to master the same day.** On the fast side only 344 or less closes it; the slow side cannot close it. This run is in the window (5.2).

| 500 rows, Wi-Fi median TBT (ms) | **N-5, 50742698156** (BI 2837) | N-quadruple-prime, first (BI 2015) | N-quadruple-prime, re-dispatch (BI 3789) | N-double-prime (BI 2850) | N-5 against N-double-prime |
|---|---:|---:|---:|---:|---:|
| Draft (`-0007`) | **267** | 550 | 248 | 329 | **-18.8 %** |
| **Prepared (`-0008`, PRF-G8-05)** | **514** | 746 | 373 | 344 | **+49.4 %** |
| Approved (`-0009`) | **409** | 586 | 259 | 323 | **+26.6 %** |
| LCP (Draft / Prepared / Approved) | 386 / 425 / 411 | 372 / 412 / 434 | 370 / 410 / 423 | 384 / 430 / 425 | +0.5 % / -1.2 % / -3.3 % |
| Slow 4G TBT (BI 2800) | 315 / 504 / 360 | 542 / 666 / 672 | 268 / 380 / 242 | 316 / 420 / 328 | 0 % / +20 % / +10 % |

**Prepared reads 514 ms: 136 ms over the 378 ms line, +49.4 % over the comparator, on a runner in the window. THE RESIDUAL DOES NOT CLOSE, and the reading comes to master the same day (PRF-N5-06).** The other cells: Draft (no build panel, fewer elements since #1178) is 18.8 % under N-double-prime; Approved is +26.6 %. All three are over 200 ms (PRF-G8-05, the known limit).

**What the data says, and does not say** (evidence and estimate):

- **It is not the runner by band.** The run is in the window, 13 points from the comparator's own index (2837 against 2850). The first reading's explanation (a slow runner) and the re-dispatch's (fast) do not apply here.
- **The five Prepared runs read 514 / 480 / 427 / 601 / 534.** The lowest (427) is above the highest of N-double-prime's five (409). That is a shift in the distribution, not one outlier. Against that, the same page has read **344, 415, and 514 at benchmarkIndex 2850, 2876 and 2837** (N-double-prime, H1, now): a spread of 170 ms (about 40 % of the median) at an equal index, so the index does not fix the figure to within the 10 % the rule uses.
- **The control is mixed.** The only like-for-like untouched 500-part page, the Engineer's `Q-2099-0001`, reads **38 ms against 25 (+52 %; +13 ms; its five runs 80 / 23 / 38 / 29 / 42)**. The cost view reads 71 against 76, customers 23 against 48, queue 3 against 52, assign 0 against 0. So one of four controls rose by about as much as Prepared, and three did not. **I cannot say "runner" from the control, and I cannot say "code".**
- **It was already there at N-quadruple-prime, if it is real.** Master's fit through the two N-quadruple-prime readings (2015: 746; 3789: 373) predicted **+48 %** over N-double-prime at this index (DL-926 (7)(a)). My two-point interpolation of those two readings to 2837 gives **about 513 ms for Prepared**: **514 sits on that line to 0.3 %**. For Approved the line gives about 377 (the reading is 8.6 % above it) and for Draft about 357 (the reading is 25 % below). **So #1182's markup and CSS add nothing visible to Prepared on top of N-quadruple-prime.** If the rise is real, it entered with #1178 or #1180, and **no run isolates #1178** (N-triple-prime was never measured, DL-919). This interpolation is an estimate on a power law with two points.
- **Pages that carry the build panel rose; the page that does not, fell.** Prepared and Approved (state `current`, the closed build panel with 500 rows) are +49 % and +27 %; Draft (no panel) is -19 %. At 1 and 53 rows the panel is the same code and the figures equal N-double-prime's to the millisecond (5.4), so a cost, if it is the panel, scales with the rows. This is a coincidence of the pattern with the panel, not an isolation of it: Draft also drew 1,346 fewer elements since #1178.
- **The page the browser draws is unchanged** (element counts equal, LCP flat), and the server's response rose 9 % on Prepared (254 against 233 ms).

**PRF-N4-06 therefore does not close on this reading, and master ruled (DL-932: a Minor watch under PRF-G8-05 and KG-10; 5.13).** I do not recommend a code change on this evidence (no cause is isolated, the control is mixed, and the figure is a reported one on a page whose 500-row TBT is over 200 ms in every state and known). To close it either way, the options are a new clearance each (DL-855): a trace of the 500-row Prepared load; a reading of `9b230d3b` and of #1178 alone on the same runner class; or master accepts the +49 % as a watch under PRF-G8-05.

### 5.7 Does the phone-card CSS show any cost at the 360 x 800 viewport?

**No cost is visible, and the build panel is not open in the Lighthouse flow.**

- **The panel is closed.** `build-table.tsx:50` draws `<details className="group/build ...">` with no `open`; the run's only script is `scripts/lighthouse-sign-in.cjs` (`puppeteerScript` in `lighthouserc.cjs:83`), which loads `/sign-in`, waits, and clicks the sign-in button (lines 37 to 42): nothing opens the panel. So **no card is drawn**: the cards, the grids and the `::before` labels are not laid out. What the pages pay is the parse of the 2,022 B block, the selector index, and the hydration of the extra attributes on the 500 rows' markup (about 100 B a row, PRF-N5-04).
- **At 1 and 53 rows the new CSS and markup cost nothing measurable.** Prepared 1 row reads TBT 19 against 21 (N-double-prime), LCP 288 against 275; 53 rows 9 against 9 and 305 against 320; Approved 9 against 9. The Draft pages, which load the same CSS with no panel, read 22 against 26 and 3 against 1. These are on a runner in the window, within the spread of the runs.
- **At 500 rows the CSS cannot be separated from the markup, the rows, and the host** (5.6). The panel and the block are the only #1182 changes that touch these pages, and Prepared sits on the line through the N-quadruple-prime readings, which have neither.
- **The open panel on a phone remains unmeasured** (PRF-N5-04): no Lighthouse step opens it; it needs a trace.

### 5.8 The other Nightly legs of this run

| Leg | Job | Result | Reading |
|-----|-----|--------|---------|
| Capacity and latency (NFR-010, NFR-011) | 156581392326 | **success**, every judged line `pass`, 0 errors | Host: Intel Xeon 6975P-C x 4 (the first N-quadruple-prime reading's class). p95 ms (line 500), 25 users: queue 9, tree 37, part form 6, cost details 36, part save 13; costs review (extra) 75. **While a 500-part export runs: queue 121, tree 203, part form 51, cost details 179** (17 exports, 1,640 ms median). NFR-011 (500 customers x 50 rates): customers list p95 65, one customer 135. 50 users (reported): tree 46, cost details 44, costs review 101. Own-password change p95 96 ms (reported against 1,000). The AC-4 tree line is 203 ms on this host class, against 247 ms the last time it ran on it: PRF-N4-08 stands (the line follows the host). **No server file changed** |
| Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019) | 156581392095 | **success**, 165 passed, 0 failed, 0 flaky, 0 skipped | |
| Lighthouse reference run (NFR-009) | 156581392251 | **success**, 15 pages, 75 reports a profile | 5.4 to 5.7 |
| Cost view (context only; this run is **not** a DEF-200 leg) | 156581392251 | Wi-Fi median **71 ms** TBT (runs 77 / 71 / 59 / 67 / 71), LCP 290; Slow 4G 84 / 975 | 79 ms under the 150 watch line, on a runner in the window (76 ms at N-quadruple-prime leg 1) |
| **"CI feedback time"** | 156581392463 | **failure, by design** | `check-ci-time.ts`: p95 **30 m 19 s**, median 27 m 44 s over 9 runs (the p95 identical to the earlier runs), "p95 over 9 minutes (DL-095, DL-102)", exit code 1. Known and frozen (G8-C-CI, RISK-023); the only failing job; not counted |

### 5.9 Part 2b: master DEF-200 leg 1 at N-5, Nightly 50746850173 on `master` `543cb520`

Read from the four job logs (jobs API, colour codes stripped, read as data) and the run's `lighthouse-reports` and `capacity-report` artifacts (numbers only). **Identity:** `gh run view 50746850173`: `workflow_dispatch`, branch `master`, head `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (the N-5 squash), created 2026-12-21 06:55:17Z. Jobs: Lighthouse reference run 156594524703, Capacity and latency 156594524649, Sweep 156594524657, Warm the Playwright cache 156594524273: success. "CI feedback time" 156594524567: failure (the known item, below). Per DL-813 (3)(c) a read Nightly on `master` at a qualifying head counts whatever started it: **this is DEF-200 leg 1 at N-5** (the count restarted on the `src` change, DL-910 (b)); master records it.

**Runner: median benchmarkIndex 2493 Wi-Fi** (my script on the 30 reports: 2492.75; range 2,380 to 2,649; **3.9 % from B0 2,594.5**, "comparable") **and 2508 Slow 4G** (3.4 %). **Above the 1,946 floor by 547 points: the leg is read, not unread** (DL-926, DL-781 (i)). It is inside the 10 % window as well (2,335 to 2,854). All 60 reports carry the same 360 x 800 emulation, simulated throttling, CPU slowdown 4; 0 of the 60 runs is individually under 1,946.

**NFR-009 key screens, Wi-Fi, median of 5, every run given, against the absolute lines (LCP 2,000 ms, TBT 200 ms; prd.md:313; DL-930):**

| Key screen | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median | Against the lines |
|------------|---------------------|-----------:|---------------------|-----------:|-------------------|
| Queue (Admin) | 324 / 300 / 316 / 299 / 340 | 316 | 40 / 25 / 12 / 48 / 8 | **25** | Under both |
| Assign | 304 / 295 / 310 / 299 / 331 | 304 | 1 / 34 / 5 / 0 / 18 | **5** | Under both |
| Customers master | 292 / 291 / 292 / 292 / 292 | 292 | 188 / 114 / 81 / 185 / 170 | **170** | Under both; **30 ms under the 200 ms line** |
| Engineer's 500-part page `Q-2099-0001` | 206 / 198 / 198 / 253 / 211 | 206 | 151 / 82 / 56 / 103 / 33 | **82** | Under both |
| **Cost view `Q-2099-0002/costs/1.1.1` (DEF-200)** | 292 / 292 / 292 / 327 / 325 | 292 | **144 / 76 / 100 / 82 / 97** | **97** | Under both |
| About | 205 / 208 / 203 / 199 / 222 | 205 | 0 / 0 / 0 / 33 / 0 | 0 | Under both |

**No median is over a line (LCP at most 316 ms against 2,000; TBT at most 170 ms against 200).** So nothing comes to master under DL-930's "a median over a line" term from this leg. **Two readings to put before master, neither over a line:** (a) the **customers master reads 170 ms median TBT, over the 150 ms watch line the DEF-200 rule uses for the cost view (DL-813 (3)(b)) and with two single runs at 188 and 185 ms**; it is not the DEF-200 page, no code of it changed in this range, and it read 56 ms at the N-double-prime reading I hold; its single runs here (81 to 188 ms) are the widest spread of the key screens, which points to the host, and it is the key screen closest to the line in this run. (b) The Engineer's 500-part page reads 82 ms (one run at 151), up from 25 ms at N-double-prime and 38 ms in the measurement run of this head; no code of it changed in this range, and its CLS is the known 0.0107. **No single Wi-Fi run on any key screen reaches 200 ms** (the worst is 188, customers).

**The DEF-200 count (cost-view line, median of 5 on Wi-Fi at most 200 ms; a median over 150 ms or a single run over 200 ms is a watch note, not a fail).** **Leg 1 at N-5: median TBT 97 ms** (runs 76 / 82 / 97 / 100 / 144): **a pass, 103 ms under the limit and 53 ms under the watch line; the worst run is 144 ms, so no single run is over 200 and none is over 150.** LCP 292 ms. Count at N-5: **1 of 2 legs read, 1 pass, 0 misses**; leg 2 (Nightly 50749033467, dispatched) is pending. For context, the cost view read 76 ms at `eeec4222` (the leg-1 reading there, which stopped counting when `eeec4222` was unfrozen), 71 ms in the measurement run of this head (index 2837), and 97 ms here (2493); the code of the cost view did not change in the range, so the 71 to 97 ms spread is the runner and the runs (this leg's own runs span 76 to 144 ms). Slow 4G (report only): cost view TBT 74 (one run at 201 ms; not graded), LCP 953.

**CLS:** 0 on every page except the Engineer's page, 0.0107 on all five runs (known, unchanged).

**NFR-010 and NFR-011 (Capacity and latency, job 156594524649): success, every judged line `pass`, 0 errors.** Host: **Intel Xeon Platinum 8573C x 4** (a host class different from the 203 ms Xeon and the 463 ms EPYC 7763 of earlier reads). p95 ms (line 500), 25 users: queue 11, tree 43, part form 8, cost details 41, part save 16; costs review (extra) 66. **While a 500-part export runs: queue 187, tree 387, part form 115, cost details 241** (13 exports, 2,279 ms median). The AC-4 tree line is **387 ms, 77 % of the 500 ms line**: between the 203 ms (a Xeon) of the measurement run and the 463 ms (EPYC 7763) of earlier reads, the line following the host (PRF-N4-08). NFR-011 (500 customers x 50 rates): customers list p95 77, one customer 129. 50 users (reported): tree 72, cost details 80, costs review 234. Own-password change p95 99 ms (reported against 1,000). No server file changed in the range.

**Sweep (job 156594524657): success, 165 passed, 0 failed, 0 flaky, 0 skipped.** **"CI feedback time" (job 156594524567): the known failure**: p95 30 m 19 s, median 27 m 44 s over 9 runs, exit code 1, the same as the measurement run's; the only failing job (G8-C-CI, frozen).

### 5.10 Part 2c: Stage 11b on the master push run 50742183282 at `543cb520`

Read from the job log of **"Stages 1 to 11b", job 156579730519** (`push`, branch `master`, head `543cb5209a25ce718ec5084fb7ce2b02a56b6368`, attempt 1, success, 06:21:04Z to 06:29:39Z; jobs API, colour codes stripped, read as data), lines of the Stage 11b output. **The head is the N-5 squash itself, so this is the figure of record on master** (the PR run read the merge ref `d7934c6f`, whose tree equals the head's).

| Route | gzip B | Limit | Headroom | PR run 50737573162 | Change |
|-------|-------:|------:|---------:|-------------------:|-------:|
| **`/estimates/[code]`** | **196,965** | 200,000 (DL-613: **197,000**, not raised) | 3,035 (**35 B under 197,000**) | 196,965 | **0** |
| `/estimates/[code]/costs/[slNo]` | 169,042 | 200,000 | 30,958 | 169,042 | 0 |
| `/estimates/[code]/export` | 170,611 | 200,000 | 29,389 | 170,611 | 0 |
| `/config/fields` | 178,348 | 200,000 | 21,652 | 178,348 | 0 |
| `/config/fields/[id]/formula` | 172,410 | 200,000 | 27,590 | 172,410 | 0 |
| `/config/fields/new` | 172,873 | 200,000 | 27,127 | 172,873 | 0 |

**Result: the log ends "JS budget: all 24 rows are within their limit (default 200,000 bytes gzip)"; 22 PASS rows with a figure, plus `/` (redirects to /queue) and `/design-system` (404 in production), both "not measured" as required.** The six figures above equal the PR run's to the byte, which confirms the PR run's figures for the merged head (my expectation in 5.10 of the earlier version was met; the expectation is now a reading). Nearest to the 200,000 B default among the other routes: `/queue` 195,741 (headroom 4,259) and `/masters/materials` 192,914 (7,086); neither is in this range. **RISK-060 and PRF-N5-01 stand: 35 B of room on `/estimates/[code]` under 197,000, not raised.** The same job also ran `prisma generate`, `next build`, lint, type-check and the unit and integration tests before Stage 11b, all green (the job is "success").

**The second job in the run, "Stages 1 to 11", job 156591640105** (06:48:52Z to 06:49:00Z, 8 s, attempt 1, success): **it is the CI roll-up gate and measures nothing of performance.** It reads `RESULT_VERIFY` and `RESULT_E2E` (both `success`), prints "VERIFY: success / E2E: success", then runs `ci-run-summary.ts` to write the "CI run time (AQP-243)" table. It started after the five E2E shards finished (06:48:52Z), which is why it carries the name of the whole path. It builds nothing and has no Stage 11b. Its figures: **path 27 m 53 s** (queue wait excluded; a few seconds short of the NFR-009 figure by its own note), "Stages 1 to 11b" 8 m 35 s, E2E shards 18 m 43 s, 21 m 00 s, 23 m 39 s, 25 m 50 s and 27 m 37 s (slowest shard 5: set-up 1 m 18 s, tests 26 m 14 s, ending 19 m 05 s after Stages 1 to 11b), node_modules cache hit in every job. **This is the same CI-feedback-time item as before (PRF-N5-05): the path is 27 m 53 s against the 10 m target, the known G8-C-CI failure, and it is the push run, not a PR run (the PR run read 760 s, PRF-N5-05).**

### 5.11 Part 2d: the candidate DEF-200 leg 2, scheduled Nightly 50749545261 on `master` `543cb520`

Read as for leg 1, from the four job logs (jobs API, colour codes stripped, read as data) and the `lighthouse-reports` and `capacity-report` artifacts (numbers only). **Identity:** `gh run view 50749545261`: event **`schedule`**, branch `master`, head `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (the N-5 squash, the same head as leg 1), attempt 1, created 2026-12-21 07:14:46Z. Jobs: Lighthouse reference run 156603200926, Capacity and latency 156603200824, Sweep 156603201117, Warm the Playwright cache: success; "CI feedback time" 156603200550: failure (the known item). **Whether a scheduled run counts as leg 2 was master's question under DL-806; **DL-932 rules that it does (5.13)**; I report the reading and do not rule.** The dispatched run 50749033467 was cancelled by the concurrency group (the orchestrator's word); I did not read it.

**Runner: median benchmarkIndex 2928 Wi-Fi** (my script on the 30 reports: 2927.75; range 2,833 to 2,991; **+12.8 % from B0 2,594.5**, "comparable" by the log) **and 2950 Slow 4G** (+13.7 %). **Above the 1,946 floor by 982 points: the leg is read, not unread** (DL-926, DL-781 (i)). It is **outside the 10 % window on the fast side** (window 2,335 to 2,854); the window and DL-719 (3)'s fast-side exception govern the gated Lead-page terms, which this run does not read (no Lead fixtures are in the Nightly's pages); a DEF-200 leg uses the floor only. A fast runner makes a TBT reading lower than a mid-band one, so it favours the pass, which is stated here, not argued: leg 1 (2493, in the window) read 97 ms and this leg reads 116 ms, so the faster host did not read lower on the cost view. 0 of the 60 reports is individually under 1,946.

**NFR-009 key screens, Wi-Fi, median of 5, every run given, against the absolute lines (LCP 2,000 ms, TBT 200 ms; DL-930):**

| Key screen | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median | Against the lines |
|------------|---------------------|-----------:|---------------------|-----------:|-------------------|
| Queue (Admin) | 311 / 294 / 293 / 311 / 310 | 310 | 3 / 5 / 5 / 6 / 2 | **5** | Under both |
| Assign | 292 / 292 / 296 / 293 / 299 | 293 | 0 / 0 / 0 / 0 / 9 | **0** | Under both |
| Customers master | 291 / 290 / 290 / 291 / 290 | 290 | 17 / 27 / 35 / 65 / 111 | **35** | Under both (170 ms in leg 1) |
| Engineer's 500-part page `Q-2099-0001` | 208 / 207 / 195 / 196 / 197 | 197 | 40 / 21 / 19 / 38 / 19 | **21** | Under both |
| **Cost view `Q-2099-0002/costs/1.1.1` (DEF-200)** | 291 / 312 / 290 / 317 / 291 | 291 | **123 / 59 / 117 / 94 / 116** | **116** | Under both |
| About | 199 / 197 / 196 / 202 / 192 | 197 | 0 / 18 / 53 / 0 / 0 | 0 | Under both |

**No median is over a line (LCP at most 310 ms against 2,000; TBT at most 116 ms against 200), and no single run on any key screen reaches 150 ms** (the worst is 123, the cost view). The customers master that read 170 ms in leg 1 reads 35 ms here, which supports reading its leg-1 figure as the host and not the code (no code changed between the two runs: same head).

**The DEF-200 count, with leg 2 as DL-932 rules it.** **Leg 2: cost-view median TBT 116 ms** (runs 59 / 94 / 116 / 117 / 123): **a pass, 84 ms under the limit and 34 ms under the watch line; the worst run is 123 ms, so no single run is over 150 or 200.** LCP 291 ms. **Tally: leg 1 97 ms (pass), leg 2 116 ms (pass), 2 of 2 legs read, 0 misses, 0 watch notes** at head `543cb520`, **DL-932 rules that a scheduled Nightly counts, so the count can close**, and leg 1 (a `workflow_dispatch` on master at the same head) stands. The two medians differ by 19 ms and the same spread appears inside each leg's five runs (76 to 144 and 59 to 123), so I read it as run-to-run variation. Slow 4G (report only): cost view TBT 47, LCP 974; customers 38 / 1,100; no Slow 4G run on either page is over 81 ms.

**CLS:** 0 on every page except the Engineer's page, 0.0107 on all five runs (known, unchanged).

**NFR-010 and NFR-011 (Capacity and latency, job 156603200824): success, every judged line `pass`, 0 errors, on the same host class as leg 1 (Intel Xeon Platinum 8573C x 4, 15.6 GB).** p95 ms (line 500), 25 users: queue 11, tree 40, part form 8, cost details 38, part save 16; costs review (extra) 58. **While a 500-part export runs: queue 182, tree 430, part form 113, cost details 215** (12 exports, 2,312 ms median). **The AC-4 tree line is 430 ms, 86 % of the 500 ms line (leg 1: 387 ms, 77 %), on the same host class**: the two readings differ by 43 ms on one host class, so the line has a spread of that order on it and **stays the watch item of PRF-N2-03 and PRF-N4-08 (the 463 ms EPYC reading is the one nearest the line)**; no server file changed in the range. NFR-011 (500 customers x 50 rates): customers list p95 88, one customer 169. 50 users (reported): tree 76, cost details 88, costs review 234. Own-password change p95 120 ms (reported against 1,000).

**Sweep (job 156603201117): success, 165 passed, 0 failed.** **"CI feedback time" (job 156603200550): the known failure**, p95 30 m 19 s, median 27 m 44 s over 9 runs, exit code 1 (the same line as leg 1; the only failing job, G8-C-CI, frozen).

**Context the orchestrator gave, now ruled (5.13):** the 500-row Prepared page TBT (PRF-N5-06) is accepted under KG-10 (DL-930 A), and **DL-932 froze N-5 and made PRF-N5-06 a Minor watch under PRF-G8-05 and KG-10; DL-934 keeps PRF-G8-05 Minor. This changes the status of PRF-N5-06 from "goes to master" to "Minor watch", not the reading** (514 ms stays the reading); the finding stays in the report as an accepted known limit, and RISK-060 (35 B) and the AC-4 line stay as watch items.

### 5.12 Part 3: the PRF-N5 trace of the 500-row Prepared load (information for the delivery lead; DL-931)

**This section is information only. It is not a fourth PRF-N4-06 reading; it closes nothing and reopens nothing (master's terms, DL-931).** Read from the four job logs (jobs API, colour codes stripped, read as data), the `lighthouse-reports` artifact (reports, `trace.json.gz`, `devtoolslog.json.gz` and the copied build files, read by scripts that print figures, chunk names and module names only; no trace or log content is copied into this file, and the session cookie that the logs hold was never printed) and the manifest copied with the trace. Nothing was opened in a browser; nothing was built or dispatched. **Download note:** my first download of the artifact finished with 229 files; a second copy I started by mistake while it ran stopped at "file exists" and changed nothing.

**Identity:** **Nightly run 50752521254**, `workflow_dispatch`, branch `measure/prf-n5-trace`, head `067b5822828482cee371f2850427a12ae415a6d9`, attempt 1, created 2026-12-21 07:35:24Z (dispatched once). `git diff 543cb520 067b5822`: three files, +139/-1: `lighthouserc.cjs`, `scripts/lighthouse-trace-config.mjs` (new) and `scripts/seed-lighthouse-data.ts`. **No file under `src/`**, so the app code is the N-5 code. The branch measures the Admin's review of two new 500-part estimates, `Q-2097-0007` (Draft) and `Q-2097-0008` (Prepared, calculated through the portal), and keeps the trace of every run of them; the Wi-Fi step uses Lighthouse's default categories, and the Slow 4G step adds the V8 sampling profiler (so its figures are inflated, as master said). Jobs: Lighthouse reference run 156612469029, Capacity 156612468902, Sweep 156612468907: success; "CI feedback time" 156612469080: failure (the known item).

**T4 validity: VALID.** Every one of the 80 reports (8 pages x 5 runs x 2 profiles) carries the largest-contentful-paint and total-blocking-time audits with a value and no `runtimeError`; the config loaded (the `prf-trace-dump` audit is in all 80 reports with no error); there are **5 `trace.json.gz` plus 5 `devtoolslog.json.gz` per traced page and profile** (Draft and Prepared, Wi-Fi and Slow 4G: 20 trace files, 783 KB to 907 KB each); the route's client reference manifest, BUILD_ID and the 25 chunks the page loaded were copied (0 not copied). The runner is **benchmarkIndex 2515 on Wi-Fi (+3.1 % from B0) and 2492 on Slow 4G (+4.0 %)**, in the window and above the 1,946 floor. The sweep passed 165; capacity is green on an AMD EPYC 9V74 x4 host (AC-4 tree line p95 389 ms, 78 % of 500 ms; every judged line passes, 0 errors).

**T3: the Wi-Fi TBT of this run (median of 5, every run given; not a PRF-N4-06 reading, new fixtures):**

| Page | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median |
|------|---------------------|-----------:|---------------------|-----------:|
| Draft, 500 rows (`Q-2097-0007`) | 391 / 389 / 371 / 372 / 372 | 372 | 399 / 436 / 454 / 373 / 410 | **410** |
| **Prepared, 500 rows (`Q-2097-0008`)** | 412 / 412 / 412 / 428 / 498 | 412 | 688 / 627 / 584 / 643 / 629 | **629** |

**Prepared reads 219 ms more than Draft (+53.4 %), on the same host and the same tree.** Both are over the 200 ms line (accepted under KG-10, DL-930 A). Slow 4G (profiler on, report only, inflated): Draft 439, Prepared 722. The other pages in the run read as before (customers master 143, the cost view 100, the Engineer's 500-part page 60, the queue 15, assign 1, about 0 ms; CLS 0 except the Engineer's 0.0107); the cost view's 100 ms is **not** a DEF-200 leg (a measurement branch never is, DL-910 (7)(v)).

**How to read the numbers.** The Lighthouse report shows its long tasks and TBT after the simulated CPU slowdown of 4. The trace is the real, unthrottled run: the Prepared page's one big task is **114 ms in the trace and 462 ms in the report**, and the Draft's is 83 ms and 344 ms. So **trace ms x 4 is about the figure in the report** (my own estimate of TBT from the trace tasks, with the same factor, gives 837 to 903 ms for Prepared and 480 to 592 for Draft, about 1.3 times the report's value, with the same ratio of 1.5 to 1.7: an estimate, good enough for shares and not for absolute values). All "ms" below are trace ms of main-thread work inside the tasks that block (a task over 12.5 ms in the trace, which is over 50 ms in the report).

**What the Prepared page's blocking work is made of.** Two sources, both from the five runs of each page (medians). **(A) Browser events, Wi-Fi traces, no profiler** (Prepared 301 ms in the blocking tasks, Draft 204 ms):

| Part of the blocking work | Draft (ms) | Prepared (ms) | Change | Prepared share |
|---------------------------|-----------:|--------------:|-------:|---------------:|
| Script run, all React and component code (`FunctionCall`, in the react-dom chunk) | 62 | 64 | +2 | 21 % |
| **Compile of the page's own inline scripts (the server-component data the HTML carries)** | 42 | 60 | **+18** | 20 % |
| HTML parse | 32 | 36 | +4 | 12 % |
| End of document load (`BodyLoadingFinished`; 27 ms in Draft too, but it ends before the first paint there and after it in Prepared, so only Prepared's is in the TBT window) | 0 | 33 | +33 | 11 % |
| Style recalculation | 15 | 23 | +8 | 8 % |
| Layout | 5 | 23 | **+18** | 8 % |
| Microtasks and `v8.run` | 25 | 31 | +6 | 10 % |

The **document itself is bigger**: the HTML response is **3,576,544 B decoded (154,253 B on the wire) for Draft and 4,916,495 B (236,509 B) for Prepared: +1.34 MB (+37 %) decoded and +82 KB (+53 %) on the wire**, and the main-document `ParseHTML` reads 81 ms in the largest block for Draft and 112 ms for Prepared. Prepared also makes **one style recalculation of 3,472 elements (14 ms) and one layout of 8,136 objects (21 ms)**; the largest in Draft are 849 elements and 302 objects. **(B) The sampling profiler, Slow 4G traces** (Draft 225 ms, Prepared 347 ms of samples inside the blocking tasks; inflated by the profiler, so read the shares, not the milliseconds):

| What had the time (innermost application code on the stack, else what ran) | Draft (ms, %) | **Prepared (ms, %)** | Change |
|-----------------------------------------------------------------------------|--------------:|---------------------:|-------:|
| **Browser work with no script on the stack** (parse HTML, style, layout, paint) | 106 (47 %) | **210 (60.5 %)** | **+104** |
| React runtime (react-dom: hydration, reconciliation of the rows) | 49 (22 %) | 54 (15.5 %) | +5 |
| **(1) The editor chunk(s)** (tree editor and workspace: `3j-3n7r1_zvmx`, `39-_k7oinxdds`, `0ffg87ypm-18n`, loader `0dfevkz74m53r`) | 26 (12 %) | **27 (7.9 %)** | +1 |
| The app shell (`0_key85xea1a6`: sticky bar offsets, menu) | 20 (9 %) | 19 (5.6 %) | -1 |
| Other shared library chunks | 10 (4.5 %) | 11 (3.2 %) | +1 |
| Other native and DOM calls | 6 (2.7 %) | 8 (2.4 %) | +2 |
| **(2) tree rows and (3) the row line: one chunk, `0-d-nc_py5-d2`** (`review-tree-row.tsx` and `review-row-line.tsx`; the trace does not split the two) | 4 (1.9 %) | **4 (1.3 %)** | 0 |
| Bundler runtime | 2 (0.7 %) | 1 (0.4 %) | -1 |

**Attribution to the three things the delivery lead named, for the Prepared page:** (1) **the editor chunk: about 27 ms, 8 %**; (2) and (3) **the tree rows and the row line together: about 4 ms, 1.3 %** (the work React does on behalf of the 500 rows is in the 54 ms of the react-dom line, which the profile cannot split by component, and the Wi-Fi events show the whole of the script run is 64 ms, 21 %, and only 2 ms more than Draft). **The two largest parts are not JavaScript of those components: browser work on a bigger document (60 %; +104 ms of the +122 ms rise from Draft to Prepared, 85 %) and the compile and parse of the data the page carries.** The one big task of the report (the react-dom chunk, `257mghfoz`, 344 ms Draft and 462 ms Prepared in the report) is the hydration task; that chunk is the framework, it is not in the route's manifest, and everything the app's components do runs under it. One more: the **app shell's sticky-offset code** (`querySelectorAll('[data-sticky-bar]')` followed by `getBoundingClientRect`, run in an effect) shows 15 ms in one function and 17 ms in `querySelectorAll` in a Prepared profile: reading layout while the page is dirty forces the layout there; it is the same 19 to 20 ms on both pages, so it is not what separates them.

**Is code from #1178 or #1180 on that path? Yes, the files are on it; their cost is small and the same on both pages.** #1178 changed `review-row-line.tsx`, `review-tree-row.tsx`, `figure-tiles.tsx`, the cost-details files and `globals.css` (the page max width); #1180 changed `review-tree-row.tsx`, `build-table.tsx`, `cost-working.ts` and the export and cost-details texts. `review-row-line.tsx` and `review-tree-row.tsx` are client components in the chunk `0-d-nc_py5-d2` (4 ms, 1.3 %); `build-table.tsx` and `figure-tiles.tsx` have no `use client` and add to the HTML the server sends, not to the script. **Draft carries the same two PRs' code and reads 410 ms, so those files do not explain the 219 ms between the two pages; and the trace cannot say what the page read before #1178** (there is no trace of an older head; the interpolation in 5.6, which put the rise at or before N-quadruple-prime, stays an estimate, not tested). The one thing those PRs plausibly add is bytes: a word where a bare dash was; against a page that grew by 1.34 MB I estimate the text changes to be a few percent of the growth at most (I cannot see the body, so this is an estimate, not a reading).

**In plain words for the delivery lead.** The 500-row Prepared page is slow to become usable because the browser has to take in a page that is about a third bigger than the Draft one (4.9 MB of HTML against 3.6 MB, after it is unpacked) and then build and lay out several thousand more page elements. About 60 % of the blocking time is the browser's own work on that bigger page, and a further fifth is the browser reading the data the page carries. The code of the editor takes about 8 % and the tree rows and row line together about 1 %, and they take the same on the Draft page, which is also over 200 ms. So the two recent display-text changes (#1178 and #1180) are on the path but are not the cause: the page is heavy because of how much of it is sent and drawn at once, and it was probably heavy before them (that I cannot prove). The trace does not change the finding that the 500-row page is over 200 ms; it says where the time is.

**What a first-update fix would target (estimates from the shares above, for the developer to size; none is measured):**

| # | Target | Evidence | Expected effect on the 500-row page |
|---|--------|----------|--------------------------------------|
| 1 | **Send less of the Prepared-only content in the first response**: the build table's 500 rows (server-only, closed `<details>`) and any per-row figures not needed to draw the first screen, loaded when the panel is opened or paged | +1.34 MB (+37 %) decoded, +82 KB on the wire; ParseHTML +31 ms and inline-script compile +18 ms (Wi-Fi traces); native work +104 ms (Slow 4G profile) | The largest: the +219 ms between Draft and Prepared is mostly this, so Prepared would come down toward Draft's level (about 410 ms in this run); not below 200 ms by itself |
| 2 | **Do not lay out the off-screen rows on the first paint** (`content-visibility: auto` with a size hint on the tree rows, or a window of rows) | One layout of 8,136 objects (21 ms) and one style recalculation of 3,472 elements (14 ms) that Draft never makes | About 35 ms trace, about 10 % of the Prepared blocking work (x 4 in the report, so up to roughly 140 ms of TBT; an estimate) |
| 3 | **Send each row's data once** (Next.js carries each client component's data in the HTML and again in an inline data script, so a row may be sent twice; 3.6 MB for 500 rows is about 7 KB a row on Draft too; that the rows are duplicated is my inference, to be confirmed on the HTML by the developer) | Inline-script compile 42 ms (Draft) and 60 ms (Prepared); ParseHTML 32 and 36 ms | This is what could take Draft itself toward 200 ms; the saving depends on how much of the 7 KB is duplicated, which only the HTML would show (a measurement for the developer, on the build, not by me) |
| 4 | Read the sticky-bar heights without forcing a layout (observe the bars; do not read their size inside the effect) | 15 ms in one function and 17 ms in `querySelectorAll` (profile), 19 to 20 ms on both pages | Small, about 6 %, and the same on every page: cheap, but not the cause |

What I would not target: the editor chunk and the row chunk (together about 9 % and equal on both pages), and the CSS of #1182 (no cost seen, 5.7).

**Limits of this reading.** One trace page pair, five runs each, one host class (the runner is in the window); the profiler is on in the Slow 4G traces only, so the shares of (B) carry the profiler's own cost; the trace has no HTML body, so the split of the +1.34 MB between the build table and the per-row figures is not made (the Prepared-only content is the calculated build and the figures, which is inference); my TBT from the trace is an estimate (1.3 times the report); the fixtures `Q-2097-0007` and `-0008` are new, so the 410 and 629 ms are not comparable with 267, 514 and 409 ms of the measurement run, and the 219 ms between the two pages is the figure to use.

### 5.13 Rulings made: nothing pending

The orchestrator has told me the rulings below are made; I have not read the decision-log entries themselves, so they are cited as relayed.

| Item | Ruling | Effect on this report |
|------|--------|-----------------------|
| N-5 freeze; the scheduled Nightly 50749545261 as DEF-200 leg 2 (DL-806) | **DL-932**: N-5 is frozen on the delivery lead's answer A; the scheduled Nightly counts as leg 2 | DEF-200 is **2 of 2 legs read (97 ms and 116 ms), 0 misses, and can close** (5.9, 5.11) |
| PRF-N5-06 (the 500-row Prepared TBT, 514 ms; the residual of PRF-N4-06) | **DL-932**: a **Minor watch under PRF-G8-05 and KG-10** (the delivery lead accepted it, DL-930 A) | The reading stands as written (5.6); the finding stays Minor and is not a gate |
| PRF-G8-05 (the 500-row TBT over 200 ms) and the DL-721 (b) question | **DL-934** records the delivery lead's answer: no estimate above about 250 rows is in use or expected, so **PRF-G8-05 stays Minor** | No change to severity; the trace (5.12) stays information for a later update |

Still open for the record, none of it a ruling I wait for: RISK-060 at 35 B of room (PRF-N5-01), the AC-4 tree line as a watch item, and the first-update options of 5.12.

## 6. What I checked and found sound

| Area | Read | Result |
|------|------|--------|
| Tests added | `tests/**` (about +1.0 K lines) | Unit and integration files, three E2E specs (one new, 427 lines): CI time only (PRF-N5-05) |
| Cost confidentiality (NFR-002) | Read for performance's sake only | The words replace dashes in cells that already held values; no figure moves. Not my area (reviewer-standards) |
| Observability | The diff | No new critical path; nothing to time |

## Findings

| ID | Severity | File:line (`543cb520`) | NFR | Issue | Why (evidence and estimate) | Suggested fix |
|----|----------|------------------------|-----|-------|-----------------------------|---------------|
| **PRF-N5-01** | Minor (watch, with a written trigger; RISK-060; carries PRF-N4-01) | `scripts/lib/js-budget.ts:12,40` (`DEFAULT_LIMIT_BYTES` 200,000; `ROUTE_LIMITS` empty); route `/estimates/[code]` (PR log line 3430) | NFR-009 | `/estimates/[code]` reads **196,965 B gzip, 35 B under DL-613's 197,000 B**, unchanged from `eeec4222`, and the limit is not raised. CI still reads "limit 200,000, headroom 3,035" and would not fail a PR that crossed 197,000. The master push run's line is pending | **CI** (PR run 50737573162). This PR's only file reachable from the route is server-only, so the figure did not move. A change to a first-load module of the route moves it (PRF-N2-01: three class names moved it +1 B); the next PR that adds an import, a string or a class there can pass 197,000 B with no check failing | No code change. Until G8: the orchestrator reads Stage 11b of every PR that touches a file reachable from the route's first load, and a figure above 197,000 B goes to the delivery lead (DL-613 (2)). Read the master run's line when it ends. Product-manager: say whether CI is to enforce 197,000 (PRF-G8-04, still open) |
| PRF-N5-02 | Info (C8; reported, not gated) | `src/app/globals.css:548-564` (the appended block); `scripts/lib/js-budget.ts:69-107` (Stage 11b skips stylesheet links) | NFR-009 | The block is **2,022 B raw, 740 B gzip alone (+446 B in the whole file)**, about **1.6 KB raw and 0.5 KB gzip minified (estimate)**, on every route. **No growth beyond the block by source** (no new class name). **CI does not expose the built stylesheet**: the figure is the diff's, an estimate | **Source** (`git diff`, `gzip -9` of the block and of the whole file before and after). The Lighthouse pages are at 360 px, where the block applies, with the panel closed | **Part 2a: no effect visible at 360 px.** The 1-row and 53-row Prepared pages (which carry the closed panel and the new CSS) read the same as at N-double-prime to the millisecond (TBT 19 and 9 against 21 and 9) on a runner in the window, and the Draft pages (no panel) the same. None. If master wants the real figure: diff `.next/static/css/*.css` of the two builds (a build I may not make). The effect on LCP and TBT is read in the measurement run (section 5) |
| PRF-N5-03 | Info | `fields-table.tsx:126-134`; `formula-editor.tsx:121-127`; `formula-preview.tsx:47-51`; `formula-editor-texts.ts:57`; routes `/config/fields`, `/config/fields/[id]/formula` | NFR-009 | Two client routes moved: `/config/fields` **-28 B**, `/config/fields/[id]/formula` **+13 B**. Headroom 21,652 and 27,590 | **CI** (PR log lines 3426, 3427, against the baseline's 3246, 3247). Explained by the source: a constant added, a dash `span` and its class string removed | None. The three config routes, three files, and Stage 11b agree with the source |
| PRF-N5-04 | Info (estimate; the open panel unmeasured; see PRF-N5-06 for the 500-row load) | `build-table.tsx:63-100`; `globals.css:548-564` | NFR-009, NFR-011 | The build panel's markup grows by about **100 B a row** (roles and labels): at 500 rows about **+50 KB raw HTML and as much in the RSC payload, about +2 to +4 KB gzipped on the wire** (estimate). On a phone, the open panel is block and grid in place of a table; **no run opens the panel** | **Source** and arithmetic. No element is added, so the DOM count of a `current` page is the same (17,519 and 16,515 at 500 rows). The payload is document HTML, not script, so Stage 11b does not see it | None. The measurement run's server response time and element counts (section 5) show the payload and the page; the open panel on a phone at 500 rows is an unmeasured case: a trace would be needed, and I expect it equal or cheaper than the table |
| PRF-N5-05 | Info (CI feedback; frozen to G8; carries PRF-N4-05) | CI wall times (jobs API): run 50737573162, against 50716073517; `tests/e2e/estimate-review-build-phone.spec.ts` (427 lines, new) | CI feedback time | **PR run, like for like (#1182 against #1180):** Stages 1 to 11b **760 s** (05:45:45 to 05:58:25) against **541 s**; slowest E2E shard **27 m 28 s** (shard 4) against **29 m 59 s** (shard 5). The range adds one 427-line E2E spec and 80 lines to two others, plus about 500 lines of unit and integration tests | **CI** (jobs API, `startedAt` to `completedAt`). The longer first job is more tests; the shards are not slower | None: CI feedback work is frozen to G8 (section 9 item 4). Read the Nightly's "CI feedback time" p95 when it runs; note for the post-G8 CI list |
| **PRF-N5-06** | **Minor** (watch; ruled a Minor watch under PRF-G8-05 and KG-10 by DL-932, PRF-G8-05 kept Minor by DL-934; carries PRF-N4-06) | Lead's review page at 500 rows (`Q-2097-0007` to `-0009`); measurement Nightly 50742698156, job 156581392251, Wi-Fi | NFR-011, NFR-009 | **The third reading does not close the residual.** Runner **in the window** (benchmarkIndex **2837**, +9.3 %). Median TBT Draft **267** / **Prepared 514** / Approved **409** ms against N-double-prime **329 / 344 / 323**: **-18.8 % / +49.4 % / +26.6 %**. DL-926 (7)(a): in the window, Prepared at most **378 ms** closes; **514 is 136 ms over**, so it comes to master the same day | **CI** (the artifact's reports and the job log table agree). The five Prepared runs read 514 / 480 / 427 / 601 / 534: **the lowest (427) is above N-double-prime's highest (409)**. Element counts equal the N-quadruple-prime pages (17,519 / 16,515). LCP is flat (-1.2 % on Prepared). **The control is mixed**: the Engineer's untouched 500-part page reads 38 ms against 25 (+52 %, absolute +13 ms), the cost view 71 against 76, customers 23 against 48, queue 3 and assign 0. **Two things the source cannot say:** whether the +49 % is a code cost or the host (a +52 % on the one like-for-like untouched 500-part page points to the host), and **which merge it came from**. Master's own fit through the two N-quadruple-prime readings (2015 and 3789) predicted **+48 %** at this index (DL-926 (7)(a)), and my two-point interpolation gives about 513 ms: **514 sits on that line**, so #1182 adds nothing visible for Prepared (Approved is 8.6 % above its line, Draft 25 % below). If real, the rise was already there at N-quadruple-prime (#1178 or #1180); no run isolates #1178, which was never measured | Master rules (it comes to master today): either the runner/host explains it (the Engineer's page moved with it, three readings at the same index span 344 to 514, N-double-prime's own five runs spanned 22 %) or it is a real cost. **No code change is recommended on this evidence.** If master wants it closed: a trace of the 500-row Prepared load, or a reading of N-double-prime's tree (`9b230d3b`) and of #1178 alone on the same runner class, each a new clearance (DL-855). PRF-G8-05 (the 500-row TBT over 200 ms in every state) stands as a known limit |

## Issues for other roles

| To | Issue |
|----|-------|
| master | (0) **Part 2a (ruled since: DL-932, DL-934, 5.13):** record PRF-D-02 and G8-C-DEF145CLS as MET at N-5 (5.4, 5.5); the third PRF-N4-06 reading is in the window and reads Prepared 514 ms, over the 378 ms closing line (DL-926 (7)(a)); it does not close (5.6), and is now a Minor watch. (1) RISK-060 still reads **35 B** of room on `/estimates/[code]` (196,965 B); the limit is not raised (PRF-N5-01). (2) C8: the built stylesheet is not exposed by CI; the CSS figure is the diff's, an estimate (PRF-N5-02). If a build-level figure is wanted, it needs someone who may build. (3) The master push run 50742183282 has been read since (5.10): Stage 11b is 196,965 / 169,042 / 170,611 and 178,348 / 172,410 on the two config routes, equal to the PR run's |
| orchestrator | **Nothing is pending from me (5.13: DL-932 and DL-934 rule on the freeze, DEF-200 leg 2 and PRF-N5-06).** **Part 3, the trace run, is read (5.12).** **Part 2b is read (5.9).** **Part 2c (Stage 11b of the master push run) is read (5.10).** My downloads are in the session temporary folder (the PR run's job logs, four job logs and two artifacts of the measurement run, and a small estimate folder; CI output only; nothing was opened in a browser) |
| master | DEF-200 leg 1 at N-5 reads 97 ms (a pass, 1 of 2); no key-screen median is over 200 ms or 2,000 ms (section 5.9). For your information only: the customers master reads 170 ms median TBT (30 ms under the line, over the 150 ms watch line, runs 81 to 188 ms), on a runner at benchmarkIndex 2493; no code of it changed in this range |
| product-manager | PRD NFR-009 row: record 197,000 B (DL-613) for `/estimates/[code]` and say whether CI is to enforce it (PRF-G8-04, still open); and whether a CSS budget is wanted (none is set, PRF-N5-02) |

## Hand-off
- Status: COMPLETE for parts 1, 2a, 2b, 2c, 2d and 3 (the trace, information only) (candidate DEF-200 leg 2, scheduled Nightly 50749545261) (source, Stage 11b of the PR run and of the master push run 50742183282, the CSS per DL-926 C8, the measurement Nightly 50742698156 and master DEF-200 leg 1, Nightly 50746850173). **Nothing pending** (the rulings are made, DL-932 and DL-934, section 5.13)
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 2 (PRF-N5-01, PRF-N5-06), Info 4 (PRF-N5-02 to PRF-N5-05)
- Figures of record: head **`543cb5209a25ce718ec5084fb7ce2b02a56b6368`** (tree equal to the PR head's). Stage 11b on PR run 50737573162, job 156565490869: `/estimates/[code]` **196,965 B** (35 B under 197,000, 0 B from `eeec4222`); `/costs/[slNo]` **169,042 B** (0); `/export` **170,611 B** (0); `/config/fields` 178,348 (-28); `/config/fields/[id]/formula` 172,410 (+13). **CSS (C8):** the block **2,022 B raw, 740 B gzip alone (+446 B in the file); about 1.6 KB raw and 0.5 KB gzip minified (estimate)**; no growth beyond the block by source; built stylesheet not exposed by CI. Master push run 50742183282: `in_progress`, not read **Measurement Nightly 50742698156 (`measure/prf-n5-lead` `f44c1c92`, parent `543cb520`): benchmarkIndex 2837 Wi-Fi (+9.3 %, in the window), 2800 Slow 4G; PRF-D-02 MET (Prepared 1 row 288 / 19, 53 rows 305 / 9); G8-C-DEF145CLS MET; 500-row TBT 267 / 514 / 409 ms: Prepared over the 378 ms line, PRF-N4-06 does not close (PRF-N5-06, to master).**
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-eeec4222-n5/performance.md` (this file; not committed)
- Jira / GitHub updates: none made (read-only `gh run view`, `gh run list`, the jobs API, `gh run download` of two artifacts; `git fetch` of master and of the measurement branch)
- Open questions: none new
- Risks raised: RISK-060 still reads 35 B of room (PRF-N5-01); no new risk; PRF-N5-06 (the 500-row Prepared TBT) is a Minor watch under PRF-G8-05 and KG-10 (DL-932; DL-934 keeps PRF-G8-05 Minor)
- Tooling gaps: no browser, build or trace by rule, so the built CSS, the markup growth and the open-panel cost on a phone are estimates from source; the master run's Stage 11b had no log yet; the 500-row TBT cannot be attributed to code or host without a trace or another reading
- Recommended next agent: none from this review; DL-932 and DL-934 have ruled on the freeze, DEF-200 leg 2 and PRF-N5-06, and nothing further is pending from me
