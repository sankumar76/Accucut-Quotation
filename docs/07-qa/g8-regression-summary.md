# G8 Regression Summary: Accucut Quotation Portal, `master` e2483eb6 (final regression, CLAUDE.md section 9 item 3)

| Field | Value |
|-------|-------|
| Tester | qa-engineer |
| Build / commit | `master` **e2483eb6** (after #910, AQP-530). `origin/master` was still e2483eb6 when this report was closed (10:45 PC clock, Thu 3 Dec 2026) |
| Environment | GitHub-hosted runners (CI, Windows package, Nightly) read with `gh`. **No browser, build, test, Docker or database was run on the PC**; the only local work was reading files in the read-only `final-review` worktree and a small arithmetic script (contrast ratios). No heavy lock was taken |
| Date | 2026-12-03 |
| Test plan | `docs/07-qa/test-plan.md` 0.3.215 (sections 7, 7.1, 14.9; 0.3.213 at the run, 0.3.214 only corrects the rehearsal mail steps and DEF-166's expected result, 0.3.215 adds DEF-168, 0.3.216 records DL-536: DEF-150 closed, DEF-158 `:99`, W-915, DEF-165's readings on #912's Nightly, 0.3.217 records DL-537: DEF-168 Sev-2, DEF-169 split out, 0.3.218 records the `master` Nightly 47246088132: DEF-165 closed, G8-C-NFR9 met, 0.3.222 records DL-543: DEF-170 Sev-2 CONFIRMED, DEF-171 filed, 0.3.223 records DL-544: the delivery lead chose A for DEF-170, DEF-171 regraded by path) |
| **Recommendation** | **REJECT for now, in the sense of the QA rule (an open Sev-1 or Sev-2 exists).** Nothing in the automated regression is red on the product. The blocking list is (**DEF-165 is closed** on the `master` Nightly 47246088132, section 4.3): **DEF-131** (Sev-2, Row E verification), ~~DEF-168~~ (closed 4 Dec on push 47294944061, section 6.6), **DEF-170** (Sev-2 **CONFIRMED** by master on 4 Dec, DL-543 (A); Product, the same focus class on Unlock's stale path, found as QLT-02; **the delivery lead chose A on 4 Dec ("fix Unlock now"): fixed before G8 in PR #930, a draft with red-first tests only so far**, DL-544 (A), section 6.6), **DEF-171** (new 4 Dec, Sev-2 by the highest path, the same class on Cancel approval, Remove price, Mark as quoted and Approve; **two lists after DL-544 (10): list A, Cancel approval, Remove price and Mark as quoted when the estimate is marked Ignored while the box is open, is accepted in writing for G8 by the delivery lead's DL-543 (7) answer and fixed in the first update by Fri 11 Dec; list B, three Sev-2 paths outside those words (Approve after a lost answer; Mark as quoted after a lost answer when the estimate is unlocked or its approval cancelled elsewhere; Remove price when the estimate is calculated and approved again elsewhere), is outside the DL-543 (7) answer but ACCEPTED IN WRITING for G8 by the delivery lead's 4 Dec answer to DL-544 (6), "B: accept all three" (DL-545), so DEF-171 is an accepted known issue and no longer blocks QA's accept; both lists are fixed in the first update by Fri 11 Dec**, section 6.6), **DEF-087** and **DEF-163** (Sev-2, fix merged, rehearsal rows pending) and **DEF-152** (Sev-1, fix merged, real-iPhone step pending). Everything that is blocking can be closed by Sat 5 Dec; sections 8 and 11 give the list. The G8 recommendation stays master's |

## 1. Summary

The head is green on every required check. The master push run **47135508456** passed Stages 1 to 11b and all four E2E shards at three widths, with **0 failed and 0 flaky** in 2,677 E2E results (66 skipped, 19 / 19 / 8 / 20 per shard; QA did not re-explain them, the earlier readings call them width-specific); the Windows package run **47135508200** passed (Pester 639 of 639, the restore case R3 five times in five). The **Nightly I dispatched on the head (47136314214)** passed "Sweep, keyboard flows and browsers" (165 of 165, Chromium, Firefox and WebKit) and is red on exactly the three jobs that were already known: "Capacity and latency" and "Lighthouse reference run" (DEF-165, G8-C-CI aside) and "CI feedback time" (G8-C-CI). **Nothing new failed.**

New this run: two defects, **DEF-166** (Sev-3, documentation: G8-C-UX05 is not delivered) and **DEF-167** (Sev-3, Product: Enter on the last field of the Lead's input block does not reach Recalculate, DEF-131 check ED-6). One diagnosis: the DEF-165 capacity failure is read to a harness cause (section 4.1). One finding for others: the rehearsal's e-mail-off checks and the AQP-355 mail check must run in a set order (section 10, issue 2).

**Added later on 3 Dec (DL-535, master's ruling on PR #915, AQP-521):** one more defect, **DEF-168** (Jira AQP-534, GitHub #923; Sev-3 PROVISIONAL, Product, keyboard focus): after a good Send back, and after the 409 redraw, focus falls to the page, because the focus target exists only after an unlock; plus the edge in which an approved, unlocked, prepared-again and then sent-back estimate shows the old unlock notice (code read, not run). Whether it becomes a provisional Sev-2 (SC 2.4.3) waits on one browser reading, section 13. It is not marked for a fix before G8 unless that reading fires the trigger.

**Added later on 3 Dec (DL-537, master's grading of DEF-168 on the probe reading; records only, nothing run on the PC):** the section 13 reading was taken in CI (run 47154484839, PR #924, head `6554bbfe`, nine readings, section 13). **DEF-168 is now Sev-2 Major, P2 (Jira AQP-534 priority High, GitHub #923 label `sev-2`).** On the 409 redraw the first Tab lands on the skip link at 360, 768 and 1366 px and on each retry: WCAG 2.2 SC 2.4.3, Level A. On the good send-back the first Tab lands on `Ignore RFQ` inside `main`: Sev-3 confirmed. Master cannot waive a Sev-2: it is fixed before G8 unless the delivery lead accepts it in writing; master recommends the fix. **The delivery lead chose the fix: fix before G8, PR #926 (DL-538, on DL-537's terms; note (11): the unlocked notice stays fifth in the focus order)**. **The old-unlock-notice edge (Part B) is split into DEF-169** (Jira AQP-535, GitHub #925; Sev-3 provisional, Product; fixed after G8 with QLT-G-03; accepted by master in writing for G8). Probe PR #924 is closed unmerged (branch kept) and its source is kept in `docs/07-qa/def168-evidence/`. **One more open Sev-2 (five now).**

**Added later on 3 Dec (DL-536, master's rulings on #912, #801 and #921; records only, nothing run):** (1) **G8-C-DEF150-PROD is MET** (CI run 47147279653, PR #921, production build, six cases at 360 and 1366 px, all attempt 1) and **DEF-150 is CLOSED** (section 7). (2) **DEF-165 stays Sev-2 provisional** (type Test, product excluded for the 422): #912's Nightly run 47142050060 has both jobs green with figures (section 4.2), but the defect closes only on a green `master` Nightly after #912 squashes. (3) **New watch W-915** (`estimate-tree.spec.ts:915` [tablet]) and **DEF-158 gains `:99`** (section 3.4). No new Sev-1 or Sev-2.

**Added on 4 Dec (UTC; the evening of 3 Dec), the `master` Nightly 47246088132 (head `8b7edb73`, after #912; read from the job logs with `gh`, nothing run):** Capacity and latency and Lighthouse are both `success` with figures (section 4.3). **DEF-165 is CLOSED** and **G8-C-NFR9 is formally MET.** Open Sev-2 is now **four** (DEF-087, DEF-131, DEF-163, DEF-168) and Sev-1 one (DEF-152).

**Added on 4 Dec (DL-543, master's grading of DEF-170 and the route before G8; records only, nothing run, no browser):** **DEF-170 (Jira AQP-536, GitHub #928) is Sev-2 Major CONFIRMED, P2** (WCAG 2.2 SC 2.4.3, Level A), by code read plus DL-537's nine CI readings of the same expression and dialog sequence; no CI probe. Path 1 also starts from a Quoted estimate (the cancel takes QUOTED to DRAFT as well as APPROVED); the line is `estimate-review.tsx:234`, not 230. **DEF-171 (Jira AQP-537, GitHub #929) is new**: the same focus-loss gap on the other buttons when the estimate is ignored in another window while their box is open (one record, a grade per button): Cancel approval and Remove price **Sev-2**; Approve **Sev-2 pattern, narrower** (lost answer plus an ignore); Mark as quoted **Sev-3 provisional**. **Only the delivery lead can waive a Sev-2 (CLAUDE.md section 9 (3)); one question goes to them (DL-543 (7)):** **A** the Unlock fix before G8 (one line, +2 to +10 B of the 69 B left under 194,100 B, not measured; narrow review; red-first E2E at three widths; G8 still about Mon 7 Dec, up to Tue 8 Dec) or **B** accept it in writing and fix in the first update. DEF-171 is fixed in the first update after G8 (by the end of Fri 11 Dec, with #927, DEF-169 and QLT-G-03) and accepted in writing for G8 under either answer. Master recommends A. **Open Sev-2 is now five** (DEF-087, DEF-131, DEF-163, DEF-170, DEF-171) and Sev-1 one (DEF-152).

**Added on 4 Dec (DL-544, master's record of the delivery lead's answer and the regrade of DEF-171; records only, nothing run, no browser):** **The delivery lead answered A to DL-543 (7): fix Unlock before G8** (PR #930, a draft at `76e6e8d7` with red-first tests only so far). **Their written acceptance covers only Cancel approval, Remove price and Mark as quoted when the estimate is marked Ignored in another window while the box is open** (refused or lost answer); these are fixed in the first update by Fri 11 Dec. **DEF-171 is regraded by path (DL-544 (10)):** Mark as quoted, lost answer plus an ignore, **Sev-2, covered** (raised from "pattern, narrower"; the refused path stays Sev-3 provisional); **Approve, lost answer plus an ignore, send-back or edit, Sev-2 CONFIRMED, NOT covered**; Approve "Show the new figures" after an ignore **Sev-3 provisional** (first update, no question); **Mark as quoted, lost answer plus unlock or approval cancelled elsewhere, Sev-2, NOT covered**; **Remove price, while the estimate is calculated and approved again elsewhere, Sev-2, NOT covered.** The three uncovered Sev-2 paths are **pending the delivery lead's answer to DL-544 (6)** (master recommends B: accept for G8 and fix in the first update). The open Sev-2 count stays five records (DEF-170 is now being fixed, DEF-171 has two lists).

**Added on 4 Dec (UTC), the `master` push 47269672801 (`53469005`, #922's squash; DL-539 (6) V; read from the job logs with `gh`, nothing run):** green on attempt 1; E2E 676 + 676 + 687 + 674 = **2,713 passed, 0 flaky, 0 failed**. The four new cases (ED-6, ED-4 Draft, ED-4 Prepared, ED-9) each **passed on attempt 1 at 360, 768 and 1366 px**. **DEF-167 is Verified and closed** (Jira AQP-533 Done, GitHub #917 closed by the squash). **DEF-131 Row E: ED-4, ED-6 and ED-9 verified; #918 items 1 and 2 met; ED-32 by hand (A9) is all that is left of Row E.** DEF-131 stays open, Sev-2. Section 6.5. No change to the open Sev-1 and Sev-2 counts.

Items that need a person or a machine QA does not have are listed as **"pending, delivery lead / rehearsal"** with step-by-step checklists in Appendix A. Nothing was waived and no waiver is proposed except as marked in section 8.

## 2. Runs of record

| Run | What | Head | Result |
|-----|------|------|--------|
| CI push **47135508456** | Stages 1 to 11b, Stage 12 shards 1 to 4, fan-in "Stages 1 to 11" | e2483eb6 | **success**, `run_attempt` 1, no re-run |
| Windows package **47135508200** | Stage 13 | e2483eb6 | **success** |
| Nightly **47136314214** | `workflow_dispatch` on `master` by QA (no scheduled Nightly had run on this head; the 2 Dec run was on 371cf89e) | e2483eb6 | **failure**: Sweep success; Capacity and latency failure (DEF-165); Lighthouse failure (DEF-165); CI feedback time failure (G8-C-CI); Warm cache success |
| Nightly 46987713808 (2 Dec, scheduled) and 46702545544 (1 Dec) | earlier reading of the same jobs | 371cf89e, e4d7e6dd | same three reds, Sweep success |
| Nightly PR run 47137303223 (#912, head b697d14e) | the DEF-165 fix attempt | b697d14e | Lighthouse **success**; Capacity failure (new log lines name the rows); CI time failure; Sweep success |
| Last green Capacity and Lighthouse | Nightly 46394393193 | 037f82b2 (30 Nov) | success |

No red job was re-run. No other job was needed that did not run on e2483eb6.

## 3. Automated results

### 3.1 CI push 47135508456 (e2483eb6)

| Stage | Result | Reading |
|-------|--------|---------|
| Secret scan (Gitleaks, with its negative control), data-file check, lint, type-check | pass | `Secret-scan control passed`, `Data-file check passed` |
| Unit tests with coverage of pure code (stage 6) | pass | 579 files, 12,679 tests |
| Audit (high and above, runtime), licences, build, production-route check | pass | |
| Migrations on an empty database, drift, configuration version 1 | pass | 31 migrations applied |
| Integration, security and acceptance (stage 11) | pass | **758 files, 18,583 tests**, 0 failed, 0 five-second cuts, 0 diagnostic lines. Includes the canary scan, role matrix, manifest completeness, metadata coverage, the export layout and workbook tests, `estimate-review-architecture`, and `prisma-deploy-transaction.test.ts` (DEF-163). The 13 e-mail-off suites named in DL-378 (1) all passed (G8-C-MAILOFF (d) met) |
| JS budget (stage 11b) | pass | 24 rows within the 200,000 B limit. `/` is read as a redirect to `/queue` (new in #910). `/estimates/[code]` **193,941 B** (the 194,000 B ceiling of DL-468 leaves 59 B), `/queue` 194,251 B, `/masters/materials` 192,386 B, the rest 14,000 B or more of headroom |
| Stage 12 E2E, 4 shards at mobile, tablet and desktop with axe | pass | shard 1: 667 passed, 19 skipped, 29.3 min; shard 2: 667 / 19 / 19.5 min; shard 3: 678 / 8 / 18.5 min; shard 4: 665 / 20 / 27.1 min. **Total 2,677 passed, 66 skipped, 0 failed, 0 flaky.** Per width: mobile 837, tablet 840, desktop 984, setup 16 |
| Fan-in "Stages 1 to 11" | pass | |

Observations from the shard logs (no defect; for PG-CI-1 and G8-C-CI-JOB-40):
- **Shard 1 ran 30 min 24 s of its 40-minute job limit** (`ci.yml` line 346) and shard 4 ran 28 min 11 s; shards 2 and 3 ran about 20 min. Under the old 30-minute limit shard 1 would have been cancelled. The limit of 40 is doing its job; the post-G8 split by measured duration is the fix (DL-504).
- 31 attempt-1 passes took 25 s or more, 10 of them 30 s or more (largest: `estimate-tree.spec.ts:748` [mobile] 42.9 s, `estimate-picture.spec.ts:115` [desktop] 39.4 s, `download-marker.spec.ts:82` [mobile] 38.3 s, `estimate-save.spec.ts:304` [desktop] 35.9 s). All passed on attempt 1 under their own budgets.
- No `[AQP-341 stored-values diagnostic]` or `[AQP-343 renumber diagnostic]` line in any job. The `[AQP-488 ...]` and `[AQP-387 timing]` lines are the intended evidence lines.

Watch list (test plan 7.1 F) read on this run, attempt 1, three widths, longest case in brackets: DEF-053 `users.spec` 34 cases, longest 23.2 s (closed 27 Nov, DL-444); DEF-080 `process-propagation` 6 (21.6 s); DEF-084 `cancel-approval` 27 (20.2 s); DEF-085 form-choice and form-sections 72 (22.5 s); DEF-088 `estimate-tree-width` cases from `:497` desktop 3 (15.8 s); DEF-140 `approve-override` 33 (18.1 s); DEF-144 `approve.spec` 18 (24.5 s); DEF-157 `estimate-picture:439` 3 (9.8 s); DEF-160 `estimate-cleared` 24 (23.3 s); DEF-148 `part-form-revision-conflict` 6 (28.0 s [mobile], 26.9 s [desktop], the nearest to its budget; it passes); DEF-155 and DEF-156 `leave-guard-history` c3b and u5 groups 39 (18.4 s); the review pages `estimate-review.spec` 37 and `estimate-review-tree.spec` 30 (26.3 s). **RISK-031's reopen triggers: none fired on this push.**

### 3.2 Windows package 47135508200

Pester **639 passed, 0 failed, 0 skipped**. The restore case R3 "one migration BEHIND" ran five times, all green (15.38, 14.94, 14.44, 14.25, 16.39 s); no `permission denied to terminate process` line. The package for the rehearsal (P1): `accucut-0.1.0-e2483eb-win-x64.zip`, 98.6 MB, **SHA-256 d7b8795139975bb857f8bc98e5cd713ccd3d5c7ab51649d1979e00617175f3b2**, from this run's artifacts.

### 3.3 Nightly 47136314214 (the head)

| Job | Result | Reading |
|-----|--------|---------|
| Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019) | **success** | 165 passed: Chromium 144 (360, 768, 1366 and sizes), **Firefox 10, WebKit 10** (360 and 1366), setup 1; 0 failed, 0 flaky. By spec: screens 90, browsers 30, sizes 20, no-access 14, keyboard-flows 10 (five flows at 360 and 1366) |
| Capacity and latency (NFR-010, NFR-011) | **failure** | `load run failed: pressing Calculate answered HTTP 422 (CALCULATE_BLOCKED), expected 200`. No figure. DEF-165 |
| Lighthouse reference run (NFR-009) | **failure** | `ERRORED_DOCUMENT_REQUEST`, status 404 on `/estimates/Q-2099-0002/costs/1`. No table. DEF-165 (fixed on #912's own run) |
| CI feedback time | failure | p95 31 min 35 s (target 10), median 28 min 21 s (warning 6), over 10 runs. **G8-C-CI** (DL-286): the delivery lead accepts the miss in writing at sign-off. RISK-023 |
| Warm the Playwright cache | success | |

### 3.4 Known reds, as read

| Item | Standing rule | This run |
|------|---------------|----------|
| DEF-165 (Nightly Capacity and Lighthouse) | **CLOSED 4 Dec UTC** (was Sev-2 provisional, type Test) | red on this run (e2483eb6); green on the `master` Nightly 47246088132 at `8b7edb73` after #912 (section 4.3) |
| G8-C-CI (Nightly "CI feedback time") | accepted by the delivery lead at sign-off | red as expected |
| DEF-053 (G8-C-DEF053) | closed 27 Nov, DL-444 | `users.spec` 34 of 34 on attempt 1; no occurrence |
| DEF-158 (`estimate-warning` tablet, shard 2) | Sev-3 Test (load); escalation needs a draw of 1.10 or less | **`:99` joins the case list (3 Dec, DL-536).** Not on this run. #801's run 47138888363 (draw 1.58): `:99`, `:117`, `:145` failed both attempts, `:181` flaky; Sev-3 stays |
| **W-915** (`estimate-tree.spec.ts:915` [tablet]) | watch, every run until G8, this regression's frozen head included; a further failure = a DEF the same day; at a draw of 1.10 or less, on a `master` push or in the final regression = a provisional Sev-2, never re-run | Not on this run (e2483eb6 push 47135508456: no failure). One occurrence: #801's run 47138888363, both attempts, 17.7 s and 19.1 s, a 15 s `expect` miss for the Delete confirmation (normal about 4 s) |
| DEF-162 (watch) | provisional Sev-3 | no occurrence in the review specs on this push (the `estimate-review.spec:93` family passed at three widths, attempt 1) |

## 4. Results by area and acceptance criterion

| Area / AC | Evidence | Result |
|-----------|----------|--------|
| **DEF-164 AC-A** redirect by role, one shared constant | `src/app/(portal)/page.tsx` reads `HOME_PATH` (`/queue`); `tests/unit/home-redirect.test.ts`; `role-matrix.test.ts`; `home-redirect.spec.ts` Engineer, Lead, Admin at mobile, tablet, desktop: 9 of 9 passed attempt 1 (2.5 to 3.1 s) | **Pass** |
| **AC-B** protected, check first | `authorizePage('/')` is the first statement; unit test of call order; signed-out, must-change and forbidden never redirect | **Pass** |
| **AC-C** no placeholder text | `grep` of `src/` and `docs/03-ux` for "being built one screen at a time": 0 hits; the only hit in `tests/` is the E2E case that asserts its absence | **Pass** |
| **AC-D** no link loops | the E2E case records the page loads (`/` then `/queue`); PR table of every link to `/`; `/queue` redirects only to sign-in or account | **Pass** (by test and by reading) |
| **AC-E** manifest and metadata | row `/` kept (`status implemented`, `stage R1`, no `nav`); `manifest-completeness`, `role-matrix`, `metadata-coverage` passed | **Pass** |
| **AC-F** design-system page unchanged | `/design-system` row, its nav item and `hiddenInProduction` untouched; the spec is untouched (only the support helper constant `HOME` became `LANDING`) | **Pass** |
| **AC-G** tests updated, not deleted | the diff lists sign-in, session-ended, shell (2), scaffold-smoke, navigation, sweep row, js-budget and lighthouserc tests changed to the new behaviour | **Pass** (reading; not every case title was re-read) |
| **AC-H** new tests | unit per role, role-matrix per role, E2E per role at 3 widths | **Pass** |
| **AC-I** focus and no flash | server-side `redirect()`; shell QLT-02 now clicks "Task queue" and expects its `h1` focused; axe cases green | **Pass** (by test; no hand check on a device, A6 asks the delivery lead for two minutes) |
| **AC-J** nothing else changed | 29 files, all named in the PR; two consequences accepted in the PR: the JS budget reads `/` as a redirect, and the Nightly's reported page moves from `/` to `/about` | **Pass**. **Side effect worth knowing:** the Nightly Lighthouse "shell baseline" is now `/about` (AC-9 baseline changes); the first green Nightly with #912 is its first reading |
| **DEF-152 (and DEF-149)** leave guard | `leave-guard-history.spec.ts`: 51 cases at each of the three widths, all attempt 1 (longest 24.7 s); c1, c2, c3a, c3b groups 6 per width pass | **Fix verified in CI at three widths; real-iPhone step pending (G8-C-DEF152-IOS)** |
| **DEF-148** revision follows held values | `part-form-revision-conflict.spec.ts` 6 of 6 and the unit cases | **Pass** (regression guard) |
| **AQP-426 / FR-112** tree width | `estimate-tree-width.spec.ts`: 11 desktop cases, 1 each at tablet and mobile (the rest skip by width); axe at 240 and 400 px, the 44 px finger hit area, the Tree width button and its three choices, storage rules, the DEF-085 "form first" cases; all attempt 1 | **Pass in CI; touch-drag by a real finger pending** (A3) |
| **DEF-131 Row V** (view) | `RO-1` to `RO-18` named in E2E except RO-7 and RO-13 (read by title, section 6.4); DEF-139 (the View inputs link) is Done in Jira | **Pass in CI**; RO-7, RO-8 with a seeded picture and RO-14 with a screen reader stay QA's by-hand items |
| **DEF-131 Row E** (edit) | 26 ED checks named in E2E and unit tests passed; ED-13, 14, 16 and 29 by title in `input-audit.test.ts`; ED-5, 10 and 11 mapped; ED-9 mapped with one labelled gap; ED-4 mapped by shared component only; **ED-6 fails by code (DEF-167)**; ED-32 by hand (section 6.4). **4 Dec: ED-4, ED-6 and ED-9 now verified on push 47269672801 (section 6.5); DEF-167 closed; ED-32 by hand is the one left** | **Partly verified. Open (Sev-2)** |
| **DEF-163** half-applied migration | `prisma-deploy-transaction.test.ts` (2 tests) passed; README section "If an update stopped during the migrations (P3009)" is on `master`; architecture 0.72 records the header errata (the 31 applied files are not edited); deploy lock | **CI half verified. Rehearsal rows P3a, P4b, P4c pending** |
| **DEF-087** restore swap | Stage 13: R3 five of five; Pester 639 of 639 | **CI half verified (fifth push in a row). Rehearsal restore (P6, P13) pending** |
| **G8-C-ADMFB** (full-administrator path) | `git ls-tree` of the head: no `jea` folder, no AC-8 kit, no `Jea.Tests.ps1`; `AccucutAdminRunAs` appears only as the absence guard (`assert-install.ps1`) and one README troubleshooting row; no `-AdminAccount` anywhere in `deploy/windows`; the README restore and clear chapters say "Run as administrator" and name no shortcut; Stage 13 green | **Pass** (reading plus Stage 13) |
| **NFR-002** Engineer sees no cost | canary scan, role matrix, identical-keys, `estimate-review-architecture` in Stage 11; the Sweep's no-access spec 14 of 14; Stage 11b | **Pass** |
| **NFR-016, NFR-018, NFR-019** | Sweep 165 of 165 including keyboard flows and Firefox and WebKit | **Pass** (no real phone: the one real-device check is A7) |
| **Export, Excel styling (DL-529)** | `build-workbook` unit tests (8 files), `layout.test.ts`, E2E review-download and export 81 cases at 3 widths, Sweep export journey; `/estimates/[code]/export` budget 170,096 B | **Pass in CI. Excel desktop re-check pending** (A5) |
| **NFR-009 Lighthouse, NFR-010, NFR-011** | no Nightly reading at e2483eb6 | **Not measured at e2483eb6 (DEF-165); measured and passing on the `master` Nightly 47246088132 at `8b7edb73` (section 4.3)** |
| **G8-C-MAILOFF (d)** | the 13 e-mail-off suites | **Pass** |

### 4.1 DEF-165: cause read

Both red jobs are the same as on 1 and 2 Dec. #912's own Nightly run shows the Lighthouse job **green** and the capacity job still red, now printing `72 nodes blocked; by kind: SUB_ASSEMBLY 44, MAIN_ASSEMBLY 28; by field: five fields x72`. Reading the code (nothing run): since CR-02 an assembly keeps eight fields, and Calculate still needs the required ones among them (`calculate-check.ts`, scope from `assembly-fields.ts`); the load seeder writes values only to `writableParts`, which skips **every** assembly (`!isAssemblyKind`). The 72 assemblies keep empty required fields and Calculate answers 422. That is a harness fault (type Test) and the product's check works as designed; the product exclusion stays "reasoned, not proved" until the job is green. Comment posted on AQP-531 and GitHub #911; the DEF-165 file has an update section.

### 4.2 DEF-165: readings on #912's Nightly (DL-536; a PR-head run, not the `master` reading)

Run **47142050060** (PR #912, head `bf44b6d7` on `e2483eb6`, attempt 1; its `src` is the frozen head's): "Capacity and latency" and "Lighthouse reference run" both `success`. Figures are the orchestrator's brief and DL-536's (master read the logs); QA read no log in this step. p95 ms, limit 500:

| Reading | 25 users | 25 users, export running |
|---|---|---|
| Queue | 28 | 217 |
| Parts tree | 83 | 437 (87 % of the line) |
| Part form | 24 | 69 |
| Cost details | 60 | 251 |
| Part save | 42 | not reported |
| Customers list / one customer (NFR-011) | 95 / 155 | n/a |

Export p50 2,587 and p95 2,897 over 11 runs (reported only). Lighthouse `costs/1.1.1` LCP / TBT: Wi-Fi 384 / 86, Slow 4G 1,182 / 137. **DEF-165 was not closed by this (it closed on the `master` Nightly, section 4.3)**: AC-A asks for a green `master` Nightly and AC-E for QA's record of it; the orchestrator dispatches the Nightly after #912 squashes and sends QA the run ID. Margin note: the tree during an export (437 ms) is 87 % of its line; a judged line over its limit on the `master` Nightly is a new defect (DL-276 (4)).

### 4.3 DEF-165 closed: the `master` Nightly 47246088132 (`8b7edb73`; read from the job logs with `gh`)

`workflow_dispatch` on `master` 8b7edb73 (`e2483eb6` plus #915 and #912; no file under `src/`, `prisma/`, `deploy/` or the packages), created 2026-12-04T01:44:59Z. Capacity and latency `success`, Lighthouse reference run `success`, Sweep `success`, Warm cache `success`, CI feedback time `failure` (G8-C-CI, accepted). Runner Intel Xeon 6975P-C x 4, 15.3 GB (the PR-head run of 4.2 ran on an AMD EPYC 7763, so the two sets are not paired). p95 ms, limit 500, errors 0:

| Reading | 25 users | 25 users, export running |
|---|---|---|
| Queue | 9 | 131 |
| Parts tree | 41 | 226 |
| Part form | 7 | 23 |
| Cost details | 35 | 167 |
| Part save | 13 | n/a |
| Customers list / one customer (NFR-011) | 59 / 114 | n/a |

Export (reported): 17 builds of 500 parts in 34 s, p50 1,640, p95 1,769 ms. Lighthouse Wi-Fi median LCP / TBT ms: `/queue` 314 / 3, `/assign` 294 / 0, customers 290 / 69, `Q-2099-0001` 193 / 48, `costs/1.1.1` 374 / 79, `/about` 192 / 0 (Slow 4G, report only: 959 / 1, 954 / 0, 1,100 / 78, 632 / 37, 1,164 / 72, 631 / 0); benchmarkIndex 2,901 (11.8 % from B0, comparable). **DEF-165 AC-A to AC-E met; DEF-165 CLOSED. G8-C-NFR9 formally MET.**

## 5. The final-regression list (docs/project-state.md, records-u)

| # | Item | Result | State |
|---|------|--------|-------|
| 1 | Parts-tree hand reading, three widths, legends at 100 % and 200 % | the CI cases for the tree (`estimate-tree`, `estimate-review-tree`, axe at three widths, tree-width) all pass; a real look was **not** done (no browser on the PC by rule) | **Pending, delivery lead / rehearsal** (A1) |
| 2 | Tint and tile contrast | **Pass by arithmetic** from the tokens, section 6.2 (every symbol on its tile at least 5.67 to 1, status symbols at least 4.39 to 1). An eye check is A2 | **Pass (calculated); eye check pending** |
| 3 | AQP-426 touch-drag on the workshop tablet | CI pass (above); the finger is the point | **Pending, delivery lead** (A3) |
| 4 | AQP-428 AC-13 rehearsal incl. one non-elevated window | cannot run in CI; test plan 14.9 row P8; Stage 13 green | **Pending, rehearsal Fri 4 Dec** (A4) |
| 5 | CR-01 UX mock-up update (G8-C-UX05) | ~~Not delivered~~ **Delivered by docs PR #919 (`dc385045`, ux-spec 0.39) and verified 4 Dec: every DEF-166 search holds on merged `master`** (section 6.3, DEF-166 file) | **Closed (met, 4 Dec)** |
| 6 | DEF-131 Row E | section 6.4: 33 of 36 checks mapped, ED-6 fails (DEF-167), two data-path checks mapped but not proved (#918), by-hand set open. **4 Dec, section 6.5: 35 of 36 mapped to a passing case (ED-4, ED-6, ED-9 verified), DEF-167 closed; ED-32 by hand open** | **Open (Sev-2)** |
| 7 | Excel desktop re-check (DL-529 C5) | Excel is installed on this PC, but a real download needs the running portal (heavy, and no browser by rule); the delivery lead passed it on 2 Dec | **Pending, rehearsal P4a** (A5) |
| 8 | DEF-164 AC-A to AC-J | section 4 | **Pass** (A6 is a two-minute look) |
| 9 | Rehearsal rows P3a, P4b, P4c | cannot run in CI | **Pending, rehearsal** (A8) |
| 10 | AQP-355 mail check (DL-522) | cannot run without the real mailbox and the Admin's password | **Pending, rehearsal** (A8) |
| 11 | Every G8-C condition that names QA | section 7 | see there |

## 6. Details

### 6.1 Parts-tree and legend states
The ux-expert's ruling of 24 Nov (DEF-081) was built in #707 (25 Nov) and the tree's CI cases have passed on every push since; the hand reading was never done. The checklist (A1) asks the delivery lead for three widths and the legends at 100 % and 200 %. QA can do it instead in a production-build session on the PC with its own lock and a throwaway database if the delivery lead prefers, which takes about an hour and is the only reason to break the rule of "browsers in CI".

### 6.2 Tint and tile contrast (calculated from `globals.css` tokens, WCAG relative luminance)

| Pair | Ratio | Rule |
|------|-------|------|
| Main Assembly: `primary-ink` #b52424 on `primary-soft` #fdecec | 5.67 | 3 : 1 |
| Sub-Assembly: `accent-ink` #8a3f05 on `accent-soft` #fff4e5 | 6.92 | 3 : 1 |
| Part: `ink-2` #4a4d57 on `surface-2` #eeeef0 | 7.28 | 3 : 1 |
| Fastener: `info-ink` #333945 on `info-soft` #eceef2 | 9.98 | 3 : 1 |
| Status icons on white: complete (`success`) 5.08, some (`ink-2`) 8.43, none (`ink-3`) 6.17, missing (`danger`) 6.54; on the open row (`surface-2`): complete 4.39, none 5.33 | all above 4.39 | 3 : 1 |
| Tile fill against the white card: 1.09 to 1.16; Part and Fastener fills against each other: 1.00 | below 3 : 1 | **not required**: the tile is decoration, the symbol (shape) tells the kind, as the build's comment and DEF-081 ruling 3 say; the tooltip and the legend say the rest. Noted, not a defect |

### 6.3 G8-C-UX05
**4 Dec update: MET.** Docs PR #919 merged as `dc385045` (ux-spec 0.39); the same searches repeated on `origin/master` all hold with the PR branch's counts (DEF-166 file, "Re-check on the merged `master`"); DEF-166 closed, Jira AQP-532 Done, GitHub #914 closed by the merge. The text below is the 3 Dec reading, kept as the record. Searches of `ux-spec.md` 0.38 (records-u), of `SCR-05.html` and `SCR-02.html`, of the generator files, of `master`, and of the CR-01 UX session's uncommitted working copy in the main checkout: **0 hits** for "All inputs entered", "Row kinds", "Tree width", "320 px by default", "never appears on hover", "revised 24 Nov" and "Reset links are not sent by e-mail yet." The spec still says the toolbar "floats over the end of the row" (line 201) and the tree is "288 px" (line 705), and the mock-up still has the legend words "Complete / In progress / Not started / Missing data". The condition is due by the freeze (today). Filed as **DEF-166 / AQP-532 / #914**, Sev-3, type Requirement (documentation), owner ux-expert. If it merges before G8, QA repeats the searches and closes it. **Correction (3 Dec, later):** "never appears on hover" is dropped from the search list, because the toolbar does show on hover with a mouse (DL-409 (C); the 24 Nov ruling's "never on hover" is superseded). QA re-ran the searches on the PR branch `docs/AQP-532-scr05-mockup` at `a55c81a9`: every expected string is present and every old string is gone (table in the defect file). Open for the delivery lead: SCR-02's mock-up heading "Reset your password" against the build's "Forgot your password?".

### 6.4 DEF-131 Row E (edit): where the verification stands
- **Named and passing on this run (CI, attempt 1 at three widths where the case runs at all three):** ED-1, 2, 3, 7, 8, 12, 14, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 33, 34, 35, 36, 37 (26 checks). `estimate-review-tree.spec.ts` ran 10 cases per width and `estimate-review.spec.ts` 12 or 13.
- **By title, in integration tests that carry "ED-14":** ED-14 (one audit entry per Lead or Admin save), **ED-16** (picture add, replace, remove: one entry each, no bytes, no file name), **ED-29** (add, move, delete: one entry, a subtree delete one entry, 100-row cap), **ED-13** (an Engineer's own save, add and delete write none; Approved and Quoted refuse). Read as proofs by title only; QA has not read their bodies.
- **The seven checks that no test names by ID, now read against the code and the tests (QA, 3 Dec, reading only; the cases named passed attempt 1 at three widths on this run):**

| Check | Reading | Map |
|-------|---------|-----|
| **ED-4** 30 s autosave on the Lead's island | Code: `review-form.tsx:95` mounts the same `Autosave` as the Engineer's form, with the review's `SaveGate`. Tests: the tick is proved only for the Engineer (`estimate-autosave.spec.ts` AC-1 to AC-5, passed: 28.3 s desktop, 32.5 s mobile; unit `estimate-autosave*.test.ts`). **No case drives it on the Lead's page** | **Gap (test only)**: follow-up #918 item 1. Mapped by shared component, not proved. Data path: the tick must not save a refused value, which the Engineer's cases do show. **4 Dec: VERIFIED** (`estimate-review-row-return.spec.ts:491` Draft and `:495` Prepared, attempt 1 at three widths, push 47269672801; section 6.5) |
| **ED-5** validation words | `estimate-review.spec.ts:389` types "-5" on the Lead's page: the words "Enter 0 or more, with up to 2 decimals.", `aria-invalid`, the text kept, axe clean (passed at three widths). The other rules (1.234, abc, 100 characters, the hidden-character message) live in the shared `part-fields` and are proved on the Engineer's page by `estimate-form.spec.ts:341` (AC-4, passed) | **Mapped** (shared component; one rule on the Lead's page) |
| **ED-6** Enter order, the last field to Recalculate | The Enter-to-next-field half is the shared `moveOnEnter` (Engineer's `estimate-form.spec.ts` AC-6, passed). **The last-field half fails by code: `focusCalculate()` looks for `#calculate-button`, the review's button is `#review-calculate`** | **DEF-167 (Sev-3, Product), AQP-533, #917**. **4 Dec: FIXED by #922 and VERIFIED** (`estimate-review.spec.ts:389` ED-6, attempt 1 at three widths, push 47269672801); DEF-167 closed |
| **ED-9** a conflict with the Engineer's save; choosing another row commits a typed value; an invalid value asks "Leave without saving?" | The conflict half is ED-8 (named, passed). The commit half: `estimate-review-row-return.spec.ts:44` and the DEF-149 cases (a row link with a typed value, passed). The "asks" half: `leave-guard-history.spec.ts` u4f (a failed save, then another row's link: the dialog asks), passed. **No case types a refused value ("-5") and then presses a row link** | **Mapped, with one labelled gap** (the refused-value variant): #918 item 2. A data path, so QA does not call it verified until that case is green. **4 Dec: VERIFIED** (`estimate-review-row-return.spec.ts:407` ED-9, a "-5" left in a number box, another row pressed: "Leave without saving?", nothing sent; attempt 1 at three widths, push 47269672801; section 6.5) |
| **ED-10** Description renames the row after the refresh | `leave-guard-history.spec.ts` u6d ("a row renamed: the page reads itself again, so the figures are cleared and the new name shows") and u6b (the rename's refresh held in flight), on a Prepared estimate for u6d; passed at three widths | **Mapped** |
| **ED-11** a Lead's edit leaves a Prepared estimate Prepared; Approve enabled after Recalculate; an approved price and earlier audit untouched | `input-audit.test.ts` "an Admin on a Prepared estimate: one entry as ADMIN, the status stays Prepared" (and the Lead's Draft case); `estimate-review.spec.ts:169` asserts `PREPARED` with one calculation after the Lead's tree changes; `approve.spec.ts` Recalculate keeps Prepared and Approve follows; `input-audit.test.ts:160-175`: an Approved or Quoted estimate refuses the save, no write, no entry | **Mapped** |
| **ED-32** toolbar visibility by pointer | The Lead's tree reuses the Engineer's row toolbar; the visibility rule is proved for the Engineer (`estimate-tree.spec.ts` TS cases, passed). **No case on SCR-06**, and the rule is pointer behaviour | **By hand (Appendix A9)**, and #918 item 3 |

ED-15 falls away (architect A-2).
- **Known gap from #811's PR (C of the 30 Nov plan):** no case moves a row as a Lead on a Prepared estimate and then asserts the cleared figures (SPEC 14.35); `estimate-review.spec` AC-1 asserts the clearing for an add and a delete.
- **ED-1, the code name on an Approved or Quoted estimate (the architect's note, relayed 3 Dec).** The ruling says 409 `ESTIMATE_APPROVED_IS_LOCKED`; the input writes answer **409 `ESTIMATE_NOT_EDITABLE`** ("This estimate can no longer be changed.", `estimate-service.ts:159-160` and `:184`, shared by every input write since STORY-05.01 assumption A-2). The integration tests (`input-audit.test.ts:160-175`) assert only the 409 and "no write, no entry, revision unchanged". **QA's judgement: a wording difference, not a defect, and the ruling's name is not binding.** Reasons: (1) behaviour is as ED-1 and the fit criterion need (refused, nothing changed, 409, no audit entry); (2) the name is older than DEF-131 and six existing integration files assert it (`approve`, `guard`, `image`, `quoted-ignored`, `reorder`, `tree`); (3) the client treats both codes the same (`use-part-form.ts:36-37`, `LOCKED_CODES`), so the block turns read-only and the typed text stays (ED-12, passed); (4) neither code is named in the architecture or the ux-spec. `ESTIMATE_APPROVED_IS_LOCKED` is what the Recalculate and Send-back routes answer, and an API consumer reading both would see two names for one state. **Sev-4 observation, for master (no DEF opened):** the words do not say "Unlock first" for an Approved estimate, which the ruling's wording suggested; if master wants the ruling's name or words, it is a small change to `assertEditable` plus the six test files. QA would then re-verify ED-1 and ED-12.
- **By hand** (QA's step D of 30 Nov): ED-32, ED-33, ED-34, ED-35 (keyboard-only add, move, delete with a screen reader) and ED-37 with the menu, the dialog and a conflict notice open. Not done.
- **QA position (updated 3 Dec, after reading the seven):** **33 of 36 checks are mapped to a passing case** (the 29 above plus ED-5, ED-10, ED-11 and ED-9 with a labelled gap). **One fails by code (ED-6, DEF-167, Sev-3).** **Two are mapped but not proved** (ED-4 on the Lead's island; ED-9's refused-value variant: both data paths, test follow-up #918, strict: not "verified" until a case is green). ED-32 and the by-hand set (ED-32 to ED-35, ED-37) remain by hand (A1, A9). The Bug stays **open, Sev-2**, and now closes on: #918 items 1 and 2 green on a `master` push, DEF-167 fixed (or Sev-3 listed with master's acceptance), and the by-hand steps passed. **Waiver candidate, only with the delivery lead's word:** the by-hand half (ED-32 to ED-35, ED-37), because Row E has been in use on the demo since 30 Nov and the CI cases for axe and widths pass; QA does not recommend waiving ED-4 or ED-9 (data paths): the test cases are small.

### 6.5 The scoped re-read after #922 (DL-539 (4)(a), (6) V; 4 Dec 2026 UTC; read from the job logs with `gh`, ANSI stripped; nothing run by QA, no local browser)
**Run read:** `master` push **47269672801**, head `53469005` (#922's squash; AQP-533), `push`, **run attempt 1**, created 04:52:04Z, `success` at 05:17:48Z; jobs Stages 1 to 11b, Stage 12 shards 1 to 4 and the fan-in `Stages 1 to 11` all `success`. It is the first push after the squash, and the first green. No re-run.

| Case | [desktop] | [tablet] | [mobile] |
|------|-----------|----------|----------|
| ED-6 `estimate-review.spec.ts:389` | pass, attempt 1 (184 ms) | pass, attempt 1 (157 ms) | pass, attempt 1 (236 ms) |
| ED-4 Draft `estimate-review-row-return.spec.ts:491` | pass, attempt 1 (8.3 s) | pass, attempt 1 (8.1 s) | pass, attempt 1 (7.9 s) |
| ED-4 Prepared `estimate-review-row-return.spec.ts:495` | pass, attempt 1 (11.3 s) | pass, attempt 1 (12.1 s) | pass, attempt 1 (14.3 s) |
| ED-9 `estimate-review-row-return.spec.ts:407` | pass, attempt 1 (11.6 s) | pass, attempt 1 (10.8 s) | pass, attempt 1 (12.7 s) |

All 12 results are `✓` with no `(retry #n)` suffix; the whole run has 0 lines of `retry #`, 0 `✘` and no `flaky` heading. **V (DL-539 (6)) holds: a flaky pass would not have counted, and there is none.** ED-6 reads 157 to 236 ms because it is a sub-case of a serial block that shares its page (the block's set-up carries the time); its assertions are real (focus on `#review-calculate`, `aria-busy` not true, 0 POSTs to `/recalculate`, the address unchanged).

**Totals against the PR's rule (U3, U4) and the base.** E2E passed 676 + 676 + 687 + 674 = **2,713** (shards 1 to 4; 19, 19, 8 and 20 skipped, the same as the base `c4d01dd6` run 47250580406). A name-by-name comparison of the passing cases (project and title, retries and set-up numbering ignored) against that base run finds the 12 new results and nothing else added, and no base case missing: the three base flakies (`approve.spec.ts:312` [desktop], `estimate-picture.spec.ts:115` [desktop], `leave-guard-history.spec.ts:231` [mobile]) pass on attempt 1 here (29.5 s, 23.2 s, 15.4 s). Vitest **12,745** (584 files) and **18,649** (763 files) against the `c06a4496` push run 47259364440's 12,737 and 18,641: +8 each, as #922 added. Stage 11b `/estimates/[code]` **193,940 B** gzip (ceiling 194,000 B, DL-467). 0 lines of `Request context disposed`, `error was not a part of any test` or `unrouteAll`; 24 server-stream `Error: aborted` or `ECONNRESET` lines across the four shards (the known noise, no case failed).

**The rows DL-539 (4)(a) names, read on the same run (attempt 1, passed):**
- **Row E, the Lead's input block:** `estimate-review.spec.ts` 40 passed and 2 skipped (`:564` at tablet and mobile, as on the base); `estimate-review-row-return.spec.ts` 63 passed, 0 skipped (the base's 54 plus the 9 new). 0 failed. The ED-1 to ED-17 checks that have a named case (ED-1, 2, 3, 7, 8, 12, 14, 17 and the mapped ED-5, 10, 11) are in the all-pass total with every base case.
- **The Engineer's cases that reach `focusCalculate`:** `estimate-form-sections.spec.ts:284` ("AC-6 (Enter): Enter goes through every typed field ... and on the last field Enter moves focus to Calculate"): pass at three widths (13.1 s desktop, 10.6 s tablet, 9.6 s mobile); the quantity warning, `estimate-warning.spec.ts` `:63`, `:80`, `:99`, `:117`, `:145`, `:156`, `:181`, `:211`: 8 of 8 at each width (desktop 13.4 to 20.3 s, tablet 16.0 to 19.1 s, mobile 12.1 to 15.7 s).

**Closures.** DEF-167 **Verified, closed** (Jira AQP-533 Done, comment 13917; GitHub #917 closed by the squash). DEF-131 Row E: **ED-4, ED-6 and ED-9 verified**; #918 items 1 and 2 **met**; Row E is now 35 of 36 checks mapped to a passing case; **ED-32 (A9, #918 item 3) is the one left, by hand**. DEF-131 (AQP-488, Sev-2) and #918 stay open.

**Watches read on this push (for master; none is a trigger):** `approve.spec.ts:312` [desktop] **29.5 s on attempt 1 (a pass, 0.5 s under the 30 s budget; shard 3, 24.0 min)**: DEF-144 is closed as caused by DEF-141 (27 Nov) and the case is on the near-budget watch until G8; this is a reading of 25 s or more and it is reported, not a failure. `estimate-picture.spec.ts:115` [desktop] 23.2 s (the base's flaky line; under 25 s). `leave-guard-history.spec.ts:231` [mobile] 15.4 s. `estimate-tree-width.spec.ts:497` [desktop] passed on attempt 1 in 14.0 s (the longest tree-width case on this push is 16.3 s); its 4 Dec occurrence on #922's PR run is recorded on DEF-088.

### 6.6 DEF-168 verified on the first `master` push after #926 (DL-542 (5) S5; DL-537 (7) (a); 4 Dec 2026 UTC; read from the job logs with `gh`, ANSI stripped; nothing run by QA, no local browser)
**Run read:** `master` push **47294944061**, head `7ae8dce1` (#926's squash; AQP-534), `push`, **run attempt 1**, created 08:08:26Z, `success` at 08:38:57Z; jobs Stages 1 to 11b, Stage 12 shards 1 to 4 and the fan-in `Stages 1 to 11` all `success`. It is the first push after the squash (the one before it is `dc385045`, run 47273281589). No re-run.

| Case | [mobile] 360 | [tablet] 768 | [desktop] 1366 |
|------|--------------|--------------|----------------|
| `estimate-send-back.spec.ts:228` good send-back: focus on the cleared notice, first Tab goes on | pass, attempt 1 (10.3 s) | pass, attempt 1 (14.0 s) | pass, attempt 1 (9.6 s) |
| `:291` 409, approved in another window: focus on the Approved notice | pass, attempt 1 | pass, attempt 1 | pass, attempt 1 |
| `:305` 409, ignored in another window: focus on the Ignored notice | pass, attempt 1 | pass, attempt 1 | pass, attempt 1 |
| `:318` 409, not prepared (sent back elsewhere): focus on the cleared notice | pass, attempt 1 | pass, attempt 1 | pass, attempt 1 |
| `:111` Keep it prepared and Escape return focus (existing) | pass, attempt 1 | pass, attempt 1 | pass, attempt 1 |

All 15 results are `✓` with no `(retry #n)` suffix and no `✘` before them. The only `✘` in the whole run is `estimate-warning.spec.ts:117` [tablet] (below). **V (DL-542 (5)) holds: 12 of 12 new instances on attempt 1, none flaky.**

**Stage 11b** (job 144912074583): `PASS /estimates/[code] gzip 194,031 (194.0 KB) limit 200,000 headroom 5,969`. That is **69 B under the 194,100 B ceiling** (DL-541), and the same figure as the PR's run of record 47276000706. The script's PASS is the 200,000 B limit, not the check. The other two measured routes: `/estimates/[code]/costs/[slNo]` 168,521 B, `/estimates/[code]/export` 170,096 B.

**Totals.** E2E passed 679 + 678 + 690 + 677 = **2,724**, plus **1 flaky** = 2,725 (the `dc385045` push: 2,713; +12 is the 4 new cases x 3 widths); skipped 19, 19, 8 and 20, unchanged. Vitest **12,754** (585 files) and **18,658** (764 files). Both equal the PR run of record.

**The SCR-06 re-read (DL-537 (7) (a)), all attempt 1, passed:** `estimate-send-back` 12 of 12 at each width (the Approve-first race is `:291`); `unlock` 7 of 7; `approve` 6 of 6; `cancel-approval` 9 of 9; `mark-quoted` 9 of 9; `estimate-review` 13 or 14 of 13 or 14, with the axe-named cases 4 of 4 at each width; the axe case of each of `estimate-send-back`, `unlock`, `approve`, `cancel-approval` and `mark-quoted` also passes at each width.

**The flaky, named against the watches (DL-541 (5), DL-542 (5)):** `estimate-warning.spec.ts:117` [tablet], shard 2: attempt 1 failed at 30.2 s with `page.waitForResponse` timing out at `:133` (the second Calculate POST), the retry passed in 26.0 s. That is **DEF-158's signature** (`:117` is on its case list; same line, same call, as #858's and #863's runs). Shard 2 took 29 min against 22 min on the base push (about 1.3 times slower), and its other tablet warning cases ran 27.5 to 29.0 s against 22 to 25 s at a normal draw. It is a flaky, not both attempts, so DEF-158's escalation (both attempts at a draw of 1.10 or less) does not apply; no re-run (DL-233). It is not a DEF-168 case and not in a file #926 changed.

**Other watches (none is a trigger):** DEF-144: `approve.spec.ts:312` [desktop] **29.3 s on attempt 1 (a pass, 0.7 s under the 30 s budget)**, [tablet] 23.0 s, [mobile] 24.5 s: a reading of 25 s or more, reported, not a failure. DEF-085: no cold-start line (no `waitForForm` failure; shard 4 had 0 flaky). W-915 `estimate-tree.spec.ts:915` [tablet]: passed, 4.4 s ([desktop] 3.2 s, [mobile] 9.7 s). DEF-088: `estimate-tree-width.spec.ts:519` [desktop] 12.0 s and `:544` 10.7 s passed. G8-C-DEF053: `users.spec` 34 of 34 (16 desktop, 9 tablet, 9 mobile), longest 18.5 s. `estimate-picture.spec.ts:115`: [desktop] 18.9 s, [tablet] 27.4 s, [mobile] 27.3 s, all passes.

**Closure.** DEF-168 **Verified, closed** (Jira AQP-534 Done, comment 13922; GitHub #923 comment and `gh issue close`, citing DL-538, DL-541 and DL-542). DEF-169 (AQP-535, #925, Part B) and QLT-01 (#927) stay open for after G8.

**QLT-02 (reviewer-quality, Info; DL-542 (7)): graded by code read at `master` `7ae8dce1`.** Unlock's stale path (`unlock-button.tsx` lines 60 to 62: `document.getElementById(UNLOCKED_NOTICE_ID)?.focus()`) does nothing when `#review-unlocked-notice` is not drawn, and it is drawn only for a Draft whose latest approval was unlocked and not cancelled (`unlocked-notice.tsx:33`, `estimate-review.tsx` line 230). **Two real paths reach the redraw with neither the Unlock button nor that notice:** (1) an Admin cancels the approval in another window while a Lead has the Unlock box open (the Lead's press is a 409 `ESTIMATE_NOT_APPROVED`; the redraw is a Draft with a cancelled approval); (2) the estimate is ignored in another window (Ignore is offered on Approved; the press is a 409 `ESTIMATE_IGNORED`; the redraw has no action bar). A third needs two outside events (unlocked elsewhere, then prepared again). The cases that are fine: unlocked elsewhere and still a Draft (the notice exists; `unlock.spec.ts:256`), and a Quoted estimate (it keeps its Unlock button). **Grade: DEF-170, Sev-2 PROVISIONAL, P2, Product (Jira AQP-536, GitHub #928).** Same mechanism and same basis as DEF-168's 409 path (BODY, first Tab on the skip link, WCAG 2.2 SC 2.4.3 Level A; test plan section 6 and DL-537 (3): "the same evidence must give the same decision"; rarity weighs in the recommendation, not the grade). It is provisional because this is a code read; DEF-168's 409 reading came from a CI probe (#924), and one like it would confirm or lower this grade. Pre-existing on `master`, unchanged by #926. **It goes to the delivery lead under CLAUDE.md section 9 (3): master cannot waive it.** The page has 69 B of headroom under 194,100 B for any fix.

**DL-543 (4 Dec, master): DEF-170 CONFIRMED Sev-2, P2; DEF-171 logged.** (1) The "provisional" above is lifted: the browser half was already read nine times on the identical expression and dialog sequence (DL-537 (1)) and which state the redraw draws is server code, so a probe could not change the grade; the rarity is in the recommendation, not the grade. (2) Corrections to the QLT-02 text above: path 1 also starts from a **Quoted** estimate (the cancel takes QUOTED to DRAFT as well as APPROVED), so "a Quoted estimate keeps its Unlock button" holds only for an unlock elsewhere; and `estimate-review.tsx` line 230 is line **234**. (3) **DEF-171** (Jira AQP-537 linked to AQP-536 and AQP-534 as Relates; GitHub #929: labels `bug`, `sev-2`, `ai-delivery`, `final-review`; `docs/07-qa/defects/DEF-171-*.md`): one record for four buttons, a grade per button, trigger "the estimate is ignored in another window while their box is open": **Cancel approval** (`cancel-button.tsx:51-53`, `:90-93`; `cancel-dialog.tsx:109,129`) and **Remove price** (`remove-button.tsx:49-51`, `:86-89`; `remove-dialog.tsx:84,99`) Sev-2; **Approve** (`approve-button.tsx:66-68`, `:113-117`; `approve-dialog.tsx:150`) Sev-2 pattern, narrower (lost answer plus an ignore only); **Mark as quoted** (`mark-quoted-button.tsx:83-89`; `mark-quoted-dialog.tsx:90-93`) Sev-3 provisional (DEF-168's good-path shape). QA observation sent to master: Mark as quoted after a lost answer plus an ignore (`mark-quoted-dialog.tsx:96`) has the Sev-2 shape. (4) **Route (DL-543 (7), (8)):** the delivery lead answers A or B; G8 about Mon 7 Dec holds under either (A can cost up to Tue 8 Dec); the fix of DEF-171 and, under B, DEF-170, goes to the first update by Fri 11 Dec. Known-issue text under B is in DL-543 (6).

**DL-544 (4 Dec, master): the delivery lead's answer to DL-543 (7) is "A: fix Unlock now"; DEF-171 regraded by path.** (1) **Recorded (DL-544 (A), (1)):** DEF-170 is fixed before G8 (DL-543 (5)); PR #930 is a draft (`76e6e8d7`, red-first tests only so far). The answer was a selection (AskUserQuestion `toolu_01N6cqc7zLsSKpmTPNioVpHu`, asked 09:03:41Z, answered 09:19:56Z). (2) **Written acceptance (B):** it covers only Cancel approval, Remove price and Mark as quoted, when the estimate is marked Ignored in another window while their box is open (a refused or a lost answer); fixed in the first update by Fri 11 Dec. It does not cover Approve, or any trigger other than an ignore. (3) **Regrade, by code read at `master` `7ae8dce1`, nothing run (DL-544 (10)):** Mark as quoted, lost answer plus an ignore (`mark-quoted-dialog.tsx:95-96`; `mark-quoted-button.tsx:100-104`) **Sev-2, covered** (raised from "pattern, narrower"); its refused path stays Sev-3 provisional. **Approve, lost answer plus an ignore, send-back or edit** (`approve-dialog.tsx:149-150`; `approve-button.tsx:114-118`; the redraw draws no action bar and no Approved notice, or draws the disabled Approve `Button`, so `ApproveButton` unmounts) **Sev-2 CONFIRMED, NOT covered**; if the approval went through and the estimate was ignored after, the Approved notice is drawn and there is no defect. **Approve "Show the new figures" after an ignore** (`approve-dialog.tsx:162`; `approve-button.tsx:108-113` to `#review-calculated`, which the ignored redraw removes) **Sev-3 provisional**, first update, no question. **Mark as quoted, lost answer while the estimate is unlocked or its approval cancelled elsewhere** (`quoteOffer` null on Draft, `review-actions.tsx:191-193`) **Sev-2, NOT covered.** **Remove price, while the estimate is calculated and approved again elsewhere** (`removeOffer` null, `review-actions.tsx:182-184`; `remove-dialog.tsx:98-99`) **Sev-2, NOT covered.** Cancel approval has no further path. (4) **The three NOT covered Sev-2 paths are "pending the delivery lead's answer to DL-544 (6)"** (A: Approve and lock fixed before G8 in #930, about +5 to +15 B, G8 may move to Tue 8 Dec, the other two accepted; B: all three accepted in writing, fixed in the first update; master recommends B). A Sev-2 is waived only by the delivery lead's word (CLAUDE.md section 9 (3)). (5) **Counts:** open Sev-2 stays five records (DEF-087, DEF-131, DEF-163, DEF-170, DEF-171); DEF-170 is being fixed before G8. Under B the known-issue line in DL-544 (8) goes into the release notes. Detail in `docs/07-qa/defects/DEF-171-*.md`.

## 7. G8 conditions that name QA

| Condition | State |
|-----------|-------|
| G8-C-ADMFB | **Met** (section 4). The restore with events under the account is part of P6 |
| G8-C-R018 | Open for the release notes: QA reads the known-gap line (the Admin holds full Windows administrator rights, A-35 not met) at the end of the run. **Not yet read:** the release notes are the product-manager's and not in this run |
| G8-C-SCR07FIG | Delivery lead's written acceptance at G8; QA keeps the line in DEF-136 |
| G8-C-NFR9 (and G8-C-PRF811-NFR9, G8-C-831 readings) | **MET (DL-536 (6)), formally, on the `master` Nightly 47246088132 at `8b7edb73` (section 4.3).** The five key screens are inside LCP 2 s and TBT 200 ms on the Wi-Fi profile (LCP 193 to 374 ms, TBT 0 to 79 ms; cost view `costs/1.1.1` 374 / 79; Slow 4G, report only, 1,164 / 72). Reviewer-performance records the figures in its final report and re-grades #574 on them. G8-C-PRF811-NFR9 is reviewer-performance's own reading and is not touched |
| G8-C-NFR10 (a) met (DL-407); (b) | (a) is untouched by the Nightly readings. **(b) still open:** rehearsal P10 on the delivery PC (`npm run test:perf` AC-1 and AC-2, #590's limits). The Nightly's CI-runner export line (p95 2,897 ms, 500 parts, 50 pictures) is report only and closes neither (b) nor PRF-F-04 |
| G8-C-DEF087 | CI half met on five pushes and now on this head (R3 five of five); **open: rehearsal P6 and P13** |
| G8-C-DEF085 | accepted by the delivery lead (DL-395); this run: the part form was found in time at every width (72 cases, longest 22.5 s); no miss |
| G8-C-DEF084 | closed 25 Nov; 27 cases on this run, longest 20.2 s |
| G8-C-DEF053 | closed 27 Nov; no occurrence |
| G8-C-DEF069 | met 23 Nov (DL-335); `cost-details` passes |
| G8-C-DEF145CLS | DEF-145 closed 28 Nov (DL-473); reviewer-performance's CLS readings are theirs |
| G8-C-DEF150-PROD | **MET (DL-536 (10)); DEF-150 CLOSED.** CI run **47147279653** (PR #921, head `e3f2b211` on `e2483eb6`, attempt 1; production build, `next start`, throwaway database): **six cases, 360 px (12.5 to 13.3 s) and 1366 px (15.1 to 15.3 s), at 150, 170 and 190 ms, all passed attempt 1, retries 0.** The press landed 156 to 201 ms after the save answer; every 8 s watch showed `?row=1#row-inputs`, the row 1 form and the typed text; Keep editing kept the row and the text; `history.length` 3 before and after. **Not evidenced:** whether the refresh landed under the press. #921 is evidence only (draft, `do-not-merge`, unmerged). QA's earlier set-up (the permission denial of the same day) is superseded and its scratch files in `qa-u2` are no longer needed |
| G8-C-DEF152-IOS | **Pending, delivery lead** (A7). The steps were sent to the coordinator in plain text today |
| G8-C-FR064 | (a) view and (b) audit are on `master` with proofs; (c) edit is Row E, open above |
| G8-C-MAILOFF | (d) met; (e) rehearsal P5, P9; (h) the emergency command: P8; see section 10, issue 2 |
| G8-C-UX05 | ~~Not met, DEF-166~~ **MET 4 Dec**: DEF-166 verified on merged `master` `dc385045` (docs PR #919, ux-spec 0.39); master reads the merged docs at G8 |
| G8-C-CI | red as expected; the delivery lead's written acceptance |
| G8-C-CI-JOB-40 | QA's shard minutes: 30.4, 20.6, 19.9, 28.2 (job minutes of this run) |
| G8-C-AUDIT-CROSS-SPAWN | Stage 7 audit passed on this head (the bump is on `master`) |
| G8-C-PICNAME, G8-C-LEADVALUES, G8-C-FIRSTLOAD-194, G8-C-NEXTADV, G8-C-ENGGHOST, G8-C-OQ15, G8-C-581 | not QA's to close; no QA reading owed beyond the first load figure (193,941 B, within the 194,000 B ceiling) |

## 8. Defects

**Counts.** From Jira (system of record), labels `agent-qa-engineer`: Sev-1 2 in all (1 closed: DEF-148; 1 open: DEF-152), Sev-2 28 in all at that read (**3 open in Jira at that read: DEF-087, DEF-131, DEF-165; DEF-165 closed on 4 Dec UTC, AQP-531 Done**), Sev-3 113 in all (23 open after today's reconciliation and the two new ones). **After DL-543: DEF-170 is confirmed Sev-2 and DEF-171 (AQP-537, High) is a new Sev-2, so Sev-2 is 31 in all and 5 open; DL-544 regrades DEF-171's paths (no new record) and the delivery lead chose A for DEF-170 (fix before G8, PR #930).** **After DL-537: DEF-168 is Sev-2 (AQP-534, High), so Sev-2 was 29 in all and 4 open in Jira (3 after AQP-531 is Done); DEF-169 (AQP-535) is a new Sev-3**, Sev-4 23 in all (18 open). QA's own reading adds: **DEF-163 (Sev-2) is Done in Jira but not verified (rehearsal rows pending)**, and DEF-152 stays open on purpose until the device check.

| Severity | Filed | Open now (QA's reading) | Closed |
|----------|-------|-------------------------|--------|
| Sev-1 | 2 | **1** (DEF-152) | 1 (DEF-148) |
| Sev-2 | 31 | **5** (DEF-087, DEF-131, DEF-163, **DEF-170 (CONFIRMED, DL-543; the delivery lead chose A, fix before G8, PR #930 draft, DL-544)**, **DEF-171 (new 4 Dec; list A accepted in writing for G8; list B accepted in writing too, DL-544 (6) answer B; an accepted known issue, no longer a blocker)**; DEF-168 closed 4 Dec on push 47294944061, section 6.6; DEF-165 closed 4 Dec UTC) | 26 |
| Sev-3 | 114 | **23** (DEF-110 and DEF-113 were closed in Jira on 3 Dec; DEF-167 and DEF-166 are new today; **DEF-168 moved to Sev-2 on DL-537 and DEF-169, split from it, is Sev-3 provisional**; **DEF-150 closed on DL-536**) | 91 |
| Sev-4 | 23 | 18 | 5 |

### Open Sev-1 and Sev-2 (each must be fixed before G8; nothing is waived without the delivery lead's word)

| ID | Sev | One line | Route to close | Waiver candidate? |
|----|-----|----------|----------------|-------------------|
| **DEF-152** (AQP-508, #848) | Sev-1 | Leave guard dropped typed text after a row link: **fixed on `master` by #845 (e67ec7ee), proved in CI at three widths** (c1, c2, c3 cases); stays open until the real iPhone/iPad steps pass | A7, by Sat 5 Dec | No: a data-loss class check; the delivery lead chose to run it themselves |
| ~~DEF-165~~ (AQP-531, #911) | Sev-2 | **CLOSED 4 Dec UTC** on the `master` Nightly 47246088132 (`8b7edb73`), section 4.3 | none | n/a |
| **DEF-131** (AQP-488) | Sev-2 | Lead and Admin edit of the Engineer's inputs and the parts tree: Row V verified, Row E 35 of 36 checks mapped to a passing case (4 Dec: ED-4, ED-6 and ED-9 verified on push 47269672801, section 6.5; DEF-167 closed), ED-32 and the other by-hand checks not done | ~~#918 items 1 and 2 green~~ (met 4 Dec), ~~DEF-167 fixed~~ (done 4 Dec), by-hand A1 and A9 | The by-hand half only (section 6.4) |
| **DEF-087** (AQP-443) | Sev-2 | Windows restore swap "permission denied to terminate process": fix #730 merged; CI proof met | rehearsal P6 (twice) and P13 | No |
| **DEF-163** (AQP-527, #898) | Sev-2 | Interrupted `migrate deploy` left a half-applied file: guards, README P3009 section and deploy lock merged; CI proof met | rehearsal P3a, P4b, P4c | No |
| ~~DEF-168~~ (AQP-534, #923) | Sev-2 (DL-537) | **CLOSED 4 Dec UTC (DL-542 (5) S5):** fixed by #926 (`7ae8dce1`); the 4 new cases and `:111` passed on attempt 1 at three widths on the first `master` push, run 47294944061; Stage 11b 194,031 B; section 6.6 | none | n/a |
| **DEF-170** (AQP-536, #928) | Sev-2 **CONFIRMED** (master, DL-543 (A), 4 Dec; found as QLT-02), P2 | Unlock's stale path focuses `#review-unlocked-notice` only; when an Admin cancels the approval (from an Approved **or a Quoted** estimate), or the estimate is ignored, in another window while the Unlock box is open, the redraw has neither the button nor that notice, so focus falls to `BODY` (the DEF-168 class, WCAG 2.2 SC 2.4.3, Level A). Pre-existing on `master`, not caused by #926. Product. Section 6.6 | **The delivery lead chooses, A or B (DL-543 (7)):** A, fix before G8 (a one-line change at `unlock-button.tsx` line 61, red-first E2E at three widths, narrow review, Stage 11b at or below 194,100 B; G8 about Mon 7 Dec, up to Tue 8 Dec); B, accept in writing and fix in the first update (by Fri 11 Dec). Master recommends A. **PENDING the answer** | Only the delivery lead can; master cannot |
| **DEF-171** (AQP-537, #929) | Sev-2 by the highest button, **a grade per button** (DL-543 (3); new 4 Dec) | The same focus-loss gap on the other buttons when the estimate is ignored in another window while their box is open: **List A (covered, Sev-2 each, DL-544 (2)):** Cancel approval and Remove price (refused or lost answer) and Mark as quoted, lost answer plus an ignore (regraded Sev-2); Mark as quoted refused answer stays Sev-3 provisional. **List B (NOT covered, Sev-2, DL-544 (3), (5)):** Approve, lost answer plus an ignore, send-back or edit (CONFIRMED); Mark as quoted, lost answer plus unlock or approval cancelled elsewhere; Remove price, while the estimate is calculated and approved again elsewhere. Approve "Show the new figures" after an ignore: Sev-3 provisional. Code read at `master` `7ae8dce1`. Product, P2. Section 6.6 | **Fix in the first update after G8, by the end of Fri 11 Dec** (with #927, DEF-169, QLT-G-03; the ux-expert names each target first). **List A: accepted in writing for G8** (the delivery lead's DL-543 (7) answer, DL-544 (B)). **List B: accepted in writing for G8 (the delivery lead answered B, "accept all three", to DL-544 (6) on 4 Dec, recorded as DL-545).** DEF-171 is an accepted known issue; the release-notes known-issue line (DL-545, master's corrected wording, which adds "changed") is needed | **Accepted (both lists); no longer blocks QA's accept** |

**No new Sev-1 or Sev-2 was found in the final regression itself.** DEF-168 became Sev-2 later on 3 Dec, on the CI probe's reading (DL-537), not on the regression, and was closed on 4 Dec (section 6.6). DEF-170 was found on 4 Dec in the combined review of the DEF-168 fix (QLT-02), not by the regression, and DEF-171 was logged the same day on master's code read of the same class (DL-543 (3)). Sev-1 or Sev-2 on the product that would block a customer: none, except as DEF-170 and DEF-171 are read (a Level A focus failure on a rare path of SCR-06; nothing is lost and every action stays reachable). DL-544 regrades DEF-171's paths by code read, not by the regression.

### Open Sev-3 and Sev-4, for master's written acceptance (D7 list; none blocks)
Sev-3 Test, accepted or on the watch: DEF-036, 043, 052, 057, 068, 074, 085, 088, 128, 140, 142 (Environment), 144, 147, 155, 156, 157, 158, 160, 161, 162 (DEF-150 closed 3 Dec, DL-536 (10); DEF-158 gains `:99`; W-915 is a watch, not a defect). Sev-3 conformance: **DEF-166** (new). Sev-3 Product: **DEF-167** (new, ED-6) and **DEF-169** (new on 3 Dec, split from DEF-168 by DL-537: the old unlock notice after approved, unlocked, prepared again and sent back; provisional; fixed after G8 with QLT-G-03; accepted by master in writing for G8, DL-535 (5)). **DEF-168 is no longer in this list: it is Sev-2 (DL-537) and is in the table above.** Sev-4 conformance and layout: DEF-019, 100, 105, 106, 107, 111, 114, 115, 116, 117, 119, 120, 123, 124, 135, 136 (G8-C-SCR07FIG), 137, 138.

### Records reconciled on 3 Dec (file, Jira and GitHub; evidence is in each file's Status line)
Done today, with evidence in each file's Status line:
- **Jira side fixed:** AQP-466 (DEF-110) and AQP-469 (DEF-113) moved to Done; GitHub #761, #764 and #745 (DEF-095) closed; all three were verified and closed by QA on 27 Nov (fixed by #789) and the trackers had stayed open. GitHub #117 (DEF-018) closed (fixed by #704).
- **File side fixed (25 files):** DEF-004 to DEF-012, 014 to 018, 022 (Jira Done, merge commits named in each file); DEF-092, 096, 118, 121, 122, 125, 133, 134, 139 (Jira Done, merged PRs #742, #813, 864ecb0f, #819, 3c561ce1, #786, #812, #820, #818; hand verification on record for 092, 096 and 133 only); DEF-163 (fix merged, CI half met, rehearsal half open, kept open). **QA's records say "fixed" for the nine without a claim that QA hand-verified them.**
- **Left open on purpose:** DEF-152 (device check), DEF-087 and DEF-163 (rehearsal), DEF-114, 135, 136, 137, 138 (#820 says it polished them; QA has not verified, so they stay open at Sev-4; add them to A1's hand reading), DEF-156 (u5 cases closed, the rest of the family stays open).
- Not touched: the Sev-4 conformance DEFs that are open in both places.

## 9. Known limitations, with their decisions

| Limitation | DL / ID |
|------------|---------|
| The Nightly's "CI feedback time" is red (p95 31 min 35 s against 10 min) | G8-C-CI, DL-286; RISK-023 |
| The Admin holds full Windows administrator rights; A-35 not met | DL-362; RISK-018; G8-C-R018 |
| E-mail is off at go-live; the Admin resets a forgotten password; the mail check is the rehearsal's | DL-374, DL-378, DL-522; KG-2 |
| DEF-085 (part form cold first compile) accepted; DEF-052 accepted; DEF-057 not blocking | DL-395, DL-397; DL-356 |
| SCR-07 tree rows show no count or figure line | DL-446; G8-C-SCR07FIG |
| Fallback to Next 16.4.5 and Vitest 5.0.5 (#632, #513 after G8) | DL-344 |
| Checkpoints hold fields and formulas only, not master data (CR-03 after G8) | DL-527, DL-528 |
| STD-F-03 (175 functions over 40 lines) waived Major | DL-298 (6) |
| The DL-312 Minor list | DL-312 |
| First load of `/estimates/[code]` 193,941 B against the 194,000 B ceiling (59 B) | DL-468; G8-C-FIRSTLOAD-194 after G8 |
| The migration headers still claim "one transaction"; the 31 applied files are not edited; every new file wraps itself | architecture 0.72 section 5.6; DEF-163 |
| The test layer is Chromium in CI, and the Sweep adds Firefox and WebKit at two widths; only the iPhone step is a real device | NFR-019 |

## 10. Issues for other roles

1. ~~**ux-expert:** deliver G8-C-UX05 and the SCR-02 copy (DEF-166)~~ **Done 4 Dec (#919, `dc385045`; verified).** Original text: commit and open a docs PR; the main checkout holds 54 uncommitted files from the CR-01 session and none of them carries the lists.
2. **orchestrator and delivery lead (rehearsal order). Ruled by master in DL-534 (3 Dec): DL-522 wins, QA's order is confirmed, and the mail values go in `.env`, not Settings; Appendix A8 now says so.** The original issue, for the record: G8-C-MAILOFF (e) needs "no `FEATURE_EMAIL=on`" on web and worker (P5, P9), while DL-522's MAIL-1 to MAIL-4 put the real mail settings in Settings. Run P5 and P9 first, then the mail check, and write down that e-mail was on for it; otherwise the e-mail-off record would be read from a machine that has it on. If the mail check passes, DL-522 turns e-mail on at go-live and DL-378's KG-2 and row 6 change; master should say which record wins.
3. **developer (lane 3, #912):** also fill each assembly's required fields in the load seeder (section 4.1).
4. **solution-architect / product-manager:** P4c and P8 are written from the architect's patches 0.71f and 0.72; the README P3009 section is on `master` and has not been read by a non-developer (that is P4c's read-through).
5. **product-manager:** the release notes carry KG-2, KG-6, DEF-053 (closed, so the "known test limitation" line can go), the A-35 line (G8-C-R018) and the 59 B first-load note.
6. ~~**developer (test lane):** DEF-167 (a one-line change plus an ED-6 case) and #918 (ED-4 and ED-9 cases).~~ **Done 4 Dec (#922, verified on push 47269672801, section 6.5).** **master:** the ED-1 code name (`ESTIMATE_NOT_EDITABLE` against the ruling's `ESTIMATE_APPROVED_IS_LOCKED`) is a Sev-4 wording difference by QA's reading, section 6.4. **delivery lead:** the permission denial that stopped G8-C-DEF150-PROD (section 7): allow the run, or waive the check in writing.
7. **ux-expert, then developer (after G8, DL-535 (4), (5)):** name the focus target after a send-back and rule on the old unlock notice (DEF-169, together with QLT-G-03); write the SCR-06 Send back entry (button, dialog, states, focus after; DL-523's permanent version has the E2E part only); then the developer adds the Quoted case and the DEF-169 edge case to `estimate-send-back.spec.ts`. **Changed by DL-537:** the focus fix for DEF-168 is no longer after G8 by default: it is before G8 unless the delivery lead accepts the Sev-2 in writing; if fixed, the ux-expert names the send-back and 409 targets first (SCR-06 Send back entry of the ux-spec). **Update (DL-538): the delivery lead chose the fix before G8, PR #926.**.

## 11. What is still pending, and who

| Item | Who | When |
|------|-----|------|
| DEF-152 real iPhone or iPad steps E1, E2, c1, c3 | delivery lead (A7) | by Sat 5 Dec |
| Rehearsal: P1 to P13, P3a, P4b, P4c, P8 (AQP-428 AC-13, elevated and non-elevated), P5 and P9, P10 (G8-C-NFR10 (b)), AQP-355 mail check (MAIL-1 to 4), Excel desktop re-check on the P4a download | delivery lead at the PC, QA writes the record | Fri 4 Dec from about 09:30, fall-back Sat 5 Dec |
| Parts-tree hand reading, tint look, AQP-426 touch-drag, DEF-164 look | delivery lead (A1, A2, A3, A6) | at the rehearsal, tablet separately |
| DEF-131 Row E: ~~ED-6 fix (DEF-167), the two test cases of #918 (ED-4, ED-9)~~ **done 4 Dec (push 47269672801)**; by-hand steps A1 and A9 (ED-32) remain | QA, delivery lead | before G8 |
| ~~G8-C-DEF150-PROD~~ **done 3 Dec**: MET on CI run 47147279653 (DL-536 (10)); DEF-150 closed in the file; Jira AQP-507 and GitHub #846 to be closed | QA (trackers) | next tracker step |
| ~~DEF-165~~ **done 4 Dec UTC**: #912 squashed, `master` Nightly 47246088132 green with figures, recorded (AC-A, AC-E); Jira AQP-531 and GitHub #911 closed | QA | done |
| ~~DEF-166 (G8-C-UX05)~~ **done 4 Dec**: #919 merged (`dc385045`), searches repeated and held, AQP-532 Done | ux-expert, orchestrator, master | before G8 |
| ~~**DEF-168 first-Tab reading** (section 13)~~ **DONE 3 Dec: read in CI, nine readings, the trigger fired on the 409 path (Sev-2, DL-537)** | CI run 47154484839, read by QA and master | done |
| ~~**DEF-168 fix (DL-538: the delivery lead chose to fix before G8; PR #926):** failing-first E2E cases, the fix, combined review, master's ruling, squash; QA re-reads SCR-06 on the first `master` push and verifies DEF-168~~ **DONE 4 Dec: squashed as `7ae8dce1`; verified and closed on push 47294944061 (section 6.6).** **New: DEF-170 (Sev-2 CONFIRMED by master on 4 Dec, DL-543; QLT-02): the delivery lead chose A, fix before G8 (PR #930, draft; red-first run, narrow review, merge, then QA re-reads `unlock.spec.ts`, `estimate-send-back.spec.ts` and the SCR-06 axe scans on the first `master` push, DL-543 (5)); DEF-171 (new, the same class on the other buttons): list A (Cancel approval, Remove price, Mark as quoted when the estimate is ignored) is accepted in writing for G8 and fixed in the first update by Fri 11 Dec; the three list B Sev-2 paths are accepted in writing too (the delivery lead's DL-544 (6) answer B, 4 Dec) and fixed in the first update by Fri 11 Dec** | delivery lead; orchestrator; ux-expert; developer; master; QA | before G8 (about Mon 7 Dec if fixed) |
| Release notes read for G8-C-R018 and KG lines | QA after the product-manager | at G8 |
| Reconciliation of file, Jira and GitHub (section 8) | QA | next records pass |
| Any merge after this head restarts the affected areas of this regression (the Nightly sweep and the push run at least) | orchestrator | rule |

## 12. Recommendation

**REJECT as it stands (open Sev-1 and five open Sev-2: DEF-087, DEF-131, DEF-163, DEF-170 (CONFIRMED, DL-543; the delivery lead chose A, fix before G8 in PR #930, DL-544) and DEF-171 (new; list A accepted in writing for G8, fixed in the first update by Fri 11 Dec; list B accepted in writing too, DL-544 (6) answer B); DEF-165 closed 4 Dec UTC, DEF-168 closed 4 Dec on push 47294944061); ACCEPT after the six are closed or accepted (DEF-170 by the fix before G8 the delivery lead chose (A), verified on the first `master` push after the squash; DEF-171 is ACCEPTED in writing for G8 (list A by the DL-543 (7) answer, list B by the DL-544 (6) answer B), with the fix in the first update, CLAUDE.md section 9 (3), so it is an accepted known issue and no longer blocks QA's accept).** The product regresses green on e2483eb6. The test-harness fix (DEF-165) is done and closed on the `master` Nightly. DEF-168 is fixed and verified (section 6.6). The remaining work is QA reading (DEF-131), the DEF-170 fix and its verification (the delivery lead chose A) and the release-notes known-issue line for DEF-171 (accepted), and three checks that need a person or the install machine (rehearsal, the iPhone, the touch-drag). No waiver is asked for yet; the delivery lead chose to fix DEF-168 before G8 (DL-538, PR #926) and did not accept it. For DEF-170 they chose A on 4 Dec (fix Unlock before G8, master's recommendation; DL-544 (A)). For DEF-171 list B they answered B on 4 Dec ("accept all three", DL-545): accepted for G8 and fixed in the first update by Fri 11 Dec, with the other DEF-171 buttons. DEF-170 (the fix, PR #930) and the DEF-087, DEF-131, DEF-163 and DEF-152 items remain.

## 13. DEF-168: the first-Tab reading (DL-535 (4); READ in CI on 3 Dec, graded by DL-537)

**READ (3 Dec 2026).** CI run **47154484839** (`pull_request`, PR #924, head `6554bbfe`, merge base `df8e94d9`; `src`, `prisma`, `package.json` and `next.config.*` identical to `e2483eb6`) printed nine `DEF-168 READING` lines (log lines 9122 to 12614). `active` is `BODY` with an empty id in all nine: focus is lost on both paths at all three widths. **Good send-back:** the first Tab lands on `BUTTON#review-ignore` "Ignore RFQ" (`inMain` true, `isSkipLink` false) at 360, 768 and 1366 px: the trigger did not fire. **409 redraw:** the first Tab lands on `A` "Skip to main content" (`inMain` false, `isSkipLink` true) at 360, 768 and 1366 px and again on each retry: **the trigger fired**. Shards 1, 2 and 3 each show one red case (`def168-focus-probe.spec.ts:149`, "after the 409 redraw"); 2,704 passed = 2,701 + the 3 good-path cases; no flaky line. **Master's grading (DL-537): Sev-2 Major confirmed for the 409 path (WCAG 2.2 SC 2.4.3, Level A); Sev-3 confirmed for the good path; DEF-168 as a whole is Sev-2, P2.** The nine lines, with times and log line numbers, are in the defect file; the probe source is kept in `docs/07-qa/def168-evidence/def168-focus-probe.spec.ts.txt`; PR #924 is closed unmerged, branch kept. The text below is the plan as written before the run. Where it says "six lines", the run printed nine, because the 409 test was retried once at each width; "green on the trigger assertions" means not fired, red means fired.

**What is open.** After a good send-back, and after the 409 redraw, where does the first Tab press land at 360, 768 and 1366 px in Chromium? DL-535 (4): if it restarts at the top of the page (the skip link `a[href="#main"]` or the top bar) instead of the action bar or the control after it, that fails WCAG 2.2 SC 2.4.3 (Focus Order, Level A), DEF-168 becomes a provisional Sev-2 the same day and goes to master, and (a Sev-2 cannot be waived by master) to the delivery lead with the two options in DL-535 (4): a fix under F1 with the 194,000 B check, or written acceptance. If it lands in the action bar or on the control after it, DEF-168 stays Sev-3 and master accepts it for G8.

**Hypothesis, not a result.** Chromium keeps a sequential-focus starting point where a removed focused element was, so the first Tab is likely to land on the control that follows the removed Send back button. Nobody has read it, and QA has not run it (no local Playwright: a run was denied earlier and is not retried).

**Recommendation: (b), a probe case in CI, handed by the orchestrator to a developer; (a), Appendix A10, only as the fall-back.** Why: the probe reads all three widths and both paths (the good send-back and the 409 redraw) in about 25 minutes of CI with no demand on the delivery lead, whose Friday and Saturday are the rehearsal, the iPhone and the touch-drag; it reads the real Chromium input path, which is the reading master asked for; it is repeatable on the fix; and its lines become the permanent focus assertion after G8. It is the method test plan 0.2.4 already set for probes that cannot run on the QA PC: a **throwaway draft pull request** that adds the probe to a branch from the head. It changes no `src/`, package or workflow file, so it is in master's no-repeat class (DL-535 (2), F3), and **it is not merged**: the PR is closed after the log is read and the source is kept as `.txt` in `docs/07-qa/def168-evidence/`.

**The probe** (`tests/e2e/def168-focus-probe.spec.ts`, on a branch from `origin/master`; it uses the helpers `preparedEstimate`, `approveThroughTheApi` and `readEstimateState` that `estimate-send-back.spec.ts` imports, and copies that spec's small local helpers `openedPrepared`, `openDialog`, `dialogOf`, `reasonOf`, `submitOf`, `badgeOf` and `REASON`, because the spec does not export them). Two tests; each runs at the three widths of the project:

```ts
const reading = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return {
      tag: el?.tagName ?? 'none',
      id: el?.id ?? '',
      text: (el?.textContent ?? '').trim().slice(0, 40),
      inMain: el?.closest('main#main') != null,
      isSkipLink: el?.matches('a[href="#main"]') ?? false,
    };
  });

async function readFirstTab(page: Page, label: string) {
  const active = await reading(page); // what has focus now (BODY means focus was lost)
  await page.keyboard.press('Tab');
  const firstTab = await reading(page); // where the first Tab landed
  console.log(`DEF-168 READING ${label} width=${page.viewportSize()?.width} active=${JSON.stringify(active)} firstTab=${JSON.stringify(firstTab)}`);
  return { active, firstTab };
}

// Test 1, after a good send-back:
//   const { code, owner } = await openedPrepared(page, testInfo);
//   const dialog = await openDialog(page, code);
//   await reasonOf(dialog).fill(REASON); await submitOf(dialog).click();
//   await expect(dialog).toHaveCount(0);
//   await expect(badgeOf(page)).toContainText('Draft');
//   await expect(page.locator('#review-calculate')).toHaveText('Recalculate'); // the page is redrawn
//   expect(await readEstimateState(owner.id)).toEqual({ status: 'DRAFT', calculations: 1 });
//   const { firstTab } = await readFirstTab(page, 'good-send-back');
//   THE TRIGGER ASSERTIONS (SC 2.4.3; red means the first Tab restarted at the top):
//   expect(firstTab.isSkipLink, 'the first Tab landed on the skip link').toBe(false);
//   expect(firstTab.inMain, 'the first Tab landed outside main (top bar, or the document)').toBe(true);
//
// Test 2, after the 409 redraw (the setup of 'an estimate approved in another window while the dialog was open'):
//   openedPrepared -> openDialog -> expect(await approveThroughTheApi(page, owner.id)).toBe(200)
//   -> fill REASON -> submit -> await expect(page.locator('#review-approved-notice')).toBeVisible();
//   const { firstTab } = await readFirstTab(page, '409-redraw');
//   the same two trigger assertions.
```

**How QA reads it.** The shard log carries one `DEF-168 READING` line per test per width (six lines). Green means the trigger did not fire, whatever `active` says; QA records `active` as the Part A fact (expected `BODY`, id empty, for both paths). Red on the two trigger assertions means the first Tab landed on the skip link or outside `main`: the trigger has fired (a landing on `BODY` after the Tab means Tab left the page, which QA also reads as fired and says so). Red on anything else (setup, time-out) is a probe defect, not a reading, and is retried once.

**Not asserted in the probe** (it would fail today by design, Part A): `active.id !== ''`. That is the permanent post-G8 assertion and goes into `estimate-send-back.spec.ts` with the fix, with the Quoted case and the Part B edge case.

**Fall-back (a):** if the probe cannot be run before G8, Appendix A10 reads the same thing by hand on the delivery lead's own Chrome or Edge, with invented data.

## Hand-off
- Status: COMPLETE (the browser, device and install items are listed as pending, not skipped)
- Artefacts written/updated: `docs/07-qa/g8-regression-summary.md`; `docs/07-qa/defects/DEF-167-enter-in-the-last-field-of-the-leads-input-block-does-not-reach-recalculate.md` (new); 25 defect files reconciled (Status lines); `docs/07-qa/defects/DEF-166-g8-c-ux05-scr05-mock-up-and-ux-spec-still-describe-the-old-parts-tree.md` (new); `docs/07-qa/defects/DEF-165-nightly-capacity-and-lighthouse-jobs-red-since-1-dec.md` (update section); `docs/07-qa/test-plan.md` 0.3.213. Nothing committed. Added after DL-535: `docs/07-qa/defects/DEF-168-after-send-back-focus-is-lost-and-an-old-unlock-notice-can-reappear.md` (new), section 13, Appendix A10, `test-plan.md` 0.3.215. Nothing committed. **Added after DL-537:** `DEF-168-...md` (re-graded, nine readings), `DEF-169-after-send-back-the-old-unlock-notice-reappears-on-an-approved-unlocked-prepared-again-estimate.md` (new), `docs/07-qa/def168-evidence/def168-focus-probe.spec.ts.txt` (new), section 13, `test-plan.md` 0.3.217. Nothing committed.
- Jira / GitHub updates: Jira AQP-532 (DEF-166) and AQP-533 (DEF-167) created; Jira comments on AQP-531 (DEF-165) and AQP-1; GitHub issues #914 (DEF-166), #917 (DEF-167) and #918 (test follow-up for ED-4, ED-9, ED-32) created; GitHub comment on #911; AQP-466 and AQP-469 moved to Done; GitHub #761, #764, #745 and #117 closed with evidence; Nightly 47136314214 dispatched on `master` Added after DL-535: Jira AQP-534 (DEF-168, Bug, Medium, linked to AQP-521 as Relates) and GitHub #923 created and cross-linked. **Added after DL-537:** AQP-534 priority High, label `sev-2`, a comment; GitHub #923 label `sev-3` replaced by `sev-2`, a comment; Jira AQP-535 (DEF-169, Bug, Medium) created and linked to AQP-534 and AQP-521 as Relates; GitHub #925 (DEF-169) created; PR #924 commented and closed unmerged (branch kept).
- Open questions: none new (issue 2 of section 10 asks master which mail record wins). Added after DL-535: the section 13 reading (probe or Appendix A10) decides whether DEF-168 stays Sev-3. **Added after DL-537: the section 13 reading is done and DEF-168 is Sev-2; the delivery lead chose to fix it before G8 (DL-538, PR #926).**
- Risks raised: none new; RISK-031 triggers did not fire; RISK-023 unchanged
- **Added 4 Dec (DEF-168 verification, section 6.6):** DEF-168 verified and closed on run 47294944061 (Jira AQP-534 Done, comment 13922; GitHub #923 comment and closed). DEF-170 filed (Jira AQP-536 linked to AQP-534 as Relates; GitHub #928; `docs/07-qa/defects/DEF-170-*.md`), Sev-2 provisional by code read. Test plan 0.3.221. `docs/06-reviews/AQP-534/combined.md`: two citations corrected (DL-467 to DL-468, DL-540 (A) to DL-541). Nothing committed. Recommended next agent: master, to grade DEF-170 and have the delivery lead asked (CLAUDE.md section 9 (3)).
- **Added 4 Dec (DL-543 applied, records only; section 6.6):** DEF-170 set to Sev-2 CONFIRMED (Jira AQP-536 comment 13924 and summary; GitHub #928 comment and title), path 1's Quoted start and line 234 added in `docs/07-qa/defects/DEF-170-*.md`. **DEF-171 logged** (Jira **AQP-537**, linked to AQP-536 and AQP-534 as Relates; GitHub **#929**; `docs/07-qa/defects/DEF-171-*.md`). Open Sev-2 is five. Test plan 0.3.222. Nothing committed. Recommended next agent: orchestrator, to put DL-543 (7) to the delivery lead as worded.
- **Added 4 Dec (DL-544 applied, records only; section 6.6):** DEF-171 regraded by path in `docs/07-qa/defects/DEF-171-*.md` (list A covered by the delivery lead's DL-543 (7) answer: Cancel approval, Remove price, Mark as quoted, estimate ignored while the box is open; list B not covered, "pending the delivery lead's answer to DL-544 (6)": Approve lost answer Sev-2 confirmed, Mark as quoted lost answer plus unlock or cancel Sev-2, Remove price plus recalculate and approve again Sev-2; Approve "Show the new figures" after an ignore Sev-3 provisional; Mark as quoted lost answer plus ignore Sev-2 covered). "Written acceptance" row filled. DEF-170: the delivery lead chose A (fix before G8, PR #930). Open Sev-2 stays five records. Test plan 0.3.223. Jira AQP-537 and GitHub #929 notes posted. Nothing committed. Recommended next agent: orchestrator, to put DL-544 (6) to the delivery lead as worded.
- **Added 4 Dec (DL-544 (6) answered, records only):** the delivery lead answered **B: accept all three** to DL-544 (6) (recorded by master as DL-545). **DEF-171 list B is accepted in writing for G8** (Approve after a lost answer plus an ignore, send-back or edit; Mark as quoted after a lost answer plus an unlock or approval-cancel; Remove price while recalculated and approved again), fixed in the first update by Fri 11 Dec with the other DEF-171 buttons. The "pending" marks are cleared in `docs/07-qa/defects/DEF-171-*.md` and the gating list above; **DEF-171 is an accepted known issue with the release-notes known-issue line (DL-545, master's corrected wording, which adds "changed") and no longer blocks QA's G8 accept.** Open Sev-2 records are still five on the count, of which DEF-171 is accepted and DEF-170 is being fixed. Test plan 0.3.224. Jira AQP-537 note posted. Nothing committed.
- Recommended next agent: developer (lane 3) for #912 and the seeder; ux-expert for DEF-166; orchestrator to put Appendix A to the delivery lead

---



## Appendix A. Checklists for the delivery lead and the rehearsal (invented data only)

**How to use these.** Every step uses made-up data: the people "Test Admin", "Test Lead" and "Test Engineer" with made-up e-mail addresses ending `@example.test`, a customer called "Test Customer 1", an estimate with parts you type yourself ("Base frame", "Side plate"), and numbers such as 10, 25 and 100. Never use a real customer, a real rate or a real person. Do each item on the **rehearsal install** of Fri 4 Dec (the Windows package of the release head, test plan 14.9), unless it says "tablet". Write for each item: date, device and browser (no names), result **PASS / FAIL**, and one line for a FAIL. A FAIL goes to QA the same day. A FAIL in item A1 to A4 is graded by QA and the delivery lead decides.

### A1. Parts tree: hand reading at three widths, legends at 100 % and 200 % (DEF-081 close-out; "pending, delivery lead / rehearsal")
Needs: Chrome or Edge on the rehearsal PC, signed in as the Test Lead, an estimate that has a Main Assembly, a Sub-Assembly under it, a Part and a Fastener (type them in).
1. Open the estimate. Make the browser window about **1366 px** wide (a full screen on the PC), then **about 768 px** (drag the window narrower, or use the browser's device toolbar), then **360 px**.
2. At each width, look at the parts tree. **Pass if:** each row has a small square tile with a symbol (the symbol is different for Main Assembly, Sub-Assembly, Part and Fastener); the row name is readable; the status symbol on the right is a check, a half circle or an empty circle; the open row has a darker background with a thick red bar at its left edge; the row toolbar (move, plus, minus) shows **under the name of the open row** and never floats over another row's name.
3. At 1366 px, press Ctrl and + until the page reads **100 %**, then **200 %**. Look at the two legends at the foot of the tree. **Pass if:** the four symbols for the kinds (Main Assembly, Sub-Assembly, Part or Sub-part, Fastener) each have their word next to them; the four status symbols each have their words ("All inputs entered", "Some inputs entered", "No inputs yet", "Missing inputs"); nothing is cut off or overlaps at 200 %; there is no sideways scroll of the whole page.
4. Tab through the tree with the keyboard. **Pass if:** a visible dark outline shows on each row and button you reach, and the toolbar buttons of the focused row are fully visible and not hidden under the bottom bar.

### A2. Tint and tile contrast (QA did the arithmetic; the eye check is yours)
QA computed the ratios from the design tokens (section 6.2 of the summary): every symbol on its tile is at least 5.7 to 1 (the rule is 3 to 1), and every status symbol is at least 4.4 to 1 on white and on the open row. The tile's own fill is only a hint; the symbol carries the kind. Part and Fastener tiles are nearly the same grey, by design.
1. At 100 % and at 200 % look at the four tiles and the four status symbols (A1 step 3). **Pass if:** you can tell Main Assembly, Sub-Assembly, Part and Fastener apart **by the symbol alone**, and each status symbol is clear on the white card and on the open (grey) row.
2. Turn on **Windows high contrast** (Settings, Accessibility, Contrast themes: "Aquatic" or "Desert") and reopen the estimate. **Pass if:** the tree rows, the tiles' symbols, the status symbols and the row outlines are all visible. Turn it off afterwards.

### A3. AQP-426 touch-drag on the workshop tablet (Tree width; "pending, delivery lead")
Needs: the workshop tablet (the device the customer will use), landscape, 1024 px or wider, signed in as the Test Lead on an estimate with at least 6 parts.
1. Find the thin grip between the parts tree and the form. **Put a finger on it and drag left, then right.** **Pass if:** the tree gets narrower and wider as the finger moves, the page does **not** scroll up or down while you drag, and the tree stops at a narrow limit and a wide limit.
2. Lift your finger. Reload the page. **Pass if:** the tree keeps the width you left it at.
3. Tap the **Tree width** button at the right of the tree's heading. Choose **Narrow**, then **Wide**, then **Standard**. **Pass if:** each choice applies at once with no dragging, and Standard returns to the first width.
4. Tap a part row, then drag the grip again. **Pass if:** the form beside the tree never gets squeezed below one card, and there is no sideways scroll.
5. Try to scroll the tree list with a finger on a **row** (not on the grip). **Pass if:** the list scrolls and the width does not change.

### A4. AQP-428 AC-13, the emergency Admin password command, once as administrator and once from a window that is NOT elevated (test plan 14.9 row P8; "pending, rehearsal")
Needs: the rehearsal PC, a Test Admin account, an elevated PowerShell window and an ordinary (not elevated) PowerShell window of the **same** Windows account. You type the temporary password yourself; QA never sees it.
1. **Elevated window.** Run the four README lines for the emergency command (the README chapter "If the Admin forgets their password"). It shows the Test Admin's name, asks you to type `RESET`, then asks for a temporary password twice. **Pass if:** it finishes with a "done" message and an exit code of 0.
2. Sign in as the Test Admin with the **old** password: **it must be refused.** Sign in with the **temporary** password: you must be forced to choose your own, and any session that was open before must have ended.
3. Open Audit (SCR-16) as the Test Admin. **Pass if:** there is **one** new entry "Password reset" whose label starts "System: server command (Windows account", with you as the actor.
4. **Non-elevated window.** Open an ordinary PowerShell (not "Run as administrator") and try the same four lines. **Pass if:** the command **never starts**: you see "access denied" (or the command is not found), you are **not** asked to type `RESET`, no new Audit entry appears, and the Test Admin's password and sessions are unchanged. Copy what each line printed into the record.

### A5. Excel desktop re-check (DL-529 C5; "the delivery lead passed it on 2 Dec; QA repeats"; pending, rehearsal P4a)
QA has Excel desktop on this PC but no running copy of the portal; the safest download is the one in P4a of the rehearsal. Use a **new** download from the rehearsal install (never an old file).
1. As the Test Lead open a calculated estimate (about 3 parts, one with a small invented picture) and press **Download .xlsx**. Open the file in **Excel desktop**.
2. **Pass if all of these hold:** (a) **no** "We found a problem with some content" prompt or repair question; (b) there are **two tabs**, "Quotation" and "With formulas", both styled: a dark red header row with white bold text, light grey borders, light grey stripes on alternate part rows, the Total Tool Cost row bold with a line above it; (c) the header labels can be read in full; (d) row 1 stays in place when you scroll down; (e) the picture shows in its cell and the cell is the same height as before; (f) on "With formulas" click a calculated cell: the formula shows in the formula bar; (g) the numbers, dates (dd/mm/yyyy), ₹ $ € formats and the order of the columns are as on the page; (h) Total Tool Cost matches the tile on the page.
3. **Any prompt, or any changed value, format or formula, is a Sev-2 under NFR-027 and the remedy is an immediate revert PR.** Tell QA the same hour.

### A6. DEF-164 on the installed app (a two-minute look; the code and the CI cases already pass)
1. Signed out, type the bare address of the portal followed by `/` and Enter. **Pass if:** you land on the sign-in page, sign in, and arrive on **My tasks** (Engineer) or **Task queue** (Lead, Admin) with no "being built" text at any point.
2. Click the Accucut logo at the top left. **Pass if:** you stay on the same landing page. There is no "Home" item in the side menu.

### A7. DEF-152 on a real iPhone or iPad (G8-C-DEF152-IOS, DL-482 (4)(c); "pending, delivery lead")
Steps E1 and E2 are in test plan 7.1 D (row G8-C-DEF152-IOS). Use Safari on the device, the Test Lead, an invented Prepared estimate, and write the device model, iOS version and Safari version. **If either step fails it is an open Sev-1** (typed text lost or the page cannot be left).

### A8. The rest of the rehearsal rows QA asked for (test plan 14.9; "pending, rehearsal")
- **P3a** a root folder owned by someone else: as a standard (non-admin) Windows user, create `C:\Accucut`; run `install.ps1` as administrator; it must stop with a message that the folder already exists and "Nothing was changed", with a non-zero exit code; then remove the folder (or use `-Root`) and install. Only on a machine with **no** real install.
- **P4b** the deploy lock: (a) a standard user and the `AccucutApp` service account get "access denied" opening `C:\Accucut\deploy.lock`; (b) an administrator's `update.ps1` runs normally; (c) while an update runs, a second install, update or restore must stop with "Another install, update or restore is running. Wait for it to finish. Nothing was changed." and change nothing.
- **P4c** the interrupted update and the README "P3009" section: read it from the README alone (is every command there, are the placeholders clearly placeholders, could a non-developer follow it?), then run `update.ps1` once more from the same package and check `deploy.lock` is gone afterwards.
- **AQP-355 mail check** (release plan "Install rehearsal checklist", MAIL-1 to MAIL-4; order and wording as ruled in DL-534 (5) and (6), which corrects the earlier text of this item). **Where the values go:** SMTP host, port, user name, password and sign-in mode are typed on the server, in `C:\Accucut\config\.env` (README, "After go-live", step 1), **not "in Settings"**. Settings holds only the sender name and address. The password is typed by the Admin and never written into any record. **Whose address:** "Send test e-mail" goes only to the **signed-in Admin's own address**. So, for the rehearsal, the rehearsal Admin's address is the customer's test mailbox. Type it at the PC only: it is never written into any file, Jira or GitHub (the one exception to the invented-address rule, DL-534 (6) (b)). The test Engineer who receives MAIL-4's assignment e-mail has a team-controlled mailbox, typed the same way. **Order, in three steps:**
  1. **(i) P5, P8 and P9 first, on the default install**, before any mail value is entered, with e-mail off.
  2. **(ii) MAIL-1 to MAIL-3 with e-mail still off.** MAIL-1: put the SMTP values in `.env` (`FEATURE_EMAIL` still off or absent), restart both services, and the Admin saves the sender name and address in Settings. MAIL-2: the Admin presses **Send test e-mail** (it works with e-mail off). MAIL-3: the Admin checks that the message is **in the inbox, not in junk**, from "Accucut RFQ Portal".
  3. **(iii) Then switch `FEATURE_EMAIL=on`** on web and worker, restart both, and **write down the time of the switch.** MAIL-4 runs on that: one assignment e-mail through the worker (DL-371 (5) (ii)) and one password reset by e-mail (DL-371 (5) (iii)). Record date, who, mode, port, and inbox or junk only (no address, host credential or password).
  **At go-live (DL-534 (4)):** e-mail goes on only after the **go-live server's own** test send reaches the inbox, because the delivery PC's network is not the server's. If that send fails, e-mail stays off and KG-2 applies as written.
### A9. Row toolbar on the Lead's tree (DEF-131 ED-32; "pending, delivery lead / rehearsal")
Signed in as the Test Lead, on the estimate from A1, a Prepared one, at 1366 px with a mouse. **Pass if:** (1) with the pointer outside the tree no row toolbar (move, plus, minus) is in view, not even on the open row; (2) pointing at a row shows that row's toolbar and no other, and moving the pointer slowly down five rows shows one toolbar at a time, with no row moving up or down as it appears; (3) Tab to a row shows its toolbar; (4) on the tablet with a finger the selected row shows its toolbar. **Fail if** a toolbar floats over a neighbouring row's name, rows shift when a toolbar appears, or two toolbars show at once. Add DEF-114, 135, 136, 137 and 138 to the A1 look: stage tiles numbered and not squeezed, the Part column showing the kind ("Main Assembly: ..."), the Lead's drop-down for Treatment / Color looking read-only (shaded, not white with a chevron).

- **Order matters** (ruled in DL-534 (5); it confirms QA's suggestion, section 10, issue 2): P5, P8 and P9 run **before** any mail value is entered and while e-mail has never been on; MAIL-1 to MAIL-3 run with e-mail still off; the switch to `FEATURE_EMAIL=on` comes only for MAIL-4, with its time written in the record. So G8-C-MAILOFF (e) is read before e-mail was ever on, and "e-mail was on" applies to MAIL-4 only.

### A10. DEF-168: where does the first Tab land after Send back? (fall-back to section 13; "pending, delivery lead, only if the CI probe is not run")
Use a Test Lead and a Prepared estimate with no approval (for example the one from A1 or A9, before it is approved; invented names only). Do it at 360, 768 and 1366 px (the browser's responsive mode is enough), one width at a time, with a fresh Prepared estimate each time (an estimate can be sent back only once while it is Prepared):
1. Open the estimate. Press **Send back to Engineer**, type "Test reason", press **Send back** in the dialog. Wait until the page shows the Draft.
2. **Do not click anything. Press Tab once.** Say in plain words where the highlight is: on the "Skip to main content" link or the top bar, or in the row of action buttons (Recalculate, Download and so on), or nowhere you can see.
3. **Pass:** the highlight is in the action buttons, on the control after where Send back was. **Fail (tell QA at once, it changes the grade):** the highlight is on "Skip to main content" or on the top bar, as if the page had just been opened.
4. The other path, once, at any width: open a new Prepared estimate in two windows. In window 1 press Send back and type a reason, but do not send. In window 2 press **Approve and lock**. In window 1 press Send back in the dialog. You see the "approved and locked" sentence and the page redrawn as Approved. Press Tab once and say where the highlight is, the same way.
