# Review Report — FINAL END REVIEW BEFORE G8 (whole product), round 4 — Performance

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review round | 4 of the end review (CLAUDE.md section 9 item 3; DL-706 (2)). Round 3 (`e2483eb6`, 3 Dec) is replaced by this file; its findings are carried below. Rounds 1 and 2: `docs/06-reviews/final/performance.md`, `docs/06-reviews/final-cr01/performance.md` |
| **H0** | `master` **28c6908478e886cc3057a7d34290f40eb3bf1a81** (`28c69084`, #1084; its push run is CI 48463994515, green). `master` has since moved to `c16257db` (#1085): a tests-only diff (114 files under `tests/`, read from `git diff --stat 28c69084 c16257db`); no product file |
| Scope | The whole tree at H0, read with `git show` and `git grep` from the records worktree (no checkout, no build, no browser). In depth: `e2483eb6..28c69084` (68 commits; 103 files under `src/`, one migration, `package.json`, `lighthouserc.cjs`, `scripts/`, `tests/perf/`, `.github/workflows/ci.yml`). Not yet in H0 and read as pull requests: #1090 (type-only, per DL-708) and #1091 (the totals skeleton key; `gh pr diff`). Before G8 I read `H0..frozen` in my area (DL-706 (2)(b)) |
| Date | 2026-12-10 |
| Jira | AQP-1 |
| **Verdict** | **REQUEST CHANGES, on evidence only. No code change is asked for.** No new Blocker or Critical; the code in the delta is sound for the stated volumes. **One Major is open and it is a measurement: PRF-G8-01** (the Lead's and Admin's review page has no NFR-009 or NFR-010 reading on the reference runner; it carries PRF-811-04 and G8-C-PRF811-NFR9). **PRF-F-04 (#575) stays open** as before (the target-host export reading, a waiver candidate). Under section 9 (3) a Major is fixed or waived by the delivery lead before G8 |
| **Re-review at H1 (2026-12-10)** | **APPROVE WITH COMMENTS in my lane. PRF-G8-01 is graded FIXED** (section "PRF-G8-01 readings at H1"): Prepared at 1 and 53 rows reads LCP 281 / 305 ms and TBT 28 / 8 ms on the reference runner, against 2,000 and 200. No code change is asked. **One Major stays open: PRF-F-04 (#575)**, the target-host export reading, a waiver item for the delivery lead at decision 5 (DL-709 (4)); unwaived it keeps this lane at REQUEST CHANGES under section 9 (3). New: PRF-G8-05 (Minor, 500-row watch). The H1 branch run's benchmarkIndex (10.8 % from B0) was 0.8 points outside DL-709 (d)'s band; master accepted it with no re-run and amended the band (DL-719 (3)). **The artifact table (every run, validity check, CLS, server time) is in the report and PASSES** |
| Runs read at H1 | 48473325840 (`7753cdff` branch, head `b8da51a7`, Lighthouse job 148902722501); 48479708495 (H1 branch, head `d11bcace`, job 148923979979); 48479424231 (`master` at H1 `e441cb92`, job 148923036416). "CI feedback time" failed in all three and is frozen until after G8 (not read). The two measure branches are deleted after this reading, once master has ruled on the band (DL-712 (3)) |

## Summary

Since round 3 the server side has not moved: `src/server/{services,repositories,export,http}`, `src/app/api`, `src/lib/estimate` and `src/lib/formula` are byte-identical between `e2483eb6` and H0, so PRF-G-02 and PRF-G-03 stand as they were and nothing new touches the database except one migration (`20261204100000_task_folder_path_free_text`: a CHECK swapped on `tasks`, a table of a few thousand rows at most; no lock concern). The product changes are client work: the Lead's tree column (DEF-174), the leave guard's first-load fallback, the guarded form for every form (DEF-205), and a handful of copy changes. I read each for listeners, timers, per-keystroke work and per-row cost and found nothing that is a defect at the stated volumes.

**What is still missing is evidence, again.** The reference runner read all five key screens inside LCP 2 s and TBT 200 ms on the last scheduled Nightly (9 Dec, `bf40bb4f`, one product PR behind H0; run 48304847975, benchmarkIndex 2520, 2.9 % from B0), and the capacity run is green on every line. But (1) the page with the most client cost, the Lead's and the Admin's review (`/estimates/[code]` as Lead or Admin), is not one of the pages the Nightly measures, and has never been read on the reference runner at any size (PRF-G8-01); (2) the cost view's TBT has no usable margin on a runner at B0 speed: the same code read 207 ms and 165 ms on two nights (PRF-G8-02, DEF-200); (3) `/estimates/[code]` is **110 B** under its 197,000 B ceiling (DL-613) and the byte check reads only the Admin's response (PRF-G8-03, PRF-G8-04). The NFR-009/010 reading plan, which waits for H1, is in its own section below. It has not been taken.

I ran nothing against the product. Figures are labelled **CI** (read from a job log), **PR** or **DL** (read from a pull request or a decision log entry; measured by someone else), **read** (from the code) and **estimate**.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 new, evidence only (PRF-G8-01, which carries PRF-811-04). Carried and open: PRF-F-04 (#575) |
| Minor | 2 new (PRF-G8-02, PRF-G8-03). Carried and unchanged: PRF-G-02, PRF-G-03, PRF-F-03 (watch), PRF-F-07 to F-12, PRF-C-02, PRF-C-03 |
| Info | 1 new (PRF-G8-04). Carried: PRF-G-04 to G-07, PRF-F-13, F-14, PRF-C-04 to C-07 |

**At H1 (2026-12-10):** Blocker 0, Critical 0. Major: PRF-G8-01 is **Fixed**; one Major stays open, PRF-F-04 (#575, waiver candidate). Minor: PRF-G8-02, PRF-G8-03 and the new **PRF-G8-05**. Info: PRF-G8-04. The table above is the count at H0.

## Checks Run

| Check | Command or source | Result |
|-------|-------------------|--------|
| Delta, server | `git diff --stat e2483eb6 28c69084 -- src/server/services/cost-details-service.ts src/server/services/input-change-audit.ts src/server/repositories src/server/export src/app/api src/server/http src/lib/estimate src/lib/formula` | Empty. The server and the calculation engine did not change |
| Delta, client and config | `git diff --stat e2483eb6 28c69084 -- src prisma package.json next.config.ts public` | 103 files under `src/`; `package.json` +1 line (`overrides.exceljs.unzipper` 0.12.4, a security pin: the export bundle marks `@aws-sdk/client-s3` external, `scripts/lib/export-worker-bundle.ts`); one migration; no `next.config.ts` change; no new runtime dependency |
| Migration | `git show 28c69084:prisma/migrations/20261204100000_task_folder_path_free_text/migration.sql` | One transaction, `DROP CONSTRAINT` then `ADD CONSTRAINT ... CHECK` on `tasks`: a scan of the table under a short exclusive lock. `tasks` holds hundreds of rows a quarter at the stated volume (NFR-011), so well under a second. Fine |
| First-load JS, Stage 11b | CI run 48463994515 (push on H0), job 148871202510, "JS budget" step | Table below. All 24 rows pass 200,000 B |
| NFR-009 | Scheduled Nightly 48304847975 (`bf40bb4f`), job 148306417302; the five earlier schedule runs and two PR-event runs of the same workflow, for the trend | Tables below |
| NFR-010, NFR-011 | Same run, job 148306417378 "Capacity and latency" | Table below. Green |
| #1091 and #1090 | `gh pr diff 1091`; `gh pr view 1090` | #1091: `data-recalculating={busy}` on the button (`recalculate-button.tsx:100`) and the `:has()` key in `figure-tiles.tsx`; a CSS key on one attribute instead of any `aria-busy`, so the style rule is narrower. #1090: a type, no emitted code (DL-708) |
| Whole-product greps at H0 | `git grep` for `memo(` in `src/components`; for `await` inside `for` in `src/server`; for `xlsx.load`/`formData()` in `src` | `memo(`: 0 hits (PRF-F-07 stands). One `await` per field in `estimate-inputs.ts:200` (a save names the one material field and one treatment field: at most two keyed reads) and one `createMany` per 500 rows in `calculation-repository.ts:268-283` (batched). No workbook is read anywhere: the only upload is one picture under a hard cap (`upload.ts`). There is no import in Release 1 (CR-04 is planned, #998) |
| Run, EXPLAIN, Lighthouse, build, browser | Not run. The brief forbids a local browser, build or worktree | n/a |

## First-load JavaScript per route (CI, gzip, `/estimates/[code]` ceiling 197,000 B, all others 200,000 B)

Stage 11b, run 48463994515 at H0. The route list is the 24 rows the check measures; the measuring role is the Admin only (PRF-G8-03).

| Route | e2483eb6 (round 3) | **H0** | Headroom to 200,000 | Note |
|---|---:|---:|---:|---|
| `/estimates/[code]` | 193,941 | **196,890** | 3,110 | **110 B under DL-613's 197,000 B**; 1,110 B under RISK-020's 198,000 B trigger. The PRD still says 194,000 B (PRF-G8-04) |
| `/queue` | 194,251 | **195,445** | 4,555 | 2,555 B under 198,000 B |
| `/masters/materials` | 192,386 | 192,920 | 7,080 | |
| `/assign` | 185,358 | 187,698 | 12,302 | |
| `/masters/customers/[id]` | 185,934 | 187,224 | 12,776 | |
| `/masters/customers` | 182,088 | 182,619 | 17,381 | |
| `/estimates/[code]/costs/[slNo]` | 168,521 | 169,040 | 30,960 | |
| `/about` (shell baseline) | 164,348 | 164,867 | 35,133 | |

## NFR readings in CI (read, not run by me)

**Lighthouse reference run, Wi-Fi profile, median of 5 (CI, job 148306417302, `bf40bb4f`, Chromium 158, benchmarkIndex 2520, 2.9 % from B0 2,594.5). Limits LCP 2,000 ms, TBT 200 ms.**

| Page (role) | LCP ms | TBT ms | Same page 30 Nov (LCP / TBT) | Margin on TBT |
|---|---:|---:|---|---|
| `/queue` (Admin) | 299 | 15 | 320 / 13 | 92 % |
| `/assign` (Admin) | 296 | 0 | 305 / 2 | 100 % |
| `/masters/customers` (Admin, 500 customers) | 292 | **93** | 292 / 86 | 53 % (PRF-F-03's line is 100) |
| `/estimates/Q-2099-0001` (**Engineer**, 500 parts) | 205 | 72 | 208 / 108 | 64 % |
| `/estimates/Q-2099-0002/costs/1.1.1` (Admin) | 376 | **165** | 386 / 129 | **17 %** |
| `/about` (reported) | 210 | 0 | | |

**The cost view and the runner's speed (CI, scheduled and PR-event runs of the same workflow).** TBT is a sum over long tasks, so it moves sharply with the machine. The log prints each run's benchmarkIndex (BI); B0 is 2,594.5.

| Run | Head | BI | Cost view TBT | Customers TBT | Engineer workspace TBT |
|---|---|---:|---:|---:|---:|
| Nightly 47246088132 (4 Dec) | `8b7edb73` | 2,901 | 79 | 69 | 48 |
| Nightly 47502045507 (5 Dec) | `7d256244` | 2,835 | 86 | 63 | 32 |
| Nightly 47630014063 (6 Dec) | `739ee091` | 2,849 | 82 | 64 | 32 |
| Nightly 47793800349 (7 Dec) | `202c3633` | 2,911 | 106 | 63 | 35 |
| PR-event 47979846002 (8 Dec) | `c553db69` | 1,922 (not comparable) | 159 | 193 | 69 |
| **Nightly 48053862788 (8 Dec)** | `cbd917bf` | 2,423 | **207 (miss; DEF-200)** | 98 | 44 |
| PR-event 48215725756 (9 Dec) | `84ae21ff` | 2,011 | 183 | 168 | 88 |
| **Nightly 48304847975 (9 Dec)** | `bf40bb4f` | 2,520 | **165** | 93 | 72 |

**Capacity and latency (CI, job 148306417378, 4 vCPU Xeon 6975P-C, 15.3 GB, Node 22.23.5; 25 users, think time 1,000 ms, limit 500 ms).**

| Line | p50 / p95 / max ms | 30 Nov p95 (round 3) | Result |
|---|---|---|---|
| queue (300 tasks) | 6 / 9 / 18 | 14 | pass |
| tree (500 parts, 95.7 KB) | 20 / 34 / 67 | 40 | pass |
| part form | 5 / 7 / 13 | 8 | pass |
| cost details | 22 / **37** / 81 | 21 | pass (PRF-G-02 estimate was +30 to 60 ms; measured +16 ms) |
| part save | 10 / 13 / 20 | 18 | pass |
| customers list (500 x 50 rates) | 36 / 80 / 134 | 73 | pass |
| one customer (page) | 60 / 133 / 207 | not in round 3 | pass |
| costs (review, extra): 147.4 KB, the whole review's figures | 29 / 69 / 161 | not in round 3 | reported |
| **during a 500-part export**: queue / tree / part form / cost details | p95 138 / **244** / 26 / **200**; max 175 / 291 / 173 / 261 | 206 / 396 / 79 / 207 | pass; tree at 49 % of the limit (was 79 %) |
| 50 users (reported): queue / tree / part form / cost details / part save / costs | p95 16 / 40 / 10 / 40 / 25 / 104 | 81 / 95 / 33 / 53 / 93 | no errors in 2,000 requests a line |
| 500-part export, 17 in series (50 with a 199 KB picture) | 1,657 / 2,080 / 2,080 | 1,448 / 1,717 | reported |
| own-password change | 98 / 103 / 105 | | reported against 1,000 ms |

## Findings

| ID | Severity | File:line (28c69084) | NFR | Issue | Why (evidence and estimate) | Suggested fix | GitHub |
|----|----------|----------------------|-----|-------|-----------------------------|---------------|--------|
| **PRF-G8-01** | **Major** (evidence; carries PRF-811-04 and G8-C-PRF811-NFR9; **not a code change**) | `src/app/(portal)/estimates/[code]/page.tsx:75-86` (the Lead's and Admin's branch); `review-page.tsx:83-110`; `src/components/features/estimate-review-edit/review-edit-shell.tsx:22`; `lighthouserc.cjs:35-41` (`KEY_SCREENS` holds the Engineer's workspace, not this page); `tests/perf/load/scenarios.ts:121` (the capacity run reads the API lines, not the page route) | NFR-009, NFR-010, NFR-011 | **The Lead's and Admin's review page has no NFR-009 or NFR-010 reading on the reference runner, at any size.** It is the page with the most client work (the read-only tree and form are drawn on the server, then the editing island and the part form replace them, `review-edit-shell.tsx:22-23`), and its rows are shipped twice (the server tree and the island's `nodes` prop; PRF-811-05, deferred to #842). The Nightly does not measure it (DL-455 (5): frozen by section 9 (4)). The owed readings are G8-C-PRF811-NFR9 (Prepared, 1 and 53 rows), G8-C-DEF145CLS and DL-463 (3) (Draft, Prepared, Approved, against `7753cdff`); a breach where `7753cdff` meets it is a Sev-2 that blocks G8 | **DL** (relayed lane readings, this PC, 4x CPU, interleaved, noisy): TBT at 1 row 186 ms and at 53 rows **750 ms** (DL-515); the baseline `7753cdff` read 384 ms on the same machine (DL-455), so the PC cannot grade the 200 ms line (DL-455 (2)). Server time of the page: 53 rows 104 ms, 201 rows 217 ms (pr-806-combined, PR-measured); statements per render are identical at 53 and 201 rows (102 and 117: no N+1). **Estimate** (linear on those two points, about 0.76 ms a row): about 0.4 to 0.5 s of server time for a single user at 500 rows, which is the NFR-011 ceiling, with no reading and no 25-user line (the load plan has none for the page route; DL-455 says this PC cannot grade it). **Estimate** only; the real size of a Lead's estimate is unknown (the PRD gives 500 nodes as the cap, not a typical size) | Take the reading (plan below) at H1: five key screens and the capacity run from a dispatched Nightly; the Lead's page at 1, 53 and 500 rows (500 rows is the seeded `Q-2099-0002`, already Prepared and calculated, as the Admin) in Draft, Prepared and Approved. If TBT is over 200 ms at 53 rows the question is already written (g8-readiness-decisions, decision 4): accept for R1 with #831 first after G8, or build #831 now. If the 500-row server time is over 500 ms, state it as a known limit (estimates above about 300 rows) or trim the second copy of the rows (PRF-811-05) after G8 | #1096 (new; links #831, #842, DL-463, DL-478). **Graded Fixed at H1** (readings section) |
| PRF-G8-02 | Minor (watch, with a written trigger) | `src/app/(portal)/estimates/[code]/costs/[slNo]/page.tsx:36-41`; `lighthouserc.cjs:39` | NFR-009 | The cost view's TBT has no usable margin on a runner at B0 speed. The same code read **207 ms** (BI 2,423, 8 Dec, the Nightly that failed: DEF-200, #1033) and **165 ms** (BI 2,520, 9 Dec); it read 79 to 106 ms on four nights at BI 2,835 to 2,911. The product between those nights changed only in the forms layer (#1060) and the Lead's tree column, not in the cost view's own files | **CI** (table above). The pass of 9 Dec has 17 % margin and the page misses at a 3 % slower runner. **Hypothesis, not measured:** the page draws one link row per part of the whole tree on the server (`getTree` at `:41`, 500 rows at the planning volume, PRF-G-02 (b)), so parse, style and layout of about 15,000 elements land inside the 4x-throttled load; the shell alone (`/about`) reads 0 ms | The reading plan covers it (a dispatched Nightly at H1, then DEF-200's closure terms: a pass at median of 5 and the next two Nightlies passing). If the next scheduled Nightly misses, read the report's long tasks from the job artifact (DL-652 (6)) before any change. A cheap candidate if it is rendering cost: `content-visibility: auto` with `contain-intrinsic-size` on the tree's row items. **Becomes Major** (DL-251) if the median at H1 or the frozen head, on a run whose BI is within 10 % of B0, is above 200 ms | #1033 (existing, DEF-200; I add a comment) |
| PRF-G8-03 | Minor | `scripts/check-js-budget.ts:42-50` (`credentialsFor` returns a sign-in for the Admin only); `scripts/lib/js-budget-routes.ts:43,103-118` (a route is measured as every role the manifest allows that the check can sign in as) | NFR-009 | The byte check reads `/estimates/[code]` as the **Admin only**, so what it sums is the review's first load. The Engineer's workspace (`page.tsx:61-72`, a static import of `EstimateWorkspace`) is never summed, though NFR-009 says "100 % of routes". The Engineer is the main user of the page | **Read.** In effect it passes: the Nightly reads the Engineer's page at LCP 205 ms and TBT 72 ms on 500 parts (CI). But the 197,000 B ceiling and the 110 B headroom are for one of the two scripts sets of the route, and DL-468 (3)'s trim (the row toolbar) touches code the Engineer's tree uses | After G8: give the check an invented Engineer (the Lighthouse seed already makes one) so the largest of the roles counts, as the function already supports. Before G8: I read the Engineer page's script bytes from the Nightly's Lighthouse report with the reading (no code) | none (Minor; D7 list) |
| PRF-G8-04 | Info | `docs/02-product/prd.md` NFR-009 row (v0.75: "194,000 B ... time-limited to the G8 release"); DL-584 (195,100 B), DL-613 (197,000 B) | NFR-009 | The ceiling for `/estimates/[code]` is 197,000 B by the delivery lead's word (DL-613), and H0 reads 196,890 B (110 B under). The PRD, architecture and release plan still say 194,000 B. #1091 adds one attribute to a client file (`recalculate-button.tsx:100`) and changes class strings in a server file; **estimate** +15 to +40 B gzip, so the pull request's own Stage 11b must be read by hand before its squash (DL-613 (2)); a figure over 197,000 B goes back to the delivery lead | **CI**: 196,890 B at H0. **Read**: DL-613 (2): "any later PR that would take the page above 197,000 B goes back to the delivery lead" | The orchestrator reads Stage 11b of #1091's run (48468267801 was in progress) before the squash. Product-manager: put 197,000 B (DL-613) and its after-G8 recovery (PG-FIRSTLOAD) in the PRD's NFR-009 row at the records pass. No code | none |
| PRF-G8-05 | Minor (watch, with a written trigger) | `src/app/(portal)/estimates/[code]/page.tsx:75-86`; `review-page.tsx:83-110`; `lighthouserc.cjs` `LEAD_REVIEW_PAGES` (measure branches only) | NFR-009, NFR-011 | At the NFR-011 ceiling of 500 rows the Lead's and Admin's review page is over the 200 ms TBT line in all three states, at H1 and at `7753cdff`. Not gated (DL-709 (e)); not a regression | **CI** (run 2, job 148923979979; run 1, job 148902722501; Wi-Fi, median of 5): TBT at H1 **388 / 415 / 360 ms** (Draft / Prepared / Approved), at `7753cdff` 252 / 323 / 400 ms; LCP 371 to 427 ms. **Estimate** (straight line through the 53- and 500-row points): TBT crosses 200 ms at about 260 rows at H1 and at 330 to 410 rows at `7753cdff`. **Hypothesis, not read:** the rows are drawn by the server and again by the island (PRF-811-05, #842). The typical size of a Lead's estimate is unknown (PRF-F-09) | Read the long tasks of the 500-row reports from the artifacts (needs the orchestrator's word), then choose between `content-visibility: auto` with `contain-intrinsic-size` on the tree's row items and removing the second copy of the rows (#842). Until then, state "estimates above about 250 rows read slowly on a phone profile" in decision 5's known limits and the release notes. **Becomes Major** if the product-manager or the delivery lead expects Lead estimates above about 250 rows | none yet (Minor; D7 list) |

### Notes on PRF-G8-01

- **Why this is one finding.** PRF-811-04 (Major, DL-478 B, open to G8), G8-C-PRF811-NFR9, G8-C-DEF145CLS and DL-463 (3)'s Sev-2 rule all ask for the same missing reading. Master tracks them; none had a GitHub issue. The 500-row size is the only addition.
- **What the data already says, and what it does not.** Lane 2's pairs show #811 lower than `master` on TBT at both sizes (DL-515), and DL-515 itself says "indicative only". An absolute number from this PC cannot pass or fail NFR-009 (DL-455 (2)). The reference is the runner.
- **Expected outcome (estimate, not a reading).** At 53 rows the PC's 750 ms is 3.7 times the limit; the runner is faster than the PC by an unknown factor. Decision 4 in `g8-readiness-decisions.md` is written for this case and is "expected to fire". I would ask it as soon as the reading is in.

## PRF-G8-01 readings at H1 (taken 2026-12-10)

**Grade under DL-709 (e): FIXED, closed on evidence. NFR-009 is met at both gated states.** Prepared, 1 row: LCP **281 ms**, TBT **28 ms**. Prepared, 53 rows: LCP **305 ms**, TBT **8 ms**. The lines are LCP 2,000 ms and TBT 200 ms, so the page uses 14 % and 15 % of the LCP line and 14 % and 4 % of the TBT line. `7753cdff` read 242 / 0 ms and 293 / 7 ms. The cost of the Lead's and Admin's editing, set against the page before it, is **+28 ms of TBT at 1 row and +1 ms at 53 rows**. Nothing the DL-463 (3) Sev-2 rule or DL-478's breach rule names has fired. **Nothing is left open in it:** the H1 branch run's benchmarkIndex is 0.8 points outside DL-709 (d)'s 10 % band, which master accepted with no re-run (DL-719 (3), "What qualifies the grade", item 1), and the artifact table (every run, validity check, CLS, server time) is in "Every run, and the checks DL-719 asks for" below.

These are CI readings, read from job logs. I ran nothing against the product.

### The three runs

| # | Run | Ref and head | Lighthouse job | Job time | benchmarkIndex (B0 2,594.5), Wi-Fi / Slow 4G | Use |
|---|-----|--------------|----------------|----------|---------------------------------------------|-----|
| 1 | 48473325840 (`workflow_dispatch`) | `measure/prf-g8-01-7753cdff`, head `b8da51a7` (two measurement commits on `7753cdff`) | 148902722501 | 27 min | **2832 (9.2 %) / 2845 (9.6 %)**, in band | The comparison |
| 2 | 48479708495 (`workflow_dispatch`) | `measure/prf-g8-01-h1`, head `d11bcace` (two measurement commits on `e441cb92`) | 148923979979 | 27 min | **2876 (10.8 %) / 2862 (10.3 %)**, **just outside** the 10 % band | The reading of record for the Lead's page |
| 3 | 48479424231 (`workflow_dispatch`) | `master`, head `e441cb92` (H1, #1091's squash) | 148923036416 (capacity job 148923036501) | 12 min | **2826 (8.9 %) / 2820 (8.7 %)**, in band | The standard key-screens reading at H1 |

- **Same edits on both branches.** `gh api compare` gives, for both, 2 commits ahead, 0 behind, the same two files (`lighthouserc.cjs` +17/-1, `scripts/seed-lighthouse-data.ts` +83/-1). Profiles, throttling, runs, assertions and budgets were not touched (DL-709 (b)). Both Lighthouse jobs ended green and show "Runs 5" on every page; the log has no error lines from the Lighthouse step.
- **"CI feedback time" failed in all three runs.** It fails on every scheduled master Nightly too; that measurement is frozen until after G8 (DL-286, section 9 (4)). Not read, not counted. Every other job was green.
- **Where the figures come from.** The summarise-lighthouse table at the end of each Lighthouse job. It prints only the **median of 5** per page, for Wi-Fi (the pass-or-fail profile) and Slow 4G (reported). **It has no CLS column and no per-run figures.** Both are in the `lighthouse-reports` artifacts (run 1: 52.9 MB; run 2: 43.3 MB; run 3: 20.2 MB). Runs 1 and 2 were downloaded under DL-719 (5) and DL-720 and are read in "Every run, and the checks DL-719 asks for" below; run 3's was not needed.
- **Page key (as the Admin).** `Q-2097-0001` 1 row Draft; `-0002` 1 row Prepared; `-0003` 1 row Approved; `-0004` 53 rows Draft; `-0005` 53 rows Prepared; `-0006` 53 rows Approved; `-0007` 500 rows Draft; `-0008` 500 rows Prepared; `-0009` 500 rows Approved (`lighthouserc.cjs`, `LEAD_REVIEW_PAGES`). The Approved pages carry the Admin's approval controls (DL-710 (1)). The gated states render the same for the Lead and the Admin (DL-710 (1)).
- **Older code, as the log shows it.** Run 1 reads `/` as the baseline page (not `/about`) and the cost view at `costs/1` (not `costs/1.1.1`). Those two rows are not comparable across runs 1 and 2; the Lead's pages are.

### Run 1: `7753cdff` branch (comparison), median of 5, ms

| Page | LCP Wi-Fi | TBT Wi-Fi | LCP Slow 4G | TBT Slow 4G |
|---|---:|---:|---:|---:|
| `/` (baseline) | 190 | 18 | 630 | 0 |
| `/assign` | 293 | 0 | 953 | 0 |
| `Q-2097-0001` 1 row, Draft | 240 | 0 | 788 | 0 |
| **`Q-2097-0002` 1 row, Prepared (gated)** | **242** | **0** | 791 | 0 |
| `Q-2097-0003` 1 row, Approved | 241 | 0 | 790 | 0 |
| `Q-2097-0004` 53 rows, Draft | 285 | 0 | 841 | 5 |
| **`Q-2097-0005` 53 rows, Prepared (gated)** | **293** | **7** | 825 | 5 |
| `Q-2097-0006` 53 rows, Approved | 295 | 8 | 847 | 2 |
| `Q-2097-0007` 500 rows, Draft | 346 | 252 | 1162 | 267 |
| `Q-2097-0008` 500 rows, Prepared | 434 | 323 | 1459 | 347 |
| `Q-2097-0009` 500 rows, Approved | 433 | 400 | 1532 | 407 |
| `Q-2099-0001` (Engineer, 500 parts) | 190 | 49 | 630 | 41 |
| `Q-2099-0002/costs/1` (cost view) | 413 | 66 | 1248 | 114 |
| `/masters/customers` | 291 | 81 | 1100 | 73 |
| `/queue` | 312 | 1 | 970 | 2 |

### Run 2: H1 branch (reading of record for the Lead's page), median of 5, ms

| Page | LCP Wi-Fi | TBT Wi-Fi | LCP Slow 4G | TBT Slow 4G |
|---|---:|---:|---:|---:|
| `/about` (baseline) | 201 | 0 | 638 | 0 |
| `/assign` | 293 | 0 | 953 | 0 |
| `Q-2097-0001` 1 row, Draft | 287 | 37 | 837 | 32 |
| **`Q-2097-0002` 1 row, Prepared (gated)** | **281** | **28** | 810 | 29 |
| `Q-2097-0003` 1 row, Approved | 275 | 9 | 835 | 10 |
| `Q-2097-0004` 53 rows, Draft | 290 | 38 | 976 | 5 |
| **`Q-2097-0005` 53 rows, Prepared (gated)** | **305** | **8** | 979 | 4 |
| `Q-2097-0006` 53 rows, Approved | 291 | 1 | 977 | 0 |
| `Q-2097-0007` 500 rows, Draft | 371 | **388** | 1415 | 366 |
| `Q-2097-0008` 500 rows, Prepared | 426 | **415** | 1866 | 418 |
| `Q-2097-0009` 500 rows, Approved | 427 | **360** | 1864 | 348 |
| `Q-2099-0001` (Engineer, 500 parts) | 195 | 21 | 642 | 26 |
| `Q-2099-0002/costs/1.1.1` (cost view) | 376 | 93 | 1184 | 97 |
| `/masters/customers` | 291 | 60 | 1101 | 55 |
| `/queue` | 295 | 3 | 956 | 3 |

### Run 3: `master` at H1 (`e441cb92`), the standard KEY_SCREENS reading, median of 5, ms

| Page | LCP Wi-Fi | TBT Wi-Fi | Line (LCP / TBT) | Result | LCP Slow 4G | TBT Slow 4G |
|---|---:|---:|---|---|---:|---:|
| `/queue` (Admin) | 295 | 5 | 2,000 / 200 | pass | 968 | 7 |
| `/assign` (Admin) | 294 | 0 | 2,000 / 200 | pass | 956 | 0 |
| `/masters/customers` (Admin, 500 customers) | 291 | **32** | 2,000 / 200 (watch 100, PRF-F-03) | pass | 1101 | 55 |
| `/estimates/Q-2099-0001` (Engineer, 500 parts) | 210 | 45 | 2,000 / 200 | pass | 645 | 85 |
| `/estimates/Q-2099-0002/costs/1.1.1` (Admin) | 374 | **105** | 2,000 / 200 | pass (48 % TBT margin) | 1188 | 82 |
| `/about` (reported) | 197 | 6 | | | 644 | 0 |

**Part 1 at H1 passes.** All five key screens are inside both lines at benchmarkIndex 2826 (8.9 % from B0, in band). Capacity job 148923036501 is green: 25 users, p95 queue 10, tree 36, part form 7, cost details 35, part save 13 ms (limit 500), customers list 65, one customer 124, 0 errors in 1,000 requests a line; 50 users (reported) 0 errors; during a 500-part export p95 queue 134, tree 209, part form 39, cost details 137 ms, all inside 500; export p50 1,645 ms, p95 1,794 ms (17 in series, reported). Closes G8-C-NFR9 and the NFR-010 and NFR-011 lines at H1 (the reading stands for the frozen head under DL-706 (2)(e)) (PRF-G-02's estimate stays measured: cost details p95 35 ms). The cost view's 105 ms is inside the 79 to 106 ms that four nights read at benchmarkIndex 2,835 to 2,911; its TBT margin is 48 % at this index, against 17 % on 9 Dec at index 2,520. PRF-G8-02 stays Minor and its trigger (median over 200 ms at in-band benchmarkIndex) has not fired. It counts as one of the three passes DEF-200's closure terms ask for (DL-652 (6)): the median at H1, then the next two Nightlies.

### H1 against `7753cdff`, the Lead's and Admin's review page (Wi-Fi first, then Slow 4G; ms; "+" means H1 is higher)

| State | Rows | LCP `7753cdff` | LCP H1 | LCP change | TBT `7753cdff` | TBT H1 | TBT change |
|---|---:|---:|---:|---:|---:|---:|---:|
| Draft | 1 | 240 | 287 | +47 | 0 | 37 | +37 |
| **Prepared (gated)** | **1** | **242** | **281** | **+39** | **0** | **28** | **+28** |
| Approved | 1 | 241 | 275 | +34 | 0 | 9 | +9 |
| Draft | 53 | 285 | 290 | +5 | 0 | 38 | +38 |
| **Prepared (gated)** | **53** | **293** | **305** | **+12** | **7** | **8** | **+1** |
| Approved | 53 | 295 | 291 | -4 | 8 | 1 | -7 |
| Draft | 500 | 346 | 371 | +25 | 252 | 388 | +136 |
| Prepared | 500 | 434 | 426 | -8 | 323 | 415 | +92 |
| Approved | 500 | 433 | 427 | -6 | 400 | 360 | -40 |

| Slow 4G (reported) | Rows | LCP `7753cdff` | LCP H1 | LCP change | TBT `7753cdff` | TBT H1 | TBT change |
|---|---:|---:|---:|---:|---:|---:|---:|
| Draft | 1 | 788 | 837 | +49 | 0 | 32 | +32 |
| Prepared | 1 | 791 | 810 | +19 | 0 | 29 | +29 |
| Approved | 1 | 790 | 835 | +45 | 0 | 10 | +10 |
| Draft | 53 | 841 | 976 | +135 | 5 | 5 | 0 |
| Prepared | 53 | 825 | 979 | +154 | 5 | 4 | -1 |
| Approved | 53 | 847 | 977 | +130 | 2 | 0 | -2 |
| Draft | 500 | 1162 | 1415 | +253 | 267 | 366 | +99 |
| Prepared | 500 | 1459 | 1866 | +407 | 347 | 418 | +71 |
| Approved | 500 | 1532 | 1864 | +332 | 407 | 348 | -59 |

**What the comparison says.**

- **At the two gated states the editing costs almost nothing on this profile:** +28 ms of TBT at 1 row (a fixed cost per page, the island's code mounting, which is what DL-477 (1) read from the other side) and +1 ms at 53 rows. LCP moves by +39 and +12 ms. DL-463 (3) asks for no breach where `7753cdff` meets the line: `7753cdff` meets it everywhere at 1 and 53 rows and so does H1.
- **At 500 rows both heads are over 200 ms of TBT** (see PRF-G8-05). H1 against `7753cdff`: Draft +136, Prepared +92, Approved -40 ms. So most of the 500-row cost was already in the page before editing existed.
- **Slow 4G LCP rises with size** (+130 to +154 ms at 53 rows; +253 to +407 ms at 500 rows), where Wi-Fi LCP does not. A transfer-bound change fits a second copy of the rows in the page (PRF-811-05, #842) and the island's chunk; **that is a hypothesis**, not read. At 500 rows Prepared and Approved on Slow 4G read 1,866 and 1,864 ms, 93 % of 2,000 ms. Slow 4G is reported only (DL-709 (e)); I state the figure so it is not a surprise.
- **CLS is not in the log** (above), so the before-and-after CLS comparison is not made.

### What qualifies the grade

1. **The H1 branch run is just outside the benchmarkIndex band.** DL-709 (d): each run's index must be within 10 % of B0 2,594.5, "or it is re-run once. If it is still out of band, the figures are reported with the BI and come to master; they are not graded silently." Run 2 reads 2,876 (10.8 %) on Wi-Fi and 2,862 (10.3 %) on Slow 4G. Runs 1 and 3 are in band. **I grade it openly and ask master to rule on the band, because the rule is master's.** My reasons it cannot change the grade: (a) a higher index is a faster machine, so the run was a little faster than the reference, and a faster runner reads TBT low, by at most about its 10 % (an **estimate**: a median of 28 ms would be about 31 ms and 8 ms about 9 ms at B0 speed), against a line of 200 ms; (b) the margins are 7 times (TBT at 1 row), 25 times (TBT at 53 rows) and 6.6 times (LCP); (c) the pages that runs 2 and 3 share (the same code) read alike: `/assign` 293 / 0 and 294 / 0, `/queue` 295 / 3 and 295 / 5, customers 291 / 60 and 291 / 32; the Engineer page, 195 / 21 and 210 / 45, shows the spread between two runs of the same code. A re-run costs about 28 minutes of CI; DL-712 clears at most two dispatches per branch and words the second as the split case, so a re-run for the band needs the coordinator's word. **Master ruled (DL-719 (3)): accepted with no re-run, and DL-709 (d) is amended for a run on the fast side. Scaled by index / B0 (1.109), TBT 28 to 31.0 ms and 8 to 8.9 ms against 100; LCP 281 to 312 ms and 305 to 338 ms against 1,000: all pass.**
2. **The reading is valid for the editing island.** The island's code is requested as soon as the shell has mounted (`review-edit-shell.tsx`, `loadEditor`, `useLazyComponent(loadEditor, true)` at `e441cb92`), so its mount falls inside the load window that TBT covers; the TBT of the 500-row pages rises with the rows and the 1-row pages show the island's fixed cost (+9 to +37 ms), so the page's work is being captured. **The PC's absolute figures (DL-515: 750 ms at 53 rows; DL-455: 384 ms at the baseline) are two orders of magnitude above the runner's (8 and 7 ms).** I cannot explain the factor from these logs. DL-455 (2) already says the PC cannot grade the 200 ms line, and the two sets of figures do agree that the page is cheap at 1 row and expensive at 500; the runner is the reference. I do not use the PC figures for the grade.
3. **Not in the log; read from the artifacts (DL-719 (5), DL-720):** every run's own figures, CLS and the page's server time. See "Every run, and the checks DL-719 asks for". They confirm the grade: no single run reaches a line, CLS is zero, and the validity check passes.
4. **The reading stands for the frozen head** if `git diff e441cb92..frozen` touches none of `src/`, `prisma/`, `public/`, `package.json`, the lockfile, `next.config.*` or the Docker files (DL-706 (2)(e)). Otherwise it is taken again.

### PRF-G8-01: grade, effect on decision 4, and what holds G8

- **Grade: Fixed.** The reading owed by DL-478 (G8-C-PRF811-NFR9) and DL-709 (e) is taken on the reference runner, on the agreed profile, at the release head, and it is a pass at both gated states with wide margins. The two things that stay open inside it are reporting items (per-run figures; CLS) and the band formality in item 1.
- **Decision 4** (`g8-readiness-decisions.md`) is written for a reading over 200 ms. **On this evidence its trigger has not fired, for the Lead's review page or for any key screen** (run 3). That is master's ruling to make; I recommend the question is not put on these readings, and that the 500-row limit below goes into decision 5's list of known limits instead.
- **No fix is asked. PRF-G8-01 does not hold G8.** The smallest fix I would have recommended had it missed (#831, the editor loaded once the page is idle) stays the first item after G8 on the delivery lead's own decision (DL-478, G8-C-831); the readings do not change that, and they do not make it urgent for the 1-row and 53-row sizes.
- **NFR-010 for the page route** stays a known gap: the capacity run reads the API lines the page uses (all inside 500 ms) and not `GET /estimates/[code]`; the load script is tooling under section 9 (4). Unchanged from H0.

### Every run, and the checks DL-719 asks for (read from the artifacts, 2026-12-10)

**Source and handling.** The `lighthouse-reports` artifacts of run 48479708495 (H1 branch) and run 48473325840 (`7753cdff` branch), unzipped into my scratchpad (`art-h1`, `art-7753-dl`; the cleared download, DL-720). I read only the `*.report.json` files, with Node: numbers and one URL path per report. Nothing in them was run or opened, and no report file is in the repo. The folders stay until the delivery lead deletes them after G8 (DL-720 (3)). Every median in this section equals the log table's: all 15 Wi-Fi pages of both runs, and the nine Lead pages on Slow 4G. Each head has 15 pages x 5 runs on each profile, and none has a runtime error or a redirect.

**(i) Every run of the gated pages, in the order they ran (ms; the median is in bold).**

| Page | Head | Profile | LCP, five runs | TBT, five runs |
|---|---|---|---|---|
| `Q-2097-0002` 1 row, Prepared | H1 | Wi-Fi | 281 / 281 / 287 / 299 / 258 (**281**) | 77 / 25 / 20 / 33 / 28 (**28**) |
| `Q-2097-0002` 1 row, Prepared | `7753cdff` | Wi-Fi | 243 / 242 / 240 / 243 / 239 (**242**) | 0 / 0 / 0 / 0 / 0 (**0**) |
| `Q-2097-0005` 53 rows, Prepared | H1 | Wi-Fi | 291 / 305 / 305 / 305 / 304 (**305**) | 8 / 2 / 12 / 104 / 6 (**8**) |
| `Q-2097-0005` 53 rows, Prepared | `7753cdff` | Wi-Fi | 307 / 297 / 270 / 293 / 293 (**293**) | 7 / 7 / 7 / 0 / 0 (**7**) |
| `Q-2097-0002` 1 row, Prepared | H1 | Slow 4G (reported) | 835 / 807 / 810 / 810 / 833 (**810**) | 29 / 21 / 41 / 79 / 26 (**29**) |
| `Q-2097-0002` 1 row, Prepared | `7753cdff` | Slow 4G (reported) | 792 / 790 / 790 / 795 / 791 (**791**) | 0 / 0 / 0 / 0 / 0 (**0**) |
| `Q-2097-0005` 53 rows, Prepared | H1 | Slow 4G (reported) | 986 / 951 / 979 / 979 / 976 (**979**) | 7 / 12 / 2 / 3 / 4 (**4**) |
| `Q-2097-0005` 53 rows, Prepared | `7753cdff` | Slow 4G (reported) | 846 / 823 / 853 / 825 / 820 (**825**) | 0 / 7 / 5 / 8 / 5 (**5**) |

**No single run reaches a line.** The worst single run of the ten H1 gated runs on Wi-Fi is TBT 104 ms (53 rows, run 4), half of 200 ms, and the worst LCP is 305 ms against 2,000. So DL-478's "every run given" is met, and it does not change the grade. The only run that sits well above its row's median is that 104 ms; the other four at 53 rows read 2 to 12 ms.

**(ii) Validity check (DL-719 (1)(ii)): PASSES.** For each of the nine Lead pages, all five runs on both profiles, on both heads (90 reports a head): `finalDisplayedUrl` equals the requested `/estimates/Q-2097-000N` (no sign-in redirect, no error page), there is no `runtimeError`, and the document answers 200. The element count is the `dom-size-insight` audit (Lighthouse 13.6.0; the older `dom-size` id is not in these reports) and is identical on all five runs of a page:

| Rows | State | Elements, H1 | Elements, `7753cdff` |
|---:|---|---:|---:|
| 1 | Draft / **Prepared** / Approved | 791 / **819** / 805 | 300 / **326** / 336 |
| 53 | Draft / **Prepared** / Approved | 1,994 / **2,185** / 2,075 | 1,428 / **1,766** / 1,776 |
| 500 | Draft / Prepared / Approved | 15,447 / 17,071 / 16,067 | 11,088 / 14,108 / 14,118 |

The count rises from 1 to 53 to 500 rows in every state at both heads, so the runner measured the real page at the real size, and the 10 gated H1 reports (Prepared, 1 and 53 rows, five runs each) are valid. **This removes the doubt that the runner measured a redirect or a wrong page. It does not explain the factor between the runner (8 ms) and the PC (750 ms, DL-515):** that stays unexplained, and the runner is the reference (DL-455 (2)). The island adds elements at every size (+493 at 1 row, +419 at 53 rows, +2,963 at 500 rows, Prepared), which is where the +28 ms of fixed TBT at 1 row comes from; at 500 rows the page has 14 to 39 % more elements than before editing (21 % when Prepared), which does not by itself support "the rows are drawn twice" (PRF-811-05 is about the data the page ships, not the elements).

**(iii) CLS (DL-719 (4)).** `7753cdff`'s figures are the **older reference, not DL-473's before** (DL-719 (4): it is 16 commits older than `f7b20eff`).

| State | H1: median (every run) | `7753cdff`, older reference: median (every run) |
|---|---|---|
| `-0001` 1 row, Draft | 0.000 (0 / 0 / 0 / 0 / 0) | 0.000 (0 / 0 / 0 / 0 / 0) |
| `-0002` 1 row, Prepared | 0.000 (0 / 0 / 0 / 0 / 0) | 0.000 (0 / 0 / 0 / 0 / 0) |
| `-0004` 53 rows, Draft | 0.000 (0 / 0 / 0 / 0 / 0) | 0.000 (0 / 0 / 0 / 0 / 0) |
| `-0005` 53 rows, Prepared | 0.000 (0 / 0 / 0 / 0 / 0) | 0.000 (0 / 0 / 0 / 0 / 0) |

**No H1 median is over 0.1 and none is over `7753cdff`'s, so nothing goes to master under DL-719 (4).** All 36 Lead-page groups (nine pages x two heads x two profiles) read 0.000 on every run. Reported, not in DL-719 (4)'s four states: the Engineer's page reads 0.011 on every H1 run (0.000 at `7753cdff`), under 0.1; and `7753cdff`'s older cost-view URL (`costs/1`) read 0.604 on four of five runs where H1's cost view reads 0.000. A Lighthouse navigation sees only shifts during load; DEF-145's move came on a row change, which the 8 px E2E check covers on every run (DL-719 (4)).

**(iv) Server response time, single user (Lighthouse `server-response-time`, Wi-Fi, median of 5 in ms; the largest single run is in brackets).**

| Rows | Draft: H1 / `7753cdff` | Prepared: H1 / `7753cdff` | Approved: H1 / `7753cdff` |
|---:|---|---|---|
| 1 | 35 (99) / 23 (36) | 35 (43) / 25 (37) | 33 (40) / 20 (26) |
| 53 | 48 (60) / 28 (30) | 70 (84) / 36 (41) | 53 (58) / 32 (62) |
| 500 | 188 (268) / 121 (125) | 259 (303) / 162 (169) | 233 (287) / 131 (135) |

The page's server time at H1 is about 1.5 to 2 times what it was before editing (+10 to +13 ms at 1 row, +20 to +34 ms at 53 rows, +67 to +102 ms at 500 rows). At 500 rows it is **259 ms (303 ms worst run) for one user**, inside the 500 ms line and **below my H0 estimate of 0.4 to 0.5 s**, which was too high. It is one user on a warm local database; the page route still has no 25-user line (known gap, unchanged).

**The band amendment (DL-719 (3)).** The H1 branch run's benchmarkIndex of 2,876 (10.8 %) is accepted with no re-run. A run out of band on the fast side is not re-run if every gated figure, scaled up by index / B0 (2,876 / 2,594.5 = 1.109), stays at or under half its line. Scaled: TBT 28 to 31.0 ms and 8 to 8.9 ms against 100 ms; LCP 281 to 312 ms and 305 to 338 ms against 1,000 ms. All four pass.

**Result.** The validity check holds, the per-run figures are inside the lines, CLS is zero, and the server time is inside 500 ms. **PRF-G8-01 is Fixed with nothing left open in it; #1096 can close on this table.** The reading stands at `4a9b59d3` (DL-719: `git diff e441cb92 4a9b59d3` touches no product path).

### New finding from these readings

**PRF-G8-05 (Minor, a watch with a written trigger).** At the NFR-011 ceiling of 500 rows the Lead's and Admin's review page reads TBT **388 / 415 / 360 ms** (Draft / Prepared / Approved) at H1 and **252 / 323 / 400 ms** at `7753cdff`, on the Wi-Fi profile whose line is 200 ms. It is a standing property of the page, not something the editing added (see the comparison), and DL-709 (e) does not gate it. **Estimate** of where it crosses 200 ms: between 53 and 500 rows, about 260 rows for Prepared and Draft at H1 by a straight line through the two measured points (TBT is a sum over long tasks, so the line is a guide only); about 330 to 410 rows at `7753cdff` by the same method. **Hypothesis, not read:** the tree is drawn on the server and then again by the island, so the page draws and hydrates about twice the rows (PRF-811-05, #842). **Becomes Major** if the product-manager or the delivery lead says Lead estimates above about 250 rows are expected (the typical size is still unknown, PRF-F-09). **Smallest next step after G8:** read the long tasks of the 500-row reports from the artifact, then choose between `content-visibility: auto` with `contain-intrinsic-size` on the tree's row items (a class change) and removing the second copy of the rows (#842). #831 does not address a cost the baseline already has. **Until then, state it as a known limit** (estimates above about 250 rows read slowly on a phone profile) in decision 5's list and the release notes.

## NFR-009/010 reference reading: plan (as written at H0; taken at H1 by route B1 and part 1, see the readings section above)

**What the rulings require.**

- DL-463 (3): at the release head, on the Lead's review page in Draft, Prepared and Approved, by NFR-009's Lighthouse profile and NFR-010's 25-user line, against `7753cdff`. A breach where `7753cdff` meets it is a Sev-2 that blocks G8.
- DL-478 (2) (G8-C-PRF811-NFR9): the Lead's review page, Prepared, 1 row and 53 rows, invented data, median of 5 per state, every run given. TBT over 200 ms or LCP over 2,000 ms goes to the delivery lead before the G8 recommendation.
- DL-473 (3) (G8-C-DEF145CLS): CLS of the Lead's page on a Draft and a Prepared estimate, median of 3 per state, **before** at `f7b20eff`, **after** at the release head.
- DL-251 (3) (G8-C-NFR9): the five key screens (`/queue`, `/assign`, one masters page, `/estimates/[code]`, the cost view), median of 5, Wi-Fi profile, with the run ID.
- DL-652 (6): the cost view's median of 5 at the frozen head decides DEF-200; with the next two Nightlies passing it closes.

**Profile.** `lighthouserc.cjs` `wifi`: mobile form factor, 360 x 800, deviceScaleFactor 1.75, simulated throttling `rttMs` 40, `throughputKbps` 10,240, `cpuSlowdownMultiplier` 4, performance category only, `numberOfRuns` 5, assertions on the median (LCP 2,000, TBT 200). Slow 4G is reported only.

**Machine and tool.** Reference hardware is a GitHub-hosted `ubuntu-24.04` runner (4 vCPU, 16 GB), the production build under `next start`, invented data at the NFR-011 volume (test strategy 10.2). `@lhci/cli` 0.16.1 (Lighthouse 13.6.0), Chromium 158 from Playwright 1.65.0. A run anywhere else is evidence only, labelled with benchmarkIndex; "comparable" is within 25 % of B0 2,594.5, and I will ask for a re-run if the run is more than 10 % off, because the table above shows TBT moving a long way inside that band.

**How it is taken, in three parts (route B1 and part 1 were used; B2 was not needed).**

1. **The five key screens, the cost view and NFR-010/011 (no local cost).** The orchestrator or QA dispatches the Nightly on `master` after H1 (`gh workflow run nightly.yml --ref master`; reviewers do not run workflows). It runs the Lighthouse job and the Capacity job in parallel; the Dec 9 run took **12 min (Lighthouse) and 12.7 min (Capacity), about 13 min wall**. It needs nothing from this PC. I read the logs and, for the Engineer page's script bytes (PRF-G8-03), the Lighthouse report artifact. This part closes G8-C-NFR9 and decides DEF-200.
2. **The Lead's review page (not in the Nightly, so it needs one of two routes).**
   - **Route B1, recommended: a throwaway branch from H1, never merged, on the reference runner.** Three edits and no product code: the extra pages in `KEY_SCREENS`, two extra invented estimates (1 row and 53 rows) and the Draft and Approved variants in `scripts/seed-lighthouse-data.ts`, and the same on a branch from `7753cdff` for the comparison. `nightly.yml` already starts on a pull request that touches `lighthouserc.cjs` or the seed scripts (test strategy 10.2, "Pull-request trigger"), so no workflow file changes. **Cost:** about 0.5 developer-day, two CI runs of about 13 minutes each, **0 local RAM and 0 local disk**. **It needs master's word**, because DL-455 (D) and section 9 (4) freeze the Nightly's measurement set; a throwaway that never merges and leaves `.github/**` alone (DL-612 (3)(d)) is the smallest reading of that. CLS needs no extra run: the same reports carry it (3 of the 5 runs per state suffice for the median of 3).
   - **Route B2, fallback: this PC.** A production build of H1 (and of `7753cdff` and `f7b20eff` for the comparisons), a local Postgres with the Lighthouse seed, `lhci` with the same settings, five interleaved runs per state and size, in an existing lane worktree that already has `node_modules` (no `npm ci`, no new worktree). **It needs a local browser and a production build, so the coordinator must clear it first.** **Cost (estimates, from the CI build log and DL-455):** a cold build 3 to 6 min and 3 to 5 GB peak memory; Chromium plus Postgres 1 to 2 GB more; 0.6 to 0.8 GB of disk for each `.next` (15 GB are free on C:); about 25 Lighthouse runs per head at 30 to 40 s each, so about 2 hours for three heads including builds. **What it cannot do:** grade NFR-009 or NFR-010 in absolute terms (the PC misses 200 ms at the baseline, DL-455 (2)), so it can give ratios against `7753cdff` and nothing that passes or fails the line.
3. **NFR-010 for the page route.** The capacity run measures the API lines the page's data comes from (tree 34 ms, part form 7, costs 69 p95) and not `GET /estimates/[code]` itself. A 25-user line on the page route needs a change to `tests/perf/load/scenarios.ts`, which is tooling (section 9 (4)). I propose to **report the page's single-user server time at 53, 201 and 500 rows from route B1's reports (Lighthouse "server-response-time")** and call the 25-user line of the page route a known gap, unless the delivery lead wants it measured.

**Exact dispatch for part 1 (for the orchestrator).**

- **Workflow:** `Nightly` (`.github/workflows/nightly.yml`), `workflow_dispatch`, **no inputs**. Command: `gh workflow run nightly.yml --repo sankumar76/Accucut-Quotation --ref master`. Dispatch only after #1091's squash is on `master` and nothing else is queued behind it that touches `src/`. Its concurrency group is `nightly-<ref>` with `cancel-in-progress: true`, so **do not dispatch twice, and do not dispatch near 01:17Z**, when the schedule would cancel it (or be cancelled by it).
- **Jobs that count:** "Lighthouse reference run" (about 12 min) and "Capacity and latency (NFR-010, NFR-011)" (about 12.7 min), in parallel: **about 13 min wall**. "CI feedback time" is the accepted red job (DL-286) and does not count.
- **Pass lines, read by me from the two job logs:** five key screens, median of 5, Wi-Fi profile: **LCP <= 2,000 ms and TBT <= 200 ms** on `/queue`, `/assign`, `/masters/customers`, `/estimates/Q-2099-0001` (Engineer), `/estimates/Q-2099-0002/costs/1.1.1`; the run's benchmarkIndex **within 10 % of B0 2,594.5** (about 2,335 to 2,854), else it is re-dispatched once. Capacity: every judged line **p95 <= 500 ms** at 25 users, including the four lines during a 500-part export; zero errors; export lines reported. Watch lines: customers TBT <= 100 ms (PRF-F-03), cost view TBT <= 200 ms with 15 % or more margin.
- **On a miss:**
  - BI outside the band: one re-dispatch, then I report the figures as evidence with the BI.
  - Cost view TBT over 200 ms at BI within the band: PRF-G8-02 becomes Major (DL-251), DEF-200 stays open, and I read the long tasks from the Lighthouse artifact before anyone changes code.
  - Any other key screen over its line: Major (DL-251); master rules; it goes to the delivery lead as decision 4 (`g8-readiness-decisions.md`) if it cannot be fixed.
  - Any capacity line over 500 ms: Major against NFR-010; no waiver without the delivery lead.
  - Customers TBT over 100 ms: PRF-F-03 reopens as Major.

**Not Railway.** It is the customer's preview, it is not reference hardware, the worker is not running there (health 503) and the sign-in lockout sees the edge's addresses (memory: Railway preview). No run goes there.

**When.** It waits for H1, the squash of #1091 (DL-708); the queue is #1088 (test), #1090 (type-only), #1091 (src), #1092 (test). The reading stands for the frozen head if `git diff H1..frozen` touches none of `src/`, `prisma/`, `public/`, `package.json`, the lockfile, `next.config.*` or the Docker files (DL-706 (2)(e)); otherwise it is taken again. #1088 and #1092 are tests, #1090 changes no emitted code, so H1 should stand for the frozen head unless a src Minor (QLT-G8-02 to 04) lands; DL-708 recommends deferring those.

**Time, summary.** Part 1: about 15 minutes of wall time plus 15 minutes for me to read. Route B1: 0.5 day to prepare, then about 30 minutes of CI and 30 minutes of reading. Route B2: about 2 hours of PC time. Memory on this PC: none for part 1 and B1; 4 to 7 GB for B2.

## Answers to open items in my lane

| Item | Status at H0 | Answer |
|------|--------------|--------|
| **G8-C-NFR9** (DL-251) | **Met at H1** (run 48479424231, `e441cb92`, benchmarkIndex 2826, in band): all five key screens inside both lines (customers TBT 32, cost view TBT 105). Stands for the frozen head under DL-706 (2)(e). Was: open; reading owed at the release head | All five screens passed on the last scheduled Nightly (table above, BI within 3 % of B0). The reading of record is part 1 of the plan, at H1. DEF-165 (#911) is closed (4 Dec) and both Nightly jobs have been green since 4 Dec on the scheduled runs of 4 to 7 and 9 Dec; 8 Dec's Lighthouse job missed once (DEF-200) |
| **G8-C-PRF811-NFR9** and **PRF-811-04** | **Taken at H1: no breach, every run given** (run 48479708495; benchmarkIndex 2876 accepted, DL-719 (3)) | Prepared 1 row: LCP 281, TBT 28 ms (every run 258 to 299 and 20 to 77). Prepared 53 rows: LCP 305, TBT 8 ms (every run 291 to 305 and 2 to 104). Lines 2,000 and 200. `7753cdff`: 242 / 0 and 293 / 7. Validity check passes. PRF-G8-01 Fixed |
| **G8-C-DEF145CLS** (DL-473) | **Reported, as amended by DL-719 (4): CLS 0.000 on every run** | H1 (run 48479708495), Draft and Prepared at 1 and 53 rows (`-0001`, `-0002`, `-0004`, `-0005`): median 0.000, every run 0. `7753cdff` (older reference, not DL-473's before): 0.000 in the same four states. No referral to master (no median over 0.1 or over `7753cdff`'s). A navigation sees only load-time shifts; the row-change move is covered by the 8 px E2E check |
| **G8-C-NFR10 (b)** and **PRF-F-04** (#575) | Open (R21 on the delivery lead's install, DL-602 note (4)) | **Still Major (evidence), waiver candidate.** The export code and the gate are byte-identical to round 3 (`git diff` empty for `src/server/export`; the one change is the `unzipper` pin and the worker bundle's `external`). CI reads 17 exports of 500 parts (50 with a 199 KB picture) at p50 1,657 ms and p95 2,080 ms on a 4-vCPU runner, while 25 users read at p95 200 to 244 ms. The Nightly does not print the export's memory, so ADR-017's delta (+486 MB measured by #907) is still the only memory figure. The reading on the target host remains the delivery lead's install |
| **G8-C-PRF811-PRESS53** (DL-515) | Met: accepted in writing | Not re-raised. DL-515's trigger (median gap above 50 ms or 53-row median above 250 ms) has had no later reading to fire it; route B2 would give one |
| **G8-C-FIRSTLOAD-194** (DL-468) | Post-G8 item | Superseded in figure by DL-584 and DL-613 (197,000 B); H0 reads 196,890 B. See PRF-G8-04 |
| **G8-C-831** (#831) | Post-G8 | Unchanged: the first item after G8 on the delivery lead's decision (DL-478). PRF-G8-01's reading did not breach, so it is not made urgent by it |
| **Nightly "CI feedback time" red** | Accepted (DL-286) | Not mine; not re-raised |

## Verified, no finding

- **Server code is unchanged since round 3** (see Checks). No new statement shape, index or lock scope. PRF-G-02 and PRF-G-03 are as described in round 3; PRF-G-02's estimate of +30 to 60 ms on the cost-details line proved too high: the line reads p95 37 ms at 25 users (21 ms on 30 Nov), 40 ms at 50, and 200 ms with a 500-part export running, against 500 ms. It does not reach its own Major trigger (250 ms).
- **The tree during an export** fell from 79 % of its limit (p95 396 ms) to 49 % (244 ms). The 9 Dec run is on a larger runner profile than 30 Nov's in some respects (15.3 GB); I do not claim a cause.
- **No N+1 on the review page.** Statements per render and per load do not change with the row count (102 and 117 at 53 and 201 rows, pr-806-combined, **PR**). `getPartForm` gives the form, the part and the tree from one listing (`part-form-seed.ts:60-70`); the costs read, the marker and the two option lists run in parallel (`review-page.tsx:86`).
- **Autosave, leave guard, tree column.** `installFirstLoadLeave` adds two `window` listeners and one capture click listener on the document and takes all three off in its return (`first-load-leave.ts:150-170`); `TreeColumn`'s three listeners are removed in its effect cleanup (`tree-column.tsx`, the `rowLinks` effect); `createRowPresses` holds one value, not a list; `useLazyComponent` retries once and then stops (`use-lazy-component.ts`), so no timer or loop can run away. `pullBrowserValuesIntoState` scans `form.elements` once, one timer, at hydration (`pull-form-values.ts:88-103`): microseconds for the 67-field part form.
- **The inline script** added to every portal page (`TAB_SIGNED_IN_MARK_SCRIPT`, one `sessionStorage.setItem`) is synchronous and tiny, and its CSP hash is computed once at module load.
- **The totals skeleton (#1091)** replaces `has-[[aria-busy=true]]` with `has-[[data-recalculating=true]]`. A `:has()` rule on the review's root has to be re-checked whenever its named attribute changes anywhere below it; naming one attribute that only the Recalculate button sets (instead of every busy stand-in and pending press) makes that rarer. A small gain, not a finding.
- **Export, pictures, uploads.** Unchanged: gate of 2 places and 1 large, 512 MB thread heap, 1,024 MB app heap flag, the picture upload read under a hard cap. No import exists in Release 1.
- **Migrations and indexes.** One migration (a CHECK on `tasks`); no index change.
- **Dependencies.** `unzipper` 0.12.4 pinned under `exceljs` (security); the lockfile changed by 326 lines and no new top-level dependency. The export worker bundle still builds (CI green) and the export reads normal on 9 Dec.
- **Harness not loosened.** The changes to `tests/perf/load/*` type the assemblies' eight fields and print blocked node IDs; no limit, job or threshold changed. `.github/workflows/ci.yml` changed the shard count (4 to 5), the worker count and a job time-out only.

## Previous findings, re-checked at H0

| ID | Was (round 3) | Now | Note |
|----|---------------|-----|------|
| PRF-G-01 (#911, DEF-165) | Major (evidence) | **Fixed.** #911 closed 4 Dec; both Nightly jobs green on the 4, 5, 6, 7 and 9 Dec schedule runs | The harness now types the assemblies' eight fields (`tests/perf/load/seed-estimates.ts`, `valuesForKind`) and the cost view opens row `1.1.1` (`lighthouserc.cjs:39`) |
| PRF-F-04 (#575) | Major (evidence, waiver candidate) | **Still open.** Code unchanged | See open items. Waiver path: the delivery lead's word, on the measured delta |
| PRF-G-02 | Minor | Open, **measured**: +16 ms p95, not +30 to 60 | `cost-details-service.ts:82-91` and `estimate-review-service.ts:164` unchanged. D7 list |
| PRF-G-03 | Minor | Open, unchanged (`input-change-audit.ts:87,100`) | D7 list |
| PRF-G-04 | Info | Superseded by PRF-G8-04 (the ceiling moved to 197,000 B) | |
| PRF-G-05 | Info | Unchanged: nothing measures the 2,000-part export | |
| PRF-G-06, PRF-F-03 (#574) | Info / Minor (watch) | **Watch continues.** Customers TBT 93 (9 Dec) and 98 (8 Dec) against 100, on runs at BI 2,520 and 2,423; the PR-event runs at BI 1,922 and 2,011 read 193 and 168 and are not Nightly readings (their runner was 22 to 26 % slow). Reopens as Major if a scheduled Nightly at BI within 10 % of B0 reads above 100 | `customer-list.tsx` is not in the delta |
| PRF-G-07 | Info | Unchanged (`/` is a 307; the baseline is `/about`, 164,867 B) | |
| PRF-F-07 | Minor | **Still present**: `memo(` has 0 hits in `src/components`; the island re-renders every row on any state change (`review-tree-editor.tsx:125,173`, PRF-811-07) | Fine at 53 rows; part of PRF-G8-01's reading. D7 list |
| PRF-F-08 to PRF-F-12, PRF-C-03 | Minor | Unchanged (their files are not in the delta) | D7 list |
| PRF-C-02 | Minor, accepted | The 10,000 B floor is missed on `/queue` (4,555 B), `/masters/materials` (7,080 B) and `/estimates/[code]` (3,110 B); `/assign` and `/masters/customers/[id]` are now at 12,302 and 12,776 B | Accepted; not re-raised |
| PRF-F-13, PRF-F-14, PRF-C-04 to PRF-C-07 | Info | Unchanged | |
| PRF-F-01, F-02, F-05, F-06, PRF-C-01 | Fixed | Fixed (unchanged since round 3). #568 is still listed open on GitHub although fixed in #589 | Master may close #568 |

## NFR Impact

| NFR | Risk | Findings |
|-----|------|----------|
| NFR-008 (500 nodes under 2 s) | Low. `src/lib/formula` and `src/lib/estimate` are unchanged | none |
| NFR-009 (LCP 2 s, TBT 200 ms, 200 KB) | **Low to medium at H1** (was medium at H0). Five key screens pass at H1 (cost view 105 ms, 48 % margin); the Lead's review page passes at 1 and 53 rows (LCP 281 / 305, TBT 28 / 8) and is over the TBT line at 500 rows at both heads; `/estimates/[code]` has 110 B under its ceiling (H0 figure) | PRF-G8-01 (Fixed), PRF-G8-05, PRF-G8-02, PRF-G8-03, PRF-G8-04, PRF-F-03, PRF-F-07 |
| NFR-010 (p95 500 ms at 25 users; export) | Low to medium. At H1 (capacity job 148923036501) every API line passes with room (tree 36, cost details 35, queue 10 ms; 0 errors) and 25 users during an export read 134 to 209 ms; the page route of the Lead's review still has no 25-user line (a known gap); export p95 1.8 s on CI | PRF-G8-01, PRF-G-02, PRF-G-03, PRF-F-04 |
| NFR-011 (50 users, 500 nodes, 500 x 50 masters) | Low to medium. 50 users ran without error and the volume lines pass at H1; **the Lead's review page at 500 rows is over the 200 ms TBT line (388 / 415 / 360 ms) at H1 and at `7753cdff`**; no reading at the 2,000-part cap | PRF-G-05, PRF-G8-05 |
| NFR-012 (99 % availability) | Low. Heap flags, gate and thread heap unchanged; target-host memory reading pending | PRF-F-04 |
| NFR-013 (backup retention) | Not affected. No new stored data of size | none |
| NFR-024 (observability) | Low. No new route bypasses `withRoute`; no new job | none |
| NFR-030 (deployability) | Not affected. One small, transactional migration | none |

## Areas covered and not covered

**Covered (read):** the review page and its seed (`review-page.tsx`, `part-form-seed.ts`), the review service and the figures repository read, the tree column, the row press, the leave guard's first-load fallback, the guarded form and its value pull, the lazy-component hook, the editing island, the review tree and its frame, the parts tree list, the cost view page, `lighthouserc.cjs`, the JS budget scripts, the load harness diff, the migration, CI run 48463994515's Stage 11b, the Nightly 48304847975 and six earlier Nightly or PR-event runs, DL-251, DL-455, DL-463, DL-473, DL-478, DL-515, DL-584, DL-612, DL-613, DL-652, DL-706, DL-708, test strategy 10.2, `g8-readiness-decisions.md`.

**At H1 (added 2026-12-10):** the Lead's page is now read at 1, 53 and 500 rows in three states, from CI logs and then from the run artifacts (every run, CLS, server time, validity). Still not read: the 2,000-part screens, the target host, run 3's artifact (not needed). **At H0, not covered, and why:** any run of mine (the brief forbids a browser, a build and a worktree); the Lead's page at any size (PRF-G8-01); CLS; the 2,000-part screens and export; the target host (R21); the Lighthouse report artifacts (the cost view's long tasks, PRF-G8-02; I saved no artifact to keep the disk clear); #1091's own Stage 11b (its run was in progress); the delta `H0..frozen`, which I read before G8.

## Issues for other roles

- **orchestrator:** dispatch the Nightly on `master` after #1091's squash (plan, part 1) and read #1091's Stage 11b before the squash (PRF-G8-04). Ask master for the word on route B1 (a throwaway branch that edits `lighthouserc.cjs` and the seed script and never merges), or for the coordinator's clearance of route B2.
- **master:** rule on route B1 against DL-455 (D) and section 9 (4). Confirm PRF-G8-01 carries PRF-811-04 and G8-C-PRF811-NFR9 so there is one issue (#1096). Confirm PRF-G8-02 stays Minor with the written trigger.
- **developer (after G8, or on master's word before):** PRF-G8-03 (an Engineer sign-in in the byte check); the seed for route B1.
- **product-manager:** PRD NFR-009 row: 197,000 B (DL-613) in place of 194,000 B (PRF-G8-04). Still open from round 1: tasks per year and estimates per week (PRF-F-09), the typical size of an estimate (PRF-G8-01 needs it to say whether 500 rows matters).
- **qa-engineer:** record the dispatched Nightly's run ID and both jobs' tables with the head; DEF-200's closure terms (the median at H1 or the frozen head, then two more Nightlies). At H1 the cost view read TBT 105 ms (run 48479424231, benchmarkIndex 2826), the first of the three.

**Added at H1 (2026-12-10):**

- **master:** done: the band (DL-719 (3)), decision 4's trigger (DL-719 (2)), `7753cdff` for `f7b20eff` (DL-719 (4)). Still for you: PRF-G8-05 into decision 5's known limits and the release notes (DL-719 (6)). The two measure branches go now that the table is in (DL-710 (3)(f)).
- **orchestrator:** the artifact table is in the report; close #1096 and delete the two measure branches. The scratchpad folders `art-h1`, `art-7753` (a placeholder file) and `art-7753-dl` hold invented data only and stay for the delivery lead to delete after G8 (DL-720 (3)); `per-run-tables.md` in the same scratchpad has every page's runs on both profiles.
- **product-manager:** the typical size of a Lead's estimate decides whether PRF-G8-05 becomes Major (PRF-F-09).

## Hand-off (at H0, kept for the trail)
- Status: COMPLETE (the reading itself is not taken, by instruction)
- Artefacts written/updated: `docs/06-reviews/final-g8/performance.md` in the records-u worktree (committed, not pushed)
- Jira / GitHub updates: GitHub issue for PRF-G8-01 (see the issue number in this file's finding table); comment on #1033 (DEF-200) with the BI table; hand-off comment on Jira AQP-1
- Open questions: typical size of a Lead's estimate (product-manager); route B1 or B2 for the Lead's page (master, coordinator)
- Risks raised: RISK-020 evidence: `/estimates/[code]` 110 B under DL-613's ceiling, `/queue` 2,555 B under the 198,000 B trigger. NFR-009 on the Lead's page unread (PRF-G8-01)
- Recommended next agent: orchestrator, to dispatch the Nightly after #1091 and clear route B1 with master; then reviewer-performance for the reading and the `H0..frozen` delta

## Hand-off (re-review at H1, 2026-12-10)
- Status: COMPLETE (two reporting items open: each run's own figures and CLS, which need the artifacts; and master's ruling on the benchmarkIndex band)
- Artefacts written/updated: `docs/06-reviews/final-g8/performance.md` in the records-u worktree (committed, not pushed)
- Jira / GitHub updates: comment on GitHub issue #1096 (verdict and figures); hand-off comment on Jira AQP-1
- Open questions: master: the band ruling, decision 4's trigger, `7753cdff` for `f7b20eff`; orchestrator: the artifact download; product-manager: the typical size of a Lead's estimate
- Risks raised: PRF-G8-05 (the Lead's page is over 200 ms TBT at 500 rows, at both heads; Minor, trigger written). No new risk-register row proposed
- Recommended next agent: master, to rule on the three points above and close PRF-G8-01 and #1096; orchestrator to delete the two measure branches after that

## Hand-off (artifact read, 2026-12-10)
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/performance.md` (section "Every run, and the checks DL-719 asks for"; committed by path, not pushed). Scratchpad folders `art-h1`, `art-7753`, `art-7753-dl` kept for the delivery lead (DL-720 (3))
- Jira / GitHub updates: addendum on #1096; addendum on Jira AQP-1
- Open questions: product-manager: typical size of a Lead's estimate (PRF-G8-05, DL-719 (6))
- Risks raised: none new. PRF-G8-05 stays Minor
- Recommended next agent: orchestrator, to close #1096 and delete the two measure branches; master for the known-limits line
