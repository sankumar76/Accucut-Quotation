# DEF-230: `estimate-tree.spec.ts:1074` [tablet] (AQP-405 AC-4 (AQP-418), rule P2): the DL-681 timing precondition at `:1123` fails on both attempts on the `master` push at `d684624c` (a test-only commit); the second press came 691.3 ms and 518.8 ms after the click, outside the 500 ms window (Test, Sev-3, P3; cites DEF-177)

> Logged 2026-12-18 by qa-engineer on master's DL-835 (3) and (4): "a new DEF that cites DEF-177 (Test, Sev-3, P3)". Read only: the job log of the failed shard was read with `gh` (streamed to a new scratch folder, untrusted, colour codes stripped); nothing was run, re-run or opened in a browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | STORY-CR01.3C (Jira AQP-405): the parts tree row actions, AC-4 (AQP-418) "the '-' of a row that is not the open one, reached by the keyboard, deletes that row after the confirmation" with the double-click rule P2 (a second press inside the 500 ms settle window adds nothing). The case also covers AQP-419. |
| Severity | **Sev-3 Moderate** (master, DL-835 (3)). The product is not implicated: the commit changed tests and a fixture only. |
| Priority | **P3** (Jira Medium) |
| Type | **Test** (a timing precondition on a loaded runner). Not product, not environment alone: the precondition did its job. |
| Status | **Open, 2026-12-18.** Recurrence count of the P2 guard: **1 of 2 pushes** (DL-681 (2): on a second push the case's double click is rebuilt, master's word). The rebuild is test-only and waits until after the sign-off (DL-805), unless a second recurrence lands on N-prime's own evidence (DL-835 (3)). It has not recurred at N-prime (below). |
| Found by / date | CI, `master` push run read by qa-engineer, 2026-12-18 (first listed in `delta-N-ec9fb15b-qa.md` F-1b). |
| Build / commit | `d684624cb2fa80a2976ce2a77696cde78e3e855f` (#1138, AQP-643, "tree row wrap from 1024 px with a mouse (+20 px, fixture F-G), test only"). |
| Environment | GitHub-hosted runner, Playwright Chromium, `next dev`, project [tablet], shard 3 of 5. |
| Jira / GitHub | [AQP-657](https://sankumar76.atlassian.net/browse/AQP-657) (priority Medium; labels ai-delivery, aiid-DEF-230, agent-qa-engineer, bug, sev-3, test, final-review) / [#1149](https://github.com/sankumar76/Accucut-Quotation/issues/1149) (bug, sev-3, ai-delivery, final-review). Relates to AQP-405 and to DEF-177 (AQP-543 / #949, closed). Searched first: JQL on `aiid-DEF-230`, `aiid-DEF-231` and the summary text (nothing new), and a GitHub search for DEF-230 (nothing). |

## Steps to Reproduce (CI only; no local reproduction was attempted)
1. Run `tests/e2e/estimate-tree.spec.ts:1074` at [tablet] on a CI shard whose runner is loaded.
2. The case presses "-" of a row that is not the open one by the keyboard, then presses a second time, and DL-681's precondition at `:1123` requires the gap between the click and the second press to be at most `ROW_OPEN_SETTLE_MS` (500 ms).

## Expected Result
The second press comes within 500 ms of the click, so the case reads rule P2 (a double click adds nothing) and not a slow runner.

## Actual Result
Both attempts failed at the precondition, before any product assertion:
- Attempt 1 (2.7 s): `Error: the second press came 691.3 ms after the click, outside rule P2's 500 ms window: a test timing fault, not a product result (DEF-177)`.
- Retry #1 (2.4 s): the same text with **518.8 ms**.
- Source line `:1123`: `expect(gapMs, ...).toBeLessThanOrEqual(ROW_OPEN_SETTLE_MS)`.

## Evidence
- CI run **50071906471** (`push`, `master`, attempt 1, created 2026-12-17T14:08:50Z, head `d684624c`). Conclusion failure. Jobs: Stages 1 to 11b success; E2E shards 1, 2, 4, 5 success; **shard 3 failure (job 154369340156)**; fan-in "Stages 1 to 11" failure (154389036374).
- Shard 3's tally: **1 failed, 42 skipped, 577 passed (25.9 min)**. The failing lines are the case at test numbers 250 (attempt 1) and 260 (retry #1); the two sibling cases of the same describe (`:1027` and `:1042`) passed (251 and 255).
- The same case passed **at N-prime** (`cc89d87b`, push run 50266603012: `estimate-tree.spec.ts:1074` 3 of 3 on attempt 1, per master's DL-834 (1) (b); the run has no `retry #` line).
- `d684624c` changes tests and a fixture only (#1138), so the failure cannot be product-caused. The message itself names it a test timing fault.

## Suspected Area
`tests/e2e/estimate-tree.spec.ts:1074` to `:1123`: the double click is built from two separate steps whose gap depends on the runner's load; the 500 ms window is the product's own settle time (rule P2), so a slow runner can push the gap out while the product is behaving. Same family as DEF-177 (the press-to-dialog timing in the same describe) and DEF-027 (shard-slot shift on a loaded runner). Fix, when it is built (after the sign-off, DL-805): make the two presses one action inside the page (a `dblclick` or both events dispatched in one `evaluate`), so the gap is no longer a runner measure, and keep the precondition.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on master's DL-835 (3) and (4); cross-referenced on DEF-177 | qa-engineer | 2026-12-18 | this record; DL-835 |
| Rebuild of the double click (test only; after the sign-off, or earlier on a second recurrence at N-prime) | developer | | |
| Verified (attempt 1 at three widths on the fix PR and the next two `master` pushes) | qa-engineer | | |
