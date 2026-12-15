# ADR-023: Customer import: stateless preview and confirm

| Field | Value |
|-------|-------|
| Status | **Proposed (draft; finalise against the 14.01 to 14.04 drafts; merges first after G8)** |
| Date | 2026-12-13; finalise item 8 closed 2026-12-14 (decision 11); 2026-12-15 decision 12 (the confirm's previewed totals, AQP-584 assumption 1: 12.1 decided, 12.2 **PROPOSED**, waiting for the delivery lead) |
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
- **Whole-file checks, each refusing the whole file before any preview:** the 1 MB body; not a zip archive by content (a `.csv` or an `.xls` sent past the browser); the zip layout (strict) and its directory (at most 20 MB declared uncompressed and 64 entries); the running inflate cap (at most 20 MB really inflated); a workbook that does not open; no sheet `Customer Master` (compared without regard to capital letters or surrounding spaces); the header rule below; no data row, or more than 2,000. **The order, the codes and the words are decision 11.3**, which governs where this line and the sizing differ.
- **The header rule (BR-091 with DL-624 (1)'s two additions; DL-622 (6) (b) as amended).** All 11 headings are required, matched in any column without regard to capital letters or surrounding spaces. A missing or duplicated required heading refuses the file. A column without a heading that holds data refuses the file. An extra headed column is ignored and named in the preview. The only synonym is `Customer Short Name` for `Customer Code`, on input only.
- **Cells are read from `cell.value`, never from the displayed text (DL-738 (c)).** A number cell becomes whole-number text (`String(n)` for a safe integer), so a `#,##0` cell gives no commas. A negative, fractional or unsafe number in Pincode or Mobile is problem row P10. A text cell is kept as typed, leading zeros included. A hyperlink cell gives its text, never its `mailto:` target. A formula cell gives its stored result, or P10 without one; the portal never calculates.
- **The import never refuses a file for its styling (DL-738 (b)):** widths, fonts, fills, borders, autofilter, gridlines, frozen panes, row heights, number formats, column order or other sheets.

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
4. **The counts check.** The plan's totals of fields cleared, numbers removed and customers restored must not **exceed** the token's, and every cleared field must be one the preview showed for that row; otherwise 409 `IMPORT_PREVIEW_CHANGED` and nothing is written. Lower totals are expected when rows became P11 and do not refuse. The request's `acknowledged` counts (the tick box of DL-743) must equal the token's when they are not both 0. **(2026-12-15: the clause "every cleared field must be one the preview showed for that row" cannot be checked with the claims of decision 1 and is not built at `f8d44ce7`; only the totals are checked. See 12.2, PROPOSED.)**
5. **Set-based writes,** about eight statements whatever the row count: inserts for adds and their default rates (decision 11.2); one update for active customers (with the legacy `phone` dual write); **one restore statement** (`SET deleted_at = NULL, …` where `deleted_at IS NOT NULL`), whose row count must equal the restore rows or the whole transaction rolls back with 409 `IMPORT_CONFLICT`; a delete and insert of `customer_phones` for the changed owners; `recordMany` for the audit (ADR-018). Rates are never written by an update or a restore.
6. **Commit, or roll back on any error.** Database errors map to fixed codes, and PostgreSQL's `detail`, which quotes key values, is dropped.

### 5. Audit events (sizing 3.7; DL-735, DL-740, DL-742)

The event registry (`src/server/services/audit-events.ts`; architecture section 8) gains three events. None keeps any value except the Code and the Name that label a customer entry (DL-742).

| Event | `object_type`, `object_id` | Written by | State |
|-------|----------------------------|------------|-------|
| **`master.restored`** | `customer`, the customer's ID | The confirm, one per restored customer, in its transaction | The Code and the Name, `details` (the field names the file changed, possibly empty), `via: 'import'`. SCR-16 words "Restored by import" |
| **`customer.import.confirmed`** | `customer-import`, the token's `previewId` | The confirm, one per run, in its transaction | The file name (path stripped, control characters removed, at most 100 characters); the counts, restored included; the previewed and applied totals of fields cleared and numbers removed; the Codes of the restored customers; per skipped row the row number, the Code and the reason codes. It is the idempotency record of decision 4. **Its "previewed" part is the token's three counts only (restored, fields cleared, numbers removed; decision 12.1)** |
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
  Its row count must equal the number of adds times the number of items, which the lock holds still. Otherwise the transaction rolls back with 409 `IMPORT_CONFLICT`.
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

### 12. The confirm's previewed totals (AQP-584 assumption 1; 2026-12-15)

Read from the 14.03 draft (AQP-584, PR #1112) at `f8d44ce7`: `customer-import-token.ts` (both), `customer-import-confirm-service.ts`, `customer-import-result.ts`, `customer-import-plan.ts`, `use-customer-import.ts` and `customer-import-result-view.tsx`.

**The question.** The token carries three of the preview's totals (decision 1). So the summary entry `customer.import.confirmed` keeps only those three as "Previewed". SCR-28's card "Applied and previewed" takes the other previewed figures (to add, to update, rows skipped) from the preview the browser holds. Is that acceptable, or must the server attest every previewed total?

#### 12.1 Decided: the other previewed figures are display-only

**As built, and accepted:**

- The summary entry's before side is `{ restored, clearedFields, removedNumbers }`, taken from the **verified token**, never from the request. Its after side, the applied counts, comes from the plan made inside the transaction.
- The card's Previewed column comes from the preview the page holds. The hook keeps that same preview (`held`) next to the result.

**Why it is acceptable:**

1. **The audit's integrity is not affected.** Every figure in the entry comes from the server: the previewed part from the signed token, the applied part from the re-plan under the lock. The browser sends only two things that reach the check or the entry:
   - the acknowledged counts, which must equal the token's (decision 4, step 4);
   - the file name, cleaned by `safeImportFileName`.

   A tampered browser cannot put a false figure in the audit.
2. **The display is not stale.** The held preview is the server's own answer for this Admin and this exact file (the SHA-256 is checked). It lives in the page's memory only. A replay of the result (a double press, or a retry after a lost answer) can only come from the same page with the same preview, because nothing survives leaving the page.
3. **A signed total would not protect the display.** A script that could rewrite the page's state (an injected script, a hostile browser extension) could just as well rewrite the preview before Confirm, or the result itself. What the page draws is only as trustworthy as the page.
4. **No write depends on these figures.** Every write is bounded by three things: the file (its SHA-256), the re-plan under the lock (P11), and the token's capped totals of clears, removals and restores.
5. **The records are complete without them.** DR-018 and BR-097 ask for the **applied** counts: rows read, added, updated, restored, unchanged, skipped and with warnings. The after side holds them, and rows read is their sum. 14.03 AC-9 asks for the previewed and applied totals of cleared fields and removed numbers, and the entry holds those, plus the restored count. No requirement asks for previewed adds or updates.

**The rules:**

- **To add, to update and rows skipped, in the Previewed column, are display-only.** They are drawn from the held preview. They are never sent to the server, written to the audit or logged.
- **The audit's "Previewed" part is exactly the three attested counts.** SCR-16 reads `Previewed 2 to restore, 4 fields to clear, 4 numbers to remove → Applied 5 added, 4 updated, 2 restored, 2 fields cleared, 3 numbers removed. …` (`previewedWords` as built). ux-spec section "Customer entries" draws `Previewed 5 to add, 5 to update, …`, so its sample line must be corrected by the ux-expert, unless 12.2 option A is chosen.
- **The three attested rows of the card should show `result.previewed`, not the held preview** (minor, 14.03): brought back, fields cleared and numbers removed. The screen and the audit then show the same attested figure, and a replay shows the first confirm's stored figures. At `f8d44ce7`, `CompareTable` takes all six rows from `preview.totals`. For an honest page the figures are equal.

**Security posture: unchanged.** The token, its claims, the checks and the audit shape stay as in decisions 1, 4 and 5.

#### 12.2 PROPOSED, waiting for the delivery lead: binding each written row to the preview

**What the re-plan does not catch.** This was found while answering 12.1, in `crossReasons` and `planImport` at `f8d44ce7`.

- **How a problem row gets written.** A row is P06 at the preview because another customer, B, holds its Name. If B is renamed before the confirm, B no longer holds that Name, so the row has no problem at the confirm. Its own customer, A, is unchanged, so it is not P11. It is written as an update, or as an add when its Code matches nobody. The Admin was shown it as a problem row, not as a write.
- **How it can clear fields the Admin never saw.** The counts check (decision 4, step 4) caps only the **totals**. Suppose another row that would have cleared fields becomes P11 in the same window. Then the new row's clears fit inside the token's totals and are applied: fields are cleared on a customer whose clearing the preview never showed. The per-row clause of decision 4, step 4, would forbid this, but it is not built and the claims of decision 1 cannot support it.
- **Likelihood: low.** It needs an Admin to rename the clashing customer between the preview and the confirm (at most 30 minutes). For clears to pass, it also needs an edit of another customer in the file.
- **Impact.** One or more customers changed, possibly with fields or numbers cleared, without being shown. The result shows `Higher` for updates. The `master.edited` entry records the change truthfully. It is put right by importing the copy downloaded first (DL-735).

**Option A (the architect's recommendation): the token also binds each row's kind.**

- **Two new claims.**
  - `rows`: one 2-bit code per data row, in the file's order. 0 means not written (no change, or a problem); 1 add; 2 update; 3 restore. Packed and base64url, so at most 500 bytes at 2,000 rows.
  - `problemRows`: a count.
- **The confirm's new check.** A planned add, update or restore whose code at the preview is not the same kind is skipped as **P11**. It is not refused with a 409, in line with BR-096.
- **Why that closes the gap.** The file is identical (SHA-256), and an update or restore row's customer is unchanged since `previewedAt` (or the row is already P11). So every row that passes has the diff the preview showed, and the per-row clause of decision 4, step 4, holds. The totals check stays as defence in depth.
- **What it also gives.** The server knows every previewed total. To add, to update and to restore come from `rows`, and rows skipped from `problemRows`. So:
  - the summary's before side holds all six figures, and SCR-16 matches the ux-spec as drawn;
  - the card takes every Previewed figure from `result.previewed`;
  - 12.1's display-only rule then covers nothing.
- **What does not change.** The token still holds no customer value (kinds and counts only; NFR-041), and it stays about 1 KB in the `Import-Preview-Token` header. `v` stays 1, because no token has been issued outside a test; it becomes 2 if a CR-04 build has been deployed anywhere before the change.
- **Cost: about half a developer-day** across the 14.02 and 14.03 drafts:
  - the preview builds the codes;
  - the claims schema;
  - the confirm's check;
  - the summary's before side;
  - tests for the rename case and the swap case.

  Both are critical stories, so each needs a delta review (CLAUDE.md section 9 (2); DL-747).

**Option B: accept the build as it is.**

- Decision 4, step 4, becomes totals-only, and its per-row clause is struck.
- The case above is recorded as residual risk R-C4-15. Its controls are Download first, the `Higher` badge and the audit.
- 12.1 stands as decided.
- Cost: none.

**The effect on the security posture.** Both options change ADR-023. A keeps the posture as written and makes the build meet it. B lowers the written posture to what is built. So the delivery lead decides. Until then:

- decision 1's claims stay as built;
- 14.03 is not marked ready;
- the clause of decision 4, step 4, carries the note above.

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
- **Follow-up actions (with owners):**
  - **solution-architect:** finalise this ADR against the 14.01 to 14.04 drafts (the list below), then mark it Accepted. It merges first, before any CR-04 code PR (14.05 AC-1).
  - **developer (C4-5):** confirm in the reader's first commit that `workbook.xlsx.load` uses JSZip and not unzipper in the installed exceljs; update the comment at the top of `build-workbook.ts`, which says it is "the only file that imports ExcelJS".
  - **developer (14.02, AQP-583):** make `IMPORT_FILE_TOO_LARGE_MESSAGE` read as in ux-spec 0.48, and have `customer-import-screen.tsx` use it rather than an inline copy (decision 11.3). Write the route tests in the order of 11.3.
  - **developer (14.03):** answer every `MalformedUploadError` of the confirm with 400 `MALFORMED_UPLOAD`. Add the rates of new customers with the single statement of 11.2.
  - **developer (C4-1):** add the static rule that no `src` file imports `unzipper` or uses `stream.xlsx.WorkbookReader`.
  - **owner of the shared migrations:** read the `audit_log` row count on each set-up before the migration PR is marked ready (decision 6).
  - **business-analyst:** BR-082's wording, "the same file, proven unchanged" (sizing I-6).
  - **solution-architect, story 14.05 AC-4:** the `architecture` issues for R-C4-1 to R-C4-14 and the `tech-debt` issue TD-CR04-1.
  - **developer (14.03, AQP-584):** draw the three attested rows of "Applied and previewed" from `result.previewed` (decision 12.1).
  - **ux-expert:** unless 12.2 option A is chosen, correct the SCR-16 sample line of the import summary to the three attested previewed counts (decision 12.1).
  - **delivery lead:** answer 12.2 (option A or B). On A, the developers of 14.02 and 14.03 build it, and the architect marks 12.2 decided. On B, the architect strikes the per-row clause of decision 4, step 4, and adds R-C4-15.

### What is finalised against the drafts before this ADR is Accepted

Each item is checked against the code of the finished drafts, and this ADR or the architecture text is corrected where they differ:

1. The file-level refusal codes of the preview (a missing sheet, the header rule, the row limit, not an `.xlsx`). The sizing names the status classes (400, 413, 422) but not the codes; they are fixed in 14.02's first commit (AQP-599, the answer schema).
2. The preview's answer schema and the token's field names as committed in AQP-599.
3. The file and function names: `readLeadingTextPart`, the import service and repository methods, the writer's file beside `build-workbook.ts`, the thread task kind.
4. The migration's final timestamped name, and the rollback SQL with that name.
5. The JSZip reading of decision 2, against the installed exceljs.
6. The audit state shapes as built in `audit-events.ts`.
7. Whether `bestFit` was set by the writer (allowed, not required).
8. ~~**The code of a malformed upload.**~~ **Closed 2026-12-14 by decision 11.** It is 400 `MALFORMED_UPLOAD` on the import routes only, through `upload.malformedIsUpload` (11.1). The picture upload keeps `MALFORMED_REQUEST`, and ux-spec 0.48 section 0.11.13 matches. Decision 11 also records the rates of an add (11.2), the preview's refusal order with a code and words for every step (11.3), and the zip decisions (11.4). The original question: the sizing and SCR-28 (ux-spec 0.47) named the code 400 `MALFORMED_UPLOAD`, while `master` at `4f1be5cd` mapped `MalformedUploadError` to 400 `MALFORMED_REQUEST`.
9. **Decision 12.2 (PROPOSED, 2026-12-15):** the delivery lead's answer, A or B, on binding each written row to the preview. This ADR is not marked Accepted before that answer.

## Verification

- **Reader condition (DL-645 (5)):** a static import rule (no `unzipper` import and no `stream.xlsx.WorkbookReader` in `src`); a test with an archive built at test time holding a `../` entry name and a sibling-prefix entry name (invented names), read or refused with no file written outside memory; Stage 7 green on the import PR's own run; `npm ls unzipper` showing 0.12.4 or later on every path, in the PR body.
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
- **Previewed totals (decision 12.1):**
  - a unit test that the summary's before side equals the verified token's three counts, whatever `acknowledged` and the held preview say;
  - a view test that the three attested rows of "Applied and previewed" show `result.previewed`.
- **Rows bound to the preview (decision 12.2, only if option A is chosen):**
  - the rename case: a row that is P06 at the preview against customer B is P11 at the confirm after B is renamed;
  - the swap case: one update row that clears fields becomes P11, and a P06 row becomes writable with the same number of clears. The second row is P11, and no field outside the preview is cleared;
  - the token codec: 2,000 rows round-trip, and a changed `rows` claim fails the MAC.
- **Origin line:** the migration test asserts `idx_audit_log_object` with its exact columns; the latest-entry read on invented audit rows returns the import add, the restore, or a later entry that hides the line. No `EXPLAIN` assertion, because on a small test table the planner may rightly choose a sequential scan.
- **Format of record:** the round-trip test reads the downloaded file back with ExcelJS and asserts every point of decision 7, then re-imports it with zero changes.
- **NFR-037:** the timing line in CI (fails only above 30 s) and the slowest of three runs at the Windows rehearsal (14.05 AC-3), as in decision 9.
- **NFR-040 and NFR-041:** the role matrix and manifest for every new route and page (Lead and Engineer 403, signed out 401, before the body is read); canaries for every new field on every Engineer-reachable route; the no-`.xlsx` CI check; a forced unique violation leaves no value in the log or the answer.
- **Review:** each critical story's combined security-and-quality review (CLAUDE.md section 9 (2)), which may run on the finished drafts before G8, and the mandatory delta review at merge (DL-747). A delta that touches decisions 3, 4, 5, 6 or 7 in substance is reviewed in full.
- **Review date:** at the first release after CR-04 has run on both set-ups, together with TD-CR04-1.
