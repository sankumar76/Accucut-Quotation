# DEF-200: Nightly 48053862788 ("Lighthouse reference run", `schedule`, `master` `cbd917bf`, 8 Dec 2026 11:51Z): total blocking time (median of five) 206.8 ms against the 200 ms limit on `/estimates/<code>/costs/1.1.1` (NFR-009); the same assertion failed on 4 Dec at 207 ms on `/masters/customers`; passed on 5, 6 and 7 Dec; type Performance (NFR-009), product not excluded, Sev-3, P3

> **Logged 2026-12-08 by qa-engineer on master's DL-652 (6)** ("A failed NFR-009 assertion on `master` is a defect signal, even when it sits near the limit"). Read only: the Nightly's job log read with `gh`; nothing was run or re-run (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | NFR-009 (total blocking time at most 200 ms on the agreed phone speed profile); G8-C-NFR9 (met on Nightly 47246088132, 4 Dec); DL-251 (reviewer-performance measures NFR-009 at the frozen head); decision 4 of `g8-readiness-decisions.md` (the Lead's review page speed) |
| Severity | **Sev-3 Moderate** (master, DL-652 (6)). 3.4 % over the limit on a median of a spread of 157 to 252 ms, on a shared runner |
| Priority | **P3** (Jira Medium). **Not a required check: it does not hold any squash and is not part of DL-608 (5)** |
| Type | **Performance (NFR-009), product not excluded** |
| Owner | **reviewer-performance**, who measures NFR-009 at the frozen head under DL-251 (G8-C-NFR9). Any fix is a developer's hardening-window item. **Raising the limit needs the delivery lead's word** |
| Status | **Open (opened 2026-12-08). 2026-12-15: fix merged as N `eadb32e0` (#1115, DL-802); pass at the frozen head read (Nightly 49592047468, cost view TBT median 83 ms); next two scheduled `master` Nightlies: 0 of 2 so far. Not closed.** |
| Jira / GitHub | [AQP-567](https://sankumar76.atlassian.net/browse/AQP-567) / [#1033](https://github.com/sankumar76/Accucut-Quotation/issues/1033), cross-linked (relates to AQP-1; labels `ai-delivery`, `aiid-DEF-200`, `agent-qa-engineer`, `bug`, `sev-3`, `performance`, `nfr-009`, `g8-c-nfr9`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`) |

## Evidence
Nightly **48053862788** (`schedule`, `master` `cbd917bf`, created 2026-12-08T11:51:49Z), job 147434189907 "Lighthouse reference run": `total-blocking-time failure for maxNumericValue assertion`, expected `<=200`, found **206.84 ms** (median of five), all values 221.3, 156.8, 170.3, 206.8, 252.3 ms, on `http://localhost:3000/estimates/Q-2099-0002/costs/1.1.1` (one result for that URL). Same run: "Capacity and latency (NFR-010, NFR-011)", "Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)" and the cache warm-up `success`; "CI feedback time" `failure` (the accepted, non-required DL-286 job, DL-275 and RISK-023).
History of the Lighthouse job on `master` Nightlies: 4 Dec 47248003434 `failure` (the same assertion: found 207 ms on `/masters/customers`, values 106, 207, 207.9, 195.4, 222.5); **5 Dec 47502045507, 6 Dec 47630014063 and 7 Dec 47793800349 `success`**; 8 Dec 48053862788 `failure`. G8-C-NFR9 was met on `workflow_dispatch` Nightly 47246088132 (4 Dec) and DEF-165 closed on it. Related: DEF-165 (closed; the Nightly red since 1 Dec).

## Closing rule (master's DL-652 (6), exactly)
**Owner: reviewer-performance, who measures NFR-009 at the frozen head under DL-251 (G8-C-NFR9). That reading decides the DEF: a pass on this route (median of 5) at the frozen head, together with the next two Nightlies passing, closes it. A miss there goes to decision 4 (DL-251) as G8-C-NFR9 says. Before that, if the route misses again on a Nightly, reviewer-performance reads the Lighthouse report's long tasks for `/costs/1.1.1` from the job's artifacts or log (no CI change, section 9 (4)). Any fix is a developer's hardening-window item. Raising the limit needs the delivery lead's word.** It does NOT hold squashes.

## Recurrence read, 2026-12-15 (qa-engineer, at the coordinator's direction; read only)
Searched first (Jira `aiid-DEF-200`, text "total-blocking-time" and "TBT"; GitHub issues; `docs/07-qa/defects/` on `origin/master` and this branch): **this defect is the only one for the route, so no new DEF was opened.** The route has now failed the same assertion on 8 Nightly runs (1 on `master`, 7 on pull-request branches), so the recurrence is added here, to AQP-567 and to #1033. The next free number, if a split is wanted, is DEF-213. **NOT charged to CR-04: the page and its tree column predate it (AQP-452, #789, 26 Nov); the CR-04 story branches touch no cost-view code, and the slow-runner pattern below explains the readings.** Read from the job logs and the `lighthouse-reports` artifacts with `gh` (read only; nothing run, re-run or cancelled).

### Samples: `/estimates/Q-2099-0002/costs/1.1.1`, Wi-Fi profile, median of 5 (limit 200 ms)
| Run | Branch (PR) | Head | Created (UTC) | TBT median (ms) | benchmarkIndex (median of 30) |
|---|---|---|---|---:|---:|
| 48053862788 | `master` (schedule) | `cbd917bf` | 2026-12-08 11:51 | **206.8** | 2,424 |
| 49148550927 | `feat/AQP-582-customer-record-page` (#1101) | `cdc21837` | 2026-12-13 18:42 | **210.8** | 2,007 |
| 49173438061 | `feat/AQP-582-customer-record-page` (#1101) | `1abbef7f` | 2026-12-13 22:36 | **221.3** | 2,222 |
| 49309731469 | `feat/AQP-583-customer-import-preview` (#1106) | `b45cb68e` | 2026-12-14 14:30 | **210.8** (and `/masters/customers` 244.3) | 2,007 |
| 49390935624 | `feat/AQP-583-customer-import-preview` (#1106) | `ca593122` | 2026-12-14 20:57 | **249.3** | 2,020 |
| 49454321263 | `feat/AQP-585-customer-list-download` (#1110) | `18de274e` | 2026-12-15 03:21 | **244.0** (and `/masters/customers` 207.3) | 1,972 |
| 49474809563 | `feat/AQP-582-customer-record-page` (#1101) | `a79a1d72` | 2026-12-15 05:54 | **203.0** | 2,511 |
| 49489610147 | `feat/AQP-584-customer-import-confirm` (#1112) | `4fe56018` | 2026-12-15 07:37 | **225.5** | 2,019 |

Same assertion on `/masters/customers` (a second route, same class of page): 4 Dec master 47248003434 (207.0, index 2,016), and PR runs 49155840733 (204.5), 49161964629 (220.5), 49165138284 (202.8), 49366785861 (214.3), 49309731469 (244.3), 49454321263 (207.3).

**Other routes in the same failing run (49489610147, medians):** `/about` 0, `/assign` 7.5, `/estimates/Q-2099-0001` 104.2, `/masters/customers` 119.5, `/queue` 33.5. In 48053862788: 0, 2.5, 43.5, 98.3, 28.5. The cost view is the heaviest route in every run.

**Master, all 12 Nightlies 4 to 14 Dec (cost view median, ms):** 168.0, 85.5, 81.5, 105.8, **206.8 (fail)**, 164.8, 105.5, 65.5, 122.8, 159.0, 111.5, 61.0. **The master Nightly has failed the Lighthouse job on this route 1 time in 12** (and 1 time on `/masters/customers`, 4 Dec): 2 of 12 Lighthouse jobs red. Across all Nightly runs listed (60, 55 with a Lighthouse job finished): 13 red, 42 green. The Nightly workflow is red every day for another job ("CI feedback time", DL-286); that is not this defect.

### Cause (code read plus the report data; confidence stated)
1. **The page is heavy by construction: it draws all 500 rows of the parts tree (high, about 85 %).** `costs/[slNo]/page.tsx` reads the whole tree (`getTree`) and `CostDetails` hands it to `CostTree` / `PartsTreeList`, which draws every row, each with a wrapper `div`, an arrow cell, a kind icon (an inline SVG), a link and long Tailwind class strings. In the 5 reports of run 49489610147 the document is **1.89 MB** (the Engineer's workspace is 53 KB, `/about` 50 KB), and **1.016 MB of that is the inline React Server Components payload** (`self.__next_f.push`), the same rows again in serialised form. The browser must parse the 1.9 MB HTML, evaluate the 1 MB payload and have React reconcile about 500 rows.
2. **What the long tasks are (medium-high, about 75 %).** In every one of the 5 reports the biggest single task is 196 to 209 ms in the framework chunk (`257mghfoz-7do.js`, 229 KB, "Script Evaluation" 250 to 276 ms) at about 560 to 800 ms: React's hydration of that tree (hydration of the root is not time-sliced). Next come the document's own script (84 to 104 ms) and unattributed tasks of 60 to 150 ms (HTML parse and layout). The shell alone costs nothing: `/about` runs the same shell chunks with TBT 0.
3. **The margin is thin, so a slow runner decides it (high, about 85 %).** On `master` the same code reads 61 to 207 ms (single runs 55 to 272 ms inside one run). The 8 red runs have a median `benchmarkIndex` of 1,972 to 2,511 (5 of 8 at about 2,000); the green master runs sit at 2,317 to 3,549. B0 is 2,594.5 and the band is 25 % (floor 1,946), so a run at about 2,000 is "comparable" by the rule yet reads 210 to 250 ms. This agrees with reviewer-performance's table on #1033 (the same code 165 ms at index 2,520 and 183 ms at 2,011). The 7 PR-branch misses are not shown to come from the CR-04 changes: those branches touch no cost-view file; they do change the shared shell (`app-shell.tsx`, a few lines that close the menu drawer on a route change) and small shared pieces (`notice.tsx`, `form-field.tsx`), but the shell alone reads TBT 0 on `/about`, so it cannot explain 200 ms. A small shared-code effect is not excluded (not measured). The same branches' green runs and the master spread point to the runner.
4. **History (high):** the tree column was added on 26 Nov (AQP-452); until 3 Dec the key screen opened an assembly row and read a 404 page (DEF-165, fixed by #912, `8b7edb73`), so the Nightly had no real reading of this page before 4 Dec. The early "cost view 0 ms" in the test plan was that 404 page.

### Fix options (not implemented)
| # | Option | Effect | Confidence it brings the median under 200 ms with margin | Cost and who decides |
|---|---|---|---|---|
| A | Put `CostTree` in its own `<Suspense>` boundary (after the `notFound()` and `forbidden()` checks, so the status codes are kept) so React hydrates it in time slices and not in one task | Splits the 200 ms task into short ones; no change to what the Lead sees | Medium (60 %); must be measured | Small. developer; UX unaffected |
| B | Cut the bytes of each tree row (drop the wrapper `div` and the arrow cell on this read-only tree, share one icon, shorter class strings); the markup and the payload both fall | Smaller HTML, payload and reconcile work in proportion | Medium (60 % alone, 80 % with A) | Medium. developer; the mock-up must still match (build-must-match-design): ux-expert check |
| C | Draw only the open row's branch (ancestors, siblings, children) and let the rest open on demand | Removes most of the 1 MB | High (90 %) | A change the Lead can see: needs the ux-expert and the product-owner. After G8 unless the delivery lead says otherwise |
| D | Change the gate: keep the 200 ms line, but read the median of 5 only at a `benchmarkIndex` within 10 % of B0 (re-run otherwise), or report the cost view without asserting it | Stops the red Nightly; does not speed the page | n/a | NFR-009 targets change only on the delivery lead's word (PRD) |

### Recommendation (Sev-3 stays; hardening window; a G8 known item)
1. **Keep Sev-3, P3, hardening window, and hold no squash.** 1 miss in 12 on `master`, at 3 % over the limit, on a slow runner.
2. **If the delivery lead wants the route to have margin before G8: A and B together, then one Nightly read** (reviewer-performance's closing rule below stays). C only with a UX ruling.
3. **Do not widen the closing rule's reading to the CR-04 stories.** Their red Lighthouse runs show the same pattern as `master`'s and are not shown to be caused by them. The Nightly on a PR branch is not a required check.
4. **Flag to the delivery lead / master: this is a G8 known item** (the master Nightly has failed it on 8 Dec; the same assertion failed on `/masters/customers` on 4 Dec). Suggest recording `/masters/customers` (3.7 MB document, 500 customers) in the same item or a sibling DEF; it was not split here.

## Closing-rule read at N, 2026-12-15 (qa-engineer; DL-802 (C) (v), DL-780 (a4); read only, nothing run or re-run)
Detail: `docs/07-qa/N-eadb32e0-read.md`, section 8.

| Term of DL-652 (6) / DL-780 (a4) | Evidence | State |
|---|---|---|
| Fix merged | #1115 (AQP-567) squashed on `master` as **N `eadb32e024554aa4d8ecf13b15314374f9d3a213`**: one parent `4ccfe42c`, tree `7cc9d59e...` equal to `eeff1357`'s. Option A (the `Suspense` boundary around `CostTree`) and option B (shorter rows, one sprite) as built; no closing keyword was used in the squash, so GitHub did not close anything | Met |
| Leg 1: a pass at the frozen head (cost view TBT median of 5 at most 200 ms on a comparable runner; CLS no worse) | Nightly **49592047468** (`workflow_dispatch`, head `eeff1357`, tree-equal to N, attempt 1), Lighthouse job 152711853250, Wi-Fi: `/estimates/Q-2099-0002/costs/1.1.1` **TBT median 83 ms** (LCP 321 ms), median benchmarkIndex 2,741 (5.7 % from B0 2,595, comparable); Slow 4G 105 ms at 2,709. Reading: the job log (QA read the table itself). **CLS 0.000 in 10 of 10 cost-view reports**: as relayed by the orchestrator from the `lighthouse-reports` artifact; QA did not re-read the artifact. The red "CI feedback time" job is the one allowed red (DL-762 (b)) | Met |
| Legs 2 and 3: the next two scheduled `master` Nightlies after N | N was pushed 2026-12-15 17:21Z. The newest scheduled `master` Nightly is 49324189426 (14 Dec, head `92c7de1c`), which precedes N and does not count | **n of 2 Nightlies: 0 so far** |

**DEF-200 stays open.** At G8 it reads "fix merged, pass at the frozen head, 0 of 2 Nightlies" (more if the next two have run by then); G8 does not wait for them (DL-780 (a4)). QA reads each scheduled `master` Nightly after N as it arrives, under DL-781 (iv)'s revert rule, and counts it here: a cost-view TBT median at or under 200 ms on a comparable runner counts 1; a miss comes to master the same day. Owner for the pass: reviewer-performance (DL-251); QA records the count. Severity and priority unchanged (Sev-3, P3).
