# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 9, at the merge head

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality delta review at merge under DL-747 (5) and DL-940 (2) (c). The story is critical under CLAUDE.md §9 (2): it reads untrusted files |
| Review round | 11 (delta 9) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1106 (still draft, label `do-not-merge`; `mergeStateStatus` BLOCKED, `mergeable` MERGEABLE at the time of review) |
| Previous reports | `combined-security-quality.md`, `delta-1.md` to `delta-5.md`, `combined-security-quality-2.md`, `delta-6.md` to `delta-8.md` (`delta-8.md` at `ebba3649`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `ebba3649..9aa2bf38` on `origin/feat/AQP-583-customer-import-preview`. `ebba3649` is an ancestor of the head, so no reviewed commit was rewritten (DL-747 (5) (b)). Three parts: **(1)** eight branch commits of 2026-12-15 that no delta had read: `703e1526` (walker, SQR-583-73 and 74), `fa14575a` and `529bec2e` (comments, SQR-583-69 (a) and 75), `cd0bc60a` (golden coverage, SQR-583-67), `67a5d54c` (digest helper comment, SQR-583-72), `9b43dd1f` (SQR-585-20, test only), `4432c7e8` (DEF-214, test only). **(2)** The fix-up `f311b73a` before the update. **(3)** GitHub's update-branch merge `a59b1455` (parents `f311b73a` and `5a9f32f1`) and the follow-up `9aa2bf38` |
| Merge of `master` (DL-747 (5) (b), (d)) | Clean. `git show --remerge-diff a59b1455` is empty: no conflict and no hand resolution. The merge base is now `5a9f32f1` (#1101, the 14.01 squash), against `92c7de1c` at delta 8. `master` brought 22 commits: #1108 (14.02's own secret-scan baseline, already on `master`), UI and tree fixes (DEF-200 to DEF-234, AQP-643 to 656), #1148 (CI disk), #1190 (mysql2 pin), #1100 (ADR-023) and #1101. None of them changes CR-04's critical paths outside 14.01 (section 4) |
| Migration (DL-746 (3), DL-747 (5) (c)) | **Exactly one** `customer_master_details` migration at the head: `prisma/migrations/20261222120000_customer_master_details/migration.sql`, blob `1a606eac`, the same blob as on `origin/master`. `git diff origin/master 9aa2bf38 -- prisma` is empty, so 14.02 adds no migration and changes no schema. It sorts last (after `20261204100000_task_folder_path_free_text`) |
| Delta size | Branch commits only: 10 files, +273 / -118 (2026-12-15); `f311b73a` 15 files, +40 / -48; `9aa2bf38` 10 files, +33 / -23. Product code: two comments, the P04 helper (moved), one class removed and the Import link put back. Against `master` the head is 99 files, +10,790 / -26, all 14.02 (section 1). Far below a third of the reviewed diff, and none of DL-747 (6)'s subjects changes, so this stays a delta |
| CI | **Run 51147854184 (CI, `pull_request`) on `9aa2bf38` was IN PROGRESS when last read** (2026-12-22T19:31Z, read twice, no wait loop). By then Stages 1 to 10 had passed: install, **Stage 2** (secret scan, full history), Stage 3 (data files), **Stage 4** (lint), **Stage 5** (type-check), **Stage 6** (unit tests, including the spacing guard, the goldens and the walker tests), **Stage 7** (dependency audit), Stage 8 (licences), **Stage 9** (build) and **Stage 10** (migrations on an empty database, then the drift check). Stage 11 (integration) was running; changed-code coverage and Stage 11b (JS budget) were pending; the five E2E shards were in progress. The required context "Stages 1 to 11" had not been created yet. Nightly 51147854046 was in progress; its "CI feedback time" job is red, the accepted non-required red (DL-762 (b), DL-940 (2) (b)). No other check was red |
| Design of record | ADR-023 on `master` (#1100): decisions 12.2.2 (with SQR-583-72's control, DL-787), 12.2.6 and 12.3.2. BR-092 (one set of rules for the form, the routes and the import) |
| Date | 2026-12-22 |
| **Verdict** | **APPROVE WITH COMMENTS**, on the condition that run 51147854184 goes fully green. 0 Blocker, 0 Critical, 0 Major open. SQR-583-67, 68, 69 (a), 72, 73, 74 and 75 are closed |

## Summary

**Nothing of 14.01's final code is lost or reverted.** I diffed the head against `master`. Every hunk is 14.02's own, and it matches 14.02's patch as it stood before the update (section 1). The four lines that replace a `master` line are 14.02's intended edits: the list header's actions, and three row counts.

**The migration is master's, byte for byte, and it is the only one.**

**The P04 helper is not exactly equivalent.** It matches the old helper for every single code point. But taking line breaks out of an address can join two lone surrogates into one format character, which the old rule never saw (SQR-583-78, Minor). ExcelJS can produce lone surrogates from `_xHHHH_` escapes. So a crafted file can make the import refuse an address that the form accepts. That is the safe direction, it needs a hand-made file, and a one-character fix closes it.

**The dropped `customerDetailProblem` refactor changed no behaviour.**

**Security is unchanged.** Admin only, the upload limits, the zip checks, the token and NFR-002 are byte for byte what delta 8 read.

**No test was weakened.** The golden tests now cover every reason and warning code, and the walker fails loudly when it cannot follow an import.

**One Minor is a body edit.** The Dev Record does not record the update from `master` and still carries the pre-G8 draft text (SQR-583-79).

| Severity | New in this delta | Open after this delta |
|---|---|---|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 2 (SQR-583-78, 79) | 2 (SQR-583-78, 79). Closed: 67, 68, 72, 73, 74 |
| Info | 4 (SQR-583-80 to 83) | 7 (69 (b), 70, 76 carried; 80 to 83 new). Closed: 69 (a), 75 |

Earlier deferrals (SQR-583-07 to 09, 12 to 17, 36, 39, 41, 53, 54) are unchanged and not counted above.

## Checks Run

| Check | Command (read only) | Result |
|-------|---------|--------|
| Range and ancestry | `git log ebba3649..9aa2bf38`; `git merge-base --is-ancestor ebba3649 9aa2bf38` | 11 branch-side commits (8 of 2026-12-15, `f311b73a`, `a59b1455`, `9aa2bf38`) plus 22 from `master`. No rewrite |
| Merge resolution | `git show --remerge-diff a59b1455` | Empty |
| 14.02's own patch, before and after the update | Tree T0 = `git merge-tree --write-tree e4f8d756 92c7de1c` (the base 14.02 stood on at delta 8: master plus the 14.01 draft; it writes no ref and no file). Compared `git diff T0 4432c7e8` with `git diff origin/master 9aa2bf38`, file by file, on the changed lines only | Section 1 |
| 14.01 files | `git show --name-status 5a9f32f1` against `git diff --name-status origin/master 9aa2bf38`, and the full hunks of the 13 files in both | Section 1 |
| 14.01's squash | `git rev-parse 5a9f32f1^{tree} e5e2269e^{tree}` | Same tree (`0b380a97`): the squash is exactly 14.01's final branch |
| Migration | `git ls-tree` of `prisma/migrations` at the head and on `master`; `git diff origin/master 9aa2bf38 -- prisma` | Section "Migration" above |
| P04 equivalence | Read both rules. Then a short `node -e` comparison with no project code loaded: every code point from U+0000 to U+10FFFF (surrogates skipped), then two strings with a line break between the halves of a surrogate pair. I also read ExcelJS's `text-xform.js:22` in the installed package | 0 single code points differ. Both split pairs differ (SQR-583-78) |
| Delta source and tests | `git diff ebba3649 4432c7e8`, `git show f311b73a`, `git show 9aa2bf38`, read in full; `git grep` for `.skip`, `.only`, `fixme` and for the helper's callers | Sections 2 and 3 |
| DL-769 byte identity | `git rev-parse` of the four shared token files at the head and at `origin/feat/AQP-584-customer-import-confirm` (`d8982f7c`) | All four identical |
| Spacing guard by reading | `globals.css:209` (`--spacing-*: initial`); `tests/unit/spacing-scale-classes.test.ts` | `min-w-64` drew nothing. Stage 6 (which holds the guard) is green on the head |
| PR body and CI | `gh pr view 1106 --json body,headRefOid,isDraft,labels,mergeStateStatus`; `gh run list --commit 9aa2bf38`; `gh run view 51147854184` and `51147854046` (jobs and steps); `gh pr checks 1106` | Section 5 |
| Unit, integration, security, E2E tests, build | not run | **Not run** (no local build, tests or containers, as briefed). CI is the evidence. The developer reports tsc and eslint clean, 37 unit files with 2,849 tests and `js-budget.test.ts` passing; I did not rerun them |

## 1. Is anything of 14.01 lost or reverted?

**No.**

**14.02's patch is unchanged except where it should change.** Its patch against `master` is the same as its patch before the update, changed line for changed line, for 96 of the 99 files. Three files differ, each for a stated reason:

- `customer-import-checks.ts` gains the P04 helper (section 2).
- `customer-import-file-help.tsx` loses `min-w-64` (section 3).
- `tests/e2e-sweep/screens-table.ts` no longer carries the SCR-12 "Add customer" change from `button` to `link`, because `master` now has it (SQR-583-37 went in with 14.01). Only the SCR-28 row is left.

**Seven files dropped out of the patch, and every one is now identical to `master`:**

- `.github/workflows/ci.yml`, `.gitleaks-baseline.json`, `README.md`, `tests/acceptance/aqp-27-scaffold.test.ts` and `tests/unit/gitleaks-baseline.test.ts`. These are 14.02's own secret-scan baseline change, which reached `master` as #1108 (`4ccfe42c`). The blobs are the same on the head and on `master`.
- `tests/e2e/customers.spec.ts`. This is the DEF-213 hardening, which 14.01 took and merged.
- `src/lib/masters/customer-details.ts`. 14.02's refactor is dropped and the helper moved (section 2).

**Removed lines.** The head against `master` removes 26 lines. 22 of them are in 14.02's own files (`upload.ts`, `with-route.ts`, `thread-runner.ts`, `composition.ts`, `thread.test.ts`), which delta 8 and earlier reviewed, and 14.01 does not touch them. The other four replace a `master` line in a 14.01 file, and all four are 14.02's intended edits:

- `customer-screen.tsx:52`: the header's `actions` becomes a wrapping row with `ImportCustomersLink` before `AddCustomerLink`. This is the same text as before the update.
- `tests/integration/js-budget.test.ts:256, 263, 288`: the row count 25 becomes `ROWS = 26`.
- `tests/unit/js-budget-routes.test.ts:134`: 21 problems becomes 22.

**The other 14.01 files are additions only.** 14.02 changes 13 files that 14.01 also changed: `globals.css`, `customer-screen.tsx`, `route-manifest.ts`, `screens-table.ts`, `js-budget.test.ts`, `engineer-import-rule.test.ts`, `role-matrix.test.ts`, `route-calls.ts`, `route-loaders.ts`, `screen-states.ts`, `session-harness.ts`, `spec-access.ts` and `js-budget-routes.test.ts`. Apart from the four lines above, every hunk in them adds lines: the SCR-28 page and preview route rows, the import repository and services in the Engineer import rule, the `--chip-h` token, the harness's import service. None removes or edits a 14.01 line.

**The four files `f311b73a` took from `master`** (`customer-phone-editor.tsx`, `customer-details.ts`, `customer-master-migration.test.ts`, `customer-details-lib.test.ts`) are identical to `master` at the head. 14.02 had never changed three of them; they were only 14.01 draft copies.

**The registrations are back where they were.** `9aa2bf38` returns the import page and preview route lines to their natural order. Their hunks match the pre-update patch exactly. The interim commit `f311b73a` had, on purpose, the wrong counts (25 rows and 21 problems with the import page present). No CI ran on it or on `a59b1455`, and the head is right.

## 2. The P04 helper and the dropped refactor

**The old helper** (in `customer-details.ts` at `4432c7e8`): an address is tested with `HIDDEN_OR_CONTROL_BESIDES_LINE_BREAKS` (`/[^\P{Cc}\n\r]|\p{Cf}/u`), and every other field with `HIDDEN_OR_CONTROL` (`/[\p{Cc}\p{Cf}]/u`), both on the trimmed value.

**The new helper** is at `src/lib/masters/customer-import-checks.ts:34-37`. It runs `HIDDEN_OR_CONTROL` on the trimmed value, after `.replace(/[\r\n]/g, '')` for an address.

**For any one character, the two give the same answer.** `[^\P{Cc}\n\r]` is "a control character other than `\n` and `\r`". Removing `\r` and `\n` and then asking for any control or format character asks the same thing. Neither regex has `g` or `y`, so `.test` keeps no state between calls. My comparison over every code point found 0 differences, which matches the developer's report.

**For whole strings, they are not the same (SQR-583-78).** Removing a character can join its two neighbours.

- With the `u` flag, a high surrogate followed by a low surrogate is read as one code point.
- So `"\uDB40\n\uDC01"` is three units to the old rule: a lone surrogate, a line break and a lone surrogate. None of them is a control or format character other than the line break, so the old rule says no.
- With the line break removed, the new rule sees U+E0001 LANGUAGE TAG, which is `Cf`, and says yes.
- The same happens with the tag characters U+E0020 to U+E007F, U+1D173 to U+1D17A, U+110BD and others. I checked two of them.

**The input can be made.** ExcelJS turns `_xHHHH_` escapes in cell text into `String.fromCharCode` (`node_modules/exceljs/lib/xlsx/xform/strings/text-xform.js:22`), so a hand-made workbook can put lone surrogates either side of a line break.

**The effect is small and in the safe direction.** The import marks that row P04 and refuses it, while the customer form and the route accept the same address. Nothing is written that should not be. But BR-092 says one set of rules, and the comment at `:30-33` says the two rules are "the same set". The fix is one character (SQR-583-78).

**The dropped refactor.** At `4432c7e8`, 14.02's `customerDetailProblem` called the helper and then picked the message. `master`'s version tests the two regexes inline. Both return `tooLongMessage` first, then `ADDRESS_CONTROL_MESSAGE` or `controlCharacterMessage(...)` on the same condition, and `null` otherwise. The helper's second `trim()` changes nothing. **No behaviour changes.**

**Callers.** Nothing else used the exported helper. At the head, `hasHiddenOrControlCharacter` exists only as the private constant in `customer-import-checks.ts` (`:34`, used at `:121`). No test imported it.

**Tests.** `tests/unit/customer-import-checks.test.ts:87-100` is unchanged. It covers P04 in five columns, and a line break that is allowed in an Address but not in State. The golden plan's row 14 pins P04 on the Code.

## 3. The 2026-12-15 commits and `9aa2bf38`

### The walker (`703e1526`): SQR-583-73 and 74 closed

- **SQR-583-73 is closed.**
  - `tests/support/client-import-graph.ts` now follows side-effect imports (`SIDE_EFFECT_IMPORT`, `:13`).
  - It strips `.js` and `.jsx` and accepts `.ts` and `.tsx` (`resolveLocalSpecifier`, `:23-28`).
  - It resolves a directory to its index file.
  - It **throws** on a `.` or `@/` specifier it cannot resolve (`:55`), so such an import can no longer be filed as a package.
  - `tests/unit/client-import-graph.test.ts` proves each case on a graph held in memory. That includes the four throw cases and a package side-effect import (`server-only`).
- **SQR-583-74 is closed.** `customer-import-client-graph.test.ts` imports `valueImportClosure`, and its own copy is gone. `git grep "const IMPORT = /"` finds one line (`client-import-graph.ts:12`). Both of that test's assertions are unchanged, so the import page's guard got the fix as well.
- **SQR-583-76 (Info) is partly answered.** Side-effect imports are now followed. Lazy chunks, the `error.tsx` start files and package subpath matching are as before.

### The comments (`fa14575a`, `529bec2e`): SQR-583-69 (a) and 75 closed

- `src/server/services/customer-import-token.ts:16` now lists `intents`.
- `:46` reads "The database's `now()` at the preview (the hand paths write the application's clock; ADR-023 12.2.6)". That is word for word the text ADR-023 12.3.2 prescribes.
- The planner's header (`customer-import-planner.ts:8`) no longer says "one clock".
- DL-769: the four shared token files are still byte-identical with 14.03 at `d8982f7c`.
- SQR-583-69 (b) (`actorId: 'actor-1'`) is unchanged and stays Info.

### The goldens (`cd0bc60a`, `67a5d54c`): SQR-583-67 and 72 closed

- **Planner golden.** It gains rows 12 to 20:
  - one row each for P02, P03, P04, P08 (a name over 100 characters and 11 numbers), P10 and W01 with W04;
  - an update with a replaced value, a new number and a new order (`EXSEAL`);
  - P06 on a restore with `restoring: true`.

  A new test asserts that the fixed file shows every problem and warning code at least once (P11 is the confirm's and is left out). A new code can no longer go unpinned.
- **Reader golden.** It adds three parts:
  - an `error` cell, an unsafe number (`2 ** 60`) and a formula with a number result;
  - a second workbook with the Short Name heading, shuffled columns, an ignored column and a blank row, with `howRead` in the digest;
  - `readCellValue` cases for `other`, a shared formula with and without a result, and a number that is not finite.

  Every item in delta 8's list is now there.
- **The v2 digests changed with the version unchanged** (plan `b85416d1…` to `c4d6ae52…`, reader `e962b61d…` to `b02c9f30…`).
  - Under ADR-023 12.2.2 as ruled for SQR-583-72 (DL-787), review is the control, so I read this against the base branch.
  - `origin/master` holds no golden file and no `CUSTOMER_IMPORT_PREVIEW_VERSION`, so v2 has never been released, and editing its digest before the release is allowed.
  - **From this merge on, v2 is released.** A later change to either digest needs a new version.
  - The email domain also changed from `example.invalid` to `example.test` in the reader's data. That is invented data either way.
- **SQR-583-72 is closed.** `golden-digests.ts:8` now says plainly that editing a version's expectation and its digest together is caught by no test. ADR-023 12.2.2 records review as the control, with the CI check as #1117 after G8 (DL-787).

### The test-only commits (`9b43dd1f`, `4432c7e8`)

- **`9b43dd1f`.** The held-refresh route in `customers.spec.ts` uses `isPostSaveRefresh`. That file is now `master`'s (14.01 took it).
- **`4432c7e8` (DEF-214).**
  - `pressPreview` presses again once on a 503, after the named `Retry-After`, capped at 15 s. This is what the screen tells a person to do. Any other answer, and a second 503, is left for the test's own assertions, so no assertion is loosened.
  - The print-only listener writes the path, status, `Retry-After`, timing and test title. It writes no body, file name or customer value.
  - DL-797 closed DEF-214 on this commit's run.
- I found no `.skip`, `.only` or `fixme` anywhere in the delta.

### `9aa2bf38`

- The Import link, `ROWS = 26`, the budget's import stub page and 22 route problems are back.
- `min-w-64` was removed from `customer-import-file-help.tsx:40`.
  - The theme sets `--spacing-*: initial` (`globals.css:209`) and defines only `0`, `px` and `s-1` to `s-7`, so `min-w-64` produced no CSS. Removing it changes nothing on screen.
  - The guard that rejects it is Stage 6's `spacing-scale-classes.test.ts`, and Stage 6 is green on the head.
  - Whether the "What it holds" column needed a minimum width is a UX question (SQR-583-82).

## 4. Security and confidentiality

- **Admin only.** These lines are unchanged in 14.02's patch: the route manifest rows (`ADMIN_ONLY` for the page and the preview route), `spec-access.ts`, `role-matrix.test.ts` (with a stale-session redirect for the page) and `route-calls.ts`. The preview's 422 call in the role matrix needs no workbook.
- **Upload limits, zip checks, the read thread.** `upload.ts`, `with-route.ts`, `thread-runner.ts`, `composition.ts`, `inflate-within-budget.ts`, the strict zip check and `read-customer-workbook.ts` have exactly the patch delta 8 read. Since `92c7de1c`, `master` changed none of them.
- **Token.** The only change is the two comments. HMAC, HKDF label, claims, `v` and `intents` are unchanged, and the token is byte-identical with 14.03 (DL-769).
- **NFR-002.** `engineer-import-rule.test.ts` still lists the import repository and the three services as off-limits to every Engineer view.
  - `master`'s `src/lib/estimate/cost-working.ts` change (UX "Not available" wording) is not on a CR-04 path.
  - No cost-details file or canary changed in 14.02's patch.
- **Critical paths on `master` (DL-747 (5) (d)).** Since `92c7de1c`, `master` changed none of these:
  - sign-in, the step-up check or lockout;
  - roles and authorisation;
  - the audit writer;
  - the Excel reader or writer;
  - the upload limits.

  14.01's customer model, queries and `audit-events.ts` reached `master` with #1101. Their difference from the 14.01 draft that 14.02 was built on (`e4f8d756`) is a migration name in a comment and in `customer-details.ts:139`. CR-03 has not merged, so there is no snapshot cross-test to do.
- **Data.** Only invented values. I saw no secret and no `.env` path. Stage 2 (secret scan, full history) passed on `9aa2bf38`.

## 5. PR body and CI (read with `gh`, read only)

**The PR body.** Delta 8's "Open work" text is now replaced: "the planner no longer returns 501, the deliberate red guard spec is gone, and `Stages 1 to 11` must be green". **SQR-583-68 is closed.**

What is still missing or stale (SQR-583-79):

- The update from `master` is not recorded: `f311b73a`, `a59b1455` and `9aa2bf38`. Also missing are the facts that the migration is master's `20261222120000` with no 14.02 migration, that the P04 helper moved, that the refactor was dropped, and that `min-w-64` was removed.
- The 2026-12-15 commits are listed only in part: `cd0bc60a` appears, but `703e1526`, `fa14575a`, `529bec2e`, `67a5d54c`, `9b43dd1f` and `4432c7e8` do not.
- The developer's local checks for the update are not recorded: tsc, eslint, 37 unit files and 2,849 tests, and `js-budget.test.ts`.
- Stale text:
  - line 1: "Draft, do-not-merge until after G8";
  - the banner: "This branch contains 14.01 … the diff against master shows both stories until #1101 merges";
  - the checklist: "the planner, row checks and preview tabs are open";
  - the two Gates boxes are unticked;
  - "Open findings are in … delta-8.md".

**CI on `9aa2bf38`.**

- Run 51147854184 (CI) was in progress, as in the header table: Stages 1 to 10 green, Stage 11 running, E2E in progress.
- Nightly 51147854046 was in progress. Its "Sweep, keyboard flows and browsers" and "Warm the Playwright cache" jobs had passed, and "CI feedback time" had failed. That failure is the accepted non-required red (DL-762 (b)).
- This report's verdict depends on run 51147854184 going fully green, including Stage 11, changed-code coverage at or above 80 %, Stage 11b, all five E2E shards and the required "Stages 1 to 11".

## 6. Findings

### SQR-583-78 · Minor (new) — the P04 address rule can join a split surrogate pair, so the import refuses an address the form accepts

- **Where:** `src/lib/masters/customer-import-checks.ts:36` (`stored.replace(/[\r\n]/g, '')`), and the comment at `:30-33` ("the same set as the address rule of `customerDetailProblem`").
- **Issue:** section 2. Removing the line breaks joins a lone high surrogate and a lone low surrogate into one code point. If that code point is a supplementary format character (U+E0001, U+E0020 to U+E007F, U+1D173 to U+1D17A and others), `HIDDEN_OR_CONTROL` matches it. The old rule does not, and neither does the form's `customerDetailProblem`.
- **Impact:** an Admin who imports a hand-made workbook with `_xDB40_` + line break + `_xDC01_` in an Address sees that row refused as P04, while the form would accept the same text. This breaks BR-092's one set of rules on input no real file holds. It is the safe direction: nothing wrong is written, and no customer value is disclosed.
- **Fix (either):**
  - Replace the line breaks with a character that is neither a control nor a format character and that pairs with nothing. This is exactly equivalent for every string:

    ```ts
    return HIDDEN_OR_CONTROL.test(field === 'address' ? stored.replace(/[\r\n]/g, ' ') : stored);
    ```

  - Or, now that 14.01 is on `master`, export `HIDDEN_OR_CONTROL_BESIDES_LINE_BREAKS` from `customer-details.ts` and use it, so both paths run the same regex.

  Either way, correct the comment.
- **Test that would catch it:** in `customer-import-checks.test.ts`, a parity case. `checkImportRow(row({ ...GOOD, address: '\uDB40\n\uDC01' })).reasons` must equal `[]`, the same answer as `customerDetailProblem('address', '\uDB40\n\uDC01') === null`. Better, run one `it.each` of address strings through both and assert they agree. Today the case fails; with the fix it passes.
- **Merge condition?** No. It is Minor and in the safe direction. Fix it on this branch before the squash if a commit is made anyway, or in 14.03's fix-up (which has to touch this file, section 7). Record which in the Dev Record.

### SQR-583-79 · Minor (new) — the Dev Record does not record the update from `master` and still carries the pre-G8 draft text

- **Where:** the body of #1106 (section 5).
- **Impact:** in `jira+github` mode the PR body is the Dev Record (CLAUDE.md §7.1), and the squash keeps none of the branch history. A later reader would not learn three things:
  - the migration was replaced by master's and 14.02 adds none;
  - the P04 rule moved onto `HIDDEN_OR_CONTROL`;
  - 22 lines of 14.01 files were taken from `master` on purpose.

  The "do-not-merge" line and the "both stories in the diff" banner are now false.
- **Fix (a body edit; no new head, no CI run):**
  - Add a short "Update from master after 14.01 (DL-940 (3))" item:
    - `f311b73a`: the migration taken from `master` byte for byte (`20261222120000`, no 14.02 migration); the four 14.01 files taken from `master`; P04 moved to `customer-import-checks.ts` on `HIDDEN_OR_CONTROL`; the `customerDetailProblem` refactor dropped with no change in behaviour;
    - `a59b1455`: update-branch, no conflict;
    - `9aa2bf38`: the Import link, `ROWS = 26` and the registration order restored, and `min-w-64` removed because it drew nothing;
    - the local checks: tsc, eslint, 37 unit files and 2,849 tests, `js-budget.test.ts`.
  - List the 2026-12-15 commits with their findings (`703e1526` 73 and 74; `fa14575a` and `529bec2e` 69 (a) and 75; `cd0bc60a` 67; `67a5d54c` 72; `9b43dd1f` SQR-585-20; `4432c7e8` DEF-214).
  - Update or delete the stale lines listed in section 5. Tick the review box, with links to the combined reviews and to this delta.
  - Point "Open findings" at `delta-9.md`.
  - Add run 51147854184 once it is green.
  - Note how SQR-583-78 is handled.

### SQR-583-80 · Info (new) — the harness comment says the import service has no planner

- **Where:** `tests/support/session-harness.ts:181`: "… with no planner (`getCustomerImportService` in the composition mock): a call that reaches the planner is a 501." The code below it (`:424-431`) passes the real `createPreviewPlanner` over an empty portal.
- **Fix:** "… with the real planner over a portal that holds no customer". It is a comment only. It dates from the planner work and is unchanged in this delta, so it is noted here, not counted against the delta.

### SQR-583-81 · Info (new) — the JS-budget entry-point test's per-route list leaves out the import page

- **Where:** `tests/integration/js-budget.test.ts:255`. The loop asserts `| <route> | pass |` for 25 routes, and `/masters/customers/import` is not among them. The import stub page is at `:68`, and the count `ROWS = 26` at `:38`.
- **Impact:** small. The count still catches a lost row, but not which row. The real budget for the import page is Stage 11b, on the built app.
- **Fix:** add `'/masters/customers/import'` to the list beside `/masters/customers/[id]`.

### SQR-583-82 · Info (new) — whether the file-layout table's "What it holds" column needs a minimum width

- **Where:** `customer-import-file-help.tsx:40`. `min-w-64` was meant as a 256 px floor, but it never drew. The column has always been as wide as the table's layout gives it.
- **For:** the ux-expert's running-build check against SCR-28 at 360 px (release plan step 4a, after G8; DL-762 (e)), together with SQR-583-70. If the mock-up wants a floor, it needs a named token (`min-w-(--…)`), as `globals.css` does for the other sizes.

### SQR-583-83 · Info (new) — praise

- `f311b73a` makes the update a mechanical one. It takes the migration and the 14.01 files byte for byte, and it moves 14.02's own lines out of the way instead of resolving them by hand. As a result the remerge-diff is empty and every 14.01 line on the head is `master`'s.
- The interim lines are restored in a separate commit with a clear message. `9aa2bf38` is easy to read on its own.
- The walker now fails loudly. It proves each blind spot on an invented graph, so the three first-load guards rest on a tested walker.
- The planner golden has a coverage test over every problem and warning code, so a new code can no longer go unpinned without a failing test.

### Carried

| ID | Severity | Status at `9aa2bf38` |
|---|---|---|
| SQR-583-67 | Minor | **Closed** (`cd0bc60a`; section 3) |
| SQR-583-68 | Minor | **Closed** (body "Open work" rewritten). The new body gaps are SQR-583-79 |
| SQR-583-69 (a) | Info | **Closed** (`fa14575a`) |
| SQR-583-69 (b) | Info | Open, unchanged (`actor-1` in `customer-import-token.test.ts:25, 46`; ample margin) |
| SQR-583-70 | Info | Open: `customer-import-preview-view.tsx:416` `first:pt-0`, for the ux-expert's running-build check |
| SQR-583-72 | Minor | **Closed** (`67a5d54c`; ADR-023 12.2.2, DL-787, CI check #1117 after G8) |
| SQR-583-73, 74 | Minor | **Closed** (`703e1526`) |
| SQR-583-75 | Info | **Closed** (`fa14575a`, `529bec2e`) |
| SQR-583-76 | Info | Open, narrowed: side-effect imports are now followed; lazy chunks, `error.tsx` and package subpaths are unchanged |
| SQR-583-77 | Info | Praise, no action |

## 7. What is needed before merge

1. **Run 51147854184 fully green on `9aa2bf38`.** That means Stage 11 (integration, including the migration test under its new folder name), changed-code coverage at or above 80 %, Stage 11b, all five E2E shards and the required "Stages 1 to 11". "CI feedback time" is the accepted non-required red (DL-762 (b)); no other red is accepted. If the run is red, or the head changes, the new head needs a new delta read. If another migration reaches `master` first, the rule of DL-746 (3) applies to the owner of that migration. 14.02 carries none.
2. **SQR-583-79:** the body edit, in the same edit that adds the green run.
3. **Draft and label:** the PR is still draft with `do-not-merge`. G8 is GO (DL-939), so DL-734's reason for both has ended. Clearing them is the orchestrator's step at merge, not a code change.
4. **Update-branch again, if `master` moves before the squash.** Use GitHub's update-branch only (DL-940 (3)). If it brings only docs or non-CR-04 code and no conflict, a mechanical read is enough, as for #1101 (DL-943 (3) (c)). A conflict, a migration or a change to a CR-04 critical path needs a delta review.

SQR-583-78 is not a merge condition (section 6).

**The stacked branches.** 14.03 (#1112, `d8982f7c`) and 14.04 (#1110, `d98358d4`) both still carry the 14.01 draft (`e4f8d756`) and the draft migration `20261213100000_customer_master_details`. After this merge, each needs the same treatment: a fix-up before update-branch that takes master's migration and 14.01 files byte for byte and puts 14.02's P04 helper and its v2 golden digests in place unchanged, then its own delta review at merge (DL-747 (5), DL-940 (2) (c)). 14.04 still has `CUSTOMER_IMPORT_PREVIEW_VERSION = 1` in `customer-import-preview.ts`. After this merge, `master` has it as `2` in `customer-import-limits.ts`.

## Issues for other roles

- **developer (14.02):**
  - SQR-583-79 (body edit);
  - SQR-583-78 (one character plus a parity test, here or in 14.03's fix-up; say which);
  - SQR-583-80 and 81 if a commit is made anyway.
- **developer (14.03, 14.04):** the fix-up of section 7 before update-branch. Do not edit the v2 golden digests once 14.02 is on `master`. A rule change needs v3 (ADR-023 12.2.2).
- **orchestrator:** squash only after item 1 of section 7 and the SQR-583-79 body edit. Clear the draft state and `do-not-merge` at merge. Post this verdict on the PR and on AQP-583. This review made no Jira or GitHub write.
- **ux-expert:** SQR-583-82 with SQR-583-70, in the running-build check after G8.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-9.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only:
  - `gh pr view 1106` (body, head, draft, labels, merge state), `gh pr view 1112` and `gh pr view 1110` (base, head, draft)
  - `gh run list --commit 9aa2bf38`; `gh run view 51147854184` (CI, in progress, jobs and steps); `gh run view 51147854046` (Nightly, in progress)
  - `gh pr checks 1106`
- Open questions: none
- Risks raised: none
- Recommended next agent: developer (14.02), for the SQR-583-79 body edit once run 51147854184 is green; then the orchestrator, for the squash
- Verdict: **APPROVE WITH COMMENTS**, on the condition that run 51147854184 goes fully green.
  - New: Minor 2 (SQR-583-78, 79), Info 4 (SQR-583-80 to 83).
  - Closed: SQR-583-67, 68, 72, 73, 74 (Minor); 69 (a), 75 (Info).
  - Open: Blocker 0, Critical 0, Major 0, Minor 2 (78, 79), Info 7 (69 (b), 70, 76, 80, 81, 82, 83).
