# DEF-201: `estimate-review.spec.ts:645` [mobile] (DEF-079's regression case, "'View cost details' is a 44 px control on a touch layout"): both edge-tap checks ("a tap at the top edge lands on the link", "... at the bottom edge ...") false on attempt 1, twice (#1019's PR run 47973773131 and #1015's PR run 48055703205), the retry passing each time; type Test, product NOT excluded, Sev-3, P3; DEF-079 NOT reopened

> **Logged 2026-12-08 by qa-engineer on master's DL-654** (DL-652 (3)'s trigger fires: a second attempt-1 failure on any run). The error text is **"both edge-tap checks false"** in both sightings (the one signature DL-654 names for opening this DEF; no other signature appears). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | NFR-017 (the 44 px touch target); DEF-079 (AQP-422, closed; fixed by #698, verified on its run of record and on `master` push CI 45391629607) |
| Severity | **Sev-3 Moderate** (master, DL-654). Passes on retry; a closed product fix is not reopened on two first-attempt misses that pass on retry |
| Priority | **P3** (Jira Medium). Hardening-window item |
| Type | **Test, product NOT excluded.** Two first-attempt edge-tap misses that pass on retry fit a layout still moving at the moment of the tap as well as a hit area that is too small. The step line exists to tell those apart |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no assertion, wait, time-out, retry, `slow()` or `src` change before it |
| Jira / GitHub | [AQP-568](https://sankumar76.atlassian.net/browse/AQP-568) / [#1035](https://github.com/sankumar76/Accucut-Quotation/issues/1035), cross-linked (relates to AQP-422 (DEF-079) and AQP-1; labels `ai-delivery`, `aiid-DEF-201`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`) |

## Sightings (both on PR runs; both pass on the `master` pushes)
| Run | Place | Draw | Attempt 1 | Retry |
|---|---|---|---|---|
| #1019's PR run 47973773131 (head `4c48fcd1`, all jobs `success`) | [mobile], shard 1, test 416, 03:00:48Z, about 11 minutes in | 0.634 | **7.8 s**, failed | test 421, 10.1 s, passed |
| #1015's PR run 48055703205 (head `8291a30f`; squashed as `d2dd5ca9`; all jobs `success`) | [mobile], shard 1, test 416, 12:16:18Z, about 12 minutes in (first test 12:04:20Z) | 0.683 | **8.7 s**, failed | test 421, 13.2 s, passed (12:16:33Z) |

**The same failure both times (read from the logs):** `Error: "View cost details" at 360 px (touch layout): a tap at the top edge lands on the link`, `expect(received).toBe(expected)`, Expected `true`, Received `false`, at `support/touch-link.ts:62` (called from `estimate-review.spec.ts:648`); and the same for "... at the bottom edge ..." at `:63`. The height assertion at `:61` ("at least 44 px high") did not fail. The two shard-1 draws are low (0.634 and 0.683: a faster runner than the baseline), and the failing attempt is test 416 of the shard both times, retry 421. #1015 changes `approve.spec.ts` and #1019 neither this case nor the link. **On the `master` pushes of `cbd917bf` and `c27f61f4` the case passed attempt 1 at all three widths** (12.3 / 13.5 / 7.6 s and 12.2 / 7.5 / 11.3 s [mobile] / [tablet] / [desktop]).

## Cause step (master's DL-654, exactly, as DL-652 (3) amended it)
Spec-local, **`tests/e2e/estimate-review.spec.ts` only**: **at each edge-tap check, one line prints the link's bounding box at the moment of the check and the element found by `elementFromPoint` at each of the two edge points (tag, role and accessible name only).** No assertion, wait, time-out, retry, `slow()` or `src` change. The lines stay until this DEF closes. The PR squashes on fully green CI under DL-641, with every `estimate-review` case passing attempt 1 at three widths, and needs no word from master. `estimate-review.spec.ts` is a W-938 file, so its watch applies on the PR and on `master`. **Owner: the first free developer lane** (dev938 per the relay; the PR number is to follow), within the three-agent limit; lane-def158 keeps DEF-192's hook fix.

## Reading, to master the same day (master's DL-654 (a), (b), (c), exactly)
- **(a) Product:** the box is under 44 px on either axis, or the element at an edge point is another control while the box is settled. Then **DEF-079 reopens as Sev-3 Product**, the fix goes in `src` with a test that fails first, and **this DEF folds into it.**
- **(b) Test:** the box moved between the read and the tap (a layout shift). Then **this DEF stays Test**, and its route (a wait for the layout to settle that keeps the assertion) **needs master's word.**
- **(c) Not reproduced on two `master` pushes with the lines:** **it closes as not reproduced, and the lines come out by a one-file PR.**

## Step-line PR (8 Dec 2026 UTC; recorded by qa-engineer on master's DL-655)
The cause-step PR is **#1036** (dev938, head `32b68fc0`, `tests/e2e/estimate-review.spec.ts` only). Master's orchestrator diff check: both edge-tap checks are kept, only print lines are added, the wrapper changes no assertion. It squashes under DL-654's terms with no word from master. **`estimate-review.spec.ts:645` passed attempt 1 at all three widths on the `master` push of `d2dd5ca9`** (10.8 / 10.7 / 12.2 s raw [mobile] / [tablet] / [desktop]); the step lines are not on `master` yet, so this does not count toward outcome (c) (two `master` pushes WITH the lines). The case has now passed on three `master` pushes in a row (`cbd917bf`, `c27f61f4`, `d2dd5ca9`) and failed twice on PR runs.

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
`estimate-review.spec.ts:645` passed attempt 1 at three widths (12.1 / 9.8 / 8.2 s raw). This push is **before** #1036's squash (`033b7f40`, parent `3c340817`), so it does not count for DL-654 (c); the count starts with the next `master` push.

## Reading of the `master` push of `033b7f40`: the first with the step lines (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; CI job logs read with `gh`, saved as `qa19-*`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
The case (now `estimate-review.spec.ts:717`, "DEF-079: View cost details is a 44 px control on a touch layout") **passed attempt 1 at three widths** (9.6 s [mobile, draw 0.722], 9.8 s [tablet], 8.0 s [desktop]) with the `[AQP-422 edge-tap]` lines present (1 line [mobile], 1 [tablet], 2 [desktop]); a second desktop case in the same group (`:732`) passed at 4.0 s. **DL-654 (c) counts `master` pushes from here: this push is 1 of 2 without a reproduction.** (The line was `:645` before #1036's step lines moved it.)
