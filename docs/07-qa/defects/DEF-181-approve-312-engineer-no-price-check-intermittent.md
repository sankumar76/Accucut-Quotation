# DEF-181: approve.spec.ts "locks the estimate" (:312): the Engineer's "sees no price" check (:341 to :344, NFR-002) fails attempt 1 intermittently (Sev-1 PROVISIONAL, DL-564; type undetermined, QA's reading is Test (timing))

> **Logged 2026-12-05 by qa-engineer under master's DL-564 (3) (reviewer finding QLT-21 on PR #948, Jira AQP-542, review round 4). Sev-1 PROVISIONAL by outcome (DL-489): "an Engineer saw the approved price" is the confidentiality outcome NFR-002 protects. Read only: the CI job logs were read with `gh`, the code was read on `origin/master` `7d256244`; nothing was built, run or re-run by QA, and no browser was used. No real rate, price or personal datum appears here: the test's own fixture price is written `<price>`.**
>
> **QA's evidence-based call (below): the failure is the test's 30 s budget running out, not the price being on the page. Across 31 attempt-1 failures of this case that QA read (27 since 30 Nov), not one shows a count above 0 for the price, the label or the button; every `Expected: 0` failure has no `Received: 1` and no `unexpected value "1"` line. Type: Test (timing), the DEF-144 family. Product is NOT yet excluded, because the Engineer's client-side data requests are unread and one instant of absence is not a proof; the severity stays Sev-1 provisional until master reads this record. QA proposes the regrade in "Proposed grade" and the test-only probe that makes the question answerable without a timer.**

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.xx (Approve and lock; Jira AQP-323 family) AC-2 and AC-5 (the locked state, and what the Engineer sees); NFR-002 (the Engineer sees no price and no figure); ADR-008 layers. Related: **DEF-144** (AQP-501, #830: the same case on the near-budget watch, Test (load), Sev-3), DEF-140, RISK-031, DL-449, DL-479 (12), DL-564, QLT-05 (AQP-534 review) and QLT-21 (AQP-542 review round 4) |
| Severity | **Sev-1 Critical PROVISIONAL** (master, DL-564 (3)). **QA proposes Sev-3 Test (timing)**, to be folded under DEF-144's watch, once master reads the evidence below. Not regraded by QA alone because (a) the Engineer's client-side data requests are unread and (b) the case's `toHaveCount(0)` cannot prove absence over time |
| Priority | P1 (Jira Highest) until regraded |
| Type | **Undetermined (DL-564). QA's call: Test (timing/load), high confidence for the price check, product not excluded for the unread paths** |
| Status | **New / Open (2026-12-05).** Does not hold #948 (DL-564 (3)); "any recurrence of `:312` comes to master the same day" (DL-564): the 27 occurrences below are the recurrences up to 08:00Z, and the next one comes to master the day it is read |
| Found by / date | qa-engineer, 2026-12-05, on master's DL-564 (3): (i) the developer's and QA's read of the Engineer's render path; (ii) a log search of recent runs for `:312` and `:342` |
| Build / commit | `master` `7d256244` (read); the failing runs are listed in the table (heads `628cf6eb`, `d9696a14`, and 29 others) |
| Environment | GitHub-hosted runners, Stage 12 (`next dev`, Chromium at three widths): desktop in shard 3, tablet in shard 2, mobile in shard 1. Read with `gh api repos/.../actions/jobs/<id>/logs` |
| Jira / GitHub | Jira **AQP-547** (priority Highest) / GitHub **#960**. Labels: Jira `ai-delivery`, `aiid-DEF-181`, `agent-qa-engineer`, `bug`, `final-review`, `product`, `sev-1`; GitHub `bug`, `sev-1`, `ai-delivery`. Searched first: JQL `labels = "aiid-DEF-181"` found nothing earlier, and GitHub search for "DEF-181" found nothing earlier |

## What the case asserts (`tests/e2e/approve.spec.ts` on `origin/master` `7d256244`)
The case (`:312`) opens the Lead's review, opens the Approve dialog, types `<price>` and presses Approve and lock, and asserts the Lead's page (the 200, the approved notice, the tiles, no Approve button, Unlock enabled, the Download link). It then switches person and checks the Engineer's view, the NFR-002 part (the comment in the test says "the Engineer, on the same address, is told it is approved and locked and sees no price (NFR-002)"):

| Line | Step | What it proves |
|------|------|----------------|
| `:338` | `signInAs(page, owner)` (clears the Lead's cookies, posts the Engineer's credentials) | the person changes |
| `:339` | `page.goto('/estimates/<code>')`, waits for `load`; `:340` expects status 200 | a full page load as the Engineer (no client-router cache across it) |
| `:341` | `getByText('Approved and locked.', { exact: true })` is visible | the Engineer's own page is drawn (the Lead's notice reads "Approved and locked on <date> by <name>.", so it is not an exact match) |
| **`:342`** | **`getByText('<price>')` has count 0** | **the approved price is not on the Engineer's page (NFR-002)** |
| `:343` | `getByText('Approved Quote Price')` has count 0 | the tile's name is not on the page |
| `:344` | `#calculate-button` has count 0 | the Engineer has no Recalculate (locked) |

The whole case is long (the Lead's sign-in, the review page, the dialog, the approve, then a second sign-in and a full page load). Its passing durations at attempt 1 are 15 to 22 s on a normal draw and 23 to 31 s on the slow ones (DEF-144's table; this window: 23.2 s, 25.5 s and 31.2 s on the retries of the three runs read in detail), against a **30 s test budget** (`expect` timeout 15 s, retries 1, `playwright.config.ts:65,74`). A passing run under load has no slack left for steps `:341` to `:344`.

## The exact assertion errors (read in the job logs; price redacted)
**`:342`, run 47493786034 (PR #948, `628cf6eb`, shard 3 [desktop], job 145592196328; the same text at run 47467196676 shard 1 [mobile], job 145508941729):**
```
Test timeout of 30000ms exceeded.
Error: expect(locator).toHaveCount(expected) failed
Locator: getByText('<price>')
Expected: 0
Error: Test timeout of 30000ms exceeded.
Call log:
  - Expect "toHaveCount" getByText('<price>') with timeout 15000ms
  - waiting for getByText('<price>')
  - Test timeout of 30000ms exceeded.
      341 |     await expect(page.getByText('Approved and locked.', { exact: true })).toBeVisible();
    > 342 |     await expect(page.getByText('<price>')).toHaveCount(0);
```
**`:341`, run 47467196676 (PR #942, `d9696a14`, shard 3 [desktop], job 145508941719):** `expect(locator).toBeVisible() failed`, `Locator: getByText('Approved and locked.', { exact: true })`, `Expected: visible`, `waiting for getByText(...)`, `Test timeout of 30000ms exceeded.` (the Engineer's page was not drawn within the budget).

## Product or test? QA's evidence
1. **No failure ever observed the price.** Playwright prints `Received: N` and, on every poll that sees a count that is not the expected one, `locator resolved to N elements` and `unexpected value "N"`. The same job (run 47467196676 shard 1 [mobile]) has such a failure for another test: `estimate-cleared.spec.ts:93`, `Expected: 0`, `Received: 1`, `16 × locator resolved to 1 element`, `unexpected value "1"`. QA counted every attempt-1 failure block of this case in the logs read (31, of which 27 since 30 Nov): **0 of 31 print `Received: 1` (or any count above 0) or `unexpected value` for the price, the label or the button.** Three print `Received: undefined` (the count never came back at all: runs 45158498796 at the old `:165`, 46601943468 at `:341` and 47276000706 at `:343`); the rest print no `Received` line. The check was cut off by the test's own clock, before it returned any count.
2. **The failure is where the clock ran out, not what the line asserts.** The 27 failures since 30 Nov are spread over every step after the approve (table below): the sign-in request (`:338`, 1), the Engineer's `page.goto` (`:339`, 6), the notice (`:341`, 6), the price (`:342`, 6), the label `Approved Quote Price` (`:343`, 3), `#calculate-button` (`:344`, 1) and four bare time-outs with no code frame. A product leak would fail only the price (or the label) check and would show a count. A timer fails at whichever step the 30 s ends in, and it does, including on `#calculate-button`, whose absence has nothing to do with a price.
3. **The failure rate follows load.** 26 of the 27 are [desktop] in shard 3 (22) or [tablet] in shard 2 (4), the two persistently slow shards (DL-450); only one is [mobile]. They are on PR runs and `master` pushes alike (5 `master` pushes). Except the red-first run (row 21), every retry passed with the same code, at 23 to 31 s in the three runs read in detail.
4. **There is no product path for the figure on the Engineer's page (read, `origin/master`).** `src/app/(portal)/estimates/[code]/page.tsx`: `authorizePage`, then `getWorkspace`; the Engineer branch (`case 'ENGINEER'`) passes only `header`, `estimateId`, `userId`, `ignored`, `notice` and `cards` to `EstimateWorkspace`. The review (SCR-06, figures) is loaded by a dynamic `import('./review-page')` on the LEAD and ADMIN branches only ("this file imports no review code, and the Engineer's request loads none"); `Workspace` (`estimate-service.ts:62-85`) has no price field and `quoted` is null for an Engineer. The locked-notice words come from `estimate-texts.ts` (`APPROVED_LOCKED_TITLE = 'Approved and locked.'`), words only. `approvedPrice` is read only by the approve route, `approval-service`, the repository, the audit and the export code, none on the Engineer's page path. Responses are `Cache-Control: private, no-store` (`next.config.ts`, `src/proxy.ts`), the person changes with a cookie clear and a full `page.goto`, so a cached Lead page across the switch is not a path either (and the Lead's page would not match the exact text at `:341`). The developer's independent read (relayed 5 Dec) agrees.
5. **A second, timer-free control is green on every run:** `tests/e2e/canary-scan.spec.ts` scans the responses of the Engineer's task page, including a task in the APPROVED state (it seeds one at `:446` to `:451`), for the forbidden values, with no budget race. QA did not verify that its APPROVED task carries an approval price (it is seeded by `seedQueueTask`), so QA does not claim it covers `<price>` itself; it covers the page's figures.

**What this does not prove.** (a) The Engineer's client-side requests (the tree, the form, the node and part API handlers that the Engineer's page calls after load) were not traced here; none is on the approve path, but they were not read. (b) `toHaveCount(0)` is true at the first poll in which the page is drawn, so even a passing run proves absence at one instant only; a price that arrived after hydration would not be seen. (c) No artefact (trace, screenshot, `error-context.md`) is uploaded for these runs (the run artefact list is empty; `trace: 'on-first-retry'` stays on the runner), so the Engineer's page at the moment of the failure was never seen. The reading is therefore "timing, with no sign of a leak", not "proved".

## Occurrences (CI logs read; attempt 1 of the case failed and the retry passed, except where noted)
Method: all Stage 12 jobs of shards 1 to 3 of the CI workflow for runs created from 30 Nov 19:00Z to 5 Dec 08:00Z (482 jobs; shard 4 does not run this case), plus the first scan of 21 to 23 Nov (4 failures, at the old line numbers `:135` to `:165`). The earlier window 24 to 30 Nov 19:00Z was NOT re-scanned here; DEF-144's occurrence sections (DL-449 to DL-510) list it from the logs (for example `f9695aa7`, `e64cc034`, `a60b6bbd`, #850's run 46122030736, push 8 `38656824`, `588d0274`, `dd72fcad`), at `:339` and `:343` there (QA did not re-read those logs here). "Run attempt" is the Actions run attempt of the job; in every row the Playwright attempt 1 failed. Run 47466576165 (the `master` push `7d256244`, 5 Dec 02:16Z) is clean: no failure of this case.

| # | Date (UTC) | Run | Job | Event, branch @ head | Width, shard | Run attempt | Where it failed |
|--:|------------|-----|-----|----------------------|--------------|:-----------:|-----------------|
| 1 | 2026-11-22 | 45029680926 | 137230287754 | PR, `feat/AQP-403-node-kinds` @ `2c07fe6a` | [desktop], shard 3 | 1 | Engineer page.goto (load) (old `:162`) |
| 2 | 2026-11-23 | 45093384103 | 137427727827 | PR, `dependabot/npm_and_yarn/next-16.4.…` @ `ed37c656` | [tablet], shard 2 | 1 | bare time-out (no code frame; old `:135`) |
| 3 | 2026-11-23 | 45103773451 | 137460554470 | master push @ `e10e746c` | [tablet], shard 2 | 1 | Engineer page.goto (load) (old `:162`) |
| 4 | 2026-11-23 | 45158498796 | 137638054541 | PR, `feat/AQP-400-mark-as-quoted` @ `9edcb21f` | [desktop], shard 3 | 1 | **price check** (old `:165`): `Expected: 0`, `Received: undefined` |
| 5 | 2026-11-30 | 46533701313 | 142253971141 | PR, `feat/AQP-521-send-back` @ `1c391db6` | [desktop], shard 3 | 1 | notice not visible (`:341`) |
| 6 | 2026-12-01 | 46597543877 | 142470322036 | PR, `docs/AQP-1-railway-preview` @ `0422b196` | [desktop], shard 3 | 1 | Engineer page.goto (`:339`) |
| 7 | 2026-12-01 | 46601943468 | 142485116940 | master push @ `e4d7e6dd` | [desktop], shard 3 | 1 | notice not visible (`:341`), `Received: undefined` |
| 8 | 2026-12-01 | 46728361334 | 142932540694 | PR, `docs/AQP-1-migration-txn` @ `7f818335` | [desktop], shard 3 | 1 | bare time-out |
| 9 | 2026-12-02 | 46782576647 | 143124267505 | PR, `fix/AQP-527-migration-transactions` @ `f2f5366c` | [desktop], shard 3 | 1 | Engineer page.goto (`:339`) |
| 10 | 2026-12-02 | 46789534253 | 143148139572 | master push @ `be8d37f1` | [desktop], shard 3 | 1 | bare time-out |
| 11 | 2026-12-02 | 46794286337 | 143164377270 | master push @ `ce4a6f57` | [desktop], shard 3 | 1 | notice not visible (`:341`) |
| 12 | 2026-12-02 | 46917273574 | 143588657957 | master push @ `48b4dc0d` | [desktop], shard 3 | 1 | notice not visible (`:341`) |
| 13 | 2026-12-03 | 47138888363 | 144368584924 | PR, `docs/AQP-1-readme-first-use` @ `f6bed87d` | [tablet], shard 2 | 1 | **price check (`:342`)** |
| 14 | 2026-12-03 | 47142050291 | 144380319907 | PR, `fix/AQP-531-nightly-harness` @ `bf44b6d7` | [desktop], shard 3 | 1 | notice not visible (`:341`) |
| 15 | 2026-12-03 | 47147279653 | 144398678224 | PR, `test/AQP-507-def150-prod` @ `e3f2b211` | [desktop], shard 3 | 1 | Engineer page.goto (`:339`) |
| 16 | 2026-12-03 | 47149569394 | 144407262512 | PR, `fix/AQP-533-lead-enter-calculate` @ `b25faee1` | [desktop], shard 3 | 1 | label check (`:343`; the branch's file is one line longer) |
| 17 | 2026-12-03 | 47153960034 | 144422759118 | PR, `fix/AQP-531-nightly-harness` @ `9e102b4b` | [desktop], shard 3 | 1 | Engineer page.goto (`:339`) |
| 18 | 2026-12-04 | 47250580406 | 144764970547 | master push @ `c4d01dd6` | [desktop], shard 3 | 1 | **price check (`:342`)** |
| 19 | 2026-12-04 | 47270710659 | 144832347803 | PR, `fix/AQP-534-send-back-focus` @ `2ddeddd9` | [tablet], shard 2 | 1 | label check (`:343`) |
| 20 | 2026-12-04 | 47276000706 | 144849784668 | PR, `fix/AQP-534-send-back-focus` @ `7b4d67bb` | [desktop], shard 3 | 1 | label check (`:343`), `Received: undefined` (QLT-05 of the AQP-534 review) |
| 21 | 2026-12-04 | 47306104914 | 144949391472 | PR (red-first), `fix/AQP-536-unlock-stale-focus` @ `76e6e8d7` | [desktop], shard 3 | 1 | Engineer page.goto (`:339`); **both Playwright attempts failed** (the run is red-first, outside the PR's files; DL-546) |
| 22 | 2026-12-04 | 47341213229 | 145069242911 | PR, `fix/AQP-538-session-ended-tab` @ `c3885ea5` | [desktop], shard 3 | 1 | `#calculate-button` check (`:344`) |
| 23 | 2026-12-04 | 47352322773 | 145107696144 | PR, `fix/AQP-540-rowactions-lazy` @ `04705655` | [tablet], shard 2 | 1 | **price check (`:342`)** |
| 24 | 2026-12-04 | 47360165492 | 145135216396 | PR, `fix/AQP-540-tree-card` @ `7f39024f` | [tablet], shard 2 | 1 | bare time-out |
| 25 | 2026-12-04 | 47419613791 | 145344379247 | PR, `fix/AQP-544-leave-guard-autosave` @ `57048be8` | [desktop], shard 3 | 1 | bare time-out |
| 26 | 2026-12-04 | 47427005179 | 145370037325 | PR (red-first), `red/AQP-544-red-proof` @ `9b1c0be3` | [desktop], shard 3 | 1 | **price check (`:342`)** |
| 27 | 2026-12-04 | 47431543411 | 145385837533 | PR, `fix/AQP-1-cross-spawn-w3gc` @ `f8f28af3` | [desktop], shard 3 | 1 | Engineer page.goto (`:339`) |
| 28 | 2026-12-05 | 47467196676 | 145508941719 | PR (#942), `fix/AQP-540-tree-card` @ `d9696a14` | [desktop], shard 3 | 1 | notice not visible (`:341`) |
| 29 | 2026-12-05 | 47467196676 | 145508941729 | PR (#942), same run | [mobile], shard 1 | 1 | **price check (`:342`)** (the shard job also failed other cases) |
| 30 | 2026-12-05 | 47467366570 | 145507380941 | PR, `fix/AQP-540-form-parity` @ `e5437f84` | [desktop], shard 3 | 1 | the sign-in request itself (`:338`, `apiResponse.json: Response has been disposed`) |
| 31 | 2026-12-05 | 47493786034 | 145592196328 | PR (#948), `fix/AQP-540-rowactions-tab-focus` @ `628cf6eb` | [desktop], shard 3 | 1 | **price check (`:342`)** |

(Job 145592648274, the attempt-2 listing of run 47467196676 shard 3, repeats row 28's log and is not counted twice.)

**Counts since 30 Nov 19:00Z (27 failures, rows 5 to 31):** price check `:342` 6 (rows 13, 18, 23, 26, 29, 31: 3 [desktop], 2 [tablet], 1 [mobile]; 1 on `master`); label `:343` 3; `#calculate-button` `:344` 1; notice `:341` 6; Engineer `page.goto` `:339` 6; sign-in `:338` 1; bare time-out 4. By event: 5 `master` pushes (rows 7, 10, 11, 12, 18) and 22 PR runs. **Zero of the 27, and zero of the 4 before, show a count above 0.** The price check has failed at `:342` on `master` once (row 18, `c4d01dd6`) and at attempt 1 on five PR runs; no failure at `:342` had a failing retry.

## Steps to Reproduce
Not reproducible on demand (a timing failure: it needs a slow CI shard). The failing sequence is the case itself: `npx playwright test tests/e2e/approve.spec.ts:312` at [desktop], [tablet] or [mobile] on a loaded runner. QA did not run it (read-only, DL-564 and CLAUDE.md section 9 (5)).

## Expected Result
Attempt 1 passes, at 25 s or less, and the Engineer's page is proved free of the approved price, the "Approved Quote Price" name and the figures by a check that cannot run out of time before it gives its answer.

## Actual Result
About 5 attempt-1 failures a day on average since 30 Nov (27 in 5.5 days), all passing on retry except the red-first run; the Engineer's no-price check is one of the lines the time-out lands on (6 of 27).

## Proposed grade and next steps (for master; QA does not change tests or code)
1. **Regrade proposal: Sev-3, type Test (timing/load)**, folded under DEF-144's watch and RISK-031, on the evidence above. QA keeps Sev-1 provisional until master reads this record, because DL-564 set the grade by outcome and (a) to (c) under "What this does not prove" are open.
2. **The cheapest test that tells timing from a leak (a test-only change; developer's lane, for the hardening window or sooner if master rules):** (a) assert the price is absent from the Engineer's server HTML (`own.text()` of the `page.goto` response) and from the responses the Engineer's page requests (`page.request`, or a response listener over the page's lifetime), so the NFR-002 check no longer depends on a timer; (b) put the price-count check **before** the wait for the notice, or at least before the tail of the budget; (c) the DL-430 split already authorised in DL-449 (3)(c) for this case (every assertion kept, each part under 25 s at a normal draw), which removes the budget edge; (d) `trace: 'retain-on-failure'` or an attached `page.content()` for this case, so the next failure leaves the page's own HTML. A product path found by (a) confirms Sev-1 and it is fixed before G8 (DL-564); (a) green on three widths excludes the leak by a test with no timer.
3. **Unread, for the developer:** the Engineer's client-side data requests after load (the tree, form and node API handlers) for any field that could carry an approved price (the canary scan covers the page's figures, not `<price>` itself).
4. **The watch:** any further attempt-1 failure at `:342` on any run comes to master the day it is read; a failure with `Received: 1` (a count above 0 for the price) is a Sev-1 CONFIRMED at once and goes to master the same hour.

## Suspected Area
Test: `tests/e2e/approve.spec.ts:312` (its length against the 30 s budget; the order of its Engineer checks). Product: none found on the Engineer's path (`src/app/(portal)/estimates/[code]/page.tsx`, `estimate-service.ts` `Workspace`, `estimate-workspace.tsx`, `estimate-texts.ts`); the Engineer's client fetches are unread.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged, Sev-1 provisional (DL-564) | qa-engineer | 2026-12-05 | this record; Jira AQP-547; GitHub #960 |
| Occurrence search and the render-path read | qa-engineer, developer | 2026-12-05 | the table above; the developer's read relayed 5 Dec |
| Master reads the record and rules on the regrade | master | | |
| Probe (a) to (d) as a test-only PR | developer | | |
| Verified | qa-engineer | | on the probe's green run on attempt 1 at three widths, and the price absent from the HTML and the API responses |
