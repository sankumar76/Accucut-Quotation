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

## Occurrence 3 (4 Dec, QA read in the shard log): #948's red-first run 47381482844 (head `75cc5cd5`)
- **Run:** PR run (`pull_request`, #948, the DEF-176 fix; base `18121a2f`; the head's commits include the stand-in's source `d2bdaed0` and the new held-chunk tests, so the run is red by design and its shards were loaded by those tests). Shard minutes: **shard 1 27.0, shard 2 29.0, shard 3 23.2, shard 4 20.7.**
- **`estimate-tree.spec.ts:919` [tablet]** (the W-915 case; the line moved from `:915` because #948 adds lines above it; the Delete line is `:979`, was `:975`): **FLAKY on shard 2.** Attempt 1 failed at 17.9 s, the 15 s `expect` at `:979` (the alertdialog "Delete 1.1 ...?" not found after Enter at `:977`), **the same signature as occurrences 1 and 2**; the retry passed in 5.5 s. [mobile] 11.1 s and [desktop] 3.2 s passed.
- **Draw:** shard 2 at 29.0 min is about **1.40 to 1.49 times** the 19.4 to 20.8 min that shard 2 took on the `master` pushes read today (47337464294, 47330019337, 47360647937), and 1.23 times the mean (23.6 min) of the run's other three shards. **Not 1.10 or less, so F2's and DL-554's Sev-2 branch does not apply; Sev-3 provisional stands.**
- **Confound:** #948's own diff changes `row-actions.tsx` and `row-actions-body.tsx`, the toolbar this Tab walk uses. By the DL-556 (b) reasoning (a diff that can reach the watched test's page makes the reading void for that watch) the reading may not count toward W-915; QA records it as occurrence 3 and leaves the count to master. If it counts, the case has now failed on slow draws in three PR runs and on no `master` push.
- **Also named from the same shard:** `estimate-tree.spec.ts:1213` [tablet] (AQP-406 AC-1, reorder by the move handle) **FLAKY**: attempt 1 failed at 26.4 s (the `menuitem` "Move down" not visible within the 15 s `expect` at `:1234`, after the click on the row's handle at `:1233`), the retry passed in 9.8 s ([desktop] 8.9 s). The handle's menu is part of the lazy toolbar body (the same family as DEF-176 and this defect). Not a watch; no DEF.
- **Also in this red run (for master, PR #948's own signals, not logged):** the new case `estimate-tree.spec.ts:1369` ("three rows: Tab and Shift+Tab reach the stand-in of the middle row ...") failed on both attempts at all three widths (red by design); and `estimate-first-load.spec.ts:154` [mobile] (AC-2) failed on both attempts with "the drag code is asked for when the pointer comes to the handle" (expected more than 42, received 42), a case that passed at all three widths on `master` push 47360647937 and that #948 edits; the developer's later head `06bb15dd` is not read here.

## Occurrence 4 (5 Dec UTC, QA read in the shard log; nothing run, no re-run): the first `master` push
- **Run:** `master` push 47466576165, head `7d256244` (#955, `package-lock.json` only), shard 2, job 145504767490 (`678 passed`, `2 flaky`). **`estimate-tree.spec.ts:915` [tablet] FLAKY:** attempt 1 failed at 19.3 s (the 15 s `expect` at `:975`, the alertdialog "Delete 1.1 ...?" not found after Enter), **the same signature as occurrences 1 to 3**; the retry passed in 7.2 s. The same job flaked `estimate-tree.spec.ts:484` [tablet] (DEF-176, occurrence 2).
- **Draw:** shard 2 took 31.2 job minutes (Playwright 29.2 min) against shards 4, 1 and 3 at 19.5, 21.3 and 24.0 (mean 21.6, so about **1.44 times**), and against 19.4 to 20.8 on the earlier `master` pushes (about **1.5 to 1.6 times**). **Not 1.10 or less, so the Sev-2 branch of F2 and DL-554 does not apply; Sev-3 provisional stands.** The diff cannot reach the page (a lock file only), so no confound, unlike occurrence 3.
- **What changes:** this is the first occurrence on a `master` push (occurrences 1 to 3 were PR runs). The Suspected Area's trigger reads "if it recurs on `master` **or** on a normal-speed shard": the first half is now met, the second is not (the shard was slow). **Sent to master as a QA observation to rule on whether the trigger bites;** QA does not regrade on its own.

## Suspected Area (optional)
`tests/e2e/estimate-tree.spec.ts:915` to `:978` (the 15 s wait after Enter on "-"); the lazy `DeletePartDialog` in `tree-panel.tsx:70`, `:91` (a chunk fetch that stalls or fails on a slow runner gives no dialog and no retry). If it recurs on `master` or on a normal-speed shard, master is told as a possible product issue (a delete confirmation that never opens; AQP-405 AC-4 keyboard delete; WCAG 2.1.1, Level A, at risk) and QA grades it Sev-2 provisional under 7.1 F2.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on W-915's trigger; master told | qa-engineer | 2026-12-04 | test plan 7.1 F2; this record |
| Lane ruled (watch, test remedy, or a product fix of the lazy delete dialog's failure path) | master | | |
| Fixed | developer | | |
| Verified | qa-engineer | | |
