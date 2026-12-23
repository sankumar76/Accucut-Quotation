# Delta Review — Performance — `ec9fb15b` to N-prime `cc89d87b`

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review type | Small delta review of the final-review phase (CLAUDE.md section 9 item 3). Baselines: `docs/06-reviews/final-g8/performance.md` (round 4 and the H1 re-review) and `docs/06-reviews/final-g8/delta-N-ec9fb15b/performance.md` (the last delta) |
| Range | `master` `ec9fb15b` to N-prime `cc89d87b`: two squash merges. #1146 (`45ca1ecd`, AQP-653, DEF-226 and DEF-228): CSS in `src/app/globals.css` and E2E tests. #1148 (`cc89d87b`): `.github/workflows/windows-package.yml` only |
| Size | 5 files, 420 insertions, 77 deletions. **One file under `src/`**: `src/app/globals.css`, +10 lines (two comment lines, one media block of six rules). Three files under `tests/e2e/` (+382, -71). One workflow (+34 / -12). **No file** under `src/server`, `src/app/api`, `src/components`, `prisma/`, `scripts/`, `lighthouserc.cjs`, `package.json` or the lockfile |
| Method | `git diff ec9fb15b cc89d87b`; `gh run view` and the jobs API (read-only) for the Stage 11b byte lines of the PR run and of master's own push run, for the step timings of the Windows package job, and for the Lighthouse job of the Nightly dispatched on `cc89d87b`. No build, no browser, no test run, no dev server |
| Date | 2026-12-18 |
| Jira | AQP-1 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. The delta is six CSS rules that apply only to a mouse at 1024 px and wider, E2E tests, and a CI step. The first-load JavaScript did not move by one byte. Two Minor items stay open (the 37 B of headroom on `/estimates/[code]`, and the Lead's review page, which the Nightly on `cc89d87b` does not measure) and three Info |

## Count by severity

| Severity | Count | IDs |
|----------|------:|-----|
| Blocker | 0 | |
| Critical | 0 | |
| Major | 0 | |
| Minor | 2 | PRF-NP-01, PRF-NP-02 |
| Info | 3 | PRF-NP-03, PRF-NP-04, PRF-NP-05 |

PRF-NP-01 carries PRF-D-01 and PRF-NP-02 carries PRF-D-02 from the last delta. PRF-D-03, PRF-D-04 and PRF-D-05 are unchanged by this delta. Nothing else carried from the baseline moves: PRF-F-04 (#575) and PRF-G8-02 to PRF-G8-05 stand as written, and no file under `src/server` changed.

## NFR impact

| NFR | Risk from the delta | Findings |
|-----|---------------------|----------|
| NFR-009 first-load JavaScript (200,000 B gzip; `/estimates/[code]` 197,000 B by DL-613) | **Low, and still tight on one route.** **196,963 B** on master's own run for `cc89d87b`: **0 B** from `ec9fb15b`, 37 B under DL-613's ceiling, 3,037 B under CI's 200,000 | PRF-NP-01 |
| NFR-009 LCP 2,000 ms / TBT 200 ms | **Low.** The Engineer's 500-part page (the page #1146 changes) reads LCP 200 ms, TBT 27 ms on `cc89d87b` (H1: 210 / 45). The Lead's review page is **not read** on this head (the Nightly does not carry it) | PRF-NP-02, PRF-NP-03 |
| NFR-010 API p95 under 500 ms at 25 users | **None.** No server, repository, route or schema file changed. The Nightly's capacity job on `cc89d87b` finished green (not read in detail) | none |
| NFR-011 500 rows | **Low.** The new rules touch the Engineer's tree rows with a mouse. Layout cost at 500 rows is an estimate, and below a frame (PRF-NP-03) | PRF-NP-03 |
| NFR-017 / WCAG 2.5.8 (target size) | Not a performance concern | none |
| CI feedback time (test strategy 10.5; frozen to G8 by section 9 item 4) | Slightly worse, already red. The Windows package job costs about 1 to 2 minutes more in one step; the E2E set grows by four desktop tests | PRF-NP-04, PRF-NP-05 |

## First-load JavaScript, per route (CI, gzip, Stage 11b)

The figure was asked to be confirmed on master's own push run. It is confirmed: **master CI run 50266603012, head `cc89d87b897cfa78baed8f049d9aa19ebb89f38d`, event `push`, job "Stages 1 to 11b" (155038121833), completed success.** (Its log is not served by `gh run view --log` until the whole run ends, because the five E2E shards are still running; I read the job's log through the jobs API, which does serve a finished job.) The PR run is 50236415032 (head `8ef09e0e`, #1146).

| Route | `ec9fb15b` (#1144, run 50195800493) | #1146 PR run 50236415032 | **master `cc89d87b` run 50266603012** | Change | Headroom to CI's 200,000 | To DL-613's 197,000 |
|---|---:|---:|---:|---:|---:|---:|
| `/estimates/[code]` | 196,963 | 196,963 | **196,963** | **0** | 3,037 | **37** |
| `/queue` | 195,741 | 195,741 | 195,741 | 0 | 4,259 | (RISK-020 trigger 198,000: 2,259) |
| `/assign` | 187,729 | 187,729 | 187,729 | 0 | 12,271 | |
| `/masters/customers` | 182,615 | 182,615 | 182,615 | 0 | 17,385 | |
| `/account` | 173,388 | 173,388 | 173,388 | 0 | 26,612 | |
| `/estimates/[code]/costs/[slNo]` | 169,042 | 169,042 | 169,042 | 0 | 30,958 | |

I compared **all 23 route lines** of the PR run and of master's run with `diff`: they are **identical**. Every route reads PASS against 200,000 B. Reading: #1146 changes a style sheet (not counted by Stage 11b, which counts script) and tests, and #1148 is a workflow, so no script byte can move; none did. Since N (`eadb32e0`, 196,933 B) the route is +30 B, all of it from #1129, as written in PRF-D-01.

## What I checked and found sound

| Area | Read | Result |
|------|------|--------|
| Which elements the six rules reach | `globals.css:504-511` (the new block, `@media (width >= 1024px) and (pointer: fine)`); `tree-node.tsx:48-75` (the Engineer's link); `review-tree.tsx:49` (the Lead's row) | The anchors are `a[data-part-id]`. Only `TreeNode` draws one (`tree-node.tsx:49`). The only other `data-part-id` is on a `<form>` (`part-fields.tsx:147`), which an `a` selector does not match. A row is an `a` with in-flow children: the kind tile, the number, the name, the status icon, and sometimes the triangle (the two `sr-only` spans are out of flow). That is **4 or 5 flex items a row** |
| Selector cost | Same lines | Rightmost compounds are `a[data-part-id]` (tag and attribute, a hash lookup and a compare), `span` (preceded by `[data-sl-no] +`, a sibling test), and `[data-completeness]`. Blink matches right to left and fails on the first test for nearly every element on a page. `[data-sl-no] + span` does match spans on the Lead's row (`review-tree.tsx:49`), but the next test, `a[data-part-id] >` on the parent, fails at once. **Cost: nanoseconds a span, a few operations a row** (estimate) |
| `:has()` | `a[data-part-id]:has(> svg:not([data-completeness]))` (two rules) | The relative selector is a **child** test, so Blink looks at the 4 or 5 children of one row and never at a subtree. It is invalidated only when a row gains or loses its triangle (Calculate names a missing input, or stops naming it) or when a status icon's `data-completeness` changes: **one row at a time**, and only on a page where the island already re-renders that row. A text change inside the name does not invalidate it. The previous delta's `:has` rules (`:has(> [data-tree-fig])`) have the same bounded shape. No finding |
| Reach of the media query | `@media (width >= 1024px) and (pointer: fine)` | A phone, a tablet (touch) and a desktop with a finger are not reached, so **no row on those devices pays anything beyond the parse of the rules**. The NFR-009 Lighthouse profile (mobile, 360 x 800, touch) is not reached either: see PRF-NP-03 |
| Layout cost of `flex-wrap` and the negative margin | Same block | The row was `display: flex` with no wrap (utility `flex` on the link). It now wraps. The name span has a definite `flex-basis` (62 px or 86 px), so the browser does not measure its content to get the basis; the other items are `shrink-0` with a width the browser has already cached. The extra work is the line-breaking pass over 4 or 5 items, **about tens of microseconds a row** (estimate, not measured). The name's text layout is needed with or without the wrap, because the name already wrapped at a narrow tree. At 500 rows this adds up to a few milliseconds, once, on a page load or on a change of the tree's width; **during a drag of the tree's width** the same one layout pass runs once a frame on the tree's subtree (`--tree-w` is set on the workspace element, `use-tree-width.ts:11,48`), which was true before and is the same pass with a second line available to it. I expect it to stay inside a 16 ms frame at 500 visible rows, but this is an estimate: nobody has measured a drag at 500 rows with these rules |
| No forced reflow, no script | The diff under `src/` | Nothing reads layout from script and no listener, observer or timer was added. The row "decides from its own width" in CSS (the comment's claim, `globals.css:508`), which is the cheapest way to do it: no `ResizeObserver` per row |
| Style sheet size | `globals.css` +10 lines | The non-comment rules are **925 bytes of source**; whitespace and the two long comments go in the build. **About 0.25 to 0.45 KB gzip, estimate** (a gzip of the 925 bytes alone is 457 B; in the real sheet the repeated selectors compress better). The sheet is cached and shared by every route. Not part of Stage 11b. The previous delta's PRF-D-04 estimate (0.6 to 0.9 KB gzip for the 98 earlier lines) now reads about 1 KB gzip for the sheet's growth since N. Negligible against LCP |
| Database, I/O, network | `git diff --name-only ec9fb15b cc89d87b` | Five files, none under `src/server`, `src/app/api`, `prisma/` or `scripts/`. No query, index, fetch, timeout or retry changed |
| Memory | The diff | No cache, map, listener or closure added |

## Nightly on `cc89d87b`: Lighthouse and capacity (run 50266727925, `workflow_dispatch`, head `cc89d87b`, finished)

The run **has finished**: the Lighthouse job, the capacity job and the sweep job are green; "CI feedback time" is red as on every Nightly (accepted, DL-286, section 9 item 4; it reads p95 28 m 02 s and median 24 m 45 s over 6 runs, not counted). I read the Lighthouse job's summary table. Reference runner benchmarkIndex **2832 (9.2 % from B0 2,594.5) on Wi-Fi, in the DL-709 (d) band**, and 2854 (10.0 %) on Slow 4G, which is reported only.

| Page | `cc89d87b` LCP / TBT (Wi-Fi, median of 5) | H1 (run 48479424231, `e441cb92`) LCP / TBT | Line | Slow 4G `cc89d87b` / H1 |
|---|---|---|---|---|
| `/queue` (Admin) | 308 / 7 | 295 / 5 | 2,000 / 200 | 972 / 4 vs 968 / 7 |
| `/assign` (Admin) | 297 / 0 | 294 / 0 | 2,000 / 200 | 956 / 0 vs 956 / 0 |
| `/masters/customers` (Admin, 500 customers) | 291 / **90** | 291 / 32 | 2,000 / 200 (watch 100, PRF-F-03) | 1100 / 40 vs 1101 / 55 |
| **`/estimates/Q-2099-0001` (Engineer, 500 parts)** | **200 / 27** | 210 / 45 | 2,000 / 200 | **642 / 29** vs 645 / 85 |
| `/estimates/Q-2099-0002/costs/1.1.1` (Admin) | 315 / 72 | 374 / 105 | 2,000 / 200 | 980 / 82 vs 1188 / 82 |
| `/about` (reported) | 201 / 0 | 197 / 6 | | 638 / 0 vs 644 / 0 |

All five key screens pass both lines. `/estimates/Q-2099-0001`, the page #1146 changes, reads **no worse than H1** (LCP -10 ms, TBT -18 ms, within run-to-run spread). `/masters/customers` TBT reads 90 ms against H1's 32 ms; 90 sits under PRF-F-03's watch line of 100, and it is in line with the 30 November reading (86) and the earlier reading at `bf40bb4f` (93, job 148306417302), so H1's 32 was the low outlier. No file under the customers page changed, so this is not the delta (nothing to do; it is the PRF-F-03 watch, already recorded).

## Windows package job (#1148): wall time

Run **50241202888** (the #1148 PR run, head `be52e337`, job 154954015662) against master run **50206628879** (job 154840577594), with the two other runs of the old workflow on `45ca1ecd` that are green, so that the comparison has more than one sample. Times are from the jobs API (`started_at` and `completed_at` of each step).

| Run (workflow version) | Result | Job wall time | Step 15, free the disk | C: free before, after | Needed by the check | Slack over the check | Pester step (step 24) |
|---|---|---:|---:|---|---:|---:|---|
| 50206628879 (old; push, `master`) | **failed at Pester** ("low-space": 29.69 GB free, 29.98 GB must stay) | 19 m 11 s (stopped early) | 7 m 30 s | 24.6, 34.6 GB | 34.0 | **0.6 GB** | 2 m 55 s to the failure; 632 pass, 7 fail |
| 50240669481 (old; push on `45ca1ecd`) | success | 20 m 11 s | 4 m 48 s | 26.8, 37.5 GB | 34.0 | 3.5 GB | 4 m 37 s; 639 pass |
| 50259736313 (old; schedule on `45ca1ecd`) | success | 20 m 40 s | 5 m 39 s | 27.5, 37.5 GB | 34.0 | 3.5 GB | 4 m 47 s; 639 pass |
| **50241202888 (new, #1148 PR)** | **success** | **20 m 51 s** | **6 m 31 s** | **27.5, 49.9 GB** | **38.0** | **11.9 GB** | **4 m 28 s; 639 pass** |
| 50266603085 (new; push on `cc89d87b`) | **in progress** (step 15 done in 6 m 59 s; the Pester step is running) | not yet | 6 m 59 s | log not served until the job ends | 38.0 | | |

- **What #1148 costs.** Step 15 takes **6 m 31 s** against 4 m 48 s and 5 m 39 s on the two green old runs: **+0 m 52 s to +1 m 43 s**, and against the failed run's 7 m 30 s it is 59 s shorter. The job as a whole reads 20 m 51 s against 20 m 11 s and 20 m 40 s: **+11 to +40 s, inside the spread** that the other steps show between runs (the `npm ci` step alone ranges from 44 s to 50 s, "Fetch WinSW and age" from 38 s to 65 s). Through step 23 (everything before Pester) the new run is 16 m 11 s against the failed run's 15 m 59 s, so **+12 s**. Master's own run on `cc89d87b` has the step at 6 m 59 s, which agrees.
- **What it buys.** The runner starts with 24.6 to 27.5 GB free; the old list freed about 10 GB; the new one frees **22.4 GB** (27.5 to 49.9) and passes the stricter check (20 % plus 5 GB later use plus 3 GB margin, 38.0 GB) with **11.9 GB to spare**, where the failed run had 0.6 GB and the green old runs 3.5 GB. At the restore tests the run then holds about 15 GB over the 29.98 GB the restore needs (49.9 less the 4.9 GB the job used, less 29.98). **The step that failed on 18 December, the restore tests' "low-space" stop, is not at risk on the evidence of one new run and the arithmetic**; one green run is one sample, and the last failed run started at 24.6 GB, which gives 47.0 GB after the same deletions (estimate), 9.0 GB over the check.
- **Where the minutes go (new run, from the log's timestamps).** `C:\Program Files (x86)\Android` 6.3 GB in about 2 m 47 s; `C:\hostedtoolcache\windows\CodeQL` 1.2 GB in about 71 s; the rest are under 30 s each (ghcup 4.1 GB in 21 s, Miniconda 1.0 GB in 24 s, Ruby 0.3 GB in 26 s, Go 0.7 GB in 18 s, Python 1.0 GB in 16 s, Strawberry Perl 1.0 GB in 14 s); LLVM, Julia, R, the Selenium folders and the Rust folders take seconds. The folders are removed one after another by `rd /s /q`.
- **Timeout.** The job has `timeout-minutes: 60` (`windows-package.yml:62`); it runs in about 21 minutes, so there is room for a slow runner.
- **Cost.** The job runs on `windows-latest` on every push to `master`, every pull request that touches the paths in the workflow's `paths:` list, and nightly. One or two minutes more on a Windows runner is a small bill, and it is not on the story PRs' required path (the required job is "Stages 1 to 11"). No finding (PRF-NP-04, Info).

## Findings

| ID | Severity | File:line (`cc89d87b`) | NFR | Issue | Why (evidence and estimate) | Suggested fix |
|----|----------|------------------------|-----|-------|-----------------------------|---------------|
| **PRF-NP-01** | Minor (watch, with a written trigger; RISK-060; carries PRF-D-01) | `scripts/lib/js-budget.ts:12,40` (`DEFAULT_LIMIT_BYTES` 200,000; `ROUTE_LIMITS` empty); route `/estimates/[code]` (Stage 11b of master run 50266603012) | NFR-009 | `/estimates/[code]` reads **196,963 B gzip on master's own run for `cc89d87b`: 37 B under DL-613's 197,000 B**. It was 196,963 B at `ec9fb15b`, so **#1146 and #1148 moved it by 0 B**, which is what PRF-D-01 asked the orchestrator to read before the #1146 squash. CI still does not enforce 197,000 (it reads "limit 200,000", headroom 3,037) | **CI** (all 23 route lines identical between the PR run and master's). The margin is smaller than one added class name; the next PR that adds a class string, an import or a `'use client'` file in this route's first load can cross 197,000 B and **no check will fail**; DL-613 (2) sends such a PR to the delivery lead | No code change. Until G8: the orchestrator reads Stage 11b of every PR that touches a file reachable from this route's first load and sends a figure above 196,999 B to the delivery lead. After G8: put the ceiling in `ROUTE_LIMITS`, or make the check print a second line at 197,000 B (PRF-G8-03, PRF-G8-04). **Becomes Major** if a PR merges above 197,000 B without the delivery lead's word |
| **PRF-NP-02** | Minor (evidence, still owed once on the final head; carries PRF-D-02 and G8-C-DEF145CLS) | `lighthouserc.cjs:34-40` (`KEY_SCREENS`, five pages, none of them the Lead's review); baseline readings at H1 in `docs/06-reviews/final-g8/performance.md` ("PRF-G8-01 readings at H1", head `e441cb92`) | NFR-009 | **The Nightly on `cc89d87b` (run 50266727925) does not read the Lead's and Admin's review page.** `lighthouserc.cjs` on `cc89d87b` has the five key screens and `/about` only. The nine `Q-2097-000N` pages and their seeding existed only on the H1 measurement branches (two measurement commits each), so a dispatch of the Nightly on master cannot produce the reading PRF-D-02 asked for. The summary table has **no CLS column** either, so G8-C-DEF145CLS cannot be read from it. The Engineer's page it does read passes (see the table above) | **CI** (the Nightly's log and `lighthouserc.cjs`). The last reading of the Lead's page is H1's (Prepared, 1 and 53 rows: LCP 281 / 305 ms, TBT 28 / 8 ms; CLS 0.000 on every run), taken **before** the previous delta changed the page (second line in two sub-lines, sticky action bar, tile captions). #1146 and #1148 do not touch that page (the new rules need `a[data-part-id]`, which the Lead's row does not carry), so the open question is the same as in the last delta's PRF-D-02, not a new one. By that finding's estimate the page uses a small part of the margin (about +10 to +25 ms of TBT at 500 rows, none the gated rows can feel); the layout point it named (the card's maximum height reads `--sticky-bottom` with a fallback, set after hydration) is still unread for CLS | Dispatch the Nightly on a measurement branch in the H1 form (the branch the H1 reading used, with its two commits for `lighthouserc.cjs` and the seed script), rebased on `cc89d87b`, once, and read Prepared at 1 and 53 rows for LCP, TBT and CLS (the artifact, not the table), and the 500-row Prepared line for PRF-G8-05. **I cannot dispatch it** (read-only). No code change. A TBT over 200 ms at 53 rows, or a non-zero CLS, makes this Major. If the delivery lead decides that the H1 reading stands for the final head, DL-719's rule says a reading stands only when the diff touches no product path on the page; the previous delta did, so that decision is the delivery lead's and should be written down |
| PRF-NP-03 | Info | `src/app/globals.css:504-511` | NFR-009, NFR-011 | The six rules cost nothing on the reference profile and are **unmeasured** on the profile they apply to. The NFR-009 profile is a 360 x 800 touch viewport, so `@media (width >= 1024px) and (pointer: fine)` is false there: the Nightly's 200 / 27 ms on the Engineer's page says the sheet's growth (about 0.3 KB gzip) did not hurt, and says nothing about the wrap. The mouse case has no gated NFR in the PRD (NFR-009 is a phone profile) | **Estimate** (above): 4 or 5 flex items a row, a child-only `:has()`, no script; tens of microseconds a row at most, a few milliseconds at 500 rows, once a layout. Not read by any run | None for G8. If the delivery lead wants a figure, one desktop trace of a drag of the tree's width at 500 visible rows (a browser, so not mine, and not now) would close it; I do not expect a finding from it |
| PRF-NP-04 | Info | `.github/workflows/windows-package.yml:258-302` (step "Free space on drive C") | CI feedback time | The step now removes about 20 folders one after another and takes **6 m 31 s to 6 m 59 s** (old: 4 m 48 s to 7 m 30 s; the old step's time varied by 2 m 42 s from run to run on its own). It frees 22.4 GB where it freed about 10 GB | **CI** (timestamps above). The job total is within the spread of the old runs (+11 to +40 s). The largest single cost is `C:\Program Files (x86)\Android`: 6.3 GB in about 2 m 47 s | None. The step's margin is 11.9 GB; without that one folder the new run would still have had about 5.6 GB over the check (2.7 GB over on the lowest start seen, 24.6 GB), at about 2 m 47 s less. **I would not trim it now:** the failure was 0.6 GB from the line, and CI work is frozen to G8 (section 9 item 4). Not parallelising either: PowerShell 5.1 on the runner has no `ForEach-Object -Parallel` |
| PRF-NP-05 | Info | `tests/e2e/estimate-tree-deep-rows.spec.ts` (+340 / -); `tests/e2e/support/deep-tree.ts` (+103 / -); `tests/e2e/estimate-tree-width-touch.spec.ts` | feedback time | CI wall time of the #1146 PR run: slowest E2E shard (shard 1) **27 m 09 s**, against 24 m 54 s at #1144 (shard 3): about **+2 m 15 s**. Four new or rewritten desktop tests of 13 to 41 s each (log timestamps of #1146's run) are in the shard that took longest. The Nightly's CI-time check reads p95 28 m 02 s, median 24 m 45 s | **CI** (jobs API). The shards are not balanced the same way in the two runs, so the +2 m 15 s is not all the new tests | None: CI feedback work is frozen to G8. Note for the post-G8 CI list (it extends PRF-D-05) |

## Notes on the two Minor findings

- **PRF-NP-01** is the same watch as PRF-D-01 and has now been read on the two runs it asked for: the head of #1146 (196,963 B) and master's `cc89d87b` (196,963 B), after the last delta's seven runs. Nothing in this delta moves it. It stays Minor because the margin is 37 B and no check can fail on it.
- **PRF-NP-02** is not a new problem but a gap in the plan for reading it: the dispatch the orchestrator started on `cc89d87b` is the right run for the **Engineer's** page, which is what #1146 changes, and it passes. It cannot be the run for the **Lead's** page. If the delivery lead accepts the Engineer's reading and H1's Lead reading for G8, I would grade PRF-NP-02 Info with the reason written in the gate record; I will not grade it so myself, because the previous delta's page change is the one that lacks the reading and DL-719 sets the rule.

## Issues for other roles

| To | Issue |
|----|-------|
| orchestrator | PRF-NP-02: the Nightly on master cannot read the Lead's review page. If that reading is wanted on the final head, a measurement branch in the H1 form must be dispatched (I will read the run when it ends). Also: `gh run view --log` for master run 50266603012 will serve the log only after the five E2E shards end; the jobs API serves the finished "Stages 1 to 11b" job now |
| reviewer-quality (not verified by running; read of `globals.css:508-511`) | The two numbers 26 px and 50 px in the new rules are the icon's 18 px, its 8 px gap, and the triangle's 16 px, written as constants in the CSS. If the icon size token changes, the rule does not follow. Not a performance matter |
| product-manager | PRD NFR-009 row: record 197,000 B (DL-613) for `/estimates/[code]` (PRF-G8-04, still open), and say whether the ceiling is to be enforced by the check. The PRD also gives no performance line for a desktop with a mouse (NFR-009 is a phone profile), so the wrap rules and the 500-row drag of the tree's width have no number to be judged against; assumption used here: a drag stays inside one 16 ms frame |

## Hand-off
- Status: COMPLETE
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 2 (PRF-NP-01, PRF-NP-02), Info 3 (PRF-NP-03, PRF-NP-04, PRF-NP-05)
- Byte figure: `/estimates/[code]` **196,963 B gzip** on master's own push run 50266603012 for `cc89d87b` (Stage 11b, job 155038121833): 0 B from `ec9fb15b`, 37 B under 197,000, 3,037 B under CI's 200,000; all 23 route lines identical to the PR run 50236415032
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/performance.md`
- Jira / GitHub updates: none made (read-only `gh run view`, `gh run list` and `gh api` of runs 50266603012, 50236415032, 50266727925, 50241202888, 50206628879, 50240669481, 50259736313 and 50266603085)
- Open questions: none new. PRF-NP-02 needs a decision, or a dispatch, from the orchestrator or the delivery lead
- Risks raised: RISK-060 still reads "37 B left" (PRF-NP-01); no new risk
- Tooling gaps: no browser, no trace: PRF-NP-03's layout cost and the CSS bytes are estimates. Master's Windows package run 50266603085 and the five E2E shards of run 50266603012 had not finished when I wrote this; neither changes a figure above
- Recommended next agent: orchestrator. Decide whether the Lead's page needs its own reading on `cc89d87b` (PRF-NP-02) and, if so, dispatch the measurement branch; keep reading Stage 11b of every PR against 196,999 B (PRF-NP-01)
