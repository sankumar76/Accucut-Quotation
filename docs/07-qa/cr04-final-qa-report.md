# CR-04 final full review: QA report (customer master, Excel import and download)

| Field | Value |
|-------|-------|
| Scope | AQP-582 to AQP-586 (EPIC-14, AQP-581). PRs #1100, #1101, #1106, #1112, #1110 and the later fix #1220 |
| Commit reviewed | `9ba739b0` (master; detached worktree) |
| Date | 2026-12-28 |
| Method | Read of code, tests, review records, Jira and CI logs. No local browser, build, test or container. No git, GitHub or Jira write. No real workbook opened |
| **Recommendation** | **REJECT as it stands (not yet ACCEPT).** No Sev-1 or Sev-2 CR-04 defect found by QA. What is missing is listed in section 6 |

## 1. Summary

* **Automated evidence is good.** On the reviewed commit the unit and integration stages passed in full, and every CR-04 test file that ran passed. One CR-04 browser case passed only on retry (section 2).
* **Four stories (AQP-582 to AQP-585):** the ACs are carried by passing tests, with the limits in section 3. No person has yet run the import or the download on the hosted preview as an acceptance. The appendix is that run.
* **AQP-586 is not complete:** two release-note lines are missing (AC-2) and four risk issues are missing (AC-4). For AC-3 the DL decided on 28 Dec to check the hosted preview by hand (appendix) and to move the Windows half to the KG-12 local-install test.
* **One Major finding is open from the performance review** (PRF-01, the Customers list has no paging). QA did not measure it and does not repeat it as a QA defect.
* **SQR-26 is not open.** It was closed by a UX ruling (section 4).

## 2. CI evidence on `9ba739b0` (CI run 52232730036)

| Part | Result |
|------|--------|
| Stages 1 to 11b (lint, type-check, secret scan, data-file check, unit, integration, build, JavaScript budget) | Success. Unit 15,595 of 15,595 (733 files). Unit and integration 22,428 of 22,428 (951 files) |
| E2E, all five shards | Success. 3,326 passed, 0 failed, 1 flaky, 185 skipped. The whole run finished **success**. The seven desktop download cases passed (shard 5) |
| Windows package (run 52232729997) | Success. It runs no import or download |
| Preview time, 2,000 invented rows against 2,000 customers | 1,626 ms (the log's timing line). CI fails only above 30 s |

**Flaky case:** `masters-customer-download.spec.ts:123` [tablet]: after **Preview import**, the card "Download the current list first" did not appear in 15 s on attempt 1. It passed on retry. The same case was flaky on `254084be`. The signature is that of DEF-214 (AQP-641, closed as Done): "after Preview import nothing shows for 15 s", type Test, **product not excluded**. Add it to DEF-247 (AQP-692) and link DEF-214. It is not a new defect. Step 35 of the appendix watches for it.

## 3. AC verification

Levels: U unit, I integration on PostgreSQL, S security, E browser (three widths). "Pass" means the test files that carry the AC passed in CI. QA matched files and case names to the ACs and sampled assertions; it did not re-read every assertion. "Hand" points to a step of the appendix.

### AQP-582 (14.01, record and page)

| AC | What it asks | Evidence | Result | Hand |
|----|--------------|----------|--------|------|
| 1 | Only Code and Name required; duplicates refused | E `customers.spec.ts` (New customer page); I `customers.test.ts` | Pass | 27 |
| 2 | Limits, one e-mail, warnings that never refuse | U `customer-details-lib`, `customer-record-form*`; E warning cases | Pass | 28 |
| 3 | List columns, whole-row click, every number, Actions width with 10 numbers | E `customers.spec.ts`, `masters-table-actions.spec.ts` | Pass | 26 |
| 4 | Read-only page, loading and error states, origin line, rates sentence | U `customer-origin`, `customers-error-pages`; I `customer-details.test.ts` (latest-entry read); E read-only cases | Pass, with a gap: the origin notice has no test of the rendered page (QA4-N3) | 40, 41, 46 |
| 5 | Edit, phone numbers, one Save in one transaction | U, I `customer-details`; E edit cases | Pass | 29 |
| 6 | Changing the Code asks first | E "changing the Short name asks first" | Pass | 30 |
| 7 | Audit: field names, no contact values | U `customers-audit-details`, `customers-audit-events`; I `customers.test.ts` | Pass | 42 |
| 8 | Expand-only migration, rollback, resync | I `customer-master-migration.test.ts` (21) | Pass | n/a |
| 9 | Admin only; nothing new for Lead or Engineer; no customer detail in checkpoints | S `role-matrix` (550), `manifest-completeness`, `canary-masters`, `engineer-import-rule`; I `config/master-snapshot-repository.test.ts` ("names a customer by its ID alone") | Pass | 51 to 54 |
| 10 | Responsive and accessible | E at 360, 768 and 1366 px with axe | Pass; a 320 px width is not tested as such | n/a |

### AQP-583 (14.02, read and preview)

| AC | What it asks | Evidence | Result | Hand |
|----|--------------|----------|--------|------|
| 1 | Admin only, refused before the body | S role matrix; U `customer-import-route` | Pass | 52 |
| 2 | File limits, zip pre-check, bounded reader | U `customer-import-zip*`; S `zip-vs-jszip`, `reader-rules`; E refusal cases | Pass | n/a |
| 3 | The heading rule; styling never refuses | U `customer-import-header`, `heading-contract`; E | Pass | 47 |
| 4 | Cell kinds and phone split | U `customer-import-cells`, `read-customer-workbook` | Pass | 34 to 36 |
| 5 | Matching and what each row shows | U `customer-import-plan*`; I `customer-import-reader` | Pass | 35, 36, 44 |
| 6 | Cleared fields and removed numbers in words | U `preview-view`, `preview-texts`; E preview case | Pass | 36, 38 |
| 7 | "To restore" group | U plan; I reader and download | Pass | 44 |
| 8 | Problem rows and warnings, every reason, no value in logs | U `customer-import-checks`; S `log-canaries` | Pass | 36 |
| 9 | Stateless preview, signed token, no `.xlsx` in the repository | U `customer-import-token` (20); CI step `check-data-files.ts` | Pass | n/a |
| 10 | States, speed, responsive, accessible | E; CI timing line 1,626 ms | Pass in CI. The host is timed by hand, one run (AQP-586 AC-3) | 35, 57 |
| 11 | "What the file must look like" | U `file-help`; E case | Pass | n/a |

### AQP-584 (14.03, password, confirm, result)

| AC | What it asks | Evidence | Result | Hand |
|----|--------------|----------|--------|------|
| 1 | Tick box, counts, problems-only bar | U confirm hook, dialog, view; E tick-box case | Pass | 38 |
| 2 | Password before the file; shared lock | S `customer-import-confirm-route` (22); I `confirm-lockout`; E wrong password | Pass | 38, 39 |
| 3 | Token and file checks; Preview again | U `confirm-checks`, `confirm-hook` | Pass | n/a |
| 4 | All or nothing; 2,000 rows within 30 s, also behind a transaction-mode pooler | I failure injected after each statement; `confirm-load` (3) | **Partial:** the pooler part is not tested (GitHub #1118, post-G8, RISK-057) | 59 (timing, 186 rows) |
| 5 | What is written | I `customer-import-write` (13), `confirm` (21) | Pass | 40, 46 |
| 6 | A row changed since the preview is skipped | I ADR-023 12.2.8 cases and the 30 s margin | Pass | 44 (the wait) |
| 7 | One press, one result | I replay and concurrent confirms | Pass | n/a |
| 8 | The result screen | U `result`, `result-view`; E | Pass | 39, 45 |
| 9 | Audit of an import | I `confirm` (entries in the same transaction, no value); U `audit-events` | Pass | 42 |
| 10 | Notices on the customer page after an import; dialog accessibility | U `customer-origin`; I origin read | **Partial:** no automated run of import, then notice, then edit, then no notice. Covered by hand (QA4-N3) | 40, 41, 46 |

### AQP-585 (14.04, download)

| AC | What it asks | Evidence | Result | Hand |
|----|--------------|----------|--------|------|
| 1 | Active customers only, all numbers, no rate | I `customer-download.test.ts` (12) | Pass | 49 |
| 2 | Admin only, no caching | S role matrix; U `customer-download-route` | Pass | 53 |
| 3 | Audited, no value; 503 and no file on failure | U `customer-download-service`; I | Pass | 42 |
| 4 | File name | U | Pass | 37, 48 |
| 5 | The exact format, read back | U `customer-sheet-format`, `customer-list-writer`; I | Pass | 49 (by eye only) |
| 6 | Plain cells only | U writer | Pass | n/a |
| 7 | Round trip and the way back | I round-trip cases: every row "No change" | Pass | 50 |
| 8 | Where it is offered, states, success line | U `download-view`, `download-hook`, `screen-reset`; E `masters-customer-download.spec.ts` | Pass (one case flaky, section 2) | 37, 47, 48 |
| 9 | Responsive and accessible | E | Pass | n/a |

### AQP-586 (14.05, documentation and both-set-up verification)

| AC | What it asks | Evidence | Result |
|----|--------------|----------|--------|
| 1 | Architecture record merged first | #1100 (`9911376f`) merged before #1101 | Pass |
| 2 | Release-note lines; rollback SQL and resync proven | `release-notes-r1-to-cr03.md`; migration test proves the rollback note and the resync | **Partial:** backup, blank clears, Mobile replaces, deleted Code restores and keep the copy are there. The lines on a leading zero Excel has already dropped, and on two run-together numbers importing as one, are **missing** (QA4-N1) |
| 3 | Web-host package import and download smoke; Windows install check; 186-row rehearsal; NFR-037 timing of record | No workflow runs an import or a download; no rehearsal record; AQP-637 and AQP-638 are To Do. The 186-row generator exists (`tests/support/customer-workbook.ts`) | **Open until the hand run.** DL decision of 28 Dec, option (a), relayed by the orchestrator: the hosted half is the import, download and timing steps of the appendix; **the Windows half (install check and the NFR-037 rehearsal timing) moves to the KG-12 local-install test, alongside DEF-087 and DEF-163** |
| 4 | Follow-up issues | #1005 (TD-CR04-1) and #997 to #1004 (R-C4-1 to R-C4-10) exist | **Partial:** no issue found for R-C4-11 to R-C4-14 (QA4-N2) |

**What option (a) covers, and what it does not**

* **Covers, on the hosted preview:** an import and a download with invented data (steps 31 to 50); the preview of 2,000 rows, which saves nothing, and the Confirm of 186 rows, each timed once (steps 56 to 59). Pass line: 10 s. NFR-037 also sets 5 s for the 186-row import; QA reads the number against both.
* **Does not cover:** the Confirm of 2,000 rows on the host (CI's load test shows only that it ends within the 30 s budget); the slowest of three runs, which is the figure of record; a CI smoke job on the web-host package (AQP-637, not built). A stopwatch includes upload and screen time, so a reading within the line is a safe pass and a reading over it needs the server's own time from the log.
* **So NFR-037 stays partly verified** after this run. A 2,000-row Confirm was left out on purpose: it would leave 2,000 customers on the preview, and there is no way to delete many at once.

## 4. Open items from the story reviews

| Item | State today | Severity | Due |
|------|-------------|----------|-----|
| SQR-19: in Firefox the pressed look may be lost on the customer page's action bar and on **Add phone number** | **Open. No record that the manual check was done.** The delta reviews say "before G8"; the orchestrator's comment on AQP-582 (22 Dec) moves it to the DL's CR-04 screen check before H1. Step 55 of the appendix does it | Minor (look only; the press still works) | Do it in this sitting, which meets both dates |
| SQR-16 (GitHub #1103): two Admins editing one customer's phone numbers, the second save drops the first | **Open**, tech-debt. No security effect | Minor | Not a pre-G8 item (the issue says so) |
| SQR-26: a failed read on opening a customer shows the error page with retry, not the list with its own error | **Closed by ruling** (ux-spec 0.52 accepts it; AQP-582 `delta-4.md` section 4). The final standards review lists it as not re-verified; it needs no further work | none | n/a |

## 5. DL-941 pre-check for migration `20261222120000_customer_master_details`

| Set-up | State | Source |
|--------|-------|--------|
| Hosted preview | **Done and passed.** 23 Dec: audit rows 126, already applied 0, customers with hidden or control characters 0. The migration then applied; the preview was updated to `bf9b3a34` | Check sheet section 8; DL-947 |
| Demo copy | Reading passed 23 Dec (50, 0, 0). Its update waited for the DL's backup; QA found no later record that it was updated | Same |
| H1 (live) | **Still owed** before the migration first reaches it (runbook step) | DL-941 |

* **The stall:** the migration waited about 30 minutes on a lock left by the read-only wrapper on a web query screen (DEF-239). The DL ended that session; no data changed. The sheet now tells a web screen to use the plain query only, and the hosted pre-flight (ADR-025) now stops a deploy that would wait on a lock. QA reads DEF-239 (AQP-666, In QA) as **closable**.
* **Nothing more is owed on the hosted preview.** The migration is recorded there and is not run again.
* **Two small record points:** the three counts were not posted on AQP-582 as `project-state.md` asked (they are in the sheet and DL-947). For the demo copy, DL-947 says no re-run is needed while the sheet says to run the query again if its data changed. Run it again; it takes a minute.

## 6. Defects, gaps and what ACCEPT needs

### New items (not filed; for the orchestrator to file)

| ID | Severity / type | Item | Linked | Suggested owner |
|----|-----------------|------|--------|-----------------|
| QA4-N1 | Sev-4, documentation | The release note lacks two lines AC-2 asks for: a leading zero that Excel has already dropped cannot be recovered; a run-together pair of numbers imports as one entry. **Expected:** both lines under "Read before your first import" | AQP-586 AC-2; TR-015 | product-manager |
| QA4-N2 | Sev-4, process | No `architecture` GitHub issue for R-C4-11 (two multipart readers), R-C4-12 (restore of a deleted customer), R-C4-13 (exact format), R-C4-14 (no length bound in the database), which the sizing added later. **Expected:** R-C4-1 to R-C4-14 issues linked from AQP-581 | AQP-586 AC-4 | orchestrator |
| QA4-N3 | Sev-4, test gap | "Added by an import on ..." and "Brought back by an import on ..." are tested as logic and as a database read, never as a rendered page, and no automated run goes from import to notice to edit. No product fault seen | AQP-582 AC-4; AQP-584 AC-10 | developer (hardening or later) |

Also record, not new: the flaky download case (add to DEF-247, link DEF-214). DEF-213 (AQP-640, "Back asks Leave without saving?") passed at all three widths on the reviewed commit and can be closed.

### What ACCEPT needs

1. The appendix run by the DL and the customer: all parts Pass.
2. **PRF-01 (Major, performance review):** fixed, or rated down with the DL's confirmation of the customer numbers expected. CLAUDE.md section 9 rule 3 allows no waiver without the DL's word.
3. **AQP-586 AC-3, hosted half:** the import, download and timing steps of the appendix pass. The Windows half is carried to KG-12 and is not a condition here.
4. A fully green CI run on the G8 candidate (the run on `9ba739b0` is green; the candidate will be a later commit).
5. QA4-N1 to N3 and SQR-16 do not block.

If items 1 to 4 are met, QA's recommendation becomes **ACCEPT**.

### Information, not a defect

A row whose customer was added or changed by hand **in the 30 seconds before the preview** is skipped at Confirm as "changed or deleted in the meantime" (ADR-023 12.2.6, chosen so that doubt never writes). An Admin who edits and imports straight away may meet this. The appendix asks for a one-minute wait.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/07-qa/cr04-final-qa-report.md` (not committed)
- Jira / GitHub updates: none (read only)
- Open questions: PRF-01 volume (2,000 or near 200 customers)
- Risks raised: none new
- Recommended next agent: orchestrator (file QA4-N1 to N3; ask the DL the PRF-01 question)

---

## Appendix: CR-04 acceptance sheet (customer list), steps 26 to 63

**Do not start until the G8 candidate is deployed to the hosted preview; check the version first**

**For the sitting, use `docs/07-qa/g8-candidate-regression.md`, Part 2.** It holds these steps with the screen words of the candidate, and new ones. This appendix is kept as the record.

This runs in the same sitting as the R-2 and R-3 sheet, so the step numbers carry on from it. It can also be read on its own. Time: about 55 minutes on a computer, not counting the optional deleting in step 61.

If you have already done steps 0 and 1 at the start of this sitting, go to **Before you start**.

### Step 0: the database version (do this first)

**0.** In your hosting dashboard, open the query screen of the hosted preview's database. Paste only this one line and run it:

`SHOW server_version;`

You should see: a number of **14 or higher** (for example 16.4). If it is **lower than 14, stop** and tell the orchestrator. Do not go on.

**Done.** Number you saw: **18.7** (run by the DL on the hosted preview, 2026-12-28; 14 or higher is needed by the `string_to_table` query of AQP-689)

### Step 1: check the version

**1.** In the hosting dashboard, open the latest deployment of the hosted preview and read the **commit** it was built from. The About page always says "Version No: 1.0", so it cannot be used. It must be the G8 candidate: `c6b8a60c` (full SHA `c6b8a60c2c0eb76dde256859dc29f895fa3a98bc`). A later commit counts only if the orchestrator confirms that only documents differ. With any other commit, stop and tell the orchestrator. Do not send the site address.

Commit you saw: ______   Date: ______

### Before you start

* You need the Admin sign-in, a spreadsheet program that saves `.xlsx` (Excel), a phone with a stopwatch, and Firefox for step 55.
* **Use only the invented data written here. Do not open or use your real customer list.** The steps change only customers whose short names start with **ZT** or **ZQ**.
* If ZT customers are left from an earlier run, type **ZU** wherever this sheet says ZT, and **ZR** wherever it says ZQ.
* A file you download here holds **every** customer on the preview. Keep it on your computer, do not send it to anyone, and delete it at the end. Take pictures of ZT rows only.
* Five wrong passwords in a row lock every password box for 15 minutes. You type one wrong password here, on purpose.
* If something differs from "You should see", mark **Fail**, write what you saw, and tell the orchestrator. Then do the tidy-up if you can.

### Part A: the customer page and editing

**26.** Sign in as Admin. Open **Customers**.
You should see: the columns **Customer, Short name, Phone, E-mail, Rates**, and the buttons **Download the current list**, **Import from Excel** and **Add customer**.

**27.** Press **Add customer**. Type only Short name **ZTSAME** and Customer name **ZT Same Traders**. Press **Save customer**.
You should see: **ZT Same Traders was added. Every rate starts at the current default. The change is in the audit log.** Every other detail reads **Not entered**.

**28.** Go back to **Customers** and press **Add customer** again. Type Short name **ZTCHANGE**, Customer name **ZT Change Works**, State **Example State**, E-mail **change@example.test**, Pincode **60001**. Click into another box.
You should see under Pincode: **This is not 6 digits. It will be saved as typed.**
Now empty the Pincode box. Enter two phone numbers, **+99 555 0167** and **+99 555 0168** (press **Add phone number** for each new box). Press **Save customer**.
You should see: saved, with **Phone numbers (2)**.

**29.** Press **Edit customer**. Type Customer type **Primary**. Press the remove button of phone number 2.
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

**35.** In **Customers**, press **Import from Excel**. Press **Choose file**, pick `zt-customers.xlsx`, press **Preview import**. If nothing appears after 30 seconds, write that down, reload the page and try again.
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

**40.** Open **Customers**. Open **ZT Alpha Pumps**.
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

### Tidy up

**60.** In **Customers**, delete **ZT Same Traders**, **ZT Change Works**, **ZT Alpha Pumps**, **ZT Beta Valves** and **ZT Gamma Tools**.

**61.** The 186 **ZQ** customers of step 59: there is no way to delete many at once. Either delete them one at a time (type ZQ in Search) or leave them on the preview as test data. Write which you did: ______

**62.** If you made **ZT Test Engineer** in step 51, **Deactivate** it on the Users page.

**63.** Delete from your computer `zt-customers.xlsx`, `zt-bad.xlsx`, both `zq-timing` files and every `Customer-Master-...xlsx` file you downloaded.

### Results

| Part | Steps | Pass / Fail | Step and what you saw, if Fail |
|------|-------|-------------|--------------------------------|
| Database and deployed version | 0 and 1 | | Step 0 passed on 2026-12-28 (PostgreSQL 18.7). Step 1 still to do |
| A: page and editing | 26 to 30 | | |
| B and C: file and import | 31 to 42 | | |
| D: deleted customer | 43 to 46 | | |
| E: bad file | 47 | | |
| F: download | 48 to 50 | | |
| G: Engineer | 51 to 54 | | |
| H: Firefox | 55 | | |
| I: speed | 56 to 59 | | |
| Tidy up done | 60 to 63 | | |

Run by: ______ (role only)   Date: ______
