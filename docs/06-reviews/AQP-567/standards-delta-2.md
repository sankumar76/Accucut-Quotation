# Review Report — AQP-567 (DEF-200, PR #1115) — Standards, delta review 2

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | 3 (delta 2 of `standards.md`; follows `standards-delta-1.md`, which read `353cdcdd..0a168346`) |
| Range | `0a168346..eeff1357` (four commits: `878121f2`, `57933196`, `b10bd933`, `eeff1357`), branch `fix/AQP-567-cost-tree-hydration` |
| Merged as | N = `eadb32e024554aa4d8ecf13b15314374f9d3a213` (squash of #1115 onto `master`; `git rev-parse` gives the same tree, `7cc9d59e`, for N and `eeff1357`) |
| Asked by | master, DL-802 (DL-780 (a5) (i)). Not a merge condition; a Blocker, Critical or Major here would move N. |
| Date | 2026-12-15 |
| Rule book | `docs/standards/coding-standards.md` (cited CS section n), `docs/04-architecture/architecture.md`, CLAUDE.md sections 6, 7.3, 9 |
| Finding prefix | `SRS-567-NN`; this round continues at 21 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major finding. Two Minor and six Info items; none needs N to move. |

## Summary

The range is small: seven net lines of CSS, one new unit test file (87 lines) and a rewrite of one E2E check. Two things the brief did not list are in it. Commit `878121f2` is in the range (it adds the first version of the rule and the unit test; `57933196` then wraps the rule in the media query), and the range holds four commits, not three test commits plus one.

The CSS is in the right file and the right place in it (after the tree-resizing rule, before the shimmer), uses the same `@media (min-width: 1024px)` literal the file already writes at `globals.css:277, 286, 291`, and its comment explains why, with the bug it prevents and the reason for the 1024 px bound (SQR-567-13). The unit test pins the rule, the mark and the absence of other writers, and uses only invented data. The E2E change replaces a fixed 710 px check with the layout relation (container less tree less gap) plus two absolute guards, and states in a comment where 693 and 712 come from (695 with a 15 px bar, less 2; 710, plus 2), which satisfies the magic-number rule of CS section 1.

The findings are small: a test name that promises a check the test does not make (SRS-567-21), a ninth copy of a source-walking helper (SRS-567-22), and six Info notes. Lint and type-check are clean at `eeff1357`. No path, URL, secret, `console`, `any`, `as` in the added `src` code, TODO or `eslint-disable` is in any added line. All four commits carry `[AQP-567]` and the `Claude-Session:` line.

| Severity | New in this delta | Open in total after it |
|----------|-------------------|------------------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 2 (SRS-567-21, 22) | 5 (SRS-567-07, 16, 17, 21, 22) |
| Info | 6 (SRS-567-23 to 28) | 13 (SRS-567-12, 13, 14, 15, 18, 19, 20, 23 to 28) |

Status of the earlier open items is unchanged by this range (the range touches none of the files they name); they were not re-read. Note that #1115 merged, so SRS-567-07 (PR body), 16, 17, 18, 19, 20 now wait for the first update after G8.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Lint | `node node_modules/eslint/bin/eslint.js tests/unit/cost-view-scrollbar-gutter.test.ts tests/e2e/cost-details.spec.ts`, `def200` worktree, HEAD `eeff1357` | exit 0, no output |
| Type-check | `node node_modules/typescript/bin/tsc --noEmit` (whole project, one process) | exit 0, no output |
| Format-check | none exists (STD-F-11, known) | n/a |
| Tree identity | `git rev-parse eadb32e0^{tree} eeff1357^{tree}` | both `7cc9d59e...`; what I read at `eeff1357` is what N contains |
| Range | `git log --format='%h %an %s%n%b' 0a168346..eeff1357`; `git diff --stat`; `git diff` read in full (114 added lines, 2 removed) | 3 files: `src/app/globals.css` (+7), `tests/e2e/cost-details.spec.ts` (+20, -2), `tests/unit/cost-view-scrollbar-gutter.test.ts` (+87, new) |
| Added lines for paths, URLs, secrets, banned constructs | `git diff 0a168346..eeff1357` filtered for `http`, drive letters, `/Users/`, user and host names, e-mail, `TODO`, `FIXME`, `console.`, `eslint-disable`, `@ts-`, `.env` | One hit: a regex ending in `$` in the unit test (`:51`). No path, URL, secret or name. |
| Mark and hooks exist | `git grep` at `eeff1357`: `data-cost-tree`, `data-cost-body` in `src` | `cost-tree.tsx:111` (`<details data-cost-tree="">`), `cost-details.tsx:161` (`<div data-cost-body="">`); the E2E and unit tests name real attributes |
| Breakpoint literal | `grep` in `globals.css` | `min-width: 1024px` at 277, 286, 291 and 370: the new rule follows the file's own form. `source-conventions.test.ts:60` allows the literal in `globals.css` |
| Commit messages | four commits read in full | See "Commit hygiene" below |
| Not run | any test, build, browser, E2E, Lighthouse | by rule. CI is the proof of behaviour; I read the tests, I did not run them |

## Commits read

| Commit | Subject (shortened) | Files | Key and session line |
|--------|---------------------|-------|----------------------|
| `878121f2` | `fix(estimates): the cost view keeps the scrollbar's room ... (SQR-567-10)` | `globals.css` +5, unit test +81 (new) | `[AQP-567]`, `Claude-Session:` last |
| `57933196` | `fix(estimates): ... from 1024 px only ... (SQR-567-13, SQR-567-14)` | `globals.css` +8 -4 net 7 in range, unit test +8 -1 | same |
| `b10bd933` | `test(estimates): the cost view's 1366 px column check allows for a reserved scrollbar (L7-3 amended, SQR-567-10)` | E2E +7 -2 | same |
| `eeff1357` | `test(estimates): ... L7-3 layout relation (container - tree - gap), with absolute guards (DL-792)` | E2E +17 -4 | same |

Commit hygiene (CS section 9): Conventional Commits with scope, the story key in the subject, and the session line last, on all four. The bodies explain why (the first two are the best commit messages in the delta: they say what the bug is, why the rule is where it is, and what the test proves). Subject lengths are 122, 140, 146 and 166 characters, above the usual 100; this is SRS-567-12 (the project's practice, longest on `master` 177) and I do not raise it again. No unrelated file, no generated file, no secret.

## Findings

File:line are at `eeff1357` (equal to N).

| ID | Severity | File:line | Rule | Issue | Why it matters | Suggested fix |
|----|----------|-----------|------|-------|----------------|---------------|
| SRS-567-21 | Minor | `tests/unit/cost-view-scrollbar-gutter.test.ts:76` (test name) against `:76-86` (body) | CS section 6 (descriptive names); CS section 8 (comments and names say what is so) | The test is named "does not reach the Lead's review page: its tree has no such mark, **and no Suspense boundary of this fix is on it**". The body renders `ReviewTree` and checks it has no `data-cost-tree`, then scans `src` for `.tsx` files holding `data-cost-tree`. Nothing in it looks for a `Suspense` boundary, in the review tree or anywhere. | A name that promises a second check the test does not make leaves the reader (and a later reviewer reading only the names) believing the review page's Suspense is pinned. If the review tree later gains a boundary that breaks the same page, this test stays green and its name says it would have caught it. | Drop the clause: "does not reach the Lead's review page: its tree has no such mark, and no other component carries the mark". Or, if the Suspense claim is meant, add the assertion (for example that `review-tree.tsx` has no `Suspense` import). The first is one line. |
| SRS-567-22 | Minor | `tests/unit/cost-view-scrollbar-gutter.test.ts:37-43` (`sourceFiles`) | CS section 1 (DRY; the rule of three), section 3 (shared modules, do not re-implement) | A directory walker that skips `generated` and keeps the files of one extension is written again. `git grep` at `eeff1357` finds the same shape in `source-conventions.test.ts:14`, `cost-details-architecture.test.ts:21`, `estimate-review-architecture.test.ts:20`, `config/protected-keys.test.ts:35`, `config/version-writer-architecture.test.ts:40`, `config/formula-editor-no-dynamic-code.test.ts:56`, `security/rates-changed-restricted.test.ts:17`, `security/config-fields-confidentiality.test.ts:22` (`sourceFilesIn`), and inline in `tokens.test.ts:103`. This is the ninth named copy; this one differs only by also taking `.css`. The test also re-implements `read` and the `\\` to `/` path clean-up that the older copies have. | The rule of three was passed long ago. Each copy has to be edited if the skip list or the path rule changes (for example if a new generated folder appears); a copy missed in that edit scans generated output and fails or passes for the wrong reason. This change makes the sprawl one longer, so I record it, but the pattern is the repository's, not this developer's. | After G8, one helper in `tests/support/` (`sourceFilesUnder(directory, extensions)`), used by all nine, in one mechanical PR. No change to N. |
| SRS-567-23 | Info | `tests/unit/cost-view-scrollbar-gutter.test.ts:28-35` (doc of `rulesOf`: "no nesting (the file's rules at the top level or in one `@layer`)") against `src/app/globals.css:370-374` | CS section 8 (comments are accurate) | The helper's doc says it reads rules at the top level or in one `@layer`. The rule it has to find is now inside `@media`, which the doc does not mention. The helper does find it, but by the accident that the regex's selector class excludes `@`, so the `@media (...) {` head cannot match and the inner rule does. Test 1 (`:46`) depends on this and was not changed in `57933196` to say so. | A later change to the regex (for example to allow `@` in a selector) would silently stop finding the rule inside the media query, and the failure would read as "no rule asks for it" instead of pointing at the helper. | Say in the doc: "also finds a rule one `@media` deep, because the head of an at-rule never matches as a selector". Optional: one more case in the same file with a small invented stylesheet that has a rule at the top, one in `@layer` and one in `@media`. |
| SRS-567-24 | Info | `tests/unit/cost-view-scrollbar-gutter.test.ts:59-63` (`/scrollbar-gutter\|\[scrollbar-gutter/`) | CS section 1 (readability) | The second alternative `\[scrollbar-gutter` is wholly inside the first (`scrollbar-gutter` already matches inside `[scrollbar-gutter:stable]`), so it adds nothing. The author probably meant to name the Tailwind arbitrary-property form for the reader. | Harmless. A reader may think the two alternatives are different cases. | Use `/scrollbar-gutter/` and say in the test comment that this also catches `[scrollbar-gutter:stable]` in a class name. |
| SRS-567-25 | Info | `tests/unit/cost-view-scrollbar-gutter.test.ts:54-57` against `:46-52`, and `:67-75` | CS section 6 (one behaviour per test; tests do not overlap) | (a) Test 2 pins the exact text of the whole media-query block (whitespace-tolerant, but exact selector, query syntax and declaration); test 1 pins the selector and declaration already, so the two overlap on the rule and differ in the media wrapper. A rewrite to `@media (width >= 1024px)` would fail test 2 with no change of behaviour. (b) Test 4 (`:67`) has two behaviours in one: a page with a tree has one mark, a page without a tree has none. | (a) is a deliberate trade, a source pin is what the rule can have at unit level (a browser is not available in Vitest), and the name says it is a pin. (b) one failing assertion points at two possible causes. Neither blocks. | (a) Keep; add a half-sentence to the test comment that the media syntax is pinned on purpose. (b) Split into "marks the panel once when the page has a tree" and "has no mark when the page has no tree". |
| SRS-567-26 | Info (credit) | `tests/e2e/cost-details.spec.ts:257-276` | CS section 1 (no magic numbers: named constants or a stated reason); section 6 (no real data) | The new numbers 693, 712, 710 and the 2 px tolerance are literals, with the reason in the comment above (`:257-259`: 710 less a 15 px bar less 2; 710 plus 2; L7-3, DL-792, DL-785). That meets the "stated reason" half of the rule. Two small points: the pair 693 and 712 is written twice in code (`:273-274`) and once more in each of the two assertion messages (`:272`), and the tolerance is the same 2 used in the lines around it. | If L7-3 moves again the number has to change in five places. | Optional: `const RIGHT_COLUMN_RANGE_1366 = { min: 693, max: 712 } as const;` next to `stage()` and use it in both assertions and the message. |
| SRS-567-27 | Info | `tests/e2e/cost-details.spec.ts:207-316` (the AC-1 test, 110 lines; it was about 92 before this range) | CS section 1 (units <= 40 lines, files <= 400), section 6 (one behaviour per test) | The E2E test that holds the new block is one `test(...)` callback of 110 lines with many `expect`s on separate behaviours (summary, six stages, tree, columns, overlap, number-name gap); the file is 553 lines. This range adds 18 lines to both. The new block is itself well built (a named `grid`, `figures` for the message, a thrown error when the container is missing). | Pre-existing shape (the size rules are unenforced in `tests/`, and STD-F-03 counts `src/` only). It is recorded so that the next addition is a helper and not more lines. | After G8, move the 1366 px measurement to a helper beside `stage()` (`measureRightColumn(page)`: returns `{ column, expected, figures }`), and split the AC-1 test by the screen's parts. |
| SRS-567-28 | Info | `src/app/globals.css:369` (one comment line, 715 characters) | CS section 8 (comments explain why; here they do); STD-F-11 (no formatter, long one-line comments) | The comment is accurate and says why (bug, cause, bound, who else is not affected) and cites AQP-567, SQR-567-10, SQR-567-13. It is one line of 715 characters, as the repository's long comments are, so it cannot be read in a diff or a split editor without wrapping. The file's own `@layer` blocks use short wrapped lines (`globals.css:377-`). | Readability only; same class as STD-F-11, which is known and accepted. | When a formatter is added after G8, wrap it at 120. No change to N. |

## STD-F-03 recount on N

Master asked for a recount of STD-F-03 (functions over the 40-line limit, CS section 1; GitHub #577, waived by DL-298 (6)) on N.

**Method (as recorded in `docs/06-reviews/final-g8/standards.md:38 and :66`, "Same script, same method, on each commit"; `docs/06-reviews/final-cr01/standards.md:35 and :63`).** A TypeScript parser (`typescript` 5.9.3, loaded read-only from the `def200` worktree's `node_modules`) over every `.ts` and `.tsx` file under `src/` at the commit; the files are read straight from the object store with `git ls-tree -r` and `git cat-file --batch`, so nothing is extracted or written. A function is counted when it is a function declaration, function expression, arrow function, method, constructor, or get or set accessor **with a block body**; its length is the last line of its end minus the first line of its start plus one (leading comments excluded). "Over 40" means a length above 40. The script itself was not saved in the repository by the earlier rounds (only the description above), so I wrote it again in the session scratchpad (outside the repository, not committed).

**Calibration (to show it is the same method).** Before reading N I ran it on the two commits whose figures are on record. Both match to the unit, in every column recorded:

| Commit | Files | Block-bodied functions | Over 40 | Over 60 | Largest | On record |
|--------|-------|------------------------|---------|---------|---------|-----------|
| `e2483eb6` (round 3) | 861 | 3,486 | 196 | 99 | 472 | 861 / 3,486 / 196 / 99 / 472: same |
| `28c69084` (H0) | 882 | 3,587 | 200 | 99 | 472 | 3,587 / 200 / 99 / 472: same |

(Variants that drop constructors, accessors or function expressions do not reproduce 3,486 and 3,587; the "all kinds" reading does, which is what the CR-01 report says the script counts.)

**Result on N** (`eadb32e024554aa4d8ecf13b15314374f9d3a213`; `eeff1357` has the same tree and gives the same figures):

| Measure | H0 `28c69084` | **N `eadb32e0`** | Change |
|---------|---------------|-------------------|--------|
| Files in `src/` | 882 | 884 | +2 (`icon-sprite.tsx`, `node-kind-sprite-icon.tsx`) |
| Block-bodied functions | 3,587 | 3,592 | +5 |
| **Over 40 lines** | **200** | **200** | **0** |
| Over 60 lines | 99 | 99 | 0 |
| Largest | 472 (`use-part-form.ts:98`) | 472 (same) | 0 |

**The count is 200 on N, not 196.** The set of long functions is the same as at H0 except one function that is one line longer: `CostDetails` in `src/components/features/cost-details/cost-details.tsx:158` went from 50 to 51 lines (the `+1` line of #1115 in that file); it was already over 40. None of the new functions in `icon-sprite.tsx`, `node-kind-sprite-icon.tsx` or the changed `cost-tree.tsx` and `parts-tree-list.tsx` is over 40 lines. The twelve largest are unchanged from the H0 table (472, 452, 277, 272, 221, 218, 209, 191, 191, 190, 183, 174). The raw list (length and file:line of all 200) is in my scratchpad and can be re-run with the same script; I did not commit it.

Because the earlier reports are all recorded as 196 at round 3 and 200 at H0, the figure **196 in `docs/00-governance/decision-log.md` DL-796 (b), `docs/02-product/release-notes-r1-g8.md:143` ("196, recounted on N") and `:215` ("STD-F-03 is 196, recounted on N by reviewer-standards") is the round 3 figure, not a recount on N**. It is 200 at H0 and 200 at N. I made no earlier recount on N; the brief for this run is the first. See "Issues for other roles".

## Good practice noted (Info)

The CSS rule is scoped as narrowly as the bug: one selector keyed on a mark that is in the first paint, one breakpoint, no script, no class on another page, and a comment that says what the bound protects (the menu drawer's scroll lock). The unit test turns each of those claims into an assertion (one writer of `scrollbar-gutter`, nothing else asks for it, the review tree does not carry the mark). The E2E change swaps a number that hid a layout fact (a 15 px scrollbar on Windows) for the relation that holds with or without the bar, and keeps two absolute guards so the relation cannot pass anything. The failure message carries every figure (`figures`), which is the right amount of context for a test that only fails on a real browser in CI.

## Issues for other roles

- **master / orchestrator (records, not code):** STD-F-03 is **200 on N**, not 196. DL-796 (b), `docs/02-product/release-notes-r1-g8.md:143` and `:215`, and `docs/00-governance/g8-readiness-decisions.md:86` (decision 5) carry 196; the correct figure for the G8 record is 200 (196 at round 3, 175 at CR-01, 157 at the first measure, 154 when waived). The waiver (DL-298 (6)) still covers it as written; the number is a record fix only. I changed none of those files (out of my lane).
- **reviewer-quality (cross-reference only):** the `:has([data-cost-tree])` selector depends on the browser's support for `:has()` and on `scrollbar-gutter` on the root element; browser-support and visual-behaviour questions are theirs. I did not rate them.
- **developer (post-G8, with SRS-567-16, 17):** SRS-567-21 to 25 are test-file edits of a line or two each; SRS-567-22 is a repository-wide helper.

## Hand-off

- Status: COMPLETE
- Verdict: **APPROVE WITH COMMENTS**
- Counts (new in this delta): Blocker 0, Critical 0, Major 0, Minor 2 (SRS-567-21, 22), Info 6 (SRS-567-23 to 28). Open in total after the delta: Minor 5, Info 13.
- STD-F-03 on N (`eadb32e0`): **200 functions over 40 lines** (3,592 block-bodied functions, 99 over 60, largest 472); method recorded in `final-g8/standards.md` reproduced to the unit on `e2483eb6` and `28c69084` before use. The 196 in DL-796 (b) and the release notes is the round 3 figure.
- Artefacts written/updated: `docs/06-reviews/AQP-567/standards-delta-2.md` (records-u worktree)
- Jira / GitHub updates: none, by the brief
- Open questions: none
- Risks raised: none new. A record inconsistency (196 against 200) is raised to master above.
- Recommended next agent: master. No Blocker, Critical or Major finding, so N does not move on standards grounds; master can correct the STD-F-03 figure in DL-796 (b) and the release notes, then proceed with the N ruling.
