# DEF-229: SCR-05 Engineer parts tree, with a mouse and a narrow tree: a level-5 row flagged by a blocked Calculate (status icon plus triangle) at 248 to 255 px has a name column of about 28 px and splits a word twice; a 13 or 14 character level-5 row number runs up to 12 px past the row below a 253 to 260 px tree (Product, conformance; Sev-3, G8 known limit for the first update)

| Field | Value |
|-------|-------|
| Story / AC | STORY-CR01.3E, the resizable parts tree panel (AQP-426), and the SCR-05 Engineer parts tree (the draft tree, deep rows). Ruling A5.26 (the row wraps with a mouse) and A5.27 (the triangle row) in `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`. Related: DEF-226 and DEF-228 (the wrap and the status-icon overhang, closed by PR #1146), DEF-227 (b) (mouse minimum 248 px, which put 248 to 255 px in reach). |
| Severity | **Sev-3 Moderate** for item (i) (DL-832 (2): a word split more than once in a name column under 36 px; nothing is clipped and nothing scrolls the page). Item (ii) **alone is the Sev-4 class** (DL-831 (c), DL-832 (3)); it is filed under this one number because it has the same cause and the same tree widths. Sev-2 only if a reading shows the row cannot be read or used even after scrolling; no such reading exists. |
| Priority | **P3 (Jira Medium).** Placement: **G8 KNOWN LIMIT, for the first update.** The delivery lead chose "Accept as known limit" on 2026-12-18 (DL-833 and DL-833 note (1); item (i) at 05:49:16Z, item (ii) at 05:58:57Z). It does not hold PR #1146 or N-prime. |
| Type | Product (conformance to the A5.27 expected states at 248 to 255 px). Not a test defect and not an environment issue. **Not caused by PR #1146**: the rule that wraps the row is what makes the level-5 flagged row readable from 256 px; below 256 px the room is short by the model's arithmetic, and the wrap cannot make more of it. |
| Status | **New, ACCEPTED as a known limit (2026-12-18).** Fix route for the first update: only a change the delivery lead can see (the mouse minimum raised to 256 px, or a redesign of the flagged row). Both were offered and declined for G8. |
| Found by / date | ux-expert, in ruling A5.27 (the question on 248 to 255 px) and master, DL-832 (1) to (3), from arithmetic on the A5.27 room figures; filed by qa-engineer 2026-12-18. **Nobody has read these two items in a browser.** QA ran no browser, build or test for this filing: the figures below are the ruling's and master's arithmetic (the model is good to about 5 percent), and the one measurement is PR #1146's own E2E case (see Evidence). |
| Build / commit | PR #1146 head `8ef09e0e` on `fix/AQP-653-scr05-wrap` (open at filing; its checks Stages 1 to 11b and E2E shards 1 to 5 were green or pending, no failures); `origin/master` `ec9fb15b` has the 248 px minimum and not the wrap rule. |
| Environment | Local production build, worker off, e-mail off, invented data only. Role Engineer (the SCR-05 draft tree). A mouse (`pointer: fine`) at 1024 px or wider, a tree width of 248 to 255 px from the handle, the Home key (248 px) or a stored 240 to 247 px (shown as 248). |
| Jira / GitHub | [AQP-656](https://sankumar76.atlassian.net/browse/AQP-656) / [#1147](https://github.com/sankumar76/Accucut-Quotation/issues/1147) (labels bug, sev-3; Jira also ai-delivery, aiid-DEF-229, known-limit, sev-3; type Bug, priority Medium). Linked by "relates to" to AQP-653 (DEF-226 and DEF-228, PR #1146) and AQP-426 (STORY-CR01.3E). GitHub title: "DEF-229 (AQP-656): SCR-05 level-5 flagged row at 248-255 px splits a word twice; long level-5 number past the row (Sev-3, G8 known limit)". |

## Steps to Reproduce
Invented data only.
1. Build and start the app (production build, worker off, e-mail off).
2. Sign in as the Engineer (invented address at `example.test`), using a mouse (`pointer: fine`), window 1024 px wide or more.
3. Open a Draft estimate with a five-level tree: a Main Assembly, a Sub-Assembly at each of levels 2, 3 and 4, and a Part at level 5 whose name is a two-word invented text ("Invented text"). Press Calculate with one input of that Part still missing, so the Calculate is blocked and the Part is flagged (a status icon and a red triangle beside the name).
4. (i) Set the tree width to 248 px (the Home key on the handle), then 252 and 255 px (the arrow keys), and read the level-5 flagged row: the width of its name column, the number of lines the name takes, and where the word "Invented" is broken.
5. (ii) On a level-5 row whose number is 13 or 14 characters long (for example a Part with a deep, wide numbering such as "1.12.12.12.12.1" on a long list), set the tree to 253 and 260 px and read the number's right edge against the row below it, and whether the tree list scrolls sideways.
6. Repeat step 4 at 256 px for comparison.

## Expected Result
Per A5.27 and DL-831 note (1): a flagged level-5 row has a name column of at least 34 px, at most three lines and one split per word, both icons beside the name, and no sideways scroll; a row number never runs past its row.

## Actual Result
Model, from ruling A5.27: the name column is T - 220 px at level 5 (T is the tree width; link T - 53 - 21 x L; W = link - 12; the level-5 number is 63 px for single digits). The icons stay beside the name, and nothing else spills.

**Item (i) (Sev-3): the flagged level-5 row, tree 248 to 255 px.**

| Tree width T | Name column | Lines | Words split | Reading |
|--------------|-------------|-------|-------------|---------|
| 248 (the mouse minimum, and the Home key) | about 28 px | 4 | "Invented" twice ("Inv / ent / ed / text") | Fails the DL-831 note (1) terms (column below 34, one split per word). Row height 78 px by the ruling. |
| 252 | about 32 px | 4 | "Invented" twice (by the arithmetic) | Same class. Not asserted by any test. |
| 255 | about 35 px | 3 to 4 | borderline (one or two splits) | Within the model's 5 percent of the 36 px line. Not asserted by any test. |
| 256 (the Narrow preset) | 36 px | 3 | once ("Inve / nted / text") | Meets DL-831 note (1). **Every term is met from 256 px.** |

A level-5 row with no flag at 248 px is 52 px high on two lines and reads normally (the plain level-5 row wraps below T = 335 and keeps its name column).

**Item (ii) (Sev-4 class on its own): a long level-5 number, tree 253 to 260 px.** A level-5 row number of 13 or 14 characters is wider than the link's padding box below T = 253 (13 characters) or T = 260 (14 characters). It runs up to **12 px past the row below it** and the `nav` and `li` scroll sideways by that amount. Nothing else spills and no text is cut. At 256 px and wider with a 12-character number or shorter the row is intact.

## Evidence
- `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`: A5.26 (the wrap rule and its tables), A5.27 (the triangle row; expected states at T = 248, 256, 264, 280, 300, 320, 400: at 248 wrapped, the number on its own line, 78 px row, 28 px name column, 4 lines, link 144 px; at 256 86 px, 36 px column, 3 lines, link 122 px).
- DL-831 note (1) (flagged level-5 at 256 to 263 px: three lines at most, one split per word, column at least 34 px, icons on the name line, no scroll), DL-832 (1) to (3) (the grade of each item and the question on 248 to 255 px) and DL-833 with its note (1) (the delivery lead's acceptance) in `docs/00-governance/decision-log.md`.
- `docs/00-governance/g8-readiness-decisions.md`, decision 5 (the DEF-229 entry and the level 6 and deeper entry, which has the same shape one level down).
- PR #1146, `tests/e2e/estimate-tree-deep-rows.spec.ts` (the triangle case; `faceTerms` and `def229 = value === 248 && slNo === BLANK_PARTS.level5`): at 248 px only, the case asserts the measured name column is 28 px (plus or minus 2) and that "Invented" is broken exactly 2 times. It records the known limit; it does not close it. **Not asserted anywhere:** 252 and 255 px (columns 32 and 35 by the model), and item (ii) (no fixture draws a 13-character level-5 number). Those two gaps are the reason the hand check lists 252 and 255 px as readings.
- No log or screenshot of QA's own.

## Suspected Area
- `src/app/globals.css`, the triangle variant of the A5.26 and A5.27 block: `a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; max-width: 100%; }` (A5.27 added the `max-width: 100%`). The 50 px of right padding plus the 86 px basis leaves the name 28 px at 248 px; there is no rule that grows the room below 256 px.
- `src/components/features/estimate-workspace/tree-row-face.tsx` and `tree-node.tsx` (the row's face: number, name, status icon and triangle).
- `src/lib/ui/tree-width.ts` (`TREE_WIDTH_MIN = 248`) for the route that raises the mouse minimum.

## Closure routes (A5.27 and DL-832; master does not pick the design)
- **Accepted for G8 (DL-833):** known limit, first update. Both routes below change what the delivery lead sees and were declined for G8.
- **Route 1:** the mouse minimum 256 px (also closes item (i); item (ii) needs a number of 13 to 14 characters to fit 256 px, which the arithmetic says it does). It moves the 248 px decision of DL-822 and the Home key, `aria-valuemin` and the stored-width rule, and it reopens UX-AC-15.6.
- **Route 2:** a redesign of the flagged level-5 row (for example the triangle on its own line, or the icons under the name), which changes SCR-05's look.

## Fix and verification
For the first update. Test values:
- (i) a flagged level-5 row with a mouse at 248, 252, 255, 256 and 264 px: the name column at least 34 px, at most three lines, at most one split per word, both icons beside the name, no sideways scroll of the tree. Replace the 248 px recording case of PR #1146 with these.
- (ii) a level-5 row with a 13-character and a 14-character number at 253, 256 and 260 px: the number's right edge is inside the row, and `scrollWidth - clientWidth` of the tree list is at most 1. A fixture that draws such a number is added.
- Regression: the A5.26 and A5.27 tables at T = 248 to 400, SCR-05 at look A, M and U, and the DEF-224 cost-link exception (Lead's tree) unchanged.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Filed; accepted as a known limit by the delivery lead (DL-833) | qa-engineer; delivery lead | 2026-12-18 | AQP-656 / #1147 |
| Fixed (route 1 or 2) | developer | | |
| Regression tests added (248, 252, 255, 256, 264; 13 and 14 character numbers) | developer | | |
| Verified | qa-engineer | | |

## Update 2026-12-18 (master's DL-845): the corner at levels 6 and 7 is added to item (i)

> Added by qa-engineer on DL-845 (master's re-grade of the ux-expert's erratum to A5.27 (iii), A5.28.8, commit `96b9a050`). Read only: the source as master quotes it (`parts-tree-list.tsx:63` and `:154` at `cc89d87b`), the ruling and the decision log. **No browser, build or test was run.** The cells are arithmetic and nobody has read them on screen.

**The cause of the correction.** On SCR-05 with a mouse the indent stops at level 5: only a row whose level is under 5 (`LAST_INDENTED_LEVEL`) puts `ml-s-5 border-l ... fine-wide:ml-s-3 fine-wide:pl-s-2` (12 + 1 + 8 = 21 px) on its list. So the link is T - 53 - 21 L up to level 5, and **W = T - 170 at every level from 5 to 10**, not T - 65 - 21 L.

**What this adds to item (i) (Sev-3, DL-845 (3)).** A flagged row at level 6 or deeper has the level-5 name box, min(86, W). Below T = 256 that is W, a column of T - 220: 28 px at 248, "Inv / ent / ed / text", the layout of item (i). Where the number also fits, this is a word broken more than once (DL-821), **Sev-3**:

| Level | Tree width T (mouse) | Font set | Class |
|-------|----------------------|----------|-------|
| 6 | **248 to 255 px** | both sets | Sev-3, the item (i) corner |
| 7 | **253 to 255 px** | **set C only** (in set W the number does not fit below 256) | Sev-3, the item (i) corner |
| 8 to 10 | in that range | both | inside the Sev-4 number overflow of item (ii), not Sev-3 |

From 256 px every flagged deep row's name column is at least 36 px.

**Decision 5.** These two cells are **not covered by the delivery lead's acceptance** of DEF-229 (i), which was for "a fifth-level part" (DL-833; DL-530). They **go to decision 5 as master's entry, read out with the list for written acceptance at sign-off**. No fixture draws them and no test changes. The routes that close them are the same as for item (i): route 1 (mouse minimum 256 px) closes them; route 2 (a redesign of the flagged row) changes them.

**The old cells do not exist (DL-845 (3)).** DL-833 (4)'s Sev-3 cells, "level 6 at 260 to 276 px, level 7 at 295 to 297 px", do not exist: they came from an indent that continued to level 10. They are withdrawn.

**Item (ii) restated (DL-845 (1), Sev-4).** The number overflow at levels 7 to 10 is below **253 / 256 (level 7), 267 / 270 (8), 281 / 285 (9) and 295 / 299 px (10)** (set C / set W); at 248 px the overflow is at most 5 / 8, 19 / 22, 33 / 36 and 47 / 51 px at levels 7 to 10 (by master's list; level 6 is clean from 248). A5.27 had 260 to 400 px and 12 px at level 6. The statement that "a status icon or triangle can sit alone inside that zone" is **withdrawn** (DL-845 (2)): W is at least 78 at every level from 5, so both marks stay on the name's line.

**Verification when it is closed:** add the level-6 flagged row at 248, 252 and 255 px and the level-7 flagged row at 253 to 255 px to the test values of item (i). A fixture that draws a level-6 and a level-7 flagged row is needed; none exists.

## Issues for other roles
- **master:** DL-833 note (1) records the delivery lead's acceptance; the G8 recommendation lists DEF-229 with the other known limits of decision 5 of `g8-readiness-decisions.md`. DEF-224 is not in that list yet (DL-828 (5) leaves it to the G8 recommendation).
- **ux-expert:** the N-prime re-check should read the 248, 252 and 255 px cases for item (i) (only 248 px is asserted by CI) and say whether a 13-character level-5 number is a case the design expects.
- **product-owner / ux-expert:** UX-AC-15.6 still states a 240 to 400 px range; with a mouse it is 248 to 400 (DEF-227 (b)). QA does not edit the AC.
