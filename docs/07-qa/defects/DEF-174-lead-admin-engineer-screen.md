# DEF-174: Lead or Admin on an Engineer's estimate lacks the Engineer screen: parts-tree legend, input-completeness indicators, layout

| Field | Value |
|-------|-------|
| Story / AC | DEF-131 work (Lead/Admin view and edit of Engineer inputs), customer-reported |
| Severity | Sev-2 Major |
| Priority | P1 (High) |
| Type | Product |
| Status | New |
| Found by / date | the customer (reported to the delivery lead), logged by qa-engineer, 2026-12-04 |
| Build / commit | Reported on the Railway preview (e4d7e6dd); to be checked on master 89b97fc0 |
| Environment | Railway preview |
| Jira / GitHub | AQP-540 (relates to DEF-131, AQP-488) / issue #934 |

## Steps to Reproduce
1. As an Engineer, open an assigned estimate; note the parts-tree legend, the all/some/none inputs-entered indicators and the layout.
2. As a Lead or Admin, open or edit the same estimate.
3. Compare the two screens.

## Expected Result
The Lead or Admin gets the Engineer's screen (parts-tree legend, input-completeness indicators, same layout and states) and keeps their own extras: cost and price visibility, approval actions. NFR-002 still applies: Engineers never see cost.
## Actual Result
The Lead or Admin screen differs: legends and completeness indicators are missing and the layout is not neat.
## Evidence
Delivery lead: "When admin/lead works on the estimate that was assigned to an engineer, the screens are different (doesn't look neat)... doesn't show all the legends, doesn't show the indicator like if all inputs entered/some inputs entered etc. ... they should have the same experience as an engineer."

Size: may be big; give an estimate before building beyond the first slice. /estimates/[code] ceiling 194,100 B (DL-541). Combined security-and-quality review before merge (CLAUDE.md section 9 (2)).

## Suspected Area (optional)
Not investigated (developers do that).
## L2 read: slice 1 (completeness icons and the Row status legend, #935) on `master` (qa-engineer, 6 Dec 2026 UTC; test plan 0.3.252; read only, DL-233)
**DEF-174 STAYS OPEN until #941 (slice 2) and #942 (slice 3a) merge.** Slice 1 was squashed as `11f813ef` (AQP-540); its push run **47656865066** (attempt 1, `push`, created 13:45:47Z, all six jobs success) is read at three widths ([mobile] / [tablet] / [desktop]), every case on **attempt 1**, **no failed, no flaky and no retry line in any shard**:
- **Slice 1's own cases:** `estimate-review-tree.spec.ts:222` ("DEF-174: the row's status icon follows a save with no reload, its link says the status, and the Row status legend names the four statuses") 11.8 / 13.4 / 9.3 s (mobile / tablet / desktop); the file is 11 of 11 at each width. `estimate-review.spec.ts` (the added status mark, the link's name and the legend assertions in "AC-1, AC-2, AC-3: a calculated estimate, as a Lead", and the `expectFocusedClearOfStickyBars` step of "AC-6: not calculated") passes: 13 and 13 with one skip each at [mobile] and [tablet] (the same one case as on `bead53ce`, now `:570`, moved six lines by the slice), 14 of 14 at [desktop]. The Row status legend, the icon after a save with no reload, the accessible name and the axe scan on the Lead's tree are therefore shown passing on `master`.
- **The rest, same push:** totals mobile 884 / tablet 887 / desktop 1,033 passed, 0 failed; unit tests 597 files / 13,054 and 778 files / 18,974 (slice 1's `completeness-mark`, `review-tree-status`, `review-fold-scroll` and `review-tree-panel` tests are among them).
- **Stage 11b:** `/estimates/[code]` **194,933 B** (+83 B on 194,850 B, as master read); `/queue` 194,788 B.
- **Watches:** W-DEF161-2W did **not** fire: `estimate-review-tree.spec.ts:148` and `:161` passed on attempt 1 at all three widths (11.1 / 13.1 / 12.2 s and 11.9 / 14.4 / 12.1 s). W-PF14E `partform-placeholder:242` 11.8 / 13.8 / 13.9 s. `masters-table-actions:409` (DEF-183) 20.8 / 20.3 / 22.9 s at 768 / 1024 / 1366 px, no time-out. W-939 `unlock:206` 21.8 / 19.4 / 18.8 s. W-915 `:923` and TB-5 `:488` pass; `estimate-tree-width:497` [desktop] 14.0 s; `formula-editor:64` 15.1 / 18.4 / 17.2 s.
**The `:409` series on `master` (768 / 1024 / 1366 px, s):** `bb719000` 16.3 / 15.0 / 15.1; `255e1566` 19.9 / 20.2 / 21.5; `739ee091` 25.6 / 25.3 / 24.9; `bead53ce` 26.3 / 26.8 / 26.2; `11f813ef` 20.8 / 20.3 / 22.9 (shard 4 ran 24.8 min on this push, against 28.9 on `bead53ce`: the figure follows the shard's draw). Nothing was run by QA and slice 1's diff was not re-read.

## L2 read: slice 2 (the Lead's editable form is the Engineer's form, #941) on `master` (qa-engineer, 6 Dec 2026 UTC; test plan 0.3.255; read only, DL-233)
`master` push run **47661265777** (`728926b1`, #941's squash, DEF-174 slice 2, AQP-540), attempt 1, `push`, created 14:30:41Z, all six jobs success: **0 failed, 0 flaky, no retry** (703 + 702 + 715 + 703 passed). **Slice 2's own cases on attempt 1 at three widths:** `estimate-review-tree.spec.ts:221` ("DEF-174: a Lead chooses a surface treatment in the Engineer's list, it is saved, and the intro line and the list's hint are there") 11.6 / 14.9 / 7.3 s (mobile / tablet / desktop), and slice 1's `:246` 10.4 / 17.0 / 9.1 s; the file is 12 of 12 at each width; the added `estimate-review.spec.ts` assertions pass. **Watches did not fire:** W-DEF161-2W (`estimate-review-tree:148` 10.7 / 12.9 / 9.0 s and `:161` 9.1 / 13.9 / 8.2 s on attempt 1; `estimate-tree-names:425`, finding 1, 15.5 / 17.6 / 11.7 s on attempt 1); W-PF14E `partform-placeholder:242` 8.6 / 9.6 / 9.2 s; **`:409` (W-409-28, by title) 18.1 / 19.3 / 18.4 s at 768 / 1024 / 1366 px, no time-out** (series: 16 s `bb719000`, 20 s `255e1566`, 25 s `739ee091`, 26 s `bead53ce`, 21 s `11f813ef`, 28 s on #941's run of record, now 18 s; shard 4 ran 21.6 min); W-939 `unlock:206` 20.8 / 18.3 / 16.9 s; `review-download:69` (the #970 flake) passed 13.3 / 14.1 / 9.0 s; W-915 `:923` and TB-5 `:488` pass. **Stage 11b `/estimates/[code]` 194,932 B** (-1 B on 194,933 B: #941 measured +0 B) and `/queue` 194,791 B (+3 B). Totals mobile 885 / tablet 888 / desktop 1,034 passed, 0 failed; unit tests 598 files / 13,069 and 779 files / 18,989. Shard minutes 26.1 / 29.4 / 22.6 / 21.6: shard 2 is 6.8 min over the median of the others, with no failure. **DEF-174 stays open until #942 (slice 3a) merges.** Nothing was run by QA and #941's diff was not re-read.

## L2 read: slice 3a (the Lead's parts tree card: head, count, foot, group; #942) on `master`, and #942's run of record (qa-engineer, 6 Dec 2026 UTC; test plan 0.3.257; read only, DL-233)
**DEF-174 STAYS OPEN for slice 3b (#938): see "Status of DEF-174" below; the call is master's.**
- **#942's run of record, 47662029493** (head `b03d135a`, `pull_request`, attempt 1, all six jobs success; shards 146121503350, 146121503618, 146121503695, 146121503578): 705 + 705 + 717 + 705 passed, **0 failed, 0 flaky, no retry** (read by QA in the shard logs). On attempt 1 at three widths: W-DEF161-2W's cases `estimate-review-tree:148` and `:161` (10.3 / 9.8 / 14.9 s and 11.3 / 9.0 / 13.6 s), W-PF14E 8.4 / 8.8 / 11.1 s, W-939 `:206` 17.4 / 19.3 / 21.4 s, `estimate-tree-names:425` and `review-download:69`; `:409` (by title) 24.4 / 26.3 / 25.4 s at 768 / 1024 / 1366 px (shard 4 ran 29.8 min, 4.6 over the median of the others; no time-out). Stage 11b `/estimates/[code]` **195,070 B** (+138 B on 194,932 B), `/queue` 194,791 B, as master read. Unit tests 602 files / 13,111 and 783 files / 19,031.
- **The `master` push, run 47665971424** (`ac046b7f`, #942's squash, `push`, created 15:17:13Z, attempt 1, all six jobs success): **0 failed, 0 flaky, no retry** (705 + 705 + 717 + 705 passed). **Slice 3a's own cases on attempt 1 at three widths** (mobile / tablet / desktop): `estimate-review-tree.spec.ts:258` (even rows: same height with or without a figure, the second line under the name, the status icon on the first line, the figure right-aligned in tabular numerals) 8.9 / 8.9 / 7.8 s; `:346` (the form block is a card from 768 to 1023 px, plain below and above, its picture box the Engineer's) 6.2 / 5.9 / 5.8 s; `:375` (the Engineer's parts tree keeps its geometry: row height, tile, number, name and status icon in the same places) 8.4 / 10.8 / 5.7 s; slice 2's `:321` 15.1 / 15.1 / 11.1 s and slice 1's `:222` 10.7 / 12.3 / 8.0 s also pass; the file is 15 of 15 at each width; `estimate-review.spec.ts` 13 + 1 skip ([mobile], [tablet]; the same skip as before) and 14 ([desktop]). Totals mobile 888 / tablet 891 / desktop 1,037 passed, 0 failed.
- **Watches, all on attempt 1 at three widths, none fired:** W-DEF161-2W (`estimate-review-tree:148` 10.8 / 11.8 / 8.3 s and `:161` 12.1 / 12.9 / 8.6 s; `estimate-tree-names:425` 17.9 / 16.2 / 10.4 s); W-PF14E `partform-placeholder:242` 11.0 / 9.5 / 8.8 s; W-409-28 by title **14.5 / 14.8 / 14.1 s** (768 / 1024 / 1366 px; shard 4 ran 18.4 min, the lightest draw); W-939 `unlock:206` 18.6 / 21.3 / 15.5 s; `review-download:69` 16.6 / 12.5 / 8.2 s; DEF-184's cases `estimate-cleared` `:84` 21.0 / 24.5 / 16.2 s and `:155` 19.4 / 22.9 / 17.6 s; `estimate-warning:117` 15.7 / 23.3 / 14.2 s; **DEF-057's AC-10 case `rates-changed:325` passed on attempt 1 at 25.1 s [mobile]** (13.2 s [tablet], 9.6 s [desktop]): no failure, but 25.1 s is 84 % of the budget, noted for the DEF-057 watch; `ignore-restore` 17 of 17 per width.
- **Stage 11b (read by hand, the new base): `/estimates/[code]` 195,070 B** (unchanged from #942's run of record); `/queue` 194,791 B. **30 B are left under 195,100 B (DL-590 (3)).** Unit tests 602 files / 13,111 and 783 files / 19,031. Shard minutes 31.4 / 29.4 / 20.9 / 18.4: shard 1 is 10.5 min over the median of the others (20.9), shard 2 8.5 over, with no failure on either.
**Status of DEF-174 (QA's reading; master's call).** Slice 1 (the legend and completeness icons), slice 2 (the Lead's editable form is the Engineer's form) and slice 3a (the card look) are merged and their cases pass on `master` on attempt 1 at three widths. **Slice 3b (the phone drawer, the tablet toggle and Tree width resizing, #938) is not merged and is parked under its own delivery-lead question (DL-548 (5)).** DL-548 records the delivery lead's choice "B: all four before G8"; DEF-174's own wording is that the Lead and Admin get "the same experience as an engineer". QA's reading: **DEF-174 stays open for 3b**, because the delivery lead chose all four slices for it. **Whether to close it on 1, 2 and 3a and split 3b into its own defect or story is master's call (and the delivery lead's, because 3b carries the page-size question); QA does not decide it.** If master splits it, QA closes DEF-174 on the three read pushes above and opens the 3b item with the same watches. Nothing was run by QA and the slice diffs were not re-read.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
