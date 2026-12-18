# Performance Read of the Lead's Review Page at N-prime `cc89d87b` (PRF-D-02, PRF-NP-02, G8-C-DEF145CLS)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Date | 2026-12-18 |
| Jira | AQP-1 |
| Run read | Nightly **50269784899** (`workflow_dispatch`), branch `measure/prf-d02-nprime`, head `9242cbf0a9025a1305ebcf9584f031f8e8ad9d4d`. Lighthouse job **155048910130** ("Lighthouse reference run"): success, 27 min. Run conclusion "failure" only because "CI feedback time" failed (frozen, DL-286, section 9 item 4). Capacity, sweep and warm-cache jobs: success (not read here) |
| Method | Read-only. `git diff`, `gh run view`, the job log through the jobs API, and the run's `lighthouse-reports` artifact (id 17216127525, 44 MB), downloaded into new folders in my scratchpad (`lh-np`, `art-np`). From the reports I read numbers and one URL per report with a small Node script; I opened nothing in a browser, built nothing and ran no test. |
| Baseline | `docs/06-reviews/final-g8/performance.md`, "PRF-G8-01 readings at H1" (run 48479708495, head `d11bcace`, benchmarkIndex 2876) |
| **Verdict** | **NOT READ: the run is outside the benchmarkIndex band, so under DL-834 (2)(i) it is "unread" and one re-dispatch on the same branch head is the pre-stated outcome. Neither PRF-D-02 nor G8-C-DEF145CLS can be passed on it, and I do not fail either one on it.** The figures themselves show no TBT or LCP problem (every single run of the four gated states is under 200 ms, also after scaling for the faster runner), but **one run of five reads CLS 0.0158** (53 rows, Prepared), which is the "any CLS above 0" case of DL-834. It is held as PRF-NP-06 for master (section 6) |

## 1. The measurement branch's diff from N-prime (master needs this to accept the run)

`git diff --stat cc89d87b 9242cbf0`:

```
 lighthouserc.cjs                | 18 ++++++++-
 scripts/seed-lighthouse-data.ts | 84 ++++++++++++++++++++++++++++++++++++++++-
 2 files changed, 100 insertions(+), 2 deletions(-)
```

- **Exactly the two files, 100 insertions and 2 deletions** (numstat 17/1 and 83/1). No other file: no `src/`, `prisma/`, `package.json`, lockfile, workflow or config.
- `cc89d87b` is an ancestor of `9242cbf0`; one commit on top (`9242cbf0`, "test(perf): MEASUREMENT ONLY ... as the H1 branch d11bcace", 2026-12-18). The run's `headSha` is `9242cbf0a9025a1305ebcf9584f031f8e8ad9d4d`, the same commit.
- **Identical to H1's branch.** `git diff e441cb92 d11bcace -- lighthouserc.cjs scripts/seed-lighthouse-data.ts` and `git diff cc89d87b 9242cbf0` are **byte-for-byte identical**: both 146 lines, `cmp` reports no difference, and both give SHA-1 `d892fbd0277ad9c45775f83bbf3423e0f51a957d` and the same `git patch-id --stable` (`5429e026...`). The full `git diff e441cb92 d11bcace` touches only those two files as well (100 insertions, 2 deletions). The H1 branch had two commits (`0e1a6f10`, `d11bcace`); N-prime's has one commit carrying the same patch.
- So the measurement edits are the H1 edits, and the product code under test is `cc89d87b`'s. What the diff cannot tell me is whether the run was taken on a comparable machine. That is section 2.

## 2. The benchmarkIndex band: OUT OF BAND (this decides the status of the run)

| Profile | Median benchmarkIndex (B0 2,594.5) | Distance from B0 | The log's own verdict |
|---|---:|---:|---|
| Wi-Fi (pass or fail) | **3417** | **+31.7 %** | "NOT COMPARABLE (more than 25 % away). Re-run" |
| Slow 4G (report only) | **3444** | **+32.7 %** | "NOT COMPARABLE (more than 25 % away). Re-run" |

Chromium 158.0.0.0, the same as at H1. Every one of the 75 Wi-Fi runs sits between about 3,150 and 3,700, so no single run is in the 10 % band (2,335 to 2,854) either. For comparison: H1 branch run 2876 (10.8 %, accepted by DL-719 (3)); Nightly 50266727925 on `master` at the same head `cc89d87b`: 2832 (9.2 %). **This runner was about 32 % faster than the reference.** A faster runner reads TBT and LCP low, so the figures below are, if anything, flattering, and DL-719 (3) scales a fast-side run up by index / B0 (here 1.317 on Wi-Fi) before judging it.

- **DL-834 (2)(i) words the outcome:** "a benchmarkIndex outside the band -> unread, one re-dispatch on the same branch head with the coordinator told, no selection." I follow it. I do not select a favourable reading, and I do not grade silently (DL-709 (d)).
- **DL-719 (3)'s amendment (no re-run when a fast-side run, scaled, stays at or under half of every gated line) does not apply cleanly.** It was written for a run 0.8 points outside a 10 % band. Here the run is 31.7 % out, and scaling the gated TBT gives **130 ms (1 row, Prepared) and 108 ms (53 rows, Prepared)**, both above the 100 ms half-line. I do not ask master to stretch the amendment; that is master's ruling to make.
- **The run is also noisier than the H1 run in a way that is not the page.** Pages whose code did not change read higher on TBT than on the Nightly of the same head, in spite of the faster runner: `/about` 46 ms (Nightly 50266727925: 0), `/assign` 41 (0), `/queue` 63 (7), customers 170 (90), the Engineer's page 122 (27). The cost view agrees (78 against 72). So this run carries a shift of about +40 ms of TBT on pages unrelated to the Lead's page. **Cause not known** (a runner effect is the likeliest reading; I did not investigate the runner). It is one more reason not to use this run as the reading of record.

## 3. The readings (Wi-Fi, the pass-or-fail profile; median of 5, every run given)

**Source:** the artifact's own reports (per-run figures, CLS, server time and element count are not in the log table). Page key as at H1 (invented data, as the Admin): `Q-2097-0001` to `-0003` 1 row Draft, Prepared, Approved; `-0004` to `-0006` 53 rows; `-0007` to `-0009` 500 rows. The Draft and Prepared pages are DL-473 (3)'s states; Prepared at 1 and 53 rows are the gated ones (DL-709 (e)).

| Page | LCP, five runs (ms) | LCP median | TBT, five runs (ms) | TBT median | TBT median at H1 | TBT median scaled by 1.317 (estimate) | CLS, five runs |
|---|---|---:|---|---:|---:|---:|---|
| `-0001` 1 row, Draft | 267 / 260 / 263 / 265 / 288 | 265 | 94 / 103 / 95 / 101 / 82 | **95** | 37 | 125 | 0 / 0 / 0 / 0 / 0 |
| **`-0002` 1 row, Prepared (gated)** | 278 / 263 / 286 / 264 / 266 | **266** | 97 / 103 / 99 / 93 / 114 | **99** | 28 | **130** | 0 / 0 / 0 / 0 / 0 |
| `-0003` 1 row, Approved | 265 / 266 / 267 / 257 / 297 | 266 | 65 / 51 / 123 / 64 / 86 | 65 | 9 | 86 | 0 / 0 / 0 / 0 / 0 |
| `-0004` 53 rows, Draft | 291 / 329 / 298 / 291 / 315 | 298 | 53 / 61 / 45 / 30 / 80 | **53** | 38 | 70 | 0 / 0 / 0 / 0 / 0 |
| **`-0005` 53 rows, Prepared (gated)** | 291 / 291 / 291 / 291 / 304 | **291** | 46 / 55 / 101 / 82 / **142** | **82** | 8 | **108** | **0.0158** / 0 / 0 / 0 / 0 |
| `-0006` 53 rows, Approved | 308 / 291 / 326 / 291 / 298 | 298 | 61 / 37 / 41 / 46 / 52 | 46 | 1 | 61 | 0 / 0 / 0 / 0 / 0 |
| `-0007` 500 rows, Draft | 372 / 371 / 371 / 371 / 387 | 371 | 520 / 370 / 413 / 282 / 299 | 370 | 388 | | 0 / 0 / 0 / 0 / 0 |
| `-0008` 500 rows, Prepared | 411 / 430 / 411 / 424 / 411 | 411 | 445 / 500 / 475 / 437 / 549 | 475 | 415 | | 0 / 0 / 0 / 0 / 0 |
| `-0009` 500 rows, Approved | 411 / 412 / 426 / 425 / 411 | 412 | 504 / 342 / 299 / 433 / 291 | 342 | 360 | | 0 / 0 / 0 / 0 / 0 |

LCP at H1, for the same rows: 287 / 281 / 275 (1 row), 290 / 305 / 291 (53 rows), 371 / 426 / 427 (500 rows). This run: 265 / 266 / 266, 298 / 291 / 298, 371 / 411 / 412. LCP is the same or a little lower, as a faster runner would read.

**Against the lines (LCP 2,000 ms, TBT 200 ms), as read, not graded:**

- **Prepared, 1 row:** LCP 266 (13 % of the line), TBT 99 (50 %); the worst single run 114. Scaled estimate 130 ms.
- **Prepared, 53 rows:** LCP 291 (15 %), TBT 82 (41 %); the worst single run **142** (71 %), scaled estimate 187 ms. That single run sits under 200 even after scaling, with 13 ms to spare. **No single run of the four Draft and Prepared states at 1 and 53 rows reaches 200 ms.**
- **TBT at 53 rows is 82 ms against H1's 8 ms.** The page's own share is smaller than that suggests: this runner reads 46 ms on `/about`, which has no page work (section 2). Taking `/about` as the floor (an estimate, not a controlled subtraction), the Lead's Prepared page at 53 rows adds about 36 ms, and at 1 row about 53 ms. I cannot say from one noisy run whether N-prime's page costs more TBT than H1's. The element counts (below) do move by a small amount, which fits the change I estimated in PRF-D-02.
- **500 rows (reported, PRF-G8-05, not gated):** TBT 370 / 475 / 342 ms, LCP 371 / 411 / 412 ms. Same shape as H1 (388 / 415 / 360), over 200 ms as it was, and the highest single run is 549 ms (Prepared). PRF-G8-05 stays Minor and a known limit (DL-721: all estimates under about 250 rows). Nothing new at that size.
- **Slow 4G (reported only):** Prepared 1 row LCP 828 / TBT 19; 53 rows 951 / 6; 500 rows 1,854 / 471 (H1: 810 / 29, 979 / 4, 1,866 / 418). The 500-row Prepared LCP is 93 % of 2,000 ms, as at H1.

### Validity checks (the page measured is the page asked for)

- All 15 pages, 5 runs on each of the two profiles: `finalDisplayedUrl` equals the requested URL (no sign-in redirect), status 200, no `runtimeError`.
- **Element count** (identical on all five runs of a page) rises with rows in every state, so the runner measured the real page at the real size. Against H1 (PRF-D-02's estimate was about +1 element a row in the current state, fewer in Draft before a calculation):

| Rows | Draft, N-prime / H1 | Prepared, N-prime / H1 | Approved, N-prime / H1 |
|---:|---|---|---|
| 1 | 791 / 791 | 818 / 819 | 804 / 805 |
| 53 | 1,898 / 1,994 | 2,232 / 2,185 | 2,122 / 2,075 |
| 500 | 14,549 / 15,447 | 17,519 / 17,071 | 16,515 / 16,067 |

  Prepared and Approved gain +47 at 53 rows (+2.2 %) and +448 at 500 rows (+2.6 %); Draft loses 96 and 898 (-4.8 % and -5.8 %). That is what PRF-D-02 estimated (about +1 element a row where the figures are current, 2 to 4 fewer in Draft): **the estimate holds on the count.** The count is not a time reading.
- **Server response time, single user (Wi-Fi median, worst run in brackets):** 500 rows Draft 191 (226), Prepared 267 (320), Approved 235 (256); 53 rows 49 (56), 59 (74), 45 (51); 1 row 36 (68), 35 (41), 38 (44). H1: 500 rows 188 / 259 / 233, 53 rows 48 / 70 / 53. Inside 500 ms, within 8 ms of H1 at 500 rows. The delta changed no server file, so this is as expected.

## 4. Other pages in the run (for context, not asked)

| Page | N-prime branch run LCP / TBT | Nightly 50266727925 (`master`, same head, BI 2832) | CLS here |
|---|---|---|---|
| `/about` | 201 / 46 | 201 / 0 | 0 |
| `/assign` | 297 / 41 | 297 / 0 | 0 |
| `/queue` | 296 / 63 | 308 / 7 | 0 |
| `/masters/customers` | 291 / 170 | 291 / 90 | 0 |
| Engineer's page `Q-2099-0001` | 206 / 122 | 200 / 27 | **0.0107** on every run (0.011 at H1; under 0.1; a known, reported figure) |
| Cost view `.../costs/1.1.1` | 320 / 78 | 315 / 72 | 0 |

Every figure is under both lines, and the cost view reads as it does on the Nightly. The higher TBT on the unchanged pages is the runner effect described in section 2. The Engineer's 0.0107 is unchanged from H1 and is not part of DL-834's pre-stated terms (the Lead's page).

## 5. Grade

| Item | Grade | Reason |
|---|---|---|
| **PRF-D-02** (the Lead's page, owed once on the final head) | **NOT GRADED. Unread: benchmarkIndex 3417 / 3444, outside the band** | DL-834 (2)(i): out of band means unread, one re-dispatch on the same branch head. No failure is recorded either: every single TBT and LCP run is inside its line, and the element count and server time move as my estimate said |
| **PRF-NP-02** (the Nightly cannot read the Lead's page; a measurement branch is needed) | **The route works; the reading is not usable yet** | The branch is the H1 branch's patch on N-prime (section 1) and the run read the page at all nine states. It needs the one re-dispatch |
| **G8-C-DEF145CLS** (DL-473 (3), as amended by DL-719 (4)) | **NOT MET YET. Unread on the band; also one run is above 0** | Median CLS is 0.000 in all four states (Draft and Prepared, 1 and 53 rows). One run of five at 53 rows Prepared reads 0.0158 (PRF-NP-06). H1 read 0 on every run |

TBT over 200 ms at 53 rows did **not** occur in any form (median 82, worst run 142, scaled median 108, scaled worst 187). The only item that touches DL-834's "Major" wording is the CLS run in section 6.

## 6. Finding held for master's ruling

### PRF-NP-06 (Major on the literal reading of DL-834; Minor on the median rule; held, because the run is unread)

| Field | Detail |
|---|---|
| Where | The Lead's and Admin's review page at 53 rows, Prepared (`Q-2097-0005`), Wi-Fi profile, **run 1 of 5** (fetched 09:58:39Z, report `localhost-estimates_Q_2097_0005-2026_12_18_09_58_39`). Layout-shift element: `div.is-compact > div#review-actions > div.flex > div.relative`, the "Approve and lock" block of the sticky action bar (`src/components/features/estimate-review/review-actions.tsx`, the bar PRF-D-02 named as changed), bounding box 296 x 44 px at top 744 |
| What Lighthouse reports | One shift of **0.0158**, cause "Web font loaded": IBM Plex Sans (latin-ext 600) and IBM Plex Mono (400 and 500). The other four runs of that page read 0, and all 8 other Lead pages read 0 on all five runs (also on Slow 4G: all 45 runs at 0). H1 read 0 on every run of every Lead page |
| Why it matters | DL-834 (2)(i): "CLS 0.000 (no worse than H1)" is the pass; "any CLS above 0" is a Major by PRF-NP-02's own trigger, to master the same day, and N-prime is not frozen. The same sentence says the run is unread if out of band. DL-473 (3) and DL-719 (4) use the **median** per state, and the median here is 0.000. The terms conflict on a single run, and master wrote both |
| Estimated user cost | **Estimate:** 0.0158 is 16 % of the 0.1 "good" limit, one shift of a 296 x 44 px block when a font file arrives. It is the cold-font case, the one a first visit pays. It is plausible that the sticky bar's changed layout (PRF-D-02) lets the block move when the font metrics change; I did not prove that cause, and the fact that one run in five shows it at one state is not enough to say how often it happens |
| Fix (if master wants it fixed) | The bar's text should not change size when the web font arrives: match the fallback font's metrics (`next/font` already adjusts the fallback for `display: swap` when the font is loaded through it; the report's font URLs are `_next/static/media`, so they are), or give the bar's button block a fixed height. Neither is recommended before the re-dispatch shows whether it repeats |
| Severity | **Master to rule: Major (any CLS above 0) or Minor (median 0.000).** I will not choose the lower one on my own: the pre-stated term is master's |
| What I need | Master's ruling on the reading of "any CLS above 0" (per run or per median), and the one re-dispatch under DL-834 (2)(i) |

No other new finding. PRF-NP-01 (37 B of headroom on `/estimates/[code]`) and the three Info items in `performance.md` of this folder are unchanged.

## 7. What each outcome would look like (so master can decide quickly)

- **Re-dispatch (recommended; it is what DL-834 (2)(i) says).** Same branch, same head `9242cbf0`, the coordinator told, no selection of runs. I will read it the same way, from the log and the artifact. About 27 minutes of CI. In-band means roughly 2,335 to 2,854 on both profiles.
- **If master instead accepts this run at 31.7 %:** that is a ruling outside DL-709 (d) and DL-719 (3); I would still not grade a pass, because a single run reads CLS above 0, and the TBT cannot be compared with H1's 8 ms on this runner.
- **Would the re-dispatch change my verdict?** On TBT and LCP I expect not (every run here is under 200 ms with margin, an estimate for a slower runner is 187 ms for the worst single run). On CLS it can: a repeat of the font shift makes PRF-NP-06 real; zero on all runs closes it.

## 8. Issues for other roles

| Role | Item |
|---|---|
| master | (1) Rule on "any CLS above 0": per run or per state median (PRF-NP-06). (2) The run is outside the band by 31.7 %, past the tool's own 25 % "not comparable" line; DL-719 (3)'s amendment was not written for that. (3) The note to the coordinator about the measurement branch (created without approval) is yours; I record only that the branch's content is the H1 patch and nothing else |
| orchestrator / coordinator | The one re-dispatch of the Nightly on `measure/prf-d02-nprime` at `9242cbf0`, if master rules as DL-834 (2)(i) reads. I do not dispatch |
| developer (only if PRF-NP-06 repeats) | The "Approve and lock" block in the sticky bar; section 6, Fix |

I downloaded two folders into my scratchpad (`lh-np`: the job log; `art-np`: the artifact, 150 JSON and 150 HTML reports). They hold test data from invented estimates only; I did not open the HTML. They stay until the delivery lead deletes them, as for the earlier ones (DL-720 (3)).

## Hand-off
- Status: COMPLETE (the read is done; the measurement itself is unusable until re-dispatched)
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/performance-lead-page.md` (this file only; not added, committed or pushed)
- Jira / GitHub updates: none (read-only; `gh run view` and the jobs and artifacts API only)
- Verdict: **UNREAD (benchmarkIndex out of band): PRF-D-02 and G8-C-DEF145CLS not graded**; findings by severity: Blocker 0, Critical 0, Major 0 graded + **1 held for master (PRF-NP-06: Major if "any CLS above 0" is per run, Minor if per median)**, Minor 0 new, Info 0 new
- Open questions: the reading of "any CLS above 0" (master)
- Risks raised: none new; RISK-060 stays at 12 until the two pending reads land (DL-834 (5))
- Recommended next agent: master, to rule on PRF-NP-06 and on the re-dispatch; then the orchestrator to dispatch it once, on the same head
