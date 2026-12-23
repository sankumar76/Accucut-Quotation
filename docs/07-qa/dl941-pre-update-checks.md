# Before you update the preview site or the demo copy: a short read-only check (DL-941)

Owner: QA. Date: 2026-12-22. Story: AQP-582 (customer details, CR-04). Time needed: about 10 minutes per set-up.

## 1. What this is and why

The next update changes the layout of the portal's database, and before it does we want to read three numbers from each database that holds data worth keeping (the preview site and the demo copy). The check only reads: it changes nothing, it sends nothing anywhere, and it returns three counts and no customer names, phone numbers or other values.

Please do not run the update (the Sync fork step on the preview site, or the update of the demo copy) until we tell you that all of the customer import work is in. Run this check just before that update, on each set-up, and send us the three numbers.

## 2. The query

This is the one query for both set-ups. It is a single SELECT, so it cannot change anything by itself. The query is written for the database's normal public area and expects the database to store text as UTF-8 (the portal's databases do).

```sql
WITH k AS (SELECT '[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+' AS ws, '[\u0001-\u001F\u007F-\u009F\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\U000110BD\U000110CD\U00013430-\U0001343F\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0001\U000E0020-\U000E007F]' AS bad) SELECT (SELECT count(*) FROM audit_log) AS audit_log_rows, (SELECT count(*) FROM _prisma_migrations WHERE right(migration_name, 24) = '_customer_master_details') AS customer_master_details_applied, (SELECT count(*) FROM customers c, k WHERE regexp_replace(c.name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad OR EXISTS (SELECT 1 FROM regexp_split_to_table(c.phone, '[,;/\r\n]+') AS p(piece) WHERE regexp_replace(p.piece, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad)) AS customers_with_hidden_or_control_characters
```

## 3. The preview site

1. Open your hosting dashboard's database query screen for the preview site's database. Use the screen that lets you type or paste an SQL query. Do not use a screen that edits table rows.
2. If the screen allows several statements at once, paste the version below. It asks the database to treat the whole thing as read-only and to undo it afterwards, so nothing can be written even by mistake. (`BEGIN READ ONLY;` is the first line and `ROLLBACK;` is the last line. The query is the line between them.)

```sql
BEGIN READ ONLY;
WITH k AS (SELECT '[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+' AS ws, '[\u0001-\u001F\u007F-\u009F\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\U000110BD\U000110CD\U00013430-\U0001343F\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0001\U000E0020-\U000E007F]' AS bad) SELECT (SELECT count(*) FROM audit_log) AS audit_log_rows, (SELECT count(*) FROM _prisma_migrations WHERE right(migration_name, 24) = '_customer_master_details') AS customer_master_details_applied, (SELECT count(*) FROM customers c, k WHERE regexp_replace(c.name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad OR EXISTS (SELECT 1 FROM regexp_split_to_table(c.phone, '[,;/\r\n]+') AS p(piece) WHERE regexp_replace(p.piece, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad)) AS customers_with_hidden_or_control_characters;
ROLLBACK;
```

3. Press Run.
4. You should see one row with three columns: `audit_log_rows`, `customer_master_details_applied` and `customers_with_hidden_or_control_characters`. Some screens show only the result of the last statement. If you see only "ROLLBACK", "success" or an empty result, that is the screen's way of showing the last line, not a problem with the database. In that case paste only the plain query from section 2 on its own, with no BEGIN and no ROLLBACK, and press Run again. It is a SELECT, so it is just as safe.
5. If the screen shows an error message instead of a row, copy the error line as it is and send it to us. Do not try to fix it. An error line holds no customer data.
6. Send us the three numbers (see section 5). A screenshot of the one result row is fine.

## 4. The demo copy

Run this one command in a Windows command prompt or in PowerShell, on the computer that runs the demo copy. Replace the three placeholders in angle brackets with your own values: the name of the demo database container (the list shown by `docker ps` has it; it is usually called accucut-demo-db), the database user, and the database name. The `-e` part switches the session to read-only before the query runs.

```text
docker exec -e "PGOPTIONS=-c default_transaction_read_only=on" <demo database container> psql -U <database user> -d <database name> -c "WITH k AS (SELECT '[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+' AS ws, '[\u0001-\u001F\u007F-\u009F\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\U000110BD\U000110CD\U00013430-\U0001343F\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0001\U000E0020-\U000E007F]' AS bad) SELECT (SELECT count(*) FROM audit_log) AS audit_log_rows, (SELECT count(*) FROM _prisma_migrations WHERE right(migration_name, 24) = '_customer_master_details') AS customer_master_details_applied, (SELECT count(*) FROM customers c, k WHERE regexp_replace(c.name, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad OR EXISTS (SELECT 1 FROM regexp_split_to_table(c.phone, '[,;/\r\n]+') AS p(piece) WHERE regexp_replace(p.piece, '\A' || k.ws || '|' || k.ws || '\Z', '', 'g') ~ k.bad)) AS customers_with_hidden_or_control_characters"
```

The command must stay on one line when you paste it. It prints a small table with the three numbers. If it prints a quoting error (command prompt and PowerShell treat quote marks a little differently), copy the error line and send it to us; do not change the query.

## 5. What to send back, and how we read it

Send the three numbers for each set-up, with the name of the set-up (preview or demo copy):

| Number | What it is | How we grade it |
|---|---|---|
| `audit_log_rows` | How many entries the audit log holds. The update builds an index on that table, and a very large table makes the build slow and holds back new entries meanwhile. | Above about 1,000,000: **stop**. Do not update that set-up. We decide the way forward with the architect first. Otherwise: pass. |
| `customer_master_details_applied` | How many times this update's database change has already been applied there. It must be 0. | Anything other than 0: **stop**. Do not update that set-up. The change may be on it already in an earlier form, and we must look first. 0: pass. |
| `customers_with_hidden_or_control_characters` | How many customers have a name, or a phone entry, holding a hidden or control character (a stray tab, a zero-width space, a line break inside a name and so on). The portal's new rules refuse such values. | 0: pass. Above 0: **not a stop.** We tell you how many customers' forms will ask for a fix to the name or the phone number the first time someone edits them. The form shows the message under the box and an Admin fixes it in a few seconds. The check returns a count only, so it cannot say which customers; the form shows it when it matters. |

Two points about the third number. A deleted customer is counted too, because it can be restored. A line break (or a comma, semicolon or slash) between two phone numbers is allowed and is not counted; the rule looks at each number on its own, after trimming spaces from its ends.

If the first or second number says stop, send the numbers and wait. Nothing needs to be undone, because nothing was changed.

## 6. It changes nothing

The check only reads. It writes no data, adds no table or column, and keeps no copy of what it reads; the read-only wrapper and the read-only session setting make that a rule of the database as well as of the query.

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
- Both forms were re-proved by a developer on a throwaway PostgreSQL 17.11 on 22 Dec 2026 (the first proof ran the plain query only). The wrapped form of section 3 returns 7, 0 and 8 on the planted data, and psql 17 prints BEGIN, then the result table, then ROLLBACK; this was the same from Git Bash and PowerShell 5.1. The section 4 command (with the `PGOPTIONS` setting) also returns 7, 0 and 8, and works in Git Bash, PowerShell 5.1 and cmd.exe, but only when it is on one line. A write is refused under both forms. psql 14 and older were not tested; the fallback in section 3 step 4 covers a screen that shows only the last result. The demo copy's database user and database names are the delivery lead's, and were not checked.
