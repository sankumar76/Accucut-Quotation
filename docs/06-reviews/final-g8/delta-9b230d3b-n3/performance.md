# Delta Review — Performance — N-double-prime `9b230d3b` to N-triple-prime `2370748e` (PR #1178, AQP-643): source and Stage 11b read

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review type | Small delta review of the final-review phase (CLAUDE.md section 9 item 3; DL-910 (c)). Baseline: `docs/06-reviews/final-g8/delta-cc89d87b-n2/performance.md` (`9b230d3b`). Terms: DL-910 to DL-917; DL-918 was in the log when I finished and agrees with my byte figures |
| Range | `master` `9b230d3be87dae21fc12720f1d6b38171e57a89a` to **`2370748edd2e46c7c0e971fce7b4f3683dd3160e`**, one commit: the squash of #1178 (AQP-643, "No bare dashes on the Lead/Admin estimate review, and a wider page"). `git rev-parse` of the PR head `2e3b6189` and of `2370748e` is one tree (`git diff --stat 2e3b6189 2370748e` is empty), so the PR's run tested what was merged |
| Size | 21 files, +658 / -222. **Eight files under `src/`**: `globals.css` (1 line), `cost-details-texts.ts`, `cost-details.tsx`, `stage-panel.tsx`, `figure-tiles.tsx`, `review-row-line.tsx`, `review-texts.ts`, `review-tree-row.tsx`. The other 13 are tests (E2E, unit, support). Nothing under `src/server`, `src/lib`, `src/app/api`, `prisma/`, `scripts/`, `.github/`, `package*.json` or `lighthouserc.cjs` |
| Runs read | **PR run 50666753770** (CI, `pull_request`, head `2e3b6189`, all 7 jobs success). Stage 11b is job **156341682098**, log lines 3416, 3417 and 3430. **Master push run 50682016125** (head `2370748e`): **still `in_progress` when I read it, so its Stage 11b job 156389544628 has no log yet (the logs API answers 404 BlobNotFound). Pending.** Nightly legs: not run yet |
| Method | Read-only. `git fetch`, `git diff`, `git show`, `git grep` on the refs (the checkout is on another branch); `gh run view`, `gh run list`, the jobs API and the job log into a new folder of my session scratch folder (colour codes stripped, the log read as data). No browser, build, server, Lighthouse, test run or `npm`. A comment-stripped `gzip -9` of the old and new source of four files, for the size estimate (labelled as an estimate) |
| Date | 2026-12-20 |
| Jira | AQP-1 (AQP-643) |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. **Stage 11b reads `/estimates/[code]` 196,964 B and `/estimates/[code]/costs/[slNo]` 169,042 B: both exactly as at `9b230d3b` (0 B).** The 197,000 B line (RISK-060) holds with **36 B** left. The row line and its texts are in the lazily loaded editor chunk, not in first load. The tree's `none` state now draws less. The width change touches no per-row container. One Minor stays open (PRF-N3-01, the 36 B watch). **Pending, not read:** the master push run's Stage 11b, the Nightly legs, PRF-D-02, G8-C-DEF145CLS and the NFR-009 TBT |

## Count by severity

| Severity | Count | IDs |
|----------|------:|-----|
| Blocker | 0 | |
| Critical | 0 | |
| Major | 0 | |
| Minor | 1 | PRF-N3-01 |
| Info | 4 | PRF-N3-02, PRF-N3-03, PRF-N3-04, PRF-N3-05 |

PRF-N3-01 carries PRF-N2-01 (and PRF-NP-01, PRF-D-01). PRF-N3-05 carries PRF-N2-04. **PRF-N2-08 (the tree-width drag, waived by DL-907) and DEF-237 carry unchanged** (section 4). Nothing else carried from the baseline moves: PRF-F-04 (#575) and PRF-G8-02 to PRF-G8-05 stand as written.

## NFR impact

| NFR | Risk from the delta | Findings |
|-----|---------------------|----------|
| NFR-009 first-load JavaScript (200,000 B gzip; `/estimates/[code]` 197,000 B by DL-613 and RISK-060) | **Low, still tight on one route.** `/estimates/[code]` **196,964 B** (0 B from `9b230d3b`, 36 B under 197,000, 3,036 B under CI's 200,000). `/estimates/[code]/costs/[slNo]` **169,042 B** (0 B, 30,958 B headroom). All 24 rows PASS. **Master push run: pending** | PRF-N3-01, PRF-N3-02 |
| NFR-009 LCP 2,000 ms / TBT 200 ms | **Low, expected neutral or better; not measured.** Draft pages (state `none`) draw fewer elements; `current` pages draw the same. The Lighthouse profile is 360 x 800, below the 1,848 px at which the new width cap binds. **Nightly legs pending** (list in section 5) | PRF-N3-03, PRF-N3-04 |
| NFR-010 API p95 under 500 ms at 25 users | **None.** No server, repository, route or schema file changed. The cost view's changes are in two server components that only choose a word | none |
| NFR-011 500 rows (Lead's tree) | **None expected; Draft is lighter.** Read in the Nightly (pending) | PRF-N3-03 |
| CI feedback time (frozen to G8, section 9 item 4) | Slightly worse on one pair of runs (not like for like). Already red by design (G8-C-CI) | PRF-N3-05 |

## 1. Stage 11b, both routes (DL-910 (c), DL-914 (3))

PR run 50666753770, job 156341682098 (Stages 1 to 11b), `scripts/lib/js-budget.ts` output:

| Route | `9b230d3b` (push run 50437507785) | **PR run, head `2e3b6189` (tree of `2370748e`)** | Change | Limit in the check | Headroom | To DL-613's 197,000 |
|-------|-------------------:|-------------------:|-------:|-------------------:|---------:|---------:|
| `/estimates/[code]` | 196,964 | **196,964** | **0** | 200,000 | 3,036 | **36** |
| `/estimates/[code]/costs/[slNo]` | 169,042 | **169,042** | **0** | 200,000 | 30,958 | n/a |
| All other 22 route lines | as in the baseline | the same (I compared by eye against the baseline table; the closing line reads "all 24 rows are within their limit") | 0 | 200,000 | | |

"Any change from `9b230d3b` explained" (DL-914 (3)): **there is none to explain.** Both lines are equal to the byte. The reasons, from the source at `2370748e`:

| Changed file | Where it runs | In the first-load scripts? |
|--------------|---------------|----------------------------|
| `cost-details.tsx`, `stage-panel.tsx`, `cost-details-texts.ts` | Server components of SCR-07 (no `'use client'`); the route manifest lets a Lead or an Admin in | **No** (server only) |
| `figure-tiles.tsx` | Imported by `estimate-review.tsx` (a server component); no `'use client'` at its head | **No** |
| `review-row-line.tsx` | Imported by `estimate-review.tsx:40` (server: drawn to HTML, no script) **and** by `review-tree-editor.tsx:33` (`'use client'`) | **Only through the editor, which is lazy** (section 2) |
| `review-tree-row.tsx` | Imported by `review-tree.tsx:19` (server) and `review-tree-editor.tsx:34` | Same as above |
| `review-texts.ts` | Imported by the server files above and by the editor | Same as above; the shell does not import it |
| `globals.css` | A style sheet, not counted by Stage 11b | No |

A zero change to the byte is also what a gzip of the first-load chunks would show if no first-load module changed at all: any added import or string in a first-load module moved this number before (PRF-N2-01: +1 B for three class names).

**Master push run on `2370748e`: PENDING.** Run 50682016125 is `in_progress` (job 156389544628, Stages 1 to 11b, plus five E2E shards). The tree is the same object as the PR head's, so the build input is the same and I expect the same two lines; **that is an expectation, not a reading.** The orchestrator should have the line read once the job ends (it is the same step, `scripts/lib/js-budget.ts`, near the end of the job; in the PR run it is at log lines 3416 and 3417).

## 2. The row line's chunk (item 2)

**Where it loads.** `review-edit-shell.tsx:11` is `const loadEditor = () => import('./review-tree-editor')...`, behind a type-only import at the top, and its docblock says "so none of it is in the scripts the page names (NFR-009; the budget counts what the HTML names)". `ReviewTreeEditor`, with `ReviewRowLine` and `TreeRow` inside it, is a lazy chunk, fetched when the shell has mounted. The server paths draw the same components to HTML with no script. **CI agrees with the source: three client-visible files grew and the first-load figure did not move by a byte.**

**Growth of the lazy chunk (estimate).** I stripped comments and blank lines from the old and new source of each file and ran `gzip -9` on the text. This is source, not the minified build, so it overstates.

| File (in the editor chunk) | Source, comments removed | `gzip -9` of that source |
|------|-------------------------:|-------------------------:|
| `review-row-line.tsx` | 2,617 B to 3,511 B (**+894**) | 1,223 B to 1,689 B (**+466**) |
| `review-texts.ts` | 16,525 B to 16,571 B (+46: the new `NOT_AVAILABLE` line) | +13 B |
| `review-tree-row.tsx` | 8,276 B to 8,181 B (**-95**: the dash branch, `DASH_LOOK` and the `sr-only` pair are gone) | -17 B |
| **Net** | **about +845 B of source** | **about +460 B of source gzip** |

After minification (shorter names, JSX turned into calls) the real figure is lower: **about +0.2 to +0.3 KB gzip on the editor chunk, estimate**, on top of a chunk that is already several tens of KB. It is fetched after first paint and parsed once. It is **not** in Stage 11b, so it has no line to breach. **It does not matter at the 500-row case**, for two reasons: the row line is drawn **once** for the open row (`review-tree-editor.tsx:217`, `shown`), not per tree row, and its extra work per render is one closure (`orWord`), one three-element array, a `filter` and a `join`: a few microseconds. (The unchanged `costOf(...)` at `:125` still builds one object per row per render; that is old, and it is not touched by this PR.)

**The render path, the tree rows, the CSS.**

| Area | What changed | Cost |
|------|--------------|------|
| Render path of the open row's line | One component; the two early returns merged; `null` when there is nothing to say (`review-row-line.tsx:35-39`); the link only for a figured row in `current` | Fewer elements in `none`; same in `current` |
| Tree rows (`review-tree-row.tsx`) | `showsFigure = figured && state !== 'none'`; the figure cell is not drawn in `none`; sub-line 1 only if there is a count, a warning or a figure cell; `, No figure yet` goes on the link's `aria-label` | **Less DOM.** A figured row in `none` loses the cell (a `span` and two inner `span`s) and, if it has no count and no warning, the whole sub-line `div`. For 500 figured rows that is **between about 1,000 and 2,000 fewer elements, estimate** (the count of typed counts in the page decides). `current` and `out-of-date` rows draw as before. The row's `statusWords` adds one `&&` test |
| `:has()` row rules (`globals.css:538-547`) | Not changed. They look at `a > span:last-child > svg`, inside the link, which this PR does not touch | None |
| CSS | **One line**, `globals.css:62` (`--page-max` 1320px to 1600px). No new class name: the JSX uses `italic`, which the file already used (`CLEARED`), and removes `font-normal text-ink-2` from one string | **0 B of new CSS rules**, as the ruling says |
| HTML size, Draft page, 500 rows | The `none` rows lose the cell and sometimes the sub-line, about 200 to 350 B of markup each | **About 100 to 175 KB less raw markup (and the same again in the RSC payload), estimate.** It is repeated text, so after gzip the saving is small (low KB). It cannot add |

## 3. Carry-over, drag and title (item 3)

| What | Checked | Result |
|------|---------|--------|
| `globals.css:361-365` (`html[data-tree-resizing] *`) | `git diff 9b230d3b 2370748e -- src/app/globals.css` is **one line**, `:62` (`--page-max`); I read lines 355-370 at `2370748e` | **Unchanged** |
| `use-tree-width.ts`, `tree-resize-handle.tsx`, `use-tree-width-floor.ts`, `review-tree-column.tsx` | `git diff --name-only 9b230d3b 2370748e -- src` filtered for `resize`, `tree-width`, `layout`, `title`, `column`, `drawer` is empty; the eight changed `src/` files are listed above | **Unchanged** |
| Title and metadata path | No `page.tsx`, `layout.tsx`, `generateMetadata` or `*-meta*` file is in the diff; `cost-details-texts.ts` adds one constant (`NOT_AVAILABLE`) and changes `boxFigureNote`, and `COST_DETAILS_TITLE` and `COST_DETAILS_META_TITLE` are untouched | **Unchanged** |

**PRF-N2-08 (the waiver of DL-907) and DEF-237 carry unchanged** on DL-910 (d)'s condition. The drag's cost is a per-frame write of `--tree-w`; the rows' container conditions re-evaluate on it, and the rows that take part are the same 500 with the same 18 conditions. I did not re-measure it and do not claim a new reading.

## 4. Width 1600 at 1920 px (item 4)

`--page-max` is read in one place: `app-shell.tsx:125` (`max-w-(--page-max)` on `main`). The cap binds only above **1,848 px** (the 248 px menu plus 1,600), so **every width at or below 1,568 px lays out exactly as before**, including the Lighthouse profile (360 x 800, `lighthouserc.cjs:73`) and the 1366 x 768 desktop of the drag reading.

| Question | Read | Answer |
|----------|------|--------|
| Do the Lead's row containers re-evaluate more? | The only `container-type` in `src` is `[data-review-row]` (`globals.css:525`). Its width is the tree column's, which is `max(min(300px, 100% - 248px), var(--tree-w))` (`:509`): a fixed track set by `--tree-w`, not by `main` | **No.** Each row's container width does not depend on `main`. 500 containers, the same 18 conditions, the same triggers (a drag, a nest level) |
| More columns? | `[data-review-columns]` is two columns, the second `minmax(0, 1fr)`. The tiles are three columns from `md` (`figure-tiles.tsx:128`). The form is an `auto-fill` grid (`form-layout.ts:16`) | Tree and tiles: no. The form's grid can fit **more columns per line** in the wider right pane, so there are fewer lines for the same number of fields: layout work is per field, so it is the same or lower |
| Script reading width? | `ResizeObserver` is in `use-tree-width.ts:65` and reads the workspace; that file is unchanged | A wider workspace gives the observer a bigger number, nothing more; no new observer, no new media query |
| Reflow on load (CLS) | The width is a CSS length with no script; the state of the figures (`none` or `current`) is a server prop (`review-tree-editor.tsx` never fetches it: its only refreshes are `router.refresh()` after a write, a refusal or a press) | **No shift from the width.** The server tree and the island draw the same `TreeRow` and `ReviewRowLine` for the same props, so the swap draws the same boxes |
| Other pages | `main` is the shell of every portal page | At 1,920 px the tables and lists of every page get a wider box; their row counts and element counts are the same, so layout cost is the same. A line of text can wrap less. I read no page for it |

I did not run a browser, so none of this is a measurement; each line is a read of the CSS and the components.

**PRF-D-02 and the figures state of its fixture (DL-910 (b)).** The Lead-page fixture is the nine tasks `Q-2097-0001` to `-0009` (`scripts/seed-lighthouse-data.ts:145-153` on `measure/prf-n3-lead` `b7329648`, which is master `2370748e` plus `lighthouserc.cjs` and that seed file, 2 files, +100 / -2, no `src/`). **`DRAFT` tasks (`-0001`, `-0004`, `-0007`) are seeded and never calculated (`:216` `if (one.state === 'DRAFT') continue`), so their figures state is `none`. `PREPARED` and `APPROVED` (`-0002`, `-0003`, `-0005`, `-0006`, `-0008`, `-0009`) are calculated over HTTP (`:217`), so their state is `current`.** The state is computed on the server and handed down as a prop; the only things that change it after load are a press (Calculate, Clear) or a write, each followed by `router.refresh()` (`review-tree-editor.tsx:87-103`; there is no timer, poll or fetch of the costs). **So the figures state is fixed before first paint and does not change after load without a press, and the `none` change cannot shift the page on load.** What the Draft pages draw changed (fewer elements); it is the same on the server tree and in the island, so no box moves at the swap.

## 5. Not run yet: pending (item 5)

The orchestrator will send the run IDs. Nothing below is read; none of it is graded here.

| Item | Needs | Note for the read |
|------|-------|-------------------|
| Master push run 50682016125, Stage 11b (job 156389544628) | The run to finish | Expect 196,964 and 169,042 (section 1). A different figure would be news |
| Nightly on `2370748e` for the NFR-009 to NFR-011 legs (Lighthouse reference run, Capacity and latency, Sweep) | A dispatch | The Engineer's 500-part page and the cost view are unchanged in code except the cost view's server words |
| **DEF-200** leg count | Restarts on any `src` change (DL-910 (b)) | The cost view's median TBT was 139 ms at `9b230d3b` (watch line 150, PRF-N2-02). Its code changed only in three server files, so I expect the same code path; the runner decides |
| **PRF-D-02 and G8-C-DEF145CLS** (Lead's page, measurement run on `measure/prf-n3-lead`) | A dispatch on `b7329648` | Gated CLS was 0.000 at every state in N-double-prime. Read Draft `-0001` / `-0004` / `-0007` (state `none`) first: they are the pages whose rows changed |
| **NFR-009 TBT** (Lead's 500 rows, PRF-N2-07 at +10.03 % over the last graded reading) | The same measurement run | Draft carries fewer elements now, so I expect it at or below its last reading; a reading above 10 % again is a note to master under DL-850 (7)(ii), not a fail |
| "CI feedback time" in the Nightly | The Nightly | PRF-N3-05 |

## 6. What I checked and found sound

| Area | Read | Result |
|------|------|--------|
| Database, I/O, network | `git diff --name-only` | No query, index, fetch, timeout, retry, pool or route changed |
| Memory | The diff | No cache, map, listener, observer, timer or closure kept; the new JavaScript is `orWord` (a pure arrow), a conditional, and one string constant, twice (the pin `not-available-word.test.ts` keeps the two homes equal) |
| Complexity | `review-row-line.tsx`, `review-tree-row.tsx` | O(1) per row line, O(rows) for the tree as before; no loop added. The `filter` and `join` run on an array of two |
| Cost confidentiality (NFR-002) | Read for performance's sake only | No figure moves to a new place; the tree and line draw from the same `CostNode`. Not my area (reviewer-standards, DL-916 (2) sends any lever (3) to a combined review) |
| Observability | The diff | No new critical path; nothing to time |

## Findings

| ID | Severity | File:line (`2370748e`) | NFR | Issue | Why (evidence and estimate) | Suggested fix |
|----|----------|------------------------|-----|-------|-----------------------------|---------------|
| **PRF-N3-01** | Minor (watch, with a written trigger; RISK-060; carries PRF-N2-01) | `scripts/lib/js-budget.ts:12,40` (`DEFAULT_LIMIT_BYTES` 200,000; `ROUTE_LIMITS` empty); route `/estimates/[code]` (job 156341682098, log line 3416) | NFR-009 | `/estimates/[code]` reads **196,964 B gzip, 36 B under DL-613's 197,000 B**, unchanged from `9b230d3b`. CI still reads "limit 200,000, headroom 3,036" and would not fail a PR that crossed 197,000. The master push run's line is pending | **CI** (PR run 50666753770). A change to a first-load module of the route moves this number (PRF-N2-01: three class names moved it +1 B). This PR changed none, so its eight source files are all server-only or in the lazy editor chunk. The next PR that adds an import, a string or a class to a first-load file of the route can pass 197,000 B with no check failing | No code change. Until G8, as at N-double-prime: the orchestrator reads Stage 11b of every PR that touches a file reachable from the route's first load, and a figure above 197,000 B goes to the delivery lead (DL-613 (2)). Read the master run's line when it ends. Product-manager: say whether CI is to enforce 197,000 (PRF-G8-04, still open) |
| PRF-N3-02 | Info (a premise to correct; no action on the code) | `review-edit-shell.tsx:11` (`import('./review-tree-editor')`); `review-tree-editor.tsx:33,217`; DL-916 (2) | NFR-009 | DL-916 (2) says the row line, its format calls and texts "are in the first-load JavaScript of `/estimates/[code]`" and rests the byte rule on it. **They are not**: the island is behind a bare `import()` and the page draws `ReviewRowLine` on the server for the first paint (`estimate-review.tsx:152`). The proof is the figure: `review-row-line.tsx` grew by 894 B of source (+466 B gzip source) and Stage 11b did not move by a byte | **CI and source.** Consequence for the lever (3) of DL-914 (3) (b) (hand the editor a server-rendered line): it would **save 0 B of first load** (the file is not there), and it would add one line of text per row to the page's HTML and RSC payload (DL-916 (2) point 3), which grow with the row count. On bytes it is all cost | None for the code. Master: record that the row line is lazy, so the 197,000 B tripwire does not bind on `review-row-line.tsx` or `review-tree-row.tsx`, and that lever (3) has no byte case. (The stale docblock sentence "keep it small" is right for the lazy chunk, not for first load) |
| PRF-N3-03 | Info | `review-row-line.tsx:19-47`, `review-texts.ts:23`, `review-tree-row.tsx:38-41` | NFR-009, NFR-011 | The editor's lazy chunk grows by **about +0.2 to +0.3 KB gzip** (estimate, from a comment-stripped `gzip -9` of old and new source: +460 B of source gzip before minification). The open row's line renders once per render, not per tree row, so 500 rows add nothing | **Estimate**, not a build. Off first load; parsed after first paint. The tree rows now draw less in `none` (about 1,000 to 2,000 fewer elements at 500 figured rows, estimate) | None. If a Nightly shows the Lead's 500-row TBT above its last reading, this is not the place to look first |
| PRF-N3-04 | Info (unmeasured; carries PRF-D-02, G8-C-DEF145CLS) | `lighthouserc.cjs` and `scripts/seed-lighthouse-data.ts` on `measure/prf-n3-lead` `b7329648` (not on master) | NFR-009 | The Lead-page figures (LCP, TBT, CLS) are not read at `2370748e`. The Draft fixtures (`none`) are the pages whose rows changed; `current` pages draw as before | **Source read** (section 4): the figures state is a server prop and the swap draws the same boxes, so a load-time shift is not expected. Nothing here is a measurement | Read the measurement run (pending): LCP, TBT and gated CLS for `-0001`, `-0004`, `-0007` first, then the Prepared and Approved pages. Report each as before; grade against 200 ms TBT and CLS 0 as at N-double-prime |
| PRF-N3-05 | Info (CI feedback; frozen to G8; carries PRF-N2-04) | CI wall time of run 50666753770 (jobs API); `tests/e2e/**` (13 test files changed in the range, 5 of them E2E specs and one E2E support file) | CI feedback time | PR run: Stages 1 to 11b **723 s**, slowest shard **27 m 25 s** (shard 3; shards 5 and 4 within 15 s). The push run at `9b230d3b` read 521 s and a slowest shard of 25 m 05 s (shard 5). The slowest shard is **+2 m 20 s**. A PR run and a push run are **not** like for like (cache state, runner), so this is not a trend | **CI** (jobs API, `started_at` to `completed_at`). The range changes five E2E specs and a support file in a suite that already misses its target (G8-C-CI) | None: CI feedback work is frozen to G8 (section 9 item 4). Read the Nightly's "CI feedback time" p95 when it runs; note for the post-G8 CI list |

## Issues for other roles

| To | Issue |
|----|-------|
| master | (1) PRF-N3-02: DL-916 (2) says the row line is in first-load JavaScript; the code and CI say it is in the lazy editor chunk. The byte case for lever (3) falls with it. (2) The master push run 50682016125 had not finished when I read it: record Stage 11b from it, expected 196,964 and 169,042 (PRF-N3-01) |
| orchestrator | Send the run IDs for the Nightly legs, the master run's Stage 11b (job 156389544628) and the measurement run on `measure/prf-n3-lead`; the items in section 5 stay open until then. Downloads of mine are in `scratchpad/n3` (the job log and a small estimate folder; invented CI data only) |
| product-manager | PRD NFR-009 row: record 197,000 B (DL-613) for `/estimates/[code]` and say whether CI is to enforce it (PRF-G8-04, still open) |
| reviewer-standards / ux-expert (not verified by running) | `review-row-line.tsx`'s docblock now says the island imports it "so it is client code too: keep it small". It is client code in the lazy chunk, not in first load; the sentence is true but may read as a first-load rule (PRF-N3-02) |

## Hand-off
- Status: COMPLETE (source and Stage 11b of the PR run); the master run's Stage 11b, the Nightly legs, PRF-D-02, G8-C-DEF145CLS and the NFR-009 TBT are **pending by design**
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 1 (PRF-N3-01), Info 4 (PRF-N3-02 to PRF-N3-05)
- Figures of record: head **`2370748edd2e46c7c0e971fce7b4f3683dd3160e`** (tree equal to the PR head `2e3b6189`). Stage 11b on PR run 50666753770, job 156341682098: `/estimates/[code]` **196,964 B** (36 B under 197,000, 0 B from `9b230d3b`); `/estimates/[code]/costs/[slNo]` **169,042 B** (0 B from `9b230d3b`). Master push run 50682016125: `in_progress`, not read
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-9b230d3b-n3/performance.md` (this file; committed by path, not pushed)
- Jira / GitHub updates: none made (read-only `gh run list`, `gh run view`, the jobs API and one job log)
- Open questions: none new
- Risks raised: RISK-060 still reads "36 B left" (PRF-N3-01); no new risk
- Tooling gaps: no browser, build or trace by rule, so the width read, the DOM-count and chunk-size figures are estimates from source; the master run's log was not yet available (404). Downloads are in `C:/Users/sanku/AppData/Local/Temp/claude/s/970764410998/scratchpad/n3` (the job log, and `est` with comment-stripped source copies), left in place
- Recommended next agent: orchestrator. Send me the master run's Stage 11b and the Nightly run IDs; then master records Stage 11b and corrects the DL-916 (2) premise
