# G8 candidate: regression checklist and DL session sheet

Prepared by qa-engineer, 2026-12-28. The candidate was named the same day and the screen words and test names were checked against it. **C0 to C6 and C8 have results (2026-12-28); steps 0 and 1 of Part 2 are done. C7 and steps 2 to 63 are open and wait for the DL.**

**Candidate:** `c6b8a60c` (full SHA `c6b8a60c2c0eb76dde256859dc29f895fa3a98bc`): `master` after #1238 (AQP-689), #1239 (AQP-693), #1241 and #1242 (AQP-690).

**Master's rule:** DL-992. C1 to C3 are its points (1) to (3), C8 is points (4) and (6), and Part 2 is point (5).

**Baseline for the counts:** CI run 52243297049 on `7c49b989`.

## Part 1: regression checklist

### C0. Name the candidate

| Check | Evidence that counts |
|---|---|
| Full 40-digit SHA recorded | `git ls-remote origin refs/heads/master` at the time of naming |
| Only the expected changes | `git diff --stat 9ba739b0 c6b8a60c -- src prisma tests scripts .github`: DEF-244, AQP-693 and AQP-690 files only. `prisma` empty. Anything else is added to this checklist first |

### C1. CI on the candidate (workflow **CI**, event `push`, head = the candidate)

The only check that branch protection requires is **Stages 1 to 11**; every job below must still be green.

| Job | What to read in the log | Pass |
|---|---|---|
| `Stages 1 to 11` | Job conclusion | success |
| `Stages 1 to 11b`, stage 2 | secret scan | `no leaks found` |
| `Stages 1 to 11b`, stages 3, 4, 5, 7, 8, 9, 10 | data-file check, lint, type-check, audit, licences, build, migrations and drift | each step green; `found 0 vulnerabilities` |
| `Stages 1 to 11b`, stage 6 (unit) | `Test Files N passed` and `Tests N passed` | no failed, no skipped; at least 733 files and 15,595 tests |
| `Stages 1 to 11b`, stage 11 (unit and integration) | the second `Test Files` / `Tests` pair; the changed-code coverage step | no failed, no skipped; at least 951 files and 22,435 tests; coverage step green |
| `Stages 1 to 11b`, stage 11b | `JS budget:` line | `all 27 rows are within their limit` (more rows are fine if all are within) |
| Cost confidentiality (NFR-002), in stages 6 and 11 | the lines for `tests/security/canary-*.test.ts` | each file ticked |
| `Stage 12: E2E (shard 1 of 5)` to `(shard 5 of 5)` | the closing `passed`, `failed`, `flaky`, `skipped`, `did not run` lines of **each** shard; `canary-scan.spec.ts` lines | 0 failed, 0 did not run. Sum of passed at least 3,327; skipped 185 at baseline (explain any change). Every flaky case is listed by name; a new one gets a defect (the known one: `masters-customer-download.spec.ts` [tablet], DEF-247) |
| Workflow **Windows package**, job `Stage 13: Windows package` (same commit) | conclusion | success (supporting; not a required check) |

A green re-run does not remove a first-attempt failure: record both.

**Result: Pass** (CI run 52326147678 on `c6b8a60c`, attempt 1, read from the job logs).

* All seven jobs `success`, `Stages 1 to 11` included.
* Secret scan `no leaks found`; audit `found 0 vulnerabilities`; data-file check, lint, type-check, licences, build, migrations and drift green.
* Unit: 737 files, 15,664 tests passed. Unit and integration: 956 files, 22,511 tests passed. No failed or skipped test in either total.
* `JS budget: all 27 rows are within their limit`. Closest: `/masters/customers/[id]`, 326 bytes to spare.
* Cost confidentiality: `canary-estimate-builder` (7), `canary-masters` (15) and `canary-part-inputs` (7) ticked; `canary-scan.spec.ts` 27 cases ticked at each of the three widths.
* E2E, shards 1 to 5: 642, 701, 633, 682 and 687 passed = **3,345**; 185 skipped (as at baseline); 0 failed, 0 flaky, 0 did not run.
* The changed-code coverage step is **skipped on a push by design** (`ci.yml` runs it on pull requests only). It passed on the pull-request runs of #1238 (52238024097), #1239 (52308225684) and #1242 (52320306238).
* Windows package run 52326147538, `Stage 13: Windows package`: `success`.

### C2. One Nightly on the candidate

Start: `gh workflow run nightly.yml --ref master` while the `master` head is the candidate. If a documents-only commit has merged since, the run counts when `git diff --stat c6b8a60c <run head>` shows documents only. A newer Nightly on `master` (also the scheduled one) cancels a running one.

| Job | What to read | Pass |
|---|---|---|
| `Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)` | the summary tables "By engine" and "By project" | 0 failed in every row; flaky listed |
| `Capacity and latency (NFR-010, NFR-011)` | the line tables, `Result` column | every judged line `pass` (`reported` lines are not judged); no `BREACH:` |
| `Lighthouse reference run` | "Wi-Fi profile (pass or fail)" table | job green |
| same job [AQP-693] | "Customer list at 2,000 customers, Wi-Fi settings (report only)" | the table is there (not "not measured"). Copy LCP and TBT into the record; no limit applies |
| `Warm the Playwright cache` | conclusion | success |
| `CI feedback time` | `p95 of "Stages 1 to 11"` | **Red is expected** and is not a product failure (RISK-023; frozen until after G8). It makes the whole run show as failed, so judge the run job by job |

**Master's ruling, DL-994:** the Nightly counts as green when every job except `CI feedback time` concludes `success`. That job may be red only on its own threshold, with its p95 and median printed; no other job may be skipped, cancelled or re-run to green without both attempts recorded; and the G8 record carries RISK-023 with this run's reading.

**Result: Pass under DL-994** (Nightly run 52326201417 on `c6b8a60c`, attempt 1).

* Sweep, keyboard flows and browsers: `success`; 180 passed; 0 failed and 0 flaky in every engine and project row.
* Capacity and latency: `success`; 11 judged lines `pass`; no `fail`, no `BREACH:`.
* Lighthouse reference run: `success`. Customer list at 2,000 customers (report only): LCP 314 ms, TBT 7 ms.
* Warm the Playwright cache: `success`.
* `CI feedback time`: red on its threshold only, reading printed: **p95 37 m 01 s** against 10 m, **median 30 m 39 s** (6 runs, fewer than the 20 it asks for). RISK-023, to be carried in the G8 record.
* No job skipped, cancelled or re-run.

### C3. NFR-033 on the candidate (the orchestrator triggers it)

`gh workflow run nfr033-perf.yml -f ref=<full SHA> -f record_head=<full SHA>`, with the full SHA from the top (leave `dry_run` off).

| What to read (job `NFR-033 revert and preview speed check`, job summary and log) | Pass |
|---|---|
| `Class (declared before the start):` | `OF RECORD (the record head itself)` |
| `Revert (NFR-033 a):` | `reading of record`, p95 at most 5,000 ms |
| `Revert preview (NFR-033 b):` | `reading of record`, p95 at most 2,000 ms |
| Report `NFR-033 revert with 101 materials removed` (log) | p95 at most 5,000 ms |
| Report `NFR-033 revert preview with 101 materials removed` (log) | p95 at most 2,000 ms |

A MISS fails. A VOID or "not started" is no reading: record it and start again. Earlier readings, for comparison only (run 52238052676): 1,201 and 455 ms; with 101 removed, 1,399 and 453 ms.

**Result: Pass** (NFR-033 run 52326207904, attempt 1). Class: `OF RECORD (the record head itself)`.

| Reading | p95 | max | limit |
|---|---|---|---|
| Revert (NFR-033 a) | 1,266.3 ms | 1,427.2 ms | 5,000 ms |
| Revert preview (NFR-033 b) | 407.7 ms | 645.0 ms | 2,000 ms |
| Revert with 101 materials removed | 1,409.2 ms | 1,576.6 ms | 5,000 ms |
| Revert preview with 101 materials removed | 419.7 ms | 434.1 ms | 2,000 ms |

This is the reading on the CI runner, not on the real host (RISK-067).

### C4. DEF-244 (AQP-689) verification

| Check | Evidence that counts (candidate's `Stages 1 to 11b` log) | Pass |
|---|---|---|
| Counts unchanged | `tests/integration/config/revert-preview-estimate-counts.test.ts` and `checkpoint-revert-preview.test.ts` | ticked, 15 and 14 tests or more, none skipped |
| Many removed materials | `checkpoint-revert-preview-volume.test.ts` and `checkpoint-revert-masters.test.ts` | ticked, 4 and 44 tests or more, none skipped |
| Tests only added to | `git diff 9ba739b0 c6b8a60c -- tests/integration/config tests/perf` | no removed lines (checked on `c6b8a60c`: true) |
| Speed | C3, the two "101 materials removed" lines | within limits |

All four hold: DEF-244 is verified. The limit of this evidence: the speed is measured at 101 removed materials; the larger cases (1,000 in the preview, 20,000 in the revert count) are only shown not to time out, by the integration tests.

**Result: Pass, DEF-244 verified on `c6b8a60c`.** In CI run 52326147678: `revert-preview-estimate-counts.test.ts` 15, `checkpoint-revert-preview.test.ts` 14, `checkpoint-revert-preview-volume.test.ts` 4 and `checkpoint-revert-masters.test.ts` 44 tests ticked, none skipped; no line removed from `tests/integration/config` or `tests/perf` since `9ba739b0`; speed as in C3. The limit stated above still holds.

### C5. Post-merge check: AQP-693 (paging and merged cells)

| Check | Evidence that counts | Pass |
|---|---|---|
| The A1:B1 case is in the candidate | `git show c6b8a60c:tests/unit/read-customer-workbook.test.ts`: "refuses a merge across the heading row that starts in S.No and hides the Customer Code heading" expects `merged('A1:B1')` | present |
| The A1:A3 case is in the candidate | same file: the row "only down S.No from the heading row", `A1:A3`, under "reads a workbook with a merge %s as it reads it without" | present |
| Both ran | `Stages 1 to 11b` log, the line for `tests/unit/read-customer-workbook.test.ts` | ticked, no failed or skipped |
| Paging and result-not-shown | same log: `tests/unit/customer-list-paging.test.ts`, `paged.test.ts`, `customer-import-result-not-shown.test.ts` | ticked, none skipped |
| Paging on the three widths | E2E shard logs: the `customers.spec.ts` case titled `the first 50 and "Show 50 more"; ...` | ticked for [desktop], [tablet] and [mobile] |
| Screen | DL steps 29, 35, 47a to 47c, 59a, 59b | pass |

"Result not shown" (the import is saved but its result screen does not load) is **left to the automated test**. By hand it needs developer tools that block script files between the password and the result; QA has not tried that and does not put it on the DL's sheet.

**Result: automated checks Pass; the screen check (DL steps) is open.** In CI run 52326147678: `read-customer-workbook.test.ts` 46 tests (with the A1:B1 and A1:A3 cases, present in the candidate's file), `customer-list-paging.test.ts` 9, `paged.test.ts` 7 and `customer-import-result-not-shown.test.ts` 4 ticked, none skipped; the `Show 50 more` case in `customers.spec.ts` ticked for [desktop], [tablet] and [mobile].

### C6. Post-merge check: AQP-690 (checkpoint words) [AQP-690]

| Check | Evidence that counts | Pass |
|---|---|---|
| Page description | candidate `checkpoints-texts.ts`: "Save the configuration (fields and formulas) and the master data under a name, and go back to them later. Checkpoints never touch estimate data." | exact |
| Card term | candidate `checkpoints-screen.tsx`: `Configuration version` | exact |
| Gone checkpoint (Restore, and Delete permanently) | dialog closes; warning above the list `Checkpoint "<name>" is no longer in Deleted checkpoints.` and `It may already have been restored, or removed, in another window. The list is up to date.` Tests: `config-deleted-checkpoints-gone.test.ts` (both actions); E2E `checkpoints-deleted.spec.ts` and `checkpoints-purge.spec.ts`, "a checkpoint that is no longer in Deleted checkpoints (404) closes the dialog ..." | both pass |
| Browser tab title and a save with no answer (DEF-250) | tab `Checkpoints · Accucut RFQ Portal`; alert `The portal did not answer.` with `It is not known whether the checkpoint was saved. Look at the list before you try again.` E2E `checkpoints.spec.ts`, "DEF-250: the tab is named ..." | pass |
| "No answer" on Restore and Delete permanently | `It is not known whether the checkpoint was restored.` (and `was deleted permanently.`) `Look at Deleted checkpoints and the list before you try again.` E2E "a lost answer says in the dialog ..." in `checkpoints-deleted.spec.ts` and `checkpoints-purge.spec.ts`; not by hand | pass |
| Tests ran | `config-checkpoints-screen.test.ts`, `config-deleted-checkpoints-screen.test.ts`, `config-purge-checkpoint-screen.test.ts`, `config-deleted-checkpoints-gone.test.ts`; `checkpoints.spec.ts`, `checkpoints-deleted.spec.ts`, `checkpoints-purge.spec.ts` at three widths | ticked, none skipped |
| Screen | DL steps 3 and 25a | pass |

The page's meta description on `c6b8a60c` equals the one in the mock-up `SCR-21.html` (checked).

**Result: automated checks Pass; the screen check (DL steps 3 and 25a) is open.** In CI run 52326147678: `config-checkpoints-screen.test.ts` 22, `config-deleted-checkpoints-screen.test.ts` 27, `config-purge-checkpoint-screen.test.ts` 19 and `config-deleted-checkpoints-gone.test.ts` 12 tests ticked, none skipped. At each of the three widths the "gone", "lost answer" and "DEF-250: the tab is named" cases are ticked, and all cases of `checkpoints.spec.ts` (22), `checkpoints-deleted.spec.ts` (13) and `checkpoints-purge.spec.ts` (11) ran and passed. The source words were checked against the candidate before the run.

### C7. Defects and hand checks

| Check | Pass |
|---|---|
| Jira re-read: open Sev-1 | none |
| Jira re-read: open Sev-2 | only those carried on the DL's word (DEF-087, DEF-163, to KG-12); DEF-244 closed after C4; DEF-173 closed |
| Part 2 below, on the deployed candidate | every row Pass |

### C8. Hosted preview and records (DL-992 (4) and (6))

| Check | Evidence that counts | Pass |
|---|---|---|
| Preview updated to the candidate | DL step 1: the deployment's commit | the candidate |
| Migration pre-flight | DL step 1: the pre-deploy log line `migrate-preflight: no other session holds a table lock; the migrations may start.` | present |
| SHA written | full SHA in both QA reports, the release notes and both sheet placeholders | done |

**Result: CONFIRMED, the hosted preview runs `c6b8a60c`** (the DL's sync report, relayed by the coordinator on 2026-12-28; QA did not look at the preview).

* **Active deploy:** its commit message reads "AQP-690: DEF-245 checkpoint texts match the SCR-21 mock-up, gone and no-answer states (incl. DEF-250) (#…". Status: "Deployment successful". That text is the squash subject of #1242, which is `c6b8a60c`, the `master` head at the freeze. The DL reported the message, not the SHA.
* **Deploy log:** "No pending migrations to apply".
* **Migration pre-flight: passed, read by the DL** in the pre-deploy log of the active deploy of `c6b8a60c` (relayed by the coordinator on 2026-12-28), word for word: `migrate-preflight: no other session holds a table lock; the migrations may start.` **This meets RR-243 (a).** (The first sync report did not quote the line.)
* **SHA written:** in both QA reports, at step 1 of the sheets and in the release notes (`5c3636b5`).

### Record

| Item | Run or SHA | Result |
|---|---|---|
| C0 candidate | `c6b8a60c` | Pass (checked 2026-12-28): `prisma` unchanged; since `9ba739b0` only #1238, #1239 and #1242 change code |
| C1 CI | run 52326147678 | Pass: unit 15,664; unit and integration 22,511; E2E 3,345 passed, 185 skipped, 0 failed, 0 flaky |
| C1 Windows package | run 52326147538 | Pass |
| C2 Nightly | run 52326201417 | Pass under DL-994; `CI feedback time` red (p95 37 m 01 s, median 30 m 39 s), RISK-023 |
| C3 NFR-033 | run 52326207904 | Pass, of record: revert p95 1,266.3 ms, preview p95 407.7 ms |
| C4 DEF-244 | `c6b8a60c` | Verified: preview with 101 removed p95 419.7 ms |
| C5 AQP-693 | run 52326147678 | Automated Pass; DL steps open |
| C6 AQP-690 | run 52326147678 | Automated Pass; DL steps open |
| C7 defects and DL session | | |
| C8 preview and records | `c6b8a60c` | Pass: preview CONFIRMED; pre-flight line read by the DL (RR-243 (a) met); SHA written in all places |

## Part 2: the DL session sheet (one sitting, steps 0 to 63)

**Do not start until the G8 candidate is deployed to the hosted preview.** This sheet replaces the two appendices in the CR-03 and CR-04 reports for the sitting; their step numbers are unchanged, and new steps carry a letter (25a, 47a, 59a).

**Total time: about 2 hours** (an estimate): step 1, 5 minutes; R-2 (steps 2 to 14), 25 minutes; R-3 and the two-tab check (steps 15 to 25b), 20 minutes; customer list (steps 26 to 63), 65 minutes. A good place for a break is after step 25b.

**Why this order:** the revert checks come first, so that their counts are not disturbed by the customer import. The paging check comes after step 59, which puts the 186 customers in.

**Afterwards, 186 invented ZQ customers stay on the preview.**

### Step 0: the database version

**0.** **Done.** `SHOW server_version;` gave **18.7** (run by the DL on the hosted preview, 2026-12-28). Nothing to do.

### Step 1: check the version

**1.** In the hosting dashboard, open the latest deployment of the hosted preview and read the **commit** it was built from. The About page always says "Version No: 1.0", so it cannot be used. It must be the G8 candidate: `c6b8a60c` (a dashboard may show only the first seven characters, `c6b8a60`). A later commit counts only if the orchestrator confirms that only documents differ. With any other commit, stop and tell the orchestrator. Do not send the site address.

In the same deployment, open the **pre-deploy log**. You should see the line: **migrate-preflight: no other session holds a table lock; the migrations may start.** If it is not there, tell the orchestrator before you go on.

Commit you saw: **CONFIRMED `c6b8a60c`**, identified by the deploy's commit message (the #1242 subject), "Deployment successful"   Pre-flight line seen: **yes, read by the DL:** `migrate-preflight: no other session holds a table lock; the migrations may start.` (RR-243 (a) met)   Date: **2026-12-28**

### Before you start

* You need the Admin sign-in, a computer with Excel (saving `.xlsx`), Firefox for step 55, an iPhone with Safari for steps 16 to 24, and a stopwatch (the iPhone's will do).
* Ask everyone else not to change rates, materials, lists, customers or fields while you work.
* **Use only the invented data written here. Do not open or use your real customer list.**
* The customer steps change only customers whose short names start with **ZT** or **ZQ**. If ZT customers are left from an earlier run, type **ZU** wherever this sheet says ZT, and **ZR** wherever it says ZQ.
* The Customers list shows 50 at a time. **To find a ZT customer, type ZT in Search.**
* A file you download holds **every** customer on the preview. Keep it on your computer, do not send it to anyone, and delete it at the end. Take pictures of invented rows only.
* Five wrong passwords in a row lock every password box for 15 minutes. You type one wrong password, in step 38, on purpose.
* A **checkpoint** is a saved copy of the set-up (fields and formulas) and the price lists. **Revert** goes back to it.
* If something differs from "You should see", mark **Fail**, write what you saw, take a picture, and tell the orchestrator. Then do the tidy-up if you can.

### R-2: a revert that changes a formula (computer)

Finish all the steps, including the tidy-up.

2. Open **Materials and lists**. Add a material: Material in Drawing **AT R2 Steel**, Price per kg **100**. Put 1 in any other box the form insists on.
   You should see: it is in the list.
3. Open **Checkpoints**.
   You should see, under the page title: **Save the configuration (fields and formulas) and the master data under a name, and go back to them later. Checkpoints never touch estimate data.** [AQP-690]
   The browser tab reads **Checkpoints · Accucut RFQ Portal** (a narrow tab cuts the end off; it must not say "and versions"). [AQP-690]
   In the Current configuration card you should see **Configuration version** [AQP-690]. Write that number (call it V): ______. Type **AT R2 Before** and press **Save checkpoint** (press **Save anyway** if asked).
   You should see: it is saved, marked **Current**, with no Revert button.
4. Find an old checkpoint (saved before 27/12/2026, or **Original configuration**). Press **Revert** on it. **Do not type the password.**
   You should see: **Nothing to revert**. Press **Back to the list**. Write its name (call it OLD): ______
   If it shows something else, try another. If none says "Nothing to revert", use one that shows **Configuration only: master data is not changed.** and press **Keep the current state**.
5. Open **Fields and formulas**, find **AL Cutting Cost** (or another calculated field) and press **Edit formula**. Write the formula exactly as it is: ______. Type ** + 0** at the end. This adds nothing to any price. Press **Save formula**, type your password, press **Save formula**.
   You should see: the formula is saved.
6. Open **Checkpoints**.
   You should see: Configuration version is **V+1**. AT R2 Before is no longer Current and has a **Revert** button.
7. Press **Revert** on OLD.
   You should see: the title **Revert to "OLD"?**, the note **Configuration only: master data is not changed.**, no table of counts, and a password box.
   Type your password and press **Revert**.
   You should see: **Reverted to "OLD". The configuration is now version** V+2, with **Undo this revert** and no counts. No checkpoint is marked Current. A new **Automatic** checkpoint, **Before revert to 'OLD'** with date and time, is in the list. On Fields and formulas the formula no longer ends with + 0. AT R2 Steel still costs 100.
8. In Checkpoints, press **Revert** on OLD again.
   You should see: **Nothing to revert**, saying there is no master data to restore either. Press **Back to the list**.
9. In Materials and lists, change the price of AT R2 Steel to **175**. In Checkpoints, press **Revert** on the Automatic checkpoint from step 7.
   You should see: the window says the fields and formulas **and the master data** go back; version V+1 is copied as a new version V+3; the counts show **Materials: Changed 1, Added 0, Removed 0** and 0 in the other rows; no prices.
   Type your password and press **Revert**.
   You should see: a green message with version **V+3**. The formula ends with + 0 again. AT R2 Steel costs **100**.
10. Change the price of AT R2 Steel to **150**. In Checkpoints, press **Revert** on **AT R2 Before**.
   You should see: version V is copied as a new version V+4; **Materials: Changed 1**.
   Type your password and press **Revert**.
   You should see: **Reverted to "AT R2 Before". The configuration is now version** V+4, "Materials: 1 changed, 0 added, 0 removed" and **Estimates are unchanged.** AT R2 Before is **not** marked Current: that is expected, because the version number moved on. Stay on this page.
11. Undo: press **Undo this revert** in the green message (if it is gone, press **Revert** on the newest Automatic checkpoint, **Before revert to 'AT R2 Before'**). Type your password and press **Revert**.
    You should see: version **V+5**. The price of AT R2 Steel is **150** and the formula ends with + 0 again.
12. Open **Audit log**.
    You should see: four **Checkpoint revert** entries from today (steps 7, 9, 10 and 11).

**Tidy up**

13. In Checkpoints, press **Revert** on **AT R2 Before**, type your password and confirm.
    You should see: version V+6. The formula is exactly what you wrote in step 5. AT R2 Steel costs 100.
14. Delete the material **AT R2 Steel**. Then delete the checkpoint AT R2 Before and the Automatic ones made today in these steps. Leave all others.

### R-3: the windows on an iPhone, with the keyboard open

15. In **Checkpoints**, save **AT Phone A** (press **Save anyway** if asked). Then in **Materials and lists** add **AT Phone Steel**, Price per kg **100** (1 in any other required box).
16. On the iPhone, in Safari, sign in as Admin, open the menu and choose **Checkpoints**.
   You should see: one card for each checkpoint, with **Revert** and **Delete** written as words. Nothing runs off the side.
17. Tap **Revert** on AT Phone A.
   You should see: the title **Revert to "AT Phone A"?** and counts with **Materials: Removed 1**.
18. Tap the **Your password** box so that the keyboard opens. Type nothing. Swipe up and down inside the window.
   You should see: the whole window can be read, and the password box, **Revert** and **Keep the current state** can all be reached with the keyboard open.
19. Tap **Keep the current state**.
   You should see: the window closes and nothing changed.
20. Tap **Delete** on AT Phone A, tap the password box, and swipe inside the window.
   You should see: **Delete checkpoint** and **Keep checkpoint** can both be reached. Tap **Keep checkpoint**. AT Phone A is still in the list.
21. Tap **Delete** again, type your password, and tap **Delete checkpoint** with the keyboard still open.
   You should see: **Checkpoint "AT Phone A" deleted.**
22. Tap **Deleted checkpoints**.
   You should see: one card for each, with **Restore** and **Delete permanently** easy to tap. Nothing runs off the side.
23. On **AT Phone A** only, tap **Delete permanently**, tap the password box, swipe. **Do not type the password.**
   You should see: **Delete permanently** and **Keep it in Deleted checkpoints** can both be reached. Tap **Keep it in Deleted checkpoints**. It is still there.
24. Tap **Restore** on AT Phone A, type your password, tap **Restore checkpoint**.
    You should see: **Checkpoint "AT Phone A" restored.**
25. Tidy up: delete the material **AT Phone Steel**, then delete the checkpoint AT Phone A.

**A checkpoint that is already gone (computer, two browser tabs) [AQP-690]**

25a. On the computer, open **Checkpoints**, then **Deleted checkpoints**. Right-click the browser tab and choose **Duplicate**, so two tabs show the same list. In the **first** tab press **Restore** on **AT Phone A**, type your password and press **Restore checkpoint**. Then go to the **second** tab, **do not reload it**, press **Restore** on AT Phone A, type your password and press **Restore checkpoint**.
    You should see in the second tab: the window closes, and a warning on the page reads **Checkpoint "AT Phone A" is no longer in Deleted checkpoints.** with **It may already have been restored, or removed, in another window. The list is up to date.** AT Phone A is not in the list.
25b. Tidy up: in the first tab, open **Checkpoints** and delete **AT Phone A** again (your password). Close the second tab.

If a button cannot be reached (steps 16 to 24): mark Fail, then tap **Done** on the keyboard and write whether you can reach it then. Also write it down if the page zooms in when you tap the box and stays zoomed.

### Part A: the customer page and editing

**26.** Sign in as Admin. Open **Customers**.
You should see: the columns **Customer, Short name, Phone, E-mail, Rates**, and the buttons **Download the current list**, **Import from Excel** and **Add customer**.

**27.** Press **Add customer**. Type only Short name **ZTSAME** and Customer name **ZT Same Traders**. Press **Save customer**.
You should see: **ZT Same Traders was added. Every rate starts at the current default. The change is in the audit log.** Every other detail reads **Not entered**.

**28.** Go back to **Customers** and press **Add customer** again. Type Short name **ZTCHANGE**, Customer name **ZT Change Works**, State **Example State**, E-mail **change@example.test**, Pincode **60001**. Click into another box.
You should see under Pincode: **This is not 6 digits. It will be saved as typed.**
Now empty the Pincode box. Enter two phone numbers, **+99 555 0167** and **+99 555 0168** (press **Add phone number** for each new box). Press **Save customer**.
You should see: saved, with **Phone numbers (2)**.

**29.** Press **Edit customer**.
You should see by the phone numbers: **Up to 10 phone numbers. They are the Mobile column of your Excel list. Nothing is saved until you save the customer.** [AQP-693]
Type Customer type **Primary**. Press the remove button of phone number 2.
You should see: a dashed row **Phone number 2, +99 555 0168, will be removed when you save.** with **Undo**.
Press **Undo**, then remove number 2 again. Press **Add phone number** and type **+99 555 0169**. Press **Save customer**.
You should see: **ZT Change Works was saved.** Customer type **Primary**; numbers **+99 555 0167** and **+99 555 0169** only.

**30.** Press **Edit customer**, change Short name to **ZTCHANGE2** and press **Save customer**.
You should see: **Change the short name from ZTCHANGE to ZTCHANGE2?** Press **Keep editing**. Then press **Cancel**, and in **Leave without saving?** press **Leave without saving**. The short name is still **ZTCHANGE**.

### Part B: make the small Excel file

**31.** In Excel, open a new empty workbook. Rename the sheet tab to **Customer Master**.

**32.** Select the whole of column **G** and column **I**, and set their format to **Text**. Do this before typing, or Excel spoils the phone numbers.

**33.** In row 1, columns A to K, type these 11 headings:
`S.No` | `Customer Code` | `Customer Name` | `Customer Type` | `Address` | `State` | `Pincode` | `Country` | `Mobile` | `Email` | `GSTIN`

**34.** Type these six rows. A dash means leave the cell empty. Save as an **Excel Workbook (.xlsx)** named `zt-customers.xlsx`, then close it.

| A S.No | B Code | C Name | D Type | E Address | F State | G Pincode | H Country | I Mobile | J Email | K GSTIN |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ZTSAME | ZT Same Traders | - | - | - | - | - | - | - | - |
| 2 | ZTCHANGE | ZT Change Works | Dealer | - | Example State | - | - | +99 555 0167 | - | - |
| 3 | ZTALPHA | ZT Alpha Pumps | Primary | 1 Example Street | Example State | 600001 | India | +99 555 0160 | alpha@example.test | - |
| 4 | ZTBETA | ZT Beta Valves | - | - | - | - | - | +99 555 0161, +99 555 0162 | beta@example.test | - |
| 5 | ZTGAMMA | ZT Gamma Tools | - | - | - | 60001 | India | +99 555 0163 | gamma@example.test | - |
| 6 | ZTBAD | - | - | - | - | - | - | +99 555 0164 | - | - |

### Part C: import

**35.** In **Customers**, press **Import from Excel**. Open **What the file must look like**.
You should see in that text: **Cells must not be merged.** [AQP-693]
Then press **Choose file**, pick `zt-customers.xlsx`, press **Preview import**. If nothing appears after 30 seconds, write that down, reload the page and try again.
You should see: **Check the preview**, with **Rows in the file 6, To add 3, To update 1, To restore 0, No change 1, Problem rows, skipped 1**. Messages say that **1 field will be cleared on 1 customer**, **1 phone number will be removed from 1 customer**, **1 problem row will be skipped**, and **1 row has a warning**.

**36.** Look at each tab. You should see:
* **To update:** ZT Change Works; Customer Type **Primary** to **Dealer**; the e-mail marked **Will be cleared**; **+99 555 0169** marked **Will be removed**.
* **To add:** ZT Alpha, ZT Beta (two numbers), ZT Gamma.
* **Problems:** row 7, ZTBAD, **Customer Name is empty.**
* **Warnings:** ZT Gamma, **Pincode is not 6 digits. It is imported as typed.**
* **No change:** ZT Same Traders.

**37.** In the card **Download the current list first**, press **Download the current list**.
You should see: a file `Customer-Master-<date>-<time>.xlsx` downloads and the card says it was downloaded. Note its name: ______

**38.** Look at the bottom bar: **Import 4 customers** cannot be pressed yet (**Tick the box to continue.**). Tick **I have checked the 1 field and 1 phone number that will be cleared or removed.** Press **Import 4 customers**. In **Confirm the import with your password**, type a **wrong** password and press **Import 4 customers**.
You should see: **That password is not correct. Try again.** Nothing is saved.

**39.** Type the right password and press **Import 4 customers**.
You should see: **Import finished. 1 row was skipped.** and **4 customers were saved: 3 added, 1 updated and 0 brought back. 1 customer already matched the file.** Lower down: **Customers added (3)** with ZTALPHA, ZTBETA and ZTGAMMA, the table **Applied and previewed** with matching figures, and **If this import was wrong**, naming the file of step 37.

**40.** Open **Customers**, type **ZT** in Search, and open **ZT Alpha Pumps**.
You should see: **Added by an import on** (today's date) **at** (the time), and all its details.
Open **ZT Change Works**. You should see: Type **Dealer**, State **Example State**, E-mail **Not entered**, one number **+99 555 0167**, and no "import" message.

**41.** Open **ZT Alpha Pumps** again, press **Edit customer**, change Customer type to **Secondary**, press **Save customer**.
You should see: it is saved, and the **Added by an import** message is gone.

**42.** Open **Audit log**.
You should see: today's entries, among them **Customer import** and **Customer download**. None of the customer entries shows a phone number, an e-mail address or a street address.

### Part D: a deleted customer comes back

**43.** In **Customers**, press **Delete** on **ZT Beta Valves**, then **Delete customer**.
You should see: **ZT Beta Valves was deleted. The change is in the audit log.**

**44.** **Wait one minute** (the portal skips a row changed in the 30 seconds before a preview). Then **Import from Excel**, choose `zt-customers.xlsx`, press **Preview import**.
You should see: **To add 0, To update 1, To restore 1, No change 3, Problem rows 1**. Under **To restore**: ZT Beta Valves, **Deleted customer, comes back**. Under **To update**: ZT Alpha, Customer Type **Secondary** to **Primary**. There is **no** tick box.

**45.** Press **Import 2 customers**, type your password and confirm.
You should see: **2 customers were saved: 0 added, 1 updated and 1 brought back. 3 customers already matched the file.**

**46.** Open **ZT Beta Valves**.
You should see: **Brought back by an import on** (today) and both phone numbers.

### Part E: a bad file is refused

**47.** Copy `zt-customers.xlsx` to `zt-bad.xlsx`. In the copy, change the heading **Mobile** to **Phone** and save. In the portal, **Import from Excel**, choose `zt-bad.xlsx`, press **Preview import**.
You should see: **This file cannot be imported.** It names the missing column **Mobile** and says **No customer was read and nothing was changed.** There are the buttons **Choose another file** and **Download the current list**, and no Import button.

**Merged cells [AQP-693].** Make each file from a fresh copy of `zt-customers.xlsx`. To merge, select the cells and press **Home, Merge & Center**. If Excel warns that only one value is kept, press **OK**.

**47a.** In the copy `zt-merged-data.xlsx`, merge **E4 and F4**, save and close. **Import from Excel**, choose it, press **Preview import**.
You should see: **This file cannot be imported.** and **The sheet "Customer Master" has merged cells: E4 to F4. Unmerge them in Excel (Home, Merge & Center, Unmerge Cells). Only the first cell keeps the value, so type it into the other cells that need it, because an empty cell clears that field. Save the file and choose it again. No customer was read and nothing was changed.** There are the buttons **Choose another file** and **Download the current list**, and no Import button.

**47b.** In the copy `zt-merged-heading.xlsx`, merge **A1 and B1** (the headings S.No and Customer Code), save, and preview it the same way.
You should see: the same refusal naming **A1 to B1**. It must **not** say that a heading is missing.

**47c.** In the copy `zt-merged-sno.xlsx`, merge **A1 to A3** (down the S.No column only), save, and preview it the same way.
You should see: the file is **read**, not refused: **To add 0, To update 0, To restore 0, No change 5, Problem rows 1**. Do **not** import anything; go back to **Customers**.

### Part F: the download

**48.** In **Customers**, press **Download the current list**.
You should see: the file downloads, with a message that it was downloaded and how many active customers it holds.

**49.** Open the file in Excel. **Do not type in it and do not save it.**
You should see: one sheet **Customer Master**; the 11 headings in A to K with white bold letters on a dark blue-grey row; your five ZT customers; ZT Beta's Mobile cell **+99 555 0161, +99 555 0162**; ZT Change's Email cell empty; **no rate column**. Close it without saving.

**50.** **Import from Excel**, choose the file you have just downloaded, press **Preview import**.
You should see: **Nothing to import.** If you see anything else, do **not** import: write the counts shown (numbers only) and press **Cancel import**. Mark **Fail** if anything is to be added, updated or restored. Problem rows that are not ZT rows can come from older data on the preview: write their number and mark it for us to look at.

### Part G: an Engineer sees no rates and no customer list

**51.** As Admin, open **ZT Alpha Pumps** and copy the address from the browser. Open a **private window** and sign in as an Engineer test account. If there is none: as Admin open **Users**, **Add user**, Name **ZT Test Engineer**, E-mail **zt.engineer@example.test**, Role **Engineer**, and a First password of your choice; then sign in with it and set a new password.
You should see: the Engineer's menu has **no Customers** and **no Process master**.

**52.** In the private window, open these one after another: the address you copied; then the site address followed by `/masters/customers`, `/masters/customers/import` and `/masters/process`.
You should see each time: **You do not have access to this page**.

**53.** Open the site address followed by `/api/v1/customers/export`.
You should see: a short refusal message. **No file downloads.**

**54.** Open **My tasks** and open a task, if there is one.
You should see: no rate, no price per kg, no cost, and no customer phone or e-mail. Close the private window.

### Part H: Firefox

**55.** In **Firefox**, sign in as Admin, open **ZT Alpha Pumps** and press **Edit customer**. Change nothing. Hold the mouse button down on **Add phone number**, then slide the pointer off before letting go. Do the same on **Save customer** and on **Cancel**.
You should see: each button changes its look while held, as in your usual browser. Then press **Cancel**.

### Part I: how fast is it? (the import speed target)

The target (NFR-037): an import of up to 2,000 rows is checked and saved within 10 seconds. Use a phone stopwatch.

**56.** Make a large file. Open `zt-customers.xlsx`, delete rows 2 to 7 (keep the headings) and save it as `zq-timing-2000.xlsx`. In row 2 type: A **1**, B **ZQ0001**, C **ZQ Timing 0001**, D **Primary**, E **1 Example Street**, F **Example State**, G **600001**, H **India**, I **+99 555 0160**, J **timing@example.test**, K empty. Select cells B2 and C2 together and drag the small square at their bottom right corner down to row 2001. Then select D2 to J2001 and press **Ctrl+D**, which copies row 2 down.
You should see in row 2001: **ZQ2000**, **ZQ Timing 2000**, and the same phone and e-mail as row 2. Save.

**57.** Time the check of the large file. **This saves nothing: do not confirm it.** In **Import from Excel**, choose `zq-timing-2000.xlsx`. Start the stopwatch as you press **Preview import**. Stop it when **Check the preview** and its counts appear.
You should see: **Rows in the file 2000, To add 2000**, within **10 seconds**. Then press **Cancel import**.
Seconds: ______   Rows: 2000   File size Windows shows: ______ KB

**58.** Make the smaller file. In `zq-timing-2000.xlsx`, delete rows 188 to 2001, so that 186 customers are left (the size of a first import). Save it as `zq-timing-186.xlsx`.

**59.** Time the **Confirm**. Choose `zq-timing-186.xlsx` and press **Preview import**. You should see **Rows in the file 186, To add 186**. Press **Import 186 customers** and type your password in the window, but do not press the window's button yet. Get the stopwatch ready. Press the window's **Import 186 customers** button and start the stopwatch at the same moment. Stop it when **Import finished.** appears.
You should see: **186 customers were saved: 186 added, 0 updated and 0 brought back.** within **10 seconds**. The requirements set 5 seconds for a file of this size, so write the exact number; QA compares it with both.
Seconds: ______   Rows: 186   File size Windows shows: ______ KB

If you can open the deployment's log, also copy the `ms` number (only that) from the lines **customer import preview timing** and **customer import confirm timing**. It is the server's own time.

**Fifty at a time [AQP-693]** (the 186 customers of step 59 make this possible)

**59a.** Open **Customers**. You should see at most 50 customers, and under them **Show 50 more** and **Showing 50 of ___ customers.** Write the total: ______ (at least 191).
Now type **ZQ Timing** in Search. You should see: **Showing 50 of 186 customers.** Press **Show 50 more**: **Showing 100 of 186 customers.** Press it again: **Showing 150 of 186 customers.** and the button now reads **Show 36 more**. Press it.
You should see: **Showing 186 of 186 customers.** and no button.

**59b.** Change the search to **ZQ Timing 0186**. You should see that one customer, with no button and no count line, although it is far past the first 50. Clear the search box.
You should see: 50 customers again and **Showing 50 of ___ customers.** with the total of step 59a.

### Tidy up

**60.** In **Customers**, type **ZT** in Search and delete **ZT Same Traders**, **ZT Change Works**, **ZT Alpha Pumps**, **ZT Beta Valves** and **ZT Gamma Tools**.

**61.** **The 186 ZQ customers stay on the preview.** Do not delete them. They are invented test data.

**62.** If you made **ZT Test Engineer** in step 51, **Deactivate** it on the Users page.

**63.** Delete from your computer `zt-customers.xlsx`, `zt-bad.xlsx`, the three `zt-merged` files, both `zq-timing` files and every `Customer-Master-...xlsx` file you downloaded.

### Results

| Check | Steps | Pass / Fail | Step and what you saw, if Fail |
|-------|-------|-------------|--------------------------------|
| Database version | 0 | Pass (done 2026-12-28) | PostgreSQL 18.7 |
| Deployed version | 1 | Pass (CONFIRMED 2026-12-28) | `c6b8a60c`, by commit message; pre-flight line read by the DL, see C8 |
| R-2: revert that changes a formula | 2 to 12 | | |
| R-2 tidy-up | 13 and 14 | | |
| R-3: iPhone windows | 15 to 25 | | |
| Checkpoint already gone | 25a and 25b | | |
| Customer page and editing | 26 to 30 | | |
| File and import | 31 to 42 | | |
| Deleted customer | 43 to 46 | | |
| Bad file and merged cells | 47 to 47c | | |
| Download | 48 to 50 | | |
| Engineer | 51 to 54 | | |
| Firefox | 55 | | |
| Speed | 56 to 59 | | |
| Fifty at a time | 59a and 59b | | |
| Tidy up | 60 to 63 | | |
| iPhone model and iOS version | | | |

Run by: ______ (role only)   Date: ______
