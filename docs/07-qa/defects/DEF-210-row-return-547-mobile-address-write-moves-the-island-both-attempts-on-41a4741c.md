# DEF-210: `estimate-review-row-return.spec.ts:547` [mobile] (QLT-811-02: an address written for row 1.1 moves nothing) failed both attempts on `master` push `41a4741c`: the island showed row 1.1 where row 1 was expected (assertion mode); provisional Sev-3, P2, type undetermined, product NOT excluded

> **Logged 2026-12-10 UTC (the push ran 00:20 to 00:43Z) by qa-engineer** on master's relay (same day). Read only: the CI job logs of run 48438649621 and the comparison runs read with `gh`, streamed, none saved; nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only. Master grades.**

| Field | Value |
|-------|-------|
| Story / AC | AQP-488 / #811 (DEF-131 stage 2T), the Lead's island with the leave guard; `tests/e2e/estimate-review-row-return.spec.ts` "The island follows the address and the leave guard still asks > QLT-811-02: with nothing typed, Back and Forward move the island: an address written for row 1.1 moves nothing (it is no choice of the person), then Back shows row 1, then Forward shows row 1.1" (`:547`). **No AC is shown to fail by this record alone**; the case states the intended behaviour |
| Severity | **Sev-3 Moderate, provisional.** Both attempts failed on a `master` push (DL-655's line). Not Sev-2 by the evidence: no text was lost and nothing was saved to a wrong row in the log; but the row the Lead was on changed under them with no choice of theirs, which is DL-617 and DL-619 ground if it is the product, so master grades |
| Priority | **P2** (Jira High): a both-attempts failure on a `master` push; it is not a clean push (DL-660) |
| Type | **Undetermined; product NOT excluded.** Cause not determined. Two readings: (1) a race in the island's address handling (the listener that tells a person's choice from an address nobody asked for is not yet armed, or a late refresh lands) which a Lead could meet; (2) a test synchronisation gap on a very loaded shard (draw 0.479) |
| Status | **New / Open (2026-12-10).** Cause step owed (below). It passed on all 17 other readings (15 earlier, 2 on this push) |
| Found by / run | CI, master push `41a4741c` (#1080's squash, parent `0a3266f2`), run 48438649621, shard 1 of 5 [mobile] (job 148784126255), attempt 1 at 00:30:00Z and the retry at 00:30:21Z |
| Jira / GitHub | [AQP-578](https://sankumar76.atlassian.net/browse/AQP-578) (Bug; labels `ai-delivery`, `aiid-DEF-210`, `agent-qa-engineer`, `bug`, `sev-3`, `product-not-excluded`, `final-review`) / [#1082](https://github.com/sankumar76/Accucut-Quotation/issues/1082) (labels `bug`, `sev-3`, `ai-delivery`, `final-review`), cross-linked. Searched first: JQL on `aiid-DEF-210`, `row-return` and `QLT-811-02`, and GitHub on `DEF-210` and `QLT-811-02`: nothing covers this line. Related, not the same: DEF-150 (the refresh on the island), DEF-159 (same file, `:239`, a 30 s budget case, closed), DEF-148, DEF-149, #851 (Back and Forward inside the quiet period) |
| Environment | GitHub-hosted runner, `Stage 12: E2E (shard 1 of 5)`, Playwright Chromium, project `mobile` (360 x 800), `next dev` |

## What failed (run 48438649621, shard 1 [mobile]: 581 passed, 1 failed, 22 skipped, 17.1 min, draw 0.479)
| Attempt | Time | Failed at | Assertion |
|---|---|---|---|
| 1 (test 361, 00:30:00Z) | 19.8 s | `:558`, after `page.goBack()` | `expect(#part-form-title).toHaveText(/^1 ·/)`, 15 s, 33 polls: received `"1.1 · Invented text"`. The `:555` check (right after the test's own address write) had passed at row 1, so the island moved to 1.1 later and Back did not return it to row 1 |
| Retry (test 371, 00:30:21Z) | 20.2 s | `:555`, right after `history.pushState(null, '', '?row=1.1#row-inputs')` | the same expectation, 15 s, 34 polls, received `"1.1 · Invented text"` |
Assertion mode in both: **no `Test timeout of`** in the five shards. The case's own comment names what it models: "A write of the address that nobody asked for (what a late refresh does) leaves the row where it is."

## Same push, other widths and shards
`:547` passed at [desktop] 11.6 s (shard 4, draw 0.960) and [tablet] 6.9 s (shard 3, draw 0.708). Shards 2 to 5 `success`; "Stages 1 to 11" failed only because E2E failed. The failure is the only `✘` on the push.

## Earlier readings of the same line (all passed attempt 1)
| Run | Width and time (draw of that shard-width) |
|---|---|
| `master` `0a3266f2` (CI 48358278328) | [tablet] 10.2 s (0.944), [mobile] 8.7 s (0.690), [desktop] 7.0 s (0.662) |
| `master` `2d51342f` (CI 48309642043) | [mobile] 6.1 s (0.537), [desktop] 7.5 s (0.698), [tablet] 11.6 s (0.957) |
| `master` `bf40bb4f` (CI 48304089943) | [tablet] 9.6 s (0.824), [desktop] 8.7 s (0.800), [mobile] 6.6 s (0.531) |
| #1079's run 48309707056 (head `ff358295`) | [tablet] 7.0 s (0.733), [mobile] 8.8 s (0.505), [desktop] 7.4 s (0.775) |
| #1060's run 48438686915 (head `653f071d`, green) | [mobile] 9.1 s, [tablet] 8.1 s, [desktop] 8.7 s |
**What this shows.** [mobile] passed at draws 0.505 to 0.690 on four earlier runs, so a low draw alone does not account for a failure of an assertion that took 15 s to time out twice. The failing attempts were not slow to reach the state; the island was on the wrong row and stayed. No earlier record names `:547` or QLT-811-02. #1080 changes only `approve.spec.ts` and cannot reach this file; the spec was last changed by #938 (`97869b2e`). **The first failure in 18 readings** (15 earlier, all passes; this push's [desktop] and [tablet]).

## Steps to Reproduce
Not reproduced (QA runs nothing). The case: sign in as a Lead on an assigned estimate; open `/estimates/<code>?row=1`; wait until the form shows row 1 and the page is ready; write the address `?row=1.1#row-inputs` with `history.pushState`; expect the island to stay on row 1; press Back and expect row 1; press Forward and expect row 1.1.

## Expected Result
An address written by the page, not chosen by the person, leaves the island on row 1; Back shows row 1; Forward shows row 1.1.

## Actual Result
The island moved to row 1.1 after the address write (attempt 1: after a short while, only seen after Back; retry: at once) and stayed there for 15 s.

## Suspected Area (a lead, not a finding)
The island's handling of the address (the code that tells a person's own press from an address write), its refresh timing (a late refresh), or the readiness the test waits for (`ready(page)`) before the write. Nobody has read `src` for this record. The cause step is owed: the Playwright trace and the error context of the failing attempts (`test-results/estimate-review-row-return-5f17c--then-Forward-shows-row-1-1-mobile` and its `-retry1`) are in the CI artefacts for run 48438649621.

## Route (proposed; master rules)
1. Master grades (Sev and priority) and says whether the final regression's re-run clause covers `:547`.
2. A second occurrence at any width, or a [mobile] occurrence at a draw of 0.9 or more, comes to master the same day. One occurrence on a very low draw (0.479) is, by DL-684 (3), neither a pass nor a conforming reading, but both attempts failing is a failure of the case, not of the draw.
3. Cause step: read the trace, then the island's address handling, before any change. No time-out, wait or assertion change as a first step.
