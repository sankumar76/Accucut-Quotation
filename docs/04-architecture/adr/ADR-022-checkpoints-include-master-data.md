# ADR-022: Checkpoints include master data (CR-03), with a hide-only delete (superseded in part by Addendum 2: Deleted checkpoints, Restore and Delete permanently; by Addendum 3: one name across listed and deleted checkpoints; by Addendum 4: live materials only in a snapshot; and by Addendum 5: the revert reads once, under the locks)

| Field | Value |
|-------|-------|
| Status | **Accepted** 2026-12-23 by master's view **DL-952**, with conditions C1 to C5 (C1 and C4 are answered in Addendum 2 points 1 and 9; C2, C3 and C5 are the developer's and the scrum-master's). Nothing is built: no migration, code or test changes with this ADR. **Addendum 1 (same date)** answers the ux-expert's SCR-21 assumptions A1 to A7 (ux-spec 0.84). **Addendum 2 (same date) is Accepted** by master's view **DL-957** (CONDITIONAL GO, C6 to C12; C6, C7 and C8 are answered in this edit, C9 is met by DL-958). It adds the delivery lead's "Deleted checkpoints" scope (Restore and Delete permanently), closes DL-952 C1, and answers whether "Configuration only" can be made impossible on the live site. The delivery lead answered Q-del-5 (OQ-PM-40) **A** (DL-958): "Original configuration" stays configuration only, and a revert to it leaves all master data alone. **Addendum 3 (same date) is Accepted** by master's view **DL-960** (CONDITIONAL GO, C13 to C19). It applies DL-959: a name is unique ignoring case across listed and deleted checkpoints (OQ-PM-37 A superseded), so C3-1c keeps the existing full index `uq_config_checkpoints_name_lower`; it also folds in the #1200 review findings QLT-01 to QLT-03, and the #1203 review's removal lock (point 7f) and verdict seed (point 7e). **Addendum 4 (same date) is Accepted** by master's view **DL-961** (CONDITIONAL GO, C20 to C27): a master snapshot holds live materials only, so a checkpoint is Current again after a revert that soft-deletes a material it lacks (the merged hash does not change); the revert's audit grain (counts as shown, one entry per master record); the Deleted checkpoints page address; the AQP-675 T1 hours and the AQP-677 rollback wording; and a note for master on Addendum 3 points 7e and 7f. **Addendum 5 (same date) is Accepted** by master's view **DL-962** (CONDITIONAL GO, C28 to C34; C28 is met in Addendum 5 point 1 and in Consequences): for NFR-033 (#1203), the revert drops its early read and checks the password inside its one transaction after the plan, on its own connection (Addendum 3 point 7f's order revised; the refusal order the Admin sees is unchanged); a clarification of 7f step 3; the revert's own transaction budget (20 s); and, kept apart, a recommendation to master on how NFR-033 is measured. Where an addendum and the body differ, the later addendum wins **Built (C3-6b, AQP-677, 2026-12-24):** the design is merged to `master` (#1196, #1198, #1200 to #1205, #1207, #1211; `c082a749`), and the "Nothing is built" sentences of the Status, Addendum 2 and later are history. What was built is stated in architecture 0.87, sections 4.5, 5.1, 6, 8 and 9.7.2. Two parts are still open: the revert answer's estimate counts (C3-3b, GitHub #1213) and the per-row `master.*` entries of a revert (Decision 3 "Audit"; AQP-682). **The second is built** by #1216 (`45167604`, architecture 0.88). **AQP-685 is built** by #1218 (`4717eecc`, architecture 0.91): a revert reads every customer row inside its transaction, so every customer the target does not hold gets the default rates. Both as-built notes are in architecture section 4.5. **Addendum 6 (2026-12-25)** qualifies Addendum 4 point 1, decision 4 ("Current implies nothing to revert"), on data damaged by a revert made before AQP-685 (QLT-06 of the #1218 review). No decision changes |
| Date | 2026-12-23 |
| Deciders | solution-architect; master (to log); Santhosh, the delivery lead (scope: DL-527, DL-530, DL-531, DL-949; the four delete answers below) |
| Related | CR-03 (DL-527); DL-528 (the R1 SCR-21 notice); DL-530 and DL-531 (OQ-PM-20 to OQ-PM-29, A-CR3-1); DL-949 (the delete is a hide); DL-952 (this ADR accepted, C1 to C5); PRD v0.84 section 6.7, rule (x), FR-078 to FR-080 (CR-03 wording), FR-141, AC-CR3-1 to AC-CR3-26, NFR-004, NFR-007, NFR-026, NFR-033 to NFR-036, NFR-042 to NFR-044; BR-076 to BR-080, BR-106 (proposed); ADR-004 (versioned registry), ADR-007 (immutable calculations), ADR-008 (role projection), ADR-009 (step-up), ADR-018 (`recordMany`), ADR-025 (migration lock bound, AQP-667); sizing `cr03-checkpoint-master-data-sizing.md` (v4 of this date); RISK-042, RISK-043, RISK-063, RISK-064, RISK-065; architecture 9.7.2 (CR-03 rollback runbook, DL-952 C4); R-C3-1 to R-C3-11 (sizing section 3); DL-951 (ADR-025 accepted, C2 merge order); DL-953 (the Deleted checkpoints scope); DL-957 (Addendum 2 accepted, C6 to C12); DL-958 (Q-del-5 = A; C8's figures restated); PRD v0.86 (FR-142, rules (viii), (xi) and (xii), A-CR3-18, NFR-045); RISK-066; sizing v5 |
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
| OQ-PM-37 (Q-del-3) | ~~**A.** A deleted checkpoint's name is free again. The audit trail keeps both, told apart by date~~ **Superseded by DL-959 (Addendum 3):** the name is unique across listed and deleted checkpoints | ~~The unique-name index counts visible checkpoints only (Decision 2)~~ The existing full index stays (Addendum 3 point 1) |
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
| **A (decided, then superseded by DL-959; Addendum 3)**: the name of a hidden checkpoint is free | Unique ignoring case **among visible checkpoints**. Hidden rows keep their names; two rows may share a name only if at most one is visible. A hidden row can never be shown again, so no later clash is possible | `DROP INDEX "uq_config_checkpoints_name_lower";` then `CREATE UNIQUE INDEX "uq_config_checkpoints_visible_name_lower" ON "config_checkpoints"(lower("name")) WHERE "hidden_at" IS NULL;`. Existing rows are all visible and already unique, so the build cannot fail. `insertCheckpoint`'s `ON CONFLICT DO NOTHING` has no conflict target, so it covers the partial index unchanged |
| B (**now the rule**, DL-959; Addendum 3): the name stays taken | Unique ignoring case across every row, as today | No index change; `uq_config_checkpoints_name_lower` stays |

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
3. ~~**The name rule (OQ-PM-37 A):** the partial unique index of Option 3, row A.~~ **Superseded by Addendum 3 point 1 (DL-959):** the existing `uq_config_checkpoints_name_lower` over every row stays; the migration does not touch it.
4. **Grants:** `GRANT UPDATE ("hidden_at", "hidden_by") ON "config_checkpoints" TO "accucut_app";`. These are column privileges only. The table-level `UPDATE`, `DELETE` and `TRUNCATE` stay revoked.
5. **The narrow trigger exception.** `trg_config_checkpoints_forbid_change` (`BEFORE UPDATE OR DELETE`) is dropped and replaced by two triggers:
   - `trg_config_checkpoints_forbid_delete`, `BEFORE DELETE`, the shared `forbid_immutable_change` (unchanged behaviour);
   - `trg_config_checkpoints_guard_update`, `BEFORE UPDATE`, a new function `config_checkpoints_guard_update()`, `SET search_path = pg_catalog`. It returns `NEW` only when all of the following hold, and otherwise raises the same `integrity_constraint_violation` as `forbid_immutable_change`:
     - `OLD.hidden_at IS NULL` (one way: a hidden row is never shown again or re-stamped);
     - `NEW.hidden_at IS NOT NULL AND NEW.hidden_by IS NOT NULL`;
     - `(to_jsonb(NEW) - 'hidden_at' - 'hidden_by') = (to_jsonb(OLD) - 'hidden_at' - 'hidden_by')`. Every other column, including any column added later, is pinned;
     - `OLD.created_by IS NOT NULL` (**OQ-PM-38 A**: the seed can never be hidden, by any role or path).

   The truncate trigger is unchanged. The owner can still drop a trigger with DDL; that is a migration, as section 5.1 already says for every immutable table.

   **Changed by Addendum 2:** the guard also requires `NEW.hidden_at = now()` and a paired audit entry, a statement trigger refuses a statement that changes more than one row (DL-952 C1), the guard gains the restore transition, and `DELETE` is allowed through one `SECURITY DEFINER` function only (Addendum 2 points 1 to 3).
6. **The snapshot holds** an explicit column list per master: `process_items` (id, name, unit, default value); `customer_rates` by customer ID (values only; no `customers` column but the ID, and no `customer_phones` data, the R-C4-6 cross-test); `materials` (all values and `deleted_at`, not the hidden or system rows); `treatments` (not the system rows); `exchange_rates`.
7. **The seed** is unchanged: `ensure-seed-version` and the R2 migration insert it with `created_by` NULL and `kind` defaults to `MANUAL`. **Confirmed by the delivery lead's Q-del-5 answer A (DL-958):** the seed keeps `master_snapshot_id` NULL, so it is configuration only, and a revert to it leaves all master data alone. `ensure-seed-version` builds no snapshot (Addendum 2 point 8 drops way (b)).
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
  - ~~No path un-hides a row: the guard refuses it for every role, the owner included. The support person recovers a hidden state by hand (A-CR3-7): an `INSERT` of a new checkpoint that names the kept `config_version_id` and `master_snapshot_id` under a new name. No screen is built for it (DL-949 (3)).~~ **Superseded by Addendum 2 point 3 (DL-957):** Restore un-hides one row through the guard, paired with its audit entry, and replaces the recovery by hand.
  - During an image rollback to R1/R2 code, hidden checkpoints are listed again (Decision 1 point 8).
  - ~~A schema rollback is impossible after a hidden name has been reused; the way back is the release backup.~~ **Superseded by Addendum 3 (DL-959, DL-960):** the full name index is never dropped, so names never stop a schema rollback.
  - **The owner role can still insert a checkpoint that is already hidden (Addendum 3, DL-960 C18).** QLT-01's column `INSERT` grant closes that path for the runtime role (DL-952 C1 now covers `INSERT` as well as `UPDATE` for `accucut_app`). The owner holds every privilege on its own tables, and no `INSERT` trigger refuses a hidden row. **No such trigger is added**, for two reasons. The owner also owns the triggers and can disable or drop them with DDL, so a trigger would not bind it anyway (Decision 1 point 5 says the same of every immutable table). And a trigger that refused hidden rows on insert would break `pg_restore` of a database that holds deleted checkpoints, which runs as the owner: the data move (`data-move.md`) and an R-B restore. The residual is accepted. It needs the owner's credentials, which only the support person holds, and that is the same trust every owner action already has, the dropping of a trigger included. The portal itself connects as `accucut_app`, never as the owner (`deploy/db/create-roles.psql`).
  - **Addendum 5 (DL-962 C28): the revert takes the master table locks before the password.** An Admin session without the password can hold the six master tables for about 1 to 1.5 s per request, as often as it sends one, through any 409 or 422 refusal and through every 429 once the step-up is blocked. Concurrent requests each hold a pooled connection while they wait, and past the `app` pool's 10 any portal request fails busy after 5 s. Accepted because nothing is written or answered, because the same session can already take these locks with no password, one table with each master save and `process_items` for up to 30 s with the customer import's confirm, and because a pre-lock step-up check would close only the 429 path while changing what a blocked Admin sees (Addendum 5 point 1). The focused review weighs it (C29); the fix it would point to, if any, is a single-flight guard outside the transaction. **The second connection (#1203 focused review SQ-01):** while the revert holds the six locks, step 7 takes a second pooled connection for the password check. A wait for that connection counts inside the 20 s `REVERT_TRANSACTION_BUDGET`, so the lock hold never outlives the budget: the worst case is about 19 to 20 s, after which Prisma ends the transaction and every lock is released. Since `073ed5c7`, a transaction that Prisma ends past its budget (P2028) is answered as busy (503 `DATABASE_BUSY`), not 500, and nothing is written.
- **If an answer is ever reopened** (all four are decided; this is the reversal cost only):

  | Question | Change |
  |---|---|
  | OQ-PM-35 → B (keep the last current copy) | One pre-password refusal in step 3, an advisory lock in the delete transaction, and 2 to 3 h |
  | OQ-PM-36 → B (keep the newest automatic one) | One pre-password refusal and 1 to 2 h |
  | OQ-PM-37 → B | Keep the full index: one statement fewer in the migration. This is only cheap before C3-1 is applied anywhere. After a name has been reused, it is impossible |
  | OQ-PM-38 → B | Drop the guard's `created_by` line and the 409, before C3-1 is applied. After that, a new migration replaces the function |

  **DL-949 (2)'s "Else, remove permanently"** (if the real snapshot size exceeds the range) would supersede this ADR's Decision 4. It needs `DELETE` on `config_checkpoints`, and a reference-counted purge of `master_snapshots`, that is, opening two immutable tables. It would also leave audit labels that name rows which no longer exist. ~~It is a new ADR, not a switch.~~ **Superseded by Addendum 2 (DL-957 (2) and C7).** The permanent delete came by the delivery lead's scope addition (DL-953), not by the size trigger, and it is decided in Addendum 2 rather than in a new ADR: it covers the same two tables and the same unbuilt decision, and master accepted the addendum form as one record with lower long-term risk than two ADRs that amend each other. The concerns of this paragraph are answered there: no `DELETE` grant (one `SECURITY DEFINER` function, point 2), a purge only of an unreferenced snapshot (point 2), and audit labels that stay text with no foreign key (point 2's reference table). **The name rule this ADR's body states (unique among visible checkpoints, Decision 1 point 3 and the OQ-PM-37 row above) is superseded by Addendum 3 (DL-959):** one name across listed and deleted checkpoints, through the kept full index `uq_config_checkpoints_name_lower` (C3-6b, AC-C36b-4).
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
  - **Note (2026-12-27; comes with #1231, AQP-682, pending merge; QLT-01 of its review).** `masterState` is no longer the plain master-snapshot hash. It is `hashRevertBase` (`src/lib/config/master-snapshot-hash.ts`), which adds the customers that have no rate row, so a customer created between the preview and the confirm moves the base. It equals the plain hash when every customer has a rate row. It stays opaque, and neither the checkpoint hash nor "Current" uses it (architecture 0.95, section 4.5).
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

## Addendum 2 (2026-12-23): Deleted checkpoints (Restore, Delete permanently), DL-952 C1, and "Configuration only" on the live site

**Status.** **Accepted** 2026-12-23 by master's view **DL-957** (CONDITIONAL GO, conditions C6 to C12). Nothing is built. This edit answers the architect's conditions: **C6** in point 2 ("A wait") and point 6's case (j); **C7** (i) in Decision 4's line 181 and Consequences, and in architecture section 13; C7 (ii) in point 2 ("The writers of `master_snapshots`"); C7 (iii) in point 8; **C8** in point 10 and sizing v5. **C9 is met** (DL-958): the delivery lead answered Q-del-5 A, and way (b) is dropped from point 8. C10 stays open only for the delivery lead's re-review of the Deleted checkpoints mock-up. C11 is the scrum-master's and C12 the developer's.

**Source.** The delivery lead's scope addition, relayed by the coordinator: "Yes, Keep Hide - but give an option for the admin to delete the hidden checkpoints if required. (similar to recycle bin and delete temporarily)". Master's DL-952 C1 and C4. The ux-expert's relay of the delivery lead's SCR-21 mock-up review (remove the "What it holds" column). Code read at records-u `b92e9e60`: `prisma/migrations/20261120120000_config_checkpoints/migration.sql`; `20261106090000_audit_log/migration.sql` (`object_id` UUID with no foreign key, the append-only triggers); `20261222120000_customer_master_details/migration.sql:88` (`idx_audit_log_object`); `20261119120000_prune_heartbeat_runs/migration.sql` (the one existing `SECURITY DEFINER` removal: no widening argument, pinned `search_path`, owner `accucut_owner`, `EXECUTE` to `accucut_app` alone); `20261114120000_calculations/migration.sql:26` (`calculations.master_snapshot` is its own JSONB, no link to a checkpoint); `src/server/repositories/config-repository.ts:20-105` (the seed and its checkpoint in one transaction); `scripts/ensure-seed-version.ts`; `src/server/services/config-checkpoint-service.ts:126-170`; `src/server/services/audit-events.ts:765-777`; `src/server/http/route-manifest.ts:376-382`; `src/components/features/audit/` (no link is built from an `object_id`); `hosting-h1-dual-target.md` 12.3 (A-HR-3) and the FR-091 row; `data-move.md` section 5.

**The working reading (the product-manager writes the rules in parallel).** A **Deleted checkpoints** view lists the hidden checkpoints. An Admin can **Restore** one (it is listed again) or **Delete permanently** (its row goes, and its stored master state goes too unless another checkpoint, listed or deleted, holds the same state). Both are Admin only, ask for the password on the shared `stepup` key (Addendum 1 point 4), and write one audit entry each that keeps the name, the kind and the dates, and no value. **Assumed PM rules, and where the design depends on them:**

| ID | Assumed rule | Design point that depends on it |
|---|---|---|
| P-1 | Restore is in | Point 3 and the restore route. If it is out, C3-8 shrinks to the list (about 3 to 4 h less) and the guard keeps its one-way rule |
| P-2 | A restored name that clashes with a listed checkpoint is refused (409); nothing renames it | Point 3. **Refusal is simpler and safer than rename-on-restore**: a name is checkpoint content that the guard pins (DL-949 (3)), and no rename exists anywhere in the product. A rename-on-restore needs a second guard exception for `name`, a naming rule and its own words. Note for the PM: there is no rename of a listed checkpoint either, so the Admin's way out is to delete the listed one first, or to leave this one deleted |
| P-3 | A "Before revert" checkpoint and one that matches the current state may be deleted permanently, with a warning | Point 4. No refusal. The list carries `kind` and `matchesCurrent` for the warnings |
| P-4 | No automatic purge, no "delete all", one checkpoint per request | Point 2. The function takes one ID; a statement trigger refuses more than one row |
| P-5 | The audit entry keeps the name and the dates; I add the kind (manual or automatic), as AC-CR3-21 does for the hide. None of them is a value | Point 5. The PM may drop the kind; the shape then loses one key |
| P-6 | ~~"Original configuration" holds the master data as installed (point 8, way (b))~~ **Declined.** The delivery lead answered Q-del-5 (OQ-PM-40) **A** (DL-958): the seed stays configuration only, and a revert to it leaves all master data alone | Point 8, rewritten: way (b) is dropped, C3-1 loses 1 to 1.5 h, and the seed is the one "Configuration only" row on every database, live included |

**NFR-002 for every route below.** As Addendum 1: `ADMIN_ONLY` manifest rows, `assertMayEditConfiguration` again in the service, names, kinds, counts and times only, every route in the response scan, and the new code in `config-checkpoint-service.ts` and `config-checkpoint-repository.ts`, both on the Engineer import-rule block list.

### 1. DL-952 C1 closed in the database (the hide, and the restore of point 3)

Master named two residuals of the column grant: a runtime-role statement can hide many rows at once with no audit entry, and the role chooses the `hidden_at` value. **Both are closed in the database, not accepted.** In C3-1's one migration:

1. **One row per statement.** Two statement-level triggers, `trg_config_checkpoints_one_row_update` (`AFTER UPDATE`) and `trg_config_checkpoints_one_row_delete` (`AFTER DELETE`), each `REFERENCING OLD TABLE AS changed FOR EACH STATEMENT` (PostgreSQL transition tables, which may not be declared on a trigger with more than one event or on an `UPDATE OF` column list), call one function `one_row_per_statement()` (`SET search_path = pg_catalog`). It raises `integrity_constraint_violation` when `changed` holds more than one row. It binds every role, the owner included. The same trigger is put on `master_snapshots` for `DELETE` (point 2).
2. **The guard requires `NEW.hidden_at = now()`** (the transaction's start time) on a hide, so the role cannot back-date or forward-date it. The service writes `hidden_at = now()` in the same transaction. `hidden_by` stays the service's choice (an FK to `users`): it has the same trust as every audit entry's `actor_id`, which the service also supplies. That residual is accepted in writing here, because the database cannot know the signed-in person.
3. **Every hide and every restore is paired with its audit entry, in the database.** The guard counts the entries of that checkpoint in `audit_log` (`object_type = 'config_checkpoint'`, `object_id = OLD.id`, through `idx_audit_log_object`, a few index rows):
   - a hide is allowed only when the `config.checkpoint_hidden` entries are exactly one more than the `config.checkpoint_restored` entries;
   - a restore is allowed only when the two counts are equal.

   `audit_log` is append-only for every role, so a count can never go back down. **The service therefore writes the audit entry first and then the `UPDATE`**, in one transaction (a change to Decision 4 step 5, whose order was hide then entry; nothing else changes). A hide or a restore with no entry is now refused by the database, for any role and any path, which closes RISK-064's "a hidden checkpoint with no `config.checkpoint_hidden` entry". A runtime-role statement that writes a fake entry first is still recorded as a hide by that entry, which is the property wanted.
   - The event names are SQL literals in the guard. A unit test pins them to the `audit-events.ts` keys, so a rename fails CI.
   - `idx_audit_log_object` is in `20261222120000_customer_master_details` (CR-04), which is before C3-1 in the migration order on both lines. If C3-1 ever ran without it, the counts would be sequential scans of `audit_log`: correct, slower. C3-1's migration test asserts the index exists.

**Cost:** about 1 to 1.5 h in C3-1 (functions and their refusal tests as the runtime role and the owner), and 0.5 h in C3-7 (the order swap and its fault-injection cases).

### 2. Delete permanently: the narrowest exception to "never deleted"

Today `DELETE` is refused on `config_checkpoints` and `master_snapshots` by the grant (runtime role) and by `forbid_immutable_change` (every role). A permanent delete must open both tables a little.

**Options.**

| Option | What | Verdict |
|---|---|---|
| **2-P1. One `SECURITY DEFINER` function, `purge_hidden_checkpoint(p_id uuid)`, plus a row guard on `DELETE` (chosen)** | The runtime role keeps no `DELETE` on either table and gets `EXECUTE` on one function, the pattern of `prune_heartbeat_runs` (20261119120000). The function deletes one hidden, non-seed checkpoint and then its snapshot if nothing else references it. A row guard refuses every other `DELETE`, for the owner too | **Chosen.** No table privilege is widened. The snapshot sweep needs a table lock that only the owner may take, which a definer function gives without granting it |
| 2-P2. `GRANT DELETE` on both tables to the runtime role, with guard triggers | The service deletes directly | Rejected. The runtime role could delete any unreferenced snapshot and any hidden checkpoint by plain SQL, and it cannot take the lock the sweep needs (`LOCK TABLE ... SHARE ROW EXCLUSIVE` needs `UPDATE`, `DELETE` or `TRUNCATE`, and `DELETE` on `master_snapshots` would have to be granted for it) |
| 2-P3. The function also writes the audit entry | The SQL builds the entry | Rejected. It would move an audit shape out of the `audit-events.ts` registry (its Zod shapes, words and tests) into SQL: two sources of one shape. The guard's existence check (below) gives the same "no delete without its entry" guarantee |

**The function (C3-1's migration).**

- `LANGUAGE plpgsql`, `VOLATILE`, `SECURITY DEFINER`, `SET search_path = pg_catalog, pg_temp`, **`SET lock_timeout = '200ms'`** (C6; was `'5s'`, see "A wait" below), every table named in full (`public.…`). Owner `accucut_owner`, `REVOKE ALL ... FROM PUBLIC`, `GRANT EXECUTE ... TO accucut_app`, both in the role-existence `DO` blocks of 20261119120000. It returns nothing.
- Its one argument is a checkpoint ID, which can name at most one row (the primary key), so no caller value widens it.
- Body, in order:
  1. `DELETE FROM public.config_checkpoints WHERE id = p_id AND hidden_at IS NOT NULL AND created_by IS NOT NULL RETURNING master_snapshot_id`. No row: raise `no_data_found` (the service maps it to 404; it cannot normally happen, because the service locked the row first).
  2. When the returned snapshot ID is not null: `LOCK TABLE public.master_snapshots IN SHARE ROW EXCLUSIVE MODE`, then `DELETE FROM public.master_snapshots WHERE id = <it> AND NOT EXISTS (SELECT 1 FROM public.config_checkpoints WHERE master_snapshot_id = <it>)`. The count covers listed **and** deleted checkpoints, so a state still held by any row stays.
- **The row guards on `DELETE`** replace `trg_config_checkpoints_forbid_delete` (Decision 1 point 5):
  - `config_checkpoints_guard_delete()`, `BEFORE DELETE FOR EACH ROW`: allows the row only when `OLD.hidden_at IS NOT NULL` (never a listed checkpoint), `OLD.created_by IS NOT NULL` (never the seed; it cannot be hidden either) and **a `config.checkpoint_deleted` entry exists for `OLD.id`** in `audit_log`. A checkpoint ID is a random UUID that never returns, so that entry can only record this deletion. Every other `DELETE` raises `integrity_constraint_violation`, for every role.
  - `master_snapshots` keeps `forbid_immutable_change` for `UPDATE` and `TRUNCATE`. Its `DELETE` trigger is dropped, and two things guard it instead: the foreign key from `config_checkpoints` (no cascade, `NO ACTION`), so a referenced snapshot cannot go for any role; and the one-row statement trigger of point 1. The runtime role still has no `DELETE`. An owner may remove an unreferenced snapshot by hand; that removes nothing any checkpoint uses.
  - `TRUNCATE` stays refused on both tables.
- **New index:** `idx_config_checkpoints_master_snapshot_id`, for the reference count and the foreign-key check (the referencing side is indexed, as every FK in this schema is).

**Least privilege, proven over the runtime role (the DL-951 C1 and DL-952 C2 pattern).** The migration test asserts: `has_table_privilege('accucut_app', t, 'DELETE')` is false for both tables; `has_function_privilege('accucut_app', 'purge_hidden_checkpoint(uuid)', 'EXECUTE')` is true and is false for `PUBLIC`; the function's owner is `accucut_owner` and it is `prosecdef`; a direct `DELETE` by the runtime role is refused by privilege; as the owner, a `DELETE` of a listed row, of the seed, of a hidden row with no `config.checkpoint_deleted` entry, of two hidden rows in one statement, and a `TRUNCATE` are each refused; a referenced snapshot cannot be deleted.

**The reference count and its race with a save or a revert that reuses the snapshot.** A save (C3-2) and a revert's automatic checkpoint (C3-3) both reuse a `master_snapshots` row by hash. The race: the purge decides "no reference" while a save is about to name the same row.

- **Rule (C3-2 and C3-3; one repository function, `upsertMasterSnapshot`):** a writer obtains a snapshot ID **only** by running `INSERT INTO master_snapshots ... ON CONFLICT (content_hash) DO NOTHING RETURNING id` (then, on a conflict, `SELECT id ... WHERE content_hash = $1`), in the same transaction that inserts the checkpoint, before that insert. That `INSERT` takes `ROW EXCLUSIVE` on `master_snapshots` whether or not it inserts, and holds it to commit.
- **The writers of `master_snapshots` (C7 (ii)), all of them.** At run time there are exactly two, and both go through `upsertMasterSnapshot`:
  1. **C3-2's save** of a checkpoint. It builds the snapshot first (the `REPEATABLE READ` read), then calls the upsert immediately before the checkpoint insert, so it holds `ROW EXCLUSIVE` for milliseconds;
  2. **C3-3's automatic "Before revert" checkpoint**, inside the revert's transaction, after the master locks and before the apply, so it holds `ROW EXCLUSIVE` for the rest of the revert (p95 5 s or less, NFR-033).

  **Nothing else writes the table.** `ensure-seed-version` builds no snapshot (Q-del-5 A, DL-958; Decision 1 point 7). C3-1's migration inserts none (no back-fill, point 8 (a)). Restore (C3-8) and the hide (C3-7) change only `config_checkpoints`. The only other ways rows arrive are not run-time writers and do not race: the data move (`data-move.md`), which loads a whole database while the portal is stopped, and an R-B restore from a backup, which replaces the whole database. A unit test in C3-2 scans `src/` and `scripts/` and allows an `INSERT` into `master_snapshots` only inside `upsertMasterSnapshot`, so a third writer fails CI.

  **As built (C3-6b, `master` at `c082a749`).** The rule holds. `upsertMasterSnapshot` (`src/server/repositories/master-snapshot-repository.ts`) is the only `INSERT INTO master_snapshots` in `src/` and `scripts/`, and its two callers are both in `src/server/services/config-checkpoint-service.ts`: the save transaction (writer 1) and `saveUndoCheckpoint` inside the revert transaction (writer 2). `ensure-seed-version` and the migration insert none. The scan is `tests/unit/config/master-snapshot-writer-scan.test.ts`. It also refuses any Prisma write to the model (`create`, `createMany`, `createManyAndReturn`, `upsert`, `update`, `updateMany`, `delete`, `deleteMany`).
- **A refused save or revert rolls back its snapshot insert (C7 (ii)).** Every refusal and every error after the upsert is raised inside the transaction, so the transaction rolls back and the new `master_snapshots` row goes with it. The save's refusals after the upsert (409 `CHECKPOINT_NAME_TAKEN` from the name index's `ON CONFLICT DO NOTHING`, and any `23503` or `40001` before its one retry) and the revert's (409 on a moved hash under the locks, `40P01`, a fault) are all thrown, never answered from a committed transaction. So **no committed snapshot is ever left unreferenced** by a writer, and the purge is the only path that removes one. C3-2 tests it: a save of a new state refused for a taken name leaves the `master_snapshots` row count unchanged. C3-3's injected-failure suite already asserts byte-identical tables after each step, which covers the revert.
- `SHARE ROW EXCLUSIVE`, which the purge takes, conflicts with `ROW EXCLUSIVE` and with itself. So:
  - **a writer first:** the purge waits for it to commit, then counts and sees the new checkpoint: the snapshot stays;
  - **the purge first:** the writer's upsert waits until the purge commits, then finds no live row and inserts the state again under a new ID (the state is stored again; nothing is lost; the hash rule still de-duplicates later saves);
  - **two purges** of different checkpoints that share one snapshot: each deletes its own row, then they take the table lock in turn. The first still sees the other's row (its delete is not committed) and keeps the snapshot; the second sees none and removes it. No orphan, in either order.
- **Backstops:** the foreign key (a `23503` rolls the whole purge back, an integrity error that the tests prove never happens through the service); and in the writer, a `23503` on `fk_config_checkpoints_master_snapshot_id` or a `40001` (the save runs `REPEATABLE READ`) is retried once as a whole transaction (a save writes no audit entry and is idempotent), then answered 503 `DATABASE_BUSY`. The revert does not retry: it already holds the master locks, and the rule above means it cannot meet the race. A test proves that.
- **A wait (corrected by DL-957 C6; the earlier "a save waits milliseconds" was wrong).** While the purge **waits** for its `SHARE ROW EXCLUSIVE` lock, PostgreSQL queues every later conflicting request behind it, and a writer's `ROW EXCLUSIVE` conflicts with it. So if a revert holds `ROW EXCLUSIVE` (for seconds) and a purge is queued, a save that arrives then waits behind the purge until the purge gets its lock and commits, or gives up (the RISK-063 mechanism). With a 5 s `lock_timeout`, that save could wait up to 5 s, against NFR-010's 500 ms.

  **Choice: lower the function's `lock_timeout` to `200ms`, rather than accept the 5 s bound.** Reasons:
  - **The rare housekeeping action should yield, not the ordinary work.** A permanent delete is a deliberate, infrequent Admin action that can be repeated at once. A save and a revert's automatic checkpoint are the everyday work it would hold up.
  - **200 ms rides out an ordinary save and gives up on a revert.** A save holds `ROW EXCLUSIVE` for milliseconds (the upsert comes after the snapshot build), so the purge normally gets its lock well inside 200 ms. A revert holds it for seconds, so a purge that meets a running revert stops at 200 ms with 409 `CHECKPOINT_BUSY` and nothing written (its audit entry rolls back with it; the checkpoint stays in Deleted checkpoints). The Admin tries again after the revert, and enters the password again; a correct password is not a failed try, so no step-up budget is used.
  - **`NOWAIT` was rejected:** it would refuse a purge whenever any other Admin's save happened to be between its upsert and its commit, a spurious refusal.
  - **The bound, accepted in writing against NFR-010.** A save or a revert's automatic checkpoint now waits at most about **0.2 s** plus the purge's own hold (one row and one snapshot delete, a few milliseconds), and only when three things coincide: a revert in flight, a purge queued, and a save at that moment. All three are Admin-only actions, so only an Admin can ever see the wait. NFR-010 is a p95 at 25 users, and this coincidence does not move it. A revert's automatic checkpoint absorbs the same 0.2 s inside NFR-033's 5 s.
  - The `lock_timeout` applies to each lock wait separately (PostgreSQL 17, `lock_timeout`; checked through Context7). The function's only possible wait is the table lock: its row delete targets the row the service already locked `FOR UPDATE NOWAIT`, and the snapshot delete runs under the table lock. A timeout raises `55P03`, which the service already maps to 409 `CHECKPOINT_BUSY`. The function's `SET` clause applies only while it runs, so the migration's own `SET LOCAL lock_timeout = '5s'` (ADR-025) and every other session are unaffected.
  - C3-9 tests the queued case as a fixed interleaving (point 6, (j) case 5).

**What references a checkpoint ID or a snapshot ID, and how each survives a permanent delete.**

| Reference | Where | After a permanent delete |
|---|---|---|
| `config_checkpoints.master_snapshot_id` | FK to `master_snapshots`, no cascade | The only reference to a snapshot. The sweep removes the snapshot only when no row, listed or deleted, still names it |
| `config_checkpoints.config_version_id` | FK to `config_versions` | **The version is never deleted.** Calculations (`calculations.config_version_id`), other checkpoints and the "In use by N estimates" count name it. Versions stay fully immutable |
| Audit entries naming the checkpoint (`config.checkpoint_hidden`, `config.checkpoint_restored`, `config.checkpoint_deleted`, and `config.reverted` if C3-4 makes the checkpoint its object) | `audit_log.object_id` UUID with **no foreign key**; `object_label` is text written at the time (`Checkpoint "<name>"`) | Every entry stays and reads as before. SCR-16 builds no link from an `object_id` (checked), so nothing dangles. The deleted entry keeps the name and the dates (point 5) |
| The "Before revert" link | No column: the automatic checkpoint names its target only in its name text (Addendum 1 point 3), and the revert's answer carries `undoCheckpointId`, held by the page | A deleted or purged undo point gives 404 `CHECKPOINT_NOT_FOUND` at its preview, which the page shows as "This undo point was deleted" (ux-expert). A purge of a target leaves its automatic checkpoint's name as text |
| Estimates, calculations, approvals | `calculations.master_snapshot` is the calculation's own frozen JSONB; approvals name a calculation | Not touched. No estimate names a checkpoint or a `master_snapshots` row |
| Backups and the data move | Every weekly and release copy, and the data-move manifest | See "Backup story" below |

**Effect on RISK-064, RISK-065, the runbook and backups.**

- **RISK-064 (master's, restated by this addendum's proposal).** The exception widens from "one one-way update" to "a hide and a restore, each paired with its audit entry, and a delete through one function". Against that, three residuals master named are now closed in the database: the multi-row change, the back-dated `hidden_at`, and a hidden checkpoint with no entry. A permanent delete without its entry is refused by the guard. I propose P 2, I 4 (score 8) unchanged, with the function, the delete guard and the event-name literals added to its triggers ("any later migration that touches ..."). Master decides.
- **RISK-065.** An image rollback to R1/R2 code is unaffected by this addendum: that code never calls the function, and a purged checkpoint is simply absent. A schema rollback must also drop the function and the new guards. A purge can **re-open** the schema way back (it may remove the hidden twin of a reused name). After any permanent delete, an R-B restore from the release backup brings the purged checkpoint back in the state it had in that backup. The runbook (architecture 9.7.2, point 9) says so.
- **Backup story (honest words).** A permanent delete erases the row and the snapshot from the live database only. **Every backup taken before it still holds them**: on Windows up to 2 years (section 9.5), on the website for the provider's retention. A restore from such a copy brings them back. So the words may say "removed from the portal", and must not say "erased everywhere" (the DL-528 test). The data move needs no change of method; its expected-privilege lines gain `master_snapshots` (S/I) and the `EXECUTE` grant on the function (`information_schema.role_routine_grants`), in C3-6b.
- **NFR-034.** A permanent delete frees the snapshot's storage when nothing else holds the state (autovacuum reuses it; the file does not shrink). The rule "a delete frees nothing" stays true for the hide only.

**NFR-002.** The function returns nothing and its errors carry no value. The routes answer names, kinds and times. The snapshot is never read by the purge path (the sweep deletes it by ID without reading it).

### 3. Restore (un-hide), without weakening C1

Decision 1 point 5 made the hide one way. A restore reverses it for one row.

**Options.**

| Option | What | Verdict |
|---|---|---|
| **3-R1. The guard allows the reverse transition, paired with its entry (chosen)** | `OLD.hidden_at IS NOT NULL`, `NEW.hidden_at IS NULL`, `NEW.hidden_by IS NULL`, every other column pinned as for a hide, and the `config.checkpoint_restored` count equal to the `config.checkpoint_hidden` count (point 1.3). Through the existing column grant | **Chosen.** No new privilege, no second function. C1 holds for it: one row per statement, and no restore without its entry |
| 3-R2. A second `SECURITY DEFINER` function, with the guard allowing an un-hide only as the table owner | The runtime role could not un-hide by plain SQL | Rejected. With the audit pairing in the guard, a plain-SQL restore is recorded anyway, so a second definer function adds a moving part for no gained control |
| 3-R3. Restore as a new row (`INSERT` naming the kept version and snapshot under the same or a new name; the hidden row stays hidden) | The A-CR3-7 support recovery as a feature | Rejected. The deleted row stays in the Deleted list beside its copy, two IDs mean one state, and the restore's audit pairing would be lost |

**Rules.**

- After a restore the row is listed again with its own name, saved time, kind and snapshot, and `current` is judged as for any row. It can be hidden again later (a new `config.checkpoint_hidden` entry; the counts allow it).
- A restored configuration only checkpoint (point 8) is restored as configuration only.
- ~~**The name (P-2).** The partial unique index counts listed rows only, so an un-hide adds its name to the index. The route checks before the password whether a listed row has the same `lower(name)`: **409 `CHECKPOINT_NAME_TAKEN`** (the save's code), with `takenBy: { id, name }`, and nothing is asked or written. If a save or another restore takes the name in the meantime, the `UPDATE` raises `23505` on `uq_config_checkpoints_visible_name_lower`; the service maps it to the same 409, and the transaction, its audit entry included, rolls back.~~ **Superseded by Addendum 3 point 3: a restore can no longer meet a clash.**
- The seed is never hidden, so it is never restored.

### 4. Routes, shapes, errors and refusal order

The conventions are those of the delete route (Decision 4) and Addendum 1: strict bodies, the manifest row, refusals that can be known before the password, then `verifyStepUp` on the shared key, then one `READ COMMITTED` transaction that takes its row lock `NOWAIT` first. Deleted checkpoints are a collection of their own, `/api/v1/config/checkpoints/deleted`. Its static segment takes precedence over `[id]` in the App Router, so no existing route changes. One manifest row each, `ADMIN_ONLY`, stage CR-03.

**4.1 The list.** `GET /api/v1/config/checkpoints/deleted`, no body, no password, no lock, no audit entry. Service `listDeletedCheckpoints`. Order: the role, then the read. The answer, newest deleted first (`hidden_at DESC, id DESC`):

```
{ checkpoints: [{ id, name, versionNumber, savedAt, savedBy: string | null,
                  deletedAt, deletedBy: string,
                  kind: 'MANUAL' | 'AUTO_BEFORE_REVERT',
                  scope: 'configuration-and-masters' | 'configuration-only',
                  matchesCurrent: boolean, nameInUse: boolean }] }
```

- `matchesCurrent` is Addendum 1 point 6's predicate without the visibility filter (one repository function for both), for the P-3 warning. A deleted row is never `current` in the main list.
- ~~`nameInUse` is true when a listed checkpoint has the same name ignoring case, so the screen can say before Restore is pressed that it will be refused. The route still decides.~~ (dropped, Addendum 3 point 3)
- Cost: one query over the hidden rows (a few hundred at most) and today's hash, built once (the main list already does that). No pagination at this size; budget p95 1 s or less at the NFR-011 volume with 100 deleted checkpoints. Errors: 401, 403, 503 `DATABASE_BUSY`.

**4.2 Restore.** `POST /api/v1/config/checkpoints/deleted/{id}/restore`, body `strictObject({ password })`. Service `restoreCheckpoint`. Order:

1. the role (401, 403);
2. the checkpoint among **deleted** rows by ID. Unknown, or listed (not deleted): **404 `CHECKPOINT_NOT_FOUND`**;
3. ~~a listed row has the name: **409 `CHECKPOINT_NAME_TAKEN`** with `takenBy`;~~ (dropped, Addendum 3 point 3)
4. `verifyStepUp`: 422 `STEP_UP_FAILED`, 429 `STEP_UP_LOCKED`;
5. one transaction:
   1. `SELECT ... FROM config_checkpoints WHERE id = $1 AND hidden_at IS NOT NULL FOR NO KEY UPDATE NOWAIT`. No row (restored or purged meanwhile): 404. Locked (`55P03`, another restore or a permanent delete of it in flight): **409 `CHECKPOINT_BUSY`**;
   2. `audit.record(config.checkpoint_restored)`;
   3. `UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = $1 AND hidden_at IS NOT NULL`, exactly 1 row, else rollback as an integrity error; a `23505` is the 409 of step 3.
6. **200** with `{ checkpoint: <the main list's row shape> }`, so the page can show it in SCR-21 without guessing.

**4.3 Delete permanently.** `DELETE /api/v1/config/checkpoints/deleted/{id}`, body `strictObject({ password })` (the pattern of `DELETE /config/fields/{id}` and Decision 4). Service `purgeCheckpoint`. Order:

1. the role (401, 403);
2. the checkpoint among deleted rows by ID: unknown or listed, **404 `CHECKPOINT_NOT_FOUND`**. There is no other refusal before the password (P-3; the seed is never deleted, so it is never here);
3. `verifyStepUp`: 422, 429;
4. one transaction:
   1. `SELECT kind, name, created_at, hidden_at FROM config_checkpoints WHERE id = $1 AND hidden_at IS NOT NULL FOR UPDATE NOWAIT`: no row, 404; `55P03`, **409 `CHECKPOINT_BUSY`**. (`FOR UPDATE` needs the column `UPDATE` grant the role already has; C2 proves it over the runtime role);
   2. `audit.record(config.checkpoint_deleted)` with the values read in step 1;
   3. `SELECT public.purge_hidden_checkpoint($1)`. A `55P03` from its table lock is the same 409; any other error rolls back as an integrity error.
5. **204.** The page reloads the Deleted list.

**Budgets.** Restore and Delete permanently are each dominated by the password hash, as a hide is: **p95 1 s or less** at the NFR-011 volume with 100 checkpoints, the NFR-044 figure. The purge adds one snapshot delete (a TOASTed row of up to about 1.6 MB, Addendum 1 point 8), which is a few milliseconds. These are the architect's budgets; the PM may make them NFRs. Verified by timed integration tests in C3-8 and C3-9.

**Errors, summed up.**

| Code | Status | List | Restore | Delete permanently |
|---|---|---|---|---|
| `UNAUTHENTICATED` / `FORBIDDEN` | 401 / 403 | yes | yes | yes |
| `CHECKPOINT_NOT_FOUND` | 404 | | yes (unknown or listed; restored or purged meanwhile) | yes (the same) |
| `CHECKPOINT_NAME_TAKEN` | 409 | | ~~yes, with `takenBy`~~ no (Addendum 3) | |
| `CHECKPOINT_BUSY` | 409 | | yes | yes (also the function's lock wait) |
| `STEP_UP_FAILED` / `STEP_UP_LOCKED` | 422 / 429 | | yes | yes |
| `DATABASE_BUSY` | 503 | yes | yes | yes |

A request refused before the password costs no step-up try (Addendum 1 point 4). NFR-004's step-up actions become nine.

### 5. The audit entries

Both in `audit-events.ts`, `objectType: 'config_checkpoint'`, `category: 'config_change'`, Admin only, the object `{ id, label: 'Checkpoint "<name>"' }`:

- **`config.checkpoint_restored`**, `kindLabel: 'Checkpoint restore'`. Before `strictObject({ kind, deletedAt: datetime })`, after `strictObject({ listed: literal(true) })`.
- **`config.checkpoint_deleted`**, `kindLabel: 'Checkpoint permanent delete'`. Before `strictObject({ kind, savedAt: datetime, deletedAt: datetime })`, after `strictObject({ erased: literal(true) })`.

They hold the name (in the label), the kind and the dates, and no rate, formula, price or snapshot content, because no key exists for one (NFR-042). SCR-16 filters by the two kind labels (FR-079). Whether the stored state was also removed is not recorded: the entry is written before the function runs (point 1.3), and the words do not need it (point 6).

### 6. The lock order, extending DL-952 C3

Every lock below is a row lock on one checkpoint, the master table locks of the revert (Decision 3), and the `master_snapshots` table lock of the purge. A listed row and a deleted row are never the same row at one moment, so most pairs never meet. No transaction takes a master lock after the `master_snapshots` lock, and the purge takes no master lock, so no cycle exists.

| Pair | What happens | Test (fixed interleaving, as C3) |
|---|---|---|
| Restore and Delete permanently of one checkpoint | Both lock the row `NOWAIT`: the second gets 409 `CHECKPOINT_BUSY`. If the first commits, a later second gets 404 | (e) both orders |
| Two restores, or two permanent deletes, of one checkpoint | The same: one 409, or a later 404 | (f) |
| ~~Restore and a save of the same name~~ (dropped, Addendum 3 point 4) | The partial index orders them: the loser gets 409 `CHECKPOINT_NAME_TAKEN` (the save's `ON CONFLICT DO NOTHING`, or the restore's `23505`); with the winner rolled back, the loser succeeds | (g) both orders, with the winner committing and rolling back |
| ~~Two restores of two deleted rows with one name~~ (cannot exist, Addendum 3 point 4) | The same index rule: one 409 | (h) |
| Restore and a hide of one checkpoint | The hide's `WHERE hidden_at IS NULL` matches no committed row while it is deleted: 404, then a hide works after the restore commits | (i) |
| Restore, then a revert to it | A revert can lock it only after the restore commits (it is not listed before) | covered by (i) |
| Delete permanently and a save or a revert that reuses the snapshot | Point 2: the table lock against `ROW EXCLUSIVE`; the snapshot stays if the writer was first | (j) cases 1 to 4: writer first, purge first, for a save and for a revert. **Case 5 (C6, DL-957):** a revert holds `ROW EXCLUSIVE` (held open by the test), the purge requests its lock and waits, then a save arrives and queues behind the purge. Variant 5a, the revert stays open past 200 ms: the purge answers 409 `CHECKPOINT_BUSY` and writes nothing (the checkpoint is still deleted, no `config.checkpoint_deleted` entry), the save then completes while the revert is still open, and the revert then commits. Variant 5b, the revert commits inside 200 ms: the purge commits (its snapshot stays if the revert's automatic checkpoint names it), then the save completes (re-inserting the state under a new ID if the purge removed it). In both: no `40P01`, every answer as designed, the save's wait at most the purge's `lock_timeout` plus a margin, and NFR-045's counts hold |
| Two permanent deletes of rows that share a snapshot | Point 2: no orphan, either order | (k) |
| Delete permanently and a hide or a revert of another checkpoint | Different rows; only the snapshot rule of (j) applies | none needed |

The C3 cases (a) to (d) are unchanged.

### 7. Effect on Decision 4, Addendum 1 and the PRD words

- Decision 4 step 5: the audit entry now comes before the `UPDATE` (point 1.3).
- Decision 1 point 5's "one way" and Consequences' "no path un-hides a row" are **superseded** by points 1 and 3. A-CR3-7's recovery by hand is replaced by the Restore feature.
- AC-CR3-24 (e) ("no screen or request brings a deleted checkpoint back") and AC-CR3-25 ("can no longer be restored"; "never 'permanently deleted'") become untrue once this ships. The PM rewrites them; the ux-expert rewrites the hide dialog's words (it moves the checkpoint to Deleted checkpoints).

### 8. Can "Configuration only" be made impossible on the live site? (the delivery lead's SCR-21 review)

**Facts from the code and the H1 plan.**

- A configuration only checkpoint is a row with `master_snapshot_id` NULL. Today they are made by the frozen R2 migration's seed insert (for a database already holding version 1), by `ensure-seed-version` (`config-repository.ts:89-105`, the seed and its checkpoint in one transaction), and by every R2 save. All of these exist on the preview and the demo copy.
- **The live site starts on a new, empty database** (A-HR-3, `hosting-h1-dual-target.md` 12.3). Its release job runs `prisma migrate deploy` and then `ensure-seed-version` (the FR-091 row). So on a live database that is first created by a release that already holds CR-03, CR-03's migration runs on an empty `config_checkpoints`, and the first checkpoint is the seed, made by `ensure-seed-version` afterwards.

**(a) Snapshot today's masters for the seed and every pre-CR-03 checkpoint in the migration: rejected.** The masters at those save times are unknown, so the snapshot would be a guess labelled as a fact: a revert to such a checkpoint would put back master data that the checkpoint never held. That breaks DL-527 (4) (f), PRD rule (viii) and the DL-528 test. On the live site it would also do nothing: the table is empty when the migration runs.

**(b) ~~Live starts with no pre-CR-03 checkpoint, and the seed gets a real snapshot~~: dropped (DL-957 C9 met; DL-958).** The delivery lead answered Q-del-5 (OQ-PM-40) **A**: "Original configuration" stays configuration only, and a revert to it puts back the worksheet fields and formulas as shipped and leaves every rate, price and exchange rate alone. So `ensure-seed-version` is unchanged and builds no snapshot, and the seed is stored with `master_snapshot_id` NULL, as today (Decision 1 point 7). **The seed is therefore the one "Configuration only" row on every database, live included.** It is handled by the existing path: R2's configuration only revert (PRD rule (viii)), with its refusal group (c) against today's Process Master (Addendum 1 point 5 (c)), and the one note in the revert dialog and its preview. Like every row with no master-data copy, it is never "Current" (PRD rule (v); Addendum 1 point 6). Nothing else in this point changes.

**Apart from the seed, no other "Configuration only" row exists on live only while all three of these hold**, and the server cannot enforce them for all time:

1. the live database is first created by a release that holds CR-03 (CR-03 merges before H1's first production release; if go-live comes first, every save before CR-03 is configuration only on live too);
2. no image rollback to pre-CR-03 code happens on live. During that window an R1/R2 save writes a row with `master_snapshot_id` NULL (RISK-065, architecture 9.7.2);
3. **no later data move into the live database from a database that holds pre-CR-03 rows** (C7 (iii); DL-957 (9)). `data-move.md` copies `config_checkpoints` as it stands, so a move from the preview, the demo copy or a Windows install that kept R2 checkpoints brings their configuration only rows with it. A-HR-3 (`hosting-h1-dual-target.md` 12.3) rules out only the go-live move; a later move (for example from a Windows install to the website, or back) is not ruled out.

The kept server handling covers all four sources (the seed and the three above) with one code path.

**The preview and the demo copy** keep their pre-CR-03 checkpoints, configuration only, after the migration, unless their databases are made new before CR-03 deploys (test data only, RISK-054; the delivery lead's choice, not needed).

**So the server handling stays,** and the column stays nullable. Making it `NOT NULL` would make the migration fail on every database that holds an R2 checkpoint, and would break the image rollback. The handling is cheap, because R2's configuration only revert, with its refusal (Addendum 1 point 5 (c)), is today's code path. **What can go is the screen's share:** the "What it holds" column and the row label are dropped from SCR-21. The case is shown only where it happens: one short note in the revert dialog and its preview ("This checkpoint was saved before checkpoints held master data. Only the fields and formulas go back."), the refusal group (c) shown only when the preview returns it, and the Deleted list's `scope` read only by the dialog. The API keeps `scope` (the dialog needs it).

**The note's words for the seed (for the ux-expert; the DL-528 test).** The example note above says the checkpoint "was saved before checkpoints held master data". That is untrue for the seed on a database first created by a CR-03 release, the live site included, where the seed is saved after CR-03's migration. So the seed needs its own words that say only what is true, for example "The original configuration holds the fields and formulas only. Master data is not changed." The server tells the two apart already: the seed is the row with `created_by` NULL, which the list's `protected` flag carries (Addendum 1 point 6).

**As built (2026-12-25, architecture 0.89; read with `git show` at `origin/master` `45167604`).** Two parts of this point were built otherwise. Neither changes a decision above (the server handling stays, the column stays nullable, the screen has no "What it holds" column or row label).
- **One note, not two.** The note of the paragraph before last ("saved before checkpoints held master data") and the separate seed words proposed there are not used. The ux-expert wrote **one** note that says what the checkpoint holds, not when it was saved, so it is true of the seed, of a checkpoint saved before CR-03, and of one saved during an image rollback. It is in ux-spec 0.91, SCR-21 for CR-03, item 3 "The revert dialog", on the preview's `ready` outcome: `Configuration only: master data is not changed.` and `This checkpoint holds the fields and formulas only. Only the fields and formulas go back; the rates, materials and lists stay as they are now.` The code has the same words once (`CONFIG_ONLY_TITLE` and `CONFIG_ONLY_LINE` in `src/components/features/config/revert-texts.ts`). `revert-body.tsx` chooses them by the preview's `scope`, not by `protected`, so there is no seed branch. The `nothing-to-revert` answer has its own configuration-only sentence there too.
- **No dialog reads the Deleted list's `scope`.** `GET /config/checkpoints/deleted` still returns it, and `use-deleted-checkpoints.ts` parses and checks it, but the table, the Restore dialog (ux-spec 11.2) and the Delete permanently dialog (11.3; words in `purge-checkpoint-texts.ts`) do not use it. **The Restore dialog does not need it:** each of its sentences is true whatever the checkpoint holds. **The Delete permanently dialog's second line** ("The master-data copy saved with it is erased too, unless another checkpoint ... uses the same copy ...") assumes a copy, so it is untrue for a deleted configuration-only checkpoint. Such a row can be in Deleted checkpoints on the hosted preview and the demo copy, which keep pre-CR-03 checkpoints, and on the live site only through the window or a data move above. The server does the right thing: the purge function deletes a snapshot only when the checkpoint named one. Only the words are wrong. Whether that row gets its own line, chosen by `scope`, is a wording decision for the ux-expert under the truth rule (AC-CR3-35). It is raised to them and not decided here.

**Hours.** Dropping the column and the row label saves **0.5 to 1 h** in C3-5. ~~Way (b) adds 1 to 1.5 h to C3-1~~ (dropped, v5: C3-1 loses those 1 to 1.5 h). A full removal of the configuration only path (server, preview outcome, refusal group, states, tests: about 3 to 5 h) is **not** recommended: it needs the `NOT NULL` column, so the preview and the demo copy rebuilt, and it leaves the image-rollback window unhandled.

### 9. DL-952 C4: the rollback runbook

Written as **architecture section 9.7.2**, for the hosted and the Windows targets: (i) the image rollback first; (ii) the window effects; (iii) the read-only query that shows whether a deleted name has been reused, and that after a reuse only the release backup restores the old schema. It includes this addendum's effects (the function, purged rows, the restore). The release-notes lines are the product-manager's (C4).

### 10. Stories and hours (sizing note v4)

- **C3-1** +4.5 to 6.5 h: point 1 (1 to 1.5), point 2's function, guards, index and grants (1.5 to 2), point 3's restore branch and the audit pairing (1 to 1.5), way (b)'s seed snapshot (1 to 1.5; dropped in v5, Q-del-5 A). Its privilege and guard tests run as the runtime role and as the owner.
- **C3-2** +0.5 to 1 h: `upsertMasterSnapshot`'s rule and the save's one retry.
- **C3-3** +0.5 to 1 h: the automatic checkpoint uses `upsertMasterSnapshot`; interleaving (j) for a revert.
- **C3-5** −0.5 to −1 h: no "What it holds" column (point 8).
- **C3-7** +0.5 h: the audit-first order and its fault cases.
- **New C3-8, Deleted checkpoints list and Restore (critical)**, 6.5 to 8.5 h; **new C3-9, Delete permanently (critical)**, 7 to 9.5 h.
- **C3-6a** +1.5 to 2.5 h (the function, the guards and the pairing by name); **C3-6b** +0.5 to 1 h.

**The total moves from 67.5–99.5 h to 88.5–129 h (+21 to 29.5 h; likely about 108 h).** Detail, lanes and the critical path in `cr03-checkpoint-master-data-sizing.md` v4.

**v5 (DL-957 C8, DL-958, the C6 and C7 answers, and up to four developers).**

- **C3-1** −1 to −1.5 h: way (b) dropped (Q-del-5 A), so 13 to 18.5 h. Lowering the function's `lock_timeout` is one literal, 0 h.
- **C3-2** +0.5 h: the writer scan and the refused-save test of point 2 (C7 (ii)), so 7.5 to 11 h.
- **C3-9** +0.5 to 1 h: interleaving (j) case 5, both variants (C6), so 7.5 to 10.5 h.
- **Total:** Q-del-5 alone gives **87.5 to 127.5 h**, as DL-958 (3) states (checked: a range loses 1 h at its low end and 1.5 h at its high end, so the relayed 87 was wrong). C6 and C7 add 1 to 1.5 h, all on lane B, so **v5 is 88.5 to 129 h with one developer per story** (likely about 108.5). Splitting C3-1 and C3-3 for parallel work adds 1.5 h of hand-off cost (90 to 130.5 h), and moving the three dialogs of C3-7, C3-8 and C3-9 to a fourth developer adds 0.5 h more (90.5 to 131 h).
- **Critical paths (C8).** Master's DL-957 (11) arithmetic for v4 is right: two developers 54 to 79.5 h, three developers 54 to 76 h (lane B's chain). DL-958 (3)'s restatement for Q-del-5 is right: 53 to 78 h and 53 to 74.5 h. **v5 adds C6's and C7's hours, which fall on lane B's chain (C3-2 and C3-9), so it gives two developers 54 to 78 h (6.75 to 9.75 days) and three developers in the v4 lanes 54 to 76 h (6.75 to 9.5 days).** With the v5 plan for parallel work (C3-1 split into C3-1a, C3-1b and C3-1c; C3-3 into C3-3a and C3-3b; C3-4 and C3-7 started against agreed shapes): **three developers 38.5 to 55.5 h (about 5 to 7 working days); four developers 35.5 to 53 h (about 4.5 to 6.5 days).** A fourth developer saves only 2.5 to 3 h, and a fifth saves nothing, because the chain C3-1c → C3-3a → C3-6a (35.5 to 53 h) cannot be shared further. Lanes, the splits and the shared files: sizing v5 section 4.

### 11. Issues for other roles

- **ux-expert** (before C3-8 and C3-9; the build must match the design): the way into Deleted checkpoints from SCR-21 (for example a link with the count); the list with its empty, loading and failed states; each row's name, saved and deleted times and people, Automatic mark, the "matches the current state" and "name in use" marks; the Restore dialog with the password, its name-taken state (with `takenBy.name`; there is no rename, so the words point to deleting the listed one first), busy and step-up states, and its success notice; the Delete permanently dialog with the password, the warnings for an automatic and a current-matching checkpoint, "this cannot be undone", and honest backup words (**corrected per DL-957 (7):** not "made before today", because a copy made earlier the same day holds it too; use "made before this delete" or the PRD's rule (xi) words, and nothing that suggests the set-up version is erased), its busy and step-up states and success notice; "This undo point was deleted" on the revert result's undo link; SCR-16's two new kinds; the hide dialog's words (it now moves a checkpoint to Deleted checkpoints); SCR-21 without the "What it holds" column, and the one configuration only note in the revert dialog (point 8), **with its own words for the seed** (point 8, "The note's words for the seed"; v5); the Delete and Delete permanently warning words of DL-958 (6). A purge refused at its 200 ms lock wait shows the existing `CHECKPOINT_BUSY` state (point 2, C6).
- **scrum-master (v5):** cut C3-1 as C3-1a, C3-1b and C3-1c and C3-3 as C3-3a and C3-3b if three or four developers are staffed (sizing v5 section 4); C3-1c and C3-3a keep `critical-review`, and C3-3a and C3-3b merge in one pull request; C3-7 is blocked by C3-1 only (its list cases land after C3-2); C11 unchanged.
- **product-manager:** P-1 to P-6; FR-141 extended or a new FR; AC-CR3-24 (e) and AC-CR3-25 rewritten (point 7); A-CR3-7 replaced; NFR-034's "a delete frees nothing" kept for the hide only; NFR-004 at nine actions; whether the two 1 s budgets become NFRs; the release-notes lines of DL-952 C4, now including Restore and Delete permanently; the scope change logged under rule 6.
- **master:** RISK-064 restated (point 2); RISK-065 restated (a purge can re-open the schema way back; an R-B restore brings purged checkpoints back); `critical-review` on C3-8 and C3-9 (§9 (2): step-up actions, and C3-9 can lose data by design); whether point 1 meets DL-952 C1 as "closed in the database".
- **scrum-master:** cut C3-8 and C3-9 with `critical-review`; C3-9 needs C3-1, C3-7 and C3-8's list.

## Addendum 3 (2026-12-23): one name across listed and deleted checkpoints (DL-959), and the #1200 review folded in

**Status.** **Accepted** 2026-12-23 by master's view **DL-960** (CONDITIONAL GO, conditions C13 to C19; records-u `8016c3b3`). C13, C17 and C18 are the architect's and are met in this edit (C17 in test strategy 0.55, section 8.3). C14 to C16 are the developer's, on #1203, and C19 is the reviewers'. This edit also adds points 7e and 7f for the #1203 review (QLT-03 and QLT-01). It was Proposed earlier the same day. It applies the delivery lead's rule as master recorded it in **DL-959** (records-u `929802a8`), with the product-manager's PRD 0.87 (`f208d241`: OQ-PM-41 and A-CR3-19 decide that a purged name is free; AC-CR3-29 rewritten) and the ux-expert's ux-spec 0.87 (`a3a46758`: the two save refusals drawn, with the link). It also folds the reviewer-quality findings QLT-01 to QLT-03 on PR #1200 (review 6481325367, head `60bcce0d`) into the same rework, so the one CR-03 migration is changed once. Some of the code is built: C3-1c is draft PR #1200, C3-2 is PR #1201 and C3-7 is PR #1202, and none of them is merged. Nothing in this addendum changes a merged file or a frozen migration.

**Source.** The delivery lead's words (DL-959 (1)): "the main list cannot have a name that already has that name in either the main list or deleted checkpoint list". **OQ-PM-37's answer A ("a deleted name is free"; DL-950 (4), A-CR3-5) is superseded.** Code read: `origin/master` `prisma/migrations/20261120120000_config_checkpoints/migration.sql:29, :49`; `src/server/repositories/config-checkpoint-repository.ts:65`; `src/server/repositories/config-repository.ts:105`; every file under `prisma/migrations/` on `origin/master` (`git grep`); and, read only with `git show`, `origin/feat/AQP-669-cr03-snapshot-model` (`60bcce0d`), `origin/feat/AQP-670-cr03-save-list` (`537ebab6`), `origin/feat/AQP-675-cr03-delete-hide` (`d6af21d7`), `origin/feat/AQP-671-cr03-revert` (`1749ae61`) and `origin/feat/AQP-672-revert-name` (`538c8860`). The migration file and `checkpoint-hide-guard.test.ts` are byte-identical on all four CR-03 code branches that carry them, because #1201, #1202 and the C3-3a branch are built on #1200.

**The rule.** A checkpoint name is unique, ignoring letter case, across every row of `config_checkpoints`: listed and deleted (hidden) together. A save that uses a listed checkpoint's name is refused as today. A save that uses a deleted checkpoint's name is refused with "A checkpoint with this name is in Deleted checkpoints". **Decided by the product-manager (OQ-PM-41, A-CR3-19, PRD 0.87):** a permanently deleted checkpoint's name is free again, because its row is gone (point 7).

### 1. The index: keep the one that exists (confirms master's read in DL-959)

**Confirmed.** `origin/master` already has `uq_config_checkpoints_name_lower`, `CREATE UNIQUE INDEX ... ON "config_checkpoints"(lower("name"))`, over **all rows** (`20261120120000_config_checkpoints/migration.sql:29`). No merged migration drops or narrows it: `git grep` over `prisma/migrations/` on `origin/master` finds no other statement that names it. Only C3-1c's unmerged file drops it, in favour of `uq_config_checkpoints_visible_name_lower`.

**Decision: C3-1c keeps `uq_config_checkpoints_name_lower` as it is.** The migration loses two statements (`DROP INDEX "uq_config_checkpoints_name_lower";` and `CREATE UNIQUE INDEX "uq_config_checkpoints_visible_name_lower" ... WHERE "hidden_at" IS NULL;`). The schema-rollback block loses its two matching lines. Nothing is added.

- **No duplicates ignoring case can exist on any database.** Every checkpoint row ever written, the seed included, was written under that full index: the R2 migration's seed insert (`:49`), `ensure-seed-version` (`config-repository.ts:105`) and every R2 save (`config-checkpoint-repository.ts:65`). So no preflight and no rename is needed. **The migration never builds an index, so it cannot fail on names.** A preflight would check for something the database has refused since R1.
- **Only scratch databases ever ran the draft file.** The draft file has never been merged, and a persistent database (the hosted preview, the demo copy, a Windows install) gets migrations only from `master`. A developer database or CI scratch database that applied the draft has a changed checksum for the edited file. It is reset, which loses test data only. *Assumption, for the coordinator to confirm:* nobody deployed the #1200 branch by hand to a persistent database.
- **Rejected: a new full index under a new name.** It would build an index the table already has. The rollback would have to rebuild the old one. And a database that ran the draft would need a preflight. Keeping the existing index is the smallest and the only certain change.
- **A small gain.** The hide and the restore now change no indexed column (the partial index's predicate named `hidden_at`). So they write no index entry and can be HOT updates.

**`ON CONFLICT DO NOTHING` with no target** (the R2 save and C3-2's `insertCheckpoint`) covers the full index unchanged. The R2 image-rollback test of C3-1c (`checkpoint-master-data-migration.test.ts:319`) stays as it is.

### 2. The problem code: one code, with a place

**Decision: the existing `CHECKPOINT_NAME_TAKEN` (409), with a new extension member `where: 'listed' | 'deleted'`.** This is the smallest change:

| `where` | `detail` (the server's sentence, shown under the name field as today) |
|---|---|
| `listed` | `A checkpoint with this name already exists. Names must be unique.` (unchanged, `lib/config/checkpoint.ts:18` on #1201) |
| `deleted` | `A checkpoint with this name is in Deleted checkpoints.` (the delivery lead's words, DL-959 (3)) |

Why not a separate code:

- The screen already shows the server's sentence under the name field for `CHECKPOINT_NAME_TAKEN` (`checkpoints-client.ts`, "a name ... taken arrives as a refusal with the server's sentence"). With the same code, the screen path, the field focus and the client stay as they are.
- A new code would add a constant in `errors.ts`, a client mapping, and rows in the route tests and the response scan, all for the same meaning: "this name is not available".
- `where` follows the pattern of `sameAs` on `CHECKPOINT_SAME_STATE` (#1201 `problem.ts`): one subclass, `CheckpointNameTakenError(where)`, and one `problemFromAppError` line.
- A consumer (a later link "Open Deleted checkpoints", an E2E case) branches on `where` and never on the sentence. That is the rule of architecture v0.78.

**How the save decides `where` (C3-2).** The in-JavaScript scan of the listed rows (`visible.some(...)`, #1201 `config-checkpoint-service.ts:161-163`) is replaced by one indexed query in the repository, `findNameHolder(name, tx)`: `SELECT hidden_at IS NOT NULL AS deleted FROM config_checkpoints WHERE lower(name) = lower($1)`. It returns `'listed'`, `'deleted'` or `null`, and it runs inside the save's `REPEATABLE READ` transaction at the same point as today's check (before the same-state check). It uses `lower()`, the index's own expression, so the check and the index can never disagree about what counts as the same name. That closes a gap: a JavaScript `toLowerCase` and PostgreSQL's `lower()` under the database collation can differ on non-ASCII letters. The listed rows are still read for the same-state check, as today. **The backstop** is the insert's `ON CONFLICT DO NOTHING` returning `null`. Under `REPEATABLE READ` it is not reached in practice (point 4), and it answers `where: 'listed'`, whose sentence is true in either place.

### 3. The restore guard and the restore service

**A restore can no longer meet a name clash.** A deleted row's name stays in the index the whole time, so no listed row can hold it in any letter case. So:

- **C3-1c group B2 (the guard's restore branch).** The guard function does not change: it never held name logic, and the index did that. **Its test changes:** "a restore whose name is now used by a listed checkpoint is refused by the name index (23505), and the row stays hidden (P-2)" (`checkpoint-hide-guard.test.ts:389-398`) cannot be set up any more, because its `db.checkpoint({ name: name.toUpperCase() })` is now refused. It is replaced by "a listed checkpoint cannot take a hidden checkpoint's name in any letter case (23505 on `uq_config_checkpoints_name_lower`), so a restore never meets a clash", in the name-rule group of point 8.
- **C3-8's restore service drops** (none of it is cut yet):
  - Addendum 2 point 4.2 step 3, the name check before the password, with its 409 `CHECKPOINT_NAME_TAKEN` and `takenBy`;
  - the mapping of a `23505` in the un-hide to that 409. A `23505` there can no longer happen, so it would be an integrity error (500-class) and is not mapped;
  - `nameInUse` in the Deleted list (point 4.1) and its query;
  - interleavings (g) and (h) of point 6;
  - the ux-spec state "Restore (name in use)" and the "Name in use" bin tag (DL-959 (3)).

  Restore keeps: the role, 404, the password, then one transaction with the `NOWAIT` lock (409 `CHECKPOINT_BUSY`), the audit entry, and the one-row un-hide.
- **Superseded in Addendum 2:** P-2, point 3's bullet "The name (P-2)", point 4.1's `nameInUse`, point 4.2 step 3, the `CHECKPOINT_NAME_TAKEN` row of the errors table (Restore column), and rows (g) and (h) of point 6. Also superseded: Decision 1 point 3, Option 3 row A, and Decision 2's "The name rule stays in the database" (it still does, with the full index).

### 4. Races and locks

The save runs in `REPEATABLE READ` (Addendum 2 point 2). Its order is: the name lookup (point 2), today's snapshot and the same-state check, `upsertMasterSnapshot` (`ROW EXCLUSIVE` on `master_snapshots`, held to commit), then the checkpoint insert.

| Pair | What happens | Test |
|---|---|---|
| **A save against a hide** of the checkpoint holding that name | A hide changes no indexed column, so it never frees or takes a name. The save is refused whichever commits first. Only `where` can differ: it is the place as of the save's snapshot (`listed` if the hide committed after the snapshot was taken). Both sentences are true | C3-2, inverted (point 8) |
| **A save against a purge** of the deleted checkpoint holding that name | The name is free only once the purge commits. The save's snapshot either predates that commit (the row is seen: 409 `where: 'deleted'`) or follows it (no row: the insert finds only a dead index entry and does not wait: 201). The save never inserts a name it has seen taken, so it never waits on the purge's row. So the purge's wait for `master_snapshots` (behind the save's `ROW EXCLUSIVE`) and the save's work cannot form a cycle. **The one cycle that was possible** needed the check and the index to disagree (point 2). Then the save's insert would wait on the purge's uncommitted delete while the purge waits on the save's lock. The SQL lookup removes that case. Even then, the purge's `lock_timeout` of 200 ms ends it first (409 `CHECKPOINT_BUSY`, nothing written), well before `deadlock_timeout` (1 s, the default, which nothing in the repository changes) | C3-9 adds interleaving **(l)**, in both orders: a purge held open, then a save of its name (409 `deleted`; after the purge commits, the same save again: 201); and a save whose snapshot follows the commit (201) |
| **Two saves** of one new name | Unchanged. The second's insert waits on the first's uncommitted row. When the first commits, `ON CONFLICT DO NOTHING` under `REPEATABLE READ` meets a row its snapshot cannot see, so it raises `40001`. The save's one retry then sees the row in its lookup: 409 `where: 'listed'` | #1201's "two saves racing for one name" stays |
| A restore against a save of its name | No longer a race: the name never leaves the index | (g) dropped |
| Two restores of rows with one name | Cannot exist | (h) dropped |
| A revert's automatic checkpoint against a deleted row that holds the automatic name | The clash counter (Addendum 1 point 3) now counts deleted names too, with no fixed cap (point 7a). That is the same mechanism. If that deleted row's purge is in flight, the revert's insert waits for it. The purge waits on the revert's `ROW EXCLUSIVE` and gives up at 200 ms (409 `CHECKPOINT_BUSY`), so the revert waits at most 0.2 s more, inside NFR-033's 5 s. Its insert then meets the live row and tries the next number | C3-3a, point 7a's two cases |

**The hide, the restore and the purge keep their lock order** (Addendum 2 point 6). The name rule adds no lock.

### 5. RISK-065: reduces, does not close

RISK-065 had two limbs. **Limb (b) closes.** "Once a hidden checkpoint's name has been reused, a schema rollback can never rebuild the full index" cannot happen any more: the index is never dropped, and no name can be reused while its row exists. **Limb (a) reduces.** During an image rollback to R1/R2 code, deleted checkpoints are still listed again and can be reverted to by version. But "two rows may show one name" is gone. An R1/R2 save of a deleted checkpoint's name is refused by the same index, with R2's sentence "already exists", which is true, because R2 lists that row. What remains is the window effects (deleted rows listed, configuration only saves, CR-03 audit kinds without a category) and the loss a schema rollback brings by design (every snapshot and every hide). **Proposed to master:** P 2, I 2, score 4 (was 6), owner and triggers unchanged, with "a later migration that narrows `uq_config_checkpoints_name_lower`" added to its triggers. Master decides.

The schema rollback is now always possible as far as names go. It is still not recommended (architecture 9.7.2). **Architecture 9.7.2 is updated (v0.84):** the "Why" no longer names the index swap; (ii) loses "two rows may show one name"; (iii)'s read-only query and its two outcomes are replaced by the statement that names never block the schema way back; the outline loses the index lines and gains the full `INSERT` grant (QLT-01).

### 6. The #1200 review, folded into the same rework (QLT-01 to QLT-03)

- **QLT-01 (Major), accepted as written.** The runtime role keeps table-wide `INSERT` through the default privileges (`deploy/db/create-roles.psql:58-59`). So it can insert a row that is already hidden, with any `hidden_at`, and no audit entry. That reopens through `INSERT` what Addendum 2 point 1 closed for `UPDATE`. **In C3-1c's migration:** `REVOKE INSERT ON "config_checkpoints" FROM "accucut_app";` then `GRANT INSERT ("name", "config_version_id", "created_by", "master_snapshot_id", "kind") ON "config_checkpoints" TO "accucut_app";`. The schema-rollback block gains `GRANT INSERT ON "config_checkpoints" TO "accucut_app";` (before the column drops; dropping a column drops its column grant). Every run-time insert names only those columns: R2's save and seed (`config-checkpoint-repository.ts:65`, `config-repository.ts:105`, the R2 migration's `:49`), C3-2's `insertCheckpoint`, and C3-3a's automatic checkpoint. So the image rollback keeps working. The grant also leaves out `id` and `created_at`, which no run-time insert names (they take their defaults), so the runtime role can no longer choose a checkpoint's saved time either. That closes the R2 residual the reviewer noted, at no extra cost. A test that inserts as the runtime role and names another column moves to the owner connection. **Tests:** over the runtime connection, `has_column_privilege(current_user, 'public.config_checkpoints', c, 'INSERT')` is false for `hidden_at` and `hidden_by`, and an insert naming either is `42501`; the R2 image-rollback test stays green. C3-6b adds the column grant to the `data-move.md` expected lines (`information_schema.role_column_grants`; the table-level row for `config_checkpoints` loses `I`).
- **QLT-02 (Major), accepted.** Interleaving (k) runs concurrently, with two runtime connections in both orders. P1 purges C1 and holds its transaction open, P2 purges C2 and is queued (`untilQueued`), then P1 commits and P2 commits. Both rows and the shared snapshot are gone. It also asserts `pg_locks.mode = 'ShareRowExclusiveLock'` for the purge while it holds the lock, so a `SHARE` mutant fails. The database half of (e) and (f) (a held `FOR UPDATE NOWAIT`, so the purge's row delete gives `55P03` within about 200 ms) is optional here and otherwise C3-9's.
- **QLT-03 (Major), accepted.** Three tests: (a) a hidden row re-stamped with no new entry, as the runtime role and as the owner, gives `23000` and an unchanged `hidden_by` (kills `OLD.hidden_at IS NULL`); (b) a hidden seed stored by the owner with its `config.checkpoint_deleted` entry gives `23000` on an owner `DELETE` and `P0002` from the purge (kills `created_by IS NOT NULL` in the delete guard and in the function); (c) `config_checkpoints_guard_delete` joins the pinned-`search_path` list.
- **QLT-04 to QLT-07 (Minor and Nit)** are the developer's, and are best fixed in the same pass for the reviewer's reason (one migration). **QLT-06** matters to the runbook: the schema-rollback block gets its own `BEGIN;`, `SET LOCAL lock_timeout = '5s';` and `COMMIT;`, and the test runs the block as written. **QLT-04's** note on the `users` lock (the two new foreign keys take `SHARE ROW EXCLUSIVE` on `users` while the file runs) is added to the header for the RISK-063 diagnostic. They are sized in point 9.

### 7. OP-959-1 / OQ-PM-41: a permanently deleted name is free again

**Decided by the product-manager: free (PRD 0.87, `f208d241`; OQ-PM-41, A-CR3-19, FR-142, rule (xi) item 4; closed unless the delivery lead reverses it).** This addendum is built on that rule. Technically it is the default: the purge removes the row, so the index frees the name when the purge commits (point 4), with no extra part. To keep it taken would have needed a record of the name that outlives the row (a table of purged names, its own guard and grant, a lookup in the save, and words for a name that no list shows), about 3 to 4 h and a moving part that serves no stated need. The audit trail keeps both checkpoints, told apart by identity and time (`config.checkpoint_deleted` keeps the name in its label), which is AC-CR3-29's "two different checkpoints that had the one name".

### 7a. AC-CR3-29: the automatic "Before revert" name never stops a revert

**The rule changes with DL-959.** Addendum 1 point 3's clash rule counted visible names only. A deleted checkpoint now holds its name too, so **the clash rule counts every checkpoint, listed or deleted**. That is the index's own rule, and the insert's `ON CONFLICT DO NOTHING` meets both. The common way to reach a clash is now a deleted automatic checkpoint: the Admin deletes the undo point of a revert, then reverts to the same target within the same minute. PRD AC-CR3-29's last sentence sets the test: with a deleted checkpoint holding the name the automatic checkpoint would get, the revert still saves its undo point (AC-CR3-11).

**The fixed cap of 20 tries is removed, because a cap is a refusal.** `auto-checkpoint-name.ts` on `feat/AQP-672-revert-name` refuses `attempt` above `AUTOMATIC_NAME_MAX_ATTEMPT = 20`, and the caller "fails as an integrity error and the revert rolls back". Under the new rule, 20 checkpoints (listed or deleted) holding the 20 names of one target and one minute would stop a revert for a name. That is unlikely, but AC-CR3-29 says "a revert is not stopped by a name". So:

- **The caller (C3-3a) tries ` (2)`, ` (3)` and so on until the insert stores a row.** Each try is one `INSERT ... ON CONFLICT DO NOTHING` in the revert's transaction: one index probe, no wait in practice. Reverts serialise on the master locks, so only a manual save of that exact text, or a purge of a deleted row holding it (point 4: at most 0.2 s), can meet a try.
- **The loop ends.** Each refused try is a distinct row that holds exactly that name, and the table holds a few hundred rows at most (NFR-011 volume with 100 checkpoints is the design figure). So the number of tries is at most the number of checkpoints holding that target's automatic names for that minute, plus one.
- **The namer's bound becomes a backstop, not a rule:** `AUTOMATIC_NAME_MAX_ATTEMPT = 1000`. Only a defect can reach it (for example, an insert that fails for another reason and is counted as a clash), and then it is a 500-class integrity error that rolls the revert back. The length arithmetic holds: ` (1000)` is 7 code points, so the target still gets 51 of the 100. The namer's unit tests change their range cases from 20 to 1000, and gain one at 1000.
- **Why not a name that cannot clash** (for example, the seconds, or a short ID)? The ux-expert's words and the delete warning (OQ-PM-36 A) read "the revert of dd/mm/yyyy hh:mm", and a counter is already drawn and tested. Removing the cap is the smaller change.
- **Test (C3-3a; AC-CR3-29's last sentence):** a deleted checkpoint holds the exact name the revert's automatic checkpoint would get. The revert commits, its undo point is named with ` (2)`, and the deleted one is unchanged. A second case, with listed **and** deleted rows holding the first three names, gives ` (4)`.

### 7b. PRD 6.7.16 row 5: the withdrawn release-notes lines are right

**Confirmed: line (3) stays withdrawn, and line (2) loses the clause "two checkpoints may show one name".** There is no case left:

- **The image rollback window (R-A).** The full index is never dropped, so the R1/R2 code saves under it. A save under a deleted checkpoint's name is refused with R2's sentence ("already exists"). That sentence is true and the Admin can act on it, because the R1/R2 list shows deleted checkpoints again (line (2)'s first clause, which stays).
- **The schema rollback.** It no longer touches the index (point 1), so names can never stop it.
- **R-B, a restore from a backup.** It replaces the whole database. A purged checkpoint comes back with the database as it was in that copy, including any later checkpoint of that name being absent (it was saved after the copy). So one name never has two rows. Line (4) stays as written.
- **The data move.** It copies a whole database, which already satisfies the index. `pg_restore` rebuilds it on the target.

**No new line is needed** for the name rule in the window. The product-manager may add, in plain words, "a name used by a deleted checkpoint stays taken while the previous version runs", but the list shows that checkpoint, so it is not needed to explain anything.

### 7c. The save's sentence and the link (ux-spec 0.87, `a3a46758`)

The ux-expert draws the refusal as `A checkpoint with this name is in Deleted checkpoints.`, with a full stop, and a link **Open Deleted checkpoints** in the same notice. That **is the server's `detail`, exactly, with the full stop** (point 2 is written with it). **The screen shows the link when `where` is `'deleted'`, and never by reading the sentence.** That link is the consumer that `where` exists for (architecture v0.78).

**Do tests compare the exact string?** Yes, today's practice is exact, and it stays so:

- the listed sentence is pinned once as a constant (`tests/unit/config/checkpoint-name.test.ts:51` on #1201), and compared exactly in the route test (`tests/unit/config-checkpoint-routes.test.ts:128`, the problem's `title`), the client test (`tests/unit/config/checkpoints-client.test.ts:79-80`) and the mocked E2E (`tests/e2e/checkpoints.spec.ts:47`, `:230`);
- **C3-2 adds the deleted sentence the same way:** pinned once beside the other (`CHECKPOINT_NAME_IN_DELETED_MESSAGE`), with the full stop, then compared exactly in the route, client and E2E tests, where those tests read the constant or its text;
- **the link is asserted by `where`**: the screen's unit test feeds `where: 'deleted'` with a different sentence and still expects the link, and `where: 'listed'` with the deleted sentence and expects none. That proves the screen does not branch on the words.

### 7d. The NFR-033 volume test in CI (C3-3a, `tests/integration/config/checkpoint-revert-volume.test.ts`)

**What was reported.** At 500 customers x 50 items, the 5 reverts give a p95 of 2.6 to 3.1 s when the file runs alone, and more than 5 s when 14 database test files run at once. The test asserts `p95 <= P95_LIMIT_MS` with `P95_LIMIT_MS = 5_000`, the NFR itself, in the pull-request path.

**Ruling: the NFR is judged alone, on the timing path that already exists. The pull-request path keeps the correctness and a regression catcher. The NFR's 5 s stays as written.** This is the repository's own pattern (`tests/integration/calc/recalculate.test.ts` and `tests/perf/calc-500-nodes.test.ts` for NFR-008; the NFR-044 delete test on #1202):

1. **`tests/perf/checkpoint-revert-volume.test.ts` (new) holds the NFR-033 verdict, p95 5 s or less, unchanged.** `vitest.perf.config.ts` runs `tests/perf/` with `fileParallelism: false` and nothing else, through `npm run test:perf`. It is run on demand: at C3-3's pull request (the result is recorded in the PR description), at the C3-6a review, and at the final full review before G8 (CLAUDE.md §9 (3)). A miss there is a finding against NFR-033, not a flaky test. The volume set-up moves there whole.
2. **The integration file keeps the round trip at the volume** (every cell and every default put back, the injected-failure checks it has). It **prints** the measure against the NFR, and holds a loose bound of **15 s** (three times the NFR). That bound catches a real regression (a row-by-row apply would be many times slower) and does not fail under 14 files at once. To cut its runtime, it may drop to 3 reverts.
3. **Not chosen:**
   - running the integration file alone inside the normal CI stage (a serial project or a lock). It would slow every pull request, and the shared runner still does not measure the portal's server;
   - a bound above 5 s presented as NFR-033. That would weaken the NFR.
4. **If the alone run is ever above 5 s**, the fix is in the apply (the set-based statements, ADR-022 Decision 3), not in the bound.

The alone figure of 2.6 to 3.1 s already meets NFR-033 with about 40 % margin. Addendum 1 point 1's preview budget (p95 2 s or less) follows the same split in C3-3b.

### 7e. The seed of the NFR-033 verdict (#1203 review QLT-03, accepted)

The reviewer is right. The draft volume test seeds only the customers, the items and the rates. So it never runs the material scan, the renames, the soft-delete or the treatments delete, and its hash cost is `TEST_HASH_COST`. **The verdict test (`tests/perf/checkpoint-revert-volume.test.ts`, test strategy 8.3) uses this seed.** It is inserted set-based as the owner in `beforeAll`, as the draft does. It is not made through the HTTP `seedMasters` of `tests/perf/load/seed-masters.ts`, which needs a running server and is the load check's.

1. **The NFR-011 master counts** (PRD NFR-011, `prd.md:315`):
   - 500 customers;
   - 50 Process Master items (the migration's 15 plus 35);
   - 25,000 customer rate rows;
   - 200 materials and 50 Treatment / Color entries, each besides the system and hidden rows;
   - the 2 exchange rates.

   The names and the invented values come from `tests/perf/load/plan.ts` (`customerName`, `processItemName`, `materialName`, `treatmentName`, `INVENTED_RATE`, `INVENTED_MATERIAL`, `INVENTED_EXCHANGE_RATES`), so the load check and this test share one source of the figures (ADR-014: every figure invented).
2. **Open estimates with 500-node parts.** There are 25 open estimates (a mix of Draft and Prepared), each with the `tree500` fixture (`tests/support/builders/tree500.ts`, through `addTree500Estimate` of `tests/support/export-perf-world.ts`), so 12,500 `estimate_nodes` rows. Each part names one of the 200 seeded materials, spread across them. **25 is an architect's planning assumption:** NFR-011 gives no estimate count, and 25 is NFR-010's concurrent users, one open estimate each. If the product-manager sets an estimate volume later, the seed follows it. Add 5 Approved and 5 Quoted estimates of the same shape. The revert never writes them, and the preview's `lockedBlocked` count reads them (C3-3b's budget, test strategy 8.3 (b)).
3. **What each run disturbs, after the baseline checkpoint**, so the revert does the whole of its work:
   - every customer's cell and every default (as the draft does);
   - **one material added after the checkpoint and named by no open estimate**, so the scan runs over every `estimate_nodes` row, finds nothing (the worst case) and the soft-delete runs;
   - one material deleted since the checkpoint (it is undeleted);
   - a two-name swap in the materials, in the treatments and in the Process Master (the two-phase rename);
   - one treatment added (it is deleted);
   - both exchange rates changed.
4. **The production password-hash cost**, with `createPasswordHasher()` from `@/server/auth/password-hasher` for the Admin's password and the step-up service, as #1202's NFR-044 test does. The clock covers the whole call, as now.
5. **5 runs or more**, with the C16 rules (test strategy 8.3). The integration file in the pull-request path may keep its lighter seed, because it is a regression bound and not the verdict. It still covers the removed-material scan in one smaller case, so the code path is tested on every pull request.

### 7f. The revert locks the materials it will remove (#1203 review QLT-01, Critical): the statement order

**The finding is right.** A part writer holds material M `FOR SHARE` (`lockMaterialForUse`). That takes `ROW SHARE` on `materials`, which does not conflict with the revert's `SHARE ROW EXCLUSIVE`. So the revert can count 0 open estimates for M while a part save naming M is uncommitted, and then soft-delete M after the save commits. That breaks refusal (a) and BR-053. The manual delete closed the same race with a row lock before its scan (`masters-service.ts:247-249`).

**The fix fits ADR-022's lock order, at one place only: after the master table locks and before the count.** The revert's transaction runs in **READ COMMITTED** (the service passes no isolation; DL-960 C14 pins it). Its statements, in this order:

1. `SELECT ... FROM config_checkpoints WHERE id = $1 AND hidden_at IS NULL FOR SHARE` (the visible target; Decision 3).
2. `LOCK TABLE process_items, materials, treatments, exchange_rates, customers, customer_rates IN SHARE ROW EXCLUSIVE MODE`, in that fixed order (`lockMasters`).
3. Under the locks, the reads of `readAndPlan`: the current version, the target version, today's masters (`readMasterSnapshot`), their hash and the base check (409 `REVERT_BASE_CHANGED`), then the target's stored snapshot. The set `removed` is computed from these: **every material the apply will soft-delete**, which is each material live today that is either absent from the target or deleted in it (the reviewer's "target-deleted live rows" included). The developer checks that `removedMaterialIds` returns both kinds.
4. **New, only when `removed` is not empty:** `SELECT id FROM materials WHERE id = ANY($removed::uuid[]) ORDER BY id FOR UPDATE`. This is a new repository method, `lockMaterialsForRemoval(removed, tx)` in `master-revert-repository.ts`. The rows are taken in **ascending ID order**, the order of every multi-material lock in the product (Unlock and Cancel approval take them `FOR SHARE` in ascending ID order, `estimate-repository.ts:142`, `deleted-masters.ts:13`).
5. `countOpenEstimatesByMaterial(removed, tx)`. It is a new statement, so under READ COMMITTED it takes a fresh snapshot after step 4's lock is granted, and it sees the part save that held M and has now committed. Nothing else needs re-reading: the masters cannot change under step 2's table locks.
6. `listHeldNames`, the plan, then `assertReady`. A refusal (422 `REVERT_REFUSED`) rolls back and releases every lock.
7. `readTransactionTime`; `upsertMasterSnapshot` (`ROW EXCLUSIVE` on `master_snapshots`, held to commit); the automatic checkpoint insert, looped (point 7a).
8. `insertVersionAfter`, if the configuration differs.
9. `applyMasterSnapshot`. Its soft-delete of M now meets M's row lock, which the revert itself holds.
10. The audit entries; then commit.

**The early read before the password** (`readAndPlan(..., undefined)`) takes no lock, as now. It is advisory, and step 5 decides.

**Why this order and no other.** Locking the rows **before** step 2 would invert the order of the manual material writers (table lock `SHARE ROW EXCLUSIVE`, then the row `FOR UPDATE`, `masters-service.ts:247`). A manual delete holding the table lock would wait for the revert's row while the revert waits for the table: a deadlock. After step 2, no material writer can hold or want the table lock, so the only rows the revert can wait on are those held `FOR SHARE` by estimate writers.

**No new deadlock, pair by pair.**

| Other transaction | What it holds and waits for | Cycle? |
|---|---|---|
| A part save (`saveInputs`) naming M | The estimate row `FOR UPDATE`, then **one** material `FOR SHARE` (`estimate-inputs.ts:178`: one material field per form). After that it writes only estimate tables and `audit_log` (a `KEY SHARE` on a `users` row). It never asks for a master table lock or a second material | **No.** The revert waits for its commit (milliseconds), then counts it. A save that starts after step 4 waits for the revert's commit, then `FOR SHARE ... AND deleted_at IS NULL` re-checks the updated row and finds M deleted: "Choose a material", as with a manual delete |
| Unlock and Cancel approval | The estimate and task rows, the customer `FOR SHARE`, then the materials `FOR SHARE` **in ascending ID order** | **No.** Both sides take materials in ascending ID order, so neither can hold a higher ID while waiting for a lower one. The revert holds no customer row lock |
| A manual material, treatment, rate or exchange-rate edit or delete, the customer import, another revert | They take their master table lock first | **No.** They wait at step 2's table locks before any row; the revert holds no row they hold |
| Calculate | No table lock, no material row lock (sizing R-C3-2) | No |
| The hide (C3-7) | `FOR NO KEY UPDATE NOWAIT` on a checkpoint row; no master lock | No. Against the revert's target it is 409 `CHECKPOINT_BUSY` at once, as now |
| The purge (C3-9) | A checkpoint row, then `SHARE ROW EXCLUSIVE` on `master_snapshots` with a 200 ms `lock_timeout`; no master lock, no material row | No. Step 4 comes before step 7's upsert, so it adds no time during which the revert holds `ROW EXCLUSIVE` on `master_snapshots` |
| A checkpoint save (C3-2) | Plain reads (its `REPEATABLE READ` snapshot), then `ROW EXCLUSIVE` on `master_snapshots`; no material row | No |

**The cost.** Step 4 waits at most for the part writers that hold a removed material when it runs. That is one short transaction each, while the revert holds the master table locks, so master saves wait that much longer (NFR-010). That is the same order as the revert's own hold, which NFR-033 bounds. When no material is removed, step 4 does not run.

**Tests (C3-3a, #1203; the reviewer's, with one addition):**

- **Part save first.** Hold a real `saveInputs` naming M (added after the checkpoint), uncommitted (`createHoldingRunner`, the pattern of `material-race.test.ts`). Start the revert and wait until it waits on the row (`untilALockWaits`). Commit the save. Expect 422 `REVERT_REFUSED` with M in `materialsInUse`, M still live, and the fingerprint unchanged.
- **Revert first (added).** Hold the revert after step 4 (a test hook in the transaction, or the holding runner). Start a part save naming M. It waits; the revert commits. The save is refused with "Choose a material" and M is deleted.
- **Ascending order (added).** An Unlock whose parts name M1 and M2, where the revert removes both, started in both orders. No `40P01` in either order.
- The test pins READ COMMITTED (DL-960 C14).

**Hours:** C3-3a +1 to 1.5 for point 7f and +1.5 to 2.5 for point 7e (sizing v6, "#1203 review").

### 8. Effect on the built stories: the exact code and tests to change

**Rule for the developers:** the migration and its tests are changed **once, on #1200** (`feat/AQP-669-cr03-snapshot-model`), then merged forward into #1201, #1202 and `feat/AQP-671-cr03-revert` (all four carry identical copies). They are not edited on each branch.

**C3-1c, PR #1200** (`prisma/migrations/20261223100000_checkpoint_master_data/migration.sql` and its tests):

- **Migration:**
  - delete section 3's two statements;
  - header point 3: the name rule is now the existing full index, OQ-PM-37 superseded by DL-959;
  - the ROLLBACK paragraph: delete "possible ONLY while no hidden name has been reused" and the reuse sentences;
  - the rollback block: delete the `DROP INDEX "uq_config_checkpoints_visible_name_lower";` and `CREATE UNIQUE INDEX "uq_config_checkpoints_name_lower" ...` lines, add `BEGIN;`, the `lock_timeout` line, `COMMIT;` and the full `INSERT` grant (QLT-06, QLT-01);
  - add the column `INSERT` grant (QLT-01);
  - correct the header comments (QLT-04).
- **`prisma/schema.prisma:106-107`:** the model comment names `uq_config_checkpoints_name_lower` over every row, and gets QLT-04's corrections. `npm run build` regenerates `src/generated/prisma`.
- **`tests/integration/config/checkpoint-hide-guard.test.ts`:**
  - the group "the name rule: a hidden name is free again (AC-C31-3, OQ-PM-37 A)" (`:450-481`) becomes "one name across listed and deleted (AC-C31-3, DL-959)":
    - the index is `uq_config_checkpoints_name_lower`, over `lower(name)`, with **no** `WHERE`;
    - a second row of the name in any letter case is refused (`23505`, that constraint), and **a hidden row keeps its name**: after a hide, an insert of the name in another case is still `23505`;
    - R2's `ON CONFLICT DO NOTHING` covers the full index (rename only);
  - the restore clash test (`:389-398`) is replaced as in point 3;
  - QLT-03 (a);
  - the column `INSERT` privilege tests (QLT-01).
- **`tests/integration/config/checkpoint-master-data-migration.test.ts`:**
  - `:46-51`: the header assertion matches the new rollback note (no "reused name"); "the release backup" stays for a purged checkpoint;
  - `:216-227`: the index and trigger lists (QLT-03 (c), QLT-07);
  - (b) `:352-396`: unchanged in what it asserts (the full index is still there after the rollback, under its old name). It now proves that the rollback never touches it, plus the restored table `INSERT` grant;
  - **(c) `:398-420`** ("after a hidden name is reused, the full unique index cannot be rebuilt") **is replaced** by "a hidden checkpoint's name cannot be reused, and the schema rollback succeeds with hidden rows and after a purged name is saved again". It succeeds, and the purged name's new row stays;
  - the block is run as written (QLT-06).
- **`tests/integration/config/checkpoint-purge.test.ts`:**
  - QLT-02's (k) and the lock-mode assertion;
  - QLT-03 (b);
  - QLT-05;
  - one case: **after a purge commits, the purged name can be inserted** (A-CR3-19).

**C3-2, PR #1201:**

- **`src/server/repositories/config-checkpoint-repository.ts`:**
  - add `findNameHolder` (point 2);
  - the `insertCheckpoint` comment (`:100-101`, "taken by another **visible** checkpoint ... a hide that commits first frees the name") becomes "taken by any checkpoint, listed or deleted";
  - `VISIBLE`'s file comment (`:17`) drops "the name check" from what it serves.
- **`src/server/services/config-checkpoint-service.ts:154-173`:**
  - `saveOnce` replaces `visible.some(...)` with `findNameHolder` and throws `CheckpointNameTakenError(where)`;
  - the backstop at `:173` throws it with `listed`;
  - the doc comment says "the name among every checkpoint".
- **Errors and problem:**
  - `src/lib/errors.ts`: `CheckpointNameTakenError` with `where`, beside `CheckpointSameStateError`;
  - `src/lib/config/checkpoint.ts`: `CHECKPOINT_NAME_IN_DELETED_MESSAGE = 'A checkpoint with this name is in Deleted checkpoints.'`;
  - `src/server/http/problem.ts`: the `where` extension member, key by key.
- **`src/lib/config/checkpoints-client.ts`:** the `saveCheckpoint` comment. No code change: the sentence is shown as sent.
- **`tests/support/fake-checkpoints.ts`:**
  - the name is unique across **all** rows, hidden ones included (`:8`, `:39`: `visible()` becomes `rows`);
  - add `findNameHolder`.
- **`tests/unit/config/checkpoint-save-list.test.ts`:**
  - `:117` "answers 409 CHECKPOINT_NAME_TAKEN before the same-state warning" gains the `deleted` case with its sentence and `where`;
  - **`:242-253` inverts**: a hidden row is still left out of the list, of Current and of the same-state warning, but **not** of the name check. A save of `'INVENTED TO HIDE'` is 409, `where: 'deleted'`, with the delivery lead's sentence, and nothing is written.
- **`tests/integration/config/checkpoints-save-list.test.ts`:**
  - `:217-221` **inverts**: "does not hold its name" becomes "holds its name: a save of it in any letter case is 409 `where: 'deleted'`, and no snapshot or checkpoint row is written";
  - **`:229-240` inverts**: "a hide that commits first frees the name" becomes "save versus hide: the name stays taken whichever commits first". The repository insert waiting on the uncommitted hide returns `null` (a conflict) after the hide commits, and the service answers 409;
  - the group title at `:228` becomes "a name is unique across listed and deleted rows under concurrency".
- **`tests/unit/http-problem.test.ts`:** the `where` member.
- **`tests/unit/config-checkpoint-routes.test.ts`:** the 409 body with `where`.
- **`tests/unit/config-checkpoints-screen.test.ts`:** the deleted sentence shown under the name field. **`tests/e2e/checkpoints.spec.ts`:** one mocked case at three widths.
- **`tests/security/scanner.test.ts`** (if it lists problem members): `where` holds no value.

**C3-7, PR #1202:**

- **`tests/integration/config/checkpoints-delete.test.ts:312-322` inverts.** "a name that was deleted can be used at once, and a visible name that differs only in capitals is refused (AC-CR3-24 (c))" becomes "a deleted checkpoint keeps its name: a save of it in any letter case is refused 409 `CHECKPOINT_NAME_TAKEN`, and one row holds the name". On #1202 the save is still R2's, so the `where` assertion lands when #1201 merges into it.
- `tests/support/fake-checkpoints.ts` on #1202 already treats names as unique across all rows (`:54`); no change.
- **No service, route or repository code changes.** The delete never touched the name.
- **The screen (not built):** the hide dialog's fourth line in ux-spec 0.86 (`The name "<name>" can be used again for a new checkpoint. If a new checkpoint takes it, you can restore this one only after that one is deleted.`) is untrue now. The ux-expert rewrites it before C3-7's screen is built.

**C3-3a and C3-3b** (`feat/AQP-671-cr03-revert`, `feat/AQP-672-revert-name`): `src/lib/config/auto-checkpoint-name.ts:12`'s comment ("held by a visible checkpoint") becomes "held by any checkpoint, listed or deleted". Under point 7a, `AUTOMATIC_NAME_MAX_ATTEMPT` becomes a backstop of 1000 (its comment and its range tests change), and C3-3a's caller loops until the insert stores a row. C3-3a adds the two integration cases of point 7a and splits the NFR-033 volume test as point 7d.

**C3-8 and C3-9 (not cut; DL-959 (2): the bin mock-up is approved, so they may be cut after this addendum):** C3-8 as point 3. C3-9 adds interleaving (l), the "purged name is free" case at the service, and the Delete permanently dialog's words on the name (ux-expert, point 7).

**C3-5 (the revert dialog):** no change. The revert dialog does not speak of names. The words that change belong to other stories' screens: the save's sentence is the server's (C3-2), the hide dialog is C3-7's, the bin's restore states are C3-8's, and the permanent delete dialog is C3-9's. **0 h.**

### 9. Hours (sizing note v6)

| Story | Delta | From |
|---|---|---|
| C3-1c | **+2.5 to 4.5** | The name rule 0.5 to 1 (two statements and their rollback lines, the comments, the name-rule tests, the restore test, rollback (c) and the purge case); QLT-01 0.5 to 1; QLT-02 0.5 to 1; QLT-03 0.5; QLT-04 to QLT-07 0.5 to 1 |
| C3-2 | **+2 to 2.5** | `findNameHolder`, the error with `where`, the problem member, the fake, two inverted and three extended tests (point 8), and the save notice's **Open Deleted checkpoints** link on `where` with its screen tests (point 7c) |
| C3-3a (with C3-3b's namer, one pull request) | **+1 to 1.5** | The comment, the loop without a cap and the namer's backstop with its tests (point 7a), two integration cases, and the NFR-033 test split into `tests/perf/` and a loose integration bound (point 7d) |
| C3-5 | 0 | Point 8 |
| C3-7 | **+0.5** | One inverted integration test, and the merge-forward of #1200 |
| C3-8 | **−1.5 to −2** | Point 3's drops: service and route −0.5 to −0.75, tests (g), (h) and the name cases −0.75 to −1, screen state and tag −0.25 to −0.5 |
| C3-9 | **+0.5 to 1** | Interleaving (l) and the purged-name case |
| C3-6a | **0 to −0.5** | The partial index and the restore clash leave the review |
| C3-6b | **0 to −0.5** | 9.7.2 is simpler, written here in outline |

**Total: +5 to 7 h** (the name rule, the link, the automatic name and the volume test split +3 to 3.5; the #1200 findings +2 to 3.5), so **93.5 to 136 h** with one developer per story, and **95 to 137.5 h** with the splits for three developers. **Three developers, end to end: 42 to 60.5 h (about 5.25 to 7.5 working days; v5 38.5 to 55.5).** **The critical path does not change its stories:** C3-1c → C3-2 → C3-8 → C3-9 → C3-6a, now 42 to 60.5 h. Developer 3's lane is half an hour shorter (41.5 to 60), and C3-1c → C3-3a → C3-6a is 39 to 58.5. Most of the increase is the #1200 findings on C3-1c, at the head of every path. C3-8's saving offsets most of C3-2's increase on the chain. Detail and the remaining hours from today's status are in `cr03-checkpoint-master-data-sizing.md` v6.

### 10. Issues for other roles

- **product-manager:** OQ-PM-41 / A-CR3-19 (free) is confirmed technically (point 7). PRD 6.7.16 row 5's withdrawals are confirmed (point 7b). AC-CR3-29's automatic-name sentence is met by point 7a. Nothing else is asked.
- **ux-expert:**
  - ux-spec 0.87 (`a3a46758`) has drawn the save refusals, the link, the hide dialog without the "name is free" line, and the bin without the name-in-use states. That matches this addendum; the link branches on `where` (point 7c);
  - optional: the Delete permanently dialog may now say the name becomes free (A-CR3-19 is decided).
- **master:** RISK-065 restated (point 5; proposed score 4). This addendum logged with DL-959. Whether QLT-01's fix counts toward DL-952 C1 as "closed in the database" for `INSERT` too.
- **developer (C3-1c, C3-2, C3-7 owners):** point 8, with the migration changed once on #1200 and merged forward.
- **scrum-master:** C3-8 and C3-9 cut to this addendum, with `critical-review`; C3-8's scope as point 3.

## Addendum 4 (2026-12-23): "Current" after a revert, the revert's audit grain, the Deleted checkpoints address, and small confirmations

**Status.** **Accepted** 2026-12-23 by master's view **DL-961** (CONDITIONAL GO, conditions C20 to C27; proposed at `67f0f9b8`). C20 is the architect's and is met in this edit. It changes no migration, route, error code, privilege, lock or lock order. It answers the CR-03 design batch: the C3-3a developer's "Current" finding, the C3-2, C3-3 and C3-4 developers' questions (the three open questions on AQP-673), the AQP-675 task T1 hours, the AQP-677 rollback wording, the Deleted checkpoints page address, and a note for master on Addendum 3 points 7e and 7f. It is an addendum and not a clarification under Addendum 3, because Addendum 3 is Accepted (DL-960) and point 1 below changes what a snapshot holds (point 6 explains why that matters).

**Code read** (only through `git show`): `origin/master` at `b325c05d` (`src/lib/config/master-snapshot.ts`, `master-snapshot-hash.ts`, merged in #1196; `src/lib/config/revert-audit.ts`, `src/server/services/revert-audit-entries.ts` and `tests/unit/audit-revert-entry.test.ts:149-154`, merged in #1198; `src/server/services/masters-service.ts:316-357`; `src/server/repositories/customer-repository.ts:12-30`); `origin/feat/AQP-670-cr03-save-list` at `4f6f5b99` (#1201: `src/server/repositories/master-snapshot-repository.ts`, the builder; `config-checkpoint-repository.ts:67-73`, `isCurrentCheckpoint`; `config-checkpoint-service.ts:156-188`; `src/lib/config/checkpoint.ts:23`); `origin/feat/AQP-671-cr03-revert` at `5b99bbb1` (#1203: `src/lib/config/revert-plan.ts`, `materialAction`, `planMaterials`, `refusalsOf`, `planMasterRevert`; `src/server/repositories/master-revert-repository.ts:86-93`, `listHeldNames`, and `:180-203`, the material steps of the apply; `tests/integration/config/master-revert-repository.test.ts:159`); `origin/feat/AQP-675-cr03-delete-hide` at `89d9fb29` (`src/lib/auth/step-up.ts`).

### 1. "Current" after a revert (the C3-3a developer's finding)

**The finding is right.** The builder reads soft-deleted materials into the snapshot with their `deletedAt` (`master-snapshot-repository.ts`, the materials read). A revert soft-deletes every live material the target does not hold live, with `deleted_at = now()` (`master-revert-repository.ts:200-202`). A material is never hard-deleted, so the row stays in every later snapshot, and the target, which lacks it, never has today's hash again. The same happens with no revert at all: save T, add a material, delete it. T is never Current again, and a new save is not warned, although it stores nothing the Admin can see or use differently.

**After a revert to T, three things can make the present differ from T.** Each is something a revert never removes:

- (a) a material that T does not hold live, now soft-deleted (by the revert or by hand);
- (b) a customer added after T, with its rates. Customers are never reverted (DL-531), and creating a customer writes one rate row per Process Master item (`customer-repository.ts`), so the snapshot holds them;
- (c) an exchange rate set after T, where T had it "not set". A rate is never unset (sizing step 5).

**Options.**

| Option | What | Verdict |
|---|---|---|
| **O1. The snapshot holds live materials only (chosen)** | The builder leaves soft-deleted materials out. The hash, the canonical form, the shape and `formatVersion` stay as merged | **Chosen.** It fixes (a) in one line of the builder, with no change to merged code. The content hash stays the hash of the stored content |
| O2. Hash a projection without deleted rows; the snapshot keeps them | `hashMasterSnapshot` drops deleted materials before hashing | Rejected. `content_hash` would no longer be the hash of the stored bytes. The de-duplication would merge states whose stored rows differ. The plan and the apply would also have to ignore deleted-row differences, or the preview would show "1 changed" on a row the list calls Current. It changes merged C3-1a code |
| O3. Current means "a revert to it would change nothing" (the plan's `nothing-to-revert`) | One target-relative predicate for the list, the warning and the preview | Rejected. It is relative to the target, so it cannot be one hash per state. The list would have to load and plan every candidate's snapshot on each read: up to about 1.6 MB each at the NFR-011 ceiling (Addendum 1 point 8), and most CR-03 checkpoints name the latest version. It is also wrong for (b). The same-state warning would tell the Admin that a state holding a new customer's rates is "already saved" as T, which talks them out of the only save that keeps those rates |
| O4. Ignore only the soft-deleted materials that the checkpoint lacks (as asked) | | Target-relative, so it has O3's problem for a hash. O1 gives the same answer for every target without one |

**Decision.**

1. **A master snapshot holds live materials only.** The builder's materials read becomes `WHERE NOT is_system AND NOT is_hidden AND deleted_at IS NULL`. This loses nothing:
   - a soft-deleted material is not master data the Admin sees or can choose;
   - nothing reads its values except a revert to a checkpoint that holds it live, and that checkpoint holds its own values;
   - no path but a revert brings a material back (checked: `origin/master` has no undelete of a material). Customers are different: a deleted customer keeps its rate rows and can come back through the customer import (CR-04). So **the snapshot keeps every customer's rates, deleted customers' included**, as built.
2. **Unchanged:** `hashMasterSnapshot`, `canonicalJson`, `MasterSnapshot` and `MASTER_SNAPSHOT_FORMAT_VERSION = 1`. `SnapshotMaterial.deletedAt` stays in the shape, and the builder now always writes `null`. A stored snapshot with a non-null `deletedAt` (only a scratch database can hold one, see below) is still read. The plan already treats such a row as "not live in the target" (`materialAction`), so a revert to it still does the right thing.
3. **`isCurrentCheckpoint` and the same-state check are unchanged in code.** Current is still "names the latest version, and holds master data whose hash equals today's" (Addendum 1 point 6), and the warning still uses the same function (point 7). With point 1, after a revert to T, today's hash equals T's **unless (b) or (c) holds**.
4. **The rule between Current and the preview.** If a row is Current, its preview answers `nothing-to-revert`. The converse does not hold. **Qualified by Addendum 6 (2026-12-25):** the first sentence does not hold on data damaged by a revert made before AQP-685, where a customer row lacks rate cells for items that exist today. When (b) or (c) holds, the row is not Current and its preview still answers `nothing-to-revert`. Both statements are true: the present holds rates that T does not, and a new save would keep them. This is PRD rule (v) as written ("Current when both the worksheet version and the master data match today's"). The words that must stay true in both cases are the ux-expert's (point 8).
5. **The revert's name check gains the deleted rows (C3-3a).** Today's snapshot no longer lists deleted materials, but they still hold their names in the unique index. So `refusalsOf`'s "staying" list would miss them, and a name clash with one would reach the apply as a `23505` (a 500) instead of refusal (b). **`listHeldNames(targetMaterialIds, tx)`** now also returns the names of soft-deleted materials whose ID the target does not hold: `WHERE is_system OR is_hidden OR (deleted_at IS NOT NULL AND NOT (id = ANY($ids::uuid[])))`. A deleted row that the target holds live is left out, because it comes back as itself. Example for the test: at T, M1 is live as "X". Later M1 is renamed "Y", a new M2 takes "X", and M2 is deleted. A revert to T is refused with `nameCollisions` naming "X".
6. **Counts and times.** An undelete is still counted `added` (point 2 (c)). When a revert, or its undo, soft-deletes a material again, the row gets the new time, not its first deletion time. No screen shows that time, and the audit trail keeps both entries.

**Safe for stored hashes.** `master_snapshots` exists only in C3-1c's unmerged migration (`20261223100000_checkpoint_master_data`, #1200), and no persistent database has run it (DL-960; the orchestrator confirmed). On a scratch or CI database, a stored row for a state that included deleted materials simply never matches again, and the next save stores the state afresh. No reset is needed, though a reset is harmless. Nothing is deployed.

**Effect on built code.**

| Where | Branch, PR | Change |
|---|---|---|
| C3-1a: `src/lib/config/master-snapshot.ts`, `master-snapshot-hash.ts` | `master` (#1196, merged) | **None.** The `deletedAt` member's comment may say "always null from the builder (ADR-022 Addendum 4)" the next time the file is touched; no pull request is needed for it |
| The builder, `src/server/repositories/master-snapshot-repository.ts` | `feat/AQP-670-cr03-save-list` (#1201), merged forward into `feat/AQP-671-cr03-revert` (#1203) | `AND deleted_at IS NULL` in the materials read; the header bullet "soft-deleted ones included with their `deleted_at`" becomes "live rows only (Addendum 4)". `tests/integration/config/master-snapshot-repository.test.ts`: the case that expects the deleted row with its time (`:150-157` on #1203) inverts (the row is absent), plus one new case: add a material, then delete it, and the hash equals the hash before the add |
| `isCurrentCheckpoint`, `saveOnce` (same-state check) | #1201 | **No code change.** One integration case: save T, add a material, delete it. T is Current in the list, and a save is 409 `CHECKPOINT_SAME_STATE` naming T |
| `revert-plan.ts` | #1203 | No logic change. The header's "A deleted one stays deleted" says the snapshot holds live materials only. One unit case for point 5 |
| `master-revert-repository.ts`, `listHeldNames` | #1203 | It takes the target's material IDs; the SQL of point 5 |
| Tests on #1203 | #1203 | `tests/integration/config/master-revert-repository.test.ts:159` reads `materials.deleted_at` from the table. In the snapshot the row is now absent, and `undefined` passes `not.toBeNull()`, so as written the test would pass for the wrong reason. **The developer's case:** a revert soft-deletes a material added after T, then T is Current in the list and a save is warned. Point 5's name case runs on real PostgreSQL |

### 2. The C3-2, C3-3 and C3-4 developers' questions (AQP-673 open questions 1 to 3)

**(a) The SCR-16 words for a revert that changes master data only (the ux-expert decides).** ux-spec 0.87 item 6 gives the counts sentence, but not the version words for this case. The dialog says `The configuration stays at version 9, and no new version is made.`, and the notice says `The configuration stays at version 9.` (SCR-21 for CR-03, "A revert that changes master data only" and item 4). **Recommendation:** `Version 9 stays (the fields and formulas did not change)`, followed by `. Master data restored (CR-03), as counts: ...` as built. The built `Version 9 (no new version made)` has the shape of the R2 form `Version 9 (from version 7)`, which a reader takes to mean "version 9 was made". The recommended words follow the notice's verb. **Effect:** one string in `describeKeptVersion` (`src/lib/config/revert-audit.ts`, on `master` from #1198) and its case in `tests/unit/config/revert-audit.test.ts`, in a follow-up pull request on AQP-673 once the ux-expert agrees.

**(b) Exchange-rate pair entries, against the counts (mine).** **There are two grains, on purpose.**

- **The counts** are the plan's `RevertMasterCounts`. They are what the dialog and the notice show, and Addendum 1 point 2 binds the entry's counts to the notice's. For exchange rates, `changed` is the number of currencies changed (0 to 2). For customer rates, it is the number of cells.
- **The `master.*` entries** are one per master record, the grain of the ordinary edit:
  - Process Master items, materials and treatments: one entry for each row added, changed or removed;
  - customers: one entry for each customer with at least one changed value on an item that exists both before and after (`changedRatesStates`). Cells that come or go with their item are covered by that item's own entry, as an ordinary item add or delete writes it (`masters-service.ts:316-357`: one entry for the item, none per customer);
  - exchange rates: **one `exchange_rate` entry for the pair** when `exchangeRates.changed > 0`, because the Exchange Rate Master's state is the pair (`audit-events.ts:403-408`).
- **So `changedRowTotal(counts)` is the notice's total, not the number of entries.** **Effect** (follow-up pull request on AQP-673, 0.5 to 0.75 h):
  - its comment (`revert-audit.ts:47`) and the header of `revert-audit-entries.ts:13` are corrected;
  - the unit case "writes as many entries as the counts say" (`tests/unit/audit-revert-entry.test.ts:152-154`) is replaced by one that counts records;
  - **the integration case in C3-3a's pull request asserts that the entry count equals** the Process Master items, materials and treatments touched, plus the customers with a changed value, plus 1 if any exchange rate changed.

**(c) A soft-deleted material brought back (mine): `added`. Confirmed.** It goes back into the list the Admin sees, which is the mirror of a soft-delete counted `removed`. Its entry is `master.created` with `before` null, on the same object ID, the mirror of the manual delete's `master.deleted` (`masters-service.ts:260`). Under point 1 the plan sees it the same way: absent from today's snapshot, live in the target. **No code change.**

### 3. AQP-675 task T1: the shared password-lock sentence

**Confirmed at 1.5 to 2.5 h (was 1 to 2 h; +0.5 h).**

- The constant and its words test are built (`89d9fb29`: `STEP_UP_SHARED_LOCK_SENTENCE` and `withSharedLockSentence` in `src/lib/auth/step-up.ts`).
- What is left is **five dialogs, not two**: SCR-18, SCR-20, Cancel approval, Remove price and the Admin hand-over. Each wraps the line it shows with `withSharedLockSentence` and gets one words test, about 0.2 to 0.3 h each. The hand-over dialog shows the server's `detail`, so it wraps that line at display; the server is not changed.
- One cross-action case: a lock begun on a field delete refuses a correct password on Cancel approval, with the same words. 0.25 to 0.5 h.
- No E2E spec asserts the locked words (checked over `tests/`). The server's message and the 429 body stay as they are.

Two small corrections for the scrum-master and the developer:

- the built names (`STEP_UP_SHARED_LOCK_SENTENCE`, `withSharedLockSentence`) stand over the story text's `STEP_UP_LOCK_SHARED_NOTE`;
- the constant's comment names the configuration and checkpoint password actions only. It leaves out Cancel approval, Remove price and the hand-over, which share the one `stepup` lock (Addendum 1 point 4), and T1 adds them.

**C3-7 moves from 13.5–18.5 h to 14–19 h.**

### 4. AQP-677: the rollback wording (R-C3-10)

**R-C3-10 stays closed (v6).** The full name index is never dropped, so no name can block a schema rollback. **The wording for the README rollback note (AC-C36b-2), confirmed:**

> The normal way back is the image rollback (R-A): the previous release's image or zip, with no change to the database. While the previous version runs, deleted checkpoints are listed again, a checkpoint saved then holds the fields and formulas only, and the new audit kinds show on SCR-16 without a category or detail words. Names never block a rollback: the name rule of the previous version is kept. A schema rollback is possible but is not recommended. It removes every stored master state and every delete (deleted checkpoints are listed again for good), and it is only for removing the CR-03 schema itself. The release backup (R-B) is the way back to the database exactly as it was before the release. It loses every change made after that backup, and it brings back any checkpoint deleted permanently since.

**One correction to AC-C36b-2:** "a rollback of the schema needs the release backup if later migrations changed data the old code cannot read" does not fit CR-03. Its migration changes no data that the R1/R2 code reads: it adds a table and columns, narrows the runtime role's `INSERT` and swaps triggers. The last two sentences above replace it. Architecture 9.7.2 already says the same and does not change. The sizing row R-C3-10 is restated to match (sizing v7).

### 5. The page address of Deleted checkpoints

**Confirmed: `/config/checkpoints/deleted`**, the constant `DELETED_CHECKPOINTS_PATH` (`src/lib/config/checkpoint.ts:23` on #1201).

- It sits under the SCR-21 page and mirrors the API collection `/api/v1/config/checkpoints/deleted` (Addendum 2 point 4).
- No dynamic page segment exists under `/config/checkpoints`, so nothing clashes.
- **C3-8 (AQP-678) adds:**
  - `src/app/(portal)/config/checkpoints/deleted/page.tsx`, whose first statement is `authorizePage('/config/checkpoints/deleted')`;
  - a page row in `route-manifest.ts` beside the SCR-21 row (`kind: 'page'`, `ADMIN_ONLY`, stage CR-03), so a Lead or an Engineer gets SCR-26 with 403 and a signed-out visitor is sent to sign-in;
  - **no `loading.tsx`** (QLT-72, `tests/security/loading-boundaries.test.ts`).
- The save notice's link and SCR-21's way in use the constant only.

### 6. For master: Addendum 3 points 7e and 7f were added after DL-960

DL-960 (`8016c3b3`) accepted Addendum 3 as it stood. Points 7e and 7f were added afterwards in `d19cca13`, for the #1203 review:

- **7e, the seed of the NFR-033 verdict** (#1203 QLT-03, Major). The NFR-011 master counts (500 customers, 50 items, 25,000 rate rows, 200 materials, 50 treatments, 2 exchange rates), 25 open `tree500` estimates plus 5 Approved and 5 Quoted, the disturbances that make the revert do all of its work, the production password-hash cost, and 5 runs or more. **It holds one architect's planning assumption:** 25 open estimates (NFR-011 gives no estimate count; 25 is NFR-010's users).
- **7f, the removal lock** (#1203 QLT-01, Critical). The revert takes `FOR UPDATE` on the materials it will remove, in ascending ID order, after the six master table locks and before its open-estimate count. The transaction is READ COMMITTED (DL-960 C14 pins it), and there are three interleaving tests. It adds row locks after the table locks and leaves DL-952 C3's order as it is.
- **Hours:** C3-3a +2.5 to 4 h (sizing v6, "#1203 review": 96 to 140 h).
- **Asked of master:** log both, as part of DL-960's acceptance or as a new entry, with the 25-estimate assumption. This addendum was also for master's view (done: DL-961 accepts it, and its (I) records points 7e and 7f as new).

### 7. Hours (sizing note v7)

| Story | Delta | From |
|---|---|---|
| C3-2 (#1201) | **+0.75 to 1.25** | The builder line, its two test cases, and the Current and same-state case (point 1) |
| C3-3a (#1203) | **+0.75 to 1.25** | `listHeldNames` with the target's IDs, the plan comment, the name case, the corrected `:159` assertion and the developer's case (point 1) |
| C3-4 follow-up (AQP-673) | **+0.75 to 1** | The SCR-16 words 0.25 (point 2 (a)); the comments and the entry-count tests 0.5 to 0.75 (point 2 (b)) |
| C3-7 (AQP-675) | **+0.5** | T1 (point 3) |
| C3-6b, C3-8 | 0 | Point 4 is a wording; point 5 is already C3-8's page |

**Total +2.75 to 4 h:** 96–140 h becomes **98.75–144 h** with one developer per story, and 100.25–145.5 h with the splits. Three developers, end to end: **42.75 to 63.75 h** (about 5.5 to 8 working days). The chains are lane B (C3-1c → C3-2 → C3-8 → C3-9 → C3-6a) at 42.75 to 61.75 h, and C3-1c → C3-3a → C3-6a at 42.25 to 63.75 h. **From today's status, lane B still binds:** about **23.25 to 33.5 h** remain (was 23 to 33.5), because C3-2's rework still runs beside C3-1c's. The C3-4 follow-up falls on no chain. Detail in `cr03-checkpoint-master-data-sizing.md` v7.

### 8. Issues for other roles

- **ux-expert:**
  - (1) SCR-16's words for a revert that changes master data only (point 2 (a)).
  - (2) The `nothing-to-revert` sentence for a checkpoint with master data, `This checkpoint is the same as the current state, so there is nothing to revert.`, is untrue when (b) or (c) holds (point 1, decision 4). Recommended: `A revert to this checkpoint would change nothing.`, with no second sentence: "its fields, formulas and master data are the same as they are now" is untrue in cases (b) and (c) too. Answered by ux-spec 0.88 item 3, which uses that one sentence.
  - (3) In "After a revert", `the target of the revert becomes Current in the list` holds unless a customer was added, or an exchange rate set, after the checkpoint was saved. The mock-up may stay as drawn; the spec qualifies the sentence.
- **product-owner and scrum-master:**
  - AQP-677 AC-C36b-2's sentence (point 4);
  - AQP-675 T1 at 1.5 to 2.5 h and the constant's name (point 3);
  - an AQP-673 follow-up pull request for point 2 (a) and (b);
  - AQP-678's page items (point 5).
- **developer:** point 1's table, on #1201 first, then merged forward into #1203; point 2 (b)'s integration case in C3-3a's pull request.
- **master:** point 6, and this addendum's view.
- **product-manager:** nothing is asked. PRD rule (v) stands as written. The PM may add, in plain words, that a deleted material is not part of the master data a checkpoint compares.

## Addendum 5 (2026-12-23): the revert reads once, under the locks (NFR-033), its own transaction budget, and a measurement recommendation for master

**Status.** **Accepted** 2026-12-23 by master's view **DL-962** (CONDITIONAL GO, conditions C28 to C34; proposed at `4a7f41f5`). C28 is the architect's and is met in this edit (point 1's residual, and the choice recorded in Consequences); C29 is the focused review's, C30 to C34 the developer's. Master's measurement ruling, DL-962 (5), is in test strategy 0.56 section 8.3, and point 4 below is kept as the recommendation master ruled on. Points 1 to 3 are design: point 1 changes Addendum 3 point 7f's statement order (the password check moves into the transaction, after the plan, and the early read goes); point 2 clarifies 7f step 3; point 3 gives the revert its own transaction budget. **Point 4 is a recommendation to master about how NFR-033 is measured. It changes no design and is kept apart on purpose.** No migration, route, error code, privilege, lock mode, lock order or isolation changes. NFR-033's 5 s, the 7e seed, the production hash cost and C16's reading rule are unchanged. Point 5 lists, for the record, the developer's cuts that need no addendum (being built now).

**Why.** PR #1203 (AQP-671, C3-3a) misses NFR-033 at head `3ca468ae`. The reading of record (C15, C16, C27) on the development PC (i7-10510U, 8 threads, 23.8 GB): 5,358, 5,549, 5,534, 5,465 and 6,068 ms, p95 6,068 ms, with the PC at about 34 % CPU before the run and 57 % during it from outside load. An earlier run, not of record, at about 25 % CPU read p95 4,602 ms; before the set-based customer-cell write (`ca08e1ad`) the reading was p95 10,217 ms. Separately, under moderate load the revert's transaction ran past the runner's 10 s default twice: in the 999-names-held case and in the pull-request path's volume file.

**Where the time goes** (the architect's reading of statement timing on one run at about 25 % CPU, rounded; no log is kept in the repository). The timer covers `revertToCheckpoint` only, called directly (no HTTP layer), including the password check at production cost and excluding the test's own reads before and after. Of about 4 to 4.6 s:

| Part | About | Code |
|---|---|---|
| The early read and plan, before the password, no lock: today's masters (25,000 rate rows), their hash, the target's stored snapshot, the open-estimate count, the held names, the plan | 0.7 to 1.2 s | `config-checkpoint-service.ts:373` into `:220-243` |
| The password check (one argon2id at production cost, about 0.26 s on this PC, test strategy 8.2) and the opening statements of the transaction | about 0.3 s | `:376`, `:281-283` |
| **The same read, plan and count again**, under the locks (7f steps 3 to 6) | 0.65 to 1.2 s | `:284` |
| The undo checkpoint, the version, the apply up to the cell write | 0.65 to 0.9 s | `:290-293` |
| The 25,000-cell `UPDATE` (the physical cost of 25,000 row versions with three indexes) | 0.6 to 1.2 s | `master-revert-repository.ts:144-147` |
| The rest of the apply, the audit entry, `COMMIT` | 0.3 to 0.4 s | `:148-229`, `:295` |

The early read exists so that a refusal costs no password attempt (rule (iv), Addendum 1 point 5; the service header `:61-65`). It duplicates 7f steps 3 to 6 in full, and those decide anyway (7f, "It is advisory, and step 5 decides"). It is a third to a half of the revert.

**Code read** (through `git show`, `feat/AQP-671-cr03-revert` at `3ca468ae`): `src/server/services/config-checkpoint-service.ts:61-73, 220-245, 267-277, 279-313, 367-386`; `src/server/services/step-up-service.ts:41-45, 71-111`; `src/server/services/auth-service.ts:42-45`; `src/server/repositories/transaction.ts:37-77, 92-119`; `src/server/repositories/prisma-client.ts:41-49`; `src/server/repositories/config-checkpoint-repository.ts:245-279`; `src/server/repositories/master-snapshot-repository.ts:73-128`; `src/server/repositories/master-revert-repository.ts:133-168, 247-273`; `tests/perf/checkpoint-revert-volume.test.ts:207-227`.

### 1. One read, under the locks; the password check after the plan (replaces 7f's order and its "early read" paragraph)

**Decision.** `revertToCheckpoint` drops the early `readAndPlan(checkpoint, request, undefined)` (`:373`) and the pre-transaction `findVisibleTarget` (`:369`; step 1 below gives the same 404). After the role check (`assertMayEditConfiguration`, `:368`, unchanged) it opens the revert's one transaction at once. Inside it, **`verifyStepUp(caller, request.password)` runs after `assertReady` and before anything is written**, called **without `tx`**, so it uses its own pooled connection as it does today and its throttle writes (`login_throttles`) commit on their own whatever the revert does. **7f's statement list becomes:**

1. `SELECT ... FROM config_checkpoints WHERE id = $1 AND hidden_at IS NULL FOR SHARE` (`lockVisibleTarget`). None: 404 `CHECKPOINT_NOT_FOUND`.
2. `LOCK TABLE process_items, materials, treatments, exchange_rates, customers, customer_rates IN SHARE ROW EXCLUSIVE MODE` (`lockMasters`), unchanged.
3. Under the locks: the current version, the target version, today's masters (`readMasterSnapshot(tx)`), their hash and the base check (409 `REVERT_BASE_CHANGED`), then the target's stored snapshot (see point 2). `removed` is computed from these, unchanged.
4. `lockMaterialsForRemoval(removed, tx)`, only when `removed` is not empty, ascending ID, unchanged.
5. `countOpenEstimatesByMaterial(removed, tx)`, unchanged (a fresh statement snapshot under READ COMMITTED, C14).
6. `listHeldNames`, the plan, `assertReady`: 409 `NOTHING_TO_REVERT`, 422 `REVERT_REFUSED`. Rolled back, no password asked.
7. **New place: `verifyStepUp`**, on its own connection: 422 `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED` throws, the revert rolls back and every lock is released; the failed attempt stays counted.
8. to 11. Unchanged from 7f steps 7 to 10: `readTransactionTime`, `upsertMasterSnapshot`, the automatic checkpoint; `insertVersionAfter`; `applyMasterSnapshot`; the audit entries; commit.

7f's paragraph "**The early read before the password** ... takes no lock, as now. It is advisory, and step 5 decides" (`:780`) is **withdrawn**: there is no early read. The service header (`config-checkpoint-service.ts:61-69`) is rewritten to this order by the developer.

**What the Admin sees is unchanged, in the same order:** 401 or 403 (the route, then the role), 404, 409 `REVERT_BASE_CHANGED`, 409 `NOTHING_TO_REVERT`, 422 `REVERT_REFUSED`, then 422 `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED`, then the result. A refusal still costs no password attempt (rule (iv)), and a wrong password still writes nothing of the revert. The only difference is in a race, and it is better: a base that moves between the early read and the locked read used to be found after the password attempt was spent; now it is found before the password is asked. The password still reaches `verifyStepUp` and nowhere else, and nothing Restricted is answered or logged. Today's code already reads the masters before the password (the early read), so what is read before the password is unchanged.

**The extra lock hold.** The password check (one argon2id at `ARGON2_COST` plus about four short statements; about 0.3 s on the development PC) now runs while the six table locks are held. At the 25 % load the hold goes from about 3 to 3.3 s to about 3.3 to 3.6 s per successful revert, while the whole call gets shorter by the early read (point 5's figures). A master save, a material edit or the customer import that arrives during a revert queues that much longer, as it already queues for the rest of the revert. During step 7 a revert holds two pooled connections (its transaction's and the check's) of the `app` pool's 10. A revert is Admin-only and two reverts serialise on the first table lock, so at most one revert is in step 7 at a time; if the pool were exhausted, the check would wait up to the pool's 5 s and then fail as busy, rolling the revert back.

**What the locks cost without the password (corrected by DL-962 (2), C28).** The Proposed text said a wrong password costs "at most five such holds per Admin per block". **That is wrong**, and it is withdrawn. Under this order every request that passes step 1 takes the six `SHARE ROW EXCLUSIVE` table locks and runs steps 2 to 6 before any password is checked:

- each 409 `REVERT_BASE_CHANGED` (a stale `baseVersion` or `baseMasterState` in the body is enough), each 409 `NOTHING_TO_REVERT` and each 422 `REVERT_REFUSED`, with no password and no limit;
- each wrong password (422 `STEP_UP_FAILED`), up to the throttle's 5;
- once the step-up is blocked, **every** 429 `STEP_UP_LOCKED` (test (b) below), with no limit.

So **an Admin session without the password can hold the master tables for about 1 to 1.5 s per request (steps 2 to 6 at the NFR-011 volume), as often as it sends one.** Concurrent requests serialise at step 2, and each waiting request holds a pooled connection: the `app` pool has 10, and past that any request in the portal waits up to 5 s for a connection and fails busy. Before point 1, the early read answered all of these with no lock and no transaction. This is availability, not integrity: nothing is written, nothing Restricted is answered, and the throttle still counts every wrong password.

**C28's choice: (B), the residual is recorded as accepted** (ADR-022 Consequences, "Negative, accepted"), and no step-up check is added before the locks. Why not (A), a read-only check of the step-up block before step 1:

1. **It would not bound the residual.** It closes only the 429 path. The password-less 409 and 422 paths stay open whatever is added, and a stale `baseMasterState` reaches step 3 for any target, so the hold an Admin session can cause, and the pool use of concurrent requests, are unchanged.
2. **It changes what a blocked Admin sees.** A blocked Admin would get 429 before 404, 409 or 422, where today the target's own answer comes first. That needs the ux-expert to confirm SCR-16's sentences, and it adds a third method to the step-up service, which is critical code, for no material gain.
3. **The same session can already do as much without any password.** An Admin session can take a master table's `SHARE ROW EXCLUSIVE` lock with every master save, and hold `process_items` in that mode for up to 30 s with the customer import's confirm (`IMPORT_TRANSACTION_BUDGET`; `customer-import-repository.ts:217`), which blocks every rate writer and every revert for as long. The step-up protects the revert's writes, and those stay behind the password. It was never a guard on the master locks.

The focused review (C29) weighs this residual explicitly. If it rules the residual too wide, the narrowest fix that keeps the order is a single-flight guard: a second revert request that arrives while one is in steps 2 to 7 waits outside the transaction and holds no pooled connection. That needs no change to the refusal order. It is not proposed now.

**No new deadlock.** The check reads `users` (the Admin's own credentials, a plain `SELECT`) and writes `login_throttles`. The revert's transaction takes no lock on `login_throttles` and only `KEY SHARE` on the Admin's `users` row (the audit entry's foreign key, step 10, after the check has finished), which a plain read does not conflict with. The check waits for nothing the revert holds, so the revert cannot wait for itself. 7f's pair table is otherwise unchanged.

**Options not chosen.**

| Option | Why not |
|---|---|
| Keep the early read and run argon2id beside it, recording the attempt only once the plan is known | It saves only the password time (about 0.25 s), and it needs `StepUpService` split into a check and a record, a wider change to critical code than point 1 |
| The password first, then one read | A refused or nothing-to-revert target would cost a password attempt: it breaks rule (iv) |
| Take the password out of the timer | It changes 7e point 4 ("the clock covers the whole call") and C16's method, and NFR-033 is the time the Admin waits. It saves nothing in use |

**Tests (C3-3a, #1203; DL-962 C30 adds (d) to (g): a 429 inside the transaction rolls back and releases every lock; a `StepUpFailed`, `StepUpLocked` or 401 raised inside the transaction reaches the route as itself, never mapped to `REVERT_BASE_CHANGED`; a right password followed by a forced failure later leaves the throttle cleared and nothing of the revert written; an order spy shows `verifyStepUp` called without `tx` and after `assertReady`).** The existing ones keep their meaning and are updated where they spy on the call order: a refused or nothing-to-revert target leaves the throttle untouched; a wrong password leaves every master, version and checkpoint row unchanged. New: (a) a wrong password inside the transaction leaves the failure counted and the locks released (a master save started right after it commits without waiting); (b) the sixth try is 429 and rolls back the same way; (c) a base changed before the revert's step 3 is 409 with the throttle untouched. 7f's three interleaving tests and the reviewer's addition stay as they are, green on real PostgreSQL. **Review:** the step-up is critical code under CLAUDE.md section 9 (2), so the change has a focused security-and-quality review before merge.

### 2. Clarification of 7f step 3: the target's stored snapshot

A `master_snapshots` row is immutable (no `UPDATE`, `DELETE` or `TRUNCATE` for any role; only the purge removes an unreferenced row, C6), and once step 1 holds the target checkpoint `FOR SHARE`, the row it names stays referenced until the revert ends. So **step 3 may use the target's snapshot read earlier in the same request, when the `master_snapshot_id` that step 1 returns is the one it was read for, and reads it again otherwise.** No guarantee changes. With point 1 accepted there is no earlier read and step 3 reads the snapshot once; the clarification covers the order of Addendum 3 as it stands until point 1 is built (the developer's cut A2).

### 3. The revert's own transaction budget

**Decision.** A constant beside `IMPORT_TRANSACTION_BUDGET` in `src/server/repositories/transaction.ts`, passed by the revert's `transactions.run(..., { isolation: 'read-committed', budget: REVERT_TRANSACTION_BUDGET })` (`config-checkpoint-service.ts:380`) and by nothing else:

| Field | Value | Why |
|---|---|---|
| `maxWaitMilliseconds` | 5,000 | As every call (the runner's default) |
| `timeoutMilliseconds` | **20,000** | See below |
| `statementTimeoutMilliseconds` | 10,000 | The pool's own value (`prisma-client.ts:47`). The longest statement of the revert is about 1.2 s. Nothing needs more |

**Why 20 s.**

- The revert's transaction takes about 3 to 3.3 s at the 25 % load and about 4 to 4.5 s at the reading's load. In the pull-request path, with 14 database files at once, it ran past 10 s. The 10 s default (`transaction.ts:75-77`, ruling R4) was set for short transactions; the revert at the NFR-011 volume is a legitimately long one, as the import's confirm is.
- 20 s is four times NFR-033's whole call. It covers the parallel pull-request path, whose whole-call regression bound is 15 s (8.3 (c)); a 15 s transaction budget would leave that path no margin.
- It stays under `idleInTransactionTimeoutMillis` (30 s) and under `CUSTOMER_IMPORT_CHANGE_MARGIN_MS` (30 s, `transaction.ts:60-65`). The revert writes `customer_rates` and not `customers.updated_at`, so that margin does not strictly bind it, but staying under it keeps the rule "no customer-data writer outlives the margin" simple.
- 30 s would double the worst lock hold below for no measured need.
- This is a product limit sized from the server's numbers, not a test timeout widened to pass under load (DL-057). It goes in with the name fix (point 5, A1) and not instead of it.

**The worst-case lock hold.** A revert can now hold its six table locks (`SHARE ROW EXCLUSIVE`) for up to 20 s before the runner rolls it back, against up to 10 s today. Normally it holds them for about 3 to 4.5 s. A master writer queued behind it keeps its own 10 s budget, so if a revert ever ran past 10 s that writer fails with `DatabaseBusyError` ("busy, try again") rather than waiting; it does not hang. The purge still yields within its 200 ms `lock_timeout` (C6), and a checkpoint save takes no master table lock. Accepted for a rare Admin-only action. This is the sizing note's R-C3-2 (concurrency with master edits), whose mitigation now has a stated ceiling. No register risk is raised or rescored.

**The 999-names-held case** is not a budget question. Each held name costs one round trip in today's loop (`:270-273`), so 999 held names are about 1,000 statements in the transaction. The developer's cut A1 (point 5) finds the first free name in one lookup. After A1 that case costs two or three statements more than a normal revert.

### 4. For master: how NFR-033 is measured (a recommendation, no design change)

**The finding.** A reading on the shared development PC is not a sound verdict on the customer's server:

- Load alone moved the same code family's p95 from 4,602 ms (about 25 % CPU) to 6,068 ms (57 %), a 32 % swing, larger than the 21 % gap to the bound.
- At 5 runs the nearest-rank p95 is the maximum, so one noisy run decides (6,068 ms against 5,358 to 5,549 ms for the other four).
- The PC is a 15 W laptop processor running PostgreSQL in a container on Windows. It is neither the Windows Server of ADR-015 nor the hosted target of ADR-021.
- Test strategy section 10 (DL-057) already says "CI is the reference run. A timeout seen only on a loaded local machine is fixed under this rule and holds no gate". C15 makes a local reading a merge hold, so the two pull against each other.

**Recommended to master** (each keeps the 5 s, the 7e seed, the production hash cost and C16's first-reading rule):

1. **The judged reading of NFR-033 is taken on the production host before G8**, or on a staging VM of the same size and processor class, with the record naming which. Test strategy 8.2 already does this for NFR-010's own-password line. The NFR is about the customer's server.
2. **The merge-hold readings (C15, C17) are taken on a fixed reference machine:** a manually started CI job (PostgreSQL 17 service, `npm run test:perf` on this file alone), outside the required checks, with the runner's size and processor recorded. It removes desktop load; it is not the customer's server either, which is why item 1 still judges.
3. **If the development PC stays the merge-hold machine, a stated load ceiling**, written as C16's non-timing cause before the run: the reading counts only if the PC's average CPU over the 60 s before the run is at most 15 %, sampled again during the run and recorded beside the durations. A run above the ceiling is not of record, and the reason is written before the re-run.
4. **Prospectively, by master's ruling: `RUNS` 20**, with the nearest-rank p95 (the 19th value) judged and the median reported. C16 already allows "5 or more", but test strategy 8.3 forbids changing the number of runs as the fix for a miss. So this applies from a head after the fixes, set before that head's first sample, and never re-reads the `3ca468ae` miss.
5. **Run hygiene, outside the timer:** `VACUUM (ANALYZE) customer_rates` after each run's disturbance, so run n does not carry about 50,000 more dead rows than run 1. A production table under autovacuum would not.

**Ruled by DL-962 (5)** (test strategy 0.56, 8.3): item 1 is taken for G8 (the production host or a staging VM of its class, DL-962-Q1); item 2 is not taken now, because a manually started CI job is a new tooling enabler that CLAUDE.md section 9 (4) freezes (DL-962-Q2 is the delivery lead's); item 3 is taken, with a per-run outside-load ceiling as well as the pre-run one; items 4 and 5 are taken from the next head of #1203. **The architect's recommendation was:** 1 as the verdict, 2 for the merge holds, 3 only as the fallback, and 4 and 5 from the next head. If master rules, the architect writes it into test strategy 8.3 (and C16's text) in a follow-up edit; nothing in 8.3 changes with this addendum.

### 5. For the record: the cuts that need no addendum (the developer, C3-3a, being built)

| Cut | What | Expected saving (25 % load) |
|---|---|---|
| A1 | The automatic name: try attempt 1 as now; on a conflict, one statement asks which of the candidates 2 to 1000 (the pure namer's) are held, with the unique index's own `lower(name)`; insert the first free one; `ON CONFLICT DO NOTHING` still decides, and a lost race repeats the lookup from that attempt. Point 7a's "the first free name" and DL-959 hold | 0 s in the verdict test; several seconds in the 999-held case |
| A2 | Point 2's reuse of the stored snapshot (until point 1 is built) | 0.08 to 0.15 s |
| A3 | The hash computed once per snapshot object, inside `master-snapshot-hash.ts`; the upsert reuses it and stores the canonical text. "The function computes it itself" (Addendum 2 point 3) stays true | 0.05 to 0.12 s |
| A4 | The 25,000 cells sent once, not three times: the update and insert of `customer-rates-write` in one statement, or the three rate statements reading the cells from the stored `master_snapshots` row the request already validated. The step names and `afterStep` stay | 0.05 to 0.25 s |
| A5 (if measured worth it) | The builder's customer rates aggregated in SQL (`json_agg`, ordered by customer ID) in place of 25,000 rows. Shape, sort and hash text unchanged, **proven by a test that compares the old reader and the new on the 7e seed**, because every stored checkpoint's Current depends on the hash | 0.15 to 0.35 s with two reads; half with point 1 |

**Expected result** (estimates, at the reading's load of about 57 % CPU): tier A alone, p95 about 5.0 to 5.7 s, which is not a reliable pass on that PC; with point 1, p95 about 3.6 to 4.8 s. Held in reserve, each needing its own addendum: the open-estimate count reading only the material fields (shared with the delete guard, BR-053), and dropping `idx_customer_rates_customer_id`, which the unique (customer, item) index covers (a migration under ADR-025).

### 6. Hours

C3-3a: point 1, about +2 to 3 h (the service order, the header, three tests, the order spies) plus the focused review; point 3, +0.5 h. Tier A is already in the developer's hands. The sizing note is not re-issued for this addendum; v7's totals gain +2.5 to 3.5 h on the C3-1c → C3-3a → C3-6a chain if master accepts point 1.

### 7. Issues for other roles

- **master:** done, DL-962 (the view and the measurement ruling). A new head after the fixes takes a new first reading under C16 in any case.
- **developer (#1203):** point 1 after master's view; point 3 and tier A now.
- **Reviewers:** the focused security-and-quality review of point 1 (CLAUDE.md section 9 (2), the step-up; DL-962 C29), which assesses the residual in point 1 explicitly.
- **ux-expert:** nothing. C28 took (B), so the refusal order the Admin sees is unchanged and SCR-16 is not touched.
- **scrum-master:** AQP-671's scope gains point 1 and its tests.

## Addendum 6 (2026-12-25): "Current implies nothing to revert" does not hold on data damaged before AQP-685

**Status.** Recorded by the solution-architect, from finding QLT-06 (Info) of the focused review of PR #1218, AQP-685: https://github.com/sankumar76/Accucut-Quotation/pull/1218#pullrequestreview-6503274255. It changes no decision, migration, route, error code, privilege, lock or screen. It qualifies one sentence: Addendum 4 point 1, decision 4, "If a row is Current, its preview answers `nothing-to-revert`". The review calls that sentence "DL-961 C22". In the decision log, C22 is the name check (`listHeldNames`), and the sentence is decision 4 of Addendum 4 point 1, which DL-961 accepted. For master to note; no view is asked.

**Code read** (only through `git show`): `origin/feat/AQP-685-revert-default-rates` at `ed6d69db`, the PR #1218 head, not merged when this was written: `src/lib/config/revert-plan.ts` (`customersToDefault`) and `src/components/features/config/checkpoints-table.tsx` (`RowAction`). Also `master` at `45167604`.

1. **What AQP-685 changes.** A revert now reads every customer row inside its transaction, under the master locks (`listCustomerIds`). It gives the default rates to every customer row that the target checkpoint does not hold (`customersToDefault(customerIds, target)`). Before the fix it gave them only to the customers that today's snapshot holds. A customer row with no rate cells is in no snapshot, so that rule missed it.
2. **The damaged state.** The state is a customer row with no cells for Process Master items that exist today. No writer makes it now: creating a customer, the import and adding a Process Master item each write one cell for every item, and AQP-685 fixes the revert. It can exist only as damage left by a revert made before AQP-685 had merged. For example: the Process Master was empty, a customer was created with no cells, and a revert brought items back without giving that customer their defaults.
3. **Why decision 4 fails there.** The snapshot lists customers by their rate rows, so the damaged customer is not in it. The master hash can therefore equal the target's, and the row can be Current: the latest version, and the same master hash. Yet the plan sees cells the customer lacks and answers `ready`, not `nothing-to-revert`. **The revert that is then available repairs the damage:** the customer gets one cell for each item, at its default, counted as `added` and written to the history as the review checked. This is the right outcome, and it is accepted.
4. **What the Admin sees.** The screen still hides Revert on the row that the server marks Current (`RowAction`: `row.current ? null : <RevertButton ...>`). So on damaged data this repairing revert is not offered on the Current row. It is reached by a revert to **any other checkpoint that holds master data**, because each such revert also gives the defaults to every customer row it does not hold. Or it is reached by a direct API call, with the password, by the Admin only. A revert to a configuration-only checkpoint leaves master data alone and does not repair it. Nothing is changed on the screen: the damage is rare, it can only predate the fix, and a "Current" row with a Revert would contradict the truth rule (point 8 of Addendum 4).
5. **The rule, restated.** On data that keeps the invariant "one cell per customer per Process Master item", a Current row's preview answers `nothing-to-revert`, and the converse still does not hold (cases (b) and (c) of Addendum 4 point 1). On a database where a revert ran before AQP-685, a Current row may have a `ready` preview, which repairs the damage.

**Consequences.** No code change is asked. The developer's AQP-685 tests (the preview equals the result, on PostgreSQL) stand. Two things are left for the QA restore rehearsal or the final review, not for this ADR: whether any persistent database ran a revert between #1203 and AQP-685, and so could hold the damaged state; and the narrow race QLT-02 of the same review (an empty Process Master, a customer created between the preview and the confirm), which is tracked with #1217.

**As built (2026-12-25, architecture 0.91).** AQP-685 is merged to `master` as `4717eecc` (#1218). Its tree is the same as the head `ed6d69db` read above, so points 1 to 5 hold as built. The first open point is answered: no persistent database ran a CR-03 revert of master data before AQP-685 (DL-972). QLT-02, QLT-03 and QLT-04 of #1218 stay in #1217 for the hardening window. The final review re-checks AQP-685 and #1217 (DL-967 C-676-2). What changed, why the customer list is read inside the transaction, and the NFR-033 reading are in architecture section 4.5, "As built: AQP-685".
