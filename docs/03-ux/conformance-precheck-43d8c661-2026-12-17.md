# Early conformance pre-check at master 43d8c661, 2026-12-17

| Item | Value |
|------|-------|
| Author | ux-expert (alone; one authorised local run, the same terms as the DL-810 conformance run) |
| Build under test | master `43d8c6612f2f1e6d59deaa5e3e361b1620370d74` (production build: `next build`, then `next start`; worker not running; e-mail off) |
| What master holds | #1129 AQP-645 / DEF-218 (C-09, folder path block); #1130 AQP-644 / DEF-217 (C-03 and C-04, card and dialog widths); #1131 AQP-643 / DEF-216 (C-01, C-02, C-05, the SCR-06 review tree per the tree ruling and Amendment 1) |
| Not on master, so not checked | AQP-646 (C-06, the SCR-06 action bar, Amendment 2). The unknown-address 404 and 401 navigation is deferred to the first update (DL-811) and is not checked. |
| Design under test | The HTML mock-ups in `docs/03-ux/screens/` read from the same tree (`#state=<name>&embed=1`, and `&drawer=tree` for the tree drawer), plus `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md` with Amendment 1 |
| Baseline | `docs/03-ux/conformance-run-N-2026-12-16.md` (N = `eadb32e0`: 27 differences, 9 Sev-3 and 18 Sev-4) |
| Grading | DL-414: Sev-2 where an acceptance criterion fails; Sev-3 where the design differs and no AC fails; Sev-4 cosmetic. Grades here are proposed; master grades. |
| Data | Invented only (`@example.test` e-mails, +99 555 01nn phones, two invented customers, nine invented estimates). No real customer name, part number or rate. No spreadsheet from the customer was opened. |

## 1. Result in one view

- **The three PRs do what they were written to do.** Measured, build against mock-up, at 360, 768, 1024 and 1366:
  - C-01, C-02 and C-05 (the tree): **Pass** against the ruling for Lead and Admin. All 48 Lead and Admin pairs are identical; every row height is within 2 px of the ruled formula; the Draft card shows both sentences and the legend at 1024 and 1366 with no inner scroll.
  - C-03 (dialog width): **Pass.** 328 / 560 / 560 / 560 px at 360 / 768 / 1024 / 1366 for every dialog reached, equal to the mock-up. At N it was 736, 992 and 1334 px at 768, 1024 and 1366.
  - C-04 (system pages): **Pass on width and navigation.** Card 328 / 712 / 696 / 696 px, equal to the mock-up; the in-portal 403 and 404 have the side navigation. **A residual difference remains** in the card's inner spacing, icon size, height and sentence wrap (section 4, row C-04-r1; Sev-4 proposed).
  - C-09 (folder path): **Pass for the scope of AQP-645** (plain mono path, small "Open folder" and "Copy path" actions under the path, none of it an underlined red path link). Three small measured differences remain (section 3); the per-row "Open" button is the deferred DEF-124 first update and is not a new finding.
- **C-06 is absent from master as expected.** Recorded in section 5 for the N-prime pass.
- **One new difference** introduced by #1130, Sev-4 proposed: SCR-23 Account, the label column in the profile card is 96 px wide (N-NEW-1, section 4).
- **No Sev-2 and no new Sev-3.** The nine Sev-3 rows at N now stand as: 5 Pass (C-01, C-02, C-03, C-04 width, C-05), 1 Pass with a deferred part (C-09), 2 not on master or not touched (C-06 absent; C-07 is a ruling question, unchanged), 1 persisting (C-08).
- **NFR-002 (Engineer sees no cost):** zero hits for a planted-figure pattern, for every figure the calculated fixtures show, and for the words "Approved Quote", "Total Unit Production", "specific gravity", "scrap rate" and "View cost details", across 72 page loads and 763 responses (section 6). Two word hits are noted there; neither carries a value.
- **No horizontal overflow** in any capture (96 tree loads, 28 system-page loads, 12 queue loads, 52 layout loads, 64 dialog opens). **No console error** in the 96 tree loads.

## 2. Row table: what master holds, measured

All build values were taken from the running build and all mock-up values from the mock-up HTML at the same window size. "Mouse" is a browser with no touch (hover and fine pointer); "finger" is a touch device. Window sizes: 360 x 800, 768 x 1024 (both touch), 1024 x 768 and 1366 x 768 (mouse; the two small ones were also run with a mouse). Row heights are in px.

### 2.1 SCR-06 Parts tree: C-01, C-02, C-05 (Lead and Admin; Admin identical to Lead in every pair)

Fixture F-A (Draft, nothing typed: Main Assembly and one Part). The ruled height is first line + sub-line(s) + 4 + slot (Amendment 1 formula).

| Row | Screen | Width | Role | Build (Main / Part) | Mock-up (Main / Part) | Ruled | Verdict | Sev |
|-----|--------|-------|------|---------------------|-----------------------|-------|---------|-----|
| C-01 | SCR-06 Draft | 360, mouse | Lead, Admin | 96 (selected) / 120 | 107.6 / 95.6 | 96 / 120 | Pass (mock-up predates the ruling) | none |
| C-01 | SCR-06 Draft | 360, finger | Lead, Admin | 96 (selected) / 72 | 59.6 / 47.6 | 96 / 72 | Pass | none |
| C-01 | SCR-06 Draft | 768, mouse | Lead, Admin | 96 (selected) / 120 | 107.6 / 95.6 | 96 / 120 | Pass | none |
| C-01 | SCR-06 Draft | 768, finger | Lead, Admin | 96 (selected) / 72 | 59.6 / 47.6 | 96 / 72 | Pass | none |
| C-01 | SCR-06 Draft | 1024, mouse | Lead, Admin | 80 (selected) / 104 | 87.6 / 87.6 | 80 / 104 | Pass | none |
| C-01 | SCR-06 Draft | 1024, finger | Lead, Admin | 96 (selected) / 72 | 59.6 / 47.6 | 96 / 72 | Pass | none |
| C-01 | SCR-06 Draft | 1366, mouse | Lead, Admin | 80 (selected) / 104 | 87.6 / 87.6 | 80 / 104 | Pass | none |
| C-01 | SCR-06 Draft | 1366, finger | Lead, Admin | 96 (selected) / 72 | 59.6 / 47.6 | 96 / 72 | Pass | none |
| C-01 | SCR-06 Draft, dash audit | all | Lead, Admin | 0 stray dashes; exactly 1 figure-dash cell (the Part) at every width; a Main Assembly row has no count dash and no figure | every mock row carries "Count ... nos" plus a dash or "0.00" on the Main Assembly | ruling: no count dash on a row | Pass | none |
| C-01 | SCR-06 Draft, row 1.1 opened (`?row=1.1`) | 360 to 1366 | Lead, Admin | Main 96 (mouse) or 48 (finger, not selected); Part 120 or 104 (selected) | n/a | 96 / 48 / 120 / 104 | Pass | none |

Fixtures with figures (rows expected by the formula, build measured; wrapped rows add 18 px for the second line of sub-line 1):

| Row | Fixture | Width and pointer | Build row heights (rows in tree order) | Ruled | Verdict |
|-----|---------|-------------------|----------------------------------------|-------|---------|
| C-02 | F-B typed (counts 2 and 4) | 360 and 768, mouse | 120 and 120 | 120 and 120 | Pass |
| C-02 | F-B typed | 1024 and 1366, mouse | 104 and 104 | 104 and 104 | Pass |
| C-02 | F-B typed | 360, 768, 1024, 1366, finger | 120 (selected) and 72 | 120 and 72 | Pass |
| C-02 | F-C calculated (Main, Part 1.1, Part 1.2) | 768, mouse | 120; 164; 164 | 120; 164; 164 | Pass |
| C-02 | F-C calculated | 768, finger | 120; 116; 116 | 120; 116; 116 | Pass |
| C-02 | F-C calculated | 360, mouse | 120; 182 (wrapped); 182 (wrapped) | 120; 164+18; 164+18 | Pass |
| C-02 | F-C calculated | 360, finger | 120; 134 (wrapped); 134 (wrapped) | 120; 116+18; 116+18 | Pass |
| C-02 | F-C calculated | 1024 and 1366, mouse | 104; 148 (wrapped); 128 | 104; 128+18=146; 128 | Pass, one 2 px note (below) |
| C-02 | F-C calculated | 1024 and 1366, finger | 120; 134 (wrapped); 134 (wrapped) | 120; 116+18; 116+18 | Pass |
| C-02 | F-D "cleared" by a new Part (four rows) | 360 and 768, mouse | 120 each | 120 each | Pass |
| C-02 | F-D | 1024 and 1366, mouse | 104 each | 104 each | Pass |
| C-02 | F-D | every width, finger | 120 (selected), then 72 each | same | Pass |
| C-02 | F-E Approved (locked, no slot) | 1024 and 1366, mouse | 64; 88 | 64; 88 | Pass |
| C-02 | F-E Approved | 768, mouse and finger | 72; 116 | 72; 116 | Pass |
| C-02 | F-E Approved | 360, mouse and finger | 72; 134 (wrapped) | 72; 116+18 | Pass |
| C-02 | F-E Approved | 1024 and 1366, finger | 72; 134 (wrapped) | 72; 116+18 | Pass |

- **2 px note (for master).** Row 1.1 of F-C measures 148 against 146 on a mouse at 1024 and 1366 where sub-line 1 wraps. At every other width the wrap adds exactly 18. The cause of the wrap is my invented figure (1,68,89,808.07, 100.8 px wide, plus a 47.1 px count, needs 159.9 against room 151.4), so the wrap itself is consistent with the Amendment 1 rule. The 2 px is inside the 2 px tolerance I applied; I raise it only so N-prime can decide whether the tolerance stands. No difference is logged.
- **Mock-up comparison for rows with figures.** The mock-up default state has a 12-row tree (mouse 1024 and 1366: 87.6 each; finger: 59.6, 47.6 and 187.6; mouse 360 and 768: 107.6 and 95.6). The mock-up predates the ruling and draws a count and a dash or figure on the Main Assembly; the ruling removes both, so the mock-up is not the reference. All build rows follow the ruling.
- **"View cost details".** No link in the none and cleared states (F-A, F-B, F-D). In F-C and F-E the link is on the current state only, with sub-line 2 of 44 px (finger, or mouse below 1024) or 24 px (mouse from 1024).
- **Cleared word.** In F-D the row shows the word "Cleared" (italic, weight 600, 14 px, ink colour) where a figure was; a new Part with no count shows "Cleared" alone in sub-line 1.

| Row | Screen | Width | Role | Build | Mock-up | Verdict | Sev |
|-----|--------|-------|------|-------|---------|---------|-----|
| C-05 | SCR-06 Draft, card at F-A | 1024 and 1366, mouse | Lead, Admin | Card 622 tall (scroll height 620, client 620: no inner scroll). "No figures yet. They appear after Calculate." bottom at 723; card bottom 748; window 768. Legend and both sentences are inside the card | n/a (mock-up has a 12-row tree and a taller card) | Pass | none |
| C-05 | SCR-06 cards with more rows (F-C 788 tall, 884 tall) | 1024 and 1366 | Lead, Admin | Card max-height 680 and top 64: the card ends at 744 inside the 768 window; the list scrolls inside; at scroll end the last line sits 25 px above the card bottom (rule: at least 16) | n/a | Pass | none |
| C-05 | SCR-06 sticky card | 1024 and 1366 | Lead, Admin | top 64, max-height 680, bottom 744 | n/a | Pass | none |
| C-05 | SCR-06 empty state (Q-2026-0001, no rows) | 1024 and 1366; 768; 360 | Lead, Admin | Card 213 to 215 tall; 185 to 187; 151. Text: "Parts tree 0 rows. No parts yet. Choose "Add main assembly" to add the first one." | no mock-up state for an empty tree | Pass (no design to differ from) | none |
| C-05 | SCR-06 drawer | 360 | Lead, Admin | Drawer 288 px wide (the ruling's premise after Amendment 1) | mock-up card 316.8 px (the withdrawn 316 premise) | Pass | none |

### 2.2 SCR-26 system pages: C-03 (dialogs) and C-04 (cards)

Card width (in-portal 403 for Engineer at `/users` and `/masters/process-items` and for Lead at `/users`; in-portal 404 for all three roles at an estimate that does not exist; root 404 at `/no-such-page-here`):

| Row | Screen | Width | Role | Build card width | Mock-up card width | Verdict | Sev |
|-----|--------|-------|------|------------------|--------------------|---------|-----|
| C-04 | SCR-26 403, 404, root 404 | 360 | Engineer, Lead, Admin | 328 | 328 | Pass | none |
| C-04 | SCR-26 403, 404, root 404 | 768 | same | 712 | 712 | Pass | none |
| C-04 | SCR-26 403, 404, root 404 | 1024 | same | 696 | 696 | Pass | none |
| C-04 | SCR-26 403, 404, root 404 | 1366 | same | 696 | 696 | Pass | none |
| C-04 | SCR-26 in-portal 403 and 404, card x | 360, 768, 1024, 1366 | same | 16, 28, 288, 459 | 16, 28, 288, 459 | Pass | none |
| C-04 | SCR-26 side navigation, in-portal 403 and 404 | 1024, 1366: the aside shows; 360 and 768: "Open menu" shows | Engineer 2 links, Lead 4, Admin 11 | present | present (aside from 1024, menu button below) | Pass | none |
| C-04 | SCR-26 root 404 side navigation | all | signed out or in | none | n/a | Not checked (deferred, DL-811) | n/a |

Dialog width (opened in the build; the mock-up measured from its own modal markup):

| Row | Screen | Width 360 / 768 / 1024 / 1366 (build) | Mock-up | Verdict |
|-----|--------|---------------------------------------|---------|---------|
| C-03 | SCR-08 Approve and lock | 328 / 560 / 560 / 560 | 328 / 560 / 560 / 560 | Pass |
| C-03 | SCR-06 Ignore RFQ, Change customer, Send back, Mark quoted; Admin Cancel approval | 328 / 560 / 560 / 560 each | 328 / 560 / 560 / 560 (ignore, quoted, change customer) | Pass |
| C-03 | SCR-09 Unlock | 328 / 560 / 560 / 560 | 328 / 560 / 560 / 560 | Pass |
| C-03 | SCR-11 Add rate and Delete rate | 328 / 560 / 560 / 560 each | 328 / 560 / 560 / 560 (add) | Pass |
| C-03 | SCR-12 Add customer, Delete customer, Reset rates | 328 / 560 / 560 / 560 each | 328 / 560 / 560 / 560 (reset, delete) | Pass |
| C-03 | SCR-13 Add material, Delete material | 328 / 560 / 560 / 560 each | 328 / 560 / 560 / 560 (delete) | Pass |
| C-03 | SCR-14 Add user | 328 / 560 / 560 / 560 | 328 / 560 / 560 / 560 | Pass |
| C-03 | SCR-20 Delete field | 328 / 560 / 560 / 560 | 328 / 560 / 560 / 560 (confirm) | Pass |
| C-03 | SCR-05 Delete row (Engineer, "Delete 1.1 Part?") | 328 / 560 / 560 / 560 (heights 244 / 166 / 166 / 166) | 328 / 560 / 560 / 560 (heights 294 / 250 / 250 / 250) | Pass |
| C-03 | SCR-05 Move row | not reached (the script did not open it) | not measured | Not checked |

- At N the same dialogs were 736, 992 and 1334 px at 768, 1024 and 1366; the cause (a Tailwind class that draws nothing under the replaced spacing scale) is closed: the dialog width is now a token (`--dialog-w: 560px`).
- Dialog heights differ from the mock-up by content (for example the SCR-08 Approve dialog is 454 tall against 494 at 768 and wider; SCR-09 Unlock 434 against 442; SCR-12 Reset rates 312 against 250). Heights are not a conformance row in the N list and are not graded.

### 2.3 SCR-03 My tasks (Engineer): C-09, and the rows the PR touched

Build, Engineer, 8 task rows with a UNC path; Lead and Admin show the same block in their own folder column. Values are for the first row; the shape is the same on every row.

| Row | Screen | Width | Role | Build | Mock-up | Verdict | Sev |
|-----|--------|-------|------|-------|---------|---------|-----|
| C-09 | SCR-03 folder block | 360 | Engineer | 8 cards. Path on its own line (258 x 22). "Open folder" 76 x 44 and "Copy path" 125 x 44 side by side under the path. A drive-path row shows "Copy path" only | Cards with no path text: "Copy path" 125 x 44 and a primary "Open" 123 x 44 | Pass for AQP-645 (path text and small links shown, no red underlined path); per-row "Open" is the deferred DEF-124 first update | none for this PR |
| C-09 | SCR-03 folder column | 768 | Engineer | No Folder column | No Folder column | Pass | none |
| C-09 | SCR-03 folder block | 1024 | Engineer | Path 135 x 44 (2 lines); actions under the path, stacked: "Open folder" 76 x 32 above "Copy path" 109 x 32 (block 68) | Path 151 x 38; actions 62 (link 74 x 22 above button 105 x 32) | Pass (structure equal; stacked in both) | none |
| C-09 | SCR-03 folder block | 1366 | Engineer | Path 429 x 22 (1 line); actions 32 high side by side under the path: "Open folder" 76 x 32 and "Copy path" 109 x 32 | Path 209 x 15; actions side by side, 32 high ("Open folder" 74 x 22, "Copy path" 105 x 32) | Pass | none |
| C-09 | SCR-03 folder block, Lead and Admin | 360 / 768 / 1024 / 1366 | Lead, Admin | 44 px actions at 360 and 768 (touch), 32 px at 1024 and 1366 (mouse); path 135 x 44 at 768; 126 x 66 at 1024 (3 lines); 429 x 22 at 1366 | mock-up card at 360 as above; list rows at 1024 and 1366 | Pass | none |
| C-09 | SCR-03 folder block, measured targets | all | all | Every "Open folder" and "Copy path" is at least 32 px high (44 px on touch); the path text has no underline; no action is under 24 px | mock-up "Open folder" link 22 px high | Pass (the build now exceeds the mock-up; NFR-017 and WCAG 2.5.8 hold) | none |
| C-09-r1 | SCR-03 path text size | 1024, 1366 | Engineer, Lead, Admin | Path is mono 14 px, line-height 22 | mono 12 px, line-height 22 | Diff (build larger) | Sev-4 |
| C-09-r2 | SCR-03 "Open folder" weight | 1024, 1366 | same | 14 px, weight 600, red underline | 14 px, weight 400, red underline | Diff | Sev-4 |
| C-09-r3 | SCR-03 Engineer row height | 1366 | Engineer | 90.5 / 91 / 127 / 91 | 85 / 85 | Diff, 5 to 42 px taller | Sev-4 |
| C-09-r3 | SCR-03 Engineer row height | 1024 | Engineer | 178.5 / 179 / 317 / 179 | 221 / 205 | Build shorter (the mock-up wraps the path to a narrower column) | Sev-4 |
| C-27 | Breadcrumb "Task queue" (SCR-04) | 1024, 1366 | Lead, Admin | 71.4 x 22 | 71.4 x 22 | Persists unchanged from N; it is the same in the mock-up (the WCAG 2.5.8 observation, not a build-versus-design difference). The queue "Open folder" link was 22 px at N and is now 32 px with a mouse from 1024 | Sev-4 (unchanged) |

### 2.4 Rows C-10 to C-26 that these PRs touch or that I re-measured

| Row | Screen | Width | Role | Build | Mock-up | Verdict | Sev |
|-----|--------|-------|------|-------|---------|---------|-----|
| C-08 | SCR-03 filters and tabs | 1366 | Engineer, Lead, Admin | The filters card sits above the tabs. Tabs start at y 353 (Engineer), 407 (Lead, filters card 122 tall), 353 (Admin) | Tabs at y 211 (Engineer and Lead) | Persists | Sev-3 (unchanged) |
| C-08 | SCR-03 filters and tabs | 768, 1024 | Lead | Lead filters 290 tall; tabs at y 567 (768) and 575 (1024) | tabs at y 203 and 211 | Persists | Sev-3 (unchanged) |
| C-11 | SCR-03 row action | 1366 | Lead, Admin | "Reassign or change deadline" button 176 x 56.5; rows 156.5 | 36 x 36 icon button; rows 145 | Persists | Sev-4 |
| C-11 | SCR-03 row action | 768 | Lead, Admin | rows 280 to 283 | rows 85 | Persists | Sev-4 |
| C-11 | SCR-03 "Assign task" button | 1366 | Lead | In the header: 134 x 44. In the filter card: a second "Assign task" 224 x 44 (user-plus icon) | 134.2 x 44 | Persists (the second control is the N finding) | Sev-4 |
| C-11 | SCR-03 "Assign task" button | 768 and 360 | Lead | The filter-card copy has 0 x 0 size (hidden); the header copy 134 x 44 | 134.2 x 44 | Pass (hidden copy is not a second visible button) | none |
| C-10 | SCR-04 Assign task | 1366 | Lead, Admin | Single column, fields 660 x 44: Engineer y 305, Customer Name y 389, Customer Short Name y 497, Folder y 605 | Pairs: Engineer (305) and Customer Name (667) on one line, each 338 x 44 | Persists | Sev-4 |
| C-10 | SCR-04 Assign task | 768, 1024 | Lead, Admin | single column | pairs | Persists | Sev-4 |
| C-10 | SCR-04 Assign task | 360 | Lead, Admin | single column; offsets differ from the mock-up | single column | Pass for layout; y offsets differ | none |
| C-15 | SCR-07 stage summary | 1366 | Lead, Admin | Stage summary 52 px high (drawn now) | 52 | Pass | none |
| C-15 | SCR-07 stage summary | 360 | Lead, Admin | 52 | 68 | Diff | Sev-4 |
| C-15 | SCR-07 rupee signs | 1366 | Lead, Admin | 1 rupee sign on the page | 26 | Persists | Sev-4 |
| C-15 | SCR-07 rupee signs | 360 | Lead, Admin | 1 | 6 | Persists | Sev-4 |
| C-17 | SCR-08 Approve dialog | 1366 and 360 | Lead, Admin | Title "Approve and lock Q-2026-0007" with 0 icons | Title with 1 icon (lock) | Persists | Sev-4 |
| C-17 | SCR-08 price input | 1366 and 360 | Lead, Admin | Input at +25 px from the dialog edge, 466 wide (234 at 360) | Input at +68, 468 wide (236 at 360) | Persists (a prefix is drawn in the mock-up; the placement of the rupee sign and the notice order were not separately analysed, see section 5) | Sev-4 |
| C-18 | SCR-09 Unlock dialog | 1366 and 360 | Lead, Admin | Title "Unlock Q-2026-0006" with 0 icons; reason box 96 tall with no placeholder | 1 icon (lock); reason box 88 tall with placeholder "For example: customer revised the door cut-out" | Persists | Sev-4 |
| C-21 | SCR-12 customer edit, rate rows | 1366 and 768 | Admin | 68.5 and 69 | 61 | Persists (the 176 px rate input now draws) | Sev-4 |
| C-21 | SCR-12 customer edit, fields | 1366 | Admin | Row 1: Customer name and Short name (494 each); row 2: Phone and E-mail | Row 1: Name, Short name, Phone (319 each); row 2: E-mail | Persists | Sev-4 |
| C-22 | SCR-13 Materials | 1366 | Admin | A "Search materials" box, 1004 x 44 | none | Persists | Sev-4 |
| C-22 | SCR-13 Materials | 360 | Admin | the same box, 294 x 44 | none | Persists | Sev-4 |
| C-24 | SCR-17 Fields and formulas, row heights | 1366 | Admin | 60.5 / 61 / 61 / 61 | 60.5 / 61 / 61 / 61 | Pass (was "slightly taller" at N) | none |
| C-24 | SCR-17 row heights | 1366 | Lead | 48.5 / 49 / 49 / 49 | 48.5 / 49 / 49 / 49 | Pass | none |
| C-24 | SCR-17 row icon buttons | 1366 | Lead, Admin | 36 x 36 | 36 x 36 | Pass | none |
| C-24 | SCR-17 first row | 1024 | Admin; Lead | 113 (Admin first row); 68.5 (Lead) | 73 and 48.5 | Diff (the column squeezes at 1024) | Sev-4 |
| C-24 | SCR-17 "System" tag | 1366 and 1024 | Admin | The tag sits in the Name cell: cell reads "Sl. No System" (365, 211 wide). The last column is empty | The tag is in its own right-hand column ("System", x 1138, 195 wide) | Persists | Sev-4 |
| C-24 | SCR-17 column "A" | 1366 | Admin | "Excel column A" (84 wide) | "A" (85 wide) | Diff (label text) | Sev-4 |
| C-24 | SCR-17 row buttons | 360 | Admin | 44 x 44 Delete buttons | 260 x 44 "Edit formula" buttons | Diff | Sev-4 |
| C-25 | SCR-19 Insert field, step 1 | 1366 | Admin | Three choices stacked, each 1004 x 82; first is preselected | Three side by side, each 258 x 122; the third ("Input and ...") is preselected | Persists | Sev-4 |
| C-25 | SCR-19 step 1 | 1024 | Admin | stacked, 662 x 82 / 104 / 82; first preselected | 2 + 1, 323 x 122 / 122 / 100; third preselected | Persists | Sev-4 |
| C-25 | SCR-19 step 1 | 768 | Admin | stacked, 670 x 82 / 104 / 82; first preselected | 2 + 1, 327 x 122 / 122 / 100; third preselected | Persists | Sev-4 |
| C-25 | SCR-19 step 1 | 360 | Admin | stacked, 294 x 104 / 126 / 126; first preselected | stacked, 294 x 100 / 122 / 100; third preselected | Persists (preselection only) | Sev-4 |

Not touched by #1129, #1130 or #1131, and so not re-measured: C-07, C-12, C-13, C-14, C-16, C-19, C-20, C-23, C-26. They stand as listed at N.

## 3. Rows that now pass and why they can be closed

C-01, C-02, C-03, C-05 and C-09 (AQP-645's scope) pass by measurement. C-04 passes on width and navigation but leaves a residual (section 4). C-24's row-height part passes. If master wishes to close them, the N-prime pass confirms each against the same fixtures.

## 4. New and residual differences

### N-NEW-1 (introduced by #1130): SCR-23 Account, profile label column

| Item | Value |
|------|-------|
| Screen, role | SCR-23 Account profile; Lead, Admin, Engineer (all three identical) |
| Widths | 768 and 1366 (the label column applies from md); 360 the label stacks above the value |
| Build | Label column (`dt`) 96 px wide; the value starts 112 px after the label (label x 305, value x 417 at 1366); rows 22 px high. At 360 the label sits above the value: label y 256, value y 276, rows 42 high. Card 1004 px wide; card heights 839 (1366) and 837 (360) |
| Mock-up | Label column 36.2 px wide; the value starts 52 px after the label, in a narrower card; label x 484 at 1366. At 360 the label and value are on one line (both y 247). Card heights 815 (1366) and 745 (360) |
| Cause (from the diff) | At N the class `md:w-24` drew nothing under the replaced spacing scale and the label column took its natural width; #1130 replaced it with `md:w-[96px]`, which now draws |
| Proposed grade | Sev-4 (cosmetic: the design differs, no AC fails) |
| Not confirmed | N was not rebuilt, so I cannot say that the 360 stacking (label above value) is new; the code path below the md breakpoint is unchanged in the diff |

### C-04-r1 (residual after #1130): SCR-26 card spacing, icon and sentence wrap

Build against mock-up, same states, all three roles. Pass on width; the inside differs.

| Item | Build | Mock-up | Widths |
|------|-------|---------|--------|
| Card padding | The card itself has no padding. The inner block has 48 px top and bottom and 24 px each side, 1 px border | The card body has 16 px padding at 360 and 24 px from 768, plus the same 48 / 24 inner padding | all |
| Icon | 48 px | 64 px | all |
| Card height, 403 | 274 at 1366; 322 at 360 | 360 at 1366; 370 at 360 | 1366, 360 |
| Card height, 404 | 274 at 768 and wider; in-portal at 360: 296 | 338 at 768 and wider; 344 at 360 | 768+, 360 |
| 403 sentence | Paragraph cap computes to 546 px (`max-w-prose`). The sentence is on 1 line, 460 px wide, at 768 and wider; at 360 it wraps to 2 lines in 278 px | Paragraph capped at about 440 px. 2 lines, text 412 px wide, at 768 and wider; at 360 the paragraph is 246 px wide, 2 lines | 768+, 360 |
| 404 sentence | 1 line, 436 px | 1 line, 436 px | all (equal) |

Proposed grade Sev-4: the card is the right width and in the right place, the navigation is present, and nothing is clipped. The owner is master's call whether this belongs in the first update with the deferred 404 and 401 navigation item.

### Residual Sev-3 and Sev-4 rows that persist unchanged

C-08 (Sev-3), C-10, C-11, C-15 (rupee sign count and 360 stage summary), C-17, C-18, C-21, C-22, C-24 (System tag column, first-row height at 1024, "A" label, 360 buttons), C-25. Measured pairs are in section 2.4. None got worse; C-24's row heights improved.

## 5. What the N-prime pass still has to cover

1. **C-06, the SCR-06 action bar (AQP-646, Amendment 2).** It is not on master. For the record, on master the Lead's "Approve and lock" sits in the action card at the foot of the page, not in a bar: Approve and lock is at y 2363 of a 2548 px page at 360, 2343 of 2424 at 768, 1825 of 1914 at 1024, and 1515 of 1604 at 1366 (Draft-with-figures fixture, Lead). A `data-sticky-bar` element does exist; it is the site header (sticky, top 0, 64 px high) and holds no actions. N-prime checks the bar per Amendment 2 (A2.3, A2.6, TL-18 to TL-21) and the TL-10 legends with the bar in place; where the bar overlaps the tree card, the C-05 rows above must be re-run.
2. **The unknown-address 404 and 401 navigation (DL-811 first update).** Deferred; not checked here. The root 404 has no side navigation today.
3. **Wrap on fixtures with large figures.** My F-C figure of 1,68,89,808.07 wraps on one Part at 1024 and 1366 with a mouse and not on the next. N-prime should confirm the 2 px (148 against 146) once and decide whether the tolerance holds. A fixture with a figure of about 9 digits at 288 px would test the two wrapped lines.
4. **Loading and error states** of the tree, system pages, dialogs and queues. Pages answered too fast to catch a skeleton; no fault could be injected without changing code.
5. **SCR-05 Move row dialog** (not opened by the script) and the SCR-05 mock-up move dialog.
6. **C-17 / C-18 detail** that I did not analyse separately: the rupee sign's position in the price box, the order of the override notice against the field, and the rest of the dialog content.
7. **SCR-04, SCR-12, SCR-13, SCR-17, SCR-19** persist at Sev-4 and are listed above; N-prime needs to record only a confirmation.
8. **Rows not touched by these PRs:** C-07, C-12, C-13, C-14, C-16, C-19, C-20, C-23, C-26. They stand as listed at N; the N-prime pass is the first time they are re-checked.
9. **Engineer view of SCR-06:** the Engineer has no SCR-06 and no cost link. The N-prime scan should be repeated on the final build (section 6).
10. **A confirmation pass** over every Pass row in section 2 on the final build, at the same four widths and with both pointer types.

## 6. Engineer cost-visibility scan (NFR-002)

Method: the Engineer signed in at each of the four widths; 18 addresses (own tasks and every fixture estimate, the queue, Account, the routes Engineers must not reach, a missing estimate, the cost details and export of two estimates, and an unknown address). For each load, every HTML, JSON and text response body and the page text were searched for: the canary figure pattern (three or more digits then `.37` or `.73`), each figure the calculated fixtures show, the rupee sign, and the words "View cost details", "Approved Quote", "Total Unit Production", "Tool Cost", "specific gravity", "scrap rate" and "exchange rate".

| Measure | Value |
|---------|-------|
| Loads | 72 (18 addresses x 4 widths) |
| Responses and page texts scanned | 763 |
| Hits on the canary pattern or on any fixture figure | **0** |
| Engineer routes that must not open | `/users`, `/masters/process`, `/masters/customers`, `/masters/materials`, `/config/fields`, `/estimates/<id>/costs/1.1`, `/estimates/<id>/export` all return 403; an estimate that does not exist returns 404 |
| Word hits | 2 kinds, both without a value (below) |

- "Tool Cost" and the rupee sign appear in `/api/v1/estimates/<id>/form` (the Engineer's own input list): the field "Tool Cost" is an **input** the Engineer types, with the unit "₹" and the hint "Enter 0 if there is none." Likewise "Fasteners Cost". These are labels of inputs the Engineer fills in; no value or rate is in the response. Not a leak. (The N run's scan used a narrower word list.)
- "exchange rate" appears in the page metadata (the description text) of the 403 response for `/masters/materials`: "Manage materials, exchange rates and the treatment and colour list used in estimates." No value. **Observation for master:** a 403 page carries the metadata of the page it refuses. It names the topic only. I propose Sev-4 and no fix before G8; master may prefer that the forbidden page carry its own generic description.
- The 403 page text itself reads: "You do not have access to this page. Your role does not include this page. If you think it should, ask the Admin." with the link "Go to my tasks".
- Limit of this scan: it looks for the canary pattern and for the figures the invented fixtures produce. It does not prove anything about a planted-rate canary seed that this run did not plant.

## 7. Method and environment

- **Worktree:** `.claude/worktrees/uxpre-43d8c661`, a detached checkout of master `43d8c661` from the remote, then `npm ci` (1212 packages, exit 0, about 7 minutes). No tracked file was changed. The build outputs (`node_modules`, `.next`, the generated client) are untracked in that worktree.
- **Database:** one throwaway `postgres:17` container with a unique name (`uxpre-43d8c661-db`), data directory on tmpfs, port 55799 on the loopback address, two roles created by an init script. Migrations by `prisma migrate deploy`, then the seed-version step; invented data written by a script outside the worktree. No persistent database was used.
- **Server:** `next start` on port 3187 from a production `next build` (exit 0; the export worker build also exit 0). Environment variables were passed inline from a script outside the worktree; no environment file was opened.
- **Measuring:** the project's own Playwright library with headless Chromium, scripts outside the worktree. Mouse is a context without touch; finger is a touch device. The mock-ups were read from the worktree at master.
- **Fixtures (invented):** F-A Draft with a Main Assembly and one Part, nothing typed, a long UNC path; F-B counts 2 and 4; F-C calculated, three rows, counts 2, 12.5 and 3; F-D calculated then cleared by a new Part, four rows; F-E Approved (locked); F-F Prepared (for the Approve dialog); an empty estimate (no rows); an overdue task; a task with a drive path. Users: one Lead, one Admin, one Engineer at `@example.test`.
- **Resources:** free RAM stayed at 6.4 GB or above (the floor was 6 GB); C: free stayed about 41 GB (the floor was 12 GB).
- **Tooling gaps:** the browser MCP servers did not connect in this session and were not used; the Playwright library did the work.

## 8. Issues for other roles

- **master:** (1) grade N-NEW-1 and C-04-r1 and say whether C-04-r1 goes into the first update with the deferred 404 and 401 navigation (DL-811). (2) Say whether the 2 px wrap tolerance stands (section 2.1 note). (3) The forbidden-page metadata observation (section 6).
- **product-owner / developer:** N-NEW-1 shares its cause with C-03 and C-04 (the replaced spacing scale); the fix was `md:w-[96px]` and it now draws a wider label column than the mock-up. If the first update touches SCR-23, make it the 52 px offset the mock-up has.
- **qa-engineer:** the 403 and 404 side navigation and the 328 / 712 / 696 / 696 card widths are a stable regression check for #1130; the Draft tree card at 1024 and 1366 (622 px tall, both sentences visible) is a stable check for #1131.
