# Review Report: final review, delta `master` `ec9fb15b` to N-prime `cc89d87b`: Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: correctness against the rulings and the decision log, edge cases, design, maintainability, test adequacy, and whether any test was weakened |
| Review round | Delta of the §9 (3) final review. Previous delta: `docs/06-reviews/final-g8/delta-N-ec9fb15b/quality.md` (N `eadb32e0` to `ec9fb15b`). Baseline: `docs/06-reviews/final-g8/quality.md` |
| Range | `git diff ec9fb15b cc89d87b`: 2 squash merges, 5 files, +420 −77 (product `src/`: 1 file, `globals.css`, +10) |
| Merges | #1146 AQP-653 (`45ca1ecd`): DEF-226, DEF-228, the SCR-05 row wrap (A5.26, A5.27), with the DEF-229 exception at 248 px. #1148 (`cc89d87b`): `.github/workflows/windows-package.yml` only, freeing runner disk (the delivery lead's option (b)) |
| Rulings read | `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md` A5.25, A5.26, A5.27; `docs/00-governance/decision-log.md` DL-829 to DL-833, DL-831 note (1), DL-833 note (1) |
| Date | 2026-12-18 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. Three Minors for the DL-312 list. None holds G8 |

## Summary

**#1146 matches the rulings.** The CSS is A5.26 section 2 word for word, plus A5.27's one `max-width: 100%` on the triangle variant's name rule. It sits in the unlayered tail of `globals.css`, inside `(width >= 1024px) and (pointer: fine)`, which is the same condition as the `fine-wide` variant (`globals.css:291-295`).

I read the markup at `cc89d87b` (`tree-node.tsx:38-49`, `tree-row-face.tsx:47-65`, `completeness-mark.tsx:20-33`, `node-kind-icon.tsx`, `icon.tsx`). It confirms every premise the arithmetic rests on:
- The Engineer's link is the only `a[data-part-id]`. The part form carries `data-part-id`, but it is a `form`.
- The name is the element right after `[data-sl-no]`.
- The status icon is a direct 18 px `svg[data-completeness]`.
- The triangle is the only other direct `svg`. The kind tile's `svg` is inside its `span`.
- The `sr-only` spans are out of flow.
- The Lead's link (subgrid) and SCR-07 carry no `data-part-id`, so neither is reached.

No JavaScript changed. Stage 11b reads `/estimates/[code]` at 196,963 B gzip at `45ca1ecd`, unchanged (RISK-060).

**The tests are stricter than before, and none was weakened.** The print-only "names and icon" case is replaced by four asserting cases. The DEF-226 icon exception (`iconException`, `iconExceptionHolds`, the 3 to 9 px branch in `treeBoxProblems`) is deleted, as DL-831 (a) says ("removed, not renamed"). The touch spec now asserts page and body at 0 for the Engineer at 248 and 256 px.

The one new exception is DEF-229. It covers one row (1.1.1.4.1, the flagged level-5 row) at one width (248 px). It removes two terms only (the 36 px column floor and the one-split rule). In their place it asserts the measured values: column 28 ± 2, "Invented" split exactly twice, exactly 4 lines, box 78 ± 2, link 144 ± 2. Every other term stays strict on that row. This is DL-833 (2) exactly.

The flagged level-5 row at 256 px meets DL-831 note (1):
- exactly 3 lines;
- at most one split per word;
- a column of at least 34 (it reads 36 ± 2);
- both marks on the name's line;
- no overflow.

**#1148 removes nothing the package job uses, and the 20 % rule is untouched.**
- The removal step runs after `npm ci` and the build (line 270, after lines 84-88). The server never runs npm (`scripts/package-windows.ps1:6`). No later step or deploy script calls Python, Perl, Rust, Julia, conda, LLVM, R, Haskell, Selenium or the Azure CLI (`git grep` over `deploy/`, `scripts/` and the workflow).
- Node (the tool cache's `node` and `C:\Program Files\nodejs`), PostgreSQL, Git, the workspace and the temp folder are never candidates. A protected-ancestor check guards them besides.
- The pre-check only gets stricter: 20 % + 8 GB, where it was 20 % + 4 GB.
- `deploy/` is byte-identical across the range, and #1148 changes no test.
- The same 639 Pester tests pass before and after (runs 50240669481 and 50241202888), the 20 % backup and restore cases included.

The Minors are test-maintainability points:
- a check that can never fail (QLT-DNP-01);
- reasons in comments that A5.27 and DL-832 have since corrected (QLT-DNP-02);
- heights asserted by formula rather than per cell (QLT-DNP-03).

| Severity | Count (new this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 3 (QLT-DNP-01 to QLT-DNP-03) |
| Info | 7 (QLT-DNP-04 to QLT-DNP-10) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading | `git diff ec9fb15b cc89d87b`, `git show cc89d87b:<path>`, `git grep … cc89d87b` from the records-u worktree (no checkout) | Done: the CSS, the markup it keys on (`tree-node.tsx`, `tree-row-face.tsx`, `completeness-mark.tsx`, `node-kind-icon.tsx`, `icon.tsx`), JS that measures tree rows (`tree-reorder.ts` reads live boxes, with no fixed row height), every changed test line, and the whole package workflow |
| Rulings and decisions | A5.25 to A5.27; DL-829 to DL-833, DL-831 note (1), DL-833 note (1) | Read. Conformance in the table below |
| Test-change audit | Every `-` line of the three test files and the support file; every new exception and tolerance | No weakening (QLT-DNP-08) |
| CI on `45ca1ecd` (read only) | `gh run list --commit`, `gh run view --log` | **CI 50240669373: success.** The four new cases ran and passed on `desktop`, and were skipped on `mobile` and `tablet` by design (`OWN_WIDTH`). Printed: the DEF-229 row at 248 px is "column 28.0 px, 4 lines Inv / ent / ed / text, link 144.0"; at 256 px it is "column 36.0 px, 3 lines Inve / nted / text, link 122.0"; the plain level-5 row at 248 px has page, body and text boxes at 0. Stage 11b: 196,963 B. Vitest: 13,542 passed. One flaky case, unrelated (QLT-DNP-09). **Windows package 50240669481: success** (639 Pester) |
| CI on #1148 (read only) | PR #1148 checks; run 50241202888 log | All checks SUCCESS. Free-space step: 27.5 GB before, **49.9 GB after, against 38.0 GB needed**. No "kept" line. **639 Pester passed, 0 failed.** The 20 % cases pass ("refuses it by one byte less"; the restore's "not enough free space … stops") |
| CI on `cc89d87b` | `gh run list --commit` | CI 50266603012 and Windows package 50266603085 were **in progress** when read; not awaited |
| Suites run locally | none | **Not run.** The brief forbids browsers, builds and test runs |

## Findings (new)

| ID | Severity | File:line (`cc89d87b`) | Rule / ruling | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-DNP-01 | Minor | `tests/e2e/estimate-tree-deep-rows.spec.ts:317` (in `faceTerms`); callers `:363`, `:416`, `:495` | A5.26 section 3 rule (4) ("when the row is wrapped the name's top is at or below the tile's bottom") | **This check can never fail.** All three callers compute `wrapped = face.name.top >= face.tile.bottom - 1`, then pass it in. So `wrapped && face.name.top < face.tile.bottom - 1` is always false. The term is still met, because the state is compared with the rule (`:372-373`) and with the table (`:517`). But the line reads as a guard that is not there. At the two edge widths (QLT-DNP-05), where the state is not judged, nothing checks rule (4) apart from the definition itself | A reader, or a later edit that drops the state comparison, trusts a dead line. This is the QLT-G8-07 pattern: an assertion whose stated purpose is not what it does | Delete the line, or make it check something independent. For example, in a wrapped row the name's left edge is at the tile's left edge ± 1 (A5.26 section 2, "from the same left edge as the tile, no indent"), which nothing asserts now. **Test:** a wrapped row whose name kept an indent would then fail |
| QLT-DNP-02 | Minor | `tests/e2e/estimate-tree-deep-rows.spec.ts:418`, `:420`; `src/app/globals.css:503` (comment) | A5.27 (iii) and its corrections (a) to (c); DL-832 (3) | **Three comments give reasons that A5.27 and DL-832 corrected before the merge.** (1) `:418` and `:420` call the level-5 height of 100 px at 248 to 264 a "tile overflow … Sev-4 known limit" ("the tile and the number are wider than the link there"). A5.27 (iii) and DL-832 (3) say this is not a limit at level 5: the number takes its own line (63 against W = 78), and the row is as wide as the tree. The limit starts at level 6. (2) The `globals.css:503` comment says the icon "can never sit alone on the second line". It also says no row of level 1 or 2 wraps "at 248 px or wider". A5.27 corrections (a) and (b) narrow both claims. The guarantee holds only where the name's basis is at most W: at level 6 and deeper the plain icon can sit alone below W = 62, a known limit (DL-833 (4)). A flagged level-2 row wraps below 254 px. All the assertions and values are right | A maintainer reading the CSS believes a stronger invariant than the one that holds. Someone reading the level-5 test may look for an overflow that does not exist | Text only. Change `:418` and `:420` to "the number takes its own line below 265 px (A5.27 (iii)); not a limit". In `globals.css:503`, add "for every row whose number fits (A5.27 (a)); the flagged rows wrap 24 px earlier (A5.27 (iv))". No assertion changes |
| QLT-DNP-03 | Minor | `tests/e2e/estimate-tree-deep-rows.spec.ts:374-377` (the main case's height check) | DL-830 (5): "Row heights are fixed from CI's measurement (±2) … with no either-way values" | **In the main case, heights come from a formula on the measured line count, not from a value per cell.** The case checks `36 + 22 n` (wrapped) or `max(36, 8 + 22 n)`, where `n` is the line count. Line counts are asserted only as maximums (DL-830 (1)). So the expected height follows whatever count the row draws: a level-4 row at 256 px passes at 58 (1 line) and at 80 (2 lines). The triangle case (`TRIANGLE_ROWS`, `:447-455`) and the plain level-5 case (`:422`) do pin a height per cell. The comment at `:375` says CI run 50219340003 equals the model, so the values were read | The formula still catches a height that does not match its lines, such as an extra row gap, a number that moved to its own line, or a lost `row-gap`. What it cannot catch is a change in line count that stays under the maximum. That is the risk DL-830 (5) closed for heights, and only master can say whether the formula meets its letter | For the six widths DL-830 (5) names, pin the measured link height per row, as `TRIANGLE_ROWS` does: an object keyed by width and row, with values from the `[A5.26]` lines of a green run. Keep the formula for the other seven widths. **Test:** a font or wrap change that moves "Invented text" from 1 line to 2 at 264 px (level 4) would then fail. Today it passes |
| QLT-DNP-04 | Info | `tests/e2e/estimate-tree-deep-rows.spec.ts:286` (301 px), `:422` (264 px, plain level 5) | A5.26 section 1 (set W: the level-4 edge is T < 301.4); A5.27 (iv) ("the number line by 1 px in C, 2.8 in W") | Two probes sit within 1 px of a set-C edge. At 301 px the level-4 row is one line in set C (164 against 163), but it would wrap in set W. At 264 px the plain level-5 number is on its own line by 1 px (95 against 94). CI is set C by A5.24, so today's results are reliable. If the CI font or hinting changes, these cases go red. They cannot pass wrongly | — | None now. If they ever go red after a runner-image change, read the `[A5.26]` print before changing a value (DL-833 (2): a changed reading is a failure to be read) |
| QLT-DNP-05 | Info | `tests/e2e/estimate-tree-deep-rows.spec.ts:369-374`, `:381` | Coordinator ruling (ii), recorded in DL-831 note (1) | At the exact edges (level 4 at 300 px, level 3 at 265 px), the wrap state is read but not judged. Every other term applies, plus "at most 3 lines" for the 13-character name. This is the coordinator's edge allowance, not a loosening: at those widths the line sum equals W exactly, and the result depends on the font set (QLT-DNP-04) | — | — |
| QLT-DNP-06 | Info | `.github/workflows/windows-package.yml:282-290` | Brief: #1148 removes nothing the job uses | The protection only refuses a candidate that **is** or **holds** a protected path. A candidate that lies **inside** a protected folder would still be removed. No candidate does today: every literal path is outside the seven protected roots, and the Rust homes resolve to the runner's profile. Run 50241202888 printed no "kept" line and removed 19 folders, all on the stated list | — | Optional hardening: also skip a candidate that starts with a protected root. One more `Where-Object` on the same `StartsWith` |
| QLT-DNP-07 | Info (cross-reference: performance lane) | `.github/workflows/windows-package.yml:270-302` | — | In run 50241202888 the free-space step took about 6.5 minutes (06:40:53 to 06:47:23). The new removals add about 2 to 3 minutes (`ghcup` 21 s, Miniconda 24 s, `Microsoft SDKs\Azure` 18 s, and others). The longest single removal, the x86 Android SDK at 2 min 46 s, was already in the list. This is a cost in CI time, not a correctness issue | — | For reviewer-performance, if Stage 13's time matters before G8 |
| QLT-DNP-08 | Info (test-change audit) | See "Test changes" below | Brief: no test weakened | Every removed or changed assertion was replaced by one at least as strict, or is DL-831 (a)'s removal of an exception. The only new exception is DEF-229, scoped to one row at one width and replaced by exact values (DL-833 (2)) | — | — |
| QLT-DNP-09 | Info (CI) | — | — | The reds in or near the range do not come from it. (1) CI shard 1 at `45ca1ecd`: 1 flaky, `[mobile] estimate-review-tree-area.spec.ts:51` LT-6, `toBeFocused('#part-form-title')` timed out, then passed on retry. That case is the Lead's tree on a phone, which the new CSS cannot reach (it needs a mouse at 1024 px or more and `a[data-part-id]`). (2) Nightly 50240891681: only the "CI feedback time" job failed. It is a measurement job, and its windows are frozen by §9 (4) | — | Track the LT-6 focus flake with the existing E2E flake list (DEF-037 family) |
| QLT-DNP-10 | Info (good practice) | `src/app/globals.css:504-511`; `tests/e2e/support/deep-tree.ts:604` (`readRowFaces`), `:131`, `:200` (`name.column`) | — | Done well. The fix is CSS only, uses hooks the markup already had, and needs no change to the shared `TreeRowFace`, so the Lead's row cannot regress. Arithmetic keeps the icon on the name's line, with no breakpoint switch. The new `name.column` reading (box less padding) keeps every older `NAME_COLUMN` assertion at the same value: for an unwrapped Engineer row the column is the old box width (DL-831 (2)), and no other tree's name has padding. The triangle case pins state, number line, box, column, exact line count and height in every cell | — | — |

## Test changes (QLT-DNP-08 in detail)

| File:line (`cc89d87b`) | What changed | Reason stated, and its authority | Weakened? |
|---|---|---|---|
| `tests/e2e/estimate-tree-deep-rows.spec.ts` (removed: "names and icon (print only)", SCR-05 and SCR-06) | It asserted only page and body = 0 at each width. It is replaced by four cases: the main SCR-05 case (13 widths, 248 to 400), the plain level-5 case, the triangle case (A5.27), and the SCR-06 baseline | A5.26 section 3, A5.27 (v), DL-830 (5) | No. Page and body = 0 is still asserted at every width on both screens (`overflowFailures`, `:323-331`; SCR-06 at `:556-557`), and many terms are added |
| `tests/e2e/estimate-tree-deep-rows.spec.ts:86` (`expectCommon`) | `row.name.width` became `row.name.column` against `NAME_COLUMN` | The A5.26 padding of 26 px means the box is no longer the column | No. Same expected values, and the same reading wherever the name has no padding |
| `tests/e2e/support/deep-tree.ts` (`treeBoxProblems`, `expectTreeIntact`) | Removed: the `iconException` parameter, its 3 to 9 px branch on `li`, `nav` and `a[data-part-id]`, its page/body/panel special case, and `iconExceptionHolds` | DL-831 (a): "DEF-228's test exception is REMOVED, not renamed" | No: stricter. Every tree box is checked with no icon allowance |
| `tests/e2e/estimate-tree-width-touch.spec.ts:357-364` | The Engineer at 248 and 256 px with a mouse: page and body must be exactly 0, and `expectTreeIntact` loses its icon exception | DEF-228, A5.26 section 5 | No: stricter |
| `tests/e2e/estimate-tree-deep-rows.spec.ts:303-318`, `:499-504` (new) | DEF-229: for 1.1.1.4.1 at 248 px only, the column floor and the one-split rule are replaced by column 28 ± 2 and exactly 2 splits. The table still asserts 4 lines (equal), box 78 ± 2 and link 144 ± 2. The marks, row containment and overflow stay strict | DL-833 (2) and (1); DL-832 (2) | No. This is the accepted known limit, asserted as exact values in both directions. It is not the generic `min(36, W − 50) − 2` that DL-832 (2) refused |
| `tests/e2e/estimate-tree-deep-rows.spec.ts:369-381` (new) | At the edges (300 L4, 265 L3) the state is not judged; at most 3 lines | Coordinator ruling (ii), DL-831 note (1) | No (QLT-DNP-05) |

## Re-check of the open findings at `cc89d87b`

| Finding | Severity | At `cc89d87b` | Evidence |
|---|---|---|---|
| QLT-G8-01 (#1089) | Major | **Still fixed.** `figure-tiles.tsx` and `estimate-review.tsx` are not in the range | `git diff --stat` |
| QLT-G8-02 to QLT-G8-05 | Minor / Info | Unchanged (no file of theirs is in the range) | DL-312 list |
| QLT-DN-01 to QLT-DN-04 | Minor | Unchanged (`use-sticky-offsets.ts`, `tree-resize-handle.tsx`, `folder-block.tsx` and the three test comments are not in the range) | DL-312 list |
| QLT-DN-06 | Info | Unchanged; still with the ux-expert | — |

## AC / ruling conformance

| Merge / DEF | Requirement | Implemented in (`cc89d87b`) | Tested by | Result |
|---|---|---|---|---|
| #1146, DEF-226 (A5.26, DL-830 option 1) | The Engineer's row wraps when the name cannot have 36 px: level 4 below 300, level 3 below 265, levels 1 and 2 never at 248 or wider. Mouse minimum 248 and Narrow 256 unchanged | `globals.css:504-507` | Main case `:342` at 13 widths: state against the rule, column ≥ 34, one split, line maximums at the six DL widths, heights | Met (QLT-DNP-01 and QLT-DNP-03 are about the test) |
| #1146, DL-830 (3) | The status icon never alone | `globals.css:506-507` (outer size 8 + 18 − 26 = 0) | `faceTerms` (the icon inside the name's vertical span ± 2 and inside the link) | Met |
| #1146, DEF-228 (DL-830, DL-831 (a)) | The icon is 0 px past the row from 248 to 400; the test exception removed | same | `faceTerms` (`mark.right ≤ link.right + 0.5` and `≤ li.right + 0.5`); `overflowFailures` with no exception; touch spec | Met |
| #1146, A5.26 (b) / DL-831 (b) | Plain level-5 row: icon never alone, at most 2 lines, wraps below 335 | same | Level-5 case `:394` (6 widths; heights 100/100/100/80/58/58 pinned) | Met (QLT-DNP-02: the comment's reason is out of date) |
| #1146, A5.27 / DL-832 (1), (4) | Flagged rows: `max-width: 100%`; marks on one line, triangle after the icon; name box inside the row; table values | `globals.css:509-510` | Triangle case `:463` at 248, 256, 264, 280, 300, 320 and 400 for levels 3, 4 and 5 | Met. CI shows no lone mark at 248 or 256, so the `calc(100% − 1px)` fallback was not needed and is not used |
| #1146, DEF-229 (DL-833 (1), (2); note (1)) | The flagged level-5 row at 248 to 255 is a known limit at Sev-3; the test has one exception, at 248 only, with measured values | — | `:499-504` and the table cell `:448` | Met |
| #1146, DL-831 note (1) | Flagged level-5 row at 256 to 263: ≤ 3 lines, one split, column ≥ 34, marks on the line, no overflow | — | The 256 cell: lines = 3, column 36 ± 2, `faceTerms`, `overflowFailures` (CI: 36.0, "Inve / nted / text") | Met |
| #1146, DL-830 (4), A5.26 section 4 | SCR-06, SCR-07, touch, phones and 768 px unchanged | Selector `a[data-part-id]` plus the media query | SCR-06 baseline `:533` (56 ± 2, ≤ 2 and ≤ 5 lines, page and body 0); every older look case unedited apart from `name.column` | Met |
| #1146, DL-830 (6), RISK-060 | `/estimates/[code]` ≤ 197,000 B | CSS only | Stage 11b at `45ca1ecd`: 196,963 | Met |
| #1148 (option (b)) | Free runner disk with nothing the job uses removed; the product's 20 % rule untouched; no test touched | `windows-package.yml:258-302` | Run 50241202888: 49.9 GB after, 38.0 GB needed; 639 of 639 Pester pass (639 before as well) | Met (QLT-DNP-06, QLT-DNP-07 Info) |
| NFR-002 | No cost reaches the Engineer | No server or JS change; the CSS affects layout only | — | Met (not touched) |

## Scope read

- **In depth:**
  - the whole diff;
  - the five markup files the CSS keys on;
  - `tree-reorder.ts` (drop targets come from live boxes, so taller wrapped rows are safe);
  - the whole Windows package workflow, step order included;
  - the two CI logs (`45ca1ecd` CI, the PR #1148 Windows run).
- **Not covered, or only lightly:**
  - the pixel arithmetic of A5.26 and A5.27, beyond checking it against the CI prints (ux-expert, QA);
  - the CI run at `cc89d87b` (in progress when read);
  - set-W rendering (not in CI);
  - no suite was run (the brief forbids it).

## Issues for other roles

- **developer (DL-312 list, after G8 or in a quiet slot):**
  - QLT-DNP-01 (delete the dead check, or turn it into the left-edge check);
  - QLT-DNP-02 (three comments);
  - QLT-DNP-03 (pin the heights for the six DL widths).
- **master:** rule whether the formula heights in the main case meet DL-830 (5) (QLT-DNP-03). If they do not, it stays a Minor for the DL-312 list, not a G8 hold.
- **reviewer-performance:** QLT-DNP-07 (Stage 13 time).
- **orchestrator:** confirm that CI 50266603012 and Windows package 50266603085 at `cc89d87b` finish green before N-prime evidence is taken.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/quality.md`
- Jira / GitHub updates: none (the brief asks for this one file only; the orchestrator commits it)
- Open questions: QLT-DNP-03 for master (does the formula meet DL-830 (5)'s letter)
- Risks raised: none new
- Recommended next agent: orchestrator, to commit this file with the sibling delta reports, add the three Minors to the DL-312 list, and check that CI at `cc89d87b` is green
