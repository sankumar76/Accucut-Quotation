# G8 hand checks you can do now: H-1, H-2, H-6, H-7 (step sheet for the delivery lead)

| Field | Value |
|-------|-------|
| Version | 0.1 (15/12/2026) |
| Owner | qa-engineer |
| Where it runs | **The hosted preview, deployed from `master`.** Expected commit: **`4ccfe42c`**. Any `master` commit from **`e441cb92`** on is valid (DL-713 (1)(a)). **Write down the commit the deployment actually shows**, at each check. A check done on an older commit does not count |
| Data | Invented only: Test Lead, Test Engineer, Test Admin, "Test Customer 1", `@example.test`. No real customer, rate or price. Delete nothing you did not create |
| Rulings | DL-713 (screen checks on the hosted preview, on terms), DL-714 (H-1 and H-2 required; H-6 by QA or you; H-7 Sev-2). Defects: DEF-152 (H-1), DEF-131 (H-2), AQP-519 and FR-120 (H-6), AQP-518, AQP-529 and NFR-027 (H-7) |
| Source of the steps | H-1: `docs/07-qa/device-steps-DEF-152-E1-E2.md` (E1 and E2, reused as written). H-2: Appendix A9 of `docs/07-qa/g8-regression-summary.md` (ED-32). H-6: `docs/07-qa/final-review-g8.md` section 5. H-7: Appendix A5 of the summary |

## 0. Before you start (about 2 minutes)

1. Open the hosting project, open the latest deployment of the preview, and read the **commit** it was built from. Write it in the record table below. It must be `4ccfe42c` or any later `master` commit from `e441cb92` on. If it is older, **stop and tell the orchestrator**. Do not send the site address.
2. Make one invented **Prepared** estimate as the Test Lead with **at least 6 rows** (for example row 1 with sub-rows 1.1, 1.2, 1.3 and a row 2 with sub-rows 2.1, 2.2), calculated, and with one small invented picture on one part. H-1, H-2 and H-7 all use it.
3. Write the model and OS version of every device, and the browser version (Settings, General, About on an iPhone or iPad; the browser's "About" page on the PC).

**Devices for H-1 (master's DL-795).** E1 and E2 passing on **one** real device, an iPhone **or** an iPad, in Safari, meets the condition. Use **Device A** (required). **Device B** is an optional extra column: a second device is extra evidence. **A fail on any device that is run binds G8** (typed text lost is Sev-1). Master advises the **iPhone** if only one device is used: since #938 the tree is a drawer on the phone, and its close-at-press and stay-open-while-asking steps exist only there. Write the device, iOS and Safari versions, the date and the deployed commit.

## 1. Sev rule, and what to do if a step fails

| Check | If it fails | Why |
|-------|-------------|-----|
| **H-1** (DEF-152) | **Sev-1**: typed text lost, or the page cannot be left. G8 stays blocked | DL-714 (a); DEF-152 record |
| **H-2** (DEF-131, ED-32) | **Sev-2** (a G8 must-pass term, G8-C-FR064) | DL-714 (a); DEF-131 record |
| **H-6** (dates) | No grade is on file. QA grades it from your note | AQP-519, FR-120 |
| **H-7** (Excel) | **Sev-2**: any repair prompt, or any changed value, format or formula (NFR-027). The remedy is an immediate revert PR | DL-714 (b); Appendix A5 |

**If a step fails:**
1. **Stop** at that step. Do not retry it more than once, and do not work around it.
2. **Note the step number** (for example "H-1 E1 step 5, iPhone"), the device, and what you saw in one sentence. A screenshot helps (invented data only; do not send the site address).
3. **Tell the orchestrator the same hour.** Carry on with the other checks only if they are independent (H-6 and H-7 do not depend on H-1 or H-2).

**Condition on H-1 and H-2 counting for N (DL-793).** Checks done on the preview at `4ccfe42c`, or any `master` commit from `e441cb92` on, count for N, provided N is the squash of `b10bd933` (or of a later head whose shared-code delta master has read). H-3 needs no evidence (waived, DL-714 (a)). QA reads these three geometry tests by name on N's push CI; each must pass attempt 1 at every width it runs: `estimate-tree.spec.ts` "a leaf keeps the space", `estimate-tree-names.spec.ts` TS-9 ("moves nothing") and `estimate-review-tree-area.spec.ts` LT-5. **If any of them fails on N (either attempt), H-2 counts as affected and is redone on a preview at N or later.**

## 2. H-1: typed text is not lost on iPhone or iPad (DEF-152, E1 and E2)

Safari on the device, signed in as the **Test Lead**, on the invented Prepared estimate. Open the estimate's review page and open **row 1.1** in the parts tree.

**The tree differs by device.** On the **iPhone** it is a drawer: a "Parts tree" button opens it from the left over a dark scrim. On the **iPad** it is a panel on the page. Follow the line for your device.

### E1: Back after typing in a row
1. In row 1.1 edit the **Description**, then tap outside the box. **Expect:** under the form's title, the line "Last saved <date>, <time> IST. Auto-save every 30 s."; and the total cost tile and every row's figure read "Cleared", with a notice that the total is cleared because an input changed. That is correct, not a failure.
2. Open **row 1**. **iPhone:** tap "Parts tree", then tap row 1 in the drawer. **Expect:** the drawer closes at once with no dialog, row 1's form is open, and the "Parts tree" button names row 1. **iPad:** tap row 1 in the panel; row 1's form opens.
3. In row 1's **Description**, type a few words. Do **not** save.
4. Go **Back** (swipe from the left edge, or Safari's Back button). **Expect:** a dialog asking whether to leave, with **Keep editing**, **Leave without saving** and **Save draft and leave**.
5. Tap **Keep editing**. **Expect:** the dialog closes, the page stays on row 1, and your words are **still in the box**.
6. Go **Back** again and tap **Leave without saving**. **Expect:** the page before the estimate is shown (not another row of the estimate).
7. Open the estimate again, open row 1, type a few words, go **Back**, and tap **Save draft and leave**. **Expect:** the draft is saved and the page before the estimate is shown.

### E2: tapping another row after typing
1. Open the estimate's review page again with row 1.1 open. Type a few words in row 1.1. Do **not** save.
2. Open the tree and tap **another row's link** (for example row 1). **iPhone:** "Parts tree", then row 1 in the drawer. **Expect:** the same leave dialog straight away, and **the drawer stays open** behind it. **iPad:** tap row 1 in the panel; the same dialog appears.
3. Tap **Keep editing**. **Expect:** the dialog closes, **the iPhone drawer is still open** (close it with its own control or the scrim), and row 1.1 still shows your words.
4. Repeat step 2 and tap **Leave without saving**. **Expect:** row 1 opens, and **on the iPhone the drawer closes by itself**. The words in row 1.1 are gone, as you chose.
5. In row 1 type a few words. Do not save. Go **Back**. **Expect:** the leave dialog. Tap **Keep editing**. **Expect:** your words are **still shown in row 1**.
6. Only if you notice it: if a row's form shows "opening ..." for more than a few seconds, tap "Reload the page". It should be tappable.
7. Only on an iPad with a keyboard: after **Leave without saving**, press Tab once. Focus should land in the page's controls, not nowhere.

### The one thing to watch at every Back and Forward (DEF-188)
After the page moves, does the form's title name the **same row as the address bar** (for example the address ends `?row=1.1` and the title starts "1.1")? Write for each Back or Forward: "matched at once", "matched within 5 s", or "still another row after 5 s" (and which two rows). Nothing else to do.

**H-1 passes** when every "Expect" above held on Device A. **H-1 fails (Sev-1)** if a dialog does not appear, typed words disappear, a leave choice does not leave the page, **on the iPhone** the drawer stays open after a row with nothing unsaved, or it closes while the dialog is asking, or the "Parts tree" button is gone or cannot be tapped.

## 3. H-2: the row toolbar on the Lead's tree (DEF-131, ED-32)

On a PC with a **mouse**, a browser window **1366 px wide** (full screen on a 1366 screen, or the browser's responsive mode set to 1366). Test Lead, the Prepared estimate with 6 or more rows, its review page.

1. Put the pointer **outside the tree**. **Expect:** no row toolbar (move, plus, minus) anywhere in view, not even on the open row.
2. Point at **one row**. **Expect:** that row's toolbar only.
3. Move the pointer **slowly down five rows**. **Expect:** one toolbar at a time, and **no row moves up or down** as a toolbar appears or goes (watch the row names; they must stay still).
4. Click a row's name, then press **Tab** until the focus is on a row. **Expect:** that row's toolbar shows.
5. **Touch:** on the iPad or a tablet, with a finger, tap a row. **Expect:** the selected row's toolbar shows. If no tablet is at hand, write "step 5 not done".

**H-2 passes** when every "Expect" held. **H-2 fails (Sev-2)** if a toolbar floats over a neighbouring row's name, a row shifts when a toolbar appears, or two toolbars show at once.

## 4. H-6: dates read dd/mm/yyyy (AQP-519, FR-120)

At 1366 px. Look at every date and deadline on these screens. A date has **two-digit day, two-digit month, four-digit year**, for example **09/12/2026**.

| Page | Sign in as | What to look at |
|------|-----------|-----------------|
| Task queue | Test Lead | the deadline column |
| My tasks | Test Engineer | the deadline column |
| An estimate's header | Test Lead | any date in the header block |
| Audit | Test Admin (or Test Lead if the menu shows it) | the date of each entry |
| Settings, "Last backup" | Test Admin | the date. The worker does not run on the hosted preview, so the line may show no date. If so write "no date shown"; it is not a failure |

**H-6 passes** when every date you can see is in that form. **H-6 fails** if any date is month-first (12/09/2026 for 9 December), has a month name, a two-digit year, or a different separator. Write the page and the date text you saw. E-mail is not part of this check.

## 5. H-7: the Excel download opens in desktop Excel with no repair prompt (AQP-518, AQP-529, NFR-027)

On the hosted preview at the commit written above, a **new download made now** (never an old file). Use **desktop Excel**, not a phone app or the browser version.

1. As the Test Lead open the calculated estimate from section 0 (it has the small invented picture) and press **Download Excel** (the button reads "Download .xlsx" or "Download Excel"). Open the downloaded file in desktop Excel.
2. **Expect all of these:**
   - (a) **no** "We found a problem with some content" prompt and no repair question;
   - (b) **two tabs**, "Quotation" and "With formulas", both styled: dark red header row with white bold text, light grey borders, light grey stripes on alternate part rows, the Total Tool Cost row bold with a line above it;
   - (c) the header labels can be read in full;
   - (d) row 1 stays in place when you scroll down;
   - (e) the picture shows in its cell, and the cell is the same height as before;
   - (f) on "With formulas", click a calculated cell: its formula shows in the formula bar;
   - (g) the numbers, dates (dd/mm/yyyy), the rupee, dollar and euro formats and the order of the columns are as on the page;
   - (h) Total Tool Cost matches the tile on the page.
3. Close the file without saving.

**H-7 passes** when (a) to (h) all hold. **Any prompt, or any changed value, format or formula, is a Sev-2.** Tell the orchestrator the same hour. (A download from the hosted preview counts, on terms (DL-794 (1)): the deployed commit is written down and is `4ccfe42c` or later (a `master` commit from `e441cb92` on, with `git diff <that commit>..<frozen head>` touching none of `src/server/`, `src/lib/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`); the download is new, made at the check from the invented estimate; you run it, because it needs desktop Excel. If the download fails for an environment reason on the preview (an error page, a 503), that is not a product verdict: tell the orchestrator, and master places H-7 with the rehearsal.)

## 6. Record table

Fill this in and send it back (or send the failing step as in section 1). Use "pass", "fail" or "not done" per row.

| Field | Value |
|-------|-------|
| Date and time | |
| Commit the deployment shows | |
| Who ran it | |

### H-1 (device columns: A is required, B is an optional extra)

| Item | Device A (model, OS, Safari version): | Device B, optional (model, OS, Safari version): |
|------|------|------|
| E1 step 1 | | |
| E1 step 2 | | |
| E1 step 3 | | |
| E1 step 4 | | |
| E1 step 5 | | |
| E1 step 6 | | |
| E1 step 7 | | |
| E2 step 1 | | |
| E2 step 2 | | |
| E2 step 3 | | |
| E2 step 4 | | |
| E2 step 5 | | |
| E2 steps 6 and 7 (only if seen) | | |
| Title versus address at each Back or Forward | | |
| Note | | |

### H-2, H-6, H-7

| Check and step | PC or device (model, OS, browser version) | Pass / fail / not done | Note |
|----------------|-------------------------------------------|------------------------|------|
| H-2 step 1 (pointer outside) | | | |
| H-2 step 2 (one row) | | | |
| H-2 step 3 (five rows, no row moves) | | | |
| H-2 step 4 (keyboard) | | | |
| H-2 step 5 (touch) | | | |
| H-6 Task queue | | | |
| H-6 My tasks | | | |
| H-6 estimate header | | | |
| H-6 Audit | | | |
| H-6 Settings, Last backup | | | |
| H-7 (a) no repair prompt | | | |
| H-7 (b) two tabs, styled | | | |
| H-7 (c) labels readable | | | |
| H-7 (d) row 1 frozen | | | |
| H-7 (e) picture and cell height | | | |
| H-7 (f) formulas in the bar | | | |
| H-7 (g) numbers, dates, formats, columns | | | |
| H-7 (h) Total Tool Cost matches | | | |

## 7. What QA does with the result

QA records each check against its defect (DEF-152, DEF-131) and the G8 line (G8-C-DEF152-IOS, G8-C-FR064), and checks that no screen-relevant path changed between the commit you wrote and the frozen head (DL-713 (1)(b), (c)). If one did, QA names the checks it can affect and those are redone. You do not need to do that check.
