# Review Report — AQP-584 (STORY-14.03 "Customer import, password, confirm and result") — Delta review 4, at the merge head

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality delta review at merge under DL-747 (5) and DL-940 (2) (c), following `delta-3.md` |
| Review round | Delta 4, at merge |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1112 (head `7b0af50771e4feb144ae849250d03d31d5062600`; still draft, label `do-not-merge`; mergeable, merge state BLOCKED while checks run) |
| Last reviewed head | `delta-3.md` read the old branch up to `770b44c7`. The old branch then got two more commits, read here: `d07c6958` (E2E: `pressPreview` and the DEF-214 print-only listener) and `d8982f7c` (a two-line comment on the tripwire's `toRestore` leg, SQR-584-16). The old branch forked from 14.02 at `7f4c3805` |
| How the branch was brought up to date | No local merge (DL-940 (3)). **Step A** `c56c619a` (parent `d8982f7c`): every path shared with `master` made byte-identical to `master`, and only 14.03's 21 new files kept. **GitHub update-branch** `92925346` (parents `c56c619a`, `e5bee5ff`; same tree as `c56c619a`, so a clean merge). **Step B** `7b0af507` (parent `92925346`): 14.03's own changes put back on 14.02's final files. Its tree is the developer's combined tree `20c65b3b` plus one E2E title line |
| Base on `master` | `e5bee5ff` (14.02's squash, #1106; its tree `ce7d3094` is the tree of 14.02's last reviewed head `d38f60df`). `origin/master` is still `e5bee5ff`, so the PR is up to date |
| Reviewable unit | `git diff e5bee5ff 7b0af507`: **57 files, +5,781 / -84**. That is 21 new files and 36 changed ones. It is 14.03 alone on 14.02's final code |
| Migration | **None in this PR.** `git diff e5bee5ff 7b0af507 -- prisma` is empty. The one CR-04 migration is `master`'s `20261222120000_customer_master_details` (14.01, re-stamped under DL-746 (3)). The old branch carried it under its old name `20261213100000`, and only the name and the rollback comment's name differ |
| CI | **Run 51194217801 (CI, `pull_request`) on `7b0af507` was IN PROGRESS when read** (2026-12-22, 23:13Z and 23:19Z, read twice, no wait loop): "Stages 1 to 11b" and E2E shards 1 to 5 are running. Run 51192894914 on `92925346` failed in every job, and run 51192884142 on `c56c619a` was cancelled. Both are expected: those trees have 14.03's new files without its changes to shared files (section 1). The old head `d8982f7c` was green (run 49549694663). "CI feedback time" is the accepted non-required red (DL-762 (b)) |
| Earlier reports | `delta-1.md` (SQR-584-01 to 10), `delta-2.md` (11 to 14), `combined-security-quality.md` (15 to 24), `delta-3.md` (25 to 30). New findings start at **SQR-584-31** |
| Date | 2026-12-22 |
| **Verdict** | **APPROVE WITH COMMENTS**, on the condition that run 51194217801 goes fully green, apart from the accepted "CI feedback time" red. 0 Blocker, 0 Critical, 0 Major. Two new Minor findings: SQR-584-31 (the PR body) and SQR-584-32 (an E2E count that can go red when the pool is busy). One Minor finding on `master`'s code, to be fixed after this merge (SQR-584-33). SQR-584-16 is closed |

## Summary

- **This is a delta, not a full re-review (DL-747 (6)).** The 21 new files are **byte-identical** to the reviewed ones on `d8982f7c`. Every changed file except eight carries **the same patch** as on the old branch (same `git patch-id`). In those eight, the only differences are 14.02's final lines and the developer's choices listed below. Nothing in the step-up-first order, the lock, the single transaction, what the import can clear, overwrite or restore, or what the audit keeps has changed.
- **Nothing from 14.01 or 14.02's final code is reverted.** I checked this three ways (section 1):
  - Step A is byte-identical to `master` on every path `master` changed since the fork.
  - An in-memory three-way merge (`git merge-tree`, base `7f4c3805`, sides `d8982f7c` and `e5bee5ff`) differs from `7b0af507` only in the declared choices.
  - 14.02's P04 line `stored.replace(/[\r\n]/g, ' ')` (`customer-import-checks.ts:38`) and `HIDDEN_OR_CONTROL` (`customer-details.ts:29`, used at `customer-import-checks.ts:102, 108`) are present and the same as on `master`.
- **The "14.02 wins" choices weaken no test (section 2).** In all four files, 14.02's version is stricter than, or as strict as, the 14.03 line it replaced. The dropped "old version" assertion is covered by 14.02's version test, which checks `version - 1` and `version + 1`.
- **The critical paths are intact at the merge head (section 3).** These were re-read at `7b0af507`: password first, step-up and lockout, the binding to `intents`, the re-plan inside the lock, the three P11 paths, the all-or-nothing transaction, audit in the same transaction, and replay.
- **The 2,000-row preview test runs under Vitest's default 5 s test limit, although it asserts less than 30 s (section 5).** This is 14.02's code, now on `master`. CI has about twice the headroom it needs. A loaded machine does not, which explains the developer's first-run timeout. My recommendation is a one-line follow-up on `master`, not a change in this PR (SQR-584-33).

| Severity | New in this delta | Carried open |
|----------|-------------------|--------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 3 (SQR-584-31, 32; 33 on `master`, follow-up) | 0 (SQR-584-25 is folded into 31) |
| Info | 3 (SQR-584-34 to 36) | SQR-584-20, 22 to 24, 26 to 29 (all optional, none claimed) |

## Checks Run

| Check | Command (read only) | Result |
|-------|---------|--------|
| Commit graph | `git log -1 --format='%H %P tree %T'` for `7b0af507`, `92925346`, `c56c619a`, `e5bee5ff`, `5a9f32f1`, `7f4c3805`, `d8982f7c`, `d38f60df`; `git ls-remote` | It is as briefed. `92925346` has the same tree as `c56c619a`. The remote branch and `refs/pull/1112/head` are both `7b0af507` |
| Step B against the combined tree | `git diff 20c65b3b 7b0af507` | One line: the title of the preview test in `tests/e2e/customer-import.spec.ts:509` |
| Step A against `master` | `git diff --quiet c56c619a e5bee5ff -- <every path changed in 7f4c3805..e5bee5ff>`; `git diff --name-status e5bee5ff c56c619a` | Identical; the only difference is the 21 added (`A`) files |
| Reviewable unit | `git diff --stat` / `--name-status e5bee5ff 7b0af507` | 57 files, +5,781 / -84 (21 A, 36 M) |
| New files | `git diff --stat d8982f7c 7b0af507 -- <the 21 A files>` | Empty: byte-identical to the reviewed files |
| Patches of changed files | `git patch-id --stable` of each file's diff, `7f4c3805..d8982f7c` against `e5bee5ff..7b0af507` | 49 of 57 are the same. The 8 that differ are read line by line in sections 1 and 2 |
| Simulated merge | `git merge-tree --write-tree --merge-base=7f4c3805 d8982f7c e5bee5ff`, then `git diff <tree> 7b0af507` | Conflicts in 3 test files. Source files merge cleanly. The remaining differences from `7b0af507` are 6 files, all accounted for in section 1 |
| Ten files absorbed by 14.02 | `git diff d8982f7c e5bee5ff -- <file>` for the 10 files on the old list but not the new one | 8 are byte-identical to 14.03's old version. `customer-import-client.test.ts` and `customer-import-service.test.ts` differ (section 2) |
| `master` since the fork, critical paths | `git diff --stat 7f4c3805 e5bee5ff -- src prisma package*.json` | No change to `src/server/auth`, `src/server/http`, the audit writer, the repositories or the step-up service. The changes are 14.02's final token, limits, planner and checks; UI spacing (AQP-644, including `ui/dialog.tsx` `max-w-(--dialog-w)`); the migration re-stamp; the mysql2 pin (DL-942) |
| P04 and `HIDDEN_OR_CONTROL` | `git grep` at `7b0af507` and `e5bee5ff` | The same lines on both |
| Tests, build | Not run, as briefed (no build, tests or containers) | The developer reports, locally at the combined tree: tsc and eslint clean; 49 unit and security files, 3,488 tests; 6 integration files, 93 tests on a throwaway PostgreSQL, with one first-run timeout (section 5). **I did not verify this.** CI on `7b0af507` is the evidence that counts |
| CI | `gh run list --commit 7b0af507…`, `gh run view 51194217801`, `gh pr checks 1112`, read twice | In progress (see header). Timings read from earlier logs: run 51151234860 (14.02 head) and run 49549694663 (old 14.03 head) |
| PR body | `gh pr view 1112` | SQR-584-31 |

## 1. The update route: does `7b0af507` equal "14.03 on 14.02's final code"?

**Yes.** The three-way merge of the old 14.03 head with `master` (base `7f4c3805`) differs from `7b0af507` in six files, and in each one the difference is a declared choice:

| File | Difference from the plain three-way merge | Reading |
|---|---|---|
| `src/components/features/masters/customer-import-preview-view.tsx:748` | `basis-80` taken off the bar's text column | **Changes nothing on screen.** The theme replaces the spacing scale, so Tailwind generates no `basis-80` class, and `tests/unit/spacing-scale-classes.test.ts` (AQP-644, on `master`) refuses it in any `src` file. Keeping it would have turned that guard red. SQR-584-34 (Info) |
| `tests/e2e/customer-import.spec.ts:509-512` (conflict) | 14.03's title, which adds "and no password box in the page", with 14.02's `test.setTimeout(60_000)` and its measured reason in place of 14.03's `test.slow()` | Correct. The title matches the body: `getByLabel('Your password', { exact: true })` has a count of 0 at `:523`. 14.02's title said "no download or Import control", which is false once 14.03 adds Import. This is the title restored in Step B |
| `tests/e2e/customer-import.spec.ts:531-535` (conflict) | 14.02's `shown(empties, …)` lines in place of 14.03's `empties.getByText(…)` | Correct. `shown` is 14.02's final helper for the table and the cards. The assertions are the same, and only the locator scope differs |
| `tests/unit/customer-import-preview-view.test.ts:465-466` (conflict) | 14.02's `tableOf(markup)` counts in place of counts over the whole markup | Correct. Since 14.02's final change, the markup holds both the table and the cards, so a count over the whole markup would no longer be 2 |
| `tests/unit/customer-import-service.test.ts:51-74` (conflict) | 14.02's `ROWS` (a no-change row and a problem row) and `intents: 'np', v: 2`, in place of 14.03's one row and `intents: 'n'` | Stricter: two letters, one of them `p`, plus the version (section 2) |
| `tests/unit/customer-import-client.test.ts:278-281` | 14.03's extra "old version" assertion (`version: 1` → failed) dropped | Covered by 14.02's test at `:283`, which checks the current version, `version - 1` and `version + 1` (section 2) |
| `tests/unit/customer-import-preview-texts.test.ts` | The "out of date notice" `describe` sits in another place in the file | The content is identical (the same lines, sorted). Only the order changed |

The other six files the old 14.03 changed in common with 14.02 (`customer-import-client.ts`, `customer-import-preview.ts`, `customer-import-service.ts`, `customer-import-answer.test.ts`, `customer-import-preview-texts.ts`, `customer-import-log-canaries.test.ts`) all hold 14.03's remaining lines. In each, what differs from the old patch is exactly the lines 14.02 had already made the same (`CUSTOMER_IMPORT_PREVIEW_VERSION` = 2 in `customer-import-limits.ts:11`, `intents: intentsOf(plan.rows)` in `customer-import-service.ts:97`, ten token claims in `customer-import-answer.test.ts:182-183`). 14.03 still adds the confirm client, the P11 reason members `taken`, `was` and `now`, the shared `readImportWorkbook`, and their schema tests.

**Why the runs on `c56c619a` and `92925346` failed.** Those trees hold 14.03's new files, such as the route and the confirm service, but not 14.03's changes to shared files, such as `passwordFirstUpload` in `with-route.ts` and the audit category. A red there is the expected intermediate state. Neither commit is the head that merges.

## 2. Do the "14.02 wins" choices weaken a test?

**No.**

| File | 14.03's line (dropped) | 14.02's line (kept) | Stronger? |
|---|---|---|---|
| `customer-import-client.test.ts` | Version 2 is `ok`; `{ ...good, version: 1 }` is `failed` | `:283-290`: `CUSTOMER_IMPORT_PREVIEW_VERSION` (from the preview module) equals `LIMITS_VERSION`; the current version is `ok`; `version - 1` and `version + 1` are `failed` | Yes. It covers version 1 while the version is 2, and also covers a future version and the re-export |
| `customer-import-service.test.ts` | Planner with one `noChange` row; claims `intents: 'n'` | `:25-28` and `:73`: two rows (`n` and `p`); totals `rowsRead: 2, noChange: 1, problemRows: 1`; claims `intents: 'np', v: 2` | Yes. The `p` letter and the version are pinned too |
| `customer-import-preview-view.test.ts` | Counts over the whole markup | `:465-466`: the same counts inside `tableOf(markup)` | The same strength, with the right scope for 14.02's table-and-cards markup |
| `customer-import.spec.ts` | `test.slow()` (3 × 30 s) | `test.setTimeout(60_000)` with the measured times | This is a time limit, not an assertion. It is 14.02's measured choice (DL-229 (4)(b)) |

No assertion of the confirm, the password dialog or the result is in any of these four files. Those tests are all in the 21 new files, which are unchanged.

## 3. The critical paths at `7b0af507` (ADR-023 12.2, 12.3; DL-739, DL-740, DL-742)

All of these files are byte-identical to the reviewed files, or carry the same patch. Each point was re-read at the merge head.

| Property | Where at `7b0af507` | State |
|---|---|---|
| Admin only, refused before the body | `route-manifest.ts` row `/api/v1/customers/import/confirm`, `ADMIN_ONLY` | Intact |
| Password first, the shared step-up check, lockout | `with-route.ts` `passwordFirstOf`: `checkDeclaredBodyLength`, then `readLeadingTextPart(… 'password' …)`, then `verifyPassword`, which cancels the stream on refusal, then `readWhole` and `confirmFormOf(bytes, contentType, leading.value)`. The route's `verifyPassword` is `getStepUpService().verifyStepUp` (`route.ts:30`) | Intact. `master` changed nothing in `src/server/http` or the step-up service since the fork |
| Token, MAC, actor, hash, counts, `intents` length | `confirm-service.ts:243-251` | Intact. `v` is 2 from 14.02's final `customer-import-limits.ts:11` |
| Process Master lock first, then the re-plan inside the transaction | `:254-257` (`lockProcessMaster`), `:213-214` (`readAllForImport` with `since` = `previewedAt` minus the margin, then `planImport(…, kindsOfIntents(claims.intents))`) | Intact |
| Tripwire | `:218`. The new comment at `:216-217` states that the `toRestore` leg cannot be reached under rule 2 and stays as defence in depth | Intact. **SQR-584-16 is closed**: the finding offered "a comment saying the leg cannot be reached under rule 2", and this is that comment. It agrees with `planImport` (`plan.ts:272-275`): a restore is written only where the preview showed `r`, and `restored` counts those letters |
| P11 paths | `plan.ts:239-282` (unchanged by 14.02's final code; `planner.ts` changed one line, already the same as on the old branch) | Intact |
| All or nothing; budget | `transactions.run(…, { budget: IMPORT_TRANSACTION_BUDGET })`; `transaction.ts` `SET LOCAL statement_timeout` after a check that the value is a whole number | Intact |
| Audit in the same transaction | `:228-237` `audit.recordMany(tx, …)`; `categories.ts` `customer_import`; the `audit-database.test.ts` registry row | Intact |
| Replay | `:202-209` `findImportSummary(tx, { previewId, actorId, since: previewedAt })`, under the table lock | Intact |
| What `master` changed under the confirm | 14.02's final `hasHiddenOrControlCharacter` moved into `customer-import-checks.ts:36` (P04, SQR-583-78). The confirm reads through the same `readImportWorkbook` and `planImport`, so the confirm now applies 14.02's final P04 too (AC-3, "the same rules apply") | Correct, and nothing in 14.03 calls the removed export (`git grep`) |

## 4. AC conformance at the merge head

| AC | Code at `7b0af507` | Test | Status |
|---|---|---|---|
| AC-1 counts, 409 after the password | `confirm-service.ts:247` (`acknowledgedMatches`) | `customer-import-confirm-checks.test.ts` (unchanged) | Met |
| AC-2 password first, 422, lockout 429 | `with-route.ts` `passwordFirstOf`; `route.ts:30` | Route security test; `customer-import-confirm-lockout.test.ts` (unchanged) | Met |
| AC-3 token, hash, `v`, `intents` length, the same rules on the second read | `confirm-service.ts:243-252`; `readImportWorkbook` | Token, confirm-checks and confirm integration tests (unchanged); 14.02's version test (`client.test.ts:283`) | Met |
| AC-4 one transaction; 2,000 rows within 30 s; lock order; pooler | `:254-260`; `transaction.ts` | `customer-import-confirm-load.test.ts` (unchanged; 9.9 s for the file in CI on `d8982f7c`). The pooler clause rests on manual evidence (ruling C), and its CI job is #1118, open | Met. The pooler clause stays "manual evidence; #1118 after G8" |
| AC-5, AC-8, AC-10 (screen, result, E2E at three widths) | The dialog, the result view, the hook (unchanged) | Unit tests (unchanged); E2E block `customer-import.spec.ts:675-` | Met, if the E2E shards on run 51194217801 are green. See SQR-584-32 and SQR-584-35 |
| AC-6 three P11 outcomes, margin, tripwire | `plan.ts`; `confirm-service.ts:212-218` | Plan unit and confirm integration tests (unchanged) | Met |
| AC-7 one press, one result | `:202-209` | Confirm integration test (unchanged) | Met |
| AC-9 the before side taken from the verified token | `previewedOf(claims)` `:234, 238` | Assertion 4 of the 12.2.8 test (unchanged) | Met |

## 5. The 2,000-row preview test: a flake risk for CI?

- **The facts.** `tests/integration/masters/customer-import-reader.test.ts:141-157` (14.02, on `master`, not changed by this PR) seeds 2,000 customers, builds a workbook of 2,000 rows, previews it, and asserts `ms < 30_000`. Its comment says "a slow runner is not a false red below it" (`:155`). But the `it` passes no limit, and `vitest.config.ts` sets `hookTimeout: 120_000` and no `testTimeout`. So the effective limit is Vitest's **default of 5 s per test**, for the seed, the workbook build and the preview together. The 30 s assertion can never be the thing that fails.
- **CI headroom.** The preview alone took 2,283 ms on 14.02's last head (run 51151234860), and the whole file of 5 tests took 3,750 ms. On the old 14.03 head (run 49549694663), with the confirm-load file in the same Stage 11 run, the file took 3,660 ms. That is roughly 1.5 to 2 times headroom for the one test. Stage 11 runs with coverage and `retry: 0`.
- **Local.** The developer's first run timed out under load and went green on a rerun with `--maxWorkers=2`. That fits a 5 s limit on a busy machine.
- **Assessment.** The risk to CI is low but real. A slower runner, or more heavy integration files in parallel, can turn "Stages 1 to 11b" (a required check) red with "Test timed out in 5000ms", and that red would not be a regression. This PR makes the risk a little larger, because it adds more database-heavy files to the same stage: the 2,000-row `customer-import-confirm-load.test.ts` (9.9 s for the file in CI) and `customer-import-write.test.ts` (1.6 s).
- **Recommendation (not changed here, as briefed).** Give the test the same explicit limit as the confirm's load test: the third argument of `it`, for example `120_000`, as in `customer-import-confirm-load.test.ts:33` (`TEST_LIMIT_MILLISECONDS`). The `< 30_000` assertion then carries the contract, as its comment says. Do this in a small §9 follow-up PR on `master` after this merge, or with 14.04's #1114 commit. It is not a merge condition of #1112. If run 51194217801 goes red on exactly this timeout, a rerun of that job is the right response; it does not need a code change. SQR-584-33.

## 6. Findings

| ID | Severity | File:line | Issue | Impact | Suggested fix | Test that would catch it |
|---|---|---|---|---|---|---|
| SQR-584-31 | Minor | PR #1112 body (the Dev Record) | The body still describes the old stacked draft. The edits needed are listed in section 7. Parts (a) and (b) of SQR-584-25 are done: the file names are right and the plants table is in. Parts (c) (the stale blob) and (d) (`toRestore`) are folded in here | The PR body is the Dev Record (CLAUDE.md §7.1). As it stands, it tells the merger the PR must not merge, gives a base and commit range that no longer exist, and does not record how the update was done or what was dropped | Section 7 | — (records) |
| SQR-584-32 | Minor | `tests/e2e/customer-import.spec.ts:767-769`, `:780-783` | `previews` counts every request to the preview path. `pressPreview` (`:63-72`) presses a second time when the first answer is 503 `EXPORT_BUSY`, which is exactly the DEF-214 case it was written for. Then `expect(previews).toBe(1)` at `:783` is red, although the screen behaved correctly | A false red in an E2E shard (a required check) when the export pool is busy, which is the condition DEF-214 found in CI | Count only answered previews that are not busy: `page.on('response', (r) => { if (r.request().method() === 'POST' && new URL(r.url()).pathname === PREVIEW_PATH && r.status() !== 503) previews += 1; })`. Keep `toBe(0)` before the press and `toBe(1)` after it. Or keep the request count and assert `toBeGreaterThanOrEqual(1)` after the press. The `toBe(0)` check ("nothing is read until it is pressed") is the one that matters | Route the first preview POST to a 503 with `Retry-After: 1` in this test: the current count is red, the fixed one is green |
| SQR-584-33 | Minor (`master`, 14.02's code; follow-up, **not a merge condition**) | `tests/integration/masters/customer-import-reader.test.ts:141` | The 2,000-row preview test runs under Vitest's default 5 s per-test limit, while it asserts `< 30_000` (`:156`) and says a slow runner is not a false red below 30 s | A required-check red on a slow or busy runner that is not a regression. It was seen locally (section 5) | `it('…', async () => { … }, 120_000)`, the same as `customer-import-confirm-load.test.ts:33` | Run the file with `--maxWorkers=1` while another 2,000-row file runs; the timeout no longer fires below 30 s |
| SQR-584-34 | Info | `src/components/features/masters/customer-import-preview-view.tsx:748` | `basis-80` was removed because the theme generates no such class (`spacing-scale-classes.test.ts`). The bar's text column has never had a flex basis on screen, so nothing visible changes | None now. If the mock-up wants the column to wrap below a set width, that needs a token or a bracketed value | For ux-expert: confirm the action bar at 360, 768 and 1366 px in the CI screenshots of run 51194217801. If a basis is wanted, use `basis-[20rem]` or a token | — |
| SQR-584-35 | Info | `src/components/ui/dialog.tsx` (`master`, AQP-644) | `master` changed the dialog's `max-w-120`, which drew nothing, to `max-w-(--dialog-w)`. The confirm's password dialog is therefore narrower on wide screens than it was on the old branch | It cannot break behaviour. The layout is checked by 14.03's E2E at three widths and by axe in CI | None. Read the E2E result of run 51194217801 | E2E shards |
| SQR-584-36 | Info (praise) | The update route | The two-step route without a local merge is sound and was verified mechanically. Step A is byte-identical to `master` on every shared path, the update-branch merge is clean, and Step B equals the declared combined tree plus one title line. Every line 14.03 gave up is named, and each one was either replaced by an equal or stronger line from 14.02 or drew nothing | — | — | — |
| SQR-584-16 | — | `confirm-service.ts:216-217` | The `toRestore` leg | — | — | **Closed** by `d8982f7c` (the comment the finding offered) |

**Carried Info, all optional and not claimed:** SQR-584-20, SQR-584-22 to 24, SQR-584-26 to 29. None of them is touched by this delta.

## 7. PR body (Dev Record) edits needed before the merge (SQR-584-31)

1. **The opening line.** Replace "**DRAFT, do not merge.** CR-04 does not merge to master before G8 (DL-734). 14.02, 14.03 and 14.04 are one release unit (DL-735)." with: CR-04 merges **one story at a time** (DL-940). 14.01 (#1101) and 14.02 (#1106) are on `master`. This PR merges on fully green CI with this delta review (DL-747). **No deployment (H1) until 14.02, 14.03, 14.04 and the #1114 commit are all on `master`.** (Taking the PR out of draft and removing the `do-not-merge` label are the orchestrator's actions, not body edits.)
2. **The "Stacked on 14.02" paragraph.** Replace it with the update record:
   - the base is `master` `e5bee5ff`;
   - Step A `c56c619a`, GitHub update-branch `92925346` (clean), Step B `7b0af507`;
   - the reviewable unit is `git diff e5bee5ff 7b0af507`: 57 files, +5,781 / -84, of which 21 are new files;
   - the runs on `c56c619a` (cancelled) and `92925346` (red) are the expected intermediate state.

   Remove "the 14.03 commits are `b8758810..2cb6d77c` (29 commits)", "14.02's current tip is `67a5d54c`", the list of byte-identical blobs, and "expect conflicts only in…". The token, limits, planner and token-test files are now `master`'s and are not in this diff.
3. **A "Choices in the update" list.**
   - `basis-80` was removed from `customer-import-preview-view.tsx`: it drew nothing under the spacing guard (AQP-644).
   - 14.02's lines won in `customer-import-client.test.ts`, `customer-import-service.test.ts`, `customer-import-preview-view.test.ts` and `customer-import.spec.ts`.
   - The extra "old version" assertion was dropped, because 14.02's version test covers it.
   - 11 of 14.03's added lines are gone (10 replaced by 14.02's versions, plus `basis-80`), and the spec title was restored in Step B.
4. **The release-unit open item.** Rewrite it under DL-940: one at a time; the #1114 condition now applies to deployment, not to merge.
5. **A migration line.** "No migration in this PR. The CR-04 migration is `master`'s `20261222120000_customer_master_details`."
6. **The "Shared files" paragraph.** `tests/e2e/customers.spec.ts` is `master`'s blob `3264d9d8` (also on 14.04's head `d98358d4`) and is not in this diff. Remove "blob `7d411628` … at `788c3366`".
7. **The combined-review response table.** Add:
   - SQR-584-16 `toRestore` leg: comment `d8982f7c`, defence in depth, closed;
   - DEF-214: `d07c6958` (`pressPreview` and the print-only listener), now `master`'s identical helper from 14.02;
   - SQR-584-22 to 24 and 26 to 29: not done, optional.
8. **Checks at the merge head.**
   - The local results at the combined tree: tsc and eslint clean; 49 unit and security files, 3,488 tests; 6 integration files, 93 tests on a throwaway PostgreSQL; the one first-run timeout of 14.02's 2,000-row preview test and the green rerun with `--maxWorkers=2`.
   - CI run 51194217801 on `7b0af507`, with its result once it is known.
   - The first-load JS of `/masters/customers/import` from that run, in place of the `297fd9ba` figure.
9. **A section for this delta review.** Add "Delta review 4 response (at `7b0af507`)" with SQR-584-31 to 33, as the earlier rounds have.

## Issues for other roles

- **developer (14.03):**
  - SQR-584-31: the PR body (section 7).
  - SQR-584-32: a cheap fix, best made before the merge if the E2E shards are being touched anyway. It is Minor and does not block.
- **developer (owner of 14.02's code on `master`), or the 14.04 #1114 commit:** SQR-584-33, the one-line test limit, after this merge.
- **ux-expert:** SQR-584-34 and SQR-584-35. Check the action bar and the password dialog in the CI E2E screenshots of run 51194217801. Do not use a local browser.
- **orchestrator:**
  - Merge only when run 51194217801 is fully green (apart from "CI feedback time", DL-762 (b)) and the body is updated.
  - If "Stages 1 to 11b" is red only on `customer-import-reader.test.ts` "Test timed out in 5000ms", that is SQR-584-33 and not this PR. Ask master before rerunning.
  - Keep #1118 and #1114 open as recorded.
- **master:** nothing here at Blocker, Critical or Major. AC-4's pooler clause stays "manual evidence; #1118 after G8".

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-584/delta-4.md` (committed on `docs/AQP-1-records-u`, not pushed)
- Jira / GitHub updates: none (no writes, as briefed). Read only: `gh pr view 1112`, `gh pr checks 1112`, `gh run list` / `gh run view` for 51194217801, 51192894914, 51192884142, 49549694663, 51151234860 and 51151234808, and `gh issue view 1114` and `1118`
- Open questions: none
- Risks raised: none new. SQR-584-33 is a CI flake risk on `master`'s code, recommended as a follow-up
- Recommended next agent: developer (14.03) for the PR body (SQR-584-31) and optionally SQR-584-32; then the orchestrator to merge on a fully green run 51194217801
- Verdict: **APPROVE WITH COMMENTS**. Blocker 0, Critical 0, Major 0, Minor 3 (SQR-584-31, 32; 33 is on `master`, as a follow-up), Info 3 (SQR-584-34 to 36). Closed: SQR-584-16 (and SQR-584-25, folded into 31)
