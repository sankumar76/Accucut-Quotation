# DEF-190: `estimate-review.spec.ts:312` ("AC-2: an Admin sees the same review") is over its 30 s budget: its delete part timed out four times in the focus probe and twice in #989, and the case projects over 25 s at every width on `master`

> **Logged 2026-12-07 by qa-engineer on master's DL-625 (b)(2).** Read only: CI job logs read with `gh`; nothing was run, no local browser (DL-233). Traces were not opened by QA.

| Field | Value |
|-------|-------|
| Story / AC | DEF-174 slice 3b / AQP-540 (#938, the phone drawer and the review-screen keyboard work): the AC-2 case "an Admin sees the same review" (ED-20, ED-23, ED-35) |
| Severity | **Sev-3 Moderate, provisional** (master's DL-625 (b)(2)): a test over its budget; on a slow shard it turns a push or a PR run red (it passed on retry in every reading below); no wrong result is shown to a person. Master grades and may regrade |
| Priority | P2 (it is on the release head) |
| Type | **Test, DEF-184's class (a test over its budget).** Product not implicated (master). Linked to DEF-188 (the same case's menu-focus line) and AQP-540 |
| Status | **FIXED at #993's squash `0ca34666` (7 Dec 2026, DL-626 (2)). NOT Closed.** It closes on the first `master` push after the squash on which the three AC-2 cases pass attempt 1 at three widths, each projects at or under 25 s at 1.65, and the hook's upper bound projects at or under 25 s (see "Fixed at the squash" below) |
| Found by / date | the focus probe (run 47815559459, throwaway #992), read by qa-engineer, 2026-12-07; the earlier #989 run (47780969113) had the same lines |
| Build / commit | `master` `3098c9ec` (probe base); the case is at `estimate-review.spec.ts:312`, its delete part at `:353` to `:355` |
| Environment | GitHub-hosted runner, Stage 12, `next dev`, Chromium at [tablet] (768 px) in the probe; the readings on `master` are at all three widths |
| Jira / GitHub | Jira **AQP-556** (priority Medium; "relates to" AQP-554 and AQP-540). **GitHub issue: not created; the GitHub MCP returned 403 "Resource not accessible by personal access token" on creating an issue and on commenting on #990 (7 Dec 2026).** Labels (Jira): `ai-delivery`, `aiid-DEF-190`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `near-budget`, `hardening-window`, `final-review`, `watch-w938` |

## Steps to Reproduce (CI only)
Run `tests/e2e/estimate-review.spec.ts:312` (one case, three widths) on a shard slower than a normal draw, or four at once on one runner. The case: an Engineer's estimate calculated through the API, the Admin opens it, checks the inputs block, adds a Main Assembly, adds a Part under it by the keyboard, deletes the Main Assembly through the "Delete 2" dialog, and reads "2 rows deleted" and the Sl. No. list.

## Expected Result
The case passes attempt 1 well inside its 30 s budget on a normal shard (the DEF-184 rule: at or under 25 s projected to 1.65).

## Actual Result
**The focus probe (run 47815559459, head `fbc7b4cf`, a throwaway PR #992, closed and never merged; the four E2E shards `success`, Stages 1 to 11b and Stages 1 to 11 `failure` by design: five `ci.yml`-shape guard cases in three files reacting to the narrowed workflow, none edited; the case repeated at [tablet]).** Eight attempt-1 failures, all passed on retry. **Four are the 30 s test time-out in the delete part, all on shard 4:**

| Where it stopped (the probe's file; `master` line = probe line minus 38) | Master line |
|------|-------------|
| `:391` `expect(Delete 2 dialog).toHaveCount(0)` | `:353` |
| `:392` `expect("2 rows deleted").toHaveCount(1)` | `:354` |
| `:393` `slNumbersOf(page)` (`allTextContents`) | `:355` |
| the fourth: the log prints the time-out and the trace path and no source line | not known |

The four attempts lasted 31.8, 32.1, 32.2 and 32.7 s and ended within 1.1 s of each other (12:02:57Z): four workers ran the case at the same time. (QA did not pair each duration with its stop line.) The other four failures are DEF-188's menu-focus line (`:377` once, `:379` three times; shard 1 one, shard 2 two, shard 4 one), a different failure. Master counts the four focus failures in 80 attempts (DL-625); QA did not count the attempts.

**The same case's passing readings in the probe** (attempt 1, tablet, four shards): 14.5 to 30.0 s; on shard 4 19.5 to 28.8 s; the first four passes listed on shards 1 to 3 are 26.0 to 30.0 s. Throwaway readings count toward nothing (W-938, RISK-031, DEF-184).

**`master` readings (attempt 1; raw; projected to 1.65 by raw x 1.65 / draw, draws are QA's matched-test medians against `bb719000`):**

| Push | [mobile] | [tablet] | [desktop] |
|------|----------|----------|-----------|
| `202c3633` (run 47780251687) | 26.7 s, shard 1 (draw 1.08), **about 40.8 s** | 20.0 s, shard 2 (1.06), **31.1 s** | 25.1 s, shard 4 (1.60), **25.9 s** |
| `97869b2e` (run 47768250888) | 16.7 s, shard 1 (0.76), **about 36.3 s** | attempt 1 failed at the DEF-188 focus line (26.2 s); retry 19.7 s | 19.8 s, shard 4 (about 1.19), **about 27.5 s** |

**Over 25 s projected at every width on every reading above** (the [tablet] `97869b2e` retry 19.7 s at about 1.04 projects to about 31 s; it is a retry, shown for completeness). Earlier: #989's run (47780969113) had the delete part's `:353` line in two failures (logged under W-938, test plan 0.3.278).

## What is not known
Which step of the delete part is the slow one (the dialog closing, the "2 rows deleted" status, or the list read after the refresh); the probe's four time-outs are one burst on one shard, and QA has not opened the traces. The fix does not need the answer: a split or setup cut keeps every assertion.

## Fix route (master's DL-625 (b)(2); DEF-184's rule as in DL-618 (d))
Test-only, in the **same PR** as the pointer parking for DEF-188's `:312` line (same case, same file, one CI run, one squash). **No change to the time-out, `slow()`, retries, expect waits or any assertion.** Allowed: setup cuts, or a split in which each resulting case has its own estimate and starting state and keeps every assertion (for example the add-and-menu part and the delete part as two cases). Conditions: no `src`, no `ci.yml`; fully green CI; S-PROJ projections (raw x 1.65 / draw) in the PR body for every case the PR adds or changes, at each width it runs, at or under 25 s, read on the reading nearer draw 1.0 when there are two (DL-623); master's word before the squash. A repeat or throwaway run is not required (DL-625). W-938 watches it.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-556; no GitHub issue, 403) | qa-engineer | 2026-12-07 | this record; DL-625 (b)(2) |
| Fixed (test-only; setup cut or a split; projections shown in the PR; with the pointer parking) | #938's developer | 2026-12-07 | #993, squashed `0ca34666` (parent `3098c9ec`; tree equals head `62ad1888`'s): AC-2 becomes a hook and three serial cases on one page; the pointer parked after the `:328` click |
| Master's word before the squash | master | 2026-12-07 | DL-626 (commits `ca094a9e`): squash allowed; the serial group on one page accepted |
| Verified (each resulting case at or under 25 s projected at 1.65 on a `master` push, attempt 1, at the three widths) | qa-engineer | | |

## Reading of the `master` push 47817520503 (`3098c9ec`, #991 squashed; attempt 1; Windows package 47817520297 `success`) (before the fix) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.282; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
`estimate-review.spec.ts:312` passed attempt 1 at all three widths on this push: [mobile] 21.6 s (shard 1, draw 0.943), **37.8 s** projected; [tablet] 15.7 s (shard 2, 1.024), **25.3 s**; [desktop] 14.2 s (shard 4, 1.043), **22.5 s**. Over 25 s projected at [mobile] and [tablet] (a hair at [tablet]); the case is still one case, and the fix is not merged. No time-out in the case on this push. (Projected [mobile] / [tablet] / [desktop] on the three `master` pushes read: `97869b2e` 36.3 / attempt 1 failed at the DEF-188 focus line / 27.2 s; `202c3633` 40.8 / 31.1 / 25.9 s; `3098c9ec` 37.8 / 25.3 / 22.5 s.)

## Fixed at the squash; closure rule and fallback (master's DL-626 (2)) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.283; records only, CI job logs read with `gh`, nothing run, no local browser, DL-233)
**Status: Fixed, not Closed.** #993 is squashed as `0ca34666`. The AC-2 case is now a `beforeAll` hook and three serial cases on one page (case 3 deletes what case 2 added; every statement of the old case is present, unedited and in the original order; no time-out, `slow()`, retry, expect-wait or assertion change). **Closure (QA, on `master` push runs):** the first `master` push after the squash on which **the three AC-2 cases pass attempt 1 at three widths, each projects at or under 25 s at 1.65** (raw x 1.65 / draw), **and the hook's upper bound projects at or under 25 s**. The hook is not in any case's time; master reads its raw upper bound from the job log as the gap between the start of the case numbered just before the group's first case and the start of that first case's body (list reporter, DL-626). A miss whose only cause is a shard draw **under 0.9** counts neither way and the next push decides; an attempt-1 failure always counts. **Fallback (pre-approved):** if a case or the hook projects over 25 s at a draw of 0.9 or more, or fails attempt 1, QA reports it to the coordinator the same day; the route is then a test-only setup cut in the hook (for example the Engineer's Calculate without a page, as #980), with no limit raised.
**#993's own figures (from master's DL-626, not QA's):** case projections (desktop 0.1 / 6.1 / 3.7 s, tablet 1.2 / 8.0 / 3.4 s, mobile 1.1 / 13.6 / 4.8 s); before the change the single case projected 24.9 / 26.7 / 35.2 s (desktop / tablet / mobile). Hook upper bounds: raw at most 10.2 s [mobile] (shard 1, #405), 9.5 s [tablet] (shard 2, #602), 11.1 s [desktop] (shard 4, #111); projected at the developer's draws (0.69 / 1.15 / 1.08), at most 24.4 / 13.6 / 17.0 s.