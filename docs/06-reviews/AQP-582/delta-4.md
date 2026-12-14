# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Delta review 4

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), delta review under DL-747 after `delta-3.md` |
| Review round | 5 (delta 4) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (draft; do-not-merge until G8, DL-734) |
| Delta reviewed | `87011440..e4f8d756`: `c19278cb`, `d70d1d43`, `7615b3e5`, merge `7ff46a1b`, `e4f8d756` |
| Merge of `master` (DL-747 (5)) | `7ff46a1b` brings `master` from `4f1be5cd` to `92c7de1c` (#1102, unzipper 0.12.5, DL-758). It changes `package.json` and `package-lock.json` only (2 files, +4 / -4), with no conflict and no migration. The newest migration on `master` is still `20261204100000`, so the PR's `20261213100000` still sorts last. The merge base is now `92c7de1c` = `origin/master` |
| Delta size | 14 files, +201 / -35 (5 source files, the rest tests and the lockfile) |
| CI | Run 49198698940 on `e4f8d756` is **fully green**. I read it with `gh run view` (read only, no wait): stages 1 to 11b succeeded, including Stage 7 (audit), Stage 8 (licences), Stage 9 (build), Stage 10 (migrations on an empty database and the drift check), Stage 11 (integration with combined coverage) and Stage 11b (JS budget). All five E2E shards succeeded. **Changed-code coverage: 95.3 % (281 of 295 executable added lines), threshold 80 %** (from the Stage 11 log) |
| Spec | ux-spec 0.52 (`cd4e6ff2`): the Added notice shows once (Back or Forward shows read-only, with focus on the h1); `error.tsx` is accepted for a failed read on opening (SQR-26) |
| Date | 2026-12-14 |
| **Verdict** | **APPROVE WITH COMMENTS** (no Blocker, Critical or Major open) |

## Summary

Every finding left in delta 3 is either closed or agreed as a follow-up. This is the first head of the PR on which the whole pipeline ran: the build, the migration with its new trim cases and the resync, the drift check, integration tests, coverage and the JS budget. All of it is green.

The nine updated integration expectations follow the product and the spec. Each "no value is kept" assertion is untouched.

The delete path decides `details: ['phones']` from the dual-written `customers.phone`. That is correct in the expand phase, and I record it as Info for the contract phase (SQR-36).

From the quality side, the PR is ready to leave draft **once the migration re-stamp and the owner's checks of SQR-21 and SQR-27 are done** (section 6).

| Severity | Open after this delta |
|---|---|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 2 (SQR-16 #1103, SQR-19 manual Firefox check) |
| Info | 5 (SQR-23, SQR-24, SQR-27 owner query, SQR-35 #1104, new SQR-36) |

Closed in this delta: SQR-33 (Major), SQR-31, SQR-32, SQR-34, SQR-26 (Minor) and SQR-28 (Info). SQR-21 stays with the Dev Record, as agreed.

## 1. Delta 3's findings

| ID | Status | Evidence at `e4f8d756` | Tests |
|---|---|---|---|
| SQR-33 (Major) | **Closed** | `customers-error-pages.test.ts:45-86`. The filter now takes `customer-*`, `use-customer*` and `use-customers*`, plus `use-edit-in-address.ts`, and asserts that the three named files are in scope. `breaksTheAddressRule` lets the one file make exactly `get('edit')` and `get('added')`. Any other read fails: a third key, `added2`, a stored `useSearchParams()` handle, or a bare call. Any other customer file fails on any `useSearchParams` or any `get('added')`. `customerCreatedNotice` stays banned everywhere | A second test proves the rule catches what it is for: 11 cases, positive and negative. The `added` read is allowed because it can only **suppress**. `arrivalNotice(null, '1')` gives no notice (`leave-guard-customer-page.test.ts`), so the address alone can never make the notice appear (QLT-03 intent kept) |
| SQR-31 | **Closed; the risk is disproved by a test that waits** | No product change. The E2E waits for the refresh's own RSC `GET` (the page path, `rsc: 1`, not a prefetch) and two frames. Then it asserts the plain URL and the guard mark in `history.state` (`'leaveGuardEntryAbove'` = `GUARD_MARK`, `leave-entry-mark.ts:9`), and that a reload is read-only with the saved address as text | E2E "SQR-31: after a Save, once the refresh has landed …", green at three widths. My concern in delta 3 came from reading Next's source. This test is the evidence that settles it |
| SQR-32 | **Closed** | `customer-leave-address.ts:11-17` `arrivalNotice`; `use-edit-in-address.ts:24-28` `useArrival`; `use-customer-page.ts:64-69, 85, 106-108`. The notice and its focus come from the arrival only. The strip effect keys on `arrival.notice`, so a restored page strips nothing and announces nothing. This matches ux-spec 0.52 | E2E "the 'was added' notice shows once": arrival notice with focus, then side menu, Back, and Forward plus Back again. Each time the page is plain and read-only, with no notice and focus on the h1. Unit truth table for `arrivalNotice` |
| SQR-34 | **Closed** | `app-shell.tsx:89-104, 121-126`: `closedByRoute` is set in the same render-time branch only when the drawer was open, cleared on the next open, and read once in `onCloseAutoFocus`. When set, the close keeps focus where the route effect put it. Normal link choice is unchanged: `chooseLink` has already closed the drawer before the path changes, so the flag is not set. The setState calls stay guarded by `drawerPath !== pathname`, so there is no loop | E2E "SQR-34: leaving a dirty form through the menu drawer …", at the two drawer widths (skipped on desktop, rightly): the drawer is hidden, the h1 has focus and the menu button does not. The QLT-02 and QLT-56 drawer cases stay green |
| SQR-28 (Info) | **Closed** | Run 49198698940: stages 7 to 11b green (see the header). This includes the migration test's INV16 to INV19 (SQL trim equals `String.prototype.trim`), the resync tests and the drift check | — |
| SQR-26 (Minor) | **Closed by ruling** | ux-spec 0.52 accepts `error.tsx` for a failed read on opening | See section 4 |

## 2. The integration test updates in `e4f8d756`

These cases had not run in CI since the first fixes (SQR-28). They had gone stale against the CR-04 audit shape. Each change follows the product, and the strength of each assertion is kept:

| File | Change | Faithful? | Weakened? |
|---|---|---|---|
| `js-budget.test.ts` | "24 rows" becomes "25 rows" in three places | Yes. The route list in the same test already names 25 routes, including `/masters/customers/new` and `/masters/customers/[id]` | No. The per-route `pass` checks are unchanged |
| `customers.test.ts` (add) | `contact: ['phone','email']` becomes `contact: [], details: ['email','phones']` | Yes. Under AC-7 the fields held are named in `details`, in the order of `CUSTOMER_AUDIT_DETAILS` (`customer-details.ts:264`). `contact` is the legacy key, written as `[]`. The order and the words show as "Fields given: E-mail, Phone numbers", which ux-spec 0.51 SCR-16 confirms | No. **`not.toContain('invented.example.test')` and `not.toContain('555 0142')` are untouched** |
| `customers.test.ts` (rate edit) | Adds `details: []` to both sides of a `toEqual` | Yes (the strict audit shape) | No. It is still `toEqual` on the whole state |
| `customers.test.ts` (details edit) | `contact: ['phone','email','address']` becomes `details: ['address','email','phones']` on both sides | Yes. The audit state carries the fields an edit changed on both sides; the *text* shows them on the after side only (SQR-10) | No. **The `not.toMatch(/invented\.example\|Invented Road\|555 0142/)` on both texts is untouched** |
| `process-propagation.test.ts` | Adds `details: []` | Yes | No (`toEqual`) |
| `customer-delete.test.ts` | `contact: ['phone']` becomes `contact: []` plus `details: ['phones']` | Yes. See SQR-36 for where the fact comes from | No. **`before_text` not containing `555 0142` is untouched** |
| `customer-master-migration.test.ts` | `ORDER BY conname` in SQL becomes `.sort()` in JS | Yes. The expected list is in `contype:conname` order, which a SQL sort on `conname` under the database collation need not match. Sorting the same strings that are compared makes the test deterministic | No. It is still an exact `toEqual` of the whole constraint set |

## 3. SQR-36: Info (new): the delete names "phones" from the legacy column

- **Where:** `src/server/services/customer-service.ts:413` (`givenDetails(before, before.phone === null ? [] : [before.phone])`); `:166-176`; `:181` (the dual write: `phones.length === 0 ? null : phones.join(', ')`).
- **Ruling: acceptable for the expand phase, not a defect.** In the new image every phone change writes `customers.phone` in the same transaction as `customer_phones`, and writes `null` when the list is empty. So "has a number" is the same fact read from either table. The audit keeps only the field's name, never a value (the delete test's `before_text` check is intact).
- **The only divergence:** a legacy value that splits into nothing (for example `", ,"`) is non-null in `customers.phone` but has no rows. Such a delete names "Phone numbers" for a customer with no number. That is cosmetic, it names a field the legacy row did hold, and the SQR-27 count query would show whether any such row exists.
- **Contract phase (TD-CR04-1, #1005):** when `customers.phone` is dropped, this line must read `customer_phones` (the `withPhones` list). Add that line to #1005 so it is not missed. No change now.

## 4. SQR-26: closed by ruling, no E2E

ux-spec 0.52 now says what the build does, so SQR-26 is no longer a deviation. Leaving out the E2E is **acceptable**:

- The behaviour the developer describes is how the router works. Next 16.4.5 answers a failed, non-flight RSC response with a full-page navigation. The browser then loads the page document from the server, and the route's `error.tsx` handles a failed read there, exactly as it does for a direct link.
- So the client pending state adds no failure path of its own. What is left to prove is `error.tsx` itself, which `route-error-pages` and `route-error-retry` cover at unit level.
- A server fault-injection seam would be new product surface on an Admin page, to test framework behaviour. Not adding one is the right call.
- The 300 ms Loading state is E2E-tested (delta 1). The 403 path (SCR-26) is covered by the route-access tests.

## 5. Every remaining open item

| ID | Severity | Status | When |
|---|---|---|---|
| SQR-16 | Minor | Open, agreed: GitHub tech-debt #1103 (lost update on concurrent edits of the phone list) | After G8, as tech debt |
| SQR-19 | Minor | Open, agreed: manual Firefox check that `:active` shows on the action bar's buttons and on Add phone number (both cancel the mouse press) | Before G8, in the full product review |
| SQR-21 | Info | With the Dev Record at merge (section 6) | Before leaving draft |
| SQR-23 | Info | Left, agreed: optional extra cases for the latest-entry read (reset, a Process Master default change) | — |
| SQR-24 | Info | Left, agreed (note only) | — |
| SQR-27 | Info | Open, owner action: count-only query, on each set-up, of customers whose `phone` or `name` holds a control or format character (CR and LF excepted in `phone`). This also catches the SQR-36 case of a `phone` that splits into nothing | Before leaving draft |
| SQR-35 | Info | Follow-up GitHub issue #1104: the cause of the tablet reload is unproven. The revert keeps all widths green | After G8 |
| SQR-36 | Info | New, above: add the contract-phase line to #1005 | With #1005 |

## 6. Can it leave draft? What remains before merge, apart from G8

**From the quality side: yes, after items 1 to 3 below.** There is no open Blocker, Critical or Major. The full pipeline is green on `e4f8d756`. The migration has been re-read in full (delta 1) and proven by CI.

Before marking it ready:

1. **Migration re-stamp (DL-746 (4), the migration header):** rename the folder to a timestamp later than the newest folder on `master` (today `20261204100000`), and update the three places that carry the name:
   - the `DELETE FROM "_prisma_migrations"` line of the rollback note;
   - `customer-master-migration.test.ts` (its rollback and history checks);
   - any reference in the resync script or the runbook.
   Under DL-747 (5), the re-stamp commit gets a short delta review: names only, contents byte-identical (`git diff -M` should show a pure rename plus the three references).
2. **SQR-21 owner actions, written in the Dev Record:**
   - the `audit_log` row count on each set-up (a count only). If any is above about one million rows, the owner and the architect decide how `idx_audit_log_object` is built (for example `CONCURRENTLY` in a file of its own);
   - confirmation that the draft migration has run on no persistent database;
   - the rollback order and the resync script's place in the runbook.
3. **SQR-27 count query**, with the result recorded in the Dev Record (a count only, no values). If it finds any rows, tell the delivery lead before go-live: those customers' forms will ask for a fix on their first edit.
4. **Dev Record in the PR body:** the decisions above, the deviations ruled in this review cycle (SQR-08 and SQR-26 by ux 0.50 to 0.52, SQR-09 (d)), the follow-ups (#1103, #1104, #1005 with SQR-36), and the CI run of record.

Before merge (after G8, DL-734): re-stamp again if another migration reaches `master` in the meantime; run CI green on the final head; do the SQR-19 Firefox check in the full review.

## Issues for other roles

- **developer:** the re-stamp commit (item 1); the Dev Record (item 4); one line in #1005 (SQR-36).
- **owner of the shared migrations:** SQR-21 and SQR-27 counts (items 2 and 3).
- **orchestrator:** route the re-stamp commit to a short delta review 5 (DL-747 (5)).
- **qa-engineer (final review):** SQR-19 manual Firefox check.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-582/delta-4.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only: `gh run view 49198698940` (job and step results, and the changed-code coverage line of the Stage 11 log)
- Open questions: none
- Risks raised: none new
- Recommended next agent: developer, for the re-stamp and the Dev Record; then reviewer-quality for the short delta review 5 of the re-stamp commit
- Verdict: **APPROVE WITH COMMENTS**. Open: Blocker 0, Critical 0, Major 0, Minor 2 (SQR-16, SQR-19), Info 5 (SQR-23, SQR-24, SQR-27, SQR-35, SQR-36); SQR-21 is with the Dev Record. Closed this delta: SQR-26, SQR-28, SQR-31, SQR-32, SQR-33, SQR-34.
