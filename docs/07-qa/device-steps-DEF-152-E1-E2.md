# Device check E1 and E2 (DEF-152, G8-C-DEF152-IOS): steps for the delivery lead

> **REVISED 21 Dec 2026 (QA, master's DL-937; sheet version 1.4).** The delivery lead's iPhone report of 21 Dec (no dialog; words kept; deployed commit `543cb520`, short SHA, on their word) is **not a product defect**: it is a step-sheet error, because the page lets a clean leave through with no question, by design. **E1 and E2 part A is recorded as held.** H-1 is not yet PASS: the dialog steps must still be shown on the iPhone, once. **The E1 and E2 steps below are replaced by the eleven steps in the next section** (QTY per Assy, `1.234`); the older banners are kept as history, and their step numbers no longer apply. **Run it on N-5: the preview deployed from `543cb520` (or a docs-only successor); the commit rule of the sheet `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md` section 0a applies, not the older commit named in the paragraph below.** The same steps are section 2 of that sheet.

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

## The eleven steps (replace the old E1 and E2; master's DL-937 (6))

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


## Send back
- For every Back or Forward in E1 and E2: **did the title match the address's row, at once, within 5 s, or not (and which rows)?**
- **How you went back at each Back** (edge swipe or Safari's Back arrow), and the device model, iOS version and Safari version ("not stated" is accepted; QA asks once).
- If everything held (steps 1 to 11; iPhone, DL-795): **"H-1 steps 1 to 11 passed on the iPhone"**, with the date and time you ran it.
- If anything failed: the **step number** (for example "step 5, iPhone") and a **screenshot** of that moment (invented data only). Say which device it was.

## Results received (QA records them; the delivery lead sends nothing else)
| Step | Device | Result | Date | Basis |
|---|---|---|---|---|
| E1 step 1 | iPhone 17 Pro, iOS version not given, Railway preview | **PASS** | 2026-12-07 | save survived reload; the expected clear shown; **the "Last saved" line is shown under the row 1.1 form title (delivery lead, relayed): both halves device-evidenced** |
| E1 steps 2 to 7, E2 | iPhone | not reported; **now due, on Railway at `97869b2e` or later** (#938 merged 7 Dec 2026; wording updated for the phone drawer) | | the re-run after #938 is deployed is the one that counts |
| E1 and E2, all steps | iPad | not reported; **optional extra evidence** (DL-795: one device, iPhone or iPad, meets the condition; a fail on any device that is run binds G8) | | the re-run after #938 is deployed is the one that counts |
| **21 Dec 2026, part A (old E1 step 3 and E2 step 1)** | iPhone, Safari, drawer form; model, iOS and Safari versions not stated; way of going back not stated | **HELD**: words typed and not saved, then Back or another row: **no dialog** (correct when nothing is unsaved, DL-937); on going back into the row the words were kept; the page could be left. **Not recorded as H-1 PASS.** Dialog term not yet shown | 2026-12-21 (time not stated) | Preview deployed from `543cb520` (short SHA, the delivery lead's word; DL-836 met on it). QA's analysis `docs/07-qa/h1-no-dialog-analysis-2026-12-21.md`; ruling DL-937 |
| Steps 1 to 11 (revised, above) | iPhone | **not yet reported; now due** (the dialog, Keep editing, the two leave choices, and the drawer steps, with QTY per Assy `1.234`) | | needed for H-1 PASS and the line G8-C-DEF152-IOS |
