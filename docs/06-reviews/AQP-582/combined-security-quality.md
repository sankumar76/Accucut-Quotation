# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Combined security and quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the one combined security-and-quality review of CLAUDE.md §9 (2) |
| Review round | 1 (full review of a finished draft, DL-747; a delta review follows at merge) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (draft) |
| Base…branch | `origin/master...feat/AQP-582-customer-record-page` |
| Commit reviewed | `e2108edc3abf27caadb2b347a3dcd7a46c57e03f` |
| Base (`master`) | `4f1be5cd2cb84418c56a9954c7120e904094f7e7` (the merge base; the branch is not behind) |
| Diff | 85 files, +4,924 / -1,144, 14 commits |
| Date | 2026-12-13 |
| **Verdict** | **REQUEST CHANGES** |

## Summary

The server side is sound. Every new route and page is Admin-only and refuses before it reads anything. The strict schemas refuse the legacy `phone` and unknown keys. The audit state cannot hold a contact value. The migration is expand-only and its rollback is proven. The phone dual write and create-with-rates are all-or-nothing in one transaction. I found **no path by which a Lead or an Engineer can reach a default rate, a new detail or a phone number**.

The changes requested are on the client, in the tests, and at one data seam:

- **One E2E assertion cannot pass as written** (SQR-01, Blocker).
- **The sticky action bar can hide the focused field** (SQR-02, Critical). It is not a measured bar.
- **The leave guard covers only Cancel and the breadcrumb** (SQR-03, Critical).
- **A phone entry that holds a separator becomes two numbers** in the list, the resync and the later round trip (SQR-04).
- **The SQL and TypeScript trims differ for non-ASCII white space** (SQR-05). The migration is mandated to be equal to the TypeScript split.
- **The "was added" notice is false after an add with typed rates** (SQR-06).

| Severity | Count |
|----------|-------|
| Blocker | 1 |
| Critical | 2 |
| Major | 6 |
| Minor | 10 |
| Info | 5 |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Diff and files read | `git diff origin/master...e2108edc`, `git show e2108edc:<file>`, `git log`, `git show <commit>` for the E2E commits `cdc21837`, `1c0e3023`, `dd621acb`, `e2108edc` | Read in full: the migration, the resync SQL, `schema.prisma`, the customer service, both repositories, the schemas, both routes, the route manifest, `audit-events.ts`, `customer-details.ts`, `customers.ts`, `customer-record-form.ts`, `customer-origin.ts`, `customers-client.ts`, both pages, every new or changed component and hook, `form-field.tsx`. Callers and callees: `page-access.ts` (`authorizePage`), `use-sticky-offsets.ts`, `globals.css` scroll padding, `table.tsx`, `error-summary.tsx`, `use-focus-on-refusal.ts`, `lib/estimates/leave-guard.ts` |
| Tests read | the same | The unit tests (`customer-details-lib`, `customer-service-details`, `customers-routes`, `customers-audit-details`, `customer-origin`, `customer-record-form`, and the changed older ones), both integration files (`customer-details`, `customer-master-migration`), the security tests (`role-matrix`, `engineer-import-rule`, the canary support), and every changed E2E spec with its history |
| Unit, integration, E2E | not run | **Not run, as briefed**: no npm, no browsers, the worktree untouched. The CI result of record is the orchestrator's. SQR-01 predicts one red E2E case at all three widths. |

## Security and data-integrity scope: results

| # | Check | Result |
|---|---|---|
| S1 | Admin-only on every new route and page, before any read | **Verified.** `route-manifest.ts:215-219`: `/masters/customers/[id]` and `/masters/customers/new` are `ADMIN_ONLY`. `/api/v1/customers` and `[id]` are unchanged and `ADMIN_ONLY`. `new/page.tsx:16` calls `authorizePage` before `listDefaultRates()`. `[id]/page.tsx:25` calls it before `getCustomer`. `authorizePage` (`page-access.ts:22-30`) calls `forbidden()` before returning. The role matrix, `spec-access.ts`, `route-loaders.ts` and `RETURN_AFTER_STALE_SESSION` gain the new page. Next.js resolves the static `new` segment before `[id]`. |
| S2 | NFR-002: can a Lead or Engineer reach the default rates, the new details or a phone? | **No path found.** (a) API: POST and PATCH are Admin-only and refuse before the body is read (`withRoute`, unchanged). `/api/v1/options/customers` is unchanged and strict (ID, name). (b) RSC payload: the defaults and the record are serialised only after `authorizePage` passed. (c) Error messages: every new refusal is a fixed sentence (`tooLongMessage`, `PHONES_LIMIT_MESSAGE`, `RATES_CHANGED_MESSAGE`) with no value. Warnings answer `{ field, code }` only (`schemas/customers.ts`, `warning`). (d) Audit: `customerState` is strict and keeps the Code, the Name, field names and rates. The rates are as before, and `/audit` is `ADMIN_ONLY` (`route-manifest.ts:159`). (e) Engineer code: `customer-phone-repository` is on the engineer-import blocked list. The canary scan puts a canary in all five details and a phone, and asserts it in the Admin control and absent from everything the Engineer is sent (`canary-scan.spec.ts:281-284, 364-368`). The estimate customer route test does the same. CR-03's snapshot builder is not on `master`, so the cross-test is correctly absent. |
| S3 | Strict schemas refuse unknown keys | **Verified.** `createCustomerBodySchema` and `updateCustomerBodySchema` are `strictObject`. The legacy `phone` is no longer a key, and the route tests assert 422 for it on both methods. The output schemas are strict, and `savedCustomerSchema` extends a strict object. Gap: the `phones` array and its strings are unbounded before canonicalisation, and control characters are accepted (SQR-15, Minor). |
| S4 | Audit entries hold no value they must not | **Verified in code and tests for the audit rows.** `auditState` writes `details` (names only). The schema refuses a value in `details`, any other `via`, and extra keys (`customers-audit-details.test.ts`). The integration test checks the stored text, and the unit test checks the stored JSON. **AC-7's canary "over ... the log output" has no test** (SQR-09). |
| S5 | Injection in the phone resync SQL | **None.** `cr04-phone-resync.sql` is static: the only input is `current_setting('cr04.rollback_time')::timestamptz`, a typed cast, and the script stops if the setting is absent (tested). The repositories use Prisma tagged templates throughout. `unnest(${[...numbers]}::text[])` binds one array parameter. |
| D1 | Migration expand-only; rollback lines; SQL split equal to `splitPhoneList` | **Expand-only verified**: five nullable unbounded TEXT columns, one table, one index, no drop, rename or NOT NULL on existing rows. The test reads the columns and the index from the catalogue. **Rollback verified**: four statements in reverse order, `_prisma_migrations` last, and the test runs them on the migrated scratch database and re-applies. **Split**: equal on every planted case (every separator, CRLF, repeats, empty pieces, blank, null, deleted, over-limit). **Not equal for non-ASCII white space**: `\s` in PostgreSQL regex versus `String.prototype.trim` (SQR-05). The grants are as AC-8: S/I/U/D and no TRUNCATE. |
| D2 | Phone dual write in the same transaction | **Verified.** `writeDetails` (`customer-service.ts`) writes `phone` (joined with ", ") in the same `updateMany` that bumps `updated_at`, then `replaceCustomerPhones`, all on the caller's `tx`. `add` writes the joined text on insert and the rows in the same `tx`. The integration tests cover the bump, the empty list giving NULL, and a late failure that keeps the old rows, the old text and no entry. |
| D3 | create-with-rates all-or-nothing | **Verified.** Bad typed values are refused 422 by `rateValueProblems` **before** the transaction. A rate for an item that has gone is a 409 `RATES_CHANGED` thrown **inside** the transaction, so everything rolls back (integration test: no customer, no rate, no entry). A late failure after the rate was set stores nothing (integration). A rate named twice is 422 from the schema. |
| D4 | Concurrency of edit saves | **Serialised, last writer wins.** Every change takes the Process Master table lock and then the row `FOR UPDATE`. The client sends only the fields it changed, so two Admins on different fields do not clobber each other. Two Admins who both edit the **phone list** do: the second list replaces the first with no warning (SQR-16, Minor; the same last-writer-wins as the other fields before CR-04). |
| D5 | The `?edit=1` address fix | **Verified.** `dropEditFromAddress` (`use-customer-page.ts:119-121`) replaces the address with the path after a save or a Cancel, so a reload shows the page read-only. `pre-hydration-submit.spec.ts` proves it implicitly: after the reload the number is found as text, which an input value would not match. `?added=1` is cleared the same way on mount. |
| P1 | Origin-line query | **Index-only shape verified.** `WHERE object_type = 'customer' AND object_id = $1::uuid ORDER BY created_at DESC, id DESC LIMIT 1` matches `idx_audit_log_object (object_type, object_id, created_at DESC, id DESC)` column for column. It selects three columns. The build takes a SHARE lock on `audit_log` for its duration, and the row-count precondition in the migration header covers that (SQR-21). |
| P2 | List with 10 phones | **Fine.** `listCustomers` is unchanged: one query, the legacy `phone` text, no per-row read. `PhoneLines` splits at most 10 short pieces per row in the browser. The page read is four round trips (customer, rates, phones, origin), which is acceptable. |

## AC conformance

| AC | Implemented in | Tested by | Result |
|---|---|---|---|
| AC-1 Code and Name only; New page; messages; uniqueness | `new/page.tsx`, `customer-new-screen.tsx`, `customer-service.ts` `createCustomer`, `customers.ts` | `customers.spec.ts:159-257`, `customers-routes.test.ts:94-230`, `customer-service-details.test.ts` | **Partial.** Page, route, required and taken messages, values kept: yes. **The error summary does not take focus**; the first field does, and the E2E asserts that (SQR-07). "Nine values read `Not entered`" is built, but the test checks only `.first()` (SQR-09 note). |
| AC-2 Limits, one e-mail, warnings | `customer-details.ts`, `customer-record-form.ts`, `schemas/customers.ts`, `form-field.tsx` (warning slot) | `customer-details-lib.test.ts`, `customers-routes.test.ts:139`, `customers.spec.ts:226` | **Met.** One `lib` rule on the form and the API (BR-092), no `maxlength`, GSTIN in capitals, warnings never block, announced once. |
| AC-3 List columns; row opens the page; pencil `?edit=1`; Delete only its dialog; no text-drag open; `--surface-2` fill | `customer-list.tsx`, `use-customers.ts`, `customer-add-link.tsx` | `customers.spec.ts:99-157`, `masters-table-actions.spec.ts` (name link Tab) | **Partial.** Behaviour is built. **The `masters-table-actions` 10-number state that AC-3 names is missing**, and no test presses Delete on a row (SQR-09). The hover and focus fill stops at the sticky Actions cell (SQR-12). |
| AC-4 Customer page read-only; origin line; rates sentence; loading; read failure; SCR-26 | `[id]/page.tsx`, `customer-page.tsx`, `customer-view-cards.tsx`, `customer-origin.ts`, `customer-repository.ts` `latestAuditEntryOfCustomer` | `customer-origin.test.ts`, `customer-details.test.ts:153-187`, `customers.spec.ts:291-336` | **Partial.** The cards, `h1`, badge, sub-line, description list, origin line and rates sentence are built. **The Loading state is not built** (marked "n/a" in `screen-states.ts`; `LOADING_CUSTOMER` unused; SQR-08). |
| AC-5 Edit, phones, one Save, nothing to save, leave guard, failed save, reset paragraph | `use-customer-page.ts`, `use-customer-record-form.ts`, `customer-phone-editor.tsx`, service `change` | `customers.spec.ts:338-470`, `customer-details.test.ts:81-135` | **Partial.** **Leaving by the side menu, the top bar or Back loses typed changes without asking** (SQR-03). Undo can exceed 10 numbers (SQR-13). |
| AC-6 Code change asks first; capitals only; taken | `customer-confirm-dialogs.tsx`, `customer-record-texts.ts` | `customers.spec.ts:413`, `customers-routes.test.ts:281-312` | **Met with a wording gap.** The body does not name the old Code (SQR-11). No E2E for the capitals-only wording (a unit test pins `isCapitalsOnlyChange`). |
| AC-7 One entry per change; names only; nine pairs; old entries still read | `audit-events.ts`, `customer-service.ts` `auditState`, `changedAuditDetails` | `customers-audit-details.test.ts`, `customer-service-details.test.ts:150-176`, `customer-details.test.ts:137-151` | **Met in storage. Wording and test gaps:** "Fields changed" repeats on both sides (SQR-10), and there is no log-output canary (SQR-09). |
| AC-8 Expand-only migration, index, split equality, dual write, rollback, resync | migration, `cr04-phone-resync.sql`, service dual write | `customer-master-migration.test.ts` (all of it), `customer-details.test.ts:81-114` | **Met except** SQL/TS equality for non-ASCII white space (SQR-05). The Dev Record precondition (the `audit_log` row count) and the re-stamp are for the owner before ready (SQR-21). |
| AC-9 Admin only; strict; canaries; import rule | manifest, schemas, canary support | role matrix, `engineer-import-rule`, `canary-scan.spec.ts`, `estimate-customer-route.test.ts`, `customers-routes.test.ts:130, 224, 336` | **Met.** |
| AC-10 Responsive and accessible | `customer-action-bar.tsx`, the pages | the E2E axe, overflow and target checks at three widths | **Not met.** **The sticky bar is not a measured bar, so it can cover the focused field** (SQR-02). After an add, focus does not go to the notice (SQR-17). The phones list error has no icon (SQR-13). |

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| SQR-01 | **Blocker** | `tests/e2e/support/customers.ts:25`; `tests/e2e/customers.spec.ts:410` | AC-5; broken test | `PHONE_LIMIT = 'You can keep up to 10 phone numbers for one customer.'`. The product shows `A customer can have up to 10 phone numbers.` (`customer-details.ts:28`, pinned by its unit test). `getByText(PHONE_LIMIT)` cannot match. | The case "a phone number is removed with Undo ... at 10 numbers" fails at 360, 768 and 1366 px. If CI is green on `e2108edc`, the spec is not running in CI, which is worse. | Import the product constant: `import { PHONES_LIMIT_MESSAGE } from '../../../src/lib/masters/customer-details'` and `export const PHONE_LIMIT = PHONES_LIMIT_MESSAGE;`, or write the spec's exact words. |
| SQR-02 | **Critical** | `src/components/features/masters/customer-action-bar.tsx:22` | AC-10 ("the sticky bar never covers a focused field"); WCAG 2.2 SC 2.4.11; ux-spec line 2012 | The bar is `sticky bottom-0` but has no `data-sticky-bar="bottom"`. `useStickyOffsets` never measures it, so `scroll-padding-bottom` stays at the 8 px fallback (`globals.css:315`). | Tabbing to a rate input or phone row below the fold scrolls it to 8 px above the window edge, behind a bar that is about 60 px tall (about 120 to 180 px wrapped at 360 px). A keyboard user cannot see the field they are typing in. | Add `data-sticky-bar="bottom"` to the bar's root `div` (as `calculate-bar.tsx:41` does). Add one E2E at 360 px: Tab to the last rate input and assert its box ends above the bar's top. |
| SQR-03 | **Critical** | `src/components/features/masters/use-customer-page.ts:92-98, 148-162`; `customer-page.tsx:80-85` | AC-5 ("Leaving with unsaved changes asks `Leave without saving?`") | The guard is `beforeunload` (reload, close, other site) plus Cancel and the breadcrumb only. The side menu, the top bar, the account menu and browser Back are client navigations: no `beforeunload`, no dialog. | An Admin with typed changes who clicks "Process master" in the side menu, or presses Back, loses them silently. The E2E covers only Cancel. | Reuse the portal's guard (`lib/estimates/leave-guard.ts` `installLeaveGuard`: capture-phase link interception and the Back entry). At minimum, add a capture-phase `click` listener on `document` for internal `<a>` while `dirty`, routed to `askBeforeLeaving`, plus the Back handling. Add E2E cases for a side-menu link and Back. |
| SQR-04 | Major | `src/lib/masters/customer-details.ts:57-59` (`phoneEntryProblem`); `src/components/features/masters/customer-list.tsx:64-76`; `scripts/sql/cr04-phone-resync.sql` | AC-3 (every number, one per line); AC-8 (one split); DL-735 round trip | A single phone row may contain `,`, `;`, `/` or a line break (for example `022 2345 6789 / 90`). It is stored as **one** entry, and the dual write copies it verbatim into `customers.phone`. Every reader of that text then splits it with `splitPhoneList`: the list's Phone column, the resync script, the previous image, and the 14.04 download and re-import. | The list shows two numbers where the page shows one. A rollback-resync turns it into two rows. The download and re-import round trip changes the customer's numbers. | Refuse a separator inside one entry, with words from the ux-expert (for example "Enter one phone number per row."), in `phoneEntryProblem`, so the form, the route and the import share it (BR-092). Add unit and route tests. Alternatively, split a pasted entry into rows on blur. Either way `keptPhones(...).flatMap(splitPhoneList)` must be identity. |
| SQR-05 | Major | `prisma/migrations/20261213100000_customer_master_details/migration.sql:72` and `:61`; `src/lib/masters/customer-details.ts:89`; `tests/integration/masters/customer-master-migration.test.ts` `PLANTED` | AC-8 ("the SQL split equals the TypeScript `splitPhoneList`", mandatory) | The SQL trim is `regexp_replace(piece, '^\s+\|\s+$', '')`. Under libc, C or C.UTF-8 collations, PostgreSQL's `\s` does not match U+00A0 (no-break space) or U+FEFF. JavaScript `trim()` removes both. The CHECK `btrim(number) <> ''` trims only ASCII spaces, so a piece that is only a no-break space passes it. The planted cases have no tab and no non-ASCII white space. | A legacy number pasted with a no-break space (common from web or Word text) is copied with it. Repeats that differ only by it are kept twice, and an NBSP-only piece becomes a row. The migration is immutable once it runs on a persistent database. | Make the two rules one. Either have TypeScript trim only what the SQL trims (`/^[\t\n\v\f\r ]+\|[\t\n\v\f\r ]+$/g`), or have the SQL also strip ` ﻿` (`'^[\s ﻿]+\|[\s ﻿]+$'`) and the CHECK use the same class. Add `'  00000 00001 '`, `'\t00000 00002'` and an NBSP-only piece to `PLANTED`. |
| SQR-06 | Major | `src/app/(portal)/masters/customers/[id]/page.tsx:35`; `src/components/features/masters/customer-texts.ts:61-63`; `customer-record-texts.ts:14` | AC-1 notice; ux-spec 6.0 (a notice is true in every case); DL-754 | Since the New page accepts typed rates, `?added=1` always shows `... was added. Every rate starts at the current default. ...`. That is false when the Admin set a rate. The E2E for rates on New (`customers.spec.ts:259-289`) does not assert the notice, so the false sentence ships unnoticed. | The Admin is told the opposite of what was saved, on the page that shows the rate as "Differs from default". | Ask the ux-expert for the add-with-own-rates wording. Choose it on the server from `differCount(customer.rates)` in `[id]/page.tsx`, not from the query. Assert both notices in E2E. |
| SQR-07 | Major | `src/components/features/masters/customer-new-screen.tsx:45-49, 64-67`; `use-customer-page.ts:77-81`; `tests/e2e/customers.spec.ts:197, 206` | AC-1 ("the error summary takes focus"); ux-spec 0.11.7 and 0.49 (b)(2); ux-spec 6.0 "Forms" line 902 | On a refused Save, `useFocusOnRefusal` focuses the **first field**, not the summary. The E2E asserts the field. This follows the portal-wide hook (DEF-024 to DEF-026, DL-135), which differs from the spec's own 6.0 rule. | Screen-reader users hear the first field rather than "3 things need fixing" with its links. The AC is not met as written. | Either focus the summary (give `ErrorSummary` a `tabIndex={-1}` ref and focus it on refusal, keeping the "never while typing" rule), or obtain a recorded ux-expert or master ruling that the house hook supersedes AC-1 and 0.11.7. Classed Major, not Critical, because the build follows a recorded portal pattern. Master may escalate. |
| SQR-08 | Major | `tests/support/screen-states.ts:138-145`; `customer-record-texts.ts:26` (`LOADING_CUSTOMER`, unused) | AC-4 ("While loading: a skeleton with `aria-busy` and a hidden 'Loading customer' ... no spinner"); SCR-27 state "Loading" | There is no loading state: the page is read on the server (`na(READ_ON_SERVER)`), and there is no `loading.tsx` because of TD-06 (the 403 status must not stream). On a row click the list stays on screen with no feedback until the page arrives. | The AC and a drawn state are not built. Under DL-754 and the build-must-match-design rule, that is a defect unless it is ruled. | Either a pending UI on the client side of the navigation (for example `useLinkStatus` or a pending flag on `onOpen` that shows the drawn skeleton in place of the list body), which keeps TD-06 intact, or a recorded ux-expert ruling that the state is not applicable. Classed Major for the same reason as SQR-07. |
| SQR-09 | Major | `tests/e2e/masters-table-actions.spec.ts:140-145`; `tests/e2e/customers.spec.ts:99-157, 291-314`; `tests/unit/customer-service-details.test.ts:150-176` | AC-3, AC-7, test adequacy | Tests that the ACs name are missing. (a) The `masters-table-actions` state with a customer who has 10 numbers (Actions stays 112 px). AC-3 names this state, and it is the one layout risk of this story. (b) A Delete press on a row opens only the delete dialog (the `stopPropagation` path). (c) AC-7's canary "over the audit rows **and the log output**": no test captures the logger. (d) AC-1's nine `Not entered` values are checked as `.first()` only. | Regressions in the sticky column with tall rows, in a row click that also deletes, or in a log line that carries a value would pass CI. | (a) Add `make` with `phones` of 10 to the Customers screen and assert the 112 px column. (b) One E2E: click Delete, expect the alertdialog and an unchanged URL. (c) Spy on `@/lib/logger` in `customer-service-details` or `customers-routes`, drive a refused and an accepted save with canary values, and assert no call argument contains them. (d) Assert the count of `Not entered` is 10 for a Code-and-Name-only customer. |
| SQR-10 | Minor | `src/server/services/audit-events.ts:388-392, 609-617`; `tests/unit/customers-audit-details.test.ts` | AC-7; SCR-16 "Customer entries" | `describeCustomer` puts `. Fields changed: ...` on **both** sides, so the log reads `X (C). Fields changed: Address → X (C). Fields changed: Address`. SCR-16 reads `<Name> (<Code>) → <Name> (<Code>). Fields changed: Address, Phone numbers`. A created entry reads "Fields changed" for given fields. `master.restored` ignores its fields (SCR-16: `Deleted → Restored by import. Fields the file changed: ...`). | The wording differs from the design of record. The restore wording belongs to 14.03, but it is registered here. | Put the fields clause on the `after` side only, and give created entries "Fields given:" or the ux-expert's word. Have `master.restored` describe its `details`. Update the unit test to the spec string. |
| SQR-11 | Minor | `src/components/features/masters/customer-record-texts.ts:90-91` | AC-6; SCR-27 "Short name change" | The body says "whose file still says the old short name" where the spec says "whose file still says EXPUMP". | Wording deviation (AC-10: every message is one assertion). | `shortNameBody(from, to)` with `${from}`, and a unit assertion. |
| SQR-12 | Minor | `src/components/features/masters/customer-list.tsx:141`; `src/components/ui/table.tsx:101` | AC-3; SCR-12 ("the sticky Actions cell too") | The row's `hover:bg-surface-2 focus-within:bg-surface-2` does not reach `TableActionsCell`, which is always `bg-surface`. | A white block at the right of a highlighted row. | Add `group` to the row and `group-hover:bg-surface-2 group-focus-within:bg-surface-2` to the actions cell for this table. |
| SQR-13 | Minor | `src/components/features/masters/use-customer-record-form.ts:128-131`; `customer-phone-editor.tsx:102-112` | AC-5, AC-10 | (a) Undo has no limit check. At 10 rows, removing one, adding one and undoing gives 11. Save then refuses, and focus goes to `customer-add-phone`, which is disabled, so focus goes nowhere. (b) The disabled Add button has no `aria-describedby` to the reason (the mock-up has `aria-describedby="m-pmax"`), and `aria-disabled` duplicates `disabled`. (c) The list error `<p role="alert">` has no icon. | An edge case with a lost focus. The reason is not tied to the control for screen readers. | Disable Undo at the limit, or refuse it with the sentence. Link the reason with `aria-describedby`. Add the alert icon. |
| SQR-14 | Minor | `src/components/features/masters/customer-phone-editor.tsx:74-75`; `src/components/shared/form-field.tsx:50-55`; `tests/e2e/support/customers.ts` `phoneInput` | SCR-27 Accessibility ("every phone input has its visible label 'Phone number n'") | The `New` badge is rendered inside the `<label>`, so a new row's accessible name is "Phone number 2New". The E2E now finds phone inputs by `input[name="phone-n"]` because the label no longer matches. | The name has a stray word, and no test proves the phone inputs are labelled any more. | Render the badge outside the label, or `aria-hidden` with a space. Return the locator to `getByRole('textbox', { name: 'Phone number 2', exact: true })`. |
| SQR-15 | Minor | `src/server/views/schemas/customers.ts:61-92` | Input validation (coding standards §3); AC-9 strict schemas | The `phones` array and its strings are unbounded until after the transform. The five details and the phone entries accept control characters, including `\u0000`. PostgreSQL TEXT rejects `\u0000`, which is likely a 500 unless the database layer maps it. A newline inside an entry also hits SQR-04. | Admin-only, so low risk; a 500 rather than a 422. | `.max(PHONES_MAX_COUNT * 2)` (or similar) on the raw array. Refuse control characters as the Short name rule does, with ux-expert words. |
| SQR-16 | Minor | `src/server/services/customer-service.ts` `change`, `writeDetails` | Concurrency | The phone list is replaced whole with no version check. Two Admins who both edit numbers: the second silently drops the first's. | A rare lost update. It is the same last-writer-wins as the other fields. | A later hardening: send the `phones` the page started from, and refuse 409 if the stored list differs. Record it as tech-debt if not done now. |
| SQR-17 | Minor | `src/components/features/masters/use-customer-page.ts:61, 101-103` | AC-10 ("after Save focus goes to the success notice"); SCR-27 "Saved, Customer added" | After an add, the page opens with the "was added" notice (`?added=1`), but `noticeFocus` starts at 0, so focus is not moved to it. | A keyboard user lands at the top of a new page, and the polite status may be missed. | Start `noticeFocus` at 1 when `initialNotice` is set. Assert focus in the add E2E. |
| SQR-18 | Minor | `src/lib/masters/customer-record-form.ts:172-178` | Error mapping | `serverRecordErrors` maps `phones.<i>` to the i-th non-empty, non-removed row. The server indexes the canonical list after repeats are dropped, so with a repeated row the message lands on the wrong row. | A rare mismatch; the client rule normally catches the problem first. | Map against `keptPhones`-order rows: de-duplicate the `sent` rows by trimmed text first. |
| SQR-19 | Minor | `src/components/features/masters/customer-action-bar.tsx:26` | ux-spec 7.3.1 (pressed look, DEF-010) | `preventDefault()` on `mousedown` keeps focus in the field as intended. Keyboard activation (no `mousedown`), touch (the click still fires) and screen-reader activation (which dispatches `click`) are unaffected; the button still takes focus from Tab. In **Firefox**, a prevented `mousedown` also suppresses `:active`, so the pressed fill may not show. Firefox is not in the E2E projects. | The pressed state may be invisible in Firefox only. | Check in Firefox. If it is confirmed, keep the handler and draw the pressed look from a `data-pressed` set on `pointerdown` and cleared on `pointerup` or `pointercancel`. |
| SQR-20 | Info | — | Security | Good practice to keep: role before read on both pages; strict in and out schemas; fixed refusal sentences; field names only in the audit state; the phone repository on the blocked list; canaries in all five details and a phone, with a positive control; no dynamic SQL. | — | — |
| SQR-21 | Info | migration header; PR Dev Record | AC-8, DL-746 | Before the PR is marked ready: the `audit_log` row count on each set-up (count only) for the index build, and the re-stamp of `20261213100000_customer_master_details` after the newest `master` migration. Both are owner actions, not tests. The delta review checks the re-stamp is a rename only. | — | Record both in the Dev Record. |
| SQR-22 | Info | `customer-record-texts.ts:26, 73`; `customer-new-screen.tsx:121` | Standards (cross-reference) | `LOADING_CUSTOMER` and `SAVED_WARNINGS_TITLE` are unused. The New page's card title counts empty rows ("Phone numbers (1)" for an empty row), while edit mode counts non-removed rows. | — | Remove or use them; count `keptPhones` on both pages. |
| SQR-23 | Info | `tests/integration/masters/customer-details.test.ts:175-187` | AC-4 testing notes | The latest-entry read is shown hidden by a later **edit** only. Reset, import update and default propagation (I-15) are covered by construction (any later entry), but none is exercised. | — | Optional: add a reset and a Process Master default change to that case. |
| SQR-24 | Info | `tests/e2e/customers.spec.ts:189-224`, `customers-focus.spec.ts:38-56` (`1c0e3023`) | Test integrity | Several mouse `click()` calls were changed to `pressWithKeyboard` to get past the lost-click fault, before `dd621acb` fixed it. **Not a weakening of what is asserted**: the dedicated pointer case with `delay: 150` (`customers.spec.ts:240-257`) now covers the mouse path, as ux-spec 0.49 (c) asks. The other E2E edits follow real behaviour changes, not relaxed expectations: the dialog became a page, the form is now behind `?edit=1`, `phones` replaced `phone`, and the read-after-add focus tests were removed with the flow. The exceptions are SQR-01, SQR-09 (d) and SQR-14. | — | Optionally restore one mouse press in the refusal case, now that the bar keeps the click. |

<details><summary>Detailed notes and code suggestions</summary>

### SQR-01

**Current** (`tests/e2e/support/customers.ts:25`)
```ts
export const PHONE_LIMIT = 'You can keep up to 10 phone numbers for one customer.';
```
**Suggested**
```ts
export const PHONE_LIMIT = 'A customer can have up to 10 phone numbers.'; // = PHONES_LIMIT_MESSAGE, ux-spec SCR-27
```

### SQR-02

**Current** (`customer-action-bar.tsx:22`)
```tsx
<div role="region" aria-label={CUSTOMER_ACTIONS_LABEL} className="sticky bottom-0 z-(--z-bar) ...">
```
**Suggested**
```tsx
<div role="region" aria-label={CUSTOMER_ACTIONS_LABEL} data-sticky-bar="bottom" className="sticky bottom-0 z-(--z-bar) ...">
```
Test: at 360x800 in edit mode, `await rateInput(page, customer, LAST_RATE).focus()`. Then assert `inputBox.y + inputBox.height <= barBox.y`.

### SQR-03

The page arms `beforeunload` only, and asks only from its own Cancel and breadcrumb. `installLeaveGuard` (`src/lib/estimates/leave-guard.ts`) already solves internal links (capture phase, before Next's `Link`) and Back (the extra history entry), and it is unit-tested with plain event targets. Wire it while `dirty`, with `ask` opening the existing `LeaveFormDialog`. Tests: in edit mode with an address typed, (1) click the side-menu "Process master" link and expect `Leave without saving?`; (2) `page.goBack()` and expect the same; (3) Keep editing keeps the text.

### SQR-04

**Suggested** (`customer-details.ts`), with words from the ux-expert
```ts
const PHONE_SEPARATOR = /[,;/\r\n]/;
export function phoneEntryProblem(value: string): string | null {
  const number = value.trim();
  if (number.length > PHONE_MAX_LENGTH) return tooLongMessage(PHONE_MAX_LENGTH);
  return PHONE_SEPARATOR.test(number) ? PHONE_ONE_PER_ROW_MESSAGE : null;
}
```
Test: `canonicalPhoneList(rows)` equals `splitPhoneList(joinedPhones(rows))` for every accepted `rows`. Property test or table.

### SQR-05

**Current** (migration step 3)
```sql
regexp_replace(p."piece", '^\s+|\s+$', '', 'g') AS "number",
```
One option is to make TypeScript match the SQL (no migration change):
```ts
const ASCII_SPACE = /^[\t\n\v\f\r ]+|[\t\n\v\f\r ]+$/g;
const number = entry.replace(ASCII_SPACE, '');
```
The resync script's copy follows the same rule. Add the NBSP, tab and NBSP-only cases to `PLANTED`, so the mandatory test proves equality on them.

### SQR-06

Choose the notice on the server:
```tsx
initialNotice={query['added'] === '1' ? (differCount(customer.rates) === 0 ? customerAddedNotice(customer.name) : customerAddedWithRatesNotice(customer.name)) : null}
```
`customerAddedWithRatesNotice` takes the ux-expert's words.

</details>

## Keyboard and screen reader: the shared `CustomerActionBar` and `onMouseDown`

- **Keyboard:** unchanged. Tab reaches Cancel and the primary button. Enter and Space fire `click`, and no `mousedown` is involved. The focus ring shows as before.
- **Screen readers:** NVDA, JAWS and VoiceOver activate through `click` (sometimes with synthetic `mousedown` and `mouseup`). A prevented `mousedown` only stops the focus move, so activation still happens.
- **Touch:** the compatibility `mousedown` is prevented, the `click` still fires, and the soft keyboard stays up. This is acceptable.
- **The region:** `role="region"` with `aria-label="Customer actions"` and a non-live status line are correct. Announcing "You have unsaved changes." on every keystroke would be noise.
- **Gaps:** the bar is not measured (SQR-02), and the pressed look may be lost in Firefox (SQR-19).

## Issues for other roles

- **solution-architect:** `POST /api/v1/customers` now accepts `rates` (DL-754, the drawn editable card on New). That changes the API contract, and it is not in sizing r7 or ADR-023. Record it in the 14.05 docs PR (contract, the 409 `RATES_CHANGED` on create, and the audit entry that lists the created values).
- **ux-expert:** words are needed for SQR-04 (a separator in one phone row), SQR-06 (added with rates of its own) and SQR-15 (control characters). SQR-07 and SQR-08 each need a ruling: the summary or the first field for focus, and the Loading state on a server-read page (TD-06).
- **product-owner and master:** SQR-07 and SQR-08 are classed Major on the ground that the build follows recorded portal patterns. If master reads them as "AC not met", they are Critical.

## Previous Findings (re-review only)

None. This is the first review. The delta review at merge (DL-747 (5)) reads every commit after `e2108edc` and the re-stamped migration (a rename only). Because SQR-05 may change the migration's content, that part is reviewed in full (DL-747 (6)).

## Hand-off

- Status: COMPLETE (review). Tests not run, as briefed; the CI result of record is the orchestrator's, and SQR-01 predicts one red E2E case at all three widths.
- Artefacts written: `docs/06-reviews/AQP-582/combined-security-quality.md` (branch `docs/AQP-1-records-u`, committed, not pushed).
- Jira / GitHub updates: none, as briefed. The orchestrator relays the review to PR #1101 (COMMENT, single-token) and to Jira AQP-582.
- Verdict: **REQUEST CHANGES**. Blocker 1 (SQR-01), Critical 2 (SQR-02, SQR-03), Major 6 (SQR-04 to SQR-09), Minor 10 (SQR-10 to SQR-19), Info 5 (SQR-20 to SQR-24).
- Open questions: the ux-expert words for SQR-04, SQR-06 and SQR-15; the rulings or fixes for SQR-07 and SQR-08.
- Risks raised: none new. SQR-05 touches the migration's content, so the fix must land before any persistent database runs it (DL-746 (4)).
- Recommended next agent: developer. Fix SQR-01 to SQR-06 and SQR-09 on the draft, with the ux-expert asked in parallel for the words and the two rulings. Then the delta review.
