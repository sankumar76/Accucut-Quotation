# DEF-157: `estimate-picture.spec.ts:439` [desktop] (the picture slot's hold, AQP-395 / DEF-061) failed attempt 1 at its 60 s time-out, then `page.unrouteAll: Target page, context or browser has been closed`; second occurrence on a `master` push (Test; product not excluded; Sev-3; Jira AQP-513, GitHub #867)

| Field | Value |
|-------|-------|
| Story / AC | AQP-395 (DEF-061): the picture slot under its skeleton is as high as the control that replaces it. The case: `tests/e2e/estimate-picture.spec.ts` "AQP-395 (DEF-061): the slot of the picture holds its height until the control arrives > AC-1: the picture slot under its skeleton is as high as the control that replaces it, so card 01 and everything below it stay where they were ..." (`:439` at `d5b2f8fc`, `:409` at `6bf10f7d`) |
| Severity | **Sev-3 Moderate.** A test-only fix; it can turn a required shard red, but it passed on retry both times and nothing in the product is shown wrong |
| Priority | P3; hardening window; **blocks no PR**; a failure on both attempts goes to master (DL-506 (B)) |
| Type | **Test; product not excluded.** The step that hangs is not known from the log, and the `unrouteAll` error is the consequence of the time-out (the page was closed by it) |
| Status | **Open, 2026-11-29 (filed on master's DL-506 (B))** |
| Jira / GitHub | [AQP-513](https://sankumar76.atlassian.net/browse/AQP-513) / [#867](https://github.com/sankumar76/Accucut-Quotation/issues/867) (labels bug, sev-3, ai-delivery, final-review; Jira also aiid-DEF-157, agent-qa-engineer, test, hardening-window). Jira "relates to" AQP-444 (DEF-088), AQP-483 (DEF-126), AQP-395 (DEF-061) and AQP-1. Searched first: JQL on `aiid-DEF-157`, 'estimate-picture' and 'unrouteAll', and a GitHub search: only the closed DEF-088 (#732) and DEF-126 (#779) |
| Found by / date | CI (`master` push `d5b2f8fc`, shard 4); read late and logged by qa-engineer, 2026-11-29, evening; type and route ruled by master (DL-506) |
| Build / commit | `master` `d5b2f8fc` (#857, AQP-510, the sign-in form column); #857 does not touch the picture area, so this is the case's own load behaviour |
| Environment | GitHub-hosted runner, `Stage 12: E2E (shard 4 of 4)`, Playwright Chromium, project `desktop` (1366), `next dev`, 4 workers |

## What failed
CI run **46267065619** (created 13:21Z, 29 Nov 2026; every job `success`; shard 4 `629 passed, 1 flaky`): case no. 45 `estimate-picture.spec.ts:439:3` [desktop] **failed attempt 1** (13:26:36Z) with `Test timeout of 60000ms exceeded.` and then `Error: page.unrouteAll: Target page, context or browser has been closed` at `estimate-picture.spec.ts:475` (the `finally` that calls `page.unrouteAll({ behavior: 'ignoreErrors' })`). The retry (no. 67) **passed in 10.0 s** (13:26:49Z). The run stayed green, with 1 flaky.

## Occurrences (the case's attempt-1 time-outs on `master`)
| # | Push | CI run | Line | Result |
|---|------|--------|------|--------|
| 1 | `6bf10f7d` (#733, the DEF-088 fix) | 45651929473 | `:409` | attempt 1 at the 60 s time-out, the same `unrouteAll` error in `finally` (`:445` then); retry passed in 9.9 s. First occurrence; the watch entry of 26 Nov (test plan 0.3.63, section 7) said a second attempt-1 time-out of the case is a Sev-3 Test Bug the same day |
| 2 | `d5b2f8fc` (#857) | 46267065619 | `:439` | the failure above; retry 10.0 s. **The second: the watch's written trigger, met as written (DL-506 (B))** |
On the four pushes after `6bf10f7d` the case read 5.6 to 9.2 s at the three widths (test plan section 7). On `e92324bc` (#858, CI 46280516015, shard 1 cancelled at the cap) it passed attempt 1 at all three widths: mobile 10.4 s, tablet 9.4 s, desktop 10.1 s.

### Readings after the filing (attempt 1, mobile / tablet / desktop, s; test plan 0.3.189)
| Push | CI run | `:439` |
|------|--------|--------|
| `e92324bc` (#858) | 46280516015 | 10.4 / 9.4 / 10.1 |
| `8ef4d5d3` (#866) | 46285284596 | 7.1 / 14.3 / 7.6 |
| `f9c9fc08` (#861) | 46288107604 | 6.7 / 8.1 / 10.3 |
| `38656824` (#864) | 46297531312 | 10.1 / 10.0 / 8.7 |
| `6da36170` (#860) | 46307538848 | 7.8 / 7.8 / 11.7 |
Five pushes, 15 readings, all pass attempt 1; no `unrouteAll: Target page ... closed` line in any shard. No recurrence (the defect stays OPEN: the fix, the traced run and the proof of the fix route are not done).

## Steps to reproduce
Not on demand; it happens in a slow window and the retry passes. No local run (CLAUDE.md section 9 (5); lane 3 owns the PC's browsers, DL-500 (7)).

## Expected result
The case passes attempt 1 inside its budget: the slot under its skeleton is as high as the control that replaces it, and card 01 and everything below it stay where they were.

## Actual result
The case hangs until the 60 s test time-out. No `expect` message and no call line names the step. The `unrouteAll` error is the consequence: the time-out closes the page, and the `finally` then calls `page.unrouteAll` on a closed target.

## The family, and why it is not a reopening of DEF-088 (DL-506)
The same family as **DEF-088** (AQP-444, #732, CLOSED 2026-11-26) and **DEF-126** (AQP-483, #779, closed as DEF-088's duplicate, DL-419 (3)): a route hold, then a closed target in `finally`. DEF-088's signature is a route callback calling `route.fetch` after its own test ended (`estimate-tree-width.spec.ts:534`), and its written reopening condition names **tree-width** cases (DL-419 (3), DL-425 (5), DL-426 (D)). This case has the other signature, so DEF-088 stays closed and this is a new Bug in the same family, as master ruled.

## Suspected area
`tests/e2e/estimate-picture.spec.ts` (`:439` case, its `finally` at `:473` to `:476`) and, if it shares one, the route-hold helper of the tree-width spec (`tests/e2e/support/tree-width.ts`, `holdControlsCode`, `stop`; DEF-126 names this case as its sibling). Whether the hang is in the hold or in the product's slot is the developer's first question.

## Fix route (master, DL-506 (B); developer, test-only)
1. The route hold's `finally` must not wait on a closed page (an error from `unrouteAll` on a closed target is the only one ignored, by its exact text, as DEF-088's fix does for `stop()`).
2. Find the step that hangs with a **local traced run** once lane 3 is free (DL-500 (7)'s rule on local browsers).
3. No retry, budget, time-out or skip change, and every assertion kept (DL-404).
**Proof:** the fix PR's run and the first two `master` pushes after it: the case passes attempt 1 at three widths, each under 25 s as a target, and no `unrouteAll: Target page ... closed` line in any shard. **Escalation:** a failure on both attempts comes to master the same day.

## Watch, by test title (qa-engineer, 18 Dec 2026; master's DL-861 (3), DL-597; CI job logs read with `gh`, nothing run, no local browser)
**Watched case, by title (not by line, which drifts):** `estimate-picture.spec.ts` > "AQP-395 (DEF-061): the slot of the picture holds its height until the control arrives" > "AC-1: the picture slot under its skeleton is as high as the control that replaces it, so card 01 and everything below it stay where they are when the control's file arrives". Its reopen terms are the ones above: a failure on both attempts comes to master the same day, and the proof terms of the fix route stand.
- **Occurrence (the case at `:440` on this head):** PR #1156's run **50327548360** (head 82974933, `pull_request`, attempt 1), shard 4 of 5 (job 155246325319), [desktop]. Attempt 1 hit the 60 s time-out (`Test timeout of 60000ms exceeded`, 15:51:34Z), then `page.unrouteAll: Target page, context or browser has been closed` at the spec's `finally`. **The retry passed in 10.1 s** (15:51:47Z). The same case passed attempt 1 at [mobile] (5.6 s) and [tablet] (10.6 s). The shard tally is 2 flaky (the other is DEF-161 finding 2, `estimate-review-tree.spec.ts:317`), 607 passed. This is DEF-157's signature exactly. #1156 changes no picture code (CSS for the Lead's tree rows, one class string and tests), so it is read against this Bug, not against the PR.
- **Next reading:** the merge-head run **50333165980** (head e5a500f4, attempt 1) shows the case passing on attempt 1 at all three widths, with no retry line in any shard.
- **No regrade, no new watch trigger, no time-out, retry or skip change (DL-404).** The watch is this occurrence plus the earlier ones of this record; a both-attempts failure is the escalation.

## Records
Jira AQP-513 and GitHub #867 created 2026-11-29 and cross-linked; test plan 0.3.188; DL-505 (the push), DL-506 (B) (the ruling); DEF-088, DEF-126, DEF-061 (AQP-395). CI logs read: run 46267065619 (shard 4, job 141359292374), run 45651929473 (test plan 0.3.63).
