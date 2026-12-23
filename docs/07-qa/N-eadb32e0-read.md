# QA's read of N (`eadb32e024554aa4d8ecf13b15314374f9d3a213`) under DL-802 (C)

> **Written 2026-12-15 by qa-engineer, test plan 0.3.347.** Read only: the job logs of N's push runs, the run and commit metadata, and the spec files at N, read with `gh` and `git show`. Nothing was run, re-run, built or opened in a browser (DL-233); no `.env*` or `.xlsx` file was opened; no process was killed (DL-629 (3)). The logs were saved to a scratch folder outside every worktree and parsed, never executed. This is QA's read. **Master rules on it** (DL-780 (b2)); until then `4a9b59d3` stays "voided, not replaced" and N is not yet the frozen head of record.

## 0. Result in one line

**N's push is a CLEAN regression of record under DL-660 and DL-799, and every other term of DL-802 (C) reads as met.** Both runs are `success` on attempt 1; the E2E is 2,931 passed, 98 skipped, 0 failed, 0 flaky, 0 retried, 0 `Test timeout of`, shard by shard equal to PR run 49586923961 on the same tree; the package of record is `accucut-0.1.0-eadb32e-win-x64.zip`, SHA-256 `97e804ce6e162432d5b41d2662fae714bdb9427ae8ce294d5bf7d19e881bc124`; Stage 11b is row for row identical to the PR run; the three DL-793 geometry cases pass attempt 1 at all three widths; the 98 skips each have a stated, by-design condition; the CSP watch is 18 lines from the controls only. **DEF-200 stays open at "0 of 2 Nightlies so far".** No DEF-085 time-out occurred, so DL-798's re-run is **not** needed and nothing is asked of the delivery lead.

## 1. Identity of N and its runs

| Fact | Value | Evidence |
|---|---|---|
| N | `eadb32e024554aa4d8ecf13b15314374f9d3a213` | `gh api repos/.../commits/eadb32e0...` |
| Parents | **one**: `4ccfe42c9c97bb208001d4ae0a44b4eb6c8ccd4d` | same call (`.parents`) |
| Tree | `7cc9d59ef3f3787d216f2838f6609a37c3f4022d`, **equal** to `git rev-parse eeff1357^{tree}` | same call, and local `git rev-parse` |
| CI | run **49601252772**, `push`, `master`, head N, `run_attempt` 1, conclusion `success`, 17:21:25Z to 17:49:07Z | `gh api actions/runs/49601252772` and `.../attempts/1` |
| Windows package | run **49601252752**, `push`, head N, `run_attempt` 1, conclusion `success`, 17:21:25Z to 17:48:13Z | `gh api actions/runs/49601252752` |
| CI jobs (7, all `success`) | Stages 1 to 11b **152744888067**; E2E shard 1 **152744888760**, shard 2 **152744889149**, shard 3 **152744888721**, shard 4 **152744889059**, shard 5 **152744888982**; Stages 1 to 11 (fan-in) **152765834249** | `gh run view 49601252772 --json jobs` |
| Package job | **152744885296** "Stage 13: Windows package", 25 steps `success`, 4 on-failure steps `skipped` | `gh run view 49601252752 --json jobs` |
| Unit tests (Stage 6 / Stage 11) | 616 files, 13,382 tests / 797 files, 19,302 tests; **both equal the PR run's** (job 152693308919) | Stages 1 to 11b job log, both runs |

## 2. Item 1: the regression of record (the full E2E, 5 shards)

**Counts, from each shard job's Playwright summary and from its per-test result lines** (the two agree in every shard: `ok` = "passed", `-` lines = "skipped", 0 `✘`):

| Shard | Job | Running | Passed | Skipped | Failed | Flaky | `retry #` | `✘` | `Test timeout of` | Time |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 152744888760 | 606 | 584 | 22 | 0 | 0 | 0 | 0 | 0 | 19.2 m |
| 2 | 152744889149 | 606 | 601 | 5 | 0 | 0 | 0 | 0 | 0 | 18.1 m |
| 3 | 152744888721 | 606 | 575 | 31 | 0 | 0 | 0 | 0 | 0 | 26.1 m |
| 4 | 152744889059 | 606 | 585 | 21 | 0 | 0 | 0 | 0 | 0 | 22.5 m |
| 5 | 152744888982 | 605 | 586 | 19 | 0 | 0 | 0 | 0 | 0 | 13.8 m |
| **Total** | | 3,029 | **2,931** | **98** | **0** | **0** | **0** | **0** | **0** | |

- **Same tree, same numbers.** PR run 49586923961 (`eeff1357`) read 584 / 601 / 575 / 585 / 586 passed and 22 / 5 / 31 / 21 / 19 skipped (DL-802 (2)); N reads the same, shard by shard. They also equal the earlier frozen head `4a9b59d3` (2,931 / 98, QA 0.3.342).
- **Flaky tests: none.** `grep -c 'retry #'` = 0, `grep -c '✘'` = 0, no "N flaky" or "N failed" line in any of the five shard logs. The run is `run_attempt` 1 at run level (`/attempts/1`), so there is no earlier attempt hiding a failure.
- **Clean under DL-660 and DL-799: YES.** Every job `success`, and there is no attempt-1 failure of any mode: no time-out-mode failure, no assertion-mode failure. So the DEF-161 allowance of DL-799 was not even needed, and no unexplained assertion failure exists to bring to master before N is ruled.
- **DEF-085 (DL-798 (2)): no occurrence.** 0 `Test timeout of` lines; no `form[data-part-form]` not-found miss. The named files passed attempt 1 at all three widths: `estimate-calculate.spec.ts:334` 6.2 s [mobile], 11.4 s [tablet], 13.1 s [desktop]; `:342` 6.9 / 9.6 / 11.7 s; `estimate-form.spec.ts:342` 18.5 / 18.8 / 18.3 s. **So DL-798 (2) (a)'s single re-run is not triggered, nothing is relayed to the delivery lead, and RISK-051 stays closed** (its reopening needs a time-out-mode attempt-1 failure on this push; there is none).
- **DEF-161 (W-DEF161-2W): no occurrence.** `estimate-tree-names.spec.ts:426` (finding 1's usual case) passed attempt 1 at 10.6 s [mobile], 14.2 s [tablet], 10.0 s [desktop]; `estimate-review-tree.spec.ts:170` (finding 2's, ED-37) passed attempt 1 at 6.1 / 9.5 / 6.5 s. Nothing to log on DEF-161 for N.
- **DEF-206 and DEF-204 return triggers: did not fire** (DL-694, DL-675 (3), DL-711, DL-717: a time-out-mode attempt-1 failure, or a raw time at or above the unit's own limit less 5 s). Tier-1 units, raw seconds [mobile] / [tablet] / [desktop]: `unlock:427` 11.5 / 16.8 / 9.4, `:442` 11.4 / 15.1 / 8.0; `leave-guard-history:268` 14.3 / 13.4 / 7.4, `:1347` 13.9 / 14.5 / 9.9, `:1600` 8.8 / 13.7 / 9.5; `remove-price:111` 17.4 / 19.1 / 13.7; `ignore-restore:385` 9.4 / 14.1 / 9.6; `estimate-tree-names:426` as above. The highest is 19.1 s against a 25 s bar. The only other readings at 20 s or more are units inside their own limits: `estimate-tree:907` 29.6 s [mobile] and `:639` 26.0 s [tablet] (`slow()`, 90 s), `download-marker:83` 27.8 s [desktop] (`slow()`, 90 s), `estimate-leave-loading:376` 25.1 s and `estimate-save:305` 24.9 s [desktop] (file `beforeEach` limit 60 s, trigger at 55 s). Not one default-limit unit is at 25 s.
- **DEF-210, DEF-211, DEF-212 cases** (closed or counted earlier): `approve:322` 0.93 s [mobile], 1.7 s [tablet], 1.1 s [desktop]; `:590` 4.9 / 4.9 / 3.6 s, all attempt 1. No `[DEF-212`, `[AQP-341` or `[AQP-557` stamp line in any shard.

## 3. Item 2: the Windows package (run 49601252752, job 152744885296)

| Item | Reading (log line) |
|---|---|
| **Package of record, by name** | `accucut-0.1.0-eadb32e-win-x64.zip` (98.6 MB) |
| **SHA-256 of the zip** (the hash of record, DL-722 (3)) | **`97e804ce6e162432d5b41d2662fae714bdb9427ae8ce294d5bf7d19e881bc124`** |
| The `Package:` line | `2026-12-15T17:25:53.0157903Z Package: ...\dist\accucut-0.1.0-eadb32e-win-x64.zip (98.6 MB) SHA-256 97e804ce...bc124` (step 9, "Build the release package"). `migrate\node_modules holds 131 packages` (17:25:36Z) |
| "matches" lines | `WinSW-x64.exe matches its pinned SHA-256.` (17:24:53Z) and `age-v1.3.2-windows-amd64.zip matches its pinned SHA-256.` (17:25:21Z), step 7; **`SHA-256 of accucut-0.1.0-eadb32e-win-x64.zip matches.`** twice: 17:27:13Z (the install step, step 18) and 17:37:44Z (the assert step); the update to the second release logs `Update started. Running release: 0.1.0-eadb32e. Zip SHA-256 checked.` (17:40:20Z) |
| Second and broken fixtures | `accucut-0.1.0-eadb32e-u2-win-x64.zip` SHA-256 `31b16c50d2b8dcc92c354423fd8f6736f1a3da33f32f0fce5a423e49426ddc63`; `accucut-0.1.0-eadb32e-bad-win-x64.zip` built for the roll-back case. These two are CI fixtures, not packages of record |
| Stage 13 steps | 25 of 25 `success`: install, assert the install, backup and clear, update to the second release (21), refuse an update when a user could have changed the module (22), update to a broken release and see it rolled back (23), refuse an install folder that already exists (14), tampered module refused (13). The four "(on failure only)" diagnostic steps are `skipped` |
| Pester (`Restore.Tests.ps1` and the rest, `deploy/windows/tests`) | **`Tests Passed: 639, Failed: 0, Skipped: 0, Inconclusive: 0, NotRun: 0`** (17:47:58Z), as on every earlier read |

**Reading:** "built and CI-proven, not rehearsed" (DL-780 (a2)). No zip was downloaded and nothing was installed on a PC. The package of record, once master rules, is the zip name and SHA-256 above.

## 4. Item 3: Stage 11b and Stage 7 (job 152744888067)

**Stage 11b: green, `JS budget: all 24 rows are within their limit (default 200,000 bytes gzip).`** Compared with PR run 49586923961 (job 152693308919) by a `diff` of all 49 `PASS`/`FAIL`/summary lines of the "Stage 11b" step: **no difference** (the one differing line is the step's own timestamp). The three hand figures:

| Route | N (gzip bytes) | PR run | Headroom to 200,000 |
|---|---:|---:|---:|
| `/estimates/[code]` | **196,933** | 196,933 | 3,067 (67 B under DL-613's 197,000) |
| `/estimates/[code]/costs/[slNo]` | **169,040** | 169,040 | 30,960 |
| `/estimates/[code]/export` | **170,609** | 170,609 | 29,391 |

The other 21 rows are identical too (examples: `/queue` 195,445; `/masters/materials` 192,920; `/assign` 187,698; `not-found` 157,707; `/` and `/design-system` "not measured" as required). The tree is the same as the PR run's, so nothing was expected to differ, and nothing did.

**Stage 7 (G8-C-AUDIT-UNZIPPER, DL-780 (a5) (iii)): green.** Step 19 "Stage 7: dependency audit (high and above)" is `success`: `npm audit --omit=dev --audit-level=high` reports **5 moderate** (`glob` through `archiver-utils`, `archiver`, `zip-stream`, `exceljs`, GHSA-c6wh-w8c3-cv3g) and **0 high or critical** (`Severity: high` and `Severity: critical`: 0 lines); the PR run's report is the same 5 moderate. No `unzipper` advisory appears. N contains `92c7de1c` (#1102, unzipper 0.12.5; `git merge-base --is-ancestor` confirms), so G8-C-AUDIT-UNZIPPER reads Met at the frozen head once master rules. Stage 2 (secret scan), Stage 8 (licence check) and the required fan-in `Stages 1 to 11` are `success`.

## 5. Item 4: the three DL-793 geometry tests (attempt 1 at every width)

| Test | Width | Result | Time | Job and no. |
|---|---|---|---:|---|
| `estimate-tree.spec.ts:743` "AQP-404 AC-1, AC-5: an arrow opens and closes its branch, **a leaf keeps the space**, Tab moves ..." | [mobile] | `✓` attempt 1 | 9.9 s | shard 1, no. 470 |
| | [tablet] | `✓` attempt 1 | 9.7 s | shard 3, no. 217 |
| | [desktop] | `✓` attempt 1 | 8.8 s | shard 5, no. 20 |
| `estimate-tree-names.spec.ts:426` "**TS-9**, TS-10, TS-16: axe at the normal scroll position ..." (describe: "... a toolbar that **moves nothing**") | [mobile] | `✓` attempt 1 | 10.6 s | shard 1, no. 460 |
| | [tablet] | `✓` attempt 1 | 14.2 s | shard 3, no. 209 |
| | [desktop] | `✓` attempt 1 | 10.0 s | shard 5, no. 13 |
| `estimate-review-tree-area.spec.ts:248` **LT-5** "on an estimate that can be edited every row has the Engineer's toolbar and the foot holds ..." | [mobile] | `✓` attempt 1 | 5.1 s | shard 1, no. 366 |
| | [tablet] | `✓` attempt 1 | 4.3 s | shard 3, no. 115 |
| | [desktop] | `✓` attempt 1 | 5.2 s | shard 4, no. 520 |
| `estimate-review-tree-area.spec.ts:279` **LT-5** "an approved estimate has no toolbar and no ..." | [mobile] / [tablet] / [desktop] | `✓` attempt 1 | 5.3 / 6.5 / 5.9 s | shard 1 no. 367, shard 3 no. 116, shard 4 no. 521 |

**Naming note for master (not a defect).** DL-793 and the hand-check sheet name "TS-9 ('moves nothing')". In the spec, `:426` is titled "TS-9, TS-10, TS-16: axe ..." and "moves nothing" is the title of its `describe`. The case that measures that the toolbar of a row moves no row is `:270` "TS-1 to TS-6 (a mouse) and TS-8 (a finger): the toolbar of a row moves no row, takes n...". To close the question, I read **both**: `:270` also passed attempt 1 at all three widths (2.3 s [mobile], 2.0 s [tablet], 8.2 s [desktop]; shards 1, 3, 5). No failure on either attempt, so **H-2 is not affected and DL-793's condition holds: H-1 and H-2 checks at `4ccfe42c` or any `master` from `e441cb92` on count for N, and H-3 stays waived (DL-714 (a)).**

**The wider re-verification of my plan (section 4 of `AQP-567-n-reverification-plan.md`), by file, ok / skipped per width ([mobile] / [tablet] / [desktop])**: `cost-details` 10/0, 10/0, 10/0 (AC-9 "a calculated row" `:495` and "cleared and not calculated" `:546` pass at all three widths with axe); `estimate-review-tree` 15/0 at each width; `estimate-review-tree-area` 22/3, 13/12, 12/13; `estimate-review-first-paint-move` 4/1, 5/0, 4/1; `estimate-review` 15/1, 15/1, 16/0; `estimate-tree` 21/6, 24/3, 26/1; `estimate-tree-names` 5/0 at each width; `estimate-tree-width` 1/11, 1/11, 11/1; `estimate-tree-plus-menu` 1/0 at each width. Every skip in these files is a width or pointer gate (section 6). Every case of the plan's four areas is therefore a pass at the widths where it applies, with its axe check inside.

## 6. Item 5: H-12, the 98 skipped tests

**Count: 98, confirmed** (22 + 5 + 31 + 21 + 19, the same as the PR run and `4a9b59d3`). **Split: 38 [desktop], 27 [mobile], 33 [tablet]; by file: `estimate-review-tree-area` 28, `estimate-tree-width` 23, `shell` 12, `estimate-tree` 10**, which is exactly the distribution recorded in `final-review-g8.md` (line 23). That earlier record gave the distribution only, and said the skip condition of each test was **not read** (H-12 "Not verified"). This read supplies that: I took each of the 98 `-` lines in the five logs and matched it to the `test.skip(...)` condition in the spec file at N, and re-derived the per-file, per-width counts from the conditions (all agree with the log).

| Spec file (at N) | Skip condition (line in the file at N) | Skips ([mobile] / [tablet] / [desktop]) |
|---|---|---|
| `shell.spec.ts` | side menu needs 1024 px+, runs on the desktop project only (`:78`); drawer below 1024 px, touch projects only (`:100`); 44 px rule on touch projects (`:202`) | 2 / 2 / 8 |
| `shell-first-open.spec.ts` | menu button hidden from 1024 px (`:137`, `:249`, `:269`, `:285`) | 0 / 0 / 5 |
| `shell-lazy-load.spec.ts` | menu button hidden from 1024 px (`:170`) | 0 / 0 / 4 |
| `estimate-first-load.spec.ts` | the tree is a drawer below 768 px only (`:35`) | 0 / 3 / 3 |
| `estimate-review.spec.ts` | the same 1280 px case in every project, read once in desktop (`:671`) | 1 / 1 / 0 |
| `estimate-review-first-paint-move.spec.ts` | one window at 768 px with a fine pointer, tablet project (`:107`) | 1 / 0 / 1 |
| `estimate-review-tree-area.spec.ts` | persistent card from 1024 px (`:193`); the 1023 px cases run in the tablet project (`:491`, `:501`); the stand-in is the phone's button (`:567`); the drawer is below 768 px (`:707`, `:760`, `:845`) | 3 / 12 / 13 |
| `estimate-tree.spec.ts` | mouse drag, not on the phone (`:1312`, `:1338`, `:1375`, `:1397`); touch drag, phone only (`:1423`); a mouse press or drag needs `(hover: hover) and (pointer: fine)` (`:1638`, `:1681`) | 6 / 3 / 1 |
| `estimate-tree-width.spec.ts` | desktop only (`DESKTOP_ONLY`, 11 cases) and one case for the phone and the tablet only (`:106`) | 11 / 11 / 1 |
| `queue-actions-visible.spec.ts` | a phone has cards, no table region (`:243`); read once in desktop (`:320`) | 2 / 1 / 0 |
| `treatments-focus.spec.ts` | below 768 px the list is cards (`:293`) | 1 / 0 / 0 |
| **`aqp-234-qa.spec.ts`** | **`QA234_MEASURE !== '1'`: "a measurement for the test report, not an assertion"** (`:177`, `:209`); the file's own `beforeEach` (`:25`) sends every case to the desktop project, and `playwright.config.ts` lists it in `OWN_WIDTH_FILES`, so mobile and tablet do not run it at all | 0 / 0 / 2 |
| **Total** | | **27 / 33 / 38 = 98** |

**Result.** Every one of the 98 skips has a recorded, by-design condition in the spec at N, and none is new: **0 skips are unexplained, 0 are new against the PR run or `4a9b59d3`.** One precision for H-12's wording ("every one is a by-design width gate"): **96 are width, pointer or project gates; 2 are not width gates**: the two desktop measurement-only cases in `aqp-234-qa.spec.ts` (G7-2, G7-2b), which skip unless `QA234_MEASURE=1` is set, by design. They are not a gap in coverage (they assert nothing). I propose H-12 reads "98 of 98 skips are by-design gates (96 width, pointer or project; 2 measurement-only)", closed on N. The skip titles were read from N's logs; the conditions from `git show eadb32e0:tests/e2e/<file>`; the helpers (`isDesktopProject` in `support/design-system.ts:30`, `isPhone`, `isPhoneWidth` in `support/review-tree.ts:37`, `hasMouse`) were read for their definitions.

## 7. Item 6: the CSP lines (DL-780 (a1) (iii))

**18 `[CSP-violations]` lines, 6 per width, every one from a control, none from any other case** (shard 1: 1; shard 2: 6; shard 3: 5; shard 4: 1; shard 5: 5):

| Control | Lines per width | Directive and page |
|---|---:|---|
| `canary-scan.spec.ts:366` (AC-4 negative control) | 1 | `script-src-elem inline @ /sign-in` |
| `pre-hydration-submit.spec.ts:246` (case 6) | 1 | `form-action /sign-in @ /sign-in` |
| `security-headers.spec.ts:131` (DEF-054 control) | 2 | `style-src-elem inline` and `script-src-attr inline @ /forgot-password` |
| `security-headers.spec.ts:182` | 1 | `style-src-elem inline @ /forgot-password` |
| `security-headers.spec.ts:187` | 1 | `style-src-elem inline @ /forgot-password` |
| **Per width** | **6** | [mobile] 1 + 5 (shards 1, 2), [tablet] 1 + 5 (shards 2, 3), [desktop] 1 + 5 (shards 4, 5) |

No "late, after the verdict" line, no fixture or teardown error line in any shard (0 and 0). The count and sources equal the frozen head's reading (DL-722: 18 lines, 6 per width, the five controls) and the `4f1be5cd` read. **The CSP lines come from the controls only: met.**

## 8. Item 7: DEF-200's closing rule (DL-652 (6), DL-780 (a4), DL-802 (C) (v))

| Leg | Evidence | State |
|---|---|---|
| Fix merged | #1115 squashed as N, one parent `4ccfe42c`, tree equal to `eeff1357` | **Met** |
| Leg 1: the pass at the frozen head | Nightly **49592047468** (`workflow_dispatch`, head `eeff13577ddb`, tree-equal to N, attempt 1). Lighthouse job 152711853250, Wi-Fi, median of 5: **cost view `/estimates/Q-2099-0002/costs/1.1.1` TBT 83 ms** (LCP 321 ms), median benchmarkIndex 2,741 ("5.7 % from B0 2595: comparable"); Slow 4G 105 ms at 2,709. The other routes are 0 to 91 ms Wi-Fi (`/masters/customers` 91, `/estimates/Q-2099-0001` 38, `/queue` 17, `/assign` 0, `/about` 0). I read the medians and benchmarkIndex in the job log myself. **CLS 0.000 in 10 of 10 cost-view reports** is **as relayed by the orchestrator** from the `lighthouse-reports` artifact; I did not download or re-read the artifact, and the job log has no CLS line | **Met** (CLS term relayed, not independently read) |
| Legs 2 and 3: the next two scheduled `master` Nightlies after N | None yet. The newest scheduled `master` Nightly in `gh run list` is 49324189426 (14 Dec, head `92c7de1c`), which **precedes N** and does not count. N was pushed on 15 Dec at 17:21Z | **n of 2 Nightlies: 0 so far** at the time of writing; **updated later on 15 Dec: 1 of 2, see section 12** (Nightly 49637919158) |

DEF-200 **stays open**. At G8 it reads "fix merged, pass at the frozen head, n of 2 Nightlies" (DL-780 (a4), DL-802 (C) (v)); G8 does not wait. The two legs are read under DL-781 (iv)'s revert rule: a miss at or above 200 ms on the cost view, or the revert condition, comes to master the same day. The `/masters/customers` figure (91 ms Wi-Fi, 64 ms Slow 4G at this tree) is read under DL-802 (E) and does not count against #1115.

## 9. Findings, defects and open points

- **Defects: none new.** 0 Sev-1, 0 Sev-2, 0 Sev-3, 0 Sev-4 raised by this read. No defect record, Jira Bug or GitHub issue was created.
- **Open items carried, not changed by this read:** DEF-200 (open, 0 of 2); DEF-085 (head-of-shard misses, not seen here); DEF-161 (not seen here); DEF-206 and DEF-204 (tier 2, return triggers did not fire); RISK-051 (closed, not reopened).
- **For master:** (a) the TS-9 naming (section 5); (b) H-12's wording (section 6); (c) the CLS reading in section 8 is the orchestrator's, relayed.
- **Not done by QA, by rule:** no Jira or GitHub posting; no PC install; no zip download; no local run of any kind.

## 10. Recommendation

**READ CLEAN. QA recommends master rule N the frozen head of record** (DL-780 (b2), DL-802 (F) (2)): N's push CI 49601252772 as the regression of record (2,931 passed, 98 skipped, 0 failed, 0 flaky), the Windows package run 49601252752 with `accucut-0.1.0-eadb32e-win-x64.zip` and SHA-256 `97e804ce6e162432d5b41d2662fae714bdb9427ae8ce294d5bf7d19e881bc124` as the package of record, Stage 11b and Stage 7 as read, H-1 and H-2 standing on DL-793, H-12 closed with its two measurement-only skips named, and DEF-200 open at "0 of 2 Nightlies". Master's `g8-readiness-decisions.md` (Part 3 and decision 5), the release notes and the release plan lines are other roles' to fill.

## 11. Items owed with the hand-check read (O4 of the G8 draft; DL-807): RISK-040, RISK-039, G8-C-DEF145CLS, G8-C-DEF150-PROD

> **Added 2026-12-15 by qa-engineer, test plan 0.3.348.** Read only. Nothing was run, built or opened in a browser. No `.env*` or `.xlsx` file was opened. The logs were downloaded with `gh api .../actions/jobs/<id>/logs` into new scratch folders outside every worktree, one file per job, **named by job ID**, and parsed by scripts kept outside those folders. Master rules on this section; QA states facts and a reading, not a gate decision.

### 11.1 The stale-file trap (a process finding, Info)

While preparing this section I first reused shard log files that already sat in the scratch area from an earlier read, because my download step skipped files that existed. One of them (the shard 4 file) was **not N's**: its timestamps read 14 Dec, and it ended `1 failed, 22 skipped, 601 passed` with a red-on-purpose case, while N's shard 4 reads 585 passed, 21 skipped. I withdrew every figure taken from those files and redid the work. **Rules kept from now on:** (1) never read a log from a file that existed before the step began; (2) download each log to a new, empty, uniquely named folder, one command per job; (3) name every log by its job ID; (4) before use, check the log's head SHA and that its totals equal the API's. **Checks done for the five shard logs used below** (run 49601252772, `run_attempt` 1, head `eadb32e024554aa4d8ecf13b15314374f9d3a213` for every job in `gh api .../runs/49601252772/jobs`): each log contains `eadb32e024554aa4d8ecf13b15314374f9d3a213`, all its lines are dated 2026-12-15, `retry #` 0, `✘` 0, and the totals equal section 2: shard 1 (job 152744888760) 584 passed / 22 skipped, shard 2 (152744889149) 601 / 5, shard 3 (152744888721) 575 / 31, shard 4 (152744889059) 585 / 21, shard 5 (152744888982) 586 / 19.

### 11.2 RISK-040: did N's regression of record read the five CR-02 items at three widths?

**The five items** (DL-520 (1), release plan 5.10 table, PRD 6.6 FR-117 to FR-121; risk register RISK-040's mitigation "The final regression covers the five items at three widths"): 1 assemblies keep eight fields (AQP-516); 2 a Sub-Assembly can hold Sub-Assemblies, 10 levels at most (AQP-517); 3 Excel with a "Quotation" tab and a "With formulas" tab (AQP-518); 4 dates dd/mm/yyyy (AQP-519); 5 "Tool Cost" tile for Lead and Admin (AQP-520). **Result at N: every E2E case below passed on attempt 1 at [mobile], [tablet] and [desktop], from the clean logs (time in s; shard, no. in the shard's list).**

| Item | E2E case at N (file:line, test) | [mobile] | [tablet] | [desktop] |
|---|---|---|---|---|
| 1 | `estimate-form-sections.spec.ts:427` "the form of a real Main Assembly has ... and counts five" | s1 #290 5.1 | s3 #39 7.1 | s4 #444 7.0 |
| 1 | `estimate-tree-plus-menu.spec.ts:71` "a Main Assembly: 'Part' while it holds none, 'Sub-part' once it holds one" | s1 #457 15.7 | s3 #206 15.2 | s5 #9 7.4 |
| 1 (QLT-18, the real shape) | `canary-scan.spec.ts:799` "a real Main Assembly with a Part under it, calculated: the Engineer is sent the assembly's own fields and no figure ..." | s1 #143 2.8 | s2 #494 3.6 | s4 #297 4.3 |
| 1 (QLT-18) | `canary-scan.spec.ts:847` "... the Lead's costs give the Part its figures and the assembly none ..." | s1 #144 2.4 | s2 #495 3.0 | s4 #298 3.4 |
| 2 (the "+" menu only) | `estimate-tree.spec.ts:907` "the '+' menu offers only the kinds the row allows" (the Sub-Assembly menu `[Sub-Assembly, Part, Fastener]` is asserted at `:929` to `:931`) | s1 #479 29.6 | s3 #226 20.7 | s5 #26 14.2 |
| 3 | `export-warning.spec.ts:52` (the downloaded workbook's sheets equal `['Quotation', 'With formulas']`, `:83`) | s1 #532 5.1 | s3 #281 5.1 | s5 #84 4.6 |
| 3 | `canary-scan.spec.ts:628` (the second tab is inflated and read; two numbers only its formulas hold are found in tab two and not in tab one) | s1 #139 1.4 | s2 #490 1.7 | s4 #293 1.8 |
| 4 | `task-queue.spec.ts:75` (deadlines read `05/03/2030, 23:30 IST` and `06/03/2030, 03:00 IST`, `:89`, `:90`) | s2 #292 2.6 | s4 #41 2.7 | s5 #530 2.1 |
| 4 | `checkpoints.spec.ts:98` (`02/11/2026, 11:30 IST by ...`, `:103`) | s1 #162 4.0 | s2 #513 4.8 | s4 #316 8.1 |
| 4 | `exchange-rates.spec.ts:123` (`Last updated by ..., 02/11/2026, 15:10 IST.`, `:130`) | s1 #510 2.4 | s3 #259 2.9 | s5 #62 2.1 |
| 5 | `estimate-review.spec.ts:117` (the middle tile is the total Tool Cost in rupees; "Price per Tool Cost" absent, `:136`, `:137`) | s1 #402 14.8 | s3 #151 14.9 | s4 #556 18.9 |
| 5 | `estimate-cleared.spec.ts:110` (the Tool Cost tile shows rupees after Calculate, `:125`) | s1 #243 5.6 | s2 #594 6.6 | s4 #397 8.4 |
| 5 | `estimate-cleared.spec.ts:57` (every figure, Tool Cost tile included, reads Cleared) | s1 #240 6.1 | s2 #591 5.8 | s4 #394 7.2 |
| 5 (Engineer's view unchanged, NFR-002) | `estimate-cleared.spec.ts:185` "an Engineer sees no figure state ... the fixed 403" | s1 #247 7.1 | s2 #598 9.3 | s4 #401 12.1 |

All 14 cases: 42 of 42 results `✓`, attempt 1, none skipped, none retried. The related files read as a whole at N: `leave-guard-history.spec.ts` 51 / 51 / 51, `estimate-review-row-return.spec.ts` 21 / 21 / 21, `estimate-leave-loading.spec.ts` 10 / 10 / 10 ([mobile] / [tablet] / [desktop]), all `✓`; these are the save and leave paths DL-520 (3) (a) names.

**Where the E2E does not reach (stated, not hidden).**
- **Item 2's calculation chain has no E2E at any width.** Qty multiplying down a nested chain, the 10-level cap, its 422 `TREE_TOO_DEEP` and its on-screen message are covered at service and unit level only (`tests/unit/estimate-node-kinds-service.test.ts:118` and `:234`; `final-review-g8.md` section 3.1: "No E2E of the cap message on screen was found"). The E2E for item 2 is the menu offer (`estimate-tree.spec.ts:929`). That is the DL-520 (3) override at work (no new E2E suites). The unit tests are inside Stage 6 and Stage 11 of job 152744888067 (616 files, 13,382 tests and 797 files, 19,302 tests, both green at N); I did **not** read per-file lines for them in this step.
- **Item 3, the file's own contents** are read by `canary-scan.spec.ts:628` (tab two exists and holds the formula-only numbers) and by the unit files `build-workbook-formulas.test.ts` and `formula-cells.test.ts`; whether the formulas compute the same values as tab one is a unit-level proof, and a person opening the file in Excel is not part of this read.
- **Item 4, e-mails and PDFs:** the E2E cases read the portal's screens only. Excel and e-mail dates are unit-level, and H-6 (hand check, `final-review-g8.md:337`) reads the screens by eye.

**QA's statement for RISK-040.** N's regression of record **did** read items 1, 3, 4 and 5 at three widths on attempt 1 (table above), including the QLT-18 real-shape case that the CR-02 review left owed. **Item 2 was read at three widths only for what the "+" menu offers under a Sub-Assembly; its calculation chain, depth cap and message rest on unit and service tests.** The testing-override half of RISK-040 ("minimal testing of CR-02") is therefore **substantially retired**: the five items are exercised at three widths, with one named residual (item 2's chain below the menu). The score is master's call. The scope half is the customer's (point 2 was closed on the delivery lead's word, DL-602). No CR-02 case failed, and no Restricted value reached a role below Lead in the scan cases (`canary-scan.spec.ts:799`, `:847`, `:628` all pass). **No defect raised.**

### 11.3 RISK-039: the record of DL-516's Firefox and WebKit one-off (left as found; master rules how H-1 counts)

- **The record exists.** `docs/07-qa/test-plan.md:690` (0.3.200) and `:2003`; `docs/07-qa/defects/DEF-156-leave-guard-history-818-tablet-prepared-save-draft-and-leave-over-the-30-s-budget.md:9`, `:42`, `:44`. It reads: lane 3, `master` `ea14f694` (30 Nov), plain, attempt 1, the `DL-489 u5a, u5b, u4f` describe: **Firefox 1366 9 of 9, WebKit 360 9 of 9, 0 fallback lines**; relayed, not run by QA.
- **It is not at N's tree.** It covers #868's u5 cases only, on `ea14f694`. Since then `src/lib/estimates/leave-guard.ts` changed in `21466bd7` (#952, DEF-178) and `255e1566` (#966, DEF-180), both 5 Dec, and the Lead's island and tree code changed in #935, #942 and #938. A search of the DEF-178 and DEF-180 files finds no Firefox or WebKit run.
- **The Nightly is not a stand-in.** Nightly 49592047468 (`workflow_dispatch`, head `eeff13577ddb`, tree equal to N, conclusion of the run `failure` only through the "CI feedback time" job): job 152711854082 "Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)" is `success`, **165 passed**, of which firefox 10 and webkit 10 (`firefox-360`, `firefox-1366`, `webkit-360`, `webkit-1366`, 5 each). Those 20 are `tests/e2e-sweep/browsers.spec.ts` (five journeys: sign-in, queue, estimate form and Calculate, review and approve, export). `playwright.sweep.config.ts` lists journeys only for those four projects; the sweep holds no leave-guard or popstate case (`git grep` at N: none).
- **Plain reading.** The pointer DL-807 asks for exists. **No Firefox or WebKit pass of the leave-guard cases exists at N's tree.** The engine-matching proof at N is the real-device H-1 (WebKit) only.

### 11.4 G8-C-DEF145CLS and G8-C-DEF150-PROD at N

**G8-C-DEF145CLS** (DL-473 (B): reviewer-performance's CLS readings of the Lead's review page, Draft and Prepared, a production build, median of 3, "before" and "after at the release head"; an after reading worse than the before reading goes to master; it is a required report, not a close term; DEF-145 itself closed 28 Nov).
- **Reading on record:** `docs/06-reviews/final-g8/performance.md:345`: "Reported, as amended by DL-719 (4): **CLS 0.000 on every run**", H1 run 48479708495, Draft and Prepared at 1 and 53 rows, median 0.000, every run 0; the older reference `7753cdff` also 0.000; "No referral to master"; the reading "stands at `4a9b59d3`" (`:293`).
- **N differs from `4a9b59d3` by one product commit**: `eadb32e0` itself (#1115): `cost-details.tsx`, `cost-tree.tsx`, a new `icon-sprite.tsx` and `node-kind-sprite-icon.tsx`, `icon.tsx`, `node-kind-icon.tsx`, `parts-tree-list.tsx`, `globals.css`, `package.json` (`git diff --stat 4a9b59d3 eadb32e0 -- src ...`). `parts-tree-list.tsx` is also imported by the Lead's review tree (`review-tree.tsx`, `review-tree-editor.tsx`). **The Lead's page was not re-measured at N**: the Nightly's `KEY_SCREENS` (`lighthouserc.cjs` at N) are the queue, assign, customers, the Engineer's workspace and the cost view; Nightly 49592047468's cost-view CLS 0.000 in 10 of 10 reports is the orchestrator's relay (section 8), not mine.
- **Outcome at N: MET as reported** (the condition is a report, not a gate, and the report is 0.000 everywhere it was taken). **Not re-read at N**, and the one N delta touches a file the Lead's tree shares. I do not claim a shift; I claim a measurement that was not taken. **DEF-145's own check at N passes:** `partform-placeholder.spec.ts` 7 / 7 / 7 and `rates-changed.spec.ts` 4 / 4 / 4 `✓` ([mobile] / [tablet] / [desktop]), attempt 1. The reading belongs to reviewer-performance; whether `4a9b59d3`'s zero stands for N is master's call (performance's own note: the DEF-145 move came on a row change, which the 8 px E2E check covers on every run).

**G8-C-DEF150-PROD** (DL-486 (5): case C on a production build at 360 and 1366 px; green means the page holds row 1, the typed text survives Keep editing, `history.length` unchanged).
- **Evidence, read again from the job logs in this step** (they were the orchestrator's relay before): CI run **47147279653** (PR #921, `pull_request`, `success`, head `e3f2b211746fd21ce37a2eecefd1f6c1a4f048aa`, merged into `e2483eb6` as `2033040` per the checkout line). `tests/e2e/estimate-review-def150-production.spec.ts:69` "G8-C-DEF150-PROD: text typed in row 1, watched 8 s, Back, Keep editing" at 150, 170 and 190 ms: **[mobile] (360 px), job 144398678291: `✓` #314 (150 ms) 13.3 s, #315 (170 ms) 12.8 s, #316 (190 ms) 12.5 s; [desktop] (1366 px), job 144398677721: `✓` #40 (150 ms) 15.3 s, #41 (170 ms) 15.2 s, #42 (190 ms) 15.1 s; all six on attempt 1; [tablet], job 144398678267: the three cases are skipped by design** (the condition names 360 and 1366 px only). The jobs' totals are 669 passed / 19 skipped ([mobile] job), 668 / 20 ([desktop] job) and 666 / 22 ([tablet] job); job 144398678224 reads 679 passed, 8 skipped, 1 flaky. The six press times and the `history.length` readings are from the record (`DEF-150-...md`, "G8-C-DEF150-PROD, MET"); I confirmed the six results, their widths and times, and the head, not the in-test readings.
- **It is not in N's tree.** #921 is draft, `do-not-merge`, unmerged (`gh pr view 921`: `OPEN`, `isDraft` true, `mergedAt` null). `tests/e2e/` at N has no `def150` file; `estimate-review-production.spec.ts` at N is the observe-only timing of the island, not case C.
- **The product moved after the run's base `e2483eb6`.** Since then: `leave-guard.ts` (93 lines out, #952, #966), `leaving-link.ts`, `first-load-leave.ts`, `leave-entry-mark.ts`, and the Lead's island (`review-tree-editor.tsx`, `review-edit-shell.tsx`, `review-tree-column.tsx`, `tree-button-stand-in.tsx`) in `11f813ef`, `ac046b7f`, `97869b2e` (DEF-174 slices) (`git diff --stat e2483eb6 eadb32e0`, 18 files in the Lead's review and island paths and `src/lib/estimates`). At N, on the development server, the same behaviours pass at three widths on attempt 1: `leave-guard-history` 51 / 51 / 51, `estimate-review-row-return` 21 / 21 / 21, `estimate-leave-loading` 10 / 10 / 10. None of that is a production build at 360 and 1366.
- **Outcome at N: MET on the terms DL-536 (10) accepted (the condition has no head clause; it was met in the regression window on the then frozen head); NOT RE-PROVED on N's production build.** DEF-150 stays CLOSED. If master wants it proved at N, the cheapest route is one CI run of #921's spec on a head at N (a draft PR; no local run, no browser on the PC); that is master's call and not a condition QA is asking for.

### 11.5 Defects, findings and what could hold G8

- **Defects: none new.** 0 Sev-1, 0 Sev-2, 0 Sev-3, 0 Sev-4. No Jira Bug or GitHub issue created; nothing posted to Jira or GitHub.
- **Info (process):** the stale-file trap (11.1); I own it and the rules above stand.
- **For master:** (1) RISK-040: item 2's chain is unit-level only (11.2). (2) RISK-039: no Firefox or WebKit leave-guard pass at N's tree; the H-1 real-device check is the only engine proof at N (11.3). (3) G8-C-DEF145CLS: reported 0.000 at `4a9b59d3`, not re-read at N, one shared file touched by #1115 (11.4). (4) G8-C-DEF150-PROD: met on `e2483eb6`, not re-proved at N, whose island and leave-guard code changed (11.4).
- **Holds G8?** Nothing here is a failure at N, and none of these four is a Sev-1 or Sev-2 finding. Items (2), (3) and (4) are evidence-age questions for master's reading, not defects.

## 12. DEF-200 Nightly "1 of 2" at N: run 49637919158 (added 2026-12-15, test plan 0.3.349)

> **Added by qa-engineer.** Read only. Nothing was run, re-run, built or opened in a browser; no `.env*` or `.xlsx` file was opened; no process was killed. The `lighthouse-reports` and `capacity-report` artifacts were downloaded with `gh run download` into one new, empty, uniquely named scratch folder; the Lighthouse job's log was saved into the same folder by job ID (152876566869). The 60 JSON reports were parsed by a script kept outside that folder (paths passed as arguments); the HTML reports were not opened. Master rules on the counting question below.

### 12.1 Identity and conclusion

| Fact | Value | Evidence |
|---|---|---|
| Run | 49637919158, workflow "Nightly", event `schedule`, attempt 1, created 2026-12-15T20:18:52Z | `gh run view 49637919158 --json ...` |
| Head | `eadb32e024554aa4d8ecf13b15314374f9d3a213` = N; the job log's checkout fetches the same SHA | API `headSha`; log lines 220 to 238 |
| First scheduled `master` Nightly after N | Yes: N was pushed at 17:21Z; the earlier scheduled one (49324189426, 14 Dec, `92c7de1c`) precedes N | section 8 |
| Jobs | "Warm the Playwright cache" 152876566573 `success`; "Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)" 152876566852 `success`; "Lighthouse reference run" 152876566869 `success`; "Capacity and latency (NFR-010, NFR-011)" 152876567074 `success`; "CI feedback time" 152876566874 `failure` | API `jobs` |
| Run conclusion | `failure` only through "CI feedback time", the frozen, allowed red (DL-762 (b), DL-286) | API |

### 12.2 The four criteria

1. **benchmarkIndex at least 1,946 on every report: met.** 60 of 60 reports (30 Wi-Fi, 30 Slow 4G): minimum 2,012.5, maximum 2,275.5, median 2,210.8; none below 1,946. The job log: Wi-Fi "Median benchmarkIndex 2213, 14.7 % from B0 2595: comparable", Slow 4G 2210, 14.8 %. The run is read.
2. **Cost view (`/estimates/Q-2099-0002/costs/1.1.1`) TBT at most 200 ms on every Wi-Fi run.**

| Wi-Fi run | Fetched (UTC) | benchmarkIndex | TBT (ms) | LCP (ms) | CLS |
|---|---|---:|---:|---:|---:|
| 1 | 20:23:54 | 2,222 | 95.0 | 330 | 0.000 |
| 2 | 20:24:05 | 2,182 | 83.0 | 328 | 0.000 |
| 3 | 20:24:15 | 2,216 | **226.0** | 341 | 0.000 |
| 4 | 20:24:26 | 2,203 | 104.5 | 292 | 0.000 |
| 5 | 20:24:36 | 2,158 | 116.5 | 292 | 0.000 |
| **Median** | | 2,203 | **104.5** | 328 | 0.000 |

   The job log's table reads 105 ms (rounded), LCP 328 ms. **The median is under 200 ms and is the figure the CI assertion, DL-652 (6) and section 8's counting rule read. One run, the third, is 226.0 ms: by the brief's wording "every Wi-Fi run" the criterion is not met, by the median rule it is.** Slow 4G, for information: 193.5, 121.5, 172.5, 187.0, 95.0 ms, median 172.5 ms (LCP median 988 ms; benchmarkIndex 2,072 to 2,136).
3. **CLS on every cost-view report at most 0.1: met, read by QA.** 10 of 10 cost-view reports (5 Wi-Fi, 5 Slow 4G): `audits.cumulative-layout-shift.numericValue` 0 in each. Across all 60 reports the highest is 0.0107 (`/estimates/Q-2099-0001`, 10 of 10, the Engineer's workspace). This closes the gap in section 8, where the earlier Nightly's CLS was a relay.
4. **`/masters/customers`, for information.** Wi-Fi 91.5, 74.0, 175.5, 172.0, 115.0 ms, **median 115.0 ms** (log: 115). Slow 4G 82.5, 237.8, 195.0, 143.8, 226.3 ms, median 195.0 ms. Other Wi-Fi medians: `/estimates/Q-2099-0001` 60.2, `/queue` 32.0, `/assign` 7.5, `/about` 0.0.

### 12.3 Comparison with the earlier Nightly 49592047468 (`eeff1357`, tree-equal to N, `workflow_dispatch`)

| Reading | 49592047468 | 49637919158 |
|---|---:|---:|
| Cost view Wi-Fi TBT median (ms) | 83 | 104.5 |
| Cost view CLS | 0.000 in 10 of 10 (relayed) | 0.000 in 10 of 10 (read by QA) |
| `/masters/customers` Wi-Fi TBT median (ms) | 91 | 115.0 |
| Median benchmarkIndex (Wi-Fi) | 2,741 | 2,213 |

The runner was about 19 % slower this time and still inside the 25 % band; the medians rose by 21 ms and 24 ms and stay far under 200 ms and under the 206.8 ms that opened DEF-200.

### 12.4 Reading and open point

- **DEF-200: leg "1 of 2" counted on the median rule** (a cost-view TBT median at or under 200 ms on a comparable runner counts 1, as written in the defect file). Fix merged, pass at the frozen head and 1 of 2 Nightlies; DEF-200 stays open; G8 does not wait (DL-780 (a4)). Severity and priority unchanged (Sev-3, P3).
- **For master (DL-781 (iv), the same-day rule):** Wi-Fi run 3 of the cost view reads 226.0 ms at a normal benchmarkIndex (2,216). The median rule counts the leg; the brief's per-run wording does not. QA does not pick between them. If master wants a per-run reading, it also affects how the earlier Nightly's leg 1 is read (that log shows medians only; its single runs were not read by QA).
- No new defect: DEF-200 is the only defect for this route and covers the reading. Nothing posted to GitHub; Jira AQP-567 gets one comment.
