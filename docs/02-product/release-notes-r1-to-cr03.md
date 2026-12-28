# Release Notes — Accucut RFQ Portal, the update after Release 1: customer master and import, checkpoints with master data

> **Draft for the CR-03 G8 recommendation.** One combined note for everything since Release 1 (the Release 1 G8 head,
> `543cb520`): the customer master and Excel import (CR-04), checkpoints that include master data (CR-03), and the fixes
> since. Written from the merge log `543cb520..c6b8a60c`, the G8 candidate regression record, the final CR-04 QA report, PRD 6.7 and 6.8, ADR-022, the ux-spec, architecture 9.7.2, the two
> migration files, `docs/project-state.md`, the decision log, the DL-941 pre-check sheet, the AQP-681 acceptance report,
> the AQP-680 rehearsal record and Jira. The decisions of 2026-12-28 below are as relayed by the coordinator. Nothing here
> is a promise of a date.

| Field | Value |
|-------|-------|
| Release date | Not released. To be filled at release |
| Owner | product-manager |
| G8 decision | Not yet taken. To be filled from the CR-03 G8 record · Human approver: the DL |
| G8 candidate | `c6b8a60c` (full SHA `c6b8a60c2c0eb76dde256859dc29f895fa3a98bc`). The hosted preview runs it (2026-12-28) |
| Route | **Hosted route only.** This release is not for a Windows install (see Known Issues) |
| Builds on | Release 1 (`543cb520`, signed off 2026-12-22; see `release-notes-r1-g8.md`). Sign-off approved the product and was not a deployment, so the website's first deploy (H1) carries Release 1 together with this work |
| Customer acceptance, CR-03 | **Accepted** on release candidate `e3dcd43f`, run on the hosted preview with invented data, 2026-12-27 (AQP-681): 34 Pass, 0 Fail, 8 Not run, no comments |
| Customer acceptance, CR-04 | <to be confirmed by QA: no acceptance record was found for these notes> |
| Restore rehearsal, CR-03 | **ACCEPT** on `4717eecc` (AQP-680). Its check R7 covers the wording of these notes |

## Highlights

- **Your customer list comes in from Excel.** The Admin imports the file, checks a preview, then confirms. A customer now has
  all the details of your list, any number of phone numbers (up to 10) and a page of its own.
- **You can take a copy first.** The portal downloads the current list in the same layout, and importing that copy puts the
  old details back.
- **A checkpoint now saves your prices and lists too,** shows what a revert will change before you make it, and can be undone.
- **Your estimates are never touched** by an import or a revert.

## New Features

All of these are for the Admin only. A Lead or an Engineer cannot open or use them and sees no more of a customer than before.

### Customer master and Excel import (CR-04)

| Feature | Description (user language) | Stories |
|---------|-----------------------------|---------|
| Full customer record | Code (the Short name), Name, Type, Address, State, Pincode, Country, phone numbers, E-mail and GSTIN. **Only the Code and the Name are required** | AQP-582 |
| Customer page | Open a customer from the list to see and edit every detail, the phone numbers one at a time, and the rates | AQP-582 |
| Import from Excel | One sheet named **Customer Master** with the 11 headings. A known Code updates that customer, a new Code adds one. The preview shows what will be added, updated, restored, left unchanged and skipped, with each changed, cleared and removed value. Then you type your password and confirm. All good rows are written together, or none | AQP-583, AQP-584 |
| Download the current list | An Excel file of your active customers in the import layout. It is also the template | AQP-585 |
| Audit | One entry for each customer added, updated or restored, for each hand edit and for each download, with a summary for each import. Entries name the changed fields but hold no values apart from the Code and the Name | AQP-584, AQP-585 |

**Read before your first import.**

- **Take a backup before the first import.**
- **A blank cell clears a field.**
- **The Mobile cell replaces all phone numbers** of that customer.
- **A deleted customer's Code brings it back.** The preview lists these customers separately.
- **The way back is the downloaded copy.** Download the current list before you confirm. Importing it restores the details of
  updated customers. Customers added or brought back by mistake are deleted by hand.
- Customers that are not in the file are not touched, deleted or deactivated.
- **Type your Process Master rates before you import.** A new customer copies the rates when it is created, so a customer
  created first starts at 0. The import does not read rates. A restored customer keeps the rates it had.
- Limits: a file of up to 1 MB and 2,000 rows; up to 10 phone numbers for a customer; one e-mail address. When the import
  clears a field or removes a number, you also tick a box to say you have checked.
- **A leading zero that Excel has already dropped cannot be recovered.**
- **A run-together pair of numbers imports as one entry.** Separate phone numbers in the Mobile cell with a comma, a
  semicolon, a slash or a line break.

### Checkpoints include master data (CR-03)

| Feature | Description (user language) | Stories |
|---------|-----------------------------|---------|
| Checkpoints hold master data | **Save checkpoint** keeps the fields and formulas together with the process rates, materials, exchange rates, the Treatment / Color list and each customer's own rate values. Saving asks no password | AQP-669, AQP-670 |
| "Current" covers both | A checkpoint is marked **Current** only when the set-up and the master data are both the same as now. If you save a state that already has a checkpoint, the portal names it and asks **Save anyway** or **Do not save** | AQP-670 |
| Revert with preview | **Revert** first shows, for each master list, how many rows are changed, added and removed, and how many estimates are affected. No prices are shown and no password is asked for this check. Then you type your password. The revert happens in one step: all of it changes, or none of it | AQP-671, AQP-672, AQP-674, AQP-682, AQP-685 |
| Revert refused when it is not safe | The portal refuses, names the rows and changes nothing when the revert would remove a material that a Draft or Prepared estimate uses, or when a name would be used twice | AQP-671, AQP-674 |
| Undo | Before every revert the portal saves the current state as an **Automatic** checkpoint. **Undo this revert** takes you back to it, with your password | AQP-671, AQP-674 |
| Delete | **Delete** moves a checkpoint to Deleted checkpoints after your password. It cannot be reverted to until you restore it. The window warns you when it matches the current state, or is the undo point of a revert. The **Original configuration** can never be deleted | AQP-675 |
| Deleted checkpoints: Restore | **Restore** puts a checkpoint back with the same name, date, time and contents, after your password | AQP-678 |
| Deleted checkpoints: Delete permanently | With **Delete permanently**, after your password, a deleted checkpoint is removed from the portal and can no longer be restored in the portal. **Backup copies made before the delete still hold it, and restoring such a copy brings it back as it was.** The portal never empties the list by itself, and there is no "delete all" | AQP-679 |

**Names.** A checkpoint name is used once, ignoring capital letters, across the list and Deleted checkpoints together. Saving
under the name of a deleted checkpoint is refused. The name is free again only after you delete that checkpoint permanently.

**Checkpoint audit entries.** A revert writes one **Checkpoint revert** entry with the counts, and one entry for each master
row it changed, with the old and new value. A delete, a restore and a permanent delete each write one entry, with who, when,
the name and the kind, and no rate or price. The permanent-delete entry stays readable after the checkpoint is gone. Saving
writes no audit entry. A refused action writes none.

### Password and the shared lock

An import's Confirm, a revert (an undo is a revert), a checkpoint delete, a restore and a permanent delete each ask for your
password. One password lock is shared by every action that asks for it. When too many wrong passwords pause the checks, the
window adds: **"Other actions that ask for your password are paused for that time too."**

## Improvements

- **Upgrades are safer.** A database upgrade first checks for another session that is in the way, waits only a few seconds
  for a lock, and says in plain words whether anything was changed.
- The words on the Checkpoints screen now say that a checkpoint holds master data.
- A library the portal carries is pinned to a version without a published security notice (GHSA-f763-mv98-7rv9).
- This closes the Release 1 known limit **KG-9** (a checkpoint covered fields and formulas only).

## What does not change

- **Estimates, approvals, tasks, images, the download log and the audit log are never reverted.** A revert recalculates
  nothing. A Draft or Prepared estimate uses the restored values at its next Calculate. An Approved or Quoted estimate keeps
  its figures and its Excel file.
- **A checkpoint does not hold customer records or contact details,** including the new ones, so **a revert does not undo a
  customer import.** Use the downloaded copy. Mail settings, users and passwords are not in a checkpoint either.
- **Checkpoints saved before this release hold the configuration only.** Nothing is added to them afterwards. Reverting to one
  changes the fields and formulas and no master data, and the revert window says so. They are never marked Current. The
  **Original configuration** is also configuration only.
- The undo of a configuration-only revert restores the master data as it was just before that revert, so later changes to the
  master data can be lost. The portal says this after the revert.
- A revert does not remove a customer added after the checkpoint, and does not unset an exchange rate.
- If a revert removes a material that an Approved or Quoted estimate uses, that estimate cannot be unlocked until the
  material is back.

## Fixed Issues

| Defect | Summary |
|--------|---------|
| DEF-238 (Release 1 KG-13) | A deadline time typed with the keyboard keeps its second digit |
| DEF-171 (Release 1 known issue) | Keyboard focus is kept after a change made in another window |
| DEF-235 | A field reached with the keyboard is scrolled clear of the fixed bars |
| DEF-236 | Keyboard focus on the side navigation no longer scrolls the page |
| DEF-237 | The browser tab title stays in place while rows are picked on the cost review |
| DEF-240 | A closing drawer no longer takes focus from the form title |
| DEF-239 | An upgrade no longer waits without limit behind another database session |

Defects found and fixed inside the new work before this release (DEF-241, DEF-242, DEF-243) were never in Release 1.

**Found in the final review of the new work, also never in Release 1:**

| Defect | Summary | State |
|--------|---------|-------|
| DEF-244 (AQP-689) | The revert preview and the revert count read each part once, so a checkpoint whose revert removes many materials no longer times out. On the G8 candidate, with 101 materials removed (95th percentile): revert 1,409.2 ms, preview 419.7 ms (NFR-033, test runner) | Merged (#1238, `7c49b989`) |
| DEF-248 (AQP-693) | The Customers list shows 50 customers at a time, with **Show 50 more**; the search still covers the whole list. If an import is saved but its result cannot be shown, the screen says so ("The import finished, but we could not show the result.") and points to the audit log. A workbook is refused whole, and the merged cells are named, when a merge starts in row 1 and spans two or more columns, or covers a customer data column (Customer Code to GSTIN). A merge in one column only, in S.No or in a column of your own, is ignored | Merged (#1239, `b0872c12`) |
| DEF-245 (AQP-690), with DEF-250 (AQP-695) folded in | The words on the checkpoint screens are matched to the approved mock-up (SCR-21). When a checkpoint is already gone at **Restore** or **Delete permanently**, the page says so above the list. When the portal gives no answer, the message has a title and an explanation. The browser tab is named "Checkpoints" | Merged (#1242, `c6b8a60c`) |

## Known Issues & Workarounds

### Decided by the DL on 2026-12-28

| ID | Issue | Workaround | Planned fix |
|----|-------|-----------|-------------|
| R-1 | A revert while an estimate is Approved: **not seen by hand; relies on the automated tests.** Accepted as a risk | None | None |
| R-4 | Checkpoint screens on a tablet: **not seen by hand; relies on the automated tests.** Accepted as a risk | If a screen looks wrong on a tablet, use a computer | None |
| R-2 | A revert that changes fields or formulas was not seen by hand at acceptance. The DL runs it on the G8 candidate on the hosted preview. **result: <pending>** | None | Depends on the result |
| R-3 | The revert window, delete window and Deleted checkpoints on a phone were not seen by hand at acceptance. The DL runs it on the G8 candidate on the hosted preview. **result: <pending>** | If a button cannot be reached on a phone, use a computer | Depends on the result |
| NFR-033 (RISK-067) | The revert speed target (95 of 100 reverts within 5 seconds) is **not yet judged on the real host.** Test-runner readings pass (on the G8 candidate: revert 1,266.3 ms, preview 407.7 ms) but say nothing about the host. CR-03 releases now | None needed | Stays open until H1 |
| DEF-087, DEF-163 (Sev-2, Windows route and safe database updates) | Carried on the DL's word until the local install test (**KG-12**). **This release is for the hosted route only** | Do not use it on a Windows install | The local install test, if the customer chooses a local install |
| DEF-173 (Sev-2, local folder paths for a network folder) | **Closed by QA on 2026-12-28.** The network folder accepts local, network and mapped-drive paths and web addresses, checked by unit and end-to-end tests in CI. The update check on an installed server was **not run**; it is added to the local install test (**KG-12**) | None needed | The update check, with KG-12 |

### Other limits of the new work

| ID | Issue | Workaround | Planned fix |
|----|-------|-----------|-------------|
| GitHub #1213 | After a revert, the success message gives no estimate counts. It says "Estimates are unchanged." | Read the counts in the revert window before you type your password | Not set |
| RR-243 (DEF-243, closed) | The upgrade's database pre-flight failed once on the hosted preview, changed nothing, and passed at the first try after the fix (2026-12-27). Neither the cause nor the retry is proven | If it fails, the upgrade does not start and nothing is changed. Keep the earlier pre-deploy command as the fallback and report the `Diagnostic` line. A new defect is opened | Only if it happens again |
| NFR-037 | The import speed target (10 seconds at 2,000 rows; 5 seconds for the first load of about 186 rows) is not yet measured on the real host | None needed | With H1 |
| RISK-068 | **The hosted preview runs PostgreSQL 18.7, while every test runs PostgreSQL 17.** A fault that shows only on 18 would not be caught by a test. Moving data from an 18 database to a Windows install on 17 is not supported | None needed to use the portal | A nightly PostgreSQL 18 test job is recommended after G8 |
| GitHub #1240 | The Customers list returns to the first 50 after a slow re-read, for example after a delete. No data is affected | Search for the customer, or press **Show 50 more** again | Follow-up; not set |
| Skipped rows | Rows the import skips cannot be downloaded | Fix them in your own file, using the row numbers and reasons in the preview, and import again | Not planned (FR-136) |
| Wording (AQP-681, step O7) | The Delete permanently window speaks of a master-data copy also for an older checkpoint that has none | None needed | Not set |

### Release 1 known limits that still apply

The full text and workarounds are in `release-notes-r1-g8.md`. They were not re-checked for these notes.

- **Product:** KG-2 (e-mail stays off), KG-7 (large Excel downloads), KG-8 (rates are not pre-filled), KG-10 (very large
  estimates), PRF-N2-08 (dragging the tree width), UX-DEV-1, SCR07FIG, RISK-016 (the whole-order count is typed by hand).
- **Not checked on a real iPad:** the Release 1 tablet items.
- **Windows install only:** KG-2a, KG-3, KG-12.
- **Tests and process:** KG-4, KG-6, STD-F-03, G8-C-CI.

**Since the customer's acceptance of CR-03 on `e3dcd43f`.** Later changes were not seen in that run. Two touch checkpoints:
the revert now also answers "Something changed since you opened this." when a customer with no rate row is added between the
preview and the revert (#1231), and an unused text was removed (#1232). The upgrade pre-flight also changed (#1230, #1235),
as did the screen fixes DEF-171, DEF-236, DEF-237, DEF-240 and DEF-241. The fixes from the final review (DEF-244, DEF-245,
DEF-248) also come after that run: DEF-244 changes the revert and its preview, and DEF-245 the checkpoint screens. The
automated regression below covers them; the hand checks on the candidate are still open.

## Automated regression on the G8 candidate

Run on `c6b8a60c` on 2026-12-28. The record is `docs/07-qa/g8-candidate-regression.md`, C1 to C4.

| Check | Result |
|-------|--------|
| CI (C1, run 52326147678) | **Pass.** All seven jobs green. Unit: 15,664 tests passed; unit and integration: 22,511 passed; end-to-end at three screen widths: 3,345 passed, 185 skipped (as before), 0 failed, 0 flaky |
| Windows package (C1, run 52326147538) | **Pass** (supporting only; this release is for the hosted route) |
| Nightly (C2, run 52326201417) | **Pass under DL-994.** Every job green except "CI feedback time", which is red on its time target only (95th percentile 37 m 01 s against 10 minutes; RISK-023) |
| NFR-033 revert and preview speed (C3, run 52326207904) | **Pass, of record.** 95th percentile: revert 1,266.3 ms (limit 5,000), preview 407.7 ms (limit 2,000). With 101 materials removed: revert 1,409.2 ms, preview 419.7 ms. These are test-runner readings, not the real host (RISK-067) |
| DEF-244 verification (C4) | **Pass.** Verified on the candidate. Speed is measured up to 101 removed materials; larger cases are only shown not to time out |

The screen checks of DEF-245 and DEF-248 and the DL's session are still open.

## Breaking Changes / Migration Steps

**Behaviour that changes.** A revert to a checkpoint saved with this release also puts back rates, materials, exchange rates,
the Treatment / Color list and customers' own rates. An import clears a field when its cell is blank.

**Two database migrations, applied in this order by one deploy.**

| Migration | What it does |
|-----------|--------------|
| `20261222120000_customer_master_details` (CR-04) | Adds five customer detail columns, a phone-number table and an index on the audit log. It copies today's phone numbers, deleted customers included, and keeps the old phone column. Nothing is dropped or renamed. The index holds back new audit entries while it is built |
| `20261223100000_checkpoint_master_data` (CR-03) | Adds the store for master-data copies and the new checkpoint columns, and protects them in the database. Nothing existing is rewritten or back-filled. It stops and rolls back whole if it cannot get a lock within 5 seconds |

### Read-only pre-check before the customer master migration (DL-941)

**Run it before `20261222120000_customer_master_details` first reaches any database that is kept.** The query and the steps
are in `docs/07-qa/dl941-pre-update-checks.md`. It only reads and returns three counts, with no customer values.

| Count | Pass | Otherwise |
|-------|------|-----------|
| Audit log rows | Up to about 1,000,000 | **Stop.** Decide how the index is built first |
| Times this migration is already applied | 0 | **Stop.** Look before doing anything |
| Customers with a hidden or control character in a name or phone | 0 | Not a stop. Those customers' forms ask for a fix at the next edit |

- On a web query screen use **only the plain query**, never the `BEGIN READ ONLY` form (DEF-239).
- The hosted preview passed on 2026-12-23 and already has this migration. The demo copy passed its reading that day; run it
  again if its data has changed and it has not yet been updated.
- It is still owed before the first deploy of the live site, as a step of the H1 runbook. If that database is filled by a
  data move, read the third count again after the move.

## Deployment & Rollback

### Deployment steps / prerequisites (hosted route only)

1. Run the pre-check above where it applies.
2. Take a backup and check that it completed.
3. Set the web service's **pre-deploy command** to the command with the migration pre-flight, pasted as one line:

   ```
   sh -c 'node --conditions=react-server --import tsx scripts/migrate-preflight.ts && { npx prisma migrate deploy || { node --conditions=react-server --import tsx scripts/migrate-preflight.ts --report; exit 1; }; } && node --conditions=react-server --import tsx scripts/ensure-seed-version.ts'
   ```

4. Deploy once, and wait for it to finish. Do not start a second deploy while one is running. The worker has no pre-deploy
   command.
5. Read the pre-deploy log to its last line. A good run shows
   `migrate-preflight: no other session holds a table lock; the migrations may start.` (RR-243 (a) asks for this line to be
   read for the G8 candidate).
   - **"MIGRATIONS NOT STARTED. Nothing was changed."** Follow the lines under it, then deploy once again.
   - **"THE MIGRATIONS STOPPED …"** Do not redeploy. Follow section 9 of the hosted preview guide.
6. After the upgrade no checkpoint is marked Current. **Save one checkpoint straight away,** so that one holds your master
   data. Save one again after the first customer import.

No new setting or feature flag is named for this release.

### Rollback plan

**The DL decides any rollback.** The app version goes back first, which keeps all the data. Nothing is migrated down.

**Hosted route only:** if the version you go back to is older than the pre-flight fix (#1235, `f15a1c36`), put this earlier pre-deploy command back first. An older version either has no pre-flight script, or has the one that failed once on the hosted preview (DEF-243). Its deploy would stop before it changes anything, and the current version would keep serving. Before you deploy a version with #1235 again, set the pre-flight command again.

```
sh -c 'npx prisma migrate deploy && node --conditions=react-server --import tsx scripts/ensure-seed-version.ts'
```

**While the previous version runs, for the customer master (CR-04).**

- There is no customer page, import or download, and the new details are not shown. They are kept.
- Every phone number still shows, because the old phone column holds them all.
- After the new version is back, run `scripts/sql/cr04-phone-resync.sql` to bring in phone numbers changed in that time.

**For checkpoints (CR-03).** The full steps are in architecture 9.7.2.

1. "If this release has to be taken back, the app version goes back first. That keeps all your data. Do not remove the
   release's new database parts unless the runbook says so and the DL agrees."
2. "While the previous app version runs, checkpoints you deleted show in the list again, not marked, and can be reverted to
   (fields and formulas only); there is no Deleted checkpoints view, no Restore and no Delete permanently; a checkpoint
   deleted permanently stays gone; a checkpoint saved in that time holds the fields and formulas only, and shows the note
   for such checkpoints once this release is back."
3. "Delete permanently removes a checkpoint, and its stored master data when no other checkpoint uses it, from the live
   portal. Backup copies made before it still hold them, and restoring such a copy brings the checkpoint back as it was."
4. "While the previous app version runs, the audit log (SCR-16) still lists the entries for deleting, restoring and
   permanently deleting a checkpoint, but shows no category for them and no words saying what changed. The entries are kept,
   and show in full again once this release is back."
5. "While the previous app version runs, a checkpoint revert made with this release also shows in the audit log with its
   category and as a checkpoint revert, but with no words saying what changed. The entry is kept, and shows in full again
   once this release is back. Reverts made before this release, or with the previous version, show as usual."
6. "While the previous app version runs, reverting to any checkpoint, including to undo an earlier revert, puts back the
   fields and formulas only. Master data stays as it is."

**Restoring a backup** is the last resort: everything entered since the backup is lost. The checkpoint list and Deleted
checkpoints return as they were when the backup was made, so a checkpoint deleted permanently since then comes back.

**Removing the new database parts** is not recommended. It is done only by a developer, on the DL's word, with the portal
stopped, using the statements in each migration's header.

## Deferred Scope

| Item | Reason | Target release |
|------|--------|----------------|
| Estimate counts in the revert's answer (#1213) | Follow-up; the revert window already shows the counts beforehand | Not set |
| Revert and import speed readings on the real host (NFR-033, NFR-037) | The host is not yet settled | Hosting release H1 |
| Windows install of this release | DEF-087, DEF-163 and KG-12 | Only if the customer chooses a local install |
| Download of skipped import rows (FR-136) | The DL chose "Not now" | A future decision |
| Import of rates, deleting through the import, an undo of an import, a CSV file, a separate empty template | Not part of CR-04 | None; would be a new request |
| Automatic emptying of Deleted checkpoints, "delete all", bulk restore | So that each permanent delete stays one deliberate act with the password | None; would be a new request |
