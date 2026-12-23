# Review Report — AQP-585 (STORY-14.04 "Download of the current customer list") — Combined security and quality, delta 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality review of CLAUDE.md §9 (2) for 14.04 (the recovery path after a wrong import, and a bulk export of personal data) |
| Review round | Delta 1, after `combined-security-quality.md` (round 1, at `1316f6b6`, REQUEST CHANGES) |
| PR | #1110 (draft, `do-not-merge` until after G8, DL-734); head on origin `45e3f990` |
| Range reviewed | `1316f6b6..6b4b4c03`, 15 commits: `46674d0f` (SQR-585-01); `532fdb56`, `117f81db` (SQR-585-02); `fe41549e`, `c3d05ed7`, `841dea48` (SQR-585-05); `570a5bb2`, `513c85bd`, `144e265d` (SQR-585-06, and the SQR-585-09 test); `2cfb1695`, `23c05af8` (SQR-585-08); `4eaf1381` (SQR-585-07); `79e5bb68`, `45e3f990` (SQR-585-09); `6b4b4c03` (SQR-585-04, comment only; **local, held from push**, so CI has not run it) |
| Diff (delta) | 17 files, +391 / -63. Source: 6 files (`customer-import-preview-view.tsx`, `customer-list-download-texts.ts`, `customer-screen.tsx`, `customer-list-client.ts`, `customer-download-service.ts`, `composition.ts`). No workflow, `package.json`, lockfile, migration or Playwright configuration change |
| Design of record | Jira AQP-585 AC-3 as rewritten for ADR-023 12.3.1 (read 2026-12-15; the same words in `docs/05-backlog/epics/EPIC-14-customer-master.md`, Part B, STORY-14.04); AC-8 (d), (h), (i); ADR-023 decision 12.3.1 (`4b49f4ae`, on `docs/AQP-586-cr04-adr-023`); DL-774, DL-775 |
| Date | 2026-12-15 |
| **Verdict** | **REQUEST CHANGES** |

## Summary

**The code fixes are right, and the review's findings are closed in code.**

- **SQR-585-01:** the registry test names the event, and stage 11 is green.
- **SQR-585-02:** the card now has its own `writes` condition.
- **SQR-585-05:** a failure at the commit is mapped to `ExportBusyError`. The commit test drives the shared late-failure runner at unit and integration level.
- **SQR-585-06:** the list page's guard walks the whole value-import graph.
- **SQR-585-08:** the reset is proved by calling the screen's real handlers.
- **SQR-585-09:** `aria-describedby` is set only when the note is drawn.

**The rewritten AC-3 is met.**

- The entry is written in the read's transaction and commits before the file is returned.
- An entry that fails, or a commit that fails, gives `ExportBusyError`: 503 `EXPORT_BUSY` with `Retry-After: 10`.
- In both cases no entry is kept. The service throws, so the route never builds a file response. The route test checks 503, `Retry-After: 10` and no `Content-Disposition`.

**Changes are requested for one reason: CI is red at `45e3f990`** (SQR-585-15, Blocker).

- The E2E step added for SQR-585-02 and SQR-585-07 (`4eaf1381`) presses `Choose another file` on a preview that has a row to add.
- That preview draws no such button. It is drawn only in the "Nothing to import" state (`customer-import-preview-view.tsx:634-642`).
- The test times out at all three widths, on the first try and on the retry.
- So the E2E proof of "no card on a preview with problem rows only" has never run. Stage 12 fails, and the required gate job "Stages 1 to 11" reports "E2E finished as 'failure'".

| Severity | Count |
|----------|-------|
| Blocker | 1 |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Info | 4 |

## Prior findings: verification

| ID | Claimed | Verified | Evidence |
|---|---|---|---|
| SQR-585-01 (Blocker) | Fixed, `46674d0f` | **Closed** | `tests/integration/audit/audit-database.test.ts:221-222` names `'customer.list.downloaded': 'tests/integration/masters/customer-download.test.ts'` with a comment. CI run 49510368705, job "Stages 1 to 11b": stage 11 has 847 files and 20,229 tests, all passed. |
| SQR-585-02 (Critical) | Fixed, `532fdb56` (red first), `117f81db` | **Closed in code and at unit level. Its E2E proof is red** (SQR-585-15) | `customer-import-preview-view.tsx:576` `writes = toAdd + toUpdate + toRestore > 0`, `:633` `{writes ? <CustomerImportDownloadCard …/> : null}`. `nothingToImport` is kept for the Nothing state. Unit `customer-import-preview-view.test.ts:399-405` covers problems only, and problems plus No change: no card, tab strip present. `:407-410` covers one add plus one problem: card present. The test commit comes before the fix commit. The E2E step `tests/e2e/customer-download.spec.ts:135-141` fails (SQR-585-15). |
| SQR-585-03 (Critical) | **DEFERRED, not waived** | **Recorded correctly** | DL-774 (`docs/00-governance/decision-log.md:805`) records option (b). It says AC-7 and AC-8 (d) "count as not verified" until the two items are green on the release unit, and that #1114 is a merge condition for the release unit. Issue #1114 is open, labelled `follow-up`, and titled "SQR-585-03 (DEFERRED): AC-7 real-confirm test and AC-8 (d) downloadedFileName wiring at CR-04 release-unit composition". The PR's response table says "DEFERRED, not waived … merge condition, tracked in #1114". Not reopened. |
| SQR-585-04 (Minor) | Ruled by the architect; AC-3 rewritten; comment `6b4b4c03` | **Closed** | ADR-023 `4b49f4ae`: the event row at line 139 is amended ("in the transaction of the read it describes, committed before the file is returned … a failure of the entry or of the commit is 503 with `Retry-After`, with no entry and no file"), and section 12.3.1 is at line 554. Jira AQP-585 AC-3, the Dev Context's Audit bullet and the Testing Notes now carry the same words, and the DoR note records the change. EPIC-14 Part B AC-3 matches. `src/server/composition.ts:566-570` (at `6b4b4c03`) matches the service's own comment. "own short transaction" is no longer in `src/`, `tests/`, EPIC-14 or the architecture. `6b4b4c03` is local only, so it must be pushed with the SQR-585-15 fix. |
| SQR-585-05 (Minor) | Fixed, `fe41549e`, `c3d05ed7`, `841dea48` | **Closed** | (a) `customer-download-service.ts:80-96`: `workDone` is set only after `record` returns (`:88`). The `catch` rethrows untouched when the work did not finish (read, build, or `record`, which already throws `ExportBusyError`), and otherwise logs the error's name and throws `ExportBusyError`. Unit test `customer-download-service.test.ts:195-204` wraps the fake runner with `createLateFailingRunner`: 503 `EXPORT_BUSY`, `retryAfterSeconds` 10, no file, `committed` empty. The fake commits only when the callback resolves (`fake-audit.ts:113-125`), so the assertion is real. Integration `customer-download.test.ts:180-192` does the same against real PostgreSQL and expects the same error and an unchanged entry count. The build-failure test still expects the raw "a thread ended", which pins the `!workDone` branch. (b) `customer-list-client.ts:21-22, 47`: `BUSY_CODES = {EXPORT_BUSY, DATABASE_BUSY}`. New case `customer-list-client.test.ts:53-58`. An unknown 503 code is still "failed" (the renamed `it.each` row). |
| SQR-585-06 (Minor) | Fixed, `570a5bb2`, `513c85bd`, `144e265d` | **Closed** | `tests/support/import-closure.ts` is the 14.02 walk moved unchanged, and `customer-import-client-graph.test.ts` now imports it (5 tests pass). `customer-screen-download.test.ts:146-154` walks from `customer-screen.tsx`. It first asserts that `customer-results.tsx` and `customer-list-download-view.tsx` are reached, so a walk that read nothing cannot pass. It then refuses any reached file matching `customer-import-(screen\|client\|download\|preview)`, `use-customer-import.` or `customer-list-client`, and any `exceljs` or `zod` import. **Reasoned:** an import of `customer-import-download-texts` from `customer-results.tsx`, or from any file it reaches, puts that path into `closure(...)`, and the filter returns it, so the test fails. A type-only import and a dynamic `import()` are not followed, which is the intended rule. |
| SQR-585-07 (Minor) | Done inside existing tests, `4eaf1381`. The header-removed and `0` forms are covered at unit level (DL-775) | **Partly closed. Item (3) is red** (SQR-585-15) | (1) DL-775 (`decision-log.md:806`) is recorded as "covered at unit level", not as a waiver. The named unit tests are on the branch and green in CI stage 6: `customer-list-client.test.ts:36-43` (missing, empty or bad header gives `count: null`; `'0'` gives `0`), `customer-list-download-view.test.ts:134-139` (the lines for `0` and `null`), and `customer-import-refusal-download.test.ts:98`. (2) Focus after the press on the refusal page: `customer-download.spec.ts:161` `toBeFocused()`, green in CI. (3) The problems-only preview: `:135-141`, **fails** (SQR-585-15). (4) The misnamed test is renamed (`:174`). (5) Line above the template sentence: `:115-120`, `boundingBox().y`, green. |
| SQR-585-08 (Minor) | Fixed, `2cfb1695`, `23c05af8` | **Closed** | `tests/unit/customer-import-screen-reset.test.ts`: it renders `CustomerImportScreen` with the hook harness, with the import hook and the download hook replaced by recorders. It takes each handler from the returned element tree and calls it. Each event logs `['reset', <action>]` in that order: choose or replace (`onChange` of the file input), Remove file, Preview import, Cancel import, Choose another file on the preview and on the refusal page. The Choose page's Cancel link has `onClick === reset`. A second block checks, in four phases, that no prop function is one of the raw import actions. The handlers come from the real screen, and a missing one throws, so the test cannot pass vacuously. **Reasoned:** wiring `onClick={preview}` back to the raw action gives `['preview']`, and the identity check flags it as well. Hook test `customer-list-download-hook.test.ts:101-121` covers the interleaved order: press, reset, press, then the first answer arrives. The state stays Preparing, a third press is ignored (download called twice), and the second answer sets the state. |
| SQR-585-09 (Minor) | Fixed, `144e265d`, `79e5bb68`, `45e3f990` | **Closed** (one note: SQR-585-16) | `customer-list-download-texts.ts:19-27` `downloadNoteId` returns nothing while the customer page is opening, `DOWNLOAD_NOTE_ID` when there are customers, and otherwise `EMPTY_NOTE_ID` unless the list shows its error or skeleton. Checked against the markup: `customer-screen.tsx:75-98` (the opening skeleton replaces the card; the line `:90-95` is drawn whenever `hasCustomers`) and `customer-results.tsx:42-73` (error, then skeleton, then the empty card with the note). Wired at `customer-screen.tsx:54, 62`, and the view spreads `aria-describedby` only when the id is defined (`customer-list-download-view.tsx:68`). Tests: `customer-screen-download.test.ts:103-131`. |

## Rewritten AC-3: verification

| Clause (Jira AQP-585 AC-3, 2026-12-15) | Code | Test | Result |
|---|---|---|---|
| One entry, in the read's transaction, committed before the file is returned | `customer-download-service.ts:83-90`: read, build and `record(tx, …)` in one `transactions.run`, which returns only after the commit | service unit (one entry, same transaction, entry before the return); integration (one entry read back from the table) | **Met** |
| The entry cannot be written: 503 with `Retry-After`, no entry, no file | `record` `:59-75` throws `ExportBusyError` | service unit (insert refused); route unit `customer-download-route.test.ts:86-92` (503, `Retry-After: 10`, `Content-Disposition` null) | **Met** |
| The transaction cannot commit: 503 with `Retry-After`, no entry, no file | `:91-96` (`workDone`, then `ExportBusyError`) | service unit `:195-204`; integration `customer-download.test.ts:180-192` with the shared late-failure runner over real PostgreSQL | **Met.** The commit failure is modelled as a throw at the end of the callback, which rolls back. That is the shared #130 rule. The case where the commit succeeds but the client never hears it is SQR-585-17 |
| SCR-12 shows `Portal busy` | client `BUSY_CODES` | client unit (`EXPORT_BUSY`, `DATABASE_BUSY`, an unknown code is "failed") | **Met** |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Commits and diff | In the cr04-s3 worktree, read only: `git log --oneline 1316f6b6..HEAD` (15 commits, as briefed), `git diff --stat` and the full `git diff 1316f6b6..HEAD`; `git show --stat 79e5bb68 45e3f990`. I read the full text of the service, `transaction.ts`, `late-failure-runner.ts`, `fake-audit.ts` (its runner), `errors.ts` (`DatabaseBusyError`, `ExportBusyError`), `with-route.ts:288`, `customer-screen.tsx`, `customer-results.tsx` and the preview view's actions. Nothing was checked out, staged or changed | Read |
| Design of record | Jira AQP-585 description (`getJiraIssue`); EPIC-14 Part B AC-3 (records-u); `git show 4b49f4ae:…/ADR-023-….md` (event row, 12.3.1); `decision-log.md` DL-774, DL-775; `gh issue view 1114`; `gh pr view 1110` (response table, draft, labels `ai-delivery`, `do-not-merge`) | Compared |
| Unit tests, locally | `node_modules/.bin/vitest run <file>`, one at a time: `customer-download-service` (13), `customer-import-preview-view` (29), `customer-import-screen-reset` (11), `customer-list-client` (11), `customer-list-download-hook` (12), `customer-screen-download` (19), `customer-import-client-graph` (5), `customer-import-refusal-download` (18), `customer-download-route` (8) | **All pass: 9 files, 126 tests.** No integration test, E2E or build run locally, as briefed |
| CI on `45e3f990` | `gh run list --commit 45e3f990…` once; `gh run view <id> --json jobs`; the failing jobs' logs through `gh api …/jobs/<id>/logs`, escape codes removed, saved to the session scratchpad | Finished; see "CI" |

## CI

| Workflow (run) | Result | Detail |
|---|---|---|
| CI (49510368705) | **failure** | **Stages 1 to 11b: success.** Stage 6: 660 files, 14,099 tests passed. Stage 11: 847 files, 20,229 tests passed. **Changed-code coverage 97.7 %** (925 of 947 added lines; threshold 80 %). **JS budget `/masters/customers` 190,856 B gzip** (limit 200,000; headroom 9,144). **Stage 12 E2E: shards 1, 2 and 4 failed; shards 3 and 5 green.** The one failing test is the same at every width: `customer-download.spec.ts:123` "the preview has the card …", which timed out at `:136` waiting for `getByRole('button', { name: 'Choose another file' })`, on the first try and the retry, on mobile (shard 1), tablet (shard 2) and desktop (shard 4). Shard 4 also had one flaky test, `unlock.spec.ts:283` (tablet), which passed on retry and is not this story's. Required gate "Stages 1 to 11": failure ("E2E finished as 'failure', not 'success'") |
| Nightly (49510368646) | failure, as allowed | Lighthouse reference run: **success**. `/masters/customers` Wi-Fi LCP 332 ms, **TBT 160 ms** (limit 200; benchmarkIndex 2534, comparable). Slow 4G LCP 1,102 ms, TBT 137 ms. Capacity, sweep and keyboard flows, Playwright cache: success. CI feedback time: failure, which test strategy section 10 allows and which is not this story's |
| Windows package (49510368657) | **success** | |

`6b4b4c03` is not pushed, so no CI ran on it. It changes one comment only.

## Security scope: delta

| # | Check | Result |
|---|---|---|
| S1 | Admin only | **Unchanged.** No route, manifest or role change in the delta. |
| S2 | No restricted data in the file or the entry | **Unchanged.** No query, model or audit-shape change. |
| S6 | Audit with no value; none on failure | **Verified**, now including the commit path (AC-3 table above). |
| S7 | Logs | **Verified.** The new log line (`customer-download-service.ts:95`) holds `requestId` and the error's name only. |
| S10 | The browser side | **Verified.** `DATABASE_BUSY` now shows "Portal busy". An unknown 503 code is still "failed". No new data reaches the page. |
| S9 | Secrets and real data in tests | **None.** The new tests use invented names (`invented.token`, `example-customers.xlsx`, `Example Download Problem Ltd`) and a fixed UUID. |

## Findings

| ID | Severity | Lens | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|------|-----------|-----------------|-------|--------|---------------|
| SQR-585-15 | **Blocker** | quality | `tests/e2e/customer-download.spec.ts:136` (step `:135-141`, added in `4eaf1381`); `src/components/features/masters/customer-import-preview-view.tsx:634-642` | DoD (CI green, E2E at three widths, AC-9); AC-8 (d) Testing Notes ("no card on a preview with problem rows only") | The new step presses `Choose another file` on the preview of a file with one row to add. In that preview the button is drawn only inside `{nothing ? … : null}`, the "Nothing to import" state. A preview with rows offers `Cancel import` instead. The click waits for a button that never appears, and the test times out at 30 s. Run 49510368705 shows this on mobile, tablet and desktop, on the first try and the retry. | CI is red, and the required gate fails. The E2E proof of the problems-only rule (SQR-585-02, SQR-585-07 item 3) has never passed. The steps after `:136` have never run. The PR's response table says this item is done. | Start the second half from a fresh import page: `await openImport(page);` in place of the `Choose another file` click (`openImport` is at `:46`). Or press `Cancel import`, check where it lands, and choose the file from there. Push it with `6b4b4c03`, and read the three widths' result for `:123` in the next run. The step's assertions (`:140-141`: heading visible, region count 0) are right once the step is reached. |
| SQR-585-16 | Info | quality | `src/components/features/masters/customer-list-download-texts.ts:19-27`; `customer-screen.tsx:54`; `customer-results.tsx:42-52` | WCAG 4.1.2; maintainability | `downloadNoteId` copies the branch order of `CustomerResults` (error, then skeleton, then empty) into another file. It is tested as a pure function. The screen is rendered only in its settled states (`customer-screen-download.test.ts:127-130`), not in the error or skeleton state. A later change to `CustomerResults` (a new state before the empty card, say) could make the two disagree, and no test would see it. | Today the two agree (checked by hand). The risk is drift only. | Optionally, add one markup case that renders `CustomerScreen` with the list in its error state (through the `useCustomers` seam) and asserts that the header button has no `aria-describedby`. Or have `CustomerResults` export the predicate `showsEmptyCard(list)`, so both use one rule. |
| SQR-585-17 | Info | security | `src/server/services/customer-download-service.ts:91-96` | AC-3 ("no entry is kept"); NFR-041 | If the commit reaches PostgreSQL and succeeds, but the connection drops before Prisma hears it, the service answers 503 and sends no file while the entry stands. This is the ambiguous-commit case of any client-side transaction. The code cannot tell it apart, and the late-failure runner, by design, models only the rollback. | Rare, and on the safe side: the log says a download happened that the Admin did not receive, and no data left. | None needed. Optionally, note it in ADR-023 12.3.1 as a known limit, next to #130's own. |
| SQR-585-18 | Info | quality | `src/server/http/with-route.ts:288`; `src/lib/masters/customer-list-client.ts:21-22` | ux-spec 0.11.6 ("Portal busy is the 503 with `Retry-After`") | The page now shows "Portal busy" for 503 `DATABASE_BUSY`. `withRoute` adds `Retry-After` only for `ExportBusyError`, so that 503 has no `Retry-After`. AC-3's `Retry-After` clause covers the entry and the commit, and both are `EXPORT_BUSY`, so AC-3 holds. The page does not read the header. | None for the person. The ux-spec's wording is a little wider than the wire. | ux-expert: optionally, say "a 503 (busy)" in 0.11.6. Or, portal-wide and outside this story, give `DatabaseBusyError` a `Retry-After` as well. |
| SQR-585-19 | Info | quality | `tests/unit/customer-import-screen-reset.test.ts`; `tests/support/import-closure.ts`; `customer-download-service.ts:80-96` | Praise | The reset test now proves the wiring by calling the screen's own handlers, checks the order (reset first), and has an identity check that catches a raw handler in any phase. The import-graph walk is one helper for both page guards, and the list page's guard refuses to pass if it reads nothing. The `workDone` flag keeps the read's and the build's own answers and maps only a commit failure to busy, which the unchanged build-failure test pins. | — | Keep them. |

<details><summary>Detailed notes and code suggestions</summary>

### SQR-585-15

**Current** (`tests/e2e/customer-download.spec.ts:135-141`)
```ts
// A preview of problem rows only writes nothing, so it has no card …
await page.getByRole('button', { name: 'Choose another file' }).click();   // not drawn on a preview with a row to add
const problemsOnly = await buildCustomerWorkbook([inventedRow({ shortName: '', name: 'Example Download Problem Ltd' })]);
await page.locator('input[type="file"]').setInputFiles({ … });
```
**Suggested**
```ts
// A preview of problem rows only writes nothing, so it has no card … (SQR-585-02). The preview above has a row to add, so it offers Cancel import, not Choose another file: start again from the import page.
await openImport(page);
const problemsOnly = await buildCustomerWorkbook([inventedRow({ shortName: '', name: 'Example Download Problem Ltd' })]);
await page.locator('input[type="file"]').setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(problemsOnly) });
await page.getByRole('button', { name: 'Preview import' }).click();
await expect(page.getByRole('heading', { level: 2, name: 'Check the preview' })).toBeVisible();
await expect(page.getByRole('region', { name: 'Download the current list first' })).toHaveCount(0);
```
`inventedRow({ shortName: '' })` is a problem row, not a refusal: `customer-import.spec.ts:354` uses the same row as one of its two problem rows.

</details>

## Issues for other roles

- **developer:** SQR-585-15, a one-step test fix. Push it with the local `6b4b4c03`, then read the next CI run for `customer-download.spec.ts:123` at all three widths.
- **orchestrator:** keep #1110 a draft. This delta closes SQR-585-01, 02 (in code and unit), 04, 05, 06, 08 and 09, and SQR-585-07 except item 3. SQR-585-03 stays DEFERRED under DL-774 and #1114. After the SQR-585-15 fix, a short delta 2 is needed: the one E2E step and the CI run, nothing else.
- **ux-expert:** SQR-585-18 (optional wording).
- **solution-architect:** SQR-585-17 (optional known-limit note in ADR-023 12.3.1).

## Hand-off

- Status: COMPLETE
- Verdict: **REQUEST CHANGES**. Blocker 1 (SQR-585-15), Critical 0, Major 0, Minor 0, Info 4 (SQR-585-16 to 19). Prior findings: 01, 04, 05, 06, 08 and 09 are closed. 02 is closed in code and unit, and its E2E is red (15). 03 stays DEFERRED and is recorded correctly (DL-774, #1114). 07 is closed except item 3 (15), and DL-775 is recorded correctly.
- Artefacts written/updated: `docs/06-reviews/AQP-585/delta-1.md` (records-u worktree; not committed, as briefed)
- Jira / GitHub updates: PR #1110 review (COMMENT) with this verdict. Read only: Jira AQP-585; `gh run list` and `gh run view` for `45e3f990`; job logs of 152423234468, 152423234610, 152423234628, 152438688299, 152423234025 and 152423234660 (escape codes removed, in the session scratchpad); `gh issue view 1114`; `gh pr view 1110`
- Open questions: none
- Risks raised: none new
- Recommended next agent: developer, to fix SQR-585-15 and push it with `6b4b4c03`. Then a delta 2 on that commit and its CI run.
