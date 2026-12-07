# DEF-184: `estimate-cleared.spec.ts:84` (AC-3) and `:155` (AC-9) run near their 30 s budget on `master`, and `:84` timed out on both attempts on a slow shard

> **Logged 2026-12-06 by qa-engineer under master's DL-591 (3). Read only: the job logs were read with `gh`; nothing was run, no local browser (DL-233).** Sev-3, type Test (near-budget), for the hardening window. Same kind as DEF-183.

| Field | Value |
|-------|-------|
| Story / AC | The Recalculate button on SCR-06 (STORY-06.xx, "the figures are cleared by an input change and Recalculate brings them back"): `:84` AC-3 "Recalculate from the screen", `:155` AC-9 "loading". Related: DEF-057 (AQP-387, the same press-then-refresh path), DEF-183 (AQP-549) |
| Severity | **Sev-3 Moderate.** No wrong result is shown: the 200 answers and the figures come; the case runs out of its 30 s. Master graded the kind in DL-591 (3) |
| Priority | P3 (Jira Medium; labels `sev-3`, `test`, `near-budget`, `hardening-window`, `final-review`) |
| Type | **Test (near-budget).** PR #970 does not touch these cases (master's DL-591 (1)) |
| Status | **New / Open (2026-12-06).** For the hardening window: a split of each case or a budget fix that waits for the refresh, as DL-449 (3) (c) allows. Closes when both cases pass on attempt 1 at three widths on a `master` push, each at or below the 20 s line of DL-259 (3), or as master rules |
| Found by / date | qa-engineer, 2026-12-06, on master's DL-591 (3): PR #970's run of record 47662607632 (head `5b92aa21`), shard 2, attempt 1 |
| Build / commit | PR #970 head `5b92aa21` (the red run); `master` `728926b1` (the near-budget readings) |
| Environment | GitHub-hosted runners, Stage 12 (`next dev`, Chromium, three widths); shard 2 of 4. Read with `gh api repos/.../actions/jobs/<id>/logs` |
| Jira / GitHub | Jira **AQP-550** (priority Medium) / GitHub **#971**. Labels: Jira `ai-delivery`, `aiid-DEF-184`, `agent-qa-engineer`, `bug`, `final-review`, `hardening-window`, `near-budget`, `sev-3`, `test`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Linked: RISK-031 |

## What the cases do (`tests/e2e/estimate-cleared.spec.ts` on `master` `728926b1`)
`:84` (describe "AC-3: Recalculate from the screen"): opens a cleared estimate, waits until `#review-calculate` is hydrated, presses it, waits for the POST `/recalculate` to answer 200, and then expects `#review-calculate` to be gone (`:93`), the cleared notice to be gone, the rupee figures and the "Calculated ... configuration version" line to come back, and the table. `:155` (describe "AC-9: loading"): the press, the busy button, the line that says so and a skeleton in place of each figure, then the figures when the request ends (the Totals figures count is 2). Both wait for what follows the 200: the page's refresh.

## Evidence
**The red run: PR #970, run 47662607632 (head `5b92aa21`, `pull_request`, attempt 1), shard 2 (job 146123323510).** The shard ran 32.5 min (Playwright), against 32.9 min for shard 1 (which passed with no flaky line), 25.4 for shard 3 and 24.1 for shard 4, and logged 12 "The destination stream errored while writing data" lines (the RISK-031 shape; shard 1 logged 10, shard 3 seven and shard 4 four). In it:

| Case | Attempt 1 | Retry |
|---|---|---|
| `:84` [tablet] | **timed out, 30.4 s**: `expect(#review-calculate).toHaveCount(0)` at `:93`, 21 polls resolved to 1 element, `Test timeout of 30000ms exceeded.` | **timed out, 31.2 s** (red on both attempts) |
| `:155` [tablet] | **timed out, 30.3 s**: the Totals figures `toHaveCount(2)` received 0 | **passed at 30.0 s** (at the budget) |

The job ended red (1 failed, 3 flaky, 698 passed). The other three failed or flaky lines of that shard are in the test plan entry of 0.3.256 (`rates-changed:325` [mobile], `estimate-warning:117` [tablet]; shard 3 held three more).

**The same cases on `master` and on the PR run of #942, attempt 1, all passing (the worst width, s):**

| Push | `:84` tablet | `:84` worst | `:155` worst |
|---|---|---|---|
| `bb719000` (47597107820) | 16.1 | 21.9 (mobile) | 19.8 (tablet) |
| `255e1566` (47608346567) | 17.2 | 18.3 (desktop) | 17.6 (mobile) |
| `739ee091` (47614095554) | 15.4 | 20.6 (mobile) | 25.9 (mobile) |
| `bead53ce` (47653500402) | 22.2 | 22.2 (mobile, tablet) | 20.6 (mobile) |
| `11f813ef` (47656865066) | 26.3 | 26.3 (tablet) | 26.2 (desktop) |
| `728926b1` (47661265777) | 26.7 | 26.7 (tablet) | 27.2 (desktop) |

(Times read from the shard logs of each run.) **They rose from 16 to 27 s in four pushes**, with the figure following the shard's draw as for `:409` (DEF-183). The `master` push `ac046b7f` is read separately.

**A further PR run, #970's fresh run 47669645188 (head `7328af66`, attempt 1, all jobs success, 5 flaky lines; 6 Dec).** `:155` failed attempt 1 **at two widths in one run**, and `:84` came within 0.1 s of the budget:

| Case | Shard (job), minutes | Attempt 1 | Retry |
|---|---|---|---|
| `:155` [tablet] | 2 (146145529320), 32.4 min | **timed out, 30.4 s** (16:09:12Z): the Totals figures `toHaveCount(2)` received 0, 12 polls | **passed, 25.4 s** |
| `:155` [desktop] | 3 (146145529317), 27.5 min | **timed out, 30.3 s** (16:19:11Z): the same line, 19 polls | **passed, 29.4 s** (0.6 s under the budget) |
| `:84` [tablet] | 2 | **passed, 29.9 s** (0.1 s under the budget) | none |

Other widths and cases of the run on attempt 1: `:155` [mobile] 21.1 s; `:84` [mobile] 19.4 s and [desktop] 22.2 s. Shards 1 and 4 (32.6 and 29.3 min) had no failed or flaky line. **Draw:** shard 2 is 3.1 min over the median of the others (29.3), shard 3 is the shortest of the four. **Against the trigger:** DEF-184's trigger is for `master` pushes only and none of this is on `master`; **no `master` push has had an attempt-1 time-out of either case**. QA notes only that it is the first run in which QA has logged `:155` failing attempt 1 at two widths, one of them on a shard that was not the slow one (desktop on shard 3, 27.5 min), and that a retry needing 29.4 s is no evidence the case is healthy. No regrade: Sev-3, type Test, hardening window (DL-591 (3)).

**Master's reading of the `master` push `db578b35` (run 47699502096), DL-599 (2)-(3); recorded by qa-engineer, grade unchanged.** Job 146240070567, [desktop]: `:155` **28.8 s** and `:84` **24.6 s** on attempt 1, shard draw **1.33** (687 tests; DL-589 (3)'s median per-test ratio against `bb719000`). **Projected to the worst draw of 1.65: 35.7 s, over the 30 s budget.** **Normalised to draw 1.0: about 21.7 s, against `bb719000`'s 15.4 s, about 40 % growth beyond runner speed** (DEF-183's shape). **A cause-first investigation is ordered (DL-599 (3)): read-only, with its report to master before any fix. Any fix must project to 25 s or less at 1.65.** The trigger is unchanged: a `master` attempt-1 time-out of either case goes to master that day. (QA read the same two figures, 28.8 s and 24.6 s, in the shard log; they are the highest attempt-1 readings of the case on `master` so far, with no time-out.) Sev-3, type Test, hardening window, unchanged.

**The `master` push `5b0f2917` (run 47733311160, docs-only; recorded 7 Dec 2026 UTC, draws by the DL-599 (4) rule).** Attempt-1 readings, no time-out: `:155` **[mobile] 21.4 s at draw 0.85, projected to 1.65 41.5 s**; [tablet] 25.8 s at 1.35 (31.5 s projected); [desktop] 27.8 s at 1.28 (35.8 s projected). `:84` [mobile] 20.0 s (38.8 s projected), [tablet] 24.2 s (29.6 s), [desktop] 21.7 s (28.0 s). The [mobile] reading, 21.4 s on a fast draw (0.85), is added to the evidence on master's DL-600. The phase-line PR proceeds.

**The `master` push `def433de` (run 47738873159, #975's squash, test-only; recorded (7 Dec 2026 UTC; qa-engineer; test plan 0.3.265; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233); draws by the DL-599 (4) rule, `estimate-cleared` excluded).** Attempt 1, **no time-out**, so the trigger is not met. Draws **1.00 [mobile, shard 1] / 0.87 [tablet, shard 2] / 1.34 [desktop, shard 3]**.

| Case | Raw [mobile] / [tablet] / [desktop] | Projected to 1.65 |
|---|---|---|
| `:84` (AC-3) | 16.3 / 14.6 / 27.1 s | **26.9 / 27.8 / 33.3 s** |
| `:155` (AC-9) | 20.9 / 14.5 / 25.2 s | **34.5 / 27.6 / 31.0 s** |
| `:178` | 14.5 / 9.0 / 13.8 s | 23.9 / 17.1 / 17.0 s |

On `5b0f2917` the projections were `:155` 41.5 / 31.5 / 35.8 s and `:84` 38.8 / 29.6 / 28.0 s; the worst fell from 41.5 s to 34.5 s on this push (one read, not a trend). Over the 25 s bar of DL-599 (3) at 1.65: `:84` and `:155` at all three widths (`:178` [mobile] 23.9 s is under it). Over the 30 s budget when projected: `:84` [desktop] 33.3 s, `:155` [mobile] 34.5 s and [desktop] 31.0 s. The phase-line PR (#978, AQP-550's line) is not yet on `master`, so there are no phase lines to read. **Grade, status and route unchanged.**

**Reading set 1, the `master` push `41f021d1` (run 47747242415, #979, docs-only, before the phase-line PR; (7 Dec 2026 UTC; qa-engineer; test plan 0.3.267; CI job logs read with `gh`, nothing run, no local browser, DL-233); draws 0.88 [mobile, shard 1] / 1.09 [tablet, shard 2] / 1.16 [desktop, shard 3], `estimate-cleared` excluded).** Old line numbers. Attempt 1, no time-out: `:84` **15.5 / 16.1 / 19.2 s**, projected to 1.65 **28.9 / 24.4 / 27.4 s**; `:155` **19.9 / 15.9 / 19.2 s**, projected **37.1 / 24.1 / 27.4 s**; `:178` 14.0 / 12.3 / 13.2 s, projected 26.1 / 18.7 / 18.8 s (mobile / tablet / desktop). Over the 25 s bar: `:84` [mobile] and [desktop], `:155` [mobile] and [desktop], `:178` [mobile]; over the 30 s budget when projected: `:155` [mobile] 37.1 s only.

**FIRST PHASE-LINE READING: #978's run of record 47747291197 (head `a4b03024`, squashed as `e2a2670e`; `pull_request`, attempt 1, all jobs success, 705 + 705 + 717 + 705 passed, 0 flaky; recorded 7 Dec 2026 UTC by qa-engineer, test plan 0.3.267; CI job logs read with `gh`, nothing run, DL-233).** **Reading set 1: today's Lead page, before #938 merges.** The lines name head `c5c46d28d2` (GitHub's PR merge ref for `a4b03024`; the run's `headSha` is `a4b03024`, DL-599 note (4) (3)). The three cases moved after the phase-line PR added lines: **`:84` is now `:144` (AC-3, "the press stores a new calculation..."), `:155` is now `:221` (AC-9, "while the request is under way..."), `:178` is now `:250` ("sees no figure state and no Recalculate button...")**. Draws by the DL-599 (4) rule with `estimate-cleared` excluded: **0.66 [mobile, shard 1] / 0.83 [tablet, shard 2] / 0.95 [desktop, shard 3]**, all fast (pairs 666 / 654 / 675). Each line's total equals the case's Playwright time within 0.1 s. Seconds, per phase:

| Case, width | setup | sign-in | page to heading | hydration | press to busy | press to response | response to figures | total |
|---|---|---|---|---|---|---|---|---|
| `:144` [mobile] | 4.1 | 1.2 | 2.6 | 0.1 | n/a | 2.0 | **3.7** | 13.7 |
| `:144` [tablet] | 3.0 | 0.5 | 2.9 | 0.2 | n/a | 2.3 | 2.7 | 11.8 |
| `:144` [desktop] | **9.2** | 2.3 | 2.9 | 0.1 | n/a | 1.3 | **5.7** | 21.6 |
| `:221` [mobile] | 4.1 | 1.9 | 2.1 | 0.2 | 0.7 | 1.7 | 2.1 | 12.8 |
| `:221` [tablet] | 4.0 | 1.3 | 3.3 | 0.2 | 0.3 | 3.2 | 3.1 | 15.4 |
| `:221` [desktop] | 5.1 | 2.2 | 3.5 | 0.1 | 0.4 | 2.6 | 3.8 | 17.8 |
| `:250` [mobile] | 6.1 | n/a | 2.4 (own page open) | n/a | n/a | 0.8 | n/a | 9.5 |
| `:250` [tablet] | 6.1 | n/a | 1.8 (own page open) | n/a | n/a | 0.8 | n/a | 8.8 |
| `:250` [desktop] | **11.0** | n/a | 2.5 (own page open) | n/a | n/a | 1.0 | n/a | 14.5 |

(The "state read" phases are 0.0 s everywhere and are left out. `:250` has no sign-in, hydration or figures phase, and its "page checks" are 0.1 to 0.2 s.) **Projected to 1.65 (case time x 1.65 / draw):** `:144` 34.5 / 23.6 / 37.5 s, `:221` 32.3 / 30.7 / 30.9 s, `:250` 24.0 / 17.4 / 25.4 s (mobile / tablet / desktop). **What the numbers show, no more:** (1) the wait after the 200 ("response to figures", the page's refresh) is 2.1 to 5.7 s and is the **largest single phase of `:144` on [mobile] and [desktop]** after the setup; (2) **setup is the largest phase of `:250` and of `:144` [desktop]**: 11.0 s of 14.5 s and 9.2 s of 21.6 s on the desktop shard 3 (a fixture cost, not the page's), against 6.1 and 3.0 to 4.1 s on the faster shards; (3) the press-to-response (the POST) is 0.8 to 3.2 s. **Reading:** on a fast-draw run (0.66 to 0.95) the projections still exceed the 25 s bar for `:144` and `:221` at every width, so the projection (which scales every phase by the draw) is pessimistic where the setup is the cost and the fixture time does not grow with the page. **QA does not claim a cause**; the cause-first report to master (DL-599 notes (2) and (3)) can use this table. **Normalised to draw 1.0, the desktop totals** are 22.8 s for `:144` here (21.7 s at 0.95), against 20.2 s for `:84` on `def433de` (27.1 s at 1.34): the same size, so the case did not grow between the two reads. Readings from later `master` pushes add to this table and are kept in set 1 until #938 merges.

**Reading rule for the phase-line PR (master, DL-599 note (4) (3); recorded by qa-engineer, 6 Dec 2026).** After #975 a coming PR (AQP-550) prints one line per case (`:84`, `:155`, `:178`) on every run, with five phases and the commit sha. On PR runs the sha is the merge commit, so QA maps it to the branch head through the run id's `headSha`. **Readings before #938 merges measure today's Lead page; readings after it measure 3b's page; QA keeps the two sets apart.** Draws follow the fixed rule in test plan 0.3.262.

## Reading set 2: #980 (DEF-184 step 1), PR run 47751842933, and set 1b: the `master` push 47750315333 (`e2a2670e`) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.271; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
**Two sets, kept apart.** **Set 1b** = the `master` push 47750315333 (`e2a2670e`, #978's squash): the phase lines on a master push, **before** #980. **Set 2** = #980's own PR run 47751842933 (`pull_request`, head `ec6e16ce`, merge ref `29ef44c9`, all five jobs success): the cases with the set-up moved off the Engineer's page. A PR run is not a `master` push, so set 2 is not the closure reading; the first `master` push after #980's squash (`e8c43255`, run 47755553552) was still in progress when this was written and is **unread**. Cases are mapped by title: old `:144` = "the press stores a new calculation" (AC-3) is now `:146`; old `:221` = "while the request is under way..." (AC-9) is now `:223`; old `:250` = "sees no figure state and no Recalculate" (AC-7, the control) is now `:252`. Draws by the DL-599 note (4) rule, spec excluded: **set 2 0.64 [mobile, shard 1] / 1.06 [tablet, shard 2] / 1.32 [desktop, shard 3]**; set 1b 0.98 / 1.36 / 1.33.

**Set 2 phases (seconds, attempt 1, all passed):**

| Case, width | setup | sign-in | page to heading | hydration | press to busy | press to response | response to figures | total (phase line) |
|---|---|---|---|---|---|---|---|---|
| `:146` [mobile] | 1.4 | 0.1 | 1.9 | 0.1 | n/a | 1.2 | 2.0 | 6.8 |
| `:146` [tablet] | 1.4 | 0.2 | 4.9 | 0.1 | n/a | 2.2 | 3.7 | 12.5 |
| `:146` [desktop] | 1.0 | 0.2 | **5.7** | 0.0 | n/a | 1.6 | 4.4 | 13.0 |
| `:223` [mobile] | 1.2 | 1.1 | 1.8 | 0.1 | 0.5 | 1.5 | 3.0 | 9.2 |
| `:223` [tablet] | 1.3 | 1.3 | 3.8 | 0.4 | 0.3 | 2.9 | 3.8 | 13.9 |
| `:223` [desktop] | 1.7 | 0.8 | **7.5** | 0.1 | 0.2 | 2.5 | 4.8 | 17.8 |
| `:252` [mobile] | 5.1 | n/a | 2.3 (own page open) | n/a | n/a | 1.0 | n/a | 8.6 |
| `:252` [tablet] | 5.6 | n/a | 3.7 (own page open) | n/a | n/a | 0.5 | n/a | 10.1 |
| `:252` [desktop] | 6.6 | n/a | 3.9 (own page open) | n/a | n/a | 1.5 | n/a | 12.2 |

**Projected to 1.65 (case time x 1.65 / draw), set 2:** `:146` **17.9 / 19.6 / 16.4 s**, `:223` **24.1 / 21.9 / 22.4 s**, `:252` **22.5 / 15.8 / 15.4 s** (mobile / tablet / desktop). **All nine are under the DL-599 (3) bar of 25 s.** The thinnest margin is `:223` [mobile], 24.1 s (0.9 s under), on the lowest draw of the run (0.64, which inflates it); its raw time is 9.3 s. Raw case times (phase-line totals plus 0.1 s): `:146` 6.9 / 12.6 / 13.1, `:223` 9.3 / 14.1 / 17.9, `:252` 8.7 / 10.2 / 12.3 s: none above 18 s.

**Set 1b (the `master` push `e2a2670e`, same page and fixtures as #978's set 1), for the comparison:** raw `:144` 22.4 / 26.6 / 22.1 s, `:221` 19.9 / 26.9 / 27.6 s, `:250` 14.3 / 17.0 / 17.4 s; projected `:144` 37.8 / 32.3 / 27.3 s, `:221` 33.6 / 32.6 / 34.2 s, `:250` 24.1 / 20.6 / 21.5 s. Set-up in set 1b: `:144` 7.1 / 8.4 / 7.1 s, `:221` 6.0 / 13.6 / 7.6 s, `:250` 8.9 / 12.6 / 13.1 s; "page to heading" 4.4 to 8.2 s; "response to figures" 3.1 to 6.4 s. No time-out, no flaky line on either case.

**Checks of the developer's three claims against the logs:** (1) **set-up on the two changed cases is 1.0 to 1.7 s** in set 2 (1.4, 1.2, 1.4, 1.3, 1.0, 1.7): confirmed (it was 3.0 to 13.6 s in sets 1 and 1b). (2) **the AC-7 `:252` control sets up in 5.1 to 6.6 s** (5.1, 5.6, 6.6): confirmed (8.9 to 13.1 s in set 1b; the control is the case that still builds its fixture the old way, so its fall is run-to-run spread as far as QA can tell). (3) **"page to heading" is the largest desktop phase**: 5.7 s on `:146` and 7.5 s on `:223`: confirmed on desktop; on [mobile] the largest phase of `:146` is "response to figures" (2.0 s against 1.9 s) and of `:223` the same (3.0 s), and on [tablet] `:223` "page to heading" and "response to figures" tie at 3.8 s. **What the figures show, no more:** the set-up cost is gone from the two cases and their raw time fell by 40 to 70 % against set 1b (`:221` [desktop] 27.6 to 17.9 s), part of which is the lower draw of set 2's shards; the page load and the refresh after the 200 are now the whole of it. **What QA does not claim:** that this is the closure reading (it is a PR run), or why the page load is slow on the desktop shard.

## Reading set 3: the **`master`** push 47755553552 (`e8c43255`, #980's squash): closure reading 1 of 2 (7 Dec 2026 UTC; qa-engineer; test plan 0.3.272; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
**Run 47755553552, attempt 1, every job green (705 / 705 / 717 / 705 passed, no flaky, no failed mark).** The page is the same as set 2's (before #938); this is the first `master` push after #980. Cases: `:146` (AC-3), `:223` (AC-9), `:252` (AC-7, the control). Draws (DL-599 note (4), spec excluded): **0.64 [mobile, shard 1] / 0.97 [tablet, shard 2] / 0.85 [desktop, shard 3]** (a fast run; low draws inflate every projection).

| Case, width | setup | sign-in | page to heading | hydration | press to busy | press to response | response to figures | total (phase line) | raw case time | projected to 1.65 |
|---|---|---|---|---|---|---|---|---|---|---|
| `:146` [mobile] | 0.8 | 0.2 | 2.7 | 0.0 | n/a | 1.1 | 2.7 | 7.6 | 7.7 | **19.8** |
| `:146` [tablet] | 1.1 | 0.2 | 3.1 | 0.1 | n/a | 2.2 | 2.2 | 8.9 | 9.1 | **15.5** |
| `:146` [desktop] | 0.7 | 0.2 | 2.6 | 0.1 | n/a | 1.2 | 2.6 | 7.4 | 7.5 | **14.5** |
| `:223` [mobile] | 1.3 | 0.3 | 2.6 | 0.2 | 0.2 | 1.8 | 3.1 | 9.5 | 9.6 | **24.6** |
| `:223` [tablet] | 1.2 | 0.2 | 2.1 | 0.2 | 0.3 | 2.8 | 3.7 | 10.6 | 10.8 | **18.4** |
| `:223` [desktop] | 1.1 | 0.6 | 3.4 | 0.2 | 0.4 | 2.1 | 3.6 | 11.5 | 11.6 | **22.4** |
| `:252` [mobile] | 4.7 | n/a | 1.3 (own page open) | n/a | n/a | 0.2 | n/a | 6.4 | 6.5 | **16.7** |
| `:252` [tablet] | 4.1 | n/a | 2.2 (own page open) | n/a | n/a | 1.2 | n/a | 7.6 | 7.8 | **13.3** |
| `:252` [desktop] | 4.8 | n/a | 1.5 (own page open) | n/a | n/a | 0.5 | n/a | 7.0 | 7.1 | **13.7** |

**Result against DL-608 (7): closure reading 1 of 2 is MET.** All nine cells project at or under 25 s at 1.65; the thinnest is `:223` [mobile], **24.6 s** (0.4 s under; draw 0.64; raw 9.6 s). Set 2 (#980's PR run) had the same cell at 24.1 s. Raw case times are 6.5 to 11.6 s, none above 12 s. The set-up is 0.7 to 1.3 s on the two changed cases and 4.1 to 4.8 s on the control, as in set 2. The reading of the second `master` push, and master's confirmation, are still to come; the phase line stays until then. The "Verified" step below is **not** ticked by QA: master confirms the closure.

## Reading set 4: the `master` push 47768250888 (`97869b2e`, #938 squashed; first push after #938): **closure reading 2 NOT met** (7 Dec 2026 UTC; qa-engineer; test plan 0.3.273; CI job logs read with `gh`, nothing run or re-run, no local browser)
**This is the first push with 3b's Lead page (#938), so it is a different page from sets 2 and 3 (kept apart).** Run 47768250888, attempt 1, all jobs green, two flaky lines elsewhere (see the test plan entry). The cases are now `:150` (AC-3), `:227` (AC-9) and `:256` (AC-7, the control). Draws (DL-599 note (4), spec excluded): **0.76 [mobile, shard 1] / 1.03 [tablet, shard 2] / 0.96 [desktop, shard 3]**.

| Case, width | setup | sign-in | page to heading | hydration | press to busy | press to response | response to figures | total (phase line) | raw case time | projected to 1.65 |
|---|---|---|---|---|---|---|---|---|---|---|
| `:150` [mobile] | 0.9 | 0.6 | 3.1 | 0.1 | n/a | 3.5 | 2.5 | 10.9 | 11.0 | **23.8** |
| `:150` [tablet] | 0.8 | 1.4 | 3.0 | 0.2 | n/a | 1.4 | 2.7 | 9.6 | 9.7 | **15.5** |
| `:150` [desktop] | 0.8 | 0.1 | 3.4 | 0.2 | n/a | 3.6 | 2.5 | 10.7 | 10.8 | **18.6** |
| `:227` [mobile] | 1.9 | 0.9 | 3.3 | 0.4 | 0.4 | 2.0 | **5.2** | 14.2 | 14.4 | **31.1** |
| `:227` [tablet] | 1.6 | 0.8 | 3.8 | 0.8 | 0.3 | 2.5 | 3.7 | 13.7 | 13.8 | **22.0** |
| `:227` [desktop] | 1.2 | 0.9 | 4.6 | 0.1 | 0.5 | 2.5 | 3.1 | 12.9 | 13.0 | **22.3** |
| `:256` [mobile] | 5.0 | n/a | 1.3 (own page open) | n/a | n/a | 0.7 | n/a | 7.2 | 7.3 | **15.8** |
| `:256` [tablet] | 5.2 | n/a | 1.7 (own page open) | n/a | n/a | 1.1 | n/a | 8.1 | 8.2 | **13.1** |
| `:256` [desktop] | 6.4 | n/a | 2.0 (own page open) | n/a | n/a | 1.2 | n/a | 9.8 | 9.9 | **17.0** |

**Result against DL-608 (7): reading 2 is NOT met.** `:227` [mobile] projects **31.1 s, over the 25 s line** (raw 14.4 s, draw 0.76); the other eight cells are at or under 25 s (`:150` [mobile] 23.8 s the next highest). No time-out and no flaky line on the three cases. **What the figures show, no more:** on [mobile] `:227` rose from 9.6 s raw on `e8c43255` (reading 1; 24.6 s projected at draw 0.64) to 14.4 s here; per unit of draw that is 15.0 to 18.9 s (+26 %), so the draw (0.64 to 0.76) explains only part of the rise. The phase that grew most is "response to figures" (3.1 to 5.2 s), then sign-in (0.3 to 0.9 s) and page to heading (2.6 to 3.3 s); set-up is 1.9 s (1.3 s before). `:150` [mobile] rose in the same way (7.7 to 11.0 s raw; 12.0 to 14.5 s per unit of draw), while the control `:256` fell (6.5 to 7.3 s raw; 10.2 to 9.6 s per unit of draw). **Inference (labelled):** the page after #938 is heavier on [mobile] for the two cases that wait for the page and its refresh; QA has not shown it, and the third reading on the next push will show whether it is spread or a one-off (one reading on a fast-draw shard). **Closure:** reading 1 (`e8c43255`) met; reading 2 not met; the count stands at 1 of 2 and master decides whether a reading before #938's page counts, since DL-599's note kept pre- and post-#938 readings apart. DEF-184 is **not closed** by QA.

## Reading
A budget defect in waiting that a slow shard turned into a red. The failing line of `:84` is not an assertion about the page's content but the wait for the refresh after the 200 (`#review-calculate` still present), the same press-then-refresh path that DEF-057's AC-10 case waits on; QA does not claim they share a cause. #970 does not touch the cases. **What QA does not know:** why the refresh is slow on a slow shard (the 12 "destination stream errored" lines are a RISK-031 marker, not shown to be the cause).

## Route (master, DL-591 (3))
Hardening window: a split of each case (the press and the figures apart from the loading skeletons) or a budget fix that waits for the refresh to finish (DL-449 (3) (c)). **Trigger:** an attempt-1 time-out of either case on a `master` push comes to master the same day. QA reads both cases at three widths on every `master` push until the fix. Linked: RISK-031 (the CI runner-load risk; master's DL-591 (4) records its trigger as fired and sets the escalation line).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-550, GitHub #971) | qa-engineer | 2026-12-06 | this record; DL-591 (3) |
| Fixed (a split or a budget fix, in the hardening window) | developer | | |
| Regression test added | developer | | |
| Closure reading 1 of 2 (a `master` push, every case projected at or under 25 s at three widths: DL-608 (7)) | qa-engineer | 2026-12-07 | run 47755553552 (`e8c43255`): max 24.6 s (`:223` [mobile]); section "Reading set 3" |
| Verified (three widths on attempt 1 on a `master` push, each at or below 20 s) | qa-engineer | | |

## Reading set 5: the `master` push 47780251687 (`202c3633`, #987 squashed; RED) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.276; CI job logs read, nothing run): release page, second reading, **NOT met**
Run 47780251687, attempt 1, red (shard 1 failed on `estimate-review-tree-area:616`, not on these cases; see the test plan entry). Cases `:150`, `:227`, `:256`. Draws (shard, spec excluded): **1.08 [mobile, shard 1] / 1.07 [tablet, shard 2] / 1.08 [desktop, shard 3]**. Shard 1 ran about **1.40 times slower per case** than on `97869b2e` (median of 566 paired cases).

| Case, width | setup | sign-in | page to heading | hydration | press to busy | press to response | response to figures | total (phase line) | raw case time | projected to 1.65 |
|---|---|---|---|---|---|---|---|---|---|---|
| `:150` [mobile] | 1.2 | 0.3 | 4.5 | 0.3 | n/a | 2.8 | 3.2 | 12.3 | 12.4 | **19.0** |
| `:150` [tablet] | 0.9 | 0.2 | 3.8 | 0.2 | n/a | 2.6 | 2.2 | 10.1 | 10.2 | **15.8** |
| `:150` [desktop] | 1.0 | 0.2 | 3.3 | 0.3 | n/a | 2.1 | 4.2 | 11.1 | 11.2 | **17.1** |
| `:227` [mobile] | 3.0 | 0.3 | 4.4 | 0.3 | 0.5 | 4.2 | **5.3** | 18.1 | 18.2 | **27.9** |
| `:227` [tablet] | 1.1 | 0.2 | 2.9 | 0.4 | 0.3 | 1.8 | 3.3 | 10.2 | 10.3 | **16.0** |
| `:227` [desktop] | 1.8 | 0.6 | 5.1 | 0.7 | 0.4 | 2.6 | 4.9 | 16.2 | 16.3 | **24.9** |
| `:256` [mobile] | 6.7 | n/a | 3.8 (own page open) | n/a | n/a | 0.9 | n/a | 11.7 | 11.9 | **18.2** |
| `:256` [tablet] | 7.8 | n/a | 3.0 (own page open) | n/a | n/a | 1.4 | n/a | 12.3 | 12.4 | **19.2** |
| `:256` [desktop] | 7.9 | n/a | 1.5 (own page open) | n/a | n/a | 1.4 | n/a | 10.9 | 11.1 | **16.9** |

**Result: reading 2 on the release page is NOT met:** `:227` [mobile] projects **27.9 s** (over 25 s); the other eight cells are at or under 25 s (`:227` [desktop] 24.9 s). Per unit of draw `:227` [mobile] is 16.9 s (18.9 s on `97869b2e`, 15.0 s on `e8c43255`); the "response to figures" wait is 5.3 s (5.2 s, then 3.1 s). **The closure count stays 0 of 2.** No time-out and no flaky line on the three cases. The read-only cause step of DL-616 (c) now has two readings on 3b's page (`97869b2e`, `202c3633`); the "before" readings are `e2a2670e` and `e8c43255`.

## Closure count restarted (7 Dec 2026 UTC; qa-engineer; test plan 0.3.274; master's DL-616 (c))
Reading 1 (`e8c43255`, set 3) was of the page **before** #938, so under DL-599 note (3)'s before/after point it **no longer counts** toward closure. Closure needs **two `master` push readings of the release page** (3b's page, from `97869b2e`), each with every case at or under 25 s projected at three widths. **Count: 0 of 2.** Reading set 4 (`97869b2e`, `:227` [mobile] 31.1 s) is the first release-page reading and is not met. Master also authorised a read-only cause step on the Lead's refresh after the 200 on 3b's page (per-unit-of-draw comparison of "response to figures" and "page to heading", at least two readings each side), so the next `master` push is awaited; no budget, `slow()` or assertion change; any product cut counts against DL-613's 197,000 B.

## Note (7 Dec 2026 UTC; qa-engineer; test plan 0.3.277; DL-618 (c))
Master re-ran the failed jobs of run 47780251687 (`202c3633` being the tip). Its **attempt 2 is a shard-speed reading only: DEF-184's closure count (0 of 2 on the release page) does not move on it**, and RISK-031 stays 0 of 2. The new test-budget defect **DEF-189** (`estimate-review-tree-area:616` [mobile]) is of DEF-184's class and its fix runs ahead of the DEF-184 cause step.

## Reading set 6: the `master` push 47817520503 (`3098c9ec`, #991 squashed; attempt 1; Windows package 47817520297 `success`): release page, closure reading 1 of 2 MET (7 Dec 2026 UTC; qa-engineer; test plan 0.3.282; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
shard draws (DL-599 (4) rule, spec under study excluded, against `bb719000`): shard 1 **0.943**, shard 2 **1.024**, shard 3 **1.000**, shard 4 **1.043**. All three cases passed attempt 1 at all three widths; no failed and no flaky line in the run. Raw / projected to 1.65 (raw x 1.65 / draw) [mobile / tablet / desktop]: **`estimate-cleared.spec.ts:150` (AC-3)** 11.5 / 9.8 / 9.5 s, **20.1 / 15.8 / 15.7 s**; **`:227` (AC-9)** 13.3 / 11.3 / 14.6 s, **23.3 / 18.2 / 24.1 s**; **`:256` (AC-7, control)** 12.7 / 10.9 / 7.9 s, **22.2 / 17.6 / 13.0 s**. **Every case at every width is at or under 25 s projected** (the highest 24.1 s, `:227` [desktop]). This is the **first reading of the release page (3b's page, from `97869b2e`) that meets the rule: the closure count is 1 of 2** (reading sets 4 and 5 were not met; set 3 was of the pre-#938 page). A second `master` push meeting it closes the record (DL-608, DL-616 (c)). The read-only cause step of DL-616 (c) is not changed by this reading.

## DEF-187's projected readings (master's DL-627 (2)): moved to this list, ungraded (7 Dec 2026 UTC; qa-engineer; test plan 0.3.283; records only, CI job logs read with `gh`, nothing run, no local browser, DL-233)
From the `master` push 47817520503 (`3098c9ec`; raw x 1.65 / draw; shard draws 0.943 / 1.024 / 1.000 / 1.043), [mobile] / [tablet] / [desktop]: `estimate-treatments.spec.ts:165` raw 18.0 / 11.4 / 9.8 s, **31.5 / 18.4 / 15.5 s** projected; `:220` raw 19.1 / 19.7 / 12.8 s, **33.4 / 31.7 / 20.2 s**; `remove-price.spec.ts:256` raw 13.4 / 13.3 / 14.9 s, 21.6 / 21.9 / 23.6 s. QA records them with each `master` push until G8 (DL-618 (e) practice). A new DEF only if raw reaches 20 s (master's DL-627 (2)). DEF-187 is closed.

## Cause-step note and §9 (3) performance-review material (master's DL-628) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.285; records only)
`leave-guard-history.spec.ts` c2 (`:250`) and u2 (`:454`) [mobile], raw per unit of draw before and after #938 (DEF-191's file has the table): c2 **+10 %** (mean of the last two before against the three after; +6 % on the medians, +15 % against all four before), u2 **+11 %** (+16 %, +16 %). Kept as data, not a hold: the three post-#938 pushes run identical product code and spread 26 % (c2) and 43 % (u2) per draw; c2 was already 25.9 s raw at draw 1.000 on `def433de`, before #938. Four-push "before" means (the product-trigger base of DL-628): **c2 23.7, u2 21.7**.

## The RED `master` push 47825541076 (`0ca34666`), attempt 1: `estimate-cleared` readings; the count does not move (7 Dec 2026 UTC; qa-engineer; test plan 0.3.286; read from CI job logs with `gh`, nothing run, no local browser, DL-233; placed per master's DL-630 (c), grades unchanged)
`estimate-cleared.spec.ts`, attempt 1, raw and projected (raw x 1.65 / draw; draws 1.14 [mobile, shard 1], 1.29 [tablet, shard 2], 1.12 [desktop, shard 3]): `:150` 15.0 / 10.0 / 11.2 s, **21.8** / 12.8 / 16.6 s; **`:227` 19.1 / 20.5 / 14.5 s, 27.7 / 26.1 / 21.4 s**; `:256` 12.2 / 14.7 / 9.1 s, 17.7 / 18.7 / 13.5 s. **`:227` is over 25 s projected at [mobile] and [tablet]** (draws above 0.9, so no exemption). The closure count is **1 of 2 and does not move** on this push (it is not a clean push; DL-630 (a): attempt 2 does not move it either). **DEF-187's cases (a new DEF only if raw reaches 20 s, DL-627 (2)):** `estimate-treatments:165` 16.3 / 18.3 / 10.7 s raw; **`:220` 21.3 s [mobile]** (shard 1, draw 1.14) / 18.7 / 15.3; **`remove-price:256` 22.4 s [mobile]** (shard 2, draw 1.29) / 18.2 / 12.7 s; projected `:220` 30.9 / 23.8 / 23.8 s, `:165` 23.6 / 23.3 / 16.6 s, `remove-price:256` 28.6 / 26.9 / 19.7 s. Two readings at or over 20 s raw, at draws 1.14 and 1.29 (about 18.7 and 17.4 s per unit of draw); **nothing filed, for master's reading.** Other projected readings recorded ungraded: `estimate-review:116` [mobile] 29.6 s raw, 42.9 s projected (0.4 s under the time-out), `:198` 32.3 / 25.4 / 21.3 s; `estimate-tree-names:425` 30.2 / 22.3 / 23.1 s.

## Cause step activated by DL-632 (4): the two [mobile] files before and after #938, from CI logs only (7 Dec 2026 UTC; qa-engineer; test plan 0.3.287; read only: job logs of eight `master` push runs read with `gh`, nothing run, no local browser, no product change; figures for master)
**What the logs carry.** Per-case wall time for every case of every run. **Phase lines (setup, sign-in, page to heading, press to response, response to figures) exist for `estimate-cleared` only** ([AQP-550 estimate-cleared] lines, from `e2a2670e` on; the pushes before it have none), and `[AQP-4xx step timing]` lines exist for other specs. **`estimate-warning` and `leave-guard-history` print no phase or step line, so the Lead's refresh and the review page's load cannot be split out per case from the logs.** What follows is what the logs can give: per-case time per unit of draw before and after #938, and the phase lines of the one file that has them. Method: per case, raw time divided by the shard's draw for that push (DL-599 (4), against `bb719000`, the three files excluded from the draw); [mobile], shard 1; cases matched by file and title (the lines moved); **before = `def433de`, `41f021d1`, `e2a2670e`, `e8c43255` (draws 1.00, 0.89, 0.98, 0.64); after = `97869b2e`, `202c3633`, `3098c9ec` and `0ca34666` attempt 1, passes only (draws 0.76, 1.07, 0.94, 1.14).** Two of the eight draws are under 0.8, where per-draw figures overstate the cases with a fixed part (DL-623 (2)); the means below are of per-draw seconds.
**(1) `leave-guard-history` [mobile], 51 cases: +3 % in total per unit of draw across #938** (775 s before, 796 s after, summed over the cases; mean of the per-case changes +1.8 %, median +1.0 %; 29 cases rose, 22 fell). The 40 cases of 10 s or more per draw: mean +2.3 %. The three cases that rose 20 % or more are small or short: `:333` +31 % (2.6 to 3.4 s), `:1292` +25 % (12.5 to 15.7 s), `:711` +20 % (5.1 to 6.2 s). The failing and near-budget cases: **c1 `:223` 22.5 to 22.4 s (0 %), c1 `:238` 25.7 to 24.6 s (-4 %), DL-434 `:997` 22.8 to 25.0 s (+10 %), c2 `:250` 23.6 to 27.2 s (+15 %), u2 `:454` 21.6 to 25.2 s (+16 %), `:1279` +16 %, `:837` +15 %, `:1259` +14 %.** The two cases that rise 15 % or more by a margin (c2, u2) are DL-628's, already recorded (+10 to +16 %); the c1 pair, in the same file and the same kind of sequence, does not rise. **No product cost shows at file level.** (The `0ca34666` failures are not in the after mean, which lowers it a little: c1, c2 and `:997` ran to 30 s there at draw 1.14, 26 to 27 s per draw.)
**(2) `estimate-warning` [mobile], 9 cases: +15 % in total per unit of draw across #938** (167 s before, 192 s after; per case: `:63` 16.8 to 21.6 s (+29 %), `:90` 17.9 to 21.6 (+21 %), `:99` 18.5 to 22.0 (+19 %), `:156` 18.6 to 21.5 (+16 %), `:145` 17.3 to 19.9 (+15 %), `:211` 19.8 to 22.2 (+12 %), `:80` 17.5 to 19.4 (+11 %), `:117` 20.0 to 22.1 (+11 %), `:181` 21.0 to 21.9 (+4 %)). This is the Engineer's page, which #938 reached through `parts-tree-area.tsx`, `part-fields.tsx`, `leave-guard.tsx`, `tree-column.tsx` and `row-press.ts` (the diff of `97869b2e`), so it is not an untouched control; every case rose, 4 to 29 %, with no case over 29 %. The two draws under 0.8 are in the "before" set (0.64) and the "after" set (0.76). Not a 30 % rise by any case or in total.
**(3) `estimate-cleared` phase lines (the only file that has them), [mobile] / [tablet] / [desktop], seconds per unit of draw, attempt 1, before (`e2a2670e`, `e8c43255`: 2 readings) to after (4 readings: `97869b2e`, `202c3633`, `3098c9ec`, `0ca34666`):** **page to heading** (the review page's load): "the press stores a new calculation" 4.4 to 4.7 (+7 %) / 3.5 to 3.3 (-6 %) / 3.2 to 3.2 (0 %); "while the request is under way" 4.3 to 4.5 (+4 %) / 2.7 to 3.8 (+40 %) / 5.1 to 3.9 (-23 %). **Press to response** (the Lead's Calculate request): 2.8 to 2.6 (-4 %) / 3.0 to 1.7 (-42 %) / 2.4 to 2.5 (+1 %) and 2.7 to 2.9 (+9 %) / 2.3 to 2.3 (-2 %) / 2.4 to 2.6 (+5 %). **Response to figures** (the refresh after the 200): 4.6 to 2.9 (-38 %) / 3.5 to 2.5 (-29 %) / 2.7 to 3.0 (+11 %) and 4.2 to 4.6 (+10 %) / 3.1 to 3.3 (+6 %) / 4.0 to 3.7 (-8 %). Whole case: -27 %, -38 %, -19 % and -6 %, -19 %, -18 % (the set-up cut of #980 sits in the "after" side: set-up 4.3 to 1.3 s and 3.6 to 0.7 s on the first case). **The three phases show no consistent rise across #938 at any width** (page to heading -23 to +40 %, press to response -42 to +42 % (the +42 and +31 % are sub-second readings, 0.7 to 0.9 s and 0.6 to 0.8 s, of the third case, which has no page-load phase), response to figures -38 to +11 %, on two readings before); the earlier read of `:227` [mobile] (+26 % per unit of draw, DEF-184's own note) is one case in this table's range.
**(4) What the logs cannot say, and what would.** They cannot split the refresh from the page load in `estimate-warning` or `leave-guard-history`. **Reading:** nothing in the logs shows a product cost from #938 at file level in either file (+3 % and +15 %, against failing cases that did not rise, c1 and `:997`, or rose 10 to 16 %, c2 and u2). That is not a clearance of the row-link path: the TIMING-TEMP phase lines the next PRs may carry (DL-631 (b): the start and end of the hook and the case) would give the first per-case split of set-up, refresh and tested sequence for `leave-guard-history`; a phase line for "refresh after save" and "review page load" would need master's word, as the allowed lines write only start and end timestamps. No product change is proposed or implied.

## Reading set 7: the `master` push 47848004901 (`e20c4687`, #994 squashed; attempt 1; `success`; Windows package 47848004949 `success`): release page, closure reading 2 of 2 **NOT met**; the count stays 1 of 2 (7 Dec 2026 UTC; qa-engineer; test plan 0.3.288; CI job logs of run 47848004901 read with `gh`, nothing run or re-run, no local browser, DL-233)
draws against `bb719000` (DL-599 (4); `leave-guard-history` excluded as the spec under study; all-matched figures within 0.002): shard 1 **0.972**, shard 2 **1.077**, shard 3 **1.042**, shard 4 **1.037**. All three cases passed attempt 1 at all three widths; no failed or flaky line in the run. Raw / norm to draw 1.0 / projected to 1.65, [mobile] (shard 1) / [tablet] (shard 2) / [desktop] (shard 3): **`estimate-cleared.spec.ts:150` (AC-3)** 11.2 / 12.0 / 11.7 s raw, **19.0 / 18.4 / 18.5 s**; **`:227` (AC-9)** 15.4 / 15.2 / 13.2 s raw, **26.1 / 23.3 / 20.9 s**; **`:256` (AC-7, control)** 11.3 / 8.9 / 9.5 s raw, **19.2 / 13.6 / 15.0 s**. **`:227` [mobile] projects 26.1 s, over the 25 s line, at a draw of 0.972 (above 0.9, so DL-623 (2) gives no exemption); the other eight cells are at or under 25 s.** DL-608 (7) needs every case at every width at or under 25 s on the push, so **reading 2 is not met and the closure count stays 1 of 2** (reading set 6 on `3098c9ec` is still the one met reading). `:227` [mobile] was 23.3 s on `3098c9ec`: 13.3 s raw at 0.943, 14.1 per unit of draw, now 15.4 s at 0.972, 15.8 per unit (+12 %). Its phase line ([mobile], attempt 1): setup 1.3, sign-in 0.7, **page to heading 6.1**, hydration 0.1, press to busy 0.2, **press to response 3.4, response to figures 3.2**, total 15.2 s (no earlier phase line of this case on a `master` push is compared here, so no phase is named for the rise). In the same push the other long [mobile] cases are 7 to 12 % above their `3098c9ec` level per unit of draw (the fourth split case of `estimate-review-tree-area`, c1, DL-434), while c2, u2 and `estimate-warning` are below it. QA states no cause. The cause step stays as DL-632 (4) set it.
