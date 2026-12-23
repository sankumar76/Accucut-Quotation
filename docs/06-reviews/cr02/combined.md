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
| #878 | AQP-518 | 3: Excel two tabs | 91be3b77 → re-review c502c2c7 | APPROVE WITH COMMENTS (no merge hold); round 2: QLT-12 fixed | 0 | 0 | 0 open (1 fixed) | 1 | 2 |
| #879 | AQP-516 | 1: assemblies keep eight fields | 8c7a0835 → 81bd9f70 → cf5fbaa3 | Round 1: REQUEST CHANGES (QLT-15, QLT-20). **Round 2: APPROVE WITH COMMENTS** (no merge hold) | 0 open (1 fixed) | 0 open (1 fixed) | 0 open (QLT-16, QLT-21 fixed) | 1 | 2 |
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

### PR #878 — re-review, round 2 (head c502c2c7 = fix 7bea1d5e + master 78d900de; CI run 46441559630)
**Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 open · Minor 1 · Info 2. Nothing holds the merge.

**Delta reviewed:** 3 test files (7bea1d5e). The `src/` diff is identical to the reviewed 91be3b77 (patch-id), and the rest is the master merge.

| Prior finding | Status | Note |
|---|---|---|
| QLT-12 · Major | **Fixed** | The positive control asserts that `sheet2.xml` is read, and that the canary material's gravity and scrap rate (`737.37`, `717.37`), held only by tab 2's formulas, are in tab 2, absent from tab 1, and found by `scanResponses`. `workbookPart` splits on `workbookText`'s own `<!-- name -->` markers and has a unit check. |
| QLT-13 · Minor | Open | The perf test does not build the formula tab yet (hardening window). |
| QLT-14 · Info | Open | Excel's double precision at an `IF` boundary, and the rate card in tab 2 (customer list). |

**Item 1 interaction:** once #879 is on `master` with its Excel fix (QLT-15), an Assembly row has no figures, so `cellsOf` leaves it as the values tab has it, and the blanks carry over. I'll check both tabs after the two are merged.

**Stage 11b:** run 46441559630, reported when the job ends. It should be neutral, since the change is server-only.
- **#878 Stage 11b** (run 46441559630, head c502c2c7): success. Integration 18,243 passed. `/estimates/[code]` is **193,934 B**, at or under 194,000 B, as expected for a server-only change.

### PR #879 — re-review, round 2 (head cf5fbaa3; fixes 1026cd5b and cf5fbaa3; CI run 46443771170)

**QLT-21 · Major**, raised on the intermediate head 81bd9f70 (`src/server/export/rows.ts:108`): the first fix blanked Assembly cells for **every** calculation, which changed the files of older and approved estimates while their stored BL and BO still counted those rows. It was fixed in cf5fbaa3 (option (a)).

**Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 open · Minor 1 · Info 2. Nothing holds the merge.

| Prior finding | Status | Note |
|---|---|---|
| QLT-15 · Critical | **Fixed** | `exportRowsOf` takes `scopeOf(nodeId)` and returns `null` for a field outside the row's scope, after the product-cell check and before every other branch. An Assembly row is empty in I, in every other input (no 0, no default) and in every output, while Part rows are byte-identical with or without the scope (`rows.test.ts`). The kinds are read in the export's own snapshot (`nodes.listNodes` in the same repeatable-read transaction) and turned into scopes by `scopeByNodeId`, so the writer still names no kind. |
| QLT-16 · Major | **Fixed** | Rows with a `keep` list are filtered out before `calculateProductTotals` (`run()`), keyed on `keep`, not on the kind. The new unit test makes BG `1 / Length` in an Admin version, and BL with an Assembly equals the Part's alone, not null. |
| QLT-20 · Blocker | **Fixed** | `input-audit` builds a real Main Assembly root (`setUp(status, 'MAIN_ASSEMBLY')`) for its tree tests, and `form.test` adds a `FASTENER` under the Part. `toThrow('invented audit failure')` and the other assertions are unchanged. |
| QLT-17 · Minor | **Rebuttal accepted** | The part shown and `nodes` come from the same loaded tree, the server refuses out-of-scope saves anyway, and the fix would cost first-load bytes against 65 B of headroom. |
| QLT-18 · Minor | Open | The real-shape E2E goes to the hardening window. |
| QLT-19 · Info | Open, as stated | An older calculation keeps its Assembly figures in the file and the review until it is recalculated (A1b). |
| QLT-21 · Major (raised on 81bd9f70) | **Fixed** in cf5fbaa3 | The marker is the record itself: only a row stored with **no outputs** (a row with a `keep` list, the only kind `calculation-service` stores as `{}`; `storeRowOutputs` writes every output key of the plan, nulls included, for any other row) is blanked in the file and given no figures in the review. Older and approved records are written and shown as before, so their rows still add up to BL and BO. `rows.test.ts` covers an old-record Assembly (unchanged), a new-record one (blank) and a Part (unchanged), and `review-assembly-row.test.ts` covers the row line and the tree row, old against new. |

**The changed export-service assertion:** `expect(listNodes).not.toHaveBeenCalled()` was removed. The test's purpose (the picture comes from the calculation's row, never a newer one on the node) is still asserted by `readMany` never being asked for the node's picture. The node read gives only `id` and `nodeKind` to `scopeByNodeId`, and every cell still comes from `figures.rows`. **Acceptable, not weakened in purpose.**

**A1's eight fields:**
- **Form:** the E2E checks Sl No (A, value `1`), Part No. (B), Part Model (C, the picture group), Description (D), Material in Drawing (E), Material Considered (F, derived), Treatment / Color (G) and QTY per Assy (H). Five are typed, which is why the count is "0 of 5".
- **Tree:** the row's name (Description, else Part No.), its kind and its Qty / Assy count, with no figure.
- **Excel:** A, B, D, E, F, G and H are written (the unit test asserts A, D, E, F and H, and F holds the Material Considered words), and C's picture is anchored as for any row.

**The review view and NFR-002: still holds.** `estimate-review-service` now gives `figures: null` when a record has no outputs (kind-blind), and the row line and tree row hide the price and Cost details only for an Assembly with `figures === null`. The costs view is Lead/Admin only, so an older Assembly shows to the Lead and the Admin the figures it showed before, and nothing new reaches any role. **QLT-22 · Info:** in the cleared and not-calculated states every `figures` is null, so an **older** Assembly row then shows its count without the word "Cleared" or the Cost details link, as a new one does. This is cosmetic, and the figures come back after Recalculate (by which time the record is new-rule anyway).

**Stage 11b (run 46443771170): pass.** Integration passed in full (18,223 tests), so QLT-20 is confirmed by CI. `/estimates/[code]` is **193,942 B** gzip, under the 194,000 B ceiling with **58 B** left (+8 B over master). The E2E shards were still running at review time, and the merge waits for them as usual.

**After #878 merges:** the formula tab's `cellsOf` returns early for a row with no figure (every Assembly row from this PR on) and copies the values tab's cells, which are now blank outside the eight. I'll confirm on the merged `master`. **With QLT-21 fixed:** a new-rule Assembly row has no figures, so `cellsOf` returns early and copies the blank values row. An older Assembly record keeps its full inputs and figures in the values tab, so formulas over its own cells give its own stored figures. Both tabs stay consistent. I will confirm on the merged `master`.

GitHub: review 6114579507, "Fixed" or "Rebuttal accepted" replies on QLT-15, QLT-16 and QLT-17, label now `review:quality-approved`.
- **#878 merged** as 1509f45b. #879 is taking master (conflicts expected in `src/server/export`). The post-merge formula-tab check is due on #879's next head.

### PR #879 — post-merge formula-tab check (head dc3c0222 = cf5fbaa3 + master 1509f45b; CI run 46452871600)
**Verdict unchanged: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0. All seven points of the formula-tab check pass.

| # | Check | Result |
|---|---|---|
| 1 | Conflict resolution in `src/server/export` | Pass. Only `rows.ts` conflicted, on `exportRowsOf`'s signature. Both sides were kept: #878's shared `inTreeOrder` and #879's `scopeOf`, with the merged row loop carrying the no-outputs marker. `export-service` passes the scoped `rows` to `formulaSheetOf`. |
| 2 | New-record Assembly (outputs `{}`) | Pass. It is blank outside the eight on the values tab. On the formula tab, `cellsOf` returns `{}` at `formula-cells.ts:266`, before `materialOf` (`:268`), so the row has no formula and copies the blank cells. |
| 3 | Old-record Assembly | Pass. It is unchanged on both tabs: its values and its own-row formulas (AK reads `M3`). |
| 4 | Part rows | Pass. Scope `null`, so identical to master (`rows.test.ts` asserts equality with and without the scope). |
| 5 | New unit test | Pass. `formula-cells.test.ts` covers new against old Assembly on both tabs. |
| 6 | Nothing dropped | Pass. #879's changed `src` lines against master are line-for-line identical before (78d900de) and after (1509f45b) the merge. `formula-cells.ts`, `build-workbook.ts` and `export-model.ts` are identical to master. |
| 7 | Stage 11b (run 46452871600) | Pass. Unit 12,384 and integration 18,265 all passed. `/estimates/[code]` is **193,942 B**, under the 194,000 B ceiling (58 B of headroom). |

The E2E shards were still running at check time, and the merge waits for them as usual.
- **#879 delta 24bb115a** (test-only; CI 46459182069): two E2E specs (`estimate-first-load:44`, `estimate-review` AC-6 row 2) now open a Part via `makeCanaryRootAPart` and the new `makeNodeAPart`. No `expect` line was changed or removed. The same accepted test-shape compromise applies. The verdict is unchanged.

---

## Final summary (2026-11-30): all CR-02 PRs merged, master = ea14f694

| PR | Story | Item | Merged as | Final verdict | Rounds |
|----|-------|------|-----------|---------------|--------|
| #873 | AQP-517 | 2: a sub-assembly may hold sub-assemblies, with a depth cap of 10 | 7c27e81d | APPROVE WITH COMMENTS | 2 |
| #874 | AQP-520 | 5: Tool Cost tile | 1787e3ac | APPROVE WITH COMMENTS | 2 |
| #876 | AQP-519 | 4: dates dd/mm/yyyy | 78d900de | APPROVE WITH COMMENTS | 1 (+ test-only delta) |
| #878 | AQP-518 | 3: Excel with two tabs (option A) | 1509f45b | APPROVE WITH COMMENTS | 2 |
| #879 | AQP-516 | 1: assemblies keep eight fields | ea14f694 | APPROVE WITH COMMENTS | 3 (+ post-merge check, test-only delta) |

**Findings raised: 22 (QLT-01 to QLT-22).** No Blocker, Critical or Major finding is open.
- **Blocker:** 2 raised, 2 fixed (QLT-06, QLT-20).
- **Critical:** 1 raised, 1 fixed (QLT-15).
- **Major:** 5 raised, all closed. QLT-01, QLT-12, QLT-16 and QLT-21 were fixed. QLT-02 was resolved by decision (DL-521).
- **Minor:** 8 raised. QLT-07 was fixed and QLT-17's rebuttal was accepted, so 6 stay open.
- **Info:** 6 raised, all open as notes.

**NFR-002 across CR-02:** no cost or price figure reaches an Engineer through any payload, view, export or log.
- The Engineer view is unchanged by item 5.
- Item 1's review nulls are Lead/Admin only.
- Both Excel tabs stay Lead/Admin only (route, manifest and Engineer refusal unchanged).
- The cost-confidentiality scan's positive control now proves it reads tab 2 (QLT-12).

**First load of `/estimates/[code]`:** under the 194,000 B ceiling (DL-468) at every merge. The last reading is 193,942 B on #879's merge head, run 46452871600, which leaves **58 B of headroom**. This is a risk for any further first-load change.

### Open Minor and Info findings by destination

| ID | Sev | PR | Finding | Destination | Owner |
|----|-----|----|---------|-------------|-------|
| QLT-03 | Minor | #873 | `parts-tree-list.tsx:54-58`: the comment "Four levels are what the kinds allow" is stale, and rows below level 5 are not indented. Should levels 6 to 10 get another visual cue? | Hardening window | developer; ux-expert for the cue |
| QLT-04 | Minor | #873 | The Sub-Assembly "+" menu hint "A group of parts and fasteners" omits sub-assemblies (`add-node-menu-panel.tsx:19`, lazy code, not in the first load) | Hardening window | developer |
| QLT-09 | Minor | #876 | `time-ist.test.ts:11`: the test title still says "short month" | Hardening window | developer |
| QLT-10 | Minor | #876 | `deploy/windows/README.md:48` step 7 says dates are printed "in the Excel file", but only the file name carries a date (dd-mm-yyyy) | Hardening window (docs) | developer or docs owner |
| QLT-13 | Minor | #878 | The ADR-017 figures for the formula tab come from an uncommitted scratch test. Add the formula tab to the on-demand export perf test | Hardening window | developer |
| QLT-18 | Minor | #879 | No E2E covers the real shape (a Main Assembly with eight fields above a Part) through Calculate, the Lead review and the canary scan. The form, Calculate and canary specs run on a top-level Part, a legacy shape (the accepted test-shape compromise) | Hardening window (final regression) | qa-engineer, developer |
| QLT-05 | Info | #873 | `firstAllowedChild('SUB_ASSEMBLY')` now returns `SUB_ASSEMBLY` (no caller). Docs still carry the old nesting table: SPEC 6.1, architecture 4.12 e, ADR-020 K1 | Hardening window (docs) | solution-architect, docs owner |
| QLT-08 | Info | #874 | The SCR-06 mock-up and ux-spec still say "Price per Tool Cost". The watch point (an assembly's hidden Tool Cost) was closed by #879, which reads it as 0 on recalculation | Hardening window (docs) | ux-expert |
| QLT-22 | Info | #879 | In the cleared and not-calculated states, an older-record Assembly row shows its count without "Cleared" or the Cost details link. Cosmetic | Hardening window (optional) | developer |
| QLT-11 | Info | #876 | The export file name's date uses hyphens (06-11-2026), because Windows forbids `/`. The screens and e-mails use 06/11/2026 | Customer list | delivery lead |
| QLT-14 | Info | #878 | (a) After an Excel recalculation, a formula exactly on an `IF` boundary may take the other branch (double precision against the 34-digit calculation). (b) The "With formulas" tab carries the customer's process rates, FX and material numbers as constants, so anyone the file is forwarded to sees the rate card (as decided in A3) | Customer list | delivery lead |
| QLT-19 | Info | #879 | A1b: an estimate calculated before item 1 keeps its Assembly figures in the review, the cost details and the Excel file until it is recalculated. An approved estimate keeps them for good | Customer list | delivery lead |

**Also for the customer list (decisions already recorded):**
- **A2, as reworded by DL-521:** Qty / Assy is the whole-order count, and nothing multiplies down the chain.
- **A2b:** nesting is capped at 10 levels, with a clear error.
- **A4b, DL-520 (9):** the region-format install step covers the native date pickers.
- **A5 and A5b:** the Tool Cost tile shows the total, and Excel BN is unchanged.
- **A3, option A:** tab names "Quotation" and "With formulas", and rates are written as values.
- **A1:** Part Model is the picture field, and Material Considered is derived.

**Docs follow-ups (from the PRs, for their owners):** SPEC 6.1 / 7, architecture 4.6 and 4.12 e, ADR-020 K1, and ux-spec SCR-05/06/10, to cover nesting, the second tab, the Tool Cost tile and the eight assembly fields. Also the `tests/perf/load/seed-estimates.ts` typing step, which Main Assembly rows now refuse.

---

## PR #884 — AQP-516 — CC2-01: cost details of a new-record assembly (critical review, §9.2)

**Commit reviewed:** 0144ad8f (CI run 46470889173). **Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 · Minor 1. Label `review:quality-approved`.
| # | Check | Result |
|---|---|---|
| 1 | NFR-002 | **Pass.** `costsOf`'s role switch still refuses an Engineer (`ForbiddenError`) before any read, and the route and page guards are untouched. No figure is added. |
| 2 | The new key | **Pass.** `rowsWithoutDetails` is an array of Sl No strings (`z.string().min(1)`), places only. It is in a Lead/Admin answer only, read through `readFiguresWhenCurrent` only while the state is `current`, and only when the estimate has an assembly. The strict schema still refuses any other key (the key-list test is exact). |
| 3 | Old against new | **Pass.** A row recorded with `outputs` `{}` (new rule) is `NotFoundError`, both by ID and by Sl No, before any working is built. An older-record assembly has outputs and keeps its six stages (tested). In the `none` and `out-of-date` states the service returns `details: null` before the check, as for any row. The tree draws the named rows as a `<span>` with no link. |
| 4 | The extra read | **Acceptable** (QLT-23). |
| 5 | Tests | **Not weakened.** The removed lines are fixture and helper refactors (the read log gains `figures`, and `html` takes a view) and the exact schema key list, which now includes the new key. The new cases cover the 404 by ID, by Sl No and for Admin, the old record, no read without an assembly, no read when not current, and the unlinked tree row. |
| 6 | Stage 11b | Pending on run 46470889173; I'll report it. The change touches no `/estimates/[code]` code. |

**QLT-23 · Minor.** Every estimate built since CR-02 has a Main Assembly root, so the "no assembly, no read" guard rarely skips, and each cost-details view now also runs `findReviewFigures`. That reads every row's outputs plus product values, warnings and the creator. It is the same query SCR-06 already runs per view, so it is acceptable for the demo. *Follow-up:* a narrow repository read of the `node_id`s whose `outputs` is `'{}'::jsonb` for the calculation.
- **#884 Stage 11b** (run 46470889173): success. Unit 12,390 and integration 18,271 passed. `/estimates/[code]` is **193,942 B**, unchanged from master and under 194,000 B.

---

## PR #887 — reviewed at 147e1082

**Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 · Minor 1 · Info 1. Nothing holds the merge.

| DL-525 check | Result |
|---|---|
| (1) Conversion edges | **Pass.** `formatTime24` is `hour % 12 + (PM ? 12 : 0)`, and `parseTime24` inverts it. 12 AM gives `00`, 12 PM `12`, 11:59 PM `23:59` and 1 PM `13`; 12:59 AM gives `00:59`. These are pinned both ways in `time-field.test.ts`. |
| (2) Empty or half-typed never sends | **Pass.** The value is `''` unless the hour is 1 to 12 **and** the minutes are two digits from 00 to 59. Only the hours, only the minutes, a lone `0` hour or a single minute digit all give `''`, and the form's required rule then refuses it. A single minute digit becomes `0n` only when the box is left (`settleSegments`). Enter while a single digit is still in the box gives `''`, the required error, and never a guessed time (QLT-25). The parent's value is followed only when it differs from what the boxes make, so a half-typed field is never reset by its own `''`. |
| (3) Spinbutton basics | **Pass.** Each box is `role="spinbutton"` named "Deadline time, hours/minutes/AM or PM" inside a `group` named by the label. The label's `for` lands on the hours box. `aria-valuenow/min/max/valuetext` are set, with no `valuenow` and the text "Empty" while a box is empty. The keyboard covers Up/Down (step and wrap), Left/Right, Tab, Backspace/Delete, digits with auto-advance, and A/P. The focus ring is the global `:focus-visible` (`globals.css:338`, not suppressed on the boxes). Each box is 44 x 44 px at phone and tablet widths, and 36 px only under `compact-fine` (the DEF-081 rule). The number pad shows on phones (`inputMode="numeric"`). `aria-describedby` and `aria-invalid` are on every box. |
| E2E specs | **Pass.** `assign-task` and `reassign-task` type through `fillDeadlineTime`, as a person does, and read the 24-hour value from the hidden input (`expectDeadlineTime`). Every assertion is kept: the description check targets the hours box, and the Enter press now comes from the AM/PM box. None was removed. |
| NFR-002 and security | Not involved. The server's own parse of `deadlineTime` is unchanged. |
| Stage 11b | Pending on run 46476450415. The field is on `/assign` and reassign only, not `/estimates/[code]`. I'll report it. |

**QLT-24 · Minor.** Home, End, PageUp and PageDown are not handled. They are optional in the APG spinbutton pattern. *Follow-up:* Home and End to the box's min and max.
**QLT-25 · Info.** Enter while one minute digit is still in the box gives the "required" error rather than `0n`. That is safe and matches (2); the error tells the person what to do.

---

## PR #889 — reviewed at d6590db5

**Verdict: APPROVE.** Blocker 0 · Critical 0 · Major 0 · Minor 0. Nothing holds the merge.

| Check | Result |
|---|---|
| Correctness | **Pass.** `summaryFiguresOf` reads BM through `decimalOf` (an empty cell is `null`), as it already did for BG. The count and the footer's `toolCostTotal` stay `requiredDecimal`. That is correct: Qty / Assy is one of an assembly's eight fields, so H is always written, and the footer is always a number. The only consumer of `rows[].toolCost` is the page (`estimate-export.tsx:215`, `formatFigure(row.toolCost)`), which shows a dash for `null`. The reconciliation sums BG only and is unchanged. Older records still have a BM and are unchanged. The root cause matches the fix: #879 made the assembly row's BM empty, and `requiredDecimal` threw. |
| NFR-002 | **Pass.** No route, guard or answer key changed. The schema only makes an existing figure nullable. An Engineer still gets 403 on both `getSummary` and `getFile` (integration test). |
| Tests | **Not weakened.** No line was removed. The unit tests cover the assembly's `null` price and Tool Cost, the Part's figures, the strict schema, and the still-required count and footer. The integration test (Main Assembly with a Part, calculated) reconciles the summary's BL, BN and Tool Cost total with the file's BL2, BN2 and footer, checks both tabs (`BG2` empty, `BG3` a number), and checks that `reconciliation.matches`. |
| Stage 11b | Pending on run 46477227449. The change is server-only. |

---

## PR #888 — reviewed at e641a886

**Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 · Minor 0 · Info 1. Nothing holds the merge.

| Check | Result |
|---|---|
| (1) The server normalises before validating, on every path | **Pass.** `approveBodySchema.price`, the customer rate `value`, the materials' `nonNegativeNumber` (price, scrap rate) and `specificGravity` (through `specificGravityProblem`, then the same transform), exchange rates `usd`/`eur`, and the process `defaultValue`, which `propagation.newDefault` reuses (`process-items.ts:83`). The 409 check also goes through `normaliseDecimalText`, which now gives the zero. The estimate's number inputs go through `validateNumberInput` (`estimate-inputs.ts:170`). `calculation-service.parseInputs` tests and parses `withLeadingZero(text)`. Every pattern is unchanged; the transform runs before the `regex`. |
| (2) Malformed input still refused | **Pass.** `withLeadingZero` rewrites only a leading `.` (`/^\./`). So `.` becomes `0.`, `..5` becomes `0..5` and `.5.` becomes `0.5.`, and all are refused. `-.5`, `+.5` and `. 5` are untouched and refused. |
| (3) Rounding and precision | **Unchanged.** `.5` is exactly `0.5`, and `normaliseDecimalText` stores `0.50`, the same as for a typed `0.5`. The approve price keeps `PRICE_PATTERN`'s 2-decimal limit, and `priceDifference` gets the same `0.5`. No `toTwoPlaces` or `Decimal` call changed. |
| (4) `5.` the same on both sides | **Pass.** It is not rewritten, so `DECIMAL_TEXT_PATTERN` and `PRICE_PATTERN` refuse it on the client and the server alike. The kept test entries (`5.`, `1.`, `7.`, `12600.`) prove it. |
| (a) The removed `.5` entries | **Intended and nothing else loosened.** Exactly one `.5` was removed from each of 11 refusal lists in 10 files, and every other malformed value is kept. The calculation suite adds a positive case (`.5` gives the same row as `0.5`), and `leading-dot-decimals.test.ts` covers both sides. |
| (b) Stage 11b | Pending: run 46476505449 was cancelled to give #889 the runners, and the re-run gives the figure. A breach would be a merge stop. `master-rules.ts` is not new to the client graph: `lib/estimate/validation.ts` already imported `DECIMAL_TEXT_PATTERN` and `normaliseDecimalText` from it, so the new import adds one small function, not a module. |

**QLT-26 · Info.** `approveBodySchema.price` has no `.trim()` before the transform, unlike the master schemas, so `" .5"` sent raw by a non-UI client is refused. The dialog trims before sending, and the schema refused `" 0.5"` before this PR too, so the behaviour is unchanged and consistent.
- **#889 Stage 11b** (run 46477227449): success. Unit 12,393 and integration 18,277 passed. `/estimates/[code]` is **193,942 B**, unchanged and under 194,000 B. **#887 and #888:** their runs 46476450415 and 46476505449 were cancelled for #889, and their Stage 11b comes from the re-runs.

### Prep for AQP-521 (Send back to Engineer), from `master` 9f5083bc
- **"Cleared" is a rule on reading** (`lib/estimate/figure-state.ts`): `current` only while `estimates.inputs_revision` equals the linked calculation's. Every figure read goes through `figureState` and `readFiguresWhenCurrent`: the review (`estimate-review-service.ts:160-164`), the cost details (`cost-details-service.ts:84, 110-116`), the export summary and file (`export-service.ts:141, 183`), the approval (`approval-service.ts:120`) and config-edit (`config-edit-service.ts:187-190`). The only cache in `src` is the session read (`auth/session.ts:51`). The queue's schemas carry no figure. So raising `inputs_revision` in the same transaction makes every one of these `out-of-date`, as long as no reader of a figure bypasses `figureState`; to be re-checked on the PR's head.
- **Unlock, for comparison** (`unlock-service.ts`): it writes the status (to DRAFT), the unlock and the audit entry. It does **not** raise `inputs_revision`, so the approved calculation stays `current` until the Engineer changes an input. NFR-002 for the Engineer is enforced by role (the import rule on Restricted modules, and the Lead/Admin-only routes), not by the figure state.
- **Design note (not a finding), confirmed by the orchestrator against the delivery lead's AQP-521 spec:** Send back clears the figures ("as with any move to Draft"), while Unlock deliberately keeps the approved calculation `current`. The difference is intended. Still to check on the PR: the bump and the status write are in one transaction, and no figure reader bypasses `figureState`.
- **Stage 11b re-runs on master 9f5083bc:** #888 (1b2fd49b, run 46484242122) passed: unit 12,417 and integration 18,298, and `/estimates/[code]` is **193,941 B** (−1 B). #887 (27aab4e4, run 46484236873) passed: unit 12,499 and integration 18,383, and `/estimates/[code]` is **193,942 B** (unchanged). Both are under the 194,000 B ceiling.
- **#887 delta cc391c10** (44 px fix, CI 46491011991): only `time-field.tsx` (border → `ring-1 ring-inset`) plus one unit assertion. The E2E threshold is unchanged, and the rest is the #888 merge. Focus stays visible (global 3 px outline). **QLT-27 · Minor:** the box-shadow ring is not painted in forced-colors mode, so the group outline is lost there; add `forced-colors:outline` (hardening window). The verdict is unchanged.

---

## PR #890 — AQP-521 — Send back to Engineer (reviewed at 8d959d6f)

**Verdict: APPROVE WITH COMMENTS.** Blocker 0 · Critical 0 · Major 0 · Minor 0 · Info 1. Nothing holds the merge.

| DL-523 point | Result | Evidence |
|---|---|---|
| 1. Server-side role check, Lead/Admin only | **Pass** | The route-manifest row is `ADMIN_AND_LEAD`, so `withRoute` refuses an Engineer 403 before the ID is looked at, and a signed-out caller 401. The service calls `assertMayMarkQuoted` (a Lead/Admin allow-list, closed by `assertNever`) before anything is read. The state machine has `RETURN: ['LEAD', 'ADMIN']`. Tested: an Engineer is `ForbiddenError` on their own estimate and on one that does not exist, with nothing written. |
| 2. Reason rules as Unlock | **Pass** | The body is `unlockBodySchema`, and the service judges the reason with `checkUnlockReason`, the same function Unlock uses (1 to 500 code points, the shared text rule), before any read. The audit `reasonText` caps 500 code points. Tested by the same reason table as Unlock. |
| 3. Figures cleared in the same transaction | **Pass** | `estimates.bumpInputsRevision(estimate.id, tx)` runs right after `workflow.transition(..., 'RETURN', tx)`, inside the one `transactions.run`, under `lockEstimate`. `applyTransition` writes the status with a conditional `setStatus(from → to)` on the same `tx`. Every figure reader on `master` (the review, the cost details, the export summary and file, the approval and config-edit) reads through `figureState`/`readFiguresWhenCurrent`, and this PR adds no reader. No figure is cached (the only `cache()` is the session read), so after a send-back no figure is `current` anywhere until a new calculation. Tested: the revision rises by one. |
| 4. Audit entry in the same transaction | **Pass** | `workflow.audit.record(tx, 'estimate.returned', ...)` is on the same `tx`. The entry's schemas are strict: PREPARED before, and DRAFT with the reason after, with no key for a figure. Tested: a failing entry rolls everything back, leaving the estimate PREPARED with its revision unchanged. |
| 5. Step-up as Unlock | **Pass** | There is no step-up on Unlock or Approve (`unlock/route.ts`, `approve/route.ts`), and none on send-back. This matches architecture 4.12 a, "A L, no step-up". |
| 6. A send-back racing an approval | **Pass** | Approval (`approval-service.ts:158`), Unlock and send-back all take `lockEstimate` first, and the machine decides under it. So the second of two writers sees the first's status and gets the machine's 409. Tested both ways (an approval first gives `ESTIMATE_APPROVED_IS_LOCKED`; a send-back first gives the approval `ESTIMATE_NOT_PREPARED`) and for two send-backs (one entry, one bump). |

**Also checked:**
- **NFR-002.** The answer is `sendBackAnswerSchema` (`{ status: 'DRAFT' }`, strict), with no figure and no ID. The route is in the cost scan's Engineer-refused list (`route-calls`, `spec-access`). The Engineer then owns a Draft whose figures are `out-of-date`, and the Engineer's views stay import-barred from every Restricted module, so nothing changes for the Engineer.
- **RETURN refused elsewhere.** It is refused from DRAFT (`NOT_PREPARED`), APPROVED and QUOTED (`APPROVED_IS_LOCKED`) and on an ignored estimate (`ESTIMATE_IGNORED`, checked before the machine). It is added to `ignored-estimate-refusals.test.ts`. The machine table is updated exactly: 11 events, 264 combinations, 15 allowed, 21 refused.
- **The queue.** `isTaskOpen` is `!ignored && !isLocked(status)`, so a Draft is in the Engineer's Open queue again with no separate write.
- **Tests.** Nothing was weakened. The removed lines are the event and count totals, each replaced by an exact new value, and the `WIRED_TASK` and route lists gain the new entries.
- **Design note (intended, DL-523 spec):** unlike Unlock, which keeps the approved calculation `current`, Send back clears the figures "as with any move to Draft".

**QLT-28 · Info.** `sendBack` uses `assertMayMarkQuoted` as its role guard. The behaviour is right (Lead/Admin), but the name reads oddly here; consider `assertLeadOrAdmin` on a later touch.

**Stage 11b:** pending on run 46491620880; the button sits on `/estimates/[code]`, where only 58 B of headroom remain. I will report it.
- **#890 addendum (CI run 46491620880):** **QLT-29 · Blocker.** Stage 11 failed (1 of 18,344), so 11b did not run. `audit-database.test.ts` needs a real-database scenario for every wired event, and `estimate.returned` has none (map at `:222-225`). Fix: an integration test of the send-back, then add it to the map. The verdict is now REQUEST CHANGES, and the label is `review:quality-changes-requested`.
- **#890 re-review (1c391db6, CI 46533701313):** QLT-29 is fixed (a real-database `send-back.test.ts`, mapped in `audit-database`, with the event still wired). Stage 11 is green (integration 18,461), and Stage 11b `/estimates/[code]` is **193,940 B**. The verdict is APPROVE WITH COMMENTS (0 Blocker / Critical / Major), and the label is `review:quality-approved`.
