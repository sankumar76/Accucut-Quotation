# Hosting release H1: day-1 readiness list

| Field | Value |
|-------|-------|
| Version | 0.2 (2026-12-15; 0.2 adds the database connection rule under account 2 in section 2, a note in section 1 and the transaction-mode check in S-2, after a transaction-mode pooler was found to refuse the portal's connection: [hosting-h1-dual-target.md](hosting-h1-dual-target.md) section 13. Earlier: 0.1 (2026-12-07)) |
| Owner | solution-architect |
| For | The delivery lead (plain-language list of what must be in place before the H1 build starts) |
| Status | Documentation only. Before G8 only no-code preparation is allowed: no code, no infrastructure change and no account sign-up by an agent |
| Decision it serves | DL-620 (2026-12-07, master): H1 no longer waits for the customer's Release 1 sign-off. The build starts straight after G8 (forecast about Mon 14 Dec). Before G8, only no-code preparation is allowed. "Public access" (DL-620 (6)) means the portal is reachable at the company domain over HTTPS, and sign-in is still required for everything |
| Builds on | [ADR-021](adr/ADR-021-deployment-targets.md) (one codebase, two set-ups; rules PI-1 to PI-10; controls SEC-1 to SEC-9), [hosting-h1-dual-target.md](hosting-h1-dual-target.md) (sizing, spike S-1 to S-5), [data-move.md](data-move.md), release plan 5.6, PRD OQ-PM-16, RISK-036 |

**In one line:** day 1 needs four things:
- the provider pair chosen (question Q-1 in section 7);
- the host and database accounts open in the company's name;
- the sub-domain agreed with the company's IT owner;
- OQ-PM-16 (b) answered.

The mail sign-in should also be agreed by then. Everything else in this list is checked before H1 goes live, not before it starts.

---

## 1. Where it runs, and what it costs

All prices are in US dollars a month, before tax (GST may apply; ask the company's accountant). **Check every price on the provider's pricing page on the day you sign up.**

| Part | Recommended | Expected cost | Alternative |
|------|-------------|---------------|-------------|
| Web app and scheduled jobs | **Vercel Pro, functions in Mumbai (`bom1`)** | About $20 to $30: $20 a month per developer seat, with $20 of usage included. One seat is enough | DigitalOcean App Platform, Bangalore: about $30 (a 2 GiB web container at $25 plus a 512 MiB worker at $5) |
| Database (PostgreSQL 17) | **Supabase Pro, Mumbai (`ap-south-1`)** | About $25: the smallest ("Micro") database is covered by the $10 compute credit; 8 GB disk and 7 days of daily backups are included | DigitalOcean Managed PostgreSQL, Bangalore: from $15.15 (1 GiB) or $30.45 (2 GiB), with daily backups and 7 days of point-in-time recovery |
| Off-provider weekly backup copy (encrypted) | A storage bucket at a second provider (for example Backblaze B2 or Cloudflare R2) | Under $1 | AWS S3 in Mumbai, if the copies must stay in India |
| Uptime monitor | A free external monitor with 5-minute checks | $0 | Any paid monitor |
| Mail | The company's Microsoft 365 mailbox (the sign-in mode is already built) | $0 extra | A transactional mail service over SMTP: $0 to $20 |
| Log storage for 30 days (NFR-024) | A log drain to a neutral log store | $0 to $10 | — |
| **Total, production** | | **about $46 to $76 a month (central about $50)** | DigitalOcean pair: about $46 to $80 |
| Staging (a second, smaller set-up for testing) | Vercel preview deployments plus a second small database | about $10 more | — |

**The alternatives come as a pair.** ADR-021 rule PI-6 keeps the app and the database in the same region, so the choice is Vercel plus Supabase (both in Mumbai) or DigitalOcean app plus DigitalOcean database (both in Bangalore). Mixing them adds delay to every page.

**Why Vercel plus Supabase is first choice.** This is the pair you named and the pair already sized (sizing section 10). Vercel's published limits fit this portal:
- Pro functions run for up to 800 s with up to 4 GB of memory. Our largest export took up to 67.4 s and about 1 GB on the delivery PC (ADR-017).
- Streamed responses are exempt from the 4.5 MB limit. H1 fix 1 already streams the export.
- Outbound mail on port 587 is open.
- Jobs can run every minute on Pro.
- Vercel overwrites the client-address header, so a visitor cannot forge it.

Both parts have a Mumbai region. Nothing ties the code to Vercel or Supabase: no provider SDK (PI-2), plain PostgreSQL (PI-4), and a move is a data move plus new settings (PI-7).

**Why DigitalOcean is the alternative and not first choice.** It runs the same container and worker as on the Windows server, at flat monthly prices, all in India. But two facts could not be confirmed:
- Users report a hard 100-second limit on one web request. Our slowest export took 67.4 s on the delivery PC, and a shared container may be slower.
- DigitalOcean blocks outbound mail ports on its Droplets. Its App Platform page says only that SMTP ports cannot be opened on containers, and it does not say whether outbound sending on port 587 works.

Either gap would need a check on day 1.

**Not recommended:**
- **Railway**, which runs today's preview: it has no India region (Singapore is the nearest), it sends mail only on Pro, and its client-address header is reported inconsistently. The preview showed its edge addresses (RISK-036).
- **Render**: no India region.

**Two things that cost H1 work on Vercel** (for the day-1 spike, not for you to act on):
1. Vercel has no always-on worker. The jobs run through the HTTP job endpoints called by a scheduler (ADR-021 PI-9, already in the sizing). The health check's worker heartbeat must then come from those job runs.
2. A Vercel function has no `pg_dump`, so the weekly encrypted copy (sizing row 10) must be made somewhere else, for example by a scheduled job in a protected GitHub environment. This may add about half a day to row 10.

**What I checked, on 2026-12-07, on the providers' own pages:**
- Vercel: function limits, the request headers, the regions (`bom1` Mumbai), the Pro price and cron limits.
- Supabase: the Pro price, compute credit, backups and the Mumbai region.
- DigitalOcean: the App Platform prices, the Bangalore region for App Platform, databases and Spaces, the database prices, PostgreSQL 17 with 7-day recovery, the `do-connecting-ip` header and the SMTP block page.
- Railway: prices, regions and the SMTP rule.

**What I could not check:**
- Bucket and monitor prices.
- Supabase connection limits, the Micro size and whether a direct connection needs a paid IPv4 add-on. The plan is to use the session pooler, which avoids it. **Not the transaction pooler:** today's code cannot connect through it (added 2026-12-15; section 2, account 2).
- Whether Vercel's Hobby plan may be used commercially. Assume it may not, and use Pro.
- DigitalOcean's request time limit and outbound mail rule on App Platform.
- Whether `do-connecting-ip` can be forged.

---

## 2. Accounts to create or own

Every account belongs to **the company, not a person**:
- Sign up with a shared role mailbox, for example `it-admin@<company-domain>`, not a personal address.
- Turn on two-step sign-in (MFA).
- Give at least two named administrators access: the company's IT owner and you.
- Pay with a company card.
- Keep the credentials in the company's password manager.

| # | Account | What it is for | Owner | Notes |
|---|---------|----------------|-------|-------|
| 1 | Host (Vercel team, Pro) | Runs the portal and its scheduled jobs; holds the runtime secrets | Company | One paid developer seat; others can be viewers |
| 2 | Database (Supabase organisation, Pro, project in Mumbai) | The portal's data and the provider's daily backups | Company | **Turn the Data API off before the first table exists** (SEC-3, PI-5). **When you copy the database's connection strings (added 2026-12-15):** take the **direct** one, or the **session**-mode pooler one, for both the app and the migrations. **Never the transaction-mode one.** The portal cannot connect through it today, and the usual workaround silently removes two safety limits ([hosting-h1-dual-target.md](hosting-h1-dual-target.md) section 13.3). The connect page names the mode. Go by the word "session" or "transaction", not by the port number |
| 3 | Mail sending (Microsoft 365) | Alerts and password-reset mail from a mailbox such as `quotes@<company-domain>` | Company IT (tenant administrator) | The tenant administrator creates an app sign-in for that mailbox (the `oauth2-client-credentials` mode that is already built). **Use a different client secret from the Windows server's** (SEC-4) |
| 4 | Domain registrar and DNS | The sub-domain and the mail records | Company IT (already exists) | Make sure it is in the company's name, renews automatically, has MFA on and has registrar lock on |
| 5 | Backup bucket (a second provider) | The weekly encrypted copy kept away from the database provider | Company | Its key may **write only**. The decryption key stays with the Admin and never reaches the host (SEC-4) |
| 6 | Uptime monitor | Checks the portal every 5 minutes and alerts by e-mail and phone | Company | Alerts go to the IT owner and to you |
| 7 | GitHub (exists) | Deploys to production only through a protected environment with you as required reviewer | Today a personal account (`sankumar76`) | See decision D-6 (section 7) |

---

## 3. DNS on the company domain

**Who changes it:** the company's domain or IT owner, in the DNS account (account 4). Agents never touch it.

**When:** ask the domain owner now, because they need lead time. But **the portal's record (the CNAME) is added only after H1's security review has passed.** Pointing the company domain at the web host before that review is a RISK-036 trigger (DL-620 (9)), and so is loading real data on it. Until then, testing uses the host's own address and invented data only. The mail records (SPF, DKIM and DMARC) can be checked or fixed at any time.

| Record | Name | Points to | Why |
|--------|------|-----------|-----|
| CNAME | `quotes` (the full address becomes `quotes.<company-domain>`; the name is decision D-2) | The target Vercel shows when the domain is added to the project | Sends visitors to the portal. Vercel then issues and renews the HTTPS certificate itself |
| TXT (only if Vercel asks) | `_vercel` | The value Vercel shows | Proves the company owns the domain |
| CAA (only if the domain already has CAA records) | `<company-domain>` | Allow the certificate authority Vercel names | Without it the certificate cannot be issued |
| TXT (SPF) | `<company-domain>` | Must include Microsoft 365 (`include:spf.protection.outlook.com`) | Lets receivers trust mail sent from the portal |
| CNAME (DKIM) × 2 | `selector1._domainkey`, `selector2._domainkey` | The values Microsoft 365 shows | Signs the mail |
| TXT (DMARC) | `_dmarc` | Start with `v=DMARC1; p=none; rua=mailto:dmarc@<company-domain>`, then move to `p=quarantine` | Tells receivers what to do with forged mail |

The database needs no DNS record. If a transactional mail service is used instead of Microsoft 365, its own SPF and DKIM values replace the Microsoft ones.

**What to ask the domain owner (copy as it is):**
1. Where is the DNS for `<company-domain>` managed, and who can change it?
2. Can you add a CNAME for `quotes` (or the name we choose) pointing to the value our host gives us, and a TXT record if the host asks for one?
3. Does the domain have CAA records? If yes, please allow the certificate authority our host names.
4. Is our mail on Microsoft 365? Do SPF, DKIM and DMARC already exist for the domain, and what is the DMARC policy?
5. Can you create, in Microsoft 365, an app sign-in that lets one mailbox (`quotes@<company-domain>`) send mail, and give its values to the delivery lead through the password manager, not by e-mail?
6. Is the domain in the company's name, set to renew automatically, with registrar lock and MFA on?
7. Please do not add the portal's CNAME until we confirm that the security review has passed. On that day, please add it with a TTL of 5 minutes.

---

## 4. OQ-PM-16 (b): data residency of cost data

**What it asks.** Rates, materials, formulas, calculated values and approved prices are **Restricted** (architecture 5.3). May they be held by a third-party managed provider? If so, on what terms: where the data sits, and who at the provider can reach it?

**Recommended answer.** **Yes**, with the classification unchanged (still Restricted), on these terms:
- The app, the database and the provider's backups are in **India**: Mumbai, or Bangalore for the alternative.
- Every account is owned by the company, with MFA.
- The company accepts the provider's data-processing terms.
- The provider's own data API is off, and no foreign role holds rights on the portal's tables (SEC-3).
- Data is encrypted in transit and at rest. Provider staff reach it only under the provider's published support policy.
- The off-provider weekly copies are encrypted, and only Accucut holds the key. So they may sit outside India unless you choose otherwise (decision D-4, section 7).

This is not legal advice. If the company has a customer contract or policy about where its data sits, that wins.

**Impact.**
- Only providers with an Indian region qualify. That rules out Railway and Render and supports the recommendation in section 1.
- There is no cost difference, and pages are faster for users in India.
- It satisfies ADR-021 PI-6 and SEC-8.
- It removes one of the four day-1 conditions in the sizing (A-H1-1).

---

## 5. Security for public internet access

| Item | What must be true | When | Checked by |
|------|-------------------|------|------------|
| HTTPS (TLS) | The host issues and renews the certificate. `APP_ORIGIN` is `https://quotes.<company-domain>`. Plain HTTP redirects. HSTS and the portal's security headers are present | Before go-live | An SSL test (grade A) and a security-headers check |
| Secret store | All runtime secrets are kept in the host's encrypted settings: the database URL, `AUTH_SECRET`, mail secrets, the jobs secret and the bucket key. **New values, never copied from the Windows server.** The migration URL and the deploy token live only in a protected GitHub environment. Nothing goes in the repository, which is public | Day 1 | H1 security review; Gitleaks |
| Sign-in throttle and lockout behind the proxy | The per-account lock (5 failures, 15 minutes) already works. The **per-address** limit needs H1 fix 2, because the Railway preview saw only the host's edge addresses. On Vercel the setting is the address header Vercel overwrites (`x-vercel-forwarded-for`). Go-live check C5-W: from two networks the portal sees two different caller addresses, and a forged header changes nothing | Before go-live | Unit tests; C5-W |
| Admin access to the portal | As built: strong password rule, argon2id, a 12-hour session, step-up password for sensitive actions. Two-step sign-in (MFA) or an IP allow-list is a product decision (SEC-1; decision D-5) | Before go-live | H1 security review |
| Admin access to the provider consoles | MFA on every account in section 2. At least two administrators. No shared logins. Production deploys only from `master` through the protected environment | Day 1 | You, with the IT owner |
| Database exposure | The Supabase Data API is off **before** the first migration. The connection uses TLS with certificate checks. Network access is restricted where the plan allows. If the Data API is ever found on, that is a RISK-036 trigger (DL-620 (9)) | Day 1 (the setting); before go-live and nightly (the check) | The "no foreign grants" query (SEC-3) |
| Domain and real data | The company domain points at the web host, and real data is loaded on it, only after H1's security review passes (RISK-036 trigger, DL-620 (9)) | Go-live | The security review record, before the CNAME and before the data move of record |
| Backups and a restore test | The provider takes a daily backup, kept 7 days. A weekly encrypted copy goes to the bucket, kept 2 years. **One timed restore into a fresh database before go-live**, within the 4-hour target. Who restores is OQ-ARCH-H1-1 | Before go-live | Restore rehearsal record |
| Data residency | As section 4 | Day 1 | OQ-PM-16 (b) answer |
| Mail authentication | SPF, DKIM and DMARC as in section 3. A test mail from the portal shows "pass" for all three | Before go-live | Mail header check |
| Uptime monitoring | An external check every 5 minutes on `/api/health`. Alerts reach the IT owner and you. The health check must count the scheduled-job heartbeat, so that missing jobs show up; on the preview health answered 503 because no worker ran | Before go-live | A forced-failure test |
| Dependency and secret scans | The existing required CI checks stay: Gitleaks, the cost-confidentiality scan, GitHub secret scanning and Dependabot. H1 adds the "no provider SDK" check (PI-2) | Every pull request | CI |
| Incident contact | A named company role (the IT owner) is first contact, and you are the backup. Keep a one-page runbook: who to call; how to take the portal offline (remove the domain or pause the project); how to rotate every secret; how to tell users. Check whether CERT-In's 6-hour reporting rule applies to the company (not legal advice) | Before go-live | The runbook exists and names people by role |

---

## 6. Day 1 itself: the spike and the rehearsal order (after G8; for the team, not for you)

The spike is code, so it runs on H1's day 1, after G8. It uses invented data only, in `spikes/`, and is never merged. The exception is if you answer C to master's question in DL-620 (8).

| ID | Question | Pass |
|----|----------|------|
| S-1 | Does the host deliver a streamed export of 97.5 MB (500 parts with pictures)? | The whole file downloads, inside the time and memory limits |
| S-2 | Do Prisma 7 and the `pg` adapter work through Supabase's **session** pooler, keeping the start-up time limits? Also: does the **transaction** pooler refuse or drop them (added 2026-12-15)? | Yes means fix 4 items 1 and 3 are not needed ([hosting-h1-dual-target.md](hosting-h1-dual-target.md) 13.4) |
| S-3 | Can the role SQL run without a superuser? | `migrate deploy` as `accucut_owner` succeeds |
| S-4 | Is the Data API off, and does the "no foreign grants" query return no rows? | Both |
| S-5 | Does a Windows backup restore into the managed database ([data-move.md](data-move.md) steps 6 to 8)? | Every step-9 check passes |
| **S-6 (new)** | Does a test mail leave the host on port 587 through the chosen mailbox? | The mail arrives, and SPF, DKIM and DMARC pass |
| **S-7 (new)** | Where does the weekly `pg_dump` copy run, since Vercel functions have no `pg_dump`? | One place is chosen and makes one encrypted copy in the bucket |

If the pair is DigitalOcean (Q-1 (b)), S-1 must also show that an export of 500 parts with pictures finishes inside the reported 100-second request limit.

**Rehearsal order against CR-03 (DL-530 (4)).** CR-03 and H1 both start at G8 (DL-620 (C)).
- The **data-move rehearsal of record is the one run after the last migration of both CR-03 and H1.** An earlier rehearsal is practice only. No real switch of targets relies on it.
- CR-03's new table must be in the data-move manifest before that rehearsal (C3-6b).
- One named owner (the orchestrator names them at G8) holds the shared migrations, the data-move procedure and the backup sizing.
- If a rehearsal has to be re-run, H1's plan shows it.

---

## 7. Questions for the delivery lead (in this order; one at a time, after any G8-critical question)

**Q-1 (first, because accounts and the domain take lead time).** Which host and database pair should the H1 web set-up use?
- **(a) Recommended:** Vercel Pro (Mumbai) with Supabase Pro (Mumbai), about **$50 a month** (range $46 to $76). It best fits the export's size and time, both parts are in India, and it is the pair you named.
- **(b)** DigitalOcean App Platform with DigitalOcean Managed PostgreSQL (Bangalore), about $46 to $80 a month. It is simpler to run, but two limits are unconfirmed (section 1).
- **(c)** Another provider that has an Indian region. That needs a new check by the architect and adds a few days.

**Q-2: OQ-PM-16 (b).** May the portal's Restricted cost data (rates, formulas, prices) be held by a managed provider?
- **(a) Recommended:** yes, in India only, on the terms in section 4.
- **(b)** Yes, in any region.
- **(c)** No. H1 would then need a server the company runs itself.

**Q-3: OQ-PM-16 (a).** After G8, how should the lanes be shared between H1, CR-03 and the first update? Customer findings are triaged under DL-620 (5) in every case.
- **(a) Recommended:** two lanes on H1 from G8, and one lane on CR-03 and the first update. A Sev-1 or Sev-2 customer finding takes priority over all of them. H1 then takes about 15 calendar days from day 1 (range 8 to 20).
- **(b)** Three lanes on H1 first: about 11 days (range 7 to 15). CR-03 and the first update wait.
- **(c)** The first update and CR-03 first, then H1.

**Q-4: OQ-ARCH-H1-1.** Who restores the web set-up's data after a loss?
- **(a) Recommended:** two roles, as the product-manager proposed.
  - For a recovery within the last 7 days, the company's provider account owner (the IT owner, or you) restores from the provider's console.
  - For anything older, or a provider loss, the Admin restores the weekly encrypted copy into a new database, using their key on an operator machine, as on Windows.
- **(b)** Only the provider account owner, from the console. Copies older than 7 days are then out of reach unless the Admin's key is used.
- **(c)** Only the Admin, from the weekly copy. The recovery point becomes up to 7 days instead of 1.

**Q-5: OQ-ARCH-H1-2.** After H1 goes live, which set-up holds the live data?
- **(a) Recommended:** the web host becomes the main set-up, which is your "100 % complete" goal. The Windows server stays installed and updated as a standby for 30 days after the switch, then follows [data-move.md](data-move.md) section 7.
- **(b)** The Windows server stays main, and the web host is a standby.
- **(c)** Decide at the H1 release decision.

**Smaller decisions (they can wait until the accounts are opened):**

| ID | Decision | Options | Recommendation |
|----|----------|---------|----------------|
| D-2 | The portal's web address | (a) `quotes.<company-domain>`; (b) `rfq.<company-domain>` (matches the "RFQ Portal" name from CR-01); (c) another sub-domain | **(b)** if the portal is called RFQ Portal, otherwise (a). Use a sub-domain, not the main domain, so the company website is not affected |
| D-4 | Where the weekly encrypted copies sit | (a) A bucket at a second provider, any region (encrypted, key with Accucut); (b) a bucket in India (AWS S3 Mumbai); (c) on Accucut's own Windows server | **(a)**: the simplest, and a provider failure cannot reach the copies. (b) if Q-2 must also cover encrypted copies |
| D-5 | Extra protection for Admin sign-in on the internet | (a) As built (password, lockout, step-up) for H1, with two-step sign-in (MFA) as a later product item; (b) an IP allow-list on the host for Admin pages; (c) build MFA inside H1 | **(a)**. (c) is new scope for the product-manager and would move the H1 date |
| D-6 | Who owns the GitHub repository | (a) Move it to a GitHub organisation owned by the company before H1 go-live; (b) keep it on the personal account and give the company admin access | **(a)**. It does not block day 1 |
| D-7 | Mail for H1 | (a) The company's Microsoft 365 mailbox, with its own client secret for H1; (b) a transactional mail service over SMTP | **(a)**, if the IT owner can set it up by day 1. Otherwise (b), which is a settings change only, not a code change |

---

## 8. Issues for other roles

- **solution-architect (done in this commit):** ADR-021 amended for DL-620: the entry paragraph, follow-ups 2 and 4, and verification bullet 1.
- **solution-architect (H1 day 1):** spike items S-6 and S-7 (section 6). S-7 may add about half a day to sizing row 10.
- **orchestrator:** put Q-1 to Q-5 to the delivery lead one at a time, Q-1 first, after any G8-critical question (DL-620 (7) (d)).
- **product-manager:** D-5 (MFA) if the delivery lead wants it. Restate release plan 5.6 with the answers to Q-3 to Q-5.
