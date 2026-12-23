# QA evidence at N-prime `cc89d87b` (final review, G8): the items master left to QA (DL-834 (2) (iii), DL-835 (4)) and the ux-expert's F-2 against the CI test

| Field | Value |
|---|---|
| Date / author | 2026-12-18, qa-engineer |
| Head read | N-prime `cc89d87b897cfa78baed8f049d9aa19ebb89f38d` (`origin/master`; one parent `45ca1ecd` = #1146). Records worktree HEAD `566ccf67` (branch `docs/AQP-1-records-u`) |
| Method | Read only: `git show`, `git diff`, `git grep`, `gh run view`, `gh api` job logs (each into a new scratch folder, colour codes stripped, treated as untrusted), one Lighthouse artifact parsed by a script kept outside the download folder. **Nothing was built, run or re-run; no browser of any kind.** No `.env*` file was opened. |
| Runs read | N-prime push 50266603012; Nightly 50266727925; PR runs 50219340003, 50195800493, 50206628783 (the `ec9fb15b` push); red pushes 49974039370 (`66ac0d69`) and 50071906471 (`d684624c`) |
| Result | Items 1 to 5 done (section 2 to 6). Task A (F-2): the CI baseline test is vacuous as to the tree width (section 1). **Not "N-prime evidence complete"**: see section 7. |

## 1. Task A: the ux-expert's F-2 against the CI test (reported to the coordinator first, in two messages)

**F-2** (`docs/03-ux/rulings/nprime-recheck-2026-12-18.md`): on SCR-06, the Lead's tree, with a mouse at 1024 px, the local measured run read the level-4 name column at 0.0 / 0.0 / 0.0 / 14.6 / 34.6 px at a tree of 248 / 256 / 264 / 280 / 300 px (12 / 12 / 12 / 7 / 3 lines) and 54.6 px (2 lines) at 320. The ruling line (DL-829 (5)) and the #1146 baseline test say 56 +/-2 px and at most 2 lines at every width.

**Verdict: the SCR-06 baseline case can pass without having measured the width it says it measures. That is a test defect (type: test). It is not shown to be a font difference.**

| # | Fact | Evidence |
|---|---|---|
| 1 | The case sets the width, reloads and reads at once. It has no wait for hydration, no assertion that rows were found and no assertion that the tree has the stored width. | `tests/e2e/estimate-tree-deep-rows.spec.ts:533-559` at `cc89d87b`: `store(...)` `:545`, `page.goto` `:546`, `columnReady` `:547`, `readRows(await showReviewTree(page))` `:548`, then `rows.filter(level === 4 && slNo in ROWS.names)` `:549` (line numbers corrected 2026-12-19; they were 2 to 3 too high). The loop asserts `near(row.name.column, 56)` and the line limit only. |
| 2 | `columnReady` waits for nothing at 1024 px (it waits only below 1024 px). | `tests/e2e/support/review-tree.ts:46-48` |
| 3 | The stored width is applied only after hydration: the server snapshot of `useSyncExternalStore` is `null` (the default 320 px), and `--tree-w` is written in a layout effect. A read before that sees the 320 px layout, where the local reading is 54.6 px, inside 56 +/-2. | `src/components/features/estimate-workspace/use-tree-width.ts:56` and `:74-76` (the layout effect; `:65-67` corrected 2026-12-19) |
| 4 | Other cases that do read a narrow SCR-06 wait. The SCR-05 cases end `openAtWidth` with `waitForForm` (`estimate-tree-deep-rows.spec.ts:339`). The Lead's `leadView.open` in `estimate-tree-width-touch.spec.ts:70-77` waits for `[data-review-tree-reserve]` to be 0 and for the resize handle to be visible. | same files |
| 5 | Rows are not the problem: the A5.24 prints list rows 1.1.1.1 to 1.1.1.4 at level 4 on SCR-06 in the same fixture, so the filter is not empty. Nothing asserts it. | CI 50266603012, `[A5.24] SCR-06 ... (level 4)` lines |
| 6 | The case is green in CI and prints nothing. N-prime push run 50266603012: job 155038122451 (shard 5), line 1194, `22 [desktop] ... :533 ... (36.5s)`; the tablet and mobile copies skip (`OWN_WIDTH`). PR run 50219340003: job 154882808702, line 1148 (55.5 s). `[A5.26] SCR-06` occurs 0 times in the 10 shard logs of the two runs. | the logs, `grep -c` |
| 7 | **CI-measured SCR-06 level-4 name widths exist only in the print-only case at `ec9fb15b`** (PR run 50195800493): `[B name] SCR-06 <tree> <row>: width 56.0 px, 2 lines` at 248, 256, 264, 280, 292 and 320 (5 lines on the long name), with `"text boxes":0`. This is the source of DL-829 (5). **The print-only case has the same wait pattern** (`columnReady`, then `readRows`; its SCR-05 branch calls `waitForForm`). No CI print exists at 300 px. | `git show ec9fb15b:tests/e2e/estimate-tree-deep-rows.spec.ts` lines 274-330; the 5 shard logs of run 50195800493 |
| 8 | Two CI readings of the same Lead tree at the same stored width disagree. DEF-227(a), which waits, prints at 248 px: `text boxes 4`, `li ... wider than itself by 4 px (client 198, scroll 202)` (client 198 = 248 minus 50: the width is applied); at 256 px client 206. At 280 and 290 px: `[]`. The print-only case prints `text boxes 0` at 248 and 256. The DEF-227(a) pattern (4 px at 248 to 264, none from 280) is also what the ux-expert read locally. | N-prime run 50266603012, `[DEF-227] SCR-06 with a mouse at ...` lines |

**What CI actually measured at 248, 256, 264, 280, 300 and 320:** nothing that proves the level-4 name column at that stored width. The two sources (the baseline case, the print-only case) both read 56.0 px at every width, and both read before hydration; the one case that waits (DEF-227(a)) does not print the name column. **If CI really read 56 px after a hydration wait at 248 px, F-2 would be a font-set effect; no CI log shows that.** A font difference moves a column by a few px; it does not turn 56 px into 0 px with 12 one-letter lines, and the local series is linear in the tree width (0 / 0 / 0 / 14.6 / 34.6 / 54.6), which is what a shrunk flex column does. These last two sentences are QA's reading of the numbers, not a measurement.

**Needed (a developer's task; the test is not changed by QA):** a print-only run on a PR branch that is never merged, which after `goto` waits until the tree column has the stored width (the resize handle visible, or `#parts-tree-column` equal to the stored value) and prints column, lines and link height of rows 1.1.1.2 and 1.1.1.3 at 248, 256, 264, 280, 300 and 320 px. The baseline case then needs the same wait and a width assertion. **DEF-231 is now filed (2026-12-19, coordinator ruling 4): AQP-658 / #1151, `defects/DEF-231-*.md`; the audit of every other stored-width test is `def-231-hydration-wait-audit.md`.** If the print-only run shows 0 px at 248 px, F-2 is also a product finding for the ux-expert and master to grade, and DL-829 (5)'s premise ("the SCR-06 name column does not shrink") is wrong.

## 2. Item B1: DEF-161, the occurrence at `66ac0d69` (DL-835 (4))

Recorded on `docs/07-qa/defects/DEF-161-*.md` (new section), Jira AQP-525 (comment 15477) and GitHub #891 (comment 7839112366).
- CI **49974039370**, push, `master`, attempt 1, head `66ac0d69e04894b3c2b729750751fd92a1f32317` (#1130); shard 4 of 5 (job 154039002047): `estimate-review-tree.spec.ts:170` [desktop] ED-37 "axe finds nothing serious with the delete dialog open" (now `:330`). **Attempt 1 failed at 8.2 s, `retry #1` at 13.7 s**, both with axe `document-title`, serious, node `html`. The shard tally is `1 failed, 21 skipped, 585 passed (23.4 m)`: one width only, so W-DEF161-2W does not apply. No `Test timeout of`.
- Master's ruling (DL-835 (2)) is quoted: not a product defect on this evidence; "undetermined, product not excluded", Sev-3, P3, not fix-before-G8; the trigger (2) (d) is written into the file.
- **At N-prime ED-37 `:317` and `:330` passed attempt 1 at all three widths, 6 of 6** ([desktop] 5.4 / 5.2 s, [tablet] 7.0 / 7.5 s, [mobile] 8.8 / 6.6 s); 0 `retry #` lines in the run. This occurrence does not touch N-prime.

## 3. Item B2: the new Test defect citing DEF-177, DEF-230 (DL-835 (3), (4))

- **Next free number checked:** the highest filed is DEF-229; DEF-217, 218 and 219 are not in the defects folder (cited in the decision log only), DEF-228 was missing (written now, section 5); JQL on `aiid-DEF-230` and `aiid-DEF-231`, and a GitHub search for DEF-230: nothing. **DEF-230 is used; DEF-231 is held for the F-2 test defect.**
- **DEF-230** (`docs/07-qa/defects/DEF-230-*.md`; Jira **AQP-657**, Bug, Medium, labels ai-delivery, aiid-DEF-230, agent-qa-engineer, bug, sev-3, test, final-review; GitHub **#1149**, bug, sev-3, ai-delivery, final-review): `estimate-tree.spec.ts:1074` [tablet] (AQP-405 AC-4 (AQP-418), rule P2). CI **50071906471** (push, `master`, attempt 1, head `d684624c`, #1138, tests and a fixture only), shard 3 of 5 (job 154369340156, `1 failed, 42 skipped, 577 passed (25.9m)`). **Both attempts** failed at DL-681's precondition `:1123`: "the second press came **691.3 ms** after the click, outside rule P2's 500 ms window: a test timing fault, not a product result (DEF-177)" (2.7 s) and **518.8 ms** (retry #1, 2.4 s). **Test, Sev-3, P3. Recurrence count 1 of 2 pushes** (DL-681 (2)); the rebuild is test-only and waits until after the sign-off (DL-805) unless a second recurrence lands on N-prime's own evidence. At N-prime `:1074` passed 3 of 3 on attempt 1 (DL-834 (1) (b); the run has no `retry #`).
- A cross-reference section was added to `DEF-177-*.md`; DEF-177 stays Verified and CLOSED.

## 4. Item B3: the 144 skipped E2E tests at N-prime (H-12)

**Count: 144, confirmed** (45 + 5 + 54 + 21 + 19; the five shard logs of run 50266603012, job IDs 155038122790, 155038122450, 155038122236, 155038122256, 155038122451). **Split: 38 [desktop], 50 [mobile], 56 [tablet].** Read: every `-` line of the five logs, by file and project, against the `test.skip(...)` conditions at `cc89d87b` and against the earlier counts.

| Comparison | Result |
|---|---|
| Against N `eadb32e0` (98 skipped; `N-eadb32e0-read.md` section 6) | **The 98 are unchanged, file by file and project by project** (`estimate-review-tree-area` 28: 3 / 12 / 13; `estimate-tree-width` 23: 11 / 11 / 1; `shell` 12: 2 / 2 / 8; `estimate-tree` 10: 6 / 3 / 1; `shell-first-open` 5; `shell-lazy-load` 4; `estimate-first-load` 6; `estimate-review` 2; `estimate-review-first-paint-move` 2; `queue-actions-visible` 3; `treatments-focus` 1; `aqp-234-qa` 2). `git diff eadb32e0 cc89d87b -- tests/e2e` adds only `test.skip` lines of the kinds below and removes none. |
| Against `ec9fb15b` (140 skipped; run 50206628783, the same method on its five logs) | **The only difference is `estimate-tree-deep-rows.spec.ts`: 6 to 8 per project (+4).** The two print-only cases (SCR-05, SCR-06) became the four A5.26 cases (`:342`, `:394`, `:463`, `:533`) of #1146; the four DEF-223/225 look cases are unchanged. |
| **New since N: 46 skips, all on [mobile] (+23) and [tablet] (+23); [desktop] 38, unchanged** | |

The 46 new skips (none is unexplained; none is a new kind):

| Spec file | Skips ([mobile] / [tablet] / [desktop]) | Skip condition at `cc89d87b` |
|---|---|---|
| `estimate-tree-deep-rows.spec.ts` | 8 / 8 / 0 | `test.skip(project is mobile or tablet, OWN_WIDTH)`, the case sets its own widths and runs in the desktop project (`:186` for the four look cases, `:343`, `:395`, `:464`, `:534`) |
| `estimate-review-tree.spec.ts` | 9 / 9 / 0 | "a mouse from 1024 px: read once, in the desktop project" (`:518`, `:590`, `:662`, `:707`: TL-6/7 one, TL-8 two, TL-10 two, TL-11 two) and "a finger has no hover: the toolbar is on the open row alone" (`:647`, `!pointerOf(page).mouse`: TL-9, two) |
| `estimate-tree-width-touch.spec.ts` | 4 / 4 / 0 | `test.skip(project is mobile or tablet, OWN_WIDTH)` (`:207`, `:230`, `:266`, `:310`) |
| `estimate-review-action-bar.spec.ts` | 2 / 2 / 0 | project gate for a width of its own (`:99`, `:254`: TL-15/17/18, TL-21) |

**Result: 144 of 144 skips have a recorded by-design condition (142 width, pointer or project gates; the 2 measurement-only cases of `aqp-234-qa.spec.ts`, which skip unless `QA234_MEASURE=1`, as at N). 0 unexplained, 0 skips of a new kind; 46 are new files' own-width gates, listed above.** H-12 proposal: "144 of 144 skips are by-design gates (142 width, pointer or project; 2 measurement-only)". The skip titles come from the logs and the conditions from `git show cc89d87b:tests/e2e/<file>`; each count was re-derived from the conditions (all agree with the logs).

## 5. Item B4: DEF-226 (AQP-653, #1142) and DEF-228 (AQP-655, #1145)

- **Fix merged:** #1146 = `45ca1ecd` (squash 2026-12-18T06:31:27Z), the one parent of `cc89d87b`.
- **GitHub:** #1142 closed by the merge (COMPLETED, 06:31:28Z). **#1145 was still OPEN** ("Closes #1142 and #1145" closes only the first reference). QA commented the verification on both and **closed #1145 as completed**; #1142 also has the verification comment.
- **Jira:** AQP-653 and AQP-655 were both **To Do**; QA commented the verification on both and **transitioned both to Done** (transition 61).
- **Verification evidence (CI 50266603012, attempt 1, 7 of 7 jobs success; E2E 2,990 passed, 0 failed, 0 flaky, 0 `retry #`):** `estimate-tree-deep-rows.spec.ts:342` (A5.26 SCR-05, 248 to 400 px: wrap per level, name column at least 36 px, a word in at most two line boxes, icon 0 px past the row, never alone), `:394` (level 5), `:463` (A5.27 triangle; DEF-229 is the only exception, printed as column 28.0 px, 4 lines "Inv / ent / ed / text", link 144.0 px), `estimate-tree-width-touch.spec.ts:265` and `:309` all passed on [desktop]; `iconExceptionHolds` is removed from `estimate-tree-width-touch.spec.ts` (`git diff ec9fb15b..cc89d87b`), and the Engineer's page and body read 0 at 248 and 256 px. The printed values vary with the width, so these cases read the stored width (they `waitForForm`).
- **Files:** `docs/07-qa/defects/DEF-226-*.md` updated (Status, fix table, verification section; the file was still the first, Sev-4 version, and the re-grade to Sev-3 is recorded); **`docs/07-qa/defects/DEF-228-*.md` created.**
- **Reserved, said plainly in both files:** DEF-226's SCR-06 baseline case (`:533`) is green but does not prove SCR-06 unchanged at a narrow tree (section 1); the Sev-4 remainder of the original 26 positions stays as DL-820 (4) graded it; DEF-229 is the known limit.

## 6. Item B5: DEF-200, the per-run spread for Nightly 50266727925 (DL-834 (1) (g), DL-813 (3) (b))

Recorded in `docs/07-qa/defects/DEF-200-*.md` (Status row and a new section).
- **Run 50266727925:** event **`workflow_dispatch`**, branch **`master`**, attempt 1, head **`cc89d87b897cfa78baed8f049d9aa19ebb89f38d`**, created 2026-12-18T09:29:56Z (DL-813 (3) (a) met). Conclusion `failure` only through "CI feedback time" (job 155038564887; G8-C-CI, DL-834 (1) (f)); "Capacity and latency", "Sweep, keyboard flows and browsers", "Lighthouse reference run" (155038564988) and "Warm the Playwright cache" are `success`.
- **benchmarkIndex:** 60 of 60 reports between 2,727 and 2,899.5; the log's Wi-Fi median 2,832 (9.2 % from B0 2,594.5), Slow 4G 2,854 (10.0 %): comparable, none below 1,946.
- **Cost view `/estimates/Q-2099-0002/costs/1.1.1`, Wi-Fi TBT, five runs in fetch order:** 73.0, 95.0, 63.5, 72.0, 29.5 ms. **Median 72.0 ms; range 29.5 to 95.0 ms; no run over 200 ms; the median is under 150 ms. No watch note.** LCP median 315 ms. CLS 0.0000 in 10 of 10 cost-view reports (the highest CLS in the run is 0.0107, `/estimates/Q-2099-0001`). Slow 4G (information): 82.0, 96.0, 77.5, 182.5, 80.0 ms, median 82.0.
- **Count:** the leg taken at N does not count at N-prime (`src/` changed, DL-806 (1) (d)). **Nightly 50266727925 is leg 1 of 2 at N-prime.** Not a leg: the scheduled 50240891681 (head `45ca1ecd`) and the measurement-branch Nightly 50269784899 (`measure/prf-d02-nprime`, now `completed`, conclusion `failure`; QA did not read it, it is reviewer-performance's and master's). DEF-200 stays open; G8 does not wait.

## 7. What blocks "N-prime evidence complete"

QA's own items (B1 to B5) are done. What remains is not QA's to close:
1. **F-2 (Sev-3 candidate, ux-expert) and F-1 (Sev-3 candidates):** master's grading (DL-834 (2) (ii)). **New fact for that grading: the CI evidence behind DL-829 (5) and the #1146 baseline case (SCR-06 name column 56 px at every width) was read before the stored width is applied, so it neither confirms nor contradicts F-2.** Settling it needs the print-only run of section 1. If it reads 0 px at 248 px, F-2 is a product finding; if it reads 56 px, F-2 is a local-font effect and the baseline case is still a test defect.
2. **The coordinator's word on DEF-231** (the vacuous baseline case, Test), held.
3. **The pending reads in DL-834 (2) (i)** (G8-C-DEF145CLS with PRF-D-02 and PRF-NP-02): the measurement Nightly 50269784899 has completed; not read by QA.
4. The ux-expert's re-check is marked PARTIAL (section 6 of that file: loading and error states, SCR-07 terms not run through the analyser); not QA's.

Nothing in this file moves a head, a grade or a gate: grading is master's.
