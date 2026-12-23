# Review Report — AQP-585 (STORY-14.04 "Download of the current customer list") — Delta review 3, at the merge head

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality delta review at merge under DL-747 (5) and DL-940, following `delta-2.md` and on the model of `docs/06-reviews/AQP-584/delta-4.md` |
| Review round | Delta 3, at merge. It also covers the #1114 commit (SQR-585-03) and two AQP-584 follow-ups carried on this branch (SQR-584-32, SQR-584-33) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1110 (head `5002a9f1a003f851f01ba00dc2bf122983dd16af`; still draft, labels `ai-delivery`, `do-not-merge`; mergeable, merge state BLOCKED while checks run) |
| Last reviewed head | `delta-2.md` read the old branch up to `f8aaf306`. The old branch then got two more commits, read here: `99762422` (SQR-585-20, `customers.spec.ts`) and `d98358d4` (DEF-214, the `pressPreview` helper and the print-only listener). The old branch forked from 14.02 at `f192030d` (32 commits, no merge commit) |
| How the branch was brought up to date | No local merge (DL-940). **Step A** `039c3730` (parent `d98358d4`): every path shared with `master` made byte-identical to `master`; only 14.04's 32 new files added. **GitHub update-branch** `a2073236` (parents `039c3730`, `fb3d4c33`; same tree `c136f625` as Step A, so a clean merge). **Step B** is four commits with the developer's trees: `560778ce` (tree `180ba53b` = "R", 14.04's own change on 14.03's final tree), `1634bc3b` (#1114), `f6c09e91` (SQR-584-32), `5002a9f1` (SQR-584-33) |
| Base on `master` | `fb3d4c33` (14.03's squash, #1112). Its tree `a9a9d421` is the tree of 14.03's last reviewed head `7b0af507`. `origin/master` is still `fb3d4c33`, so the PR is up to date |
| Reviewable unit | `git diff fb3d4c33 5002a9f1`: **64 files, +3,420 / -49**. That is 31 new files and 33 changed ones |
| Migration | **None in this PR.** `git diff fb3d4c33 5002a9f1 -- prisma` is empty. The one CR-04 migration is `master`'s `20261222120000_customer_master_details` (14.01). The old 14.04 branch had none of its own either |
| CI | **Run 51216830169 (CI, `pull_request`) on `5002a9f1` was IN PROGRESS when read** (2026-12-23, 01:23Z and 01:25Z, read twice, no wait loop): "Stages 1 to 11b" and E2E shards 1 to 5 are running. Runs 51216686159 (`039c3730`) and 51216700887 (`a2073236`) were cancelled; Nightly 51216686236 and Windows package 51216686348 on `039c3730` failed. All four are on intermediate trees that hold 14.04's new files without its changes to shared files, so a red there is expected. The old head `d98358d4` was green (CI 49549708109). No Nightly or Windows package run exists on `5002a9f1`. `gh pr checks --required` reports no required checks for the branch. "CI feedback time" is the accepted non-required red (DL-762 (b)) |
| Design of record | Jira AQP-585 AC-1 to AC-9 (read 2026-12-23, AC-8 (a) to (j)); ux-spec 0.11.18 part 1 "Lifetime"; ADR-023 12.2.6 and 12.3.1; issue #1114 and its comments |
| Earlier reports | `combined-security-quality.md` (SQR-585-01 to 14), `delta-1.md` (15 to 19), `delta-2.md` (20, 21). New findings start at **SQR-585-22** |
| Date | 2026-12-23 |
| **Verdict** | **APPROVE WITH COMMENTS**, on the condition that run 51216830169 goes fully green, apart from the accepted "CI feedback time" red. 0 Blocker, 0 Critical, 0 Major. Four new Minor findings (SQR-585-22 to 25). **SQR-585-03 (Critical, DEFERRED) is closed** in code and tests; item 3 of #1114 is this review plus the green run. SQR-585-20, SQR-584-32 and SQR-584-33 are closed |

## Summary

- **This is a delta, not a full re-review (DL-747 (6)).** The download's Admin-only and active-only rules did not change. The 31 new files are byte-identical to the reviewed files on `d98358d4`, except four test files, which are read in sections 2 and 4. Of the 33 changed files, 23 carry exactly the added and removed lines of the old 14.04 patch. The other 10 differ only in union lines, in 14.03's shapes, or in the #1114 and SQR-584 commits.
- **Nothing from 14.01 to 14.03's final code is reverted (section 1).**
  - Step A equals `master` plus the 32 old new files, and nothing else.
  - An in-memory three-way merge (base `f192030d`, sides `d98358d4` and `fb3d4c33`) conflicts in 20 files. Step B resolves every one of them as the union of both sides, apart from the declared choices.
  - Files the old branch changed but that are now `master`'s own: `customers.spec.ts` is `master`'s blob `3264d9d8`, which is also the old head's blob, so SQR-585-20 is in it. `customer-import-client-graph.test.ts` is `master`'s.
  - 14.02's P04 line and `HIDDEN_OR_CONTROL` are untouched: `customer-import-checks.ts` and `customer-details.ts` are identical to `master`.
- **No test was weakened by the declared choices, with one small exception (section 2).** `valueImportClosure` is a stricter superset of the dropped `closure`. The adapted tests keep their assertions. The exception is one dropped guard line in the preview-view test, which leaves one `it` able to pass vacuously (SQR-585-24).
- **The critical paths are intact at the head (section 3).** These are Admin only before anything is read, no cost or restricted field in the file (NFR-002), one audit entry with no value in the read's transaction, the fixed file headers, and no customer data in logs. `master`'s changes under the download (`passwordFirstUpload`, transaction `budget`) are additive options that the download route does not use.
- **The #1114 work is correct, and its tests are real (section 4).**
  - The result card gets the name only in the `downloaded` state.
  - AC-7's integration test now uses 14.03's real confirm over the real transaction runner and audit service.
  - It also runs AC-7's second scenario as the AC words it: EXVALVE gets its e-mail and both numbers back in order, and EXNEW stays.
- **Two smaller points from the composition.** 14.03's "Preview again" does not reset the download, so the file help on the page it returns to can show a line made on the preview card (SQR-585-23). The result card "If this import was wrong" has never been drawn in a browser (SQR-585-25). Neither is a merge condition.

| Severity | New in this delta | Carried open |
|----------|-------------------|--------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 (SQR-585-03 closed) |
| Major | 0 | 0 |
| Minor | 4 (SQR-585-22 to 25) | 0 |
| Info | 4 (SQR-585-26 to 29) | SQR-585-16, 17, 18 (optional, not claimed) |

## Checks Run

| Check | Command (read only) | Result |
|-------|---------|--------|
| Commit graph | `git log -1 --format='%h %p tree %t'` for `5002a9f1`, `f6c09e91`, `1634bc3b`, `560778ce`, `a2073236`, `039c3730`, `d98358d4`, `fb3d4c33`, `7b0af507`; `git ls-remote origin refs/heads/master refs/pull/1110/head` | As briefed. `560778ce` has tree `180ba53b`. `a2073236` has the same tree `c136f625` as `039c3730`. `fb3d4c33` has tree `a9a9d421`, the same as `7b0af507`. `refs/pull/1110/head` is `5002a9f1`; `master` is `fb3d4c33` |
| Old fork | `git merge-base d98358d4 fb3d4c33` (gives `92c7de1c`, the shared ancestor before 14.01); `git rev-list --count --merges f192030d..d98358d4` | 14.04's own work is `f192030d..d98358d4`: 32 commits, 0 merges. `f192030d` is the base of the merge below |
| Step A against `master` | `git diff --name-status fb3d4c33 039c3730` | 32 `A` lines, nothing else. They are the same 32 paths the old branch added (`f192030d..d98358d4`), and they are byte-identical to `d98358d4` |
| Simulated merge | `git merge-tree --write-tree --name-only --merge-base=f192030d d98358d4 fb3d4c33`, then `git diff <tree> 560778ce` | Tree `6a280cb2`, with 20 conflicted files. They are the 20 the developer named. The differences from Step B are 25 files: the 20 conflicts, the rename, `import-closure.ts`, and three adapted tests (section 1) |
| New files at the head | `git rev-parse d98358d4:<old path>` against `5002a9f1:<path>` for each of the 31 | 27 identical. The renamed E2E spec is identical. Different: `customer-download.test.ts` (#1114), `customer-import-refusal-download.test.ts`, `customer-import-screen-reset.test.ts`, `customer-screen-download.test.ts` (sections 2 and 4) |
| Changed files | `git patch-id --stable` per file, `f192030d..d98358d4` against `fb3d4c33..560778ce`. Because patch-id includes context, also the sorted `+`/`-` lines of `git diff -U0` per file | patch-id differs in 24 files, nearly all through context (the union files sit next to 14.03's lines). By changed lines: 23 of 33 are the same as the old patch. The 10 that differ are read in sections 1, 2 and 4 |
| Old changes now `master`'s | `git rev-parse` of `tests/e2e/customers.spec.ts` and `tests/unit/customer-import-client-graph.test.ts` on `d98358d4`, `fb3d4c33`, `5002a9f1` | `customers.spec.ts`: `3264d9d8` on all three. The client-graph test: `master`'s blob at the head, and it differs from the old one only by the `valueImportClosure` call |
| Protected paths | `git diff --name-status fb3d4c33 5002a9f1 -- prisma .github package.json package-lock.json vitest.config.ts playwright.config.ts` | Empty |
| `master` under the download | `git diff --stat f192030d fb3d4c33 -- src/server/http src/server/export src/server/repositories/transaction.ts src/server/services/audit-events.ts src/lib/audit src/server/auth`, then the `with-route.ts` and `transaction.ts` diffs | Additive only: `passwordFirstUpload`, `acknowledged`, `TransactionBudget`, `IMPORT_TRANSACTION_BUDGET`, `CUSTOMER_IMPORT_CHANGE_MARGIN_MS`. `src/server/export` and `src/server/auth` unchanged |
| P04, spacing classes | `git grep` at `fb3d4c33` and `5002a9f1`; `git diff --quiet` on `customer-import-checks.ts` and `customer-details.ts` | The same on both. No `basis-80` or `min-w-64` in `src` at the head. `min-w-64` came from 14.02's base `f192030d` and was never in 14.04's patch |
| Jira, issue | Jira AQP-585 (`getJiraIssue`, read only); `gh issue view 1114` with its comments | Read |
| Tests, build | Not run, as briefed (no tests, build, containers or npm) | CI on `5002a9f1` is the evidence that counts |
| CI | `gh run list --commit 5002a9f1…`, `gh run view 51216830169 --json jobs`, `gh pr checks 1110`, `gh run list --branch …`; read twice | In progress (see header) |
| PR body | `gh pr view 1110 --json body,isDraft,labels,mergeStateStatus` | SQR-585-22 |

## 1. The update route: does `5002a9f1` equal "14.04 on 14.03's final code", plus the declared commits?

**Yes.** Every conflict in the simulated merge is resolved as the union of the two sides. Each other difference from the plain merge is a declared choice:

| File | Difference from the plain three-way merge | Reading |
|---|---|---|
| `src/components/features/masters/customer-import-preview-view.tsx` | Both imports (the confirm texts and `CustomerImportDownloadCard`); the props `confirm, onImport, onPreviewAgain, onChooseAnother, download` together | Union. 14.03's `ImportBar` is kept whole |
| `src/components/features/masters/customer-import-screen.tsx` | 14.04's renamed actions with `resetBefore`, plus 14.03's `confirm, openConfirm, closeConfirm, confirmImport, previewAgain`; `download={download}` beside 14.03's `confirm`, `onImport` and `onPreviewAgain` props | Union. The confirm actions are not wrapped, which is right for AC-8 (d): the download state must survive to the result. "Preview again" is the one open point: SQR-585-23 |
| `src/lib/audit/categories.ts` | `customer_import`, then `customer_download`, both after `master_data` | Union, in the SCR-16 order ("Customer download (CR-04)" has its own place after Master data edit) |
| `src/server/composition.ts`, `src/server/http/route-manifest.ts` | Both imports, both lazy holders, both getters; the confirm row, then the export row | Union. The export row is `ADMIN_ONLY` (section 3) |
| `tests/security/{csrf,engineer-refused-before-lookup,ignored-estimate-refusals,role-matrix,strict-schema}.test.ts` | 14.03's `getCustomerImportConfirmer` and `getStepUpService` with 14.04's `getCustomerDownloadService` in the composition mock | Union. Every security suite still loads the download route |
| `tests/security/engineer-import-rule.test.ts` | `customer-import-confirm-service` and `customer-download-service` both listed | Union. `customer-download-repository` is also listed (`:65`) |
| `tests/support/{route-calls,route-loaders,spec-access,session-harness}.ts` | Both routes' recipes, loaders, access rows and harness services | Union. The harness's download service is unchanged (no customer, its own audit world) |
| `tests/unit/audit-events.test.ts`, `tests/e2e/audit.spec.ts` | `WIRED_CUSTOMER_IMPORT` and `WIRED_DOWNLOAD` both in `WIRED`; both categories and labels asserted; the keyboard walk visits `customer_import` then `customer_download` | Union. These are stricter than either side alone |
| `tests/e2e/customer-import.spec.ts` | `chooseFileOfFour` takes `master`'s body (it calls `chooseRows`, which chooses the file and calls `pressPreview`). The preview test keeps 14.03's title with "and no password box", and says "the card…" in place of "no download control". The `/download/i` count-0 line is replaced by 14.04's region-visible and button-count-1 lines. 14.04's old `/^Import$/` count-0 line is gone | Correct. 14.03 adds Import, so the old count-0 line is false now. The DEF-214 helper (`pressPreview`, `IMPORT_ANSWER_PATHS`, the print-only listener) is `master`'s and matches the old 14.04 lines. The 56 "old-only" changed lines of this file are all that helper, which `master` already has |
| `tests/e2e/customer-download.spec.ts` → `masters-customer-download.spec.ts` | Renamed, content byte-identical | A test-only choice. `tests/unit/e2e-shards.test.ts` checks that the shards together hold the whole suite, and that they are balanced. Shards split by file order, so the name moves the spec's place. No test is dropped |
| `tests/support/import-closure.ts` | Dropped; `customer-screen-download.test.ts` calls 14.03's `valueImportClosure` | Section 2 |
| `tests/unit/customer-import-preview-view.test.ts`, `customer-import-refusal-download.test.ts`, `customer-import-screen-reset.test.ts` | Adapted to 14.03's props and hook shape | Section 2 |

**Why the runs on `039c3730` and `a2073236` were red or cancelled.** Those trees hold 14.04's new files, such as the route and the service. They do not hold 14.04's changes to shared files, such as the manifest row, the composition getter and the audit category. A red there is the expected intermediate state, and neither commit is the head that merges.

**Kept as declared.** The P04 line `stored.replace(/[\r\n]/g, ' ')` is at `customer-import-checks.ts:38`, the same as on `master`. There is no `basis-80` or `min-w-64` in `src`. There is one migration, `master`'s `20261222120000`.

## 2. Do the declared choices weaken a test?

| Choice | Old line | New line | Stronger? |
|---|---|---|---|
| `import-closure.ts` dropped for `valueImportClosure` (`tests/support/client-import-graph.ts`) | `closure(starts)`: static `import`/`export … from`, type-only erased, local `@/` and relative files resolved, packages recorded | The same regex, the same erasure rule and the same path form. It adds side-effect `import '…'`, maps `.js`/`.jsx` to the TypeScript file, and **throws** on a local specifier that names no file instead of treating it as a package | **Yes: a strict superset.** `customer-screen-download.test.ts:146-154` still asserts that the walk reaches `customer-results.tsx` and the download view (so an empty walk fails), and refuses the same patterns, `exceljs` and `zod` |
| `customer-import-preview-view.test.ts` `html()` | 14.04's props | 14.03's props plus `download: IDLE_DOWNLOAD`; the card block (`:663-668`) gains `confirm: CLOSED`, `onImport`, `onPreviewAgain` | Equal. Only the props shape changed |
| `customer-import-preview-view.test.ts:131-136` | 14.04's `it` "holds Cancel import alone…": `toContain('aria-label="Import actions"')`, `toContain('Cancel import')`, `not.toMatch(/>\s*Import\s*</)`, no password, bar slice has no `Download` | 14.03's `it` "has no password box… (DL-748)": no password, and 14.04's bar-slice lines in place of 14.03's whole-markup `not.toMatch(/Download/i)` | **Mostly equal.** The Import line is false now by design. `Import actions` and `Cancel import` are asserted in "the action bar" (`:144`, `:147`). But this `it` no longer checks that the bar is in **its** markup before slicing, so `indexOf` = -1 would slice the last character and pass. **SQR-585-24** |
| `customer-import-refusal-download.test.ts:48-50` | The destructuring regex with 14.04's four renamed actions | The same regex with 14.03's five extra names appended | Equal. It still pins that `choose`, `remove`, `preview` and `cancel` reach the page only renamed. The test's title says no import-hook action "reaches the page without the reset", which is now not literally true (SQR-585-23, SQR-585-26) |
| `customer-import-screen-reset.test.ts:36-48`, `:73` | The import hook mocked with four actions; preview `version: 1` | 14.03's confirm parts mocked as no-ops outside the log; `version: 2` (14.02's final `CUSTOMER_IMPORT_PREVIEW_VERSION`) | Equal for the five events of AC-8 (i). The no-op mocks mean that the identity check "no handler is a raw action" cannot see 14.03's actions. That is where SQR-585-23 hides |
| `customer-import.spec.ts:519-523` | `/download/i` count 0 | The region "Download the current list first" visible; the button "Download the current list" count 1 | Stronger for 14.04. The old line also refused any other download control (DL-748). The unit test's bar slice still covers the action bar, and SQR-585-24 makes that unconditional |

## 3. The critical paths at `5002a9f1`

All the download's source files are byte-identical to the reviewed files on `d98358d4`, or carry the same added and removed lines. Each point was re-read at the head.

| Property | Where at `5002a9f1` | State |
|---|---|---|
| Admin only, refused before anything is read | `route-manifest.ts:227` `/api/v1/customers/export`, `GET`, `ADMIN_ONLY`; `spec-access.ts:71` `['ADMIN']`; `route-calls.ts:304`; `route-loaders.ts:55`; all six security suites mock `getCustomerDownloadService` | Intact |
| Engineer cost visibility (NFR-002): no cost or restricted field | `customer-download-repository.ts:44-50`: one explicit query of nine customer columns plus the ordered phone subquery, `WHERE c.deleted_at IS NULL`, no `*`, no ID, no rate; strict `ROWS` parse. The route schema `customerListFileSchema` is a `z.strictObject`; the thread model is strict (unchanged). `engineer-import-rule.test.ts:65, 137` keep the repository and the service off every Engineer view | Intact |
| Audit of the download | `customer-download-service.ts`: read, build and `record(tx, …)` in one `transactions.run`, committed before the return. An entry or commit failure is `ExportBusyError` (503, `Retry-After: 10`), with no entry and no file. `categories.ts` `customer_download`; `audit-database.test.ts:224` names the integration test. The default transaction options are used: no `budget`, so the 10 s default is unchanged by `master` | Intact |
| File-response headers | `file-response.ts`: route headers first, then `Content-Type`, `Content-Length`, `nosniff`, `no-store`, `Content-Disposition` (dated name only, via `attachmentDisposition`), CSP, CORP `same-origin` and the request ID set over them. The route schema allows `X-Customer-Count` (1 to 7 digits) and nothing else | Intact. SQR-585-12 (Info, a name filter in `fileResponse`) is still optional |
| No customer data in logs | The service's two `logger.error` lines (`:72`, `:95`) carry `requestId` and the error's name only. No log line in the route, repository, writer, client or hook. The #1114 code adds no log | Intact |
| What `master` changed under it | `with-route.ts`: `passwordFirstUpload` and `acknowledged`, both used only by the confirm. `transaction.ts`: an optional `budget`, checked as whole milliseconds. Nothing in `src/server/export` or `src/server/auth` | No effect on the download |

## 4. The #1114 work (`1634bc3b`) and the two AQP-584 follow-ups

### 4.1 AC-8 (d): the result card names the downloaded copy

- **The code.** `customer-import-screen.tsx:203-206` `downloadedFileName(state)` returns `state.fileName` only when `state.step === 'downloaded'`, and `null` for `idle`, `preparing`, `failed` and `busy`. That covers every member of the `CustomerListDownload` union (`use-customer-list-download.ts:14-19`). `:303` passes it to the result view. The result view (14.03, `customer-import-result-view.tsx:62, 314, 355-362`) draws "If this import was wrong" only for a name that is not null. It renders the name as React text, so it is escaped.
- **Does the state reach the result?** Yes. The confirm actions (`openConfirm`, `closeConfirm`, `confirmImport`) are not wrapped in `resetBefore`, so a download made on the preview card is still `downloaded` at the result. The result's "Choose another file" is `remove`, which resets first. A new preview resets the download through `preview`, so the card is fresh at each new preview (AC-8 (i), last sentence).
- **The tests are real.** In `customer-import-screen-reset.test.ts:168-190`:
  - the result phase is rendered through the real screen, with the hook state set per case;
  - the `downloaded` case expects the exact name;
  - the `it.each` over the other four states asserts first that the view is found (`toBeDefined`) and then that the name is `null`, so a missing element cannot pass;
  - the result's "Choose another file" logs `['reset', 'remove']`, in that order.

  A bug that passed `fileName` in any other state, or never passed it, fails one of these cases. 14.03's `customer-import-result-view.test.ts:181` covers the card's markup with a name.
- **Not covered:** no E2E draws the card (SQR-585-25).

### 4.2 AC-7: the real confirm, and the wrong-file-then-copy case

- **Real services.** `createCustomerImportConfirmer` is built over `db.transactions` (the real `createTransactionRunner` over the throwaway PostgreSQL), `db.audit` (the real audit service), the real import repository and the same secret as the preview. That is the route's composition, minus the step-up check, which the route does before the service. `importFile` previews the bytes, then confirms them with the preview's own token and its own `clearedFields` and `removedNumbers`, as the Admin's tick does. The test writes no row itself. The SQL `confirmAdds` stand-in is gone.
- **Scenario 1, the round trip (`:237-251`).** 60 record-shaped rows give `applied` `{ added: 60, updated: 0, restored: 0, skipped: 0 }`. The download, the read-back and the second preview are unchanged: all `noChange`, zero everywhere.
- **Scenario 2, AC-7's second given, written as the AC words it (`:272-298`).**
  - The setup: EXVALVE with an e-mail and two numbers, then a download.
  - The wrong file blanks EXVALVE's Email and Mobile and adds EXNEW. Its confirm is asserted from both sides: the preview's totals (`toAdd 1, toUpdate 1, clearedFields 1, removedNumbers 2`), `applied`, and the database (e-mail and legacy phone `null`, no phone rows).
  - The copy is then imported. Its preview is one update with nothing cleared or removed, and nothing to restore.
  - After the confirm, EXVALVE's e-mail is back, the legacy phone is `00000 00002, 00000 00001`, and the phone rows are in their saved order. EXNEW is still active.
  - These are real assertions on real rows. A confirm that restored only the e-mail, lost the order, or touched EXNEW would fail.
- **The one test device: timestamps moved back an hour (`:289`).** This is a fair simulation of elapsed time, and the comment says why. The seed's timestamps one hour back (`:89-91`) and the `customer_rates` rows (`:97`) make seeded customers look like the application's own. Without the move, the confirm of the copy would rightly skip EXVALVE under P11: a customer written within `CUSTOMER_IMPORT_CHANGE_MARGIN_MS` (30 s) before the preview counts as changed after it (ADR-023 12.2.6). That behaviour matters to an Admin who recovers at once. It is by design, but no test of this story pins it: SQR-585-28.
- **`newId: randomUUID` in the importer.** This is needed, because the confirm answers a repeated preview ID with its first result (replay, AC-7 of 14.03). No assertion in the file used the old fixed ID.
- **Isolation.** `afterEach(resetCustomerTables)`, so the blanket `UPDATE` touches only this test's rows.

### 4.3 SQR-584-32 (`f6c09e91`) and SQR-584-33 (`5002a9f1`)

- **SQR-584-32: closed.** `customer-import.spec.ts:768-772` counts responses, not requests: a `POST` whose pathname is `PREVIEW_PATH` and whose status is not 503. That is the fix the finding offered. `toBe(0)` after "Preview again" and `toBe(1)` after `pressPreview` are kept. One small note is SQR-585-27.
- **SQR-584-33: closed.** `customer-import-reader.test.ts:157` gives the 2,000-row test its own `120_000` limit, the same as the confirm's load test. The `< 30_000` assertion still carries the budget, and the comment says why.

## 5. AC conformance at the merge head

| AC | Code at `5002a9f1` | Test | Status |
|---|---|---|---|
| AC-1 What the download holds; 503 when busy | `customer-download-repository.ts:44-50`; `build-customer-list.ts`; `ExportBuilder.admit` (unchanged) | repository, service and integration tests (unchanged); writer unit test | Met |
| AC-2 Admin only, no caching, role matrix, canary | manifest `:227`; `spec-access.ts:71`; `route-calls.ts:304`; `file-response.ts`; `customerListFileSchema` | route unit; role matrix, CSRF, strict-schema and refused-before-lookup suites (union kept); integration deleted canary | Met |
| AC-3 One entry, in the read's transaction, no value; 503 on entry or commit failure; SCR-16 words | `customer-download-service.ts`; `audit-events.ts`; `categories.ts` | service unit; integration with the shared late-failure runner; `audit-events.test.ts`; `audit.spec.ts` filter walk (now with both CR-04 categories) | Met |
| AC-4 File name in IST | `customer-list-file-name.ts` (unchanged) | format unit (unchanged) | Met |
| AC-5 Exact format, read back | `CUSTOMER_SHEET_FORMAT`; writer (unchanged) | `customer-sheet-format.test.ts`; `customer-list-readback.ts` from the writer and integration tests (unchanged) | Met |
| AC-6 Only plain cells | writer (unchanged) | writer unit; read-back XML (unchanged) | Met |
| AC-7 Round trip and the way back | the download; 14.02's preview; 14.03's confirm | `customer-download.test.ts`: scenario 1 with the real confirm (`:237`); **the second given as written** (`:272`); the hand-deleted copy shows To restore (unchanged); the legacy 11-number row is P08 (unchanged) | **Met** (was "partly verified", SQR-585-03) |
| AC-8 (a) to (c) List page, count, empty list | unchanged | unchanged unit tests; E2E SCR-12 | Met |
| AC-8 (d) Preview card; none on problems only; **the state reaches the result card** | `customer-import-preview-view.tsx` (`writes`); `customer-import-screen.tsx:203-206, 303`; 14.03's result view | preview-view unit; screen-reset `:168-190`; result-view unit `:181`; E2E card | **Met** (was "not met", SQR-585-03). No E2E of the result card: SQR-585-25 |
| AC-8 (e) to (h) Help, refusal pages, success line, live region | unchanged | unchanged unit tests and E2E | Met |
| AC-8 (i) Reset on five events; fresh card at each preview | `resetBefore` on choose, remove, preview and cancel; the Choose page's Cancel link | `customer-import-screen-reset.test.ts` (five events, identity check); refusal-download regex | Met for the five events. 14.03's "Preview again" is a sixth page change that does not reset: SQR-585-23 |
| AC-8 (j) Admin only | pages and route | unchanged | Met |
| AC-9 Responsive and accessible; E2E at three widths | views | `masters-customer-download.spec.ts` (renamed, identical) and `customer-import.spec.ts` at three widths | Met if the E2E shards of run 51216830169 are green |

## 6. Findings

| ID | Severity | File:line | Issue | Impact | Suggested fix | Test that would catch it |
|---|---|---|---|---|---|---|
| SQR-585-22 | Minor | PR #1110 body (the Dev Record) | The body still describes the stacked draft and the release unit: "DRAFT, do not merge", "Stacked on 14.02", `f192030d`, "in its own transaction", a `SUCCESS_LINE_SHOWN` TODO that no longer exists, "result card not built here", old first-load figures, and SQR-585-03 as DEFERRED. It records neither the update route nor delta 1 and 2 | The PR body is the Dev Record (CLAUDE.md §7.1). As it stands, it tells the merger the PR must not merge, and it describes an audit design (ADR-023 12.3.1 replaced it) and a base that are both gone | Section 7 | — (records) |
| SQR-585-23 | Minor | `src/components/features/masters/customer-import-screen.tsx:329-332` (`onPreviewAgain`); `:412` (the help's line); `tests/unit/customer-import-screen-reset.test.ts:48` | 14.03's "Preview again" calls the raw `previewAgain`, which goes back to the `chosen` step. The download state is not reset. A line made on the preview card ("…was downloaded. It holds your 7 active customers…") is then drawn by `CustomerListHelpDownload` in the file help of the chosen page. The ux-spec 0.11.18 part 1 rule "the line belongs to the page on which the button was pressed" is broken in this one path. AC-8 (i)'s five named events predate 14.03's button, so the AC is met as written. The screen-reset test mocks `previewAgain` as a no-op outside its log, so no test can see it | Small: the help sits in a closed details, and the next "Preview import" resets the line. #1114 is not affected, because that press resets anyway, and after an out-of-date answer the Admin should take a fresh copy | `onPreviewAgain={() => { focusPreviewButton.current = true; download.reset(); previewAgain(); }}`, or `const again = resetBefore(download.reset, previewAgain)`. In the screen-reset test, log `previewAgain` in `world.raw` and assert `['reset', 'previewAgain']` for the preview's `onPreviewAgain`. Change the refusal-download title (SQR-585-26). ux-expert: confirm that Preview again is a page change for the Lifetime rule | The screen-reset case above: red today (`['previewAgain']`, or no log at all), green with the fix |
| SQR-585-24 | Minor | `tests/unit/customer-import-preview-view.test.ts:131-136` | The adapted `it` slices the markup at `aria-label="Import actions"` and asserts that the slice has no `Download`. It no longer asserts that the bar is in this markup, which 14.04's old version did first. If the bar were missing, `indexOf` would be -1, `slice(-1)` would be the last character, and the test would pass | A future change that drops or renames the bar's label would turn the DL-748 check vacuous with no red. Today the bar is there | Add `expect(markup).toContain('aria-label="Import actions"');` before the slice, or `const at = markup.indexOf(…); expect(at).toBeGreaterThan(-1);` | Rename the bar's `aria-label` in a trial edit: the test should go red, and today it stays green |
| SQR-585-25 | Minor | `tests/e2e/customer-import.spec.ts` (the confirm and result block); `customer-import-result-view.tsx:355-362` | The result card "If this import was wrong" has never been drawn in a browser. 14.03's E2E reaches the result with no download, so no card. #1114's tests are unit tests. The combined review's SQR-585-03 (b) asked for "one E2E step (download on the card, confirm, the result names the file)" | The card's layout at 360 px (a long `font-mono` file name with `WRAP`), axe and focus are unchecked. The risk is low: the markup is unit-tested and uses the shared wrap class | In the existing confirm block: press "Download the current list" on the card (the real route, as `masters-customer-download.spec.ts` does), confirm, then expect `getByRole('region', { name: 'If this import was wrong' })` to contain the downloaded name, `horizontalOverflow` 0 and no axe violation, at three widths. A hardening-window item if not done before the merge | That step |
| SQR-585-26 | Info | `tests/unit/customer-import-preview-view.test.ts:106-107`, `:15`; `tests/unit/customer-import-refusal-download.test.ts:48` | Cosmetic leftovers of the hand resolution. There is a double blank line (no lint rule refuses it; no formatter is configured). The header comment says the bar "holds Cancel import alone in this story" (`master`'s text, out of date since 14.03). The refusal-download title says no import-hook action reaches the page without the reset, which is not true of the confirm actions (rightly) or of "Preview again" (SQR-585-23) | None at run time | Remove one blank line. Reword `:15`. Retitle `:48` to "the four actions of AC-8 (i) reach the page only through the reset" | — |
| SQR-585-27 | Info | `tests/e2e/customer-import.spec.ts:768-772`, `:783` | Counting answers makes `toBe(0)` blind to a preview request still in flight when it is read. The old request count saw it at send time. `toBe(1)` after the press would still catch a second, answered preview | A narrow loss: an unwanted preview whose answer is slower than five assertions | Optionally keep a request counter for the `toBe(0)` check, and the answer counter (not 503) for `toBe(1)` | — |
| SQR-585-28 | Info | `tests/integration/masters/customer-download.test.ts:288-289`; ADR-023 12.2.6 | The way-back test moves every customer's timestamps an hour back before importing the copy. Without that, P11 would skip EXVALVE, because the wrong import wrote it within 30 s of the copy's preview. That is the designed guard (R-C4-15), but an Admin who recovers at once will see the row skipped and must preview again. No test pins this path | A behaviour that is right but unproved here. It could surprise the person at the worst moment | Optionally add a case: confirm the wrong file, import the copy at once, expect `skipped: 1` with P11 and EXVALVE still blank; then move the timestamps and expect the restore. ux-expert: check that the result's skipped-row wording for P11 tells the person to preview again | That case |
| SQR-585-29 | Info (praise) | The update route; `1634bc3b` | The route without a local merge was verified mechanically. Step A is master plus the 32 new files and nothing else, and the update-branch merge is clean. All 20 conflicts were resolved as unions, and every line given up is named. The #1114 test now proves the recovery path end to end on real rows, through the real confirm | — | — | — |

**Prior findings:**

| ID | State before | State now | Evidence |
|---|---|---|---|
| SQR-585-03 (Critical) | DEFERRED, not waived (DL-774, #1114) | **Closed**, on the condition that run 51216830169 is green | #1114 item 1: section 4.1. Item 2: section 4.2. Item 3: this review and that run. Part (c) of the finding (re-run the AC-8 (i) check for 14.03's actions) found SQR-585-23, which is Minor |
| SQR-585-20 (Info) | Open, optional | **Closed** | `99762422`; `customers.spec.ts` is `master`'s blob `3264d9d8`, which uses `isPostSaveRefresh(route.request(), …)` (2 places) |
| SQR-584-32, SQR-584-33 (Minor, AQP-584) | Open on `master` | **Closed** by `f6c09e91` and `5002a9f1` | Section 4.3 |
| SQR-585-16, 17, 18 (Info) | Open, optional | Unchanged | Not touched by this delta |
| SQR-585-01, 02, 04 to 09, 15 | Closed | Closed | The lines that closed them are unchanged at the head |

## 7. PR body (Dev Record) edits needed before the merge (SQR-585-22)

1. **The opening line.** Replace "**DRAFT, do not merge.** CR-04 does not merge to master before G8 (DL-734). 14.02, 14.03 and 14.04 are one release unit (DL-735). Migrations are expand-only and re-stamped at merge (DL-746)…" with: CR-04 merges **one story at a time** (DL-940). 14.01 (#1101), 14.02 (#1106) and 14.03 (#1112) are on `master`. This PR merges on fully green CI with this delta review (DL-747). **This squash completes CR-04, together with the #1114 commit it carries. No deployment (H1) until it is on `master`.** (Taking the PR out of draft and removing `do-not-merge` are the orchestrator's actions, not body edits.)
2. **The "Stacked on 14.02" paragraph.** Replace it with the update record:
   - the base is `master` `fb3d4c33`;
   - Step A `039c3730`, GitHub update-branch `a2073236` (clean), Step B `560778ce` (tree `180ba53b`), then `1634bc3b`, `f6c09e91`, `5002a9f1`;
   - the reviewable unit is `git diff fb3d4c33 5002a9f1`: 64 files, +3,420 / -49, of which 31 are new;
   - the runs on `039c3730` and `a2073236` (cancelled, and the red Nightly and Windows package) are the expected intermediate state.

   Remove `f192030d`, "the 14.04 commits are `e8477b90..763928c8` (10 commits)" and "Until #1106 lands…".
3. **A "Choices in the update" list.**
   - The 20 files hand-resolved as unions, by name.
   - `tests/support/import-closure.ts` was dropped for 14.03's `valueImportClosure`, a strict superset.
   - Three tests were adapted to 14.03's props and hook shape, and the refusal-download regex was widened.
   - The E2E spec was renamed to `masters-customer-download.spec.ts`, for the shard balance guard.
   - In `customer-import.spec.ts`, the preview test's title was changed and the `/download/i` count-0 line was replaced.
   - Kept: the P04 line, no `basis-80` or `min-w-64`, one migration `20261222120000` (`master`'s).
4. **"What it adds", the audit bullet.** "in its own transaction" becomes: written in the transaction of the read it describes and committed before the file is returned (ADR-023 12.3.1). A failure of the entry or of the commit is 503 `EXPORT_BUSY` with `Retry-After`, with no entry and no file.
5. **"Open items".**
   - Remove the `SUCCESS_LINE_SHOWN` item. The line was decided on 2026-12-14 and 2026-12-15 (AC-8 (g)), and no such constant or TODO is in the code.
   - Replace "The 14.03 result card … not built here" with "#1114: wired in `1634bc3b`".
   - Replace the first-load figures with those of run 51216830169's Stage 11b, for `/masters/customers`, `/masters/customers/[id]` (the #1114 hard stop: at or under 200,000 B) and `/masters/customers/import`.
   - Add the `/masters/customers` TBT hard step of #1114 (Nightly, median of 5, at or under 200 ms) as "to read on the first Nightly after the merge".
6. **"Acceptance criteria".** AC-7: "60-row round trip and the wrong-file-then-copy case, both through the real confirm". AC-8: add "(d) result card wiring: screen-reset unit". AC-9: the run number.
7. **The combined-review response table.**
   - SQR-585-03: DEFERRED → **done in `1634bc3b`** (#1114 items 1 and 2), closed by delta 3.
   - Add the delta 1 and 2 rows: SQR-585-15 (`913e38b5`), SQR-585-20 (`99762422`, now in `master`'s blob), DEF-213 (`f8aaf306`, now `master`'s `3264d9d8`), DEF-214 (`d98358d4`, now `master`'s identical helper).
   - Add SQR-584-32 (`f6c09e91`) and SQR-584-33 (`5002a9f1`).
   - Add SQR-585-16, 17 and 18: not done, optional.
8. **Checks at the merge head.** The local results the developer ran, at the head tree, stated as run and not as claimed. CI run 51216830169 on `5002a9f1`, with its result once it is known.
9. **A section for this delta review.** Add "Delta review 3 response (at `5002a9f1`)" with SQR-585-22 to 25, as the earlier rounds have.
10. **Close #1114 on merge.** In the body: "Closes #1114".

## Issues for other roles

- **developer (14.04):**
  - SQR-585-22: the PR body (section 7).
  - SQR-585-23 and SQR-585-24: cheap, test-first fixes, best made before the merge if the branch is touched again. Neither is a merge condition.
  - SQR-585-25: one E2E step, before the merge or in the hardening window.
  - SQR-585-26 to 28 are optional.
- **ux-expert:**
  - SQR-585-23: is "Preview again" a page change under the 0.11.18 Lifetime rule? My reading is yes.
  - SQR-585-28: the P11 skipped-row wording for an Admin who imports the copy at once.
  - SQR-585-25: once the step exists, look at the result card in the CI screenshots. Do not use a local browser.
- **orchestrator:**
  - Merge only when run 51216830169 is fully green (apart from "CI feedback time", DL-762 (b)) and the body is updated.
  - Read Stage 11b's first-load figures from that run. The `/masters/customers/[id]` hard stop of #1114 applies: over 200,000 B means stop and go to the coordinator.
  - No Nightly or Windows package run exists on `5002a9f1`. Ask master whether either must run on the head before the merge. Branch protection reports no required checks for this branch.
  - After the merge, read the first Nightly's `/masters/customers` TBT (the #1114 hard step), and close #1114.
  - Deployment stays human and waits for this squash (DL-940).
- **master:** nothing here at Blocker, Critical or Major. SQR-585-03 is closed on this review and a green run.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-585/delta-3.md` (committed on `docs/AQP-1-records-u`, not pushed)
- Jira / GitHub updates: none (no writes, as briefed). Read only: Jira AQP-585 (`getJiraIssue`); `gh issue view 1114` with comments; `gh pr view 1110` (body, draft, labels, merge state); `gh pr checks 1110` (and `--required`); `gh run list` for the head and the branch; `gh run view 51216830169 --json jobs`
- Open questions: none
- Risks raised: none new. R-C4-1 (the recovery path) is now proved end to end in integration (section 4.2)
- Recommended next agent: developer (14.04) for the PR body (SQR-585-22), and optionally SQR-585-23 to 25. Then the orchestrator, to merge on a fully green run 51216830169
- Verdict: **APPROVE WITH COMMENTS**, conditional on run 51216830169 going fully green. Blocker 0, Critical 0, Major 0, Minor 4 (SQR-585-22 to 25), Info 4 (SQR-585-26 to 29). Open Blocker, Critical or Major: none. Closed: SQR-585-03, SQR-585-20, SQR-584-32, SQR-584-33
