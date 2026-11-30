# CR-02 Consistency Check: PRD v0.67 section 6.6 against the code on master ea14f694

| Field | Value |
|-------|-------|
| Owner | product-owner |
| Date | 2026-11-30 |
| Asked by | orchestrator (the product-manager wrote 6.6 from the decision log and did not read the merged code, prd.md:479) |
| Compared | `prd.md` v0.67 section 6.6, FR-117 to FR-121, BR-070 to BR-074, A1 to A5b, and the restated FR-024, 025, 029, 030, 043 to 045, 055, 057, 066 to 071, 081, 091, 100, 115, 116, NFR-015, 027, 032; `requirements-catalog.md` 1.14 "Additions from CR-02"; `docs/06-reviews/cr02/combined.md`; PR bodies #873, #874, #876, #878, #879; the code at `origin/master` ea14f694 (read-only worktree `cr02-read`) |
| Method | Code reading only. No build, no test run, no browser. Where a finding is an inference from reading (not an observed failure) it says so. |
| Result | **0 Critical. 2 Major. 10 Minor. 2 Info. 14 findings in all: 7 are "the text says X, the code does Y", 7 are cross-artefact gaps.** Every FR text is true to the build on its main rule. The PRD can stay at v0.67 with the wording fixes in section 3; one code gap (CC2-01) needs the developer. |

## 1. What matches (checked, no action)

| Area | Text | Code evidence |
|------|------|---------------|
| Eight fields, letters | FR-117, BR-070, A1: A Sl. No, B Part No., C Part Model, D Description, E Material in Drawing, F Material Considered, G Treatment / Color, H QTY per Assy | `assembly-fields.ts:19` (keys), `prisma/seed/config/seed-config.ts:135-145` (letters A to H are those fields) |
| How each field appears | Sl. No generated; Part Model is the picture; F derived from E; five typed (B, D, E, G, H), "0 of 5" | PR #879 table; `estimate-form-sections.spec.ts:425-437` (A read-only value `1`, F visible, C the picture group, count "0 of 5"); seed: C is `dataType: 'image'`, `mandatory: false`; F is `kind: 'auto'` |
| Save of a hidden field | Refused with the same 422 as an unknown field; stored value kept | `estimate-inputs.ts:199-201` (out of scope gives `FIELD_NOT_SAVABLE_MESSAGE`); `:135` and `:235` (save writes back `{ ...part.inputs }` plus the named keys only) |
| Calculate | Hidden fields not required; an assembly adds nothing to BL, BN, BO; its Tool Cost counts as 0 | `calculate-check.ts:130,176,186` (scope); `calculation-service.ts:320-321` (rows with `keep` filtered out of `calculateProductTotals`); `product-totals.ts:75-79` (`toolCostTotal` sums only the rows it is given) |
| Old against new record | New: no figure, blank in the file. Old: keeps its figures until recalculated; Approved keeps them | `calculation-service.ts:362` (`outputs: node.keep === undefined ? storeRowOutputs(outputs) : {}`); `rows.ts:143` (blanked only when the stored row has no outputs); `estimate-review-service.ts:127-130` (figures null only for a no-output row); `formula-cells.ts:265-266` (tab 2 copies a no-figure row) |
| Depth cap | 10 levels, counted as the Sl. No counts (1, 1.1); add below refused 422 `TREE_TOO_DEEP` in plain words, writes nothing; "+" hidden at level 10 | `node-kinds.ts:33` (`MAX_TREE_DEPTH = 10`); `estimate-service.ts:148-150, 291` (thrown in `placeForAdd`, before `insertNode`; `ValidationError` is 422, `errors.ts:34`); `tree-actions.ts:28` (`level >= MAX_TREE_DEPTH` gives no menu); one constant used by both |
| Nesting rule | Sub-Assembly under Sub-Assembly; Part under Part, top-level Sub-Assembly, Fastener children still refused | `node-kinds.ts:20-26` (`ALLOWED_CHILDREN`) |
| Whole-order Qty | Nothing multiplies down the chain; totals the same at any depth | `product-totals.ts:13-18`; calculation reads neither depth nor ancestors (`node-kind-not-read.test.ts`) |
| Two tabs | "Quotation" first, as before; "With formulas" second; same layout; Lead and Admin only; current calculation only; no formula refers to another sheet; text never a formula | `export-columns.ts:13,16`; `build-workbook.ts:165-169`; `export-model.ts` schema (no `!`, no quote but `""`); route and Engineer refusal unchanged (review #878 section 2) |
| Old records in the file | Not blanked | `rows.ts:141-143` |
| Dates | dd/mm/yyyy, IST, one formatter, edge instants, `dd/mm/yyyy, HH:mm IST` | `time.ts:58-77, 87-91` (`dateOfParts`); no other formatter or month-name date in `src` (grep: only `time.ts` builds dates) |
| File name | `DD-MM-YYYY` with hyphens | `file-name.ts:50`, `time.ts:184` |
| Native pickers | Five date pickers, left native | `type="date"` at `audit-filters.tsx:59,62`, `queue-filters.tsx:124,127`, `assign-fields.tsx:124` |
| Region step | Step 7 of the Windows guide, English (India) or English (UK) | `deploy/windows/README.md:48-51` |
| Tool Cost tile | Label "Tool Cost"; value is `toolCostTotal` (sum of BM as typed); dash while cleared or never calculated; BL and BO as before; no "Price per Tool Cost" in `src` | `figure-tiles.tsx:126-127`; `review-texts.ts:15`; `product-totals.ts:71-75`; grep of `src` finds no "Price per Tool Cost" |
| BN unchanged | BN still calculated, stored, written to BN2 | `calculation-service.ts:374`; `product-cells.ts:104-107` (BN2 on both tabs); `costs.ts:51` |
| Engineer unchanged | No figure reaches an Engineer | review combined.md NFR-002 summary; `estimates/[code]/page.tsx:60-92` Engineer branch |

## 2. Findings

Severity: Critical blocks the next gate; Major should be fixed before G8 in the hardening window; Minor and Info are wording or housekeeping.

### 2.1 The text says X, the code does Y

| ID | Sev | Text says | Code does | Owner |
|----|-----|-----------|-----------|-------|
| CC2-01 | **Major** | FR-117: on a newly calculated assembly row, "no price, no figures and no Cost details link" in the cost view. SCR-07 mock-up (records-u `screens/SCR-07.html`): "this page is never opened for one". | The link is hidden only on the review page (`review-row-line.tsx:27`, `review-tree-row.tsx:59`). The tree column of the Cost details page links **every** row, assemblies included (`cost-tree.tsx:32-48`, `:73`). Opening `/estimates/<code>/costs/<slNo>` for a row recorded with no outputs runs `buildCostWorking` (`cost-details-service.ts:106`), which throws `WorkingMismatchError` at `cost-working.ts:248` (`input.outputs[field.id]` is undefined). Nothing catches it (`page.tsx` rethrows anything but `NotFoundError`), so the Lead or Admin gets an error page, not "no figures". The review (combined.md, QLT-19) treated the route as showing "older figures"; it did not look at a new-record row. **Inferred from reading, not run.** | developer (guard in `cost-details-service.ts`: answer `details: null` for a no-output row, and drop the link in `cost-tree.tsx`; add a test); ux-expert (what the page says); product-manager (state it in FR-117) |
| CC2-02 | Minor | FR-119 and BR-072: tab 2 formulas are "over that row's own input cells". Nothing says what stays a value at product level. | The formulas read the row's own typed number and flag cells, **its own calculated cells** (chained, for example AK reads M) and the Material Rate / Kg cell I when it holds a number (`formula-cells.ts:126-137`, `:192`). Row-2 BL, BN, BO and the Tool Cost footer are plain values on tab 2 (module comment `:29-37`; PR #878), so editing a typed number on tab 2 moves the row but not BL2. | product-manager (reword to "the row's own cells"; add the product-level values); business-analyst (BR-072 in the catalogue) |
| CC2-03 | Minor | FR-100 (restated): in the cleared state "the Tool Cost tile shows a dash, as BL does". | BL shows the italic word "Cleared" or "Not calculated" (`figure-tiles.tsx:124`, `word(withheld)`). Only the Tool Cost tile shows a dash (`:127`), with the note "Cleared with the total." FR-121's own sentence ("a dash") is right. | product-manager |
| CC2-04 | Minor | FR-115 (restated): "a record calculated before the change is shown as before until it is recalculated". | Only the figures (price, Cost details link, file cells) are as before. The inputs of an assembly row are cut to the eight on every record, old or new (`estimate-service.ts:383` with `readers.scopeOf`; `estimate-inputs.ts:135`). FR-117 says "figures" and is right; FR-115 says too much. | product-manager |
| CC2-05 | Minor | FR-043, fit criterion (prd.md:155): "every kind opens the same eight sections". | An assembly's form drops every card that holds none of its eight fields and re-tags the others (`assembly-form.ts:11-17`); E2E `estimate-form-sections.spec.ts:425-437`. The FR-043 body sentence was updated; the fit criterion was not, so FR-043 now contradicts FR-117 and the build. | product-manager |
| CC2-06 | Minor | FR-120 and A4b: the native pickers are "five places" (date). Install step 7 is for the date boxes. | There is also a native **time** picker (`assign-fields.tsx:136`, `type="time"`) that follows the same machine settings, so the 12 or 24 hour display is outside the dd/mm/yyyy claim. Install step 7 still says the portal prints dates in "the Excel file" (`README.md:50`) although FR-120 and the code say the workbook holds none (QLT-10, still open). One point I cannot settle by reading: which setting drives a browser's date box (the Windows regional format or the browser's own language). The install rehearsal check in FR-120's fit criterion should record which. | product-manager (add the time box and the browser-setting caveat); developer (README line, with QLT-10) |
| CC2-07 | Info | FR-043, FR-118, BR-071: "the tree is at most 10 levels deep". | Only a new add is refused. A tree already deeper stays as it is, and a move never changes depth (`node-kinds.ts:26-27`, `estimate-service.ts:290`). No production data exists (ASSUMPTION-67), so this affects only dev and test data. | product-manager (optional wording: "an add is refused below level 10") |

### 2.2 Cross-artefact gaps

| ID | Sev | Gap | Owner |
|----|-----|-----|-------|
| CC2-08 | Minor | prd.md:690 says BR-070 to BR-074 "are not in the catalogue yet". Catalogue 1.14 holds them (`requirements-catalog.md:315-319`, ASSUMPTION-74 to 78). Their wording is identical to the PRD's. | product-manager |
| CC2-09 | Minor | FR-081 lists "FR-082 and FR-083" as printing dates the new way; the 6.6 table lists FR-032, 034, 083, 011 and 111 (no FR-082). The overdue e-mail does print a date (PR #876). The two lists should be one. | product-manager |
| CC2-10 | Minor | Catalogue rows still carry the old rules: BR-062 (a Sub-Assembly holds "a Part or a Fastener"; "the same eight input sections"; four levels) and UR-013 ("at most four levels"). Only the Exceptions column of BR-070 and BR-071 notes the change. The code allows Sub-Assembly under Sub-Assembly (`node-kinds.ts:23`). | business-analyst |
| CC2-11 | **Major** | `architecture.md` (v0.71) has no row or text for FR-117 to FR-121, the third constant of NFR-032, the nesting table (4.12 e, ADR-020 K1), the formula tab (4.6, ADR-017) or the assembly scope. The developer and reviewer both listed these as docs follow-ups. The matrix has no FR-115 or FR-116 either (older gap, the side note of 27 Nov is not in the matrix). Check 3 of the seven fails for FR-117 to FR-121. | solution-architect |
| CC2-12 | Minor | `ux-spec.md` (v0.35) has no CR-02 text. The mock-ups carry it (`screens/SCR-05, 06, 07, 10, index`), but SCR-06 still contains "Price per Tool Cost" in an explanatory note only, and SCR-07 says assemblies are never opened (see CC2-01). Section 9 (FR to screen) has no row for FR-117 to FR-121. | ux-expert |
| CC2-13 | Minor | The epic files EPIC-03, 05, 06, 07 and 10 do not list FR-117 to FR-121 (nor FR-115 or FR-116). Stories AQP-516 to AQP-520 exist only in Jira, and the PR bodies name "Epic: AQP-1", which is the Intake issue, not an epic (not checked in Jira). | product-owner (this agent: add FR rows to the five epics and re-parent the five stories, on request) |
| CC2-14 | Info | Stale code text: `figure-tiles.tsx:36` ("BL, BN and BO"), `node-kinds.ts:17` ("to any depth"), and the Sub-Assembly "+" hint "A group of parts and fasteners" (`add-node-menu-panel.tsx:19`, QLT-04). None changes behaviour. | developer (hardening window) |

## 3. Routing

| To | Items |
|----|-------|
| developer | CC2-01 (with a regression test), CC2-06 README line, CC2-14 |
| product-manager | CC2-01 (one sentence in FR-117), CC2-02, 03, 04, 05, 06, 07, 08, 09. All are wording; none changes scope, priority or a rule, and none needs the delivery lead |
| solution-architect | CC2-11 |
| ux-expert | CC2-01 (SCR-07 text), CC2-12 |
| business-analyst | CC2-02 (BR-072), CC2-10 |
| product-owner | CC2-13 |

## 4. The seven checks, for CR-02

| # | Check | Result |
|---|-------|--------|
| 1 | Every Must FR in an epic | FR-117 to FR-121 are in EPIC-03, 05, 06, 07, 10 by the PRD and release plan; the epic files do not name them (CC2-13) |
| 2 | Every user-facing FR has a UX screen | Pass on the mock-ups (SCR-05, 06, 07, 10); `ux-spec.md` prose and section 9 are behind (CC2-12) |
| 3 | FR and NFR in the architecture matrix | **Fail** for FR-117 to FR-121 and NFR-032's third constant (CC2-11) |
| 4 | Terminology | Eight-field list, "whole-order Qty", tab names and "Tool Cost" agree across PRD, catalogue, code. Old four-level and "same eight sections" wording survives in BR-062, UR-013, FR-043 (CC2-05, CC2-10) |
| 5 | UX and architecture agree | Not comparable until CC2-11 lands. One UX-to-build conflict: SCR-07 against the Cost details tree (CC2-01) |
| 6 | Sequencing | Not applicable (built the same day under DL-520); no dependency was broken |
| 7 | NFRs allocated | NFR-002, 015, 027, 032 are named on the FRs; the cost-confidentiality scan covers both tabs (QLT-12 fixed) |

**Critical: none.** CC2-01 and CC2-11 are Major and belong in the hardening window (CLAUDE.md section 9 item 3); neither blocks the G8 recommendation if fixed there.

## 5. Not done

- No test, build or browser was run. CC2-01 is the one finding that rests on an inference about run-time behaviour; the developer should reproduce it with a calculated Main Assembly before fixing.
- Jira was not read or written (the story parents in CC2-13 are unverified). No comment was posted on the Intake issue; the orchestrator can post the table in section 2 on request.
- The PRD, catalogue, UX and architecture files were not edited.
