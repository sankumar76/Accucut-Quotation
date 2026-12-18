# DEF-226: SCR-05 parts tree: the name takes two or three lines at 26 row positions (levels 2 to 4, 320 to 1366 px, both pointers) (Product, conformance; Sev-4, first update)

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.02, the SCR-05 parts tree (AQP-302). **No AC fails**, so the grade is Sev-4 (DL-820 (4), DL-818 (1)). The Engineer's tree; an NFR-002 area, clean. |
| Severity | **Sev-4 Minor**, graded by master in DL-820 (4): every wrap stays readable, cosmetic, no effect on use. The three-line level-3 name at 320 px was the flagged edge case; master confirmed it as Sev-4. |
| Priority | **P3 (Jira Low).** Placement: **FIRST UPDATE**, as DEF-224 (the same class on SCR-06), unless the DEF-225 / DEF-223 fix removes positions. |
| Type | Product (conformance; shared cause with DEF-225 SE-1). Not a test defect and not an environment issue. |
| Status | **VERIFIED and CLOSED on the Engineer's tree (SCR-05) at N-prime `cc89d87b`, 2026-12-18** (fix #1146 = `45ca1ecd`; Jira AQP-653 Done; GitHub #1142 closed by the merge). Re-graded **Sev-3** by DL-829 (1) (a word broken more than once, DL-821); the file's first grade was Sev-4 (DL-820 (4)). Two things stay open and are not this record's: DEF-229 (known limit) and the SCR-06 baseline case (section below). |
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
| Fixed: wrap the row (DL-830, A5.26, A5.27; DL-831, DL-832) | developer | 2026-12-18 | #1146, `45ca1ecd`, `fix/AQP-653-scr05-wrap` |
| Regression test added | developer | 2026-12-18 | `tests/e2e/estimate-tree-deep-rows.spec.ts:342`, `:394`, `:463`, `:533` |
| Verified (SCR-05 terms) | qa-engineer | 2026-12-18 | master push run 50266603012 at `cc89d87b`, see below |

---
## Verification at N-prime `cc89d87b` (18 Dec 2026; qa-engineer; DL-834 (2) (iii); read only: `git`, `gh run view` and the job logs streamed to new scratch folders, nothing run, no local browser)
**Fix merged:** #1146 is `45ca1ecdb416c17edac431d28930e7b1e131bf3a` (squash, 2026-12-18T06:31:27Z; "Closes #1142 and #1145"; DEF-229 accepted as a known limit, DL-833), the one parent of N-prime `cc89d87b`. The delivery lead chose option 1 "Wrap the row" (DL-830); master confirmed ruling A5.26 (DL-831) and A5.27 (DL-832).

**Regression of record: CI 50266603012** (push, `master`, attempt 1, 7 of 7 jobs `success`; E2E 2,990 passed, 144 skipped, 0 failed, 0 flaky, no `retry #`). The #1146 cases passed on [desktop] attempt 1 (the other two projects skip them by design, `OWN_WIDTH`):

| Case | Terms | Result |
|---|---|---|
| `estimate-tree-deep-rows.spec.ts:342` (A5.26, SCR-05, mouse at 1024 px, tree 248, 252, 256, 264, 265, 266, 280, 292, 299, 300, 301, 320, 400 px) | level 4 wraps below 300 px and level 3 below 265 px, levels 1 and 2 never wrap at 248 or wider; link heights equal the A5.26 model (+/-2); name column at least 36 px (+/-2); a word in at most two line boxes; line limits at 248, 256, 264, 280 and 320; icon 0 px past the row (no exception) and inside the name's vertical span; nothing scrolls sideways | PASS |
| `:394` (level 5 row, 248 to 320 px) | icon never alone; "Invented text" at most 2 lines; link heights 100 / 100 / 100 / 80 / 58 / 58 px | PASS |
| `:463` (A5.27 triangle variant, blocked Calculate, level 3, 4 and 5, 248 to 400 px) | same terms with the triangle; the one exception is DEF-229 (level 5 at 248 px: column 28.0 px, 4 lines "Inv / ent / ed / text", link 144.0 px, as printed) | PASS |
| `estimate-tree-width-touch.spec.ts:265` and `:309` (E-6, DEF-227 (b), (a)) | mouse minimum 248 px; the Engineer's page and body read 0 at 248 and 256 px | PASS |

**Printed values vary with the width** (for example, the triangle case at 256 px, level 4 row 1.1.1.5: wrapped, link 80.0 px, name box 107.0 px, column 57.0 px, 2 lines "Invente / d text"; at 264 px level 3: wrapped, link 58.0 px, column 86.0 px, 1 line), so these cases do read the stored width: they wait for the part form (`waitForForm`) after the reload.

**Not claimed by this record:**
1. **SCR-06 baseline case `:533`** ("the Lead's level 4 name column stays 56 px, 2 lines"). It passes, but it reads the page right after `goto` with no wait for hydration (the stored width is applied after hydration, `use-tree-width.ts:56` and `:65-67`) and never asserts that the tree has the stored width. It can therefore read the default 320 px layout and pass vacuously at 248 to 300 px. The ux-expert's measured re-check (`docs/03-ux/rulings/nprime-recheck-2026-12-18.md`, F-2) read the Lead's level 4 name column at 0.0, 0.0, 0.0, 14.6 and 34.6 px at 248, 256, 264, 280 and 300 px. Reported to the coordinator on 18 Dec; no ruling here and no defect filed yet for the case (a Test defect, DEF-231, is held until the coordinator says so).
2. The Sev-4 positions of the original 26 that DEF-226's first grade listed (level 2 and 3 names at 320 and 360 px, level 3 with a finger) are as DL-820 (4) graded them (first update) and are not claimed closed by #1146 (DL-830: touch, phones and 768 px are unchanged).
3. DEF-229 (AQP-656 / #1147) is the known limit for level 5 with blocked Calculate at 248 to 255 px.
