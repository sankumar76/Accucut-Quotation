# DEF-225: SCR-05 parts tree at level 4: the name takes 12 lines or 5 lines (name column 2.2 to 22.6 px, row up to 320 px), and in Draft at 320 px the Delete button of a level-4 Part ends 6.4 px past its row (Product, conformance; Sev-3, FINAL)

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.02, the SCR-05 parts tree (AQP-302), with AQP-404 (rows and indent) and AQP-405 (row toolbar, for SE-2) related. SCR-05 is the Engineer's own parts tree (verified as the Engineer; an NFR-002 area). Sibling of DEF-223 (STORY-06.02, AQP-319), which is the SCR-06 reading. **No AC fails**, so the grade is by the conformance scale (DL-817 (3), DL-818 (1)). |
| Severity | **Sev-3 Moderate (FINAL)**, graded by master in DL-820 (4): SE-1 Sev-3 (the class of DEF-223 LV-5a), SE-2 Sev-3. The grade was interim in DL-819 (6) and is final now. The name cannot be read as a word; every action stays reachable; nothing scrolls sideways. |
| Priority | **P2 (Jira Medium).** Closed by the SAME single fix PR as DEF-223 (DL-819 (6), (7); DL-820 (1)), merged before N-prime. |
| Type | Product (conformance; shared cause with DEF-223 LV-5a). Not a test defect and not an environment issue. |
| Status | **22 Dec 2026 (qa-engineer): the hand look was done in part and PASSED on the phone drawer (H-1 L-H1-2); the tablet line L-H1-3 (the tree floor of 300 px with a finger, iPad) was NOT DONE and is part of the S6 (a) known gap. NOT closed here: it stays Fixed, CI-proven, not Verified, until the first update's tablet look. Jira AQP-652 still reads To Do. Section "Hand look at N-5" below.**  Earlier: **Fixed on `master` (#1144, squashed `ec9fb15b`, AQP-652); CI green at N-double-prime `9b230d3b` (regression of record 50437507785, attempt 1: 0 failed, 0 retries). The hand look (H-6 look lines) is pending. Reconciled 2026-12-19 (qa-engineer, DL-903); Jira AQP-652 still reads To Do. The file said New.** Earlier: **New** (2026-12-17). Final since DL-820 (4). |
| Found by / date | ux-expert, measured SCR-05 record `docs/03-ux/scr05-tree-levels-3-4-04764222-2026-12-17.md` (120 page loads, 1,920 row readings), 2026-12-17; graded by master in DL-819 (6) (interim) and DL-820 (4) (final); filed and updated by qa-engineer. QA ran no browser, build or test: the figures are the ux-expert's. |
| Build / commit | master `04764222` (production build). The reading stands for `41aa1e20` (its diff touches only `account-screen.tsx` and its tests), per DL-820 evidence. |
| Environment | Local production build, worker off, e-mail off, invented data only (six invented tasks, row name "Invented text"). Role Engineer. Widths 320, 360, 768, 1024 and 1366 px; mouse and finger. |
| Jira / GitHub | [AQP-652](https://sankumar76.atlassian.net/browse/AQP-652) / [#1141](https://github.com/sankumar76/Accucut-Quotation/issues/1141) (labels bug, sev-3, ai-delivery, conformance, final-review; Jira also aiid-DEF-225, agent-qa-engineer). Linked by "relates to" to AQP-650 (DEF-223), AQP-653 (DEF-226), AQP-302 (STORY-05.02), AQP-404 and AQP-405 (added 2026-12-17 after a search of AQP-652's existing links, which held only AQP-650). Jira description and GitHub issue updated to final on 2026-12-17 (Jira edit; GitHub comment). |

## Steps to Reproduce
Invented data only.
1. Build and start the app (production build, worker off, e-mail off).
2. Sign in as the Engineer (invented address at `example.test`).
3. Open an estimate whose parts tree has four levels, with a 13-character invented name ("Invented text") on a level-4 row (rows 1.1.1.1 and 1.1.2.1).
4. SE-1: read the level-4 row at 320 and 360 px in the tree drawer, and at 1024 and 1366 px with touch emulation in the tree column: the name column's width, the name's lines and the row's height.
5. SE-2: put the estimate in Draft (editing). At 320 px in the drawer, read the toolbar of the level-4 Part row 1.1.2.1 (buttons Move, Add fastener, Delete, 44 px each): the right edge of Delete against the row's right edge.

## Expected Result
The level-4 name readable on a few lines, as at the other levels, no row far taller than the mock-up's row heights, and the last toolbar button inside its row.

## Actual Result
Two findings, one defect (DL-820 (4)).
- **SE-1, Sev-3, the level-4 name: 12 of the 80 row positions** (each identical in all six fixtures). At 320 px the name column is 2.2 px, at 360 px 8.6 px: the name takes 12 lines of one letter and the row is 272 px (Prepared) or 320 px (Draft, with the toolbar line). With a finger at 1024 and 1366 px in the column the name column is 22.6 px: 5 lines ("Inv / ent / ed / tex / t") and the row is 118 px. The name cannot be read as a word; every action stays reachable and nothing scrolls.
- **SE-2, Sev-3, the Delete button of a level-4 Part at 320 px, Draft only: 2 row positions** (mouse and finger; row 1.1.2.1). The toolbar's box is 134 px wide in a slot of 130.6 px (the tree's 249.6 px less 119 px of indent), so the right edge of Delete is at 272 px and the row's at 265.6 px: **6.4 px past the row** (7.4 px for the box with its 1 px border). It is not cut and not scrolled (it sits in the drawer's own padding; the drawer's edge is at 281.6 px). At 360 px the three buttons end flush with the row's edge, and the box's 1 px border is 1.0 px past it: master ruled that a Pass at the probe's 1 px (DL-820 (4)). At 1024 and 1366 px with a finger it clears by 14 px; with a mouse by 70 px or more. The level-4 Fastener (two buttons, 88 px) and every other row fit at every width.
- No sideways scroll anywhere (0 px at page, body, drawer, panel and column), so no Sev-2. NFR-002 is clean: no cost, rate, figure, count or formula in the Engineer's tree, its page or any response of the page.

## Evidence
- `docs/03-ux/scr05-tree-levels-3-4-04764222-2026-12-17.md`: sections 1, 2 and 5 (grade matrix), section 6 (SE-1, SE-2), section 8a (SE-2 under the flat look), and the appendix (every row).
- Master's grades: DL-819 (6) (interim) and DL-820 (4) (final; SE-2 inside DEF-225; the 360 px border a Pass; the 26 Sev-4 positions to DEF-226) in `docs/00-governance/decision-log.md`.
- No test, log or screenshot of QA's own.

## Suspected Area
Same cause as DEF-223 LV-5a: `src/components/shared/parts-tree-list.tsx` (:154 the indent of the children list, :63 `LAST_INDENTED_LEVEL`, :69 the 44 px arrow cell `ARROW_CELL`) and `src/components/features/estimate-workspace/tree-row-face.tsx:17` (`TREE_ROW_LINK`). SE-2: the overflowing element is the toolbar box, `src/components/features/estimate-workspace/row-actions.tsx:51` (`TOOLBAR_BOX`, `flex w-fit`), in the slot at `parts-tree-list.tsx:127` (`TOOLBAR_SLOT`); the room is set by the same indent. The Engineer's name has no `data-row-name` hook of its own, but master confirmed in DL-820 (A) that the fix needs no new attribute.

## Fix and verification
ONE fix PR closes DEF-225 (SE-1 and SE-2) and DEF-223 (DL-819 (6), (7)); DL-820 (1) gave GO for it to start test-first on conditions C1 to C5, with the touch minimum of 300 px (F-1) and F-2 ruled before the rule block is committed. SE-2 closes under the flat look below 768 px (155.6 px of room against 134 px, by arithmetic, not measured). The tests must add a toolbar assertion that DL-818 (2)'s terms do not name: the last button of a level-4 Part ends inside its row at 320 and 360 px in Draft. On SCR-05, which has no figure or count, T2 to T4 are not applicable; T1, T5, T6, T7 and T8 apply, with DL-819's T9 to T11. QA verifies DEF-225 as the Engineer at 320, 360, 768, 1024 and 1366 px, both pointers, levels 1 to 4, in Prepared and Draft. The 26 Sev-4 positions of the same record are DEF-226 (AQP-653, #1142), closed on the same PR's evidence where the fix removes them.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added (incl. the toolbar assertion) | developer | | |
| Verified | qa-engineer | | |

## Hand look at N-5 (22 Dec 2026; qa-engineer; records only, nothing run, no browser, no build, no dispatch)
- **Pass (the delivery lead's tester, relayed):** L-H1-2, the phone drawer at levels 3 and 4 (SE-1: each name a readable column, never one or two letters a line; no sideways scroll; iPhone 17 Pro Max).
- **Not done:** L-H1-3, the iPad held wide (1024 px or wider), tree floor 300 px with a finger (DL-819 F-1). It is part of the S6 (a) known gap accepted at the G8 sign-off on 22 Dec 2026, to be read again on the first update's own hand checks.
- **To close:** QA verifies L-H1-3 on a tablet (or master and the delivery lead rule it closed on the phone look). Until then the Jira Bug stays open.
