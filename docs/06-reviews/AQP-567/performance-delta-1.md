# Review Report — AQP-567 (DEF-200, PR #1115) — Performance, delta 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review round | 2 (delta of `performance.md`, round 1 at `6b9fba34`) |
| Base…branch | `master...fix/AQP-567-cost-tree-hydration`, base `4ccfe42c`, head `eeff13577ddb49af9a18d8d9ee7b0550f7ffb000` |
| Delta reviewed | `6b9fba34..eeff1357` in `src/` (7 files, 67 insertions, 35 deletions) plus the test-only commits `b10bd933` and `eeff1357` |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS** (PRF-567-01 closed; no open Blocker, Critical or Major) |

## Summary
The Major of round 1 (PRF-567-01, layout shift from `fallback={null}`) is closed by measurement: the cost view reads CLS 0.000 in 10 of 10 reports on Nightly 49592047468 at `eeff1357` (5 Wi-Fi, 5 Slow 4G), against 0.048 in 2 of 5 on the earlier head. The developer did not use the placeholder I suggested; the panel and its summary now stay outside the boundary (SQR-567-09), so they are in the shell and hold the grid's first column and, on a phone, the summary's height. That is a better fix than mine. TBT does not rise: median 83 ms (earlier 88, baseline 105.5), and all five Wi-Fi runs are under 200 ms for the first time (77, 97, 83, 76, 176). Stage 11b is unchanged from round 1: `/estimates/[code]` is +33 B, every other route +0. The only new item is the `:has()` rule, which Lighthouse cannot see; I give it Info (PRF-567-07). I ran no browser, build or test.

| Severity | Open | Closed in this round |
|----------|-----:|---------------------:|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 1 (PRF-567-01) |
| Minor | 1 (PRF-567-02, unchanged) | 0 |
| Info | 5 (PRF-567-03, -04, -05, -06 carried; PRF-567-07 new) | 0 |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Delta diff read | `git diff 4ccfe42c..eeff1357` and `git diff 6b9fba34..eeff1357 -- src` in the `def200` worktree (HEAD confirmed `eeff1357`) | 15 files in the whole PR; the delta is `cost-tree.tsx`, `cost-details.tsx`, `icon-sprite.tsx`, `node-kind-sprite-icon.tsx`, `node-kind-icon.tsx`, `icon.tsx`, `globals.css` |
| `parts-tree-list.tsx` since round 1 | same diff, that file | empty: unchanged since `6b9fba34` |
| Client boundary | `grep "use client"` on `parts-tree-list.tsx` and `cost-details/*.tsx`; head lines of `cost-tree.tsx`, `icon-sprite.tsx` | the diff adds no `'use client'`; `icon-sprite.tsx` is `server-only`; the only client file in the folder is the old `phone-stages.tsx` |
| Nightly 49592047468 | `gh run view 49592047468 --json ...` and `--log`, section "Lighthouse reference run (NFR-009)" | `workflow_dispatch`, head `eeff13577ddb49af9a18d8d9ee7b0550f7ffb000`; section 3 |
| Stage 11b, both sides | `gh run view --job ... --log`, the `PASS ... gzip` lines: job 152693308919 (CI 49586923961, `#1115`) and job 152303507370 (CI 49474755090, master `4ccfe42c`) | section 4 |
| Lighthouse profile | `lighthouserc.cjs:72-73` | `formFactor: 'mobile'`, screen 360 x 800: the 1024 px rule is not active in any Lighthouse run |
| CLS and per-run TBT | message of the orchestrating session, which read all 60 reports of the `lighthouse-reports` artifact | used as relayed; I did not download the artifact (by rule). The medians it relays agree with the log summary I read myself |
| Not run | any browser, `next build`, local Lighthouse, tests | by rule |

## 1. Code-level TBT argument for the cost view (delta since round 1)

**Does the diff add main-thread work on load? Almost none, and none of it is in the long-task path.**

- **Client boundary: unchanged.** Nothing in the diff is a client component. `CostTree`, `IconSprite`, `SpriteIcon` and `NodeKindSpriteIcon` are server components (`icon-sprite.tsx` and `node-kind-sprite-icon.tsx` are `server-only`), and `PartsTreeList` has no `'use client'`. The PR adds no script, no handler and no effect to the page. The first-load JS per route says the same: 0 B on the cost view.
- **Hydration, what moved.** Round 1 had the whole `CostTree` (panel, summary, list) in the boundary. Now only the list is (`cost-tree.tsx`, the `<Suspense fallback={null}>` around `PartsTreeList`); the sprite, the `<details>`, the summary and the open row's name span are in the shell. These are host elements only: the sprite is 5 shapes of 1 to 4 paths each (about 25 elements) and the panel is about 5 elements. Hydrating them in the root pass is a few dozen fibers with no component to call, which is well under 1 ms real, and about 4 ms at the 4x slowdown. The 500 rows stay in the offscreen lane (round 1, section 1, A): the root task still does not contain them. So the root pass grows by an estimated 1 to 4 ms simulated, and that is a different order from the 145 ms task that A and B removed.
- **Streaming order.** The effect on the browser's parse is neutral to slightly good: the shell now carries the panel and summary, so a phone's first paint has the summary at its own height, and the grid's first column is held from 1024 px. The tree HTML (540 KB) still follows in its own chunk, as at `6b9fba34`.
- **`:has()` selector (`globals.css:369-374`, `html:has([data-cost-tree]) { scrollbar-gutter: stable; }` inside `@media (min-width: 1024px)`).**
  - *In the measurement:* nil. Lighthouse emulates 360 px, so the media block is not active and the rule never matches; the TBT figures below neither include nor test it. I want that stated so the figures are not read as covering the desktop rule.
  - *On a desktop from 1024 px, by reasoning (estimate, not measured):* the rule has one match, on `html`, at the first style recalculation, because `<details data-cost-tree>` is in the shell. `scrollbar-gutter` changes the root's content width once, before the tree and the body have much layout to redo, and never changes again. The cost of `:has()` as a subject-`html` selector is in invalidation: when the parser inserts elements, Blink must decide whether any of them could change what `html` matches. As far as I know it does this against the attribute `data-cost-tree` and does not re-match the list's elements, and the work grows with the number of insertions, not with the number of rows squared. Even at a pessimistic 1 µs per inserted element, about 6,500 elements of 500 rows is about 6.5 ms real, spread over many parser slices, and a desktop is not CPU-throttled 4x. I rate the effect on a Lead's desktop as not noticeable. The same stylesheet makes `html` "affected by `:has()`" on every desktop page, which on pages with no `data-cost-tree` is only the same insertion check with no match. This is the one part of the argument that rests on my knowledge of Blink and not on a measurement, which is why it is PRF-567-07 (Info) and not silently assumed.
  - *Why not worry:* from 1024 px only, one page, one match, and the alternative (a client component that sets an attribute on `html`) would add the script this PR is removing.

**Against the figures.**

| Cost view `/estimates/Q-2099-0002/costs/1.1.1`, Wi-Fi, TBT per run (ms) | Median | Max |
|---|---:|---:|
| Baseline, Nightly 48479424231 (`master` `e441cb92`): 105.5, 119.8, 105.3, 238.8, 81.5 | 105.5 | 238.8 |
| Round 1, Nightly 49520539684 (`6b9fba34`): 221.5, 88.0, 55.0, 84.5, 151.0 | 88.0 | 221.5 |
| **Now, Nightly 49592047468 (`eeff1357`): 77, 97, 83, 76, 176** | **83** | **176** |

The code argument predicts "no change within noise" for TBT from the delta, and the reading is just that: median 83 against 88, the spread narrower, no run over 200. The comparison is valid: benchmarkIndex median 2,741 (5.7 % from B0 2,595; per-run 2,759, 2,677, 2,553, 2,776, 2,737, the lowest being 2,553, which is within 2 % of B0) against 2,839 in round 1 and 2,742 to 2,876 in the baseline. The runner is a little slower than round 1 and the figure is still lower, so the delta is not the cause of any rise. LCP median 321 ms (round 1 319, baseline 374); Slow 4G (report only) 980 LCP and 105 TBT. One run, 176 ms, is the tail (the orchestrating session asked that it be recorded): it is 24 ms under the limit, the median of 5 stands, and its position, the 5th run, is where the earlier tails were too (221.5 and 238.8), so it fits the same cause (the unattributable parse and layout tasks of a 1.4 MB document, round 1 section 1) and not a new one.

## 2. PRF-567-01: closed

| Check | Round 1 (`6b9fba34`) | Now (`eeff1357`) |
|---|---|---|
| CLS, cost view, Wi-Fi, 5 reports | 0, 0.048, 0.048, 0, 0 | **0.000 x 5** |
| CLS, cost view, Slow 4G, 5 reports | not read | **0.000 x 5** |
| Worst report | 0.048 on `div[data-cost-body]` | **0.000** |
| Merge condition (CLS at most 0.1 on every cost-view report) | not met on "no worse than before" | **met: 10 of 10** |

PRF-567-01 is **Closed (Fixed, verified by measurement)**. The cause was that a boundary of 500 rows is sent after the shell with nothing in its place. The fix is structural: the boundary holds the list only, so the panel and summary are the first grid child and the body is in column 2 from the first paint. Two limits, stated so the closure is not read wider than it is:

1. Lighthouse reads 360 px. The 1024 px layout is not in any report. What covers it is SQR-567-10 and -13 (the gutter, from 1024 px only, so the menu drawer's scroll lock does not take the bar twice) and the E2E test of the layout relation (L7-3 as amended, DL-792), which the orchestrating session reports green on CI 49586923961; I did not read that spec's result myself, I read the code of the fix and the layout reasoning only. The estimate I made in round 1 for the desktop (a lone body in column 1) no longer applies, because column 1 is no longer empty in the shell.
2. A phone whose summary text wraps to two lines is the case I flagged as residual for a placeholder; with the real summary in the shell it has its own height, so that residual is gone too.

## 3. Nightly read (run 49592047468)

| Item | Result |
|---|---|
| Run | `workflow_dispatch`, head `eeff13577ddb49af9a18d8d9ee7b0550f7ffb000`, which is the PR head, so the read counts (DL-781). Jobs: Lighthouse reference run, Capacity and latency (NFR-010, NFR-011), Warm the Playwright cache, Sweep, keyboard flows and browsers: success. "CI feedback time": failure, the only red job (the allowed red on the round-1 Nightly, DL-762 (b); I did not read why it failed this time) |
| benchmarkIndex | Wi-Fi 2,741 (5.7 % from B0 2,595), Slow 4G 2,709 (4.4 %): both comparable |
| lhci assertions | passed on all 6 URLs (as reported by the orchestrating session; the log summary I read shows the six pages with their medians) |

Wi-Fi (pass or fail), median of 5, read from the job's own summary:

| Page | LCP (ms) | TBT (ms) | Limit (TBT) | Per-run TBT, as relayed | CLS, as relayed |
|---|---:|---:|---:|---|---|
| `/estimates/Q-2099-0002/costs/1.1.1` (cost view) | 321 | **83** | 200 | 77, 97, 83, 76, 176 | 0.000 x 5 |
| `/masters/customers` | 291 | 91 | 200 | 125, 91, 111, 57, 89 | 0 |
| `/estimates/Q-2099-0001` (Engineer's workspace) | 208 | 38 | 200 | 58, 85, 38, 33, 33 | 0.011 x 5 (as before and as at round 1) |
| `/queue` | 315 | 17 | 200 | 30, 17, 13, 108, 7 | 0 |
| `/assign` | 293 | 0 | 200 | n/a | 0 |
| `/about` | 208 | 0 | 200 | n/a | 0 |

Slow 4G (report only): cost view LCP 980 / TBT 105; `/masters/customers` 1,102 / 64; `/estimates/Q-2099-0001` 646 / 59; `/queue` 956 / 18; `/assign` 953 / 0; `/about` 641 / 0.

**`/masters/customers` (the 234.5 ms TBT at `788c3366`, the 14.03 Nightly).** Recorded as the coordinator's ruling, and I have nothing to add against it: that figure belongs to the CR-04 drafts, it is already a composition condition on #1114 (TBT at most 200 ms after the 14.04 split), and it does not block #1115 or N. The evidence in this round fits the ruling: master's own code at `eeff1357` reads 91 ms median on the same page (maximum 125), which is what the hypothesis "the 14.04 split is missing on 14.02 and 14.03" predicts. I did not read the 14.03 run; the 234.5 figure is the brief's. #1115 changes nothing this route loads (Stage 11b shows 182,619 B on both sides).

## 4. Stage 11b, per route, master `4ccfe42c` against `eeff1357`

Read by me from both job logs: master push CI 49474755090, job 152303507370; #1115 CI 49586923961, job 152693308919. Gzip bytes of first-load JS.

| Route | master | `eeff1357` | Change |
|---|---:|---:|---:|
| `/estimates/[code]` | 196,900 | 196,933 | **+33** |
| `/estimates/[code]/costs/[slNo]` | 169,040 | 169,040 | 0 |
| `/estimates/[code]/export` | 170,609 | 170,609 | 0 |
| `/queue` | 195,445 | 195,445 | 0 |
| `/masters/customers` | 182,619 | 182,619 | 0 |
| `/masters/customers/[id]` | 187,224 | 187,224 | 0 |
| `/masters/materials` | 192,920 | 192,920 | 0 |
| `/masters/process` | 178,123 | 178,123 | 0 |
| `/assign` | 187,698 | 187,698 | 0 |
| `/audit` | 176,498 | 176,498 | 0 |
| `/config/checkpoints` | 181,007 | 181,007 | 0 |
| `/config/fields` | 178,368 | 178,368 | 0 |
| `/config/fields/[id]/formula` | 172,395 | 172,395 | 0 |
| `/config/fields/new` | 172,869 | 172,869 | 0 |
| `/settings` | 180,239 | 180,239 | 0 |
| `/users` | 174,555 | 174,555 | 0 |
| `/account` | 173,386 | 173,386 | 0 |
| `/about` | 164,867 | 164,867 | 0 |
| `/forgot-password` | 171,424 | 171,424 | 0 |
| `/reset-password` | 168,578 | 168,578 | 0 |
| `/sign-in` | 167,724 | 167,724 | 0 |
| not-found | 157,707 | 157,707 | 0 |
| `/` and `/design-system` | not measured (redirect and 404 as required) | not measured | n/a |

22 measured routes, all within the 200,000 B limit; no route grew by more than 1,000 B, so no reason line is owed. **The +33 B on `/estimates/[code]`:** the same 196,933 B as at `6b9fba34`, and `parts-tree-list.tsx` has no change since that commit, so the delta added nothing. Its source is the two shared client-reachable files: `parts-tree-list.tsx` (the `readOnlyArrow` prop threaded through `PartsTreeList` and `BranchItem`, the conditional `id` on the nested list, the `EMPTY_ARROW_CELL` class) and `node-kind-icon.tsx` (exported constants), which the Lead's review tree on that route imports. It is not the sprite, the boundary or `CostTree`, which are server-only and ship no script (reasoning, as in round 1; I did not build). The margin to DL-613's 197,000 B ceiling is still 67 B (PRF-567-02), and the 200,000 B limit has 3,067 B.

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| PRF-567-01 | Major, **Closed** | `src/components/features/cost-details/cost-tree.tsx` (boundary around the list only), `cost-details.tsx:201` | DL-780 (a4)(ii); CLS | Layout shift from a boundary sent after the shell | CLS 0.000 in 10 of 10 reports | none; verified, see section 2 |
| PRF-567-02 | Minor, open (unchanged) | `src/components/shared/parts-tree-list.tsx:53,72,80,118,144,154,156,169,177`; `node-kind-icon.tsx:24-26` | NFR-009; DL-613 ceiling 197,000 B | `/estimates/[code]` is 196,933 B: 67 B under the ceiling, 3,067 B under the limit | Any client change on that route before G8 crosses the ceiling | none for this PR; hold DL-780 (c)(4)(iv); re-read on N |
| PRF-567-03 | Info, carried | evidence only | DEF-200 closing rule (DL-652 (6)) | The cost view's median is lower and its tail narrower (now 83 ms, max 176), at benchmarkIndex 2,741, but the runner is still not the 2,000 case that gave 203 to 249 ms | The fix is real at a comparable runner; it is not proven at a slow one | keep the closing rule: a pass at the frozen head plus two `master` Nightlies. This Nightly is the head read |
| PRF-567-04 | Info, carried | `docs/02-product/prd.md` | NFR gap | No CLS figure in the PRD or the standards | CLS judged on "no worse than before" and 0.1 (assumed) | product-manager to decide; owner unchanged |
| PRF-567-05 | Info, carried | `lighthouserc.cjs:35-40` | DL-780 (a4)(ii) | The Lead's review page `/estimates/[code]` has no Nightly route; the route named `/estimates/Q-2099-0001` is the Engineer's workspace (CLS 0.011 x 5, as before) | Not measured, expected neutral | none for the developer; one Lead-role read on N if master wants it |
| PRF-567-06 | Info, carried | `icon-sprite.tsx` (`iconNodeOf`) | maintainability (reviewer-quality) | reads lucide internals; now read once at module load (SQR-567-01), so the five calls per request I noted in round 1 are gone | none | none; the unit test guards it |
| PRF-567-07 | Info, new | `src/app/globals.css:369-374` | NFR-009 (desktop, not measured) | `html:has([data-cost-tree])` inside `@media (min-width: 1024px)`: a `:has()` with the root as subject, active from 1024 px on every page of the app (it matches on the cost view only). Lighthouse (360 px) never evaluates it, so no Nightly figure covers its cost | My estimate is a few milliseconds at most on a desktop during streaming and none that a Lead would notice; the estimate rests on Blink's invalidation behaviour that I did not measure | none now. If a desktop trace is ever taken (QA or the delivery lead, H-series), look at "Recalculate style" for the cost view at 1366 px; if it were above about 10 ms, scope the selector to `body`'s descendant or set a class from the page |

## Reviewer-specific table
**NFR impact**

| NFR | Risk | Findings |
|-----|------|----------|
| NFR-009 TBT at most 200 ms (median of 5), cost view | Low: median 83 ms, all 5 runs under 200 (max 176), runner comparable (2,741) | PRF-567-03 |
| NFR-009 LCP at most 2,000 ms | None: 321 ms Wi-Fi, 980 ms Slow 4G | n/a |
| NFR-009 TBT, other five pages | None: 91, 38, 17, 0, 0 ms. `/masters/customers` carries its own composition condition on #1114 (coordinator's ruling) | n/a |
| NFR-009 first-load JS per route | Low for the limit (3,067 B on `/estimates/[code]`); 67 B to the DL-613 ceiling | PRF-567-02 |
| NFR-009 / Core Web Vitals CLS (no stated figure) | Closed: 0.000 in 10 of 10 cost-view reports; the 1024 px layout is outside Lighthouse | PRF-567-01 (closed), PRF-567-04, PRF-567-05 |
| Desktop style-recalculation cost of the `:has()` rule | Low, unmeasured | PRF-567-07 |
| NFR-010, NFR-011 | None: job success on the head | n/a |
| NFR-002 | Not my area; the delta adds no value to the page | n/a |

## Previous Findings (re-review)
| ID | Status | Evidence |
|----|--------|----------|
| PRF-567-01 | **Closed (Fixed)** | CLS 0.000 in 10 of 10 reports, Nightly 49592047468 at `eeff1357`; different fix from the one I suggested, and better |
| PRF-567-02 | Open, Minor, unchanged | 196,933 B on both heads |
| PRF-567-03 to -06 | Open, Info, carried | as above |

## DL-780 (c), performance side
- **(c)(i) "reviewer-performance's check is posted with no open Blocker, Critical or Major":** **met.** No open finding above Minor.
- **(c)(ii) cost view TBT at most 200 ms, median of 5, comparable runner:** met: 83 ms at benchmarkIndex 2,741.
- **(c)(iii) the three Stage 11b figures read by hand:** met: 196,933 B, 169,040 B, 170,609 B, read from the job log.
- **CLS merge condition (at most 0.1 on every cost-view report):** met, 10 of 10 at 0.000.
- The DEF-200 closing rule (a pass at the frozen head plus two `master` Nightlies) is unchanged and is master's, not mine.

## Hand-off
- Status: COMPLETE
- Verdict: APPROVE WITH COMMENTS. Open: Blocker 0, Critical 0, Major 0, Minor 1, Info 5. Closed this round: Major 1 (PRF-567-01)
- Artefacts written/updated: `docs/06-reviews/AQP-567/performance-delta-1.md`
- Jira / GitHub updates: none (not asked); the orchestrator posts the summary
- Open questions: none
- Risks raised: PRF-567-07 (desktop cost of the `:has()` rule, unmeasured, Info)
- Tooling gaps: no browser by rule, so the 1024 px layout and the `:has()` cost are read from source and reasoning; the per-run CLS and TBT are the orchestrating session's reading of the artifact (not downloaded by me); no `next build`
- Recommended next agent: orchestrator, for the #1115 merge decision with master's G6 ruling against DL-780 (c); reviewer-quality and reviewer-standards for their own deltas
