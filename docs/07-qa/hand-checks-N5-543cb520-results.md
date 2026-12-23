# G8 hand checks on N-5 (`543cb520`): the delivery lead's results, read by QA

| Field | Value |
|-------|-------|
| Date / author | 2026-12-22, qa-engineer |
| Method | **Records only. Nothing was run:** no browser of any kind, no build, no test, no dispatch, no Jira or GitHub write. I read the results as the coordinator relayed them from the delivery lead's tester guide (a separate document, revision 283, filled in on 22 Dec at about 05:00 ET), and read sheet 1.4 (`docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md`), DL-937, DL-795, DL-714, the DEF-152, DEF-131 and DEF-188 records, the N-5 delta (`docs/07-qa/delta-N5-543cb520-qa.md`) and the ux-expert's re-checks. **I did not see the guide itself.** The relay is the coordinator's rendering (DL-007) |
| Deployed commit | `543cb5209a25ce718ec5084fb7ce2b02a56b6368`, **typed in full** in the guide. It equals the sheet's target (checked against the repository's object). The 21 Dec report gave the short SHA only. DL-836 (3) is met on the tester's written word; QA did not read the hosting dashboard |
| Devices | iPhone 17 Pro Max, **iOS 27.0.1**, Safari 27.0.1 (the iOS version was not in the guide; the delivery lead gave it on 22 Dec); PC: Windows 11 Pro, Chrome 159.0.8154.113; Excel desktop 2611; **no iPad** |
| Update, 22 Dec (later) | **The delivery lead answered the once-only question** (relayed by the coordinator): **H-2 step 5 (finger) was NOT DONE** (no touch-screen device; the earlier Pass was a mistake, corrected in the guide); **iOS 27.0.1**; **Safari's Back arrow** at 1A and 1B, not a swipe; the message **"Enter 0 or more, with up to 2 decimals."** appeared after typing 1.234. Master's DL-938 (`5cdd22e0`) was read; this file's wording follows it. The "not stated" fields below are replaced, and H-2 step 5 is corrected, in sections 1, 3, 5, 7 and 9 |
| Status | **Reading only. Every grade below is QA's proposal; master ruled on them in DL-938 (22 Dec).** The sheet's section 6 is filled in (it is a record of what was relayed) |

## Signed 22 Dec 2026

The delivery lead signed G8 in writing on 22 Dec 2026, verbatim: "G8: Yes to S1-S5 and S7-S20 (every row marked Pass was run by my tester; 2A step 5 and the tablet items were not). S6: (a). S15: keep." What that does to this file (added by QA after the sign-off; records only, nothing run; sections 1 to 9 below are the reading as it stood before the sign-off and are not rewritten):

- **H-1 (section 5):** the delivery lead signed line S1, so the "open before closing" items (a) and (b) of section 5 are met. **DEF-152 is closed, Verified** (Jira AQP-508 Done) and G8-C-DEF152-IOS is closed in QA's records. Residual for the first update's hand checks (RISK-039): the iOS edge swipe, and Firefox.
- **H-2 (section 7):** S6 (a) accepts A9 (4), the finger tap on a tablet, as not met by a pass. **DEF-131 is closed for G8** (Jira AQP-488 Done): A9 (1) to (3) met by hand; A9 (4) moves to the first update's hand checks. H-2 step 5 stays "not done".
- **iPad lines (section 6):** L-H1-3, L-H1-4, the iPad half of L-H1-1, Part D's touch half and A9 (4) are the known gap (RISK-062), accepted under S6 (a) with a release-notes line; they are read again on the first update's own hand checks. Because of them DEF-223 (AQP-650), DEF-225 (AQP-652) and DEF-227 (AQP-654) stay open at Fixed, CI-proven, not Verified, with their phone and mouse looks recorded as Pass.
- **S20:** every row recorded Pass was run by the tester and held; H-2 step 5 and the tablet items were not run.
- **Other records updated the same day:** DEF-200 closed at 2 of 2 on N-5 (Jira AQP-567 Done); DEF-216 verified by the hand look (Jira AQP-643 Done). **Unchanged:** DEF-188 (Sev-3, open, hardening window), DEF-238 (Sev-2, open, first update), DEF-171 (Sev-2, open, first update), DEF-087, DEF-163 and DEF-173 (Sev-2, carried under S5, real-hardware proof deferred with the local install).

## 1. Per-check verdicts

| Check | Defect / line | Recorded | QA reading (proposal) | Evidence and its limit |
|-------|---------------|----------|-----------------------|------------------------|
| **H-1**, steps 1 to 11 (guide 1A, 1B) | DEF-152 (Sev-1), G8-C-DEF152-IOS, RISK-039 | Pass x 11 | **PASS on the iPhone** under DL-937 (7): every Expect held. One device meets the line (DL-795) | Tester's word, relayed. No "What I saw". A Pass at step 3, 8 and 11 means the leave dialog appeared, which can only happen if QTY per Assy kept the refused value, so the unsaved mark follows from the sequence (section 5); the delivery lead also confirmed the message in words on 22 Dec. The way back was **Safari's Back arrow** at every Back (22 Dec answer); the edge swipe was not tried |
| **H-1** DEF-188 watch (title against address) | DEF-188 (Sev-3, open, hardening window) | Pass at every Back and Forward | **Favourable observation, not closing evidence.** No mismatch on one real WebKit device, one session | The timing words ("at once", "within 5 s") were not written. DEF-188 closes only on its own rule (two `master` pushes with the step lines and no c3b attempt-1 failure, or a ruled fix). A mismatch would have been graded under DEF-188, not H-1 |
| **H-1** L-H1-1 leave dialog shape | DEF-217 | Pass | **PASS, iPhone half only** | The iPad half (about 560 px at most, narrower than the screen) was not seen |
| **H-1** L-H1-2 phone drawer, levels 3 and 4 | DEF-223, DEF-225 | Pass | **PASS** | Tester's word |
| **H-1** L-H1-3 iPad tree floor 300 px | DL-819 F-1 | "No iPad" | **NOT DONE** | Section 6 |
| **H-1** L-H1-4 iPad Lead's rows | DEF-223 | "No iPad" | **NOT DONE** | Section 6 |
| **H-2** steps 1 to 4 (mouse, 1366) | DEF-131 (Sev-2), G8-C-FR064, ED-32 | Pass x 4 | **PASS.** A9 (1) to (3) are met | PC, Chrome 159. Tester's word |
| **H-2** step 5 (finger) | A9 (4), ED-32 touch | Pass ("finger"), **corrected on 22 Dec to NOT DONE** | **NOT DONE.** No touch-screen device was used and the earlier Pass was a mistake. A9 (4) is not shown on any device. The sheet allows "step 5 not done". See section 3, item 4 | CI has no ED-32 case on SCR-06 (summary line 206), so the touch term has no automatic cover |
| **H-2** L-1 to L-6 (guide 2B) | DEF-216, 219, 223, 227 and the rest | Pass x 6 | **PASS** | Pass or not done is all the record holds: no px, no "known limit seen" (B1 and others) written |
| **H-2** L-7, L-8, L-9, L-11 (guide 2C) | DEF-226, DEF-228, A5.26, A5.27 | Pass x 4 | **PASS** | The sheet has two L-9 rows (256 px and above; 248 px, where B2 or A1 may show). The guide has one row, read as both. Not written whether the known limit was seen |
| **H-2** L-16 to L-20 (guide 2D) | #1178, #1180: no bare dash | Pass x 5 | **PASS** | Not written which "not drawn" cases applied |
| **H-2** L-21 to L-23 (guide 2E) | #1182 phone cards | Pass x 3 | **PASS** | Device for the 360 px and 320 px looks not stated (phone or the PC's responsive mode; both allowed). The "Quantity 0" mark inside a card was never measured on the build (ux-expert, `n5-recheck` section 5); no note says it was seen |
| **H-2** L-24 to L-26 (guide 2F) | #1182 Admin screens | Pass x 3 | **PASS** | As above |
| **H-6** five date rows (guide 3A) | AQP-519, FR-120 | Pass x 5 | **PASS** (dates read dd/mm/yyyy on the five screens) | It is not written whether Settings showed a date or "no date shown" (both pass) |
| **H-6** L-12 to L-15 (guide 3B) | DEF-218, 220, 217 | Pass x 4 | **PASS** | Tester's word |
| **H-7** step 1 (a) to (h), step 4 | NFR-027, AQP-518, AQP-529 | Pass | **PASS** under DL-794 (1): a new download, desktop Excel 2611, deployed commit `543cb520` itself, so `git diff <deployed>..<frozen head>` is empty | No repair prompt and no changed value, format or formula reported. Whether the download was made at the check (not an old file) is implied by the sheet, not written |

## 2. Guide row to sheet line (QA's mapping; the guide itself was not seen)

| Guide row | Sheet line | Note |
|-----------|-----------|------|
| 1A steps 1 to 6 | H-1 steps 1 to 6 | The relay says "the DL-937 steps 1 to 6 (H-1 E1)" |
| 1B steps 1 to 5 | H-1 steps 7 to 11 | "the DL-937 steps 7 to 11 (H-1 E2)" |
| "form title matched the address at each Back or Forward" | The DEF-188 watch (sheet section 2) | |
| 1C.1, 1C.2, 1C.3, 1C.4 | L-H1-1, L-H1-2, L-H1-3, L-H1-4 | 1C.3 and 1C.4 not done |
| 2A steps 1 to 4, step 5 (finger) | H-2 steps 1 to 5 | Step 5 corrected to "Not done" on 22 Dec |
| 2B.1 to 2B.6 | L-1 to L-6 | |
| 2C (four rows) | L-7, L-8, L-9, L-11 | One L-9 row for the sheet's two |
| 2D.1 to 2D.5 | L-16, L-17, L-18, L-20, L-19 | |
| 2E.1 to 2E.3 | L-21, L-22, L-23 | |
| 2F.1 to 2F.3 | L-26, L-24, L-25 | |
| 3A (five rows) | H-6: Task queue, My tasks, estimate header, Audit, Settings | |
| 3B.1 to 3B.4 | L-12 to L-15 | |
| 4 step 1 (a) to (h); 4 step 4 | H-7 steps 1 and 2, and step 4 | The guide folds the sheet's step 2 into its step 1 |

## 3. Gaps and unmapped lines

**Sheet lines with no reported result**

1. **L-4a** (a failed Recalculate). The sheet says it is "only if QA gives you a way to make the Recalculate request fail; otherwise it is a CI check". QA gave none, so it is a CI line, not a gap in the hand check.
2. **L-10** (level 6 and deeper). "If you add them": optional, "not part of the pass" (A1 and B4 apply). Not reported.
3. **Part D** (touch floor 300 px, and the 768 px mouse look). "Only if you have the device; no new pass terms". The touch half needs an iPad (same dependency as L-H1-3). The 768 px mouse half could have been done on the PC and was not reported.
4. **H-2 step 5.** The guide first showed Pass ("finger"). The delivery lead corrected it on 22 Dec: **NOT DONE**, because there was no touch-screen device, and the earlier Pass was a mistake. The sheet allows "step 5 not done" when no tablet is at hand. **A9 (4) (a finger on a tablet) is therefore not shown on any device**, not even a phone. This matches master's DL-938 (3), which already read the Pass as "NOT a tablet reading". It is now a plain gap, not a Pass of unknown device.
5. **H-7 sheet step 3** ("close the file without saving"). No result in the guide or in the sheet's record table. It has no pass term; it only closes the file. The sheet's step 2 (the (a) to (h) list) is covered if the guide's step 1 holds the same points, as the relay says.
6. **Known-limit marks.** The sheet asks for "known limit seen" with its number. None was written (the "What I saw" column is empty), so it is unknown whether A1 to A10, B1 to B4, C1, C2 or F1 to F3 were met in use. Nothing was reported as a failure either.

**Sheet record fields not filled by the guide**

7. **iOS version** (section 0 step 4 asks for it): **iOS 27.0.1**, given by the delivery lead on 22 Dec (the guide itself did not carry it; the answer is relayed). It agrees with Safari 27.0.1. **Closed.**
8. **The way back at each Back:** **Safari's Back arrow** in 1A and 1B (steps 1 to 11), not an edge swipe (22 Dec answer). **Closed.** The edge swipe was not tried (section 5).
9. **Time of each step**, and **which device did each PC-or-phone row** (L-21 and L-22 could be either).
10. **The `1.234` message:** the delivery lead confirmed on 22 Dec that **"Enter 0 or more, with up to 2 decimals." appeared** after typing 1.234, which is the wording DL-937 (4) names. **Closed.** The answer does not name the step (2 or 7); it says "after typing 1.234".

## 4. What the evidence is, and is not

- **It is** a Pass recorded by the delivery lead's tester on the right commit, with full SHA, on real devices of the kinds the sheet names (a real iPhone in Safari; desktop Chrome; desktop Excel).
- **It is not** measured. The sheet's expected values (heights, widths in px) are not recorded, and no screenshot, note or number came with the guide. The ux-expert's measured re-check (`docs/03-ux/rulings/n5-recheck-2026-12-21.md`) and CI are the measured evidence for the looks; the hand check adds a person's eye on a real browser.
- **One person, one session, the invented estimate.** Nothing was seen on a second phone, an iPad or a second browser engine. WebKit is proven by this iPhone for the leave guard (RISK-039's "WebKit pass at N", DL-808 (2), DL-937 (8)); Firefox stays RISK-039's stated residual.
- **A relay.** Master has not seen the guide.

## 5. Answer (1): can H-1 and DEF-152 close on this evidence?

**QA's proposal, ruled the same by master in DL-938 (1): yes, H-1 is PASS on the iPhone, G8-C-DEF152-IOS is met on one device (DL-795), and DEF-152 can close (Verified), once the delivery lead signs the line at the G8 sign-off.** The delivery lead's answers of 22 Dec (below) put the iOS version, the way back and the message on record; they change no grade.

- **DL-937 (7)** says: every Expect held means H-1 PASS on the iPhone, the line met, DEF-152 closes, the delivery lead signs the line, and the record names the device, the iOS and Safari versions **(or "not stated")**, the way back, `543cb520`, the date and the time. Every Expect of steps 1 to 11 is recorded Pass. None of the Sev-1 triggers in DL-937 (7) is reported: no words lost at step 1; the dialog appeared at steps 3, 8 and 11; `1.234` was kept after Keep editing; Save draft and leave stayed; a leave choice left, and landed on the page before the estimate; the drawer stayed open while asking.
- **The `1.234` message: confirmed in words on 22 Dec.** The delivery lead says "Enter 0 or more, with up to 2 decimals." appeared after typing 1.234. That excludes DL-937 (7)'s "`1.234` accepted with no message ... no H-1 grade" case directly. (Before the answer QA's reading was an inference from the sequence, which still agrees:) the leave dialog at step 3 needs a still-unsaved field, and the guard asks only while something is unsaved (DL-937 (2)); the 30 s save skips a refused value; if `1.234` had been accepted and saved, steps 3, 5, 8 and 11 could not have shown a dialog, and step 10's "earlier value" would not have differed. Both lines of evidence agree.
- **iOS version: was not a must-have, and is now on record (iOS 27.0.1, 22 Dec).** DL-937 (7) wrote "or not stated" for the versions and says "iOS or Safari version not given: no grade change; ask once, do not hold". The sheet says the same. The original H-1 term (`final-review-g8.md`, H-1) asks to "write" the versions but its pass term is "each step's stated result". The Safari version (27.0.1) is on record, and it is the engine that RISK-039 cares about.
- **Swipe or arrow: a record field, not a pass term, and now on record: Safari's Back arrow at every Back of 1A and 1B (22 Dec).** DL-937 (7) lists it among what the record names, but it is not among the Expects or the Sev-1 triggers. The residual, as master's DL-938 (1) states it: only one way back is shown on the device. The dialog appeared on a Back by the arrow at steps 3, 5 and 11. QA expects the edge swipe to fire the same history event on WebKit, but that is not shown on a device.
- **The one question was asked once, without a hold, and answered on 22 Dec** (relayed by the coordinator): iOS 27.0.1; the Back arrow; the message appeared; and **H-2 step 5 was not done** (no touch-screen device). Nothing is "not stated" any more for H-1.
- **Open before closing:** (a) master's ruling; (b) **the delivery lead's signature on the line** (DL-937 (7)): the relay does not say the delivery lead signed it, and it goes with the G8 sign-off; (c) the record carries the deployed commit on the tester's word.

## 6. Answer (2): can L-H1-3 and L-H1-4 be accepted without a real iPad?

**QA's proposal: yes. Record them as a known gap in the release notes. They do not block G8.** Master rules.

- **What the sheet says.** Section 0, "Devices for H-1": the iPad lines "need an iPad; if only an iPhone is at hand, write 'iPad lines not done' (they do not decide H-1)". Section 1 grades a H-1 LOOK line "from your note (Sev-3 or Sev-4 for a look, Sev-2 only if a control cannot be used or the page scrolls sideways)". Section 6 allows "not done" as an answer.
- **What the rulings say.** DL-795 sets the H-1 condition as E1 and E2 on **one** device, an iPhone **or** an iPad, and advises the iPhone. DL-937 keeps that. I searched the decision log for the iPad lines: I found **no ruling that makes L-H1-3 or L-H1-4 a G8 term**. L-H1-3 and L-H1-4 come from DL-819 (the 300 px floor with a finger) and the ux-expert's re-check (`n2-recheck`, section 4); they were put in the sheet as look lines, graded by QA from the delivery lead's note.
- **A "not done" is not a fail.** The only way these lines could block is a finding at Sev-1 or Sev-2 (CLAUDE.md section 9 (3)). A look fault there is graded Sev-3 or Sev-4 by the sheet. No fault is reported.
- **What covers the same ground without an iPad.** (a) CI: `tree-width-touch-floor.test.ts` and `estimate-tree-width-touch.spec.ts` (the 300 px touch floor) and the geometry cases that passed on N-5's push (`estimate-tree.spec.ts` "a leaf keeps the space", `estimate-tree-names.spec.ts` TS-9, `estimate-review-tree-area.spec.ts` LT-5; read by QA on 21 Dec, sheet section 1 "Conditions DL-793 and DL-794"). (b) The ux-expert's measured re-check with a finger at 1024 and 1366 px (`n2-recheck`, F-1: 448 cells, 0 law mismatches; the finger's wrapped link 54 px, O-1). **Limits, stated plainly:** these are emulated or CI measurements in Chromium, not Safari on an iPad; the 1024 px finger look was measured at N-double-prime, and the tree's row files (`review-tree-row.tsx`, `review-row-line.tsx`) changed afterwards (the dash work, #1178 and #1180); the later re-checks (`n4`, `n5`) looked at 768 x 1024 touch, 1366 and 1920 mouse, and the two phones, not at 1024 with a finger.
- **Suggested release-notes wording (for the product-manager; QA does not edit the release notes):** "The tree on an iPad held sideways (1024 px wide or more, with a finger) was not checked on a real iPad before release. It was checked with a finger at that width in a desktop browser and by automatic tests. If the tree looks squeezed or a figure runs past its row on an iPad, tell the Admin." Not a Known Issue with an ID unless master says so. **Also a gap that goes with it:** the iPad half of L-H1-1 (the dialog's 560 px width) and Part D's touch half.
- **Do not widen the claim.** "Nothing that needs a tablet was validated" is the delivery lead's own statement and is true of L-H1-3, L-H1-4, the iPad half of L-H1-1, Part D (touch), and, if step 5 was done on a phone, A9 (4).

## 7. Other items for master

1. **H-2 and DEF-131.** Steps 1 to 4 are A9 (1) to (3): met. **Step 5 (A9 (4), the touch half of ED-32) is NOT DONE**: the delivery lead corrected the guide on 22 Dec (no touch-screen device; the earlier Pass was a mistake). A9 (4) is therefore not shown on any device, not even a phone, and CI has no SCR-06 case for it. Master's DL-938 (3) already rules that DEF-131 closes for G8 only with A9 (4) accepted as not shown on a tablet, or shown by a tablet run, and otherwise stays an open Sev-2 without the delivery lead's word; the correction does not change that ruling, because DL-938 (3) read step 5 as "NOT a tablet reading". **The DEF-131 record (last status 4 Dec) is not edited here: the delivery lead's choice at sign-off and master come first.**
2. **DEF-188.** Keep it open at Sev-3 in the hardening window; this is one observation.
3. **The records still to update after master rules** (QA will do it on instruction): DEF-152 (the entry appended today leaves it OPEN), DEF-131, `g8-readiness-decisions.md` G8-C-DEF152-IOS and G8-C-FR064 (master's file), RISK-039 (master's file), the test plan (QA's, not edited in this task), and DEF-200's record (it has no N-5 leg text in this worktree; DL-932 is the source of "2 of 2").

## 8. Defects and Sev counts

| Severity | New defects from this report | Notes |
|----------|------------------------------|-------|
| Sev-1 | 0 | |
| Sev-2 | 0 | |
| Sev-3 | 0 | |
| Sev-4 | 0 | The gaps in section 3 are gaps in the record, not product defects. The empty "What I saw" column is a way of working, not a defect. The 21 Dec step-sheet error stays as DL-937 graded it (Sev-4, documentation, no DEF number) |

No new Jira Bug or GitHub issue (none written; no Jira or GitHub write was done).

## 9. G8 QA position (the figures as relayed by the coordinator; I did not re-read the runs for this entry)

| Item | Position |
|------|----------|
| Regression of record | CI push run **50742183282** at `543cb520`, attempt 1, 7 of 7 jobs success; E2E 3,012 passed plus 1 flaky that passed on retry (FLK-1178-01, a named pre-existing flake), 184 skipped by design, 0 failed; Vitest 633 files / 13,733 tests and 814 files / 19,653 tests (delta N-5 sections 1 to 3). Read by QA on 21 Dec |
| Package of record | Windows package run **50742183291**, `accucut-0.1.0-543cb52-win-x64.zip`, Pester 639 passed, 0 failed. **Built and CI-proven, not installed on any PC and not rehearsed** (KG-12): unchanged |
| DEF-200 | **2 of 2 at N-5** (DL-932, as relayed). The DEF-200 record file has not been updated for it |
| Open Sev-1 | **0**, if master rules DEF-152 closed on this report. **Until then it is 1 (DEF-152)** |
| Open Sev-2 | **DEF-171 and DEF-238**, each carried by the delivery lead's written word (DL-545, DL-935; DEF-238's word is read out at sign-off, DL-935 (6)). **DEF-131 is a third unless master closes it on H-2** (section 7, item 1) |
| Hand checks H-1, H-2, H-6, H-7 | All Pass as recorded, with the gaps of section 3, **except H-2 step 5 (not done; A9 (4) not shown)** |
| Residual risks | The iPad looks (section 6); H-2 step 5 not done (A9 (4) not shown on any device); the relay and the empty "What I saw" column; DEF-188 (Sev-3, open); FLK-1178-01; KG-12 (package not installed); the known limits A to F and DEF-235 to DEF-237 as listed in the sheet |
| QA recommendation for the hand-check scope | **ACCEPT**, on the condition that master rules sections 5 and 6 as proposed and DEF-171 and DEF-238 stay carried by the delivery lead's word. **I cannot say "no open Sev-1 or Sev-2" in QA's own sense: DEF-171 and DEF-238 are open and accepted, not fixed.** This is the same position as at DL-545 and DL-935 |

## Issues for other roles

- **master:** rulings on section 5 (H-1 PASS, DEF-152 and G8-C-DEF152-IOS close on the one device, iOS 27.0.1 and the Back arrow are now on record) and section 6 (the iPad lines as a known gap); DEF-131's close (section 7); the delivery lead's signature on the line.
- **orchestrator:** ask the one question of section 5, once, through the coordinator; do not hold for the answer. Ask the delivery lead's tester to fill in "What I saw" if any note exists.
- **product-manager:** the release-notes wording in section 6, if master agrees.
- **ux-expert:** none new. The "Quantity 0" mark inside a card (n5-recheck section 5) is still not seen on the running build.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/07-qa/hand-checks-N5-543cb520-results.md` (new), `docs/07-qa/dl-hand-checks-h1-h2-h6-h7-n2.md` (version stays 1.4: results block at the top, section 6 filled in), `docs/07-qa/defects/DEF-152-leave-guard-stale-row-entry-text-lost-after-a-row-link.md` (a dated entry appended; status unchanged). Nothing committed
- Jira / GitHub updates: none made (read only)
- Open questions: none (the one question of section 5 was answered on 22 Dec)
- Risks raised: none new; RISK-039's WebKit pass is met by this iPhone on QA's proposal
- Recommended next agent: master. Rule on H-1 / DEF-152 / G8-C-DEF152-IOS, on the iPad lines, and on DEF-131; then orchestrator for the records
