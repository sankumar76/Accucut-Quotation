# PR #1182 (AQP-643): C5 "nothing weakened" check

- Role: qa-engineer. Date: 2026-12-21. Read-only on the code worktree; no browser, no build, no E2E run.
- Binding text: DL-926 C5, C6 and (4); ruling `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md` sections 16 (A1 to A8) and 17 (B1 to B8, B1+, 17.6, 17.10).
- Range: `eeec42227edc1f6bdac8bb743e5398bdab1b66f6` to `4e24740ddbc19c0a7b76e5a6ee741e49de1c926b` (head confirmed with `git rev-parse HEAD`; working tree clean).
- Companion of: `docs/07-qa/delta-N4-eeec4222-qa.md` (the N4 delta). This file covers the PR's test diff only.

## Verdict

**NOTHING WEAKENED.** Every removed or changed line of `tests/` is on DL-926's accepted list, each replacement is equal or stricter, and everything else is byte for byte. Three notes below are for master and the ux-expert (none is a weakening; N-1 is a term that was deliberately made less strict than ruled in a NEW test, and needs a word).

## 1. The diff, line by line

`git diff -U0 eeec4222 4e24740d -- tests | grep -c '^-[^-]'` is **23** removed lines in 5 files. The accepted list (DL-926 C5) has exactly 23 lines. Every one is matched below, with no extra and none missing.

| File (lines of `eeec4222`) | Removed | On the C5 list | What replaced it | Equal or stricter |
|---|---|---|---|---|
| `tests/unit/config/formula-preview.test.ts` `:10` | 1 | yes, comment | "reads Not available" in the header | n/a (comment) |
| same `:84`, `:85`, `:89`, `:94` | 4 | yes, titles | "reads Not available ..." | n/a (titles) |
| same `:86`, `:90`, `:91`, `:95` | 4 | yes | only `'—'` becomes `'Not available'`; `value: null` and each `previewOf(...)` call are unchanged (read in the `-U0` hunks) | yes, same matcher `toMatchObject` |
| `tests/integration/config/save-formula.test.ts` `:242`, `:244` | 2 | yes | title; `shown: '—'` becomes `shown: 'Not available'`, `value: null` kept | yes |
| `tests/unit/config-formula-editor-conformance.test.ts` `:10` | 1 | yes, comment | "nothing visible ..." | n/a |
| same `:57`, `:59` | 2 | yes (C5 says `:57-59`; `:58` is untouched, which is less than allowed) | title; the one regex replaced by: the row is found, its inner HTML `toBe` exactly `<span class="sr-only">No formula</span>`, no `aria-hidden`, no `—` in the row, no `—` in the whole page | stricter (old regex allowed anything around the dash span; new is exact equality plus two negatives) |
| `tests/unit/config-fields-conformance.test.ts` `:13` | 1 | yes, comment | n/a | n/a |
| same `:78`, `:79`, `:80` | 3 | yes (`:78-80`) | title, render and regex replaced by: the formula cell of both layouts `toEqual` the two exact hidden spans, the table cell contains the exact div, whole render has no `—`, no `aria-hidden` `text-ink-3` span; plus a new case that an auto field with no lookup still shows the visible "No formula" and a field with a formula still shows its `code` (B8's last clause) | stricter |
| `tests/e2e/formula-editor.spec.ts` `:101` | 1 | yes, comment | n/a | n/a |
| same `:165` | 1 | yes, title | "... and Not available for no figure" | n/a |
| same `:180` (the stub's `preview:` line) | 1 | yes, by meaning: C5 lists `:183` "with the stub's operand added"; the operand is added on `:180`, the stub line. Same item, a line number the list gives as `:183`. Only the added operand `{ name: 'Cutting-Rate-per-Sec', value: null }` differs; `estimateCode`, `slNo`, `value`, `shown` and the `P Cutting Time` operand are unchanged | yes |
| same `:183` | 1 | yes | `answer('—', null)` becomes `answer('Not available', null)` | yes |
| same `:191` | 1 | yes | `toHaveText('—')` becomes `toHaveText('Not available')` | yes, same matcher |
| **Total** | **23** | **23** | | |

Files with **0 removed lines** (additions only, `git diff --numstat`): `estimate-review-build-table.test.ts` (+288), `not-available-word.test.ts` (+16, its two existing assertions at `:14` and `:23` untouched), `config-fields.spec.ts` (+19), `estimate-review-build-phone.spec.ts` (new, +356), `formula-preview-view.test.ts` (new, +109).

Files in the C5 "stays byte for byte" list and **absent from the diff** (confirmed with `git diff --stat` and `git ls-files`): `estimate-review.spec.ts` (so `:297-313`), `review-inputs-block.test.ts` (`:200`), `config-checkpoints-screen.test.ts` (`:54`), `formula-editor-client.test.ts` (`:49-50` not taken, which DL-926 (4) allows). The AC-3 `describe` of `formula-preview.test.ts` (`:51-82`) is not in any hunk: the first hunk starts at `:84`.

## 2. No weakening devices

`git diff -U0 eeec4222 4e24740d -- tests`, added lines searched for `.skip`, `.only`, `fixme`, `.fail(`, `timeout`, `retry`, `expect.soft`, `test.slow`, `toBeGreaterThanOrEqual`, `toBeLessThan`, `toContain`, `toMatch`.

- `.only`, `fixme`, `.fail(`, `retry`, `expect.soft`, `timeout`: none.
- `test.skip(testInfo.project.name ...)`: three, all in the **new** `estimate-review-build-phone.spec.ts` (`:308`, `:332`, `:343`). Each selects the project whose width the case owns, so each term runs once, at its own width. No existing test gets a skip. `tests/unit/own-width-files.test.ts` and `one-width-tag.test.ts` pass with them (section 4).
- `test.slow()`: two, in the **new** spec (`:305`, `:329`), as the same-folder specs do for heavy fixtures. It lengthens a new test's timeout, never an existing one's.
- Matchers: every `toContain` and `toMatch` in added lines is either on a new test, or in a replacement that is stricter than the line it replaces (section 1). No existing assertion's matcher is loosened. Removed assertions: none (every removed assertion has a replacement that is equal or stricter).
- Guards untouched: `git diff --stat eeec4222 4e24740d -- playwright.config.ts tests/e2e/support vitest.config.ts .github package.json` is empty. The full-range stat is 18 files: 8 in `src`, 10 in `tests`.

## 3. Terms to tests (file:line at `4e24740d`)

Unit tests are run by me (section 4). E2E tests are read only; they run in CI.

| Term | Test(s) | Notes |
|---|---|---|
| **A1** no break in a word | `tests/e2e/estimate-review-build-phone.spec.ts:126-134` (`readPartWords`), `expectNoBrokenWords` (`:153`), called at `:316` in the `:307` case at 360 and 320 | one rect per word via `/[^\s-]+/g`, `.sr-only` skipped, `right <= region.right + EDGE`, `left >= region.left - EDGE`; non-vacuous guard at 320 (`cells.some(lines >= 2)`) present. `EDGE = 0.5` (`:40`) is the ruling's 0.5 |
| **A2** BG inside viewport, no sideways scroll | same file, `expectInsideAndNoSidewaysScroll`, called in `:307` case | region `scrollWidth <= clientWidth`, `scrollLeft` 0, page `scrollWidth <= innerWidth`, each BG and total figure `left >= 0`, `right <= innerWidth`, `right <= region.right + EDGE` |
| **A3** one column | `expectOneColumn`, same case | max minus min of right edges `<= 1` |
| **A4** empty cells draw nothing | `readEmptyCells` / `expectEmptyCellsDrawNothing`, called last in the `:307` case | blanked count and BG: `::before` `none`, height `[0, 0]`; word cell: label starts `"BG"`, one line, right edge inside region. **Assembly BG: see N-1** |
| **A5** order and place | `expectCardOrder`, same case | Sl and Part tops within 2 px; count top `>= part.bottom - EDGE` (ruling: "at or below"; 0.5 px tolerance, see N-3); BG right edge greater than count's |
| **A6** still a table | `:307` case (`roleCounts` equal at 360 and 320, `expectNoAxeViolations` at both); `:342` case (counts at 1366, then 1920, then 360 and 320, table 1, columnheader 4) | axe with the panel open (`openPanel`) |
| **A7 (i)** golden markup | `tests/unit/estimate-review-build-table.test.ts:230-244` (two tests, `:231`, `:236`) | strip is the ruling's correction 1: never the wrapper's `region`. Green on `eeec4222` per the PR's red run (not re-run by me on `eeec4222`) |
| **A7 (ii)** CSS scoped | same file `:246-295` (four tests, `:251`, `:256`, `:270`, `:276`) | brace-depth test is the ruling's correction 2 (commit `8f435c0c`); also the "no other file of `src` names `data-build-table`" test at `:276` |
| **A7 (iii)** computed look | `estimate-review-build-phone.spec.ts:331` (768), `:342` (1366, 1920), via `expectTheTable` (`table`, `table-row-group`, `table-row`, `table-cell`, `::before` all `none`, heading row and head `static`) | |
| **A7 (iv)** boundary | same file `:331`: `grid` at 767, `table-row` at 768 | one test, two `setViewportSize` calls (`resize`) |
| **A8** the 15.x pins hold | `estimate-review-build-table.test.ts:38-110` and `estimate-review.spec.ts:297-313` unchanged (section 1); `:38-110` pass (section 4) | `estimate-review.spec.ts` runs in CI |
| 16.6, 16.7 (supporting) | `estimate-review-build-table.test.ts:297-355` (16.7, 8 tests), `:357-395` (16.6, 5 tests) | extra pins beyond A1 to A8 |
| **B1** the word, `null` kept | `tests/unit/config/formula-preview.test.ts:84-98` (three AC-8 tests, the four formulas `P / Q`, `AK * 2`, `Material-Price-per-kg`, `P * Plating-rate-per-sqin`) | |
| **B1+** operand `null` at the library | same file `:100-113` (`:101` and `:108`) | operand values `['96', null]`, names, the word never in a `value` |
| **B2** present values identical, real 0 | same file `:51-82` unchanged (AC-3: `45.12`, `13.71`, `5.88`, `165.60`); new `:115-126` (`shown '0.00'`, `value '0'` not null; operand `'0'` never null) | |
| **B3** component draws the word plainly | `tests/unit/config/formula-preview-view.test.ts:51-92` (6 tests: dd text `96`, word, `0`; result classes; operand classes; no `span`, `em`, `italic`, `—`; `value null` reads the word whatever `shown` says; non-decimal operand) and `:94-109` (figure render, no word; exact zero draws `0.00`) | file name is `.test.ts`, see N-2 |
| **B4** E2E editor AC-8 | `tests/e2e/formula-editor.spec.ts:183` (title), `:198-208` (stub with the operand), `:210` (`answer('Not available', null)`), `:218` (`toHaveText('Not available')`), `:220-236` (operand `dd`, whole region `not.toContainText('—')`, at 360: one line, inside the screen, no sideways scroll) | phone branch gated on width `<= 767` (`PHONE_MAX`), so it runs in the `mobile` project only, as ruled |
| **B5** one word | `tests/unit/not-available-word.test.ts:32-44` | both constants `'Not available'`, equal to REVIEW, COST_DETAILS and WORKING |
| **B6** axe | `tests/e2e/formula-editor.spec.ts:238-242` (360 and 1280) | |
| **B7** "Shows in" | unit `tests/unit/config-formula-editor-conformance.test.ts:57-66` (test at `:58`); E2E `tests/e2e/formula-editor.spec.ts:115-121` (text outside `.sr-only` equals exactly `Shows in the cost details as`, `.sr-only` reads `No formula`, no `—`; the existing axe call stays at `:100`, and a new one at `:121`) | |
| **B8** fields list input | unit `tests/unit/config-fields-conformance.test.ts:79` and `:88` (two tests); E2E `tests/e2e/config-fields.spec.ts:28` (helper) and `:88-93` (the input's formula cell empty outside `.sr-only`, hidden words `No formula`, no `—` in any visible row) | The ruling also asks for axe on the list at 360 and 1280; the existing axe calls at `config-fields.spec.ts:102`, `:165`, `:186` are unchanged and are not new for B8. Whether they run at 360 and 1280 is for CI to show, and I did not add to them |
| 17.10 cards | `config-fields-conformance.test.ts:79`: the `cells` list holds two matches (table and card), both equal the exact span | |
| API term (`null` stays `null`) | B1+, B1, B2 above (`value` kept at the library layer), and `save-formula.test.ts:242-244` through the real service | integration needs Postgres; I did not run it (see section 4) |

Every term of A1 to A8, B1 to B8 and B1+ has at least one test. No term is without a test.

## 4. What I ran

All with explicit file names in `fix-aqp643-phone-table` at `4e24740d`:

`npx vitest run tests/unit/estimate-review-build-table.test.ts tests/unit/config/formula-preview.test.ts tests/unit/config/formula-preview-view.test.ts tests/unit/not-available-word.test.ts tests/unit/config-fields-conformance.test.ts tests/unit/config-formula-editor-conformance.test.ts tests/unit/config/formula-editor-client.test.ts tests/unit/one-width-tag.test.ts tests/unit/own-width-files.test.ts tests/unit/e2e-shards.test.ts tests/unit/config-checkpoints-screen.test.ts tests/unit/review-inputs-block.test.ts`

Result: **12 files, 157 tests, all passed** (26 s). This includes the unchanged pins (`config-checkpoints-screen`, `review-inputs-block`, `formula-editor-client`) and the C6 project guards (`one-width-tag`, `own-width-files`, `e2e-shards`).

Not run by me: the three E2E specs (no browser, by rule); `save-formula.test.ts` (needs Postgres; the PR body records 14 of 14 on its own throwaway container, which I did not witness); the red-on-`eeec4222` runs of C1 (I did not check out `eeec4222`; the PR body's red record is the developer's word).

## 5. Notes for master and the ux-expert (not weakenings of an existing test)

- **N-1: A4's assembly term is looser than ruled, in a NEW test.** Ruling 16.8 A4: an assembly's BG cell has `::before` `none` **and a bounding height of 0** "without being edited". The test (`estimate-review-build-phone.spec.ts`, `expectEmptyCellsDrawNothing`) asserts `none` and `assemblyHeight <= assemblyCountHeight + EDGE`. The developer's own Deviation 1 explains why: with `display: grid` and no `align-items`, an empty grid item stretches to its line, so the height is that of the count cell. The ruled CSS is "exact", and master's DL-926 (2)(a) recomputed the layout without this case. The blanked-cell case (the one the ruling uses with edits) is held to 0 as ruled. Not a weakening of an existing test; it is a ruled term the developer could not meet as written. It needs the ux-expert's word (and master's) before the hand-check: either the ruling's "height 0" is read as "adds no height" (the test's reading), or the CSS gains `align-self: start`, which is a change to the exact block of 16.6 and outside what I may decide.
- **N-2: B3's file is `formula-preview-view.test.ts`, not `.test.tsx` as DL-926 (4) names it.** `vitest.config.ts:28` includes only `tests/**/*.test.ts`, so a `.tsx` test would never run. The file runs (`formula-preview-view.test.ts` holds 8 tests). The tripwire read to the letter names another file; the developer flags it (Deviation 2) and asks for master's nod.
- **N-3: A5 has a 0.5 px tolerance** (`count.top >= part.bottom - EDGE`) where the ruling says "at or below". It is the same `EDGE` the ruling uses for A1 and A2, and sub-pixel layout rounding is the reason. I record it; it does not change the verdict.
- **N-4 (not a weakening, a CI risk for B8):** `config-fields.spec.ts:93` asserts no visible `[data-field-id]` row contains `—` anywhere (not only in a formula cell), where the ruling says "the list holds no `—` in any formula cell". It is stricter than ruled; if any other cell of a row can hold a dash today, it fails in CI. I could not run it. If it fails there, it goes to the coordinator, and the assertion is not loosened.
- The developer's PR body C5 table matches my reading line for line, with one wording difference: it gives the stub line as `:179`, and the `-U0` diff gives `:180`. Both name the same line (the `preview:` line of the stub).

## 6. Result

**NOTHING WEAKENED.** 23 of 23 removed or changed lines are on the C5 list; replacements are equal or stricter; the existing pins and the E2E project guards are byte for byte; no skip, only, fixme, loosened matcher, longer timeout or removed assertion in any existing test. All of A1 to A8, B1 to B8 and B1+ have a mapped test. The 157 unit tests I ran pass. Open items N-1 and N-2 go to master and the ux-expert; no defect is raised.

---

# Re-check on `e0110f91` (DL-927 C14), appended 2026-12-21

- Range: `4e24740ddbc19c0a7b76e5a6ee741e49de1c926b` to `e0110f9124cf5de32f278f6c6fc9742ee53e1b7a` (head confirmed with `git rev-parse HEAD`; working tree clean). Binding text: DL-927 (records-u `99d2ae2b`), C14 (i) to (iv), and (4) for the docblock.
- Commit content (`git diff --numstat 4e24740d e0110f91`): `tests/e2e/estimate-review-build-phone.spec.ts` +71 / -0; `src/lib/config/formula-preview.ts` +1 / -1. Nothing else.

## Verdict: NOTHING WEAKENED, with one point of fidelity to C14 (N-5)

## 1. Nothing removed, nothing added that weakens

- `git diff -U0 4e24740d e0110f91 -- tests | grep -c '^-[^-]'` is **0** removed lines in `tests/`. The spec's change is 71 added lines, inserted before `roleCounts` and after the A4 call; no existing line is touched, so A1 to A7 and the existing A4 assertions (including the assembly-stretch reading) are byte for byte.
- Searched the added lines for `.skip`, `.only`, `fixme`, `.fail(`, `timeout`, `expect.soft`, `retry`, `test.slow`, `describe`: **none**. No new matcher is looser than C14 words it; the new assertions are `toBeGreaterThan`, `toEqual` (exact) and `Math.abs(...) <= EDGE` (0.5, the C14 tolerance).
- The `src` change is one docblock line (`formula-preview.ts:14`, "shown as the dash" becomes "shown as Not available"): comment only, as DL-927 (4) allows. No code, no export.
- Run by me: `npx vitest run tests/unit/own-width-files.test.ts tests/unit/one-width-tag.test.ts tests/unit/e2e-shards.test.ts tests/unit/config/formula-preview.test.ts`: 4 files, 38 tests, passed. `npx eslint` on the spec and `formula-preview.ts`: no output (clean). The E2E case itself is not run by me (no browser); CI runs it.

## 2. C14 (i) to (iv), against DL-927's words

| Term | Implemented at (spec lines of `e0110f91`) | Result |
|---|---|---|
| Where and when: new lines only, at 360 and 320, after the A4 reads | the loop `for (const width of [360, 320])` follows `await expectEmptyCellsDrawNothing(region)`, with `resize` and `toBeVisible` first (`:387-395`) | met |
| (i) assembly row (BG empty as it comes); in a separate `evaluate`, before any edit, `gap = row.bottom - max(sl.bottom, part.bottom)`; assert `gap > paddingBottom + borderBottomWidth + 30` | `readCardEnd(region, 'assembly')` (own `evaluate`, no edit), row found as a non-empty count and an empty price; `expect(assembly.gap).toBeGreaterThan(assembly.own + 30)` (`:309-311`) | met; `own` is `parseFloat(paddingBottom) + parseFloat(borderBottomWidth)` of that row's computed style |
| (ii) set that row's count cell `textContent` to `''` | `readBlankedCardEnd(..., 'assembly')`: `count.textContent = ''`, and the price cell is left alone (it is already empty) | met |
| (iii) both line-2 cells `::before` `none` and height `=== 0` | `expect(blankedAssembly.before).toEqual(['none', 'none'])`, `expect(blankedAssembly.heights).toEqual([0, 0])` (`:312-313`); exact equality | met |
| (iv) `gap` read again is within 0.5 px of `own` | `Math.abs(blankedAssembly.gap - blankedAssembly.own) <= EDGE` (`EDGE = 0.5`) (`:314`), read in the same `evaluate` after the edit, relative, no exact row height | met |
| Edited cells restored between widths | `readBlankedCardEnd` stores `count.innerHTML` and `price.innerHTML` and writes them back before it returns, so the 320 pass reads the same rows as the 360 pass | met (note: it restores with `innerHTML`; the cells hold plain text, so the restore is exact) |
| (iv) "on A4's blanked Part row as well" | `readBlankedCardEnd(..., 'part')` empties count and price, and `Math.abs(gap - own) <= EDGE` (`:316`) | **see N-5** |

## 3. N-5: the Part-row case measures an equal row, not A4's own

DL-927 says "Apply (iv) to A4's blanked Part row as well". A4's `readEmptyCells` blanks the first row whose count and price are both non-empty (`rows[0]`) and **does not restore it**, and it sets `rows[1]`'s price to `Not available`. C14's Part finder (`count !== '' && price !== ''`) runs after that, so it skips `rows[0]` (now blank) and picks the next row with both non-empty, `rows[1]` (price now `Not available`). It blanks that row's two cells, reads, and restores them.

- Assertion strength: identical to what C14 words (relative, within 0.5 px). It is a Part row with an empty line 2, the same CSS case, so the result is meaningful and is not a weakening.
- Fidelity: it is not A4's own row. A4's row is already blank in the DOM at that moment, so `gap` could have been read from it directly. If master reads "A4's blanked Part row" as that row exactly, one line should change (read `rows[0]` without an edit). If master reads it as "the Part-row case that A4 uses", it is met. Not a defect; for master's reading. No change was made by me.

## 4. Result

**NOTHING WEAKENED** on `e0110f91`: 0 lines removed from `tests/`; no skip, only, timeout, soft-expect or retry added; C14 (i) to (iv) are implemented for the assembly row as worded, at both widths, with the edited cells restored between widths; the `src` change is a comment. N-5 is for master's reading. Defects raised: none.
