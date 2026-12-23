# CR-03 "Checkpoints include master data": technical sizing

| Field | Value |
|---|---|
| Author | solution-architect |
| Date | 2026-12-01; **v2 2026-12-23**: the checkpoint delete (DL-949, FR-141) is designed and sized, the delivery lead's four delete answers (all A) are applied, and the order against AQP-667 (ADR-025) is set; **v3 2026-12-23**: ADR-022 Addendum 1 (the ux-expert's SCR-21 assumptions A1 to A7) adds the revert preview read and the server's same-state check, +7 to 11 h; **v4 2026-12-23**: ADR-022 Addendum 2 adds the delivery lead's Deleted checkpoints (Restore, Delete permanently), closes DL-952 C1 in the database, gives the seed its install-time snapshot and drops SCR-21's "What it holds" column, +21 to 29.5 h; **v5 2026-12-23**: DL-957 (Addendum 2 Accepted, C6 to C8) and DL-958 (Q-del-5 = A: the seed stays configuration only, way (b) dropped, C3-1 −1 to −1.5 h); C6's interleaving and C7's writer tests, +1 to 1.5 h; C8's critical paths checked and restated; a plan for up to four developers (C3-1 and C3-3 split, C3-4 and C3-7 started against agreed shapes) and the shared files they meet in (section 4, "v5"); **v6 2026-12-23**: DL-959 (one name across listed and deleted checkpoints; ADR-022 Addendum 3, **Accepted by DL-960**): C3-1c keeps the existing full name index, the restore name clash is dropped, and the #1200 review findings QLT-01 to QLT-03 are folded in, +5 to 7 h (with PRD 0.87's automatic-name rule and the NFR-033 test split), so 93.5 to 136 h; three developers 42 to 60.5 h, with the same critical path (section 4, "v6"); **v7 2026-12-23**: ADR-022 Addendum 4 (Accepted by DL-961): a snapshot holds live materials only, so "Current" holds again after a revert that soft-deletes a material; the revert's audit grain; the T1 password-lock hours; +2.75 to 4 h, so 98.75 to 144 h; three developers 42.75 to 63.75 h (section 4, "v7") |
| Status | Proposed. The design is recorded in **ADR-022** (Accepted 2026-12-23, DL-952), its **Addendum 1** (v3), its **Addendum 2** (v4; Accepted by DL-957, v5) and its **Addendum 3** (v6; DL-959; **Accepted by DL-960**, CONDITIONAL GO, C13 to C19) and its **Addendum 4** (v7; **Accepted by DL-961**, CONDITIONAL GO, C20 to C27). Where this note and ADR-022 differ, ADR-022 wins |
| Decision it sizes | Delivery lead, 2026-12-02: a checkpoint saves and restores the worksheet set-up **and** the master data. Estimates, their history, approvals and audit trail are not reverted. Built after G8, before or alongside H1 |
| Code read | `origin/master` at `be8d37f1`. All `file:line` references below are to that commit. v2 re-read the checkpoint migration, service, repository, step-up service and audit events at records-u `025684ec` (ADR-022, "Code read") |
| Not covered | The FR wording. The product-manager writes it in parallel |

## 1. How it works today

- **What a checkpoint stores.** It stores a name, a `config_version_id`, `created_by` and `created_at`, and nothing else (`prisma/migrations/20261120120000_config_checkpoints/migration.sql:10-18`). The table is immutable (`:36-45`). It holds no snapshot. The configuration (fields, sections and formulas) lives in `config_versions.snapshot` (JSONB) (`20261103080000_config_versions/migration.sql:10-18`), and that table is immutable too (`:28-50`).
- **How a version is made.** A new version is written only by `insertVersionAfter`. It inserts `baseNumber + 1` only while `baseNumber` is still the highest number (`src/server/repositories/config-repository.ts:112-123`). Four callers use it: a formula save (`services/config-edit-service.ts:270`), a field insert and a field delete (`services/config-structure-service.ts:209`, `:247`), and a revert (`services/config-checkpoint-service.ts:149`). **No master write calls it.** A change to a process rate writes the master row and its audit entry, and nothing else (`services/masters-service.ts:316-357`).
- **Why the delivery lead saw "same version, all Current, no Revert".** Saving a checkpoint writes no version. It names the latest version at the moment of the insert (`config-checkpoint-repository.ts:59-70`; the service comment is at `config-checkpoint-service.ts:22-23` and the code at `:116-125`). So every checkpoint saved without a field or formula change in between names the same version. The table shows the "Current" badge, and no Revert button, on every row whose `versionNumber === currentNumber` (`components/features/config/checkpoints-table.tsx:56-58`). The server would refuse that revert anyway with 409 `NOTHING_TO_REVERT`, because it deep-compares the two snapshots (`lib/config/revert.ts:54`, `config-checkpoint-service.ts:140`). Master changes are invisible to all of this.
- **How estimates use masters.** A Calculate reads the masters **live**: the customer's rates, the materials and the exchange rates (`services/calculation-masters.ts:74-117`). It freezes what it read in `calculations.master_snapshot`. That record is immutable, guarded by a REVOKE and by triggers (`20261114120000_calculations/migration.sql:21-33, 90-111`). An approval points at that calculation (`services/approval-service.ts:165-178`). **So approved and quoted figures never read a master again.** A draft keeps its current calculation until its next Calculate. The "Rates changed" count is already shown to the Lead for figures that are not approved (`services/estimate-review-service.ts:34`, `services/rate-changes.ts`).

## 2. What CR-03 needs (proposed design)

**Data model. One new migration**, wrapped in `BEGIN;`/`COMMIT;` as the DEF-163 rule requires (`tests/unit/migration-transactions.test.ts`), **with `SET LOCAL lock_timeout = '5s';` as its second statement (ADR-025 Decision 1; v2)**. The applied migrations are frozen by SHA-256 (31 today, 33 once AQP-667 merges), so `20261120120000` is **not** edited.
- A new table `master_snapshots`: `id`, `content_hash` (SHA-256, UNIQUE), `snapshot` (JSONB, CHECK that it is an object), `created_by`, `created_at`. The table is immutable, with the usual `REVOKE UPDATE, DELETE, TRUNCATE` and `forbid_immutable_change` triggers. Class **Restricted**.
- `config_checkpoints` gets two new columns: `master_snapshot_id` (nullable FK, no cascade) and `kind` (`MANUAL`, or `AUTO_BEFORE_REVERT`, the automatic checkpoint described below). `ADD COLUMN` is DDL, so the row triggers do not fire. Existing checkpoints get NULL, which means "configuration only". They cannot be backfilled, because nobody knows what the masters held then.
- **What the snapshot holds:** `process_items` (id, name, unit, default value); `customer_rates` grouped by customer; `materials` (all values and `deleted_at`, but not the hidden or system rows); `treatments` (not the system rows); `exchange_rates`. **It leaves out customer identity and contact data.** That data is Confidential personal data, an immutable table could never erase it, and estimates refer to customers by FK (see OQ-CR03-1).
- **Size.** This is assumed, not measured: there is no real data in the repository. With 200 customers × 15 rates, 300 materials and 50 treatments, one snapshot is about 0.2 to 0.35 MB of JSON before PostgreSQL's TOAST compression. Identical states are stored once, because of the hash. 100 distinct states come to about 10 to 35 MB, which is negligible on the 100 GB disk.

**"Versioning" of master data uses a content hash, not a new counter.** The service builds the snapshot in one `REPEATABLE READ` read: rows sorted by ID, decimals kept as the text the database stores. It writes canonical JSON and takes its SHA-256.
- A checkpoint is **Current** when its configuration version is the latest **and** its master hash equals the hash of the masters now. The server computes this and returns `current: boolean`, so the table stops comparing version numbers.
- **Rejected alternative 1: master change bumps the configuration version.** This would break NFR-026 (`calculations.config_version_id`) and the "In use by N estimates" count.
- **Rejected alternative 2: a revision counter kept by triggers on 5 master tables.** It touches every master write path and adds a hot single-row lock. The hash needs no change to any master write.

**The revert is one transaction.** It is now keyed by **checkpoint ID**, at `POST /config/checkpoints/{id}/revert`. Today's version-ID route is replaced. Undo becomes a revert to the automatic checkpoint (see step 5).
1. **Checks before the password.** These keep today's order (`config-checkpoint-service.ts:127-145`):
   - The role, then 404 if the checkpoint does not exist.
   - The base configuration version and the base master hash. If either moved: 409.
   - Nothing differs: 409 `NOTHING_TO_REVERT`.
   - The new 422 refusals, each listing the rows by name only:
     - (a) A material added after the checkpoint is used by an open estimate. This is the same rule as a manual delete (`masters-service.ts:258`; "open" is Draft or Prepared, `repositories/estimate-use.ts:9`).
     - (b) A restored name collides with a row that is not in the snapshot. The unique `lower(name)` indexes cover soft-deleted rows too (`20261108100000_materials/migration.sql:39`).
2. **The password.** `verifyStepUp` runs on its own throttle key, unchanged (`:145`).
3. **Locks.** The transaction takes `LOCK TABLE … IN SHARE ROW EXCLUSIVE MODE` on every master table, in the fixed order `process_items`, `materials`, `treatments`, `exchange_rates`, `customers`, `customer_rates`. This is the mode the master writers already use (`master-repository.ts:121`, `material-repository.ts:290`, `treatment-repository.ts:151`, `exchange-rate-repository.ts:132`). It then re-reads the masters and their hash. If the hash differs from the base: 409. A deadlock (`40P01`) is reported as the same 409.
4. **Configuration.** If the checkpoint's configuration differs from the current one, `insertVersionAfter` stores a copy, exactly as it does today.
5. **Masters.** The transaction first inserts the current state as an `AUTO_BEFORE_REVERT` checkpoint, which is the undo point. It then applies the target with set-based SQL (`jsonb_to_recordset`, not row by row):
   - **Process items.** Items that are not in the snapshot lose their customer rates and are deleted. Items in the snapshot are upserted **with their original IDs**, because formulas hold `{{rate:<id>}}`.
   - **Names.** Renames go in two phases (first a temporary name, then the final one). A unique index cannot be deferred, so a direct swap of two names would fail.
   - **Customer rates.** Customers in the snapshot get their stored values back. A customer added after the checkpoint keeps its current values, and gets the restored default for any item that comes back.
   - **Materials.** A material added after the checkpoint is **soft**-deleted. A material deleted since the checkpoint is undeleted. Hard deletes are impossible here: the runtime role has no DELETE on `materials` (`20261108100000_materials/migration.sql:53`).
   - **Treatments.** Rows that are not in the snapshot are deleted, which is safe because an estimate keeps a treatment's words. System rows are left alone.
   - **Exchange rates.** The values are upserted. A rate that the checkpoint had "not set" is **kept**, not unset: the role has no DELETE (`20261110040000_exchange_rates/migration.sql:33`), and an unset rate breaks Calculate.
6. **Audit.** All in the same transaction (see "Audit" below).

**Effect on open drafts.** A revert writes no estimate and no calculation, and triggers **no recalculation**. A draft or prepared estimate keeps its figures until its next Calculate, which then reads the restored masters. In the meantime, the Lead's existing "Rates changed" notice shows the difference. Automatic recalculation is rejected. It would silently change prepared estimates and write thousands of calculation rows.

**Effect on approved and quoted estimates: confirmed untouched.** Their approval points at an immutable calculation that holds its own master snapshot (section 1). There is one side effect. If the revert soft-deletes a material that an approved estimate uses, a later Unlock of that estimate is refused with `MATERIAL_DELETED` (`services/deleted-masters.ts:17-29`). A manual delete of that material does the same today (OQ-CR03-3).

**Audit.** The `config.reverted` entry gains, in `after`, the counts per master (added, changed, removed) and `masters: true|false`. It holds no values. The transaction also writes one `master.*` entry per changed master row through `recordMany` (ADR-018), using the existing `MASTER_SHAPES` (`services/audit-events.ts:391-432`). A customer's entry holds only the rates that changed, as Reset to defaults does. Saving a checkpoint still writes no entry.

**Step-up.** No change: it is the same `verifyStepUp` call, after every check that can fail and before any write.

**DL-527 (4): how this design settles master's points.**
- **(a) §9 (2) critical.** CR-03 brings all four controls:
  - the password on restore (FR-080 widened, same `verifyStepUp`);
  - an audit entry that names every master list changed;
  - an undo (the automatic checkpoint);
  - one combined security-and-quality review before the merge, sized on its own line in section 4 (C3-6a).
- **(b) No recalculation, confirmed by code read.**
  - A revert writes no `estimates`, `calculations` or `approvals` row (the service comment is at `config-checkpoint-service.ts:32-33`, and CR-03 keeps that rule).
  - Calculations are immutable (`calculations` migration `:90-111`), and an approval points at one (`approval-service.ts:165-178`).
  - A draft takes the restored rates at its next Calculate (`calculation-masters.ts:74-117`). The "Rates changed" notice shows where it shows today (`estimate-review-service.ts:34`).
  - So a restore behaves exactly like an ordinary master edit.
- **(c) What "version" means.** The configuration version still moves only on field or formula changes and reverts. "Current" is judged on the pair (configuration version, master hash). So in the delivery lead's case (only data changed), the next checkpoint **differs from the last one and the older one gets a Revert**. Whether to show a separate master "version" label is the PM's and the ux-expert's wording. Technically the label would be the snapshot's identity, not a counter.
- **(d) NFR-002, the guard by name.**
  - `master_snapshots` is class Restricted.
  - The new repository and the snapshot builder are added to the blocked list of `tests/security/engineer-import-rule.test.ts` (ADR-008), where `config-checkpoint-service.ts` already is (`:18`).
  - Every method calls `assertMayEditConfiguration` again before it reads (`:19-20`), and the route-manifest rows are Admin only.
  - No answer, notice or audit entry carries a value.
- **(e) Revert's own check (AC-5).** Today, `planRevert` refuses a target whose formulas read a rate that today's Process master lacks (`revert.ts:55-58`, with the rates read at `config-checkpoint-service.ts:137`).
  - **A checkpoint with masters:** the check runs against the **snapshot's** process items, not today's. Because the rates come back with the formulas, it can only fail on a corrupt snapshot. It stays as a backstop, and that refusal is then a 500-class integrity error, not a 422 to the Admin.
  - **An old configuration-only checkpoint:** the check is unchanged (422 against today's master).
- **(f) An existing checkpoint restores no master data.** There is no migration back-fill and no rule that guesses at past data. `master_snapshot_id` stays NULL, the revert is configuration only exactly as today, and the dialog and the row say "Configuration only: master data is not changed".
- **(g)** DL-528's notice is replaced under CR-03 (see section 5).
- **(h) Order against H1.** Either order works technically. **Recommendation: merge CR-03 before the H1 data-move rehearsal**, so the rehearsal's manifest already includes `master_snapshots`. If CR-03 runs alongside H1, re-run the rehearsal after CR-03 merges (R-C3-5). The release plan decides.

**The delete, a hide (v2; DL-949, FR-141; full design in ADR-022 Decisions 1 to 4).** The delivery lead answered all four delete questions **A** (OQ-PM-35 to OQ-PM-38, 23 Dec): the current checkpoint and an automatic one may be deleted, each with a warning; a hidden name is free again; "Original configuration" can never be deleted.
- **Storage: two columns on `config_checkpoints`, not a separate table.** `hidden_at` and `hidden_by` go in C3-1's one migration. The runtime role gets a column `UPDATE` grant on those two only. The row trigger is split: `DELETE` stays forbidden by `forbid_immutable_change`, and a new `BEFORE UPDATE` guard allows one change only. That change is a one-way hide of a row that is not the seed, with every other column pinned (`to_jsonb(NEW) - hidden = to_jsonb(OLD) - hidden`). `master_snapshots` is never touched. A separate hide table was rejected because a partial index cannot express "unique among visible" across two tables (ADR-022 option 2B).
- ~~**Name rule (OQ-PM-37 A):** `uq_config_checkpoints_name_lower` becomes `... ON (lower(name)) WHERE hidden_at IS NULL`. Under B it would have stayed as it is.~~ **v6 (DL-959):** the name is unique across listed and deleted checkpoints, so `uq_config_checkpoints_name_lower` stays as it is (ADR-022 Addendum 3).
- **Route:** `DELETE /api/v1/config/checkpoints/{id}` with `{password}`. The order is the role, then 404 (unknown or hidden), then 409 `CHECKPOINT_PROTECTED` (the seed, `created_by IS NULL`), then the password on the shared `stepup` key. One transaction follows: `FOR NO KEY UPDATE NOWAIT` (409 `CHECKPOINT_BUSY` while a revert to it, or another delete, is in flight), the one-row `UPDATE`, and `config.checkpoint_hidden` (kind "Checkpoint delete", no values). The answer is 204.
- **Revert gains one statement:** its transaction first takes `FOR SHARE` on its visible checkpoint, so it cannot revert to a row that was hidden after its checks.
- **Every Admin-facing read filters `hidden_at IS NULL`** (the list, "Current", the repeated-save warning, revert).

**Deleted checkpoints (v4; ADR-022 Addendum 2).** A Deleted checkpoints list (`GET /api/v1/config/checkpoints/deleted`), **Restore** (`POST .../deleted/{id}/restore`) and **Delete permanently** (`DELETE .../deleted/{id}`), both with the password on the shared `stepup` key and one audit entry each (`config.checkpoint_restored`, `config.checkpoint_deleted`; name, kind and dates only).
- **Restore** goes through the existing column grant: the guard allows the reverse transition for one row, paired with its audit entry. ~~A name taken by a listed checkpoint is refused (409 `CHECKPOINT_NAME_TAKEN`); nothing renames it.~~ **v6:** a restore can no longer meet a name clash (DL-959).
- **Delete permanently** goes through one `SECURITY DEFINER` function, `purge_hidden_checkpoint(uuid)`, the pattern of `prune_heartbeat_runs`. The runtime role gets `EXECUTE` and no `DELETE`. A row guard allows a `DELETE` only of a deleted, non-seed checkpoint that already has its `config.checkpoint_deleted` entry. The snapshot goes too when no checkpoint, listed or deleted, still holds it, under a `SHARE ROW EXCLUSIVE` lock on `master_snapshots` that orders it against every save and revert that reuses a snapshot.
- **DL-952 C1 is closed in the database:** one row per statement (statement triggers), `hidden_at = now()`, and every hide and restore paired with its audit entry (counts in `audit_log`). The service writes the entry before the `UPDATE`.
- **"Configuration only" on live (Addendum 2 point 8, v5):** the seed is always one such row (Q-del-5 A, DL-958: it stays configuration only, and a revert to it leaves master data alone). Any other such row is absent on live only while live is first created by a release holding CR-03, no image rollback to pre-CR-03 code happens there, and no later data move brings pre-CR-03 rows in. So the server path stays (it is R2's), the column stays nullable, and SCR-21 drops the "What it holds" column: the case shows only as one note in the revert dialog.

## 3. Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-C3-1 | **A partial or corrupt revert.** This is a critical story under §9 (2) | One transaction. Every write is set-based in one connection. A failure injected after each step must leave every master byte-identical (integration test on real PostgreSQL). The automatic "before revert" checkpoint gives an undo. One combined security-and-quality review before merge. A backup before the deploy |
| R-C3-2 | Concurrency with master edits, Calculate or a second revert | The fixed table-lock order of the existing writers, the base hash re-checked under the locks, and `40P01` reported as 409. Calculate takes no table lock, and its row `FOR SHARE` (unlock or cancel) only makes the revert wait |
| R-C3-3 | A revert breaks a draft (a material it uses is gone) | Refusal 1(a) before the password, the same rule as a manual delete |
| R-C3-4 | Snapshot size | Stored once per state (hash) and about 0.3 MB each (section 2). Check it again with the customer's real row counts at go-live. **v3:** at NFR-011's ceiling (500 customers x 50 items, 25,000 rate rows) one snapshot is about 1.2 to 1.6 MB of JSON before compression, and about 0.4 to 0.5 MB at 500 x 15, both above DL-949 (2)'s ~0.35 MB line; the go-live count still decides (ADR-022 Addendum 1 point 8) |
| R-C3-5 | **H1 interplay** | `data-move.md` already checks "every table in `public`" (`:58`, `:74`), so the new table needs no change to the method, only one more line in the manifest. The migration is plain PostgreSQL 17 and runs on both targets. **Merge CR-03 before the H1 move rehearsal, or re-run the rehearsal after it** |
| R-C3-6 | **Rate confidentiality (NFR-002)** and a public repository | The new repository and the snapshot builder go on the blocked list of `tests/security/engineer-import-rule.test.ts`. Only the Admin's routes answer, and their answers and notices carry names and counts, never values. Tests use placeholder figures only, and the migration seeds no rate (ADR-014). The snapshot is never logged |
| R-C3-7 | Personal data in an immutable table | Customer contact data is not snapshotted (OQ-CR03-1) |
| R-C3-8 | Old checkpoints have no master data | Labelled "Configuration only", and they revert the configuration as they do today |
| R-C3-9 (v2) | **The hide's trigger exception weakens the checkpoint table's immutability** (a guard bug could let a name, version or snapshot link change) | The guard pins every column but the two hide columns through a `jsonb` comparison, so a later column is pinned too. Only a column grant is given. Migration tests run as the runtime role and as the owner, one refusal per column, plus un-hide, re-hide, seed hide, `DELETE` and `TRUNCATE`. C3-1 is in the combined review (C3-6a) |
| R-C3-10 (v2; **closed in v6**: the full index is never dropped, DL-959) | ~~**A reused name makes a schema rollback impossible** (the full unique index cannot be rebuilt)~~ | ~~An image rollback needs no schema change and stays the normal way back. In the R1/R2 code, hidden rows are listed again until the roll-forward, and the release notes say so. After a reuse, the schema way back is the release backup. Proven on an invented copy in C3-1 (ADR-022 Decision 1 point 8)~~ **v7 (ADR-022 Addendum 4 point 4, the AQP-677 wording):** names never block a rollback. The image rollback (R-A) stays the normal way back, with the window effects of architecture 9.7.2 (ii). A schema rollback is possible but not recommended: it removes every stored master state and every delete, and it is only for removing the CR-03 schema itself. The release backup (R-B) restores the database as it was before the release, loses every later change, and brings back any checkpoint deleted permanently since |
| R-C3-11 (v2) | **CR-03's migration deployed before AQP-667's pre-flight exists** (RISK-063) | The file carries the `lock_timeout` line from its first commit. AQP-667 is planned to merge first. If C3-1 is ready first, it does not wait, and its first preview deploy follows RISK-063's interim rule (DL-951 C2) |

**Open questions: none left (v2).** The architect's OQ-CR03-1 to OQ-CR03-5 were answered on 2 Dec as recommended (DL-530, DL-531; PRD OQ-PM-21, 26, 27, 28, 29). The delete questions OQ-PM-35 to OQ-PM-38 were answered **A** on 23 Dec (relayed by the coordinator; the decision-log row is master's). PRD AC-CR3-24 is to be rewritten to those answers (product-manager).

## 4. Sizing (8 h per developer-day, test-first; the tests are inside each story)

**v2 (23 Dec): the delete is one new story, C3-7, plus small additions folded into C3-1, C3-2, C3-3, C3-6a and C3-6b.** The 1 Dec hours are shown in brackets where a row changed.

| Story | Scope | Tests | Migration | Hours |
|---|---|---|---|---|
| C3-1 Snapshot model | `master_snapshots`, the `config_checkpoints` columns, triggers and grants. Snapshot builder (REPEATABLE READ), canonical JSON and hash as a pure function in `lib`, de-duplication. **v2:** the `lock_timeout` line; `hidden_at`, `hidden_by` and their CHECK and FK; the column grant; the trigger split and the guard function; the partial unique name index; the rollback note | Migration test (BEGIN/COMMIT and `lock_timeout` rules, immutability, grants). Unit tests of the canonical hash (key order, decimal text). Integration: the snapshot equals the tables. **v2:** the guard as the runtime role and the owner (one hide accepted; every pinned column, un-hide, re-hide, seed hide, `DELETE` and `TRUNCATE` refused); `has_column_privilege` on exactly two columns; a hidden name reused, and a visible duplicate refused; image and schema rollback on an invented copy | **Yes, the only one** | **14–20** (v3 9.5–13.5). **v4:** the statement triggers, `hidden_at = now()` and the audit pairing (DL-952 C1, 1–1.5); the definer function, the delete guard, the snapshot index and the grants (1.5–2); the restore branch (1–1.5); ~~the seed's install-time snapshot in `ensure-seed-version` (1–1.5)~~. **v5: 13–18.5** (way (b) dropped, Q-del-5 A; the function's `lock_timeout` is `200ms`, C6, 0 h). For parallel work it splits into C3-1a, C3-1b and C3-1c (section 4, v5) |
| C3-2 Save and list with masters | Save writes the pair. The list returns `current` and `scope`. The table uses the server's flag. **v2:** every list, "Current" and repeated-save read leaves out hidden rows. **v3 (Addendum 1 points 6, 7):** the list adds `kind` and `protected` and drops `versionId`; a configuration only row is never Current; the save takes `confirmSameState` and answers 409 `CHECKPOINT_SAME_STATE` with `sameAs`, from the same predicate as `current`; the page shows the warning on that 409 and compares nothing | Unit tests of the service and the route schema. Integration: change one rate, and the checkpoint stops being Current and shows Revert. **v2:** a hidden row is in no list, is never Current and is never named by the warning. **v3:** the same-state 409 for a stale page, the confirm path, name-taken checked before same-state, a configuration only row never Current. **v4:** `upsertMasterSnapshot` is the one way to a snapshot ID; one retry on `23503` or `40001`. **v5 (C7 (ii)):** a source scan allows an `INSERT` into `master_snapshots` only inside `upsertMasterSnapshot`; a save of a new state refused for a taken name leaves the `master_snapshots` count unchanged | No | **7.5–11** (v4 7–10.5) |
| C3-3 **Revert with masters (critical)** | Pure plan and refusals. Locks, set-based apply, automatic checkpoint (its name holds the target and the time, which the C3-7 dialog reads), route by checkpoint ID, path for old checkpoints. **v2:** visible-only lookup; `FOR SHARE` on the checkpoint as the first statement of the transaction. **v3 (Addendum 1 points 1 to 5):** `GET .../revert-preview` (read only, no password, no write) with the per-list counts, the two estimate-count statements and the refusals as a 200; the base `masterState` sent back in the revert body; 409 `REVERT_BASE_CHANGED`; 422 `REVERT_REFUSED` with three groups; the automatic name function (transaction time, 100 code points, clash counter) | Round trip and undo, deep-equal per master. Injected failure at each step. Revert against an edit, and two reverts. Refusals. Name swap. Exchange rate not unset. Approved calculation and approval rows identical (extend `checkpoints-estimates.test.ts`). A draft's next Calculate uses the restored values. **v2:** a revert to a checkpoint hidden after its pre-checks gives 404 and writes nothing. **v3:** the preview writes nothing, consumes no step-up attempt and writes no audit entry; hidden gives 404; its list counts equal the revert's; the estimate counts (Draft, Prepared, Approved and Quoted) on invented data; the name function's cut, counter and time; the preview timed at the NFR-011 ceiling (p95 2 s or less). **v4:** the automatic checkpoint through `upsertMasterSnapshot`; a revert against a permanent delete that shares the snapshot, both orders | No | **22–33.5** (v3 21.5–32.5). **v5:** unchanged as one story; split for parallel work into **C3-3a 18.5–28** and **C3-3b 4.5–6.5** (section 4, v5) |
| C3-4 Audit | `config.reverted` counts, `master.*` rows through `recordMany`, words on SCR-16 | Unit tests of the shapes. Integration: one entry per changed row, no values in `config.reverted` | No | 4–6 |
| C3-5 SCR-21 | Dialog text (configuration and masters, drafts on their next Calculate), counts in the notice, undo, label for old checkpoints. The ux-expert's mock-up first. **v3:** the dialog opens with the preview (its loading and failed states), the wording for an unchanged configuration and for Quoted estimates, the third refusal group | Unit tests of the screen. E2E at three widths. Confidentiality scan. **v4:** no "What it holds" column or row label; the configuration only case is one note in the revert dialog | No | **5.5–8.5** (v3 6–9.5) |
| **C3-7 Delete (hide) a checkpoint (critical, v2)** | Service `deleteCheckpoint`: role, 404, 409 `CHECKPOINT_PROTECTED` for the seed, password on the shared `stepup` key, then one transaction (`NOWAIT` lock, 409 `CHECKPOINT_BUSY`, one-row hide, the audit entry); repository `hideCheckpoint`; route `DELETE /api/v1/config/checkpoints/{id}` and its manifest row (`ADMIN_ONLY`); the event `config.checkpoint_hidden` ("Checkpoint delete" on SCR-16). SCR-21: the Delete button (none on the seed row), the dialog with the password, the "matches the current state" warning (OQ-PM-35 A) and the "undo point of the revert of …" warning (OQ-PM-36 A), the success notice, the AC-CR3-25 words. The ux-expert's mock-up first (not counted). Service and route 3.5–4.5 h, tests 5–7 h, screen 3–4 h | Written first. AC-CR3-18 to AC-CR3-26, one case each, on real PostgreSQL with invented values: row counts and checksums unchanged; not revertable by any path; step-up (none, wrong, locked); exactly one entry, Admin-only, none on refusal; a fault injected between the hide and the entry, and after both; role matrix, response scan, import-rule list; the current, automatic, reused-name and seed cases; two deletes, and a delete against a revert, started together; NFR-044 timed at the NFR-011 volume with 100 checkpoints. Screen unit tests and E2E at three widths. **v4:** the audit entry before the `UPDATE`, and its fault cases | No (its columns are in C3-1) | **12–16** (v2 11.5–15.5) |
| **C3-8 Deleted checkpoints list and Restore (critical, v4)** | `listDeletedCheckpoints` (`matchesCurrent`, `nameInUse`) and `restoreCheckpoint`: role, 404, 409 `CHECKPOINT_NAME_TAKEN`, password, then one transaction (`NOWAIT` lock, 409 `CHECKPOINT_BUSY`, the entry, the one-row un-hide, `23505` as the 409); two routes and manifest rows; the event `config.checkpoint_restored`. SCR-21: the way in, the list and its states, the Restore dialog. Service and routes 2–2.5 h, tests 2.5–3.5 h, screen 2–2.5 h | Written first. Role matrix, response scan, import-rule list; step-up (none, wrong, locked); one entry, none on refusal; a fault between the entry and the un-hide; interleavings (e), (f), (g), (h), (i) of Addendum 2 point 6; the list timed (p95 1 s); E2E at three widths | No | **6.5–8.5** |
| **C3-9 Delete permanently (critical, v4)** | `purgeCheckpoint`: role, 404, password, then one transaction (`FOR UPDATE NOWAIT`, 409 `CHECKPOINT_BUSY`, the entry, `purge_hidden_checkpoint`); the route and manifest row; the event `config.checkpoint_deleted`. SCR-21: the dialog with the warnings and the backup words, the notice. Service and route 1.5–2 h, tests 3.5–5 h, screen 2–2.5 h | Written first. Row counts before and after (the checkpoint gone, its snapshot gone only when unshared, the version and every estimate, calculation, approval and earlier audit row identical); step-up; one entry, none on refusal; a fault between the entry and the function and inside it; interleavings (e), (f), (j), (k); timed (p95 1 s); E2E at three widths. **v5 (C6):** (j) case 5, a revert holding `ROW EXCLUSIVE`, the purge queued, a save arriving, in both variants (ADR-022 Addendum 2 point 6) | No (the function is in C3-1) | **7.5–10.5** (v4 7–9.5) |
| C3-6a Combined security-and-quality review (§9 (2)) | One reviewer pass over C3-1 to C3-5 **and C3-7**: data loss, transactions, lock order, NFR-002, step-up and audit, **and the C3-1 guard**. Then the fixes of any Blocker or Critical finding, and the re-review. **v3:** the preview, a new Restricted read. **v4:** C3-8 and C3-9; the definer function, the delete guard and the audit pairing by name | The reviewer re-runs the injected-failure and concurrency suites, the delete's, the restore's and the purge's included | No | **7.5–11.5** (v3 6–9) |
| C3-6b Documentation | ADR-022 (written, v2) kept to the build; architecture sections 4.5, 5.1, 6 and 8 as built; the data-move manifest line; README rollback note, **including the hidden-rows effect of an image rollback (R-C3-10)**. **v4:** architecture 9.7.2 as built; the data-move expected lines for `master_snapshots` and the function's `EXECUTE` grant | n/a | No | **3–5** (v3 2.5–4) |
| **Total** | | | **1 migration** | **v6: 93.5–136 h with one developer per story (likely about 114 h); 95–137.5 h with the splits (section 4, "v6"; DL-959, ADR-022 Addendum 3).** v5: 88.5–129 h with one developer per story (likely about 108.5 h). Q-del-5 A alone gives 87.5–127.5 h (DL-958 (3), checked: C3-1 −1 at the low end, −1.5 at the high end); C6 and C7 add 1–1.5 h (C3-2 +0.5, C3-9 +0.5–1). With the C3-1 and C3-3 splits for three developers, 90–130.5 h; with the dialog hand-offs for a fourth, 90.5–131 h (section 4, v5). **v4: 88.5–129 h = 11–16 developer-days (likely about 108 h, 13.5 days).** Addendum 2 adds 21–29.5 h: C3-1 +4.5–6.5, C3-2 +0.5–1, C3-3 +0.5–1, C3-5 −0.5–1, C3-7 +0.5, C3-8 6.5–8.5, C3-9 7–9.5, C3-6a +1.5–2.5, C3-6b +0.5–1. v3 was 67.5–99.5 h (likely 83). v2 was 60.5–88.5 h (likely 74); v1 was 43–64 h. The delete added 17.5–24.5 h (v2): C3-7 11.5–15.5, plus 6–9 folded into other stories. ADR-022 Addendum 1 adds 7–11 h (v3): C3-2 +1–1.5, C3-3 +4.5–7, C3-5 +1–1.5, C3-6a +0.5–1 |

**Not in the total:** AQP-667 (ADR-025's story, 11.5 h, 9 to 14), which has its own Jira story. CR-03 and AQP-667 together come to 97.5–143 h in v5, the same as v4 (v3 76.5–113.5 h; v2 69.5–102.5 h).

**Critical stories (§9 (2), DL-949 (7), DL-952 C5):** **C3-1** (its guards and the definer function are integrity controls on two immutable tables), **C3-3** (the revert, data-loss ground), **C3-7** (the hide, a step-up action), **C3-8** (Restore, a step-up action that reverses the hide) and **C3-9** (Delete permanently, a step-up action that removes data by design) carry `critical-review`. The one combined review (C3-6a) covers all five by name. **v5:** if C3-1 and C3-3 are split (section 4, v5), `critical-review` is on C3-1c and on C3-3's one pull request (C3-3a with C3-3b); C3-1a and C3-1b are read by the C3-6a reviewer as the snapshot's builder and hash (NFR-002: the builder reads Restricted rates).

**Order and critical path (two developers).**

| Lane | Stories, in order | Hours |
|---|---|---|
| A | C3-1 → C3-3 → C3-5 (after C3-3's preview) → C3-4 | 45.5–68 (v3 35–52) |
| B | **AQP-667** (during C3-1; it touches no CR-03 file) → C3-2 (after C3-1) → C3-7 (after C3-1 and C3-2) → C3-8 → C3-9 | 41.5–58.5 (AQP-667 at 9–14; v3 33–48.5) |
| Both | C3-6a, the combined review of C3-1, C3-3, C3-7, C3-8 and C3-9 (and a read of the rest), then the fixes. C3-6b is the architect's, beside the review | 7.5–11.5 (v3 6–9) |

- **v4 (kept for the record; corrected by DL-957 C8, see v5 below: lane B's chain C3-1 → C3-2 → C3-7 → C3-8 → C3-9 → C3-6a is 54–76 h, so two developers are 54–79.5 h and three are 54–76 h): the critical path is C3-1 → C3-3 → C3-5 → C3-4 → C3-6a** (53–79.5 h), because C3-5 moves to lane A to balance lane B's two new stories. With a third developer taking AQP-667 and C3-5, it is C3-1 → C3-3 → C3-4 → C3-6a (47.5–71 h), and lane B (C3-2, C3-7, C3-8, C3-9) is 32.5–44.5 h. C3-8 and C3-9 need only C3-1's migration, C3-2's reads and C3-7's patterns, not C3-3.
- **v3 (kept for the record): the critical path was C3-1 → C3-3 → C3-6a** (37–55 h; v2 32–47). C3-7 runs beside C3-3 and needs only C3-1's migration and C3-2's visible-only reads. **v3:** the preview makes lane A the longer lane. If that matters, the preview's two estimate-count statements and their tests (about 2–3 h) can be a sub-task that lane B writes against C3-3's plan types once they are agreed; they still merge in C3-3's pull request, inside its critical review.
- **AQP-667 lands before C3-1 merges, or in the same change** (ADR-025 Decision 5; DL-951 C2). It starts in lane B on day 1, so it is normally merged before C3-1 is ready. C3-1's file carries `SET LOCAL lock_timeout = '5s';` from its first commit either way. If C3-1 is ready first, it does not wait, and its first preview deploy follows RISK-063's interim rule. The CR-03 package for the customer's server carries both.
- **End to end (v4; superseded by v5 below)**, two developers need about 53 to 80 working hours each, about **6.5 to 10 working days** (likely about 8.5); three developers about 6 to 9 days (likely 7.5; DL-957 C8: 6.75 to 9.5). v3 was 5 to 7.5 days (likely about 6.5); v2 4.5 to 7, likely 6. It was 4 to 5 in v1, without AQP-667 and the delete. A third developer shortens lane B by taking C3-5 and AQP-667, but not the critical path.

### v5: critical paths for two, three and four developers (DL-957 C8, DL-958; the delivery lead asked for three to four developers to finish fast)

**C8 checked.** Every figure in hours; a developer-day is 8 h.

| Plan and chain | v4 (DL-957 (11), checked) | Q-del-5 only (DL-958 (3), checked) | **v5** |
|---|---|---|---|
| Two developers, lane A: C3-1 → C3-3 → C3-5 → C3-4 → C3-6a | 53–79.5 | 52–78 | 52–78 |
| Two developers, lane B: C3-1 → C3-2 → C3-7 → C3-8 → C3-9 → C3-6a | 54–76 | 53–74.5 | 54–76 |
| **Two developers, critical path** | **54–79.5** | **53–78** | **54–78 (6.75–9.75 days)** |
| Three developers in the v4 lanes, lane A: C3-1 → C3-3 → C3-4 → C3-6a | 47.5–71 | 46.5–69.5 | 46.5–69.5 |
| **Three developers in the v4 lanes, critical path (lane B)** | **54–76** | **53–74.5** | **54–76 (6.75–9.5 days)** |

Master's v4 figures and DL-958's restatement are both right. **v5 differs from DL-958 by 1 h at the low end and 1.5 h at the high end, because C6's interleaving (C3-9 +0.5–1) and C7's writer tests (C3-2 +0.5) both fall on lane B's chain.** The v4 lanes are kept above so the two figures can be compared; the v5 plan below replaces them when three or four developers are staffed.

**The splits for parallel work (honest hours, hand-off cost shown).**

| Piece | Scope | Can start when | Hours |
|---|---|---|---|
| **C3-1a** Snapshot shape and hash | The snapshot shape type (Decision 1 point 6's column list), committed first; canonical JSON and SHA-256 as a pure function in `src/lib/config/`; unit tests (key order, decimal text). **A separate first pull request:** no database, no route, nothing emits it yet | Day 1 | 2–2.5 (1.5–2, plus 0.5 for the shape agreed first) |
| **C3-1b** Snapshot builder | One `REPEATABLE READ` read of the five masters into the shape, in a new `master-snapshot-repository.ts` (on the Engineer import-rule block list); integration test "the snapshot equals the tables". It reads existing tables only, so it does not need the migration. Its own pull request | Day 1, on C3-1a's type | 2–3 |
| **C3-1c** The migration (critical) | The one migration and every test of it: the table, the columns, the guards, the statement triggers, the audit pairing, the definer function (`lock_timeout '200ms'`), the index, the grants, the partial name index, the privilege assertions as two roles, the rollback proofs on an invented copy | Day 1 (AQP-667 order as DL-951 C2) | 9.5–13.5 |
| **C3-3a** Revert (critical) | The plan and refusals, the locks, the set-based apply, the automatic checkpoint, the revert route by checkpoint ID with its base token and `REVERT_BASE_CHANGED`, the configuration only path; their tests (round trip, undo, a fault at each step, concurrency, (j) for a revert). **Its first commit is the plan types** (`RevertPlan`, the refusal groups, the counts) and the name function's signature, which C3-3b and C3-5 write against | After C3-1 | 18.5–28 (v4's 22–33.5, less C3-3b's 4–6, plus 0.5 for the types first) |
| **C3-3b** Revert preview and name | The read-only `GET .../revert-preview` (schema, `ADMIN_ONLY` manifest row), the two estimate-count statements, the automatic-name function (100 code points, clash counter, IST time); their tests (no write, no step-up try, no audit entry; hidden gives 404; the preview's counts equal the revert's; the estimate counts on invented data; the name cases; timed at the NFR-011 ceiling) | The name function (0.5–1 h) on day 1, because C3-3a calls it; the rest after C3-1c, against the plan types | 4.5–6.5 (v3's preview work less the base token, 4–6, plus 0.5 to re-run the equality test on the merged branch) |
| C3-4 Audit, against agreed shapes | The `config.reverted` counts and `masters`, the `master.*` rows through `recordMany`, the SCR-16 words, unit tests: **its own pull request from day 1** (nothing emits them yet). Its integration case (one entry per changed row, no values) lands in C3-3's pull request once C3-3a's apply works | Day 1; the case after C3-3a's apply | 4–6, unchanged (3–4.5 and 1–1.5) |
| C3-7, started early | Its service, route, audit-first transaction and most tests need only C3-1c. Its "leaves every list" cases (AC-CR3-19) and its screen merge after C3-2. **C3-7 is blocked by C3-1 only** (v4 had C3-1 and C3-2) | After C3-1c | 12–16, unchanged |
| C3-5 against agreed shapes | Written against the preview and revert shapes with the mocked checkpoints E2E; merges after C3-3 | Any time; merges after C3-3 | 5.5–8.5, unchanged |
| Dialog hand-offs (four developers only) | The screens of C3-7 (3–4 h), C3-8 (2–2.5 h) and C3-9 (2–2.5 h) go to a fourth developer against the agreed route shapes | With each story | +0.5 in all |

**C3-3a and C3-3b are two Jira stories on one branch and merge in one pull request** (C3-3's), inside its critical review, so no placeholder code merges and the review sees the revert whole. Totals: one developer per story 88.5–129 h; with the C3-1 and C3-3 splits 90–130.5 h; with the dialog hand-offs too 90.5–131 h.

**Three developers (v5 plan).** The figure after each step is when it ends, in hours from day 1 (low–high).

| Developer | Steps |
|---|---|
| 1 | C3-1c (9.5–13.5) → C3-3a (28–41.5) → C3-4's integration case in C3-3's pull request (29–43) |
| 2 | C3-1a (2–2.5) → C3-1b (4–5.5) → C3-4's shapes and words (7–10) → the name function (7.5–11) → C3-2, after C3-1c (17–24.5) → C3-8 (23.5–33) → C3-9, after C3-7 and C3-8 (31–43.5) |
| 3 | AQP-667 (9–14) → C3-7, after C3-1c (21.5–30) → C3-3b's preview and counts (25.5–35.5) → C3-5, merging after C3-3 (31–44) |
| All | C3-6a (7.5–11.5), then its fixes; C3-6b is the architect's, beside it |

**End to end: 38.5 to 55.5 h, about 5 to 7 working days (likely about 6).** The critical path is lane B's dependency chain **C3-1c → C3-2 → C3-8 → C3-9 → C3-6a (38.5–55 h)**; developer 3's lane is level with it (38.5–55.5 h); C3-1c → C3-3a → C3-6a is 35.5–53 h.

**Four developers (v5 plan).**

| Developer | Steps |
|---|---|
| 1 | C3-1c (9.5–13.5) → C3-3a (28–41.5) |
| 2 | C3-1a and C3-1b (4–5.5) → C3-2, after C3-1c (17–24.5) → C3-8 without its dialog (21.5–30.5) → C3-9 without its dialog, after C3-7 and C3-8 (27–38.5) |
| 3 | AQP-667 (9–14) → C3-7 without its dialog, after C3-1c (18.5–26) → C3-4's integration case in C3-3's pull request → fixes |
| 4 | C3-4's shapes and words (3–4.5) → the name function (3.5–5.5) → C3-5 against agreed shapes (9–14) → C3-3b's preview and counts, after C3-1c (13.5–19.5) → C3-7's dialog (16.5–23.5) → C3-8's dialog (19–27) → C3-9's dialog (23.5–33) |
| All | C3-6a (7.5–11.5), then its fixes |

**End to end: 35.5 to 53 h, about 4.5 to 6.5 working days (likely about 5.5).** The critical path is **C3-1c → C3-3a → C3-6a (35.5–53 h)**; lane B's chain with its dialogs moved off it, C3-1c → C3-2 → C3-8 → C3-9 → C3-6a, is 34.5–50 h.

**Where more developers stop helping.**

- **Two to three** saves 15.5 to 22.5 h, about 2 to 3 days. Most of it comes from the C3-1 split and from running C3-7 beside C3-2.
- **Three to four** saves only **2.5 to 3 h, about a third of a day.** The fourth developer takes the dialogs off lane B and lowers the chance that one lane slips, but the floor does not move.
- **Five or more saves nothing.** The floor is C3-1c → C3-3a → C3-6a. C3-1c is one migration file whose tests define its SQL. C3-3a is the revert's transaction, the data-loss core (R-C3-1), written test-first by one person. C3-6a is one combined review (§9 (2)) and then its fixes. Splitting C3-3a's pure plan from its transaction would take at most 4 to 6 h off that chain, but lane B's chain (34.5–50 h) then binds, so the gain is 1 to 3 h, with two people in the most critical code. Not recommended.
- **C3-1 can be split, and that is the most valuable split.** C3-1a (the pure canonical hash, the natural separate first pull request) and C3-1b (the builder) run beside C3-1c and take 3.5 to 5 h off the start of every path. **C3-1c cannot be split.** It is one file, every downstream story needs all of it, and two people on its guards would add risk to a critical control for little time.
- The days assume 8 focused hours per developer-day. CI runs and merge waits on the shared files below are not counted (§9 (5): heavy browser tests run in CI).

**Shared files the lanes meet in, and how to keep the conflicts mechanical.**

| File | Stories | Rule |
|---|---|---|
| `src/server/services/config-checkpoint-service.ts` | C3-2, C3-3a, C3-7 | **v5 module placement:** C3-3b's preview goes in a new `config-revert-preview-service.ts`, and C3-8 and C3-9 in a new `deleted-checkpoint-service.ts`, both on the Engineer import-rule block list (they replace Addendum 2's "the new code in `config-checkpoint-service.ts`"). C3-3a rewrites the existing revert method (`:126-170`); C3-2 and C3-7 add their own methods and do not touch it |
| `src/server/repositories/config-checkpoint-repository.ts` | C3-2, C3-3a, C3-7, C3-8, C3-9 | New `master-snapshot-repository.ts` (C3-1b; C3-2's `upsertMasterSnapshot`) and `deleted-checkpoint-repository.ts` (C3-8, C3-9). The visibility predicate and the one `current` / `matchesCurrent` function stay in this file: C3-2 writes them, C3-8 reuses them |
| `src/lib/config/revert.ts` | C3-3a (owner), C3-3b (reads) | The plan types in C3-3a's first commit |
| `src/lib/config/checkpoint.ts`, `src/lib/config/checkpoints-client.ts` | C3-2, C3-3a, C3-3b, C3-5, C3-7, C3-8, C3-9 | One early "contracts" commit with every request and response shape from ADR-022; later edits append |
| `src/server/services/audit-events.ts` | C3-4, C3-7, C3-8, C3-9 | Append-only entries; C3-4 lands first. The guard's event-name literal test (Addendum 2 point 1.3) pins C3-7's, C3-8's and C3-9's keys |
| `src/server/http/route-manifest.ts`; `tests/security/manifest-completeness.test.ts`, `role-matrix.test.ts`, `scanner.test.ts`, `engineer-import-rule.test.ts` | C3-1b, C3-3a, C3-3b, C3-7, C3-8, C3-9 | Each story appends its own rows and lines; a conflict is resolved by keeping both |
| `src/lib/errors.ts` | C3-2, C3-3a, C3-7, C3-8, C3-9 | New codes appended |
| SCR-21: `src/components/features/config/checkpoints-screen.tsx`, `checkpoints-table.tsx`, `checkpoints-texts.ts`, `revert-dialog.tsx`, `use-checkpoint-data.ts`, `checkpoints-same-version.ts` | C3-2 (the table; the DL-528 hint removed), C3-5 (the revert dialog), C3-7, C3-8, C3-9 | **The second hotspot.** Each new dialog and the Deleted list go in their own files; the screen and the table get one small wiring change per story; the texts are appended by section |
| `tests/e2e/checkpoints.spec.ts` | C3-2, C3-5, C3-7, C3-8, C3-9 | One new spec file per story from C3-7 on (for example `checkpoints-delete.spec.ts`); the existing file changes only for C3-2 and C3-5 |
| `prisma/schema.prisma`, the migration folder | C3-1c only | No conflict |
| Route folders under `src/app/api/v1/config/checkpoints/` | One folder per route | No conflict; C3-3a removes `src/app/api/v1/config/versions/[id]/revert/route.ts` |

### v6: one name across listed and deleted checkpoints (DL-959; ADR-022 Addendum 3, Accepted by DL-960), with the #1200 and #1203 reviews folded in

**What changed.** The delivery lead's rule (DL-959) is that a checkpoint name is unique, ignoring case, across listed and deleted checkpoints together. OQ-PM-37 A is superseded. C3-1c therefore keeps the existing full index `uq_config_checkpoints_name_lower` (`20261120120000_config_checkpoints/migration.sql:29`), which no merged migration narrows, and drops its partial index. A save of a deleted checkpoint's name gets 409 `CHECKPOINT_NAME_TAKEN` with `where: 'deleted'` and the delivery lead's sentence. A restore can no longer meet a name clash. The reviewer-quality findings QLT-01 to QLT-03 on #1200 are folded into the same rework, so the migration changes once. **Decided by the product-manager (PRD 0.87, OQ-PM-41, A-CR3-19):** a permanently deleted name is free again. The automatic "Before revert" name counts deleted names too and has no fixed cap (AC-CR3-29; Addendum 3 point 7a), and the NFR-033 volume verdict runs alone in `tests/perf/` (point 7d). The exact code and tests per branch are in ADR-022 Addendum 3 point 8.

| Story | v5 | Delta | v6 | Why |
|---|---|---|---|---|
| C3-1c (built, #1200) | 9.5–13.5 | **+2.5 to 4.5** | 12–18 | The name rule 0.5–1 (two statements and two rollback lines out, comments, the name-rule tests, the restore test, rollback (c), a purged-name case); QLT-01 column `INSERT` grant 0.5–1; QLT-02 race (k) and the lock-mode check 0.5–1; QLT-03 three guard tests 0.5; QLT-04 to QLT-07 0.5–1 |
| C3-2 (built, #1201) | 7.5–11 | **+2 to 2.5** | 9.5–13.5 | `findNameHolder` (one indexed query on `lower(name)`), `CheckpointNameTakenError` with `where`, the problem member, the fake, two inverted tests ("does not hold its name", "a hide that commits first frees the name") and three extended ones; the notice's "Open Deleted checkpoints" link on `where` (ux-spec 0.87) |
| C3-3a (with C3-3b's namer, one pull request) | 18.5–28 | **+1 to 1.5** | 19.5–29.5 | The automatic name counts deleted names, the cap of 20 becomes a backstop of 1000 and the caller loops until stored (AC-CR3-29), two integration cases; the NFR-033 test split into `tests/perf/` (the 5 s verdict, alone) and a 15 s regression bound in the pull-request path |
| C3-3b, C3-4, C3-5 | | **0** | unchanged | C3-5's revert dialog does not speak of names. The changed words are on C3-2's (server sentence), C3-7's, C3-8's and C3-9's screens |
| C3-7 (backend built, #1202) | 12–16 | **+0.5** | 12.5–16.5 | One inverted integration test (`checkpoints-delete.test.ts:312`), and the merge-forward of #1200. No code change |
| C3-8 (not cut) | 6.5–8.5 | **−1.5 to −2** | 5–6.5 | No name check before the password, no `takenBy`, no `23505` mapping, no `nameInUse`, no interleavings (g) and (h), no "name in use" state |
| C3-9 (not cut) | 7.5–10.5 | **+0.5 to 1** | 8–11.5 | Interleaving (l), save against a purge, and the purged-name-free case |
| C3-6a | 7.5–11.5 | **0 to −0.5** | 7.5–11 | The partial index and the restore clash leave the review |
| C3-6b | 3–5 | **0 to −0.5** | 3–4.5 | 9.7.2 is simpler (written in outline in architecture v0.84) |
| **Total** | 88.5–129 | **+5 to 7** | **93.5–136** | The name rule, the link, the automatic name and the volume split +3 to 3.5; the #1200 findings +2 to 3.5 |

With the C3-1 and C3-3 splits (three developers), **95 to 137.5 h**; with the dialog hand-offs (four), 95.5 to 138 h.

**Three developers, the v5 plan with the v6 hours.**

| Chain | v5 | v6 |
|---|---|---|
| **C3-1c → C3-2 → C3-8 → C3-9 → C3-6a (critical)** | 38.5–55 | **42–60.5** |
| Developer 3: AQP-667 → C3-7 → C3-3b → C3-5, then C3-6a | 38.5–55.5 | 41.5–60 |
| C3-1c → C3-3a → C3-6a | 35.5–53 | 39–58.5 |

**End to end: 42 to 60.5 h, about 5.25 to 7.5 working days (likely about 6.5; v5 38.5 to 55.5).** **The critical path keeps its stories:** C3-1c → C3-2 → C3-8 → C3-9 → C3-6a. Most of the increase is the #1200 findings on C3-1c, at the head of every chain. C3-8's saving offsets most of C3-2's increase on the chain.

**Remaining from today's status** (C3-1a merged; C3-1c, C3-2 and C3-7 built; C3-3a nearly done; C3-3b in progress; C3-4 is #1198). The remaining chain is:

1. C3-1c's rework, 2.5–4.5 h, done once on #1200 and merged forward into #1201, #1202 and `feat/AQP-671-cr03-revert`. C3-2's rework, 2–2.5 h, runs beside it on another developer, and its integration tests go green once the migration change is merged in.
2. C3-8, 5–6.5 h, after C3-2.
3. C3-9, 8–11.5 h, after C3-7 and C3-8.
4. C3-6a, 7.5–11 h.

**About 23 to 33.5 h, 3 to 4.5 working days.** This assumes C3-3a, C3-3b, C3-4 and C3-7 finish beside it, as they do in the v5 plan. CI runs and merge waits are not counted.

**#1203 review (ADR-022 Addendum 3 points 7e and 7f; added after DL-960).** C3-3a gains **+1 to 1.5 h** for QLT-01, the removal lock (`lockMaterialsForRemoval` after the master table locks and before the count, and its three interleavings), and **+1.5 to 2.5 h** for QLT-03, the verdict seed at the NFR-011 volume in `tests/perf/` (materials, treatments, 25 open `tree500` estimates, the renames and the production hash cost). The other #1203 findings (QLT-02, QLT-04, QLT-05) are the developer's fixes and are not sized here.

| | v6 | With the #1203 review |
|---|---|---|
| C3-3a | 19.5–29.5 | **22–33.5** |
| Total, one developer per story | 93.5–136 | **96–140** |
| Total with the splits (three developers) | 95–137.5 | **97.5–141.5** |
| C3-1c → C3-2 → C3-8 → C3-9 → C3-6a | 42–60.5 | 42–60.5 |
| C3-1c → C3-3a → C3-6a | 39–58.5 | **41.5–62.5** |
| **Three developers, end to end** | 42–60.5 | **42–62.5 (about 5.25 to 8 working days)** |

**The critical path in the plan figures:** at the low end it is still lane B's chain (42 h). **At the high end it moves to C3-1c → C3-3a → C3-6a (62.5 h)**, because the #1203 fixes fall on C3-3a. **From today's status, lane B still binds.** C3-3a is nearly done, so developer 1's remaining work is about 8 to 13 h (C3-1c's rework 2.5–4.5 h, then C3-3a's Addendum 3 changes and the #1203 fixes; QLT-02, QLT-04 and QLT-05 are estimated at 2–3 h and not counted above). That is less than lane B's 15.5 to 22.5 h before C3-6a. The remaining 23 to 33.5 h stand.

### v7: ADR-022 Addendum 4 (Accepted by DL-961): live materials only in a snapshot, the revert's audit grain, and T1

**What changed.** A soft-deleted material is no longer part of a master snapshot (the builder's materials read adds `deleted_at IS NULL`). So a checkpoint is Current again after a revert that soft-deletes a material it does not hold. The merged hash and shape (C3-1a) do not change. The revert's name check reads the deleted rows' names from the database instead (Addendum 4 point 1). The revert's audit entries are one per master record; the counts stay as the dialog shows them (point 2 (b)). The SCR-16 words for a master-data-only revert are recommended to the ux-expert (point 2 (a)). AQP-675 T1 covers five dialogs (point 3).

| Story | v6 with #1203 | Delta | v7 | Why |
|---|---|---|---|---|
| C3-2 (#1201) | 9.5–13.5 | **+0.75 to 1.25** | 10.25–14.75 | The builder line, its two cases, and the Current and same-state case |
| C3-3a (#1203) | 22–33.5 | **+0.75 to 1.25** | 22.75–34.75 | `listHeldNames` with the target's IDs, the name case, the corrected `master-revert-repository.test.ts:159`, and the developer's Current case |
| C3-4 follow-up (AQP-673, after #1198) | (merged) | **+0.75 to 1** | 0.75–1 | The SCR-16 words 0.25; `changedRowTotal`'s comment and the entry-count tests 0.5 to 0.75 |
| C3-7 (AQP-675) | 12.5–16.5 (+1 to 2 for T1 in the story) | **+0.5** | T1 1.5–2.5; the story 14–19 | Five dialogs and the cross-action case |
| Others | | 0 | unchanged | |
| **Total, one developer per story** | 96–140 | **+2.75 to 4** | **98.75–144** | |
| Total with the splits (three developers) | 97.5–141.5 | +2.75 to 4 | 100.25–145.5 | |

| Chain (three developers) | v6 with #1203 | v7 |
|---|---|---|
| C3-1c → C3-2 → C3-8 → C3-9 → C3-6a (lane B) | 42–60.5 | **42.75–61.75** |
| C3-1c → C3-3a → C3-6a | 41.5–62.5 | **42.25–63.75** |
| Developer 3 (AQP-667 → C3-7 → C3-3b → C3-5, then C3-6a) | 41.5–60 | 42–60.5 |
| **End to end** | 42–62.5 | **42.75–63.75 (about 5.5 to 8 working days)** |

**Remaining from today's status:** lane B still binds, at about **23.25 to 33.5 h** (was 23 to 33.5). C3-2's rework, now 2.75 to 3.75 h, still runs beside C3-1c's 2.5 to 4.5 h, so it adds only at the low end. Developer 1's remaining C3-3a work becomes about 8.75 to 14.25 h, still shorter than lane B. The C3-4 follow-up falls on no chain.

## 5. Hardening-window UX item: warn when this version already has a checkpoint

This item was ruled in for the hardening window by DL-528.
- **Confirmed: it is UI-only, with no schema, API or server change.** SCR-21 already holds every listed checkpoint's `versionNumber` and the current number on the client (`checkpoints-screen.tsx:166`, `:173`).
  - **The condition:** the newest row with `versionNumber === current.number`, the seed row included. The notice is hidden while the list or the current version is loading or has failed.
  - **How it shows:** as a polite hint next to the Save form (DL-528 C1). It is not an error or an alert, and it does not block. Save stays enabled and its request is unchanged.
  - **The words and the help line** (`SAVE_HINT`, `checkpoints-texts.ts:22`, or one new line) are the ux-expert's, against the DL-528 (2) test: the fields and formulas only, never "nothing has changed".
  - **The files stay within DL-528 C2:** `checkpoints-screen.tsx`, `checkpoints-texts.ts`, an optional pure helper, unit tests and `tests/e2e/checkpoints.spec.ts`. Nothing changes under `src/server/`, `src/app/api/` or `prisma/`.
- **Hours: 2–3 developer hours.**
  - The pure helper and its unit cases: none, one, several with the newest named, and the seed (about 1 h).
  - The screen wiring and texts (0.5–1 h).
  - One case in the mocked `checkpoints.spec.ts` at three widths (0.5–1 h).
  - **Not counted:** the ux-expert's words and the SCR-21 mock-up update, about 0.5–1 h, which comes first because the build must match the design.
- **Under CR-03 it is replaced (DL-527 (4)(g)).** A checkpoint on the same configuration version but with different masters is a real new state, so the client-side version check becomes untrue. C3-2 swaps it for the server's `current` flag and rewrites the words. That work is inside C3-2's hours.
