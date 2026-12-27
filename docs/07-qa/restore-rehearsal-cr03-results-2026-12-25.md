# CR-03 restore rehearsal: results (AQP-680)

**PAUSED at section 6, item 4 (not run), on head 4717eecc.** Pause 29, asked by the DL. Sections 3 to 5 and items 1 to 3 of section 6 are complete. No recommendation is given until item 4 has run.

Plan and scripts: `restore-rehearsal-cr03-plan.md` and its two scripts, as committed at `bde8d585`, used unchanged during the run.

## Record of the run

| Item | Value |
|------|-------|
| Date and time | 2026-12-24, 22:09 to 22:34 local (the file name carries the date asked for) |
| Release candidate tag and commit | No tag; `4717eecc` |
| AQP-685 merge commit | `4717eecc` |
| Machine | Windows 11 Pro; Docker server 29.9.3; Node v24.19.0 (the project names Node 22 LTS) |
| PostgreSQL image digest | `postgres:17@sha256:3b0cda93be7c8dba2ed484d19393d93845dc3dafb88973e248ba8e6d99d784e1` (the CI one) |
| Data | Invented only. 500 customers, 25,000 customer rates, 201 materials, 302 estimates, one approval |
| Tables that were empty | `customer_phones`, `email_outbox`, `estimate_downloads`, `job_runs`, `part_images`, `password_reset_tokens`, `task_sequences`. A pass proves nothing about them |
| Script changes made during the run | None |

## Differences from the plan

| # | Difference | Kind |
|---|------------|------|
| D1 | The app ran as `next dev --webpack` on port 3280, not `next start`: no production build was allowed. Turbopack could not use the linked `node_modules` folder | Run condition |
| D2 | The plan's variable table lacks `SMTP_AUTH_MODE`, `SMTP_HOST` and `SMTP_PORT`; the app does not start without them. They were set to `none`, `127.0.0.1`, `1025` (no mail server; mail off). The table has been corrected | Test defect (plan) |
| D3 | `/api/health` answered 503 throughout, because the worker is not started. The API answered normally | Expected for this set-up |
| D4 | The app ran from a separate worktree at `4717eecc` with a linked `node_modules`, not from a clean export with its own install. `package-lock.json` is unchanged since `45167604` | Run condition |

## Backups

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
| b8 | `653625215421` | Yes | Yes (SQL) | Pass | Item 4, which uses this copy, not run |
| b9 | `1bb50317b997` | Yes | Yes (SQL, app) | Pass | L-B gone; no stored copy removed |
| b10 | `9e06f95d0854` | Yes | Yes (SQL) | Pass | Hide and restore of L-A left the checkpoint rows byte for byte as before |
| b11 | `6f2c7b7c558b` | Yes | Yes (SQL, app) | Pass | 3 configuration versions, 2 revert entries |

## Checks

| Check | Result | Evidence | Defect |
|-------|--------|----------|--------|
| S2 (between backups) | Pass | b0 to b10: only `audit_log`, `config_checkpoints`, `login_throttles` and (b3) `master_snapshots` differ. b10 to b11: also `config_versions`. No earlier audit row missing or changed (S6). One checksum per stored copy (S4). No unnamed copy (S5) | none |
| R1 (AC-CR3-17) | Pass | All 12 restored copies identical to their records | none |
| R2 (AC-CR3-18, delete) | Pass | b0/b1, b1/b2, b3/b4, b5/b6, b7/b8: rows and copies keep their number; one new audit entry each | none |
| R3 (AC-CR3-18, restore) | Pass | App on restored b1, b2, b7: the hidden ones are in Deleted checkpoints only. b8 was checked by SQL only (item 4 not run) | none |
| R4 (AC-CR3-35, live) | Pass | SQL on the source at b3 and b5, and the app on their restored copies: R-B and R-C are nowhere. The live list was not read separately right after each purge | none |
| R5 (AC-CR3-35, backups) | Pass | R-B: listed in b0 and b1, in Deleted in b2, absent from b3 on. R-C: listed b0 to b3, in Deleted in b4, absent from b5 on. Same copy hash in every copy that holds it | none |
| R6 (AC-CR3-35, audit) | Pass | Restored b3 and b7: the permanent-delete entries name R-B (and R-C) and stay readable; b0 to b2 have none; no checkpoint or revert entry holds a rate or price | none |
| R7 (release notes line) | Not run | The CR-03 release notes are not written yet (PRD 6.7.16 row 5 holds the lines) | none |
| R8 (AC-CR3-14) | **Incomplete** | Passed: after the upgrade the three older checkpoints are configuration only and never current; the revert of L-A previewed `configuration-only` with no master counts, changed no master or estimate table and wrote one audit entry, no `master.*` entry; the purge of L-B removed the row and no stored copy. **Not run:** that a restored backup brings L-B back usable | none |
| Section 6 item 3 (restore and revert on restored b2) | Pass | R-B restored and reverted: 1 process rate changed, R-B then current, a new automatic checkpoint | none |
| Section 6 item 4 (older checkpoint on restored b8) | **Not run** | Stopped for the pause after its read-only "before" check | none |

**Defects:** no product defect found so far. One test defect (D2), corrected.

**Recommendation (ACCEPT / REJECT):** none yet (paused).

## To resume

Only item 4 is left: `up`, `restore b8` from the kept copy, item 4, `down`. The copies are outside the repository, in the run's temporary folder, and need the invented sign-in of this run. If they or it are gone, run again from section 3 (about 20 minutes).

**Not covered by this run:** `restore.ps1`; the hosted provider's restore; the rest of the table in section 1 of the plan.
