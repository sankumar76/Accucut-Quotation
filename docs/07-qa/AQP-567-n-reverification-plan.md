# AQP-567 (DEF-200, PR #1115): which hand checks it can affect, and what QA re-verifies on N

> **Written 2026-12-15 by qa-engineer, early, on PR #1115's diff** (head `6b9fba3498855e25c3e8086e0b31522ec6785882`, base `master` `4ccfe42c`), under DL-780 (a5) (ii) and (a1) (i). Read only: no browser, no build, no E2E, no Lighthouse. "N" is #1115's squash commit on `master` (DL-780). This is a plan; the re-verification itself happens on N's push CI.

## 0. Result in one line

**No redo of H-1, H-2 or H-3 on the hosted preview is needed.** Their markup changes in two small ways on the Lead's and the Engineer's trees, and neither is something those checks look at. The one screen whose markup changes in a way a person can see (the cost view's tree column) is in none of H-1 to H-12. A one-minute look there is advised, not owed (section 3).

## 1. What #1115 changes, by component (7 files, all `src/components/` and `tests/unit/`)

| Component | Change | Who draws it |
|---|---|---|
| `cost-details.tsx` | `<Suspense fallback={null}>` around `CostTree` only | Cost view `/estimates/[code]/costs/[slNo]` |
| `cost-tree.tsx` | sprite icons, one sprite per page, open-row look written on that row alone, shorter rows | Cost view only |
| `icon-sprite.tsx`, `node-kind-sprite-icon.tsx` (new) | `<use href="#id">` icons instead of inline lucide SVG | Imported by `cost-tree.tsx` only (git grep on the head) |
| `node-kind-icon.tsx` | `TILE`, stroke width and tint map are now exported; the component itself is unchanged | Workspace row, add-node menu, tree legend, Lead review rows |
| `parts-tree-list.tsx` | (1) new optional `readOnlyArrow` prop (only the cost view passes it); (2) the empty arrow cell of a **leaf** row has a shorter class; (3) the child list `<ul>` writes its `id` only when the tree can open and close | **Every** tree: cost view, Lead review page (first paint and island), Engineer workspace |

## 2. H-1, H-2, H-3: is the markup the check looks at unchanged?

**Method (no browser).** The master side is `git archive 4ccfe42c src`, the head side is the def200 worktree at `6b9fba34`. A test-local `renderToStaticMarkup` comparison, kept in QA's scratch area and not committed, drew the same invented trees (Main Assembly, Sub-Assembly, Part, Fastener, 3 levels, one closed branch, one warned row) from both sides and diffed the HTML tag by tag. It ran once per side with vitest (config and test outside every worktree). The targets were `NodeKindIcon` (4 kinds, named and unnamed), `TreeLegend`, `StatusLegend`, `PartsTreeList` (read-only, read-only with a toolbar slot, interactive open, interactive with a closed branch), `TreePanel` (workspace, editable and not, and the review mode), `ReviewTree` (the Lead's page: edit and not, state none and out-of-date, a selected row, a warned row, completeness marks) and `CostTree`. The CI run on the exact head (`49512035002`: all 7 jobs success, including E2E shards 1 to 5 of 5) is the second source.

| Target | Master vs head |
|---|---|
| `NodeKindIcon` (8 renders), `TreeLegend`, `StatusLegend` | **Byte-identical** |
| `PartsTreeList` interactive (the workspace shape), `TreePanel` (workspace, both), `TreePanel` review mode | Identical except **one** line: the empty arrow cell of a leaf row (delta A) |
| `PartsTreeList` read-only, `ReviewTree` (4 variants) | Delta A, and the child `<ul>` has **no `id`** (delta B). Nothing else |
| `CostTree` | Different (sprite, open-row classes, 11,467 B to 9,235 B for 6 rows); see section 3 |

**Delta A (leaf arrow cell).** `flex min-h-(--control-h) w-(--control-h) shrink-0 items-center justify-center fine-wide:...` becomes `min-h-(--control-h) w-(--control-h) fine-wide:...`. The cell is an empty, `aria-hidden` span and a direct child of the row's `grid`, so it is blockified whatever its `display`; `shrink-0` has no meaning on a grid item and `items-center justify-center` has nothing to centre. The size classes, which fix the box, are kept. Unit tests that guard this: `parts-tree-card.test.ts` ("gives the empty cell of a leaf row the same size") and `cost-tree-payload.test.ts`. E2E: `estimate-tree.spec.ts:743` "a leaf keeps the space".

**Delta B (`<ul id="parts-tree-branch-...">`).** Written only for an interactive tree (the workspace), where the arrow button's `aria-controls` points at it; a read-only tree (the Lead's review rows, the cost view) has no button that points at it. `git grep` on the head finds no selector, script or test that reads that id in a read-only tree (`parts-tree-card.test.ts:87` uses the interactive tree, which still has it). `aria-controls` ids appear in no screen-reader announcement and no axe rule that needs them.

### Verdicts

| Check | Verdict | Why |
|---|---|---|
| **H-1** (DEF-152 E1/E2, iPhone and iPad, the Lead's review page: leave dialog, drawer, Back and Forward, title versus address) | **Changed but not observable by the check.** QA's call under DL-780 (a5) (ii) | It acts on a row press, on Back and Forward and on typed text. The leave guard, the drawer and the island code are not in the diff. The only markup change on that page is A and B above: an empty cell's classes and an id nothing reads. E2E cases for this behaviour (`estimate-review-tree-area.spec.ts`: DL-555, QLT-01, QLT-20 groups) will be read on N. A real device run proves iOS behaviour that no markup comparison can; since the iOS-specific code is untouched, I do not ask for a repeat |
| **H-2** (A9 row toolbar on the Lead's tree: only the pointed or open row, no jump) | **Changed but not observable by the check.** | The toolbar slot, the `group/row` grid, the row link and `renderToolbar` are unchanged (master and head are identical there). A grid item with `min-h` and `w` and no content sizes the same with or without `flex`, so no row can move. No second toolbar can appear: nothing about visibility changed. Guarded by `estimate-review-tree-area.spec.ts` LT-5 and `estimate-tree-names.spec.ts` TS-1 to TS-6, TS-9 ("moves nothing") |
| **H-3** (A1 reading at 3 widths, legends at 100 % and 200 %; A2 kinds by symbol alone, Windows high contrast; A3 touch drag of the tree width) | **Changed but not observable by the check.** | The tile, the glyph, the tint, the open row on the Lead's and the Engineer's trees, both legends and the resize handle are byte-identical (the `NodeKindIcon` and legend rows above; `tree-row-face.tsx`, the review row files and the resize files are not in the diff). The open-row look change is in `cost-tree.tsx` only, so A1 step 2's "darker open row with a thick bar" is not touched on the screens A1 uses (the Lead's estimate page and the Engineer's workspace). A3 acts on `tree-column.tsx` and the resize handle, not in the diff |

**Caveat, stated plainly.** This is a markup and CSS-reasoning argument backed by green CI on the head, not a pixel proof. Delta A is the only one that touches layout, and I rest it on the grid-item rule. If master wants that closed harder than reasoning, the cheapest proof is N's own E2E geometry cases read by name (section 4), not a device look. I did not run any E2E locally.

## 3. What does change visibly: the cost view's tree column (in no hand check)

H-1 to H-12 do not include a hand look at `/estimates/[code]/costs/[slNo]`. A1 to A3 start from the estimate page. On the cost view, the four kind glyphs and the branch arrow are now `<svg><title/><use href="#node-kind-..."/></svg>`; the shapes are written once in a hidden sprite (`aria-hidden`, 0 x 0, absolute). The unit test pins that they are the same lucide lines at the same stroke (1.75), size (18 px), `currentColor`, with `role="img"`, `aria-label` and `<title>` kept. Things a browser could still do differently, which no unit test sees: a sprite `<use>` in **Windows forced colours** (A2 step 2 is the kind of look that would catch it), the open row's bar together with the focus ring, and the tree appearing slightly after the rest of the page while it hydrates (fallback is `null`, so a shift is not expected; CLS is read from Lighthouse under DL-780 (a4) (ii)).

**Advice (not a DL-713 redo):** if the delivery lead deploys N to the preview for any other reason, a one-minute look at the cost view's tree at 1366 px with Windows high contrast on then off (the A2 step 2 look, on that page). It is not owed and not a condition for N to become the frozen head.

## 4. Re-verification on N under DL-780 (a1) (i)

Read from **N's `master` push CI** (the regression of record), by name, one case at a time, pass or skip (a skip is read against H-12's by-design width gates). Axe means `expectNoAxeViolations` from `tests/e2e/support/design-system`, run in the case named.

Note on keys: DL-780 and the code comments call the cost view's tree column "AQP-452". In Jira, AQP-452 is DEF-095 (SCR-05 header). The tree column is DEF-113, **AQP-469** (Done). I cite both so the reader can find it. See section 6.

| # | Area | Jira keys and ACs / checks | Automated cases to read on N | Axe |
|---|---|---|---|---|
| 1 | **Cost view tree column** | AQP-469 (DEF-113; code label AQP-452, conformance C-07-01); the layout rulings the tests cite as AQP-491 (DEF-136/137: AQP-493, AQP-494); AQP-496 (RO-18 "View inputs"); NFR-002 (no figure in the tree) | `cost-details.spec.ts`: "AC-1: six panels ..." (tree column: link per row, `aria-current`, closed panel below 1024 px, 320 px column, no figure); "AC-9: a calculated row ... axe finds nothing"; "cleared and not calculated: ... axe finds nothing"; "AC-8 (NFR-002)". Unit: `cost-details-tree.test.ts` (all), `cost-tree-payload.test.ts` (A: one complete Suspense boundary, tree after the page; B: bytes, no id, sprite, same lucide lines, 1,150 B per row) | Yes: AC-9 (two cases) at 3 widths |
| 2 | **Lead and Admin review page tree and row toolbar** | AQP-540 (DEF-174: LT-1 to LT-7, legends, status icon, even rows); AQP-488 (DEF-131: ED-22, ED-25, ED-27, ED-28, ED-34, ED-37, ED-32 by hand = H-2); AQP-405 AC-1 to AC-4 and AQP-406 (row actions, reorder, through the review mode of `TreePanel`) | `estimate-review-tree.spec.ts`: ED-22, ED-25, ED-27, ED-28, ED-34, ED-37 (+ menu open), ED-37 (delete dialog), "DEF-174: the row's status icon ... legend names the four statuses", "even rows", "surface treatment", "form block is a card", "the Engineer's parts tree keeps its geometry". `estimate-review-tree-area.spec.ts`: LT-6 (editable and approved, per width), LT-5 (toolbar, foot, legends), DEF-176 tab order, DL-555, QLT-01, QLT-02, QLT-05, QLT-20 groups. `estimate-review-first-paint-move.spec.ts`. `estimate-review.spec.ts` (legend and tree toggle). Unit: `review-tree-*.test.ts`, `parts-tree-markup.test.ts` | Yes: ED-37 x2, DEF-174 status legend, LT-6 x2, "surface treatment" |
| 3 | **Engineer workspace tree** | AQP-404 AC-1, AC-4, AC-5 (nested lists of links, kind icon with its name, **a leaf keeps the space**, arrow open and close); AQP-405 AC-1 to AC-4, AQP-418, AQP-419; AQP-406 AC-1 to AC-9; AQP-448 TB-1 to TB-6; AQP-426 AC-1 to AC-13, AC-15 (tree width); AQP-424 (DEF-081 look) | `estimate-tree.spec.ts` (AC-1, AC-2; AQP-404 AC-1, AC-4 (axe) and AC-1, AC-5; AC-3 x3; AQP-405 group; AQP-419 rule P; AQP-448; AC-6; AC-9 "the screen"; AQP-406 group; QLT-02). `estimate-tree-names.spec.ts` (NAME-1 to NAME-4, KIND-1; TS-1 to TS-8; TS-9, TS-10, TS-16 axe; DEF-133, DEF-153). `estimate-tree-width.spec.ts` (AC-1 to AC-15; axe at 240 and 400 px). `estimate-tree-plus-menu.spec.ts` (`NodeKindIcon` in the add menu). Unit: `parts-tree-card.test.ts` (leaf cell, indent step), `tree-node-markup.test.ts` | Yes: AQP-404 AC-4, AQP-405, AC-3, AC-6, AC-9, AQP-406, TS-9, AC-15, AC-11 |
| 4 | **Tree legend** (kinds and status) | AQP-424 (DEF-081: legends without a visible title); AQP-540 (DEF-174: Row status legend); AQP-404 AC-1 ("a legend names the four") | `estimate-tree.spec.ts` AQP-404 AC-1, AC-4 case; `estimate-review-tree.spec.ts` DEF-174 status-legend case; `estimate-review-tree-area.spec.ts` LT-5 (legends under the foot); `estimate-review.spec.ts` legend assertions | Yes, in the same cases as 2 and 3 |

**Also under (a1), as DL-780 sets:** (ii) **H-12**: the skip count is the same 98 by design, or each new skip is explained, read from N's log against each case's skip condition; (iii) the CSP lines come from the controls only. The Stage 11b figures for `/estimates/[code]` (196,900 B against 197,000 B), `costs/[slNo]` and `export` are master's own reading (a3). I add one point for that reading: `parts-tree-list.tsx` is shared client code on `/estimates/[code]`, and #1115 adds a prop and a conditional there, so that route's byte count is where a surprise would show.

**Not repeated on N:** the four final-review reports, closed defects, and G8 conditions not tied to product code (DL-780 (b3)).

## 5. What I need from others

- **master:** a ruling that H-1, H-2 and H-3 stand on this reading (DL-780 (a5) (ii)). If master prefers the stricter reading ("affected unless the markup does not change"), the reason on file is that two lines change and neither is observed by the checks.
- **delivery lead:** nothing, unless they want the optional cost view look in section 3.

## 6. Issues for other roles (records)

- **Keys:** DL-780 and the code and test comments name the cost view's tree column "AQP-452" and its layout rulings "AQP-491". Jira's AQP-452 is DEF-095 and AQP-491 is DEF-134. The tree column is DEF-113 (AQP-469, Done); DEF-136 and DEF-137 are AQP-493 and AQP-494 and are still **To Do** in Jira although their rulings are asserted by passing E2E cases. Owner: scrum-master for Jira status, developer for the comments. Not changed by QA.
- **Reach:** the leaf-cell and `<ul id>` changes in `parts-tree-list.tsx` reach the review page and workspace trees, which the DEF-200 file's options A and B did not name. Reviewer-quality may want to confirm they are intended.

## 7. Limits

No browser of any kind was used. The comparison is of server-rendered markup; computed layout, forced-colours painting and hydration timing are argued from the code, and are confirmed only by N's CI and by Lighthouse under DL-780 (a4). Nothing here was run against a shared environment. No `.env*` file and no `.xlsx` file was opened.
