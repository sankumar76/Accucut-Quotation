# ADR-023: Customer import: stateless preview and confirm

| Field | Value |
|-------|-------|
| Status | **Accepted (2026-12-28; QLT-04 of the final CR-04 quality review).** Finalise items 2, 4 and 6 are closed against the merged code (`fb3d4c33`, `bf9b3a34`) and the delta reviews AQP-583 delta-10, AQP-584 delta-4 and AQP-585 delta-3 (see "What is finalised against the drafts"). The migration's final name is `20261222120000_customer_master_details`. Decisions 11 and 12 bind. Amended 2026-12-28 by AQP-693 (DEF-248): decision 2 gains the merged-cells refusal, and decision 11.2 drops the rate row-count check that was never built (QLT-02). Earlier: Proposed, design final (2026-12-15) |
| Date | 2026-12-13; finalise item 8 closed 2026-12-14 (decision 11); 2026-12-15 decision 12 (the confirm's previewed totals, AQP-584 assumption 1: 12.1 decided, 12.2 proposed); 2026-12-15 later: 12.2 decided as option A by the delivery lead, 12.1 revised, design final; 2026-12-15, third: decision 12.3, three rulings on the 14.03 and 14.04 reviews (SQR-585-04 the download entry's transaction, SQR-584-05 the two clocks, SQR-584-06 a row the preview showed as a problem), with decisions 1, 5, 12.2.3 and 12.2.6 amended in place; 2026-12-15, fourth: 12.2.2 records the SQR-583-72 ruling (review is the control for the golden digests; the base-branch CI check is post-G8, GitHub #1117); 2026-12-28: Accepted (QLT-04), decision 2's merged-cells exception (AQP-693, DEF-248, approved by the DL) and decision 11.2 matched to the code (QLT-02) |
| Deciders | solution-architect (+ Santhosh, the delivery lead, through DL-735 to DL-741, DL-743, DL-744, DL-748 and DL-754, and the delivery lead's decision of 2026-12-15 on 12.2, relayed by the coordinator; master's rulings DL-624, DL-645 (5), DL-742, DL-746, DL-747) |
| Related | FR-123 to FR-140 (FR-136 Later); NFR-037 to NFR-041; NFR-002, NFR-004, NFR-005; ADR-008, ADR-009, ADR-012, ADR-017, ADR-018, ADR-021; CR-04, EPIC-14 (Jira AQP-581), story 14.05 (AQP-586, sub-task AQP-635) |

**Source of the design.** The CR-04 sizing note r7 (`docs/04-architecture/cr04-customer-master-sizing.md`, on the records branch, not yet on `master`) holds the full design, the evidence and the size. This ADR records the decisions in it that are expensive to reverse. Where the two differ, this ADR governs once it is Accepted. Decision records are cited by ID (DL-nnn), because the decision log entries after DL-383 are not on `master` yet. ADR-022 is reserved for CR-03.

**Data rule.** Every example here is invented (Code `EXPUMP`, "Example Pumps Pvt Ltd", numbers like `00000 00000`). The delivery lead's customer workbook is not opened, quoted or located in this ADR. Its format facts come from DL-738 and DL-744, which recorded them from a values-free script read.

## Context

CR-04 (DL-622, as narrowed by DL-734) gives the Admin the full customer record: Code, Name, Type, Address, State, Pincode, Country, any number of phone numbers, one e-mail address and GSTIN, next to the rates. The Admin can edit it by hand on the customer page, load or refresh the whole list from an Excel file, and download the current list in the delivery lead's own format.

The forces that shape the import:

- **Two set-ups, one code path (ADR-021).** On the Windows server the portal is one process. On the H1 web host (Vercel) a function refuses a request body over 4.5 MB and a non-streamed response over 4.5 MB, and the next request may reach another instance. Nothing can be kept in process memory between two requests.
- **Nothing is kept (DL-622 (6) (j), NFR-041).** An uploaded file is never stored on disk or in the database, and the preview holds nothing on the server.
- **A wrong file can do wide damage (RISK-047, R-C4-1).** An empty cell clears a field, and a Mobile cell replaces all of a customer's numbers. The Admin must see every clear and every removed number before anything is written, and the write must be all or none.
- **An uploaded archive is untrusted input.** The exceljs dependency tree carries unzipper, which had a Zip Slip advisory (GHSA-2756-j7rr-9464, unzipper 0.12.3 and below). Today's export only writes workbooks, so it was not reachable (DL-643 (a)). A reader of uploaded workbooks could reach it. A zip bomb could also take down the single Windows process.
- **The password at Confirm (DL-739).** Master ruled that the step-up check comes first, before the preview token or the file is examined. That departs from the general refusal order of architecture section 6.
- **The format of record (DL-738, DL-744).** The download must match the delivery lead's workbook exactly, and the import must never refuse a file for its styling.
- **Recovery is "Download first" (DL-735).** No undo and no stored old values. A wrong import is put right by importing the copy downloaded before it.
- **Restore by import (DL-740)** and **the file's Code spelling (DL-741)** are the delivery lead's choices.

## Decision Drivers

- **NFR-037:** preview and confirm of 2,000 rows each within 10 s, and the 186-row first import within 5 s, measured as server work only (decision 9).
- **NFR-038:** 1 MB and 2,000 rows per file; 10 phone entries per customer; the field limits of ASSUMPTION-87, in the application only.
- **NFR-039:** all good rows or none; a repeat of the same file changes 0 rows; the migration is expand-only, so the previous image runs on the new schema.
- **NFR-040:** Admin only, checked before the body is read; the password before the file and the token; no new field reaches a Lead or an Engineer (NFR-002, ADR-008).
- **NFR-041:** no cell value and no password in a log, an error, CI output or an audit detail; nothing kept between preview and confirm; the preview stops working 30 minutes after it is made.
- **Both set-ups:** one code path for the Windows server and the web host (ADR-021).
- **Simplicity:** no new table for previews, no clean-up job, no new secret, no new dependency.

## Considered Options

The main decision is where the preview lives between the two steps.

### Option A — Stateless: the preview returns a signed token; Confirm sends the same file and the token; the server proves the file unchanged by SHA-256 and reads it again
- Pros: nothing is stored on either set-up, and nothing needs cleaning up. It works on many function instances and on one process. The confirm body is bounded by the same 1 MB cap. The token holds no customer value.
- Cons: the file is read twice, about 1 s each in the thread. The browser must keep the `File` object between the steps. The business rule BR-082 ("the file is not read again") needs its wording changed to "the same file, proven unchanged" (sizing issue I-6).
- Cost / effort: low; inside rows C4-6 and C4-7 of the sizing.

### Option B — Stateless: Confirm sends back the parsed rows as signed JSON
- Pros: no second parse.
- Cons: at 2,000 rows with long values the JSON can pass the web host's 4.5 MB request limit. It signs a much larger payload for no gain, and the confirm would trust rows the browser held.
- Cost / effort: low, but fails a hard limit on the web host.

### Option C — A server-side preview table with a 30-minute expiry
- Pros: a familiar pattern; no second upload.
- Cons: it keeps contact data in the database, against DL-622 (6) (j). It needs a clean-up job on both set-ups (a worker task on Windows, a scheduler entry on the web host) and adds a table to the data move.
- Cost / effort: medium, and adds two moving parts.

### Option D — The preview held in process memory
- Pros: simplest on one Windows process.
- Cons: fails on the web host, where the next request may reach another instance, and is lost on a restart.
- Cost / effort: low, but fails ADR-021.

## Decision

**We will use Option A: a stateless preview with a signed token, and a confirm that re-reads the same file.** The decisions below complete it. Each names the sizing section it comes from.

### 1. The token (sizing 3.5)

- HMAC-SHA-256 over `{ v: 1, previewId, actorId, fileSha256, previewedAt, expiresAt, clearedFields, removedNumbers, restored }`.
- The key is derived with HKDF from the existing `AUTH_SECRET`, label `accucut/cr04-import-preview`. **No new secret** on either set-up.
- `previewId` is a random UUID made at the preview. It is the confirm's **idempotency key**.
- `previewedAt` is the **database's** `now()` at the preview. **(Amended 2026-12-15, decision 12.3.2: this does not make the comparison with `customers.updated_at` one clock. The import, the soft delete and the audit write the database's clock, but the hand edit and the hand add write the application's, because Prisma fills `@updatedAt` and `@default(now())` on its own writes. The margin of 12.2.6 absorbs the difference within a stated bound.)** `expiresAt` is `previewedAt` plus 30 minutes (ASSUMPTION-84, NFR-041).
- `clearedFields`, `removedNumbers` and `restored` are the preview's totals, so the server, not the browser, holds what the Admin was shown.
- The token is integrity, not secrecy, and holds no customer value. The browser keeps the `File` in memory only, never in `localStorage` or IndexedDB.
- **Amended 2026-12-15 (decision 12.2):** the claims gain `intents`, one letter per row naming the action the preview showed, and `v` becomes 2. The token is then at most 4 KB at 2,000 rows. The previewed totals of 12.1 are derived from it.

### 2. The reader, and master's reader condition (sizing 3.3, 3.3.1)

**Master's condition, DL-645 (5), word for word. It binds the import's reader and the import's PR:**

> "CR-04's Excel import must read uploaded workbooks only through unzipper 0.12.4 or later (the exceljs override), or through a reader not exposed to GHSA-2756-j7rr-9464. It must never extract an uploaded archive to disk, and Stage 7 must be green on the import's PR."

How the design meets it (the architect's reading of exceljs 4.4.0; **to be confirmed in row C4-5's first commit**):

- **The reader is `workbook.xlsx.load(buffer)`, in memory.** In exceljs 4.4.0 that call opens the zip with JSZip, not unzipper. exceljs uses unzipper only in its streaming reader, `stream.xlsx.WorkbookReader`. **The import must not use the streaming reader, and no `src` file may import `unzipper` directly.** A later change that needs either goes through the override (0.12.4 or later) and comes to master first. The override (`"unzipper": "0.12.4"` inside the `exceljs` entry of `package.json`'s `overrides`, from #1017) stays either way, because the export's tree still holds unzipper.
- **Nothing touches the disk.** The body is held in memory under the 1 MB cap. The zip-directory pre-check reads the end-of-central-directory record of the buffer and extracts nothing. The thread receives the buffer, not a path. No temporary file, no `Extract`, no `fs` write on the import path.
- **Stage 7** (`npm audit --omit=dev --audit-level=high`) must be green on the import PR's own run. It also covers JSZip, so a future JSZip advisory stops the PR the same way.
- **The esbuild external (DL-644).** unzipper 0.12.4 holds a literal `require('@aws-sdk/client-s3')`, an optional peer that is not installed, so the export-thread bundle marks `@aws-sdk/client-s3` external (`scripts/lib/export-worker-bundle.ts` and the `New-EsbuildBundle` line in `scripts/package-windows.ps1`). The import parses in that same thread, so it inherits the external. **If the import ever runs in a separately bundled thread or worker entry, that bundle needs the same external**, with the same comment naming the advisory, and the change comes to master first (DL-644 (1)).

The reader's other rules:

- **Parse in the existing export thread** (ADR-017's pool of 2 places), as a new task kind "read customer workbook", with a heap of 256 MB and a timeout of 30 s. A zip bomb whose directory lies ends only that thread, never the portal process. A busy pool answers 503 with `Retry-After`, as an export does.
- **Whole-file checks, each refusing the whole file before any preview:** the 1 MB body; not a zip archive by content (a `.csv` or an `.xls` sent past the browser); the zip layout (strict) and its directory (at most 20 MB declared uncompressed and 64 entries); the running inflate cap (at most 20 MB really inflated); a workbook that does not open; no sheet `Customer Master` (compared without regard to capital letters or surrounding spaces); the header rule below; no data row, or more than 2,000. **The order, the codes and the words are decision 11.3**, which governs where this line and the sizing differ.
- **The header rule (BR-091 with DL-624 (1)'s two additions; DL-622 (6) (b) as amended).** All 11 headings are required, matched in any column without regard to capital letters or surrounding spaces. A missing or duplicated required heading refuses the file. A column without a heading that holds data refuses the file. An extra headed column is ignored and named in the preview. The only synonym is `Customer Short Name` for `Customer Code`, on input only.
- **Cells are read from `cell.value`, never from the displayed text (DL-738 (c)).** A number cell becomes whole-number text (`String(n)` for a safe integer), so a `#,##0` cell gives no commas. A negative, fractional or unsafe number in Pincode or Mobile is problem row P10. A text cell is kept as typed, leading zeros included. A hyperlink cell gives its text, never its `mailto:` target. A formula cell gives its stored result, or P10 without one; the portal never calculates.
- **The import never refuses a file for its styling (DL-738 (b)):** widths, fonts, fills, borders, autofilter, gridlines, frozen panes, row heights, number formats, column order or other sheets.
  - **Exception: merged cells (2026-12-28; AQP-693, DEF-248; approved by the DL on 2026-12-28; QLT-01 of the final CR-04 quality review).**
    - **Why.** ExcelJS gives every cell of a merged range the top-left cell's value (`MergeValue` in `exceljs/lib/doc/cell.js`). The reader reads `cell.value`, so a merge copies one value into every cell it covers. A sideways merge put Address text into State, and a downward merge gave many rows one value. That would propose field changes the Admin never typed.
    - **The rule.** A workbook with a faulty merged range (defined under "Where it sits": any merge across two or more columns of the heading row (row 1), or any merge that touches one of the 10 data columns, in row 1 or below) is refused as a whole file before any preview: 422 **`IMPORT_MERGED_CELLS`** (the name in ux-spec 0.94, confirmed here). A merge that lies in one column only, and only in S.No or in an ignored column, is still ignored.
    - **What the refusal carries.** Only the merged ranges, as cell positions, never a cell value (NFR-041). `ranges` holds at most the first five, as A1 ranges (`E3:F3`), ordered by top row and then left column. `count` is the number of faulty ranges, for the words "and 3 more".
    - **Where it sits.** It is step 6b of decision 11.3, after the sheet is found and **before** the header rule's 7a and 7b. A merged range is a fault when (a) it starts in row 1 and spans two or more columns, wherever it starts: Excel keeps only the first cell's text, so such a merge always hides a heading cell; or (b) it covers a data column, in row 1 or below. A column is a data column when its row-1 cell, read through any merge, holds one of the ten data headings or the synonym. A merge that lies in one column only, and only in S.No or a column with no data heading, is not a fault. Step 6b runs before 7a and 7b, so a merged heading always gives `IMPORT_MERGED_CELLS`, never "heading missing" or "heading twice", as ux-spec 0.94 requires. (Amended 2026-12-28, AQP-693: (a) was added so that a merge such as `A1:B1`, which starts in S.No and hides the Customer Code heading, is refused too; before it, that file fell through to "heading missing".)
    - **Effects elsewhere.** The download never merges, so the round trip is unaffected. **AQP-583 AC-3** ("the header rule decides, never styling") gains the same exception. The Jira story text is the scrum-master's and product-owner's to amend, and the refusal's words are the ux-expert's.

### 3. The password first: an exception to architecture section 6's general order (sizing 3.1, 3.6.1; DL-739)

**Master's rule (DL-739):** "the step-up check comes FIRST, after the session and role checks and before the preview token and the file are examined. Nothing in the uploaded file is parsed, and nothing is written, until the password is verified."

**This is a stated exception to architecture section 6's general order** ("401, then 403, then 400 or 422 for the body's shape, then 404, then 409, and only then a 422 that depends on the value sent"; QLT-02 of AQP-130, DL-142), and to the order of every other step-up action, which checks its target first and the password last. **The refusal order on `POST /api/v1/customers/import/confirm` is:**

1. 401, no session;
2. 403, not the Admin (`withRoute` and the route manifest, before any byte of the body is read);
3. 400 `MALFORMED_UPLOAD` (decision 11.1) if the body does not begin with a well-formed `password` part, or 413 if the declared length is over 1 MB; **no step-up attempt is counted**;
4. the step-up: 422 `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED`, the same answers, the same shared `stepup` key and the same lockout (5 failures, then a block) as every other step-up action;
5. only then the rest: the rest of the body, the token, the file's SHA-256, the acknowledged counts, the parse and the re-check (409 `IMPORT_PREVIEW_EXPIRED`, 403 for another Admin's token, 409 `IMPORT_FILE_CHANGED`, 409 `IMPORT_PREVIEW_CHANGED`, 409 `IMPORT_CONFLICT`).

Why: the cheapest and least revealing check runs first, so a session left open learns nothing about the file or the token, and causes no parsing work, without the password.

**How the reader gets the password first (Option A of sizing 3.6.1).** The request is `multipart/form-data` with three parts in a fixed order: `password` (text, no filename), `acknowledged` (text, a small JSON object), `file`. Browsers serialise a `FormData` in the order its entries were appended. A new function, `readLeadingTextPart(body, boundary, { name: 'password', maxBytes: 8_192 })` in `src/server/http/upload.ts`, reads the stream only until the end of the **first** part, within 8 KiB. It requires the body to start with the delimiter (no preamble), the part to be `form-data; name="password"` with no `filename`, and the value to be valid UTF-8 (a fatal decoder). Anything else is 400 `MALFORMED_UPLOAD`, the stream is cancelled and no attempt is counted. Then `verifyStepUp(caller, password)` runs. **On a failure the stream is cancelled: the rest of the body is never read, the token is never read and the file is never parsed.** After a pass, the rest of the body is read under the same 1 MB cap counted from the first byte, and the platform parser must agree with the first-part reader: exactly three entries in order, the `password` equal to the verified one. Otherwise 400 and nothing is written (risk R-C4-11).

Rejected: the password in a header (proxies and platforms log headers); a separate step-up request returning a token (a new mechanism no other step-up action has, against ADR-009); parsing the whole body with `formData()` before the check (against the letter of DL-739).

**The password never enters a log, the audit or an error.** It is passed to `verifyStepUp` and to the agreement check only. `MalformedUploadError` has a fixed message. The step-up log lines hold the user ID and request ID only. No audit entry is written for a failed password. On the screen the password lives in component state until the answer, never in the URL or in storage.

**What it does not cover.** The preview route has no password (DL-739 puts it at Confirm). An open Admin session can preview a file, which shows only values that session can already see on the customer page or by downloading the list. Nothing is written without the password.

### 4. The confirm: one transaction, idempotent per preview (sizing 3.6)

After the password and the token, file and counts checks, the file is re-read and re-planned in the thread, then **one transaction** (budget: `maxWait` 5 s, `timeout` 30 s, statement timeout 30 s for this transaction only; the runner gains an optional per-call budget):

1. **Locks in the order every customer writer uses (PRF-01):** the Process Master table lock first, then `SELECT … WHERE id = ANY($1) ORDER BY id FOR UPDATE` on the matched customers. The lock query does not filter on `deleted_at`, so restore rows are locked too.
2. **Idempotency.** Under the lock, look for this preview's summary entry: `event = 'customer.import.confirmed' AND object_id = previewId AND actor_id = $actor AND created_at >= previewedAt` (served by `idx_audit_log_actor_id`). If it exists, nothing is written and the first result is answered again, rebuilt from that entry, with `replayed: true`. No preview table and no idempotency table are added.
3. **Re-check every good row against the database as it is now (BR-096).** A row whose customer was deleted, restored or changed (`updated_at` later than `previewedAt`), or an add whose Code or Name has been taken, moves to the skipped list as **P11**. Any phone change bumps `customers.updated_at` in the same transaction, which this check relies on.
4. **The counts check.** The plan's totals of fields cleared, numbers removed and customers restored must not **exceed** the token's, and every cleared field must be one the preview showed for that row; otherwise 409 `IMPORT_PREVIEW_CHANGED` and nothing is written. Lower totals are expected when rows became P11 and do not refuse. The request's `acknowledged` counts (the tick box of DL-743) must equal the token's when they are not both 0. **(2026-12-15: the clause "every cleared field must be one the preview showed for that row" is met and enforced by decision 12.2.3, through the same bytes, the same rules (`v`), the same action per row (`intents`) and a customer unchanged since the preview. A row that fails any of these is skipped as P11. Before 12.2 the clause could not be checked with the claims of decision 1 and was not built at `f8d44ce7`. The totals check above stays, as a tripwire for a writer that does not bump `updated_at`.)**
5. **Set-based writes,** about eight statements whatever the row count: inserts for adds and their default rates (decision 11.2); one update for active customers (with the legacy `phone` dual write); **one restore statement** (`SET deleted_at = NULL, …` where `deleted_at IS NOT NULL`), whose row count must equal the restore rows or the whole transaction rolls back with 409 `IMPORT_CONFLICT`; a delete and insert of `customer_phones` for the changed owners; `recordMany` for the audit (ADR-018). Rates are never written by an update or a restore.
6. **Commit, or roll back on any error.** Database errors map to fixed codes, and PostgreSQL's `detail`, which quotes key values, is dropped.

### 5. Audit events (sizing 3.7; DL-735, DL-740, DL-742)

The event registry (`src/server/services/audit-events.ts`; architecture section 8) gains three events. None keeps any value except the Code and the Name that label a customer entry (DL-742).

| Event | `object_type`, `object_id` | Written by | State |
|-------|----------------------------|------------|-------|
| **`master.restored`** | `customer`, the customer's ID | The confirm, one per restored customer, in its transaction | The Code and the Name, `details` (the field names the file changed, possibly empty), `via: 'import'`. SCR-16 words "Restored by import" |
| **`customer.import.confirmed`** | `customer-import`, the token's `previewId` | The confirm, one per run, in its transaction | The file name (path stripped, control characters removed, at most 100 characters); the counts, restored included; the previewed and applied totals of fields cleared and numbers removed; the Codes of the restored customers; per skipped row the row number, the Code and the reason codes. It is the idempotency record of decision 4. **Its "previewed" part is every previewed total, from the verified token (decisions 12.1 and 12.2.5; from 2026-12-15 morning until 12.2 was decided, it was the three counts only)** |
| **`customer.list.downloaded`** | `customer-list`, a fresh UUID per download | The download, **in the transaction of the read it describes**, committed before the file is returned. The transaction stays open while the export thread builds the file. A failure of the entry or of the commit is 503 with `Retry-After`, with no entry and no file. **(Amended 2026-12-15, decision 12.3.1; until then this cell said "in its own short transaction", which architecture section 6 and its static check do not allow)** | Who (the actor), when (`created_at`), the row count and the file name (date and time only). No Code, name or other value |

The existing customer events change shape, not name: `master.created` and `master.edited` replace today's `contact: [...]` with `details: [...]`, exactly nine field names (`shortName`, `customerType`, `address`, `state`, `pincode`, `country`, `email`, `gstin`, `phones`) mapped one to one to the SCR-16 words. The legacy `contact` key stays readable. An add made by the import carries the optional key `via: 'import'`. Not audited: a preview (it writes nothing) and a failed password.

### 6. The import origin line on SCR-27: read from the audit, with a new index, and no column (sizing 4.4)

The customer page shows "Added by an import on …" or "Brought back by an import on …" until the customer is next changed.

- **Source: the customer's latest audit entry.** The page reads one row:
  ```sql
  SELECT event, after, created_at FROM audit_log
  WHERE object_type = 'customer' AND object_id = $id
  ORDER BY created_at DESC, id DESC LIMIT 1
  ```
- **Shown** when that entry is a `master.created` whose state has `via: 'import'`, or a `master.restored`. The time is the entry's `created_at`, in IST.
- **Hidden** by any later entry for that customer: a hand edit, a reset, another import's update, or a Process Master default change applied to that customer (the default-propagation service writes one `master.edited` per customer it moves).
- **No new column** (`imported_at`, `origin`). The audit is append-only and is already the record of who, when and how, so a column would duplicate it, could drift from it, and would need its own clearing rule.
- **A new index, `idx_audit_log_object`,** in story 14.01's one CR-04 migration:
  ```sql
  CREATE INDEX "idx_audit_log_object" ON "audit_log" ("object_type", "object_id", "created_at" DESC, "id" DESC);
  ```
  `audit_log` has only the time index and the actor index today, and neither serves "the latest entry of one object". With the index the read is one index probe. It is an expand step, so the migration stays expand-only (DL-746 (6)), and the previous image ignores it. Building it takes a SHARE lock on `audit_log` for seconds at the expected size. **Before the migration PR is marked ready, the owner of the shared migrations reads the row count of `audit_log` on each set-up (a count only).** Above about one million rows the owner and the architect decide how it is built (for example `CREATE INDEX CONCURRENTLY` in its own migration file, checked against Prisma's `migrate deploy`), and nobody applies the draft to a persistent database to find out (DL-746 (4)).
- **Who reads it.** The page is Admin only, and the entry holds only the Code and the Name, so no new confidentiality path opens. The repository selects the three columns explicitly.

### 7. The download and the format of record (sizing 3.3.2, 3.9; DL-735, DL-738, DL-740 (3), DL-744)

`GET /api/v1/customers/export`, Admin only, **active customers only** (`deleted_at IS NULL`), every importable field and all phone numbers, never rates, one explicit-select query. It is built in the export thread and streamed through the existing file response. The file name is `Customer-Master-<YYYY-MM-DD>-<HHmm>.xlsx` in IST, with no customer value. `Cache-Control: no-store`. **There is no separate template file: the download is the template**, and with no active customers it is the header row only.

**The exact format of record (DL-738 as completed by DL-744). One pure constant, `CUSTOMER_SHEET_FORMAT` in `src/lib/masters/`, is the single source for the writer and the read-back test.**

| Point | Value |
|-------|-------|
| Sheet | One sheet, named `Customer Master` |
| Header | Row 1 |
| Row height | **Every written row, the header included: 24.9, with a custom height** (the sheet default is 14.4, so each row sets it). With no customers, the header row only |
| Autofilter | `A1:K<last row>`; `A1:K1` with no customers |
| Other | No merged cells; gridlines on; no frozen panes |
| Columns, headings and widths (stored `<col width>` values, full precision, each with a custom width) | A `S.No` 5.44140625 · B `Customer Code` 15.109375 · C `Customer Name` 53.109375 · D `Customer Type` 20.109375 · E `Address` 72.5546875 · F `State` 15.88671875 · G `Pincode` 11.44140625 · H `Country` 18.88671875 · I `Mobile` 38 · J `Email` 41 · K `GSTIN` 29 |
| `bestFit` | On A, B, D, G, H, I, J and K in the original. **Recorded, not an exact point** (DL-744): the writer may set it at no cost; the test does not require it |
| Header cells | Cambria 10, bold, white `FFFFFFFF` on a solid fill `FF4A7085`; centred horizontally and vertically; thin border on all four sides with no colour set (automatic); wrap off |
| Data cells | Cambria 10, **explicit ARGB `FF000000`** (not automatic); centred horizontally and vertically; thin border on all four sides with no colour set (automatic); wrap off. **Every cell A to K of every data row carries the data style, empty cells included** |
| Number format | General on every cell. The original's five `#,##0` Mobile cells have no counterpart, because Mobile is written as text |
| Cell types | S.No as number cells 1 to n, in the list's order (by name). **Pincode and Mobile as string cells.** Every other field as a string cell or an empty cell. Mobile is the phone list joined with `", "`. Only the canonical headings are written, never the synonym |
| Never written | A formula, hyperlink or rich-text element. A value beginning `=`, `+`, `-` or `@` is a plain string cell, which Excel opens as text; no `'` prefix is added, because it would break the round trip (DL-624 (4)) |
| Workbook properties | `creator` and `lastModifiedBy` are a fixed product name, never a person's name |

**Input is not held to this format** (decision 2): the import follows the header rule only.

**The round trip (FR-140, DL-738 (d)).** An invented workbook shaped like the record is imported, downloaded, **read back with ExcelJS** against every point above, and imported again unchanged: the preview shows 0 to add, 0 to update, 0 to restore, 0 problem rows, 0 fields cleared, 0 numbers removed. A customer deleted by hand and then found in an older download shows under "to restore".

### 8. Limits on both set-ups (sizing 3.2)

| Limit | Value | Why |
|-------|-------|-----|
| Upload body | 1 MB, enforced while reading (`readBodyWithin`); 413 with a message that gives the limit and says to split the file | The web host refuses bodies over 4.5 MB; one limit and one message serve both set-ups (DL-624 (5)) |
| Declared uncompressed size | At most 20 MB in total and 64 entries in the zip directory | A cheap pre-check before ExcelJS reads anything, behind a strict layout check, with the running inflate cap after it (decision 11.3, steps 3 and 4); no new dependency |
| Parse | The export thread, heap 256 MB, timeout 30 s | A lying zip directory ends the thread, not the process |
| Data rows | 2,000; over it the whole file is refused | Bounds the preview, the confirm and the audit batch |
| Preview answer | Streamed JSON, `Cache-Control: no-store`, never logged | A 2,000-row preview with old and new values could pass the web host's 4.5 MB response cap; streamed answers are exempt |
| Function | `maxDuration = 60` and `runtime = 'nodejs'` on both import routes | Parsing is under 1 s and the confirm is set-based |
| Confirm transaction | `maxWait` 5 s, `timeout` 30 s, statement timeout 30 s, this transaction only | The default 10 s is too tight to guarantee 2,000 rows through the web host's pooler |

### 9. How NFR-037 is measured (sizing 5.1)

The figures stay **10 s for 2,000 rows and 5 s for the 186-row first import**, for the preview and for the confirm, and they are measured as follows:

1. **What the clock measures: the server's own work.** The route's time from the handler's start to the last byte of its answer (the streamed preview, or the confirm's result), **minus the time spent waiting for request bytes**, which the body readers (`readBodyWithin` and the leading-part reader) add up. So the upload over the Admin's own line is excluded, and the password check at Confirm is included.
2. **One timing line per request:** the route, the row count and the milliseconds. No value and no file name (NFR-041).
3. **The measure of record: the Windows target, at the generated rehearsal** (row C4-12, story 14.05 AC-3). A generated 2,000-row file and a generated 186-row file of invented data are each previewed and confirmed three times, with the browser on the same network as the server. **The figure of record is the slowest of the three runs**, and each must be within 10 s and 5 s.
4. **CI records the time and does not gate on 10 s.** The 2,000-row integration test (also through PgBouncer in transaction mode) and the web-host package job log the same timing line and **fail only above the 30 s transaction budget**. Shared runners vary too much for a 10 s assertion, and the package job runs against CI's PostgreSQL, not the web host's database.
5. **On the web host** the same smoke runs, with the same "slowest of three" rule, on an H1 database that holds no customer data, never the live one. Until H1 has such a database, NFR-037 is verified on the Windows target only, and the release note says so.

### 10. What stays as it is

- **The migration** is one expand-only file (story 14.01): five nullable unbounded `TEXT` columns on `customers`, the `customer_phones` table (grants `SELECT, INSERT, UPDATE, DELETE` to `accucut_app`, with `TRUNCATE` revoked), a copy of today's `phone` into phone entries, and `idx_audit_log_object`. `customers.phone` is kept and still written (the dual write), so the previous image shows every number. No column is bounded in the database (Q-49 stays out, DL-736). Dropping `phone` is TD-CR04-1, a later release.
- **The migration order** follows DL-746: a draft PR that carries a migration is not "open"; it is never applied to a persistent database; it is re-stamped before it is marked ready and again just before merge.
- **Pages.** `/masters/customers/new` (the Add page) and `/masters/customers/[id]?edit=1` (the existing page, opened in its edit state); a static segment wins over `[id]`, and IDs are UUIDs. `/masters/customers/import` is a static page too. All are `ADMIN_ONLY` in the route manifest.

### 11. Finalise item 8: the malformed upload, the rates of an add, and the preview's refusal order (2026-12-14)

Read from the 14.02 draft (AQP-583) at `aadd1be7`: the preview route, `src/server/http/upload.ts`, `with-route.ts`, `problem.ts`, `src/lib/masters/customer-import-zip.ts`, `src/server/export/inflate-within-budget.ts`, `read-customer-workbook.ts` and the import service. The words are ux-spec 0.48 (SCR-28, sections 0.11.8 and 0.11.13, on the records branch); the state names are the mock-up's (`SCR-28.html#state=<name>`).

#### 11.1 400 `MALFORMED_UPLOAD`

- **Mechanism: one flag on the shared upload reader.** `withRoute`'s `upload` option gains `malformedIsUpload: true`. With it, a `MalformedUploadError` from `readUpload` is answered **400 `MALFORMED_UPLOAD`**, title `We could not read the upload.` (`malformedUploadProblem` in `problem.ts`). Without it the answer stays 400 `MALFORMED_REQUEST`, so the picture upload (STORY-05.07) is unchanged. **Only the two import routes set it.** No other route needs its own code, and one that does comes to the architect first.
- **At Confirm (story 14.03)** the three-part body is read by `readLeadingTextPart`, and then the agreement check runs (decision 3). Both throw the same `MalformedUploadError`, and the route answers it with the same `malformedUploadProblem`. 14.03 can reach that problem through the flag or by calling the builder directly. Either way, **no `MalformedUploadError` on an import route is ever answered `MALFORMED_REQUEST`**, and a 400 at Confirm counts no step-up attempt (decision 3, step 3).
- **What it means.** The request is not one well-formed multipart upload. Any of these gives 400:
  - the content type is not `multipart/form-data`;
  - `Content-Length` is not a plain number;
  - the body is cut short or does not parse;
  - the form holds anything other than exactly one file part named `file`. At Confirm, anything other than `password`, `acknowledged` and `file`, in that order.

  At that point the server has taken no file out of the body, so nothing of the file has been examined.
- **How it differs from `IMPORT_FILE_UNREADABLE`:**

| | 400 `MALFORMED_UPLOAD` | 422 `IMPORT_FILE_UNREADABLE` |
|---|---|---|
| What failed | The **request**: no single file could be taken out of the body | The **file**: one file arrived whole and within 1 MB, but it cannot be opened as a workbook |
| Usual cause | A browser, proxy or crafted client. The portal's own page builds the form, so a real Admin almost never sees it | The file is not a zip, has an ambiguous or damaged zip layout, is over 20 MB unpacked or has more than 64 entries, is protected with a password or has no worksheet, or the reading thread ran out of heap or time |
| Raised by | `readUpload` (at Confirm, `readLeadingTextPart` and the agreement check), inside `withRoute`, before the handler | The import service and the thread's reader (`customer-import-zip.ts`, `inflate-within-budget.ts`, `read-customer-workbook.ts`) |
| Status class | 400: the request's shape (architecture section 6) | 422: a well-formed request whose file is refused |
| Body | Fixed title; no `refusal` member | `refusal: { code: 'IMPORT_FILE_UNREADABLE' }` and nothing else |
| Screen | State `malformed` ("Upload not readable"): `We could not read the upload. Choose the file again, then press Preview import.` The file is cleared. At Confirm: `Import failed` | State `rejopen` ("File rejected: could not open"): `This file cannot be imported.` `We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again. No customer was read and nothing was changed.` |
| Says which cause? | No | No. One sentence covers every cause; it never names the cause or a limit |

Neither answer carries a cell value, a file name or a password (NFR-041).

#### 11.2 The rates of a customer the import adds

- **The file has no rate column, and the import never reads, sets or changes a rate.** Each customer the confirm adds gets **one `customer_rates` row per Process Master item, at that item's `default_value`**. This is the hand Add's rule (SPEC section 4.2 rule 1; `createCustomer` in `customer-repository.ts`).
- **The defaults are read at the confirm, never at the preview.** They are read inside the confirm's transaction, after the Process Master table lock (decision 4, step 1).
  - A default changed between the preview and the confirm reaches the added customers at its value at the confirm. That is neither a P11 nor a 409, because the preview never shows a rate.
  - The lock makes an item added, or a default changed, during the confirm wait, so an add cannot miss an item's rate. The hand Add takes the same lock for the same reason.
- **One set-based statement for all adds** (one of decision 4's "about eight"), not one hand Add per row:
  ```sql
  INSERT INTO customer_rates (customer_id, process_item_id, value)
  SELECT a.id, pi.id, pi.default_value
  FROM unnest($1::uuid[]) AS a(id) CROSS JOIN process_items pi
  ```
  ~~Its row count must equal the number of adds times the number of items, which the lock holds still. Otherwise the transaction rolls back with 409 `IMPORT_CONFLICT`.~~ **As built (2026-12-28; QLT-02 of the final CR-04 quality review): its row count is not checked, and none is needed.** The guarantee is the Process Master table lock (`LOCK TABLE process_items IN SHARE ROW EXCLUSIVE MODE`, decision 4, step 1). It is taken in the same transaction before this statement, so no item can be added or removed in between. The statement has no filter, so it writes exactly one row per add per item. This matches the hand Add (`customer-repository.ts`), which has no count check either. A unique or foreign-key failure still rolls the whole confirm back (decision 4, step 6).
- **Updates and restores write no rate** (decision 4, step 5).
  - A restored customer keeps the rates it had when it was deleted ("as they were", DL-740; SCR-28's "Customers brought back" card).
  - It already has a rate for every current item. Adding a Process Master item gives a rate to every customer row, deleted ones included (`addProcessItemToCustomers` has no `deleted_at` filter), and deleting an item removes its rates from all.
  - The confirm's tests assert this for every restored customer: its rate count equals the item count. The confirm does not repair it.
- **Audit.** The add's `master.created` entry, with `via: 'import'`, lists the rates it was created with, in the same shape as a hand Add's (decision 5). No new shape.
- **Who sees rates.** No rate goes into the preview answer, the token, the confirm's result, the download or a log line (NFR-002, NFR-041). The Admin sees "Added by import: all default rates" on SCR-27, and "Each starts at the current default rates." on the result. Quoting on default rates is a business risk, R-C4-10. Its control is the list's "All default" badge, not this design.

#### 11.3 The preview's refusal order

**The rule.** Each step runs only if every step before it passed. The first step that fails gives the one answer, and nothing after it runs. A test that feeds a file with two faults expects the code of the earlier step.

**Before step 1**, `withRoute`'s own order applies (architecture section 6), before any byte of the body is read:
1. 403 `ORIGIN_REFUSED` for a cross-origin POST;
2. 401 with no session;
3. 403 for anyone but the Admin.

All three show SCR-26.

| # | Step | What is checked, and where | Answer and code | SCR-28 state | Words (ux-spec 0.48) |
|---|------|----------------------------|-----------------|--------------|----------------------|
| 1a | Size: the upload's headers | `readUpload`, in `withRoute`, before the handler. The content type is not `multipart/form-data`, or `Content-Length` is not a plain number | 400 `MALFORMED_UPLOAD` | `malformed` | `We could not read the upload. Choose the file again, then press Preview import.` |
| 1b | Size | The same reader. `Content-Length` is over 1,048,576, or more bytes than that arrive (counted while reading; the stream is cancelled) | 413 `IMPORT_FILE_TOO_LARGE` | `toobig` (the server's line) | `The file is too large. The limit is 1 MB. Split the file and import each part.` |
| 1c | Size: the upload's framing | The same reader, on the bytes read within the cap. The body does not parse as multipart, or does not hold exactly one file part named `file` | 400 `MALFORMED_UPLOAD` | `malformed` | as 1a |
| 2 | Type, by content | `listZipEntries` (`customer-import-zip.ts`), in the request: no end-of-central-directory record in the file's last 65,557 bytes (a `.csv`, an `.xls`, anything that is not a zip) | 422 `IMPORT_FILE_UNREADABLE` | `rejopen` | `This file cannot be imported.` `We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again. No customer was read and nothing was changed.` |
| 3 | Zip layout: the strict check (the parser differential) | `checkZipDirectory` through the same `listZipEntries`, in the request. Refused: zip64 markers; more than 64 entries; more than one disk; a comment that does not reach exactly to the end of the file; a directory that does not end exactly where the end record starts; a directory with more or fewer entries than counted; a first local header not at offset 0; local data that overlaps or shares an offset; any size or header outside the file. Then the declared uncompressed total over 20 MB. The file's SHA-256 is computed after this step and refuses nothing | 422 `IMPORT_FILE_UNREADABLE` | `rejopen` | as 2 |
| 3a | A place in the thread pool | `builder.admit` (ADR-017). Not a refusal of the file: the file stays chosen and Preview import stays enabled | 503 `EXPORT_BUSY` with `Retry-After` | `busy` | `The portal is busy with other files.` `Wait a moment and press Preview import again. Nothing was changed.` |
| 4 | Inflate budget: the zip bomb cap | `inflateWithinBudget`, the first thing done in the thread. Each entry from the same strict listing is inflated with `maxOutputLength` set to what is left of 20 MB. Refused: a method other than stored or deflated; deflate data that is not valid; a real total over 20 MB. From this step to step 8, the thread's ceilings apply (heap 256 MB, 30 s). A thread they end is this same answer. An `ExportThreadError` of kind `missing` is an install fault and stays a 500 | 422 `IMPORT_FILE_UNREADABLE` | `rejopen` | as 2 |
| 5 | Workbook open | `workbook.xlsx.load` (JSZip inside ExcelJS) throws: damaged, protected with a password, or not a workbook. Or the workbook has no worksheet at all | 422 `IMPORT_FILE_UNREADABLE` | `rejopen` | as 2 |
| 6 | Sheet | No sheet named `Customer Master`, ignoring capitals and surrounding spaces | 422 `IMPORT_SHEET_MISSING` (`sheetNames`) | `rejsheet` | `This file cannot be imported.` `The workbook has no sheet named "Customer Master". Its sheets are "Sheet1" and "Data". Rename the sheet that holds your customers to Customer Master and choose the file again. No customer was read and nothing was changed.` (one sheet: `Its only sheet is "Sheet1".`) |
| 6b | Merged cells (2026-12-28; AQP-693, DEF-248; decision 2's exception) | A merged range is a fault when (a) it starts in row 1 and spans two or more columns, wherever it starts (Excel keeps only the first cell's text, so it always hides a heading cell), or (b) it covers a data column, in row 1 or below. A column is a data column when its row-1 cell, read through any merge (the top-left text), is one of the ten data headings or the synonym. Runs **before** 7a and 7b, so a merged heading always gives this refusal, not "missing" or "twice". A merge that lies in one column only, and only in S.No or in a column with no data heading, is not a fault | 422 `IMPORT_MERGED_CELLS` (`ranges`, `count`) | as built (ux-spec 0.94, "File rejected: merged cells") | ux-spec 0.94: `The sheet "Customer Master" has merged cells: E3 to F3. ...` `ranges` holds at most the first five faulty ranges, as A1 ranges (`E3:F3`), ordered by top row and then left column. `count` is the number of faulty ranges. No cell value is carried |
| 7a | Header: missing | One or more of the 11 headings is not in row 1 | 422 `IMPORT_HEADING_MISSING` (`missing`, `extra`) | `rejected` | `Row 1 of the sheet "Customer Master" has no column headed "Mobile". All 11 headings of the template must be in row 1, in any order. No customer was read and nothing was changed.` and the drawn chips |
| 7b | Header: twice | A heading appears more than once. The synonym counts as the heading it stands for | 422 `IMPORT_HEADING_TWICE` (`headings`) | `rejdup` | `Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. No customer was read and nothing was changed.` |
| 7c | Header: unnamed column | A column without a heading holds data in any row. It is found during the row scan, but answered **before** step 8 | 422 `IMPORT_COLUMN_UNNAMED` (`columns`) | `rejnohead` | `Column L holds data but has no heading in row 1. Give it a heading (the portal then ignores the column) or delete it. No customer was read and nothing was changed.` |
| 8a | Row count: none | No customer row. A row whose ten data cells are all empty is not one (BR-090) | 422 `IMPORT_NO_ROWS` | `rejnone` | `This file cannot be imported.` `The sheet "Customer Master" has headings but no customers. Add your customers under the headings and choose the file again. Nothing was changed.` |
| 8b | Row count: too many | More than 2,000 customer rows. Rows past the limit are counted and not kept | 422 `IMPORT_TOO_MANY_ROWS` (`rows`, `limit`) | `rejmany` | `This file cannot be imported.` `The sheet "Customer Master" has 2,413 customers. The limit is 2,000. Split the file and import each part. No customer was read and nothing was changed.` |
| 9 | Rows | Not a refusal of the file. The planner checks each row against the shared rules and the portal's customers. Problem rows P01 to P10 and warnings W01 to W04 are listed. P11 is raised only at Confirm. If every row is "no change", the answer is "Nothing to import" | 200, the streamed preview and its token | `padd`, `pupdate`, `prest`, `pprob`, `pwarn`, `psame`; `nothing` | SCR-28's closed lists P01 to P11 and W01 to W04. `Nothing to import.` `Every row already matches the portal, so there is nothing to add or change. Nothing was changed.` |

**Cases with two faults, for the tests (all files invented):**

| File | Answer | Why |
|---|---|---|
| A 1.2 MB `.csv` sent past the browser | 413 | Step 1 comes before step 2 |
| A zip with 70 entries and no `Customer Master` sheet | `IMPORT_FILE_UNREADABLE` | Step 3 comes before step 6 |
| A damaged zip sent while both thread places are taken | 422, not 503 | Step 3 comes before step 3a |
| A sheet with no "Mobile" heading and no data rows | `IMPORT_HEADING_MISSING` | Step 7a comes before step 8a |
| 2,413 rows and an unnamed column that holds data | `IMPORT_COLUMN_UNNAMED` | Step 7c comes before step 8b |

**The browser's own checks** (`use-customer-import.ts`) run when the file is chosen, before anything is sent, and **check type before size**:
1. A name ending `.xls`: `"<name>" is an older Excel format. Save it as an Excel Workbook (.xlsx) and choose it again.` (state `badfile`).
2. Any other name not ending `.xlsx`: `"<name>" is not an Excel Workbook (.xlsx). Save it as an Excel Workbook (.xlsx) and choose it again.` (state `badfile`).
3. Over 1 MB: `"<name>" is 1.4 MB. The limit is 1 MB. Split the file and import each part.` (state `toobig`).

These checks are a convenience, and the server repeats them in its own way.

**Why the browser and the server use different orders.** Before sending, the browser knows both facts, and the type is the more useful fix. The server cannot look at any byte until it has counted the bytes. So **the route's tests follow steps 1 to 9, and the screen's tests follow the browser's order.**

**What the server does not check.** It reads no file name and no declared MIME type. A macro-enabled workbook renamed `.xlsx` is not refused for its type: no macro runs, ExcelJS reads cell values only, and the portal never calculates. If ExcelJS cannot open it, step 5 refuses it. This replaces the ".xlsm refused by content" of the sizing.

**At Confirm** (story 14.03), decision 3 governs up to and including the SHA-256 check. The re-read then runs steps 2 to 8 in this same order, on a file proven unchanged. So a refusal there can only be a thread that ended or a busy pool, and the screen shows `Import failed`.

**As built at `aadd1be7`, one string differs.** `IMPORT_FILE_TOO_LARGE_MESSAGE` in `customer-import-preview.ts`, and the inline copy at `customer-import-screen.tsx:73`, still read `The file is over 1 MB. …`. ux-spec 0.48 corrected this to the step 1b words above. The code and the status are right. The developer of 14.02 changes the constant and makes the screen use it.

#### 11.4 The zip decisions (note)

- **The 14.02 developer chose option (a): a strict zip layout check in our own code** (`listZipEntries`). One listing feeds both the directory check (step 3) and the running inflate cap (step 4), so the two read the same entries. Any layout where our listing and JSZip could see different entries is refused. This answers the security finding on `2dfdc91a`, "a parser differential defeats the cap". The rejected option was **(b): enforce the cap through JSZip itself**. It would make `jszip` a direct dependency of the portal; today it is a dependency of exceljs only (exceljs 4.4.0 asks for `^3.10.1`, and 3.10.2 is installed, licence `MIT OR GPL-3.0-or-later`). That goes against this ADR's "no new dependency" driver, and a new dependency needs an architect's decision.
- **The architect's view, as input only: (b) is not worth a decision now.** The combined review on PR #1106 rules on it. The reasons:
  1. **(a) already closes the differential, and it errs on the safe side.** In the installed JSZip, the end record is the last signature in the file (`lastIndexOfSignature`), the same rule `findEndRecord` uses. JSZip tolerates bytes before or inside the archive (its "extra bytes" path), and (a) refuses them. Where the two could differ, (a) refuses. The only cost is a false "could not open" for an oddly laid-out file, and no mainstream tool writes one.
  2. **(b) would not make one parser.** exceljs's `xlsx.load` calls `JSZip.loadAsync(buffer)` itself, so with (b) the archive is still parsed twice. The two parses are the same code only while npm dedupes the direct `jszip` to exceljs's copy. A drift in either range would reopen the differential silently, so (b) would need a lockfile test of its own.
  3. **(b) adds a direct dependency to track and audit, and (a) needs none.** Both still need the thread's heap and time ceilings.
- **When (b), or a successor, becomes worth a decision:**
  - an exceljs upgrade that changes or drops its zip reader. The strict check must then be proven again against the new reader. `tests/security/customer-import-reader-rules.test.ts` already reads the installed exceljs, so it should fail on such a change;
  - an honest workbook from a mainstream tool refused as "could not open" by the strict check;
  - a security finding against the strict check itself.

  These are triggers to revisit, not a pending decision.

### 12. The confirm's previewed totals, and each written row bound to its preview (AQP-584 assumption 1; 2026-12-15)

Read from the 14.03 draft (AQP-584, PR #1112) at `f8d44ce7`: `customer-import-token.ts` (both), `customer-import-confirm-service.ts`, `customer-import-result.ts`, `customer-import-plan.ts`, `customer-import-preview.ts`, `customer-import-service.ts`, `customer-import-repository.ts`, `use-customer-import.ts` and `customer-import-result-view.tsx`. The words are ux-spec 0.61 (section 0.11.20, on the records branch).

**History.**
- **2026-12-15, first version** (commit `47b5b6ea`):
  - 12.1 decided that the previewed adds, updates and skipped rows on SCR-28 were display-only, and that the audit kept only the token's three counts.
  - 12.2 proposed binding each written row to the preview, as option A or option B, for the delivery lead.
- **2026-12-15, this version: the delivery lead chose option A** (the delivery lead's decision of 2026-12-15, relayed by the coordinator).
  - 12.2 is decided and specified below, and 12.1 is revised to match.
  - Option B is withdrawn, and with it the residual risk it would have registered.
- **2026-12-15, third version: decision 12.3**, three rulings on the reviews of 14.03 (delta 1, `b49e9b95`) and 14.04 (combined review, `1316f6b6`), read against `e7c439ef` (14.03) and `841dea48` (14.04):
  - 12.3.1 (SQR-585-04): the download's entry is in the read's transaction. Decision 5's row is amended.
  - 12.3.2 (SQR-584-05): the hand paths write the application's clock. The margin absorbs a bounded lag, stated in 12.2.6. Decision 1 is amended. No build change.
  - 12.3.3 (SQR-584-06): rule 1 (taken) does not apply to a row the preview showed as a problem row. 12.2.3 is amended, and 14.03 changes one condition.

#### 12.1 The previewed totals (revised)

- **The server attests every previewed total.** The token now holds every row's action (12.2.1). From the verified token the server derives to add, to update, to restore, no change and problem rows. Fields to clear and numbers to remove stay claims of their own. Nothing previewed is taken from the browser any more.
- **The summary entry's before side holds all seven totals,** from the verified token: `{ toAdd, toUpdate, restored, noChange, problemRows, clearedFields, removedNumbers }` (12.2.5). SCR-16 reads as the ux-spec draws it: `Previewed 5 to add, 5 to update, 2 to restore, 4 fields to clear, 4 numbers to remove → Applied …`.
- **The card "Applied and previewed" takes all six Previewed figures from `result.previewed`,** never from the preview the page holds. Rows skipped is `problemRows`. A replay shows the first confirm's stored figures.
- **What still holds from the first version: the audit's integrity argument.**
  - Every figure in the entry comes from the server.
  - The browser's acknowledged counts must equal the token's.
  - The file name is cleaned (`safeImportFileName`).
  - No write depends on a figure the browser holds.
- **Withdrawn:**
  - the first version's display-only rule, which now covers nothing;
  - the ux-expert's correction of the SCR-16 line, which is no longer needed (ux-spec 0.61 keeps the line as drawn);
  - the minor 14.03 item for three rows of the card, now covered by the rule above for all six.
- **Security posture:** stronger than decisions 1 and 4 as first built (12.2).

#### 12.2 Decided (option A): each written row is bound to the action the preview showed

**The gap it closes,** found at `f8d44ce7` in `crossReasons` and `planImport`:

- **How a problem row got written.** A row was P06 at the preview because another customer, B, held its Name. If B was renamed before the confirm, B no longer held that Name, so the row had no problem. Its own customer, A, was unchanged, so it was not P11 either. It was written although the Admin had seen it as a problem row.
- **How it could clear fields the Admin never saw.** The counts check compared only the **totals**. Suppose another row that would have cleared fields became P11 in the same window. The new row's clears then fitted inside the token's totals and were applied, on a customer whose clearing the preview never showed.

##### 12.2.1 The new claim: `intents`

- **Shape.** A string with one letter per data row of the file, in the order of the reading's rows: the Excel row order, which is also the order `planImport` returns. The letters are:
  - `a` add;
  - `u` update;
  - `r` restore;
  - `n` no change;
  - `p` problem row.

  Schema: `z.string().regex(/^[aurnp]{1,2000}$/)`, inside the existing strict claims object.
- **Consistency.** The schema also requires `restored` to equal the number of `r` letters (a `superRefine`). A token that fails this is `invalid`.
- **Not carried, on purpose:**
  - **A hash of the plan.** One hash lets the confirm compare only the whole plan. Any concurrent change anywhere would then refuse the whole file with a 409, against BR-084 and BR-096 ("one bad row never holds up the good ones"). Per-row hashes long enough to mean anything (4 bytes or more each) come to 8 KB or more at 2,000 rows, too large for a header.
  - **Each row's field set** (which fields clear, how many numbers go). It is implied (12.2.3): an unchanged customer, the same bytes and the same rules give the same diff. Carrying it would add about 2.7 KB and push the token past 5 KB. A field mask would still not say how many numbers go.
- **Size.** At 2,000 rows the claims JSON is about 2.4 KB and the token about 3.3 KB. **A unit test asserts that a 2,000-row token is at most 4,096 bytes.** The token stays in the `Import-Preview-Token` header; decision 3's three-part body does not change.
- **It holds no customer value** (NFR-041). A letter names an action, nothing else.
- **The derived totals.** `toAdd`, `toUpdate`, `noChange` and `problemRows` are the counts of `a`, `u`, `n` and `p`, and have no claims of their own.
- **One shared module.** These live in `src/lib/masters/customer-import-token.ts` and are pure, so 14.02 writes and 14.03 reads the same letters:
  - `IMPORT_INTENT_OF_KIND`: `add → a`, `update → u`, `restore → r`, `noChange → n`, `problem → p`;
  - `intentsOf(rows)` and `kindsOfIntents(text)`;
  - `previewedOfClaims(claims)`, which gives the seven previewed totals of 12.1.

##### 12.2.2 `v` becomes 2

- **The version.** `CUSTOMER_IMPORT_PREVIEW_VERSION` becomes **2**. It is already the one number for the answer and the token ("bumped when the shape of the answer or of the token changes"), and the result's `previewed` shape changes too.
- **An old token.** A version-1 token fails the strict schema. It is `invalid`, answered 409 `IMPORT_PREVIEW_EXPIRED`, and shows `Preview expired`. No version-1 token has left a test, so nothing in use breaks.
- **The rules version.** Any change to the reader's or the planner's rules that can change a row's action or diff also bumps `v`.
  - **A golden plan test pins it.** It plans a fixed invented file against a fixed invented set of stored customers, and compares the plan's rows and totals with a stored expectation **and** with `CUSTOMER_IMPORT_PREVIEW_VERSION`. A rule change fails the test until both are updated together.
  - **Why.** 12.2.3 relies on the same rules at the preview and at the confirm, and a release can land inside the 30 minutes.
  - **Its limit, and the control (SQR-583-72, 2026-12-15; test strategy 0.50, section 4).** **Review is the control** for the golden-digest and golden-plan fixtures (`tests/support/golden-digests.ts` and the `customer-import-golden-*` tests, AQP-583). No test in the run remembers a digest's old value, so editing the expectation and the current version's digest together, with `v` unchanged, stays green. A change to a golden digest must therefore be read in review against the base branch. Behind review, rule 2 of 12.2.3 still skips a row whose action changed, and the totals tripwire (decision 4, step 4) still refuses a confirm that would clear or remove more than the preview showed. An automated base-branch CI check is a post-G8 follow-up (GitHub #1117). "Enforces" in this ADR (here and under Consequences) is read with this limit.

##### 12.2.3 How the confirm compares, and the order of the P11 sentences

These steps run after the token, SHA-256 and acknowledged-counts checks (unchanged) and after the re-read:

1. **`intents` must have exactly one letter per data row read.** Otherwise 409 `IMPORT_PREVIEW_CHANGED`. Only a change to the reader's rules could cause this, and `v` should already have refused the token.
2. **The planner reads the stored customers with `since` = `previewedAt` minus 30 seconds** (12.2.6).
3. **For each row, in file order, the planner first works out its natural action:** the action it would have if nothing had changed since the preview. That is add, update, restore, no change, or a problem from the file's own reasons. It then picks **one** outcome, in the order fixed by ux-spec 0.61, section 0.11.20, part 2:
   1. **Taken.** The preview did **not** show the row as a problem row (its letter is `a`, `u`, `r` or `n`), and the row's Name is held by **another** customer (not the one the row matches) that was added or changed since. The outcome is P11 with `taken: true`, as built (`crossReasons`), and the row cannot be written. **(Amended 2026-12-15, decision 12.3.3: the first condition is new. A row whose letter is `p` never gets `taken`; it goes on to rule 2 or rule 4.)**
   2. **Action changed.** Otherwise, if the natural action is not a problem and differs from the preview's letter, the outcome is P11 with two members:
      - `was`, the preview's action: `add`, `update`, `restore`, `noChange` or `problem`;
      - `now`: `add`, `update`, `restore` or `noChange`.

      A natural `noChange` against a preview that showed anything else is skipped this way too (the ux-spec's "Now matches" form), and nothing is written for it.
   3. **Changed or deleted.** Otherwise, if the natural action is update or restore and the matched customer was changed since, the outcome is P11 with neither member, as built.
   4. **Otherwise the natural action stands:**
      - a problem row is skipped with its reasons as they are at the confirm: the file's own, which are the preview's, and P05 or P06 worked out against the customers as they are now (a P06 names the Name's holder now, with `holderDeleted` when that holder is deleted). It never gets a P11 (12.3.3);
      - a no-change row stays no change;
      - a write is written.

- **One change from the build: a Code is never "taken".** A row whose **Code** now belongs to a customer added since is no longer marked `taken` (the `createdSincePreview` marker on the matched path in `planImport` goes). Its natural action is now an update, so it falls under rule 2, `was to be added, and it would now be updated`, as ux-spec 0.61's third example says. A Code is how a row finds its own customer, so it is never "held by another customer"; only a Name can be. Combined case: a row whose Code now matches a customer added since (its action changed) and whose Name is held by another customer changed since gets `taken`, because rule 1 comes first.
- **Why this is safe.** Every row the confirm writes has four things in common with the preview:
  - the action the preview showed (rule 2);
  - a customer unchanged since `previewedAt` (rule 3, with the margin of 12.2.6);
  - the same bytes (SHA-256);
  - the same rules (`v`).

  Its diff depends on these four only, so it is the diff the preview showed: the same fields cleared and the same numbers removed. **Decision 4, step 4's per-row clause is now met, and these four checks enforce it.**
- **The answer to ux-spec 0.61, section 0.11.20, part 3.** A cell can change inside a row whose action stays the same only if the row's customer changed since the preview, and rule 3 already skips that row. So **a row-level change is always a skip (P11), never a 409**, and the claim does not need the field set for it.
- **When 409 `IMPORT_PREVIEW_CHANGED` still applies:**
  - acknowledged counts that differ from the token's;
  - an `intents` length that does not fit the file;
  - the totals check of decision 4, step 4, which stays as a **tripwire**. It fires only if some writer broke the rule that every customer change bumps `updated_at`.

  So `Preview out of date` is reached through `IMPORT_PREVIEW_CHANGED` and `IMPORT_FILE_CHANGED` (and `IMPORT_CONFLICT`, as before), and its words do not change.
- **The applied totals** are counted after this step, so a skipped row counts as skipped.

##### 12.2.4 The reason members

- **Two new members.** `importReasonSchema` and `storedReasonSchema` gain `was` (`add`, `update`, `restore`, `noChange`, `problem`) and `now` (`add`, `update`, `restore`, `noChange`). Both are optional; they appear together, and only on a rule 2 P11. They name actions, not cell values (NFR-041).
- **The audit keeps them,** so a replay shows the same sentence. The SCR-16 line still says `changed after the preview` for every P11 (ux-spec 0.61, part 1), because the audit screen does not print them.
- **The words and their slot maps are the ux-expert's** (ux-spec 0.61, part 2). They live in `customer-import-preview-texts.ts`, beside the other two P11 sentences.

##### 12.2.5 The summary audit entry

- **Before side:** `{ toAdd, toUpdate, restored, noChange, problemRows, clearedFields, removedNumbers }`, from `previewedOfClaims` of the verified token. `importPreviewedSchema` gains the four new members.
- **After side:** unchanged: `applied`, `added`, `restored`, `skipped` with its reasons, and `warnings`.
- **The words:** `previewedWords` reads `Previewed 5 to add, 5 to update, 2 to restore, 4 fields to clear, 4 numbers to remove`, in the order and words of ux-spec SCR-16.
- **The result's `previewed`** is the same object.

##### 12.2.6 The clock margin (the architect's addition inside A)

- **The race.** A customer write sets `updated_at = now()`, which is the start of **its own** transaction. Suppose a writer started before the preview's `previewedAt` but committed after the preview had read the customers.
  - Its change was invisible to the preview, yet its `updated_at` is earlier than `previewedAt`.
  - So the confirm would treat that customer as unchanged, and rule 3 would miss it.

  The window is as long as the longest customer-write transaction: milliseconds for a hand edit, and up to the import's 30 s budget (decision 8) for another import.
- **The rule.** The confirm flags a customer as changed when its `updated_at` or `created_at` is later than `previewedAt` **minus 30 seconds**.
  - The margin is a named constant, `CUSTOMER_IMPORT_CHANGE_MARGIN_MS`, set from the import's transaction timeout in the same budget constant, so the two cannot drift.
  - A customer writer whose transaction can run longer must raise the budget, and with it the margin.
  - The idempotency search (decision 4, step 2) keeps `created_at >= previewedAt`.
- **The cost.** A row whose customer was written in the 30 seconds before the preview, and which the file updates or restores, is skipped at the confirm under rule 3. That is the safe direction: the row is skipped, not written. The result says why, and a new preview imports it.
- **The two clocks (added 2026-12-15, decision 12.3.2).** `previewedAt`, the import's own writes, the soft delete and the audit's `created_at` come from the database's clock. The hand edit and the hand add (`updateCustomerDetails` with `updateMany`, `insertCustomer` with `create`) write `updated_at` and `created_at` from the **application's** clock, because Prisma fills `@updatedAt` and `@default(now())` itself. So the margin must absorb two things, which add up only for an application-clock writer:
  - **a long database-clock writer** (another import): its transaction runs up to the import's 30 s budget, and its `updated_at` is its transaction's start. The margin covers it exactly;
  - **an application-clock writer** (a hand edit or add): its transaction runs up to the default 10 s (`timeout`), **plus** however far the application's clock is behind the database's.

  **The bounded assumption:** the application's clock is at most **20 s behind** the database's (the 30 s margin less the default 10 s transaction). A clock **ahead** of the database's only flags more customers as changed, which skips rows: the safe direction. On the Windows set-up the portal and PostgreSQL run on one host with one clock (architecture 0.43), so the lag is zero. On the web host (ADR-021) the application and the managed database are separate hosts. The assumption is that both keep NTP time, as hosted platforms do, so the lag is well under a second: this is checked once at H1's release, with the hosted-route proofs. Past the bound, a hand edit made just after the preview can go unflagged, with the same outcome as R-C4-15 below: the row is written with the diff the preview showed, on a customer that changed, and the totals tripwire still refuses the confirm if that would clear or remove more. The token's expiry is also checked on the application's clock against a database-clock `expiresAt`; a lag of seconds moves a 30-minute window by seconds, which needs no rule.
- **Risk R-C4-15 (new; widened 2026-12-15 by 12.3.2).** The margin assumes every customer-write transaction fits inside the import's budget, and that an application-clock writer's transaction plus the application clock's lag behind the database fits inside it too (20 s of lag at the default 10 s transaction). Controls: the shared constant, a test that asserts the margin equals the import's transaction timeout, one host on the Windows set-up, and NTP time on both web hosts, checked at H1.

##### 12.2.7 The work on each draft

**14.02 (AQP-583), the side that issues the token:**
1. Set `CUSTOMER_IMPORT_PREVIEW_VERSION` to 2.
2. In `src/lib/masters/customer-import-token.ts`:
   - the `intents` claim, with its regex and the `restored` consistency rule;
   - `IMPORT_INTENT_OF_KIND`, `intentsOf`, `kindsOfIntents` and `previewedOfClaims`.
3. `claimsFor` takes `intents`, and the preview service passes `intentsOf(plan.rows)`.
4. Unit tests:
   - each kind's letter, and back again;
   - a 2,000-row token round-trips and is at most 4,096 bytes;
   - one changed letter fails the MAC;
   - a `restored` that does not equal the count of `r` is `invalid`;
   - a version-1 token is `invalid`;
   - `previewedOfClaims` on a known token.
5. The golden plan test (12.2.2).
6. The preview screen does not change, and the answer's shape changes only in `version`.

**14.03 (AQP-584), the confirm side:**
1. Read the claims through the shared module: take 14.02's token commit by a merge. Until it is in, build against the names of 12.2.1.
2. The `intents` length check (12.2.3, step 1).
3. `since` = `previewedAt` minus `CUSTOMER_IMPORT_CHANGE_MARGIN_MS` for the changed and created flags (12.2.6). The idempotency search is unchanged.
4. In `planImport`, or in a step after it used by the confirm only: the natural action, then rules 1 to 4 of 12.2.3. Drop the `createdSincePreview → taken` marker on the matched path.
5. The reason members `was` and `now` (12.2.4), and the third P11 sentence with its slot maps (ux-spec 0.61, part 2).
6. The summary's before side and the result's `previewed`, both from `previewedOfClaims` (12.2.5); `previewedWords`; all six Previewed figures of the card from `result.previewed` (12.1).
7. The counts check stays as written, as the tripwire, and so does the acknowledged-counts check.
8. The tests of 12.2.8, and the unit and E2E tests of ux-spec 0.61, part 2.

The two drafts share only `src/lib/masters/customer-import-token.ts` and the version constant in `customer-import-preview.ts`. 14.02 owns both, and 14.03 builds against the names in 12.2.1, so neither developer needs the other.

##### 12.2.8 The required integration test (14.03, real PostgreSQL, invented data)

**Set-up.** A Process Master with two items, and three customers:
- **A**: Code `EXPUMP`, Name `Example Pumps`, Address `1 Example Road`, GSTIN `00AAAAA0000A0Z0`, phones `00000 00001`.
- **B**: Code `EXBOLT`, Name `Example Valves Ltd`.
- **C**: Code `EXGEAR`, Name `Example Gears`, Address `2 Example Road`, E-mail `gears@example.invalid`, phones `00000 00003`.

**The file, generated at test time:**
- **Row 2:** `EXPUMP`, Name `Example Valves Ltd`, with Address, GSTIN and Mobile empty. At the preview it is **P06**, because B holds the Name.
- **Row 3:** `EXGEAR`, Name `Example Gears`, with Address, E-mail and Mobile empty and the other cells as stored. At the preview it is an **update** that clears 2 fields and removes 1 number.
- **Row 4:** `EXNEW`, `Example New Co`. At the preview it is an **add**.

So the preview's token holds `intents = "pua"`, `clearedFields 2`, `removedNumbers 1` and `restored 0`. Row 2 alone would clear and remove the same totals: this is the swap the totals check could not see.

**Between the preview and the confirm,** through the customer service (the hand-edit path, so `updated_at` is bumped as in production):
1. rename B to `Example Bolts Ltd`;
2. edit C's State.

Then confirm with the right password and `acknowledged = { clearedFields: 2, removedNumbers: 1 }`.

**Assertions:**
1. **Zero unpreviewed clears.**
   - A's Name, Address, GSTIN and phone list are exactly as set up.
   - C's Address, E-mail and phone list are as the hand edit left them.
   - No `customer_phones` row of A or C was deleted.
   - No `master.edited` entry with `via: 'import'` exists for A or C.
2. **The skipped rows are reported.** The answer is 200.
   - Row 2 is skipped with exactly one reason: P11 with `was: 'problem'` and `now: 'update'`, and no `taken`.
   - Row 3 is skipped with exactly one reason: P11 with no `was`, `now` or `taken`.
   - The screen's text for row 2 is `Changed after the preview: this row was to be skipped, and it would now be updated. Preview the file again and import this row.`
3. **The applied totals.** `applied` is `{ added 1, updated 0, restored 0, noChange 0, skipped 2, clearedFields 0, removedNumbers 0, rowsWithWarnings 0 }`. EXNEW exists, with one rate per item at the defaults.
4. **The audit totals.**
   - The `customer.import.confirmed` entry's before side is `{ toAdd 1, toUpdate 1, restored 0, noChange 0, problemRows 1, clearedFields 2, removedNumbers 1 }`.
   - Its after side's `applied` equals the answer's, and its `skipped` lists rows 2 and 3 with their P11 reasons.
   - A canary search of the audit rows finds none of A's or C's address, GSTIN, e-mail or phone values.
5. **A replay** of the same confirm answers `replayed: true` with the same `previewed`, `applied` and reasons, and writes nothing.

**Variants in the same test file:**
- **The rename alone,** with no edit of C:
  - row 2 is skipped as in assertion 2;
  - row 3 is written: C's Address and E-mail are cleared and its number is removed, exactly the previewed clears;
  - `applied.clearedFields` is 2 and `applied.removedNumbers` is 1.
- **The margin:** a hand edit of C whose `updated_at` is 10 seconds before `previewedAt` makes row 3 P11 with neither member. Another test asserts that `CUSTOMER_IMPORT_CHANGE_MARGIN_MS` equals the import's transaction timeout.

**Unit tests of the planner (14.03):**
- each example of ux-spec 0.61, part 2, gives its `was` and `now`;
- rule 1 comes before rule 2, in the combined case of 12.2.3;
- a row whose action is the same as at the preview never gets `was` or `now`.

#### 12.3 Rulings on the 14.03 and 14.04 reviews (2026-12-15, third version)

Read from `origin/docs/AQP-1-records-u` (`docs/06-reviews/AQP-585/combined-security-quality.md`, `docs/06-reviews/AQP-584/delta-1.md`, the risk register's RISK-056) and the code at `e7c439ef` (14.03) and `841dea48` (14.04).

##### 12.3.1 The download's audit entry is in the transaction of the read (SQR-585-04)

- **What changed in the build.** 14.04 writes `customer.list.downloaded` in the same `transactions.run` as the read of the active customers, after the export thread has built the file and before the bytes are returned (`customer-download-service.ts`).
- **Why that is right, and the old wording was not.** Architecture section 6: an entry commits with its change, or not at all, and its static check (STORY-10.18) requires another repository call with the same transaction on the chain. An entry alone in its own transaction fails that check. A download changes no data, so **the read it records is its "change"**. The entry commits with the read, and its absence on any failure is what makes "no entry, no file" true.
- **The ruling, as decision 5's row now reads.** In the transaction of the read it describes, committed before the file is returned. The transaction stays open while the thread builds. A failure of the read keeps its own answer. A failure of the build, the entry or the commit sends no file and writes no entry, and a failure of the entry or the commit is 503 `EXPORT_BUSY` with `Retry-After` (as built at `841dea48`, the `workDone` path, which also settles SQR-585-05 (a)).
- **The open transaction is accepted, bounded.** It holds one connection and no row lock while the build runs (about a second at 2,000 customers), at most two at a time (the export pool's two places) out of the pool of 10. It runs under the default 10 s budget. A build past that makes the entry or the commit fail on the expired transaction, which is 503 and no file: a safe outcome. Whether the web host needs its own budget for this transaction is SQR-585-11, for reviewer-performance; it does not change this ruling.
- **No other way is simpler.** Writing the entry first and building after it would leave an entry for a file that was never sent when the build fails. Two transactions would need a second read only to satisfy the check.
- **Documents.** Architecture section 6 gains the audited-read form, and section 8's line follows (architecture 0.76). Test strategy 13.6 names the failure cases (0.53). The product-owner aligns AQP-585 AC-3 and its Dev Context. The developer of 14.04 corrects the comment at `composition.ts:567-568`.

##### 12.3.2 The two clocks behind the 30 s margin (SQR-584-05)

- **Where each timestamp comes from** (read at `e7c439ef`):

  | Timestamp | Clock |
  |-----------|-------|
  | `previewedAt` (`SELECT now()` before the preview reads, `customer-import-repository.ts`) | database |
  | The import's own `updated_at = now()` and the soft delete's `deleted_at = now(), updated_at = now()` | database (the transaction's start) |
  | `audit_log.created_at`, which the idempotency search compares with `previewedAt` | database (`clock_timestamp()`, the column default) |
  | A hand edit's `updated_at`, including a phone change (`updateMany`, `@updatedAt`) | **application** |
  | A hand add's `created_at` and `updated_at` (`create`, `@default(now())`, which Prisma 7 fills itself) | **application** |
  | The token's expiry check (`clock.now()` against `expiresAt`) | application against database |

- **Can they skew?** On the Windows set-up, no: one host, one clock. On the web host, yes in principle, because the application and the managed database run on separate hosts; with NTP on both the lag is well under a second.
- **What the margin must absorb.** For a database-clock writer, its transaction's length (up to 30 s for another import). For an application-clock writer, its transaction's length (up to the default 10 s) **plus** the application clock's lag behind the database. With the margin at 30 s, the lag may be up to 20 s. A clock ahead only skips more rows.
- **The ruling: state the bound, change no code.** The bound is written into 12.2.6 and R-C4-15, and it is checked once at H1's release with the hosted-route proofs (both hosts keep NTP time). The idempotency search compares two database times and needs nothing.
- **Options not taken:**
  - **Take both from the database** (a trigger that sets `updated_at = now()`, or raw SQL on the hand paths). It removes the assumption, but it needs a migration in the CR-04 migration that DL-746 re-stamps, or a rewrite of the hand-edit statement, for a lag that needs a clock fault of tens of seconds. It becomes the remedy if the bound is ever in doubt (a host without time sync, or a margin or default timeout change that leaves less than 10 s of room), and it is recorded as the revisit trigger below.
  - **A skew guard in the confirm** (compare `SELECT now()` with `clock.now()` and widen `since` or refuse). It adds a moving part and a test for a fault the H1 check covers.
- **Comments in the code.** `customer-import-token.ts:59` and `customer-import-service.ts:35` still say "uses one clock". The 14.03 developer changes both to "the database's `now()` at the preview (the hand paths write the application's clock; ADR-023 12.2.6)". This is a comment, not a build change.

##### 12.3.3 A row the preview showed as a problem row is never "taken" (SQR-584-06)

- **The case.** A row is P06 at the preview because customer B holds its Name (letter `p`). Before the confirm, B is edited without a rename (its State, say) or deleted. B is flagged as changed, so the build's `crossReasons` gives the row P11 `taken`: `this name was taken by another customer in the meantime`. The Name was already held at the preview, and the Admin saw the row as a problem then. Nothing is written either way, but the sentence names a false cause.
- **The ruling.** Rule 1 applies only to a row the preview did **not** show as a problem row (12.2.3, amended). For a row whose letter is `p`:
  - if it still has a reason at the confirm, it is a problem row with its reasons as they are now: the file's own, and P05 or P06 against the customers as they are now. In the case above it is **P06 naming B** (with `holderDeleted` when B was deleted). The Admin reads the same kind of reason as at the preview;
  - if B was renamed away and no other customer holds the Name, the row has no reason, and rule 2 gives `was: problem` with its `now` (unchanged, as built and as 12.2.8 tests);
  - if B was renamed away and another customer D took the Name since, the row is P06 naming D. It was a problem row and is still one, for the same kind of reason, so a P11 would add nothing.
- **Why the condition is on the letter, not on the holder.** For a row whose letter is `a`, `u`, `r` or `n`, the preview found no other holder of its Name (or it would have been `p`), so any holder at the confirm came after the preview, and `taken` is true. For a row whose letter is `p`, the row was never to be written, and a P11 is meant for a row whose outcome the Admin expected to differ. The letter is already in the confirm's hands, and no holder history is needed.
- **The words.** None change. P06 and its forms are the preview's sentences (ux-spec 0.11.8), shown in the result's Skipped rows card as for any problem row. The order of ux-spec 0.11.20 part 2 is unchanged, because it orders P11 sentences, and this row has no P11. **For the ux-expert:** a clarification, not a new ruling. Rule 1 of 0.11.20 part 2 ("a name that is now held by another customer") applies to a row the preview did not show as a problem row. A row it showed as a problem row keeps its problem sentence. One line in 0.11.20 part 2, at the next ux-spec edit.
- **What 14.03 must change** (`src/lib/masters/customer-import-plan.ts`):
  1. Pass the row's preview letter into `crossReasons` (it is `previewed?.[index]` in `planImport`).
  2. Give `taken` only when `holder?.changedSincePreview === true && shown !== undefined && shown !== 'problem'`. Otherwise fall through to the existing P06 branch, so the row gets P06 with `holderCode`, `holderDeleted` and `restoring` as built.
  3. Update the docstring of `planImport` (rule 1) to say "a row the preview did not show as a problem row".
- **Its tests** (planner unit tests, invented data):
  - letter `p`, holder B unrenamed but `changedSincePreview: true`: P06 with `holderCode` B, no P11, no `taken`;
  - letter `p`, holder B deleted since: P06 with `holderDeleted`, no `taken`;
  - letter `p` for a file reason (P03, say), and a new holder D added since: P03 and P06 naming D, no P11;
  - letter `u`, a holder added or renamed to the Name since: P11 `taken` (unchanged);
  - the 12.2.8 integration test unchanged (row 2: `was: problem`, `now: update`, no `taken`).
- **Not a new finalise item.** The reason shapes do not change (P06 and its members already exist), so items 2 and 6 are unaffected. The change is checked by 14.03's next delta review.

## Consequences

- **Positive:**
  - Nothing is stored between preview and confirm on either set-up: no table, no file, no job, no new secret, no change to the data move except one grants line for `customer_phones`.
  - One code path serves the Windows server and the web host.
  - A wrong password reads nothing of the file and parses nothing (DL-739).
  - The confirm is all or none, idempotent per preview, and safe against a hand edit between the two steps (P11).
  - The download doubles as the template and as the way back from a wrong file.
  - The origin line costs one index, not a column that could drift from the audit.
- **Negative / trade-offs accepted:**
  - The file is read twice (about 1 s each), and the browser must keep it between the steps; closing the page discards it (BR-082).
  - The import holds the Process Master table lock for the confirm, seconds at 2,000 rows, so a hand edit of a customer or a Process Master change waits meanwhile (R-C4-9). Imports are rare and Admin-only.
  - The confirm departs from the general refusal order of architecture section 6 on purpose. A reviewer who checks routes against that order must read this ADR.
  - Two parsers read the confirm's body: the leading-part reader and the platform parser. Their agreement is checked on every request (R-C4-11).
  - ExcelJS now crosses two boundaries, write and read (ADR-012, amended).
  - Restore by import can bring back a customer someone deleted on purpose, by the delivery lead's choice (DL-740, R-C4-12). The preview's "to restore" group, the password and the result's list by Code are the controls.
  - Re-importing an earlier download does not remove customers a wrong file added or restored; the Admin deletes them by hand.
  - `audit_log` gains one index, so each audit write updates one more index. This is negligible at the portal's write rate.
  - The strict zip layout check (decision 11.4) can refuse an honest file with an unusual layout as "could not open". This is accepted in exchange for closing the parser differential without a new dependency.
  - An added customer starts at the defaults as they are at the confirm, which can differ from the defaults when the preview was made (decision 11.2). The preview shows no rate, so nothing shown to the Admin changes.
  - The token grows to about 3.3 KB at 2,000 rows, still in a header (decision 12.2.1; a test holds it at 4 KB or less).
  - A row whose customer was written in the 30 seconds before the preview is skipped at the confirm (decision 12.2.6). This is the safe direction, and a new preview imports it.
  - A change to the reader's or the planner's rules must bump `v`, and the golden plan test enforces this (decision 12.2.2).
  - The 30 s margin relies on the application's clock being at most 20 s behind the database's on the web host (decision 12.3.2). It is not checked at run time. **Revisit trigger:** a host without time sync, or a change to the margin or the default transaction timeout that leaves less room. The remedy then is to take the hand paths' timestamps from the database.
  - The download holds one connection, with no row lock, while its file is built, under the default 10 s budget (decision 12.3.1).
- **Follow-up actions (with owners):**
  - **solution-architect:** finalise this ADR against the 14.01 to 14.04 drafts (the list below), then mark it Accepted. It merges first, before any CR-04 code PR (14.05 AC-1).
  - **developer (C4-5):** confirm in the reader's first commit that `workbook.xlsx.load` uses JSZip and not unzipper in the installed exceljs; update the comment at the top of `build-workbook.ts`, which says it is "the only file that imports ExcelJS".
  - **developer (14.02, AQP-583):** make `IMPORT_FILE_TOO_LARGE_MESSAGE` read as in ux-spec 0.48, and have `customer-import-screen.tsx` use it rather than an inline copy (decision 11.3). Write the route tests in the order of 11.3.
  - **developer (14.03):** answer every `MalformedUploadError` of the confirm with 400 `MALFORMED_UPLOAD`. Add the rates of new customers with the single statement of 11.2.
  - **developer (C4-1):** add the static rule that no `src` file imports `unzipper` or uses `stream.xlsx.WorkbookReader`.
  - **owner of the shared migrations:** read the `audit_log` row count on each set-up before the migration PR is marked ready (decision 6).
  - **business-analyst:** BR-082's wording, "the same file, proven unchanged" (sizing I-6).
  - **solution-architect, story 14.05 AC-4:** the `architecture` issues for R-C4-1 to R-C4-14 and the `tech-debt` issue TD-CR04-1.
  - **developer (14.02, AQP-583):** the token issue side of decision 12.2 (12.2.7, first list).
  - **developer (14.03, AQP-584):** the confirm side of decision 12.2 (12.2.7, second list), including the integration test of 12.2.8.
  - **ux-expert:** check that the 0.60 taken sentence still fits now that only a Name can be taken (decision 12.2.3). Draw the new P11 sentence in the SCR-28 mock-up at the next generator run (ux-spec 0.61, part 5).
  - **solution-architect, story 14.05 AC-4:** add R-C4-15 (decision 12.2.6) to the `architecture` issues.
  - **developer (14.03, AQP-584):** the rule 1 condition of decision 12.3.3 and its four planner tests; the two "one clock" comments of 12.3.2.
  - **developer (14.04, AQP-585):** the comment at `composition.ts:567-568` to match decision 12.3.1 ("in the read's transaction, before the file is returned").
  - **product-owner:** AQP-585 AC-3 and its Dev Context ("own short transaction", twice) to match decision 12.3.1.
  - **ux-expert:** the one-line clarification of ux-spec 0.11.20 part 2, rule 1 (decision 12.3.3).
  - **master:** RISK-056's text, with the clock bound of 12.3.2 (the architect supplies it).
  - **H1 release (product-manager's plan):** confirm that the web host's application and database keep NTP time (decision 12.3.2).
  - The first version of decision 12 asked the 14.03 developer to fix three rows of the card, the ux-expert to correct the SCR-16 line and the delivery lead to answer 12.2. All three are withdrawn or done.

### What is finalised against the drafts before this ADR is Accepted

Each item is checked against the code of the finished drafts, and this ADR or the architecture text is corrected where they differ:

Status on 2026-12-15, read at `f8d44ce7` (14.03, which carries 14.01 and 14.02) and `18de274e` (14.04):

1. **Closed.** The file-level refusal codes of the preview (a missing sheet, the header rule, the row limit, not an `.xlsx`). The sizing named the status classes (400, 413, 422) but not the codes. Decision 11.3 records them, as committed in 14.02.
2. ~~**Open, waiting for the build only.**~~ **Closed 2026-12-28 (QLT-04):** the token carries `intents` and `v` 2 as decided (`src/lib/masters/customer-import-token.ts`, `intentsOf`, `previewedOfClaims`), on `master` since `fb3d4c33`, and AQP-583 delta-10 found no Blocker or Critical. The preview's answer schema and the token's field names as committed in AQP-599.
   - The answer schema is as built (`customer-import-preview.ts`).
   - The token's claims are fixed by decision 12.2.1 (`intents`, `v` 2), and 14.02 must build them.
   - Closes when 14.02's commit for 12.2.7 is in and its delta review finds no Blocker or Critical.
3. **Closed.** The file and function names:
   - `readLeadingTextPart` in `src/server/http/upload.ts`;
   - `customer-import-service.ts` (the preview), `customer-import-confirm-service.ts`, `customer-import-planner.ts` and `customer-import-repository.ts`;
   - the writer `src/server/export/build-customer-list.ts`, with its format in `src/lib/masters/customer-sheet-format.ts` (`CUSTOMER_SHEET_FORMAT`);
   - the thread task `read-customer-workbook` (`READ_CUSTOMER_WORKBOOK_TASK` in `thread-protocol.ts`, reader in `read-customer-workbook.ts`).
4. ~~**Open, waiting for the build only.**~~ **Closed 2026-12-28 (QLT-04):** `prisma/migrations/20261222120000_customer_master_details` is on `master`, and its name no longer changes (DL-941 (1)). The rollback SQL is in its comments and proven by `customer-master-migration.test.ts`. The migration's final timestamped name, and the rollback SQL with that name.
   - The final name is `20261222120000_customer_master_details`, with the rollback SQL in its comments (its last statement names `20261222120000_customer_master_details`) and `idx_audit_log_object` inside.
   - It was re-stamped at merge under DL-746 (3), from the draft `20261213100000_customer_master_details` (#1101, commit `fdf13f0f`). Once #1101 is merged, the name does not change again (DL-941 (1)).
5. **Closed.** The JSZip reading of decision 2: `tests/security/customer-import-reader-rules.test.ts` asserts that the installed ExcelJS `load` uses `JSZip.loadAsync`, and that no `src` file imports `unzipper` or uses the streaming reader.
6. ~~**Open, waiting for the build only.**~~ **Closed 2026-12-28 (QLT-04):** `master.restored`, `customer.import.confirmed` and `customer.list.downloaded` are registered in `src/server/services/audit-events.ts`, with the previewed-totals summary. AQP-584 delta-4 and AQP-585 delta-3 found no Blocker or Critical. The audit state shapes as built in `audit-events.ts`.
   - `master.restored`, `customer.import.confirmed` and `customer.list.downloaded` are registered as decided.
   - The summary's before side changes under 12.2.5 (seven previewed totals), and the reason gains `was` and `now` (12.2.4).
   - Closes when 14.03's commit for 12.2.7 is in and its delta review finds no Blocker or Critical.
7. **Closed.** `bestFit` is not set by the writer (`customer-sheet-format.ts`), which is allowed (DL-744).
8. ~~**The code of a malformed upload.**~~ **Closed 2026-12-14 by decision 11.** It is 400 `MALFORMED_UPLOAD` on the import routes only, through `upload.malformedIsUpload` (11.1). The picture upload keeps `MALFORMED_REQUEST`, and ux-spec 0.48 section 0.11.13 matches. Decision 11 also records the rates of an add (11.2), the preview's refusal order with a code and words for every step (11.3), and the zip decisions (11.4). The original question: the sizing and SCR-28 (ux-spec 0.47) named the code 400 `MALFORMED_UPLOAD`, while `master` at `4f1be5cd` mapped `MalformedUploadError` to 400 `MALFORMED_REQUEST`.
9. **Closed 2026-12-15.** Decision 12.2: the delivery lead chose option A, binding each written row to the preview. It is specified in 12.2.1 to 12.2.8.

**Decision 12.3 (2026-12-15) adds no item and closes none.** 12.3.1 and 12.3.2 change the text only. 12.3.3 changes one condition in 14.03 but no audit or reason shape, so it is checked by 14.03's next delta review, the same review that closes items 2 and 6.

~~**What remains before Accepted:** items 2, 4 and 6. Each needs the build and its delta review, not a decision. When the three are shown, the architect marks this ADR Accepted with the final migration name.~~ **2026-12-28: nothing remains.** Items 2, 4 and 6 are closed, and the ADR is Accepted with the migration `20261222120000_customer_master_details` (QLT-04 of the final CR-04 quality review).

## Verification

- **Reader condition (DL-645 (5)):** a static import rule (no `unzipper` import and no `stream.xlsx.WorkbookReader` in `src`); a test with an archive built at test time holding a `../` entry name and a sibling-prefix entry name (invented names), read or refused with no file written outside memory; Stage 7 green on the import PR's own run; `npm ls unzipper` showing 0.12.4 or later on every path, in the PR body.
- **Merged cells (decision 2 exception, AQP-693; 2026-12-28):** reader tests on workbooks built at test time with invented data. (a) A sideways merge across two data columns is refused as a whole file. (b) A downward merge in one data column is refused. (c) A merge across two headings in row 1 gives `IMPORT_MERGED_CELLS`, not `IMPORT_HEADING_MISSING` or `IMPORT_HEADING_TWICE`. Six merges answer five `ranges` and `count` 6. (d) A merge in one column only, in S.No or in an ignored column, gives the same preview as without it. (e) A merge across row 1 that starts in S.No (`A1:B1`, hiding the Customer Code heading) gives `IMPORT_MERGED_CELLS`, not `IMPORT_HEADING_MISSING`. Each refusal carries ranges only, and a canary value in the merged cell appears in no answer or log line.
- **Password first (DL-739):** an integration test with a wrong password: the stream is cancelled, the token is never verified, the thread runner is never called, nothing is written, and the shared `stepup` count rises by one; after five failures every step-up action is blocked. Unit tests of the leading-part reader on crafted bodies (a preamble, a filename on the password part, the password not first, a part over 8 KiB, bytes that are not UTF-8: each 400 with no attempt counted). A canary password, wrong and right, appears in no log line, answer, audit row or error.
- **Refusal order (decision 11.3):**
  - route tests, one per step 1a to 8b, each asserting the status, the code and the `refusal` members;
  - the five two-fault cases of 11.3, each expecting the earlier step;
  - a test that a picture-upload route still answers `MALFORMED_REQUEST` for the same malformed body that gets `MALFORMED_UPLOAD` on an import route;
  - screen tests in the browser's order (type, then size), and one per answer state of SCR-28.

  Every test file is generated at test time from invented data.
- **Rates of an add (decision 11.2):**
  - an integration test that the import adds customers with one rate per item at the defaults as read under the lock;
  - a default changed between the preview and the confirm reaches the add at its new value, with no 409;
  - updates and restores leave every rate row unchanged;
  - every restored customer's rate count equals the item count.
- **All or none (NFR-039):** a failure injected after each statement of the confirm leaves every customer, phone, rate and audit row identical; two concurrent confirms of one preview write once and the second answers `replayed: true`; a repeat of the same file previews all "no change".
- **Previewed totals and rows bound to the preview (decision 12):**
  - the integration test of 12.2.8 exactly, with its two variants;
  - the 14.02 unit tests of 12.2.7 (the letters, the token round trip and its size of 4 KB or less, the MAC over `intents`, the `restored` rule, version 1 refused);
  - the golden plan test (12.2.2);
  - the planner's unit tests of the P11 order (12.2.8);
  - a view test that all six Previewed figures of "Applied and previewed" come from `result.previewed`;
  - the four planner tests of decision 12.3.3 (a row shown as a problem row is never `taken`).
- **The download's entry (decision 12.3.1):** the unit and integration tests at `841dea48`: one entry, in the read's transaction, before the return; no entry and no file when the read, the build, the entry or the commit fails, and 503 for the entry and the commit.
- **Origin line:** the migration test asserts `idx_audit_log_object` with its exact columns; the latest-entry read on invented audit rows returns the import add, the restore, or a later entry that hides the line. No `EXPLAIN` assertion, because on a small test table the planner may rightly choose a sequential scan.
- **Format of record:** the round-trip test reads the downloaded file back with ExcelJS and asserts every point of decision 7, then re-imports it with zero changes.
- **NFR-037:** the timing line in CI (fails only above 30 s) and the slowest of three runs at the Windows rehearsal (14.05 AC-3), as in decision 9.
- **NFR-040 and NFR-041:** the role matrix and manifest for every new route and page (Lead and Engineer 403, signed out 401, before the body is read); canaries for every new field on every Engineer-reachable route; the no-`.xlsx` CI check; a forced unique violation leaves no value in the log or the answer.
- **Review:** each critical story's combined security-and-quality review (CLAUDE.md section 9 (2)), which may run on the finished drafts before G8, and the mandatory delta review at merge (DL-747). A delta that touches decisions 3, 4, 5, 6 or 7 in substance is reviewed in full.
- **Review date:** at the first release after CR-04 has run on both set-ups, together with TD-CR04-1.
