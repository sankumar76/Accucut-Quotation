# DEF-167: Enter in the last field of the Lead's and Admin's input block does not move focus to Recalculate (DEF-131 check ED-6): the shared Enter handler looks for `#calculate-button`, the review's button is `#review-calculate` (Jira AQP-533, GitHub #917)

| Field | Value |
|-------|-------|
| Story / AC | DEF-131 Row E, check **ED-6** ("Enter order, the last field to Recalculate without pressing it"; UX ruling `lead-admin-edit-inputs-2026-11-27.md`). Origin of the Enter rule: STORY-05.09 AC-9 (the Engineer's Calculate) |
| Severity | **Sev-3 Moderate** (QA's grade). A keyboard convenience: every control is still reachable by Tab, Enter never submits, nothing is lost, no cost (NFR-002), data or security effect. Not Sev-2: no AC fails in a way that blocks work |
| Priority | P3. Hardening window, before G8 if it is small (it is) |
| Type | **Product** (conformance to ED-6) |
| Status | **VERIFIED and CLOSED, 2026-12-04 (qa-engineer, on master's DL-539 (6) V): ED-6 (`estimate-review.spec.ts:389`) passed on attempt 1 at 360, 768 and 1366 px on the first green `master` push after #922's squash `53469005` (CI run 47269672801, run attempt 1; 184 ms desktop, 157 ms tablet, 236 ms mobile: a sub-case of a serial block that shares its page, so the set-up time sits in the block).** Jira AQP-533 Done (comment 13917); GitHub #917 closed by the squash ("Fixes"). Earlier: New (filed 2026-12-03; QA read the code only, nothing was run) |
| Jira / GitHub | [AQP-533](https://sankumar76.atlassian.net/browse/AQP-533) / [#917](https://github.com/sankumar76/Accucut-Quotation/issues/917). Labels: Jira `ai-delivery`, `aiid-DEF-167`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-3`, `final-review`, `product`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Part of DEF-131 (AQP-488); relates to AQP-1 |
| Found by / date | qa-engineer, 2026-12-03, while mapping the seven unmapped Row E checks |
| Build / commit | `master` `e2483eb6` |
| Environment | Code reading in the read-only `final-review` worktree; any browser, any width |

## Steps to Reproduce
1. Read `src/components/features/estimate-workspace/part-fields.tsx`, `moveOnEnter` (about lines 116 to 126): on the last field, `if (!focusCalculate()) title?.focus();`.
2. Read `src/components/features/estimate-workspace/calculate-button.ts`: `focusCalculate` finds `document.getElementById('calculate-button')`.
3. Read `src/components/features/estimate-review/review-actions.tsx` (line 253) and `review-ids.ts`: the Lead's Recalculate button has id `review-calculate`.
4. By hand, to confirm: sign in as the Lead, open a Prepared estimate with an editable block, click into the last typed field of a part, press Enter.

## Expected Result
Focus moves to Recalculate and the button is not pressed (ED-6).

## Actual Result
(By reading.) `focusCalculate()` answers false because there is no `#calculate-button` on the review page, so focus goes to the form title (or stays in the box). Recalculate is not reached. Nothing is submitted or lost. The Engineer's own page is correct.

## Evidence
The three file lines above. A search of `tests/` for an Enter press on the last field of the review page finds none (`estimate-review.spec.ts` and `estimate-review-tree.spec.ts` press Enter only in the tree's menu and the keyboard move).

## Suspected Area
`calculate-button.ts` (`focusCalculate`): try `#review-calculate` as well, or take the id as an argument from the caller. One E2E case on the Lead's page at three widths, named `ED-6`.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | 2026-12-04 | PR #922, squash `53469005`: `focusCalculate(id = CALCULATE_BUTTON_ID)`; `PartReview.calculateId`; both review builders pass `REVIEW_CALCULATE_ID` |
| Regression test added (case named ED-6, three widths) | developer | 2026-12-04 | `estimate-review.spec.ts:389`; unit `focus-calculate.test.ts` |
| Verified (QA reads the first green `master` push) | qa-engineer | 2026-12-04 | CI run 47269672801 (`53469005`, attempt 1, success): ED-6 passed on attempt 1 at three widths; E2E 2,713 passed, 0 flaky, 0 failed; Row E and the Engineer's focus cases unchanged (test plan 0.3.219; summary 6.5) |
