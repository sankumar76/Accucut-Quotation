# ADR-023: Customer import: stateless preview and confirm

| Field | Value |
|-------|-------|
| Status | **Proposed (draft; finalise against the 14.01 to 14.04 drafts; merges first after G8)** |
| Date | 2026-12-13 |
| Deciders | solution-architect (+ Santhosh, the delivery lead, through DL-735 to DL-741, DL-743, DL-744, DL-748 and DL-754; master's rulings DL-624, DL-645 (5), DL-742, DL-746, DL-747) |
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
- `previewedAt` is the **database's** `now()` at the preview, so the comparison with `customers.updated_at` uses one clock. `expiresAt` is `previewedAt` plus 30 minutes (ASSUMPTION-84, NFR-041).
- `clearedFields`, `removedNumbers` and `restored` are the preview's totals, so the server, not the browser, holds what the Admin was shown.
- The token is integrity, not secrecy, and holds no customer value. The browser keeps the `File` in memory only, never in `localStorage` or IndexedDB.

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
- **Whole-file checks, in order, each refusing the whole file before any preview:** not an `.xlsx` by content (`.xls`, `.xlsm`, `.csv` refused); over a size limit (1 MB body; the zip directory's declared uncompressed total at most 20 MB and at most 64 entries); no sheet `Customer Master` (compared without regard to capital letters or surrounding spaces); the header rule below; no data row, or more than 2,000.
- **The header rule (BR-091 with DL-624 (1)'s two additions; DL-622 (6) (b) as amended).** All 11 headings are required, matched in any column without regard to capital letters or surrounding spaces. A missing or duplicated required heading refuses the file. A column without a heading that holds data refuses the file. An extra headed column is ignored and named in the preview. The only synonym is `Customer Short Name` for `Customer Code`, on input only.
- **Cells are read from `cell.value`, never from the displayed text (DL-738 (c)).** A number cell becomes whole-number text (`String(n)` for a safe integer), so a `#,##0` cell gives no commas. A negative, fractional or unsafe number in Pincode or Mobile is problem row P10. A text cell is kept as typed, leading zeros included. A hyperlink cell gives its text, never its `mailto:` target. A formula cell gives its stored result, or P10 without one; the portal never calculates.
- **The import never refuses a file for its styling (DL-738 (b)):** widths, fonts, fills, borders, autofilter, gridlines, frozen panes, row heights, number formats, column order or other sheets.

### 3. The password first: an exception to architecture section 6's general order (sizing 3.1, 3.6.1; DL-739)

**Master's rule (DL-739):** "the step-up check comes FIRST, after the session and role checks and before the preview token and the file are examined. Nothing in the uploaded file is parsed, and nothing is written, until the password is verified."

**This is a stated exception to architecture section 6's general order** ("401, then 403, then 400 or 422 for the body's shape, then 404, then 409, and only then a 422 that depends on the value sent"; QLT-02 of AQP-130, DL-142), and to the order of every other step-up action, which checks its target first and the password last. **The refusal order on `POST /api/v1/customers/import/confirm` is:**

1. 401, no session;
2. 403, not the Admin (`withRoute` and the route manifest, before any byte of the body is read);
3. 400 `MALFORMED_UPLOAD` (the code's name is finalised against the drafts, item 8 below) if the body does not begin with a well-formed `password` part, or 413 if the declared length is over 1 MB; **no step-up attempt is counted**;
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
4. **The counts check.** The plan's totals of fields cleared, numbers removed and customers restored must not **exceed** the token's, and every cleared field must be one the preview showed for that row; otherwise 409 `IMPORT_PREVIEW_CHANGED` and nothing is written. Lower totals are expected when rows became P11 and do not refuse. The request's `acknowledged` counts (the tick box of DL-743) must equal the token's when they are not both 0.
5. **Set-based writes,** about eight statements whatever the row count: inserts for adds and their default rates; one update for active customers (with the legacy `phone` dual write); **one restore statement** (`SET deleted_at = NULL, …` where `deleted_at IS NOT NULL`), whose row count must equal the restore rows or the whole transaction rolls back with 409 `IMPORT_CONFLICT`; a delete and insert of `customer_phones` for the changed owners; `recordMany` for the audit (ADR-018). Rates are never written by an update or a restore.
6. **Commit, or roll back on any error.** Database errors map to fixed codes, and PostgreSQL's `detail`, which quotes key values, is dropped.

### 5. Audit events (sizing 3.7; DL-735, DL-740, DL-742)

The event registry (`src/server/services/audit-events.ts`; architecture section 8) gains three events. None keeps any value except the Code and the Name that label a customer entry (DL-742).

| Event | `object_type`, `object_id` | Written by | State |
|-------|----------------------------|------------|-------|
| **`master.restored`** | `customer`, the customer's ID | The confirm, one per restored customer, in its transaction | The Code and the Name, `details` (the field names the file changed, possibly empty), `via: 'import'`. SCR-16 words "Restored by import" |
| **`customer.import.confirmed`** | `customer-import`, the token's `previewId` | The confirm, one per run, in its transaction | The file name (path stripped, control characters removed, at most 100 characters); the counts, restored included; the previewed and applied totals of fields cleared and numbers removed; the Codes of the restored customers; per skipped row the row number, the Code and the reason codes. It is the idempotency record of decision 4 |
| **`customer.list.downloaded`** | `customer-list`, a fresh UUID per download | The download, in its own short transaction **before** the file is streamed; a failure to write is 503 and no file goes out | Who (the actor), when (`created_at`), the row count and the file name (date and time only). No Code, name or other value |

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
| Declared uncompressed size | At most 20 MB in total and 64 entries in the zip directory | A cheap pre-check before ExcelJS reads anything; no new dependency |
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
- **Follow-up actions (with owners):**
  - **solution-architect:** finalise this ADR against the 14.01 to 14.04 drafts (the list below), then mark it Accepted. It merges first, before any CR-04 code PR (14.05 AC-1).
  - **developer (C4-5):** confirm in the reader's first commit that `workbook.xlsx.load` uses JSZip and not unzipper in the installed exceljs; update the comment at the top of `build-workbook.ts`, which says it is "the only file that imports ExcelJS".
  - **developer (C4-1):** add the static rule that no `src` file imports `unzipper` or uses `stream.xlsx.WorkbookReader`.
  - **owner of the shared migrations:** read the `audit_log` row count on each set-up before the migration PR is marked ready (decision 6).
  - **business-analyst:** BR-082's wording, "the same file, proven unchanged" (sizing I-6).
  - **solution-architect, story 14.05 AC-4:** the `architecture` issues for R-C4-1 to R-C4-14 and the `tech-debt` issue TD-CR04-1.

### What is finalised against the drafts before this ADR is Accepted

Each item is checked against the code of the finished drafts, and this ADR or the architecture text is corrected where they differ:

1. The file-level refusal codes of the preview (a missing sheet, the header rule, the row limit, not an `.xlsx`). The sizing names the status classes (400, 413, 422) but not the codes; they are fixed in 14.02's first commit (AQP-599, the answer schema).
2. The preview's answer schema and the token's field names as committed in AQP-599.
3. The file and function names: `readLeadingTextPart`, the import service and repository methods, the writer's file beside `build-workbook.ts`, the thread task kind.
4. The migration's final timestamped name, and the rollback SQL with that name.
5. The JSZip reading of decision 2, against the installed exceljs.
6. The audit state shapes as built in `audit-events.ts`.
7. Whether `bestFit` was set by the writer (allowed, not required).
8. **The code of a malformed upload.** The sizing and SCR-28 (ux-spec 0.47) name it 400 `MALFORMED_UPLOAD`. On `master` at `4f1be5cd`, `with-route.ts:189` maps `MalformedUploadError` to 400 with the code `MALFORMED_REQUEST` (`problem.ts:99`). Either 14.02 adds `MALFORMED_UPLOAD` for the import routes, or SCR-28's table follows the existing code. The screen keys on the status and the state, so the words do not change either way; the developer of AQP-599 picks one and the ux-expert's table matches it.

## Verification

- **Reader condition (DL-645 (5)):** a static import rule (no `unzipper` import and no `stream.xlsx.WorkbookReader` in `src`); a test with an archive built at test time holding a `../` entry name and a sibling-prefix entry name (invented names), read or refused with no file written outside memory; Stage 7 green on the import PR's own run; `npm ls unzipper` showing 0.12.4 or later on every path, in the PR body.
- **Password first (DL-739):** an integration test with a wrong password: the stream is cancelled, the token is never verified, the thread runner is never called, nothing is written, and the shared `stepup` count rises by one; after five failures every step-up action is blocked. Unit tests of the leading-part reader on crafted bodies (a preamble, a filename on the password part, the password not first, a part over 8 KiB, bytes that are not UTF-8: each 400 with no attempt counted). A canary password, wrong and right, appears in no log line, answer, audit row or error.
- **All or none (NFR-039):** a failure injected after each statement of the confirm leaves every customer, phone, rate and audit row identical; two concurrent confirms of one preview write once and the second answers `replayed: true`; a repeat of the same file previews all "no change".
- **Origin line:** the migration test asserts `idx_audit_log_object` with its exact columns; the latest-entry read on invented audit rows returns the import add, the restore, or a later entry that hides the line. No `EXPLAIN` assertion, because on a small test table the planner may rightly choose a sequential scan.
- **Format of record:** the round-trip test reads the downloaded file back with ExcelJS and asserts every point of decision 7, then re-imports it with zero changes.
- **NFR-037:** the timing line in CI (fails only above 30 s) and the slowest of three runs at the Windows rehearsal (14.05 AC-3), as in decision 9.
- **NFR-040 and NFR-041:** the role matrix and manifest for every new route and page (Lead and Engineer 403, signed out 401, before the body is read); canaries for every new field on every Engineer-reachable route; the no-`.xlsx` CI check; a forced unique violation leaves no value in the log or the answer.
- **Review:** each critical story's combined security-and-quality review (CLAUDE.md section 9 (2)), which may run on the finished drafts before G8, and the mandatory delta review at merge (DL-747). A delta that touches decisions 3, 4, 5, 6 or 7 in substance is reviewed in full.
- **Review date:** at the first release after CR-04 has run on both set-ups, together with TD-CR04-1.
