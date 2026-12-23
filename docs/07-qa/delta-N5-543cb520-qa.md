# QA delta read: N-quadruple-prime (`eeec4222`) to N-5 (`543cb5209a25ce718ec5084fb7ce2b02a56b6368`)

| Field | Value |
|-------|-------|
| Date / author | 2026-12-21, qa-engineer |
| Scope | One merge after N-quadruple-prime: PR #1182 `543cb520` (AQP-643, Amendment 6 "How the total is built" as cards below 768 px, Amendment 7 the Admin formula preview says "Not available", 17.6 "Shows in", 17.10 the fields list; `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md` sections 16 and 17; DL-926 to DL-929). Parent `eeec4222` (`git log eeec4222..origin/master` is this one commit). `git diff --numstat eeec4222 543cb520`: **18 files, +1,032 / -63**. Eight under `src/` (`globals.css` +17, `build-table.tsx`, `fields-table.tsx`, `formula-editor.tsx`, `formula-editor-texts.ts`, `formula-preview.tsx`, `src/lib/config/formula-preview.ts`, `src/lib/config/formula-editor-client.ts`: +53 / -40), ten under `tests/` (+979 / -23). Nothing under `src/server/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`, CI or any config file |
| Method | Read only: `git diff`, `git show`, `git rev-parse`, `gh run view`, `gh api` job logs and one artifacts list. Logs were saved into the session temporary folder, colour codes stripped, and read as untrusted data. **Nothing was built, run, dispatched, re-run or cancelled; no browser of any kind; no environment-file path; no spreadsheet file opened.** CI is the regression of record |
| Runs read | **Regression of record:** CI push **50742183282** (`master`, head `543cb520`, attempt 1, jobs 156579730519, 156579731097, 156579730984, 156579731003, 156579730871, 156579730862, 156591640105). **Package of record:** Windows package **50742183291** (job 156579730948). **PR run of record:** CI 50737573162 (head `e0110f91`), read here only through DL-929 and my earlier check `docs/07-qa/pr1182-nothing-weakened.md` |
| Not mine | The measure and Nightly runs on `measure/prf-n5-lead` and `master` for N-5 (DL-919 (2), DL-929 (6)); the reviewers' deltas (`docs/06-reviews/final-g8/delta-eeec4222-n5/`); the ux-expert's measured re-check of the running build (`docs/03-ux/rulings/n5-recheck-2026-12-21.md`) |

## 1. Verdict

**The regression of record is clean apart from one known flake, and the tree that was merged is the tree that was tested twice.** The push run 50742183282 at `543cb520` is attempt 1 with all 7 jobs `success`; the five E2E shards passed 576 / 634 / 567 / 615 / 620 (3,012) plus **1 flaky** (3,013 with the retry pass), 184 skipped, 0 failed; Vitest passed 633 files / 13,733 tests (Stage 6) and 814 files / 19,653 tests (Stage 11); the secret scan found no leaks; Stage 11b's JS budget passed all 24 rows. **The one flaky is FLK-1178-01** (`estimate-review-action-bar.spec.ts:163` [desktop], 2 px against at most 1, passed on retry #1): it recurred on attempt 1 in the push run, which is the DL-919 (2) / C13 trigger (section 3.4). The Windows package of record 50742183291 is `success` (Pester 639 passed, 0 failed). Every acceptance point of Amendments 6 and 7 that I can read has at least one automated test that passed at `543cb520` (section 6). Nothing was weakened (section 4).

| Severity | New findings in this delta | Notes |
|----------|----------------------------|-------|
| Sev-1 | 0 | |
| Sev-2 | 0 | |
| Sev-3 | 0 new defects | FLK-1178-01 is a named pre-existing flake (#1179), not a new defect; its handling is the coordinator's (section 3.4) |
| Sev-4 | 0 new defects; 4 observations | O-1 of the N-quadruple-prime delta is **closed** by this merge; new O-2 to O-5 in section 7 |

## 2. Identity (what was merged, and what was tested)

| Check | Reading |
|-------|---------|
| `origin/master` | `543cb5209a25ce718ec5084fb7ce2b02a56b6368`, subject "AQP-643: Phone build table as cards, and Not available on the Admin formula preview (O-1, Amendments 6 and 7) (#1182)", parent `eeec4222` |
| Tree of `543cb520` | `e3078c55052c818c83d8b7d45c36af35b27f1289`, the same object as the tree of the PR head `e0110f91` (`git rev-parse <sha>^{tree}` on both). So **the PR's run of record tested exactly the merged tree**, and the push run tests it again |
| Push run 50742183282 | event `push`, branch `master`, `headSha` `543cb520...`, **attempt 1**, `completed` / `success`, created 2026-12-21T06:20:58Z, updated 06:49:00Z |
| Package run 50742183291 | event `push`, `headSha` `543cb520...`, attempt 1, `completed` / `success`, one job "Stage 13: Windows package" (156579730948) `success` |

## 3. The regression of record: CI push run 50742183282 at `543cb520`

### 3.1 Jobs and gates (every row read from the saved logs)

| Job | Id | Result | Reading |
|-----|----|--------|---------|
| Stages 1 to 11b | 156579730519 | success | secret scan "3061 commits scanned, no leaks found" and its control passed; data-file check passed; `npx eslint .` and `npx tsc --noEmit` steps ran and passed; Vitest Stage 6 (`tests/unit`, coverage): **Test Files 633 passed (633), Tests 13,733 passed (13,733)**; licence check and production route check passed; Vitest Stage 11 (unit, integration, security, acceptance): **Test Files 814 passed (814), Tests 19,653 passed (19,653)**; Stage 11b: "JS budget: all 24 rows are within their limit" |
| Stage 12: E2E shards 1 to 5 | 156579731097, 156579730984, 156579731003, 156579730871, 156579730862 | success x 5 | section 3.2 |
| Stages 1 to 11 | 156591640105 | success | the required-checks job, 06:48:52Z to 06:49:00Z, after the last shard finished |

**7 of 7 jobs `success`, attempt 1.** (The relayed order "576 / 634 / 567 / 615 / 620" is by shard number and matches the logs; the job ids above are in that order.)

### 3.2 E2E shards

| Shard | Job | Started with | Passed | Skipped | Flaky | Failed | `retry #` lines | `✘` lines | `Test timeout of` |
|-------|-----|--------------|--------|---------|-------|--------|-----------------|-----------|-------------------|
| 1 of 5 | 156579731097 | 640 | **576** | 64 | 0 | 0 | 0 | 0 | 0 |
| 2 of 5 | 156579730984 | 640 | **634** | 6 | 0 | 0 | 0 | 0 | 0 |
| 3 of 5 | 156579731003 | 639 | **567** | 72 | 0 | 0 | 0 | 0 | 0 |
| 4 of 5 | 156579730871 | 639 | **615** | 23 | **1** | 0 | 1 | 1 | 0 |
| 5 of 5 | 156579730862 | 639 | **620** | 19 | 0 | 0 | 0 | 0 | 0 |
| **Total** | | **3,197** | **3,012** | **184** | **1** | **0** | **1** | **1** | **0** |

Each shard's "Running N tests" equals passed plus skipped plus flaky (576 + 64 = 640, 634 + 6 = 640, 567 + 72 = 639, 615 + 1 + 23 = 639, 620 + 19 = 639). `canary-scan.spec.ts` shows 27 passes in each of shards 1, 2 and 4, as at N-quadruple-prime. The cost-confidentiality scans and the Engineer canary cases all passed attempt 1.

Against N-quadruple-prime's push (3,188 cases, 3,010 passed, 178 skipped): **+9 cases** (3,197), the three new E2E cases of #1182 at three widths each; **+3 passes** (3,012 plus the one retry pass is 3,013); **+6 skips**, all by design (section 3.5). Vitest: +1 file and +34 tests in each of Stage 6 and Stage 11 (632 / 13,699 to 633 / 13,733, and 813 / 19,619 to 814 / 19,653); the new file is `tests/unit/config/formula-preview-view.test.ts` (8 tests) and the rest are added cases in existing files.

### 3.3 Same as the PR's run of record

The tree is the PR head's tree (section 2). DL-929 reads the PR run 50737573162 as green on attempt 1 with one flaky, FLK-1180-02 (`estimate-review-tree.spec.ts:375` [desktop], retry passed), which is not the flaky seen on the push; this delta did not re-read that run's logs. On the push, `estimate-review-tree.spec.ts:360` and `:375` passed attempt 1 at all three widths (section 3.4).

### 3.4 The named flakes, and the one that recurred

| Flake (DL-312 list, DL-918, DL-919, DL-924, DL-929) | Case | Push 50742183282 |
|----------|------|------------------|
| **FLK-1178-01** (#1179) | `estimate-review-action-bar.spec.ts:163` "AQP-646 (C-06): the action bar of SCR-06 is a sticky bar at the bottom of the window: mid-page the bar is still on the bottom edge, and at the end of the page it rests under the last of the content, not over it" | **Passed attempt 1 at mobile (shard 1) and tablet (shard 3). FAILED attempt 1 at desktop (shard 4, job 156579730871, case id 502, 19.9 s), passed retry #1 (case id 511, 7.8 s).** The error: "at the end of the page the bar is main's bottom padding (32 px) above the bottom edge", `expect(received).toBeLessThanOrEqual(expected)`, **Expected `<= 1`, Received `2`**, a 15,000 ms poll that never got inside 1 px (`:171`). This is FLK-1178-01's signature word for word (2 px against at most 1, desktop, passed on retry). The DL-312 list row for it matches |
| FLK-1180-01 (#1149), DEF-230 | `estimate-tree.spec.ts:1074` "AQP-405 AC-4 ..." | Passed attempt 1 at all three widths |
| FLK-1180-01 (2) | `estimate-review-tree.spec.ts:360` ED-37 "+" menu | Passed attempt 1 at all three widths |
| FLK-1180-02 (#891, #1171), DEF-161 finding 2 | `estimate-review-tree.spec.ts:375` ED-37 delete dialog | Passed attempt 1 at all three widths |
| FLK-1180-03 (#1011, DEF-192) | `approve.spec.ts:392` AC-8; and `lead-warning.spec.ts:233` AC-5 | Both passed attempt 1 at all three widths |
| New cases of #1182 | `estimate-review-build-phone.spec.ts:372` (mobile), `:402` (tablet), `:413` (desktop); `formula-editor.spec.ts` all cases; `config-fields.spec.ts` all cases | Passed attempt 1 where they run (the other widths are by-design skips, section 3.5) |

**Handling (DL-929 C13).** C9's exceptions do not cover the push run, and DL-919 (2)'s trigger ("a failure on attempt 1 in the push run goes to the coordinator") applies. **When I read the logs the decision was the coordinator's, and nothing here decides it.** The records worktree has since been updated: `docs/06-reviews/final-g8/dl-312-list.md` (commit `20b5a15d`) now says the coordinator accepted the recurrence as the known pre-existing flake on 2026-12-21, for a fix on the final-review list after G8. I record that as the coordinator's, not mine. My evidence: the failing assertion measures the bar against `main`'s bottom padding on the SCR-06 review page, a desktop-only reading; #1182's only CSS is one block inside `@media (width < 768px)` (A7 (ii), `estimate-review-build-table.test.ts:256`), so it cannot apply at a desktop width, and the desktop table cases that pin that (`estimate-review-build-phone.spec.ts:413`) passed attempt 1. The cause is not shown (the run uploaded no artifact for it). It stays Sev-3 provisional as the list has it; it does not block G8 under the Sev-1/Sev-2 rule.

### 3.5 Skipped tests (H-12)

**184 skipped** (64 + 6 + 72 + 23 + 19) against 178 at N-quadruple-prime: **+6**. The whole difference is the three new cases of #1182, each of which is skipped in the two projects it does not own (`test.skip(testInfo.project.name !== 'mobile', ...)` in the case at `:372`, `!== 'tablet'` at `:402`, and `=== 'mobile' || === 'tablet'` at `:413`), so 3 cases run once each and 6 are by-design skips. **Proposal for H-12: "184 of 184 skips are by-design gates (width, pointer or project; 2 measurement-only)". 0 unexplained, 0 of a new kind.** (This explains the delta by reading the diff; I did not count skips per file at this head.)

### 3.6 Bytes (Stage 11b, push 50742183282, against push 50720900733 at `eeec4222`)

| Route | gzip first load | CI limit of the row | Change from `eeec4222` |
|-------|-----------------|---------------------|------------------------|
| `/estimates/[code]` | **196,965 B** | 200,000 (headroom 3,035) | **0 B** (196,965 at `eeec4222`). Still 35 B inside DL-613's 197,000 B (a ruling term; no CI step enforces it, see O-3) |
| `/config/fields` | **178,348 B** | 200,000 (headroom 21,652) | **-28 B** (178,376 at `eeec4222`) |
| `/config/fields/[id]/formula` | **172,410 B** | 200,000 (headroom 27,590) | **+13 B** (172,397 at `eeec4222`) |
| `/estimates/[code]/costs/[slNo]`, `/estimates/[code]/export` | 169,042 B, 170,611 B | 200,000 | 0 B, 0 B |

These are the three routes C7 names. (The earlier relay's "196,965 / 169,042 / 170,611" are the three routes of the N-quadruple-prime read, not C7's; DL-929 corrects that and I confirm it from both logs.) The CSS block is not in a route's JavaScript, which is why the review page does not move.

### 3.7 Windows package of record, run 50742183291

| Item | Reading |
|------|---------|
| Run | event `push`, branch `master`, `543cb520`, attempt 1, `success` (job 156579730948 "Stage 13: Windows package", 06:21:02Z to 06:39:38Z) |
| Package | `accucut-0.1.0-543cb52-win-x64.zip`, 98.6 MB; log line "Package: ... accucut-0.1.0-543cb52-win-x64.zip (98.6 MB) SHA-256 `5c2aea7ffa851d46bc7682f7f0c4d01ea5c584198f656bf15bf5d6fc23402b99`"; "SHA-256 of accucut-0.1.0-543cb52-win-x64.zip matches." twice |
| Pester | "Tests Passed: 639, Failed: 0, Skipped: 0, Inconclusive: 0, NotRun: 0" |
| Artifact | `accucut-windows-package`, id 17413312581, 100,868,006 B, digest `sha256:dd53381ffa34cc9a0081a1eb6060300140d87bf98bcccffd97815c0c51fddefe` (the digest of GitHub's zip wrapper, not of the package file), created 2026-12-21T06:39:34Z, `expired: false`, expires 2027-01-04T06:39:30Z |
| Status | Built and CI-proven. **Not installed on any PC and not rehearsed** (KG-12, DL-753), unchanged. The log also builds an update package `accucut-0.1.0-543cb52-u2-win-x64.zip` (SHA-256 `dee5c8ba...462d7`) for the CI's own update exercise; it is not the package of record |

## 4. Weakening check

`git diff -U0 eeec4222 543cb520 -- tests | grep -c '^-[^-]'` is **23** removed lines in 5 files, and **63** minus the 40 removed `src` lines is the same 23. The tree equals the PR head's tree, and the PR head's range was read line by line in `docs/07-qa/pr1182-nothing-weakened.md` (range `eeec4222..4e24740d`, then `4e24740d..e0110f91`): **every one of the 23 removed or changed lines is on DL-926's C5 list, each replacement is equal or stricter, and every pin the ruling says must stay byte for byte is unedited.** This delta re-ran only the counts at the merge SHA (23 removed lines, 18 files, no file outside `src/` and `tests/`; `git diff --name-only eeec4222 543cb520` has nothing else) and found them equal to that record.

In the added lines of `tests` and `src` a search for `.skip`, `.only`, `.todo`, `.fixme`, `retries`, `setTimeout`, `timeout:`, `expect.soft`, `eslint-disable`, `@ts-ignore`, `@ts-expect-error` and `as any` finds only: three `test.skip(testInfo.project.name ...)` and two `test.slow()` in the **new** `estimate-review-build-phone.spec.ts`. Each `test.skip` selects the project whose width the case owns; no existing test gets a skip, and `own-width-files.test.ts` and `one-width-tag.test.ts` passed in both Vitest stages. No config, CI workflow, ESLint, Vitest or Playwright file changed. **Nothing was skipped, made soft, widened in tolerance or given a longer time-out to get green.**

The notes of that record stand and are not weakenings: N-1 (A4's assembly term is read as "no taller than its count cell" in the new test, because an empty grid item stretches; C14 (DL-927) then adds the card-level assertion that the card ends at its name line, and DL-928 read it met at `e0110f91`), N-2 (B3's file is `.test.ts` because `vitest.config.ts:28` runs only that), N-3 (A5 has the ruling's own 0.5 px tolerance), N-4 (`config-fields.spec.ts:93` is stricter than ruled: no dash anywhere in a visible row; it passed attempt 1), N-5 (C14's Part case reads an equal row, not A4's own; for master).

## 5. Where the PR's own run of record stands

DL-929 records PR run 50737573162 (head `e0110f91`): green on attempt 1 with one flaky, FLK-1180-02, which passed on retry, inside C9's exceptions. The push run's different flaky (FLK-1178-01) is not covered by C9 and is section 3.4's matter. The DEF-192 sighting I listed in the N-quadruple-prime delta is not repeated here: `approve.spec.ts:392` and `lead-warning.spec.ts:233` passed attempt 1 on this push at all three widths.

## 6. Amendment 6 and 7 acceptance points, each with its test at `543cb520`

Line numbers are at `543cb520`; only the phone spec's lines moved since `4e24740d` (the 71 lines of C14 were added inside it), so the other files read as in `pr1182-nothing-weakened.md`. All ran in the regression of record. The unit files in the push log: `estimate-review-build-table.test.ts` (30 tests), `config/formula-preview.test.ts` (14), `config/formula-preview-view.test.ts` (8), `config-fields-conformance.test.ts` (14), `config-formula-editor-conformance.test.ts` (5), `not-available-word.test.ts` (3): all `✓` in both Stage 6 and Stage 11.

| Ruling term | Test (file:line) | Result |
|-------------|------------------|--------|
| **A1** no break inside a word of a Part name, at 360 and 320 (a hyphen may break) | `tests/e2e/estimate-review-build-phone.spec.ts:153` `expectNoBrokenWords` (reads `:127`), called in the case at `:372`, with the non-vacuous guard at 320 (some name wraps to two lines) | **Pass** (mobile project, attempt 1) |
| **A2** BG on screen, no sideways scroll, no inner scroll | same case, `expectInsideAndNoSidewaysScroll` (`:169`) | **Pass** |
| **A3** BG reads as one column | same case, `expectOneColumn` (`:183`) | **Pass** |
| **A4** empty cells draw nothing (`::before` none, height 0 once blanked) | same case, `readEmptyCells` (`:216`) and `expectEmptyCellsDrawNothing` (`:246`) | **Pass** |
| **A5** order and place: Sl. No and Part on line 1, count at the left of line 2, BG at the right | same case, `expectCardOrder` (`:189`) | **Pass** |
| **A6** still a table (roles counted equal at 360, 320, 768, 1366, 1920; axe clean with the panel open) | `:372` (mobile) and `:413` (desktop, 1366 and 1920 then 360 and 320 by counts) | **Pass** |
| **A7 (i)** golden markup equals `eeec4222`'s once the added attributes are taken away | `tests/unit/estimate-review-build-table.test.ts:231`, `:236` | **Pass** |
| **A7 (ii)** the CSS is one scoped `@media (width < 768px)` block; no other file names the table | same file `:251`, `:256`, `:270`, `:276` | **Pass** |
| **A7 (iii), (iv)** computed look at 768 / 1366 / 1920 is the table; boundary 767 is a card, 768 the table | `estimate-review-build-phone.spec.ts:402` (tablet), `:413` (desktop) | **Pass** |
| **A8** the 15.x pins hold | `estimate-review-build-table.test.ts:38-110` (unchanged); `estimate-review.spec.ts:297-313` not in the diff | **Pass**, unedited |
| **16.6, 16.7** supporting pins (roles on table, groups, rows, heading and data cells; labels from the constants; CSS shape; reading order) | `estimate-review-build-table.test.ts:297-355`, `:357-395` | **Pass** |
| **C14 (DL-927)** the card of a row whose line 2 is empty ends at its name line plus its own padding and hairline; an assembly's line 2 is drawn before any edit (gap more than own + 30); both line-2 cells `none` and 0 high once blanked; a blanked Part row ends the same way | `estimate-review-build-phone.spec.ts:269-324` (`readCardEnd`, `readBlankedCardEnd`, `expectEmptyLineTwoTakesNoGap`), called for 360 and 320 at `:390-395` inside the `:372` case | **Pass** (mobile, attempt 1). N-5 of my record (Part row is an equal row, not A4's own) is master's reading |
| **B1, B1+** the preview says `Not available`; `value` stays `null` at the library; an operand with no value says it | `tests/unit/config/formula-preview.test.ts:84-98`, `:100-113`; `tests/integration/config/save-formula.test.ts:242-244` | **Pass** (unit and integration both in Stage 11) |
| **B2** a real zero is a figure (`0.00`, operand `0`), the test is `=== null` | `formula-preview.test.ts:115-126`; `formula-preview-view.test.ts:104` | **Pass** |
| **B3** the component draws the word plainly: operand `dd` and result in their own classes, no `span`, no italic, no dash, `value null` reads the word whatever `shown` says | `tests/unit/config/formula-preview-view.test.ts:51-92`, `:94-109` | **Pass** |
| **B4, B6** the editor on screen: the stubbed preview says `Not available` (result and an operand), no dash anywhere in the region; at 360 one line, inside the screen, no sideways scroll; axe at 360 and 1280 | `tests/e2e/formula-editor.spec.ts:183` and the lines to `:242` | **Pass** (all three projects ran the cases; the phone branch is gated on width and runs in mobile) |
| **B5** one word | `tests/unit/not-available-word.test.ts:32-44` | **Pass** |
| **17.6, B7** "Shows in the cost details as" shows nothing visible with no formula; hidden words `No formula` stay | `config-formula-editor-conformance.test.ts:57-66`; `formula-editor.spec.ts:115-121` | **Pass** |
| **17.10, B8** the fields list: an input's formula cell is exactly the hidden span in table and card; no dash in a visible row; an auto field with no lookup keeps the visible "No formula"; a field with a formula keeps its `code` | `config-fields-conformance.test.ts:79`, `:88`; `tests/e2e/config-fields.spec.ts:28`, `:88-93` | **Pass** |
| **17.11** the Admin sweep is closed; SCR-21 stays | `checkpoints-table.tsx` not in the diff; `config-checkpoints-screen.test.ts:54` unchanged | **Confirmed**, see O-4 |
| **NFR-002 (cost confidentiality)** | The change draws labels and words only; `canary-scan.spec.ts` 27 passes in shards 1, 2, 4 and the Engineer canary Vitest cases passed on this push; the Admin pages are Admin-only and `estimate-review/**` is Lead and Admin only | **Pass** |

**What CI shows and what it cannot.** The E2E cases measure the card look at 360 and 320 on the seeded estimate (words whole, BG on screen, order, empty cells, roles). They do not draw the cases that need a stored null: a null BG, a null total, or an unsaved exchange rate. For those the ux-expert's measured re-check on the running build is the evidence (`n5-recheck-2026-12-21.md`, sections 2 and 6: card heights 89 and 111 px, the one-line assembly card 47 px, "Not available" under the BG label, the total row; the SCR-18 and SCR-17 cells; no bare dash on 70 Lead and 10 Admin page loads). **The warned row's "Quantity 0" mark inside a card was not measured on the build** (n5-recheck section 5); its evidence is the unit pin and E2E pins only. That is carried into the hand-check sheet as a look I cannot tell the delivery lead to expect on the hosted preview.

## 7. Defects and status

No new defect. Status changes caused by this delta: none. Open Sev-1 and Sev-2 are as at N-quadruple-prime (DEF-152 and DEF-131 are the delivery lead's hand checks). DEF-192 and DEF-161 finding 2 and DEF-230 had 0 events on this push. The DEF-200 count restarts at N-5 (the range touches `src/`, DL-834 (1) (g)); both legs and `measure/prf-n5-lead` are dispatched by others (DL-929 (6)) and are not read here.

| Observation | Where | Reading |
|-------------|-------|---------|
| **O-1 (closed)**: the Admin formula preview printed a bare dash | `formula-preview.tsx` and `src/lib/config/formula-preview.ts` | Fixed by Amendment 7 and tested (B1 to B3). The delta of N-quadruple-prime's O-1 is answered |
| **O-2** FLK-1178-01 has now recurred on a push at attempt 1 | section 3.4 | Coordinator's handling is recorded on the DL-312 list. QA suggests the cause is timing of the sticky bar's last frame, not product, but the cause is not shown (no artifact) |
| **O-3** DL-613's 197,000 B is still not a CI gate; the review page is 35 B inside it | `scripts/lib/js-budget.ts:12` | Unchanged from N-quadruple-prime's O-2 |
| **O-4** Dashes remain outside every ruling (QLT-N5-05): SCR-21's seed "Saved by" (`checkpoints-table.tsx:33`, left by decision in 17.11), the audit log's "no detail" cell (`audit-events.ts:50`), the design-system page's empty token value (`token-value.tsx:19`), and a dead export `displayStoredValue` (`row-outputs.ts`) | `docs/06-reviews/final-g8/delta-eeec4222-n5/quality.md` QLT-N5-05 | These are not defects of #1182. The hand-check sheet lists them as "do not report as new" |
| **O-5** Skips 178 to 184 | section 3.5 | by design |

## 8. Limits of this read

- Every "Pass" is the CI run of record or the source diff, not a QA run. No browser, build or test was run by QA.
- The saved push logs were read for `✓` and `✘` lines, the summary lines and the named cases. I did not read every line of the 7 jobs.
- The ACs of AQP-643 are in Jira and the ruling; I mapped the terms that sections 16 and 17 name (A1 to A8, B1 to B8, B1+, C14, 17.6, 17.10, 17.11), not a Jira AC list line by line.
- Line numbers outside the phone spec are those I read at `4e24740d`; `git diff 4e24740d e0110f91 --stat` shows only the phone spec (+71) and one comment line of `formula-preview.ts` changed after that, so they hold at `543cb520`.
- I did not re-read the PR run 50737573162's logs (DL-929's reading of it is used) or the measure branch, the Nightly and the Lighthouse readings.

## Issues for other roles

- **orchestrator:** (1) the sheet is now version 1.3 for N-5 (deploy `543cb520`, package 50742183291, known limit D1 removed because it is fixed, new look lines L-21 to L-26). (2) The test plan (`docs/07-qa/test-plan.md`) still has no rows for N-triple-prime, N-quadruple-prime or N-5; I did not edit it in this task. (3) The DEF-192 record, AQP-558 and #1011 still need the N-quadruple-prime PR-run sighting (DL-924 (6)). (4) Add FLK-1178-01's second sighting to #1179 if not already done.
- **master:** O-2 (FLK-1178-01 recurrence is on the coordinator's list; master's G8 reading of "pre-existing flake" should cite this log, job 156579730871) and O-4 (the release note's scope, per DL-926 C12).
- **ux-expert:** the "Quantity 0" mark inside a card is not measured on the build (n5-recheck section 5); the delivery lead's sheet says so plainly.
- **developer (hardening window):** the final-review fix for FLK-1178-01 (#1179).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/07-qa/delta-N5-543cb520-qa.md` (new), `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md` (version 1.3, for N-5). Nothing committed
- Jira / GitHub updates: none made (read only)
- Open questions: none for the product-owner
- Risks raised: none new (O-1 to O-5 are observations; FLK-1178-01 is a named pre-existing flake)
- Recommended next agent: master (read this delta; the FLK-1178-01 recurrence is already ruled by the coordinator in the DL-312 list), then orchestrator (the sheet's version 1.3 and the deployment of the hosted preview from `543cb520` by the delivery lead)
