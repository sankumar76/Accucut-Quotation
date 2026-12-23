# G8 hand checks on N-5: H-1, H-2, H-6, H-7 (step sheet for the delivery lead)

**VERSION 1.4 FOR THE DELIVERY LEAD (21 Dec 2026, after the iPhone report and master's DL-937).** Only section 2 (H-1) and the H-1 part of the record table (section 6) changed; every other section is the text of 1.3. Run H-1 on the hosted preview deployed from `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (section 0a), as before.

### Results recorded 22 Dec 2026 (QA; the steps are not changed, so the version stays 1.4)
The delivery lead's tester filled in the guide on **22 Dec 2026 (about 05:00 ET)** on the deployment of `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (typed in full), with an **iPhone 17 Pro Max (iOS 27.0.1, Safari 27.0.1)**, a **PC (Windows 11 Pro, Chrome 159.0.8154.113)** and **Excel desktop 2611**. Every row was recorded **Pass**, except **L-H1-3 and L-H1-4, "No iPad" (not done)**, and **H-2 step 5 (finger), which the delivery lead corrected on 22 Dec to NOT DONE: there was no touch-screen device, and the earlier Pass was a mistake**. The "What I saw" column was empty, so the record is Pass or not done and nothing more. **The delivery lead then answered the once-only question (22 Dec, relayed):** iOS **27.0.1**; every Back in 1A and 1B was **Safari's Back arrow**, not an edge swipe; and the message **"Enter 0 or more, with up to 2 decimals."** appeared after typing 1.234. Section 6 holds the rows; QA's reading, with the gaps, is `docs/07-qa/hand-checks-N5-543cb520-results.md`. **Master's DL-938 (22 Dec):** H-1 is PASS on the iPhone under DL-937 (7) (DEF-152 closes when the delivery lead signs the line at the G8 sign-off); the iPad lines are a known gap and not a G8 term; H-2 passes on A9 (1) to (3), and A9 (4) (a finger on a tablet) is not shown, now on any device. Not covered by the guide: L-4a and L-10 (optional by the sheet), Part D (no pass term), and the sheet's H-7 step 3 (close the file without saving).

### What changed in 1.4
- **Why.** On 21 Dec the delivery lead ran E1 and E2 on an iPhone (Safari, drawer form of the tree). **No leave dialog appeared, and the words typed were kept** when the row was opened again. Master ruled (DL-937) that this is **not a product defect**: the page saves a text when its box is left and every 30 s, a leave with nothing unsaved goes through with no question **by design**, and "words kept" means "words saved". The old sheet's rule "H-1 fails if a dialog does not appear" was written for a state its steps did not reliably produce. That is a **step-sheet error** (Sev-4, documentation; no DEF number, no Jira Bug, as on 7 Dec). QA's analysis: `docs/07-qa/h1-no-dialog-analysis-2026-12-21.md`.
- **Part A held, H-1 not yet PASS.** E1 and E2 part A (nothing typed was lost, the page could be left) is recorded as held on 21 Dec (section 6, "Report received"). H-1 is **not** recorded PASS: the dialog steps still have to be shown on the real iPhone, once.
- **Section 2 is replaced** by master's eleven iPhone steps. The number field is **QTY per Assy** and the value is **`1.234`** (or `1,234` on a keypad that shows a comma), not letters (letters cannot be typed on the iPhone's number pad). Airplane mode is not required.
- **The pass and fail paragraph is replaced**: **no dialog when nothing is unsaved is correct, not a failure.** The fail list now names `1.234`.
- **After Leave without saving**, the row's QTY per Assy shows its **earlier value** again (step 10), not "gone".
- **Section 6**: the H-1 table now has steps 1 to 11 and a line for how you went back; the report of 21 Dec is recorded above it.
- No other check (H-2, H-6, H-7, the LOOK lines, the known limits) changed.

**Version 1.3 (21 Dec 2026), written for N-5:** Run it on the hosted preview deployed from `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (section 0a). The first version of this sheet (1.0, 19 Dec) was written for N-double-prime `9b230d3b`; since then three changes were merged (#1178, `2370748e`; #1180, `eeec4222`; and #1182, `543cb520`). The first two changed what a missing figure looks like; the third (#1182) lays the "How the total is built" table out as cards on a phone and carries the same rule to two Admin screens. What is new since 1.0 is: the commit and the package (section 0a); the lines about dashes, which now say "Not available" or an empty cell (the "Changed after N-double-prime" table, L-1, L-2, and the lines L-16, L-17 and L-18); and two lines, L-16 ("assembly rows show an empty BG cell") and L-18 ("assembly rows show empty BG/Tool Cost cells on the export preview"). **Version 1.2 added** the page-width line L-19 and the tiles line L-20 (the looks of #1178, from the ux-expert's measured re-check, `docs/03-ux/rulings/n4-recheck-2026-12-20.md`), a no-lone-dash bullet in L-16, the ux-expert's confirmation of H-7 step 1, and a known limit D1 (the table on phones). **Version 1.3 adds** six lines for #1182, **L-21 to L-26** (the phone cards at 360 and at 320, the table unchanged from 768 px, and three Admin screens: the formula preview, "Shows in the cost details as", and the fields list); **removes known limit D1, because #1182 fixed it** (if you now see the BG column out of view on a phone, that is a failure, not a known limit); and adds three known limits **F1 to F3** (two edge cases of the cards, and the few dashes that stay on purpose). The "expected" values come from the rulings' arithmetic, CI assertions and the ux-expert's measurement (`docs/03-ux/rulings/n5-recheck-2026-12-21.md`); **QA ran no browser, build or test to write this sheet**. Where a step still says "N-prime", "N-double-prime" or "N-quadruple-prime" in an old heading or a quoted ruling, read "N-5"; the deployed commit is the one in section 0a, not the one in an old heading.

| Field | Value |
|-------|-------|
| Version | **1.4, for the delivery lead (21/12/2026, after the iPhone report; master's DL-937): section 2 (H-1) and its record rows only.** 1.3 was 21/12/2026 (L-21 to L-26, limits F1 to F3). 1.2 was 20/12/2026 (L-19, L-20, limit D1), 1.1 was 20/12/2026 (the first sheet for N-quadruple-prime), 1.0 was 19/12/2026 (written for N-double-prime), 0.2 DRAFT was 19/12/2026 (renamed `-n2`), 0.1 DRAFT 18/12/2026. Replaces `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-2026-12-15.md` for the checks made on N-5 |
| Owner | qa-engineer |
| N-5 | The head of `master` after #1178 (`2370748e`, N-triple-prime), #1180 (`eeec4222`, N-quadruple-prime) and #1182 (AQP-643, the phone cards for "How the total is built", and "Not available" or nothing on two Admin screens): **`543cb5209a25ce718ec5084fb7ce2b02a56b6368`**. CI run of record **50742183282** (all 7 jobs green, attempt 1; one known flaky test passed on its retry, `estimate-review-action-bar.spec.ts:163` on desktop, which is not a check of this sheet). N-quadruple-prime was `eeec4222`, N-triple-prime `2370748e` and N-double-prime `9b230d3b` |
| Where it runs | **The hosted preview, deployed from `543cb5209a25ce718ec5084fb7ce2b02a56b6368`** (N-5), or from a later `master` commit whose diff from it lists only paths under `docs/**` (DL-836). Results count only on such a deployment. **Write down the commit the deployment actually shows**, at each check (section 0, step 1). A check done on any other commit does not count, **and that includes N-double-prime `9b230d3b` , N-triple-prime `2370748e` and N-quadruple-prime `eeec4222`**: the dash lines and the phone table lines below are not true on them |
| Data | Invented only: Test Lead, Test Engineer, Test Admin, "Test Customer 1", `@example.test`. No real customer, rate or price. Delete nothing you did not create |
| Rulings | DL-713, DL-714, DL-793 and DL-794 (the hand checks and their terms); DL-814 to DL-833 (the tree and bar looks, the touch floor, the 248 px mouse minimum, the known limits); the rulings in `docs/03-ux/rulings/` (above all `scr06-tree-look-2026-12-16.md`, Amendments 1 to 5, A5.26 and A5.27) |
| Known limits | Section 1 holds the **complete list in plain words**: A1 to A10, B1 to B4 (DL-890 (4)), C1 (PRF-N2-08) and C2 (DEF-237), both waived or accepted on 19 Dec, **F1 to F3 (new in 1.3)**, and the older KL-5 to KL-7. **D1 of version 1.2 is gone: #1182 fixed it.** **Do not report any of them as new** when you see them as described |
| Source of the steps | H-1: the eleven steps of section 2 (version 1.4, DL-937), the same as in `docs/07-qa/device-steps-DEF-152-E1-E2.md`, with the look lines. H-2: Appendix A9 of `docs/07-qa/g8-regression-summary.md` (ED-32), with new look lines. H-6: `docs/07-qa/final-review-g8.md` section 5, with new look lines. H-7: Appendix A5 of the summary, unchanged apart from the commit term |

## What changed since the 15 December sheet

The H-1, H-2, H-6 and H-7 **pass terms are unchanged** (typed text kept; toolbar only on the pointed row with no row moving; dates dd/mm/yyyy; Excel opens with no repair prompt). What is new is that the screens those checks open have changed, so each check now has **look lines** (marked LOOK) that read the changed screens. Between `4ccfe42c` and N-double-prime the product changed in these ways, all visible and all UI only:

| Change | Defect / ruling | Where you see it |
|--------|-----------------|------------------|
| The Lead's tree draws no stray dashes and no empty gap with nothing calculated; "View cost details" only when the figures are current | DEF-216, tree-look ruling sections 1 to 5 | H-2 (Lead, review page) |
| The review page's action buttons are in one sticky bar at the bottom; the "Calculated ..." line sits under the tiles; "Only the Admin can cancel an approval." sits in the Approved Quote Price tile | DEF-219, Amendment 2, DL-814 | H-2, H-7 (the Download button is in the bar) |
| Task queue: the folder path is text with "Open folder" and "Copy path" under it | DEF-218 | H-6 |
| Account profile: the label column is as wide as the widest label | DEF-220 (a regression of #1130, fixed) | H-6 |
| Dialogs and the system pages (403, 404 and so on) have a set width; some lists have a height cap | DEF-217 | H-1 (the leave dialog), H-6 |
| The Lead's tree rows at levels 3 and 4 keep their figure inside the row; the phone drawer and the card no longer scroll sideways; level-4 names no longer break one letter a line | DEF-223, DEF-225 | H-1 (the iPhone drawer), H-2 |
| With touch the tree is at least 300 px from 1024 px wide; with a mouse the tree minimum is **248 px** (it was 240) | DEF-225, DEF-227 (b), DL-819, DL-822 | H-1 (iPad), H-2 |
| The Lead's count-only level-4 row stays inside its row at 248 to 263 px | DEF-227 (a) | H-2 |
| The Engineer's tree with a mouse: a row wraps (the name and its status icon go to a second line) when its name would get less than 36 px; the flagged "triangle" row wraps the same way | DEF-226, DEF-228, A5.26, A5.27 | H-2 part C (Engineer, mouse) |
| A failed Recalculate shows one sentence, the first row of the action bar, with no title and no "Try again" button | DEF-232, A2.10 | H-2 L-4a |
| A finger's wrapped tree row keeps its link 54 px high; deep Lead rows keep a readable name column | F-1, F-2, A5.28, A5.29 | H-1 (iPad), H-2 L-6, L-11 |
| The "View cost details" link in the Lead's tree has its target size fixed (axe) | DEF-234 | H-2 |

### Changed after N-double-prime (20 Dec 2026): a missing figure is "Not available" or an empty cell, never a bare dash

Two more changes were merged after the table above: #1178 (`2370748e`, N-triple-prime) and #1180 (`eeec4222`, N-quadruple-prime). Their rule, from the delivery lead's own decision, is **no bare dash where something is missing**: a figure that cannot be worked out says **"Not available"**, and a cell where nothing was typed, or where the Excel file itself leaves the cell empty, is **left empty**. A real zero is still a figure (it reads 0.00). Rulings: `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md`, sections 14, 15, 15.9, 15.10 and 15.10.1.

| Where | What you see now | Where it is checked |
|-------|------------------|---------------------|
| SCR-06, the Lead's parts tree, with the figures current | A row's figure is the figure, or the italic "Cleared" when the figures are out of date. If a row's figure cannot be worked out it is the italic **"Not available"** (never a dash). With nothing calculated the row has no figure cell at all, so **no dash is drawn anywhere in the tree** | L-1, L-2 (ruling 14) |
| SCR-06, "How the total is built" table | **Assembly rows show an empty BG cell.** An empty count cell where no count was typed. A Part whose BG cannot be worked out, and a total that cannot be, say plain **"Not available"** | **L-16** (ruling 15.1, 15.2) |
| SCR-07, cost details (the stages and the worked lines) | A line with no figure says **"Not available"** as its value (no unit after it) and at the end of its worked line; an exchange rate that was never saved reads "Not available" inside the worked line too. The "How to read the working" sentence now says **"Not available means there is no figure ..."**, not "A dash means ..." | **L-17** (ruling 15.3, 15.9) |
| SCR-10, the export page (the preview of the Excel file) | **Assembly rows show empty BG and Tool Cost cells** (and so does any cell the file leaves empty). An empty count cell where none was typed | **L-18** (ruling 15.10, 15.10.1) |

The Excel file itself is **not changed** by these two merges: the file's code (`src/lib/export/`) and its services were not touched, and the file already leaves those cells empty. Only what the screens show changed. **Also in version 1.2:** #1178 also changed the page width and put "Not available" or "Cleared" in the Tool Cost and Total tiles (DL-910 to DL-917); those looks are L-19 and L-20. If you see something odd on a page this sheet does not name, write the page and what you saw.

### Changed after N-quadruple-prime (21 Dec 2026): #1182 (`543cb520`, N-5)

One more change was merged: #1182 (AQP-643, rulings Amendments 6 and 7 in `docs/03-ux/rulings/scr06-no-dash-2026-12-20.md`, sections 16 and 17). It is about **looks only**; no total, figure or formula changed, and the Excel file is not changed.

| Where | What you see now | Where it is checked |
|-------|------------------|---------------------|
| SCR-06, "How the total is built", **on a phone** (below 768 px wide) | **Each row is a card** instead of a four-column row: Sl. No and the part's name on the first line, then the count ("QTY per Assy") at the left and the BG figure at the right, each under its small label. The part names no longer break in the middle of a word, the BG column is on the screen, and nothing slides sideways. The total row reads "Total (the sum of the BG column)". **This fixes the known limit D1 of version 1.2, which is removed** | **L-21** (360 px), **L-22** (320 px) |
| The same table from 768 px wide (tablet, laptop, desktop) | **Unchanged**: the table with its heading row, as before | **L-23** |
| SCR-18, the Admin's formula page, "Preview" ("Try it on a sample row") | Where the formula gives **no figure** on the sample row, the operand and the result say plain **"Not available"** (not a dash) | **L-24** |
| SCR-18, the line "Shows in the cost details as" | With **no formula** in the box, nothing is shown after the label (it used to show a faint dash) | **L-25** |
| SCR-17, the Admin's fields list, the "Formula" column | A field that is **an input** (it has no formula by design) has an **empty** formula cell (it used to show a faint dash). Fields with a formula, a lookup, or "No formula" in words are as before | **L-26** |

A few dashes stay **on purpose** and are not part of this change: see known limit **F3**. If you see something odd on a page this sheet does not name, write the page and what you saw.

**Why the deployed commit matters (DL-836, DL-794 (1)).** The H-7 condition needs `git diff <deployed commit>..<frozen head>` to touch none of `src/server/`, `src/lib/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`. Deploying `543cb520` itself makes the diff empty, so the term holds with no ruling needed. A later `master` commit is acceptable only if `git diff --name-only 543cb520 <that commit>` lists paths under `docs/**` alone; **the orchestrator checks that, not you**: tell it the commit you see. A deployment from any older commit (for example `4ccfe42c`, N-prime `cc89d87b`, N-double-prime `9b230d3b` N-triple-prime `2370748e` or N-quadruple-prime `eeec4222`) does not count, and for the dash lines it would also show the wrong thing: `git diff 9b230d3b eeec4222` changes eleven files under `src/`, among them `src/lib/estimate/cost-working.ts`, and `git diff eeec4222 543cb520` changes eight files under `src/`, among them `src/lib/config/formula-preview.ts` and `src/lib/config/formula-editor-client.ts` (so a preview left on `eeec4222` does not count for H-7 either). If the preview cannot be deployed from `543cb520`, tell the orchestrator and **do not run the checks**: nothing counts and there is no fall-back to an older deployment (DL-836 (4)). Deploying is your action; it is not a release or a go-live.

## 0. Before you start (about 3 minutes)

1. Open the latest deployment of the hosted preview (in the hosting dashboard) and read the **commit** it was built from. Write it in the record table (section 6). It **must be `543cb5209a25ce718ec5084fb7ce2b02a56b6368`** (the start is `543cb520`), or a later commit that you tell the orchestrator and it confirms differs only under `docs/**`. If it is anything else, **stop and tell the orchestrator**. Do not send the site address.
2. Make the **Lead's estimate** (used by H-1, H-2 and H-7): as the Test Lead, one invented **Prepared** estimate with **at least 6 rows**: row 1 with sub-rows 1.1, 1.2, 1.3 and a row 2 with sub-rows 2.1, 2.2; calculated; one small invented picture on one part. Keep a **second, Draft** estimate (a Main Assembly and one Part, nothing typed, nothing calculated) for H-2 look step L-1.
3. Make the **Engineer's deep tree** (used by H-2 part C): as the Test Engineer, a Draft estimate with a Main Assembly (level 1), a Sub-Assembly at each of levels 2, 3 and 4, and under the level-4 Sub-Assembly one **Part at level 5** with the name "Invented text". Also two Parts at level 3 and two at level 4. Give one level-4 Part and the level-5 Part a name "Invented text for a deep row" and "Invented text". **To flag a Part with the red triangle**, press Calculate while one input of that Part is missing, so Calculate is refused and names the Part. (A Part with a status icon and a triangle is called "flagged" below.)
4. Write the model, OS version and **browser version** of every device (Settings, General, About on an iPhone or iPad; the browser's "About" page on the PC).
5. **How to set the tree width on the PC (mouse, 1024 px or wider).** Drag the thin handle on the tree's right edge, or click the handle and press the **left or right arrow key** (each press is a small step), or press **Home** on the handle (this goes to the minimum: **248 px** with a mouse, **300 px** with a finger). The **Tree width** button offers **Narrow (256 px)**, **Standard (320 px)** and **Wide**. The handle's own spoken value reads "Parts tree NNN pixels wide": if you have the browser's developer tools open you can read the number from it; otherwise use the preset and Home and do not guess a width. **Known limit C1:** on a large estimate (about 100 rows or more) dragging the handle is slow, so prefer the presets and the arrow keys; your estimates here are small, so either works, and the final width is right either way.
6. **How to set the window width on the PC.** The browser's responsive mode (developer tools, device toolbar) set to the width in the step. Use **mouse** widths (1366 and 1024) for the mouse steps; use the real tablet or phone for touch steps. If a step says "about", a difference of a few pixels is not a failure (the tolerance of the rulings is 2 px).

**Devices for H-1 (master's DL-795).** E1 and E2 passing on **one** real device, an iPhone **or** an iPad, in Safari, meets the condition (in 1.4 they are the eleven steps of section 2, DL-937). Use **Device A** (required). **Device B** is an optional extra column. **A fail on any device that is run binds G8** (typed text lost is Sev-1). Master advises the **iPhone** if only one device is used (the tree is a drawer there). Write the device, iOS and Safari versions, the date and the deployed commit. The new look lines for the **iPad** (L-H1-3 and L-H1-4) need an iPad; if only an iPhone is at hand, write "iPad lines not done" (they do not decide H-1).

## 0a. Deploy target, build and package of record at N-5 (rewritten 21 Dec 2026 by qa-engineer; every value read by QA with gh on 21 Dec from the CI run and its saved job log, not copied from a message)

**Deploy target.** Deploy the hosted preview from the full commit `543cb5209a25ce718ec5084fb7ce2b02a56b6368`. Under DL-836 your results count only on a preview deployed from that commit, or from a later `master` commit that differs from it only under `docs/**`; the commit is written down at the check. The package below is for the file you may install later; it is not what the four checks run on.

| Item | Value | Where QA read it |
|---|---|---|
| Commit to deploy for the hand checks | `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (N-5; #1182's squash, AQP-643) | `gh run view 50742183291` headSha; CI push run **50742183282** headSha (attempt 1, all 7 jobs green, E2E shards 576, 634, 567, 615 and 620 passed, plus 1 flaky that passed on retry: see the delta). A later `master` commit counts only if it differs from this one under `docs/**` alone (DL-836); write down the commit the deployment shows, at each check |
| Package file | `accucut-0.1.0-543cb52-win-x64.zip`, 98.6 MB | Windows package job 156579730948, log line "Package: D:\a\...\dist\accucut-0.1.0-543cb52-win-x64.zip (98.6 MB) SHA-256 ..." |
| **Hash 1 of 2: the one to check on the package itself** | SHA-256 `5c2aea7ffa851d46bc7682f7f0c4d01ea5c584198f656bf15bf5d6fc23402b99` of `accucut-0.1.0-543cb52-win-x64.zip` | the "Package:" line (line 430 of the job log); "SHA-256 of accucut-0.1.0-543cb52-win-x64.zip matches." at lines 597 and 733 |
| Artifact | `accucut-windows-package`, artifact id 17413312581, 100,868,006 B | `gh api repos/sankumar76/Accucut-Quotation/actions/runs/50742183291/artifacts` |
| **Hash 2 of 2: the artifact digest, GitHub's zip wrapper only** | `sha256:dd53381ffa34cc9a0081a1eb6060300140d87bf98bcccffd97815c0c51fddefe`. It covers the zip that GitHub wraps around the package when you download the artifact. **Do not compare it with the package file**: the two never match | the same artifacts API, `digest` |
| Run | https://github.com/sankumar76/Accucut-Quotation/actions/runs/50742183291 (Windows package: push, `master`, attempt 1, success) | `gh run view 50742183291` |
| Artifact expires | 2027-01-04T06:39:30Z (not expired at the read) | the artifacts API, `expires_at` |

Status of the package, unchanged from DL-894: built and CI-proven (Pester 639 passed, 0 failed, read again in this run's log), **not installed on any PC and not rehearsed** (KG-12, DL-753); the install checks H-4, H-5 and H-8 are deferred with it. It is listed here so the file you may later install can be checked byte for byte; the H-1, H-2, H-6 and H-7 checks below run on the hosted preview, not on this package. **Deploying is the delivery lead's act, not QA's or an agent's (DL-902). This sheet carries no preview address and no personal data; the delivery lead has the address.** KG-12 is unchanged: the package of record has not been installed on a PC. The older packages are no longer the G8 package: N-quadruple-prime `accucut-0.1.0-eeec422-win-x64.zip` (SHA-256 `4cb5b5a2...c773819`, run 50720900692), N-double-prime `accucut-0.1.0-9b230d3-win-x64.zip` (SHA-256 `7ac34161...4d7ddb31`, run 50437507775) and N-prime `accucut-0.1.0-cc89d87-win-x64.zip` (SHA-256 `981d5559...6ff6039`). The full reading of this build is in `docs/07-qa/delta-N5-543cb520-qa.md` (the one before it is `delta-N4-eeec4222-qa.md`).

## 0b. Corrections from the ux-expert's re-check, applied 19 Dec 2026

QA does not edit the ux-expert's look lines on its own. The ux-expert's re-check (`docs/03-ux/rulings/n2-recheck-2026-12-19.md`, sections 4 and 5 and its section 15) found four places where this sheet carried the N-prime reading. **All four were applied by QA on 19 Dec 2026 from section 15, on the coordinator's instruction, with two changes that bring the text into line with DL-890 (4): DEF-233 is Sev-4 (A5), not Sev-3, and L-6 names the known limit A2, not "the one known limit ... 28 px".** Where each went:

| # | Where in this sheet | What it says now | What it must say (source) |
|---|---------------------|------------------|---------------------------|
| 1 | **L-6** (section 3, Part B) | The level-4 name column is "about 56 px at every tree width" | The A5.29.6 table: **73 px at tree 248, 125 px at 300, 54.6 px at 320** (the build follows A5.29.6; n2-recheck line 203) **Done 19 Dec 2026** (applied from section 15) |
| 2 | **L-11** (section 3, Part C) | "The name column is about 56 px at both" 248 and 320 | The same A5.29.6 readings as L-6 **Done 19 Dec 2026** (applied from section 15) |
| 3 | **The failed-Recalculate line** (a **new** line, to go in section 3 Part B directly **after L-4**, the action bar) | None: the sheet has no failed-Recalculate step | With the Recalculate request failing, the bar shows the 0.30 spec sentence (DEF-232) in a 34 px message row; the settled bar is **115 px** at 1366, 1024 and 768 (203 px at 360 and 320 when never calculated); no "Nothing was changed. Try again." (n2-recheck section 5; DEF-233's split at 1024 and 768 stays open, Sev-4 (A5), not withdrawn) **Done 19 Dec 2026** (applied from section 15) |
| 4 | **The 54 px finger link** (section 3 Part D and L-H1-3, the touch lines) | The sheet does not state the wrapped link's height with a finger | A wrapped link read with a finger at tree 300 to 330 is **54 px** (A5.29.10b), within the plus or minus 2 tolerance of the 52 px in the A5.29.7 table; recorded as O-1, **not a defect** (n2-recheck section 4) **Done 19 Dec 2026** (applied from section 15) |

**Pass terms checked in this sheet by QA on 19 Dec 2026 (no change needed):** **DEF-152, E1 and E2, on a real iPhone or iPad** are in section 2 (steps 1 to 11 of version 1.4 and the DEF-188 watch), with the Sev-1 rule in section 1. **DEF-131, ED-32, by hand** is in section 3 Part A, with the Sev-2 rule in section 1. Both stay the delivery lead's hand checks and both are **not yet run** for N-quadruple-prime.

## 1. Sev rule, KNOWN LIMITS (do not report as new), and what to do if a step fails

| Check | If it fails | Why |
|-------|-------------|-----|
| **H-1** steps 1 to 11 (DEF-152; E1 and E2) | **Sev-1**: typed text lost, or the page cannot be left. G8 stays blocked | DL-714 (a); DEF-152 record |
| **H-1** LOOK lines | QA grades from your note (Sev-3 or Sev-4 for a look, Sev-2 only if a control cannot be used or the page scrolls sideways) | DL-810 to DL-833 |
| **H-2** steps 1 to 5 (DEF-131, ED-32) | **Sev-2** (a G8 must-pass term, G8-C-FR064) | DL-714 (a); DEF-131 record |
| **H-2** LOOK lines | QA grades from your note, as for H-1 LOOK | DL-810 to DL-833 |
| **H-6** (dates) | No grade is on file. QA grades it from your note | AQP-519, FR-120 |
| **H-6** LOOK lines | QA grades from your note | DL-810 to DL-833 |
| **H-7** (Excel) | **Sev-2**: any repair prompt, or any changed value, format or formula (NFR-027). The remedy is an immediate revert PR | DL-714 (b); Appendix A5 |

### KNOWN LIMITS at N-5 `543cb5209a25ce718ec5084fb7ce2b02a56b6368` (the list is carried over from N-double-prime; D1 removed and F1 to F3 added in 1.3): what you may see and must NOT report as new

This is the **complete list**, in plain words, of what you may see that is already known, graded, and accepted or waived by you or by master. **If you see one as described, write "known limit seen" and its number in the record table (section 6). That is not a failure and not a new report.** If what you see is **worse** than the words (a word cut off, a button you cannot press, the page scrolling sideways, text lost, keyboard focus hidden), it is not the known limit: report it as a failure. Items A and B follow DL-890 (4), where the labels exist; C1 and C2 are your decisions of 19 Dec (PRF-N2-08 waived; DEF-237 accepted as option A, DL-905); F1 and F2 are edge cases that the ruling of the phone cards admits (DL-926, DL-927), and F3 lists the dashes that stay on purpose (ruling 17.11). Sev-3 is moderate, Sev-4 minor.

| # | What you may see (plain words) | Where | Severity and record |
|---|--------------------------------|-------|---------------------|
| A1 | A Part flagged by a refused Calculate (status icon and red triangle) at level 6 (tree 248 to 255 px) or level 7 (253 to 255 px): its name splits twice in a very narrow column ("Inv / ent / ed / text"). Nothing spills or scrolls | The Engineer's tree (SCR-05), mouse | Sev-3, DEF-229, DL-848 |
| A2 | The same split on a Part flagged by a refused Recalculate at levels 5, 6 and 7, tree 248 to 255 px. From 256 px every term is met | The Lead's tree (SCR-06), mouse | Sev-3, DEF-229, DL-851 |
| A3 | A row number two characters longer than usual (for example 1.12.13.4) leaves a name column of 27 to 34 px before it wraps; never one letter per line | The Lead's tree (SCR-06) | Sev-4, DL-850 (8) |
| A4 | While the tree's status is unread, or its read failed, a wrapped row has an empty 4 px line at its foot | The Lead's tree (SCR-06) | Sev-4, DL-850 (8) |
| A5 | With five buttons at 1024 and 768 px (the total is cleared, or rates changed), "Approve and lock" sits alone on the action bar's second row. It stays visible and last. The ux-expert measured it again on 19 Dec: it stands | The review page action bar (SCR-06) | Sev-4, DEF-233, DL-844 (3), DL-847 (4) |
| A6 | The 401 and 500 error cards are smaller than the mock-up | SCR-26 | Sev-4, DL-839 (5) |
| A7 | The Account card is 546 px wide and left-aligned; the mock-up is 694 or 710 px, centred | SCR-23 | Sev-4, DL-839 (5) |
| A8 | The 404 and 403 cards' padding, icon and sentence width differ from the mock-up | SCR-26 | Sev-4, DL-839 (5) |
| A9 | With the keyboard, Tab into a sticky bar (for example onto Calculate) scrolls the page by 300 to 950 px (the ux-expert measured 234 to 454 px). Focus is never hidden. It is there on earlier builds too. A jump over about 950 px, or hidden focus, is a failure | The Engineer's calculate bar and the Lead's review bar | Sev-3, DEF-235, DL-890 |
| A10 | With the keyboard, Tab onto the first side-navigation link scrolls the page up 6 px | Desktop, 1024 px and wider | Sev-4, DEF-236, DL-890 |
| B1 | The "View cost details" link ends up to 4 px past the row's right edge; it stays visible and clickable. The ux-expert did **not** see it on 19 Dec (0 px at every width), so you may well not see it | The Lead's tree (SCR-06), mouse, tree 248 to under 320 px | Sev-4, DEF-224, DL-828 |
| B2 | A flagged level-5 Part's name splits twice at tree 248 to 255 px. You chose "accept as known limit" on 18 Dec | The Engineer's tree (SCR-05), mouse | Sev-3, DEF-229 (i), DL-833 |
| B3 | A 13 or 14 character level-5 row number runs up to 12 px past the row below, at about 253 to 260 px (below the Narrow preset), and the tree list scrolls sideways a little. Only a deep, wide numbering draws it | The Engineer's tree (SCR-05), mouse | Sev-4, DEF-229 (ii), DL-833 note (1) |
| B4 | At levels 7 to 10 the row number runs past the row below at tree widths 253, 267, 281 and 295 px (at most 5, 19, 33 and 47 px at 248), and the tree scrolls sideways. Level 6 is clean | The Engineer's tree (SCR-05), mouse | Sev-4, DL-833 (4) as corrected by DL-845 (1) |
| **C1** | **Dragging the parts tree's width handle is slow on large estimates (about 100 rows or more); use the width presets or the arrow keys. The final width is right and nothing is lost.** Waived by you on 19 Dec; it is there on earlier builds too | The parts tree handle, estimate pages | Major, waived: PRF-N2-08, DL-906, #1170 |
| **C2** | **On the Lead's and Admin's estimate review page, when someone using a screen reader picks a row in the parts tree, the screen reader also reads the page heading (for example "Estimate Q-2026-0077").** The tab's title is blank for about 2 hundredths of a second (13 to 30 ms) while the row opens. Nothing is lost or changed, focus does not move, and it has been like this since late November. **You will not see it by looking: only with a screen reader** | The review page parts tree (SCR-06) | Sev-3, accepted as a known limit for the first update (option A): DEF-237, AQP-664, #1171, DL-905 |
| **F1** | **On a phone, on the "How the total is built" cards, one single word that is longer than a whole line of a card (about 26 characters at 320 px wide) is still broken in the middle.** An ordinary part name never needs it: names wrap at the spaces between words. It is the last resort, so that a very long word cannot push the card wider than the screen | The review page, "How the total is built" cards, phones | Sev-4, admitted by the ruling (section 16.3, the names rule); DL-926, DL-927 |
| **F2** | **On a phone, a name may break after a real hyphen** (for example "Main-" at the end of one line and "Assembly" on the next). A hyphen is a place where a line may break; the word is not cut in the middle | The same cards | Sev-4, admitted by the ruling (section 16.3); DL-926, DL-927 |
| **F3** | **A few dashes stay on purpose, outside the rulings, and are not new:** (1) on the Checkpoints list (SCR-21), the "Saved by" cell of the built-in first checkpoint, which no person saved, shows a dash (ruling 17.11 left it, by decision); (2) on the Admin's audit log, the "Before" and "After" cells show a dash for a stored change that cannot be described; (3) on the internal design-system page, an empty value shows a dash. The claim "no bare dash" is about SCR-06, SCR-07, SCR-10 and the SCR-17 and SCR-18 cells named in section 1, not about every page | SCR-21, the audit log, the design-system page | Sev-4 observation, accepted: ruling 17.11 (the Admin sweep is closed), QLT-N5-05, DL-926 C12 |

**Older limits that still stand** (first update):

| # | Known limit | Where | What you may see | Grade and record |
|---|-------------|-------|------------------|------------------|
| KL-5 | **DEF-221** | The "No access" (403) page of a refused address | The page's description (in the tab, not on the screen) is the refused page's own. You will not see it by looking; do not report | Sev-4, first update |
| KL-6 | **DEF-222** | **Account** (profile) at **360 px** | The label sits above the value instead of on one line. Under 768 px the profile stacks by design of the build; the mock-up has one line | Sev-4, first update |
| KL-7 | **C-09-r1 to r3, C-04** residuals | Task queue folder block and the 403 card | Small differences from the mock-up in the folder path's type size and the "Open folder" weight (r1, r2), and in the Engineer's row heights at 1024 and 1366 (r3) | Sev-4, first update, DL-816 (3) |

**Which of these you should not report as new:** all of them (A1 to A10, B1 to B4, C1, C2, F1 to F3, KL-5 to KL-7), when what you see matches the words. Anything else is new: report it. **D1 (version 1.2) no longer exists:** on a phone the BG column is now on the screen with no sideways slide, so a BG column that is out of view, or a part name broken in the middle of an ordinary word, is a failure (L-21, L-22).

*QA notes from the ux-expert's N-double-prime re-check (`docs/03-ux/rulings/n2-recheck-2026-12-19.md`):* A5 (DEF-233) was measured again and **stands, not withdrawn** (section 5). B1 (DEF-224) did **not** reproduce on the ux-expert's machine at N-double-prime (0 px at every width), so you may well not see it; the limit stays listed until it is retested in CI. A9 was measured: Tab into the Engineer's calculate bar or the Lead's review bar moves the page by 234 to 454 px in the ux-expert's looks (section 9), under the 950 px line (the band in A9 is about 300 to 950 px; 234 px at 320 px wide is a little below it, same fault); a jump over about 950 px, or focus hidden, is a failure.

Not listed, because fixed: DEF-226, DEF-228, DEF-232, DEF-234.

**Not a known limit, so report it:** a **count-only level-4 row** (Lead) that scrolls the card sideways at 248 to 263 px (DEF-227 (a), fixed); a **status icon past the row** at level 4 (DEF-228, fixed); an Engineer's row at **levels 1 to 4** whose name is under 36 px or whose word breaks more than once; any sideways scroll of the **page**; anything at **256 px or wider** that B2 or B3 describes for a level-5 row (B2 stops at 256 px, B3 at 260 px).

**If a step fails:**
1. **Stop** at that step. Do not retry it more than once, and do not work around it.
2. **Note the step number** (for example "H-1 step 5, iPhone" or "H-2 L-3, 1366"), the device, and what you saw in one sentence. A screenshot helps (invented data only; do not send the site address).
3. **Tell the orchestrator the same hour.** Carry on with the other checks only if they are independent (H-6 and H-7 do not depend on H-1 or H-2).

**Conditions DL-793 and DL-794, restated for N-5.** Checks done on the hosted preview deployed from N-5 (or a docs-only successor, DL-836) count directly. QA read three geometry tests by name on **N-5's push CI** (run 50742183282, a `master` push, not a PR run): `estimate-tree.spec.ts` "a leaf keeps the space" (`:743`), `estimate-tree-names.spec.ts` TS-9 ("moves nothing", `:429`) and `estimate-review-tree-area.spec.ts` LT-5 (`:248` and `:279`). Each passed attempt 1 at the widths it runs (desktop, tablet and mobile), read by QA on 21 Dec (the run had one flaky, in a different case, `estimate-review-action-bar.spec.ts:163`, which is not one of these three). If any of them fails on a later head, H-2 counts as affected and is redone on a preview at that commit or later. H-3 needs no evidence (waived, DL-714 (a)).

## 2. H-1: typed text is not lost on iPhone or iPad (DEF-152, E1 and E2; revised steps 1 to 11, version 1.4, master's DL-937)

**Where and who.** Safari on the **iPhone** (the required device: the drawer steps exist only on the phone), signed in as the **Test Lead**, on the invented **Prepared** estimate. Open the estimate's review page and open **row 1.1** in the parts tree. On an iPad the tree is a panel, not a drawer (see the iPad note under the steps).

**Why the steps changed (the 21 Dec report).** The page saves a text when you leave its box (tap outside, open the "Parts tree" drawer, tap a button) and again every 30 seconds. If your words are already saved when you go Back or tap another row, there is nothing to lose, so the page lets you go **without asking**. **That is correct, not a failure.** What must never happen is that words are lost. **Step 1 (part A)** checks that; it held on 21 Dec, so it is now one short confirmation. **Steps 2 to 11 (part B)** make a value the page **refuses**, on purpose, so it stays unsaved and you can see the question.

**The field and the value (all of part B).** Use the number field **QTY per Assy** (the first card, two fields after Description; unit "nos"; it is on row 1 and on row 1.1 whatever their kind). Type **`1.234`** (three decimals). If your phone's keypad shows a comma instead of a point, type **`1,234`**. Letters cannot be typed on the iPhone's number pad, so do not try. After you tap outside, the page keeps the value in the box and shows a message under it (in the code: "Enter 0 or more, with up to 2 decimals."); it sends nothing, so it stays unsaved until you fix it or leave without saving.

**At every Back** write down: **how you went back (edge swipe or Safari's Back arrow)**, and whether the form's title names the same row as the address bar (see "The one thing to watch", below).

1. **Row 1.** Type a few words in **Description**, tap outside the box, then go **Back**. **Expect:** no dialog; the page before the estimate is shown. Open the estimate and row 1: **the words are there.** (If a dialog does appear here, because the box was still focused, that is also correct: tap Keep editing, tap outside the box, and go on.)
2. **Row 1:** type `1.234` in **QTY per Assy**, tap outside. **Expect:** the message under it.
3. Go **Back**. **Expect:** the leave dialog.
4. Tap **Keep editing**. **Expect:** still on row 1, and `1.234` is still in the box.
5. Go **Back**, then tap **Save draft and leave**. **Expect:** the dialog stays open and says **"The draft was not saved, so you are still here."** (its second line reads "A field has a value that is not saved. Fix it, or choose Leave without saving.").
6. Tap **Leave without saving**. **Expect:** the page before the estimate is shown (not another row of the estimate).
7. Open the estimate, then **row 1.1:** type `1.234` in **QTY per Assy**, tap outside. **Expect:** the message.
8. **iPhone:** tap **Parts tree**, then **row 1**. **Expect:** the dialog **at once**, with the drawer still open behind it.
9. Tap **Keep editing**. **Expect:** the drawer is still open, and row 1.1 shows `1.234`. Close the drawer.
10. Tap **Parts tree**, then **row 1**, then **Leave without saving**. **Expect:** row 1 opens and the drawer closes by itself. Open row 1.1 again: **QTY per Assy shows its earlier value** (not `1.234`).
11. In **row 1:** type `1.234` in **QTY per Assy**, tap outside, then **Back**. **Expect:** the dialog. Tap **Keep editing**: `1.234` is still in row 1. Then **Back**, **Leave without saving**.

*iPad (an optional extra, DL-795; QA's reading, not master's words):* there is no drawer, so skip the drawer parts of steps 8 to 10: tap **row 1 in the tree panel** instead, with the same expected dialog, Keep editing and Leave without saving results. Steps 1 to 7 and 11 are the same.

**No dialog when nothing is unsaved is correct, not a failure.** Airplane mode is **not** needed (master's DL-937 (3), (4): the check C2 of the analysis is not required).

### The one thing to watch at every Back and Forward (DEF-188)
After the page moves, does the form's title name the **same row as the address bar** (for example the address ends `?row=1.1` and the title starts "1.1")? Write for each Back or Forward: "matched at once", "matched within 5 s", or "still another row after 5 s" (and which two rows). Nothing else to do. A mismatch is graded under DEF-188, not under H-1.

**H-1 passes** when part A held (no words lost, the page could be left) and every part B Expect held. **H-1 fails (Sev-1)** if words are lost; no dialog appears while QTY per Assy shows a value it refused; Keep editing does not keep `1.234`; Save draft and leave leaves the page with `1.234` in the box; a leave choice does not leave the page or lands on another row of the estimate; or, on the iPhone, the drawer closes while the dialog is asking, stays open after a row press with nothing unsaved, or the "Parts tree" button is gone or cannot be tapped. **No dialog when nothing is unsaved is correct, not a failure.** The LOOK lines below do not change that rule.

**How QA reads your answer (DL-937 (7)).** Every Expect held: H-1 passes on the iPhone, G8-C-DEF152-IOS is met on that device, DEF-152 closes, and you sign the line. Words lost at step 1, no dialog at step 3, 8 or 11, `1.234` gone after Keep editing, Save draft and leave leaving the page, a leave choice that does not leave or lands on another row, or a drawer Expect that fails: **Sev-1, G8 blocked** (send the step number, how you went back, and a screenshot of invented data). If `1.234` is accepted with no message, or the point cannot be typed: tell the orchestrator; QA grades that field rule on its own and the dialog steps fall back to the Airplane-mode check. If the model, iOS or Safari version is not given: no grade changes; QA asks once. If the deployed commit is later shown not to be `543cb520`: nothing counts.

### LOOK lines for H-1 (new; DEF-217, DEF-223, DEF-225, DL-819). Do them in the same session, after E2.

**L-H1-1. The leave dialog's shape (DEF-217).** At step 3 or step 8, look at the dialog. **Expect:** it is a **card in the middle of the screen with space round it**, not edge to edge; on the iPad it is about **560 px wide at most** (narrower than the screen), and on the iPhone it has a margin each side (about 16 px). The three buttons are readable and each can be tapped. **Fail (QA grades):** the dialog touches both screen edges on the iPad, or its buttons are cut off.

**L-H1-2. The phone drawer at levels 3 and 4 (iPhone; DEF-225, DEF-223).** In the Test Lead's estimate (or the Test Engineer's, if you also use that account), open "Parts tree" so the drawer shows rows down to **level 4** (1.1.1.x). **Expect:** (a) each name is **a readable column**, a short name such as "Invented text" on **1 or 2 lines**, a long one on **3 or 4**, never **one or two letters a line**; (b) the **drawer does not scroll sideways** and nothing is past its right edge; (c) at level 4 the Delete button (Engineer's Draft only) is inside its row. **Fail (QA grades):** a name one letter a line, a button or figure past the edge, or sideways scrolling of the drawer.

**L-H1-3. iPad held wide, tree floor 300 px (iPad, only if landscape is 1024 px or wider; DL-819 F-1).** Turn the iPad to landscape and open the estimate's review page. **Expect:** the tree panel is **at least about 300 px wide**; you cannot drag it narrower than that with a finger; the form beside it is not squeezed below one card; and the page does not scroll sideways. If the stored width was 240 to 247 px from an earlier session with a mouse, the panel shows 300 px and is not rewritten until you drag it. A row that wraps (a long name at tree 300 to 330) has a link **54 px** high with one name line, not 52.

**L-H1-4. iPad tree rows (DEF-223 for the Lead's tree).** In landscape, on the Lead's tree, read rows at levels 3 and 4 that have a figure. **Expect:** each figure is **inside its row**, to the right of the count; a ten-digit figure may drop to a second line of the row but is not cut or past the row. **Fail (QA grades):** a figure past the row, or the card scrolling sideways.

## 3. H-2: the row toolbar on the Lead's tree (DEF-131, ED-32), and the tree and bar looks

On a PC with a **mouse**, a browser window **1366 px wide**. Test Lead, the **Prepared** estimate with 6 or more rows, its review page.

### Part A: the toolbar (ED-32; the pass term). Unchanged steps.
1. Put the pointer **outside the tree**. **Expect:** no row toolbar (move, plus, minus) anywhere in view, not even on the open row.
2. Point at **one row**. **Expect:** that row's toolbar only.
3. Move the pointer **slowly down five rows**. **Expect:** one toolbar at a time, and **no row moves up or down** as a toolbar appears or goes (watch the row names; they must stay still).
4. Click a row's name, then press **Tab** until the focus is on a row. **Expect:** that row's toolbar shows.
5. **Touch:** on the iPad or a tablet, with a finger, tap a row. **Expect:** the selected row's toolbar shows. If no tablet is at hand, write "step 5 not done".

**H-2 passes** when every "Expect" held. **H-2 fails (Sev-2)** if a toolbar floats over a neighbouring row's name, a row shifts when a toolbar appears, or two toolbars show at once.

### Part B: the Lead's tree and action bar (LOOK; DEF-216, DEF-219, DEF-223, DEF-227). Same page, 1366 px, then 1024 px with a mouse.

**L-1. A Draft with nothing calculated (DEF-216).** Open the second, Draft estimate (a Main Assembly and one Part, nothing typed). **Expect (1366 and 1024):**
- the Main Assembly row has **no dash line and no empty gap** under it: it is one line high plus the toolbar's room (the row is about **80 px** from one row to the next, with a mouse);
- the Part row is **one line with no dash anywhere and no figure cell** (nothing is calculated, so there is nothing to put in the figure's place; it shows its count if one was typed), and **no "View cost details"** link; the row is about **80 px**, the same as the Main Assembly's (CI reads 80 and 80 px at 1024 with a mouse; this line said about 104 px for the version before N-triple-prime, when a dash sat in the figure's place). **Look for any dash in the whole tree: there must be none** (ruling 14, `strayDashes`);
- the **two legends** under the tree and the sentences "No figures yet. They appear after Calculate." are **fully in view** without scrolling the tree card, and nothing in the card is cut at its bottom edge. (At 1024 x 768 and 1366 x 768 the card does not scroll for this two-row Draft.)

**L-2. A Prepared, calculated estimate (DEF-216).** On the Prepared estimate, **expect:** a Part whose figures are current shows its **figure on the right of the count and "View cost details" on its own line under it**; all figured rows of one kind are **the same height** (about **128 px** each with a mouse at 1024 px and wider, the toolbar's room included); a count-only assembly has no link line. A figure of **ten digits** (for example 1,68,89,808.07, if one occurs) may wrap onto a second line of the row (about 20 px taller): that is by design (Amendment 3), not a fault. Change one input (as in H-1 step 1, an edit on the Prepared estimate): the figures read "Cleared" (italic), **no "View cost details"** is shown, and rows do not leave stray dashes. **No row of the tree shows a bare dash in the figure's place, in any state** (Amendment 4, ruling 14): a figure, the italic "Cleared", or, only if a row's figure cannot be worked out, the italic **"Not available"**. The hosted preview's data does not normally draw that last case (it needs a formula that can give no figure), so you will most likely not see it; if you do see it, write the row and the page, it is a note and not a failure. A figure of **0.00** is a real zero and is a figure.

**L-3. Tree card top and scroll end (DEF-216, C-05).** Scroll the page down a little with the pointer on the page: **expect** the tree card to stay under the top bar (not under it) and to scroll inside itself if it is taller than the window; at the end of its scroll the last sentence ("Not calculated ..." or "Cleared ...") is **fully readable with space under it**, not cut by the card's edge.

**L-4. The action bar (DEF-219; Amendment 2, DL-814).** On the Prepared estimate at 1366, then 1024, then (touch widths do not apply). **Expect:**
- the buttons are in **one sticky bar fixed to the bottom of the window**, one row, about **69 px** high, **buttons only** (no sentence inside it); order from the left: Ignore RFQ, Download, Recalculate, Send back, Approve (and any others that the estimate's state shows);
- the bar's side space is about **32 px** at 1366 and **16 px** at 1024;
- the line **"Calculated dd/mm/yyyy, hh:mm IST ..."** is **directly under the row of total tiles**, not in the bar;
- for a Lead, **"Only the Admin can cancel an approval."** is in the **Approved Quote Price tile** (on an Approved estimate), not in the bar;
- a button that is **turned off** (for example Approve on a Draft) shows **no sentence beside it**; its reason is read aloud by a screen reader (this is by design, DL-814 (2)(i)); the buttons stay readable;
- Tab through the page: the focus ring on a control is **never hidden behind the bar** (the page scrolls to keep it clear); Tab order follows the bar's order;
- at a **window height under about 521 px** the bar is **not stuck** (it sits at the end of the page), so it never fills the window.
**Fail (QA grades):** a sentence inside the bar, a focused control hidden behind the bar, the bar covering the tree card's last line, a button that cannot be pressed.

**L-4a. A failed Recalculate (DEF-232; Amendment 2, A2.10, A2.12, A2.13).** Only if QA gives you a way to make the Recalculate request fail; otherwise it is a CI check. With the request failing, press Recalculate and **expect:** one danger message, the first row of the bar, full width, exactly "We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to."; **no** "Nothing was changed", no "reference", no "Try again" button or link inside it; the message row is 34 px at 1366 (66 px at 360 and 320); the settled bar is **115 px at 1366, 1024 and 768** when four buttons show (203 px at 360 and 320 when never calculated), and **115 px at 1366, 171 px at 1024 and 768 and 315 px at 360 and 320** when five buttons show (Cleared, or Rates changed); while the figures refresh the bar is 28 px taller; focus stays on Recalculate and a second press runs again. Known limit, not new: at 1024 and 768 with five buttons Approve sits alone on the second row (A5, DEF-233, open Sev-4).

**L-5. Figures stay inside their rows (DEF-223) and the narrowest tree (DEF-227).** With a mouse, 1366 px, click the tree's handle and press **Home** (the minimum, **248 px**), then press the **Tree width** button and choose **Narrow (256 px)**. At each width look at rows at **levels 3 and 4**, with a figure and with a count only. **Expect:**
- every count and figure is **inside its row**; a ten-digit figure at level 4 may hang a little left over the row's empty arrow space but is **never past the link's left edge by more than a hair** and is never cut;
- the **count-only level-4 row** ("12.5 nos") is inside its row at 248 and 256, packed to the right if it must be;
- the tree card **does not scroll sideways**;
- the Home key does **not** go below 248 px with a mouse; at 1024 px or wider with a finger it does not go below 300 px.
- **B1 (DEF-224) may show here:** the "View cost details" link up to about 4 px past the row's right edge between 248 and just under 320 px. That is the known limit; write "known limit seen B1" if it does.
**Fail (QA grades):** a figure or count past the row by more than the known 4 px, a card that scrolls sideways, a name broken **one letter a line**, or a width below 248 reachable with a mouse.

**L-6. Rows keep their height at the Lead's level 3 and 4 names.** A level-4 Part named "Invented text" is a **readable column** that follows the tree's width, not a fixed 56 px: **73 px at tree 248 (2 lines), 125 px at 300 (1 line), 54.6 px at 320 (2 lines) and 134.6 px at 400 (1 line)**, and a longer name takes **no more than 5 lines**. (Ruling A5.29.6. The known limit is A2 (DEF-229, a Part flagged by a refused Recalculate at levels 5 to 7, mouse, tree 248 to 255 px): do not report it as new.)

### Part C: the Engineer's tree with a mouse (LOOK; DEF-226, DEF-228, A5.26, A5.27; this is the first time this part is hand-checked). Test Engineer, the deep tree from section 0 (Draft), a mouse, window **1366 px**, then **1024 px**.

**Set the tree to each width in turn:** Home (**248**), Narrow (**256**), Standard (**320**), and (if easy) Wide. Look at the rows at **levels 1 to 4** first. The rule (A5.26): with a mouse, **a row wraps when its name could not have about 36 px** on the line of the kind tile and the number: the **name and its status icon go together to a second line**, the icon stays at the right end of the name, and **the icon is never alone on a line**.

**L-7. Levels 1 to 4 (DEF-226, DEF-228).** **Expect:**
- **Level 1 and level 2 rows never wrap** at 248 or wider: one line, the name beside the tile and the number (a 5-character number such as "12.10" at level 2 is on the edge at 248; if it wraps it is by the rule);
- **Level 3** rows **wrap below about 265 px** (so at 248 and 256) and are **one line from about 265 px up**;
- **Level 4** rows **wrap below about 300 px** (248, 256 and 292) and are **one line at 300 px and wider (so at Standard 320)**;
- when a row is wrapped the tile and number are on line 1 and the name is on line 2 **starting under the tile**, the status icon at the **right end of the name**, inside the row, **never alone**;
- a wrapped row is about **58 px** high with a one-line name (80 with two lines, 102 with three); an unwrapped row is 36 px (one line), 52 px (two lines) or 74 px (three);
- **"Invented text"** takes **at most two lines** at every width from 248 to 400; the long name "Invented text for a deep row" at most **three** at 248 to 264 (level 4), at most five at 320;
- **no word is broken more than once** ("Inve / nted" is one break, fine; "Inv / ent / ed" is two, **not fine** at levels 1 to 4);
- **no status icon is past the row's right edge** (DEF-228: it was 8 px past at 248, 4 px at 252, 0 at 256) and **the tree does not scroll sideways**.
**Fail (QA grades):** a level 1 to 4 name column under 36 px or a word broken twice, an icon past the row, an icon alone on its own line, sideways scrolling.

**L-8. The flagged (triangle) row at levels 3 and 4 (A5.27).** On the Parts you flagged at levels 3 and 4: **expect** the same shape with both the status icon and the red triangle **at the right end of the name**, together, never alone; level 3 wraps **under about 289 px**, level 4 **under about 324 px** (so at 320 level 4 is still wrapped); no word broken more than once; nothing past the row.

**L-9. The flagged level-5 row (A5.27).** The level-5 Part (flagged).
- **At 256 px (Narrow) and every width above it:** **Expect** the row wrapped (it wraps below about 359 px), the number on its own line, the name column **about 36 px at 256** ("Inve / nted / text": **3 lines**, one break in "Invented"), growing as the tree widens (the name column is about the tree width minus 220 px, so about **80 px at 300**), both icons at the name's right end on the name's line, **the tree not scrolling sideways**, and the row's link about 122 px high at 256 (the ruling's figure for the link; the toolbar's room is extra).
- **At 248 px (Home) and up to 255:** **B2 (and A1 or A2 on the Lead's tree) may show**: the name column is about 28 px and "Invented" is broken **twice** ("Inv / ent / ed / text", 4 lines). **That is the known limit, not a new defect.** Everything else must still hold: both icons beside the name, nothing past the row, no sideways scroll. If you can set 252 or 255 px (arrow keys from Home: each press is a small step; read the number from the handle if the developer tools are open), write what you see; the build's own test asserts **248 only**, so 252 and 255 are the readings QA does not have yet.
- **An unflagged level-5 row** at 248: about **52 px**, two lines, reads normally.

**L-10. Level 6 and deeper (if you add them).** Not part of the pass; A1 and B4 apply. If you add a Part at level 6 or 7, write what you see and mark it "A1" or "B4".

**L-11. SCR-06, the Lead's tree, did not change from Part B** by Part C: read one row of the Lead's tree at 248 and 320 again (the level-4 name column is **73 px at 248 and 54.6 px at 320**, as in L-6; the Engineer's wrap rule does not touch the Lead's tree).

### Part D: touch and narrower windows (only if you have the device; no new pass terms)
- **iPad or a laptop with touch at 1024 px or wider:** the tree is **at least 300 px** (see L-H1-3). **With a finger from 1024 px the Engineer's rows wrap as they do on a phone (A5.28):** a name that cannot have its own 36 px beside the tile and number goes to a second line; a wrapped row's link is **54 px high with one name line** (the ruling's model says 52; 54 is within the plus or minus 2 tolerance and is not a defect), 58 px on a phone; unwrapped rows are 44 px.
- **768 px with a mouse (responsive mode):** the tree is the old look (not the wrapped rows): level 4 name column is wide, no wrapping rule. **Expect** nothing to be cut and no sideways scroll.

**Mouse minimum and touch floor, in one line (to write in the record):** with a mouse, tree width cannot go below **248 px** (Home, the arrow keys and the handle all stop at 248); with a finger from 1024 px wide it cannot go below **300 px**; a width of 240 to 247 stored by an earlier session shows as 248 and is not rewritten until you choose a width.

### Part E: "Not available" and empty cells, in place of dashes (LOOK; new in version 1.1; Amendments 4 and 5, rulings 14, 15.1 to 15.3, 15.9, 15.10 and 15.10.1). Test Lead, the **Prepared, calculated** estimate from section 0, a mouse, window **1366 px**.

The rule in plain words: **where something is missing, the screen says "Not available" (a figure that cannot be worked out) or leaves the cell empty (nothing was typed, or the Excel file itself leaves that cell empty). It never shows a bare dash, and a real zero still reads 0.00.** These are the cells the delivery lead ruled on; what the rest of this sheet looks at is as before. **What CI could not show:** the hosted preview's data does not normally draw "Not available" on SCR-06, because it needs a formula that gives no figure, so for those cells CI checks only the text in the markup, not a picture. Where a line below says "if you see", write what you saw and do not go looking for it. Do not change the Admin's exchange rates or formulas for these lines.

**L-16. "How the total is built" (SCR-06; rulings 15.1 and 15.2).** On the review page, press **Show** on "How the total is built" (it is closed until you open it). It lists one row for each part of the estimate with the columns Sl. No, Part, QTY per Assy and the BG column, ending with the "Total (the sum of the BG column)" row. **Expect:**
- **assembly rows show an empty BG cell.** Every assembly row (a row with parts or sub-assemblies under it, for example row 1 and row 2) has a count in "QTY per Assy" if one was typed, and an **empty** BG cell: no dash, no words, nothing at all. An assembly has no price of its own; its parts carry the figures;
- each **Part** row shows its count and its BG figure to two decimals, as before;
- a row whose count was never typed shows an **empty** count cell (no dash);
- **no bare dash anywhere in the table**, and none in the tree on the same page: on a calculated estimate **no row of the tree or of this table shows a lone dash** (L-2 reads the tree; this line reads the table);
- the Total row shows a figure. If you ever see plain **"Not available"** in a Part's BG cell or in the Total, it is not a dash: it is plain text in the cell (not italic; in the Total row it is bold, like a figure there). Write down the row; it is a note and not a failure.
On a **phone** (if you check there) this table is drawn as cards: read **L-21** and **L-22**, not this line. From 768 px wide it is the table described here (L-23).
**Fail (QA grades):** a bare dash in any cell of the table; a figure in the BG cell of an assembly row of an estimate you made today; "Not available" on every assembly row (that would be the wrong reading of the rule).

**L-17. The cost details page (SCR-07; rulings 15.3 and 15.9).** From the tree, press **View cost details** on a Part. **Expect:**
- every stage line that has a value shows it as before (two decimals, with its unit);
- **no stage line, worked line, box figure or stage total shows a bare dash.** A line with no figure would say **"Not available"** (no unit after it) as its value and at the end of its worked line;
- at the foot of the page, the small print under the stages ("Money and weights are shown to 2 decimals ...") **ends with: "Not available means there is no figure, for example after a division by zero or when an exchange rate has not been saved."** It must **not** say "A dash means there is no figure", and it must not say that a dash stands for a missing value in a worked line;
- **only if the hosted preview's estimate was calculated while the US dollar or the euro exchange rate was not saved** (look at the "$" and "€" figures: they say "Not available"): the lines that read that rate show "Not available" as their value, and their worked line reads like "BJ = <a number> / Not available = Not available" (the missing rate inside the line is the words, not a dash). If the rates are saved, as they normally are, you will see none of this: write "rates saved, nothing to see".
**Fail (QA grades):** a bare dash in a stage line, a worked line or the box; a unit after the words "Not available"; the old "A dash means" sentence.

**L-18. The export page (SCR-10, the preview of the Excel file; rulings 15.10 and 15.10.1).** In the bottom bar of the review page press **Download .xlsx** (a link in this state, confirmed by the ux-expert). It opens the **export page**, which shows what the file will hold; the file itself is made by the **Download .xlsx** button on that page's file card (H-7 does that part). On the export page find the table **"The rows in the file"**, with the columns Sl. No, Part, Qty (for the whole order), "In the file: BG" and "In the file: Tool Cost". **Expect:**
- **assembly rows show empty BG/Tool Cost cells on the export preview (and so does any cell the file leaves empty).** A Main Assembly or Sub-Assembly row has its count and then **two empty cells**; a Part row has its BG and its Tool Cost figures;
- if a Part has a BG but no Tool Cost (or the other way round) the missing one is an **empty** cell, and the other keeps its figure;
- a row whose count was never typed has an **empty** count cell;
- **no bare dash anywhere in that table;** a figure of 0 reads 0.00, not empty;
- the last rows ("BG column added up ..." and "Total Tool Cost ...") still show their figures.
This is what the screen says about the file, and the file is the same as before: **the Excel file is not changed by this work**, so H-7 below is unchanged apart from the commit. If a cell on the export page says one thing and the same cell in the downloaded file says another (a figure on the page and empty in the file, or the other way round), write both and tell the orchestrator the same hour: QA grades it.
**Fail (QA grades):** a bare dash in the table; an assembly row showing a BG or Tool Cost figure that the file does not hold.

**L-19. The page is no wider than 1600 px, and does not scroll sideways (SCR-06, SCR-07, SCR-10; #1178, decision 3 of DL-910 to DL-917).** With a mouse, set the window to **1920 x 1080** (the browser's responsive mode). Open the review page of the Prepared estimate, then its cost details (press View cost details on a Part), then the export page (press Download .xlsx in the bar). **Expect on each of the three pages:** the content is **no wider than 1600 px** and sits in the middle with space on both sides, and **the page does not scroll sideways**. At **1366 px** the content is simply the window minus the navigation (about 1118 px). On the review page CI also reads the columns and the action bar at 1536 px and each total tile at least 400 px wide at 1920. The ux-expert measured the same on this build at 1366, 1920, 768, 360 and 320: no page scrolled sideways at any of them. **Fail (QA grades):** content wider than 1600 px at 1920, or a sideways scroll of the page at any width.

**L-20. The Tool Cost and Total tiles never show a lone dash (SCR-06; #1178, ruling 11.3).** On the review page the two tiles are "Total Unit Production Price" and "Tool Cost". **Expect, in each state:**
- the **second, Draft estimate** (never calculated): **both tiles say "Not calculated"**;
- the **Prepared, calculated estimate**: both show a figure with the rupee sign;
- the Prepared estimate after you **change one input** (as in E1 step 1): **both tiles say "Cleared"**, the Tool Cost tile also says "Cleared with the total.", and the page's sentence tells you to Recalculate.
No tile shows a lone dash in any of the three states. **Fail (QA grades):** a lone dash, or an empty tile, in any state.

**L-21. "How the total is built" as cards on a phone, 360 px wide (SCR-06; #1182, ruling 16).** Test Lead, the **Prepared, calculated** estimate. On a phone, or in the browser's responsive mode at **360 x 800**, open the review page and press **Show** on "How the total is built". Scroll down the panel. **Expect:**
- **each row is a card**, with a thin line between cards. **Line 1:** the Sl. No (for example 1.2) and, to its right, the part's name, as "Part: name" or "Sub-part: name" (or just the kind in grey italics when it has no name). **Line 2:** at the **left**, the small label **QTY per Assy** with the count under it; at the **right**, the small label **BG** with the figure under it, to two decimals;
- **no part name is broken in the middle of a word.** A long name goes on to a second line at the spaces between words, and a word such as "Polycarbonate" stays whole (the edge cases at the end of this line say what may still break);
- **the BG figure is on the screen** (the right-hand edge of the card), the figures of all the cards line up **under each other on the right**, **nothing slides sideways inside the panel, and the page does not scroll sideways**;
- **a card with a count and a BG is about 90 px tall** (about 110 px when the name takes two lines). A card is not as tall as the old row (135 to 179 px);
- **an assembly whose count was never typed is a one-line card** (about 47 px): its name and nothing else. No "QTY per Assy" label, no "BG" label, no empty gap under it. (If every assembly in your estimate has a count, write "no count-less assembly to look at"; do not change the estimate to make one.) An assembly that **has** a count shows its label and count and **no** BG label;
- a Part with a count but no BG figure would say plain **"Not available"** (not italic, one line) under the **BG** label. **The hosted preview cannot normally draw this** (it needs a figure that cannot be worked out), so write "not drawn" unless you see it; if you see it, it must be under the label and not a dash;
- the **last card is the total row**: at the left **"Total (the sum of the BG column)"** (it may take two lines), at the right the total figure in bold, with **no "BG" label** in it;
- the column heading row ("Sl. No / Part / QTY per Assy / BG") is **not drawn** on a phone: that is by design (a screen reader still reads it as a table);
- **no bare dash** anywhere in the panel.
**Edge cases you may see, which are not new reports:** **F1** (one single word longer than a whole line, about 26 characters at 320 px, is still broken in the middle) and **F2** (a name may break after a real hyphen). **The warned row's "Quantity 0" mark inside a card was not measured on the running build** (the ux-expert says so in `n5-recheck-2026-12-21.md`, section 5; CI checks it in the markup only). If one of your rows has the "Quantity 0" mark and you see it, write what you saw (the name and the mark on one line at 360 px, or two lines at 320 px, is how the mock-up draws it); otherwise write "not drawn".
**Fail (QA grades):** a part name broken in the middle of an ordinary word; the BG figure out of view, cut off, or only reachable by sliding the panel sideways; the page scrolling sideways; a bare dash; a label drawn over an empty cell; an assembly with no count drawn as a tall card with a gap.

**L-22. The same cards at 320 px wide (SCR-06; #1182, ruling 16).** In the browser's responsive mode set **320 x 640** (the narrowest phone). On the same panel **expect everything in L-21**, with these differences: the cards are the same height (a card with a count and a BG is still about 90 px, a one-line name); the BG figures end at the right-hand edge of the cards, as at 360 px; the total's label "Total (the sum of the BG column)" takes about two lines; a name of two or three words goes on to a second line sooner (a card of two lines is about 110 px). **No word is broken in the middle, nothing slides sideways, the page does not scroll sideways.** F1 and F2 are the only edge cases (F1 is more likely to show here than at 360 px, because a line is narrower). **Fail (QA grades):** as L-21.

**L-23. From 768 px wide the table is as it was (SCR-06; #1182, ruling 16, A7).** With a mouse, set the window to **768 px wide**, then **1366** and **1920**. Open the same panel. **Expect:** the **table** with its heading row (Sl. No, Part, QTY per Assy, BG), one row to a line (about 47 px high), the count and the BG in their own columns, and the total row at the foot reading "Total (the sum of the BG column)" in bold. **Nothing looks different from before #1182** at these widths. Then make the window **767 px wide**: it turns into the cards of L-21; at **768 px** it is the table again. The page does not scroll sideways at any of these widths; if the table is wider than the panel it slides **inside** its own box, as it did before. **Fail (QA grades):** cards at 768 px or wider, a table at 767 px or narrower, or a changed look of the table at 1366 or 1920.

**L-24. The Admin's formula preview says "Not available", not a dash (SCR-18; #1182, ruling 17.1).** Test **Admin**. Open the **Fields** list, press **Edit formula** on a field that has a formula, and on the editor page find the box **Preview** with "Try it on a sample row". It needs an estimate that has been calculated; if the box says there is none, write "no calculated estimate, not drawn". **Expect, with a sample row chosen:** the operands (the fields the formula reads) are listed with their values, and the **Result**, as figures. **Where the formula gives no figure on that row, the operand or the result says plain "Not available"** (the same letters as elsewhere; not italic; not a dash). That happens when the formula divides by zero, reads a field that has no stored figure on that row, or reads a rate that the calculation never read (for example an exchange rate that was never saved). A real zero is a figure: it reads 0 or 0.00, not "Not available". **To see the words, you may type a formula in the box (for example one that divides by a field that is zero on that row) and look; do not press Save and leave the page when you are done.** On a hosted preview whose rates are saved and whose rows all have figures you may see none; then write "every figure present, not drawn". **Fail (QA grades):** a dash where a figure is missing in the preview; "Not available" next to a real figure; the Result missing.

**L-25. "Shows in the cost details as" shows nothing when there is no formula (SCR-18; #1182, ruling 17.6).** On the same editor page, find the line **"Shows in the cost details as"**. With the saved formula in the box it shows the formula, in a small code font. **Expect:** if you **empty the formula box** (select all, delete; do not press Save), the line keeps its label and **nothing is shown after it**: no dash, no words. (A screen reader still says "No formula".) Leave the page without saving. **Fail (QA grades):** a dash, or any other mark, after the label when the box is empty.

**L-26. The fields list shows an empty formula cell for an input (SCR-17; #1182, ruling 17.10).** Test **Admin** (the Test Lead sees the same list, view only). Open the **Fields** list and look at the **Formula** column (a table from 768 px wide; on a phone the same cells are lines in each card). **Expect:** the rows that are **inputs** (the fields a person types: they have no formula by design) have an **empty** formula cell, with **no dash**; a row with a formula shows the formula; a row with a lookup says where the value comes from; and the **two** calculated fields with neither a formula nor a lookup say the words **"No formula"** in grey (that is meant: it is a statement, not an empty cell). Check it at **1366 px and at 360 px**. **Fail (QA grades):** a dash in any formula cell; an input row with words in it; a row with a formula that shows nothing.

## 4. H-6: dates read dd/mm/yyyy (AQP-519, FR-120), and the list-page looks

At 1366 px. Look at every date and deadline on these screens. A date has **two-digit day, two-digit month, four-digit year**, for example **09/12/2026**.

| Page | Sign in as | What to look at |
|------|-----------|-----------------|
| Task queue | Test Lead | the deadline column |
| My tasks | Test Engineer | the deadline column |
| An estimate's header, and the "Calculated ..." line under the tiles | Test Lead | any date in the header block, and the date in the "Calculated ..." line |
| Audit | Test Admin (or Test Lead if the menu shows it) | the date of each entry |
| Settings, "Last backup" | Test Admin | the date. The worker does not run on the hosted preview, so the line may show no date. If so write "no date shown"; it is not a failure |

**H-6 passes** when every date you can see is in that form. **H-6 fails** if any date is month-first (12/09/2026 for 9 December), has a month name, a two-digit year, or a different separator. Write the page and the date text you saw. E-mail is not part of this check.

### LOOK lines for H-6 (new; DEF-218, DEF-220, DEF-217). Same session.

**L-12. The folder block on the Task queue (DEF-218).** Test Lead, Task queue, a row with a folder path (the invented `\\e2e-server\e2e-share\...` kind of path), at 1366 and at 1024 (mouse), and 360 (if you wish). **Expect:** the folder path is **plain text in a fixed-width (monospace) type**, with two controls **under** it: **"Open folder"** (only for a network path that starts with two backslashes) and **"Copy path"**. A drive path such as `D:\...` shows **no "Open folder"**, only the text and "Copy path". A long path wraps inside its cell and does not widen the table. With a finger the two controls are **44 px** high, with a mouse **about 32 px**. Press **Copy path**: the control says it has copied (a short message), and nothing in the table moves. Known: the type size and the "Open folder" weight differ a little from the mock-up (KL-7).

**L-13. The Account profile (DEF-220).** Any signed-in user, Account, at 1366 and 1024: **expect** the labels (Name, E-mail, Role and the rest) in **one column as wide as the longest label** (the labels are not a wide empty column), each value starting about **16 px after** the label column, all values in one straight line, and nothing past the card. At **360 px** the profile **stacks** (label above value): that is **KL-6 (DEF-222)**.

**L-14. System pages and dialogs (DEF-217).** As the Test Engineer, open an address the Engineer may not use (for example the Users page) to see the "No access" page: **expect** a **card that is centred and no wider than about 728 px** (about **696 px** wide with a mouse at 1366), with space round it, not full width. Open any other dialog (for example "Delete" on a row in the Engineer's tree, or "Send back" for the Lead): **expect** the same **centred card, at most 560 px wide**, with margins on a phone. In a Masters list (Materials, Customers) a long list **scrolls inside a box of limited height** (about 240 px) instead of stretching the page, and an action icon button is **square and about 36 px** with a mouse.

**L-15. Stage summary and formula box.** On a Lead's cost-details view (SCR-07), each stage's summary line is **at least about 52 px high** and readable; in Masters, the formula text box is **at least about 120 px high**. (These are measured by no test; if they look wrong, say so.)

## 5. H-7: the Excel download opens in desktop Excel with no repair prompt (AQP-518, AQP-529, NFR-027)

On the hosted preview **deployed from N-5**, a **new download made now** (never an old file). Use **desktop Excel**, not a phone app or the browser version. The export is not expected to have changed since `4ccfe42c` (QA reads the diff at the record, section 7), so a pass here is the same pass as before **plus one thing that did change: the Download button is now in the sticky bar**. (Since version 1.1: the export page that the bar's button opens now shows empty cells where the file's own cells are empty, see L-18; **the Excel file's contents are the same**, because no file-writing code changed.)

1. As the Test Lead open the calculated estimate from section 0 (it has the small invented picture). **Find the Download button in the bottom bar** (second from the left, after Ignore RFQ) and press it (the button reads "Download .xlsx"). It opens the **export page** (the preview, L-18); press **Download .xlsx** on that page's file card to make the file. (**Confirmed by the ux-expert on the running build, 20 Dec 2026**: in a calculated state the bar's button is a link to the export page, the card's button makes the file; on a Draft or Cleared estimate the bar's button is turned off. `docs/03-ux/rulings/n4-recheck-2026-12-20.md`, section 8.) **Expect** the download starts as before and the bar does not cover or hide the button. Open the downloaded file in desktop Excel.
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
4. **Download button states (new, LOOK).** On a Draft or Cleared estimate (changed since the last Calculate) the Download button is **turned off** and **shows no sentence beside it**; the page still says why in its notice under the tiles. **Expect** it cannot be pressed. After Recalculate it works again.

**H-7 passes** when (a) to (h) all hold. **Any prompt, or any changed value, format or formula, is a Sev-2.** Tell the orchestrator the same hour. (A download from the hosted preview counts, on terms (DL-794 (1)): the deployed commit is written down and is `543cb520` itself, or a later `master` commit that differs from it only under `docs/**` (DL-836), so `git diff <that commit>..<frozen head>` is empty or docs-only and touches none of `src/server/`, `src/lib/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`; the download is new, made at the check from the invented estimate; you run it, because it needs desktop Excel. If the download fails for an environment reason on the preview (an error page, a 503), that is not a product verdict: tell the orchestrator, and master places H-7 with the rehearsal.)

## 6. Record table

Fill this in and send it back (or send the failing step as in section 1). Use "pass", "fail", "known limit seen (A1, B2, C1, C2, E1 and so on)" or "not done" per row.

**Filled in by QA on 22 Dec 2026 from the coordinator's relay of the delivery lead's tester guide (a separate document, revision 283); nothing was run by QA.** Every result below is the tester's own "Pass" or "Not done". The guide's "What I saw" column was **empty on every row**, so no row carries a note, a measurement, a "known limit seen" or a "not drawn". The relay is the coordinator's rendering (DL-007); master did not see the guide. **Answers and a correction of 22 Dec (the delivery lead, once-only question, relayed by the coordinator):** (1) **H-2 step 5 (finger) was NOT DONE**, because there was no touch-screen device; the earlier "Pass" was a mistake, and the guide's row now reads "Not done". (2) The phone is an **iPhone 17 Pro Max, iOS 27.0.1, Safari 27.0.1**. (3) 1A and 1B were done with **Safari's Back arrow, not a swipe**. (4) The message **"Enter 0 or more, with up to 2 decimals."** appeared after typing 1.234. The per-check reading is `docs/07-qa/hand-checks-N5-543cb520-results.md`.

| Field | Value |
|-------|-------|
| Date and time | The guide was filled in on **22 Dec 2026, at about 05:00 (ET)**, as relayed. The time of each step was not given |
| Commit the deployment shows (must be `543cb520`, full SHA below, or a docs-only successor) | **`543cb520`** |
| Full commit SHA the deployment shows, copied in full (target: `543cb5209a25ce718ec5084fb7ce2b02a56b6368`) | **`543cb5209a25ce718ec5084fb7ce2b02a56b6368`**, typed in full; it equals the target (QA compared the 40 characters). DL-836 (3) is met **on the tester's written word**; QA did not read the hosting dashboard. Written once for the whole session, not at each check |
| PC or laptop used for H-2, H-6 and H-7: model, OS version, browser and its version | PC: **Windows 11 Pro, Chrome 159.0.8154.113** (model not stated) |
| Desktop Excel version used for H-7 | **Excel desktop, version 2611** |
| Who ran it | The delivery lead's tester (name not recorded here) |
| Phone | **iPhone 17 Pro Max, iOS 27.0.1, Safari 27.0.1** (the iOS version was not in the guide; the delivery lead gave it on 22 Dec) |
| iPad | **None used** ("No iPad"). **No touch-screen device of any kind was used** (22 Dec answer), so H-2 step 5 is not done either |

### Report received 21 Dec 2026 (recorded by QA from the coordinator's relay; nothing run; kept as history, superseded for H-1 by the 22 Dec report below)
| Item | Value |
|------|-------|
| Device | **iPhone**, Safari, the **drawer** form of the parts tree. Model, iOS version and Safari version: **not stated** |
| Date and time | 21 Dec 2026; time not stated |
| Deployed commit | **`543cb520`**, confirmed by the delivery lead (**short SHA only**; the full SHA was not typed). The DL-836 deploy term is **met on the delivery lead's word**; QA did not read the hosting dashboard |
| What was done and seen | In the old E1 step 3 and E2 step 1, words typed and not saved, then Back or another row: **no dialog**; on going back into the row **the words were kept**. The way of going back (swipe or arrow) was **not given** |
| Grade (DL-937 (A)) | **No product defect.** A step-sheet error (Sev-4, documentation; no DEF number) |
| **E1 and E2 part A** | **HELD**: nothing typed was lost, and the page could be left (the delivery lead's words, relayed) |
| Dialog term (old E1 steps 4 to 7, E2 steps 2 to 5) | Owed on the iPhone: steps 2 to 11 of section 2. **Reported on 22 Dec, below** |
| H-1 | Not recorded PASS on 21 Dec. **22 Dec: see below** |

### Report received 22 Dec 2026 (recorded by QA from the coordinator's relay; nothing run)

**Guide row to sheet line.** The guide's rows are the tester's own numbering; the mapping to this sheet is QA's reading and is listed in full in `docs/07-qa/hand-checks-N5-543cb520-results.md` section 2. Every row the guide has was recorded **Pass**, except 1C.3 and 1C.4, recorded "No iPad", and **2A step 5 (finger), corrected by the delivery lead on 22 Dec to "Not done"**.

### H-1 (device columns: A is required, B is an optional extra). Steps 1 to 11 of section 2 (version 1.4)

| Item | Device A (model, OS, Safari version): **iPhone 17 Pro Max, iOS 27.0.1, Safari 27.0.1** | Device B, optional (model, OS, Safari version): |
|------|------|------|
| How you went back at each Back (edge swipe or Safari's Back arrow) | **Safari's Back arrow at every Back of 1A and 1B** (the delivery lead, 22 Dec); no edge swipe. The edge swipe was not tried | not used |
| Step 1 (part A: words, tap outside, Back; no dialog; words there) | **Pass** (guide 1A step 1) | |
| Step 2 | **Pass** (1A step 2). The message **"Enter 0 or more, with up to 2 decimals." appeared** after typing 1.234 (the delivery lead, 22 Dec) | |
| Step 3 | **Pass** (1A step 3): the leave dialog appeared | |
| Step 4 | **Pass** (1A step 4) | |
| Step 5 | **Pass** (1A step 5): the dialog stayed open with its "not saved" line | |
| Step 6 | **Pass** (1A step 6) | |
| Step 7 | **Pass** (1B step 1). The same message appeared (22 Dec answer: "after typing 1.234"; the answer does not name the step) | |
| Step 8 | **Pass** (1B step 2): the dialog at once, drawer open behind it | |
| Step 9 | **Pass** (1B step 3) | |
| Step 10 | **Pass** (1B step 4): row 1 opened, drawer closed, QTY per Assy back to its earlier value | |
| Step 11 | **Pass** (1B step 5) | |
| Title versus address at each Back or Forward | **Pass** at every Back and Forward ("matched"); the timing words ("at once", "within 5 s") were not written down | |
| L-H1-1 leave dialog shape | **Pass** (1C.1), seen on the iPhone only (the iPad half, about 560 px at most, was not seen) | |
| L-H1-2 phone drawer, levels 3 and 4 (iPhone) | **Pass** (1C.2) | |
| L-H1-3 iPad landscape, tree at least 300 px | **Not done: "No iPad"** (1C.3) | |
| L-H1-4 iPad Lead's rows, figures inside | **Not done: "No iPad"** (1C.4) | |
| Note | No note. iPad lines not done (the sheet's own words: they do not decide H-1) | |

### H-2, H-6, H-7 (PC)

"PC" below means Windows 11 Pro, Chrome 159.0.8154.113 (Excel 2611 for H-7). The guide gives the devices once, not row by row; where a row could have been done on the phone as well, the cell says so.

| Check and step | PC or device (model, OS, browser version) | Pass / fail / known limit seen / not done | Note |
|----------------|-------------------------------------------|-------------------------------------------|------|
| H-2 step 1 (pointer outside) | PC | **Pass** (guide 2A.1) | |
| H-2 step 2 (one row) | PC | **Pass** (2A.2) | |
| H-2 step 3 (five rows, no row moves) | PC | **Pass** (2A.3) | |
| H-2 step 4 (keyboard) | PC | **Pass** (2A.4) | |
| H-2 step 5 (touch) | **None.** The sheet says an iPad or a tablet; there was no iPad and no touch-screen device | **Not done.** The guide first showed Pass (2A.5, "finger"); the delivery lead corrected it on 22 Dec: the Pass was a mistake, and the guide's row now reads "Not done" | The sheet's own allowance: "if no tablet is at hand, write 'step 5 not done'". A9 (4) is not shown on any device |
| L-1 Draft, nothing calculated | PC | **Pass** (2B.1) | |
| L-2 Prepared, figures and link | PC | **Pass** (2B.2) | |
| L-3 card top and scroll end | PC | **Pass** (2B.3) | |
| L-4 action bar | PC | **Pass** (2B.4) | L-4a (failed Recalculate) not in the guide; the sheet makes it a CI check unless QA gives a way, and QA gave none |
| L-5 figures inside rows; 248 and 256 | PC | **Pass** (2B.5) | |
| L-6 level 4 name column | PC | **Pass** (2B.6) | |
| L-7 Engineer's levels 1 to 4 (248, 256, 292, 320) | PC | **Pass** (2C, row for L-7) | |
| L-8 flagged rows, levels 3 and 4 | PC | **Pass** (2C, row for L-8) | |
| L-9 flagged level 5 at 256 and above | PC | **Pass** (2C, row for L-9) | The guide has one L-9 row; QA reads it as both L-9 rows of this table |
| L-9 flagged level 5 at 248 (and 252, 255 if set) | PC | **Pass** (same guide row) | No "known limit seen" (B2, A1, A2) was written, so it is not known whether the known limit was seen |
| L-10 level 6 and deeper (if added) | | **Not reported** (not in the guide) | Optional, "not part of the pass" |
| L-11 Lead's tree unchanged by Part C | PC | **Pass** (2C, row for L-11) | |
| Part D touch floor 300 / 768 mouse | | **Not reported** (not in the guide) | Sheet: "only if you have the device; no new pass terms". The 300 px floor needs a finger at 1024 px or wider (iPad); the 768 mouse look can be done on the PC |
| H-6 Task queue | PC | **Pass** (3A, the five date rows) | |
| H-6 My tasks | PC | **Pass** (3A, the five date rows) | |
| H-6 estimate header and "Calculated ..." line | PC | **Pass** (3A, the five date rows) | |
| H-6 Audit | PC | **Pass** (3A, the five date rows) | |
| H-6 Settings, Last backup | PC | **Pass** (3A, the five date rows) | It is not written whether a date was shown or "no date shown" (both are a pass) |
| L-12 folder block | PC | **Pass** (3B.1) | |
| L-13 Account profile | PC | **Pass** (3B.2) | |
| L-14 403 card and dialogs | PC | **Pass** (3B.3) | |
| L-15 stage summary, formula box | PC | **Pass** (3B.4) | |
| L-16 "How the total is built": assembly rows empty BG, no dash | PC | **Pass** (2D.1) | |
| L-17 cost details: no dash, "Not available" sentence at the foot | PC | **Pass** (2D.2) | |
| L-18 export page: assembly rows empty BG and Tool Cost, no dash | PC | **Pass** (2D.3) | |
| L-19 page no wider than 1600 px at 1920; no sideways scroll | PC | **Pass** (2D.5) | |
| L-20 Tool Cost and Total tiles: Not calculated, figure, Cleared | PC | **Pass** (2D.4) | |
| L-21 phone cards at 360 px: names whole, BG on screen, no sideways scroll, one-line assembly card, total row | Not stated (the PC's responsive mode or the iPhone; both are allowed by the sheet) | **Pass** (2E.1) | "Quantity 0" mark and "not drawn" cases not noted |
| L-22 phone cards at 320 px: the same | Not stated (as L-21) | **Pass** (2E.2) | |
| L-23 table unchanged from 768 px; cards at 767 px | PC (responsive mode) | **Pass** (2E.3) | |
| L-24 Admin formula preview: "Not available" where no figure (or "not drawn") | PC | **Pass** (2F.2) | The guide's order is L-26, L-24, L-25 |
| L-25 "Shows in the cost details as": nothing after the label with no formula | PC | **Pass** (2F.3) | |
| L-26 fields list: input formula cell empty, no dash, two "No formula" in words | PC | **Pass** (2F.1) | |
| H-7 step 1 (Download in the bar) | PC, Excel 2611 | **Pass** (4, step 1) | The guide's step 1 holds the points (a) to (h), which are this sheet's step 2. Sheet step 3 (close without saving) has no row in the guide or in this table |
| H-7 (a) no repair prompt | PC, Excel 2611 | **Pass** | |
| H-7 (b) two tabs, styled | PC, Excel 2611 | **Pass** | |
| H-7 (c) labels readable | PC, Excel 2611 | **Pass** | |
| H-7 (d) row 1 frozen | PC, Excel 2611 | **Pass** | |
| H-7 (e) picture and cell height | PC, Excel 2611 | **Pass** | |
| H-7 (f) formulas in the bar | PC, Excel 2611 | **Pass** | |
| H-7 (g) numbers, dates, formats, columns | PC, Excel 2611 | **Pass** | |
| H-7 (h) Total Tool Cost matches | PC, Excel 2611 | **Pass** | |
| H-7 step 4 (Download turned off when out of date) | PC | **Pass** (4, step 4) | |

## 7. What QA does with the result

QA records each check against its defect (DEF-152, DEF-131, DEF-216 to DEF-220, DEF-223 to DEF-228) and the G8 line (G8-C-DEF152-IOS, G8-C-FR064), and checks that no screen-relevant path changed between the commit you wrote and the frozen head (DL-713 (1)(b), (c)); if you deploy `543cb520` itself the commits are the same and the check is empty. QA has read the three geometry tests of DL-793 on N-5's push CI (section 1) and the Windows package run of N-5 (run 50742183291, success, Pester 639 passed; KG-12 unchanged). A "known limit seen" is recorded against its defect and is not a new defect. If **L-9 at 252 or 255** shows something other than B2, QA opens a note on DEF-229 (the build's test asserts 248 only). If you report a look that is not in section 1, QA files it as a new defect and master grades it. You do not need to do QA's checks.
