# H-1 report of 21 Dec 2026: "no leave dialog" on an iPhone (analysis, not a grade)

> **Ruled by DL-937 (master, 21 Dec 2026).** The report is graded **no product defect** (a step-sheet error, Sev-4, no DEF number); E1 and E2 **part A is recorded held**; **H-1 is not yet PASS**, and the dialog steps must still be shown once on the iPhone. **Corrections to this analysis:** (a) the number field is **QTY per Assy** and the value **`1.234`** (or `1,234`), not `abc`, which cannot be typed on the iPhone's decimal pad (section 5 C1, and the open item in section 8, are answered); (b) C2 (Airplane mode) is **not required**; (c) the part A steps of section 6 are not repeated in full (one short confirmation, step 1); (d) the dialog words at "Save draft and leave" are confirmed ("The draft was not saved, so you are still here."), so "QA to confirm" is dropped; (e) after Leave without saving the row shows its **earlier** value, not "gone". **The wording of section 6 is replaced by the eleven steps in section 2 of `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md` (version 1.4) and in `docs/07-qa/device-steps-DEF-152-E1-E2.md`.** The proposals below are kept as the record of what QA proposed.

| Field | Value |
|-------|-------|
| Author | qa-engineer |
| Date | 2026-12-21 |
| Method | **Read only.** Code read with `git show 543cb520:<path>`; records read with `grep`. No browser, build, test, container or dispatch. No Jira or GitHub write. Nothing here is a grade: grades are proposals for master |
| Report under analysis | Sheet 1.3, section 2 (H-1, E1 and E2). On the delivery lead's iPhone, in Safari, with the phone's drawer form of the tree: in E1 (type in row 1, do not save, go Back) and E2 (type in row 1.1, do not save, tap another row) **no leave dialog appeared**. On going back into the row, **the typed words were kept** |
| Not stated | The way of going back (edge swipe or Safari's Back arrow); the iPhone model; the iOS and Safari versions |
| Deployed commit | **`543cb520`, confirmed by the delivery lead on 21 Dec, short SHA only** (relayed by the coordinator; the full SHA was not typed). The DL-836 deploy term is met **on the delivery lead's word**; QA did not read the hosting dashboard. When sheet 1.3's results are recorded, the record table's commit cell carries the same note |

## 1. Short answer

1. **The words being kept means they were saved, not that the guard failed.** Going back into a row reads the row from the server, and nothing in the code keeps unsaved typing across a leave. So on the report as given, nothing typed was lost (the Sev-1 condition of DEF-152 is not met by it).
2. **The guard asks only while something is unsaved at the moment it looks. On a working network, leaving the box saves the text, so a person who leaves the box first is not asked.** On the iPhone's drawer this is unavoidable in E2: opening the "Parts tree" drawer moves focus into the drawer (a Radix `Sheet`, "a scrim, a focus trap", `parts-tree-drawer.tsx:23`), the Description loses focus, `onBlur` runs `commit` and the save starts, before the row is tapped. So **E2 cannot show the dialog on the iPhone with a working network, by design.** E1 can show it only if the person goes Back with the box still focused, and within 30 s (section 3).
3. **The main session's reading is right on the mechanism, and partly wrong on the pass term.** The guard lets a clean leave through by design. But the written terms of H-1 name "a dialog does not appear" as a fail (sheet 1.3 section 2, last paragraph; the 7 Dec step sheet, "It fails if"), and DL-568 and DL-795 say DEF-152 closes on "a step-level PASS of E1 and E2". So the report cannot be recorded as a PASS under the terms as written, and it is not a Sev-1 under the defect's own definition. It is a **step-sheet error**, the same kind as the 7 Dec triage of E1 step 1 ("Draft saved" expected on a page that has none). Master must rule how H-1 closes (section 6).
4. **No real iPhone or iPad has ever shown the dialog on record.** CI shows it only on Chromium, and only with a save that fails on purpose (section 2). The dialog on real WebKit is therefore unproven, and the step sheet cannot prove it either until the unsaved state can be produced on purpose (section 5).

## 2. Question 1: did E1 or E2 ever show the dialog on a real iPhone or iPad?

**No record says so.**

| Date | Build | What happened | Source |
|------|-------|---------------|--------|
| 5 Dec | Railway preview `e4d7e6dd` | A "general look" only ("Rest all looks good"); E1 and E2 not run as written. No PASS recorded | `DEF-152-*.md`, "A7 device report" and "Update after DL-568 (2)" |
| 7 Dec | Railway, `ac046b7f` or later assumed (pre-#938) | **E1 step 1 only**, on an iPhone 17 Pro, iOS version not given: the save survived a reload, "Last saved" line shown, figures "Cleared". Steps 2 to 7 and E2 not reported. DL-605: a pre-#938 result does not close the line | `DEF-152-*.md`, "E1 step 1 RESULT"; `device-steps-DEF-152-E1-E2.md`, "Results received" |
| 15 Dec | `4ccfe42c` or later | Sheet 0.1 issued. The result tables in the sheet are blank, and `docs/project-state.md` (lines 307, 350, 452, 475) and `g8-readiness-decisions.md:151` still list H-1 as the delivery lead's pending check. I found **no recorded step result** for E1 or E2 from 15 Dec to today in `docs/07-qa` or `docs/00-governance` (grep for E1, E2, H-1, DEF-152, G8-C-DEF152-IOS). Jira and GitHub were not read |  |
| 21 Dec | `543cb520` (delivery lead's word) | **This report: the first step-level report of E1 and E2 on a device.** No dialog; words kept | The relay above |

**What CI proves instead.** `tests/e2e/leave-guard-history.spec.ts` shows the dialog at 360, 768 and 1366 px in **Chromium only** (`playwright.config.ts`: every project `browserName: 'chromium'`). Every case that expects the dialog first makes the save fail on purpose: `failSaves` aborts the PATCH of the inputs, then `fill(TYPED)`, `blur()`, wait for the alert "The change was not saved", then `history.back()` (for example `typedUnsaved` at `:545-551`, `typeBackAndLeave` near `:1411-1417`, `typedInTheSecondRow` at `:209-213`, `typedAskedOnceAndLeft` near `:1122-1127`). **No CI case types into a box, lets a working save land, and expects a dialog**, and **no case goes Back with the box still focused.** The WebKit and Firefox one-off (RISK-039) covered the u5 cases on `ea14f694` only, and `N-eadb32e0-read.md` section 11.3 records that no WebKit leave-guard pass exists at N's tree: "the engine-matching proof at N is the real-device H-1 (WebKit) only".

## 3. Question 2: exactly when does the guard ask? (code at `543cb520`)

**The rule.** Something typed makes its field "unsaved" (`gate.mark(...,true)`); leaving the field saves it and clears the mark first; the guard asks only if, after every save in flight has been answered, a mark is still set. In code:

| Step | What it does | Where |
|------|--------------|-------|
| Typing marks the field unsaved at the first key | `setText` -> `mark(fieldId, differsFromSettled)` | `use-part-form.ts:208-225` (`:222`); gate `save-gate.ts:100-106` |
| The guard puts its extra history entry up when something is dirty | `tryArm` needs `gate.isDirty()` | `leave-guard.ts:243-254` (`:245`); `isDirty` = a save in flight **or** a mark, `save-gate.ts:122` |
| Leaving the box starts the save and **clears the mark before the answer** | textarea and input `onBlur` -> `commit`; `clearError` -> `mark(false)` at `:380`, then `queueSave` at `:386`, which `gate.track`s the save (`:416`) | `field-renderer.tsx:153` and `:168`; `use-part-form.ts:372-387` |
| A save that **fails** (no network, 5xx, refusal) sets the mark again, so the box stays unsaved | `explain` -> `mark(fieldId, true)` | `use-part-form.ts:242` (and `:351-355`) |
| A text the rule cannot read (a number that is not a number, a text over its limit) is **never sent** and stays marked unsaved, with a message | `commit`: `!check.ok` -> `mark(true)` and an error, no save; `autosaveField` skips it (`:427`) | `use-part-form.ts:375-379`, `:424-427` |
| **Back** from the guard's entry, with nothing unsaved and no save in flight | The press is passed on with no question ("a person who saved is not made to press Back twice") | `leave-guard.ts:496-502` (`:499`) |
| **Back**, with a mark set or a save in flight | `ask(...)` | `leave-guard.ts:503-514` |
| A link or a row press | `onClick`: `dirty = gate.isDirty()`; asks only `if (dirty)`, else `go()` | `leave-guard.ts:334-367` (`:336`, `:365-366`) |
| **`ask` waits for saves in flight first** and only then decides | `gate.settle()` waits for every save in flight and answers `unsaved.size === 0`; **clean -> `go(next)` with no dialog; not clean -> the dialog** | `leave-guard.tsx:54-74` (`:59-63` clean, `:65-70` asks); `save-gate.ts:117-121` |
| The 30-second save | One page-wide tick, **a fixed 30 s from the page opening, not from the last key**. It sends what is unsaved (`gate.flush('auto')`), and `autosaveField` clears the mark before queuing (`:431`). It skips while a save is in flight, the tab is hidden, or nothing is unsaved | `use-autosave.ts:9`, `:55-62`; `use-part-form.ts:424-434`. It runs on the Lead's review page (`review-form.tsx:95-96`) |
| Tab hidden or page hidden | `visibilitychange` (hidden) and `pagehide` send what is unsaved at once. Safari's Back does not hide the tab; switching apps or locking the screen does | `use-autosave.ts:64-85` |
| Phone drawer | A Radix `Sheet` with a focus trap: opening it moves focus out of the box | `parts-tree-drawer.tsx:23`, `:35`; `tree-column.tsx:107` (inferred: that the move of focus fires `blur` on iOS is a code-read inference, not observed) |

**So the guard asks in these conditions, and in no others:**

| Condition | Asks? |
|-----------|-------|
| Box focused, text typed, **no blur yet**, no tick yet, then Back or a row press | **Yes** (a mark is set; `settle()` has nothing to wait for and answers false) |
| Box left (blur), the save **in flight**, then Back or a row press | Waits for the answer. If it succeeds: **no dialog**. If it fails: **dialog** |
| Box left, the save **answered 200** | **No** (Back is passed on at `:499`; a link or row press goes at `:365-366`) |
| The 30 s tick landed between typing and the press | **No** (same as a saved box). A tester who takes 5 to 20 s between typing and Back has a 17 to 67 percent chance of a tick falling in the gap |
| Offline or server error on the save | **Yes**, after the save's failure is answered (`:242`) |
| The server refuses the value (422) | **Yes** (`:242`, then the message under the field) |
| A number the rule cannot read (letters in a number field), or a text over its limit | **Yes, and permanently**: never sent, so a blur or a tick cannot clear it (`:375-379`, `:427`) |
| The estimate was approved or taken away elsewhere (locked) or the server says it ignored the estimate | **No**: `mark(false)` and a block says so (`:231-241`). Not relevant to this report |
| A debounce | None in the guard. The only timers are the 30 s tick, the 1 s step grace (`STEP_GRACE_MS`, `leave-guard.ts:99`) and the 5 s hold notice (`:106`) |

## 4. Question 3: is the main session's reading right?

- **Mechanism: right.** `ask` settles the saves in flight first and goes through "without a word" when nothing is unsaved (`leave-guard.tsx:25-26`, `:59-63`). Two further routes, which the main session did not name, send a clean leave through **without even calling `ask`**: Back from a guard entry with nothing dirty (`leave-guard.ts:499`) and a row press with nothing dirty (`:365-366`).
- **A nuance on "On iOS, tapping Safari Back may blur the field first".** It may. Two other routes fit the report at least as well and are **certain in the code**: (a) opening the phone drawer blurs the box through the focus trap (E2, and E1 step 2 on the way into row 1), and (b) the 30 s tick. What I cannot say from code is whether an iOS edge swipe or the Safari arrow blurs a focused box. That is the one fact the next run must record (the way of going back).
- **"The words were kept" is the evidence that a save landed.** Re-opening the row reads the row from the server. Nothing stores unsaved text locally. If the words were lost it would be Sev-1, and G8 stays blocked; the report says they were not.
- **Pass term.** Three sources, and they do not agree word for word:
  - DEF-152's defect text: Sev-1 is "typed, unsaved text dropped after an explicit 'Keep editing'", and its expected result is conditional on the text being unsaved ("Back asks, the guard stays armed, and after 'Keep editing' the second row and its typed text are still shown"). The defect is data loss.
  - PRD FR-053: "I am warned before leaving with unsaved changes." No warning is owed for changes already saved.
  - The sheet and DL-568 / DL-795: "H-1 fails (Sev-1) if a dialog does not appear" (sheet 1.3), and "closes on a step-level PASS of E1 and E2".
  The first two support the main session. The third is what a hand check is held to. **The sheet's expectation is wrong for a working network and a person who leaves the box, which is a step-sheet error (type: test/documentation, Sev-4), not a product defect.** The honest reading is: the **loss term** of H-1 holds on this report; the **dialog term** is unproven on a device, not failed. Whether the dialog term must be shown on the phone is master's to rule (DL-568 wrote E1 and E2 as the steps).

## 5. Question 4: a step that leaves something unsaved on purpose

The unsaved state must survive a blur and a 30 s tick. Ranked by reliability (all code-read; **none has been run**):

| # | Step | Reliability | Why / limits |
|---|------|-------------|--------------|
| **C1** (best) | **A value the form refuses on the screen.** In row 1 (E1) or row 1.1 (E2) type letters (for example `abc`) into a **number** field, then tap outside. A message appears under the field. Then do the Back or the row tap | **Very high, independent of the network and of timing.** `!check.ok` -> `mark(true)`, never sent (`use-part-form.ts:375-379`), never touched by the tick (`:427`), survives the drawer and any blur. The dialog must appear. Same words: "Keep editing" must keep `abc` in the box. Needs a number field on the row, which I have **not** named (the form definition was not read; QA names it before the sheet changes). Also removes the 30 s race |
| **C2** | **Airplane mode before typing**, as CI does (`failSaves`): switch Airplane mode on, type words in the Description, tap outside; wait for "The change was not saved". Back (E1) or the drawer and a row (E2): the dialog. **Switch Airplane mode off before tapping "Leave without saving" or "Save draft and leave"**, as the CI cases do (`allow()` before the click), or the move to the next page cannot load | **High.** Same code path as every CI dialog case. Risks: the tester must remember to restore the network; iOS may take a second or two to fail the request (the guard waits for it, so it is only a delay); a drawer or row move offline may fall back to a full page load after "Leave" if the network is not restored |
| C3 | **Type and go Back at once with the box still focused**, using the **edge swipe** (the keyboard stays up, so nothing taps outside the box), within a few seconds | **Medium to low.** Asks only if iOS does not blur on the swipe (unknown) and no tick has fallen in the gap (the gap is the risk). Fine as an extra, not as the proof. Not possible for E2 on the phone: the drawer button and the drawer move focus first |
| C4 | A value the server refuses (422) | **Not found.** I did not identify a Lead-visible field whose text the client accepts and the server refuses; do not rely on it |
| C5 | Typing a text over its limit (Remarks) | Medium: same family as C1 (never sent), but the limit's size was not read; use C1 if a number field exists |

**Recommendation:** C1 for the dialog (with C2 as the fall-back if no number field is on the row), and keep the ordinary steps as a second part, not a replacement.

## 6. The coordinator's three questions

**(1) Does H-1 / DEF-152 pass on "typed text not lost, page can be left", with the guard letting a clean navigation through by design?** On the loss and the leave terms: yes, they hold on the report as given (words kept; the page was left). On the terms as written (dialog expected in E1 steps 4 and 5, E2 steps 2 and 3): **not met, not failed**. QA's proposal to master: grade the report as **no defect, a step-sheet error**, and **do not record H-1 as PASS** until the dialog has been seen on the device under C1 or C2, **or** master rules that the dialog term is carried by CI. Two facts for that ruling: CI proves the dialog only on Chromium with a failed save (section 2), and the WebKit one-off does not cover N's tree.

**(2) Must the dialog steps still be shown on a real iPhone?** QA's recommendation: **yes, once, with C1 (about 5 minutes: it adds three taps to the steps the delivery lead already does)**. The reason is the one DL-795 gives: the guard's iOS-specific behaviour is in WebKit, and the real-device H-1 is the only WebKit proof at N. If master rules the other way, the record must say "dialog term carried by CI, Chromium only, failed-save cases at three widths", with the spec names above, and RISK-039 stays open. Master decides; QA does not waive a term.

**(3) The corrected wording.** The tester guide (the delivery lead's "Check 1", parts 1A and 1B) is **not in this worktree**: I grepped the repository for "tester guide", "Check 1" and "1A and 1B" and found no such file, so I cannot quote its text. The wording below is written to replace both it and sheet 1.3 section 2 (E1 steps 3 to 7, E2 steps 1 to 5). **Nothing is edited yet.**

> **Why the dialog may not appear (add before E1).** The page saves a text when you leave its box (tap outside, open the "Parts tree" drawer, tap a button) and again every 30 seconds. **If your words are already saved when you go Back or tap another row, there is nothing to lose, so the page lets you go without asking.** That is correct. What must never happen is that words are lost. Part A checks that. Part B makes something that cannot be saved, on purpose, so you can see the question.
>
> **E1, part A (ordinary).** 3. In row 1's Description type a few words. Do not tap outside. 4. Go Back (write down: edge swipe or Back arrow). **Expect one of two things, and write which:** (a) the leave dialog (the words had not been saved yet): tap **Keep editing**; the page stays and the words are still in the box; or (b) no dialog: the page before the estimate is shown (the words were saved when the page lost the box, or by the 30-second save). 5. Open the estimate and row 1 again. **Expect:** in case (b) the words are there. In case (a), after you then go Back and tap **Leave without saving**, the page before is shown, and the words are gone, as you chose. **Fails (Sev-1):** the words are gone in case (b), or you cannot leave the page.
>
> **E1, part B (the question on purpose).** 6. In row 1, find a **number field** `<name to be given by QA>`. Type `abc` in it and tap outside. **Expect:** a message under the field says it is not a number. Do not fix it. 7. Go Back. **Expect:** the dialog with **Keep editing**, **Leave without saving**, **Save draft and leave**. Tap **Keep editing**: `abc` is still in the box and you are on row 1. 8. Go Back and tap **Leave without saving**. **Expect:** the page before the estimate is shown (not another row). **Fails (Sev-1):** no dialog here (nothing could save `abc`, so a leave without a question loses it), `abc` gone after Keep editing, or the page cannot be left. 9. Open the estimate and row 1, type `abc` again, tap outside, Back, and **Save draft and leave**. **Expect:** because `abc` cannot be saved, the dialog says the draft could not be saved and stays open (the code keeps the dialog open when a draft cannot be saved, `leave-guard.tsx:136-144`); then **Keep editing**, clear the box, and go Back (no dialog is the right answer). *(QA to confirm this step against the built dialog's words before it is issued.)* If you prefer to see the draft saved, use airplane mode instead (option C2 in the analysis) and **turn it off before** tapping the button.
>
> **E2, part A (iPhone drawer).** 1. In row 1.1 type a few words. Do not tap outside. 2. Tap **Parts tree**, then **row 1**. **Expect: no dialog**, row 1 opens and the drawer closes (the page saved your words when the drawer took the cursor away). 3. Open **row 1.1** again. **Expect:** the words are there. **Fails (Sev-1):** the words are gone.
>
> **E2, part B (the question on purpose).** 4. In row 1.1 type `abc` in the number field, tap outside (the message appears). 5. Tap **Parts tree**, then **row 1**. **Expect:** the dialog straight away, **the drawer stays open behind it**. 6. **Keep editing:** the drawer is still open, and row 1.1 still shows `abc`. 7. Tap row 1 again and **Leave without saving**. **Expect:** row 1 opens and the drawer closes by itself; `abc` is gone, as you chose. 8. In row 1 type `abc` in its number field, tap outside, Back. **Expect:** the dialog; **Keep editing**: `abc` is still shown in row 1.
>
> **H-1 passes when:** part A held (no words lost, the page could be left) **and** part B showed the dialog each time. **H-1 fails (Sev-1)** if words are lost, a leave choice does not leave the page, a dialog does not appear for text that cannot be saved, or, on the iPhone, the drawer closes while the dialog is asking or stays open after a row with nothing unsaved.

Edits to sheet 1.3's closing paragraph ("H-1 fails (Sev-1) if a dialog does not appear") and to `device-steps-DEF-152-E1-E2.md` (E1 steps 4 and 5, E2 steps 2 and 3, "It fails if") follow the same text. Sheet 1.3 section 6's H-1 table needs a "went back by (swipe or arrow)" row and the two parts.

## 7. Question 5: verdicts by answer (proposals for master; G8 effect)

Context for every row: the deployed commit is `543cb520` on the delivery lead's word; H-1 and the line G8-C-DEF152-IOS (Sev-1) are required before a G8 recommendation (DL-714 (a), DL-795).

| The tester's answer | Proposed grade | Effect on G8 |
|---------------------|----------------|--------------|
| **Words kept, no dialog** (this report), going back by an unknown route | **No product defect.** A step-sheet error (Sev-4, type test or documentation) for the dialog expectation. The loss and leave terms hold on this report. **H-1 is not recorded PASS**: the dialog term is unproven on a device | **G8-C-DEF152-IOS stays open, not blocked by a defect.** It closes on (a) the revised steps with the dialog seen (row 4), **or** (b) master's ruling that the dialog term is carried by CI (with the Chromium-only limit named). Until then the G8 recommendation cannot name the line met |
| **The words lost** (typed text gone after a leave, with no choice made, or after "Keep editing") | **Sev-1**, product defect (DL-714 (a), DEF-152). Ask for the step number, the route, a screenshot | **G8 blocked.** Fix, then the re-run on the fixed commit |
| **The page could not be left** | **Sev-1** (same terms) | **G8 blocked** |
| **The dialog seen under the revised step** (C1 or C2), and Keep editing keeps the words, and each leave choice leaves | **PASS of the dialog term** on the device. With part A held: **H-1 PASS**, G8-C-DEF152-IOS **met on that device**, DEF-152 closes. The sheet error is fixed as documentation | **Unblocks** the line. Record the device, iOS and Safari versions (or "not stated"), the way of going back, the commit and the time |
| *(added)* **No dialog under the revised step** (text that cannot be saved, Back passes) | **Sev-1**: typed text that no save can hold is lost on leaving | **G8 blocked** |
| *(added)* **The dialog shows, but Keep editing loses the words, or a leave choice does not leave** | **Sev-1** | **G8 blocked** |
| **The deployed commit is not `543cb520`** (it is now the delivery lead's word that it is) | If it is later shown otherwise: **no grade**; nothing counts (DL-836 (4)), the run is redone on a preview at `543cb520` or a later commit that differs only under `docs/**` (the orchestrator checks). A defect seen on an older commit is still recorded and graded, with the commit named | A pre-`543cb520` result cannot close the line. The DL-836 deploy term is **met on the delivery lead's word**, short SHA only, not verified by QA |
| **The device or versions unknown** (iPhone and Safari known; model, iOS and Safari versions not given) | **No grade change.** A fail is graded as it is. A PASS may be recorded with the fields "not stated", as on 5 and 7 Dec; master may require them | **No effect** by itself. Ask once more for the model and the iOS version; do not hold the check for them |

## 8. What I did not check

- Whether iOS blurs a focused box on an edge swipe or on the Safari arrow (not observable from code).
- That the drawer's focus move fires `blur` on iOS WebKit (inferred from the Radix focus trap and the CI drawer cases).
- Which number field the Lead's form offers on rows 1 and 1.1 (the form definition was not read).
- The words of the dialog when "Save draft and leave" cannot save (read from `leave-guard.tsx:136-144` only: `setSaveFailed(true)` keeps the dialog open).
- Jira and GitHub comments after 15 Dec (not read; only the repository's records).
- The tester guide's own text (not in the repository).

## Issues for other roles

- **master:** the ruling in section 6 (1) and (2), and the grade of the step-sheet error.
- **ux-expert / product-owner:** none. FR-053 is met as written.
- **orchestrator:** the tester guide is outside the repository; the corrected wording goes there too.
