# DEF-234: SCR-06 Lead review page at 1024 x 768 with a mouse, never-calculated state: axe `target-size` (serious, WCAG 2.2 AA SC 2.5.8) on the "View cost details" link, an inline line about 16 px high within 24 px of the account menu button (Product, accessibility; pre-existing by code reading, unmeasured; Sev-2, P2, fix in PR 2)

> Logged 2026-12-18 by qa-engineer on master's DL-852 (4) and the coordinator's rulings as relayed ("no control run; FIX before N-double-prime, in PR 2; the link only; the 8 px change accepted"). Read only: the decision log. The code lines are as DL-852 (4) quotes them at `cc89d87b`, where master read `touch-link.ts`, `review-row-line.tsx` and `account-trigger.tsx` and agreed with the developer's reading. **Nothing was built, run or measured by QA; no browser of any kind.** Master's record: **"pre-existing by code reading, unmeasured"**.

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.03 (AQP-320, Cost details and the Lead's row lines) and STORY-06.02 (AQP-319, the estimate review): the SCR-06 row line "View cost details". NFR on target size: NFR-017 (the 44 px touch target; DEF-079). WCAG 2.2 AA SC 2.5.8 Target Size (Minimum). |
| Severity | **Sev-2 Major** (DL-852 (4); DL-094, as DL-810 C-27: a WCAG 2.2 AA failure on a delivered screen). **Provisional on the reading** (see "Re-grade"). |
| Priority | **P2** (Jira High). An open Sev-2 **blocks G8** (DL-094) until PR 2 merges green: it is fixed before N-double-prime. |
| Type | **Product, accessibility conformance.** Pre-existing: PR #1154's diff touches none of this code. Origin: DEF-079's `TOUCH_LINK` rule for a mouse from 1024 px (AQP-422), met by the never state's layout. |
| Status | **CLOSED (Verified), 2026-12-18**: fixed by PR #1156 (`master` 8999a282) and verified on its merge-head run 50333165980 (see "Verification and closure"). History: New, 2026-12-18. To be fixed in fix PR 2 (branch `fix/AQP-653-scr06-row-wrap`, not yet pushed at filing; developer, test-first), under DL-852 (d1) to (d6). |
| Found by / date | The developer's new spec on PR #1154 (fix PR 1), CI run **50298366520**, 2026-12-18: the axe scan at 1024 x 768 in the never state, both attempts. Graded by master, DL-852 (4). Filed by qa-engineer 2026-12-18. |
| Build / commit | `cc89d87b897cfa78baed8f049d9aa19ebb89f38d` (N-prime, `master`); the same code on PR #1154's head. |
| Environment | CI: GitHub-hosted runner, Playwright Chromium, axe (project tags), 1024 x 768 with a mouse (`pointer: fine`), the Lead's SCR-06. Not reproduced by QA. |
| Jira / GitHub | [AQP-661](https://sankumar76.atlassian.net/browse/AQP-661) (Bug, priority High; labels ai-delivery, aiid-DEF-234, agent-qa-engineer, bug, sev-2, final-review, a11y; "relates to" AQP-656, AQP-321 and AQP-422) / [#1155](https://github.com/sankumar76/Accucut-Quotation/issues/1155) (bug, sev-2, ai-delivery, final-review). Searched first: JQL on `aiid-DEF-234`, on "target-size" and on "View cost details" (only DEF-079, AQP-422, and other cost-link records, none for this); GitHub search for DEF-234 and "target-size" (nothing for this). |
| Related | DEF-079 (AQP-422, the origin: `TOUCH_LINK`); DEF-224 (AQP-651, the same link's row wrap with a mouse); DEF-201 (AQP-568, the link's edge-tap case); DEF-229 (AQP-656, the PR 1 record); PR #1154; DL-094, DL-553, DL-810, DL-850 C12, DL-852. |

## Steps to Reproduce (by CI evidence and code reading; no local reproduction was attempted)
Invented data only.
1. Open an estimate in the **never-calculated** state as the Lead (an estimate that has a tree and has never been calculated).
2. Use a mouse (`pointer: fine`), window 1024 x 768, at the top of the page.
3. Run axe with the project's tags on the page (the rule `target-size`).
4. Read the "View cost details" link of the first row line, and the account menu button in the sticky top bar.

## Expected Result
Every target is at least 24 x 24 CSS px, or has no other target within a 24 px circle around its centre (WCAG 2.2 SC 2.5.8). axe reports no `target-size` violation, as it does in the cleared and unlocked states at 1024 px.

## Actual Result
axe reports `target-size`, impact **serious**, in the never-calculated state at 1024 x 768, on both attempts (cleared and unlocked pass at 1024). Node: `.fine-wide\:inline`; neighbour: `.md\:pr-s-3` (as the CI log prints them).

**By code reading (master agrees):** the node is the "View cost details" link of `ReviewRowLine` (`src/components/features/estimate-review/review-row-line.tsx:45`, class `TOUCH_LINK`). From 1024 px with a mouse, `TOUCH_LINK` (`src/components/shared/touch-link.ts`) makes it `fine-wide:inline fine-wide:min-h-0`: a plain inline link about 16 px high. Its neighbour is the account menu button (`src/components/shared/account-trigger.tsx:50`) in the sticky top bar. In the never-calculated state no notice sits above the inputs, so the link is the highest on the page and within 24 px of the button. The geometry is **not measured**.

## Evidence
- CI run **50298366520** (PR #1154, head as of that run): the axe `target-size` result in the "never" state at 1024 x 768, serious, both attempts; cleared and unlocked pass at 1024 (DL-852 (4)).
- No existing scan reads this page at 1024 px with a mouse: `tests/e2e/estimate-review.spec.ts:460` and `:498` scan at 360, 768 and 1366 (DL-852 (4)).
- PR #1154's diff touches none of `touch-link.ts`, `review-row-line.tsx` or `account-trigger.tsx`.
- DL-852 (4) in `docs/00-governance/decision-log.md` (master read the three files at `cc89d87b`).

## Re-grade (master, DL-852 (4))
The grade is provisional on the reading. If PR 2's geometry (condition d4) shows that the hit was only an **overlap under the sticky bar** (DL-553), master re-grades it as a **WCAG 2.4.11 (Focus Not Obscured)** matter, with the same fix route. The action is the same at any grade (fixed before N-double-prime), so no control run was made.

## Suspected Area
- `src/components/shared/touch-link.ts` (`TOUCH_LINK`: the mouse form from 1024 px is `fine-wide:inline fine-wide:min-h-0`; a non-replaced inline box ignores `min-height`).
- `src/components/features/estimate-review/review-row-line.tsx:45` (the link) and `src/components/shared/account-trigger.tsx:50` (the neighbour).

## Fix & Verification  _(developer / qa-engineer)_
**Fix PR 2** (`fix/AQP-653-scr06-row-wrap`; DL-852 (4) conditions):
- **(d1)** On this one link only, not on `TOUCH_LINK` (the queue's task-code link is not changed).
- **(d2)** `fine-wide:min-h-6` alone does not work: with a mouse the link is `display: inline`, and `min-height` does not apply to a non-replaced inline box. Make the link a box with a mouse (for example `fine-wide:inline-flex fine-wide:items-center` with `fine-wide:min-h-6`). The test asserts the link's **rect is at least 24 px high**, not only the class.
- **(d3)** A new axe scan of the Lead's page at 1024 x 768 with a mouse in **all four states** (never, cleared, unlocked, approved), with no exception and no change to the axe helper or its rules (DL-553 (iii)).
- **(d4)** In each state, by geometry, the link is clear of every `[data-sticky-bar]` rect, at the scan's position and at the page's top (DL-553 (i) to (iii)).
- **(d5)** The visible row-line change of about 8 px is the coordinator's acceptance. Every SCR-06 pin it shifts is re-pinned from CI's print, listed in PR 2's old/new table (DL-850 C12) and **confirmed by QA**. A shifted value may differ from its DL-850 value only by the link's growth (8 px, plus or minus 2) or not at all; any other move comes to master.
- **(d6)** PR 1's failing check at 1024 is not edited: it goes green once PR 1 is updated from `master` after PR 2.

**QA's part:** confirm PR 2's old/new table row by row (each shifted pin moves by 8 px plus or minus 2 or not at all), read the new scan's four states and the geometry check, and verify at N-double-prime that the axe `target-size` result is clean at 1024 x 768 with a mouse in the four states, and that the 8 px change appears only on the row lines named.

| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Found by CI (axe `target-size`, never state, 1024 x 768) | developer (PR #1154's spec) | 2026-12-18 | run 50298366520 |
| Graded Sev-2 (provisional on the reading) | master | 2026-12-18 | DL-852 (4) |
| Logged | qa-engineer | 2026-12-18 | AQP-661 / #1155 |
| Fixed (a 24 px box for this link with a mouse) | developer | 2026-12-18 | fix PR 2 (#1156), `fix/AQP-653-scr06-row-wrap`, commits 740f501d and 110dae0e (the second sets `min-h-[24px]`: the theme has no `min-h-6`); merged as `master` 8999a282 |
| Regression tests added (axe at 1024 x 768 mouse, four states; rect at least 24 px; clearance of `[data-sticky-bar]`; WCAG 2.4.11 Tab check) | developer | 2026-12-18 | the same PR: `tests/e2e/estimate-review-target-size.spec.ts` (DL-858 (3a) to (3c)); `tests/unit/review-assembly-row.test.ts` |
| Old/new table confirmed | qa-engineer | 2026-12-18 | 146 pins, 1,787 assertions, 0 mismatches against run 50327548360 (and 50317599306); no test weakened; recorded in DL-861 |
| **Verified and CLOSED** on the merge-head run | qa-engineer | 2026-12-18 | run **50333165980** (head e5a500f4, attempt 1), DL-853 (1), DL-858 (3d); see "Verification and closure" |

## Verification and closure (qa-engineer, 2026-12-18; DL-853 (1), DL-858 (3d), DL-861)
**CLOSED (Verified).** Jira AQP-661 is Done and GitHub #1155 is closed as completed, each with an evidence comment. Evidence is the merge-head run **50333165980** (PR #1156 head e5a500f4, merged as `master` 8999a282). The job logs were read as data; nothing was run locally and no browser was used.
- **Run:** all 7 jobs `success` on attempt 1. There is no `(retry #` line, no failed test and no `document-title` in any of the six job logs. Shard 4 (job 155265888995) shows 609 passed, 21 skipped, no flaky: the shard that held DEF-161's `:317` in the intermediate run 50327548360 has no both-tries `document-title` failure here (DL-858 (3d)).
- **The target-size case** (`estimate-review-target-size.spec.ts:113`, [desktop]; mobile and tablet skip by design) passed on **attempt 1, 34.0 s**. Axe with `target-size` at 1024 x 768 with a mouse, in all four states (never, cleared, unlocked, approved), no exception and no rule left out.
- **Height:** the `[DEF-234]` prints read the link at **24.00 px** in all 12 reads (at the top, after Tab, and where the scan reads it), in all four states (the same in the intermediate run 50327548360).
- **WCAG 2.4.11 Tab check** (DL-858 (3c)): after one Tab the link has the focus in all four states, is clear of every `[data-sticky-bar]` rect and is inside the viewport. After Tab: never 667 to 691 px (bottom bar from 699; the link was 688 to 712 before), cleared 368 to 392, unlocked 396 to 420, approved 396 to 420.
- **Unit:** `scr06-row-wrap-css.test.ts` (15) and `review-assembly-row.test.ts` (6; the link's class string) pass in both unit passes (13,560 and 19,480 tests). Stage 11b: `/estimates/[code]` 196,964 B, under RISK-060's 197,000 B.
- **Information only (DL-858 (3b)):** in the never state at 768 px the link rests partly under the bottom bar before any scroll (688 to 712 against a bar from 699). This is not a WCAG 2.4.11 failure, which is about the focused element, and Tab scrolls it clear. The grade (Sev-2, SC 2.5.8) stands as filed; the 2.4.11 re-grade route of DL-852 (4) was not needed.
- **Scope of the evidence:** CI, desktop project, 1024 x 768 with a mouse (the failing configuration). The 44 px of a finger and of the phones is pinned by the unit test (`TOUCH_LINK` unchanged).
- **Still to read at N-double-prime** (a regression read, no longer a condition for closing): that the 8 px row-line growth shows only on the row lines named, and the next scan of the page stays clean. A new target-size failure on this page is a new defect that cites this one.

## Issues for other roles
- **master:** G8-C-DEF234 is marked Met in `docs/00-governance/g8-readiness-decisions.md` (DL-861: QA's to mark). The grade stands as Sev-2 (no re-grade).
- **ux-expert:** the 8 px growth of the row line is accepted by the coordinator; the N-double-prime reading should name the row lines it changes.
- **developer:** do not change `TOUCH_LINK` or the axe helper (d1, d3); the queue's task-code link is out of scope.
