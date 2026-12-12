# CR-04 "Customer master": technical sizing, migration design and import design

| Field | Value |
|---|---|
| Author | solution-architect |
| Date | 2026-12-07 (r1); **r5 to r7 2026-12-12** |
| Status | Proposed. This is a sizing and design note, not yet an ADR. **ADR-023 "Customer import: stateless preview and confirm" is reserved** and is written with the first CR-04 story (ADR-022 is CR-03's). Architecture sections 5.1, 6, 8 and 10 and ADR-012's "only file that imports ExcelJS" line are updated then, not now (section 9) |
| Decision it sizes | DL-622 (CR-04, the delivery lead's request and decisions of 2026-12-07) and the binding build terms in DL-622 (6) and (12); the business-analyst's catalogue section "Change request CR-04" (FR-123 to FR-135 proposed, BR-081 to BR-100, DR-016 to DR-018, TR-012 to TR-016, ASSUMPTION-79 to -93, AC-CR04-01 to -18) and Q-43 to Q-50 |
| Timing | **r5: DL-734 overrides DL-622 (3).** CR-04 is prepared now, on `feat/<KEY>-...` branches with **draft** PRs only. **Nothing merges to `master` before G8.** **DL-737: no developer starts, row C4-1 included, until the delivery lead confirms the UX mock-ups in their own words.** After G8, §9 applies as normal, including the combined review before merge (DL-622 (E)). Under DL-734 (2), at most 3 agents run at once, the rehearsal lane included |
| Code read | r1 to r4: the records worktree at `e46fa336`. **r5: `origin/master` at `4f1be5cd`** for every new `file:line` (section 3.10, 3.6.1, 3.6.2); earlier references are at `e46fa336` |
| Privacy | The delivery lead's customer workbook was **not** opened, read or quoted (rule 7, DL-622 (6) (h); DL-734 (3)). Every fact about it here is a count from the business-analyst's profile, or a **format** fact the main session read by script without printing values (DL-738). Its location is not recorded. Every example value is invented |
| Not covered | The FR wording and the release order (product-manager); the screens (ux-expert's mock-ups, DL-737); the remaining open items Q-45, Q-50 (labels and wording, not data; DL-736) |
| Revisions | **2026-12-07 r2:** updated to master's rulings in **DL-624** (commit `a24a931e`, AQP-1 comment 14247). The header rule follows BR-091 with two additions (3.3); W04 stays a warning, and term (n) means P08 and P10 (3.4); the legacy two-number phone splits, and the SQL-versus-TypeScript test is mandatory (2.3, 2.4); string cells meet the formula term, `.xlsx` only (3.9); 1 MB accepted (3.2); the CR-03 snapshot cross-test is binding (2.6, C4-9); CR04-ARCH-1 is asked with Q-43 as DL-624 (7), options A to D (6.3, 7.2). Issues I-1 to I-4 and I-7 are closed (7.3). **r3:** the ux-expert's items for the architect (ux-spec 0.40, `57f48ce6`):
- (1) the confirm is idempotent per preview, replaying the first result (3.6, step 3.1a; +0.25 day in C4-7);
- (3) the acknowledged counts are checked against the signed token, and a counts check refuses an increase (3.5, 3.6, step 3.2a);
- (4) the download's formula-like cells are confirmed neutralised by plain cells (3.9);
- UXQ-2 A's tick box costs nothing extra (6.3).

The Must total is 13.75 to 21.5 days, likely 16.75. Issue I-9 is new (7.3).

**2026-12-08 r4:** master's **DL-645 (5)** reader condition (GHSA-2756-j7rr-9464, unzipper 0.12.3 and below; DL-643 (a)) added word for word as section 3.3.1, with the esbuild external for `@aws-sdk/client-s3` (DL-644) and how the design meets the condition. The import's checks are added to section 5 (Security), row C4-5 and row C4-11, and to section 9. Facts read at `origin/master` `ba5f586e` and on #1017's branch `fix/AQP-559-unzipper-override`. **No change to the size**.

**2026-12-12 r5:** updated for the delivery lead's decisions **DL-735 to DL-741** and master's conditions in them. Code read at `origin/master` `4f1be5cd`.
- **DL-735 (Q-43 B, "Download first"):** S3, the download of the current list, is **Must**. It covers active customers only (DL-740 (3)) and is Admin only, and every download is audited with who, when and the row count, never values (3.9). CR04-ARCH-1 is **closed** (7.2).
- **DL-736 (Q-44 A):** one e-mail address per customer; a cell with several addresses is P09 (3.4).
- **DL-737:** a UX gate before any code (header, 6.1).
- **DL-738 ("retain the same format"):** a new section 3.3.2 covers the format of record. Output is an exact match. Input follows the header rule only and is never refused for styling. A number is read from its underlying value. A round-trip test reads the styles and widths back with ExcelJS. The header table is restated against the exact headings (3.3).
- **DL-739 (Q-47 B):** the step-up check comes **first**, after the session and role checks. New section 3.6.1 describes the password-first multipart reader.
- **DL-740 (Q-46 B, "Bring it back"):** restore by import (3.4, 3.6, 3.7).
- **DL-741 (Q-48 B):** a spelling-only Code change is an update. New section 3.10 holds the evidence that no lookup by Code is case-sensitive.
- **Q-49 stays out (DL-736).** The CHECK ceilings that r1 to r4 put on the new columns are **withdrawn**, so no column is bounded in the database (2.1, 2.2).

**Size: 17.5 to 27.0 developer-days, likely about 21.25** (it was 13.75 to 21.5, likely 16.75; section 6).

**2026-12-12 r6:** updated for DL-742 to DL-744. **No size change.**
- **DL-742:** confirms I-10. A customer audit entry keeps the Code and the Name, before and after, and no other value (3.7). I-10 is closed.
- **DL-743 (UXQ-3 A):** the tick box stays, so UXQ-2 is answered A. The acknowledged-counts check still runs after the password (3.5, 6.3).
- **DL-744:** the four format facts of OQ-CR04-ARCH-2.
  - **Changed from r5's working assumption:** every written row, the header included, has height 24.9 with a custom height; the data font is explicit `FF000000`.
  - **Unchanged:** thin borders in automatic colour on four sides, wrap off, stored widths, now to full precision.
  - OQ-CR04-ARCH-2 is closed, and R-C4-13 is mitigated (3.3.2, 7.1, 7.2).
- **I-13 is closed:** the ux-expert's `8ea477b2` (ux-spec 0.44) covers it.

**2026-12-12 r7:** answers the items of the product-owner's consistency check (`docs/05-backlog/cr04-consistency-check.md`, `a6c1083a`) and of ux-spec 0.45 (`8f55d4bd`), and applies master's DL-746 and DL-747 (`358765c1`).
- **CC4-04 (Major): the ux-expert's design is CONFIRMED, plus one index. NO new column.**
  - The SCR-27 origin line is read from the customer's latest audit entry. An add made by the import now carries `via: 'import'`, as the restore already does.
  - S1's migration gains one index, `idx_audit_log_object`, so that the read is one index probe. It is still expand-only.
  - The default-rates sentence uses the existing "All default" test.
  - Details in the new section 4.4. +0.25 day (C4-4).
- **SCR-16 field names:** the nine words of ux-spec 0.45 match the `details` list one to one. `name` leaves the list, because a Name change shows through its values (3.7).
- **CC4-11:** Add is a page at `/masters/customers/new`, and the pencil opens `/masters/customers/[id]?edit=1`. `new` cannot clash with `[id]` (3.1). Row C4-4 is renamed. 0 day.
- **CC4-07:** `architecture.md`, ADR-023 and the test-strategy section stay with story 14.05 (row C4-11). No stub (section 9). The coverage gap is closed here instead: section 8 now lists FR-136 to FR-140 and NFR-037 to NFR-041.
- **CC4-08:** NFR-037's 10 s and 5 s are kept, but **measured on the server only**, from the route handler's start to the last byte. They are measured of record at the Windows rehearsal (C4-12). CI records the time and fails only above the 30 s budget (5.1). 0 day.
- **DL-746 (migration order) and DL-747 (review timing)** are applied in 2.6, 6.1, 6.2 and R-C4-8. DL-747 (8)'s delta allowance at merge, 0.25 to 0.5 day, is added to C4-10.
- **I-8 is closed** (the product-manager's PRD v0.76, `b4271a98`). **New:** I-15 (ux-expert), I-16 (product-manager, NFR-037 wording), I-17 (product-owner, ACs).

**Size: 18.0 to 27.75 developer-days, likely about 21.75** (r6: 17.5 to 27.0, likely 21.25: +0.25 for CC4-04, +0.25 to 0.5 for the delta review). The critical path is 9.5 to 14.0 days, and two developers need 10.25 to 15.0 working days end to end, likely about 12.25 (section 6) |

---

## 0. Summary

- **Size (r7): 18.0 to 27.75 developer-days, likely about 21.75** (8 h days, test-first, tests inside each row; section 6). It now includes S3, the download (Must, DL-735), restore by import (DL-740), the password first at Confirm (DL-739), the exact format (DL-738), and (r7) the SCR-27 origin line and the delta review at merge (DL-747). Two developers need about **10.25 to 15.0 working days end to end, likely about 12.25**, counted from the delivery lead's UX confirmation (DL-737). The critical path is the reader, the preview, the confirm and the combined review.
- **Every question that changes data or screens is answered** (Q-43, Q-44, Q-46, Q-47, Q-48). Q-49 stays out, because no column is bounded in the database. Q-45 and Q-50 are wording and labels only. **No open question changes the size** (section 6.3). The only optional item left is the download of the skipped rows (Should, +0.5 to 0.75).
- **Migration:** one expand-only migration: five nullable **unbounded `TEXT`** columns on `customers`, a new `customer_phones` child table, a copy of today's phone into phone entries, the old `phone` column kept and still written, and (r7) one index on `audit_log` for the SCR-27 origin line (4.4). Length limits are in the application only (Q-49 stays out, DL-736). The previous image runs on the new schema, so a release rollback needs **no** schema rollback.
- **Import:** the preview is computed on the server and **nothing is stored**. The browser keeps the file. Confirm sends the Admin's **password first**, then the same file with a signed preview token. The server verifies the password before it reads or parses anything else (DL-739). It then checks that the file is byte-identical (SHA-256) and re-reads it. Every row is re-checked against the database under the customer write locks, and all good rows, the restores included (DL-740), are written in one transaction.
- **Format:** the download writes the workbook's format of record exactly (DL-738). The import never refuses a file for its styling. Import, download and re-import unchanged gives zero changes.
- **One correction to a proposal:** ASSUMPTION-87's 5 MB file limit does not fit the H1 web host. Vercel Functions refuse a request body over 4.5 MB by default. **1 MB on both set-ups**, accepted by master (DL-624 (5); section 3.2).
- **Confirmed:** the BA's reading of migration `20261122100000_customer_short_name` is correct (section 1.1).
- **Confirmed (DL-741 (5)):** no lookup by Code anywhere in `src` is case-sensitive. Every customer lookup is by ID, and the Code's uniqueness is the `lower()` index. The file name of an Excel download is built from the stored Code each time a file is downloaded, and no table stores a file name or a copy of the Code. Evidence is in section 3.10.
- **§9 (2) applies** (DL-622 (5)). Seven rows are critical (section 6.2); r5 adds the download (C4-13).

---

## 1. Where we start

### 1.1 Confirmation of the business-analyst's finding on the Code (DL-622 (4))

**Confirmed, with two precisions.**

| Claim | What the code says |
|---|---|
| A unique index on the lower-case short name | `CREATE UNIQUE INDEX "uq_customers_short_name_lower" ON "customers" (lower("short_name"))` (`prisma/migrations/20261122100000_customer_short_name/migration.sql:57`) |
| Deleted customers included | The index has no `WHERE` clause, so it covers every row, soft-deleted ones included. The file's own comment says so (`:13-14`). A deleted customer's Code stays reserved |
| Not blank | `CHECK (btrim("short_name") <> '')` (`:60`); the column is `NOT NULL` (`:52`) |
| 10-character limit | **In code:** `CUSTOMER_SHORT_NAME_MAX_LENGTH = 10` (`src/lib/masters/customers.ts:20`). **In the database:** a ceiling of **20** (`ck_customers_short_name_length`, `:61`). Raising the code limit up to 20 needs no migration |
| No control characters | Enforced in code only (`shortNameProblem`, `customers.ts:101-106`), not in the database |

**Precisions.** (a) The Prisma model has no unique mark on `shortName` (`prisma/schema.prisma:238`) because Prisma cannot express an index on an expression. **No change is needed.** The index is the backstop, and `prisma migrate diff` does not drop hand-written indexes. (b) The index compares with PostgreSQL's `lower()`. The import's in-memory match uses JavaScript's `toLowerCase()`. The two agree for ASCII. For a non-ASCII Code they can differ in rare cases. Then the unique index catches the clash at Confirm, the whole transaction rolls back, and the Admin is told to run the preview again (section 3.6). The profile's Codes are at most 8 characters; whether they are ASCII is not stated.

The customer **Name** has the same kind of index: `uq_customers_name_lower`, over every row (`20261111120000_customers/migration.sql:65`), on the canonical form the code stores (`canonicalCustomerName`, `customers.ts:73-75`).

### 1.2 What exists today

- `customers` has `name`, `short_name`, `phone`, `email`, `address`, `deleted_at` and the timestamps. The runtime role has **no DELETE** on it (`20261111120000_customers/migration.sql:75`). `customer_rates` has one row per customer and Process Master item.
- **The customer page already exists.** `/masters/customers/[id]` is Admin-only. It shows the details and the rates, with Reset to defaults (`src/app/(portal)/masters/customers/[id]/page.tsx`). CR-04 extends this page. It is not a new route.
- Each customer change is one transaction with its audit entry. It takes the Process Master table lock first, then the customer row (`src/server/services/customer-service.ts:64-70`). **The audit already names contact fields without values:** `contact: ['phone','email','address']` (`customer-service.ts:119-122`; `audit-events.ts:319-338`). Name and short name are kept as values, because they are names, not contact data.
- `recordMany` writes a batch of audit entries in the caller's transaction (ADR-018; `audit-service.ts:108`).
- **ExcelJS 4.4.0** is used for writing only. `build-workbook.ts` is "the only file that imports ExcelJS" (ADR-012), and runs in a `worker_threads` thread with a heap limit (`thread-runner.ts:117`).
- The upload reader `readUpload` already reads a multipart body with a **hard byte cap enforced while reading** (`src/server/http/upload.ts:53-97`). The part-picture upload uses it.
- The step-up check `verifyStepUp(caller, password)` exists (`step-up-service.ts:68`). Revert, cancel approval and the Admin hand-over use it. **r5:** it uses **one** throttle key per person, `stepup` (`step-up-service.ts:94`): 5 failures, then a block (`auth-service.ts:42-45`). The answers are `StepUpFailed` (422) and `StepUpLocked` (429), with the shared sentences in `src/lib/auth/step-up.ts`. r1 to r4 said "its own throttle key" for the import; that was wrong. DL-739 requires the **same** key and lockout (section 3.6.1).
- The repository selects columns explicitly (`customer-repository.ts:183,192`). Engineer-facing code may not import the customer repository or service (`tests/security/engineer-import-rule.test.ts:62,126`). `/api/v1/options/customers` returns IDs and names only, for every role (`route-manifest.ts:209-225`).
- Default transaction budget: `maxWait` 5 s, `timeout` 10 s (`src/server/repositories/transaction.ts:49-50`); the statement timeout is 10 s on the main client (`prisma-client.ts:47`).
- **r5, for restore by import (DL-740), at `4f1be5cd`:** a deleted customer keeps a complete, current set of rate rows.
  - Adding a Process Master item inserts its rate for **every** customer, deleted ones included (`customer-repository.ts:273-279`). Deleting an item removes its rate from every customer (`:281-282`).
  - Default propagation never touches a deleted customer (`default-propagation-repository.ts:74,87`).
  - So a restored customer comes back with the values it had when it was deleted. An item added while it was deleted has the default that item had when it was added. The import writes no rate.
  - Today's details update skips a deleted customer (`updateCustomerDetails`, `where: { id, deletedAt: null }`, `customer-repository.ts:257`), so the restore is a separate repository statement (3.6).

---

## 2. Data model change

### 2.1 New columns on `customers` (all nullable, all unbounded `TEXT`)

| Column | Field | Code limit (ASSUMPTION-87; app only) | DB length bound | Notes |
|---|---|---|---|---|
| `customer_type` | Type, free text (D-CR04-8) | 40 | **none** | `type` is avoided as a column name |
| `state` | State | 60 | **none** | Free text, no list (ASSUMPTION-80) |
| `pincode` | Pincode, as text (BR-090) | 10 | **none** | A number cell is stored as its whole-number text (3.3.2) |
| `country` | Country | 60 | **none** | |
| `gstin` | GSTIN, upper case (BR-090) | 20 | **none** | 20, not 15, so a malformed value can be reported (W01) and never cut |
| *(existing)* `address` | Address | **500** (raised from 300) | none today; none added | The raise is code-only |
| *(existing)* `email` | E-mail | 254 | none | **One address (DL-736, Q-44 A; ASSUMPTION-88 settled)** |
| *(existing)* `phone` | **Legacy.** Kept and still written (section 2.3) | | | Dropped in a later release (TD-CR04-1) |

**r5, Q-49 (DL-736, DL-741): no new column has a length bound in the database.** r1 to r4 proposed a `char_length(col) <= ceiling` CHECK on each new column, at twice the code limit. **Those CHECKs are withdrawn.** Master's DL-736 reads any length on a column as bringing Q-49 back before merge, and recommends unbounded columns with limits in the application. That matches today's schema: `phone`, `email` and `address` are unbounded `String` (`prisma/schema.prisma:239-241` at `4f1be5cd`).
- **The limits live in the shared `lib` module (3.4) only.** Every write path goes through it: the form and the API through the strict route schemas, and the import through the per-row checks. An over-limit value is a problem row (P08) or a 422, and is never cut.
- **What is given up:** a database-level refusal of a value too long to be real, written by a path that bypassed the application. No such path exists. The runtime role writes through the repositories only, and the 1 MB body cap bounds every request (3.2). Raising or lowering a limit remains a code-only change.
- The Code keeps its **existing** ceiling (`ck_customers_short_name_length`, 20, from CR-01). CR-04 does not add or change it.
- **If a developer finds that a column must be bounded after all, it is flagged in the migration PR, and Q-49 goes to the delivery lead before merge (DL-736).** This note bounds none.

### 2.2 New table `customer_phones` (DR-017)

| Column | Type | Rule |
|---|---|---|
| `id` | UUID PK, `gen_random_uuid()` | |
| `customer_id` | UUID NOT NULL, FK to `customers(id)`, `ON DELETE NO ACTION` | Customers are soft-deleted, never removed |
| `position` | SMALLINT NOT NULL | 1-based order, as typed. `CHECK (position >= 1)` (r5: the upper bound of 50 is withdrawn, Q-49) |
| `number` | TEXT NOT NULL, unbounded | `CHECK (btrim(number) <> '')` (r5: the length ceiling of 60 is withdrawn, Q-49) |
| `created_at` | TIMESTAMPTZ NOT NULL default now | |

- `UNIQUE (customer_id, position)`. This also serves as the index for "phones of a customer". There is **no** unique constraint on the number: duplicate removal is a code rule (BR-099, exact repeat kept once). A database rule would refuse a re-ordering inside one statement.
- **Limits (DL-622 (12) (iii) term (n)): at most 10 numbers per customer, at most 30 characters per number** (ASSUMPTION-82). Both are code constants following NFR-032's pattern. Since r5 the database does not bound either of them (Q-49, section 2.1). One Mobile cell is held to the same limits, because the cell is the customer's whole list (BR-099). **Over a limit is a problem row (P08), never a partial save.**
- **Grants:** `SELECT, INSERT, UPDATE, DELETE` to `accucut_app`, with `REVOKE TRUNCATE`. The runtime role needs DELETE for "Excel replaces all phones" and for removing a number by hand. Classification: **Confidential**.
- **Any phone change also touches `customers.updated_at`** in the same transaction. The confirm's "changed since the preview" check (P11, section 3.6) relies on it.

### 2.3 Splitting a Mobile cell (ASSUMPTION-82, BR-099): one rule in two places

- **Separators:** comma, semicolon, slash, and line break (CR, LF or CRLF). A space, hyphen, bracket, `.` or leading `+` belongs to the number.
- **Then:** trim each piece, drop empty pieces, keep the first copy of an exact repeat, and keep the order.
- **Numbers typed as numbers:** a cell ExcelJS gives as a JavaScript number becomes one entry. It is written as whole-number text (`String(n)` for a safe integer). If it is not a safe integer, or has a fraction, the row is a problem row P10. Excel keeps only 15 significant digits, so a run-together pair typed as one number has already lost digits before the portal sees it.
- **One pure function:** `splitPhoneList(text): string[]` in `src/lib/masters/`, used by the import, the form and the download (joined with `", "`, BR-098).
- **The migration's SQL copy** uses the same separators in `regexp_split_to_table(phone, '[,;/\r\n]+') WITH ORDINALITY`. **Mandatory (DL-624 (3) (a)):** an integration test runs the SQL and the TypeScript function on the same invented strings and requires equal results. The cases include a single number, two numbers with each separator, a repeat, empty pieces, surrounding spaces and a leading `+`.

### 2.4 The migration (one file, expand-only, DL-622 (6) (a))

Name: `<timestamp>_customer_master_details`. The timestamp is chosen at merge time so that it sorts after every migration already on `master`, CR-03's included (section 2.6). The file follows the migration conventions on `master` at build time. The CR-03 note cites the DEF-163 rule, an explicit `BEGIN;`/`COMMIT;`, if it has landed. Steps:

1. `ALTER TABLE customers ADD COLUMN customer_type TEXT, ADD COLUMN state TEXT, ADD COLUMN pincode TEXT, ADD COLUMN country TEXT, ADD COLUMN gstin TEXT;` This is metadata-only on PostgreSQL 17: no table rewrite, a brief `ACCESS EXCLUSIVE` lock.
2. *(r5: withdrawn.)* r1 to r4 had five length CHECKs here. No new column is bounded (section 2.1, Q-49).
3. `CREATE TABLE customer_phones …`, with its FK, unique constraint, CHECKs and grants.
4. **Copy, not move (TR-014 (3), DL-622 (12) (i)):** for every customer whose `phone` is not blank, insert one `customer_phones` row per piece of the split, in order, de-duplicated, with positions 1, 2, and so on. Deleted customers are copied too, so a later restore loses nothing. **r5:** that restore is now a real path, restore by import (DL-740, section 3.6). `customers.phone` **is not changed and not dropped**. The copy writes no audit entry: it is a migration, not a person's act (the CR-01 precedent).
   - **A legacy value that holds two numbers ("x / y") becomes two entries**, by the BA's TR-014 (3) and the import's own rule (BR-099). Master confirmed this in DL-624 (3): DL-622 (12) (i)'s "copied into the first phone entry" described the usual single-number case. `customers.phone` keeps the value as it was.
   - A legacy value that splits into more than 10 pieces, or has a piece over 30 characters, is copied **as it is**: the database does not bound it (r5, section 2.1). The form shows the limit message on that customer's next edit and **never cuts the value silently** (DL-624 (3) (b)). Legacy values are at most 30 characters, so more than 10 pieces is practically impossible.
5. **No change** to `name`, `short_name`, `email` or `address`. The address is not split into State, Pincode and Country (ASSUMPTION-79). The new fields start NULL.
6. **r7 (CC4-04, section 4.4):** `CREATE INDEX "idx_audit_log_object" ON "audit_log" ("object_type", "object_id", "created_at" DESC, "id" DESC);`. This is an index, not a column. It stays expand-only, and the previous image ignores it. If `audit_log` turns out to be large, how the index is built is decided before the PR is marked ready (4.4).

**No uniqueness work:** the Code and the Name are already unique (section 1.1).

**Backfill cost.** It is one `INSERT … SELECT` over at most a few hundred customers (the planning figure is 500, ASSUMPTION-62): milliseconds.

### 2.5 Rollback

- **Image rollback (the normal case): no schema change.** The previous image ignores the five columns and the new table. It reads and writes `customers.phone`, which the new image keeps current: on every phone change, the new image writes `phone` = the list joined with `", "`, the same text the download writes. So the previous image shows every number.
- **Rolling forward again after a rollback.** Phones changed through the previous image exist only in `customers.phone`. `scripts/sql/cr04-phone-resync.sql` is idempotent and runs the migration's step 4 for customers whose `updated_at` is later than the rollback time. The runbook runs it before the new image starts. The runbook also covers a short overlap while Vercel moves traffic to the new deployment (risk R-C4-7).
- **Schema rollback (only if the migration itself must go).** This is case 2 of architecture section 5.6, and the note's SQL ends with the `_prisma_migrations` step there:
  ```
  DROP INDEX "idx_audit_log_object";
  DROP TABLE "customer_phones";
  ALTER TABLE "customers" DROP COLUMN "customer_type", DROP COLUMN "state", DROP COLUMN "pincode", DROP COLUMN "country", DROP COLUMN "gstin";
  DELETE FROM "_prisma_migrations" WHERE "migration_name" = '<name>';
  ```
  **Lost:** Type, State, Pincode, Country and GSTIN, and any phone entry not yet in `phone`; the dual write keeps that last set empty. The fallback is the pre-update backup, as always. A test on a copy of an invented database proves the note, as QLT-04 and QLT-05 did for CR-01.
- **Contract (later release, not CR-04):** drop `customers.phone` and the dual write, once the release that reads `customer_phones` has run on both set-ups for one release cycle. This is **TD-CR04-1** (a GitHub `tech-debt` issue).

### 2.6 Interaction with CR-03 and with the H1 data move (RISK-042)

- **CR-03's migration** (the `master_snapshots` table and two columns on `config_checkpoints`) touches different tables, so the two migrations do not conflict in content. The rule is about **order**:
  - Each migration takes a timestamp later than `master`'s head **at its merge**.
  - Applied migrations are frozen by checksum, so a renamed file is safe only before its first merge.
  - **r7, DL-746 defines the earlier "two open migration PRs" wording.** CR-04's migration is built now, in a **draft** PR, before G8 (DL-734). A draft is not an "open" migration PR in RISK-042's sense:
    - (1) An open migration PR is one that adds a folder under `prisma/migrations/` and is **marked ready for review**. At most **one** is open at a time across every stream (CR-03, CR-04, H1, and any first-update fix that carries a migration). Any number of drafts may carry migrations.
    - (2) The one owner of the shared migrations (DL-530 (4) (c)) decides which PR is marked ready next, and only after the previous one has merged or gone back to draft.
    - (3) The migration is **re-stamped** before it is marked ready, and again just before merge if any migration has reached `master` since. It merges only when it sorts last and CI is green on that name. This is the "chosen at merge time" of 2.2. The rollback SQL in 2.5 uses the final name.
    - (4) A draft migration is **never applied to a persistent database**: not the preview site's database, not a rehearsal copy, not a customer's server. It runs only on CI's and local throwaway databases. So a re-stamp never meets a checksum already recorded.
    - (6) It holds because CR-04's migration is **expand-only**. r7's index (4.4) is an expand step too. If the draft ever stops being expand-only (a drop, a rename, NOT NULL on existing rows, or a bounded column, which would also bring back Q-49), the owner is told before it is marked ready, and master re-examines the ruling.
    - (7) No rehearsal of record is taken from a draft (see below).
- **CR-03's snapshot keeps an explicit column list (binding on both CRs, DL-624 (6)).** CR-03 leaves customer identity and contact data out of its immutable snapshot (CR-03 note R-C3-7, OQ-CR03-1). If its builder selected `customers.*`, CR-04's five columns and the phone table would leak personal data into an immutable table that can never be erased. The binding terms:
  - (a) CR-03's builder lists its columns for every table it reads, never `*`, and stores customers by ID and rates only.
  - (b) **Whichever of CR-03 and CR-04 merges second adds the cross-test:** no `customers` column except the ID, and no `customer_phones` data, reaches `master_snapshots`. If CR-03 is already on `master` when CR-04 merges, CR-04's row C4-9 adds it against CR-03's builder.
  - (c) The cross-test is part of the §9 (2) combined review of whichever merges second.
- **CR-03's master hash** changes when an import adds customers (new `customer_rates` rows), so existing checkpoints stop showing "Current". That is the intended behaviour. What a revert does to a customer added after the checkpoint is CR-03's existing question, the same as for a customer added by hand.
- **H1 data move** (`data-move.md`). The manifest already covers every table in `public` (row count, MD5 by primary key, privileges, triggers), so `customer_phones` needs no change to the method. It needs **one manifest line** with its expected grants (`accucut_app`: S/I/U/D, no TRUNCATE).
- **Rehearsal of record:** per DL-622 (7) and DL-530 (4), the rehearsal of record is the one run **after the last of the CR-03, H1 and CR-04 migrations**. If the delivery lead picks DL-622 (9) A and CR-04 merges after a rehearsal, the rehearsal is re-run: about 0.5 day, in H1's plan, not in this sizing.
- **The migration is plain PostgreSQL 17**, with no extension and no row-level security (ADR-021 PI-4). It runs unchanged on the Windows set-up and on Supabase. The Supabase Data API stays off (SEC-3). The "no foreign grants" check in the go-live list covers the new table without change.

---

## 3. Import design

### 3.1 Routes (all Admin only, server-side role check before the body is read; DL-622 (6) (k), D-CR04-9)

| Route | Method | What it does |
|---|---|---|
| `/masters/customers/import` | page | Upload, preview, confirm and result (the ux-expert's mock-up) |
| **`/masters/customers/new`** (r7, CC4-11) | page | **Add customer is a page, not a dialog** (UXA-3, SCR-27 "New customer"). It saves through the existing `POST /api/v1/customers`, then goes to the new customer's page. It replaces the built `customer-form-dialog.tsx` for Add |
| `/masters/customers/[id]` (exists) **with `?edit=1`** (r7, CC4-11) | page | The customer page, read-only by default (UXA-1). `?edit=1` opens it in the edit state, which is "same address, edit state" in ux-spec 0.11.4. The list's pencil links to it. The parameter only chooses the starting state: Edit customer reaches the same state without it, and saving goes through the existing `PATCH`. No new route |
| `/api/v1/customers/import/preview` | POST, multipart (`file`) | Reads, checks, diffs. **Writes nothing.** Answers the preview and a preview token |
| `/api/v1/customers/import/confirm` | POST, multipart with **three parts in this fixed order: `password`, `acknowledged`, `file`** (r5, DL-739), plus the header `Import-Preview-Token` | **Verifies the password first** (3.6.1). Then it re-checks and writes all good rows, restores included, in one transaction, and answers the result |
| `/api/v1/customers/export` | GET | **Must (r5, DL-735).** The current list of **active** customers in the format of record (BR-098, DL-738, DL-740 (3)). Every download is audited (3.9) |

Each route is added to `route-manifest.ts` with `ADMIN_ONLY`, so the existing role-matrix, manifest-completeness and "refused before lookup" tests cover it. A Lead or an Engineer gets 403 before the body is read; a signed-out caller gets 401.

**`new` cannot clash with `[id]` (r7, CC4-11).**
- In the App Router a static segment is matched before a dynamic one at the same level. The router tries an exact match on the file system first and only then the dynamic routes (Next.js `resolve-routes.ts`, `sorted-routes.ts`, read through Context7 on 2026-12-12). So `/masters/customers/new` always reaches the Add page.
- Customer IDs are UUIDs, so `new` is never a real ID either. The `[id]` page already answers 404 for a value that is not a UUID (`selectCustomer`, `customer-repository.ts:172`, then `notFound()` in the page).
- `/masters/customers/import` is a static segment too.
- The manifest gets two page entries, `/masters/customers/new` and `/masters/customers/import`, both `ADMIN_ONLY`. A test asserts that `/masters/customers/new` renders the Add page and not a 404 from `[id]`.
- Row C4-4 is renamed "Customer page and Add page". **The size does not change:** the Add form was already in C4-4, and a page instead of a dialog is the same form in a different frame.

**Refusal order on Confirm (r5, DL-739).** This is master's order, and it departs on purpose from the general order "401, 403, body shape, 404, 409, 422" (arch §6, AQP-130 ruling):
1. 401, no session;
2. 403, not the Admin;
3. the password part: a body without a well-formed leading `password` part is 400, and no attempt is counted;
4. the step-up: 422 `StepUpFailed` or 429 `StepUpLocked`, the same answer as every other step-up action;
5. only then everything else: the rest of the body, the token, the file's hash, the acknowledged counts, the parse and the re-check.

Every other step-up action checks its target first and the password last (`config-checkpoint-service.ts:144-145`). For the import, DL-739 rules it the other way, so that an open session learns nothing about the file or the token, and causes no parsing work, without the password.

### 3.2 Limits on both set-ups

| Limit | Value | Why |
|---|---|---|
| **Upload body** | **1 MB** (1,048,576 bytes), enforced while reading by `readBodyWithin` (`upload.ts:53`). 413 above it, with a message that **gives the limit and says to split the file** (DL-624 (5)). Accepted by master on both set-ups | **Vercel Functions refuse a request body over 4.5 MB by default** (`FUNCTION_PAYLOAD_TOO_LARGE`). 20 MiB is a public beta that needs 4 GB functions (Vercel docs, *Functions limitations*, read through Context7 on 2026-12-07). An 11-column, 2,000-row `.xlsx` of text is about 100 to 250 KB, and 186 rows is far less. **ASSUMPTION-87's 5 MB is replaced by 1 MB on both set-ups**, so one limit and one message serve both (issue I-1, Q-49). On Windows the IIS request filter (default about 30 MB) is far above it, so the app's cap applies first |
| Declared uncompressed size of the `.xlsx` | Sum of the zip directory's uncompressed sizes ≤ **20 MB**, and at most **64 entries** | A cheap pre-check (a small reader of the zip's end-of-central-directory record, no new dependency) that refuses an honest but oversized file before ExcelJS reads it |
| Parse in a thread | The existing thread runner, with a new task kind "read customer workbook". **Heap 256 MB, timeout 30 s** | The backstop against a zip bomb whose directory lies: running out of memory ends only that thread, never the portal process. On Windows that process is one service for every user. The thread is re-used, not added: H1 fix 6 already ships the thread bundle on the web host. An import competes with exports for the 2 places (ADR-017). A busy pool answers 503 with `Retry-After`, as for exports |
| Data rows | **2,000** (ASSUMPTION-87). Over it, the whole file is refused | Bounds the preview, the confirm and the audit batch |
| Preview answer | **Streamed** JSON (the same 1 MiB chunking as H1 fix 1) | A 2,000-row preview with old and new values could pass Vercel's 4.5 MB **response** cap. Streamed responses are exempt. One code path for both set-ups. The 186-row first import is about 100 to 200 KB |
| Function duration | `export const maxDuration = 60` on both import routes; `runtime = 'nodejs'` | Parsing takes under 1 s and the confirm is set-based (section 3.6), so 60 s is a wide margin. Vercel Pro allows up to 800 s (h1-day1-readiness.md:40). On Windows there is no function limit. The proxy timeout (ADR-017: 360 s) is far above it |
| Confirm transaction | `maxWait` 5 s, **`timeout` 30 s**, statement timeout 30 s for this one transaction | Today's 10 s budget (`transaction.ts:50`) is too tight to guarantee 2,000 rows through the Supabase pooler. The runner gets an optional per-call budget. Measured in story row C4-7 with 2,000 invented rows on the CI database and behind PgBouncer in transaction mode (the web-host package job) |

### 3.3 Reading the workbook (BR-090, BR-091; DL-622 (6) (b) as amended by DL-624 (1))

**Whole-file checks, in this order. Any failure refuses the whole file with one message naming the cause, and nothing more is read:**

1. Not a zip, or not an `.xlsx`: the content is checked, not the file name. `.xls`, `.xlsm` and `.csv` are refused.
2. Over a size limit.
3. Sheet "Customer Master" missing. The sheet name is compared without regard to capital letters or surrounding spaces. Other sheets are ignored.
4. **Header row 1: BR-091 as written, with DL-624 (1)'s two additions.** DL-622 (6) (b) now reads: "A missing or duplicated required heading, or a column without a heading that holds data, refuses the whole file before any preview; extra headed columns are ignored and named in the preview; the only synonym accepted is 'Customer Short Name' for 'Customer Code'."
   - **Matching:** headings are matched without regard to capital letters or surrounding spaces, in any order.
   - **The one synonym:** "Customer Short Name" counts as the heading "Customer Code" (ASSUMPTION-83). The list is closed: no other synonym is accepted.
   - **Missing required heading: refuses the file.** All 11 are required, S.No included (its cells are ignored). A renamed heading, for example "E-mail" for "Email", therefore refuses the file, because "Email" is then missing. A lost column can never be read as blanks that clear a field for every customer.
   - **Duplicated heading: refuses the file** (DL-624 (1) (a)). A required heading that appears twice, the synonym counting as its heading, is refused: for example "Customer Code" and "Customer Short Name" both present, or "Email" twice.
   - **A column without a heading that holds data: refuses the file** (DL-624 (1) (b)). A column whose heading is empty is ignored only if every data cell under it is empty.
   - **Extra headed column: ignored, and named in the preview** ("Ignored columns: …"). Its cells are never read into a customer, and the preview shows only its heading.
5. No data row, or more than 2,000.

**The one table in `lib`** (`CUSTOMER_IMPORT_HEADINGS`) lists the 11 required headings, each with its field and its synonyms (only "Customer Code" has one).

**r5: the headings restated against the format of record (DL-738).** These are the exact texts, in the exact columns. The download writes them as shown. The import matches them by the header rule above, in any column, without regard to capital letters or surrounding spaces.

| Col | Heading (exact) | Field | Import reads | Download writes (3.3.2) |
|---|---|---|---|---|
| A | `S.No` | none | Required heading; cells ignored | Number cell, 1 to n in list order |
| B | `Customer Code` (synonym `Customer Short Name`, import only) | `shortName` | Required; P01, P03, P04, P05; matching (3.4) | String cell, the stored spelling (DL-741 (5)) |
| C | `Customer Name` | `name` | Required; P02, P06 | String cell, canonical form |
| D | `Customer Type` | `customerType` | Required heading; may be blank | String cell or empty |
| E | `Address` | `address` | Required heading; may be blank | String cell or empty |
| F | `State` | `state` | Required heading; may be blank | String cell or empty |
| G | `Pincode` | `pincode` | Required heading; number or text (3.3.2); W02, P10 | **String cell** (text), never a number cell |
| H | `Country` | `country` | Required heading; W03 | String cell or empty |
| I | `Mobile` | phone list | Required heading; split (2.3); number or text (3.3.2); P08, P10, W04 | **String cell**: the list joined with `", "` |
| J | `Email` | `email` | Required heading; **one address only, P09 (DL-736)** | String cell, plain (no hyperlink) |
| K | `GSTIN` | `gstin` | Required heading; upper case; W01 | String cell, upper case |

The download writes **only** the canonical headings. The synonym "Customer Short Name" is accepted on input and never written.

The rule for each class of column:

| Column class | Rule |
|---|---|
| Required heading, present once (or its synonym once) | Read into its field |
| Required heading missing | Refuse the file |
| Required heading present more than once (synonym included) | Refuse the file |
| Other heading (not required, not a synonym) | Ignore, and name it in the preview |
| Empty heading, empty cells | Ignore silently |
| Empty heading, any cell with data | Refuse the file |

The business-analyst adds (a) and (b) to BR-091 and AC-CR04-17 (DL-624 (8)). The unit tests cover every class, the synonym on its own, the synonym together with "Customer Code", and the renamed-heading case.

**Cell reading** (in the thread, ExcelJS `workbook.xlsx.load(buffer)`, by `cell.value`):

| ExcelJS value | Read as |
|---|---|
| `null` / missing | empty |
| string | trimmed. Spaces only means empty. **Kept as typed, leading zeros included** (DL-738 (c)) |
| number | **The underlying value, never the displayed text (DL-738 (c); 3.3.2).** Pincode and Mobile: a non-negative safe integer becomes whole-number text, otherwise P10. Other text columns: a safe integer becomes whole-number text, otherwise P10. A Code typed as a number ("1001") is therefore valid. A `#,##0` cell gives no commas, because the format is never applied |
| `{ richText: [...] }` | the pieces' text joined, then trimmed |
| `{ text, hyperlink }` | **`text`**. Excel often turns a typed e-mail into a hyperlink, and the `mailto:` target is never read |
| `{ formula, result }` / shared formula | `result`, by the rules above. No stored result means P10. The portal never calculates (BR-090) |
| `Date`, boolean, `{ error }` | P10 |
| text starting with `= + - @` | stored as text (BR-090). It is never a formula in the portal, and the download writes it back as a string cell (section 3.9) |

A row whose 10 data cells are all empty is skipped and not counted (BR-090). Hidden rows are read: they are data.

#### 3.3.1 Reader dependency condition (master's, DL-645 (5); GHSA-2756-j7rr-9464)

The advisory GHSA-2756-j7rr-9464 (HIGH, "Zip Slip arbitrary file write", unzipper 0.12.3 and below) comes in through exceljs. It is not reachable today, because the export only writes workbooks (DL-643 (a)). CR-04's import reads uploaded workbooks and could reach it. **Master recorded this condition as its own in DL-645 (5). It binds row C4-5 and the import's PR:**

> "CR-04's Excel import must read uploaded workbooks only through unzipper 0.12.4 or later (the exceljs override), or through a reader not exposed to GHSA-2756-j7rr-9464. It must never extract an uploaded archive to disk, and Stage 7 must be green on the import's PR."

Trace: DL-643 (a), DL-645 (5); RISK-041; G8-C-AUDIT-UNZIPPER (DL-645 (3)); the override is `"unzipper": "0.12.4"` inside the `exceljs` entry of `package.json`'s `overrides`, from #1017 (AQP-559), on `master` once #1017 squashes.

**How this design meets it** (architect's reading of exceljs 4.4.0; to be confirmed in C4-5's first commit):
- **The reader is `workbook.xlsx.load(buffer)`, in memory** (section 3.3). In exceljs 4.4.0 that call opens the zip with **JSZip** (`lib/xlsx/xlsx.js:279`, `JSZip.loadAsync(buffer)`; jszip 3.10.2 in the lockfile), not with unzipper. exceljs uses unzipper only in its **streaming reader**, `stream.xlsx.WorkbookReader` (`lib/stream/xlsx/workbook-reader.js:5`). **The import must not use the streaming reader, and no `src` file may import `unzipper` directly.** If a later change needs either, it goes through the override (0.12.4 or later) and comes to master. The override stays in place either way, because the export's tree still holds unzipper.
- **Nothing touches the disk.** `readUpload` keeps the body in memory under the 1 MB cap (section 3.2). The zip-directory pre-check reads the buffer's end-of-central-directory record and extracts nothing. The thread gets the buffer, not a path. No temporary file, no `Extract`, no `fs` write on the import path.
- **Stage 7** (`npm audit --omit=dev --audit-level=high`) must be green on the import PR's own run. It also covers JSZip's advisories, so a future JSZip flaw stops the PR the same way.
- **esbuild external (DL-644):** unzipper 0.12.4 holds a literal `require('@aws-sdk/client-s3')` inside `Open.s3_v3`, an optional peer that is not installed. So #1017 marks `@aws-sdk/client-s3` external on the export-thread bundle only (`scripts/lib/export-worker-bundle.ts`, and `scripts/package-windows.ps1`'s `New-EsbuildBundle` line for `src/worker/export-thread.ts`). The import parses in that same thread (section 3.2), so it inherits the external. **If the import ever runs in a separately bundled worker or thread entry, that bundle needs the same external**, with the same comment naming the advisory. Under DL-644 (1)'s terms, adding it to any other bundle comes to master first.

#### 3.3.2 The format of record: exact on output, header rule on input (r5, DL-738)

**DL-738 supersedes DL-622 (2) (c)'s "template column layout"** with the exact layout of the delivery lead's workbook. The facts below are the format facts that DL-738 records. The main session read them by script, printing no cell values. No agent opens the workbook, and every fixture is invented.

| Point | Format of record |
|---|---|
| Sheets | One sheet, named `Customer Master` |
| Header | Row 1 |
| Row heights (r6, DL-744 (3)) | **Every row, the header and every data row: `ht` 24.9 with a custom height.** The sheet default is 14.4, so every written row sets 24.9 explicitly |
| Autofilter | `A1:K<last row>` |
| Other | No merged cells; gridlines on; no frozen panes |
| Columns and widths (r6, DL-744 (5): stored `<col width>` values, full precision, each with a custom width) | A `S.No` 5.44140625 · B `Customer Code` 15.109375 · C `Customer Name` 53.109375 · D `Customer Type` 20.109375 · E `Address` 72.5546875 · F `State` 15.88671875 · G `Pincode` 11.44140625 · H `Country` 18.88671875 · I `Mobile` 38 · J `Email` 41 · K `GSTIN` 29. DL-738's two-decimal figures were these values rounded. `bestFit` is set on A, B, D, G, H, I, J and K in the original. It is recorded but **not** an exact point (DL-744) |
| Header cells | Cambria 10, bold, white (`FFFFFFFF`) on a solid fill `FF4A7085`; centred horizontally and vertically; **thin border on all four sides, no colour set (automatic)**; wrap off |
| Data cells (r6, DL-744 (1), (2), (4)) | Cambria 10, **explicit ARGB `FF000000`** (not automatic); centred horizontally and vertically; **thin border on all four sides, no colour set (automatic)**; wrap off |
| Number formats | General everywhere, except five Mobile cells with `#,##0` |
| Data shapes (counts only) | 186 rows. S.No is a number. Pincode is mostly number cells (3 are text). Mobile has 77 number cells, 11 text and 98 blank. Email has 55 filled. GSTIN has 125 filled |

**(a) Output, for the download (which is also the template): an exact match.** One pure constant, `CUSTOMER_SHEET_FORMAT` in `src/lib/masters/`, holds the sheet name, the headings in order, the widths, the header height, the two cell styles and the autofilter rule. The writer (in the export thread, beside `build-workbook.ts`; ADR-012's line becomes "two ExcelJS boundaries: write and read", C4-11) applies it as follows:
- the sheet `Customer Master`, gridlines on, no frozen pane, no merge;
- the column widths to full precision, as in the table, each with a custom width. `bestFit` may be set where the original has it, if that costs nothing; the test does not require it (DL-744);
- **every written row at height 24.9 with a custom height, the header included** (r6, DL-744 (3)). With no customers, that is the header row only;
- header cells with the header style; **every cell A to K of every data row with the data style, empty cells included**, so the borders run unbroken as in the original. In both styles the borders are thin on four sides with no colour attribute, and wrap is off. The data font colour is set explicitly to `FF000000` (r6, DL-744 (4));
- number format General on every cell. The download writes Mobile as text, so the five `#,##0` cells of the original have no counterpart, and that format is never written;
- `worksheet.autoFilter` = `A1:K<n+1>` for n customers, or `A1:K1` when there are none;
- S.No as number cells 1 to n. **Pincode and Mobile as string cells** (text), so they round-trip and a leading zero typed as text survives. Every other field as a string cell or an empty cell;
- no formula, hyperlink or rich-text element (DL-624 (4), 3.9);
- the workbook's `creator` and `lastModifiedBy` properties are a fixed product name, never a person's name.

**There is no separate template file.** The download is the template. With no active customers, it is the header row only. A separate "Download empty template" control would be the same writer with zero rows, +0.25 day. It is not in the size, because no decision asks for it.

**r6: OQ-CR04-ARCH-2 is answered (DL-744)** and the table above holds the answers. r5's working assumption was right on three points: thin borders in automatic colour on four sides, wrap off, and stored widths. It was **wrong on two**: data rows have height 24.9 with a custom height, not the default, and the data font is an explicit `FF000000`, not automatic. Both corrections are in the constant and the test values only, so **there is no size change**.

**(b) Input: the header rule only (DL-738 (b)).** The import reads by the header rule of section 3.3 (DL-622 (6) (b) as amended by DL-624 (1)). It **never refuses a file** for its widths, fonts, fills, borders, autofilter, gridlines, frozen panes, row heights, number formats or column order, or for other sheets. A customer's copy that has lost its styling imports exactly as the styled original does.

**(c) Reading numbers (DL-738 (c)).**
- A number cell is read from its **underlying value** (`cell.value`), never from its displayed text, so a `#,##0` cell gives no commas.
- It is written as a whole-number string. For a safe integer, JavaScript's `String(n)` gives the digits with no `.0` and no exponent; exponent form starts at 1e21, far above `Number.MAX_SAFE_INTEGER`.
- In Pincode and Mobile, a number that is negative, has a fraction or is not a safe integer is P10. Excel keeps only 15 significant digits, so two numbers run together in one number cell have already lost digits.
- **A text cell is kept as typed, leading zeros included.** Excel cannot store a leading zero in a number cell, so a zero lost before the portal sees the file cannot be recovered. The release note says so in one line.

**(d) The round-trip test (DL-735's criterion, strengthened by DL-738 (d)). An integration test in C4-13 (S3), all with invented data:**
1. Build, at run time, an invented workbook **shaped like the record**: the exact format, S.No as numbers, Pincode mostly as number cells with some as text, and Mobile as a mix of number cells (some formatted `#,##0`), text cells holding two numbers with a separator, and blanks. Some Email cells are hyperlink cells. Some GSTINs are blank, and one text field holds a leading zero.
2. Preview it and confirm it (all adds).
3. Download, then **read the downloaded file back with ExcelJS** and assert every output point of (a):
   - the sheet name and the 11 headings in A to K;
   - **every width to full precision, with a custom width** (r6, DL-744);
   - **height 24.9 on every written row, with a custom height**;
   - the header and data styles on every cell A to K of every row, empty ones included. That covers **thin borders on four sides with no colour set, wrap off, and the data font `FF000000`**;
   - the autofilter range, no merge, gridlines on, no frozen pane, no formula, hyperlink or rich text, and Pincode and Mobile as string cells.
4. **Re-import the downloaded file unchanged. The preview shows zero changes:** 0 to add, 0 to update, 0 to restore, 0 problem rows, 0 fields cleared, 0 numbers removed, and every row "no change".
5. Delete one customer by hand, then re-import the download taken before the delete. The preview lists that customer under **"to restore"** (DL-740's chosen behaviour), and nothing else changes.

**One known limit:** a stored value that breaks a limit set after it was stored, such as a legacy phone value with more than 10 pieces (2.4), is a P08 problem row when the download is re-imported. That row is skipped, not changed. Every other row still round-trips.

- **One pure module in `src/lib/masters/`** holds the field limits, the messages, the canonical forms, the warning rules and the phone split. **The form and the import use it** (BR-092), so the page and the import cannot drift.
- A row collects **every** reason (BR-088) as `{ code: 'P03', column: 'Customer Code', limit?: 10 }`. Reasons and warnings carry the row number, the Code (a name, not contact data, DR-016) and the column. **They never carry the offending cell value.** The preview shows the cell to the Admin from the parsed row, not from the reason (DL-622 (6) (i)).
- **Problem or warning is one table in `lib`** (`CR04_CHECK_KIND`), so a ruling that turns a warning into a problem, or the reverse, is a one-line change. P01 to P11 are problems and W01 to W04 are warnings, per the catalogue.
- **Phone numbers (DL-624 (2)): W04 stays a warning.** Term (n) of DL-622 (12) (iii) is read as follows. Only the count or length limit (**P08**) or an unreadable cell (**P10**) makes a problem row. A format doubt makes a warning. A row is never partly saved.
  - A W04 row (more than 15 digits, or a letter) is saved whole and as typed, and the number stays visible and editable on the customer's page.
  - **Condition:** the preview and the result show each W04 with the row number, the Code and the column (BR-089). The release note says that a run-together pair of numbers imports as one entry and is fixed on the customer's page.
  - If the delivery lead answers ASSUMPTION-80 differently, their answer wins, and the change is one line in `CR04_CHECK_KIND`.
- **Cross-row checks over the whole file** (P05, the in-file part of P06) run after the per-row pass, in memory.
- **Checks against the portal** (P06, and the add, update or restore match; r5: P07 is retired) run against one read of all customers: ID, name, short name, the new fields, phones, `deleted_at`, `updated_at`. At 2,000 rows or fewer this is one query of a few hundred KB.

- **E-mail (r5, DL-736; ASSUMPTION-88 settled): one address per customer.** P09 applies when the Email cell is filled and is not one e-mail address, by today's rule (`emailProblem`, `EMAIL_PATTERN`, `src/lib/masters/customers.ts:114-121`). That pattern allows exactly one `@` and no white space, so **any cell holding several addresses fails it**, whatever the separator. The reason carries a detail, `several: true`, when the cell holds more than one `@`. The screen can then say "One e-mail address per customer" rather than the format sentence; the wording is the ux-expert's. A P09 row is not imported, and no part of it is saved.

**Matching (BR-081).** Each file Code is canonicalised (trimmed), then lowered, then looked up among all customers, deleted ones included.

| Result | Outcome |
|---|---|
| Not found | **add** |
| Found, not deleted | **update** (or **no change**) |
| Found, deleted | **r5: restore** (DL-740, Q-46 B; ASSUMPTION-90 superseded). The row is listed in its own **"to restore"** group and updated from the file. P07 is retired: no row gets it any more, and the code is not re-used |
| Same Code twice in the file, **letter case ignored** ("expump" and "EXPUMP") | **P05** on every such row (DL-741 (3)). The import never picks one silently |
| Found, Code differs only in letter case | **update**, and the Code takes the file's spelling (DL-741, Q-48 B; ASSUMPTION-89 confirmed). The preview shows it as a change of the Code, old and new spelling. **The same applies inside "to restore"** (DL-741 (2)) |

**Restore rows (DL-740).** A restore row is checked like an update, with these differences:
- Its **diff** is taken against the deleted customer's stored details and phones. Clears and phone removals count in the preview's totals and in the token, as for an update.
- **A restore row with no field change is still a restore:** only `deleted_at` changes.
- **Name clash (DL-740 (5)):** P06 is checked against every **other** customer, active or deleted, as for any row. The unique index `uq_customers_name_lower` covers every row (section 1.1), so a clash with a deleted customer would fail at the database too. DL-740 (5) names an active customer; the rule covers both.
- **Code:** a restore row's Code is the deleted customer's own Code, so no other customer can hold it (the index covers every row).
- **Rates are untouched** (DL-740 (6)). The customer keeps the rates it had (section 1.2).

**Names (P06, ASSUMPTION-86).**

- The canonical name, lowered, is compared with every **other** customer, deleted ones included, and with every other file row that has a different Code.
- The reason names the holder's Code (Q-45 A), plus "(deleted)" when the holder is deleted.
- **A name swap inside one file** (row A takes B's current name, and row B renames B) is P06 for row A. The check runs against the portal as it is, because the unique index is checked row by row inside one statement. The Admin imports twice. This is stated in the import screen's help text.

**The diff (BR-083, BR-085).**

- **For an update or a restore**, the importable columns are Code (letter case only), Name, Type, Address, State, Pincode, Country, Email, GSTIN and Mobile:
  - A field **changes** when the file value differs from the stored value, both in stored form (GSTIN upper case, the canonical name).
  - A field is **cleared** when the file cell is empty and the stored value is not (D-CR04-3). Code and Name never clear (P01, P02).
  - **Phones (BR-099, BR-100):** the cell's list is compared with the stored list, order included. If they differ, the new list replaces the old. The **removed** numbers are the stored ones missing from the cell's list, compared by exact text. An empty cell removes all.
- **No change** means every importable field and the phone list are equal. Nothing is written for that row.
- **Never touched:** rates, `created_at`, and any column outside the template (DL-622 (6) (c), BR-093). `deleted_at` is touched only by a restore, which sets it to NULL (r5, DL-740); the import never sets it, because it never deletes (DL-622). An **add** gets the Process Master defaults as its rates, as a hand-added customer does (BR-093).

**The preview answer.**

- **Counts:** rows read, to add, to update, **to restore (r5)**, no change, problem rows, rows with warnings, **fields to be cleared (total)** (DL-622 (6) (d)), **rows that remove phones and numbers removed (totals)** (DL-622 (12) (ii) term (m)).
- **Each row:** its Excel row number, Code and kind (add, update, restore, no change, problem). For an update **or a restore**, every changed field with its old and new value (a cleared field marked as cleared, with its old value) and the phones removed. A Code spelling change shows both spellings. **A restore row also carries the stored Name** (DL-740 (1): Code and Name before Confirm). For a problem row, every reason. For any row, every warning.
- The answer is `Cache-Control: no-store`. It is not logged, and it is shown only to the Admin who uploaded the file (BR-083).

### 3.5 Preview without storing the upload (DL-622 (6) (j), ASSUMPTION-84)

**Decision: a stateless preview with a signed token. The browser holds the file between the two steps; the server holds nothing.**

| Option | Verdict |
|---|---|
| **A. Stateless: preview returns a signed token; Confirm sends the same file and the token; the server checks the file's SHA-256 against the token and re-reads it** | **Chosen.** Nothing is stored on either set-up, and nothing needs cleaning up. It works on many function instances (Vercel) and one process (Windows). The confirm body is bounded by the 1 MB cap |
| B. Stateless: Confirm sends back the parsed rows as signed JSON | Rejected. At 2,000 rows with long values the JSON can pass Vercel's 4.5 MB request limit, and it signs a larger payload for no gain |
| C. Server-side preview table with a 30-minute expiry | Rejected. It keeps contact data in the database (against the spirit of (6) (j)), needs a clean-up job on both set-ups (a worker task on Windows, a cron on Vercel), and adds a table to the data move |
| D. Preview held in process memory | Rejected. It fails on Vercel, where the next request may reach another instance, and is lost on a restart |

**The token.**

- HMAC-SHA-256 over `{ v: 1, previewId, actorId, fileSha256, previewedAt, expiresAt, clearedFields, removedNumbers, restored }`. **r5:** `restored` is the preview's count of restore rows (DL-740). It is not something the Admin acknowledges. It serves the server's counts check (3.6, step 3.2a): a confirm can never restore more customers than the preview showed. The key is derived with HKDF from the existing `AUTH_SECRET`, label `accucut/cr04-import-preview`. **No new secret** is added on either set-up.
- `previewId` is a random UUID made at the preview. It is the **idempotency key** of the confirm (section 3.6, step 3.1a).
- `clearedFields` and `removedNumbers` are the preview's two totals. They are signed into the token, so the server, not the browser, holds what the Admin was shown (section 3.6, step 3.2a).
- `previewedAt` is the **database's** `now()` read at the preview, so the comparison with `updated_at` uses one clock.
- `expiresAt` is `previewedAt` + 30 minutes (ASSUMPTION-84).
- The token holds no customer value. It is integrity, not secrecy: it proves this Admin previewed this exact file within 30 minutes.

**Confirm refuses before writing anything.** r5: every refusal below comes **after** the password has passed (3.6.1, DL-739):

- a missing, invalid or expired token (409 `IMPORT_PREVIEW_EXPIRED`, "Preview the file again");
- another user's token (403);
- a file whose SHA-256 differs (409 `IMPORT_FILE_CHANGED`);
- **acknowledged counts that do not match the token** (409 `IMPORT_PREVIEW_CHANGED`). The confirm request carries `acknowledged: { clearedFields, removedNumbers }`, the counts the Admin's tick box (UXQ-2 A, UXA-5) confirmed. When the token's totals are not both 0, the request must carry exactly the token's totals. This is the server's form of the tick box: a script or a stale page cannot confirm clears it was not shown. **r6: UXQ-2 is answered A by DL-743** (UXQ-3 A, "Keep it"). The tick box shows only when the preview clears or removes something, and it enables Import; the password dialog then opens. The server compares the acknowledged counts with the token **after** the password is verified (DL-739's order, unchanged).

The browser keeps the `File` object in memory only. It never puts it in `localStorage` or IndexedDB. Closing the page discards it (BR-082).

**Issue I-6, for the business-analyst.** BR-082 says "Confirm uses the rows as previewed; the file is not read again". Under this design the server **does** read the same bytes again, proven identical by SHA-256. It applies the same deterministic rules, so the rows are the rows previewed, and only the database side may have moved (P11). The rule's intent holds. The wording should say "the same file, proven unchanged".

### 3.6 Confirm (DL-622 (6) (f), (12) (ii); BR-084, BR-096)

One transaction, all or none:

0. **r5: the session and role checks (401, 403), then the step-up, FIRST (DL-739, Q-47 B; ASSUMPTION-91 superseded).** The password part is read and verified by `verifyStepUp(caller, password)` before the token, the file or the rest of the body is examined (section 3.6.1). It uses the shared `stepup` key, lockout and answers. A wrong password reads nothing further, parses nothing and writes nothing.
1. **The token, the file's SHA-256 and the acknowledged counts** (3.5), in that order, still before the transaction.
2. **Re-read and re-plan** the file (the thread, about 1 s).
3. **Begin the transaction** (budget in section 3.2).
   1. Take the **Process Master table lock first**, then lock the matched customers' rows with `SELECT … WHERE id = ANY($1) ORDER BY id FOR UPDATE`. This is the same lock order as every customer writer (PRF-01), so there is no deadlock with a hand edit, a Process Master add or delete, or a reset. Every other customer writer takes that table lock first, so **no other customer write can interleave while the import holds it**.
      - **1a. Idempotency per preview (ux-spec 0.40, item (1) for the architect).** Still under the lock, look for this preview's summary entry: `event = 'customer.import.confirmed' AND object_id = previewId AND actor_id = $actor AND created_at >= previewedAt`. This uses the existing `idx_audit_log_actor_id`, so no new table or index is needed.
      - **If it exists, the import was already applied.** Nothing is written, and the answer is **the first result**, rebuilt from that entry: its counts and its skipped rows with their reason codes. The warnings are recomputed from the file, which is proven identical and deterministic. The answer is marked `replayed: true`.
      - This covers a double-submit and a retry after a lost answer. Two confirms of one preview serialise on the table lock, and the second sees the first's committed entry under READ COMMITTED. **A replay therefore never reports P11 for rows the first confirm wrote.** The browser also disables Import while a confirm is in flight.
   2. **Re-check each good row against the database as it is now (BR-096, P11):**
      - for an update: the customer was deleted, or its `updated_at` is later than `previewedAt` (any detail or phone change bumps it, section 2.2);
      - **for a restore (r5, DL-740):** the customer is no longer deleted, or its `updated_at` is later than `previewedAt`. A delete bumps `updated_at` (`customer-repository.ts:302`), and so does any restore by another import;
      - for an add: the Code or the Name has been taken since.
      - Such a row moves to the skipped list with **P11**.
      - The re-check also catches a change made between the end of the preview and the lock.
      - **2a. Counts check (ux-spec 0.40, item (3)).** After the re-check, the plan's totals of fields cleared, numbers removed **and customers restored (r5)** must not **exceed** the token's totals, and every cleared field must be one the preview showed for that row. Otherwise the confirm is refused with 409 `IMPORT_PREVIEW_CHANGED`, "Preview the file again", and nothing is written. The file is identical and every row whose customer changed is now P11, so this cannot happen unless a writer failed to bump `updated_at`. The check is the backstop for that bug.
      - **Lower** totals are expected when rows became P11. They do not refuse the confirm, because BR-084 and BR-096 say good rows are not held up by others. The result states the totals actually applied next to the previewed ones, and lists the P11 rows.
      - **Issue I-9 for the ux-expert:** the screen's "counts differ" refusal applies to an increase only; a decrease shows as P11 rows in the result.
   3. **Set-based writes.** About eight statements, whatever the row count:
      - adds: `INSERT INTO customers` with UUIDs made by the app;
      - rates for the adds: `INSERT INTO customer_rates … SELECT FROM process_items CROSS JOIN unnest($ids)`;
      - updates: `UPDATE customers … FROM unnest(…) WHERE … AND deleted_at IS NULL`, which sets `updated_at` and writes the legacy `phone` (the dual write, section 2.5);
      - **restores (r5, DL-740):** one statement, `UPDATE customers SET deleted_at = NULL, <the file's fields>, updated_at = now() … FROM unnest(…) WHERE … AND deleted_at IS NOT NULL`. This is a new repository method, because `updateCustomerDetails` skips deleted customers (`customer-repository.ts:257`). **Its row count must equal the number of restore rows; otherwise the whole transaction rolls back** with 409 `IMPORT_CONFLICT`. The restored rows were locked with the others in step 3.1. That lock query must not filter on `deleted_at`. Rates are not written (DL-740 (6));
      - phones: `DELETE FROM customer_phones WHERE customer_id = ANY($changedPhoneOwners)`, then `INSERT … SELECT FROM unnest(…)`. The owners include restored customers whose list changed;
      - audit: `recordMany` (section 3.7), with a restore entry for each restored customer.
   4. **Commit.**
4. **Answer the result:** added, updated, **restored, listed by Code (DL-740 (2))**, no change, skipped (with every reason, P11 included), warnings, fields cleared, and numbers removed (applied, beside the previewed totals), plus `replayed: false`. The summary entry (section 3.7) holds everything a replay needs, with no customer value.

**A Code spelling change (DL-741 (4)) runs in the same lock and transaction.** It is one of the update or restore statement's fields. The unique index compares `lower(short_name)`, so a row changing only its own Code's letter case never clashes with itself. Today's hand edit already does this: `detailChangesFrom` treats "acme" to "ACME" as a change, `customers.ts:171`.

**Failure.** Any database error rolls everything back (AC-CR04-15).

- A unique violation means a race with a writer outside the lock order, or the `lower()` edge case of section 1.1. It answers 409 `IMPORT_CONFLICT` "Something changed while importing. Preview the file again." Nothing is written.
- The error handler maps database errors to **fixed codes** and **drops PostgreSQL's `detail`**. That text quotes key values, for example a customer name in a unique violation. A test forces a violation and asserts that the log line and the answer hold no invented canary value (section 5).

**Recovery from a wrong import (r5: decided, DL-735, Q-43 B "Download first"; CR04-ARCH-1 closed).**
- **The route:** the **download of the current list** (3.9) is offered on the preview, before Confirm. Re-importing that copy puts the updated customers' fields and phones back. It also puts back the fields and phones of customers the import restored.
- **What re-importing the copy does not undo, by design:**
  - customers the wrong file **added** stay;
  - customers it **restored** stay restored. The copy lists active customers only, and the import never deletes (DL-622; DL-740 (4)).
  - The Admin deletes either kind by hand. The result screen lists the added and restored customers by Code, which makes that practical. The help text says so in one line (DL-740 (4)).
- **Always available as well:** re-importing a corrected file, and restoring the backup that the release note tells the Admin to take before the first import on each set-up.
- **Not built:** an undo function or stored old values (options C and D, not chosen).

#### 3.6.1 The password first: how the multipart reader reads it (r5, DL-739)

**Master's rule (DL-739):** "the step-up check comes FIRST, after the session and role checks and before the preview token and the file are examined. Nothing in the uploaded file is parsed, and nothing is written, until the password is verified." How the reader gets the password first is the architect's to design.

**Options considered.**

| Option | Verdict |
|---|---|
| **A. The password as the first multipart part, read by a small bounded first-part reader; the rest of the stream is read only after the password passes** | **Chosen.** One request, as for every other step-up ("the password rides in the same request", `step-up-service.ts:16-17`). On a wrong password the rest of the body is never taken from the connection |
| B. The password in a request header | Rejected. Headers are what proxies and platforms log: a Caddy or IIS access log, or a platform request log. A password must never sit where a log can pick it up |
| C. A separate step-up request that returns a short-lived token, then the upload | Rejected. It is a new mechanism, a step-up token, that no other step-up action has (ADR-009: no token, no second session), and it needs its own expiry and replay rules |
| D. Read the whole body under the 1 MB cap, parse it with the platform's `formData()`, then check the password | Rejected. It parses the whole multipart body, the file part included, before the password is known. That is against the letter of DL-739 |

**Design (A). The request is `multipart/form-data`, with three parts in this fixed order: `password` (text, no filename), `acknowledged` (text, a small JSON object) and `file`.** Browsers serialise a `FormData` in the order its entries were appended, so the screen appends them in this order. The `Import-Preview-Token` header is read only after step 4.

1. **401, then 403** (`withRoute`, route manifest), before any byte of the body is read.
2. **The content type is `multipart/form-data` with a boundary,** and the declared length is not over 1 MB (today's `checkDeclaredLength`, `upload.ts:73-78`). A failure here is 400 or 413, and no step-up attempt is counted.
3. **`readLeadingTextPart(body, boundary, { name: 'password', maxBytes: 8_192 })`**, a new function in `src/server/http/upload.ts`.
   - It reads chunks from the stream and looks for the end of the **first** part **within the first 8 KiB** only. That covers the delimiter, at most 70 characters by RFC 2046, the part's headers, and a password up to the 1,024-character ceiling (`PASSWORD_INPUT_CEILING`, `src/lib/users/validation.ts:26`) in UTF-8.
   - It requires the body to start with the delimiter, with no preamble. It requires the first part's `Content-Disposition` to be `form-data; name="password"` with **no** `filename`. The value is decoded with a fatal UTF-8 decoder.
   - Anything else is 400 `MALFORMED_UPLOAD`: no password part first, a filename on it, the part not ending within 8 KiB, or bytes that are not UTF-8. The stream is then cancelled. **No step-up attempt is counted, and nothing else is examined.**
   - Bytes that arrived in the same chunk after the first part are held unexamined in memory, at most one chunk. They are not parsed.
4. **`verifyStepUp(caller, password)`:** the shared service, the shared `stepup` key, the same lockout (5 failures, then a block) and the same answers, 422 `STEP_UP_FAILED_MESSAGE` and 429 `STEP_UP_LOCKED_MESSAGE`. **On a failure the stream is cancelled, so the rest of the body is never read. The token is never read and the file is never parsed.** The answer says nothing about the file or the token.
5. **Only after a pass:**
   - The rest of the body is read under the **same 1 MB cap, counted from the first byte** (`readBodyWithin`, `upload.ts:53-70`).
   - The whole body is parsed by the platform parser, as `fileOf` does today (`upload.ts:81-91`). **That parser must agree with the first-part reader.** It must give exactly three entries, in order: `password` as a string equal to the verified one, `acknowledged` as a string, and `file` as a file. Otherwise the answer is 400 `MALFORMED_UPLOAD` and nothing is written. This closes any gap where the two parsers could read one body differently (risk R-C4-11).
   - Then come the token, the SHA-256, the acknowledged counts, the thread parse and the transaction (3.5, 3.6).

**The password never goes into a log, the audit or an error (DL-739).**
- The variable is passed to `verifyStepUp` and then to the agreement check only, and is not kept after it.
- `MalformedUploadError` has a fixed message.
- The step-up log lines hold the user ID and the request ID only (`step-up-service.ts:97,102`).
- Request logs never hold a body.
- The import writes no audit entry for a failed password; the step-up service writes none either (`step-up-service.ts:36`).
- On the screen, the password is held in component state only until the answer arrives, never in the URL or in storage, and the field is cleared after every answer.
- **A test** sends a canary password, wrong and right. It asserts that the canary appears in no log line, no answer body, no audit row and no error.

**What the password does not cover, so that nothing is over-claimed.** The preview route (`/import/preview`) has no password (DL-739 puts it at Confirm). An open Admin session can therefore preview a file. The preview shows old values of the customers it matches. That reveals nothing the same session cannot already see on the customer page, or by downloading the list (3.9). The import writes only at Confirm.

### 3.7 Audit (r5: ASSUMPTION-92 settled by DL-735, field names only; DL-622 (6) (i))

- **One entry per customer added (`master.created`), updated (`master.edited`) or restored (`master.restored`, r5)**, `object_type` `customer`, written by `recordMany` in the confirm transaction. A row with no change writes none (BR-097).
- **The state shape is extended, not replaced.**
  - Today's `contact: ['phone','email','address']` (`audit-events.ts:349-354` at `4f1be5cd`) becomes `details: [...]`. **r7: exactly nine field names**, matched one to one with the words of SCR-16 "Customer entries" (ux-spec 0.45):

  | `details` value | SCR-16 word |
  |---|---|
  | `shortName` | Code |
  | `customerType` | Customer type |
  | `address` | Address |
  | `state` | State |
  | `pincode` | Pincode |
  | `country` | Country |
  | `email` | E-mail |
  | `gstin` | GSTIN |
  | `phones` | Phone numbers |

  - **`name` is not in the list (r7, changed from r5).** A Name change shows through the state's Name values, before and after, exactly as a hand edit shows it today. The UX lists no "Name" word, and adding one would say the same thing twice.
  - The Code is named **and** shows through its values, because DL-741 (1) and DL-742 (1) name the field "Code" in the entry.
  - **r5, DL-741 (1):** a spelling-only Code change names `shortName`, shown on SCR-16 as the Code.
  - The one map from these values to the SCR-16 words lives in `audit-events.ts`, beside today's `CONTACT_WORDS`. A unit test asserts that the nine pairs match this table.
  - The legacy `contact` key stays readable, so old entries still render on the audit screen (SCR-16).
  - Name and short name keep their values in the state, before and after, as today (`audit-events.ts:343-351`). They are names, not contact data, so an entry shows the old and the new spelling of the Code. **No other value is stored** (DL-735). **r6: confirmed by master in DL-742.** The Code and the Name are the only values any customer entry keeps (add, edit, restore). DL-741 (1)'s wording is clarified to match.
  - An add also lists the rates at their defaults, as today's create entry does. An update or a restore lists no rate, because the import writes none.
  - **r7 (CC4-04): an add made by the import carries `via: 'import'` in its state**, as the restore entry does. It is an optional key, so a hand add has none, and every old entry still parses under the strict schema. It feeds the SCR-27 origin line (section 4.4).
- **Restore by import (r5, DL-740 (2)): `master.restored`, distinct from an ordinary update.**
  - **Who:** the actor. **When:** `created_at`.
  - **The state:** the Code and the Name, as for every customer entry, and `details`, the field names the file changed (possibly empty). `via` is `'import'`.
  - **No values.** SCR-16 reads it as "Restored by import". One entry per restored customer; nothing else is written for that customer.
  - `event` names follow `<object>.<past participle>` (architecture §8). `master.restored` is new and goes in the event registry with its SCR-16 words (row C4-3).
- **One summary entry per run:** event `customer.import.confirmed`, `object_type` `customer-import`, `object_id` the **`previewId`** of the token. That makes it the idempotency record of section 3.6, step 3.1a. It records:
  - the file name (path stripped, control characters removed, at most 100 characters);
  - the counts, **restored included (r5)**, with the previewed and applied totals of fields cleared and numbers removed;
  - **the Codes of the restored customers (r5)**, so a replay can list them (DL-740 (2)). Codes are names, not contact data;
  - per skipped row, the row number, the Code and the reason **codes** (DR-018).
  It holds no value.
- **The download (r5, DL-735): one entry per download.** The event is `customer.list.downloaded`, `object_type` `customer-list`, and `object_id` is a fresh UUID per download (the column is a UUID, NOT NULL). It records **who** (the actor), **when** (`created_at`), the **row count** and the file name. The file name holds only the date and time (3.9). **No customer value, Code or name.** It is written in its own short transaction **before** the file is streamed, so a download that is never audited is never sent. A failure to write the entry is a 503, and no file goes out.
- **Hand edits** on the page write the same `master.edited` shape (BR-097).
- **Not audited:** a preview (it writes nothing), and a failed password at Confirm (the step-up service writes no audit entry, `step-up-service.ts:36`; its log line holds the user ID and the request ID only). The preview's request log line holds counts and reason codes only.
- *(r5: the C option's `customer_change_values` table is not built. DL-735 chose B, so no values are stored and no purge job is needed.)*

### 3.8 What never goes into logs, errors or CI (DL-622 (6) (h), (i); RISK-048)

- **Logs and error reports** get the route, the request ID, the actor ID, the counts and the reason codes. Never a cell value, never a file name in an error, never a PostgreSQL `detail`. **r5: never the Confirm password** (DL-739, 3.6.1), in any log, audit entry, answer or error.
- **Tests** build every workbook **at run time** with ExcelJS from invented customers (Code `EXPUMP`, "Example Pumps Pvt Ltd", and `00000 00000`-style numbers, as the BA's AC-CR04 set uses). **No `.xlsx` fixture is committed under `tests/`.** A CI check in row C4-9 fails the build if an `.xlsx` is added outside `docs/reference/`. That also guards against the real workbook ever being staged (DL-622 (10)).
- The **canary test** (`tests/security/canary-masters.test.ts`) gets canary strings for each new field and for a phone number, and asserts that none appears in any Engineer-reachable page or response, or in the log output of a run that ends in an error.

### 3.9 Download of the current list (r5: **Must**, story S3; DL-735, DL-738, DL-740 (3))

- **Scope.** **Must** (DL-735, Q-43 B). The product-manager records it in the CR-04 scope log (DL-735's pending update). The download of the **skipped rows** (UR-065) stays a Should.
- **Who and what.**
  - `GET /api/v1/customers/export`, **Admin only** (`ADMIN_ONLY` in the route manifest, refused before anything is read).
  - **Active customers only** (`deleted_at IS NULL`, DL-740 (3)), so re-importing any download can never restore a customer that was deleted before it was taken.
  - Every field the import can set or clear, and **all** of each customer's phone numbers (DL-735's note). **Never rates**: the import never changes them.
  - The read is one explicit-select query (customers plus phones) in the repository, never `customers.*`.
- **Layout: the format of record, exactly (DL-738 (a); section 3.3.2).** S.No is numbered from 1 in the list's order: by name, as `listCustomers` sorts (`customer-repository.ts:226` at `4f1be5cd`). The phones are joined with `", "` (BR-098). Pincode and Mobile are string cells.
- **Where it is built.** In the export thread (ADR-017's pool, 2 places), with the writer of 3.3.2 (a), so the request thread never runs ExcelJS. A busy pool answers 503 with `Retry-After`, as an estimate export does.
- **Answer headers.** `Content-Disposition: attachment` with the file name, `Cache-Control: no-store`, and the `.xlsx` content type. The file name is `Customer-Master-<YYYY-MM-DD>-<HHmm>.xlsx` in IST (the date and time only; it never holds a customer value).
- **The round trip is S3's acceptance criterion** (DL-735, DL-738 (d)). The test is in 3.3.2 (d).
- **Formula-like cells are neutralised by plain cells (DL-622 (6) (l) as ruled in DL-624 (4); this answers ux-spec 0.40 item (4) for the "Download list" action).** Every cell is a **string-typed or number-typed value cell, with no formula, hyperlink or rich-text element**. In an `.xlsx`, Excel evaluates a cell only if it holds a formula element, so a string cell beginning with `=`, `+`, `-` or `@` opens as text. No `'` prefix is added: it would change the stored value and break the round trip (BR-098).
  - **Tests:** the file has no `<f>` element; a cell beginning with "=" is a string cell; no hyperlink or rich-text element is present; the file imported back unchanged gives every row "no change".
- **`.xlsx` only.** A CSV download is not covered by DL-624 (4): if one is ever added, it needs the prefix rule and a new ruling.
- **For recovery (DL-624 (7) terms for B, now decided by DL-735):**
  - the file name carries the date and time, so the right copy is re-imported;
  - the import screen offers "Download the current list" **on the preview, before Confirm**. **r5:** the architect recommends offering it on every preview, and making it prominent whenever the preview clears a field, removes a number **or restores a customer**. The ux-expert's mock-up decides how;
  - the result screen says how to undo the import with that copy. It lists the added and restored customers by Code and says they are deleted by hand (DL-740 (4)).
- **Size and audit.** It is small (500 customers: tens of KB), so a buffered response would be fine on both set-ups. It still goes through the streamed `fileResponse` of H1 fix 1. **Every download writes one audit entry with who, when and the row count, never a value** (DL-735; section 3.7).

### 3.10 Code spelling: a case-only change, and every lookup by Code (r5, DL-741)

**The rule (DL-741, Q-48 B; ASSUMPTION-89 confirmed):**
- When a file Code matches a stored Code without regard to letter case, but differs in letter case, the Code **takes the file's spelling**.
- It is an **update**, shown in the update group with the old and the new spelling, and audited as a change of the field Code (3.7).
- On a restored customer it is shown the same way inside "to restore" (3.4).
- **Two rows of one file whose Codes differ only in letter case are both P05** (3.4).
- **Uniqueness stays case-insensitive:** the existing `uq_customers_short_name_lower` index (`prisma/migrations/20261122100000_customer_short_name/migration.sql:57`). No schema change.
- The change runs in the import's lock and transaction (3.6).

**Confirmation (DL-741 (5)): no lookup by Code anywhere in `src` is case-sensitive.** The architect searched every reference to `short_name` and `shortName` in `src`, `scripts` and `deploy` at `origin/master` `4f1be5cd` (`git grep`). **No code finds a customer by its Code.** Every customer is found by its ID.

| What | Evidence at `4f1be5cd` | Effect of a new spelling |
|---|---|---|
| Every SQL reference to `short_name` is a projection in a SELECT list. Each one selects by ID or not at all, never by Code | `customer-repository.ts:176,177,219`; `estimate-repository.ts:272,332,339`; `export-repository.ts:36`; `task-repository.ts:326,336`. The other hits are comments (`customers.ts:17`, `customer-repository.ts:21`) and a constraint name (`master-constraints.ts:31`) | The new spelling is read wherever the Code is shown |
| Prisma queries on customers find by ID only | `customer-repository.ts:183` (`findUnique({ where: { id } })`), `:257` (`where: { id, deletedAt: null }`); `:261` sets the field and does not filter on it | none |
| The one text search finds tasks by **task** code and title. The customer filter is by customer ID | `task-repository.ts:298-299` (`contains`, `mode: 'insensitive'`, on `code` and `title`); `:302` (`customerId`) | none |
| Pages and routes address customers by ID | `/masters/customers/[id]` (`route-manifest.ts:215`); `/api/v1/options/customers` gives ID and name | none |
| The Code's uniqueness ignores letter case | `uq_customers_short_name_lower` on `lower(short_name)`, `migration.sql:57`; a clash is matched by the index name (`master-constraints.ts:31`) | A spelling-only change of a customer's own Code never clashes with itself |
| Change detection keeps letter case **on purpose**. This is a comparison, not a lookup | `detailChangesFrom`, `customers.ts:171` ("acme" to "ACME" is a change) | This is what makes a spelling-only change an update, on the form today and in the import |
| Browser code (`src/components`, `src/lib/*-client.ts`, `src/app`) | No `find`, `filter`, `includes`, `===` match or sort on `shortName`. The task assignment picker chooses a customer by ID and only shows the Code (`assign-fields.tsx:94`) | The new spelling is shown |
| Scripts | `scripts/seed-lighthouse-data.ts:81` inserts invented rows; `scripts/lib/js-budget-records.ts:45-46,91` creates a customer through the API. Neither looks one up by Code | none |

**Stored files and values are unchanged (DL-741 (5), BR-060):**
- **No table stores an Excel file name or a copy of the Code.** `estimate_downloads` holds IDs and a time only (`prisma/schema.prisma`, `model EstimateDownload`). The file name is built at each download, from the stored Code read through the join: `export-repository.ts:36`, then `export-service.ts:179`, then `exportFileName`, `src/lib/export/file-name.ts:45-50`.
- So a file downloaded **after** the import is named with the new spelling. That includes a re-download of an older estimate, because it is a new file. Files already downloaded keep their names. The portal stores none of them.
- **Audit entries keep the spelling they were written with**, because the log is append-only history.
- **Calculation records** hold no Code. A calculation's `master_snapshot` keeps the customer as `{ id, name }` (`calculation-masters.ts:100`). `calculation_rows` keeps the node inputs, with materials and treatments as text. CR-03's snapshot keeps customers by ID and rates only (2.6).
- **The download writes the stored (new) spelling** (3.3.2), so the round trip holds.

**One edge case, carried from section 1.1.** The import matches Codes with JavaScript's `toLowerCase()`, and the index uses PostgreSQL's `lower()`. They agree for ASCII. For a rare non-ASCII Code they can differ. The unique index then refuses at Confirm, the whole transaction rolls back (409 `IMPORT_CONFLICT`), and nothing is written. **Nothing is ever matched wrongly.**

---

## 4. The customer page, the edit API and NFR-002

### 4.1 API changes

- `POST /api/v1/customers` and `PATCH /api/v1/customers/{id}` gain `customerType`, `state`, `pincode`, `country`, `gstin` (nullable strings) and **`phones: string[]`**, the full list as the page holds it.
  - The page adds, edits and removes numbers one at a time, then saves (UR-062). The API takes the list, so one rule (replace), one transaction and one audit entry serve the form and the import.
  - Separate per-phone endpoints were considered and rejected: three more routes, each needing the lock order and the audit, for no user-visible gain.
  - The route schemas stay `strictObject` (the strict-schema test), and the limits come from the shared `lib` module.
  - The legacy `phone` field is **not** accepted in the body any more. The server writes it (the dual write).
  - **r5:** `email` stays one address, a nullable string checked by today's `emailProblem` (DL-736). The page and the API do not restore deleted customers; only the import restores (DL-740).
- **Warnings** (W01 to W04) come back in the answer as `warnings: [{ field, code }]`. They never refuse (BR-089, BR-092).
- **Changing the Code** (BR-095) is the page's confirmation dialog. The API checks the new Code's uniqueness as today (`SHORT_NAME_TAKEN`).
- `GET /api/v1/customers` (the list) keeps today's columns. Its Phone column becomes the joined phone list (UR-058, ASSUMPTION-79). It adds **no** new field (D-CR04-5).
- `GET /masters/customers/[id]` (the page, server-rendered) reads the full record plus the phones, by an explicit select.

### 4.2 The page (ux-expert's mock-up decides the layout)

- **One page, all fields, phones and rates** (UR-060), with edit for every field (UR-061), built from the existing shadcn/ui form and card components. **Empty means empty, not a dash** (AC-CR04-03).
- **Row click on the list** (UR-059, AC-CR04-02): the whole row or card is the link, and Edit and Delete stop propagation. A real `<a href>` on the name cell gives keyboard and screen-reader access. No `onClick` on a `<tr>` without one.
- The page's `<title>` holds no customer name, as today (`page.tsx:10`; FR-089).

### 4.3 NFR-002 and the data classes (DL-622 (5) (b); BR-094)

- **Every new route and the page are `ADMIN_ONLY`**, checked on the server before the ID or the body is read (CR-33 pattern). A Lead has no access either (ASSUMPTION-85).
- `/api/v1/options/customers` **stays ID and name only**. Its schema is strict, so adding a field fails a test.
- Engineer-reachable views that show a customer (the Engineer's own tasks) select **name and short name only**, by explicit `select` (`customer-repository.ts:183`). The new import module and the phones repository go on the blocked list of `engineer-import-rule.test.ts`.
- The cost-confidentiality scan (BR-003, SPEC 14.25) and the canary test are extended to Type, Address, State, Pincode, Country, the phones, E-mail and GSTIN (AC-CR04-16).
- **Rates and contact data on one page** is a §9 (2) review point in its own right (DL-622 (5) (b)).

### 4.4 The import origin line on SCR-27 (r7, consistency check CC4-04)

**Decision: CONFIRMED as the ux-expert recommends (ux-spec 0.45, SCR-27, "How long the import notices stay"), with ONE addition: an index on `audit_log`. NO new column on `customers`.** S1's migration gains one `CREATE INDEX` and nothing else. It stays expand-only (DL-746 (6)): no column, no drop, no rename, no bound, so Q-49 is not touched.

**The origin line** ("Added by an import on …" or "Brought back by an import on …"):
- **Source:** the customer's **latest** audit entry. The page reads one row:
  ```
  SELECT event, after, created_at FROM audit_log
  WHERE object_type = 'customer' AND object_id = $id
  ORDER BY created_at DESC, id DESC LIMIT 1
  ```
- **Shown when** that entry is a `master.created` with `via: 'import'` in its state (section 3.7, new in r7), or a `master.restored` (whose `via` is `'import'`). The date and time are the entry's `created_at`, in IST.
- **Hidden** by any later entry for that customer: a hand edit, a reset, another import's update, or **a Process Master default change applied to that customer**. The default-propagation service writes one `master.edited` per customer whose rate it moves (`default-propagation-service.ts:30,89-91`). That counts as a change of the customer, which matches the UX rule "until the customer is next changed". The ux-expert should know that this case hides the line too (issue I-15).
- **No new column, so no customer-side mark:**
  - A column (`imported_at`, `origin`) would duplicate what the audit entry already holds: who, when and how. It would also need its own rule for clearing on the next change.
  - The audit is append-only and is the record of origin, so it cannot drift from it.
  - The `via` key is an optional key in the entry's state, not a column.
- **Why an index is needed.**
  - `audit_log` has only two indexes: by time, and by actor and time (`20261106090000_audit_log/migration.sql:33,36`). Neither serves "the latest entry of one object".
  - Without an index the read walks the time index backwards until it meets that customer. For a customer changed long ago, that is most of the table, and the table grows with every estimate action.
  - So S1's migration adds `CREATE INDEX "idx_audit_log_object" ON "audit_log" ("object_type", "object_id", "created_at" DESC, "id" DESC)`. The read is then one index probe.
  - The index also serves any later "history of one object" view.
- **Index cost.**
  - Building it takes a SHARE lock on `audit_log`, which blocks inserts (and so audited writes) for the build. On Windows, `update.ps1` stops the services before `prisma migrate deploy` (architecture.md, "Deployment order"), so nothing waits on that lock. On the web host, the audited writes made during the build wait for it.
  - At the size expected at the first CR-04 update, tens of thousands of rows, the build takes seconds. This is an assumption: no count of the live table has been taken.
  - **Checked before the PR is marked ready (DL-746 (3)):** the owner of the shared migrations reads the row count of `audit_log` on each set-up, a count only, with no values. Above about one million rows, the owner and the architect decide how the index is built before the PR is marked ready. One candidate is `CREATE INDEX CONCURRENTLY` in its own migration file. PostgreSQL forbids that statement inside a transaction, so it must then be checked that Prisma 7.10.1's `migrate deploy` runs that file outside one. Nobody applies the draft to a persistent database to find out (DL-746 (4)).
  - Each audit write updates one more index, which is negligible at this write rate.
- **Who reads it.** The customer page is Admin only (4.3). The entry holds only the Code and the Name (DL-742), so the read carries no contact data, and no new confidentiality path opens. The repository selects the three columns above explicitly. The engineer-import rule already blocks the customer repository.

**The default-rates sentence** ("Every rate is at the current default, …"):
- It comes from the rates the page already loads. It shows while no rate differs from its default, the same test as the list's "All default" badge (`listCustomers`, `differ` = 0, `customer-repository.ts:219-226`).
- It needs no audit read and no column.
- It also shows for a hand-added customer with only default rates, as the UX intends.

**Where it is built.**
- The `via: 'import'` key is written by the confirm (C4-7, story 14.03).
- The latest-entry read and the line belong to the page (C4-4, story 14.01). They are unit-tested there on invented audit rows that carry `via: 'import'`. The end-to-end check after a real import is 14.03 AC-10, because only an import writes such an entry.
- The index goes in S1's migration (C4-1, story 14.01), so there is still **one CR-04 migration**.
- Tests: a hand add shows no line; an import add shows "Added …"; a restore shows "Brought back …"; a later hand edit, reset, import update or default propagation hides it. The migration test asserts that the index exists with its exact columns. No `EXPLAIN` assertion: on a small test table the planner may rightly choose a sequential scan, so such a test would fail by chance.
- **Size: +0.25 day**, in row C4-4 (the read, the line and their tests; section 6.1). The `via` key in C4-7 and the index line in C4-1 cost nothing measurable.
- **The ux-expert's lifetime rule is adopted as written.** If the delivery lead prefers another lifetime, only the rule in this section changes. A fixed number of days would still need no column, because the entry's `created_at` gives the age.

---

## 5. Test-first notes (all with invented data)

| Level | What |
|---|---|
| **Unit** (`vitest`) | The phone split (separators, order, duplicates, number cells, >10 entries, >30 characters). Cell reading for every ExcelJS value kind in section 3.3 (hyperlink, rich text, formula with and without a result, date, boolean, error). The header check (missing, extra, renamed, empty heading with data, any order, other sheets). Each of P01 to P10 and W01 to W04, and a row with several reasons. Matching (letter case, deleted, duplicate in file). The diff (change, clear, phones removed, no change). The token (sign, verify, expiry, wrong actor, tamper). The audit shapes, old `contact` entries still rendering. The zip-directory pre-check |
| **Integration** (real PostgreSQL in CI) | The migration on an invented database: columns, CHECKs, grants (`accucut_app` has no TRUNCATE on phones and no DELETE on customers), the split copy equal to the TypeScript split, `phone` untouched; the rollback SQL with the `_prisma_migrations` step; **the previous image's queries still run on the new schema**. Confirm: one transaction, with a **failure injected after each statement** leaving every customer, phone, rate and audit row identical (AC-CR04-15). P11 against a hand edit and against a delete made between preview and confirm. **Idempotency:** two concurrent confirms of one preview write once, and the second answers the first result with `replayed: true`; a confirm repeated after a commit (a lost answer) writes nothing and reports no P11. **Counts:** acknowledged counts that differ from the token are refused; a simulated writer that skips the `updated_at` bump makes the counts check refuse the confirm. Lock order against a parallel Process Master add (no deadlock). 2,000 invented rows inside the 30 s budget, also through PgBouncer in transaction mode. A forced unique violation leaves no value in the log or the answer. Rates of adds equal the defaults, and rates of updates are unchanged (AC-CR04-14). A customer not in the file is unchanged (AC-CR04-09). Importing the same file twice gives all "no change" (AC-CR04-11) |
| **Security** | Role matrix and manifest for the new routes (Lead and Engineer 403, signed-out 401, before the body is read). Canary values for every new field on every Engineer-reachable route. The engineer-import rule. Strict schemas. No `.xlsx` under `tests/`. The thread ends on an over-limit "zip bomb" built at test time, while the portal stays up. **DL-645 reader condition (3.3.1):** a static import rule that no `src` file imports `unzipper` or uses exceljs's `stream.xlsx.WorkbookReader`; a test that an archive built at test time with a `../` entry name and a sibling-prefix entry name (invented names) is read or refused without any file being written outside memory; Stage 7 green on the PR's own run; `npm ls unzipper` showing 0.12.4 or later on every path in the PR body |
| **E2E** (Playwright, mobile, tablet and desktop widths, in CI) | Row click and keyboard open (AC-CR04-02). Page view and edit with add, edit and remove a phone (AC-CR04-03, -04). Code-change confirmation. Import: upload, preview counts with cleared and phone-removal markers, problem rows and warnings, Cancel writes nothing, Confirm, result (AC-CR04-05 to -07, -10, -17). Expired-preview message. Step-up at Confirm (r5: always, DL-739; see the r5 E2E row) |
| **Both set-ups** | The web-host package CI job (`hosting-h1-dual-target.md:107`) runs one import of a generated 2,000-row file through the 1 MB cap, the thread bundle, and the streamed preview. The Windows regression runs as on every PR |
| **r5 additions** (DL-735 to DL-741) | **Unit:**<br>- number cells read from the underlying value, `#,##0` without commas, no `.0` or exponent, negative or fractional Pincode or Mobile is P10, text with leading zeros kept;<br>- a file with no styling, and one with shuffled columns, read the same as the styled original;<br>- P09 for a cell with two addresses (comma, semicolon, space, line break), with the `several` detail;<br>- P05 for "expump" and "EXPUMP" in one file, both rows;<br>- a spelling-only Code change is an update, also inside "to restore";<br>- the restore diff;<br>- the leading-part reader: a preamble, a filename on the password part, the password not first, a part over 8 KiB and bytes that are not UTF-8 are each 400 with no attempt counted.<br>**Integration:**<br>- **wrong password: the stream is cancelled, the token is never verified, the thread runner is never called, nothing is written, and the shared `stepup` count rises by one.** After five failures, every step-up action is blocked, the formula edit included;<br>- right password: the parser-agreement check, then the normal flow;<br>- **restore:** `deleted_at` cleared and fields updated under the lock in one transaction, with an injected failure after the restore statement leaving everything identical; rates unchanged; a name clash with an active or a deleted customer is P06; P11 when the customer changed after the preview; the restore count check;<br>- a case-only Code change passes the unique index, and the customer's estimates and later file names follow it;<br>- `master.restored` and `customer.list.downloaded` entries hold no value. |
| **r5 security** | - a canary password, wrong and right, appears in no log line, answer, audit row or error;<br>- the download route is in the role matrix (Lead and Engineer 403, signed out 401), is `no-store`, and holds only active customers (a deleted invented customer's canary is absent). |
| **r5 E2E (three widths, in CI)** | - the password step at Confirm, with a wrong password giving the shared sentence while the preview stays;<br>- the "to restore" group and the restored list in the result;<br>- the Code spelling change shown in the preview;<br>- "Download the current list" on the list page and on the preview. |
| **r5 round trip** (S3's AC) | Section 3.3.2 (d): import, download, read back the format with ExcelJS, re-import with zero changes, and a re-import after a hand delete shows "to restore" |
| **First real import (TR-012)** | Done by the Admin on the live set-up, never in CI. The rehearsal uses a **generated** 186-row file shaped like the profile's counts (88 Mobile, 55 Email, 125 GSTIN filled; 45 digit-only Countries; 3 short GSTINs; one two-number Mobile cell), built by a test helper from invented values |
| **r7 additions** (CC4-04, CC4-11) | **Unit:** the nine `details` values map to the nine SCR-16 words (3.7); a `master.created` without `via` and one with `via: 'import'` both parse under the strict schema.<br>**Integration:** the migration creates `idx_audit_log_object` with its exact columns; the latest-entry read returns the import add, the restore, or a later entry (hand edit, reset, import update, default propagation) on invented rows (4.4).<br>**E2E (three widths):** `/masters/customers/new` opens the Add page (not a 404 from `[id]`); the pencil opens the page in the edit state; the origin line shows after an import add and goes after a hand edit (14.03 AC-10). |

### 5.1 NFR-037 timing: how the 10 s and 5 s are measured (r7, consistency check CC4-08)

**Confirmed: 10 s and 5 s can be met by this design, and they can be measured once the clock is defined.** They are well inside the budgets: parsing is under 1 s, the confirm is set-based, the transaction budget is 30 s and the route's limit is 60 s (3.2). The PRD's wording leaves three things open, so these corrections are proposed to the product-manager (I-16). None of them changes the figures.
1. **What the clock measures: the server's own work.** It is the route's time from its start to the last byte of the answer (the preview's streamed answer, or the confirm's result), **minus the time spent waiting for request bytes**. The body readers (`readBodyWithin`, and the leading-part reader of 3.6.1) add up that waiting time.
   - So it excludes the upload over the Admin's own line. A 1 MB file on a slow connection can take longer than 5 s to send, and the portal cannot control that.
   - It includes the password check at Confirm (DL-739), which takes a fraction of a second.
   - A slow reader of the streamed preview can hold the last byte back. The measure of record is therefore taken with the browser on the same network as the server (point 2).
   - The route logs one timing line per request: the route, the row count and the milliseconds. No value and no file name, to follow NFR-041.
2. **Where it is measured of record: the Windows target, at the generated rehearsal (row C4-12).** A 2,000-row and a 186-row generated file are each previewed and confirmed three times. The figure is the **slowest of the three**, and each must be within 10 s and 5 s. That gives both figures on the real hardware and the real database.
3. **What CI does: records, does not gate on 10 s.** The integration test (2,000 rows, also through PgBouncer) and the web-host package job log the same timing line. They **fail only above the 30 s transaction budget**.
   - Shared CI runners vary too much for a 10 s assertion. It would fail by chance, and a test that is re-run until it passes proves nothing.
   - The package job runs against CI's PostgreSQL, not the web host's database. So it cannot measure the pooled network path anyway.
   - **The web host's own figure** is measured by the web-host import smoke (C4-12), with the same "slowest of three" rule. It runs on an H1 database that holds no customer data, never the live one, and uses the generated 2,000-row file of invented data. Until H1 has such a database, NFR-037 is verified on the Windows target only.

**Size: 0.** The timing line, the three runs and the "slowest of three" check are inside C4-7 and C4-12.

---

## 6. Sizing

### 6.1 Rows (8 h per developer-day; test-first; the tests are inside each row)

r5 adds row C4-13 (S3, the download, now Must) and spreads the DL-738 to DL-741 work over the rows it touches. The "r5 change" column gives each row's change from r4. **r7 changes two rows, marked "r7"; the table after the total gives the r7 deltas.**

| Row | Scope | Critical §9 (2) | Days (range) | r5 change |
|---|---|---|---|---|
| C4-1 Migration and model | Section 2: columns (**unbounded `TEXT`, no length CHECK**, Q-49), `customer_phones`, grants, split copy, Prisma model, rollback note, resync script, migration tests | **Yes** (live table after G8) | 1.0 – 1.5 | 0 (the withdrawn CHECKs only simplify it) |
| C4-2 Shared rules (`lib`) | Limits and messages for the new fields, W01 to W04, the phone split, the canonical forms, the extended `detailChangesFrom` with phones and removals, the problem/warning table; **P09's `several` detail (DL-736)**; the heading table of 3.3 | No (pure; exercised by C4-3 and C4-6) | 1.0 – 1.5 | 0 |
| C4-3 Customer service, repository and API | Add and edit with the new fields and `phones[]`, the dual write, the `updated_at` bump, the audit shape (`details`, the Code named) and SCR-16 words, the list's Phone column, explicit selects, strict schemas; **the restore statement and `master.restored` with its SCR-16 words (DL-740)** | **Yes** (NFR-002, data integrity) | 1.5 – 2.25 | +0.25 (restore) |
| C4-4 Customer page and **Add page** (r7, CC4-11; was "Add dialog") | `/masters/customers/new` and `[id]?edit=1` (3.1); **r7: the SCR-27 origin line from the latest audit entry and the default-rates sentence (4.4)**; all fields, the phone list editor, non-blocking warnings, the Code-change confirmation, row and card click with keyboard; shadcn/ui; E2E at three widths | **Yes** (Rates and contact data on one page) | **r7: 1.75 – 2.75** (r5: 1.5 – 2.5) | 0; **r7 +0.25** |
| C4-5 Workbook reader | The ExcelJS read boundary in the thread, the zip-directory pre-check, the header check against the exact headings, cell reading, row and size limits, multipart cap at 1 MB; the DL-645 reader condition (3.3.1); **DL-738 (b) and (c): never refused for styling, number cells by underlying value, a record-shaped invented generator for tests (3.3.2)** | **Yes** (input that can corrupt data) | 1.75 – 2.25 | +0.25 (DL-738) |
| C4-6 Preview | Matching, P01 to P10 (P07 retired), W01 to W04, the diff with clears and phone removals, totals, the token, the streamed answer, the route; **the "to restore" group with Code and Name, the restore diff and count in the token (DL-740); case-only duplicates P05 and spelling changes in both groups (DL-741)** | **Yes** | 1.75 – 2.75 | +0.25 (restore) |
| C4-7 Confirm | **The password first: the leading-part reader, `verifyStepUp` on the shared key, the parser-agreement check (3.6.1, DL-739)**; token and file checks, the acknowledged-counts check, the re-plan, the lock order, idempotency per preview, P11, the counts check (restores included), set-based writes **with the restore statement and its row-count check (DL-740)**, `recordMany` and the summary entry, the per-call transaction budget, error mapping without `detail`; the injected-failure, double-submit, wrong-password and 2,000-row tests | **Yes** (the bulk write) | 2.5 – 3.75 | +0.5 (password first), +0.25 – 0.5 (restore) |
| C4-8 Import screen | Upload, preview (counts, per-row changes, cleared and removed markers, problems, warnings, **"to restore" group**), the UXQ-2 A tick box, **the password at Confirm with the shared step-up sentences**, Confirm disabled while in flight, Cancel, result (applied beside previewed totals, **restored listed by Code**, replayed result), expiry; E2E at three widths | No (reviewed with C4-6 and C4-7) | 1.5 – 3.0 | +0 – 0.25 (restore), +0 – 0.25 (password) |
| C4-9 Security and confidentiality tests | Manifest and role matrix, canaries for every new field, the engineer-import rule, the no-`.xlsx` CI check, the log-redaction test; the CR-03 snapshot cross-test if CR-03 is already on `master` (DL-624 (6) (b)); **the password canary; the download route in the role matrix; active-only canary (r5)** | Part of the critical set | 1.0 – 1.25 | +0.25 |
| C4-10 Combined security-and-quality review (§9 (2)) | One reviewer pass over C4-1, C4-3 to C4-7, C4-9 **and C4-13** (data loss, the transaction, lock order, NFR-002, personal data, the token, **the password-first reader, the restore, the bulk download of contact data**), then fixes of any Blocker or Critical finding and the re-review. **r7, DL-747:** the full review may run on the finished drafts before G8 (1.25 – 1.75); **the delta review at merge is mandatory** (0.25 – 0.5, after G8), and it becomes a full re-review of the affected parts under DL-747 (6) | — | **r7: 1.5 – 2.25** (r5: 1.25 – 1.75) | +0.25; **r7 +0.25 – 0.5** |
| C4-11 Documentation | ADR-023 (the DL-645 reader condition word for word, 3.3.1; **the password-first order, 3.6.1**); architecture 5.1, 6, 8 and 10; the ADR-012 line ("two ExcelJS boundaries: write and read"); the data-move manifest line; the release note (backup before the first import on each set-up, "a blank cell clears", "Mobile replaces all numbers", **"a deleted customer's Code restores it", "keep the downloaded copy", the leading-zero line**, TR-015); the rollback runbook | — | 0.5 – 1.0 | +0 – 0.25 |
| C4-12 Both-set-up verification | The web-host package job's import smoke **and a download smoke**; the generated 186-row rehearsal (TR-012); the Windows install check | — | 0.5 – 1.0 | 0 |
| **C4-13 Download of the current list (S3, Must, DL-735)** | Section 3.9 and 3.3.2 (a): `CUSTOMER_SHEET_FORMAT`, the exact-format writer in the export thread, the Admin-only route, active customers only, all phones, string cells for Pincode and Mobile, the audit entry before streaming, the dated file name; the "Download the current list" control on the list page and on the preview, and the undo text on the result; **the round-trip test with the ExcelJS read-back of every format point (3.3.2 (d))**; E2E at three widths | **Yes** (r5: the recovery path for data loss, and a bulk export of personal data) | 1.75 – 2.5 | new (r4 sized it as option B, +1.5 – 2.25; exact format +0.25) |
| **Total (Must scope)** | | | **r7: 18.0 – 27.75, likely about 21.75** (r5 and r6: 17.5 – 27.0, likely 21.25) | r5: +3.75 – 5.5; r7: +0.5 – 0.75 |

**How the total moved from r4 (13.75 to 21.5, likely 16.75).**

| Decision | Delta (days) |
|---|---|
| DL-735: S3, the download, to Must (C4-13, with DL-738's exact output) | +1.75 – 2.5 |
| DL-740: restore by import | +0.75 – 1.25 (r4's estimate was 0.75 to 1.0; DL-740's separate audit event and the restored list add up to 0.25) |
| DL-739: the password, verified first | +0.5 – 0.75 (r4's flat 0.5, plus up to 0.25 for the leading-part reader and the parser-agreement check) |
| DL-738: the reader rules and the record-shaped test generator | +0.25 |
| More security tests and a wider review (C4-9, C4-10) | +0.5 |
| The release note's new lines (C4-11) | +0 – 0.25 |
| DL-736 (one e-mail), DL-741 (spelling), Q-49 (unbounded columns) | 0 |
| **Total** | **+3.75 – 5.5** |

**Likely figure (r5 and r6): about 21.25 days**, the same point in the range as r4's 16.75.

**How the total moved in r7 (from 17.5 to 27.0, likely 21.25).**

| Item | Delta (days) |
|---|---|
| CC4-04: the SCR-27 origin line, from the latest audit entry, and its index (4.4; C4-4) | +0.25 |
| DL-747 (8): the mandatory delta review at merge (C4-10) | +0.25 – 0.5 |
| CC4-11: Add as a page, not a dialog (C4-4) | 0 |
| SCR-16 field names, CC4-07 (documents stay in C4-11), CC4-08 (NFR-037 measurement, 5.1), DL-746 (migration order) | 0 |
| **Total** | **+0.5 – 0.75** |

**Likely figure (r7): about 21.75 days.**

**Critical path:** the UX confirmation (DL-737), then C4-1 → C4-2 → C4-5 → C4-6 → C4-7 → C4-10, about **9.5 to 14.0 days** (r7; r5: 9.25 to 13.5). A second developer takes C4-3, C4-4, C4-8, C4-9 and C4-13 in parallel (7.5 to 11.75 days), then C4-11. C4-12 follows the review. So **two developers need about 10.25 to 15.0 working days end to end, likely about 12.25, counted from the delivery lead's UX confirmation** (r5: 10 to 14.5, likely 12).
- **DL-747 lets the full review (1.25 to 1.75 days) run on the finished drafts before G8**, when a slot under the cap of 3 agents allows and no G8 item needs it.
- Only the delta review (0.25 to 0.5) then stays after G8. This moves effort earlier. It does not change the total. C4-8 and C4-13's preview control work from the preview's answer schema, agreed in C4-6's first commit. Under DL-734 (2), two developer lanes plus the rehearsal lane is the cap of 3 agents.

**Suggested story split for the scrum-master** (each critical one gets the §9 (2) review before merge):

| Story | Rows | Critical | Order |
|---|---|---|---|
| S1 "Customer record and page" | C4-1 to C4-4, with its share of C4-9 | Yes | First |
| S2 "Customer import" | C4-5 to C4-8, with its share of C4-9 | Yes | Second |
| **S3 "Download of the current list" (r5: Must, DL-735)** | **C4-13**, with its share of C4-9 | **Yes (r5)** | **Third. Its branch is stacked on S2's**, because the round-trip AC needs the import, and the preview's "Download the current list" control needs the preview |

**S2 and S3 merge back to back, after one combined review pass, with no release cut between them.** An import without its recovery route (DL-735) is never released. The review of S1 can be the same pass if it is ready together. Otherwise there are two passes, adding about 0.5 day. Nothing merges before G8 (DL-734 (1)).

**r7: the stories as the product-owner cut them** (EPIC-14, `a6c1083a`): S1 is STORY-14.01. S2 is split into **14.02 (S2a, read and preview: C4-5, C4-6, the preview half of C4-8)** and **14.03 (S2b, password, confirm and result: C4-7, the confirm half of C4-8)**. S3 is 14.04. C4-11 and C4-12 are 14.05. The split does not change the size. **14.02, 14.03 and 14.04 are reviewed in one pass (DL-747 (2)) and merge back to back.**

**r7, DL-747: when the review runs.**
- (2) The full review starts only on a **finished** draft: every AC built, the Dev Record in the PR description, and CI fully green on the draft head. It records the commit it read and its `master` base.
- (3) It counts in the cap of 3 agents and yields to every G8 item.
- (4) Blocker and Critical findings are fixed before merge. A Major is fixed, or accepted by master with a `tech-debt` issue.
- (5) **A delta review at merge is mandatory**, after the rebase and the migration's re-stamp (2.6, DL-746 (3)). It reads:
  - the commits after the reviewed one;
  - the range-diff of the rebase;
  - the re-stamped migration. A name change only is a delta; any change to its content is reviewed in full;
  - what changed on `master` in the code CR-04 calls on its critical paths. In this note that means: `step-up-service.ts` and the shared throttle (3.6.1), the role checks and `route-manifest.ts` (3.1), the audit writer and `audit-events.ts` (3.7), the customer repository (3.10), the Excel reader and writer and the thread runner (3.3), `upload.ts` (3.2), and CR-03's snapshot builder if it merged first (2.6 (c)).
- (6) It becomes a **full re-review** of the affected parts if the delta touches, in substance, any of these:
  - the step-up-first order (3.6.1);
  - the lock and the single transaction (3.6);
  - what the import can clear, overwrite or restore (3.4, 3.6);
  - the download's Admin-only and active-only rules (3.9);
  - what the audit keeps (3.7, including r7's `via`);
  - the migration's content (2.2, including r7's index).

  It also becomes a full re-review if the delta is larger than about a third of the reviewed diff.

### 6.2 §9 (2) flag

CR-04 is a §9 (2) critical area (DL-622 (5)). **C4-1, C4-3, C4-4, C4-5, C4-6, C4-7 and C4-13 are critical** (r5 adds C4-13). The combined security-and-quality review (C4-10) runs before the merge of each critical story, and Blocker and Critical findings are fixed before merge. **r7, DL-747:** the full review may run on the finished drafts before G8. **The delta review at merge is still mandatory** (6.1), so the head that merges is the head that was reviewed. r7 adds nothing to the critical set: the origin line sits in C4-4, and the index in C4-1, which are already critical. The full CI gate applies as for every PR: lint, type-check, unit, E2E at three widths, the secret scan and the cost-confidentiality scan.

### 6.3 Optional scope and how each question changed the size (r5: all answered)

| Item | Answer | Delta (developer-days) | Where |
|---|---|---|---|
| **Q-43 / DL-624 (7)**, recovery and audit content (CR04-ARCH-1 joined) | **B, "Download first" (DL-735)** | **+1.75 – 2.5** (C4-13; r4 estimated B at +1.5 – 2.25, plus 0.25 for the exact format) | In the total |
| **Q-44**, e-mail addresses | **A, one address (DL-736)** | 0 | In the total |
| Q-45, name-conflict wording | open; A assumed (names the other Code) | 0 (C would be +0.25) | Wording only, not data (DL-736) |
| **Q-46**, deleted Code | **B, "Bring it back" (DL-740)** | **+0.75 – 1.25** | In the total |
| **Q-47**, password at Confirm | **B (DL-739), verified first** | **+0.5 – 0.75** | In the total |
| **Q-48**, Code spelling | **B, the file's spelling (DL-741)** | 0 | In the total |
| **Q-49**, field lengths | **Out (DL-736):** no column is bounded in the database (2.1) | 0 | Comes back before merge only if a developer bounds a column |
| Q-50, label | open; A assumed ("Short name" on screens) | 0 (B would be +1.0 – 1.5) | Label only, not data (DL-736) |
| DL-738, exact format | as ruled | Inside C4-5 and C4-13 (+0.25 each over r4's basis) | In the total |
| UXQ-2, tick box before Import | **A, answered by DL-743** (UXQ-3 A, "Keep it") | 0 | In the total |
| r6: DL-744, the format facts of OQ-CR04-ARCH-2 | as recorded | 0 (the format constant and the test values only) | In the total |
| r7: CC4-04, the SCR-27 origin line | the ux-expert's recommendation confirmed, plus an index (4.4) | +0.25 | In the total |
| r7: DL-747, the delta review at merge | as ruled | +0.25 – 0.5 | In the total |
| r7: CC4-11, Add as a page | as drawn (UXA-3) | 0 | In the total |
| UR-065 / FR-136, download of the skipped rows with a reason column (Should) | **r7: not built now (DL-748)**, story 14.06 left for later | (+0.5 – 0.75 if ever built) | **Not in the total** |
| A separate "Download empty template" control | not asked | +0.25 | **Optional, not in the total** (3.3.2: the download is the template) |

**No open question changes the size.** r7: after DL-748, the only optional row left is the separate empty template, +0.25 day.

---

## 7. Risks and questions

### 7.1 Architecture risks (each one becomes a GitHub `architecture` issue)

| ID | Risk | Mitigation | Links |
|---|---|---|---|
| R-C4-1 | **A wrong file empties fields for many customers** ("Blank clears", "Excel replaces all phones") | A whole-file header check (a missing or duplicated required heading, or an unheaded column with data, refuses the file; DL-624 (1)); clears and phone removals shown per row with totals; one transaction; P11 re-check; backup before the first import (release note); **r5: the recovery path is decided, the download first (DL-735), with the round-trip test as S3's AC, and the password at Confirm (DL-739)** | RISK-047; DL-622 (6) (b) to (g); DL-624 (1), (7); DL-735; DL-739 |
| R-C4-2 | **A partial confirm** | One transaction, set-based; an injected failure after each statement must leave the data identical; error mapping | RISK-047; AC-CR04-15 |
| R-C4-3 | **A zip bomb or a huge file takes down the single Windows process** | 1 MB cap while reading; the zip-directory pre-check; parsing in a heap-limited thread with a timeout | NFR-005 |
| R-C4-4 | **Contact data in a log, an error or CI** (a PostgreSQL `detail` quotes key values) | Fixed error codes; `detail` dropped; canary test on the log output; no committed `.xlsx`; workbooks generated in tests | RISK-048; DL-622 (6) (i) |
| R-C4-5 | **Vercel limits**: the 4.5 MB request and response caps; the function's duration | 1 MB upload; streamed preview; `maxDuration` 60; the web-host package CI smoke | ADR-021; h1-day1-readiness.md:40-41 |
| R-C4-6 | **CR-03's immutable snapshot picks up CR-04's personal data** if its builder selects `customers.*` | Binding on both CRs (DL-624 (6)): an explicit column list in CR-03's builder, and the cross-test added by whichever CR merges second, reviewed in its §9 (2) review | RISK-042; RISK-048; CR-03 R-C3-7; DL-624 (6) |
| R-C4-7 | **Rollback and roll-forward drift of phones**: edits made through the previous image only reach `customers.phone` | The dual write; the idempotent resync script in the runbook; the drop of `phone` deferred to a later release (TD-CR04-1) | DL-622 (6) (a) |
| R-C4-8 | **Migration order with CR-03 and H1**; a rehearsal of record taken too early | Timestamp after `master`'s head at merge; one migration PR open at a time; rehearsal of record after the last of the three. **r7, DL-746:** "open" means ready for review, so drafts do not count; the one owner decides which is marked ready next; re-stamped before ready and again before merge; a draft migration is never applied to a persistent database; the reading holds only while the migration is expand-only (2.6) | RISK-042; DL-622 (7); DL-746 |
| R-C4-9 | **Lock hold time:** the import holds the Process Master table lock for the confirm (seconds), blocking hand edits of customers and Process Master changes meanwhile | Set-based writes keep it short; measured at 2,000 rows; imports are rare and Admin-only | PRF-01 |
| R-C4-10 | **Imported customers start at default rates** (BR-093, TR-016): quotations use defaults until the Admin sets real rates | A business risk the BA raised. The list shows "All default". No architecture change | TR-016 |
| **R-C4-11 (r5)** | **The password-first reader and the platform's multipart parser read one body differently.** For example, the first-part reader accepts a password part that the platform parser sees as something else, so the checked password is not the one the body carries | The leading part must start the body, with no preamble and no filename, within 8 KiB. After a pass, the platform parser must agree: exactly three entries in order, the password equal to the verified one, or 400 and nothing written (3.6.1). Unit tests use crafted bodies. Part of the C4-10 review | DL-739 |
| **R-C4-12 (r5)** | **Restore by import brings back a customer someone deleted on purpose.** This was chosen knowingly against the recommendation (DL-740). An old download re-imported restores every customer deleted since it was taken | The separate "to restore" group with Code and Name before Confirm; the password; one `master.restored` entry each; the result lists them by Code; the download holds active customers only, so a fresh download never restores anything; the help text says restored customers are deleted by hand | DL-740 (1) to (4) |
| **R-C4-13 (r5)** | **The exact format misses a point the format of record does not state** (border style, wrap, row heights, colour form, the meaning of the widths), so the download differs from the delivery lead's file, and the build no longer matches the confirmed design | **r6: mitigated.** OQ-CR04-ARCH-2 is answered by DL-744: borders, wrap, row heights, the data font colour, and widths to full precision. All of them are in the format constant and are asserted by the ExcelJS read-back test. `bestFit` is the only attribute left out, by master's ruling, because it has no visible effect. The remaining exposure is a writer bug, which the read-back test catches | DL-738; DL-744; build-must-match-design rule |
| **R-C4-14 (r5)** | **No length bound in the database** (Q-49 kept out): a path that bypassed the application could store an over-long value | The application is the only write path: strict schemas, the shared `lib` limits on the form, API and import, and the 1 MB body cap. A developer who bounds a column flags it, and Q-49 goes to the delivery lead before merge | DL-736 |

**Technical debt:** **TD-CR04-1**, the contract step: drop `customers.phone` and the dual write in the release after CR-04 has run on both set-ups (a GitHub `tech-debt` issue). **r5: no new technical debt.** The leading-part reader is a small, bounded, tested function, not a stopgap. P07 is retired, not left dangling: the catalogue owner marks it retired.

### 7.2 Question for the delivery lead: asked as DL-624 (7). **r5: ANSWERED and CLOSED**

**r5: CR04-ARCH-1 is CLOSED** (DL-735). The delivery lead chose **B, "Download first (Recommended)"**, at 2026-12-12T04:57:27Z. The design is section 3.9 (now Must, story S3) with section 3.3.2's exact format, and the recovery text in 3.6. No undo function and no stored old values are built, so options C and D's design notes below are kept as history only. ASSUMPTION-92 is settled: the audit holds field names, no values (3.7).

The record of the question, as asked:

Master merged the architect's CR04-ARCH-1 and Q-43 / DL-622 (13) into **one question**, because both meet the same need and their costs overlap. The orchestrator sends it in place of both. If DL-622 (13) has already been answered, that answer stands, and only the recovery part is asked. The question, as master worded it:

> **CR-04: if an import goes wrong (a blank cell clears a field, and Excel replaces all phone numbers), how do you get the old details back, and what does the audit record keep?**
> - **A: backup only.** The audit records which fields changed, not their values. A wrong import is undone by restoring the whole portal from the backup taken before it, so anything entered since is lost. No extra work.
> - **B (recommended): download first.** Before Confirm, the import screen offers "Download the current list". If the import was wrong, the Admin imports that copy, and the updated customers' details and phone numbers return to what they were. Customers that the wrong file added stay, and the Admin deletes them by hand. The audit records which fields changed, not their values. About 1.5 to 2.25 extra developer-days, and you also get a download you can use as a template.
> - **C: B, plus old and new values in the audit.** Each change keeps the old and new values for 90 days, readable only by the Admin, so a single lost value can be read back. About 4 to 5.75 extra developer-days. The portal then holds a second copy of contact details for 90 days.
> - **D: automatic undo.** The portal copies every affected customer's details before each import, with an "Undo import" button. About 3 to 4 extra developer-days, and it keeps a copy of contact details in the portal.

**The architect's recommendation is B, as master's now is.** It is the smallest addition that makes "a blank cell clears" and "Excel replaces all phones" recoverable without a full restore. It adds no store of personal data, no purge job on two set-ups and no new table in the data move, and the download is useful anyway as a template. What B lacks is reading back one value lost in a hand edit. A hand edit changes one customer, in front of the Admin, so that gap is small.

**Design effect of each answer:**
- **A:** sections 3.6 and 3.7 as written; no download.
- **B:** section 3.9 plus DL-624 (7)'s terms (a) to (c).
- **C:** B plus a `customer_change_values` table (r4's section 3.7; not built, r5).
- **D:** a server-side "before" copy table, purge and an undo action. This is the option the design otherwise avoids (section 3.5, option C).

**r5: no question goes to the delivery lead from this note.** Q-43, Q-44, Q-46, Q-47 and Q-48 are answered (DL-735, DL-736, DL-739, DL-740, DL-741). Q-49 stays out while no column is bounded. Q-45 and Q-50 are wording and labels.

**OQ-CR04-ARCH-2 (r5), for the orchestrator, not the delivery lead.** Four format facts that DL-738 does not record (3.3.2 (a)):
1. the border style and colour;
2. wrap text and data row heights;
3. whether "black" is a set colour or the automatic one;
4. whether the widths are the stored `<col width>` values.

These are facts about the format of the delivery lead's workbook. The main session can read them with its format-only script, printing no cell values, as it did for DL-738. **No agent opens the workbook.** Needed by: before C4-13 starts, which is after the UX confirmation (DL-737). Until then, the working assumption in 3.3.2 applies.

**r6: OQ-CR04-ARCH-2 is CLOSED (DL-744).** The answers:
1. Thin borders, automatic colour, four sides, on every header and data cell.
2. Wrap off. Every row is 24.9 high with a custom height, the header included.
3. The data font is explicit `FF000000`.
4. The widths are the stored values, to full precision.

Section 3.3.2 holds them. **No size change.**

### 7.3 Issues for other roles

| ID | For | Issue | Status |
|---|---|---|---|
| I-1 | business-analyst (Q-49, ASSUMPTION-87) | The 5 MB file limit does not fit the H1 web host (Vercel's 4.5 MB request cap). **1 MB on both set-ups** | **Closed, DL-624 (5): accepted.** The BA updates ASSUMPTION-87 and takes the file size out of Q-49. The refusal message gives the limit and says to split the file (3.2) |
| I-2 | master, business-analyst | BR-091 against DL-622 (6) (b) on extra columns and the "Customer Short Name" synonym | **Closed, DL-624 (1): BR-091 adopted, with two additions** (a duplicated heading, or an unheaded column holding data, refuses the file); DL-622 (6) (b) amended. The `lib` table is in 3.3. The BA adds (a) and (b) to BR-091 and AC-CR04-17 |
| I-3 | master | A legacy two-number phone value: one entry or two | **Closed, DL-624 (3): two entries.** The SQL-versus-TypeScript split test is mandatory; over-limit legacy values are copied as they are and never cut silently (2.3, 2.4) |
| I-4 | master, business-analyst | Term (n) against W04 | **Closed, DL-624 (2): W04 stays a warning.** Term (n) means P08 and P10 only; never a partial save; each W04 is shown with row, Code and column; a release-note line (3.4) |
| I-5 | CR-03 developer / scrum-master | CR-03's snapshot builder and CR-04's personal data | **Ruled binding, DL-624 (6):** an explicit column list in CR-03's builder; the cross-test added by whichever CR merges second (2.6, C4-9). **Open for the scrum-master:** add (a) and (b) to the CR-03 snapshot story's acceptance criteria |
| I-6 | business-analyst | BR-082's "the file is not read again": under the stateless design the same bytes, proven by SHA-256, are read again at Confirm. Suggested wording: "Confirm uses the same file, proven unchanged; nothing is stored between the steps" | Open |
| I-7 | master | DL-622 (6) (l) in a download: string cells rather than a `'` prefix | **Closed, DL-624 (4): confirmed with conditions.** Only string-typed or number-typed value cells, no formula, hyperlink or rich-text element; `.xlsx` only; a CSV download would need a new ruling (3.9) |
| I-8 | product-manager | Size for the PRD and release-plan re-plan. **r5: 17.5 to 27.0 days, likely 21.25** (r4: 13.75 to 21.5, likely 16.75). It includes S3 as Must (DL-735) and every answered question (section 6.3). Two developers need about **10 to 14.5 working days, likely 12, from the UX confirmation** (DL-737). The optional extras add at most 1.0 day: the skipped-rows download and a separate empty template. CR-04 competes with H1, CR-03 and the first update for lanes (RISK-046), within DL-734 (2)'s cap of 3 agents | **Closed (r7):** the product-manager used the r5 figures in PRD v0.76 and release plan v0.71 (`b4271a98`), and master restated RISK-046 in DL-745. **r7 moves the total by +0.5 to 0.75 day** (18.0 to 27.75, likely 21.75; end to end 10.25 to 15.0, likely 12.25; section 6.1). That is inside DL-745's band of about 39 to 58 developer-days, so the product-manager updates the figure at the next re-plan, without a new ruling. Any later change goes in a new issue |
| **I-10 (r5)** | master | **DL-741 (1) says a spelling-only Code change is audited "as a change to the field 'Code' (field name only)".** The architect reads "field name only" as DL-735's "no values" rule for **contact** data. Today's customer entries already keep the name and the Code as values, before and after, because they are names, class Internal, and not contact data (`audit-events.ts:343-351`). DL-741 itself calls both spellings "Codes, not contact data". So the design names `shortName` in `details` **and** keeps the two spellings in the state, as a hand edit does today (3.7). If master meant that no Code value is kept, it is a one-line change to the state builder; but then a hand edit and an import would differ, and today's entries would not match new ones | **Closed (r6), DL-742: reading confirmed.** The Code and the Name are the only values a customer entry keeps, for an add, an edit and a restore. DL-741 (1)'s wording is clarified |
| **I-11 (r5)** | business-analyst | Catalogue updates that follow r5:<br>- **P07 retired** (DL-740);<br>- P05's wording names case-only repeats (DL-741 (3));<br>- P09's "one e-mail per customer" case (DL-736);<br>- BR-090 and BR-091 against the exact headings and the number-reading rule (DL-738, 3.3 and 3.3.2);<br>- BR-098: active only, the format of record, audited (DL-735, DL-740 (3));<br>- I-6's BR-082 wording still stands | Open |
| **I-12 (r5)** | product-owner | ACs that r5 makes testable. **S3:**<br>- the round trip, 3.3.2 (d) steps 1 to 4;<br>- the format read-back of every output point;<br>- active customers only;<br>- the audit entry with no value.<br>**S2:**<br>- the password first, with nothing parsed on a wrong password and the shared lockout;<br>- the "to restore" group, the restore entry and the restored list by Code;<br>- case-only P05;<br>- a spelling change shown in both groups;<br>- P09 for several addresses.<br>**Merge order:** S2 and S3 back to back (6.1) | Open |
| **I-13 (r5)** | ux-expert (mock-ups, DL-737) | What the mock-ups must reflect beyond the DL texts:<br>- (a) **Confirm sends the password with the file**:<br>  - a wrong password gives the shared sentence (`STEP_UP_FAILED_MESSAGE`), a block gives `STEP_UP_LOCKED_MESSAGE`;<br>  - the preview and the selected file stay, so the Admin retypes only the password;<br>  - a block can outlast the 30-minute preview, so "Preview the file again" may follow.<br>- (b) "Download the current list" appears **on every preview**, made prominent when the preview clears, removes **or restores**.<br>- (c) The result lists **added and restored** customers by Code, with the one-line "delete by hand" help (DL-740 (4)).<br>- (d) A restore row shows Code and Name and its field changes, including a Code spelling change.<br>- (e) P09 can say "One e-mail address per customer" when a cell holds several (3.4).<br>- (f) **No separate template control**: the download is the template. With no customers, it holds the headings only.<br>- (g) The download's file name pattern is `Customer-Master-<date>-<time>.xlsx`.<br>- (h) The list-page download says "active customers" if the ux-expert finds that clearer | **Closed (r6):** the ux-expert's `8ea477b2`, ux-spec 0.44, covers (a) to (g). For (h), the download card is prominent in every preview |
| I-9 | ux-expert (SCR-28, ux-spec 0.40 item (3)) | The server refuses a confirm when its re-check would clear or remove **more** than the preview showed, or when the acknowledged counts differ from the preview (409 `IMPORT_PREVIEW_CHANGED`). **Fewer** is expected when rows became P11 since the preview: the confirm goes ahead for the good rows (BR-084, BR-096), and the result shows applied totals beside previewed totals and lists the P11 rows. A replayed confirm answers the first result marked as replayed (3.6, step 3.1a). The screens' wording for "counts differ" and for a replayed result should follow this | Open |
| **I-15 (r7)** | ux-expert (SCR-27, CC4-04) | The origin line goes at the customer's next audit entry. Besides a hand edit, a reset and another import, that includes **a Process Master default change that moves one of this customer's rates**, because the default-propagation service writes a `master.edited` for each customer it changes (4.4). The ux-expert's rule "until the customer is next changed" already covers it. The ux-spec may say so, so that nobody reports it as a defect | Open |
| **I-16 (r7)** | product-manager (NFR-037, CC4-08) | Proposed wording for NFR-037's measure, figures unchanged (5.1):<br>- server time from the route handler's start to the last byte, excluding the upload over the Admin's line;<br>- measured of record on the Windows target at the generated rehearsal, as the slowest of three runs;<br>- on the web host by the import smoke, on a database without customer data;<br>- CI records the time and fails only above 30 s.<br>The qa-engineer's test plan takes the same measure (CC4-08's second owner) | Open |
| **I-17 (r7)** | product-owner (CC4-04, CC4-11, EPIC-14) | ACs that r7 makes testable:<br>- **14.01:** `/masters/customers/new` opens the Add page; the pencil opens `[id]?edit=1`; the migration creates `idx_audit_log_object`; the nine SCR-16 field words; the origin line read from the latest entry (on invented audit rows).<br>- **14.03 AC-10:** the import add writes `via: 'import'`; the line shows after an import add or a restore, and goes after the next entry for that customer (4.4).<br>With these, CC4-04 and CC4-11 can close | Open |

---

## 8. Coverage of the CR-04 requirements

| Requirement | Where |
|---|---|
| FR-123 (UR-057) fields, Code and Name required | 2.1, 2.2, 3.4, 4.1; C4-1 to C4-4 |
| FR-124 (UR-058) the list unchanged | 4.1; C4-3 |
| FR-125 (UR-059) row click and keyboard | 4.2; C4-4 |
| FR-126, FR-127 (UR-060, -061) page and manual edit | 4.1, 4.2; C4-3, C4-4 |
| FR-128 (UR-062) many phones, hand editing | 2.2, 2.3, 4.1; C4-1 to C4-4 |
| FR-129 (UR-063) import by Code | 3.1, 3.3, 3.4; C4-5, C4-6 |
| FR-130 (UR-064) preview with clears and phone removals | 3.4; C4-6, C4-8 |
| FR-131 (UR-065) confirm, cancel, result, skipped list | 3.5, 3.6; C4-7, C4-8 (download of skipped rows: 6.3) |
| FR-132 (UR-066) re-import | 3.4 (no change), 3.6; tests in 5 |
| FR-133 (UR-067) audit | 3.7; C4-3, C4-7, C4-13 |
| FR-134 (UR-068) download | **r5: Must** (DL-735). 3.3.2, 3.9; C4-13 (S3) |
| r5: DL-735 (download first, active only, audited, round trip) | 3.3.2 (d), 3.6 (recovery), 3.7, 3.9; C4-13 |
| r5: DL-736 (one e-mail, P09) | 2.1, 3.4; C4-2 |
| r5: DL-737 (UX gate before code) | header, 6.1 critical path |
| r5: DL-738 (format of record: output exact, input header rule, number reading, round trip) | 3.3 (heading table), 3.3.2; C4-5, C4-13 |
| r5: DL-739 (password first at Confirm) | 3.1 (refusal order), 3.6 step 0, 3.6.1, 3.8; C4-7, C4-8 |
| r5: DL-740 (restore by import) | 1.2, 3.4, 3.5, 3.6, 3.7, 3.9 (active only); C4-3, C4-6 to C4-8 |
| r5: DL-741 (Code spelling) | 3.4, 3.6, 3.7, 3.10; C4-6, C4-7 |
| r5: Q-49 out (no column bounded) | 2.1, 2.2, 2.4; C4-1 |
| r6: DL-742 (Code and Name the only values in a customer entry) | 3.7; C4-3, C4-7 |
| r6: DL-743 (tick box kept; UXQ-2 A) | 3.5, 6.3; C4-7, C4-8 |
| r6: DL-744 (format facts: borders, wrap, heights, data font, full-precision widths) | 3.3.2 (a), (d); C4-13. The product-owner's exact-format AC for S3 carries these values (DL-744) |
| FR-135 (UR-069) nothing more for Lead and Engineer | 4.3; C4-9 |
| r7: FR-136 (UR-065 second half) download of the problem rows | **Not built now (DL-748)**; story 14.06 stays unbuilt. If built later: 6.3 |
| r7: FR-137 password at Confirm, checked first | 3.1, 3.6 step 0, 3.6.1; C4-7, C4-8 |
| r7: FR-138 "to restore" group and restored list | 3.4, 3.5, 3.6, 3.7; C4-3, C4-6 to C4-8 |
| r7: FR-139 Code spelling change shown | 3.4, 3.6, 3.10; C4-6, C4-7 |
| r7: FR-140 round trip | 3.3.2 (d); C4-13 |
| r7: NFR-037 timing (10 s, 5 s) | 3.2, 3.6, **5.1** (measure); C4-7, C4-12 |
| r7: NFR-038 limits | 2.1, 2.2, 3.2; C4-2, C4-5 |
| r7: NFR-039 all or nothing, repeat gives 0, expand-only | 2.4, 2.5, 3.6; C4-1, C4-7 |
| r7: NFR-040 Admin only, password before the file, confidentiality | 3.1, 3.6.1, 4.3, 4.4 (the audit read); C4-9 |
| r7: NFR-041 privacy, nothing kept | 3.5, 3.7, 3.8, 5.1 (the timing line holds no value); C4-9 |
| r7: CC4-04 origin line on SCR-27 | 3.7 (`via`), **4.4**, 2.2 step 6 (index); C4-1, C4-4, C4-7 |
| r7: CC4-11 Add page and edit state | 3.1; C4-4 |
| r7: DL-745 (RISK-046 restated) | 6.1 (r7 figures); I-8 |
| r7: DL-746 (draft migrations, re-stamp) | 2.6, 7.1 R-C4-8 |
| r7: DL-747 (review on drafts, delta at merge) | 6.1, 6.2; C4-10 |
| r7: DL-748 (FR-136 not now) | 6.3; no size change |
| DR-016 to DR-018 | 2.1, 2.2, 3.5, 3.7 |
| TR-012 to TR-016 | 2.4, 5 (generated rehearsal), C4-11 (release note), 7.1 R-C4-10 |
| DL-622 (6) (a) to (n) | (a) 2.4, 2.5; (b) 3.3; (c) 3.4; (d) 3.4; (e) 3.4; (f) 3.6; (g) 3.6, 7.2; (h), (i) 3.8; (j) 3.5; (k) 3.1, 4.3; (l) 3.9; (m) 3.4; (n) 2.2, 3.4 |

## 9. Changes to other architecture documents

**None in this commit.** The CR-03 precedent applies: architecture sections 5.1, 6, 8 and 10, the ADR-012 boundary line and **ADR-023** are written with the first CR-04 story (row C4-11), after the delivery lead's answers, so that the architecture does not describe an unapproved design. The ADR number ADR-023 is reserved here.

**r4 (DL-645):** `architecture.md` has no CR-04 section today and does not describe an import reader, so it is not changed in this commit either. When row C4-11 writes ADR-023, the ADR-012 boundary line ("two ExcelJS boundaries: write and read") and architecture sections 5.1 and 8, each states master's DL-645 (5) reader condition word for word, as in section 3.3.1, with the esbuild external note (DL-644).

**r5 (DL-735 to DL-741):** still no change to `architecture.md` or any ADR in this commit. The design is not built, and the delivery lead has not yet confirmed the UX (DL-737). When row C4-11 writes ADR-023, it also records:
- the password-first refusal order of 3.1 and 3.6.1, as a stated exception to architecture §6's general order;
- the `master.restored` and `customer.list.downloaded` events in §8;
- the format-of-record constant as the download's single source.

**r7 (consistency check CC4-07): deferral CONFIRMED, no stub.** `architecture.md`'s CR-04 section, its coverage-matrix rows, **ADR-023** and the CR-04 section of `test-strategy.md` stay with **story 14.05 (row C4-11)**.
- **Why no stub now.** The design moved in each of r5, r6 and r7, and the delivery lead has not yet confirmed the screens (DL-737). A stub would be a second copy of this note that drifts from it.
- **Where the gap is closed meanwhile.**
  - This note is the architecture of record for the CR-04 stories.
  - Its section 8 now covers FR-123 to FR-140 and NFR-037 to NFR-041, so no CR-04 requirement lacks a design reference.
  - Section 5 and 5.1 are the technical test notes that `test-strategy.md` will take in.
- **Binding timing.** The docs PR that holds ADR-023 and the `architecture.md` and `test-strategy.md` sections must merge **before the first CR-04 code PR merges**. That code PR names it as a dependency (CLAUDE.md §8: a code PR merges only after the docs PR it depends on). Nothing CR-04 merges before G8 (DL-734 (1)), so this costs no time now.
- **What ADR-023 also records (r7):**
  - the `via` key on the import's add entry;
  - the SCR-27 origin line read from the latest audit entry, with **no customer column**;
  - the `idx_audit_log_object` index (4.4);
  - the NFR-037 measure (5.1);
  - the two pages `/masters/customers/new` and `[id]?edit=1` (3.1).
