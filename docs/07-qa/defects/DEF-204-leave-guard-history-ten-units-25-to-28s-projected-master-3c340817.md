# DEF-204: `leave-guard-history.spec.ts`: ten tablet and desktop units project 25.3 to 27.9 s at draws of 0.9 or more on the `master` push of `3c340817` (none over 30 s), all passing attempt 1; type Test (budget, DEF-184 class), Sev-3, P3 (DL-660)

> **Logged 2026-12-08 by qa-engineer** under master's DL-660 (after DEF-191's close, a `leave-guard-history` unit over 25 s projected at a draw of 0.9 or more is a budget reading for QA to place; P2 if over 30 s). Read only: CI job logs read with `gh`; nothing run, no local browser; no kill by name (DL-629 (3)). **Master may regrade or close.**

| Field | Value |
|-------|-------|
| Story / AC | The leave guard's history cases (DEF-149 group, u3, PF-23a). **No AC is shown to fail:** every reading passed attempt 1. DEF-191's c1 case is not among them |
| Severity / Priority | **Sev-3 Moderate / P3** (Jira Medium). A budget item; none over 30 s (P2 rule, DL-655, not met) |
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
