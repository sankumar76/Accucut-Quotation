# Test Report: AQP-681, customer acceptance of CR-03 (checkpoints include master data)

| Field | Value |
|-------|-------|
| Tester | qa-engineer (records the result; the steps were run by the DL with the customer) |
| Build / commit | Release candidate `e3dcd43f` |
| Environment | Hosted preview, invented test data. The update reached it on 2026-12-27 |
| Date of the run | 2026-12-27 |
| Steps run from | `cr03-acceptance-steps.md` (the DL's filled-in copy, read by QA; it is not in the repository) |
| **Customer verdict** | **ACCEPTED**, no comments |
| **QA recommendation** | **ACCEPT**, with the residual risks in section 5 |

## 1. Summary

42 steps: **34 Pass, 0 Fail, 8 Not run** (9, 15, O3, O4, O5, P2, P3, P4). No defect was raised from this run.

The main limit: **no revert that changes fields or formulas was made by hand.** The reverts that were run (steps 12, 16 and 31) changed master data only (step 10 states that the fields and formulas do not change), and O3 to O5 were not run. **No revert was checked against an Approved estimate by hand** either. Section 4 says what stands in for these.

**How the record was checked.** The results relayed to QA match the sheet step for step. Three points about what the sheet holds:

1. Its "Steps passed / failed / not run" cell says only "Passed". The counts above are QA's count of the step boxes.
2. O1 asks for the names and dates of the older checkpoints; they are not written down.
3. O2 asks what each older checkpoint showed (up to three) and has one answer, "Nothing to revert". The sheet does not say which or how many were opened, so it supports "those opened showed Nothing to revert", not a statement about every older one.

## 2. Step to acceptance criterion

AC ids are from PRD 6.7.4. The steps file's "For QA" table gives most of them; QA assigned the others (marked *). P1 to P4 have no CR-03 criterion of their own and are layout checks (NFR-016, NFR-019).

| Step | What it checks | AC | Result |
|------|----------------|----|--------|
| 1 | List, name box, note that a checkpoint holds the master data | AC-CR3-4 | Pass |
| 2 | Save; marked Current, no Revert | AC-CR3-2* | Pass |
| 3 | A master-data change ends Current | AC-CR3-2 | Pass |
| 4 | Save after master changes; version unchanged | AC-CR3-1, 3 | Pass |
| 5 | Repeated-save warning; Do not save | AC-CR3-4 | Pass |
| 6 | Save anyway | AC-CR3-4 | Pass |
| 7 | Name taken, letter case ignored | AC-CR3-29* | Pass |
| 8 | Master changes give a Revert | AC-CR3-2 | Pass |
| 9 | Note an Approved estimate | AC-CR3-7, 8 | **Not run** (no Approved estimate) |
| 10 | Revert window: counts, no prices, before the password | AC-CR3-1, 3 | Pass |
| 11 | Wrong password changes nothing | AC-CR3-9 | Pass |
| 12 | Revert; version unchanged; Current again | AC-CR3-2, 3, 5 | Pass |
| 13 | Master data restored; contact details kept | AC-CR3-1, 5 | Pass |
| 14 | Automatic checkpoint | AC-CR3-11 | Pass |
| 15 | Approved estimate unchanged | AC-CR3-7, 8 | **Not run** (no Approved estimate) |
| 16 | Undo | AC-CR3-5, 11 | Pass |
| 17 | Original configuration (Nothing to revert seen) | AC-CR3-14 | Pass |
| 18 | Original configuration is always kept | AC-CR3-24* | Pass |
| 19 | Delete window of a checkpoint matching the current state | AC-CR3-24, 25 | Pass |
| 20 | Delete; wrong password first | AC-CR3-18, 20 | Pass |
| 21 | Delete an automatic checkpoint; two warnings | AC-CR3-24, 25 | Pass |
| 22 | Delete with no warning | AC-CR3-18 | Pass |
| 23 | Deleted checkpoints view | AC-CR3-27 | Pass |
| 24 | Name in Deleted checkpoints stays taken | AC-CR3-29 | Pass |
| 25 | Restore | AC-CR3-28 | Pass |
| 26 | Permanent delete window; keep | AC-CR3-35 | Pass |
| 27 | Permanent delete; wrong password first; backup words | AC-CR3-30, 32, 35 | Pass |
| 28 | Name free again; where the button is | AC-CR3-30, 31 | Pass |
| O1 | Older checkpoints: listed, no label, never Current | AC-CR3-14 | Pass |
| O2 | Revert window of older checkpoints | AC-CR3-14 | Pass (Nothing to revert) |
| O3 | Revert to an older checkpoint | AC-CR3-14 | **Not run** (Nothing to revert) |
| O4 | The same revert again | AC-CR3-14 | **Not run** (depends on O3) |
| O5 | Undo it, master data included | AC-CR3-11, 14 | **Not run** (depends on O3) |
| O6 | Delete and restore an older checkpoint | AC-CR3-18, 28 | Pass |
| O7 | Permanent delete of an older checkpoint (optional) | AC-CR3-30, 35 | Pass |
| 29 | Audit log entries | AC-CR3-10, 21*, 33 | Pass |
| 30 | A Lead has no Checkpoints menu entry | AC-CR3-15, 36 | Pass (menu only) |
| 31 | Tidy up: revert to AT Start | AC-CR3-5* | Pass |
| P1 | Phone list as cards | NFR-016 | Pass (iPhone) |
| P2 | Phone revert and delete windows | NFR-016 | **Not run** |
| P3 | Phone Deleted checkpoints | NFR-016 | **Not run** |
| P4 | Tablet, upright and sideways | NFR-016 | **Not run** (no tablet) |

## 3. Automated test evidence

QA ran no test for this report (no browser, no database). The evidence is CI on the release candidate itself:

| Run | Head | Result |
|-----|------|--------|
| CI, push to `master`, run 51909446707 | `e3dcd43f` | All jobs green: "Stages 1 to 11" (unit, integration, security, acceptance), "Stages 1 to 11b", E2E shards 1 to 5 |
| Nightly, run 52073410611, 2026-12-27 | `e3dcd43f` | "Sweep, keyboard flows and browsers" green. The run is red on one other job, "CI feedback time" (CI timing, not a product test) |

QA read the job results and the relevant parts of the test files, not the per-test lines of the job logs. Test names below were found on `master` `f15a1c36`.

## 4. Not exercised by hand

Strength words: **strong** = the real services on real PostgreSQL assert the outcome; **medium** = the screen with the server's answers supplied by the test, or a part of the criterion only; **none** = no test found. E2E projects are Chromium emulation: `mobile` 360x800 and `tablet` 768x1024 (both with touch) and `desktop` 1366x768. The checkpoint specs answer the checkpoint API themselves (`page.route`), so they prove the screen, not the data.

### 4.1 AC-CR3-7, estimates untouched (steps 9 and 15)

| Test file | Test name | What it shows |
|-----------|-----------|---------------|
| `tests/integration/config/checkpoints-estimates.test.ts` | "stores version 5 as a copy of version 1, and the rows and content hashes of every estimate, calculation, approval, master and image are what they were" | A fields-and-formulas revert leaves estimates, nodes, calculations, rows, approvals, part images and masters identical |
| `tests/integration/config/checkpoint-revert-masters.test.ts` | "touched no estimate, calculation or approval, and the approved estimate shows and exports exactly what it did" | The same for estimates, nodes, calculations and approvals on a master-data revert |
| `tests/integration/audit/append-only.test.ts` | "as the runtime role, a direct UPDATE is refused for lack of a grant, and nothing changes" and the DELETE and owner cases beside it | Earlier audit rows cannot be changed or removed by any path, a revert included |

**Strength: strong** for estimates, calculations and approvals. **Partial** for tasks: neither revert test compares the task rows.

### 4.2 AC-CR3-8, Approved estimates are frozen (steps 9 and 15)

| Test file | Test name | What it shows |
|-----------|-----------|---------------|
| `tests/integration/config/checkpoints-estimates.test.ts` | "the approved estimate shows and exports its original values and layout: SCR-06, SCR-07, the records, the summary and every cell of the file are deep-equal, still on version 1" | Screen data and every cell of the real Excel file unchanged (fields-and-formulas revert) |
| `tests/integration/config/checkpoint-revert-masters.test.ts` | "touched no estimate, calculation or approval, and the approved estimate shows and exports exactly what it did" | The same after a master-data revert, file cells included |
| same file | "Unlock of the approved estimate whose material the revert soft-deleted is 409 MATERIAL_DELETED, in the unlock's words, with nothing written" | Unlock refused when the revert removed a material it uses |
| `tests/integration/config/revert-preview-estimate-counts.test.ts` | "counts an Approved estimate and a Quoted one by the material their parts name" | The revert window's count of such estimates |
| `tests/integration/config/checkpoint-revert-preview.test.ts` | "counts Approved and Quoted estimates that use a material the revert removes, and the new materials and treatments as removed" | The same through the preview |
| `tests/integration/estimates/rates-changed.test.ts` | block "AC-10, AC-8: an unlocked Draft with current figures is told the same, and the unlock preview of an approved estimate over the same masters counts the same" | The "rates changed" notice on Unlock, after a master change (not after a revert) |

**Strength: strong** for the freeze. **Gaps:** no test found that unlocks after a revert and reads the notice, or that shows Unlock working again once the material is back. The screen is checked as service data, not in a browser.

### 4.3 Revert of fields and formulas on an older checkpoint (O3 to O5; AC-CR3-14, 11)

| Step | Test file | Test name |
|------|-----------|-----------|
| O3 | `tests/integration/config/checkpoints-revert.test.ts` | "reverts to the checkpoint: one new version (4) whose snapshot equals the content of version 2 exactly, the automatic checkpoint of version 3 first, and the password asked once" (a configuration-only checkpoint; the automatic one holds a master copy) |
| O3 | `tests/integration/config/checkpoint-revert-master-audit.test.ts` | "a configuration only checkpoint writes no master entry, and leaves the masters as they are however they changed since" |
| O3 | `tests/integration/config/checkpoint-master-data-migration.test.ts` | "gives every old row and the seed a NULL master_snapshot_id, kind MANUAL and no hide, and changes nothing else of them" |
| O4 | `tests/integration/config/checkpoints-revert.test.ts` | "refuses the same revert again: version 4 has the content of version 2, so 409 NOTHING_TO_REVERT, and the password is not asked for" |
| O5 | same file | "undoes it: a revert to the automatic checkpoint is version 5 equal to version 3, and makes its own automatic checkpoint, " |
| screen | `tests/e2e/checkpoints.spec.ts` | "AC-C35-1, AC-C35-6: "Nothing to revert" says what the revert would do, with Back to the list and no password; a Configuration only checkpoint has the one note and no counts" (opens the window; does not submit) |
| screen | `tests/unit/config-revert-dialog.test.ts` | "has the one notice, the four lines, no count table and no estimate counts"; "DEF-242: a configuration only revert also says that its undo restores master data as it was just before, so later changes to it can be lost; a revert with master data does not say it" |

**Strength: strong** for the server, **medium** for the screen. **Gap:** no single test does O5's exact order (revert to an older checkpoint, change a material price, undo, see the price go back). It follows from two tested facts: the automatic checkpoint holds the master data, and a revert with master data restores it exactly.

The AQP-680 restore rehearsal also reverted an older checkpoint in the running app on an upgraded, restored database (item 4: masters `null`, master and estimate tables identical). The completed record (`restore-rehearsal-cr03-results-2026-12-25.md`, ACCEPT) reached `master` with `053d203d` (#1234); at `f15a1c36` the file still reads paused.

**Why every older checkpoint that was opened said "Nothing to revert".** From the code (`src/lib/config/revert-plan.ts`, `planConfigurationOnly`): for a checkpoint with no master-data copy the only comparison is its stored fields and formulas against today's. Master data is not looked at. So each one opened holds the same fields and formulas as the preview has now. The same is true of Original configuration (step 17), which is on version 1.

It does **not** show that the configuration was never changed: step 1 recorded **version 3**. Only a formula save, a field add or delete, or a revert adds a version after the first, so two were added.

**Assumption (not verified; the preview's database and audit log were not read):** a fields-or-formulas change was made and later taken back during the DL's testing, leaving version 3 equal to version 1, and the older checkpoints opened were saved while the content was that same one. The Admin can confirm it from the history in the Audit log.

### 4.4 Phone and tablet (P2, P3, P4)

The checkpoint specs carry no one-width tag, so CI ran them in all three projects.

| Step | Project | Test file and test name | Strength and gap |
|------|---------|-------------------------|------------------|
| P2 revert | `mobile` | `tests/e2e/checkpoints.spec.ts`: "AC-C35-1, AC-C35-3, AC-C35-7: Revert opens at once and checks; ... closes the dialog and moves focus to the success notice with its counts and "Undo this revert"; axe 0" (types the password and presses Revert at 360 px) | **Medium to weak.** The controls can be reached, because Playwright scrolls to them and presses them. No assertion that the whole window can be read by scrolling, and Keep the current state is not pressed by touch or click (focus and Escape only) |
| P2 delete | `mobile` | `tests/e2e/checkpoints-delete.spec.ts`: "AC-C37-6: the dialog says where the checkpoint goes and that its name stays taken, asks for the password, and Keep checkpoint closes it with nothing sent; focus returns to the Delete that opened it; axe 0" | **Medium.** Presses Keep checkpoint and checks the window's right edge; height and scrolling are not asserted |
| P3 | `mobile` | `tests/e2e/checkpoints-deleted.spec.ts`: "the Default state lists the deleted checkpoints newest first, ... and a Restore named for each; no sideways scroll, axe 0" (cards below 768 px) | **Medium** (layout) |
| P3 | `mobile` | `tests/e2e/checkpoints-purge.spec.ts`: "every row has Restore and, below it, Delete permanently, named by the visible words and the checkpoint, both 36 px high; no sideways scroll, axe 0" | **Medium** (layout and button height) |
| P4 upright | `tablet` | the four specs above | **Medium** (768x1024 emulation) |
| P4 sideways | nightly `chromium-sizes` | `tests/e2e-sweep/sizes.spec.ts`: "no sideways scroll at the other sizes" at 1024x768, for `/config/checkpoints` and `/config/checkpoints/deleted` | **Weak.** Page width only: no window, no touch, no button size |

None of this covers a real iPhone or Safari: no WebKit test opens the checkpoint screens. The on-screen keyboard, which shortens the space for a password window, is not tested.

### 4.5 Other criteria not checked by hand

The steps file lists AC-CR3-6, 12, 13, 16, 17, 34 and 37. Its tables also leave out AC-CR3-19, 22, 23 and 26. They are recorded here so that G8 does not read them as accepted by hand.

| AC | Seen by hand | Automated test files |
|----|--------------|----------------------|
| 6 (all or nothing) | No | `checkpoint-revert-masters.test.ts`, `checkpoint-revert-master-audit.test.ts`, `checkpoints-revert.test.ts` (failed audit entry rolls all back) |
| 12 (open estimates) | No | `revert-preview-estimate-counts.test.ts`, `checkpoint-revert-masters.test.ts` |
| 13 (refusals) | No | `checkpoint-revert-masters.test.ts`, `checkpoint-revert-preview.test.ts` |
| 16 (revert's own check) | No | `checkpoints-revert.test.ts` |
| 17 (backup and restore) | No (AQP-680) | Rehearsal record, not a CI test |
| 19 (a hidden one cannot be reverted to) | Only that it leaves the list (step 20) | `checkpoint-delete-revert-locks.test.ts`, `checkpoint-revert-masters.test.ts` |
| 22 (delete all or nothing) | No | `checkpoint-hide-guard.test.ts`, `checkpoints-delete.test.ts` |
| 23 (delete Admin only) | Menu only (step 30) | `tests/security/role-matrix.test.ts`, `tests/security/engineer-import-rule.test.ts` |
| 26, 34 (two at once) | No | `checkpoint-delete-revert-locks.test.ts`, `checkpoint-purge-races.test.ts` |
| 37 (password lock) | No | `tests/unit/auth/lock-sentence-dialogs.test.ts` |

Files without a folder are in `tests/integration/config/`. This table names files only; QA did not re-map each criterion case by case for this report.

## 5. Inputs for the G8 recommendation

No open item below is a failed step. The DL decides whether to run the hand checks or to accept the automated evidence.

| # | Residual risk | Likelihood / impact (QA view) | What closes it |
|---|---------------|-------------------------------|----------------|
| R-1 | A revert against an Approved estimate was never seen on the preview (AC-CR3-7, 8) | Low / High: a changed approved price would be serious; tests cover it strongly | Approve one invented estimate on the preview, then run steps 2 to 16 again, 9 and 15 included (step 31 removed the AT checkpoints) |
| R-2 | No revert that changes fields or formulas was seen by hand (AC-CR3-5 set-up half, 14, O5) | Low / Medium | Save an AT checkpoint, change one formula, then run O3 to O5: an older checkpoint will then differ. Also revert to the AT checkpoint to see a full revert make a new version. Finish with the undo |
| R-3 | The revert and delete windows and Deleted checkpoints were not run on a phone, although an iPhone was available (P2, P3) | Low / Medium: the Admin could be unable to reach a button on Safari | Run P2 and P3 on the iPhone, a few minutes' work, with the on-screen keyboard open for the password |
| R-4 | Tablet not run (P4) | Low / Low | Run P4 when a tablet is available; otherwise G8 lists it as a device check not run |
| R-5 | AQP-680 check R7 (the release notes line) is Not run; the rehearsal is otherwise complete with ACCEPT (`master` `053d203d`) | Low / Low | Run R7 when the CR-03 release notes are written (it must say "removed from the portal", never "erased everywhere") |
| R-6 | Acceptance was given on `e3dcd43f`. Later commits to `master` `053d203d` change no checkpoint screen, route or service; in `src/` only the database client (`prisma-client.ts`) differs | Low / Low | The G8 candidate's full regression |

Known and unchanged: after a revert the message gives no estimate counts (#1213). Step O7 notes a wording point already on QA's list (the permanent-delete window speaks of a master-data copy that an older checkpoint does not have); it was not re-assessed here and the customer made no comment.

## 6. Defects

| ID | Title | Severity | Status | Linked AC |
|----|-------|----------|--------|-----------|
| none | No defect raised from this run | | | |
