# Railway preview: one-page guide (temporary)

| Field | Value |
|-------|-------|
| Version | 0.5 (2026-12-27; 0.5 lifts the DEF-243 suspension. The AQP-688 re-try passed on app code `f15a1c36` (#1235), so the #1197 pre-deploy command is in use again. The old command is kept only as history in the DEF-243 row, and the cause is still unproven). Earlier: 0.4 (2026-12-27; 0.4 adds a section 4 row for DEF-243 (AQP-688): the #1197 command failed on the preview at its pre-flight step with exit 1, so the old pre-deploy command is in use again, the pre-flight is not in use here, and the #1197 command is suspended pending AQP-688). Earlier: 0.3 (2026-12-26; 0.3 sets the pre-deploy command in section 4 to the one from #1197 (AQP-667, ADR-025): a read-only migration pre-flight runs first. Section 4 also explains its two outcome messages, what to do for each, and why a deploy of an older commit fails harmlessly. Sections 2 and 7 correct "no backups": the portal's own backup does not run here, but the Postgres service may offer a manual backup. Earlier: 0.2 (2026-12-01) added "One deploy at a time" in section 4 and section 9, recovery from a failed pre-deploy, after DEF-163 / AQP-527 / #898) |
| Owner | solution-architect. **The delivery lead does every click in their own Railway account. Agents deploy nothing** |
| Status | A temporary preview for showing the portal. **It is not Hosting release H1**: H1's sign-off condition (ADR-021 entry criterion) is unchanged, and this guide does not move G8. Nothing here is a `web-host` target (ADR-021). It is today's code run as is |
| Code read | `master` 22f92ce0. File:line references below are at that commit. For the pre-flight in section 4 (v0.3): `master` at the #1197 merge `2060a915`: `scripts/migrate-preflight.ts`, `scripts/lib/migrate-preflight.ts` |

**Placeholders only.** The repository is public. Write no password, secret, real rate, customer name or real address into this file, Jira, GitHub or chat. `<owner-password>`, `<app-password>`, `<auth-secret>` and `<domain>` stand for values that you create and keep to yourself.

## 1. Project set-up

1. Create a new Railway project and pick one region for everything (ADR-021 PI-6, same region). Add **PostgreSQL** from Railway's database templates. Use version 17 if you get a choice (PI-4).
2. Add the app service from GitHub `sankumar76/Accucut-Quotation`, pinned to **`58a81e5ca1ee93569fb67ffaa1fa47d80955447c`** (short `58a81e5c`): the first `master` commit that contains #895, the cross-spawn security fix. Railway's dashboard deploys a branch, not a chosen commit, so use one of these:
   - **Exact pin (recommended):** make a fresh clone and run `git checkout 58a81e5c`. Then run `railway link` and `railway up` from that folder. Railway builds exactly that tree, and later pushes to `master` never redeploy it.
   - **GitHub source:** connect branch `master`, then turn **automatic deployments off** at once (service Settings). Check that the deployment shows `58a81e5c`. If `master` has already moved on, use the exact pin.
3. In the app service, go to Settings › Networking › **Generate Domain**. You get `https://<domain>`, which you need for `APP_ORIGIN`. Leave the **health check path empty**: see section 6.

## 2. Database roles (`deploy/db/create-roles.psql`)

Generate two passwords in hex, for example with `openssl rand -hex 24` in Git Bash: `<owner-password>` and `<app-password>`. Hex needs no escaping in a URL. The script reads everything through psql's `\getenv` (`create-roles.psql:22-28`), so no password goes on a command line. It needs psql 15 or later, run as a superuser. Railway's default `postgres` user is the superuser: confirm this with `\du` if you are unsure.

| Variable (psql session only, never on the app service) | Value |
|---|---|
| `DB_OWNER_PASSWORD` | `<owner-password>` |
| `DB_APP_PASSWORD` | `<app-password>` |
| `POSTGRES_DB` | the database name: `railway` unless Railway shows another (`PGDATABASE`) |
| `DB_OWNER_CREATEDB` | **Leave unset.** That is the production setting. `on` is only for `prisma migrate dev` (`:20-21, 27-28, 40-42`) |
| `DB_BACKUP_PASSWORD` | **Leave unset.** `accucut_backup` is then NOLOGIN (`:18-19, 33-38`). The portal's own backup (`deploy/windows/backup.ps1`, Windows target only) does not run on the preview. The Postgres service may offer a manual backup on its Backups tab, depending on the plan: check the dashboard |

**Way A: Railway's side.** Run `railway ssh` and choose the **Postgres** service. In that shell:
`cat > /tmp/roles.psql`, then paste the file as it is at `58a81e5c` and press Ctrl-D.
Then run `read -rs DB_OWNER_PASSWORD; read -rs DB_APP_PASSWORD; export DB_OWNER_PASSWORD DB_APP_PASSWORD`.
The container already holds the `PG*` connection variables and `POSTGRES_DB`, so next run `psql -v ON_ERROR_STOP=1 -f /tmp/roles.psql`.
Finish with `rm /tmp/roles.psql; unset DB_OWNER_PASSWORD DB_APP_PASSWORD`. Railway's web Data tab cannot run `\getenv`, so do not use it for this.

**Way B: your PC** (Git Bash, PostgreSQL client 15 or later). Take the host and port from the Postgres service's `DATABASE_PUBLIC_URL`. Then run `export PGHOST=<host> PGPORT=<port> PGUSER=postgres PGDATABASE=railway POSTGRES_DB=railway`, followed by `read -rs PGPASSWORD; read -rs DB_OWNER_PASSWORD; read -rs DB_APP_PASSWORD; export PGPASSWORD DB_OWNER_PASSWORD DB_APP_PASSWORD`. Then run `psql -v ON_ERROR_STOP=1 -f deploy/db/create-roles.psql` from the clone at `58a81e5c`. **Afterwards, remove the Postgres service's public TCP proxy.** The app uses only the private host.

Check with `\du`: you should see `accucut_owner`, `accucut_app` and `accucut_backup` (cannot log in).

## 3. App service variables (names and what to put; mark the secret ones as sealed)

| Variable | What to put | Evidence |
|---|---|---|
| `DATABASE_URL` | `postgresql://accucut_app:<app-password>@${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/${{Postgres.PGDATABASE}}`: the **app** role on the internal host | `src/lib/env.ts:105`; `src/server/composition.ts:101` |
| `MIGRATE_DATABASE_URL` | The same, with `accucut_owner:<owner-password>`: the **owner** role, used only by the pre-deploy step. This departs from ADR-021 SEC-4, which keeps it out of the host, and is **accepted for this throwaway preview only** | `prisma.config.ts:20`; `env.ts:138`; `scripts/ensure-seed-version.ts:23` |
| `AUTH_SECRET` | `<auth-secret>`, at least 32 characters (`openssl rand -hex 32`). Make a new one: never reuse another set-up's | `env.ts:51, 106`; `composition.ts:121, 201` |
| `APP_ORIGIN` | `https://<domain>` exactly: no trailing slash and no path. Sign-in and the same-origin check depend on it | `env.ts:70-77, 107`; `composition.ts:548-549`; `src/server/http/with-route.ts:214`; `src/proxy.ts:49` |
| `FEATURE_EMAIL` | `off` | `env.ts:116`; `composition.ts:178` |
| `SMTP_AUTH_MODE`, `SMTP_HOST`, `SMTP_PORT` | `none`, `localhost`, `25`. **They are required even with e-mail off**: without them the server exits at start. They are never used while `FEATURE_EMAIL=off`. A Settings "test e-mail" simply fails | `env.ts:81-85, 103-110`; `src/instrumentation.ts:19-26`; the same values as `scripts/next-server.ts:43-45` |
| `EXPORT_TIMEOUT_SECONDS` | `240` (allowed 120 to 300). This stays under Railway's 5-minute cut-off for a request that sends no data | `env.ts:119-129`; `instrumentation.ts:21`; `composition.ts:526` |
| `NODE_ENV` | `production`. It gives Secure cookies and the start-up export-bundle check | `instrumentation.ts:32`; `composition.ts:203, 554`; `src/server/auth/options.ts:142` |
| `NEXT_TELEMETRY_DISABLED` | `1` (optional, as CI does) | `scripts/next-server.ts:40` |
| `RAILPACK_NODE_VERSION` | `22` (section 4) | `package.json:7`; `.github/workflows/ci.yml:49` |
| `RAILPACK_INSTALL_CMD` | `npx --yes npm@11.17.0 ci --include=dev` (section 4) | `.npmrc:7`; `ci.yml:50, 128-130` |

**Do not set:**
- `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD`. Section 5 handles them.
- `LOG_DIRECTORY`, `PG_DATA_VOLUME` and `BACKUP_VOLUME`. Only the worker reads them (`src/worker/main.ts:72, 77`).
- `KEEP_ALIVE_TIMEOUT`. Only the standalone `server.js` reads it, so use the start flag instead.
- `DEPLOY_TARGET` and `CLIENT_ADDRESS_SOURCE`. They exist only in the H1 design; no code reads them.
- `PORT`. Railway sets it.

The template `.env.example` could not be read by this agent (deny rule). `env.ts:17-33` says it lists exactly the names above.

## 4. Commands and builder

| Setting | Command |
|---|---|
| Install | Set by `RAILPACK_INSTALL_CMD` (above) |
| Build | `npm run build`. This runs `prisma generate && next build && tsx scripts/build-export-worker.ts` (`package.json:11`) and makes `.next/export-worker.mjs` |
| Pre-deploy, in use now (v0.5) | The command in the box below (v0.3, from #1197; ADR-025), **in use again since 2026-12-27**, after the AQP-688 re-try passed (see the DEF-243 row). It runs the read-only migration pre-flight, then `prisma migrate deploy`, then `ensure-seed-version`. If `migrate deploy` fails, it runs the pre-flight again with `--report` and the step fails. The last two steps are the same as CI's (`ci.yml:280, 287`); CI has no pre-flight because it migrates empty databases. It runs as the owner role. If any step fails, the deploy stops and the old deployment keeps serving. It needs a commit that contains #1197 (merge `2060a915`). Use one that also contains #1235 (`f15a1c36`), where the re-try passed |
| DEF-243 / AQP-688 (history; v0.4, lifted in v0.5) | On a commit without #1235, the #1197 command failed on the preview at its first step, `scripts/migrate-preflight.ts`, with exit 1 ("could not connect to the database or read its sessions"). `prisma migrate deploy` and `ensure-seed-version` worked in the same step. The DL went back to the old command, `sh -c 'npx prisma migrate deploy && node --conditions=react-server --import tsx scripts/ensure-seed-version.ts'`, which is **no longer the one to use**. #1235 (`f15a1c36`) makes the pre-flight wait for the connection and print a `Diagnostic` line with the step, class and code. **The suspension was lifted on 2026-12-27**, when the DL's re-try passed with the #1197 command on app code `f15a1c36`. The Pre-deploy log showed the pre-flight's pass line, "34 migrations found in prisma/migrations" and "No pending migrations to apply", and the deploy is Active. It passed on its first attempt: there was no "answered on attempt" or "tried again" line. **So the cause of DEF-243 is still unproven.** If the step fails again, the `Diagnostic` line names the step and the error's class and code: give them to the developer with AQP-688 |
| Start | `npx next start -p $PORT --keepAliveTimeout 65000`. The flag keeps Node's idle connection longer than Railway's 60 s, which avoids stray 502s. `next start` listens on 0.0.0.0 and also reads `PORT` itself, so if the log shows `$PORT` was not expanded, drop `-p $PORT`. There is no `start` script in `package.json:9-21`, so Railway cannot guess this command |

**Pre-deploy command** (service Settings, deploy section; paste it as one line; in use again since 2026-12-27, v0.5):

```
sh -c 'node --conditions=react-server --import tsx scripts/migrate-preflight.ts && { npx prisma migrate deploy || { node --conditions=react-server --import tsx scripts/migrate-preflight.ts --report; exit 1; }; } && node --conditions=react-server --import tsx scripts/ensure-seed-version.ts'
```

If the step passes, its log shows `migrate-preflight: no other session holds a table lock; the migrations may start.` before Prisma's own lines. If it fails, the log shows one of two messages (`scripts/lib/migrate-preflight.ts`):

- **"MIGRATIONS NOT STARTED. Nothing was changed."** The pre-flight stopped the step before Prisma ran. No migration started, the database is as it was, and the old deployment keeps serving. Section 9 is **not** needed. The lines after it say which case it is:
  - **A session is in the way** (exit 3). The message lists each session that kept a transaction open for at least 10 seconds while holding locks, with its pid, role, application and tables. Most often it is a web query screen or psql left inside a transaction (DEF-239), or a backup that is running. Ask whoever opened it to finish it (COMMIT or ROLLBACK, or close the tool). If no one owns it, end it with the `SELECT pg_terminate_backend(<pid>);` line that the message prints, run as the `postgres` superuser with psql as in section 2 (Way A or B). Then redeploy once ("One deploy at a time" below).
  - **The database could not be read** (exit 1): the pre-flight could not connect, or `MIGRATE_DATABASE_URL` is missing or invalid. Check that variable (section 3) and that the Postgres service is running, then redeploy once.
- **"THE MIGRATIONS STOPPED at `<name>`."** Prisma started the migration `<name>` and it failed. The `--report` run prints this after Prisma's own error, and the step fails, so the old deployment keeps serving. The report also lists the sessions that hold locks now. If Prisma's message is "current transaction is aborted, commands ignored until end of transaction block", the real cause is hidden (DEF-163). It is most often a lock wait longer than 5 seconds, or a statement that failed. What to do:
  1. If a session is listed, end it as above.
  2. Go to section 9 for `<name>` and do **not** redeploy first. A file written since DEF-163 runs in one transaction, so step 2 there should find nothing left; check anyway, then do steps 4 to 6.
  3. If no session is listed, the statement itself failed, and the same commit will fail the same way. Find the failing statement on a copy with invented data before you redeploy.

  If the message reads "THE MIGRATIONS STOPPED. No unfinished migration is recorded …" (no name), Prisma stopped before a file started, for example because it could not reach the database. Nothing needs rolling back. End a listed session if there is one, or fix the cause shown in the log above it, then redeploy once.

**A deploy of an older commit fails harmlessly.** If the new command is saved while the service still runs a commit from before #1197 (such as the pin `58a81e5c` of section 1), the deploy that applies the setting uses that older commit. It has no `scripts/migrate-preflight.ts`, so the pre-deploy step stops at once with Node's "Cannot find module" error. The first `&&` stops the command before Prisma, so nothing touches the database, and the old deployment keeps serving. Deploy a commit that contains #1197 instead.

**One deploy at a time (DEF-163).** Prisma 7.10.1 commits each statement of a migration file on its own. A pre-deploy step that is stopped partway therefore leaves the file half applied ([migration-transactions-note.md](migration-transactions-note.md) section 1). Railway's docs do not say what happens to a running pre-deploy step when a newer deploy starts. On 2026-12-01 one was cut off that way.
- Keep automatic deployments **off**, and run `railway up` (or press Redeploy) **once**. Each `railway up` is a new deploy.
- Before you start a deploy, open the service's Deployments list. If any deployment is Initializing, Building or Deploying, **wait for it to finish**. Abort it only while it is still Initializing or Building, before the pre-deploy step starts (Railway: Abort "cancels the selected initializing or building deployment").
- Watch the pre-deploy log to its last line before you do anything else on the service. If it failed, go to section 9 and do **not** redeploy first.

**Builder: use Railpack** (Railway's current builder). The Node 22 and npm 11.17 pins do **not** carry over by themselves:
- **Node version.** `engines.node` is `>=22.12.0` (`package.json:7`), which has no upper bound. Railpack reads `RAILPACK_NODE_VERSION` before `engines`, so `22` keeps it on the major version CI tests (`ci.yml:49`).
- **npm version.** Node 22 comes with npm 10. npm 10 ignores `strict-allow-scripts` (`.npmrc:7`, which needs npm 11.17), so every package's install script would run unchecked. `npx --yes npm@11.17.0 ci` uses the version CI uses.
- **Dev dependencies.** `--include=dev` is needed because `NODE_ENV=production` would otherwise drop devDependencies. The build, the pre-deploy step and `bootstrap-admin` need `prisma` and `tsx` (`package.json:57, 59`). Do not set `RAILPACK_PRUNE_DEPS`.
- **If the service shows Nixpacks instead:** set `NIXPACKS_NODE_VERSION=22`, and put the same install command in the build command, before `npm run build`.

## 5. First Admin

1. After the first deploy succeeds, run `railway ssh` into the **app** service. In that shell, run `export ADMIN_EMAIL=<admin-email>`, then `read -rs ADMIN_INITIAL_PASSWORD; export ADMIN_INITIAL_PASSWORD`, then `npx tsx scripts/bootstrap-admin.ts`.
   - The command uses `DATABASE_URL`, the app role (`scripts/bootstrap-admin.ts:35-37`; `env.ts:150-153`).
   - The password rule is 10 to 128 characters, with a number and a symbol, and it must not be the e-mail address.
2. Run `unset ADMIN_INITIAL_PASSWORD` and close the shell. **If you put `ADMIN_INITIAL_PASSWORD` in the service Variables instead, delete it straight after.** The Admin must choose a new password at the first sign-in.

## 6. Smoke check

1. **Sign in from a phone** on mobile data at `https://<domain>/sign-in`. Change the Admin password.
2. **One Excel download.** In the deploy log, there should be no `EXPORT_THREAD_MISSING` line (`instrumentation.ts:32-43`). In `railway ssh`, `ls .next/export-worker.mjs` should show the file. The server looks for it under the folder it was started in (`src/server/export/thread-runner.ts:51-53`; `composition.ts:526`), which `next start` from the repository root satisfies. Make an estimate with **invented** data and press Download.
3. **Client address.** From your PC, run `curl -sSI -H "X-Forwarded-For: 203.0.113.7" https://<domain>/api/health`. Then repeat from a second network, for example the phone's hotspot.
   - **Pass:** `x-client-address-seen` is that network's own public address each time. It is not `203.0.113.7`, not `none`, and the two networks give different addresses.
   - **The status will be 503 `unavailable`.** This is expected: no worker runs on the preview, so there is no heartbeat (`src/app/api/health/route.ts:8-9, 28-31`). That is also why the health check path must stay empty.
   - **If it shows a Railway or CDN address instead:** the sign-in throttle keys on the **last** `X-Forwarded-For` entry (`src/server/auth/client-address.ts:22-28`; used at `options.ts:172` and `with-public-route.ts:95`). Every visitor would then share one address counter. 30 failed sign-ins in 15 minutes from anyone would lock **everyone** out for 15 minutes (`src/server/services/auth-service.ts:29-34`; `src/lib/auth/change-password.ts:18`). The 5-failure limit per account still works.
   - **There is no setting to fix this today.** No trusted-proxy setting exists: `CLIENT_ADDRESS_SOURCE` is H1 fix 2 (hosting-h1-dual-target.md section 6). Railway documents `X-Real-IP` as its client header, but the code does not read it. Keep the testers few, or stop the preview. Do not change code for it.

## 7. Warnings

- **The URL is public.** Anyone who has it reaches the sign-in page. Share it only with the testers.
- **Use invented data only.** No real rates, customer names, addresses or drawings. The portal holds Restricted cost data (NFR-002), and this preview has no worker, no portal backup (`backup.ps1` is Windows only) and no H1 security review.
- **Backups.** The Postgres service may offer a manual backup on its Backups tab, depending on the plan: check the dashboard. If the tab is there, take one before a deploy that brings new migrations.
- **E-mail is off.** Forgotten passwords are reset by the Admin on the Users screen.
- **Delete the Railway project when H1 is live**, or sooner if the preview is no longer needed. Deleting removes the database too.
- **Cost:** about $5 to $20 a month on the Hobby plan (app plus Postgres). Check usage in the Railway dashboard.

## 8. Code blockers

**None stop the preview** when sections 3 and 4 are followed. What was checked:

| Item | Finding | Evidence |
|---|---|---|
| Client address behind Railway's edge | **Conditional.** It works if Railway's last `X-Forwarded-For` entry is the client, and fails as described in section 6 if not. There is no setting to fix it; the fix is H1 fix 2 | `client-address.ts:22-28` |
| Mail settings required with e-mail off | A trap, not a blocker. Set the three `SMTP_*` lines | `env.ts:103-110` |
| No `start` script; open-ended `engines`; npm 11.17 allow-list | Settings, not code (section 4) | `package.json:7, 9-21`; `.npmrc:7` |
| Export worker path | Relative to the folder the server starts in. This is fine with `next start` from the repository root. It would break with `node .next/standalone/server.js`, because the bundle is not copied there, so do not start that way | `thread-runner.ts:51-53`; `scripts/lib/export-worker-bundle.ts:17` |
| Windows-only assumptions | None in the run path. The worker's Windows jobs are off when their variables are unset. A Windows path appears only in an error message | `worker/main.ts:72, 77`; `thread-runner.ts:64` |
| File-system writes and hard-coded host | None found at run time. Logs go to stdout. The origin comes from `APP_ORIGIN` | `src/lib/logger.ts:75-85`; `env.ts:107` |
| Health check and worker | `/api/health` is 503 with no worker. Not a blocker: leave Railway's health check unset | `route.ts:28-31` |

## 9. If the pre-deploy step failed or was cut off (P3009)

You see this when the log says `P3009`, or when a migration row has `finished_at` empty. Run every SQL step as the **owner** role, with psql as in section 2 (Way A or B, with `PGUSER=accucut_owner`). Prisma commands run in `railway ssh` on the **app** service, which holds `MIGRATE_DATABASE_URL`. Start no deploy until step 6.
1. **Which migration.** `SELECT migration_name, started_at, logs FROM "_prisma_migrations" WHERE finished_at IS NULL AND rolled_back_at IS NULL;` returns `<name>`. If `logs` is empty, the step was killed and did not fail on an error.
2. **What it left.** Open `prisma/migrations/<name>/migration.sql` at the deployed commit, and check each object it creates:
   - constraints: `SELECT conname FROM pg_constraint WHERE conrelid = '"<table>"'::regclass ORDER BY conname;`
   - columns: `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '<table>';`
   - tables and indexes: `SELECT to_regclass('"<table>"');`
3. **Undo only what exists**, in reverse file order, in one transaction: `BEGIN; ALTER TABLE "<table>" DROP CONSTRAINT IF EXISTS "<constraint>"; ALTER TABLE "<table>" DROP COLUMN IF EXISTS "<column>"; COMMIT;`. The file's header rollback note lists the statements. If the file **changed rows** (an `UPDATE` or a backfill), or added an enum value (that cannot be dropped, but it does no harm), stop. On the preview, deleting and recreating the Postgres service (then section 2) is the quickest clean start: it holds invented data only.
4. **Mark it rolled back:** `npx prisma migrate resolve --rolled-back <name>`. Use this, not a hand `UPDATE` of `_prisma_migrations`. Prisma sets `rolled_back_at` only on the unfinished row, and refuses a migration that finished. **Never use `--applied`** unless every object of the file exists exactly as written: otherwise FKs or CHECKs are silently missing.
5. **Check:** `npx prisma migrate status` lists `<name>` as not yet applied, and reports no failed migration.
6. **Redeploy once** (section 4, "One deploy at a time"), and watch the pre-deploy log to its last line.
