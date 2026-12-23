# Review Report: final review, delta N-double-prime `9b230d3b` to N-triple-prime `2370748e`: Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: correctness against the rulings and the decision log, edge cases, agreement between the screens, design, maintainability, test adequacy, and whether any test was weakened |
| Review round | Delta of the §9 (3) final review. Previous delta: `docs/06-reviews/final-g8/delta-cc89d87b-n2/quality.md` (`cc89d87b` to `9b230d3b`). Baseline: `docs/06-reviews/final-g8/quality.md` |
| Range | `git diff 9b230d3b 2370748e`: one squash merge, #1178 AQP-643 (`2370748e`), 21 files, +658 −222. Product files: `globals.css` (one value), `figure-tiles.tsx`, `review-row-line.tsx`, `review-texts.ts`, `review-tree-row.tsx`, `cost-details.tsx`, `stage-panel.tsx`, `cost-details-texts.ts` |
| Rulings read | `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md` sections 1 to 13 (all). `decision-log.md` DL-910 to DL-917 (all) |
| Date | 2026-12-20 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. Four Minors for the DL-312 list. One of them, QLT-N3-01 (reviewer-standards' STD-D4-13), needs **a recorded decision before the freeze**: fix it now or defer it. It does not need a code change before the freeze |

## Summary

**Every ruled item is built as ruled. I checked each one against the source at `2370748e`.**
- **The tree has no dash** (N-1 to N-7).
  - `showsFigure = figured && state !== 'none'` and `hasSubLine1 = count !== null || warned || showsFigure` (`review-tree-row.tsx:73`, `:75`), word for word as N-2.
  - `figureOf` now takes only `current` and `out-of-date` (`:34-36`), and the type excludes `'none'`. The `aria-hidden` dash, the `sr-only` span and `DASH_LOOK` are gone.
  - ", No figure yet" is the last part of the link's `aria-label`, only for `figured && state === 'none'` (`:78`, `:89`). An assembly recorded without figures is never `figured` in `none`, because every `figures` is `null` there (`costs.ts:14`), so it never gets the words. That is N-4's "no suffix" case.
- **The row line, one rule per state** (11.1, R-1 to R-7). See `review-row-line.tsx:32-48`.
  - The figure part exists only for a figured row in `current` or `out-of-date`. The count part exists only when a count was typed. The two are joined by " · " through `filter(...).join(' · ')`, so no separator can lead or trail.
  - The component returns `null` when there are no words, no warning and no link (R-5).
  - The link needs `figured && state === 'current'`, the same condition as the tree's sub-line 2 (`review-tree-row.tsx:120`).
  - No `sr-only` text is added (R-7, pinned by `review-assembly-row.test.ts`).
  - The stale docblock that DL-916 (i) named is corrected.
- **Page width 1600 px** (11.2). `globals.css:62` is the only CSS change, and it is the same length. PW-1 sits beside TL-10 with the ruled skip form, so it is not a third own-width file.
- **The Tool Cost tile** (11.3, T-1). `{current ? (null ? word(NOT_AVAILABLE) : formatRupees(...)) : word(withheld)}` (`figure-tiles.tsx:134`) is the Total tile's expression on the line above, with item 1's `null` branch added. The notes are unchanged.
- **"Not available"**, items 1 to 4 of 12.2 and additions (a) to (c) of DL-915 and DL-916.
  - Item 1, the Tool Cost tile: `figure-tiles.tsx:134`.
  - Item 5 / (b), the Total tile: `:131`.
  - Item 2, the SCR-07 box figure: `cost-details.tsx:122`.
  - Item 3, the stage heading: `stage-panel.tsx:55`.
  - Item 4 and (a), the row line's ₹, $ and €: `review-row-line.tsx:20`, `:33`.
  - (c), the SCR-07 currency line: `cost-details.tsx:125`.
  - The word is italic in the big lines and plain in the row line, as 12.1 says. It is added at each call site, and `money.ts` is untouched (DL-914 (3)(a)(2)). The two constants are pinned equal (`not-available-word.test.ts`).
- **The SCR-07 box note with no count** (13.2). `boxFigureNote(letter, null)` drops the clause and leaves nothing in its place (`cost-details-texts.ts:26-27`). The typed-count sentence is byte for byte as before. `NO_FIGURE` has left the `cost-details.tsx` imports (DL-917 (4)(b)).

**Edge cases are handled at the right level.**
- **A real 0 stays a figure.** Every new branch tests `=== null` on decimal text, so `'0'` goes to `formatRupees` / `formatFigure`. This is pinned for the Tool Cost tile (`estimate-review-screen.test.ts`, "a real 0 total stays a figure") and for the row line (`review-assembly-row.test.ts`: "₹ 0.00 (BG) · $ 0.00 · € 0.00").
- **`null` and `undefined`.** Every schema field involved is `.nullable()`, not optional (`costs.ts:30-32`, `:51-53`; `node-costs.ts:35`, `:45`, `:75`), so `=== null` is exact. The one place where `undefined` is possible is the SCR-07 box. There the BG line can be missing from the details (`price === undefined`), and `price?.value == null` (`cost-details.tsx:122`) covers both cases. The unit test renders both: a nulled BG line and a removed one. The currency line checks `usd === undefined || eur === undefined` before it reads `.value`.

**Agreement between the screens.** In `none` and `out-of-date` the tree, the row line, the tiles and SCR-07 all agree:
- the tree draws nothing, or "Cleared";
- the row line shows the count alone, or "This row: Cleared";
- the tiles show "Not calculated" or "Cleared" twice;
- SCR-07 is not drawn.

When the count is null, the row line and the SCR-07 note agree: both say nothing about it.

In `current` with a null BG there is **one disagreement left, outside every ruled item**. The tree's figure cell still draws a bare "—", while the row line, the Total tile and the SCR-07 box say "Not available" (QLT-N3-01). With the seeded configuration and complete masters it cannot happen; it becomes possible after an Admin edits the formulas.

**Tests.** I ran the nine affected unit files: **266 of 266 passed**. Every new case renders the real component (`TreeRow`, `ReviewRowLine`, the review page, `CostDetails`), as DL-915 (4) requires. The three cases DL-911 (2)(c) requires are present (the name, axe on a Draft, `data-tree-figure` only when not `none`). **No test was weakened**, by the letter of DL-911 (2) and DL-913 (2). One ruled drop does leave two browser terms of the *current* figure unread anywhere (QLT-N3-03).

| Severity | Count (new this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 4 (QLT-N3-01 to QLT-N3-04) |
| Info | 8 (QLT-N3-05 to QLT-N3-12) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading | `git fetch origin master`; `git diff 9b230d3b 2370748e`; `git show 2370748e:<path>`; `git grep … 2370748e`, from the main checkout (no checkout or switch) | Done. Read: every changed line; `costs.ts`, `node-costs.ts`; `cost-working.ts` `totalOf`; `row-calculator.ts`; `rates.ts`; `calculation-masters.ts`; `customer-repository.ts` (rate rows); `prisma/seed/config/seed-config.ts` (the BG chain); `support/auth.ts` (`ensureCanaryExchangeRates`); `exchange-rates.spec.ts` header |
| Rulings and decisions | Ruling sections 1 to 13; DL-910 to DL-917 | Read. Conformance is in the table at the end |
| Unit tests (by path) | `npx vitest run tests/unit/review-tree-rows.test.ts tests/unit/review-tree-status.test.ts tests/unit/review-assembly-row.test.ts tests/unit/review-inputs-block.test.ts tests/unit/estimate-review-screen.test.ts tests/unit/cost-details-screen.test.ts tests/unit/not-available-word.test.ts tests/unit/cost-details-head.test.ts tests/unit/cost-details-architecture.test.ts`, run in the `fix-aqp643-no-dash` worktree at `2e3b6189`. `git diff --stat 2e3b6189 2370748e -- src tests` is empty, and the tree is clean | **9 files, 266 tests passed** (vitest 5.0.5, 6.7 s) |
| Test-change audit | Every `-` line under `tests/` in the range; the 53 triangle cells compared key by key | Nothing weakened (QLT-N3-10). All 53 cells: `column`, `lines` and `link` identical; `row` exactly −24; `row` = `link` + 4 (the ruled `L + 0 + 4`). The 5 `EDGE_CAPS` and all 93 plain cells are unchanged |
| E2E, build, browser | none | **Not run**, as the brief requires. CI results: the PR's run of record 50666753770 (green, as quoted in the PR body). Stage 11b is reviewer-performance's |

## Findings (new)

| ID | Severity | File:line (`2370748e`) | Rule / ruling | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-N3-01 | **Minor** (decision needed before the freeze: fix now or defer; same as STD-D4-13) | `src/components/features/estimate-review/review-tree-row.tsx:35` (`formatFigure(node.figures?.unitPrice ?? null)` in `current`); compare `review-row-line.tsx:33`, `figure-tiles.tsx:131`, `cost-details.tsx:122` | DL-914 (the delivery lead's "no bare dash as a main value where a figure is missing"); 12.2 item 4 (a) ("so SCR-06 and SCR-07 say the same thing"); 11.3's sweep, which does not list this cell | **(a) Real.** In `current`, a figured row whose BG is `null` (or a Part whose `figures` is `null`) draws a bare "—" in the tree's figure cell, in the figure's semibold ink. For the same row, the row line says "This row: Not available (BG)", the Total tile says "Not available" (BL is `null` when any BG is), and SCR-07's box says "Not available". `out-of-date` cannot reach it: that branch draws the italic "Cleared" (`:35`) and formats nothing. Before #1178 all four places said "—". The PR made three say the word and left the fourth, because no ruling named it. The developer was right not to touch it (DL-912 (1)(iv): a sweep change needs the coordinator's word). **(b) Reachable, but not with the shipped configuration.** The seeded BG is `BB + BC + BD + BE + BF` (`prisma/seed/config/seed-config.ts:208`). Its chain (`:152-207`) divides only by constants, guards `O` with `IF`, and reads **no exchange rate**: only `BH`/`BI`/`BJ`/`BK` read it (`:209-212`). Untyped numbers are 0 (`row-calculator.ts:58-62`). The customer's rate rows are complete: they are inserted on create (`customer-repository.ts:195`) and added for every new process item (`:277`). Material values are non-null decimals (`calculation-masters.ts`). A `null` operand comes only from a rate that is not in the customer's set (`rates.ts:41`), or from a formula an Admin edits in the formula editor (a variable divisor, or a null operand). `null` spreads through every operator (`evaluator.ts`). No E2E fixture draws it | The delivery lead asked twice for no stray dash in the tree, and for no bare main-value dash. After a formula edit, a Lead would see the same row as "—" in the tree and "Not available" in the pane and the tile. It is the last bare-dash expression on a main per-row value of SCR-06. Severity is Minor because the shipped configuration cannot reach it (the same reachability that 12.2 item 1 accepted for the Tool Cost word: "in practice the tile never shows the word; it is there so the expression has no bare dash left") | Needs the coordinator's word under DL-912 (1)(iv), and the ux-expert's look (italic, as in the other big lines, or plain). It sits inside the tripwire (`estimate-review/**`). Suggested: `state === 'current' ? (node.figures?.unitPrice == null ? <span className="italic">{NOT_AVAILABLE}</span> : formatFigure(node.figures.unitPrice)) : <span className="italic">{CLEARED}</span>`. `NOT_AVAILABLE` is already in the island's texts, so the byte cost is one branch, for CI's Stage 11b read. **Test:** `row({ state: 'current', node: { ...PART, figures: { ...FIGURES, unitPrice: null } } })` has no `—` and has the word in `data-tree-figure`. Also a whole-page `countOf(html, '>—<')` check in `estimate-review-screen.test.ts` with one row's `unitPrice: null`, with an exception listed for `build-table.tsx:92`/`:99` (out of scope, QLT-N3-07) |
| QLT-N3-02 | Minor | `tests/e2e/estimate-review-tree.spec.ts:699-734` (PW-1), `:732-733` | Ruling 11.2, PW-1 step 5 ("… and no control wider than its card") | **Step 5's second term is not asserted.** `:732` (scrollWidth ≤ clientWidth) and `:733` (`horizontalOverflow`, `design-system.ts:36-38`) are the same page-level reading made twice. Nothing reads a control against its card at 1920 | The docblock and the title claim the ruled look, but the "no stretched control" term rests only on the ux-expert's hand re-check (DL-912 (3)(c)) | Read every `button, a, input, [role="combobox"]` inside each `[data-slot="card"]` and in `#review-actions`, and assert that `rect.right ≤ card.right + 1` and `rect.left ≥ card.left − 1`. Drop the duplicate `:733` or keep it with its own message. **Test:** a control given `w-[2000px]` then fails PW-1 |
| QLT-N3-03 | Minor | `tests/e2e/estimate-review-tree.spec.ts:477-509` (F-A, rewritten); `:588-616` (F-C, where the terms would go) | Ruling section 8 (":437 … the dash and 'ends where the status icon ends' assertions go"); DL-911 (2)(a) (two named terms move to F-B); `review-tree-row.tsx:20-26` ("the row's own figure at the right under the status icon, in tabular numerals") | **Two browser terms of the figure cell were read only on the dash, and went with it.** They are (i) the computed `font-variant-numeric` contains `tabular-nums`, and (ii) the figure ends where the status icon ends, at the same right edge in every row. No calculated case reads either (grep: no `fontVariantNumeric` and no icon/figure right-edge comparison left in the spec). The unit pins hold the classes (`tabular-nums`, `ml-auto`), not the rendered position | Ruled, so QA's "nothing weakened" stands by DL-911 (2)'s letter. But the ruled look of the *current* figure now has no browser check, and a CSS change that breaks `ml-auto` in the subgrid would pass | Add (i) and (ii) to the F-C case after `:612`, on every figured row of the calculated fixture: `|figure.right − icon.right| ≤ 2`, the rights equal within 1 px, and computed `font-variant-numeric` contains `tabular-nums`. **Test:** removing `ml-auto` from `FIGURE_CELL` then fails in a browser, not only in a class pin |
| QLT-N3-04 | Minor (text only) | `src/components/features/estimate-review/review-tree.tsx:26` | DL-916 (i) (stale docblocks corrected in this PR, 0 B); ruling section 10 | The tree's docblock still says "While the figures may not be shown a row shows a dash ('Not calculated') or the word 'Cleared'". After N-1 a row in `none` shows nothing, and the words are in the link's name | It misleads the next reader in the very file the delivery lead's complaint is about, which is the reason DL-916 (i) gave | "… a row shows the italic 'Cleared' while the figures are cleared, and nothing while nothing is calculated (the link's name ends 'No figure yet'); the count stays …". No test |
| QLT-N3-05 | Info (for the ux-expert and master: a premise to correct) | Ruling 12.2 item 2 ("an exchange rate never saved or saved as 0 (BG sums lines that read the exchange rate)"); DL-915 (2)(ii); `prisma/seed/config/seed-config.ts:208-212` | DL-914 (3)(a) (the word must be true for every source condition) | **In the seeded configuration BG does not read the exchange rate.** BJ = BG / BH and BK = BG / BI do. A rate that was never saved therefore gives "$ Not available" / "€ Not available" (item 4, (c)), never a null BG, BL or stage total | The word stays true, because it replaces `null` only, so nothing is wrong in the code. But the reachability on record is wrong: items 2, 3 and 5 are drawable only after a formula edit, which matters for the ux-expert's "if a fixture can draw them" re-check (DL-914 (3)(c)). The "$/€ Not available" lines **are** drawable in a running build: save no rate, or use the AC-4 unit fixture (`usd: '0'`) | Correct 12.2 item 2's cause list and DL-915 (2)(ii) by a note. No code change |
| QLT-N3-06 | Info | `src/components/features/estimate-review/review-row-line.tsx:33-35` | 11.1 R-2 (says nothing about `current` with `figures === null` on a figured row) | A Part with `figures === null` in `current` draws "count 2 nos" and the link, with no "This row:". Before the PR it drew "This row: — · count 2 nos". The schema contract (`costs.ts:14`) makes this unreachable: a figured Part has figures while the state is `current`. The tree draws "—" for the same row (QLT-N3-01) | — | Fold it into QLT-N3-01 if that is taken: give the line "This row: Not available (BG) · $ Not available · € Not available" for `figures === null` |
| QLT-N3-07 | Info (scope note) | `src/components/features/estimate-review/build-table.tsx:91`, `:92`, `:99` | DL-914 (1) ("table cells, working lines and the export stay out of scope"); 11.3 item 6 | "How the total is built" still draws "—" for a null BG, a null BL and a null count, beside a tile that says "Not available". It is ruled out of scope, and I list it for agreement only | — | None now. If QLT-N3-01 is taken, a later table decision would complete the set |
| QLT-N3-08 | Info (my view of the three section 8 departures QA accepted) | `tests/e2e/support/lead-wrap.ts:118-122`, `:164-176`, `:206-253`, `:267-272`, `:281-283`, `:294-299`; `tests/unit/review-tree-status.test.ts:38`, `:51`, `:57`; `tests/e2e/estimate-review-tree.spec.ts:447`, `:465` | Ruling section 8 ("the keys' `left` kept where the link has one"); DL-911 (2)(b) | **All three are right, and none weakens a term.** (1) **`left` dropped from the 53 triangle cells.** `left` is `count ?? figure ?? costLink` minus the link's left edge, else `NaN` (`lead-wrap.ts:342`). An R-0 row has none of the three, so a kept pin could only fail. Section 8's "where the link has one" can only mean "where the row has a cost line". The new term at `:299` (a triangle row draws no `fig` and no `figure`) asserts the absence, which is stricter than a position pin. (2) **`fig` made optional.** `undefined` means "must be absent" (`:281`), not "skip", so it fails closed. All 93 plain cells keep their `fig` (checked by grep), and the wrapped-row check still fails a plain row with no figure line (`:294`). (3) **", No figure yet" added to the name pins.** N-4 requires it. The pins stay exact (`aria-label="…"` equality, `$`-anchored regexes), so they are stricter, not looser | — | The ux-expert may record an erratum to section 8's `left` wording. No code change |
| QLT-N3-09 | Info | `tests/e2e/estimate-review.spec.ts:201-202`, `:239-241`; `tests/e2e/support/auth.ts:617-630`; `tests/e2e/exchange-rates.spec.ts:14-18` | 11.4 / 12.5 (":237 keeps its alternation … may be tightened by the developer") | **The AC-2 seeding is sound.** `ensureCanaryExchangeRates` upserts the canary pair on the primary key. The suite already promises that the canary pair is the only pair any spec saves (`exchange-rates.spec.ts:14-18`; `canary-scan.spec.ts:115` does the same), so a third writer of the same values cannot flip another spec's reading. With the rates always saved, dropping the `\|—` alternation is a tightening, and `not.toContainText('—')` was added. The `null` path ("$ Not available") is pinned on the real `ReviewRowLine` and on the real page (`review-inputs-block.test.ts`, the new `unitPriceUsd: null` case), which meets DL-915 (4) | — | None |
| QLT-N3-10 | Info (test-change audit) | See "Test changes" below | Brief: no test weakened; DL-911 (2), DL-912 (3)(c), DL-913 (2), DL-915 (4) | Every removed or changed assertion is a `none`- or `out-of-date`-state expectation that the rulings move, or it is replaced by a stricter one. Every pin of a present figure, the `₹ 0.00` Tool Cost pin, `cost-details-screen.test.ts:71`, AC-4 `:128-134` and `cost-details-head.test.ts:72` are byte for byte. The caveat is QLT-N3-03 | — | — |
| QLT-N3-11 | Info (earlier finding touched) | `tests/e2e/estimate-review-recalc-error.spec.ts:400`, `:417`, `:438-440` | QLT-N2-01 | The new `toBe(0)` branch for `never` and `cleared` inherits QLT-N2-01's text filter, so it cannot see the tree's cost-details links either. It cannot pass falsely here: the tree draws no cost link outside `current` (`review-tree-row.tsx:120`, pinned by TL-3 in `review-tree-rows.test.ts`). The message "the page has no 'View cost details' link" still claims more than the filter reads | — | Covered by QLT-N2-01's fix (match the visible text or `a[href*="/costs/"]`) |
| QLT-N3-12 | Info | `src/components/features/estimate-review/figure-tiles.tsx:127-128` | T-1 | `current = state === 'current' && totals !== null`. A `current` view with `totals: null` would make both tiles say "Cleared" with no cleared notice. That was already true of the Total tile, and the Tool Cost tile now matches it (before, it showed "—"). The schema's contract (`costs.ts:14`) makes `totals` non-null in `current` | — | None. If ever needed, `withheld` could key on `state === 'out-of-date'` and fall back to `NOT_AVAILABLE` |

## Test changes (QLT-N3-10 in detail)

| File:line (`2370748e`) | What changed | Authority | Weakened? |
|---|---|---|---|
| `tests/unit/estimate-review-screen.test.ts:228` | `countOf(html, '>—<')` `≥ 4` became `toBe(0)` | 11.4; DL-913 (2)(b) | No: stricter |
| `tests/unit/review-tree-rows.test.ts` TL-1 (:114-121), TL-2 (:162-181), TL-4 (:228-249), :300-346 | The dash cases were withdrawn and replaced by N-1, N-2, N-5, "`data-tree-figure` only when not `none`" (3 kinds × warned × 3 states) and the seven N-4 name cases. The cases at :186-:250 that relied on the default `none` now pass `state: 'current'` (:257, :375); none was deleted | Ruling section 8; DL-911 (2)(a), (c) | No. Each withdrawal has its named replacement |
| `tests/unit/review-tree-status.test.ts:38`, `:51`, `:57` | The three `aria-label` pins gain ", No figure yet" | N-4 | No: exact equality kept (QLT-N3-08 (3)) |
| `tests/e2e/estimate-review-tree.spec.ts` F-A (:477-509) | "Part = assembly + 24" became "Part = assembly ±2"; `line` and `figure` null on all three rows; the dash, tabular and right-edge terms removed; the no-margin and icon terms moved to F-B (:565-586, `expectSubLineTerms`); `strayDashes` added | Ruling section 8; DL-911 (2)(a) | No, by the ruling. QLT-N3-03 notes two ruled drops that leave the current figure unread in a browser |
| Same file, TL-6/TL-7 (:512-546) | `['R-0','R-1']` became `['R-0','R-0']`; 80 and 104 became 80 and 80; `strayDashes` lost its figure-cell exception (now no dash anywhere in the tree, in every state the helper is used); the Part's `dashesIn` = 0 added | Section 8; DL-911 (2)(b) | No: stricter (the exception is gone) |
| Same file, F-B (:565-586) | The Part's line `toContainText('4 nos')` became `toHaveText('Count for the whole order: 4 nos')`; `[data-tree-figure]` count 0; the sub-line terms on both rows | Section 8 (:536) | No: stricter |
| Same file, :447, :465 | Accessible-name regexes gain ", No figure yet$" | N-4 | No |
| `tests/e2e/support/lead-wrap.ts` | 53 triangle cells: `row` −24, `left`/`fig`/`figure` removed; `fig?`; the triangle no-`fig`/no-`figure` term | DL-911 (2)(b) | No (QLT-N3-08) |
| `tests/e2e/estimate-review.spec.ts:239-241`, `:445-453` | The current line was tightened (alternation dropped, no `—`); the `none` line became `toHaveText(/^count … nos$/)` with no `—` and 0 links | 11.4 | No: stricter |
| `tests/e2e/estimate-review-target-size.spec.ts:126-133`; `estimate-review-recalc-error.spec.ts:438-440` | Link expectations keyed on state: `never` and `cleared` assert 0 links, and axe still runs; `unlocked` and `approved` are byte for byte | DL-913 (2)(a) | No |
| Every other file in the range | Added lines only | — | — |

## Re-check of earlier findings the diff touches

| Finding | Severity | At `2370748e` | Evidence |
|---|---|---|---|
| QLT-N2-01 | Minor | **Still open**, and it now also covers the new zero branch (QLT-N3-11) | `recalc-error.spec.ts:196`, `:400`, `:417` unchanged; `:438-440` new |
| QLT-N2-02, QLT-N2-03 | Minor | **Still open** (the file is touched only at `:438-440`) | Diff hunks |
| QLT-N2-04 | Info | Unchanged. In `never` and `cleared` the `[A-clear]` count is now 0 by rule, so only `unlocked` can scroll | — |
| QLT-N2-05 | Info | **Still open.** `review-assembly-row.test.ts` is touched, but the DEF-234 title is unchanged (now `:117`) | `git show 2370748e:tests/unit/review-assembly-row.test.ts` |
| QLT-N2-06 to QLT-N2-10 | Info | Unchanged | — |
| QLT-G8-01 (#1089) | Major | **Still fixed.** `figure-tiles.tsx` is touched, and the skeleton keys on `data-recalculating` (`:66-67`), not `aria-busy` | Source |
| QLT-DNP-02 | Minor | **Still open.** `globals.css` is touched only at `:62` | Diff |
| QLT-DNP-01, -03 to -10; QLT-G8-02 to -05; QLT-DN-* | — | Unchanged (their files or lines are not in the range) | `git diff --stat` |

## AC / ruling conformance

| Item | Requirement | Implemented in (`2370748e`) | Tested by | Result |
|---|---|---|---|---|
| N-1, N-2 | No figure cell in `none`; sub-line 1 only for a count, a warning or a shown figure | `review-tree-row.tsx:34-36`, `:73-75`, `:112-116` | `review-tree-rows.test.ts` N-1, N-2, the `data-tree-figure` matrix; F-A, TL-6/TL-7 | Met |
| N-3 | `out-of-date` and `current` unchanged | `:35`, `:120` | TL-4 (italic Cleared), TL-3, F-C | Met |
| N-4 | ", No figure yet" at the end of the link's name, figured rows in `none` only | `:78`, `:89` | Seven unit cases; `review-tree-status.test.ts`; E2E N-4 with axe on a Draft (:550-563) | Met |
| N-5 to N-7 | Count alone; legend and foot unchanged; no CSS | — | N-5 unit; F-B | Met |
| Section 2 heights; DL-911 (2)(b) | R-0 = F1 + P; the 53 cells −24; caps and plain unchanged | — | `lead-wrap.ts` (verified key by key); TL-6/TL-7 80/80 | Met |
| 11.1 R-1 to R-7 | Two parts, joined only when both are present; `null` with nothing to draw; link only figured + `current`; no hidden words | `review-row-line.tsx:20-48` | `review-assembly-row.test.ts` (eight R-cases); `review-inputs-block.test.ts` RO-10; `estimate-review.spec.ts:445-453`; target-size; recalc-error | Met |
| 11.2 | `--page-max` 1600 px; PW-1 | `globals.css:62` | PW-1 (:699-734) | Met, apart from step 5's control term (QLT-N3-02) |
| 11.3 T-1 | Tool Cost tile = `word(withheld)` | `figure-tiles.tsx:134` | `estimate-review-screen.test.ts` 11.3 (three cases); `estimate-cleared.spec.ts:62-64`; `estimate-review.spec.ts:427-428` | Met |
| 12.1 | One word, two constants pinned equal; italic big, plain small; no `sr-only` | `review-texts.ts:23`; `cost-details-texts.ts:12` | `not-available-word.test.ts`; the italic and "no italic, no sr-only" assertions | Met |
| 12.2 items 1 to 4; DL-916 (a) to (c) | The word only for `null`; a real 0 stays a figure | `figure-tiles.tsx:131`, `:134`; `cost-details.tsx:122`, `:125`; `stage-panel.tsx:55`; `review-row-line.tsx:33` | `estimate-review-screen.test.ts` 12.2 (three cases with 0); `cost-details-screen.test.ts` items 2, 3, 6; `review-assembly-row.test.ts` item 4 with 0; `review-inputs-block.test.ts` | Met. QLT-N3-01: the tree's current figure cell is outside the items and still a dash |
| 13 / DL-917 | Note drops the count clause for `null`; typed sentence byte for byte; no `sr-only` | `cost-details-texts.ts:26-27`; `cost-details.tsx:123` | `cost-details-screen.test.ts` 13 (exact strings, note-scoped reads) | Met |
| DL-910 (4)(a), DL-912 (3)(a), DL-914 (3)(a) tripwire | Only the named paths; `money.ts`, the service, the views, `cost-tree.tsx`, Engineer files untouched | 8 product files, all inside | `git diff --stat` | Met |
| NFR-002 | No figure reaches an Engineer | No server, route or view change; SCR-07 files are Lead/Admin only and server-rendered | `cost-details.spec.ts` AC-8, `:380`, `:460` untouched (CI) | Met (not engaged) |

## Scope read

- **In depth:** every product line of the range, and every changed test line. Also the whole of `review-tree-row.tsx`, `review-row-line.tsx`, `figure-tiles.tsx`, `stage-panel.tsx` (stage total and rounding note) and `totalOf`; the BG formula chain of the seeded configuration; the rate and material lookups; the triangle pins key by key; the target-size loop.
- **Lightly:** the E2E specs outside the changed hunks.
- **Not covered:** any rendering (no browser, as the brief requires); Stage 11b and the Nightlies (reviewer-performance); the ux-expert's measured re-check.
- **Tooling gaps:** the `chrome-devtools` and `playwright` MCP servers failed to connect. They were not needed, and the brief forbids browser use.

## Issues for other roles

- **Coordinator and master (before the freeze):** decide QLT-N3-01 / STD-D4-13: take the one-branch fix into a further head (inside the tripwire, needing the ux-expert's look and a CI byte read), or defer it to the DL-312 list as a Minor. My recommendation is to defer, unless the delivery lead wants the tree to match the pane in a state the shipped configuration cannot reach. Either way, record it so that the "no bare main-value dash" claim in the release notes is not wider than the build.
- **ux-expert:** QLT-N3-05 (correct 12.2 item 2's cause list; the re-check can draw "$ Not available" by leaving a rate unsaved, but not a null BG with the seeded configuration). QLT-N3-08 (1): an erratum to section 8's `left` wording.
- **developer (DL-312 list):** QLT-N3-02, QLT-N3-03, QLT-N3-04; QLT-N2-01 again (it now covers `:438-440` too).
- **qa-engineer:** none new. I agree with the nothing-weakened verdict, with the QLT-N3-03 note.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-9b230d3b-n3/quality.md` (records-u worktree)
- Jira / GitHub updates: none (the brief asks for this file only). Read-only `gh pr view 1178`
- Findings by severity (new this delta): Blocker 0 · Critical 0 · Major 0 · Minor 4 (QLT-N3-01 to QLT-N3-04) · Info 8 (QLT-N3-05 to QLT-N3-12)
- Verdict: APPROVE WITH COMMENTS (none holds G8; QLT-N3-01 needs a recorded fix-or-defer decision before the freeze)
- Open questions: QLT-N3-01 for the coordinator and master
- Risks raised: none new
- Recommended next agent: orchestrator, to take QLT-N3-01 to the coordinator and master for the decision, and to add QLT-N3-02 to -04 to the DL-312 list
