# CR-03 restore rehearsal: plan and record (AQP-680)

| Field | Value |
|-------|-------|
| Owner | qa-engineer |
| Status | **Drafted, not run.** Run after AQP-685 merges, on the release candidate |
| Jira | AQP-680 (parent AQP-668) |
| Covers | AC-CR3-17, AC-CR3-18, AC-CR3-35 (PRD 6.7.4); test plan 14.8.1 |
| Data | Invented only. No customer data, no copy of the hosted preview's database |
| Where | Throwaway PostgreSQL container named `aqp680-db` on the machine that runs the rehearsal; the release candidate built from a clean export of its tag |
| Tools | `restore-rehearsal-cr03.sh` (database: set up, back up, restore, check) and `restore-rehearsal-cr03-actions.mjs` (the portal's own API: save, revert, delete, restore, delete permanently). **Neither has been run.** A fault in either script is a test defect, not a product defect |

## 1. What it proves, and what it does not

**Proves:** how the database behaves when a `pg_dump` custom-format copy taken before and after each delete, restore and permanent delete is loaded into a scratch database: hidden stays hidden, a permanently deleted checkpoint comes back only from a copy made before the delete, checkpoints keep their master data, and no other table is changed by these actions.

**Not covered:**

| Not covered | Why it matters |
|-------------|----------------|
| `deploy/windows/restore.ps1` (and `backup.ps1`, the `age` encryption, the key prompt) | The Windows install restores through this script (test plan 14.8). This run uses `pg_dump` and `pg_restore` directly |
| The hosted provider's backup and restore | The website's way back (architecture 9.7.2) is not exercised |
| NFR-013's recovery time, and whether the Admin can restore from the README alone | Test plan 14.5 and 14.8 |
| Rolling the app back to the previous version, and the schema rollback statements (architecture 9.7.2 (i) to (iii)); release-notes lines (1), (2) and (5) to (7) of PRD 6.7.16 row 5 | Not part of AQP-680 |
| Timing (NFR-033, NFR-044) | Separate measurements |

A pass here is not evidence for any line of that table.

## 2. Before the run (entry conditions)

1. AQP-685 is merged, and the release candidate exists (commit and tag written in section 7).
2. A clean export of the release candidate tag in a new folder, holding no local settings file, with packages installed and the app built (`npm ci`, `npm run build`).
3. Docker is running. No container named `aqp680-db` exists.
4. Enough free memory for the build and the running app. If not, stop and ask the orchestrator where to run it.
5. An output folder outside the repository. The copies stay there and are deleted after the record is written.
6. Git Bash. The settings below are set **as environment variables in the shell**, by the person running the rehearsal. All passwords are invented for this run and are not written down in the record.

| Variable | Value |
|----------|-------|
| `AQP680_REPO` | The clean export's folder |
| `AQP680_OUT` | The output folder |
| `AQP680_DB_URL` | `postgresql://postgres@127.0.0.1:5432` (as seen inside the container; no database name, no password) |
| `PGPASSWORD`, `DB_OWNER_PASSWORD`, `DB_APP_PASSWORD` | Invented; letters and digits only |
| `MIGRATE_DATABASE_URL` | Role `accucut_owner`, host `127.0.0.1:55680`, database `accucut` |
| `DATABASE_URL` | Role `accucut_app`, host `127.0.0.1:55680`, database `accucut` (changed in step 6.2 only) |
| `AUTH_SECRET` | Invented, at least 32 characters |
| `APP_ORIGIN`, `LHCI_BASE_URL`, `AQP680_APP_ORIGIN` | `http://localhost:3280` |
| `MEASUREMENT_ADMIN_EMAIL`, `AQP680_ADMIN_EMAIL` | `rehearsal.admin@example.test` |
| `MEASUREMENT_ADMIN_PASSWORD`, `AQP680_ADMIN_PASSWORD` | Invented; the same value in both |
| `MEASUREMENT_ENGINEER_EMAIL`, `MEASUREMENT_ENGINEER_PASSWORD` | `rehearsal.engineer@example.test`; invented |

`NODE_ENV` must not be `production` in the shell that runs the seed scripts.

In the commands below, `$QA` is the folder that holds the two rehearsal scripts and `$SH` means `bash "$QA/restore-rehearsal-cr03.sh"`, `$ACT` means `node "$QA/restore-rehearsal-cr03-actions.mjs"`.

## 3. Set up

| # | Command (from the clean export's folder) | Expected |
|---|-------------------------------------------|----------|
| 3.1 | `$SH up` | Container `aqp680-db` created, the three database roles made |
| 3.2 | `npx prisma migrate deploy` | Every migration applied, `20261223100000_checkpoint_master_data` included |
| 3.3 | `node --conditions=react-server --import tsx scripts/ensure-seed-version.ts` | Configuration version 1 and "Original configuration" |
| 3.4 | `npx tsx scripts/ensure-measurement-user.ts` | The invented Admin |
| 3.5 | In a second shell with the same variables: `npx next start --port 3280`. The worker is not started | `/api/health` answers |
| 3.6 | `node --conditions=react-server --import tsx scripts/seed-lighthouse-data.ts` | Invented customers, rates, materials, exchange rates, tasks, two estimates (one calculated) |
| 3.7 | `$SH estimate`, then `$ACT approve <first value> <second value>` | The calculated estimate is approved by the invented Admin with an invented price, so the approvals table is not empty |

## 4. Make the checkpoints

The state letter says which master data each checkpoint holds.

| # | Command | State | Kind of checkpoint |
|---|---------|-------|--------------------|
| 4.1 | `$ACT save "R-A manual"` | s1 | Manual; stays listed |
| 4.2 | `$ACT rate 2.00`, then `$ACT save "R-B purge own copy"` | s2 | Manual; its copy is used by no other checkpoint |
| 4.3 | `$ACT rate 3.00`, then `$ACT save "R-C shared one"` | s3 | Manual |
| 4.4 | `$ACT save "R-D shared two" --confirm` | s3 | Shares the master-data copy of R-C |
| 4.5 | `$ACT revert "R-A manual"` | back to s1 | Makes the automatic "Before revert" checkpoint (state s3) |
| 4.6 | `$ACT rate 4.00`, then `$ACT save "R-E matches current"` | s4 | Matches the current state |

Expected after 4.6: `$ACT list` shows seven listed checkpoints ("Original configuration", R-A, R-B, R-C, R-D, the automatic one, R-E), R-E marked current, nothing in Deleted checkpoints.

## 5. The actions, with a backup before and after each

Do nothing in the portal between an action and the backup that follows it. Each `backup` writes the copy, its SHA-256, the table counts and checksums, the checkpoint and stored-copy lists, and one checksum per audit row.

| # | Command | What happened |
|---|---------|---------------|
| 5.0 | `$SH backup b0` | Before any delete |
| 5.1 | `$ACT delete auto`, then `$SH backup b1` | Hide the automatic checkpoint (stays hidden to the end) |
| 5.2 | `$ACT delete "R-B purge own copy"`, then `$SH backup b2` | Hide R-B: **the backup between the hide and the purge** |
| 5.3 | `$ACT purge "R-B purge own copy"`, then `$SH backup b3` | Permanent delete, unshared copy |
| 5.4 | `$ACT delete "R-C shared one"`, then `$SH backup b4` | Hide R-C: **the backup between the hide and the purge** |
| 5.5 | `$ACT purge "R-C shared one"`, then `$SH backup b5` | Permanent delete, shared copy |
| 5.6 | `$ACT delete "R-E matches current"`, then `$SH backup b6` | Hide R-E |
| 5.7 | `$ACT restore "R-E matches current"`, then `$SH backup b7` | Restore from Deleted checkpoints |

After each pair run `$SH compare <previous> <this>`, for example `$SH compare b0 b1`.

## 6. Restore each backup and check

1. `$SH restore b0` ... `$SH restore b7`. Each makes the scratch database `aqp680_<label>`, loads the copy, repeats every read-only check there and compares it with what was recorded when the copy was taken.
2. For each of b0, b1, b2, b3, b5 and b7: stop the app, set `DATABASE_URL` to the scratch database `aqp680_<label>`, start the app, run `$ACT list` and `$ACT audit`, and compare with section 6.1. No other action is made on a restored copy, except check 6.3.
3. On the restored b2 only, after the comparison: `$ACT restore "R-B purge own copy"` and `$ACT revert "R-B purge own copy"`. Expected: it is listed again and the revert succeeds (a checkpoint brought back by a backup is usable, AC-CR3-35).
4. Stop the app and run `$SH down`. Delete the output folder once section 7 is filled in.

### 6.1 Expected results

Names are shortened to letters. "Auto" is the automatic checkpoint; "Orig" is "Original configuration".

| Backup | Listed | In Deleted checkpoints | Checkpoint rows | Stored master copies | Checkpoint audit entries so far (deleted / restored / permanently deleted) |
|--------|--------|------------------------|-----------------|----------------------|---------------------------------------------------------------------------|
| b0 | Orig, A, B, C, D, Auto, E (7) | none | 7 | 4 (s1 to s4) | 0 / 0 / 0 |
| b1 | Orig, A, B, C, D, E (6) | Auto | 7 | 4 | 1 / 0 / 0 |
| b2 | Orig, A, C, D, E (5) | Auto, B | 7 | 4 | 2 / 0 / 0 |
| b3 | Orig, A, C, D, E (5) | Auto | 6 | 3 (s2 gone) | 2 / 0 / 1 |
| b4 | Orig, A, D, E (4) | Auto, C | 6 | 3 | 3 / 0 / 1 |
| b5 | Orig, A, D, E (4) | Auto | 5 | 3 (s3 stays: D and Auto use it) | 3 / 0 / 2 |
| b6 | Orig, A, D (3) | Auto, E | 5 | 3 | 4 / 0 / 2 |
| b7 | Orig, A, D, E (4) | Auto | 5 | 3 | 4 / 1 / 2 |

There is also one "Checkpoint revert" entry from step 4.5 in every backup.

### 6.2 Read-only SQL checks (run by the script, on the source at each backup and on each restored copy)

All run with the session set read-only and the time zone UTC.

| Check | What it reads | Pass |
|-------|---------------|------|
| S1 | For **every** table of schema `public`: row count, and an MD5 over the sorted MD5 of each whole row | Restored copy identical to the record taken with the backup, table by table |
| S2 | The same, between one backup and the next | Only `config_checkpoints`, `master_snapshots`, `audit_log` and `login_throttles` (the password counter) differ. Any other difference is examined and is a defect unless explained by sign-in. `estimates`, `estimate_nodes`, `calculations`, `calculation_rows`, `approvals`, `tasks`, `part_images`, the master tables and `config_versions` are identical |
| S3 | Checkpoints: name, kind, listed or deleted, saved time, first 12 characters of the stored copy's hash | As 6.1; a hidden row keeps its name, saved time and copy |
| S4 | Stored master copies: hash and MD5 of the content | A copy present in two backups has the same content in both |
| S5 | Stored copies that no checkpoint names | 0 |
| S6 | Audit rows: ID and MD5 of each row | Every row of an earlier backup is in the later one, unchanged |

Note on S1 and S2: a table with 0 rows proves nothing about that table. The record names the empty tables.

### 6.3 Checks against the acceptance criteria

| # | AC wording | Check | Pass when |
|---|-----------|-------|-----------|
| R1 | AC-CR3-17: a restore returns the checkpoints with their master data as they were | S1, S3, S4 for b0 to b7; b0 was taken after a revert | All identical |
| R2 | AC-CR3-18: after a delete, the row and its stored copy are still there, and nothing else changed | `compare b0 b1`, `b1 b2`, `b3 b4`, `b5 b6` | Checkpoint rows and stored copies keep their number; S2 passes; exactly one new checkpoint audit entry each |
| R3 | AC-CR3-18: a restore from backup returns it still hidden | List of restored b1, b2, b7 | Auto (and B in b2) in Deleted checkpoints, not in the list |
| R4 | AC-CR3-35: a permanent delete removes it from the live database | List of the live portal after 5.3 and 5.5; S3 of b3 and b5 | B and C are nowhere |
| R5 | AC-CR3-35: copies made before still hold it, and restoring one brings it back as it then was | Restored b0 and b1 (B listed), b2 (B in Deleted), b3 to b7 (B absent); C likewise: listed in b0 to b3, in Deleted in b4, absent from b5 | As stated, with the copy's hash equal to the one recorded before the delete |
| R6 | AC-CR3-35: the audit trail of the restored copy | `$ACT audit` on restored b3 and b7 | The permanent-delete entry names B and stays readable though B is gone; a copy made before the delete has no such entry; no checkpoint entry holds a rate or price |
| R7 | Release notes (PRD 6.7.16 row 5, line (4)) | Read the line of the release candidate's notes | It says "removed from the portal", never "erased everywhere", and matches R4 and R5. Not run if the notes are not yet written |

**The run passes** when 6.1 matches and R1 to R6 pass. Any mismatch is logged as a Jira Bug (with its GitHub mirror), with the backup label, the check number and the output lines.

## 7. Record of the run (blank until run)

| Item | Value |
|------|-------|
| Date and time | |
| Release candidate tag and commit | |
| AQP-685 merge commit | |
| Machine (operating system, Docker version) | |
| PostgreSQL image digest | |
| Tables that were empty | |
| Script changes made during the run | |

| Backup | SHA-256 (first 12) | Restored (`restore` says identical) | Matches 6.1 | Result | Notes |
|--------|--------------------|-------------------------------------|-------------|--------|-------|
| b0 | | | | | |
| b1 | | | | | |
| b2 | | | | | |
| b3 | | | | | |
| b4 | | | | | |
| b5 | | | | | |
| b6 | | | | | |
| b7 | | | | | |

| Check | Result (Pass / Fail / Not run) | Evidence | Defect |
|-------|--------------------------------|----------|--------|
| S2 (between backups) | | | |
| R1 | | | |
| R2 | | | |
| R3 | | | |
| R4 | | | |
| R5 | | | |
| R6 | | | |
| R7 | | | |
| 6.3 step 3 (restore and revert on restored b2) | | | |

**Recommendation (ACCEPT / REJECT):**

**Not covered by this run:** `restore.ps1`; the hosted provider's restore; the rest of the table in section 1.
