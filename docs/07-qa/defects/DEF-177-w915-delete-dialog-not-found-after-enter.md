# DEF-177: `estimate-tree.spec.ts:915` [tablet] (W-915): after Enter on a row's Delete button the "Delete 1.1 ...?" alertdialog is not found within 15 s, on both attempts, on a slow shard (second occurrence)

> Logged 2026-12-04 by qa-engineer on the W-915 trigger (test plan 7.1 F2: any further failure of `:915` means a DEF the same day, Sev-3 provisional, type undetermined with product not excluded, Jira Bug linked to AQP-405, GitHub `bug` and `sev-3`, and master is told). Read only: nothing was run or re-run, no local browser (DL-233). The failure was relayed by the orchestrator from the developer of #942 and **read by QA in the run's shard log** (job 145157844776).

| Field | Value |
|-------|-------|
| Story / AC | STORY-CR01.3C (Jira AQP-405): the parts tree row actions, AC-4 (AQP-418) "the '-' of a row that is not the open one, reached by the keyboard (Tab from its link), deletes that row after the confirmation" and AQP-419 (a press below a row that has the keyboard focus) |
| Severity | **Sev-3 Moderate, provisional** (W-915's trigger). Sev-2 only if a failure comes at a draw of 1.10 or less, on a `master` push, or in the frozen head's final regression (test plan 7.1 F2): this one is at a slow draw, on a PR run |
| Priority | P3 |
| Type | **Undetermined, product not excluded** (a keyboard Enter on Delete that opens no confirmation; a candidate environment flake on slow shards). The lazy chunk of the dialog is the one product angle (below) |
| Status | **New (4 Dec 2026).** On the W-915 watch; master told the same day |
| Found by / date | CI, relayed by the orchestrator and read by qa-engineer, 2026-12-04 |
| Build / commit | PR run **47366565149** (`pull_request`, #942, DEF-174 slice 3a, head `9a43679e`); the source is byte-identical to `7f39024f`, where `:915` [tablet] passed (the slice developer's evidence, relayed) |
| Environment | GitHub-hosted runner, shard 2 of 4: **27.9 min** against 23.2, 25.6 and 23.4 min for shards 4, 1 and 3 of the same run (and about 19.4 to 20.8 min on the `master` pushes read today) |
| Jira / GitHub | Jira **AQP-543** (priority Medium) / GitHub **#949**. Labels: Jira `ai-delivery`, `aiid-DEF-177`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-3`, `final-review`, `watch-w915`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Jira: relates to **AQP-405** (the row actions story). Also relates to DEF-176 (AQP-542) and the #942 run |

## Steps to Reproduce (CI only; no local reproduction was attempted)
1. Run `tests/e2e/estimate-tree.spec.ts:915` at [tablet] on the CI's shard 2 with the runner slow.
2. The case walks the row toolbar by keyboard (link, handle, "+", then "Delete 1.1" focused), presses Enter on "-" (`:973`) and expects the alertdialog "Delete 1.1 ...?" with its sentence (`:975`).

## Expected Result
The confirmation dialog opens at once (the case takes about 4 s on a normal runner; 3.8 to 5.5 s on the three widths of `master` push 47360647937 and #942's other shards).

## Actual Result
On **both attempts** the dialog was not found for the whole 15 s `expect` at `:975` ("element(s) not found"): **18.2 s and 19.4 s**, a 15 s `expect` miss, not a 30 s budget time-out. The Tab walk's own assertions passed before it (the Delete button held the focus). The same run's other failure: `review-download.spec.ts:69` [mobile] flaky (below).

## Evidence
| | Occurrence 1 (W-915's first) | Occurrence 2 (this) |
|---|---|---|
| Run | 47138888363 (#801, head `f6bed87d`) | 47366565149 (#942, head `9a43679e`) |
| Draw | shard 2, draw 1.58 | shard 2, 27.9 min (about 1.35 to 1.4 times the 19.4 to 20.8 min of shard 2 on today's `master` pushes; 1.16 times the mean of the run's other three shards) |
| Attempts | both failed, 17.7 s and 19.1 s | both failed, 18.2 s and 19.4 s |
| Failing line | `:975` (the dialog not found after Enter, `:973`) | `:975`, the same |
| Passing time | 3.9 to 4.6 s | 3.8 s ([tablet], `master` push 47360647937), 5.5 s ([desktop]) and 10.1 s ([mobile]) in this run |
- Shard 2 of run 47366565149 (job 145157844776): `1 failed`, `1 flaky`, 679 passed, 27.9 min; the other shards passed (23.2, 25.6, 23.4 min).
- **The slice developer's evidence (relayed; QA has not re-done it):** the source of #942 is byte-identical to `7f39024f`, where `:915` [tablet] passed; 8 of 9 of its saved runs pass it; no open PR changes the delete path.
- **QA's read of the code (`origin/master`):** `tree-panel.tsx:70` and `:91`: the dialog is `useLazyComponent<DeletePartDialogProps>(loadDeleteDialog, tree.deleting !== null)`, a lazy `import('./delete-part-dialog')` fetched when the delete is requested. `use-lazy-component.ts` returns `{ Component, failed, retry }`; the developer reports that the tree draws no retry and no message when the fetch stalls or fails, so a user sees nothing. That path is pre-existing (not changed by any open PR) and is the **same family as DEF-176 and #939's QLT-01**: a lazy chunk that fails or lags leaves the user with nothing.

## Suspected Area (optional)
`tests/e2e/estimate-tree.spec.ts:915` to `:978` (the 15 s wait after Enter on "-"); the lazy `DeletePartDialog` in `tree-panel.tsx:70`, `:91` (a chunk fetch that stalls or fails on a slow runner gives no dialog and no retry). If it recurs on `master` or on a normal-speed shard, master is told as a possible product issue (a delete confirmation that never opens; AQP-405 AC-4 keyboard delete; WCAG 2.1.1, Level A, at risk) and QA grades it Sev-2 provisional under 7.1 F2.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on W-915's trigger; master told | qa-engineer | 2026-12-04 | test plan 7.1 F2; this record |
| Lane ruled (watch, test remedy, or a product fix of the lazy delete dialog's failure path) | master | | |
| Fixed | developer | | |
| Verified | qa-engineer | | |
