# DEF-189: `estimate-review-tree-area.spec.ts:616` [mobile] (#938's "Even rows (2) in the drawer below 768 px" case) is over its 30 s budget: it failed both attempts on the `master` push `202c3633` (a test over its budget, DEF-184's class)

> **Logged 2026-12-07 by qa-engineer on master's DL-618 (a).** Read only: CI job logs read with `gh`; nothing was run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | DEF-174 slice 3b / AQP-540 (#938, the phone drawer): the case "Even rows (2) in the drawer below 768 px: rows of the same kind are as high in every state > a Part and an assembly keep their height when calculated, cleared, open and closed; the ... clipped, no sideways scroll", [mobile] only |
| Severity | **Sev-3 Moderate, provisional** (master's DL-618 (a)): a test over its budget; each failure is a red required check on `master`; no wrong result is shown to a person. Master grades and may regrade |
| Priority | P2 (it turns `master` red) |
| Type | **Test: a test defect caused by #938's test.** **Product not implicated** (master). **It joins DEF-188 and is regraded** if a repeat or a trace shows the title still on 1.1 more than 15 s after a press of row 1 (a product stuck state) |
| Status | **REOPENED (DL-637 (2): the DL-623 fallback trigger is met, the fourth split case 27.5 s projected at draw 0.972 on `e20c4687`); to become FIXED at #1013's squash, not Closed (DL-642 (e)).** Earlier: **CLOSED (2026-12-07; qa-engineer):** Fixed by #991 (squashed `3098c9ec`, DL-623); verified on the `master` push 47817520503 (`3098c9ec`): all four split cases passed attempt 1, each at or under 25 s projected at 1.65 (24.7 s at most), at a shard draw of 0.943. |
| Found by / date | CI, read by qa-engineer, 2026-12-07 |
| Build / commit | `master` `202c3633` (#987's squash; parent `97869b2e`); the case was added by #938 (`97869b2e`) |
| Environment | GitHub-hosted runner, Stage 12 shard 1 (job 146497202034), `next dev`, Chromium at [mobile] (360 px) |
| Jira / GitHub | Jira **AQP-555** (priority Medium; "relates to" AQP-540 and AQP-554) / GitHub **#990**. Labels: Jira `ai-delivery`, `aiid-DEF-189`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `near-budget`, `hardening-window`, `final-review`, `watch-w938`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Related: DEF-174, DEF-188, DEF-184 (the class), DEF-155 (a split-case precedent) |

## Steps to Reproduce (CI only)
Run `tests/e2e/estimate-review-tree-area.spec.ts:616` [mobile] on a `master` push on a shard slower than the `97869b2e` push's shard 1. The case makes three page loads and five drawer reads and measures the rows' heights in each state (calculated, cleared, open, closed).

## Expected Result
The case passes attempt 1 well inside its 30 s budget on a normal shard (the DEF-184 target: at or under 25 s projected to 1.65).

## Actual Result
| Run | Attempt | Time | Where it stopped |
|-----|---------|------|------------------|
| `master` push 47780251687 (`202c3633`), shard 1 (draw 1.08; job 36.8 min) | 1 | 30.2 s (08:44:54Z) | the 30 s test time-out, with `expect(#part-form-title).toHaveText(/^1 ·/)` at `:658` still waiting after 3 polls (received "1.1 · Invented text") |
| same | 2 | 31.2 s (08:45:29Z) | the test time-out, with `expect(field J).toBeEnabled()` at `:648` still waiting (after `islandUp`) |
| `master` push 47768250888 (`97869b2e`), shard 1 (draw 0.76) | 1 | **25.2 s** (passed) | 84 % of the budget on a fast shard; projected to 1.65: **about 54.7 s** |
| #938's run of record 47762951199, shard 1 | 1 | 23.2 s (passed) | |

**Why it failed:** shard 1 on `202c3633` ran about **1.40 times slower per case** (median of 566 paired cases) than on `97869b2e`; 25.2 s x 1.40 is about 35 s, over 30 s. Neighbouring cases at the same minutes passed (17.8, 13.5, 16.5, 17.7 s). Result 376 of 722 on shard 1 (17.5 min in). No warm-up line on shard 1 (it holds no `rates-changed` case), so #987 cannot have caused it. **Attempt 1's "1.1" title is where the clock ran out (3 polls), not a stuck state** (master's DL-618 (a)).

## What is not known
Whether any attempt has a stuck state under the time-out: QA has no trace for these two attempts (the job log names a `retry1` `trace.zip` path for attempt 2; QA did not open it). The regrade rule above stands.

## Fix route (master's DL-618 (d); DEF-184's rule)
No change to the test time-out, `test.slow()`, retries, expect waits or any assertion. **Allowed:** test-only setup cuts (fewer page loads, set-up without a page as #980 did) or splitting the case in two, if each case measures its own calculated baseline and every state is still compared against it (for example case A: calculated with the Part open, widest figure, assembly open; case B: calculated (Part open) as its baseline, then cleared Part open and cleared assembly open). **Fix target:** on the fix PR's run, each resulting case projects at or under 25 s at 1.65 at the width it runs (raw x 1.65 / draw). A `src` change is not part of this route; if one is needed it comes to master first.

## Other readings of the same file (W-938 now covers every `estimate-review-tree-area` case; the 25 s line is QA's reading rule, not a grade)
On the `97869b2e` push (draws 0.76 / 1.03 / 0.96 / 1.20), 44 cases passed attempt 1; **5 project over 25 s and 2 over 30 s at 1.65**: `:616` 54.7 s, `:750` 33.9 s, `:38` 27.8 s, `:90` 26.7 s, `:778` 25.2 s (all [mobile], shard 1). On the `202c3633` push (draws 1.08 / 1.06 / 1.08 / 1.60), 43 cases passed attempt 1; **5 project over 25 s, none over 30 s**: `:750` 27.2 s, `:814` 27.0 s, `:38` 26.9 s, `:90` 26.7 s, `:832` 25.2 s (all [mobile]). Master reads whether any is a budget item; QA grades none.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-555, GitHub #990) | qa-engineer | 2026-12-07 | this record; DL-618 (a) |
| Fixed (test-only; setup cut or a split; projections shown in the PR) | #938's developer | 2026-12-07 | #991, squashed `3098c9ec` (parent `202c3633`; tree equals head `276b7a31`'s): the one `:616` case is four serial cases over one `beforeAll` |
| Master's word before the squash | master | 2026-12-07 | DL-623 (commit `4727cd55`): option A accepted; B pre-approved as fallback |
| Verified (each resulting case at or under 25 s projected at 1.65 on a `master` push, attempt 1) | qa-engineer | 2026-12-07 | `master` push 47817520503 (`3098c9ec`), shard 1 [mobile], draw 0.943: 6.3 / 8.6 / 10.5 / 14.1 s raw, **11.0 / 15.0 / 18.4 / 24.7 s** projected; all attempt 1; no fallback trigger |

## Reading of Attempt 2 of the `master` push run 47780251687 (`202c3633`; conclusion **success**; all six jobs success, Windows package run 47780251594 also green) (7 Dec 2026 UTC; qa-engineer). **Only shard 1 was executed again** (job 146520202077, 09:10:00Z to 09:41:44Z, 720 passed, 22 skipped, **no failed and no flaky line**, draw **0.92**, 10 "destination stream errored" lines); shards 2, 3 and 4 and Stages 1 to 11b carry over from attempt 1 (their results are attempt 1's). **A shard-speed reading only, not a clean push (DL-618 (c)): RISK-031 stays 0 of 2 and DEF-184's closure count does not move.** Shard 1 ran about **0.86 times as long per case as in attempt 1** (draw 0.92 against 1.08) and about 1.19 times as long as on `97869b2e` (draw 0.76). **`estimate-review-tree-area:616` [mobile] RAN and PASSED attempt 1 of the re-run: 26.2 s (09:26:26Z); projected to 1.65 (raw x 1.65 / draw 0.92) 47.0 s.** At 26.2 s on a 0.92 draw the case reaches its 30 s limit at a shard draw of about 1.05, so it fails on any shard draw of about 1.05 or more; the fix target (DL-618 (d)) is unmet. **`estimate-review.spec.ts:312`: [mobile] 18.7 s (re-run, shard 1, draw 0.92), projected 33.5 s; [tablet] and [desktop] did not run again, so their readings are attempt 1's: [tablet] 20.0 s (shard 2, draw 1.06) projected 31.1 s, [desktop] 25.1 s (shard 4, draw 1.60) projected 25.9 s.** **Pre-squash verdict (DL-608 (5), DL-618 (c)): master counts as GREEN** (the newest `master` push run, 47780251687, has conclusion success on attempt 2 and `:616` passed); the red of attempt 1 stays on record, and `:616` stays logged under DEF-189.

## Fixed at the squash; closure rule and fallback (master's DL-623; 7 Dec 2026 UTC; qa-engineer; test plan 0.3.280)
**Status: Fixed, not Closed.** #991 is squashed as `3098c9ec`. The case is now four serial cases on `3098c9ec` (spec lines 713, 719, 726, 733: "calculated, widest figure", "calculated, assembly open", "cleared, Part open", "cleared, assembly open") over one `beforeAll` (line 697) that makes the four estimates.

**Closure (QA reads it on `master` push runs):** the first `master` push after the squash on which **all four cases pass attempt 1** and **each projects at or under 25 s at 1.65** (raw x 1.65 / draw, DL-599 (4)). If the only miss is "cleared, assembly open" over 25 s at a shard draw **under 0.9**, that reading counts neither way and the next push decides. An attempt-1 failure always counts.

**Fallback (pre-approved, DL-623):** if "cleared, assembly open" fails attempt 1 on a `master` push, or projects over 25 s at a draw of **0.9 or more**, QA reports it to the coordinator the same day (W-938). Option B is then the route without a further ruling: test-only, no assertion, wait, time-out, retry or `slow()` change; a fully green CI with projections in the PR; master's word before the squash. A **hook** over 25 s projected follows the same path: its fix is splitting the serial group in two; a raised hook time-out is not allowed without master's word.

**#991's own readings (from the PR body, run 47803267096, head `276b7a31`, shard 1 [mobile]; not QA's measurements):**

| Case | Reading 1 raw (draw 0.67) | Projected | Reading 2 raw (job re-run, draw 0.99) | Projected |
|------|---------------------------|-----------|---------------------------------------|-----------|
| calculated, widest figure | 4.1 s | 10.1 s | 5.1 s | 8.5 s |
| calculated, assembly open | 6.5 s | 16.0 s | 8.7 s | 14.5 s |
| cleared, Part open | 7.6 s | 18.7 s | 10.3 s | 17.2 s |
| cleared, assembly open | 13.1 s | **32.3 s** | 14.6 s | **24.3 s** |

Master read the target on reading 2 (nearer draw 1.0); reading 1 is recorded (DL-623 (1)). The hook's length is stated in the PR as bounds from job-log timestamps (8.8 s raw at 0.67, 21.7 s projected; 13.6 s raw at 0.99, 22.7 s projected), not a measurement; master's read is about 17.7 to 21.7 s and 17.4 to 22.6 s projected. The dropped close and reopen is accepted as de-duplication.

**Still joins DEF-188 (regrade) only if** a repeat or a trace shows the title still on 1.1 more than 15 s after row 1 is pressed. Jira AQP-555 and GitHub #990 stay open until the closure above.

## CLOSED: verification on the `master` push 47817520503 (`3098c9ec`, #991 squashed; attempt 1; Windows package 47817520297 `success`) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.282; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
**Closure rule (master's DL-623) is met.** The four split cases ran at [mobile] only (the drawer below 768 px) on shard 1 (job 146623345613; shard draws (DL-599 (4) rule, spec under study excluded, against `bb719000`): shard 1 **0.943**, shard 2 **1.024**, shard 3 **1.000**, shard 4 **1.043**) and **passed attempt 1** (the run has no failed and no flaky line): "calculated, widest figure" (`estimate-review-tree-area.spec.ts:713`) 6.3 s raw, **11.0 s** projected (raw x 1.65 / 0.943); "calculated, assembly open" (`:719`) 8.6 s, **15.0 s**; "cleared, Part open" (`:726`) 10.5 s, **18.4 s**; "cleared, assembly open" (`:733`) 14.1 s, **24.7 s**. **All four at or under 25 s.** The fallback trigger (B) is NOT met: "cleared, assembly open" passed attempt 1 and does not project over 25 s at a draw of 0.9 or more (24.7 s at 0.943). The `beforeAll` hook is not in any case's time and the list reporter does not print it; it did not fail (no failed line, no hook time-out line). The other 18 `estimate-review-tree-area` cases at [mobile] and the 12 to 13 at each other width passed attempt 1; the highest projections in the file are `:90` 16.4 s raw (28.7 s) and `:38` 14.7 s (25.7 s) at [mobile] (W-938 reads them; no grade). **DEF-189 is CLOSED.** Jira AQP-555: Done. GitHub #990: not closed or commented by QA (the GitHub MCP returned 403 on 7 Dec 2026).

## GitHub #990 closed (7 Dec 2026 UTC; qa-engineer; test plan 0.3.284)
Comment posted and the issue closed as completed through the `gh` CLI (the GitHub MCP had returned 403): DEF-189 is CLOSED, Jira AQP-555 Done.

## Reopened by DL-637 (2); master's DL-642: #1013 may squash; the closing rule (7 Dec 2026 UTC; qa-engineer; test plan 0.3.290; records only, from master's DL-642 (commit `81a677d9`) as relayed; nothing run, no log read)
**DL-637 (2):** the fourth case, "cleared, assembly open", projected 27.5 s at a draw of 0.972 on the `master` push 47848004901 (`e20c4687`), over 25 s at a draw of 0.9 or more, which is the fallback trigger of DL-623. The record reopens; option (B) is withdrawn (it loses the live cleared transition); the route is the hook pattern (DL-626): the case becomes a serial group of one.
**#1013** (head `caee5125`, run 47881403007, fully green; `tests/e2e/estimate-review-tree-area.spec.ts` only, +57/-7): the fourth "Even rows (2)" case is its own serial group (the hook makes its own estimate, loads the page and does the `calculatedBaseline` read; the case keeps the live clear, the press on the assembly, the read and `expectEvenRows`, no reload); the shared group now makes three estimates, not four; the group skips at 768 px and above. Readings of record: [mobile] hook 15.0 s and case 11.3 s projected (before: 27.5 s); the [mobile] draw was 0.753, under 0.8, so the pass is conservative. Stamps converted to `[AQP-555 phases]`.
**Status after the squash: FIXED, not Closed. QA marks it Verified and closes it on the first `master` push on which every unit passes attempt 1 at [mobile] (the other widths skip by design), each at or under 25 s projected (DL-623).** A draw under 0.9 counts neither way; an attempt-1 failure always counts; no regrade. **An attempt-1 failure on a `master` push at a draw of 1.10 or less goes to master the same day. Closing also needs the `[AQP-555 phases]` stamps removed by a one-file test-only PR, with the grep shown.** Jira AQP-555 and GitHub #990 were closed on 7 Dec 2026 when the record closed first; QA does not reopen them here (records only), and flags it for the orchestrator.

## The `master` push 47956885037 (`ba5f586e`, #1007's squash): the four split cases at [mobile], before #1013 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.291; CI job log of shard 1 read with `gh`, nothing run or re-run, no local browser, DL-233; **not a closing reading**)
Shard 1 (job 147108983477), draw **0.784** against `bb719000` (`leave-guard-history` excluded). All four cases passed attempt 1; no failed or flaky line in `estimate-review-tree-area.spec.ts`. **No `[AQP-555 phases]` line is on `master`** (0 lines; #1013 is open, head `635ccb90`): this is the pre-#1013 shape (the fourth case still in the shared group). Raw (norm to draw 1.0; projected to 1.65): "calculated, widest figure" `:713` 5.6 s (7.1; 11.8), `:719` 6.2 s (7.9; 13.0), `:726` 9.4 s (12.0; 19.8), **the fourth, "cleared, assembly open", `:733` 13.6 s (17.3 s; 28.6 s)**. The fourth was 16.2 s raw and 27.5 s projected at draw 0.972 on `e20c4687`; at 0.784 the projection over-counts, and the 17.3 s at 1.0 is under 25 s. DL-637 (2)'s reopening stands and #1013 is its fix; nothing new is triggered. Closing rule unchanged (DL-642 (e)): Fixed at #1013's squash, Verified on the first `master` push on which every unit passes attempt 1 at [mobile], each at or under 25 s projected.

## The `master` push 47966054302 (`f12403c7`, #1017's squash): the four split cases at [mobile], before #1013 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.293; CI job logs of run 47966054302 read with `gh`, nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Shard 1 (job 147140053824), draw **0.685** against `bb719000` (`leave-guard-history` excluded). All four cases passed attempt 1; no failed or flaky line in `estimate-review-tree-area.spec.ts`. **No `[AQP-555 phases]` line is on `master`** (0 lines; #1013 is open): the pre-#1013 shape. Raw (norm to draw 1.0; projected to 1.65): "calculated, widest figure" `:713` 4.0 s (5.8; 9.6), `:719` 5.4 s (7.9; 13.0), `:726` 7.9 s (11.5; 19.0), **the fourth, "cleared, assembly open", `:733` 11.4 s (16.6 s; 27.5 s)**. The fourth was 13.6 s raw (17.3 s at 1.0) on `ba5f586e` and 16.2 s raw (27.5 s projected) on `e20c4687`; at 0.685 the projection over-counts, and the 16.6 s at 1.0 is under 25 s. Nothing new is triggered; not a closing reading. Closing rule unchanged (DL-642 (e)).

## The `master` push 47971562232 (`1e2b5adf`): the four split cases at [mobile], before #1013 (now head `2ed53517`) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.295; CI job logs of run 47971562232 read with `gh`, nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Shard 1 (job 147158648150), draw **0.650**. All four passed attempt 1; no failed or flaky line in the file; no `[AQP-555 phases]` line on `master`. Raw (norm to 1.0; projected to 1.65): `:713` 4.4 s (6.8; 11.2), `:719` 4.6 s (7.1; 11.7), `:726` 8.1 s (12.5; 20.6), **the fourth `:733` 10.6 s (16.3 s; 26.9 s)**: at 0.650 the projection over-counts and the 16.3 s at 1.0 is under 25 s. Nothing new is triggered; not a closing reading.
