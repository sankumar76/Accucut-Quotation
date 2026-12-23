# QA delta read: N-triple-prime (`2370748e`) to N-quadruple-prime (`eeec42227edc1f6bdac8bb743e5398bdab1b66f6`)

| Field | Value |
|-------|-------|
| Date / author | 2026-12-20, qa-engineer |
| Scope | One merge after N-triple-prime: PR #1180 `eeec4222` (AQP-643, QLT-N3-01, Amendments 4 and 5 of `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md`: sections 14, 15, 15.9, 15.10 and 15.10.1; DL-919 to DL-925). Parent `2370748e` (checked: `git rev-parse eeec4222^`). `git diff --numstat 2370748e eeec4222`: **12 files, +644 / -38**. Five under `src/` (`cost-details-texts.ts`, `estimate-export.tsx`, `build-table.tsx`, `review-tree-row.tsx`, `src/lib/estimate/cost-working.ts`: +44 / -25), seven under `tests/` (+600 / -13). Nothing under `src/server/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`, CI or any config file; the only `src/lib/` path is `cost-working.ts` (display strings only) |
| Method | Read only: `git diff`, `git show`, `git grep`, `git rev-parse`, `git cat-file`, `gh run view`, `gh api` job logs, one artifacts list. Logs were saved into the session temporary folder, colour codes stripped, and read as untrusted data. **Nothing was built, run, dispatched, re-run or cancelled; no browser of any kind; no environment-file path; no spreadsheet file opened.** CI is the regression of record (instruction of 2026-12-20) |
| Runs read | **Regression of record:** CI push **50720900733** (`master`, head `eeec4222`, attempt 1, jobs 156512670102, 156512670373, 156512670457, 156512670487, 156512670502, 156512670510, 156522782294). **Package of record:** Windows package **50720900692** (job 156512669934). **PR run of record:** CI **50716073517** (`pull_request`, head `c261f60f`, jobs 156497429491, 156497429679, 156497429745, 156497429811, 156497429844, 156497429920, 156508168361) |
| Not mine | The measure and Nightly runs on `measure/prf-n4-lead` and `master` for N-quadruple-prime (DL-919 (2), DL-925); the reviewers' deltas (`docs/06-reviews/final-g8/delta-2370748e-n4/`); the ux-expert's re-check of the running build |

## 1. Verdict

**The regression of record is clean, and the tree that was merged is the tree that was tested twice.** The push run 50720900733 at `eeec4222` is attempt 1 with all 7 jobs `success`; the five E2E shards passed 576 / 633 / 567 / 616 / 618 (3,010) with 0 flaky, 0 `retry #`, 0 `✘` and 0 `Test timeout of`; Vitest passed 632 files / 13,699 tests (Stage 6) and 813 files / 19,619 tests (Stage 11); the secret scan found no leaks; Stage 11b's JS budget passed all 24 rows. **FLK-1178-01 and FLK-1180-01 did not recur, and neither did FLK-1180-02 or FLK-1180-03** (section 3.4). The Windows package of record 50720900692 is `success` (Pester 639 passed, 0 failed). Every acceptance point of Amendments 4 and 5 has at least one automated test at `eeec4222` that passed (section 6). Nothing was weakened (section 4).

| Severity | New findings in this delta | Notes |
|----------|----------------------------|-------|
| Sev-1 | 0 | |
| Sev-2 | 0 | |
| Sev-3 | 0 new defects | DEF-192 (Sev-3 provisional) has one more sighting, on the PR run, not on the push (section 5); DEF-161 finding 2 and DEF-230 each show 0 events on the push |
| Sev-4 | 0 new defects; 3 observations | O-1 `formula-preview.tsx:79` still draws a bare dash on an Admin screen (outside rulings 14 and 15); O-2 the 197,000 B limit of the review page is a ruling term, not a CI gate; O-3 skips 176 to 178 (section 3.5) |

## 2. Identity (what was merged, and what was tested)

| Check | Reading |
|-------|---------|
| `origin/master` | `eeec42227edc1f6bdac8bb743e5398bdab1b66f6`, subject "AQP-643: No bare dashes left on SCR-06/07 and the export preview (QLT-N3-01, Amendment 4 and 5) (#1180)", the only commit after `2370748e` (`git log 2370748e..origin/master`) |
| Tree of `eeec4222` | `19b27aa0a0297d0742aed20a3b6bc634abaa71f5`, the same object as the tree of the PR head `c261f60f` and of the PR's merge ref `78c9f0e3` (`git rev-parse <sha>^{tree}`). So **the PR's run of record tested exactly the merged tree**, and the push run tests it again |
| Push run 50720900733 | event `push`, branch `master`, `headSha` `eeec4222...`, **attempt 1**, `completed` / `success`, created 2026-12-21T03:24:08Z (UTC; the evening of 20 Dec in the delivery lead's time) |
| Package run 50720900692 | event `push`, `headSha` `eeec4222...`, attempt 1, `completed` / `success`, one job "Stage 13: Windows package" (156512669934) `success` |
| PR run 50716073517 | event `pull_request`, branch `fix/AQP-643-tree-na`, `headSha` `c261f60f...`, attempt 1, `completed` / `success` |

## 3. The regression of record: CI push run 50720900733 at `eeec4222`

### 3.1 Jobs and gates (every row read from the saved logs)

| Job | Id | Result | Reading |
|-----|----|--------|---------|
| Stages 1 to 11b | 156512670102 | success | secret scan "no leaks found" and its control passed; data-file check passed; ESLint and `tsc --noEmit` steps ran and passed; Vitest Stage 6 (`tests/unit`, coverage): **Test Files 632 passed (632), Tests 13,699 passed (13,699)**; `npm audit` and the licence check passed; production route check passed; Vitest Stage 11 (unit, integration, security, acceptance): **Test Files 813 passed (813), Tests 19,619 passed (19,619)**; Stage 11b: "JS budget: all 24 rows are within their limit" |
| Stage 12: E2E shards 1 to 5 | 156512670502, 156512670487, 156512670457, 156512670373, 156512670510 | success x 5 | section 3.2 |
| Stages 1 to 11 | 156522782294 | success | the required-checks job ("Require every needed job to have succeeded"), 03:52:20Z to 03:52:32Z, after the shards finished |

**7 of 7 jobs `success`, attempt 1.** (The instruction's "616 / 567 / 633 / 576 / 618" is the order of the job ids, which is shards 4, 3, 2, 1, 5. By shard number the figures are below.)

### 3.2 E2E shards

| Shard | Job | Started with | Passed | Skipped | Flaky | Failed | `retry #` lines | `✘` lines | `Test timeout of` |
|-------|-----|--------------|--------|---------|-------|--------|-----------------|-----------|-------------------|
| 1 of 5 | 156512670502 | 638 | **576** | 62 | 0 | 0 | 0 | 0 | 0 |
| 2 of 5 | 156512670487 | 638 | **633** | 5 | 0 | 0 | 0 | 0 | 0 |
| 3 of 5 | 156512670457 | 638 | **567** | 71 | 0 | 0 | 0 | 0 | 0 |
| 4 of 5 | 156512670373 | 637 | **616** | 21 | 0 | 0 | 0 | 0 | 0 |
| 5 of 5 | 156512670510 | 637 | **618** | 19 | 0 | 0 | 0 | 0 | 0 |
| **Total** | | **3,188** | **3,010** | **178** | **0** | **0** | **0** | **0** | **0** |

Each shard's "Running N tests" equals passed plus skipped (576 + 62 = 638, 633 + 5 = 638, 567 + 71 = 638, 616 + 21 = 637, 618 + 19 = 637). The word "flaky" appears 0 times in any of the six logs. `canary-scan.spec.ts` shows 27 passes in each of shards 1, 2 and 4 (one project per shard, as in DL-924 (1)). The cost-confidentiality scans and the Engineer canary cases all passed attempt 1.

### 3.3 Same figures as the PR's run of record

The PR run 50716073517 (head `c261f60f`, the same tree) had 576 / 633 / 618 passed in shards 1, 2 and 5, **566 passed + 1 flaky** in shard 3 and **615 passed + 1 flaky** in shard 4, which is 3,010 passed in total with two retry-only passes. The push has the same 3,010 passed and 178 skipped, with the two retry-only passes now passing on attempt 1. Vitest is identical (632 / 13,699 and 813 / 19,619), and so are the three route sizes below.

### 3.4 The named flakes did not recur (each case, read by file and line in the five shard logs, all three widths, no `(retry #1)` suffix)

| Flake (DL-312 list, DL-918, DL-919, DL-924) | Case | Push 50720900733 |
|----------|------|------------------|
| **FLK-1178-01** (#1179) | `estimate-review-action-bar.spec.ts:163` "AQP-646 (C-06): the action bar of SCR-06 is a sticky bar at the bottom of the window" | **Passed attempt 1** at mobile (shard 1), tablet (shard 3) and desktop (shard 4). DL-919 (2)'s trigger (a failure on attempt 1 in the N-quadruple-prime push run) did not fire |
| **FLK-1180-01** (#1149), DEF-230 | `estimate-tree.spec.ts:1074` "AQP-405 AC-4 ..." | **Passed attempt 1** at mobile (shard 1), tablet (shard 3) and desktop (shard 5) |
| FLK-1180-01 (2), DEF-161 area | `estimate-review-tree.spec.ts:360` ED-37 "+" menu | **Passed attempt 1** at all three widths |
| **FLK-1180-02** (#891, #1171), DEF-161 finding 2 | `estimate-review-tree.spec.ts:375` ED-37 delete dialog | **Passed attempt 1** at all three widths. The tablet case printed its `[DEF-161]` "dialog wait" line (the dialog was not at rest when the wait began, then was) and passed, which is the helper working as designed |
| **FLK-1180-03** (#1011, DEF-192) | `approve.spec.ts:392` AC-8 "the dialog at this width ... shows Approving" | **Passed attempt 1** at all three widths. DEF-192's other watch case, `lead-warning.spec.ts:233` AC-5, also passed attempt 1 at all three widths |
| The geometry tests the hand-check sheet names (DL-793, DL-794) | `estimate-tree.spec.ts:743` "a leaf keeps the space"; `estimate-tree-names.spec.ts:429` TS-9 "moves nothing"; `estimate-review-tree-area.spec.ts:248` and `:279` LT-5 | **Passed attempt 1** at all three widths |
| The new guard (14.4) | `estimate-review-tree.spec.ts:589` TL-6, TL-8, TL-13, now with `strayDashes` at `:616` | **Passed attempt 1** at all three widths |

### 3.5 Skipped tests (H-12)

**178 skipped** (62 + 5 + 71 + 21 + 19) against 176 at N-double-prime: **+2**. The whole difference is one new case from #1178, "PW-1 (decision 3): at 1920 x 1080 the page is 1600 px wide ..." (`git diff 9b230d3b eeec4222 -- tests/e2e`), which starts with `test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', 'a mouse from 1024 px: read once, in the desktop project (it sets its own width)')`: one pass and two by-design skips. The run holds 3,188 cases against 3,182 at N-double-prime (+6: PW-1 and the new N-4 case, three widths each), and 3,010 passed against 3,006 (+4). **Proposal for H-12: "178 of 178 skips are by-design gates (width, pointer or project; 2 measurement-only)". 0 unexplained, 0 of a new kind.** (This explains the delta by reading the diff; QA did not count the skips per file at this head.)

### 3.6 Bytes (Stage 11b, the same lines in the push and in the PR run)

| Route | gzip first load | CI limit of the row | Note |
|-------|-----------------|---------------------|------|
| `/estimates/[code]` | **196,965 B** | 200,000 (headroom 3,035) | One byte more than N-triple-prime's 196,964 (DL-918 (3)). **Inside DL-613's 197,000 B with 35 B to spare** (O-2: the CI row's limit is 200,000, `scripts/lib/js-budget.ts:12`; no CI step enforces 197,000, so it is a ruling term read by people) |
| `/estimates/[code]/costs/[slNo]` | 169,042 B | 200,000 (headroom 30,958) | |
| `/estimates/[code]/export` | 170,611 B | 200,000 (headroom 29,389) | |

The ruling expected 0 B of client JavaScript for all three routes (15.6, 15.9.5, 15.10 item 8). The +1 B on the review page is in the first-load figure the ruling said CI would settle; it is inside the term.

### 3.7 Windows package of record, run 50720900692

| Item | Reading |
|------|---------|
| Run | event `push`, branch `master`, `eeec4222`, attempt 1, `success` (job 156512669934 "Stage 13: Windows package", 03:24:11Z to 03:42:04Z) |
| Package | `accucut-0.1.0-eeec422-win-x64.zip`, 98.6 MB; log line "Package: ... accucut-0.1.0-eeec422-win-x64.zip (98.6 MB) SHA-256 `4cb5b5a2cceec9708fa9897a19ca66e296f64e910749bdef59c66fb04c773819`"; "SHA-256 of accucut-0.1.0-eeec422-win-x64.zip matches." twice |
| Pester | "Tests Passed: 639, Failed: 0, Skipped: 0, Inconclusive: 0, NotRun: 0" |
| Artifact | `accucut-windows-package`, id 17404213901, 100,871,570 B, digest `sha256:c8bb61b2199b4083bb3a5455a4e0caab038b8f40afefb059f136ef77eacfcd45` (the digest of GitHub's zip wrapper, not of the package file), created 2026-12-21T03:41:59Z, `expired: false`, expires 2027-01-04T03:41:55Z |
| Status | Built and CI-proven. **Not installed on any PC and not rehearsed** (KG-12, DL-753), unchanged. The log also builds an update package `accucut-0.1.0-eeec422-u2-win-x64.zip` for the CI's own update exercise; it is not the package of record |

## 4. Weakening check

### 4.1 `git diff 53a3c51a c261f60f -- tests` (the "Fix both" range, DL-921 D5, DL-922 X5)

5 files, +535 / -12. Every removed line, read:

| Removed lines | What replaced them | Verdict |
|---------------|--------------------|---------|
| `cost-details-screen.test.ts`: two import lines | the same imports plus `valueText`, `workingLine`, `NodeCostsLine` (the new pins use them) | not a weakening |
| `cost-details-screen.test.ts:128-129`: the `describe` "AC-4: no figure is a dash" and its `it` title | "AC-4: no figure reads Not available" and a matching title | ruled rename (15.4 item 11) |
| `cost-details-screen.test.ts:133` and `:134`: `BJ = 451.3981 / 0.0000 = —` and `Unit Production Price (USD) —` | the same strings ending "Not available" | **the ruled re-pin** (15.4 item 11; DL-921 D5): only the missing-value expectation moved |
| `cost-working.test.ts:143`: a comment, "... a percentage or a dash" | "... a number or a percentage" | comment only (15.9.4 A) |
| `cost-working.test.ts:201`: the title ending "its operand is a dash" | "... is the words Not available" | ruled (15.9.4 D) |
| `cost-working.test.ts:203-204`: `working: '—'` and `'451.3981 / —'` | `'Not available'` and `'451.3981 / Not available'`, plus the mirror (euro never saved) and a no-dash case | **the ruled re-pins** (15.9.4 D; DL-921 E9) |
| `export-screen.test.ts:58`: the title "a dash for a missing count" | "an empty cell for a missing count" | ruled (15.10 item 5; X5) |
| `export-screen.test.ts:63`: `expect(html).toContain('—')` | `cellsOfRow(html, '1.1')[2]` is exactly `''` and `rowsRegion(html)` does not contain `—` | **the ruled re-pin, and a strengthening** (15.10 items 4 and 5; X5) |

Everything else in the range is an addition (+535). `git diff 2370748e eeec4222 -- tests` adds one more removed line, `review-tree-rows.test.ts:239` (`for (const which of [PART, PART_NO_COUNT])`), which became `[PART, PART_NO_COUNT, PART_NULL_PRICE, PART_NO_FIGURES]`: the claim is now read for two more rows (14.4 item 5), a widening. **The pins that the ruling said must stay byte for byte are unedited:** `estimate-review-screen.test.ts` and `estimate-review-build-toggle.test.ts` are not in the diff, `export-screen.test.ts` "No figure: an empty cell" (`:184` before, `:198` now) is not among the removed lines, and `cost-working.test.ts` `:194` and the six throw tests are not among them either. `cost-details-screen.test.ts:135` (`BK = 451.3981 / 90.0000 = 5.02`) is unchanged.

### 4.2 The whole range, `2370748e..eeec4222`

12 files, all under `src/` or `tests/`. In the added lines of `tests` and `src` a search for `.skip`, `.only`, `.todo`, `.fixme`, `xit`, `retries`, `setTimeout`, `timeout:`, `expect.soft`, `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `toBeTruthy()` and `as any` finds **0 lines**. No config, CI workflow, ESLint, Vitest or Playwright file changed. The single E2E change is one added line, `expect(await strayDashes(page), 'no dash is drawn while calculated').toEqual([])` at `estimate-review-tree.spec.ts:616`, which is the "one cheap guard" of 14.4 (D6's "E2E unchanged" is about re-pins; no E2E expectation was loosened or re-pinned). **Nothing was skipped, made soft, widened in tolerance or given a longer time-out to get green.**

### 4.3 The earlier characterisation commit

Commit `4d4c6e66` ("pin the working of the rows with an exchange rate never saved, before the operand text changes") sits before `62c9bd38` (the operand change). It is test-first for 15.9: the `describe` at `cost-working.test.ts:313` pins every field of every line and stage except the working, and every working, for USD, EUR and both rates never saved (six cases), so a computed value cannot change unseen.

## 5. The PR's run of record, 50716073517 at `c261f60f`, and DL-924's two exceptions

Read from the run's six job logs and its job list. All 7 jobs `success`, attempt 1. Figures verified: Vitest 632 / 13,699 and 813 / 19,619; "no leaks found"; `canary-scan.spec.ts` 27 passes in shard 1; Stage 11b `/estimates/[code]` 196,965 B, `/costs/[slNo]` 169,042 B, `/export` 170,611 B; shards 576 passed, 633 passed, 618 passed, 566 passed + 1 flaky, 615 passed + 1 flaky. The only two `✘` lines in the run are the two below, and each passed on retry #1.

| Flake | Where | What the log shows | DL-924 |
|-------|-------|--------------------|--------|
| **FLK-1180-02** | job 156497429679 (shard 3), `estimate-review-tree.spec.ts:375` [tablet], ED-37 "axe finds nothing serious with the delete dialog open" | `✘ ... (5.6s)` on attempt 1, `✓ ... (retry #1) (9.8s)`. DEF-161 finding 2 (`document-title` on `html`), product side DEF-237 (#1171) and #891 | admitted by ruling; not under FLK-1180-01's title (`:360`) |
| **FLK-1180-03** | job 156497429844 (shard 4), `approve.spec.ts:392` [desktop], AC-8 | `✘` on attempt 1 and `✓` on attempt 2. The `[AQP-416 step timing]` lines (read by QA): Approve request sent at +6843 ms, Escape at +6891 ms, dialog still visible at +6898 ms, answered 200 at +8008 ms (1165 ms after sent, 365 ms after the 800 ms hold), the page's refresh sent at +8068 ms, answered 200 at +8355 ms, **body end at +9197 ms**; `#review-approved-notice` then not found until the 15,003 ms expect ended at +21,901 ms (case total 21,906 ms). So the notice was missing **12.7 s after the refresh body ended**. A DEF-192 sighting (AQP-558, #1011, Sev-3 provisional, "Test, product NOT excluded"), not DEF-203 (#1044) or DEF-206 (#1050) | admitted by ruling; the retry's refresh body end at +8169 ms and notice at +8707 ms are as DL-924 reads them |

**Reading.** The two exceptions are for that run of record only (DL-924 (4)). **On the push run of record neither recurred** (section 3.4), so no exception is carried over to N-quadruple-prime. The diff is not a cause on the evidence: the SCR-06 changes are pure formatting functions (`priceOf`, the total cell, `figureOf`), the same case rendered the notice 0.2 to 0.6 s after the refresh in the nine other readings DL-924 (2) (b) lists (QA read the failing attempt and the retry, not all nine), and the push's three widths passed attempt 1. The run uploaded no artifacts, so the page's state at the failure is not known. DEF-192 stays open, "Test, product NOT excluded", Sev-3 provisional; it does not block G8 under the Sev-1/Sev-2 rule. **Record action (DL-924 (6)): the DEF-192 record and a comment on AQP-558 and #1011 still need this sighting (the 12.7 s after the body end; the clearing branch "refresh not answered" does not apply). That is not in this task and is listed below.**

## 6. Amendment 4 and 5 acceptance points, each with its test at `eeec4222`

All of these ran in the regression of record (Vitest Stages 6 and 11, and the shards). Line numbers are at `eeec4222`. Unit files in the push log: `review-tree-rows.test.ts` (58 tests), `estimate-review-build-table.test.ts` (11), `estimate/cost-working.test.ts` (79), `cost-details-screen.test.ts` (31), `export-screen.test.ts` (43), `not-available-word.test.ts` (2), `estimate-review-screen.test.ts` (117), `estimate-review-build-toggle.test.ts` (4): all `✓`, in both Stage 6 and Stage 11.

| Ruling term | Test (file:line) | Result |
|-------------|------------------|--------|
| **14.1 F-1, F-2, F-4**: a `current` Part whose unit price is `null`, or whose `figures` is `null`, with and without a count, shows the italic "Not available" in `data-tree-figure`, no dash, own classes (`font-semibold`, `text-ink`, `ml-auto`, `tabular-nums`), cost-details link still drawn | `review-tree-rows.test.ts:260` block, the four cases from `:272` | **Pass** |
| **14.1 F-3**: a real zero (`'0'`, `'0.00'`) is a figure, `0.00`, not the words | `review-tree-rows.test.ts:286` (two cases) | **Pass** |
| **14.2**: the link's name is that of a row with a figure; no `No figure yet`, no `Not available`, no added `sr-only` | `review-tree-rows.test.ts:294` | **Pass** |
| **14.4 item 5**: other states stay (`out-of-date` says the italic "Cleared", `none` has no cell, an assembly has none in `current`); null-figure rows added to the claim loop | `review-tree-rows.test.ts:304` and the loop at `:239` | **Pass** |
| **14.4 E2E guard**: no stray dash text node in the calculated tree | `estimate-review-tree.spec.ts:616` inside `:589` [mobile], [tablet], [desktop] | **Pass** (3 of 3) |
| **15.1, 15.4 item 1**: an untyped count in the SCR-06 build table is exactly an empty cell, no dash, no `sr-only`, no `&nbsp;`; a count of `'6'` and `'0'` are figures | `estimate-review-build-table.test.ts:35` (`:36`, `:47`) | **Pass** |
| **15.2, 15.4 items 2, 3**: a null price is plain "Not available" (no tag), a `figures`-less Part says the word, `'0'`, `'0.0'`, `'0.0000'` read `0.00`, a present price as before | `estimate-review-build-table.test.ts:53` (`:54`, `:59`, `:65`, `:70`) | **Pass** |
| **15.0 item 1, 15.4 item 4 (the new line "assembly rows show an empty BG cell")**: a Main Assembly or Sub-Assembly with `figures: null` has an empty price cell and still its count; an older assembly with figures draws them; one whose price is null says the word | `estimate-review-build-table.test.ts:74`, `:80` | **Pass** |
| **15.2, 15.4 item 5**: a null total is exactly "Not available", plain, with `font-semibold`; a present total and `'0'` read as figures | `estimate-review-build-table.test.ts:86` (`:87`, `:96`) | **Pass** |
| **15.4 item 6**: no `—` in the whole table | `estimate-review-build-table.test.ts:102` | **Pass** |
| **15.4 item 7**: the unchanged pins stay | `estimate-review-screen.test.ts` (117) and `estimate-review-build-toggle.test.ts` (4), not in the diff | **Pass**, unedited |
| **15.3, 15.4 items 8, 9**: `valueText` and `workingLine` | `cost-details-screen.test.ts:292` block (`:295`, `:304`) | **Pass** |
| **15.4 item 10**: the real screen: the BJ value cell is exactly "Not available" (plain, no unit), the working ends in the word, no dash in the line, a line with a figure keeps its unit | `cost-details-screen.test.ts:311` | **Pass** |
| **15.4 item 11**: the two re-pins | `cost-details-screen.test.ts:130-139` (`:133`, `:134`; `:135` unchanged) | **Pass** |
| **15.9.1, 15.9.2, 15.9.4 B**: an operand with no value reads "Not available" (BH, BJ for USD never saved; BI, BK for EUR never saved); a real `0.0000` operand stays a figure; no working holds a dash; the values do not change | `cost-working.test.ts:201`, `:208`, `:216`; the six "worlds" cases from `:313` (`:330`, `:376`, `:415`, `:461`, `:500`, `:546`); the existing `:194` unedited | **Pass** |
| **15.9.4 B5**: `WORKING_NOT_AVAILABLE` equals the two other copies of the word | `not-available-word.test.ts:20` (the first case at `:11` unchanged) | **Pass** |
| **15.9.3, 15.9.4 C**: the rules sentence reads "Not available means there is no figure, for example after a division by zero or when an exchange rate has not been saved." and the two dash sentences are gone; the page shows `BJ = 451.3981 / Not available = Not available` and `BH = Not available = Not available` | `cost-details-screen.test.ts:324` block (`:327`, `:337`) | **Pass** |
| **15.9.2, the one site left**: `:273` `totalOf` keeps `NO_FIGURE` (a column letter, never shown) | source check: `cost-working.ts:20` and `:275` are the only `NO_FIGURE` in the file; `git diff` shows no change there | **Confirmed**, no test needed |
| **15.10 item 1, 4, 5**: SCR-10 "The rows in the file": an untyped count is an empty cell, `'0'` reads `0`, typed counts as before, no dash in the region | `export-screen.test.ts:69` (`:70`) and `:395` (`:396`) | **Pass** |
| **15.10.1 items 1, 4 (the new line "assembly rows show empty BG/Tool Cost cells on the export preview, and so does any cell the file leaves empty")**: an assembly row with `bg: null` and `toolCost: null` has two empty cells; a Part with `bg: null` has an empty BG and keeps its Tool Cost figure, and the other way round; a real 0 (`'0'`, `'0.0000'`, `'0.0'`) reads `0.00` (the test is `=== null`); the region has no dash | `export-screen.test.ts:403`, `:411`, `:418` | **Pass** |
| **15.10.1 item 3**: the "BG column added up" and "Total Tool Cost" rows keep their figures beside the empty cells | `export-screen.test.ts:424` | **Pass** |
| **15.10 item 7**: `NO_FIGURE_CELL` words stay | `export-screen.test.ts:198` ("No figure: an empty cell"; `:184` before the helpers were added; not edited) | **Pass** |
| **DL-922 (5), X3 route F: the tripwire** is `:214` and `:215` only | `git diff 2370748e eeec4222 -- src/components/features/estimate-export/estimate-export.tsx`: four changed lines (import `:13`, `:164`, `:214`, `:215`), each as ruled | **Confirmed** |
| **Source shape (D2, D3, 14.1, 15.2, 15.9.2)** | `build-table.tsx` `priceOf` is `isAssemblyKind(node.nodeKind) && node.figures === null` first, then `=== null`; `figureOf` tests `=== null`; `figureOrWord` maps `NO_FIGURE` to the word; the five `cost-working.ts` sites read `WORKING_NOT_AVAILABLE`. No truthiness or numeric test on a price anywhere in the diff | **Confirmed** (read) |
| **NFR-002 (cost confidentiality)** | `cost-working.ts` is imported only by `src/server/services/cost-details-service.ts:4` (`git grep` at `eeec4222`); `estimate-review/**`, `cost-details/**` and the export page are Lead and Admin only; the change adds one word and removes text; the push's `canary-scan.spec.ts` and the Engineer canary Vitest cases (`tests/security/canary-*.test.ts`) passed | **Pass** |

**What CI cannot show (as the ruling itself says, 14.4, 15.4 and 15.10 item 3):** the seeded run cannot draw a null BG, a null total, an unsaved exchange rate at Calculate time or an untyped count on SCR-10 (the branch is defensive; no real estimate reaches it). So the unit pins are the only evidence of those cells, and they are **string and markup pins, not a look**: no CI case shows "Not available" in a browser, its wrap at 248 or 360 px, or the empty cells' look. The hand-check sheet asks the delivery lead to look wherever the hosted preview can draw one (a calculation made while an exchange rate is unsaved gives the SCR-07 words), and says plainly where it cannot.

## 7. Defects and status

No new defect. Status changes caused by this delta: none. Open Sev-1 and Sev-2 are as at N-double-prime (DEF-152 and DEF-131 are the delivery lead's hand checks). DEF-192 gains the sighting in section 5 (record update pending). DEF-161 finding 2 and DEF-230 had 0 events on the push of record. The DEF-200 count restarts at N-quadruple-prime (the range touches `src/`, DL-834 (1) (g)); its leg 1 is the Nightly dispatched on this SHA, which is not read here.

| Observation | Where | Why it is only an observation |
|-------------|-------|-------------------------------|
| **O-1** the Admin's formula preview still prints a bare dash for a null preview value | `src/components/features/config/formula-preview.tsx:79` (`preview.value === null ? NO_FIGURE : preview.shown`) and `src/lib/config/formula-preview.ts:139` | The rulings 14 and 15 are about SCR-06, SCR-07 and SCR-10, and the release notes' claim is "no bare main-value dash" there. This is the Admin's formula page (Masters and config), a different screen. Master or the ux-expert should say whether the claim is that narrow; QA raises no defect |
| **O-2** DL-613's 197,000 B is not a CI gate | `scripts/lib/js-budget.ts:12` (`DEFAULT_LIMIT_BYTES = 200_000`); Stage 11b prints "limit 200,000" for `/estimates/[code]` | 35 B of margin to the ruling's limit is held by people reading the number, not by a failing check |
| **O-3** skips 176 to 178 | section 3.5 | by design |

## 8. Limits of this read

- Every "Pass" is the CI run of record or the source diff, not a QA run. No browser, build or test was run by QA.
- The saved push logs were read for `✓` and `✘` lines, the summary lines and the named cases. QA did not read every line of the 7 jobs.
- The ACs of AQP-643 are in Jira and the ruling; QA mapped the terms that sections 14 and 15 name (14.4, 15.1 to 15.4, 15.9.1 to 15.9.4, 15.10 and 15.10.1), not a Jira AC list line by line.
- QA's "earlier nothing-weakened findings" for `53a3c51a..c261f60f` were not on file under a name QA could find (DL-921 D5 and DL-922 X5 are the terms). Section 4 is **a fresh read** of the same diff against those terms, not a copy. It agrees with the terms.
- The measure branch (`measure/prf-n4-lead`, DL-925), the Nightly on this SHA and the Lighthouse readings are not read here.

## Issues for other roles

- **orchestrator:** (1) the DEF-192 record, AQP-558 and #1011 need the section 5 sighting (DL-924 (6)); not done in this task. (2) The test plan (`docs/07-qa/test-plan.md`) has no row for N-triple-prime or N-quadruple-prime yet; QA did not edit it in this task. (3) The hand-check sheet (now version 1.2) had never been updated for N-triple-prime (`2370748e`). Version 1.2 adds L-19 (page width) and L-20 (tiles) for #1178 from the ux-expert's re-check (`docs/03-ux/rulings/n4-recheck-2026-12-20.md`, section 8) and the known limit D1; its KNOWN LIMITS list is otherwise carried over from N-double-prime, and the ux-expert has not re-confirmed it against #1178. (4) The sheet's H-7 step 1 said the bar's Download button starts the download; the button opens the export page (`review-actions.tsx:248`) and the file card's own button makes the file. QA corrected the step in version 1.1 from the source; the ux-expert confirmed it on the running build (record section 8).
- **master:** O-1 (is the release notes' "no bare main-value dash" claim limited to SCR-06, SCR-07 and SCR-10?); O-2 (DL-613's 197,000 B has no CI gate; the page is 35 B inside it).
- **ux-expert:** the running build was not looked at by QA. The rulings' own limit stands: the word's wrap at 248 and 360 px (14.3, 15.2) is "by reading, not measured".
- **developer (hardening window):** DEF-192's failure-only page-state print (DL-924 (5)) if the coordinator says yes.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/07-qa/delta-N4-eeec4222-qa.md` (new), `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md` (for N-quadruple-prime). Nothing committed
- Jira / GitHub updates: none made (read only)
- Open questions: none for the product-owner
- Risks raised: none new (O-1 to O-3 are observations)
- Recommended next agent: master (read this delta; record the DEF-192 sighting; rule on O-1), then orchestrator (the sheet's version 1.1, the deployment of the hosted preview from `eeec4222` by the delivery lead)
