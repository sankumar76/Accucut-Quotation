# ADR-025: A bound on a migration's lock wait (`lock_timeout` 5 s in every new file) and a read-only pre-flight that names the session in the way

| Field | Value |
|-------|-------|
| Status | **Accepted** 2026-12-23 by master's view DL-951, with conditions C1 to C3 on its story (Jira AQP-667). Proposed earlier the same day. **As built (2026-12-26): built in #1197 (AQP-667), merged as `2060a915`; the hosted preview guide's section 4 and hosting section 12.2 row 20 carry the pre-flight (architecture 0.92).** **2026-12-27: on the hosted target the pre-flight is suspended pending AQP-688 (DEF-243):** its first step exits 1 there, so the hosted pre-deploy uses the old command until the fix (architecture 0.95). The fix, #1235 (`f15a1c36`), waits for the connection and prints a `Diagnostic` line (note under Decision 3). ~~The suspension stays pending the hosted re-try (AQP-688) (architecture 0.96).~~ **The suspension was lifted on 2026-12-27, after the hosted re-try passed on `f15a1c36`; the #1197 command is in use on the hosted target again. The cause is unproven (the pass came on the first attempt), and the `Diagnostic` line is in place (architecture 0.97).** DL-951 (4) (a): the NFR-012 driver below holds for the lock **wait** only; how long a file then holds a lock is set by that file's sizing (Decision 2) |
| Date | 2026-12-23 |
| Deciders | solution-architect; master (to log); the delivery lead (scheduling) |
| Related | DEF-239 (the incident, `docs/07-qa/defects/DEF-239-*.md`); DEF-163 (Jira AQP-527, GitHub #898) and the migration transaction rule (#901, `migration-transactions-note.md`); the deploy lock (#903, `Enter-AccucutDeployLock`); FR-091 (install and update); NFR-012 (availability), NFR-013 (recovery); ADR-015 (Windows runtime), ADR-021 (two deploy targets); `hosting-h1-dual-target.md` sections 12.2 and 13; `data-move.md`; architecture sections 3 (`db` row), 5.6, 9.7 and 9.9 |
| Code read | Records worktree `docs/AQP-1-records-u` at `0ef0f440`: `prisma/migrations/20261222120000_customer_master_details/migration.sql`; `tests/unit/migration-transactions.test.ts`; `tests/integration/migrations/prisma-deploy-transaction.test.ts:151-174`; `src/server/repositories/prisma-client.ts:40-85`; `deploy/windows/AccucutOps.psm1:1172-1199` (`Invoke-AccucutMigration`); `deploy/windows/update.ps1:767-784, 828`; `deploy/windows/README.md` (P3009 section); `railway-preview-guide.md` section 4 (pre-deploy row) |

## Context

**The incident (DEF-239, 23 Dec 2026, hosted preview).** A read-only check was pasted into the provider's web query screen as `BEGIN READ ONLY; <query>; ROLLBACK;`. The screen ran the statements one at a time, and the `ROLLBACK` did not reach the session that ran `BEGIN`. That session stayed `idle in transaction` and kept its `ACCESS SHARE` lock on `customers`. The deploy then ran `20261222120000_customer_master_details`. Its first statement after `BEGIN;` is `ALTER TABLE "customers" ADD COLUMN ...`, which needs `ACCESS EXCLUSIVE`. It waited about 30 minutes, until the delivery lead ended the idle session with `pg_terminate_backend`. No data changed. QA has fixed the check sheet: web screens now get only the plain query.

**What the incident shows about the design, not about the sheet.**

1. **Nothing bounds a migration's lock wait.** `lock_timeout` is PostgreSQL's default (0, wait for ever) on every path. The owner role has no role setting, and the migrate URL carries no options. The app pools set `statement_timeout` and `idle_in_transaction_session_timeout` as start-up parameters (`prisma-client.ts:40-85`), but `prisma migrate deploy` does not use those pools.
2. **A waiting DDL statement also stalls the portal.** A pending `ACCESS EXCLUSIVE` request sits in the table's lock queue, and every later statement on that table, a plain `SELECT` included, queues behind it. On the hosted target the old deployment keeps serving during the pre-deploy step. So any customer read in those 30 minutes would have queued behind the waiting DDL, then failed at the app's own 10 s `statement_timeout` (inferred from PostgreSQL's lock queue, not observed: nobody recorded the portal during the stall). On Windows the services are stopped before the migration (`update.ps1:767`), so only the update waits.
3. **The blocker was not the app.** App sessions already end after 30 s idle in a transaction (start-up parameter, architecture section 3). The session in the way was an ad-hoc tool. A setting on the app role would not have helped.
4. **Prisma hides the cause of a failure in a wrapped file.** Since DEF-163, every new file starts with `BEGIN;` and ends with `COMMIT;`. When a statement fails, Prisma writes its log row on the same, now aborted, connection. The CLI then prints `current transaction is aborted, commands ignored until end of transaction block`, not the real error (pinned by `prisma-deploy-transaction.test.ts:157-159`). A lock timeout alone would therefore fail fast, but its message would not be clear.
5. **A failure marks the migration as failed.** Prisma inserts the `_prisma_migrations` row before it runs the file. Any failure, a lock timeout included, leaves `finished_at` NULL, and the next deploy stops at P3009 until `migrate resolve --rolled-back` is run. For a wrapped file this is always safe, because nothing of the file was kept. It is still a manual step on each target.
6. **Applied files are frozen.** The 31 files at `e4d7e6dd` are frozen by hash. `20261204100000_task_folder_path_free_text` and `20261222120000_customer_master_details` are wrapped and already applied on persistent databases (the hosted preview, the demo copy). The rule "never edited after being applied" (section 5.6) covers them too, so none of these files can gain a new line.

## Decision Drivers

- **Fail fast and say why** (the brief, DEF-239): a blocked migration ends in seconds, the operator reads which session is in the way, and the next step is written down.
- **NFR-012:** a migration must not stall the live portal on the hosted target for longer than the app's own 10 s `statement_timeout`.
- **FR-091, ADR-021:** one mechanism on both targets (the Windows package and the hosted release job or pre-deploy step), and in every runner (CI, a hand run under the README's "Migrating by hand").
- **Never edit an applied file** (section 5.6; DEF-163 T1).
- **No new privilege and no change to existing databases' roles.** Every role change on the hosted and Windows databases needs a superuser and a rehearsal.
- **Simplest design that works:** each added part is justified below.

## Considered Options

### Where the bound is set

**A. In the file: `SET LOCAL lock_timeout = '5s';` right after `BEGIN;` (chosen).**
- Pros: the bound goes with the file to every target and every runner. It does not depend on how Prisma parses the URL or the environment. It is visible in review. A test can enforce it, as DEF-163's `BEGIN`/`COMMIT` rule already is. `SET LOCAL` ends with the transaction, so nothing leaks into Prisma's own bookkeeping.
- Cons: it is one line of boilerplate per file. Files that already exist cannot have it (they are frozen). A non-transactional file needs a session-level `SET` instead (Decision 1).
- Cost: one line per new file, and a test rule.

**B. `PGOPTIONS='-c lock_timeout=5s'` in the migrate command's environment.**
- Pros: no file change, and it covers frozen files too.
- Cons: `PGOPTIONS` is a libpq variable. Prisma's schema engine is a native Rust client, not libpq, and no Prisma documentation found says it reads `PGOPTIONS`. Unproven, and it could fail silently: the setting would simply be missing. It also has to be set again in three places (`Invoke-AccucutMigration`, the hosted step, the README's hand run).
- Cost: low, plus a spike to prove it, plus a test on every target.

**C. `options=-c%20lock_timeout%3D5s` in `MIGRATE_DATABASE_URL`.**
- Pros: no file change, and it covers frozen files.
- Cons: the Prisma documentation read (Context7, `/prisma/web`) does not list an `options` URL argument for the schema engine. Unproven for 7.10.1. The URL is a secret that the operator edits by hand on each target (`migrate.env` on Windows, a service variable on the hosted target), so the setting can drift without anyone seeing it. A pooler can refuse start-up parameters (`08P01`, hosting section 13).
- Cost: low, plus a spike, plus a per-target check.

**D. `ALTER ROLE accucut_owner IN DATABASE <db> SET lock_timeout = '5s'`.**
- Pros: no file change, and it covers frozen files and hand `psql` sessions as the owner.
- Cons: the setting lives in each database, not in the repository. Every existing database needs a role change, and the change must be added to `create-roles.psql` and its hosted no-superuser variant (spike S-3). The rule in hosting section 13 keeps time limits off the owner on purpose. It would also apply to the owner's hand recovery work and to `ensure-seed-version`, where nobody chose it.
- Cost: medium. A rehearsal on each target.

**E. No bound; runbook only (QA sheet section 7).**
- Pros: no change at all.
- Cons: the next stray transaction hangs the next deploy again, and on the hosted target it stalls the portal for that long. The operator must already suspect a lock to find the runbook.

### How the operator learns the cause

**M1. A read-only pre-flight before `migrate deploy`, and the same query as a report after a failed deploy (chosen).** One small script, shared by both targets. It refuses **before anything is written**: no `_prisma_migrations` row and no P3009. Prisma's masked error (context point 4) gets a plain explanation beside it.

**M2. A watcher that runs beside `migrate deploy` and calls `pg_blocking_pids` on the migration's backend while it waits.** It is precise, but it needs a second process running beside the deploy on each target, with its own life cycle. With a 5 s bound the wait is too short to need it. Rejected.

**M3. Grant `pg_read_all_stats` to the owner, so the pre-flight can read other roles' `state` and `xact_start` directly.** This is a role change on every existing database by a superuser (the same cost as D). The pre-flight can do without it by sampling (Decision 3). Rejected.

### `idle_in_transaction_session_timeout`

**I1. No new setting (chosen).** The app role already gets 30 s through its start-up parameters on every direct or session-mode path. Hosting section 13's role floor covers the transaction-pooler case. Neither would have caught DEF-239's session.

**I2. `ALTER DATABASE <db> SET idle_in_transaction_session_timeout` for every role.** This would have ended the stray session. But it would also end a person's deliberate interactive recovery transaction in `psql` while they read output (the README's P3009 Way B and the CR-01 runbook are run by hand). A `pg_dump` held back by its encryption pipe sits idle inside its transaction and could be cut. Hosting section 13 keeps it off `accucut_backup` and `accucut_owner` for the same reasons. Rejected.

**I3. Set it only on the role the provider's web screen connects as.** That role belongs to the provider, may be a superuser, and is not under the repository's control. Its tool may send its own value. Rejected. The pre-flight covers the case on every target.

## Decision

1. **Every new migration file bounds its lock waits at 5 s.**
   - A wrapped file: its second statement, right after `BEGIN;`, is exactly `SET LOCAL lock_timeout = '5s';`.
   - A `-- non-transactional:` file (for example `CREATE INDEX CONCURRENTLY`, or `ALTER TYPE ... ADD VALUE` standing alone): exactly two statements, `SET lock_timeout = '5s';` and then the one statement. The session setting stays on Prisma's connection for the rest of that run. That is harmless: every later new file sets its own value, and only empty databases run the frozen files.
   - Another value needs an architect ruling, recorded in the test's allow-list with its reason. No such case exists today.
   - **Why 5 s.** It is under the app's 10 s `statement_timeout`. App statements that queue behind the waiting DDL are held at most about 5 s and do not fail on their own limit. App transactions take milliseconds, and the pre-flight (point 3) has already refused any transaction that stayed open for 10 s. A shorter bound would trip more often on a busy moment, and each trip costs a manual `resolve --rolled-back`.
2. **No `statement_timeout` for migrations by default.** A wrapped file is atomic, so a slow file is not a broken file. A blanket limit would turn a correct but slow migration on a larger customer database into a failed deploy, with the masked error. Long-running statements are dealt with when the file is sized, as the CR-04 header already does for `idx_audit_log_object`. A statement that rewrites a table, backfills, or builds an index on a table expected above about one million rows gets the architect's review. Its author may add `SET LOCAL statement_timeout = '<n>'`, with the reason in the header.
3. **A read-only pre-flight runs immediately before `prisma migrate deploy` on both targets:** `scripts/migrate-preflight.ts`, bundled for Windows as `migrate\migrate-preflight.mjs` next to `ensure-seed-version.mjs`.
   - It connects with `MIGRATE_DATABASE_URL` through `createPrismaClient('script', ...)`, so the scripts pool's limits apply.
   - It reads `pg_locks` (granted `relation` locks in the current database, other pids) joined to `pg_stat_activity` (`pid`, `usename`, `application_name`; these are visible to the owner without extra privilege).
   - It leaves out its own pid and autovacuum workers, which give way to a lock request by themselves.
   - **Sampling, no privilege needed.** It samples once a second. If a sample is empty, it passes at once (the usual case, 0 s). If the same `(pid, virtualtransaction)` is in every sample for 10 s, it **refuses** with exit code 3. The longest it adds is 10 s.
   - It never prints query text or values: only pid, role, application name and table names.
   - It never ends a session. Ending one stays a person's decision (DEF-239 step 3).

   The refusal reads:

   ```
   MIGRATIONS NOT STARTED. Nothing was changed.
   Another database session has kept a transaction open for at least 10 seconds while it holds locks, and a migration would have to wait for it:
     pid <pid>   role <role>   application "<application_name>"   tables: <table>, <table>
   What to do: find who opened it. Most often it is a query screen or psql left inside a transaction, or a backup that is running.
   Ask them to finish it (COMMIT or ROLLBACK, or close the tool). If no one owns it, the database administrator ends it with
     SELECT pg_terminate_backend(<pid>);
   Then run the update again. (ADR-025)
   ```

   **Note (2026-12-27; AQP-688 / DEF-243, #1235 merged as `f15a1c36`; QLT-03 of its focused review).** If the connection fails on the network, the pre-flight retries it every second for about 12 s, 16 s at most, with a 5 s cap per attempt. Only transient network codes are retried. A wrong password, a TLS or certificate error, a missing database and `57P03` fail at once. The first lock reading is tried once more after a network failure. On a failure, one extra line, `Diagnostic: step connect | lock reading | migration history`, gives the error's class and code only, never its message, host or URL. On a pass after a retry, one extra stdout line says which attempt answered. The exit codes, the operator messages and the refuse-or-go rule are unchanged. On Windows (a local `127.0.0.1` install), a stopped PostgreSQL now fails after about 12 s instead of at once. ~~The hosted suspension (Status) stays in force, pending the hosted re-try (AQP-688).~~ **Lifted on 2026-12-27:** the DL's hosted re-try passed with the #1197 command on app code `f15a1c36`, and the old hosted command is no longer used. It passed on its first attempt, so the cause of DEF-243 is unproven, and the `Diagnostic` line is in place for a recurrence.

4. **After a failed `migrate deploy`, the same script runs with `--report`.** It takes one sample, without waiting, and also reads the failed row of `_prisma_migrations`. Its output is printed after Prisma's:

   ```
   THE MIGRATIONS STOPPED at <migration_name>.
   If Prisma's message is "current transaction is aborted, commands ignored until end of transaction block", the real cause is hidden (DEF-163).
   Two causes are common: a lock wait longer than 5 seconds, or a statement that failed.
   Sessions holding locks now: <one line per session as above | none>
   Every migration file since DEF-163 runs in one transaction, so nothing of this file was kept.
   Next: if a session is listed, end it as above. Then clear the failed mark (prisma migrate resolve --rolled-back <migration_name>;
   on the Windows server, follow the README section "If an update stopped during the migrations (P3009)", Way B) and run the update again.
   If no session is listed, find the failing statement on a copy of the database (same README section).
   ```

   The deploy step does **not** run `migrate resolve` by itself. An automatic change to the migration history in the deploy path is a critical change under CLAUDE.md section 9 item 2. With the pre-flight in place, the manual case is rare: a lock taken in the seconds between the pre-flight and the statement, or a real failure.

   **Note (2026-12-27; comes with #1230, QLT-04 of the #1199 review, pending merge).** "One sample" changes to two readings 1 s apart. The report lists only a session that is in the same transaction in both readings, and prints "none" at once if the first reading is empty. On the hosted target the old release keeps serving during the step, so a single reading could catch the portal's own pool inside a short statement and tell a person to end it. **Remaining limit:** a portal transaction longer than 1 s shows in both readings and is listed. Check a listed session's role and application before ending it.
5. **Frozen files are not touched.** The rule applies to folders that are not on `master` when the implementing story merges. The story adds the two later applied files, `20261204100000_task_folder_path_free_text` and `20261222120000_customer_master_details`, to the hash freeze (33 files). Any migration still in a draft pull request when the story merges (CR-03's, for example) adds the line before it is marked ready. An exemption for one of the frozen files costs nothing in practice:
   - The 31 files run only on empty databases (a first install, a restore into a new database, CI).
   - The two later files are applied on every persistent database the project knows of.

   No lock wait is possible on an empty database, and the pre-flight still runs before them.
6. **Both targets.**

   | Target | Where it goes | What the operator sees |
   |---|---|---|
   | Windows install, update and restore (`Invoke-AccucutMigration`, `AccucutOps.psm1:1172`, under the deploy lock #903) | Pre-flight, then `migrate deploy`, then (on failure) `--report`, all inside the one function. `update.ps1` is not edited, so its byte-identical trust block (`update.ps1:51`) is untouched. A refusal throws. The update's existing path then restarts the previous release (`update.ps1:777-783`) | The refusal or report text in the update log and window, then "release `<old>` is running again" |
   | Install and restore on a new, empty database | The same function. The pre-flight passes at once | Nothing new |
   | Hosted pre-deploy step (preview) and the H1 release job (hosting section 12.2, row 20) | The same order. For the preview, the pre-deploy command becomes, in effect: `sh -c 'node <tsx> scripts/migrate-preflight.ts && { npx prisma migrate deploy \|\| { node <tsx> scripts/migrate-preflight.ts --report; exit 1; }; } && node <tsx> scripts/ensure-seed-version.ts'`. `<tsx>` stands for the flags of today's command; the exact form is the developer's. If the step fails, the old deployment keeps serving | The refusal or report text in the pre-deploy log |
   | CI and nightly (`ci.yml:280, 485`; `nightly.yml:155, 337, 557`) | No pre-flight. They migrate empty service databases. The `SET LOCAL` line is harmless there | Nothing new |
   | `data-move.md` (dump and restore into a new database, no `migrate deploy` on the target) | Not affected. If a source-side `pg_dump` overlaps an update, the pre-flight names it (`application_name` `pg_dump`) | The refusal |
7. **Web query screens** (operator rule, already in QA's corrected sheet): run read-only checks as plain single `SELECT` statements, never wrapped in `BEGIN READ ONLY ... ROLLBACK` on a screen that sends statements one at a time.

## Consequences

- **Positive.**
  - DEF-239's case would have ended within about 10 s with a refusal naming the pid, with nothing changed and no P3009.
  - A lock taken after the pre-flight costs at most 5 s of waiting, on the migration and on the live portal.
  - One script and one line per file cover both targets and every runner.
  - No role, URL or database setting changes anywhere.
- **Negative, accepted.**
  - Each new file carries one more line (the test enforces it).
  - The frozen files have no bound (harmless, point 5).
  - A deploy can take up to 10 s longer when a long transaction is present, which is the point.
  - A lock timeout after the pre-flight still leaves P3009, cleared by hand.
  - The pre-flight sees only locks that are already held. It cannot foresee a session that starts after it.
  - A `-- non-transactional:` `CREATE INDEX CONCURRENTLY` that times out leaves an INVALID index. Its recovery is `DROP INDEX CONCURRENTLY IF EXISTS <index>;` and then `resolve --rolled-back`. The story writes this into the README.
- **Follow-up actions (owners).**
  - The implementing story below (developer, scheduled by the orchestrator).
  - QA adds the pre-flight messages to sheet section 7 (qa-engineer).
  - When the story merges, the architect updates the pre-deploy row in `railway-preview-guide.md` section 4 and hosting section 12.2 row 20 (d), the staging proof. They are not changed now, so they do not describe a command that does not exist yet.

## Implementation (for the orchestrator to schedule)

**One story or tech-debt item:** "Bound migration lock waits and name the blocker (ADR-025, DEF-239)". It falls in the fast-track critical class (the deploy path, CLAUDE.md section 9 item 2), so it needs one combined review. It should land before the next migration that changes a table with rows on a persistent database (CR-03's is the likely first).

| # | Files | Change | Test | Hours |
|---|---|---|---|---|
| T1 | `tests/unit/migration-transactions.test.ts` | Add `20261204100000_task_folder_path_free_text` and `20261222120000_customer_master_details` to the frozen names and hashes (31 → 33; rename the `describe` titles). For every other folder: a wrapped file's second statement is `SET LOCAL lock_timeout = '5s'` (case and spacing normalised). A non-transactional file is exactly `SET lock_timeout = '5s'` followed by one statement. An allow-list of `{ name, value, reason }`, empty today | A fixture for each new refusal (missing line, wrong value, line in the wrong place, non-transactional without it) and each acceptance | 2 |
| T2 | `tests/integration/migrations/prisma-deploy-transaction.test.ts` | New case (iv), with the real CLI on a scratch database. A holder client runs `BEGIN; SELECT` on the probe table and stays idle. A wrapped scratch file (`SET LOCAL lock_timeout = '1s'`, then `ALTER TABLE` on that table) exits non-zero in under 15 s. Nothing is committed and the row is unfinished. After the holder's `ROLLBACK` and `resolve --rolled-back`, the file deploys | Itself. It pins that a lock timeout shows Prisma's masked error | 2 |
| T3 | `scripts/migrate-preflight.ts` (new); `tests/integration/migrations/migrate-preflight.test.ts` (new); a unit test for the message builder | Decision 3 and 4: the two modes, exit codes 0, 3 and 1 (cannot connect), the exact texts, no query text or values printed | (a) A holder idle in a transaction for 10 s: refused, pid and table named. (b) A holder that commits within 2 s: passes. (c) An empty database: passes in under 1 s. (d) `--report` names the failed row. (e) Output holds no query text | 4 |
| T4 | `scripts/package-windows.ps1` (bundle `migrate-preflight.mjs`); `deploy/windows/AccucutOps.psm1` `Invoke-AccucutMigration`; `deploy/windows/tests/AccucutOps.Tests.ps1` | Pre-flight, deploy, report on failure (Decision 6). A refusal throws with the script's text. The URL goes in the child environment only, as today | Pester: call order; a refusal never calls `migrate deploy`; a failed deploy calls `--report` and still throws | 2.5 |
| T5 | `deploy/windows/README.md` (P3009 section: the two texts, what to do, the `CONCURRENTLY` recovery); `docs/04-architecture/railway-preview-guide.md` section 4 and `hosting-h1-dual-target.md` 12.2 (architect, at merge); QA sheet section 7 (qa-engineer) | Docs | n/a | 1 |
| | **Total** | | | **11.5 h (about 1.5 developer-days; low 9, high 14)** |

## Verification

- CI: T1 in the unit stage. T2 and T3 in the integration stage (the scratch database support exists, `tests/support/scratch-database.ts`). T4 in the Windows Pester job.
- H1 staging proof (hosting section 12.2 row 20 (d)) gains one run: a session left idle in a transaction makes the release job refuse with the pid named, and nothing changes.
- Review this ADR at the H1 combined review (hosting row 17), or at once if a deploy is ever refused without cause. If refusals happen without cause, the 10 s sampling window is the value to revisit, not the 5 s bound.
