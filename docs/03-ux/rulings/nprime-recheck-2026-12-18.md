# N-prime measured re-check, 2026-12-18 (ux-expert) - STATUS: PARTIAL (paused on the delivery lead's instruction)

| Item | Value |
|---|---|
| Build under test | master `cc89d87b` (N-prime), production build (`next build`, `next start`), detached worktree `ux-nprime`, one build, one throwaway `postgres:17` on tmpfs, invented data only |
| Mock-up | `docs/03-ux/screens/*.html` of the `records-u` worktree, opened as files in the same headless Chromium (project's own Playwright library), states by `#state=` |
| Fonts | This machine draws the fractional-advance set (set W of A5.24); CI draws the whole-pixel set (set C). Values here are set W. Mock-up and build were measured in the same engine on the same machine |
| Not committed | This file is not committed. The orchestrator commits |
| Pause | Instruction relayed by the orchestrator: save what is measured, mark PARTIAL, stop, clean up. Loading and error states, SCR-26 session-ended, the C-10 to C-26 sweep and a few bar sub-cases are NOT done (section 6) |

## 0. Sideways scroll or clip at 240 / 256 px: reported first

| Screen | Look | Result |
|---|---|---|
| SCR-05 Engineer tree | mouse 1024 and 1366, tree 248 and 256, plain and blocked-Calculate (flagged) rows, levels 1 to 5; touch and phones | **None.** Page 0, body 0, nav 0, no icon past the row (status icon sits 8 px inside the link's right edge). The card's 24 px (16 px with a finger) reading is the resize handle's hit area, a known artefact |
| SCR-06 Lead tree | mouse 1024 and 1366, tree 248, 256, 264 | **The nav scrolls sideways by 4 px** and the cost-details link ends 3.9 px past the nav's right edge on the Prepared estimate (row with "View cost details"). Page 0, body 0. This is **DEF-224 / KL-1**, a known limit, reported not failed. It is 0 at 280, 292, 300, 320 and 400. The Draft estimate (no cost link) has 0 at every width |
| SCR-07 cost tree | all looks | None (the one `page -15` reading is a negative number, an artefact of the scrollbar, not a scroll) |

No clip of a status icon, triangle, figure or count at any width in the build data (84 + 84 + 56 readings, no collection errors).

## 1. Summary by area

| Area | Result | Notes |
|---|---|---|
| SCR-05, mouse from 1024, A5.26 wrap, plain rows, 248 to 400 | **PASS** | Wrapped link heights and which level wraps at which width match the A5.26 model (e.g. T=248: L3 link 132 x 58, L4 111 x 80, L5 90 x 100; T=320: L3 one line 204 x 36, L4 183 x 52 two lines, L5 162 x 58) |
| SCR-05, mouse from 1024, A5.27 flagged rows (blocked Calculate), L3 and L4 | **PASS** | |
| SCR-05, flagged level 5, tree 256 and up | **PASS** | T=256: name column 36, "Inven / ted / text" (3 lines, one word split once), number on its own line, link 122 px, both icons on the name's line, no overflow. Same at 1024 and 1366. 264 and up: within the A5.27 table |
| SCR-05, flagged level 5, tree 248 | **KNOWN LIMIT DEF-229** | name column 28, 4 lines ("Inve / nte / d / text", the word split twice), link 144 px. Reported, not failed |
| SCR-05, flagged and level 5 rows with a finger and on phones (blocked-Calculate state) | **FAIL (new, F-1)** | Section 3 |
| SCR-06 Lead tree, touch, phones, 768, mouse 320 and 400 | **PASS** | Section 4 |
| SCR-06 Lead tree, mouse, tree narrower than 320 | **FAIL (new, F-2)** | Letters on a line at 248 to 280. Section 3 |
| SCR-07 | **PASS (partial)** | No scroll; touch name columns 124.0 (L3) and 104.6 (L4) from 1024 as A5.5; no figure or count in the build's rows as the ruling says. Terms not run through the analyser (section 6) |
| Action bar vs Amendment 2, TL-10 values A3.8 | **PASS** | Section 5 |
| DEF-220 at SCR-23 | **PASS** | Plus one Sev-4 observation (account card width) |
| SCR-26 system pages | **PASS on width; Sev-4 on padding, icon and sentence cap** | Section 7 |
| Loading and error states | **NOT DONE** | Section 6 |

## 2. Defects and observations (proposed severity)

| ID | Screen | Width / pointer | Measured (build) | Expected | Mock-up (same engine) | Proposed Sev |
|---|---|---|---|---|---|---|
| F-1a | SCR-05 flagged level 4 (row 1.1.1.5, name "Invented text") | 320 phone drawer, touch or mouse | name column 28.2 px, 4 lines "Inve / nte / d / text", word split twice, link 96 px high | column at least 34, each word split at most once (the A5.27 terms; the 36 px floor of A5.8 for plain rows) | one status icon, 2 lines (the mock-up has no triangle) | **Sev-3** (4 lines for a 13-letter name; master's test) |
| F-1b | SCR-05 flagged level 4 | 1024 and 1366, touch, tree 300 | column 18.6 px, 5 lines "Inv / ent / ed / tex / t", link 88 px | as F-1a | n/a | **Sev-3** |
| F-1c | SCR-05 flagged level 5 (row 1.1.1.4.1) | 320: column 13.8, 8 lines (letters), link 184 px; 360: column 20.2, 6 lines, link 140; touch 1024/1366 tree 300: column 0.0, 12 one-letter lines, link 200 px; touch tree 320: column 19.2, 5 lines | A5.27 covers the mouse from 1024 only; no rule for these | level 5 is next to the known limits (DEF-229, level 6+) | 2 lines | **Sev-3, coordinator to decide** whether level 5 with the triangle on a phone or a finger joins DEF-229 |
| F-1d | SCR-05 plain level 5 | touch tree 300 | column 23.2, 4 lines, "Invented" split twice | | 2 lines | Sev-4 (same class as the level 5 limit; 320 phone is column 37.8, 3 lines, one split: fine) |
| F-1e | SCR-05 flagged level 3 | mouse 1024, tree 292 | one 36-px row line, name "Invent / ed / text" 3 lines, column about 39, one split | hand-check L-7 reads "at most two lines" | | Sev-4, a sheet correction, not a build defect (A5.27 arithmetic allows it) |
| F-2 | SCR-06 Lead tree, Prepared and Draft, rows at level 3 and 4 | mouse 1024 and 1366, tree **248 / 256 / 264 / 280 / 300** | **L4 name column 0.0 / 0.0 / 0.0 / 14.6 / 34.6 px; lines 12 / 12 / 12 / 7 / 3; link height 272 / 272 / 272 / 162 / 74 px** (long name 23 lines, 514 px at 248). **L3 column 18.0 / 26.0 / (264) / 50.0 / 70.0; lines 6 / 4 / - / 2 / 2** (L3 6 lines, link 140 px at 248). At 320: L4 54.6, 2 lines; long name 5 lines | Ruling line "SCR-06 ... 56.0 px, 2 lines, 5 on 1.1.1.3" and the DEF-226 baseline test and hand-check L-6, L-11 all say 56 px at **every** tree width | mock-up at 248: 2 lines on L4 and L3, row 59.6 px | **Sev-3** (4 or more lines; one-letter lines at the narrowest widths). Reachable by the Narrow button (256) and by dragging to 248. Read twice (my reader and the repo's own `readRows`): same numbers. Screenshot: `shots/s06-card-248.png` in the run's scratch folder. The repo test `DEF-226 (A5.26 baseline)` claims 56 at 248 to 320; it should be checked whether it can pass vacuously in CI |
| F-3 | SCR-23 Account profile card | 1366, 1024, 768 | card 546 px wide, left-aligned (`max-w-prose`) | mock-up `.page.is-narrow`: centred, 694 (1366, 1024) and 710 (768) | 694 / 710, centred; at 360 and 320: build 328 / 288, mock 326 / 286 | Sev-4 (candidate Sev-3 under "build must match design"). N-run logged SCR-23 profile and password cards as "match" |
| F-4 | SCR-26 system card (404, 403) | 1366, 768, 360 | card 274 px high (296 at 360 on 404, 322 on 403); `.empty` block padding 48 / 48 / 24 directly in the card; icon circle 48 px; sentence cap `max-w-prose` 546 px so the 403 sentence is one line of 459.8 px | | 338 high (404), 360 (403, 2 sentence lines); card body padding 24 around the `.empty` block (inner width 646 against 694); icon circle 64 px; sentence cap 440 px | Sev-4 (the "card padding" and "sentence wrap" rows of the list) |
| M-1 | Mock-up, not build | | SCR-06 and SCR-07 mock-up trees scroll sideways inside the card (14 px at all widths; 23 px nav at 248) | | mock-up's own look | note for the next mock-up run |
| M-2 | Mock-up, not build | | The mock-up SCR-05 has no A5.26 wrap, no triangle; SCR-07 mock-up rows carry a count and figure sub-line (ruling: SCR-05 and SCR-07 have none); the mock-up bar is the pre-Amendment-2 bar (calculated line inside the bar, 125 px at 1024, `padding 32`) | | | per the ruling "the mock-up is the defect until regenerated" |

Known limits seen and not failed: DEF-224 (section 0), DEF-229 (level 5 flagged, tree 248, mouse). Not seen in this data: DEF-221, DEF-222 beyond the account-card stacking at 360 and 320 (label above value, known KL-6 / DEF-222; the mock-up keeps one line).

## 3. SCR-05 and SCR-06 trees, what was measured (done)

- Collection: build and mock-up, each of SCR-05 (Engineer: Draft, then Calculate blocked 422 for the flagged state), SCR-06 (Lead: Prepared and Draft with a level 5 dash row) and SCR-07 (Lead, row 1.1.2 cost page). Looks: **mouse and touch** at 320x640, 360x800, 768x1024, 1024x768, 1366x768; tree widths mouse 248, 256, 264, 280, 292, 300, 320, 400 and touch 300, 320, 400 at 1024 and 1366. Rows: levels 1 to 4 (short and long invented names) plus at least one level 5 row and one flagged level 5 row.
- Mock-up fixtures: the mock-up had no level 4 or level 5 rows with the invented names, so rows were cloned and renamed in the page (L3 long name, L4 short, L4 long, L5, flagged L4 and L5). Treat the mock-up side as "the mock-up's own CSS drawing the invented names".
- SCR-05 touch, phones, 768 (plain levels 1 to 4): name columns equal the re-based tables to within 2 px (320: L2 81.0, L3 66.6, L4 52.2; 360: L2 87.4, L3 73.0, L4 58.6; 1024 touch tree 300: L3 62.0, L4 42.6; tree 320: L3 82.0, L4 62.6), no word split twice at levels 1 to 4, no line count above the T10 limits.

## 4. SCR-06 (Lead) values that pass

| Look | L3 / L4 name column | L3 / L4 lines "Invented text" (long L4) | Figure inside the row |
|---|---|---|---|
| 320 phone | 66.6 / 52.2 | 2 / 2 (5) | yes |
| 360 phone | 73.0 / 58.6 | 2 / 2 (3) | yes |
| 768 | 462 / 422.6 | 1 / 1 | yes |
| 1024 touch, tree 300 | 62.0 / 42.6 | 2 / 2 (5) | yes |
| 1024 and 1366 touch, tree 320 | 82.0 / 62.6 | 1 / 2 (3) | yes |
| 1024 and 1366 mouse, tree 320 | 90.0 / 54.6 | 1 / 2 (5) | yes |
| 1024 and 1366 mouse, tree 400 | 170.0 / 134.6 | 1 / 1 (2) | yes |

No sideways scroll at any of these. The tile rows (levels 1 to 4) match the A5.18 values at tree 300 touch (L4 five lines on the 28-character name, name column 42.6).

## 5. Action bar (Amendment 2) and TL-10 (A3.8), build

F-A Draft (Main Assembly and one Part, nothing typed), signed in as a Lead:

| Value | Measured | A3.8 / Amendment 2 | Result |
|---|---|---|---|
| Bar height 1366x768 and 1024x768 mouse | 69 (one row) | 69 (67 to 71), at most 76 | PASS |
| Bar top | 699 | 699 (697 to 701) | PASS |
| `--sticky-bottom` | 77 px | 77 | PASS |
| Card max-height / height / inner scroll | 627 / 622 / none (scroll height 620 = client height 620) | 627 / 622 / none | PASS |
| Card top / bottom, gap to bar | 64 / 686, 13 | 64 / 686, gap at least 7 | PASS |
| Last sentence bottom ("No figures yet. They appear after Calculate.") | 661 | about 661 | PASS |
| Bar visible text | none other than the four button labels | TL-15 | PASS |
| Side padding | 32 px at 1366; 16 px at 1024, 768, 360, 320 | 16 below 1280, 32 from 1280 | PASS |
| Top border, padding, gap | 1 px, 12 px, 12 px; buttons 44 px high | Amendment 2 | PASS |
| 360x800 and 320x640 | two rows, 125 px (13 + 56 x 2) | TL-17 | PASS |
| 320x256 | `position: static` | TL-21 | PASS |
| 360x640, 1024x768 | `position: sticky` | TL-21 | PASS |
| Reasons (never calculated) | Download: "Calculate or Recalculate first. There is no file until a calculation is current."; Approve: "Calculate first. Approving is available once the figures have been calculated." Each 1 x 1 px, absolutely placed, `display: block`, not hidden, `aria-describedby` linked, inside the DOM | A2.3 exact strings | PASS |

Other states (build, as Lead; Admin where stated), on one estimate taken through Prepared, Approved, Unlocked, Unlocked and changed, Cleared:

| State | Result |
|---|---|
| Prepared, current (Ignore RFQ, Download, Send back to Engineer, Approve and lock) | 69 px at 1366, 1024, 768; 181 px (three rows) at 360 and 320. PASS (TL-16, TL-17) |
| Cleared (five buttons) | 69 at 1366; 125 at 1024 and 768; 237 (four rows) at 360 and 320 = 13 + 56 x 4. PASS. Reasons equal the A2.3 cleared strings, 1 x 1 px |
| Unlocked, figures current (Draft with a kept approval) | Approve off with "Recalculate first. Approving is available once this Draft has been calculated again."; bar 69 (1366, 1024, 768), 125 (360), 181 (320). PASS |
| Unlocked and changed | Download off and Approve off with the cleared reason; 69 / 69 / 69 / 125 / 181. PASS |
| Approved, Lead and Admin | Lead: Ignore RFQ, Download, Unlock, Mark as quoted; Admin adds Cancel approval; heights 69 or whole rows; no sentence in the bar. PASS. Admin Unlocked at 1024 is 125 (five buttons), at 768 is 69: whole rows, PASS |
| TL-20 | In the Lead's Draft with a kept approval, "Only the Admin can cancel an approval." is in the Approved Quote Price tile's caption and ends it; it is not in the bar; the Admin's view has it in neither. PASS |
| TL-19 (placement) | `#review-calculated` is outside the sticky bar at every width, visible, `tabindex="-1"`, **exactly 8.0 px below the tiles** at 1366, 1024, 768, 360, 320. PASS. (Focus after Recalculate / Approve not exercised: section 6) |

Mock-up bar (stale by ruling, so not a defect of the build): the mock-up still draws "Calculated ..." inside the bar and is 125 px at 1024 and 768 (padding 24 at 768), 181 to 237 px at 360 and 320.

## 6. Left to do (not measured; do not read as PASS)

1. **Loading and error states** (SCR-05, 06, 07): a probe (Lead's Recalculate with the request held, then a 500) was written and stopped before it returned. Known from reading: the mock-up SCR-06 `#state=loading` is three skeleton tiles with `aria-busy="true"` and a screen-reader "Calculating"; `#state=error` is a danger notice "We could not confirm the calculation." with a "Try again" button. The build's strings are `CALCULATING_LINE` "Calculating. This takes a moment." and `CALCULATE_FAILED` "We could not calculate this estimate. Nothing was changed. Try again."; the build has no `loading.tsx` anywhere under `src/app`. Nothing measured, so no PASS or FAIL.
2. **SCR-26 session-ended (401) and server-error (500) in the build**: not reached. A signed-out visit to any address redirects (307) to the sign-in page, so the root 404 and 401 cards could not be drawn that way (C-04 deferral unchanged); the ended-session cookie is signed with the server's secret, which was not used here.
3. **SCR-06 level 5 dash row (Draft) and SCR-07 terms** were collected but not run through the strict analyser. SCR-07 shows no scroll and the A5.5 touch values.
4. **Bar**: the "rates changed" five-button state, TL-19's focus after Recalculate and Approve, TL-18's axe run, and the 768 mouse bar for the Engineer's SCR-05 were not run.
5. **C-10 to C-26 sweep**: not done beyond SCR-23 (above), SCR-07's layout and the SCR-26 card. The SCR-07 rupee-sign row (C-15) was not read.
6. **Hand-check sheet** lines were compared only where the numbers above touch them (section 8).
7. The **Engineer's SCR-05 action bar** (if any) and the **phone drawer after Calculate succeeds** were not measured.

## 7. SCR-26 (measured, build against mock-up)

| Case | Look | Build card | Mock-up card |
|---|---|---|---|
| 404 signed in (Lead) | 1366 / 768 / 360 | 696 / 712 / 328 wide; top 96 / 88 / 80; height 274 / 274 / 296 | 696 / 712 / 328 wide; height 338 / 338 / 344 |
| 403 (Engineer on a Lead-only page) | 1366 / 768 / 360 | 696 / 712 / 328; height 274 / 274 / 322; sentence one line (459.8 px) at 1366 and 768, two lines (278) at 360 | 696 / 712 / 328; height 360 / 360 / 370; sentence two lines (440) at 1366 and 768, two lines (246) at 360 |

- Side navigation: the build shows the 248 px side navigation on the in-portal 404 and 403 at 1366 and 1024; below 1024 it is behind the menu button. Same as the mock-up (the mock-up shows its menu at 288 below 1024).
- Width values are the ones the main session already wrote (328 / 712 / 696 / 696 at 360 / 768 / 1024 / 1366). The line in the daily update "696 / 712 / 728" is a misprint of those; 728 is not a width the mock-up draws.
- Copy differs by role: build "Go to the task queue" (Lead) and "Go to my tasks" (Engineer); the mock-up shows "Go to my tasks" in every case. Not a defect.
- Button 44 px high in both; no page scroll at 1366, 768, 360.
- Build 404 and 403 headings: "We could not find that page" and "You do not have access to this page", the same words as the mock-up.

## 8. Hand-check sheet: lines to correct (the sheet was NOT edited)

`docs/07-qa/dl-hand-checks-h1-h2-h6-h7-nprime.md`:

| Sheet line | What it says | What the build did | Proposed change |
|---|---|---|---|
| L-6 | SCR-06 level-4 name "about 56 px wide at every tree width (248, 256, 320, 400)" | 56 at 320 and 400 only; 0 at 248 and 256, 14.6 at 280, 34.6 at 300 (finding F-2) | Hold the line until F-2 is decided (fix the build or restrict the line to 320 and up) |
| L-11 | "read one row of the Lead's tree at 248 and 320 again (about 56 px at both)" | 0 at 248 | Same |
| KL-1 (DEF-224) | "hangs up to about 4 px ... Nothing is cut, nothing scrolls the page" and "248 up to just under 320" | True for the page; the **card's nav scrolls 4 px sideways** at 248, 256, 264 and is 0 at 280 and up in this run | Say "the card can show a 4 px sideways scroll at 248 to 264"; range 248 to 264 in this run |
| L-7 | level-3 flagged names "at most two lines" | tree 292 mouse: "Invent / ed / text" 3 lines (one split, column about 39) | Say "at most three lines at 292 and below" or drop the count and keep "no word split twice, column 34 or more" |
| L-9 (248 level 5) | "Inv / ent / ed / text" | "Inve / nte / d / text" in this machine's font set (same 4 lines, word split twice; the split point depends on the font) | Say "4 lines, the word broken twice" and drop the letters |
| Sheet, phones and a finger | silent on the blocked-Calculate state | F-1a to F-1c: 4 to 12 lines on a phone or a finger at level 4 and 5 | Add a look "blocked Calculate on a phone" or exclude it explicitly |
| Account card | not mentioned | build 546 px, left-aligned; mock-up 694 / 710, centred (F-3) | Decide; no sheet change until then |

## 9. Run facts and disclosures (clean-up evidence follows in section 10)

- Free RAM before start and before the build: 11.74 GB and 9.99 GB (needed 6); C: free 42.02 GB and 40.78 GB (needed 12).
- `npm ci` once in the worktree (1,212 packages), `prisma migrate deploy`, `prisma generate`, one `next build` (exit 0), then `next start` on port 3187. The start prints a warning that `next start` does not run with `output: standalone`; pages served 200. The Excel export worker bundle was missing in this start (`EXPORT_THREAD_MISSING`): the Download .xlsx button's behaviour (H-7) was not exercised.
- Headless Chromium through the worktree's `@playwright/test` only; no browser MCP tool was used. No `.env*` file was read or named. One directory listing (`ls -a | grep -c "^\.env"`) matched the names of tracked example files in the worktree; no file was opened. This is a minor brush with the "no .env* path in any command" term and is disclosed here.
- No file in the worktree was edited. `node_modules`, `src/generated/prisma` and `.next` were produced there by the build.
- Scripts, JSON data and screenshots are in one new scratch folder outside every worktree.
- Seeded data: invented e-mail addresses at the example test domain, an invented password, invented estimate and customer names. Estimates were taken through Calculate, Approve, Unlock, input changes through the product's own API with the origin header, as the repo's own e2e helpers do. All in my throwaway database.

## 10. Clean-up evidence

| Step | Evidence |
|---|---|
| `docker ps -a` line count before my run | 3 (header and the two containers I did not start) |
| `docker ps -a` line count just before clean-up | 4 (mine added) |
| My `next start` | node PID 22352 (started by me, port 3187), stopped by that PID only; confirmed gone |
| My background probe (loading and error states) | stopped with its task id; no browser or node process of mine remained (checked by command line) |
| My container `uxnp-pg-7c3a91` (`postgres:17`, tmpfs, no named volume) | `docker rm -f` of that name only, exit 0 |
| `docker ps -a` line count after | **3**, the same two containers as before, both still running and untouched |
| Ports | 3187 free, 55499 free |
| Left in place | the `ux-nprime` worktree, its `node_modules`, its `.next` (as instructed); the scratch folder of scripts, data and screenshots |
| Not used | no taskkill, no kill by image name, no `rm` of anything; no commit anywhere |

## Hand-off
- Status: PARTIAL
- Artefacts written/updated: `docs/03-ux/rulings/nprime-recheck-2026-12-18.md` (records-u worktree, not committed)
- Jira / GitHub updates: none (this run's instruction was to write the report only)
- Open questions: (1) F-2 (SCR-06 narrow mouse tree breaks names into letters; ruling and sheet say 56 px at every width): fix the build or change the ruling and sheet, and check whether the DEF-226 baseline test can pass vacuously in CI; (2) F-1c: does the triangle level 5 row on a phone or a finger join DEF-229 or get a rule; (3) F-3: is the 546 px left-aligned Account card accepted
- Risks raised: F-2 and F-1 are Sev-3 candidates not on the G8 known-limit list
- Recommended next agent: orchestrator, to relay F-2 and F-1 to the main session; then ux-expert to finish section 6 on a fresh run if the delivery lead wants the remaining items
