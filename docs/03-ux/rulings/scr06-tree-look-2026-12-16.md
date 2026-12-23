# UX ruling: the look of the SCR-06 parts tree (DEF-216, C-01, C-02, C-05; DL-810 step 0)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-16 |
| Status | **FINAL, amended twice on 2026-12-16 and once on 2026-12-17 (Amendment 3: a wrapped row from 1024 px with a mouse is 20 px taller, not 18, and the card's arithmetic is corrected; see its A3.3 and A3.7) (Amendment 1, near the end: the 360 px sub-line, and the 316 px premise withdrawn; Amendment 2, at the end: the action bar of C-06, which replaces rule 6 of section 4).** It does not change the delivery lead's hover-only refinement (DL-409 (C)) and it does not change the Engineer's tree (SCR-05), so no question goes to the delivery lead (see section 6). **Amendment 4 (2026-12-17, deep rows, levels 3 and 4) is PROPOSED, pending main-session decision: its recommendation is visible (A4.5, A4.10).** Until it is decided, nothing in sections 1 to 8 or in A1 to A3 changes |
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
5. **The legend is in view for the invented two-row Draft** (a Main Assembly and a Part, nothing typed, nothing calculated: the DEF-216 fixture) at **1024 x 768 and 1366 x 768 with a mouse**: the card does not scroll and both legends, the figure sentence and "No figures yet. They appear after Calculate." are fully inside the card and inside the window. Budget, estimated from the code and to be measured: card maximum 688 px (768 - 64 top bar - 16); head about 66; body padding 32; rows 80 + 104 = 184; gap 12; foot about 313 (hairline and padding 13, "Add main assembly" 44, the two legends about 56 and 72, the figure sentence 48, the state sentence 16 to 32, five 12 px gaps); total **about 607 px, about 80 px to spare**. **[Erratum, Amendment 3, A3.7: the maximum with no bar is 680 px (the 8 px clearance was left out), the card measures 622 px, and with the bar the maximum is 627 px with 5 px to spare.]** A third row (104) does not fit and the card scrolls: that is by design and is rule 2, as in SCR-05. The legend is not promised in view for a long tree, and is not pinned: pinning it would take about 190 px from the rows on every estimate and would change SCR-05's card.
6. **[Amendment 2: replaced. The bar is 69 px for one row and the values are in A2.6; the text below is kept for the history.]** **Carry-forward to C-06 (the action bar PR).** When the sticky bottom bar arrives it lowers the card's maximum by the bar's height. The bar must be **no taller than 76 px** at 1024 and 1366 px (a 44 px button and 16 px above and below is 76), so the fixture in rule 5 still fits with at least 4 px to spare. The test of rule 5 is run again in that PR with the bar in place.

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
2. **[Erratum, Amendment 3, A3.3: with a mouse from 1024 px the figure's line is 24 px, so a wrapped sub-line 1 is 44 px and a wrap adds 20 px, not 18.]** **Height of sub-line 1: 24 px on one line, 42 px wrapped** (the count line 16 px, the 4 px gap, the figure line 22 px). A wrapped sub-line is **18 px taller** than a one-line one. `min-h-[24px]` stays; nothing is added.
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

## Amendment 2 (2026-12-16): the action bar is one row; the reasons are text for assistive technology; the calculated line leaves the bar (AQP-646, DEF-219, conformance C-06)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-16 |
| Asked by | The coordinator. The developer of AQP-646 stopped before coding because the build and the mock-up differ (visible reasons under two disabled buttons; a left line that may not fit) |
| Ruling | **(a) Option A, with the limits of A2.2 to A2.7.** B and C rejected (A2.1). **(b)** No notice sentence is restored: the not-calculated notice stays the delivery lead's two sentences (DL-222). **(c)** The calculated line leaves the bar at every width. **(d)** Rule 6 of section 4 is replaced by exact values (A2.6). **(e)** Inside the mock-up and the spec: no master ruling is needed (A2.8) |
| Changes SCR-05 or DL-409 (C)? | **No.** SCR-06's action bar only. The Engineer's pages have no such bar |
| Not done | No browser, no build, no measurement. Widths are arithmetic from the mock-up's tokens (`.btn` 16 px padding, 14 px semibold IBM Plex Sans, about 7.8 px a letter) and the build's buttons, which draw no icon (`review-actions.tsx`); good to about 10 percent. Where the build and a number here differ by more than 2 px, the build's number is reported to me before a test changes |

### A2.1 The three options, against WCAG 2.2 AA

| Option | Result | Why |
|---|---|---|
| **A. Follow the mock-up** (reasons visually hidden, described by `aria-describedby`) | **Chosen** | It is the spec's own text (ux-spec "Disabled": "visible text or `aria-describedby`") and the mock-up's (`why-approve`, `why-dl`, `SCR-06.html:56-57`). No WCAG 2.2 AA success criterion asks for visible text beside a disabled button: its name, role and disabled state are exposed (4.1.2), the reason is in its accessible description and in the page text a screen reader reads in browse mode (1.3.1), and a disabled control's label is exempt from the contrast rule (1.4.3). The weak point is real and is closed below (A2.2): a disabled button cannot be focused, so the reason must be real text in the page, not `display:none`, and a sighted reader needs a cue in the page (the table in A2.3) |
| **B. Visible reasons in the page flow above the bar** | Rejected | The reason would sit far from the control it explains and out of view whenever the bar is pinned (1.3.2 meaning in reading order, 3.3.2 instructions near the control). It repeats the notice and the tile and adds a second place to keep in step |
| **C. Visible reasons stay in the bar** | Rejected | The bar becomes 89 px with one reason and 130 to 150 px with two reasons at 1024 px (two rows): TL-10 fails and, at 400 percent zoom (a 320 by 256 px viewport) a pinned bar of that height covers more than half the view (1.4.10, 2.4.11). It would also need rule 6 amended, to make a build-only addition the standard |

### A2.2 What option A means for the build

1. **The reasons are text, not hidden.** `Reason` for Approve and for Download becomes visually hidden (`sr-only`: clipped to 1 by 1 px, absolutely placed), **never** `hidden`, `display:none`, `visibility:hidden` or `aria-hidden`. Each stays in the DOM inside its own button's wrapper, directly after the button (so browse-mode reading finds it at the button), and the button keeps `aria-describedby` pointing at it. An absolutely placed element takes no flex space and no gap: the wrapper adds no height. The reasons' words do not change (A2.3 table).
2. **Nothing else in the bar is text.** The bar holds buttons only. Two lines that the build draws in it leave it (A2.4, A2.5).
3. Mock-up's Approve reason for a never-calculated estimate reads "Calculate first. Approving is available after the first calculation." The spec's final words, and the build, read **"Calculate first. Approving is available once the figures have been calculated."** The spec wins; the mock-up follows at the next regeneration.

### A2.3 Where the explanation lives, state by state

"Visible" is text or a cue a sighted reader sees on the page, outside the bar. "Described" is the visually hidden reason, read with the button and in browse mode. The reasons are the build's exact strings (`review-texts.ts`).

| State | Approve / Download | Visible on the page | Described (exact words) |
|---|---|---|---|
| **Never calculated** (`none`) | off / off | The notice, **two sentences, unchanged**: "The Engineer has not calculated this estimate yet. Press Calculate to see costs."; the BL tile "Not calculated"; the tree line "No figures yet. They appear after Calculate."; the primary button "Calculate" beside the two grey ones. No sentence says the two are off | Approve: "Calculate first. Approving is available once the figures have been calculated." Download: "Calculate or Recalculate first. There is no file until a calculation is current." |
| **Cleared** (`out-of-date`) | off / off | The cleared notice's last sentence, verbatim, as now: "Until then Approve and lock and the Excel download stay off." Primary button "Recalculate" | Approve: "Recalculate first. Approving is available once the figures have been calculated again." Download: as above |
| **Unlocked, figures current** (Draft) | off / **on** | The Unlocked notice: "Recalculate to bring them up to date."; primary button "Recalculate" | Approve: "Recalculate first. Approving is available once this Draft has been calculated again." |
| **Unlocked and changed** (`out-of-date`, Draft) | off / off | The notice: "An input has changed since, so every calculated figure is cleared. Recalculate to bring them up to date."; the tiles read "Cleared" | Approve: the cleared reason; Download: as above |
| **Approval cancelled** (Draft, figures current) | off / **on** | No sentence names Approve; the primary button reads "Recalculate". **This is as drawn in the mock-up and it is accepted** | Approve: the Draft reason (third row) |
| **Price removed** (Draft, figures current) | off / **on** | "Approve again, after a Recalculate, to set a price." (the notice, as now) | Approve: the Draft reason |
| **Any other state with Approve off** (the page could not offer a total) | off / as built | The BL tile says why it has no total | Approve: the cleared reason, as built (`approveReason`) |

Not in the table because nothing is disabled: a Prepared estimate with current figures (Approve is live), an Approved or Quoted one (Unlock replaces Approve; Download is a live link) and an Ignored one (the bar is not drawn).

### A2.4 (b) The words: nothing is restored, and one justification is corrected

**The third sentence of the not-calculated notice stays withdrawn.** The delivery lead chose the notice's words, exactly two sentences, in DL-222; restoring a third ("Approve and lock and the Excel download stay off until then.") would overrule that decision for a gain WCAG does not ask for, because the notice, the tile, the tree line and the primary "Calculate" button already tell a sighted reader what to do next. The notice, in the build and in the spec, is unchanged: `The Engineer has not calculated this estimate yet. Press Calculate to see costs.`

What is **corrected** is my own wording in ux-spec 0.29, which gave the wrong reason for the withdrawal:

| | Text |
|---|---|
| **Old** (ux-spec "Not calculated" row, and "Why the third sentence ... goes") | "is withdrawn: the two disabled buttons say it in their own visible reasons" and "the sentence repeated what the two disabled buttons already say in text a person can read" |
| **New** | "is withdrawn, and stays withdrawn: the notice is the delivery lead's exactly two sentences (DL-222). The two disabled buttons carry their reasons as visually hidden text for assistive technology, not as visible text (0.68)" and "the sentence repeated what the two disabled buttons already say to a screen reader and what the notice, the tile and the Calculate button show a sighted reader" |

The spec's SCR-06 "Accessibility" line ("the disabled Approve and Download have `aria-describedby` with the reason, which the notice also states in visible text") becomes: "... with the reason, as visually hidden text; the notice states it in visible text only when the figures are cleared (0.68, the table)".

**One sentence moves, wording unchanged** (A2.5): "Only the Admin can cancel an approval."

### A2.5 The two lines that leave the bar

1. **"Only the Admin can cancel an approval."** The build draws it in the bar for a Lead on a Draft or Prepared estimate whose approval was kept (`review-actions.tsx`, `CANCEL_REASON_ID`; STORY-06.12 AC-10 says a Lead is told). It is not a reason for a disabled button (there is no Cancel button for a Lead) and it is not in the mock-up's bar. It becomes the **last sentence of the caption of the Approved Quote Price tile, when that tile reads "Approved earlier", for a Lead only.** Caption, with the sentence added: "Approved by Kiran Bose, 05/11/2026, 11:20 IST. It stays until a new approval replaces it. File cell BO2. Only the Admin can cancel an approval." An Admin gets the Cancel approval button and no sentence; an approved estimate keeps the sentence in its notice, as now.
2. **The calculated line** (`#review-calculated`, "Calculated 05/11/2026, 10:42 IST · configuration version 9"): see A2.7.

### A2.6 (d) Rule 6 of section 4 is replaced: the values

The bar's box: a 1 px top border, 12 px above and below, buttons 44 px high, 12 px between rows. **One row is 69 px** (1 + 12 + 44 + 12); **two rows 125 px; three rows 181 px** (`13 + 56 x rows`). Side padding is **16 px below 1280 px and 32 px from 1280 px** (the mock-up's 24 px between 768 and 1023 becomes 16 px: one value below 1280); the gap between buttons stays 12 px.

The bar is **one row, 69 px, at 1024 and 1366 px with a mouse in the state TL-10 uses** (F-A: a Draft with nothing calculated: Ignore RFQ, Download (off), Calculate, Approve (off), four buttons). Arithmetic, no icon: 112 + 135 + 104 + 150 + 3 x 12 = **537 px** of buttons against **680 px** at 1024 px (712 less 2 x 16) and about 998 px at 1366 px. There is 143 px to spare, so F-A should not wrap; if it measures two rows at 1024 px, the measured button widths come to me before any test or padding changes.

With the bar at 69 px the card of TL-10 has **619 px** (688 - 69) for the 607 px budget of section 4 rule 5: **12 px to spare**, against 4 px at the 76 px of the old rule 6. **[Erratum, Amendment 3, A3.7: 627 px (768 - 64 - (69 + 8)) for a card of 622 px, 5 px to spare; a 76 px bar would leave the card 2 px short, and the real ceiling is 74 px.]**

Tests (replace rule 6; TL-10 is repeated in the C-06 PR with the bar in place, as rule 6 said):

| ID | Level | Check |
|---|---|---|
| **TL-15** | E2E, 1024 and 1366, mouse | **F-A: the bar is one row.** Its height is **69 px (+/-2)** and **at most 76 px**; the four buttons share a top (+/-1); the bar holds no visible text other than the buttons' labels (no calculated line, no reason, no Admin sentence) |
| **TL-16** | E2E, 1024 and 1366, mouse | **Every other state is whole rows.** For a Prepared estimate with current figures (Ignore RFQ, Download, Approve, Send back to Engineer), a cleared one and one with rates changed (five buttons): height is **69, 125 or 181 px (+/-2)**, equal to `13 + 56 x rows` for the rows counted from the buttons' tops; never three rows at these two widths. No height is asserted <= 76 px for these. At 1024 px the Prepared estimate is one row (582 + 36 = 618 of 680 px) and the five-button state is two |
| **TL-17** | E2E, 360 and 768 | **Taller is allowed, and exact.** The bar's height is `13 + 56 x rows` (+/-2) for the rows counted; it is not asserted <= 76 px, as SCR-05's are not. The buttons fill their row (`flex: 1 1 auto`), nothing is clipped, no sideways scroll |
| **TL-18** | unit and E2E | **The reasons are text.** For the never-calculated, cleared, unlocked (current), unlocked-and-changed, cancelled and removed states of A2.3: the disabled button's accessible description equals the string in the table; the described element is in the DOM, 1 by 1 px, `clip`ped, not `display:none`, not `visibility:hidden`, not `aria-hidden`; it is outside the flow (the bar's height is the same with and without it); axe has no finding |
| **TL-19** | E2E | **The calculated line is outside the bar** (A2.7): `#review-calculated` is not inside the sticky element; it is visible; after Recalculate and after Approve focus is on it and TL-14 holds (not under the bar); it has the exact text of `calculatedLine` |
| **TL-20** | E2E, a Lead, Draft with a kept approval | The bar has no "Only the Admin can cancel an approval."; the Approved Quote Price tile's caption ends with it; for an Admin neither has it |
| **TL-21** | E2E, 320 x 256 and 1024 x 768 and 360 x 640 | **A pinned bar never fills the view.** At 320 x 256 (400 percent of 1280 x 1024) the bar's computed `position` is `static`; at 1024 x 768 and at 360 x 640 it is `sticky`. The rule: `position: sticky` only when the viewport is at least 521 px high (`@media (max-height: 520px) { position: static }`) |

**Amendment of the old rule 6:** its "no taller than 76 px" stays as the **upper bound for the one-row case** (TL-15). It is no longer asserted for states with five buttons, nor at 360 and 768 px.

### A2.7 (c) The calculated line leaves the bar, at every width

It is **moved, not hidden**: the same element, `#review-calculated`, the same text from `calculatedLine`, the same `tabindex="-1"` and the same job as the focus target after Recalculate and Approve, now a visible `text-label text-ink-2` line **directly under the row of total tiles**, left aligned, 8 px under them, wrapping onto two lines if it must. Shown whenever the build shows it now (`calculated !== null`); never-calculated shows no line (the tile and the notice say so; the mock-up's "Not calculated yet" in the bar is dropped as a repeat).

Why not the other two. **Kept in the bar:** with four buttons and a 58-character line the row needs about 537 + 12 + 360 = 909 px against 680 px at 1024 px and about 998 px at 1366 px, and with five buttons (749 px) it fits at neither width; it would put two rows (125 px) on exactly the widths TL-10 guards. The mock-up's own bar wraps there. **Hidden and focusable:** a sighted keyboard user would see focus vanish into an invisible line after every Recalculate and Approve, the calculation time would be gone for everyone below about 1500 px, and a pinned bar would still hold the focus target under it. Moving it costs one line of page and gives the focus target a visible place next to the figures it describes, clear of the bar. The same applies at 360 and 768 px, where the mock-up hid it (`hide-mobile`) and the phone user never saw the time. Other left-slot lines of the mock-up ("Locked. Values stay as approved ...", "Figures from the approval of ...") follow the same move if the build draws them; if it does not, nothing is added.

### A2.8 (e) Scope: inside the mock-up and spec, no master ruling

- Option A **is** the mock-up and the spec's own rule. The not-calculated notice, every reason and every other word are unchanged (A2.4); no FR, NFR, acceptance criterion or delivery-lead decision is changed or reopened. **Master does not need to rule.**
- Four things differ from the approved mock-up and are design changes in my lane, made because the mock-up and rule 6 cannot both hold: the calculated line leaves the bar (A2.7), the "Only the Admin ..." sentence goes into the tile's caption (A2.5), the bar's side padding is 16 px below 1280 px (A2.6), plus the sticky-only-when-tall-enough guard (TL-21). The spec is updated now (0.68); **the mock-up is not regenerated now** (no generator run, as in 0.66 and 0.67) and follows at the next run: SCR-06 and its phone and tablet frames, `s2.cjs` and `screens.css:428, 509, 524`. Until then the spec wins and the mock-up is the defect.
- For information, not for approval: the delivery lead approved the mock-up with the calculated line in the bar. If they want it back in the bar, the price is a two-row bar at 1024 px and the loss of TL-10's margin, which is option C in other words.
- **Not part of this ruling:** the mock-up and the spec's final words insert "You can enter or correct inputs." into the not-calculated notice once inputs can be edited on this screen (0.29). That belongs to the edit-inputs story, not to this fix.

### A2.9 Issues for other roles

- **developer (AQP-646):** `src/components/features/estimate-review/review-actions.tsx` (the `Reason` for Approve and Download becomes `sr-only` and stays in the wrapper; the calculated line moves out of the sticky element and keeps its ID; the `CANCEL_REASON_ID` reason is removed from the bar and its sentence goes to the tile's caption), the tile's caption, the bar's padding and the `max-height` guard. Write `px-s-4` and `min-[1280px]:px-s-6` style classes by the replaced spacing scale (`globals.css:201`). Tests TL-15 to TL-21 and the TL-10 repeat first. If F-A is two rows at 1024 px, send me the measured widths before changing a test.
- **master:** note A2 against DL-594 only if it lists the bar; no decision-log change is asked. The delivery lead is told in the hand-off that the calculated line moved.
- **qa-engineer:** map TL-15 to TL-21 to DEF-219 (C-06). A bar of 125 px at 1024 px with four buttons is wrong only if F-A; with five buttons it is correct.
- **ux-expert (me):** after the PR, check the running build at 360, 768, 1024 and 1366 px against A2.3 and A2.6 before the delivery lead looks (the standing rule).

## Amendment 3 (2026-12-17): the wrapped row at 1024 px and wider with a mouse, and an erratum of the card's arithmetic (DL-816 (4) and (6); before the N-prime re-check)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-17 |
| Asked by | The coordinator, for master's DL-816 (4) (the 148 against 146 px row) and (6) (the 8 px gap above the bar) |
| Ruling, part 1 | **(a).** Wrapping there is the design: a sub-line 1 whose count and figure do not fit wraps once at 1024 and 1366 px with a mouse, as at every other width. **The exact value is 148 px (+/-2) for the pre-check's row, because the wrap adds 20 px from 1024 px with a mouse, not 18.** **No build defect.** No build change, no PR, and RISK-060 is not touched. The 2 px was not measurement noise: it was an error in my arithmetic (A3.3), now corrected |
| Ruling, part 2 | **An erratum, no rule changes** (A3.7): the card's maximum with the bar is 627 px, the F-A card is 622 px, and the margin is 5 px, not 12 px. N-prime values in A3.8 |
| Changes SCR-05 or DL-409 (C)? | **No.** |
| Read from | `conformance-precheck-43d8c661-2026-12-17.md` (section 2.1, the 2 px note, and section 7 for the fixtures); `src/components/features/estimate-review/review-tree-row.tsx` at master `43d8c661` (`FIGURE_CELL`, line 46; sub-line 1, line 100); `src/lib/sticky-offsets.ts` (`STICKY_CLEARANCE = 8`, line 21); `src/components/shared/tree-column-panel.ts` at master and at the head of PR #1133 (`074adb9a`); `screens.css:373`; `screens.js:252-263`; DL-816 |
| Not done | No browser, no build, no new measurement. The widths and heights below that are marked "measured" are the pre-check's; the rest is arithmetic from the code, with glyph widths of 8.4 px a digit and 4.2 px a comma or point (A1.2), which reproduce the pre-check's measured 100.8 px for its figure. Where N-prime measures a different number, the measurement is reported before a test changes |

### A3.1 Which row, which fixture

The row is **Part 1.1 of the pre-check's fixture F-C** (calculated, three rows: Main Assembly with count 2, Part 1.1 with count 12.5, Part 1.2 with count 3; the pre-check's own invented figures, not CI's F-C), at **1024 and 1366 px with a mouse** (the tree's column is the same 320 px at both, so the same row and the same result). Its count is `12.5 nos` (47.1 px) and its figure is `1,68,89,808.07` (100.8 px: ten digits and four marks). Part 1.2 (count 3) fits on one line and measures the ruled 128. The Main Assembly has no figure. Measured 148, ruled 146 (A1.5: 128 + 18).

### A3.2 Why it wraps

| | px |
|---|---|
| Count `12.5 nos` | 47.1 |
| Gap (`gap-x-s-3`) | 12 |
| Figure `1,68,89,808.07` (8 integer digits, 10 digits in all) | 100.8 |
| **Needs** | **159.9** |
| **Room** at level 2 (the pre-check's measure; A1.4 rule 4 estimated "about 165") | **151.4** |
| Short by | 8.5 |

It wraps because of the **text length** (an 8-integer-digit figure, one crore or more, beside a four-character count) in a **fixed column** (320 px; 24 px arrow, 21 px a level, 8 px right padding): nothing is wrong with the column or the build. The line's room for a figure at level 2 beside `12.5 nos` is 151.4 - 47.1 - 12 = **92.3 px**:

| Figure | Digits | Width | Needs | Result at level 2, mouse, 1024+ |
|---|---|---|---|---|
| `68,89,808.07` (7 integer digits) | 9 | 88.2 | 147.3 | **fits** (4.1 px spare) |
| `1,68,89,808.07` (8 integer digits) | 10 | 100.8 | 159.9 | **wraps** (8.5 px short) |
| `1,68,89,808.07` beside `2 nos` (about 32 px) | 10 | 100.8 | about 145 | fits |

So "about 9 digits" fits and "10 digits" wraps, with a count of `12.5 nos`. A row wraps at 1024 px and wider with a mouse only when the figure is one crore or more (8 integer digits) beside a count as long as `12.5 nos`, or when a longer count sits beside a smaller figure. Level 1 has one level's indent more (21 px) and fits the same pair (172 against 160 px).

### A3.3 The 2 px was my error, not noise

`FIGURE_CELL` is `ml-auto text-body fine-wide:leading-[24px] tabular-nums` (`review-tree-row.tsx:46`). With a mouse from 1024 px (`fine-wide`) the figure's line is **24 px** high; below 1024 px and with a finger it is the body's 22 px. A wrapped sub-line 1 is the count's line (16 px) + the 4 px gap + the figure's line:

| Layout | Figure line | Wrapped sub-line 1 | One line | **A wrap adds** |
|---|---|---|---|---|
| Mouse from 1024 px (`fine-wide`) | 24 | 16 + 4 + 24 = **44** | 24 | **20** |
| Mouse below 1024 px; finger at any width | 22 | 16 + 4 + 22 = **42** | 24 | **18** |

128 + 20 = **148**: the pre-check's number to the pixel, and its 134 for a wrapped finger row at 1024 and 1366 px (116 + 18) agrees with the second line of the table. A1.4 rule 2 ("42 px wrapped"), A1.5 and A1.6 ("adds 18") were written from the below-1024 px case and missed this line height. The 2 px tolerance covered it: 146 + 2 = 148 is the edge of the band, so CI passes today and would have failed at 149.

### A3.4 The ruling: (a), wrapping is the design, exact heights

1. **The rule is the one that is already written.** A1.4 rule 1: sub-line 1 wraps once when its content does not fit; it depends on the room, not on the level and not on the pointer. A1.6's "F-C must not wrap at 1024 px and wider with a mouse" and DL-811 (6)'s "nothing wraps at levels 1 and 2" were observations about CI's F-C, whose figures fit. They stay true for it. They were never a promise that no figure wraps; the promise that holds is the **biconditional of A1.6**, at every width and with either pointer: fits, then one line; does not fit, then wrapped, and nothing is cut or overflows.
2. **Why not (b), no wrap.** The only ways to keep a crore-size figure on one line are the three levers of A1.3 (rejected there, and they would still not hold from level 3) or a wider tree column, which changes SCR-06's layout for a case where nothing is clipped, hidden or overflowing. A taller row of 20 px in a rare case is the smaller cost. Not a build defect, and no change to `/estimates/[code]`.
3. **Corrected heights for a mouse from 1024 px** (the wrapped column replaces A1.5's "unchanged" for these columns; every other column of A1.5 is unchanged, at 18):

| Row type | One line, editable | **Wrapped, editable** | One line, locked | **Wrapped, locked** |
|---|---|---|---|---|
| R-1 sub-line 1 only | 104 | **124** | 64 | **84** |
| R-2 both sub-lines | 128 | **148** | 88 | **108** |

   Sub-line 1: **24 px** on one line, **44 px** wrapped (+/-2). The figure ends where the status icon ends, as in A1.6.
4. **The test value, exact:** Part 1.1 of the pre-check's F-C at 1024 and 1366 px with a mouse is **148 px (+/-2)**, sub-line 1 44 px (+/-2), the link (sub-line 2) 24 px below it. `expectedRowHeight` adds **20** when the row is wrapped **and** the layout is a mouse from 1024 px, and 18 otherwise. This is a **test-only** change: CI is green as it is (at the band's edge), so it can ride with the next edit of the spec file; its placement is master's.

### A3.5 Fixtures for TL-8: yes, a ten-digit and a nine-digit figure

Add **F-G** (invented; calculated; Main Assembly count 2; two Parts at level 2, both count `12.5`). Expected at **1024 and 1366 px with a mouse**, with `content` 151.4:

| Row | Figure | Count + 12 + figure | A1.6 band | Expected |
|---|---|---|---|---|
| 1.1 | `1,68,89,808.07` (10 digits) | 159.9 | above 153.4: **wrapped** | sub-line 1 44; row **148** |
| 1.2 | `68,89,808.07` (9 digits) | 147.3 | at most 149.4: **one line** | sub-line 1 24; row **128** |

The nine-digit row is 2.1 px inside the strict band, on purpose: the pair pins the boundary, and the measured biconditional of A1.6, not these numbers, decides the verdict. If CI's glyph widths put row 1.2 inside the +/-2 band, report the measured widths before changing the fixture. At **360 and 768 px with a mouse** (level 2, room about 113 px) both rows wrap: 164 + 18 = **182**. Rows with a finger are decided by the biconditional (the pre-check measured both wrapped, 134 not selected, 182 selected).

### A3.6 For master's note on DL-594 note (5)

Suggested wording: from 1024 px with a mouse, a row's height is by kind, except that a sub-line 1 whose count and figure do not fit wraps once and adds **20 px** (18 px at every other width and with a finger); and the check is the A1.6 biconditional on measured widths, not a figure.

**One thing noted and not ruled.** A1.4 rule 1 says the wrap is "once, never twice" because each part is shorter than the line "down to level 4". A1.2's own table gives 74 px at level 3 and 35 px at level 4 below 1024 px. A ten-digit figure (100.8 px) alone does not fit at level 3, and even `618.37` (46 px) does not fit at level 4. What the row does then (a number does not break) was never measured; the pre-check's fixtures stop at level 2. N-prime should draw one level-3 and one level-4 row with a figure at 360 px and read the clipping probe of TL-8; if it clips, it is a finding for master, not a tolerance.

### A3.7 Erratum: the card's arithmetic (no rule changes)

My budget for the card in section 4 rule 5 and in A2.6 left out the clearance that `computeStickyOffsets` adds to every edge, with or without a bar (`STICKY_CLEARANCE = 8`, `src/lib/sticky-offsets.ts:21`; the mock-up does the same, `screens.js:257-259`). Corrected:

| Where | Written | Correct | Why |
|---|---|---|---|
| Rule 5: "card maximum 688 px (768 - 64 - 16)" | 688 | **680** with no bar | The 8 px clearance was left out. 680 is what the pre-check measured on master (`max-height` 680) |
| Rule 5: "about 607 px, about 80 px to spare" | 607; 80 | **622 measured** (620 inside the borders, 2 for the borders); spare **58** with no bar | 607 was an estimate (I wrote it good to 10 percent); the card is 15 px (2.5 percent) taller. 688 - 607 gave "about 80" |
| A2.6: "619 px (688 - 69) ... 12 px to spare" | 619; 12 | **627**; **5** | With the bar the maximum is `100dvh - topbar - --sticky-bottom` = 768 - 64 - (69 + 8) = **627**. 627 - 622 = **5**. This is the formula of PR #1133 (head `074adb9a`: `var(--sticky-bottom, var(--s-2))`, no further 16 px). Before that PR the class took 16 px more, 611 px, which is why TL-10 failed in CI |
| Rule 6 / A2.6: a bar of 76 px "leaves at least 4 px" | 4 | **a 76 px bar leaves the card 2 px short** | 768 - 64 - (76 + 8) = 620, against 622. The real ceiling for F-A at 768 px high is **74 px** (768 - 64 - 622 - 8). TL-15's "at most 76" is therefore never the binding line: 69 (+/-2), at most 71, is. No test changes; the number 76 is not to be read as headroom |

The mock-up's own gap above the bar is the same 8 px (`screens.css:373` takes the 16 px at the top and `--sticky-bottom` at the bottom), so the build matches it and DL-816 (6) stands: acceptable as it stands.

### A3.8 The values N-prime measures for TL-10 with the bar present

At **1024 x 768 and 1366 x 768 with a mouse**, F-A (Draft, Main Assembly and one Part, nothing typed), the bar one row. The card is read **stuck** (the page scrolled until the card's top is at 64):

| Quantity | Expected | Band |
|---|---|---|
| Bar height | 69 | 67 to 71 |
| Bar's top edge (window 768) | 699 | 697 to 701 |
| `--sticky-bottom` | 77 | 75 to 79 |
| Card's `max-height` (computed) | 627 | 625 to 629 |
| Card height, borders included | 622 | 620 to 624 |
| Inner scroll (`scrollHeight` against `clientHeight`) | 620 against 620: **none** | `scrollHeight <= clientHeight` |
| Card top, bottom | 64, 686 | |
| Margin, maximum less card | **5** | at least 1 (it is 3 with a 71 px bar) |
| Gap, card's bottom to the bar's top | **13** (8 clearance + 5) | at least **7** (8, minus 1) |
| Last sentence "No figures yet. They appear after Calculate." bottom | about 661 (25 px above the card's bottom, as the pre-check read it) | inside the card and above 699 |
| Both legends and both sentences | inside the card's box and above the bar's top edge | |

At 768 px high only. At any smaller height the card scrolls by rule 2 and TL-10 does not apply. With 5 px of margin, any growth of the card's foot makes it scroll; that is a question for me, not a test edit.

**At scroll 0 the bar covers the card's lowest part, and that is not a card fault.** The pre-check read the card's bottom at 748 with a height of 622, so its top is 126 and, until the page is scrolled, the bar (top edge 699) covers the card's lowest 49 px, including the last sentence (bottom 723). That is arithmetic from the pre-check's two numbers, not a measurement. A pinned bottom bar covers the lowest part of the window on every page until it is scrolled, 2.4.11 is about focus, and the card sticks at 64 after about 62 px of scroll and then clears the bar by 13. So "nothing overlaps at any scroll position" cannot hold at scroll 0 and is **not the test**; the test is the table above, taken with the card stuck, and N-prime records what is under the bar at scroll 0 for the delivery lead to see. If the delivery lead wants the foot visible at first sight, that is a different requirement (a shorter page head), not a fix to this card.

### A3.9 Issues for other roles

- **master:** (1) DL-594 note (5), wording in A3.6. (2) The test-only change of A3.4 item 4 (+20 at `fine-wide`) and the new fixture F-G of A3.5: where they are placed. Neither is needed for CI to be green. (3) A3.8: "at any scroll position" is read as "with the card stuck". (4) The A3.6 note on levels 3 and 4: not ruled, to be seen at N-prime.
- **developer:** no build change. If the test change is placed: `expectedRowHeight` and the `Band` helper of `tests/e2e/estimate-review-tree.spec.ts`; F-G in TL-8. The 76 px in TL-15 is left as it is.
- **qa-engineer:** the pre-check's 148 px row is exact under A3.4; map F-G to DEF-216. The 134 px finger rows are 116 + 18, unchanged.
- **ux-expert (me):** N-prime measures A3.4, A3.5 and A3.8 against the running build.

## Amendment 4 (2026-12-17): deep rows, levels 3 and 4 (LV-1 to LV-5 of the reading `tree-levels-3-4-43d8c661-2026-12-17.md`; DL-817 (3)). **Proposed, pending main-session decision (the recommendation is visible, see A4.5)**

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-17 |
| Status | **Proposed.** Nothing here is built, and no ux-spec text is changed. The recommended option is **visible** to the delivery lead (levels 3 and 4 stop stepping in on a phone and on a finger from 1024 px), so it waits for the main session's decision before the fix PR is opened. The parts that are not visible (A4.2 lever H) can go ahead on their own |
| Asked by | The main session, for the one fix PR that closes LV-1, LV-2, LV-3, the two same-day acceptance terms (the count on one line; sub-line 1 at most two lines) and, if the same lever does it, LV-5 |
| Read from | The reading above (sections 4, 5, 6, 7, 9 and the appendix); `review-tree-row.tsx`, `tree-row-face.tsx`, `parts-tree-list.tsx` (`LAST_INDENTED_LEVEL = 5`, the `ul` classes at line 125), `review-tree.tsx` (`data-review-tree` on the card, the drawer and the first paint), `tree-column-panel.ts`, `globals.css` (`fine-wide`, the layers) at master `43d8c661`; A1.2 to A1.6, A3.2 to A3.5 above; the mock-up `screens.css:612` (20 px a level through level 4); RISK-060 |
| Not done | **No browser, no build, no measurement.** Every width below is the reading's measured room plus arithmetic from the code. Glyph model for names (IBM Plex Sans 14 px, "Invented text" about 81 px; "Invented" about 54 px) reproduces the reading's name lines at four places (6.6 px: 12 lines; 20.6 px: 5; 46.0 px: 2; 52.6 px: 2) and is good to about 5 percent. Where the build and a number here differ by more than 2 px, the build's number is reported to me before a test changes |
| Changes SCR-05 or DL-409 (C)? | **No.** Every rule below is keyed on `data-review-tree`, which only the Lead's tree draws. No `.tsx` file is in the diff, so SCR-05 and the Engineer's row stay byte for byte (TL-12) |
| Levels 1 and 2 | **Pixel-identical** at every width and pointer under all three options (A4.7, T-1). A1 to A3 are not touched |

### A4.1 The arithmetic the options start from

Room for sub-line 1 (its content width, measured in the reading, section 4), the width of a name column (derived: room less 28 px; it reproduces the reading's name lines), and what has to fit.

| Where | L1 | L2 | **L3** | **L4** | Name column L3 / L4 now |
|---|---|---|---|---|---|
| 360 (drawer 288), both pointers | 152.8 | 113.4 | **74.0** | **34.6** | 46.0 / 6.6 |
| 320 (drawer 281.6, 88vw; reflow, WCAG 1.4.10) | 146.4 | 107.0 | 67.6 | 28.2 | 39.6 / 0.2 |
| 1024 and 1366, finger | 166.8 | 127.4 | 88.0 | 48.6 | 60.0 / 20.6 |
| 1024 and 1366, mouse | 186.8 | 151.4 | 116.0 | 80.6 | 88.0 / 52.6 |

To fit: figure 46.2 / 88.2 / **100.8** px (short, usual, 10-digit); count `12.5 nos` **47.1** px, never broken; one line needs count + 12 + figure. With a typed count the row takes two lines (count, then the figure alone), so the room needed is the larger of the two, **100.8 px**, not their sum. A level costs 39.4 px at 360 (25 px of indent and guide line, 14.4 px of Sl. No) and 35.4 px with a mouse from 1024 px (21 and 14.4).

Two facts make a CSS-only fix possible.

1. **The figure is right aligned and the space to its left on its own line is empty.** A figure wider than the room can extend left, into space that holds nothing (the line is below the name's lines), without touching the count, the name or the status mark. The room it lacks today is borrowed from there, not taken from anything. The farthest it can go is the link's left edge: **80.0 px (L3) and 94.4 px (L4)** left of where the sub-line starts, against a need of 26.8 and 66.2 px at 360 with no other change.
2. **Every hook the Lead's tree needs exists already**: `data-review-tree` (card, phone drawer and first paint alike, `review-tree.tsx:62`), `data-part-row` on each `li`, `data-tree-fig` and `data-tree-figure` on sub-line 1 and its figure. The indent is the shared list's (`ml-s-5 border-l`, `fine-wide:ml-s-3 fine-wide:pl-s-2`), which SCR-05 also draws; a rule in `globals.css` reaches only the Lead's tree. It must be **unlayered**: the utilities layer beats a rule written in `@layer components`. The code already stops the staircase at level 5 (`LAST_INDENTED_LEVEL`); this amendment moves that stop to level 2 for the Lead's tree where the room is short. The precedent for CSS in place of a utility string is the comment at `globals.css:385` (a class costs nothing on the route's first load).

### A4.2 Three levers

| Lever | What it does | Where | Visible? |
|---|---|---|---|
| **H, hang** | Sub-line 1 of a figured row is packed to the end (`justify-content: flex-end`), the element before the figure takes `margin-right: auto`, so count and tag stay at the left and the figure stays at the right as now. A figure wider than its line then overflows **to the left**, not the right. The count and the tag get `white-space: nowrap` (the count never breaks inside itself) | Every level, width and pointer | **No, where the figure fits** (every case that passes today, so levels 1 and 2 and 768 px). It shows only on the rows that overflow today |
| **F, flat** | The children list of a row at level 2 or deeper takes no margin, no padding and no guide line of its own, so rows of level 3 and deeper start at level 2's left edge. The level-2 guide line runs beside the whole branch, and the Sl. No (`1.1.1.1`) tells the depth | **Below 768 px (the drawer), and from 1024 px with a finger** (`not (pointer: fine)`). **Not** at 768 to 1023 px (the panel is 720 px and passes) and **not** with a mouse from 1024 px (the card passes except L4's figure, which H covers) | **Yes**, at levels 3 and deeper in those two places: the mock-up draws a 20 px step at every level through level 4 |
| **S, stack** | Sub-line 1 and the link of a row at level 3 or deeper start at the row's left edge (the tile), not at the name | Same region as F | **Yes**: the count and the link no longer start where the name starts (the "ragged" look A1.3 rejected) |

### A4.3 The options

All three include H. They differ in what else moves.

| | **Option 1: H + F from level 4** | **Option 2: H + F from level 3 (recommended)** | **Option 3: H + S from level 3** |
|---|---|---|---|
| Changes | Rows of level 4 and deeper start at level 3's edge. Levels 1 to 3 step as the mock-up | Rows of level 3 and deeper start at level 2's edge | The staircase stays. Count and link of rows from level 3 start at the tile |
| LV-1 (drawer scrolls, L3 and L4 overflow) | Closed | **Closed** | Closed |
| LV-2 (card scrolls with a finger) | Closed | **Closed** | Closed |
| LV-3 (L4 figure past row or mark, mouse) | Closed by H (hang 7.6 and 20.2 px) | **Closed by H** | Closed by H |
| Count on one line; sub-line 1 at most two lines | Met | **Met** | Met |
| **LV-5 (name at L4)** | **Improved, not closed**: name column 31.6 px at 360, 3 lines for "Invented text" (was 12); 45.6 px with a finger at 1024, 2 lines (was 5) | **Closed**: 56.6 px at 360 (2 lines, as the passing L4 at 1024 with a mouse, 52.6 px); 70.6 px with a finger at 1024 (2 lines) | **Open**: name column unchanged, 6.6 px, 12 lines |
| Delivery lead sees a design change against the mock-up and the rulings | **Yes**, from level 4, only below 768 px and with a finger from 1024 px | **Yes**, from level 3, same two places | **Yes**, at deep rows, same two places, and the left edge is ragged |
| Risk to tests | Existing tests untouched (levels 1 and 2, 768 and mouse heights do not move). New deep-row assertions. Level-4 names still take several lines at 360, so the heights depend on the name | Same, and the name is 2 lines at both levels: the heights in A4.7 are firm | Same, and the 12-line name keeps row heights near 350 to 430 px at 360 |
| Risk to bytes (RISK-060) | **0 B of JS**: `globals.css` only, about 0.5 KB raw (about 0.2 KB gzip) in the one stylesheet. No `.tsx` | Same | Same |

**Considered and not offered.** A wider phone drawer (88vw, 316.8 px, +28.8 px): changes every phone row at levels 1 and 2 (the level-1 10-digit row stops wrapping, 182 to 164 px), edits the Engineer's shared sheet or needs a Lead-only override, and still leaves level 4 at 63 px. A smaller figure at deep levels (12 px, A1.3): 86.4 px for the 10-digit figure, 1.8 px short at level 3 and 3.6 short at level 4 even after F, and a figure smaller than on SCR-07. **H alone** (no F, no S) closes LV-1 to LV-3 for the figure but leaves the count 12.5 px wider than its room at 360 L4 (it ends 4.5 px past the row) and LV-5 at 12 lines, so it does not meet the acceptance terms; it is the fallback if the delivery lead refuses every visible change, with those two findings left open and graded again.

### A4.4 The widths that close it (10-digit figure `1,68,89,808.07`, 100.8 px, with a typed count `12.5 nos`, 47.1 px)

Sub-line 1 takes two lines: the count on the first, the figure alone on the second, ending where the status icon ends. Room is the sub-line's content width; hang is the figure's width less the room (it extends that far left of where the sub-line starts, never right).

| Level, where | Option 2 room | Count (47.1) | Figure (100.8) | Hang | Figure's left edge, from the link's left edge | Option 1 room | Option 3 room |
|---|---|---|---|---|---|---|---|
| **L4, 360** | **84.6** | fits, 37.5 spare | hangs | **16.2** | 78.2 (the tile ends at 28) | 59.6 (hang 41.2) | 129.0 (none) |
| L4, 320 | 78.2 | fits, 31.1 spare | hangs | 22.6 | 71.8 | 53.2 (hang 47.6) | 122.6 (none) |
| **L4, 1024 finger** | 98.6 | fits, 51.5 spare | hangs | 2.2 | 92.2 | 73.6 (hang 27.2) | 143.0 (none) |
| **L4, 1024 and 1366 mouse** | 80.6 (not changed) | fits, 33.5 spare | hangs | **20.2** | 74.2 | 80.6 | 80.6 |
| L3, 360 | 99.0 | fits | hangs | 1.8 | 78.2 | 74.0 (hang 26.8) | 154.0 (none) |
| L3, 1024 finger | 113.0 | fits | fits, no hang | 0 | n/a | 88.0 (hang 12.8) | 168.0 (none) |
| L3, 1024 and 1366 mouse | 116.0 | fits | fits | 0 | n/a | 116.0 | 116.0 |

Every hang is at most 94.4 px, so the figure is always inside the row and never under the tile. At 360 px the guaranteed figure is up to about 179 px wide at L4 (Option 2), about 16 digits. The usual figure `68,89,808.07` (88.2 px) hangs 3.6 px at 360 L4, 0 px at 1024 with a finger, 7.6 px with a mouse. The short figure never hangs. A count alone (a Sub-Assembly) fits at every level (47.1 px against at least 56.6 px at 360).

### A4.5 Recommendation: Option 2, scoped as in A4.2

**Option 2.** It is the only option that closes all five findings, including the name that is a letter wide at level 4, with one rule that the code already has the shape of (the staircase already stops at level 5). The visible part is limited to the two places that fail: the phone drawer and a finger from 1024 px. A mouse at any width, and every tree at 768 to 1023 px, keep the stairs as the mock-up draws them; with a mouse from 1024 px only a figure that is too wide moves, and it moves left under its own row. Option 1 changes less but leaves a 4-letter name column at 360 (the finding the delivery lead would see first on a phone). Option 3 keeps the stairs but breaks the one alignment rule the delivery lead asked for and leaves the name open.

**The one-line question for the delivery lead (visible):** "On a phone, and on a tablet held with a finger at 1024 px or wider, the parts tree will stop stepping in after level 2, so levels 3, 4 and deeper line up under level 2 (the number, such as 1.1.1.1, and the branch line still show the depth); with a mouse nothing steps differently. Do you accept this?"

If the answer is no, H alone is the fallback (A4.3), with LV-5 and the 360 px count at level 4 left open as findings.

### A4.6 The rule, exactly (for the developer; not written into code by me)

In `src/app/globals.css`, **unlayered** (after the layers, with the other plain rules):

```css
/* Deep rows of the Lead's tree (ruling Amendment 4, DL-817 (3)). Keyed on data-review-tree: SCR-05 never has it. */
[data-review-tree] [data-tree-fig] > :not([data-tree-figure]) { white-space: nowrap; }
[data-review-tree] [data-tree-fig]:has(> [data-tree-figure]) { justify-content: flex-end; }
[data-review-tree] [data-tree-fig] > :has(+ [data-tree-figure]) { margin-right: auto; }
@media (width < 768px), ((width >= 1024px) and (not (pointer: fine))) {
  [data-review-tree] [data-part-row] [data-part-row] > ul { margin-left: 0; padding-left: 0; border-left-width: 0; }
}
```

Notes. (a) `[data-part-row] [data-part-row] > ul` is the children list of a row that has a row above it, that is of level 2 or deeper. (b) The wrap decision is unchanged: the items and the 12 px gap are the same, and an auto margin takes no room when the line breaks, so the A1.6 biconditional holds at every level. (c) The one thing I could not check without a browser is that a flex item wider than its line, packed `flex-end`, overflows at the start (left) side. It is the long-standing behaviour of `justify-content` (the default is the unsafe one; the `safe` keyword exists to stop it), and TL-26 below detects it if a browser differs. **Fallback if it does not:** give `[data-tree-fig]` of a figured row `margin-left: -32px` and its first child that is not the figure `margin-left: 32px`; the wrap threshold is unchanged, but the content width in the A1.6 biconditional is then the box's width less 8 and less 32. (d) At 768 to 1023 px, and with a mouse from 1024 px, the second block does not apply. Making F apply at every width is one edit (drop the media condition); I do not recommend it, because it changes rows that pass.

### A4.7 Test values (Option 2; the same exactness as A3: heights and widths +/-2 px unless stated)

Fixtures: the reading's six (section 3), calculated, invented, row name "Invented text". Rows: 1.1.1 Part and 1.2.1 Fastener (L3), 1.1.2 Sub-Assembly (L3, count only), 1.1.1.1 Fastener and 1.1.2.1 Part (L4). **TL-8 gains deep rows** (at 360 with a finger and a mouse, at 1024 with a finger, at 1024 and 1366 with a mouse) and these:

**T-1, levels 1 and 2 do not move.** Every height and every width of levels 1 and 2 at 360, 768, 1024 and 1366, both pointers, equals the reading's appendix to the pixel (A1.5, A3.4). The existing assertions pass unchanged.

**T-2, sub-line 1's content width (the room).**

| Where | L1 | L2 | L3 | L4 |
|---|---|---|---|---|
| 360 and 320, both pointers | 152.8 (320: 146.4) | 113.4 (107.0) | **99.0** (92.6) | **84.6** (78.2) |
| 768, both pointers | 566.8 | 527.4 | 488.0 | 448.6 |
| 1024 and 1366, mouse | 186.8 | 151.4 | 116.0 | 80.6 |
| 1024 and 1366, finger | 166.8 | 127.4 | **113.0** | **98.6** |

**T-3, the left edge (flat).** In the region (below 768 px; a finger from 1024 px) the row link of a level-3 and a level-4 row starts at the same x as the level-2 row's link (difference 0, +/-1). The level-3 and level-4 children lists have `margin-left` 0 and no border. Elsewhere unchanged: a step of 25 px a level at 768 and a finger below 1024, 21 px a level with a mouse from 1024 px.

**T-4, the name column (`[data-row-name]`, +/-3).** 360: L3 **71.0**, L4 **56.6**. 1024 finger: L3 **85.0**, L4 **70.6**. Not asserted as lines (a boundary): at 1024 with a finger the L3 name "Invented text" (about 81 px) is **1 or 2 lines** (85.0 px column); everywhere else in the region it is 2 lines.

**T-5, the figure.** Right edge equals the status icon's right edge (+/-2), as A1.6. Left edge at least 40 px right of the link's left edge. Hang (figure width less room), for no count or a wrapped count:

| Where | Short `618.37` | Usual `68,89,808.07` | 10-digit `1,68,89,808.07` |
|---|---|---|---|
| 360, L3 / L4 | 0 / 0 | 0 / 3.6 | 1.8 / 16.2 |
| 1024 finger, L3 / L4 | 0 / 0 | 0 / 0 | 0 / 2.2 |
| 1024 and 1366 mouse, L3 / L4 | 0 / 0 | 0 / 7.6 | 0 / 20.2 |

**T-6, no cut and no scroll.** In all 96 loads, `scrollWidth - clientWidth` of the page, the body, the drawer, the card and the panel is 0 (at most 1 for rounding). No figure or count is past its row's right edge or past the status mark; none is cut by an ancestor (the reading's probe, 0 rows of 336).

**T-7, count and lines.** The count has one line box (never `12.5` over `nos`) in every row, at every level and width. Sub-line 1 is **24 px** on one line and **42 px** wrapped (**44 px** with a mouse from 1024 px), never 58. Wrapped rows: with a typed count, `12.5 nos` and `68,89,808.07` or the 10-digit figure wrap at every level 2 to 4 at 360; `2 nos` with `618.37` (87.6 px) wraps at 360 L4 (room 84.6, 3.0 over) and fits at L3 (99.0); at 1024 with a finger `2 nos` fits at L3 and L4 (98.6).

**T-8, heights** (Part rows, calculated, link line 44 px, name "Invented text" 2 lines, the link of a 2-line name 52 px; formula: link + sub-line 1 + 44 + 4 (+ 48 slot with a mouse below 1024)):

| Where, row | One line | Wrapped |
|---|---|---|
| 360 mouse, editable: L3 and L4 Part | **172** | **190** |
| 360 mouse: L3 Sub-Assembly (count only) | **128** | n/a |
| 360 finger, not selected: L3 and L4 Part | **124** | **142** |
| 360 finger: L3 Sub-Assembly | **80** | n/a |
| 1024 and 1366 finger: L4 Part | **124** | **142** |
| 1024 and 1366 finger: L3 Part, 2-line name | 124 | 142 |
| 1024 and 1366 finger: L3 Part, 1-line name | 116 | 134 |
| 1024 and 1366 mouse (unchanged): L3 Part | 128 | 148 |
| 1024 and 1366 mouse (unchanged): L4 Part (link wraps, 48 px) | 168 | 188 |

Changed from the reading: 360 L3 `2 nos` rows (190 and 142 become 172 and 124, they now fit) and every L4 row (the 12-line name is gone: 414, 396, 430 become 190 or 172; finger 366, 348, 382 become 142 or 124); 1024 finger L4 (208 and 190 become 142 and 124). Which rows are wrapped is decided by the measured A1.6 biconditional, not by this table.

**T-9, region guard.** At 768 (both pointers) and at 1024 and 1366 with a mouse the rule block of F does not apply (the `ul` margin is as before); at 1024 with a finger and at 360 it does. The E2E projects are 360 (finger), 768 (finger) and 1366 (mouse): **the finger at 1024 needs a touch context at 1024 px in the new test**, as the reading used.

**TL-26, the hang goes left.** For the 10-digit no-count row at 360 L4: the figure's left edge is less than the sub-line's left edge (it hangs) and its right edge is at the status icon's. If it is not, the A4.6 fallback is applied and this ruling is told.

### A4.8 What this does not cover, and what I did not measure

1. **A warned row (the "Quantity 0" mark) is not in the reading and not fixed here.** By arithmetic (count about 28 px, mark about 83 px, figure 46 px) a warned row at 360 takes **three lines from level 2** (count, mark, figure), which is outside the two-line term and outside "levels 1 and 2 pass in full", because those fixtures had no warning. Not measured; it is a candidate finding (LV-6) for the N-prime reading with one warned row at levels 2 to 4 at 360 and 1024 with a finger. None of the three options changes it.
2. **Levels 5 to 10** (`MAX_TREE_DEPTH` is 10) were not read. F applies to them too. At 360 the Sl. No alone outgrows the room: the name column at 360 under Option 2 is 42.2 px at level 5, 27.8 at level 6, 13.4 at level 7 and none from level 8. A tree that deep needs its own ruling; it is not new (today the same rows are narrower still).
3. **SCR-07** draws the same tree (`data-review-tree` through `ReviewTreeFrame`), so the rule reaches it. It needs the same re-check at 360 and with a finger at 1024.
4. The name's line count rests on the glyph model (about 5 percent). T-4 asserts widths, which are firm, and not lines.
5. Whether the first-paint tree and the editing island still draw the same rows (`review-tree-reserve.test.ts`) is untouched: both carry `data-review-tree`.

### A4.9 Issues for other roles

- **master:** place this with DL-817 (3); note that A1.4's reason sentence can be corrected once the fix reads Pass (wording in the reading, section 8, with the new rooms of T-2); DL-594 note (5) keeps "once" for levels 1 and 2 only until then; the visible question of A4.5 goes to the delivery lead through the main session.
- **developer (after the decision):** one file, `src/app/globals.css` (A4.6), and tests first: TL-8 deep rows with T-3 to T-8 and TL-26 in `tests/e2e/estimate-review-tree.spec.ts` (a touch context at 1024 px for the finger case). `review-tree-row.tsx`, `parts-tree-list.tsx`, `tree-row-face.tsx` and `tree-chrome.ts` stay out of the diff (TL-12). State the Stage 11b figure for `/estimates/[code]` (expected unchanged: no JS); say whether the figure counts the stylesheet. Check that no unit test reads `globals.css` for a rule that forbids an unlayered block.
- **qa-engineer:** T-1 is the guard that levels 1 and 2 did not move; the 96-load matrix of the reading is the regression set.
- **ux-expert (me):** read the running build at 360, 768, 1024 and 1366, both pointers, to level 4, with one warned row, before the delivery lead looks.

### A4.10 Master's DL-818 points, answered (the grades, the five required statements, and the question as master frames it)

**Grades taken as given (DL-818 (1)):** LV-1, LV-2, LV-3 (both cases, including the 7.6 px one) Sev-3; LV-5a (the level-4 name at 360 px, and 5 lines with a finger from 1024 px) Sev-3; LV-5b (with a mouse from 1024 px, the level-4 name and "View cost details" each on two lines) Sev-4, first update; the two same-day terms bind. Option 2 closes DEF-223 (LV-1, LV-2, LV-3, LV-5a, LV-4's terms). **LV-5b is not removed by any option**: with a mouse from 1024 px nothing steps differently (A4.2, F's region), so the level-4 name stays 2 lines and the link 2 lines (168 and 188 px). It stays DEF-224, first update. If master wants it removed in this PR, F must apply with a mouse from 1024 px too (drop `not (pointer: fine)` from the media condition): level 4 would then have room 122.6 and a 94.6 px name column, one line for "Invented text" (81 px) and a one-line link (col 130.6 px); that changes the desktop tree the delivery lead looks at first, so I do not recommend it and it is not in the options.

**1. A line limit for the level-4 name (Option 2).** The rule is the width of the name column, then lines follow: **at least 50 px at every level, width and pointer in the region, 7 or more characters a line**; no ellipsis and no cut (ux-spec 6.0, names wrap). Limits, with the invented names of T5 (glyph model, about 5 percent; the widths are firm, the lines a consequence): "Invented text" (13 characters, about 81 px) **at most 2 lines at levels 3 and 4 at 360, 320 and with a finger at 1024** (name column 71.0 and 56.6 at 360; 64.6 and 50.2 at 320; 85.0 and 70.6 at 1024; 320 L4 breaks "Invente / d text"); "Invented text for a deep row" (28 characters, about 174 px) **at most 3 lines at level 3 and 4 lines at level 4 at 360** (3 at 1024 with a finger), **5 lines at 320 level 4**. Without F the same 28 characters take about 12 lines at 360 L4. Row height follows: `link = 22 x lines + 8`; at 360 with a mouse a Part with the 28-character name at L4 is 216 px (4 lines, one-line sub-line 1, editable), 168 px with a finger. T-4 asserts the width, T-4b the lines, for both names.

**2. The 320 px arithmetic (SC 1.4.10).** Drawer 88vw = 281.6 px, 6.4 px less than at 360. Room for sub-line 1 under Option 2: L1 146.4, L2 107.0, **L3 92.6, L4 78.2** (A4.1, T-2). L4 with a typed count and the 10-digit figure: count 47.1 px in 78.2 (31.1 spare, one line); figure 100.8 px alone on line 2, **hang 22.6 px**, its left edge 71.8 px from the link's left edge, 94.4 px being the limit; L3: hang 8.2 px. The usual figure hangs 10.0 px at L4, 0 at L3. Nothing is past the row's right edge and no element is wider than the drawer, so **no sideways scroll at 320 by arithmetic, to be read, not assumed: T-6 gains a 320 x 640 viewport, both pointers, the same 96-load matrix.** What the same arithmetic says without F (today, and under H alone): L4 room is 28.2 px, the count (47.1 px) ends 18.9 px past its room and the figure needs 72.6 px of hang, so a deep row at 320 px scrolls sideways: **today's build meets DL-818's Sev-2 trigger on SC 1.4.10 at 320 px at level 4 by this arithmetic.** That is a reason the visible part of Option 2 is needed and H alone is not enough. Option 1 at 320: L4 room 53.2, count fits (6.1 spare), no scroll, name column 25.2 px (5 lines for "Invented text"). **Not covered at 320:** levels 8 to 10 (the name column is negative from level 8, A4.8 (2)); a tree that deep at 320 px can scroll under every option and needs its own ruling.

**3. SCR-05 (the Engineer's tree) and what it shares.** **Nothing it shares is changed.** The diff is `globals.css` only. Not touched: `tree-row-face.tsx` (kind tile, number, name; also drawn by `tree-node.tsx`), `parts-tree-list.tsx` (the `ul` classes, `LAST_INDENTED_LEVEL`, the arrow cell, the toolbar slot), `tree-chrome.ts`, `tree-column-panel.ts`, `sheet.tsx` and `--drawer-w` (288 px stays), `review-tree-row.tsx`. Every selector begins `[data-review-tree]`, and a search of `src` at master finds that attribute only in `review-tree.tsx` (the card, the phone drawer's frame and the island's frame); SCR-05's tree (`TreePanel`) does not carry it. DL-409 (C) (hover slot, `TOOLBAR_SLOT`, `--tree-slot-h`, the no-shift rule) is not touched: F removes a margin and a border of the children list, not a row height, so row heights do not depend on the pointer or focus. **A fact master asked for: SCR-05's level-4 name has the same room by arithmetic and this fix does not help it.** The Engineer's row is the same link inside the same list and the same arrow cell and indent: name = 137 less 4 and 8 padding, 24 tile, 50.4 number, 20 status and three 8 px gaps = **6.6 px at 360**, the Lead's column exactly. So the Engineer's level-4 name very likely breaks to about 12 lines too (it has no figure). It was not measured (the reading is the Lead's tree) and is not part of DEF-223. Making the same rule apply to SCR-05 means a change to the shared list, which is condition (a) of DL-818 (5): a separate decision. For master: the N-prime re-check covers SCR-05 (DL-810 (8)) and should read level 4 there at 360 and with a finger at 1024.

**4. Bytes (RISK-060, 36 to 37 B of room).** **0 B of first-load JavaScript.** No `.tsx` is in the diff, and no class string is added to `review-tree-row.tsx` or to the list, so the editing island's chunk, which draws the row, is byte for byte what it is now. The rule is plain CSS in `globals.css` (A4.6): about 560 bytes raw and about 230 bytes gzip, in the stylesheet served to every route. Stage 11b counts JavaScript only (`scripts/lib/js-budget.ts`, "first-load JavaScript, gzip level 9"), so its figure for `/estimates/[code]` should read what it reads now (196,963 B at `04764222`, within the build's noise of about 30 B; the one-rebuild rule of DL-812 applies if noise alone crosses 197,000 B). The developer states the figure from the build and says whether any stylesheet size is also gated. If a developer is tempted to put a class on the row instead of this rule, that adds bytes to the island and needs the half-day recovery of DL-811 (5): do not.

**5. Levels 1 and 2, and every level at 768 px, are unchanged.** Confirmed by construction, to be confirmed by the tests (T-1, T-9). F does not apply at 768 to 1023 px, and it matches only the children list of a row at level 2 or deeper (`[data-part-row] [data-part-row] > ul`), which holds levels 3 and deeper; levels 1 and 2 have no ancestor row of their own to match. H is on every row, but it changes no position unless the figure is wider than its line: for a figure that fits, `justify-content: flex-end` with `margin-right: auto` on the element before the figure puts the count (and the mark) at the left and the figure at the right, exactly as `ml-auto` does now, and the wrap decision, which depends on item widths and the 12 px gap alone, is the A1.6 biconditional at every level. Rows with a count and no figure (a Sub-Assembly) have no `[data-tree-figure]` and are untouched. Mouse from 1024 px: heights and positions are the reading's, and only a level-4 figure that is too wide moves, left.

**The question, framed as master proposes (visible, so it goes to the main session as ONE question):** the recommended design changes how a deep row looks against the approved mock-up (levels 3 and 4 stop stepping in on a phone and with a finger from 1024 px) and nothing else master lists: not SCR-05 or what it shares, not DL-409 (C), not levels 1 and 2, not 768 px. "**A:** the ux-expert's design (Option 2), fixed before N-prime: on a phone, and on a tablet held with a finger at 1024 px or wider, the parts tree stops stepping in after level 2, so levels 3, 4 and deeper line up under level 2 (the number such as 1.1.1.1 and the branch line still show the depth); with a mouse nothing steps differently; figures and names fit with no sideways scroll at 320, 360 and 1024 px. **B:** keep the look as it is, with DEF-223 accepted in writing as Sev-3 for the first update (and, at 320 px, the Sev-2 trigger of DL-818 stands for level 4 unless a reading shows no scroll)." **My recommendation is A.** Note for the answer to B: lever H alone is not a visible change (it moves only a figure that overflows today, to the left) and sits inside my authority under DL-818 (5) (a change only to how sub-line 1 lays out at deep rows); it can go in the PR in either case, and it closes LV-3 in full, but under B the count and the name at level 4 at 360 and 320 px stay open.

Changes to A4.5 and A4.7 because of the above: the one-line question in A4.5 is replaced by the A/B form here; A4.7 gains **T-4b** (the line limits above), the 320 x 640 viewport in T-6, and the checks that SCR-05's tree markup and a mouse at 1024 and 1366 px show the same heights as the reading.

### A4.11 Option C was asked for, is drawn, and is not decided (2026-12-17)

The delivery lead asked on 2026-12-17 to see the screen after the staircase stops indenting, and a second idea, **Option C: keep the parts nested and reduce the font size**. It is drawn beside the current build and Option 2 (called A there) at `docs/03-ux/screens/SCR-06-deep-rows-compare.html`: the same invented estimate at 360 px (the drawer) and at 1024 px with a finger (the card). The page's numbers are **derived** (a model that reproduces the reading's rooms and name columns to the pixel), not measured; nothing was measured in a browser. In short: at the 12 px floor (`--fs-label`; no written minimum exists, the smallest of the four sizes is ux-spec 7.1, line 2393) C does not fit the level-4 10-digit figure at 360 or 320 px at any step (1.8 and 8.2 px short even with no step); it fits at 1024 px with a finger at a step of 5 px or less; the size that fits both 360 and 320 px is 10 px with a 5 px step, which is a fifth size. As CSS in `globals.css` keyed on `[data-review-tree]` it adds 0 B of first-load JavaScript (RISK-060, 37 B of room) and about 196 B gzip, and it changes nothing SCR-05 shares. The body text is 14 px, not 16 px (`--fs-body`). **Not decided here:** A4.5 stands as proposed; the choice between A, C and a mix (C at 12 px with A's hang) is the delivery lead's, through the main session.
## Amendment 5 (2026-12-17): the delivery lead's choice for DEF-223 and DEF-225, and its arithmetic (SCR-06, SCR-05 and SCR-07)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-17 |
| Status | **Proposed. Every case in the condition fits (A5.3 to A5.6). One state outside it does not: a tree the person has narrowed below about 300 px (A5.7, F-1). I stop there: no other variant is chosen.** Nothing is built. No browser, no build, no measurement |
| Asked by | The main session, relaying the delivery lead's decision (DL-819): the arithmetic first, before any code. Decided by the main session after the first version of this amendment: **"unchanged" means the look stays the same, and the leftward hang still applies with a mouse when a figure does not fit (closes LV-3); the cost-details tree (SCR-07, `cost-tree.tsx`) follows SCR-06's rule** |
| Master read | `origin/master` `41aa1e20`; the tree files are as at `04764222` (the diff touches only `account-screen.tsx` and its tests) |
| Read from | `parts-tree-list.tsx` (the `ul` classes :154, `LAST_INDENTED_LEVEL` :63, the arrow cell :69), `tree-row-face.tsx`, `tree-node.tsx`, `review-tree-row.tsx`, `review-tree.tsx`, `cost-tree.tsx`, `row-actions.tsx` :51, `tree-panel.tsx`, `tree-column.tsx`, `parts-tree-drawer.tsx`, `tree-width.ts`, `icon.tsx`, `completeness-look.ts`, `globals.css`; the reading `tree-levels-3-4-43d8c661-2026-12-17.md`; A4.1 to A4.10; DL-819; the CI log of run 50024070922 (Stage 11b). The SCR-05 run's record (`scr05-tree-levels-3-4-04764222-2026-12-17.md`) was **not on the branch when I wrote this**, so its figures (the 8.6 px level-4 name column at 360 px, the 22.6 px column and 5 lines at touch 1024 and 1366, the 134 px toolbar in a 130.6 px slot at 320 px) are used as relayed by the main session, and each one agrees with my model |
| Changes | SCR-05 (the Engineer's tree), SCR-06 and SCR-07 (the cost-details tree), by CSS in the shared list's own hooks (A5.9). No markup is changed |
| Levels 1 and 2 | Pixel-identical at every width and pointer under all three looks (A4.7 T-1 stands) |

### A5.0 Erratum: the status icon is 18 px, so every name column in A4 is 2.0 px wider

A4 worked the name column out as the room less 28 px, which assumed a 20 px status icon. The icon is `ICON_SIZE.default`, **18 px** (`icon.tsx`: "Default 18 px"; `completeness-look.ts` line 9: "all three 18 px"). The sub-line's **room does not depend on the icon** (measured, unchanged); the name column does. **Name column (SCR-05, SCR-06) = link column - 78 - number** (4 and 8 padding, 24 tile, 18 icon, three 8 px gaps). The SCR-05 run's 8.6 px at level 4, 360 px, is exactly this (137 - 78 - 50.4); A4.10 item 3 said 6.6 px. **SCR-07's row has no status icon:** name column = link column - 52 - number (4 and 8 padding, 24 tile, two 8 px gaps). Corrections to A4 (rooms and heights unchanged):

| Where | A4 said (L3 / L4, now) | Correct (L3 / L4, now) |
|---|---|---|
| 360 | 46.0 / 6.6 | **48.0 / 8.6** |
| 320 | 39.6 / 0.2 | **41.6 / 2.2** |
| 1024 and 1366, finger | 60.0 / 20.6 | **62.0 / 22.6** (the SCR-05 run's 22.6) |
| 1024 and 1366, mouse | 88.0 / 52.6 | **90.0 / 54.6** |
| Option 2 (flat) at 360, 320 | 71.0 / 56.6 and 64.6 / 50.2 | **73.0 / 58.6 and 66.6 / 52.2** |

### A5.1 The choice, by width and pointer (DL-819, with the two points the main session has since decided)

| Where | Look | What it is |
|---|---|---|
| Below 768 px, either pointer | **A** | Flat after level 2: levels 3 and deeper start where level 2 starts; the number and the branch line of level 1's list show depth; hang H for a too-wide figure |
| 1024 px and wider, **touch** (`not (pointer: fine)`) | **M, "the 12 px mix"** | Nesting kept; from level 3 the name and the figure are **12 px** (`--fs-label`, line 16 px) and **the step is 5 px** (`--s-1`, 4 px, plus the 1 px line); H |
| 1024 px and wider with a **mouse**; 768 to 1023 px, either pointer | **U** | **The look is unchanged** (the staircase, the type, every height and position). **H still applies, and moves a figure only when it does not fit** (it closes LV-3): with a mouse from 1024 px, the level-4 usual figure by 7.6 px and the 10-digit by 20.2 px, to the left |

All three apply to **SCR-06, SCR-07 and SCR-05**. SCR-05 and SCR-07 have no figure or count, so for them only the indent and the name type apply. The touch test must be the **negation of `fine-wide`** (`globals.css` 291 to 296), because the arithmetic rests on the 44 px arrow cell that `fine-wide` replaces by 24 px.

**The step, as a number: 5 px** (a 4 px `margin-left` and the 1 px guide line). **The type: 12 px = `--fs-label` and nothing smaller (T9).** The count, the number and "View cost details" are already 12 px. No ellipsis, no cut, nothing but H beyond the type and the step.

### A5.2 The model (derived; it reproduces every room of the reading to 0.1 px, the SCR-05 run's 8.6 px, 22.6 px and 130.6 px slot)

Tree content width: SCR-05 and SCR-06: **256** (drawer 288 less 2 x 16) at 360; **249.6** at 320 (88vw = 281.6 less 32); **670** at 768; **270** (card 320 less 2 and 2 x 24) at 1024 and 1366, both pointers (`--tree-w` 320). **SCR-07 is a foldable panel in the page, not a drawer** (`details` with `TREE_COLUMN_PANEL`, inner `px-s-4`, 1 px border; the page has 16, 24 and 32 px of side padding at the widths of `md` and `lg`): panel 328 and 288 px at 360 and 320, 720 at 768, **320 (`--tree-w`) from 1024**; content **294, 254, 686 and 286**. Arrow cell **44** (touch, phones, 768) or **24** (mouse from 1024 px). Step from level 1 to 2: 25 (24 and the line), or 21 with a mouse from 1024 px (12, 8 and the line). Link column = content - arrow - steps. **Room** (SCR-06's sub-line 1) = link column - 52 - number. Number = 7.2 px a character at 12 px mono (L3 36.0, L4 50.4). **Hang limit** (the figure's left edge may reach the link's left edge): 4 + 24 + 8 + number + 8 = **80.0 at L3, 94.4 at L4**. Figures at 14 px (measured in the reading): short 46.2, usual 88.2, 10-digit 100.8; at 12 px **39.6, 75.6, 86.4**. Count `12.5 nos` 47.1 (already 12 px). Name "Invented text" (13 characters): about **81 px at 14 px and 69.4 px at 12 px**; "Invented" 54.0 and 46.3 px (glyph model, good to about 5 percent: the widths are firm, the lines a consequence).

### A5.3 Look M at 1024 and 1366 px with touch, the 320 px card (content 270): fits, for SCR-06 and SCR-05 (T10)

Link column L3 **196.0**, L4 **191.0** (270 - 44 - 25 - 5, then 5 again). Room L3 **108.0**, L4 **88.6**. Name column L3 **82.0**, L4 **62.6**. The 44 px arrow cell is inside every figure (the toggle is that cell: a button in SCR-05, a mark in SCR-06). The same card at 1024 and 1366, so one table.

| Case (12 px) | Needs | L3: room 108.0 | L4: room 88.6 |
|---|---|---|---|
| Short figure `618.37` | 39.6 | fits, 68.4 spare | fits, 49.0 spare |
| Usual `68,89,808.07` | 75.6 | fits, 32.4 spare | fits, 13.0 spare |
| 10-digit `1,68,89,808.07` | 86.4 | fits, 21.6 spare | **fits, 2.2 spare** |
| Count `12.5 nos` alone | 47.1 | fits, 60.9 spare, one line | fits, 41.5 spare, one line |
| Count and short figure on one line | 98.7 | one line, 9.3 spare | wraps (10.1 over): count, then the figure alone |
| Count and usual or 10-digit | 134.7 or 145.5 | wraps: count, then the figure alone | wraps: same |

- **No sideways scroll:** nothing is wider than its room, so no element passes the row and `scrollWidth - clientWidth` of the card is 0 (at most 1).
- **Figure and count inside the row, the figure ending at the status mark (+/-2):** the figure is right-aligned in sub-line 1. The 10-digit figure at L4 has 2.2 px to spare, inside the model's error; **that is what H is for**: if the 12 px figure measures wider than 88.6 px it hangs left by that much (limit 94.4), stays in the row and still ends at the mark. Either way the case passes.
- **T10, the name at most 2 lines (13 characters), SCR-06 and SCR-05 alike:** L3 82.0 px against 69.4: **1 line**. L4 62.6 px against 69.4: **2 lines** ("Invented" 46.3 fits, "text" below). SCR-05 today has 22.6 px at L4 and 5 lines (the run's reading); **under M it has 62.6 px and 2 lines, with the step of 5 px**, so the mix does reach T10 for SCR-05 and no other step is needed. The link is 44 px high either way (two 16 px lines and 8 px padding is 40).
- **SCR-07 at 1024 and 1366 px with touch (content 286):** link column L3 212.0, L4 207.0; name column **124.0 and 104.6** at 12 px: 1 line at both. It has no figure or count.

### A5.4 Look A at 360 and 320 px: fits, for SCR-06, SCR-05 and SCR-07

Link column from level 3 (flat): SCR-05 and SCR-06 187.0 at 360 and 180.6 at 320; SCR-07 225.0 and 185.0.

| | 360: L3 | 360: L4 | 320: L3 | 320: L4 |
|---|---|---|---|---|
| Room (SCR-06) | 99.0 | 84.6 | 92.6 | 78.2 |
| **Name column, SCR-05 and SCR-06** | **73.0** | **58.6** | **66.6** | **52.2** |
| Name lines at 14 px (81; "Invented" 54) | 2 | 2 | 2 | 2 ("Invente" / "d text") |
| **Name column, SCR-07** | **137.0** | **122.6** | **97.0** | **82.6** |
| SCR-07 name lines | 1 | 1 | 1 | 1 or 2 (82.6 against 81) |
| Short 46.2 (SCR-06) | fits | fits | fits | fits |
| Usual 88.2: hang | 0 | **3.6** | 0 | **10.0** |
| 10-digit 100.8: hang | **1.8** | **16.2** | **8.2** | **22.6** |
| Count 47.1: spare, one line (`nowrap`) | 51.9 | 37.5 | 45.5 | 31.1 |

Every hang is under its limit (80.0 at L3, 94.4 at L4), so a hanging figure is inside the row and ends at the mark; nothing is wider than the drawer or the panel, so **no sideways scroll at 360 or 320 px on any of the three trees**. **SCR-05 at 320 px, where the Sev-2 trigger of DL-818 now applies:** name column 66.6 and 52.2 px, at most 2 lines, link 52 px when it takes 2 lines at 14 px; nothing past the row; the toolbar fits (A5.6). SCR-07 today, by the same model, has a 32.6 px name column at level 4 at 320 px (3 lines, against T10); look A closes that (82.6 px). **Fits.**

### A5.5 SCR-07 at every width and pointer (it follows SCR-06's rule; nothing breaks a term)

SCR-07's row is a flex link (tile, number, name; no status icon) in the shared list, so every number below is in A5.2's model with name column = link column - 52 - number. T2 to T4 (figure and count) do not apply: it has none.

| Where, pointer | Look | Link column L1 / L2 / L3 / L4 | Name column L1 / L2 / L3 / L4 | Name lines L3 / L4 |
|---|---|---|---|---|
| 360, both | **A** | 250.0 / 225.0 / 225.0 / 225.0 | 190.8 / 151.4 / **137.0** / **122.6** | 1 / 1 |
| 320, both | **A** | 210.0 / 185.0 / 185.0 / 185.0 | 150.8 / 111.4 / **97.0** / **82.6** | 1 / 1 or 2 |
| 768, both | **U** | 642.0 / 617.0 / 592.0 / 567.0 | 582.8 / 543.4 / 504.0 / 464.6 | 1 / 1 |
| 1024 and 1366, mouse | **U** | 262.0 / 241.0 / 220.0 / 199.0 | 202.8 / 167.4 / 132.0 / 96.6 | 1 / 1 |
| 1024 and 1366, touch | **M** | 242.0 / 217.0 / **212.0** / **207.0** | 182.8 / 143.4 / **124.0** / **104.6** | 1 / 1 |

For reference, **unchanged** today: 360 L3 / L4 name 112.0 / 72.6; 320 72.0 / **32.6**; touch 1024 and 1366 104.0 / 64.6. Row heights: 44 px (touch and phones; one line, or two lines at 12 px), 52 (two lines at 14 px); with a mouse from 1024 px unchanged. The open row's `aria-current` fill and 4 px bar are not touched. No term breaks, so I do not stop for SCR-07.

### A5.6 The SCR-05 Draft tree's toolbar at 320 px, level 4 (relayed: 134 px wide in a 130.6 px slot): A closes it

The slot is the row grid's second column, the width of the link column (`TOOLBAR_SLOT`, `col-start-2`), and the box is `w-fit` with a 4 px left margin and, with three 44 px buttons and its 2 px border, 134 px (`row-actions.tsx` :51). Needing 138 px of slot:

| Where, look | L3 slot (spare) | L4 slot (spare) |
|---|---|---|
| 320, today | 155.6 (17.6) | **130.6 (-7.4)** |
| 320, **A** | 180.6 (42.6) | **180.6 (42.6)** |
| 360, today | 162.0 (24.0) | 137.0 (-1.0) |
| 360, **A** | 187.0 (49.0) | **187.0 (49.0)** |
| 1024 and 1366, touch, today | 176.0 (38.0) | 151.0 (13.0) |
| 1024 and 1366, touch, **M** | 196.0 (58.0) | **191.0 (53.0)** |
| mouse from 1024 px (three 36 px buttons, 110 + 4 px) | fits | 183.0 slot, fits |

**Yes: A's flattening gives a level-3 or deeper row the width of a level-2 row, which closes it at 320 and 360 px by arithmetic, with no further rule and no design change**, so it goes in the same PR (it is the same selector). Because A makes every level from 2 down the same width, it also holds at levels 5 to 10 for the toolbar; the name column does not (A4.8 (2): at 360 px the number outgrows the room from level 8). The 6.4 px the run read at 320 and my 7.4 px differ by 1 px (the toolbar box's right border, corrected in A5.20; it is not the margin); at 360 px my arithmetic gives 1 px over, which the run did not report (the record's section 8a answers it: a Pass, inside the probe's +1), so that case is inside +/-2 and should be read. Four buttons (178 px with the margin) would not fit at level 4 under A at 320 px (spare 2.6), but I found no row with four.

### A5.7 What does not fit, plainly

**F-1. The tree's width is the person's to change, 240 to 400 px, and the mix does not fit below about 300 px.** `tree-width.ts`: default 320, minimum 240, maximum 400, stored per user; the Engineer's tree has the handle and the "Tree width" button from 1024 px. I did not check whether the review card has the same handle; SCR-07's column is fixed at `--tree-w`. For M at touch, tree width T (content T - 50): L4 room T - 231.4, L4 name column T - 257.4, L3 name column T - 238.0.

| Tree width T | L4 room | L4 name column | Count (47.1) | 10-digit hang | Result |
|---|---|---|---|---|---|
| 240 | 8.6 | none (about 1 letter a line) | **breaks** | 77.8 | **Does not fit** |
| 280 | 48.6 | 22.6 | fits, 1.5 spare | 37.8 | **Does not fit** (name 3 or more lines) |
| 296 | 64.6 | 38.6 | fits | 21.8 | Limit: 2 lines only by a break inside a word |
| 300 | 68.6 | 42.6 | fits | 17.8 | Fits ("Invent" / "ed text") |
| 307 | 75.6 | 49.6 | fits | 10.8 | Fits ("Invented" / "text") |
| 318 to 400 | 86.6 to 168.6 | 60.6 to 142.6 | fits | 0 | Fits |

**The mix holds from about 300 px to 400 px and fails from 240 to about 295 px.** Today's build is worse everywhere in that range, and look A is independent of it (the drawer is 288 px). It is not mine to rule (it changes the resize feature, UX-AC-15.6): the main session decides between raising the minimum tree width to 300 px, accepting the narrow state with a stated limit, or something else. No fallback variant is chosen. Not covered by anything: levels 5 to 10 for the name (A4.8 (2)); the "missing" triangle and its words after the status icon, which take more of the Engineer's name column (not measured); a warned row (A4.8 (1)).

### A5.8 Test values (+/-2 px, `scrollWidth - clientWidth` +/-1)

*Re-based on 2026-12-17 (A5.23): the figure widths (100.8 / 88.2 / 46.2 px at 14 px) and the number's 7.2 px a character are replaced by CI's measured 96.0 / 84.0 / 44.0 and 7.0; the rooms, name columns and hangs below that depend on them are superseded by the tables of A5.23.*

**T9:** every text in the three trees is 12 px or more; the deep rows' name (SCR-05, SCR-06, SCR-07) and figure (SCR-06) compute to exactly `--fs-label` (12 px) in look M, line 16 px, and to 14 px (as built) in A and U. **T10:** "Invented text" takes at most 2 lines at levels 3 and 4 in A and M on all three trees (asserted as lines, with the widths below); a longer invented name of 28 characters (about 174 px at 14 px): at most 3 lines at level 3 and 4 at level 4 in A at 360 (SCR-05, SCR-06; A4.10 (1) with the +2.0 px). **T11:** the unchanged look keeps every height and position of the reading on all three trees; the only change is H on a too-wide figure.

| Where, pointer | Look | Link column L1 / L2 / L3 / L4 (SCR-05, SCR-06) | Room L1 / L2 / L3 / L4 (SCR-06) | Name column L1 / L2 / L3 / L4 (SCR-05, SCR-06) |
|---|---|---|---|---|
| 360, both | **A** | 212.0 / 187.0 / 187.0 / 187.0 | 152.8 / 113.4 / **99.0** / **84.6** | 126.8 / 87.4 / **73.0** / **58.6** |
| 320, both | **A** | 205.6 / 180.6 / 180.6 / 180.6 | 146.4 / 107.0 / **92.6** / **78.2** | 120.4 / 81.0 / **66.6** / **52.2** |
| 768, both | **U** | 626.0 / 601.0 / 576.0 / 551.0 | 566.8 / 527.4 / 488.0 / 448.6 | 540.8 / 501.4 / 462.0 / 422.6 |
| 1024 and 1366, mouse | **U** | 246.0 / 225.0 / 204.0 / 183.0 | 186.8 / 151.4 / 116.0 / 80.6 | 160.8 / 125.4 / 90.0 / 54.6 |
| 1024 and 1366, touch | **M** | 226.0 / 201.0 / **196.0** / **191.0** | 166.8 / 127.4 / **108.0** / **88.6** | 140.8 / 101.4 / **82.0** / **62.6** |

SCR-07's values are the table of A5.5. **Left edge (T-3)**, from level 2's left edge, all three trees: **A** level 3 and 4 at **0**; **M** level 3 at **+5**, level 4 at **+10**; **U** +25 a level at 360, 320, 768 and touch below 1024, +21 a level with a mouse from 1024 px. The children list of a level-2 row has `margin-left` 0 and no border in A, 4 px and its line in M.

Figure hang (SCR-06), figure width less room, **with H**; right edge equals the status icon's; left edge stays right of the link's (limit 80.0 at L3, 94.4 at L4):

| Where, look | Short L3 / L4 | Usual L3 / L4 | 10-digit L3 / L4 |
|---|---|---|---|
| 360, A | 0 / 0 | 0 / 3.6 | 1.8 / 16.2 |
| 320, A | 0 / 0 | 0 / 10.0 | 8.2 / 22.6 |
| 768, U | 0 / 0 | 0 / 0 | 0 / 0 |
| 1024 and 1366, mouse, U with H | 0 / 0 | 0 / 7.6 | 0 / 20.2 |
| 1024 and 1366, touch, M | 0 / 0 | 0 / 0 | 0 / 0 (spare 2.2 at L4) |

Name lines "Invented text" (SCR-05, SCR-06): **A** 2 at L3 and L4 at 360 and 320; **M** 1 at L3, 2 at L4; **U** with a mouse 1 and 2 (DEF-224's two-line link stays, first update). The count is one line box everywhere. **Heights**, SCR-06 Part row, calculated, not selected, with a finger: **M** 44 + 24 + 44 + 4 = **116** one line and 44 + 36 + 44 + 4 = **128** wrapped (sub-line 1 is 24 px, or 16 + 4 + 16 = 36 px with a 12 px figure); a Sub-Assembly with a count only **72**. **A** at 360 and **U** elsewhere: A4.7 T-8. SCR-05 row: **44** (name in 1 or 2 lines at 12 px), **52** (2 lines at 14 px, look A); a mouse from 1024 px unchanged. The selected row's toolbar (SCR-05, touch and phones) is inside its slot at every level and width listed in A5.6. No sideways scroll (`scrollWidth - clientWidth` of page, body, drawer, card, panel is 0) in every row above, at tree widths 300 to 400 for M, at 360 x 800 and 320 x 640.

### A5.9 The rules, exactly, and the hook for the Engineer's name

Written for `src/app/globals.css`, **unlayered** (the utilities layer would beat a layered rule). They key on hooks that **already exist**: `data-part-row` on every `li` of the shared list, `data-sl-no` on the number of all three trees' rows, `data-tree-fig` and `data-tree-figure` on the Lead's sub-line. **The name needs no new attribute:** the name element is the sibling right after the number in the Engineer's row, the Lead's row and SCR-07's row, so `[data-sl-no] + span` is it. (`data-row-name` stays the Lead's alone.) This **replaces A4.6 and A4.11's "keyed only on `data-review-tree`"** (DL-819 (4)); the comparison page has been corrected the same way.

```css
/* Deep rows of the parts tree (ruling Amendment 5). Unlayered. Keyed on the shared list's own hooks, so SCR-05, SCR-06 and SCR-07 all take it. A row with no figure (a count only) is left as it is (A5.17). */
[data-tree-fig]:has(> [data-tree-figure]) > :not([data-tree-figure]) { white-space: nowrap; }
[data-tree-fig]:has(> [data-tree-figure]) { justify-content: flex-end; }
[data-tree-fig] > :has(+ [data-tree-figure]) { margin-right: auto; }
@media (width < 768px) {
  [data-part-row] [data-part-row] > ul { margin-left: 0; padding-left: 0; border-left-width: 0; }
}
@media (width >= 1024px) and (not (pointer: fine)) {
  [data-part-row] [data-part-row] > ul { margin-left: var(--s-1); }
  [data-part-row] [data-part-row] > ul [data-sl-no] + span,
  [data-part-row] [data-part-row] > ul [data-tree-figure] { font-size: var(--fs-label); line-height: var(--lh-label); }
}
```

`[data-part-row] [data-part-row] > ul` is the children list of a row of level 2 or deeper, so it holds levels 3 and deeper; levels 1 and 2 are untouched. The first three rules are H (they move nothing where a figure fits; SCR-05 and SCR-07 have no `data-tree-fig`). A4.6 note (c) stands: the leftward overflow of a flex item packed `flex-end` cannot be checked without a browser; TL-26 detects it, with the fallback of A4.6. **If a dedicated attribute is wanted instead** (`data-row-name` on the Engineer's and SCR-07's names): `tree-row-face.tsx` already carries the string for the Lead's row, so the cost is the `inGrid ?` condition going and a few bytes of gzip in each chunk, and `tests/unit/tree-node-markup.test.ts` and `parts-tree-markup.test.ts` change for it; I do not recommend it. A change to `parts-tree-list.tsx` itself (`LAST_INDENTED_LEVEL`, `ARROW_CELL`, a class on the `ul`) is not CSS only and spends bytes in the Engineer's chunk and the editing island's: do not.

### A5.10 Bytes (RISK-060)

- **First-load JavaScript: 0 B** for all three trees, as long as the diff is `globals.css` and tests and no `.tsx` file. **CSS:** about 790 B as written, about 575 B squeezed, **about 285 B gzip**, in the one stylesheet every route loads (A4.6 alone was about 233 B gzip). Measured by compressing the draft with gzip level 9; the developer states the figure from the build. No stylesheet size is gated that I found: Stage 11b counts JavaScript only (`scripts/lib/js-budget.ts`).
- **Which view the measurement draws:** Stage 11b requests `/estimates/[code]` **once, as the invented Admin, at one record** (`ensure-measurement-user: the invented Admin was created`; `js-budget-records.ts`), and prints one row: `/estimates/[code]  gzip 196,963  limit 200,000  headroom 3,037` (run 50024070922, `04764222`; 37 B under RISK-060's 197,000 B ceiling). That is the **Admin's view of the page: the review (SCR-06) with its editing island**. **The Engineer's workspace (SCR-05, `TreePanel`) is the same route pattern but a different view, and it is not drawn by the measurement**: the check prints no figure for it, `ROUTE_LIMITS` is empty (the default 200,000 B applies), and I could not find one in the logs or the budget files. SCR-07 is a different route, `/estimates/[code]/costs/[slNo]`: 169,042 B, headroom 30,958 B, in the same run.
- **Estimates of the chunks, before and after (no build was run, and the check prints no per-chunk sizes):** the chunk that draws `TreePanel` and the chunk that draws the review row: **before = after**, a change of **0 B** each, because no JavaScript file is in the diff. If the dedicated attribute were chosen instead: about +0 to +10 B gzip in each (the `data-row-name` string is already in the shared row-face file). Their absolute sizes cannot be read without a build; the developer states them from the build's trace for the two chunks, and the Engineer's view must be read from a build signed in as an Engineer.

### A5.11 Issues for other roles

- **Main session:** F-1 (the mix fails when the person narrows the tree below about 300 px, range 240 to 400): choose a minimum width or accept a stated limit. I have not chosen.
- **master:** A4.6 and A4.11 are superseded where they key on `data-review-tree` (and say SCR-05 is unchanged); A4.1, A4.7 T-4 and A4.10's name columns carry the +2.0 px of A5.0; A4.7's touch-at-1024 values (T-2, T-4, T-5, T-8) are superseded by A5.8 (look M, not the flat look); DL-409 (C) is untouched by the rules (no row height depends on hover, focus or the toolbar slot) but SCR-05's row now changes in CSS (TL-12's "SCR-05 byte for byte" means the markup).
- **developer (after master's re-do):** one file, `src/app/globals.css`; tests first for the three trees from A5.8 (touch contexts at 1024 and 1366 px, 360 x 800 and 320 x 640 viewports, tree widths 300 and 400 for M; SCR-05 at 320 px with the toolbar of a selected level-4 Part); no `.tsx` in the diff; state the Stage 11b row and that the Engineer's view is not measured.
- **qa-engineer:** DEF-223 (SCR-06, SCR-07) and DEF-225 (SCR-05) are closed by the same rules; A5.6 closes the 320 px toolbar finding without another rule.
- **ux-expert (me), next:** the mock-up and ux-spec text updated to the decided look (DL-819 (9)), then a conformance read of the three trees at 320, 360, 768, 1024 and 1366 px after the fix. Not done in this amendment.

*Pointer added with Amendment 5:* A4.11's statement that the rules are keyed on `[data-review-tree]` and change nothing SCR-05 shares is **superseded by A5.9**; its name columns carry the +2.0 px of A5.0.

---

## A5 addendum (2026-12-17): F-1 closed by the delivery lead

**Status: complete** (the pause mark of the first commit, `9f4fbd29`, is removed; SCR-07 and the handle's UX requirement are added, A5.13 and A5.16). Nothing here is measured in a browser: every figure is arithmetic from the model of A5.2 and the code read at `origin/master`.

### A5.12 The decision

The delivery lead decided F-1 on 2026-12-17: **"Min 300 px on touch."** With a coarse pointer from 1024 px (the `(width >= 1024px) and (not (pointer: fine))` context of look M), the parts tree card is at least 300 px wide. With a mouse the minimum stays 240 px. The maximum stays 400 px for both. This closes F-1 of A5.7 and the "Main session" line in A5.11.

### A5.13 Arithmetic at 300 px with touch (look M; model of A5.2)

Card content = 300 - 50 = 250 px. Link column at levels 1 to 4: 206 / 181 / 176 / 171 px (arrow cell 44 px, then 25 px for the step to level 2 and 5 px for each step below it, as in A5.3).

| Item (SCR-06 and SCR-05, 12 px type) | Level 3 | Level 4 |
|---|---|---|
| Room beside the number | 88.0 px | 68.6 px |
| Name column | 62.0 px | 42.6 px |
| Short figure (39.6 px) | fits | fits |
| Usual figure (75.6 px) | fits (12.4 px spare) | hangs left by 7.0 px (limit 94.4 not reached; H applies) |
| 10-digit figure (86.4 px) | fits (1.6 px spare) | hangs left by 17.8 px (inside the 94.4 px hang limit) |
| Count "12.5 nos" (47.1 px) | fits | fits (21.5 px spare) |
| T10, "Invented text" (69.4 px at 12 px) | 2 lines | 2 lines ("Invent" / "ed text", second line about 37 px) |
| SCR-05 toolbar slot (about 138 px needed) | slot 176 px, spare 38 px | slot 171 px, spare 33 px |

Every row above passes the terms of A5.3 and A5.8 at 300 px: no figure is clipped, T10 stays within two lines, and the toolbar fits. The only reading that changes against 320 px is that the level-4 name column is 42.6 px instead of 62.6 px, so a long unbroken name takes more lines (A4.10's limits for the long invented name are met: three lines at level 3, five at level 4, corrected in A5.18 and A5.20; the earlier "four" was wrong).

**SCR-07 at 300 px with touch (its own figures).** SCR-07 follows SCR-06's rule (confirmed by the main session). Two facts decide it. (1) **The 300 px floor does not reach SCR-07 as built:** its column is the foldable panel in `TREE_COLUMN_LAYOUT` at the fixed `--tree-w` of `globals.css` (320 px); `cost-details.tsx` does not use `useTreeWidth` and has no handle, so the person cannot narrow it. Its width on touch from 1024 px stays 320 px, and the values are those of A5.5: panel content 286 px, link column 242 / 217 / 212 / 207 px at levels 1 to 4, name column 182.8 / 143.4 / **124.0 / 104.6** px, one line at levels 3 and 4. (2) **If SCR-07 were ever given the handle** (not planned), at 300 px the content is 266 px, link column 222 / 197 / 192 / 187 px, name column 162.8 / 123.4 / **104.0 / 84.6** px (no status icon, so name column = link column - 52 - number). T10, "Invented text" (69.4 px at 12 px), is one line at level 3 (104.0) and at level 4 (84.6); the 28-character invented name (about 149 px at 12 px) is two lines at both. SCR-07 has no figure and no count in the tree row (A5.5: T2 to T4 do not apply), so there is no hang to check. No term breaks, so I do not stop for SCR-07, at 320 or at 300 px.

### A5.14 Where the minimum is set, and what it costs

Read at `origin/master`: the minimum is a **JavaScript constant**, `TREE_WIDTH_MIN = 240` in `src/lib/ui/tree-width.ts`, and it is not CSS. It is read by `treeWidthCeiling`, `clampTreeWidth` and `parseStoredTreeWidth` (a stored number is accepted only from 240 to 400), by `tree-resize-handle.tsx` (`aria-valuemin`), by `tree-width-gestures.ts` (the Home key sets the minimum) and by `tree-width-menu.tsx` (presets, "Narrow" is 256 px, so the touch minimum of 300 changes what "Narrow" gives on a touch device). `use-tree-width.ts` writes the result to `--tree-w`. The review page uses the same hook (`review-tree-column.tsx`, `useTreeWidth(userId)`), so SCR-05 and SCR-06 share the one constant; SCR-07 does not resize.

- **Byte effect if done in JS:** a pointer-dependent minimum (a media query read, a second constant, the `aria-valuemin` value, the clamp reading it) is estimated at about 100 B gzip in code that is in the first load of the tree column. RISK-060 has 37 B of room (Stage 11b, `/estimates/[code]`: 196,963 B against the 200,000 B limit, headroom 3,037 B, run 50024070922). **That does not fit without the DL-811 (5) recovery.** This is an estimate, not a measurement.
- **CSS alternative, 0 B of JS:** a floor on the consumer of the width, not on the property, because `use-tree-width.ts` sets `--tree-w` inline and an inline custom property beats a stylesheet override. For example, inside `@media (width >= 1024px) and (not (pointer: fine))`, `grid-template-columns: max(var(--tree-w), 300px) minmax(0, 1fr)` on the layout in `tree-column-panel.ts`, and the same floor on the column and the drawing region that read `--tree-w`. The stored number is unchanged (the clamp shows, it never stores), so a person who moves to a mouse sees their stored width again. Costs: `aria-valuemin` still says 240 and the Home key and the "Narrow" preset still ask for numbers below 300, so on touch they appear to do nothing. That is a visible inconsistency for the handle and the developer must decide whether it is acceptable or whether the JS route is worth the bytes. **This choice is not made here.**

### A5.15 Test values (proposed, not run)

| Context | Stored or requested width | Shown width |
|---|---|---|
| Touch, 1024 px or wider | 299 | 300 |
| Touch | 300 | 300 |
| Touch | 301 | 301 |
| Touch | 240 (the old minimum, Home key) | 300 |
| Touch | 400 | 400 |
| Mouse, 1024 px or wider | 239 | 240 (existing clamp) |
| Mouse | 240 | 240 |
| Mouse | 241 | 241 |
| Touch or mouse | stored number cleared | 320 (default) |

At 300 px on touch the tests of A5.8 for T10 (at most two lines), the 10-digit figure at level 4 (hang of 17.8 px, no clipping) and the SCR-05 toolbar at level 4 hold, with the room and name-column values of A5.13.

### A5.16 What the handle, the Home key and the "Narrow" choice do on touch from 1024 px (the UX requirement; the route in A5.14 is the solution-architect's to settle)

The rule: **the floor is the minimum, everywhere the minimum is shown or used.** A person on touch from 1024 px must never meet a number below 300 px, in a control, in its words or in what is announced. With a mouse (and below 1024 px, where the tree is a drawer) nothing changes: minimum 240 px, maximum 400 px.

| Control | On touch from 1024 px | With a mouse (unchanged) |
|---|---|---|
| The handle (`role="separator"`) | `aria-valuemin` is **300**, `aria-valuemax` the effective maximum, `aria-valuenow` and `aria-valuetext` the shown width, never below 300. A drag stops at 300 and goes no further; Escape returns to where the drag began. | `aria-valuemin` 240 |
| Left arrow (16 px, 64 with Shift) | Narrows to 300 and stops. At 300 it does nothing and is not announced as a change. | Stops at 240 |
| Home | Sets **300** (the touch minimum), and the shown width, `aria-valuenow` and the polite announcement all say 300 pixels. | Sets 240 |
| End, Right arrow, Enter | Unchanged (End: the effective maximum; Enter: standard, 320). | Unchanged |
| "Tree width" button, **Narrow** | Keeps its three names (Narrow, Standard, Wide); no choice is hidden. **Narrow is 300 px on touch** (256 with a mouse). It is announced with the true number ("Parts tree width: narrow, 300 pixels.") and is marked as the chosen one when the shown width is 300. | Narrow 256 |
| Standard (320, also the reset) and Wide (400) | Unchanged | Unchanged |

Also required: (1) the number kept in the browser is not rewritten by looking. A width of 240 to 299 stored while using a mouse is shown as 300 on touch and is replaced only when the person chooses a width; it is shown again as stored on a mouse. (2) What counts as touch is the same test as the mix itself, `(width >= 1024px) and (not (pointer: fine))`, so a window that changes between a mouse and a finger changes the floor with it, and no two controls disagree. (3) The floor never beats the effective maximum: where the workspace is too narrow for 300 px plus the form's 232 px and the 16 px gap, the existing ceiling (`treeWidthCeiling`) wins, as it does today for the maximum; I did not measure whether any window from 1024 px reaches that case, so the developer states it in the PR. (4) Nothing in the page's words changes (the handle's label and the "Tree width" menu keep their texts); only the numbers move. (5) Tests, from A5.15: the handle's attributes at 300 on touch and 240 with a mouse; Home on each; Narrow on each, with its announcement; Left at the minimum on each does not change the width.

### A5.17 C1 of DL-820, F-2: a count-only row with a mouse below about 287 px (ruled; no question for the main session)

**The ruling, in one line:** scope the first rule of A5.9 to rows that have a figure, so a count-only row keeps today's wrap at its space; no visible design change, the mouse minimum stays 240 px.

**The exact selector change** (rules 2 and 3 of A5.9 already need a figure and stay as they are; the comment of the block says "a row with no figure is left as it is"):

```css
/* was: */ [data-tree-fig] > :not([data-tree-figure]) { white-space: nowrap; }
/* now: */ [data-tree-fig]:has(> [data-tree-figure]) > :not([data-tree-figure]) { white-space: nowrap; }
```

**Why it is enough.** The no-wrap rule exists so that the count of a figured row stays one piece and the figure moves left (H). In a figured row the line is `justify-content: flex-end` (rule 2), so a count wider than its room overflows to the left, which is not scrollable overflow. A count-only row has no `[data-tree-figure]`, so rule 2 does not apply, it is packed to the start, and the same no-wrap made it overflow to the right, which is. With the narrower selector a count-only row matches no rule of the block, so **it is byte for byte today's row at every width, pointer and look**: no new overflow, no change anywhere to look at. Nothing else needs to move.

**The arithmetic, with a mouse (24 px arrow cell, 21 px step; room L3 = T - 204, L4 = T - 239.4; the count `12.5 nos` is 47.1 px, its longest word `12.5` about 24 px):**

| Tree width T | L3 room | L4 room | A5.9 as written: count-only L3 / L4 | With the narrower selector: count-only L3 / L4 |
|---|---|---|---|---|
| 240 | 36.0 | 0.6 | 11.1 over / **46.5 over** (new scroll) | 2 lines, fits / 2 lines, word 23.4 over (as today) |
| 256 | 52.0 | 16.6 | fits (4.9 spare) / **30.5 over** (new scroll) | 1 line / 2 lines, word 7.4 over (as today) |
| 287 | 83.0 | 47.6 | fits / fits (0.5 spare) | 1 line / 1 line |
| 300 | 96.0 | 60.6 | fits / fits | 1 line / 1 line |

The count is one line from T = 251.1 at level 3 and from T = 286.5 at level 4; below that it breaks at its space ("12.5" / "nos"), as it does today, and it fits whenever the room is 24 px or more (L3 at every width; L4 from T = 263.4). **Which of T1 and T3 holds:** for a count-only level-4 row with a mouse below 286.5 px, **T1 (no sideways scroll) holds and T3 (count on one line) does not**: the count wraps, as today. T3 is kept for every figured row (the count hangs left on one line, up to 46.5 px, inside the 94.4 px limit) and for every count-only row at 286.5 px and wider.

**Not made by the fix, never read, and not changed here (for master and QA):** a count-only level-4 row with a mouse at a tree width below 263.4 px (240 to 263) has less room than its first word, "12.5", so that word overflows its room by up to 23.4 px today, and the same 240 px minimum has the 10-digit level-4 figure hanging up to 5.8 px past the 94.4 px limit (below T = 245.8; master's DL-820 (E)). Closing either needs a visible change (packing the count to the end, or a smaller count) or a higher mouse minimum, which is the delivery lead's to ask for. **I do not stop for them:** the fix makes neither worse, the mouse minimum does not have to move for F-2, and no design change is needed.

**Test values (the tests add a count-only row at level 3 and level 4 with a mouse at tree widths 240 and 286 px):** `scrollWidth - clientWidth` of the card is at most 1 for the level-3 row at 240 and 286, and for the level-4 row at 286 (room 46.6: two lines, "12.5" and "nos", 24 px in 46.6); the level-3 row at 240 is two lines (room 36.0); the level-4 row at 286 is two lines, and at 287 one line. The level-4 row at 240 is the pre-existing case above: the test **records** the overflow and asserts that it is at most 24 px and no larger than the same row without the fix (not at most 1); it is not a pass or fail of this PR.

### A5.18 C2 of DL-820: the line limit for the 28-character invented name in look M (a test value, not a design change)

The name is "Invented text for a deep row" (28 characters, about 174 px at 14 px, 149 px at 12 px; words at 12 px: Invented 46.3, text 20.0, for 15.3, a 7.2, deep 24.3, row 19.8, a space 3.1; the sum reproduces 149 within 1 px; the model is good to about 5 percent, so the widths are firm and the lines follow). Greedy wrapping; a word wider than the column is broken once. Name column in M: L3 = T - 238.0 and L4 = T - 257.4 (A5.7), T the tree width, touch:

| Tree width T | L3 name column | L3 lines | L4 name column | L4 lines (as broken) |
|---|---|---|---|---|
| 300 | 62.0 | 3 (Invented / text for a / deep row) | 42.6 | **5** (Invente / d text / for a / deep / row) |
| 320 (default) | 82.0 | 2 (Invented text / for a deep row) | 62.6 | 3 (Invented / text for a / deep row) |
| 360 | 122.0 | 2 | 102.6 | 2 |
| 400 | 162.0 | 1 or 2 | 142.6 | 2 (1 if the name is 5 percent narrower than the model) |

**The limit (T10, 28-character name, look M, SCR-05 and SCR-06 alike):** level 3 at most **3 lines at 300 px, at most 2 from 320 px**; level 4 at most **5 lines at 300 px, at most 3 at 320 px, at most 2 from 360 px**; no word broken more than once. SCR-07 (fixed 320 px; name column 124.0 and 104.6 at touch from 1024 px): at most 2 lines at both levels. **Look A, to complete the same T10:** at 360 px at most 3 lines at level 3 and 4 at level 4 (A5.8; the +2.0 px of A5.0 makes it 3 and 3 by the model, 4 is the limit); at 320 px at most 3 lines at level 3 and 5 at level 4 (A4.10 (1), 5 lines at 320 level 4).

**Two things stated plainly.** (1) **My A5.13 said "four lines at level 4" at 300 px. That was wrong: it is five** (Invente / d text / for a / deep / row), and the A5.13 sentence is corrected below (A5.20). The 5 lines are the same as the ruled allowance for look A at 320 px level 4, so the limit above is not looser than what was already accepted, but it is the narrowest case in the product. (2) **At 300 px level 4 the name column is 42.6 px, under A4.10's "at least 50 px".** That floor was set for 360, 320 and 1024 px with a finger at the default width; the tree widths 300 to 307 px (name column 42.6 to 49.6 px, A5.7) are below it, and the delivery lead chose 300 px with that table in front of the main session. The test for that corner is T10's lines, not 50 px. A 28-character name in 5 lines would meet master's Sev-3 test (4 or more lines) if QA read it; this is a test value for an invented name, and master grades any reading.

### A5.19 C4 of DL-820: the open (semibold) row at 300 px with touch, level 4

The open row (`aria-current`) is semibold. Its number is monospaced and keeps its 36.0 / 50.4 px; only the name widens. IBM Plex Sans SemiBold is about 3 to 6 percent wider than Regular (an estimate; no reading covered it). At 300 px, level 4, the name column is 42.6 px. "Invented text" regular: "Invente" 41.1 to 46.8 px, "Invent" about 34.7 to 40.4 px, and the rest "ed text" at most 41.1 px (DL-820 (D); the margin of 1.5 px is "Invente" at 41.1 against 42.6).

| Weight | First line | Second line | Lines |
|---|---|---|---|
| Regular | "Invente" (41.1 to 42.6 fits) or "Invent" | "d text" or "ed text" (at most 41.1) | 2 |
| Semibold (x 1.03 to 1.06) | "Invent" (35.7 to 42.8; at the top of the range it can be 0.2 px over 42.6) | "ed text": about 37.8 to 39.5 by the model, **at most 43.6 at the top of both ranges** | **2 by the model; 3 only if both ranges are at their top** |

The semibold "Invente" is 42.3 to 49.6 px, so it fits only at the very bottom of both ranges (the Regular minimum and the smallest widening at once); otherwise the break is after "Invent". **The row's lines: 2 ("Invent" / "ed text"), with 3 ("Invent" / "ed" / "text") as the worst case.** The margin is about 3 to 5 px by the model and -1.0 px at the extreme of the ranges, so **arithmetic cannot rule the 3-line case out; it is a reading's job.** The test asserts at most 2 lines on this row, as C4 says; if it reads 3, the PR stops and the reading comes to master before any change (this ruling adds no rule for it). It is not a design question: three lines of a 13-character name at 300 px, the narrowest width, in the one row that is open, would be the same class as the Sev-4 position of DL-820 (F), each word broken at most once.

### A5.20 Errata to this ruling (no rule changes)

1. **A5.6:** "differ by 1 px (the margin)" is wrong: **the 1 px between 6.4 and 7.4 px is the toolbar box's right border**, not its margin (master, DL-820 (F)). "Which the run did not report" is answered by the SCR-05 record's section 8a: at 360 px the box's border ends 1.0 px past the row, inside the probe's +1, a Pass. The text of A5.6 is corrected in place.
2. **A5.13:** "three lines at level 3, four at level 4" for the long invented name at 300 px should read "three lines at level 3, five at level 4" (A5.18). The text of A5.13 is corrected in place.
3. **A5.9, rule 1** is replaced in place by the selector of A5.17 (the block's other rules are unchanged); the byte figures of DL-820 (785 B raw, 284 B gzip -9 squeezed) grow by about 30 B raw, which is not measured and is CSS, not JavaScript.
4. **A5.17**, "closing either needs a visible change": wrong for the count-only row. A5.21 (a) closes it with two more selectors and no visible change where the count fits; those two selectors belong to the block of A5.9 (with the 190 B raw or so they add). Only the 10-digit figure (A5.21 (b)) needs the delivery lead.

### A5.21 DEF-227 (DL-821): the two mouse-range items of A5.17, ruled for the delivery lead's later question

Both are with a mouse (24 px arrow cell, 21 px step; room L3 = T - 204, L4 = T - 239.4), where look U is unchanged. Not covered by the fix, not made by it.

**(a) The count-only level-4 row at 240 to 263 px: closed by a rule, with no visible design change.** A count-only row is a count span alone in `[data-tree-fig]` (a flex container, `flex-wrap`, `col-span-2` of the row grid; `review-tree-row.tsx`). Rules 2 and 3 of A5.9 need a figure, so they do not reach it, and the way they work does apply: pack the line to the end and give the item `margin-right: auto`. Where the item fits, the free space goes into that margin and the item stays at the left, exactly as today; where it does not fit, there is no free space, the margin is 0, and the item overflows to the left, which is not scrollable overflow. Two selectors, added to the block of A5.9:

```css
[data-tree-fig]:not(:has(> [data-tree-figure])):has(> :only-child) { justify-content: flex-end; }
[data-tree-fig]:not(:has(> [data-tree-figure])) > :only-child { margin-right: auto; }
```

`:not(:has(> [data-tree-figure]))` keeps a figured row out (a figure alone is also an only child, and must not move left); `:only-child` keeps a count with a warning tag out (below). The count shrinks to its longest word, "12.5", about 24 px (master's figure, DL-820 (E); +/-5 percent is +/-1.2 px), and wraps at its space as it does today. The overflow goes left over the empty tile and number cells of the row's second line (the sub-line starts in the grid's third column), limit 80.0 at level 3 and 94.4 at level 4.

| Tree width T | L3 room | L3 count | L4 room | L4 count today | L4 count with the rule |
|---|---|---|---|---|---|
| 240 | 36.0 | 2 lines, fits | 0.6 | 23.4 over the right edge (scrolls) | 24 px wide, **hangs left 23.4** (limit 94.4, 71.0 to spare), 2 lines |
| 256 | 52.0 | 1 line, 4.9 spare | 16.6 | 7.4 over (the Narrow preset) | **hangs left 7.4**, 2 lines |
| 263 | 59.0 | 1 line | 23.6 | 0.4 over | **hangs left 0.4**, 2 lines |
| 263.4 and up | 59.4 | 1 line | 24.0 | fits (2 lines) | fits, same place as today |

Where the count fits (every level-3 cell, level 4 from 263.4 px, touch, look A, look M), nothing moves: the left edge, the height and the line count are the build's today, and T11 is asserted for it. Lines and height at 240 to 286 px at level 4 are today's (two lines, 32 px). The count and a warning tag with no figure (a warned assembly with a count; I found no state that draws it, since the warning belongs to rows that cost 0) have two children, match neither selector and keep today's look, including the overflow below 263.4 px. **Test values (a):** a count-only level-4 row with a mouse at 240, 256, 263 and 287 px: `scrollWidth - clientWidth` of the card at most 1; the count's right edge equals the room's right edge (+/-1) at 240 and 256; its left edge is at or right of the link's left edge (hang at most 94.4 and 71.0 to spare at 240); at 287 the count's left edge equals the room's left edge, as in the build without the rule; the level-3 row at 240 and 256 is unchanged from the build.

**(b) The 10-digit level-4 figure hanging up to 5.8 px past its limit below 245.8 px: no rule closes it without a visible change.** The figure (14 px, 100.8 px) already hangs by the rule of A5.9 (H); with a mouse its hang is 340.2 - T, so it is 100.2 px at 240 and 94.4 px at 245.8, and 84.2 px at 256, inside the limit. Nothing but a narrower or smaller figure, or a different place for it, can take 5.8 px off at 240 px, and each of those is a visible change (the figure at 12 px, or a smaller digit, or on a line of its own with the count moved: all against T4 and the type scale). What it does today: the figure's left edge is up to 5.8 px past the link's left edge, over the row's own empty arrow cell (24 px wide on a leaf row; a figured row is a leaf), so it stays inside the row, is not cut, does not overlap the guide line and does not scroll. The 94.4 px is the link's left edge, a limit I set in A4.10, not a collision. **I do not choose.** The options for ONE later question to the delivery lead, as facts:

| Option | What it is | Effect on (a) and (b) | What else it touches |
|---|---|---|---|
| **1. Mouse minimum 246 px** (248 px if the 0.2 px spare of 246 is thought too thin for a model good to 5 percent) | `TREE_WIDTH_MIN` for a mouse from 240 to 246 (or 248) | (b) closed from 246 px (hang 94.2, 0.2 spare; 92.2 at 248). (a) still needs the rule above for 246 to 263 px. | The Narrow preset (256) is **not** affected (256 is above both). The Home key, the handle's `aria-valuemin` and a stored 240 to 245 change for a mouse (shown as 246 or 248; the number kept is not rewritten, as for touch, A5.16). The 240 to 400 range of UX-AC-15.6 becomes 246 or 248 to 400. A constant changes value: no JavaScript bytes added. Tests: 239, 240, 245, 246 for a mouse in place of A5.15's 239, 240, 241. |
| **2. Mouse minimum 264 px** | the same constant, 264 | (a) and (b) both closed by the minimum alone (count fits from 263.4, figure hang 76.2 at 264); the rule of (a) is then not needed for a mouse, but harmless | The **Narrow preset is 256, below 264**: with a mouse it would show 264, as it shows 300 on touch (A5.16); Home gives 264. The range becomes 264 to 400 for a mouse, 300 to 400 for touch. Stored 240 to 263 are shown as 264. |
| **3. Accept at G8** | no change to the minimum | (a) is closed by the rule above (no scroll, the count hangs up to 23.4 px left). (b) stays: up to 5.8 px past the link's left edge into the empty arrow cell, nothing cut, nothing overlapped, nothing scrolled; the figure is 12 px or 14 px as drawn. | Nothing else. DEF-227 stays open for (b) with a stated limit, below 245.8 px with a mouse and the 10-digit figure only. |

In all three, touch is unchanged (300 to 400 px; A5.12). If option 2 were taken the rule of (a) can be left out of the PR; with options 1 and 3 it is in. The mouse minimum is the delivery lead's (it changes the resize feature, UX-AC-15.6).

### A5.22 The mouse minimum is 248 px (DL-822, 2026-12-17: option 1 of A5.21 (b) at its 248 px value)

With a mouse the tree's minimum is **248 px** (it was 240); the maximum stays 400, Narrow stays 256 (above 248, so the preset is unchanged), touch stays 300 (A5.12). With a mouse, Home and the handle's `aria-valuemin` are 248; a stored 240 to 247 is shown as 248 and is not rewritten (A5.16 (1) for touch, the same rule). Arithmetic at 248 px (A5.21): the 10-digit level-4 figure hangs 340.2 - 248 = **92.2 px**, 2.2 px inside the 94.4 px limit; at 256 px 84.2 px. A5.21 (a)'s two selectors are still needed from 248 to 263.4 px (the count-only level-4 room is T - 239.4: 8.6 px at 248, so the word "12.5" of about 24 px hangs left 15.4 px; 7.4 px at 256; 0.4 px at 263). Test values with a mouse: 247 shows 248, 248 shows 248, 249 shows 249 (A5.15's mouse rows 239, 240, 241 are replaced); with touch 299, 300, 301 as before. UX-AC-15.2, 15.3 and 15.4 (`rulings/parts-tree-vs-scr05-2026-11-24.md`) carry the number; ux-spec 0.71; the mock-up's `screens.js` returns 248 with a mouse. Where this ruling says "240 px with a mouse" in A5.12 to A5.16 it is superseded by this note; the history stands.

### A5.23 CI's measurement of the figure and of the room (run 50080736307, PR #1144 head `1ca9110a`, Linux Chromium, the project's fonts): the model re-based

**What was measured (relayed by master; I read the failing messages in the run's log, read only).** SCR-06, look A, with a finger, row 1.1.1.1 with the ten-digit figure `3,02,80,036.98` (10 digits, 3 commas, 1 point):

| | 360 px | 320 px |
|---|---|---|
| Figure width | 96.0 | 96.0 |
| Sub-line 1, border box (from x, to the row's end) | 94.0 (165.2 to 259.2) | 87.6 |
| Figure left edge, link left edge | 155.2, 72.2 | not read |
| Hang (sub-line's left edge less the figure's left edge) | **10.0** (ruling said 16.2) | **16.4** (ruling said 22.6) |

**Derivation.** (1) *The figure.* The model had 8.4 px a digit and 4.2 px a comma or point: 10 x 8.4 + 4 x 4.2 = 100.8. The measure is 96.0, 4.8 px (4.8 percent) less. One figure gives one equation for two unknowns; with the model's own ratio (a point is half a digit) **a digit is 8.0 px and a comma or point 4.0 px** (10 x 8.0 + 4 x 4.0 = 96.0), every figure at 14 px semibold being the model's width x 0.9524. If a comma or point were 3.5 to 4.2 px, a digit would be 8.2 to 8.04, and no figure of the product would move by more than 1 px, so the corrected widths are good to +/-1 px. At the 12 px of look M the widths are x 12/14. (2) *The room.* The sub-line's content is its border box less the 8 px right padding (`pr-s-2`): 94.0 - 8 = **86.0** at 360 and 87.6 - 8 = **79.6** at 320, against the model's 84.6 and 78.2: **+1.4 at both**. The figure's right edge is 251.2 (259.2 less the 8 px padding) and 251.2 - 96.0 = 155.2, so the hang is 165.2 - 155.2 = 10.0 and 86.0 - 96.0 reads the same. (3) *The link's left edge to the sub-line's left edge* is 165.2 - 72.2 = **93.0**, against the model's 94.4 (4 + 24 + 8 + number + 8, number 50.4): the same 1.4 px. The number `1.1.1.1` is the only part of that distance that is a font advance, so I take the number as **49.0 px, 7.0 px a character instead of 7.2** (monospaced; L1 7.0, L2 21.0, L3 35.0, L4 49.0). One measurement cannot prove it: if the 1.4 px is a constant of the row, levels 1 to 3 are 1.4 px larger than I give, not 0.6 to 1.0, and the tolerance of +/-2 covers either. The earlier reading's rooms at 360 px (34.6 px at level 4 in the build today) were measured under 7.2 px a character; the two cannot both be right in one environment, so the earlier values are kept as history and the CI's are used from here.

**The corrected model.** Link column L1 / L2 / L3 / L4 is unchanged (A5.8; CI reads 187.0 at 360: 259.2 - 72.2). Room = link column - 52 - number. Name column (SCR-05, SCR-06) = link column - 78 - number; (SCR-07) = link column - 52 - number. Hang limit (the link's left edge) = 44 + number. **The spare of a hanging figure to the link's left edge = link column - 8 - figure, which does not depend on the number**: at 360 it is 187.0 - 8 - 96.0 = 83.0, which CI reads (155.2 - 72.2). Figures at 14 px: short 44.0 (was 46.2), usual (9 digits) 84.0 (was 88.2), ten-digit 96.0 (was 100.8); at 12 px: 37.7, 72.0, 82.3 (were 39.6, 75.6, 86.4). The shapes are the model's: short 5 digits and a point, usual 9 digits and 3 marks, ten-digit 10 digits and 4 marks; only the ten-digit was measured. The count `12.5 nos` (47.1 px at 12 px, regular) **was not measured**; it may be off by a similar 5 percent (see the last paragraph).

**Room and name column (SCR-05 and SCR-06), +/-2 px; the old value in brackets where it changed.**

| Where, look | Room L3 / L4 | Name column L3 / L4 |
|---|---|---|
| 360, A | 100.0 (99.0) / **86.0** (84.6, CI) | 74.0 (73.0) / 60.0 (58.6) |
| 320, A | 93.6 (92.6) / **79.6** (78.2, CI) | 67.6 (66.6) / 53.6 (52.2) |
| 768, U | 489.0 (488.0) / 450.0 (448.6) | 463.0 (462.0) / 424.0 (422.6) |
| 1024 and 1366, mouse, tree 320, U | 117.0 (116.0) / 82.0 (80.6) | 91.0 (90.0) / 56.0 (54.6) |
| 1024 and 1366, touch, tree 320, M | 109.0 (108.0) / 90.0 (88.6) | 83.0 (82.0) / 64.0 (62.6) |
| touch, tree 300, M (A5.13) | 89.0 (88.0) / 70.0 (68.6) | 63.0 (62.0) / 44.0 (42.6) |
| mouse, tree T (A5.21) | T - 203.0 (T - 204) / T - 238.0 (T - 239.4) | T - 229.0 / none below T = 264 |

SCR-07 name column L3 / L4 (no icon; the room): 360 A 138.0 / 124.0 (137.0 / 122.6); 320 A 98.0 / 84.0 (97.0 / 82.6); 768 U 505.0 / 466.0; mouse 1024 and 1366 133.0 / 98.0; touch 1024 and 1366 **125.0 / 106.0** (124.0 / 104.6). SCR-07 has no figure. The Engineer's tree (SCR-05) has none either: its name columns are the SCR-06 column above, the toolbar slot is the link column (unchanged: 180.6 at 320 A, 171.0 at 300 M), so A5.6 stands.

**Hang of a figure, left of the room (+/-2 px; SCR-06; old value in brackets); the spare to the link's left edge is link column - 8 - figure.**

| Where, look | Short L3 / L4 | Usual (9 digits) L3 / L4 | Ten-digit L3 / L4 | Ten-digit spare to the link at L4 |
|---|---|---|---|---|
| 360, A | 0 / 0 | 0 / **0** (3.6) | **0** (1.8) / **10.0** (16.2, CI 10.0) | 83.0 |
| 320, A | 0 / 0 | 0 / **4.4** (10.0) | **2.4** (8.2) / **16.4** (22.6, CI 16.4) | 76.6 |
| 768, U | 0 / 0 | 0 / 0 | 0 / 0 | n/a |
| 1024 and 1366, mouse, tree 320, U | 0 / 0 | 0 / **2.0** (7.6) | 0 / **14.0** (20.2) | 79.0 |
| 1024 and 1366, touch, tree 320, M | 0 / 0 | 0 / 0 | 0 / 0 (spare to the room **7.7**, was 2.2) | n/a |
| touch, tree 300, M | 0 / 0 | 0 / **2.0** (7.0) | 0 (spare **6.7**, was 1.6) / **12.3** (17.8) | 80.7 |
| mouse, tree 248, U | 0 / 34.0 | 39.0 / 74.0 | 51.0 / **86.0** (92.2) | **7.0** (was 2.2) |
| mouse, tree 256, U | 0 / 26.0 | 31.0 / 66.0 | 43.0 / **78.0** (84.2) | 15.0 (was 10.2) |

The ten-digit figure's left edge is inside the link for every row and width of the table: its hang at level 4 is 334.0 - T with a mouse, so it reaches the link's left edge only at **T = 241.0** (A5.21 said 245.8), and DL-822's 248 px has **7.0 px** to spare, not 2.2. (A5.21 (a), count-only level-4 row, mouse: the count's word of about 24 px hangs left 22.0 at 240, **14.0 at 248**, 6.0 at 256 and 0 from 262.0; one line from T = 285.1 at level 4 and 250.1 at level 3, where it was 286.5 and 251.1. Test the level-4 row at 280 and 290 px, not at 286 and 287: at 286 it is now one line, 0.9 px to spare.) Look M and the count: count with the short figure on one line at L3 (12.2 spare, was 9.3), two lines at L4; with the usual or ten-digit figure two lines at both, so sub-line 1 never takes more than two lines. The count alone fits everywhere it did, with 1.4 px more at level 4.

**Names (lines).** Every name column above is 1.0 to 1.4 px wider, so no name takes more lines. **A5.19 (C4):** the open row at 300 px, level 4, now has a name column of 44.0 px against "ed text" at most 43.6 px at the top of both ranges: **2 lines even at the extreme** (0.4 px to spare; the 3-line case of A5.19 is gone by arithmetic). **A5.18:** the lines of the 28-character name are as tabled (level 4 at 300 px is still 5: "deep row", about 47.2 px, does not fit 44.0).

**Does any decision change? No.** Every decision in A4 and A5 (look A below 768, look M from 1024 with a finger, look U with a mouse, H, the 300 px and 248 px minimums, the selectors of A5.9, A5.17 and A5.21) stands as ruled. Every room, name column and spare I checked **grows**, and every hang **shrinks** (the table). **No term I can read gets worse:** T1 (no sideways scroll), T3 (the count on one line), T10 (name lines) and T11 (the unchanged look) hold with more margin, T9 (type size) is not touched, and no figure is cut or leaves the row, and DEF-227 (b) is better closed than ruled (7.0 px, not 2.2). What does get tighter is two **wrap decisions** that are not terms but are asserted as heights (A3, A4.7 T-8): (1) with a mouse at 1024 and 1366 px, a level-2 Part with the count and the ten-digit figure needs 47.1 + 12 + 96.0 = 155.1 px against a room of 152.0, so it still wraps (row 148 px) but by **3.1 px, where it was 8.5**; (2) in look A at 360 px, a level-3 row with the count and the short figure needs 103.1 px against 100.0, so it still wraps, by **3.1 px, where it was 6.3**. Both depend on the unmeasured count: if `12.5 nos` is 3.1 px (6.6 percent) narrower than 47.1, both rows fit on one line and are 12 px shorter, and the tests that assert 148 px and the wrapped height would fail. **Ask for one more number from the next CI run: the measured width of the count (`12.5 nos`) in a figured row, and of the level-2 room with a mouse (the model says 152.0).** Until then the test values for these two rows are "wrapped or one line, ruled by the measured count", not a fixed height.

**Corrected test values (replacing the hang and room cells of A5.8, A4.7 and A5.13 to A5.21 where they differ; +/-2 px).** The tables above. In the CI's own terms: A360 level 4 ten-digit hang 10.0, usual 0; A320 level 4 ten-digit 16.4, usual 4.4, level 3 ten-digit 2.4; mouse 1024 and 1366, level 4 usual 2.0 and ten-digit 14.0; M at 300 px, level 4, usual 2.0 and ten-digit 12.3; mouse at 248 px, level 4, ten-digit 86.0 and spare to the link 7.0 (zero at 241.0); the figure widths 44.0, 84.0 and 96.0 at 14 px and 37.7, 72.0 and 82.3 at 12 px; the number 7.0 px a character; the sub-line's content width is its border box less 8 px. The earlier readings' environment is not the CI's: where the two disagree the CI's value stands for the tests, which run there.

### A5.24 CI run 50088868849 (#1144, head `577d058d`): what it measured, judged against the terms (DL-818 T1 to T8, DL-819 T9 to T11, DL-821), and the fixed heights

**The guard, and how it is applied.** A value moves to a measurement only if the measurement still meets the terms themselves; "it matches the build" is not used anywhere below. The terms, as DL-818 (2) and DL-819 (5) state them: **T1** no sideways scroll; **T2** every figure and count inside its row's box, the figure's right edge where the ruling puts it (+/-2), and the figure's left edge right of the link's left edge (the hang limit); **T3** the count on one line; **T4** sub-line 1 at most two lines; **T5/T10** the name within its line count; **T6** row heights as the tables, +/-2, no wider tolerance; **T7** levels 1 and 2, and every level at 768 px, unchanged; **T9** no text under 12 px; **T11** the unchanged look keeps its heights and positions. **No term fails on any value below, so every change in this section is a ruling correction (mine) and not a code defect.** Two of the corrections are errors of mine in A5.23 (the 12 px figures; the 300 px hangs), said so in 5.

**1. What CI measured, and why it is not the model's number (the mechanism, a fit with no free parameter).** The figures of the fixture are 96.0 / 84.0 / 76.0 px at 14 px and 86.0 / 75.0 / 68.0 px at 12 px (10, 9 and 8 digits, with 4, 3 and 3 marks); the count is 47.0 px in every look. Every one of the six equals **a whole-pixel advance: at 14 px a digit 8 and a mark 4** (10 x 8 + 4 x 4 = 96; 9 x 8 + 3 x 4 = 84; 8 x 8 + 3 x 4 = 76), **at 12 px a digit 7 and a mark 4** (10 x 7 + 4 x 4 = 86; 9 x 7 + 3 x 4 = 75; 8 x 7 + 3 x 4 = 68), and the number's 7.0 px a character is the mono advance 7.2 rounded. The model had fractional advances (8.4 and 4.2; 7.2 and 3.6; 7.2), which give 100.8 / 88.2 / 79.8 and 86.4 / 75.6 / 68.4. So CI (Linux, whole-pixel advances) is a **set C**; the earlier readings and A5.2 to A5.22 are a **set W** (fractional advances). I do not know which one the product's users have, so **every decision is judged in both, and the tests, which run in CI, take set C**. A local run with fractional advances will read set W (figures up to 4.8 px wider, the number 0.2 px a character wider, the hang up to 6.2 px more than C's at 14 px). The 14 px short figure (5 digits and a point) is 44 in C and 46.2 in W, and was not measured; the 12 px one is 39 and 39.6.

**2. Each re-based value, with its term, its limit and its margin.** The hang limit is the link's left edge: 44 + number from the sub-line's left edge, **79.0 at level 3 and 93.0 at level 4 in C** (80.0 and 94.4 in W). The margin of a hang is the limit less the hang; of a figure that fits, the room less the figure.

| Value (set C, +/-2) | Term and limit | Margin (C) | Worst case, set W | Verdict |
|---|---|---|---|---|
| A360, level 4: ten-digit hang 10.0 (CI), usual 0 | T2, T1: left edge inside the link; leftward overflow is not scrollable | 83.0 (93.0) | hang 16.2: 78.2 | meets |
| A320, level 4: ten 16.4 (CI), usual 4.4; level 3: ten 2.4 | T2, T1 | 76.6, 88.6; 76.6 | 22.6: 71.8; 10.0; 8.2: 71.8 | meets |
| Mouse 1024 and 1366, tree 320, level 4: usual 2.0, ten 14.0 | T2, T1 | 91.0; 79.0 | 7.6; 20.2: 74.2 | meets |
| M 1024 and 1366, tree 320: no hang; ten-digit 86.0 in room 90.0 (level 4), 109.0 (level 3) | T2 (the figure fits) | spare 4.0; 23.0 | spare 2.2 (86.4 in 88.6) | meets |
| **M, tree 300, level 4: usual hang 5.0 (CI), ten-digit 16.0**; level 3 none (ten-digit 86.0 in 89.0) | T2, T1 | **88.0; 77.0**; spare 3.0 | 7.0: 87.4; 17.8: 76.6; spare 1.6 | meets |
| Mouse, tree 248, level 4: ten-digit hang 86.0 | DL-821 (b) / DL-822: left edge not past the link | 7.0 | hang 92.2: **2.2** | meets, thinnest case, still above 0 in both |
| Count 47.0 (+/-1) | T3: one line wherever it has the room | room less count: A320 L4 79.6: 32.6; M300 L4 70.0: 23.0; mouse L4 82.0: 35.0 | 47.1; 31.1 spare at A320 L4 | meets |
| Name columns (the tables of A5.23; levels 1 and 2 in section 4) | T5/T10, T7 | a wider column cannot add a line; L1 and L2 move 0.2 to 1.4 px against W, inside T7's +/-2 (0.6 to 1.8 px to spare) | W values are the old tables | meets |
| Count-only row with a mouse (DL-821 (a)): one line from T = 285.0 at level 4 and 250.0 at level 3 (+/-1); the word hangs left 22.0 at 240, 14.0 at 248, 6.0 at 256 | T3 where it fits, T1, T2 | tests at 280 and 290 are 5.0 from the threshold | 286.5 and 251.1 | meets |

**3. The 300 px touch case, said plainly.** The tree is 300, the link column at levels 3 and 4 is 176.0 and 171.0 (CI reads 196.0 and 191.0 at 320; the link follows the tree 1:1, so 20 px less), the number is 35.0 and 49.0, so **the room is 89.0 and 70.0** (derived from CI's measured 109.0 and 90.0 less 20). The 12 px figures are CI's 86.0 / 75.0 / 68.0. **The usual figure at level 4 hangs 75.0 - 70.0 = 5.0 px, which is what CI read. A 5.0 px hang stays within its hang limit of 93.0 px by 88.0 px (set W: 7.0 against 94.4, 87.4)**: the figure's left edge is 88.0 px right of the link's left edge, its right edge is at the status mark's edge, nothing is cut and nothing scrolls (a leftward overflow is not scrollable), and the sub-line is two lines (36.0 px, T4). **The ten-digit figure at level 4 hangs 16.0 px (limit margin 77.0)**; the 8-digit figure fits with 2.0 px to spare. At level 3 all three fit (ten-digit with 3.0 px, the usual with 14.0, the 8-digit with 21.0). **A5.13 and A5.23 gave 2.0 and 12.3 because I scaled the 12 px figures by 12/14 (72.0 and 82.3); CI's whole-pixel advances give 75.0 and 86.0. That is my error, not a code defect: no term fails.** The name column at 300 is 63.0 and 44.0 (T5 unchanged: "Invented text" two lines at level 4; A5.18 and A5.19 stand).

**4. Levels 1 and 2 (the cells QA asked for), +/-2; derived by the same formula that gives the measured level 3 and 4 rooms to 0.0 px in five contexts (A360 100.0, A320 93.6, M 109.0, mouse 117.0, 768 489.0), so A5.23's guess of a constant 1.4 px is refuted: the number cell's rounding is the whole of it.** Number 7.0 and 21.0 px; the old W value in brackets.

| Where, look | Room L1 / L2 | Name column L1 / L2 (SCR-05, SCR-06) | SCR-07 name column L1 / L2 |
|---|---|---|---|
| 360, A | 153.0 (152.8) / 114.0 (113.4) | 127.0 (126.8) / 88.0 (87.4) | 191.0 (190.8) / 152.0 (151.4) |
| 320, A | 146.6 (146.4) / 107.6 (107.0) | 120.6 (120.4) / 81.6 (81.0) | 151.0 / 112.0 |
| 768, U | 567.0 (566.8) / 528.0 (527.4) | 541.0 (540.8) / 502.0 (501.4) | 583.0 / 544.0 |
| 1024 and 1366, mouse, tree 320, U | 187.0 (186.8) / 152.0 (151.4) | 161.0 (160.8) / 126.0 (125.4) | 203.0 / 168.0 |
| 1024 and 1366, touch, tree 320, M | 167.0 (166.8) / 128.0 (127.4) | 141.0 (140.8) / 102.0 (101.4) | 183.0 / 144.0 |
| touch, tree 300, M | 147.0 / 108.0 | 121.0 / 82.0 | not resizable |

The level-1 and level-2 rooms are derived, not read: CI printed levels 3 and 4 only. **The next CI run should print them as well** (the level-2 room with a mouse decides TL-8's ten-digit wrap: the need is 47.0 + 12 + 96.0 = 155.0 against a derived 152.0, a margin of 3.0 in C and 8.5 in W; that row is master's, DL-825 (7), and is not re-based here).

**5. The fixed heights (DL-825 (6)).** One height per look and level for a row with a count and a figure, +/-2; the count is 47.0 +/-1; the gap is 12; so the need is 59.0 + the figure. T4 (at most two lines) and T6 (the tables of A1.5, A3.4 and A4.7 T-8, +/-2, no wider tolerance) are the terms; the values are the ones those tables already carry (the old list per look was 24 or 36, 24 or 44, 24 or 42).

| Where, look | Sub-line 1, count with a figure | Rows measured and their margin (need less room, C) |
|---|---|---|
| 360 and 320, A (levels 3 and 4) | **42.0** (two lines) | smallest: level 3, 76.0 figure, 135.0 against 100.0 at 360: **+35.0**; 320: +41.4 |
| 1024 and 1366, touch, tree 320, M | **36.0** (two lines, 16 + 4 + 16) | smallest: level 3, 68.0 figure, 127.0 against 109.0: **+18.0**; level 4: +37.0 |
| 1024 and 1366, mouse, tree 320, U | **44.0** (two lines: the 24 px line of a mouse and 20 more, A3) | smallest: level 3, 76.0 figure, 135.0 against 117.0: **+18.0**; level 4: +53.0 |
| 768, U, either pointer | **24.0** (one line) | largest need 155.0 against 450.0 and 489.0: spare **295.0** |
| A one-line row (the figure fits beside the count) in A, M, mouse | 24.0 | see case (2) |

In W the same decisions hold with the same sides and larger margins at the narrowest rows: M level 3, 68.4 figure, 127.5 against 108.0 (+19.5); mouse level 3, 79.8, 138.9 against 116.0 (+22.9); A360 level 3, 138.9 against 99.0 (+39.9). The heights themselves do not depend on the widths (they are line boxes), so they are the same in C and W. **The count width is 47.0 +/-1** (the pin that QA asked for; 47.1 was the model's). **The 1 px "either-way band" is moot once the heights are fixed:** the test asserts the height per look and level, and the smallest decision margin in the fixture is 18.0 px, so no fixture row has |need - room| under 2; a row that did would be a fixture defect to fix, not a band to allow. The check that computes wrap from the measured widths can stay as a cross-check, with no band.

**Case (2): look A, 360, level 3, with a short figure (not measured; the fixture's lowest is 76.0).** A 44 px figure needs 59.0 + 44.0 = 103.0 against 100.0: it wraps by **3.0 px in C** and by 6.3 in W (46.2: 105.3 against 99.0). Both wrap, but 3.0 px is inside what the count's +/-1 and a whole-pixel rounding can move, so **I rule it not tested, on purpose**: the height at that boundary is not asserted either way. What is ruled: the **two sides of it are**, each with a margin of at least 2: a figure of **39.0 px or less fits** at A360 level 3 (one line, 24.0; the edge is 41.0) and a figure of **47.0 px or more wraps** (42.0; 6.0 over); between 39 and 47 px is untested. To cover the fits side, **add one fixture row at level 3 with the figure `4.80` (3 digits and a point: 28.0 px at 14 px, 25.0 at 12 px)**: need 87.0 against 100.0 at A360 (+13.0 fits), 93.6 at A320 (+6.6), 109.0 in M with 84.0 (+25.0), 117.0 with a mouse (+30.0) and 450.0 or more at 768; its sub-line is 24.0 px in all five. It is not offered at level 4: at A360 level 4 the room is 86.0 against 87.0 and that row would sit 1.0 px from the edge.

**6. Not asked, and not mine to widen.** The cost-details link ("View cost details", QA 2.1): the term is T6, and the 148 px row of A3.4 carries it on two lines of 24 px. A bound with no upper cap is not a term; a value above two lines is a code defect, not a ruling to correct. The 4 px overhang of the cost link at 248 px is DEF-224 (DL-825 (5)) and is not ruled here.

### A5.25 DEF-226: a floor for the name column of the Engineer's tree (SCR-05) with a mouse, level 4. **NEEDS ONE QUESTION. I do not pick.**

**What CI measured** (run 50195800493, PR #1144 merged as `ec9fb15b`; the lines `[B name]`; set C, whole-pixel advances, A5.24). SCR-05, a mouse at 1024 px, the fixture names "Invented text" (1.1.1.1, 1.1.1.2, 1.1.1.4) and "Invented text for a deep row" (1.1.1.3):

| Tree width T | SCR-05 name column, level 4 | Lines, "Invented text" / long name | How it breaks |
|---|---|---|---|
| 248, 256, 264 | **0.0** | **12 / 23** | one letter a line ("I n v e n t e d ...") |
| 280 | 16.0 | 6 / 12 | two letters a line ("In ve nt ed te xt") |
| 292 | 28.0 | 4 / 8 | three letters ("Inv ent ed text", "dee p row") |
| 320 | 56.0 | 2 / 5 | "Invente / d text" |

The column is **T - 264** (mouse, level 4; my model of A5.24 gives it exactly: link column T - 137, less 78 and the 49.0 px number). At level 3 it is T - 229. SCR-06 (the Lead's tree) is 56.0 px at every width in the same run: 2 lines and 5 on 1.1.1.3. **That baseline stays; nothing below touches it.** The name span of the Engineer's link is `min-w-0 flex-1` in a flex row (`tree-row-face.tsx`), so below T = 264 it shrinks to 0 and `overflow-wrap: anywhere` puts one letter on a line.

**The target and its number.** No word broken more than once at any mouse width from 248 to 400 px, Narrow 256 included. From CI's break points: at 28 px "Inv" fits and "Inve" does not, and at 56 px "Invente" fits and "Invented" does not, so "Invented" is between 56 and about 62 px and "Inve" is a little over 28 px. A word breaks once if the rest after the longest prefix that fits is no wider than the column: "nted" is under 34 px (62 less 28), so a column of **34 px is enough by CI's own bounds; I set the floor F = 36 px** (2 px of margin, the same as the +/-2 of the tests). Every other word of the two names ("text", "for", "a", "deep", "row") is narrower than "Invented", so it breaks at most once too. **A floor of 36 is reached with no change to the row only from T = 300 at level 4 (T - 264 = 36) and T = 265 at level 3.** Below that the row is 16 to 52 px short at level 4 (the need at 248 is **36 + 16 = 52 px**).

**Why no CSS-only floor keeps the row as it is.** The row is: 4 padding, the kind tile 24, 8, the number 49 (level 4), 8, the name, 8, the status icon 18, 8 padding. At T = 248 the link is 111 px (T - 137) and the six fixed parts and gaps already take 127 of it, so the icon sits 8 px past the row today (CI: 8, 4 and 0 px past at 248, 252 and 256). Any width given to the name comes out of the icon's place, the indent (21 px a level with a mouse, 63 at level 4), the number or the minimum. A smaller step (the 5 px of look M) gives 48 px and an 12 px name, and reaches a column of 16 at 248, not 36; it is not enough and is not offered. So the target needs one of the two things the stop rule names, and the options are stated below.

**The options (each reaches the target; none is chosen here).**

| | **Option 1: the name drops to its own line** (the minimum stays 248, Narrow stays 256) | **Option 2: the mouse minimum becomes 300 px** (Narrow becomes 300, the same as touch, A5.12) | **Option 3: nothing; state a limit** |
|---|---|---|---|
| What gives way | A level-3 or level-4 row whose name column would be under 36 px takes **two lines**: the tile and the number on the first, the name and the status icon (which stays at the end of the name's line, inside the row) on the second. The count and the figure do not exist on SCR-05. The toolbar is a box under the link and does not move. Rows that have the room (levels 1 and 2 at every width, every row from T = 300 at level 4) do not change. | The range the person can choose: 300 to 400 with either pointer. Nothing in a row changes. A stored 248 to 299 is shown as 300 and not rewritten (A5.16). Home and `aria-valuemin` give 300 with a mouse. | Nothing changes. DEF-226 stays open for T under 300 at level 4 with a mouse. |
| Visible change beyond the name column | **Yes**: the row's shape and height at narrow widths (this is why it is a question) | **Yes**: the minimum (DL-822's 248) and the Narrow choice | none |
| Name column at 248, 256, 264, 280, 292, 320 (level 4) | wrapped: **73, 81, 89, 105, 117**; **56** at 320 (not wrapped) | **not reachable below 300**; at 300 it is 36, at 320 it is 56 | 0, 0, 0, 16, 28, 56 |
| "Invented text", lines | 2, 2, 1 or 2, 1, 1, 2 (assert at most 2) | 3 at 300 ("Inve / nted / text"), 2 at 320 | 12, 12, 12, 6, 4, 2 |
| Long name, lines | 3, 3, 3 or 2, 2, 2, 5 (assert at most 3, 3, 3, 2, 2, 5) | 6 at 300 ("Inve / nted / text / for a / deep / row"), 5 at 320 | 23, 23, 23, 12, 8, 5 |
| Each word broken at most once | yes, at every width | yes at 300 and above; the choice cannot go lower | **no** below 300 |
| Status icon past the row | **0** (it was 8 / 4 / 0 at 248 / 252 / 256): not worse | 0 (T is 300 or more) | 8 / 4 / 0 as today |
| JS bytes | **0 if it is CSS** (rules on `a[data-part-id]`, the Engineer's link only; `[data-sl-no] + span` for the name; `[data-completeness]` for the icon); see the hazard below | the constant `TREE_WIDTH_MIN` for a mouse changes value: **0 B**, but the clamp, the handle, Home and the Narrow preset change as for touch (A5.16) | 0 |

The line counts of option 1 are modelled (a name of 91 px at most, "Invented" 60, "text" 27, "for" 17, "a" 8, "deep" 34, "row" 26, a space 4; they reproduce CI's 5 lines at 56 px and 8 at 28 px), and "Invented text" is 81 to 87.4 px by the earlier reading: so the tests assert **at most** the counts above, not equal to them. Level 3 follows the same rule: option 1 wraps it below T = 265 (name width T - 154: 94, 102, 110 at 248, 256, 264), option 2 needs nothing more there.

**The rule the tests assert, for whichever option is chosen.** (1) **At most one break per word:** for each word of "Invented text" and "Invented text for a deep row", the word occupies at most two line boxes (read from the text's client rects, word by word; a word whole on a line is one). (2) The 13-letter name is at most the line counts above; the long name at most the counts above. (3) The name column, or in option 1 the name's own width, is **at least 36.0 px** (+/-2) at levels 3 and 4 at every width from 248 to 400 that the option offers. (4) SCR-06 stays at 56.0 px, 2 lines and 5 on 1.1.1.3 at every width, and the SCR-05 rows of look M (300 px), look A (360 and 320) and 768 are as in A5.24.

**The hazard of option 1 in CSS (for the developer).** `flex-wrap: wrap` on the link and `flex: 1 1 36px` on the name wraps the name when it cannot have 36 px. Between a link of 88 + N and 114 + N px (N the number's width) the name would stay on the first line and the icon, which comes after it in the order, would wrap **alone** to a second line: an orphan icon. The test must assert that the icon shares the name's last line, and the CSS must keep the two together (for example the icon taken out of the flow at the row's right end with room reserved for it). If that cannot be done in CSS, a markup change to `TreeRowFace` is needed, which the Lead's row also draws (`TreeRow` is in the measured `/estimates/[code]` first load, 37 B of room under RISK-060): then the bytes decide, and the question comes back.

**The terms (DL-818 T1 to T8, DL-819 T9 to T11), the guard of DL-826, for each option.**

| Term | Option 1 | Option 2 | Option 3 |
|---|---|---|---|
| T1 no sideways scroll; T2 inside the row | meets, better: the icon is 0 px past the row at 248 where it was 8; no leftward or rightward overflow | meets; unchanged for T of 300 or more | **fails today** at 248 to 256: the icon is up to 8 px past the row (CI: 8 text boxes over at 248) |
| T3, T4 count, sub-line | not on SCR-05 | same | same |
| T5 / T10 name lines | meets: at most 2 for the 13-letter name at every width; the long name at most 3 | the 13-letter name is 3 lines at 300 to 311 (it is 2 from 312): each word broken once, so Sev-4 by DL-820's rule; T10 itself is asserted for A and M, not the mouse | **fails** (12 and 23 lines) |
| T6 row heights | a wrapped row is about 60 (one line of name), 80 (two) or 100 px (three), each +/-4 (4 + 24 + 8 + 20 per line + 4); today 248 or 468 px at 248 | unchanged | unchanged (and absurd at 248 to 264) |
| T7 levels 1 and 2, 768, every other look | meets: levels 1 and 2 have 54 px or more at 248 and never wrap; phones (53.6 px at 320 A), touch (44 px at 300 M) and 768 are far above 36 | meets | meets |
| T9 type size | unchanged | unchanged | unchanged |
| T11 the unchanged look keeps heights and positions | **changes by design** for SCR-05 with a mouse below T = 300 (level 4) and 265 (level 3): the question asks the delivery lead for exactly this | meets | meets |
| T8 bytes | 0 B if CSS; see the hazard | 0 B | 0 B |

**Set W (fractional advances).** The name column (T - 264) is the same in both sets, since it depends on the number's mono width only (7.0 in C, 7.2 in W: 49.0 against 50.4 at level 4, so **W is 1.4 px narrower**: 34.6 px at T = 300). The floor of 36 and its +/-2 test margin cover that (34.6 is inside 36 - 2). The words are about 1 px wider in W ("Invented" up to 62 against 60), so a word that is on the edge of one break could need two in W. The tests (CI) take set C; this is the one place where the sets differ and it is recorded as a risk of the floor, not hidden.

**The question for the delivery lead (one):** with a mouse, the Engineer's parts tree can be made narrower than about 300 px, and a deep row's name then breaks into one-letter lines (12 lines at the narrowest, 248). Choose: **(1)** keep 248 as the minimum and let the name of a deep row drop to its own line (the row is taller, 60 to 100 px instead of 36, and only when the tree is narrower than about 300 px); **(2)** make the mouse minimum 300 px, as it is for a finger (so Narrow becomes 300 px); or **(3)** leave it and state the limit.

### A5.26 DEF-226, DEF-228: the wrapped row of the Engineer's tree (SCR-05) with a mouse. **Decided by the delivery lead on 18 Dec: A5.25 option 1, "Wrap the row".** This is the final form; it settles A5.25 and replaces its estimates where they differ (listed at the end).

**What the rule is, in one line.** With a mouse from 1024 px, the Engineer's row is a flex row that **wraps**: if the name cannot have **36 px** on the line of the tile and the number, the name and the status icon go together to a second line. There is no stored-width or breakpoint to write: the row decides for itself, from its own width and its own number. This was chosen over a container query on purpose, and for three reasons: (a) the break is per row and per number (a level-4 row with "1.1.1.3" and a level-2 row with "12.10" have different needs); (b) a query on `--tree-w` is not possible in CSS (a custom property cannot be a query's value) and a container query needs a container on each row or a measured offset (the card's 50 px, which I could not verify from the source); (c) the orphan-icon hazard of A5.25 is closed by the arithmetic below, not by a switch.

**1. The breakpoint (answer).** One rule, no breakpoint. The row wraps when the link is narrower than **114 px + the width of the number** (4 + 24 + 8 + number + 8 + the name's 62 + 8 padding, less nothing: the icon adds 0, see 2). With the fixture's numbers (7 px a character in C, 7.2 in W):

| Row | Number | Wraps when the link is under | Tree width T at which it does (mouse) |
|---|---|---|---|
| level 4 "1.1.1.3" | 49.0 | 163.0 | **under 300** (link = T - 137) |
| level 3 "1.1.1" | 35.0 | 149.0 | **under 265** (link = T - 116) |
| level 2 "1.1" | 21.0 | 135.0 | under 230: never at 248 or more (margin 18 px) |
| level 1 "1" | 7.0 | 121.0 | under 195: never (margin 53 px) |

So the answer is **per level, derived: level 4 below 300 px and level 3 below 265 px, and the same rule decides every other row** (a longer number such as "12.10" at level 2, 5 characters, wraps below 244, which is 4 px under the minimum, so it is at the edge at 248; a level-5 row, number "1.1.1.1.1" 63.0, wraps below 335). It is **CSS only, 0 B of JS**, in the unlayered block of `globals.css` (below). In W the number is 7.2 a character, so each limit is 1.4 px higher at level 4 (164.4, T under 301.4); that is only where the row switches, never a state the row can be caught half-way in (see 2).

**2. The wrapped form, exactly.**

```css
/* The Engineer's row with a mouse (A5.26, DEF-226, DEF-228). Unlayered, like the A5.9 block, so the utilities of the link cannot beat it. Keyed on the hooks the markup already has: nothing in TreeRowFace or TreeNode changes. */
@media (width >= 1024px) and (pointer: fine) {
  a[data-part-id] { flex-wrap: wrap; row-gap: var(--s-1); }
  a[data-part-id] > [data-sl-no] + span { flex: 1 1 62px; padding-right: 26px; }
  a[data-part-id] > [data-completeness] { margin-left: -26px; }
  /* Calculate named a missing input in this part: the triangle (16 px) follows the status icon, so the same two rules with its room added (8 + 16). */
  a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; }
  a[data-part-id]:has(> svg:not([data-completeness])) > [data-completeness] { margin-left: -50px; }
}
```

- **Line 1:** the kind tile (24 px) and the number, from the link's left padding (4 px), centred on the line. Nothing else. The link's own padding (4 / 8) and gaps (8 between items) are the Engineer's row as it is today; the one new value is the **row gap of 4 px** (`--s-1`) between line 1 and line 2.
- **Line 2:** the name, from the **same left edge as the tile (no indent: an indent could not be applied to the wrapped state alone, because the name is the same element on line 1 when the row does not wrap)**, running to the link's right padding, with the status icon at its right end, **inside the row**. The name wraps on its own at the word (`overflow-wrap: anywhere`, as now), one to three lines for the fixture's names; the status icon is centred on the name's box, as now.
- **The icon never sits alone: guaranteed by arithmetic, not by a switch.** The name has `padding-right: 26px` (the icon's 18 px and the 8 px gap) and the icon has `margin-left: -26px`. The icon's outer size in the line is then `8 (gap) + 18 - 26 = 0`: **it adds nothing to the width of the line**, so if the name has fitted on a line the icon fits on the same line (the line is the sum of its items and the icon adds zero; it cannot be the item that overflows, and a flex line breaks only at an item that overflows). It paints at the name's right end, inside the padding the name reserves for it, **exactly where it is today** (right edge on the link's inner right edge). The triangle row is the same with 8 + 16 more: the status icon's margin takes it to -50 and the triangle follows at its own place; the two add `-24` and `+24`, so a running sum of the line never exceeds the name's. There is **no width at which the row is half wrapped**: the two states are "tile, number and name on one line" (name column at least 36) and "tile and number, then the name and icon" and nothing between them. **The markup is not touched: no STOP; `TreeRowFace`, which the Lead's row also draws, does not change.**
- **Why 62:** `flex-basis` is the name's border box (the link is border-box): 62 = 36 for the text + 26 for the icon. So the name column on line 1 is **never under 36 px** (+/-2 in the test), in C and in W, because it is a basis and not an advance.
- **Heights (modelled, 14 px on a 22 px line; "to be fixed from CI" on the first run, the DL-825 (6) pattern, +/-2):** a wrapped link is `4 + 24 + 4 + 22 n + 4 = 36 + 22 n`: **58 px for a one-line name, 80 for two, 102 for three** (the 36 px minimum is never reached by a wrapped row). A row that does not wrap is `8 + max(24, 22 n)` but not under 36: **36 for one line, 52 for two, 74 for three, 118 for five**. The toolbar slot under the link (40 px, `--tree-slot-h`) is the same; the row is the link plus the slot.

**3. Line counts and the name column on SCR-05, a mouse at 1024 px, as maximums (the developer asserts "at most"; the "expected" is the model).** Name width is the column on the unwrapped line, `T - 264` at level 4 and `T - 229` at level 3 (the CI figures: 0, 0, 0, 16, 28, 56 at level 4), and on the second line of a wrapped row `T - 175` at level 4 and `T - 154` at level 3. Words at 14 px: "Invented" 54 to 62, "text" 20 to 27, "Invented text" 81 to 87.4.

| T | Level 4: form, name width | "Invented text" | long name | Level 3: form, name width | "Invented text" | long name |
|---|---|---|---|---|---|---|
| 248 | wrapped, 73 | at most 2 (exp. 2) | at most 3 (exp. 3) | wrapped, 94 | at most 2 (exp. 1) | at most 3 (exp. 3) |
| 256 | wrapped, 81 | at most 2 (exp. 1 or 2) | at most 3 (exp. 3) | wrapped, 102 | at most 2 (exp. 1) | at most 3 (exp. 2) |
| 264 | wrapped, 89 | at most 2 (exp. 1) | at most 3 (exp. 3) | wrapped, 110 | at most 2 (exp. 1) | at most 3 (exp. 2) |
| 280 | wrapped, 105 | at most 2 (exp. 1) | at most 3 (exp. 2) | not wrapped, 51 | at most 3 (exp. 2) | at most 7 (exp. 5) |
| 292 | wrapped, 117 | at most 2 (exp. 1) | at most 3 (exp. 2) | not wrapped, 63 | at most 3 (exp. 2) | at most 5 (exp. 4) |
| 320 | **not wrapped, 56 (CI)** | **at most 2 (CI: 2)** | **at most 5 (CI: 5)** | not wrapped, 91 | at most 2 (exp. 1) | at most 3 (exp. 3) |

The level-4 row wraps from 248 up to **299** and the level-3 row up to **264**; 300 (level 4) is 36 px, "Inve / nted / text", 3 lines. **The rules the test asserts, at every mouse width from 248 to 400 and at levels 3 and 4:** (1) **no word occupies more than two line boxes** (the text's client rects, word by word; whole is one, broken once is two); (2) the name's width on its line is **at least 36 +/-2** (36.0 on the unwrapped line is the limit, 73 or more on the second line of a wrapped row); (3) the counts above, as maximums; (4) when the row is wrapped the name's top is at or below the tile's bottom, and **the status icon's box is inside the name's vertical span** (so it is never on a line of its own) and **inside the link's right edge**; (5) row heights per 2, to be fixed from CI. The unchanged SCR-06 baseline holds beside it: **56.0 px name column at every width, 2 lines, 5 on 1.1.1.3** (the Lead's link carries no `data-part-id`, so no rule above reaches it).

**4. Non-regression and the terms (DL-826: each judged against its term, with the limit and the margin).**

| Term | Result | Limit and margin |
|---|---|---|
| T1 no sideways scroll | meets | the icon's box is inside the link at level 4, 248 to 400 (see 5); the new rules add no width (the icon adds 0) |
| T2 inside the row | meets; the SCR-05 row has no count or figure | the icon's right edge on the link's inner edge, where it is now |
| T3, T4 count, sub-line | not on SCR-05 | n/a |
| T5 / T10 name lines | meets, as maximums in 3 | 13-letter name at most 2 in the wrapped rows and at 320; in A and M (not reached by the media query) as A5.24 |
| T6 row heights | changes by design for the mouse below the limits in 1 | modelled in 2, to be fixed from CI, +/-2 |
| T7 levels 1 and 2, 768, every other look | **meets** | levels 1 and 2 (fixture numbers) wrap below T = 195 and 230: 53 and 18 px under the minimum 248 |
| T8 bytes | meets | **0 B of JS** (CSS only, about 0.5 KB before compression); `/estimates/[code]` stays 196,963 B (37 B of room, RISK-060) |
| T9 type size | meets | the rule changes no size; the name stays 14 px (12 px in look M only, by A5.9, which is not in this media query) |
| T11 unchanged look keeps its heights and positions | **changes by design, for SCR-05 with a mouse at 1024 px and wider only** (the delivery lead's decision of 18 Dec); every other look is byte-for-byte as it was | the media query is `(width >= 1024px) and (pointer: fine)`, the `fine-wide` rule; touch (look M, 300 floor), phones (look A) and 768 to 1023 px are outside it |

Not touched, tests unchanged: **SCR-06** (the Lead's tree: 56.0 px, 2 lines, 5 on 1.1.1.3) and **SCR-07**, whose links have no `data-part-id`; **touch** (look M, floor 300), **phones** (look A) and **768** (the media query does not match; at 768 to 1023 px with a mouse the link is 551 px or more). The mouse minimum **248** and Narrow **256** do not change. **Set W:** the floor and the "at most one break per word" hold in both sets, because 36 is a flex basis and not an advance (the 1.4 px risk A5.25 recorded is gone). A word breaks once at 36 as long as what is left after the longest prefix that fits is 36 or less: "Inve" is over 28 and "Invented" is at most 62 (W), so the rest is at most 34, a margin of 2.

**5. DEF-228 (the icon's overhang).** **The exception can be removed, not renamed, for the rows the tests use (levels 1 to 4).** At level 4 the first line holds the tile and the number only (4 + 24 + 8 + 49 = 85 px, plus 8 of padding: 93) and the link is 111 px at 248, so the icon is **0 px past the row at every width from 248 to 400** (CI measured 8 / 4 / 0 at 248 / 252 / 256, the width the old line was too short by). The test for "text boxes wider than their box" can assert zero at all widths with no icon exception. **A limit to record (not new, not worsened, no fixture reaches it):** from level 5 the tile and the number alone are wider than the link below T = 265 at level 5 and 14 px more for each level below that (the number is `shrink-0`); the row spills sideways there today, with more spill than after this change. It is a Sev-4 on a depth the fixtures do not draw; it is noted for G8, and the minimum of 248 is not changed by it.

**What this replaces in A5.25.** (a) The "NEEDS ONE QUESTION" is answered: option 1. (b) The wrapped-row heights are 58 / 80 / 102 px, not about 60 / 80 / 100: the line is 22 px, not 20, and the row gap is 4 px. (c) A5.25's hazard (a lone icon) is closed by the zero-width icon in 2; no markup change, no STOP. (d) The 1.4 px set W risk is gone. (e) A5.25 spoke of levels 3 and 4; the rule is the same for every level of the Engineer's tree with a mouse, which is a visible change at level 5 and deeper only below 335 px (level 5), the same row shape, and is **flagged for the delivery lead's word if levels 5 and deeper should keep one line**: it is not a choice the CSS can avoid without a rule per level.

### A5.27 DEF-226: the triangle variant of the wrapped row at level 5 and deeper (CI run 50227297774, `estimate-tree-deep-rows.spec.ts:435`). **Decided by the delivery lead on 18 Dec: option (a), fix before merge.** CSS only; no markup change; no STOP.

**What failed.** SCR-05, a mouse at 1024 px, tree width T = 248: the level-5 row 1.1.1.4.1 after a blocked Calculate (the status icon and the triangle). The triangle was on a line of its own (link 120 px: two name lines and the triangle's line), and the name's box ended 16 px past the row (519 against 503; the nav and every ancestor `li` read client 198, scroll 214). The same row was clean at 264, 280, 300 and 320, the level-3 and level-4 triangle rows were clean at every width, and no plain row failed. Both symptoms have one cause.

**(i) The cause, from the CSS and the numbers.**

The link at level L and tree width T (mouse) is `T - 53 - 21 L` wide (level 5, T = 248: 90; this reproduces CI's 111 for level 4 and 132 for level 3 at 248). Its content width is **W = link - 12** (4 px left padding, 8 right): 78 at level 5, 248. The items of a triangle row, with A5.26's rules, are: tile 24, number N (7 px a character: 63 at level 5), the name with `flex: 1 1 86px` and `padding-right: 50px` (36 of text and the 50 that the status icon and the triangle need: 8 + 18 + 8 + 16), the status icon with `margin-left: -50px` (outer size 8 + 18 - 50 = **-24**) and the triangle (8 + 16 = **+24**). Chromium puts an item on the current line when the running sum plus the item's outer size is at most W; the first item of a line always goes on it, even if it is wider.

On the name's line (level 5, 248) the running sum is: name **86** (alone on its line, wider than W = 78: allowed as the first item), icon 86 - 24 = **62** (at most 78: stays), triangle 62 + 24 = **86** (over 78: **goes to a new line**). The -24 lets the icon in under W, and the +24 takes back exactly what the -24 gave. So the triangle is alone on a fourth line, and the stated guarantee of A5.26 section 2 and DL-831 (1) ("once the name fits, the icon and the triangle fit; the line never grows past the name's") holds only when the name's own 86 px is at most W. **That condition is my omission**: A5.26 argued from "the name has fitted" and did not check that 86 can be wider than the line.

The name's line then holds the name and the icon, with a hypothetical sum of 62 against 78. The free space is **16**, and `flex-grow: 1` gives all of it to the name: 86 + 16 = **102**, and the text column is 102 - 50 = **52** (CI: 102/52). That is why the name is 52 px and not the 28 px the line can honestly give (78 - 50). The icon, with its negative margin, is painted at the name's right edge less 42, which is x0 + 60 to x0 + 78, exactly at the content edge, so the icon looks right; but the name's box ends 102 - 78 = 24 px past the content edge, 24 - 8 = **16 px past the link's edge**, which is the overrun and the 214 - 198 = 16 of scroll. The height of 120 is reproduced: padding 8, tile line 24, number line 16 (63 + 8 + 24 = 95 is over 78, so the number is on its own line), name 2 x 22 = 44, triangle line 16, three row gaps of 4: 8 + 24 + 16 + 44 + 16 + 12 = 120. The plain row at 248 is 100 by the same sum (no triangle line, two gaps): the CI reading of 100.

**Where it can happen.** The name's basis (86) must be wider than W: W < 86, link < 98, **T < 151 + 21 L**. That is level 3 below 214, level 4 below 235, level 5 **below 256**, and deeper levels at larger T. The smallest W at T = 248 is 120 (level 3), 99 (level 4) and 78 (level 5): so within the range, only **level 5, T = 248 to 255**, and every deeper level. (I did not use the two x positions in the report, 1609 to 1653 and 1657 to 1673: I cannot tie them to the link's left edge. The heights, the 102 box, the 16 px and the 214 and 198 are what the model reproduces.)

**(ii) The change.** One declaration, added to the triangle variant's name rule only:

```css
/* before */ a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; }
/* after  */ a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; max-width: 100%; }
```

Nothing else changes: not the plain rules, not the icon's `margin-left: -50px`, not the markup, not the media query. The comment on the triangle rules in `globals.css` gets one sentence after its last: *The name is never wider than the row (`max-width: 100%`), so a row narrower than the 86 px basis keeps the status icon and the triangle on the name's line and the name inside the row.* 0 B of JavaScript. `max-width: 100%` of a flex item resolves against the link's content box (the link is a flex container of definite width, so W), and the name is `border-box` (the base style), so the cap is on the name's whole box, its 50 px of padding included.

**Why it works.** A flex item's hypothetical main size is its basis clamped by its min and max. With the cap the name's is **min(86, W)**, never more than W. The sums on the name's line are then min(86, W), minus 24 at the icon, plus 24 at the triangle: **never above W**, so no item can be pushed to a new line. The comparison Chromium makes is "over W", so a sum of exactly W is a fit; the 256 cell of level 5 (W = 86) and the cells at 248 are where the test checks this. If CI shows the triangle alone there, the declaration is wrong and comes back to me: the fallback would be `max-width: calc(100% - 1px)` (a 1 px slack, with the name 1 px short in that state), and I do not rule it unmeasured. With a sum of exactly W and nothing to grow into, the name shrinks to W (its `min-w-0` and the padding of 50 allow it down to 50), so its box is **W, inside the row**, and the icon at R - 42 and the triangle at R - 16, R the content edge, are where they were designed to be. There is no free space for the name to take beyond W, so the 16 px overrun cannot arise.

By case, for levels 3, 4 and 5 and every T from 248 to 400:
- **W at least 86** (every level-3 and level-4 row, and level 5 from T = 256): the cap is not reached (min(86, W) = 86), so line breaking and sizes are **identical to A5.26**, which is the arithmetic of DL-831 (1), and the name takes W on its own line or W - 40 - N on a shared one. Nothing in these rows moves.
- **W below 86** (level 5, T = 248 to 255): the cap holds; the name's box is W (78 at 248), the icon and the triangle stay on its line, and the number is on its own line above it (N + 32 > W), so the tile and the number are not beside the name. Nothing overflows: the largest items are the number, 63, and the name box, W, and 63 is under W = 78 at 248.

So at levels 3 to 5 and T = 248 to 400 there is **no width at which the icon or the triangle is alone, the name's box is past the row, or anything scrolls sideways**. The only rows the change touches are those with W below 86; no level-3 or level-4 row at any T from 248 to 400 moves by a pixel.

**(iii) Level 6 and deeper, by arithmetic** (levels go to 10: FR-118; N = 14 L - 7 for single-digit numbers; W = T - 65 - 21 L). The thresholds, in T, at which each term is first met:

| Level | The number alone fits (N at most W) | No scroll (N at most W + 8) | Triangle row: icon and triangle with the name, name inside (W at least 50) | Triangle row: name column 36 (W at least 86) | Plain row: name column 36 (W at least 62) |
|---|---|---|---|---|---|
| 5 | 233 | 225 | 220 | 256 | 232 |
| 6 | **268** | **260** | 241 | 277 | 253 |
| 7 | **303** | **295** | 262 | 298 | 274 |
| 8 | **338** | **330** | 283 | 319 | 295 |
| 9 | **373** | **365** | 304 | 340 | 316 |
| 10 | **408** | **400** | 325 | 361 | 337 |

- **Level 5 is clean at every T from 248**, plain and triangle (no scroll from 225; the icon and the triangle are with the name from 220). This corrects DL-831 (c): the "tile and number overflow below a 265 px tree" is not a limit at level 5, because the number goes to its own line (63 against W = 78 at 248) and the row is as wide as the tree. The limit starts at level 6.
- **Level 6 to 10, the one thing out of reach: the number alone is wider than the row.** The number is `shrink-0` mono text and has no break, so below the "No scroll" thresholds above (level 6 below 260, 7 below 295, 8 below 330, 9 below 365, 10 below 400) it ends past the link by N - W - 8: 12 px at level 6 and T = 248, 47 at level 7, and the tree scrolls sideways. Nothing in the triangle rule reaches it; reaching it needs the number to shrink or break, which is a visible change to the plain rows. **Known limit, Sev-4**, the same as DL-831 (c) but at level 6 and deeper, not level 5. It is not new (the row was wider before A5.26) and not made worse; no fixture draws a row below level 5; it joins decision 5 of `g8-readiness-decisions.md` in place of the level-5 entry.
- **Wherever the number does fit, the fix holds at depth**: in every case of the table the "No scroll" threshold is above the "icon and triangle with the name" threshold (level 6: 260 against 241; level 10: 400 against 325), so the cap's own floor of 50 is never the limit. The plain row's icon could in the same way be set alone below W = 62 (modelled, not measured: the name's basis 62 is wider than W and the icon's outer size of 0 still does not fit on a line already over W). That happens at level 6 below T = 253, level 7 below 274, level 8 below 295, level 9 below 316 and level 10 below 337, every time **inside** the zone where the number already overflows, so a one-line cap on the plain rule would not make any deep row clean. **I have not added it: "plain rows are unchanged" is a term.**
- **The name column below 36 px at depth** (the two right-hand columns): the name takes everything the line has (W - 50, or W - 26 for a plain row) and a word may break twice. **Known limit, Sev-4.** At level 5 it is **the triangle row at T = 248 to 255** only: the name column is T - 220, that is **28 px at 248 (4 lines: "Inv / ent / ed / text", "Invented" broken twice)**, 32 at 252 and 35 at 255. It cannot be reached by CSS: the line is 78 px, the icon and the triangle need 50 of it, and 36 of text needs 86. Reaching it needs the icon or the triangle to leave the name's line (a visible change) or a wider row (the mouse minimum). It is the one place where DL-831 (b) ("the 13-character name takes at most 2 lines at level 5") is not met, and only for a level-5 Part that Calculate named; the plain level-5 row is 52 px and 2 lines at 248.
- A corollary for **level 2** (the Part under a Main Assembly), which A5.26 section 1 ruled "never wraps at 248 or more" for the plain row: with the triangle the limit is 126 + 21 = 147 against W = T - 107, so **it wraps below T = 254** (the name on a second line, one line of text, link 58). That is the triangle variant's wrapping and so within the terms; level 1 (133 against T - 86) never wraps. No fixture draws a blank Part at level 2.

**(iv) The expected states of the triangle rows** (SCR-05, a mouse at 1024 px; the fixture's three blank Parts 1.1.6 (level 3, N = 35), 1.1.1.5 (level 4, N = 49) and 1.1.1.4.1 (level 5, N = 63), name "Invented text", set C). The wrap rule is **wrapped when W is under 126 + N**: level 3 under T = 289, level 4 under 324, level 5 under 359 (A5.26's 265, 300 and 335 plus the 24 px of the icon and the triangle). The wrapped name box is W; the unwrapped box is W - 40 - N; the column is the box less 50. Heights: wrapped, 36 + 22 n (the number on the tile's line), or **56 + 22 n** when the number has its own line (level 5 below T = 265: 95 against W); unwrapped, 8 + 22 n and not under 36. Source: **M** = read in CI run 50227297774 (the box, the column and the lines) or 50219340003 (the formula); **m** = modelled from the figures of M and to be fixed from CI at +/-2 on the first run (DL-825 (6)).

| T | Level 3: state, box / column, lines, link | Level 4: state, box / column, lines, link | Level 5: state, box / column, lines, link |
|---|---|---|---|
| 248 | wrapped, 120 / 70, 2, **80** (M) | wrapped, 99 / 49, 2, **80** (M) | wrapped, number on its own line, **78 / 28, 4, 144** (m; this is the row that failed: 102 / 52, 2, 120 before) |
| 256 | wrapped, 128 / 78, 2, 80 (m) | wrapped, 107 / 57, 2, 80 (m) | wrapped, number on its own line, **86 / 36, 3 ("Inve / nted / text"), 122** (m) |
| 264 | wrapped, 136 / 86, 1, 58 (box, column, lines M; height m) | wrapped, 115 / 65, 2, 80 (M; height m) | wrapped, number on its own line, 94 / 44, 2, **100** (M) |
| 280 | wrapped, 152 / 102, 1, 58 (M; height m) | wrapped, 131 / 81, 2, 80 (M; height m) | wrapped, 110 / 60, 2, 80 (M; height m) |
| 300 | **one line**, 97 / 47, 2, 52 (M; height m) | wrapped, 151 / 101, 1, 58 (M; height m) | wrapped, 130 / 80, 2, 80 (M; height m) |
| 320 | one line, 117 / 67, 2, 52 (M; height m) | wrapped, 171 / 121, 1, 58 (M; height m) | wrapped, 150 / 100, 1, 58 (M; height m) |
| 400 (added) | one line, 197 / 147, 1, 36 (m) | one line, 162 / 112, 1, 36 (m) | one line, 127 / 77, 2, 52 (m) |

Only the **248 and 256 cells of level 5 are new** (the two with W below 86 or at 86); every other cell is the layout A5.26 already gave and CI already read, unchanged by this fix. 256 at level 5 is W = 86 exactly: with the cap it is a fit by design and not by luck. At 252 the model gives 82 / 32 and 3 or 4 lines; it is not asserted. The one-line and two-line split at "Invented text" is between 81 and 86 px (2 lines at 81, 1 at 86 in CI); the nearest cells are level 4 at 280 (81, 2 lines) and level 3 at 264 (86, 1 line), both M. **Set W** (7.2 px a character) changes no state or count in the table; the nearest margin is level 5 at 264 (the number line by 1 px in C, 2.8 in W).

**(v) What the developer asserts** (test-first: the triangle test at `estimate-tree-deep-rows.spec.ts:435` is changed before the CSS; it must fail at 248 on the level-5 row for the two reasons above, and pass after the declaration is added). The widths are 248, 256, 264, 280, 300, 320 and 400. For every triangle row of levels 3, 4 and 5:
1. **Never alone**: the status icon and the triangle are inside the name's vertical span (as now) **and their vertical centres are within 2 px of each other**, with the triangle's left edge at or after the icon's right edge (so the triangle is on the icon's line, the name's last line).
2. **The name is inside the row, by its box and not only its text**: the name's box right edge is at most the link's right edge less 8 px, +1, and its left edge is at least the link's left edge plus 4 px, -1. (`RowFace` needs `link.left`, `name.left` and `name.right`; it is a reading.)
3. **No sideways scroll, no exception**: page and body 0, the nav and every ancestor `li` at most 1, and `treeBoxProblems` empty (`overflowFailures` as it is).
4. **The state is strict, not printed**: wrapped, or one line, as in the table (the rule is W under 126 + N, so level 3 under 289, level 4 under 324, level 5 under 359; none of the seven widths is at an edge); the number is on its own line exactly for level 5 at 248, 256 and 264.
5. **Box, column, lines and link height as the table**: the box and the column +/-2, the line count **equal** (not at most) and the link +/-2. The **m** cells are fixed from the first CI run (the developer prints them, as the DL-825 (6) pattern does, and puts the measured value in, if it is within 2 px of the table, or reports the difference to the ux-expert if it is not).
6. **The name column is at least min(36, W - 50) - 2**, with W the link's width less 12: so 36 (34 with the margin) wherever the line has it, and the whole of the line otherwise. **The one-break rule (no word in more than two line boxes) holds for every row but one**: level 5 at 248, where the column is 28 and the test asserts the value, 4 lines "Inv / ent / ed / text". That row is a known limit (Sev-4, (iii)), asserted as a value, not skipped.
7. **Unchanged, and must stay green with no edit**: the plain-row test (`ENGINEER_WIDTHS`), the plain level-5 test (100 / 100 / 80 / 58 / 58 high, at most 2 lines), the SCR-06 baseline (56 px, 2 lines, 5 on 1.1.1.3), and every touch, phone and 768 px test. The change is in a selector that only a link holding a triangle matches.

**Terms (DL-829 to DL-831, as the delivery lead's of 18 Dec).** The icon and the triangle never alone: met, by (ii). The name inside the row: met. No sideways scroll at levels 3 to 5, 248 to 400: met; at levels 6 to 10 the number alone remains (iii). CSS only and no visible change beyond the triangle variant's wrapping: met (one `max-width`; a row changes only where W is under 86: level 5 at 248 to 255). 0 B of JavaScript (RISK-060 unaffected). Plain rows, SCR-06, SCR-07, touch, phones and 768 px: not reached. **The two things the delivery lead should know**: (1) the level-5 triangle row at 248 to 255 px shows its name in 3 or 4 short lines (28 px at 248), the one place the floor of 36 px is not reached; (2) rows deeper than level 5 can still be wider than a narrow tree because of their number.

**Corrections to A5.26 and DL-831 (no rule changes).** (a) A5.26 section 2, "no width at which the row is half wrapped", and DL-831 (1), "at every width": true only where the name's basis is at most W; with the cap it is true for every row whose number fits. (b) A5.26 section 1, "levels 1 and 2 never wrap at 248 or wider", is for the plain row; the triangle row at level 2 wraps below 254. (c) DL-831 (c), the level-5 tile-and-number overflow below 265, is not a limit at level 5; it is at levels 6 to 10 (table in (iii)). (d) A5.26 (e) and DL-831 (b), "a level-5 row wraps below 335", is for the plain row; the triangle row wraps below 359.

**Issues for other roles.** developer: the one declaration, the comment sentence and the test as in (v); the CSS is in the fix PR (`fix/AQP-653-scr05-wrap`, not merged). master: DL-831 (1) and (c) need the corrections above in the next record; the level-6-to-10 known limit replaces the level-5 one on decision 5 of `g8-readiness-decisions.md`. qa-engineer: the level-5 triangle at 248 to 255 and the deep rows at level 6 and below are limits, not defects, unless the delivery lead says otherwise. I did not open a browser; every figure here is arithmetic from the CSS and from the CI figures quoted.

### Left for other roles and later runs

1. **The route of A5.14** (JS constant or a CSS floor) and how it keeps the controls of A5.16 true within RISK-060's 197,000 B: solution-architect, with the developer. Whichever route is taken, A5.16 still binds: the handle's attributes, the Home key and the Narrow choice must give 300 on touch. The handle and its menu load lazily (`tree-resize-slots.tsx`), the clamp in `use-tree-width.ts` does not; where the pointer is read is the architect's to place. That is a byte question, not a design option.
2. The conformance read of the three trees at 320, 360, 768, 1024 and 1366 px after the fix (ux-expert, after the developer's PR).
3. **DL-819 (9):** done in the same run as this completion: the mock-up (`screens.css`, `screens.js`) and `ux-spec.md` 0.70. See the ux-spec's change log row for 0.70.


---

## Amendment 5, continued (2026-12-18; appended after "Left for other roles and later runs")

### A5.28 F-1 and F-1d: the wrapped row of the Engineer's tree (SCR-05) on phones and with a finger, flagged and plain. **Decided by the delivery lead: "Fix before G8" (DL-838). F-1d added by master's grade (DL-838 (4), Sev-3). CSS only; no markup change; no STOP.**

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-18 |
| Asked by | The coordinator, relaying DL-838: extend A5.26 and A5.27 to the phone and touch looks (A and M) for the flagged rows at levels 4 and 5, with the terms of the mouse fix; then, by DL-838 (4), the plain level-5 row with a finger (F-1d) in the same Amendment |
| Terms (DL-838 (2), each asserted strictly) | every word in at most two line boxes; name column at least **34 px** (36 +/-2); the status icon and the triangle on the name's line, never alone; no overflow, clip or sideways scroll |
| Not done | **No browser, no build, no measurement.** Arithmetic from the CSS and markup at master `cc89d87b` (`git show`), and from the N-prime readings (`nprime-recheck-2026-12-18.md` F-1a to F-1d). Values marked **r** reproduce a reading of that report exactly; **m** is modelled, to be fixed from CI on the first run at +/-2 (the DL-825 (6) pattern) |
| Changes | One CSS block (the media query of A5.26 is widened). SCR-06, SCR-07, the mouse rows from 1024 px, and 768 to 1023 px are not reached |

#### A5.28.1 The ruling in one line

**Widen the media query of the A5.26 / A5.27 block from `(width >= 1024px) and (pointer: fine)` to `(width < 768px), (width >= 1024px)`. The five rules inside it do not change by one character.** The row then wraps by the same law on every look: *if the name cannot have 36 px on the tile-and-number line, the name and the status icon (and the triangle) go together to a second line.* The icon adds 0 to the line and the triangle's -24 / +24 pair is capped by `max-width: 100%`, so neither mark can be alone and the name's box cannot pass the row (A5.26 section 2, A5.27 (ii)). The block, as it must read after the change:

```css
/* The Engineer's row WRAPS on every look but 768 to 1023 px (A5.26, A5.27, A5.28): mouse and touch from 1024 px, and phones below 768 px. ... */
@media (width < 768px), (width >= 1024px) {
  a[data-part-id] { flex-wrap: wrap; row-gap: var(--s-1); }
  a[data-part-id] > [data-sl-no] + span { flex: 1 1 62px; padding-right: 26px; }
  a[data-part-id] > [data-completeness] { margin-left: -26px; }
  a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; max-width: 100%; }
  a[data-part-id]:has(> svg:not([data-completeness])) > [data-completeness] { margin-left: -50px; }
}
```

**Why 768 to 1023 px is left out:** the link there is 526 px or more at level 5 (A5.8), so no row can wrap; adding the rules would change nothing and would put a zero-width trick on a look that has no need of it (T11). **Why one block and not a second one:** the arithmetic is identical (a link's width and a number's width are the only inputs), so one rule and one set of hooks means one thing to test. 0 B of JavaScript (RISK-060 unaffected; Stage 11b counts JavaScript only). The rule needs the `:has()` the mouse block already uses.

#### A5.28.2 The inputs per look (the model, checked against the readings)

Content width of the link = **link - 12** (4 px left, 8 px right padding); call it W. Items on the first line: tile 24, gap 8, number N, gap 8, then the name. Number N = characters x 7.0 px (set C, CI; A5.23) or x 7.2 px (set W, this machine's font set; A5.24): level 3 "1.1.6" = 35.0 / 36.0, level 4 "1.1.1.5" = 49.0 / 50.4, level 5 "1.1.1.4.1" = 63.0 / 64.8.

| Look | Link column at level 3 / 4 / 5 | Where it comes from |
|---|---|---|
| **A, 320 phone** (drawer 88vw, flat from level 3) | **180.6** at every level from 2 | A5.4, A5.8 |
| **A, 360 phone** (drawer 288) | **187.0** at every level from 2 | A5.4, A5.8 |
| **M, 1024 and 1366 with a finger**, tree T (300 to 400) | **T - 124 / T - 129 / T - 134**; level 6 and deeper **T - 134 - 4 x (L - 5)** (see A5.28.7) | A5.3, A5.8 (T = 320: 196 / 191 / 186) |
| 768 to 1023 px, either pointer (look U) | 576 / 551 / 526 at 768 | A5.8: far above any limit; **not reached** |

The model reproduces **every** reading of F-1 to 0.1 px, which is why the numbers below are used as rulings and not as guesses: flagged level 4 at 320: 180.6 - 102 - 50.4 = **28.2, 4 lines, link 96 (r)**; at 360 level 5: **20.2, 6 lines, 140 (r)**; level 5 at 320: **13.8, 8 lines, 184 (r)**; M, T = 300: level 4 **18.6, 5 lines, 88 (r)**, level 5 **0.0 (the model gives -0.8), 12 lines, 200 (r)**; T = 320, level 5: **19.2, 5 lines (r)**; plain level 5 at T = 300: **23.2, 4 lines (r)**. (102 = the 78 of a plain row, which is 12 of padding, the tile 24, the status icon 18 and three gaps of 8, plus 24 for the triangle and its gap.)

**The wrap law, exactly.** Flagged row: wrapped **iff W < 126 + N**, i.e. link < 138 + N. Plain row: wrapped **iff W < 102 + N**, i.e. link < 114 + N. A sum of exactly W is a fit (A5.27). Unwrapped, the name column is `W - 90 - N` (flagged) or `W - 66 - N` (plain), which is at least 36 by the law; wrapped, the box is W and the column is **W - 50** (flagged) or **W - 26** (plain), at least 84 px at every cell below. So the **name column is at least 36 wherever the row is unwrapped and at least 84 where it is wrapped**: the floor of 34 holds by construction, in both font sets, at every level to 10, with no exception (the DEF-229 corner, W under 86, cannot be reached with a finger or on a phone: the smallest W there is 134).

#### A5.28.3 Flagged rows (blocked Calculate: status icon and triangle), levels 3 to 5

Set C unless a bracket says set W. "Edge" = the margin to the wrap law (W less 126 + N); a state within 5 px of the law is **not asserted** (either state meets every term); the terms are. Heights: unwrapped `8 + max(24, lh x n)` and not under 44 (the finger's `--control-h`); wrapped `36 + lh x n` (4 + 24 + 4 + lh x n + 4), +20 when the number takes a line of its own. Name line height `lh` = **22** on phones (14 px) and **16** with a finger (12 px, look M from level 3). Lines are "Invented text" (13 characters), modelled with the glyph advances of C2 of the re-check. **Asserted as equal to the table (DL-843 C1: "equal, not at most"), except at the five edge cells, where "at most" follows from term 4 (A5.28.11).**

| Look | Level | State (edge) | Name box / **column** | Lines | Link height | Was (r) |
|---|---|---|---|---|---|---|
| **320 phone** (W 168.6) | 3 | one line (+7.6; W +6.6) | 93.6 / **43.6** (W 42.6) | 2 (W 3); one split | 52 (W 74) | same: not changed |
| | 4 | **wrapped** (-6.4; W -7.8) | 168.6 / **118.6** | **1** | **58** | 28.2 col, 4 lines, 96 |
| | 5 | **wrapped** (-20.4) | 168.6 / **118.6** | **1** | **58** | 13.8, 8 lines, 184 |
| **360 phone** (W 175) | 3 | one line (+14) | 100 / **50** | 2; one split | 52 | same: not changed |
| | 4 | **EDGE** (C 0.0: fits; W -1.4: wraps) | C unwrapped 36.0 box 86 / W wrapped **125** | C 3 (one split) / W **1** | C 74 / W 58: assert at most 76 | 34.6, 3 lines, 74 |
| | 5 | **wrapped** (-14.0; W -15.8) | 175 / **125** | **1** | **58** | 20.2, 6 lines, 140 |
| **M, T = 300** (links 176 / 171 / 166) | 3 | **EDGE** (+3; W +2): one line col 39 (W 38), 2 lines, 44; or wrapped col 114, 1 line, 52 | | at most 2 | 44 to 52 | 38.0, 2 lines, 44 |
| | 4 | **wrapped** (-16.0; W -17.4) | 159 / **109** | **1** | **52** | 18.6, 5 lines, 88 |
| | 5 | **wrapped** (-35.0; W -36.8) | 154 / **104** | **1** | **52** | 0.0, 12 lines, 200 |
| **M, T = 310** (off-edge, recommended) | 3 / 4 / 5 | one line (+13) / **wrapped** (-6.0; W -7.4) / **wrapped** (-25) | **99** col 49 / 169 col 119 / 164 col 114 (level 3: box 99, **corrected by DL-843 C3**; the first print gave W, 174) | 2 / 1 / 1 | 44 / 52 / 52 | |
| **M, T = 320** (default; links 196 / 191 / 186) | 3 | one line (+23) | **109** / **59** (W 58) (box 109, **corrected by DL-843 C3**; the first print gave W, 184) | 2; no split | 44 | same: not changed |
| | 4 | **EDGE** (+4; W +2.6): one line col 40 (W 38.6), 2 lines, 44; or wrapped col 129, 1 line, 52 | | at most 2 | 44 to 52 | 38.6, 2 lines, 44 |
| | 5 | **wrapped** (-15.0; W -16.8) | 174 / **124** | **1** | **52** | 19.2, 5 lines, 88 |
| **M, T = 330** (off-edge, recommended) | 3 / 4 / 5 | one line (+33) / one line (+14) / **wrapped** (-5.0; W -6.8) | **119** col **69** / **100** col 50 / 184 col 134 (levels 3 and 4: **added by DL-843 C3**; the first print had no boxes) | 2 / 2 / 1 | 44 / 44 / 52 | |
| **M, T = 360** (236 / 231 / 226) | 3 / 4 / 5 | one line (+63 / +44 / +25) | cols **99 / 80 / 61** (W 98 / 78.6 / 59.2) | 1 / 1 / 2 | 44 | same: not changed |
| **M, T = 400** (276 / 271 / 266) | 3 / 4 / 5 | one line (+103 / +84 / +65) | cols **139 / 120 / 101** | 1 / 1 / 1 | 44 | same: not changed |

(M, T = 360 and 400 are rows nothing wraps at; they are listed so the test can assert that a row **does not** wrap where it need not, which is the "no needless change" half of T11.) The number never takes a line of its own at levels 3 to 5 in any of these looks: tile + gap + number is at most 24 + 8 + 63 = 95 against a W of 154 or more.

The two touch edges (T = 300 level 3 and T = 320 level 4) and the 360 phone's level 4 are where the law falls within 3 to 4 px of the test widths. They are **kept as test widths on purpose** (300 is the floor and 320 the default, where the delivery lead looks), with the state not asserted and every term asserted; T = 310 and T = 330 are the two added widths where each level is decided with at least 5 px to spare.

#### A5.28.4 Plain (unflagged) rows: which change, exactly (F-1d; DL-838 (4); this replaces "plain rows must not change")

The plain rule is A5.26's: it wraps a row only where the name would have **under 36 px** on the first line, so **a plain row changes if and only if it fails the floor today**, and no other. By level and look (set C; W in brackets):

| Row | Changes? | Evidence |
|---|---|---|
| **Levels 1 and 2**, every look | **No** | wrap needs link under 114 + N = 121 or 135: the smallest link is 181 (level 2, finger, T = 300) |
| **Level 3**, every look | **No** | needs link under 149 against 176 (T = 300, the narrowest): margin 27 |
| **Level 4**, every look | **No** | needs link under 163 (W 164.4) against 171 (finger, T = 300; margin 8, W 6.6), 180.6 (320 phone) and 187 (360 phone) |
| **Level 5, phones** (320, 360) | **No** | needs link under 177 (W 178.8): 180.6 at 320 (**edge 3.6, W 1.8: state not asserted, the row stays one line**), 187 at 360 (margin 10) |
| **Level 5, finger, T = 300 to about 310** | **YES: wraps** | T = 300: link 166 against 177: wrapped, **box 154, column 128 (was 25; W 23.2, 4 lines, "Invented" split twice)**, 1 line, **link 52 (was 56, W 72)**. Law: T under **311** (W 312.8). T = 320 and up: not wrapped, unchanged (320: column 45, W 43.2, 2 lines, one split, 44: r) |
| **Level 6 and deeper**, phones (320, 360) | **YES: wraps** | level 6 at 320: column 25.6 (W 23.4); at 360: 32.0 (W 29.8): both under the floor today; wrapped column **142.6 / 149.0, 1 line, 58** |
| **Level 6 and deeper**, finger | **YES where the column is under 36** | thresholds in A5.28.7 |

**Exactly what changes for a plain row, visibly:** the row becomes two lines (tile and number, then the name), 52 px (finger, one name line) or 58 px (phone) instead of a column of one to twelve letters per line. Nothing else: the icon stays on the right end of the name's line, inside the row, the type and the colours are untouched, and no plain row of level 1 to 4 or of level 5 outside the two ranges above moves by a pixel. This is the wrap the delivery lead chose for the mouse (DL-830) and the same two states (A5.26 section 2); it is not a different visible change, so the STOP rule does not trigger.

Plain level 5 at T = 300 and 310, and the 360 phone's level 4 flagged row, are the only cells within a pixel or two of the law: the plain T = 310 level-5 cell is **-1 (C) / -2.8 (W)**: both wrapped, but a 1 px edge: **state not asserted** at T = 310 (use 300 and 320).

#### A5.28.5 Arithmetic headlines (so the tests are not guesses)

- **Flagged, phones:** the 28.2 px column of level 4 at 320 (4 lines) becomes a **118.6 px column, 1 line, 58 px**; level 5's 13.8 px (8 lines, 184) the same 118.6 px, 1 line, 58. At 360, level 4 is the edge (36.0 or 125); level 5's 20.2 px (6 lines, 140) becomes **125 px, 1 line, 58**.
- **Flagged, finger:** level 4 at T = 300: 18.6 px (5 lines, 88) becomes **109 px, 1 line, 52**; level 5: 0.0 px (12 lines, 200) becomes **104 px, 1 line, 52**; at 320: level 5's 19.2 px (5 lines, 88) becomes **124 px, 1 line, 52**; level 4 at 320 is an edge row whose two states both meet the terms (40 px, 2 lines, one split, 44; or 129 px, 1 line, 52).
- **Plain, finger:** level 5 at T = 300: 23.2 px, 4 lines, 72 (W) becomes **128 px, 1 line, 52**.
- Every cell of the three tables meets: column at least 34 (the smallest is 36.0 unwrapped or 104 wrapped), each word split at most once ("Invented" 56.6 in W; a 36 px column leaves a rest of at most 34: A5.26), both marks on the name's line, nothing past the link.

#### A5.28.6 The terms, one by one (DL-826 guard)

| Term | Result | Limit and margin |
|---|---|---|
| Each word in at most two line boxes | **meets everywhere** | unwrapped column at least 36 (flex basis, not an advance: sets C and W); wrapped column at least 84 |
| Column at least 34 (36 +/-2) | **meets** | smallest unwrapped 36.0, smallest wrapped 84 (flagged, level 10, T = 300) |
| Icon and triangle on the name's line, never alone | **meets** | the cap `max-width: 100%` (A5.27) holds because W is at least 86 in every look (smallest 134 with a finger at level 10, 168.6 on a phone); with W above the basis the running sums never pass W (A5.27 (ii)) |
| No overflow, clip or sideways scroll | **meets for every number that fits** | the number alone fits W on a phone to level 10 (136.8 against 168.6); with a finger to level 9 at T = 300 (122.4 against 138) and level 10 to within 2.8 px in set W (136.8 against 134: inside the link's 8 px padding, no scroll; set C fits). A part number of two digits is the known class of DEF-229 (ii) and is **less** likely here than on the mouse (the room is larger) |
| Plain rows, levels 1 to 4, SCR-06, SCR-07, mouse from 1024 px, 768 to 1023 px | **not touched** | see A5.28.4; the Lead's row and SCR-07's carry no `data-part-id` |
| T6 heights | **change by design** for the rows named in A5.28.3 and A5.28.4 only | modelled, fixed from CI at +/-2 |
| T8 bytes | **0 B of JavaScript** | CSS only, about 0.2 KB; `/estimates/[code]` stays 196,963 B |
| T9 type size | unchanged | no size is set: 12 px (finger, level 3 and deeper) and 14 px (phone) stay |
| STOP rule (DL-830 (3), DL-832 (2), DL-838 (3)) | **does not trigger** | no case needs markup; no visible change beyond the wrapping (the wrap is the delivery lead's choice for the mouse) |

#### A5.28.7 Level 6 and deeper (modelled from the source; not measured)

**A source reading I must record first.** `parts-tree-list.tsx:63` sets `LAST_INDENTED_LEVEL = 5`: the list of a row at level 5 or deeper carries no indent class. So **a row at level 6 and deeper starts where level 5 starts** on every look but look M, where the M rule `[data-part-row] [data-part-row] > ul { margin-left: var(--s-1) }` still adds 4 px a level (no line, no padding: 4 px, not 5). The link is therefore: **phones: 180.6 / 187.0 at every level**; **finger: T - 134 - 4 x (L - 5)**; **mouse from 1024 px: T - 158 at every level from 5**.

| Level | N (C / W) | Finger, flagged wraps below T (C / W) | Finger, plain wraps below T | Number on its own line below T (finger) |
|---|---|---|---|---|
| 5 | 63.0 / 64.8 | 335 / 336.8 | 311 / 312.8 | never |
| 6 | 77.0 / 79.2 | 353 / 355.2 | 329 / 331.2 | never |
| 7 | 91.0 / 93.6 | 371 / 373.6 | 347 / 349.6 | never |
| 8 | 105.0 / 108.0 | 389 / 392 | 365 / 368 | never |
| 9 | 119.0 / 122.4 | 407 / 410.4 | 383 / 386.4 | 313 / 316.4 |
| 10 | 133.0 / 136.8 | always (to 400) | always | 331 / 334.8 |

- **Phones, levels 6 to 10: every flagged row and every plain row wraps** (flagged from level 4 at 320, plain from level 6), column **118.6 / 125.0** (flagged) or **142.6 / 149.0** (plain), 1 line, link 58, level 10 at 320 within 0.2 px of the number taking its own line (W) or not (C): either is clean. **No scroll**: the number is at most 136.8 against W of 168.6 or 175.
- **Finger, levels 6 to 10:** every row is clean wherever the number fits W (it does to level 9 at T = 300 and to level 10 within the link's 8 px padding, W; C fits). Wrapped columns: flagged at least **84** (level 10, T = 300) and plain at least **108**, link **52**, or **72** where the number takes its own line (levels 9 and 10 at T under 313 / 331). **This is the whole range of the product's levels (FR-118: down to 10): no known limit on a phone or with a finger from this change**, except a part number of two digits (the DEF-229 (ii) class, which on these looks needs a number of about 20 characters to pass W + 8).
- **Mouse, levels 6 to 10 (for master; not changed by this ruling):** see the erratum below.

#### A5.28.8 Erratum to A5.27 (iii) for the mouse (from the same source reading; no rule changes)

A5.27 (iii) assumed a 21 px step at every level to level 10 (W = T - 65 - 21 L). With `LAST_INDENTED_LEVEL = 5` the step stops at level 5, so on the mouse **W = T - 170 at every level from 5 to 10** and the numbers of the table there are too high. Corrected (modelled, not measured), "no scroll" needs N at most W + 8: **level 6 is clean at every tree width from 248** (79.2 against 78 + 8; set C 77 fits outright), **level 7 from T = 253 (C) / 256 (W)**, level 8 from 267 / 270, level 9 from 281 / 285, level 10 from 295 / 299 (A5.27 gave 260, 295, 330, 365, 400). The spill at T = 248 is **5 to 8 px at level 7, 19 to 22 at level 8, 33 to 36 at level 9 and 47 to 51 at level 10** (A5.27: 47 at level 7). The flagged level-6-and-deeper rows have **the level-5 name column**, T - 220 at 248 to 255 (the DEF-229 (i) corner) and at least 36 from 256: DL-833 (4)'s "level 6 at T = 260 to 276, level 7 at 295 to 297" Sev-3 cells **do not exist**. Master to re-grade the decision-5 entry; the Sev-4 number-overflow limit stays for levels 7 to 10, in a much smaller range. I have not asked for any change to a mouse test.

#### A5.28.9 What the developer asserts (test-first; the failing tests come first)

Looks: **320 x 640 and 360 x 800 (touch)**; **1024 x 768 and 1366 x 768 with a finger** at stored tree widths **300, 310, 320, 330, 360, 400** (the existing touch contexts of `estimate-tree-width-touch.spec.ts`; wait until the tree column has the stored width and assert that rows were found, DEF-231). Fixture rows: the blank Parts 1.1.6 (level 3), 1.1.1.5 (level 4) and 1.1.1.4.1 (level 5), "Invented text", flagged by a blocked Calculate, and the same rows plain; the existing deep-rows fixture with one level-6 plain row if the developer adds it.

1. **Never alone** (as A5.27 (v) 1): the status icon and the triangle are inside the name's vertical span, their vertical centres within 2 px, the triangle's left edge at or after the icon's right edge; for a plain wrapped row, the icon inside the name's vertical span.
2. **The name is inside the row by its box** (A5.27 (v) 2): name box right edge at most the link's right edge less 8, +1; left edge at least the link's left plus 4, -1.
3. **No sideways scroll, no exception:** page and body 0; the nav and every ancestor `li` at most 1; `treeBoxProblems` empty.
4. **Name column at least 34 and no word in more than two line boxes** at every cell above, flagged and plain, **no named exception** (DEF-229's exception stays the mouse's alone).
5. **State and values as the tables** (A5.28.3, A5.28.4): wrapped or one line; box and column +/-2; line count **equal** to the table at every asserted cell (flagged and plain rows; **DL-843 C1, replacing "at most"**); link height +/-2, the **m** values fixed from the first CI run. **Not asserted:** the state of the **five** edge cells (360 phone level 4 flagged; finger T = 300 level 3 and T = 320 level 4 flagged; phone 320 level 5 plain; finger T = 310 level 5 plain); at those only terms 1 to 4 and the height caps of A5.28.11 are asserted (**DL-843 C4**; this replaces the single "76 / 54" of the first print, and corrects "three" to five).
6. **Plain rows unchanged, asserted by value:** levels 1 to 4 at every look above, level 5 at 360 and at 320 phone and at finger T = 320 and up, at the heights and columns they read today (A5.8, A5.23 re-based). F-1d's cell (level 5, T = 300) is asserted as **wrapped, column 128 +/-2 (W: the same), 1 line, link 52 +/-2**.
7. **Unchanged, green with no edit:** the mouse tests of A5.26 and A5.27 (including the DEF-229 exception at 248), SCR-06 baseline (with DEF-231's wait), SCR-07, 768 px and 768 to 1023 px, and the plain level-5 mouse test.
8. **Hazard to read in the first CI run, not a rule:** the arrow cell (44 px, `items-start`) sits at the top of a wrapped row; a wrapped row is 52 to 72 px high, so the arrow and the tile line are on the first line together, as on the mouse. If CI shows the arrow centred on the whole row, it comes back to me.

#### A5.28.10 Issues for other roles

- **master:** (1) confirm A5.28 before code (DL-838 (3), the DL-826 guard); the terms table is A5.28.6. (2) A5.28.8 corrects the mouse's level-6-to-10 numbers behind DL-833 (4) and the decision-5 entry. (3) DL-831 (c) and A5.27 (iii) now read "levels 7 to 10, smaller range".
- **developer:** one change to the media query of the A5.26 / A5.27 block in `src/app/globals.css`, the comment updated to say "mouse and touch from 1024 px, and below 768 px", and the tests of A5.28.9 first; no `.tsx`.
- **qa-engineer:** F-1a to F-1d are closed by this rule; F-1e is a sheet correction (below).
- **ux-expert (me), after the PR:** the measured read of the three looks, including the edge cells.
- **Hand-check sheet** (`docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md`, not edited): add "a blocked-Calculate Part, level 4 and 5, on a 320 and a 360 phone and with a finger at 300 to 330: name on its own line under the tile and number, mark on the name's line, no letter-per-line"; replace L-7's "at most two lines" with "at most three lines at 292 and below, or no word split twice and a column of 34 or more" (F-1e).

#### A5.28.11 Errata and conditions of DL-843 (C1, C3, C4; 2026-12-18; docs only; no rule changes)

Master confirmed A5.28 with conditions C1 to C6 (DL-843). The ones that change this ruling's text are below; the table of A5.28.3 and item 5 of A5.28.9 are corrected **in place**, and each correction is marked "DL-843". **C2, C5 and C6 are the developer's and stand as master wrote them** (C2: every unchanged cell is taken from the print of the test-first run on `cc89d87b` and asserted after the change at +/-1 px for box, column and link height, with an equal line count; C5: the comment above the block states the new reach; C6: each touch case polls until the tree column equals the stored width, each phone case waits until the drawer is open, and each case asserts that the fixture rows it reads were found, flagged and plain).

**C1, line counts are equal.** At every asserted cell of A5.28.3 and A5.28.4 the line count is **equal** to the table, not "at most" (DL-838 (2): each term asserted strictly; A5.27 (v) 5). "At most" stays only at the five edge cells, where the state is not asserted and "at most 3" follows from term 4 (column at least 34, no word in more than two line boxes).

**C3, errata to the table (the first print gave W, the link's content width, where the cell is headed "Name box").** An unwrapped flagged row's box is the column plus the 50 px of the mark's zone, that is **W - 40 - N**; a wrapped row's box is W (those cells were right). The four cells:

| Cell | Box | Column | Lines | Link height |
|---|---|---|---|---|
| T = 310, level 3 | **99** (was printed 174) | 49 | 2 | 44 |
| T = 320, level 3 | **109** (was printed 184) | 59 | 2 | 44 |
| T = 330, level 3 | **119** (no box was printed) | **69** | 2 | 44 |
| T = 330, level 4 | **100** (no box was printed) | 50 | 2 | 44 |

Check (set C): T = 310, W = 174 and N = 35.0, column 174 - 90 - 35 = 49, box 99; T = 320, W = 184, column 59, box 109; T = 330, level 3, W = 194, column 69, box 119; T = 330, level 4, W = 189 and N = 49.0, column 50, box 100. T = 330 level 5 stays wrapped, box 184 (= W), column 134.

**C4, height caps at the five edge cells** (the state is not asserted there; terms 1 to 4 are, with line count at most 3 and this cap on the link's height):

| Edge cell | Link height at most |
|---|---|
| 360 x 800 phone, level 4, flagged | **76** |
| 320 x 640 phone, level 5, plain | **76** |
| Finger, T = 300, level 3, flagged | **54** |
| Finger, T = 320, level 4, flagged | **54** |
| Finger, T = 310, level 5, plain | **58** (not 54: if the row lands unwrapped at a 36 px column, 12 px type can take 3 lines, 8 + 3 x 16 = 56 px, and that state meets every term) |


---

## Amendment 2, addendum (2026-12-18): the failed-Recalculate message is a row above the buttons (A2.10, N-prime C1-2, DL-839 (1)); TL-19 after Approve (A2.11, DL-839 (4))

Appended here because this file holds Amendment 2 (A2.1 to A2.9, TL-15 to TL-21). The numbers continue: A2.10, A2.11, TL-22, TL-23. **Decided:** the coordinator accepts a compact message row above the buttons if TL-16's bar-height intent holds and Approve is never alone on a row (DL-839 (1)); master graded it Sev-3, **fix before G8**. **Not done:** no browser, no build, no measurement; widths are arithmetic from the CSS and markup at `cc89d87b` and from N-prime's bar readings; **m** values are modelled and fixed from CI at +/-2 on the first run.

### A2.10 The failed-Recalculate message: a compact row of its own above the buttons. **CSS only; no markup change; no STOP for the ruling** (one reading of "never alone" does need a STOP: A2.10.4)

#### A2.10.1 The cause, from the source

`RecalculateButton` draws `Button`, the polite `p`, and then `<Notice tone="danger">` as **siblings in the same wrapper** `div.flex.flex-col.gap-s-1` that `review-actions.tsx` puts around it, and that wrapper is one flex item of the bar. A flex item's basis is its widest child, so the 70-character sentence (about 530 px with its icon and padding) makes the Recalculate item about **500 to 530 px wide** (N-prime: 503), the other buttons wrap round it, and the wrapper is 44 + 4 + the notice's height tall. That is the whole defect: **the message is a member of a button row, not a row.**

#### A2.10.2 The rule (exact)

The message becomes the **first row of the bar**: full width, above every button, with the buttons laid out exactly as they are without it. Unlayered rules in `globals.css`, next to `.review-action-bar` (the utilities of `Alert`, `px-s-4 py-s-3`, are in a layer and lose to them):

```css
/* The failed-Recalculate message (A2.10): a row of its own above the buttons, so it is never a member of a button row. The wrapper that holds it stops being a box, so the button is a flex item of the bar as it is when there is no message. */
.review-action-bar > div:has(> [data-slot='alert']) { display: contents; }
.review-action-bar > div:has(> [data-slot='alert']) > button { width: auto; }
.review-action-bar > div > [data-slot='alert'] { order: -1; flex: 0 0 100%; min-width: 0; padding: var(--s-2) var(--s-3); gap: var(--s-2); font-size: var(--fs-label); line-height: var(--lh-label); }
.review-action-bar > div > [data-slot='alert'] > svg { width: 16px; height: 16px; margin-top: 0; }
.review-action-bar > div > [data-slot='alert'] [data-slot='alert-description'] { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
@media (max-width: 767px) { .review-action-bar > div:has(> [data-slot='alert']) > button { flex: 1 1 auto; } }
```

- **Amended by A2.13 (DL-844 C7):** the alert's `order` is **-2**, not -1 (so that the busy line, `order: -1`, sits between it and the buttons), and one more rule is added for the busy line. A2.13.2 prints the whole block as it must read. Nothing of A2.10 is in the build yet (`cc89d87b` has no `display: contents`), so there is no code to change.
- **Why `display: contents` and not a markup change:** moving the `Notice` out of `RecalculateButton` is a change to a first-load client file with 37 B of room (RISK-060). The wrapper is a plain `div` with no role, so removing its box changes nothing in the accessibility tree; the button, the `p` and the alert stay in the DOM in the same order. The button is not re-created, so **focus stays on it** (it is the same element; CSS cannot blur it).
- **`width: auto` and `flex: 1 1 auto`:** the button is `w-full md:w-auto` so that it fills its wrapper; without the wrapper `w-full` would make it a full row. The two lines give it back its width (content) and, below 768 px, the grow that `.review-action-bar > *` gives every other item (that rule now matches the wrapper, which has no box). This keeps the button rows **identical to the no-message bar**.
- **The alert:** `flex: 0 0 100%` is the whole inner width of the bar (the bar's 16 px, or 32 px from 1280 px, of side padding stays); `order: -1` puts it first; the bar's own `gap: var(--s-3)` (12 px) separates it from the buttons. The row's own box: border 1 px (4 px at the left), padding **8 px by 12 px**, icon 16 px, gap 8 px, **12 px on a 16 px line** (`--fs-label`, the floor of T9 and the size of the calculated line, A2.7).
- **The clamp:** four lines, painted only. The words are **whole in the DOM**, and the `role="alert"` announces the whole text; the clamp only stops a sentence of five lines or more from filling a pinned bar. The three sentences Recalculate can show today are at most three lines at 320 px (below), so **none is ever cut**; the test asserts it.
- **What stays as it is:** the `Notice` (its icon, its tone colours, its thick left border and its words, so an error is not colour alone), `role="alert"`, the polite `p`, Recalculate as the retry (the message ends "Try again."), the busy line and its skeleton (N-prime C1-1: PASS, untouched), and the first-open failure lines of the other buttons (`FirstOpenFailure`, `role="alert"` but not `data-slot="alert"`, positioned under their own button: the selectors above do not match them).

#### A2.10.3 The numbers

**The message row.** Border 2 px, padding 16 px, then 16 px a line: **34 px (one line), 50 (two), 66 (three), at most 82 (the clamp)**. Text width = the bar's inner width less 53 (5 borders, 24 padding, 16 icon, 8 gap): about 627 at 1024, 600 or more at 768, 937 at 1366, **243 at 360, 203 at 320** (inner 296 and 256: the page's 16 px of side padding then the bar's 16 px; modelled). Plex Sans at 12 px averages about 5.6 px a character, so "We could not calculate this estimate. Nothing was changed. Try again." (70 characters) is about 392 px (+/-10 percent) and "A field shows a value that could not be saved. Fix it, then press Recalculate." (80) about 448 px.

| Look | Lines, `CALCULATE_FAILED` (70) / `RECALCULATE_UNSAVED_TITLE` (80) | Message row |
|---|---|---|
| 1366, 1024, 768 | 1 / 1 | **34** |
| 360 | 2 / 2 | **50** |
| 320 | 2 or 3 / 3 | **50 or 66** (assert 18 + 16 n, n at most 3) |

**The bar with the message present = the bar without it + 12 + the message row.** The three states in which Recalculate shows (the button rows are N-prime's measured values, so they are not modelled; the "today" column is N-prime's reading for the cleared state):

| State (buttons) | 1366 | 1024 | 768 | 360 | 320 | Today, error shown |
|---|---|---|---|---|---|---|
| Never calculated (4): bar now | 69 | 69 | 69 | 125 | 125 | |
| **with the message** | **115** | **115** | **115** | **187** | **187 to 203** | |
| Cleared and rates changed (5): bar now | 69 | 125 | 125 | 237 | 237 | 177 / 233 / 233 / 333 / 333 |
| **with the message** | **115** | **171** | **171** | **299** | **299 to 315** | |
| Unlocked, Draft (4): bar now | 69 | 69 | 69 | 125 | 181 | |
| **with the message** | **115** | **115** | **115** | **187** | **243 to 259** | |

**Against today (cleared state): 62 px lower at 1366, 1024 and 768 (115 / 171 against 177 / 233) and 34 lower at 360 (299 against 333), 18 to 34 lower at 320.** At 320 x 640 the worst cell is 315 px, **49 percent of the view** (today 333, 52); at 320 x 256 (400 percent zoom) the bar is `static` (TL-21) and unchanged by this. The bar is still one measured number of whole rows plus one named row: **`13 + 56 x button rows + 12 + message row`**.

**TL-16's intent holds, stated as what it was for:** the button rows are exactly the ones the bar has without the message (same membership, same tops +/- 1), so they are 1 or 2 rows at 1024 and 1366 and never 3, in the whole-row values 69, 125 or 181; the message is not a button row and is counted apart.

**The tree card.** At 1024 x 768 with the message the card's `max-height` is 768 - 64 - (115 + 8) = **581**, against 622 for F-A: the card scrolls inside by about 41 px while the message shows. TL-10 is a no-error test and is untouched; the message is transient (the next press clears it, `setProblem(null)`), and the bar publishes its height through `data-sticky-bar`, so the page and the focus stay clear of it with no change.

#### A2.10.4 "Approve is never alone on a row": what this ruling gives, and the one reading it does not

- **What the ruling gives:** Approve is never alone **because of the message**. In the defect it sat on a row of its own with 500 px of message beside nothing; now the message is not in a button row, and Approve is exactly where it is without the message, in every state and width.
- **The reading I do not rule (STOP, for the coordinator, if they mean it):** in the five-button states (cleared, rates changed, Prepared) the bar is already **two rows at 1024 and 768 without any message** (N-prime: 125 px, TL-16: "the five-button state is two"), and by the button widths of A2.6 (112 + 135 + 131 + 185 = 563 + 36 = 599 of 680 px, then Approve 150 does not fit) **the second row holds Approve alone** (modelled; N-prime measured the two rows, not the membership). That is the bar's normal, ruled wrap. To make Approve never alone **literally**, in those states at 1024 and 768, the normal bar would have to change (rebalanced rows, narrower buttons or a shorter "Send back to Engineer"): a visible change to every bar, beyond a message row. **I have not ruled it.** If the coordinator wants it, it is one question with a picture before code.

#### A2.10.5 Accessibility

| Item | Rule |
|---|---|
| Announcement | `role="alert"` on the `Notice` (unchanged): announced when it is inserted. The alert is not moved in the DOM (it stays after the button), so the announcement is the same as today; only its painted place changes |
| Focus | **Stays on Recalculate** (`document.activeElement.id === 'review-calculate'`): the button is the same element, enabled, not `aria-busy`, and is the retry. Nothing takes focus; the alert is not focusable |
| Reading order | The alert is painted first and is after Recalculate in the DOM. It is not interactive, so no focus order changes (2.4.3); a screen reader in browse mode meets it at the button, and it has already been announced |
| Never colour alone | the 16 px icon, the 4 px left border and the words (unchanged tone and icon) |
| Contrast | the tone's own tokens (`danger-ink` on `danger-soft`); 12 px is the 4.5:1 case: axe asserts it (TL-23) |
| Text size and zoom | 12 px (T9 floor). At 400 percent (320 x 256) it reflows to at most three lines (the arithmetic above); nothing is cut, nothing scrolls sideways |
| Target size | the message holds no control. Recalculate is 44 px high as before |
| Reduced motion | nothing animates |
| Full text reachable | the words are in the DOM whole and read whole by the alert. The clamp (four lines) paints; a person who needs more reads the same words in the alert or by zooming. The three sentences never reach it |

#### A2.10.6 Tests (test-first; TL-22 and TL-23; the DEF-231 wait applies: the bar must be present and the alert found before any reading)

**TL-22, layout.** E2E as a Lead, the recalculate request forced to fail (500) as N-prime did; looks 1366 x 768, 1024 x 768, 768 x 1024 with a mouse, 360 x 800 and 320 x 640 with touch; states never calculated, cleared (five buttons) and unlocked. The test reads the bar and every button's box **before** the press, then the same after the error shows.

1. The alert is found once, its text is exactly `CALCULATE_FAILED`, it is a **full-width first row**: width equal to the bar's inner width +/-1, top equal to the bar's top + 13 +/-1 (border 1, padding 12), bottom + 12 equal to the top of the first button +/-1, and no button is above it.
2. Message row height **34 +/-2 at 1366, 1024 and 768; 50 +/-2 at 360; 18 + 16 n +/-2 with n at most 3 at 320** (n counted from the text's client rects); computed `font-size` 12 px, `line-height` 16 px, padding 8 px by 12 px.
3. **The buttons did not move relative to each other:** each button's row membership is the same before and after, each button's top is its old top + 12 + the message row +/-1, and each button's width is the same +/-1 (below 768 px, +/-1 of its stretched width).
4. **Bar height = the height before + 12 + the message row, +/-2**, and equals the table of A2.10.3 +/-2 (the **m** values fixed from the first CI run). At 1024 and 1366 the button rows are 1 or 2 and never 3.
5. **No clamp for the known sentences:** for `CALCULATE_FAILED` and `RECALCULATE_UNSAVED_TITLE` the description's `scrollHeight` is at most its `clientHeight` + 1 at all five looks, and its `textContent` equals the sentence.
6. No sideways scroll (page, body and bar 0); at 320 x 256 the bar's `position` is `static` with the message present (TL-21 holds).
7. **The way back:** after a good press the alert is gone and the bar's height is the pre-error height +/-1.

**TL-23, behaviour and accessibility.** Same looks. After the error: `document.activeElement.id` is `review-calculate`; Recalculate is enabled and not `aria-busy`; exactly one `[role="alert"]` is in the bar; the polite `p` is still there; **axe has no violation** (all five looks; the 12 px contrast is the case); the keyboard's next Tab goes from Recalculate to the next button as it did before the error. **Unchanged, green with no edit:** TL-15 to TL-21 (no error shown), the busy-state test (the line and the skeleton), and the first-open-failure tests of the other buttons.

#### A2.10.7 Terms and hand-offs

| Term | Result |
|---|---|
| Compact message row above the buttons | **yes**, 34 / 50 / 66 px |
| TL-16's intent: whole button rows, never 3 at 1024 and 1366 | **holds**: the button rows are the no-message rows |
| Approve never alone because of the message | **holds**; the literal reading is A2.10.4 (STOP, not ruled) |
| Role or live region as today | **unchanged** (`role="alert"`, the polite `p`) |
| Focus kept on Recalculate | **yes** (same element) |
| Visible change beyond the move | **the row's type is 12 px with 8 px of padding, where the notice was 14 px with 12 px**; this is what "compact" costs and is the one thing a person could call beyond the move. At 14 px the row would be 40 / 62 / 84 and the 320 px bar 333, the same as today, so the compact style is what pays for the fix. If the coordinator does not accept it, that is one question |
| Bytes | **0 B of JavaScript**; `/estimates/[code]` stays 196,963 B |

- **developer:** `src/app/globals.css` only (the block of A2.10.2, a comment above it, and a sentence in the `.review-action-bar` comment); tests TL-22 and TL-23 first; the PR states Stage 11b.
- **master:** confirm A2.10 under the DL-826 guard before code (DL-839 (1)); A2.10.4 is the one open reading.
- **mock-up (ux-expert, next run, not now):** the SCR-06 error frame shows the message as the first row of the bar and the state as ruled. The mock-up's separate "Try again" button, which the build does not have (Recalculate is the retry), is **not ruled here**: adding a button would be a visible change beyond this ruling.

### A2.11 TL-19 after Approve: amended to the build (DL-839 (4); Sev-4; docs only, the build does not change)

**What the build does** (`approve-button.tsx`: `focusAfter.current = APPROVED_NOTICE_ID` in `onApproved` and in `onUnconfirmed`, `CALCULATED_LINE_ID` in `onShowFigures`; `estimate-review.tsx`: `ApprovedNotice`, `id="review-approved-notice"`, `tabIndex={-1}`): after a successful approval the button leaves the page and focus lands on **the "Approved and locked ..." notice**, which names the new state to a screen reader when the focus lands on it. N-prime read exactly this (C1 items 10 and 11). A2.7's wording, "after Recalculate and after Approve focus is on [the calculated line]", was written before the Approved notice was the place; the build's place is better, because the Approve dialog closes onto the one thing that tells the person what happened (the estimate is now locked) and a "Calculated ..." line says nothing new.

**TL-19, replaced:**

| ID | Level | Check |
|---|---|---|
| **TL-19** | E2E | **The calculated line is outside the bar** (A2.7): `#review-calculated` is not inside the sticky element; it is visible; it has the exact text of `calculatedLine`. **Focus after an action, by action:** after **Recalculate** it is on `#review-calculated`; after **Approve and lock** (a good approval, and the "unconfirmed" answer when the approval did go through) it is on **`#review-approved-notice`**, whose text begins "Approved and locked on"; after "Show the new figures" in the approval dialog it is on `#review-calculated`. In every case the focused element is **not under the bar** (TL-14) and its top is clear of the bar's top edge |

Nothing else in A2.7 changes. The hand-check line C4 of `nprime-recheck-2026-12-18.md` ("After Approve, focus is on the approved notice ..., clear of the bar. After Recalculate it is on the 'Calculated ...' line.") is right as written. The ux-spec's SCR-06 text that says focus goes to the calculated line after Approve is amended at the next spec edit to the table above; no code and no test outside TL-19 changes.


### A2.12 Is a separate "Try again" control required after a failed Recalculate? **No.** And the words of the message are the spec's, not the build's (2026-12-18; coordinator's follow-up to A2.10; supersedes the sentence and the numbers of A2.10.3 and the clamp of A2.10.2)

**1. What the spec says (`docs/03-ux/ux-spec.md`, version 0.71).**

- **Line 1705, the Error row of SCR-06's states table:** `Error | Danger notice, role="alert", beside the button: We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to.` ("beside the button": one notice; no second control is named.)
- **Line 1730, "Unchanged":** `The notice is a role="alert" beside the button; the button stays on screen and enabled, so "try again" is a real action; the loading line Calculating. This takes a moment. is as built.` **The retry is the Recalculate button itself.** "Try again" in the sentence is words, not a control.
- **Line 1731, the tests:** four assertions, all about the sentence (a 500, a lost answer, a 200 with figures that are not current; no "Nothing was changed", no "reference"). No test names a retry control.
- **Line 2823, change log 0.30:** "the Error row and `CALCULATE_FAILED` are `We could not confirm the calculation. Reload the page ..., then try again if you need to.`"
- I searched the file for "Try again": its other hits are the Customer master, the import dialog and the customers list ("Error (load, list) ... button `Try again`", line 1947, a load-error card on another screen), none on SCR-06.

**Verdict: the spec does not require a separate retry control. A2.10 stands; no link is added to the message row; the bar has no sixth button and the bar's rows do not change.** The mock-up's SCR-06 error frame (`SCR-06.html:72`: the notice, then a "Try again" button) has a control the spec never names; it is a mock-up extra. It is corrected in the post-G8 docs PR #1127 (the frame shows the ruled layout of A2.10 and no separate button) and is on the deviation list (`nprime-recheck-2026-12-18.md`, "Deviation list additions, 2026-12-18", item D-1). The build is right to have none.

**2. A finding the check turned up: the build still says the withdrawn words.** `review-texts.ts:80` at `cc89d87b` reads `We could not calculate this estimate. Nothing was changed. Try again.` (70 characters). Version 0.30 withdrew exactly this sentence ("Nothing was changed can be false, and section 6.0 forbids it", line 1727; "the press is a write") and replaced it with the 111-character sentence of line 1705. The mock-up has the 0.30 words; **the build is the deviation** (a build that does not match the design is a defect to fix, not a question). My N-prime report (C1 item 2) listed the two strings side by side without calling it a defect; I do so now. **Ruling: the message in the new row is the spec's sentence, and the developer changes `CALCULATE_FAILED` to it in the same PR as A2.10** (a string change; it reaches the button as a prop from the server component, so it is not in a client chunk: the PR states Stage 11b to prove it, RISK-060). The four tests of line 1731 are asserted with the rest. `RECALCULATE_UNSAVED_TITLE` (80 characters) is unchanged.

**3. The numbers re-based on the spec's sentence (111 characters; modelled at about 622 px at 12 px, +/-10 percent; **DL-857 erratum: measured at 583 px on one line**).** A2.10.3 was worked for the 70-character sentence; with the right one the row is longer at the widths that are narrow. Message row = 18 + 16 n:

| Look | Text width | Lines, spec sentence (111) | Message row | Lines, unsaved sentence (80) |
|---|---|---|---|---|
| 1366 | 937 | 1 | **34** | 1 |
| 1024 and 768 | about 627 and about 620 to 635 | **1 or 2** (622 px against 627: an edge; assert both) | **34 or 50** | 1 |
| 360 | 243 | **3** | **66** | 2 |
| 320 | 203 (DL-857 erratum: the room stays 203; the DL-853 note that it was 238 is withdrawn) | **3** (DL-853 erratum; was 4: 583 / 203 = 2.87) | **66** (was 82) | 3 |

Bar with the message = bar without it + 12 + the row (button rows as N-prime measured them):

| State (buttons) | 1366 | 1024 | 768 | 360 | 320 | Today (cleared, error shown) |
|---|---|---|---|---|---|---|
| Never calculated (4) | 115 | 115 or 131 | 115 or 131 | 203 | **203** (DL-853; was 219) | |
| **Cleared, rates changed (5)** | **115** | **171 or 187** | **171 or 187** | **315** | **315** (DL-853; was 331) | 177 / 233 / 233 / 333 / 333 |
| Unlocked, Draft (4) | 115 | 115 or 131 | 115 or 131 | 203 | **259** (DL-853; was 275) | |

**What this honestly gives:** 62 px lower at 1366; 46 to 62 lower at 1024 and 768; **18 lower at 360; 18 lower at 320** (315 against 333, **49 percent of a 640 px view**; DL-853 erratum: this read "2 lower at 320", 331 against 333, 52 percent, from a modelled sentence of about 622 px; #1154's print shows 3 lines at 320, and DL-857 (3) found the cause: the sentence measures 583 px on one line, not 622, and 583 / 203 = 2.87, so n = 3 with the room unchanged at 203 px). On a phone the gain is **structural, not height**: the message is a row and no longer a 500 px member of a button row, and Approve is not stranded beside it; the bar is no taller at 320 than at 360 (DL-853 erratum: it read "as tall as it was at 320"). This is the one number the coordinator should see before code. **Options if 52 percent is too much (not ruled, each one question):** (a) accept it (the message is transient and the next press clears it; TL-21 un-pins the bar under 521 px high); (b) a shorter true sentence, for example dropping "then try again if you need to." (it ends "... to see the latest figures." about 80 characters, 3 lines at 320, bar 315; DL-853 erratum: the spec sentence already gives 3 lines and 315 at 320, so (b) is moot): the sentence is the spec's (0.30, my wording, ruled with the AQP-321 review), so a change is mine to propose and the delivery lead's to accept; (c) at 320 only, 6 px of vertical padding, which saves 4 px and is not worth a rule.

**4. The clamp is raised from four lines to five, so that it stays honest.** (DL-853 erratum: #1154 prints three lines at 320, so the longest known message is three lines there and the five-line clamp stays as a guard with two spare lines; the reasoning below is the original.) With the correct sentence the longest known message was taken to be exactly four lines at 320, with no spare line (+/-10 percent could make it five and clip it). The clamp is therefore **five lines (`-webkit-line-clamp: 5`, a row of at most 98 px)**: the known sentences are at most four, so **none is ever cut**, and a longer one (the optional reference sentence of line 1729, `If it keeps failing, give the Admin this reference: <id>.`, if it is ever added, which would be 6 lines at 320) would clip its tail on screen and **needs a new ruling before it is added**. The cut text is never lost to assistive technology: the words are whole in the DOM and the `role="alert"` reads them whole. A2.10.2's "four lines" and A2.10.3's three-line statement for 320 are superseded by this item.

**5. Tests changed (TL-22, TL-23).**

- **TL-22 item 1:** the alert's text is exactly the spec sentence (`We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to.`), not `CALCULATE_FAILED` as it stood in 0.28; and it contains neither "Nothing was changed" nor "reference".
- **TL-22 item 2:** the row is 34 +/-2 at 1366; **34 or 50** at 1024 and 768 (n is 1 or 2, `18 + 16 n` +/-2); 66 +/-2 at 360 (n = 3); **66 +/-2 at 320 (n = 3; DL-853 erratum, was 82 and n = 4)**. For the 80-character sentence: 1, 1, 2 and 3 lines.
- **TL-22 item 4:** the bar heights of the table above, +/-2, the **m** values fixed from the first CI run; at 1024 and 768 the two values are the two states of one edge (the test reads the row's own `n` and asserts `13 + 56 x rows + 12 + 18 + 16 n`).
- **TL-22 item 5:** `scrollHeight` at most `clientHeight` + 1 for both sentences at all five looks (so the five-line clamp is never reached by a known sentence).
- **New TL-22 item 8:** no retry control: the bar's children are the same buttons as without the message, **and the alert holds no link or button** (`a`, `button` and `[role="button"]` counts inside it are 0). The retry is Recalculate: after the error it is enabled, not `aria-busy`, and **a second press runs again** (TL-23 asserts focus stayed on it, as before).
- **TL-23:** unchanged otherwise; the 12 px contrast case in axe now runs on the longer sentence.

**6. Issues for other roles.** developer: `CALCULATE_FAILED` to the spec words, with the CSS of A2.10, tests first; state Stage 11b. master: the deviation (build text against spec 0.30) is a Sev-3 companion of the A2.10 defect; same PR. coordinator: the 320 px number (item 3), one question only if 52 percent is not accepted. ux-expert (me): the mock-up frame follows in #1127.


---

## Amendment 2, addendum 2 (2026-12-18): the busy line during the refresh after a failed Recalculate (A2.13, DL-844 C7)

### A2.13 Where the busy line sits while the failed-Recalculate message shows: a row of its own between the message and the buttons. **CSS only; no markup change; 0 B of JavaScript; no STOP**

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-18 |
| Asked by | Master, DL-844 C7: "to be ruled before the (A) code"; "a ruling that meets (a) to (d) needs no new master round; the developer cites it" |
| Terms (DL-844 C7) | **(a)** the button rows have the no-message membership at every look during the refresh; **(b)** never three button rows at 1024 or 1366 px; **(c)** the busy line's words are visible as today, and the `p` stays the polite live region; **(d)** no sideways scroll |
| Source read | `git show cc89d87b`: `recalculate-button.tsx` lines 88 to 110 (after a failed press `setProblem(failedLine)` is set and `startRefresh(() => router.refresh())` runs in the same batch, so `busy = sending or refreshing` is true while the alert is on screen; the `p` is `aria-live="polite"` with class `text-label text-ink-2` while busy and `sr-only` when not); `review-actions.tsx` lines 236 to 330 (the Recalculate wrapper is `div.flex.flex-col.gap-s-1`, a direct child of the bar); `globals.css` lines 434 to 468 (`.review-action-bar`: a wrapping flex row, `gap: var(--s-3)`, `justify-content: flex-end`); `--fs-label` 12 px and `--lh-label` 16 px |
| Not done | **No browser, no build, no measurement.** Widths and heights are arithmetic from the CSS and markup above and from A2.10 to A2.12; the busy line's width (33 characters, about 185 px at 12 px, +/-10 percent) is modelled |

#### A2.13.1 The state, and what A2.10 does to it

The two things are on screen together only in the refresh that follows a failed press: a `failed` answer, no answer, or a 409 that is not acknowledged (the 409 title or the `CALCULATE_FAILED` sentence is the alert; the refresh runs). A2.10's `display: contents` removes the wrapper's box, so the busy `p` (a child of the wrapper, after the button and before the alert) becomes **a flex item of the bar**, sized by its content: about 185 px wide, in DOM order right after Recalculate. In the five-button state at 1024 and 768 px that is a sixth item of about 197 px (with the gap) among buttons that already take 599 of the 680 px of a row (DL-844 (3)), and master reads that it can push the bar to three button rows, with the busy line between two buttons, for as long as the refresh takes. Under A2.10 as printed "the busy line, untouched" no longer holds.

#### A2.13.2 The ruling: a full-width row between the message and the buttons

**The busy line is a full-width row of its own, one line high, directly under the message and above the first button row.** One new rule; one number changed in A2.10's alert rule (the message becomes `order: -2` so the busy line, `order: -1`, falls between it and the buttons, which keep `order: 0`). The block as it must read after A2.10, A2.12 and this ruling (the clamp is 5 lines, A2.12 item 4):

```css
/* The failed-Recalculate message (A2.10, A2.12, A2.13): a row of its own above the buttons, so it is never a member of a button row. The wrapper that holds it stops being a box, so the button is a flex item of the bar as it is when there is no message. While the refresh that follows a failed press runs, the busy line is a second row of its own between the message and the buttons (A2.13): never a member of a button row. */
.review-action-bar > div:has(> [data-slot='alert']) { display: contents; }
.review-action-bar > div:has(> [data-slot='alert']) > button { width: auto; }
.review-action-bar > div > [data-slot='alert'] { order: -2; flex: 0 0 100%; min-width: 0; padding: var(--s-2) var(--s-3); gap: var(--s-2); font-size: var(--fs-label); line-height: var(--lh-label); }
.review-action-bar > div > [data-slot='alert'] > svg { width: 16px; height: 16px; margin-top: 0; }
.review-action-bar > div > [data-slot='alert'] [data-slot='alert-description'] { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; overflow: hidden; }
.review-action-bar > div:has(> [data-slot='alert']) > p { order: -1; flex: 0 0 100%; min-width: 0; }
@media (max-width: 767px) { .review-action-bar > div:has(> [data-slot='alert']) > button { flex: 1 1 auto; } }
```

**How it works, and why this is all it takes**

- The new selector reaches only the `p` that is a direct child of the Recalculate wrapper while the wrapper holds the alert. No other bar wrapper has a `[data-slot='alert']` child (DL-844 (1)), and the wrapper has no other `p`. Between the three flex items of the wrapper the bar now orders: the message (-2), the busy line (-1), then every button (0), each by DOM order inside its order. The message and the busy line each take 100 percent of the bar's inner width, so each is a line of its own; the buttons wrap after them exactly as they do without the message.
- **It sets only properties that the idle `p` ignores.** When the refresh is not running the `p` is `sr-only` (absolutely positioned, 1 px, clipped, margin -1 px; Tailwind utilities in a layer). An absolutely positioned box takes no part in the flex layout, so `order`, `flex` and `min-width` change nothing, and nothing painted or announced changes. The rule must **not** set `display`, `position`, `margin`, `padding`, `width` or `height`: an unlayered `margin` would beat the layered `sr-only` and un-hide the empty line. It does not depend on `data-recalculating`, so it holds if that hook is renamed. While busy, the `p` is a static box with the `text-label` (12 px on 16 px) and `text-ink-2` it has today; the rule does not touch type or colour.
- **Accessibility tree and focus:** `order` is paint order only. The `p` is not focusable and keeps its place in the DOM (after the button, before the alert), so the live region is announced as today (`aria-live="polite"`; the `p` is always in the DOM, so its text change is announced), the alert is announced as in A2.10 (`role="alert"` on insertion), and no tab stop moves. Focus stays on Recalculate (`aria-busy`, enabled).
- **Where the rows end up (the bar, top to bottom):** 13 px (the border and the top padding) + the message row (18 + 16 n) + 12 + **the busy row (16)** + 12 + the button rows (56 each) as without the message. The busy row has no padding and no border: the line is one 16 px line, 12 px of type, left-aligned at the bar's content edge (16 px; 32 px from 1280 px), full width so it cannot wrap before 256 px (the narrowest bar at 320 px; the line is about 185 px, so **one line at every look**, 400 percent zoom included).
- **The message does not move relative to the bar's top** (13 px, as settled). While the bar is pinned to the window's bottom it grows **upward**, so the buttons stay where they are on screen as the busy line comes and goes; the message and the bar's top edge move up by 28 px for the length of the refresh and come back. That is the whole cost. (Where the bar is in flow, because the page is short or the window is under 521 px high, the buttons move down 28 px instead; the test therefore asserts the buttons' place **inside the bar**, from its bottom edge, and not on screen.)

#### A2.13.3 Alternatives I rejected (CSS only, none of them needs markup)

| Option | Why not |
|---|---|
| Leave the busy line as a flex item (A2.10 as printed) | Fails (a) and (b): the line is a member of a button row, about 197 px with the gap, and can make three rows |
| The busy line in the message's own row (message `flex: 1`, the line to its right) | The message loses about 200 px: at 1024 its 622 px sentence goes from one to two lines, so the message row would change height during the refresh; at 360 and 320 (text widths 243 and 203 px) the message would get about 40 to 50 px, which is unreadable on a phone |
| The busy line absolutely positioned (over the message, or floating above the bar) | Over the message it hides the words the person has just been told; floating above the bar it covers page content and a focused control (2.4.11), is not counted in the height the page keeps clear of (`data-sticky-bar`), and breaks where the bar is `static` below 521 px of height (the containing block changes) |
| Hide the message (visibility or height 0) while the refresh runs | The person is told, then the words vanish and come back: flicker; and the alert would be removed from view while its sentence is the thing to read |
| The busy line as a row **after** the buttons (`order: 1`) | Same height cost as the chosen row, but in a pinned bar the buttons would move up by 28 px on screen at the start of the refresh and down at its end, under the pointer; above the buttons they stay where they are |
| Wrap the pair in a wrapper | Needs markup, a change to a first-load client file with 37 B of room (RISK-060). Not needed |

#### A2.13.4 The four terms of C7

| Term | Result | Why |
|---|---|---|
| **(a)** Button rows have the no-message membership at every look during the refresh | **Holds** | The busy line and the message are two full-width flex items (basis 100 percent, no grow, `min-width: 0`) that each take a flex line of their own. The buttons are the same flex items with the same bases as without the message (A2.10's `width: auto` and, below 768 px, `flex: 1 1 auto`), so they wrap into the same lines. Each button's top is its no-message top + 12 + the message row + 28, and its width is the same +/-1 |
| **(b)** Never three button rows at 1024 or 1366 | **Holds** | The button rows are the no-message rows: 1 at 1366 (N-prime's 69 px bar), 2 at 1024 and 768 for five buttons (the pre-existing wrap: DL-844 (3), Sev-4), 1 for four. The message and the busy line are **not button rows**; they are counted apart (A2.10.3: "13 + 56 x button rows + 12 + message row", now "+ 12 + 16" more during the refresh). **Reading, for the record:** C7 (b) says "three button rows"; if someone counts the message and the busy line as rows the bar has 4 lines at 1024 with five buttons, as it has 3 settled, and no CSS-only placement could satisfy that count |
| **(c)** The words are visible as today; the `p` stays the polite live region | **Holds** | The `p` keeps its class, text, `aria-live="polite"` and place in the DOM; only the flex properties change. It is painted in the bar, on the bar's surface, in `ink-2` at 12 px as it is today (the bar was its background before) |
| **(d)** No sideways scroll | **Holds** | Both rows are 100 percent of the bar's inner width with `min-width: 0`, the bar's inner width is at least 256 px (320 px look), the line is about 185 px and the words wrap normally. At 320 x 256 (400 percent zoom) the bar is `static` (TL-21) and the rows only make it 28 px taller |

#### A2.13.5 The heights during the refresh

**Bar = the settled bar (A2.12 item 3, DL-844 C8) + 28** (12 of gap + the 16 px line). n is the message's own line count and is the same during and after the refresh. Modelled; fixed from the first CI run at +/-2 (DL-826 (3)); the relation "+28 +/-2 of the settled height read in the same case" is the one asserted strictly.

| State (buttons) | Phase | 1366 | 1024 | 768 | 360 | 320 |
|---|---|---|---|---|---|---|
| Cleared, rates changed (5) | settled | 115 | 171 or 187 | 171 or 187 | 315 | **315** (DL-853; was 331) |
| | **during the refresh** | **143** | **199 or 215** | **199 or 215** | **343** | **343** (DL-853; was 359) |
| Never calculated (4) | settled | 115 | 115 or 131 | 115 or 131 | 203 | **203** (DL-853; was 219) |
| | **during the refresh** | **143** | **143 or 159** | **143 or 159** | **231** | **231** (DL-853; was 247) |
| Unlocked, Draft (4) | settled | 115 | 115 or 131 | 115 or 131 | 203 | **259** (DL-853; was 275) |
| | **during the refresh** | **143** | **143 or 159** | **143 or 159** | **231** | **287** (DL-853; was 303) |

"Or" is n = 1 or 2 at 1024 and 768 only (A2.12 item 3; C8: n is not pinned there). The caps of C8 carry over plus 28: **at 360 at most 345 (n at most 3), at 320 at most 361 (n at most 4; the pinned n at 320 is 3, DL-853 erratum, and the cap stays as a guard)**. **The one number to see:** the cleared state at 320 x 640 is 343 px **during the refresh**, 54 percent of a 640 px view, against 315 settled (49 percent) and 333 today (settled) (DL-853 erratum: this read 359, 56 percent, 331 and 52 percent; n is 3 at 320, as #1154 printed, so the 320 column equals the 360 column). The line is there for as long as the refresh takes (a round trip to the server, usually well under a second to a few seconds) and it is on the phones' worst cell only; it is not a binding term (C7 sets none on height; C8's 333 is the settled bar). Today's height during a refresh is not measured, so no comparison is claimed. At 320 x 256 the bar is `static` and is 28 px taller in the page, not in the view.

#### A2.13.6 Tests (test-first; TL-22 gains item 9, TL-23 gains item 7; every other reading after the error is taken once `data-recalculating="false"`, as C7 says)

**How the state is held:** the case forces the recalculate request to 500 as N-prime did, **delays the route that `router.refresh()` calls** (the page's RSC request, `page.route` on the estimate's URL with the `RSC` request header, fulfilled only when the test releases it), waits for the bar, then for `data-recalculating="true"` **and** the alert to be found once, and reads. It then releases the route, waits for `data-recalculating="false"`, and takes the settled reading of items 1 to 8 as before. Looks: 1366 x 768, 1024 x 768 and 768 x 1024 with a mouse; 360 x 800 and 320 x 640 with touch; states cleared (five buttons), never calculated and unlocked Draft. The bar must be present and the alert found before any reading (the DEF-231 wait).

**TL-22, new item 9 (during the refresh):**

1. **The line:** exactly one `p[aria-live="polite"]` in the bar, not inside the alert; its text is exactly `Calculating. This takes a moment.`; computed `position` is `static`, `font-size` 12 px, `line-height` 16 px; its box is **16 +/-1 high** (one line), its width equals the bar's inner width +/-1, its `scrollWidth` is at most its `clientWidth` + 1, and it is not clipped (no `clip` or `clip-path`, `opacity` 1, `visibility` visible).
2. **The order:** alert top < line top < the first button's top. Line top = the alert's bottom + 12 +/-1; the first button's top = the line's bottom + 12 +/-1; alert top = the bar's top + 13 +/-1 (as settled); no button is above the line.
3. **(a) Membership:** each button's row membership is the same as in the pre-error reading; each button's top is its pre-error top + 12 + the message row + 28 +/-1; each button's width is the same +/-1 (below 768 px, +/-1 of its stretched width). The distance from each button's bottom edge to the bar's bottom edge is the same during the refresh and after it, +/-1 (the line goes above the buttons; the test does not assert their place on screen).
4. **(b) Rows:** the button rows are counted from the buttons' own tops (the alert and the line are not buttons): **1 at 1366; at most 2 at 1024 and 768; never 3 at 1024 or 1366**; and equal to the pre-error count.
5. **Height:** the bar's height is the settled height read in the same case + 28 +/-2, and equals the table of A2.13.5 +/-2 (the **m** values fixed from the first CI run; at 1024 and 768 the test reads the message's own n and asserts `13 + 56 x rows + 12 + (18 + 16 n) + 12 + 16`). Never above the C8 caps plus 28 (345 at 360, 361 at 320).
6. **(d) No sideways scroll:** page, body and bar 0 (`scrollWidth - clientWidth` at most 1); at 320 x 256 the bar's `position` is `static` with the message and the line present.
7. **After the release (the way back):** `data-recalculating` is `false`; the `p` is `sr-only` again (its box at most 1 px high, its text empty); the bar's height is the settled height; the alert's text, top and height are unchanged by the release; the alert is still found once.
8. **(c) The region is the same one:** the `p` is the same DOM node before and after the release (its `aria-live` is `polite` in both), and there is still exactly one `[role="alert"]` in the bar.

**TL-23, new item 7 (during the refresh):** the held state at 1024 x 768 (mouse) and 320 x 640 (touch): `document.activeElement.id` is `review-calculate`; Recalculate is `aria-busy="true"` and not `disabled`; exactly one `[role="alert"]`; the polite `p` is there with the text above; **axe finds no violation** (the case is 12 px `ink-2` on the bar's surface); Tab from Recalculate goes to the next button in DOM order (the line and the alert are not tab stops).

**Unchanged, green with no edit:** TL-15 to TL-21; the busy-state test with no message (the line under its button, the skeleton: N-prime C1-1); the first-open-failure tests; TL-22 items 1 to 8 and TL-23 items 1 to 6, read at `data-recalculating="false"`.

#### A2.13.7 Bytes, and hand-offs

- **Bytes:** 0 B of JavaScript (one CSS rule of about 110 B and one changed number). `/estimates/[code]` stays at most 197,000 B; the PR states Stage 11b (RISK-060, 37 B of room, is untouched).
- **developer:** `src/app/globals.css` only, the block of A2.13.2 (it replaces the block of A2.10.2 and the clamp of A2.12 item 4) with a comment above it, and the `.review-action-bar` comment gains one sentence; `review-texts.ts` per A2.12; tests TL-22 (items 1 to 9) and TL-23 (items 1 to 7) first. Cite A2.13 in the PR for the busy-line placement; master needs no further round (DL-844 C7).
- **master:** C7 is ruled and meets (a) to (d) as written. The one reading that is not mine to settle is the count in the (b) row of A2.13.4 (button rows, as C7 says). The during-refresh height at 320 (359 px, 56 percent of the view) is stated, and no term binds it.
- **qa-engineer:** nothing new; the hand-check for the failed Recalculate gains "while the page refreshes after the error, the line 'Calculating. This takes a moment.' is under the message and above the buttons; the buttons do not move".
- **ux-expert (me), later:** the mock-up's SCR-06 error frame shows the settled state (A2.10); a refreshing frame is optional and is not owed.


---

## Amendment 5, continued (2026-12-18, F-2): the wrapped row of the Lead's tree (SCR-06)

Appended here because this file holds A5.26 to A5.28. **Decided:** F-2 is confirmed by CI (PR #1150, runs 50286755658 and 50291935653; DL-846; each case waited for the stored width and found its rows, so the readings count under DL-839 (2)); the coordinator's ruling 3 grades it **Sev-3, fixed before G8**, and asks for the fix to follow SCR-05's "wrap the row" (A5.26, A5.27, A5.28). **Not done:** no browser, no build, no measurement; every number below is arithmetic from the CSS and markup at `cc89d87b` and from #1150's readings. **(r)** = a CI reading, **(m)** = modelled (set C: 7.0 px a character, whole-pixel advances); every (m) value is fixed from CI on the first run at +/-2 under DL-843 (5).

### A5.29 F-2: the Lead's row wraps by the row's own width. **CSS only, 0 B of JS, no markup change. Sev-3, FIX BEFORE G8. No STOP.**

#### A5.29.1 The ruling in one line

**On SCR-06, a row whose name column would be under 41 px (36 px of text and a 5 px margin) goes to the SCR-05 wrapped form: line 1 the kind tile and the number, line 2 the name with the status icon (and the triangle) at its right end, and the figure line and "View cost details" under the name, full width, from the name's left edge.** The row decides from its own width: each row is a container (`container-type: inline-size`), and one `@container` block per level (a `:where()` chain of `[data-part-row]`) holds that level's limit, `112 + 14 x level` px for a plain row and `136 + 14 x level` px for a row with the triangle. The first-load JavaScript is **0 B** (`globals.css` only; `/estimates/[code]` stays 196,963 B, 37 B of room, RISK-060). It is the same rule on every look (mouse, finger, phones), because the limits are in the row's width, not in a media query; SCR-05 and SCR-07 are not reached.

**Verdict for the coordinator.** Rulable as asked; no STOP (no markup, no visible change beyond the wrapping and the move of the figure line that goes with it). Sev-3 as graded, fixed before G8, **one PR** (CSS, tests and DEF-231's baseline). One non-blocking question at the end (A5.29.12): whether the figure line and the cost link start at the wrapped name's left edge (my default, and the only usable place).

#### A5.29.2 The cause, from the source, and the readings it explains

The Lead's link carries no `data-part-id`, so none of the A5.26, A5.27 or A5.28 selectors reaches it (A5.26 said so: "Not touched: SCR-06"). Its link is a **grid** of four columns, a subgrid of the row's `grid-cols-[auto_auto_minmax(0,1fr)_auto]` (`review-tree-row.tsx:86`, `TREE_ROW_LINK_LEAD`), with the figure line and the cost link in columns 3 and 4 so that they start where the name starts. A grid does not wrap: when the row is short, the name column (`minmax(0,1fr)`) goes to 0 and the other three columns and the gaps keep their size, so the name column is `R - 78 - N` (R the row's width, N the number's; 78 is 12 of padding, the 24 px tile, the 18 px status icon and three gaps of 8) and `R - 102 - N` with the triangle, the same sum as the Engineer's unwrapped row. **The model reproduces every CI reading of #1150** (link = `T - 53 - 21 x level`, to level 5):

| Reading (r) | Model | Match |
|---|---|---|
| level 5 "Invented text": column 0, 0, 0, 0, 1, 21 at T 248, 256, 264, 280, 300, 320; 12, 12, 12, 12, 12, 5 lines; link 272, 272, 272, 272, 272, 118 | `T - 299`, clamped at 0: -51 ... 21; one letter a line below 1 px; `8 + 22 n` | all 6 |
| level 4: column 0, 0, 0, 16, 36, 56; "Invented text" 12, 12, 12, 6, 3, 2 lines; link 272, 272, 272, 140, 74, 52; 1.1.1.3 23, 23, 23, 12, 6, 5 lines; link 514, 514, 514, 272, 140, 118 | `T - 264`; same line model | all 6 (the 28-letter name: 23 letters) |

So the defect is real and is the grid's, not the font's: at the delivery lead's default (320 px) the level 5 row reads "Inv / ent / ed / tex / t" (21 px) and the level 4 rows are under 36 px below 300 px. Below 300 px the name is one letter a line; a 5-line row of 118 px and a 12-line row of 272 px are what the delivery lead would meet.

#### A5.29.3 The mechanism, exactly (CSS only)

**Why not A5.26's rules.** (a) Writing `a[data-row-link] { flex-wrap: wrap }` instead of the grid would make the figure line lose the grid that aligns it under the name (LT-2, the invariant of Amendment 1): a visible change in every row, wrapped or not. (b) A grid cannot wrap: placing the name on a second grid row keeps the outer tracks, and at level 5 below 300 px they overflow the row by up to 33 px (the Engineer's wrapped row overflows by 17), so the deep rows would be worse than SCR-05's. (c) A query on `--tree-w` is impossible (A5.26 (b)). (d) A measuring hook costs JavaScript bytes that RISK-060 does not have (37 B). **So the decision is made by a container query on the row, and the wrapped form is the Engineer's own flex layout, drawn in the same link:** the numbers of SCR-05's wrapped row then apply unchanged (link 36 + 22 n, the 26 and 50 px zones, the icon of outer size 0).

**The block** (unlayered, in `globals.css`, after the A5.26/A5.27/A5.28 block; the comment above it states the reach, C5). The variables carry the wrapped values; every consumer falls back to today's value, so a row that does not wrap is **byte-for-byte as it is** (the unwrapped link stays the subgrid):

```css
/* The Lead's row (SCR-06) WRAPS the way the Engineer's does (A5.29, F-2). Each row is a container; the level's block below holds the row width under which the name column would be under 41 px (36 + 5), from the number's width: 14 x level - 7 px in set C (7 px a character), 78 px of tile, icon, padding and gaps; 24 more with the triangle. Unlayered, keyed on the hooks the markup has: nothing in review-tree-row.tsx or tree-row-face.tsx changes. Every look is reached (mouse, finger, phones), because the width is the row's own. */
[data-review-row] { container-type: inline-size; }
[data-review-row] > a[data-row-link] { display: var(--lw-d, grid); flex-wrap: wrap; row-gap: var(--lw-g, normal); }
[data-review-row] > a[data-row-link] > [data-row-name] { flex: var(--lw-n, 1 1 0%); padding-right: var(--lw-p, 0px); }
[data-review-row] > a[data-row-link] > span:last-child:has(> [data-completeness]) { margin-left: var(--lw-m, 0px); }
[data-review-row] > :is([data-tree-fig], [data-tree-cost-link]) { grid-column: var(--lw-c, 3 / span 2); padding-left: var(--lw-l, 0px); }
/* Plain rows, level 3 to 10: width < 112 + 14 x level. A row of level L is inside L [data-part-row], so the block of level d reaches every row of level d and deeper; the limits grow with d, so the deepest matching block is the one that decides. */
@container (width < 154px) { :where([data-part-row] [data-part-row] [data-part-row]) [data-review-row] > * { --lw-d: flex; --lw-g: var(--s-1); --lw-n: 1 1 100%; --lw-c: 1 / -1; --lw-l: var(--s-1); --lw-p: 26px; --lw-m: -26px; } }
/* ... the same line for d = 4 (168), 5 (182), 6 (196), 7 (210), 8 (224), 9 (238) and 10 (252), the chain one [data-part-row] longer each time ... */
/* Rows with the triangle (a refused Recalculate named them), level 1 to 10: width < 136 + 14 x level; the same values with the triangle's room (8 + 16) added. The :has() makes each of these more specific than every plain block, whatever the depth (the chain is in :where()), so a row that is in both takes the 50. */
@container (width < 150px) { :where([data-part-row]) [data-review-row]:has(> a > span:last-child > svg:not([data-completeness])) > * { --lw-d: flex; --lw-g: var(--s-1); --lw-n: 1 1 100%; --lw-c: 1 / -1; --lw-l: var(--s-1); --lw-p: 50px; --lw-m: -50px; } }
/* ... d = 2 (164), 3 (178), 4 (192), 5 (206), 6 (220), 7 (234), 8 (248), 9 (262) and 10 (276) ... */
```

The thresholds, once: **plain** 154, 168, 182, 196, 210, 224, 238, 252 px for levels 3 to 10; **triangle** 150, 164, 178, 192, 206, 220, 234, 248, 262, 276 px for levels 1 to 10. Levels 1 and 2 never wrap plain at any supported width (the row is at least 153 px against 126 and 140), so they have no block.

**What each line does.**

- `container-type: inline-size` makes the row's width available to the query. The row is a block in a `minmax(0,1fr)` track, so its width does not depend on its content and **nothing moves** (inline-size containment only). The side effects of `contain: layout style` (the row is the containing block of its absolutely placed `sr-only` text, which has no offset) are checked in A5.29.11.
- `display: var(--lw-d, grid)` turns the link into the Engineer's **flex** row when it wraps; `grid-cols-subgrid` and `col-span-4` stay in the class list and do nothing on a flex container (the link is still a grid item that spans the four columns).
- The name takes `flex: 1 1 100%` with a right padding of 26 px (50 with the triangle): it is alone on line 2, and the status wrapper, with `margin-left: -26px` (-50), has the outer size `8 (gap) + 18 - 26 = 0` (`8 + 42 - 50 = 0` with the triangle, whose wrapper is 18 + 8 + 16 = 42 px), so **the icon and the triangle can never sit alone and never overflow**: the same arithmetic as A5.26 (the wrapper is the one flex item, so the margin is on it). It paints at the name's right end, where it is today.
- The figure line and the cost link take all four columns of the row's grid (`1 / -1`) and 4 px of left padding, so they **start where the wrapped name starts** (link left + 4), the invariant of LT-2, and end where the name ends (the 8 px of the line's own right padding is kept).
- A row with no status icon yet (the island has not read the tree) has no `[data-completeness]`, so the wrapper keeps no negative margin: it is empty and takes no room. In a wrapped row it may form an empty third line of 4 px (the row gap); a Sev-4 that is there only while the tree is unread or its read failed (A5.29.12).

**Why these numbers.** The unwrapped name column is `R - 78 - N` plain and `R - 102 - N` with the triangle (R is the row's width, N the number's: `14 x level - 7` px in set C, 7.2 a character in set W). The Engineer's law is "wrap when the column is under 36", an exact rule; a CSS limit cannot read the number, so it is written for the number of a **one-digit-per-segment** row and given a margin of 5 px: the column at the limit is `41` (set C) and `39.2` at level 5 in set W, so that **a row whose number has one more character (a two-digit segment, +7 px) still has 34 px**, DL-838 (2)'s floor. A row with two more characters has 27 px at the limit (A5.29.12, Sev-4). 5 px is the middle of the 4 to 6 px that keeps plain level 4 at T = 300 and 310, the tightest pair of tested widths, at least 4 px from its limit (A5.29.8).

**Bytes.** JavaScript: **0 B**. CSS: about 6.1 KB before compression (1 KB with it), which `next build`'s first-load JS figure does not count.

#### A5.29.4 Reach

| Where | Reached? | What happens |
|---|---|---|
| SCR-06 with a mouse from 1024 px (the F-2 reading) | **Yes** | Rows wrap below the limits: plain level 3 below T 270, level 4 below 305, level 5 below 340; with the triangle 294, 329, 364 (link = `T - 116`, `T - 137`, `T - 158`) |
| SCR-06 with a finger from 1024 px (look M, link `T - 124 / - 129 / - 134`) | **Yes** | The same limits on the row's width: plain level 5 wraps below T 316 (F-1d's cell on SCR-06); with the triangle level 3 below about 302, level 4 below 321, level 5 below 340. Level 3 and 4 plain rows do not change (A5.13's 63.0 and 44.0 px at T = 300 stay) |
| SCR-06 on phones (look A, link 180.6 at 320 px, 187.0 at 360 px) | **Yes** | The same: plain level 5 and deeper at 320 px, with the triangle level 4 and deeper at both widths (A5.29.7) |
| 768 to 1023 px | **Yes, by the same rule** | The row is at least 551 px (mouse) or the container's width, far over every limit: nothing wraps |
| Admin's SCR-06 | Yes | Same component |
| SCR-05 (Engineer), SCR-07 (cost tree) | **No** | SCR-05 has no `[data-review-row]`; SCR-07's rows are not `TreeRow`. SCR-05's wrapped row is A5.26 to A5.28 and does not change |

**The scope decision, and its one-line switch.** I rule the fix for every look, not for the mouse only, for the reason DL-838 gave for F-1: the SCR-06 touch and phone cells fail the same terms at the same rows (A5.29.7), and a mouse-only fix leaves a second, identical defect for the delivery lead to find. If the coordinator wants the mouse only, the 18 `@container` blocks go inside `@media (width >= 1024px) and (pointer: fine)` and nothing else changes.

#### A5.29.5 The wrapped row, as the delivery lead sees it

- **Line 1:** the kind tile and the number, from the link's left padding, centred on the line (24 px). **Line 2:** the name from the same left edge as the tile, running to the right padding, with the status icon (and the triangle) at its right end, inside the row. The name wraps at the word (`overflow-wrap: anywhere` as now). The row gap between the lines is 4 px.
- **Under the name** (unchanged text, order and look): the count at the left, the "Quantity 0" mark, the row's figure at the right (the figure keeps its weight, colour and tabular numerals), and "View cost details" on its own line. They now span the row and start at the name's left edge (link left + 4) and end at the same right edge as the name. Their heights are as before: sub-line 1 is 24 px on one line and, when the figure drops to its own line (it now drops only when count and figure do not fit in `R - 12` px), 44 px with a mouse, 42 px on phones and 36 px with a finger (DL-858 erratum, 2026-12-18: this read "42 px" for every look, which is the phones' height only; see A5.29.10b (1)), the cost link 24 px with a mouse and 44 px otherwise.
- **Heights:** a wrapped link is `4 + 24 + 4 + lh x n + 4 = 36 + lh x n`: **58 / 80 / 102 px** for 1 / 2 / 3 lines of the 14 px, 22 px line (mouse and phones), **52 / 68 / 84 px** for the 12 px, 16 px line of a finger (**read 54 for one name line in the N-double-prime re-check; see the erratum A5.29.10c**). An unwrapped link is `8 + max(24, lh x n)` and not under 36 (mouse) or 44 (finger, phones): as today.
- **Nothing else changes:** the tile, the number, the figure, the "Cleared" and dash forms, the quantity tag, the selected row's fill and bar (now over both lines), the hover fill, the focus ring, the aria-label, the DOM order.

#### A5.29.6 Before and after, mouse from 1024 px, T = 248 to 400

R is the row's width (`T - 116`, `T - 137`, `T - 158`); the margin to the limit is in brackets. **Box** is the name element's border box: its **column** when the row is not wrapped (the status icon has its own column, no padding on the name), and the whole line **R - 12** when it is wrapped (the name's right padding of 26 or 50 px holds the icon, so the **column** is the box less 26 or 50). Names are "Invented text" (13 letters, 84 to 87.4 px at 14 px: 84.2 in set C) unless the cell says otherwise; the long name of 1.1.1.3 has 28 characters and 23 letters. The **Was** column is #1150's reading where marked (r); the level 3 and flagged cells have no reading and are modelled (m): no fixture reaches them today. Unwrapped cells are "as today": C2 takes them from the print of the test-first run.

**Plain, level 3** (1.1.1; number 35 px; wraps when the row is under 154 px, that is T under 270)

| T | Row R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|
| 248 | 132 (-22) | **wrapped** | 19 / 6 / 140 (m) | 120 / **94** / 1 / **58** |
| 256 | 140 (-14) | **wrapped** | 27 / 4 / 96 (m) | 128 / **102** / 1 / **58** |
| 264 | 148 (-6) | **wrapped** | 35 / 3 / 74 (m) | 136 / **110** / 1 / **58** |
| 280 | 164 (+10) | one line | 51 / 2 / 52 (m) | 51 / 2 / 52 (as today) |
| 300 | 184 (+30) | one line | 71 / 2 / 52 (m) | 71 / 2 / 52 (as today) |
| 310 | 194 (+40) | one line | 81 / 2 / 52 (m) | 81 / 2 / 52 (as today) |
| 320 | 204 (+50) | one line | 91 / 1 / 36 (m) | 91 / 1 / 36 (as today) |
| 330 | 214 (+60) | one line | 101 / 1 / 36 (m) | 101 / 1 / 36 (as today) |
| 360 | 244 (+90) | one line | 131 / 1 / 36 (m) | 131 / 1 / 36 (as today) |
| 400 | 284 (+130) | one line | 171 / 1 / 36 (m) | 171 / 1 / 36 (as today) |

**Plain, level 4** (1.1.1.2, and 1.1.1.3 with the long name; number 49 px; wraps when the row is under 168 px, that is T under 305)

| T | Row R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|
| 248 | 111 (-57) | **wrapped** | 0 / 12 / 272 (r) ; 1.1.1.3: 23 / 514 | 99 / **73** / 2 / **80** ; 1.1.1.3: at most 3 / at most 102 |
| 256 | 119 (-49) | **wrapped** | 0 / 12 / 272 (r) ; 1.1.1.3: 23 / 514 | 107 / **81** / 2 / **80** ; 1.1.1.3: at most 3 / at most 102 |
| 264 | 127 (-41) | **wrapped** | 0 / 12 / 272 (r) ; 1.1.1.3: 23 / 514 | 115 / **89** / 1 (text 84 to 87: at most 2) / **58** ; 1.1.1.3: at most 3 / at most 102 |
| 280 | 143 (-25) | **wrapped** | 16 / 6 / 140 (r) ; 1.1.1.3: 12 / 272 | 131 / **105** / 1 / **58** ; 1.1.1.3: at most 3 / at most 102 |
| 300 | 163 (-5) | **wrapped** | 36 / 3 / 74 (r) ; 1.1.1.3: 6 / 140 | 151 / **125** / 1 / **58** ; 1.1.1.3: at most 3 / at most 102 |
| 310 | 173 (+5) | one line | 46 / 2 / 52 (m) | 46 / 2 / 52 (as today) |
| 320 | 183 (+15) | one line | 56 / 2 / 52 (r) ; 1.1.1.3: 5 / 118 | 56 / 2 / 52 (as today) |
| 330 | 193 (+25) | one line | 66 / 2 / 52 (m) | 66 / 2 / 52 (as today) |
| 360 | 223 (+55) | one line | 96 / 1 / 36 (m) | 96 / 1 / 36 (as today) |
| 400 | 263 (+95) | one line | 136 / 1 / 36 (m) | 136 / 1 / 36 (as today) |

**Plain, level 5** (1.1.1.4.1; number 63 px; wraps when the row is under 182 px, that is T under 340)

| T | Row R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|
| 248 | 90 (-92) | **wrapped** | 0 / 12 / 272 (r) | 78 / **52** / 2 / **100** (C9) |
| 256 | 98 (-84) | **wrapped** | 0 / 12 / 272 (r) | 86 / **60** / 2 / **100** (C9) |
| 264 | 106 (-76) | **wrapped** | 0 / 12 / 272 (r) | 94 / **68** / 2 / **100** (C9) |
| 280 | 122 (-60) | **wrapped** | 0 / 12 / 272 (r) | 110 / **84** / 2 (text 84 to 87: at most 2) / **80** |
| 300 | 142 (-40) | **wrapped** | 1 / 12 / 272 (r) | 130 / **104** / 1 / **58** |
| 310 | 152 (-30) | **wrapped** | 11 / 12 / 272 (m) | 140 / **114** / 1 / **58** |
| 320 | 162 (-20) | **wrapped** | 21 / 5 / 118 (r) | 150 / **124** / 1 / **58** |
| 330 | 172 (-10) | **wrapped** | 31 / 3 / 74 (m) | 160 / **134** / 1 / **58** |
| 360 | 202 (+20) | one line | 61 / 2 / 52 (m) | 61 / 2 / 52 (as today) |
| 400 | 242 (+60) | one line | 101 / 1 / 36 (m) | 101 / 1 / 36 (as today) |

**Flagged, level 3** (1.1.1; number 35 px; wraps when the row is under 178 px, that is T under 294)

| T | Row R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|
| 248 | 132 (-46) | **wrapped** | 0 / 12 / 272 (m) | 120 / **70** / 2 / **80** |
| 256 | 140 (-38) | **wrapped** | 3 / 12 / 272 (m) | 128 / **78** / 2 / **80** |
| 264 | 148 (-30) | **wrapped** | 11 / 12 / 272 (m) | 136 / **86** / 1 (text 84 to 87: at most 2) / **58** |
| 280 | 164 (-14) | **wrapped** | 27 / 4 / 96 (m) | 152 / **102** / 1 / **58** |
| 300 | 184 (+6) | one line | 47 / 2 / 52 (m) | 47 / 2 / 52 (as today) |
| 310 | 194 (+16) | one line | 57 / 2 / 52 (m) | 57 / 2 / 52 (as today) |
| 320 | 204 (+26) | one line | 67 / 2 / 52 (m) | 67 / 2 / 52 (as today) |
| 330 | 214 (+36) | one line | 77 / 2 / 52 (m) | 77 / 2 / 52 (as today) |
| 360 | 244 (+66) | one line | 107 / 1 / 36 (m) | 107 / 1 / 36 (as today) |
| 400 | 284 (+106) | one line | 147 / 1 / 36 (m) | 147 / 1 / 36 (as today) |

**Flagged, level 4** (1.1.1.2, and 1.1.1.3 with the long name; number 49 px; wraps when the row is under 192 px, that is T under 329)

| T | Row R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|
| 248 | 111 (-81) | **wrapped** | 0 / 12 / 272 (m) | 99 / **49** / 2 / **80** ; 1.1.1.3: at most 5 / at most 146 |
| 256 | 119 (-73) | **wrapped** | 0 / 12 / 272 (m) | 107 / **57** / 2 / **80** ; 1.1.1.3: at most 5 / at most 146 |
| 264 | 127 (-65) | **wrapped** | 0 / 12 / 272 (m) | 115 / **65** / 2 / **80** ; 1.1.1.3: at most 5 / at most 146 |
| 280 | 143 (-49) | **wrapped** | 0 / 12 / 272 (m) | 131 / **81** / 2 / **80** ; 1.1.1.3: at most 3 / at most 102 |
| 300 | 163 (-29) | **wrapped** | 12 / 12 / 272 (m) | 151 / **101** / 1 / **58** ; 1.1.1.3: at most 3 / at most 102 |
| 310 | 173 (-19) | **wrapped** | 22 / 5 / 118 (m) | 161 / **111** / 1 / **58** ; 1.1.1.3: at most 3 / at most 102 |
| 320 | 183 (-9) | **wrapped** | 32 / 3 / 74 (m) | 171 / **121** / 1 / **58** ; 1.1.1.3: at most 3 / at most 102 |
| 330 | 193 (+1) | **EDGE** | 42 / 3 / 74 (m) | one line: 42 / 3 / 74; or wrapped: 181 / 131 / 1 / 58. Assert the terms and a link of at most 76 |
| 360 | 223 (+31) | one line | 72 / 2 / 52 (m) | 72 / 2 / 52 (as today) |
| 400 | 263 (+71) | one line | 112 / 1 / 36 (m) | 112 / 1 / 36 (as today) |

**Flagged, level 5** (1.1.1.4.1; number 63 px; wraps when the row is under 206 px, that is T under 364)

| T | Row R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|
| 248 | 90 (-116) | **wrapped** | 0 / 12 / 272 (m) | 78 / **28** / 4 / **144** (C9) |
| 256 | 98 (-108) | **wrapped** | 0 / 12 / 272 (m) | 86 / **36** / 3 / **122** (C9) |
| 264 | 106 (-100) | **wrapped** | 0 / 12 / 272 (m) | 94 / **44** / 2 / **100** (C9) |
| 280 | 122 (-84) | **wrapped** | 0 / 12 / 272 (m) | 110 / **60** / 2 / **80** |
| 300 | 142 (-64) | **wrapped** | 0 / 12 / 272 (m) | 130 / **80** / 2 / **80** |
| 310 | 152 (-54) | **wrapped** | 0 / 12 / 272 (m) | 140 / **90** / 1 / **58** |
| 320 | 162 (-44) | **wrapped** | 0 / 12 / 272 (m) | 150 / **100** / 1 / **58** |
| 330 | 172 (-34) | **wrapped** | 7 / 12 / 272 (m) | 160 / **110** / 1 / **58** |
| 360 | 202 (-4) | **wrapped** | 37 / 3 / 74 (m) | 190 / **140** / 1 / **58** |
| 400 | 242 (+36) | one line | 77 / 2 / 52 (m) | 77 / 2 / 52 (as today) |

**C9 erratum (DL-850, 2026-12-18; docs only, no rule changes).** At level 5 with a mouse, W = R - 12 = T - 170; below T = 265 the tile, the gap and the number (24 + 8 + 63 = 95) do not fit in W, so **the number takes a line of its own** and the wrapped link is 56 + 22 n, not 36 + 22 n (A5.27 (iv) measured 100 px at 264 on SCR-05, the same W). The level 5 link heights at T = 248, 256 and 264 are therefore **100, 100 and 100 plain** (was 80, 80, 80) and **144, 122 and 100 with the triangle** (was 124, 102, 80); the cells are marked (C9) above. Boxes, columns and line counts do not change. The heights of A5.29.5 (58 / 80 / 102) are for rows whose first line holds the tile and the number only.

**Date erratum (2026-12-18).** The headings of A5.28 onward, A2.10 to A2.13 and this amendment were dated 2026-12-19 by an error of the relayed instructions; the session clock is 2026-12-18 and they now read 2026-12-18. No content changed.

**Reading the tables.** Every row at or over its limit is "as today": the same column, lines and link height as the print of the test-first run (C2), and the figure line and cost link in columns 3 and 4 as today. The wrapped cells take the Engineer's numbers (A5.26 section 3: the level 4 column is `T - 175` plain; A5.27: the level 5 triangle column is 28 / 36 / 44 px at 248 / 256 / 264, the same three numbers here). **The cell at flagged level 5, T = 248 (column 28 px, "Inv / ent / ed / text") is DEF-229's named cell, on the mouse, and the Lead inherits it with the same acceptance (DL-833 (4), DL-848); it is the one place the "no word in more than two line boxes" term is not asserted, and only at T = 248 to 255.** T = 292 (not in your list) is on the wrapped side at level 4 and 5 and the unwrapped side at level 3, like 280 and 300 beside it; flagged level 3 at 292 is the edge (A5.29.8). T = 340 is the plain level 5 edge.

**What the unwrapped state keeps.** At the limit an unwrapped row has a column of **41 px** (set C), against 36 for SCR-05: the margin is spent here, and it is what makes level 4 at T = 300 a wrapped row (125 px, 1 line, 58 px) where SCR-05's is an edge cell (36 px, 3 lines). So SCR-06 and SCR-05 differ by 5 px at the limits and nowhere else; at the default 320 px they are **the same rows** in the same state, except level 5, which wraps on both (SCR-05 since A5.26; SCR-06 now).

#### A5.29.7 Finger and phones on SCR-06: the cells that change (links in A5.29.4; names 12 px on a 16 px line with a finger, 14 px on 22 on phones)

Only the cells that change or are at an edge are listed; **every other cell of levels 3 to 5, plain and flagged, at T = 300 to 400 with a finger and at 320 and 360 px, is as today**. Heights: wrapped `36 + lh x n` (52 modelled for one line with a finger, **built and read 54, see A5.29.10c**; 58 on phones); unwrapped `max(44, 8 + max(24, lh x n))`. These are modelled (m); the N-prime readings of SCR-06 touch (L3 62.0, L4 42.6 at T = 300; 66.6 and 52.2 at 320; 73.0 and 58.6 at 360, all plain, all unchanged here) agree with the model to 0.1 px.

| Look | Row | R (R - X) | State | Was: column / lines / link | Now: box / column / lines / link |
|---|---|---|---|---|---|
| 320 phone | plain level 5 | 180.6 (-1.4) | **EDGE** | 39.6 / 3 / 74 | wrapped 168.6 / 142.6 / 1 / 58, or as today; link at most 76 |
| | triangle level 3 | 180.6 (+2.6) | **EDGE** | 43.6 / 2 / 52 (DL-858 erratum: the cell reads 43.6 / **3** / **74**, as DL-852 (3) corrected; see A5.29.10b (2)) | as today, or wrapped 168.6 / 118.6 / 1 / 58; link at most **76** (DL-858 erratum; was 60) |
| | triangle level 4, 5 | (-11.4), (-25.4) | **wrapped** | 29.6 / 3 / 74; 15.6 / 7 / 162 | 168.6 / **118.6** / **1** / **58** both |
| 360 phone | triangle level 4, 5 | 187.0 (-5.0), (-19.0) | **wrapped** | 36.0 / 3 / 74; 22.0 / 5 / 118 | 175 / **125** / **1** / **58** both |
| | plain level 5; triangle level 3 | (+5.0); (+9.0) | one line | 46.0 / 2 / 52; 50.0 / 2 / 52 | as today |
| Finger T = 300 (R 176 / 171 / 166) | plain level 5 | (-16) | **wrapped** | 25 / 3 / 56 | 154 / **128** / **1** / **52** |
| | triangle level 3 | (-2) | **EDGE** | 39 / 2 / 44 | as today, or wrapped 164 / 114 / 1 / 52; link at most 54 |
| | triangle level 4, 5 | (-21), (-40) | **wrapped** | 20 / 5 / 88; 1 / 12 / 200 | 159 / **109** / 1 / 52; 154 / **104** / 1 / 52 |
| Finger T = 310 (186 / 181 / 176) | plain level 5 | (-6) | **wrapped** | 35 / 3 / 56 | 164 / **138** / **1** / **52** |
| | triangle level 4, 5 | (-11), (-30) | **wrapped** | 30 / 3 / 56; 11 / 9 / 152 | 169 / **119** / 1 / 52; 164 / **114** / 1 / 52 |
| Finger T = 320 (196 / 191 / 186) | triangle level 4 | (-1.0) | **EDGE** | 40 / 2 / 44 | as today, or wrapped 179 / 129 / 1 / 52; link at most 54 |
| | triangle level 5 | (-20) | **wrapped** | 21 / 5 / 88 | 174 / **124** / 1 / 52 |
| Finger T = 330 (206 / 201 / 196) | triangle level 5 | (-10) | **wrapped** | 31 / 3 / 56 | 184 / **134** / 1 / 52 |
| Finger T = 360, 400 | every cell | (+20) or more | one line | | as today |

**Level 6 and deeper** (modelled, not measured; the same law, from the source): the limit is `112 + 14 x level` plain and `136 + 14 x level` with the triangle. On phones (R 180.6 or 187.0, flat from level 2) a plain row of level 6 or deeper and a triangle row of level 4 or deeper (level 3 at the edge on a 320 px phone) wrap. With a mouse R is `T - 158` from level 5, so a level 6 row wraps below T 354 plain, level 10 below 410 (always wrapped at 400). The first line (tile and number) is then `44 + N` wide as on SCR-05, and **DL-845's Sev-4 number overflow (level 7 to 10, below T 253 to 299) and DL-848's accepted corner (level 6 and 7) are the Lead's too, with the same size: the Lead adds nothing to line 1.** No fixture draws them.

#### A5.29.8 Edge cells, and the caps that replace the state there

The state is a function of the row's width alone (the limits are pixel constants, not font advances), so the only risk at a cell near a limit is a width that is a pixel or two off the model's. **A cell less than 3 px from its limit is an edge: its state is not asserted, every term is, with the line count at most 3 and the link height at most the cap.** Each of the others is at least 3 px from its limit, nearly all at least 4, and is asserted strictly. (The one at exactly 3.0 is the finger at T = 300, plain level 4: R is 171 there by N-prime's reading, not by the model, since A5.13's 44.0 px is a measurement of it, so the cell is asserted as one line.)

| Edge cell | Row width (R - X) | Either state | Link at most |
|---|---|---|---|
| Mouse, T = 340, plain level 5 | 182 (0) | wrapped 170 / 144 / 1 / 58 or one line 41 / 3 / 74 | **76** |
| Mouse, T = 292, triangle level 3 | 176 (-2) | wrapped 164 / 114 / 1 / 58 or one line 39 / 3 / 74 | **76** |
| Mouse, T = 330, triangle level 4 | 193 (+1) | one line 42 / 3 / 74 (the name 1.1.1.2) or wrapped 181 / 131 / 1 / 58 | **76** (140 + 2 for 1.1.1.3, if it has the triangle) |
| 320 phone, plain level 5; triangle level 3; finger T = 300 triangle level 3; T = 320 triangle level 4 | A5.29.7 | A5.29.7 | **76**; **76** (DL-858 erratum; was 60); **54**; **54** |

For the assertions about the **line count of a name whose text is within 2.5 px of its column** (plain level 4 at T = 264 and triangle level 3 at T = 264: the text is 84.2 px in set C and 87.4 in set W against 89 and 86; plain level 5 at T = 280: the text against 84), the count is "at most 2" and the link "at most 80", not equal: these three are the only cells where the line count depends on the font set. Each is wrapped, so every term holds either way.

**The tested widths.** Mouse: 248, 256, 264, 280, 300, 310, 320, 330, 360, 400 (the ten of the request), and 292 where the A5.26 case already uses it. **Every one of them is at least 3 px from its limit, and so strictly asserted, except the three cells above.** Finger: T = 300, 310, 320, 330, 360. Phones: 320 and 360.

#### A5.29.9 The terms, one by one (DL-826 guard: each term judged against itself, with its limit and margin)

| Term | Result | Limit and margin |
|---|---|---|
| **F2-1** every word in at most two line boxes (DL-838 (2) 1) | meets; **one named exception** | at every cell of A5.29.6 and A5.29.7 except flagged level 5 at T = 248 to 255 (DEF-229, accepted, DL-848): a word is broken once at a column of 44 or more ("Invented" is at most 62 px) |
| **F2-2** name column at least 34 (36 +/-2) on the line it is on (DL-838 (2) 2) | meets | unwrapped: 41 at the limit, 34 with one more character in the number; wrapped: 44 or more (flagged level 5 at 264), 28 at 248 only (DEF-229) |
| **F2-3** the status icon and the triangle on the name's line, inside its vertical span, never alone (DL-838 (2) 3) | meets, by arithmetic | the wrapper's outer size is 0 on line 2 at every width: `8 + 18 - 26` plain, `8 + 42 - 50` with the triangle; `W` is at least 78 from level 5 and 134 on phones and with a finger, over the name's padding |
| **F2-4** no overflow, clip or sideways scroll (DL-838 (2) 4; A5.26 T1) | meets for the wrapped rows | the name's box is the line (R - 12) and the sub-lines end at the line's right edge; page, body, the tree's scroller and every ancestor `li` read at most 1; `treeBoxProblems` is empty except for the DEF-224 cost-link exception, which stays as DL-825 (5) decided (A5.29.12) |
| **F2-5** (SCR-06's own) the cost line is the same cost line | meets | the count, the "Quantity 0" mark, the figure and "View cost details" keep their text, order, weight, colour, numerals and heights (sub-line 1: 24 on one line, or 44 / 42 / 36 when the figure drops, with a mouse / on phones / with a finger; the cost link: 24 with a mouse, 44 otherwise; **DL-858 erratum: this read "24 / 42" for every look, and the 42 is the phones' height only; see A5.29.10b (1)**); in a wrapped row they start at the name's left edge (link left + 4, +/-1) and end inside the row's content box (the cost link's right edge, and the figure line's, at most the row's right edge less its computed padding-right, +1; **DL-854 erratum: this read "the link's right edge - 8", which came from SCR-05's 8 px padding; the SCR-06 row has none**); in an unwrapped row they start where the name starts, as today |
| T8 bytes | meets | **0 B of JS**; `/estimates/[code]` 196,963 B, 37 B of room (RISK-060) |
| T11 an unchanged look keeps its heights and positions | meets | an unwrapped row is as today; a row changes if and only if it wraps (below the limit), and it is listed above |

#### A5.29.10 Tests (test-first; the failing tests come first; DL-843's conditions, written in from the start)

**Cases.** (1) **Mouse, SCR-06, T = 248, 256, 264, 280, 292, 300, 310, 320, 330, 360, 400**, plain levels 3, 4 and 5 (rows 1.1.1, 1.1.1.2 and 1.1.1.3, 1.1.1.4.1) and, if the fixture can produce a refused Recalculate on the deep estimate (the A5.27 case's blocked Calculate is the model), the rows with the triangle. (2) **Finger**, 1024 x 768 and 1366 x 768, T = 300, 310, 320, 330, 360. (3) **Phones**, 320 x 640 and 360 x 800, the drawer open. (4) **A CSS unit test** (C7). (5) **Unchanged, no edit:** the A5.26 to A5.28 cases of SCR-05, SCR-07, the 768 to 1023 px cases, SCR-06's A5.13 numbers at T = 300 (63.0 and 44.0), and SCR-06 at the default 320 px for levels 1 to 4 (the level 4 column 56 px, 2 lines, 5 on 1.1.1.3, are **kept** and asserted at 320 in the new case).

**C1, the line count is equal.** At every asserted cell of A5.29.6 and A5.29.7 the count equals the table; "at most" only at the edge cells, the three line-count cells of A5.29.8, the long name 1.1.1.3 (at most 3 where the column is 73 or more, at most 5 from 49, link at most 102 and 146) and the first-print cells that the PR body lists.

**C2, unchanged cells from the first run.** Every "as today" cell is taken from the print of the test-first run on `cc89d87b`'s CSS and asserted afterwards at +/-1 px (box, column, link) with an equal line count. That includes the level 4 cell at 320 px (56.0 px, 2 lines, 52 px).

**C3, the boxes.** Wrapped: box = R - 12, column = box - 26 (plain) or box - 50 (triangle). Unwrapped: box = column. The values are in the tables.

**C4, height caps** at the edge cells (A5.29.8): 76, 76, 76, 76, 54, 54 (DL-858 erratum: the fourth, the 320 phone's triangle level 3, was 60).

**C5, the comment** above the block in `globals.css` states the reach (every look; SCR-06's rows only; the row's own width) and replaces the sentence of the A5.26 block that says "the Lead's row ... not reached" with "the Lead's row is the A5.29 block's". DEF-229's named exception stays the mouse's alone.

**C6, preconditions (DEF-231, DL-840).** Before any reading, each mouse and finger case **polls until the tree column's width equals the stored (or shown) value** (`columnWidth(page)` equal to it), each phone case waits until the drawer is open, and **each case asserts that the rows it reads were found** (the slNo list of the level equals the expected list, and the count is greater than 0 for every form it measures, plain and triangle). A case that cannot find its rows fails; it never passes with an empty loop.

**C7, the CSS is pinned** by a unit test that reads `globals.css`: 18 `@container (width < Npx)` blocks, N = `112 + 14 d` for d = 3 to 10 (plain) and `136 + 14 d` for d = 1 to 10 (triangle), a `:where()` chain of d `[data-part-row]` in each, the five consumer rules, and no `var()` in a block's prelude. No file under `src/**/*.tsx` changes, so the markup pins (`review-tree-rows.test.ts:64`, `tree-node-markup.test.ts`) pass untouched.

**C8, the prints.** Each case prints one line per row: `[F-2] SCR-06 <look> <T> px <slNo>: box, column, lines, link, state`. The modelled values are fixed from the first CI run at +/-2 (DL-843 (5)): a difference over 2 px, or a failing term, stops the PR and comes to me; a visible change beyond the wrapping is the coordinator's ONE question (A5.29.12).

**What the developer must expect to change (red first, by design; list each in the PR body with the rule that makes it change):**

1. **DEF-231's case** (`estimate-tree-deep-rows.spec.ts:533-559`, "DEF-226 (A5.26 baseline): SCR-06 ... 56 px"). It is **replaced**, not only tightened: its claim "the level 4 name column stays 56 px at 248 to 320" was never measured at the stored width (DEF-231) and #1150 shows it false (0 to 36 px below 300). The new case is C6 plus the A5.29.6 values: `await columnReady(page)` is followed by the poll on `columnWidth(page)` equal to the stored value (the step #1150's case has at `estimate-tree-deep-rows.spec.ts:565` at `36188c84`), then `rows` are read; it asserts `level-4 rows with a name in ROWS.names` map to `['1.1.1.2', '1.1.1.3']`, that the level 3 and level 5 rows exist, prints, and then asserts the table. 56.0 px, 2 lines (5 on 1.1.1.3) stay asserted **at 320 only**.
2. **DEF-227 (a), A5.21** (`estimate-tree-width-touch.spec.ts:309`, lines 337 and 338): the count-only rows 1.1.1 (level 3) and 1.1.1.4 (level 4) are wrapped at 248 and 256 (level 3) and at 248, 256, 280 and 290 (level 4), so **the count is on one line at every one of the four widths** (room `R - 12`, not `T - 203` and `T - 238`); the `levelThree` expectation `value < 250 ? 2 : 1` becomes 1 (level 3 at 280 and 290 stays one line), the `levelFour` expectation `value < 285 ? 2 : 1` becomes 1, and the `room < 24` hang clause is no longer reached at these widths. The ten-digit figure (b) has more room, not less.
3. **WITHDRAWN (DL-854 erratum; a premise error).** This item said that the four look cases (`:251`, `:255`, `:259`, `:269`: A at 360 and 320 px, M, U) read SCR-06's level 5 row. Their fixture has 11 rows and no level 5 row, so they **stay unchanged**: no row there crosses a limit at the default width (the smallest margin is 12.6 px, the 320 px phone, plain level 4). The PR body maps each look (A at 360 and 320, M, U) to the new case cell that reads level 5 at the same look, with every term; the look cases print their rows, and a margin under 2 px at any of them comes to master (DL-854 (1a), (1b)).
4. **`costLinkExceptionHolds`** stays as it is (DL-825 (5)): the exception is for the unwrapped rows the cost link still overflows; it is not removed or narrowed in this PR (A5.29.12).

**DEF-231's baseline, and QA's N-1 to N-4** (`docs/07-qa/def-231-hydration-wait-audit.md`). I agree with the audit and rule which belong in this PR:

| Item | In this PR? | Why |
|---|---|---|
| The baseline case (D-4) | **Yes, replaced** (item 1 above) | It is the case F-2 changes, and its two missing preconditions are C6 |
| **N-1** (`expectRoomForTheMouse`, `estimate-tree-width-touch.spec.ts:355-364`: add `expectWidth(page, Number(value))` after each `loadWith`) | **Yes** | One line, same file as item 2; both SCR-06 readings there (client 198, 206) are width-dependent, and the rows are wrapped now |
| **N-2** (DEF-227 (a), `:309`: the same `expectWidth` after `loadWith`) | **Yes** | Same file, same edit as item 2; at 290 px the line terms equal the default's, so the width is the only thing that discriminates |
| **N-4** (let `loadWith` take the width the handle must show) | No | The audit itself says it is not needed once N-1 and N-2 are done; the clamps make the shown value differ from the stored one below 300 with a finger and at 240 to 247, so a helper change is a larger edit than two lines |
| **N-3** (W-3 expects the default after a bad value) | No action | Covered by the parser's unit test and by W-2 in the same file, as the audit says |

A recommendation, not a condition (DL-843's own for level 6): add **one plain level 6 row and one row with a two-digit segment** (for example 1.1.1.10, a 6-character number at level 3) to the deep fixture. The first tests the one plain change that no case covers (phones, level 6); the second tests the margin of A5.29.3 (34 px at the limit with one extra character), which nothing tests today.

#### A5.29.10a Restated terms (DL-854 erratum, 2026-12-18; docs only; the premises below were wrong or incomplete, the intent of each term is kept)

- **F2-5, the right edge (DL-854 (3), (3a)).** The "- 8" came from SCR-05's link (8 px right padding). SCR-06's row (`review-tree-row.tsx:86`, `grid ... gap-x-s-2 pb-s-1`) has no horizontal padding, so its content edge is its right edge. The term is: **the cost link's right edge, and the figure line's, at most the row's right edge less the row's computed `padding-right`, +1**; the case prints that padding, so a later padding is not missed. F2-4 (no sideways scroll) stays at every cell, and `costLinkExceptionHolds` (DEF-224) is unchanged for unwrapped rows.
- **(5a) Count edges in one-line rows.** In an unwrapped (one-line) row the count's left and right edges are **pinned to the before-print +/-1** (F2-5's "an unwrapped row's cost line is as today"), not left unasserted; A5.9's hang is what the before-print records.
- **(6a) Where the figure line starts.** F2-5's start term is on the **figure line** (sub-line 1, `line1.left`), not on the figure's text: in a wrapped row **`line1.left` = the row link's left + 4 (+/-1)**. In every row the figure stays inside the row (its left at least the link's left - 1). The figure's left edge is pinned to the before-print +/-1 in unwrapped rows and to the first print after the CSS +/-2 in wrapped rows; a figure wider than its room hangs left by A5.9, and that hang is the pinned value.
- **(7) Triangle rows on a Draft have no cost line.** A Draft has no cost-details line, so the triangle rows of the fixture (three blank Parts on a Draft and a refused Recalculate, ED-25's set-up) are read without one: they assert F2-1 to F2-4, the boxes and the columns, and F2-5's cost-line terms are exercised on plain rows only; the unit test (C7) pins that the consumer rules are the same for both forms. No triangle can be produced on the long-name row 1.1.1.3, so C10's 1.1.1.3 guard is withdrawn for the triangle form only. Each case asserts that its triangle rows were found at every level it reads (C6). Whether a triangle and a cost line can show on the same row in the product is QA's question at N-double-prime.
- **(8a) The DEF-234 target-size floor** is **at least 24 - 0.01** (a float guard only), not 23.5: the fix sets a 24 px minimum height, which renders 24.0, and a 23.5 floor would pass a 23.6 px target that fails SC 2.5.8. The case prints the heights.

#### A5.29.10b Errata (DL-858, 2026-12-18; docs only, no rule changes, no value moves; master's rulings on #1156, run 50317599306)

The three below correct premises of this ruling or of DL-850 and DL-852 that were wrong or incomplete. Every value the build prints is unchanged and meets every term, so none of them is a re-pin (DL-826).

1. **F2-5, sub-line 1's height is per look (DL-858 (1), (1a)).** DL-850's F2-5 and A5.29.5 gave one height for a dropped figure, 42 px, for every look. That is the **phones' height only**. Sub-line 1 is:
   - **24 px** when the count and the figure share one line, in every look (their vertical centres are within 2 px);
   - when the figure drops below the count, the look's two-line height: **44 px with a mouse, 42 px on phones, 36 px with a finger**.

   The 36 is the finger's two-line height, **not a touch-target height**. The same rows read 24 where the count and the figure fit on one line. The tallies in #1156's run, read against the before-print (run 50307863847): 24 in every look; 44 with a mouse in 37 cells, 42 on the phones in 7, 36 with a finger in 32. The term is therefore: sub-line 1 is **24 +/-1 with the count and the figure on one line, or the look's two-line height +/-1 with the figure's top at or below the count's bottom - 1**; a row with no count or no figure is 24 +/-1. This is stricter than the "at least 38" that was tested, which had no upper bound and was wrong for a finger. The cost link's heights (24 with a mouse, 44 otherwise) are unchanged. The unwrapped cells keep their before-print pins (DL-854 (5a), (6a)).
2. **A5.29.8, the 320 phone's triangle level 3 cell has a cap of 76, not 60 (DL-858 (2), (2a)).** The cell (1.1.6, a Draft's blank triangle row) is in the one-line form: R is 180.6, the limit is `136 + 14 x 3 = 178`, margin 2.6 px. It reads **box and column 43.6, 3 lines ("Invent / ed / text"), link 74**, the same as every other three-line edge cell, so its cap is **76** like theirs. The 60 (A5.29.7, A5.29.8's table, C4) came from DL-843 (6)'s modelled cell (2 lines, link 52), which DL-852 (3) had already corrected to 3 lines and 74; the correction was not carried to this cap. The cell is pinned as DL-852 (3) pinned it: lines equal (3), box and column 43.6 +/-1, link 74 +/-1. If the row is ever in the wrapped form (link 58), R has moved and the case comes to master. The finger's edge cells (T = 300 triangle level 3, T = 320 triangle level 4) read their cap of 54 exactly: 54 is the finger's wrapped link, a reading over it is a moved row, and it comes to master.
3. **The "clear at the page's top" premise is withdrawn (DL-858 (3), (3c)).** DL-852 (d4) asked that the cost-details link be clear of every sticky bar at the page's top as well as at the scan's position, on the assumption that the row line sits above the fold at 768 px. It does not: at load the link is partly under the review bar. A link under a sticky bar **while the page is at rest** is not a WCAG failure. SC 2.4.11 (Focus Not Obscured, minimum) is checked on the **focused** control: it fails only when the focused link is entirely hidden, and partly hidden is SC 2.4.12 (AAA) (DL-358). The check that stands is DL-858 (3c): from scroll 0, Tab to the link and assert it is fully clear of every `[data-sticky-bar]` and inside the viewport, which the product's `scroll-padding-bottom`, set from the measured `--sticky-bottom`, is there to give. **This ruling and ux-spec.md never stated that premise.** Neither file says "clear at the page's top" or sets an overlap check at load (searched for both; the spec's SCR-06 paragraphs and A5.29 are silent on it), so there is no sentence in them to withdraw; the withdrawal is of DL-852 (d4) alone. What the files do say is consistent with DL-858: the card's lowest part is under the bar at scroll 0 and that is not a card fault (A3.8), TL-14 asks that focus is never under the sticky bar (WCAG 2.4.11), and ux-spec UX-14 records the sticky offsets and `scroll-padding` that serve it.

#### A5.29.10c Erratum (ux-expert, 2026-12-19, from the N-double-prime re-check `n2-recheck-2026-12-19.md` and master's DL-896 follow-up; docs only, no rule changes, no value moves in the build)

A5.29.7 and A5.29.4 model the finger's wrapped link at `36 + 16 n`, **52 for one name line**. A5.29.10b (2) already says, correctly, that the finger's edge cells read their cap of **54** and that "54 is the finger's wrapped link". The two texts disagreed. The build is the evidence: every wrapped finger link with one name line reads **54** (SCR-06 at T = 300, 310, 320, 330, plain level 5 and triangle levels 3 to 5; SCR-05 the same under A5.28), at 1024 and 1366, set W fonts, 2 px over the model and inside the plus or minus 2 tolerance. Rule: **the finger's wrapped link with one name line is 54 px; 52 in A5.29.4 and A5.29.7 is the model and is read as 54.** A test of that cell pins 54 plus or minus 1; the unwrapped two-line cells keep 52 (as today), which is what they read. The two-line and three-line wrapped finger links (modelled 68 and 84) were not read at this build, so no value is given for them; if a case reads 70 or 86 it is the same 2 px and not a moved row. No other value in A5.29 changes.

#### A5.29.11 Accessibility, and the effects of the container

- **Name, order, focus.** The link's accessible name (`aria-label`, "Sub-Assembly 1.4 Top cover, ...") is unchanged; the DOM order is unchanged, so the reading and tab order are; the selected row keeps `aria-current` and its fill and 4 px bar now over both lines; the focus ring is the link's own outline, which a container of `inline-size` does not clip (it applies `contain: layout style inline-size`, not `paint`).
- **Target sizes (WCAG 2.5.8).** The link is at least 44 px (finger, phones) or 36 px (mouse) high and taller when wrapped; the cost link is 44 px with a finger and 24 px with a mouse, as today; the wrapped row has no new control.
- **Reflow and zoom (1.4.10, 1.4.4).** The limit is on the row's own width, so a larger text size or a 400 percent zoom (the row narrower in CSS pixels) wraps more rows, never fewer; nothing scrolls sideways (F2-4). **Text spacing (1.4.12):** a taller line grows the link; nothing is clipped.
- **What `contain: layout style` changes.** The row becomes the containing block of its absolutely placed descendants and a stacking context. The only absolutely placed descendants are the `sr-only` spans (a 1 px box, no offset set, clipped), whose static position is unchanged; there is no `z-index` or `position: sticky` inside a row, and the toolbar, the arrow and the nested list are outside the row's element. No visible effect, and no test pins it.
- **Hydration.** Pure CSS: the first (server) paint at the 320 px default is already wrapped where it should be, and the stored width then applies at hydration without a flash of the unwrapped form. The DEF-231 wait is for the test, not for the page.

#### A5.29.12 What this replaces, risks, issues for other roles, and the one question

**Replaces.** A5.26 section 3's "the unchanged SCR-06 baseline: 56.0 px at every width, 2 lines, 5 on 1.1.1.3" and the sentence "SCR-06 ... not touched" (A5.26, "Not touched, tests unchanged"): both are withdrawn for the Lead's tree, as DL-840 withdrew DL-829 (5). The 56.0 px figure is true at 320 px only.

**Sev grade.** F-2 itself: **Sev-3, fix before G8** (the name reads one letter a line below 300 px with a mouse and at the default 320 px for a fifth-level part; no data is lost or hidden; a wider tree is the workaround). Residuals, all **Sev-4**, none new in kind: (i) a row whose number has two more characters than the one-digit model (a number such as 1.12.13.4 at level 4) has a 27 px column at its limit instead of 41; the unwrapped column is then 27 to 34 px, in no case one letter a line. An exact fix would need the number's width in CSS (a custom property from the markup: JavaScript bytes, RISK-060). (ii) With no status icon yet (the tree is unread or its read failed) a wrapped row has an empty third line of 4 px. (iii) The deep-row overflow of A5.29.7. (iv) DEF-229's cell.

**Issues for other roles.**

- **reviewer-performance / developer:** each row is now a container with 18 `@container` blocks to evaluate. Dragging the tree's resize handle changes `--tree-w` on every move, so every row's queries are evaluated each frame; that is cheap for the 11 rows of the fixture and should be measured with **500 rows** (the size the island was tested at) before G8. If it costs, the blocks for levels 8 to 10 (rows that are always wrapped below a mouse T of 380) can be dropped first, then the plain blocks of level 1 to 2 (already omitted). I do not rule the measurement; I flag it.
- **qa-engineer:** the SCR-06 refused-Recalculate fixture. If the deep estimate cannot produce the triangle rows on SCR-06 in the test, the triangle cells are covered by C7 (the CSS) and by SCR-05's A5.27 case (the same arithmetic) and the PR says so; that is a coverage gap to list, not a reason to delay the plain cells.
- **ux-expert (me), post-G8 docs PR #1127:** the mock-up `SCR-06.html` and the ux-spec get a "narrow tree" note and a wrapped-row frame (the delivery lead has no frame of it today).
- **developer:** `costLinkExceptionHolds` (DEF-224) is untouched; whether the wrapped rows make the exception unnecessary is a measurement for the first CI run (the case prints `treeBoxProblems`); do not narrow the exception in this PR.

**The one question (non-blocking; my default applies and the ruling stands unless the coordinator says otherwise).** In a wrapped row, the figure line (count, "Quantity 0", figure) and "View cost details" start at the name's left edge, under the tile, **not** under the number: is that acceptable? It is the Lead's row exactly as the Engineer's wrapped row with the cost line added, it keeps LT-2's rule "the second line starts where the name starts", and the only other place for it is the 34 px that the cost line has today (the 12-letter column of the readings). The delivery lead sees the cost line move left in a row that has wrapped, and nowhere else.
