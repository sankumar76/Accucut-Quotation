# DEF-145: late layout shift above the Lead's action block: PartForm's skeleton is replaced after hydration by the full form, moving Recalculate and Approve down by up to about 900 px (Product, layout stability; Sev-3; Jira AQP-502, GitHub #832)

| Field | Value |
|-------|-------|
| Story / AC | #800 (AQP-488, DEF-131 stage 1: introduced the skeleton-then-form swap on the Lead's page); #827 (AQP-498, DEF-141 step 1: moved the swap into the window where a person acts); the Lead's review page `/estimates/[code]`; `rates-changed.spec.ts:263`; RISK-031 (trigger (b) counts the failure as time-out mode) |
| Severity | **Sev-3 (master, DL-465 (A)); not a G8 blocker; not a WCAG 2.4.3 failure** |
| Priority | P3 (Jira Medium; labels `sev-3`, `layout-stability`, `final-review`) |
| Type | **Product (layout stability)** |
| Status | **VERIFIED and CLOSED 2026-11-28 (qa-engineer, DL-473 (C)) on `e64cc034`: push 2 of 2 that holds the fix, clean (`rates-changed:263` and the 21 `partform-placeholder` move cases passed attempt 1 at three widths); Jira AQP-502 Done, GitHub #832 closed; the CLS readings are reviewer-performance's (G8-C-DEF145CLS).** Earlier: Open (DL-473: closes on the second clean `master` push). |
| Jira / GitHub | [AQP-502](https://sankumar76.atlassian.net/browse/AQP-502) / [#832](https://github.com/sankumar76/Accucut-Quotation/issues/832) (labels bug, sev-3, ai-delivery; Jira also aiid-DEF-145, agent-qa-engineer, layout-stability, final-review); linked 'relates to' AQP-488 and AQP-498; RISK-031 named in the body. Searched first: JQL on `aiid-DEF-145` and 'layout shift': nothing earlier. |
| Found by / date | qa-engineer's first occurrence (`master` push `7aa23c44`, test plan 0.3.139); lane 2's read-only code check (DL-464 (3)); ruled in DL-465 (records-u b959f792) |
| Build / commit | `master` `7aa23c44` (CI 45991786275), `Stage 12: E2E (shard 4 of 4)`, [desktop] |
| Environment | CI, `next dev`; the page code is the same in production |

## What happens
On the Lead's review page, `PartForm` draws **three `h-(--control-h)` skeleton bars (about 120 px)** until its lazy fields chunk arrives (`part-form.tsx:95-101`), then the **full form (8 section cards, several hundred to about 1,000 px)** replaces them. `#review-actions` (Recalculate `#review-calculate`, Approve and the other actions; `review-actions.tsx:241`) is an ordinary block after the two columns, so it moves **down by up to about 900 px after first paint**. Before #827 the swap waited for four browser reads; with server props (#827) the data is there at hydration, so the swap lands as soon as the chunk arrives, in the window where a person acts. A fragment jump made while the skeleton shows lands on the button, and the swap then pushes the button down by the form's height.

## Evidence
`rates-changed.spec.ts:263` [desktop] on `7aa23c44` (19.8 s, attempt 1): `await expect(recalculateButton(page)).toBeInViewport()` (spec line 286) after Enter on the notice's fragment link (`<a href="#review-calculate">`, `rates-changed-notice.tsx:30`) and `toHaveURL(/#review-calculate$/)` passed: `#review-calculate` resolved 33 times with 'viewport ratio 0' for 15 s; the retry passed in 8.0 s (the chunk cached). **Lane 2's read-only code check (DL-464 (3)):** no `scrollIntoView`, `scrollTo`, scroll restoration or overflow-anchor rule, and no `focus()` at hydration (each is on a user action or on a row chosen after first paint, `part-fields.tsx:150` gated by `part-form.tsx:60-64`). #813 changed only the SCR-05 task cards.

## Why Sev-3 (DL-465 (2))
The shift began with #800 and #827 moved it earlier. It moves **Recalculate, Approve and the other actions** by up to about 900 px after first paint: a link that points to them does not hold, and a pointer aimed at one can meet something else. The actions behind them confirm (the approve dialog; step-up for cancel approval and remove price, NFR-004), so no data is lost without a further step. **Not Sev-2** (no irreversible action is one press away); **not Sev-4** (it hits the approval actions and a keyboard path). **WCAG 2.4.3 is not failed** (the focus order is unchanged; a fragment link moves only the starting point). NFR-009 names LCP and TBT, not CLS, so the bar below is **this defect's own fix condition and adds no NFR** (no scope change).

## The fix condition (DL-465 (3))
**After first paint, the top of `#review-actions` moves no more than 8 px when the form replaces its placeholder, on Draft and Prepared at 360, 768 and 1366 px; the same check on the Engineer's workspace (where the same `PartForm` placeholder sits: improved, not regressed); Stage 11b under the 193,500 B ceiling (rendering the form without waiting for its chunk is allowed only if the ceiling holds; 685 B of headroom on `635e7f7a`); and one Lighthouse CLS reading per state on a production build before and after, reported, not gated.** The ux-expert sets the placeholder's form within the design system (for example a skeleton of the form's own structure, one card per section the server knows from the form definition, or a reserved minimum height). **Proof, test-first:** (i) a regression E2E that **delays the fields chunk by a Playwright route** (deterministic, not a wait), measures `#review-actions`' top before and after the swap, and follows the notice link with Enter before the swap and asserts the button in view after it: **red before the fix, green after, at three widths**; (ii) the Engineer's workspace check; (iii) Stage 11b; (iv) the CLS readings. **`rates-changed.spec.ts:263` stays unchanged** (it found a real fault); no wait, budget or time-out change (DL-404). **Review:** reviewer-quality's delta review and the ux-expert's check of the built page against the shape (layout only, no action changed: not section 9 (2)'s combined review).

## Gating (DL-465 (4))
**It does NOT gate #806** (which merges as DL-463 set; the fix PR takes it in by a merge, DL-442). **It GATES #811:** the island is a second insertion; #811 merges after this fix, and its terms gain one more: the move check passes with the island on the page.

## RISK-031 (DL-465 (5))
Unchanged: the `:263` failure stays counted as time-out mode for today's trigger (b) count (1 of 2, DL-464 (2)), because the trigger counts the mode and not the cause.

## Fix & Verification  _(developer (lane 2) / ux-expert / reviewer-quality / qa-engineer)_
| Step | By | Date | Ref |
|------|----|------|-----|
| Placeholder's shape set | ux-expert | | |
| Test-first PR (regression E2E red, then green) | developer (lane 2) | | |
| Delta review and the built-page check | reviewer-quality, ux-expert | | |
| Verified: the move check at three widths and the Engineer's workspace, Stage 11b, CLS readings; `rates-changed:263` reads clean on two `master` pushes | qa-engineer | 2026-11-28 | `46490f27` (push 1) and `e64cc034` (push 2); CLS readings are G8-C-DEF145CLS (DL-473) |

## Reading on `46490f27` (the squash of #833; qa-engineer, 2026-11-27; test plan 0.3.151)
Met on `master`: the move check (8 px) at 360, 768 and 1366 px on Draft and Prepared and the Engineer's workspace case (`partform-placeholder.spec.ts`: 7 passing lines per width, all attempt 1); Stage 11b (`/estimates/[code]` 193,080 B against 194,000 B). Not yet met: the Lighthouse CLS reading per state before and after (reported, not gated; not in any CI log QA holds) and `rates-changed.spec.ts:263` clean on two `master` pushes that hold the fix (one so far, `46490f27`). **Status stays Open**; QA closes it on the next push that is clean for `:263` and the move check, with the CLS readings reported, unless master rules that this push suffices.

## DL-473 applied (qa-engineer, 2026-11-27; test plan 0.3.154)
**DL-473 applied: DEF-145 (AQP-502, #832) close terms.** **(A) The two-push `rates-changed:263` term is kept; (B) the Lighthouse CLS readings are NOT a close term** (DL-465 (3) (iv) wrote them as 'reported, not gated'): reviewer-performance owns them and takes them in the final review, recorded as G8 item **G8-C-DEF145CLS** (a production build, the Lead's review page on a Draft and a Prepared estimate with invented data, the median of 3 per state; **before** at `f7b20eff`, **after** at the final-regression head; the readings go in the final review's performance report before the G8 recommendation; an after reading worse than the before reading in either state comes to master, and does not reopen DEF-145 by itself since CLS is not an NFR); **(C) QA closes DEF-145 on the second clean `master` push that holds the fix.** **A push 'holds the fix'** if it is any `master` push from `46490f27` on. **'Clean'** means `rates-changed.spec.ts:263` and the `partform-placeholder.spec.ts` move cases pass on attempt 1 at all three widths. A `:263` attempt-1 failure inside a ruled wave is inconclusive (DL-460 (c)), **unless its log shows DEF-145's own signature (`#review-calculate` at viewport ratio 0 after the Enter jump), which REOPENS DEF-145 whatever the wave**; any other failure outside a wave comes to master the same day. If no second push lands before the freeze, the final regression's run of record counts as the second reading. **Count on this ruling:** `46490f27` is push 1 of 2 (`:263` passed attempt 1 at all three widths and the 21 `partform-placeholder` lines passed attempt 1); **the next clean `master` push closes DEF-145.** The gated fix conditions (i) to (iii) (move check, Engineer's workspace case, Stage 11b under 194,000 B) are met (test plan 0.3.151).

## VERIFIED and CLOSED on `e64cc034` (qa-engineer, 2026-11-28; test plan 0.3.159)
**DEF-145 VERIFIED and CLOSED on `e64cc034` (28 Nov 2026 UTC; qa-engineer; DL-473 (C)).** `e64cc034` is push 2 of 2 that holds the fix (`46490f27` was push 1): **clean** by DL-473's definition, `rates-changed.spec.ts:263` passed attempt 1 at all three widths and the `partform-placeholder.spec.ts` move cases passed attempt 1 at all three widths (7 per width, 21 of 21; none failed), and `:263` shows no sign of DEF-145's own signature. The gated fix conditions (i) to (iii) were met on `46490f27` (test plan 0.3.151) and Stage 11b holds (193,081 B). **Jira AQP-502 moved to Done; GitHub #832 closed.** The Lighthouse CLS readings are not a close term; reviewer-performance takes them in the final review (G8-C-DEF145CLS, DL-473 (B)): they stay on the G8 list. A later `:263` failure with DEF-145's signature (`#review-calculate` at viewport ratio 0 after the Enter jump) reopens it (DL-473 (2)).

## Records
Jira Bug AQP-502 and GitHub issue #832, created 2026-11-27 and cross-linked (Jira linked to AQP-488 and AQP-498). DL-464 (3), DL-465; test plan 0.3.141. Related: DEF-141 (closed), follow-up #831 (the deferred mount after G8).

---
## A PR-run sighting: `partform-placeholder.spec.ts:86` [mobile], "the cards fall into the same rows" (DL-688 (3)) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.328)
On #1073's run of record 48266216080 (head `add878ad`, a PR run; the PR changes `tests/e2e/approve.spec.ts` only), shard 2: **`partform-placeholder.spec.ts:86` [mobile]** ("DEF-145: the form replaces its placeholder and nothing under it moves: the Lead's review, Prepared: #review-actions moves no more than 8 px when the form is drawn, and a #review-calculate made before the swap still ends on the screen") **failed attempt 1 (7.8 s, 09:07:44Z) and passed on retry (14.8 s).** Assertion mode, 0 `Test timeout of`: line 129, `expect(rowsOf(formCards), 'the cards fall into the same rows').toBe(rowsOf(ghostCards))`, **Expected 1, Received 2** (the form's cards fell into two rows where the placeholder's fell into one). The Draft case just before it (same `:86`) passed. This is not the signature this DEF closed on (`#review-calculate` at viewport ratio 0 after the Enter jump, `:263`); **the DEF stays closed** (DL-473 (2)), and it is recorded here as a DEF-145-family layout reading at [mobile] for the final review. A second sighting, or one on a `master` push, comes to master (it would open a DEF).

---
## No second sighting on `1e7ddb09` (CI 48296217230) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.329; the five shard logs of run 48296217230 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed attempt 1 at three widths (two lines per width: [mobile] 6.2 / 6.3 s, [tablet] 8.6 / 8.9 s, [desktop] 7.6 / 6.8 s). 0 failed, 0 flaky. The DEF stays closed.

---
## No second sighting on `bf40bb4f` (CI 48304089943) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.332; the five shard logs of run 48304089943 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed at three widths (two lines per width: [mobile] 8.1 / 8.6 s, [tablet] 8.4 / 9.7 s, [desktop] 11.4 / 12.6 s). 0 failed, 0 flaky. The DEF stays closed.

---
## No second sighting on `2d51342f` (CI 48309642043) and #1079's run (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.334; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed at three widths on both (two lines per width on the push: [mobile] 5.9 / 7.5 s, [tablet] 10.9 / 9.1 s, [desktop] 9.0 / 9.7 s). 0 failed. The DEF stays closed.

---
## No second sighting on `0a3266f2` (CI 48358278328) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.335; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed at three widths ([mobile] 8.2 / 8.3 s, [tablet] 8.7 / 9.0 s, [desktop] 7.1 / 8.1 s). The DEF stays closed.

---
## No second sighting on `41a4741c` (CI 48438649621) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.336; streamed, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed at three widths ([mobile] 8.8 / 9.8 s, [tablet] 7.5 / 8.8 s, [desktop] 11.5 / 12.1 s). The DEF stays closed.

---
## No second sighting on `02242e95` (CI 48443646461) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.337; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed at three widths ([mobile] 7.9 / 9.9 s, [tablet] 7.1 / 8.0 s, [desktop] 7.6 / 9.9 s). The DEF stays closed.

---
## No second sighting on `88f44441` (CI 48449399058) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.338; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`partform-placeholder.spec.ts:86` passed at three widths ([mobile] 7.7 / 8.0 s, [tablet] 13.3 / 9.2 s, [desktop] 7.7 / 9.0 s). The DEF stays closed.

---
## G8-C-DEF145CLS read at N `eadb32e0` (15 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.348; clean job logs of CI 49601252772 read, nothing run, no local browser (DL-233))
The defect stays closed. DEF-145's own check at N: `partform-placeholder.spec.ts` 7 / 7 / 7 and `rates-changed.spec.ts` 4 / 4 / 4 `✓` on attempt 1 ([mobile] / [tablet] / [desktop]). **G8-C-DEF145CLS** (reviewer-performance's report, DL-473 (B)): MET as reported, CLS 0.000 on every run at H1 (`performance.md:345`, standing at `4a9b59d3`); not re-read at N, whose one product delta (#1115) touches `parts-tree-list.tsx`, a file the Lead's tree shares. Details in `N-eadb32e0-read.md` section 11.4.
