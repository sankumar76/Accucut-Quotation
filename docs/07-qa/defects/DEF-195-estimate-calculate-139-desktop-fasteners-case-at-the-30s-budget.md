# DEF-195: `estimate-calculate.spec.ts:139` [desktop] ("AC-1: Fasteners that is not 'None' needs its Qty and Cost, which the summary then names"): attempt 1 hit the 30 s test time-out (30.5 s) on the `master` push of `1e2b5adf`, and the retry passed at 29.8 s; second sighting after #1007's PR run; type Test (budget, DEF-184 class), Sev-3, P3

> **Logged 2026-12-08 by qa-engineer on master's DL-650 (2).** Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).
>
> **Lineage check (DL-650 (2) asked for it first): this is NOT DEF-062's case.** DEF-062 (closed) covered `estimate-calculate.spec.ts` `:143`, `:202` and `:238` at [tablet]. Its `:143` is "AC-2: Calculate answers exactly {status, message}, the page turns to 'Submitted' ..."; on `cbd917bf` that case is the one at `:155` ("... the page turns to 'Prepared' ..."; the rename is #620, AQP-398). The case at `:139` is an AC-1 case in the `describe` "AC-1: a blank input blocks, and the page says where" (`:88`), not DEF-062's "AC-2" `describe`, with a different body (it saves a Fasteners value, presses Calculate, and expects a 422 and the summary to name "Fasteners Qty" and "Fasteners Cost"). Neither title, line, `describe` nor width matches, so DEF-062 stays Closed and a new DEF is opened, as DL-650 (2) ruled for that case.

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.09 (AQP-317, Calculate): AC-1 (a blank input blocks, and the summary says where). **No AC is shown to fail:** the case passes on retry and at the other two widths |
| Severity | **Sev-3 Moderate** (master, DL-650 (2)). Fails closed (a 30 s time-out; no wrong value shown); passes on retry |
| Priority | **P2** (Jira High; raised from P3 by master's DL-655: a budget DEF projecting over 30 s at a draw of 0.9 or more is P2). Hardening-window item (CLAUDE.md section 9 (3)); next free lane |
| Type | **Test** (E2E, Playwright, `desktop` project; budget class, as DEF-184). Product not suspected: the case ends on a time-out at the budget, not on a wrong answer |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no budget, wait, retry, `slow()` or `src` change before it |
| Found by / date | CI, read by qa-engineer, 2026-12-08 (first sighting: #1007's PR run 47853732559, 7 Dec 2026, logged as ungraded in DEF-192's table of that job's other lines; second: the `master` push below) |
| Build / commit | `master` `1e2b5adf` (CI push run 47971562232, 0.3.294). The spec is unchanged by #1008 |
| Environment | GitHub-hosted runner, Stage 12 shard 3 of 4, project `desktop` (1366 px), `next dev`, 4 workers, test time-out 30 s, expect 15 s, one retry; invented data only |
| Jira / GitHub | [AQP-562](https://sankumar76.atlassian.net/browse/AQP-562) / [#1022](https://github.com/sankumar76/Accucut-Quotation/issues/1022), cross-linked. Jira Bug relates to AQP-317 and AQP-1; labels `ai-delivery`, `aiid-DEF-195`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`); GitHub labels `bug`, `sev-3`, `ai-delivery`, `final-review` |

## Steps to Reproduce
CI only (CLAUDE.md section 9 (5)). Stage 12 shard 3 of a `master` push, [desktop]: test 686 of the shard, 02:57:57Z, 24.8 minutes in, at a shard draw of 1.344 against `bb719000`.

## Expected Result
`:147` the press answers 422; `:148` and `:149` the summary alert names "Fasteners Qty" and "Fasteners Cost"; `:150` the estimate is still DRAFT with 0 calculations.

## Actual Result
| Run | [mobile] | [tablet] | [desktop] |
|---|---|---|---|
| `master` `1e2b5adf`, CI 47971562232, shard 3 | 13.1 s passed | 18.9 s passed | **attempt 1: 30.5 s, test time-out; retry: 29.8 s, passed** |
| #1007's PR run 47853732559, shard 3 | not recorded | not recorded | flaky: 30 s time-out waiting for "Fasteners Qty" in the summary alert (`:148`) |

At draw 1.344 the two desktop attempts took 21.8 s and 21.3 s at a draw of 1.0 (35.9 s and 35.1 s projected). The same case takes 13.1 s and 18.9 s raw at the other two widths: the extra 10 to 17 s on [desktop] is not explained by the draw alone.

## Cause step (route per DL-650 (2); no fix is proposed here)
1. **Phase stamps under DL-631 (b)**, spec-local `[AQP-nnn phases]` lines (the number is the PR's Jira key), splitting **set-up** (`openForm`, `makeComplete`) from **case** (the save of "S", the press, the two summary reads, the state read). No assertion, wait, time-out, retry, `slow()` or `src` change; no price, address or personal data printed. The lines stay until DEF-195 closes.
2. **Then the DL-637 (1) route:** a set-up cut, a hook pattern, or an assertion-keeping split, each unit at or under 25 s projected. Every assertion kept; no budget raise.
3. **Close rule (QA's proposal, as DEF-184's P1 to P3):** the stamps have run on two `master` pushes with this case under 25 s projected at [desktop] on attempt 1, or the PR that applies the route is on `master` and its first `master` push shows it. A third both-attempt failure on any run, or a failure at [mobile] or [tablet], comes to master the same day.

## Related
`estimate-calculate.spec.ts:291` stays on RISK-031's list as before (DL-650). DEF-192 lists the first sighting; DEF-062 (closed) is a different case in the same file. DEF-184 is the same class (a case at the budget, set-up and case phases not separated).

## The `master` push of `cbd917bf` (CI 47976224332): `:139` at three widths (8 Dec 2026 UTC; qa-engineer; test plan 0.3.297; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Passed attempt 1 at all three widths: **20.5 s [mobile] (shard 1, draw 0.784), 25.0 s [tablet] (shard 2, draw 1.329), 22.6 s [desktop] (shard 3, draw 1.000) raw; projected to 1.65: 43.1 / 31.0 / 37.3 s** (the [mobile] cell is a low-draw cell, neither way). No failure: not a third sighting. The case is at 68 to 83 % of its 30 s budget on attempt 1 at all three widths on this push (on `1e2b5adf`: 13.1 s [mobile], 18.9 s [tablet], 30.5 s failed [desktop]), so the reading supports the DEF as a budget item at every width, not only [desktop]. `:291` 9.0 / 13.1 / 9.8 s raw. The cause step (phase stamps, DL-631 (b)) is not yet on `master`; no lane has taken the DEF. Nothing else changes.

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
Passed attempt 1 at all three widths: `estimate-calculate.spec.ts:139` **19.9 s [mobile] (draw 1.000), 16.0 s [tablet] (0.871, low), 20.0 s [desktop] (1.108) raw; projected 32.8 / 30.3 (neither way) / 29.8 s.** No failure; not a third sighting. `:291` 9.5 / 7.0 / 10.7 s. The cause step (phase stamps) is not yet on `master`.

## Master DL-655 (8 Dec 2026 UTC; recorded by qa-engineer): raised to P2
A budget DEF whose case projects over 30 s at a draw of 0.9 or more is P2 (standing rule); this DEF meets it. Jira AQP-562 priority set to High and the summary updated. Route unchanged (DL-637 (1)).

## THIRD SIGHTING, on a `master` push: `d2dd5ca9` (CI 48061825627) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.300; CI job logs of run 48061825627 read with `gh`, saved as `qa11-s1..4`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`estimate-calculate.spec.ts:139` **[desktop]** (shard 3, job 147461591017, draw **1.250**, an ordinary draw; test 681, 13:03:15Z): **attempt 1 hit the 30 s test time-out (30.7 s)** with `page.waitForResponse: Test timeout of 30000ms exceeded` in the helper `press` (`estimate-calculate.spec.ts:83`, called from `:146`, the first Calculate press of the case); **the retry passed in 24.6 s** (test 686). Projected at 1.65 / 1.250: **40.5 s attempt 1 and 32.5 s retry**, both over 30 s at a draw above 0.9: **DL-655's P2 rule is met** (this DEF is P2, AQP-562 High). `[mobile]` 14.7 s and `[tablet]` 21.4 s raw passed attempt 1. This is the second `master` push in which the case hit its time-out (`1e2b5adf` was the first, both attempts near 30 s; the retry here is 24.6 s). **The cause step (phase stamps, DL-631 (b)) is not yet on `master`**; the signature (the response to the first Calculate press not arriving within the case's 30 s) is unchanged. This failure is a time-out-mode attempt-1 failure: the push is **not clean** for RISK-031.

## Master's DL-656: DEF-195 goes before DEF-199 in lane-def158's queue (8 Dec 2026 UTC; recorded by qa-engineer, test plan 0.3.301)
After #1034, lane-def158 takes DEF-195 first, then DEF-199 ("the DEF with failures on `master` comes first": DEF-195 has two `master` pushes at its time-out, DEF-199 none). **One PR, cause and route together** (DL-631 (b)'s precedent: the move measured with timing lines in the same PR): phase stamps tagged `[AQP-562 phases]` around the set-up, the Calculate press and its `waitForResponse`, and the reads; if the time is in the set-up, the case becomes a serial group of one with the set-up in its hook (DL-637 (1) terms, every assertion kept, each unit at or under 25 s projected); the full DL-656 text is in the decision log.

## The `master` push of `23301f3d` (CI 48067759681) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.303)
`estimate-calculate.spec.ts:139` passed attempt 1 at all three widths: **13.9 s [mobile] (draw 0.829, low), 24.8 s [tablet] (1.284), 21.1 s [desktop] (1.071)** raw; projected 27.7 (low) / **31.9** / **32.5 s**. No time-out on this push (the `d2dd5ca9` push had one at [desktop]). The phase stamps are not yet on `master`; the cause step and route are with lane-def158 (DL-656).

## The `master` push of `bfa0a3fd` (CI 48074554732) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.304)
`estimate-calculate.spec.ts:139` passed attempt 1 at all three widths: **16.1 s [mobile] (draw 0.672, low), 19.7 s [tablet] (1.300), 25.6 s [desktop] (1.277)** raw; projected 39.5 (low draw) / 25.0 / **33.1 s**. No time-out. The phase stamps are not yet on `master`.

## The `master` push of `11173c74` (CI 48084570631) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.305)
`estimate-calculate.spec.ts:139` passed attempt 1 at all three widths: **11.9 s [mobile] (draw 0.640, low), 21.6 s [tablet] (1.358), 21.3 s [desktop] (0.925)** raw; projected 30.7 (low) / 26.2 / **38.0 s** (the desktop shard's draw 0.925 is at or above 0.9). No time-out. lane-def158 has started DEF-195 (master's relay); DL-659 (3) queue: DEF-195, DEF-194, DEF-199, DEF-202.

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
`estimate-calculate.spec.ts:139` passed attempt 1 at all three widths: 15.0 s [mobile] (27.6, low draw), 16.4 s [tablet] (26.3), **25.8 s [desktop] (40.0)**. No time-out. Over 30 s at a draw of 0.9 or more on desktop, so P2 holds (DL-655). #1040 (hook to `openCalculable`) is the route (DL-661); this reading is the before-value on `master`.

## Reading of the `master` push of `033b7f40` and a PR-run line in the same file (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; CI job logs read with `gh`, saved as `qa19-*`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Push (draws [tablet] 1.147, [desktop] 1.200; [mobile] 0.722, low): `estimate-calculate.spec.ts:139` passed attempt 1: 15.2 s [mobile] (34.7, low draw), 17.9 s [tablet] (25.7), **19.6 s [desktop] (27.0)**. No time-out. **PR run:** #1048's red-first run 48107680278, shard 3 [desktop], draw 1.266: `:185` ("AC-2, AC-6: a complete estimate is p[repared] ...") **failed attempt 1 at 30.2 s** (`expect(#calculate-button).toHaveText('Prepared')`, `:193`, ran out of the 30 s test time) and passed its retry at 30.2 s; about 23 min into the shard. `:185` is not DEF-195's case (`:139`) and no record names it; DEF-206's sweep projects it 27 s [tablet], 28 s [desktop], 43 s [mobile]. It matters for #1040's squash terms (DL-661: all 11 `estimate-calculate` cases attempt 1 at three widths): the line is in the same file and the same family (the calculate wait), and is **in master's hands**, not placed on this DEF.

## `estimate-calculate.spec.ts:139` [desktop] failed attempt 1 on #1048's run 48195336561 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.310; master DL-669 (3); CI job logs of #1048's run 48195336561 read with `gh`, saved under the scratchpad as `r20d/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**Placed here by master (DL-669 (3)); #1040 is the route, its terms unchanged.** Shard 3, job 147933520542, draw [desktop] 1.364, test 686, 00:48:39Z, **24.9 minutes after the shard's first completed test (master: 25.1)**. Attempt 1 hit the 30 s test time-out (**30.3 s**) inside `page.waitForResponse(isCalculate)` (`estimate-calculate.spec.ts:83`, called from `press` at `:146`) after `waitUntilHydrated` had returned; **the retry passed at 26.0 s**. Time-out mode. Not in #1048's files.

## FIRST DL-666 measuring push: `bfcb4089` (CI 48215440531) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.313; nothing run or re-run, DL-233)
`estimate-calculate:139` passed attempt 1 at three widths: **[desktop] 11.9 s (20.2 projected, draw 0.970)**, [tablet] 9.7 s (25.0, draw 0.639, low), [mobile] 17.6 s (40.8, draw 0.712, low; neither way). `:185` 12.0 s [desktop] (20.4), 10.5 s [tablet], 13.0 s [mobile]. The reading of record for #1040 (`:168`) comes with the second measuring push, `9016d8f9`.

## SECOND DL-666 measuring push `9016d8f9` (CI 48223743833; #1040's squash): THE READING OF RECORD for `estimate-calculate.spec.ts:168` (AC-1, Fasteners), its hook and its case (9 Dec 2026 UTC; qa-engineer; test plan 0.3.314; CI job logs of run 48223743833 read with `gh`, saved under the scratchpad as `r24/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**The case (`:168`, now a serial group of one case with its set-up in `beforeAll`) passed attempt 1 at all three widths, with no failure and no time-out.** Phase stamps (`[AQP-562 phases]`, from the log; Date.now() differences): **hook** (signed-out page, sign-in, the estimate and its part, the form open, the database made complete): **5.6 s [mobile], 4.3 s [tablet], 9.1 s [desktop]**. **Case:** [mobile] 3.2 s (saved 1.0 s after the case began, the press answered 1.8 s later, the summary read 0.3 s later); [tablet] 2.1 s (1.2 s, 0.7 s, 0.2 s); [desktop] 2.3 s (1.1 s, 0.8 s, 0.4 s). The list reporter shows the case at 3.3 / 2.1 / 2.3 s. **Draws:** [mobile] 0.667 (low), [tablet] 0.762 (low), [desktop] 1.021 (ordinary). **Hook plus case, projected (raw x 1.65 / draw):** [mobile] 21.7 s, [tablet] 13.9 s, **[desktop] 18.3 s**: **all three at or under 25 s, DEF-195's target.** The case that waited for the answer of its first Calculate press (`press`, the third failure) is now 2.3 s at [desktop] with the answer 0.8 s after the press. For comparison, on `bfcb4089` the old shape of this case took 11.9 s [desktop] (20.2 projected, draw 0.970) and 20 to 25 s raw on the earlier 4-worker pushes. **One push with the new shape, so QA proposes Fixed at the squash and Verified after one more `master` push with it passing attempt 1 at three widths** (master's term to set); the stamps stay until DEF-195 closes, then a one-file PR removes them.
