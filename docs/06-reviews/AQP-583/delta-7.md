# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 7

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the seventh delta review: a combined security-and-quality delta (CLAUDE.md §9 (2)) of the token side of ADR-023 12.2 (option A), the delta-6 fixes and DEF-213 |
| Review round | 9 (delta 7) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `combined-security-quality.md`, `delta-1.md` to `delta-5.md`, `combined-security-quality-2.md`, `delta-6.md` (at `7f4c3805`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `717c3bb5..35c3927c`, 7 commits. `b978713c`: token v=2, `intents`, its helpers and the golden plan test. `edd5d839`: DEF-213. `82313311`: token text taken from 14.03. `0baac936`: SQR-583-58 (b) to (f) and 59. `829ac31a`: the 360 px layout E2E and the measured timeout (SQR-583-61). `8d9c6a21`: SQR-583-60 and 62. `35c3927c`: `CUSTOMER_IMPORT_PREVIEW_VERSION` moved to the limits file, as on 14.03 |
| Delta size | 21 files, +800 / -173: 8 source files (`customer-import-token.ts` (lib and server), `customer-import-limits.ts`, `customer-import-preview.ts`, `customer-import-client.ts`, `customer-import-service.ts`, `customer-import-preview-view.tsx`, `customer-import-preview-texts.ts`) and 13 test files, one new (`tests/unit/customer-import-golden-plan.test.ts`). No route, workflow, `package.json`, lockfile or Playwright configuration change |
| Release unit | One unit with 14.03 (AQP-584, PR #1112) and 14.04 (DL-735). The 14.03 half is reviewed in `docs/06-reviews/AQP-584/delta-1.md`; section 5 below covers how the two halves fit |
| Design of record | ADR-023 decisions 1, 12.1 and 12.2 (12.2.1, 12.2.2, 12.2.7 first list), read with `git show origin/docs/AQP-586-cr04-adr-023:docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md`; ux-spec 0.59, section 0.11.18 parts 3 to 6 (`git show origin/docs/AQP-1-records-u:docs/03-ux/ux-spec.md`); Jira AQP-583; DL-229 (4)(b), DL-765, DL-769 |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS**. CI at `35c3927c` is green (CI success, with 1 flaky test outside the delta; Windows package success; Nightly red only on the allowed "CI feedback time"; section 6) |

## Summary

**The token side of ADR-023 12.2 is built as specified, and every delta-6 item in scope is closed.**

- **Token v=2.** The `intents` claim has the regex `^[aurnp]{1,2000}$` inside the strict claims object, and a `superRefine` makes `restored` equal the count of `r`. The four helpers are pure and live in the shared module. The preview passes `intentsOf(plan.rows)`. A 2,000-row token is at most 4,096 bytes; my worst case with a UUID actor and five-digit counts is **3,166 bytes**. One changed letter fails the MAC, and a version-1 token is `invalid` with or without `intents`.
- **The golden plan test** fails when a planner rule changes the plan of its fixed file. It does **not** enforce the version bump: the coupling to `CUSTOMER_IMPORT_PREVIEW_VERSION` is a comment, and the fixed file leaves several rules and every reader rule unexercised (SQR-583-67, Minor). Rule 2 of 14.03 and the totals tripwire cover most of what that leaves open, so this is not a write path on its own.
- **SQR-583-58 (b) to (f), 59, 60, 61, 62 and 64 (a) are closed**, each with a test that fails on the old code. (a) keeps the build, as ux-spec 0.59 ruled, and gains its three tests.
- **DEF-213:** `tests/e2e/customers.spec.ts` is byte-identical to `origin/feat/AQP-582-customer-record-page` (blob `7d411628`).
- **Byte identity with 14.03 holds** at both 14.03 heads (`cd36c8ec` and `b49e9b95`) for all four shared files (section 5).

**New findings: two Minors and three Infos.** None is a security regression or a wrong write.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 2 (new: SQR-583-67, 68) |
| Info | 3 new (SQR-583-69 to 71) |

**Closed in this delta:** SQR-583-58 (a) to (f), 59, 60, 61, 62 and 64 (a). SQR-583-63 is passed to the 14.03 review as briefed. Earlier deferrals (SQR-583-07 to 09, 12 to 17, 36, 39, 41, 53, 54) are unchanged and not counted above.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s2 worktree, read only: `git log` and `git diff --stat 717c3bb5..35c3927c`; `git diff` of every source and test file in the range; the golden plan test, the token test and the server token module in full | Every file in the delta was read. I did not check out, stage or change anything there |
| Design of record | ADR-023 (as above), sections 1, 12.1, 12.2.1 to 12.2.8; ux-spec 0.11.18 parts 3 to 6; Jira AQP-583 (read only, `getJiraIssue`) | Sections 1 to 4 |
| Unit tests, locally | `node_modules/.bin/vitest run <file>`, one file at a time, at `35c3927c`: `customer-import-golden-plan.test.ts` (3), `customer-import-token.test.ts` (20), `customer-import-preview-view.test.ts` (52), `customer-import-preview-texts.test.ts` (37) | **All 112 passed.** No container, no integration or E2E run |
| Token size | `node -e` over a claims object of the schema's shape: two UUIDs, 2,000 `r`, counts 18,000 / 99,999 / 2,000 | 3,166 bytes (limit 4,096) |
| Byte identity | `git rev-parse <commit>:<path>` for the four shared files at `35c3927c`, `cd36c8ec` and `b49e9b95`; `customers.spec.ts` against `origin/feat/AQP-582-customer-record-page` | Section 5 |
| Fit with 14.03 | `git merge-tree --write-tree --name-only 35c3927c b49e9b95` (writes no ref and no file in a worktree) | Section 5 |
| CI | `gh run list --commit 35c3927c…`, `gh run view <id> --json jobs`, `--log-failed` (read only) | Section 6 |
| Integration, security and E2E tests, locally | not run | **Not run** (no containers, no browser). Plant checks below are reasoned from the code |

## 1. Token v=2 (ADR-023 12.2.1, 12.2.2, 12.2.7 first list)

| 12.2.7 item | Evidence at `35c3927c` | Can the test fail? |
|---|---|---|
| 1. `v` is 2 | `customer-import-limits.ts`: `CUSTOMER_IMPORT_PREVIEW_VERSION = 2`, re-exported by `customer-import-preview.ts`. The client's `isPreview` now compares with the constant, not the literal 1 | `token.test.ts:136-139` pins 2 and `claims.v` |
| 2. `intents`, regex and the `restored` rule | `customer-import-token.ts` (lib): `intents: z.string().regex(/^[aurnp]{1,2000}$/)` inside `z.strictObject`, then `.superRefine` adding an issue when the count of `r` differs from `restored`. JavaScript's `$` without the `m` flag matches only at the end of input, so a trailing newline cannot slip through | `:182-189`: empty, 2,001, a foreign letter and upper case are refused; 2,000 `a` passes. `:191-197`: `restored` 3 and 1 throw in `claimsFor`, and a correctly MAC'd payload with the wrong `restored` is `invalid` |
| 2. The four helpers | `IMPORT_INTENT_OF_KIND` (`satisfies Record<ImportPreviewRowKind, string>`, so a new kind fails to compile), `intentsOf`, `kindsOfIntents` (an unknown letter reads as `problem`, the safe kind), `previewedOfClaims` (seven totals; `restored` from the claim, which the schema ties to the letters) | `:141-160`: each letter both ways, a mixed sequence, an unknown letter, and the seven totals of a known token |
| 3. `claimsFor` takes `intents`; the preview passes `intentsOf(plan.rows)` | `server/services/customer-import-token.ts:52, 67`; `customer-import-service.ts:93` | `customer-import-service.test.ts` (updated) asserts the claim |
| 4. 2,000 rows, at most 4,096 bytes | `:162-171`: signs, verifies, round-trips 2,000 letters, `byteLength ≤ 4_096` | Yes. The test's actor is `'actor-1'`; a real actor ID is a UUID. With the realistic worst case the token is 3,166 bytes, so the margin is ample (SQR-583-69) |
| 4. One changed letter fails the MAC | `:173-180`: `a` → `u` in place, totals and `r` count unchanged, so only the MAC can refuse it | Yes |
| 4. A version-1 token is `invalid` | `:199-208`: a v1 payload without `intents`, correctly MAC'd, and a v1 payload with `intents`, both `invalid` | Yes. `verifyImportToken` maps `invalid` to 409 `IMPORT_PREVIEW_EXPIRED` on 14.03 |
| 4. No customer value | `:116-130`: exactly the ten claim names | Yes |
| 6. The screen does not change; the answer changes only in `version` | No change to the answer schema except the re-exported constant; `customer-import-client.test.ts` moves to version 2 | — |

**Security reading.** The token is still integrity, not secrecy. `intents` names actions only (NFR-041). The MAC covers the payload exactly as sent. The strict schema refuses unknown claims. No new route, header or log line. **No finding.**

## 2. The golden plan test (12.2.2): does it really fail when a planner rule changes?

**Partly.** `tests/unit/customer-import-golden-plan.test.ts` plans a fixed file of ten rows against five stored customers and compares `plan.totals`, `plan.rows` and `intentsOf(plan.rows)` with literals.

- **What it catches.** Any rule change that alters this file's plan: the add's warnings W02 and W03 and its field values; the no-change row; the update that clears an e-mail and removes one of two numbers; the spelling-only update; the restore; P05 twice, P06, P01 and P09. Changing, for example, the phone splitter, the P09 rule, `nameKey` for an exact match, or the clear rule makes `toEqual` fail. I did not plant these (no edit allowed); the literals are full objects, so any change in a row's kind, reasons, `changes`, `phones` or totals is caught.
- **What it does not enforce: the version bump.** The first test asserts `CUSTOMER_IMPORT_PREVIEW_VERSION === VERSION_OF_THE_EXPECTATION`, and both are 2. A developer who changes a rule and then edits `EXPECTED_ROWS` alone keeps the test green. Only the comment at `:15-17` asks for the bump. ADR-023 12.2.2 says "A rule change fails the test until both are updated together", and that half is not mechanical.
- **What it does not cover.**
  - The **reader's** rules: the test starts from `RawImportRow` with `text` and `empty` cells only, so `cell.value` conversion, number-to-text, formulas, hyperlinks and `unreadable` cells (P10) are not pinned, although 12.2.2 names "the reader's or the planner's rules".
  - These **planner** rules: P02, P03, P04, P08, P10, W01, W04; a field whose value is **replaced** (not cleared); a **new** phone number; numbers in a new order; a restore with P06 `restoring`; a Name match that differs only in capitals or spaces.
- **Why only Minor.** On 14.03, rule 2 of 12.2.3 skips any row whose **action** changed, whatever the cause, and the totals tripwire refuses a confirm that would clear or remove more than the token showed. What is left is a rule change that alters a row's **diff** but not its action, released inside the 30 minutes of a live preview, and not pushing the totals past the token's. That is narrow, but it is exactly the gap 12.2.2 exists to close (SQR-583-67).

## 3. Each delta-6 item in scope

| ID | Status | Evidence at `35c3927c` | Can the test fail? |
|---|---|---|---|
| SQR-583-58 (a) | **Closed** (the build kept, ux-spec 0.59 part 3 (a)) | `No field is cleared` follows `losesData` beside any badge | `preview-view.test.ts`: absent with a cleared field, absent with only a removed number, present on a restore that changes nothing, as 0.59 asked |
| 58 (b) | **Closed** | `cardBadges` order: restore, spelling, cleared, removes (`preview-texts.ts:284-292`) | `preview-texts.test.ts`: the four texts in order for a restore with all four, and spelling before cleared on an update. The old order fails |
| 58 (c) | **Closed** | `All phone numbers will be removed` uses `TriangleAlert` | Unit test asserts the alert icon and not the minus |
| 58 (d) | **Closed** | `Capital letters only`: `Badge tone="info"` with `Pencil` | Unit test: `bg-info-soft` and an `svg` |
| 58 (e) | **Closed** | One note row per warning: an empty `TableCell`, then `colSpan={5}` with `pt-0`; the row above gets `border-b-0` | `/<td[^>]*><\/td><td[^>]*colSpan="5"/`, no `colSpan="6"`, and two `pt-0` note rows for two warnings |
| 58 (f) | **Closed** | `<span aria-hidden className="flex-auto" />` before the badges (`view.tsx:458`) | Exact markup match `Excel row 7</span><span aria-hidden="true" class="flex-auto"></span>…` |
| 59 | **Closed** (one Info, SQR-583-70) | `changeLines` builds one `ChangeLine[]` for both `ChangeTable` (wrapper `hidden md:block`) and `ChangeList` (`ul role="list"`, `aria-label` = the caption, `md:hidden`; each `li` a `p` and a `dl` with two `dt`/`dd` pairs; `[overflow-wrap:anywhere]`). One source of lines, so the two views cannot drift | Unit: name and classes, one item per table row in order, the two terms (restore: `Held for the deleted customer`), the phone item's badges, no `whitespace-nowrap` outside a badge, no control. E2E (`expectChangeLayout`, `customer-import.spec.ts:449`): at 360 px the table is hidden, the list visible, each named badge's box inside `0..360`, and no element of the card scrolls sideways; from 768 px the table is visible and its region has nothing to scroll; once at 1024 px for the restore card. This is the measurement 0.59 part 4 asked for |
| 60 | **Closed** | Digit canaries are ten digits with a per-run part (`RUN_DIGITS`, `:41`); `valuesOf` (`:102`) lists every cell whole and split on `, `, with no length filter | Case 1 now asserts that `digits('3')`, `digits('4')` and `digits('7')` reach the answer, so a log of them would be found. The delta-6 plant (`logger.info({ phones })` for add rows) now goes red, by reading |
| 61 | **Closed in code**, the PR-body half is SQR-583-68 | `test.setTimeout(60_000)` (`:473`) replaces `test.slow()`, with the measured times (9.4 s, 10.8 s and 14.2 s in run 49455376200) in the comment | — |
| 62 | **Closed** (CI evidence: section 6) | `customer-import-reader.test.ts:154` writes one JSON line: route, rows, ms; no value or file name. The `< 30_000` assertion stays | — |
| 64 (a) | **Closed** | `firstTab` with only a restore that clears and To update empty gives `'restore'` | Dropping the `row.kind === 'update'` guard now fails it |

## 4. DEF-213 (`edd5d839`)

- `tests/e2e/customers.spec.ts` at `35c3927c` is blob `7d411628`, the same as `origin/feat/AQP-582-customer-record-page`. The commit message says it is the content of `8781c3c4`, `1d090964` and `57cb95c2` applied as one edit, with no product change.
- `saveAndAwaitRefresh` waits for the post-Save RSC refresh (a non-prefetch `GET` with `rsc: 1`) before the next step, and two new phases hold that refresh to reproduce the flake's shape. The check is specific to the customer's own path, so another page's refresh cannot satisfy it.

## 5. The two halves together (14.02 at `35c3927c`, 14.03 at `b49e9b95`)

**Byte identity (DL-769).**

| File | `35c3927c` (14.02) | `cd36c8ec` (14.03) | `b49e9b95` (14.03 tip) | Before alignment (`4fe56018`) |
|---|---|---|---|---|
| `src/lib/masters/customer-import-token.ts` | `8553708d40` | `8553708d40` | `8553708d40` | `8553708d40` |
| `src/server/services/customer-import-token.ts` | `54c884bb5e` | `54c884bb5e` | `54c884bb5e` | `54c884bb5e` |
| `src/lib/masters/customer-import-limits.ts` | `1e0db5d038` | `1e0db5d038` | `1e0db5d038` | `a434df7a12` |
| `tests/unit/customer-import-token.test.ts` | `1d033af031` | `1d033af031` | `1d033af031` | `fb1fe59aea` |

**All four are identical.** `tests/unit/customer-import-intents.test.ts` exists at `4fe56018` and is absent at `cd36c8ec` and `b49e9b95`. Its six cases (letters both ways; seven totals of a known token; `restored` and letter refusals, empty and 2,001; the 2,000-row size and round trip; one changed letter fails the MAC; v2 and a v1 token refused) are each covered by a case of the shared token test (`:136-208`). **No case was lost.**

**The trial merge.** `git merge-tree 35c3927c b49e9b95` merges every source file cleanly. Three test files conflict: `tests/e2e/customer-import.spec.ts`, `tests/unit/customer-import-preview-view.test.ts` and `tests/unit/customer-import-service.test.ts` (both sides added `intents` or the 360 px assertions). `customers.spec.ts` takes the DEF-213 version cleanly. The golden plan test arrives on 14.03 with the merge; I read 14.03's `planImport` with `previewed` and the change flags absent (the preview path): it returns the same rows as 14.02's, so the golden test should stay green and no version bump is due. 14.03's planner changes are confirm-time only.

## 6. CI (read with `gh`, read only)

All three workflows on the reviewed head `35c3927c` are finished.

| Workflow | Run | Result | Notes |
|---|---|---|---|
| CI | 49492641119 | **success** | "Stages 1 to 11", "Stages 1 to 11b" and E2E shards 1 to 5 are all green. The shards ran 610, 627, 601, 610 and 613 passed. There was **1 flaky** test, `estimate-tree-names.spec.ts:426` [mobile], an estimate-tree axe test that this delta does not touch. It passed on retry |
| Nightly | 49492641264 | failure | Only **"CI feedback time"** failed, which is the allowed red. The Lighthouse reference run passed |
| Windows package | 49492641207 | **success** | |

- **SQR-583-62 evidence.** Stage 11's log holds the line `{"route":"/api/v1/customers/import/preview","rows":2000,"ms":1586}` (08:08:35Z). The 2,000-row preview took 1.6 s in CI, against the 30 s ceiling, and the line holds no value or file name.
- **Earlier heads.** The runs on `8d9c6a21` were cancelled by the push of `35c3927c`. The Nightly runs on `717c3bb5` failed only "CI feedback time".

## 7. Findings

### SQR-583-67: Minor (new): the golden plan test detects some rule changes, but does not enforce the version bump, and leaves the reader and several planner rules unpinned

- **Where:** `tests/unit/customer-import-golden-plan.test.ts:15-21` (the coupling is a comment and a constant), `:48-75` (the fixed file and its expectation).
- **Issue:** section 2. ADR-023 12.2.2: "A rule change fails the test until both are updated together." Editing `EXPECTED_ROWS` alone keeps the test green. The reader is not in the test at all, and P02, P03, P04, P08, P10, W01, W04, a replaced value, a new number, a reorder and a restore with `restoring` are not in the file.
- **Impact:** a rule change that alters a row's diff, but not its action, could ship without a `v` bump. A confirm of a preview made under the old rules, inside the 30 minutes around a release, would then write a diff the Admin was not shown, unless it pushes the totals past the token's. Rule 2 of 12.2.3 still catches any change of action.
- **Fix:**
  - Make the history append-only. Keep `const GOLDEN = { 2: '<sha-256 of JSON.stringify(plan)>' } as const`, assert `sha(plan) === GOLDEN[CUSTOMER_IMPORT_PREVIEW_VERSION]`, and assert that every key below the current version is still present. A rule change then needs a new key, and so a new version, or a visible edit of a past entry in review. Keep the full literal too, for the readable diff.
  - Extend the fixed file to one row for every reason and warning code, and for each kind of diff listed above.
  - Add a reader-level golden: one workbook generated at test time with a number, a formula with and without a result, a hyperlink and a text cell with leading zeros, read by the in-process reader, compared with stored `RawImportRow` literals under the same version.
- **Test that would catch it:** the change itself. Plant: drop the `several` flag from P09 and re-run. Today it fails only `toEqual`, which can be edited away. With the digest map it also fails the version check.

### SQR-583-68: Minor (new, process): the PR #1106 body is out of date and does not record the measured timeout reason

- **Where:** PR #1106 description at `35c3927c` (read with `gh pr view 1106 --json body`).
- **Issue:**
  - It still says that the planner is a 501 placeholder, that the row checks and preview tabs are not built, and that a deliberate red guard spec stands.
  - It says nothing about token v=2, `intents`, the golden plan test or DEF-213.
  - DL-229 (4)(b) asks for the measured reason of a timeout change **in the PR body**. It is in a code comment (`customer-import.spec.ts:470-473`), which is better than nothing but not where the rule puts it.
- **Impact:** in `jira+github` mode the PR body is the Dev Record (CLAUDE.md §7.1). The hardening review and the merge reviewer read a description of a branch that no longer exists.
- **Fix:** rewrite the body from the template: what the branch holds now, the 12.2.7 first list with commit IDs, the golden test and its rule, DEF-213, and the three measured times of the preview E2E.

### SQR-583-69: Info (new): two small notes on the shared token files

- **(a)** `src/server/services/customer-import-token.ts:16` still says the token holds "the Admin, the file's hash, the two times and three counts". It now also holds `intents`. The file is shared under DL-769, so the fix goes into 14.02 and is copied byte for byte to 14.03.
- **(b)** `tests/unit/customer-import-token.test.ts:23-31, 162-171`: the size test uses `actorId: 'actor-1'`. With a UUID actor and the largest realistic counts the token is 3,166 bytes, so the assertion has room. A UUID in the fixture would make the test measure the real shape.

### SQR-583-70: Info (new): the stacked list's first item has no top padding

- **Where:** `customer-import-preview-view.tsx:416` (`py-s-3 … first:border-t-0 first:pt-0`).
- **Issue:** ux-spec 0.59 part 4 draws every `li` with 12 px top and bottom padding and no border above the first; the build drops the first item's top padding as well. The horizontal 16 px comes from the card content, which gives the 278 px text width the spec states.
- **Recommendation:** the ux-expert confirms or rejects `first:pt-0` at the running-build check at 360 px. Cheap either way.

### SQR-583-71: Info (new): praise

- `changeLines` builds the table and the stacked list from one list of lines, so the two layouts cannot disagree.
- The 360 px E2E measures badge boxes and inner scroll, which is the gap delta 6 said `toBeVisible` cannot see.
- `IMPORT_INTENT_OF_KIND` uses `satisfies Record<ImportPreviewRowKind, string>`, so a new row kind cannot ship without a letter.
- The token alignment with 14.03 was done as DL-769 asks, and the dropped test file lost no case.

## Issues for other roles

- **developer (14.02):** SQR-583-67 and 68, and 69 (a) together with 14.03's copy. Resolve the three test-file conflicts of section 5 when 14.03 takes this branch.
- **solution-architect:** SQR-583-67: decide whether 12.2.2 needs the append-only digest (or a reader golden) to be "enforced", or whether rule 2 plus the tripwire are accepted as the control for diff-only rule changes; record the decision in ADR-023 12.2.2.
- **ux-expert:** SQR-583-70 at the 360 px check of a running build.
- **orchestrator:** CI on `35c3927c` is final and green (section 6). Nothing further is awaited from CI for this delta.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-7.md` (not committed, as briefed)
- Jira / GitHub updates: none, as briefed. Read only: Jira AQP-583 (`getJiraIssue`); `gh pr view 1106 --json body,headRefOid`; `gh run list`, `gh run view --json jobs` and `--log-failed` for the runs in section 6
- Open questions: the architect's ruling on SQR-583-67
- Risks raised: none new. SQR-583-67 touches the "same rules" pillar of ADR-023 12.2.3
- Recommended next agent: developer (14.02) for SQR-583-67 to 69, then the merge with 14.03 (section 5)
- Verdict: **APPROVE WITH COMMENTS** (code). Open: Blocker 0, Critical 0, Major 0, Minor 2 (SQR-583-67, 68), Info 3 new (SQR-583-69 to 71). Closed in this delta: SQR-583-58 (a) to (f), 59, 60, 61, 62 and 64 (a)
