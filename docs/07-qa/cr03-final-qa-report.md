# CR-03 final full review: QA report (CLAUDE.md section 9 rule 3)

| Field | Value |
|-------|-------|
| Tester | qa-engineer |
| Date | 2026-12-28 (times in UTC) |
| Code reviewed | `master` `9ba739b0` (detached worktree). **This is no longer the G8 candidate:** the fix for DEF-244 (AQP-689, performance finding PRF-01) is coming, so the candidate will be `master` after that fix merges |
| Method | Reading of code, tests, records, Jira, GitHub and CI job logs. **No test, build, container or browser was run. Nothing on the hosted preview was touched** |
| **Recommendation today** | **REJECT as it stands** (not a failed test): DEF-244 (Sev-2) is open, the candidate's regression evidence does not exist yet, and the hand checks R-2 and R-3 are pending. See section 8 |

## Summary

| Item | Verdict |
|------|---------|
| R-6, regression scope for the G8 candidate | **Not closed yet.** `master` is green up to `254084be`; the candidate does not exist. Required evidence: section 1.5 |
| DEF-173 (AQP-539) | **Closable**, with two record actions (section 2) |
| AQP-680 check R7 | **Pass**, on `release-notes-r1-to-cr03.md` (section 3) |
| CR-04 customer acceptance | **None recorded.** QA view in section 4 |
| New defects | No new Sev-1 or Sev-2. Two proposed minor items (section 6) |

## 1. Regression scope for the G8 candidate (R-6)

### 1.1 What changed after the accepted build

The customer accepted `e3dcd43f`. `git diff e3dcd43f 9ba739b0` shows 23 files under `src/`, `scripts/` and `deploy/`, and no change in `prisma/`, the package files or the workflows. My acceptance report covered `e3dcd43f..053d203d` (the first four rows).

| PR | Commit | What it changes | Touches a CR-03 path? |
|----|--------|-----------------|-----------------------|
| #1226, #1234, #1236 | `26eee3fe`, `053d203d`, `beb34ffe` | Records only | No |
| #1230 | `71b5d8e7` | Migration pre-flight follow-ups | Indirectly: the upgrade that applies the CR-03 migration |
| #1235 | `f15a1c36` | Pre-flight waits for the connection; pool settings in `prisma-client.ts` | Indirectly: the upgrade, and the database client every route uses |
| #1225 | `029f06be` | Tab title on the cost review | No |
| #1232 | `855b4bad` | Removes one unused text from `revert-texts.ts`; `checkpoints.spec.ts` | Yes, no behaviour change |
| #1233 | `3068f290` | `globals.css`: no scroll padding while focus is in the side navigation | Indirectly: the side navigation is on the Checkpoints screens from 1024 px |
| #1231 | `2c29d8a4` | `config-checkpoint-service.ts`, `config-revert-preview-service.ts`, `master-snapshot-hash.ts`, `revert-plan-types.ts`: a customer with no rate row is now part of the revert's base | **Yes, directly** (revert and preview) |
| #1220 | `420b8c6b` | Lock sentence in the import Confirm dialog | No (CR-04) |
| #1221 | `254084be` | Focus on the five estimate action buttons | No |
| #1223 | `9ba739b0` | Focus when the parts drawer closes | No |

The one behaviour change in CR-03 is #1231: the revert also answers "Something changed since you opened this." when a customer with no rate row is added between preview and revert. Its tests passed on `254084be` (`checkpoint-revert-empty-process-master.test.ts`, `master-snapshot-hash.test.ts`, `checkpoint-revert-lock-order.test.ts`). It was not seen by hand.

### 1.2 CI on `master`

| Commit | CI run | Result (Playwright "flaky" = passed only on retry) |
|--------|--------|--------|
| `053d203d` | 52133363341 | Green (log not read) |
| `029f06be` | 52137164095 | Green (log not read) |
| `855b4bad` | 52147037046 | Green, 1 flaky |
| `3068f290` | 52201326662 | Green, 2 flaky |
| `2c29d8a4` | 52206213748 | Green, 1 flaky |
| `beb34ffe` | 52211142106 | Green, 1 flaky |
| `420b8c6b` | 52219716315 | Green, 2 flaky |
| `254084be` | 52228942069 | Green, 2 flaky |
| `9ba739b0` | 52232730036 | **Still running when last read (05:55). Not a result** |

The "Windows package" run of each commit from `053d203d` to `254084be` is green; that of `9ba739b0` (52232729997) was still running. No run on `master` in this range failed.

Read in the log of 52228942069 (`254084be`): Stage 6 and Stage 11 test counts 15,588 of 15,588 and 22,421 of 22,421 passed; E2E 3,325 passed, 185 skipped, 2 flaky (both autosave cases, not CR-03); the `checkpoints*.spec.ts` cases passed, 53 in each of mobile, tablet and desktop.

### 1.3 Nightly

The last Nightly ran on `e3dcd43f` (52073410611, 2026-12-27). Sweep, keyboard flows and browsers, capacity and latency, and Lighthouse are green. The one red job is "CI feedback time" (CI timing, not a product test). **No Nightly has run on any commit after `e3dcd43f`.**

### 1.4 NFR-033

Run 52205275052 is of record: the measured head `b0d60749` and the squash `2c29d8a4` have the identical tree. Revert p95 1,124 ms (limit 5,000), preview p95 249 ms (limit 2,000). `git diff 2c29d8a4 9ba739b0` over `src/server`, `src/lib`, `prisma` and `tests/perf` is empty.

**Its limit:** the seed removes very few materials. PRF-01 (DEF-244) estimates that the preview breaks the 2 s budget, or answers 503, with many removed materials. The reading does not cover that case, and DEF-244 changes the measured query, so **this reading will not carry to the new candidate**.

### 1.5 Evidence required for the new G8 candidate

| # | Evidence | Pass |
|---|----------|------|
| E1 | The candidate named as a full SHA; `git diff --stat 9ba739b0 <candidate>` read | Only the DEF-244 change and documents. Anything else is added to this scope first |
| E2 | CI on the `master` push of that commit, and its Windows package run | All jobs green. `tests/integration/config/*` and the `checkpoints*.spec.ts` cases pass; flaky cases listed |
| E3 | Nightly on that commit (started by hand if the schedule has not reached it) | Green apart from "CI feedback time". This also covers #1233 and the other screen fixes in the three browsers |
| E4 | A new NFR-033 run of record on the candidate's tree, both files, **with the many-removed-materials case** added to the preview measurement | Revert p95 5 s or less, preview p95 2 s or less, at both the old seed and the new case |
| E5 | DEF-244 verification | Draft, Prepared, Approved and Quoted counts are the same as before the change (`revert-preview-estimate-counts.test.ts`, `checkpoint-revert-preview.test.ts`, unchanged or only added to); a test with many removed materials |
| E6 | Only if the fix adds a migration or an index | Migration test, rollback words, release note and pre-flight re-read |
| E7 | Hand checks R-2 and R-3 (appendix) on the candidate, with step 0 first: the hosted database is PostgreSQL 14 or higher (the AQP-689 fix uses `string_to_table`) | All expected results hold |

No new customer acceptance is needed for DEF-244 if it changes no screen or words and E2 to E5 pass.

## 2. DEF-173 (AQP-539, Sev-2): the Assign task network folder

**Verdict: CLOSABLE.** The behaviour the defect asked for is implemented and proven by automated tests.

| What | Evidence |
|------|----------|
| Accepted: UNC, local and mapped drive paths (`\` or `/`), and `http`, `https`, `file`, `ftp`, `smb` addresses | `src/lib/tasks/folder-path.ts`, one rule used by the form and the server (`src/lib/tasks/assign.ts`) |
| Refused: `javascript:`, `data:`, `vbscript:` and other schemes, hidden or control characters, a user name or password in an address, over 500 characters | Same file; `tests/unit/tasks-lib.test.ts` |
| Only a UNC path becomes a link, built by the server; the rest is plain text with Copy path, on screens and in e-mails | `folderUrlOf`; `folder-path-display.test.ts`, `mail/task-assigned.test.ts`, `mail/task-overdue.test.ts`, `tasks/queue-folder-block.test.ts` |
| Database | Migration `20261204100000_task_folder_path_free_text`; `task-folder-path-migration.test.ts` applies it over rows made under the old rule, on real PostgreSQL |
| End to end | `tests/e2e/assign-folder-forms.spec.ts`: 5 cases at mobile, tablet and desktop, 15 passes, none listed as flaky, run 52228942069 (`254084be`). The unit and integration files above passed in the same run |
| Stability | The fix (`bb719000`, #940) is part of Release 1 (`543cb520`). The rule, its unit tests and the migration are unchanged since |

**What this evidence does not include.** Master's DL-903 made "DEF-173's update check" (an update applies the migration, both services start, one backup and restore) the closing term. **That check was not run**, and I cannot run it. It tests the Windows install route, which this release does not offer (KG-12). Nor did QA see the field by hand on the hosted preview.

**Why closable all the same:** the DL's instruction of 2026-12-28, relayed by the orchestrator, is that QA checks and closes if the evidence holds. The evidence for the product behaviour holds on the hosted route.

**Record actions with the Jira move:** (1) record that this replaces DL-903's closing term for DEF-173; (2) add the update check to the local-install test under KG-12, so that it is not lost.

## 3. AQP-680 check R7: the release note wording

**Verdict: PASS.** Read: `docs/02-product/release-notes-r1-to-cr03.md`, the version with SHA-256 starting `0f705a0b` (read about 05:50, uncommitted). The CR-03-only note it replaces is no longer in the worktree.

* Line 70: "removed from the portal and can no longer be restored in the portal. Backup copies made before the delete still hold it, and restoring such a copy brings it back as it was."
* The text never says "erased". The rollback section (lines 241 to 242 and 252 to 253) says the same about backups. It matches R4 and R5 of the rehearsal plan.
* Optional, not a condition: line 77 "after the checkpoint is gone" could read "after the checkpoint is deleted permanently".

If the note changes near these lines, R7 needs a new read.

## 4. CR-04 (customer master and import): no customer acceptance found

**Searched:** the decision log, `docs/project-state.md`, the test plan, `docs/07-qa/` and the Jira issues AQP-581 to AQP-586. The newest comment on each of AQP-582 to AQP-586 is a merge note or older. There is no acceptance sheet, no result and no QA test report for CR-04.

**What does exist:** the DL's confirmation of the mock-ups before any code (design, not the build); a combined security-and-quality review and a delta review at merge for each story; automated tests green in CI; the read-only data check before the migration (DL-941, DL-947); CR-04 on the hosted preview since 2026-12-23. The CR-03 acceptance run used the Customers page to add and change one customer, but no import and no download. The NFR-037 speed target is not measured. The final review in progress is scoped to CR-03, and I found no full final review of CR-04.

**QA view:** the combined release note ships CR-04, so this G8 covers it, and it should not be read as accepted. The import writes customer records in bulk, a blank cell clears a field, the Mobile cell replaces all numbers, and there is no undo. Before G8, one of:

1. **(Recommended)** a short run by the DL with the customer on the candidate, with an invented file: download the list, change it, preview, confirm, then import the first copy to put it back. QA can write the sheet; or
2. the DL accepts in writing: "CR-04 not accepted by the customer; relies on the automated tests and the per-story reviews".

Master should also say whether section 9 rule 3 (one full review of the whole product) is met for CR-04.

**Jira does not match the records:** AQP-582 reads "Ready for Dev", AQP-583 "In Progress", AQP-586 (STORY-14.05, documentation and verification) "Ready for Dev" and the epic AQP-581 "To Do", though the four code stories are merged and `project-state.md` says AQP-582 to AQP-585 are Done. G8 needs every story Done or Deferred.

## 5. Residual risks

| ID | State (DL, 2026-12-28, relayed) |
|----|---------------------------------|
| R-1: a revert with an Approved estimate | Accepted as a risk: **not seen by hand; relies on the automated tests** |
| R-4: tablet | Accepted as a risk: **not seen by hand; relies on the automated tests** |
| R-2: a revert that changes fields or formulas | **Pending.** The DL runs it (appendix) |
| R-3: windows and Deleted checkpoints on an iPhone | **Pending.** The DL runs it (appendix) |
| DEF-087, DEF-163 (Sev-2, Windows route) | Carried on the DL's word |
| NFR-033 on the real host (RISK-067) | Open until hosting release H1 |
| PostgreSQL version gap | CI, the NFR-033 runs and the Windows package all run PostgreSQL 17; the hosted preview runs 18. The architect is recording this in records-aa. It does not block G8 |

## 6. Defects

**Open Sev-1: none.** Open Sev-2 in Jira at this read: DEF-244 (AQP-689, **gates G8**), DEF-173 (closable, section 2), DEF-087 and DEF-163 (carried).

New from this pass (not filed; for the orchestrator):

| Ref | Severity | Type | Finding |
|-----|----------|------|---------|
| QA-N1 | Sev-4 (proposed) | Product, usability | **A folder path pasted with quotation marks is refused.** Windows "Copy as path" gives `"C:\Projects\RFQ-123"` with the quotes. Steps: Assign task, paste that into "Folder path or link", press Assign task. Expected: kept without the quotes, or a message that names them. Actual: "Enter the folder path or link. Use a network path, a drive path or a web address." Read from the code, not run. No written AC asks for it, so the product-owner decides |
| QA-N2 | Sev-3 (proposed) | Test | **E2E cases that passed only on retry on `master` since the accepted build:** `estimate-autosave-leave.spec.ts:71` and `estimate-autosave-retry.spec.ts:43` [tablet] (52228942069); `customer-import.spec.ts:687` [desktop] (52219716315); `ignore-restore.spec.ts:385` [mobile] (52219716315, 52201326662); `masters-customer-download.spec.ts:123` (52211142106) and `:145` (52147037046) [tablet]; `estimate-leave-loading.spec.ts:282` [mobile] (52201326662). A Jira search by file name found no open Bug for these cases (AQP-561 covers other cases of `ignore-restore`). Causes not investigated |

The flaky `estimate-review-tree-area.spec.ts:486` on 52206213748 is DEF-240, fixed by #1223 after that run.

## 7. Issues for other roles

* **product-manager:** in the combined release note, update the DEF-173 row once it is closed; replace the CR-04 acceptance placeholder with "none recorded" or the DL's decision; add DEF-244. The DEF-173 fix is already in Release 1, so only its install check was open.
* **product-manager / product-owner:** PRD FR-032 and FR-033 still say "network folder path" shown "as a link"; DEF-173 and ux-spec 0.42 changed that.
* **orchestrator / scrum-master:** the CR-04 Jira statuses (section 4).

## 8. What turns this into ACCEPT

1. DEF-244 fixed, verified and closed.
2. E1 to E7 of section 1.5.
3. R-2 and R-3 run and passed.
4. The CR-04 decision of section 4 recorded.

## Appendix: hand-check sheet for the DL (R-2 and R-3)

**Do not start until the G8 candidate is deployed to the hosted preview; check the version first**

**For the sitting, use `docs/07-qa/g8-candidate-regression.md`, Part 2.** It holds these steps with the screen words of the candidate, and new ones. This appendix is kept as the record.

The whole sitting uses one set of step numbers: step 0 (database version), step 1 (deployed version), R-2 (steps 2 to 14), R-3 (steps 15 to 25), then the CR-04 sheet (from step 26, in the CR-04 report).

### Step 0: the database version (do this first)

**0.** In your hosting dashboard, open the query screen of the hosted preview's database. Paste only this one line and run it:

`SHOW server_version;`

You should see: a number of **14 or higher** (for example 16.4). If it is **lower than 14, stop** and tell the orchestrator. Do not go on.

**Done.** Number you saw: **18.7** (run by the DL on the hosted preview, 2026-12-28; 14 or higher is needed by the `string_to_table` query of AQP-689)

### Step 1: check the version

**1.** In the hosting dashboard, open the latest deployment of the hosted preview and read the **commit** it was built from. The About page always says "Version No: 1.0", so it cannot be used. It must be the G8 candidate: `c6b8a60c` (full SHA `c6b8a60c2c0eb76dde256859dc29f895fa3a98bc`). A later commit counts only if the orchestrator confirms that only documents differ. With any other commit, stop and tell the orchestrator. Do not send the site address.

Commit you saw: ______   Date: ______

### Before you start

* You need the Admin sign-in. R-2 needs a computer. R-3 needs an iPhone (Safari).
* Ask everyone else not to change rates, materials, lists, customers or fields while you work.
* Use only the invented names written here.
* Five wrong passwords in a row lock every password box for 15 minutes.
* A **checkpoint** is a saved copy of the set-up (fields and formulas) and the price lists. **Revert** goes back to it.
* If something differs from "You should see", mark **Fail**, write what you saw, take a picture, and tell the orchestrator. Do the tidy-up steps if you can.

### R-2: a revert that changes a formula (computer)

Finish all the steps, including the tidy-up.

2. Open **Materials and lists**. Add a material: Material in Drawing **AT R2 Steel**, Price per kg **100**. Put 1 in any other box the form insists on.
   You should see: it is in the list.
3. Open **Checkpoints**. Write the **Version** under Current configuration (call it V): ______. Type **AT R2 Before** and press **Save checkpoint** (press **Save anyway** if asked).
   You should see: it is saved, marked **Current**, with no Revert button.
4. Find an old checkpoint (saved before 27/12/2026, or **Original configuration**). Press **Revert** on it. **Do not type the password.**
   You should see: **Nothing to revert**. Press **Back to the list**. Write its name (call it OLD): ______
   If it shows something else, try another. If none says "Nothing to revert", use one that shows **Configuration only: master data is not changed.** and press **Keep the current state**.
5. Open **Fields and formulas**, find **AL Cutting Cost** (or another calculated field) and press **Edit formula**. Write the formula exactly as it is: ______. Type ** + 0** at the end. This adds nothing to any price. Press **Save formula**, type your password, press **Save formula**.
   You should see: the formula is saved.
6. Open **Checkpoints**.
   You should see: Version is **V+1**. AT R2 Before is no longer Current and has a **Revert** button.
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

If a button cannot be reached: mark Fail, then tap **Done** on the keyboard and write whether you can reach it then. Also write it down if the page zooms in when you tap the box and stays zoomed.

### Results

| Check | Pass / Fail | Step and what you saw, if Fail |
|-------|-------------|--------------------------------|
| Database version (step 0) | Pass (done 2026-12-28) | PostgreSQL 18.7 |
| Deployed version (step 1) | | |
| R-2 (steps 2 to 12) | | |
| R-2 tidy-up (13 and 14) | | |
| R-3 (steps 15 to 25) | | |
| iPhone model and iOS version | | |
