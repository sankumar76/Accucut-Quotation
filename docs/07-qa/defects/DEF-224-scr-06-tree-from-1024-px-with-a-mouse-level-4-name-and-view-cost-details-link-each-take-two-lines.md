# DEF-224: SCR-06 tree from 1024 px with a mouse: a level-4 row's name and its View cost details link each take two lines (Product, conformance; Sev-4, first update)

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.02 (AQP-319). **No AC fails**, so the grade is Sev-4 (DL-818 (1), LV-5b). |
| Severity | **Sev-4 Minor**, graded by master in DL-818 (1): both stay readable, cosmetic, no effect on use. |
| Priority | **P3 (Jira Low).** Placement by DL-818 (2) and (3): **FIRST UPDATE**, on the sign-off acceptance list (G8 draft decision 5), unless the DEF-223 fix removes it. |
| Type | Product (conformance; a gap in the design: A1.2 never rules the name at level 4). |
| Status | **New** (2026-12-17) |
| Found by / date | ux-expert, measured reading of levels 3 and 4 (`docs/03-ux/tree-levels-3-4-43d8c661-2026-12-17.md`, commit `25417023`, finding LV-5), 2026-12-17; graded by master (DL-818 (1)); filed by qa-engineer, 2026-12-17. QA ran no browser, build or test. |
| Build / commit | master `43d8c6612f2f1e6d59deaa5e3e361b1620370d74` (production build); the reading stands for `04764222` (DL-818 evidence (b)). |
| Environment | Local production build, invented data only. Roles Lead and Admin (identical). 1024 x 768 and 1366 x 768, mouse (no touch). |
| Jira / GitHub | [AQP-651](https://sankumar76.atlassian.net/browse/AQP-651) / [#1140](https://github.com/sankumar76/Accucut-Quotation/issues/1140) (labels bug, sev-4, ai-delivery, conformance, final-review; Jira also aiid-DEF-224, agent-qa-engineer). Linked to AQP-643 (DEF-216) and AQP-319 (STORY-06.02) by "relates to": this Jira site has no "is caused by" link type. Searched first: JQL on `aiid-DEF-224` (none); the defects folder and `origin/master` (no DEF-224); GitHub issue search (none). Sibling: DEF-223 (AQP-650, #1139). |

## Steps to Reproduce
Invented data only.
1. Build master `43d8c661` (production build) and start it (worker off, e-mail off).
2. Sign in as Lead or Admin (invented address at `example.test`). Open a calculated estimate whose tree has four levels.
3. Set the window to 1024 x 768 or 1366 x 768 with a mouse (no touch emulation) and read the tree card.
4. Read a level-4 row (for example 1.1.1.1): the lines of the name and of the "View cost details" link, and the row's height.

## Expected Result
The name and the link each on one line, within the row heights A1.5 and A3.4 sets.

## Actual Result
From the reading (LV-5, mouse case): the level-4 name takes 2 lines and "View cost details" wraps to 2 lines (48 px). Rows are 168 px (no typed count) and 188 px (typed count) at 1024 and 1366 px. Level-4 room for sub-line 1 is 80.6 px. Both stay readable. The same two lines are present with the short figure, which otherwise passes. (The Sev-3 sibling, the name at 360 px with 12 lines and with a finger from 1024 px with 5 lines, is in DEF-223.)

## Evidence
- `docs/03-ux/tree-levels-3-4-43d8c661-2026-12-17.md`, sections 5 and 6 (LV-5) and the appendix, tables "1024 px, mouse" and "1366 px, mouse", level-4 rows (name lines 2, heights 168 and 188 px).
- DL-818 (1) (the LV-5 split) and evidence (a): not made by #1131 (`TreeRowFace` and the link's grid columns are unchanged).

## Placement and related items
- **Sev-4, FIRST UPDATE** (DL-818 (2), (3)); on the sign-off acceptance list (G8 draft decision 5).
- The DEF-223 fix adds no bytes or code for this defect alone (RISK-060 has 36 to 37 B of room). If the fix's room change removes it, QA closes it on that PR's evidence and it leaves decision 5.
- Not made by the fix set (DL-816's placement rule), so the fix-before-N-prime rule does not apply to it.

## Suspected Area
`src/components/features/estimate-review/review-tree-row.tsx` (the link in grid columns `col-start-3 col-span-2`) and `src/components/features/estimate-workspace/tree-row-face.tsx` (the name), as for DEF-223.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed (or removed by the DEF-223 fix) | developer | | |
| Regression test added | developer | | |
| Verified (level-4 row at 1024 and 1366 px, mouse, Lead and Admin) | qa-engineer | | |
