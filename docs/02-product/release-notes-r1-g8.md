# Release Notes — Accucut RFQ Portal, Release 1

> Written from the release plan (section 5.5 and later), the PRD, master's G8 readiness decisions
> (decision 5) and the decision log (DL-753, DL-755, DL-758, DL-776, DL-780, DL-785, DL-803, DL-804, DL-805). The frozen
> head, the package of record, the regression of record and the readings were filled in for N on 15 December 2026 (DL-803) and are
> restated for N-5, `543cb520`, on 21 December 2026 (DL-932; KG-10 restated on the delivery lead's answer A to DL-930).
> On 21 December 2026 one more known limit, KG-13 (DEF-238, Sev-2: a deadline time typed by keyboard can lose a digit), is added on the delivery lead's
> "Fix in first update" (DL-935). Nothing else in the notes moves.
> The two placeholders, the G8 sign-off date and the gate-log reference, are filled from the G8 record: the delivery lead
> signed G8 on 22 December 2026. The sign-off also takes in the iPad known gap (S6, choice (a)) and the package copy
> (S15, keep). Nothing in it is a promise of a date.
> Written for the delivery lead and the customer's managing director. No cost figures, no personal data, no addresses.

| Field | Value |
|-------|-------|
| Product and version | Accucut RFQ Portal, Release 1 (the About page reads "Version No: 1.0") |
| Release date | 2026-12-22, the G8 sign-off date (there is no go-live date in this file; see "What G8 does and does not approve") |
| Owner | product-manager |
| G8 decision | the G8 record in `docs/00-governance/gate-log.md`, signed 22 Dec 2026 (DL-939) · Human approver: Santhosh (delivery lead) |
| Frozen head (N-5) | `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (the squash of PR #1182, AQP-643, on `master`; the frozen head of record, DL-932). It replaces N, `eadb32e024554aa4d8ecf13b15314374f9d3a213` (DL-803), which is an ancestor of it and is now reference only |
| Build the hand checks run on | N-5, the frozen head above (the squash of PR #1182, AQP-643; Windows package run 50742183291). The earlier hand-check builds, N-quadruple-prime `eeec42227edc1f6bdac8bb743e5398bdab1b66f6` (PR #1180) and N-triple-prime `2370748edd2e46c7c0e971fce7b4f3683dd3160e` (PR #1178), are not the build of record (DL-910, DL-919) |
| Package of record | `accucut-0.1.0-543cb52-win-x64.zip`, SHA-256 `5c2aea7ffa851d46bc7682f7f0c4d01ea5c584198f656bf15bf5d6fc23402b99` (the Windows install package built from N-5, Windows package run 50742183291, artifact `accucut-windows-package`; the zip's own hash, not the artifact's). The run's install-script tests (Pester) passed: 639 passed, 0 failed. **Keep this exact file: it cannot be rebuilt byte-identical, and its CI copy expires on 2027-01-04 (RISK-058).** At the G8 sign-off of 22 December 2026 the delivery lead decided to keep it (S15) and will copy the package from run 50742183291 before 2027-01-04 (the artifact expires 2027-01-04T06:39:30Z), checking the zip's own SHA-256 against this record. See "Deployment & Rollback" |
| Regression of record | CI run 50742183282, N-5's push run on `master`, attempt 1: 7 of 7 jobs green; end-to-end tests 3,012 passed, 184 skipped, 0 failed, 1 flaky. The one flaky test is FLK-1178-01, the known pre-existing flake in `estimate-review-action-bar.spec.ts` (it failed once and passed on its retry; accepted by the coordinator, recorded on #1179 and in the DL-312 list, to be fixed after G8) |

## What G8 does and does not approve

**G8 does not approve go-live anywhere.** It signs off the product at the commit named above. The customer goes live on
the hosted website, which is its own release (Hosting release H1) with its own decision: master recommends and the
delivery lead approves (DL-753 (c4), release plan 5.6). The temporary hosted preview is not a delivery target: it is
where the customer tests, and it has no background worker, so it sends no e-mail, takes no backups and runs no
scheduled jobs.

**Rule that does not change: the 10 December Windows package (`b5136464`), and anything built from the older frozen
commit `4a9b59d3`, is never installed or deployed for anyone.** The older frozen commit is replaced by N-5, and its package
by the package of record above. This is a statement, not an item the delivery lead accepts: the unzipper limit that once
came with it (KG-11) is closed, because N-5 holds the fixed library copy (N-5 is a later commit than N on `master`, and
the security check, Stage 7, is green on its push run).

## Highlights

1. **Estimates, from request to Excel, in one place.** A Lead or Admin assigns an estimate to an Engineer. The Engineer
   fills in a guided form for each part and presses Calculate, and never sees a cost. The Lead or Admin checks the
   figures and the formulas, approves and locks a price, and downloads an Excel file that follows the worksheet's own
   layout.
2. **Costs stay with the people who may see them.** Engineers never receive a cost, a rate or a formula, on any screen,
   in any download or in any response from the server. The Admin has an audit record of approvals, unlocks, price
   overrides, master-data edits and password steps.
3. **The Admin controls the rules.** The Admin changes fields and formulas with Excel-style re-lettering, with versions,
   named checkpoints, a change history and a password check before the risky steps.
4. **Works on a phone, a tablet and a desktop**, in the "Red Leads" brand, to the WCAG 2.2 AA accessibility target.

## New Features

What shipped, in the order a user meets it. Source: PRD section 4 and the release plan (section 5 and 5.10). The right
column names the requirement numbers so that each line can be checked. Nothing here is listed unless it is in the PRD
as in scope for Release 1.

| Area | What a user can do | Requirements |
|------|--------------------|--------------|
| Sign-in and accounts | Sign in and out; change your own password (10 to 128 characters, with a number and a symbol); sessions end after 12 hours. The Admin creates, edits and deactivates users, sets roles, and resets passwords (the person must choose a new one at the next sign-in). There is exactly one Admin at a time, and the Admin can hand the role to another user in one confirmed step that asks for the password again | FR-001, 002, 004, 005, 006, 098, 099 |
| Roles and confidentiality | Every screen and every server route is limited to what the role allows. Engineers never receive a calculated value, a rate or a formula | FR-007, 008, 051 |
| Audit record | The Admin reads who did what and when: approvals, unlocks, price overrides, quantity warnings, master-data edits, cancelled approvals and removed prices | FR-011 |
| Masters and settings | The Admin keeps the Process Master, Customers (name, short name and a rate for every process item), Material Master, the exchange rates and the Treatment / Color list. Settings show when the last weekly backup ran, with a "Backup late" notice after 8 days and a "Disk nearly full" notice | FR-012, 013, 014, 015, 016, 017, 018, 105 |
| Calculation | A formula engine calculates every cost column from the master data, as the worksheet does, on the server, in dependency order, with the rates and master values used recorded for each calculation. A divide by zero shows a dash and never stops a calculation | FR-020 to FR-031 |
| Tasks and queues | A Lead or Admin assigns a task to an Engineer with a customer, a subject, a title, a folder path (shown as a link with a Copy path button) and a deadline. Open, Overdue, Closed and Ignored tabs, overdue marked by colour, icon and words, a bell with the overdue count, search and filters, reassigning and changing a deadline, a Lead's default "Assigned by me" filter | FR-032 to FR-042, 102 |
| Estimate workspace (Engineer) | A parts tree of five kinds of row (Main Assembly, Sub-Assembly, Part, Sub-part, Fastener), Sub-Assemblies nesting to 10 levels, a guided form in the worksheet's eight sections, Enter moves to the next field, an optional part picture (paste, drop or camera), Save at any time with a warning before leaving unsaved work, an automatic save every 30 seconds, a count of complete inputs, a warning if a row has a quantity of 0, and a parts-tree panel whose width you can drag or set with a button | FR-043 to FR-057, 104, 112, 117, 118 |
| Cost review (Lead and Admin) | See every input the Engineer typed next to the outputs; see every calculated field in six stages with its formula (View Cost Details); edit the inputs and the parts tree of a Draft or Prepared estimate; recalculate; the total is hidden, and approval is blocked, until the figures are current. A "Tool Cost" tile shows the total Tool Cost | FR-058 to FR-061, 100, 101, 115, 116, 121 |
| Approval | Approve and lock with an Approved Quote Price (pre-filled, editable, an optional reason); unlock with a reason; a notice if rates or the configuration changed since the last calculation; "Send back to Engineer" with a reason; set an RFQ to Ignored with remarks; "Mark as quoted"; a "Downloaded" marker on the Excel file. The status runs Draft, Prepared, Approved, Quoted, plus Ignored | FR-062 to FR-065, 103, 106, 109, 110, 111, 122 |
| Admin controls on approvals | The Admin cancels an approval (reason and password) and, as a separate step, removes its price (password again). The price then reads "Not set yet" everywhere | FR-107, 108 |
| Excel export | An .xlsx in the worksheet layout (columns A to BO, one row per part in depth-first order, the picture in column C, one total and the total Tool Cost). Two tabs, "Quotation" (values) and "With formulas". Only while a calculation is current. Named `<Customer Short Name>_<Subject>_<DD-MM-YYYY>.xlsx` | FR-066 to FR-071, 119 |
| Admin: fields and formulas (Release 2 part) | The worksheet as a column list; a formula editor with autocomplete, live check and a preview; add an input, an output, or an input with its cost column; automatic re-lettering; delete a field only when no formula uses it; an immutable version for every change; named checkpoints with revert; a change history; a password check before formula save, field delete and checkpoint revert | FR-072 to FR-080 |
| E-mail features (built, switched off) | Assignment e-mail, overdue e-mail within 5 minutes, the 11:00 IST daily digest, no duplicate sends, a log with retries, the alert switch and a test e-mail, and the e-mailed password reset link. **All of this is built and tested against a test mail server, and is off.** See KG-2 | FR-003, 019, 081 to 084 |
| Look and feel | Mobile, tablet and desktop layouts; the "Red Leads" brand; loading, empty and error states; every date as dd/mm/yyyy in IST; room beside the form reserved for a future drawing | FR-085 to FR-089, 120 |
| Install and update (Windows) | Install and update on a Windows Server from a release package, with the web service and the worker as Windows services | FR-091 (built and CI-proven; see KG-12) |
| Admin's own forgotten password | If the Admin forgets their own password while e-mail is off, a server administrator runs an emergency command on the server that sets a temporary password, and the Admin must choose a new one at once. There is no web page or route for it | FR-113 (Windows install only) |

## Improvements (the customer's own change requests, built before G8)

**Changes the customer asked for on 17 November (CR-01).** The portal is named "RFQ Portal" on its pages, tags, About
page and e-mails (FR-009, 010, 089). The input and result screens are more compact (NFR-031). A task takes the customer
from the Customer master, a subject and a short name, set by the Lead or Admin (FR-032, 042, 013). The Excel file name
starts with the customer's short name (FR-071). The parts tree has five kinds of row and a resizable panel (FR-043,
112). Statuses were reworked, with Ignored, Mark as quoted and the Downloaded marker (FR-102, 109 to 111).

**Five changes from the customer's review of 30 November (CR-02), confirmed by the customer on 5 December 2026:**
assemblies and sub-assemblies show eight fields; a Sub-Assembly can hold Sub-Assemblies (10 levels at most); the Excel
file has a "Quotation" tab and a "With formulas" tab; dates read dd/mm/yyyy; and the Lead's and Admin's tile reads
"Tool Cost". (The customer did not answer one further sentence, "part calculations and totals are unchanged"; the
delivery lead closed it on their own word, DL-602 (4). It is not written here as a customer-confirmed line.)

Three notes that go with CR-02: the date in the Excel file name is written with hyphens; **the "With formulas" tab shows
rates, exchange rates and material figures to anyone the file is forwarded to, and the customer will delete that tab
before forwarding**; and an estimate calculated before CR-02 keeps its assembly figures until it is recalculated.

**Design note: the cost view's right column (the L7-3 amendment; ux-spec 0.65, commit `8dcf29ab`, DL-785).** On the
Lead's and Admin's cost view, from 1024 px wide, the page keeps room for a scrollbar on every page, short or long. The
layout ruling's right-column width of 710 px (plus or minus 2) at 1366 px is therefore **measured after any reserved
scrollbar**: 710 px with no scrollbar, and **695 px (plus or minus 2) with a classic 15 px scrollbar**. Both pass. This
is a clarification of the ruled number, not a design change.

## The no-dash and wider-page changes (20 December 2026, AQP-643)

**Why.** While testing on 20 December the delivery lead again saw a lone hyphen ("—") where a part, sub-part or fastener
had no figure yet, on the Lead's and Admin's screens. The rule that followed, for the screens named below (SCR-06, SCR-07,
SCR-10 and the two Admin formula screens SCR-17 and SCR-18): **no bare dash. Where nothing was typed or nothing exists,
the cell is empty; where a figure cannot be worked out, the screen says "Not available".** It came in three builds, all
on `master` (DL-910 to DL-929). **No calculated value changed in any of them:** every figure, total, rate and formula is
the same as before; only what is drawn where there is no figure is different. This is not a claim about every screen of the
portal: see "Left as decided" at the end of this section.
Engineers still see no cost, rate or formula on any screen (NFR-002); every screen named here is for a Lead or Admin.

**In N-triple-prime (PR #1178, `2370748e`):**

- **No dash in the parts tree.** On the Lead's and Admin's cost review (SCR-06), a part, sub-part or fastener with no
  figure yet shows nothing in its figure place, not a dash. A screen reader still hears "No figure yet" at the end of the
  row's name. A row with no count typed shows no "count" at all. "Cleared" is unchanged.
- **The open row's line is shorter.** It shows "This row: ..." only when there is a figure, and the count only when one was
  typed, so a row with neither shows no line at all. The "View cost details" link on that line appears only once the
  figures are current, as it already did in the tree.
- **A wider page.** On a wide screen every page can now grow from 1320 px to up to 1600 px (1600 px at a 1920 px screen).
  Up to about 1570 px wide, nothing changes. The forced password-change page, which has no menu, is a little wider at
  1366 px.
- **"Cleared" on the Tool Cost tile.** When the figures have been cleared, the Tool Cost tile says "Cleared", like the
  Total Unit Production Price tile, and not a dash.
- **"Not available" where a figure cannot be worked out.** The Tool Cost tile and the Total Unit Production Price tile
  (SCR-06), the row box and each stage's total heading on the cost details page (SCR-07), and the rupee, "$" and "€"
  figures in the open row's line say "Not available" (in italics in the tiles, the row box and the stage heading, plain in
  the row's line) and not a dash. Typical causes are an exchange rate that was never saved or a division by zero. A real
  zero still shows as a figure. On SCR-07, when no count was typed, the note under the row box leaves the count out.

**In N-quadruple-prime (PR #1180, `eeec4222`):**

- **The parts tree says "Not available".** In the tree on SCR-06, a part whose figure cannot be worked out shows the
  italic words "Not available" in its figure place. The last dash among SCR-06's main values is gone.
- **"How the total is built" (SCR-06).** An untyped count is an **empty cell**. A part whose price cannot be worked out,
  and the total when any row's price cannot be, say "Not available". **Assembly rows (Main Assembly and Sub-Assembly)
  show an empty BG cell: an assembly has no price of its own.**
- **The cost details page (SCR-07).** A value that cannot be worked out reads "Not available" in the value column, with no
  unit after it, and in the worked line under the name (for example `BJ = 451.3981 / 0.0000 = Not available`). A number
  that went into the working and has no value, such as an exchange rate that was never saved, reads "Not available"
  there too. The note "How to read the working" now says "Not available means there is no figure, for example after a
  division by zero or when an exchange rate has not been saved." Only the words changed; nothing is calculated or
  rounded differently.
- **The export preview (SCR-10).** "The rows in the file" shows an **empty cell** wherever the Excel file's own cell is
  empty, instead of a dash: an untyped count, **an empty BG cell and an empty Tool Cost cell on an assembly row**, and any
  other cell the file leaves empty. **SCR-10 does not say "Not available"**: it mirrors the file, and the file's cell is
  empty. So for a part whose price cannot be worked out, SCR-06 and SCR-07 say "Not available" and SCR-10 shows an empty
  cell. (Only an Admin's formula change can produce that case, so it is rare.) The Excel file itself is unchanged.

**In N-5 (PR #1182, `543cb520`), the build the hand checks run on** (N-quadruple-prime is no longer that build):

- **"How the total is built" on a phone (SCR-06).** On phones, below 768 px wide, the table shows **one card per row**:
  names no longer break in the middle of a word, and the price (BG) is always on screen with no sideways scrolling.
  **Tablet and desktop are unchanged.**
- **The Admin's formula editor (SCR-18), "Try it on a sample row".** The preview says "Not available" where a value, or the
  result, cannot be worked out, instead of a dash. Nothing is calculated or checked differently.
- **"Shows in the cost details as" (SCR-18) and the fields list (SCR-17).** Where there is no formula, the cell shows
  nothing, not a dash: an input has no formula by design. A screen reader still hears "No formula".
- **No values changed.** The Excel file, every calculation and every stored value are as before.

**What to check by hand on N-5** (delivery lead): that no bare "—" shows as a main value on SCR-06, SCR-07 or SCR-10;
that assembly rows show an empty BG cell in "How the total is built", and an empty BG cell and an empty Tool Cost cell on
the export preview; that an untyped count is an empty cell in both tables; that on a phone the "How the total is built"
cards show whole names and the price without sideways scrolling; that the formula preview says "Not available" and that
an input in the fields list shows nothing under "Formula"; and that the Lead's pages use the wider space at 1920 px wide.

**Left as decided.** The Engineer's screens, the Excel file and every calculation are unchanged. The row line of a part
whose figures are missing altogether is also left: the data cannot reach that state. **Dashes remain in a few places that
no ruling covered, and are not claimed fixed** (QLT-N5-05): the "Saved by" cell of the starting checkpoint on the
checkpoints page (SCR-21), which no person saved, left by decision; the audit log's "before" and "after" for a stored
change that cannot be described; and an internal design-system page. The Admin dash sweep is closed: nothing more is
changed without the delivery lead's word.

## Fixed Issues

The full list of defects closed in the final review and the regression is in QA's G8 regression summary
(`docs/07-qa/g8-regression-summary.md`). The lines below are the ones the customer or the delivery lead should know.

| Defect | Summary |
|--------|---------|
| DEF-200 (AQP-567, #1033) | The Lead's and Admin's cost view sometimes missed its 200 ms page-speed limit by a little on slower test machines. The fix loads the parts tree on that page in slices just after the first paint. **Fix merged, pass at the frozen head (N-5), 2 of 2 Nightlies, no misses (DL-932): the cost view's median blocking time was 97 ms (Nightly 50746850173) and 116 ms (scheduled Nightly 50749545261), against the 200 ms line; DEF-200 can close.** (A third run, 50749033467, was cancelled; it is neither a pass nor a miss.) It closes when two `master` Nightlies after the frozen head each pass on the cost view (at most 200 ms, median of 5); that is now met. If the cost view alone misses after sign-off, nothing is reverted: DEF-200 stays open and the miss goes to the delivery lead the same day. Only a new regression caused by the fix is a reason to revert; that is done by a new pull request, and its package is not installed until master has read it and the delivery lead agrees (DL-806, DL-781 (iv)) |
| DEF-152 (AQP-508, #848, Sev-1) | **Words typed in a row of the parts tree could be lost after going Back.** On the Lead's review page, after a row link in the parts tree was pressed and then Back was pressed, choosing "Keep editing" could show the first row's saved text and drop what had been typed in the second row. It was found in the final review in a pending change (#845), never on `master` (QA's own run on the earlier `master` did not show it), and the fix merged with that change (`e67ec7ee`). **The check on a real phone passed (H-1, 22 December 2026):** on an iPhone 17 Pro Max, iOS 27.0.1, Safari 27.0.1, on the release build (N-5, `543cb520`), going back with Safari's Back arrow, all 11 steps passed: nothing typed was lost, the question appeared when something was unsaved, "Keep editing" kept the words, "Leave without saving" left the page, and "Save draft and leave" kept the page open with the not-saved message, as expected when a value cannot be saved (step 5 of the sheet). The edge swipe was not tried and no iPad was used (see "Not checked on a real iPad" under Known Issues). The defect was closed at the G8 sign-off of 22 December 2026 (S1; DL-938 (1), DL-939) |
| DEF-087, DEF-163, DEF-173 (three Sev-2 defects on the Windows route: backup restore, safe database updates, the update from a folder path) | The fixes are merged and proven by the Windows automatic checks (Stage 13). **Real-hardware proof is deferred with the local install** (DL-753, DL-755). They are not waived as defects. DEF-163's and NFR-010's proof on the website is an H1 release item |
| Other closed defects | See QA's G8 regression summary |

## Known Issues & Workarounds

The delivery lead accepts these in writing at the G8 sign-off (decision 5). Each is a decision already taken. None is a
new surprise. "First update" means the update that follows go-live (release plan 5.7); no date is set for it here.

**Good to know (by design, not a fault; not a known issue):** After an input changes on a Prepared estimate, its figures show as Cleared until Recalculate is pressed, but the Task queue still shows it as Prepared: open the estimate to see whether it needs Recalculate. This is by design (DL-936).

### Product limits

| ID | Issue (plain words) | Workaround | Planned fix |
|----|---------------------|-----------|-------------|
| **KG-2** | **E-mail is not proven by a real send at G8; it stays off on every environment until MAIL-1 to MAIL-4 pass on the web portal.** This includes the password reset link, so no e-mail of any kind is sent in this release | Late tasks are seen on the Overdue tab. A forgotten password is reset by the Admin (Users, Reset password), and the person chooses a new one at the next sign-in. | The delivery lead runs MAIL-1 to MAIL-4 on the web portal after G8; then the switch is turned on by the delivery lead or Accucut IT. H1's own go-live still needs a test send from the H1 host |
| **KG-7** | The largest estimates take longer to download as Excel. Up to 50 parts with 50 pictures downloads within 10 seconds. The largest the portal allows (500 parts, up to 500 pictures) takes up to about a minute (14 to 67 seconds on the delivery PC). A known limit, not a fault | Wait for the file. If a very large export fails, tell the Admin | None scheduled. The timing is taken on the web host (H1) |
| **KG-8** | **The rates are not pre-filled on a new install.** The Process Master and Material Master start with names and units and no values. A rate left empty prices at 0 | Before creating the first customer, the Admin types the 15 Process Master rates and the three materials (price per kg, specific gravity, scrap rate) and the two exchange rates from the delivery lead's sheet, and a second person reads each value back. **Order matters:** a customer copies the rates when it is created, so a customer created first starts at 0 | None. Pre-filled rates are parked (FR-114) |
| **KG-9** | **A checkpoint covers fields and formulas only, not master data.** Every change to a rate, material price, exchange rate or list is in the audit record with the old and new value, but a checkpoint cannot restore them | To undo a wrong rate, type the old value back; the audit record shows it. Save a checkpoint before changing fields or formulas | CR-03, after G8. It will be carried by the website's first deploy |
| **KG-10** (PRF-G8-05, Minor) | **Very large estimates make the Lead's and Admin's review page busy for longer.** On an estimate of about 500 rows (parts and sub-parts together, the most the portal allows), the page can take up to about half a second to respond to the first tap or key after it opens; smaller estimates are not affected. **This limit applies to estimates well above typical size.** The delivery lead's answer to DL-721 (b), 21 December, recorded by master as DL-934: Accucut's estimates are under about 250 rows, and none above that are in use or expected; PRF-G8-05 stays Minor, as a watch under KG-10. The figures, measured on the release build (N-5) with the phone-class test on a Wi-Fi connection, median of 5 runs, against a target of 200 ms: a Draft estimate is busy for **267 ms**, a Prepared one for **514 ms** (the five runs from 427 to 601 ms) and an Approved one for **409 ms**. The page still shows its content in about 0.4 seconds (425, 386 and 411 ms against a line of 2,000 ms). At 1 and 53 rows it is well within the target (3 to 22 ms). The 200 ms target is the portal's page-speed line (NFR-009), and this page is over it in all three states at 500 rows. The delivery lead accepted this for the first release (answer A to DL-930, 21 December). The 250-row point is a straight-line estimate. The delivery lead said on 10 December, and confirmed on 21 December, that all of Accucut's estimates stay under about 250 rows, so this is not expected to be seen. The first figures for this limit (10 December: about 0.4 seconds, 360 to 415 ms) were lower; on the release build the Prepared state reads higher, and the cause is not known. It is a known limit and not a fault, and it is not new in this release | Nothing to do. Very large estimates still open and work | After the release: GitHub #1099. A trace of the Prepared load is being taken for information, and a fix is planned for the first update. No date. **It becomes Major** if an estimate above about 250 rows is expected or seen in use; that condition is not met (DL-934: none above that are in use or expected) |
| **DEF-171** (Sev-2, AQP-537, #929) | If an estimate is changed, ignored, unlocked, sent back, approved again or has its approval cancelled in another window while the Approve and lock, Cancel approval, Remove price or Mark as quoted box is open, keyboard focus can return to the top of the page. Nothing is lost and no price or data is affected | Press Tab to reach the page again | **Fixed in the first update after G8.** No product fix can merge before G8 (DL-780 (c)(iv)) |
| **KG-13** (DEF-238, Sev-2, AQP-665, #1188) | **Typing a deadline time with the keyboard can drop a digit, so the wrong time is saved.** On Assign task, and also on Reassign, if the hours or the minutes of the deadline are typed with the keyboard, the second digit typed can be lost. For example, 11:35 can be saved as 11:03 (a minute from 10 to 59 is saved as 0 and its first digit), and typing 09 in the hours box can leave it empty. Found by the delivery lead on 21 December 2026 on the release build (N-5, `543cb520`); graded Sev-2. The delivery lead ruled "Fix in first update", recorded by master as DL-935, so this is an open Sev-2 carried into the first update by the delivery lead's decision, together with DEF-171 | Set the hours and the minutes with the Up and Down arrow keys, not by typing, and check the time shown on the screen before saving | **Fixed in the first update after G8** (GitHub #1188). No product fix can merge before G8 (DL-780 (c)(iv)); no date is set |
| **PRF-N2-08** (Major, waived for G8; DL-906, DL-907, #1170) | **Dragging the parts tree's width handle is slow on large estimates; use the width presets or arrow keys.** The tree on the Lead's review page (SCR-06) can be made wider or narrower by dragging its width handle. On estimates of about 100 rows or more the drag lags behind the mouse; the final width is still right and nothing is lost. A known limit, not a fault, and not new in this release (present since AQP-426, 25 November 2026). The delivery lead waived it for G8 on 19 December 2026 (DL-906 option (a), recorded by master as DL-907) | Use the width presets, or focus the handle and press the Left and Right arrow keys (hold Shift for a larger step) | **First update after G8** (GitHub #1170, `tech-debt`). No date is set. No product fix can merge before G8 (DL-780 (c)(iv)) |
| **UX-DEV-1** (G8-C-ENGGHOST) | The Engineer's first wait on the estimate screen shows three grey bars, not the cards drawn in the SCR-05 mock-up. A design deviation, open at the freeze | None needed; the screen works | After G8 (#836 is parked until then) |
| **SCR07FIG** (G8-C-SCR07FIG, DEF-136, Sev-4) | On SCR-07 the tree rows show no count or figure. The Lead reads them on the cost review (SCR-06) | Use SCR-06 | Not scheduled |
| **RISK-016** (red, score 16) | **The whole-order count is typed by hand on every row, and the portal cannot check it.** An assembly's count must be the count for the whole order (2 frames, 3 pipes on each frame, 4 lids on each pipe are typed 2, 6 and 24) | Engineers and Leads check the counts; the quantity warning catches a 0 | None; a business risk the delivery lead holds |

### Not checked on a real iPad (known gap; accepted by the delivery lead at the G8 sign-off, S6 choice (a))

No iPad was available for the final hand checks, so nothing that needs a tablet was checked by a person. The delivery
lead accepted this on 22 December 2026 (S6, choice (a); master's recommendation, DL-938 (2) and (3)), with this line in
the notes. It is a known gap, not a known fault: no failure was seen. It has no ID of its own.

| Item | What was and was not checked | If you see a problem | Planned follow-up |
|------|------------------------------|----------------------|-------------------|
| **The finger on a tablet: tapping a Lead's tree row to show its toolbar** (DEF-131, A9 (4)) | **Not checked by hand, and no automatic test uses a finger on the Lead's tree.** On the Lead's review page (SCR-06), a finger tap on a tree row is meant to show that row's toolbar on a tablet. Only the mouse steps were checked (steps 1 to 4 passed on a PC with a mouse). The finger step (step 5) was never done: there was no touch-screen device, and it was first marked Pass by mistake. The toolbar's touch rule is tested with a finger on the Engineer's tree (`tests/e2e/estimate-tree-names.spec.ts`, TS-8, at tablet and phone sizes), and the Lead's tree uses the same toolbar | Tell the Admin | Moves to the first update's hand checks, on a real iPad |
| **The parts tree on an iPad held sideways** (1024 px wide or more, with a finger) | Checked with a finger at that width in a desktop browser and by automatic tests, **not on a real iPad** | If the tree looks squeezed or a figure runs past its row, tell the Admin | Moves to the first update's hand checks |
| **The leave dialog's width on an iPad** (about 560 px at most, narrower than the screen) | Checked in a desktop browser and by automatic tests, **not on a real iPad**. The iPhone half passed on a real phone | Tell the Admin | Moves to the first update's hand checks |

The leave dialog itself (DEF-152) was checked on a real iPhone and passed (see Fixed Issues).

### Windows install only (not used for the current go-live)

The customer goes live on the website, so these are dormant until a local install is chosen. They come back with a
re-opened install trial.

| ID | Issue (plain words) | Workaround | Planned fix |
|----|---------------------|-----------|-------------|
| **KG-3** (RISK-018, score 10, accepted) | **The Admin needs full Windows administrator access on the server to restore a backup or clear old copies.** A person with that access can reach the database, the portal's secret settings, the audit log and every backup. A restore also rolls the audit log back to the date of the copy. The Admin holds the backup key and the server rights together, and no second person checks them. A limited account was planned; its check on a real server failed, and the delivery lead chose full administrator access (24 November 2026) (A-35 not met; DL-362) | Accucut IT gives the full administrator account to the Admin only, keeps the server's own sign-in records, and removes the access when the Admin changes | None scheduled. A limited account could be tried again only if the delivery lead asks |
| **KG-12** | **The Windows install package has not been installed on a PC.** The package that installs the portal on a Windows server is built and CI-proven (Stage 13), but the full install, update, backup and restore have not been tried end to end on a clean computer. NFR-013's 4-hour restore time is not measured on real hardware. The one trial that was run used the 10 December package, which is void: it passed its first four steps and failed the fifth because of the test computer's disk. **The package of record has not been installed.** The install test is deferred with the local install (DL-753, DL-794 (2)), together with H-4, H-5 and H-8 | None needed for the website | The install test is run from the start if the customer chooses a local install. The Windows package is not installed for a customer before it passes |
| **KG-2a** (RISK-037) | If the Admin forgets their own password while e-mail is off, there is no way back in from the portal screens. | A server administrator runs the Admin password-reset command (FR-113). Nobody edits the database by hand | None |

### Limits of the automatic tests (not of the portal)

| ID | Issue (plain words) | Workaround | Planned fix |
|----|---------------------|-----------|-------------|
| **KG-4** (DEF-053, Sev-3, type Test) | One automatic check of the Users screen runs close to its time limit when run against the large amount of test data we load (about 400 people). On some runs it is marked failed, then run again. Customers are not affected at Accucut's size (fewer than 50 users: about 5 seconds against a limit of 30) | Nothing for Accucut to do. The test team re-runs it once | After the release (GitHub #545), in the first update |
| **KG-6** (DEF-085, Sev-3, test server) | On the test server, which compiles each page the first time it is opened, the first estimate screens of a test run can take too long to appear in about half of the runs. On a real build the portal is as fast with the resizable tree as without it (3.1 s against 3.2 s on a slow mobile connection). A failure of the final test run on both attempts goes to the delivery lead the same day | Nothing for Accucut to do | A test-server fix after the release (GitHub #545), in the first update |

### Engineering and process items the delivery lead also accepts

| ID | Item | Planned fix |
|----|------|-------------|
| **STD-F-03** (#577, a waived Major) | Some functions are longer than the 40-line coding rule. Count: **200, recounted on N** (154 when it was waived; DL-804) | The split is after G8 |
| **G8-C-CI** | The automatic checks take too long to give feedback (the 95th percentile was about 31 minutes against a target of 10) | Rebalance after G8 (#865) |
| G8-C-PRF811-PRESS53 (information) | The first row press on a 53-row estimate is 29 ms slower than before; accepted in writing (DL-515) | None |
| Dependency updates | Eight library and update pull requests are not merged before G8 (decision 3) | The first update |

## Breaking Changes / Migration Steps

There is no migration from an earlier release: this is Release 1. For anyone who installs on Windows (dormant while the
customer is on the website):

| ID | Note | Action |
|----|------|--------|
| **UP-1** | After an upgrade of an existing install, every customer in the Customer master gets a generated Short Name (for example a name starting "Invented customer 0370" becomes INVENTEDC2). No customer is renamed. The short name is the first part of the Excel file name. **Does not apply to the website's new database**, which has no existing customers | The Admin checks and corrects the short names on the Customers screen before the first Excel export |
| **UP-2** | The display names of the two Windows services and the install guides' titles still say "Accucut Quotation Portal". The service names are unchanged, so nothing breaks | Accucut IT looks for the names as the install guide writes them. No rename is scheduled |
| **UP-3** | The install no longer sets up a limited restore account. The Admin's Windows account is given full administrator rights and the Admin runs restore and clearing from an elevated PowerShell (see KG-3) | Accucut IT follows the install guide's step for the Admin's account |

## Deployment & Rollback

- **Where this goes.** G8 approves the product at N-5, not a deployment (see the scope line above). The website's first
  deploy (H1) carries this release plus CR-03 and CR-04, and is decided on its own.
- **The package.** `accucut-0.1.0-543cb52-win-x64.zip`, SHA-256
  `5c2aea7ffa851d46bc7682f7f0c4d01ea5c584198f656bf15bf5d6fc23402b99`, from Windows package run 50742183291 (artifact
  `accucut-windows-package`; its install-script tests passed, 639 passed and 0 failed). It is the
  Windows package built from N-5. It holds the fixed copy of the zip library (unzipper 0.12.5 or later) and passes the
  automatic security check (Stage 7). It is built and CI-proven, not rehearsed (KG-12). **Never install or deploy the
  10 December package `b5136464`, or anything built from `4a9b59d3`.** That package holds the older library copy named
  in security notice GHSA-2756-j7rr-9464; the portal cannot reach the flaw, but the package is void.
- **Keep the package of record (RISK-058).** The zip cannot be rebuilt byte-identical: each build writes the time it was
  built into the package, so a later build, even of N-5, has a different SHA-256. This exact file must be kept. Its copy in
  the automatic checks expires on 2027-01-04, so it must be copied to a safe place before then. **At the G8 sign-off of 22 December 2026 the
  delivery lead decided to keep it (S15). They will copy the package from run 50742183291 before 2027-01-04 (the artifact
  expires 2027-01-04T06:39:30Z) and check the zip's own SHA-256 against this record.** Every later `master` build
  makes a package with another name and hash; none of them is the package of record, and none is installed or deployed
  on that basis (DL-805). When the install test runs, it uses the package of the head it is run on, read under its own
  run and named by its own SHA-256.
- **Prerequisites.** E-mail stays off (KG-2). For a Windows install: the server's free disk space is more than 20 % and
  about 1.1 times the database size before the install, or the first backup fails.
- **Rollback plan.** Written by the solution-architect for the Windows install, the only G8 target:
  `docs/04-architecture/architecture.md` section 9.7.1 (commit `bacc5c0a`). Read that section for the steps. In short:
  - **G8 is a first install**, so there is no earlier version to go back to. Its rollback is not going live: quoting
    carries on as before the portal. A failed install is cleared with the README's "Start over after a failed install".
  - **For later updates there are two kinds.** R-A is code only: the previous package is put back and the data entered
    since is kept. R-B is code plus data: the previous package first, then the backup the update took just before it;
    work entered since that backup is lost and typed in again.
  - **Migrations only go forward.** Nothing is migrated down. A later release with a migration that does not only add
    must carry its own rollback runbook and say so in its notes.
  - **The delivery lead decides** a rollback. Accucut IT and the Admin carry it out.
  - **Limits.** The package of record has not been installed on a PC (KG-12), and the real-hardware proof of the restore
    and of an interrupted update (H-4, H-5) is deferred with the local install. The hosted preview and the website
    release (H1) are not covered: H1 has its own rollback.

## Deferred Scope

| Item | Reason | Target release |
|------|--------|----------------|
| Customer master with all customer details, a page for each customer, and an Excel import (CR-04) | Built on draft branches; nothing of it merges before G8 (DL-734) | After G8, finished first, then carried in the website's first deploy (DL-757). No date |
| Checkpoints that include master data (CR-03; closes KG-9) | A release of its own, after G8 | After G8, carried in the website's first deploy. No date |
| Hosting release H1 (the website, the customer's route to go-live) | Its own release decision | After G8 and CR-04. A forecast, not a date (release plan 5.6.1) |
| Real mailbox send and switching e-mail on (STORY-09.08, AQP-355) | The go-live mailbox is to be decided later (DL-374); the delivery lead tests MAIL-1 to MAIL-4 on the web portal after G8 (DL-755) | When a mailbox is chosen: one real send, then the switch is turned on |
| The first update: DEF-171, DEF-238 (Sev-2, KG-13; the delivery lead's "Fix in first update", DL-935; #1188), the test-limit fixes (#545), the dependency batch, CI rebalance (#865), the first-load recovery, the trim item, and the hand checks on a real iPad (the finger tap on a tree row's toolbar, the tree held sideways, the leave dialog's width) | Not fixable before G8 under the freeze (the iPad checks: no iPad was at hand) | The first update (release plan 5.7). No date |
| Pre-filled rates (FR-114) | Parked by the delivery lead (OQ-PM-18); the customer types the values | In no release |
| Dark mode (FR-090), use without internet (FR-092, the next release), drawing input, plating cost calculation (BC-01) | Outside scope A, or open | Later; not scheduled |
| A Windows go-live (the install trial from the start) | The customer chose the website for now | Only if the customer chooses a local install (DL-753) |

## Evidence for this release

| Item | Value |
|------|-------|
| Final review (three reviewers) and QA's regression summary | `docs/07-qa/final-review-g8.md`, `docs/07-qa/g8-regression-summary.md` |
| Frozen head N-5 | `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (DL-932). Replaces N, `eadb32e024554aa4d8ecf13b15314374f9d3a213` (DL-803), now reference only |
| Regression of record | CI run 50742183282 (N-5's push, attempt 1): 7 of 7 jobs green; 3,012 passed, 184 skipped, 0 failed, 1 flaky (FLK-1178-01, the known pre-existing flake, accepted by the coordinator). Earlier, for N: CI run 49601252772, 2,931 passed, 98 skipped, 0 failed, 0 flaky (reference only) |
| Windows package and hash | `accucut-0.1.0-543cb52-win-x64.zip`, SHA-256 `5c2aea7ffa851d46bc7682f7f0c4d01ea5c584198f656bf15bf5d6fc23402b99`, Windows package run 50742183291 (Pester 639 passed, 0 failed), artifact `accucut-windows-package`. Cannot be rebuilt byte-identical; keep this file, its CI copy expires 2027-01-04 (RISK-058); the delivery lead decided to keep it (S15) and will copy the package from run 50742183291 before 2027-01-04, checking the zip's own SHA-256. The package built from N (`accucut-0.1.0-eadb32e-win-x64.zip`, run 49601252752) is reference only |
| NFR-009 reading on N-5 | Measurement Nightly 50742698156 (the product code is N-5; Wi-Fi profile, median of 5, in the runner window). The Lead's 500-row page, page-busy time (TBT) against the 200 ms line: Draft 267 ms, Prepared 514 ms (427 to 601), Approved 409 ms, over the line and accepted under KG-10; LCP 386 / 425 / 411 ms against 2,000 ms. The 1-row and 53-row pages are within both lines. Cost view 71 ms, customers 23, queue 3, assign 0 and the Engineer's 500-part page 38 ms (DL-930 (3)) |
| NFR-009 reading on N (reference) | Nightly 49592047468 (its head has the same tree as N, DL-803). Lighthouse, Wi-Fi profile: cost view TBT median 83 ms against 200 ms; every route within 200 ms; CLS 0.000 in 10 of 10 cost-view reports (as relayed, DL-802 (4)) |
| NFR-010 reading on N (reference) | The same Nightly, job "Capacity and latency (NFR-010, NFR-011)", green: 25 users, 0 errors on every line. Page reads and the part save: p95 12 to 44 ms against the 500 ms line. With a 500-part export running: p95 up to 340 ms against 500 ms. (The same run's separate "CI feedback time" job is red; that is the G8-C-CI item listed above) |
| DEF-200 | Fix merged, pass at the frozen head N-5, **2 of 2, no misses** (DL-932). Leg 1: Nightly 50746850173, cost view median TBT 97 ms, runner benchmarkIndex 2493. Leg 2: scheduled Nightly 50749545261, 116 ms, benchmarkIndex 2928. The cancelled dispatch 50749033467 is neither a leg nor a miss. Both against the 200 ms line (floor 1,946) |
| Rollback statement | `docs/04-architecture/architecture.md` section 9.7.1 (`bacc5c0a`) |

## Issues for other roles

1. **master.** Decision 5 was corrected on 15 December (DL-796): KG-2 reads DL-755 (2)(d), PRF-811-04 left the list, DEF-171
   carries no date and KG-12 is added; STD-F-03 was corrected to 200 by DL-804 (it read 196). These notes follow it.
   **KG-11 is left out** of these notes: master ruled N the frozen head of record (DL-803), so the drop DL-796 (e) planned
   applies; the never-install statement stays. PRF-811-04 returns only if N's Lighthouse reading misses on
   `/estimates/[code]` (DL-780 (a4)); the reading on N (Nightly 49592047468) is within the limits, so it does not.
   **The two placeholders** (the G8 sign-off date and the gate-log reference) are filled (22 December 2026): the date is
   2026-12-22 and the reference is the G8 record in `docs/00-governance/gate-log.md`, signed 22 Dec 2026 (DL-939), the number
   master's G8 record gives.
2. **qa-engineer (answers received, ec1d8811).** KG-2b is dropped: the forgot-password page fix merged in #715 (squash
   `810da064`, an ancestor of `master` `4ccfe42c`, checked). RISK-031 is closed (8 December, DL-662) and is left out.
   STD-F-03 is 200, recounted on N by reviewer-standards (DL-804). The release plan's KG-2b row still carries its
   conditional "drop this line" wording; it is not changed here.
3. **scrum-master.** KG-8's "typed on a new install" and UP-1 are written for the Windows route; the website's new
   database needs the same typing step (H1's own notes should repeat KG-8).
4. **solution-architect.** The web-host wording for the e-mail switch is yours; this file only points to it.
5. **master / orchestrator (21 December, N-5).** Done: the header, "Frozen head", "Package of record", "Regression of record"
   and the "Evidence" table now name N-5 (`543cb520`), on DL-932, and KG-10 carries N-5's figures (267 / 514 / 409 ms). The earlier
   N rows are kept in the Evidence table as reference. The new section "The no-dash and wider-page changes" words SCR-10 as QLT-N4-04
   asks ("no bare dash where a figure is missing; SCR-10 mirrors the file's empty cells"), not "every missing figure says Not
   available". The DL-312 list is not repeated in these notes, so no #1183 line is added here (its line is in
   `docs/06-reviews/final-g8/dl-312-list.md`).
