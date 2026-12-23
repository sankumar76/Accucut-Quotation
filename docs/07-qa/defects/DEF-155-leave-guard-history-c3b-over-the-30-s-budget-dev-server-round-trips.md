# DEF-155: `leave-guard-history.spec.ts:262` (c3b, QLT-845-21) is over the 30 s test budget on dev-server round trips and times out on every head under load; u5b has a thin margin (Test; Sev-3; Jira AQP-511, GitHub #859)

| Field | Value |
|-------|-------|
| Story / AC | AQP-506 (DEF-149, #845), the leave guard; QLT-845-21, the review finding that added c3b: "a row link, then Back and Forward with nothing typed: the page entry shows the row of the link with its form and no question; a Forward made directly from it reaches the guard's own entry" |
| Severity | **Sev-3 Moderate**: no product fault is shown (the time is in dev-server round trips, none in the guard); it turns PR runs red |
| Priority | P3; **lane 1 fixes it now** (DL-499 route (b)) because it reddens PR runs |
| Type | **Test (load / design)**: the case is built over its 30 s budget |
| Status | **Open, 2026-11-29.** Fix (lane 1): split c3b into a serial group, every assertion kept, no time-out raised (DL-404). Proof: attempt 1 under 25 s at [mobile], [tablet] and [desktop] on the fix PR's run, and on the next `master` push |
| Jira / GitHub | [AQP-511](https://sankumar76.atlassian.net/browse/AQP-511) / [#859](https://github.com/sankumar76/Accucut-Quotation/issues/859) (labels bug, sev-3, ai-delivery; Jira also aiid-DEF-155, agent-qa-engineer, test, near-budget); Jira "relates to" AQP-506 and AQP-497 (DEF-140). Searched first: JQL on `aiid-DEF-155`, `c3b` and `QLT-845-21`: nothing |
| Found by / date | lane 1 (the three-head comparison), relayed by the orchestrator, 2026-11-29; logged by qa-engineer. **QA has not re-run the comparison** |
| Build / commit | `master` `d5b2f8fc` and #811's heads `077d6403` and `46019d67` |
| Environment | Lane 1's rig: desktop, one worker, x5, the same PC, CPU gated; `next dev` |

## What happens (lane 1's comparison, relayed)
| Head | Result at [desktop], x5 |
|------|-------------------------|
| `077d6403` (#811) | 3 of 5 red at 30 s when the PC was busy; 1 of 5 when it was quiet |
| `master` `d5b2f8fc` | 3 of 5 red |
| `46019d67` (#811, before #855) | 1 of 5 red, at 36.1 s |
Durations ran from 22.9 s to 36.1 s depending on load; the first run after each server start was the slowest. The time goes on dev-server round trips: the set-up 2.6 s, two `goto`s about 6 s, and three history moves at 2.5 to 3.6 s each. **None of it is in the guard.**

## u5b's margin
`u5b` passed 25 of 25, but at 27 to 31 s under load: the same budget, a thin margin. It is not red, and is watched with c3b's fix.

## Reds it caused
#811's PR run **46269122892** (head `077d6403`), attempt 1; #858's PR run **46270895814** (head `2d02930b`). Both runs were still in progress when this was logged; **QA reads their logs when they end** and adds the attempt times here. (At that moment, c3b at [tablet] had passed at 17.5 s on #811's run and at 14.8 s on #858's run, [mobile] 20.0 s on #858's.)

**Attempt 1 of both runs read (QA, 29 Nov, from the job logs of `/attempts/1`):** **#811's run 46269122892 (`077d6403`), shard 4, [desktop]: c3b red on BOTH attempts, 30.1 s then 31.1 s**; the shard also had 2 failed and 1 flaky (`estimate-review-row-return.spec.ts:248` and `leave-guard-history.spec.ts:518`, the `DL-489 u5a, u5b, u4f` group, among them) and was cancelled at 28.9 min; shards 1, 2 and 3 green (c3b [mobile] 20.4 s, [tablet] 22.5 s). **#858's run 46270895814 (`2d02930b`), shard 4, [desktop]: c3b red at attempt 1 (30.4 s), green on retry (28.1 s)**; the shard ran 27.0 min with 1 failed and 5 flaky (`estimate-form-sections` cases), shard 2 [tablet] 4 failed and 3 flaky (`approve-override:314`, `approve:312`, `estimate-review-row-return:29`, `estimate-warning:117`): a slow-runner run; c3b [mobile] 20.0 s, [tablet] 14.8 s. c3b at [mobile] and [tablet] is 14.8 to 22.5 s; the desktop shard (4) is where it sits at the budget.

## Fix route (lane 1; test-only)
Split c3b into a serial group (a shared page: the set-up and the first `goto` once, then each history move its own case), **every assertion kept, no time-out raised, no wait or retry added** (DL-404, DL-229). The PR body maps each assertion before and after. Proof as in Status.

## Fix read on #860's run (qa-engineer, 2026-11-29; test plan 0.3.184)
**#860 (head `47b13276`, test-only), CI run 46275877553: every job `success`.** c3b as a serial group, attempt 1: first half [desktop] **8.2 s**, [mobile] 7.3 s, [tablet] 5.2 s; second half 2.1, 2.0, 0.9 s (before: 22.9 to 36.1 s, 30 s time-outs on 3 of 5 runs). Siblings in the group: c3a 20.7 / 20.2 / 12.3 s; c2 26.3 / 25.2 / 13.4 s (over the 25 s target at [desktop] and [mobile], passing; not this fix). The `beforeAll`'s own duration is not in the list reporter's output. Shards `632 / 631 / 642 / 629 passed`, 1 flaky (`masters-dialog-opener:82` [desktop]); draws 1.05, 1.07, 1.20, 1.05. **Watch: shard 1 took 29 min 8 s as a job against the 30-minute limit (draw 1.05).** **Close when the first `master` push after #860's merge shows the c3b cases passing attempt 1 at three widths.**

## Records
Jira AQP-511 and GitHub #859 created 2026-11-29 and cross-linked; related AQP-506, AQP-497 (DEF-140, the same load family: near-budget cases under a slow runner). Test plan 0.3.182.
