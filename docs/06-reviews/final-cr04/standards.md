# Review Report — CR-04 final full review — Standards

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | 1 |
| Base…branch | CR-04 code as merged on `master` (#1101, #1106, #1112, #1110 and the later fix #1220; detached worktree) |
| Commit reviewed | `9ba739b0` |
| Date | 2026-12-28 |
| **Verdict** | **APPROVE WITH COMMENTS** (no Blocker, Critical or Major) |

## Summary

The CR-04 code meets the security and convention rules that matter for G8. Every customer page and route (list, record, create, edit, delete, reset rates, import preview, import confirm, download) is Admin only, with the role checked before any lookup or upload read. No rate or cost reaches an Engineer. The upload is bounded at every step, the download cannot carry a formula, no customer value goes to a log or an audit detail, and changes are audited in the same transaction.

The findings are small: one false sentence on a rare error path, a few texts that differ from the design, and size limits passed without a stated reason. STD-01 is the one I would fix first, because it can say that nothing was changed after an import that was saved.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 4 |
| Info | 3 |

## Checks Run

The brief forbids builds, test runs, containers, npm and browsers, so no tooling gate was run locally.

| Check | Command | Result |
|-------|---------|--------|
| Lint, type-check, unit tests, secret scan and E2E on the reviewed code | CI check runs of #1223 (read only; its squash is `9ba739b0`) | 7 of 7 `SUCCESS`. They ran on the PR head, not on the squash commit |
| The same on each CR-04 PR | CI check runs of #1101, #1106, #1112, #1110, #1220 | `Stages 1 to 11`, `Stages 1 to 11b` and all E2E shards `SUCCESS`. #1101 and #1106 show `CI feedback time = FAILURE` (the CI timing measurement, not a code gate) |
| Debug statements, casts, `any`, `eslint-disable`, TODO in CR-04 source | text search | Nothing found |
| File and function sizes | line count and a TypeScript syntax-tree script (branch counts are approximate) | STD-04 |
| Screen texts against SCR-12, SCR-27, SCR-28 and ux-spec | read and text comparison | STD-02, STD-03 |

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| STD-01 | Minor | `src/components/features/masters/customer-import-screen.tsx:285-292` | Coding Standards §4 (accurate, actionable messages); ux-spec line 1377 ("Nothing was changed." is not said after a save that succeeded) | If the result view's code does not load, the screen says `We could not check the file. Check your connection and try again. Nothing was changed.` after the import was saved | The Admin is told the opposite of what happened to a bulk write | Give the result step its own words, and a way out |
| STD-02 | Minor | `src/components/features/masters/customer-record-texts.ts:22` | DL-754 build what is drawn; mock-up SCR-27 | The phone card hint ends `Nothing is saved until you save.`; the mock-up has `Nothing is saved until you save the customer.` | Visible text differs from the design, on the edit and new pages | Add `the customer` and assert the sentence in a unit test |
| STD-03 | Minor | `src/components/features/masters/customer-import-preview-view.tsx:179, 387, 494, 558, 616` | DL-754; mock-up SCR-28; Coding Standards §2 (consistency) | Accessible names of the preview tables differ from the design | Screen-reader users only | See notes |
| STD-04 | Minor | `customer-import-preview-view.tsx` (881 lines); `customer-import-screen.tsx` (463 lines; `CustomerImportScreen` at line 208 is about 256 lines); `src/server/services/customer-service.ts` (468 lines); `use-customer-page.ts:60` (about 240 lines) | Coding Standards §1 (files ≤ 400 lines, functions ≤ 40, complexity ≤ 10; justify exceptions inline) | The limits are passed with no inline justification. No lint rule enforces them | The import screen's state handling is hard to review; STD-01 sits inside it | Split, or state the reason in the file |
| STD-05 | Info | `src/lib/masters/customer-import-limits.ts:18`; `src/components/features/masters/use-customer-import.ts:63` | Coding Standards §1 (no magic values) | `The limit is 1 MB` is typed twice beside the constant `CUSTOMER_IMPORT_MAX_FILE_BYTES` | A change to the constant leaves both sentences wrong | Build both from one function of the constant |
| STD-06 | Info | `prisma/migrations/20261222120000_customer_master_details/migration.sql:45-53` | Coding Standards §10 SQL ("every table has `created_at` and `updated_at`") | `customer_phones` has no `updated_at`. Its rows are only deleted and inserted, though `UPDATE` is granted | None today | Record the exception beside the model in `schema.prisma`. Do not edit the applied migration |
| STD-07 | Info | `src/server/export/read-customer-workbook.ts:79-80` | Coding Standards §5 (input validation); cross-reference reviewer-performance | Every unnamed column up to `sheet.columnCount` is read on every row, so one stray cell far to the right makes the loop very large | Bounded by the read thread's memory and time budget; an Admin's own file would be refused | Iterate the cells that exist (`row.eachCell`) for unnamed columns |

<details><summary>Detailed notes and code suggestions</summary>

### STD-01

`useLazyComponent` asks for the result view's code as soon as the page mounts. If that first fetch fails, `failed` stays true. When the step becomes `result`, the hook tries again, and while that second try is under way the screen already draws the danger notice. So one failed background fetch is enough for the false sentence to appear and be announced, and two failures leave it on the page with no button.

**Current**
```tsx
{resultViewFailed ? (
  <Notice tone="danger" title={COULD_NOT_CHECK_TITLE}>
    {COULD_NOT_CHECK_TEXT}
  </Notice>
) : ( /* skeleton */ )}
```
**Suggested** (words for the ux-expert to confirm)
```tsx
{resultViewGaveUp ? (
  <Notice tone="warn" title="The import was saved, but we could not show the result.">
    <Link href="/masters/customers">Back to customers</Link>
  </Notice>
) : ( /* skeleton */ )}
```
Use `gaveUp`, not `failed`, as the hook's own comment advises. The preview branch (lines 307-314) has the same `failed` use; its words are true there, because nothing was saved.

Why Minor and not Major: it needs a failed chunk fetch, no data is harmed, and a new preview or the audit log shows that the import was saved.

### STD-03

| Table | Build (region name; caption) | Mock-up |
|---|---|---|
| Add | `Rows to add`; `Customers the file adds` | `Rows to add, 5 customers, scrollable` |
| Changes | `Changes for <name>` | `Changes for <name>, scrollable` |
| Problem | `Problem rows`; `Rows that are skipped, and why` | `Problem rows, 6 rows, skipped, scrollable` |
| Warnings | `Warnings`; `Rows that are imported with a warning` | `Warnings, 5 rows, scrollable` |
| No change | `Rows with no change`; `Rows that already match the portal` | `Rows with no change, scrollable`; caption `Rows with no change` |

The captions for Add, Problem and Warnings follow ux-spec line 909, so they are not defects in the build; the mock-up and the spec disagree there (for the ux-expert). The differences to fix are the missing `, scrollable` (the help table and the result tables on the same screen have it) and the No change caption, which follows neither document.

</details>

## Security checks that passed

| Area | Result |
|---|---|
| Role checks | All customer pages call `authorizePage`; all customer APIs are `ADMIN_ONLY` in the route manifest, including export, preview and confirm. The only all-roles answer is `/api/v1/options/customers`, strict `{id, name}` |
| Engineer cost visibility (NFR-002) | No rate, cost or ID in the download model; preview and result are Admin only; `tests/security/engineer-import-rule.test.ts` keeps the customer repositories out of Engineer views |
| Password step-up | The password part is read and verified before the rest of the upload; the stream is cancelled on failure; the import's lock message uses the shared lock sentence and matches ux-spec 0.91 (DEF-241 fix confirmed) |
| Confirm integrity | Signed token bound to the actor, the file hash and the previewed counts, with expiry and idempotent replay |
| Upload | Streamed size cap, one file part, strict zip directory check (entry and size budgets, zip64 refused), inflate with a running cap, ExcelJS only inside a budgeted worker thread |
| Formula injection | The download writes only plain string and number cells, no formula, hyperlink or rich text; the read never calculates a formula |
| Queries | Parameterised throughout; the one `Unsafe` call takes an integer budget only |
| Logging | Counts, codes, request ID and actor ID only; no names, phones, e-mail or cell values |
| Audit | Import, download, create, edit, delete and restore are written in the same transaction; details hold field names, not values |
| Migration | `BEGIN`/`COMMIT` present (DEF-163). No `lock_timeout`, which is correct: the file predates ADR-025, is already applied and is on the frozen list |

## Good practice worth keeping

- The route manifest decides the role once, and the wrapper applies it before any work.
- The Excel file is treated as hostile input at every layer.
- Screen words live in `*-texts.ts` files, which made this comparison quick.

## Not covered here

- No build, test, lint or browser run, and no real customer workbook was opened.
- The Minor items that the story reviews left open (SQR-16 as tech-debt #1103, the manual Firefox check of SQR-19 due before G8, and SQR-26) were not re-verified.
- Design correctness, test adequacy and performance belong to the other two reviewers and QA.
