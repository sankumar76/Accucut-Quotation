# Review Report — CR-03 final full review (AQP-669 to AQP-688, label `cr-03`) — Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality |
| Review round | 1 (final full review, CLAUDE.md §9 rule 3; includes master's condition C-676-2 re-checks) |
| Base…branch | `master` (the CR-03 G8 candidate) |
| Commit reviewed | `9ba739b0` (detached worktree, read only) |
| Date | 2026-12-28 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary

The CR-03 code on `master` is correct as read: checkpoint save with master data, the revert and its preview, undo, Deleted checkpoints (restore and permanent delete), the per-record revert audit entries and the default rates on revert all follow ADR-022 (with Addenda 1 to 5) and the PRD's AC-CR3-* and story ACs. The three mandatory re-checks pass. (a) AQP-685 / #1218 reads every customer row inside the revert transaction, under the six table locks, and the plan, the apply and the history follow the same rule. (b) QLT-02, QLT-03 and QLT-04 of #1217 are fixed by #1231. (c) The one CR-03 migration follows the DEF-163 transaction rule and ADR-025's lock_timeout rule. There are **no Blocker, Critical or Major findings**. Two Minor items remain: a missing interleaving test, and the wording of AQP-682 AC-F4 (QLT-05 of #1217). There are also four Info notes, one of which judges QLT-06 of #1217 as by design. Good practice: one pure plan (`planMasterRevert`) is shared by the preview and the revert, the base check covers customers with no rate row, the apply is set-based in a fixed lock order, and the database guards (hide, restore and purge) fail closed.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 2 |
| Info | 4 |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Unit, integration and E2E tests | not run | **Not run.** The brief forbids builds, test runs and npm. I read the tests listed in the AC table below; I have not executed them, so I make no claim that they pass. The CI result on `9ba739b0` is the evidence for green. |
| Coverage | not run | Not run, for the same reason. |
| Fix commits are on the reviewed head | `git merge-base --is-ancestor` | `4717eecc` (#1218) and `2c29d8a4` (#1231) are both ancestors of `9ba739b0`. |
| Issue #1217 | `gh issue view 1217 --comments` | Open. The last comment says QLT-02 to QLT-04 were fixed by #1231 and that QLT-05 and QLT-06 stay open. |
| Jira | Atlassian MCP, JQL `project = AQP AND labels = cr-03`; AQP-671, AQP-682, AQP-685 read | 17 issues. The stories are Done and EPIC-13 (AQP-668) is To Do. The AC-C310-*, AC-C33a-* and AC-F* texts were read from Jira. |
| Migration rule guard | read `tests/unit/migration-transactions.test.ts` | `20261223100000_checkpoint_master_data` is not in `FROZEN_NAMES`, so rules 2 and 3 of the guard apply to it. |

## Mandatory re-checks (master's condition C-676-2)

### (a) AQP-685 / #1218: default rates on revert. PASS

- **The read is inside the transaction and under the locks.** In `config-checkpoint-service.ts:343-348` the steps run in order: the target `FOR SHARE`, then `lockMasters`, then `readAndPlan`. `listCustomerIds(tx)` runs at line 247 after `readMasterSnapshot(tx)` (line 245) and before the base check (line 249). `lockMasters` locks `process_items, materials, treatments, exchange_rates, customers, customer_rates` in that fixed order and `SHARE ROW EXCLUSIVE` (`master-revert-repository.ts:102,316`). No customer or customer-rate write can commit between the read and the apply. The list reads all rows, deleted ones too (`master-revert-repository.ts:271`).
- **The plan, the apply and the history follow one rule.**
  - Plan: `customersToDefault` (`revert-plan.ts:100-103`) and `planCustomerRates` (`revert-plan.ts:220-245`) loop over `customerIds`, not over the snapshot.
  - Apply: the defaults step (`master-revert-repository.ts:178-185`) runs after step 1 has made `process_items` exactly the target's list, so `CROSS JOIN process_items` is the target's items at the target's defaults. This is the same set and the same values that the plan counts (`revert-plan.ts:244`) and that the history writes (`revert-row-changes.ts:70-84`).
  - AC-C310-4 (no other change) holds. Every customer in a snapshot has a customer row (foreign key), and no customer row is ever erased. So for any state with no customer lacking a rate row, `customerIds` covers exactly the snapshot's customers and the old result is unchanged.
- **Edge case: empty Process Master today, target has items.** Every customer the target lacks, including one with no rate row, gets one cell per restored item at the default. A customer the target holds gets the target's cells. Both are pinned on PostgreSQL through `createCustomer` (`checkpoint-revert-empty-process-master.test.ts:128`) and at the repository level (`master-revert-defaults.test.ts:64`).
- **Edge case: empty Process Master in the target.** Step 1 removes every item and its cells, and `CROSS JOIN` over an empty `process_items` inserts nothing. The plan counts no `added` cells (`thenItems` is empty). The two agree.
- **Edge case: customers added during the revert.**
  - A customer can be created through `createCustomer` or through the import's Confirm. Both take `LOCK TABLE process_items IN SHARE ROW EXCLUSIVE MODE` first (`customer-service.ts:319`, `customer-import-confirm-service.ts:256`). The revert holds the same lock, and also locks `customers`, so a creation that starts during the revert waits for it.
  - After the revert commits, the creation's `INSERT ... SELECT ... FROM process_items` (`customer-repository.ts:254-257`, `customer-import-repository.ts:175-177`) runs as a new READ COMMITTED statement and sees the restored items.
  - If the creation holds the lock first, the revert waits, then lists the new customer with its rate rows.
  - Neither order can deadlock, because `process_items` comes first in every lock sequence.
  - A customer created between the preview and the confirm moves the base, which is the QLT-02 fix below.
  - Only the "revert first, creation waits" order lacks a test (QLT-01 below).

### (b) GitHub #1217. QLT-02, QLT-03 and QLT-04 fixed; QLT-05 and QLT-06 judged

| #1217 / #1218 item | Status | Evidence |
|---|---|---|
| QLT-02 (#1218): the base hashed only the snapshot | **Fixed** | `hashRevertBase` (`master-snapshot-hash.ts:77-83`) adds the sorted IDs of customers with no rate row. It returns the plain snapshot hash when there are none, so the base is unchanged in the usual case. The preview (`config-revert-preview-service.ts:100,113`, REPEATABLE READ) and the revert (`config-checkpoint-service.ts:247-249`, under the locks) compute it the same way. The deleted customers in the list cause no false 409, because a soft delete changes neither the list nor any rate. Tested by `checkpoint-revert-empty-process-master.test.ts` ("QLT-02 of the review of PR 1218": stale base gives 409, password not asked, nothing written, a fresh preview matches) and by the unit case in `checkpoint-revert-lock-order.test.ts`. |
| QLT-03 (#1218): the test did not pin where `listCustomerIds` runs or on which transaction | **Fixed** | `checkpoint-revert-lock-order.test.ts` records the event `list-customers` and the `tx` that it and `lockMasters` receive. It asserts that the list comes after `lock-masters` and before `password`, is called once, and uses the same `tx` object as the locks. The whole event sequence is pinned in three cases. |
| QLT-04 (#1218): no test followed AC-C310-2's steps through `createCustomer` | **Fixed** | `checkpoint-revert-empty-process-master.test.ts` follows the steps: formulas stop using the rates, every item is deleted through `deleteProcessItem`, a customer is created through `createCustomer`, then preview, then revert. It asserts that the preview counts equal the result counts, the held customer's cells equal its checkpoint cells, and the new customer has every default. |
| QLT-05 (#1216 review): AC-F4's wording | Open. **Minor**, see QLT-02 below | The product owner should reword the AC. No code change is needed. |
| QLT-06 (#1216 review): one entry per customer when one item is removed | Open. **Info (by design)**, see QLT-03 below | Recommend closing it with the note below. |

### (c) DEF-163 and ADR-025 rules on the CR-03 migration. PASS

- `prisma/migrations/20261223100000_checkpoint_master_data/migration.sql` is the **only** CR-03 migration. It is the only folder after `20261222120000_customer_master_details`, which is frozen and not CR-03.
- **The DEF-163 rule is met.** The first top-level statement is `BEGIN;` (line 69) and the last is `COMMIT;` (line 283). No other top-level transaction control appears. The `BEGIN` keywords at lines 131, 154, 183, 237, 262 and 274 are inside dollar-quoted PL/pgSQL or `DO` bodies, which the guard's splitter skips. The header does not repeat the false premise "Prisma runs the file in one" transaction. There is no `-- non-transactional:` marker, and none is needed: the file has no `CONCURRENTLY` statement.
- **The ADR-025 rule is met.** The second top-level statement is exactly `SET LOCAL lock_timeout = '5s';` (line 70). `SET lock_timeout = '200ms'` at line 233 is a `SET` clause of `CREATE FUNCTION purge_hidden_checkpoint` (DL-957 C6). It is part of the function, scoped to the call, and not a top-level statement, so the guard's `LOCK_TIMEOUT_SETTER` (anchored at the start of a statement) correctly does not match it. `LOCK_TIMEOUT_ALLOW_LIST` stays empty.
- The rollback block (header lines 50-66) carries its own `BEGIN`, `SET LOCAL lock_timeout = '5s'` and `COMMIT`.
- The rest of the file is sound as well. DROP TRIGGER and CREATE TRIGGER are in the same transaction. The grants on new objects are guarded by role existence, as in `20261119120000`. The unguarded `REVOKE ... FROM "accucut_app"` and `GRANT ... TO "accucut_app"` follow the existing frozen files (`20261120120000:36`, `20261222120000:64-65`), so they add no new requirement.

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Minor | `tests/integration/config/checkpoint-revert-masters.test.ts:345` (the opposite direction exists; this one is missing); the behaviour depends on `src/server/services/customer-service.ts:319-320` and `src/server/repositories/customer-repository.ts:254-257` | AC-C310-1, AC-C33a-4, NFR-007 | No test pins the "revert first" order for a **customer creation**. The existing case covers "a master writer commits first, then the revert is 409". For the reverse order (the revert holds its locks, `createCustomer` or the import's Confirm waits, then inserts rates), correctness depends on two things: the creation path taking `lockProcessItems` **before** it reads `process_items`, and the rate insert being a statement that runs after the wait. The code is right today, but nothing fails if a later change reorders it. | If a future refactor reads the items before taking the lock (for example, to validate typed rates), a customer created during a revert could get cells for items the revert removed (a foreign key error, 500) or miss the items it restored. That would be the QLT-03 defect (no rates, cannot be repaired from the screen) coming back through a race. It is low likelihood and has a narrow window. | Add one interleaving test on the runtime role, in the style of the (a)/(b) cases. Hold a revert open after `lockMasters`, for example with the `afterStep` seam or a gated step-up. Start `masters.createCustomer`, and assert it is still pending. Let the revert commit. Then assert that the new customer's cells equal the restored `process_items` at their defaults. Use one case where the revert restores an item and one where it removes an item. |
| QLT-02 | Minor | Jira AQP-682 AC-F4 (no code). The code it describes is `src/server/services/revert-row-changes.ts:63-84` and `src/server/services/revert-audit-entries.ts:83-91`; the test that cites it is `tests/unit/config/revert-row-changes.test.ts:245` | AC-F4 against AC-CR3-10, AC-F2, AC-F5; ADR-022 Addendum 4 point 2 (b) | **#1217 QLT-05.** AC-F4 reads: "No entry holds a rate, price or formula value (BR-003)". The per-record `master.*` entries that AC-F5 and AC-CR3-10 require **do** hold rates and prices, in before and after states, as every ordinary master edit's entry does. They go to the Admin-only history (NFR-002). The code is right, and it matches the higher-level AC. Read literally, the AC is not met, and the citing test narrows it to "hold no formula". | This is a traceability defect on a Done critical story. At G8 or audit, a literal reading shows an unmet AC. It could also invite a "fix" that strips values from the history, which would break AC-CR3-10. It has no runtime impact. | The product owner rewords AC-F4: "`config.reverted` holds no rate, price or formula value. The `master.*` entries hold values only in the `MASTER_SHAPES` states, as an ordinary master edit does, readable by the Admin alone (NFR-002, BR-003). No entry holds a formula, and the confidentiality scans stay green." Then close QLT-05 in #1217. The test name can stay. |
| QLT-03 | Info | `src/server/services/config-checkpoint-service.ts:286-292`; `src/server/services/revert-row-changes.ts:70-84` | AC-CR3-10, AC-F2; NFR-033; ADR-018 | **#1217 QLT-06, judged by design.** Removing one item writes one `master.edited` entry per customer whose cells change (501 entries at 500 customers). This is what AC-CR3-10 ("one before → after entry per changed master row") and AC-F2 (one entry per customer) require. The entries go in one `recordMany` and are chunked in `appendMany` (`audit-repository.ts:94`). The volume suite already reverts all 500 customers' cells. #1231's NFR-033 reading on the head of its branch, taken with the per-record entries already in place since #1216, is revert p95 1124.3 ms against a 5000 ms limit. The history of a revert is more detailed than the edit it undoes: `removeInTransaction` writes one entry (`masters-service.ts:354-356`) and drops the cells silently. That is a product matter, not a defect. | None for correctness or speed. The history list holds many rows after a revert at volume. | Close QLT-06 in #1217 with this note. If the product owner wants a lighter history, that is a new AC-CR3-10 decision for the DL, not a fix. Cross-reference: reviewer-performance. |
| QLT-04 | Info | `src/server/repositories/master-revert-repository.ts:271`; `src/lib/config/revert-plan.ts:220` | AC-C310-1 | **Soft-deleted customers are included** in the list the revert reads. They get the restored defaults, are counted in the preview's customer-rate "added" figure, and each gets a `master.edited` entry. This is correct and consistent: adding an item already gives rates to deleted customers (`customer-repository.ts:349-354`), the snapshot holds every `customer_rates` row, and a restored customer then has a full set of rates. | The preview's count can include customers the Admin does not see in the Customer Master. | No change. Optionally, the ux-expert can note in SCR-21's help text that the counts include deleted customers. |
| QLT-05 | Info | `prisma/migrations/20261223100000_checkpoint_master_data/migration.sql:69-70,233,283` | DEF-163, ADR-025 | The migration complies, as described in re-check (c) above. | — | — |
| QLT-06 | Info | — | — | **Good practice.** One pure plan is shared by the preview and the revert (`revert-plan.ts:311`), so the counts the Admin approves are the counts applied. The base covers every input that can change the plan's counts (version, snapshot, customers without rates). The refusals that depend on facts outside the base (open-estimate use, names held by other rows) are recomputed under the locks, before the password. The fixed lock order and `READ COMMITTED` are pinned. Database guards fail closed for hide, restore and purge (pairing with audit entries, one row per statement, transaction-time check). A NOWAIT `busy` result always throws, so an aborted transaction never ends as a silent rollback that looks like success (`deleted-checkpoint-service.ts:192-207`). | — | — |

<details><summary>Detailed notes</summary>

### QLT-01: sketch of the missing interleaving

```ts
// (c) revert first: a customer created while the revert holds its locks waits, then gets the restored set at its defaults.
const gate = deferred<void>();
const reverting = checkpoints.revertToCheckpoint(admin, target, base /* via afterStep or a gated step-up that awaits gate */);
await waitUntilLockHeld('process_items');               // pg_locks, mode ShareRowExclusiveLock, granted
const creating = masters.createCustomer(world.admin, { name: 'Invented Waiting Customer', shortName: 'WAITONE', phone: null, email: null, address: null });
await expectStillPending(creating, 300);
gate.resolve();
await reverting;
const created = await creating;
expect(await cellsOf(created.id)).toEqual(await defaults()); // the restored items, none removed
```

### Other paths read with no finding

- **Save** (`config-checkpoint-service.ts:392-412`, REPEATABLE READ, retried once on 40001 or on the snapshot foreign key). A purge that removes a snapshot row the save matched gives 40001 or the foreign key error, which is retried.
- **Undo** reuses the dialog and its preview (`use-checkpoints-revert.ts:77-81`), so it sends a fresh base. The automatic checkpoint stores the state before the revert, so a customer created while the Process Master was empty returns to having no cells on undo. That is exact.
- **Restore.** "Current" is judged before the transaction. A purely informative race is accepted and documented (QLT-02 of an earlier review).
- **Purge** against a revert or a save: the function's `SHARE ROW EXCLUSIVE` on `master_snapshots` meets the writer's `ROW EXCLUSIVE` and stops after 200 ms with 55P03 (409 `CHECKPOINT_BUSY`), with the audit entry rolled back.
- **Revert body schema.** `baseMasterState` must be 64 lower-case hex characters or null. The output of `hashRevertBase` always fits.
- **The target lock.** `lockVisibleTarget` maps a concurrency failure at the first statement to 404, as AC-C33a-5 requires.

</details>

## Reviewer-specific tables

### AC conformance (PRD AC-CR3-*, via the story ACs that carry them)

The test files are named for the story ACs (AC-C31-* to AC-C310-*, AC-F*). They were read and **not run**.

| AC | Implemented in | Tested by | Result |
|----|----------------|-----------|--------|
| AC-CR3-1 Save holds both | `master-snapshot-repository.ts:93-128`; `config-checkpoint-service.ts:392-412` | `checkpoint-save-list.test.ts`, `checkpoints-save-list.test.ts` (AC-C32-*) | Met |
| AC-CR3-2 Current judged on both | `isCurrentCheckpoint`; `config-checkpoint-service.ts:415-422` | AC-C32-* suites, `checkpoints.spec.ts` | Met |
| AC-CR3-3 Version stays put | `config-checkpoint-service.ts:359` (no new version when the configuration is equal) | `checkpoint-revert-masters.test.ts` (AC-C33a-2) | Met |
| AC-CR3-4 Repeated save | `config-checkpoint-service.ts:402-404` | AC-C32-4 (9 references), `config-checkpoints-screen.test.ts` | Met |
| AC-CR3-5 Revert restores exactly | `master-revert-repository.ts:107-248`; `revert-plan.ts` | `checkpoint-revert-masters.test.ts`, `master-revert-repository.test.ts`, `master-revert-defaults.test.ts` | Met |
| AC-CR3-6 All or nothing | `afterStep` seam, one transaction | `master-revert-repository.test.ts` (AC-C33a-3, one case per step) | Met |
| AC-CR3-7 Estimates untouched | The revert writes no estimate table | `checkpoints-estimates.test.ts`, AC-C33a-6 | Met |
| AC-CR3-8 Approved frozen; Unlock refused | NFR-026 version pinning; `MATERIAL_DELETED` | `checkpoint-revert-masters.test.ts:270`, `revert-preview-estimate-counts.test.ts` | Met |
| AC-CR3-9 Step-up | `config-checkpoint-service.ts:332-339,354` | `checkpoint-revert-masters.test.ts:921,933`, AC-C33a-7 | Met |
| AC-CR3-10 Audit and history | `config-checkpoint-service.ts:286-292,367-375`; `revert-audit-entries.ts` | `checkpoint-revert-master-audit.test.ts` (AC-F5 to AC-F8), `audit-revert-entry.test.ts` | Met (AC-F4 wording: QLT-02) |
| AC-CR3-11 Undo | `saveUndoCheckpoint` (`config-checkpoint-service.ts:303-326`) | AC-C33a-8 cases, `auto-checkpoint-name.test.ts` | Met |
| AC-CR3-12 Open estimates | `countOpenEstimates` in the preview | `revert-preview-estimate-counts.test.ts` | Met |
| AC-CR3-13 Refusals before the password | `refusalsOf` (`revert-plan.ts:257-288`); `assertReady` before step 7 | `revert-plan.test.ts`, `checkpoint-revert-lock-order.test.ts` | Met |
| AC-CR3-14 Configuration only checkpoints | `planConfigurationOnly` (`revert-plan.ts:83-93`) | `checkpoint-master-data-migration.test.ts`, AC-C33a-9 | Met |
| AC-CR3-15 Confidentiality | `assertMayEditConfiguration`; answers hold counts and IDs only | Role matrix, response scan, Engineer import-rule tests (AC-C33a-10) | Met (security detail is reviewer-standards' area) |
| AC-CR3-16 The revert's own check | `revert-plan.ts:334-339` | `revert-plan.test.ts` (AC-C33a-9) | Met |
| AC-CR3-17 Backup and restore | Data only (no code path) | QA restore rehearsal AQP-680 (Done) | Met (by QA) |
| AC-CR3-18 to 26 Delete (hide) | `config-checkpoint-service.ts:450-478`; migration guard 5b | `checkpoints-delete.test.ts`, `checkpoint-hide-guard.test.ts`, `checkpoint-delete-revert-locks.test.ts`, `checkpoints-delete.spec.ts` | Met |
| AC-CR3-27 Deleted view | `deleted-checkpoint-service.ts:108-127` | `deleted-checkpoint-service.test.ts`, `config-deleted-checkpoints-screen.test.ts` | Met |
| AC-CR3-28 Restore | `deleted-checkpoint-service.ts:138-171` | `checkpoints-restore.test.ts`, `checkpoint-restore-guard.test.ts` | Met |
| AC-CR3-29 One name across list and deleted | `findNameHolder`; full index kept; the automatic name loop | `checkpoints-delete.test.ts`, `auto-checkpoint-name.test.ts`, `checkpoint-revert-masters.test.ts` | Met |
| AC-CR3-30 to 35 Delete permanently | `deleted-checkpoint-service.ts:183-209`; `purge_hidden_checkpoint` | `checkpoint-purge.test.ts`, `checkpoints-purge.test.ts`, `checkpoint-purge-audit.test.ts`, `checkpoint-revert-masters.test.ts:429,566` | Met |
| AC-CR3-36 Admin only (deleted view) | `assertMayEditConfiguration` on every method; manifest rows | `config-deleted-checkpoint-routes.test.ts`, role matrix | Met |
| AC-CR3-37 One password lock sentence | Shared `stepup` key; dialog text | `lock-sentence-dialogs.test.ts`, `locked-dialog-states.test.ts`, `checkpoints-delete.test.ts` | Met |
| AC-C310-1 to 5 (AQP-685) | Re-check (a) | `checkpoint-revert-empty-process-master.test.ts`, `master-revert-defaults.test.ts:64`, `revert-plan.test.ts`; NFR-033 reading in #1218 and #1231 | Met (QLT-01 is a test gap for the concurrency branch) |

## Previous Findings (re-check of #1217)

| ID | Prior severity | Status | Note |
|----|----------------|--------|------|
| #1217 QLT-02 (#1216: the preview understated rates with an empty Process Master) | Minor | Fixed | Closed by #1218: the plan loops over every customer row. |
| #1217 QLT-03 (#1216: a customer left with no rates) | Minor (fixed before G8 by the DL's decision) | Fixed | AQP-685, #1218 (`4717eecc`). |
| #1217 QLT-04 (#1216: apply rules pinned only in unit tests) | Minor | Fixed | `master-revert-defaults.test.ts:42,64` on PostgreSQL. |
| QLT-02 (#1218: the base check ignored customers without rates) | Minor | Fixed | #1231 (`2c29d8a4`), `hashRevertBase`. |
| QLT-03 (#1218: the lock-order test did not pin the customer read) | Minor | Fixed | #1231, `checkpoint-revert-lock-order.test.ts`. |
| QLT-04 (#1218: no AC-C310-2 step-by-step test) | Minor | Fixed | #1231, `checkpoint-revert-empty-process-master.test.ts`. |
| #1217 QLT-05 (AC-F4 wording) | Info | Not fixed. Regraded **Minor** (QLT-02 here) | A product-owner Jira edit, no code. |
| #1217 QLT-06 (per-customer entries) | Info | By design (QLT-03 here) | Recommend closing it. |

## Issues for other roles

- **product-owner:** reword AQP-682 AC-F4 (QLT-02).
- **reviewer-performance:** QLT-06 of #1217 / QLT-03 here, for confirmation.
- **developer (hardening window):** the QLT-01 interleaving test.
- **ux-expert (optional):** QLT-04, a possible SCR-21 help note.

## Hand-off
- Status: COMPLETE
- Verdict: APPROVE WITH COMMENTS. Blocker 0, Critical 0, Major 0, Minor 2, Info 4.
- Artefacts written/updated: `docs/06-reviews/final-cr03/quality.md` (in the final-review worktree, not committed)
- Jira / GitHub updates: none (read only, as the brief requires). Read: issue #1217 with comments; Jira JQL `labels = cr-03` (17 issues); AQP-671, AQP-682, AQP-685.
- Open questions: none
- Risks raised: none new
- Tooling gaps: no tests, coverage or build were run (forbidden by the brief). Conformance rests on reading the code and tests plus CI.
- Recommended next agent: master, for the CR-03 G8 recommendation (no finding blocks G8). The product-owner then rewords AC-F4, and QLT-01 goes to the hardening window.
