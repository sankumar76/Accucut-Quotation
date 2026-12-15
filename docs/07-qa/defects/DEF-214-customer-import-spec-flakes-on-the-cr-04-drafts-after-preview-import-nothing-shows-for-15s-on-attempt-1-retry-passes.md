# DEF-214: `customer-import.spec.ts` flakes on the CR-04 drafts (`:143`, `:176`, `:200`, `:201`, `:213`, `:602`; first seen as `:140` and `:163`): after "Preview import" nothing shows for 15 s on attempt 1 and the retry passes; ten attempt-1 failures in eight runs (the tenth added 2026-12-15, below); Sev-3, class Test, test fault, the product behaves by design (see Diagnosis), P3, fixed before the release unit is composed (Jira AQP-641, GitHub #1120)

> **Logged 2026-12-15 UTC by qa-engineer** on the coordinator's ruling (one Sev-3 defect for the customer-import retry flakes on the CR-04 drafts). Read only: CI job logs of 15 pull-request runs on the three drafts read with `gh` (streamed, none saved), local git refs. Nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only.** The number was confirmed free: no `docs/07-qa/defects/DEF-214-*` file, no Jira issue with the label `aiid-DEF-214`, no GitHub issue named DEF-214.

| Field | Value |
|-------|-------|
| Story / AC | STORY-14.02 (AQP-583, #1106) and STORY-14.03 (AQP-584, #1112): the customer import's Choose, refusal, preview and confirm screens; `tests/e2e/customer-import.spec.ts` (the same tests are on the 14.04 branch, #1110) |
| Severity | **Sev-3 Moderate.** All ten failures passed on the retry; no run was red because of them. Product behaviour by design (Diagnosis below) |
| Priority | **P3** (Jira Medium). **Merge condition** for the CR-04 release unit (#1114); it does **not** block G8 |
| Type | **Test (T): the tests run three at a time against a pool of two places; the product refuses by design (Diagnosis below). The refusal itself is not directly observed** |
| Status | **Open, diagnosed (T), fix not made (2026-12-15)** |
| Jira / GitHub | [AQP-641](https://sankumar76.atlassian.net/browse/AQP-641) (Bug; labels `ai-delivery`, `aiid-DEF-214`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `cr-04`, `product-not-excluded`; relates to AQP-583, AQP-584 and AQP-640) / [#1120](https://github.com/sankumar76/Accucut-Quotation/issues/1120) (`bug`, `sev-3`, `ai-delivery`), cross-linked. Condition posted on [#1114](https://github.com/sankumar76/Accucut-Quotation/issues/1114) |
| Found by / date | CI pull-request runs, 2026-12-15 01:00Z to 11:15Z; read by qa-engineer the same day |
| Environment | GitHub-hosted runner, `Stage 12: E2E`, Playwright Chromium, `desktop`, `tablet`, `mobile` |

## What failed
In every one of the ten, the page shows nothing after the press on "Preview import" (`previewButton(page).click()` after `setInputFiles`): the expected result is "element(s) not found" for the full 15 s expect time-out, so attempt 1 takes 16.1 to 17.1 s. The retry shows the same result 1.7 to 4.0 s after it starts (`:602` is a longer test: 10.9 s). Expected results seen missing: the heading "Columns without a heading that hold data (1)", the guess text '"Mobile No." may be the "Mobile" column renamed.', the alert "This file cannot be imported." with its row-1 sentence, the button "Choose another file", the text "Customer Code (repeated as Customer Short Name)", and on the confirm card the button "Import 2 customers" (`toBeEnabled`).

| # | Test (line on that head) | Width | Run, PR / branch, head | Attempt 1 | Retry |
|---|---|---|---|---|---|
| 1 | `:140` "Choose another file" returns to Choose with focus | desktop | 49433269215, #1106 (14.02), `d192681d` | 16.3 s | 2.6 s |
| 2 | `:163` a refusal with the pair and another repeated heading | mobile | 49455376200, #1106 (14.02), `717c3bb5` | 16.7 s | 4.1 s |
| 3 | `:143` "Choose another file" (test 1, moved) | desktop | 49517562993, #1106 (14.02), `67a5d54c` | 17.0 s | 3.1 s |
| 4 | `:200` a column with data and no heading is refused whole | mobile | 49517562993, #1106 (14.02), `67a5d54c` | 16.1 s | 1.9 s |
| 5 | `:201` (test 4, moved) | tablet | 49495219248, #1112 (14.03), `b49e9b95` | 16.3 s | 4.0 s |
| 6 | `:176` a heading missing and a column renamed: the guess is shown | mobile | 49489610251, #1112 (14.03), `4fe56018` | 16.4 s | 1.7 s |
| 7 | `:201` (test 4) | tablet | 49521702402, #1112 (14.03), `2cb6d77c` | 16.7 s | 3.7 s |
| 8 | `:602` a wrong password says so and saves nothing, the right one saves | mobile | 49521702402, #1112 (14.03), `2cb6d77c` | 17.1 s | 10.9 s |
| 9 | `:213` the heading chips are small mono tags | mobile | 49503747022, #1110 (14.04), `841dea48` | 16.1 s | 2.5 s |
| 10 | `:602` a wrong password says so and saves nothing, the right one saves (added later 2026-12-15) | desktop | 49537686580, #1112 (14.03), `a13a1096` (the head that carries the fixed `customers.spec.ts`) | 16.9 s | 11.1 s |

Test 10: the same failure as test 8: `expect(getByRole('button', { name: 'Import 2 customers' })).toBeEnabled()` at `customer-import.spec.ts:608`, "element(s) not found" after 15 s; the retry passed. The run was green (1 flaky). It is the first sighting on a head that already has DEF-213's fix, so the two defects are independent: `customers.spec.ts` passed there. The 14.04 run on `f8aaf306` (49537723061) had no failure and no flaky test.

By width (ten): mobile 5, desktop 3, tablet 2. By branch: 14.02 four, 14.03 five, 14.04 one. None on `master` (the file is not there). Lines move between branches: the same tests sit at `:143`, `:163`, `:175`, `:200` and `:216` on 14.02, one line further on 14.03, and a few lines earlier on 14.04. The coordinator's `:176` and `:213` are tests 6 and 9; they were found in the logs (the earlier runs' lines are those of 14.03 and 14.04).

**Runs checked** (all `pull_request`; heads in the table above): 14.02 `49517562993`, `49492641119`, `49455376200`, `49449433855`, `49437208898`, `49433269215`; 14.03 `49513206314`, `49508311773`, `49495219248`, `49489610251`, `49476452715`, and `49521702402`; 14.04 `49510368705`, `49503747022`, `49492976769`, `49454321382` and `49521541432` (no `customer-import` failure on the last). Runs not scanned: cancelled ones and runs before 2026-12-15 00:50Z.

## Not part of this defect
Runs where tests of this file failed BOTH attempts on earlier heads: `:439` / `:440` on 14.02 `7f4c3805` and 14.03 `f8d44ce7` (all three widths), and `:587` / `:588` on 14.03 `f8d44ce7`, `4fe56018` and `b49e9b95`. The assertions are other ones (a table cell `hidden`; the "Import 2 customers" button not focused). They are not flakes; the later heads pass them (on `2cb6d77c` only the first attempt of `:602` failed). I did not read them further.

## Diagnosis (qa-engineer, 2026-12-15 UTC): (T) a test fault; the product behaves by design. Leading cause, not directly observed
**Cause: the import's reading takes a place in the export pool, the pool has 2 places, CI runs 3 workers, and the tests of this file run in parallel. When three previews are pressed together, the third is refused with 503 `EXPORT_BUSY`, which is the designed answer. The test does not expect it, so it waits 15 s for a result that will not come. The retry runs when the neighbours are no longer in the same step, and passes.** This replaces the first "Cause" text of this record (a press lost before hydration, the family of DEF-205). That text is withdrawn: on this screen "Preview import" is a plain button with no form, disabled until the file has been chosen, and the failing line is the wait after the press, so a press lost before hydration does not fit (and DEF-205's fix, `GuardedForm`, concerns forms).

**Read-only evidence (14.03 head `a13a1096`, CI run 49537686580, shard 4, and the logs of seven more runs):**
| Question | Finding | Where |
|----------|---------|-------|
| Does the import's preview use the export pool? | Yes. The reading runs in the export thread and takes a place first; a busy pool is 503 `EXPORT_BUSY` with `Retry-After`, "never queued". An import "competes with exports for the 2 places (ADR-017)" | `src/server/export/thread-runner.ts` (header comment), `src/server/composition.ts` (the one pool, "ADR-017: 2 places", "503 `EXPORT_BUSY` with `Retry-After` for both"), `src/server/services/customer-import-service.ts` step 3 |
| How many places? | 2 | as above |
| How many workers per shard in CI? | 3 (`CI_WORKERS = 3`, `workers: IN_CI ? CI_WORKERS : LOCAL_WORKERS`). The three share one server and one pool | `playwright.config.ts` |
| Do the tests run in parallel inside a shard? | Yes. `fullyParallel: true`; `customer-import.spec.ts` has no `serial` or `describe.configure`. The three workers take its tests (and the three widths) in turn, so three previews or confirms can be pressed together | `playwright.config.ts`, `tests/e2e/customer-import.spec.ts` |
| Does the product refuse as designed, and is that tested? | Yes. A 503 `EXPORT_BUSY` is shown as a busy notice, the file stays chosen, and the notice says to press "Preview import" again. Test `:108` proves the notice, with the answer mocked | `src/lib/masters/customer-import-client.ts`, `use-customer-import.ts`, `customer-import.spec.ts:108` |
| What does every failing attempt wait for? | The first thing the press should have produced: `:602` and `:201` and the others fail at the first `expect` after `chooseRows` (the press); for `:602` it is `toBeEnabled` of "Import 2 customers" at `:608`, "element(s) not found" after 15 s. A busy notice would leave exactly this | CI log, job 152518236397 |
| Were other import tests running when the failing attempt pressed? | **Yes in 10 of 10 occurrences.** From each log line's end time and duration, two other `customer-import.spec.ts` tests of the same shard and width were running in the first 1.3 s of the failing test (all three workers were on this file). For run 49537686580 (`:602` desktop, started about 12:27:28Z): `:565` (started about 12:27:27.5Z, 4.9 s) and `:440` (started about 12:27:26.7Z, 11.5 s). The same pairs are in the other logs (for example `:201` tablet with `:217` and `:176`; `:143` desktop with `:163` and `:175`; `:163` mobile with `:175` and `:143`; `:602` mobile with `:565` and `:440`) | CI logs of runs 49433269215, 49455376200, 49489610251, 49495219248, 49503747022, 49517562993, 49521702402, 49537686580 |
| Does the busy text, `EXPORT_BUSY` or a 503 appear in the failing job's log? | **No.** The `list` reporter prints no page text, and the server log has no line for a refusal in the window (no server error line between 12:23:14Z and 12:28:46Z). The page snapshot (`error-context.md`) is written inside the runner's `test-results` folder, but `ci.yml` uploads no Playwright artifact, so it is not available. A trace does not exist for attempt 1 (`trace: 'on-first-retry'`) | job log; `playwright.config.ts`; `.github/workflows/ci.yml` |

**What is proved and what is not.** Proved: the product can refuse a third concurrent reading by design, the CI setup (3 workers, 2 places, parallel) makes a third concurrent reading possible, and every one of the 10 failures began with two other import tests running. **Not proved:** that the refusal itself happened in those runs. Nothing in the logs shows the status of the preview request. The other import tests that overlapped did not fail, which is as expected, because a refusal needs the three readings to overlap, and a reading is short. A different cause that also depends on load (a first request that stalled) is not excluded by the logs alone; the print-only capture below settles it.

## Route
1. **Fix direction for the 14.03 developer (test side, no product change):** make the test **tolerate the designed refusal**: when the preview answers 503 `EXPORT_BUSY`, press "Preview import" again after the `Retry-After` the answer carries (the product's own instruction to the Admin), then continue. **Or** stop the tests of this file running in parallel inside a shard (`test.describe.configure({ mode: 'serial' })` or the equivalent), so no more than one reading is pressed at a time. **Not** a longer time-out and **not** a changed retry count (the suite's rule: never widen a timeout). The first way also keeps the busy test `:108` meaningful and does not slow the shard; the choice is the developer's.
2. **With the fix work, a print-only capture** (no assertion, nothing weakened): log the status and the time of every preview and confirm response in this file (for example from a `page.on('response')` listener that prints one line), so the next run shows directly whether a 503 `EXPORT_BUSY` preceded each retry. If a failing attempt shows **a 200 with no result on screen, or no response at all**, the diagnosis (T) is wrong: it is then a product defect (a CLAUDE.md section 9 (2) area, because the import changes customer data) and goes to master the same day.
3. **Where the fix goes:** on **14.02** (the branch that holds the file) and then the identical change is applied **by hand** to 14.03 and 14.04 as plain commits, and the blob hashes of `customer-import.spec.ts` are compared on the three branches (agents may not merge across branches; the same route as DEF-213). The developer on 14.03 may start there if 14.02 is not open; the three blobs must be equal before the release unit is composed.
4. **Condition for release-unit composition (#1114):** DEF-214 is fixed, and `customer-import.spec.ts` is one blob on 14.02, 14.03 and 14.04, before the release unit merges. It does not block G8.
5. **Close terms (proposed; master rules):** the fix is on all three branches and the next run of each shows no attempt-1 failure in `customer-import.spec.ts` at three widths, **and** the capture of step 2 shows the status of the preview responses on those runs.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Opened; Sev-3, Test, product not excluded, P3, release-unit condition | qa-engineer, coordinator | 2026-12-15 | AQP-641, #1120, #1114 |
| Diagnosis: code and CI-log reading; (T), leading cause not directly observed (no trace or page snapshot exists for attempt 1) | qa-engineer | 2026-12-15 | this section |
| Print-only capture of the preview and confirm response status and time, with the fix work | developer | | |
| Fixed on 14.02 and applied by hand to 14.03 and 14.04, one blob | developer | | |
| Verified (next run of each branch, no attempt-1 failure at three widths) | qa-engineer | | |
