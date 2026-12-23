# CR-03 "Checkpoints include master data": technical sizing

| Field | Value |
|---|---|
| Author | solution-architect |
| Date | 2026-12-01; **v2 2026-12-23**: the checkpoint delete (DL-949, FR-141) is designed and sized, the delivery lead's four delete answers (all A) are applied, and the order against AQP-667 (ADR-025) is set |
| Status | Proposed. The design is now recorded in **ADR-022** (Proposed, 2026-12-23). Where this note and ADR-022 differ, ADR-022 wins |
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
- **Name rule (OQ-PM-37 A):** `uq_config_checkpoints_name_lower` becomes `... ON (lower(name)) WHERE hidden_at IS NULL`. Under B it would have stayed as it is.
- **Route:** `DELETE /api/v1/config/checkpoints/{id}` with `{password}`. The order is the role, then 404 (unknown or hidden), then 409 `CHECKPOINT_PROTECTED` (the seed, `created_by IS NULL`), then the password on the shared `stepup` key. One transaction follows: `FOR NO KEY UPDATE NOWAIT` (409 `CHECKPOINT_BUSY` while a revert to it, or another delete, is in flight), the one-row `UPDATE`, and `config.checkpoint_hidden` (kind "Checkpoint delete", no values). The answer is 204.
- **Revert gains one statement:** its transaction first takes `FOR SHARE` on its visible checkpoint, so it cannot revert to a row that was hidden after its checks.
- **Every Admin-facing read filters `hidden_at IS NULL`** (the list, "Current", the repeated-save warning, revert).

## 3. Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-C3-1 | **A partial or corrupt revert.** This is a critical story under §9 (2) | One transaction. Every write is set-based in one connection. A failure injected after each step must leave every master byte-identical (integration test on real PostgreSQL). The automatic "before revert" checkpoint gives an undo. One combined security-and-quality review before merge. A backup before the deploy |
| R-C3-2 | Concurrency with master edits, Calculate or a second revert | The fixed table-lock order of the existing writers, the base hash re-checked under the locks, and `40P01` reported as 409. Calculate takes no table lock, and its row `FOR SHARE` (unlock or cancel) only makes the revert wait |
| R-C3-3 | A revert breaks a draft (a material it uses is gone) | Refusal 1(a) before the password, the same rule as a manual delete |
| R-C3-4 | Snapshot size | Stored once per state (hash) and about 0.3 MB each (section 2). Check it again with the customer's real row counts at go-live |
| R-C3-5 | **H1 interplay** | `data-move.md` already checks "every table in `public`" (`:58`, `:74`), so the new table needs no change to the method, only one more line in the manifest. The migration is plain PostgreSQL 17 and runs on both targets. **Merge CR-03 before the H1 move rehearsal, or re-run the rehearsal after it** |
| R-C3-6 | **Rate confidentiality (NFR-002)** and a public repository | The new repository and the snapshot builder go on the blocked list of `tests/security/engineer-import-rule.test.ts`. Only the Admin's routes answer, and their answers and notices carry names and counts, never values. Tests use placeholder figures only, and the migration seeds no rate (ADR-014). The snapshot is never logged |
| R-C3-7 | Personal data in an immutable table | Customer contact data is not snapshotted (OQ-CR03-1) |
| R-C3-8 | Old checkpoints have no master data | Labelled "Configuration only", and they revert the configuration as they do today |
| R-C3-9 (v2) | **The hide's trigger exception weakens the checkpoint table's immutability** (a guard bug could let a name, version or snapshot link change) | The guard pins every column but the two hide columns through a `jsonb` comparison, so a later column is pinned too. Only a column grant is given. Migration tests run as the runtime role and as the owner, one refusal per column, plus un-hide, re-hide, seed hide, `DELETE` and `TRUNCATE`. C3-1 is in the combined review (C3-6a) |
| R-C3-10 (v2) | **A reused name makes a schema rollback impossible** (the full unique index cannot be rebuilt) | An image rollback needs no schema change and stays the normal way back. In the R1/R2 code, hidden rows are listed again until the roll-forward, and the release notes say so. After a reuse, the schema way back is the release backup. Proven on an invented copy in C3-1 (ADR-022 Decision 1 point 8) |
| R-C3-11 (v2) | **CR-03's migration deployed before AQP-667's pre-flight exists** (RISK-063) | The file carries the `lock_timeout` line from its first commit. AQP-667 is planned to merge first. If C3-1 is ready first, it does not wait, and its first preview deploy follows RISK-063's interim rule (DL-951 C2) |

**Open questions: none left (v2).** The architect's OQ-CR03-1 to OQ-CR03-5 were answered on 2 Dec as recommended (DL-530, DL-531; PRD OQ-PM-21, 26, 27, 28, 29). The delete questions OQ-PM-35 to OQ-PM-38 were answered **A** on 23 Dec (relayed by the coordinator; the decision-log row is master's). PRD AC-CR3-24 is to be rewritten to those answers (product-manager).

## 4. Sizing (8 h per developer-day, test-first; the tests are inside each story)

**v2 (23 Dec): the delete is one new story, C3-7, plus small additions folded into C3-1, C3-2, C3-3, C3-6a and C3-6b.** The 1 Dec hours are shown in brackets where a row changed.

| Story | Scope | Tests | Migration | Hours |
|---|---|---|---|---|
| C3-1 Snapshot model | `master_snapshots`, the `config_checkpoints` columns, triggers and grants. Snapshot builder (REPEATABLE READ), canonical JSON and hash as a pure function in `lib`, de-duplication. **v2:** the `lock_timeout` line; `hidden_at`, `hidden_by` and their CHECK and FK; the column grant; the trigger split and the guard function; the partial unique name index; the rollback note | Migration test (BEGIN/COMMIT and `lock_timeout` rules, immutability, grants). Unit tests of the canonical hash (key order, decimal text). Integration: the snapshot equals the tables. **v2:** the guard as the runtime role and the owner (one hide accepted; every pinned column, un-hide, re-hide, seed hide, `DELETE` and `TRUNCATE` refused); `has_column_privilege` on exactly two columns; a hidden name reused, and a visible duplicate refused; image and schema rollback on an invented copy | **Yes, the only one** | **9.5–13.5** (7–10) |
| C3-2 Save and list with masters | Save writes the pair. The list returns `current` and `scope`. The table uses the server's flag. **v2:** every list, "Current" and repeated-save read leaves out hidden rows | Unit tests of the service and the route schema. Integration: change one rate, and the checkpoint stops being Current and shows Revert. **v2:** a hidden row is in no list, is never Current and is never named by the warning | No | **5.5–8** (5–7) |
| C3-3 **Revert with masters (critical)** | Pure plan and refusals. Locks, set-based apply, automatic checkpoint (its name holds the target and the time, which the C3-7 dialog reads), route by checkpoint ID, path for old checkpoints. **v2:** visible-only lookup; `FOR SHARE` on the checkpoint as the first statement of the transaction | Round trip and undo, deep-equal per master. Injected failure at each step. Revert against an edit, and two reverts. Refusals. Name swap. Exchange rate not unset. Approved calculation and approval rows identical (extend `checkpoints-estimates.test.ts`). A draft's next Calculate uses the restored values. **v2:** a revert to a checkpoint hidden after its pre-checks gives 404 and writes nothing | No | **17–25.5** (16–24) |
| C3-4 Audit | `config.reverted` counts, `master.*` rows through `recordMany`, words on SCR-16 | Unit tests of the shapes. Integration: one entry per changed row, no values in `config.reverted` | No | 4–6 |
| C3-5 SCR-21 | Dialog text (configuration and masters, drafts on their next Calculate), counts in the notice, undo, label for old checkpoints. The ux-expert's mock-up first | Unit tests of the screen. E2E at three widths. Confidentiality scan | No | 5–8 |
| **C3-7 Delete (hide) a checkpoint (critical, v2)** | Service `deleteCheckpoint`: role, 404, 409 `CHECKPOINT_PROTECTED` for the seed, password on the shared `stepup` key, then one transaction (`NOWAIT` lock, 409 `CHECKPOINT_BUSY`, one-row hide, the audit entry); repository `hideCheckpoint`; route `DELETE /api/v1/config/checkpoints/{id}` and its manifest row (`ADMIN_ONLY`); the event `config.checkpoint_hidden` ("Checkpoint delete" on SCR-16). SCR-21: the Delete button (none on the seed row), the dialog with the password, the "matches the current state" warning (OQ-PM-35 A) and the "undo point of the revert of …" warning (OQ-PM-36 A), the success notice, the AC-CR3-25 words. The ux-expert's mock-up first (not counted). Service and route 3.5–4.5 h, tests 5–7 h, screen 3–4 h | Written first. AC-CR3-18 to AC-CR3-26, one case each, on real PostgreSQL with invented values: row counts and checksums unchanged; not revertable by any path; step-up (none, wrong, locked); exactly one entry, Admin-only, none on refusal; a fault injected between the hide and the entry, and after both; role matrix, response scan, import-rule list; the current, automatic, reused-name and seed cases; two deletes, and a delete against a revert, started together; NFR-044 timed at the NFR-011 volume with 100 checkpoints. Screen unit tests and E2E at three widths | No (its columns are in C3-1) | **11.5–15.5** |
| C3-6a Combined security-and-quality review (§9 (2)) | One reviewer pass over C3-1 to C3-5 **and C3-7**: data loss, transactions, lock order, NFR-002, step-up and audit, **and the C3-1 guard**. Then the fixes of any Blocker or Critical finding, and the re-review | The reviewer re-runs the injected-failure and concurrency suites, the delete's included | No | **5.5–8** (4–6) |
| C3-6b Documentation | ADR-022 (written, v2) kept to the build; architecture sections 4.5, 5.1, 6 and 8 as built; the data-move manifest line; README rollback note, **including the hidden-rows effect of an image rollback (R-C3-10)** | n/a | No | **2.5–4** (2–3) |
| **Total** | | | **1 migration** | **60.5–88.5 h = 7.5–11 developer-days (likely about 74 h, 9.25 days).** It was 43–64 h. The delete adds 17.5–24.5 h: C3-7 11.5–15.5, plus 6–9 folded into other stories |

**Not in the total:** AQP-667 (ADR-025's story, 11.5 h, 9 to 14), which has its own Jira story. CR-03 and AQP-667 together come to 69.5–102.5 h.

**Critical stories (§9 (2), DL-949 (7)):** **C3-3** (the revert, data-loss ground) and **C3-7** (the delete, a step-up action) carry `critical-review`. C3-1 is not labelled by DL-949, but its guard decides whether the delete can open a checkpoint's content. So the one combined review (C3-6a) covers it by name, and the scrum-master checks it by its actions (DL-302).

**Order and critical path (two developers).**

| Lane | Stories, in order | Hours |
|---|---|---|
| A | C3-1 → C3-3 → C3-4 | 30.5–45 |
| B | **AQP-667** (during C3-1; it touches no CR-03 file) → C3-2 (after C3-1) → C3-7 (after C3-1 and C3-2) → C3-5 | 31–45.5 (AQP-667 at 9–14) |
| Both | C3-6a, the combined review of C3-1, C3-3 and C3-7 (and a read of the rest), then the fixes. C3-6b is the architect's, beside the review | 5.5–8 |

- **The critical path is C3-1 → C3-3 → C3-6a** (32–47 h). C3-7 runs beside C3-3 and needs only C3-1's migration and C3-2's visible-only reads.
- **AQP-667 lands before C3-1 merges, or in the same change** (ADR-025 Decision 5; DL-951 C2). It starts in lane B on day 1, so it is normally merged before C3-1 is ready. C3-1's file carries `SET LOCAL lock_timeout = '5s';` from its first commit either way. If C3-1 is ready first, it does not wait, and its first preview deploy follows RISK-063's interim rule. The CR-03 package for the customer's server carries both.
- **End to end**, two developers need about 37 to 54 working hours each, about **4.5 to 7 working days** (likely about 6). It was 4 to 5, without AQP-667 and the delete. A third developer shortens lane B by taking C3-5 and AQP-667, but not the critical path.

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
