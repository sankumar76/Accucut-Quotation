# Checkpoints: acceptance steps to run with the customer (AQP-681)

**Status:** run on 2026-12-27, accepted (report: `AQP-681-acceptance-report.md`). This file stays the blank template: the results are in the report. Run it **on the release candidate**, on the hosted preview.

**Who runs them:** the DL, with the customer. You need a computer, the Admin sign-in for the hosted preview, and about an hour.

**What a checkpoint is:** a saved copy of how the portal is set up (the worksheet fields and formulas, and the master data: rates, materials and lists). You can go back to it later. It never changes an estimate.

## Before you start

- **Ask everyone else not to change rates, materials, lists or fields while you run these steps.** Going back to a checkpoint puts all the master data back, including changes made by other people since it was saved.
- Only go back to a checkpoint whose name starts with **AT**, or to the automatic one made during these steps. The one exception is step O3, which goes back to an older checkpoint and is undone in step O5. Do not stop between those two steps.
- Use only the made-up names, numbers and addresses written here.
- Type your password carefully. Five wrong passwords in a row lock every password box for 15 minutes. These steps ask you to type a wrong one three times, each time followed by the right one.
- If something is not as described, mark **Fail**, write what you saw, and take a picture of the screen. If a step says it cannot go on, stop and send the notes to the DL.

| Run details | |
|---|---|
| Date | |
| Release candidate (QA fills this in) | `e3dcd43f` |
| Date this update reached the hosted preview (QA fills this in) | 2026-12-27 |

## Part A: saving

**Step 1.** Open **Checkpoints** in the menu. Write down the number shown as **Version** under **Current configuration**: ______
You should see: a list of saved checkpoints, a box to type a name, and a note under the box that says a checkpoint also holds the master data.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 2.** Type **AT Start** and press **Save checkpoint**.
You should see: **Checkpoint "AT Start" saved.** AT Start is in the list and is marked **Current** (it matches the portal as it is now). It has no Revert button.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 3.** Set up the test data:
(a) In **Customers**, add a customer: short name **ATTEST**, customer name **AT Test Company**, phone **+99 555 0160**, email **contact@example.test**.
(b) In **Materials and lists**, add a material: Material in Drawing **AT Test Steel**, Price per kg **100**. Put **1** in any other box the form insists on.
Then go back to **Checkpoints**.
You should see: AT Start is no longer marked Current and now has a **Revert** button.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 4.** Save a checkpoint named **AT Check 1**.
You should see: it is saved and marked **Current**. The version number is the same as in step 1.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 5.** Without changing anything, type **AT Check 1 copy** and press **Save checkpoint**.
You should see: a warning, **This state already has a checkpoint.**, naming AT Check 1. Nothing is saved yet. Press **Do not save**: the list does not change.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 6.** Type **AT Check 1 copy** again, press **Save checkpoint**, then **Save anyway**.
You should see: it is saved. AT Check 1 and AT Check 1 copy are both marked **Current**, and neither has a Revert button.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 7.** Type **at check 1** (small letters) and press **Save checkpoint**.
You should see: it is refused, saying a checkpoint with this name already exists. Nothing is saved.
Result: [ ] Pass  [ ] Fail  Notes:

## Part B: going back (revert) and undo

**Step 8.** Now change things:
(a) Change the price of AT Test Steel to **150**.
(b) Add a material **AT Test Brass**, price **200**.
(c) Change the phone of AT Test Company to **+99 555 0161**.
Go back to **Checkpoints**.
You should see: AT Check 1 is no longer Current and has a **Revert** button.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 9.** If there is an **Approved** estimate, open it and write down its number and price: ______. Then go back to **Checkpoints**. (If there is none, mark "Not run" here and in step 15.)
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

**Step 10.** Press **Revert** on AT Check 1. Do not type the password yet.
You should see: after a moment, a window that says what will change before you agree to it. It says the fields and formulas do not change. A small table of counts shows **Materials: Changed 1, Added 0, Removed 1**, and 0 in the other rows. It shows no prices. It says estimates, approvals and the audit log are not touched.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 11.** Type a **wrong** password and press **Revert**.
You should see: **That password is not correct. Try again.** The window stays open and nothing has changed.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 12.** Type the right password and press **Revert**.
You should see: a green message, **Reverted to "AT Check 1"**, saying the version stays the same, with counts of what was put back and **Estimates are unchanged.** AT Check 1 is marked **Current** again. (The message does not count estimates; that is expected for now.)
Result: [ ] Pass  [ ] Fail  Notes:

**Step 13.** Check the data.
You should see: AT Test Steel costs **100** again. AT Test Brass is gone. The customer's phone is **still +99 555 0161**, because customer contact details are not part of a checkpoint.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 14.** Go back to **Checkpoints** and look at the list.
You should see: a new checkpoint marked **Automatic**, named **Before revert to 'AT Check 1'** with the date and time. The portal made it so that you can undo.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 15.** Open the Approved estimate from step 9.
You should see: the same price as before. (This only shows that going back did not touch the estimate; the test material is not used in it.)
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

**Step 16.** Undo. If the green message from step 12 is still on the screen, press **Undo this revert**. If not, press **Revert** on the automatic checkpoint. Type your password and press **Revert**.
You should see: it goes back to how things were before step 12: AT Test Steel costs **150** and AT Test Brass is there again. A second automatic checkpoint appears in the list.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 17.** On **Original configuration**, press **Revert**. It holds the fields and formulas only, with no copy of the master data. **Do not go through with it.**
You should see one of these two, and either is correct:
- a note **Configuration only: master data is not changed.** (when fields or formulas have changed since the portal was installed). Press **Keep the current state**; or
- **Nothing to revert** (when they have not). Press **Back to the list**.

(If the window says **Cannot revert to ... yet** and lists a field, that is also correct behaviour: press **Back to the list** and write it down.)
Which did you see? ______
Checkpoints saved before this update are tried in Part E.
Result: [ ] Pass  [ ] Fail  Notes:

## Part C: deleting (added to the list AQP-681 asked for)

**Step 18.** Look at the **Original configuration** row.
You should see: it says **Always kept** and has **no delete button**.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 19.** Save a checkpoint named **AT Delete Me** (press **Save anyway** at the warning). Then press its delete button (the bin).
You should see: a window with a warning that this checkpoint matches the current state. It says the checkpoint moves to **Deleted checkpoints** and can be restored there. It never says "erased" or "permanently".
Result: [ ] Pass  [ ] Fail  Notes:

**Step 20.** Type a **wrong** password and press **Delete checkpoint**. Then type the right one and press it again.
You should see: first, the password is refused and nothing changes. Then **Checkpoint "AT Delete Me" deleted.**, and it is gone from the list.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 21.** Press delete on the automatic checkpoint from step 14 (named **Before revert to 'AT Check 1'**). Read the window, type your password and delete it.
You should see: two warnings: that it matches the current state, and that it is the undo for the revert of a date and time, so that revert cannot be undone while it is deleted.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 22.** Delete **AT Check 1 copy** too.
You should see: it leaves the list, with no warning at the top of the window.
Result: [ ] Pass  [ ] Fail  Notes:

## Part D: Deleted checkpoints

**Step 23.** Press **Deleted checkpoints**.
You should see: the three you deleted, newest first. Each shows its name, **Manual** or **Automatic**, when it was saved and by whom, and when it was deleted and by whom. Original configuration is not here.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 24.** Go back to **Checkpoints**, type **at delete me** and press **Save checkpoint**.
You should see: it is refused: **A checkpoint with this name is in Deleted checkpoints.** Nothing is saved.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 25.** Open **Deleted checkpoints**, press **Restore** on AT Delete Me, type your password and press **Restore checkpoint**.
You should see: **Checkpoint "AT Delete Me" restored.** Back in the list, it has the same name, date and time as before, and is marked Current.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 26.** In **Deleted checkpoints**, press **Delete permanently** on the automatic checkpoint. Read it, then press **Keep it in Deleted checkpoints**.
You should see: the two warnings again, one of them saying that after you delete it you cannot undo that revert. After pressing Keep, it is still there.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 27.** Press **Delete permanently** on **AT Check 1 copy**. Read the window. Type a **wrong** password and try; then type the right one.
You should see: the window says it can no longer be restored in the portal, and that **backup copies made before now still hold it**. It never says "erased everywhere". The wrong password changes nothing. With the right one: **Checkpoint "AT Check 1 copy" deleted permanently.** It is in neither list.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 28.** Back in **Checkpoints**, save a checkpoint named **AT Check 1 copy** (press **Save anyway** if warned).
You should see: it is accepted, because the name is free again. The only Delete permanently buttons are in Deleted checkpoints, not in this list.
Result: [ ] Pass  [ ] Fail  Notes:

## Part E: checkpoints saved before this update

The hosted preview already holds checkpoints that were saved before this update. They hold the **fields and formulas only**, with no copy of the rates, materials or lists. These steps do not use Original configuration.

**Step O1.** In **Checkpoints**, find the ones saved before the date in "Run details". Write down their names and dates: ______
You should see: they are still there, with the same names, dates and "by" names. No row says what a checkpoint holds, and there is no "Configuration only" label. None of them is marked **Current** or **Automatic**, even if nothing has changed since it was saved. Each has a **Revert** button and a delete button (the bin). If one was marked **Current** before the update, it no longer is; that is expected. Nor does saving warn that an older one holds the same state (step 2 saved AT Start with no warning).
Result: [ ] Pass  [ ] Fail  Notes:

**Step O2.** Press **Revert** on an older checkpoint, read the window and close it **without typing the password**. Do this for up to three of them.
You should see one of these three:
- (a) the title **Revert to "name"?** and a note **Configuration only: master data is not changed.** with the words "This checkpoint holds the fields and formulas only. Only the fields and formulas go back; the rates, materials and lists stay as they are now." Under it: the fields and formulas are copied as a new version; estimates are not touched; a draft estimate uses the reverted layout from its next calculation; and the portal saves an automatic checkpoint first. There is **no table of counts**. There is a password box. Press **Keep the current state**.
- (b) **Nothing to revert**, saying the fields and formulas are the same as they are now and that there is no master data to restore. Press **Back to the list**.
- (c) **Cannot revert to "name" yet**, under the heading "A field reads a rate that the Process master no longer has", with the field's letter and name. There is no password box. Press **Back to the list** and send the notes to the DL. Do not add a rate to try to clear it: QA has an open point on the advice this window gives.

Write which you saw for each: ______
Result: [ ] Pass  [ ] Fail  Notes:

**Step O3.** Choose an older checkpoint that showed (a). (If none did, mark O3, O4 and O5 **Not run**.) First write down the price of AT Test Steel on the Materials page: ______. Then press **Revert** on the older checkpoint, type your password and press **Revert**.
You should see: a green message, **Reverted to "name". The configuration is now version** a new number. It offers **Undo this revert** and shows **no counts** and no line about estimates. A new **Automatic** checkpoint, **Before revert to 'name'**, is in the list. No checkpoint is marked **Current**, the older one included. The price of AT Test Steel has **not** changed and AT Test Brass is still there.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

**Step O4.** Press **Revert** on the same older checkpoint again.
You should see: **Nothing to revert**, saying the fields and formulas are the same as they are now and that there is no master data to restore. Press **Back to the list**.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

**Step O5.** Undo it. First change the price of AT Test Steel to **175**. Then, in **Checkpoints**, press **Revert** on the automatic checkpoint from step O3.
You should see: the automatic checkpoint **does** hold the master data, unlike the older one. The window says the fields and formulas **and the master data** go back, and its counts show **Materials: Changed 1**. So undoing also puts back master data changed after step O3. Type your password and press **Revert**. The fields and formulas are as they were before step O3 (in a new version), and AT Test Steel costs **150** again.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

**Step O6.** Delete an older checkpoint, then restore it: press its delete button, read the window, type your password and press **Delete checkpoint**. Open **Deleted checkpoints**, press **Restore** on it, type your password and press **Restore checkpoint**.
You should see: the delete window has **no warning** at the top. In Deleted checkpoints the row says **Manual**, with who saved it and who deleted it. After the restore it is back in the list with the same name, date and time, it is not marked **Current**, and it has **Revert** and the bin again.
Result: [ ] Pass  [ ] Fail  Notes:

**Step O7 (optional).** Only for an older checkpoint you are happy to lose for good. Delete it, open **Deleted checkpoints** and press **Delete permanently**.
You should see: the same window as in step 27. One of its lines speaks of a master-data copy saved with the checkpoint. An older checkpoint has none; this wording is on QA's list of open points. After your password: **Checkpoint "name" deleted permanently.** It is in neither list.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

## Part F: the record of what happened, and who can see it

**Step 29.** Open **Audit log** in the menu.
You should see: entries for **Checkpoint revert**, **Checkpoint delete**, **Checkpoint restore** and **Checkpoint permanent delete**, each with who and when. The delete, restore and permanent delete entries show the checkpoint's name and no prices or rates. The entry for the permanently deleted one is still there. (Other entries about material changes do show old and new values. That is expected; only the Admin sees this page.) The **Checkpoint revert** entry of step O3 shows version numbers only, with no "Master data restored" words; the entry for its undo in step O5 does have them.
Result: [ ] Pass  [ ] Fail  Notes:

**Step 30.** If you have a Lead sign-in, sign in with it.
You should see: no **Checkpoints** entry in the menu.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Notes:

## Tidy up (as Admin)

**Step 31.** On **AT Start**, press **Revert**, type your password and confirm.
You should see: the two test materials are gone. The customer **AT Test Company** stays, because going back never removes a customer; delete it on the Customers page if you do not want it. Then delete the checkpoints **made today during these steps**: those starting with AT, and the automatic ones made today. Leave all others alone.
Result: [ ] Pass  [ ] Fail  Notes:

## Phone and tablet (only if one is available)

The DL's tester has no tablet or iPhone. If no device is available, mark these **Not run**; they do not hold up the steps above.

**P1.** On a phone, open **Checkpoints**.
You should see: one card for each checkpoint, with **Revert** and **Delete** written as words. Nothing runs off the side of the screen.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Device:

**P2.** On a phone, open **Revert** on a checkpoint that is not Current, and scroll to the bottom. Then press **Keep the current state**. Do the same with **Delete** and **Keep checkpoint**.
You should see: the whole window can be read by scrolling, and the password box and both buttons can be reached.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Device:

**P3.** On a phone, open **Deleted checkpoints**.
You should see: one card for each, with both **Restore** and **Delete permanently** easy to press.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Device:

**P4.** On a tablet, held upright and then sideways, repeat P1 to P3.
You should see: the list as a table or cards, every button visible and easy to press, nothing cut off.
Result: [ ] Pass  [ ] Fail  [ ] Not run  Device:

## Overall

| Result | |
|---|---|
| Steps passed / failed / not run | |
| Accepted by the customer? (Yes / No) | |
| Comments | |

---

## For QA (not needed to run the steps)

| Acceptance criterion (PRD 6.7.4) | Steps |
|---|---|
| AC-CR3-1 (holds set-up and master data, no contact data) | 4, 10, 13 |
| AC-CR3-2 (Current judged on both) | 3, 8, 12 |
| AC-CR3-3 (version number unchanged by master data) | 4, 10, 12 |
| AC-CR3-4 (repeated-save warning, new words) | 1, 5, 6 |
| AC-CR3-5 (revert restores; master data only) | 12, 13, 16 |
| AC-CR3-7, 8 (estimates untouched) | 9, 15 (shallow: the data changed is not used by the estimate) |
| AC-CR3-9 (password) | 11, 12 |
| AC-CR3-10 (audit) | 29 |
| AC-CR3-11 (undo, automatic checkpoint) | 14, 16 |
| AC-CR3-14 (no master-data copy) | 17, O1 to O5 |
| AC-CR3-15, 36 (Admin only) | 30 (menu only) |
| **Added to the AQP-681 range:** AC-CR3-18, 20, 24, 25 (delete) | 18 to 22 |
| AC-CR3-27 (the view), 28 (restore), 29 (names) | 23, 24, 25 |
| AC-CR3-30, 31, 32, 33, 35 | 26, 27, 28, 29, O7 |
| AC-CR3-18, 28 on an older checkpoint | O6 |

**Not checked by hand:** AC-CR3-6 (all or nothing), 12 (open estimates), 13 (refusals; the message for a refusal after the password is a general one, issue #1213), 16, 17 (backups: AQP-680), 34 (two at once). A revert of fields or formulas is exercised only with an older checkpoint (O3), and undone at once (O5); if none shows the note, it is not exercised by hand. AC-CR3-37 (the lock) is not triggered.

**Known limit (#1213):** the message after a revert has no estimate counts. No step expects them or a particular refusal sentence.

**QA-OQ-09 (closed):** the DL answered on 2026-12-24 that the hosted preview holds checkpoints saved before CR-03, made during the DL's testing. They have no master-data copy. Part E covers them.
