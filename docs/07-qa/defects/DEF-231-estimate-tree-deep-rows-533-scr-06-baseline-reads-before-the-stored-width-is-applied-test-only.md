# DEF-231: `estimate-tree-deep-rows.spec.ts:533` (A5.26 baseline, SCR-06) reads the Lead's tree before the stored width is applied, asserts neither the width nor any row, and prints nothing: it can pass on the default 320 px layout (Test, Sev-3, P3)

> Logged 2026-12-19 by qa-engineer on the coordinator's ruling 4 (2026-12-19), after the ux-expert's F-2 (`docs/03-ux/rulings/nprime-recheck-2026-12-18.md`) and QA's first reading of it (`docs/07-qa/nprime-evidence-qa.md` section 1, where DEF-231 was held for this record). Read only: the code at N-prime `cc89d87b` and the CI job logs of the N-prime push run (each log streamed to a new scratch folder, colour codes stripped, treated as untrusted). **Nothing was built, run or re-run; no browser of any kind.**

| Field | Value |
|-------|-------|
| Story / AC | AQP-653 (DEF-226): the SCR-06 baseline of ruling A5.26 (the Lead's tree is not changed by A5.26: its level 4 name column stays 56.0 px, "Invented text" on at most 2 lines, the 28-character name on at most 5; DL-829 (5)). No product AC is shown to fail. |
| Severity | **Sev-3 Moderate** (coordinator's ruling 4) |
| Priority | **P3** (Jira Medium) |
| Type | **Test** (a missing hydration wait, a missing width assertion, a missing rows-found assertion, no print). Not a product defect on this evidence. |
| Status | **VERIFIED (CI), 19 Dec 2026: fixed by #1156 (`8999a282`); the six F-2 cases that replace the baseline passed on attempt 1 in the regression of record at N-double-prime (CI 50437507785). Closes with the Jira transition (AQP-658) and #1151.** Earlier: **Open, 2026-12-19.| Status | **Open, 2026-12-19.** The fix goes into the coming F-2 fix PR (developer); QA does not change tests. |
| Found by / date | qa-engineer, 2026-12-18 (first reported to the coordinator as F-2 against the CI baseline test; filed 2026-12-19) |
| Build / commit | `cc89d87b897cfa78baed8f049d9aa19ebb89f38d` (N-prime, `master`). The case was added by #1146 (`tests/e2e/estimate-tree-deep-rows.spec.ts:533-559`). |
| Environment | GitHub-hosted runner, Playwright Chromium, `next dev`, project [desktop] only (the [tablet] and [mobile] copies skip, `OWN_WIDTH`). |
| Jira / GitHub | [AQP-658](https://sankumar76.atlassian.net/browse/AQP-658) (Bug, priority Medium; labels ai-delivery, aiid-DEF-231, sev-3, agent-qa-engineer, test, final-review; linked "relates to" AQP-653) / [#1151](https://github.com/sankumar76/Accucut-Quotation/issues/1151) (bug, sev-3, ai-delivery). Searched first: JQL on `aiid-DEF-231` and `aiid-DEF-232` (nothing); GitHub search for DEF-231 and DEF-232 (nothing). |
| Related | AQP-653 (DEF-226); the ux-expert's F-2; the audit `docs/07-qa/def-231-hydration-wait-audit.md` (every other test that stores a tree width: none is vacuous in this way). |

## Steps to Reproduce (by reading; no local reproduction was attempted)
1. Read `tests/e2e/estimate-tree-deep-rows.spec.ts:533-559` at `cc89d87b`.
2. For each width in `[248, 256, 264, 280, 292, 320]` the case: removes and stores the width under `aqp.ui.treeWidth.<lead id>` (`:544-545`), runs `page.goto` (`:546`), waits with `columnReady` (`:547`), reads the rows with `readRows(await showReviewTree(page))` (`:548`), loops over `rows.filter(level 4 and slNo in ROWS.names)` (`:549-554`) and reads the sideways scroll (`:555-556`).
3. Follow the helpers: `columnReady` (`tests/e2e/support/review-tree.ts:46-48`) waits only below 1024 px, so at 1024 px it waits for nothing; `showReviewTree` (`tests/e2e/support/deep-tree.ts:415-418`) opens the panel where it is closable and waits for the tree to be visible.
4. Follow the product: the stored width is applied only after hydration. `useTreeWidth` reads it with `useSyncExternalStore` whose server snapshot is `null` (so the width is the 320 px default) and writes `--tree-w` in a layout effect (`src/components/features/estimate-workspace/use-tree-width.ts:56`, `:74-76`). The server's first paint of SCR-06 is 320 px (the spec's own comment, `tests/e2e/estimate-review-tree-area.spec.ts:236`).

## Expected Result
A case that says "the tree at 248 to 320 px" measures the tree at that width: it waits until the width is applied, asserts it, asserts it found the rows it judges, and prints what it read so a log shows the measurement.

## Actual Result
The case can read the server's 320 px layout and pass:
1. **No hydration wait.** The other SCR-06 cases wait for the island (`[data-review-tree-reserve]` count 0, then `columnReady`, then the resize handle visible): `leadView.open` in `estimate-tree-width-touch.spec.ts:70-77`, `islandUp` in `estimate-review-tree-area.spec.ts:41-44`, and the look cases of this same file (`:221-222`). This case has none of them.
2. **No assertion that the tree has the stored width** (no `expectWidth`, no read of `#parts-tree-column` or `--tree-w`).
3. **No assertion that any row was found.** `showReviewTree` waits for the tree to be visible, not for a row count (`showEngineerTree` and `showCostTree` assert 11 rows; this path does not). The `for` loop passes with zero iterations.
4. **Nothing is printed.** `[A5.26] SCR-06` occurs 0 times in the five shard logs of the N-prime run.
5. **Its assertions hold at the default.** `near(row.name.column, 56)` is +/-2 and the ux-expert's local reading at 320 px is 54.6 px; lines at most 2 (short name) and 5 (long name); page and body sideways scroll 0. A read of the 320 px layout satisfies all of them at every width of the loop.

## Evidence
- The case is green and silent in CI. N-prime push run **50266603012**, job **155038122451** (E2E shard 5): line 1194, `22 [desktop] ... estimate-tree-deep-rows.spec.ts:533 ... (36.5s)`, passed on attempt 1 (the shard log has no `retry #` line). PR run 50219340003: job 154882808702, line 1148 (55.5 s).
- `[A5.26] SCR-06` occurs 0 times in the five shard logs of 50266603012 (jobs 155038122790, 155038122450, 155038122236, 155038122256, 155038122451). The SCR-05 sibling cases do print (`[A5.26] SCR-05 <width> px ...`, `[A5.27] SCR-05 triangle ...`), and their name columns track the stored width (level 1 at 89 / 93 / 97 / 105 px at 248 / 252 / 256 / 264 px; the level 5 row at 52 / 60 / 68 / 84 / 96 px at 248 / 256 / 264 / 280 / 292 px), so for SCR-05 the width is shown to be applied.
- **Where CI measured the Lead's tree at the stored width it did apply it.** `[E-7] SCR-06 at 1024 px: ... tree 300.0 px` (stored 300; the case waits for the handle) and `[DEF-227] SCR-06 with a mouse at 248 px: ... (client 198, scroll 202)` and at 256 px (client 206), where client = the tree width less 50. So the product does apply the stored width on SCR-06 when a case waits for it. This does not say what the name column is at 248 to 300 px: **no CI reading of the SCR-06 level 4 name column at a stored width exists** (the only SCR-06 name-column prints are the print-only case of `ec9fb15b`, run 50195800493, `[B name] SCR-06 ...` 56.0 px at 248 to 320 px, which has the same wait pattern: `columnReady`, then `readRows`, with the SCR-05 branch calling `waitForForm`).
- Consequence for F-2: the ux-expert's local series (name column 0.0 / 0.0 / 0.0 / 14.6 / 34.6 px at 248 / 256 / 264 / 280 / 300 px, 54.6 px at 320) is **neither confirmed nor refuted by CI**. If a fixed case that waits for the width reads 56 px at 248 px, F-2 is a local font-set effect; if it reads 0 px, F-2 is a product finding and DL-829 (5)'s premise ("the SCR-06 name column does not shrink") is wrong. That grading is for the ux-expert and master, not for this record.

## Suspected Area
`tests/e2e/estimate-tree-deep-rows.spec.ts:546-548`, between `goto` and `readRows`. A race, not a certainty: React may have hydrated before the read in some runs; the case does not say, and nothing in its output shows it. The same gap sits in the print-only case of `ec9fb15b` (removed at `cc89d87b`, replaced by #1146's four A5.26 cases).

## Fix & Verification  _(developer / qa-engineer)_

**To go into the coming F-2 fix PR** (one test-only change, with the product fix if F-2 proves real):
1. After `goto`, wait as `leadView.open` does (`[data-review-tree-reserve]` count 0, `columnReady`, `handleOf(page)` visible), or reuse a helper that does.
2. Assert the stored width is the one shown: `await expectWidth(page, value)` (the separator's `aria-valuenow` equals `#parts-tree-column`'s width, `tests/e2e/support/tree-width.ts:35-40`).
3. Assert the rows were found: the two named level 4 rows (`1.1.1.2`, `1.1.1.3`) are in the rows read (count above 0 and both present; `rowOf` throws if absent).
4. Print per row and width, in the SCR-05 cases' style: `[A5.26] SCR-06 <width> px <row>: column, lines, link height, "text boxes"`.
5. No change to the 56 +/-2, the 2 and 5 line limits or the sideways-scroll terms (the ruling's numbers). If the fixed case fails at 248 to 280 px it is the product finding above; it is not to be loosened.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on the coordinator's ruling 4; audit of every other stored-width test written | qa-engineer | 2026-12-19 | this record; `docs/07-qa/def-231-hydration-wait-audit.md` |
| Fixed (wait, width assertion, rows-found assertion, print) | developer | | the F-2 fix PR |
| Regression test added | developer | | the same case, fixed (the case is its own regression test) |
| Verified (the prints read at 248, 256, 264, 280, 292 and 320 px on the fix PR's CI; attempt 1 at [desktop]) | qa-engineer | | |

---
## Verification (19 Dec 2026; qa-engineer; read only)
#1156 (`8999a282`) replaced the vacuous baseline (`estimate-tree-deep-rows.spec.ts:533`) with six cases (`:570`, `:578`, `:590`, `:598`, `:610`, `:618`). At `9b230d3b` the file's header says each cell "waits for ... the tree column at the stored width" and "asserts that its rows were found", and each prints an `[F2]` line. All six passed on [desktop] on attempt 1 in CI 50437507785 (the [mobile] and [tablet] copies skip by `OWN_WIDTH`). Detail: `docs/07-qa/delta-N2-9b230d3b-qa.md`, section 2. Closure: Jira AQP-658 to Done and GitHub #1151 closed (recommended; QA made no Jira or GitHub change in this run).
