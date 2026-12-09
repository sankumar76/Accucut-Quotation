# DEF-194: a Restore write not shown by the page within the wait (`ignore-restore.spec.ts:270` [tablet] dialog still open after Enter, `:303`; `:351` [tablet] status badge not APPROVED at `:360`), attempt 1 on `master` pushes; the retry passes; type Test, product NOT excluded, Sev-3, P2 (widened by DL-656)

> **Logged 2026-12-08 by qa-engineer on master's DL-647 (1):** "A second sighting of that signature on any run, or any sighting away from the head of a shard, gets its own DEF (Sev-3, 'Test, product NOT excluded', cause step reading the stored state, section 9 (2) data-path ground)." Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | CR-01 item 7D, Jira AQP-401 "Ignore and Restore" (Done): AC-1, AC-4, AC-5, AC-8, AC-10 (the Restore dialog, keyboard alone). **No AC is shown to fail:** the case passes on retry and on `f12403c7` |
| Severity | **Sev-3 Moderate** (master, DL-647). Passes on retry; fails closed (a 15 s expect, no wrong value shown) |
| Priority | **P2** (Jira High; raised from P3 by master's DL-656: the data-path signatures now recur on `master` pushes, `:270` twice and `:360` once). Hardening-window item (CLAUDE.md section 9 (3)); owner: the next free lane |
| Type | **Test, product NOT excluded.** Restore is a write: the log cannot say whether the request left, was committed or was answered, so a product cause is not ruled out |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no budget, wait, retry or skip change before it; a product reading goes to master before any fix |
| Found by / date | CI, read by qa-engineer, 2026-12-08 |
| Build / commit | `master` `1e2b5adf` (#1008's squash; the spec and the Restore code are untouched by it) |
| Environment | GitHub-hosted runner, Stage 12 shard 3 of 4, project `tablet` (768 px), `next dev`, 4 workers; draws against `bb719000` 1.400 (`1e2b5adf`), 1.340 (`ba5f586e`) |
| Jira / GitHub | [AQP-561](https://sankumar76.atlassian.net/browse/AQP-561) (Bug; labels `ai-delivery`, `aiid-DEF-194`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; relates to AQP-401 and AQP-1) / [#1020](https://github.com/sankumar76/Accucut-Quotation/issues/1020) (labels `bug`, `sev-3`, `ai-delivery`, `final-review`); cross-linked |

## Steps to Reproduce
CI only (CLAUDE.md section 9 (5)). Stage 12 shard 3 of a `master` push, [tablet]: the case is test 20 or 21 of the shard, about 1.7 minutes in, run by the first worker after set-up.

## Expected Result
The Restore dialog's submit is pressed with Enter (`:302`); the dialog closes, the page heading takes focus, the page-announcer says "<code> restored. It is back as Prepared, in Open." and the estimate is Prepared (`:303` to `:312`).

## Actual Result
`:303`, `await expect(restoreDialog).toHaveCount(0)`: expected 0, received 1, for the 15 s of the expect (33 polls: "locator resolved to 1 element"). Attempt 1 ended at 20.8 s. The retry passed in 9.1 s.

## Evidence
| Run | Where | Attempt 1 | Retry |
|---|---|---|---|
| `master` push 47971562232 (`1e2b5adf`) | shard 3 job 147158648144, test 20, 02:34:52Z, 1.7 min after the shard's "Running" line | 20.8 s, `:303` expected 0 received 1 | 9.1 s, passed |
| `master` push 47956885037 (`ba5f586e`) | shard 3, test 21, 00:50:19Z, 1.7 min in | 20.8 s, the same assertion | 9.1 s, passed |
| PR #1007's run 47853732559 (DL-639 (c)) | shard 3 | 19.1 s | 11.9 s, passed |
| `master` push 47966054302 (`f12403c7`) | shard 3 | passed attempt 1 (11.4 s) | n/a |
The failures sit at the head of shard 3 [tablet], on the cases of the same file that also miss there (`:351`, `:559`, `:609`, DEF-085's list). `:270` is the case that follows a write (the restore); the other three read a page.

## What the log shows, and what it cannot show
The Enter press reached the dialog (the dialog was focused and visible at `:297` and `:300`). The log has no network line, so it does not show whether the POST to the restore route left, how long it took, what it answered, or whether the estimate's stored ignored flag was cleared. The case's own counters (`restores`, `:276`) are not printed on failure.

## Suspected Area (leads, not findings)
(a) A slow answer to the restore POST on a loaded head-of-shard worker that the page awaits before closing the dialog (the 15 s is shorter than the slowest answers seen at that draw). (b) A restore that committed but whose response did not reach the page or did not close the dialog. (c) A restore that did not happen. Only (a) is a test-side issue; (b) and (c) are product.

## Cause step (master, DL-647 (1)), before any change
Read the stored state: at the failure, does the estimate's ignored flag read cleared (`readLayer(owner.id)`, as the case does at `:290`), how many restore POSTs were made (`restores`), and what status and body did the first answer carry, and how long did it take. By step lines (a label and `Date.now()` only, no behaviour change) or by a trace on a draft PR; no budget, wait, retry or skip change first. **A reading of (b) or (c) comes to master before any fix, and a `src` change takes section 9 (2) review with a test first.** QA does not change code.

## Re-grade triggers (QA's proposal; master has set none)
A both-attempt failure of `:270` on a `master` push comes to master and the delivery lead the same day (DL-647 (1), DL-395 (5)); a reading showing (b) or (c) re-types the record to Product at once and brings it to master for the grade.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-561, GitHub #1020) | qa-engineer | 2026-12-08 | this record; DL-647 (1) |
| Cause step (stored state, POST count, answer) | developer (hardening window, next free lane) | | |
| Type and route | master | | |
| Fixed | developer | | |
| Verified (attempt 1 at three widths on a `master` push, and no `:270` failure on the pushes after) | qa-engineer | | |

## The `master` push of `cbd917bf` (CI 47976224332): no recurrence (8 Dec 2026 UTC; qa-engineer; test plan 0.3.297; CI job logs read with `gh`, nothing run or re-run)
`ignore-restore.spec.ts:270` passed attempt 1 at all three widths: 10.7 s [mobile], 8.0 s [tablet], 9.4 s [desktop] raw; `:351` 17.4 / 16.5 / 16.4 s, `:559` 13.6 / 16.5 / 14.2 s, `:609` 13.0 / 19.2 / 15.1 s also passed attempt 1 (no head-of-shard DEF-085 miss either).

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
No recurrence: `ignore-restore.spec.ts:270` passed attempt 1 at all three widths (13.0 s [mobile], 7.5 s [tablet], 10.3 s [desktop] raw); `:351` 25.5 / 21.1 / 21.2 s, `:559` 17.4 / 21.1 / 19.8 s and `:609` 17.5 / 23.0 / 18.7 s also passed attempt 1.

## WIDENED by master's DL-656: `:351` [tablet] joins, the priority goes to P2 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.301; records on master's DL-656, commit bb8a54ad; nothing run or re-run, no kill by name, DL-629 (3))
**Why it joins:** DL-647 (1) admitted `ignore-restore` to DEF-085 only for first-load signatures: (a) part form not found, (b) a navigation or `#page-announcer` wait, (c) a bare time-out with no call log. The two earlier `:351` occurrences failed at `:359` (the announcer), which is (b). On the `master` push of `d2dd5ca9` (CI 48061825627, shard 3 job 147461591017, draw [tablet] 1.333; test 17, 12:41:53Z, 1.4 min in) **`ignore-restore.spec.ts:351` [tablet] ("AC-8: the Restore dialog follows the status underneath > an Approved estimate goes back to the Closed tab, and never says Overdue even past its deadline") passed `:359` and hit the 30 s test time-out (30.2 s) at `:360`, `expect(badgeOf(page)).toHaveAttribute('data-status', 'APPROVED')` ("waiting for locator('[data-slot=\"status-badge\"]').first()"); the retry passed in 16.2 s.** That wait follows a write: a slow first compile and a page that did not follow a completed restore look the same from the log, the same ground as the `:270` exclusion.
**Scope now:** "a Restore write not shown by the page within the wait": `:270` (dialog still open after Enter, `:303`; `master` pushes `ba5f586e` and `1e2b5adf`, #1007's PR run) and `:351` (status badge not APPROVED at `:360`; `d2dd5ca9`'s push). **Severity and type:** Sev-3, Test, product NOT excluded; **priority P2** (Jira AQP-561 High; its summary and #1020's title updated).
**Cause step (DL-647 (1), now for both lines):** when the wait runs out, read the stored state (the estimate's status in the store, and which row it landed on), spec-local, with the section 9 (2) data-path care; no assertion, wait, time-out, retry, `slow()` or `src` change before it.
**Sev-2 line (DL-617 / DL-647):** if the store did **not** restore while the page showed it done, or the restore landed on **another row**, the DEF becomes Sev-2 and goes to the delivery lead the same day.
**Owner:** lane-def158, after DEF-195 and DEF-199, or the first lane that comes free before then.
**`:559` and `:609` stay with DEF-085** (first-load signatures); a both-attempt failure of any `ignore-restore` case on a `master` push goes to master and the delivery lead the same day (DL-647 (1)).

## The `master` push of `23301f3d` (CI 48067759681) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.303)
No recurrence: `ignore-restore.spec.ts:270` passed attempt 1 at three widths (9.4 / 7.6 / 6.8 s raw) and `:351` too (14.7 / 22.0 / 15.8 s [mobile] / [tablet] / [desktop]); no failed or flaky line in the file on the push. (On #1021's PR run `:559` and `:609` [tablet] were head-of-shard DEF-085 occurrences, see DEF-085.)

## The `master` push of `bfa0a3fd` (CI 48074554732): `ignore-restore:351` [tablet] failed in its SET-UP, not at the Restore; `:270` did not recur (8 Dec 2026 UTC; qa-engineer; test plan 0.3.304; CI job logs of run 48074554732 read with `gh`, saved as `qa15-s1..4` and `qa15-int`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`ignore-restore.spec.ts:351` [tablet] failed attempt 1 on this push (shard 3, test 17, 13:53:40Z, draw 1.369) at the **30 s test time-out in the set-up helper** (`POST .../approve`, `support/approved-estimate.ts:40`), **before the Restore was pressed**; the retry passed in 19.3 s. **That is not "a Restore write not shown by the page within the wait"**: no Restore write was attempted, so it does **not** join this DEF's scope (`:270` and `:351`/`:360`). On this push `:351` passed attempt 1 at [mobile] and [desktop]. It is placed under DEF-085 provisionally (see there) and put to master. `:270` passed attempt 1 at three widths (6.9 / 11.7 / 8.7 s raw). The cause step (reading the stored state) is still with lane-def158 after DEF-195 and DEF-199.

## The `master` push of `11173c74` (CI 48084570631) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.305)
No recurrence: `ignore-restore:270` passed attempt 1 at three widths (6.8 / 6.0 / 6.2 s raw) and `:351` too (12.1 / 16.3 / 14.8 s); no failed or flaky line in the file. lane-def158 queue position 2 (DL-659 (3)).

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
No `:360` miss and no failure in `ignore-restore.spec.ts`. Raw (projected): `:270` 6.8 (12.5, low) / 17.5 (25.1) / 4.5 (6.8); `:351` 17.9 (33.0, low) / **27.7 (39.7)** / 13.8 (20.8); `:559` 16.2 / 21.6 (31.0) / 11.9; `:609` 15.9 / 20.4 (29.3) / 13.1. `:351` [tablet] is over 30 s at a draw above 0.9 (budget reading, P2 stays). Queue unchanged.

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; run 48099291695, logs `qa19-s1..4`; draws [mobile] 0.722 (low), [tablet] 1.147 / 1.273, [desktop] 1.200 / 1.028; nothing run, DL-233; no kill by name, DL-629 (3))
No `:360` miss and no failure in `ignore-restore.spec.ts`. `:270` 9.2 s [mobile] (21.0, low) / 10.0 s [tablet] (13.0) / 7.6 s [desktop] (12.2); `:351` 15.1 s [mobile] (34.5, low) / **22.6 s [tablet] (29.3)** / 14.3 s [desktop] (23.0). Queue unchanged (#1043).

## Reading of the `master` push of `0a65d92b`; `unlock:262` cross-reference; DL-666 (4) recorded (8 Dec 2026 UTC; qa-engineer; test plan 0.3.309; CI job logs read with `gh`, saved under the scratchpad as `qa20-*` and `r20c/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
No `:360` miss and no failure in `ignore-restore.spec.ts`: `:270` 6.8 s [mobile, low] / 9.7 s [tablet] (12.1 projected) / 9.0 s [desktop]; `:351` 14.3 s [mobile, low] / **25.6 s [tablet] (31.9)** / 21.1 s [desktop] (22.0). **A related miss in another file, not placed here:** `unlock.spec.ts:262` [desktop] ("AC-5: an estimate unlocked in another window while the dialog was open") failed attempt 1 at the 30 s limit (30.6 s, `expect(#review-unlocked-notice).toBeVisible()` at `:272`) on this push, **29 min into shard 4** (00:01:31Z; began 23:32:44Z), draw 1.582, and passed its retry (27.4 s). It is an approval-area page change not shown within the wait, away from the head of the shard, in a file no record names at that line (DEF-206's table lists `unlock:262`). It has DEF-194's general shape but is a different file and action, so **QA does not place it on DEF-194; it comes to master the same day under DL-659.** **DL-666 (4) (master):** `remove-price:265` [mobile] (AC-4, wrong password; the head of shard 2 on #1049's run): attempt 1 hit the 30 s limit at `:287` with the dialog still open after submit, and the retry passed: DEF-194's signature at the head of a shard, recorded here as a head-of-shard data point, **ungraded**, cross-referenced on DEF-085; `remove-price.spec.ts` joins the shared write trace (`[AQP-561 writes]`) in the PR after #1043, owned by lane-def158; a second such miss away from the head is DEF-194's ground in full.

## Two more readings on #1048's run 48195336561: `approve-override.spec.ts:375` (second sighting of the case) and `remove-price.spec.ts:256` (head of shard) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.310; master DL-669 (3); CI job logs of #1048's run 48195336561 read with `gh`, saved under the scratchpad as `r20d/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**Placed here by master (DL-669 (3)).** Both attempt 1 at the 30 s test limit, both retries passed.
- **`approve-override:375` [desktop]** (AC-5, "the reason field goes with the difference and no reason is sent or kept"): shard 3, job 147933520542, draw [desktop] 1.364, test 439, 00:41:12Z, **17.5 minutes after the shard's first completed test (master: 17.7), away from the head**; attempt 1 **30.3 s**, retry 26.4 s. **Same signature as the first sighting (#1048's red-first run 48107680278, 15.8 minutes in):** `expect(bodies).toHaveLength(1)` (`:393`) and the key check (`:394`) **passed, so the Approve POST was sent**, and `expect(getByRole('dialog', { name: 'Approve and lock' })).toHaveCount(0)` at `:395` found **1** for the whole 15 s expect, then the 30 s test limit. A **second sighting of this case, both on #1048's PRs**, away from the head: the P1 write trace (DL-665) is the route; QA's reading of the stored state is still pending the trace.
- **`remove-price:256` [mobile]** (AC-4, wrong password): shard 2, job 147933520684, draw [mobile] 1.400, test 35, 00:25:52Z, **2.4 minutes in (master: 2.6), head of shard**; attempt 1 **30.2 s**, failing at `:277` (`#review-price-removed-notice` not visible for 15 s, the 30 s limit); **the retry passed at 29.4 s (0.6 s under the limit)**. A head-of-shard data point, as in DL-666 (4) (the same AC-4 wrong-password case; that record names it `remove-price:265`, the line now reads `:256` at the test and the failing step `:277`).

## FIRST DL-666 measuring push: `bfcb4089` (CI 48215440531) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.313; nothing run or re-run, DL-233; no kill by name, DL-629 (3))
No failure in this record's lines: `ignore-restore:270` 7.9 / 4.4 / 8.4 s and `:351` 12.8 / 9.1 / 18.6 s ([mobile] / [tablet] / [desktop]); `approve-override:375` 16.7 / 11.4 / 20.7 s; `remove-price:256` 10.2 / 12.6 / 17.6 s (`:300` 8.3 / 11.3 / 15.4 s); `unlock:262` 10.4 / 15.6 / 16.6 s: all passed attempt 1. The write-request dialog and notice waits did not time out on any shard.

## SECOND DL-666 measuring push `9016d8f9` (CI 48223743833) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.314; nothing run or re-run, DL-233; no kill by name, DL-629 (3))
No failure in this record's lines: `ignore-restore:270` 5.3 / 8.0 / 6.1 s and `:351` 10.6 / 16.6 / 12.5 s ([mobile] / [tablet] / [desktop]); `approve-override:375` 13.2 / 14.3 / 22.2 s; `remove-price:256` 12.3 / 20.7 / 13.7 s (`:300` 10.3 / 16.0 / 13.4 s); `unlock:262` 11.4 / 12.9 / 13.0 s: all passed attempt 1. **Two measuring pushes, no write-request wait failed on either.**

## Watch reading, `master` push `adf1966a` (CI 48229630953) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.316; nothing run or re-run, DL-233; no kill by name, DL-629 (3))
no failure in this record's lines: `ignore-restore:270` 7.5 / 5.0 / 8.1 s and `:351` 13.7 / 11.6 / 20.9 s; `approve-override:375` 15.2 / 10.7 / 10.7 s; `remove-price:256` 11.3 / 12.6 / 22.5 s and `:300` 9.4 / 11.4 / 17.4 s; `unlock:262` 7.9 / 8.7 / 14.6 s ([mobile] / [tablet] / [desktop]), all attempt 1. Three pushes in a row with no occurrence.

---
## #1068 (remove-price joins the `[AQP-561 writes]` trace) squashed as `02b6422d` (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.325)
Recorded as relayed by master, and checked on the run of record 48261285227 (head `f7ddc9d5`, pull_request, `success`): five shards, 0 failed, 0 `Test timeout of`; the remove-price units passed at three widths (9 per width, 27 in all), with no trace line (the trace prints only when a write stalls). `e2e6045e`'s push (CI 48261220032) came before the squash. Nothing in this DEF's scope changes.

---
## First `master` push with remove-price on the `[AQP-561 writes]` trace: `02b6422d` (CI 48266190163) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.327)
No trace line printed, as expected: the trace prints only on a failed case, and this push has 0 failed and 0 flaky in all five shards. The remove-price units passed at three widths. Nothing to read yet.
