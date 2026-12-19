# G8 hand checks on N-double-prime: H-1, H-2, H-6, H-7 (step sheet for the delivery lead)

**READY FOR THE DELIVERY LEAD (version 1.0, 19 Dec 2026).** Run it on the hosted preview deployed from `9b230d3be87dae21fc12720f1d6b38171e57a89a` (section 0a). QA knows of nothing that holds it: the ux-expert's four corrections are in (section 0b), master accepted QA's delta (DL-903), and the package values were read again with gh on 19 Dec. The "expected" values come from the rulings' arithmetic, CI assertions and the ux-expert's measurement of this build on 19 Dec; **QA ran no browser, build or test to write this sheet**. Where a step still says "N-prime" in an old heading or a quoted ruling, read "N-double-prime".

| Field | Value |
|-------|-------|
| Version | **1.0, ready for the delivery lead (19/12/2026).** 0.2 DRAFT was 19/12/2026 (renamed `-n2`), 0.1 DRAFT 18/12/2026. Replaces `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-2026-12-15.md` for the checks made on N-double-prime |
| Owner | qa-engineer |
| N-double-prime | The head of `master` after #1156, #1158 and #1157 (DEF-231, DEF-232, DEF-234, F-1, F-2): **`9b230d3be87dae21fc12720f1d6b38171e57a89a`** (N-prime was `cc89d87b`) |
| Where it runs | **The hosted preview, deployed from `9b230d3be87dae21fc12720f1d6b38171e57a89a`** (N-double-prime), or from a later `master` commit whose diff from it lists only paths under `docs/**` (DL-836). Results count only on such a deployment. **Write down the commit the deployment actually shows**, at each check (section 0, step 1). A check done on any other commit does not count |
| Data | Invented only: Test Lead, Test Engineer, Test Admin, "Test Customer 1", `@example.test`. No real customer, rate or price. Delete nothing you did not create |
| Rulings | DL-713, DL-714, DL-793 and DL-794 (the hand checks and their terms); DL-814 to DL-833 (the tree and bar looks, the touch floor, the 248 px mouse minimum, the known limits); the rulings in `docs/03-ux/rulings/` (above all `scr06-tree-look-2026-12-16.md`, Amendments 1 to 5, A5.26 and A5.27) |
| Known limits | Section 1 holds the **complete list in plain words**: A1 to A10, B1 to B4 (DL-890 (4)), C1 (PRF-N2-08) and C2 (DEF-237), both waived or accepted on 19 Dec, and the older KL-5 to KL-7. **Do not report any of them as new** when you see them as described |
| Source of the steps | H-1: `docs/07-qa/device-steps-DEF-152-E1-E2.md` (E1 and E2, as written), with new look lines. H-2: Appendix A9 of `docs/07-qa/g8-regression-summary.md` (ED-32), with new look lines. H-6: `docs/07-qa/final-review-g8.md` section 5, with new look lines. H-7: Appendix A5 of the summary, unchanged apart from the commit term |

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

**Why the deployed commit matters (DL-836, DL-794 (1)).** The H-7 condition needs `git diff <deployed commit>..<frozen head>` to touch none of `src/server/`, `src/lib/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`. Deploying `9b230d3b` itself makes the diff empty, so the term holds with no ruling needed. A later `master` commit is acceptable only if `git diff --name-only 9b230d3b <that commit>` lists paths under `docs/**` alone; **the orchestrator checks that, not you**: tell it the commit you see. A deployment from any older commit (for example `4ccfe42c` or N-prime `cc89d87b`) does not count. If the preview cannot be deployed from `9b230d3b`, tell the orchestrator and **do not run the checks**: nothing counts and there is no fall-back to an older deployment (DL-836 (4)). Deploying is your action; it is not a release or a go-live.

## 0. Before you start (about 3 minutes)

1. Open the hosting project, open the latest deployment of the preview, and read the **commit** it was built from. Write it in the record table (section 6). It **must be `9b230d3be87dae21fc12720f1d6b38171e57a89a`**, or a later commit that you tell the orchestrator and it confirms differs only under `docs/**`. If it is anything else, **stop and tell the orchestrator**. Do not send the site address.
2. Make the **Lead's estimate** (used by H-1, H-2 and H-7): as the Test Lead, one invented **Prepared** estimate with **at least 6 rows**: row 1 with sub-rows 1.1, 1.2, 1.3 and a row 2 with sub-rows 2.1, 2.2; calculated; one small invented picture on one part. Keep a **second, Draft** estimate (a Main Assembly and one Part, nothing typed, nothing calculated) for H-2 look step L-1.
3. Make the **Engineer's deep tree** (used by H-2 part C): as the Test Engineer, a Draft estimate with a Main Assembly (level 1), a Sub-Assembly at each of levels 2, 3 and 4, and under the level-4 Sub-Assembly one **Part at level 5** with the name "Invented text". Also two Parts at level 3 and two at level 4. Give one level-4 Part and the level-5 Part a name "Invented text for a deep row" and "Invented text". **To flag a Part with the red triangle**, press Calculate while one input of that Part is missing, so Calculate is refused and names the Part. (A Part with a status icon and a triangle is called "flagged" below.)
4. Write the model, OS version and **browser version** of every device (Settings, General, About on an iPhone or iPad; the browser's "About" page on the PC).
5. **How to set the tree width on the PC (mouse, 1024 px or wider).** Drag the thin handle on the tree's right edge, or click the handle and press the **left or right arrow key** (each press is a small step), or press **Home** on the handle (this goes to the minimum: **248 px** with a mouse, **300 px** with a finger). The **Tree width** button offers **Narrow (256 px)**, **Standard (320 px)** and **Wide**. The handle's own spoken value reads "Parts tree NNN pixels wide": if you have the browser's developer tools open you can read the number from it; otherwise use the preset and Home and do not guess a width. **Known limit C1:** on a large estimate (about 100 rows or more) dragging the handle is slow, so prefer the presets and the arrow keys; your estimates here are small, so either works, and the final width is right either way.
6. **How to set the window width on the PC.** The browser's responsive mode (developer tools, device toolbar) set to the width in the step. Use **mouse** widths (1366 and 1024) for the mouse steps; use the real tablet or phone for touch steps. If a step says "about", a difference of a few pixels is not a failure (the tolerance of the rulings is 2 px).

**Devices for H-1 (master's DL-795).** E1 and E2 passing on **one** real device, an iPhone **or** an iPad, in Safari, meets the condition. Use **Device A** (required). **Device B** is an optional extra column. **A fail on any device that is run binds G8** (typed text lost is Sev-1). Master advises the **iPhone** if only one device is used (the tree is a drawer there). Write the device, iOS and Safari versions, the date and the deployed commit. The new look lines for the **iPad** (L-H1-3 and L-H1-4) need an iPad; if only an iPhone is at hand, write "iPad lines not done" (they do not decide H-1).

## 0a. Deploy target, build and package of record at N-double-prime (added 19 Dec 2026 by qa-engineer; every value read by QA with gh on 19 Dec and read again before this version, not copied from a message)

**Deploy target.** Deploy the hosted preview from the full commit `9b230d3be87dae21fc12720f1d6b38171e57a89a`. Under DL-836 your results count only on a preview deployed from that commit, or from a later `master` commit that differs from it only under `docs/**`; the commit is written down at the check. The package below is for the file you may install later; it is not what the four checks run on.

| Item | Value | Where QA read it |
|---|---|---|
| Commit to deploy for the hand checks | `9b230d3be87dae21fc12720f1d6b38171e57a89a` (N-double-prime; #1157's squash) | `gh run view 50437507775` headSha; CI push run 50437507785 headSha. A later `master` commit counts only if it differs from this one under `docs/**` alone (DL-836); write down the commit the deployment shows, at each check |
| Package file | `accucut-0.1.0-9b230d3-win-x64.zip`, 98.6 MB | Windows package job 155625578668, log line "Package: D:\a\...\dist\accucut-0.1.0-9b230d3-win-x64.zip (98.6 MB) SHA-256 ..." |
| **Hash 1 of 2: the one to check on the package itself** | SHA-256 `7ac341618089ba2e91de0b5c5f077518ba8f72a85d2c284742eef92a4d7ddb31` of `accucut-0.1.0-9b230d3-win-x64.zip` | the "Package:" line (line 430 of the job log); "SHA-256 ... matches." at lines 597 and 733 |
| Artifact | `accucut-windows-package`, artifact id 17288969294, 100,858,759 B | `gh api repos/sankumar76/Accucut-Quotation/actions/runs/50437507775/artifacts` |
| **Hash 2 of 2: the artifact digest, GitHub's zip wrapper only** | `sha256:b420f7d299d60dcb8cc9756149e43ec0274d377016fd4f4ab4b84decdfcaa4cb`. It covers the zip that GitHub wraps around the package when you download the artifact. **Do not compare it with the package file**: the two never match | the same artifacts API, `digest` |
| Run | https://github.com/sankumar76/Accucut-Quotation/actions/runs/50437507775 (push, `master`, attempt 1, success) | `gh run view 50437507775` |
| Artifact expires | 2027-01-02T03:39:20Z (not expired at the read) | the artifacts API, `expires_at` |

Status of the package, unchanged from DL-894: built and CI-proven (Pester 639 passed, 0 failed), **not installed on any PC and not rehearsed** (KG-12, DL-753); the install checks H-4, H-5 and H-8 are deferred with it. It is listed here so the file you may later install can be checked byte for byte; the H-1, H-2, H-6 and H-7 checks below run on the hosted preview, not on this package. **Deploying is the delivery lead's act, not QA's or an agent's (DL-902). This sheet carries no preview address and no personal data; the delivery lead has the address.** KG-12 is unchanged: the package of record has not been installed on a PC. The older N-prime package `accucut-0.1.0-cc89d87-win-x64.zip` (SHA-256 `981d5559...6ff6039`) is no longer the G8 package.

## 0b. Corrections from the ux-expert's re-check, applied 19 Dec 2026

QA does not edit the ux-expert's look lines on its own. The ux-expert's re-check (`docs/03-ux/rulings/n2-recheck-2026-12-19.md`, sections 4 and 5 and its section 15) found four places where this sheet carried the N-prime reading. **All four were applied by QA on 19 Dec 2026 from section 15, on the coordinator's instruction, with two changes that bring the text into line with DL-890 (4): DEF-233 is Sev-4 (A5), not Sev-3, and L-6 names the known limit A2, not "the one known limit ... 28 px".** Where each went:

| # | Where in this sheet | What it says now | What it must say (source) |
|---|---------------------|------------------|---------------------------|
| 1 | **L-6** (section 3, Part B) | The level-4 name column is "about 56 px at every tree width" | The A5.29.6 table: **73 px at tree 248, 125 px at 300, 54.6 px at 320** (the build follows A5.29.6; n2-recheck line 203) **Done 19 Dec 2026** (applied from section 15) |
| 2 | **L-11** (section 3, Part C) | "The name column is about 56 px at both" 248 and 320 | The same A5.29.6 readings as L-6 **Done 19 Dec 2026** (applied from section 15) |
| 3 | **The failed-Recalculate line** (a **new** line, to go in section 3 Part B directly **after L-4**, the action bar) | None: the sheet has no failed-Recalculate step | With the Recalculate request failing, the bar shows the 0.30 spec sentence (DEF-232) in a 34 px message row; the settled bar is **115 px** at 1366, 1024 and 768 (203 px at 360 and 320 when never calculated); no "Nothing was changed. Try again." (n2-recheck section 5; DEF-233's split at 1024 and 768 stays open, Sev-4 (A5), not withdrawn) **Done 19 Dec 2026** (applied from section 15) |
| 4 | **The 54 px finger link** (section 3 Part D and L-H1-3, the touch lines) | The sheet does not state the wrapped link's height with a finger | A wrapped link read with a finger at tree 300 to 330 is **54 px** (A5.29.10b), within the plus or minus 2 tolerance of the 52 px in the A5.29.7 table; recorded as O-1, **not a defect** (n2-recheck section 4) **Done 19 Dec 2026** (applied from section 15) |

**Pass terms checked in this sheet by QA on 19 Dec 2026 (no change needed):** **DEF-152, E1 and E2, on a real iPhone or iPad** are in section 2 (E1, E2 and the DEF-188 watch), with the Sev-1 rule in section 1. **DEF-131, ED-32, by hand** is in section 3 Part A, with the Sev-2 rule in section 1. Both stay the delivery lead's hand checks and both are **not yet run** for N-double-prime.

## 1. Sev rule, KNOWN LIMITS (do not report as new), and what to do if a step fails

| Check | If it fails | Why |
|-------|-------------|-----|
| **H-1** E1, E2 (DEF-152) | **Sev-1**: typed text lost, or the page cannot be left. G8 stays blocked | DL-714 (a); DEF-152 record |
| **H-1** LOOK lines | QA grades from your note (Sev-3 or Sev-4 for a look, Sev-2 only if a control cannot be used or the page scrolls sideways) | DL-810 to DL-833 |
| **H-2** steps 1 to 5 (DEF-131, ED-32) | **Sev-2** (a G8 must-pass term, G8-C-FR064) | DL-714 (a); DEF-131 record |
| **H-2** LOOK lines | QA grades from your note, as for H-1 LOOK | DL-810 to DL-833 |
| **H-6** (dates) | No grade is on file. QA grades it from your note | AQP-519, FR-120 |
| **H-6** LOOK lines | QA grades from your note | DL-810 to DL-833 |
| **H-7** (Excel) | **Sev-2**: any repair prompt, or any changed value, format or formula (NFR-027). The remedy is an immediate revert PR | DL-714 (b); Appendix A5 |

### KNOWN LIMITS at N-double-prime `9b230d3be87dae21fc12720f1d6b38171e57a89a`: what you may see and must NOT report as new

This is the **complete list**, in plain words, of what you may see that is already known, graded, and accepted or waived by you or by master. **If you see one as described, write "known limit seen" and its number in the record table (section 6). That is not a failure and not a new report.** If what you see is **worse** than the words (a word cut off, a button you cannot press, the page scrolling sideways, text lost, keyboard focus hidden), it is not the known limit: report it as a failure. Items A and B follow DL-890 (4), where the labels exist; C1 and C2 are your decisions of 19 Dec (PRF-N2-08 waived; DEF-237 accepted as option A, DL-905). Sev-3 is moderate, Sev-4 minor.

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

**Older limits that still stand** (first update):

| # | Known limit | Where | What you may see | Grade and record |
|---|-------------|-------|------------------|------------------|
| KL-5 | **DEF-221** | The "No access" (403) page of a refused address | The page's description (in the tab, not on the screen) is the refused page's own. You will not see it by looking; do not report | Sev-4, first update |
| KL-6 | **DEF-222** | **Account** (profile) at **360 px** | The label sits above the value instead of on one line. Under 768 px the profile stacks by design of the build; the mock-up has one line | Sev-4, first update |
| KL-7 | **C-09-r1 to r3, C-04** residuals | Task queue folder block and the 403 card | Small differences from the mock-up in the folder path's type size and the "Open folder" weight (r1, r2), and in the Engineer's row heights at 1024 and 1366 (r3) | Sev-4, first update, DL-816 (3) |

**Which of these you should not report as new:** all of them (A1 to A10, B1 to B4, C1, C2, KL-5 to KL-7), when what you see matches the words. Anything else is new: report it.

*QA notes from the ux-expert's N-double-prime re-check (`docs/03-ux/rulings/n2-recheck-2026-12-19.md`):* A5 (DEF-233) was measured again and **stands, not withdrawn** (section 5). B1 (DEF-224) did **not** reproduce on the ux-expert's machine at N-double-prime (0 px at every width), so you may well not see it; the limit stays listed until it is retested in CI. A9 was measured: Tab into the Engineer's calculate bar or the Lead's review bar moves the page by 234 to 454 px in the ux-expert's looks (section 9), under the 950 px line (the band in A9 is about 300 to 950 px; 234 px at 320 px wide is a little below it, same fault); a jump over about 950 px, or focus hidden, is a failure.

Not listed, because fixed: DEF-226, DEF-228, DEF-232, DEF-234.

**Not a known limit, so report it:** a **count-only level-4 row** (Lead) that scrolls the card sideways at 248 to 263 px (DEF-227 (a), fixed); a **status icon past the row** at level 4 (DEF-228, fixed); an Engineer's row at **levels 1 to 4** whose name is under 36 px or whose word breaks more than once; any sideways scroll of the **page**; anything at **256 px or wider** that B2 or B3 describes for a level-5 row (B2 stops at 256 px, B3 at 260 px).

**If a step fails:**
1. **Stop** at that step. Do not retry it more than once, and do not work around it.
2. **Note the step number** (for example "H-1 E1 step 5, iPhone" or "H-2 L-3, 1366"), the device, and what you saw in one sentence. A screenshot helps (invented data only; do not send the site address).
3. **Tell the orchestrator the same hour.** Carry on with the other checks only if they are independent (H-6 and H-7 do not depend on H-1 or H-2).

**Conditions DL-793 and DL-794, restated for N-double-prime.** Checks done on the hosted preview deployed from N-double-prime (or a docs-only successor, DL-836) count directly. QA read three geometry tests by name on **N-double-prime's push CI** (run 50437507785, a `master` push, not a PR run): `estimate-tree.spec.ts` "a leaf keeps the space", `estimate-tree-names.spec.ts` TS-9 ("moves nothing") and `estimate-review-tree-area.spec.ts` LT-5. Each passed attempt 1 at the widths it runs (desktop, tablet and mobile), read by QA on 19 Dec. If any of them fails on a later head, H-2 counts as affected and is redone on a preview at that commit or later. H-3 needs no evidence (waived, DL-714 (a)).

## 2. H-1: typed text is not lost on iPhone or iPad (DEF-152, E1 and E2)

Safari on the device, signed in as the **Test Lead**, on the invented Prepared estimate. Open the estimate's review page and open **row 1.1** in the parts tree.

**The tree differs by device.** On the **iPhone** it is a drawer: a "Parts tree" button opens it from the left over a dark scrim. On the **iPad** it is a panel on the page. Follow the line for your device.

### E1: Back after typing in a row
(Steps 1 to 7 are as in the 15 December sheet; they are repeated here in full so the sheet stands alone.)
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

**H-1 passes** when every "Expect" above held on Device A. **H-1 fails (Sev-1)** if a dialog does not appear, typed words disappear, a leave choice does not leave the page, **on the iPhone** the drawer stays open after a row with nothing unsaved, or it closes while the dialog is asking, or the "Parts tree" button is gone or cannot be tapped. The LOOK lines below do not change that rule.

### LOOK lines for H-1 (new; DEF-217, DEF-223, DEF-225, DL-819). Do them in the same session, after E2.

**L-H1-1. The leave dialog's shape (DEF-217).** At E1 step 4 or E2 step 2, look at the dialog. **Expect:** it is a **card in the middle of the screen with space round it**, not edge to edge; on the iPad it is about **560 px wide at most** (narrower than the screen), and on the iPhone it has a margin each side (about 16 px). The three buttons are readable and each can be tapped. **Fail (QA grades):** the dialog touches both screen edges on the iPad, or its buttons are cut off.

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
- the Part row has a **one sub-line only** (its count line or the dash in the figure's place, never a dash on its own line) and **no "View cost details"** link (nothing is calculated); the row is about **104 px**;
- the **two legends** under the tree and the sentences "No figures yet. They appear after Calculate." are **fully in view** without scrolling the tree card, and nothing in the card is cut at its bottom edge. (At 1024 x 768 and 1366 x 768 the card does not scroll for this two-row Draft.)

**L-2. A Prepared, calculated estimate (DEF-216).** On the Prepared estimate, **expect:** a Part whose figures are current shows its **figure on the right of the count and "View cost details" on its own line under it**; all figured rows of one kind are **the same height** (about **128 px** each with a mouse at 1024 px and wider, the toolbar's room included); a count-only assembly has no link line. A figure of **ten digits** (for example 1,68,89,808.07, if one occurs) may wrap onto a second line of the row (about 20 px taller): that is by design (Amendment 3), not a fault. Change one input (as in E1 step 1): the figures read "Cleared", **no "View cost details"** is shown, and rows do not leave stray dashes.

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

On the hosted preview **deployed from N-double-prime**, a **new download made now** (never an old file). Use **desktop Excel**, not a phone app or the browser version. The export is not expected to have changed since `4ccfe42c` (QA reads the diff at the record, section 7), so a pass here is the same pass as before **plus one thing that did change: the Download button is now in the sticky bar**.

1. As the Test Lead open the calculated estimate from section 0 (it has the small invented picture). **Find the Download button in the bottom bar** (second from the left, after Ignore RFQ) and press it (the button reads "Download .xlsx" or "Download Excel"). **Expect** the download starts as before and the bar does not cover or hide the button. Open the downloaded file in desktop Excel.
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

**H-7 passes** when (a) to (h) all hold. **Any prompt, or any changed value, format or formula, is a Sev-2.** Tell the orchestrator the same hour. (A download from the hosted preview counts, on terms (DL-794 (1)): the deployed commit is written down and is `9b230d3b` itself, or a later `master` commit that differs from it only under `docs/**` (DL-836), so `git diff <that commit>..<frozen head>` is empty or docs-only and touches none of `src/server/`, `src/lib/`, `src/app/api/`, `prisma/`, `package.json`, `package-lock.json`; the download is new, made at the check from the invented estimate; you run it, because it needs desktop Excel. If the download fails for an environment reason on the preview (an error page, a 503), that is not a product verdict: tell the orchestrator, and master places H-7 with the rehearsal.)

## 6. Record table

Fill this in and send it back (or send the failing step as in section 1). Use "pass", "fail", "known limit seen (A1, B2, C1, C2 and so on)" or "not done" per row.

| Field | Value |
|-------|-------|
| Date and time | |
| Commit the deployment shows (must be `9b230d3b`, full SHA below, or a docs-only successor) | |
| Full commit SHA the deployment shows, copied in full (target: `9b230d3be87dae21fc12720f1d6b38171e57a89a`) | |
| PC or laptop used for H-2, H-6 and H-7: model, OS version, browser and its version | |
| Desktop Excel version used for H-7 | |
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
| L-H1-1 leave dialog shape | | |
| L-H1-2 phone drawer, levels 3 and 4 (iPhone) | | |
| L-H1-3 iPad landscape, tree at least 300 px | | |
| L-H1-4 iPad Lead's rows, figures inside | | |
| Note | | |

### H-2, H-6, H-7 (PC)

| Check and step | PC or device (model, OS, browser version) | Pass / fail / known limit seen / not done | Note |
|----------------|-------------------------------------------|-------------------------------------------|------|
| H-2 step 1 (pointer outside) | | | |
| H-2 step 2 (one row) | | | |
| H-2 step 3 (five rows, no row moves) | | | |
| H-2 step 4 (keyboard) | | | |
| H-2 step 5 (touch) | | | |
| L-1 Draft, nothing calculated | | | |
| L-2 Prepared, figures and link | | | |
| L-3 card top and scroll end | | | |
| L-4 action bar | | | |
| L-5 figures inside rows; 248 and 256 | | | |
| L-6 level 4 name column | | | |
| L-7 Engineer's levels 1 to 4 (248, 256, 292, 320) | | | |
| L-8 flagged rows, levels 3 and 4 | | | |
| L-9 flagged level 5 at 256 and above | | | |
| L-9 flagged level 5 at 248 (and 252, 255 if set) | | | |
| L-10 level 6 and deeper (if added) | | | |
| L-11 Lead's tree unchanged by Part C | | | |
| Part D touch floor 300 / 768 mouse | | | |
| H-6 Task queue | | | |
| H-6 My tasks | | | |
| H-6 estimate header and "Calculated ..." line | | | |
| H-6 Audit | | | |
| H-6 Settings, Last backup | | | |
| L-12 folder block | | | |
| L-13 Account profile | | | |
| L-14 403 card and dialogs | | | |
| L-15 stage summary, formula box | | | |
| H-7 step 1 (Download in the bar) | | | |
| H-7 (a) no repair prompt | | | |
| H-7 (b) two tabs, styled | | | |
| H-7 (c) labels readable | | | |
| H-7 (d) row 1 frozen | | | |
| H-7 (e) picture and cell height | | | |
| H-7 (f) formulas in the bar | | | |
| H-7 (g) numbers, dates, formats, columns | | | |
| H-7 (h) Total Tool Cost matches | | | |
| H-7 step 4 (Download turned off when out of date) | | | |

## 7. What QA does with the result

QA records each check against its defect (DEF-152, DEF-131, DEF-216 to DEF-220, DEF-223 to DEF-228) and the G8 line (G8-C-DEF152-IOS, G8-C-FR064), and checks that no screen-relevant path changed between the commit you wrote and the frozen head (DL-713 (1)(b), (c)); if you deploy `9b230d3b` itself the commits are the same and the check is empty. QA has read the three geometry tests of DL-793 on N-double-prime's push CI (section 1) and the Windows package run of N-double-prime (run 50437507775, success, Pester 639 passed; KG-12 unchanged). A "known limit seen" is recorded against its defect and is not a new defect. If **L-9 at 252 or 255** shows something other than B2, QA opens a note on DEF-229 (the build's test asserts 248 only). If you report a look that is not in section 1, QA files it as a new defect and master grades it. You do not need to do QA's checks.
