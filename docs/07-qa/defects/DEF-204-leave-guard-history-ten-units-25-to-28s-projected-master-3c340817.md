# DEF-204: `leave-guard-history.spec.ts`: ten tablet and desktop units project 25.3 to 27.9 s at draws of 0.9 or more on the `master` push of `3c340817` (none over 30 s), all passing attempt 1; type Test (budget, DEF-184 class), Sev-3, P3 (DL-660)

> **Logged 2026-12-08 by qa-engineer** under master's DL-660 (after DEF-191's close, a `leave-guard-history` unit over 25 s projected at a draw of 0.9 or more is a budget reading for QA to place; P2 if over 30 s). Read only: CI job logs read with `gh`; nothing run, no local browser; no kill by name (DL-629 (3)). **Master may regrade or close.**

| Field | Value |
|-------|-------|
| Story / AC | The leave guard's history cases (DEF-149 group, u3, PF-23a). **No AC is shown to fail:** every reading passed attempt 1. DEF-191's c1 case is not among them |
| Severity / Priority | **Sev-3 Moderate / P2** (Jira High; raised from P3 on 8 Dec 2026 by DL-662 (5)'s own rule, see "Reading of two PR runs"). Earlier: P3 (Jira Medium). A budget item; none over 30 s (P2 rule, DL-655, not met) |
| Type | **Test (budget, DEF-184 class).** No product signal |
| Status | **New / Open (2026-12-08).** Cause step first (phase stamps in the group's shared set-up); no time-out, `slow()`, retry, wait or assertion change |
| Jira / GitHub | [AQP-571](https://sankumar76.atlassian.net/browse/AQP-571) (Bug; labels `ai-delivery`, `aiid-DEF-204`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`) / [#1046](https://github.com/sankumar76/Accucut-Quotation/issues/1046), cross-linked; follows DEF-191 (AQP-557 Done, #996 closed) |

## Readings on `3c340817` (CI 48091490326; raw s, projected = raw x 1.65 / draw, `leave-guard-history` excluded from the draw)
| Width, draw | Unit (line after #1034) | Raw | Projected |
|---|---|---|---|
| [tablet] 1.150 | `:536` u3, row 1's read held | 17.6 | 25.3 |
| [tablet] 1.150 | `:1252` "Save draft and leave" (DEF-149 group) | 18.8 | 27.0 |
| [tablet] 1.150 | `:1256` "Keep editing" | 17.8 | 25.5 |
| [tablet] 1.150 | `:1397` PF-23a | 18.3 | 26.3 |
| [desktop] 1.095 | `:1231` Back, then "Save draft and leave" | 17.6 | 26.5 |
| [desktop] 1.095 | `:1244` "Leave without saving" | 18.1 | 27.3 |
| [desktop] 1.095 | `:1252` "Save draft and leave" | 17.7 | 26.7 |
| [desktop] 1.095 | `:1359` (vii), "Save draft and leave" variant | 18.1 | 27.3 |
| [desktop] 1.095 | `:1377` (ix), "Save draft and leave" variant | 18.2 | 27.4 |
| [desktop] 1.095 | `:1397` PF-23a | 18.5 | 27.9 |
All attempt 1. [Mobile] (draw 0.896) has many units over 25 s projected (up to 42.7 s for `:536`); under DL-623 that is low-draw and counts neither way. Same units on the push of `11173c74`: 11.5 to 20.5 s raw at the draws of that push, so the reading moves with the machine; this DEF is a **budget** item, not a trend.

## Cause step and route
Phase stamps (tagged with this DEF's Jira key) in the DEF-149 group's shared set-up and in u3 and PF-23a, spec-local, `tests/e2e/leave-guard-history.spec.ts` only; no assertion, wait, time-out, retry, `slow()` or `src` change. Then a set-up cut or a hook pattern, each unit at or under 25 s projected at three widths. **Owner:** after the P2 items queued (DL-659 (3)); hardening window. **P2 if any unit goes over 30 s at a draw of 0.9 or more** (DL-655).

## DL-662 (5): P3 confirmed; owner (8 Dec 2026 UTC; qa-engineer; test plan 0.3.307; master's DL-662, docs commit `88b9e049`)
Master confirms **P3** (DL-655), Sev-3, Test. **Owner: dev938, after DEF-193** (it knows the file from #938 and DEF-191). Mobile readings up to 42.7 s at draw 0.896 count neither way. **Any unit over 30 s at a draw of 0.9 or more makes it P2.** Correction to DL-660: its "at or under 14.8 s" at tablet and desktop was QA's figure for DEF-191's units (c1, c2, u2) only; the rest of the file (the DEF-149 group, u3 and PF-23a) read 11.5 to 20.5 s raw on `11173c74`. DEF-191's close rested on c1 alone (DL-651 (2)) and stands.

## Reading of two PR runs (#1045 and #1048); raised to P2; comes to master the same day (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; CI job logs read with `gh`, saved as `qa19-*`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**The PRs do not touch the file** (#1045, run 48100470204, head `362a1757`, `estimate-treatments.spec.ts` only; #1048, red-first run 48107680278, head `a9e3f6bd`, `pre-hydration-submit.spec.ts` only). **#1045's run, shard 1 [mobile], draw 1.091 (an ordinary draw), 33 min into the shard (16:51Z):** `:1231` ("Back, then Save draft and leave") **failed both attempts**: attempt 1 (30.2 s) ran out of time in `savedAnswer` (`page.waitForResponse` for the save's answer, `:35`, called at `:1238`); the retry (31.4 s) ran out of time in `typedInTheSecondRow` (`:116`): the "The change was not saved" alert not visible within the 15 s `expect`. `:1244` (32.4 s) and `:1252` (30.2 s) failed attempt 1 in `savedAnswer` (via `saveDraftAndLeave`, `:1055`) and passed their retries (28.0 s, 31.0 s); `:1256` passed attempt 1 at 28.1 s (42.5 s projected). **#1048's run, shard 1 [mobile], draw 1.129, 33 min in (17:09Z):** `:1397` failed attempt 1 (bare 30.3 s time-out, no call log) and passed its retry (29.4 s). In both runs the other mobile units of this file ran 25 to 32 s raw, while the rest of the shard sat at the shard's draw (a 5-minute bucket median of 1.0 to 1.26 for all other files; no late-shard slowdown elsewhere). All are **time-out mode**. **DL-662 (5)'s own rule is met** (units over 30 s at a draw of 0.9 or more): **DEF-204 is P2** (Jira AQP-571 High; GitHub #1046 commented). **Comes to master the same day**, as a both-attempt failure of a `leave-guard-history` case. The save's answer not arriving within 30 s is a wait on the app's save request: if a stamped run shows the request unanswered rather than the set-up long, it comes to master as possibly product. DEF-191's c1 is not among these lines (W-938 stands).

## Reading of the `master` push of `0a65d92b` (not a measuring push) and DL-666 (1), (2) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.309; CI job logs read with `gh`, saved under the scratchpad as `qa20-*` and `r20c/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`leave-guard-history` passed with no failure; `:1231` 21.2 s [tablet] (26.4 projected) / 25.1 s [desktop] (26.2); `:1252` 20.5 s [tablet] (25.5) / 21.7 s [desktop] (22.6); [mobile] at draw 0.647 counts neither way. **DL-666 (1), (2):** the delivery lead chose option (b): Stage 12 runs 3 tests at a time per job across 5 jobs instead of 4 (the section 9 (4) freeze is lifted for this one change only; no time-out, retry or assertion change; the 50-minute job limit stays); the CI-capacity PR merges right after #1048 after a focused reviewer-quality check. **The next two `master` pushes AFTER the CI-capacity PR squashes are the measuring pushes** (QA re-reads DEF-204, DEF-206 and DEF-207, and notes DEF-085, DEF-193, DEF-194 and DEF-198); to master the same day: a shard over 45 minutes, a both-attempts failure on a `master` push, or a fan-in that reports success while a shard did not. The push of `0a65d92b` is **not** one of them.
