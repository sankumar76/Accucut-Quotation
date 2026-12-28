# Review Report: CR-04 final full review, Performance

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review round | 1 (final full review, CLAUDE.md section 9 rule 3) |
| Scope | CR-04 customer master: the full record, the customer page, Excel import and download (#1100, #1101, #1106, #1112, #1110 and #1220) |
| Commit reviewed | `9ba739b0` (G8 candidate) |
| Date | 2026-12-28 |
| **Verdict** | **REQUEST CHANGES** (one Major, PRF-01) |

## Summary

The import and the download are sound on the server. No N+1 pattern was found. The preview reads all customers in one query, and the Confirm writes with about 15 statements whatever the row count. The transaction has its own 30 s budget and statement timeout. CI on the candidate previews 2,000 rows against 2,000 customers in 1.6 s.

The one significant defect is on the screen side. The Customers list draws every customer twice (table and cards) with no paging. Its blocking time is already at the NFR-009 limit at the 500-customer planning volume, and one import file can add 2,000.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 |
| Minor | 4 |
| Info | 2 |

## Checks Run

| Check | Source | Result |
|-------|--------|--------|
| NFR-009 first-load JavaScript | CI run 52232730036, job "Stages 1 to 11b", on `9ba739b0` | `/masters/customers` 187,551 B, `/[id]` 199,673 B (327 B left), `/new` 187,768 B, `/import` 186,517 B; limit 200,000 |
| Preview time, 2,000 rows against 2,000 customers | Same job | 1,626 ms |
| Confirm, 2,000 rows (1,000 updates, 1,000 adds, 15 items) | Same job | Passed. The whole test (seed, workbook, preview, confirm, checks) took 4,711 ms. The Confirm time alone is not printed |
| NFR-009 TBT, `/masters/customers`, Wi-Fi profile, 500 customers | Nightly runs 51535693927, 51748930938, 51914249950, 52073410611 (all after the CR-04 merge) | Medians 205, 190, 155, 129 ms (limit 200) |
| NFR-011 reads, 500 customers x 50 items, 25 users | Nightly run 52073410611 | List p95 58 ms (72.3 KB); one customer page p95 92 ms |
| Local tests, builds, browser, containers | Not run (brief) | Costs not taken from a CI log are **estimates** from the code |

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| PRF-01 | Major | `src/components/features/masters/customer-list.tsx:203-214`; `use-customers.ts:30-33`; `src/server/repositories/customer-repository.ts:277-291` | NFR-009; NFR-011 | Every customer is read, sent, rendered and hydrated in both a table and a card list. No paging or limit | At 500 customers TBT is at the 200 ms limit (one of four nightly medians is over). At 2,000 a breach is near certain (estimate) | Page the drawn rows (50, "Show 50 more"); keep the search over the whole list |
| PRF-02 | Minor | `tests/integration/masters/customer-import-confirm-load.test.ts:35-38, 173-176`; `customer-import-repository.ts:176-178`; `customer-import-confirm-service.ts:182` | NFR-037; NFR-011; NFR-038 | The heaviest Confirm is not tested, its time is not recorded on a green run, and NFR-037 is not measured on the target | 2,000 adds at 50 items is 100,000 rate rows and about 11 MB of audit JSON in one transaction. The test covers 15,000 | Add the case, print the timing line, run the three Windows rehearsal runs |
| PRF-03 | Minor | `src/components/features/masters/customer-import-result-view.tsx:152-176, 211-236, 266-308, 379`; `:68-80` | NFR-009 (spirit); NFR-038 | The result step draws every added, restored, skipped and warned row at once, table and cards. The preview step pages at 50 | A 2,000-add result is about 4,000 row or card elements in one render (estimate 1 s or more on a phone-class CPU) | Reuse the preview's `Paged` |
| PRF-04 | Minor | `/masters/customers/[id]` (`src/components/features/masters/customer-page.tsx`); `scripts/lib/js-budget.ts:12` | NFR-009 (200 KB) | 327 B of JavaScript headroom left (GitHub #1193, #1116) | No breach today. The next change on this route, a hardening fix included, is likely to fail stage 11b | Move an edit-only part behind `import()` (#1116) before any fix touches the page |
| PRF-05 | Minor | `src/lib/masters/customer-import-limits.ts:15`; `src/server/repositories/customer-download-repository.ts:45-50`; `docs/02-product/prd.md:315` | NFR-011; NFR-038. Owner: product-manager | The import caps one file at 2,000 rows; the portal does not cap customers. NFR-011 plans for 500 | Above 2,000 active customers the downloaded list cannot be imported back whole. Other master-data paths are tested at 500 only | State the planning volume; say in the download or import words that a list over 2,000 rows must be split |
| PRF-06 | Info | `customer-import-confirm-service.ts:176-184, 227-236` | NFR-007; NFR-013 | Each imported add stores every rate in its audit entry | About 3 MB at 15 items and 11 MB at 50 items for 2,000 adds, kept for good (estimate) | No change needed; count it in backup sizing |
| PRF-07 | Info | `src/server/repositories/database-errors.ts:160-173`; `customer-import-confirm-service.ts:254-260` | NFR-037 | A Confirm that ran past Prisma's 30 s (`P2028`) is not translated, so it answers 500 and not 503 busy | The screen text is the same "could not finish" message; only the status and the log differ. Unlikely at the estimated times | Map `isTransactionClosed` to `DatabaseBusyError` here, as the revert does |

## Detailed notes

### PRF-01: the Customers list grows with every customer, twice

**Current** (`customer-list.tsx:203-214`)

```tsx
<div className="hidden md:block"><CustomerTable {...props} /></div>
<div className="md:hidden"><CustomerCards {...props} /></div>
```

CSS hides one tree, but both are server-rendered, sent and hydrated. Each customer has a row and a card, each with a link, two buttons, icons and a phone list. The search box filters in memory and re-renders both trees on each key (`use-customers.ts:30-33`).

**Cost.**

| Customers | Evidence | TBT |
|-----------|----------|-----|
| 186 (the first import named in NFR-037) | estimate | well under 200 ms |
| 500 (NFR-011) | measured, four nightly runs | 129 to 205 ms |
| 2,000 (one import file) | **estimate**, from four times the rows | several times the limit, likely over 500 ms; typing in the search also likely over 200 ms per key |

- The 500-customer seed has names and codes only (`scripts/seed-lighthouse-data.ts:81`). Real rows with phones and e-mails are heavier, so the measured figures are on the light side.
- The server list query is a single statement and is fast (p95 58 ms at 500). It is not the problem.
- **Fix.** Draw `list.shown.slice(0, count)` in both trees, with the preview's `Paged` control moved to `components/shared`. The route has 12,449 B of JavaScript headroom. Paging changes what the screen shows, so ux-expert should confirm it.
- **Test.** A component test that 2,000 items draw at most 50 rows; add phones to the Lighthouse seed.
- **Why Major and not Critical.** The stated volume is 500 and the first import is far smaller. If the DL confirms the customer count will stay near 200, master can reasonably treat this as Minor.

This also answers SQR-585-10: across the merged stack the list meets 200 ms in three of four nightly runs, with one at 205 ms on a slower runner.

### PRF-02: what the volume tests cover

| Case | Covered |
|------|---------|
| Preview, 2,000 rows against 2,000 customers | Yes, time printed (`customer-import-reader.test.ts`) |
| Confirm, 1,000 updates and 1,000 adds, 15 items | Yes, 30 s bound; time shown only on failure |
| Confirm, 2,000 adds, 50 items | **No** |
| Confirm timing line in CI, as NFR-037 asks | **No** |
| NFR-037 slowest of 3 on the Windows rehearsal | **No** (the CR-03 final QA report also says not measured) |
| Download, 2,000 customers | Writer only, sparse rows, no time assertion |
| Result screen, 2,000 rows | **No** |
| Customers list above 500 | **No** |

**Estimate for the untested case:** 4 to 8 s on CI-class hardware. That is well inside the 30 s budget and statement timeout, but the margin to NFR-037's 10 s on a small Windows PC is not proven. The fix is one more `it` with 35 extra items and 2,000 adds, writing the same JSON line as the preview test.

### Answers to the review questions

- **Parse cost and memory.** The upload is capped at 1 MB and 20 MB unzipped. ExcelJS runs in a worker with a 256 MB heap and 30 s limit, sharing the two export places, so the main process is protected. The entries are inflated twice (cap check, then ExcelJS); that is bounded and acceptable.
- **Planning.** `planImport` uses maps and is linear for normal files. It has a quadratic corner only when very many rows share one Code or Name (`customer-import-plan.ts:98-106, 137`); at the 2,000 cap this is under a second (estimate). No finding.
- **Queries.** Preview: `now()` and one read. Confirm: set-based writes and audit inserts in batches of 1,000. No N+1.
- **Transaction and locks.** The file is read before the transaction. Inside it, the `process_items` lock comes first, then customer rows in ID order. Reads are not blocked. Other customer and Process Master writes wait, and are refused as busy after about 10 s. With the estimated times they should only wait. The budget is 5 s wait, 30 s run, `SET LOCAL statement_timeout` 30 s.
- **ADR-025.** It governs migrations only. The CR-04 migration predates it and is frozen. ADR-025's note that app transactions take milliseconds does not hold for a running import (up to 30 s); its pre-flight would then refuse a deploy, which is the safe outcome.
- **Download.** Built whole in the export thread and sent as one buffer, not streamed. A few hundred KB at 2,000 customers (estimate). The transaction stays open during the build under the default 10 s. That is enough at 2,000, so SQR-585-11 needs no own budget at this volume.
- **Customer page.** Three or four indexed reads, phones capped at 10, origin line from `idx_audit_log_object`. No finding apart from PRF-04.

### PRF-05: 500 planned, 2,000 per file

This carries PRF-05 of the CR-03 final review. One import can quadruple the planning volume. Imported customers start at default rates, so a Process Master default change then moves all of them (one entry each, under the 10 s budget), and a full revert writes up to four times the tested rows. These paths are tested at 500 only. By estimate they stay inside their time budgets at 2,000, but the revert (p95 1.1 s at 500) would come near NFR-033's 5 s at about 4.5 s, and the CR-03 preview finding (its PRF-01) is not helped. The reachable limit that bites first is the round trip: the download has no row cap and the import refuses over 2,000.

## NFR impact

| NFR | Risk | Findings |
|-----|------|----------|
| NFR-009 pages (TBT 200 ms) | At the limit at 500 customers; breach expected well above | PRF-01, PRF-03 |
| NFR-009 first-load JavaScript 200 KB | Met; 327 B left on the customer page | PRF-04 |
| NFR-011 capacity 500 x 50 | Server reads met; list screen marginal | PRF-01, PRF-05 |
| NFR-037 import time 10 s | Likely met (estimate); not measured on the target | PRF-02, PRF-07 |
| NFR-038 limits (1 MB, 2,000 rows) | Enforced; not aligned with NFR-011 | PRF-05 |

## Positive observations

- Set-based writes and one read for the plan; the design holds up at volume.
- Parsing and workbook building run off the main thread with heap and time limits, and a busy pool refuses at once.
- Timing lines on both import routes, with no values.
- Client files are kept free of zod, and the preview, confirm and result steps load on demand.
- The preview pages at 50 rows.

## Verdict rationale

REQUEST CHANGES for PRF-01: the one main customer screen does not hold NFR-009 with margin at the planning volume and has no bound above it. PRF-02 to PRF-05 are Minor and do not block on their own. If PRF-04's route is edited in the hardening window, do #1116 first.

## Issues for other roles

- product-manager: PRF-05 (planning volume, 500 or 2,000); record NFR-037 as not measured for G8.
- ux-expert: paging on the Customers list and the result step (PRF-01, PRF-03).
- qa-engineer: the three NFR-037 rehearsal runs (PRF-02).

## Re-review history

| Round | Date | Findings re-checked | Result |
|-------|------|---------------------|--------|
| 1 | 2026-12-28 | First round | REQUEST CHANGES |
