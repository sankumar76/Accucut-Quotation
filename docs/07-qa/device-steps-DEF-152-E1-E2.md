# Device check E1 and E2 (DEF-152, G8-C-DEF152-IOS): steps for the delivery lead

Use invented data only. No real customer, rate or price. Do this once on the iPhone (Safari) and once on the iPad (Safari), after the Railway update.

> **Corrected 7 Dec 2026 (QA): E1 step 1 said "the draft saved line"; that line belongs to the Engineer's page. On the Lead's review page the product shows the "Last saved" line and the figures read "Cleared". The delivery lead's report of 7 Dec ("I see the total estimate costs showing Cleared") is the expected result; see DEF-152's file. The other steps are unchanged.**

**First, tell me:** the model of each device (for example "iPhone 14", "iPad 9th generation") and its iOS version (Settings, General, About, "iOS Version"). If you do not know the model, send the iOS version only.

## Before you start
- Sign in as the **Lead**.
- Use an **invented estimate** that is in **Prepared** status, with at least one part (row 1) and a sub-row (row 1.1). Do not use a real customer's estimate.
- Open the estimate's review page. Open **row 1.1** in the parts tree.

## E1: Back after typing in a row
1. In row 1.1, edit the **Description**, then tap outside the box. **You should see:** (a) under the form's title, the line **"Last saved <date>, <time> IST. Auto-save every 30 s."** with the time of your edit (there is **no "Draft saved" line and no Save draft button** on the Lead's review page; those belong to the Engineer's page); and (b) the **total cost tile and every row's figure read "Cleared"**, with a notice that the total is cleared because an input changed. **That is correct, not a failure:** any change to an input of a Prepared estimate clears every calculated figure until Recalculate is pressed. Carry on with step 2.
2. In the parts tree, tap **row 1**. **You should see:** row 1's form opens.
3. In row 1's **Description**, type a few words. Do **not** save.
4. Go **Back** (swipe from the left edge, or Safari's Back button). **You should see:** a dialog asking whether to leave, with **Keep editing**, **Leave without saving** and **Save draft and leave**.
5. Tap **Keep editing**. **You should see:** the page stays on row 1, and the words you typed are **still in the box**.
6. Go **Back** again and tap **Leave without saving**. **You should see:** the page before the estimate is shown (not another row of the estimate).
7. Open the estimate again, open row 1, type a few words, go **Back**, and this time tap **Save draft and leave**. **You should see:** the draft is saved and the page before the estimate is shown.

## E2: tapping another row after typing
1. Open the estimate's review page again, with row 1.1 open. Type a few words in row 1.1. Do **not** save.
2. Tap **another row's link** in the parts tree (for example row 1). **You should see:** the same leave dialog, straight away on the tap.
3. Tap **Leave without saving**. **You should see:** row 1 opens.
4. In row 1, type a few words. Do **not** save. Go **Back**. **You should see:** the leave dialog.
5. Tap **Keep editing**. **You should see:** the words you typed are **still shown in row 1**.

## It fails if any of these happens
A dialog does not appear; typed words disappear; a leave choice does not leave the page.

## Send back
- If everything held on both devices: **"E1 and E2 passed on iPhone and iPad"**, with the device models and iOS versions, and the date and time you ran it.
- If anything failed: the **step number** (for example "E1 step 5, iPhone") and a **screenshot** of that moment (invented data only). Say which device it was.

## Results received (QA records them; the delivery lead sends nothing else)
| Step | Device | Result | Date | Basis |
|---|---|---|---|---|
| E1 step 1 | iPhone 17 Pro, iOS version not given, Railway preview | **PASS** | 2026-12-07 | save survived reload; the expected clear shown; **the "Last saved" line is shown under the row 1.1 form title (delivery lead, relayed): both halves device-evidenced** |
| E1 steps 2 to 7, E2 | iPhone | not reported; **optional today** (DL-605) | | the re-run after #938 is merged and deployed to Railway is the one that counts |
| E1 and E2, all steps | iPad | not reported; **optional today** (DL-605) | | the re-run after #938 is deployed is the one that counts |
