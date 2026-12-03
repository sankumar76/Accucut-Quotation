# Review Report — FINAL END REVIEW BEFORE G8 (whole product) — Performance

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review round | 3 of the end review (CLAUDE.md section 9 item 3; shared brief of 3 Dec 2026). Round 1: `docs/06-reviews/final/performance.md` (at 242c21f7). Round 2: `docs/06-reviews/final-cr01/performance.md` (242c21f7..1fe1581b) |
| Base…head | Whole tree at `master` **e2483eb6** (after #910), read from the detached worktree `final-review`. Delta read in depth: `1fe1581b..e2483eb6` (108 commits; 285 files under `src/`, `scripts/`, `deploy/`, `.github/`, `prisma/`, `tests/perf/`) |
| Date | 2026-12-03 |
| Jira | AQP-1 |
| **Verdict** | **REQUEST CHANGES, on evidence only. No code change is asked for.** There is no new Blocker, Critical or Major in the code. Two carried Majors stay open and both are measurements, not fixes: **PRF-G-01 (tracked as DEF-165, #911)**, because no NFR-009, NFR-010 or NFR-011 reading exists at the release head; and **PRF-F-04 (#575)**, because the target-host export reading (G8-C-NFR10 (b)) is not recorded. §9 (3) says every Major is fixed or waived by the delivery lead before G8 |

## Summary

The code in the delta is sound for the stated volumes. **The one Major of the previous round, PRF-C-01 (the O(n²) Move up and Move down scans in the parts tree), is fixed (#666, `0a8bcc7f`) and its proof is in:** the Workspace screen read a TBT median of 108 ms at 500 parts on the last green nightly (30 Nov, limit 200 ms). The CR-02 export work (a second "With formulas" tab and the brand styling) was measured by its authors at +20 % memory and +0.6 s on a 13 s build of 500 parts with 500 pictures (peak 826 MB), well inside ADR-017's 1.5 GB trigger, and it leaves the thread, the gate (2 threads, 1 large), the 512 MB thread heap, the 240 s default timeout and the 1,024 MB app heap flag unchanged. No migration, no new dependency and no new index is in the range. The Engineer's hot paths (part save, tree read, form read) take the same number of statements as before: the new audit trail runs for a Lead or an Admin only.

**What is wrong is, again, evidence.** The two nightly jobs that are the only NFR-009, NFR-010 and NFR-011 measurement have been red since 1 Dec (DEF-165, #911), so **the last reading predates 33 commits, including every CR-02 item**. The last green reading (30 Nov, 037f82b2) left less margin than the one before it on three lines: the tree read while a 500-part export runs (p95 396 ms, max 450, limit 500), the cost view's TBT (129 of 200 ms) and the Workspace TBT (108 of 200 ms). I read the harness fix in progress (branch `fix/AQP-531-nightly-harness`, one commit, no PR when I looked): it repairs the Lighthouse address and makes the 422 name its blocking nodes, but it does not say why Calculate is blocked. **From the code I think I know (read, not run): see PRF-G-01.** Two new Minor findings concern reads that grew on the cost view and on a Lead's save. First-load JavaScript is within every limit; `/estimates/[code]` is 193,941 B, **59 B under the DL-468 ceiling of 194,000 B**.

This review ran nothing against the product (no build, no test, no database, no workflow, no browser). Figures are labelled **CI** (read from a log), **PR** (read from a pull request body, measured by its author), **read** (from code) and **estimate**.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 2 open, both carried and both evidence-only: PRF-G-01 (= DEF-165, #911; new ID, existing issue), PRF-F-04 (#575). No Major in the code |
| Minor | 2 new (PRF-G-02, PRF-G-03); 9 carried and unchanged (PRF-F-03, 07, 08, 09, 10, 11, 12; PRF-C-02, PRF-C-03) |
| Info | 4 new (PRF-G-04 to PRF-G-07); 6 carried (PRF-F-13, 14; PRF-C-04 to PRF-C-07) |

## Checks Run

| Check | Command or source | Result |
|-------|-------------------|--------|
| Delta read | `git diff 1fe1581b e2483eb6` over `src/server/{export,services,repositories,http}`, `src/lib/estimate{,s}`, `src/components/features/{estimate-workspace,estimate-review,estimate-review-edit,cost-details,estimate-export}`, `src/components/shared`, `prisma/`, `scripts/`, `deploy/`, `.github/`, `tests/perf/`, `package.json` | Findings below. **No migration; no new runtime dependency; no `next.config.ts` change** |
| First-load JS, Stage 11b | CI run 46930289288 (push on 371cf89e, job 143636715383) and the PR #910 run 47129494516 (job 144335383288; head e3a919b4, merged onto 371cf89e). The run for e2483eb6 itself (47135508456) was still in progress when I read | 22 measured routes PASS; table below. `/` is now a redirect and is not measured (#910) |
| NFR-010 and NFR-011 | Nightly run 46394393193 (schedule, 30 Nov, master 037f82b2), job "Capacity and latency" 141764570311. Runs 46702545544 (1 Dec) and 46987713808 (2 Dec) are red | Last green reading; table below |
| NFR-009 | Same run, job "Lighthouse reference run" 141764569732 | Last green reading; table below |
| Export cost of CR-02 | PR bodies #878 (second tab), #881 (perf tests), #907 (brand style): their own measurements | Quoted, labelled **PR** |
| Harness in progress | `git show b697d14e` on branch `fix/AQP-531-nightly-harness` (one commit on e2483eb6) | Read; not duplicated |
| Earlier findings | Re-read against the code at e2483eb6 | "Previous findings" |
| EXPLAIN, load run, Lighthouse, benchmark | Not run (brief: read only) | n/a |

## First-load JavaScript per route (CI, gzip, limit 200,000 B)

| Route | 1fe1581b (CR-01 round) | e2483eb6 (runs 46930289288, 47129494516) | Headroom | Change |
|---|---:|---:|---:|---:|
| `/estimates/[code]` | 189,247 | **193,941** | **6,059** (59 B under the 194,000 B ceiling of DL-468) | +4,694 |
| `/queue` | 193,127 | **194,251** | **5,749** | +1,124 |
| `/masters/materials` | 191,447 | 192,386 | 7,614 | +939 |
| `/assign` | 182,016 | 185,358 | 14,642 | +3,342 |
| `/masters/customers` | 181,523 | 182,088 | 17,912 | +565 |
| `/masters/customers/[id]` | 185,599 | 185,934 | 14,066 | +335 |
| `/estimates/[code]/costs/[slNo]` | not in that table | 168,521 | 31,479 | |
| `/about` (the shell baseline; was `/`) | 164,345 | 164,348 | 35,652 | +3 |

All 22 measured rows pass 200,000 B. The closest to RISK-020's trigger (198,000 B) is `/queue`, 3,749 B below it. The 194,000 B ceiling of `/estimates/[code]` is **not** checked by the script (its limit is 200,000 B); the orchestrator checks it by hand (CR-02 review, DL-507). It reads 193,941 B on #910's merge ref, identical to 371cf89e, as expected for a change that only removes a page.

## NFR readings in CI (read, not run by me)

**Last green nightly, 30 Nov (run 46394393193, master 037f82b2, before CR-02), Capacity and latency.** Phases: volume 108 s, mixes 252 s and 258 s, export 34 s.

| Line (25 users unless stated) | p50 / p95 / max ms | Limit ms | Same line on 23 Nov (p95) | Result |
|---|---|---|---|---|
| queue (300 tasks) | 8 / 14 / 37 | 500 | 16 | pass |
| tree (500 parts, 95.7 KB; was 89.4 KB) | 25 / 40 / 163 | 500 | 32 | pass |
| part form | 6 / 8 / 46 | 500 | 7 | pass |
| cost details | 16 / 21 / 37 | 500 | 18 | pass |
| part save | 13 / 18 / 46 | 500 | 14 | pass |
| customers list (500 customers x 50 rates) | 39 / 73 / 150 | 500 | 53 | pass |
| **during a 500-part export:** queue / **tree** / part form / cost details | p95 206 / **396** / 79 / 207; max 258 / **450** / 151 / 256 | 500 | 122 / **283** / 34 / 113 | pass, **tree at 79 % of the limit** |
| 50 users (reported): queue / tree / part form / cost details / part save (p95) | 81 / 95 / 33 / 53 / 93 | n/a | 32 / 45 / n/a / n/a / 28 | no errors in 2,000 requests a line |
| 500-part export (50 pictures), 18 in series | 1,448 p50 / 1,717 p95 | n/a | 1,144 / 1,240 | reported |

**Lighthouse (Wi-Fi profile, median of 5), same run.**

| Page | LCP ms | TBT ms | Limit | Same page on 23 Nov (LCP / TBT) |
|---|---:|---:|---|---|
| `/queue` | 320 | 13 | 2,000 / 200 | 294 / 3 |
| `/assign` | 305 | 2 | | 292 / 0 |
| Workspace `/estimates/Q-2099-0001` (500 parts, Engineer) | 208 | **108** | | 194 / 34 |
| Cost view `/estimates/Q-2099-0002/costs/1` | 386 | **129** | | 243 / 0 |
| Customers `/masters/customers` (500 customers) | 292 | **86** | watch line 100 (PRF-F-03) | 290 / 79 |
| Shell `/` (reported) | 196 | 3 | | 189 / 0 |

Read: nothing breaches. But the Workspace TBT went from 34 to 108 ms and the cost view's from 0 to 129 ms in a week. I did not measure what caused it; by the code, the likely causes are the toolbar slot reserved under every Workspace row (#807), the legend, names and kind icons (#756, #741), and, on the cost view, the parts-tree column of #789 (one link row per part, drawn on the server). Both have 35 to 45 % of margin. **This is the evidence PRF-C-01 asked for and it closes that finding.**

## Findings

| ID | Severity | File:line (e2483eb6) | NFR | Issue | Evidence | Suggested fix | GitHub |
|----|----------|----------------------|-----|-------|----------|---------------|--------|
| PRF-G-01 | **Major** (evidence; **not a waiver candidate**: the product changed in the unmeasured range) | `.github/workflows/nightly.yml` (jobs `capacity` and `lighthouse`); `tests/perf/load/seed-estimates.ts:119-124` (`completeParts`); `lighthouserc.cjs:40` | NFR-009, NFR-010, NFR-011 | **No NFR reading exists at the release head.** The only measurement of the three NFRs is the nightly; both jobs have been red on 1 and 2 Dec (DEF-165, #911, AQP-531). The last green reading is 037f82b2, **33 commits before e2483eb6**, and before every CR-02 item (#873 sub-assemblies of sub-assemblies, #874, #876 dates, #878 second Excel tab, #879 assemblies keep eight fields, #884, #889, #890 send back, #904, #907 export styling, #910). Margins at the last reading: tree during an export 79 %, cost-view TBT 65 %, Workspace TBT 54 %, Customers TBT 86 against the watch line of 100 | **CI** (tables above). **Read, not run, on the cause of the 422 in the load run** (`CALCULATE_BLOCKED`): #881 (8b3f52fb, the first change to the load script after the last green night) made `completeParts` type only Parts and Fasteners (`writableParts`), because an assembly now refuses the fields it no longer keeps (#879). But Calculate still **requires an assembly's eight fields**, Material in Drawing among them: `validateForCalculate` blocks a row when `missing.length > 0 || material === null` (`src/lib/estimate/calculate-check.ts:203`), and the scope only removes the fields an assembly does not keep (`:125-130`). Every assembly of the 500-part tree is left untyped, so estimate A cannot be calculated. The Lighthouse 404 is the other half (DEF-165 already says so: row 1 is a Main Assembly with no cost details by design, CC2-01). The harness commit `b697d14e` fixes the second and only names the nodes of the first | (1) The harness PR also types the **eight in-scope fields** of every assembly row in `completeParts` (`ASSEMBLY_FIELD_KEYS` of `src/lib/estimate/assembly-fields.ts`; at least Material in Drawing), and nothing else; no limit, job or threshold changes (AC-D). (2) A dispatched Nightly on the fixed head, with the six lines above printed; qa-engineer records them with the run ID. (3) If a line is over its limit, it comes back as a finding with its figure. **Acceptance for this review: both jobs green on a run whose head has all of CR-02 in it** | #911 (existing; I add a comment) |
| PRF-F-04 (carried) | **Major** (evidence; **waiver candidate**) | `src/server/export/build-workbook.ts`; `src/server/export/thread-runner.ts:70-76`; `deploy/windows/services/AccucutApp.xml:18` | NFR-010, NFR-011, NFR-012 | The code half is done (#590: `EXPORT_TIMEOUT_SECONDS` 120 to 300, default 240; app heap `--max-old-space-size=1024`; 2 threads, 1 large, 512 MB thread heap). The time was **accepted by the delivery lead** for the biggest estimates (DL-407: 14 to 67 s, "up to about a minute"). What is open is G8-C-NFR10 (b): the QA reading on the rehearsal machine (DL-311, Fri 4 Dec) and ADR-017's table applied from it | CR-02 added a second sheet and a style: **PR** #878: 500 parts with 500 pictures of 199 KB, 9.3 s with formulas (10.7 s before), process memory +495 MB (+422 MB before), file 97.6 MB, two at once 14.6 s and +619 MB, no build ended by the heap limit. **PR** #907 (head and master back to back): 500 parts, one build 12.8 s, +486 MB, **peak 826 MB**; styling costs about 9 microseconds a cell, +0.6 s per 500 rows x 67 columns x 2 tabs. ADR-017's trigger is a delta above 1.5 GB: **+486 MB is a third of it**. All on the 4-core, 24 GB delivery PC | QA records the rehearsal reading on the head (ADR-017 section 2: `t_max`, `ΔR`, RAM, peak working set) and master closes #575 on it. **Waiver candidate:** if the reading cannot be taken, the delivery lead may accept memory at G8 on the measured ΔR above and the 8 GB planning figure (A-39), as DL-407 accepted the time; it is their word, not master's | #575 (existing) |
| PRF-G-02 | Minor (estimate; unmeasured) | `src/server/services/cost-details-service.ts:82-91,122`; `src/server/repositories/calculation-repository.ts:341-360` (`findReviewFigures`); `src/app/(portal)/estimates/[code]/costs/[slNo]/page.tsx:41` | NFR-010, NFR-009 | Since #884 and #789, **each** read of one row's cost details also (a) reads and zod-parses the `outputs` of **every** row of the calculation, only to list the Sl. No of rows with none (`rowsWithoutDetails`; it always runs, because every estimate holds a Main Assembly), and (b) the page reads the whole tree a second time (`getTree` after `getNodeCostsBySlNo`, each with its own `listNodes`, all inputs) for the tree column. The API route used by the load run has (a) too | **Read.** At 500 parts about 0.5 to 1 MB of output JSON and 500 `storedValuesSchema.parse` calls per request for (a), and a second 0.7 to 1 MB listing for (b). **Estimate** +30 to 60 ms of server time per cost-view request at 500 parts (about 4x at the 2,000-part cap), on a Lead's or an Admin's screen, against a p95 of 21 ms (25 users) and 207 ms (25 users during an export) at 037f82b2. Not measured: the capacity line for cost details predates #884 | (a) one narrow statement, `SELECT node_id FROM calculation_rows WHERE calculation_id = $1 AND outputs = '{}'::jsonb`, in place of `findReviewFigures` (one new repository method, no zod over 500 rows). (b) let the page hand the records it already read to the tree column, or build the tree from the service's answer. **Becomes Major** if the next reading puts the cost-details line above 250 ms p95 (half the limit) or the cost view's TBT above 160 ms | none (Minor; D7 list) |
| PRF-G-03 | Minor | `src/server/services/input-change-audit.ts:87,100` (`inputsChanged`, `pictureChanged`); same pattern in `partAdded`, `partMoved`, `partDeleted` (they take the tree the write already read) | NFR-010 | A Lead's or an Admin's save of inputs or a picture reads **the whole tree with every row's inputs** (`nodes.listNodes(estimateId, tx)`) inside the write's transaction, under the estimate's row lock, only to number one row (`slNoOf`). The part was already read by the save. An Engineer's save is unaffected (`traceFor` gives `null`) | **Read.** About 1 MB at 500 parts and 4 MB at 2,000, per Lead or Admin save, held under the lock that every other writer of that estimate waits for. Estimate 20 to 40 ms at 500 parts. Low volume (Lead and Admin only, one review at a time) | Read only `id`, `parent_id`, `sort_index` for the numbering (a placements-only listing; `buildTree` needs nothing else), or pass the `before` list the save already holds. Not needed before G8 | none (Minor; D7 list) |
| PRF-G-04 | Info | `/estimates/[code]` Stage 11b; `scripts/lib/js-budget.ts` (limit 200,000 B) | NFR-009 | The route has **59 B** of room under DL-468's ceiling, which is checked by hand and not by the script. Any hardening merge that touches the Engineer's workspace code can break it silently. The ceiling lapses at the G8 release; the trim back to 193,500 B is the first item after G8 (DL-468 (3), PG-FIRSTLOAD) | **CI**: 193,941 B on 371cf89e and on #910's merge ref | The orchestrator reads Stage 11b on e2483eb6's run (47135508456, in progress) and after every hardening merge that changes `src/components/features/estimate-workspace` or `src/lib/estimate{,s}`. No code | none (DL-468) |
| PRF-G-05 | Info | `src/server/export/build-workbook.ts:200-216`; `tests/perf/export-memory.test.ts` | NFR-011 | Nothing measures an export at the **2,000-part cap** (DL-217), and the file now holds two tabs, so twice the cells. By extrapolation from #878 (500 rows, 67 columns, two tabs, no pictures: +138 MB) the thread heap stays under its 512 MB limit and the time stays near a minute on the delivery PC. If it were ended, the answer is the fixed 500 `EXPORT_THREAD_FAILED`, with no harm to the process | **Estimate** (labelled). The accepted size is 500 parts (DL-407) | None needed. QA may add one 2,000-part build to the rehearsal reading if time allows | none |
| PRF-G-06 | Info | `src/components/features/masters/customer-list.tsx` | NFR-009, NFR-011 | PRF-F-03's TBT watch is still open, and the trend is up: 40 (21 Nov), 79 (23 Nov), **86 (30 Nov)** against the 100 ms line that reopens it as Major. The page has not changed since 23 Nov in this range; the variation is the runner | **CI** | The first green nightly after PRF-G-01 is fixed reads it; if the median passes 100 ms, PRF-F-03 reopens as Major (its own written condition) | #574 (open, watch) |
| PRF-G-07 | Info | `src/app/(portal)/page.tsx`; `lighthouserc.cjs:44` | NFR-009 | `/` is now a 307 to `/queue` (#910). One extra hop for a click on the logo, and for a visit that began at `/`. The shell baseline of the Lighthouse report moved to `/about`, so the series that ended at 196 ms / 3 ms on 30 Nov is not continued; the first `/about` reading starts a new one. `/queue` is unchanged in the key-screen list | **Read** | None. Remember when comparing readings | none |

### Notes on PRF-G-01 for the harness change (read, not run)

- The first red night (1 Dec, e4d7e6dd) is the first nightly after #879 (assemblies keep eight fields) and #881 (the load script stops typing into assemblies). Before #879, `completeParts` typed all 67 columns into every row, assemblies included, and Calculate passed; between #879 and #881 the typing would have failed with a 422 under `typing into a part`. The 422 at Calculate fits only the state after both.
- The Lighthouse seed does not have this fault: it writes every node's inputs by SQL (`seedTree500Estimate`), so its Calculate passes, and only its cost-view address needed the fix (row `1.1.1`, a Part), which `b697d14e` does.
- Whether an **untyped assembly should block Calculate** is a product question for the ux-expert and the product-manager (UX ruling on assemblies, CR-02 item 1, A1); PR #878's text speaks of "an assembly with nothing typed" as a state that exists. My finding does not depend on the answer: the load script must follow whatever the rule is.

## NFR Impact

| NFR | Risk | Findings |
|-----|------|----------|
| NFR-008 (500 nodes under 2 s) | Low. Calculation path: `keep` filter and a `filter` over the rows (linear). Engine unchanged; PRF-F-13 carried | PRF-F-13 |
| NFR-009 (LCP 2 s, TBT 200 ms, 200 KB) | **Medium, because unmeasured at the head.** 200,000 B met on all 22 routes; 194,000 B ceiling met by 59 B. Last readings (30 Nov): all five key screens inside LCP and TBT, with Workspace TBT 108 and cost-view TBT 129 | PRF-G-01, PRF-G-02, PRF-G-04, PRF-G-06, PRF-G-07, PRF-F-03, PRF-F-07, PRF-C-02 |
| NFR-010 (p95 500 ms at 25 users; export 50 nodes 10 s) | **Medium, because unmeasured at the head.** Every line passed on 30 Nov; the tree during an export is at 79 %. Export of 50 nodes with 50 pictures p95 3.5 s (**PR** #907, one dev PC), limit 10 s | PRF-G-01, PRF-G-02, PRF-G-03, PRF-C-03, PRF-C-06, PRF-F-08, PRF-F-09, PRF-F-12 |
| NFR-011 (50 users, 500 nodes, 500 x 50 masters) | Low to medium. 50 users ran without error on 30 Nov; the volume run passed. The 2,000-part cap is not measured for the tree or the export | PRF-G-01, PRF-G-05, PRF-F-04 |
| NFR-012 (99 % availability) | Low. App heap flag, body cap, gate and thread heap are in. Memory reading on the target host pending | PRF-F-04 |
| NFR-013 (backup retention) | Low. Calculation rows for assemblies are now stored with `{}` outputs, which is smaller; audit rows for Lead edits are small | PRF-F-11 |
| NFR-024 (observability) | Low. No new route bypasses `withRoute`; the missing export bundle is now logged once at start (`EXPORT_THREAD_MISSING`, #799) | none |
| NFR-030 (deployability) | Not affected. No migration in the range; DEF-163's rule for migrations (#901) is a safeguard | none |

## Verified, no finding

- **PRF-C-01 fix (#666).** `PartsTreeList` works every row's place out once (`siblingPlacesOf`, `tree-moves.ts:33-44`: two passes over the list, O(n)) and passes `{ index, count }` to the toolbar; `stepsAt` is O(1); no `stepOf` call remains in `src/components`. `BranchItem` makes the sibling list once per level. `nodeKindLabel` scans a level's siblings, but it stops at the first other Part, so a wide level of Parts is not quadratic in practice.
- **Export path (ADR-017).** The gate (`admit`: 2 places, 1 large above 100 parts), the thread (`resourceLimits.maxOldGenerationSizeMb: 512`), the timer cleared in `settle`, the picture buffers moved and not copied (`transferablesOf`), the place given back in a `finally`, the download record written after the release in its own short transaction: all unchanged. The model that crosses to the thread now also holds the formula sheet (14,500 formula strings at 500 parts: about 1.5 MB of structured clone). `formulaSheetOf` runs on the main thread: +59 to +94 ms at 500 parts (**PR** #878); at the cap about 4x, once per download. The only caller of `getFile` is still `api/v1/estimates/[id]/export/route.ts`, so PRF-F-14 holds.
- **Style cost.** Every cell takes a reference to one frozen shared object, the column letters are turned into places once per sheet, and a test holds the number of `cellXfs` the same for 6 and 60 rows. The file's style table does not grow with the rows.
- **Hot paths of the Engineer.** `saveInputs`, `putPicture` and `removePicture` call `traces.traceFor`, which is `null` for an Engineer; the added work is a `scopeOf` lookup per part. `getTree` gained one indexed read (`findConfigurationBasis`) before its transaction, for the name of each row. `addPart` gained `levelOf` (a Map of the list, O(n)). None is a finding.
- **Tree, form and review reads.** `getPartForm` does one access check, one configuration read and one listing for the form, the part and the tree (DEF-141); the Lead's page reads the figures, the marker and the lists in parallel, then the form for the row.
- **Client timers and listeners.** `attachPressHold` registers five listeners and removes them; its pointer-down reads the boxes of the visible toolbars once (about 500 reads after one layout, estimated under 5 ms; INP is not an NFR figure). `focusFormTitleWhenPresent` keeps a `MutationObserver` on the document until the title appears or any focus moves, by design (DL-489); it is cancelled when the tree leaves. `useAutosave` clears its interval and its two listeners. `useTreeWidth` cancels its frame and disconnects its `ResizeObserver`.
- **Migrations and indexes.** No migration, no index change, no new statement shape on a hot path other than PRF-G-02 and PRF-G-03.
- **Dependencies.** `typescript-eslint` only (dev).
- **Load harness not loosened.** The perf-script changes in the range (`plan.ts`, `scenarios.ts`, `seed-estimates.ts`, the export perf tests) loosen no limit, drop no line and remove no job.

## Previous findings, re-checked at e2483eb6

| ID | Was | Now | Note |
|----|-----|-----|------|
| PRF-F-01 (#573) | Major | **Fixed by measurement; issue closed 24 Nov.** Residual: the standing guard is red (PRF-G-01) | |
| PRF-F-02 (#485) | Resolved | Resolved; issue closed 21 Nov. The nightly is its guard, red (PRF-G-01) | |
| PRF-F-03 (#574) | Minor (watch) | **Still Minor, open.** TBT 86 against 100 (PRF-G-06) | D7 list (DL-312) |
| PRF-F-04 (#575) | Major | **Still Major, open (evidence).** Time accepted (DL-407); reading (b) pending | Waiver candidate, above |
| PRF-F-05 (#568) | Major | **Fixed** (#589: `recordMany`, `default-propagation-service.ts:151`). The issue is still open | Master may close #568 |
| PRF-F-06 (#410) | Major | **Fixed** (#590: `proxyClientMaxBodySize`, `next.config.ts:62`). Issue closed 24 Nov | |
| PRF-F-07 | Minor | **Still present.** `TreeNode` and `RowActions` are not memoised (no `React.memo` in `estimate-workspace`). The Workspace TBT (108 ms) is inside the limit with it | D7 list. Trim candidate if TBT passes 160 ms |
| PRF-F-08 | Minor | Unchanged (`audit-service.ts:193`, count on every page) | D7 list |
| PRF-F-09 | Minor | Unchanged (`task-repository.ts` not in the range); still no tasks-per-year figure from the product-manager | D7 list |
| PRF-F-10 | Minor | Unchanged (`no-store` on pictures) | D7 list |
| PRF-F-11 | Minor | Unchanged; assembly rows now store `{}` outputs (smaller) | D7 list |
| PRF-F-12 | Minor | Unchanged for the summary (`getSummary` reads and parses every row's cells); see PRF-G-02 for the same shape on the cost view | D7 list |
| PRF-F-13, PRF-F-14 | Info | Unchanged | |
| PRF-C-01 (#665) | Major | **Fixed** (#666, `0a8bcc7f`); issue closed 24 Nov. Proof: Workspace TBT 108 ms (30 Nov) | |
| PRF-C-02 | Minor | **Still Minor, accepted.** The 10,000 B floor is missed on `/queue` (5,749 B), `/masters/materials` (7,614 B) and `/estimates/[code]` (6,059 B). Workspace by DL-468, the rest in the D7 list (DL-312) | Not re-raised |
| PRF-C-03 | Minor | Unchanged (`download-repository.ts:84-96`, an OR over two joined relations) | D7 list |
| PRF-C-04 to PRF-C-07 | Info | Unchanged. PRF-C-06 (no `tree/move` or Ignored line in the load plan) still stands | |

## Areas covered and not covered

**Covered (read):** the export service, model, workbook, formula translator, style constants, thread runner and file response; estimate, input, image, calculation, cost-details, status and audit services; the node and calculation repositories; the parts tree, panel, rows, toolbar hold, drag, width hook, autosave and leave-guard entry points; the review page, the review editor, the cost view page and tree; first-load rows of two CI runs; the last green nightly's capacity and Lighthouse logs; PR bodies #878, #881, #907; the harness commit `b697d14e`; ADR-017; DL-407, DL-468, DL-312.

**Not covered, and why:** any run of mine (read only): no EXPLAIN, load, Lighthouse, heap profile or timing of my own; the 2,000-part screens and export (PRF-G-05); the target host (A-39 and RISK-034; the rehearsal is Fri 4 Dec); the Stage 11b reading for e2483eb6 (its run was in progress); `deploy/windows` scripts beyond the service file (the rewrite of `AccucutOps.psm1` is install tooling); e-mail transport timeouts; the Railway preview (worker not running there, DEF-165 notes the same for the jobs).

## Issues for other roles

- **developer** (the AQP-531 harness PR): PRF-G-01 (1): type the eight in-scope fields of every assembly row in `completeParts`. Optional after G8: PRF-G-02 and PRF-G-03.
- **qa-engineer:** a dispatched Nightly on the fixed head, with the six lines of PRF-G-01 printed and recorded with the run ID; the rehearsal export reading for PRF-F-04 (ADR-017 section 2) on the head that holds the second tab; optionally one 2,000-part export (PRF-G-05).
- **orchestrator:** read Stage 11b of run 47135508456 and after every hardening merge touching the workspace (PRF-G-04); close #568 (fixed, #589).
- **master:** PRF-F-04 close or waiver path; confirm DL-312's Minor list takes PRF-G-02 and PRF-G-03 (each needs a `tech-debt` issue under DL-312 (3); I did not open them, as they are Minor).
- **ux-expert and product-manager:** whether an untyped assembly should block Calculate (note under PRF-G-01).
- **product-manager:** tasks per year, estimates per week, mean picture size (PRF-F-09, PRF-F-11), still open since round 1.

## Hand-off
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/performance.md` in the records-u worktree (not committed)
- Jira / GitHub updates: comment on #911 with the read of the 422 (PRF-G-01); one summary comment on AQP-1. No new issue: nothing new is above Minor, and the two Majors are existing issues (#911, #575)
- Open questions: whether an untyped assembly should block Calculate (ux-expert, product-manager)
- Risks raised: RISK-020 evidence: `/queue` 3,749 B under the 198,000 B trigger, `/estimates/[code]` 59 B under DL-468's ceiling. RISK-010 (export size): ΔR +486 MB measured against the 1.5 GB trigger
- Recommended next agent: developer — finish the AQP-531 harness PR with the assembly typing; then qa-engineer — the dispatched Nightly and the rehearsal export reading, and master — close #575 and #911 on them or take them to the delivery lead
