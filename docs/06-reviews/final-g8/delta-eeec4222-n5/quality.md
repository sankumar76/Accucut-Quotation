# Review Report: final review, delta N-quadruple-prime `eeec4222` to N-5 `543cb520`: Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: correctness against the rulings and the decision log, edge cases, whether tablet and desktop are unchanged, design, maintainability, test adequacy, and whether any test was weakened |
| Review round | Delta of the §9 (3) final review. Previous delta: `docs/06-reviews/final-g8/delta-2370748e-n4/quality.md` (`2370748e` to `eeec4222`). Baseline: `docs/06-reviews/final-g8/quality.md` |
| Range | `git diff eeec4222 543cb520`: one squash merge, #1182 AQP-643 (`543cb520`; PR head `e0110f91`, eight commits `eadadc54`, `fbe34334`, `0f9c057e`, `8f435c0c`, `808588f0`, `bc1bf11d`, `4e24740d`, `e0110f91`), 18 files, +1032 −63. Product files: `globals.css` (one appended block), `build-table.tsx` (attributes and one docblock sentence), `formula-preview.tsx`, `formula-editor-texts.ts`, `formula-editor.tsx`, `fields-table.tsx`, `src/lib/config/formula-preview.ts`, `formula-editor-client.ts` (comment) |
| Rulings read | `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md` sections 16 (Amendment 6) and 17 (Amendment 7, 17.6, 17.10, 17.11). `decision-log.md` DL-926 (with C1 to C13), DL-927 (C14), DL-928 |
| Date | 2026-12-21 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. One new Minor (text only) and seven Infos. None holds G8 |

## Summary

**Amendment 6 (the phone build table) is built as ruled.**
- **The markup** (16.7). `build-table.tsx:63-101` adds the following, and nothing else:
  - `data-build-table=""` and `role="table"` on the `Table`;
  - `role="rowgroup"` on the two groups;
  - `role="row"` on every row, and `data-build-total=""` on the total row (`:97`);
  - `role="columnheader"` on the four heads and `role="cell"` on every cell;
  - `data-label={COUNT_FIELD_NAME}` and `data-label={letters.unitPrice}` on the count and BG cells of the body rows (`:93`, `:94`).

  No class, text or element changed. The docblock gains the one ruled sentence (`:37`). `table.tsx` is untouched.
- **The CSS** (16.6). `globals.css:548-564` is one blank line, then the 16.6 block, byte for byte. Every `+` line is after the old line 547, and there is no `-` line in the file (`@@ -545,3 +545,20 @@`).
- **What it does.**
  - Below 768 px a body row is a grid: `'sl part part' 'count count price'`.
  - The heading row takes the app's clipped 1 px form. The wrapper is `relative` (`table.tsx`), so the absolute `thead` cannot widen the page.
  - Labels come from `attr(data-label)` with an empty alternative text, and only for `:not(:empty)` cells.
  - The total row is a two-column grid on `--surface-2`.
  - The block is unlayered, so it beats the utilities without `!important`.
- **Empty cells stay empty, and their inner HTML is unchanged.** `data-label` is an attribute, so an untyped count and an assembly's price are still `''`. A `null` price or total is still the bare word. All of this is pinned (`estimate-review-build-table.test.ts`, the `rowsOf` case in the 16.7 describe at `:297`).

**Amendment 7, 17.6 and 17.10 are built as ruled.**
- **The preview operand** (`formula-preview.tsx:48-51`): `formatCount(...)`, then the word where that gives `NO_FIGURE`. This is 17.3's shape.
- **The result cell** (`:81`): `preview.value === null ? PREVIEW_NOT_AVAILABLE : preview.shown`. It decides on `value`, not on the server's text.
- **The library** (`src/lib/config/formula-preview.ts:142`): only `shown`'s fallback changed, to `PREVIEW_NOT_AVAILABLE`, exported once at `:19`. `NO_FIGURE` has left its import at `:7`. The only `+export` line in the file is that constant.
- **The editor's text**: `PREVIEW_NOT_AVAILABLE` sits after `PREVIEW_RESULT_LABEL` (`formula-editor-texts.ts:57`).
- **"Shows in"** (17.6): the `else` branch is the one span `<span className="sr-only">{NOTHING_TO_SHOW}</span>` (`formula-editor.tsx:124`).
- **The fields list's input cell** (17.10): the one span `<span className="sr-only">{NO_FORMULA}</span>` (`fields-table.tsx:129`). `FormulaBlock` is drawn in both the table and the cards, so both are covered.
- **Comments**: all three of DL-926 (4) and DL-927 (3) are corrected: `formula-preview.tsx:27`, `formula-editor-client.ts:28`, and `formula-preview.ts:14` (DL-927 (4) (a)). One comment the tripwire did not name is still stale (QLT-N5-01).

**Values are unchanged: `null` stays `null`.**
- **The preview.**
  - `previewFormula` still returns `value: text` and `operand.value?.toString() ?? null` (`formula-preview.ts:139`, `:142`). Only the string in `shown` moved.
  - B1+ pins the missing operand's `value` as `null`, next to `shown: 'Not available'` (`formula-preview.test.ts`, `describe('B1+ …')`).
  - B2 pins a real zero (`value: '0'`, `shown: '0.00'`; operand `'0'`).
  - The present-figure pins `'45.12'`, `'13.71'`, `'5.88'` and `'165.60'` are not in the diff.
  - Through the real service, `save-formula.test.ts:244` keeps `value: null`, and only the one token changed.
  - The word can't hide a value. `src/lib/decimal.ts:27-28` sets `toExpNeg` and `toExpPos` to decimal.js's limits, so a non-null result is always plain decimal text, and `toTwoPlaces` cannot fail on it. That closes the "non-null value with `shown` Not available" case DL-926 (3) (d) noted: it can't be reached.
- **The build table.** It gains attributes only. The A7 (i) golden test proves that every text node and class is unchanged once those attributes are removed (see below).

**Tablet and desktop really are unchanged. This is proven, not sampled.** The four pins of A7, with DL-926 (2) (b)'s two corrections, cover the class list, the CSS scope, the computed look, and the boundary.
- **(i) Classes.** `estimate-review-build-table.test.ts:119-244` strips exactly the added attributes. The regexes are anchored on a leading space, and the `role` list is `table|rowgroup|row|columnheader|cell`, so the wrapper's `role="region"` stays (correction 1). The test then compares against `GOLDEN_MARKUP`.
  - The golden came in at `eadadc54`, whose `src` equals `eeec4222` (`git diff --name-only eeec4222 eadadc54 -- src` is empty). It is unchanged up to the head: the one later edit to the file, `8f435c0c`, is the brace-depth pin of (ii).
  - A self-test checks the stripper (`:231-234`).
- **(ii) Scope** (`:246-295`).
  - Nothing before the marker comment names `data-build-table`.
  - From the marker to the end of the file is one `@media (width < 768px) { … }` block. The brace depth is above 0 from its opening brace to its last character, and 0 there (correction 2).
  - Every rule line starts `[data-build-table]`.
  - A walk of `src/` finds `data-build-table` only in `globals.css` and `build-table.tsx`.
  - My `git grep` at `543cb520` adds one check: no CSS or `className` anywhere selects `role`, `data-label` or `data-build-*`. The only `[role=…]` selector is `globals.css:371` (`tooltip`); the others are `querySelector` and `closest` calls for dialogs and menus. So the new attributes cannot restyle anything at 768 px or wider.
- **(iii) and (iv) Computed look and boundary** (`estimate-review-build-phone.spec.ts:402-426`).
  - At 768, 1366 and 1920 the table, the body, a body row and a cell are `table`, `table-row-group`, `table-row` and `table-cell`.
  - Every cell's `::before` is `none`, and the `thead` and its row are `position: static`.
  - At 767 a row is `grid`; at 768 it is `table-row`.
  - The CI log of record shows each case passed once, in its own project (`✓ [mobile] :372`, `✓ [tablet] :402`, `✓ [desktop] :413`) and was skipped in the other two.
- **Accessibility at 768 px and wider.** The explicit roles equal the implicit ones, and the role counts are pinned equal at 1366, 360 and 320 (A6).

**The tests are good. Each A and B term is asserted by the name the ruling gives, it fails closed, and the cases ran.** The CI log of record lists `formula-preview-view.test.ts` (8 tests), `estimate-review-build-table.test.ts` (30 tests) and `not-available-word.test.ts` (3 tests) as passed. So DL-927 (2)'s file-name fix took effect.

**Test-first order checked.** The first four commits change no `src`: `eadadc54` (golden and scope), `fbe34334` (the red unit pins and the save-formula re-pin), `0f9c057e` (E2E) and `8f435c0c` (the brace-depth fix). `src` arrives in `808588f0` and `4e24740d`. The quoted red run is the Dev Record's, and I did not read it.

**Nothing was weakened.** Every removed test line is on C5's list (see "Test changes").

**CI and tree.** The run of record is CI 50737573162 (`pull_request`, attempt 1, `success`, head `e0110f91`). The PR head's tree equals the merge commit's tree (`git rev-parse e0110f91^{tree} 543cb520^{tree}`: both `e3078c55`). At the time of reading, the N-5 push runs (CI 50742183282, Windows package 50742183291) were still `in_progress`. C13's reading of them is master's.

| Severity | Count (new this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 (QLT-N5-01) |
| Info | 7 (QLT-N5-02 to QLT-N5-08) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading | `git diff eeec4222 543cb520`; `git show 543cb520:<path>`; `git grep … 543cb520`, from the main checkout (no checkout or switch) | Done. Read: every changed line; all of `BuildTable`, the 16.6 block, `FormulaPreview` and `Result`, `ShowsIn`, `FormulaBlock`, `previewFormula`, the `FormulaPreview` type, `money.ts` formatters, `src/lib/decimal.ts`, the `playwright.config.ts` projects, the `vitest.config.ts` include |
| Selector sweep | `git grep` for `data-label`, `[role=`, `data-build` in `src` CSS and TS | No selector reads the new attributes outside the 16.6 block |
| Dash sweep | `git grep` for `NO_FIGURE`, `'—'`, `>—<` and for "dash" in comments under `src` | QLT-N5-01, QLT-N5-05 |
| Commit order (C1) | `gh pr view 1182 --json commits` (read only); `git diff --name-only eeec4222 <c> -- src` for each commit; `git log eadadc54~1..e0110f91 -- tests/unit/estimate-review-build-table.test.ts` | Test-first; golden unchanged after `eadadc54` |
| Test-change audit (C5) | Every `-` line under `tests/` (`git diff -U0 eeec4222 543cb520 -- tests`) | Nothing weakened (QLT-N5-08) |
| Tree identity | `git rev-parse e0110f91^{tree} 543cb520^{tree}` | Both `e3078c55` |
| CI | `gh run view 50737573162` and its log (read only, untrusted data); `gh run list --commit 543cb520…` | PR run `success`; the new unit files and the three phone cases ran and passed in their projects; push runs `in_progress` when read |
| Unit tests, E2E, build, browser | none | **Not run**, as the brief requires. Stage 11b and the CSS bytes of C8 are reviewer-performance's |

## Findings (new)

| ID | Severity | File:line (`543cb520`) | Rule / ruling | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-N5-01 | Minor (text only) | `src/lib/config/formula-preview.ts:69` | 17.3 (comments corrected with the change); DL-927 (4) (a) (`:14` widened, and only `:14`) | **The docblock of the one field whose fallback changed still says a dash.** `FormulaPreview.shown` is documented as "The result as the screen prints it: two decimals, or the dash (AC-3, AC-8)". At the head, `:142` gives `PREVIEW_NOT_AVAILABLE`. The tripwire named `:7`, `:139`, the constant and `:14`, and the PR kept to it, so this is a gap in the list, not a breach | It is the API type of `/api/v1/config/formula-check`'s preview. A reader of the contract is told the opposite of what the route now returns, in the file that changed it. The QLT-N4-01 schema comments have the same fault | "two decimals, or Not available (AC-3, AC-8; the data keeps `value: null`)". Comment only, 0 B. Put it on the DL-312 list beside QLT-N4-01 (it needs the tripwire's word if it goes before G8). No test |
| QLT-N5-02 | Info | `tests/unit/estimate-review-build-table.test.ts:246-295` (A7 (ii)); `:133-228` (the golden) | 16.8 A7 (i), (ii); DL-927 (4) (c) | **Two pins that will catch future work that has nothing to do with this change.** (a) A7 (ii) requires the phone block to be the **last thing in `globals.css`**. Any later rule appended at the end of the file fails three cases (one block to the end, every line `[data-build-table]`, brace depth). (b) The golden holds lucide's SVG markup (DL-927 (4) (c) already records the re-capture rule) | Both fail closed, which is right for a proof. But the first is an unwritten rule for the next CSS edit: "insert above the section 16 block". A developer meeting it cold may loosen the test | Add one line to the CSS block's comment, or the A7 (ii) docblock: "New rules go above this block; A7 (ii) pins it as the end of the file." Comment only, DL-312 list |
| QLT-N5-03 | Info | `tests/e2e/estimate-review-build-phone.spec.ts:216-258` (A4), `:259-325` (C14), `:388-397` | 16.8 A4; DL-927 C14; DL-928 | **A4 edits the DOM and does not put it back.** A4 blanks `rows[0]`'s count and price and writes the word into `rows[1]`'s price, and leaves both that way. The C14 helpers restore what they change, but they read a table A4 has already changed. That is why C14's Part-row reading lands on `rows[1]` (DL-928, accepted). The spec says it in a comment (`:388` "The DOM edits of A4 come last") | Correct today. Any assertion added after `:389` in this test reads a changed table without knowing it | When the file is next touched: let `readEmptyCells` keep and restore `innerHTML`, as `readBlankedCardEnd` does. Then the order no longer matters. No rush |
| QLT-N5-04 | Info (maintainability) | `formula-preview.tsx:48-51`; `cost-details-texts.ts:80-83`; the five word constants (`review-texts.ts`, `cost-details-texts.ts`, `cost-working.ts:115`, `formula-editor-texts.ts:57`, `formula-preview.ts:19`) | 17.2, 17.3 (ruled); DL-926 (8) | The word now has **five copies, pinned equal** (`not-available-word.test.ts:32-41`). Two screens decide "no figure" by comparing formatted text with the `NO_FIGURE` sentinel (QLT-N4-05's pattern, ruled again for the preview). This is all as ruled, and the pins hold it together | Each new screen that needs the word adds a copy and a pin. The sentinel compare ties the screens to `money.ts`'s fallback character | None now. DL-926 (8) already sends one shared constant to the coordinator after G8. I support it, and suggest a `formatFigureOr(word)` / `formatCountOr(word)` helper in `money.ts` beside it, so the comparison goes too |
| QLT-N5-05 | Info (scope note for the release notes) | `src/components/features/config/checkpoints-table.tsx:33`; `src/server/services/audit-events.ts:50`; `src/components/features/design-system/token-value.tsx:19`; `src/lib/estimate/row-outputs.ts:14`, `:39` | 17.11 (the Admin sweep is closed); DL-926 C12 ("the release note says the same, and no wider") | Dashes left in `src` at N-5, outside every ruling: SCR-21's seed "Saved by" (17.11, left by decision); the audit log's `NO_DETAIL` (`before: '—', after: '—'`) for a stored change that cannot be described (`audit-service.ts:205`), which 17.11 does not name; the design-system page's empty token value (internal); and `displayStoredValue`, which still writes a dash but has **no caller** in `src` (a dead export) | — | None in code (the sweep is closed). The release note scopes its claim to SCR-06, SCR-07, SCR-10 and the SCR-17 and SCR-18 cells that were ruled. Optionally `displayStoredValue` can be deleted after G8 as dead code (DL-312 list) |
| QLT-N5-06 | Info | `tests/e2e/formula-editor.spec.ts:238-242` (B6); `tests/e2e/config-fields.spec.ts:102` | 17.4 B6, B8 | **B6's axe loop resizes to 360 and 1280 inside a test that runs in all three projects,** so the same two scans run three times. B8's "axe at 360 and 1280" is met by the existing call at the project widths, 360, 768 and 1366 (1366 standing for the desktop) | It is correct. It costs CI time, not coverage | Optional: run the B6 loop only in the `desktop` project, or scan only at the project's own width. Not before G8 (section 9 (4) freezes CI-speed work) |
| QLT-N5-07 | Info (design note on the phone layout) | `globals.css:554`, `:559`, `:560-561` | 16.2, 16.3; DL-926 (2) (a); DL-927 (1) | **Three behaviours the rulings accept, said once so that nobody reads them later as defects.** (a) A single word longer than the card line still breaks. (b) A line may break after a real hyphen. (c) An empty BG beside a filled count stretches to the count's height but draws nothing (DL-927 (1) (b)). A1 and A4/C14 assert exactly the ruled behaviour. I checked the grid sizing myself: items that span the `minmax(0, 1fr)` track do not size the `auto` tracks, so the Part width does not depend on the BG width, as master computed | — | None. C12's hand-check sheet names (a) and (b) |
| QLT-N5-08 | Info (test-change audit; praise) | See "Test changes" below | DL-926 C1, C4, C5; DL-927 (2), (3), C14 | Every removed test line is on C5's list. The golden of A7 (i) is the raw `eeec4222` render, with the stripper self-tested. B3 renders the real `FormulaPreview` and proves the component ignores the server's text for a `null` result (`shown: '—'` still gives the word). B7 and B8 replace a regex with an exact inner-HTML pin, and in the E2E with "text outside `.sr-only` is exactly the label". C14 is relative (it does not breach "no exact heights") | — | — |

## Test changes (QLT-N5-08 in detail)

| File:line (`543cb520`) | What changed | Authority | Weakened? |
|---|---|---|---|
| `tests/unit/config/formula-preview.test.ts:10`, `:84-95` | Comment; `describe` and three `it` titles; four `shown: '—'` → `shown: 'Not available'`, with `value: null` and the calls byte for byte | B1; C5 | No |
| Same file, after `:95` | B1+ (operand `value` `null`, names) and B2 (real zero) added | C4 | Added only |
| `tests/integration/config/save-formula.test.ts:242`, `:244` | Title; `shown: '—'` → `'Not available'`, `value: null` kept | DL-926 (3) (a) addition 2; C5 | No |
| `tests/unit/config-formula-editor-conformance.test.ts:10`, `:57-65` | Comment; the one regex replaced by: the row is found (not null), its content after the label is exactly the `sr-only` span, no `aria-hidden`, no `—` in the row or the page | B7; DL-926 (3) (c) | No: stricter |
| `tests/unit/config-fields-conformance.test.ts:13`, `:78-92` | Comment; the one regex replaced by: both `FormulaBlock` cells (table and cards) are exactly the `sr-only` span, no `—`, no `aria-hidden` span; plus the auto-field and code cases | B8 | No: stricter, and now covers the cards too |
| `tests/e2e/formula-editor.spec.ts:115`, `:183`, `:196-210`, `:218` | Comment; title; the stub's operand added and `answer('—', null)` → `answer('Not available', null)`; `toHaveText('—')` → `'Not available'` | B4; C5; DL-927 (3) | No |
| Same file, `:116-120`, `:220-243` | B7 E2E, B4 operand and region, the phone one-line check, B6 axe added | B4, B6, B7 | Added only |
| `tests/e2e/config-fields.spec.ts:27-38`, `:88-93` | B8 E2E added | B8 | Added only |
| `tests/unit/estimate-review-build-table.test.ts:1-3`, `:112-` | Imports; A7 (i), A7 (ii), 16.7 and 16.6 pins added. The one line edited after its own commit is the brace-depth pin (`8f435c0c`, before any `src`): the first form could not pass on the text before the first brace | C1, C3; DL-927 (3) | Added only. The 15.x cases (`:35-111`) are byte for byte |
| `tests/unit/not-available-word.test.ts:3`, `:6`, `:30-41` | Imports; B5 `describe` added; the two earlier pins byte for byte | B5 | Added only |
| `tests/e2e/estimate-review-build-phone.spec.ts` (new) | A1 to A7 (iii), (iv); C14 | C3, C14 | — |
| `estimate-review.spec.ts:297-313`, `review-inputs-block.test.ts:200`, `config-checkpoints-screen.test.ts:54`, `formula-editor-client.test.ts:49-50` | Not in the diff | C5; DL-927 (4) (b) | Unchanged |

## Re-check of earlier findings

| Finding | Severity | At `543cb520` | Evidence |
|---|---|---|---|
| QLT-N4-01 | Minor (text only) | **Still open.** `costs.ts:28`, `node-costs.ts:34`, `:36` still say a dash. They are not in the range, and QLT-N5-01 is the same kind of gap | `git grep -n dash 543cb520 -- …` |
| QLT-N4-02 | Info | **Still open** (`cost-working.test.ts` is not in the range) | `git diff --stat` |
| QLT-N4-03 | Info | **Still open** (`export-screen.test.ts` is not in the range) | `git diff --stat` |
| QLT-N4-04 | Info | **Open, and wider.** The release note now also covers SCR-17's input cell and SCR-18's preview and "Shows in". QLT-N5-05 gives its limits | C12 |
| QLT-N4-05 | Info | **Unchanged**, and the same sentinel pattern is now also ruled for the preview (`formula-preview.tsx:50`). See QLT-N5-04 | — |
| QLT-N4-06 | Info | **Unchanged.** C12 adds the phone build table, the preview word and the two "nothing visible" cells to the hand-check sheet | DL-926 C12 |
| QLT-N4-07 | Info | **Partly closed.** The Admin formula preview's dash, which it listed, is gone (`formula-preview.tsx:81`; `formula-preview.ts:142` no longer imports `NO_FIGURE`). Still as noted: `money.ts`'s fallback and `cost-working.ts:275`. The optional whole-page `>—<` check for SCR-06 is still not written | `git grep NO_FIGURE 543cb520 -- src` |
| QLT-N4-08 | Info | Unchanged (it was the audit of the previous delta) | — |
| QLT-N3-02 | Minor | **Still open** (`estimate-review-tree.spec.ts` is not in the range) | `git diff --stat` |
| QLT-N3-03 | Minor | **Still open** (same file) | `git diff --stat` |
| QLT-N3-04 | Minor (text only) | **Still open.** `review-tree.tsx:26` still says "a row shows a dash ("Not calculated")" | `git grep` |
| QLT-N3-05 to -12; QLT-N2-*; QLT-G8-*; QLT-DNP-*; QLT-DN-* | — | As recorded in the N4 delta. None of their files is in this range | `git diff --stat` |

## AC / ruling conformance

| Item | Requirement | Implemented in (`543cb520`) | Tested by | Result |
|---|---|---|---|---|
| **A1** | No break inside a word of the Part column; inside the region; the wrap guard is not vacuous at 320 | 16.6 grid (`globals.css:554`, `:557`) | `estimate-review-build-phone.spec.ts:153-169` (`Range` rects per `/[^\s-]+/` word, `.sr-only` skipped; ≥ 2 line tops at 320; the long word present) at 360 and 320 | Met |
| **A2** | No sideways scroll in the region or the page; every BG and the total inside the viewport and the region; `scrollLeft` 0 | `:559`, `:562-563` | `:169-181` | Met |
| **A3** | BG right edges within 1 px, the total included | `:559`, `:563` | `:183-187` | Met |
| **A4** | Empty cells: `::before` `none`, no height; the word labelled "BG", one line, inside the region; an assembly's BG empty as it comes | `:560-561` | `:216-257`, as read by DL-927 (1) (b) | Met (as ruled by DL-927) |
| **A5** | DOM order Sl. No, Part, count, BG; Sl. No and Part on one line; count under Part; BG right of count | `:554-559` | `:189-200` | Met |
| **A6** | The same role counts at 1366, 360 and 320; axe clean at 360 and 320 | Explicit roles (`build-table.tsx:63-101`) | `:384`, `:389-390` (mobile); `:413-426` (desktop, 1366 down to 320) | Met |
| **A7 (i)** | Classes unchanged against the `eeec4222` golden, with only the added attributes removed (correction 1) | — | `estimate-review-build-table.test.ts:119-244` | Met |
| **A7 (ii)** | CSS scoped, brace depth (correction 2); no other `src` file names the table | `globals.css:548-564` | `:246-295` | Met (QLT-N5-02 note) |
| **A7 (iii), (iv)** | `table` / `table-row-group` / `table-row` / `table-cell`, no `::before`, `thead` static at 768, 1366 and 1920; 767 is `grid`, 768 is `table-row` | Media query only | `estimate-review-build-phone.spec.ts:402-426` | Met |
| **A8** | The 15.x pins hold unchanged | Attributes only | `estimate-review-build-table.test.ts:35-111` and `estimate-review.spec.ts:297-313`, not in the diff | Met |
| **C14** | Assembly row: before the edit the gap is > own + 30; after the count is emptied, both line-2 cells are `none` and `[0, 0]`, and the gap is within 0.5 px of own; the same for a Part row with both cells emptied | — | `:259-325`, `:392-397`, at 360 and 320 | Met (DL-928's reading of the Part row) |
| **B1** | The library says the word and keeps `null` | `formula-preview.ts:142` | `formula-preview.test.ts` AC-8 `describe` | Met |
| **B1+** | A missing operand's `value` is `null`, never the word | `:139` unchanged | `describe('B1+ …')` | Met |
| **B2** | Present values byte for byte; a real zero is a figure | — | The AC-3 pins (not in the diff); `describe('B2 …')` | Met |
| **B3** | The component draws the plain word in the cells' classes; no span, emphasis, italic or dash; a figure as before | `formula-preview.tsx:48-51`, `:81` | `formula-preview-view.test.ts` (8 tests, ran in CI) | Met |
| **B4** | E2E: the result and the operand read the word; no `—` in the preview; at 360 one line, inside, no sideways scroll | — | `formula-editor.spec.ts:183-237` | Met |
| **B5** | One word, five copies equal | `formula-editor-texts.ts:57`; `formula-preview.ts:19` | `not-available-word.test.ts:32-41` | Met |
| **B6** | Axe clean with the word at 360 and 1280 | — | `formula-editor.spec.ts:239-243` | Met (QLT-N5-06) |
| **B7** (17.6) | "Shows in": nothing visible, `sr-only` "No formula", no `aria-hidden`, no dash; axe clean | `formula-editor.tsx:116`, `:124` | `config-formula-editor-conformance.test.ts:57-65`; `formula-editor.spec.ts:115-120` | Met |
| **B8** (17.10) | Input formula cell: exactly the `sr-only` span in table and cards; auto and code cells unchanged; E2E text outside `sr-only` empty; no dash in any formula cell; axe | `fields-table.tsx:27`, `:120`, `:129` | `config-fields-conformance.test.ts:78-92`; `config-fields.spec.ts:88-93`, `:102` | Met |
| 17.11 | SCR-21 left; sweep closed | `checkpoints-table.tsx` untouched | `config-checkpoints-screen.test.ts:54` unchanged | Met (QLT-N5-05) |
| DL-926 (4), DL-927 (3) tripwire | Only the named files and lines; `globals.css` append only; one `+export` in the library | 18 files, all on the list | `git diff --stat`, `-U0` | Met |
| NFR-002 | No figure reaches an Engineer | Lead/Admin table; Admin configuration screens; no server, route, view or access change | CI (security tests, cost-confidentiality scan) | Met (not engaged) |

## Scope read

- **In depth:** every product and test line of the range; the 16.6 block selector by selector (specificity against the utilities, the grid sizing, `:empty` against React's server markup, the absolute `thead` inside the `relative` wrapper); the preview's data path from `previewFormula` to the drawn cell; the commit order.
- **Lightly:** the ux-spec and mock-up changes of 16.10, 17.8 and 17.10 (not my lane).
- **Not covered:** any rendering (no browser, as the brief requires); Stage 11b and the CSS bytes of C8 (reviewer-performance); the N-5 push runs (in progress when read; C13 is master's); the delivery lead's hand-check.
- **Tooling gaps:** the `chrome-devtools` and `playwright` MCP servers were not connected. They were not needed, and the brief forbids browser use.

## Issues for other roles

- **Orchestrator:** add QLT-N5-01 to the DL-312 list beside QLT-N4-01 (both are untrue "dash" comments on view contracts), and optionally QLT-N5-02, -03 and -06. Keep the release note's claim inside QLT-N5-05's limits.
- **Master:** QLT-N5-01 is one comment line outside DL-927 (4) (a)'s widening. It needs your word only if it is to go before G8. C13 (the N-5 push runs) is yours to read.
- **Coordinator (after G8):** DL-926 (8)'s single constant; QLT-N5-04's helper idea goes with it.
- **qa-engineer:** none new. I agree that nothing was weakened (QLT-N5-08).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-eeec4222-n5/quality.md` (records-u worktree, not committed)
- Jira / GitHub updates: none (the brief asks for this file only). Read only: `gh pr view 1182 --json commits,headRefOid`, `gh run view 50737573162` (and its log), `gh run list --commit 543cb520…`
- Findings by severity (new this delta): Blocker 0 · Critical 0 · Major 0 · Minor 1 (QLT-N5-01) · Info 7 (QLT-N5-02 to QLT-N5-08)
- Earlier findings: QLT-N4-07 partly closed; QLT-N4-01, -02, -03, -04, -05, -06 still open or unchanged; QLT-N3-02, -03, -04 still open (Minor)
- Verdict: APPROVE WITH COMMENTS (nothing holds G8)
- Open questions: none
- Risks raised: none new
- Recommended next agent: orchestrator, to add QLT-N5-01 (and the optional Infos) to the DL-312 list, and to keep the release-note wording inside QLT-N5-05
