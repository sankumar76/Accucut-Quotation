# Review Report — AQP-584 (STORY-14.03 "Customer import, password, confirm and result") — Delta review 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the first delta review of 14.03: a combined security-and-quality delta (CLAUDE.md §9 (2)) of the Confirm side of ADR-023 12.2 (option A) and the ux-spec 0.60 to 0.62 rulings |
| Review round | Delta 1 |
| PR | #1112 (draft, do not merge before G8, DL-734) |
| Commit reviewed | **`b49e9b95`** (`origin/feat/AQP-584-customer-import-confirm` = `b49e9b952a1fd7aa7c777abf5c875200043794c4`, checked with `git rev-parse` at the end of the review). The brief named local `cd36c8ec`; the 14.03 developer then pushed `b49e9b95` on top of it (focus back to Import after the dialog closes) and asked for it to be included. `cd36c8ec` itself is on origin as its parent |
| Delta reviewed | `f8d44ce7..b49e9b95`, 8 commits. `9b6bbf37`: token v=2 (the 14.02 side, written here). `a257bb31`: each row bound to the previewed action, the 30 s margin, seven previewed totals. `0113765e`: P11 sentences, nothing-to-write texts, empty password, focus after Preview again. `1c63cb13`: all six Previewed figures from the server. `330b73a9`: the 12.2.8 integration test. `4fe56018`: E2E fixes. `cd36c8ec`: token files aligned with 14.02, intents test removed. `b49e9b95`: focus to Import on dialog close |
| Delta size | 39 files, +788 / -143 |
| Release unit | One unit with 14.02 (AQP-583, PR #1106) and 14.04 (DL-735). The 14.02 half is `docs/06-reviews/AQP-583/delta-7.md`; section 6 covers how the two halves fit |
| Design of record | ADR-023 decisions 1, 3, 4, 12.1, 12.2.1 to 12.2.8 (`git show origin/docs/AQP-586-cr04-adr-023:docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md`); ux-spec 0.60 to 0.62, sections 0.11.19 to 0.11.21 and 0.11.8 (`git show origin/docs/AQP-1-records-u:docs/03-ux/ux-spec.md`); Jira AQP-584 AC-1 to AC-10 as updated on 2026-12-15; DL-765, DL-766, DL-769, DL-772; RISK-056 |
| Earlier reviews | No earlier SQR-584 report exists in `docs/06-reviews/`, so this report starts at SQR-584-01. The 14.02 reports up to `AQP-583/delta-6.md` handed SQR-583-53, 54 and 63 to this story |
| Date | 2026-12-15 |
| **Verdict** | **REQUEST CHANGES** (one Critical, two Major; CI at `b49e9b95` is red). The 12.2 write path itself is sound: I found no way for a stale or tampered preview to be written, and no unpreviewed clear outside the stated limits of the margin |

## Summary

**The Confirm side of ADR-023 12.2 is built as specified, and its core is well tested.**

- **The order of 12.2.3.** `planImport` works out each row's natural action, then applies (1) taken, (2) action changed, with `was` and `now`, (3) own customer changed or deleted, (4) the natural action. A Code is never `taken`, and `createdSincePreview` is gone.
- **The margin.** "Changed" is `updated_at` or `created_at` later than `previewedAt − CUSTOMER_IMPORT_CHANGE_MARGIN_MS`. The constant **is** `IMPORT_TRANSACTION_BUDGET.timeoutMilliseconds`, and a test pins it. The idempotency search keeps `previewedAt`.
- **409 `IMPORT_PREVIEW_CHANGED`** has exactly three sources: acknowledged counts, an `intents` length that does not fit the file, and the totals tripwire.
- **The audit's before side and the result's `previewed`** are `previewedOfClaims(claims)` of the verified token. All six Previewed figures of the card come from `result.previewed`.
- **The 12.2.8 integration test** is there with both variants, inside and outside the margin. By reading, disabling rule 2 turns both main tests red (section 3). The developer recorded no planted run.
- **Byte identity with 14.02 holds** for all four shared files. The intents test was removed with no case lost.

**But the dialog misses one rule of AC-2, two required E2E flows are missing, and CI is red on a test fault.**

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 1 (SQR-584-01) |
| Major | 2 (SQR-584-02, 10) |
| Minor | 5 (SQR-584-03 to 07) |
| Info | 2 (SQR-584-08, 09) |

- **SQR-584-01 (Critical, AC-2 not met).** The lockout message `Too many wrong passwords. Try again in 15 minutes.` has no `role="alert"`. AC-2, ux-spec 0.62 part 3 and DL-766 say it **keeps** `role="alert"`, because the box is disabled and focus cannot read it. No test asserts the role.
- **SQR-584-02 (Major).** Two E2E flows that the story's Testing Notes require are absent: the problems-only state at three widths, and a result whose skipped row carries the changed-action sentence with `Higher`.
- **SQR-584-10 (Major).** CI at `b49e9b95` is red. `customer-import.spec.ts:641` fails at 360 px on both tries, because `getByText(code).first()` picks the Added table's hidden cell rather than the visible card badge. The product is right; the test is wrong. Shard 5's 371 failures are a Turbopack crash of the web server (infrastructure; it needs a rerun).

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s4 worktree, read only: `git log`, `git diff --stat` and `git diff` of `f8d44ce7..b49e9b95` for every source and test file; in full: `customer-import-confirm-service.ts`, the plan diff and `crossReasons`, `customer-import-repository.ts` (`readAllForImport`), `customer-import-confirm-dialog.tsx`, `form-field.tsx`, the integration test's 12.2.8 block. Callers: `customer-repository.ts` (`updateCustomerDetails`, `insertCustomer`) and `prisma/schema.prisma` (`Customer`) | Every file in the delta was read. Nothing was checked out, staged or changed |
| Design of record | ADR-023, ux-spec 0.11.19 to 0.11.21 and 0.11.8, Jira AQP-584 (`getJiraIssue`, read only), DL-765, 766, 769, 772 | Sections 1 to 5 |
| Unit tests, locally | `node_modules/.bin/vitest run <file>`, one file at a time, at `b49e9b95`: `customer-import-token` (20), `confirm-plan` (21), `confirm-checks` (19), `preview-texts` (40), `result-view` (20), `confirm-dialog` (2), `confirm-hook` (31), `transaction-budget` (4) | **All 157 passed** |
| Prisma clock | Context7, `/prisma/web`: `@updatedAt` and a client-filled `@default(now())` take the application's clock | Used in SQR-584-05 |
| Byte identity and fit with 14.02 | `git rev-parse <commit>:<path>`; `git merge-tree --write-tree --name-only 35c3927c b49e9b95` (no ref or worktree change) | Section 6 |
| CI | `gh run list --commit …`, `gh run view <id> --json jobs`, `--log-failed` (read only) | Section 7 |
| Integration, security and E2E tests, locally | not run | **Not run** (no containers, no browser). The planted-defect reasoning below is from the code |

## 1. AC conformance (the parts this delta changes)

| AC | What the delta must do | Code | Test | Result |
|---|---|---|---|---|
| AC-1 | Problems-only bar: `Import 0 customers` off, the sentence as its `aria-describedby`, no tick box; summary rest `No other row is imported.` | `NOTHING_TO_WRITE` (`confirm-texts.ts`); `summaryLines` | Unit: text and `ImportBar` markup. **No E2E** at three widths | **Partial** (SQR-584-02) |
| AC-1 | No `Download the current list first` card in that state | The card is 14.04's and is not on this branch | — | For 14.04 AC-8 (d) after the merge |
| AC-2 | Wrong password: message under the box, **no** `role="alert"` | `FormField` error slot | Unit markup and E2E (`dialog.getByRole('alert')` count 0) | Met |
| AC-2 | Empty password: `Enter your password.` from `PASSWORD_REQUIRED_MESSAGE`, nothing sent, no role, focus in the box | `use-customer-import.ts`; the second constant deleted | Hook, markup and E2E (`page.on('request')` count 0) | Met |
| AC-2 | Lockout message **keeps** `role="alert"` | Same `FormField` error slot, no role (`confirm-dialog.tsx:72`; `use-customer-import.ts:176`) | None asserts the role (`result-view.test.ts:249`) | **Not met (SQR-584-01)** |
| AC-3 | v1 token → 409 `IMPORT_PREVIEW_EXPIRED`; `intents` length → 409 `IMPORT_PREVIEW_CHANGED` | Strict schema `v: z.literal(2)`; `confirm-service.ts:249` | Token test v1 cases; `confirm-checks.test.ts:86-100` (more letters only, SQR-584-04) | Met, test gap |
| AC-3 | `Preview again`: same `File`, nothing read, focus on `Preview import` | `customer-import-screen.tsx` `focusPreviewButton` | Hook test; E2E with a `page.route` 409, focus and request count | Met |
| AC-6 | One of three P11 sentences, in order; a Code never taken; the margin | `planImport` (`plan.ts:250-280`); `readAllForImport` flag; `CUSTOMER_IMPORT_CHANGE_MARGIN_MS` | Planner unit cases for every example of 0.61 part 2 and rule 1 before rule 2; the 12.2.8 integration block | Met (SQR-584-06 on a wording edge) |
| AC-6 | 409 only for counts, length, tripwire | Three `throw changed()` sites (`:216, 245, 249`) | Checks tests; the tripwire integration test (a writer that skips `updated_at`) and the outside-margin test | Met |
| AC-8 | All six Previewed figures from `result.previewed`; `Rows skipped` = `problemRows` | `CompareTable({ result })`, `preview` no longer passed | `result-view.test.ts`: a preview of 901 to 906 and an answer of 11 to 16; only 11 to 16 render | Met |
| AC-8 | The three P11 sentences in Skipped rows | `reasonSentence` → `P11_TAKEN`, `actionChangedSentence`, `P11_CHANGED_OR_DELETED` | Unit (three sentences) | Met; E2E absent (SQR-584-02) |
| AC-9 | Before side: seven totals from the token; reasons keep `was` and `now`; words `Previewed 5 to add, 5 to update, 2 to restore, …` | `previewedOf = previewedOfClaims`; `importPreviewedSchema` strict with seven members; `storedReasonSchema` gains `was`, `now`; `previewedWords` | Integration: `summary.before` equals the seven totals; `audit-events` and `result` unit tests | Met |
| AC-10 | Focus returns to Import on close | `onCloseAutoFocus` → `focusImportButton` (`b49e9b95`) | Two unit tests (focus by ID; nothing when the button is gone); the E2E Escape step that failed at `4fe56018` | Met in code; CI at `b49e9b95` in section 7 |

## 2. The Confirm order (ADR-023 12.2.3, 12.2.6): can a stale or tampered preview, or an unpreviewed change, get through?

**Order of checks** (`customer-import-confirm-service.ts:239-258`), after the route's 401, 403, leading-part and step-up (unchanged in this delta):

1. token verified (MAC, strict schema with `v: 2` and `intents`, actor, expiry);
2. SHA-256 of the bytes;
3. acknowledged counts;
4. re-read in the thread;
5. `intents.length === reading.rows.length`, else 409;
6. transaction: the Process Master lock, then the idempotency search (`created_at >= previewedAt`), then `readAllForImport({ tx, since: previewedAt − 30 s })`, then `planImport(rows, stored, kindsOfIntents(intents))`, then the tripwire, then the writes and the audit.

This is ADR-023 decision 3 and 12.2.3 in order.

**Per row** (`plan.ts:250-280`):

- `reasons` = the file's reasons plus `crossReasons`. Rule 1 is inside `crossReasons`: a Name held by another customer flagged as changed gives P11 `taken`. Any reason makes the row a problem.
- Otherwise `natural` is `addRow` or `matchedRow`. If the preview's letter exists and differs from `natural.kind`, the row is P11 `{ was, now }` (rule 2), which also covers "now matches".
- Otherwise, if the matched customer is flagged and `natural` is an update or restore, the row is P11 with neither member (rule 3).
- Otherwise `natural` stands, and only an update or restore is put in `matches`.

**Tampered or stale tokens.** A changed letter, count or time fails the MAC. A v1 token fails the literal. Unknown claims fail the strict schema. A token for other bytes fails the SHA-256. An expired or other-actor token is refused before the file is read. A replay writes nothing. **I found no path through.**

**Unpreviewed changes.** A written row has the previewed action (rule 2), an unflagged customer (rule 3), the same bytes and the same `v`, so its diff is the previewed diff. The cases I tried by reading:

| Case | Outcome |
|---|---|
| A problem row whose Name holder is renamed (the 12.2.8 swap) | P11 `was: problem, now: update`; not written |
| An add whose Code now belongs to a customer added since | `matched` is that customer, so `natural` is update, restore or no change; rule 2; `taken` is never set on the Code path |
| An update whose customer's Code was respelled away, and a new customer created with the old Code | `matched` is the new one, `created_at` flags it, so rule 3 skips it. This is why the `OR created_at` in the flag matters |
| An update whose customer was deleted since | `natural` restore, rule 2: `was to be updated, and it would now be brought back` |
| A no-change row whose customer changed since | Stays no change; nothing written |
| A writer that changed a customer **without** bumping `updated_at` | Not flagged. If the row now clears more, the tripwire refuses the whole confirm (integration test). If it does not, the row is written with the previewed action and the file's values; that is the stated tripwire limit |
| A writer whose `updated_at` is more than 30 s before `previewedAt` but committed after the preview read | Not flagged (R-C4-15, RISK-056). Same as the row above; the integration test shows the tripwire catching the case where a clear is added |
| **The hand-edit path's clock** | `updated_at` and `created_at` of a hand edit or hand add are set by Prisma from the **application** clock (`@updatedAt`, `@default(now())` filled by the client), while `previewedAt` is the database's `now()`. The margin also absorbs an application clock behind the database clock by up to about 30 s, and beyond that a hand edit after the preview could be missed. This is SQR-584-05 (Minor): ADR-023 decision 1's "one clock" premise does not hold for Prisma-written rows |
| `previewed` shorter than the file | `shown` is `undefined` for the extra rows, and rule 2 is silently skipped for them. Only the service's length check (`:249`) prevents this, and its tests cover only **more** letters than rows (SQR-584-04) |

## 3. The 12.2.8 integration test (`tests/integration/masters/customer-import-confirm.test.ts:342-468`)

| 12.2.8 item | Present | Notes |
|---|---|---|
| Set-up A, B, C with the stated values; file rows 2 to 4; token `pua`, 2, 1, 0 | Yes | The first case decodes the token's payload and asserts `intents: 'pua'` and the counts |
| Edits through the customer service (`updateCustomer`), so `updated_at` is bumped as in production | Yes | That path is Prisma's `@updatedAt` (SQR-584-05) |
| Assertion 1: A and C untouched, phones unchanged, no `master.edited` with `via: 'import'` for A or C | Yes | Phones are compared by list. A delete and re-insert of the same number would pass (SQR-584-08) |
| Assertion 2: row 2 `was: problem, now: update`, no `taken`; row 3 plain P11; the exact sentence | Yes | The sentence comes from the real `reasonSentence` |
| Assertion 3: `applied` exact; EXNEW at the default rates | Yes | |
| Assertion 4: seven-total before side; after side; skipped reasons; canary search of the audit rows | Yes | |
| Assertion 5: replay `replayed: true`, same figures, nothing written (snapshot) | Yes | |
| Variant: the rename alone; row 3 written with exactly 2 and 1 | Yes | Also checks that A was not written |
| Variant: the margin, `updated_at` 10 s before `previewedAt` → row 3 plain P11 | Yes | Plus a case outside the margin (31 s), refused by the tripwire. It documents the limit, which I welcome |
| A test that the margin equals the transaction timeout | Yes | `transaction-budget.test.ts` |

**Planted defect: rule 2 disabled.** This is reasoned, not run: no container was allowed, and the PR and commits record no run.

- **Rename plus edit.** Row 2 is no longer stopped. A is unflagged, so rule 3 does not apply, and row 2 is written as an update that clears A's Address and GSTIN and removes its number. Row 3 is P11, so the totals are 2 and 1, within the token, and the tripwire does not fire. Assertion 1 (`A_ADDRESS`, `A_GSTIN`, `phonesOf(a)`) goes red.
- **Rename alone.** Rows 2 and 3 are both written, so the totals are 4 and 2, above the token's 2 and 1. The tripwire throws 409, and `confirm(previewed)` rejects, so the test goes red.

**Both tests turn red.** The developer should still record one planted run in the PR body (SQR-584-07).

**The all-or-nothing tests.** `describe('all or nothing (AC-4)')` (`:505`) is not touched by this delta, and neither is `customer-import-write.test.ts`'s "what stops the write". Because this delta adds no statement to the write path (the new checks all run before `writeImport`), the injected-failure matrix, with "zero rows changed, no audit entry", still covers every statement.

## 4. Wording against ux-spec 0.60 to 0.62

| Item | Spec | Build at `b49e9b95` | Match |
|---|---|---|---|
| P11 taken | `Changed after the preview: this name was taken by another customer in the meantime. Check the Customers list and import this row again.` | `P11_TAKEN`, the same | Yes |
| P11 changed or deleted | `… this customer was changed or deleted in the meantime. Check the Customers list and import this row again.` | The same | Yes |
| P11 action changed (two forms, slot maps) | 0.61 part 2 | `actionChangedSentence`, `WAS_WORDS`, `NOW_WORDS`; `null` for equal actions | Yes; the five examples are exact assertions |
| Empty password | `Enter your password.`, no role, `PASSWORD_REQUIRED_MESSAGE` | The same; the second constant deleted | Yes |
| Wrong password | No `role="alert"` | No role | Yes |
| Lockout | **Keeps** `role="alert"` | No role | **No (SQR-584-01)** |
| Focus after `Preview again` | `Preview import` | `previewButton.current?.focus()` | Yes |
| `Preview out of date` body (0.11.8, 0.62 part 1) | `… deleted or given a name that is now taken, …` | `… given a name or short name that is now taken, …` (`confirm-texts.ts:13`) | **No (SQR-584-03)** |
| Problems-only bar and summary rest | 0.60 part 2 | `NOTHING_TO_WRITE`, ` No other row is imported.` | Yes |

## 5. Security

| # | Check | Result |
|---|---|---|
| S1 | Route and refusal order | Unchanged in this delta; the new checks run after the step-up (decision 3) |
| S2 | Token | Shared module, byte-identical to 14.02; strict, MAC'd, `v: 2`; `intents` holds no value (NFR-041) |
| S3 | Audit | Before side from the verified token only; `was` and `now` are fixed enum names; the integration canary search finds no contact value |
| S4 | Answer and client | `isResult` checks `version === CUSTOMER_IMPORT_PREVIEW_VERSION`; nothing new from the browser is trusted |
| S5 | Logs | No new log line |
| S6 | Test data | Invented only (`EX*`, `example.invalid`, `00000 0000N`, `+99 555 0160` to `0169`) |

## 6. The two halves together (14.03 at `b49e9b95`, 14.02 at `35c3927c`)

| File | 14.02 `35c3927c` | 14.03 `cd36c8ec` | 14.03 `b49e9b95` |
|---|---|---|---|
| `src/lib/masters/customer-import-token.ts` | `8553708d40` | `8553708d40` | `8553708d40` |
| `src/server/services/customer-import-token.ts` | `54c884bb5e` | `54c884bb5e` | `54c884bb5e` |
| `src/lib/masters/customer-import-limits.ts` | `1e0db5d038` | `1e0db5d038` | `1e0db5d038` |
| `tests/unit/customer-import-token.test.ts` | `1d033af031` | `1d033af031` | `1d033af031` |

- **Identical.** `tests/unit/customer-import-intents.test.ts` existed at `4fe56018` (blob `21e74acab1`) and is gone at `cd36c8ec` and `b49e9b95`. Each of its six cases has a counterpart in the shared token test, so **no case was lost** (details: `AQP-583/delta-7.md` section 5).
- **Trial merge** (`git merge-tree`). All source files merge cleanly. Three test files conflict: `tests/e2e/customer-import.spec.ts`, `tests/unit/customer-import-preview-view.test.ts` and `tests/unit/customer-import-service.test.ts`. DEF-213's `customers.spec.ts` comes in cleanly.
- **The golden plan test after the merge.** 14.02's golden test will run against this branch's `planImport`. With no `previewed` argument and no flags (the preview path), the new code returns what the old code returned, so it should stay green, and no `v` bump is due: rules 1 to 3 act at Confirm only.
- **Phone values.** Both branches now use `+99 555 0161/0162`, so the PR body's open item is resolved (SQR-584-07).

## 7. CI (read with `gh`, read only)

**CI at `b49e9b95` is red.** One red is an infrastructure crash. The other is a deterministic test fault in this delta (SQR-584-10).

| Commit | Workflow (run) | Result | Reading |
|--------|----------------|--------|---------|
| `b49e9b95` | CI (49495219248) | **failure** | Stages 1 to 11b: success. E2E shards 2, 3 and 4: success. The gate job "Stages 1 to 11" fails only because `RESULT_E2E` is `failure`. Two shards are red: |
| | E2E shard 5 | 371 failed, 236 passed | **Infrastructure crash, not a finding.** At 08:22:55Z the web server logged `transient_ref_count underflow`, then `fatal runtime error: failed to initiate panic, error 5, aborting` (a Turbopack panic). Every later test of the shard got `ECONNREFUSED ::1:3100` (1,424 log lines). Nothing in this delta touches the bundler. A rerun is needed |
| | E2E shard 1 | **1 failed** (both tries), 611 passed | `[mobile] customer-import.spec.ts:588`, the step at `:641`. `getByText(code, { exact: true }).first()` resolved 33 times to the `<td>` of the Added table and timed out with `Received: hidden`. **SQR-584-10.** The new `:631` focus step (`b49e9b95`) passes at all three widths |
| `b49e9b95` | Windows package (49495219331) | success | |
| `b49e9b95` | Nightly (49495219347) | failure | "CI feedback time", the allowed red. Also the Lighthouse reference run: TBT 214.3 ms against a 200 ms limit on `/estimates/Q-2099-0002/costs/1.1.1`. This delta does not touch that page, and the same red appears on other branches (AQP-582 `a79a1d72`, run 49474809563), so it is intermittent and not caused here |
| `cd36c8ec` | CI, Windows package, Nightly (49494569327, 49494569332, 49494569312) | cancelled | Replaced by the push of `b49e9b95` |
| `4fe56018` | CI (49489610251) | failure | E2E `:588` failed at all three widths on the `toBeFocused` step after Escape. `b49e9b95` fixes it. One mobile failure at `:176` passed on retry. Because the test stopped at the focus step, `:641` never ran on mobile before `b49e9b95` |
| `4fe56018` | Windows package (49489609909) success; Nightly (49489610147) failure | | Nightly: "CI feedback time" and the same intermittent Lighthouse TBT (225.5 ms) on the costs page |

The merge gate (CLAUDE.md §9 (1)) is a fully green CI. Shard 5 needs only a rerun, but shard 1 stays red until SQR-584-10 is fixed.

## 8. Findings

### SQR-584-01: Critical (AC-2 not met): the lockout message has no `role="alert"`

- **Where:**
  - `src/components/features/masters/customer-import-confirm-dialog.tsx:72`: the message goes into `FormField`'s error slot, a `<p>` with no role (`src/components/shared/form-field.tsx:72-75`).
  - `src/components/features/masters/use-customer-import.ts:176`: `passwordError: LOCKED_PASSWORD, locked: true`.
  - The docstring at `confirm-dialog.tsx:19` still says the wrong password is "in an alert", which is now the wrong way round.
  - Test: `tests/unit/customer-import-result-view.test.ts:249`, the lockout case, asserts the text but not the role.
- **Issue:** AC-2 says the lockout answer "**keeps** `role="alert"` (the box is disabled there and focus cannot read it; the coordinator, 2026-12-15)". So do ux-spec 0.62 part 3 and DL-766. The Testing Notes ask for the markup assertion "the lockout message has `role="alert"`". The build gives the lockout the same treatment as the wrong-password message.
- **Impact:** after the fifth wrong password, the form is drawn again with the box disabled, and the focus effect skips a locked box. A screen-reader user hears nothing: the message is described only by a disabled control that never gets focus. They do not learn that they are locked out for 15 minutes, or that the preview lasts 30. Accessibility (WCAG 2.2 AA, 4.1.3 Status Messages) and an AC are both missed on a step-up flow.
- **Fix:** when `state.locked`, do not pass the message as `FormField`'s `error`. Render it after the field as its own alert, for example `<p role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger"><Icon icon={CircleAlert} size="hint" />{LOCKED_PASSWORD}</p>`, and keep `aria-describedby` on the disabled box pointing to it. Alternatively, give `FormField` an `errorRole` prop used only here. Correct the docstring.
- **Tests:**
  - Markup: the lockout state has exactly one `role="alert"` element, whose text is exactly `Too many wrong passwords. Try again in 15 minutes.`. The wrong-password and empty-password states still have none.
  - E2E: a `page.route` answer of 429 `STEP_UP_LOCKED` to the confirm (no real lockout of the shared Admin) shows `dialog.getByRole('alert')` with that text at three widths.

### SQR-584-02: Major (test adequacy, required by the story's Testing Notes): two E2E flows of the new states are missing

- **Where:** `tests/e2e/customer-import.spec.ts`, the confirm describe (`:588` onwards).
- **Issue:** the Jira Testing Notes (added 2026-12-15) require at 360, 768 and 1280 px:
  - **(a)** a file whose rows all fail P01: the bar, `Import 0 customers` disabled with its description, the sentence, no tick box, no card, and `Cancel import` back to step 1 with the notice and focus on Choose file;
  - **(b)** a confirm answered by a test server with a row whose action changed: the Skipped rows card holds the sentence of the pair, `Rows skipped` is higher than previewed with `Higher`, and the audit entry holds `changed after the preview` and no cell value.

  Neither exists, and no E2E mentions `No row can be imported`, `would now be` or `Higher`. The empty-password and Preview-again flows were added, and they are good.
- **Impact:** both states are new user-facing states of a critical story. Unit markup does not prove layout at 360 px, sticky-bar stacking, real focus, or axe on the drawn page. "Build must match design" is checked only by unit text.
- **Fix:**
  - (a) Generate an invented file of two or three rows with no Customer Code. Assert the summary line, the disabled button with `toHaveAccessibleDescription`, `getByRole('checkbox')` count 0, `horizontalOverflow` 0 and axe, then `Cancel import` → notice → Choose file focused.
  - (b) Use `page.route('**/api/v1/customers/import/confirm', …)` with a result whose `skipped` holds `{ code: 'P11', column: 'Customer Code', was: 'problem', now: 'add' }` and `previewed.problemRows` lower than `applied.skipped`. Assert the exact sentence, the `Higher` badge, overflow and axe. The audit half needs a real confirm, so drive the 12.2.8 swap through the API (preview, rename the holder, confirm) and read SCR-16 for `changed after the preview`.

### SQR-584-03: Minor (build against the design): the `Preview out of date` body still says "a name or short name"

- **Where:** `src/components/features/masters/customer-import-confirm-texts.ts:13`.
- **Issue:** ux-spec 0.62 part 1 and the 0.11.8 row read `… deleted or given a name that is now taken, …`. Under 12.2 a Code can no longer be taken. The build keeps `a name or short name`.
- **Impact:** a sentence that names a cause the product no longer has. It is a design defect under "build must match design", but it is cheap.
- **Fix:** drop `or short name`, and pin the whole body in a unit test (no test quotes it today).

### SQR-584-04: Minor (test gap on a safety check): the dangerous direction of the `intents` length check is untested, and `planImport` silently drops the binding when the letters run short

- **Where:** `tests/unit/customer-import-confirm-checks.test.ts:86-100`; `src/lib/masters/customer-import-plan.ts:268-269`; `customer-import-confirm-service.ts:249`.
- **Issue:**
  - Both length cases give **more** letters than the file's one row. **Fewer** letters is the case that matters, because `previewed?.[index]` is then `undefined` and rule 2 is skipped for those rows.
  - A mutation of `!==` to `>` keeps every test green.
  - `planImport` accepts a `previewed` of any length without complaint.
- **Impact:** today the service check holds, so this is no write path. But the one line that stops an unbound write has no test in the direction that matters, and the planner does not defend itself.
- **Fix:**
  - Add a two-row file with `intents: 'a'` (and `restored: 0`) → 409 `IMPORT_PREVIEW_CHANGED`, `builder.admitted` 1, the database untouched.
  - In `planImport`: `if (previewed !== undefined && previewed.length !== file.length) throw new Error('previewed does not fit the file')`, with a unit test.

### SQR-584-05: Minor (design premise; the 30 s margin, R-C4-15 / RISK-056): a hand edit's `updated_at` comes from the application clock, while `previewedAt` comes from the database clock

- **Where:**
  - `prisma/schema.prisma:252-253`: `createdAt @default(now())` and `updatedAt @default(now()) @updatedAt`.
  - `src/server/repositories/customer-repository.ts:317` (`updateMany`, the hand edit) and `:239` (`create`, the hand add).
  - Against them: `customer-import-repository.ts:197` (`SELECT now()` for `previewedAt`) and `customer-import-confirm-service.ts:212`.
- **Issue:**
  - ADR-023 decision 1 says `previewedAt` is the database's `now()` "so the comparison with `customers.updated_at` uses one clock".
  - On the hand-edit and hand-add paths, Prisma fills `updated_at` (and `created_at`, on create) from the application's clock. Context7, Prisma docs: "Prisma ORM fills each `@updatedAt` field with the time from your application's clock". The import's own statements, the soft delete and `previewedAt` use the database's `now()`.
  - So the comparison mixes two clocks. If the application's clock is **behind** the database's by more than the margin, less the edit's own duration, a hand edit made after the preview is not flagged.
- **Impact:**
  - On the Windows set-up the portal and PostgreSQL run as native services on one host (architecture 0.43), so there is one clock and no exposure.
  - On the web host (ADR-021) the database is a separate managed service. Normal NTP skew is milliseconds, well inside 30 s.
  - The exposure needs a clock fault of tens of seconds, so the likelihood is low. But R-C4-15's control ("the margin equals the transaction budget") assumes one clock and does not say so, and the 12.2.8 test cannot see it, because CI's application and database share a host.
- **Fix** (solution-architect first; cheap either way):
  - **(a)** Record in ADR-023 12.2.6 and RISK-056 that the margin also covers application-to-database skew, and that the hand paths write the application clock.
  - **(b)** Optional guard in the confirm transaction: read `SELECT now()` beside `clock.now()`. If the absolute skew is over a few seconds, widen `since` by it, or refuse with 503 and a fixed log line.
  - **(c)** Longer term: a `BEFORE UPDATE` trigger that sets `updated_at = now()` on `customers`, so every writer uses the database clock. That needs a migration (DL-746 owner).
- **Test:** for (b), a unit test of the confirm with a fake clock 60 s behind the database time, expecting the wider `since` (or the refusal).

### SQR-584-06: Minor (wording edge of rule 1): a row the preview already showed as P06 becomes "taken in the meantime" when its holder is merely edited or deleted

- **Where:** `src/lib/masters/customer-import-plan.ts:103-107` (`crossReasons`), with the `previewed` letters available at `:268`.
- **Issue:** a row whose Name was held by B at the preview is P06, letter `p`. If B is edited without a rename (say its State), or deleted, before the Confirm, `holder.changedSincePreview` is true, and the row gets P11 `taken`: `this name was taken by another customer in the meantime`. The Name was already taken at the preview, and the Admin saw it as P06. This follows ADR-023 rule 1 to the letter ("held by another customer that was added or changed since"), but it contradicts rule 4 ("a problem row keeps its own reasons") and the sentence's meaning.
- **Impact:** nothing is written either way. The Admin reads a false cause and may look for a rename that never happened.
- **Fix:** when the preview's letter for the row is `p` and the holder held the same Name at the preview, keep the preview's P06. The simplest rule: apply `taken` only when `shown !== 'problem'`. The architect and the ux-expert should rule on it (ADR-023 12.2.3 rule 1; ux-spec 0.11.20 order).
- **Test:** planner unit test with `shown('problem')`, holder B unrenamed but `changedSincePreview: true`. Expect P06 with `holderCode`, and no `taken`.

### SQR-584-07: Minor (process): the PR #1112 body is out of date, and records no planted run for 12.2.8

- **Where:** PR #1112 description at `b49e9b95`.
- **Issue:**
  - It still says that the previewed totals come "from the token's three counts", and still lists the "Assumptions for the delivery lead" that ADR-023 12.2 settled.
  - It names the 14.03 range as `b8758810..f8d44ce7`, and keeps the phone-value open item that `4fe56018` resolved.
  - It records none of the 12.2 work, the margin or the 12.2.8 test.
  - The brief asked for planted-defect evidence ("rule 2 disabled turns both tests red"), and none is recorded. I reasoned it in section 3.
- **Impact:** the PR body is the Dev Record in this mode (CLAUDE.md §7.1). The merge reviewer cannot see what was proven by a run.
- **Fix:** rewrite the body. Add one planted run, rule 2 disabled with the result of the two 12.2.8 tests, and one for the margin (since = `previewedAt`, then the 10 s case red).

### SQR-584-08: Info: three small notes on the tests

- **(a)** The 12.2.8 assertion "no `customer_phones` row of A or C was deleted" is checked by list equality (`:389`, `:446`). A delete and re-insert of the same number would pass. Comparing the rows' `id`s or `created_at` before and after would match the ADR's wording.
- **(b)** The outside-margin test (`:459`) passes only because the late edit adds a clear, so the tripwire fires. The comment says so. An edit outside the margin that adds no clear would be written with the previewed diff on stale data. That is the accepted limit of R-C4-15 and is now documented by a test, which I welcome.
- **(c)** SQR-583-63 (handed over): the expired token at Confirm is covered by `confirm-checks.test.ts:58` and `:79` and the hook's `expired` mapping. No E2E drives it, which the ADR does not require.

### SQR-584-09: Info: praise

- `planImport` computes the natural action once and decides the outcome in the ADR's order in a few lines, with a docstring that states the safety argument.
- The 12.2.8 test is written as the ADR words it, uses the real customer service for the edits, and adds the outside-margin case that documents the limit.
- `CompareTable` no longer takes the preview at all, so the page cannot leak a browser figure into the card. Its test proves this with figures that cannot collide.
- The token alignment with 14.02 is exact, and the dropped test file lost no case.

### SQR-584-10: Major (broken required check): the confirm E2E fails at 360 px on a locator that picks the hidden table cell

- **Where:** `tests/e2e/customer-import.spec.ts:641`: `for (const code of codes) await expect(page.getByText(code, { exact: true }).first()).toBeVisible();`. Against it: `src/components/features/masters/customer-import-result-view.tsx`, the Added card's `TableAndCards`, the table at `:144-159` and the card list at `:161-174`.
- **Issue:**
  - The Added card draws each Short name twice: once in the table cell (`:154`), and once in a `Badge` in the phone card (`:168-170`). Below 768 px the table is hidden and the cards show; at 768 px and up it is the other way round.
  - The table comes first in the DOM, so `.first()` always takes the `<td>`. At 360 px that cell is hidden and the assertion times out. CI run 49495219248, shard 1: `33 × locator resolved to <td data-slot="table-cell" …> - unexpected value "hidden"`, on the first try and on the retry.
  - The product is right: on a phone the Short name is visible in the card's badge. The fault is in the test.
  - It surfaced only at `b49e9b95`, because at `4fe56018` the test stopped earlier at the focus step.
- **Impact:** deterministic, not flaky. The required E2E check stays red at 360 px, so the story cannot merge under CLAUDE.md §9 (1). Users are not affected.
- **Fix:** assert only what is visible: `page.getByText(code, { exact: true }).filter({ visible: true })` with `toHaveCount(1)`, or scope the assertion to the region the width shows (`getByRole('list', { name: label })` below 768 px, `getByRole('table', { name: label })` above). Check the other result and preview assertions in the file for the same `.first()` pattern on doubled content.
- **Test:** the fixed `:588` test, green at all three widths.

## Issues for other roles

- **developer (14.03):**
  - SQR-584-01 before merge (Critical).
  - SQR-584-02 and SQR-584-10 (Major), then a CI rerun, because shard 5 crashed.
  - SQR-584-03, 04 and 07, which are cheap.
  - SQR-584-06 after the architect's ruling.
  - Resolve the three test-file conflicts when 14.02 is merged in (section 6).
- **solution-architect:**
  - SQR-584-05: ADR-023 12.2.6, RISK-056 and the clock premise of decision 1.
  - SQR-584-06: rule 1 against a row the preview already showed as P06.
- **ux-expert:** SQR-584-06, the words for a row whose holder was edited or deleted.
- **14.04 (AQP-585):** AC-1's "no `Download the current list first` card in a problems-only preview" lands with 14.04's card (14.04 AC-8 (d)). It cannot be checked on this branch.
- **orchestrator:** CI at `b49e9b95` is red (section 7). Shard 5 is a web-server crash (a Turbopack panic), not a code fault, and needs a rerun. Shard 1 is SQR-584-10. Nightly's intermittent Lighthouse TBT red on the costs page also shows on other branches, so it may deserve its own follow-up.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-584/delta-1.md` (not committed, as briefed)
- Jira / GitHub updates: none, as briefed. Read only: Jira AQP-584 (`getJiraIssue`); `gh pr view 1112 --json body,headRefOid,isDraft`; `gh run list`, `gh run view --json jobs` and `--log-failed` for the runs in section 7
- Open questions: the architect's rulings on SQR-584-05 and 06
- Risks raised: none new. SQR-584-05 qualifies R-C4-15 / RISK-056 (the margin also absorbs clock skew between the application and the database)
- Recommended next agent: developer (14.03), for SQR-584-01, 02 and 10 and a CI rerun, then a short delta review
- Verdict: **REQUEST CHANGES**. Blocker 0, Critical 1 (SQR-584-01), Major 2 (SQR-584-02, 10), Minor 5 (SQR-584-03 to 07), Info 2 (SQR-584-08, 09). Commit reviewed: `b49e9b95` (on origin). CI at `b49e9b95`: red (shard 5 infrastructure crash; shard 1 is SQR-584-10). Windows package green. Nightly red on the allowed CI feedback time and on an intermittent Lighthouse TBT that this delta does not cause
