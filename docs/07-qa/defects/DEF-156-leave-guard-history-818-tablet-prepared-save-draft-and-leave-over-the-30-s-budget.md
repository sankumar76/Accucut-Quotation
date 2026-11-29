# DEF-156: `leave-guard-history.spec.ts:818` [tablet] (the Prepared "Save draft and leave", formerly `:795`, DL-495's watch) failed both attempts at the 30 s budget on a docs-only run; #845's test is over budget under load (Test; Sev-3; Jira AQP-512, GitHub #862)

| Field | Value |
|-------|-------|
| Story / AC | AQP-506 (DEF-149, #845), the leave guard; DL-434's Prepared-estimate copies of the three core cases: "'Save draft and leave' saves what was typed and leaves the page, on a Prepared estimate" |
| Severity | **Sev-3 Moderate** (DL-495: one attempt-1 failure of `:795` on `master` makes it a Sev-3 #845 test defect, for the hardening window) |
| Priority | P3; hardening window |
| Type | **Test (load / design)**: a case built close to its 30 s budget; no product fault shown |
| Status | **Open, 2026-11-29; 2026-11-30 (DL-509 (B)): SCOPE WIDENED to the `leave-guard-history.spec.ts` u5 cases (u5a `:517`, u5b `:549`, u5b-plain `:563`, "u5b, after the load" `:577`, u5c `:586`), see "DL-509: the u5 cases" below.** Earlier: **Open, 2026-11-29.** Fix route (developer): split the case as c3b was (DEF-155, #860): a serial group, every assertion kept, no time-out raised (DL-404). Proof: attempt 1 under 25 s at [mobile], [tablet] and [desktop] on the fix PR's run and on the next `master` push |
| Jira / GitHub | [AQP-512](https://sankumar76.atlassian.net/browse/AQP-512) / [#862](https://github.com/sankumar76/Accucut-Quotation/issues/862) (labels bug, sev-3, ai-delivery; Jira also aiid-DEF-156, agent-qa-engineer, test, near-budget); Jira "relates to" AQP-506 and AQP-511 (DEF-155). Searched first: JQL on `aiid-DEF-156`, 'Save draft and leave' and 'DL-434': nothing |
| Found by / date | CI (a docs-only PR run); logged by qa-engineer, 2026-11-29, on the orchestrator's relay |
| Build / commit | CI run **46277325166**, head `9bab6c0a` (branch `docs/AQP-1-q18c-gmail`), 0 behind `master` `d5b2f8fc`: the docs-only PR changes no code, so this is `master`'s test and code |
| Environment | CI, Stage 12 shard 3 of 4, [tablet] 768 x 1024 (`next dev`) |

## What failed
Shard 3 of run 46277325166 (23.0 min, 639 passed, 1 failed, 1 flaky):
| Case | Attempt 1 | Retry |
|------|-----------|-------|
| `:818` [tablet] (Prepared "Save draft and leave") | ✘ **30.2 s**: `page.waitForResponse: Test timeout of 30000ms exceeded` at `savedAnswer` (line 31), from `saveDraftCase` (line 805) | ✘ **33.0 s**: `apiResponse.json: Response has been disposed` at `expectStoredOnTheWayOut` (line 59), from `saveDraftCase` (line 808) |
| `:822` [tablet] (the Prepared u5a) | ✘ 30.4 s | ✓ 31.8 s (flaky) |
At [mobile] (shard 1) the case read 16.3 s and at [desktop] (shard 4) 18.1 s in the same run. The first attempt waited for the answer to the first save and never saw it in 30 s: a slow draw at [tablet] in this shard. The retry got the answer and failed reading it back after the test budget had run out.

## Times of the case (QA's job logs, attempt level, since 24 Nov)
[tablet] 8.9 to 29.3 s (21 readings before this run, median about 21 s); [mobile] 10.5 to 28.4 s (18); [desktop] 9.8 to 27.7 s (17). On `master`: 29.3 s [tablet] at `e67ec7ee` (the post-merge watch's first push, at shard 3's draw of 1.47), 15.6 s at `ccea28ba`, 18.3 s at `57362a08`. **Designed close to its budget** (a page load, a first save, the refresh wait, the leave and a read-back).

## Readings on `master` pushes since the filing (test plan 0.3.187; CI job logs, attempt 1)
| Push | `:818` mobile / tablet / desktop (s) | `:822` mobile / tablet / desktop (s) | Result |
|------|--------------------------------------|--------------------------------------|--------|
| `d5b2f8fc` (#857; CI 46267065619; all jobs `success`; read late) | 21.4 / 23.1 / 19.6 | 21.8 / 22.8 / 21.3 | all pass attempt 1 |
| `e92324bc` (#858; CI 46280516015; shard 1 cancelled at the 30-minute cap, DL-505) | **29.5** / 14.6 / 20.4 | 26.1 / 13.6 / 19.1 | all pass attempt 1; both [mobile] cases ran (shard 1, case nos 507 and 508) |
| `8ef4d5d3` (#866; CI 46285284596; push 6) | 18.7 / 12.0 / 23.1 | 16.7 / 15.4 / 22.0 | all pass attempt 1 |
| `f9c9fc08` (#861, docs only; CI 46288107604; push 7) | 15.7 / 14.3 / **28.0** | 18.4 / 15.4 / 23.1 | all pass attempt 1; desktop `:818` 2.0 s from the budget |
| `38656824` (#864; CI 46297531312; push 8) | 23.6 / 21.8 / 25.6 | 23.4 / 19.3 / 24.1 | all pass attempt 1 (shard 1 ran 29.4 min, shard 3 18.2 min) |
**Three more pushes, no failure (test plan 0.3.189); the case still reads 25.6 to 29.5 s at its slow draws (29.5 s mobile on `e92324bc`, 28.0 s desktop on `f9c9fc08`, 25.6 s desktop on `38656824`). The defect stays OPEN, Sev-3, Test; lane 1's fix is still owed before the freeze on Thu 3 Dec.**
**DL-505 (4):** mobile `:818` at **29.5 s, 0.5 s from the 30 s limit, is the highest reading on record** (the earlier mobile range in the table above ended at 28.4 s), and confirms the budget reading of DL-502 (3): the case sits at 26 to 30 s on a slow draw (shard 1's draw was 1.12 on this push) and passes only by margin. **No recurrence of the failure, no change to the defect, severity or fix route: it stays OPEN, Sev-3, Test.** Lane 1's fix (DL-502 (3), the split as c3b was) is still owed before the freeze on Thu 3 Dec. These pushes are not the fix's proof, because the fix is not on `master`. The 10-push watch (DL-495) has no trigger on `:818` / `:822` (0 attempt-1 failures on `d5b2f8fc` and `e92324bc`; `e92324bc` is push 5 of 10, DL-506 (A); see the DEF-140 file).

## Line numbers after #860 (2026-11-29, evening; test plan 0.3.193)
#860 (`6da36170`) split c3b and moved the later cases of `leave-guard-history.spec.ts` down by 31 lines (matched by title): the Prepared "Save draft and leave" is now `:849` (was `:818`), the Prepared u5a `:853` (was `:822`), the (ix) variants `:1058` (was `:1027`). **Readings on `6da36170` (push 9; attempt 1; mobile / tablet / desktop, s):** `:849` **28.5 / 28.7 / 25.2** (1.3 s from the budget at tablet), `:853` 27.5 / 20.2 / 23.5, `:1058` the two variants 21.2 and 24.0 / 22.3 and 27.5 / 18.4 and 23.9; `leave-guard-history` 47 of 47 at each width, no failure. Shard 1 (mobile) ran 28.3 min; shard 3 (tablet) was slow (draw 1.67 on that run). **The defect stays OPEN: no failure, but the case reads 25 to 29 s on every push, which is the budget reading again. Lane 1's fix is still owed.**

## DL-509: the u5 cases join this defect (2026-11-30; test plan 0.3.191)
Master folded the u5 cases into DEF-156 (search-before-create: the same cause, #845 named cases near the 30 s budget on the development server; no new defect). **Cases:** u5a `:517`, u5b `:549`, u5b-plain `:563`, u5b "after the load" `:577`, u5c `:586`. **Lane 3's figures (relayed; all attempt 1, plain; head `47b13276`, #860; `next dev`, which is CI's own mode, `playwright.config.ts:77` and `:107`; an i7-10510U laptop at its 1.8 GHz base clock, in a window running 1.5 to 2.4 times slow, possibly throttled, not proven; QA ran nothing):**
| Run | Result |
|-----|--------|
| Firefox 1366, whole spec | 43 of 47; 4 reds, all 30 s time-outs: `:549` 33.9 s, `:563` 33.1 s, `:577` 35.5 s, `:586` 33.5 s |
| WebKit 360, whole spec | 45 of 47; reds `:517` 31.7 s and `:586` 31.8 s (time-outs); `:549` passed at 27.7 s; 1 fallback line, in u5b, which passed (within DL-495 (10)'s 0-or-1 rule) |
| Firefox, isolated, 4 cases x3, quiet window | 9 of 12; `:549` 29.3 s pass, 32.5 s and 32.8 s red; `:563` 23.5 s and 25.1 s pass, 31.8 s red; `:577` 15.7, 17.8, 21.1 s all pass; `:586` 23.4, 24.2, 29.9 s all pass; 0 fallback lines |
| The c3b split (#860, not in this defect) | 11.1 + 1.4 s (Firefox), 8.5 + 1.1 s (WebKit), no failure |
Every red is a time-out with no behaviour assertion failing. **Drift:** u5b and u5b-plain now take 23 to 33 s, against 20 to 25 s earlier on `59709088`, `c856b255` and `2208484b`, with the same spec content and no guard `src` change. **A laptop at base clock on `next dev` is not a measurement of headroom;** the readings show that these cases sit at the budget edge, not by how much on CI. **Type and severity unchanged:** Test (load / design), Sev-3, hardening window; no product fault shown. **Fix route (lane 1, DL-509 (B), on DL-502 (3)'s terms):** shorten the set-up or split the cases; no assertion removed; no time-out or configuration change (DL-404); **before the final regression**, because a repeat there puts DL-487 (4) (c)'s Firefox and WebKit proof at risk. **Proof:** CI Chromium at three widths, attempt 1, aiming for 25 s or less for each case (and `:818` / `:822` as above), plus one lane 3 quiet-window run in Firefox 1366 and WebKit 360.

## Why it is not product
The page answered; the case only waited longer than 30 s for the answer on a slow draw. No guard assertion was reached on attempt 1. If a trace of the retry shows the leave not completing, master reopens the question as a #845 post-merge defect (DL-497's second rule for the sibling `:1004`).

## Records
Jira AQP-512 and GitHub #862 created 2026-11-29 and cross-linked (AQP-506, AQP-511); test plan 0.3.185; DL-495 (the `:795` trigger).
