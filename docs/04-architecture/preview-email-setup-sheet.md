# Preview e-mail test: set-up sheet for the delivery lead (DL-755 S1 to S8)

| Field | Value |
|-------|-------|
| Version | 0.1 (2026-12-13) |
| Owner | solution-architect (the sheet). **Every step is the delivery lead's, in the preview's Railway project. No agent opens the project, the fork or the variables (DL-755 (4))** |
| When | After G8 and after CR-04 has merged to `master` (DL-755 (2)). No CR-04 draft is deployed before that |
| Code read | `origin/master` `4f1be5cd`: `src/lib/env.ts`, `src/worker/main.ts`, `src/instrumentation.ts`, `src/server/composition.ts`, `src/server/mail/transport.ts`, `src/app/api/health/route.ts`, `src/lib/health/heartbeat.ts`, `src/server/jobs/{overdue-scan,daily-digest,outbox-send}.ts`, `package.json`, `scripts/package-windows.ps1`; [railway-preview-guide.md](railway-preview-guide.md) on `master` (the web service's set-up, sections 3, 4 and 9) |

**Values never leave the console.** You type every value into the Variables tab yourself. No value goes into chat, Jira, GitHub, a document or an AI session. This sheet names settings only. Do not write the preview's address or project name anywhere outside Railway. Use a mail sign-in made **for this test only**, not H1's or the Windows server's (SEC-4), and change or remove it afterwards (RISK-055).

## S1. Plan
Move the preview's Railway project to **Pro**. Railway allows outbound SMTP only on Pro and above; Hobby blocks it. After the upgrade, Railway says to redeploy the services that send mail (you redeploy both in S4). If you keep Hobby, stop here: the test moves to the H1 site on the host's own address (DL-755 (3)).

## S2. Update the web service from `master`
Your usual sync, then **one** deploy, and wait for **Active** (guide section 4, "One deploy at a time"). Migrations run only in the web service's pre-deploy step. If it stops with P3009, follow guide section 9 before anything else.

## S3. Add the worker service
1. In the same project: **+ New**, then the same GitHub repository and branch as the web service (or `railway up` from the same clone, if that is how the web service is deployed). Name it `worker`. Turn automatic deployments off, as on the web service.
2. **Settings, Build:** Build Command `npm run build` (the same as the web service; it runs `prisma generate`, which the worker needs).
3. **Settings, Deploy:** Start Command, exactly:
   `node --conditions=react-server --import tsx src/worker/main.ts`
4. **Leave empty on the worker:** Pre-Deploy Command (a second migrator is the DEF-163 hazard), Healthcheck Path, and Networking (do **not** generate a domain; the worker listens on no port). Replicas: **1**.

*Where the command comes from.* `package.json` has no worker or start script. The Windows package runs an esbuild bundle, `worker/main.mjs` (`scripts/package-windows.ps1:192`), which the Railway build does not make. So the worker runs its source through `tsx` (a devDependency, `package.json:59`) under the `react-server` condition, the same form as the web service's pre-deploy step and CI. It has not yet run on Railway: S4's checks are its first proof.

## S4. Settings (names only; values typed by you)
Railway's reference form `${{<web service name>.<NAME>}}` makes the worker read a value from the web service, so each value is typed once. Seal the secrets (the three-dot menu, **Seal**). If the worker's deploy log then says `Invalid environment: <NAME> (missing)` (it names the setting, never a value), the reference did not resolve: type that value into the worker directly and seal it.

| Name | Web service | Worker | Notes |
|---|---|---|---|
| `RAILPACK_NODE_VERSION`, `RAILPACK_INSTALL_CMD` | Already set | Same values as the web service | Not secret. Without `--include=dev` in the install command, `tsx` is missing and the worker cannot start. Do not set `RAILPACK_PRUNE_DEPS` |
| `NODE_ENV` | Already `production` | `production` | As the Windows worker service |
| `DATABASE_URL` | Already set (the app role) | Reference | Never the owner URL. `MIGRATE_DATABASE_URL` is **not** set on the worker |
| `AUTH_SECRET` | Already set | Reference | The worker checks it at start (`env.ts:103-110`) |
| `APP_ORIGIN` | Already set: the preview's own `https://` address, no slash, no path | Reference | Links in the e-mails are built from it (assignment and reset on the web service; overdue and digest on the worker) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_AUTH_MODE` | **Change** the placeholders (`none`, `localhost`, `25`) to the test mailbox's | Reference | Port **587** (STARTTLS) or **465** (TLS from the start) (`transport.ts:30, 44`). Mode `password` or `oauth2-client-credentials` (`env.ts:85-99`) |
| Mode `password`: `SMTP_USER`, `SMTP_PASSWORD` | Add; seal the password | Reference | |
| Mode `oauth2-client-credentials`: `SMTP_USER`, `SMTP_OAUTH_TENANT_ID`, `SMTP_OAUTH_CLIENT_ID`, `SMTP_OAUTH_CLIENT_SECRET` | Add; seal the client secret | Reference | |
| `FEATURE_EMAIL` | `off` for now | Reference | The web service reads it for the assignment and reset e-mails and the "Forgot password" link; the worker for its mail jobs (`env.ts:116`) |
| **Do not set** on the worker | | | `MIGRATE_DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD`, `LOG_DIRECTORY`, `PG_DATA_VOLUME`, `BACKUP_VOLUME` (Windows-only jobs stay off), `PORT` |

Then deploy the web service once, wait for Active, then deploy the worker once. **Worker running** = its log shows `worker started`, and the preview's address followed by `/api/health` answers **200** `{"status":"ok"}` within about a minute. It answers 503 `unavailable` whenever the database does not answer or the worker's newest heartbeat is 3 minutes old or more (`route.ts:31`; `heartbeat.ts:18`). The heartbeat runs whether e-mail is on or off, so 200 comes **here**, before S7.

## S5. Check the user list (the Users screen)
Every **active** user's e-mail must be a mailbox you or the customer controls, or an invented address on a reserved test domain (`example.com`, `.test`, `.invalid`). Change or deactivate any other. Reason: once e-mail is on, the overdue scan (every minute) mails each Engineer whose task went overdue in the last 24 hours, copied to the assigner, and the daily digest (11:00 IST, and at worker start if later) mails every active Engineer with any overdue task.

## S6. With e-mail still off (MAIL-1 to MAIL-3)
Sign in as the Admin. In **Settings**, enter **Sender name** and **Sender e-mail address**, press **Save settings**, then **Send test e-mail**. It goes to your signed-in Admin's own address and is sent straight from the web service, not by the worker. Check that it arrives in the inbox, not junk. "Sender not allowed" means the mailbox may not send as that address.

## S7. E-mail on (MAIL-4)
1. In Settings, leave **E-mail alerts** OFF for the moment.
2. Set `FEATURE_EMAIL` to `on`, redeploy **both** services one at a time, and note the clock time. (Alerts OFF at this point means that, after 11:00 IST, the digest's start-up run is recorded as skipped, so no digest goes that day. Before 11:00 IST, the 11:00 digest still goes that day if alerts are ON by then.)
3. Turn **E-mail alerts** ON and save. Assign a task to a test Engineer whose mailbox you control. The assignment e-mail should arrive within about 2 minutes.
4. Sign out. Use **Forgot password** for a test user whose mailbox you control. The reset e-mail should arrive.
5. Record for QA only: the date, the mode, the port, inbox or junk, the switch time and pass or fail. Never an address, host or credential. Do not paste log lines anywhere.

## S8. E-mail off again (unless you choose to keep it on)
Turn **E-mail alerts** OFF in Settings. Set `FEATURE_EMAIL` to `off`, then redeploy both services one at a time. Then change or remove the test mail sign-in at the mail provider, and put the web service's SMTP settings back to the placeholders (`none`, `localhost`, `25`). Keep the worker running (health stays 200), or delete the worker service (health goes back to 503). Going back to Hobby is your spending choice.
