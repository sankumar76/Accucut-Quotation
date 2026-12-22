# DEF-216: SCR-06 parts tree with nothing calculated: a lone dash on its own line under a Main Assembly, a large empty gap before the next row, and "— View cost details —" on a Part (Product, conformance; Sev-3 proposed, master to grade)

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.02 (AQP-319) AC-2 (every row shows its count beside its figure) and AC-6 ("dashes in the tree" while not calculated); built by DEF-174 slice 3a (AQP-540, #942) as ux-spec "Even rows" and LT-2, and by DEF-131 Stage 2T (AQP-488, #811) for the toolbar slot. **No AC names a dash for a count or the empty space**, so no AC fails as written (DL-414 (1): the AC check was done on STORY-06.02's text in Jira on 2026-12-16). |
| Severity | **Sev-3 Moderate: proposed, master to grade.** DL-414 (1): Sev-3 where the design (ux-spec, a ruling, the mock-up) differs and no AC fails. The count's dash is not in the SCR-06 mock-up. The standing rule that the build must look right and match the design also makes a confusing look a defect where the spec text allows it. Master may regrade (see "For master"). |
| Priority | **P2 (Jira Medium, as the other conformance Sev-3 Bugs): proposed, master to grade.** A visible look on the Lead's main screen, seen by the delivery lead on the hosted preview; the delivery lead's own word on timing is not recorded here. |
| Type | Product (conformance). Not a test defect and not an environment issue. |
| Status | **VERIFIED, CLOSED (22 Dec 2026, G8 sign-off; qa-engineer): the pending hand look was done on 22 Dec on the preview deployed from N-5 `543cb520` and recorded Pass on every line mapped to this defect (H-2 L-1 to L-6, L-16 to L-20, L-21 to L-23). Jira AQP-643 is Done; GitHub #1128 is still to be closed (not touched, read only). Section "Hand look at N-5" below.** Earlier: **Fixed on `master` (#1131, `43d8c661`, AQP-643); CI green at N-double-prime `9b230d3b` (regression of record 50437507785, attempt 1: 0 failed, 0 retries). The hand look (H-2 and H-6 look lines of the N-double-prime sheet) is pending. Reconciled 2026-12-19 (qa-engineer, DL-903); Jira AQP-643 still reads To Do (to be moved by the delivery lead or master). The file said New.** Earlier: **New** (2026-12-16) |
| Found by / date | The delivery lead, acting as Test Lead, on the hosted preview with nothing calculated; relayed by the coordinator and logged by qa-engineer, 2026-12-16 |
| Build / commit | Code read by QA at N = `eadb32e024554aa4d8ecf13b15314374f9d3a213`. The commit deployed to the hosted preview is not known to QA. **Nothing was run by QA** (no browser, no app, no test), as briefed. |
| Environment | The hosted preview (the delivery lead's observation). Role: Lead and Admin. Screen: **SCR-06 Estimate review**, the "Parts tree" card (ux-spec section "SCR-06 Estimate review (Lead, Admin)", `docs/03-ux/ux-spec.md:1655`). |
| Jira / GitHub | [AQP-643](https://sankumar76.atlassian.net/browse/AQP-643) / [#1128](https://github.com/sankumar76/Accucut-Quotation/issues/1128) (labels bug, sev-3, ai-delivery, conformance, final-review; Jira also aiid-DEF-216, agent-qa-engineer). Linked "relates to": AQP-488 (DEF-131), AQP-540 (DEF-174), AQP-319 (STORY-06.02). Searched first: JQL on `aiid-DEF-216` (none) and the defects folder (highest was DEF-215); GitHub issue search for DEF-216 (none). |

## Steps to Reproduce
Invented data only.
1. Sign in as a **Lead** (or an **Admin**) on the hosted preview.
2. Open estimate **Q-2099-0001**: status Draft, **nothing calculated**, a Main Assembly "1" and a Part "1.1" under it, **no Qty/Assy typed** on either row.
3. Look at the "Parts tree" card.
4. Repeat at 360, 768 and 1366 px, with a mouse and (below 1024 px) with touch, and on a Prepared estimate that was never calculated.

## Expected Result
Each row reads cleanly. The SCR-06 mock-up (`docs/03-ux/screens/SCR-06.html`, the `tree-fig` line) shows, with nothing calculated, the count in words on the left ("2 nos"; an assembly shows the count alone) and **a dash only where a figure goes**, at the right (`fig-none`, "No figure yet"). It never draws a dash for a count. So: no mark that reads as a stray hyphen, no line that holds only a dash, and no empty band that makes the next row look detached from its parent.

The look of a count that has not been typed is a design question. QA does not choose it. The ux-expert rules it (for example, the words "Not entered" in the muted style, or no count line at all), then a developer builds it.

## Actual Result
As reported by the delivery lead (not seen by QA):
- Under "1 Main Assembly" there is **a lone dash on its own line**, then **a large empty gap** before row 1.1.
- Under "1.1 Part" the line reads "**—  View cost details  —**": the count's dash, the link, then the figure's dash. They read the dashes as stray hyphens and the whole as a misalignment.

## Evidence
No run. Code read at N (`git show eadb32e0:<path>`):

| What the person sees | Where it comes from at N |
|---|---|
| The count's dash | `src/components/features/estimate-review/review-tree-row.tsx:102` draws `NO_FIGURE` when `node.count === null`. `NO_FIGURE` is an em dash, `src/lib/money.ts:8`. `formatCount` also returns it for no number (`money.ts:63-65`). `count` is null when no Qty/Assy is typed, `src/server/services/estimate-review-service.ts:126`. |
| A lone dash on a Main Assembly's line | `review-tree-row.tsx:72`: `figured` is false for an assembly with no figures, so the cost-details link (`:105-110`) and the figure (`:111-115`) are not drawn. The count's dash is all that is left on the line. This holds for every assembly while nothing is calculated, because its figures are null. |
| "— View cost details —" on a Part | A Part is `figured`: the count's dash (`:102`), the link (`:105-110`), then the figure (`:111-115`, `ml-auto`, the right end). The figure is `figureOf`, `:31-39`: an `aria-hidden` dash with the hidden words "No figure yet". So two dashes with the link between them, and the same mark for two different meanings (count not entered, figure not calculated). |
| The empty gap | `:99` the second line is at least `--control-h` (44 px, `globals.css:42`) on a touch layout and 24 px with a mouse from 1024 px (`fine-wide:min-h-[24px]`); `:76` adds `pb-s-1` (4 px); the first line's link is at least 44 px (36 px with a mouse from 1024 px), `tree-row-face.tsx:16`. **On an editable estimate** (Draft or Prepared for a Lead or Admin, `estimate-review.tsx:145`) the tree is drawn by the editing island, and under **every row** a toolbar slot has a fixed least height for a mouse whether the toolbar shows or not: `parts-tree-list.tsx:127` (`mouse:min-h-(--tree-slot-h)`), 40 px from 1024 px (`globals.css:293`) and 48 px below (`globals.css:46`), reserved by `tree-chrome.ts:14` and `review-tree.tsx:116` in the first paint. For a finger only the selected row's slot is held. The four sizes add up to a band under the dash that QA has **not measured**; the code makes a visible band likely on a Draft estimate, which is what "nothing calculated" is. |
| Widths and roles | All three layouts. Lead and Admin only: the costs view is loaded for no one else (`review-tree-row.tsx:42`), and an Engineer has the Engineer's tree, unchanged (DEF-174). The gap's size differs by layout and by pointer (above). |

**Why no test saw it.** `tests/unit/review-tree-rows.test.ts:100` pins the figure's dash and "No figure yet". `tests/e2e/estimate-review-tree.spec.ts:269-326` asserts equal heights by kind and that the two Parts "have the dash where a figure goes". No case at N sets a null count (`count: null` has no hit in either file), and no case judges the space under a row or reads a count dash as a second mark. PR #942's body says "Pixel positions and heights are judged only by the E2E geometry cases in CI", and the slice 3a review was "read only: no local build, test or browser, as briefed" (`docs/06-reviews/AQP-540-slice3a/combined.md:31`, `:117`). The only hands-on recheck files in `docs/03-ux/rulings/` are dated 27 and 28 Nov, before slice 3a.

## How DEF-216 relates to DEF-131 and DEF-174
Both files were read in full on 2026-12-16.
- **DEF-131** (AQP-488, #798; `DEF-131-lead-cannot-see-the-engineers-input-values-while-reviewing.md`): a Lead and an Admin must view and edit the Engineer's inputs and use the tree's actions (add, move, delete). Its Row E built the editing island that draws the tree on a Draft or Prepared estimate; the fixed slot under each row is cited to DEF-129 and DEF-132 in `parts-tree-list.tsx:123`. Its own check **ED-21** expects an added row's "second line shows dashes" (line 69 of that file), so a dash on an empty row was an expected result there. Its status as of that file's last edit: still open (ED-32 by hand and the closure terms).
- **DEF-174** (AQP-540, #934; `DEF-174-lead-admin-engineer-screen.md`): a Lead and an Admin must get the Engineer's screen (legend, completeness icons, layout). **Slice 3a built the second line on every row, "Even rows", in `review-tree-row.tsx`, which is the code DEF-216 is about.** Closed 2026-12-07, all four slices merged and read. The slice 3a review marks "Even rows (2)" as Built and records "a dash and the sr-only 'No figure yet' when nothing is calculated" as the intended state (`docs/06-reviews/AQP-540-slice3a/combined.md:132`). Master's DL-594 note (5) fixed the row's height by kind, never by a figure, with "a Part with the dash or `Cleared`" as a case.
- **So:** DEF-216 is **not a reopening** of either. Both were closed or are closing on their own terms: they asked for presence of function and the Engineer's layout, and the dash and the heights were built as ruled. DEF-216 is the delivery lead's first sight of what that ruling looks like in the one state neither defect looked at: a count that was never typed, in an estimate nothing was calculated for, drawn with a mouse. It is filed as its own defect so that DEF-174's closure and DEF-131's remaining rows are not disturbed. Master may instead reopen DEF-174 under DL-414 (see below).
- Also near it: DEF-136 (AQP-493) pins the same dash states for SCR-07's tree (L7-5, 2b, deferred to a G8 line); DEF-079 (AQP-422) fixed "View cost details" to a 44 px target, which is why that line has a minimum height at all.

## Earlier report? (Task 2, searched 2026-12-16)
**NOT FOUND.** No record of the delivery lead reporting these dashes or this gap before today. What was searched, and what came nearest, is in the hand-off of this run and in the Jira comment on AQP-643.
- Jira (AQP): JQL `text`, `comment` and `summary` searches for dash, dashes, hyphen, hyphens, gap, stray, misaligned, "View cost details" and the dash character; every comment of AQP-1 (879 comments, 31 Oct to 15 Dec 2026) was searched for those words, as were the comments of AQP-488 (50), AQP-540 (44) and AQP-493 (2).
- Repo records at records-u: `git grep` on `docs/` (decision log, gate log, project state, 07-qa, 03-ux rulings, 06-reviews, 05-backlog, 04-architecture, 02-product), for dash, dashes, hyphen, stray, "lone dash", gap and blank-space phrases, and "No figure yet".
- GitHub (read-only): issue and PR search in the repository for the same words; the bodies, comments, review bodies and inline review comments of PRs #942, #938, #800, #811, #874, #409 and #778.
- **Nearest hits, none of them this report:** AQP-319's review finding SQR-07 (15 Nov 2026, `docs/06-reviews/AQP-319/combined.md:82`, PR #409) about the bare dash in "Not calculated" for screen readers, fixed with the hidden words "No figure yet" (the look was not raised); AQP-1 comment 14165 and AQP-540 comment 14166 (6 Dec 2026, DL-594 note (5) and (6)), where "a Part with the dash or Cleared" is a test case for row height; PR #942's body.
- **Limit:** a report made by voice or in a chat that is not in Jira, GitHub or the repository cannot be found by QA.

## For master
1. Grade: proposed Sev-3, P2 (DL-414 (1): design differs, no AC fails). If master holds that a Lead's first look at the main screen being read as broken is itself a failed fit test, Sev-2 is arguable. QA does not propose it, because no AC says so.
2. Route: ux-expert rules the count-not-entered look and the space under a row (design-first, DL-558's pattern), then a developer builds it with a test that sets a null count and one that measures the band at three widths; QA verifies on a Draft estimate with no quantity typed, as a Lead and as an Admin, mouse and touch.
3. Question to the delivery lead through the coordinator: whether the lone dash and the "— View cost details —" line are to be fixed before G8 (hardening window) or listed. Not asked of anyone by QA.

## Suspected Area (optional)
`src/components/features/estimate-review/review-tree-row.tsx` (`:72`, `:99`, `:102`, `:111`); `src/components/shared/parts-tree-list.tsx:127` and `tree-chrome.ts:14` for the slot. The developer measures; QA has not.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Look ruled (design) | ux-expert | | |
| Fixed | developer | | |
| Regression test added (null count; band height at 360, 768, 1366) | developer | | |
| Verified (Lead and Admin; mouse and touch; Draft with no quantity) | qa-engineer | | |

## Hand look at N-5 (22 Dec 2026; qa-engineer; records only, nothing run, no browser, no build, no dispatch)
The delivery lead signed G8 in writing on 22 Dec 2026, verbatim: "G8: Yes to S1-S5 and S7-S20 (every row marked Pass was run by my tester; 2A step 5 and the tablet items were not). S6: (a). S15: keep." Line S20 of the sign-off accepts the tester's results as run.
- **Done and Pass (the delivery lead's tester, relayed; `docs/07-qa/hand-checks-N5-543cb520-results.md`):** H-2 L-1 to L-6 (the Lead's tree with nothing calculated and with figures current: no stray dash, no empty gap, "View cost details" only when figures are current, row heights, the tree card's top and scroll end, figures inside rows; this record's own terms), L-16 to L-20 (no bare dash on "How the total is built", the cost details page, the export page, the page width, and the Tool Cost and Total tiles; #1178 and #1180) and L-21 to L-23 (the phone cards at 360 and 320 px, and the table from 768 px; #1182). CI at N-5: the regression of record 50742183282 (attempt 1, 0 failed).
- **Tablet lines:** none is mapped to this defect, so the S6 (a) iPad gap does not touch it. The touch term of the Verified row ("mouse and touch") is met on the phone cards (L-21 and L-22).
- **Limits:** the tester's word; no px or "What I saw" notes were written; the device for L-21 and L-22 (phone or responsive mode) is not stated, and either is allowed by the sheet; the "Quantity 0" mark inside a card was not measured on the build (ux-expert, `n5-recheck` section 5).
- **Status: VERIFIED, CLOSED.** Jira AQP-643 moved to Done on 22 Dec 2026 (comment 15646).
