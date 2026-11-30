# Review Report — CR-02 (all items) — Combined quality, security and NFR-002 review

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (one combined high-level review, covering security and NFR-002, per DL-520 (3)) |
| Scope | Every CR-02 PR, reviewed as it opens. A section per PR, below. |
| Base | `master` 037f82b2 |
| Date | 2026-11-30 |
| Method | Code reading only (no local build, test or browser, per the PC rule). CI is the test evidence. |
| Rule of the day | Only Blocker and Critical findings hold a merge (DL-520 (3)). Major and below go to the hardening window unless the delivery lead says otherwise. |

Finding IDs run across all PRs (QLT-01, QLT-02, ...), so an ID is unique in this record.

## Verdict summary

| PR | Story | Item | Head reviewed | Verdict | Blocker | Critical | Major | Minor | Info |
|----|-------|------|---------------|---------|---------|----------|-------|-------|------|
| #873 | AQP-517 | 2: a sub-assembly may hold sub-assemblies | 3a1a0e63 → re-review fdf4ea9a | APPROVE WITH COMMENTS (no merge hold); round 2: QLT-01 fixed, QLT-02 resolved (DL-521) | 0 | 0 | 0 open (2 closed) | 2 | 1 |
| #876 | AQP-519 | 4: dates dd/mm/yyyy | 5d91a6aa + 85ae816c | APPROVE WITH COMMENTS (no merge hold) | 0 | 0 | 0 | 2 | 1 |
| #878 | AQP-518 | 3: Excel two tabs | 91be3b77 | APPROVE WITH COMMENTS (no merge hold) | 0 | 0 | 1 | 1 | 2 |
| #879 | AQP-516 | 1: assemblies keep eight fields | 8c7a0835 | **REQUEST CHANGES** (merge held by QLT-15 and QLT-20) | 1 | 1 | 1 | 2 | 1 |
| #874 | AQP-520 | 5: Tool Cost tile | e4bfdfc6 → re-review 8c07502f | Round 1: REQUEST CHANGES (QLT-06). **Round 2: APPROVE WITH COMMENTS** (no merge hold) | 0 open (1 fixed) | 0 | 0 | 0 open (1 fixed) | 1 |

---

## PR #873 — AQP-517 — CR-02 item 2: a Sub-Assembly may hold Sub-Assemblies

**Commit reviewed:** 3a1a0e637ef66f0eda1d05613e4127f600287838 · **Verdict: APPROVE WITH COMMENTS** (two Majors, neither holds the merge under DL-520 (3)).

### Summary
One table entry changes: `ALLOWED_CHILDREN.SUB_ASSEMBLY` now allows `SUB_ASSEMBLY` (`src/lib/estimate/node-kinds.ts:23`). The same frozen table drives the server's add rule (`placeForAdd`, `estimate-service.ts:276`), the "+" menu (`addActionOf`, `tree-actions.ts:24`) and the Lead island, so client and server cannot disagree. The change is small and correct for the stated rule. Two things need a decision, but neither blocks the merge. First, "any depth" is not quite true: Sl No length limits elsewhere in the code set a hidden cap that fails without a clear message (QLT-01). Second, the PR's handling of quantity differs from A2 as written (QLT-02).

### Item checks (DL-520 (3)(b))
| Check | Result | Evidence |
|-------|--------|----------|
| Add rule, server | Pass | `placeForAdd` reads `isAllowedChild` from the one table. A refused pair is still 422 `NODE_KIND_NOT_ALLOWED` and writes nothing (pair matrices in `tests/unit/estimate-node-kinds-service.test.ts` and `tests/integration/estimates/node-kinds.test.ts` read `ALLOWED_CHILDREN` and follow it). |
| Add rule, client | Pass | `addActionOf` reads the same table. The menu order is now Sub-Assembly, Part, Fastener, the same as a Main Assembly. |
| Move rule | Pass, unchanged | `moveNode` refuses any change of parent (`MOVE_ACROSS_PARENTS`), so a move can never create a new kind-under-parent pair or a cycle. |
| Cycles | Pass | An add only creates a new leaf under a parent that exists in the same estimate (`partIn`). No path can create a cycle. `buildTree` (`src/lib/estimate/tree.ts:41`) is iterative and skips unreachable nodes. |
| Sl No at depth | Pass up to the length caps | `buildTree` numbers to any depth (new unit test: `1.1.2`, `1.1.2.1`). See QLT-01 for the length caps. |
| Qty chain | Differs from A2 as written | The calculation never multiplies a row by its ancestors (`product-totals.ts:13-18`, "nothing here multiplies a row by another row's quantity"). Qty / Assy is a whole-order count (`quantity-hint.ts`). See QLT-02. |
| Calculation reads `node_kind` | Pass, unchanged | Guarded by `tests/unit/node-kind-not-read.test.ts`. |
| Excel | Pass | The export does not depend on depth or kind (`src/server/export/rows.ts`). |
| Data | Pass | No migration, and no data is changed or deleted. |

### NFR-002 and security
| Check | Result |
|-------|--------|
| New route, payload, view or export | None |
| Authorisation at changed boundaries | No boundary changed. `POST /api/v1/estimates/{id}/nodes` still goes through `withRoute` and `lockForChange`/`assertEditable`. |
| Input validation | Unchanged: `nodeKind` is a closed enum, and the parent is looked up inside the estimate. |
| Cost figure to an Engineer | None. The change carries no figure. |

### Tests (DL-520 (3) terms)
Five test files were updated to the new rule, and no assertion was deleted. The old "Part, Fastener" expectations became "Sub-Assembly, Part, Fastener", and the E2E keyboard step now presses ArrowDown before Enter. There are new unit cases for a four-deep chain and for two nested adds with their Sl Nos. A Part, a Fastener or the top level still refuse a Sub-Assembly. Other E2E menus that open on a **Main** Assembly (`estimate-review.spec.ts:274`, `estimate-tree-plus-menu.spec.ts:74`, `estimate-review-row-return.spec.ts:234`) are unaffected.

### First load (Stage 11b)
CI run 46404073874, job "Stages 1 to 11b": **success**. `/estimates/[code]` is **193,905 B gzip**, 1 B less than the 193,906 B baseline and under the DL-468 ceiling of 194,000 B. Note: the Stage 11b script prints its own limit as 200,000 B. The 194,000 B ceiling is DL-468's, checked here by hand. E2E shards were still running when this verdict was given.

### Findings
| ID | Severity | File:line | Issue | Fix |
|----|----------|-----------|-------|-----|
| QLT-01 | Major | `src/server/services/estimate-service.ts:276` (`placeForAdd`); `src/server/services/audit-events.ts:127,131,132`; `src/server/services/calculation-service.ts:229` | **"Any depth" has a hidden cap, and it fails without a clear message.** The Sl No is capped at 60 characters in the Lead/Admin audit shapes (part added, moved, deleted, inputs changed) and at 100 in the stored calculation request. A chain of about 30 nested sub-assemblies ("1.1.1..." grows 2 characters per level, faster with 2-digit positions) makes a Lead's or Admin's add or edit on that row fail with `AuditEntryRefusedError`. The transaction rolls back, so no data is lost, but the user sees a generic error. Past 100 characters, the estimate can no longer be calculated at all (422 "not valid" on `nodes[i].slNo`). Before this change, new adds could not go deeper than 4 levels. Real BOMs rarely reach this depth, so this is not a merge hold. A2 asks to "add a sensible cap only if the code needs one, and say what it is", and the code does need one. | In `placeForAdd`, refuse an add whose new Sl No would exceed one shared limit (60, the tighter of the two) with a 422 under `nodeKind` and plain words, for example "This row would be too deep to number. Add it higher up." Put the limit in one shared constant, use it in the audit shapes and in `calculation-service`, and state the cap in the PR's assumptions. Unit test: an add under a parent whose Sl No is 59 characters long is refused with 422, and the tree is unchanged. |
| QLT-02 | Major (a decision, not code) | `src/lib/estimate/product-totals.ts:13-18`; PR body, "Assumptions" | **A2 as recorded says "Qty multiplies down the chain", but the app does not do this and the PR does not add it.** The PR keeps the existing model, where each row's Qty / Assy is the count for the whole order and nothing multiplies down. Its reasoning is sound and it says so openly: changing this would alter the totals of every existing estimate, Main > Sub > Part included, and contradict the Qty / Assy hint. The DL-520 record and the PR now disagree, though, and the customer will confirm against A2. | No code change. The delivery lead (through master) restates A2 as "Qty / Assy is entered per row as the whole-order count; nothing multiplies down the chain" and confirms that with the customer alongside A1 to A5. If the customer wants multiplication, that is a new item with its own sizing. |
| ↳ QLT-02 status | **Resolved by decision (DL-521)** | — | The delivery lead chose option A. A2 now reads "Qty / Assy is entered per row as the whole-order count; nothing multiplies down the chain." No code change. | — |
| QLT-03 | Minor | `src/components/shared/parts-tree-list.tsx:54-58` | The comment says "Four levels are what the kinds allow" and treats deeper trees as legacy. Deep trees are now normal. Rows below level 5 are no longer indented, so from level 6 down, only the Sl No and the guide lines show the depth. This is acceptable at 360 px, but the comment is now wrong. | Correct the comment. Ask ux-expert whether level 6 and deeper need any other cue, as a follow-up. |
| QLT-04 | Minor | `src/components/features/estimate-workspace/add-node-menu-panel.tsx:19` | The Sub-Assembly hint in the "+" menu still reads "A group of parts and fasteners", but a sub-assembly can now hold sub-assemblies too. | Change it to, for example, "A group of sub-assemblies, parts and fasteners". The panel loads on first open (it is not in the first load), so check this with Stage 11b. |
| QLT-05 | Info | `src/lib/estimate/node-kinds.ts:42`; docs | `firstAllowedChild('SUB_ASSEMBLY')` now returns `SUB_ASSEMBLY`. There is no caller in `src/`, so nothing changes in behaviour, but any future "Add sub-part" shortcut that uses it would add a sub-assembly. The PR already lists the docs follow-ups (SPEC 6.1, architecture 4.12 e, ADR-020 K1). | None now. The docs owner updates the rule table. |

---

## PR #874 — AQP-520 — CR-02 item 5: Tool Cost tile replaces Price per Tool Cost

**Commit reviewed:** e4bfdfc6e6d3367ab1e3512e032e9b3992053984 · **Verdict: REQUEST CHANGES**. QLT-06 is a Blocker: existing E2E assertions will fail.

### Summary
The middle tile of the Lead/Admin result view is now "Tool Cost". It shows `totals.toolCostTotal` in rupees, with no column tag and no file-cell line. The cleared and not-calculated states still show a dash. The production change is correct and safe for NFR-002: `toolCostTotal` already came in the Lead/Admin-only costs view, and no schema, route, service or Engineer file changed. However, the tiles now hold **two** rupee figures (BL and Tool Cost) and **no** plain figure, while five existing E2E assertions still expect exactly one rupee figure and one plain figure. They were not updated, so Stage 12 is expected to fail (QLT-06).

### Item checks (DL-520 (3)(d))
| Check | Result | Evidence |
|-------|--------|----------|
| Label and value | Pass | `figure-tiles.tsx:126-128`: `TOOL_COST_NAME`, `formatRupees(totals.toolCostTotal)` while current, a dash otherwise. A blank Tool Cost counts as 0 (`row-calculator.ts:58-63`), so the total is never null for a fresh calculation. An old calculation with a null total shows a dash. |
| A5b, Excel BN unchanged | Pass | No export file changed. `product-cells.ts` and the canary scan's BN2 check stay as they were. |
| Engineer view unchanged | Pass | `estimates/[code]/page.tsx:60-92` sends the Engineer down its own branch. `review-page.tsx` (`getCosts`) is loaded by dynamic `import()` on the Lead/Admin branch only. `figure-tiles.tsx` is a server component imported only by `estimate-review.tsx`. |
| `toolCostTotal` data path | Pass, Lead/Admin only | `costs.ts:52`, a Restricted schema. The route is in the manifest for Lead and Admin only, and the lint and `engineer-import-rule` test refuse this file to Engineer views. Nothing new reaches any payload. |

### NFR-002 and security
No new route, payload, export or log. No authorisation boundary changed. Strings were only renamed or removed in `review-texts.ts`.

### Tests (DL-520 (3) terms)
The unit assertions of the old BN tile were replaced. They were removed on purpose, and the PR body says so, which DL-520 (3) allows. The E2E file `estimate-review.spec.ts` drops the BN tag and file-cell checks, which matches the removed behaviour. **Missed:** the rupee and plain-figure count assertions (QLT-06).

### First load (Stage 11b)
CI run 46404863370: still running when this verdict was given. Expected no change: `figure-tiles.tsx` is server-rendered, and `review-texts.ts` only loses strings.

**Update:** job "Stages 1 to 11b" **failed at Stage 11** (integration), so Stage 11b did **not run**, and there is no first-load figure for this head yet. The failure is one test: `tests/integration/approval/immutability.test.ts` > "AC-5: the owner cannot either ... DELETE of the calculation is refused by a trigger" timed out (5000 ms). The other 18,197 tests passed. This PR does not touch approval, the database triggers or any server code, so the failure is **unrelated to the change**. Under DL-520 (3) it goes to the delivery lead, with no blind re-run. A re-run after the QLT-06 fix will produce the Stage 11b figure.

### Findings
| ID | Severity | File:line | Issue | Fix |
|----|----------|-----------|-------|-----|
| QLT-06 | **Blocker** (broken tests) | `tests/e2e/estimate-review.spec.ts:103-104`; `tests/e2e/estimate-cleared.spec.ts:93, 115, 116, 169` | **Existing E2E assertions no longer match the new tiles.** In the current state, the Tool Cost tile prints a `₹` figure (₹ 0.00 when none was entered). So `tiles.locator('p').filter({ hasText: RUPEES })` and `tiles.getByText(RUPEES)` now find **2** figures, not 1 (`estimate-review.spec.ts:104`; `estimate-cleared.spec.ts:93, 115, 169`). The plain figure the old BN tile printed is gone, so `tiles.getByText(FIGURE).first()).toBeVisible()` finds nothing (`estimate-cleared.spec.ts:116`). All three fixtures are calculated through the app, so `toolCostTotal` is a number, not null. Stage 12 is expected to go red at every width. This was predicted from reading the code, because the E2E shards had not finished. | Update the assertions to the new tiles without weakening them: count 2 rupee figures, or better, scope each check to its tile (for example `tiles.locator('p').filter({ hasText: RUPEES }).first()` for BL, plus a check that the Tool Cost tile holds `/^₹ [\d,]+\.\d{2}$/`). Replace the `FIGURE` check at `estimate-cleared.spec.ts:116` with the Tool Cost tile's rupee figure. Also correct the stale test title at `estimate-review.spec.ts:78` ("BN and BO"). Before pushing, grep `tests/e2e` for `getByText(RUPEES)` and `getByText(FIGURE)` on `tiles(`. |
| QLT-07 | Minor | `tests/unit/estimate-review-screen.test.ts:89` | `not.toContain('Excel column </span>BN')` depends on exact markup, so it would still pass if the tag's markup changed. | Assert positively that the `Totals` section's column tags are exactly BL and BO. |
| QLT-08 | Info | `docs/03-ux/screens/SCR-06*.html`, ux-spec SCR-06 | Issue for another role: the SCR-06 mock-up and the ux-spec still show "Price per Tool Cost". This is a design-versus-build mismatch, and it belongs to ux-expert to update. **Watch point for item 1 (AQP-516):** under A1b, an assembly's stored Tool Cost is kept but hidden, and it still counts toward `toolCostTotal`. After item 1, the new tile could therefore show a figure the Lead can no longer see or edit on the assembly row. This is checked in the item 1 review. | ux-expert updates SCR-06. Check it in the item 1 review. |

### Re-review, round 2 (head 8c07502f, CI run 46407954098)
**Verdict: APPROVE WITH COMMENTS.** Nothing holds the merge. The delta from e4bfdfc6 is 3 test files. No `src/` file changed, and no Engineer assertion was touched.

| Prior finding | Status | Note |
|---|---|---|
| QLT-06 · Blocker | Fixed | The rupee figures are scoped per tile in `estimate-review.spec.ts` (BL 1, Tool Cost 1, 2 in all). `estimate-cleared.spec.ts` uses `CURRENT_RUPEE_FIGURES = 2` at :93, :115 and :169, :116 checks the Tool Cost tile's figure, and the cleared state still expects 0. The title is corrected. The locators use `data-slot="card"`, which `src/components/ui/card.tsx:7` renders. No assertion was weakened. |
| QLT-07 · Minor | Fixed | The Totals section holds exactly two column tags, BL and BO. |
| QLT-08 · Info | Open (ux-expert) | Unchanged. |

GitHub: review 6111252344, with "Fixed" replies in both threads. The label is now `review:quality-approved`. Stage 11b: pending on run 46407954098.

## Running notes

- **#873, CI run 46404073874 (head 3a1a0e63): fully green.** Stages 1 to 11b and E2E shards 1 to 4 all passed.
- **#874, run 46404863370 (head e4bfdfc6): cancelled by the orchestrator** after the fix push. Its E2E never ran, so CI never checked the QLT-06 prediction. The fix at 8c07502f makes this moot.
- **DL-521 (Q4, item 2):** QLT-02 is resolved by decision. A2b adds a depth cap of about 10 levels with a clear error, from QLT-01, being added to #873. **Checks for #873's re-review, from master:** (a) a part's totals at any depth equal those of the same part at depth 1 with the same Qty / Assy; (b) the depth-cap error leaves no partial tree, because the add and the move are refused before any write.
- **#874, run 46407954098 (head 8c07502f):** job "Stages 1 to 11b" **passed**. `/estimates/[code]` is **193,906 B gzip**, unchanged from the baseline and under the DL-468 ceiling of 194,000 B. The E2E shards were still running when this was recorded.

### PR #873 — re-review, round 2 (head fdf4ea9a; depth cap edf89ea7; CI run 46410704523, fully green)
**Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 open. Nothing holds the merge.

| Prior finding | Status | Note |
|---|---|---|
| QLT-01 · Major | Fixed | `MAX_TREE_DEPTH = 10` (`src/lib/estimate/node-kinds.ts`). `placeForAdd` refuses an add below level 10 with 422 `TREE_TOO_DEEP` and plain words. The "+" is hidden at level 10 (`addActionOf(kind, level)`, its only caller is `row-actions.tsx:60`). `levelOf` (`tree.ts`) is bounded by the node count. |
| QLT-02 · Major | Resolved by decision (DL-521) | — |
| QLT-03, QLT-04 · Minor; QLT-05 · Info | Open | Go to the hardening window. |

**DL-521 (a), pass:** the calculation is unchanged and reads neither depth nor ancestors (`product-totals.ts:13-18`; `node-kind-not-read.test.ts`), so a part's totals at any depth equal those at depth 1. **DL-521 (b), pass:** the 422 is thrown in `placeForAdd`, before `insertNode`, inside the transaction. The new unit test asserts the node count and revision are unchanged. A move cannot change depth.
**Stage 11b:** `/estimates/[code]` is **193,935 B** gzip, ≤ 194,000 B, with **65 B** of headroom.
GitHub: review 6112364979, with "Fixed" and "Resolved" replies in both threads. The label stays `review:quality-approved`.

---

## PR #876 — AQP-519 — CR-02 item 4: every printed date is dd/mm/yyyy

**Commits reviewed:** 5d91a6aa (code), plus the test-only delta to 85ae816c (6 E2E regexes). **Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 · Minor 2 · Info 1. Nothing holds the merge. CI run 46421369471 on 85ae816c was running at review time.

### Item checks (A4, A4b, DL-520 (9))
| Check | Result | Evidence |
|-------|--------|----------|
| One formatter | Pass | `src/lib/time.ts`: `IST_PARTS` uses `month: '2-digit'`, and `dateOfParts` assembles `dd/mm/yyyy` from `formatToParts`, independent of the locale's pattern. `formatIst`, `formatIstDate` and `formatIstWithWeekday` share it. |
| IST day boundary | Pass | The parts are all read in `Asia/Kolkata` (`hourCycle: 'h23'`). Unit tests: 18:29:59.999Z → `05/11/2026, 23:59 IST`, 18:30Z → `06/11/2026, 00:00 IST`, year end → `01/01/2027, 00:00 IST`. The acceptance test computes the expected value by hand (UTC + 5:30) at the same edges. |
| Every printed date | Pass | `src` has no other date formatter. The e-mails use `formatIst`/`formatIstDate`, and the backup-missed and password-reset mails have no date. The export screen's approval time uses `formatIst`. The workbook holds no date cell or text. The export file name was already `DD-MM-YYYY` (`istDayMonthYearOf`). No month-name date literal is left in `src`. |
| Pickers (A4b) | Pass, as decided | Native pickers are unchanged. The region-format step is install step 7 in `deploy/windows/README.md:48`. |
| Stored values | Pass | Only formatting changed. |

### NFR-002 and security
Not involved: no route, payload, guard, export content or figure changed.

### Tests (DL-520 (3) terms)
59 test files plus 5 more in 85ae816c. Matchers removed and added match one for one (toBe 26→28, toContain 57→58, toEqual 5→5, toMatch 1→1, toContainText 2→2, toBeVisible 3→3). Every regex keeps its strictness (`\d{2} [A-Z][a-z]{2} \d{4}` and `\d{2} \w{3} \d{4}` → `\d{2}\/\d{2}\/\d{4}`). The month test now pins `01`..`12` and the full shape. The two `not.toContain` checks were moved to the new form. A grep of `tests/` finds no old-format date pattern left. **No assertion was weakened.**

### First load (Stage 11b)
Pending on run 46421369471. `time.ts` is in the client bundle, and the change replaces `'short'` with `'2-digit'` and folds three lines into a helper, so the expected change is a few bytes. **Watch it: #873's head leaves only 65 B of headroom.**

### Findings
| ID | Severity | File:line | Issue | Fix |
|----|----------|-----------|-------|-----|
| QLT-09 | Minor | `tests/unit/time-ist.test.ts:11` | The test title still says "short month". | "day, two-digit month, year, 24-hour time and IST". |
| QLT-10 | Minor | `deploy/windows/README.md:48` | It says the portal prints dates in "the Excel file", but the workbook holds no dates. Only its file name does, as `dd-mm-yyyy`. | "screens, e-mails and the Excel file's name (dd-mm-yyyy)", or drop the Excel mention. |
| QLT-11 | Info | — | The file name's date uses hyphens and the screens use slashes, because Windows forbids `/` in file names. This is for the delivery lead's customer list. | None. |

GitHub: review 6112385716, label `review:quality-approved`.

---

## PR #878 — AQP-518 — CR-02 item 3: Excel download with two tabs (option A)

**Commit reviewed:** 91be3b77 (after the master merge). **Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 1 · Minor 1 · Info 2. Nothing holds the merge. GitHub: review 6112444109, label `review:quality-approved`.

**(1) Formula fidelity, checked against the engine (code reading at 91be3b77):**
- **Source.** Formulas come from the registry's own text, parsed by `parseFormula`, never hand-written. A column that reads a SUM, a word, a picture or a field of the estimate stays a value, and so does every column that depends on one (fixed-point loop). The seed registry translates all 29 columns.
- **Divide by zero and missing figures.** A division by anything but a non-zero literal, a reference to a calculated cell (which may hold `""`), or a missing constant (`NA()`) wraps the formula in `IFERROR(..., "")`, so Excel's error shows empty, as the evaluator's null does. Formulas over typed cells and a non-zero literal divisor stay bare and cannot be null in the evaluator either.
- **Comparisons and MIN/MAX.** A calculated cell's `""` is forced to fail with `(X + 0)`, so a comparison or `MIN`/`MAX` cannot treat it as 0 or skip it. The engine's six comparison operators (`>`, `>=`, `<`, `<=`, `=`, `<>`) are Excel's own.
- **ROUND and IF.** `ROUND` rounds a tie away from zero, matching the project `Decimal` (`ROUND_HALF_UP`). Both sides evaluate `IF` lazily.
- **Typed cells.** A blank number or flag is written as `0` in the values tab (`rows.ts` `inputCell`), which matches `typedFieldValue`. Percentage rates go in as fractions (`formulaRateValue`).
- **Constants.** The project `Decimal` sets `toExpNeg`/`toExpPos` to the limit, so a constant is never written as `1e-7`, which the schema's no-lower-case rule would refuse. Constants are cut to 15 significant digits.
- **Cached values.** Each cached value is the stored figure (an empty text for null), so both tabs open with identical numbers. Rows with no figure at all (item 1's assemblies) are left as values, before any material lookup.
- **Tests.** `formula-cells.test.ts` evaluates each emitted formula the way Excel does and compares it with the row calculator to 9 digits, covering divide by 0, missing FX and rates, the "Not applicable" material, ROUND ties, `""` in comparisons, MIN/MAX, and IF. Two planted faults (a missing `+ 0`, a missing `IFERROR`) make it fail. **Fidelity: pass.**

**(2) NFR-002 and security:**
- No route, manifest row, `withRoute` call or Engineer refusal changed: no route or `src/app` file is in the diff. `findExportFigures` has one caller, `export-service.ts`, which is Lead/Admin only.
- The rates, FX and material numbers reach the file only as numbers inside tab 2's formulas. Rate names, IDs and the customer are not read (the unit test asserts no `rates`/`exchangeRates` keys and no IDs in `formulaSheet`).
- **NFR-027 (text is text).** `rows` cells are never formulas. `ExportFormulaCell` is a separate type, and the thread's schema allows only `[A-Z0-9+-*/(),.<>= "]` with `""` as the only text. So there is no `!` (no reach to another sheet), no quoted string (no `HYPERLINK`/`WEBSERVICE`/`INDIRECT` argument), and no typed word.
- **Scan.** The cost-confidentiality scan inflates **every** XML part of a downloaded workbook (`tests/support/xlsx-parts.ts`, media excluded), so tab 2 (`sheet2.xml`) is in what it reads. The Engineer gets no file at all (the negative case asserts no `PK` body). The positive control, however, does not prove the new tab is read (QLT-12).

**(3) ADR-017 limits.** The PR body's figures at the 500-part maximum show +94 ms to write the formulas, +20 % memory, and two concurrent builds with 500 pictures at +619 MB and 14.6 s, with no heap kill. The picture is stored once and anchored on both tabs. This is inside two threads, a 512 MB heap and `EXPORT_TIMEOUT_SECONDS`. The evidence is a scratch run, not committed (QLT-13).

**(4) Tests.** Nothing was weakened. The three "one sheet" checks became exact sheet-name lists `['Quotation', 'With formulas']`, which is stricter. The `export-service` key list gains `formulaSheet`, and the fakes gain the snapshot fields.

**Stage 11b:** pending on run 46421686543. The change is server-only, so the result should be neutral. I will report it when the job ends.

| ID | Sev | Where | Fix |
|---|---|---|---|
| QLT-12 | Major | `tests/e2e/canary-scan.spec.ts:642` (unchanged file) | DL-520 (7) asks that the scan **cover the new tab**. It does in practice (all parts are inflated), but nothing asserts it: the positive control checks only `xl/worksheets/sheet1.xml` and the record's figures, which are all in tab 1. Add `expect(file.body).toContain('xl/worksheets/sheet2.xml')`. Also assert that a value **only tab 2 holds**, for example the canary customer's rate as the formula writes it, or the canary material's gravity, is found by `scanResponses` in the Lead's file. That proves the scan would catch the rate constants if a file ever reached an Engineer. |
| QLT-13 | Minor | `tests/perf` (export) | The ADR-017 figures come from an uncommitted scratch test. Add the formula tab to the on-demand export perf test (the PR's own follow-up). |
| QLT-14 | Info | `formula-cells.ts:232` | (a) Excel recalculates in double precision. At an exact `IF` boundary, a recalculated row may take the other branch from the 34-digit calculation. The cached value shows the stored figure until then. (b) For the delivery lead's customer list: tab 2 carries the selected customer's process rates, FX and material numbers as constants, which the values tab never held. That is as decided in A3, but anyone the file is forwarded to sees the rate card. |

### Also, same session
- **#874 → 2ea19229** and **#876 → 277bc398**: master merges only. The PR diffs are byte-identical to the reviewed ones (`git patch-id` of merge-base...head), so the verdicts stand. #876 run 46421369471 was cancelled by that update, and its Stage 11b is now on run 46421683936.
- **#873 merged** as 7c27e81d.

### Stage 11b, latest heads (all on master with #873 merged)
| PR | Head | Run | Stages 1 to 11b | `/estimates/[code]` gzip | vs 194,000 B (DL-468) |
|----|------|-----|-----------------|--------------------------|-----------------------|
| #876 | 277bc398 | 46421683936 | success | 193,934 B | pass (66 B headroom) |
| #878 | 91be3b77 | 46421686543 | success | 193,935 B | pass (65 B), neutral as expected |
| #874 | 2ea19229 | 46421654900 | success | 193,935 B | pass (65 B) |

---

## PR #879 — AQP-516 — CR-02 item 1: assemblies and sub-assemblies keep only eight fields

**Commit reviewed:** 8c7a0835 (CI run 46425699113). **Verdict: REQUEST CHANGES.** Blocker 0 · Critical 1 · Major 1 · Minor 2 · Info 1. **QLT-15 holds the merge.** GitHub: review 6112835669, label `review:quality-changes-requested`.

**(1) No data destroyed (DL-520 (3)(a)): pass.**
- No migration.
- **Save:** a value for a field outside the eight is refused (the same 422 as an unknown field) before anything is written. The save writes back only the keys it names (`{ ...part.inputs }` plus the changes), so every out-of-scope stored value stays in `estimate_nodes.inputs`.
- **Reads:** the part read and the save's answer send back only the eight (`typedValues` with scope). They hide values and delete none.
- **Calculation record:** only the calculation **record** keeps the eight (`keep`). The node's own inputs are untouched.
- **Parts:** the form's save and leave guard is unchanged.

**(2) The calculation stays kind-blind: pass, with QLT-16.**
- The kind becomes a scope in one place (`assembly-fields.ts`, `createScopes`). The completeness rule, the Calculate check and the record take the scope.
- The formula engine and `product-totals` are unchanged. `node-kind-not-read.test.ts` changed only in its comment.
- **Assembly rows:** an Assembly row is evaluated with every out-of-scope number and flag read as 0, and stored with no outputs. The unit tests prove that, with the seed registry, the totals equal the Part's alone and a stale stored value changes nothing.
- **Totals on recalculation:** totals change only by what the assembly rows contributed, which is 0 in the seed. Tool Cost on an assembly is now read as 0, so the hidden Tool Cost of an assembly stops counting toward the #874 tile once the estimate is recalculated (it closes my QLT-08 watch point).
- **QLT-16:** the totals still read the evaluated assembly row.

**(3) NFR-002: pass.**
- No payload gains a figure. The form sends one boolean (`assembly`) on eight fields, and the Engineer's part answer carries fewer values.
- The costs view nulls `figures` only where `isAssemblyKind(node.nodeKind)` (`estimate-review-service.ts`). The review row and line hide the price, the currencies and the Cost details link only for assemblies.
- The cost details route of an assembly is still reachable by URL, Lead and Admin only, and shows an older calculation's figures until a recalculation (A1b, accepted).

**(4) Export: fail (QLT-15).** The PR says "it is stored that way, so the writer needed no change". But `rows.ts` `inputCell` writes an absent number or flag as **0** and an absent select as its **default**, and column I always shows the price, so an Assembly row is not blank outside its eight. **After #878:** its formula tab copies a no-figure row from the values tab (`cellsOf` returns early), so fixing the values tab fixes both. Re-check both tabs once #878 and this PR are on `master`.

**(5) Stage 11b:** pending on run 46425699113 at review time (65 B of headroom). I'll report it.

**(6) The test-shape compromise: acceptable as stated.** It is a clearly named helper (`makeCanaryRootAPart`) with its reason. The tree specs keep the real Main Assembly root. The new real-MAIN case (`estimate-form-sections.spec.ts`) proves the form shows B, D, E, G and H, hides ten other inputs, and counts "0 of 5". The gap is QLT-18: no E2E exercises the real shape (Main Assembly with eight fields above a Part) through Calculate, the Lead review and the cost-confidentiality scan. Those now run on a top-level Part, a legacy shape.

**(7) Integration fixtures: not weakened.** All 10 integration files change only how the row is made (`makePart` after the service's add, or an insert of `PART`). No assertion was edited or removed. The unit and E2E updates keep their assertions, and two E2E assertions now name "Part" because the seeded row is a Part.

| ID | Sev | Where | Fix |
|---|---|---|---|
| QLT-15 | **Critical** | `src/server/export/rows.ts:63-75, 111-116` (unchanged); anchored at `calculation-service.ts:300` | Give `exportRowsOf` the row's scope and write `null` outside it, including I. Add a unit test on an Assembly's Excel row. |
| QLT-16 | Major | `calculation-service.ts:320` (totals from evaluated rows) | Leave the rows with `keep` out of `calculateProductTotals`, so an Admin formula over an out-of-scope input cannot make BL "no figure". |
| QLT-17 | Minor | `part-fields.tsx:136` | Take the kind from the part, not from `nodes` (null while the tree loads). |
| QLT-18 | Minor | E2E | For the hardening window: one E2E on the real shape (Main Assembly with eight fields, a Part under it) through Calculate, the Lead review (no figure on the assembly line) and the canary scan. |
| QLT-19 | Info | A1b | Until a recalculation, an older calculation's Excel file and cost details still show an assembly's old figures, as the PR states. Put it on the customer list with A1b. The PR's follow-ups (the perf seed and the docs) stand. |

**Detail, QLT-15:** after a recalculation, an Assembly record holds only its eight inputs and `{}` outputs. `exportRowsOf` → `cellOf` → `inputCell` writes `0` for every absent number or flag input, the registry `defaultValue` for an absent text or select, and the material price in I (auto). So the row is not blank outside its eight, as A1 and the PR body say it should be.

**Detail, QLT-16:** `run()` gives `calculateProductTotals` the evaluated rows (`calculated`), including an Assembly evaluated from zeros. A null BG on it would make BL null (`product-totals.ts`: "a row without a figure in BG makes BL no figure").

**Closes the QLT-08 watch point (#874):** on recalculation, an Assembly's Tool Cost (out of scope) is read as 0, so it no longer counts toward `toolCostTotal`.

**Addendum (CI run 46425699113).** **QLT-20 · Blocker (broken tests).** Stage 11 failed (3 of 18,215), so **Stage 11b did not run**. The cause is the `makePart` fixture: `tests/integration/estimates/form.test.ts:82` turns the root into a Part, then `:285` adds a `PART` under it (422 "A Part cannot be added under a Part"). In `tests/integration/estimates/input-audit.test.ts:260-262` and `:353-355`, a `SUB_ASSEMBLY` is added under a root made a Part (422), so `toThrow('invented audit failure')` gets the kind refusal instead. **Fix:** keep a real Main Assembly root in these tree tests, or add a `FASTENER`. Do not loosen the assertion. GitHub: addendum review posted. Counts are now Blocker 1 · Critical 1 · Major 1 · Minor 2 · Info 1.
