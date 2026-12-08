# DEF-198: `estimate-tree-width.spec.ts:519` [desktop] ("DEF-085, DL-391: and when the code of the controls arrives they appear in place ..."): `page.reload` "waiting for navigation until load" ran to the 30 s test time-out on attempt 1, twice, away from the head of shard 4 (#1008's PR run, 10.2 minutes in; the `cbd917bf` push, about 8 minutes in); the retry passes; type Test, product NOT excluded, Sev-3, P2

> **Logged 2026-12-08 by qa-engineer on master's DL-652 (1).** The signature "a reload or navigation that does not reach `load` within the time-out, away from the head of the shard" **leaves DEF-085** (which keeps the head-of-shard first-load signatures, Sev-3, accepted for G8). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | AQP-426 (STORY-CR01.3E, the resizable parts tree panel); the case is titled for DEF-085 and DL-391 (the controls' code arrives late and they appear in place). **No AC is shown to fail:** the retry passes |
| Severity | **Sev-3 Moderate** (master, DL-652 (1)). Fails closed (a time-out); passes on retry |
| Priority | **P2** (master, DL-652 (1)); Jira High. Hardening-window item |
| Type | **Test, product NOT excluded.** The `load` event waits for every resource of the page, so one request that never finishes (an image, a font, a stream) would hold it. Master's hypothesis, **to test and not a finding**: a resource on the estimate pages that does not finish, consistent with DEF-196 (an `<img>` whose `naturalWidth` stayed 0 for 15 s) |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no assertion, wait, time-out, retry, `slow()` or `src` change before it |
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
