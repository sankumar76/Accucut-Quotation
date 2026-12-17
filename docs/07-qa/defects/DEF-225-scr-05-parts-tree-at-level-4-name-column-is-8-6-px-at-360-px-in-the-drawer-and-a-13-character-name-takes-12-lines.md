# DEF-225: SCR-05 parts tree at level 4: the name column is 8.6 px at 360 px in the drawer, and a 13-character name takes 12 lines (row 272 px) (Product, conformance; Sev-3, INTERIM)

| Field | Value |
|-------|-------|
| Story / AC | SCR-05, the Engineer's own parts tree (verified as the Engineer; an NFR-002 area). Sibling of DEF-223 (STORY-06.02, AQP-319), which is the SCR-06 reading. The SCR-05 tree's own story link is not set yet: master's DL-819 (6) asks for it, and the brief for this filing named only AQP-650. Graded as a conformance defect on the test plan's scale, not by an AC failing. |
| Severity | **Sev-3 Moderate (INTERIM)**, from master's DL-819 (6): the class of DEF-223 LV-5a graded in DL-818 (1). The name cannot be read as a word, every action stays reachable. Master confirms or re-grades it on the full run; any further row goes to master. |
| Priority | **P2 (Jira Medium).** Closed by the SAME single fix PR as DEF-223 (DL-819 (6) and (7)), merged before N-prime. |
| Type | Product (conformance; shared cause with DEF-223 LV-5a). Not a test defect and not an environment issue. |
| Status | **New** (2026-12-17). **Interim: the measured SCR-05 run is still in progress.** |
| Found by / date | ux-expert, interim SCR-05 report (run in progress), relayed by the main session and recorded by master in DL-819 (6), 2026-12-17; filed by qa-engineer, 2026-12-17. QA ran no browser, build or test: the figures are the ux-expert's. |
| Build / commit | Not yet stated in the interim report. The final record of the run will give it. Master's reads for DL-819 were of `origin/master` `41aa1e20`. |
| Environment | Local production build, invented data only. Role Engineer. Width 360 px, in the tree drawer. |
| Jira / GitHub | [AQP-652](https://sankumar76.atlassian.net/browse/AQP-652) / [#1141](https://github.com/sankumar76/Accucut-Quotation/issues/1141) (labels bug, sev-3, ai-delivery, conformance, final-review; Jira also aiid-DEF-225, agent-qa-engineer). Linked to AQP-650 (DEF-223) by "relates to". Searched first: JQL on `aiid-DEF-225` (none); the defects folder (highest file was DEF-224, DEF-225 free) and `origin/master` (no DEF-225). |

## Steps to Reproduce
Invented data only.
1. Build and start the app (production build, worker off, e-mail off).
2. Sign in as the Engineer (invented address at `example.test`).
3. Open an estimate whose parts tree has four levels, with a 13-character invented name on a level-4 row.
4. At 360 px open the tree drawer and read the level-4 row: the name column's width, the name's lines and the row's height.

## Expected Result
The level-4 name readable on a few lines, as at the other levels, and no row far taller than the mock-up's row heights.

## Actual Result
(Interim.) At 360 px in the drawer, level 4 has a name column of 8.6 px. A 13-character name takes 12 lines and the row is 272 px tall. The name cannot be read as a word; every action stays reachable. NFR-002 is clean in the interim report. Other widths, pointers and levels are not yet reported: the run is in progress.

## Evidence
The ux-expert's interim SCR-05 report, relayed by the main session; master's record in DL-819 (6) (`docs/00-governance/decision-log.md`). No test, log or screenshot of QA's own. The measured record will replace this section.

## Suspected Area
Same cause as DEF-223 LV-5a: `src/components/shared/parts-tree-list.tsx` (:154 the indent of the children list, :63 `LAST_INDENTED_LEVEL`, :69 the 44 px arrow cell `ARROW_CELL`) and `src/components/features/estimate-workspace/tree-row-face.tsx:17` (`TREE_ROW_LINK`). The Engineer's name has no hook of its own today (`data-row-name` is written only on the Lead's grid row), per DL-819 evidence (a).

## Fix and verification
ONE fix PR closes DEF-225 and DEF-223 (DL-819 (6) and (7)): same cause, same files, same decision. Order: Amendment 5 (ux-expert), master's check, then the fix PR, test-first, merged before N-prime. The acceptance terms of DL-818 (2) bind both trees; on SCR-05, which has no figure or count, T2 to T4 are stated as not applicable, and T1, T5, T6, T7 and T8 apply, with DL-819's T9 to T11 (DL-819 (5)). QA verifies DEF-225 as the Engineer at 320, 360, 768, 1024 and 1366 px, both pointers, levels 1 to 4.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
