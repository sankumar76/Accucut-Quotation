# DEF-239: The DL-941 check sheet offered the `BEGIN READ ONLY` ... `ROLLBACK` form for a web query screen; the screen left a transaction open and the customer-details migration waited about 30 minutes on the hosted preview

| Field | Value |
|-------|-------|
| Story / AC | AQP-582 (STORY customer details, CR-04); DL-941 pre-update check sheet (`docs/07-qa/dl941-pre-update-checks.md`) |
| Jira / GitHub | Not created (records-only run; no Jira or GitHub writes). Recommended: a Jira Bug linked to AQP-582 with label `aiid-DEF-239`, and a mirrored GitHub issue |
| Severity | **Sev-3 Moderate** (QA's rule). Impact: a stalled deploy for about 30 minutes on the hosted preview, no data change, no data loss, and a fix on the spot (end the idle session). Not Sev-2: the preview is not a live customer system and the update completed. Would be Sev-2 if the same sheet text were used on a live system. |
| Priority | P2 (the demo copy is still to be updated, and the sheet must be right before then) |
| Type | Test (the QA check sheet gave unsafe instructions for a web query screen). The database change itself is not at fault. |
| Status | **Fixed in the sheet (QA, 2026-12-23); verification: the demo copy update and any later use of the sheet.** Earlier: New |
| Found by / date | The delivery lead (run on the hosted preview); recorded by qa-engineer, 2026-12-23 |
| Build / commit | Master `bf9b3a34` (the update that was being deployed). Sheet as of docs branch head `0ef0f440`. |
| Environment | The hosted preview's database, through the hosting provider's web query screen, on 2026-12-23. PostgreSQL. |

## Steps to Reproduce
1. On a hosted database, open the provider's web query screen, which runs the statements typed into it one at a time.
2. Paste the section 3 form of the sheet: `BEGIN READ ONLY;`, then the plain check query, then `ROLLBACK;`, and run it statement by statement. (The sheet said "if the screen allows several statements at once, paste the version below"; the screen accepted the paste but ran it one statement at a time.)
3. The `BEGIN READ ONLY;` statement opens a transaction in the screen's own session. The query then reads the customers table. If the closing `ROLLBACK;` does not reach that same session, the session stays `idle in transaction`.
4. Start the update, which applies `20261222120000_customer_master_details`. It changes the customers table and must wait behind the lock the idle session holds.

Step 4 was not repeated by QA (that would need a database and QA does not touch the hosted preview); the sequence is taken from the delivery lead's report and from how PostgreSQL locks behave.

## Expected Result
The read-only check leaves nothing open. The update starts and completes in the usual time.

## Actual Result
- The migration `20261222120000_customer_master_details` waited for a lock for **about 30 minutes**.
- Cause (delivery lead's finding): the web query screen ran the sheet's `BEGIN READ ONLY ... ROLLBACK` form one statement at a time. That left the screen's own session **idle in transaction**, holding a lock on `customers`. A later `ROLLBACK` typed in the screen did not reach that session.
- Fix on the day: the delivery lead ended that session with `pg_terminate_backend(<pid>)`. It was a read-only session, so **no data changed**. The migration then completed, and the hosted preview is on master `bf9b3a34` with a good deploy.

## Evidence
- The delivery lead's report, relayed by the coordinator on 2026-12-23. QA has no log or screenshot of the stall, and none is attached (no secrets, project names, addresses or user names are recorded here).
- The sheet text that caused it: section 3, step 2 as of `0ef0f440` ("If the screen allows several statements at once, paste the version below ...").
- QA's earlier proofs (22 Dec 2026) ran the wrapped form only in psql, where all lines run in one session; neither proof used a web query screen. The sheet's appendix now says so.
- The check results from the same day are not affected: the hosted preview returned 126 / 0 / 0 on the plain query, and the demo copy 50 / 0 / 0 (both pass; see section 8 of the sheet).

## Suspected Area (optional)
The sheet's section 3 gave the wrapped form as the way to run the check on a web query screen, on the assumption that the screen would run the lines together. That assumption was not tested against the screen. The root cause is a gap in the QA proof, not in the portal.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Immediate fix on the hosted preview (ended the idle read-only session; the migration completed) | delivery lead | 2026-12-23 | n/a (an action on the database; no data changed) |
| Sheet corrected: web screens use ONLY the plain query (top note and section 3); the wrapped form is marked command-line only; section 7 added, a read-only diagnostic for a stuck update; section 8 added, the 23 Dec results | qa-engineer | 2026-12-23 | `docs/07-qa/dl941-pre-update-checks.md` (this commit) |
| Regression test added | n/a (document defect; no code) | | |
| Verified | qa-engineer | | At the demo copy update, and the next time the sheet is used |

## Residual risk and follow-ups
- **The demo copy** is updated next, from its own backup. The corrected sheet has no wrapped form for a web screen. The demo copy's check ran on the demo database (50 / 0 / 0), not through a web screen, and does not rely on the wrapped form.
- **Any later migration** that changes the customers table (or any table a web-screen read touched) is exposed to the same wait if someone leaves a transaction open. Section 7 of the sheet gives the read-only diagnostic. Ending a session stays the delivery lead's decision.
- **Architect (for information, not a QA ruling):** a bounded lock wait for migrations (for example a lock timeout so a blocked migration fails fast and can be retried, instead of waiting without a limit) would turn a silent 30-minute stall into an immediate error. This is a suggestion for the solution-architect; QA does not change production code.
