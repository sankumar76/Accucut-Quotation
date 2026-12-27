# Hosting release H1: dual-target sizing and pre-freeze assessment

| Field | Value |
|-------|-------|
| Version | 0.8 (2026-12-27; 0.8 lifts the DEF-243 suspension in section 12.2 (the DEF-243 row and part (a)). The hosted re-try passed on `f15a1c36`, so the #1197 pre-flight command is in use on the hosted target again. The cause is unproven, and the `Diagnostic` line is in place). Earlier: 0.7 (2026-12-27; 0.7 adds the AQP-688 fix (#1235, `f15a1c36`) to the DEF-243 row of section 12.2: the connect wait, the `Diagnostic` line and the unchanged exit codes; the suspension stays pending the hosted re-try). Earlier: 0.6 (2026-12-27; 0.6 adds the DEF-243 (AQP-688) row to section 12.2: the hosted pre-flight failed at its first step with exit 1, so the hosted pre-deploy uses the old command and the pre-flight is suspended there pending AQP-688). Earlier: 0.5 (2026-12-26; 0.5 adds the ADR-025 migration pre-flight, built in #1197 (AQP-667), to section 12.2 row 20. Part (a) runs it before `prisma migrate deploy` and its `--report` after a failure; part (c) carries its messages; part (d) gains the one staging run that ADR-025 names. No change to the row's effort). Earlier: 0.4 (2026-12-15; 0.4 adds section 13, connection poolers and the two database time limits, after the 14.03 developer's local PgBouncer run found that a transaction-mode PgBouncer **refuses** the portal's connection, not that it drops the parameters. It corrects section 6 fix 4 and the section 5 Web host package row, gives the deploy rule and the role settings, and recommends the code form of fix 4 for H1. No change to the effort. Earlier: 0.3 (2026-12-13; 0.3 answers the product-manager's A-HR-2 to A-HR-4 (release plan v0.74 5.6.2; DL-753, DL-755): the hosted-route proofs H1-P1 to H1-P4 placed in the rows, new row 20 (H1-P1, DEF-163 on the web host's release job), rows 11 and 19 resized, new section 12. Total now about 23.5 developer-days (14.5 to 36.75). Earlier: 0.2 (2026-11-23) added the delivery lead's entry criterion, **since withdrawn by DL-620 (2026-12-07; see [h1-day1-readiness.md](h1-day1-readiness.md))**, and gave H1 as a duration from its start, not a date) |
| Owner | solution-architect |
| Status | Sizing for the delivery lead's scheduling (OQ-PM-16 (a)). It does not change G8. **H1 starts only after the customer's full sign-off of Release 1 on the Windows Server (ADR-021 entry criterion); until then H1 is design only** |
| Decision it sizes | DL-350, AQP-1 comment 12971: G8 on Accucut's Windows Server (ADR-015), unchanged. After G8, Hosting release H1 adds a managed web host with a separate managed PostgreSQL. One codebase, two set-ups. Every fix lands in both. Data moves by export and import |
| Companions | [ADR-021](adr/ADR-021-deployment-targets.md) (deployment targets), [data-move.md](data-move.md) (moving data between the targets), PRD 6.5 (H1-N1 to H1-N6), RISK-036 |
| Code read | `origin/master` b85b2aa9: `src/server/http/file-response.ts`, `src/server/export/thread-runner.ts`, `src/server/auth/client-address.ts`, `src/app/api/health/route.ts`, `src/server/repositories/prisma-client.ts`, `deploy/db/create-roles.psql`, `deploy/windows/backup.ps1`, `restore.ps1`, `prisma/migrations/**`, `.github/workflows/windows-package.yml` |

**How this differs from the earlier sizing.** The earlier sizing (2026-11-23, session scratchpad only) treated the web host as a **replacement** for the Windows target: about 19 developer-days (12 to 29), H1 about 17 Dec. It retired the Windows package, JEA and `backup.ps1`. That basis no longer applies. H1 now **adds** a target, and the Windows target stays fully supported (H1-N5). Vendor facts below come from that sizing (vendors' pages, read 2026-11-23) and were not re-read today.

---

## 1. The answer in six lines

1. **Effort: about 22.5 developer-days central (range 14 to 35); 23.5 (14.5 to 36.75) since v0.3, with the hosted-route proofs (section 12).** The replacement sizing was 19 (12 to 29). Keeping both targets adds about **3.5 days**. The extra work is the target switch, the data-move tooling with two rehearsals, a second CI package workflow, and a regression on both targets.
2. **Duration, counted from H1's start (not a calendar date):**
   - With **3 developer lanes**, about **11 calendar days** (range 7 to 15).
   - With **2 lanes**, about **15 days** (range 8 to 20).
   - **v0.3, with the hosted-route proofs:** 3 lanes about **11.5** (7 to 16); 2 lanes about **16** (9 to 21). Section 8 shows the change.

   **Entry criterion (the delivery lead, 2026-11-23; ADR-021):** H1 starts only after the customer has fully signed off Release 1 on Accucut's Windows Server, which comes after the G8 sign-off and the install. Until then, H1 work is design only: this sizing, ADR-021 and the data move. The switch of targets comes after the H1 release decision and is the delivery lead's call. It needs about half a day of work and 1 to 2 hours with the portal closed ([data-move.md](data-move.md)).
3. **One codebase.** One setting, `DEPLOY_TARGET`, chooses `accucut-server` (the default, today's behaviour) or `web-host`. All differences go through one target profile. No code checks for a provider.
4. **CI covers both targets without slowing the required check.** The per-target unit tests run inside the existing `Stages 1 to 11` (seconds). A new **Web host package** workflow mirrors `windows-package.yml`: path-filtered on PRs, on every `master` push, and nightly. It is not required at first. All CI work is post-G8 (CLAUDE.md section 9 item 4).
5. **Pre-freeze (a separate G8 question for master, not H1 work): only the streamed Excel export is eligible, and even that one is optional.** It meets H-a to H-d by design. It can land only if a lane is idle, which settles H-e and H-f. The other three fixes wait for H1 (section 7).
6. **Security (RISK-036)** is owned by ADR-021's security section. H1 gets its own combined security review and a regression on both targets before it ships.

---

## 2. What "one codebase, two set-ups" means in the code

| Concern | `accucut-server` (G8, ADR-015) | `web-host` (H1) | How it is selected |
|---------|-------------------------------|-----------------|--------------------|
| Artefact | `accucut-<tag>-win-x64.zip` (unchanged) | One Linux container image (OCI), built in CI from the same commit. A function host such as Vercel builds from source with one `vercel.json` | Build pipeline per target; same commit, same `npm run build` |
| Jobs (ADR-011) | `AccucutWorker` service runs node-cron (unchanged) | `POST /api/internal/jobs/<name>`, which checks a `JOBS_SECRET` bearer token in constant time and is called by any scheduler. The same `worker` process is allowed on a container host that keeps a process alive | Profile `jobs: 'worker' \| 'http'`. The job endpoints answer 404 on `accucut-server`, so Windows gains no attack surface |
| Job set | Adds `log-prune` (log files on disk) | No `log-prune`; logs go to the host | Profile |
| Storage line (FR-105) | `fs.statfs`, "Disk nearly full" below 20 % free | `pg_database_size` against `DB_SIZE_LIMIT_GB`, below 20 % headroom | Profile `storageCheck: 'disk' \| 'database'` |
| Client address (throttle) | `CLIENT_ADDRESS_SOURCE` unset means `forwarded-last`, today's rule | Must be set explicitly (`forwarded-hops:<n>` or `header:<name>`). Start-up refuses a missing value | Setting, validated in `env.ts` per profile |
| Database pool | Constants per process kind, as today (R4, PRF-01, STD-15) | Constants per (target, kind): app 3, worker 2, script 2 (proposed) | Profile. Still constants, not free settings, so R4 holds |
| Timeouts | Start-up parameters, as today | The same, through a direct connection or a session-mode pooler. Role defaults are used only if a transaction-mode pooler cannot be avoided (section 6, fix 4) | Profile `pooler: 'none' \| 'session' \| 'transaction'` |
| Migrations | Step in `install.ps1` and `update.ps1` (unchanged, DL-317 target check) | A release job in a protected GitHub environment, before traffic moves | Pipeline per target |
| Backups | `backup.ps1`, same disk, `age`, manifest (unchanged) | Provider daily backups, plus a weekly `pg_dump -Fc \| age` copy in an S3-compatible bucket, **in the same format and manifest as Windows** | Profile and job set |
| Restore | `restore.ps1` through JEA (unchanged, AC-8) | Runbook: the provider's restore, or `age` copy into a new database | Runbook per target |
| Export | One code path: a streamed body (fix 1) | Same | None. The behaviour is the same on both |

**The rule that keeps them one codebase:** `DEPLOY_TARGET` is read once, in `src/lib/env.ts`. A proposed `src/server/config/target-profile.ts` turns it into a typed profile. The composition root hands the profile to whatever needs it. Nothing else reads the variable, and no code tests for `VERCEL`, `RAILWAY_*` or any provider variable. A source-scan unit test enforces this (ADR-021 rule PI-8).

---

## 3. Per-target treatment of the named requirements

The Windows column is the G8 text, unchanged. The web-host column is the design that answers PRD 6.5's "to be detailed". Product wording stays with the product-manager.

| ID | On `accucut-server` (Windows) | On `web-host` | Holds? |
|----|-------------------------------|---------------|--------|
| **FR-091** Install and update | `install.ps1` and `update.ps1` from the release zip; services; settings file; README; the Admin restores through JEA | **Deploy** by a GitHub deploy workflow in a protected environment, with the delivery lead as required reviewer: build the image, run `migrate deploy` and `ensure-seed-version` as a release job, then move traffic. **Update** means a new image tag. **Rollback** means the previous tag (expand-then-contract, section 9.7). `bootstrap-admin` and `import-masters` get a runbook. The person deploying is the delivery lead or Accucut IT, never a portal role | Yes, restated per target |
| **FR-105** Backup lines on Settings | Last good weekly backup; "Backup late" after 8 days; "Disk nearly full" below 20 % free | **Line 1** comes from the weekly neutral copy's `job_runs` row, the same source as on Windows. **Line 2** is "Backup late" after 8 days, unchanged. **Line 3** is "Database near plan size" from `pg_database_size` against `DB_SIZE_LIMIT_GB`, below 20 % headroom. The provider's own daily backups are not shown: the portal cannot read them through a neutral interface | Yes. Line 3's words are for the product-manager and ux-expert |
| **NFR-013** Backup and recovery | Weekly, same disk, `age`, kept up to 2 years as the disk allows; RPO 7 days; the Admin restores through JEA; **a server or disk loss loses everything** (RISK-011) | **RPO about 1 day** from the provider's daily backups (kept about 7 days on entry plans). Weekly `age` copies go **off the provider**, to an S3-compatible bucket, kept 2 years by a lifecycle rule. So a provider loss costs at most 7 days. **Restore:** the provider's console (account owner), or an `age` copy into a new database. The private key stays with the Admin and is used only on an operator machine. RTO about 4 h by runbook (estimate, timed in the H1 rehearsal). Who restores is open (OQ-PM-16, PRD H1-N3) | Better on the web host. Windows unchanged |
| **NFR-024** Observability | pino JSON to daily log files, kept 30 days, pruned by `log-prune` | The same pino JSON to stdout, with the same redaction. 30 days needs the host's longer log plan or a log drain to a neutral sink (about $0 to $10 a month). `/api/health` and the 3-minute heartbeat rule are unchanged, and the uptime monitor points at the web address | Yes. One paid setting per host |
| **NFR-030** Deployability | One `install.ps1` run on a clean Windows Server reaches sign-in in 30 minutes or less | "From a release to a working sign-in page on a new web host in 30 minutes or less, following `deploy/web-host/README.md`." That covers creating the database, running the role SQL, setting the secrets, deploying the image, the release job and `bootstrap-admin`. It is timed in the H1 rehearsal | Yes, restated |
| NFR-012 Availability | 99.0 %; one host is a single point of failure | 99.0 % with margin, on the provider's platform; the same 5-minute monitor | Yes |
| NFR-002, NFR-006, NFR-007 (cost confidentiality, throttle, secrets) | Unchanged | Unchanged in code. **Added**: the database's own API off and no grants to foreign roles; an explicit client-address source; secrets in the host's store (ADR-021 security section) | Yes, with the RISK-036 controls |
| FR-081 to FR-084, NFR-014, NFR-015 (mail and jobs) | node-cron in IST | HTTP jobs; scheduler entries in UTC (11:00 IST is 05:30 UTC); IST logic stays in code; jobs are idempotent, so a repeated or missed call is safe | Yes |
| AC-8 (JEA restore proof) | Unchanged | Not applicable: there is no Windows endpoint. The web-host restore runbook takes its place | Windows only |

---

## 4. Effort (developer-days, low / central / high)

Includes the tests each change needs under CLAUDE.md section 9 (test-first, fully green CI). "Row" refers to the earlier replacement sizing where it applies.

| # | Item | Change from the replacement sizing | L / C / H |
|---|------|------------------------------------|-----------|
| 1 | Architecture: ADR-021 (written today, no code), the per-target split of sections 9.1 to 9.9, amendments to ADR-011, 012 and 017, test strategy 10.x | ADR-002 and ADR-015 are **not** superseded; sections are split, not rewritten | 0.75 / 1 / 1.5 |
| 2 | Product restatements per target (product-manager, ux-expert): FR-091, FR-105, NFR-013, 024, 030 | Two columns instead of a rewrite | 0.5 / 0.75 / 1 |
| 3 | **New: target switch.** `DEPLOY_TARGET` in `env.ts` with per-target required and forbidden settings; `target-profile.ts`; a source-scan test (PI-8); tests that each profile is complete | New | 0.5 / 0.75 / 1 |
| 4 | Web-host artefact: multi-stage `Dockerfile` (standalone server, `.next/export-worker.mjs`, Prisma client, Linux `@node-rs/argon2`); optional `deploy/web-host/vercel.json` | Same. The Windows zip is kept | 0.5 / 1 / 1.5 |
| 5 | Jobs: HTTP job endpoints (404 on Windows); the job set per target; `backup-watch` storage check per profile | +0.25 for the per-target job set | 1.5 / 2.25 / 3.25 |
| 6 | Export: streamed body (fix 1); explicit thread-bundle path (file tracing on a function host); `EXPORT_TIMEOUT_SECONDS` capped per target | Same; −0.5 if fix 1 lands before the freeze | 0.75 / 1.25 / 2 |
| 7 | Database: pool per (target, kind); pooler mode; role SQL on a managed database with no superuser (`ALTER SCHEMA public OWNER` may be refused there, so grant `CREATE` instead); the database API off and a "no foreign grants" check (fix 3); timeouts only if a transaction-mode pooler is unavoidable (fix 4) | +0.25: app and worker share role `accucut_app` with different timeouts, so role defaults alone cannot carry both | 1 / 1.75 / 2.75 |
| 8 | Migrations as a release job on the web host (Windows unchanged) | Same | 0.5 / 1 / 1.5 |
| 9 | Client-address source (fix 2) with Windows default unchanged; health route `X-Client-Address-Seen` and check C5 per target | +0.25 for two tested modes | 0.5 / 0.75 / 1.25 |
| 10 | Web-host backups: provider daily backups plus the weekly neutral copy, in Windows' format and manifest, to an S3-compatible bucket | Same. `backup.ps1` is kept | 1.5 / 2 / 3 |
| 11 | Web-host restore runbook and **two** timed rehearsals (Windows `restore.ps1` and JEA unchanged). **v0.3 (H1-P4):** one restore from the provider's daily backup and one from the weekly copy, each into a new database, timed against the 4-hour estimate, by the person who will restore (OQ-ARCH-H1-1). Was one rehearsal at 0.5 / 1 / 1.5 | Same, plus the second rehearsal | 0.75 / 1.5 / 2.25 |
| 12 | **New: data move** ([data-move.md](data-move.md)): a small Node script, `scripts/data-move.ts`, shipped in both artefacts, that writes and checks the move manifest; two rehearsals (Windows to web, web to Windows) | New | 1 / 1.5 / 2.5 |
| 13 | Observability per target (log sink, uptime monitor) | Same | 0.25 / 0.5 / 1 |
| 14 | Mail from the web host (Microsoft 365 OAuth over 587; mail API fallback) | Same | 0.25 / 0.5 / 1 |
| 15 | **CI for both targets** (section 5): per-target unit tests; the Web host package workflow; the nightly web-host E2E; `windows-package.yml` kept | Windows CI is kept, not retired | 1 / 1.5 / 2.5 |
| 16 | Environments: web staging and production (two databases, secrets, domain, TLS) | Same | 0.5 / 1 / 1.5 |
| 17 | **H1 security review** (RISK-036, CLAUDE.md section 9 item 2) and its fixes | +0.25 for two targets | 0.75 / 1.25 / 2 |
| 18 | Proof on the web target: NFR-008, 010, 011 load; NFR-009 Lighthouse; export AC-2 at 500 parts with pictures; argon2id timing | Same | 1 / 1.5 / 2 |
| 19 | **New: regression on both targets.** The full E2E against the web staging. **v0.3 (A-HR-4): the Windows half is Windows CI Stage 13 (`windows-package.yml`) green on the H1 release head, not a staging VM.** The VM half (`update.ps1` from the G8 release to the H1 release, a backup and a restore rehearsal on real hardware) is deferred with the local install (DL-753, DL-755 (1)) and returns with a re-opened rehearsal. Was 0.75 / 1.25 / 2 | New | 0.5 / 0.75 / 1.5 |
| 20 | **New in v0.3: H1-P1, DEF-163 on the web host's release job** (section 12.2): one release at a time, an interrupted migration that leaves nothing half-applied, the recovery steps written, and the proof on staging with invented data | New | 0.5 / 1 / 1.75 |
| | **Total** | | **14.5 / 23.5 / 36.75** |

Rounded: **about 23.5 developer-days (14.5 to 36.75)** since v0.3; it was 22.5 (14 to 34.75). If fix 1 lands before the freeze, the central figure is about 23. **Rows 14 and 18 are unchanged by the proofs**: they already hold H1-P3 and H1-P2 (section 12.1).

**What stays untouched:** the formula engine, role projection, immutable records, audit design, Auth.js sessions, security headers, the 768 KB request cap, images in PostgreSQL (ADR-013), every screen, and every Windows script, workflow and test.

---

## 5. CI for both targets (post-G8; CI-speed and tooling changes are frozen until G8, CLAUDE.md section 9 item 4)

| Job | Where | Runs on | Required? | Wall time (estimate) | Runner minutes |
|-----|-------|---------|-----------|----------------------|----------------|
| Per-target unit tests: profile completeness for both values; client-address modes; job endpoint secret and 404 on Windows; streamed body identity | Inside `Stages 1 to 11` (Vitest) | ubuntu | Yes (the existing check, name unchanged) | + under 10 s | ~0 |
| **Web host package** (new `web-host-package.yml`): build the image; start PostgreSQL 17 behind PgBouncer in **transaction** mode (the hardest pooler case), configured as section 13.3 (a), since master's code is refused by a default transaction-mode PgBouncer (v0.4); run the release job; start the container with `DEPLOY_TARGET=web-host`; smoke `/api/health`, sign-in, an export over 4.5 MB through the streamed path, a job endpoint with and without the secret | Own workflow, same triggers as `windows-package.yml`: PRs touching `deploy/**`, `Dockerfile`, `prisma/**`, `package*.json`, `next.config.ts`, `src/worker/**`, `src/app/api/health/**`, `src/app/api/internal/**`, `src/server/config/**`, `src/server/http/file-response.ts`, `src/server/auth/client-address.ts`, `.env.example`; every `master` push; nightly | ubuntu-latest | No at first. Master may make it required once it is stable for 2 weeks | 10 to 12 min, parallel to the required check | ~12 per run |
| `windows-package.yml` (stage 13) | Unchanged | windows-latest | Unchanged | ~18 min (measured 23 Nov: 17:43, 18:07, 18:37) | Unchanged |
| **Nightly web-host E2E**: the Playwright suite at three widths against the web-host container behind the pooler | `nightly.yml`, new job | ubuntu-latest | No (report; failures raise a defect) | 25 to 30 min | ~30 a night |

- **The required check does not get slower.** Only seconds of unit tests are added to it. The two package workflows run beside it and are not in branch protection.
- **Cost:** at about 10 path-matching PR runs and 5 `master` pushes a day, plus nightly, about **200 extra runner minutes a day** (estimate). Standard GitHub-hosted runners are free for a public repository, so the cost is concurrency, not money. Many runs at once could queue a required job behind them. The `concurrency` group cancels superseded PR runs, as `windows-package.yml` does.
- **Merge rule for H1 PRs** (orchestrator): both package workflows must be green when they ran on the PR. A target-specific change must pass the other target's package workflow too (H1-N2, "every fix lands in both").

---

## 6. The four code fixes, as target-neutral changes

| # | Fix | Target-neutral form | Windows effect |
|---|-----|---------------------|----------------|
| 1 | **Stream the Excel export** (Vercel refuses a buffered response over 4.5 MB; 500 parts with pictures is about 97.5 MB) | In `fileResponse`, the body becomes a `ReadableStream` that enqueues `subarray` views of the built bytes in 1 MiB chunks (no copy). `Content-Length` and every header stay as they are. One code path for both targets and both file routes (export and part pictures). Unknown until the H1 spike: whether a function host counts a stream that has `Content-Length` as streamed. If it does not, H1 drops `Content-Length` on both targets and re-runs the Windows regression | None: same bytes, same headers |
| 2 | **Configurable client-address source** | `CLIENT_ADDRESS_SOURCE`: `forwarded-last` (default, today's rule), `forwarded-hops:<n>` (the entry n from the end, for hosts that append their own addresses), or `header:<name>` (a platform header that holds the client address). Same rules: a well-formed IP or nothing. The web-host profile has **no default**, so a missing value stops start-up. The health route reports the address seen under the configured rule (check C5 per target) | None by default |
| 3 | **Supabase Data API off** | **Not a code change.** It is a provider setting plus a neutral check: a SQL query, run in the go-live list and in the data-move check, that **no role outside `accucut_owner`, `accucut_app` and `accucut_backup` holds a privilege on any table in `public`**. It passes trivially on Windows. A `REVOKE … FROM anon` migration is rejected: those roles do not exist on Windows, so the migration would fail there | None |
| 4 | **Database timeouts in database settings** | **First choice: no code change.** On a container host, use a direct connection; on a serverless host, use the provider's session-mode pooler. Both keep start-up parameters. **Only if a transaction-mode pooler is unavoidable:** `ALTER ROLE accucut_app SET statement_timeout = '10s', idle_in_transaction_session_timeout = '30s'` in `create-roles.psql`, the same values as today, on both targets. The worker's longer 30 s goes in `SET LOCAL` inside its job transactions, because app and worker share the role. Start-up parameters are left out only when the profile says `pooler: 'transaction'`. **Corrected in v0.4 (section 13):** a transaction-mode PgBouncer refuses these parameters (`08P01`) by default; it drops them only when told to, and then the limits are gone unless the role settings exist. The role settings are now recommended on every target as a floor (13.4) | None in the first choice. In the fallback, the role SQL changes, so it also needs the Windows `install.ps1` and Pester tests |

---

## 7. Pre-freeze assessment (freeze about 3 Dec), against DL-350 (3) H-a to H-f

This is a **G8 question for master**, separate from H1. A fix that lands before the freeze is a G8 change made under H-a to H-f; it is not H1 work, and it does not start H1. Master rules on each candidate when it is proposed. These are the architect's readings.

| Fix | Size | H-a Windows unchanged, default = today, shown by a test | H-b small, tested, no dependency | H-c combined review (CLAUDE.md section 9 item 2) | H-d first-load and watched E2E | H-e merges before the freeze, takes no CR-01 or G8-blocker lane | H-f final regression on a head with it | **Recommendation** |
|-----|------|------|------|------|------|------|------|------|
| **1. Streamed export** | About 0.5 day: about 20 lines in `file-response.ts` plus a unit test | **Meets.** No setting; the test asserts identical bytes and headers, `Content-Length` included, for both file routes | **Meets.** One function; Web Streams are built into Node 22 | **Needed and feasible.** The export carries cost data (NFR-002). It is a small review: the Engineer refusal in `withRoute` and the download log record (written before the bytes leave) are untouched | **Meets.** Server-only; no client JavaScript; `export.spec.ts` and the watched or observer cases are not edited | **Only if a lane is idle** after the CR-01 stories and the G8-blocker fixes are assigned. **Latest merge 1 Dec**, so the final review and regression see it | **Meets** if merged by 1 Dec | **Eligible, optional.** Land it only on an idle lane, merged by 1 Dec, with the combined review. Otherwise do it in H1. Its value before G8 is small: it saves about 0.5 day in H1 and does not prove the Vercel behaviour, which needs the H1 spike |
| **2. Client-address source** | About 0.75 day with two modes | Can meet, with a default test | Meets | **Needed** (authentication, NFR-006). It uses reviewer capacity during the hardening window | Meets | **Fails in practice:** it touches the health route's C5 check, which the install rehearsal (DL-311) relies on. It brings no G8 value | — | **Post-G8 (H1).** No benefit before G8, and it adds risk to the sign-in throttle and the install rehearsal |
| **3. Database API off** | 0 code | — | — | — | — | — | — | **Not a code fix; nothing to land.** It is ADR-021 rule PI-5, the H1 go-live list and the neutral "no foreign grants" check. A migration form would fail H-a |
| **4. Timeouts into database settings** | 0 days (first choice) to about 1.75 days (fallback) | **Fails in the fallback:** it changes `create-roles.psql`, which `install.ps1` runs, plus its Pester tests | **Fails:** the shared role needs a `SET LOCAL` path for the worker; that is not small | **Needed** (database access; RISK-036 trigger; locks on data writes) | Meets | Fails: no G8 value | — | **Post-G8, and only if the H1 spike shows a transaction-mode pooler cannot be avoided.** It may never be needed |

**Net:** nothing needs to land before the freeze. Fix 1 may land if a lane is genuinely idle. Until the customer's sign-off of Release 1, H1 is design only: ADR-021, this sizing and the data move (all done today), and the spike plan (section 9). The spike is code, so it is H1's first day and comes after the sign-off.

---

## 8. Duration from H1's start

**Entry criterion (the delivery lead, 2026-11-23; recorded in ADR-021):** H1 starts only after the customer has fully signed off Release 1 on Accucut's Windows Server. That sign-off comes after the G8 sign-off and the install. Before it, H1 is design only: no H1 build work, spike or CI change. So the sizing gives a **duration from day 1 of H1**, not a calendar date. The delivery lead schedules day 1 (OQ-PM-16 (a)).

**Assumptions (labelled).**
- **A-H1-1:** Day 1 is the first day after the entry criterion is met **and** the host and database provider are chosen, the accounts are open, and OQ-PM-16 (b) (data residency of cost data) is answered. Anything missing on day 1 adds its delay to the duration.
- **A-H1-2:** The lanes are stated per case: **3 developer lanes**, as on the fast track, or **2 lanes** if one stays on Release 1 support. Release 1 is signed off by then, so no lane is reserved for go-live work.
- **A-H1-3:** The team works every day, as on the fast track. If it works a five-day week, multiply the calendar days by about 1.4. Holidays inside the span add their days.
- **A-H1-4:** Story PRs merge one at a time through a CI of 25 to 40 minutes, under whatever replaces CLAUDE.md section 9 after G8.
- **A-H1-5:** H1 has its own combined security review (row 17) and a regression on both targets (row 19), as RISK-036 requires.

**The phases, counted in calendar days from day 1.**

| Phase | Rows | 3 lanes: central (low to high) | 2 lanes: central (low to high) |
|-------|------|--------------------------------|--------------------------------|
| Build, spike on day 1 | 1 to 16 | 7 (5 to 11) | 10 (6 to 16) |
| Security review and fixes; proof on the web target | 17, 18 | 2 (1 to 2) | 2 (1 to 2) |
| Regression on both targets; data-move rehearsals both ways | 19, 12 | 2 (1 to 2) | 2 (1 to 2) |
| **H1 ready for its release decision** | | **about 11 days (7 to 15)** | **about 15 days (8 to 20)** |

- How the build row is worked out: 18.5 developer-days central (11.5 low, 28.75 high) divided by the lanes, plus 0.5 to 1.5 days of merge-queue friction.
- **v0.3 (section 12):** the build rows (1 to 16, plus the new row 20) become **20.0** developer-days central (12.25 low, 31.25 high): +0.5 for row 11 and +1 for row 20. The tail rows 17 to 19 become **3.5** (was 4.0): −0.5 for row 19. The tail's phases stay 2 + 2 calendar days, because the data-move rehearsals (row 12) still fill the second one. So the build phase becomes about **7.5** days at 3 lanes (5 to 12) and **11** at 2 lanes (7 to 17), and H1 is ready after about **11.5** days at 3 lanes (7 to 16) and **16** at 2 lanes (9 to 21).
- After the duration: the H1 release decision is human, as G8 is. The switch of targets then follows [data-move.md](data-move.md), on a date the delivery lead picks: about half a day of work and 1 to 2 hours with the portal closed.

**Lanes (3-lane central case).**

| Lane | Days 1 to 7 (build) |
|------|---------------------|
| A: platform | Spike on day 1 (streamed export on the chosen host, pooler with Prisma 7 and the `pg` adapter, database API off, role SQL, a Windows copy restored), then target switch (row 3), image (4), release job (8) with its DEF-163 proof (20, v0.3), environments (16), CI (15) |
| B: jobs and data | Jobs over HTTP (5), web-host backups (10), restore runbook (11), data-move script (12) |
| C | Export (6), database (7), client address (9), observability (13), mail (14) |

With 2 lanes, lane C's rows are split between A and B after their first items.

The replacement sizing would take about 10 calendar days at 2.5 lanes from the same start. Keeping both targets adds about 3.5 developer-days, which is about 1 to 2 calendar days at 3 lanes.

---

## 9. H1 spike (day 1 of H1, after the entry criterion; spikes in `spikes/`, never merged)

| ID | Question | Pass |
|----|----------|------|
| S-1 | Does the chosen host deliver a 97.5 MB streamed `.xlsx` with `Content-Length` set? | The file downloads whole at 500 parts with pictures, inside the function's memory (2 GB, or 4 GB on Pro if tight) |
| S-2 | Do Prisma 7 and `@prisma/adapter-pg` work through the provider's **session** pooler with start-up parameters (`statement_timeout` visible in `SHOW`)? Also (v0.4): what the provider's **transaction-mode** string does with them, refused or dropped (section 13.2) | Yes means fix 4 items 1 and 3 are not needed (13.4) |
| S-3 | Can the role SQL run without a superuser (no `ALTER SCHEMA public OWNER`)? | `migrate deploy` as `accucut_owner` succeeds |
| S-4 | Is the database API off, and does the "no foreign grants" query return no rows after the migrations? | Both |
| S-5 | Does a Windows backup copy restore into the managed database by [data-move.md](data-move.md) steps 6 to 8? | Every check in step 9 passes |

---

## 10. Monthly running cost (unchanged from the earlier sizing, not re-read today)

Web host for 10 to 20 users: Vercel Pro plus Supabase Pro in Mumbai, about **$46 to $62 a month**. A container host (for example Cloud Run in Mumbai) with a Mumbai database is about $35 to $60 (estimate). Railway was not priced. Accucut's Windows Server stays at Accucut's own cost. **Running both targets at once costs both.** Region rule: keep the app and the database in the same region (ADR-021 PI-6). OQ-PM-16 (b) decides whether cost data may sit outside India.

---

## 11. Open questions and risks raised

| ID | Item | Owner | Needed by |
|----|------|-------|-----------|
| OQ-PM-16 (a), (b) | Schedule (day 1, after the customer's sign-off of Release 1); data residency of cost data on a provider | delivery lead | Before H1 day 1 (A-H1-1) |
| OQ-PM-16 (c) | What survives a move: **answered by the architect** in [data-move.md](data-move.md) section 2. Users, password hashes, the audit record, pictures and every estimate survive. Sessions, throttle counters, logs and the source's backup copies do not | solution-architect | Answered |
| OQ-ARCH-H1-1 (new) | Who restores on the web host: the provider account owner, or the Admin with the `age` key (H-7 of the earlier sizing) | product-manager with the delivery lead | Before H1 row 11 |
| OQ-ARCH-H1-2 (new) | Does the web host become the main target after H1, or stay a standby? It changes how long the old target is kept after a switch ([data-move.md](data-move.md) section 7) | delivery lead | Before the first switch |
| RISK-036 | Owned by ADR-021's security section | solution-architect | H1 |

---

## 12. Hosted-route proofs: the product-manager's A-HR-2 to A-HR-4 (v0.3, 2026-12-13)

**Source.** Release plan v0.74 section 5.6.2 (H1-P1 to H1-P4, A-HR-2 to A-HR-4); PRD v0.80 6.5 H1-N8; DL-753 (c4) (3), DL-755 (1). The customer's only route to go-live is now H1, so the proofs the deferred Windows rehearsal would have given are needed on the web host before H1's release decision. Code and documents read on `origin/master` `4f1be5cd`: `.github/workflows/windows-package.yml`, `deploy/windows/ci/exercise-backup.ps1`, `scripts/ensure-seed-version.ts`, [migration-transactions-note.md](migration-transactions-note.md), [railway-preview-guide.md](railway-preview-guide.md) section 9, [data-move.md](data-move.md) section 1.

### 12.1 A-HR-2: are the proofs already in the rows?

| Proof | Row(s) | Already held? | Change in v0.3 |
|-------|--------|---------------|----------------|
| H1-P1 DEF-163 on the web host's release job | Row 8 runs the migrations as a release job. It was sized on 23 Nov, before DEF-163 (1 Dec), so it holds neither the deploy lock, nor the interruption proof, nor the recovery runbook | **No** | **New row 20: 0.5 / 1 / 1.75** (12.2) |
| H1-P2 NFR-010 export timing on the web host | Row 18 names NFR-010 and the export at 500 parts with pictures, on staging with invented data (row 16) | **Yes** | None |
| H1-P3 a real send from the H1 host, then MAIL-1 to MAIL-4 | Row 14 (mail from the web host) and spike S-6 ([h1-day1-readiness.md](h1-day1-readiness.md) section 6). MAIL-1 to MAIL-4 are the delivery lead's own steps, recorded by QA: no developer-days | **Yes** | None. Calendar condition: H1's mailbox sign-in (D-7) must exist before the tail |
| H1-P4 the NFR-013 counterpart, two timed restores | Rows 10 and 11. Row 11 had one timed rehearsal; H1-P4 asks for two (the provider's daily backup and the weekly copy) | **Partly** | **Row 11: +0.25 / +0.5 / +0.75** |
| (A-HR-4) row 19's Windows half | Row 19 | — | **Row 19: −0.25 / −0.5 / −0.5** (12.4) |

**Net: +1 developer-day central (14.5 / 23.5 / 36.75).** For the product-manager's arithmetic (release plan 5.6.1, A-4): the build rows become **20.0** (was 18.5) and the tail rows **3.5** (was 4.0). With three lanes shared with CR-03 and the first update, that is about **+0.5 effective day** on the build. The tail stays 2 + 2 calendar days. The zero allowance of A-HR-2 becomes about half a day. Whether that moves "ready" or "live" past the holiday is the product-manager's arithmetic, not mine.

### 12.2 H1-P1 sized: DEF-163 on the web host's release job

**What already holds (on `master`).** Since #901, every new migration file wraps itself in `BEGIN` and `COMMIT`, and the failing-file test runs in Stage 11. The 31 older files are not self-wrapped, and they are not edited, because they are applied with checksums ([migration-transactions-note.md](migration-transactions-note.md)). The Windows deploy lock is a file lock under the install root, which a web host does not have.

**What H1 adds (target-neutral; no provider SDK, PI-2).**

| Part | What | L / C / H |
|------|------|-----------|
| (a) One release at a time | The release job runs in the protected GitHub environment, in a `concurrency` group with `cancel-in-progress: false`. A newer release then waits and never interrupts a running one, which is the DEF-163 cause. As a second guard, the job takes a PostgreSQL session advisory lock on a **direct** connection, never through a transaction-mode pooler, before `prisma migrate deploy`. It holds the lock until `ensure-seed-version` ends. A second job that cannot take the lock stops, says that another release is running, and changes nothing. Whether Prisma 7.10.1's own migrate lock already covers this is checked in the spike, not assumed. **Under the lock, the job runs the ADR-025 pre-flight first (v0.5; built in #1197, AQP-667; suspended on the hosted target pending AQP-688 in v0.6, lifted on 2026-12-27 in v0.8 after the hosted re-try passed on `f15a1c36`, see the DEF-243 row below)**, in the same order as the preview's pre-deploy command ([railway-preview-guide.md](railway-preview-guide.md) section 4): `scripts/migrate-preflight.ts`, then `prisma migrate deploy`, then, only if that fails, `scripts/migrate-preflight.ts --report` and a failed job, then `ensure-seed-version`. The pre-flight refuses with exit 3 ("MIGRATIONS NOT STARTED. Nothing was changed.") when a session has kept a transaction open for 10 s while holding table locks. The advisory lock is not a table lock, so the pre-flight does not see it. Each new migration file carries its own `SET LOCAL lock_timeout = '5s'`. Both are built, so they add no effort here | 0.25 / 0.25 / 0.5 |
| (b) Interruption | Add the "connection killed part-way" case to the failing-file test: end the backend after the first statement of a self-wrapped scratch file, then assert that nothing from the file remains | 0.25 / 0.25 / 0.5 |
| (c) Recovery runbook | The web-host README gets the P3009 steps, adapted from the preview guide's section 9. It adds one rule. **The first release runs on a new, empty database (A-HR-3), so a first release that is cut off is recovered by dropping and recreating that database.** Every later release applies only self-wrapped files, so the older files' exposure ends with the first release, which holds no data. It also carries the pre-flight's two messages and what to do for each, from the preview guide's section 4 (v0.5) | 0 / 0.25 / 0.25 |
| (d) Proof on staging, invented data | Two release jobs started together (the second waits or stops). A scratch failing migration on a staging-only branch, never merged, leaves nothing behind. The runbook is followed once. **One more run (ADR-025, Verification; v0.5):** a session left idle in a transaction on a staging table makes the release job refuse, with the pid named, and nothing changes. H1 does not rely on ADR-025 until this run has passed (DL-951 C3). QA records the result with no address, host name or credential | 0 / 0.25 / 0.5 |
| DEF-243 (AQP-688): the hosted pre-flight was suspended (v0.6, 2026-12-27); **lifted the same day (v0.8)** | On the hosted preview, the #1197 pre-deploy command failed at its first step, `scripts/migrate-preflight.ts`, with exit 1 ("could not connect to the database or read its sessions"). In the same step, `prisma migrate deploy` and `ensure-seed-version` work, and `ensure-seed-version` uses the same `createPrismaClient('script', MIGRATE_DATABASE_URL)`. The DL went back to the old command. **(v0.6, lifted in v0.8 below) Until AQP-688 is fixed, the hosted pre-deploy is `sh -c 'npx prisma migrate deploy && node --conditions=react-server --import tsx scripts/ensure-seed-version.ts'`, and the pre-flight is not in use on the hosted target.** The 5 s `lock_timeout` in each new file still applies. The pre-flight in part (a), the messages in part (c) and the ADR-025 run in part (d) wait for the fix. This row suspends the pre-flight on the hosted target only; the Windows install, update and restore keep it (ADR-025 Decision 6). **v0.7, the fix (#1235, merged as `f15a1c36`; QLT-03 of its focused review):** a network failure on connect is retried every second for about 12 s (16 s at most, 5 s cap per attempt), and only transient network codes are retried. A wrong password, a TLS or certificate error, a missing database and `57P03` fail at once. The first lock reading is tried once more after a network failure. A failure prints one extra `Diagnostic: step connect \| lock reading \| migration history` line with the error's class and code only, never its message, host or URL. A pass after a retry prints which attempt answered. Exit codes, messages and the refuse-or-go rule are unchanged. On Windows (local `127.0.0.1`), a stopped PostgreSQL now fails after about 12 s, not at once. ~~The suspension stays in force, pending the hosted re-try (AQP-688).~~ **v0.8: the suspension is lifted (2026-12-27).** The DL's hosted re-try passed with the #1197 command on app code `f15a1c36`. The log shows the pre-flight's pass line, "34 migrations found in prisma/migrations" and "No pending migrations to apply", and the deploy is Active. The #1197 command is in use on the hosted target again, so parts (a), (c) and (d) no longer wait, and the old command is history. **The cause is unproven:** the re-try passed on its first attempt, with no "answered on attempt" or "tried again" line. If it recurs, the `Diagnostic` line names the step, class and code | not sized (AQP-688) |
| | **Row 20** | **0.5 / 1 / 1.75** |

It sits in lane A, after row 8. Its code is reviewed in H1's combined review (row 17), because a release job can corrupt data (CLAUDE.md section 9 item 2).

### 12.3 A-HR-3: confirmed. The website starts with a new database, and no live data moves at go-live

- **There is no live data anywhere to move.** No Windows install exists for the customer (DL-753), and the preview holds test data only (RISK-054).
- **How the production database is filled.** It is created new (row 16). The first release runs every migration on it, which makes the structure and the 15 Process Master items at 0. Then `ensure-seed-version` stores configuration version 1, `bootstrap-admin` makes the first Admin (the runbook in FR-091's web column), and the Admin types the masters. The Admin can use the CR-04 import for customers if CR-04 has merged by then.
- **Consequence 1.** RISK-042's go-live part falls away. Master re-scores it.
- **Consequence 2.** Row 12 (the data move) stays in scope for H1-N3, the option to switch targets later. But its rehearsal of record is no longer a go-live prerequisite: it protects a later switch, not go-live. Both of its directions need a Windows side. With the local install deferred, that side is a throwaway Windows machine or a `windows-latest` runner. I keep its days in the sizing. Whether it moves after go-live is for the product-manager and master.
- **Consequence 3 (OQ-PM-34).** The data move takes the **whole** database ([data-move.md](data-move.md) section 1). Moving the preview would bring its test users, tasks, estimates and audit log along with the masters. So a carry-over of the preview's masters only is **not** "the same export and import". It is either the Admin typing them, or a new masters-only export and import, which is not in this sizing. I size it if the delivery lead wants it.

### 12.4 A-HR-4: confirmed, with one limit

Row 19's Windows half is **Windows CI Stage 13** (`windows-package.yml`) green on the H1 release head. It is not a staging VM. **What Stage 13 proves:**
- the zip is built;
- `install.ps1` runs on `windows-latest` with PostgreSQL 17;
- a backup and a clear run;
- `update.ps1` updates to a second release built from the same head;
- an update to a release that is broken on purpose rolls back;
- `restore.ps1` runs as far as the copy list;
- the Pester tests pass.

**What it does not prove**, and what returns with a re-opened rehearsal:
- an update from the G8 package of record to the H1 release (Stage 13 updates from a head to a copy of the same head);
- a full restore;
- real hardware.

So row 19 drops by 0.5 developer-day central.

### 12.5 Issues for other roles (their files are not edited here)

- **product-manager.** These answers change text in the release plan and the PRD:
  - Release plan 5.6.2, the H1-P1 row ("Not named in any row"): it is now **sizing row 20 (0.5 / 1 / 1.75)**, next to row 8.
  - Release plan 5.6.2, the H1-P4 row: row 11 now has two timed rehearsals (+0.5).
  - A-HR-2: replace the zero allowance with section 12.1's figures.
  - A-HR-3 and A-HR-4: both confirmed.
  - The row-19 paragraph ("I take no days off the forecast"): row 19 now drops 0.5 developer-day. It is netted in 12.1.
  - Release plan 5.6, the "Effort" cell, and 5.6.1 A-4: 23.5 developer-days (14.5 to 36.75); about 11.5 calendar days at 3 lanes (7 to 16); about 16 at 2 lanes (9 to 21); build 20.0 and tail 3.5.
  - OQ-PM-34's wording "the same export and import, with its own rehearsal" (release plan A-HR-3): see 12.3, consequence 3.
  - PRD 6.5, the NFR-013 web-host cell, "to be timed in H1's rehearsal": two rehearsals.
- **master.** Re-score RISK-042 on 12.3. Row 12's rehearsal of record is no longer a go-live prerequisite: rule on whether it moves after H1's go-live.
- **product-owner and scrum-master.** When the H1 epic is cut, row 20 is its own story (critical under CLAUDE.md section 9 item 2), with 12.2 (a) to (d) as its acceptance criteria.
- **qa-engineer** (adapting MAIL-1 to MAIL-4 for the web portal; [preview-email-setup-sheet.md](preview-email-setup-sheet.md)):
  - `/api/health` turns 200 as soon as the worker runs (S4). The heartbeat does not depend on `FEATURE_EMAIL`. So the health check belongs at S4, not in MAIL-4 as DL-755 S7 places it.
  - The assignment e-mail also needs the Settings switch **E-mail alerts** ON (BR-040).
  - The "Forgot password" link shows only while the **web** service has `FEATURE_EMAIL=on`.

---

## 13. Connection poolers and the two database time limits (v0.4, 2026-12-15)

### 13.1 What was found

- **The finding.** The 14.03 developer's local run (2026-12-15; throwaway containers, invented data; PgBouncer 1.26 in **transaction** mode; the evidence goes in #1112's body) showed:
  - `master`'s `poolConfigFor` (`src/server/repositories/prisma-client.ts:74-85`) sends `statement_timeout` and `idle_in_transaction_session_timeout` as **start-up parameters**, with the values of `POOL_SETTINGS` (`:40-66`): app 10 s and 30 s; worker and scripts 30 s and 30 s.
  - PgBouncer **refuses** that connection: `08P01 unsupported startup parameter: statement_timeout`. It accepts it only when `ignore_startup_parameters` lists both names.
  - With both listed, PgBouncer drops them. The two limits must then come from the database, for example `ALTER ROLE ... SET`.
  - The CR-04 confirm's `SET LOCAL` 30 s limit (branch 14.03, not on `master`) works through the pooler.
- **What this corrects.** ADR-021 context item 4 and section 6 fix 4 said a transaction-mode pooler "drops" the parameters. By default it refuses the connection, so the portal cannot start. Dropping is opt-in, and then the limits are gone **silently** unless the database sets them.
- **PgBouncer's own documentation** (`doc/config.md` and `NEWS.md`, read 2026-12-15):
  - `ignore_startup_parameters`: only parameters PgBouncer can track are allowed in start-up packets. All others raise an error unless listed.
  - `track_extra_parameters`: for a tracked parameter that PostgreSQL does not report back, PgBouncer applies the client's **start-up value** to the server connection whenever that client becomes active. Neither time limit is reported by PostgreSQL. The documentation does not name the version that brought this behaviour, so it is **to be proved** (13.3 (a)).
  - 1.26.1 fixes CVE-2026-107349, which can stop PgBouncer 1.20.0 to 1.26.0, but only when `ignore_startup_parameters` is not empty. It also makes `ignore_startup_parameters` win over a tracked parameter.

### 13.2 Where it applies

| Path | Pooler in the path? | Evidence | Effect today |
|------|---------------------|----------|--------------|
| G8, the Windows target (ADR-015) | **No.** The app and the worker connect straight to PostgreSQL on the same machine | Section 2 above; architecture section 3, `db` row; `deploy/windows/install.ps1:92, 821` (`127.0.0.1`) | None |
| The hosted preview (temporary, not H1) | **No, as documented.** A direct connection over the provider's private network to its plain PostgreSQL template, port 5432 | `railway-preview-guide.md:14, 46` on `master` (that file is not on the records branch). The preview has run `master` code since 2 Dec. A refusing pooler would have stopped every connection | None, unless a pooler is put in front of it |
| H1, the web host | **Unknown.** The pair is not chosen (h1-day1-readiness Q-1). The plan is the provider's **session-mode** pooler (h1-day1-readiness section 1), not yet proved (S-2). A serverless host is often pointed at the transaction-mode string to save connections. The alternative pair's managed pools are PgBouncer, mode not checked | ADR-021 context item 4 and decision 4; section 2 "Timeouts" row; section 6 fix 4 | **The portal fails at its first connection** if `DATABASE_URL` is a transaction-mode string |
| H1's Web host package job (section 5) | **Yes, by design** | Section 5, row 1 | Fails unless configured as 13.3 (a) |
| CR-04 AC-4, pooler half (#1118, after G8) | **Yes** | EPIC-14, story 14.03 AC-4; cr04-customer-master-sizing.md section 5 | Needs 13.3 (a) |

### 13.3 The deploy rule, until fix 4 lands

1. **`DATABASE_URL`**: a direct connection or a **session-mode** pooler. Never a transaction-mode string. On a managed database, the connect page names the mode; a separate pooler port is often the transaction-mode one. Check the word "transaction" on the page; do not go by the port.
2. **`MIGRATE_DATABASE_URL`**: a direct connection. Use a session-mode pooler only if a direct connection is not available. Never transaction mode: `prisma migrate deploy` needs one session from start to end.
3. **Check after the first deploy:** the app log has no `08P01` line, and sign-in works. In the spike (S-2), the team also confirms the values with a one-off script, in `spikes/`, that builds a client with `poolConfigFor('app', …)` and runs `SHOW statement_timeout` and `SHOW idle_in_transaction_session_timeout` (expected `10s` and `30s`).

Transaction mode is allowed only in one of these forms:

- **(a) A PgBouncer we run ourselves** (the H1 CI job, #1118, a container host). Use **version 1.26.1 or later**.
  - First choice: `track_extra_parameters = statement_timeout, idle_in_transaction_session_timeout`. This keeps each kind's own values (app 10 s; worker and scripts 30 s), with no role settings needed. **Prove it before relying on it:** an app client and a worker client through the pooler read `10s` and `30s` with `SHOW`, in that order and then reversed, on the same server connection (`default_pool_size = 1`).
  - Otherwise: `ignore_startup_parameters = statement_timeout, idle_in_transaction_session_timeout`, **always with the role settings in (c)**.
  - Never list a name in both settings. From 1.26.1, `ignore_startup_parameters` wins, and the limits are gone again.
- **(b) A managed transaction-mode pooler** (no pooler settings to change): only after fix 4 lands (13.4), and with the role settings in (c).
- **(c) Role settings.** Run once per database, as the role that created the portal's roles (on a managed database, the provider's admin user):

  ```sql
  ALTER ROLE accucut_app IN DATABASE <database> SET statement_timeout = '10s';
  ALTER ROLE accucut_app IN DATABASE <database> SET idle_in_transaction_session_timeout = '30s';
  -- Check: one row, holding both settings.
  SELECT r.rolname, s.setconfig
  FROM pg_db_role_setting s JOIN pg_roles r ON r.oid = s.setrole
  WHERE r.rolname = 'accucut_app';
  ```

  - The values are `POOL_SETTINGS.app` (`prisma-client.ts:42-49`), the strictest of the kinds that share `accucut_app`.
  - **Not on `accucut_owner`.** It runs the migrations and `ensure-seed-version`, which must not be cut off at 10 s. It always connects directly (rule 2), so its start-up parameters arrive.
  - **Not on `accucut_backup`.** `pg_dump` runs long.
  - **Safe on every target.** A start-up parameter overrides a role setting. Where the app's parameters arrive (a direct or session-mode connection), nothing changes. The role setting is only the floor when a pooler drops them.
  - **Cost.** Through a pooler that drops the parameters, the worker and the scripts that use `accucut_app` (`bootstrap-admin`, the Admin password reset) get 10 s instead of 30 s. Their statements are small: heartbeat, outbox-send, overdue-scan, daily-digest, backup-watch and log-prune on `master`. A transaction that needs longer sets `SET LOCAL statement_timeout` inside itself, as the CR-04 confirm does.

**Two things not to do:**
- `ignore_startup_parameters` **without** the role settings. It removes ruling R4's limits silently. A hung statement then holds a connection for ever, and an abandoned transaction keeps its locks. RISK-056's margin also assumes a hand edit's writer is bounded.
- A session `SET` after connecting (the pool's `connect` event). In transaction mode, the `SET` lands on whichever server connection serves that one transaction. It leaks to other clients and is gone for the next transaction.

### 13.4 Code change: the architect's recommendation (the code is the developer's)

- **Before G8: no change.** Neither G8's Windows path nor the preview has a pooler (13.2). The head is frozen (4a9b59d3). The change would touch `create-roles.psql`, which `install.ps1` runs, and its Pester tests, so it fails DL-350 (3) H-a and H-b (section 7).
- **In H1, sizing row 7** (effort unchanged, 1 / 1.75 / 2.75), fix 4 in this form:
  1. Profile `pooler: 'none' | 'session' | 'transaction'`. For `'transaction'`, `poolConfigFor` leaves out the two time limits and still sends `application_name`, which PgBouncer tracks. The values stay constants (R4, STD-15).
  2. The role settings of 13.3 (c) go into `create-roles.psql` on **both** targets, as the floor. They change nothing where the start-up parameters arrive. The Pester tests are updated.
  3. A worker or script transaction that needs more than 10 s uses `SET LOCAL statement_timeout`. None is known on `master` today.
  4. A test connects through PgBouncer in transaction mode and asserts the two `SHOW` values per kind. This is the #1118 CI job.
- If S-2 passes on the provider's session-mode pooler and H1 uses it, items 1 and 3 can wait. **Item 2 is still recommended,** because it turns a silent loss of the limits into a bounded one.
- **Rejected:** a session `SET` after connecting (13.3), and `SET LOCAL` in every transaction alone (it does not cover statements outside a transaction, which are most reads).

### 13.5 What it means for G8 and H1

- **G8:** not blocked. No G8 path, and not the preview, has a pooler. G8 is not a go-live approval for any environment (RISK-054).
- **H1:** a real risk. If H1 is set up with a transaction-mode string, the portal fails at its first connection. If someone then "fixes" it with `ignore_startup_parameters` alone, the limits are lost silently. Proposed to master as a new risk (the architect's hand-off of 2026-12-15).
- **The delivery lead's H1 steps:** take the direct or session-mode string, never the transaction-mode one (h1-day1-readiness section 2).

### 13.6 Issues for other roles (their files are not edited here)

- **master:** record the new risk; note against ADR-021 that context item 4 is corrected.
- **developer (14.03, #1112):** put the run's evidence in the PR body: the PgBouncer version and the two settings used. The CI job #1118 uses 13.3 (a).
- **scrum-master and product-owner:** when H1 is cut, the row 7 story carries 13.4 items 1 to 4 as acceptance criteria. It is critical under CLAUDE.md section 9 item 2 (database access).
- **orchestrator:** pass the H1 rule to the delivery lead with Q-1.
