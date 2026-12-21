# Review Report: final review, delta N-triple-prime `2370748e` to N-quadruple-prime `eeec4222`: Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: correctness against the rulings and the decision log, edge cases, agreement between the screens, design, maintainability, test adequacy, and whether any test was weakened |
| Review round | Delta of the §9 (3) final review. Previous delta: `docs/06-reviews/final-g8/delta-9b230d3b-n3/quality.md` (`9b230d3b` to `2370748e`). Baseline: `docs/06-reviews/final-g8/quality.md` |
| Range | `git diff 2370748e eeec4222`: one squash merge, #1180 AQP-643 (`eeec4222`; PR head `c261f60f`, five commits `53a3c51a`, `742143e2`, `4d4c6e66`, `62c9bd38`, `c261f60f`), 12 files, +644 −38. Product files: `review-tree-row.tsx`, `build-table.tsx`, `cost-details-texts.ts`, `estimate-export.tsx`, `src/lib/estimate/cost-working.ts` |
| Rulings read | `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md` sections 14 (Amendment 4) and 15 (Amendment 5, 15.9, 15.10, 15.10.1). `decision-log.md` DL-919 to DL-925 (all) |
| Date | 2026-12-20 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. **QLT-N3-01 is closed.** One new Minor (text only) and seven Infos, none of which holds G8 |

## Summary

**QLT-N3-01 is closed, and so is every place the rulings name.** I checked each one against the source at `eeec4222`.
- **The SCR-06 tree** (14.1 F-1 to F-4). The change is in `figureOf` only (`review-tree-row.tsx:34-38`). Outside `current` it returns the italic `CLEARED`, as before. In `current` it reads `const price = node.figures?.unitPrice ?? null` and returns `<span className="italic">{NOT_AVAILABLE}</span>` when that is `null`, otherwise `formatFigure(price)`. This is DL-919 C2 word for word.
  - `FIGURE_CELL`, `showsFigure`, `hasSubLine1`, the sub-line 2 condition, `statusWords` and the `aria-label` are unchanged (C3).
  - F-2 holds: a Part with `figures === null` takes the same branch.
  - F-3 holds: the test is `=== null` on decimal text, so `'0'` and `'0.00'` go to `formatFigure`.
- **The SCR-06 build table** (15.1, 15.2).
  - The count cell is `node.count === null ? null : formatCount(node.count)` (`build-table.tsx:93`).
  - The price cell is `priceOf` (`:111-115`). It checks three things in the ruled order: an assembly recorded without figures gives `null` (an empty cell), using the same test as the tree (`review-tree-row.tsx:73`); a `null` price gives the bare word; anything else gives `formatFigure`.
  - The total cell is `totalPrice === null ? NOT_AVAILABLE : formatFigure(totalPrice)` (`:101`). The word is a bare text node in the cell's own `font-semibold` class.
  - `NO_FIGURE` has left the imports.
- **SCR-07** (15.3, 15.9.3).
  - The local helper `figureOrWord` (`cost-details-texts.ts:80-83`) feeds `valueText` (`:86-90`) and `workingLine` (`:96`).
  - `valueText` drops the unit for the word, and a blank line is still `''`.
  - `RULES_ROUNDING` (`:58-59`) is 15.9.3's final sentence, byte for byte.
  - `working-line.tsx`, `cost-details.tsx` and `stage-panel.tsx` are untouched, as D3 requires.
- **The worked-line operands** (15.9.2; DL-921 E1, E2).
  - One exported constant: `WORKING_NOT_AVAILABLE` (`cost-working.ts:115`).
  - The five sites now print it: `fourPlaces` `:123`, and `:205`, `:210`, `:216` and `:218` in `operandTextOf`.
  - The docblocks at `:35` and `:77` are corrected.
  - In `git diff 2370748e eeec4222 -- src/lib/estimate/cost-working.ts` the only `+export` or `-export` line is the new constant.
- **The SCR-10 preview** (15.10 item 1; 15.10.1 route F; DL-923).
  - `:164` is `row.count === null ? null : formatCount(row.count)`.
  - `:214` and `:215` are `row.x === null ? null : formatFigure(row.x)`.
  - `NO_FIGURE` is gone from `:13`.
  - Nothing else in the file changed, and the change stays inside DL-922 (5)'s four lines.

**`NO_FIGURE` stays at `cost-working.ts` where the ruling keeps it.** It is at `:275` (the ruling's `:273`, moved two lines by the new constant): `field === undefined ? NO_FIGURE : fieldLetter(field)` in `totalOf`, a column-letter slot that nothing prints. Its import at `:20` stays. `fourPlaces` and `operandTextOf` hold no `NO_FIGURE` any more. The only other `NO_FIGURE` uses in `src` are `money.ts` itself and the Admin formula preview (`formula-preview.tsx:79`, `src/lib/config/formula-preview.ts:139`), which are outside every ruling (QLT-N4-07).

**Calculated values are unchanged (display only), by construction and by pin.**
- *By construction.* The two changed functions produce only the `working` string. `fourPlaces` has one caller (`operandTextOf` at `:204`), and `operandTextOf` feeds only `toWorkingForm` (`:264`). The resolver (`resolverOf`, `:177-196`), `decimalOf`, the evaluation, the mismatch check (`:258`) and `totalOf`'s arithmetic are not in the diff.
- *By pin* (DL-921 E3).
  - `4d4c6e66` added six inline snapshots while `cost-working.ts` was still at `2370748e`: for each of the three "never saved" worlds, every field of every line and stage except `working`, and every `working`. (`git diff --stat 742143e2 4d4c6e66` shows one test file, +275.)
  - `62c9bd38` then changed the source and left every snapshot body byte for byte. Its only edit in that block is `workingsOf` (`cost-working.test.ts:322`), which puts the word back to "—" before it compares (E3 (c)).
  - So every value, formula, letter, unit, kind, hidden or blank flag, stage total and `shownLinesSum` is proven identical in the null-rate worlds, and the operand token is proven to be the only thing in `working` that changed. The 15.9.4 A pins are untouched (see "Test changes").
- *Head tree.* The PR head's tree equals the merge commit's tree (`git rev-parse c261f60f^{tree} eeec4222^{tree}`: both `19b27aa0`).

**The tests pin the new text exactly, and each one would fail on a dash.**

| Screen | Pin (file:line at `eeec4222`) | Exact? | Fails on "—"? |
|---|---|---|---|
| Tree | `review-tree-rows.test.ts:260-317`: `cellContent(html)` `toBe('<span class="italic">Not available</span>')` for four null rows; `dashes` 0; `>—<` absent; classes kept; link drawn; F-3 `toBe('0.00')`; 14.2 the name is equal to the figured row's and the `sr-only` count is equal; F-4 the other states | Yes | Yes |
| Build table | `estimate-review-build-table.test.ts:35-107`: count `toBe('')`; price and total `toBe('Not available')` (no tag inside); assemblies `''`; zeros `0.00` and `0`; total tag `font-semibold`, no `italic`; the whole table has no `—` or `&mdash;` | Yes | Yes |
| SCR-07 | `cost-details-screen.test.ts:130-136` (the two re-pins), `:292-322` (`valueText`, `workingLine` `toBe`; value span `toBe('Not available')`; no `—` in the `<li>`), `:324-344` (both operand lines in `textOf`; no `—` in any `<li>`; the rules sentence exact, the two dash sentences absent) | Yes | Yes |
| Working strings | `cost-working.test.ts:201-226`: `toMatchObject({ value: null, working: 'Not available' })` and `'451.3981 / Not available'` for USD and EUR; no `—` in any working of the three worlds | Yes | Yes. The six `:313-` snapshots by design do **not** fail on a dash (QLT-N4-02); the `:216` loop does |
| SCR-10 | `export-screen.test.ts:70-78`, `:395-431`: `cellsOfRow(...)[2]` `toBe('')`; `slice(2)` `toEqual([...,'',''])`; route F Part rows; zeros; the reconciliation rows kept; no `—` in the region | Yes | Yes (cell pins). The region check can pass on an empty slice (QLT-N4-03) |
| Word | `not-available-word.test.ts:20-26`: three copies equal | Yes | n/a |
| E2E | `estimate-review-tree.spec.ts:616`: `strayDashes` `toEqual([])` in the calculated case (C5) | Yes | Yes, for any dash text node in the tree in `current` |

**Nothing was weakened.** I listed every removed line under `tests/` in the range. Each one is a ruled re-pin, a title, a comment, an import that grew, or the C4 (v) loop that gained two rows (see "Test changes"). I did not run the tests (the brief forbids it). CI: the PR's run of record 50716073517 (`pull_request`, attempt 1, `success`, head `c261f60f`), ruled on in DL-924. The push runs on `eeec4222`, CI 50720900733 and Windows package 50720900692, are both `success` (`gh run list --commit`). Whether that push run had any flaky test is master's reading under DL-919 (2), not mine.

**Agreement between the screens.** For a Part whose BG is `null` in `current`:
- the tree says italic "Not available";
- the row line says "This row: Not available (BG)";
- the build table says plain "Not available";
- SCR-07's box says italic "Not available", and its lines say it plain;
- SCR-10 shows an **empty** cell (route F).

Every one of these is ruled. The SCR-10 difference is the departure DL-922 (4) and 15.10.1 item 3 accepted (QLT-N4-04). For an assembly recorded without figures, all three tables and the tree agree: no price and no mark.

| Severity | Count (new this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 (QLT-N4-01) |
| Info | 7 (QLT-N4-02 to QLT-N4-08) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading | `git diff 2370748e eeec4222`; `git show eeec4222:<path>`; `git grep … eeec4222`, from the main checkout (no checkout or switch) | Done. Read: every changed line; all of `figureOf` and `TreeRow`, `BuildTable` and `priceOf`, `figureOrWord`, `valueText`, `workingLine`, `RowsCard`, `FigureRowsCard`, `HowCard` and `HoldsCard`; in `cost-working.ts`, `fourPlaces`, `typedText`, `resolverOf`, `operandTextOf`, `lineOf` and `totalOf`; `money.ts` (`formatFigure`, `formatCount`, `formatRupees`); `stage-panel.tsx` (stage heading, rounding note); the `export.ts` schema (which fields are nullable) |
| Dash sweep | `git grep` for `formatFigure(`, `formatRupees(`, `formatCount(`, `'—'`, `&mdash;`, `\u2014` and `NO_FIGURE` in `estimate-review`, `estimate-review-edit`, `cost-details`, `estimate-export`, `src/lib/estimate/cost-working.ts` | No unguarded `null` reaches a formatter in a ruled place. The calls left with no guard are given non-null schema fields (`export.ts:39`, `:41`, `:61`) or are guarded by their callers (`stage-panel.tsx:79-81`, `estimate-export.tsx:301-317`) |
| Commit order (E3, test-first) | `gh pr view 1180 --json commits` (read only); `git diff --stat 742143e2 4d4c6e66`; `git diff 4d4c6e66 62c9bd38 -- tests/unit/estimate/cost-working.test.ts` | The identity pins came in before the source change, and their bodies are unchanged after it |
| Tree identity | `git rev-parse c261f60f^{tree} eeec4222^{tree}` | Both `19b27aa0` |
| Test-change audit | Every `-` line under `tests/` in the range (`git diff -U0 … -- tests`) | Nothing weakened (QLT-N4-08) |
| CI | `gh run view 50716073517`; `gh run list --commit eeec4222…` (read only) | PR run `success`, attempt 1; push CI and Windows package `success` |
| Unit tests, E2E, build, browser | none | **Not run**, as the brief requires. Stage 11b is reviewer-performance's lane (DL-924 (1) quotes `/estimates/[code]` 196,965 B, which is 1 B over the 196,964 B that DL-919 C7 asked to be reported with its cause; I leave that reading to reviewer-performance) |

## Findings (new)

| ID | Severity | File:line (`eeec4222`) | Rule / ruling | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-N4-01 | Minor (text only) | `src/server/views/schemas/costs.ts:28`; `src/server/views/schemas/node-costs.ts:34`, `:36` | DL-919 (7), DL-921 D10 (optional comment fix), 15.9.7 (b); the reason DL-916 (i) gave for fixing stale docblocks | **Three schema comments still say a dash.** `costs.ts:28`: "`null` is "no figure" (a dash)". `node-costs.ts:34`: "a dash on the screen". `:36`: "an empty cell, not a dash". After this PR no screen draws a dash for any of these `null`s: the tree, the build table, the row line, the tiles, the SCR-07 box, lines and stage heading all say "Not available", and SCR-10 draws an empty cell. DL-919 (7) said `costs.ts:28` "goes with (6) (i)", which is the build table that this PR changed | These are the Restricted view contracts, which the next developer reads first. They now tell that developer a `null` shows as a dash, the very thing the delivery lead asked twice to remove. The rulings made the fix optional, so leaving it is not a breach | `costs.ts:28`: "`null` is "no figure" (the screens say "Not available"; SCR-10 shows an empty cell)". `node-costs.ts:34`: "(the words "Not available" on the screen)". `:36`: "an empty cell, not the words "Not available"". Comment only, 0 B. Put it on the DL-312 list beside QLT-N3-04. No test |
| QLT-N4-02 | Info | `tests/unit/estimate/cost-working.test.ts:322` (`workingsOf`), and the three "every working" snapshots in the describe at `:313` | DL-921 E3 (c) | **The full-working snapshots map the word back to "—" before they compare, so they still hold dash text and cannot tell the word from a dash.** That is E3 (c)'s design, and it does its job: it proves that the operand token is the only change. The guard against a dash is elsewhere, in `:201-206`, `:208-214` and the `:216` loop (no `—` in any working of the three worlds), so a dash that came back would still fail | Once the PR is merged, the proof is done. What stays is a test file whose expected text shows `BH: —` and `BJ: 451.3981 / —`. A reader may take that as the expected output, and a grep-based "no dash" sweep of `tests/` will flag it | After G8 (DL-312 list, optional): re-record the three working snapshots with the words, and drop the `replaceAll`. The value snapshots stay as they are. The `:216` loop stays the dash guard |
| QLT-N4-03 | Info | `tests/unit/export-screen.test.ts:45-48` (`rowsRegion`); its uses at `:77`, `:408`, `:415` | DL-922 X4 (a) ("the region taken as the slice from `aria-label="The rows in the file"` to the next `</table>`") | **`rowsRegion` passes when it finds nothing.** If the label is not found, `indexOf` gives −1, `slice(-1, n)` gives `''`, and `not.toContain('—')` passes. The test at `:70` asserts the label first, so it is guarded. The two 15.10 cases that use it (`:408`, `:415`) do not assert it. Their exact cell pins (`toEqual([...,'',''])`) still fail on a dash, so a dash in a ruled cell is caught today | A renamed region label would turn the region-wide "no dash" term in those two cases into a no-op without a red test. The cell pins remain | In `rowsRegion`, add `expect(start, 'the rows region is on the page').toBeGreaterThan(-1)`, or return `null` and assert it. **Test:** rename `ROWS_REGION_LABEL` in a trial run, and those two 15.10 cases then fail at the helper and not later |
| QLT-N4-04 | Info (agreement note for the release notes) | `estimate-export.tsx:214-215` against `build-table.tsx:111-115`, `review-tree-row.tsx:34-38` | 15.10.1 item 3; DL-922 (4); DL-923 | **For a Part with a `null` BG, SCR-06 and SCR-07 say "Not available" and SCR-10 shows an empty cell.** This is route F's accepted departure. SCR-10's rows carry no node kind, and the file's own cell is empty. Also left by decision, in a state the schema cannot reach: the row line for a figured Part with `figures === null` draws no "This row:" (15.5), while the tree now says the word for the same row (F-2) | The release notes' claim should be "no bare dash where a figure is missing; SCR-10 mirrors the file's empty cells", not "every missing figure says Not available" | None in code. The orchestrator words the release note to match |
| QLT-N4-05 | Info | `src/components/features/cost-details/cost-details-texts.ts:80-83` | 15.3 (`figureOrWord` as ruled) | `figureOrWord` decides by comparing the formatted text with the `NO_FIGURE` sentinel. So it gives the word for any text `formatFigure` cannot parse, not only for `null`. Its docblock says "a `null`, never a real 0". With the stored schema this cannot happen: calculated values are decimal text or `null`, typed values come through `typedText` (decimal or `'0'`), and lookups are a decimal or blank. It also couples the screen to `money.ts`'s fallback character | If `money.ts` ever changed its no-figure mark, `valueText` would silently put a unit after that mark. A unit test would catch it (`cost-details-screen.test.ts:296-297`), so the risk is low | None now (the shape is ruled). If it is touched again: `value === null \|\| toTwoPlaces(value) === null ? NOT_AVAILABLE : formatFigure(value)` |
| QLT-N4-06 | Info | `build-table.tsx:112` (assembly rows), `estimate-export.tsx:214-215` (assembly BG and Tool Cost) | DL-921 D6, DL-922 X6 ("no E2E file changes") | **The two changes a real estimate does draw** (empty assembly price cells on SCR-06's build table and on SCR-10's figure rows) have no browser evidence. No E2E reads an assembly row's cells in either table (15.4; DL-922 X6). The unit tests render the real server components to the same HTML a browser receives, and the delivery lead's hand-check (DL-921 (8) (i), DL-922 X9) is the rendered evidence | It is accepted by ruling. I note it so that the hand-check sheet is not skipped: it is the only check of these cells in a browser | None in code. The orchestrator keeps both lines on the delivery lead's hand-check sheet |
| QLT-N4-07 | Info (scope note) | `src/components/features/config/formula-preview.tsx:79`; `src/lib/config/formula-preview.ts:139`; `src/lib/estimate/cost-working.ts:275` | DL-914 (1) scope; 15.9.2 (`:273` kept); DL-922 (5) ("the sweep is closed") | The dashes left in `src` after this PR are: the Admin formula preview (a config screen, not SCR-06, 07 or 10); `money.ts`'s own fallback, which no ruled call site now reaches with `null`; and the `totalOf` letter slot, which is never printed. The optional whole-page `>—<` check from 14.4 can now be written for SCR-06, since the build-table decision it waited on is made | — | None now. If the delivery lead wants the sweep to reach the formula preview, that is a new decision (DL-922 (5)). The whole-page check is a cheap DL-312 item: `estimate-review-screen.test.ts`, one row with `unitPrice: null` and one with `count: null`, `countOf(html, '>—<')` `toBe(0)` with no exceptions |
| QLT-N4-08 | Info (test-change audit; praise) | See "Test changes" below | DL-919 C6, DL-921 D5 and E3, DL-922 X5 | Every removed test line is on the allowed lists, and every pin of a present value is byte for byte. E3 was done in the right order: pins at `4d4c6e66`, source at `62c9bd38`, snapshot bodies untouched. The build-table tests cover every case in 15.4 items 1 to 6, including the older-record assembly with figures and with a `null` BG. The tree tests cover C4 (i) to (v) | — | — |

## Test changes (QLT-N4-08 in detail)

| File:line (`eeec4222`) | What changed | Authority | Weakened? |
|---|---|---|---|
| `tests/unit/cost-details-screen.test.ts:130-136` | `describe` and `it` renamed; `:133` `'… = —'` → `'… = Not available'`; `:134` `'Unit Production Price (USD) —'` → `'… Not available'`; `:135` (BK) unchanged | 15.4 item 11; DL-921 (3) (h), D5 | No. Same matcher, same line, same position. The gap a bare `toContain` leaves is closed by the exact value-span pin at `:315` |
| Same file, `:6-7` | Imports grew (`valueText`, `workingLine`, `NodeCostsLine`) | — | No |
| `tests/unit/estimate/cost-working.test.ts:143` | Comment only; the assertion `not.toMatch(/[A-Za-z]/)` is unchanged | DL-921 (7) (q2), E9 | No. It still fails if the word appears in the ordinary world |
| Same file, `:201`, `:203-204` | Title; `working: '—'` → `'Not available'`; `'451.3981 / —'` → `'451.3981 / Not available'`; `value: null` unchanged | DL-921 (7) (q2), E9 | No |
| Same file, `:208-226`, `:313-` | Added: the EUR mirror; the three-world "no dash, BG/AK/BD equal" loop; the six E3 snapshots | E3, E4 | Added only |
| `tests/unit/export-screen.test.ts:70`, old `:63` | Title; `expect(html).toContain('—')` replaced by an exact empty-cell pin and a region "no dash" term | 15.10 items 4 and 5; DL-922 (3) (d), X5 | No. A page-wide existence check became an exact cell assertion (with the QLT-N4-03 caveat on the region term) |
| `tests/unit/review-tree-rows.test.ts:242` | The `data-tree-figure` loop gains `PART_NULL_PRICE` and `PART_NO_FIGURES` | DL-919 C4 (v) | No. Wider |
| `tests/unit/estimate-review-build-table.test.ts` (new), `tests/unit/not-available-word.test.ts:20-26`, `tests/e2e/estimate-review-tree.spec.ts:616` | Added only | 15.4; 15.9.4 B5; C5 | — |
| `estimate-review-screen.test.ts:184-187`, `estimate-review-build-toggle.test.ts:56-70`, `export-screen.test.ts:184`, the 15.9.4 A list, `cost-working-snapshot-shapes.test.ts`, `tests/integration/estimates/node-costs.test.ts` | Not in the diff | D5, E3 (a), X5 | Unchanged |

## Re-check of earlier findings

| Finding | Severity | At `eeec4222` | Evidence |
|---|---|---|---|
| **QLT-N3-01** | Minor | **Closed (fixed).** The tree's `current` figure cell says italic "Not available" for a `null` price, and the unit pins are in (14.8: "closes when 14.1 and the unit pins are in"). The rest of the bare-dash set it pointed to is closed too: the build table (Amendment 5), the SCR-07 lines and operands (15.3, 15.9) and the SCR-10 rows (15.10, 15.10.1) | `review-tree-row.tsx:34-38`; `review-tree-rows.test.ts:260-317` |
| QLT-N3-02 | Minor | **Still open.** PW-1 is not in the diff; the spec changed at `:616` only | `git diff` hunks |
| QLT-N3-03 | Minor | **Still open.** The F-C case gained only `strayDashes` (`:616`). The `tabular-nums` and icon right-edge terms are still read in no browser case | `git diff` hunks |
| QLT-N3-04 | Minor (text only) | **Still open.** `review-tree.tsx:26` still says "a row shows a dash ("Not calculated")". The file is not in the range (14.5 kept it out of scope) | `git grep -n dash eeec4222 -- …/review-tree.tsx` |
| QLT-N3-05 | Info | **Closed (records).** The premise is corrected by ruling 14.7 and DL-920 | DL-920 (1) to (4) |
| QLT-N3-06 | Info | **Closed by decision, no code change.** The row line for a figured Part with `figures === null` in `current` is left (15.5, the delivery lead's word). The tree now says the word for that row (F-2), so the two differ only in a state the schema cannot reach (QLT-N4-04) | 15.5; `review-row-line.tsx` not in the range |
| QLT-N3-07 | Info | **Closed (fixed).** "How the total is built" has no dash: empty count, empty assembly price, plain word for a `null` price and total | `build-table.tsx:93`, `:94`, `:101`, `:111-115` |
| QLT-N3-08, QLT-N3-09, QLT-N3-10 | Info | Unchanged (they are about the previous delta's tests, and those lines are not in this range) | — |
| QLT-N3-11 | Info | Unchanged. `estimate-review-recalc-error.spec.ts` is not in the range. It is still covered by QLT-N2-01 | — |
| QLT-N3-12 | Info | Unchanged. `figure-tiles.tsx` is not in the range | — |
| QLT-N2-01 to QLT-N2-05; QLT-N2-06 to -10 | Minor / Info | Unchanged and still open as before (no file of theirs is in the range) | `git diff --stat` |
| QLT-G8-01 (#1089) | Major | **Still fixed.** `figure-tiles.tsx` is not in the range | — |
| QLT-DNP-02 | Minor | **Still open.** `globals.css` is not in the range | — |
| QLT-DNP-01, -03 to -10; QLT-G8-02 to -05; QLT-DN-* | — | Unchanged | `git diff --stat` |

## AC / ruling conformance

| Item | Requirement | Implemented in (`eeec4222`) | Tested by | Result |
|---|---|---|---|---|
| 14.1 F-1, F-2; DL-919 C2 | Italic `NOT_AVAILABLE` inside the same `data-tree-figure` span for `(node.figures?.unitPrice ?? null) === null` in `current` | `review-tree-row.tsx:34-38`, import `:17` | `review-tree-rows.test.ts:265-283` (four rows: null price and no figures, each with and without a count) | Met |
| 14.1 F-3 | A real zero stays a figure (`=== null`) | `:36-37` | `:286-292` (`'0'`, `'0.00'`) | Met |
| 14.1 F-4; C3, C4 (v) | `out-of-date` stays `Cleared`; no cell in `none`; an assembly without figures has no cell; sub-line 2 still drawn | Unchanged expressions | `:242`, `:280-281`, `:304-316` | Met |
| 14.2; C4 (iv) | No `sr-only` text, no suffix; the name equals the figured row's | `statusWords` and `aria-label` unchanged | `:294-302` | Met |
| 14.4 E2E; C5 | `strayDashes` in the calculated case, docblock not widened | `estimate-review-tree.spec.ts:616` | (itself) | Met |
| 14.5; DL-919 (4) tripwire | `figureOf`, the import, two docblocks | `:17`, `:22-24`, `:33-38` | `git diff` | Met |
| 15.1; D2 | Untyped count is a truly empty cell | `build-table.tsx:93` | `estimate-review-build-table.test.ts:35-51` | Met |
| 15.2, 15.0 item 1; D2 | `priceOf`: empty for an assembly without figures, then the plain word, then the figure; total word plain and semibold; `NO_FIGURE` import gone; docblock sentence | `:10`, `:28`, `:37`, `:94`, `:101`, `:110-115` | Same file `:53-100` | Met |
| 15.3, 15.9.3; D3, E6 | `figureOrWord` local; `valueText` drops the unit; `workingLine` ends in the word; `RULES_ROUNDING` exact; the `valueText` docblock corrected | `cost-details-texts.ts:58-59`, `:79-96` | `cost-details-screen.test.ts:130-136`, `:292-344` | Met |
| 15.9.2; E1, E2 | One exported constant; the five sites; docblocks `:35`, `:77`; `:275` (`:273`) and import `:20` kept; nothing else | `cost-working.ts:35`, `:77`, `:114-115`, `:123`, `:205`, `:210`, `:216`, `:218` | `cost-working.test.ts:201-226`; `not-available-word.test.ts:20-26` | Met |
| E3 | The values identical; pins before the source change | `4d4c6e66` before `62c9bd38` | `cost-working.test.ts:313-` | Met (QLT-N4-02 note) |
| 15.10 items 1, 4, 5; X2, X4 (a), (b), X5 | SCR-10 untyped count empty; `0` reads `0`; `:63` re-pin; `:58` title | `estimate-export.tsx:13`, `:164` | `export-screen.test.ts:70-78`, `:396-400` | Met (QLT-N4-03 note) |
| 15.10.1; DL-923; X3 route F, X4 (c) to (e) | BG and Tool Cost empty wherever `null`; a real 0 a figure; reconciliation rows kept | `:214`, `:215` | `:402-430` | Met |
| DL-921 (6), DL-922 (5) tripwire | Only the named files and lines | 12 files, all on the lists | `git diff --stat` | Met |
| NFR-002 | No figure reaches an Engineer | No server, route, view or access change; `cost-working.ts` is still imported only by the service (`cost-details-architecture.test.ts:50`) | CI (security and architecture tests, the cost-confidentiality scan) | Met (not engaged) |

## Scope read

- **In depth:** every product line of the range and every changed test line. Also the whole of `figureOf` and `TreeRow`, `BuildTable`, the SCR-07 text helpers, the export preview's tables and totals, `money.ts`'s formatters, and the working builder's operand, value and total paths. The PR's commit order, for E3.
- **Lightly:** E2E specs outside the one changed line; the ux-spec and mock-up changes named in 15.7, 15.9.6 and 15.10.1 item 6 (not my lane).
- **Not covered:** any rendering (no browser, as the brief requires); Stage 11b and the push run's flaky reading (reviewer-performance and master); the delivery lead's hand-check.
- **Tooling gaps:** the `chrome-devtools` and `playwright` MCP servers failed to connect. They were not needed, and the brief forbids browser use.

## Issues for other roles

- **Orchestrator:** word the release note's "no dash" claim as QLT-N4-04 says. Keep the two assembly-cell lines on the delivery lead's hand-check sheet (QLT-N4-06). Add QLT-N4-01, and optionally QLT-N4-02, -03 and the whole-page check of QLT-N4-07, to the DL-312 list beside QLT-N3-02 to -04.
- **reviewer-performance:** DL-924 (1) gives `/estimates/[code]` as 196,965 B, against the 196,964 B that DL-919 C7 asks to be reported with its cause.
- **master:** none new. QLT-N3-01 is closed as DL-919 (1) intended.
- **qa-engineer:** none new. I agree that nothing was weakened (QLT-N4-08).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-2370748e-n4/quality.md` (records-u worktree, not committed)
- Jira / GitHub updates: none (the brief asks for this file only). Read only: `gh pr view 1180 --json commits`, `gh run view 50716073517`, `gh run list --commit eeec4222…`
- Findings by severity (new this delta): Blocker 0 · Critical 0 · Major 0 · Minor 1 (QLT-N4-01) · Info 7 (QLT-N4-02 to QLT-N4-08)
- Earlier findings: QLT-N3-01 closed (fixed); QLT-N3-07 closed (fixed); QLT-N3-05 closed (records); QLT-N3-06 closed by decision; QLT-N3-02, -03, -04 still open (Minor); the rest unchanged
- Verdict: APPROVE WITH COMMENTS (nothing holds G8)
- Open questions: none
- Risks raised: none new
- Recommended next agent: orchestrator, to add QLT-N4-01 (and the optional Infos) to the DL-312 list, and to carry the QLT-N4-04 wording and the QLT-N4-06 hand-check lines into the release records
