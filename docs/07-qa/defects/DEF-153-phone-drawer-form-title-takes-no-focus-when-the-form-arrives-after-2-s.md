# DEF-153: on a phone the form title takes no focus when a row's form arrives after about 2 s (`focusFormTitleWhenPresent` gives up); `estimate-tree-names.spec.ts:510` [mobile] failed both attempts on #854's run 46237932496 (Product, accessibility; Sev-3; hardening window; Jira AQP-509, GitHub #856)

| Field | Value |
|-------|-------|
| Story / AC | AQP-490 (DEF-133): a tap on a row in the phone drawer closes the drawer and shows that row's form, and the focus goes to the form's title (UX ruling 2026-11-26 item 3 point 7). The case that guards it: `tests/e2e/estimate-tree-names.spec.ts` "DEF-133: a press on a row in the phone drawer ..." (`:510` at `e67ec7ee`, `:499` before) |
| Severity | **Sev-3 Moderate** (DL-497 note (5)). Nothing is lost and the form shows; a screen reader is not told which part opened, and the guarded case is red under a slow read |
| Priority | P3; hardening window; **blocks no PR** (DL-497 note (5)) |
| Type | **Product (accessibility)**. First logged 29 Nov as "type undetermined, product not excluded" (DL-497 (3)); re-typed by master the same day on QA's traced run |
| Status | **CLOSED, VERIFIED 2026-11-29 on `master` `e92324bc` (#858; CI 46280516015): `estimate-tree-names:512` (the old `:510`) [mobile] passed attempt 1 (4.5 s) and the new DEF-153 case `:543` passed attempt 1 at all three widths (6.6, 5.9, 6.2 s); GitHub #856 closed (state_reason completed, 16:20Z, with a comment naming CI run 46280516015), Jira AQP-509 Done. (The run is red only because shard 1 hit the 30-minute cap, 613 cases read, none failed; the DEF-153 cases ran at all three widths. DL-505 (4) allowed the close once the close condition below was met.) Close condition checked 2026-11-29, evening (test plan 0.3.187): (a) the fix PR's run 46270895814, head `2d02930b`, attempt 1 (shard jobs 141371335645, 141371335656, 141371335399): `:512` [mobile] 3.9 s, [tablet] 0.2 s, [desktop] 0.3 s and the new `:543` 6.2 / 8.6 / 6.5 s, all passing attempt 1 (attempt 1's shards 2 and 4 were red on other cases, not these); (b) the next `master` push `e92324bc`: `:512` [mobile] 4.5 s and `:543` 6.6 / 5.9 / 6.2 s, attempt 1. Also read: the push before it, `d5b2f8fc`, `:510` [mobile] 1.9 s (pre-fix, passing). No recurrence.** Earlier: **Open, 2026-11-29. Fix (master's wording, DL-497 note (5)): focus the title when the form actually arrives, with no 2 s cap, only for an open the person asked for.** Re-run proof: `:510` [mobile] attempt 1 on the fix PR's run and the next `master` push |
| Jira / GitHub | [AQP-509](https://sankumar76.atlassian.net/browse/AQP-509) / [#856](https://github.com/sankumar76/Accucut-Quotation/issues/856) (labels bug, sev-3, ai-delivery; Jira also aiid-DEF-153, agent-qa-engineer, product, accessibility, hardening-window); Jira "relates to" AQP-506 (DEF-149, #845) and AQP-490 (DEF-133). Searched first: JQL on `aiid-DEF-153`, 'estimate-tree-names' and 'phone drawer', and a GitHub search: nothing open |
| Found by / date | CI (PR #854, shard 1); logged by qa-engineer, 2026-11-29; cause found by QA's local traced run the same day |
| Build / commit | `master` `e67ec7ee` (#845) and earlier: the same error is on `master` push `e0153858` (27 Nov, attempt 1) and on `51502650` (pre-#845) in QA's local run |
| Environment | CI (`next dev`, shard 1, [mobile] 360 x 800) and QA's local rig: Chromium 360 x 800 with touch, `next dev` on port 3741, QA's own database (`qa152m-db`, port 3740), one worker, trace on; invented data only |

## What failed
PR #854 (AQP-506, four text constants moved between two files; head `e495752a`, 0 behind `master` `e67ec7ee`), CI run **46237932496**, shard 1: `:510` [mobile] failed on attempt 1 (07:43:28Z, 18.3 s) and on its retry (07:44:47Z, 19.9 s). The shard ran on to test 633 of about 647 and was cancelled by the 30-minute job limit (30 m 16 s) before the list reporter printed the errors. #854 cannot reach the tree or the drawer (DL-497).

## Steps to reproduce (QA, local, `master` `e67ec7ee`)
1. `qa-u2` worktree at `e67ec7ee`; `qa152m-db` started; `E2E_DEV_PORT=3741`; a copy of the repo's `mobile` project without its sign-in state (Chromium 360 x 800, touch), `playwright.def133.config.ts` (scratch, not committed), one worker, no retry, `--trace on`.
2. `npx playwright test tests/e2e/estimate-tree-names.spec.ts --project=mobile --repeat-each=5 -g DEF-133`.

## Expected result
After a press on row 1.2 in the phone drawer: the drawer closes, row 1.2's form shows, and `#part-form-title` has the focus (the case's `toBeFocused`).

## Actual result
`e67ec7ee` x5: **3 passed, 2 failed** (repeats 0 and 3). The error is the CI's: `expect(locator).toBeFocused() failed`, locator `form[data-part-form] #part-form-title`, **Received: inactive** after 15 s (33 polls). At the failure the page shows the drawer closed and "1.2 · XP-1101" in the form; no field has the focus.

## Evidence (QA's traces)
| Run | Press to title text '1.2' | Row's data read `GET /api/v1/estimates/<id>/nodes/<nodeId>` |
|-----|--------------------------|-----------------------------------------------------------|
| `e67ec7ee` repeat 0 (red, first run after the dev server started) | **7.2 s** | not read |
| `e67ec7ee` repeat 3 (red, warm server) | **10.5 s** | **7.98 s** (its twin 2.67 s) |
| `e67ec7ee` repeat 1 (green) | 0.5 s, focused after 24 ms | 0.18 s (twin 0.36 s) |
| `51502650` (pre-#845) repeat 0 (red) | **7.4 s** | not read |
The row-data answer is slow (about 8 s) in the reds. The drawer closes at once in every run.

## Cause (code read at `e67ec7ee`)
`src/components/features/estimate-workspace/focus-field.ts`, `focusFormTitleWhenPresent` (AQP-490): after a tap it looks for the part's form title every 50 ms, up to 40 times (`MAX_ATTEMPTS`, about 2 s), and then gives up quietly. When the form arrives later than that, the title never takes the focus: the person gets the form with the focus where it was, and a screen reader is not told which part opened. The fields were not held and the form did show, so this is not DL-497's "fields stayed held" branch.

## Is it #845's? (DL-497 (3) pre-ruled question)
**No evidence of it.** The same signature is on `master` at `e0153858` (27 Nov, the day the case was added, attempt 1 red, green on retry, 17.9 s) and on `51502650` (pre-#845) in QA's local run: **pre-#845 x5 = 4 passed, 1 failed; `e67ec7ee` x5 = 3 passed, 2 failed**: not clearly better before #845 (small numbers). The slow read is the row's own data request, in which no #845 hold or refresh is involved (no row write was in flight in the case).

## History of the case at [mobile], attempt 1 (CI job logs)
Since 24 Nov: 29 readings in the logs read (the case was `:499` until renumbered): **1 red** (`master` push `e0153858`, run 45955676822, 27 Nov), 28 passes at 1.5 to 4.8 s. Since `e67ec7ee`: `master` push 3.2 s; #811 runs 46224967081 (1.5 s), 46232024834 (4.3 s), 46234482518 (2.7 s), 46238797572 (2.5 s): pass; #854's run 46237932496: red on both attempts. At [tablet] and [desktop] the case takes 0.2 to 0.5 s (it returns at once). `:423` [mobile] in the same spec was flaky in #845's run 46154368631 (round 11).

**Third occurrence, `master` push `ccea28ba` (#854; CI 46243543297, 29 Nov):** `:510` [mobile], shard 1 (draw 0.86), attempt 1 red at 18.1 s with the same `toBeFocused` error ('inactive', 15 s), green on retry (3.5 s). Occurrences so far: `e0153858` (27 Nov, attempt 1), #854's run 46237932496 (both attempts), `ccea28ba` (attempt 1).

## Under 4x CPU
A copy of the spec with `Emulation.setCPUThrottlingRate` 4 on e67ec7ee x2: repeat 0 failed in the spec's `beforeAll` (the 30 s hook timeout at its hydration `waitForFunction`; the case never ran), repeat 1 passed. The 4x run therefore shows only that the spec's set-up is close to its 30 s budget under 4x, nothing about the focus.

## Fix route (master, DL-497 note (5); developer)
Focus the title when the form actually arrives (no 2 s cap), and only for an open the person asked for (a tap on a row in the drawer): the existing guard that gives up when the focus is already in a menu or a dialog stays. A test: the row's data read held for 3 s at [mobile], the title has the focus when the form shows. No retry, budget or timeout change (DL-404).

## Records
Jira AQP-509 comments 13718 (and the creation 29 Nov), GitHub #856; test plan 0.3.178; DL-497. CI logs of the history: runs 45955676822, 46217381270, 46224967081, 46232024834, 46234482518, 46237932496, 46238797572.
