# DEF-203: `approve.spec.ts` cases `:288`, `:332`, `:457` and `:477` project over 25 s (up to 34.6 s) at ordinary draws on two `master` pushes (`d2dd5ca9`, `3c340817`), all passing attempt 1; type Test (budget, DEF-184 class), Sev-3, P2 (DL-655)

> **Logged 2026-12-08 by qa-engineer on its own reading, while closing DEF-192** (QA had followed only "locks the estimate" in this file until now; this is disclosed). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)). **Master may regrade or close.**

| Field | Value |
|-------|-------|
| Story / AC | The Approve and lock dialog (`approve.spec.ts`): AC-1 (the dialog), AC-8 (the dialog at this width), the 409 cases (an input changed, `TOTALS_OUT_OF_DATE`; the figures were calculated again, `CALCULATION_CHANGED`). **No AC is shown to fail:** every reading passed attempt 1. DEF-192's own case ("locks the estimate", `:399` after #1034) is outside this DEF |
| Severity | **Sev-3 Moderate.** Passes attempt 1; a budget item, not a failure |
| Priority | **P2** (Jira High): DL-655's standing rule, a budget DEF whose case projects over 30 s at a draw of 0.9 or more (34.6 s at 1.300 here) |
| Type | **Test (budget, DEF-184 class).** No product signal |
| Status | **New / Open (2026-12-08).** **Cause step first** (DL-631 (b), phase stamps); no time-out, `slow()`, retry, wait or assertion change |
| Jira / GitHub | [AQP-570](https://sankumar76.atlassian.net/browse/AQP-570) (Bug; labels `ai-delivery`, `aiid-DEF-203`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`) / [#1044](https://github.com/sankumar76/Accucut-Quotation/issues/1044), cross-linked; relates to AQP-1 and AQP-558 |

## Readings (raw s; projected = raw x 1.65 / the shard's draw, `leave-guard-history` excluded)
Line numbers are after #1034 (the old numbers on the `d2dd5ca9` push were `:287`, `:331`, `:436` and `:456`).
| Case | `d2dd5ca9` push, [tablet] draw 1.300 / [desktop] 1.250 | `3c340817` push, [tablet] draw 1.029 / [desktop] 1.065 |
|---|---|---|
| `:288` "AC-1: the dialog > opens from the enabled button ..." | 25.6 (32.5) / 24.7 (32.6) | 13.7 (22.0) / 18.9 (**29.3**) |
| `:332` "AC-8: the dialog at this width > is keyboard operable ..." | 27.3 (**34.6**) / 22.1 (29.2) | 20.4 (**32.7**) / 18.1 (28.0) |
| `:457` "the page changed ... > an input changed (409 TOTALS_OUT_OF_DATE) ..." | 20.3 (25.8) / 24.4 (**32.2**) | 15.9 (25.5) / 17.8 (27.6) |
| `:477` "... > the figures were calculated again (409 CALCULATION_CHANGED) ..." | 18.0 (22.8) / 24.5 (**32.3**) | 15.4 (24.7) / 19.5 (**30.2**) |
All passed attempt 1; no failed or flaky line in the file on either push. [Mobile] readings (draws 0.815 and 0.896) are low-draw and count neither way (for example `:332` 20.6 s raw on `3c340817`, 37.9 s projected). The raw times at ordinary draws run 13.7 to 27.3 s against the 30 s limit; of the 16 readings in the table, 13 project over 25 s and 7 over 30 s.

## Cause step and route (DL-637 (1), DL-631 (b))
Phase stamps (tagged with this DEF's Jira key) around each case's set-up (the estimate and the calculated total), the dialog's first use, the request and the reads, spec-local, in `tests/e2e/approve.spec.ts` only; no assertion, wait, time-out, retry, `slow()` or `src` change. Then a set-up cut, a hook pattern (a serial group of one, as #1034 did for "locks the estimate") or an assertion-keeping split, each unit at or under 25 s projected at three widths, measured in the PR. **Owner:** a lane after the P2 items already queued (DL-659 (3)); hardening window. **QA has not swept the other files with this projection** (only the files on the watch list have been read this way).

## DL-662 (4): P2 confirmed; owner and QA's sweep (8 Dec 2026 UTC; qa-engineer; test plan 0.3.307; master's DL-662, docs commit `88b9e049`)
Master confirms **P2** (7 of 16 readings over 30 s projected at ordinary draws; DL-655), Sev-3, Test (budget, DEF-184 class). **Owner: lane-def158 after DEF-202** (it knows the file from DEF-192). Route: phase stamps first, then a set-up cut or the hook pattern under DL-637 (1), each unit at or under 25 s projected. A test-only budget PR needs no section 9 (2) review unless it touches `src`. **DEF-192's mobile hook joins this PR if it projects over 25 s at a draw of 0.9 or more on a `master` push** (DL-662 (3)). **QA's sweep (records only, nothing run):** on QA's next `master` push read, QA projects every E2E unit once and places any unit over 25 s at a draw of 0.9 or more that no record holds, ahead of the final regression.

## Reading of the `master` push of `033b7f40` and the PR run of #1045 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; CI job logs read with `gh`, saved as `qa19-*`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
The four lines (`:288`, `:332`, `:457`, `:477`) passed attempt 1 at three widths. Readings over 25 s projected at draws of 0.9 or more ([desktop] shard 3 draw 1.200; [mobile] from #1045's run, draw 1.091; the [tablet] readings were all at or under 25 s): `:288` 24.4 s raw [desktop] = 33.5 s projected, 18.8 s [mobile] = 28.4; `:332` 18.7 s [mobile] = 28.3; `:457` 20.3 s [desktop] = 27.9, 24.4 s [mobile] = 36.9; `:477` 19.2 s [desktop] = 26.4, 25.4 s [mobile] = 38.4. The [mobile] readings are the first at an ordinary draw (earlier mobile readings were low-draw). No failure. The [mobile] hook of DEF-192 (`:399`) joins this PR on DL-662 (3)'s terms (see DEF-192).

---
## Batch 2: #1053's phase stamps are in the squash `8245ceae` (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.322)
#1053 ("DEF-203 cause step, phase stamps in the approve dialog cases") is one of the six PRs of #1072 (`MERGED` 07:57:42Z, `8245ceae`). It is a cause step: the DEF stays Open (budget, Sev-3). QA reads the stamps on `8245ceae`'s run (CI 48256466494) when master sends it. On `33983d23`'s run (before the squash) the approve cases passed with no line near 25 s raw.
