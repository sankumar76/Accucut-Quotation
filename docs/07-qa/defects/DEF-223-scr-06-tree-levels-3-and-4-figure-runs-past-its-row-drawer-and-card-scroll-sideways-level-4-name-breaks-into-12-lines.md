# DEF-223: SCR-06 parts tree at levels 3 and 4: the figure runs past its row, the drawer (360 px) and the card (1024 and 1366 px, finger) scroll sideways, and the level-4 name breaks one or two letters a line (Product, conformance; Sev-3, older than #1131)

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.02 (AQP-319), "every row one figure with its count beside it". Graded by master as a conformance defect on the test plan's scale, not by an AC failing (DL-818 (1)): the figure is whole after its own scroller's sideways scroll, and the page scrolls 0 px. |
| Severity | **Sev-3 Moderate**, graded by master in DL-818 (1). Covers LV-1, LV-2, LV-3 (both cases) and LV-5a of the reading. LV-4's two terms bind the fix and carry no separate grade. No Sev-2: DL-817 (3) (i) is not met at any of the 96 loads. |
| Priority | **P2 (Jira Medium).** Placement by DL-818 (2): ONE fix PR before N-prime, merged first. N-prime is not declared before the fix merges or the delivery lead chooses option B (the look as it is, DEF-223 accepted in writing as Sev-3 for the first update and listed in G8 draft decision 5). |
| Type | Product (conformance, with a gap in the design: A1.2 never rules the name at level 4). Not a test defect and not an environment issue. |
| Status | **22 Dec 2026 (qa-engineer): the hand look was done in part and PASSED on the phone drawer and with a mouse (H-1 L-H1-2; H-2 L-5, L-6); the tablet line L-H1-4 (the Lead's rows on an iPad) was NOT DONE and is part of the S6 (a) known gap. NOT closed here: it stays Fixed, CI-proven, not Verified, until the first update's tablet look. Jira AQP-650 still reads To Do. Section "Hand look at N-5" below.**  Earlier: **Fixed on `master` (#1144, squashed `ec9fb15b`, AQP-650); CI green at N-double-prime `9b230d3b` (regression of record 50437507785, attempt 1: 0 failed, 0 retries). The hand look (H-2 and H-6 look lines) is pending. Reconciled 2026-12-19 (qa-engineer, DL-903); Jira AQP-650 still reads To Do. The file said New.** Earlier: **New** (2026-12-17) |
| Found by / date | ux-expert, measured reading of levels 3 and 4 (`docs/03-ux/tree-levels-3-4-43d8c661-2026-12-17.md`, commit `25417023`), 2026-12-17; graded by master (DL-818 (1)); filed by qa-engineer, 2026-12-17. QA ran no browser, build or test: the figures are the ux-expert's measurements. |
| Build / commit | master `43d8c6612f2f1e6d59deaa5e3e361b1620370d74` (production build, `next start`, worker off, e-mail off). The reading stands for `04764222` (DL-818 evidence (b): only `TREE_CARD_STICKY`'s maximum height and `.review-action-bar` changed). |
| Environment | Local production build, invented data only (`@example.test` addresses, six invented estimates, row name "Invented text"). Roles Lead and Admin (identical in all 48 pairs). Widths 360 x 800, 768 x 1024, 1024 x 768, 1366 x 768; mouse and finger (touch emulation). |
| Jira / GitHub | [AQP-650](https://sankumar76.atlassian.net/browse/AQP-650) / [#1139](https://github.com/sankumar76/Accucut-Quotation/issues/1139) (labels bug, sev-3, ai-delivery, conformance, final-review; Jira also aiid-DEF-223, agent-qa-engineer). Linked to AQP-643 (DEF-216) and AQP-319 (STORY-06.02) by "relates to": this Jira site has no "is caused by" link type, and the cause is older than #1131. Searched first: JQL on `aiid-DEF-223` and `aiid-DEF-224` (none); the defects folder (highest file was DEF-222) and `origin/master` (no DEF-223); GitHub issue search (none). |

## Steps to Reproduce
Invented data only.
1. Build master `43d8c661` (production build) and start it (worker off, e-mail off).
2. Sign in as Lead or Admin (invented address at `example.test`). Open an estimate whose tree has four levels (a Main Assembly, a Sub-Assembly and Part, a Fastener under the Part, a Fastener under a Part under the Sub-Assembly), calculated, with a figure on each Part and Fastener row: `618.37`, `68,89,808.07` or `1,68,89,808.07`, and with and without a typed count (`12.5 nos`).
3. At 360 x 800 open the tree drawer. At 1024 x 768 and 1366 x 768 read the tree card, once with a mouse and once with touch emulation.
4. For each level-3 and level-4 row, read the figure's right edge against the row's right edge and the status mark, the sub-line's lines, the name's lines and the row's height, and try to scroll the drawer or the card sideways.

## Expected Result
Every figure and count whole and inside its row, the figure's right edge at the status mark (A1.4 rule 1), no sideways scroll of the page, drawer or card, the count on one line, sub-line 1 at most two lines, the row heights of A1.5 (72 to 164 px) and A3.4.

## Actual Result
From the reading (Lead and Admin identical). Levels 1 and 2 pass at every width. Every level passes at 768 px (the in-page panel is 720 px wide). The page scrolls 0 px at 96 of 96 loads. Per role: level 3, 96 rows Pass and 24 Sev-3; level 4, 40 Pass and 56 Sev-3.

| Width, pointer | Level | Short `618.37` | Usual `68,89,808.07` | 10-digit `1,68,89,808.07` |
|----------------|-------|----------------|----------------------|--------------------------|
| 360, mouse and finger (drawer 288 px) | 3 | Pass | figure 6.2 px past the row | 18.8 px past the row; cut 2.8 px by the drawer, reached by its scroll |
| | 4 | 3.6 px past the row | 45.6 px past the row; cut 29.6 px (reachable); typed count: 3 lines, count breaks | 58.2 px past the row; cut 42.2 px (reachable, 0.2 px short); typed count: 3 lines, count breaks |
| 1024 and 1366, mouse (card 320 px) | 4 | Pass | ends 0.4 px inside the row, 7.6 px past the status mark | 12.2 px past the row (20.2 px past the mark); not cut, no scroll |
| 1024 and 1366, finger | 3 | Pass | Pass (0.2 px past the mark) | 4.8 px past the row |
| | 4 | Pass | 31.6 px past the row; cut 6.6 px by the card (reachable) | 44.2 px past the row; cut 19.2 px by the card (reachable) |

Sideways scrolls of the whole load: the drawer scrolls +30 px (usual) and +42 px (10-digit); the card with a finger scrolls +8 px (usual) and +20 px (10-digit); the card with a mouse, the 768 px panel and the page do not scroll.

Room for sub-line 1 (content width after the sub-line's 8 px right padding), measured and equal to A1.2: 360 px, 74.0 px at level 3 and 34.6 px at level 4; 1024 and 1366 px with a mouse, 116.0 and 80.6 px; with a finger, 88.0 and 48.6 px. Widths to place: figure 46.2, 88.2 or 100.8 px; count 29.4 or 47.1 px. Each level costs 39.4 px at 360 px.

**LV-5a, the level-4 name.** At 360 px the 13-character invented name takes 12 lines, one or two letters a line; rows are 348 to 430 px against 72 to 164 px in A1.5. With a finger from 1024 px it takes 5 lines (rows 190 to 208 px). A real name is longer, so worse. The sibling case with a mouse from 1024 px (two lines) is DEF-224.

**LV-4 (no separate grade, binds the fix).** At 360 px, level 4, typed count with a usual or 10-digit figure: sub-line 1 takes three lines (58 px against 42 px, delta +16) and the count breaks inside itself (8 row readings per role).

## Evidence
- The reading: `docs/03-ux/tree-levels-3-4-43d8c661-2026-12-17.md` (commit `25417023`), sections 5, 6, 7 and the appendix (every row).
- Master's grades and reads: DL-818 (1) and evidence (a) to (c). (a) `git diff eadb32e0..43d8c661 -- review-tree-row.tsx` (#1131): the figure cell has no break rule at N either (`ml-auto text-body ... tabular-nums`, in the same wrapping line as the count and the link); `TreeRowFace` is unchanged; the link sits in the same grid columns. So the overflow and the name wrap are older than the fix set. (b) the reading stands for `04764222`. (c) Stage 11b `/estimates/[code]` is 196,964 B at `43d8c661` and 196,963 B at `04764222` against a ceiling of 197,000 B.
- Master's arithmetic: every overflow equals the figure's width less the room less the row's 8 px right padding (level 4, 10-digit, 360 px: 100.8 - 34.6 - 8 = 58.2).

## Acceptance terms of the fix (DL-818 (2)); all asserted in CI, test-first, red on `master` first
- **T1** No sideways scroll of the page, the drawer (360 px) or the card (1024 and 1366 px, mouse and finger), levels 1 to 4, with the three figures (`618.37`, `68,89,808.07`, `1,68,89,808.07`), the count typed and not typed.
- **T2** Every figure and count inside its row's box, the figure's right edge where the design ruling puts it, stated as a number, within 2 px (the TL-8 probe, `scrollWidth <= clientWidth + 1` on every text box of the tree, the card and the drawer).
- **T3** The count on one line, at every level and width.
- **T4** Sub-line 1 at most two lines at any level and width.
- **T5** The name at levels 3 and 4 within the line count the design ruling sets for the invented 13-character name, with a longer invented name also read.
- **T6** Row heights as A1.5 and A3.4, or the design ruling's new table, within 2 px, no wider tolerance.
- **T7** Levels 1 and 2 at every width, and every level at 768 px, unchanged; every existing assertion of `estimate-review-tree.spec.ts` kept.
- **T8** Stage 11b `/estimates/[code]` at most 197,000 B (RISK-060; DL-811 (5) and DL-812 bind it: over 197,000 B does not merge, one rebuild of the same commit only with chunk evidence posted first).
- Never open: cutting a figure or a count, an ellipsis on either, a page sideways scroll, a tolerance wider than 2 px.
- Tests: deep rows (levels 3 and 4) added to the TL-8 probe and to F-G at 360 px with the drawer open, at 1024 px with a finger and at 1024 px with a mouse. PR #1138 (the F-G test-only PR) edits the same spec; whichever merges second takes the other by update-branch before its run of record. No peer review under CLAUDE.md section 9 (2) unless the PR touches a write path or a tree add, move or delete handler (DL-810 (5)).

## Placement and related items
- **Fix before N-prime** (DL-818 (2)). The design ruling (ux-expert, with a byte estimate and a statement on whether SCR-05's level-4 rows have the same name room) comes first, then master, then ONE question to the main session if it changes what the delivery lead approved (DL-818 (5); master expects it will): (A) the ux-expert's design, fixed before N-prime (master recommends A), or (B) the look as it is, DEF-223 accepted in writing as Sev-3 for the first update.
- **WCAG 2.1 SC 1.4.10** is judged at 320 CSS px, which was not measured. At 320 px the drawer is 88vw = 281.6 px, narrower than at 360 px. Trigger set by master: if the fix is not in at N-prime, or any reading at 320 px shows the drawer or a row scrolling sideways, this is graded Sev-2 on SC 1.4.10 (DL-094), not Sev-3. The design ruling states its arithmetic at 320 px too.
- **DEF-224** (LV-5b, Sev-4, first update) is the same row's name and link on two lines with a mouse from 1024 px. Not in this PR; if the fix's room change removes it, QA closes it on the PR's evidence.
- **DEF-216** (AQP-643) is verified on #1131's own scope plus F-G (#1138) and closes on that, without waiting for this fix (DL-818 (3)).
- **RISK-060** kept at 12 (DL-818 (4)): the fix changes `review-tree-row.tsx`, shipped on `/estimates/[code]`, with 36 to 37 B of room against build noise of about 30 B.
- **QA verification:** the four widths, both pointers, Lead and Admin, with the terms above; the N-prime re-check reads levels 3 and 4 again, and SCR-05 (DL-810 (8)).

## Suspected Area
`src/components/features/estimate-review/review-tree-row.tsx` (the figure cell, no break rule, in the same wrapping line as the count and the link); `src/components/features/estimate-workspace/tree-row-face.tsx` (kind tile, number and name, also drawn by `tree-node.tsx`, so shared with SCR-05); `src/components/shared/tree-column-panel.ts`; `src/components/ui/sheet.tsx` (the drawer width, `--drawer-w`). The fix is a design question first (DL-818 (5)).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Design ruling (with byte estimate, 320 px arithmetic, SCR-05 statement) | ux-expert | | |
| Fixed | developer | | |
| Regression test added (deep rows in the TL-8 probe and F-G; terms T1 to T7 red on `master` first) | developer | | |
| Verified (four widths, mouse and finger, Lead and Admin; T8 on Stage 11b) | qa-engineer | | |

## Hand look at N-5 (22 Dec 2026; qa-engineer; records only, nothing run, no browser, no build, no dispatch)
- **Pass (the delivery lead's tester, relayed):** L-H1-2, the phone drawer at levels 3 and 4 (names a readable column, no sideways scroll; iPhone 17 Pro Max); H-2 L-5 and L-6 (figures inside their rows at 248 and 256 px, the Lead's level 3 and 4 names; a mouse at 1366 px).
- **Not done:** L-H1-4, the Lead's tree rows on an iPad held sideways (a finger from 1024 px). The delivery lead accepted the iPad gap as a known gap at the G8 sign-off (S6 (a), 22 Dec 2026), to be read again on the first update's own hand checks. The delivery lead's other G8 decisions do not close this defect.
- **To close:** QA verifies L-H1-4 on a tablet (or master and the delivery lead rule it closed on the phone and mouse looks). Until then the Jira Bug stays open.
