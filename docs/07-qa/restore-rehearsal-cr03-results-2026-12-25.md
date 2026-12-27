# CR-03 restore rehearsal: results (AQP-680)

**COMPLETE on head `4717eecc`. Recommendation: ACCEPT.** The plan's pass rule is met: section 6.1 matches, and R1 to R6 and R8 pass. R7 (release notes line) is Not run, because the CR-03 release notes are not written. No product defect found.

Plan and scripts: `restore-rehearsal-cr03-plan.md` and its two scripts, as committed at `bde8d585`, used unchanged in both runs.

## Record of the run

| Item | Value |
|------|-------|
| Date and time | First run: 2026-12-24, 22:09 to 22:34 local (the file name carries the date asked for). Rerun: 2026-12-25, 23:37 to 23:45. Item 4: 2026-12-26, 00:21 to 00:22 |
| Release candidate tag and commit | No tag; `4717eecc` |
| AQP-685 merge commit | `4717eecc` |
| Machine | Windows 11 Pro; Docker server 29.9.3; Node v24.19.0 (the project names Node 22 LTS) |
| PostgreSQL image digest | `postgres:17@sha256:3b0cda93be7c8dba2ed484d19393d93845dc3dafb88973e248ba8e6d99d784e1` (the CI one) |
| Data | Invented only. 500 customers, 25,000 customer rates, 201 materials, 302 estimates, one approval |
| Tables that were empty | `customer_phones`, `email_outbox`, `estimate_downloads`, `job_runs`, `part_images`, `password_reset_tokens`, `task_sequences`. A pass proves nothing about them |
| Script changes made during the run | None to the committed scripts |

## Differences from the plan

| # | Difference | Kind |
|---|------------|------|
| D1 | The app ran as `next dev --webpack` on port 3280, not `next start`: no production build was allowed. Turbopack could not use the linked `node_modules` folder | Run condition |
| D2 | The plan's variable table lacks `SMTP_AUTH_MODE`, `SMTP_HOST` and `SMTP_PORT`; the app does not start without them. They were set to `none`, `127.0.0.1`, `1025` (no mail server; mail off). The table has been corrected | Test defect (plan) |
| D3 | `/api/health` answered 503 throughout, because the worker is not started. The API answered normally | Expected for this set-up |
| D4 | The app ran from a separate worktree at `4717eecc` with a linked `node_modules`, not from a clean export with its own install. `package-lock.json` is unchanged since `45167604` | Run condition |
| D5 | Section 6 item 5 not done: `down` was not run and the output folders were not deleted (no removal was allowed). `aqp680-db` is stopped | Run condition |
| D6 | Item 4 ran on the b8 copy of the rerun, not of the first run | Run condition |

## Rerun (2026-12-25 and 26)

The pause left only item 4. It was done by running sections 3 to 5 again, up to b8, on a new set of copies, then item 4 on that b8. Backups b9 to b11 and the restores in items 1 to 3 were not repeated; their results are the first run's.

Rerun copies b0 to b8 (SHA-256, first 12): `8e129a220a8d`, `1da9b95c2622`, `227705ddc6bf`, `8832ba68af03`, `76f8e4164903`, `7a453fd68268`, `06bc2a471c8c`, `65922bc4dded`, `a17a943e65b5`.

- All nine source records match section 6.1 (listed, Deleted checkpoints, row count, stored copies, unnamed copies, audit counts).
- Between each pair from b0 to b8, only `audit_log`, `config_checkpoints`, `login_throttles` and (b2 to b3) `master_snapshots` differ. No earlier audit row is missing or changed, and each pair adds one audit row.

**Item 4, on restored b8:**

| Step | Expected | Actual |
|------|----------|--------|
| Restore b8 | Identical to its record | Identical |
| List before any action | LB in Deleted checkpoints | Listed: Orig, L-A, R-A, R-D, R-E. Deleted: L-B and the automatic one. Matches 6.1 |
| Restore "L-B old purge" | Listed again, still without a copy | 200; listed, `configuration-only`, empty copy |
| Revert preview and revert | Succeeds with no master counts | `ready`, `scope=configuration-only`, masters `null`; reverted 200, masters `null` |
| `config_versions` | One row more | 2 to 3 |
| Checkpoints | One automatic row, with a copy | 7 to 8: "Before revert to 'L-B old purge'", copy `5b7513b07dba` (the state R-E already holds) |
| Master and estimate tables | Identical | Identical (row count and checksum); `master_snapshots` also identical; unnamed copies 0 |
| Audit log | Restore and revert entries, no `master.*` entry | `audit_log` 16 to 18: one "Checkpoint restore", one "Checkpoint revert" (Version 2 to Version 3, from version 1). No rate or price in either |

The only tables that differ between `b8.before` and `b8.after` are `audit_log`, `config_checkpoints`, `config_versions` and `login_throttles`.

**Correction about `b8.before`:** the paused record said item 4 stopped after its read-only "before" check. The first run's `b8.before.txt` is empty (0 bytes), so that check gave no output there. The first run had restored b8 and matched it to its record, nothing more. The "before" record used above is the rerun's.

## Backups (first run)

"App" means the list and audit log were also read through the app running on the restored copy.

| Backup | SHA-256 (first 12) | Restored copy identical | Matches 6.1 | Result | Notes |
|--------|--------------------|-------------------------|-------------|--------|-------|
| b0 | `2326299c1246` | Yes | Yes (SQL, app) | Pass | 9 listed, 4 stored copies |
| b1 | `37707809272c` | Yes | Yes (SQL, app) | Pass | |
| b2 | `b1f349254be2` | Yes | Yes (SQL, app) | Pass | |
| b3 | `bce2bed8b60c` | Yes | Yes (SQL, app) | Pass | R-B and its own copy gone |
| b4 | `438ea1649159` | Yes | Yes (SQL) | Pass | |
| b5 | `069a84f8028a` | Yes | Yes (SQL, app) | Pass | R-C gone; the shared copy stays |
| b6 | `3cf2b6ea8796` | Yes | Yes (SQL) | Pass | |
| b7 | `b8e81b5f83fe` | Yes | Yes (SQL, app) | Pass | |
| b8 | `653625215421` | Yes | Yes (SQL) | Pass | Item 4 done on the rerun's b8 (`a17a943e65b5`), read through the app |
| b9 | `1bb50317b997` | Yes | Yes (SQL, app) | Pass | L-B gone; no stored copy removed |
| b10 | `9e06f95d0854` | Yes | Yes (SQL) | Pass | Hide and restore of L-A left the checkpoint rows byte for byte as before |
| b11 | `6f2c7b7c558b` | Yes | Yes (SQL, app) | Pass | 3 configuration versions, 2 revert entries |

## Checks

| Check | Result | Evidence | Defect |
|-------|--------|----------|--------|
| S2 (between backups) | Pass | b0 to b10: only `audit_log`, `config_checkpoints`, `login_throttles` and (b3) `master_snapshots` differ. b10 to b11: also `config_versions`. No earlier audit row missing or changed (S6). One checksum per stored copy (S4). No unnamed copy (S5). The rerun's b0 to b8 showed the same | none |
| R1 (AC-CR3-17) | Pass | All 12 restored copies of the first run, and the rerun's b8, identical to their records | none |
| R2 (AC-CR3-18, delete) | Pass | b0/b1, b1/b2, b3/b4, b5/b6, b7/b8: rows and copies keep their number; one new audit entry each | none |
| R3 (AC-CR3-18, restore) | Pass | App on restored b1, b2, b7 (first run) and b8 (rerun, before its restore): the hidden ones are in Deleted checkpoints only | none |
| R4 (AC-CR3-35, live) | Pass | SQL on the source at b3 and b5, and the app on their restored copies: R-B and R-C are nowhere. The live list was not read separately right after each purge | none |
| R5 (AC-CR3-35, backups) | Pass | R-B: listed in b0 and b1, in Deleted in b2, absent from b3 on. R-C: listed b0 to b3, in Deleted in b4, absent from b5 on. Same copy hash in every copy that holds it | none |
| R6 (AC-CR3-35, audit) | Pass | Restored b3 and b7: the permanent-delete entries name R-B (and R-C) and stay readable; b0 to b2 have none; no checkpoint or revert entry holds a rate or price | none |
| R7 (release notes line) | Not run | No release notes yet: `origin/master` at `6ec756c8` has only the R1 (G8) notes, which list CR-03 as a later release. PRD 6.7.16 row 5 holds the lines | none |
| R8 (AC-CR3-14) | Pass | After the upgrade the three older checkpoints are configuration only and never current; the revert of L-A changed no master or estimate table and wrote no `master.*` entry; the purge of L-B removed the row and no stored copy; a restored backup brought L-B back without a copy, and it was restored and reverted (item 4) | none |
| Section 6 item 3 (restore and revert on restored b2) | Pass | R-B restored and reverted: 1 process rate changed, R-B then current, a new automatic checkpoint | none |
| Section 6 item 4 (older checkpoint on restored b8) | Pass | Table under "Rerun" | none |

**Defects:** no product defect (Sev-1: 0, Sev-2: 0, Sev-3: 0, Sev-4: 0). One test defect (D2), corrected.

**Recommendation (ACCEPT / REJECT): ACCEPT.**

**Still open:** R7, to be checked when the CR-03 release notes are written: the line must say "removed from the portal", never "erased everywhere".

**Not covered by this run:** `restore.ps1` and `backup.ps1`; the hosted provider's restore; a production build (see D1); the rest of the table in section 1 of the plan.

**Left in place:** the stopped container `aqp680-db` and the two output folders outside the repository (invented data only), for the orchestrator to clear under section 6 item 5 of the plan when removal is allowed.
