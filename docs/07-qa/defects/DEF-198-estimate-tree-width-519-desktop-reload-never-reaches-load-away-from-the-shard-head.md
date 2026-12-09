# DEF-198: `estimate-tree-width.spec.ts:519` [desktop] ("DEF-085, DL-391: and when the code of the controls arrives they appear in place ..."): `page.reload` "waiting for navigation until load" ran to the 30 s test time-out on attempt 1, twice, away from the head of shard 4 (#1008's PR run, 10.2 minutes in; the `cbd917bf` push, about 8 minutes in); the retry passes; type Test, product NOT excluded, Sev-3, P2

> **Logged 2026-12-08 by qa-engineer on master's DL-652 (1).** The signature "a reload or navigation that does not reach `load` within the time-out, away from the head of the shard" **leaves DEF-085** (which keeps the head-of-shard first-load signatures, Sev-3, accepted for G8). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | AQP-426 (STORY-CR01.3E, the resizable parts tree panel); the case is titled for DEF-085 and DL-391 (the controls' code arrives late and they appear in place). **No AC is shown to fail:** the retry passes |
| Severity | **Sev-3 Moderate** (master, DL-652 (1)). Fails closed (a time-out); passes on retry |
| Priority | **P2** (master, DL-652 (1)); Jira High. Hardening-window item |
| Type | **Test, product NOT excluded.** The `load` event waits for every resource of the page, so one request that never finishes (an image, a font, a stream) would hold it. Master's hypothesis, **to test and not a finding**: a resource on the estimate pages that does not finish, consistent with DEF-196 (an `<img>` whose `naturalWidth` stayed 0 for 15 s) |
| Status | **Verified and CLOSED on `8245ceae` (DL-684 (2), 9 Dec 2026); the `[AQP-565 reload]` lines come out by one test-only PR (last section).**
| Found by / date | CI, read by qa-engineer, 2026-12-08 (#1008's PR run, read 8 Dec, DL-648 (1); the `cbd917bf` push, DL-649's watch) |
| Environment | GitHub-hosted runner, Stage 12 shard 4 of 4, project `desktop` (1366 px), `next dev`, 4 workers, test time-out 30 s, expect 15 s, one retry; invented data only |
| Jira / GitHub | [AQP-565](https://sankumar76.atlassian.net/browse/AQP-565) / [#1031](https://github.com/sankumar76/Accucut-Quotation/issues/1031), cross-linked (relates to AQP-426, AQP-441 (DEF-085, history), AQP-563 (DEF-196, hypothesis only) and AQP-1; labels `ai-delivery`, `aiid-DEF-198`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`) |

## Occurrences
| Run | Place in shard 4 | Draw | Attempt 1 | Retry |
|---|---|---|---|---|
| #1008's PR run 47966107509 | 10.2 minutes | 1.250 | 30 s time-out, `page.reload` "waiting for navigation until load" | passed |
| `master` push of `cbd917bf`, CI 47976224332, job 147174130793, test 208, 03:15:46Z | about 8 minutes (set-up 03:07:28Z, first test 03:08:05Z) | 0.967 | **30.0 s; `Error: page.reload: Target page, context or browser has been closed`, "waiting for navigation until \"load\"", "navigated to http://localhost:3100/estimates/Q-9999-..." at `:526`** | 11.6 s, passed (03:17:44Z) |

Both are away from the head (outside the first 3 minutes) on a normal-speed runner (draw 0.967 and 1.250), so a first-compile explanation does not fit. On the push, the same file's `:497` passed attempt 1 (10.2 s) and the serial group re-ran with `:519`; only `:519` is the flaky line.

## Steps to Reproduce
CI only (CLAUDE.md section 9 (5)). `:519` holds the code of the controls back (`holdControlsCode(page, 'hold')`, `:523`), stores a width of 400 (`:525`), reloads (`:526`), reads the form (`waitForForm`, `:527`), then focuses a field, releases the held code and expects the form first, the controls to appear in place, nothing to move and the focus to stay.

## Expected Result
`page.reload` reaches `load` within the time-out, `waitForForm` (`:527`) finds the form, and the assertions after it hold.

## Cause step (master's DL-652 (1), exactly; DL-640 (a) terms)
Spec-local step lines on `:519`. **During the reload, a passive `request`, `requestfinished` and `requestfailed` listener prints any request still pending 10 s into the wait (path only, resource type, time sent), and the reload's own timings.** No assertion, wait, time-out or `src` change. (The case holds a chunk deliberately; the step lines must name that held request apart from any other pending one, by path, so the log can tell the case's own gate from a request that is stuck.)

## Same-day trigger and product signal (master's DL-652 (1), exactly)
**Product signal (to master the same day; type Product; a `src` fix gets the section 9 (2) review if it touches a listed area, and a test that fails first):** a named application request (an API route, an RSC request, a picture or a font served by the app) left pending or failing. **QA's proposal, master's word:** a further miss of the signature on any run after the step lines are on `master` also comes to master the same day.

## Close rule (QA's proposal)
The step lines have run on two `master` pushes with no `:519` attempt-1 failure and no named pending request, or the cause step has read a failure and the ruling it led to has landed.

## Related
DEF-085 (history; keeps the head-of-shard first-load signatures), DEF-196 (`estimate-picture:115`, hypothesis only), DEF-161 (the other intermittent a11y findings, not related by cause).

## Master's DL-653: the earlier `estimate-tree-width:497` occurrence moves here as the first (historical) data point, ungraded; and the cause-step evidence from the same shard (8 Dec 2026 UTC; recorded by qa-engineer; records only)
**The first data point (dated):** `estimate-tree-width.spec.ts:497` [desktop] (the DEF-085 / DL-391 case "the form comes first ... the stored 400 px is applied"), on the `master` push **47780251687** (`202c3633`), shard 4 at **draw 1.60** (the slowest of that run): attempt 1 failed at 08:39:39Z at 30 s, `page.reload: Target page, context or browser has been closed` while navigating to the estimate (`:504` at that commit); the serial group's retry passed (20.7 s, and its other cases re-ran: 4.9 to 21.3 s). **Ungraded.** The same file and the same signature as this DEF: a reload or navigation that does not finish inside the time-out, away from the start of the shard. DL-652 (1) moved the signature out of DEF-085, so this evidence comes with it. The record of that push stays in DEF-085's section for `202c3633`, which keeps a one-line pointer here. With it, the signature has **three dated data points: 202c3633's push (draw 1.60), #1008's PR run (1.250) and the `cbd917bf` push (0.967).**
**Cause-step evidence (DL-653):** on the same shard of that push, **within 3 minutes of the `:497` miss**, `export-refusal.spec.ts:93` [desktop]'s plain `page.request.get` on `/export` hung to the test time-out (08:41:07Z; the retry passed), and `formula-editor.spec.ts:64` [desktop] timed out (08:42:28Z, the "Formula" combobox not found; the retry passed in 15.5 s). That is a request that never answered, near the reload; the pending-request listener of the cause step above is built to test exactly that. **Neither of those two lines moves: each stays where QA placed it** (DEF-085's `202c3633` section; QA's shown-to-master note). This is evidence for the hypothesis, not a finding.

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
No recurrence: `estimate-tree-width.spec.ts:519` passed attempt 1 at [desktop] in 14.8 s (draw 1.588) and `:497` in 13.1 s; no failed or flaky line in the file. The pending-request step lines are not on `master` yet. (The four head-of-shard `estimate-form` misses of this push are DEF-085 occurrences: `form[data-part-form]` not found, see DEF-085.)

## A data point on #1036's PR run 48062467348 (head `32b68fc0`, `pull_request`, all jobs `success`) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.304; shard 4 job 147463817122 read with `gh`; nothing run or re-run)
`estimate-tree-width.spec.ts:497` [desktop] (shard 4, draw **1.270**, test 199 of the shard, 12:54:00Z, about **9.7 min in**, so **away from the head**): attempt 1 hit the 30 s time-out in `page.reload` at **`:504`** ("Target page, context or browser has been closed ... waiting for navigation until \"load\""); the retry passed in 11.9 s. **The DEF's signature, the third sighting** (`:519` on the `cbd917bf`-day push, `:497` on `202c3633`, and this one, on a PR run). The pending-request step lines are **not on `master` yet**, so DEF-198's "a further miss after the step lines are on `master`" rule does not apply; no regrade. In the same shard 59 s earlier, `estimate-tree.spec.ts:1131` [desktop] failed attempt 1 (22.6 s, a focus assertion, see the test plan), and the shard shows no other time-out.

## Pointer: "a request that never answered" (master's DL-659 (1); 8 Dec 2026 UTC; qa-engineer; test plan 0.3.305)
The new DL-647 (1) signature (d), a set-up API request with no answer by the time-out in the first 3 minutes of the shard (`ignore-restore:351` [tablet], `POST .../approve`, `bfa0a3fd`'s push), is the same shape as this DEF's "a request that never finishes holds the page", at the head of the shard and in a set-up call instead of a reload; it is recorded in DEF-085. **The `11173c74` push:** `estimate-tree-width:519` 10.1 s and `:497` 12.7 s [desktop] passed attempt 1; no recurrence.

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
No sighting: `estimate-tree-width.spec.ts:519` [desktop] passed attempt 1 (13.0 s raw) and `:497` [desktop] passed (14.3 s).

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; run 48099291695, logs `qa19-s1..4`; draws [mobile] 0.722 (low), [tablet] 1.147 / 1.273, [desktop] 1.200 / 1.028; nothing run, DL-233; no kill by name, DL-629 (3))
No sighting: `estimate-tree-width.spec.ts:519` [desktop] passed attempt 1 (11.2 s raw, 18.0 projected).

## FIRST DL-666 measuring push: `bfcb4089` (CI 48215440531) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.313; nothing run or re-run, DL-233)
`estimate-tree-width.spec.ts:519` [desktop] passed attempt 1 (10.4 s, shard 5, draw 1.100); no `page.reload` time-out.

## SECOND DL-666 measuring push `9016d8f9` (CI 48223743833) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.314; nothing run or re-run, DL-233)
`estimate-tree-width.spec.ts:519` [desktop] passed attempt 1 (11.9 s, shard 5, draw 0.923); no `page.reload` time-out. Two measuring pushes, two passes.

## Watch reading, `master` push `adf1966a` (CI 48229630953) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.316; nothing run or re-run, DL-233; no kill by name, DL-629 (3))
`estimate-tree-width:519` [desktop] passed attempt 1 (11.5 s). Three pushes in a row with no occurrence.

---
## Readings on `b7225cc6` (CI 48233642480) and `fa4e9a83` (CI 48239850238), and #1064's PR run 48239978734 (9 Dec 2026 UTC; qa-engineer; test plan 0.3.319; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**No sighting on the two `master` pushes:** `estimate-tree-width.spec.ts:519` [desktop] passed attempt 1 in 13.7 s (`b7225cc6`) and 10.9 s (`fa4e9a83`); `:497` in 13.7 s and 11.3 s. Five pushes in a row with no occurrence (`bfcb4089`, `9016d8f9`, `adf1966a`, `b7225cc6`, `fa4e9a83`). **The pending-request step lines are still not on `master`** (#1062 is in batch 1, #1069).

**#1064's PR run 48239978734 (head `7f83aa22`, `pull_request`): a `:497` [desktop] miss of this signature at the head of the shard; placed under DEF-085, not counted here.** `estimate-tree-width.spec.ts:497` [desktop], shard 5 (job 148084377424, draw 1.067), test 38 of the shard, attempt 1 ended at 06:03:20Z at 30 s: `Test timeout of 30000ms exceeded`, `page.reload: Target page, context or browser has been closed`, "waiting for navigation until load", "navigated to .../estimates/Q-9999-...", at `:504`; the retry passed (the other two cases of the serial group were skipped on the first run and ran after it). It is **this DEF's signature**, but it sits **2.1 minutes after the shard's first test (first test 06:01:13Z; attempt 1 began about 1.6 minutes in)**, inside the first 3 minutes, which is the head of the shard where DL-652 (1) leaves a first-load signature with DEF-085 (the first-compile explanation fits there). QA therefore records it under DEF-085 as a head-of-shard data point and does **not** count it toward this DEF's rule (a miss after the step lines are on `master`). If master reads the 3-minute boundary differently (it is 0.9 minute inside it) it moves here as a fourth dated data point: `202c3633` (draw 1.60), #1008's PR run (1.250), `cbd917bf` (0.967), #1036's PR run (1.270), and this one (1.067).

---
## Master's DL-678 (4): #1064's `:497` miss is DEF-085 data, not counted here (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.320)
Confirmed: it sits inside the first 3 minutes of the shard, DEF-085's cold-compile ground. **DEF-198's reload print is in batch 1 (#1069); its first readings there are this DEF's evidence.** The four-point count above (`202c3633`, #1008, `cbd917bf`, #1036) stays the record, with this one not on it.

---
## Reading on `2d8ba7ec` (CI 48243627767) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.321)
No sighting: `estimate-tree-width.spec.ts:519` [desktop] passed attempt 1 in 10.4 s and `:497` in 11.8 s. Six pushes in a row with no occurrence on `master`; the reload print (#1069) is not on `master` yet.

---
## First reading of the reload print on `master`: the push of `33983d23` (CI 48251872339; batch 1, #1062's lines) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.322; CI job logs read with `gh`, saved as `r38/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`[AQP-565 reload]` lines print on `master` now. **[desktop] attempt 1, all three cases of `estimate-tree-width.spec.ts` passed:** "the form comes first" (`:497`) reload ended after **1681 ms, none in flight**; "the controls appear in place" (`:519`) **1833 ms, none in flight**; "the code cannot be fetched" **2467 ms, none in flight**. No `page.reload` time-out, no named pending request. **This is the first `master` push with the step lines (one of the two the close rule asks for: no `:519` attempt-1 failure and no named pending request).** A further miss after the step lines are on `master` comes to master the same day (DL-652 (1)).

---
## Second `master` push with the step lines: `8245ceae` (CI 48256466494) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.323)
`[AQP-565 reload]` lines print again: [desktop] attempt 1, "the form comes first" reload ended after **2809 ms**, "the controls appear in place" (`:519`'s case) **2576 ms**, "the code cannot be fetched" **2346 ms**, all "none in flight". No `page.reload` time-out, no named pending request, no `:519` attempt-1 failure (0 failed in all five shards). **With `33983d23` that is two `master` pushes with the step lines, with no `:519` attempt-1 failure and no named pending request: the close rule of this DEF reads as met.** QA proposes Verified and CLOSED; master rules.

---
## Verified and CLOSED on `8245ceae` (DL-684 (2)) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.324)
**Status: Verified and CLOSED.** The close rule (two `master` pushes with the step lines, no `:519` attempt-1 failure, no named pending request) is met by `33983d23` (CI 48251872339) and `8245ceae` (CI 48256466494; reload ended after 2809, 2576 and 2346 ms, each "none in flight", [desktop] attempt 1). **The `[AQP-565 reload]` lines come out** by one test-only PR on `estimate-tree-width.spec.ts` (batchable). A later `page.reload` time-out at `:497` or `:519` away from the shard head reopens it as a new DEF citing DEF-198. Jira AQP-565 moved to Done; GitHub #1031 closed as completed.

---
## Print removals in batch 3: #1077 squashed as `bf40bb4f` (#1074, #1075, #1076) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.329; the five shard logs of run 48296217230 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
Recorded as relayed by master; run of record 48296980564 fully green with no flaky test. The `[AQP-564 steps]`, `[AQP-564 phases]`, `[AQP-565 reload]` and `[AQP-422 edge-tap]` print lines come out at `bf40bb4f`; the first `master` push that contains it should print none of them (a grep of its logs shows none left). The push of `1e7ddb09` still has all four.
