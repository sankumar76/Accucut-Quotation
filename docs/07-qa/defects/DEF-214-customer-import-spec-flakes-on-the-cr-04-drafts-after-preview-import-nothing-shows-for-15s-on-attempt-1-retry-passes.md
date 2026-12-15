# DEF-214: `customer-import.spec.ts` flakes on the CR-04 drafts (`:143`, `:176`, `:200`, `:201`, `:213`, `:602`; first seen as `:140` and `:163`): after "Preview import" nothing shows for 15 s on attempt 1 and the retry passes; ten attempt-1 failures in nine runs (the tenth added 2026-12-15, below); Sev-3, class Test, product NOT excluded, P3, fixed before the release unit is composed (Jira AQP-641, GitHub #1120)

> **Logged 2026-12-15 UTC by qa-engineer** on the coordinator's ruling (one Sev-3 defect for the customer-import retry flakes on the CR-04 drafts). Read only: CI job logs of 15 pull-request runs on the three drafts read with `gh` (streamed, none saved), local git refs. Nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). **Invented data only.** The number was confirmed free: no `docs/07-qa/defects/DEF-214-*` file, no Jira issue with the label `aiid-DEF-214`, no GitHub issue named DEF-214.

| Field | Value |
|-------|-------|
| Story / AC | STORY-14.02 (AQP-583, #1106) and STORY-14.03 (AQP-584, #1112): the customer import's Choose, refusal, preview and confirm screens; `tests/e2e/customer-import.spec.ts` (the same tests are on the 14.04 branch, #1110) |
| Severity | **Sev-3 Moderate.** All nine failures passed on the retry; no run was red because of them. Product not excluded (below) |
| Priority | **P3** (Jira Medium). **Merge condition** for the CR-04 release unit (#1114); it does **not** block G8 |
| Type | **Test (timing), product NOT excluded** |
| Status | **New / Open (2026-12-15)** |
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

## Cause (not proved; no trace opened; CI keeps traces only for the retry of a failed test)
The same shape nine times: a 15 s wait for something the press should have produced, then a fast retry. That fits a press on "Preview import" that was lost on a page that had not finished hydrating (the family of DEF-205, a form pressed before hydration; `customers.spec.ts` once lacked the same wait), or a first request that stalled. **Product is not excluded:** if the button can be pressed in a real browser before the page can act on it, a person would see nothing happen. Preview is the read step of the import and the writes are in the confirm step (14.03), as the stories are written, so a lost press costs a second press, not data.

## Route
1. **Test side first:** wait for the page to be ready (the suite's hydration wait) before `setInputFiles` and the press. The fix goes on **14.02** (the branch that holds the file), then the identical change is applied **by hand** to 14.03 and 14.04 as plain commits, and the blob hashes of `customer-import.spec.ts` are compared on the three branches (agents may not merge across branches; the same route as DEF-213). No time-out, retry or assertion is changed.
2. If a trace of a failing attempt shows the press landing on a hydrated page with no effect, it is a **product** defect (a CLAUDE.md section 9 (2) area, because the import changes customer data) and goes to master the same day.
3. **Condition for release-unit composition (#1114):** DEF-214 is fixed, and `customer-import.spec.ts` is one blob on 14.02, 14.03 and 14.04, before the release unit merges. It does not block G8.
4. **Close terms (proposed; master rules):** the fix is on all three branches and the next run of each shows no attempt-1 failure in `customer-import.spec.ts` at three widths.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Opened; Sev-3, Test, product not excluded, P3, release-unit condition | qa-engineer, coordinator | 2026-12-15 | AQP-641, #1120, #1114 |
| Diagnosis (trace of a failing retry, or a hydration wait in the test) | developer | | |
| Fixed on 14.02 and applied by hand to 14.03 and 14.04, one blob | developer | | |
| Verified (next run of each branch, no attempt-1 failure at three widths) | qa-engineer | | |
