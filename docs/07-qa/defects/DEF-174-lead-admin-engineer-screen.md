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

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
