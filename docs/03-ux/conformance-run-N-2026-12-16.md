# Full build-versus-design conformance run at N, 2026-12-16

| Item | Value |
|------|-------|
| Author | ux-expert (alone; one authorised local run) |
| Build under test | N = `eadb32e024554aa4d8ecf13b15314374f9d3a213` (production build, `next build` then `next start`, worker not running) |
| Design under test | The HTML mock-ups in `docs/03-ux/screens/` read **from the N tree** (SCR-00 to SCR-26), plus the ux-spec and rulings DL-306, DL-357, DL-418, DEF-077, DEF-093 as ruled |
| Grading | DL-414: Sev-2 where an acceptance criterion fails; Sev-3 where the design differs and no AC fails; Sev-4 for cosmetic lists. Grades here are proposed; master grades. |
| Screenshots | Local screenshots, listed in the orchestrator hand-off. They are not committed. File names below are `<screen>_<role>_<state>_<width>_build.png` and `_mock.png` (pairs: `<same stem>_pair.png`; DEF-216: `DEF-216_*`). |
| Data | Invented only (Test Admin, Test Lead, Test Engineer, `@example.test`, three invented customers, 16 invented estimates). No customer name, part number or rate from real files. |

## 1. Result in one view

- **Differences found: 27. Sev-2: 0. Sev-3: 9. Sev-4: 18.**
- No Sev-2 was found. That is a visual-and-structure finding only: this run did not verify story ACs one by one (that is QA's job), so a Sev-2 could still exist where an AC is wider than the look.
- **NFR-002 holds.** Every Engineer page, state and width was scanned (page HTML and every JSON response the page fetched) for planted rates, prices, exchange rates, specific gravity, scrap, the approved price and formula text. **Zero hits.** Engineer routes that must not open (Process master, Customers, Materials, Users, Fields and formulas, Settings, Audit log, Cost details, Excel export) return the 403 page; another Engineer's estimate returns 404.
- **No horizontal overflow** at 360, 768, 1024 or 1366 in any of the 643 build captures. No broken image. The only console error is the expected 401 on the SCR-01 wrong-password state.
- The look problems cluster in three places: the SCR-06 parts tree (C-01, C-02, C-05), dialogs wider than designed (C-03) and the system pages (C-04).

## 2. DEF-216 first (Jira AQP-643, GitHub #1128): reproduced, with the measured gap

**Reproduced** on the build as Lead and as Admin (identical), SCR-06, Q-2026-0002 (Draft, Main Assembly "1" and Part "1.1", nothing typed, nothing calculated), at all four widths, with a finger (touch) and with a mouse. Under the Main Assembly row a lone dash sits on its own line, then a blank band, then row 1.1 shows "- View cost details -" (count dash, link, figure dash). At 360 the "View cost details" line wraps and the figure line grows to 70 to 90 px.

Gap measured as "from the bottom of the last text line of a row to the top of the next row's text", in px, Main Assembly row with nothing calculated:

| Width | Touch (finger) | Mouse |
|-------|----------------|-------|
| 360 | **80** | **80** (tree is a closed disclosure "Parts tree 1 Main Assembly"; opened for the measurement) |
| 768 | **80** | **80** |
| 1024 | **80** | **58** |
| 1366 | **80** | **58** |

Composition of the row: touch (the row is selected, so the toolbar slot is drawn): link line 44 + figure line 44 + toolbar slot 48 = **row 140 px**. Mouse at 1024 and wider: link 36 + figure 24 + slot 40 + 4 padding = **row 104 px** (about 44 px of empty space per row). Row 1.1 (Part), not selected on touch: slot 0, row 92 px at 768 and 138 px at 360 and 1024+ where the link line wraps; with a mouse every row reserves the slot (140 px at 768, 104 to 124 px at 1024+, 186 px at 360).

The same 80 and 58 px band exists when the estimate **is** calculated (the count "12.5 nos" fills the line so it does not read as stray), which is why it only looks wrong with nothing calculated. Mouse rows with figures show 56 to 67 px blank; touch rows not selected 12 to 30 px.

Design: the mock-up SCR-06 "Not calculated" tree (and the ux-spec "Even rows") shows one compact line per row, with no dash for the count and no reserved empty slot. Grade proposed in the record: Sev-3 (no AC names the dash or the space). I agree. Files: `DEF-216_lead_NOCALC_<360|768|1024|1366>_<touch|mouse>_build.png`, `DEF-216_SCR-06_draft_<360|768|1024|1366>_mock.png`, `DEF-216_sheet.png` (contact sheet), and `SCR-06_lead_notcalc_<w>_build/mock/pair.png`.

## 3. Difference list

Columns: ID, screen, role, state, width, what the build shows, what the design shows, files, grade. "All" widths means 360, 768, 1024 and 1366 were all captured and the difference holds.

### Sev-3

| ID | Screen | Role | State | Width | Build shows | Design shows | Files | Grade |
|----|--------|------|-------|-------|-------------|--------------|-------|-------|
| C-01 | SCR-06 Estimate review, Parts tree | Lead, Admin | Draft, nothing calculated (Q-2026-0002) | All | DEF-216: lone dash line under the Main Assembly, 58 to 80 px blank band, "- View cost details -" on the Part | One compact line per row, no count dash, no empty band | `SCR-06_lead_notcalc_*`, `SCR-06_admin_notcalc_*`, `DEF-216_*` | Sev-3 |
| C-02 | SCR-06 Parts tree rows | Lead, Admin | Cleared, Prepared, Approved, Typed (all with a tree) | All (worst 360 and mouse at 1024+) | Each row is 3 lines (count, "View cost details" link, figure) in a 66 to 186 px tall row; the tree card becomes a long scrolling column beside the form | Row is one line: name, count and BG together; "View cost details" opens from the row | `SCR-06_lead_cleared_1366_pair`, `SCR-06_lead_prepared_*`, `SCR-06_admin_cleared_*`, `SCR-06_lead_typed-notcalc_*` | Sev-3 |
| C-03 | Every dialog: SCR-06 (approve, ignore, quoted, change customer, unlock, cancel), SCR-08, SCR-09, SCR-11, SCR-12, SCR-13, SCR-14, SCR-20, SCR-05 delete and move | Lead, Admin, Engineer | Dialog open | 768, 1024, 1366 (at 360 the width is the same as the design) | Dialog stretches to the window width minus 32 px: 736 px at 768, 992 px at 1024, 1334 px at 1366. Cause seen in code: `max-w-120` draws nothing because the project replaced the Tailwind spacing scale (`src/components/ui/dialog.tsx`, `master-search-box.tsx`); the same class family appears in `insert-field-letters.tsx` and `suggestions.tsx` (`max-h-60`, `min-h-30`) | Dialog about 420 to 560 px wide, centred | `SCR-08_lead_default_1366_pair`, `SCR-09_lead_default_1366_pair`, `SCR-06_lead_dlg-approve_*`, `SCR-14_admin_add_1366_pair`, `SCR-11_admin_add_*`, `SCR-11_admin_delete-dialog_*`, `SCR-12_admin_delete_*`, `SCR-13_admin_delete_*`, `SCR-20_admin_delete-dialog_*` | Sev-3 |
| C-04 | SCR-26 System pages (404, 403, signed-out gate) | Lead, Engineer, Admin | Not found, Forbidden, Not theirs | All (stretch at 768 and wider) | No side navigation; the message card stretches to the full content width | Side navigation present; a centred card of about 330 px | `SCR-26_lead_notfound_1366_pair`, `SCR-26_eng_forbidden_*`, `SCR-26_eng_not-theirs_*`, `SCR-07_eng_forbidden_*`, `SCR-10_eng_forbidden_*` | Sev-3 |
| C-05 | SCR-06 Parts tree legend | Lead, Admin | Draft, nothing calculated | 1366 (and 1024) | The tree card is a fixed-height scrolling panel; the sentence "No figures yet. They appear after Calculate." is cut off at the card's bottom edge and the legend is below the fold | Legend and the sentence sit under the tree, visible | `SCR-06_lead_notcalc_1366_pair`, `SCR-06_lead_cleared_1366_pair` | Sev-3 |
| C-06 | SCR-06 action bar | Lead, Admin | Prepared, Cleared, Rates changed, Approved (all calculated states), and Draft | All | The actions (Recalculate, Download .xlsx, Approve and lock, Send back, Ignore RFQ) are a card at the very bottom of the page, after the whole input form, so on a long estimate the Lead scrolls to find Approve | A bar directly under the header, above the tiles, with the same actions | `SCR-06_lead_cleared_1366_pair`, `SCR-06_lead_ratechanged_1366_pair`, `SCR-06_lead_notcalc_360_pair` | Sev-3 |
| C-07 | SCR-06 action bar | Lead, Admin | Prepared (clean) | All | No Recalculate button; shows Download .xlsx, Approve and lock, Send back to Engineer, Ignore RFQ | Mock-up Prepared has Recalculate beside Download. To confirm against the ux-spec text; if Recalculate is deliberately hidden when nothing changed, the mock-up should say so | `SCR-06_lead_prepared_*` | Sev-3 (pending a ruling check) |
| C-08 | SCR-03 Task queue | Lead, Admin (also the search card for Engineer) | Open, Overdue, Closed, Ignored | All; worst at 360 | Filters sit in their own card above the tabs card; at 360 all five filter controls stack fully expanded, so the first task starts far down the page | Tabs first; filters inside the same card as the tabs and the list | `SCR-03_lead_open_*`, `SCR-03_admin_open_*`, `SCR-03_eng_open_*` | Sev-3 |
| C-09 | SCR-03 My tasks | Engineer | Open, Overdue, Closed | All | Folder path is a red underlined link with a 44 px outlined "Copy path" button that wraps below the path in some rows and beside it in others; no per-row "Open" button (the task ID link opens the estimate) | Folder path as plain mono text; small "Open folder" and "Copy path" links; an "Open" button on each row | `SCR-03_eng_open_*`, `SCR-03_eng_overdue_*` | Sev-3 |

### Sev-4

| ID | Screen | Role | State | Width | Build shows | Design shows | Files | Grade |
|----|--------|------|-------|-------|-------------|--------------|-------|-------|
| C-10 | SCR-04 Assign task | Lead, Admin | Default, Error | All | One long single column (Engineer, Customer Name, Customer Short Name, folder, deadline) | Related fields in pairs (Engineer and Customer Name side by side) | `SCR-04_lead_default_*`, `SCR-04_lead_error_1366_pair` | Sev-4 |
| C-11 | SCR-03 Task queue | Lead, Admin | Open | All | Row action is a large outlined "Reassign or change deadline" button (rows about 90 px tall); "Assign task" button uses a user-plus icon | Small pencil icon button (rows about 70 px); "+" icon | `SCR-03_lead_open_1366_pair`, `SCR-03_lead_open_360_pair` | Sev-4 |
| C-12 | Left navigation (all screens with it) | Lead | Any | All with side nav | "Fields and formulas (view only)" wraps awkwardly onto two lines | "Fields and formulas" with a separate right-aligned "View only" | `SCR-06_lead_cleared_1366_pair`, `SCR-07_lead_default_1366_pair`, `SCR-10_lead_default_1366_pair`, `SCR-23_lead_default_1366_pair` | Sev-4 |
| C-13 | Left navigation | All | Any | 1024, 1366 | No "Version 1.0 / (c) Accucut Lasers Pvt Ltd" footer (known DEF-106) | Footer present | every pair at 1366 | Sev-4 |
| C-14 | SCR-06 tiles | Lead, Admin | Prepared, Cleared, Approved | All | Tile label "Tool Cost"; no "Whole estimate: the sum of every row's BG" sub-text | "BL / Total Tool Cost (INR) BN" and the sub-text (DEF-111 and DEF-112 family) | `SCR-06_lead_cleared_1366_pair`, `SCR-06_lead_ratechanged_1366_pair` | Sev-4 |
| C-15 | SCR-07 Cost details | Lead, Admin | Default (row 1.1) | 1366 | Figures without the rupee sign, stage headers show a plain total, no "This row, on screen and in the Excel row" boxed heading | Rupee sign on figures and stage totals; boxed heading for the row figure | `SCR-07_lead_default_1366_pair` | Sev-4 |
| C-16 | SCR-10 Excel export | Lead, Admin | Default | 1366 | Task queue not highlighted in the side nav; no status chips beside the heading except "Not downloaded"; "How to reconcile" is plain text; "What the file holds" is one bullet list | Task queue highlighted; "Prepared" and "Downloaded" chips; callout box; three-column check list | `SCR-10_lead_default_1366_pair` | Sev-4 |
| C-17 | SCR-08 Approve and lock (dialog) | Lead, Admin | Default | 1366 | Rupee sign sits at the right end of the price box; no lock icon in the title; the "difference is recorded as an override" notice sits above the field | Rupee prefix on the left; lock icon in the title; notice below the field | `SCR-08_lead_default_1366_pair` | Sev-4 |
| C-18 | SCR-09 Unlock (dialog) | Lead, Admin | Default | 1366 | Empty reason box | Placeholder "For example: customer revised the door cut-out"; lock icon in the title | `SCR-09_lead_default_1366_pair` | Sev-4 |
| C-19 | SCR-01 Sign in | Signed out | Locked out | 360, 1366 | Banner has a cross icon and one plain sentence "Too many attempts. Try again in 15 minutes, or ask the Admin to reset your password." | Lock icon, bold "Too many attempts." then the second sentence | `SCR-01_anon_locked_360_pair` | Sev-4 |
| C-20 | SCR-11 Process master | Admin | Default | 1366 | Row edit and delete are plain red icons | Bordered square icon buttons | `SCR-11_admin_default_1366_pair` | Sev-4 |
| C-21 | SCR-12 Customer edit | Admin | Edit | 1366 | Phone and E-mail on a second row; rate rows about 34 px high | Name, short name and phone on one row; rate rows about 30 px | `SCR-12_admin_edit_1366_pair` | Sev-4 |
| C-22 | SCR-13 Materials and lists | Admin | Exchange rates, Materials | 1366 | Extra "Search materials" box on the Materials tab; labels "1 USD in rupee sign" and "1 EUR in rupee sign" | No search box; labels "1 US dollar in rupees" and "1 euro in rupees" | `SCR-13_admin_exchange-rates_1366_pair`, `SCR-13_admin_materials_*` | Sev-4 |
| C-23 | SCR-15 Settings | Admin | Default | 1366 | Switch label small and left; "Backups" is a separate card; extra "Sending is not enabled" notice (as ruled while e-mail is off) | Large "E-mail alerts: OFF" heading with the switch at the right; last backup and disk lines inside the same card | `SCR-15_admin_default_1366_pair` | Sev-4 |
| C-24 | SCR-17 Fields and formulas | Lead, Admin | Default | 1366 | "System" tag sits under the field name; rows slightly taller | Tag right-aligned in the row | `SCR-17_admin_default_*`, `SCR-17_lead_default_*` | Sev-4 |
| C-25 | SCR-19 Insert field | Admin | Step 1 | 1366 | Three choices stacked as full-width rows, the first preselected | Three choice cards side by side | `SCR-19_admin_step1_1366_pair` | Sev-4 |
| C-26 | SCR-21 Checkpoints | Admin | Default | 1366 | Current configuration and the save form are two stacked cards in the left column; explanatory text makes it long | Save form inside the current-configuration card; Revert button on non-current rows | `SCR-21_admin_default_1366_pair` | Sev-4 |
| C-27 | SCR-04 breadcrumb and queue links | All | Default | 1024, 1366 (mouse) | Breadcrumb link "Task queue" measured 71 x 22 px; folder-path links in the queues 22 px high | At least 24 px. The folder path is exempt under NFR-017; the breadcrumb is not named there. Measured with a mouse; NFR-017 is a touch rule, so this is a WCAG 2.5.8 observation, not an NFR-017 failure | `SCR-04_lead_default_1024_build`, `SCR-03_eng_open_360_build` | Sev-4 |

### Checked and found to match (no difference)

SCR-01 default and wrong-password (the plain-text "Forgot your password" is the R1 design), SCR-02 request and invalid, SCR-04 intro line and the copy tip, SCR-05 Engineer (default, typed, approved, sent back, quantity warning, empty draft), SCR-11 default layout, SCR-14 add layout, SCR-23 profile and password cards, SCR-24, SCR-25 account menu and mobile navigation. Customer, folder and Assigned-by inside the Task cell of the queue is as ruled (DL-357, DL-418); the stacked tree at 768 is as designed (DEF-093).

## 4. Screens, states and widths not reached, and why

| Item | Why |
|------|-----|
| SCR-00 Design system | The page is hidden in production builds by ruling; not available on a production build. |
| SCR-22 E-mail alert previews | E-mails are sent, not shown as a screen. E-mail is off (`FEATURE_EMAIL=off`) and no mail server may be started in this run. |
| SCR-27, SCR-28 (CR-04 customer page and import) | Drafts only on the records branch; not built at N and not in the N mock-ups. |
| Loading states (SCR-05, 06, 07, 10, 11 to 24 skeletons) | Pages answer too fast to catch; only SCR-01 "loading" was forced with a delayed response. |
| 500 server error page | No safe way to make the server fail without changing code. |
| Worker-dependent states: backup finished or failed, disk nearly full, test e-mail sent or failed, daily digest | The worker is not running (health shows unavailable, as expected on this setup); SCR-15 shows "Backup late" and "no backup yet" only. |
| SCR-06 "Notes from the Lead" strip, SCR-05 notes | The invented data has no task notes; not tested. |
| SCR-06 Lead "Cancel approval" | Admin only; the Lead correctly has no such button (checked). Admin dialog captured. |
| SCR-02 mail-off submit | With e-mail off the E-mail field was not fillable by the script; the "request" and "invalid" states were captured. |
| SCR-05 add, delete and move menus at 360 (touch) | The row actions appear only after selecting a row on touch; the capture step failed at 360. Captured at 768, 1024 and 1366. |
| SCR-08 "override reason" at 360; SCR-09 "reason missing" at all widths; SCR-09 "rates changed" at 360 | The dialog step failed in the script (the confirm button was not found in time). SCR-08 default and invalid price, and SCR-09 default and rates-changed at 768 and wider, were captured. |
| Drag to reorder, image paste and upload failures, network failure and save-failed banners, Admin hand-over wrong-password variants | Not attempted (need injected faults or real files). |
| SCR-06 and SCR-07 at 1024 and 768 visually | Captured and checked by measurements (overflow, clipping, target sizes, console, NFR-002 scan). Side-by-side visual review was done at 1366 for every screen and at 360 for the key screens (SCR-01, 03, 05, 06 notcalc); the 768 and 1024 pairs were viewed only for the DEF-216 tree. |

## 5. Method and environment

- One detached worktree at N, a clean install from N's lock file, `prisma generate`, one production build, one `next start`, one throwaway PostgreSQL 17 container (no volume), one headless Chromium driven by the Playwright library. All removed after the run (see the hand-off).
- Capture rule: each build state and its mock-up state (hash `#state=...`, from the N tree) at 360 x 800 (touch), 768 x 1024 (touch), 1024 x 768 and 1366 x 768 (mouse); 643 build captures paired with 660 mock-up captures. Per capture: horizontal overflow, clipped text, targets under 24 px, dash-only elements, broken images, console errors, bad responses, Engineer cost-leak scan.
- node_modules: the main checkout's installed packages did not match N's lock file (31 version differences, for example next 16.4.3 against 16.4.5, and 260 non-optional packages missing), and the second candidate had no node_modules. No junction was made; a clean install was run in the worktree only.
- No product code was changed.

## 6. Issues for other roles

- product-owner / qa-engineer: C-03 and C-04 share one cause (the replaced spacing scale makes `max-w-*` classes draw nothing); one fix and one regression check can cover all dialogs and system pages. C-05 and C-02 touch the same tree component as DEF-216.
- master: please grade C-07 after reading the ux-spec on when Recalculate shows.
