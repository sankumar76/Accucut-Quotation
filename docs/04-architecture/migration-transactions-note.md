# Migration transactions: what Prisma 7.10.1 really does (DEF-163)

| Field | Value |
|-------|-------|
| Version | 0.1 (2026-12-01) |
| Owner | solution-architect |
| Defect | DEF-163 (Jira AQP-527, GitHub #898) |
| Code read | `master` e4d7e6dd. Prisma `prisma`, `@prisma/client` and `@prisma/adapter-pg` 7.10.1 (`package.json:24-25, 57`); `@prisma/engines-version` 8.1.0-1.**d1b3f377**ca835d73fd50954a5e22128b9ebdd6b8 (`package-lock.json:2911-2913`). Engine links below are at that commit (`PE/` = `https://github.com/prisma/prisma-engines/blob/d1b3f377ca835d73fd50954a5e22128b9ebdd6b8/`). Bare engine file names: `apply_migrations.rs`, `diagnose_migration_history.rs`, `dev_diagnostic.rs`, `mark_migration_rolled_back.rs` are in `PE/schema-engine/commands/src/commands/`; `postgres.rs` and `sql_migration_persistence.rs` in `PE/schema-engine/connectors/sql-schema-connector/src/` (`flavour/` for `postgres.rs`) |
| Status | Proposed fix for the developer. No migration or code file is changed by this note |

**Placeholders only.** `<name>`, `<table>`, `<constraint>` and `<column>` stand for values you read from your own database.

## 1. Does `prisma migrate deploy` run each file in one transaction? **No.**

On PostgreSQL, Prisma 7.10.1 sends **each statement of a file on its own**, so each statement commits by itself. A file that stops partway, through an error, a killed process or a dropped connection, leaves its earlier statements committed. This matches the Railway finding: one `ALTER TABLE ... ADD COLUMN` (5 columns) was committed, but the 2 FKs and 5 CHECKs after it were not.

| Evidence | What it shows |
|---|---|
| `PE/schema-engine/connectors/sql-schema-connector/src/flavour/postgres/connector/native/mod.rs` lines 150-161 | `apply_migration_script` loops `for stmt in split_script_into_statements(script)` and sends each with `client.simple_query(stmt)`. The comment at lines 155-158 says why: the simple protocol "automatically wraps the script in a transaction, which is sometimes undesirable (e.g. ... `CREATE INDEX CONCURRENTLY`)" |
| same file, lines 240-298 | The split uses `sqlparser`. If the parser **cannot** read the file, the whole file goes as one message (lines 294-296), and PostgreSQL then runs it as one implicit transaction. Which of our files parse cannot be read off the file, so treat every file as split |
| `PE/schema-engine/connectors/sql-schema-connector/src/sql_renderer.rs` lines 98-105; `.../flavour/postgres/renderer.rs` (no override; only `mssql/renderer.rs:451-461` overrides) | `render_begin_transaction` / `render_commit_transaction` return `None` for PostgreSQL: generated SQL holds no BEGIN or COMMIT |
| `PE/schema-engine/connectors/sql-schema-connector/src/flavour/postgres.rs` lines 684-690, 713-716 | The shadow-database replay adds `BEGIN;`/`COMMIT;` **only for CockroachDB** |
| prisma-engines PR #5767 (merged 2026-02-11), released in **Prisma 7.4.0** (release notes: "Fixed an issue with PostgreSQL migration scripts that prevented usage of `CREATE INDEX CONCURRENTLY`") | The per-statement split arrived in 7.4.0. Before that, the whole file went as one simple-protocol message and **was** atomic. That is why the headers say what they say. 7.8.0 extended the same fix to shadow replay (prisma-engines #5799) |
| Prisma docs, [Patching and hotfixing](https://www.prisma.io/docs/orm/prisma-migrate/workflows/patching-and-hotfixing), "Failed migration" | The docs never promise a transaction. They list "The migration process stopped unexpectedly" as a cause and tell you to "manually revert the completed steps" before `--rolled-back` |
| `apply_migrations.rs` (`PE/schema-engine/commands/src/commands/`) lines 64-67, 81-89 | The `_prisma_migrations` row is inserted **before** the script runs. `logs` is written only if the engine is still alive to catch the error. A killed process leaves `finished_at` NULL and `logs` NULL, which is exactly the Railway row |
| `postgres.rs` lines 363-385; `apply_migrations.rs` line 20 | `migrate deploy` holds `pg_advisory_lock(72707369)` and waits up to 10 s for it. Two deploys on one database **cannot run their migrations at the same time**. The incident was therefore a killed first run, not two runs at once |

**The driver adapter does not matter here.** `prisma.config.ts:13-21` sets only `datasource.url`, so the CLI uses the native schema engine. The Windows package pins the same native engine (`PRISMA_SCHEMA_ENGINE_BINARY`, `deploy/windows/AccucutOps.psm1:1136`). `@prisma/adapter-pg` is used by the runtime client only. The engine's WASM path (`.../postgres/connector/wasm/mod.rs:89-95`, `execute_script`) is not used.

**Our tests hid this.** The integration tests that replay a migration file run it with `<client>.query(file)` (for example `tests/integration/masters/customer-short-name-migration.test.ts:87`; `tests/support/scratch-database.ts:94`). node-postgres sends the whole text as **one** simple-protocol message, which PostgreSQL runs as one implicit transaction ([PostgreSQL 17, protocol 55.2.2.1](https://www.postgresql.org/docs/17/protocol-flow.html#PROTOCOL-FLOW-MULTI-STATEMENT)). So the tests were atomic and Prisma is not. Four tests even state the false premise in their names: `estimate-quoted-ignored-migration.test.ts:69`, `estimate-status-prepared-migration.test.ts:54`, `customer-short-name-migration.test.ts:58` and `task-subject-migration.test.ts:55` ("no BEGIN ... so Prisma wraps it").

## 2. The 31 migrations (`prisma/migrations` holds 31 folders plus `migration_lock.toml` and `.gitkeep`, not 32)

Statements are top-level statements, counted with comments, strings and `$$` bodies skipped. **No file has an explicit transaction.** All 10 `BEGIN` matches, in 9 files, are PL/pgSQL bodies (a function or a `DO` block). This confirms QA's reading. The brief's two examples were wrong: in `20261122100000` line 34 is a `DO` block, and in `20261123130000` lines 7 and 10 are a comment (the hand rollback recipe). **Only one non-transactional statement exists:** `ALTER TYPE ... ADD VALUE` in `20261123150000`. On PostgreSQL 12 and later it is allowed inside a transaction block, as long as the value is not used before commit ([ALTER TYPE notes](https://www.postgresql.org/docs/17/sql-altertype.html)). No file uses `CONCURRENTLY`, `VACUUM`, `CREATE DATABASE` or `ALTER SYSTEM`. So a `BEGIN`/`COMMIT` wrap would be safe for every file, but section 3 says not to edit them.

| Migration | Stmts | Header claims one transaction | What a partial run can leave (data-changing statements in **bold**) |
|---|---|---|---|
| 20261103080000_config_versions | 6 | no | table without its append-only REVOKE/triggers |
| 20261104100000_users_and_login_throttles | 9 | no | tables without grants |
| 20261104100100_config_versions_created_by_foreign_key | 1 | no | none (one statement) |
| 20261104120000_login_throttles_created_at | 1 | no | none |
| 20261106090000_audit_log | 7 | no | audit table without its immutability REVOKE and triggers |
| 20261106182200_process_items | 8 | no | table without its **system rows (INSERT)** or grants |
| 20261108100000_materials | 10 | no | table without its CHECKs or grants |
| 20261110040000_exchange_rates | 6 | no | table without its CHECKs or grants |
| 20261110120000_treatments | 7 | no | table without its **system rows** or grants |
| 20261111120000_customers | 15 | no (line 54 describes the app's transaction) | tables without their FKs, indexes or grants |
| 20261113120000_tasks_and_estimates | 29 | no (line 8 is about the task service) | tables without their FKs, indexes or grants |
| 20261114120000_calculations | 26 | no | tables without their triggers or grants |
| 20261114130000_estimate_nodes | 13 | no | table without its trigger |
| 20261114140000_not_applicable_entries | 9 | no | **rows updated or inserted** without the guard trigger |
| 20261114150000_part_images | 15 | no | table without its triggers |
| 20261115090000_job_runs | 6 | no | table without grants |
| 20261115100000_job_runs_backup_grant | 1 (`DO`) | no | none |
| 20261116120000_approvals | 24 | no | table without its FKs or freeze triggers |
| 20261116140000_approvals_freeze_acts | 3 | no | changed function without its new columns |
| 20261118120000_email_outbox_and_settings | 17 | no | tables without their **settings row** or REVOKE |
| 20261119120000_prune_heartbeat_runs | 5 | no | function without its REVOKE |
| 20261120120000_config_checkpoints | 10 | no | table without its triggers or **first row** |
| 20261121120000_password_reset_tokens | 7 | no | table without its REVOKE |
| 20261121160000_expire_unsent_assignment_mail | 1 (**UPDATE**) | no | none |
| 20261122100000_customer_short_name | 6 | **yes, line 3** | nullable column, partly **backfilled**, not yet NOT NULL or unique |
| 20261122110000_task_subject_title_required | 8 | **yes, line 3** | nullable column, **backfilled**, without NOT NULL or CHECKs |
| 20261123100000_estimate_status_prepared | 1 | no (line 4: "One statement") | none |
| 20261123130000_estimate_downloads | 10 | no (lines 6-10 are a manual recipe that is correctly wrapped) | table without its triggers or grants |
| 20261123140000_estimate_node_kind | 5 | **yes, line 4** | enum and nullable column, partly **backfilled** |
| 20261123150000_estimate_status_quoted | 1 (`ADD VALUE`) | **yes, lines 4-5** (says Prisma runs "each migration file in one transaction") | none. The file is still right to stand alone: see 5 (c) |
| 20261123160000_estimate_quoted_ignored | 8 | **yes, line 21** | columns without FKs or CHECKs: **the Railway incident** |

25 files hold several statements and 6 hold one. The rows that matter most are the ones that leave a table **without its REVOKE, trigger or CHECK**: if someone then runs `migrate resolve --applied`, the database silently loses an integrity or access rule (NFR-002, audit immutability).

## 3. The fix

**(a) Do not edit any of the 31 files, not even a comment.** Prisma stores the SHA-256 of each file (`PE/schema-engine/connectors/schema-connector/src/checksum.rs:43-47`; CRLF and LF are treated as equal, `:21-23`). Under 7.10.1, an edited applied file does this:

| Command | Against a database that applied the file (demo, Windows rehearsal, Railway) | Source |
|---|---|---|
| `migrate deploy` | **Nothing, silently.** It matches folders to rows by name only and never compares checksums. It refuses only on a row with `finished_at` and `rolled_back_at` both NULL (P3009) | `apply_migrations.rs:26-45, 32, 107-115` |
| `migrate status` | The engine finds the edit (`diagnose_migration_history.rs:95-103`), but the CLI never prints it: "Modified since applied only relevant when using dev, they are ignored for deploy". It exits 0 if nothing else is wrong | `prisma/prisma` 7.10.1 `packages/migrate/src/commands/MigrateStatus.ts:115-116, 146-238` |
| `migrate dev` (developer databases only) | "The migration `<name>` was modified after it was applied." The command then **asks to reset** the database (all data lost) | `dev_diagnostic.rs:71-73` |
| CI | No effect: every job migrates an empty `postgres:17` service from scratch | `.github/workflows/ci.yml:277-280, 483-484`; `nightly.yml:155, 337, 557` |

An edit does no good where the file is already applied, does harm in `migrate dev`, and breaks the rule "never edited after being applied" (architecture 5.6). Prisma's [migration histories](https://www.prisma.io/docs/orm/prisma-migrate/understanding-prisma-migrate/migration-histories) page says the same: "you should not edit or delete a migration that has already been applied". The only databases that would gain are **empty** ones on a first install, and they are safe already (section 4).

**(b) Not a new migration.** A new migration cannot change how earlier files ran, and every database that finished them is whole. There is nothing to repair.

**(c) Every NEW migration file wraps itself:** `BEGIN;` as its first statement and `COMMIT;` as its last. The split statements go one after another on one connection (`native/mod.rs:152-160`), so the file is one transaction under 7.10.1. It is also one transaction under the parser fallback, because PostgreSQL honours explicit transaction control in a multi-statement message. One known cost: on a failure, Prisma writes the `logs` column on the same connection (`sql_migration_persistence.rs:118-124`). Because the transaction is aborted, that write fails with `25P02 current transaction is aborted`, and that error replaces the real one in the output. **Nothing of the file is committed.** To see the real error, run the file on a copy with `psql -v ON_ERROR_STOP=1 -f migration.sql`. The exception: a statement that cannot run in a transaction (`CREATE INDEX CONCURRENTLY`, and similar) goes **alone** in its own file, with the first line `-- non-transactional: <reason>`.

**(d) No guard script now.** Prisma's P3009 check is already the guard (`apply_migrations.rs:32`). A second script would add one moving part to three install paths during hardening, and it would still not prevent a partial file. Single-flight control and a runbook (section 4) are what is missing. **The safe option: (a) + (c) + section 4.**

## 4. Install paths and their single-flight control

| Path | Exposed? | Single-flight control |
|---|---|---|
| **Windows install** (`install.ps1:1024`) | **Low.** The database is new and empty. On an error, `Undo-AccucutInstallDatabase` drops the database and roles that the run created (`install.ps1:870-893`). If the window is closed or the server restarts, the next run refuses with "drop it and the roles ..., then run this again" (`:1003`), and the folder check refuses until the folder is removed (`:334`) | An exclusive lock file `<Root>\deploy.lock` (task T4) |
| **Windows update** (`update.ps1:775`) | **Yes, for every migration after the 31**: none today, the first one after G8. It **can** be interrupted mid-migration: the window can be closed, Ctrl+C pressed, the power can fail or Windows Update can restart the server. No script can prevent that. On an error, the previous release restarts on the partly migrated database (`:777-783`), and every later update stops at P3009. On a kill, the services stay stopped until a restart, then the old release runs. **No data is lost:** the release backup was taken first (`:14, 604`), and migrations only add. The rule in (c) makes the partial state impossible for new files | Same lock file across install, update and restore. A README section "If an update stopped during the migrations" (task T5) |
| **Windows restore** (`AccucutOps.psm1:3301`) | **No.** It migrates a new database before the swap. The live one is untouched | Same lock file |
| **H1 web host** (hosting-h1-dual-target.md section 3, FR-091 row: a release job in a GitHub deploy workflow) | **Yes,** on updates, as for Windows. A first install is on an empty database | The deploy workflow's `concurrency` group must use `cancel-in-progress: false`. With `true`, GitHub cancels a running job, which reproduces this incident. Without it, only a *pending* run is replaced ([GitHub docs](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/control-the-concurrency-of-workflows-and-jobs)). CI's `cancel-in-progress` (`ci.yml:43`; `nightly.yml:86`) is harmless only because its databases are thrown away |
| **Railway preview** | **Yes:** the incident. Railway's docs say a pre-deploy command "will not be retried" if it fails, but do not say what happens to one that is running when a newer deploy starts ([pre-deploy](https://docs.railway.com/guides/pre-deploy-command), [deployments](https://docs.railway.com/reference/deployments)) | One deploy at a time: railway-preview-guide.md section 4 and section 9 |

**QA's Sev-1 question.** Yes, `install.ps1` and `update.ps1` can be interrupted mid-migration. For go-live, the exposure is the install path, which cleans up after itself or refuses with clear steps. For updates, the exposure starts with the first migration after G8. No data is lost, and a backup always exists. Severity is QA's call. The architect's view is that this fits Sev-2 (a workaround exists, with no loss or exposure), provided T1 and T4 land before the first post-G8 migration.

## 5. Header errata (recorded here and in architecture 5.6, not in the files)

(a) The headers of `20261122100000` (line 3), `20261122110000` (line 3), `20261123140000` (line 4) and `20261123160000` (line 21) say "Prisma runs the file in one". **Wrong since Prisma 7.4.0:** each statement commits on its own. (b) `20261123150000` lines 4-5: the same mistake. (c) Its design still stands. In a new file wrapped by rule (c), a value added by `ADD VALUE` cannot be used before `COMMIT`, so the value goes in its own file and its users go in the next. (d) The rollback notes' "a failed deploy was rolled back" means: **the statements before the failing one stayed committed.** Use section 6 of the Railway guide.

## 6. Developer task list (one story, fast-track critical: "anything that can lose or corrupt data")

| # | Files | Change | Test |
|---|---|---|---|
| T1 | `tests/unit/migration-transactions.test.ts` (new) | Hold the frozen list of the 31 names at e4d7e6dd, each with the SHA-256 of its text after CRLF→LF. For each frozen file: the hash must match (enforces "never edited"). For every other folder: the first top-level statement is `BEGIN;`, the last is `COMMIT;`, and none in between is `BEGIN`/`COMMIT`/`ROLLBACK`. Otherwise the file is exactly one statement, and its first line starts `-- non-transactional:`. No new file may contain "Prisma runs the file in one" | Itself. Add a fixture string for each refusal |
| T2 | `tests/integration/migrations/prisma-deploy-transaction.test.ts` (new) | Uses an empty scratch database (`tests/support/scratch-database.ts`) and a temp folder with an invented two-statement migration and a temp `prisma.config.mjs` pointing at it. Runs the **real CLI** (`node node_modules/prisma/build/index.js migrate deploy --config <tmp>`) with `MIGRATE_DATABASE_URL` set. (i) The file without a wrap, whose second statement fails: the first statement's object **exists**. This pins Prisma's behaviour, and the test fails if an upgrade changes it. (ii) The same file wrapped: nothing exists, the row has `finished_at` NULL, then `migrate resolve --rolled-back` and a fixed file deploy cleanly | Itself |
| T3 | The four test names in section 1, and the "as `prisma migrate deploy` does" comments (`customer-short-name-migration.test.ts:13`, `estimate-status-prepared-migration.test.ts:13`, `not-applicable-migration.test.ts:16`, `task-subject-migration.test.ts:13`, `settings.test.ts:267`) | Correct the wording only; the assertions stay | Existing tests stay green |
| T4 | `deploy/windows/AccucutOps.psm1` (new exported function; add it to the list at `:3438`), `install.ps1`, `update.ps1`, `restore.ps1` | `Enter-AccucutDeployLock`. If it is held: "Another install, update or restore is running. Wait for it to finish. Nothing was changed." Take it right after the module loads and before any backup or change, and release it in `finally`. Keep it outside the byte-identical trust block (`update.ps1:51`). **v0.2 (security review, MEDIUM):** a lock **file**, not a named mutex. Any account with SeCreateGlobalPrivilege, including service accounts, could create `Global\AccucutDeploy` first and block every update and restore; an ACL and owner check would only detect that. The file is `<Root>\deploy.lock` (`Get-AccucutPaths` gains `DeployLock`; it lives in the root, not `config`, because the install takes the lock before it creates `config`, `install.ps1:989`). The root is Administrators and SYSTEM only (`install.ps1:336-345`), so no one else can create or open the file. Open it with `[System.IO.FileStream]::new($path, 'OpenOrCreate', 'ReadWrite', 'None', 1, 'DeleteOnClose')` (Windows PowerShell 5.1 / .NET Framework 4.x). Refuse first if the path is a reparse point. A sharing violation (`IOException`, `HResult` -2147024864) gives the message above; any other error gives "The deploy lock '<path>' could not be opened: <message>. Nothing was changed." `Exit-AccucutDeployLock` disposes the stream in `finally`, which deletes the file. It is idempotent: dispose only, so a second call does nothing. **Install's failure path:** `Remove-AccucutInstallRoot` runs `rd /s /q` on the root (`install.ps1:1116, 1146`) while the lock is open, and `FileShare.None` would make that delete fail. So `Invoke-AccucutInstall` takes `-DeployLock` and calls `Exit-AccucutDeployLock` right before `Remove-AccucutInstallRoot`; the outer `finally` (`:1182`) then does nothing. Do not add `FileShare.Delete`: it would let another run delete and recreate the file and hold its own lock. Nothing else touches the root's own files: update rolls back `services` and `config` entries, restore swaps databases, and pruning is in `releases`. `ci/assert-install.ps1:167` sees no lock after a run. No owner check is needed, because the trust checks prove the root is Administrators-only before the module loads. **A root made by someone else first is already covered, before the lock, and the install never adopts or re-ACLs a root.** The first half refuses any existing root, whoever owns it (`install.ps1:648` → `:334`). It creates the root with its admin-only ACL in one call (`:345`), and access is checked when a handle is opened, so no one else can open a file in it. A folder slipped in between `:334` and `:345` is refused by the exact owner and ACL check (`:347-353`), and nothing in it is removed. The second half checks the root's owner, protection and entries (`Assert-AccucutTrustedPath -ProtectedRoot`, `:1172` → `:264`, whose message names the owner SID) before the module loads (`:1174`) and before the lock (`:1177`). Add one Pester case to `install.Tests.ps1`: with a foreign owner on the root, the second half throws `*is owned by S-1-5-21-*` and `Import-AccucutTrustedModule` and `Enter-AccucutDeployLock` are never called. Rehearsal line: on a throwaway server, as a standard user, create `C:\Accucut` before the install. `install.ps1` must stop with "already exists ... Nothing was changed". An administrator then removes the folder (sign the user out first if they hold a handle in it) or installs with another `-Root`. **No stale lock:** when a process is killed, Windows closes its handle and deletes the file; a file left by a power cut has no handle, so the next `OpenOrCreate` takes it. The mutex's abandoned-lock warning goes, because recovery is P3009 and T5 | Pester (`AccucutOps.Tests.ps1`, with a temp folder as the path): an open `FileShare.None` stream makes the call stop with the message; a leftover file with no handle is taken; a child `powershell.exe` holding the lock and then killed leaves the lock free and the file gone; the three scripts stop with nothing changed. **"Held by a non-admin" goes to the rehearsal checklist:** as a standard local user, opening `C:\Accucut\deploy.lock` must fail with access denied, and `update.ps1` must then run normally |
| T5 | `deploy/windows/README.md`, under "Update" | "If an update stopped during the migrations (P3009)": the Windows form of Railway guide section 6 (psql as `accucut_owner`, password typed at the prompt), or a restore of the release backup | n/a (docs) |
| T6 | none | New migrations from now on follow rule (c) | T1 |

Size: about 1 to 1.5 developer-days. T2 needs the CLI on the CI runner; it is already installed by `npm ci`.
