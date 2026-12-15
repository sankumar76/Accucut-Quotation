# DEF-213: `customers.spec.ts:677` (SQR-29: after a Save, Edit again, typing and Back asks "Leave without saving?") flaky in CI; REOPENED 2026-12-15 because it failed on #1112 (both attempts, [desktop]) and flaked on #1110 ([mobile]), the two CR-04 branches that still carry the test as it was BEFORE the fix; Sev-3, class Test, product not excluded, P2 until the fixed test is on those branches (Jira AQP-640, GitHub #1109)

> **Written 2026-12-15 UTC by qa-engineer** (the file did not exist before: DEF-213 was kept in Jira AQP-640, GitHub #1109 and the decision log only, DL-763 and DL-767). Read only: CI job logs read with `gh` (streamed, none saved), local git refs (no fetch), the decision log. Nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only.**

| Field | Value |
|-------|-------|
| Story / AC | AQP-582 (STORY-14.01) / CR-04 AC-3, AC-5: the customer page's edit mode and its leave guard (SQR-29); the same test body is on the drafts of STORY-14.02 to 14.04 |
| Severity | **Sev-3 Moderate, class Test, product NOT excluded.** It becomes a product defect, and a CLAUDE.md section 9 (2) critical item (the unsaved-changes protection can lose data), the day the FIXED test fails (blob `7d41162802e3`, below) |
| Priority | **P3 (Jira Medium) since 2026-12-15 (the coordinator agreed; Jira AQP-640 set to Medium).** It was P2 (Jira High) while the fixed blob was not on 14.03 and 14.04 and the required E2E check of #1112 was red; the blob is on both now and the 14.03 and 14.04 part of the close rule is met (section at the end). Open until the release unit's run |
| Type | **Test (timing race), product not excluded.** The cause on the unfixed test is DL-763's: after Save the leave guard re-marks its history entry only when the refresh lands, and the test calls `goBack()` straight after the "was saved" status |
| Status | **Reopened 2026-12-15; open.** Closed 2026-12-14 as a test race (DL-763), reopened when `:677` failed on the two branches that still had the unfixed test. The fixed test is on all four CR-04 heads (blob `3264d9d8`) and passed attempt 1 at three widths on each (second reading below, runs 49549667881, 49549677135, 49549694663, 49549708109). **Closes on the release unit's run (DL-783); that run does not exist yet.** The tests are now `customers.spec.ts:736` and `:799` |
| Jira / GitHub | [AQP-640](https://sankumar76.atlassian.net/browse/AQP-640) (Bug; labels `ai-delivery`, `aiid-DEF-213`, `agent-qa-engineer`, `bug`, `cr-04`, `product-not-excluded`, `sev-3`; relates to AQP-582) / [#1109](https://github.com/sankumar76/Accucut-Quotation/issues/1109) (`bug`, `sev-3`, `ai-delivery`), cross-linked. Family: DEF-178, DEF-180. Condition on [#1114](https://github.com/sankumar76/Accucut-Quotation/issues/1114) (release-unit composition) |
| Found by / date | CI; first read by qa-engineer 2026-12-14 (the original record below); recurrence read 2026-12-15 |
| Environment | GitHub-hosted runner, `Stage 12: E2E`, Playwright Chromium, projects `desktop`, `tablet`, `mobile` |

## The test (unchanged since the original record)
`tests/e2e/customers.spec.ts`, "the edit mode (CR-04 AC-3, AC-5) > SQR-29: after a Save, Edit again, typing and Back asks 'Leave without saving?'; Keep editing keeps the text and the address has no ?edit=1; leaving goes to the list". Steps: make a customer, open it by the row pencil, fill Address, Save, wait for the "was saved" status, Edit, fill a second Address, `page.goBack()`, expect the alertdialog "Leave without saving?".

## Original record (2026-12-14, from #1109)
Signature A (3 runs, 4 failures, attempt 1 only): after `goBack()` the alertdialog "Leave without saving?" is "element(s) not found" after 15 s. Signature B (run 49180298381 at `21f55386`, both attempts): the dialog showed but the click on "Keep editing" hit the 30 s limit, and the retry returned to the read-only address with the typed text gone. Earlier runs: 49180298381 (14.01, tablet, both attempts), 49366786079 (14.02, tablet flaky), 49433269215 (14.02, desktop and mobile flaky), 49437208898 (14.02, tablet flaky). Run 49381459749 is NOT an occurrence (DL-767). Hypothesis: `goBack()` runs before the guard's history entry carries its mark, so Back leaves with no dialog.

## Closure and the fix on 14.01 (DL-763, 2026-12-14 to 15)
`8781c3c4` (`saveAndAwaitRefresh`: Save, then wait for the refresh the page asks for and for it to be drawn, before Edit, the typing and Back) and `1d090964` (a probe that HOLDS the post-Save refresh, then does Edit, typing and Back; it passed at three widths and stays as a regression check on the product's guard). A third commit, `57cb95c2`, did the same for the `:501` Save and added a reload-with-the-refresh-held case. The identical test change reached 14.02 as the plain commit `edd5d839`. DL-763's reopen terms: `:677` or `:699` fails.

## Recurrence, 2026-12-15 (this reopening)
| Run | PR / branch | Head | Result of `:677` |
|-----|-------------|------|------------------|
| 49521702402 | #1112 / `feat/AQP-584-customer-import-confirm` (14.03) | `2cb6d77c` | **[desktop] failed BOTH attempts (18.3 s, retry 22.3 s); the required check "Stages 1 to 11" is red** because the E2E job failed. [tablet] and [mobile] passed |
| 49521541432 | #1110 / `feat/AQP-585-customer-list-download` (14.04) | `913e38b5` | **[mobile] failed attempt 1 (18.1 s), retry passed (5.2 s).** [tablet] and [desktop] passed attempt 1. Run green |

**Failure, all four attempts (same text):** `Error: expect(locator).toBeVisible() failed`, Locator `getByRole('alertdialog', { name: 'Leave without saving?' })`, Expected visible, Timeout 15000ms, "element(s) not found", at `customers.spec.ts:688` (`await expect(dialog).toBeVisible();` straight after `await page.goBack();` at `:687`). This is signature A. It is line 688, not 690: the "Keep editing" steps after it were never reached.

### Why the recurrence is on the unfixed test (blob table; local remote-tracking refs, not fetched)
| Branch | Tip | `tests/e2e/customers.spec.ts` blob | Fix `8781c3c4` in its history |
|--------|-----|-----------------------------------|-------------------------------|
| 14.01 `feat/AQP-582-customer-record-page` | `a79a1d72` | `7d41162802e3adc38547d809949473dffde4e437` | yes |
| 14.02 `feat/AQP-583-customer-import-preview` | `67a5d54c` | `7d41162802e3adc38547d809949473dffde4e437` | yes (as `edd5d839`) |
| 14.03 `feat/AQP-584-customer-import-confirm` | `2cb6d77c` | `ea6f8ba2a717da64d96fe1caf38484c4a8e6d2b7` | **no** |
| 14.04 `feat/AQP-585-customer-list-download` | `913e38b5` | `ea6f8ba2a717da64d96fe1caf38484c4a8e6d2b7` | **no** |

`ea6f8ba2...` is exactly the blob of `7615b3e5` (14.01 before `8781c3c4`). In it the `:677` test has no `saveAndAwaitRefresh` and no held-refresh probe; `7d41162802e3...` has both. So both red runs ran the test as it was when DEF-213 was first found. **The fixed blob has not failed:** the two 14.01 and 14.02 runs after the fix that I read (49474809555 on `a79a1d72`, 49517562993 on `67a5d54c`) list no `customers.spec.ts` test as failed or flaky (their flaky tests are `estimate-tree-width:498` and two `customer-import` ones). That is two runs; it is evidence, not proof. `master` has a different blob of the file (`f829f4ee...`).

### Server log: product or infrastructure? (run 49521702402, shard 4 of 5, the [desktop] failure)
- `:677` attempt 1 ended 10:52:28.5Z after 18.3 s, so it began about 10:52:10Z; the retry ended 10:52:52.1Z after 22.3 s, so it began about 10:52:30Z.
- `[WebServer] Error: aborted` / `uncaughtException` with `code: 'ECONNRESET'` (three lines): **10:52:05.5Z, about 5 s before attempt 1 began**, while `:501`, `:535` and `:566` of the same file (all passed) were running. It is the family DEF-212 and DEF-036 name ("aborted / ECONNRESET").
- `The destination stream errored while writing data` (digest 3305231884): 10:48:06, 10:48:21, 10:48:23, 10:59:22 and 11:00:27Z. **None falls inside a `:677` window.**
- 0 lines of `transient_ref_count` or `panicked` in the shard's log. The server did not stop: tests after both failures passed on the same server (the next `design-system` and `download-marker` cases passed within seconds).
- The same two line types appear in runs where `:677` passed (49521541432 shard 1, 49513206314 shard 3, both with ECONNRESET or stream-errored lines and every job `success`).
- **Verdict: the server lines are noise from aborted connections, not the cause.** The failure is the guard's dialog not being there when the unfixed test presses Back. QA cannot attribute a server line to a page when three workers run at once; it only shows none lies in the failing windows. **No Playwright trace was opened** (CI artefact, not downloaded), so "product not excluded" stays. What supports a test cause: the fixed test's held-refresh probe (`1d090964`) passed at three widths, so the product guard keeps its mark when the refresh is slow.

### Severity and priority
**Sev-3, Test, unchanged.** Not Sev-2: CI only, no wrong result in a real flow shown, and the fixed test has not failed. **Priority P2 (Jira High) while the fixed test is not on 14.03 and 14.04**, because a required check is red on #1112 and one more of the two branches' runs can go red the same way. It returns to P3 when the blob is on both. **If the fixed blob (`7d41162802e3`) fails `:677` or `:699` on any branch or on `master`, it is a product suspect on the unsaved-changes protection: section 9 (2), Sev-2 until a trace says otherwise, test-first fix and a focused review.**

## Route and the fix (the coordinator's ruling, 2026-12-15)
`customers.spec.ts` is one file on four branches. The test-side fix is written ONCE, on 14.01 (`feat/AQP-582-customer-record-page`, #1101), and is applied BY HAND, identically, to 14.02 (done), 14.03 and 14.04 as plain commits (no cherry-pick), and the blob hashes are checked on all four branches. It is not left to composition, because #1112's required check is red now. **The 14.03 developer is copying blob `7d41162802e3` onto 14.03 and 14.04 now.** The condition on #1114: "DEF-213: `customers.spec.ts` is blob `7d41162802e3` on all four CR-04 branches before the release unit merges". Check with `git rev-parse origin/<branch>:tests/e2e/customers.spec.ts` for the four branches (read only).

## Related, not this defect
The same two runs also had `customer-import.spec.ts` retry flakes (14.03 :201 [tablet] and :602 [mobile]; 14.02 :143 [desktop] and :200 [mobile]); they are logged in their own defect, DEF-214 (Jira AQP-641, #1120), not here.

## Second reading, on the four CR-04 heads of 2026-12-15 (later, UTC; qa-engineer; CI job logs read with `gh run view --log`, streamed to the session scratch area, none committed; nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)))
**The close rule (DL-783, unchanged):** first-attempt passes of the two tests at all three widths on 14.03 and on 14.04, then again on the release unit's run; QA closes, no master gate.

**The file.** `tests/e2e/customers.spec.ts` is blob `3264d9d8a539893e807843f1a3cc47b9ab116583` on all four heads (`git rev-parse HEAD:tests/e2e/customers.spec.ts` in the four CR-04 worktrees, read only): 14.01 `35f59f6e`, 14.02 `4432c7e8`, 14.03 `d8982f7c`, 14.04 `d98358d4`. It is no longer `7d41162802e3` (the blob of the first reading): the later commit (`35f59f6e` on 14.01, `9b43dd1f` on 14.02: the held-refresh route uses `isPostSaveRefresh`, SQR-585-20; 1 line added, 3 removed) moved the lines. **The new line numbers, from `git show 35f59f6e:tests/e2e/customers.spec.ts`: the two tests are now `customers.spec.ts:736` (unchanged: "SQR-29: after a Save, Edit again, typing and Back asks 'Leave without saving?'...", which holds the held-refresh probe at `:770`) and `customers.spec.ts:799` (was `:801`: "SQR-29: after a Save, the side menu and then Back open the customer read-only, with no ?edit=1").** Neighbours read in the same runs: `:521` (the keyboard Save, with the reload and the held refresh at `:572`), `:724` (SQR-29, the pencil) and `:814` (SQR-31, once the refresh has landed). The helper `saveAndAwaitRefresh` is at `:121`, `isPostSaveRefresh` at `:111`.

| PR / branch | Run (all `pull_request`, success) | Head | `:736` [mobile] / [tablet] / [desktop] | `:799` [mobile] / [tablet] / [desktop] | `:521`, `:724`, `:814` |
|-------------|------------------------------------|------|----------------------------------------|----------------------------------------|---------------------------|
| #1101 AQP-582 (14.01) | 49549667881 | `35f59f6e` | 7.1 s / 7.5 s / 9.8 s | 4.6 s / 5.0 s / 5.3 s | all nine `✓` |
| #1106 AQP-583 (14.02) | 49549677135 | `4432c7e8` | 12.6 s / 10.4 s / 10.2 s | 7.2 s / 6.9 s / 4.6 s | all nine `✓` |
| #1112 AQP-584 (14.03) | 49549694663 | `d8982f7c` | 7.6 s / 9.0 s / 12.7 s | 4.7 s / 6.4 s / 6.4 s | all nine `✓` |
| #1110 AQP-585 (14.04) | 49549708109 | `d98358d4` | 7.5 s / 14.2 s / 14.9 s | 4.4 s / 6.5 s / 7.9 s | all nine `✓` |

All 24 readings of `:736` and `:799` (and all 36 of the three neighbours) are a plain `✓` with no `(retry #1)`: **first-attempt passes at all three widths on all four heads.** Across the four runs `customers.spec.ts` has **0 lines with `✘` or `retry #`**. The runs' only flaky tests are elsewhere: 14.01 `estimate-calculate.spec.ts:334` and `:342` [tablet] (shard 3) and 14.03 `estimate-review-tree.spec.ts:170` [desktop] (shard 4, DEF-161 family); none is DEF-213. (The 14.03 and 14.04 labels: the brief of this reading had them the other way round; this record, the branch names and DL-790 (c) use 14.03 = AQP-584 = #1112 `d8982f7c` and 14.04 = AQP-585 = #1110 `d98358d4`, and the runs' `headBranch` values agree.)

**Where the close rule stands.** Part one (14.03 and 14.04, three widths, attempt 1): **met again**, on the new heads, on top of the first reading (CI 49537686580 and 49537723061, above). Part two (the release unit's run): **not met, not yet possible**: the release unit is not composed, and these four runs are the individual PRs' runs, not the unit's. **DEF-213 therefore stays open.** Status: Reopened, part one met twice, P3; closes on the release unit's first-attempt passes of `:736` and `:799` at three widths (the lines move again if the unit's blob is not `3264d9d8`; find the two tests by their titles). The fixed test has not failed anywhere I read, so the product suspicion of the Severity row is not triggered.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Opened; Sev-3, Test, product not excluded | qa-engineer | 2026-12-14 | #1109 |
| Fixed on 14.01 | developer | 2026-12-14 to 15 | `8781c3c4`, `1d090964`, `57cb95c2` |
| Closed as a test race | coordinator, master | 2026-12-14 / 15 | DL-763 |
| Applied to 14.02 | developer | 2026-12-15 | `edd5d839` |
| **Reopened:** red on 14.03 (#1112) and flaky on 14.04 (#1110), both on the pre-fix blob | qa-engineer | 2026-12-15 | runs 49521702402, 49521541432 |
| Fixed blob applied to 14.03 and 14.04, four blobs equal to `7d41162802e3` | developer | 2026-12-15 | **Checked by qa-engineer later the same day on the local remote-tracking refs (no fetch by QA; another agent had refreshed them):** `git rev-parse origin/<branch>:tests/e2e/customers.spec.ts` prints `7d41162802e3adc38547d809949473dffde4e437` for all four: 14.01 `a79a1d72`, 14.02 `67a5d54c`, 14.03 `a13a1096`, 14.04 `f8aaf306`. CI on `a13a1096` and `f8aaf306` is not read yet |
| Verified (rule DL-783): `:736` and `:799` (once `:677` and `:699`) pass attempt 1 at three widths on 14.03 and on 14.04, and on the release unit's run; no failure of the fixed test anywhere | qa-engineer | 2026-12-15 | Part one met twice: runs 49537686580 and 49537723061, then 49549694663 (14.03 `d8982f7c`) and 49549708109 (14.04 `d98358d4`); also 49549667881 (14.01 `35f59f6e`) and 49549677135 (14.02 `4432c7e8`), blob `3264d9d8`. **Part two (the release unit's run) pending; not closed** |

## 14.03 and 14.04 part of the close rule: MET (15 Dec 2026 UTC; qa-engineer; CI job logs of both runs read with `gh`, streamed, none saved; nothing run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)))
**The close rule (coordinator, 2026-12-15; QA closes, no master gate):** first-attempt passes of the two tests at all three widths on 14.03 and on 14.04, and again on the release unit's run.

**Test mapping.** The fixed blob `7d41162802e3` moved the lines. The old `:677` ("SQR-29: after a Save, Edit again, typing and Back asks 'Leave without saving?'...") is now **`:736`**; the old `:699` ("SQR-29: after a Save, the side menu and then Back open the customer read-only, with no ?edit=1") is now **`:801`** (`git show 7d41162802e3` lists the `test(` lines at 736 and 801). The coordinator's first guess of `:670` and `:689` is not these tests: they are not in the blob's test list. Neighbours in the same run: `:724` (SQR-29, the pencil opens the plain address) and `:816` (SQR-31); all passed too.

| Run | Branch, head | `:736` | `:801` | Run result |
|-----|--------------|--------|--------|------------|
| CI 49537686580 | 14.03 (#1112), `a13a1096` | [mobile] 11.9 s, [tablet] 8.0 s, [desktop] 15.1 s | [mobile] 6.5 s, [tablet] 6.1 s, [desktop] 9.9 s | all 7 jobs `success`; 1 flaky (`customer-import:602` [desktop], DEF-214) |
| CI 49537723061 | 14.04 (#1110), `f8aaf306` | [mobile] 7.1 s, [tablet] 10.5 s, [desktop] 11.3 s | [mobile] 5.0 s, [tablet] 5.6 s, [desktop] 5.9 s | all `success`; 0 failed, 0 flaky; shards 605 / 632 / 617 / 615 / 614 passed |

All twelve readings are a plain `✓` with **no `(retry #1)`**, so each passed attempt 1; there is no `✘` line for either test in either run. **Met on both branches at all three widths.**

**What stays open:** the release unit's own run (the rule's second part). DEF-213 is **not closed**: status **Reopened, 14.03 and 14.04 part met 2026-12-15; closes on the release unit's first-attempt passes of `:736` and `:801` at three widths** (the numbers will have moved again if the unit's blob differs from `7d41162802e3`; the blob check on the four branches stands). Priority: the condition for P2 (the fixed blob on 14.03 and 14.04) is met, so QA proposed P3 (Jira Medium) and the coordinator agreed the same day: **P3 now** (the header row above is updated).
