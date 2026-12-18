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

---

# Continuation 2026-12-18

Second measured run at master `cc89d87b`, same detached worktree (`ux-nprime`, reused build, tree clean at `cc89d87b`). Only the items left in section 6 were run; nothing that passed in the first run was repeated. F-1 and F-2 are not re-ruled here; the coordinator decides. Headless Chromium 158.0.8127.18 through the project's own Playwright library; the project's own e2e helpers for sign-in and seeding; invented data only.

## C0. Sideways scroll or clip at 240 / 256 px: reported first

| Screen and state | Width, pointer | Result |
|---|---|---|
| SCR-06 Approved (cost link in the nav) | tree 248, 256, 264, mouse 1024 and 1366 | The nav scrolls sideways by 4 px and the content ends 3.9 px past the nav. This is DEF-224, already known and on the G8 list; reported, not newly failed. |
| SCR-06 Draft, rates changed, cleared, never calculated | tree 248 to 400, mouse and touch | No sideways scroll, no clip. |
| SCR-06 level-5 dash row (Draft) | 56 readings (mouse tree 248 to 400, touch 300 to 400, phones 320, 360, 768) | Dash and "No figure yet" stay inside the row (right edge 8 px inside the link), status icon inside the row. No sideways scroll, no clip. |
| SCR-07 | all 28 looks | None. The SCR-07 tree is fixed at 320 (the tree-width setting does not reach it). The `page -15` reading is a negative scrollbar artefact, not an overflow. |
| SCR-26 session-ended and server-error cards | 1366, 768, 360, 320 | No page scroll in any look. |

Tree width 240 itself was not read separately (the mouse set was 248, 256, 264, 280, 292, 300, 320, 400). Nothing new was found at 248 or 256.

## C1. Result per item

| # | Item | Screen, width, pointer | Measured against expected | Result | Proposed Sev |
|---|---|---|---|---|---|
| 1 | Loading state, Lead Recalculate | SCR-06; 1366, 1024, 768 mouse; 360, 320 touch | Recalculate has `aria-busy=true` and stays enabled and focused; three tile skeletons with figures `visibility:hidden`; polite live region "Calculating. This takes a moment."; Download and Approve stay off. Matches the mock-up (skeleton tiles, aria-busy). Axe clean. Bar grows to about 87 px at 1366. | PASS | none |
| 2 | Error state, Lead Recalculate (forced 500) | SCR-06; same five looks | Message is a `role="alert"` inside the sticky bar: "We could not calculate this estimate. Nothing was changed. Try again." Recalculate returns to enabled, focus kept. Mock-up has a danger notice plus a separate "Try again" button; the build has no separate button (Recalculate is the retry). **Bar heights in this state: 177 (three rows) at 1366, 233 at 1024 and 768, 333 at 360 and 320**; Recalculate stretches to 503 px with Approve alone on its own row. Normal cleared bar is 69 / 125 / 237. TL-15 to TL-17 do not cover this state, but the intent of TL-16 (never three rows at 1024 and 1366; whole rows 69, 125, 181) is broken, and at 320 x 640 the pinned bar is 333 of 640 px. | FAIL (layout); behaviour PASS | Sev-3 |
| 3 | Axe on the loading and error state at 320 x 640 touch | SCR-06 | `target-size` (serious) on `#review-change-customer`. The page had scrolled to y 234 after the harness click, leaving "Change customer" 4 px half under the sticky header. A control at rest or fully scrolled out does not trigger it (control run clean at y 0, 150, 250, 350, 450). Probably harness-induced. | Observation | Sev-4 |
| 4 | SCR-26 session ended (401) | 1366, 768, 360, 320 | Heading focused (`h1`), `p role="alert"`, status 401, axe clean. Card 696 x 296 / 712 x 296 / 328 x 318 / 288 x 340 against mock-up 696 x 360 / 712 x 360 / 328 x 388 / 288 x 410. The build puts 48 px top and bottom and 24 px sides straight in the card (inner 694 against 646), icon circle 48 against 64, sentence cap 546 against 440, button "Sign in again" 116 x 44 against "Sign in" 78 x 44. Same family as F-4. | PASS (behaviour, a11y); visual difference | Sev-4 |
| 5 | SCR-26 server error (500, app boundary) | same four widths | Card 696 x 296 / 712 x 296 / 328 x 366 / 288 x 366; text carries a reference "req-" plus a digest; "Try again" 119 x 44; axe clean. With the fault still present "Try again" keeps the card (no loop); with the fault gone it recovers. Mock-up error500 is 696 x 360 at 1366. Estimate and queue pages also have an in-page read-error card ("We could not load this estimate..."), which is not the SCR-26 boundary. Heading focus is not moved on this card (activeElement is body); not required by the spec. | PASS | Sev-4 (size, as item 4) |
| 6 | SCR-06 level-5 dash row (draft row 1.1.1.4.1) | mouse 1024 and 1366 tree 248 to 400; touch tree 300 to 400; phones 320, 360, 768 | T1 and T2: dash and sr-only "No figure yet" inside the row in all 56 readings; status icon inside the row; no clip or sideways scroll. **Name column (not ruled for level 5):** mouse tree 248, 256, 264, 280, 292, 300: column 0.0 px, 12 one-letter lines, 7 splits inside words, link 272 px high; tree 320 (default): column 19.2, 6 lines ("In / ve / nt / ed / te / xt"), 3 splits, link 162 x 140; tree 400: column 99.2, 1 line. Touch tree 300: column 23.2, 4 lines, 2 splits, link 72 high; touch 320: 43.2, 2 lines; touch 400: 123.2. Phone 320: 37.8, 3 lines, 1 split, link 74; 360: 44.2, 2 lines, link 52; 768: 383.2, 1 line. | Dash PASS; name column FAIL (same class as F-2, worse) | Sev-3, group with F-2 (coordinator decides) |
| 7 | SCR-07 terms through the strict analyser | `/costs/1.1.2`; 28 looks | 0 failing readings. Name column L3 / L4: touch 1024 and 1366 124.0 / 104.6, one line each (A5.5: 124.0 / 104.6); mouse 1024 and 1366 132 / 96.6 (ruling says 133 / 98: within rounding of the font set, see C2); 360: 137 / 122.6; 320: 97 / 82.6 (L4 two lines, a long name three); 768: 504 / 464.6. No figure or count in the SCR-07 rows. | PASS | none |
| 8 | SCR-07 layout against the mock-up | 1366 | Same structure (parts tree left, row header with BG box, six stage cards, closing notes). Differences: no rupee sign on figures and stage totals; stage totals are plain numbers; the BG box has no boxed "THIS ROW, ON SCREEN AND IN THE EXCEL ROW" heading (a small label "This row, on screen and in the Excel row" is there); the tree has no status ticks and no row-count; "View inputs" link at the right of the heading (not in the mock-up); the stage card titles use the build's own wording ("Weights & Areas" against "Weights and areas"). This is C-15, still true. | Matches N | Sev-4 |
| 9 | Bar sub-case: rates changed | SCR-06; 1366, 1024, 768, 360, 320 | Five buttons (Ignore RFQ, Download, Recalculate, Send back to Engineer, Approve and lock). Bar 69 (one row) at 1366, 125 at 1024 and 768, 237 (four rows, 13 + 56 x 4) at 360 and 320. TL-16 and TL-17 hold. Notice `role="status"` "Rates changed since this was calculated. 1 material price changed ... Recalculate to use them. Approving is not blocked." with a plain in-page link `#review-calculate` (76 x 18). Enter on the link moves focus to Recalculate. Axe clean at all five looks. | PASS | none |
| 10 | TL-19 after Recalculate | SCR-06 draft and rates-changed start; 1366, 1024, 768 mouse; 360, 320 touch | `document.activeElement.id === "review-calculated"`, text "Calculated dd/mm/yyyy, hh:mm IST . configuration version 1", clear of the bar (1366: bottom 416 against bar top 699; 360: 428 against 619; 320: 304 against 459; 768: 490 against 955). From rates changed the notice is gone. Axe clean. | PASS | none |
| 11 | TL-19 after Approve | SCR-06; 1366 mouse, 360 touch | Focus lands on `#review-approved-notice` ("Approved and locked on ..."), **not** on `#review-calculated`. Clear of the bar. The ruling text says focus is on the calculated line after Recalculate and after Approve; the build (`approve-button.tsx`, `focusAfter = APPROVED_NOTICE_ID`) and the repo's approve spec put it on the approved notice. Landing on the approved notice is a sensible outcome. The Approve dialog opens with focus on `#approve-price`; axe clean. | FAIL against the literal ruling text; behaviour reasonable | Sev-4 (wording mismatch; coordinator to amend TL-19 or the build) |
| 12 | TL-18 axe run (reason text and axe) | SCR-06; never calculated, cleared, prepared, rates changed, approved, unlocked current, unlocked and changed, cancelled, removed; 1366, 1024, 768, 360, 320 | Zero axe violations with the project tags. Reason strings exactly as A2.3: Download "Calculate or Recalculate first. There is no file until a calculation is current."; Approve never calculated "Calculate first. Approving is available once the figures have been calculated."; cleared and unlocked-and-changed "Recalculate first. Approving is available once the figures have been calculated again."; unlocked, cancelled, removed "Recalculate first. Approving is available once this Draft has been calculated again." Each reason element is 1 x 1 px, `display:block`, `position:absolute`, not `aria-hidden`, inside the DOM. Bar heights: never calculated 69 / 69 / 69 / 125 / 125; unlocked, cancelled, removed 69 / 69 / 69 / 125 / 181; approved (Lead) 69 at 1366 and 125 at 360. | PASS | none |

## C2. F-2 font set: which one this machine renders

This machine renders **set W (fractional advance)**. Evidence: the app font is IBM Plex Sans (a custom web font, `isCustomFont: true`, platform font "IBM Plex Sans SemiBold"). The per-glyph advances of "Invented text" here are 5.61, 7.86, 6.78, 7.70, 7.97, 4.88, 7.70, 8.13, 3.33, 4.88, 7.53, 7.11, 4.92: not whole numbers. The row number "1.1.1.1" is 50.41 px wide here, against 49.0 (7 glyphs x 7 px) in set C.

Why: the font file is the same everywhere. The difference is the rasteriser. Chromium on Windows (DirectWrite) places glyphs at sub-pixel advances; CI's Linux Chromium uses whole-pixel advances. The launch flags `--disable-font-subpixel-positioning` and `--font-render-hinting=full` changed nothing on this machine, so set C cannot be reproduced here.

Measured on this machine, mouse, 1024, SCR-06: level 4 name column **0.0 (tree 248), 0.0 (256), 14.6 (280), 54.6 (320), 134.6 (400)**; level 3 18.0 / 26.0 / 50.0 / 90.0 / 170.0. In set C the level 4 column at tree 320 is 183 - 78 - 49 = **56.0**, so a 56 px reading at 320 is consistent with set C and with these W values (54.6): the font set only moves the value by about 1.4 px. At tree 248 the arithmetic (link 111 - 78 - number) is negative in either set, so a 56 px reading at 248 cannot come from the font set. QA checks separately whether CI's test reads 56 px and at which tree width.

## C3. C-10 to C-26 sweep (build against mock-up, 1366; 360 for C-11 and C-19)

Method: the same pairs as run N were re-captured at `cc89d87b` and read against the mock-up and against the C item text in run N. "Still holds" means the N description is true today. Where the build text differed from run N's capture, I read the difference; the changes were data (this run's invented data, other task and customer names) or the previously known wording, not a layout change.

| C | Screen | N-prime reading | Status |
|---|---|---|---|
| C-10 | SCR-04 Assign task, default and error | Build is a single column, Engineer then Customer Name, Customer Short Name, folder, deadline date and time paired, then Title and Subject stacked (the mock-up pairs Engineer with Customer Name and Title with Subject). Error state: the build lists six problems (Engineer, customer, folder, deadline, title, subject) with an inline message under each field; the mock-up shows five (its Title is pre-filled). Each message is plain and actionable. | Still holds |
| C-11 | SCR-03 Task queue, Open, 1366 and 360 | The row action is still the large outlined "Reassign or change deadline" button, 176 x 57 px; rows are 157 to 179 px high against 137 in the mock-up (the N figures of "about 90 and 70" were taken on different data; the ratio is the same direction). "Assign task" still has the user-plus icon (lucide `user-plus`); mock-up has "+". At 360 the build shows every field as a stacked list per task with the button full width; the mock-up shows cards with Copy path and Open. | Still holds |
| C-12 | Side nav | "Fields and formulas (view only)" still wraps onto two lines. | Still holds |
| C-13 | Side nav footer | No "Version 1.0 / Accucut Lasers Pvt Ltd" footer (known DEF-106). | Still holds |
| C-14 | SCR-06 tiles | Tile label "Tool Cost"; the "Whole estimate: the sum of every row's BG" line is not shown; the labels "Total Unit Production Price" and "Excel column BL" are separate lines. | Still holds |
| C-15 | SCR-07 | See C1 item 8. No rupee sign on figures or stage totals; no boxed row heading. | Still holds |
| C-16 | SCR-10 Excel export | Task queue is not highlighted in the nav; the only chip is "Not downloaded"; "How BL2 is made" is plain text; "What the file holds" is one bullet list with a short label list. The mock-up has two chips, a callout box and a three-column check list. | Still holds |
| C-17 | SCR-08 Approve dialog | Rupee sign at the right end of the price box (x 894, the mock-up has it at x 427 on the left); no icon in the title; the notices (rates changed, and "difference is recorded as an override") sit above the field (override notice at y 407, field at y 525; the mock-up has it at y 460 below the field at y 376). | Still holds |
| C-18 | SCR-09 Unlock dialog | Empty reason box with no placeholder (mock-up: "For example: customer revised the door cut-out"); no icon in the title; build has two buttons "Keep it locked" and "Unlock", mock-up only "Unlock" in the footer; the build's notice names what changed since approval. | Still holds |
| C-19 | SCR-01 Locked out, 360 and 1366 | Cross icon, one plain sentence "Too many attempts. Try again in 15 minutes, or ask the Admin to reset your password." (mock-up: lock icon, bold "Too many attempts." then the second sentence). | Still holds |
| C-20 | SCR-11 Process master | Edit and delete are plain red icons (the screenshot shows no visible box; the mock-up has bordered square buttons). The icon buttons are 36 x 36 px. | Still holds |
| C-21 | SCR-12 Customer edit | Name and short name on the first row, Phone and E-mail on the second, Address on the third (mock-up: name, short name and phone on one row). The rate rows are taller in the build (row spacing 34.5 against 30.5 in the half-scale pair; the live row height was not read because the seeded customer link was not found). | Still holds |
| C-22 | SCR-13 Materials and lists | The Materials tab still has a "Search materials" box (present: yes); the exchange-rate labels are "1 USD in rupee sign" and "1 EUR in rupee sign" (mock-up: "1 US dollar in rupees", "1 euro in rupees"). | Still holds |
| C-23 | SCR-15 Settings | Small switch label on the left, "Backups" as a separate card, and the extra "Sending is not enabled on this server yet" notice (ruled while e-mail is off). The "Backup late" and "server disk has not been read yet" lines are this throwaway database's state, not a layout difference. | Still holds |
| C-24 | SCR-17 Fields and formulas, Admin and Lead | The "System" tag sits under the field name; rows are taller (two-line wrapping of the section and the formula column); the formula column is narrower than the mock-up. | Still holds |
| C-25 | SCR-19 Insert field step 1 | Three choices stacked as full-width rows, the first preselected and tinted red; the steps are inside the card (mock-up: pill steps above the card, choice cards side by side). | Still holds |
| C-26 | SCR-21 Checkpoints | Two stacked cards in the left column, long explanatory text and an extra notice ("The fields and formulas have not changed since checkpoint ..."); the saved checkpoints card shows a Current chip. The Revert button on non-current rows could not be seen: this database has only one checkpoint. | Still holds (Revert not exercised) |

Nothing in C-10 to C-26 has been fixed since N and nothing got worse. No new difference above Sev-4 was found in this sweep. The Download .xlsx action was not exercised (the export worker bundle is missing from the reused build), so the C-16 download behaviour is untested here.

## C4. Hand-check sheet: lines to correct (the sheet was NOT edited)

Add to the lines in section 8:

| Line | Say instead |
|---|---|
| TL-19 (after Approve) | "After Approve, focus is on the approved notice ('Approved and locked on ...'), clear of the bar. After Recalculate it is on the 'Calculated ...' line." Coordinator to decide whether the ruling or the build changes. |
| SCR-06 Recalculate error | Add: "An error shows inside the bar; the bar is 177 px (1366), 233 (1024 and 768), 333 (360 and 320) high and Approve sits alone on its row." Delete any wording that says the bar keeps its one or two rows. |
| SCR-06 level 5 (mouse, tree 248 to 300) | Add: "A level 5 name breaks into one letter per line at tree widths below about 300; at the default 320 it reads 'In / ve / nt / ed / te / xt'." Same warning as F-2. |
| F-2 (SCR-06 level 4 name column, mouse, tree under 320) | Say "0 px at tree 248 and 256, 14.6 at 280, 54.6 at 320 on a machine with fractional glyph advance; 56 in CI's whole-pixel set at 320". Do not say "56 px at every width". |
| SCR-07 mouse name column | "132 (L3) and 96.6 (L4) at 1024 and 1366" in place of the ruling's 133 and 98 (font-set rounding only). Touch values 124.0 and 104.6 are right. |
| SCR-26 | "Session ended: card is 296 px high at 1366 and 768, 318 at 360, 340 at 320 (mock-up 360, 388, 410). Server error 296, 296, 366, 366. Button text is 'Sign in again' and 'Try again'." |
| TL-18 reasons | Correct as written: the reason strings are exactly as A2.3. |
| C-17 and C-18 | Add that the unlock dialog has two buttons ('Keep it locked', 'Unlock') against one in the mock-up. |

## C5. Run facts and disclosures

- Resources before starting: free RAM 10.72 GB, C: 40.68 GB; after the server started 10.44 GB and 39.23 GB; at the end 11.03 GB and 41.15 GB. Neither check blocked the run. No build was needed: I reused the existing `.next` (BUILD_ID present, worktree clean at `cc89d87b`). The export worker bundle is not in that build, so Download .xlsx was not exercised.
- Server: `next start` on port 3189. Database: one throwaway `postgres:17` container with a unique name, on tmpfs, no named volume. Roles created with the repository's own role script; `prisma migrate deploy` and the seed-version script run against it.
- Secrets and env: all values invented. They were passed through a small wrapper script of `export` lines in my scratch folder (not an `.env` file); no `.env*` path appears in any command. The invented sign-in password is the one the repository's e2e helpers use.
- In my throwaway database only: a temporary `REVOKE SELECT` on three tables from the app role to force a server error (all re-granted, the last grant confirmed), a `+1` and `+2` change to invented material prices to trigger "rates changed", and invented rows. The system row "Not applicable" was refused by its trigger and was left alone.
- Browser: headless Chromium 158.0.8127.18 through the project's Playwright library; no MCP browser tool; no `.xlsx` opened (the file at the worktree root was never opened).
- No file in the `ux-nprime` worktree was changed (git status clean at `cc89d87b`). Scripts, JSON and screenshots are in one new scratch folder outside every worktree. No commit anywhere. Only this report file was touched in the records worktree.
- Nothing was denied.

## C6. Clean-up evidence

| Step | Evidence |
|---|---|
| `docker ps -a` line count before my run | 3 (header and the two containers I did not start) |
| `docker ps -a` line count just before clean-up | 4 (mine added) |
| My container `uxnp2-pg-3b8e5d` (`postgres:17`, tmpfs, no named volume) | `docker rm -f` of that name only, exit 0 |
| My `next start` | node PID 23884 (started by me, port 3189, command line checked first). `kill` from the shell does not see Windows PIDs ("No such process", exit 1, reported), so I signalled that one PID from node (`process.kill(23884)`); `Get-Process` then showed it gone. No taskkill, no Stop-Process, no kill by image name. |
| `docker ps -a` line count after | **3**, the same two containers as before, both still running and untouched |
| Ports | 3189 and 55497 have no listener (netstat shows only closing connections from my own run until the server stopped; the LISTENING check returns nothing) |
| Other processes | no node or browser process of mine remains (command-line check); the node process I did not start was not touched |
| Left in place | the `ux-nprime` worktree, its `node_modules` and `.next`; the scratch folder |
| Not used | no `rm` of anything; no commit |

## Continuation hand-off
- Status: COMPLETE for the items listed as left (export download and the Revert row of SCR-21 are the only parts not exercised, both for build or data reasons stated above)
- Artefacts written/updated: `docs/03-ux/rulings/nprime-recheck-2026-12-18.md` (section "Continuation 2026-12-18" appended in the records-u worktree, not committed)
- Jira / GitHub updates: none (the instruction was to write the report only)
- Open questions: (1) Recalculate error state: is a bar of 177 / 233 / 333 px acceptable, or does it get a rule (propose Sev-3; suggest the message sits above the bar buttons in a compact row and Approve stays in the button row); (2) level 5 name column below tree 300 (mouse) belongs with F-2; same decision; (3) TL-19 after Approve: amend the ruling to "focus on the approved notice", or change the build; (4) the 56 px reading at tree 248 in F-2 cannot come from the font set (negative arithmetic); QA to confirm what CI actually reads and at which width
- Risks raised: F-2 and its level 5 extension (Sev-3, not on the G8 known-limit list); Recalculate error-state bar (Sev-3); no new Blocker, Critical or Major
- Recommended next agent: orchestrator, to relay the open questions to the coordinator; then ux-expert to update the hand-check sheet lines in C4 once the decisions are made


## Deviation list additions, 2026-12-18 (ux-expert; coordinator's follow-up to A2.10)

This is the deviation list of this report (items M-1 and M-2 above, and the C4 hand-check lines). New items:

| ID | Where | Deviation | Direction | Fix |
|---|---|---|---|---|
| **D-1** | Mock-up `SCR-06.html:72` (`#state=error`) | The failed-Recalculate frame draws a separate "Try again" button beside the danger notice. The spec does not name one: ux-spec 0.71 line 1705 (Error row, "beside the button"), line 1730 ("the button stays on screen and enabled, so 'try again' is a real action"). The retry is Recalculate | **The mock-up is wrong**; the build (no separate button) is right | Corrected in the post-G8 docs PR #1127: the frame shows the message as the first row of the bar (A2.10) and no separate button |
| **D-2** | Build `review-texts.ts:80` at `cc89d87b` (`CALCULATE_FAILED`) | Says `We could not calculate this estimate. Nothing was changed. Try again.` Spec 0.30 (lines 1705, 1726, 2823) withdrew it: "Nothing was changed" can be false after a write (section 6.0, line 1727) | **The build is wrong**; the mock-up has the 0.30 words | The A2.10 fix PR changes the string to the spec's sentence (A2.12 item 2). Sev-3 with the bar defect; C1 item 2 above listed the two strings without calling it a defect |
