# DEF-215: `estimate-calculate.spec.ts:334` and `:342` [tablet] ("AC-9: axe finds 0 violations in the blocked / prepared state ...") both failed attempt 1 together at the head of shard 3 on the 14.01 draft's PR run (49549667881): `form[data-part-form]` not found for 15 s (time-out mode), both retries passed; a DEF-085 first-load signature in a file that is not on DEF-085's list; Sev-3, class Test, product not excluded, P3

> **Logged 2026-12-15 UTC by qa-engineer** at the coordinator's request (map the flakes seen in the CR-04 runs to defects, or open a new one). Read only: the CI job log of run 49549667881 (and, for comparison, 49549677135 and 49549694663) read with `gh run view --log`, streamed to the session scratch area, none committed. Nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)). Invented data only. The number was confirmed free: no `docs/07-qa/defects/DEF-215-*` file on any ref, no GitHub issue named DEF-215. **Jira and GitHub: not opened by this record** (the brief says do not post); the coordinator or orchestrator opens AQP / GitHub issue with the labels `ai-delivery`, `aiid-DEF-215`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`.

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.x (the Calculate screen), `estimate-calculate.spec.ts` AC-9 (keyboard, sticky bar, width and accessibility). **No AC is shown to fail:** the failing step is the wait for the part form to open (`openForm` / `waitForForm`, and the same `expect` at `:348`), before any axe check ran |
| Severity | **Sev-3 Moderate.** Both attempt-1 failures passed on the retry; the run was `success` (2 flaky). No both-attempts failure |
| Priority | **P3** now (Jira Medium). **P2 if it recurs on a `master` push** (a time-out-mode attempt-1 failure on a `master` push is RISK-051's own trigger; DL-704 graded DEF-211 P2 on that ground) |
| Type | **Test, product not excluded.** Cause not observed: no trace or page snapshot is available (CI uploads no Playwright artifacts, #1123 after G8; `trace: 'on-first-retry'` gives none for attempt 1). The signature is DEF-085's first-load family |
| Status | **New / Open (2026-12-15).** Awaits master's ruling on whether `estimate-calculate.spec.ts` joins DEF-085's head-of-shard list (Route) |
| Found by / date | qa-engineer, 2026-12-15 (CI pull-request run 2026-12-15 13:20Z to 13:50Z) |
| Build / commit | PR #1101 (AQP-582, STORY-14.01, branch `feat/AQP-582-customer-record-page`, a draft), head `35f59f6e`, CI run 49549667881, `pull_request`, conclusion `success` |
| Environment | GitHub-hosted runner, `Stage 12: E2E`, shard 3 of 5 (619 tests, 3 workers), Playwright Chromium `[tablet]` |

## What failed
Two cases of the same describe, run side by side on two of the three workers right after the shard's set-up:

| Test | Attempt 1 | Where it stopped | Retry |
|------|-----------|------------------|-------|
| `:334` "AC-9: axe finds 0 violations in the blocked state, and the page does not scroll sideways" (test 5) | 17.9 s, ended 13:22:56.96Z | `expect(locator('form[data-part-form]')).toBeVisible()` at `support/part-form.ts:97`, called by `waitForForm` from `openForm` (`support/part-form.ts:122`, spec `:335`): "Timeout: 15000ms", "element(s) not found" | passed, 20.2 s (test 10) |
| `:342` "AC-9: axe finds 0 violations in the prepared state, and the page does not scroll sideways" (test 7) | 17.6 s, ended 13:22:56.80Z | the same `expect` at spec `:348`, after `page.goto('/estimates/<code>')` and sign-in: "Timeout: 15000ms", "element(s) not found" | passed, 20.3 s (test 9) |

The print-only `[AQP-561 writes]` lines for both say `attempt=1 failed contexts=1 ... no write was sent`, so the failure came before any write: the page never showed its form. The run's log has **0** `Test timeout of` lines; the limit that ran out is the auto-retrying `expect`'s 15 s. Under DL-660's rule for later reads that is **time-out mode**.

**Place in the shard.** "Running 619 tests using 3 workers, shard 3 of 5" at 13:21:50Z; the set-up tests ended at 13:22:37Z (the Users set-up, 37.0 s). The two failing attempts began at about 13:22:39Z, about 49 s after the "Running" line: **the first spec tests of the shard (tests 5 and 7), inside the first 3 minutes.** The third worker ran `estimate-cleared.spec.ts:57` (test 6, finished 13:22:51Z). **The retries were slow too** (20.2 and 20.3 s, against 6.4 to 7.6 s for the same cases elsewhere), so the pages were slow to open on that worker during that minute: it is the open of the page, not a lost press.

**Comparison, the same two cases [tablet], shard 3, passing attempt 1 on the sister runs of the same minute:** #1106 (14.02, run 49549677135, head `4432c7e8`): `:342` 6.4 s, `:334` 6.9 s; #1112 (14.03, run 49549694663, head `d8982f7c`): 7.6 s and 6.9 s. Those two runs have no `estimate-calculate` flaky line (49549677135 has 0 `✘` and 0 flaky lines at all). **The earlier note that put these two flakes on 14.02 (#1106) was wrong; they are on 14.01 (#1101, AQP-582).** DEF-214's record (term 4) had the branch right.

## Classification and the placement under existing defects
| Candidate | Fit | Why placed or not |
|-----------|-----|-------------------|
| **DEF-085** (the estimate screen's first load at the head of a shard; Sev-3, accepted for G8) | **Same signature**: DL-647 (1)'s first-load list item (a), `form[data-part-form]` not found, within the first 3 minutes of a shard, passing on retry | **The file is not on DEF-085's list.** The list is the #721 cases (`estimate-form-choice`, `estimate-form-sections`, `workspace-tree-width`), then `estimate-form.spec.ts` (DL-640 (b)) and `ignore-restore.spec.ts` (DL-647 (1)); DEF-085's own record says `estimate-calculate:139` "is not a DEF-085 line". A file joins by master's ruling, not by QA's reading. Same precedent as DEF-197 (DL-652 (2): "the file is not on DEF-085's list, so QA's record and type stand") |
| DEF-063 (`estimate-fasteners` form not visible at the start of shard 4) | Same wait, closed 2026-11-22 as a cold first compile | Closed; a different file; not reopened without a ruling |
| DEF-198, DEF-197 | Reload that never reaches `load`; late form after a link press | Different signatures (DEF-198 away from the head of a shard; DEF-197 a link press) |
| DEF-206, DEF-204 | Budget readings over 25 s raw on passing attempts | Neither applies to an `expect` that ran out; the retry readings (20.2 and 20.3 s) are under their 25 s clause |
| DEF-161, DEF-214, DEF-213 | axe flakes; customer-import; customers | Not the same page or step |

**So: new, DEF-215, linked to DEF-085 as its signature family.** If master extends DEF-085's list to this file, DEF-215 folds into DEF-085 as two ungraded head-of-shard occurrences (as `estimate-form` and `ignore-restore` did) and is closed as a duplicate.

## Bearing on N's regression of record (DL-780 (a1); N = #1115's squash)
This is a **PR run** of a draft, not a `master` push, so it counts nowhere yet. **If the same pair (or any `form[data-part-form]` miss) happens on N's push, that push is not clean:** DL-660 says an attempt-1 failure is time-out mode if its error reports any limit running out, and DL-688 says a time-out at the head of a shard "still breaks 'clean' (DL-660) and fires RISK-051's trigger" even for DEF-085's own cases. RISK-051 (CLOSED by DL-722) would reopen at 9 (DL-722 (4)). A pass on retry does not make the push red, but it does break "clean" and master's G8-record ruling on N has to say what it does with it. The run on N is one run, and the 14.02 and 14.03 runs of the same minute passed these cases at 6.4 to 7.6 s, so the chance is real but small; QA cannot give a rate from one sighting.

## Route
1. **Master rules** whether `estimate-calculate.spec.ts` joins DEF-085's head-of-shard list for misses with a first-load signature that pass on retry (the DL-640 (b) and DL-647 route). QA proposes **yes, narrowly** (the same three signature items, first 3 minutes of a shard, passing on retry, and only the `form[data-part-form]` item), because the wait, the place in the shard and the slow retry are DEF-085's own shape and a separate record per file adds nothing.
2. If master says no, DEF-215 stays its own Sev-3 record with a watch: a second sighting on any run, or any sighting away from the head of a shard, gets a cause step (what request was pending when the form did not show) and may be graded up.
3. No test change is proposed: the wait is the suite's own 15 s `expect`, and a longer wait or a retry-count change is not the fix (the suite's rule). No product signal exists to ask for a product change.
4. Diagnosis stays limited until CI keeps a trace or page snapshot of a failing attempt 1 (#1123, after G8).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Opened; mapped (DEF-085 signature, file not on its list) | qa-engineer | 2026-12-15 | run 49549667881, shard 3 [tablet], tests 5 and 7 |
| Master's ruling on DEF-085's list | master | | not yet ruled |
| Fixed / folded into DEF-085 | | | |
| Verified | qa-engineer | | |
