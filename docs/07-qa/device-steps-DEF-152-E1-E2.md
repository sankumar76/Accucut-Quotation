# Device check E1 and E2 (DEF-152, G8-C-DEF152-IOS): steps for the delivery lead

Use invented data only. No real customer, rate or price. Do this once, on **an iPhone or an iPad** (Safari). One device passing E1 and E2 meets the condition (master's DL-795); a second device is extra evidence, and a fail on any device that is run binds G8. If you use only one, master advises the iPhone (the drawer steps exist only on the phone). Run it on the hosted preview at a commit that carries #938 (`97869b2e` or later); the commit and the current step sheet are in `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-2026-12-15.md`.

> **Updated 7 Dec 2026 (QA, for the re-run after #938; ux-spec 0.44, DL-605).** Steps 2 to 7 of E1 and all of E2 now describe the phone drawer: it **closes at the press** of a row, **unless the leave dialog is asking** (then it stays open); **Keep editing** keeps it open; **Leave without saving** closes it. E1 step 1 is unchanged and already passed on the iPhone.

> **When to run it: go ahead now (7 Dec 2026, master's DL-619).** No more waiting for the traced run: do the re-run now, on the deployed build (`202c3633` and `97869b2e` have the same code; confirm Railway's commit first, below). **What the trace bears on:** only E1 steps 4 to 7 and E2 step 5 (the Back and Forward steps), through the title-versus-address observation already on this sheet. The other finding of that run (the "+" menu's first item not highlighted) bears on **no step of E1 or E2**. If a fix on the Back/Forward path lands later, only the **Back and Forward rows of E1** are repeated.

**Before anything else, please confirm the deployed commit.** The old instruction to wait for `97869b2e` is superseded: follow section 0 of `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-2026-12-15.md` (expected `4ccfe42c`; any `master` commit from `e441cb92` on counts, DL-713 (1) (a)). If the deployed commit is older, stop and tell the orchestrator, and do not run the steps. (Do not send the site address.)

> **Corrected 7 Dec 2026 (QA): E1 step 1 said "the draft saved line"; that line belongs to the Engineer's page. On the Lead's review page the product shows the "Last saved" line and the figures read "Cleared". The delivery lead's report of 7 Dec ("I see the total estimate costs showing Cleared") is the expected result; see DEF-152's file. The other steps are unchanged.**

**First, tell me:** the model of each device (for example "iPhone 14", "iPad 9th generation") and its iOS version (Settings, General, About, "iOS Version"). If you do not know the model, send the iOS version only.

## Before you start
- Sign in as the **Lead**.
- Use an **invented estimate** that is in **Prepared** status, with at least one part (row 1) and a sub-row (row 1.1). Do not use a real customer's estimate.
- Open the estimate's review page. Open **row 1.1** in the parts tree.

## E1: Back after typing in a row
**The tree is different on the two devices (ux-spec 0.44, #938).** On the **iPhone** the parts tree is a **drawer**: a "Parts tree" button (it shows the row that is open) opens it from the left with a dark scrim over the page. On the **iPad** the tree is a **panel** on the page, not a drawer. Follow the line for your device.

1. In row 1.1, edit the **Description**, then tap outside the box. **You should see:** (a) under the form's title, the line **"Last saved <date>, <time> IST. Auto-save every 30 s."** with the time of your edit (there is **no "Draft saved" line and no Save draft button** on the Lead's review page; those belong to the Engineer's page); and (b) the **total cost tile and every row's figure read "Cleared"**, with a notice that the total is cleared because an input changed. **That is correct, not a failure:** any change to an input of a Prepared estimate clears every calculated figure until Recalculate is pressed. Carry on with step 2.
2. Open **row 1**. **iPhone:** tap the **"Parts tree" button**, then tap **row 1** in the drawer. **You should see:** the drawer **closes by itself at once** (no dialog, because nothing is unsaved), row 1's form is open, and the "Parts tree" button now names row 1. **iPad:** tap row 1 in the tree panel; row 1's form opens.
3. In row 1's **Description**, type a few words. Do **not** save.
4. Go **Back** (swipe from the left edge, or Safari's Back button). **You should see:** a dialog asking whether to leave, with **Keep editing**, **Leave without saving** and **Save draft and leave**.
5. Tap **Keep editing**. **You should see:** the dialog closes, the page stays on row 1, and the words you typed are **still in the box**. (On the iPhone no drawer is open here, because you did not open it.)
6. Go **Back** again and tap **Leave without saving**. **You should see:** the page before the estimate is shown (not another row of the estimate).
7. Open the estimate again, open row 1, type a few words, go **Back**, and this time tap **Save draft and leave**. **You should see:** the draft is saved and the page before the estimate is shown.

**One more thing to watch at every Back, and at every Forward, in E1 and E2 (new, DEF-188):** after the page moves, **does the form's title name the same row as the address bar** (for example the address ends `?row=1.1` and the title starts "1.1"), **and if it does not at first, does it catch up within 5 seconds?** Write down, for each Back or Forward, "title matched at once", "title matched within 5 s" or "title still showed another row after 5 s" (and which row the address said and which row the title said). You do not need to do anything else for this: just look.

## E2: tapping another row after typing
1. Open the estimate's review page again, with row 1.1 open. Type a few words in row 1.1. Do **not** save.
2. Open the tree and tap **another row's link** (for example row 1). **iPhone:** tap the **"Parts tree" button**, then row 1 in the drawer. **You should see:** the same leave dialog, straight away on the tap, and **the drawer stays open** behind the dialog (it does not close while the dialog is asking). **iPad:** tap row 1 in the panel; the same dialog appears.
3. Tap **Keep editing**. **You should see:** the dialog closes, **the iPhone drawer is still open** (close it with its own close control or the scrim), and when you look at row 1.1 the words you typed are **still there**.
4. Do step 2 again, and this time tap **Leave without saving**. **You should see:** row 1 opens, and **on the iPhone the drawer closes by itself**. The words you typed in row 1.1 are gone, as you chose.
5. In row 1, type a few words. Do not save. Go **Back**. **You should see:** the leave dialog. Tap **Keep editing**. **You should see:** the words you typed are **still shown in row 1**.
6. **Only if you notice it, no test needed:** if a row's form ever shows the line "opening ..." for more than a few seconds, tap **"Reload the page"** if it appears: it should be tappable even with the drawer just closed.
7. **Only if you have a keyboard connected (iPad):** after **Leave without saving**, press Tab once; focus should land in the page's controls, not nowhere.

## It fails if any of these happens
A dialog does not appear; typed words disappear; a leave choice does not leave the page; **on the iPhone the drawer stays open after you chose a row with nothing unsaved, or closes while the leave dialog is still asking**; or the drawer's "Parts tree" button is gone or cannot be tapped after the drawer closes.

## Send back
- For every Back or Forward in E1 and E2: **did the title match the address's row, at once, within 5 s, or not (and which rows)?**
- If everything held on the device you ran (iPhone or iPad; DL-795): **"E1 and E2 passed on the iPhone"** (or "on the iPad", or on both if you ran both), with the device model and iOS version, and the date and time you ran it.
- If anything failed: the **step number** (for example "E1 step 5, iPhone") and a **screenshot** of that moment (invented data only). Say which device it was.

## Results received (QA records them; the delivery lead sends nothing else)
| Step | Device | Result | Date | Basis |
|---|---|---|---|---|
| E1 step 1 | iPhone 17 Pro, iOS version not given, Railway preview | **PASS** | 2026-12-07 | save survived reload; the expected clear shown; **the "Last saved" line is shown under the row 1.1 form title (delivery lead, relayed): both halves device-evidenced** |
| E1 steps 2 to 7, E2 | iPhone | not reported; **now due, on Railway at `97869b2e` or later** (#938 merged 7 Dec 2026; wording updated for the phone drawer) | | the re-run after #938 is deployed is the one that counts |
| E1 and E2, all steps | iPad | not reported; **optional extra evidence** (DL-795: one device, iPhone or iPad, meets the condition; a fail on any device that is run binds G8) | | the re-run after #938 is deployed is the one that counts |
