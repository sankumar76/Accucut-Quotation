# Performance Read of the Lead's Review Page at N-prime `cc89d87b`, Re-dispatch (PRF-D-02, PRF-NP-02, PRF-NP-06, G8-C-DEF145CLS)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Date | 2026-12-18 |
| Jira | AQP-1 |
| Run read | Nightly **50290035925** (`workflow_dispatch`), branch `measure/prf-d02-nprime`, head `9242cbf0a9025a1305ebcf9584f031f8e8ad9d4d`, created 11:55:12Z. The one re-dispatch allowed by DL-834 (2)(i); graded under DL-842 (2). Lighthouse job **155117596905** ("Lighthouse reference run"): success, 27 min. Capacity and latency (155117596745), sweep (155117597078) and warm cache (155117597045): success, not read here. "CI feedback time" (155117597004): failure, section 5 |
| Method | Read-only. `gh run view`, the job logs through the jobs API (colour codes stripped), and the run's artifacts through `gh run download`, into new folders in my scratchpad. From the 150 Lighthouse JSON reports I read numbers only (a small Node script kept in a separate folder); I opened no HTML, ran no browser, built nothing and ran no test |
| Earlier read | `performance-lead-page.md` (this folder): run 50269784899, unread (benchmarkIndex 31.7 % out of band) |
| Status | **INTERIM EVIDENCE for N-prime only (DL-839 (6)); retaken at N-double-prime (DL-842 (4))** |
| **Verdict** | **PRF-D-02: MET. G8-C-DEF145CLS: MET. PRF-NP-02: closes for N-prime. PRF-NP-06: closes as not reproduced in the four gated states (DL-842 (2)(v)), with one same-element observation in an ungated state, section 4. No Major. No single run above 0.1 on any Lead page.** The benchmark is out of band again (+35.6 %), so the read stands on DL-719 (3)'s fast-side exception, which holds with wide margin (section 2) |

## 1. Identity (DL-842 (2)(i))

`gh run view 50290035925`: `headSha` = `9242cbf0a9025a1305ebcf9584f031f8e8ad9d4d`, `headBranch` = `measure/prf-d02-nprime`, event `workflow_dispatch`. That is the head DL-841 names. My earlier read already showed the branch is `cc89d87b` plus the two measurement files and nothing else (100 insertions, 2 deletions, patch identical to the H1 branch); I did not repeat that diff. **Identity: pass.**

## 2. Benchmark band (DL-842 (2)(ii)): OUT OF BAND, DL-719 (3) EXCEPTION APPLIES

| Profile | Median benchmarkIndex (B0 2,594.5) | Distance | The log's own verdict |
|---|---:|---:|---|
| Wi-Fi (pass or fail) | **3518** | **+35.6 %** | "NOT COMPARABLE (more than 25 % away)" |
| Slow 4G (report only) | 3576 | +37.8 % | same |

- Chromium 158.0.0.0 (HeadlessChrome), Lighthouse 13.6.0, as at H1. The 75 Wi-Fi runs range 3,226 to 3,847; none is inside the 10 % band (2,335 to 2,854). **The runner was faster than the reference again, and by more than the first dispatch (3417).** There is no third dispatch (DL-842 (2)(ii)).
- **DL-719 (3) fast-side exception:** a run above B0 + 10 % is not re-run, and is graded, if every gated figure, scaled up by index / B0, stays at or under half its line (TBT 100 ms, LCP 1,000 ms). Scale factor = 3518 / 2594.5 = **1.356** (Wi-Fi median). CLS is not scaled.

| Gated state (Wi-Fi) | LCP median | LCP x 1.356 (estimate) | Half line | TBT median | TBT x 1.356 (estimate) | Half line |
|---|---:|---:|---:|---:|---:|---:|
| `-0001` 1 row, Draft | 284 | 385 | 1,000 | 24 | 33 | 100 |
| `-0002` 1 row, Prepared | 277 | **376** | 1,000 | 20 | **27** | 100 |
| `-0004` 53 rows, Draft | 313 | 424 | 1,000 | 7 | 10 | 100 |
| `-0005` 53 rows, Prepared | 299 | **405** | 1,000 | 11 | **15** | 100 |

**Every gated figure is under half its line after scaling; the largest is 424 ms against 1,000 (LCP) and 33 ms against 100 (TBT). The exception holds, so the run is graded, not unread.** (The worst single TBT run of the two Prepared states is 78 ms at 53 rows, scaled 106 ms; that is one run, it is under 200 ms and it is not a median. It is given in section 3.)

The shift that made the first dispatch noisy is gone: pages the delta did not touch now read as on the Nightly of the same head (`/about` 0, `/assign` 0, `/queue` 10, customers 43, Engineer's 29), where the first dispatch read 46, 41, 63, 170 and 122. So the first dispatch's higher TBT was a runner effect, as I suspected there; this run's figures are close to H1's.

## 3. Readings (Wi-Fi, pass or fail; median of 5, every run given)

Source: the artifact's own reports. Page key as before (invented data): `Q-2097-0001` to `-0003` 1 row Draft, Prepared, Approved; `-0004` to `-0006` 53 rows; `-0007` to `-0009` 500 rows.

| Page | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median | CLS, five runs |
|---|---|---:|---|---:|---|
| `-0001` 1 row, Draft | 288 / 265 / 284 / 282 / 284 | 284 | 24 / 28 / 24 / 26 / 15 | 24 | 0 / 0 / 0 / 0 / 0 |
| **`-0002` 1 row, Prepared (gated)** | 277 / 259 / 286 / 264 / 278 | **277** | 27 / 19 / 20 / 21 / 16 | **20** | 0 / 0 / 0 / 0 / 0 |
| `-0003` 1 row, Approved | 251 / 268 / 255 / 296 / 280 | 268 | 13 / 12 / 6 / 6 / 5 | 6 | 0 / 0 / 0 / 0 / 0 |
| `-0004` 53 rows, Draft | 324 / 314 / 291 / 313 / 313 | 313 | 41 / 21 / 1 / 7 / 1 | 7 | 0 / 0 / 0 / 0 / 0 |
| **`-0005` 53 rows, Prepared (gated)** | 292 / 323 / 291 / 299 / 306 | **299** | 12 / 2 / 9 / **78** / 11 | **11** | 0 / 0 / 0 / 0 / 0 |
| `-0006` 53 rows, Approved (not gated) | 324 / 322 / 324 / 292 / 291 | 322 | 53 / 2 / 0 / 0 / 6 | 2 | **0.0015** / 0 / 0 / 0 / 0 |
| `-0007` 500 rows, Draft (reported) | 371 / 371 / 371 / 387 / 371 | 371 | 299 / 342 / 345 / 292 / 284 | 299 | 0 / 0 / 0 / 0 / 0 |
| `-0008` 500 rows, Prepared (reported, PRF-G8-05) | 411 / 411 / 411 / 430 / 412 | 411 | 532 / 470 / 489 / 450 / 497 | 489 | 0 / 0 / 0 / 0 / 0 |
| `-0009` 500 rows, Approved (reported) | 411 / 411 / 413 / 430 / 430 | 413 | 439 / 445 / 433 / 350 / 411 | 433 | 0 / 0 / 0 / 0 / 0 |

**Grade against the lines (DL-842 (2)(iv)), Prepared, median of 5:**

| State | LCP (line 2,000 ms) | TBT (line 200 ms) | Result |
|---|---|---|---|
| 1 row | 277 ms (14 %) | 20 ms (10 %) | **MET** |
| 53 rows | 299 ms (15 %) | 11 ms (6 %) | **MET** |

No single run of any of the four Draft and Prepared states reaches 200 ms TBT or 2,000 ms LCP (worst TBT 78 ms, worst LCP 324 ms). **No Major under PRF-NP-02's TBT or LCP trigger.** For comparison with H1 (run 48479708495): Prepared 1 row TBT 28, 53 rows 8; now 20 and 11. Same order of size, same shape.

- **500 rows (reported, PRF-G8-05, not gated):** TBT 299 / 489 / 433 ms, LCP 371 / 411 / 413 ms. H1: 388 / 415 / 360 ms TBT. Over 200 ms as before; the highest single run is 532 ms (Prepared). PRF-G8-05 stays a Minor and a known limit (DL-721: all estimates under about 250 rows). Nothing new.
- **Slow 4G (reported only, also out of band):** Prepared 1 row LCP 831 / TBT 25; 53 rows 959 / 10; 500 rows Prepared 1,864 / 451 (93 % of the LCP line, as at H1). CLS 0 on all 45 Lead-page runs.
- **Server response time (single user, Wi-Fi median):** 1 row 37 / 33 / 36 ms; 53 rows 50 / 57 / 48; 500 rows 188 / 279 / 237. Inside 500 ms and close to the first dispatch (191 / 267 / 235 at 500 rows). The delta changed no server file.

### Validity (DL-842 (2)(iii), DL-719 (1)(ii))

- All 150 reports (15 pages x 5 runs x 2 profiles): `finalDisplayedUrl` equals the requested URL (no sign-in redirect), first request status 200, no `runtimeError`. **Pass.**
- **Element count** (identical on all five runs of a page; Wi-Fi): Draft 791 / 1,898 / 14,549 (1 / 53 / 500 rows), Prepared 818 / 2,232 / 17,519, Approved 804 / 2,122 / 16,515. It rises from 1 to 53 to 500 rows in every state, so the real page was measured at the real size. The counts are exactly those of the first dispatch (a check that the same page was built both times). **Pass.**

## 4. CLS (G8-C-DEF145CLS, DL-842 (2)(v) and the 0.1 term)

Gated states: `-0001`, `-0002`, `-0004`, `-0005`. Median of 5 and every run.

| State | Wi-Fi, five runs | Wi-Fi median | Slow 4G, five runs | Slow 4G median |
|---|---|---:|---|---:|
| `-0001` 1 row, Draft | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0002` 1 row, Prepared | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0004` 53 rows, Draft | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |
| `-0005` 53 rows, Prepared | 0 / 0 / 0 / 0 / 0 | **0.000** | 0 / 0 / 0 / 0 / 0 | 0.000 |

**All four gated medians are 0.000, with every one of the 20 gated Wi-Fi runs (and the 20 Slow 4G runs) at exactly 0. G8-C-DEF145CLS: MET. PRF-D-02 and PRF-NP-02 close for N-prime (interim).** No single run of any Lead page is above 0.1; the largest is 0.0015.

**Every single run above 0 in the whole run (150 reports):**

| Where | Profile | Runs | Score | Layout-shift element | Cause | Gated? |
|---|---|---|---:|---|---|---|
| `Q-2097-0006` (Lead page, 53 rows, **Approved**) | Wi-Fi, run 1 of 5 (fetched 12:05:52Z) | 1 of 5 | **0.0015** | `main#main > div.is-compact > div#review-actions > div.flex` (the sticky action bar's button row) | "Web font loaded" (three font files) | **No** (Approved is not one of the four) |
| `Q-2099-0001` (the Engineer's page) | Wi-Fi and Slow 4G | 5 of 5 each | **0.0107** | `div.lg:grid > main#main > div.flex > div.min-w-0` | not given by the report | Not a Lead page; unchanged from H1 (0.011) and from the first dispatch (0.0107); a known, reported figure |

Nothing else is above 0.

### PRF-NP-06 graded on this run alone (DL-842 (2)(v))

- **By the letter: closes as not reproduced.** No run of a gated state reads above 0: `Q-2097-0005` (the first dispatch's 0.0158, run 1 of 5) reads 0 on all five runs here, and so do the other three gated states.
- **One observation I owe master and do not grade away.** The same element family (`#review-actions`, the sticky action bar), with the same cause ("Web font loaded"), shifted once in this run, in a state DL-842 does not gate (53 rows, Approved), by 0.0015, which is 1.5 % of the 0.1 line and about a tenth of the first dispatch's figure. Counting both dispatches, the action bar shifted on a cold font file in 2 of the 90 Wi-Fi Lead-page runs (one run at Prepared, one at Approved, both at 53 rows, none at 1 row or 500 rows), and in 0 of the 90 Slow 4G runs. So the shift is real, rare and tiny; it is not shown to be absent. **I do not reclassify it. If master counts an adjacent ungated state as "a repeat", PRF-NP-06 is a Minor on the DL-312 list (tech-debt issue at the G8 records pass), as DL-842 (2)(v) says for a repeat; if not, it is closed.** Either way it is under every line and it does not hold the head. DL-842 (3) already tells the developer of the (A) fix the element; this adds the second state.
- **Estimated user cost (estimate):** a first visit that has to fetch the web fonts may see the action bar's buttons move by a fraction of a pixel to a few pixels once; the score stays well under 0.02.

## 5. "CI feedback time": fails by design (DL-286)

- Log (job 155117597004): step `npx tsx scripts/check-ci-time.ts` reports: "CI feedback time of 'Stages 1 to 11' (only 6 runs, fewer than the 20 asked for): **p95 28 m 02 s (target at most 10 m), median 24 m 45 s (early warning over 6 m)**", then "p95 over 9 minutes (DL-095, DL-102): CI feedback is too slow", then `##[error]Process completed with exit code 1`. The runs it measured are 6 earlier runs of "Stages 1 to 11" (the oldest 50030004915, 2026-12-17; the newest 50241202974, 2026-12-18, head `be52e337`), **none of them this run and none of them on this branch**. The job also ran for only about 50 seconds.
- **Cause:** the job measures the wall-clock time of other CI runs against a 10-minute p95 target, and the project's "Stages 1 to 11" takes about 28 minutes at p95. It is the known, accepted red measurement of DL-286: not counted towards "fully green CI" until after G8 (§9 item 4), an open risk (RISK-023), accepted in writing at sign-off (G8-C-CI), with the fix named as PG-CI-1 after G8. It has nothing to do with the Lead's page or with this measurement. **Confirmed: it fails by design, and it is the only reason the run's conclusion reads "failure".**

## 6. Grade

| Item | Grade | Reason |
|---|---|---|
| Identity (DL-842 (2)(i)) | Pass | Head `9242cbf0`, branch `measure/prf-d02-nprime` |
| Band (DL-842 (2)(ii)) | Out of band (3518, +35.6 %); **DL-719 (3) exception holds** | Largest scaled gated figure: LCP 424 ms (half line 1,000), TBT 33 ms (half line 100) |
| Validity (DL-842 (2)(iii)) | Pass | 150 of 150 reports valid; elements rise 1 to 53 to 500 rows |
| **PRF-D-02** (TBT and LCP at 1 and 53 rows, Prepared) | **MET (interim, N-prime)** | LCP 277 / 299 ms; TBT 20 / 11 ms (medians); no single run near a line |
| **G8-C-DEF145CLS** | **MET (interim, N-prime)** | Four gated medians 0.000; all 20 gated runs 0 |
| **PRF-NP-02** | **Closes for N-prime** | The route (H1 patch on N-prime) read the page at all nine states, twice |
| **PRF-NP-06** | **Closes as not reproduced in the gated states; one ungated same-element 0.0015 noted for master (section 4)** | DL-842 (2)(v) |
| PRF-G8-05 (500 rows Prepared) | Unchanged, Minor, known limit | TBT 489, LCP 411 |

**Findings in this read: Blocker 0, Critical 0, Major 0, Minor 0 new (PRF-NP-06 stays as held: closed by the letter, Minor if master counts the Approved-state run), Info 0 new.**

## 7. Limits of this read

- **Interim only.** It stands for N-prime, which is interim (DL-839 (6)). The F-2 fix (SCR-06 rows) and the (A) fix (the sticky bar) change product paths on this page, so PRF-D-02 and G8-C-DEF145CLS are retaken at N-double-prime (DL-842 (4)), in the same form (the H1 patch on the new head, `git diff --stat` and patch-id), after the coordinator clears the branch and the dispatch (DL-841).
- Scaled figures are estimates (a straight multiplication by 1.356, as DL-719 (3) uses); the raw medians are measurements. The runner was about 36 % faster than B0, so raw figures are flattering and the scaled ones are the conservative reading.
- I did not read the capacity, sweep or warm-cache job logs beyond their `success` conclusion in the jobs API.
- **Artifact clean-up:** DL-719 (5) says to delete the zips and extracted files straight after. My brief for this run forbids deleting, so I did not. The downloaded logs (`lh-redispatch-50290035925`), artifacts (`art-redispatch-50290035925`, 170 files, 160 MB: capacity, sweep and Lighthouse reports of invented estimates only) and my extraction script (`scripts-redispatch`) remain in new folders in my scratchpad until the delivery lead or the orchestrator removes them. No report HTML or JSON was placed in the repo.

## 8. Issues for other roles

| Role | Item |
|---|---|
| master | (1) Grade PRF-NP-06 as in section 4: closed by the letter of DL-842 (2)(v), or Minor if the Approved-state 0.0015 counts as a repeat. (2) Record that the DL-719 (3) exception, not the 10 % band, carried this read (index +35.6 %), and that the first dispatch's higher TBT on unchanged pages was a runner effect (section 2). (3) Run 50269784899 stays unread; nothing in it is used here |
| developer of fix (A) (via master, DL-842 (3)) | The action bar's button row (`div#review-actions > div.flex`) has shifted on a cold font file in two states at 53 rows; information, not a fix term |
| orchestrator / coordinator | No further dispatch on this head. The N-double-prime dispatch needs the coordinator's prior clearance (DL-841) |

## Hand-off
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/performance-lead-page-redispatch.md` (new); `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/performance-lead-page.md` (my earlier read, committed unchanged with it). Committed by path, not pushed
- Jira / GitHub updates: none (read-only; `gh run view`, the jobs and artifacts API only)
- Verdict: **PRF-D-02 MET and G8-C-DEF145CLS MET at N-prime (interim); PRF-NP-02 closes; PRF-NP-06 closed by the letter with one observation for master**; findings by severity: Blocker 0, Critical 0, Major 0, Minor 0 new, Info 0 new
- Open questions: whether the ungated 0.0015 counts as a PRF-NP-06 repeat (master)
- Risks raised: none new; RISK-060 can follow DL-834 (5) for the performance part on N-prime, with the retake at N-double-prime
- Recommended next agent: master, to record the grade and rule on the observation; then the orchestrator for the N-double-prime plan
