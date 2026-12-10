# DEF-211: `approve.spec.ts:319` [desktop] (the case DEF-209 closed) failed attempt 1 on `master` push `88f44441` and passed on retry: the total was read as an empty string (`toHaveValue` Expected `""`, Received `"16889808.07"`); cites DEF-209; provisional Sev-3, P2, type Test, product NOT excluded

> **Logged 2026-12-10 UTC by qa-engineer**, same day, under master's DL-695 ("a later empty-total read opens a NEW DEF citing DEF-209; it does not reopen DEF-209"). Read only: the CI job log of run 48449399058 streamed, none saved; nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only. Master grades.**

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.06 (AQP-323, Approve and lock, SCR-08), AC-1 (the dialog opens with the field set to the calculated total). **No AC is shown to fail:** the field held the right value (16889808.07); the test's expected value was empty |
| Severity | **Sev-3 Moderate, provisional.** Attempt 1 only, assertion mode, the retry passed |
| Priority | **P2** (Jira High): a closed defect's signature recurring on a `master` push. Not a both-attempts failure, so DL-697's freeze trigger does not apply; DL-660: an assertion-mode attempt-1 failure does not break "clean" but is logged on its DEF |
| Type | **Test; product NOT excluded.** The test read an empty figure after a wait that had passed; if the figure really was hidden for a moment, a person reading the BL tile at that moment would see it blank (the `first.pending` question of DL-693 and DL-696) |
| Status | **New / Open (2026-12-10).** DEF-209 (AQP-577, #1065) stays Verified and CLOSED (DL-695) |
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
