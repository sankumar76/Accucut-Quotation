# CR-04 "Customer master": technical sizing, migration design and import design

| Field | Value |
|---|---|
| Author | solution-architect |
| Date | 2026-12-07 |
| Status | Proposed. This is a sizing and design note, not yet an ADR. **ADR-023 "Customer import: stateless preview and confirm" is reserved** and is written with the first CR-04 story (ADR-022 is CR-03's). Architecture sections 5.1, 6, 8 and 10 and ADR-012's "only file that imports ExcelJS" line are updated then, not now (section 9) |
| Decision it sizes | DL-622 (CR-04, the delivery lead's request and decisions of 2026-12-07) and the binding build terms in DL-622 (6) and (12); the business-analyst's catalogue section "Change request CR-04" (FR-123 to FR-135 proposed, BR-081 to BR-100, DR-016 to DR-018, TR-012 to TR-016, ASSUMPTION-79 to -93, AC-CR04-01 to -18) and Q-43 to Q-50 |
| Timing | Built with hosting release H1, from G8 (about Mon 14 Dec 2026). **Nothing is built before G8** (DL-622 (3)): no branch, migration or CI change. This note is no-code preparation |
| Code read | The records worktree at `e46fa336`. References are `file:line` at that commit |
| Privacy | The delivery lead's customer workbook was **not** opened, read or quoted (rule 7, DL-622 (6) (h)). Every fact about it here is a count from the business-analyst's profile. Every example value is invented |
| Not covered | The FR wording and the release order (product-manager); the screens (ux-expert's mock-ups); the answers to Q-43 to Q-50 and DL-622 (9) and (13) (the delivery lead) |
| Revisions | **2026-12-07 r2:** updated to master's rulings in **DL-624** (commit `a24a931e`, AQP-1 comment 14247). The header rule follows BR-091 with two additions (3.3); W04 stays a warning, and term (n) means P08 and P10 (3.4); the legacy two-number phone splits, and the SQL-versus-TypeScript test is mandatory (2.3, 2.4); string cells meet the formula term, `.xlsx` only (3.9); 1 MB accepted (3.2); the CR-03 snapshot cross-test is binding (2.6, C4-9); CR04-ARCH-1 is asked with Q-43 as DL-624 (7), options A to D (6.3, 7.2). Issues I-1 to I-4 and I-7 are closed (7.3). **r3:** the ux-expert's items for the architect (ux-spec 0.40, `57f48ce6`):
- (1) the confirm is idempotent per preview, replaying the first result (3.6, step 3.1a; +0.25 day in C4-7);
- (3) the acknowledged counts are checked against the signed token, and a counts check refuses an increase (3.5, 3.6, step 3.2a);
- (4) the download's formula-like cells are confirmed neutralised by plain cells (3.9);
- UXQ-2 A's tick box costs nothing extra (6.3).

The Must total is 13.75 to 21.5 days, likely 16.75. Issue I-9 is new (7.3).

**2026-12-08 r4:** master's **DL-645 (5)** reader condition (GHSA-2756-j7rr-9464, unzipper 0.12.3 and below; DL-643 (a)) added word for word as section 3.3.1, with the esbuild external for `@aws-sdk/client-s3` (DL-644) and how the design meets the condition. The import's checks are added to section 5 (Security), row C4-5 and row C4-11, and to section 9. Facts read at `origin/master` `ba5f586e` and on #1017's branch `fix/AQP-559-unzipper-override`. **No change to the size** |

---

## 0. Summary

- **Size: 13.75 to 21.5 developer-days, likely about 16.75** (8 h days, test-first, tests inside each row; section 6). Two developers need about **8 to 12 working days end to end**; the critical path is the reader, the preview, the confirm and the combined review.
- **The Should items** (download of the current list, download of the skipped rows) add **1.75 to 2.75 days**. The open questions can add up to about **5 to 8 days** more if every costly option is picked (section 6.3). The recovery question (DL-624 (7), which joins Q-43 and CR04-ARCH-1), Q-44 and Q-47 are the ones that change the size materially. Recovery: A +0, **B +1.5 to 2.25 (master's recommendation)**, C +4 to 5.75, D +3 to 4.
- **Migration:** one expand-only migration: five nullable columns on `customers`, a new `customer_phones` child table, a copy of today's phone into phone entries, and the old `phone` column kept and still written. The previous image runs on the new schema, so a release rollback needs **no** schema rollback.
- **Import:** the preview is computed on the server and **nothing is stored**. The browser keeps the file. Confirm sends the same file again with a signed preview token; the server checks it is byte-identical (SHA-256), re-reads it, re-checks every row against the database under the customer write locks, and writes all good rows in one transaction.
- **One correction to a proposal:** ASSUMPTION-87's 5 MB file limit does not fit the H1 web host. Vercel Functions refuse a request body over 4.5 MB by default. **1 MB on both set-ups**, accepted by master (DL-624 (5); section 3.2).
- **Confirmed:** the BA's reading of migration `20261122100000_customer_short_name` is correct (section 1.1).
- **§9 (2) applies** (DL-622 (5)). Six rows are critical (section 6.2).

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
- The step-up check `verifyStepUp(caller, password)` exists (`step-up-service.ts:68`). Revert, cancel approval and the Admin hand-over use it.
- The repository selects columns explicitly (`customer-repository.ts:183,192`). Engineer-facing code may not import the customer repository or service (`tests/security/engineer-import-rule.test.ts:62,126`). `/api/v1/options/customers` returns IDs and names only, for every role (`route-manifest.ts:209-225`).
- Default transaction budget: `maxWait` 5 s, `timeout` 10 s (`src/server/repositories/transaction.ts:49-50`); the statement timeout is 10 s on the main client (`prisma-client.ts:47`).

---

## 2. Data model change

### 2.1 New columns on `customers` (all nullable, all `TEXT`)

| Column | Field | Code limit (ASSUMPTION-87, Q-49) | DB ceiling (CHECK) | Notes |
|---|---|---|---|---|
| `customer_type` | Type, free text (D-CR04-8) | 40 | 80 | `type` is avoided as a column name |
| `state` | State | 60 | 120 | Free text, no list (ASSUMPTION-80) |
| `pincode` | Pincode, as text (BR-090) | 10 | 20 | A number cell is stored as its whole-number text |
| `country` | Country | 60 | 120 | |
| `gstin` | GSTIN, upper case (BR-090) | 20 | 40 | 20, not 15, so a malformed value can be reported (W01) and never cut |
| *(existing)* `address` | Address | **500** (raised from 300) | none today; none added | The raise is code-only |
| *(existing)* `email` | E-mail | 254 | none | One address (ASSUMPTION-88, Q-44) |
| *(existing)* `phone` | **Legacy.** Kept and still written (section 2.3) | | | Dropped in a later release (TD-CR04-1) |

Each CHECK is `char_length(col) <= ceiling`, and a NULL passes. The ceiling is twice the code limit, following the short-name pattern: a limit can then be raised in code with no migration, and the database still refuses a pasted block of text.

### 2.2 New table `customer_phones` (DR-017)

| Column | Type | Rule |
|---|---|---|
| `id` | UUID PK, `gen_random_uuid()` | |
| `customer_id` | UUID NOT NULL, FK to `customers(id)`, `ON DELETE NO ACTION` | Customers are soft-deleted, never removed |
| `position` | SMALLINT NOT NULL | 1-based order, as typed. `CHECK (position BETWEEN 1 AND 50)` |
| `number` | TEXT NOT NULL | `CHECK (btrim(number) <> '' AND char_length(number) <= 60)` |
| `created_at` | TIMESTAMPTZ NOT NULL default now | |

- `UNIQUE (customer_id, position)`. This also serves as the index for "phones of a customer". There is **no** unique constraint on the number: duplicate removal is a code rule (BR-099, exact repeat kept once). A database rule would refuse a re-ordering inside one statement.
- **Limits (DL-622 (12) (iii) term (n)): at most 10 numbers per customer, at most 30 characters per number** (ASSUMPTION-82). Both are code constants following NFR-032's pattern, under the database ceilings of 50 and 60. One Mobile cell is held to the same limits, because the cell is the customer's whole list (BR-099). **Over a limit is a problem row (P08), never a partial save.**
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
2. The five length CHECKs. They are trivially valid because every value is NULL.
3. `CREATE TABLE customer_phones …`, with its FK, unique constraint, CHECKs and grants.
4. **Copy, not move (TR-014 (3), DL-622 (12) (i)):** for every customer whose `phone` is not blank, insert one `customer_phones` row per piece of the split, in order, de-duplicated, with positions 1, 2, and so on. Deleted customers are copied too, so a later restore loses nothing. `customers.phone` **is not changed and not dropped**. The copy writes no audit entry: it is a migration, not a person's act (the CR-01 precedent).
   - **A legacy value that holds two numbers ("x / y") becomes two entries**, by the BA's TR-014 (3) and the import's own rule (BR-099). Master confirmed this in DL-624 (3): DL-622 (12) (i)'s "copied into the first phone entry" described the usual single-number case. `customers.phone` keeps the value as it was.
   - A legacy value that splits into more than 10 pieces, or has a piece over 30 characters, is copied **as it is**: the database ceilings allow it. The form shows the limit message on that customer's next edit and **never cuts the value silently** (DL-624 (3) (b)). Legacy values are at most 30 characters, so more than 10 pieces is practically impossible.
5. **No change** to `name`, `short_name`, `email` or `address`. The address is not split into State, Pincode and Country (ASSUMPTION-79). The new fields start NULL.

**No uniqueness work:** the Code and the Name are already unique (section 1.1).

**Backfill cost.** It is one `INSERT … SELECT` over at most a few hundred customers (the planning figure is 500, ASSUMPTION-62): milliseconds.

### 2.5 Rollback

- **Image rollback (the normal case): no schema change.** The previous image ignores the five columns and the new table. It reads and writes `customers.phone`, which the new image keeps current: on every phone change, the new image writes `phone` = the list joined with `", "`, the same text the download writes. So the previous image shows every number.
- **Rolling forward again after a rollback.** Phones changed through the previous image exist only in `customers.phone`. `scripts/sql/cr04-phone-resync.sql` is idempotent and runs the migration's step 4 for customers whose `updated_at` is later than the rollback time. The runbook runs it before the new image starts. The runbook also covers a short overlap while Vercel moves traffic to the new deployment (risk R-C4-7).
- **Schema rollback (only if the migration itself must go).** This is case 2 of architecture section 5.6, and the note's SQL ends with the `_prisma_migrations` step there:
  ```
  DROP TABLE "customer_phones";
  ALTER TABLE "customers" DROP CONSTRAINT <five checks>, DROP COLUMN "customer_type", DROP COLUMN "state", DROP COLUMN "pincode", DROP COLUMN "country", DROP COLUMN "gstin";
  DELETE FROM "_prisma_migrations" WHERE "migration_name" = '<name>';
  ```
  **Lost:** Type, State, Pincode, Country and GSTIN, and any phone entry not yet in `phone`; the dual write keeps that last set empty. The fallback is the pre-update backup, as always. A test on a copy of an invented database proves the note, as QLT-04 and QLT-05 did for CR-01.
- **Contract (later release, not CR-04):** drop `customers.phone` and the dual write, once the release that reads `customer_phones` has run on both set-ups for one release cycle. This is **TD-CR04-1** (a GitHub `tech-debt` issue).

### 2.6 Interaction with CR-03 and with the H1 data move (RISK-042)

- **CR-03's migration** (the `master_snapshots` table and two columns on `config_checkpoints`) touches different tables, so the two migrations do not conflict in content. The rule is about **order**:
  - Each migration takes a timestamp later than `master`'s head **at its merge**.
  - Applied migrations are frozen by checksum, so a renamed file is safe only before its first merge.
  - Two open migration PRs are a RISK-042 trigger. The lane plan merges them one after the other.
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
| `/api/v1/customers/import/preview` | POST, multipart (`file`) | Reads, checks, diffs. **Writes nothing.** Answers the preview and a preview token |
| `/api/v1/customers/import/confirm` | POST, multipart (`file`, and `password` only if Q-47 is B or C) plus header `Import-Preview-Token` | Re-checks and writes all good rows in one transaction. Answers the result |
| `/api/v1/customers/export` | GET | *Should, only if ASSUMPTION-81 and the PM's scope log keep it:* the current list in the import format (BR-098) |

Each route is added to `route-manifest.ts` with `ADMIN_ONLY`, so the existing role-matrix, manifest-completeness and "refused before lookup" tests cover it. A Lead or an Engineer gets 403 before the body is read; a signed-out caller gets 401.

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

**The one table in `lib`** (`CUSTOMER_IMPORT_HEADINGS`) lists the 11 required headings, each with its field and its synonyms (only "Customer Code" has one), and the rule for each class of column:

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
| string | trimmed. Spaces only means empty |
| number | Pincode and Mobile: a safe integer becomes whole-number text, otherwise P10. Other text columns: a safe integer becomes whole-number text, otherwise P10. A Code typed as a number ("1001") is therefore valid |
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

### 3.4 Per-row checks (BR-087 to BR-089, closed lists P01 to P11 and W01 to W04)

- **One pure module in `src/lib/masters/`** holds the field limits, the messages, the canonical forms, the warning rules and the phone split. **The form and the import use it** (BR-092), so the page and the import cannot drift.
- A row collects **every** reason (BR-088) as `{ code: 'P03', column: 'Customer Code', limit?: 10 }`. Reasons and warnings carry the row number, the Code (a name, not contact data, DR-016) and the column. **They never carry the offending cell value.** The preview shows the cell to the Admin from the parsed row, not from the reason (DL-622 (6) (i)).
- **Problem or warning is one table in `lib`** (`CR04_CHECK_KIND`), so a ruling that turns a warning into a problem, or the reverse, is a one-line change. P01 to P11 are problems and W01 to W04 are warnings, per the catalogue.
- **Phone numbers (DL-624 (2)): W04 stays a warning.** Term (n) of DL-622 (12) (iii) is read as follows. Only the count or length limit (**P08**) or an unreadable cell (**P10**) makes a problem row. A format doubt makes a warning. A row is never partly saved.
  - A W04 row (more than 15 digits, or a letter) is saved whole and as typed, and the number stays visible and editable on the customer's page.
  - **Condition:** the preview and the result show each W04 with the row number, the Code and the column (BR-089). The release note says that a run-together pair of numbers imports as one entry and is fixed on the customer's page.
  - If the delivery lead answers ASSUMPTION-80 differently, their answer wins, and the change is one line in `CR04_CHECK_KIND`.
- **Cross-row checks over the whole file** (P05, the in-file part of P06) run after the per-row pass, in memory.
- **Checks against the portal** (P06, P07) run against one read of all customers: ID, name, short name, the new fields, phones, `deleted_at`, `updated_at`. At 2,000 rows or fewer this is one query of a few hundred KB.

**Matching (BR-081).** Each file Code is canonicalised (trimmed), then lowered, then looked up among all customers, deleted ones included.

| Result | Outcome |
|---|---|
| Not found | **add** |
| Found, not deleted | **update** (or **no change**) |
| Found, deleted | **P07** (ASSUMPTION-90, Q-46 A). Never a silent restore |
| Same Code twice in the file | **P05** on every such row |
| Found, Code differs only in letter case | **update**, and the Code takes the file's spelling (ASSUMPTION-89, Q-48 B). The preview shows it as a change of "Short name" |

**Names (P06, ASSUMPTION-86).**

- The canonical name, lowered, is compared with every **other** customer, deleted ones included, and with every other file row that has a different Code.
- The reason names the holder's Code (Q-45 A), plus "(deleted)" when the holder is deleted.
- **A name swap inside one file** (row A takes B's current name, and row B renames B) is P06 for row A. The check runs against the portal as it is, because the unique index is checked row by row inside one statement. The Admin imports twice. This is stated in the import screen's help text.

**The diff (BR-083, BR-085).**

- **For an update**, the importable columns are Code (letter case only), Name, Type, Address, State, Pincode, Country, Email, GSTIN and Mobile:
  - A field **changes** when the file value differs from the stored value, both in stored form (GSTIN upper case, the canonical name).
  - A field is **cleared** when the file cell is empty and the stored value is not (D-CR04-3). Code and Name never clear (P01, P02).
  - **Phones (BR-099, BR-100):** the cell's list is compared with the stored list, order included. If they differ, the new list replaces the old. The **removed** numbers are the stored ones missing from the cell's list, compared by exact text. An empty cell removes all.
- **No change** means every importable field and the phone list are equal. Nothing is written for that row.
- **Never touched:** rates, `deleted_at`, `created_at`, and any column outside the template (DL-622 (6) (c), BR-093). An **add** gets the Process Master defaults as its rates, as a hand-added customer does (BR-093).

**The preview answer.**

- **Counts:** rows read, to add, to update, no change, problem rows, rows with warnings, **fields to be cleared (total)** (DL-622 (6) (d)), **rows that remove phones and numbers removed (totals)** (DL-622 (12) (ii) term (m)).
- **Each row:** its Excel row number, Code and kind. For an update, every changed field with its old and new value (a cleared field marked as cleared, with its old value) and the phones removed. For a problem row, every reason. For any row, every warning.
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

- HMAC-SHA-256 over `{ v: 1, previewId, actorId, fileSha256, previewedAt, expiresAt, clearedFields, removedNumbers }`. The key is derived with HKDF from the existing `AUTH_SECRET`, label `accucut/cr04-import-preview`. **No new secret** is added on either set-up.
- `previewId` is a random UUID made at the preview. It is the **idempotency key** of the confirm (section 3.6, step 3.1a).
- `clearedFields` and `removedNumbers` are the preview's two totals. They are signed into the token, so the server, not the browser, holds what the Admin was shown (section 3.6, step 3.2a).
- `previewedAt` is the **database's** `now()` read at the preview, so the comparison with `updated_at` uses one clock.
- `expiresAt` is `previewedAt` + 30 minutes (ASSUMPTION-84).
- The token holds no customer value. It is integrity, not secrecy: it proves this Admin previewed this exact file within 30 minutes.

**Confirm refuses before writing anything:**

- a missing, invalid or expired token (409 `IMPORT_PREVIEW_EXPIRED`, "Preview the file again");
- another user's token (403);
- a file whose SHA-256 differs (409 `IMPORT_FILE_CHANGED`);
- **acknowledged counts that do not match the token** (409 `IMPORT_PREVIEW_CHANGED`). The confirm request carries `acknowledged: { clearedFields, removedNumbers }`, the counts the Admin's tick box (UXQ-2 A, UXA-5) confirmed. When the token's totals are not both 0, the request must carry exactly the token's totals. This is the server's form of the tick box: a script or a stale page cannot confirm clears it was not shown. It holds whatever the delivery lead answers to UXQ-2; under UXQ-2 B the screen sends the counts without a tick box.

The browser keeps the `File` object in memory only. It never puts it in `localStorage` or IndexedDB. Closing the page discards it (BR-082).

**Issue I-6, for the business-analyst.** BR-082 says "Confirm uses the rows as previewed; the file is not read again". Under this design the server **does** read the same bytes again, proven identical by SHA-256. It applies the same deterministic rules, so the rows are the rows previewed, and only the database side may have moved (P11). The rule's intent holds. The wording should say "the same file, proven unchanged".

### 3.6 Confirm (DL-622 (6) (f), (12) (ii); BR-084, BR-096)

One transaction, all or none:

1. **Step-up**, if Q-47 is B (always) or C (only when the plan clears a field or removes a number): `verifyStepUp(caller, password)` on its own throttle key, **before** the transaction. A wrong password writes nothing.
2. **Re-read and re-plan** the file (the thread, about 1 s).
3. **Begin the transaction** (budget in section 3.2).
   1. Take the **Process Master table lock first**, then lock the matched customers' rows with `SELECT … WHERE id = ANY($1) ORDER BY id FOR UPDATE`. This is the same lock order as every customer writer (PRF-01), so there is no deadlock with a hand edit, a Process Master add or delete, or a reset. Every other customer writer takes that table lock first, so **no other customer write can interleave while the import holds it**.
      - **1a. Idempotency per preview (ux-spec 0.40, item (1) for the architect).** Still under the lock, look for this preview's summary entry: `event = 'customer.import.confirmed' AND object_id = previewId AND actor_id = $actor AND created_at >= previewedAt`. This uses the existing `idx_audit_log_actor_id`, so no new table or index is needed.
      - **If it exists, the import was already applied.** Nothing is written, and the answer is **the first result**, rebuilt from that entry: its counts and its skipped rows with their reason codes. The warnings are recomputed from the file, which is proven identical and deterministic. The answer is marked `replayed: true`.
      - This covers a double-submit and a retry after a lost answer. Two confirms of one preview serialise on the table lock, and the second sees the first's committed entry under READ COMMITTED. **A replay therefore never reports P11 for rows the first confirm wrote.** The browser also disables Import while a confirm is in flight.
   2. **Re-check each good row against the database as it is now (BR-096, P11):**
      - for an update: the customer was deleted, or its `updated_at` is later than `previewedAt` (any detail or phone change bumps it, section 2.2);
      - for an add: the Code or the Name has been taken since.
      - Such a row moves to the skipped list with **P11**.
      - The re-check also catches a change made between the end of the preview and the lock.
      - **2a. Counts check (ux-spec 0.40, item (3)).** After the re-check, the plan's totals of fields cleared and numbers removed must not **exceed** the token's totals, and every cleared field must be one the preview showed for that row. Otherwise the confirm is refused with 409 `IMPORT_PREVIEW_CHANGED`, "Preview the file again", and nothing is written. The file is identical and every row whose customer changed is now P11, so this cannot happen unless a writer failed to bump `updated_at`. The check is the backstop for that bug.
      - **Lower** totals are expected when rows became P11. They do not refuse the confirm, because BR-084 and BR-096 say good rows are not held up by others. The result states the totals actually applied next to the previewed ones, and lists the P11 rows.
      - **Issue I-9 for the ux-expert:** the screen's "counts differ" refusal applies to an increase only; a decrease shows as P11 rows in the result.
   3. **Set-based writes.** About eight statements, whatever the row count:
      - adds: `INSERT INTO customers` with UUIDs made by the app;
      - rates for the adds: `INSERT INTO customer_rates … SELECT FROM process_items CROSS JOIN unnest($ids)`;
      - updates: `UPDATE customers … FROM unnest(…)`, which sets `updated_at` and writes the legacy `phone` (the dual write, section 2.5);
      - phones: `DELETE FROM customer_phones WHERE customer_id = ANY($changedPhoneOwners)`, then `INSERT … SELECT FROM unnest(…)`;
      - audit: `recordMany` (section 3.7).
   4. **Commit.**
4. **Answer the result:** added, updated, no change, skipped (with every reason, P11 included), warnings, fields cleared, and numbers removed (applied, beside the previewed totals), plus `replayed: false`. The summary entry (section 3.7) holds everything a replay needs, with no customer value.

**Failure.** Any database error rolls everything back (AC-CR04-15).

- A unique violation means a race with a writer outside the lock order, or the `lower()` edge case of section 1.1. It answers 409 `IMPORT_CONFLICT` "Something changed while importing. Preview the file again." Nothing is written.
- The error handler maps database errors to **fixed codes** and **drops PostgreSQL's `detail`**. That text quotes key values, for example a customer name in a unique violation. A test forces a violation and asserts that the log line and the answer hold no invented canary value (section 5).

**Recovery from a wrong import depends on the delivery lead's answer to DL-624 (7)** (section 7.2), which asks CR04-ARCH-1 and Q-43 as one question.
- **Always available:** re-importing a corrected file, and restoring the backup the release note tells the Admin to take before the first import on each set-up.
- **Under B (master's recommendation):** the **download of the current list** (UR-068) is offered before Confirm, and re-importing that copy puts the updated customers' fields and phones back.
- **Under C:** the audit values also let the Admin read back a single lost value.
- **Under D:** an automatic copy is taken before each import, with an "Undo import" button.

### 3.7 Audit (ASSUMPTION-92; Q-43 open; DL-622 (6) (i))

- **One entry per customer added (`master.created`) or updated (`master.edited`)**, `object_type` `customer`, written by `recordMany` in the confirm transaction. A row with no change writes none (BR-097).
- **The state shape is extended, not replaced.**
  - Today's `contact: ['phone','email','address']` (`audit-events.ts:319-326`) becomes `details: [...]`, naming the changed fields from `customerType`, `address`, `state`, `pincode`, `country`, `email`, `gstin` and `phones`.
  - The legacy `contact` key stays readable, so old entries still render on the audit screen (SCR-16).
  - Name and short name keep their values, as today: they are names, not contact data. **No other value is stored.**
  - An add also lists the rates at their defaults, as today's create entry does.
- **One summary entry per run:** event `customer.import.confirmed`, `object_type` `customer-import`, `object_id` the **`previewId`** of the token. That makes it the idempotency record of section 3.6, step 3.1a. It records:
  - the file name (path stripped, control characters removed, at most 100 characters);
  - the counts, with the previewed and applied totals of fields cleared and numbers removed;
  - per skipped row, the row number, the Code and the reason **codes** (DR-018).
  It holds no value.
- **Hand edits** on the page write the same `master.edited` shape (BR-097).
- **Not audited:** a preview (it writes nothing). Its request log line holds counts and reason codes only.
- **If the delivery lead picks DL-624 (7) C** (audit values; this was Q-43 B or C), values go in a **separate** table, `customer_change_values` (`audit_entry_id`, `before` and `after` JSONB, `purge_after`), not in `audit_log`:
  - `audit_log` is append-only by grant and trigger (`20261106090000_audit_log/migration.sql:45-54`), so "removed after a set time" cannot happen there.
  - The values table is Admin-read-only through the audit screen, purged by a job (the worker on Windows, a scheduled job endpoint on the web host, SEC-5), and left out of every export.
  - Effort: +2.5 to 3.5 days on top of B (section 6.3). The retention is **90 days**, as stated in option C: long enough to notice a wrong import and short enough to limit the personal data held.

### 3.8 What never goes into logs, errors or CI (DL-622 (6) (h), (i); RISK-048)

- **Logs and error reports** get the route, the request ID, the actor ID, the counts and the reason codes. Never a cell value, never a file name in an error, never a PostgreSQL `detail`.
- **Tests** build every workbook **at run time** with ExcelJS from invented customers (Code `EXPUMP`, "Example Pumps Pvt Ltd", and `00000 00000`-style numbers, as the BA's AC-CR04 set uses). **No `.xlsx` fixture is committed under `tests/`.** A CI check in row C4-9 fails the build if an `.xlsx` is added outside `docs/reference/`. That also guards against the real workbook ever being staged (DL-622 (10)).
- The **canary test** (`tests/security/canary-masters.test.ts`) gets canary strings for each new field and for a phone number, and asserts that none appears in any Engineer-reachable page or response, or in the log output of a run that ends in an error.

### 3.9 Download of the current list (Should; in scope if the delivery lead picks DL-624 (7) B or C)

- **Scope.** The download joins CR-04's scope through the product-manager (rule 6, DL-622 (2) (d)) if the delivery lead picks B or C. Under A or D it stays a Should.
- **Layout.** One sheet, "Customer Master", with the 11 headings in order. S.No is numbered from 1, and the phones are joined with `", "` (BR-098).
- **Formula-like cells are neutralised by plain cells (DL-622 (6) (l) as ruled in DL-624 (4); this answers ux-spec 0.40 item (4) for the "Download list" action).** Every cell is a **string-typed or number-typed value cell, with no formula, hyperlink or rich-text element**. In an `.xlsx`, Excel evaluates a cell only if it holds a formula element, so a string cell beginning with `=`, `+`, `-` or `@` opens as text. No `'` prefix is added: it would change the stored value and break the round trip (BR-098).
  - **Tests:** the file has no `<f>` element; a cell beginning with "=" is a string cell; no hyperlink or rich-text element is present; the file imported back unchanged gives every row "no change".
- **`.xlsx` only.** A CSV download is not covered by DL-624 (4): if one is ever added, it needs the prefix rule and a new ruling.
- **For recovery (DL-624 (7), terms for B):**
  - the file name carries the date and time, so the right copy is re-imported;
  - the import screen shows "Download the current list" before Confirm whenever the preview clears a field or removes a number;
  - the result screen says how to undo the import with that copy.
- **Size and audit.** It is small (500 customers: tens of KB), so a buffered response would be fine on both set-ups. It still goes through the streamed `fileResponse` of H1 fix 1. It writes one audit entry with who, when and the count (BR-098).

---

## 4. The customer page, the edit API and NFR-002

### 4.1 API changes

- `POST /api/v1/customers` and `PATCH /api/v1/customers/{id}` gain `customerType`, `state`, `pincode`, `country`, `gstin` (nullable strings) and **`phones: string[]`**, the full list as the page holds it.
  - The page adds, edits and removes numbers one at a time, then saves (UR-062). The API takes the list, so one rule (replace), one transaction and one audit entry serve the form and the import.
  - Separate per-phone endpoints were considered and rejected: three more routes, each needing the lock order and the audit, for no user-visible gain.
  - The route schemas stay `strictObject` (the strict-schema test), and the limits come from the shared `lib` module.
  - The legacy `phone` field is **not** accepted in the body any more. The server writes it (the dual write).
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

---

## 5. Test-first notes (all with invented data)

| Level | What |
|---|---|
| **Unit** (`vitest`) | The phone split (separators, order, duplicates, number cells, >10 entries, >30 characters). Cell reading for every ExcelJS value kind in section 3.3 (hyperlink, rich text, formula with and without a result, date, boolean, error). The header check (missing, extra, renamed, empty heading with data, any order, other sheets). Each of P01 to P10 and W01 to W04, and a row with several reasons. Matching (letter case, deleted, duplicate in file). The diff (change, clear, phones removed, no change). The token (sign, verify, expiry, wrong actor, tamper). The audit shapes, old `contact` entries still rendering. The zip-directory pre-check |
| **Integration** (real PostgreSQL in CI) | The migration on an invented database: columns, CHECKs, grants (`accucut_app` has no TRUNCATE on phones and no DELETE on customers), the split copy equal to the TypeScript split, `phone` untouched; the rollback SQL with the `_prisma_migrations` step; **the previous image's queries still run on the new schema**. Confirm: one transaction, with a **failure injected after each statement** leaving every customer, phone, rate and audit row identical (AC-CR04-15). P11 against a hand edit and against a delete made between preview and confirm. **Idempotency:** two concurrent confirms of one preview write once, and the second answers the first result with `replayed: true`; a confirm repeated after a commit (a lost answer) writes nothing and reports no P11. **Counts:** acknowledged counts that differ from the token are refused; a simulated writer that skips the `updated_at` bump makes the counts check refuse the confirm. Lock order against a parallel Process Master add (no deadlock). 2,000 invented rows inside the 30 s budget, also through PgBouncer in transaction mode. A forced unique violation leaves no value in the log or the answer. Rates of adds equal the defaults, and rates of updates are unchanged (AC-CR04-14). A customer not in the file is unchanged (AC-CR04-09). Importing the same file twice gives all "no change" (AC-CR04-11) |
| **Security** | Role matrix and manifest for the new routes (Lead and Engineer 403, signed-out 401, before the body is read). Canary values for every new field on every Engineer-reachable route. The engineer-import rule. Strict schemas. No `.xlsx` under `tests/`. The thread ends on an over-limit "zip bomb" built at test time, while the portal stays up. **DL-645 reader condition (3.3.1):** a static import rule that no `src` file imports `unzipper` or uses exceljs's `stream.xlsx.WorkbookReader`; a test that an archive built at test time with a `../` entry name and a sibling-prefix entry name (invented names) is read or refused without any file being written outside memory; Stage 7 green on the PR's own run; `npm ls unzipper` showing 0.12.4 or later on every path in the PR body |
| **E2E** (Playwright, mobile, tablet and desktop widths, in CI) | Row click and keyboard open (AC-CR04-02). Page view and edit with add, edit and remove a phone (AC-CR04-03, -04). Code-change confirmation. Import: upload, preview counts with cleared and phone-removal markers, problem rows and warnings, Cancel writes nothing, Confirm, result (AC-CR04-05 to -07, -10, -17). Expired-preview message. Step-up, if Q-47 asks for it |
| **Both set-ups** | The web-host package CI job (`hosting-h1-dual-target.md:107`) runs one import of a generated 2,000-row file through the 1 MB cap, the thread bundle, and the streamed preview. The Windows regression runs as on every PR |
| **First real import (TR-012)** | Done by the Admin on the live set-up, never in CI. The rehearsal uses a **generated** 186-row file shaped like the profile's counts (88 Mobile, 55 Email, 125 GSTIN filled; 45 digit-only Countries; 3 short GSTINs; one two-number Mobile cell), built by a test helper from invented values |

---

## 6. Sizing

### 6.1 Rows (8 h per developer-day; test-first; the tests are inside each row)

| Row | Scope | Critical §9 (2) | Days (range) |
|---|---|---|---|
| C4-1 Migration and model | Section 2: columns, `customer_phones`, CHECKs, grants, split copy, Prisma model, rollback note, resync script, migration tests | **Yes** (live table after G8) | 1.0 – 1.5 |
| C4-2 Shared rules (`lib`) | Limits and messages for the new fields, W01 to W04, the phone split, the canonical forms, the extended `detailChangesFrom` with phones and removals, the problem/warning table | No (pure; exercised by C4-3 and C4-6) | 1.0 – 1.5 |
| C4-3 Customer service, repository and API | Add and edit with the new fields and `phones[]`, the dual write, the `updated_at` bump, the audit shape and SCR-16 words, the list's Phone column, explicit selects, strict schemas | **Yes** (NFR-002, data integrity) | 1.25 – 2.0 |
| C4-4 Customer page and Add dialog | All fields, the phone list editor, non-blocking warnings, the Code-change confirmation, row and card click with keyboard; shadcn/ui; E2E at three widths | **Yes** (Rates and contact data on one page) | 1.5 – 2.5 |
| C4-5 Workbook reader | The ExcelJS read boundary in the thread, the zip-directory pre-check, the header check, cell reading, row and size limits, multipart cap at 1 MB; **the DL-645 reader condition** (in-memory `xlsx.load` only, no streaming reader, no disk write, Stage 7 green; 3.3.1) | **Yes** (input that can corrupt data) | 1.5 – 2.0 |
| C4-6 Preview | Matching, P01 to P10, W01 to W04, the diff with clears and phone removals, totals, the token, the streamed answer, the route | **Yes** | 1.5 – 2.5 |
| C4-7 Confirm | Token and file checks, the acknowledged-counts check, the re-plan, the lock order, **idempotency per preview (replay of the first result)**, P11, the counts check, set-based writes, `recordMany` and the summary entry, the per-call transaction budget, error mapping without `detail`, the injected-failure, double-submit and 2,000-row tests | **Yes** (the bulk write) | 1.75 – 2.75 |
| C4-8 Import screen | Upload, preview (counts, per-row changes, cleared and removed markers, problems, warnings), the UXQ-2 A tick box (shown only when something is cleared or removed), Confirm disabled while in flight, Cancel, result (applied beside previewed totals, replayed result), expiry; E2E at three widths | No (reviewed with C4-6 and C4-7) | 1.5 – 2.5 |
| C4-9 Security and confidentiality tests | Manifest and role matrix, canaries for every new field, the engineer-import rule, the no-`.xlsx` CI check, the log-redaction test; **the CR-03 snapshot cross-test if CR-03 is already on `master`** (DL-624 (6) (b)) | Part of the critical set | 0.75 – 1.0 |
| C4-10 Combined security-and-quality review (§9 (2)) | One reviewer pass over C4-1, C4-3 to C4-7 and C4-9 (data loss, the transaction, lock order, NFR-002, personal data, the token), then fixes of any Blocker or Critical finding and the re-review | — | 1.0 – 1.5 |
| C4-11 Documentation | ADR-023 (stating the DL-645 reader condition word for word, 3.3.1); architecture 5.1, 6, 8 and 10; the ADR-012 line ("two ExcelJS boundaries: write and read"); the data-move manifest line; the release note (backup before the first import on each set-up, "a blank cell clears", "Mobile replaces all numbers", TR-015); the rollback runbook | — | 0.5 – 0.75 |
| C4-12 Both-set-up verification | The web-host package job's import smoke; the generated 186-row rehearsal (TR-012); the Windows install check | — | 0.5 – 1.0 |
| **Total (Must scope)** | | | **13.75 – 21.5, likely about 16.75** |

**Critical path:** C4-1 → C4-2 → C4-5 → C4-6 → C4-7 → C4-10, about 7.75 to 11.75 days. A second developer takes C4-3, C4-4, C4-8 and C4-9 in parallel, so **two developers need about 8 to 12 working days end to end**. C4-8 works from the preview's answer schema, agreed in C4-6's first commit.

**Suggested story split for the scrum-master** (each critical one gets the §9 (2) review before merge):

| Story | Rows | Critical |
|---|---|---|
| S1 "Customer record and page" | C4-1 to C4-4, with its share of C4-9 | Yes |
| S2 "Customer import" | C4-5 to C4-8, with its share of C4-9 | Yes |
| S3 "Download of the list" | Should | — |

The review of S1 and S2 can be one pass if both are ready together; otherwise two passes, adding about 0.5 day.

### 6.2 §9 (2) flag

CR-04 is a §9 (2) critical area (DL-622 (5)). **C4-1, C4-3, C4-4, C4-5, C4-6 and C4-7 are critical.** The combined security-and-quality review (C4-10) runs before the merge of each critical story, and Blocker and Critical findings are fixed before merge. The full CI gate applies as for every PR: lint, type-check, unit, E2E at three widths, the secret scan and the cost-confidentiality scan.

### 6.3 Optional scope and how each open question changes the size

| Item | Option | Delta (developer-days) |
|---|---|---|
| **Recovery and audit content: DL-624 (7)** (CR04-ARCH-1 and Q-43 / DL-622 (13) asked as one question) | A: backup only, the audit keeps field names | 0 |
| | **B: download first (master's recommendation)** | **+1.5 – 2.25** (the download of the current list, +1.25 – 2.0, brought into scope through the product-manager; the "download before Confirm" prompt, the undo text on the result screen and the dated file name, +0.25) |
| | C: B plus old and new values in the audit for 90 days | **+4.0 – 5.75** (B, plus the values table, the purge job on both set-ups, the audit-screen view and tests, +2.5 – 3.5) |
| | D: automatic undo | +3.0 – 4.0 (a server-side copy before each import, purge, the "Undo import" action; no download needed) |
| UR-068 / BR-098 download of the current list, if the answer is A or D (ASSUMPTION-81; not in CR-04 unless the PM's scope log adds it, DL-622 (2) (d)) | In | +1.25 – 2.0 |
| UR-065 download of the skipped rows with a reason column (Should) | In, after the download above | +0.5 – 0.75 |
| **Q-44** e-mail addresses | A (assumed) | 0 |
| | **B** | **+2.0 – 3.0** (a second child table, editor, split, replace rule, preview, audit, migration) |
| | C | +0.5 |
| Q-45 name-conflict wording | A (assumed) or B | 0 |
| | C | +0.25 |
| Q-46 deleted Code | A (assumed) | 0 |
| | B | +0.75 – 1.0 (a "to restore" group, restore under the lock, audit, tests) |
| **Q-47** password at Confirm | A (assumed) | 0 |
| | **B** | **+0.5** (the existing `verifyStepUp`, a password field in the multipart reader, UI, tests) |
| | C | +0.5 – 0.75 |
| Q-48 Code spelling | A or B | 0 |
| Q-49 limits (field lengths only; the file size is settled at 1 MB, DL-624 (5)) | A or B | 0, as long as no limit passes the DB ceilings of section 2.1 |
| Q-50 label | A (assumed) | 0 |
| | B | +1.0 – 1.5 (every screen, message, test and the SPEC) |
| DL-624 rulings (1) to (6) | as ruled | 0: they replace or confirm rules already in the rows (header table, `CR04_CHECK_KIND`, the split test, the download's cell rule, the cap, the cross-test) |
| **UXQ-2** tick box before Import (ux-spec 0.40, UXA-5) | **A (drawn, recommended by the ux-expert)** | **0.** The box is one shadcn/ui checkbox in C4-8, shown only when the preview clears or removes something. The server's acknowledged-counts check (3.5) is in C4-7 whatever the answer, so A adds no server work |
| | B (no extra step) | 0 (the screen sends the counts without a box) |
| | C (the password) | The same as Q-47 B: +0.5 |

**Material to the size:** the recovery question DL-624 (7) (B +1.5 to 2.25, C +4 to 5.75, D +3 to 4), Q-44 (B) and Q-47 (B or C). The others change wording or tests only.

---

## 7. Risks and questions

### 7.1 Architecture risks (each one becomes a GitHub `architecture` issue)

| ID | Risk | Mitigation | Links |
|---|---|---|---|
| R-C4-1 | **A wrong file empties fields for many customers** ("Blank clears", "Excel replaces all phones") | A whole-file header check (a missing or duplicated required heading, or an unheaded column with data, refuses the file; DL-624 (1)); clears and phone removals shown per row with totals; one transaction; P11 re-check; backup before the first import (release note); the recovery path the delivery lead picks under DL-624 (7) (B, the download, recommended) | RISK-047; DL-622 (6) (b) to (g); DL-624 (1), (7) |
| R-C4-2 | **A partial confirm** | One transaction, set-based; an injected failure after each statement must leave the data identical; error mapping | RISK-047; AC-CR04-15 |
| R-C4-3 | **A zip bomb or a huge file takes down the single Windows process** | 1 MB cap while reading; the zip-directory pre-check; parsing in a heap-limited thread with a timeout | NFR-005 |
| R-C4-4 | **Contact data in a log, an error or CI** (a PostgreSQL `detail` quotes key values) | Fixed error codes; `detail` dropped; canary test on the log output; no committed `.xlsx`; workbooks generated in tests | RISK-048; DL-622 (6) (i) |
| R-C4-5 | **Vercel limits**: the 4.5 MB request and response caps; the function's duration | 1 MB upload; streamed preview; `maxDuration` 60; the web-host package CI smoke | ADR-021; h1-day1-readiness.md:40-41 |
| R-C4-6 | **CR-03's immutable snapshot picks up CR-04's personal data** if its builder selects `customers.*` | Binding on both CRs (DL-624 (6)): an explicit column list in CR-03's builder, and the cross-test added by whichever CR merges second, reviewed in its §9 (2) review | RISK-042; RISK-048; CR-03 R-C3-7; DL-624 (6) |
| R-C4-7 | **Rollback and roll-forward drift of phones**: edits made through the previous image only reach `customers.phone` | The dual write; the idempotent resync script in the runbook; the drop of `phone` deferred to a later release (TD-CR04-1) | DL-622 (6) (a) |
| R-C4-8 | **Migration order with CR-03 and H1**; a rehearsal of record taken too early | Timestamp after `master`'s head at merge; one migration PR open at a time; rehearsal of record after the last of the three | RISK-042; DL-622 (7) |
| R-C4-9 | **Lock hold time:** the import holds the Process Master table lock for the confirm (seconds), blocking hand edits of customers and Process Master changes meanwhile | Set-based writes keep it short; measured at 2,000 rows; imports are rare and Admin-only | PRF-01 |
| R-C4-10 | **Imported customers start at default rates** (BR-093, TR-016): quotations use defaults until the Admin sets real rates | A business risk the BA raised. The list shows "All default". No architecture change | TR-016 |

**Technical debt:** **TD-CR04-1**, the contract step: drop `customers.phone` and the dual write in the release after CR-04 has run on both set-ups (a GitHub `tech-debt` issue).

### 7.2 Question for the delivery lead: asked as DL-624 (7)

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
- **C:** B plus the `customer_change_values` table of section 3.7.
- **D:** a server-side "before" copy table, purge and an undo action. This is the option the design otherwise avoids (section 3.5, option C).

No other question goes to the delivery lead from this note. The rest are Q-43 to Q-50.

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
| I-8 | product-manager | Size for the PRD and release-plan re-plan: **13.75 to 21.5 days, likely 16.75** (r3: +0.25 for confirm idempotency; it was 13.5 to 21.25, likely 16.5, in the PM's PRD 0.75 and release plan 0.67), two developers about 8 to 12 working days, plus the deltas of section 6.3. The recovery question DL-624 (7) adds 0 (A), 1.5 to 2.25 (B), 4 to 5.75 (C) or 3 to 4 (D). CR-04 competes with H1, CR-03 and the first update for lanes (RISK-046) | Open |
| I-9 | ux-expert (SCR-28, ux-spec 0.40 item (3)) | The server refuses a confirm when its re-check would clear or remove **more** than the preview showed, or when the acknowledged counts differ from the preview (409 `IMPORT_PREVIEW_CHANGED`). **Fewer** is expected when rows became P11 since the preview: the confirm goes ahead for the good rows (BR-084, BR-096), and the result shows applied totals beside previewed totals and lists the P11 rows. A replayed confirm answers the first result marked as replayed (3.6, step 3.1a). The screens' wording for "counts differ" and for a replayed result should follow this | Open |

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
| FR-133 (UR-067) audit | 3.7; C4-3, C4-7 |
| FR-134 (UR-068) download | 3.9; 6.3 (Should) |
| FR-135 (UR-069) nothing more for Lead and Engineer | 4.3; C4-9 |
| DR-016 to DR-018 | 2.1, 2.2, 3.5, 3.7 |
| TR-012 to TR-016 | 2.4, 5 (generated rehearsal), C4-11 (release note), 7.1 R-C4-10 |
| DL-622 (6) (a) to (n) | (a) 2.4, 2.5; (b) 3.3; (c) 3.4; (d) 3.4; (e) 3.4; (f) 3.6; (g) 3.6, 7.2; (h), (i) 3.8; (j) 3.5; (k) 3.1, 4.3; (l) 3.9; (m) 3.4; (n) 2.2, 3.4 |

## 9. Changes to other architecture documents

**None in this commit.** The CR-03 precedent applies: architecture sections 5.1, 6, 8 and 10, the ADR-012 boundary line and **ADR-023** are written with the first CR-04 story (row C4-11), after the delivery lead's answers, so that the architecture does not describe an unapproved design. The ADR number ADR-023 is reserved here.

**r4 (DL-645):** `architecture.md` has no CR-04 section today and does not describe an import reader, so it is not changed in this commit either. When row C4-11 writes ADR-023, the ADR-012 boundary line ("two ExcelJS boundaries: write and read") and architecture sections 5.1 and 8, each states master's DL-645 (5) reader condition word for word, as in section 3.3.1, with the esbuild external note (DL-644).
