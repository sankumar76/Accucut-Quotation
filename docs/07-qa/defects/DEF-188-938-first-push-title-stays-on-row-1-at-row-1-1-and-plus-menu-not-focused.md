# DEF-188: On the first `master` push after #938 (`97869b2e`), `leave-guard-history.spec.ts:333` [desktop] saw the form title stay on row 1 for 15 s while the address was `?row=1.1`, and `estimate-review.spec.ts:312` [tablet] saw the "+" menu's first item never take focus (W-938)

> **Logged 2026-12-07 by qa-engineer on master's DL-616 (a).** Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233). Both lines passed on the retry; the run is green on attempt 1.

| Field | Value |
|-------|-------|
| Story / AC | DEF-174 slice 3b / AQP-540 (#938, the phone drawer and the rebuilt row press, leave guard and tree column); `leave-guard-history` c3b (DL-487, QLT-845-21); `estimate-review` AC-2 (ED-20, ED-23, ED-35: the Admin's keyboard-only tree work). Conformance area: WCAG 2.4.3 Focus Order (the menu), 3.2.2 / navigation (the title and the address) |
| Severity | **Sev-3 Moderate, provisional** (master's DL-616 (a)): each passed on the retry, a person can recover (reload, or open the menu again), no wrong data is shown or saved as far as the evidence shows. **Regrade to provisional Sev-2 at once** if the developer's read shows that a form's fields can belong to a row other than the one its title or the address names, or that typed text can be saved to a row the person did not open (DEF-152's class) |
| Priority | P2 (on the release head) |
| Type | **Product, not excluded** (possibly #938-caused); master's wording: "a11y and navigation". Not shown to be a test fault |
| Status | **New / Open (2026-12-07).** A cause-first read by #938's developer, read only, today (DL-616 (a)); no fix, budget, retry or wait change before master hears it, and a `src` fix gets the §9 (2) review and red first. **Watch W-938** until G8 |
| Found by / date | CI, read by qa-engineer, 2026-12-07 |
| Build / commit | `master` `97869b2e` (#938's squash; parent `e8c43255`, tree equal to head `d88e6f1c`), push run 47768250888 (attempt 1, all jobs green); Windows package run 47768250889 |
| Environment | GitHub-hosted runner, Stage 12, `next dev`, Chromium. Line 1: shard 4 (job 146458345594, draw 1.20); line 2: shard 2 (job 146458345557, draw 1.03) |
| Jira / GitHub | Jira **AQP-554** (priority Medium; "relates to" AQP-540) / GitHub **#988**. Labels: Jira `ai-delivery`, `aiid-DEF-188`, `agent-qa-engineer`, `bug`, `sev-3`, `product`, `hardening-window`, `final-review`, `watch-w938`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Related: DEF-174 (AQP-540), DEF-149 (AQP-506), DEF-155 (AQP-511, c3b's own near-budget record), DEF-176 (AQP-542) |

## Steps to Reproduce (CI only; no local reproduction was attempted)
1. **Line 1.** Run `tests/e2e/leave-guard-history.spec.ts:333` [desktop] (c3b second half, "a Forward made directly from the page entry reaches the guard's old entry"). The case ends: `window.history.forward()` (`:335`), the address expected to match `?row=1\.1` (`:336`, passed), then `#part-form-title` expected to contain "1.1" (`:337`, failed).
2. **Line 2.** Run `tests/e2e/estimate-review.spec.ts:312` [tablet] (AC-2, the Admin). In `addUnder` it focuses the row's "Add under" button, presses Enter, finds the menu with its three items (`:337` passed) and expects the first menu item to be focused (`:339`, failed).

## Expected Result
(1) After Forward reaches `?row=1.1`, the form shows row 1.1 (its title names it), as on `e8c43255`, where c3b passed at all three widths. (2) The menu opens with its first item focused (the case's own comment: "the keyboard alone, with no mouse and no focus call on an item").

## Actual Result
| Line | Case | Attempt 1 | Retry | What the log shows |
|------|------|-----------|-------|--------------------|
| 1 | `leave-guard-history:333` [desktop] | failed, 15.1 s | passed, 2.2 s (the serial group re-ran its first half, `:319`, 7.7 s) | `#part-form-title` "Received string: 1 · Main Assembly, no description yet" for the whole 15 s, 33 polls; the address already `?row=1.1` |
| 2 | `estimate-review:312` [tablet] | failed, 26.2 s | passed, 19.7 s | the menu item resolved 33 times (`div role="menuitem" tabindex="-1" ... aria-describedby="add-node-hint-SUB_ASSEMBLY"`), "unexpected value inactive" for 15 s |

The job tallies: shard 4 "1 flaky, 711 passed"; shard 2 "1 flaky, 709 passed". No other flaky or failed line in the run.

## Evidence
- Run 47768250888, jobs 146458345594 (shard 4) and 146458345557 (shard 2); logs read with `gh run view 47768250888 --job <id> --log`.
- Line 1: the case's other widths passed (`:319` 6.1 / 6.9 / 5.5 s, `:333` 2.7 / 1.6 s at [mobile] and [tablet]); on `e8c43255` the same pair (then `:293`, `:307`) passed at all widths (6.0 / 5.4 / 9.5 s and 1.7 / 2.1 / 3.4 s). #938 changed 44 lines of `leave-guard-history.spec.ts` and the case moved down 26 lines.
- Line 2: the case's other widths passed (16.7 s [mobile], 19.8 s [desktop]); on `e8c43255` it passed at 12.2 / 14.5 / 22.6 s (then `:282`). #938 changed 93 lines of `estimate-review.spec.ts`.
- #938's `src` diff (`git diff e8c43255 97869b2e --stat -- src`): 18 files, among them `row-press.ts`, `leave-guard.tsx`, `leave-asking.ts`, `tree-column.tsx`, `parts-tree-area.tsx`, `part-fields.tsx`, `review-tree-column.tsx`, `review-tree-editor.tsx`, `tree-button-stand-in.tsx`. Its `part-fields.tsx` change moved the title-focus effect (below 768 px it only takes focus from the "Parts tree" button or the page; from 768 px it is unchanged, RO-2) and removed the under-1024 px "fold" effect.

## DEF-176 check (master's DL-616 (a))
DEF-176 (closed on #948) is a **Tab from a row's field before the lazy toolbar body arrives skipping the row's move handle**; its failing assertion was `expect(handleOf(page,'1')).toBeFocused()` after a reload. Line 2 is a different step: the "Add under" button was focused by the test, Enter opened the menu, the menu and its items were on the page, and the first item was not focused. The stand-in of DEF-176's fix is for the handle only. **So line 2 does not match DEF-176's mechanism on the evidence and stays in this defect.** What they share is the lazy row toolbar; QA cannot exclude that the body arriving while the menu opens moves focus, and does not claim it.

## What is not known
(1) For line 1: what holds the title on row 1: a stale island, a cancelled read, or a lost refresh; whether `e8c43255` could do the same (c3b passed on every `master` push before); and, above all, **whether the form's fields still belonged to row 1 while the title and the address said 1.1** (this decides the regrade to Sev-2). The log shows only the title. (2) For line 2: what holds or takes the menu's focus (another control, the title-focus effect at 768 px, or the toolbar body arriving). (3) Whether the two lines share a cause. It is **one run**, two lines in two files and two widths.

## Route (master's DL-616 (a))
**Developer brief (#938's developer, read only, today):** from the job logs and the code, say for line 1 what makes the title stay on row 1 while the address is `?row=1.1` and whether `e8c43255` could do the same; for line 2 what holds the menu's focus; separate proof from inference; change no budget, retry or wait; report to master before any fix; a `src` fix gets the §9 (2) review and red first. **Watch W-938 (until G8):** any second attempt-1 failure of c3b, of the `addUnder` menu focus, or of any other `leave-guard-history` or `estimate-review` case on a `master` push comes to master the same day. DEF-174 stays open until the read shows #938 is not the cause or a fix merges. E1/E2 (DEF-152) on Railway waits for the read (a fix on a Back/Forward path means the device steps run again).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-554, GitHub #988) | qa-engineer | 2026-12-07 | this record; DL-616 (a) |
| Cause-first read | #938's developer | | |
| Graded / regraded | master | | |
| Fixed, if needed (`src` fix: §9 (2) review, red first) | developer | | |
| Verified (both cases attempt 1 at three widths on a `master` push, W-938 clean) | qa-engineer | | |

## Master's rulings on the developer's read (7 Dec 2026 UTC; DL-617; recorded by qa-engineer; test plan 0.3.275)
**(i) Sev-3 CONFIRMED, no Sev-2.** Proof by code, checked by master on `202c3633`: the title (`PartHead`), the row line and the form (`ReviewForm` `part=`) all come from the same `shown` row (`review-tree-editor.tsx:258-281`), so typed text can only be saved to the row the screen names. In the stuck case the screen shows row 1 throughout while the address says `?row=1.1`: a **stale address on a consistent screen**, a navigation defect (a reload, a copied link or the next Back/Forward lands on a row other than the one edited), not DEF-152's class. **Master's correction of DL-616 (a):** the Sev-2 test is that the **fields, or a save, belong to a row other than the one the screen names** (title, row line, form); an address that disagrees with a consistent screen is Sev-3. **Regrade to Sev-2 at once** if the trace shows that, in this state, the leave dialog names a row other than the screen's, or typed text is lost without the dialog. (The Sev-2 test in this record's Severity row is replaced by this wording.)
**(ii) One traced throwaway is allowed** (a draft PR from `master` `202c3633`, `.github/workflows/ci.yml` only; c3b and `estimate-review.spec.ts:312` at three widths, at least 20 attempts at the failing width; `--trace=retain-on-failure`; no gate switched off, no budget, wait, retry or `slow()` change; its readings count toward nothing: not W-938, RISK-031 or DEF-184). It must answer, for c3b, whether the router's request for `?row=1.1` was still in flight (LATE) or the network was idle and the island never opened 1.1 (STUCK, `followAddress`, `review-tree-edit.ts:87-94`); for `:312`, whether the menu content was remounted or the open was treated as a pointer open. A repro proves the state; no repro proves nothing, and DEF-188 then stays Sev-3 under W-938. A fix is ruled only on that report (§9 (2) review, red first). **(iii)** E1/E2 on Railway waits for the trace's answer, at most to the end of the delivery lead's day 2026-12-07; the device sheet now asks the title-versus-address observation. DEF-174 stays open.

## Related: DEF-189 and the W-938 extension (7 Dec 2026 UTC; qa-engineer; test plan 0.3.277; DL-618)
`estimate-review-tree-area.spec.ts:616` [mobile] failed both attempts on the `202c3633` push (30 s test time-outs); master ruled it a test over its budget, filed as **DEF-189** (AQP-555 / #990). It **joins DEF-188 and is regraded** if a repeat or a trace shows the title still on 1.1 more than 15 s after a press of row 1. **W-938 now covers every `estimate-review-tree-area` case**, with `estimate-review.spec.ts:312`'s projection recorded at each reading. On the `202c3633` push the c3b cases and `:312` passed attempt 1.

## Master's ruling on the #989 trace read (7 Dec 2026; DL-619; written by master)
**Sev-3 stays for both lines; the route changes.** The trace read (run 47780969113, comment 14233) did not reproduce c3b in 80 of 80 attempts at each width. It reproduced `:312` at [tablet] (3 of 80 with the `:339` shape): at the "figures cleared" refresh commit, the open "+" menu loses its first-item highlight, and focus moves to the menu box. Focus stays inside the open menu, and the arrow keys, Home, End and Escape still work (Radix `react-menu` 2.2.1), so this is not a 2.1.1 failure. **Regrade to Sev-2 at once** if focus leaves the open menu, the menu stops working by keyboard, or Enter adds a kind other than the highlighted one or adds under another row, or if the DL-617 c3b tests are met. **The `:312` line drops to Sev-4** if the probe proves the pointer route (mouse-only `onPointerLeave` under a stationary pointer). The fix is then test-side: park the pointer before the keyboard-only steps. **If the probe proves a remount, Sev-3 holds,** and a `src` fix follows with the §9 (2) review, red test first. **Probe throwaway:** tablet only, 80 attempts, observe-only probe. It runs after the DL-618 `:616` fix's CI run, and the coordinator is told before the push. Its report is due by the end of 2026-12-08. If there is no repro or no run by then, there is no further throwaway, and the line goes to the hardening window on code reasoning. **DEF-174:** the c3b line no longer holds it (it stays here under W-938). Closure waits on DEF-189's fix and on the `:312` route. **E1/E2 (DEF-152): go ahead now.**
