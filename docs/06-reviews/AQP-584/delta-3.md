# Review Report — AQP-584 (STORY-14.03 "Customer import, password, confirm and result") — Delta review 3

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer). A short delta review of the tests added in answer to the combined security-and-quality review |
| Review round | Delta 3 (after `combined-security-quality.md`, which said REQUEST CHANGES on SQR-584-15) |
| PR | #1112 (draft, `do-not-merge` until after G8, DL-734) |
| Commits reviewed | `297fd9ba..770b44c7` on `feat/AQP-584-customer-import-confirm`. `c7af6078`, `b1a58516` and `2cb6d77c` were already read in section 7 of the combined review, so this delta is `2cb6d77c..770b44c7` (8 commits, 5 test files, +553 / -20, **no source change**). Pushed up to `788c3366` (the PR's `headRefOid`). `770b44c7` is local only |
| Earlier reports | `delta-1.md` (SQR-584-01 to 10), `delta-2.md` (11 to 14), `combined-security-quality.md` (15 to 24). New findings start at **SQR-584-25** |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS.** SQR-584-15 (Major) is **closed**. SQR-584-17, 18, 19 and 21 are closed. SQR-584-16 is closed for the reachable leg, and its `toRestore` half carries on as Info. There is no Blocker, Critical or Major. One new Minor (SQR-584-25, the PR body) and four new Info |

## Summary

- **Each new test proves its finding.** I read every test against the source and worked out what each likely plant does (section 2). Each one turns red, through the assertion it was written for or through an earlier refusal. The PR body says each test was shown red under a local plant and then reverted. It does not list the plants (SQR-584-25).
- **The lock-order test is now sound** (section 3). The first test uses a file with an **add only**, so the table lock is the only lock the confirm can wait for. If the confirm's `lockProcessMaster` is planted away, the confirm never waits and `waitUntilSomeoneWaits` throws. If the lock is moved after the write, the new customer misses the new item's rate. The second test catches a lost table lock through its outcome: the add's `INSERT … SELECT` snapshot cannot see the imported customer, so `customersMissingARate()` gives `['EXNEW']`. The developer's comment at `:200` explains correctly why the first version stayed green: the update's `FOR UPDATE` row lock waits on the add's `FOR KEY SHARE`.
- **The 30 s assertion is meaningful as AC-4's contract** (section 4). It times the whole confirm, including the second read of the workbook, which runs outside the transaction. It uses the AC's literal 30 s, not `IMPORT_TRANSACTION_BUDGET`, so a raised budget cannot also raise the bar. It also proves the most important fact: 2,000 rows fit inside the 30 s transaction timeout. It is a coarse detector of slowdowns, as designed (SQR-584-29, Info).
- **The lockout test cannot leak state** (section 5). It uses its own scratch database, which is dropped in `afterAll`. Its `vi.mock` calls are scoped to the file, and its step-up service and clock are its own. It stubs the environment the same way as its two sibling files.
- **SQR-584-15 is closed** (section 6). The 2,000-row test and both lock orders run in CI on a direct connection. The pooler half has manual evidence under ruling C. Its CI job is tracked as #1118 (post-G8), and the configuration risk is recorded as RISK-057 and DL-782.

| Severity | New in this delta | Carried open |
|----------|-------------------|--------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 1 (SQR-584-25) | 0 |
| Info | 4 (SQR-584-26 to 29) | 2 (SQR-584-16, the `toRestore` half; SQR-584-20, not done, accepted by the coordinator) |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta list | `git log --oneline 297fd9ba..770b44c7`, `git diff --stat` (both ranges) | 11 commits in the range, of which 8 are new to this review. Test files only |
| Delta read | `git show` of each new commit. Read in full: `customer-import-confirm-load.test.ts`, `customer-import-confirm-lockout.test.ts`, the route `confirm/route.ts`, `confirm()` and `write()` in `customer-import-confirm-service.ts:198-259`, `lockProcessMaster`, `lockCustomers` and `findImportSummary` in `customer-import-repository.ts:217-237`, `IMPORT_TRANSACTION_BUDGET` and the margin in `transaction.ts:52-63`, `customers-support.ts`, `seed` and `snapshot` in the confirm integration test | Sections 2 to 5 |
| Unit test, locally | `npx vitest run tests/unit/customer-import-confirm-checks.test.ts` at `770b44c7` | **20 passed** |
| Lint | `npx eslint` on the five changed test files | **Clean** (exit 0) |
| Integration tests | Not run locally (they need PostgreSQL; no containers, as briefed) | CI at `788c3366`: **"Stages 1 to 11b" passed**. Per `vitest.config.ts`, stage 11 runs every level, so it includes the load and lockout files. E2E shards 1 to 5 were **pending** when I read them |
| Shared E2E spec | `git rev-parse <branch>:tests/e2e/customers.spec.ts` on the four CR-04 branches | On origin: `7d411628` on all four. Locally: `3264d9d8` on all four (`770b44c7` and its siblings are not pushed) |
| PR body and tracking | `gh pr view 1112`, `gh issue view 1118`; risk register and decision log on the records branch | Section 6; SQR-584-25 |

## 1. Combined-review findings, one by one

| Finding | Commit | Verified | Status |
|---|---|---|---|
| SQR-584-15 (Major) 2,000 rows, pooler, lock order | `951ada05` | `customer-import-confirm-load.test.ts:139-189` (2,000 rows: 1,000 updates, 1,000 adds, against 2,000 stored customers, `< 30_000` with the time in the message, a full count of rows, rates and audit entries afterwards); `:191-276` (both lock orders); the pooler through ruling C (section 6) | **Closed** |
| SQR-584-16 (Minor) tripwire legs | `90141434` | `customer-import-confirm.test.ts:336-347`. Section 2 | **Closed for `removedNumbers`.** The `toRestore` half (a unit test, or a comment saying the leg cannot be reached under rule 2) was not done. It carries on as **Info** |
| SQR-584-17 (Minor) margin | `2d8d4aef` | `customer-import-confirm.test.ts:472-479`. Section 2 | **Closed**. Precision note: SQR-584-28 |
| SQR-584-18 (Minor) lockout through the route | `458fcc81` | `customer-import-confirm-lockout.test.ts:95-117`. Sections 2 and 5 | **Closed** |
| SQR-584-19 (Minor) actor filter | `54039176` | `customer-import-confirm.test.ts:515-532`; the old test is retitled `:534`. Section 2 | **Closed**. Shape note: SQR-584-27 |
| SQR-584-20 (Info) | — | Not done and not claimed; the coordinator accepted that | Carried as Info |
| SQR-584-21 (Info) MAC at confirm level | `788c3366` | `tests/unit/customer-import-confirm-checks.test.ts:57-65`. The `'e30.AAAA'` case is removed, and a forged token with every claim valid takes its place. The control (the same claims under the right key reach the transaction) shows that only the key tells the two apart | **Closed** |
| SQR-585-20 (from the 14.04 review) | `770b44c7` (local) | `tests/e2e/customers.spec.ts:770`: `isPostSaveRefresh` (`:111-114`) checks the method, the pathname, `rsc === '1'` and that there is no prefetch header. That is the inline check it replaces, plus a pathname check that `page.route` already makes. A pure refactor. The blob `3264d9d8` is the same on all four local CR-04 branches | **Fine.** Push all four together, so the shared blob stays identical |

## 2. Does each test prove its finding? (likely plant, then the effect worked out from the source)

| Test | Plant that matches the finding | Why the test turns red |
|---|---|---|
| Removed numbers `:336` | Combined P5d: keep only `totals.clearedFields >` at `confirm-service.ts:216` | The seed sets `updated_at` an hour back (`:97`), and the phone insert does not touch it, so the margin does not flag the row. The plan now removes 2 numbers against the token's 1, so the real code gives 409. With the plant, nothing is refused: the row is written, `rejects` fails, and the snapshot changes. The 409 cannot come from anything else: the acknowledged totals match, and `clearedFields` is 0 on both sides |
| Margin at 25 s `:472` | P6b: `MARGIN / 2` (15 s) at `:212` | With the plant, `EXGEAR` is not flagged, so the row stays an update that now also clears the hand-set State. The tripwire then refuses it with 409 (as in the 31 s test at `:481`), so `await confirm(...)` throws. The test is red through the tripwire rather than through the `skipped` assertion. It is still red, and a cut to any margin below 25 s is seen |
| Other Admin's summary `:515` | P7b: `actor_id = $actor` → `$actor IS NOT NULL` (`repository.ts:236`) | With the plant, the inserted row is found first (`ORDER BY created_at, id LIMIT 1`). Its `before` and `after` are `NULL`, so `safeParse` fails and `write()` throws `conflict()` (`confirm-service.ts:206`). The test is red through a 409, not through `replayed: true` (SQR-584-27) |
| Lockout through the route `:95` | Combined P2b: `blockMilliseconds / 2` at `step-up-service.ts:44` | At +15 min − 1 ms the block would already be over, so the answer is 200 and not 429, and `confirm` is called. Red. A route that stopped using the step-up check (P1b) gives 200 or 400 instead of the five 422s. Red |
| Forged MAC `checks:57` | Combined P3: MAC check off (`token.ts:84`) | The forged token passes, reaches the transaction and throws "The database was touched…" instead of 409. Red |
| 2,000 rows `load:141` | A set-based statement made per row, or a statement over 30 s | A transaction over 30 s is cut off by Prisma's `timeout` and `statement_timeout` (`transaction.ts:52-56`) and throws `DatabaseBusyError`, so the test is red before its own assertion. A confirm over 30 s in total, counting the workbook read, is red at `:176` |
| Lock order 1 `load:203`, lock order 2 `:238` | `lockProcessMaster` removed from `confirm()` (`confirm-service.ts:254`) | Section 3 |

## 3. Is the lock-order test sound now?

**Yes.** The confirm takes `LOCK TABLE process_items IN SHARE ROW EXCLUSIVE MODE` (`repository.ts:217`) as the first statement of its transaction (`confirm-service.ts:253-254`). The Process Master add takes the same lock (`master-repository.ts:126`). That mode conflicts with itself, so either transaction waits for the other.

- **Test 1: the add holds the lock, then the confirm runs (`:203-236`).** The file is `[added]` only. The add has inserted rates for `EXVALVE`, which takes `FOR KEY SHARE` on that row through the foreign key. A confirm with no update takes no row lock that conflicts with it. Its inserts take `ROW EXCLUSIVE` on `customer_rates` and a foreign-key `ROW SHARE` on `process_items`, and neither conflicts with the add's locks. So **the table lock is the only thing the confirm can wait for**:
  - With the lock removed, the confirm finishes at once, and `waitUntilSomeoneWaits('the confirm')` throws after 3 s. Red.
  - With the lock taken after the write, the confirm waits only after it has inserted `EXNEW` with 15 rates. The add commits and then the confirm commits, so `customersMissingARate()` gives `['EXNEW']`. Red.
  - With the real code, under READ COMMITTED, the confirm's statements after the lock see the committed new item, so `EXNEW` gets 16 rates. Green.
  - The comment at `:200` says correctly why the first version, which had the update, stayed green under the plant: `lockCustomers` (`FOR UPDATE`) waited on the add's `FOR KEY SHARE`, and after the add committed, the confirm's insert saw the new item.
- **Test 2: the confirm holds the lock, then the add arrives (`:238-275`).** The gate sits inside `writeImport`, after `lockCustomers`, so the confirm also holds `EXVALVE` `FOR UPDATE`. With the table lock removed, the add still waits, on the row lock this time, so the "waits" check stays green. But the add's `addProcessItemToCustomers` statement has already taken its snapshot before `EXNEW` commits. `EXNEW` never gets the new item, and `customersMissingARate()` turns the test red. **The outcome assertion is what carries this test, not the wait.** That is the right thing to pin.
- **No deadlock in either order:** both writers take the table lock first, and only then any row lock.
- **Robustness:** `waitUntilSomeoneWaits` is limited to `current_database()`, which is a scratch database per file, so other files' sessions cannot make it pass. A failed set-up before the gate opens hangs the test until Vitest's 5 s limit instead of failing with its cause (SQR-584-26, Info).

## 4. Is the 30 s budget assertion meaningful?

**Yes, as the contract AC-4 states.** It is coarse by design.

- It times `confirm()` end to end (`load:171-173`). That is the token check, the SHA-256 of the file, a second full read of the 2,000-row workbook (outside the transaction), and the transaction. The transaction alone is already limited to 30 s by `IMPORT_TRANSACTION_BUDGET`, so the assertion adds the part outside it. **It fails only above 30 s**, which is what AC-4 says CI must do.
- It uses the AC's own `30_000` (`:32`), not the budget constant. If someone raised the budget, and with it the change margin (`transaction.ts:63`), the test would still hold the line at 30 s. That is correct.
- The data are representative: 2,000 stored customers with phone and rate rows, a 50/50 mix of updates (a field cleared, numbers replaced) and adds (15 rates each), and the counts afterwards (customers, phones, rates, audit) prove one complete write.
- It does not catch moderate slowdowns. The figures are 1.6 to 3.2 s, both direct and through the pooler, so only a slowdown of about ten times would turn it red. The file has no restores and no problem rows (SQR-584-29, Info; watching trends is reviewer-performance's job).

## 5. Can the lockout-through-the-route test leak state?

**No.**

- **Database:** `openAuthDatabase()` creates and migrates a scratch database (`auth-database.ts:26`) and drops it in `close()`, which runs in `afterAll` (`lockout:71-73`). The throttle rows die with it.
- **Modules:** `vi.mock` of `@/server/auth/session`, `@/lib/logger` and `@/server/composition` (`:29-31`) is hoisted per file. The real `getStepUpService` singleton is never built. The step-up service in the test is a new one with its own clock, which only this file moves (`:67`).
- **Environment:** `vi.stubEnv('APP_ORIGIN', …)` (`:76`) is not undone. That matches `tests/integration/auth/step-up.test.ts:136` and `tests/security/customer-import-confirm-route.test.ts:67`. With Vitest's default isolation, each file runs in its own process, so the stub does not reach another file.
- **Within the file:** one test, and `beforeEach` resets the clock and both mocks.

The test proves the window and "the confirm is not reached" through the real route and `withRoute`. "The body is not read" stays proven by the route security test, as the combined review accepted.

## 6. Is SQR-584-15 closed?

**Yes.** The finding had three parts.

1. **2,000 rows within 30 s, failing CI only above 30 s:** done, in CI, on a direct connection (section 4). CI's "Stages 1 to 11b" passed at `788c3366`.
2. **Lock order against a parallel Process Master add:** done, both orders, sound (section 3).
3. **Behind a transaction-mode pooler:** the finding's own fix allowed "either a CI job … or a logged decision". Ruling C chose manual evidence now and a CI job after G8.
   - The evidence is in the PR body: PgBouncer 1.26.1 in transaction mode in front of PostgreSQL 17, three passes (2,447, 1,604 and 2,251 ms; direct 1,802, 3,219 and 2,241 ms), no pooler errors.
   - The follow-up is tracked: #1118 is open and labelled `follow-up`.
   - The configuration lesson it found is recorded as RISK-057 and DL-782, and `hosting-h1-dual-target.md` lists "CR-04 AC-4, pooler half (#1118, after G8)".
   - G8 is not exposed: neither the Windows target nor the hosted preview has a pooler (DL-782).

**What is left is a recorded, tracked deferral, not an open review finding.** The G8 record should list AC-4's pooler clause as "met by manual evidence; CI job #1118 after G8", so nobody reads AC-4 as fully automated.

## 7. Findings

| ID | Severity | File:line | Issue | Impact | Suggested fix | Test that would catch it |
|---|---|---|---|---|---|---|
| SQR-584-25 | Minor | PR #1112 body, section "Combined security and quality review response" | (a) The test files are **swapped**: SQR-584-17's test is in `tests/integration/masters/customer-import-confirm.test.ts:472`, not `customer-import-confirm-checks.test.ts`; SQR-584-21's is in `tests/unit/customer-import-confirm-checks.test.ts:57`, not `customer-import-confirm.test.ts`. (b) "Each new test was shown red under a local plant" names no plants. Delta 2 and SQR-584-07 asked for the planted runs to be recorded (plant, which tests went red, how many). (c) "Shared files: blob `7d411628`" will be wrong once `770b44c7` and its siblings are pushed (`3264d9d8`). (d) The `toRestore` half of SQR-584-16 is not mentioned | The PR body is the Dev Record (CLAUDE.md §7.1). Someone checking the merge or G8 is pointed to the wrong file, and cannot repeat the plant evidence | Fix the two file names. Add a four-column table (test, plant at file:line, red count, reverted), as was done for SQR-584-07. Update the blob after the push. Add a line for SQR-584-16's `toRestore` leg (deferred as Info, or a pointer to the architect's answer) | — (records) |
| SQR-584-26 | Info | `tests/integration/masters/customer-import-confirm-load.test.ts:218`, `:257` | `await holding.opened` waits for ever if the other party fails first. That happens if the add's transaction rejects in test 1, or if the confirm rejects before `writeImport` in test 2 (for example a 409). The test then ends at Vitest's 5 s limit with "timed out" and an unhandled rejection, not with its cause | A future regression shows up as a confusing timeout | `await Promise.race([holding.opened, confirming.then(() => { throw new Error('the confirm finished before it held the lock'); })]);` and the same for `adding` in test 1 | Plant a 409 before the write: the failure message names it |
| SQR-584-27 | Info | `tests/integration/masters/customer-import-confirm.test.ts:521-525` | The other Admin's summary row has `before` and `after` set to `NULL`. Under P7b the confirm finds it and throws `conflict()` at `confirm-service.ts:206`, instead of answering `replayed: true` with another Admin's result | Still red under the plant. But if the replay branch is ever changed to skip a summary it cannot parse, the test would go green with the actor filter gone | Copy a real summary: run a first confirm as `caller`, then `UPDATE audit_log SET actor_id = $other` on that `customer.import.confirmed` row (as the owner) and confirm again; or insert real `before` and `after` JSON | P7b: red through `replayed: true` |
| SQR-584-28 | Info | `customer-import-confirm.test.ts:474` | 25 s catches a margin cut below 25 s. A margin of 26 to 29 s would go unseen. `transaction-budget.test.ts` pins only the constant | Small: such a cut would need a deliberate odd offset | Pin at 29 s (or `CUSTOMER_IMPORT_CHANGE_MARGIN_MS - 1_000`) | `MARGIN - 2_000` at `:212` |
| SQR-584-29 | Info | `customer-import-confirm-load.test.ts:158-176` | Only `< 30 s` is asserted. At 1.6 to 3.2 s, only a slowdown of about ten times turns it red. The file has no restores and no problem rows | Not an AC gap (AC-4 asks for exactly this). A slow statement for restores would not be measured | Optional: add 100 archived customers restored by the file. Trend watching belongs to reviewer-performance | — |
| SQR-584-16 (carried, now Info) | Info | `src/server/services/customer-import-confirm-service.ts:216` | The `toRestore` leg is still untested and has no comment. The architect's question from the combined review is unanswered | Defence in depth only: it cannot be reached while rule 2 holds | A one-line comment, or a unit test with a fake repository, after G8 | Combined P5d variant: keep `clearedFields` and `removedNumbers` |
| SQR-584-30 | Info (praise) | `load:200`, `load:100-108`, `checks:63-64` | The redesign of the lock-order test is well reasoned, and its comment records why the first version could not fail. Checking the outcome with `customersMissingARate()` makes test 2 independent of where the wait happens. The MAC test's positive control is good test design | — | — | — |

## Issues for other roles

- **developer (14.03):**
  - SQR-584-25: the PR body.
  - Push `770b44c7` together with the three sibling branches, so `tests/e2e/customers.spec.ts` stays the same blob everywhere.
  - SQR-584-26 to 28 are optional and cheap.
- **solution-architect:** the `toRestore` question from SQR-584-16 is still open. Either a comment, or "defence in depth, untested" stated in ADR-023.
- **orchestrator:**
  - CI at `788c3366`: "Stages 1 to 11b" passed, E2E was pending, and two jobs had failed ("CI feedback time" and "Lighthouse reference run"). Their cause was not looked at here.
  - Re-check CI after `770b44c7` is pushed.
  - Record AC-4's pooler clause in the G8 record as "manual evidence, #1118 after G8".
- **master:** nothing from this delta blocks the release unit at the review level.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-584/delta-3.md` (not committed, as briefed)
- Jira / GitHub updates: PR #1112 review comment (COMMENT); Jira AQP-584 hand-off comment. Read only: `gh pr view 1112`, `gh pr checks 1112`, `gh issue view 1118`, Jira comments on AQP-584
- Open questions: the `toRestore` leg of SQR-584-16 (solution-architect)
- Risks raised: none new (RISK-057 already covers the pooler configuration)
- Recommended next agent: developer (14.03) for SQR-584-25 and the push of `770b44c7`; then the orchestrator for CI
- Verdict: **APPROVE WITH COMMENTS**. Blocker 0, Critical 0, Major 0, Minor 1 (SQR-584-25), Info 4 new (SQR-584-26 to 29) plus praise (30), carried Info 2 (SQR-584-16 `toRestore` half, SQR-584-20). Closed: SQR-584-15, 17, 18, 19, 21; SQR-584-16 for its reachable leg
