# DEF-238: Deadline time field drops the second digit typed: 11:35 is saved as 11:03 and 09 empties the hours box, on Assign task (SCR-04) and Reassign (Product; pre-existing since AQP-524 / #887; Sev-2, fix in the first update)

> Logged 2026-12-21 by qa-engineer, on the delivery lead's find on the hosted preview, master's grade (DL-935) and the delivery lead's decision ("Fix in first update"). From the Jira and GitHub records and a read of the code at `543cb520` (`git show`), read as data. **Nothing was run, built or dispatched, no local browser. The suspected cause is read from the code and is not yet proven by a test.**

| Field | Value |
|-------|-------|
| Story / AC | AQP-524 (the deadline time's own time field: hours and minutes empty until typed, AM/PM defaulting to AM, A or P to set it, arrows to step, auto-advance, accessible spinbuttons; the value stays 24-hour "HH:mm"; DL-525). Requirements: FR-032 (assign a task with "a deadline (date and time, IST)") and FR-040 (reassign a task or change its deadline, logged). Knock-on to FR-034 (queues sorted by deadline, Overdue tab) and FR-081 (the assignment e-mail prints the deadline). The text of AQP-524's own ACs was not read for this record: the field's behaviour above is as DL-525 states it |
| Severity | **Sev-2 Major** (master, DL-935 (5), confirmed). Rationale below |
| Priority | **P2** (Jira High). Placement: carried into the first update by the delivery lead's word; decision 5 of `g8-readiness-decisions.md`, G8 check 2 and RISK-061 |
| Type | **Product; pre-existing** (the component file is unchanged since `ebaca009`, #887, AQP-524, 30 Nov 2026), so it is in every head since then, N-5 included |
| Status | **Open. Fix in the first update (the delivery lead, 2026-12-21; DL-935).** N-5 `543cb520` stays frozen, the hand checks on sheet 1.3 go on at N-5, and this is not one of those checks. No code change before G8. The word reached master through a relay (DL-007): read out at sign-off with decision 5 and confirmed in the delivery lead's written G8 approval, or G8 check 2 is not met |
| Found by / date | The delivery lead, 2026-12-21, by hand on the hosted preview (N-5 `543cb520`), Assign task (SCR-04). Recorded by qa-engineer, 2026-12-21 |
| Build / commit | N-5 `543cb520`. Code read at that commit: `src/components/ui/time-field.tsx`, `src/lib/time-field.ts`, `tests/e2e/support/deadline-time.ts` |
| Environment | The hosted preview (a build of N-5), by hand, a keyboard. Synthetic data. Reassign uses the same `TimeField` component (rendered by `assign-fields.tsx`), so it has the same fault by reading; not yet seen by hand there |
| Jira / GitHub | [AQP-665](https://sankumar76.atlassian.net/browse/AQP-665) (Bug, High; labels ai-delivery, aiid-DEF-238, bug, first-update; relates to AQP-524) / [#1188](https://github.com/sankumar76/Accucut-Quotation/issues/1188) (open; labels bug, ai-delivery, sev-2 as read on 2026-12-21) |
| Related | DL-935 (the decision and master's terms for the fix); RISK-061 (12, amber); release notes known limit KG-13 (`docs/02-product/release-notes-r1-g8.md`); AQP-524, DL-525 (the field's design and the quick review that did not find this); DEF-171 (the other accepted open Sev-2, DL-544, DL-545); DL-007, DL-753 (c4) |

## Steps to Reproduce
Invented data only. As a Lead or Admin, with a keyboard, on the hosted preview at N-5:
1. Open Assign task (SCR-04). Choose any Engineer, a Customer Name, a Subject "Feed hopper bracket" and a Title. Set the Deadline date to a day in the future.
2. Click the "Deadline time" hours box (or Tab into it) and type `1135` then `A` (11, 35, AM).
3. Read the three boxes before saving. Then save, and read the deadline in the task and in the Engineer's queue.
4. Clear the field. In the hours box type `09`. Read the hours box.
5. Repeat steps 1 to 3 on Reassign (an Assign-ed task, then Reassign) with `1135A`.
6. Workaround check: set the hours and minutes with the Up and Down arrow keys instead. The typed time is then kept.

## Expected Result
What is typed is kept (AQP-524, DL-525: typing is the input the field was built for). `11` then `35` then `A` gives 11:35 AM, saved as 11:35. `09` gives hours "09". The value the form holds, the hidden `deadlineTime` input, is the 24-hour "HH:mm" of what was typed: "11:35".

## Actual Result
The second digit typed into a box is lost, with no message:
- **Minutes:** typing 35 shows 03 and the saved deadline is 11:03. Any minute from 10 to 59 typed by keyboard becomes `0X` (X is the first digit typed). Reported as seen: 11:35 saved as 11:03.
- **Hours:** typing 09 empties the hours box. Reported as seen. The hours 10 and 12 come out right, as reported.
- **Reassign** uses the same component. Same fault by reading; not yet seen.
- **Read from the code, not seen** (DL-935 (3)(a), (b); #1188's comment): a minute typed with its leading zero (01 to 05) is saved as 00, and the only typed minutes that are kept are 00 and a single digit 6 to 9. Hours typed with a leading zero (01 to 09) lose their digit by the same reading as 09 (the helper `fillDeadlineTime` always types two digits, so it would meet this for any hour 1 to 9; not seen).
- The wrong value shows in the boxes after the jump and in the reassign notice, but nothing warns the user. A Lead who saves without re-reading sends the Engineer a wrong deadline.

## Evidence
- The delivery lead's find, as recorded in AQP-665 and #1188 (11:35 saved as 11:03; 09 empties the hours). **No test run has shown it; no failing test exists yet.**
- Code read at `543cb520` (by master, DL-935 (3); re-read for this record). `TimeField.onType` (`time-field.tsx`) calls `apply(result.segments)`, then `move(segment, 1)`, which calls `focus()` on the next box, in the same handler. The left box's `onBlur` runs at once with the `segments` of its last render (the render before the typed digit), calls `settleSegments(segments)` (`src/lib/time-field.ts`: a one-digit minute is padded to `0X`, an hour of "0" becomes ""), and `apply()` writes that over the real value. Minutes 3 then 5: the stale "3" becomes "03" and replaces "35". Hours 0 then 9: the stale "0" becomes "" and replaces "9". Hours 1 then 1: the stale "1" settles to "1", so nothing is applied and "11" stays, as reported. The arrow keys (`onKeyDown`) apply a change without moving focus, so the workaround is sound by reading.
- **Why CI missed it.** `tests/e2e/support/deadline-time.ts` `fillDeadlineTime` types two-digit hours and minutes, but its callers at N-5 use only `:00` minutes and the hours 10, 12 and 09 (`assign-task.spec.ts:57`, `:294`, `:272`; `assign-folder-forms.spec.ts:50`; `reassign-task.spec.ts:118`). Hours 10 and 12 settle to the right value from a stale "1". The one case that types 09, `assign-task.spec.ts:272` (AC-3, a deadline in the past), checks only the summary line "Choose a deadline later than now.", which an empty time also gives (`lib/tasks/assign.ts`, no `deadlineAt`), so it passes with or without the fault, although its title says "what was typed is kept". `expectDeadlineTime` has one caller (`reassign-task.spec.ts:78`, a seeded "10:00"). `time-field-component.test.ts` renders static markup and types nothing; `time-field.test.ts` tests the pure rules, which are right: the fault is in the wiring. The project has no DOM testing library, so a typing test is an E2E test. Lesson for later gates (DL-935 (4)): an assertion that is the same for the right outcome and the wrong one cannot catch the wrong one.

### Severity rationale (DL-935 (5))
**Sev-2:** assigning and reassigning are core Lead and Admin actions and the Engineer works to the deadline; the field stores a value other than the one typed, with no message, for almost every typed minute; typing is the input the field was built for. **Not Sev-1:** one field only; no cost figure, sign-in, access or approval path is touched; the wrong value is visible in the boxes and in the reassign notice; a workaround exists; a reassign with the arrow keys corrects it. **Not Sev-3:** the wrong value is stored with no warning, and the workaround is slow and not obvious.

### Data impact
A task assigned or reassigned by typing the time since 30 Nov may hold a wrong deadline (and the assignment e-mail, the due and Overdue marks follow it). That is preview data, not production data: G8 is not a go-live (DL-753 (c4), DL-935 (7)). Nothing was checked in the preview's data for this record.

## Suspected Area
`src/components/ui/time-field.tsx`: `onBlur` settles from the `segments` of the last render, after `onType` has moved focus in the same event. Not proven by a test. Fix as master's term (iii): keep the latest segments in a ref, updated in `apply()` and in the value sync (the line that reparses `value`), and settle from that ref in `onBlur`. The developer decides the exact wiring and states it in the PR.

## Decision
The delivery lead, 2026-12-21: **"Fix in first update"** (relayed by the coordinator; DL-935 (1)). No fix before G8: a product change would unfreeze N-5 and restart its regression, package, DEF-200 legs and hand checks (not chosen). Known limit KG-13 in the release notes gives the workaround ("Set the hours and the minutes with the Up and Down arrow keys, not by typing, and check the time shown on the screen before saving"). No date is set for the first update. If CLAUDE.md section 9 is still in force when the fix is made, it is a critical story under section 9 (2) (a deadline saved wrong counts as corrupted data) and gets one combined security-and-quality review before merge; otherwise G6 and G7 apply.

## Traceability
| To | Link |
|----|------|
| Jira Bug | AQP-665 (relates to AQP-524) |
| GitHub issue | #1188 and its comment 7921028555 (the correction to "why CI missed it", and the two test additions) |
| Decision | DL-935, items (1) to (8), master's terms for the fix in (7) |
| Risk | RISK-061 (Product / data correctness, 4 x 3 = 12, amber) |
| Release notes | KG-13 (known limit with workaround; "Fixed in the first update after G8") |
| Requirements | FR-032, FR-040 (and FR-034, FR-081 by effect); AQP-524 / DL-525 |
| Code | `src/components/ui/time-field.tsx` (`onType`, `move`, `onBlur`, `apply`), `src/lib/time-field.ts` (`settleSegments`), `src/components/features/tasks/assign-fields.tsx` |
| Tests | `tests/e2e/support/deadline-time.ts`, `tests/e2e/assign-task.spec.ts:272`, `tests/e2e/reassign-task.spec.ts`, `tests/unit/time-field-component.test.ts`, `tests/unit/time-field.test.ts` |

## Regression tests the fix must add (master's terms, DL-935 (7); test-first, red before green)
Each case reads the **hidden `deadlineTime` input** with `toHaveValue` (through `expectDeadlineTime`), and also the three visible boxes. No existing assertion is weakened.
1. **Assign, 11:35 AM:** type 11, 35, A; expect "11:35". Red at N-5 (reads "11:03").
2. **Assign, 09:45 AM:** type 09, 45, A; expect "09:45". Red at N-5 (hours empty).
3. **Reassign, the same two cases** (11:35 A, 09:45 A), on `reassign-task.spec.ts`.
4. **The "09:00" refusal case at `assign-task.spec.ts:272`** also checks that the typed time is kept ("09:00"), as its title says (term i). The refusal message stays checked.
5. **A minute with a leading zero** (for example 05; term ii): type the hours and "05"; expect "05", not "00". Add 06 to 09 typed as two digits and a single digit 6 to 9, on the same reading.
6. **A PM case** (for example 02:30 P, expect "14:30") to keep the 12-hour to 24-hour conversion covered with a typed non-zero minute (DL-525's risk).
7. **Behaviour that must not change** (guards for the fix): a half-typed single minute digit left by Tab still settles to `0X` (the purpose of `settleSegments`); a single typed hour "0" left by Tab still settles to empty; the hours 10 and 12 still work; the Up and Down arrow keys still step and keep the time; a form reset or a value set from outside still shows in the boxes (the value sync).
8. If the fix changes `settleSegments` or adds a pure helper, a unit test in `time-field.test.ts` for it. A component-level typing test is E2E only (no DOM testing library in the project), so it stays in Playwright at the three widths.
9. **Verification by QA:** the cases run red on a head without the fix (the failing output kept as evidence), then green with it; the full regression; and a hand check on Assign and Reassign by keyboard at the three widths.

## Test plan
**Yes, the test plan needs a line** (QA owns it; not edited in this run, which was the defect record only): (a) DEF-238 on the open Sev-2 list next to DEF-171, carried into the first update by the delivery lead's word (DL-935); (b) the first-update regression additions above (cases 1 to 9) under the Assign and Reassign rows; (c) the lesson as an acceptance-test rule, that a test of "what was typed is kept" reads the value back (`toHaveValue`) and does not rely on a message an empty value also gives. Next test-plan version to carry it.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | first update, test-first, on DL-935 (7)'s terms |
| Regression test added | developer | | cases 1 to 7 above, red before green |
| Verified | qa-engineer | | |

## Issues for other roles
- developer (first update): the fix and the test additions above; state the ref wiring in the PR. Treat as a critical story if CLAUDE.md section 9 still applies.
- master: DL-935 already carries the G8 effect; the delivery lead's confirmation of the relayed word is needed at sign-off.
- product-manager: KG-13 is the known-limit line; it must stay until the fix ships.
- orchestrator: no new Jira or GitHub write is needed from this record; AQP-665 and #1188 already exist.
