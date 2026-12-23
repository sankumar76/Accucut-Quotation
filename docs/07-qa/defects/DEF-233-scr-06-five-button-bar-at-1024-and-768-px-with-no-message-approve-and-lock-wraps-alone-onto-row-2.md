# DEF-233: SCR-06 review action bar, five-button states (cleared, rates changed), 1024 and 768 px with a mouse and no message: Approve and lock wraps alone onto row 2 (Product, cosmetic, pre-existing; Sev-4, P4, first update; modelled, not measured)

> Logged 2026-12-18 by qa-engineer on master's DL-844 (3) (the coordinator's ruling (2) as relayed: grade the pre-existing bar as its own finding, Sev-4 for the first update). Read only: the rulings and the decision log. **Nothing was built, run or measured; no browser of any kind.** Master's terms: "QA files it after the N-double-prime reading measures the membership; if the membership differs, the entry is withdrawn." QA has filed it now on the instruction of the orchestrator; **the membership is still the model's, so the withdrawal condition below is live.**

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.02 (AQP-319, the estimate review) and STORY-06.04 (AQP-321, Recalculate): the SCR-06 review action bar. Ruling A2.10 (the message row), A2.10.4 ("Approve is never alone on a row": what the ruling gives and the one reading it does not) and TL-16 ("the five-button state is two") in `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`. No AC is shown to fail. |
| Severity | **Sev-4 Minor** (DL-844 (3): no term or function is lost, so cosmetic, not Sev-3). |
| Priority | **P4** (Jira Low). Placement: **first update**; it joins decision 5 of `docs/00-governance/g8-readiness-decisions.md`. It does not hold fix PR 1 or G8. |
| Type | **Product, cosmetic; pre-existing.** The wrap is the one TL-16 rules. It is not caused by A2.10 and A2.10 does not change it. |
| Status | **New, 2026-12-18. Conditional: withdrawn if N-double-prime measures a different split** (master, DL-844 (3)). |
| Found by / date | ux-expert, ruling A2.10.4 (by the button widths of A2.6; "N-prime measured the two rows, not the membership"); graded by master, DL-844 (3), 2026-12-18; filed by qa-engineer 2026-12-18. |
| Build / commit | `cc89d87b897cfa78baed8f049d9aa19ebb89f38d` (N-prime, `master`): the bar is `review-actions.tsx` (the "way on last" order is stated at line 240). |
| Environment | Not reproduced by QA. The ux-expert's N-prime readings: local production build, the Lead, SCR-06, a mouse at 1024 x 768 and 768 x 1024. |
| Jira / GitHub | [AQP-660](https://sankumar76.atlassian.net/browse/AQP-660) (Bug, priority Low; labels ai-delivery, aiid-DEF-233, agent-qa-engineer, bug, sev-4, final-review, known-limit) / [#1153](https://github.com/sankumar76/Accucut-Quotation/issues/1153) (bug, sev-4, ai-delivery, final-review). Searched first: JQL on `aiid-DEF-233` and the summary words (nothing); GitHub search for DEF-233 (nothing). |
| Related | DEF-232 (the message, same bar); A2.10, A2.10.4; TL-16; DL-839 (1), DL-844 (3). |

## Steps to Reproduce (by reading; no local reproduction was attempted)
Invented data only.
1. Take a Prepared estimate through Calculate, then change an input (the state is **cleared**), or change a material rate (the state is **rates changed**). Each has five buttons: Ignore RFQ, Download, Recalculate, Send back to Engineer, and Approve and lock.
2. Sign in as the Lead, with a mouse (`pointer: fine`), window 1024 x 768, then 768 x 1024. Make sure no message is in the bar (no failed Recalculate).
3. Read the bar's height and the row each button is on (the tops of the five buttons).

## Expected Result
Whatever TL-16 rules: whole button rows, never three at 1024 and 1366 px; the five-button state is two rows. The ruling does not say which buttons are in which row.

## Actual Result (modelled)
Ignore RFQ (112), Download (135), Recalculate (131) and Send back to Engineer (185) take 563 + 36 = **599 of 680 px** (A2.6's button widths and the bar's gaps). Approve and lock (150 + 12) does not fit, so it wraps **alone onto row 2**. N-prime's measured part: the bar is 125 px (two rows, `13 + 56 x 2`) at 1024 and 768 in the cleared state (`nprime-recheck-2026-12-18.md`, state table). N-prime did not read which buttons are in each row.

## Why Sev-4
Approve keeps its place: last and right-most (the design's "the way on last", `review-actions.tsx:240`). It stays visible, enabled, 44 px high and in the same Tab order. The wrap is the one TL-16 rules. The coordinator accepted it as pre-existing. No term or function is lost (DL-844 (3)).

## Withdrawal condition (master, DL-844 (3))
The N-double-prime reading must measure the membership of the two rows at 1024 and 768 px in the cleared and rates-changed states, with no message. If the split is not "four buttons on row 1, Approve alone on row 2", this entry is **withdrawn** (closed as not a defect, with the measured split written in the record). If it is, the entry stands as filed and the status becomes "confirmed, first update".

## Evidence
- A2.10.4 (`docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`): the arithmetic (112 + 135 + 131 + 185 = 563, plus 36, is 599 of 680; Approve 150 does not fit) and the words "modelled; N-prime measured the two rows, not the membership".
- TL-16 (same file): "At 1024 px the Prepared estimate is one row (582 + 36 = 618 of 680 px) and the five-button state is two."
- N-prime state table: Cleared (five buttons) 69 at 1366, 125 at 1024 and 768, 237 at 360 and 320 (`nprime-recheck-2026-12-18.md`).
- DL-844 (3), (2) and alternatives (b) (`docs/00-governance/decision-log.md`).

## Suspected Area
`src/components/features/estimate-review/review-actions.tsx` (the bar, the button order at line 240) and `src/app/globals.css` (`.review-action-bar`). A bar layout in which the way on stays beside its neighbours is a design change the delivery lead can see; it is not made for G8.

## Fix & Verification  _(developer / qa-engineer)_
For the first update. Not required for G8.
- Route (not designed): a layout in which Approve is not alone on a row at 1024 and 768 px in the five-button states (for example a shorter button set, or a different row order). Both change what the delivery lead sees.
- Test values when it is made: at 1024 and 768 px, five-button states, no message: the buttons' tops give the membership of each row; Approve is not the only button on its row; the bar is whole rows (`13 + 56 x rows`), never three at 1024 and 1366 px; Approve stays last in Tab order and DOM order.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (modelled); conditional on N-double-prime's measured split | qa-engineer | 2026-12-18 | AQP-660 / #1153 |
| N-double-prime reading: membership of the two rows measured; entry stands or is withdrawn | ux-expert; qa-engineer records | | |
| Fixed (first update) | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |

## Issues for other roles
- **ux-expert:** the N-double-prime reading owes the row membership at 1024 and 768 px for the cleared and rates-changed states (and the A2.10 states with the message).
- **master:** this entry is in decision 5 (DL-844 (3), DL-845 (5)); if it is withdrawn, decision 5 loses it.
