# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Delta review 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), delta review after the one combined security-and-quality review (CLAUDE.md §9 (2), DL-747) |
| Review round | 2 (delta 1) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (draft) |
| Previous report | `docs/06-reviews/AQP-582/combined-security-quality.md` (commit `ba493390`, at `e2108edc`) |
| Delta reviewed | `e2108edc..7a1009a7` (14 commits), head `7a1009a7` |
| Base (`master`) | `4f1be5cd2cb84418c56a9954c7120e904094f7e7`. It is still the merge base: no rebase and no re-stamp in this delta |
| Delta size | 35 files, +659 / -142. That is about 13 % of the reviewed diff (+4,924), under DL-747's one-third line. The migration content changed (`7ad824f9`), so under DL-747 (6) the migration and the resync script were re-read **in full** |
| Date | 2026-12-13 |
| **Verdict** | **REQUEST CHANGES** |

## Summary

Most of the fixes are good, and several are better than I asked for:

- The SQL trim now matches `String.prototype.trim` character for character.
- The separator and control-character rules are one shared function, used by the form, the route and the schema.
- The leave dialog now goes through the portal's own guard and registry.
- The new tests are real: a geometry check for the sticky bar, accessible-description checks, a log canary that also covers the refused path and NUL, and a 300 ms Loading test with a held route.

I found no weakened test. Every changed assertion is a deliberate move to the new rule: the first field became the error summary, as ux-spec 0.50 SQR-07 says, and the audit "before" side lost its field names, as SQR-10 says.

**One Critical remains: SQR-03 is only partly fixed. Browser Back still leaves the edit page without asking, and the typed changes are lost.** The side menu, the top bar, the breadcrumb and Sign out now ask. But the customer page installs the guard only after the form becomes dirty. That is after the save gate has already sent its only "dirty" notice, so the guard never pushes its extra history entry. Back then leaves the page. The developer's new E2E case `customers.spec.ts:586-610` asserts exactly this and should fail at line 602. The E2E result is pending CI run 49161964624; the orchestrator will relay it.

CI on `7a1009a7` is also incomplete: Stage 7 (dependency audit) failed. That is the unzipper advisory of DL-756, which has nothing to do with this PR. But the failure skipped stages 8 to 11b: the build, the migrations and drift check, **the integration tests (which include the migration test with the new NBSP, BOM, tab and ideographic cases)**, changed-code coverage and the JS budget. So the migration change is proven by reading only, not by CI.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 1 (SQR-03, carried, partly fixed) |
| Major | 0 |
| Minor | 4 (SQR-16 and SQR-19 carried as agreed; new SQR-25, SQR-26) |
| Info | 4 (SQR-23 and SQR-24 left as agreed; new SQR-27, SQR-28) |

SQR-21 (the owner's actions) moves to the Dev Record at merge, as agreed. It is counted under "left as is", not as open.

## 1. The migration and the resync script, re-read in full (DL-747 (6))

Files: `prisma/migrations/20261213100000_customer_master_details/migration.sql` (whole file at `7a1009a7`) and `scripts/sql/cr04-phone-resync.sql` (whole file).

| Check | Result | Evidence |
|---|---|---|
| Expand only (DL-746 (6)) | **Pass.** Five nullable `TEXT` columns, one new table, one index, grants. No drop, no rename, no `NOT NULL` on a column that holds rows, no length bound. `customers.phone` is untouched (copy, not move) | migration.sql:1-20, 33-66, 82 |
| One transaction, all or nothing | **Pass.** `BEGIN;` first and `COMMIT;` last (DEF-163). A failure anywhere rolls back the whole file | migration.sql:32, 84 |
| Idempotent | **Pass.** The migration runs once under `_prisma_migrations`. A second run fails inside the transaction at `CREATE TABLE` and changes nothing. The resync replaces each selected customer's list from `customers.phone`, which it never writes, so a second run gives the same rows | migration.sql:32-84; resync.sql:12-14, 18-41 |
| The trim matches TypeScript (SQR-05) | **Pass.** The class `[\t\n\v\f\r    -     　﻿]` is exactly ECMAScript WhiteSpace (TAB, VT, FF, SP, NBSP, ZWNBSP, and Zs: U+1680, U+2000-U+200A, U+202F, U+205F, U+3000) plus LineTerminator (LF, CR, U+2028, U+2029). That is the set `String.prototype.trim` removes. U+180E is rightly absent (it left Zs in Unicode 6.3). The ARE escapes `\v`, `\f` and `\uXXXX` are valid inside a bracket expression. The code points match on a UTF-8 database, which this one is. Migration step 3 and the resync use the same text, byte for byte | migration.sql:61, 72; resync.sql:27 |
| The CHECK against existing data | **Pass, cannot abort the copy.** `ck_customer_phones_number_not_blank` is now `"number" !~ '^[class]*$'`. Step 3 keeps only pieces whose trimmed value is not `''`, so every inserted value holds at least one character outside the class and meets the CHECK. At run time the app's empty check is `trim() === ''` on the same set, so the CHECK and the app agree. A value of only U+200B passes the CHECK; the app refuses it as a hidden character (`HIDDEN_OR_CONTROL`), so nothing can be stored that the page cannot show | migration.sql:61, 74-79; `customer-details.ts:29, 91-96` |
| Split, order, repeats, deleted customers | **Unchanged, pass.** `[,;/\r\n]+` with ordinality; the first copy of an exact repeat is kept; positions are renumbered 1..n; deleted customers are included | migration.sql:66-80 |
| Grants | **Unchanged, pass.** `REVOKE TRUNCATE`, `GRANT SELECT, INSERT, UPDATE, DELETE` to `accucut_app` | migration.sql:63-65 |
| Rollback note | **Unchanged, pass.** The statements are in the right order. The note says the last statement must carry the final re-stamped name (SQR-21 owner action) | migration.sql:22-31 |
| Resync script | **Pass.** `cr04.rollback_time` is required (`current_setting` without `missing_ok` raises an error, so a run without it changes nothing). Temp table `ON COMMIT DROP`; delete and re-insert per changed customer; a customer whose phone became NULL ends with no rows, which is right. One transaction | resync.sql:7-16, 18-43 |
| Test of the new trim | **Present, not yet run by CI.** PLANTED gains INV16 (tab), INV17 (NBSP, NBSP-only piece, repeat), INV18 (BOM), INV19 (ideographic and em/thin spaces). The mandatory test compares the SQL copy with `splitPhoneList` on the same strings, so these cases prove equality. Stage 11 did not run on `7a1009a7` (see CI) | `customer-master-migration.test.ts:54-58, 189` |

Ruling: the migration is safe to keep as is. **Its proof is the Stage 10 and Stage 11 run, which must be green on the head that merges.**

## 2. Each finding of the first review

| ID | Sev. (round 1) | Status | Evidence at `7a1009a7` | Tests (no weakening found) |
|---|---|---|---|---|
| SQR-01 | Blocker | **Closed** | `tests/e2e/support/customers.ts` `PHONE_LIMIT = PHONES_LIMIT_MESSAGE` (imported from the product), so the test cannot drift from the text | `customers.spec.ts:510-523` also asserts the accessible description |
| SQR-02 | Critical | **Closed** | `customer-action-bar.tsx:22` `data-sticky-bar="bottom"` | New `customers.spec.ts` "the action bar never covers the focused field": at 360 x 640 it tabs to the last rate input on edit and on New, and asserts that the field ends above the bar's top. A real geometry test |
| SQR-03 | Critical | **Open, partly fixed (Critical)** | Side menu, top bar, breadcrumb (capture-phase click of `installLeaveGuard`), Sign out (`registerLeaveGuard` → `mayLeave`) and Cancel now ask; `confirmLeave`/`keepEditing` are correct, including the dialog's close after "Leave without saving" (`use-customer-page.ts:172-188`). **Back does not ask**: see SQR-03 below | `customers.spec.ts:586-610` is the right test and should fail at line 602 |
| SQR-04 | Major | **Closed** | `customer-details.ts:38, 41, 91-96`: a row holding `,` `;` `/` CR or LF is refused as typed, never split or cut. The form (`recordProblems`), the route (`schemas/customers.ts` via `phoneEntryProblem`) and the import share one function. Words match ux-spec 0.50 | Unit: route cases for comma, semicolon, slash and line break, each on `phones.<i>`; E2E `customers.spec.ts` "a phone row holding two numbers is refused as typed" (blur message, summary, value kept, then saved as two rows) |
| SQR-05 | Major | **Closed** (CI proof pending) | Section 1 | INV16-INV19 |
| SQR-06 | Major | **Closed** | `[id]/page.tsx:36` passes `differCount(customer.rates)` (server, saved rates); `customer-texts.ts:61-70`. Words match ux-spec 0.50 exactly, for 0, 1 and 2 or more | Unit `customers-texts.test.ts` (0, 1, 2); E2E asserts all three notices, including "typed equal to its default is not one" |
| SQR-07 | Major | **Closed** | `use-customer-page.ts:85-89` and `customer-new-screen.tsx:45-49` focus `ERROR_SUMMARY_ID`; `ErrorSummary` and `Notice` take an optional `focusId` (`error-summary.tsx`, `notice.tsx`). Focus runs in `useFocusOnRefusal`'s effect, after the render that draws the summary. **The shared change is safe**: without `focusId` both components render exactly as before, so the six other screens that use `ErrorSummary` are unchanged. `outline-none` on a `tabIndex=-1` target is the project's pattern (sign-in, forgot and reset password, insert wizard) | `expectSummaryFocused` checks focus, the count sentence and `role="alert"`; `followSummaryLink` proves each link moves focus to its field. The changed assertions in `customers.spec.ts` and `customers-focus.spec.ts` are the ruled change (ux-spec 0.50 SQR-07), not a weakening; the DL-135 "no focus move while typing" checks stay |
| SQR-08 | Major | **Closed for merge; the remainder is now Minor SQR-26** | `use-pending-open.ts` (`useTransition` around `router.push`, `useAfterDelay` 300 ms, second press ignored); `customer-screen.tsx:57-62` replaces the list card with `SkeletonBlock rows=4`, `LOADING_CUSTOMER`, no spinner. Row, name link (plain click only; modified clicks stay the browser's, `customer-list.tsx:57-64`) and pencil all use it. No `loading.tsx`, so TD-06 holds. `screen-states.ts` now proves the state | E2E holds the page's route, asserts `aria-busy`, the hidden text, the header and no search box, then releases it |
| SQR-09 | Major | **Closed** | (a) `masters-table-actions.spec.ts:145` makes the customer with 10 phones; (b) "Delete on a row opens only its own dialog"; (c) `customers-routes.test.ts` "puts no customer value into the log": accepted, refused and NUL requests, checked against debug, warn and error; (d) see the ruling below | — |
| SQR-10 | Minor | **Closed**, new wording question SQR-25 | `audit-events.ts:383-397, 470-482, 629`: field names only on the after side; `master.restored` reads "Restored by import. Fields the file changed: …" or "Restored by import." as SCR-16 says | `customers-audit-details.test.ts`: the before-side changes are the fix itself |
| SQR-11 | Minor | **Closed** | `customer-record-texts.ts:91-92`; `customer-confirm-dialogs.tsx:38` | Unit asserts the exact sentence |
| SQR-12 | Minor | **Closed** (landed in `bec12caf`, whose message names only SQR-08; confirmed) | `customer-list.tsx:149, 162` `group` + `group-hover:bg-surface-2 group-focus-within:bg-surface-2` on the sticky cell; `TableActionsCell` merges `className` after `bg-surface` (`table.tsx:101`) | — (visual) |
| SQR-13 | Minor | **Closed** | Undo disabled and described at the limit (`customer-phone-editor.tsx:45-53, 68`); guard in `undoRemove` too (`use-customer-record-form.ts:131-133`); Add described by `PHONES_LIMIT_ID`, double `aria-disabled` removed; list error has the alert icon | E2E: `toHaveAccessibleDescription(PHONE_LIMIT)` on Add and Undo, Undo disabled after remove + add at 10 |
| SQR-14 | Minor | **Closed** | Badge `aria-hidden` (`customer-phone-editor.tsx:77`); `phoneInput` now finds by role and exact accessible name, which also proves the label | — |
| SQR-15 | Minor | **Closed** | `HIDDEN_OR_CONTROL` shared (`customer-details.ts:29`); address allows CR/LF only; name checked before canonicalising (`schemas/customers.ts:31-35`); e-mail keeps its format sentence; `phones` `.max(100)` with the 10-limit sentence (`schemas/customers.ts:87-91`). All nine sentences match ux-spec 0.50 | Unit: 11 route cases (NUL in name, type, country, GSTIN, e-mail, address, phone; LF in name; tab in state; ZWSP in pincode; 101 rows) |
| SQR-16 | Minor | **Left as is, agreed**: GitHub tech-debt #1103 | — | — |
| SQR-17 | Minor | **Closed** | `use-customer-page.ts:80` starts `noticeFocus` at 1 when the page opens with the added notice | E2E asserts the notice's container is focused |
| SQR-18 | Minor | **Closed** | `customer-record-form.ts:174-181` numbers rows as the server reads them (empty and repeated dropped) | Unit "SQR-18" case |
| SQR-19 | Minor | **Left as is, agreed**: manual Firefox check of `:active` on the bar's buttons before G8 | — | — |
| SQR-20 | Info | Unchanged | — | — |
| SQR-21 | Info | **Left as is, agreed**: owner actions (audit_log row count; re-stamp; rollback note name) go to the Dev Record at merge | — | — |
| SQR-22 | Info | **Closed** | `SAVED_WARNINGS_TITLE` removed; phone count uses `keptPhones` on edit and New (`customer-page.tsx:205`, `customer-new-screen.tsx:121`) | — |
| SQR-23, SQR-24 | Info | **Left as is, agreed** | — | — |

### Rulings on the declared deviations

- **SQR-08 partial: accepted for merge, the rest recorded as Minor SQR-26.** The drawn Loading state is built as ux-spec 0.50 asks: after 300 ms, in place of the list card, four rows, `aria-busy`, the hidden "Loading customer", no spinner, and TD-06 kept. The missing part is one error path. ux-spec 0.50 says "a failed read shows the list again with its own error"; the build shows the route's `error.tsx` (`RouteLoadError`, its own retry). Nothing is lost, the state is accessible, and it is the same state a direct link to the page shows. Under the "build must match design" rule this is still a defect against the spec, so it is not waived. It goes to the hardening window, unless the ux-expert rules `error.tsx` acceptable and amends 0.50.
- **SQR-09 (d): accepted. My "count of 10" was wrong.** Code and Name are required, so they can never say "Not entered". The slots that can are the seven other details plus the phone card. That is the developer's count, and each is now asserted on its own `dd` (`customers.spec.ts` "a customer with only a Code and a Name …"; the read-only case checks Address, E-mail and GSTIN individually).
- **SQR-12 in `bec12caf`: confirmed** (see the table).

### ux-spec 0.50 wording (`108befbc`): the build uses it

- **SQR-04**: `Enter one phone number per row. Use Add phone number for the next one.` (`customer-details.ts:38`). It shows on blur and on Save, blocks Save, and the API answers 422 on `phones.<i>`. **Match.**
- **SQR-06**: all three notices are exact, and the server picks the one to show from the saved rates. **Match.**
- **SQR-15**: `Enter the <field> without line breaks, hidden characters or other control characters.` for customer name, customer type, state, pincode, country and GSTIN (lower case, as the spec says). The short name keeps its own sentence, which is unchanged. The e-mail keeps `Enter an e-mail address like name@company.com.` The address sentence is exact. The phone control sentence is exact. More than 10 entries gives a 422 with `A customer can have up to 10 phone numbers.` **Match.**

## 3. Findings

### SQR-03 (carried): Critical: Back still loses typed changes on the edit page

- **Where:** `src/components/features/masters/use-customer-page.ts:102-125`, with `src/lib/estimates/leave-guard.ts:240-254` (`tryArm`, line 243) and `:560-570` (install).
- **AC:** AC-5, "Leaving with unsaved changes asks `Leave without saving?`".
- **Issue:** the guard asks on Back only from its own extra history entry, which `tryArm()` pushes. `installLeaveGuard` does not call `tryArm()` when it is installed. It arms only from `gate.subscribe` (a change of what is dirty), from `committed()`, from a traversal, or from a step. The customer page runs the effects in this order: `gate.mark('customer','form', dirty)` notifies the gate, which has no subscriber yet. Then the second effect, keyed on `dirty`, installs the guard. No further notice comes while the form stays dirty, and the page never calls `handle.committed()`. The estimate page does call it, from an effect on the router path (`estimate-workspace/leave-guard.tsx:108`). So no entry is pushed, and the first Back is a plain traversal to the list. Next draws the list, and what was typed is gone without a question.
- **Impact:** an Admin who types in the edit form and presses Back (or a phone's back gesture) loses every change, and nothing tells them. This is the AC-5 data-loss case SQR-03 was raised for.
- **Second, latent fault:** the effect also removes the guard as soon as the form is clean again (after a save, a Cancel or a reset). If the guard had armed, its extra entry would be left on the history with no listener, and the next Back would be a dead press on the same address. The estimate guard avoids this by staying installed and passing the press on (`win.history.back()` when nothing is unsaved, leave-guard.ts:497-501).
- **Fix:** install the guard once for the life of the page (or of edit mode), not per dirty change. Let the gate's notices arm and disarm it, and tell it the address is committed right after install:
  ```ts
  useEffect(() => {
    const handle = installLeaveGuard({ env: { win: window, doc: document }, gate, ask: (r) => askLeave(r), navigate: (href, replace) => (replace ? router.replace(href) : router.push(href)) });
    guard.current = handle;
    handle.committed();            // arms at once if the gate is already dirty
    const withdraw = registerLeaveGuard((r) => askLeave(r));
    return () => { withdraw(); handle.remove(); guard.current = null; };
  }, [gate, router]);
  ```
  `askLeave` already lets a clean page go at once (`if (!dirty) return request.proceed()`). Check that `dropEditFromAddress()` (a `replaceState`) runs while the guard's entry is not on top, or route it through the router so `committed()` sees it.
- **Test that catches it:** `customers.spec.ts:586-610` as written. Add one case: type, Save, then Back once, and assert the page reaches the list in one press (no dead press).

### SQR-25: Minor (new): "Fields given" is a string the spec does not have

- **Where:** `src/server/services/audit-events.ts:384-386, 473`.
- **Issue:** an add's entry now reads `Not added → <Name> (<Code>). Fields given: Address, Phone numbers`. ux-spec SCR-16 "Customer entries" and "Field names" say that an add names its fields, but they give words only for "Fields changed" and "Fields the file changed". "Fields given" is new copy, invented in the build.
- **Impact:** the audit log shows unreviewed wording, and the "Field names" list is closed by the spec.
- **Fix:** ux-expert confirms "Fields given" (or gives the words) in SCR-16; the developer aligns. No code risk.
- **Test:** `customers-audit-details.test.ts` "reads an add … Fields given" pins whatever is ruled.

### SQR-26: Minor (new, from SQR-08): a failed read on opening does not show the list again

- **Where:** `src/components/features/masters/use-pending-open.ts`; `src/app/(portal)/masters/customers/[id]/error.tsx`.
- **Issue:** ux-spec 0.50 SQR-08 says "until the customer page arrives or the answer is a refusal (403 goes to SCR-26 as before; a failed read shows the list again with its own error)". The build shows the route's `error.tsx` instead.
- **Impact:** UX only. The Admin sees a correct error state with a retry, on the customer's address and not on the list. Nothing is lost.
- **Fix:** either the ux-expert accepts `error.tsx` for this path and amends 0.50, or, in the hardening window, the list catches the failed navigation and shows its own error notice.
- **Test:** an E2E that fails the held route with 500 and asserts the list's error, or the ruled state.

### SQR-27: Info (new): legacy values the new rules refuse will block an unrelated save

- **Where:** `src/lib/masters/customer-record-form.ts:114-128` (`recordProblems` checks every kept row and detail, changed or not); migration step 3 keeps interior characters as they are.
- **Issue:** a legacy phone piece with an interior tab or zero-width character, or a legacy name with a format character, is now refused on the form. An Admin who edits only the address then cannot save until they fix that row or name. The message is under the field and the summary links to it, so the behaviour is correct, and the route checks only what changed.
- **Impact:** low. It is a surprise on first edit, with no data loss.
- **Recommendation (owner action, SQR-21 list):** before the PR is marked ready, the owner runs a count-only query on each set-up for `customers.phone` and `customers.name` matching `[\p{Cc}\p{Cf}]` (excluding CR and LF in the phone). If any rows match, the delivery lead is told before go-live.

### SQR-28: Info (new): CI on `7a1009a7` did not reach the stages that prove the migration

- Stage 7 failed. That is the dependency audit and the unzipper advisory re-widened on 11 December (DL-756, G8-C-AUDIT-UNZIPPER), not this PR. Stages 8 to 11b were skipped: licence, build, migrations on an empty database with the drift check, integration tests (the migration and resync tests), changed-code coverage and the JS budget. Stages 1 to 6 passed: secret scan, data-file check, lint, type-check and unit tests with coverage.
- **Condition:** the head that merges must have stages 9 to 11b green. That needs the DL-756 fix PR on `master` first, or the delivery lead's word on the audit. A verdict on this delta does not stand in for that run.

## 4. New Blocker, Critical or Major from the fixes

- **SQR-03's Back path** stays Critical (above). It is the old finding, not a new one; the fix did not reach it.
- **Shared components** (`error-summary.tsx`, `notice.tsx`): only an optional prop was added, and no other caller changed. No regression.
- **`usePendingOpen`**: a modified or middle click keeps native behaviour. A plain click on the name no longer also fires the row handler (`rowClick` ignores `a, button`). A second press while the page is pending is ignored. No new issue. When the list card is swapped for the skeleton, focus falls to `body` until the page arrives. That matches every other server-read navigation in the portal, so I raise no finding.
- **Stricter rules on legacy data:** SQR-27 (Info).
- No new security issue. The role checks, strict schemas, audit state and cost confidentiality are untouched by the delta. The log canary now covers the refused and NUL paths too.

## 5. CI result

CI run 49161964624 on `7a1009a7`, read with `gh run view` (read only): "Stages 1 to 11b" **failed at Stage 7** (dependency audit; DL-756). E2E shards 1 to 5: **pending CI run 49161964624; the orchestrator will relay it.** If the E2E case `customers.spec.ts:586-610` passes, SQR-03 is re-examined in a one-line amendment.

## Issues for other roles

- **developer:** SQR-03 (Back); SQR-25 after the ux-expert's word; SQR-26 in hardening unless ruled.
- **ux-expert:** SQR-25 (words for an add's field list in SCR-16); SQR-26 (accept `error.tsx` for a failed read on opening, or keep 0.50).
- **orchestrator / master:** SQR-28 (no merge on a head whose stages 9 to 11b have not run green); SQR-21 and SQR-27 owner actions in the Dev Record.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-582/delta-1.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only: `gh run view 49161964624`
- Open questions: SQR-25 and SQR-26 wording/rulings (ux-expert)
- Risks raised: none new (SQR-28 depends on DL-756 / RISK-041)
- Recommended next agent: developer, to fix SQR-03 Back (install the guard once and call `committed()`), then a delta review 2 of that commit only, plus a CI run with stages 9 to 11b green
- Verdict: **REQUEST CHANGES**. Open: Critical 1 (SQR-03), Minor 4 (SQR-16, SQR-19, SQR-25, SQR-26), Info 4 (SQR-23, SQR-24, SQR-27, SQR-28). Closed in this delta: SQR-01, 02, 04 to 15, 17, 18, 22.

**Amendment 1 (2026-12-13, E2E of CI run 49161964624 relayed by the orchestrator):** Stage 12 failed at all three widths, retries included, in three cases of `customers.spec.ts`. (1) `:586` fails at line 602 because Back does not ask, which confirms SQR-03 (Critical). (2) `:494` fails at line 519 because the locator "Remove phone number 1" also matches "…10"; the SQR-13 test needs `exact: true`, which is a test fault. (3) `:525` fails at line 533 because the one-per-row message does not show after Tab; SQR-04 is re-opened as Major until the on-blur rule of ux-spec 0.50 is shown to work. A red E2E stage blocks merge; all three are checked in delta review 2. ED-37 (`estimate-review-tree.spec.ts`, mobile, flaky) is not from this PR. The verdict stays REQUEST CHANGES.
