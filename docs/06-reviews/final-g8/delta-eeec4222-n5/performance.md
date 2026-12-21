# Delta Review — Performance — N-quadruple-prime `eeec4222` to N-5 `543cb520` (PR #1182, AQP-643): source, Stage 11b and CSS read (part 1)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review type | Small delta review of the final-review phase (CLAUDE.md section 9 item 3). Baseline: `docs/06-reviews/final-g8/delta-2370748e-n4/performance.md` (`eeec4222`). Terms: DL-613, DL-926 (C8 binds this review), DL-925; RISK-060 |
| Range | `master` `eeec42227edc1f6bdac8bb743e5398bdab1b66f6` to **`543cb5209a25ce718ec5084fb7ce2b02a56b6368`**, one commit: the squash of #1182 (AQP-643, "Phone build table as cards, and Not available on the Admin formula preview (O-1, Amendments 6 and 7)"). `git rev-parse` of the PR head `e0110f91^{tree}` and of `543cb520^{tree}` is the same object (`e3078c55`), and `master` has no commit between `eeec4222` and `543cb520`, so the PR's run tested what was merged |
| Size | 18 files, +1,032 / -63. **Eight files under `src/`**: `globals.css` (+17 lines, one appended block), `build-table.tsx`, `fields-table.tsx`, `formula-editor.tsx`, `formula-editor-texts.ts`, `formula-preview.tsx`, `formula-editor-client.ts` (a comment), `formula-preview.ts`. The other ten are tests (three E2E specs, one new at 427 lines; unit and integration). Nothing under `src/server`, `src/app` (other than the CSS), `prisma/`, `scripts/`, `.github/`, `package*.json` or `lighthouserc.cjs` |
| Runs read | **PR run of record CI 50737573162** (`pull_request`, branch `fix/AQP-643-phone-table`, head `e0110f9124cf5de32f278f6c6fc9742ee53e1b7a`, `success`, 7 jobs): Stage 11b is job **156565490869**, log lines 3430 to 3432, 3426 to 3428 and 3444. It built the merge ref `d7934c6f` (the head into `eeec4222`; the head was cut from `eeec4222` and master did not move, so its tree is the head's: an inference, the merge ref is GitHub's and I did not fetch it). Baseline: master push CI 50720900733 at `eeec4222`, job 156512670102, log lines 3250 to 3252 and 3246 to 3248. **Master push CI 50742183282 at `543cb520`: `in_progress` when I read it, so its Stage 11b has no reading yet. Pending.** Nightly legs: not run yet |
| Method | Read-only. `git diff`, `git show`, `git grep`, `git rev-parse` on the refs; `gh run view` and the artifacts API. The PR run's Stage 11b log was already in the session temporary folder (I read it as data, colour codes stripped, 24 PASS lines compared to the baseline run's 24 by `diff`). No browser, build, server, Lighthouse, test run or `npm`. A `gzip -9` of the appended CSS block, of its minified form and of the whole `globals.css` before and after, for the CSS figures (source, not the built file: labelled as estimates) |
| Date | 2026-12-21 |
| Jira | AQP-1 (AQP-643) |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. **Stage 11b reads `/estimates/[code]` 196,965 B: 0 B from `eeec4222`, 35 B under DL-613's 197,000 B, which is not raised.** `/estimates/[code]/costs/[slNo]` 169,042 B and `/estimates/[code]/export` 170,611 B are both unchanged (0 B). Of all 24 rows only the two config routes moved: `/config/fields` **-28 B** (178,348) and `/config/fields/[id]/formula` **+13 B** (172,410), each with more than 21,000 B of headroom. **C8 (CSS, which Stage 11b does not count):** the appended `globals.css` block is **2,022 B raw, 740 B gzip alone (+446 B gzip in the whole file, estimate)**, about **1.6 KB raw and 0.5 KB gzip minified (estimate)**; **no new class name is in the diff, so I find no growth beyond the block (by source; CI does not expose the built stylesheet).** One Minor stays open (PRF-N5-01, the 35 B watch). **Pending, not read:** master push run 50742183282's Stage 11b, the measurement run `measure/prf-n5-lead` (the third PRF-N4-06 reading), the two DEF-200 legs, the Nightly NFR-009 to NFR-011 legs |

## Count by severity

| Severity | Count | IDs |
|----------|------:|-----|
| Blocker | 0 | |
| Critical | 0 | |
| Major | 0 | |
| Minor | 1 | PRF-N5-01 |
| Info | 4 | PRF-N5-02, PRF-N5-03, PRF-N5-04, PRF-N5-05 |

PRF-N5-01 carries PRF-N4-01 (and PRF-N3-01, PRF-N2-01). PRF-N5-05 carries PRF-N4-05. **PRF-N4-06 (the 500-row Prepared TBT residual) and PRF-N4-07 (the bands) are not closed by this part**: they are read in the measurement run (section 5). PRF-N4-08 (the AC-4 tree line follows the capacity host) and PRF-N2-08 (the tree-width drag, waived by DL-907) carry unchanged: no resize, width, tree or capacity file is in the range. PRF-F-04 (#575) and PRF-G8-02 to PRF-G8-05 stand as written.

## NFR impact

| NFR | Risk from the delta | Findings |
|-----|---------------------|----------|
| NFR-009 first-load JavaScript (200,000 B gzip; `/estimates/[code]` 197,000 B by DL-613 and RISK-060) | **Low, still tight on one route.** `/estimates/[code]` **196,965 B** (0 B, 35 B under 197,000, 3,035 B under CI's 200,000). `/costs/[slNo]` 169,042 (0), `/export` 170,611 (0). `/config/fields` 178,348 (-28; 21,652 headroom), `/config/fields/[id]/formula` 172,410 (+13; 27,590 headroom), `/config/fields/new` 172,873 (0). The other 18 rows are equal to the byte. All 24 PASS. **Master push run: pending** | PRF-N5-01, PRF-N5-03 |
| NFR-009 CSS (no budget set; DL-926 C8: reported, not gated) | **Low.** One appended block, 2,022 B raw, about 0.5 KB gzip minified (estimate), on every route; no new utility class. Render-blocking, and loaded by all 15 Lighthouse pages | PRF-N5-02 |
| NFR-009 LCP 2,000 ms / TBT 200 ms | **Low, expected neutral; not measured.** The Lighthouse pages load at 360 px, where the new block applies, with the build panel closed. The Prepared and Approved 500-row pages carry about 100 B more markup per build row. **Measurement run pending** | PRF-N5-02, PRF-N5-04 |
| NFR-010 API p95 under 500 ms at 25 users | **None.** No server, repository, route or schema file changed. `formula-preview.ts` changes the text of "no figure" | none |
| NFR-011 500 rows (Lead's tree and table) | **None expected on load; the open panel on a phone is unmeasured.** The table becomes cards below 768 px, which drops table layout for block and grid | PRF-N5-04 |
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

**Master push run on `543cb520`: PENDING.** CI 50742183282 was `in_progress`. The tree is the PR head's tree, so I expect the same lines; **that is an expectation, not a reading.** The orchestrator should send me its Stage 11b job (it is the same step, near the end of the job; in the PR run it is at log lines 3426 to 3444).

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

## 5. Nightly reads: pending

**Nothing below is read; none of it is graded here.** The orchestrator will send the run IDs. The logs are fetched read-only (`gh api .../actions/jobs/<id>/logs --allow-escape-sequences`) into a new folder of the session temporary folder, as before.

| Item | Needs | Note for the read |
|------|-------|-------------------|
| **Master push run 50742183282, Stage 11b** (job to be sent) | The run to finish | Expect 196,965 / 169,042 / 170,611 and the two config figures above (178,348; 172,410). A different figure would be news |
| **The measurement run on `measure/prf-n5-lead`** (the third PRF-N4-06 reading; DL-926 (7)) | A dispatch on the branch (parent `543cb520`, the same two measurement files and patch-id `5429e026…`, to be checked as at `88c86b6d`) | **Comparator: N-double-prime 50437727636 (benchmarkIndex 2850), Prepared 500-row TBT 344 ms, with both N-quadruple-prime readings (746 at BI 2015; 373 at BI 3789) beside it and the untouched pages as the control.** **Closing lines (DL-926 (7)(a)):** runner in the 10 % window (2,335 to 2,854): Prepared at most **378 ms** (344 + 10 %) closes the residual, more comes to master the same day; on the fast side only a reading at most **344 ms** closes it; on the slow side it cannot close and carries as a watch under PRF-G8-05. **Gated terms:** PRF-D-02 and G8-C-DEF145CLS under DL-709 (d) as amended by DL-719 (3) (DL-926 (7)(b)). **C8 (iii):** LCP, TBT and CLS of the 360 px pages with the new CSS; Draft `-0001`, `-0004`, `-0007` first (state `none`), then the Prepared and Approved pages that carry the closed build panel |
| **NFR-009 to NFR-011 in the Nightly** (Lighthouse reference run, Capacity and latency, Sweep) | The Nightly | The Engineer's 500-part page, queue, assign and customers are untouched by code; the capacity line to watch is the AC-4 tree line while a 500-part export runs (PRF-N4-08: it follows the host) |
| **DEF-200 legs 1 and 2** (the cost-view median TBT, the first two Nightlies on `master` at `543cb520`) | The master Nightlies | The cost view's code did not change in this range (`cost-details*` and `cost-working.ts` are not in the diff); it read 76 ms at `eeec4222` (leg 1 there). A benchmarkIndex under 1,946 is unread, not a miss |
| "CI feedback time" in the Nightly | The Nightly | PRF-N5-05; known (G8-C-CI) |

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
| PRF-N5-02 | Info (C8; unmeasured; reported, not gated) | `src/app/globals.css:548-564` (the appended block); `scripts/lib/js-budget.ts:69-107` (Stage 11b skips stylesheet links) | NFR-009 | The block is **2,022 B raw, 740 B gzip alone (+446 B in the whole file)**, about **1.6 KB raw and 0.5 KB gzip minified (estimate)**, on every route. **No growth beyond the block by source** (no new class name). **CI does not expose the built stylesheet**: the figure is the diff's, an estimate | **Source** (`git diff`, `gzip -9` of the block and of the whole file before and after). The Lighthouse pages are at 360 px, where the block applies, with the panel closed | None. If master wants the real figure: diff `.next/static/css/*.css` of the two builds (a build I may not make). The effect on LCP and TBT is read in the measurement run (section 5) |
| PRF-N5-03 | Info | `fields-table.tsx:126-134`; `formula-editor.tsx:121-127`; `formula-preview.tsx:47-51`; `formula-editor-texts.ts:57`; routes `/config/fields`, `/config/fields/[id]/formula` | NFR-009 | Two client routes moved: `/config/fields` **-28 B**, `/config/fields/[id]/formula` **+13 B**. Headroom 21,652 and 27,590 | **CI** (PR log lines 3426, 3427, against the baseline's 3246, 3247). Explained by the source: a constant added, a dash `span` and its class string removed | None. The three config routes, three files, and Stage 11b agree with the source |
| PRF-N5-04 | Info (estimate; unmeasured) | `build-table.tsx:63-100`; `globals.css:548-564` | NFR-009, NFR-011 | The build panel's markup grows by about **100 B a row** (roles and labels): at 500 rows about **+50 KB raw HTML and as much in the RSC payload, about +2 to +4 KB gzipped on the wire** (estimate). On a phone, the open panel is block and grid in place of a table; **no run opens the panel** | **Source** and arithmetic. No element is added, so the DOM count of a `current` page is the same (17,519 and 16,515 at 500 rows). The payload is document HTML, not script, so Stage 11b does not see it | None. The measurement run's server response time and element counts (section 5) show the payload and the page; the open panel on a phone at 500 rows is an unmeasured case: a trace would be needed, and I expect it equal or cheaper than the table |
| PRF-N5-05 | Info (CI feedback; frozen to G8; carries PRF-N4-05) | CI wall times (jobs API): run 50737573162, against 50716073517; `tests/e2e/estimate-review-build-phone.spec.ts` (427 lines, new) | CI feedback time | **PR run, like for like (#1182 against #1180):** Stages 1 to 11b **760 s** (05:45:45 to 05:58:25) against **541 s**; slowest E2E shard **27 m 28 s** (shard 4) against **29 m 59 s** (shard 5). The range adds one 427-line E2E spec and 80 lines to two others, plus about 500 lines of unit and integration tests | **CI** (jobs API, `startedAt` to `completedAt`). The longer first job is more tests; the shards are not slower | None: CI feedback work is frozen to G8 (section 9 item 4). Read the Nightly's "CI feedback time" p95 when it runs; note for the post-G8 CI list |

## Issues for other roles

| To | Issue |
|----|-------|
| master | (1) RISK-060 still reads **35 B** of room on `/estimates/[code]` (196,965 B); the limit is not raised (PRF-N5-01). (2) C8: the built stylesheet is not exposed by CI; the CSS figure is the diff's, an estimate (PRF-N5-02). If a build-level figure is wanted, it needs someone who may build. (3) The master push run 50742183282 had not finished when I read it: record Stage 11b from it, expected 196,965 / 169,042 / 170,611 and 178,348 / 172,410 on the two config routes |
| orchestrator | Send the master run's Stage 11b job, the run IDs of the measurement run on `measure/prf-n5-lead` and the two DEF-200 legs; section 5 stays open until then. My downloads are in the session temporary folder (the PR run's job logs and a small estimate folder of source copies; CI output only; nothing was opened in a browser) |
| product-manager | PRD NFR-009 row: record 197,000 B (DL-613) for `/estimates/[code]` and say whether CI is to enforce it (PRF-G8-04, still open); and whether a CSS budget is wanted (none is set, PRF-N5-02) |

## Hand-off
- Status: COMPLETE for part 1 (source, Stage 11b of the PR run, the CSS per DL-926 C8); the master run's Stage 11b, the measurement run (third PRF-N4-06 reading), the Nightly legs and the two DEF-200 legs are **pending by design** (section 5)
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 1 (PRF-N5-01), Info 4 (PRF-N5-02 to PRF-N5-05)
- Figures of record: head **`543cb5209a25ce718ec5084fb7ce2b02a56b6368`** (tree equal to the PR head's). Stage 11b on PR run 50737573162, job 156565490869: `/estimates/[code]` **196,965 B** (35 B under 197,000, 0 B from `eeec4222`); `/costs/[slNo]` **169,042 B** (0); `/export` **170,611 B** (0); `/config/fields` 178,348 (-28); `/config/fields/[id]/formula` 172,410 (+13). **CSS (C8):** the block **2,022 B raw, 740 B gzip alone (+446 B in the file); about 1.6 KB raw and 0.5 KB gzip minified (estimate)**; no growth beyond the block by source; built stylesheet not exposed by CI. Master push run 50742183282: `in_progress`, not read
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-eeec4222-n5/performance.md` (this file; not committed)
- Jira / GitHub updates: none made (read-only `gh run view` and the artifacts API; `git fetch` of master)
- Open questions: none new
- Risks raised: RISK-060 still reads 35 B of room (PRF-N5-01); no new risk
- Tooling gaps: no browser, build or trace by rule, so the built CSS, the markup growth and the open-panel cost on a phone are estimates from source; the master run's Stage 11b had no log yet
- Recommended next agent: orchestrator. Send me the master run's Stage 11b job and the measurement and DEF-200 run IDs; then master records Stage 11b and the CSS figure
