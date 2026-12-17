# DEF-226: SCR-05 parts tree: the name takes two or three lines at 26 row positions (levels 2 to 4, 320 to 1366 px, both pointers) (Product, conformance; Sev-4, first update)

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.02, the SCR-05 parts tree (AQP-302). **No AC fails**, so the grade is Sev-4 (DL-820 (4), DL-818 (1)). The Engineer's tree; an NFR-002 area, clean. |
| Severity | **Sev-4 Minor**, graded by master in DL-820 (4): every wrap stays readable, cosmetic, no effect on use. The three-line level-3 name at 320 px was the flagged edge case; master confirmed it as Sev-4. |
| Priority | **P3 (Jira Low).** Placement: **FIRST UPDATE**, as DEF-224 (the same class on SCR-06), unless the DEF-225 / DEF-223 fix removes positions. |
| Type | Product (conformance; shared cause with DEF-225 SE-1). Not a test defect and not an environment issue. |
| Status | **New** (2026-12-17) |
| Found by / date | ux-expert, measured SCR-05 record `docs/03-ux/scr05-tree-levels-3-4-04764222-2026-12-17.md` (sections 2, 5 and 6, and the appendix), 2026-12-17; graded by master (DL-820 (4)); filed by qa-engineer. QA ran no browser, build or test: the figures are the ux-expert's. |
| Build / commit | master `04764222` (production build); the reading stands for `41aa1e20` (DL-820 evidence). |
| Environment | Local production build, worker off, e-mail off, invented data only (row name "Invented text"). Role Engineer. Mouse and finger. |
| Jira / GitHub | [AQP-653](https://sankumar76.atlassian.net/browse/AQP-653) / [#1142](https://github.com/sankumar76/Accucut-Quotation/issues/1142) (labels bug, sev-4, ai-delivery, conformance, final-review; Jira also aiid-DEF-226, agent-qa-engineer). Linked to AQP-302 (STORY-05.02) and AQP-652 (DEF-225) by "relates to". Searched first: JQL on `aiid-DEF-226` (none); the defects folder and `origin/master` (no DEF-226); GitHub issue search (none). |

## Steps to Reproduce
Invented data only.
1. Build and start the app (production build, worker off, e-mail off).
2. Sign in as the Engineer (invented address at `example.test`).
3. Open an estimate whose parts tree has four levels, with the invented row name "Invented text".
4. Read the tree rows at the widths and pointers in the table below, in the drawer (below 768 px) or the tree column (from 1024 px).

## Expected Result
The name on as few lines as the mock-up draws, within its row height.

## Actual Result
26 of the 80 row positions of the record wrap the name to two or three lines. Every wrap is readable; nothing scrolls sideways and every action stays reachable.

| Level | Width and pointer | Positions | Lines | Name column | Wrap |
|-------|-------------------|-----------|-------|-------------|------|
| 2 | 320 px, mouse and finger | 4 | 2 | 81.0 px | "Invented / text" |
| 3 | 320 px, mouse and finger | 6 | **3** | 41.6 px | "Invent / ed / text" (row 74 px; the edge case, Sev-4 per DL-820 (4)) |
| 3 | 360 px, mouse and finger | 6 | 2 | 48.0 px | "Invent / ed text" |
| 3 | 1024 and 1366 px, finger | 6 | 2 | 62.0 px | "Invented / text" |
| 4 | 1024 and 1366 px, mouse | 4 | 2 | 54.6 px | "Invente / d text" (the DEF-224 case on SCR-06, without a link line) |
| | **Total** | **26** | | | |

## Evidence
- `docs/03-ux/scr05-tree-levels-3-4-04764222-2026-12-17.md`: section 2 (verdict per grade class and Rule I), section 5 (grade matrix), section 6 ("Not graded as findings, for the record (Sev-4)") and the appendix (every row).
- DL-820 (4) in `docs/00-governance/decision-log.md`.
- No test, log or screenshot of QA's own.

## Suspected Area
Same cause as DEF-225 SE-1 and DEF-223: `src/components/shared/parts-tree-list.tsx` (:154 indent, :63, :69 arrow cell) and `src/components/features/estimate-workspace/tree-row-face.tsx:17`.

## Fix and verification
Not made a fix condition (DL-820 (4): first update). The DEF-225 / DEF-223 fix PR (flat look below 768 px, look M from 1024 px with touch, 300 px minimum on touch) may remove some of these positions; QA closes each on that PR's evidence, and any left stay on the first-update sign-off list. QA verifies as the Engineer at 320, 360, 768, 1024 and 1366 px, both pointers, levels 2 to 4.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed (or removed by the DEF-225 / DEF-223 fix) | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
