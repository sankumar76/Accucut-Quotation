# Review Report: final review, delta N-prime `cc89d87b` to N-double-prime `9b230d3b`: Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: correctness against the rulings and the decision log, edge cases, design, maintainability, test adequacy, and whether any test was weakened |
| Review round | Delta of the §9 (3) final review. Previous delta: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/quality.md` (`ec9fb15b` to `cc89d87b`). Baseline: `docs/06-reviews/final-g8/quality.md` |
| Range | `git diff cc89d87b 9b230d3b`: 3 squash merges, 29 files, +3,176 −78. Product files: `src/app/globals.css` (+39 −3), `src/components/features/estimate-review/review-row-line.tsx` (+1 −1), `review-texts.ts` (+2 −1) |
| Merges | #1156 AQP-653 (`8999a282`): F-2, the SCR-06 row wrap (A5.29), the DEF-231 baseline and the DEF-234 target size. #1158 AQP-525 (`7eb85cff`): the DEF-161 title and dialog waits, test only. #1157 AQP-656 (`9b230d3b`): F-1 and F-1d (A5.28), the failed-Recalculate message rows (A2.10, A2.12, A2.13), DEF-232's sentence, and the DL-877 title waits. It re-applies #1154 |
| Rulings read | `scr06-tree-look-2026-12-16.md` A5.28 (all of it, with A5.28.11), A2.10, A2.12, A2.13. `decision-log.md` DL-852, DL-860, DL-863, DL-864, DL-877, DL-878, DL-880, DL-884 to DL-894. DL-844 C8, for the unsaved sentence only. DL-890 (4) A1 to A10 and B1 to B4 are not raised again |
| Date | 2026-12-19 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. There are three Minors for the DL-312 list, and none of them holds G8 |

## Summary

**The product CSS of #1157 matches the rulings character for character.**
- **A5.28.1.** The A5.26 / A5.27 block's media query is now `(width < 768px), (width >= 1024px)` (`globals.css:515`). The five rules inside it are unchanged. The comment states the new reach: phones, a finger from 1024 px, not 768 to 1023 px, and the DEF-229 exception for the mouse alone (C5).
- **A2.13.2.** The seven message rules (`globals.css:469-477`) are A2.13.2's block exactly:
  - `display: contents` on the Recalculate wrapper;
  - `width: auto`, and `flex: 1 1 auto` below 768 px;
  - the alert at `order: -2` with `flex: 0 0 100%`, 8 by 12 px padding, 12 px type on a 16 px line and a 16 px icon;
  - a five-line clamp that only paints;
  - the busy `p` at `order: -1` with `flex: 0 0 100%` and `min-width: 0`, and nothing else.
- **The selectors reach nothing else, read from the markup at `9b230d3b`:**
  - `RecalculateButton` returns a fragment (Button, the polite `p`, `Notice`) inside a plain `div` (`review-actions.tsx:262`, `recalculate-button.tsx:99-106`).
  - Every other bar button draws `FirstOpenFailure`, which has `role="alert"` but no `data-slot="alert"`.
  - The busy-line rule sets no property that the idle `sr-only` paragraph would show. The unit guard asserts its declarations by exact equality.
  - The `max-width: 767px` media line uses the same query as the layered `.review-action-bar > *` rule (`globals.css:458`), so the button's grow cannot get out of step with the other items at a fractional width.

**#1156's CSS is correct as far as I read it** (QLT-N2-10).
- The 18 container-query limits are 112 + 14 L and 136 + 14 L, with no slip.
- Each fallback equals the utility it stands for (`grid`, `3 / span 2`, padding 0).
- A row with the triangle out-ranks every plain block.
- The limits rise with depth, so a shallower block never wraps a row that its own block would leave alone.

The DEF-234 change gives the row line's link `fine-wide:inline-flex fine-wide:items-center fine-wide:min-h-[24px]`, and `tailwind-merge` drops `TOUCH_LINK`'s `fine-wide:inline` and `fine-wide:min-h-0`. A unit test asserts both. The reason the change gives is not quite right (QLT-N2-05), but the change is.

**The tests measure what the rulings ask, apart from three narrower points.**
- **`pressAtTheCentre`** meets DL-878 (2) (b) to (d). It asserts all of these before the press: visible, enabled, the box wholly inside the viewport, and `elementFromPoint` at the centre inside the button. It presses with `page.mouse.click` at that centre. It asserts scrollY within 1 px right after the press. Any scroll in between fails closed.
- **`scrollCostLinksClear`** tests intersection by rectangle against every visible `[data-sticky-bar]`, each where it is at that moment (DL-884 (3), DL-885). Its link filter misses the tree's cost-details links, so "every link" is the row line's link only (QLT-N2-01).
- **The busy and settled axe phases.** The refresh is held by a gate on the RSC request. `aria-busy="true"` is asserted just before the busy scan. The busy scan runs at 1024 and 320 px (TL-23 item 7). The settled scan runs at all five looks (TL-23).
- **The DL-877 title waits** sit immediately before the scan and after each case's own URL and heading checks, as DL-877 (a) says. The two literals are pinned by a unit test that reads the page files.
- **Shift+Tab** is not checked where nothing follows Recalculate (QLT-N2-02).
- **The second ruled sentence** of the message row (the 80-character "unsaved" sentence) is never drawn by an E2E case (QLT-N2-03).

**No test was weakened**, against N-prime or against #1154. I checked this myself, line by line; see "Test changes" below.

| Severity | Count (new this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 3 (QLT-N2-01 to QLT-N2-03) |
| Info | 7 (QLT-N2-04 to QLT-N2-10) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading | `git fetch`, then `git diff cc89d87b 9b230d3b`, `git show 9b230d3b:<path>` and `git grep … 9b230d3b`, from the main checkout (no checkout or switch) | Done. Read: every changed line; the markup the CSS keys on (`review-actions.tsx`, `recalculate-button.tsx`, `first-open-failure.tsx`, `notice.tsx`, `alert.tsx`, `review-tree-row.tsx`, `review-row-line.tsx`, `tree-row-face.tsx`, `touch-link.ts`, `cn.ts`); and the whole of the new specs and support files of #1157 and #1158 |
| Rulings and decisions | A5.28, A2.10, A2.12, A2.13; the DLs listed above | Read. Conformance is in the table at the end |
| Test-change audit, against N-prime | Every `-` line under `tests/` in `cc89d87b..9b230d3b` | No weakening (QLT-N2-08) |
| Test-change audit, against #1154 | `git diff -U0 b81f4e73 9b230d3b` on #1154's 15 files | The removed lines are only the three edits DL-880 (1)(a) names, plus #1156's own lines in `globals.css`, `deep-tree.ts` and the width-touch spec (QLT-N2-08) |
| CI on `9b230d3b` (read only) | `gh run view 50437507785` (jobs), `gh run view --log`, filtered to `[A-clear]` and `[A-geo]` | **success**, all 7 jobs (push, head `9b230d3b…`). The 15 `[A-clear]` summaries read "of 1" in every look. Three looks scrolled their link (QLT-N2-04) |
| Suites run locally | none | **Not run.** The brief forbids builds, npm, tests and browsers. Test results are master's CI read (DL-894) and my `gh` read above |

## Findings (new)

| ID | Severity | File:line (`9b230d3b`) | Rule / ruling | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-N2-01 | Minor | `tests/e2e/estimate-review-recalc-error.spec.ts:400`, `:417` (`scrollCostLinksClear`), `:196` (`printGeometry`); docblock `:388-392`; `src/components/features/estimate-review/review-tree-row.tsx:129-130` | DL-880 (e) ("every cost-details link is clear of both bars"); DL-885 (2)(c) ("**Every** visible link is asserted") | **The check reads only the row line's link, though it says "EVERY visible link".** The filter is `textContent.trim() === 'View cost details'`. Each tree row's cost-details link holds an `sr-only` " for <slNo> <name>" (`review-tree-row.tsx:130`), so its textContent never equals the label, and every tree link is left out without a word. CI shows this: all 15 `[A-clear]` summaries of run 50437507785 read "of 1" link. In the unlocked state the figures are current (`review-texts.ts:84`), and the tree draws a cost-details link on every figured row (`review-tree-row.tsx:125`). Those links are neither moved clear nor asserted before the settled scan. This is by code reading: I did not measure whether the card is open, or where its links sit, at each look | It cannot pass falsely for the link it reads. But the assertion and its printed line claim a wider scope than they check, which is the pattern DL-884 refused ("an assertion must state what it measures"). If a tree link is ever under a bar at the settled scan, nothing says so. That is the case DL-865 (A) was written for | Match the visible text, not the raw `textContent`: reuse `readableText` from `support/deep-tree.ts` (text nodes outside `.sr-only`), or select `a[href*="/costs/"]`. Apply it at `:196`, `:400` and `:417`. **Test:** in the unlocked state at 1024 x 768, the `[A-clear]` count then reads 1 + the number of figured rows, and any tree link left under `div#review-actions` fails the case |
| QLT-N2-02 | Minor | `tests/e2e/estimate-review-recalc-error.spec.ts:499-501` (`expectTabOrder`), docblock `:484`; `tests/e2e/estimate-review-recalc-error-production.spec.ts:62-64` | TL-23; the spec's own docblock ("Tab goes … to the next stop, and Shift+Tab comes back") | **Where nothing follows Recalculate (never, unlocked), the Shift+Tab return can never fail.** After `Shift+Tab` the case calls `button.focus()` and then asserts `toBeFocused()`. So the assertion checks the script's own focus call, not the keyboard. The production cell, where focus is on `body` and no overlay host is in the way, does the same | The docblock claims a check the code does not make, the QLT-DNP-01 pattern. TL-23's ruled term (the forward Tab) is fully met, so this is maintainability, not conformance | In the production cell, assert after `Shift+Tab` that the focus is on `#review-calculate` before any `focus()` call. In the development case, keep the forced focus only when the Tab read was `dev-tools`, and say so in the docblock. **Test:** a stop inserted after Recalculate that only Shift+Tab meets would then fail on production |
| QLT-N2-03 | Minor | `tests/e2e/estimate-review-recalc-error.spec.ts:547` (only a forced 500); `src/components/features/estimate-recalculate/recalculate-button.tsx:90` (the refused path draws `outcome.title`) | A2.12 item 5 (TL-22 item 2: "for the 80-character sentence: 1, 1, 2 and 3 lines"; item 5: "for both sentences at all five looks"); DL-844 C8 ("the unsaved sentence … at 360 and 320 fixed from the first CI run, at most 4") | **The second ruled sentence is never drawn by E2E.** `RECALCULATE_UNSAVED_TITLE` reaches the message row through the refused path. It is only unit-tested as a string (`tests/unit/review-save-gate.test.ts:57`). The rows that DL-844 C8 says are "fixed from the first CI run" were never read. A2.12 item 4's clamp guard therefore has evidence for one sentence only | The risk is low. The sentence is 80 characters against the 111 that are measured, so it cannot reach the five-line clamp where the longer one does not. But it is a ruled test item with no case, and no DL I read drops it | One look pair (1024 x 768 mouse, 320 x 640 touch) that makes the save gate refuse, as `review-save-gate.test.ts` drives it, and then runs `judgeMessage` with the unsaved sentence and its own pinned n. **Test:** the scrollHeight clamp check on a second sentence |
| QLT-N2-04 | Info (for master and QA) | `tests/e2e/estimate-review-recalc-error.spec.ts:393-442`; run 50437507785 | DL-880 (1) ("the settled position … is deterministic per look, so the scroll is expected to do nothing in most looks"); DL-888 (3)(b) | **The settled position is not the same in every run.** DL-888 read two scrolled looks in #1157's run of record: unlocked 1024 and never 1366. The N-double-prime push run scrolled three. The third is cleared 1366 x 768: the link was at 754 to 778, under `div#review-actions` and partly below a 768 px viewport, and after the scroll it was at 373 to 397, under no bar. Every assertion held | This is not a fault: the helper exists so the scan never reads a link under a bar. But DL-880's premise does not hold, so a run-to-run difference in the `[A-clear]` count is expected. It is not a signal | Record this beside DEF-235 (A9). No code change |
| QLT-N2-05 | Info (text only) | `tests/unit/review-assembly-row.test.ts:45`; `tests/e2e/estimate-review-target-size.spec.ts:42`; `src/components/features/estimate-review/review-row-line.tsx:42`, `:45` | DL-852 (d2) | **The reason given for the DEF-234 fix does not fit this link.** The link is a flex item of `p.flex` (`review-row-line.tsx:42`), so its `display: inline` is computed as `block`, and `min-height` would have applied. The fix is still the right one: `inline-flex` with `items-center` centres the label in the 24 px box, and that is why the row line grows evenly (DL-852 (d5)). The unit test's title and the spec's docblock repeat DL-852 (d2)'s premise | A later reader may think the `inline-flex` is needed for the height and remove `items-center`, or carry the wrong reason to other links | Change both texts to "a 24 px box with its label centred (`items-center`)". No assertion changes |
| QLT-N2-06 | Info | `tests/unit/axe-settle.test.ts:279` | DL-877 (a), (b) | The case's title says "the waits are named in no other file". Since DL-877 they are named in `account.spec.ts` and `overdue-bell.spec.ts` too, and the case only checks `design-system.ts`. DL-877 (a)'s placement at sites 3 and 4 (immediately before the scan) has no structural pin like the ED-37 and TS-9 ones (`:251-277`). The literals are pinned (`page-title-literals.test.ts`) | The title overstates what the test checks. Placement at sites 3 and 4 is held only by review | Reword the title. Optionally, add the two call sites to the "where the waits stand" block with the same regex form |
| QLT-N2-07 | Info | `tests/e2e/estimate-review-recalc-error.spec.ts:239` | A2.10.6 item 2 ("n counted from the text's client rects") | n is worked out from the row's height, `round((h - 18) / 16)`, not counted from the text's rects. Since n is pinned (`PRINTED_LINES`), the height is still held to 18 + 16 n ± 2, so the check gives the same result | — | None needed. If n is ever unpinned, count it from the description's client rects as the ruling says |
| QLT-N2-08 | Info (test-change audit) | See "Test changes" below | Brief: no test weakened | Every removed or changed assertion is replaced by one that is at least as strict, or is a ruled replacement (DL-852 (1), (2); DL-880 (1)(a)) | — | — |
| QLT-N2-09 | Info (good practice) | `globals.css:469-477`, `:515`; `tests/unit/engineer-row-wrap-css.test.ts`; `tests/unit/review-action-bar-message-css.test.ts`; `tests/e2e/estimate-tree-wrap-touch.spec.ts`; `estimate-review-recalc-error.spec.ts:354-376` | — | Done well. **The CSS** is the rulings' own text, and the unit guards fix it by exact equality (the busy-line rule's declarations are equal, not just "contains"). **The A5.28 cells** match A5.28.3, A5.28.4 and C3 in every cell I checked. The five edge cells are exactly C4's, with their caps. C4's "at most 3 lines" follows from the cap together with the height-from-lines check, so it is enforced. C6's preconditions (stored width polled, drawer still, 14 rows found, a triangle on each flagged row) are asserted, not printed. **The message spec** reads the bar before the press, during the held refresh and after the release, relative to the bar, which A2.13.2 needs for a bar that grows upward. **`pressAtTheCentre`** fails closed at each step | — | — |
| QLT-N2-10 | Info (scope note) | `globals.css:524-548` (#1156, A5.29) | A5.29, DL-850 (brief: not among the rulings to read) | Checked, as arithmetic and cascade only: (a) the 18 limits; (b) each fallback against today's utilities (`review-tree-row.tsx:86`, `:115`, `:126`; `tree-row-face.tsx:56`); (c) specificity, where triangle is (0,3,3) or more against plain (0,1,0); (d) the rising limits. I did not check #1156's pinned cells against A5.29's tables. `container-type: inline-size` on `[data-review-row]` is safe for the subgrid, because the subgrid is the link, a child of the container, and the row's width comes from its `li` | — | If master wants A5.29's tables checked cell by cell, that is a separate read |

## Test changes (QLT-N2-08 in detail)

| File:line (`9b230d3b`) | What changed | Reason stated, and its authority | Weakened? |
|---|---|---|---|
| `tests/e2e/estimate-tree-deep-rows.spec.ts` (removed: "DEF-226 (A5.26 baseline): SCR-06 … stays 56 px") | Replaced by six F-2 cases: mouse, finger and phone, each plain and with the triangle (`readLeadCells`) | DL-840 withdrew the 56 px premise (the case read the page before the stored width was applied, DEF-231). DL-852 (1) option (a) | **No.** The old case passed on a page that had not yet applied the width. Its page and body = 0 term lives on in `lead-wrap.ts:496` (F2-4) |
| `tests/e2e/estimate-tree-width-touch.spec.ts:220-227` | `name.width` against 63 and 44 became `name.column` against 63 and 44, plus the box at 89 and 70 (±1) and `paddingRight === 26` | DL-852 (b1), (b2) | No: stricter (the same quantity, two pins added) |
| `tests/e2e/estimate-tree-width-touch.spec.ts:253-258` | The same change for the Lead's rows, with `paddingRight === 0` | DL-854 (2a) | No: stricter |
| `tests/e2e/estimate-tree-width-touch.spec.ts:332-368` (DEF-227 (a)) | The count's 2-line expectations at 248 px (level 3) and up to 280 px (level 4) became 1 line at all four widths. The `room < 24` hang check runs only on rows that are not wrapped. Wrapped rows get F2-5's start and end positions. `expectWidth` was added before the readings | A5.29.6, DL-850 (6) b, DL-852 (2) ("on a row that wraps, the hang and count checks are replaced by F2-5's position checks") | No. The value changes because the ruled layout changes. The wrap state at each width is asserted against the limit, and `expectWidth` closes the DEF-231 gap |
| `tests/e2e/lead-warning.spec.ts:159-162` | The alert's old sentence became the spec's sentence, plus `not.toContainText('Nothing was changed')` | DEF-232, A2.12 item 2 | No: stricter |
| `tests/e2e/estimate-review-production.spec.ts` | `leadWithTask` and `HEADERS` moved to `support/production-lead.ts` as `PRODUCTION_HEADERS` | Shared with the new production cell | No. The function and the headers are the same, token for token |
| `tests/e2e/support/deep-tree.ts:84`, `:102` | `deepEstimate` gains an optional `{ levelFive }`. The level-4 Sub-Assembly's id is kept in a variable | F-2's plain level-5 row | No. Default behaviour is unchanged |
| `tests/e2e/estimate-tree-deep-rows.spec.ts` (`isCalculate`) | Moved to `support/lead-wrap.ts:31` | Shared | No. The body is the same |
| `estimate-review-recalc-error.spec.ts`, against #1154 `b81f4e73` | `axe(page)` became `axe(page, phase)`. The failed press `button(page).click()` became `pressAtTheCentre`. `__probe` became `__sameNode` | DL-880 (1)(a), which names exactly these three edits. DL-878 (2) | No. `pressAtTheCentre` asserts more than `click()` checked. The label only names the phase in a failure |
| Every other file in the range | Added lines only | — | — |

## Re-check of the open findings at `9b230d3b`

| Finding | Severity | At `9b230d3b` | Evidence |
|---|---|---|---|
| QLT-DNP-01 | Minor | **Still open.** The dead check is now at `estimate-tree-deep-rows.spec.ts:328` | Same line, moved by #1156's print at `:230` |
| QLT-DNP-02 | Minor | **Still open, and re-written without the correction.** #1157 rewrote the A5.26 comment (`globals.css:514`). It still says the icon "can never sit alone on the second line" and "no row of level 1 or 2 at 248 px or wider", which A5.27 (a) and (b) narrow. The level-5 comment is at `deep-rows.spec.ts:429` | `git show 9b230d3b:src/app/globals.css` |
| QLT-DNP-03 | Minor | Unchanged (the main case's height formula, now `:385-387`, is not touched) | Diff hunks |
| QLT-DNP-04 to QLT-DNP-10 | Info | Unchanged | — |
| QLT-G8-01 (#1089) | Major | **Still fixed** (`figure-tiles.tsx` and `estimate-review.tsx` are not in the range) | `git diff --stat` |
| QLT-G8-02 to QLT-G8-05, QLT-DN-01 to QLT-DN-04, QLT-DN-06 | Minor / Info | Unchanged (their files are not in the range) | DL-312 list |

## AC / ruling conformance

| Merge / item | Requirement | Implemented in (`9b230d3b`) | Tested by | Result |
|---|---|---|---|---|
| #1157, F-1 and F-1d (A5.28.1, DL-838, DL-843 C5) | The A5.26 / A5.27 block reaches phones and the finger, five rules unchanged, not 768 to 1023 px. The comment states the reach | `globals.css:514-521` | `engineer-row-wrap-css.test.ts` (one block, the five rules exactly, no `pointer`, unlayered, the comment's words) | Met |
| A5.28.3 and A5.28.4 with C1, C3 and C4 | The flagged and plain cells: 320 and 360 phones; finger at T = 300, 310, 320, 330, 360, 400 at 1024 and 1366. State, box, column, lines **equal**, link. Five edge cells with caps | CSS above | `estimate-tree-wrap-touch.spec.ts` (`PHONES`, `fingerPlain`, `FINGER_FLAGGED`, `judge`) | Met. Every cell I checked agrees with the tables and with DL-852 (3)'s erratum. Wrapped finger links pin 54 against the ruling's 52, within ±2 (DL-852 "Noted") |
| A5.28.9 items 1 to 4 (the terms on every cell, no exception) | Both marks inside the name's span; centres within 2 px; the triangle after the icon; the name's box inside the link; page and body 0, `li` and nav at most 1, `treeBoxProblems` empty; column at least 34; no word broken twice | — | `termFailures`, `overflowFailures` | Met. 248 to 299 px is mouse-only (the DL-820 touch floor), so it is not a touch cell. Levels 6 to 10 on touch are modelled (A5.28.7) and not in the fixture, as the ruling allows |
| A5.28.9 item 7 | The mouse cases, the DEF-229 exception and SCR-07 green with no edit | — | Those cases are not edited in the range. DL-894: CI clean | Met |
| #1157, A2.10, A2.12, A2.13 (DL-844 C7, C8; DL-847) | The message is a full-width first row; the busy line is a full-width row between it and the buttons; button membership unchanged; never 3 button rows at 1024 or 1366; the five-line clamp never reached; focus stays on Recalculate; no retry control; TL-21 static at 320 x 256 | `globals.css:469-477` | `estimate-review-recalc-error.spec.ts` (`judgeMessage`, `judgeSettled`, `judgeBusy`, `judgeButtons`, the 320 x 256 block, the fresh-load comparison); `review-action-bar-message-css.test.ts` | Met for the spec sentence. QLT-N2-03: the unsaved sentence has no case |
| #1157, DEF-232 (A2.12 item 2) | `CALCULATE_FAILED` is the spec's sentence, without "Nothing was changed" or "reference" | `review-texts.ts:81` | `calculate-failed-text.test.ts`; `judgeMessage`; `lead-warning.spec.ts:159-162` | Met |
| TL-23 (DL-857 (1), DL-860 (b1) to (b7)) | Tab from Recalculate as before the error. Past the last stop: body, or on the development server only, the exact overlay structure. Production asserts 0 portals and 0 overlay scripts | `tab-stops.ts:43-47` | `expectTabOrder`, the production cell, `tab-stops-exception.test.ts` | Met (QLT-N2-02 concerns the Shift+Tab return only) |
| DL-878 (2), DL-880 (1) (the failed press) | Asserted visible, enabled, in the viewport, uncovered at the centre; a mouse press at that centre; scrollY ± 1 right after | `recalc-error.spec.ts:354-376` | — | Met. The finger looks keep a mouse press, as DL-880 (2) rules |
| DL-880 (e), DL-884, DL-885 (before the settled scan) | Each link that overlaps any visible bar by more than 1 px on both axes is scrolled clear; every link is asserted to overlap no bar; focus on Recalculate; the bar's height ± 1 | `recalc-error.spec.ts:393-442` | — | Met for the row line's link. QLT-N2-01: the tree's links are outside the filter |
| TL-23 item 7 and TL-23 (the axe phases) | Busy scan at 1024 x 768 and 320 x 640 during the held refresh; settled scan at all five looks | `:567-570`, `:598`, `:662` | Gate on the RSC request; `aria-busy` asserted just before the busy scan | Met |
| #1156, DEF-234 (DL-852 (d1) to (d5); DL-858) | This one link only. A 24 px box with a mouse from 1024 px, measured, not just a class. Axe in four states at 1024 x 768 with no exception | `review-row-line.tsx:45` | `estimate-review-target-size.spec.ts`; `review-assembly-row.test.ts:41-54` | Met (QLT-N2-05: wording only) |
| #1158 and DL-877 (DEF-161) | The exact title just before the scan at ED-37 (2 sites), TS-9 (whole-page scan), the overdue bell and account. The dialog at rest at the ED-37 delete dialog and the TS-9 dialog. Default timeout, a timeout fails the case, one print per wait | `axe-settle.ts`; the five call sites | `axe-settle.test.ts`, `page-title-literals.test.ts` | Met. DL-878 (4b) has already accepted that the title wait is not the fix for finding 2, so it is not raised again (QLT-N2-06 is about the test's wording) |
| #1156, F-2 (A5.29, DL-850) | The Lead's row wraps by its own width in every look | `globals.css:524-548` | `estimate-tree-deep-rows.spec.ts` F-2 cases; `lead-wrap.ts`; `scr06-row-wrap-css.test.ts` | Arithmetic and cascade checked (QLT-N2-10). The cell tables were not reviewed here |
| RISK-060 / DL-613 | `/estimates/[code]` at most 197,000 B | CSS and one class string | Stage 11b: 196,964 B (DL-894 (e)) | Met |
| NFR-002 | No cost reaches the Engineer | No server or data change. `a[data-part-id]` is layout only. The cost line rules key on the Lead's `[data-review-row]` | — | Met (not touched) |

## Scope read

- **In depth:**
  - the whole product diff;
  - the markup the selectors key on;
  - every changed test line;
  - the whole of `estimate-review-recalc-error.spec.ts`, its production cell, `tab-stops.ts`, `axe-settle.ts`, `estimate-tree-wrap-touch.spec.ts`, `estimate-review-target-size.spec.ts` and the four new CSS or literal unit guards;
  - the `[A-clear]` and `[A-geo]` lines of run 50437507785.
- **Lightly:** `lead-wrap.ts` and the F-2 cell tables (#1156, QLT-N2-10).
- **Not covered:**
  - any rendering (no browser, as the brief requires);
  - set-W fonts;
  - the Nightlies 50437671855 and 50437727636 (reviewer-performance);
  - #1161 (off `master`).
- **Tooling gaps:** the `chrome-devtools` and `playwright` MCP servers failed to connect. They were not needed, and the brief forbids browser use.

## Issues for other roles

- **developer (DL-312 list, after G8 or in a quiet slot):**
  - QLT-N2-01: match the visible text in the cost-link filter, at three sites;
  - QLT-N2-02: assert the Shift+Tab return on production;
  - QLT-N2-03: add one unsaved-sentence look pair;
  - QLT-N2-05 and QLT-N2-06: text only.
  - Also QLT-DNP-02 again: the A5.26 comment was rewritten in this range without its A5.27 correction.
- **master:**
  - rule whether DL-880 (e)'s "every cost-details link" includes the tree's links (QLT-N2-01). If it does, this stays a Minor for the DL-312 list, not a G8 hold, because the run is green and the row line's link is asserted;
  - note QLT-N2-04 against DL-880 (1)'s "deterministic per look".
- **qa-engineer:** QLT-N2-04, for the DEF-235 (A9) record. The `[A-clear]` scroll count can differ between runs.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-cc89d87b-n2/quality.md` (records-u worktree; not committed, as the brief says)
- Jira / GitHub updates: none. The brief asks for this one file only, and the orchestrator commits it. Read-only `gh run view` on CI 50437507785
- Findings by severity (new this delta): Blocker 0 · Critical 0 · Major 0 · Minor 3 (QLT-N2-01 to QLT-N2-03) · Info 7 (QLT-N2-04 to QLT-N2-10)
- Verdict: APPROVE WITH COMMENTS (none holds G8)
- Open questions: QLT-N2-01 for master (does DL-880 (e) cover the tree's cost-details links?)
- Risks raised: none new
- Recommended next agent: orchestrator, to commit this file with the sibling delta reports, add the three Minors to the DL-312 list, and pass QLT-N2-01 and QLT-N2-04 to master
