# ADR-022: Checkpoints include master data (CR-03), with a hide-only delete

| Field | Value |
|-------|-------|
| Status | **Proposed** 2026-12-23, for `master` to log. Nothing is built: no migration, code or test changes with this ADR. **Addendum 1 (same date)** answers the ux-expert's SCR-21 assumptions A1 to A7 (ux-spec 0.84); where the addendum and the body differ, the addendum wins |
| Date | 2026-12-23 |
| Deciders | solution-architect; master (to log); Santhosh, the delivery lead (scope: DL-527, DL-530, DL-531, DL-949; the four delete answers below) |
| Related | CR-03 (DL-527); DL-528 (the R1 SCR-21 notice); DL-530 and DL-531 (OQ-PM-20 to OQ-PM-29, A-CR3-1); DL-949 (the delete is a hide); PRD v0.83 section 6.7, rule (x), FR-078 to FR-080 (CR-03 wording), FR-141, AC-CR3-1 to AC-CR3-26, NFR-004, NFR-007, NFR-026, NFR-033 to NFR-036, NFR-042 to NFR-044; BR-076 to BR-080, BR-106 (proposed); ADR-004 (versioned registry), ADR-007 (immutable calculations), ADR-008 (role projection), ADR-009 (step-up), ADR-018 (`recordMany`), ADR-025 (migration lock bound, AQP-667); sizing `cr03-checkpoint-master-data-sizing.md` (v2 of this date); RISK-042, RISK-043, RISK-063; R-C3-1 to R-C3-11 (sizing section 3); DL-951 (ADR-025 accepted, C2 merge order) |
| Code read | Records worktree `docs/AQP-1-records-u` at `025684ec`: `prisma/migrations/20261120120000_config_checkpoints/migration.sql`; `20261103080000_config_versions/migration.sql:30-50` (`forbid_immutable_change`); `src/server/services/config-checkpoint-service.ts`; `src/server/repositories/config-checkpoint-repository.ts:44-97`; `src/server/services/step-up-service.ts:24-111`; `src/server/services/audit-events.ts:534-536, 765-777`; `src/server/http/route-manifest.ts:377-382`; `src/server/repositories/config-repository.ts:21`. The sizing's `file:line` references are at `be8d37f1`; the ones used here were re-read at `025684ec` |

## Context

**What a checkpoint is today (R1 and R2 as built).** A row of `config_checkpoints`: a name, a `config_version_id`, `created_by` and `created_at`. It holds no snapshot. The table is immutable: the runtime role has no `UPDATE`, `DELETE` or `TRUNCATE`, and the shared trigger `forbid_immutable_change` refuses every change for every role, the owner included. The name is unique ignoring case (`uq_config_checkpoints_name_lower`). The seed checkpoint "Original configuration" is the only row with `created_by` NULL ("no person saved it", repository `:25`, service `:44`). A version is made only by a field or formula change or a revert. A master edit makes none, so three checkpoints saved over master edits all name one version, all show "Current", and none can be reverted to. That is what the delivery lead saw (DL-527 (1)).

**What CR-03 asks.** A checkpoint saves and restores the worksheet set-up **and** the master data (the Process Master, the Material Master, the exchange rates, the Treatment / Color list and each customer's own rate values; no customer record, contact data or mail setting). Estimates, calculations, approvals and the audit trail are never reverted (DL-527, DL-530, DL-531). The sizing note of 1 Dec (section 2) gives the design. This ADR records it.

**What DL-949 adds (23 Dec).** An Admin can delete a checkpoint that is no longer needed. The delete is a **hide**: the checkpoint leaves the list and can no longer be reverted to, which the server refuses too. Its record and its snapshot stay for audit. It asks for the password, the same step-up as a revert. It writes one audit entry, in one transaction. DL-949 (3) binds the storage: "the database's lock on checkpoints stays", and the hide "must not open the snapshot or the checkpoint's saved content to change".

**The delivery lead's answers to the four delete questions (23 Dec, relayed by the coordinator; master records them).** All four are **A**, the product-manager's recommendation:

| Question | Answer | What it fixes in this design |
|---|---|---|
| OQ-PM-35 (Q-del-1) | **A.** The checkpoint that matches the current state may be deleted. The confirmation warns: "This checkpoint matches the current state. After you change anything you cannot go back to it." | No refusal. The dialog reads the list's server `current` flag (C3-2) |
| OQ-PM-36 (Q-del-2) | **A.** An automatic "Before revert" checkpoint may be deleted. The confirmation names the revert it undoes | No refusal. The dialog reads the automatic checkpoint's own name and time, which the revert writes (Decision 3) |
| OQ-PM-37 (Q-del-3) | **A.** A deleted checkpoint's name is free again. The audit trail keeps both, told apart by date | The unique-name index counts visible checkpoints only (Decision 2) |
| OQ-PM-38 (Q-del-4) | **A.** "Original configuration" can never be deleted. Its row has no Delete | A refusal before the password, and a database backstop (Decision 2) |

## Decision Drivers

- **Integrity, all or nothing (NFR-035, NFR-043; R-C3-1).** A revert and a delete each commit whole or not at all. A delete removes 0 rows anywhere.
- **Immutability of what a checkpoint holds (DL-949 (3); NFR-007).** The name, the version, the snapshot and the creator never change, for any role.
- **No change to the meaning of a version (NFR-026; BR-077).** A calculation still names the version it used, and "In use by N estimates" still counts by version.
- **Cost confidentiality (NFR-002, NFR-036, NFR-042).** Snapshots hold rates and formulas (Restricted). No answer, notice, log line or audit entry carries a value.
- **Step-up (NFR-004, now seven actions).** A revert, its undo and a delete each ask for the password, after every refusal that can be known first and before any write.
- **Performance.** Revert p95 5 s or less (NFR-033); delete p95 1 s or less (NFR-044); a master save is not slowed (NFR-010).
- **Storage (NFR-034; DL-949 (2)).** About 0.2 to 0.35 MB per distinct state, assumed. A delete frees nothing.
- **One migration, wrapped, with the ADR-025 line**, and no edit of a frozen file.
- **Simplest design that works.** Each added part is justified below.

## Considered Options

### 1. How master data gets an identity ("versioning")

- **1A. A content hash of a canonical snapshot (chosen).** Rows sorted by ID, decimals as the text the database stores, canonical JSON, SHA-256. It needs no change to any master write, and it de-duplicates identical states.
- **1B. A master change bumps the configuration version.** Rejected: it breaks NFR-026 and the "In use by" count, and it touches every master write.
- **1C. A revision counter kept by triggers on the master tables.** Rejected: it adds a hot single-row lock to every master write and gives no de-duplication.

### 2. How a hide is stored on the immutable checkpoint table

- **2A. Two new columns, `hidden_at` and `hidden_by`, with a narrow trigger exception (chosen).**
  - Pros: one table and one predicate (`hidden_at IS NULL`). A **partial** unique index gives the OQ-PM-37 A name rule in the database, race-free, with no service lock. The runtime role gets `UPDATE` on those two columns only, which also allows the row lock (`FOR SHARE`, `FOR NO KEY UPDATE`) that the revert and the delete need to serialise (PostgreSQL 17 requires `UPDATE` privilege on at least one column for a locking read). The guard pins every other column, now and in the future. `DELETE` and `TRUNCATE` stay refused for every role.
  - Cons: the table is no longer "never updated". It is "updated once, one way, in two columns". The trigger is replaced by a new function, which is a security-relevant change for the combined review. Every read must filter hidden rows (one predicate, tested per path).
  - Cost: about 2.5 to 3.5 h inside C3-1, tests included.
- **2B. A separate insert-only table `config_checkpoint_hides (checkpoint_id PK, hidden_by, hidden_at)`.**
  - Pros: `config_checkpoints` and its trigger stay exactly as they are. The hide table can be fully immutable. A double delete loses on the primary key.
  - Cons: **under OQ-PM-37 A no index can express "unique among visible"**, because a partial index cannot refer to another table. The name rule would move into the service, under a lock the runtime role may not take: `LOCK TABLE ... SHARE ROW EXCLUSIVE` needs `UPDATE`, `DELETE` or `TRUNCATE` on the table, and the role has none. So it needs an advisory lock and loses the database backstop that exists today. The revert cannot hold a row lock on the checkpoint either (no `UPDATE` privilege), so a delete racing a revert is settled only by re-reading. Every read joins two tables.
  - Cost: about the same hours. More risk on the name rule.
  - **It would have been the better choice under OQ-PM-37 B** (the name stays taken): the full unique index stays as it is, so nothing in `config_checkpoints` changes at all. OQ-PM-37 is answered A, so 2B is rejected.
- **2C. The audit log as the state (a checkpoint is hidden when a `config.checkpoint_hidden` entry exists).** Rejected: the audit log is evidence, not state. The list and the revert would read the audit table, and there is still no name rule.
- **2D. Remove permanently.** Rejected by DL-949 (2) while the real snapshot size is within the sizing's range. It is DL-949's stated alternative if R-C3-4's go-live check gives more than about 0.35 MB per distinct snapshot (see Consequences).

### 3. The unique-name rule, under each answer to OQ-PM-37

| Answer | Rule | In the migration |
|---|---|---|
| **A (decided)**: the name of a hidden checkpoint is free | Unique ignoring case **among visible checkpoints**. Hidden rows keep their names; two rows may share a name only if at most one is visible. A hidden row can never be shown again, so no later clash is possible | `DROP INDEX "uq_config_checkpoints_name_lower";` then `CREATE UNIQUE INDEX "uq_config_checkpoints_visible_name_lower" ON "config_checkpoints"(lower("name")) WHERE "hidden_at" IS NULL;`. Existing rows are all visible and already unique, so the build cannot fail. `insertCheckpoint`'s `ON CONFLICT DO NOTHING` has no conflict target, so it covers the partial index unchanged |
| B (not chosen): the name stays taken | Unique ignoring case across every row, as today | No index change; `uq_config_checkpoints_name_lower` stays |

### 4. How a delete and a revert of the same checkpoint are serialised (AC-CR3-26)

- **4A. Row locks: the revert takes `FOR SHARE` on its checkpoint; the delete takes `FOR NO KEY UPDATE NOWAIT` (chosen).** Exactly one of two overlapping requests succeeds, and the other is refused in plain words. No table lock, no advisory lock. A delete never takes a master lock, so it cannot deadlock with a revert.
- **4B. The delete waits for the lock (plain `UPDATE`).** Two overlapping requests would both succeed in serial order (revert, then hide). That is consistent, but AC-CR3-26 asks that exactly one succeed. Rejected.
- **4C. An advisory lock per checkpoint.** It works, but it adds a lock namespace that nothing else uses, where a row lock does the same job. Rejected.

## Decision

### 1. Data model (C3-1: the only migration)

One new migration, after the 33 frozen files. Its first two statements are `BEGIN;` and `SET LOCAL lock_timeout = '5s';` (ADR-025 Decision 1; DEF-163), and its last is `COMMIT;`. It only adds, except for the index and trigger swap on `config_checkpoints`, a table of a few rows. Its header carries the rollback note (point 8).

1. **`master_snapshots`** (new, Restricted): `id` UUID, `content_hash` (SHA-256 hex, UNIQUE), `snapshot` JSONB (CHECK `jsonb_typeof = 'object'`), `created_by` (FK to `users`), `created_at`. It is immutable: `REVOKE UPDATE, DELETE, TRUNCATE` from `accucut_app`, and the `forbid_immutable_change` row and truncate triggers. **The hide never touches it.**
2. **`config_checkpoints`, new columns** (`ADD COLUMN` is DDL, so the row trigger does not fire):
   - `master_snapshot_id` UUID NULL, FK to `master_snapshots`, no cascade. NULL means "configuration only": every pre-CR-03 row, never back-filled.
   - `kind` TEXT NOT NULL DEFAULT `'MANUAL'`, CHECK in (`MANUAL`, `AUTO_BEFORE_REVERT`). The seed is not a kind: it stays "`created_by` IS NULL", today's invariant, because an immutable row's `kind` cannot be set after the fact.
   - `hidden_at` TIMESTAMPTZ(6) NULL, and `hidden_by` UUID NULL, FK to `users` (the `<act>_by` naming rule, section 5.1). CHECK `("hidden_at" IS NULL) = ("hidden_by" IS NULL)`.
3. **The name rule (OQ-PM-37 A):** the partial unique index of Option 3, row A.
4. **Grants:** `GRANT UPDATE ("hidden_at", "hidden_by") ON "config_checkpoints" TO "accucut_app";`. These are column privileges only. The table-level `UPDATE`, `DELETE` and `TRUNCATE` stay revoked.
5. **The narrow trigger exception.** `trg_config_checkpoints_forbid_change` (`BEFORE UPDATE OR DELETE`) is dropped and replaced by two triggers:
   - `trg_config_checkpoints_forbid_delete`, `BEFORE DELETE`, the shared `forbid_immutable_change` (unchanged behaviour);
   - `trg_config_checkpoints_guard_update`, `BEFORE UPDATE`, a new function `config_checkpoints_guard_update()`, `SET search_path = pg_catalog`. It returns `NEW` only when all of the following hold, and otherwise raises the same `integrity_constraint_violation` as `forbid_immutable_change`:
     - `OLD.hidden_at IS NULL` (one way: a hidden row is never shown again or re-stamped);
     - `NEW.hidden_at IS NOT NULL AND NEW.hidden_by IS NOT NULL`;
     - `(to_jsonb(NEW) - 'hidden_at' - 'hidden_by') = (to_jsonb(OLD) - 'hidden_at' - 'hidden_by')`. Every other column, including any column added later, is pinned;
     - `OLD.created_by IS NOT NULL` (**OQ-PM-38 A**: the seed can never be hidden, by any role or path).

   The truncate trigger is unchanged. The owner can still drop a trigger with DDL; that is a migration, as section 5.1 already says for every immutable table.
6. **The snapshot holds** an explicit column list per master: `process_items` (id, name, unit, default value); `customer_rates` by customer ID (values only; no `customers` column but the ID, and no `customer_phones` data, the R-C4-6 cross-test); `materials` (all values and `deleted_at`, not the hidden or system rows); `treatments` (not the system rows); `exchange_rates`.
7. **The seed** is unchanged: `ensure-seed-version` and the R2 migration insert it with `created_by` NULL and `kind` defaults to `MANUAL`.
8. **Rollback note (DL-531 C3).** An **image rollback** (the normal case) needs no schema change. The R1/R2 code ignores the new columns and keeps working. While it runs, it lists hidden checkpoints again and can revert to them by version ID, configuration only, and two rows may show one name. That holds until the roll-forward, and the release notes say so. A **schema rollback** (drop the columns, the table and the function, and restore the full index and the old trigger) is possible only while no hidden name has been reused. After a reuse, the full unique index cannot be rebuilt, and the way back is the release backup (`update.ps1` takes it before migrating). Both are proven on an invented copy in C3-1.

### 2. Reads: one visibility predicate

Every read of checkpoints the Admin acts on filters `hidden_at IS NULL`: the list, "Current", the repeated-save warning (rule vi), revert lookup by ID, and the automatic checkpoint's own lookups. The only reads that see hidden rows are the audit trail's object labels (already written text) and the support person's recovery by hand (A-CR3-7). A repository test pins each method against a fixture with one hidden row (AC-CR3-19).

### 3. Save, list and revert (C3-2, C3-3; the sizing section 2 design, recorded)

- **Save** builds the snapshot in one `REPEATABLE READ` read, hashes it, reuses or inserts the `master_snapshots` row, and inserts the checkpoint naming the latest version, in one transaction. It asks no password and writes no audit entry (OQ-PM-22).
- **List** returns `current: boolean` (latest version **and** master hash equal to now's; visible rows only) and `scope` (`configuration-and-masters` or `configuration-only`). The DL-528 client-side check is removed.
- **Revert is by checkpoint ID**, `POST /api/v1/config/checkpoints/{id}/revert`, replacing `POST /config/versions/{id}/revert`. The undo is a revert to the automatic checkpoint. The order:
  1. the role; 404 for an unknown or hidden checkpoint;
  2. the base version and the base master hash: 409 if either moved; 409 `NOTHING_TO_REVERT`;
  3. the 422 refusals (a material added since is used by an open estimate; a restored name collides), which name rows and carry no values;
  4. the password (`verifyStepUp`);
  5. one transaction:
     - **first**, `SELECT ... FROM config_checkpoints WHERE id = $1 AND hidden_at IS NULL FOR SHARE`. No row means it was hidden meanwhile: 404 `CHECKPOINT_NOT_FOUND`, nothing written;
     - `LOCK TABLE ... IN SHARE ROW EXCLUSIVE MODE` on the masters in the fixed order (`process_items`, `materials`, `treatments`, `exchange_rates`, `customers`, `customer_rates`), then the hash re-checked (409 on a change, and `40P01` reported as the same 409);
     - the `AUTO_BEFORE_REVERT` checkpoint of the current state;
     - the configuration copy through `insertVersionAfter` if it differs;
     - the set-based master apply;
     - `config.reverted` with counts, plus one `master.*` entry per changed row through `recordMany`.
- **The automatic checkpoint's name** is written by the revert in the ux-expert's words and holds the target's name and the revert's IST time ("Before revert to '<name>', <date time>"). The OQ-PM-36 A dialog reads that name and the row's `created_at`, so it needs no new column. If the name is taken among visible rows (two reverts in one second), a counter is appended. Names stay at 100 characters or fewer (the existing CHECK), and the target's name is shortened if needed.
- Old configuration-only checkpoints revert the configuration only, as today (rule viii), with the old 422 check against today's master (rule vii).

### 4. The delete (C3-7, critical)

`DELETE /api/v1/config/checkpoints/{id}`, body `{password}` (strict; the pattern of `DELETE /config/fields/{id}`), manifest row `ADMIN_ONLY`, stage CR-03. The service method is `deleteCheckpoint` in `config-checkpoint-service.ts`, which is already on the Engineer import-rule block list. The order is the revert's (rule x (2)):

1. `assertMayEditConfiguration`. The manifest has already answered a Lead or an Engineer 403.
2. Look up the **visible** checkpoint by ID. Unknown or hidden: **404** `CHECKPOINT_NOT_FOUND`.
3. `created_by IS NULL` (the seed): **409** `CHECKPOINT_PROTECTED`, "The original configuration cannot be deleted." (the ux-expert's words). This is **OQ-PM-38 A**, before the password. No other refusal: OQ-PM-35 A and OQ-PM-36 A allow the current and the automatic ones.
4. `verifyStepUp(caller, password)`, on the **same `stepup` throttle key** as a revert and every other step-up action (`step-up-service.ts:94`). One password gives one budget: five wrong tries across a revert and a delete lock both, as intended. 422 `STEP_UP_FAILED`, 429 `STEP_UP_LOCKED`.
5. One transaction:
   1. `SELECT kind, name, created_by FROM config_checkpoints WHERE id = $1 AND hidden_at IS NULL FOR NO KEY UPDATE NOWAIT`. If the row is gone (hidden meanwhile): 404, nothing written. If it is locked (a revert to it, or another delete, is in flight; SQLSTATE `55P03`): **409** `CHECKPOINT_BUSY`, "This checkpoint is in use by another change. Try again.", nothing written. This settles AC-CR3-26.
   2. `UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $caller WHERE id = $1 AND hidden_at IS NULL` must touch exactly 1 row. Otherwise the transaction rolls back with a 500-class integrity error.
   3. `audit.record(tx, { event: 'config.checkpoint_hidden', ... })` (see below).

   A fault anywhere rolls back both the hide and the entry (AC-CR3-22).
6. The answer is **204**. The screen reloads the list.

**The audit event `config.checkpoint_hidden`** (`audit-events.ts`): `objectType: 'config_checkpoint'`, `category: 'config_change'`, `kindLabel: 'Checkpoint delete'` (SCR-16 filters by it, FR-079). The object is `{ id: <checkpoint id>, label: 'Checkpoint "<name>"' }`, the label form `config.reverted` already uses. Before is `strictObject({ kind: enum(MANUAL, AUTO_BEFORE_REVERT), scope: enum(configuration-and-masters, configuration-only), listed: literal(true) })`, and after is `strictObject({ listed: literal(false) })`. It holds no rate, formula, price or snapshot content, because no key exists for one (NFR-042). It is Admin only, like every `config_change` entry.

**What a delete does not do:** it reads no snapshot, takes no master lock, writes no version, estimate, calculation, approval or other checkpoint, and changes no earlier audit row (rule x (4)). The snapshot it pointed at stays, and may be shared with visible checkpoints by hash.

**NFR-044 (p95 1 s or less).** The cost is one primary-key read, the password hash (the dominant cost, about the same as a revert's), one row lock, one one-row `UPDATE` and one audit insert. The number of checkpoints or the size of a snapshot does not change it. It is verified by a timed integration test on a database seeded to NFR-011 with 100 checkpoints.

### 5. Order against AQP-667 (ADR-025)

C3-1's migration file is written from its first commit with `SET LOCAL lock_timeout = '5s';` as its second statement. **The planned order is that AQP-667 merges before C3-1, or in the same change** (DL-951 C2), so that:

- the T1 rule enforces the line on C3-1's folder;
- the pre-flight runs before CR-03's migration on every persistent database (the preview, then the customer's).

**If C3-1 is ready first, it does not wait** (DL-951 C2). Its hand-written line still bounds the wait at 5 s. Its first preview deploy follows RISK-063's interim rule: a quiet time, no query screen left open, and the section 7 diagnostic if it stalls. The customer's server gets CR-03 only in a package that also carries AQP-667, because CR-03 is released after both are planned to merge (release plan 5.11).

## Consequences

- **Positive.**
  - A checkpoint saved after a master edit is a new state with its own Revert. The delivery lead's case is fixed without changing what a version means (NFR-026 kept).
  - Identical states are stored once.
  - The hide keeps every checkpoint row and snapshot, so every audit entry still names a row that exists, and a backup restore returns the hide as it was (AC-CR3-18).
  - The name rule stays in the database and race-free.
  - Concurrency uses only row locks plus the existing master lock order.
  - One migration, one new table, one new function, no new privilege beyond two column grants.
- **Negative, accepted.**
  - `config_checkpoints` is no longer write-once. It has one sanctioned one-way update, and the guard is what proves it. It is in the combined review (C3-6a), and its tests run for the runtime role and the owner.
  - A delete frees no space (NFR-034).
  - No path un-hides a row: the guard refuses it for every role, the owner included. The support person recovers a hidden state by hand (A-CR3-7): an `INSERT` of a new checkpoint that names the kept `config_version_id` and `master_snapshot_id` under a new name. No screen is built for it (DL-949 (3)).
  - During an image rollback to R1/R2 code, hidden checkpoints are listed again (Decision 1 point 8).
  - A schema rollback is impossible after a hidden name has been reused; the way back is the release backup.
- **If an answer is ever reopened** (all four are decided; this is the reversal cost only):

  | Question | Change |
  |---|---|
  | OQ-PM-35 → B (keep the last current copy) | One pre-password refusal in step 3, an advisory lock in the delete transaction, and 2 to 3 h |
  | OQ-PM-36 → B (keep the newest automatic one) | One pre-password refusal and 1 to 2 h |
  | OQ-PM-37 → B | Keep the full index: one statement fewer in the migration. This is only cheap before C3-1 is applied anywhere. After a name has been reused, it is impossible |
  | OQ-PM-38 → B | Drop the guard's `created_by` line and the 409, before C3-1 is applied. After that, a new migration replaces the function |

  **DL-949 (2)'s "Else, remove permanently"** (if the real snapshot size exceeds the range) would supersede this ADR's Decision 4. It needs `DELETE` on `config_checkpoints`, and a reference-counted purge of `master_snapshots`, that is, opening two immutable tables. It would also leave audit labels that name rows which no longer exist. It is a new ADR, not a switch.
- **Follow-up actions (owners).**
  - Orchestrator and scrum-master: cut the stories C3-1 to C3-7 from the sizing note. C3-3 and C3-7 carry `critical-review` (DL-949 (7)). C3-1 is in the same combined review for its guard.
  - ux-expert: SCR-21 (the Delete button, except on the seed row; the dialog with the two warnings and the password; the success notice; the AC-CR3-25 words) and SCR-16 ("Checkpoint delete"), before C3-5 and C3-7.
  - product-manager: AC-CR3-24 rewritten to the four answers.
  - business-analyst: BR-106.
  - qa-engineer: the CR-03 customer acceptance step (DL-531 C2) includes the delete.
  - solution-architect: the `data-move.md` manifest line for `master_snapshots` (C3-6b), and this ADR to Accepted after master's log.

## Verification

- **Migration (C3-1, on real PostgreSQL, CI integration stage):**
  - the file passes `migration-transactions.test.ts` (BEGIN/COMMIT, the ADR-025 line);
  - `has_column_privilege('accucut_app', 'config_checkpoints', c, 'UPDATE')` is true only for `hidden_at` and `hidden_by`;
  - the guard, as the runtime role and as the owner:
    - accepts one hide of a non-seed row;
    - refuses a second hide, an un-hide, a hide of the seed, and a change to `name`, `config_version_id`, `master_snapshot_id`, `kind`, `created_by` or `created_at`, alone or together with a hide;
    - refuses `DELETE` and `TRUNCATE`;
  - `master_snapshots` refuses `UPDATE`, `DELETE` and `TRUNCATE`;
  - a hidden name can be saved again, and two visible rows of one name in any case cannot;
  - the image-rollback and schema-rollback notes are proven on an invented copy.
- **Delete (C3-7):**
  - AC-CR3-18 to AC-CR3-26, one case each, with invented values;
  - fault injection between the hide and the audit write, and after both;
  - concurrency: two deletes, and a delete against a revert, each pair started together. Exactly one succeeds, there is one entry, and the masters are byte-identical;
  - NFR-044 timed;
  - the role matrix, the response scan and the import-rule test.
- **Revert (C3-3):** a revert to a checkpoint hidden after its pre-checks returns 404 and writes nothing, in addition to the sizing's C3-3 tests.
- **Go-live (R-C3-4, DL-949 (2)):** the size of one snapshot on the customer's real row counts, a count only. If it is above about 0.35 MB, the question goes back to the delivery lead.
- **Review:** this ADR at the CR-03 combined review (C3-6a).

## Addendum 1 (2026-12-23): answers to the ux-expert's SCR-21 assumptions A1 to A7

**Source.** ux-spec 0.84, section "SCR-21 for CR-03", item 9 (records-u `d89904cb`), and the SCR-21 pages of that commit. Code re-read at the same commit: `config-checkpoint-service.ts`, `config-checkpoint-repository.ts:44-97`, `step-up-service.ts:41-111`, `auth-service.ts:42-45`, `lib/auth/step-up.ts`, `lib/auth/change-password.ts:18`, `lib/time.ts` (`formatIst`), `calculation-repository.ts:29-47` (`masterSnapshotSchema`), `estimate-use.ts`, `material-repository.ts:256-262`, `lib/estimate/state-machine.ts:15-18`, and the R2 checkpoint routes. Nothing is built.

**NFR-002 for every route below.** Admin only (manifest `ADMIN_ONLY`, so `withRoute` answers a Lead or an Engineer 403 and a signed-out caller 401 before anything is read; the service calls `assertMayEditConfiguration` again). Every answer, problem body and log line holds **names, numbers of versions, counts, kinds and times only**: no rate, price, formula, default value, exchange rate or snapshot content. Every new route joins the response-scan test, and every new reader joins the Engineer import-rule block list (it already holds `config-checkpoint-service.ts`).

| | Verdict | In one line |
|---|---|---|
| A1 | **CONFIRMED, and added to the design** | The preview read did not exist in this ADR. It is now `GET /api/v1/config/checkpoints/{id}/revert-preview` (point 1). It is most of the 7 to 11 h this addendum adds ("Hours") |
| A2 | **CONFIRMED, with one limit** | The list counts of the dialog and of the result agree. The estimate counts may differ, because estimates are not part of the base (point 2) |
| A3 | **CONFIRMED, with the length and clash rules** | `Before revert to '<target>', dd/mm/yyyy, hh:mm IST`, time from the revert's transaction, target cut to fit 100 code points, ` (2)` on a clash (point 3) |
| A4 | **CONFIRMED** | The one `stepup` key of every step-up action, 5 wrong tries, 15 minutes, 429 `STEP_UP_LOCKED` (point 4) |
| A5 | **CORRECTED: one more group** | The two refusals stand for a checkpoint with master data. A **configuration only** checkpoint keeps R2's refusal: a field reads a rate the Process master no longer has (point 5) |
| A6 | **CORRECTED** | The list adds `kind`, `scope`, `current` and **`protected`** (a flag, not "`savedBy` is empty"), drops `versionId`, and a **configuration only row is never Current** (point 6) |
| A7 | **CORRECTED: the server decides** | The save answers 409 `CHECKPOINT_SAME_STATE` with the earlier name unless the request confirms. The page does not compare, so a stale page cannot miss it (point 7) |

### 1. A1: the revert preview read (new)

ADR-022 did not name it, and PRD rule (i), AC-CR3-8 and AC-CR3-12 need it: the dialog counts the estimates "beforehand". It is added.

**Route.** `GET /api/v1/config/checkpoints/{id}/revert-preview`, no body, manifest row `ADMIN_ONLY`, stage CR-03, service method `previewRevert` in `config-checkpoint-service.ts`. It asks no password, consumes no step-up attempt, takes no lock and writes nothing (no audit entry: nothing changed).

**Order.** The role; then the visible checkpoint by ID, else **404** `CHECKPOINT_NOT_FOUND` (unknown or hidden). Then one `REPEATABLE READ READ ONLY` transaction, so every count and the base come from one moment: the current configuration and the target's (the version cache); for a checkpoint with master data, today's master snapshot and its hash (the C3-1 builder) and the target's `master_snapshots` row; then **the same pure plan the revert runs** (C3-3), and the estimate counts. A refusal is a fact about the state, not an error of the request, so it is a **200** with `outcome`. The only error answers are 401, 403, 404 and the existing 503 `DATABASE_BUSY`.

**Answer (200).**

```
{
  checkpoint:    { id, name, scope: 'configuration-and-masters' | 'configuration-only' },
  outcome:       'ready' | 'nothing-to-revert' | 'refused',
  base:          { version: number, masterState: string | null },
  configuration: { copiedFrom: number, newVersion: number } | null,
  masters:       { processRates, customerRates, materials, treatments, exchangeRates } | null,
                 //  each { changed: number, added: number, removed: number }
  estimates:     { draft: number, prepared: number, lockedBlocked: number } | null,
  refusals:      { materialsInUse, nameCollisions, fieldsWithoutRate } | null
}
```

- `base` is what the Admin consents to. `version` is the current configuration number. `masterState` is the SHA-256 hex of today's canonical master snapshot, **an opaque identity, not a value**: the screen never shows or parses it, and it is never logged. It is `null` for a configuration only target, whose revert touches no master. The revert sends both back (point 1, "Revert body").
- `configuration` is `null` when the target's configuration equals today's (a revert that changes master data only, which is the delivery lead's own case). Otherwise `newVersion` is today's number plus 1, which the revert writes unless the base has moved, and then the revert is a 409 anyway.
- `masters` is `null` for a configuration only target. `exchangeRates.added` and `.removed` are always 0 (sizing step 5).
- `estimates` counts estimates, never names or figures. It is `null` for a configuration only target, and when `outcome` is not `ready`:
  - `draft`, `prepared`: open estimates whose **latest calculation** used a key the revert changes: its customer's rate for a process item whose value changes, a material whose values change, or either exchange rate when one changes. This is read from `calculations.master_snapshot` (`customer.id`, `rates[].id`, `materials[].id`, `exchangeRates`) in **one grouped statement** against the plan's changed-key sets, with no value read. An open estimate with no calculation has no figures to keep and is not counted. A material the revert removes cannot be in use by an open estimate (that is a refusal, point 5).
  - `lockedBlocked`: **Approved and Quoted** estimates (both carry a live approval and both can be unlocked, `state-machine.ts:15-18`) whose parts use a material the revert removes. It uses the same reading of the parts' materials as Unlock's `MATERIAL_DELETED` check, without the lock, so the count and the later refusal agree.
- `refusals` is non-null only when `outcome` is `refused` (point 5).

**Revert body and answer (C3-3, changed by this point).** `POST /api/v1/config/checkpoints/{id}/revert`, body `strictObject({ password, baseVersion: number, baseMasterState: string | null })`. A `baseVersion` or `baseMasterState` that no longer matches, before the password or under the master locks, and a `40P01`, are all **409 `REVERT_BASE_CHANGED`**: one code for the ux-expert's one sentence ("The configuration or the master data changed while this window was open..."). The R2 `CONFIG_VERSION_CHANGED` stays for the formula and field saves. The answer is **200**: `{ scope, configuration: { copiedFrom, version } | null, masters, estimates, undoCheckpointId }`, with the shapes of the preview. `undoCheckpointId` is the automatic checkpoint, which the "Undo this revert" link previews. `estimates` is counted again inside the revert's transaction, after the apply.

**Cost at run time.** A preview of a checkpoint with master data reads one primary-key row and one snapshot row (de-TOASTed; see point 8 for its size), builds today's snapshot (the five master reads the list's `current` already makes, point 6), runs an O(n) diff by ID, one `estimate_nodes` scan for the materials the revert would remove (the delete guard's predicate, with all needles in one statement, and only when there is such a material), and one grouped statement over the open and locked estimates' calculations. It holds no lock, so it never slows a master save (NFR-010). **Budget: p95 2 s or less at the NFR-011 volume**, inside NFR-033's 5 s, because the revert re-runs the same plan. This is the architect's technical budget, not a new NFR, verified by the C3-3 timed test. A configuration only preview reads the two configurations and the Process master's names, as R2's revert does today.

**Points for the ux-expert (screen states the mock-up does not draw yet).** (a) The dialog is loading while the preview runs, and the preview can fail (503 or no answer): two states. (b) `configuration` null: the line "Fields and formulas: version 7 is copied as a new version 10." needs a form for "the fields and formulas do not change; version 9 stays", and the result's title "The configuration is now version 10." the same. (c) `lockedBlocked` counts Quoted estimates too, so "1 Approved estimate" needs words that cover Quoted. (d) The words for `nothing-to-revert` on a configuration only row (point 6) speak of the fields and formulas only.

### 2. A2: the dialog and the result agree

**Confirmed for the five list rows.** The revert re-plans under the master locks and re-checks `masterState` there. If the hash and the version still equal the base, the inputs equal the preview's, so the plan and its counts are identical. If not, the answer is 409 and no result is shown. Exchange rates never add or remove a row. **The one limit: the estimate counts are not part of the base.** A Calculate between the preview and the revert can change them, and the result notice shows the revert's own counts. The dialog's words already say "use", not "will use"; they stay true.

### 3. A3: the automatic checkpoint's name

**Confirmed:** `Before revert to '<target name>', dd/mm/yyyy, hh:mm IST`, written by C3-3 through one pure function in `lib/config/` (unit tested). A revert writes it for a configuration only target too; the automatic checkpoint always holds master data (`scope` `configuration-and-masters`, `kind` `AUTO_BEFORE_REVERT`).

- **The time** is the revert transaction's `now()`, read once in that transaction and formatted by `formatIst` (`lib/time.ts`, which already writes `06/11/2026, 17:00 IST`). The row's `created_at` default (`CURRENT_TIMESTAMP`) is the same transaction start, so the name and the saved time the delete warning reads (OQ-PM-36 A, "the revert of dd/mm/yyyy hh:mm") always show the same minute.
- **Length.** The name CHECK is 1 to 100 code points (`char_length`). The fixed parts are 42 code points (`Before revert to '` 18, `', ` 3, the time 21). A target name over 58 code points is cut to 57 and ends with `…` (U+2026, one code point). The screen never shortens the stored name. The ux-expert may choose another end mark; the arithmetic stays the server's.
- **A clash** among visible names (one target reverted twice within one minute, or an Admin's own checkpoint saved with that exact name) gets ` (2)`, ` (3)` and so on, and the target is cut further so the total stays 100 or fewer. The insert uses `ON CONFLICT DO NOTHING` against the partial index and tries the next number in the same transaction, up to ` (20)`, then fails as a 500-class integrity error, which rolls the revert back. Reverts serialise on the master locks, so the bound is never reached in use.
- **An undo of an undo** nests the name (`Before revert to 'Before revert to '...`): true, and kept to 100 by the cut. The ux-expert may want to know; it needs no rule.

### 4. A4: one throttle for every password

**Confirmed.** The delete calls the same `verifyStepUp` (`step-up-service.ts:94`) on the same key, `stepUpThrottleKey(AUTH_SECRET, user.id)`: **one budget per person across every step-up action**, not only a revert and a delete (also cancel approval, remove price, formula save, field delete and the Admin hand-over). It allows 5 wrong tries (`STEP_UP_POLICY.failureLimit`), with no rolling window: the run of failures ends with a right password or with the block. The block lasts **15 minutes** (`BLOCK_MINUTES`, the value SCR-18 uses). A right password typed during the block is refused too. The codes are 422 `STEP_UP_FAILED` ("That password is not correct.") and 429 `STEP_UP_LOCKED` ("Too many wrong passwords. Try again in 15 minutes."), from `lib/auth/step-up.ts`. The screen adds its own second sentence ("Try again.", "The checkpoint is still in the list."). A request refused before the password (404, 409, 422 `REVERT_REFUSED`) costs no try.

### 5. A5: the refusals before the password

**Corrected: confirmed for a checkpoint with master data, plus one group for a configuration only checkpoint.**

- **With master data:** exactly the sizing note's two: (a) a material the revert would remove (added after the checkpoint) is used by an open estimate (Draft or Prepared, BR-053); (b) a name that comes back collides with a row that is not in the checkpoint (process items, materials, treatments; customer rates are keyed and cannot collide). Rule (vii)'s check against the snapshot's own rates stays a 500-class integrity backstop, never a refusal shown to the Admin.
- **Configuration only (R2's refusal, kept by rule vii and AC-CR3-16):** (c) a field of the target reads a rate today's Process master no longer has. The mock-up's refused state has no group for it; the ux-expert adds one (the field's letter and label, as R2 shows them).
- **Order (rule iv):** the role, 404, `REVERT_BASE_CHANGED`, `NOTHING_TO_REVERT`, then the refusals, then the password.
- **Shape**, the same in the preview's 200 and in the revert's **422 `REVERT_REFUSED`**: `{ materialsInUse: Group<{ name, openEstimates: number }>, nameCollisions: Group<{ list: 'process-items' | 'materials' | 'treatments', name }>, fieldsWithoutRate: Group<{ letter, label }> }`, where `Group<T> = { total: number, rows: T[] }`, at most 10 rows by name order (`ESTIMATE_USE_LIMIT`), and a group with `total` 0 is not drawn. No task code, figure or value. The screen says "and N more" when `total` is larger than the rows.

### 6. A6: the list

**Corrected.** `GET /api/v1/config/checkpoints` (C3-2) answers, newest first by `created_at` then `id`, **visible rows only**:

```
{ checkpoints: [{ id, name, versionNumber, savedAt, savedBy: string | null,
                  kind: 'MANUAL' | 'AUTO_BEFORE_REVERT',
                  scope: 'configuration-and-masters' | 'configuration-only',
                  current: boolean, protected: boolean }] }
```

- **`protected`** is true exactly when `created_by IS NULL` (the seed, OQ-PM-38 A). The screen branches on it for "Always kept", "Made when the portal was installed" and the missing Delete button. It never branches on `savedBy` being null, which is display text (the rule of architecture v0.78: a consumer branches on data, never on a display string).
- **`current`** is true when the row names the **latest configuration version** and has master data whose **hash equals today's**. **A configuration only row is never Current:** the server cannot know what master data it was saved with, so the line "Current means the configuration and the master data are the same as now" would be untrue for it (the DL-528 test). This settles PRD rule (v)'s "(my reading; the architect confirms)": the reading is not confirmed. A revert to such a row with an identical configuration is the `nothing-to-revert` outcome. After the CR-03 migration every row is configuration only, so nothing is Current until the first save.
- **`versionId` is dropped**: the revert is by checkpoint ID, and the R2 route by version ID is replaced.
- Hidden rows are never returned, and `hidden_by` is never named.
- **Cost:** today's hash is built once per list read (the five master reads), and the predicate is one comparison per row. This is inside C3-2's hours.

### 7. A7: the same-state warning, decided by the server

**Corrected.** A check on the page alone misses a save made in another window or by another Admin. The server already builds the snapshot and the hash inside the save's transaction, so it decides at the cost of one indexed query.

- **Route:** `POST /api/v1/config/checkpoints`, body `strictObject({ name, confirmSameState: boolean })`, default false.
- **Order:**
  1. the role;
  2. the name rules (422);
  3. the name taken among visible rows (409 `CHECKPOINT_NAME_TAKEN`, checked first so the Admin never confirms and is then refused for the name; the insert's `ON CONFLICT DO NOTHING` stays the backstop);
  4. in the transaction, after the snapshot and the hash: unless `confirmSameState`, the newest visible row for which `current` would be true (the same predicate as point 6, one repository function for both) gives **409 `CHECKPOINT_SAME_STATE`**, with the problem body's `sameAs: { id, name }`, and nothing is written;
  5. the insert, 201.
- **The page does not compare.** It shows the warning on that 409, with `sameAs.name`. "Save anyway" re-sends with `confirmSameState: true`; "Do not save" closes the warning. Rule vi holds: the save is warned, never refused. Saving still asks no password and writes no audit entry.
- Two saves of one state that race can both pass the check. That is accepted: it is a warning, and both rows then show Current.
- **For the ux-expert:** the warning appears after the server answers (one request, about the cost of a save), not at the moment Save is pressed. The words, the buttons and the focus rule are unchanged.
- **Cost:** 1 to 1.5 h in C3-2 (the flag, the query shared with `current`, the 409, the page change, and tests including a stale page).

### 8. A finding while costing A1: the snapshot size at the NFR-011 ceiling

The sizing's 0.2 to 0.35 MB per snapshot was worked at 200 customers x 15 rates (sizing section 2). **NFR-011's planning ceiling is 500 customers x 50 items, which is 25,000 customer rate rows. At that ceiling one snapshot is about 1.2 to 1.6 MB of JSON before TOAST compression** (about 50 to 65 bytes per rate, keyed by item ID), and about 0.4 to 0.5 MB at 500 customers x the 15 items of first set-up. Both are above DL-949 (2)'s line of "about 0.35 MB", which is the condition under which the delivery lead asked to be asked again. **Nothing in this design changes:** R-C3-4's go-live count of the customer's real rows still decides, as Verification says. Storage stays small either way: 100 distinct states at the ceiling are about 120 to 160 MB before compression on a 100 GB disk (NFR-034). It is raised to master for the record, so that the delivery lead is not surprised at go-live. The preview and revert budgets above were set at the ceiling.

### Hours (sizing note v3)

C3-2 +1 to 1.5 h (A7). C3-3 +4.5 to 7 h: the preview route, schema and manifest row, the two estimate-count statements, the base token on the revert, `REVERT_BASE_CHANGED`, the A3 name function, and their tests (read-only proof: no write, no step-up attempt, no audit entry; hidden gives 404; preview equal to the revert's list counts; the timed budget). C3-5 +1 to 1.5 h (the dialog's loading and failed states, the cases of point 1). C3-6a +0.5 to 1 h (the preview is a new Restricted read in the review). **The total moves from 60.5–88.5 h to 67.5–99.5 h (+7 to 11 h; likely about 83 h).** Detail in `cr03-checkpoint-master-data-sizing.md` v3.
