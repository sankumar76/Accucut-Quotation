# Review Report: CR-03 final full review, Performance

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review round | 1 (final full review, CLAUDE.md section 9 rule 3) |
| Scope | CR-03 "Checkpoints include master data" on `master` |
| Commit reviewed | `9ba739b0` (G8 candidate) |
| Date | 2026-12-28 |
| **Verdict** | **REQUEST CHANGES** (one Major, PRF-01) |

## Summary

The revert itself is sound for performance. It is set-based, has no N+1 pattern, has a bounded lock window, and its reading of record has a wide margin (p95 1124.3 ms against 5000 ms).

The one significant defect is in the revert preview. Its material-usage statement does work proportional to (parts) x (removed materials), converting each part's JSON to text once per pair. The speed tests remove only one material, so they cannot see it. With many removed materials the preview can pass its 2 s budget, then the 10 s statement limit, and the screen then offers no Revert button.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 |
| Minor | 1 |
| Info | 3 |

## Checks Run

| Check | Source | Result |
|-------|--------|--------|
| NFR-033 reading of record | CI run 52205275052 log, head `b0d60749` | Revert p95 1124.3 ms, median 1026.1 ms, max 1181.1 ms (limit 5000 ms). Preview p95 249.1 ms, median 222.3 ms (limit 2000 ms). Self-check probe d1 and d2 passed. Highest outside load 1.9 %. 4 vCPU hosted runner |
| Reading still applies to the candidate | `git diff b0d60749 HEAD` over `src/server`, `src/lib/config`, `prisma`, `tests/perf` and the preview volume support file | No difference |
| NFR-009 first-load JavaScript | CI run 52228942069, stage 11b, on `254084be` (one commit before the candidate) | `/config/checkpoints` 187,845 bytes gzip and `/config/checkpoints/deleted` 179,509, limit 200,000. CI on `9ba739b0` was still running when read |
| New dependencies | `git diff b893089f~1 HEAD -- package.json package-lock.json` | None |
| Local tests, builds, browser, containers | Not run (brief) | All costs below that are not from a CI log are **estimates** from the code |

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| PRF-01 | Major | `src/server/repositories/revert-preview-repository.ts:127-145` (statement at 133-139); called from `src/server/services/config-revert-preview-service.ts:98` | NFR-033 (preview p95 2 s); NFR-011 | `lower(n.inputs::text)` is evaluated for every (part, removed material) pair, over the parts of all Draft, Prepared, Approved and Quoted estimates | Estimated breach of 2 s, and at larger values a 503 that blocks the revert from the screen | Convert each part's text once; aggregate in SQL; add a volume case with many removed materials |
| PRF-02 | Minor | `src/server/services/config-checkpoint-service.ts:415-422`; `src/server/services/deleted-checkpoint-service.ts:108-112` and `:147-149` | NFR-010 | Every list of checkpoints or deleted checkpoints reads, validates, serialises and hashes all of today's master data, even when no row can be Current | Estimated 150 to 300 ms of mostly synchronous work at 25,000 rate rows, on each open and each refresh of SCR-21 | Read the masters only when some row has a content hash and names the latest version |
| PRF-03 | Info | `src/server/services/config-checkpoint-service.ts:286-292` | NFR-007 | A full revert writes about 500 customer audit entries, each with up to 50 rates before and after | Estimated 12 KB per entry, about 6 MB per full revert, in the append-only log | No change needed now; keep in mind for backup size and history page weight |
| PRF-04 | Info | `src/app/api/v1/config/checkpoints/[id]/revert/route.ts`, `.../revert-preview/route.ts` | NFR-033; RISK-067 | No timing log line for the revert or the preview | Real p95 on the hosting machine cannot be read from logs | Add a value-free timing line, as the two customer import routes have |
| PRF-05 | Info | `docs/02-product/prd.md:315` (NFR-011) and `:996` (NFR-038) | Owner: product-manager | NFR-011 plans for up to 500 customers, but one import file may hold 2,000 rows | NFR-033 is stated and tested at 500 customers only. This review assumed 500 | State whether 500 is still the planning volume |

## Detailed notes

### PRF-01: the preview's material scan grows as parts x removed materials

**Current** (`revert-preview-repository.ts:133-139`)

```sql
SELECT DISTINCT lower(removed.id), e.status, e.id
FROM estimates e
JOIN estimate_nodes n ON n.estimate_id = e.id
CROSS JOIN jsonb_array_elements_text($1::jsonb) AS removed(id)
WHERE e.status IN ('DRAFT','PREPARED','APPROVED','QUOTED')
  AND position('"' || lower(removed.id) || '"' IN lower(n.inputs::text)) > 0
```

The filter refers to both `n` and `removed`, so PostgreSQL runs `n.inputs::text` and `lower()` for every pair. The revert's own statement for the same question already avoids this with a `MATERIALIZED` step (`master-revert-repository.ts:290-301`, comment at 289: "once each (not once for every material asked about)").

**Cost (estimate, not measured).** The whole preview median was 222 ms with 17,500 parts and 1 removed material, so one pair costs no more than about 13 microseconds; 3 to 10 microseconds is assumed.

| Parts scanned | Removed materials | Pairs | Estimated scan time |
|---------------|-------------------|-------|---------------------|
| 17,500 (the test seed) | 1 | 17,500 | under 0.2 s (matches the reading) |
| 17,500 | 35 | 612,500 | 2 to 6 s: over the 2 s budget |
| 17,500 | 200 (NFR-011 materials) | 3,500,000 | 10 to 35 s: over the 10 s statement limit |
| 200,000 (history of locked estimates) | 10 | 2,000,000 | 6 to 20 s |

Two things make both factors grow in real use:

- Approved and Quoted estimates are never removed, so the parts scanned grow with the portal's age.
- The removed materials are those added since the checkpoint. A checkpoint saved before a batch of materials was typed or added removes the whole batch.

**What the Admin sees.** At the statement limit (`prisma-client.ts:47`, 10 s) or the transaction limit (`transaction.ts:94`, 10 s) the preview answers 503. The dialog then offers only "Try again" (`revert-dialog-model.ts:25`), and each try fails the same way, so that checkpoint cannot be reverted to from the screen.

It is rated Major and not Critical because the figures are not measured, the action is rare and for the Admin only, and no data is lost. If a timed run confirms the 503 at a realistic seed, raise it to Critical.

**Suggested**

```sql
SELECT DISTINCT removed.id AS "id", p.status AS "status", p.estimate_id AS "estimateId"
FROM (
  SELECT e.status::text AS status, e.id::text AS estimate_id, lower(n.inputs::text) AS text
  FROM estimates e JOIN estimate_nodes n ON n.estimate_id = e.id
  WHERE e.status IN ('DRAFT','PREPARED','APPROVED','QUOTED')
  OFFSET 0            -- keeps the conversion once per part, without holding all parts in temp space
) p
CROSS JOIN LATERAL (
  SELECT r.id FROM jsonb_array_elements_text($1::jsonb) AS r(id)
  WHERE position('"' || r.id || '"' IN p.text) > 0   -- the parameter is already lower case
  OFFSET 0
) removed
```

- Confirm with `EXPLAIN (ANALYZE)` on a local test database that the conversion runs once per part.
- Aggregate in SQL (open count per material, distinct locked count) so that up to (estimates x materials) rows are not returned and parsed.
- Extend `tests/perf/checkpoint-revert-preview-500x50.test.ts` with a case that removes about 100 materials, and take the reading again.

The revert's own scan (`master-revert-repository.ts:290-301`) converts each part once and is acceptable. It still does one `position` per pair inside the lock window, so the same large case should be timed for the revert too.

### PRF-02: master data hashed on every list

`isCurrentCheckpoint` is false unless the row has a content hash and names the latest version. When no listed row does (for example right after a configuration change), the 25,000-row read and hash cannot change the answer.

```ts
const rows = await checkpoints.listCheckpoints();
const latest = await configurations.findLatestRef();
const comparable = latest !== null && rows.some((row) => row.contentHash !== null && row.versionId === latest.id);
const todayHash = comparable ? hashMasterSnapshot(await snapshots.readMasterSnapshot()) : null;
```

The same guard fits `listDeletedCheckpoints` and `restoreCheckpoint`.

## Do the speed tests represent the worst case?

| Dimension | In the tests | Judgement |
|-----------|--------------|-----------|
| Customer rate cells | All 25,000 changed, all 50 defaults | Worst case at NFR-011 |
| Customer audit entries | About 500, each with all rates | Worst case; included in the reading |
| Materials removed | **1** (`checkpoint-revert-volume.test.ts:230`; `revert-preview-volume.ts:179-180`) | **Not representative** (PRF-01) |
| Approved and Quoted estimates | 10 of 500 parts | Fixed; the dimension that grows with time is not varied (PRF-01) |
| Concurrent load (NFR-010, 25 users) | None | Accepted: the revert is rare and the margin is about 4 times |
| Machine | 4 vCPU hosted runner | The judged reading on the hosting machine stays open until H1 (RISK-067) |

## Examined, no finding

- **Query counts, N+1.** Revert and preview use a fixed number of set-based statements. The automatic checkpoint name search is bounded and asks for all held names in one statement. Audit entries go through `recordMany` in batches of 1,000 rows.
- **Transaction and lock scope.** Six `SHARE ROW EXCLUSIVE` table locks in a fixed order from step 2 to commit (about 1.1 s measured, 20 s budget, 10 s per statement). Plain reads are not blocked. The argon2id check runs inside this window on a second pooled connection; acceptable for a rare action by one role. The delete and restore take `NOWAIT` row locks and the purge a 200 ms `lock_timeout`. The CR-03 migration sets `lock_timeout = '5s'` (ADR-025).
- **Memory.** A revert holds two snapshots, one canonical string of about 1.5 MB and about 6 MB of audit text: tens of MB at peak (estimate), released with the request. The digest cache is a `WeakMap`, so it does not leak.
- **Snapshot storage.** De-duplicated by hash; the size was accepted by the DL (DL-953). The foreign key to `master_snapshots` is indexed, and the delete guard's audit count uses `idx_audit_log_object`.
- **Front end.** No new dependency. The revert and delete dialogs load on first press. Both routes are within the JavaScript budget (`/config/checkpoints` has about 12 KB left).
- **AQP-685 (#1218) re-check.** `listCustomerIds` adds one statement returning about 500 IDs. The default-rate insert stays set-based. No measurable cost.
- **#1231 re-check.** `hashRevertBase` adds a set lookup and sort over customer IDs, and a second small hash only when a customer has no rate row. It reuses the cached snapshot digest. No measurable cost.

## NFR impact

| NFR | Risk | Findings |
|-----|------|----------|
| NFR-033 revert p95 5 s | Low at NFR-011 volume (1124.3 ms); host reading open | PRF-04, PRF-05 |
| NFR-033 preview p95 2 s | **Breach likely when many materials would be removed** | PRF-01 |
| NFR-011 capacity | Preview fails inside the stated material and part ceilings | PRF-01, PRF-05 |
| NFR-010 500 ms | Small; master saves unchanged | PRF-02 |
| NFR-009 pages | Within budget | none |

## Hand-off
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-cr03/performance.md` (not committed)
- Jira / GitHub updates: none (brief forbids writes)
- Open questions: PRF-05 (customer planning volume, owner product-manager)
- Risks raised: none new; RISK-067 stays open until H1
- Recommended next agent: developer, to fix PRF-01 in the hardening window, then a re-review of that diff
- Verdict: REQUEST CHANGES. Blocker 0, Critical 0, Major 1, Minor 1, Info 3
