# DEF-235: SCR-06 keyboard focus into a sticky bar (Tab or Shift+Tab onto Calculate) scrolls the page 326 to 945 px with no press and no message (Product; pre-existing; Sev-3, provisional)

> Logged 2026-12-18 by qa-engineer on the coordinator's ruling, from the read of probe run 50357124943 (a read-only reading of its extract; nothing was run, no local browser). **The grade is provisional until master gives one.** The scope (which bars) is being confirmed by master.

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.04 (AQP-321, Recalculate) and the SCR-06 review action bar; found while classifying #1157 (AQP-656) under DL-865 and DL-869 |
| Severity | **Sev-3 Moderate** (graded by master, DL-874 and DL-890 (2); was provisional) |
| Priority | **P3** (Jira Medium) |
| Type | **Product; pre-existing** (the coordinator's ruling). The baseline that would show it on `master` 8999a282 with none of PR 1's CSS is DL-871's conditional branch, not yet read. |
| Status | **Accepted as a G8 known limit for the first update, 2026-12-19 (delivery lead; DL-890).** Open, no fix PR before G8 |
| Found by / date | qa-engineer, 2026-12-18 (probe commit b00d882c on #1157, DL-869 and DL-873) |
| Build / commit | probe `b00d882caf0e80e08f3acaed8d07159812401f9a` on #1157's head (`f6f86401` plus the probe); the CSS involved is on `master` |
| Environment | CI, Playwright desktop project, the Lead, SCR-06, a mouse (`pointer: fine`), 1024 x 768 and 768 x 1024; synthetic data |
| Jira / GitHub | [AQP-662](https://sankumar76.atlassian.net/browse/AQP-662) (Bug, Medium; labels ai-delivery, aiid-DEF-235, agent-qa-engineer, bug, sev-3, final-review; relates to AQP-656) / [#1159](https://github.com/sankumar76/Accucut-Quotation/issues/1159) (bug, sev-3, ai-delivery, final-review) |
| Related | AQP-656 (#1157); DL-865, DL-869, DL-871, DL-873; DEF-234 (the same page's target-size link); `src/app/globals.css:321` |

## Steps to Reproduce
Invented data only. Read from the probe's own prints; the cases are the probe's P-key cases (recording only).
1. Sign in as the Lead and open a never-calculated estimate on SCR-06 with a mouse (`pointer: fine`), window 1024 x 768, then 768 x 1024. No message is in the bar (no failed Recalculate).
2. Focus "Ignore RFQ" in the review action bar without scrolling (the probe uses `focus({ preventScroll: true })`). Page scroll stays at 0.
3. Press Tab once. Focus moves to "Calculate", in the same bar.
4. Read the page scroll. (For the second part: start Calculate so the busy state shows, press Tab, which leaves the bar onto a Next.js portal element, then Shift+Tab, which returns to "Calculate". Read the scroll again.)

## Expected Result
Keyboard focus moving between two controls that are both already in view, in a bar that is fixed to the bottom of the window, does not move the page. (WCAG 2.4.11 asks that a focused control is not hidden; it does not ask that the page jumps.)

## Actual Result
| Look | Step | scrollY before | scrollY after |
|------|------|------|------|
| 1024 x 768, never | Tab from Ignore RFQ to Calculate | 0 | **326** |
| 1024 x 768, never | later, Shift+Tab back onto Calculate (busy) | 326 | **689** |
| 768 x 1024, never | Tab from Ignore RFQ to Calculate | 0 | **454** |
| 768 x 1024, never | later, Shift+Tab back onto Calculate (busy) | 454 | **945** |

The bar is at y 699 to 768 (1024 x 768) and 955 to 1024 (768 x 1024) in the first rows, so Calculate is in view before the Tab. The same P-key cases with a scroll-margin rule added by the probe settle at **scrollY 0** at both sizes. A real mouse press does not jump: the P-mouse cases read scrollY 0 at the press (768 x 1024, `focusin` at 0). The jump on a Playwright `click()` is Playwright's own click scroll (P-click: `pointerdown` already at 326 and 454, before `focusin`), a test route and not this defect.

## Evidence
- Run 50357124943, the probe commit b00d882c; extract `probe.txt` (the scratchpad copy of the probe prints, not kept in the repo). Lines read: `P-key no-rule 1024x768`: `keydown ... key Tab` at scrollY 0, `focusin ... button#review-calculate` at scrollY 326, then `scroll ... target document` at 326; `Shift+Tab` `focusin button#review-calculate` at 689; settled 689. `P-key no-rule 768x1024`: settled 945.
- `P-key rule 1024x768` and `768x1024`: `focusin button#review-calculate` at scrollY 0, settled 0.
- No product `focus()` or scroll call was logged on this path (DL-869 (3): `recalculate-button.tsx:64`, `:120` and `calculate-button.ts:12-17` do not run on a plain failed press).
- `P-link` (the "View cost details" link, Tab onto it): scrollY 21; the link stays clear of the bar and the header at both sizes (link y 667 to 691 against the bar at 699). Not part of this defect.

## Suspected Area
The browser's native scroll on focus, against `html { scroll-padding-bottom: var(--sticky-bottom, var(--s-2)) }` at `src/app/globals.css:321` (the padding is measured from the sticky bars by `use-sticky-offsets.ts`, WCAG 2.4.11; in place since 2026-11-04). The probe's scroll-margin rule removes the jump in the probe's own cases, which points at CSS and not at a product `focus()` call. Probably every sticky bar with focusable controls (the review bar, the Engineer's calculate bar, the header); **master is confirming the list, and QA has not read the other bars.** DL-871's baseline on `master` without PR 1's CSS would settle "pre-existing" by measurement; until then it rests on the coordinator's ruling.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | CSS only, in #1157, before G8 (the coordinator's ruling) |
| Regression test added | developer | | a test of Tab onto Calculate with no scroll, at 1024 x 768 and 768 x 1024 |
| Verified | qa-engineer | | on #1157's run of record, then the merge-head run |

## Issues for other roles
- **master:** the grade (Sev-3 is provisional), the list of bars in scope, and whether DL-871's baseline is still wanted once the fix is in #1157.
- **coordinator:** the probe code (`[PROBE]` cases, `addStyleTag`, the focus wrapper, every `probe` name) must be out of #1157's squash diff; QA's check (DL-873) stands.

---
## Delivery lead's acceptance, 2026-12-19 (DL-890; recorded as relayed by the coordinator through the orchestrator; qa-engineer)

The delivery lead accepted DEF-235 on 2026-12-19 as a **G8 known limit, first update**, with DEF-236 (AQP-663, #1160) going with it. **No PR for it merges to `master` before G8**; work on `fix/AQP-662-sticky-focus` (and any branch for DEF-236) resumes only after G8 (DL-890 (3)(a)). What the limit is: keyboard focus into a sticky bar jumps the page about 300 to 950 px with no press; focus is never hidden; pre-existing (`html` scroll padding, `globals.css:320-321`, since 2026-11-04). Grade: Sev-3 (master, DL-890 (2)). Jira AQP-662 carries the label `known-limit` (the label AQP-656 and AQP-660 already carry; added 2026-12-19). It is item (A9) of the known-limits list in DL-890 (4), for the hand-check sheet, and in decision 5 of `g8-readiness-decisions.md`. Earlier text in this file that says the fix goes in #1157 before G8 is superseded by this decision: the CSS and tests were removed from #1157 (DL-878 (3)) and the fix is not made before G8. The defect is not closed; the status stays open until the fix merges after G8.
