# UX ruling: the look of the SCR-06 parts tree (DEF-216, C-01, C-02, C-05; DL-810 step 0)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-16 |
| Status | **FINAL, amended once on 2026-12-16 (Amendment 1, at the end: the 360 px sub-line, and the 316 px premise withdrawn).** It does not change the delivery lead's hover-only refinement (DL-409 (C)) and it does not change the Engineer's tree (SCR-05), so no question goes to the delivery lead (see section 6) |
| Asked by | The coordinator, through the main session; master DL-810 (A) and (3), step 0 of the fix set. The tree PR (lane 1) builds from this |
| Covers | **C-01** (DEF-216, AQP-643: the untyped count's dash, the lone dash line under a Main Assembly, "- View cost details -" on a Part, the band), **C-02** (rows of 66 to 186 px read as a long, broken column), **C-05** (the "No figures yet" sentence cut off; the legend in view), and the 360 px wrap |
| Read from | `conformance-run-N-2026-12-16.md` (C-01, C-02, C-05 and the DEF-216 measurements); `docs/07-qa/defects/DEF-216-...md`; ux-spec at N (`git show eadb32e0:docs/03-ux/ux-spec.md`, "Parts tree on SCR-06 (DEF-174)", LT-2, LT-5, "What stays the Lead's and Admin's own" (a), "Even rows (3a)", "Figure sentence"); `rulings/tree-toolbar-no-shift-2026-11-27.md` and `hands-on-recheck-2-2026-11-28.md` (TS-11: SCR-05's idle pitch of 76 px passed); SCR-07 "States" and "SCR-07 final words" (Not calculated, Cleared); the mock-up `SCR-06.html` and `screens.css:631-633` at N; the code at N: `review-tree-row.tsx` (:72, :76, :99-116), `parts-tree-list.tsx:127`, `tree-chrome.ts:14`, `tree-column-panel.ts` (`TREE_CARD_STICKY`), `review-tree.tsx`, `globals.css` (`--control-h` 44, `--tree-slot-h` 48 and 40, `fine-wide`, `mouse:`); `tests/unit/review-tree-rows.test.ts`; DL-409 (C), DL-411, DL-412, DL-440 (via the 27 Nov ruling), DL-558 ruling A, DL-594 note (5), DL-810 |
| Not done | **No browser, no build, no screenshot.** Every pixel figure below is arithmetic from the code at N and from the run's measurements, not something seen running. The developer measures; where a figure here and a measurement differ by more than 2 px, the measurement is reported to me before the test is changed. No code and no mock-up edited |

## Answer in one view

1. **A count that was not typed draws nothing.** No dash, no hidden label. A dash is drawn in one place only: where a figure goes, at the right.
2. **A Main Assembly or Sub-Assembly with no count and no figure has no second line at all.** Its row is the Engineer's row: first line, then the toolbar slot. So with nothing typed and nothing calculated the Lead's tree is the Engineer's tree row for row (80 px with a mouse from 1024 px, against 104 px at N).
3. **A Part with nothing calculated shows one line: the count at the left if it was typed, and a muted dash at the right where the figure goes.** No "View cost details". The link is drawn only when the figures are current, because that is the only state in which the page it opens has anything to show (SCR-07 says "Not calculated" or "Cleared" and sends the person back).
4. **The second line is two defined sub-lines, never an accident of wrapping.** Sub-line 1 holds the count (left) and the figure (right). Sub-line 2 holds the "View cost details" link, on its own line, only in the current state. Each is as high as its content needs, not 44 px "to be even".
5. **The toolbar band under every row is not changed** (4 px, then 40 px with a mouse from 1024 px and 48 px below it; the finger has 48 px on the selected row only). It is the 27 Nov no-shift ruling and it is SCR-05's own band, which the 28 Nov hands-on recheck passed (TS-11).
6. **C-05:** the card never clips text it cannot scroll to, never scrolls when its content fits, and with the invented two-row Draft the legend and both sentences are in view at 1024 and 1366 px.

## 1. What each element shows, and when

Notation. **Figured** row: a Part, Sub-part or Fastener, and an older Main or Sub-Assembly record that still holds figures (A1b): the build's `figured` at `review-tree-row.tsx:72`. **State** is the estimate's: `none` (nothing calculated), `out-of-date` (cleared), `current`.

| Element | Shows when | Content and style |
|---|---|---|
| **Count** | `node.count !== null`. Every kind, every state | `2 nos`, label text (12 px, `ink-2`, tabular numerals), at the left of sub-line 1, with the hidden words "Count for the whole order: " in front. **When the count is null nothing is drawn: no dash, no "Not entered", no hidden words** |
| **"Quantity 0" tag** | The row is warned (current state only, as built) | After the count, as built |
| **Figure cell** | Figured rows only. Never on a row that is not figured | Right end of sub-line 1, under the status-icon column, tabular numerals. `current`: the row's BG, 14 px semibold `ink`, as built. `none`: **one em dash, 14 px regular `ink-2`** (a placeholder, not a figure: it must not carry the figure's weight), `aria-hidden`, with the hidden words "No figure yet". `out-of-date`: the italic word "Cleared", as built |
| **Sub-line 1** (count, tag, figure) | The row has a count, or is warned, or is figured. Otherwise **it is not drawn** | One line, least height 24 px on every layout (it holds text only, no target) |
| **"View cost details" link** | The row is figured **and** the state is `current`. Never in `none` or `out-of-date` | Words and hidden suffix as built ("View cost details" and " for 1.4 Top cover"), semibold, `primary-ink`, underlined |
| **Sub-line 2** (the link) | Same condition as the link. Otherwise **it is not drawn** | Its own line under sub-line 1, at the left edge of the name (grid columns 3 and 4, as sub-line 1). Height is the link's: **24 px with a mouse from 1024 px, 44 px for a finger and below 1024 px** (NFR-017, WCAG 2.5.8; the link keeps `TOUCH_LINK` and `fine-wide:leading-[24px]` as built) |

The four cases a person meets, written out:

| Row | Nothing calculated (`none`) | Cleared (`out-of-date`) | Current |
|---|---|---|---|
| **Main or Sub-Assembly, count not typed** | **Nothing under the name** (no sub-line) | Nothing under the name | Nothing under the name (cannot happen once calculated: every input is needed to Calculate) |
| **Main or Sub-Assembly, count typed** | `2 nos` at the left. Nothing else | `2 nos` | `2 nos` |
| **Part, Sub-part or Fastener, count not typed** | Sub-line 1: **a muted dash at the right, nothing at the left** | Sub-line 1: `Cleared` at the right | (cannot happen once calculated) |
| **Part, Sub-part or Fastener, count typed** | Sub-line 1: `2 nos` at the left, a muted dash at the right | Sub-line 1: `2 nos` at the left, `Cleared` at the right | Sub-line 1: `2 nos` ... `618.37`. Sub-line 2: `View cost details` |

Why a dash stays on a Part with nothing calculated, although the delivery lead read dashes as stray: STORY-06.02 AC-6 asks for dashes in the tree while nothing is calculated, and the mock-up draws one (`fig-none`, "a dash only where a figure goes"). What was wrong was the **second** dash, in the count's place, and a dash line on a row that has no figure at all. With the count's dash gone the one that remains sits in the figure's own column and is the same mark on every Part, in a lighter weight, so it reads as an empty cell and not as a mark.

## 2. Row height, and the band under each row

Parts of a row, top to bottom: **F1** the first line (the Engineer's: 36 px with a mouse from 1024 px, 44 px for a finger and below 1024 px; unchanged), **S1** sub-line 1 (24 px, when drawn), **S2** sub-line 2 (the link: 24 px with a mouse from 1024 px, 44 px otherwise; when drawn), **P** the row's own 4 px bottom padding (unchanged), **slot** the toolbar slot (unchanged: `mouse:` every row of an editable estimate, 40 px from 1024 px and 48 px below it; for a finger 48 px on the selected row only; none on a locked estimate).

**The band under a row** is P plus the slot. It is **not changed**: 4 + 40 px with a mouse from 1024 px, 4 + 48 px with a mouse below 1024 px, 4 px for a finger (and 4 + 48 on the selected row). What changes is that nothing sits in front of it that looks stray: no lone dash line, no dash in the count's place, no link line in the states where the link has nowhere to go.

Row heights (the row's box, `div[data-review-row]` plus its slot; **+/-2 px**; short names that do not wrap; no Quantity tag):

| Row type | Mouse 1024 and wider, editable | Mouse 1024 and wider, locked | Mouse below 1024 (360, 768), editable | Finger, any width, not selected | Finger, selected, editable | Locked, below 1024 or finger |
|---|---|---|---|---|---|---|
| **R-0** no sub-line (an assembly, count not typed) | **80** (36+4+40) | 40 | **96** (44+4+48) | **48** | **96** | 48 |
| **R-1** sub-line 1 only | **104** (36+24+4+40) | 64 | **120** (44+24+4+48) | **72** | **120** | 72 |
| **R-2** sub-lines 1 and 2 (a figured row, current) | **128** (36+24+24+4+40) | 88 | **164** (44+24+44+4+48) | **116** | **164** | 116 |
| *The Engineer's row, for comparison (unchanged)* | *76* | *36* | *92* | *44* | *92* | *44* |

What this does against N (the run's measurements, same widths):

| Case | N | Ruled |
|---|---|---|
| DEF-216 fixture, Main Assembly, mouse 1366 / 1024 | 104 (lone dash line) | **80** |
| DEF-216 fixture, Main Assembly, finger 360 / 768, selected | 140 | **96** |
| DEF-216 fixture, Main Assembly, finger, not selected | 92 | **48** |
| DEF-216 fixture, Part with nothing calculated, mouse 1024+ | 104 to 124 ("- View cost details -" wraps) | **104** |
| Part with nothing calculated, finger 360 | 138 | **72** |
| Part, current, finger 360 | 138 | **116** |
| Part, current, mouse 360 | 186 | **164** |
| Part, current, mouse 1024+ | 104 to 124 (wraps unevenly) | **128**, always, the same for every figured row |

**Said plainly, so nobody is surprised:** with a mouse from 1024 px a row that has a figure and its link is **not** shorter than at N (128 against 104 to 124). It is the same height for every figured row, where at N it varied with a wrap, and the figure, the count and the link are each on a line of their own place. The long column at 1366 px with figures is made of three things: the Engineer's row (36), the Lead's figure (24) and link (24), and the toolbar's band (44). The first and the last are the Engineer's tree and the delivery lead's own refinement, and this ruling leaves both alone (section 6). What this ruling takes away is every height that was not content: a dash line with nothing in it, a link line with nowhere to go, a 44 px line under a row with only a count, and a wrap that made rows of one kind different heights.

**Evenness, restated** (it replaces item (2) of "Even rows (3a)", which said every row has the second line). Rows of one kind and one state of the estimate are the same height. A row has a second line when it has something to put on it. The one case where two rows of one kind differ is an assembly whose count is typed and one whose count is not (24 px), which is the truth of the data: it shows only in a Draft or Prepared estimate that is still being filled in, and goes when the estimate can be calculated. The decision was between that and a blank 24 px line under every untyped assembly, which is the "empty band" the delivery lead reported; the delivery lead's own report ("a large empty gap") and the Engineer's tree, which draws no empty line, both say the empty line is the worse look.

**The no-shift rule holds.** Nothing here depends on the pointer, focus or selection. A row's height changes only when its content changes: a count is saved, a calculation lands, the figures are cleared, the estimate is locked. A count saved with a 24 px sub-line moves the rows below it by 24 px; that happens when the save lands, in the tree's own column, never on the pointer's path, and the same save already changes the row's status icon. It is accepted.

## 3. At 360 px (the wrap)

The tree at 360 px is the phone drawer (316 px wide, the Engineer's drawer, unchanged). **[Amendment 1: the 316 px premise was wrong, the drawer is 288 px, and rules 1 and 3 below are replaced. The original text is kept for the history.]** Rule:

1. **Sub-line 1 is one line at levels 1 and 2** with a count and a figure (about 130 px of content in about 150 px at level 2). The count is at the left, the figure at the right. At level 3 and deeper, or with the Quantity tag, it may wrap once: the figure then drops to a line of its own, right aligned, and the count and tag keep the first. Nothing is cut and nothing scrolls sideways.
2. **The link is never beside anything**: it is sub-line 2, alone, 44 px high for a finger, left aligned under the name. It does not wrap into the middle of a line any more.
3. The figure line is therefore **24 px (sub-line 1) or 68 px (sub-lines 1 and 2)** at 360 px, against 70 to 90 px at N, and the same at 768 px.
4. Legends wrap at 360 px as in the Engineer's drawer (flex wrap, no horizontal scroll). Unchanged.

## 4. C-05: the cut sentence, and the legend in view

The tree card is one box (head, rows, foot) that from 1024 px is sticky below the top bar with `max-height: 100dvh - sticky-top - sticky-bottom - 16 px` and its own scroll (`TREE_CARD_STICKY`, LT-6). That is a **maximum**, not a height. The rule:

1. **Fits means fits.** When the card's content is no taller than that maximum, the card is as tall as its content, has no scrollbar and nothing in it is cut (`scrollHeight <= clientHeight`).
2. **Taller means a scroll that reaches the end.** When it is taller, the card scrolls, and at the end of the scroll the last line (the not-calculated or cleared sentence) is fully inside the card with its **16 px bottom padding** below it (20 px from 768 px; the `CardContent` padding). Text is never clipped by the card's edge, its rounded corner or an ancestor with `overflow: hidden` while the card still has more to scroll to or none left.
3. **No fixed height anywhere in the chain**: no `h-` or `height` on the card, the card content or the foot; no `overflow-hidden` or `overflow-clip` on an ancestor that the tree column sits in. The developer finds the cause by measuring (I could not run the build): the three likely places are a clipping ancestor, a flex child that shrinks (`min-h-0`) instead of the card scrolling, and a `--sticky-bottom` that is larger than the bar it measures. The fix is whichever is found, in the Lead's tree only.
4. **If the cause is in a class that SCR-05 also uses** (`TREE_CARD_STICKY`, `TREE_FOOT`, the card), the fix may not change a pixel of SCR-05: it is made so that SCR-05's output is identical (a Lead-only class or a prop), and a test holds that. If that is not possible, the developer stops and comes back to me; this is the one place the ruling could meet SCR-05 (section 6).
5. **The legend is in view for the invented two-row Draft** (a Main Assembly and a Part, nothing typed, nothing calculated: the DEF-216 fixture) at **1024 x 768 and 1366 x 768 with a mouse**: the card does not scroll and both legends, the figure sentence and "No figures yet. They appear after Calculate." are fully inside the card and inside the window. Budget, estimated from the code and to be measured: card maximum 688 px (768 - 64 top bar - 16); head about 66; body padding 32; rows 80 + 104 = 184; gap 12; foot about 313 (hairline and padding 13, "Add main assembly" 44, the two legends about 56 and 72, the figure sentence 48, the state sentence 16 to 32, five 12 px gaps); total **about 607 px, about 80 px to spare**. A third row (104) does not fit and the card scrolls: that is by design and is rule 2, as in SCR-05. The legend is not promised in view for a long tree, and is not pinned: pinning it would take about 190 px from the rows on every estimate and would change SCR-05's card.
6. **Carry-forward to C-06 (the action bar PR).** When the sticky bottom bar arrives it lowers the card's maximum by the bar's height. The bar must be **no taller than 76 px** at 1024 and 1366 px (a 44 px button and 16 px above and below is 76), so the fixture in rule 5 still fits with at least 4 px to spare. The test of rule 5 is run again in that PR with the bar in place.

## 5. Tests the developer adds (test-first)

Fixtures are invented (Test Lead, `@example.test`; no customer name, part number or rate). **F-A** the DEF-216 fixture: Draft, nothing calculated, 1 Main Assembly (count null), 1.1 Part (count null). **F-B**: F-A with counts typed on both (2 and 4). **F-C**: calculated (`current`), Main Assembly count 2, 1.1 and 1.2 Parts with counts and figures, 1.2 warned. **F-D**: F-C with the figures cleared.

| ID | Level | Check |
|---|---|---|
| **TL-1** | unit, `review-tree-rows.test.ts` | **A null count draws nothing.** For `count: null` on an assembly and on a Part, in each state: the markup has no `Count for the whole order`, no `nos`, and no `—` outside `data-tree-figure`. For a Part in `none` with `count: null` there is exactly one `—` in the whole row and it is inside `data-tree-figure` with the words "No figure yet" |
| **TL-2** | unit | **No sub-line when there is nothing to put on it.** An assembly with `count: null` and `figures: null`, in `none`, `out-of-date` and `current`: no `data-tree-fig` element at all. With `count: '2'`: `data-tree-fig` holds `2 nos` and no dash and no figure cell |
| **TL-3** | unit | **The link only when the figures are current.** A Part in `none` and in `out-of-date`: no "View cost details". In `current`: the link is present, inside its own element (`data-tree-cost-link`, sub-line 2) that comes after `data-tree-fig` and is not a child of it. An assembly with figures null never has it |
| **TL-4** | unit | The figure cell: `current` draws the figure (semibold `ink`); `none` draws the dash with `font-normal` and `text-ink-2`; `out-of-date` draws the italic "Cleared" as before. Sub-line 1 has `min-h-[24px]` and no `min-h-(--control-h)`; sub-line 2's link keeps `TOUCH_LINK` and `fine-wide:leading-[24px]` |
| **TL-5** | unit | **Replace** the three cases that pin the old rule: "every row has the second line", "is as high for the assembly as for the Part" (44 px and 24 px least height on the line) and "the assembly has no figure and no cost-details link; the Part has both places". They contradict this ruling |
| **TL-6** | E2E, three widths (360 and 768 with a finger; 1366 with a mouse; and 1024 with a mouse) | **The band.** On F-A, F-B and F-C, each row's box equals the table in section 2 (+/-2 px), for the row types R-0, R-1 and R-2, selected and not selected with a finger. On F-A with a mouse at 1024 and 1366: the Main Assembly row is **80** and the Part row **104**. At 360 with a finger on F-A: the Main Assembly row is **48** (and **96** when selected) and the Part row **72** |
| **TL-7** | E2E | **No stray dash.** On F-A at all four widths, no element in the tree has visible text that is only a dash, except `[data-tree-figure]`; no dash is to the left of a count; no row's sub-line holds a dash and nothing else except a Part's figure cell at the right |
| **TL-8** | E2E, 360 | On F-C: sub-line 1 of 1.1 and 1.2 is one line (24 +/-2 px) and sub-line 2 is 44 +/-2 px, the link alone on it; no horizontal scroll; no clipped text in the tree (the run's own clipping probe) |
| **TL-9** | E2E | **No-shift is intact.** TS-1 to TS-4 of the 27 Nov ruling pass unchanged on F-C, and row heights are identical with the pointer outside, over each row, and on each toolbar button |
| **TL-10** | E2E, 1024 and 1366, mouse | **The legend is in view.** On F-A: the card has no inner scroll (`scrollHeight <= clientHeight`); each of the two legends, the figure sentence and "No figures yet. They appear after Calculate." has its bounding box fully inside the card's and inside the viewport. Repeated in the C-06 PR with the bar in place |
| **TL-11** | E2E, 1024 and 1366 | **The scroll reaches the end.** On a tree of 12 rows: scroll the card to its end; the last line's bottom is at least 16 px (-1 px) above the card's inner bottom; nothing is cut. On F-A the card has no scrollbar |
| **TL-12** | E2E and unit | **SCR-05 and the Engineer are unchanged.** The existing SCR-05 geometry cases (TS-11: 76 px idle pitch, TS-1 to TS-17 of the 27 Nov ruling) pass unchanged; the Engineer's row markup is byte-identical (the test of DL-558 ruling A); `parts-tree-list.tsx`, `tree-row-face.tsx` and `tree-chrome.ts` are not in the diff; the cost-confidentiality scan and the identical-keys run are green |
| **TL-13** | E2E | Targets: the link is at least 24 x 24 px with a mouse from 1024 px and 44 px high with a finger and below 1024 px; axe `target-size` and `label-content-name-mismatch` have no finding at 360, 768 and 1366 with F-C open |
| **TL-14** | E2E | Keyboard order on F-C: row link, then "View cost details", then the toolbar's buttons (unchanged), for each row; focus is never under the sticky bar (WCAG 2.4.11) |

## 6. What this ruling does not change

- **DL-409 (C), the hover-only toolbar: not touched.** It still sits under its row and shows on hover, keyboard focus or selection (a finger: selection), never by default. The slot (40 px, 48 px) and its rules stay exactly as the 27 Nov ruling says. No toolbar code, `TOOLBAR_SLOT`, `TOOLBAR_RESERVE` or `--tree-slot-h` value is edited.
- **The no-shift rule: not touched.** See section 2.
- **SCR-05, the Engineer's tree: not touched** (DL-558 ruling A). The Engineer's row and first line, the shared list, the toolbar, the card and the foot are as they are. The only shared thing the work can meet is the card's class in rule 4 of section 4, with the condition stated there.
- **Targets (WCAG 2.5.8, NFR-017):** the link is 24 px high with a mouse from 1024 px and 44 px otherwise, as before; the count and the figure are text, not targets; the arrow and toolbar targets are unchanged.
- **The idle blank under every row with a mouse remains** (40 px, 48 px). It is the toolbar's reserved place and it is the same blank that passed the 28 Nov recheck on the Engineer's tree (TS-11). If, after this fix, the delivery lead still finds the Lead's tree too long, the only lever left is that slot (a smaller toolbar, or a different place for it), which is DL-409 (C) and SCR-05 together. **I do not recommend it and I am not asking for it now**; it is named here so that a later complaint about length goes to the right place the first time.

## 7. Changes to earlier text (docs only; nothing is edited in the mock-ups now)

- **ux-spec 0.44 on master, "Even rows (3a)"** item (2) ("Every row has the second line ... the dash or Cleared fills it") and the last sentence of item (3): replaced by sections 1 and 2 above. Item (2)'s height rule ("at least 44 px on a touch layout and 24 px with a mouse", QLT-13) is replaced: sub-line 1 is 24 px, the link's sub-line 2 is 24 px or 44 px. **LT-2** "Row, first line" is unchanged. **"What stays the Lead's and Admin's own" (a)** is replaced by section 1's table. The wording `a dash with the hidden words "No figure yet" when nothing is calculated` stays, for a figured row only. `DL-594 note (5)` ("the row's height by kind, never by a figure") stays true for figures; a count is an input and now decides whether an assembly has a sub-line (master to note in the decision log).
- **The records-u ux-spec (0.65) does not hold the DEF-174 section at all** (it holds the earlier lineage). 0.66 adds a short pointer section under SCR-06 and the change-log line; when the two lineages meet, the section of 0.44 and this ruling are reconciled by the owner of the merge, and this ruling wins for the figure line.
- **Mock-up changes for later (docs PR #1127 or the next mock-up run; not done now):** in `SCR-06.html` and the generator (`s2.cjs`) and `screens.css:631-633`: (1) count at the left and figure at the right of the figure line (the mock-up right-aligns both, `justify-content: flex-end`); (2) a Main Assembly and a Sub-Assembly draw the count only, never a figure or a dash (the mock-up gives the Main Assembly "0.00" and a dash); (3) draw one assembly and one Part with no count in the Not-calculated state, with nothing at the count's place; (4) draw "View cost details" as sub-line 2 in the current state only; (5) the dash is regular weight and `ink-2`. `SCR-07.html`'s tree is a read-only copy and follows (DEF-136 family, not part of this fix).
- **The This row line** (the open row's "View cost details" button, `lead-admin-edit-inputs-2026-11-27.md` 4.7) is **not changed**: it is the open row's own and SCR-07 explains itself when it is empty. Whether it too should go in the Not-calculated state is a later polish for the product-owner, not part of this fix.

## 8. Issues for other roles

- **developer (lane 1):** the spacing scale is replaced (`globals.css:201`, `--spacing-*: initial`): write `min-h-[24px]`, not `min-h-6`. Files: `src/components/features/estimate-review/review-tree-row.tsx` (:72 the `figured` rule stays; :99-116 becomes sub-line 1 and sub-line 2; :102 draws the count only when it is not null; :111-115 the figure cell, the `none` dash muted), `tests/unit/review-tree-rows.test.ts`, `tests/e2e/estimate-review-tree.spec.ts` (:269-326 amended, TL-6 to TL-11 added), and the card class only if the measured cause of C-05 is there (`src/components/shared/tree-column-panel.ts`, `review-tree.tsx`). `tree-chrome.ts:14` (`TOOLBAR_RESERVE`) and `parts-tree-list.tsx:127` do not change; the first-paint reserve test (`review-tree-reserve.test.ts`) stays green.
- **master:** note DL-594 note (5) as amended in section 7; the 8 px first-paint guards are not affected (the first paint and the island draw the same `TreeRow`); the Stage 11b figure for `/estimates/[code]` is the PR's to state (this removes markup in the dash and link states and adds one wrapper).
- **qa-engineer:** map TL-1 to TL-14 to DEF-216 (C-01), C-02 and C-05; read the axe target-size result for the link at N-prime.
- **product-owner:** information only: with nothing calculated or cleared a Part row no longer offers "View cost details" (the page it opens is an empty explanation). No AC names the link in those states as far as QA's read of STORY-06.02 goes; if one does, tell me before the PR is built.
- **ux-expert (me):** re-check the running build at 360, 768, 1024 and 1366 with a mouse and a finger after the PR, against sections 1 to 4, before the delivery lead looks (the standing rule).

## Amendment 1 (2026-12-16): the 360 px sub-line is one line when it fits and wraps once when it does not (AQP-643, PR #1131)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-16 |
| Asked by | The coordinator, after CI on PR #1131 (head 1321fda3, run 49939004993, shard 1) found a calculated Part 18 px taller than section 2 says at [mobile] 360 px, every time (the open row R-2: 182 px against 164 px). Cleared rows are exact (72 px) |
| Ruling | **(B), an amendment.** Product change (A) is not possible: see A1.3. The developer's proposal to loosen the test was rightly refused: the test is not loosened; the rule is amended here and the test is made exact to the amended rule |
| Changes SCR-05 or DL-409 (C)? | **No.** The Engineer's tree is not touched and no toolbar value is touched. The change is in the Lead's sub-line 1 and in the heights below 1024 px. No question goes to the delivery lead |
| Not done | No browser, no build, no measurement. Every figure is arithmetic from the code at the PR head (`review-tree-row.tsx`, `parts-tree-list.tsx`, `sheet.tsx`, `globals.css`) and from glyph widths of IBM Plex at 12 and 14 px, good to about 10 percent. Where the build and this text differ by more than 2 px, the build's number is reported to me before a test changes |

### A1.1 The 316 px premise is withdrawn

The phone drawer is `w-(--drawer-w) max-w-(--drawer-max)` (`src/components/ui/sheet.tsx:44`), with `--drawer-w: 288px` and `--drawer-max: 88vw`. At 360 px, 88vw is 316.8 px, which is where "316" came from: it is the **maximum**, not the width. The width is **288 px** at 360 px and at every wider width below 1024 px (88vw is more than 288 px from 327 px), so also at 768 px. Section 3's "(316 px wide ...)" and its figure "about 130 px of content in about 150 px at level 2" were wrong. The drawer's own padding is 16 px a side, so a row has 256 px.

### A1.2 The real room for sub-line 1 at 360 px (arithmetic)

A row below 1024 px is: the arrow cell (44 px), then the link's column. A level inside another is indented by `ml-s-5` (24 px) and its guide line (1 px): 25 px a level. Sub-line 1 starts where the name starts: the link's 4 px, the 24 px kind tile, 8 px, the number (IBM Plex Mono 12 px, 7.2 px a character), 8 px; it ends 8 px short of the row's right edge (`pr-s-2`).

| Level (Sl. No) | Link column | Number | **Room for sub-line 1** |
|---|---|---|---|
| 1 ("1") | 212 px | 7 px | **about 153 px** |
| 2 ("1.1") | 187 px | 22 px | **about 113 px** |
| 3 ("1.1.1") | 162 px | 36 px | **about 74 px** |
| 4 ("1.1.1.1") | 137 px | 50 px | **about 35 px** |

What has to go in it: the count at 12 px with its unit, the 12 px gap (`gap-x-s-3`), and the figure at 14 px semibold with tabular numerals (8.4 px a digit, 4.2 px a comma or point). The dash and "Cleared" are shorter than any figure.

| Case | Count | Figure | Needs |
|---|---|---|---|
| Small | `2 nos`, about 32 px | `618.37`, about 46 px | about 90 px |
| Usual | `12.5 nos`, about 47 px | `12,345.67`, about 67 px | about 126 px |
| Large | `12.5 nos`, about 47 px | `1,23,456.78`, about 80 px | about 139 px |

At level 1 all three fit on paper (153 px). CI shows the fixture's own pair wraps there, so either its figure is wider than my Large case or my glyph widths are about 10 percent low; that does not change what follows. **At level 2 only the Small case fits (90 of 113 px); at level 3 nothing fits (74 px).** Section 3 rule 1 as written ("one line at levels 1 and 2") could never have held for a real estimate, and a wrap at level 3 or deeper is the normal case there, not the exception.

### A1.3 Why not A (a change that keeps one line)

The levers that stay inside the type tokens: (a) the count without its unit (`12.5` for `12.5 nos`), saving about 22 px; (b) the figure at the 12 px label size instead of 14 px, about 11 px; (c) the gap from 12 px to 8 px, 4 px. Together about 37 px: the Large case (139) becomes about 102 px, which fits level 2 (113 px) with about 11 px to spare and fits **nothing at level 3 or deeper (74 px)**, where the wrap is then needed anyway. So A moves the wrap point by one level and does not remove the need for a wrap rule, and it pays for that with two losses nobody asked for: (a) a bare `12.5` next to a price reads as a price or a size, and the unit "nos" is what says it is a count; (b) the figure, the one number a Lead scans for, is smaller than the same figure on SCR-07 (14 px semibold). Starting the sub-lines under the tile (about 65 px more room) breaks the rule the delivery lead reported as ragged: both sub-lines start where the name starts. **Rejected: A.**

WCAG points the same way. 1.4.10 (reflow, 320 px) and 1.4.4 (text at 200 percent) both mean text must be allowed to wrap, not be cut or scroll sideways; a rule that fixes one line would have been broken anyway by a person who enlarges the text. Nothing is cut, nothing scrolls sideways, the reading order (count, tag, figure) is unchanged and no target changes size.

### A1.4 The amended rule (replaces section 3, rules 1 and 3)

1. **Sub-line 1 is one line when its content fits, and wraps once when it does not.** It does not depend on the level: it depends on the room (A1.2). The count and the Quantity tag keep the first line, at the left. **The figure (or the dash, or "Cleared") drops to a line of its own, right aligned**, ending where it ends on one line (the status icon's right edge). It wraps once, never twice: the count, the tag and the figure are each shorter than the line down to level 4.
2. **Height of sub-line 1: 24 px on one line, 42 px wrapped** (the count line 16 px, the 4 px gap, the figure line 22 px). A wrapped sub-line is **18 px taller** than a one-line one. `min-h-[24px]` stays; nothing is added.
3. **The link (sub-line 2) is unchanged**: alone, 44 px for a finger and below 1024 px, left aligned under the name.
4. **From 1024 px with a mouse the tree card is wider and nothing in section 2 changes.** Levels 1 and 2 have about 200 and 165 px there (320 px column, 24 px arrow, 21 px a level), enough for the Large case. A deep row (level 4 or more, about 95 px) may wrap there by the same rule.
5. **Accepted, in plain words.** At 360 and 768 px a calculated Part with a long count or a long figure is **18 px taller** than the table in section 2 says, and the same Part one level deeper is more likely to be. Rows of one kind and one state can therefore differ by 18 px: the room, the count and the figure decide it, not the pointer, the focus or the selection. The no-shift rule is not touched: a row's height changes only when its content changes (a count is saved, a calculation lands, the figures are cleared), exactly as in section 2. This is the price of not cutting or shrinking the figure, and it is far smaller than the 70 to 90 px wraps of the build before this ruling.

### A1.5 Heights below 1024 px (replaces the R-1 and R-2 columns of the section 2 table)

Each cell is **one line or wrapped**: the first number when sub-line 1 is on one line, the second when it is wrapped. R-0 is unchanged. The columns for 1024 px and wider are unchanged.

| Row type | Mouse below 1024 (360, 768), editable | Finger, not selected | Finger, selected, editable | Locked, below 1024 or finger |
|---|---|---|---|---|
| **R-1** sub-line 1 only | **120 or 138** | **72 or 90** | **120 or 138** | **72 or 90** |
| **R-2** both sub-lines | **164 or 182** | **116 or 134** | **164 or 182** | **116 or 134** |

Cleared and "not calculated" rows are R-1 and follow the same rule. `Cleared` (about 45 px) beside a count of 47 px needs about 104 px: it fits at levels 1 and 2 and wraps from level 3. CI found the Cleared rows exact (72 px), which says that fixture's pair fits.

### A1.6 TL-8 and the height tests are amended, and stay strict (replaces TL-8 and the E2E height expectation of TL-6)

The tolerance stays 2 px. **No "either height" is accepted: a row's height is the one the wrap says, and the wrap is itself checked against the arithmetic.** For every figured row on F-B, F-C and F-D at any width:

- **wrapped** is measured: the figure's top is at or below the bottom of the element before it in sub-line 1 (the count or the tag). A row with no count and no tag is never wrapped.
- **Biconditional, the strict part.** With `content` the sub-line's width minus its 8 px right padding: if `count + 12 + figure <= content - 2` the row is **not** wrapped; if `count + 12 + figure > content + 2` the row **is** wrapped (widths are the measured boxes of the count and of the figure). A row that wraps with room to spare, or one that fits but overflows, fails.
- **One line:** sub-line 1 is 24 px (+/-2). **Wrapped:** sub-line 1 is 42 px (+/-2), the count is on the first line, the figure is on the second and ends where the status icon ends (+/-2), and the link (sub-line 2) is below both.
- **Row height** is the table in A1.5 for the measured case, +/-2: `expectedRowHeight` takes `wrapped` and adds 18 to R-1 and R-2 when it is true.
- At **1024 px and wider with a mouse**, F-C must **not** wrap (it does not today: that is the CI result), so the heights of section 2 stand unchanged there.
- Unchanged: no clipped text (`scrollWidth <= clientWidth + 1`), no horizontal overflow, the link alone on its line and a target of 44 px (24 px with a mouse from 1024 px), axe clean, TL-9 to TL-14.

The unit test of TL-4 gains two pins, so the wrap cannot be lost by a later edit: sub-line 1's container has `flex-wrap` and `gap-y-s-1`, and the figure cell has `ml-auto`.

### A1.7 The instruction to the developer (PR #1131)

1. **No change to the row's markup or classes.** `review-tree-row.tsx` already is the amended rule (`flex-wrap`, `gap-y-s-1`, the figure `ml-auto`). Edit only the doc comment on sub-line 1: "24 px on one line, 42 px when the figure drops to its own line (ruling Amendment 1)".
2. In `tests/e2e/estimate-review-tree.spec.ts`: add `wrapped` to `Band` and to `bandsOf`; give `expectedRowHeight` a `wrapped` argument that adds **18** to R-1 and R-2; make TL-8 as in A1.6 (the measured wrap, the biconditional, 24 or 42 px, the figure's right edge). Do **not** accept a range, do not raise the 2 px tolerance and do not skip the 360 px project.
3. Add the two unit pins of A1.6 to `tests/unit/review-tree-rows.test.ts`.
4. Do not touch `parts-tree-list.tsx`, `tree-row-face.tsx`, `tree-chrome.ts`, the sheet or a drawer token: the Engineer's tree and SCR-05 stay byte for byte (TL-12).
5. If, after this, a case differs from A1.5 by more than 2 px, send me the measured numbers and the row's level, count and figure text before changing a test.

### A1.8 Issues for other roles

- **master:** DL-594 note (5) ("the row's height by kind, never by a figure"), already amended once in section 7, is amended again: below 1024 px a row's height can also depend on **how wide** its count and figure are (one wrap, 18 px). Please note it in the decision log.
- **qa-engineer:** map the amended TL-6 and TL-8 to DEF-216. A row of 182 px (open) or 134 px (finger, idle) at 360 px is correct when it is wrapped and wrong when its content fits.
- **ux-expert (me):** when the mock-ups are next regenerated (section 7), draw one calculated Part at level 2 in the phone drawer with the figure on its own line, and correct the drawer's width to 288 px if the mock-up draws 316 px.
