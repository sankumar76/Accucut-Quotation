# Review Report — AQP-584 (STORY-14.03 "Customer import, password, confirm and result") — Combined security and quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality review of CLAUDE.md §9 (2) for 14.03: a bulk write of customer master data behind a step-up password |
| Review round | 1 (the first full combined review of 14.03; delta 1 and delta 2 came before it) |
| PR | #1112 (draft, `do-not-merge` until after G8, DL-734) |
| Commit reviewed | **`297fd9ba`**, in a dedicated, detached review worktree with its own `npm ci` and `prisma generate`. The three fix commits pushed since then (`c7af6078`, `b1a58516`, `2cb6d77c`; PR head now `2cb6d77c`) were read afterwards (section 7) |
| Previous reports | `docs/06-reviews/AQP-584/delta-1.md` (SQR-584-01 to 10) and `delta-2.md` (SQR-584-11 to 14). Their findings are not repeated here. New findings start at **SQR-584-15** |
| Scope | The four items the coordinator asked to be settled with run evidence: **(a)** the lockout, **(b)** planted defects for the key rules, **(c)** all or nothing on a mid-batch failure, **(d)** no stale, tampered or v1 token accepted. Also the AC table, and a check of the other AC-4 clauses for test cover |
| Design of record | Jira AQP-584 AC-1 to AC-10 and Testing Notes (read only, `getJiraIssue`, evidence view); ADR-023 12.1 to 12.3; sizing r7 3.5, 3.6, 3.6.1; STORY-06.14 (the shared step-up) |
| Date | 2026-12-15 |
| **Verdict** | **REQUEST CHANGES** (one Major, SQR-584-15: AC-4's NFR-037 clause has no test on the confirm side). On items (a) to (d) **the code is sound**: I found no path for a wrong password, a locked Admin, a stale, tampered or v1 token, or a partial write |

## Summary

**The four items, settled with runs.**

| Item | Verdict | Evidence |
|---|---|---|
| (a) Lockout | **Proven** (by two tests together) | The shared step-up integration test proves all four properties on real PostgreSQL. The confirm route's security test proves that the import uses that check (5 wrong, then 429 even with the right password, body not read). Planted runs: lockout off gives red in both; a halved window gives red in the integration test only. Gap: SQR-584-18 |
| (b) Planted defects | **Proven for every listed rule**, with three gaps | 26 plants (table in section 5). 22 turned at least one test red. 4 stayed green: three are findings (the tripwire's "numbers removed" and "restored" legs, SQR-584-16; a halved margin, SQR-584-17; the replay search's actor filter, SQR-584-19) and one is Info (SQR-584-22) |
| (c) All or nothing | **Proven** | The per-statement injection matrix with a four-table snapshot, the late-failure runner, and the real 409s. Plants that move the writes or the audit out of the transaction turn them red. What they inject: SQR-584-20 (Info) |
| (d) No stale, tampered or v1 token | **Proven** for all seven cases | Each case has a test, and each turned red when its check was planted away (section 4). Two notes on how deep the confirm-level tests go: SQR-584-21 (Info) and SQR-584-19 |

**What blocks:** SQR-584-15 (Major). AC-4 requires "2,000 invented rows are written within the 30 s budget, also behind a connection pooler in transaction mode … CI fails only above 30 s". The Testing Notes also ask for "lock order against a parallel Process Master add" and "2,000 rows behind a pooler". None of the three exists for the confirm, in CI or in `tests/perf`, and the PR body does not record them as deferred. The only 2,000-row test is 14.02's preview (`customer-import-reader.test.ts:140`).

| Severity | New | Carried |
|----------|-----|---------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 1 (SQR-584-15) | 0 |
| Minor | 4 (SQR-584-16 to 19) | 1 (SQR-584-07, the PR body) |
| Info | 5 (SQR-584-20 to 24) | 0 |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Workspace | A dedicated review worktree, detached at `297fd9ba`; `npm ci` once (1,212 packages); `node_modules/.bin/prisma generate` (an ignored build artefact) | Nothing tracked was changed at the end (section 8) |
| Code read | `customer-import-confirm-service.ts`, `customer-import-token.ts` (server and lib), `customer-import-plan.ts` (`crossReasons`, `planImport`), `customer-import-repository.ts` (flag, locks, replay search, writes), `transaction.ts`, `step-up-service.ts`, `with-route.ts` (`passwordFirstOf`), the confirm route, `composition.ts` (`getStepUpService`, `getCustomerImportConfirmer`), `prisma/schema.prisma` (`audit_log.created_at`) | Section 1 and the items |
| Tests read | `tests/integration/auth/step-up.test.ts`; `tests/security/customer-import-confirm-route.test.ts`; `tests/unit/customer-import-token.test.ts`, `customer-import-confirm-checks.test.ts`, `customer-import-confirm-plan.test.ts`, `transaction-budget.test.ts`; `tests/integration/masters/customer-import-confirm.test.ts`, `customer-import-write.test.ts`; `tests/support/late-failure-runner.ts`, `fake-auth-repositories.ts` | Items (a) to (d) |
| Unit and security baseline | `node_modules/.bin/vitest run <file>`, one file at a time | token 20, confirm-checks 20, confirm-plan 28, transaction-budget 4, confirm route 22, step-up service 26: **all 120 passed** |
| Integration baseline | The same, one file at a time, against **my own throwaway PostgreSQL 17 container** (the project's pinned image digest; the two roles made by the project's own role script; invented throwaway passwords passed on the command line; a private loopback port). Each test file makes and drops its own scratch database | step-up 18, confirm 18, write 13: **all 49 passed** |
| Planted defects | 26 plants, each an uncommitted edit, run against the relevant files, then edited back | Section 5 |
| Restored tree | The same eight files after the last plant was edited back | **All 143 passed** |
| Clean-up | `docker rm -f` of my container; `docker ps -a --filter name=…` shows none; `git status --short`, `git diff --stat` | Section 8 |
| Fix commits since `297fd9ba` | `git log --oneline 297fd9ba..HEAD` and `git show` in the developer's worktree, read only | Section 7 |
| Not run | E2E, `next build`, any browser (as briefed) | — |

## 1. AC conformance (what this review re-checked)

| AC | Implemented in | Tested by | Result |
|---|---|---|---|
| AC-1 counts, 409 `IMPORT_PREVIEW_CHANGED` after the password | `acknowledgedMatches` (`confirm-service.ts:96-106`, used at `:245`) | `confirm-checks.test.ts:111-140` (8 refusing cases); plant P5a: 8 red | Met |
| AC-2 password first; 422; lockout 429; the shared count | `passwordFirstOf` (`with-route.ts:225-252`); the route's `verifyPassword` (`route.ts:30`); `step-up-service.ts:93-114` | Route security test (fake throttles); step-up integration test (real database); plants P1, P1b, P2 and P2b | Met. Item (a); gap SQR-584-18 |
| AC-3 token, hash, v1, `intents` length | `verifyImportToken` (`server/…/customer-import-token.ts:77-95`); strict schema (`lib/…/customer-import-token.ts:51-78`); `confirm-service.ts:241-249` | Token unit, confirm-checks; plants P3 to P3e, P4, P5b | Met. Item (d) |
| AC-4 one transaction; injected failures; 409 `IMPORT_CONFLICT` | `confirm-service.ts:252-258`, `writeImport` | Confirm integration `:505-557`; write integration `:210-240`; plants P8a to P8c | Met in behaviour. Item (c) |
| AC-4 2,000 rows within 30 s, pooler, CI fails above 30 s | — | **None for the confirm** | **Not verified (SQR-584-15)** |
| AC-6 three P11 outcomes in order; margin; tripwire | `planImport` (`plan.ts:250-282`), `crossReasons` (`:84-125`); `confirm-service.ts:212, 216` | Plan unit; confirm integration `:275-468`; plants P5c, P5d, P6a, P6b, P9a to P9d | Met. Test gaps SQR-584-16, 17 |
| AC-7 one press, one result | `findImportSummary` under the table lock (`repository.ts:232-239`; `confirm-service.ts:202-209`) | Confirm integration `:469-503`; plant P7 (3 red) | Met. Test title gap SQR-584-19 |
| AC-9 before side from the verified token | `previewedOf(claims)` (`confirm-service.ts:119, 232`) | 12.2.8 assertion 4 | Met (unchanged since delta 2) |
| AC-5, AC-8, AC-10 | — | — | Not re-reviewed: covered by delta 1 and 2, and not touched by the fix commits beyond SQR-584-11 |

## 2. Item (a): the lockout — **proven** (by two tests together)

**What the code does.** The confirm route declares `passwordFirstUpload` with `verifyPassword: (who, password) => getStepUpService().verifyStepUp({ user: { id: who.user.id } … }, password)` (`route.ts:30`). `withRoute` reads the leading `password` part and calls it before the rest of the body (`with-route.ts:238-244`). On a refusal the stream is cancelled. `getStepUpService()` is the one shared service, over the real throttle repository and the system clock (`composition.ts:196-205`). The service reserves the attempt first (`step-up-service.ts:95`) and refuses with `StepUpLocked` (429) once more than five are counted (`:96-99`). It checks no password while blocked.

| Property the brief asked for | Test that proves it | Database |
|---|---|---|
| Wrong passwords lead to the lockout | `tests/integration/auth/step-up.test.ts:186-205`: five 422s, then `blocked_until` = start + 15 min, read from `login_throttles` | **Real PostgreSQL** |
| The lockout answer is given | Same test: 429, `application/problem+json`, `code: 'STEP_UP_LOCKED'`. Through the import route: `customer-import-confirm-route.test.ts:204-211` (429 `STEP_UP_LOCKED`, `call.pulled() === 1`, confirm not called) | Real / fake |
| It holds for its window | `step-up.test.ts:200-203`: at start + 15 min − 1 ms still 429; at start + 15 min, 200 | **Real PostgreSQL**, moved clock |
| A correct password during the lockout is refused | `step-up.test.ts:193-198` (`checks` stays 0, so no hash is even tried) and `confirm-route.test.ts:204-211` (the sixth try is the right password) | Real / fake |
| Shared with every step-up action | `confirm-route.test.ts:213-222` (both directions) and `step-up.test.ts:207-252` (one person only; separate from sign-in) | Fake / real |

**Planted runs.**

- **P2** (lockout off: `limit + 1000` at `step-up-service.ts:96`): route test 2 red; step-up integration 5 red.
- **P2b** (window halved at `step-up-service.ts:44`): step-up integration 1 red (the window test); **route test green**.
- **P1** (any password passes, `:101`): route test 5 red; integration 12 red.
- **P1b** (the route skips the step-up, `route.ts:30`): route test 5 red.

**Ruling.** Every property is proven on real PostgreSQL for the shared check. The import route is proven to use that check, and to refuse and not read the body when it is locked. The one link no single test closes is the window **through the import route**. The route test runs on a fake throttle store with a frozen clock, so P2b leaves it green (SQR-584-18, Minor). The risk is low: the route calls the same singleton with the session's user ID, and a wrong wiring would turn P1b's five tests red.

## 3. Item (c): all or nothing — **proven**

**What the tests really inject** (`customer-import-confirm.test.ts:505-557`).

1. **Late failure** (`:506`). `createLateFailingRunner` throws after the whole callback has run, just before the commit. Every write and the audit batch are in the open transaction when it fails. Then `snapshot()` compares every row of `customers`, `customer_phones`, `customer_rates` and `audit_log` (`:162-171`).
2. **After each statement in turn** (`:516-538`). A dry run counts the statements (between 8 and 30). Then, for `at = 1 … total`, a Prisma proxy over the transaction client throws a JS error after the `at`-th `$executeRaw`, `$queryRaw`, `create` or `findMany` has **completed**. The test asserts that error comes back unchanged, so there is no partial result, and that the four-table snapshot is identical. The world has five rows: an add, an update that clears a field and removes numbers, a restore, a Code-capitals update and a no change. So the failure lands after the add `INSERT`, after its rates, after the updates, after the restore, after the phone statements and after the audit statements.
3. **A real database refusal** (`:540-557`). A racing `INSERT` inside the transaction takes the Name, so PostgreSQL's unique index refuses the import's own `INSERT`. The answer is 409 `IMPORT_CONFLICT` with no value, and the snapshot is identical. The file has **one** row.
4. **Repository level** (`customer-import-write.test.ts:211-218`). An add followed by a restore whose customer is no longer deleted. The restore's row count is wrong, so the 409 rolls back the add as well: a real k = 2 of n = 2. There is no audit at this level.

**Planted runs.**

- **P8a** (the writes run outside the transaction: `clientFor(db, undefined)` in `writeImport`): confirm integration 12 red, write integration 1 red. Most confirm reds are lock waits, because an autocommit `UPDATE` waits on the transaction's own `FOR UPDATE`. The write test's red is the assertion that the add was rolled back.
- **P8b** (the audit batch in a transaction of its own, nested: `transactions.run((own) => audit.recordMany(own, …))`): **both** AC-4 tests red on the snapshot assertion. The audit rows survive the rollback, which is exactly the bypass the late-failure runner exists to catch.
- **P8c** (the restore row-count check removed, `repository.ts:182`): write integration 1 red.

**Ruling.** "A failure on row k of n leaves no row written, no audit entry and no partial result" is proven. The writes are set-based: about eight statements for any number of rows, so "row k" is inside one statement, and PostgreSQL makes a statement atomic. The matrix fails after every statement, on a world with every kind of write, and compares the audit table too. The confirm-level database refusal uses a one-row file, and the multi-row database refusal is at repository level without audit (SQR-584-20, Info).

## 4. Item (d): no stale, tampered or v1 token — **proven**

The order (`confirm-service.ts:241-249`): verify the token (MAC, strict schema, actor, expiry) → SHA-256 of the bytes → acknowledged counts → read → `intents` length. All of this runs before the transaction. `confirm-checks.test.ts` wires a runner and a repository that throw if touched.

| Case | Code | Test | Planted (red / green) |
|---|---|---|---|
| Expired | `token.ts:93` (`now >= expiresAt`, from the signed claim) | `token.test.ts:77-81` (good at 30 min − 1 ms, expired at 30 and 31); `confirm-checks.test.ts:58-62` (40 min, 409 `IMPORT_PREVIEW_EXPIRED`) | P3b: 1 red + 1 red |
| v1 | `lib/…/token.ts:52` `v: z.literal(2)` | `token.test.ts:199-210`: a correctly signed v1 token, with and without `intents`, is invalid | P3e (`v` 1 or 2): 1 red. confirm-checks has no v1 case; verify's `invalid` maps to `expired()` (`confirm-service.ts:242`) |
| A changed letter, count or time (MAC) | `token.ts:82-84` (`timingSafeEqual`, length checked first) | `token.test.ts:94-101` (`clearedFields` and `expiresAt` raised under the old MAC; a MAC flipped); `:173-180` (`a` to `u` under the old MAC); `:87-92` (another secret) | P3 (MAC off): **4 red** in the token test; confirm-checks **green** (SQR-584-21) |
| Unknown claims (strict) | `lib/…/token.ts:51` `z.strictObject` | `token.test.ts:103-114`: a correct MAC over the claims plus `customerName` is invalid | P3d (`z.object`): 1 red |
| A token for other file bytes | `confirm-service.ts:244` | `confirm-checks.test.ts:72-77`: 409 `IMPORT_FILE_CHANGED`, nothing read | P4: 1 red |
| Another Admin's token | `token.ts:92` | `token.test.ts:83-85`; `confirm-checks.test.ts:64-68` (403 `FORBIDDEN`) | P3c: 1 red + 1 red |
| Replay after a successful confirm | `confirm-service.ts:202-209`; `repository.ts:232-239` (under the Process Master lock) | Integration `:470-482` (`replayed: true`, same result, no P11, snapshot unchanged); `:484-491` (two at once: one write, one summary); 12.2.8 assertion 5 | P7 (replay ignored): 3 red. P7b (actor filter dropped): **green** (SQR-584-19) |

**Two points checked by reading.**

- **The replay search uses one clock.** `previewedAt` is the database's `now()` at the preview, and `audit_log.created_at` is the database's `date_trunc('milliseconds', clock_timestamp())` (`schema.prisma:139`). So `created_at >= previewedAt` cannot miss the first confirm's summary through clock skew. That is unlike the customer flag of SQR-584-05.
- **Replay after the 30 minutes** gets 409 `IMPORT_PREVIEW_EXPIRED`, because the token is checked before the search. That is the intended behaviour: a lost answer is retried within the preview's life.

## 5. Planted-defect table

Every plant was an uncommitted edit in the review worktree, edited back by hand, never with `git checkout` or `reset`. Line numbers are at `297fd9ba`. "Integration" means real PostgreSQL in my throwaway container.

| # | Rule | File:line | Plant | Tests run | Result |
|---|---|---|---|---|---|
| P1 | Step-up password check | `src/server/services/step-up-service.ts:101` | `… && false`: any password passes | `tests/security/customer-import-confirm-route.test.ts`; `tests/integration/auth/step-up.test.ts` | **Red** (5; 12) |
| P1b | Step-up at the import route | `src/app/api/v1/customers/import/confirm/route.ts:30` | `verifyPassword: () => Promise.resolve()` | confirm route | **Red** (5) |
| P2 | Lockout | `step-up-service.ts:96` | `> limit + 1000` | confirm route; step-up integration | **Red** (2; 5) |
| P2b | Lockout window | `step-up-service.ts:44` | `blockMilliseconds / 2` | confirm route; step-up integration | Route **green**; integration **red** (1). SQR-584-18 |
| P3 | Token MAC | `src/server/services/customer-import-token.ts:84` | `if (false && (…))` | `tests/unit/customer-import-token.test.ts`; `tests/unit/customer-import-confirm-checks.test.ts` | Token **red** (4); confirm-checks **green**. SQR-584-21 |
| P3b | Expiry | `customer-import-token.ts:93` | `false && …` | token; confirm-checks | **Red** (1; 1) |
| P3c | Another Admin | `customer-import-token.ts:92` | `false && …` | token; confirm-checks | **Red** (1; 1) |
| P3d | Strict claims | `src/lib/masters/customer-import-token.ts:51` | `z.strictObject` → `z.object` | token; confirm-checks | Token **red** (1); confirm-checks green |
| P3e | v1 refused | `src/lib/masters/customer-import-token.ts:52` | `v: z.union([z.literal(1), z.literal(2)])` | token; confirm-checks | Token **red** (1); confirm-checks green |
| P4 | File hash | `src/server/services/customer-import-confirm-service.ts:244` | `false && …` | confirm-checks | **Red** (1) |
| P5a | 409 source 1: acknowledged counts | `customer-import-confirm-service.ts:245` | `false && …` | confirm-checks | **Red** (8) |
| P5b | 409 source 2: `intents` length | `customer-import-confirm-service.ts:249` | `false && …` | confirm-checks | **Red** (3) |
| P5c | 409 source 3: totals tripwire | `customer-import-confirm-service.ts:216` | `false && (…)` | `tests/integration/masters/customer-import-confirm.test.ts` | **Red** (2: `:318`, `:459`) |
| P5d | Tripwire legs | `customer-import-confirm-service.ts:216` | keep only `clearedFields >` | confirm integration; confirm-checks; `customer-import-service.test.ts` | **Green** (18, 20, 10). SQR-584-16 |
| P6a | Change margin removed | `customer-import-confirm-service.ts:212` | `- 0 * MARGIN` | confirm integration | **Red** (1: `:449`) |
| P6b | Change margin halved | `customer-import-confirm-service.ts:212` | `- MARGIN / 2` (15 s) | confirm integration; `tests/unit/transaction-budget.test.ts`; confirm-checks | **Green** (18, 4, 20). SQR-584-17 |
| P7 | Replay (idempotency) | `customer-import-confirm-service.ts:203` | `if (false && first !== null)` | confirm integration | **Red** (3) |
| P7b | Replay bound to the Admin | `src/server/repositories/customer-import-repository.ts:236` | `actor_id = $actor` → `$actor IS NOT NULL` | confirm integration; write integration | **Green** (18, 13). SQR-584-19 |
| P8a | All or nothing: writes | `customer-import-repository.ts:244` | `clientFor(db, undefined)` (autocommit) | confirm integration; write integration | **Red** (12; 1) |
| P8b | All or nothing: audit | `customer-import-confirm-service.ts:226-235` | `transactions.run((own) => audit.recordMany(own, …))` | confirm integration, `-t "all or nothing"` | **Red** (2, on the snapshot assertion) |
| P8c | Restore row count | `customer-import-repository.ts:182` | `… && false` | write integration | **Red** (1) |
| P9a | Rule 1 "taken" | `src/lib/masters/customer-import-plan.ts:106` | `false && …` | `tests/unit/customer-import-confirm-plan.test.ts`; confirm integration | Plan **red** (3); integration green (SQR-584-23) |
| P9a2 | Rule 1, 12.3.3 condition | `customer-import-plan.ts:106` | drop `&& shown !== 'problem'` | confirm-plan | **Red** (3: (a), (b), (c)) |
| P9b | Rule 2 "action changed" | `customer-import-plan.ts:273` | `false && …` | confirm-plan; confirm integration | **Red** (8; 3) |
| P9c | Rule 3 "own customer changed or deleted" | `customer-import-plan.ts:277` | `false && …` | confirm-plan; confirm integration | **Red** (6; 3) |
| P9d | Change flag `OR created_at` | `customer-import-repository.ts:204` | keep `updated_at >` only | write integration; confirm integration | **Green** (13, 18). SQR-584-22 (Info) |

**Totals:** 26 plants: the brief's rules plus probes of their edges. **22 caught** (at least one test red). **4 green:** P5d, P6b, P7b (findings SQR-584-16, 17, 19) and P9d (Info, SQR-584-22). P2b is caught, but only by the shared integration test, not at the import route (SQR-584-18).

## 6. Security summary

| # | Check | Result |
|---|---|---|
| S1 | Refusal order (401, 403, leading part, step-up, then the body) | Unchanged since delta 1; P1b shows that the route test pins the step-up call |
| S2 | Lockout | Item (a): proven |
| S3 | Token integrity and binding | Item (d): proven |
| S4 | Write atomicity, audit in the same transaction | Item (c): proven |
| S5 | Idempotency | P7 red; the search is single-clock (section 4). The actor filter is defence in depth, and untested (SQR-584-19) |
| S6 | What can be written that was not previewed | Rules 1 to 3 and the tripwire are proven red under plants. The tripwire's "numbers removed" leg is untested (SQR-584-16) |
| S7 | Test data | Invented only (`EX*`, `example.invalid`, `00000 …`); my container used invented throwaway passwords given on the command line. No `.env` was read and no `.xlsx` opened |

## 7. The fix commits since `297fd9ba` (read only)

| Commit | What it changes | Touches (a) to (d)? |
|---|---|---|
| `c7af6078` SQR-584-11 | `customer-import-confirm-dialog.tsx`: the lockout sentence and the muted line inside one `FIELD_BOX`, the `Lock` icon, no `aria-invalid` on the disabled box. `role="alert"` and `aria-describedby={lockedId}` are kept. Markup tests extended | **No.** Client markup only; the server lockout and route are unchanged |
| `b1a58516` SQR-584-12 | Comments in `customer-import-planner.ts:8` and `customer-import-token.ts` (server, the header and `:46`): "one clock" replaced by the ADR's words | **No.** Comments only; no executable line |
| `2cb6d77c` SQR-584-13 | `confirm-plan.test.ts`: the P11 tests now pass the preview's letters, as the real confirm does; rule 1 pinned for `a`, `u`, `r` and `n` with `it.each` | **No source change.** It strengthens (b)'s rule 1 and rule 3 tests |

None of the three changes the token, the step-up, the transaction or the plan logic. So the results of this review, run at `297fd9ba`, hold at the PR head `2cb6d77c`.

## Findings

| ID | Severity | File:line | Rule / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------|-------|--------|---------------|
| SQR-584-15 | **Major** | `tests/integration/masters/` (missing); compare `customer-import-reader.test.ts:140` (the preview's 2,000 rows) | AC-4 ("2,000 invented rows are written within the 30 s budget, also behind a connection pooler in transaction mode … CI fails only above 30 s"); Testing Notes ("lock order against a parallel Process Master add", "2,000 rows behind a pooler"); NFR-037 | No test writes 2,000 rows through the confirm. No test runs the confirm behind a pooler (no pooler in CI at all). No test races the confirm with a Process Master add. The PR body does not record any of them as deferred or ruled out | The heaviest path of the story (one transaction holding the Process Master lock, `jsonb_to_recordset` over 2,000 rows, the 30 s statement limit) has no measured figure, and CI cannot fail on it as AC-4 says it must. A regression in the set-based statements would pass every check | Add an integration case: seed 2,000 customers, preview a 2,000-row file of updates and adds, confirm, assert `applied` and time `< 30_000` ms in the failure message, as `customer-import-reader.test.ts:154` does. Add a lock-order case: open a transaction that adds a process item and holds it, start the confirm, commit the add, and assert the confirm completes, not deadlocked, with the new item's rate on the added customer. The pooler: either a CI job with PgBouncer in transaction mode, or a decision logged by the architect that 14.05's rehearsal covers it |
| SQR-584-16 | Minor | `src/server/services/customer-import-confirm-service.ts:216`; the only tests `customer-import-confirm.test.ts:318`, `:459` | AC-6 (tripwire: "clear, remove or restore **more**"); ADR-023 12.2.3 | Both tripwire tests make the plan clear one more **field**. P5d (keep only `clearedFields >`) leaves every test green, so the `removedNumbers` and `toRestore` legs are unpinned. `removedNumbers` is reachable: a writer that adds a number without bumping `updated_at` leaves the row an update that now removes one more number. `toRestore` is unreachable while rule 2 holds (a restore needs an `r` letter, and `restored` equals the count of `r`), so that leg is defence in depth | A refactor that drops a leg passes CI. That leg is the last guard against an unpreviewed number removal by a writer that forgot `updated_at` | Add a sibling of `:318`: seed `EXVALVE` with two numbers, preview a row with one, then `INSERT INTO customer_phones` a third without touching `updated_at`; expect 409 `IMPORT_PREVIEW_CHANGED` and an identical snapshot. For `toRestore`, a unit test of the confirm with a fake repository whose plan restores one more than the token, or a comment stating the leg is unreachable under rule 2 |
| SQR-584-17 | Minor | `customer-import-confirm-service.ts:212`; tests `customer-import-confirm.test.ts:449` (10 s), `:459` (31 s); `tests/unit/transaction-budget.test.ts:50-53` (pins the constant) | ADR-023 12.2.6; R-C4-15 | The constant is pinned at 30 s, but its use is tested only at 10 s and 31 s. P6b (`MARGIN / 2`, 15 s) leaves everything green | A margin cut in the service, say by a refactor to `MARGIN / 2` or to the wrong constant, would narrow R-C4-15's control unseen | Add a case at 25 s inside the margin (row 3 skipped as changed), or a confirm unit test with a fake repository asserting `readAllForImport` gets `since === previewedAt − 30_000` |
| SQR-584-18 | Minor | `tests/security/customer-import-confirm-route.test.ts:69-70` (fake throttle store, frozen clock); `tests/integration/auth/step-up.test.ts:186-205` (real, through a test route) | AC-2 (the lockout "answer is 429 … after five failures elsewhere"); coordinator's item (a) | No single test drives the lockout **through the import confirm route** on PostgreSQL. The window is proven only on the shared service through a JSON test route. P2b (window halved) leaves the confirm route test green | Low: the route calls the shared singleton (`composition.ts:196`) with the session user, and P1b and P2 show the wiring is pinned. But the claim "the import is locked for 15 minutes" rests on two tests that each prove half | One integration case: the confirm route's `POST` with `getStepUpService` mocked to a service over `db.throttles` and a movable clock. Five wrong passwords, then the right one at +15 min − 1 ms is 429 with the body not read, and at +15 min it reaches the confirm |
| SQR-584-19 | Minor | `tests/integration/masters/customer-import-confirm.test.ts:493-503`; `src/server/repositories/customer-import-repository.ts:236` | AC-7; test adequacy | The test is titled "does not answer the result of another Admin's preview **or** of another preview of the same file", but only does the second. P7b (the `actor_id` filter dropped) stays green | Defence in depth only: another Admin's token is refused 403 before the search (`token.ts:92`, P3c red). But the title claims a proof that does not exist | Either retitle, or add the case: insert a `customer.import.confirmed` row with the same `object_id` and **another** `actor_id` after the preview, confirm, and expect `replayed: false` with real writes |
| SQR-584-20 | Info | `customer-import-confirm.test.ts:516-538` and `:540-557`; `customer-import-write.test.ts:211-218` | AC-4; coordinator's item (c) | What the matrix injects is a JS error **after** a statement completes, not a database error inside one. The one real database refusal at confirm level (`:540`) uses a one-row file, and the multi-row one (`write.test.ts:211`, an add then a restore count mismatch) has no audit | None found: PostgreSQL makes each set-based statement atomic, and P8a and P8b show the tests catch writes or audit leaving the transaction | Make `:540` a five-row world (`seedWorld`) with the racing Name on the last add, so the database refuses after the updates and restores have run, and keep the four-table snapshot |
| SQR-584-21 | Info | `tests/unit/customer-import-confirm-checks.test.ts:51` | Test adequacy (d) | The case "signed with another key" is `'e30.AAAA'`: `e30` is `{}`, which fails the schema whatever the MAC. P3 (MAC off) leaves confirm-checks green; the MAC is proven only by the token unit test | The confirm uses `verifyImportToken` directly, so the unit proof carries. The case's name promises more than it tests | Sign a full, valid set of claims with another secret (`signImportToken(claimsFor(…), 'other-secret…')`) for that case; optionally add a v1 token case at confirm level |
| SQR-584-22 | Info | `src/server/repositories/customer-import-repository.ts:204` | Delta 1 section 2 ("this is why the `OR created_at` in the flag matters") | P9d (`updated_at >` only) stays green. A customer insert sets `updated_at = created_at` (`schema.prisma:252-253`), so `updated_at` alone already flags a new customer. The `created_at` half is redundant defence, untested | None; a correction to delta 1's wording | Keep it as defence and say so in the comment, or pin it with a write test that inserts a customer with `updated_at` older than `created_at` |
| SQR-584-23 | Info | `customer-import-plan.ts:106`; confirm integration has no "taken" case | AC-6 sentence 1 | Rule 1 is proven by unit tests only (P9a: plan 3 red, integration green). With rule 1 off, the row falls to P06 and is still skipped | Wording only; no write | Optional: a 12.2.8-style integration case where a hand add takes an add row's Name after the preview, expecting `{ code: 'P11', column: 'Customer Name', taken: true }` |
| SQR-584-24 | Info | — | Praise | The confirm's refusals are all before the transaction and proven with a repository that throws if touched. The per-statement injection matrix with a four-table snapshot is the strongest all-or-nothing test in the codebase. The token's strict schema, version literal and `restored` cross-check each turn a planted defect red. The step-up integration test proves the lockout's window to the millisecond. The developer's fix commits are tight and kept the 14.02 blob identical | — | — |
| SQR-584-07 (carried) | Minor | PR #1112 body | CLAUDE.md §7.1 (the PR body is the Dev Record) | Still says the previewed totals come "from the token's three counts", names the range `b8758810..f8d44ce7`, and keeps the resolved phone-value item | The merge reader sees a stale design | Rewrite "What it adds" and "Open items"; record SQR-584-15's decision there |

## Issues for other roles

- **developer (14.03):**
  - SQR-584-15 (Major): the 2,000-row confirm test and the lock-order test.
  - SQR-584-16 to 19 (Minor): one test each.
  - SQR-584-07: the PR body.
  - SQR-584-20 and 21 (Info) are cheap.
- **solution-architect:** SQR-584-15. Rule whether the pooler run of AC-4 is a CI job or the 14.05 rehearsal, and log it. SQR-584-16: whether the `toRestore` leg of the tripwire is kept as stated defence.
- **orchestrator:** keep #1112 a draft (DL-734). After SQR-584-15 to 19, a short delta review of the new tests only. Items (a) to (d) need no re-review unless the token, step-up, transaction or plan code changes.

## 8. Clean-up evidence

- Container `aqp584-review-pg`: removed with `docker rm -f aqp584-review-pg` (exit 0). `docker ps -a --filter name=aqp584-review-pg` lists nothing. No other container was touched.
- Review worktree: `git status --short` and `git diff --stat` show no tracked change. Only the untracked `node_modules/` and the ignored `src/generated/prisma/` remain from the install and `prisma generate`.

## Hand-off

- Status: COMPLETE
- Verdict: **REQUEST CHANGES**. Blocker 0, Critical 0, Major 1 (SQR-584-15), Minor 4 new (SQR-584-16 to 19) and 1 carried (SQR-584-07), Info 5 (SQR-584-20 to 24). Items: (a) proven, (b) proven with three test gaps, (c) proven, (d) proven
- Artefacts written/updated: `docs/06-reviews/AQP-584/combined-security-quality.md` (records-u worktree; not committed, as briefed)
- Jira / GitHub updates: PR #1112 review (COMMENT) with this verdict. Read only: Jira AQP-584 (`getJiraIssue`), `gh pr view 1112`
- Open questions: the architect's ruling on the pooler half of SQR-584-15
- Risks raised: none new. SQR-584-17 touches R-C4-15 (the margin's width is not pinned where it is used)
- Recommended next agent: developer (14.03), for SQR-584-15 test-first, then SQR-584-16 to 19; then a short delta review
