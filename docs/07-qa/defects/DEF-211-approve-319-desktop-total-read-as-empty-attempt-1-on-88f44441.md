# DEF-211: `approve.spec.ts:319` [desktop] (the case DEF-209 closed) failed attempt 1 on `master` push `88f44441` and passed on retry: the total was read as an empty string (`toHaveValue` Expected `""`, Received `"16889808.07"`); cites DEF-209; provisional Sev-3, P2, type Test, product NOT excluded

> **Logged 2026-12-10 UTC by qa-engineer**, same day, under master's DL-695 ("a later empty-total read opens a NEW DEF citing DEF-209; it does not reopen DEF-209"). Read only: the CI job log of run 48449399058 streamed, none saved; nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only. Master grades.**

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.06 (AQP-323, Approve and lock, SCR-08), AC-1 (the dialog opens with the field set to the calculated total). **No AC is shown to fail:** the field held the right value (16889808.07); the test's expected value was empty |
| Severity | **Sev-3 Moderate / P2 (Jira High); PRODUCT since DL-707 (QLT-G8-01, #1089; fix #1091, not merged when read).** Attempt 1 only, assertion mode, the retry passed. See the last section |
| Priority | **P2** (Jira High): a closed defect's signature recurring on a `master` push. Not a both-attempts failure, so DL-697's freeze trigger does not apply; DL-660: an assertion-mode attempt-1 failure does not break "clean" but is logged on its DEF |
| Type | **Product (DL-707, 10 Dec 2026); the reading below is the original "Test; product NOT excluded".** The test read an empty figure after a wait that had passed; if the figure really was hidden for a moment, a person reading the BL tile at that moment would see it blank (the `first.pending` question of DL-693 and DL-696) |
| Status | **Verified and CLOSED (2026-12-10, master, DL-722): 2 of 2** (`e441cb92`, CI 48479376588, then `4a9b59d3`, CI 48483669879; `approve:322` and `:590` attempt 1 at three widths on both). Jira AQP-579 Done (comment 14646). **GitHub #1087: the close and the comment were refused with 403 "Resource not accessible by personal access token" on 10 Dec 2026; #1087 is still open and goes to master (PARTIAL).** Earlier: New / Open (2026-12-10). DEF-209 (AQP-577, #1065) stays Verified and CLOSED (DL-695) |
| Found by / run | CI, `master` push `88f44441` (#1083's squash), run 48449399058 (`success` overall), shard 4 of 5 [desktop] (job 148821390967), attempt 1 at 01:38:33Z (test 142), retry passed |
| Jira / GitHub | [AQP-579](https://sankumar76.atlassian.net/browse/AQP-579) (Bug; labels `ai-delivery`, `aiid-DEF-211`, `agent-qa-engineer`, `bug`, `sev-3`, `product-not-excluded`, `final-review`) / [#1087](https://github.com/sankumar76/Accucut-Quotation/issues/1087) (labels `bug`, `sev-3`, `ai-delivery`, `final-review`), cross-linked. Cites AQP-577 / #1065 (DEF-209). Searched first: JQL on `aiid-DEF-211` and `aiid-DEF-209`: only DEF-209 (closed) |
| Environment | GitHub-hosted runner, `Stage 12: E2E (shard 4 of 5)`, Playwright Chromium, project `desktop`, `next dev` |

## What failed (run 48449399058, shard 4: 1 flaky, 582 passed, 21 skipped, 17.3 min; [desktop] draw 0.742, [tablet] 0.688)
| Attempt | Time | Failed at | Assertion |
|---|---|---|---|
| 1 (test 142, 01:38:33Z) | 15.8 s | `approve.spec.ts:334` | `expect(getByRole('dialog', { name: 'Approve and lock' }).locator('#approve-price')).toHaveValue(total)`: Expected `""`, Received `"16889808.07"`, 15 s, 33 polls (the input held `value="16889808.07"` all along) |
| Retry | 0.92 s | | passed |
Assertion mode: **0 `Test timeout of`.** `total` is what `totalOnTheTile` returned: `tiles(page).getByText(RUPEES).first()`, then `await expect(figure).toBeVisible()` (the DEF-209 wait), then **one** `figure.innerText()`. It returned an empty string after the wait passed.

## Same push and nearby readings
`:319` passed attempt 1 at [mobile] (1.1 s) and [tablet] (1.1 s); the other caller of `totalOnTheTile`, `:587`, passed attempt 1 at three widths ([desktop] 3.2 s, [mobile] 5.4 s, [tablet] 3.9 s). On `02242e95` (CI 48443646461), `:319` passed attempt 1 at all three widths (778 ms to 1.1 s). DEF-209's closing readings (`1e7ddb09`, `bf40bb4f`, `0a3266f2`) were all (a) or (d). **The `[AQP-577]` print was removed by #1080 (DL-696), so there is no busy or visibility reading for this failure.**

## Hypothesis (not a finding; cause step owed)
`innerText` of a `visibility: hidden` element is empty (DL-673). `figure-tiles.tsx:62` hides the figure while any `[aria-busy=true]` element is inside `group/review`. DEF-209's (b) readings (computed `hidden`, busy 0, cleared within 1.2 to 1.4 s of the heading, on four PR runs and once on a `master` push) show that a busy element can appear and clear within milliseconds. **If one appeared after the `toBeVisible` check passed and before the single `innerText` read, the read returns an empty string.** The wait cannot close that gap, because the read is a separate step from the visibility check. That would make the cause a test race on a real product moment (the totals blank for a moment), which is the `first.pending` question already on the final-review list (reviewer-quality names it; the ux-expert decides whether the brief skeleton is acceptable or the hide selector should be narrowed to AC-9's recalculation button). Another reading is possible (the figure's text node empty while visible); nothing in the log tells them apart.

## Route (proposed; master rules)
1. Master grades and says whether this joins DEF-209's final-review question or needs its own fix lane before G8.
2. A cause step needs the busy element named: a test-only PR that reads the figure with a retrying assertion (`expect(figure).toHaveText(RUPEES)` then read) would close the gap in the test, but is a test change for master to order; or, if the print is wanted back, a narrowly scoped one. QA proposes no change itself.
3. A second occurrence at any width is reported to master the same day. A both-attempts failure on a `master` push is DL-697's freeze trigger only for `:547`/`:579` (DEF-210); for this case it is graded on its own.

## Readings on `28c69084` and `c16257db`; regrade to PRODUCT (DL-704, DL-707, DL-708) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.339; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan: shard-width median ratio against baseline run 47597107820)
**Grade (master, DL-707 as relayed).** DEF-211 is a PRODUCT defect, Sev-3, P2: cause QLT-G8-01 (GitHub #1089), the hide selector at `figure-tiles.tsx:62-63` hides the tile on any `aria-busy` in the review root, so a busy element elsewhere blanks the total for a moment. Fix: #1091 (not merged when read). A DEF-211-shaped failure (`toHaveValue` against an empty total) goes under this record. **The two-push count starts only after #1091's squash (DL-708); the two pushes below do not count.**

| Push | Unit | [desktop] | [tablet] | [mobile] | Attempt |
|------|------|-----------|----------|----------|---------|
| `28c69084` | `approve.spec.ts:319` | 1.9 s (draw 0.818) | 0.87 s (0.722) | 1.4 s (0.802) | 1 at all three |
| `28c69084` | `approve.spec.ts:587` | 4.2 s | 4.1 s | 7.4 s | 1 at all three |
| `c16257db` | `approve.spec.ts:320` (+1 line) | 2.5 s (0.977) | 2.5 s (1.000) | 0.97 s (0.625) | 1 at all three |
| `c16257db` | `approve.spec.ts:588` | 5.2 s | 7.0 s | 5.3 s | 1 at all three |

No empty-total failure on either push. Two passing readings against a fix that is not merged say nothing about the fix.

## Reading on `20e0d6a4` (CI 48472083674), #1088's squash (10 Dec 2026 UTC; qa-engineer; test plan 0.3.340; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
`approve.spec.ts:322` (the DEF-211 case; +3 lines since `28c69084`, #1088's test-side poll fix) passed attempt 1 at all three widths: [desktop] 2.0 s, [tablet] 0.76 s, [mobile] 0.63 s; `:590` 5.9 / 2.7 / 7.6 s. No empty-total failure. **Not counted:** DL-708 starts the two-push count after #1091's squash, and #1091 has not squashed (master is at `20e0d6a4`).

## DL-708 count: 1 of 2 on `e441cb92` (CI 48479376588, H1) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.341; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
`e441cb92` is #1091's squash, the first `master` push at or after the fix, so DL-717 (4) starts the count here. `approve.spec.ts:322` passed attempt 1 at all three widths: [desktop] 1.6 s (shard 4, draw 1.02), [tablet] 1.4 s (0.786), [mobile] 0.39 s (0.518); `:590` 5.2 / 4.1 / 4.6 s. No empty-total failure. The push is clean under DL-704. **Count: 1 of 2**; the second clean `master` push with both cases on attempt 1 at three widths closes it. (`cfa639c6`, before the fix, read 1.1 to 2.0 s on `:322` and 2.6 to 5.4 s on `:590`; it does not count.)

## DL-708 count: 2 of 2 on frozen head `4a9b59d3` (CI 48483669879) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.342; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
`4a9b59d3` is #1092's squash, the second `master` push at or after the fix (#1091, `e441cb92`, was the first). `approve.spec.ts:322` passed attempt 1 at all three widths: [desktop] 0.79 s, [tablet] 1.1 s, [mobile] 1.4 s; `:590` 3.3 / 2.4 / 4.5 s. No empty-total failure; the push is clean under DL-704 (2,931 passed, 0 flaky, 0 failed, 0 `Test timeout of`). **Count: 2 of 2** (`e441cb92` then `4a9b59d3`, consecutive). QA reports the count to master, who rules on the close (DL-717 (4)); the status above stays as it is until that ruling.
