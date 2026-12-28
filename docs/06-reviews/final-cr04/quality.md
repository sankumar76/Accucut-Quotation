# Review Report — CR-04 (EPIC-14, AQP-581: stories AQP-582 to AQP-586) — Quality (final full review)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality |
| Review round | Final full review under CLAUDE.md section 9 rule 3 (before the G8 recommendation) |
| Base…branch | `master` at `9ba739b0` (the G8 candidate, apart from two pending fixes in checkpoints), read in the `final-review` worktree, detached, read only |
| Scope | #1100 ADR-023 (`9911376f`), #1101 14.01 (`5a9f32f1`), #1106 14.02 (`e5bee5ff`), #1112 14.03 (`fb3d4c33`), #1110 14.04 (`bf9b3a34`), #1220 DEF-241 (wording only). No later commit touches the import, download, customer service or repository code (`git log 5a9f32f1..HEAD` on those paths shows only the four story merges) |
| Date | 2026-12-28 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary

The CR-04 import is built carefully, and its data safety holds up under the questions asked. Every write in a Confirm is in one transaction, under the same Process Master table lock that every customer writer takes (hand add, edit, reset, delete, the Process Master writers and the CR-03 revert). A repeat or a concurrent Confirm of the same preview is answered from the first run's audit entry, and nothing is written twice. Each written row is tied to the action the preview showed: the token's `intents` letter, the SHA-256 of the same bytes, rules version `v` 2, and a customer unchanged since `previewedAt` less 30 s. A row that fails any of these is skipped as P11. The totals tripwire still refuses a Confirm that would clear, remove or restore more than the preview showed. The tests are strong. They include the ADR-023 12.2.8 swap test on real PostgreSQL, a matrix that injects a failure after each statement, concurrent confirms, the margin at 10 s and 25 s, 2,000 rows, both lock orders against a Process Master add, and the round trip through the download.

I found **no Blocker, Critical or Major**. The four Minors are an untested behaviour of ExcelJS with merged cells, one ADR statement the code does not implement (the rate row-count check), one missing test that ADR-023's Verification section lists, and ADR-023 still marked Proposed on `master`. The migration follows the DEF-163 transaction rule. It is correctly exempt from ADR-025's `lock_timeout` line: it is a frozen, already applied file, which ADR-025 Decision 5 names and the migration test pins.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 4 |
| Info | 7 |

## Checks Run

| Check | Command / tool | Result |
|-------|----------------|--------|
| Scope of each PR | `gh pr view <n> --json files` for 1100, 1101, 1106, 1112, 1110, 1220 | Read; the file list is the basis of this review |
| Later changes to the import code | `git log 5a9f32f1..HEAD -- <import, download, customer service and repository paths>` | Only the four story merges; #1220 changes wording only |
| ACs | Jira AQP-584 (evidence view); `docs/05-backlog/epics/EPIC-14-customer-master.md` (the ACs' source of truth) for AQP-582, 583, 585, 586 | Read |
| Design | ADR-023 in full; ADR-025 decisions 1 and 5; migration `20261222120000_customer_master_details`; `docs/07-qa/dl941-pre-update-checks.md`; issues #1193, #1103, #1118 | Read |
| ExcelJS merged-cell behaviour | Read the installed `node_modules/exceljs/lib/doc/cell.js` (`MergeValue.get value()`) and `worksheet.js` (`_parseMergeCells`) | Confirmed: each cell of a merged range returns the top-left cell's value (QLT-01) |
| Unit, integration, E2E tests | Not run | **Not run, by the brief** (no builds, no tests, no npm). Test adequacy is judged by reading the test files. CI on each merge commit is the evidence that they pass |
| Jira / GitHub writes | None | By the brief: no review is posted and no comment is made |

## AC conformance

Source: the epic file (Part B) and the Jira stories. "Tested by" lists the main test files only.

### STORY-14.01 (AQP-582) — customer record and page

| AC | Implemented in | Tested by | Result |
|----|----------------|-----------|--------|
| AC-1 Only Code and Name required; Add is a page | `customer-new-screen.tsx`, `customer-service.ts:438-457`, `customers/new/page.tsx` | `customer-record-form.test.ts`, `customers.test.ts`, `customers.spec.ts` | Met |
| AC-2 Limits, one e-mail, warnings | `customer-details.ts` (shared with the import, BR-092), `customer-record-form.ts` | `customer-details-lib.test.ts`, `customer-service-details.test.ts` | Met |
| AC-3 List columns; the row opens the page | `customer-list.tsx`, `customer-results.tsx` | `masters-table-actions.spec.ts`, `customers.spec.ts` | Met |
| AC-4 Page shows everything, read-only first; origin line | `customer-page.tsx`, `customer-view-cards.tsx`, `customer-origin.ts`, `getCustomerOrigin` | `customer-origin.test.ts`, `customer-details.test.ts` | Met |
| AC-5 Edit by hand, phone list, one Save | `use-customer-record-form.ts`, `customer-phone-editor.tsx`, `customer-service.ts:333-376` | `customer-record-form*.test.ts`, `customers.spec.ts` | Met (last writer wins on the phone list, #1103; see INFO-03) |
| AC-6 Changing the Code asks first | `customer-confirm-dialogs.tsx` | `customers.spec.ts` | Met |
| AC-7 Audit of adds and edits (`details`, nine names) | `audit-events.ts`, `customer-service.ts` | `audit-events.test.ts`, `customers-audit-details.test.ts` | Met |
| AC-8 Expand-only migration | `migration.sql` | `customer-master-migration.test.ts` (one transaction, expand only, SQL split equals `splitPhoneList`, rollback, re-apply, resync script) | Met |
| AC-9 Admin only | `route-manifest.ts` | `role-matrix.test.ts`, `engineer-import-rule.test.ts`, `privacy-schema.test.ts` | Met |
| AC-10 Responsive and accessible | screens | E2E at three widths (CI) | Met as far as reading shows |

### STORY-14.02 (AQP-583) — upload and preview

| AC | Implemented in | Tested by | Result |
|----|----------------|-----------|--------|
| AC-1 Admin only, refused before the body | `preview/route.ts`, `withRoute` | `role-matrix.test.ts`, `engineer-refused-before-lookup.test.ts`, `csrf.test.ts` | Met |
| AC-2 File limits (1 MB, type, zip checks, 2,000 rows) | `upload.ts`, `customer-import-zip.ts`, `inflate-within-budget.ts`, `read-customer-workbook.ts:92-98`, `use-customer-import.ts` | `customer-import-route.test.ts`, `customer-import-zip*.test.ts`, `inflate-within-budget.test.ts`, `hostile-archives.ts` | Met |
| AC-3 Header rule decides, never styling | `customer-import-headings.ts`, `read-customer-workbook.ts` | `customer-import-header.test.ts`, `customer-import-heading-contract.test.ts` | Met (merged cells: QLT-01) |
| AC-4 Reading cells and phone numbers | `customer-import-cells.ts`, `customer-import-checks.ts`, `splitPhoneList` | `customer-import-cells.test.ts`, `customer-import-checks.test.ts` | Met |
| AC-5 Matching, spelling change, P05 | `customer-import-plan.ts:252-284` | `customer-import-plan.test.ts`, `customer-import-golden-plan.test.ts` | Met |
| AC-6 Clears and removals shown in words | `customer-import-plan.ts:130-176`, preview view | `customer-import-preview-view.test.ts`, E2E | Met |
| AC-7 To restore group | `matchedRow` (restore kind, `ratesDiffer` as a count) | `customer-import-reader.test.ts:104` | Met |
| AC-8 Problem rows and warnings, no "download problem rows" | `customer-import-checks.ts`, `crossReasons` | `customer-import-checks.test.ts`, preview view tests | Met |
| AC-9 Stateless, private preview, token | `customer-import-service.ts`, `customer-import-token.ts` (both), streamed `no-store` answer | `customer-import-token.test.ts`, `customer-import-log-canaries.test.ts`, `no-tracked-workbooks.test.ts` | Met |
| AC-10 States, speed, responsive | screen, timing line | `customer-import-reader.test.ts:141` (2,000 stored), E2E | Met (NFR-037 of record is the 14.05 rehearsal) |
| AC-11 File layout help | `customer-import-file-help.tsx` | `customer-import-file-help.test.ts` | Met |

### STORY-14.03 (AQP-584) — password, Confirm and result

| AC | Implemented in | Tested by | Result |
|----|----------------|-----------|--------|
| AC-1 Tick box, counts, problems-only bar, counts check after the password | `customer-import-confirm-dialog.tsx`, `acknowledgedMatches` (`customer-import-confirm-service.ts:96-106`) | `customer-import-confirm-checks.test.ts`, `customer-import-confirm-dialog.test.ts` | Met |
| AC-2 Password first (DL-739), parser agreement, lockout | `upload.ts` (`readLeadingTextPart`, `confirmFormOf`), `withRoute` `passwordFirstUpload`, `confirm/route.ts` | `http-upload-leading-part.test.ts`, `customer-import-confirm-route.test.ts`, `customer-import-confirm-lockout.test.ts` | Met |
| AC-3 Token, hash and `intents` checks; Preview again | `customer-import-confirm-service.ts:243-251` | `customer-import-confirm-hook.test.ts`, `customer-import-token.test.ts` | Met |
| AC-4 All or nothing, lock order, 409 `IMPORT_CONFLICT`, 2,000 rows | `customer-import-confirm-service.ts:254-260`, `customer-import-repository.ts:169-252`, `transaction.ts` budget | `customer-import-confirm.test.ts:546-636` (a failure injected after each statement), `customer-import-write.test.ts:210-249`, `customer-import-confirm-load.test.ts` | Met (the pooler clause is met by manual evidence, CI job #1118 after G8, as already ruled) |
| AC-5 What is written (clears, phone list, rates, restore row count, Code spelling) | `writesOf`, `writeStatements` | `customer-import-write.test.ts:148-208`, `customer-import-confirm.test.ts:193-226` | Met (QLT-02: the ADR's rate row-count check is not built) |
| AC-6 Changed since the preview: rows bound to `intents`; three P11 sentences | `planImport` rules 1 to 4, `crossReasons` (12.3.3 condition at `customer-import-plan.ts:106`) | `customer-import-confirm-plan.test.ts` (all 12.2.8 and 12.3.3 planner cases), `customer-import-confirm.test.ts:275-489` (12.2.8 swap, variants, margin at 10 s, 25 s, beyond) | Met |
| AC-7 One press, one result; concurrent confirms | `findImportSummary` under the lock (`customer-import-confirm-service.ts:202-209`) | `customer-import-confirm.test.ts:491-544` | Met |
| AC-8 Result; all six previewed figures from the server | `resultOf`, `previewedOfClaims` | `customer-import-result-view.test.ts`, `customer-import-result.test.ts` | Met |
| AC-9 Audit entries and summary, no value | `customerEntries`, `summaryOf`, `audit-events.ts` | `customer-import-confirm.test.ts:228-265`, `customer-import-audit-events.test.ts`, `audit-database.test.ts` | Met |
| AC-10 Customer page notices; dialog accessibility | `customer-origin.ts`, confirm dialog | `customer-origin.test.ts`, E2E | Met as far as reading shows |

### STORY-14.04 (AQP-585) — customer list download

| AC | Implemented in | Tested by | Result |
|----|----------------|-----------|--------|
| AC-1 Active customers, all numbers, no rate | `customer-download-repository.ts:40-49`, `build-customer-list.ts` | `customer-download.test.ts:148-176` | Met |
| AC-2 Admin only, `no-store`, attachment | `export/route.ts`, `file-response.ts` | `customer-download-route.test.ts`, `file-response-headers.test.ts`, role matrix | Met |
| AC-3 One audit entry in the read's transaction; 503 on failure | `customer-download-service.ts:78-100` | `customer-download.test.ts:179-235`, `customer-download-service.test.ts` | Met |
| AC-4 File name in IST | `customer-list-file-name.ts` | unit tests | Met |
| AC-5 Exact format read back | `customer-sheet-format.ts` (`CUSTOMER_SHEET_FORMAT`) | `customer-list-readback.ts`, `customer-sheet-format.test.ts`, `customer-list-writer.test.ts` | Met |
| AC-6 Only plain cells | writer | `customer-list-writer.test.ts` | Met |
| AC-7 Round trip and the way back | download + import | `customer-download.test.ts:237-320` | Met |
| AC-8 Where offered, states, success line | download views | `customer-list-download-*.test.ts`, `customer-screen-download.test.ts` | Met, with the Minor follow-ups already open in #1193 (SQR-585-23 to 25) |
| AC-9 Responsive and accessible | views | E2E | Met as far as reading shows |

### STORY-14.05 (AQP-586) — architecture, release, rehearsal

| AC | Result |
|----|--------|
| AC-1 ADR-023 and architecture updates, docs PR first | Met for content (#1100 merged first). **The ADR's status line still reads Proposed** (QLT-04) |
| AC-2 Release note and rollback runbook | Not in the code scope of this review; rollback SQL and the resync script are proven by `customer-master-migration.test.ts:113-305` |
| AC-3 NFR-037 of record at the Windows rehearsal | Outside a code review; CI records the timing line and fails only above 30 s |
| AC-4 Follow-up issues exist | Met: #997 to #1005 (R-C4-1 to R-C4-10, TD-CR04-1) are open |

## Data safety of the bulk import: what was checked

| Question | Finding | Evidence |
|----------|---------|----------|
| All-or-nothing Confirm | Holds. One `transactions.run` with the import budget (`maxWait` 5 s, `timeout` 30 s, `SET LOCAL statement_timeout` 30 s). Each set-based statement checks its row count; a unique violation maps to a fixed 409 with no PostgreSQL detail | `customer-import-confirm-service.ts:254-260`; `customer-import-repository.ts:181-182, 241-251`; test `customer-import-confirm.test.ts:557` injects a failure after each statement |
| Partial failure | Every throw inside the callback rolls back; the reading runs before the transaction and holds no lock; a failure after commit (lost answer) is recovered by the idempotent replay | as above; `customer-import-confirm.test.ts:492` |
| Concurrent confirms of one preview | Serialised by the Process Master table lock (SHARE ROW EXCLUSIVE conflicts with itself); the second reads the first's committed summary under READ COMMITTED and replays | `customer-import-confirm-service.ts:256, 202`; test `:506` |
| Concurrent hand edits or other imports | Every customer writer takes the same lock first (`customer-service.ts:319, 338, 384, 406`; `master-revert-repository.ts` lock order starts with `process_items`), so the confirm's read of customers inside the lock is current. A change since `previewedAt` less 30 s makes the row P11 | `customer-import-repository.ts:194-213`; `customer-import-plan.ts:273-279` |
| Duplicate and match rules | Code matched trimmed and lower-cased; two rows with one Code are both P05; a Name held by any other customer (active or deleted) or by another file row with another Code is P06. These are at least as strict as the database's `lower()` unique indexes, except for rare non-ASCII case folding (INFO-04) | `customer-import-plan.ts:67-127` |
| No silent overwrite | An update sets only the fields that differ, by the same `detailChangesFrom` as the form; a blank cell clears, and the preview shows every clear and removal; the confirm cannot clear more than the preview showed (rules 2 and 3, and the tripwire) | `customer-import-plan.ts:143-176`; `customer-import-writes.ts:66-108`; `customer-import-confirm-service.ts:218` |
| Restores | One statement guarded by `deleted_at IS NOT NULL`, row count must equal the restores; rates untouched ("as they were") | `customer-import-repository.ts:137-155, 182`; test `customer-import-confirm.test.ts:220-221` |
| Rates of new customers | One `INSERT … SELECT … FROM process_items CROSS JOIN unnest(ids)` at the current defaults, under the lock, the same rule as the hand add | `customer-import-repository.ts:176-178`; `customer-repository.ts:255-257`; test `customer-import-confirm.test.ts:216-217` (QLT-02, QLT-03) |
| Limits | 1 MB counted while reading (and from the first byte at Confirm); strict zip layout; 64 entries, 20 MB declared and 20 MB really inflated; thread heap 256 MB and 30 s; 2,000 rows (more refuses the whole file); 10 numbers per customer; field limits shared with the form | `upload.ts`; `customer-import-zip.ts`; `inflate-within-budget.ts`; `read-customer-workbook.ts:92-98`; `customer-import-checks.ts` |
| Hostile Excel | In-memory JSZip only; nothing written to disk; entry names never resolved; `cell.value` read through type checks with bounded recursion; formulas never calculated | `read-customer-workbook.ts`, `customer-import-cells.ts:221-238`; `customer-import-reader-rules.test.ts`, `hostile-archives.ts` |

## Migration

| Rule | Result | Evidence |
|------|--------|----------|
| DEF-163: one transaction, `BEGIN;` first and `COMMIT;` last | **Complies** | `migration.sql` (`BEGIN;` after the header, `COMMIT;` last); `customer-master-migration.test.ts:96`; `tests/unit/migration-transactions.test.ts` |
| ADR-025: `SET LOCAL lock_timeout = '5s';` right after `BEGIN;` in every **new** file | **Exempt, correctly.** The file was applied to the hosted preview on 2026-12-23 (DEF-239 is the incident that led to ADR-025). ADR-025 Decision 5 adds it to the hash freeze by name, and the test keeps it in the frozen list. Adding the line now would break the "never edit an applied file" rule. The pre-flight (ADR-025 Decision 3) covers the remaining update of the demo copy | `ADR-025-migration-lock-wait-bound.md` context point 6 and Decision 5; `tests/unit/migration-transactions.test.ts:66` |
| Expand only (DL-746 (6)), rollback note, resync | Complies | `customer-master-migration.test.ts:102-305` |
| DL-941 read-only pre-check | Sound, and graded correctly. The hosted preview passed (126 / 0 / 0) and has been migrated. **The demo copy has not been updated yet**: the sheet says to run the plain query again just before that update | `docs/07-qa/dl941-pre-update-checks.md` sections 5, 7, 8 (INFO-07) |

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Minor | `src/server/export/read-customer-workbook.ts:68, 80, 85` | 14.02 AC-3, AC-4; ADR-023 decision 2 ("never refused for styling") | When ExcelJS loads a sheet, it turns each merged range into merge cells, and **every cell of the range returns the top-left cell's value** (`MergeValue.get value()` in the installed `exceljs/lib/doc/cell.js:681-682`; `worksheet.js:895-901`). The reader reads `cell.value`, so a merged range copies one value into every cell it covers. A vertical merge of Customer Type over rows 2 to 10 gives each of those rows that Type. A horizontal merge of Address over Address and State puts the address text into State. A merge that runs past the last customer makes rows that are P01/P02 problem rows. No test covers merged cells, and neither the ADR nor ux-spec says what the import does with them | Nothing is written silently: every value shows in the preview's diff, and the Confirm needs the password. But a hand-made sheet with merges (common in office spreadsheets) can propose a field change the Admin did not type, and the Admin has to notice it in the diff. The download never merges, so the round trip is unaffected | Decide the behaviour and pin it. Cheapest: keep the ExcelJS behaviour for vertical merges, and add a reader test for (a) a vertical merge in one column and (b) a horizontal merge across two data columns, asserting what the preview shows. Optionally make (b) problem P10 on the covered cells (`cell.isMerged && cell.master !== cell` with a column different from the master's), with ux words. Record the outcome in ADR-023 decision 2 |
| QLT-02 | Minor | `src/server/repositories/customer-import-repository.ts:176-178` | ADR-023 decision 11.2 ("Its row count must equal the number of adds times the number of items … Otherwise the transaction rolls back with 409 `IMPORT_CONFLICT`") | The rate insert's row count is not checked. The ADR states the check as part of the design | Low: the Process Master table lock makes the count correct, and the hand add (`customer-repository.ts:255-257`) has no check either. But the ADR describes a guard that does not exist, so a later reader may rely on it | Either check it in code, for example `if ((await client.$executeRaw…) !== adds.length * itemCount) throw conflict();` (count the items in the same statement or read them under the lock), or amend ADR-023 11.2 to say the lock is the guarantee and no count is checked, matching the hand add |
| QLT-03 | Minor | `tests/integration/masters/customer-import-confirm.test.ts` (missing case) | ADR-023 Verification, "Rates of an add", bullet 2 | No test has a default rate changed between the preview and the Confirm and then asserts that the add gets the new value with no 409. The existing tests cover defaults at the Confirm with no change, and a new item added in parallel (`customer-import-confirm-load.test.ts:203, 238`) | A refactor that read the defaults at the preview, or carried them in the plan, would pass every current test while breaking decision 11.2 | Add one case: preview, `UPDATE process_items SET default_value = …` through the Process Master service, confirm, then assert `ratesOf(EXNEW)` equals the new defaults and that the add's audit `rates` match them |
| QLT-04 | Minor | `docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md:5, 652-682` | 14.05 AC-1; ADR-023 "What is finalised" items 2, 4, 6 | On `master` the ADR still reads "Proposed: design final", and items 2, 4 and 6 still read "Open, waiting for the build only". The builds have merged and their delta reviews are done (AQP-583 delta-10, AQP-584 delta-4, AQP-585 delta-3), so the condition for Accepted appears to be met, but nobody has recorded it. Cross-reference: reviewer-standards (documentation) | The G8 record of design decisions names a key ADR as not accepted. A later reader cannot tell whether decisions 11 and 12 bind | solution-architect: close items 2, 4 and 6 against the merged code (`fb3d4c33`, `bf9b3a34`), mark the ADR Accepted with the final migration name, and update architecture.md's companions line, in the next records PR |
| INFO-01 | Info | `src/server/services/customer-import-token.ts:93`; `customer-import-confirm-service.ts:243-244` | 14.03 AC-7 | The token's expiry is checked before the replay search. If a Confirm commits just before minute 30 and its answer is lost, pressing Import again after minute 30 gets `Preview expired`, not the replayed result | No data risk: a new preview of the same file shows every row as No change. It is a small UX gap, and the audit has the record | None needed for G8. If wanted later, search for the summary entry before applying expiry when the token's MAC and actor are valid |
| INFO-02 | Info | `src/server/export/read-customer-workbook.ts:62` | 14.02 AC-3 | Sheets are compared after trimming and lower-casing. A workbook with two sheets that differ only in surrounding spaces (Excel allows this) reads the first one, and nothing on the screen says which sheet was read | Rare. The preview shows every row before anything is written | Optionally refuse two matching sheets as `IMPORT_SHEET_MISSING`'s sibling, or name the sheet read in "How your file was read" |
| INFO-03 | Info | `src/server/services/customer-service.ts:370-374` | #1103 (SQR-16, open) | The hand edit replaces the phone list with no version check. A customer page opened before an import and saved after it, with a phone edit, quietly replaces the phone list the import wrote. Other fields are sent only when changed, so they are not affected | Already tracked as #1103 (Minor, after G8). The import makes the scenario a little likelier, with one Admin and two tabs | Keep #1103; mention the import case in it |
| INFO-04 | Info | `src/lib/masters/customer-import-plan.ts:67-68`; `customer-import-repository.ts:246-248` | 14.03 AC-4 | Names and Codes are compared in JavaScript (`toLowerCase`, NFKC) while the unique indexes use PostgreSQL `lower()`. For rare non-ASCII folds (for example a word-final Greek sigma), two values can differ for the planner and clash in the database. The whole Confirm is then 409 `IMPORT_CONFLICT`, as AC-4 requires, but a new preview cannot point to the row, so the same file is refused again | No data risk (all or none holds). Very unlikely in this customer list | None for G8. A later improvement could map the unique violation's constraint name to "a Name or a Code clashes" in the message |
| INFO-05 | Info | `docs/04-architecture/architecture.md:1255` | Doc accuracy | Architecture describes `customer_phones.number` as `CHECK (btrim(number) <> '')`. The migration's check is a regex over the same white-space set as JavaScript `trim` (`ck_customer_phones_number_not_blank`) | Doc drift only. Cross-reference: reviewer-standards | Correct the line at the next architecture edit |
| INFO-06 | Info | `src/server/export/read-customer-workbook.ts:52, 77-93` | 14.02 AC-2 | A file far over 2,000 rows that still fits 1 MB and 20 MB inflated (hundreds of thousands of tiny rows) can exhaust the thread's 256 MB heap or 30 s before the count is known. The answer is then "could not open", not "too many rows" | Safe and bounded. The message is less specific in an extreme case | None |
| INFO-07 | Info | `docs/07-qa/dl941-pre-update-checks.md` section 8 | DL-941 | The demo copy is still waiting for its update. ADR-025's pre-flight now runs before `migrate deploy` there too, which covers the DEF-239 failure mode | Operational reminder | Before updating the demo copy: backup, the DL-941 plain query, then the update with the pre-flight |

### Good practice worth keeping

- One pure planner serves both the preview and the Confirm. The confirm-only rules (taken, action changed, changed or deleted) are explicit and ordered, and each is pinned by a named test (`customer-import-plan.ts:238-284`; `customer-import-confirm-plan.test.ts`).
- The statement matrix that injects a failure after each statement in turn (`customer-import-confirm.test.ts:557-579`) is a strong proof of all or none.
- The change margin comes from the import's transaction budget, so the two cannot drift (`transaction.ts:86`), and tests pin it at 10 s and 25 s.
- No value of the file reaches a log, an error or the audit, and canary tests check this (`customer-import-log-canaries.test.ts`, the 12.2.8 canary assertion).

## Reviewer-specific notes

- **Previous findings.** The combined and delta reviews of AQP-582 to AQP-585 (`docs/06-reviews/AQP-58x/`) are the earlier rounds. Their open Minors are tracked in #1193, #1103, #1104, #1116, #1117 and #1118. I re-checked SQR-584-15 (pooler evidence in #1112's body, ruled in `g8-readiness-decisions.md`), SQR-584-16 and 17 (tripwire and margin pinned), and SQR-584-06 / ADR 12.3.3 (`customer-import-plan.ts:106`). Each is as recorded.
- **Not duplicated here:** the zip-format and multipart security details (covered by the security parts of the combined reviews), the performance of `readAllForImport`'s per-customer `differ` subquery inside the lock (reviewer-performance), and naming and style (reviewer-standards).
- **Tests were not run** (by the brief). The AC table relies on reading the tests and on CI being green on each merge commit.

## Hand-off
- Status: COMPLETE
- Verdict: **APPROVE WITH COMMENTS**: Blocker 0, Critical 0, Major 0, Minor 4 (QLT-01 to QLT-04), Info 7
- Artefacts written/updated: `docs/06-reviews/final-cr04/quality.md` (in the `final-review` worktree; not committed)
- Jira / GitHub updates: none (the brief forbids writes); read only: Jira AQP-584, GitHub PRs #1100, #1101, #1106, #1110, #1112, #1220 and issues #1193, #1103, #1118
- Open questions: none
- Risks raised: none new; QLT-01 relates to R-C4-1 (#997)
- Recommended next agent: orchestrator. Consolidate with the standards and performance reviews. Under section 9 rule 3, none of these findings has to be fixed before G8. QLT-01 and QLT-03 are cheap test-first changes for the hardening window, if the DL wants them. QLT-02 and QLT-04 belong to the solution-architect in the next records PR.
