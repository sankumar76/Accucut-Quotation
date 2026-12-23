# Before you update the hosted preview or the demo copy: a short read-only check (DL-941)

Owner: QA. Date: 2026-12-22. Revised: 2026-12-23 (see DEF-239 and section 7). Story: AQP-582 (customer details, CR-04). Time needed: about 10 minutes per set-up.

**On a web query screen, use ONLY the plain query in section 2.** Never paste the `BEGIN READ ONLY` ... `ROLLBACK` form there. A web screen may run each statement separately and leave a transaction open, which can stall the update that follows (this happened on 23 Dec 2026; see DEF-239 and section 7).

## 1. What this is and why

The next update changes the layout of the portal's database, and before it does we want to read three numbers from each database that holds data worth keeping (the hosted preview and the demo copy). The check only reads: it changes nothing, it sends nothing anywhere, and it returns three counts and no customer names, phone numbers or other values.

Please do not run the update (the Sync fork step on the hosted preview, or the update of the demo copy) until we tell you that all of the customer import work is in. Run this check just before that update, on each set-up, and send us the three numbers.

## 2. The query

This is the one query for both set-ups. It is a single SELECT, so it cannot change anything by itself. The query is written for the database's normal public area and expects the database to store text as UTF-8 (the portal's databases do).

```sql
WITH k AS (SELECT '[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+' AS ws, '[\u0001-\u001F\u007F-\u009F\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\U000110BD\U000110CD\U00013430-\U0001343F\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0001\U000E0020-\U000E007F]' AS bad) SELECT (SELECT count(*) FROM audit_log) AS audit_log_rows, (SELECT count(*) FROM _prisma_migrations WHERE right(migration_name, 24) = '_customer_master_details') AS customer_master_details_applied, (SELECT count(*) FROM customers c, k WHERE regexp_replace(c.name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad OR EXISTS (SELECT 1 FROM regexp_split_to_table(c.phone, '[,;/\r\n]+') AS p(piece) WHERE regexp_replace(p.piece, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad)) AS customers_with_hidden_or_control_characters
```

## 3. The hosted preview (web query screen: plain query only)

1. Open your hosting dashboard's database query screen for the hosted preview's database. Use the screen that lets you type or paste an SQL query. Do not use a screen that edits table rows.
2. **Paste ONLY the plain query from section 2, on its own: no `BEGIN`, no `ROLLBACK`, nothing before or after it.** It is a single SELECT, so it cannot change anything and it opens no transaction that stays open. A web query screen may run each statement as a separate request. If it does, `BEGIN READ ONLY;` leaves that screen's session open inside a transaction, holding a lock on the customers table, and a `ROLLBACK;` typed afterwards may reach a different session and not end it. That is what stalled the update on 23 Dec 2026.
3. Press Run.
4. You should see one row with three columns: `audit_log_rows`, `customer_master_details_applied` and `customers_with_hidden_or_control_characters`.
5. If the screen shows an error message instead of a row, copy the error line as it is and send it to us. Do not try to fix it. An error line holds no customer data.
6. Send us the three numbers (see section 5). A screenshot of the one result row is fine.

### The wrapped form: command line (psql) only, never a web screen

The version below asks the database to treat the whole thing as read-only and to undo it afterwards. It is safe only where all the lines run together as one script in one session, such as psql reading a file or a pasted block. (`BEGIN READ ONLY;` is the first line and `ROLLBACK;` is the last line. The query is the line between them.) The appendix refers to it as "the section 3 form". The delivery lead does not need it: the plain query is enough on every set-up.

```sql
BEGIN READ ONLY;
WITH k AS (SELECT '[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+' AS ws, '[\u0001-\u001F\u007F-\u009F\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\U000110BD\U000110CD\U00013430-\U0001343F\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0001\U000E0020-\U000E007F]' AS bad) SELECT (SELECT count(*) FROM audit_log) AS audit_log_rows, (SELECT count(*) FROM _prisma_migrations WHERE right(migration_name, 24) = '_customer_master_details') AS customer_master_details_applied, (SELECT count(*) FROM customers c, k WHERE regexp_replace(c.name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad OR EXISTS (SELECT 1 FROM regexp_split_to_table(c.phone, '[,;/\r\n]+') AS p(piece) WHERE regexp_replace(p.piece, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad)) AS customers_with_hidden_or_control_characters;
ROLLBACK;
```

## 4. The demo copy

Run this one command in a Windows command prompt or in PowerShell, on the computer that runs the demo copy. Replace the three placeholders in angle brackets with your own values: the name of the demo database container (the list shown by `docker ps` has it; it is usually called accucut-demo-db), the database user, and the database name. The `-e` part switches the session to read-only before the query runs.

```text
docker exec -e "PGOPTIONS=-c default_transaction_read_only=on" <demo database container> psql -U <database user> -d <database name> -c "WITH k AS (SELECT '[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+' AS ws, '[\u0001-\u001F\u007F-\u009F\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\U000110BD\U000110CD\U00013430-\U0001343F\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0001\U000E0020-\U000E007F]' AS bad) SELECT (SELECT count(*) FROM audit_log) AS audit_log_rows, (SELECT count(*) FROM _prisma_migrations WHERE right(migration_name, 24) = '_customer_master_details') AS customer_master_details_applied, (SELECT count(*) FROM customers c, k WHERE regexp_replace(c.name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad OR EXISTS (SELECT 1 FROM regexp_split_to_table(c.phone, '[,;/\r\n]+') AS p(piece) WHERE regexp_replace(p.piece, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad)) AS customers_with_hidden_or_control_characters"
```

The command must stay on one line when you paste it. It prints a small table with the three numbers. If it prints a quoting error (command prompt and PowerShell treat quote marks a little differently), copy the error line and send it to us; do not change the query.

## 5. What to send back, and how we read it

Send the three numbers for each set-up, with the name of the set-up (hosted preview or demo copy):

| Number | What it is | How we grade it |
|---|---|---|
| `audit_log_rows` | How many entries the audit log holds. The update builds an index on that table, and a very large table makes the build slow and holds back new entries meanwhile. | Above about 1,000,000: **stop**. Do not update that set-up. We decide the way forward with the architect first. Otherwise: pass. |
| `customer_master_details_applied` | How many times this update's database change has already been applied there. It must be 0. | Anything other than 0: **stop**. Do not update that set-up. The change may be on it already in an earlier form, and we must look first. 0: pass. |
| `customers_with_hidden_or_control_characters` | How many customers have a name, or a phone entry, holding a hidden or control character (a stray tab, a zero-width space, a line break inside a name and so on). The portal's new rules refuse such values. | 0: pass. Above 0: **not a stop.** We tell you how many customers' forms will ask for a fix to the name or the phone number the first time someone edits them. The form shows the message under the box and an Admin fixes it in a few seconds. The check returns a count only, so it cannot say which customers; the form shows it when it matters. |

Two points about the third number. A deleted customer is counted too, because it can be restored. A line break (or a comma, semicolon or slash) between two phone numbers is allowed and is not counted; the rule looks at each number on its own, after trimming spaces from its ends.

If the first or second number says stop, send the numbers and wait. Nothing needs to be undone, because nothing was changed.

## 6. It changes nothing

The check only reads. It writes no data, adds no table or column, and keeps no copy of what it reads. The query is a single SELECT. Where it is run through psql, the read-only wrapper (section 3, command-line form) or the read-only session setting (section 4) also make that a rule of the database as well as of the query.

## 7. If an update seems stuck (a migration that does not finish)

An update whose database change waits for a long time (the 23 Dec 2026 case waited about 30 minutes) is most often waiting for a lock that another session holds. Everything below only reads. Run each query on its own, as a plain query, in the same kind of query screen as above. Nothing here ends or changes a session.

**Step 1. Find the sessions that are waiting, and who blocks them.**

```sql
SELECT pid, state, wait_event_type, wait_event, now() - query_start AS waiting_for, pg_blocking_pids(pid) AS blocked_by FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0
```

If it returns no row, no session is waiting on a lock, and the delay has another cause: send us the situation and wait. If it returns a row, the `blocked_by` column lists the process numbers (pids) of the sessions in the way.

**Step 2. Look at the blocking session.** Put the pid or pids from `blocked_by` in the list in place of the placeholder in angle brackets.

```sql
SELECT pid, state, application_name, now() - xact_start AS transaction_open_for, now() - state_change AS in_this_state_for FROM pg_stat_activity WHERE pid IN (<pid from blocked_by>)
```

The pattern seen on 23 Dec 2026 is `state = 'idle in transaction'`: a session that began a transaction, read from the customers table, and is now doing nothing, with its transaction still open. It holds a lock that the update's database change must wait behind. A web query screen's own session looks like this when it ran `BEGIN READ ONLY;` as a separate statement.

**Step 3. Decide.** Ending a blocking session is the delivery lead's decision, never ours or the update's. Before ending one, check that it is `idle in transaction`, that it is not the update itself, and that it is not a session the portal needs. Ending an idle-in-transaction session that only read data changes no data; the lock is released and the waiting update goes on by itself. Typing `ROLLBACK;` in a web query screen is not a reliable way to end it, because that statement may run in a different session. QA does not run it; the command, if you decide to use it, is `SELECT pg_terminate_backend(<pid>)`. Tell us the pid's state and what you did, so the incident record is complete.

The update's database change runs in one transaction (QA's rerun on 22 Dec 2026), so a stall of this kind does not leave it half applied.

QA wrote these two queries from the PostgreSQL documentation (`pg_stat_activity` and `pg_blocking_pids`, available from PostgreSQL 9.6) and did not run them against a database on 23 Dec 2026.

## 8. Results, 23 Dec 2026 (run by the delivery lead)

The delivery lead ran the check on both set-ups on 23 Dec 2026, just before the update. Counts are as relayed to QA.

| Set-up | Query used | audit_log_rows | customer_master_details_applied | customers_with_hidden_or_control_characters | Grade |
|---|---|---|---|---|---|
| The hosted preview | The plain query (section 2) | 126 | 0 | 0 | **Pass** |
| The demo copy | On the demo database (the form was not recorded) | 50 | 0 | 0 | **Pass** |

Reading: both audit logs are far below the 1,000,000 stop line; the second number 0 means the update's database change had not been applied before the check, so the update was safe to start; the third number 0 means no customer holds a hidden or control character, so no form will ask for a name or phone fix because of it.

What happened next:

- **The hosted preview was then updated to master `bf9b3a34`, and the deploy is good.** The update's database change `20261222120000_customer_master_details` first stalled for about 30 minutes on a lock held by a leftover transaction; see DEF-239. The delivery lead ended that read-only session and the change then completed. No data was changed by the stall or by ending the session.
- **The demo copy has not been updated yet.** It waits for the delivery lead's backup, taken first. If the demo copy's data changes before its update (for example new customers or imports), run the plain query again just before updating it, because the three numbers describe the data at the time of the check.

## Appendix: the developer's proof on a throwaway database, 22 Dec 2026

The query was run by a developer on a throwaway PostgreSQL 17 database that was created for the purpose and removed afterwards. No repository file changed. Every customer below is invented, and one row was planted for each case. QA reran it independently on 22 Dec 2026 against master bf9b3a34 (see "QA rerun" below); the runs table and the planted-customer table below are the developer's.

**Runs**

| Run | Setup | audit_log_rows | customer_master_details_applied | customers_with_hidden_or_control_characters |
|---|---|---|---|---|
| 0 | Empty database | 0 | 0 | 0 |
| 1 | 7 audit rows and 13 planted customers | 7 | 0 | 8 |
| 2 | Run 1 plus one fake migration row ending in `_customer_master_details` | 7 | 1 | 8 |
| 3 | Run 1 plus two such rows | 7 | 2 | 8 |
| 4 | A fake migration row whose name ends in `_customer_master_details_fix` | n/a | 0 added (not counted) | n/a |

**Planted customers (run 1)**

| Case | What was planted | Counted? | Why |
|---|---|---|---|
| C01 | Clean name and phone | No | Nothing hidden |
| C02 | BEL (control) in the name | Yes | Control character in the name |
| C03 | U+200B (zero-width space) in the phone | Yes | Hidden format character in a phone entry |
| C04 | CR and LF between phone numbers | No | Line breaks separate numbers and are allowed |
| C05 | U+FEFF, TAB and LF around a value, and a phone piece that is only U+FEFF | No | Removed by trimming before the check |
| C06 | TAB inside the name | Yes | Control character in the name |
| C07 | NEL (U+0085) in the name | Yes | Control character in the name |
| C08 | U+E0041 (tag character) in the phone | Yes | Hidden format character beyond the basic plane |
| C09 | DEL after a CR in the phone | Yes | Control character in the second phone entry |
| C10 | U+2028 (line separator) | No | Neither a control nor a format character (it is a line separator), so the rule does not flag it |
| C11 | A deleted customer with U+200B | Yes | Deleted customers are counted |
| C12 | U+00AD (soft hyphen) in the phone | Yes | Hidden format character |
| C13 | NBSP and U+3000 around the value | No | Trimmed away, as the code trims them |

Result: 8 counted (C02, C03, C06, C07, C08, C09, C11, C12) and 5 not counted (C01, C04, C05, C10, C13). A restatement of the code's rule in Node agreed with the database on every case.

**QA rerun, 22 Dec 2026, against master bf9b3a34 (task SQR-42)**

QA reran the planted-row proof on its own throwaway PostgreSQL 17.11 container (UTF-8, search path `"$user", public`), built for the purpose and removed afterwards. No repository file changed and no real database was touched. The schema was built by applying, with psql, the 32 migrations on master that come before `20261222120000_customer_master_details` (the check runs before that migration reaches a database), in order, each with its row recorded in `_prisma_migrations`. The roles the migrations grant to were created empty. All data is invented: 7 audit rows, and 13 customers C01 to C13 with the cases of the table above (invented names and phones, `example.test` e-mails).

The queries were taken from this sheet by line, not retyped, so the proof is of the text as printed.

| Step | What was run | audit_log_rows | customer_master_details_applied | customers_with_hidden_or_control_characters |
|---|---|---|---|---|
| 1 | Section 2 plain query | 7 | 0 | 8 |
| 2 | Section 3 form (`BEGIN READ ONLY;` query `ROLLBACK;`). psql printed BEGIN, the one-row table, ROLLBACK. | 7 | 0 | 8 |
| 3 | Section 4 command (`PGOPTIONS` read-only session, on one line, run from Git Bash) | 7 | 0 | 8 |

- **Counted customers.** A per-customer run of the same condition counted exactly C02, C03, C06, C07, C08, C09, C11 and C12, and did not count C01, C04, C05, C10 and C13. This is the table above, case for case.
- **Writes are refused under both forms.** Inside the section 3 wrapper an `UPDATE` of a customer and an `INSERT` into the audit log each failed with "cannot execute ... in a read-only transaction", and the wrapper ended with ROLLBACK. Under the section 4 session setting an `UPDATE` and a `CREATE TABLE` each failed with the same message and exit code 1. Afterwards the planted data was unchanged (a customer's phone, the 7 audit rows, no new table).
- **The migration applies cleanly on that data.** `20261222120000_customer_master_details` was applied with psql to the same database straight after the checks: it ran in one transaction, with no error and exit code 0. It added the five customer columns, created `customer_phones`, copied 15 phone entries from the 13 customers (two for C04, two for C09, one for each other customer, so the pieces split on a line break and the piece that was only a byte-order mark was dropped), wrote no audit entry (the audit log stayed at 7 rows), and built `idx_audit_log_object`. After its row was recorded, the section 3 form returned 7, 1 and 8: the second number then reads 1, which is why the check must be run before the update and never after.
- **Result.** The counts, both forms, the write refusal and the clean migration all agree with the developer's proof. No difference was found, and the query was not changed.

**Caveats recorded with the proof**

- The control and format character sets are written as explicit code-point ranges generated from Node 24 (Unicode 17.0) and are identical to the code's rule over U+0001 to U+10FFFF. The database must store text as UTF-8.
- The table names are not qualified, so the database's search path must include its public area.
- The short name is not counted. QA's decision (22 Dec 2026): the new code does not change the short-name rule (it has refused control and hidden characters since the short name was introduced), and the short names created by the earlier migration are generated from letters and digits only, so no form will newly ask for a short-name fix. If the delivery lead wants it counted anyway, one more clause is needed in the customers condition: `OR regexp_replace(c.short_name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad`. It must be re-proved by a developer before the sheet carries it.
- Deleted customers are counted.
- **The wrapped form was proved only in psql, not in a web query screen.** The 22 Dec 2026 proofs ran the wrapped form where psql ran all the lines in one session. Neither proof ran it through a hosting provider's web query screen, and on 23 Dec 2026 that screen ran it one statement at a time and left a transaction open (DEF-239). The wrapped form is now marked command-line only, and the web-screen steps use the plain query only.
- Both forms were re-proved by a developer on a throwaway PostgreSQL 17.11 on 22 Dec 2026 (the first proof ran the plain query only). The wrapped form of section 3 returns 7, 0 and 8 on the planted data, and psql 17 prints BEGIN, then the result table, then ROLLBACK; this was the same from Git Bash and PowerShell 5.1. The section 4 command (with the `PGOPTIONS` setting) also returns 7, 0 and 8, and works in Git Bash, PowerShell 5.1 and cmd.exe, but only when it is on one line. A write is refused under both forms. psql 14 and older were not tested; the fallback in section 3 step 4 covers a screen that shows only the last result. The demo copy's database user and database names are the delivery lead's, and were not checked.
