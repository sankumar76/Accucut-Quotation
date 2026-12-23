# DEF-228: SCR-05 level-4 completeness icon sits past its row at a narrow tree with a mouse (248 to 255 px; up to 8 px) (Product, conformance; Sev-4, first update; split out of DEF-226)

> Written by qa-engineer on 2026-12-18 at verification, because the record was not created when the defect was split out of DEF-226 (master's DL-834 (2) (iii) and QA delta F-8). The facts of the defect are those in Jira AQP-655 and GitHub #1145. QA ran no browser, build or test: the readings are CI's.

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.02, the SCR-05 parts tree (AQP-302). **No AC fails.** The Engineer's tree; an NFR-002 area, clean (no cost, rate or figure involved). |
| Severity | **Sev-4 Minor** (split out of DEF-226 by DL-829 (3); cosmetic: the icon is drawn in full inside the panel's 24 px padding). |
| Priority | **P3 (Jira Low).** Placement was FIRST UPDATE; the delivery lead's decision of 18 Dec was "Fix before G8, separately" and DL-830 folded the fix into DEF-226's wrap-the-row PR. |
| Type | Product (conformance). Pre-existing by identical code (master's grading); #1144 did not introduce it. |
| Status | **VERIFIED and CLOSED at N-prime `cc89d87b`, 2026-12-18** (fix #1146 = `45ca1ecd`; Jira AQP-655 Done; GitHub #1145 was still open after the merge, because "Closes #1142 and #1145" closes only the first issue, and was closed by QA as completed). |
| Found by / date | CI run 50195800493 (the print-only "names and icon" case, PR #1144), read by master and qa-engineer, 2026-12-17 and 18 |
| Build / commit | master `ec9fb15b` (#1144) when found; fixed by #1146 `45ca1ecd`; verified at `cc89d87b` |
| Environment | GitHub-hosted runner, Playwright Chromium, `next dev`, project [desktop] (a mouse at 1024 px) |
| Jira / GitHub | [AQP-655](https://sankumar76.atlassian.net/browse/AQP-655) (Done; labels ai-delivery, aiid-DEF-228, agent-qa-engineer, conformance, final-review) / [#1145](https://github.com/sankumar76/Accucut-Quotation/issues/1145) (closed, completed; bug, sev-4, ai-delivery, final-review, conformance). Relates to AQP-650 (DEF-223), AQP-302 (STORY-05.02); split from AQP-653 (DEF-226). |

## Steps to Reproduce
Invented data only.
1. As the Engineer, open a draft estimate whose parts tree has four levels.
2. With a mouse at 1024 px, store a tree width of 248, 252 or 256 px and reload.
3. Read the right edge of the level-4 row's `svg[data-completeness]` against the row's `li`.

## Expected Result
The completeness icon ends inside its row's `li` at every tree width from 248 px.

## Actual Result
(CI run 50195800493.) At a 248 px tree the icon ends 8.0 px past the `li`; at 252 px, 4.0 px; at 256 px, 0.0 px. The icon sits inside the panel's 24 px padding, so it is drawn in full; its last 8 px fall outside the row link's click and focus box.

## Fix
DL-830 (the delivery lead's option 1 "Wrap the row", ruling A5.26, confirmed in DL-831): below the breakpoint the name and the status icon move together to a second line, and the icon has net width 0 (`padding-right: 26px` on the name, `margin-left: -26px` on the icon), so it is 0 px past the row at every width from 248 to 400 px. PR #1146, `45ca1ecd`. The test exception that #1144 carried (`iconExceptionHolds`, SCR-05, mouse, 248 to 255 px, at most 9 px) is removed.

## Verification (qa-engineer, 2026-12-18; read only)
- **Fix merged:** `45ca1ecd` is the one parent of N-prime `cc89d87b`.
- **The exception is gone:** `git diff ec9fb15b..cc89d87b -- tests/e2e/estimate-tree-width-touch.spec.ts` removes `iconExceptionHolds` from the import and from the `expectTreeIntact` call, and adds, for the Engineer's tree, `expect(scrolls.page).toBe(0)` and `expect(scrolls.body).toBe(0)` at 248 and 256 px.
- **CI 50266603012** (push, `master`, `cc89d87b`, attempt 1, 7 of 7 jobs `success`, E2E 2,990 passed, 0 failed, 0 flaky, no `retry #`): `estimate-tree-deep-rows.spec.ts:342` (SCR-05, mouse at 1024 px, tree 248 to 400 px: the icon 0 px past the row's `li` and inside the name's vertical span, every width, no exception), `:463` (the same with the triangle of a blocked Calculate) and `estimate-tree-width-touch.spec.ts:309` passed on [desktop], attempt 1.
- **Jira's verification term met:** mouse, 1024 px, tree 248 to 256 px: icon right edge at or inside the `li` right edge, and the test passes with the exception removed.
- **Not part of this record:** DEF-229 (AQP-656 / #1147), the level 5 row with a blocked Calculate at 248 to 255 px, is the known limit (DL-833).

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-655, GitHub #1145) | qa-engineer | 2026-12-17 | split from DEF-226 |
| Fixed | developer | 2026-12-18 | #1146, `45ca1ecd` |
| Regression test | developer | 2026-12-18 | `estimate-tree-deep-rows.spec.ts:342`, `:463`; exception removed in `estimate-tree-width-touch.spec.ts` |
| Verified | qa-engineer | 2026-12-18 | CI 50266603012 at `cc89d87b` |
