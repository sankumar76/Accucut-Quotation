# DEF-232: SCR-06 failed-Recalculate message: `CALCULATE_FAILED` (`review-texts.ts:80`) still says the withdrawn "We could not calculate this estimate. Nothing was changed. Try again." and not the ux-spec 0.30 sentence (Product, build versus spec text; Sev-3, P3, fixed in fix PR 1)

> Logged 2026-12-18 by qa-engineer on master's DL-844 (6) (the coordinator's ruling as relayed: "D-2 is a build-versus-spec text defect, fixed in PR 1") and the ux-expert's ruling A2.12 item 2 and deviation D-2. Read only: the rulings, the spec and the decision log; the code line is as the rulings quote it at `cc89d87b`. **Nothing was built, run or re-run; no browser of any kind.**

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.04 (AQP-321), AC-10 and the AQP-321 review finding SQR-01 (the failure words, ruled in ux-spec 0.30). Spec: `docs/03-ux/ux-spec.md` line 1705 (SCR-06 Error row), lines 1726 to 1731 ("SCR-06 Recalculate failed: final words"), change log line 2823; section 6.0 ("a failed write never says Nothing was changed"). |
| Severity | **Sev-3 Moderate** (DL-844 (6)). The message misinforms about the state of the data: it is more than a wording slip. Not Sev-2: no data is lost, a second press changes no input, and a reload shows the truth. |
| Priority | **P3** (Jira Medium) |
| Type | **Product, build versus spec text.** The mock-up has the 0.30 words; the build is the deviation. Not a test defect and not an environment issue. |
| Status | **VERIFIED (CI), 19 Dec 2026: fixed by #1157 (`9b230d3b`); the message tests pass on attempt 1 in the regression of record (CI 50437507785) and the ux-expert measured the exact sentence at N-double-prime. Closes with the Jira transition (AQP-659) and #1152.** Earlier: **New, 2026-12-18.| Status | **New, 2026-12-18. To be fixed in fix PR 1** (branch `fix/AQP-656-tree-wrap-touch-recalc-error`, developer, test-first), in the same PR as ruling A2.10's message row (A2.12 item 2). No PR was found for that branch when this was filed. |
| Found by / date | ux-expert, N-prime re-check, ruling A2.12 item 2 and deviation D-2 (2026-12-19 in the ruling's heading; the ux-expert's N-prime report C1 item 2 had listed the two strings without calling it a defect). Graded by master, DL-844 (6), 2026-12-18. Filed by qa-engineer 2026-12-18. |
| Build / commit | `cc89d87b897cfa78baed8f049d9aa19ebb89f38d` (N-prime, `master`). |
| Environment | Not reproduced by QA. The ux-expert's N-prime reading: local production build, the Lead, SCR-06, a forced 500 on Recalculate, five looks (1366, 1024, 768 with a mouse; 360, 320 with touch). |
| Jira / GitHub | [AQP-659](https://sankumar76.atlassian.net/browse/AQP-659) (Bug, priority Medium; labels ai-delivery, aiid-DEF-232, agent-qa-engineer, bug, sev-3, final-review) / [#1152](https://github.com/sankumar76/Accucut-Quotation/issues/1152) (bug, sev-3, ai-delivery, final-review). Searched first: JQL on `aiid-DEF-232` and `aiid-DEF-233` and on the summary words (nothing for these); GitHub search for DEF-232, DEF-233 and CALCULATE_FAILED (only the older follow-up #447, which is the words' origin). |
| Related | #447 (follow-up: Recalculate failure line, ux-spec 0.30); AQP-321; AQP-656 (DEF-229, same fix PR); DL-844 (6); A2.10, A2.12; the deviation list D-1 (mock-up, not a build defect) in `docs/03-ux/rulings/nprime-recheck-2026-12-18.md`. |

## Steps to Reproduce (by reading; no local reproduction was attempted)
1. Read `src/components/features/estimate-review/review-texts.ts:80` at `cc89d87b` (`CALCULATE_FAILED`).
2. Read `docs/03-ux/ux-spec.md` line 1705 and lines 1726 to 1731.
3. To see it on screen (not done by QA): sign in as the Lead, open a Prepared estimate whose figures are cleared (or any state with Recalculate), force the calculate route to answer 500, press Recalculate, and read the `role="alert"` message. The ux-expert's N-prime reading saw the build's words.

## Expected Result
The message is the ux-spec 0.30 sentence, one string of two sentences:
`We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to.`

## Actual Result
`We could not calculate this estimate. Nothing was changed. Try again.` (70 characters.) Spec 0.30 withdrew exactly this sentence.

## Why Sev-3
The press is a write. The screen shows this line in four cases and cannot tell them apart: (a) the server failed before it saved anything; (b) the answer was lost on the network after the server saved; (c) the server saved and the read of the figures that follows failed; (d) the server saved, a save by someone else landed before the read, and the route answered 200 with figures that are not current, which the client treats as a failure. In (b), (c) and (d) a new calculation exists and a Draft may already be Submitted, so "Nothing was changed" can be false. The spec's section 6.0 forbids it. It is not Sev-2 (DL-844 (6)): no data is lost, a second press changes no input, and a reload shows the truth.

## Evidence
- `review-texts.ts:80` at `cc89d87b` (as quoted by A2.12 item 2 and DL-844 (6); master read the file).
- `ux-spec.md` line 1705, lines 1726 to 1731, line 2823.
- Ruling A2.12 (`docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`) item 2; deviation D-2 (`docs/03-ux/rulings/nprime-recheck-2026-12-18.md`); DL-844 (6) (`docs/00-governance/decision-log.md`).
- The ux-expert's N-prime reading, Error state, forced 500: the alert says the build's words (`nprime-recheck-2026-12-18.md`, the Recalculate error row).

## Suspected Area
`src/components/features/estimate-review/review-texts.ts:80`. The string reaches the button as a prop from the server component (`recalculate-button.tsx`; DL-844), so the change adds no client JavaScript.

## Fix & Verification  _(developer / qa-engineer)_
**Fix PR 1** (DL-844 (6); A2.12 item 2): change `CALCULATE_FAILED` to the spec sentence. `RECALCULATE_UNSAVED_TITLE` is unchanged. Stage 11b proves it: `/estimates/[code]` at most 197,000 B (0 B of JS expected; RISK-060).

Tests (ux-spec line 1731, one assertion per row; also TL-22 and TL-23 of A2.10 as master's C7 and C8 amend them):
1. A press that gets a 500: the alert holds exactly the final sentence.
2. The answer is lost (a network error): the same.
3. A 200 with figures that are not current (case d): the same, and the outcome is not "Nothing was changed".
4. In all three the text contains neither "Nothing was changed" nor "reference".

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on DL-844 (6) | qa-engineer | 2026-12-18 | AQP-659 / #1152 |
| Fixed (string changed) | developer | | fix PR 1, `fix/AQP-656-tree-wrap-touch-recalc-error` |
| Regression tests added (the four of line 1731) | developer | | the same PR |
| Verified (CI of the fix PR: the three failure cases show the one sentence; then at N-double-prime on the merged head) | qa-engineer | | |

## Issues for other roles
- **developer:** the sentence is the spec's, unchanged (coordinator: "use the spec's sentence unchanged"); no shortening is ruled. The 320 px bar of 331 px (at most 333) is accepted by DL-844 (7).
- **ux-expert:** the mock-up frame (D-1) is corrected in the post-G8 docs PR #1127; nothing to change in the spec.

---
## Verification (19 Dec 2026; qa-engineer; read only)
`CALCULATE_FAILED` is now "We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to." (`review-texts.ts:81` at `9b230d3b`). Tests that passed on attempt 1 in CI 50437507785: `estimate-review-recalc-error.spec.ts:720` x 3 (mouse: never, cleared, unlocked) and `:730` x 3 (finger), which assert the sentence and that it holds no "Nothing was changed" and no "reference"; `estimate-review-recalc-error-production.spec.ts:29`; `tests/unit/calculate-failed-text.test.ts` (2 tests). The ux-expert's measured re-check (`docs/03-ux/rulings/n2-recheck-2026-12-19.md`, section 5) read the exact sentence in all 20 forced-500 and lost-answer cells, with no link and no button; case (d), a 200 with figures that are not current, was not forced. Detail: `docs/07-qa/delta-N2-9b230d3b-qa.md`, section 2.
