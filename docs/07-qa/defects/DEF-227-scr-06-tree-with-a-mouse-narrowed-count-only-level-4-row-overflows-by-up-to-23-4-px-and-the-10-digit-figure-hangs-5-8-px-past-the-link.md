# DEF-227: SCR-06 Lead review tree, with a mouse and a narrowed tree: a count-only level-4 row overflows its room by up to 23.4 px (240 to 263 px), and the 10-digit level-4 figure hangs up to 5.8 px past the link's left edge (below 245.8 px) (Product, conformance; Sev-3, fix before G8)

| Field | Value |
|-------|-------|
| Story / AC | STORY-CR01.3E, the resizable parts tree panel (AQP-426), and the SCR-06 Lead review tree. Shared list: also SCR-05 and SCR-07 for any tree with figures and counts. UX-AC-15.6 (the 240 to 400 px range) is touched by the closure of (b). |
| Severity | **Sev-3 Moderate**, graded by master in DL-821 (3): item (a) is the same class as LV-3 (a figure past its mark) and SE-2 (a control past its row); item (b) is Sev-3 by the same class (LV-3's 7.6 px case stayed Sev-3). Sev-2 only if a reading shows the count cannot be read whole even after scrolling, or that the page scrolls (DL-817 (3) (i)); no such reading exists. |
| Priority | **P2 (Jira Medium).** Placement: **fix before G8** (DL-810, DL-811 (1)). It does not hold the deep-rows fix PR, DEF-223's close or N-prime (DL-821 (3)). |
| Type | Product (conformance). Not a test defect and not an environment issue. **Not caused by the deep-rows fix** (DL-816's rule): both items exist today, with a mouse, when the tree is narrowed. |
| Status | **22 Dec 2026 (qa-engineer): the hand look was done in part and PASSED with a mouse (H-2 L-5, L-6: 248 and 256 px, the count-only level-4 row, the Home key floor); the touch term at 300 px (L-H1-3 and Part D touch, an iPad) was NOT DONE and is part of the S6 (a) known gap. NOT closed here: it stays Fixed, CI-proven, not Verified, until the first update's tablet look. Jira AQP-654 still reads To Do. Section "Hand look at N-5" below.**  Earlier: **Fixed on `master` (#1144, squashed `ec9fb15b`, AQP-654); CI green at N-double-prime `9b230d3b` (regression of record 50437507785, attempt 1: 0 failed, 0 retries). The hand look (H-2 and H-6 look lines) is pending. Reconciled 2026-12-19 (qa-engineer, DL-903); Jira AQP-654 still reads To Do. The file said New.** Earlier: **New** (2026-12-17). Closure route decided (see "Decision on item (b)"); fix is in the open PR on `fix/AQP-650-deep-tree-rows`, which is not yet open as a pull request at the time of filing. |
| Found by / date | ux-expert, in ruling `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md` (A5.17, A5.20, A5.21), from arithmetic on the A5.7 room figures, 2026-12-16 and 2026-12-17; graded by master in DL-821 (3); filed by qa-engineer. **Nobody has read these two items in a browser.** QA ran no browser, build or test: every figure below is the ux-expert's or master's arithmetic (the model is good to about 5 percent). |
| Build / commit | `origin/master` `41aa1e20` (DL-821 evidence); ruling at `b4a0cfcf`. |
| Environment | Local production build, worker off, e-mail off, invented data only. Role Lead (the SCR-06 review tree). A mouse (`pointer: fine`) and a tree width from the handle, the Home key or the Narrow preset. |
| Jira / GitHub | [AQP-654](https://sankumar76.atlassian.net/browse/AQP-654) / [#1143](https://github.com/sankumar76/Accucut-Quotation/issues/1143) (labels bug, sev-3, ai-delivery, conformance, final-review; Jira also aiid-DEF-227, agent-qa-engineer). Linked to AQP-650 (DEF-223, #1139) and AQP-426 (STORY-CR01.3E) by "relates to". Searched first: JQL on `aiid-DEF-227` (none); the defects folder and `origin/master` (no DEF-227); GitHub issue search (none). |

## Steps to Reproduce
Invented data only.
1. Build and start the app (production build, worker off, e-mail off).
2. Sign in as the Lead (invented address at `example.test`).
3. Open an estimate with a four-level tree, using a mouse (`pointer: fine`).
4. Set the tree width to 240 px (the Home key on the handle), then to 256 px (the Narrow preset).
5. (a) On a level-4 row that shows only a count ("12.5 nos") and no figure, read the count word "12.5" against its row.
6. (b) On a level-4 row with a 10-digit figure, at 240 px, read the figure's left edge against the link's left edge.

## Expected Result
Every count and figure inside its row and inside the link's left edge, and no sideways scroll of the card.

## Actual Result
With a mouse, the room at level 3 is T - 204 and at level 4 is T - 239.4 (T is the tree width; 24 px arrow cell, 21 px step). Master re-derived this in DL-821 (1).

**(a) Count-only level-4 row, tree width 240 to 263 px.** The first word of the count, "12.5", is about 24 px (the model's +/-5 percent is +/-1.2 px) and has less room than itself. It overflows its room to the right, which is scrollable overflow, so the card scrolls sideways. Nobody has read whether the card scrolls; arithmetic cannot say.

| Tree width T | Level-4 room | Overflow today |
|--------------|--------------|----------------|
| 240 | 0.6 px | 23.4 px over |
| 256 (the Narrow preset) | 16.6 px | 7.4 px over |
| 263 | 23.6 px | 0.4 px over |
| 263.4 and up | 24.0 px | fits (two lines) |

The level-3 count-only row fits at every width (two lines at 240). Touch (minimum 300 px) does not reach it.

**(b) 10-digit level-4 figure, tree width below 245.8 px.** The figure (14 px, 100.8 px wide) is held at the mark and hangs left by 340.2 - T with a mouse: 100.2 px at 240 and 94.4 px at 245.8. The limit is the link's left edge at 94.4 px (set in ruling A4.10; a limit, not a collision). Below 245.8 px the figure's left edge goes up to **5.8 px** past it, over the row's own empty arrow cell (24 px wide on a leaf row; a figured row is a leaf). It stays inside the row, is not cut, does not overlap the guide line and does not scroll (a leftward overflow cannot be scrolled to). No preset reaches it (the Narrow preset is 256 px, where the hang is 84.2 px).

## Evidence
- `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`: A5.17 (the two items stated as not made by the fix), A5.20 item 4 (correction: (a) does not need a visible change), A5.21 (the rules, tables and options).
- DL-821 (3) and (4) in `docs/00-governance/decision-log.md` (grade, placement, the recording test).
- No test, log or screenshot of QA's own.

## Suspected Area
- Item (a): `src/app/globals.css` (the A5.9 block of the deep-rows ruling: the no-wrap rule, which makes a count-only row overflow right) and the count-only row of `review-tree-row.tsx` (`[data-tree-fig]`, a flex container, `col-span-2` of the row grid).
- Item (b): `src/lib/ui/tree-width-gestures.ts` (the tree width minimum, 240 px with a mouse) and the figure's hang rule in the same CSS block.

## Closure routes (ruling A5.21; master does not pick the design)
- **(a): two CSS selectors, no visible change where the count fits**, added to the A5.9 block of the open fix PR on `fix/AQP-650-deep-tree-rows`. The count packs to the end and keeps `margin-right: auto`; where it does not fit it hangs left over the empty tile and number cells (limit 94.4 px at level 4) instead of scrolling. Where it fits (every level-3 cell, level 4 from 263.4 px, touch, look A, look M) nothing moves.
  ```css
  [data-tree-fig]:not(:has(> [data-tree-figure])):has(> :only-child) { justify-content: flex-end; }
  [data-tree-fig]:not(:has(> [data-tree-figure])) > :only-child { margin-right: auto; }
  ```
- **(b): no layout rule closes it without a visible change** (the room is 0.6 px at 240). It needed one of: mouse minimum 246 or 248 px; mouse minimum 264 px (also closes (a), but moves the 256 px Narrow preset); or the delivery lead's acceptance at G8.

## Decision on item (b)
**Delivery lead, 2026-12-17: "Minimum 248 px"** (relayed by the main session; master records it in `docs/00-governance/decision-log.md`, which QA does not edit).
- With a mouse the tree minimum is **248 px**, up from 240. The figure's hang at 248 px is 340.2 - 248 = 92.2 px, inside the 94.4 px limit with 2.2 px spare. (246 px would leave 0.2 px, thin for a model good to 5 percent; that is why 248 was the alternative offered in A5.21.)
- Narrow stays 256 px; the maximum stays 400 px.
- With a mouse, the Home key and the handle's `aria-valuemin` are 248. A width of 240 to 247 stored in the browser is shown as 248 and is **not rewritten** until the person chooses a width (the same behaviour as the touch floor, A5.16).
- Touch stays at 300 px.
- Consequences for the tests: the range 240 to 400 of UX-AC-15.6 becomes 248 to 400 for a mouse (product-owner and ux-expert own the wording of the AC; QA raises it, see below). The boundary values for a mouse are 247, 248 and 249 in place of A5.15's 239, 240 and 241.
- (a) is not closed by the 248 px minimum alone: 248 to 263 px is still below 263.4 px, so the two A5.21 selectors stay in the PR (A5.21: "with options 1 and 3 it is in"). Both (a) and (b) are in the open fix PR, so DEF-227 should close fully before N-prime.

## Fix and verification
**Test values, from A5.21 (a), DL-821 (4) and the decision above** (the fix PR's developer writes them test-first; QA verifies on the PR's evidence):

- (a), a count-only level-4 row with a mouse at 248, 256, 263 and 287 px: `scrollWidth - clientWidth` of the card at most 1; the count's right edge equals the room's right edge (+/-1) at 248 and 256; its left edge is at or right of the link's left edge; at 287 px its left edge equals the room's left edge, as in the build without the rule. The level-3 row at 248 and 256 is unchanged.
- (b), a 10-digit level-4 figure with a mouse at 248 px: the figure's left edge is at or right of the link's left edge (hang at most 94.4 px; 92.2 px by the model). Home and `aria-valuemin` read 248 with a mouse and 300 with touch; a stored 240 to 247 is shown as 248; Narrow gives 256; the stored number is not rewritten by looking.
- The recording test of the open fix PR (DL-821 (4)): its title and a comment name DEF-227 and say it records a known defect; the bound at 240 px is 26 px and at 256 px is 10 px or less. **With the 248 px minimum, 240 px is no longer reachable with a mouse**, so the recording case at 240 px is replaced by the at-most-1 check above in the PR that closes DEF-227; the PR body reports the card's `scrollWidth - clientWidth` at 248 and 256 px.
- QA verifies as the Lead at 248, 256, 263 and 287 px with a mouse, and at 300 px with touch, at levels 3 and 4. Nothing was run by QA at filing.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed (a): the two A5.21 selectors; (b): the mouse minimum 248 px | developer (open PR on `fix/AQP-650-deep-tree-rows`) | | |
| Regression test added (the recording test replaced by the at-most-1 check) | developer | | |
| Verified | qa-engineer | | |

## Issues for other roles
- **product-owner / ux-expert:** UX-AC-15.6 states a 240 to 400 px range; with a mouse it becomes 248 to 400 under the delivery lead's decision. QA does not edit the AC; the owners decide the wording and the mock-up and spec updates.
- **master:** records the delivery lead's decision in the decision log (QA does not touch that file).

## Hand look at N-5 (22 Dec 2026; qa-engineer; records only, nothing run, no browser, no build, no dispatch)
- **Pass (the delivery lead's tester, relayed):** H-2 L-5 (a mouse at 1366 px, tree at 248 and 256 px: counts and figures inside their rows, the count-only level-4 row inside its row, no sideways scroll, Home does not go below 248 px) and L-6 (the level-4 name column).
- **Not done:** the touch term of this record's verification ("at 300 px with touch, at levels 3 and 4"): L-H1-3 and Part D's touch half, which need an iPad. They are part of the S6 (a) known gap accepted at the G8 sign-off on 22 Dec 2026.
- **To close:** QA verifies the touch term on a tablet (or master and the delivery lead rule it closed on the mouse look). Until then the Jira Bug stays open.
