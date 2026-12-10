# DEF-212: `insert-field.spec.ts:236` [mobile] (AC-2, AC-10, all three steps of the Insert wizard by keyboard alone) failed attempt 1 in the time-out mode on PR #1092's run: the pair radio stayed unchecked for 28 s after ArrowDown, ArrowDown, Space; the second such failure after PR #713; Sev-3, class Test, product NOT excluded, P2 (Jira AQP-580, GitHub #1097)

> **Logged 2026-12-10 UTC by qa-engineer** on master's DL-718 (b), under the watch entry of test plan 0.3.52 ("a second attempt-1 failure in the time-out mode, on any run and in any project, is a Sev-3 Test Bug the same day, master told"). Read only: the CI job log of run 48479443568 (shard 1) streamed with `gh`, none saved; nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only.** It is **not DEF-057** (that is `rates-changed` AC-10's notice wait; `insert-field:76` appears in its file only as one of three flaky lines on #987's run, which DL-615 ruled were not that DEF's) and **not DEF-206** (that umbrella holds budget readings; this is a stuck state).

| Field | Value |
|-------|-------|
| Story / AC | STORY-08.03, AC-2 and AC-10: the keyboard-only path through the Insert-field wizard ("all three steps by keyboard alone, the pair saved: a status on each step, focus on each new heading, Enter in a field previews, and the request holds no password"); WCAG 2.1.1 Keyboard |
| Severity | **Sev-3 Moderate.** **Regrade to Sev-2 at once** if the diagnosis shows the wizard can drop a keyboard choice after hydration (DL-718 (b)) |
| Priority | **P2** (Jira High), the same treatment as DEF-188 and DEF-211 |
| Type | **Test, product NOT excluded** (DL-718 (b)): a focused radio that stays unchecked after Space for 28 s may be a product state reset, not only an early press |
| Status | **New / Open (2026-12-10).** Test-only diagnosis first |
| Jira / GitHub | [AQP-580](https://sankumar76.atlassian.net/browse/AQP-580) (Bug; labels `ai-delivery`, `aiid-DEF-212`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`, `final-review`; relates to AQP-1) / [#1097](https://github.com/sankumar76/Accucut-Quotation/issues/1097) (`bug`, `sev-3`, `ai-delivery`, `final-review`), cross-linked |
| Found by / run | CI, **PR #1092's run 48479443568** (head `fd766d3b`, base `e441cb92`, event `pull_request`), shard 1 of 5 [mobile] (job 148923061312), test 592, attempt 1 |
| Environment | GitHub-hosted runner, `Stage 12: E2E (shard 1 of 5)`, Playwright Chromium, project `mobile` |

## What failed
`insert-field.spec.ts:247` (`}).toPass();`): **`Test timeout of 30000ms exceeded`**, so the time-out mode (DL-704). The `toPass()` that starts at `:241` (focus the first radio, ArrowDown, ArrowDown, Space, then `expect(getByRole('radio', { name: 'Input and its cost column' })).toBeChecked({ timeout: 2_000 })`) has no timeout of its own, so it retried until the test limit ran out. The call log: **21 tries** resolved `<button role="radio" value="pair" tabindex="0" type="button" aria-checked="false" id="insert-type-pair" data-state="unchecked" data-slot="radio-group-item">` ("unexpected value unchecked"): the pair radio held focus (`tabindex="0"`) but never became checked. The retry (test 611) passed (about 5 s after the failure in the log). The same PR run also had `estimate-tree-names:426` [mobile] fail attempt 1 (the DEF-161 finding 1 axe check, single-shot, assertion mode; no relation).

## Earlier occurrence (the watch entry of 0.3.52)
PR #713 run 45542934720 (head `111423db`, 25 Nov 2026), `:235` [tablet], 29.4 s, `Test timeout of 30000ms exceeded` inside the same `toPass()`, the same radio unchecked after 20 tries; the retry passed in 4.9 s; `[WebServer] uncaughtException: aborted / ECONNRESET` lines about 28 s earlier (the DEF-036 signature). So the same signature predates the CSP watch (`c16257db`, #1085) by two weeks.

## What master checked (DL-718 (a), (b); QA read the failure above)
- `git diff e441cb92 fd766d3b` (11 files) touches `tests/` and `eslint.config.mjs` only. `insert-field.spec.ts` has no `beforeAll`, `newContext` or `newPage`; the only new step on its path is `_cspTest`'s pre-test `flushOpenPages`, which runs before the test body.
- The log has no CSP, held or late line for this test.
- On the H1 push (`e441cb92`) the same unit passed at 9.0 / 8.2 / 5.2 s (mobile / tablet / desktop); in this run [desktop] passed in 8.7 s and [tablet] in 10.2 s.

## Route (DL-718 (b))
1. **Test-only first**, on the first free developer lane, which may batch with other test-only PRs (DL-674 (A)). Find out whether the group had hydrated, which radio held focus and its `data-state` at each try, and whether anything re-rendered the group. Print-only lines are allowed under a DEF tag that comes out at close. **No time-out, retry or `slow()` change, and no `src` change without master's read.**
2. **Regrade to Sev-2 at once** if the diagnosis shows the wizard can drop a keyboard choice after hydration.
3. **Close terms:** a merged fix, then two consecutive clean `master` pushes with `:236` passing attempt 1 at three widths.
4. **If it is open at the frozen-head declaration,** it comes to master and is named in the G8 recommendation as an open Sev-3 P2 with its diagnosis (DL-711's rule for tier-1 items). In the regression of record, a time-out-mode attempt-1 failure of `:236` makes that run not clean (DL-660); there is no exemption for a known DEF.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Opened; graded Sev-3, Test, product not excluded, P2 | qa-engineer, master | 2026-12-10 | DL-718 (b) |
| Diagnosis (test-only, prints under a DEF tag) | developer | | |
| Fixed | developer | | |
| Verified (two consecutive clean `master` pushes, `:236` attempt 1 at three widths) | qa-engineer | | |

## Reading on frozen head `4a9b59d3` (CI 48483669879) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.342; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
`insert-field.spec.ts:236` passed attempt 1 at all three widths on `4a9b59d3`: [desktop] 5.1 s, [tablet] 7.0 s, [mobile] 4.9 s. **It does not count toward the close**: the fix (#1098, squashed as `4f1be5cd`, test-only) merged after the frozen head, so the head carries no fix. The close terms stand: a merged fix, then two consecutive clean `master` pushes with `:236` attempt 1 at three widths (and the `[DEF-212]` print lines of the fix). The count starts at the `master` push of `4f1be5cd` once master sends its run id. At the frozen-head declaration this defect is **open, Sev-3, P2**.

## Count 1 of 2 on `master` push `4f1be5cd` (#1098, the fix; CI 48488850247) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.344; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
`insert-field.spec.ts:236` passed attempt 1 at all three widths: [tablet] 3.1 s, [desktop] 2.9 s, [mobile] 2.7 s. The fix prints its `[DEF-212 insert-field radios]` line only when a try fails; none appeared, so no try failed. The push is clean under DL-704 (one flaky, `estimate-tree-names:426`, a different test, assertion mode). **Count: 1 of 2.** The close needs one more consecutive clean `master` push with `:236` attempt 1 at three widths. Status stays open, Sev-3, P2, until then.
