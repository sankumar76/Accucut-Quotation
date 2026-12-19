# DEF-236: keyboard focus onto the first link of the side navigation scrolls the page up 6 px, twice in one walk (desktop, 1024 px and up; Product; Sev-4, provisional)

> Logged 2026-12-18 by qa-engineer on the coordinator's ruling (Sev-4, for the first update, split out of #1157), from the job log of #1157's run 50412309021 read as data. **Nothing was run, no local browser.** The grade is provisional until master gives one. Master's investigation notes are DL-876 B1 and B2.

| Field | Value |
|-------|-------|
| Story / AC | The side navigation of every signed-in page (`app-shell.tsx:121`, the `aside`); found by the DEF-235 (2d) walk of #1157 (AQP-656) |
| Severity | **Sev-4 Minor** (confirmed by master, DL-890 (2); was provisional) |
| Priority | **P4** (Jira Low). Placement: the first update, not fix PR 1 |
| Type | **Product; pre-existing by reading, not measured on master.** The `aside` and the page's `scroll-padding-top` are both on master; the walk that shows it is new. |
| Status | **Accepted as a G8 known limit for the first update, 2026-12-19 (delivery lead; DL-890).** Open, no fix PR before G8 |
| Found by / date | qa-engineer, 2026-12-18, from #1157's run 50412309021 (head 945bb3a6, holds master 7eb85cff) |
| Environment | CI, Playwright [desktop] project, the Lead, 1024 x 768, a mouse; the aside is not shown below 1024 px, so [tablet] and [mobile] skip the case. Synthetic data. |
| Jira / GitHub | [AQP-663](https://sankumar76.atlassian.net/browse/AQP-663) (Bug, Low; labels ai-delivery, aiid-DEF-236, agent-qa-engineer, bug, sev-4, final-review; relates to AQP-656 and AQP-662) / [#1160](https://github.com/sankumar76/Accucut-Quotation/issues/1160) (bug, sev-4, ai-delivery, final-review) |
| Related | DEF-235 (AQP-662, #1159; the bars); AQP-656 (#1157); DL-874, DL-876 B1 and B2; `src/app/globals.css:321` |

## Steps to Reproduce
Invented data only. Read from the failing case `tests/e2e/sticky-bar-focus.spec.ts:297` ("the side navigation on the Lead's page"), which walks `aside[data-on-dark]`.
1. Sign in as the Lead and open a Draft with a Main Assembly and one Part at `?row=1.1`, window 1024 x 768. The page is scrolled to its middle (scrollY 1297 in the first try).
2. Focus the stop just before the aside (the account button of the top bar) without scrolling, and press Tab: focus goes onto the first link of the side navigation.
3. Press Tab four more times (controls 2 to 5), then Shift+Tab back through controls 4, 3 and 2, then Shift+Tab onto control 1.
4. Read `window.scrollY` after every key.

## Expected Result
Keyboard focus moving along links that are all in view does not move the page (the same expectation as DEF-235).

## Actual Result
| Step | scrollY after | Moved by this step |
|------|------|------|
| start | 1297 | |
| Tab from the account button onto control 1 | **1291** | **6 px up** (two scroll events, both at 1291) |
| Tab onto controls 2, 3, 4, 5 | 1291 | none |
| Shift+Tab back onto controls 4, 3, 2 | 1291 | none |
| Shift+Tab back onto control 1 | **1285** | **6 px up** (two scroll events, both at 1285) |
| Shift+Tab from `a#:Task queue` (the stop after the aside) onto the last control | 1285 | none |

The retry reads the same, from 1298: 1292, then 1286. The case's failure list shows ten lines, "6 px away" and "12 px away", because every step is measured against the position at the start of the walk, not against the step before; the page moved at **two steps only, both onto the first link**, 6 px each. (The hand-off that sent this defect read it as every step moving; the print does not show that.)

The other walks of the same run passed at [desktop], including all four bars (`:252` the review action bar, `:259` the Lead's top bar, `:272` the calculate bar, `:279` the Engineer's top bar and section strip), the review tree card (`:305`) and the cost-details tree panel (`:313`).

## Evidence
- Run 50412309021, shard 5 of 5 (job 155541744752), `sticky-bar-focus.spec.ts:297` [desktop], tests 557 (first try, 9.6 s) and 560 (retry, 8.9 s). Assertion text: "side navigation: Tab from button#:EL E2E Lead Lead onto the first control: after Tab the page scrolled from 1297.0 px (seen 1291.0, 1291.0), 6.0 px away" and "Shift+Tab back onto control 1: ... (seen 1285.0, 1285.0), 12.0 px away".
- The aside: `app-shell.tsx:121` `sticky top-(--topbar-h) hidden h-[calc(100vh-var(--topbar-h))] overflow-y-auto ... lg:block`, no `data-sticky-bar`, so the DEF-235 rule (`[data-sticky-bar] *`) does not apply to it and `use-sticky-offsets.ts` does not measure it.

## Suspected Area (a reading of the print, not shown)
The move comes only at focus onto the first link, 6 px each time, and the page moves up. That fits the first link sitting about 6 px inside the page's `scroll-padding-top` (the aside's top is the top bar's bottom, `--topbar-h` 64 px; the padding is the measured bar height plus a gap), so the browser scrolls the document to bring it out of the padding, as for the bars. Not shown by this run, per master's B1:
- **Document scroll or the aside's own scroll:** the print counts `window` scroll events and `window.scrollY`, so it is the document; the aside's `scrollTop` was not read.
- **Timing:** the move was not tied to the `focusin` of the control (no per-step event log).
- **No product call:** no wrapper was in place; code reading finds no `scrollIntoView` in `src/components/shared`, and the `focus()` calls there (menu button, account menu panel, error summary, the main heading after a navigation) are not on this path. Not exhaustive.
- **A negative scroll margin removes it:** not run. Master's candidate (B2) is one selector, `aside[data-on-dark]` (the side navigation only; `sheet.tsx`'s `data-on-dark` is a `div`), with the DEF-235 declarations, CSS only, 0 B of JavaScript.
- #1157's side-navigation walk stays a print and will record the per-step scrollY and scrollTop for this.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | CSS only, after the investigation |
| Regression test added | developer | | the (2d) side-navigation walk, from a print to an assertion |
| Verified | qa-engineer | | on the run of record, then the merge-head run |

## Issues for other roles
- **master:** the grade (Sev-4 is the coordinator's ruling), the B1 evidence once the print has scrollTop, and the B2 selector.
- **developer (#1157):** the walk compares every step with the walk's start (`press`, `sticky-bar-focus.spec.ts:105-114`), so one early move makes every later step fail. Comparing with the step before would show where a page moves.

---
## Delivery lead's acceptance, 2026-12-19 (DL-890; recorded as relayed by the coordinator through the orchestrator; qa-engineer)

The delivery lead accepted DEF-236 on 2026-12-19 as a **G8 known limit, first update**, with DEF-235 (AQP-662, #1159) going with it. **No PR for it merges to `master` before G8**; work on `fix/AQP-662-sticky-focus` (and any branch for DEF-236) resumes only after G8 (DL-890 (3)(a)). What the limit is: Tab onto the first side-navigation link scrolls the page up 6 px, twice in a full walk, desktop 1024 px and wider. Grade: Sev-4 (master, DL-890 (2)). Jira AQP-663 carries the label `known-limit` (the label AQP-656 and AQP-660 already carry; added 2026-12-19). It is item (A10) of the known-limits list in DL-890 (4), for the hand-check sheet, and in decision 5 of `g8-readiness-decisions.md`. Earlier text in this file that says the fix goes in #1157 before G8 is superseded by this decision: the CSS and tests were removed from #1157 (DL-878 (3)) and the fix is not made before G8. The defect is not closed; the status stays open until the fix merges after G8.
