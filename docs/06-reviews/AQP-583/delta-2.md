# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 2

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), second delta review after the one combined security-and-quality review (CLAUDE.md §9 (2), DL-747) |
| Review round | 3 (delta 2) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `docs/06-reviews/AQP-583/combined-security-quality.md` (at `3899948c`), `docs/06-reviews/AQP-583/delta-1.md` (at `9ea81c7b`) |
| Delta reviewed | `9ea81c7b..951f63ff`: `d60a1a13` (SQR-583-19 and 06), `21c0a8ca` (SQR-583-10 (b)), `951f63ff` (SQR-583-18, 20 and 10 (a)) |
| Delta size | 13 files, +234 / -56 (2 source files, 11 test files). No workflow, `package.json`, lockfile or Playwright configuration change |
| Rule for reading CI | test strategy 0.49, section 10.5 (the `customer-import-planner-guard.spec.ts` row and "How to read CI on PR #1106"), on `docs/AQP-586-cr04-adr-023` at `37c73f24` |
| Date | 2026-12-14 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary

Everything that delta 1 asked for in this batch is done, and CI proves it. **SQR-583-19, 06, 10, 18 and 20 are closed.**

- **SQR-583-19 (Major) is closed.** The guard is now a one-width Playwright spec with no retry. On run 49352254354, Stages 1 to 11b all ran and are green: audit, licence, build, migrations, integration and security tests, changed-code coverage at 97.1 %, and the JS budget (import page 177.3 KB, 22.7 KB of headroom).
- **SQR-583-06 is closed.** The guard now also fails on the string `IMPORT_PLAN_NOT_BUILT`, read in the raw text of every `.ts` and `.tsx` file under `src/`. So the delta-1 bypass (an alias under another name) no longer turns it green, and neither does the comment-stripper weakness. Only a deliberate rewrite of the placeholder itself can get past it (section 2). It is red in CI for the ruled reason only: one test, in `desktop`, on its traces assertion, run once.
- **SQR-583-10 (a) and (b) are closed.** Both two-fault cases of ADR-023 11.3 are pinned. The differential test now asserts a multiset subset. It has the duplicate-name archive and a non-vacuity case, and it ran green in Stage 11.
- **SQR-583-18 and 20 are closed.** "Customer Short Name" twice is now named as found, and the sentence is pinned through the contract test. The missing heading among the 11 is marked in words, `Mobile (missing)`, and both the unit test and the E2E test check it.

No regression found. Two new Infos: a stale contract comment (SQR-583-23), and how the guard's red can carry a second error (SQR-583-24). The developer's next batch (ux-spec 0.53 and 0.54, AC-11) is pending, as briefed. It is not counted as a regression.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 2 (SQR-583-05 rest and SQR-583-21; both ruled in ux-spec 0.53, pending in the developer's next batch) |
| Info | 3 (SQR-583-22, pending under 0.53 (c); new SQR-583-23 and 24) |

Closed in this delta: **SQR-583-19, 06, 10, 18 and 20.** The following were deferred as the developer stated in round 1 and are not counted above: Minors SQR-583-07, 08, 09 and 11, and Infos SQR-583-12 to 17. They stay as recorded in the first report.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | From the records worktree: `git fetch origin feat/AQP-583-customer-import-preview`, `git diff 9ea81c7b..951f63ff`, `git show 951f63ff:<file>` | Read in full: the whole diff. Also read at the head: `customer-import-headings.ts` (`decideHeader`), `customer-import-texts.ts` (`refusalSentence`, `refusalDetail`), `customer-import-preview.ts` (refusal schema and contract comment), `read-customer-workbook.ts` (order of 7c and 8), `customer-import-service.ts` (the placeholder), `tests/e2e/support/test.ts` (auto fixtures), `playwright.config.ts` (projects, `retries`, `grepInvert`), `ci.yml` (the E2E command and the aggregate job), `git grep` of `IMPORT_PLAN_NOT_BUILT`, `unplannedImport` and `501` under `src/`, and the file types under `src/` |
| Design of record | test strategy 0.49 section 10.5 at `37c73f24`; ADR-023 11.3 at `37c73f24`; ux-spec 0.53 and 0.54 (SCR-28, 0.11.8, 0.11.14) at `3130b0aa` | Read |
| CI | `gh run view 49352254354` (jobs, steps), and the job logs of "Stages 1 to 11b", the five E2E shards and the aggregate "Stages 1 to 11" (read only) | See section 6 |
| Unit, security and E2E tests, locally | not run | **Not run.** As briefed, I made no scratch copy of the repository and did not touch the cr04-s2 worktree, so there was no checkout of `951f63ff` to run in. Every test in this delta ran in CI run 49352254354, and I cite that run. I reasoned through the guard's bypass routes from its code (section 2). The function is two regular expressions and one `includes`, so no scratch test was needed. |

## 1. Each open finding of delta 1

| ID | Sev. (delta 1) | Status | Evidence at `951f63ff` | Tests (CI run 49352254354) |
|---|---|---|---|---|
| SQR-583-19 | Major | **Closed** | `tests/unit/customer-import-placeholder-guard.test.ts` is deleted. The detection is in `tests/support/planner-placeholder.ts` (pure) and proved in `tests/unit/planner-placeholder-detection.test.ts` (green, Stage 6). It is applied to the real `src/` in `tests/e2e/customer-import-planner-guard.spec.ts` (option (b) of delta 1, ruled in 10.5) | Stages 6 to 11b: **success**, every step (section 6) |
| SQR-583-06 | Minor (rest) | **Closed** | See section 2 | `planner-placeholder-detection.test.ts` (8 tests, including "a re-export under another name"). The spec is red on its traces assertion only |
| SQR-583-10 (a) | Minor | **Closed** | `read-customer-workbook.test.ts:156-165`: no `Mobile` and no rows gives `IMPORT_HEADING_MISSING`, and 2,413 rows with an unnamed column holding data gives `IMPORT_COLUMN_UNNAMED` (`columns: ['L']`). I checked both against the reader. `read-customer-workbook.ts:95-98` answers 7c before the count, after a scan that never stops early. So swapping those lines fails the second case, and checking rows before the header fails the first | Green in Stage 6 and Stage 11 (29 tests in the file) |
| SQR-583-10 (b) | Minor (rest) | **Closed** | `customer-import-zip-vs-jszip.test.ts`: `isSubset` is a true multiset subset. The equality assertion is gone. The archive "one file name at two offsets" (lengths 300 and 560) is in the corpus, and a separate case proves the relation is a subset and not equality. A third case proves `isSubset` refuses an unlisted length and a doubled one | Green in Stage 11 (11 tests). Pairing names with lengths, which delta 1 called optional, was not done. Lengths alone are enough for the cap's purpose. Not a finding |
| SQR-583-18 | Minor | **Closed** | `customer-import-headings.ts:129-133`: when every column of a doubled group is the synonym, the refusal names `entry.synonyms[0]` ("Customer Short Name"). `synonymPair` is unchanged (it needs one of each). The strict schema takes any `text` in `headings`, and the contract test proves the round trip | `customer-import-header.test.ts` (the new case: no `synonymPair`) and `customer-import-heading-contract.test.ts` (rule, schema, JSON, reader and sentence `Row 1 has "Customer Short Name" more than once. ...`) |
| SQR-583-20 | Minor | **Closed** | `customer-import-texts.ts:132-133`: the missing heading's chip reads `Mobile (missing)`, in the danger tone. The other ten stay plain. Words, not colour alone (ux-spec SCR-28 Accessibility; principle 4, "never colour alone") | Unit: the danger chip is exactly `Mobile (missing)` and no neutral chip says "missing". E2E `customer-import.spec.ts:90`: `getByText('Mobile (missing)')`, green at all three widths, with axe |
| SQR-583-05 (rest) | Minor | **Pending; not a regression** | The rename guess is ruled in ux-spec 0.53 (0.11.14 part 1) and is the developer's next batch | — |
| SQR-583-21 | Minor | **Pending; not a regression** | Labels ruled in 0.53 (0.11.14 part 2: `The 11 headings, in the template`; `Headings that appear more than once (n)` confirmed). The build still says `The 11 headings of the template` | — |
| SQR-583-22 | Info | **Pending; not a regression** | 0.53 (c) rules that `Choose another file` returns to Choose with focus on `Choose file` and **does not** open the file dialog. That removes the focus loss of delta 1 by design | — |

**One note for the 0.53 batch, not a finding:** 0.11.14 part 2 also draws `The 11 headings, in the template` under "heading twice", with the repeated headings in red. The SQR-583-20 rule applies there too. Those chips need a word as well as the colour (for example `Email (twice)`, in words the ux-expert gives), or SQR-583-20 comes back in the new state.

## 2. The guard (SQR-583-19 and 06): can it be bypassed, and can it fail for another reason?

**What it reads.** `readSourceFiles('src')` lists every `.ts` and `.tsx` file under `src/` (916 at the head; `src/` holds no `.js`, `.mjs`, `.cjs` or `.json`, only `.css`, `.txt` and `.woff2` besides). `placeholderTraces` fails on (1) the name `unplannedImport` in code with comments stripped, and (2) the string `IMPORT_PLAN_NOT_BUILT` anywhere in the **raw** text. Today the string stands only at `customer-import-service.ts:48`, and the name at `composition.ts:52, 554` and `customer-import-service.ts:47`. CI lists exactly these three traces.

**Bypass routes, checked one by one:**

| Route | Result |
|---|---|
| Delta 1's alias: `export const notYetPlanned = unplannedImport` wired under the new name | **Caught.** The string is still in the service. Pinned by the unit case "a re-export under another name" |
| Renaming the export, or moving the placeholder to another `src/` file | **Caught** by the string |
| A string literal holding `/*` that makes the comment stripper drop code (delta 1, condition 1 (2)) | **No longer matters.** The string check reads the raw text, so stripping can hide the name but never the code |
| A comment-only mention | Counts for the string (ruled "anywhere under src/", pinned by a unit case). Does not count for the name. Both are safe directions |
| A read that finds nothing (wrong directory, empty listing) | **Caught.** `files.length > 200` fails it, and the message differs from the traces message. The unit test proves `readSourceFiles('src')` finds the composition and the service |
| A retry passing it, or a "flaky" report | **Not possible.** `test.describe.configure({ retries: 0 })`. CI shows one attempt and the status `failed`, not `flaky` |
| The test not running while every other check is green | **Not possible without a deliberate change.** The E2E command carries only `--shard` (`ci.yml:547`, no `--grep` or `--project`). The `desktop` project has no `grepInvert`. If the E2E job is skipped, the aggregate job's `RESULT_E2E` is not `success`, so the required check is red |
| Writing the code another way: `'IMPORT_PLAN_' + 'NOT_BUILT'`, moving the placeholder into a `.js` or `.json` file, or answering 501 with a new code | **Not caught.** Each one is a deliberate rewrite of the placeholder, not an incidental change. `src/` has no generic 501 helper to reuse (`git grep 501 -- src` finds none). Any text guard has this limit. Branch protection, the reviewers and the 10.5 rule ("nobody ... skips or quarantines the spec") cover it. **Accepted, no finding** |

**Can it fail for any other reason?**

- **A browser or the setup project.** It is not a pure read once it is inside the E2E project. The lint rule requires the watched `test` of `tests/e2e/support/test.ts`. Its auto fixtures launch the worker's browser (`_cspWorker`) and make a browser context for the test (`_cspJudgement` depends on `context`). That context uses the `desktop` project's `storageState`, and the project depends on `setup`. If the browser or `setup` fails, the guard fails or does not run. But then every other test fails too, so this is never a silent green. The spec header's "It reads files only ... calls no server" is true of its body, not of what it depends on (SQR-583-24).
- **A second error attached to the expected red (SQR-583-24, Info).** `_cspJudgement` hands any CSP report that was **held** (sent while no test was running) to the next test of the worker, and fails that test. If the guard is that test, its red carries two errors: the traces assertion, and a real CSP defect from another spec. A reader who sees `SQR-583-06:` first may stop there. On this run the guard has exactly one error, and no `[CSP-violations]` line names it.
- **The working directory.** `'src'` is relative to the process's directory. Playwright and vitest both run from the repository root in CI and in the documented commands. Run from elsewhere, the guard fails with ENOENT or its count check. That is loud, never green.
- **After the planner lands.** The guard stays red if the string survives anywhere under `src/`, comments included. The project does write history comments of this kind (`approval-words.ts:4` names the gone 501 `APPROVAL_NOT_AVAILABLE`). That is red in the safe direction, and the message names the file. The 10.5 row already says the planner PR shows it green once, then removes it.

**Conditions of the coordinator and of 10.5, checked against the run:**

| Condition | Result |
|---|---|
| Red only while the placeholder is in `src/` | **Met.** The traces are exactly the placeholder's three lines |
| One width, no retry | **Met.** `@one-width`, `[desktop]` only, one attempt. `one-width-tag.test.ts` lists 14 files and 57 tests, and it passed in Stage 6 |
| Message names SQR-583-06 and says when to remove it | **Met** (`guardMessage`, pinned by the unit test) |
| Proven both ways | **Met** for the detection (unit, green). Red against the real `src/` (E2E). The green side follows from the unit cases |
| No workflow change | **Met.** `ci.yml` and `playwright.config.ts` are untouched |

## 3. AC conformance (this delta only)

| AC / rule | What this delta changes | Code | Test | Status |
|---|---|---|---|---|
| AC-3 (a heading twice is refused, the sentence of the spec) | The doubled synonym is named as it is in the file | `customer-import-headings.ts:129-133` | header and contract tests | Met |
| AC-3, SCR-28 Accessibility (not by colour) | The missing heading is marked in words | `customer-import-texts.ts:132-133` | client unit test; E2E `customer-import.spec.ts:90` at three widths, with axe | Met |
| ADR-023 11.3 (two faults give the earlier step's code) | Two cases pinned | test only | `read-customer-workbook.test.ts:156-165` | Met |
| ADR-023 11.4 trigger 1 (JSZip reads what the check lists) | Subset assertion and the duplicate-name archive | test only | `customer-import-zip-vs-jszip.test.ts` | Met |
| DL-734, DL-735 (one release unit; the 501 placeholder never merges) | The mechanical guard is in E2E and keyed also on the code | test only | `customer-import-planner-guard.spec.ts` (red on purpose) | Met; the PR cannot go green while the placeholder is in `src/` |
| AC-11 (new: the static `What the file must look like` help) | Not in this delta | — | — | **Pending** (developer's next batch, ux-spec 0.54 (b)) |

## 4. Findings

### SQR-583-23: Info (new): the refusal contract comment still says the synonym is always named as the heading

- **Where:** `src/lib/masters/customer-import-preview.ts:226`.
- **Issue:** the comment says `headings` are "the headings that appear more than once, the synonym counted as the heading it stands for". Since SQR-583-18, when every column of the group is the synonym, `headings` holds `Customer Short Name`. The comment in `customer-import-headings.ts` was updated. The API contract's comment was not.
- **Impact:** none at runtime. Someone who reads the contract would expect only template names in `headings`, which is the assumption SQR-583-18 fixed.
- **Fix:** for example, "... the synonym counted as the heading it stands for, and named as the file has it when every column of that group is the synonym". This is documentation; see reviewer-standards. There is no test to add. The contract test already pins the behaviour.

### SQR-583-24: Info (new): the guard's expected red can carry a second, real error; the CI reading rule should count errors

- **Where:** `tests/e2e/customer-import-planner-guard.spec.ts:17-19` (header) with `tests/e2e/support/test.ts` (`_cspJudgement`); test strategy 0.49, 10.5 "How to read CI on PR #1106".
- **Issue:** see section 2. The watched `test` makes a context for the guard and judges held CSP reports against it. A held report from another spec in the same worker would add a CSP error to the guard's failure, and the expected red would hide it. The header's "It reads files only: ... calls no server" understates what it depends on: the browser, a context with the signed-in storage state, and the `setup` project.
- **Impact:** low likelihood. A real CSP defect could be read as part of the expected red on this PR while the guard lives.
- **Recommendation:** the solution-architect adds "with **exactly one** error, the traces assertion, and no `[CSP-violations]` line naming the guard" to the 10.5 reading rule. The developer may change the header to say that the project fixtures make a browser context, although the test itself uses none. No code change is needed.

## 5. Regressions and new issues in the changed files

- **The heading rule.** Only the naming changed. The check order (missing before twice, ADR-023 7a before 7b), `synonymPair` (it needs one heading and one synonym) and the pair sentence are unchanged. The existing pair, "Customer Code" twice, pair-plus-Mobile and plain-twice cases still pass. `entry.synonyms[0]` is right for the closed list (ASSUMPTION-83: one synonym).
- **The screen.** One chip's text changed. The existing E2E locator `listitem` `/^Mobile$/` still finds the first group's chip. Axe is green at three widths.
- **The allow-list.** `one-width-tag.test.ts` moves from 13 to 14 files and from 56 to 57 tests, with the ruling's reason. It matches 10.5 at `37c73f24`.
- **The deleted unit guard.** No reference to `customer-import-placeholder-guard` or `wiresThePlaceholder` remains in the tree.
- **The JS budget (NFR-009).** No source change touches first-load code beyond one string. Stage 11b measures `/masters/customers/import` at 177,316 bytes gzip against a 200,000 limit.
- **Security.** No server rule, zip check, token or log changed. The refusal schema is unchanged and still strict.
- No test was weakened. The one assertion that was removed (`loaded.length <= listed.length`) follows from the multiset subset of non-empty lengths, and the new duplicate-name case asserts the counts directly.

## 6. CI result

CI run 49352254354 on `951f63ff` (`pull_request`), read with `gh run view` and the job logs (read only):

- **"Stages 1 to 11b": success.** Every step from Stage 1 to Stage 11b is `success`. Stage 13 is disabled. Stage 6: 639 of 639 files pass, `planner-placeholder-detection.test.ts` 8 tests and `read-customer-workbook.test.ts` 29 tests among them. Stage 11: 824 of 824 files pass, including `customer-import-zip-vs-jszip.test.ts` (11 tests). Changed-code coverage is 97.1 % (633 of 652 added lines, threshold 80 %). JS budget: `PASS /masters/customers/import gzip 177,316 (177.3 KB) limit 200,000 headroom 22,684`.
- **Stage 12 E2E:** shards 1, 2, 3 and 5 are `success`. Shard 4 is `failure` with **exactly one failed test**, `[desktop] › tests/e2e/customer-import-planner-guard.spec.ts:24:1 › SQR-583-06: ...`. It failed on the traces assertion (line 29). Its message starts `SQR-583-06:` and lists three traces under `src/`: the composition and the service. It has one error and one attempt. No shard reports a flaky test.
- **Totals:** 601 + 603 + 620 + 594 + 605 = **3,023 passed**; 22 + 22 + 5 + 31 + 19 = **99 skipped**; **1 failed**. This matches the brief.
- **Aggregate "Stages 1 to 11": failure**, because `RESULT_E2E` is not `success`. That is the intended block on merging (DL-734, DL-735).
- **The reading rule of 10.5 holds:** the run reads as green. The delta-1 E2E cases that had not been seen pass at all three widths: busy (SQR-583-01), upload not readable (SQR-583-03), and focus, chips and button on heading missing (SQR-583-05).

## Issues for other roles

- **solution-architect:** SQR-583-24. Add "exactly one error, the traces assertion, and no `[CSP-violations]` line naming it" to the 10.5 rule for reading CI on PR #1106.
- **ux-expert:** confirm the word `(missing)` on the marked template chip when you check the running build (SQR-583-20). Also give the word for the repeated headings in the "heading twice" template list that 0.53 adds, so that state is not marked by colour alone either.
- **developer (next batch, pending, not regressions):** ux-spec 0.53 (the rename guess of SQR-583-05, the labels of SQR-583-21, the whole-file refusal page, `Choose another file` per 0.53 (c), which also settles SQR-583-22, the pair-plus-another form, and the two mock-up corrections), 0.54, and AC-11. SQR-583-23 can go in that batch.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-2.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only: `gh run view 49352254354`, its jobs and steps, and the logs of "Stages 1 to 11b", the five E2E shards and "Stages 1 to 11"
- Open questions: none new. The ux-expert's word for the repeated-heading chips (note under section 1)
- Risks raised: none new. SQR-583-24 (Info): a second error could hide inside the expected red while the guard lives
- Recommended next agent: developer, for the ux-spec 0.53 and 0.54 batch and AC-11 (with SQR-583-23). Then delta review 3 on that batch
- Verdict: **APPROVE WITH COMMENTS**. Open: Blocker 0, Critical 0, Major 0, Minor 2 (SQR-583-05 rest and 21, both pending in the ruled batch), Info 3 (SQR-583-22 pending, 23 and 24 new). Closed in this delta: SQR-583-19, 06, 10, 18 and 20
