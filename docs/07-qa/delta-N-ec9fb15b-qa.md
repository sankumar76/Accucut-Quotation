# QA delta read: N (`eadb32e0`) to `master` `ec9fb15b`

| Field | Value |
|-------|-------|
| Date | 2026-12-18 |
| Owner | qa-engineer |
| Scope | The seven merges after N: #1129 (DEF-218), #1130 (DEF-217), #1131 (DEF-216), #1133 (DEF-219), #1137 (DEF-220), #1138 (test only, fixture F-G), #1144 (DEF-223, DEF-225, DEF-227). `git diff eadb32e0..ec9fb15b`: 58 files, +4,081 / -305; 27 files under `src/` (469 added, 176 removed), all UI. **No file under `src/server/`, `src/app/api/`, `prisma/`, `package.json` or `package-lock.json`.** `src/lib/ui/tree-width.ts` and `tree-width-gestures.ts` changed (the 248 px minimum, the 300 px touch floor); they are UI-only |
| Method | Read-only: `git diff`, `git show`, `git grep` at `ec9fb15b`, `gh run view` and logs. **Nothing was built, run or opened in a browser** by QA. Every "Pass" below is the CI run of record, not a QA run |
| Not in scope | PR #1146 (DEF-226, DEF-228, A5.26, A5.27; head `8ef09e0e`, open): its checks were green or pending, none failed, at the read. DEF-226 and DEF-228 are **not verified** until it merges and N-prime's push run is read |
| Compared with | `docs/07-qa/final-review-g8.md`, `docs/07-qa/g8-regression-summary.md`, `docs/07-qa/N-eadb32e0-read.md` |

## 1. Verdict

**ACCEPT the delta, conditional on two things: PR #1146 merging and N-prime's own push run being clean on attempt 1.** No open Sev-1 or Sev-2 defect was found. No test was weakened or deleted to get green: every removed or changed assertion is replaced by one the tree-look ruling or a decision-log entry names (section 4). Each AC, ruling or defect fix that a PR claims has at least one asserting automated test, with the gaps in section 3 (all Sev-4). The delta touches nothing the Excel export or the server reads, so H-7's product risk is unchanged; H-1 and H-2's screens did change (section 6) and the hand-check sheet for N-prime reads them.

| Severity | New findings in this delta | Notes |
|----------|----------------------------|-------|
| Sev-1 | 0 | |
| Sev-2 | 0 | |
| Sev-3 | 2 | F-1 (two red `master` push runs of record, both test-only causes), F-2 (two red Windows-package runs, environment) |
| Sev-4 | 7 | F-3 to F-9 |

## 2. CI of record for the seven merges (read with `gh run view`, all attempt 1, none re-run)

| Merge | Commit | Push CI run | Result | Notes |
|-------|--------|-------------|--------|-------|
| #1129 DEF-218 | `b3483ecf` | 49952772243 | success | |
| #1130 DEF-217 | `66ac0d69` | 49974039370 | **failure** | E2E shard 4, `estimate-review-tree.spec.ts` ED-37 [desktop], both attempts (8.2 s, 13.7 s). axe `document-title` serious on `html`. 585 passed, 21 skipped, 1 failed. See F-1 |
| #1131 DEF-216 | `43d8c661` | 49982679449 | success | |
| #1133 DEF-219 | `04764222` | 50024070922 | success | |
| #1137 DEF-220 | `41aa1e20` | 50034978715 | success | |
| #1138 F-G (test only) | `d684624c` | 50071906471 | **failure** | E2E shard 3, `estimate-tree.spec.ts` AQP-405 AC-4 (AQP-418) rule P2 timing guard [tablet], both attempts: "the second press came 691.3 ms / 518.8 ms after the click, outside rule P2's 500 ms window: a test timing fault, not a product result". 577 passed, 42 skipped, 1 failed. See F-1 |
| #1144 DEF-223, 225, 227 | `ec9fb15b` | 50206628783 | success | E2E 5 shards: 604 + 583 + 606 + 574 + 621 = **2,988 passed**, 21 + 43 + 19 + 52 + 5 = **140 skipped**, 0 failed, 0 flaky, 0 retries, no "Test timeout of". Unit 623 files / **13,542** tests (Stage 6) and 804 / **19,462** (Stage 11). Stage 11b: `/estimates/[code]` first-load JS **196,963 B** against 197,000 B (37 B of room, RISK-060) |

**Against N** (`N-eadb32e0-read.md`: E2E 2,931 passed, 98 skipped, 0 flaky; unit 13,382 and 19,302): +57 E2E passed, +42 skipped, +160 unit tests, **0 failed, 0 flaky**. The 42 extra skips are the new geometry cases, which `test.skip` on the mobile and tablet projects because they set their own widths in the desktop project (a by-design width gate, as H-12 reads the earlier 98; QA reads the 140 at N-prime).

The three geometry tests that DL-793 names (`estimate-tree.spec.ts` "a leaf keeps the space", `estimate-tree-names.spec.ts` TS-9, `estimate-review-tree-area.spec.ts` LT-5) **passed on attempt 1 at mobile, tablet and desktop on `ec9fb15b`**.

## 3. Findings

### F-1 (Sev-3, test defect; recurrence). Two of the seven `master` push runs of record were red, both on attempt 2 as well, and neither was re-run.
- **a. `66ac0d69` (#1130).** `tests/e2e/estimate-review-tree.spec.ts:330` (ED-37 "axe finds nothing serious with the delete dialog open", [desktop]; it was line 170 at `66ac0d69`) failed on both attempts with axe `document-title`, serious, on `html`. This is the second half of **DEF-161** (two intermittent axe findings: alertdialog contrast and document title). DEF-161 records that no occurrence had failed both attempts; this is the first that did. The next push (`43d8c661`) was green with no change to that case. **Product cause is not shown** (a missing page title in the window between a route change and the new `<title>`); a test or timing cause is also not shown. The file is `docs/07-qa/defects/DEF-161-two-intermittent-axe-findings-alertdialog-contrast-and-document-title.md`.
- **b. `d684624c` (#1138, test only).** `tests/e2e/estimate-tree.spec.ts:1123` the P2 timing guard failed on both attempts ("691.3 ms / 518.8 ms after the click, outside rule P2's 500 ms window"). The commit changed only tests and a fixture, so it **cannot be product-caused**; the message itself says "a test timing fault, not a product result (DEF-177)". It is the shard-slot shift pattern of DEF-027 (a loaded runner). DEF-177 (the Delete dialog after Enter) is a different case in its closure text; this is the same family (the press-to-press gap in a timing guard).
- **Why Sev-3.** A required check was red on `master` twice in seven pushes, and both are test faults that cost a re-run decision. DL-233 forbids re-running a red `master` push to turn it green; neither was re-run. Nothing in G8's must-pass terms is affected, because `ec9fb15b` is clean.
- **Action.** developer or QA files the two occurrences against DEF-161 and DEF-177 (or opens a test defect each) with the run numbers above; master decides whether the document-title half of DEF-161 is a product defect now that it has failed twice running on one case. **Condition for N-prime: its push run must be clean on attempt 1** (the same condition as N and `ec9fb15b`); a red N-prime push run comes back to master before any hand check counts.

### F-2 (Sev-3, environment). Windows package push runs failed twice in the seven merges.
- `ec9fb15b`: run 50206628879, step "Pester tests of the scripts": R3 (restore a copy one migration behind) failed 5 of 5 with `Not enough free disk space for another copy: 29.68 GB is free ... 20 % of the disk (29.98 GB) must stay free`; the "restores the newest copy" case failed with the same low-space stop.
- `41aa1e20`: run 50034978638, step "Update to a broken release, and see it rolled back (update.ps1)": the release backup stopped with `Not enough free disk space for another copy: 29.80 GB is free ... 20 % of the disk must stay free`.
- **Cause: the GitHub runner's disk has 29.7 to 29.8 GB free and the product's own rule keeps 20 percent of 29.98 GB free**, so the guard (working as designed) refuses. The delta has **no file under `deploy/`**. It is an environment issue, the R5 low-disk pattern already on file (`hosting-option 2026-11-23`, KG-12). It means the Windows package gives **no result of record on these two commits**.
- **Action.** Not a G8 gate (the package is not installed for the customer until it passes, KG-12 and DL-753). The Windows package of N-prime must be read **separately**, and a red run there is read for the same two sentences before anyone calls it a product fault.

### F-3 (Sev-4). #1130's visible changes are pinned by class text, not by rendered size.
`src/components/ui/dialog.tsx:30` (`max-w-(--dialog-w)`; 560 px), `src/components/features/cost-details/stage-panel.tsx:47` (`min-h-[52px]` on the stage summary), the formula text box `min-h-[120px]`, the list caps `max-h-(--list-max-h)` (240 px), the 36 px action buttons (`fine-wide:size-(--control-h-row)`), `customer-rates-table.tsx:75` (`min-w-[176px]`) and the removal of `max-w-120` on two queue and master wrappers. The scanner `tests/unit/spacing-scale-classes.test.ts` (178 lines) proves that **no class from the default scale is left** (the DEF-217 cause: the portal replaces the spacing scale, so `max-w-120` drew nothing), and `navigation.spec.ts` AQP-644 C-04 measures the Engineer's 403 card (at most 728 px; exactly 696 px and centred at desktop). **Nothing measures the dialog's 560 px, the other system pages, the stage summary, the textarea or the icon buttons in a browser.** All dialogs, which were full width before, are now 560 px: a visible change for every dialog, correct by the ruling, unmeasured. Covered by hand look lines L-H1-1, L-14 and L-15 of the N-prime sheet.

### F-4 (Sev-4, records). The "visible reason" wording of the AC and test titles no longer matches the build.
By DL-814 (2)(i) the disabled buttons' reasons are `sr-only` text referenced by `aria-describedby` (`src/components/features/estimate-review/review-actions.tsx:138-139`, `<p id={id} className="sr-only">`). `tests/unit/export-refusal.test.ts:99-106` asserts exactly that (the reason is in the DOM as `sr-only` text and the button is described by it) and `estimate-review-action-bar.spec.ts` TL-18 asserts size, clip and that it is not `display:none`, `visibility:hidden` or `aria-hidden`. **Sighted users see no sentence beside a disabled button**; the page's notice under the tiles carries the state. The Jira AC wording still says a reason is shown. **product-owner** aligns the AC (QA does not edit it).

### F-5 (Sev-4). The sticky bar's own top is no longer measured by the first-paint move specs.
`tests/e2e/estimate-review-first-paint-move.spec.ts:27-32` and `tests/e2e/partform-placeholder.spec.ts:33` (`documentTop`) read the bottom of the previous sibling for a `position: sticky` element, so the 8 px move limit now measures the content before the bar, **not the gap between that content and the bar**. This is correct (a sticky bar's top follows the window, so it cannot be compared across scroll positions) and ruling-backed (A2.6), but the gap above the bar is not asserted anywhere. The bar's own height (69 px, TL-15) and its position (TL-16, TL-17) are. No action beyond awareness.

### F-6 (Sev-4). Stale label on one test exception.
`tests/e2e/support/deep-tree.ts:267, 341, 370-371` names the status-icon exception "DEF-226" (it is DEF-228 since DL-829 (2)); PR #1146 removes the exception, so the label dies with it. Read at N-prime that the exception is gone and no other `iconException` or `costLinkException` call is added. `costLinkException` (DEF-224, Lead's tree, mouse, tree 248 to 320, at most 5 px, only the cost-link anchor) is correctly bounded by DL-828 and does not hide any other box.

### F-7 (Sev-4). The SCR-23 `dl` grid has been read by axe only, not by an assistive-technology reading.
`src/components/features/account/account-screen.tsx` now uses `md:grid md:grid-cols-[max-content_1fr]` with `md:contents` rows (DEF-220). `display: contents` on a `div` inside a `dl` has had accessibility-tree gaps in some browsers (the names and values can lose their association). CI's axe passes and `account.spec.ts` `expectProfileLabelColumn` asserts the geometry at the current width and 1024 px (labels share one column, at most 60 px, values 16 px after, below 768 stacked). **No screen-reader reading was made.** Hand look L-13 covers the look only.

### F-8 (Sev-4, records). Stale or missing records after the delta.
- `docs/07-qa/defects/DEF-224-*.md` still describes the Sev-4 "two-line wrap"; DL-828 redefines it as a 4 px cost-link overhang of the Lead's tree, 248 to under 320 px, cause not found. master's G8 recommendation writes the known-limit line (DL-828 (5)); **DEF-224 is not in decision 5 of `g8-readiness-decisions.md` yet**.
- There is **no `DEF-228-*.md` file**; DEF-228 exists in the decision log (DL-829 (2), DL-831) and is closed by #1146. QA writes the defect file when #1146 merges and the N-prime push run is read.
- UX-AC-15.6 still reads 240 to 400 px for the tree width; with a mouse it is 248 to 400 (DEF-227 (b), DL-822). product-owner and ux-expert own the wording. DEF-227's file already carries the issue.

### F-9 (Sev-4). The deep-row E2E stops short of narrow mouse widths on SCR-05 (a gap #1146 closes).
`estimate-tree-deep-rows.spec.ts` in #1144 does not assert SCR-05 with a mouse at 248 to 299 px; that is exactly what DEF-226 reported and #1146 covers (look U with a mouse, A5.26 and A5.27). The triangle case in #1146 asserts the DEF-229 column (28 px, "Invented" broken twice) **at 248 px only**; 252 and 255 px (columns about 32 and 35) and the 13- and 14-character level-5 number (item ii) are asserted by nothing. Recorded in DEF-229; the hand check reads 248, 256 and, if the width can be set, 252 and 255.

### Observations that are not findings
- `queue-folder-block.tsx` renders an empty `role="status"` live region per row (`src/components/features/queues/folder-block.tsx:72`); the unit tests and axe pass and the region is the "copied" message. It is not a defect.
- E2E for DEF-218 returns early at 768 to 1023 px (the Engineer's Folder column is hidden there) and asserts 0 blocks: by design.

## 4. Coverage and weakening check, PR by PR

| PR | What it claims | Asserting tests (new or changed) | Weakened or removed? |
|----|----------------|----------------------------------|----------------------|
| #1129 DEF-218 | AC-1 to AC-3: the path as text, "Open folder" for a network path only, "Copy path"; 44 px touch, 32 px mouse | Unit `tests/unit/tasks/queue-folder-block.test.ts` (226 lines, AC-1 to AC-3); E2E `task-queue.spec.ts` DEF-218 geometry: block shape, controls under the path at the same distance, 44 px touch and about 24 px control at mouse width, a long path wraps, a drive path draws no link, axe | No |
| #1130 DEF-217 | No default-scale spacing class survives; dialog, page and list widths from tokens | Unit `spacing-scale-classes.test.ts` (source-wide scan); tokens `--dialog-w`, `--page-narrow-w`, `--list-max-h`; E2E `navigation.spec.ts` AQP-644 C-04 (403 card) | No. Gaps: F-3. It also **created DEF-220** (`md:w-24` became `md:w-[96px]`), fixed by #1137 |
| #1131 DEF-216 | TL-1 to TL-14 and C-05 of the tree-look ruling: no stray dash, no empty gap, link only when current, row heights | Unit `review-tree-rows.test.ts` (+288 lines; TL-1 to TL-4, C-05); E2E `estimate-review-tree.spec.ts` TL-6 to TL-9, TL-10, TL-11, TL-13, TL-14 and the tree-area spec (LT-5) | The old "every row has the second line" assertions were **replaced** by the ruling's section 2 heights (TL-5). The tree-area tolerance for cleared and wrapped rows is **plus or minus 2 px**, which DL-816 (4) confirms stands. TL-10 and TL-11 skip on mobile and tablet by design |
| #1133 DEF-219 | Amendment 2, A2.2 to A2.7, TL-15 to TL-21: one sticky bar, buttons only, reasons as `sr-only`, calculated line under the tiles, Admin sentence in the tile | Unit `review-action-bar.test.ts` (160 lines), `estimate-review-screen.test.ts` TL-19, TL-20, `export-refusal.test.ts` (the reason is `sr-only` text); E2E `estimate-review-action-bar.spec.ts` (266 lines; TL-15 to TL-21, focus not under the bar, Tab order, pinned and unpinned heights); `review-download.spec.ts` phone rule changed to "buttons on the link's row fill the bar's inner width plus or minus 2" (**stronger** than before) | `documentTop` now reads the previous sibling for sticky elements (F-5); `estimate-review-architecture.test.ts` importer list gained `calculated-line.tsx` (an allowed new importer, not a weakening). The visible-reason wording is gone by DL-814 (F-4) |
| #1137 DEF-220 | The profile label column is the widest label, values 16 px after | Unit `account-profile-labels.test.ts`; E2E `account.spec.ts` `expectProfileLabelColumn` at the current width and 1024 px (at most 60 px; one x; stacked below 768) | No. F-7 |
| #1138 F-G (test only) | Fixture F-G: a ten-digit figure wraps (sub-line 1 is 44 px, 148 px wide) and a nine-digit one does not (24 px, 128 px), at 1366 and 1024 | `estimate-review-tree.spec.ts`, `estimate-tree-area` fixtures | One assertion removed: "from 1024 px with a mouse sub-line 1 does not wrap". DL-817 (1)(a) rules that it pinned a rule that Amendment 3 withdrew; the biconditional (wraps only when the count and figure do not fit) stays and is asserted at both fixtures. **Not a weakening** |
| #1144 DEF-223, 225, 227 | A5.8 to A5.24: looks A, M and U; the 248 px mouse minimum; the 300 px touch floor; the count-only level-4 row | Unit `deep-tree-rows-css.test.ts`, `tree-width-touch-floor.test.ts` (258 lines), `tree-resize-handle-touch.test.ts`, `tree-width.test.ts` and `tree-width-gestures.test.ts` (boundaries 247, 248, 249: a stored 247 is parsed as 248 shown, not rewritten; Home is the floor); E2E `estimate-tree-deep-rows.spec.ts` (looks A, M, U at 360, 320 touch, 1024, 1366, 768), `estimate-tree-width-touch.spec.ts` (E-1 to E-7, A5.13, C4, DEF-227 (a) at 248, 256, 280 and 290), `support/deep-tree.ts` | The boundary tests moved from 239, 240, 241 to 247, 248, 249 (DL-822; **stronger**: a stored 240 to 247 is shown as 248 and not rewritten). The print-only probes still assert page and body scroll equal to 0. Two **named, bounded exceptions** exist (DEF-224 per DL-825 (5), DL-827, DL-828; the icon exception, now removed in #1146), neither silent |

**Conclusion of the weakening check.** No `test.skip`, `test.fixme`, retry count, timeout, tolerance or assertion was loosened beyond what a ruling or decision names. The only widened tolerance is the tree-area plus or minus 2 px that A1.6 and DL-816 (4) state; the only removed assertion is the one DL-817 (1)(a) names.

## 5. Risk to earlier QA results

| Earlier result | Source | What the delta could change | Read |
|----------------|--------|-----------------------------|------|
| H-1 (DEF-152, E1 and E2; Sev-1 if it fails) | `final-review-g8.md` section 5; the device sheet | The leave dialog is now 560 px at most (DEF-217, was full width); the phone drawer's tree is look A; the iPad at 1024 px or wider gets the 300 px floor. **No code path of the leave guard changed** (no file under `src/lib/` other than `ui/tree-width*.ts`; the guard's files are untouched) | Re-read by hand: sheet L-H1-1 to L-H1-4. E1 and E2 pass terms unchanged |
| H-2 (DEF-131, ED-32; Sev-2) | `g8-regression-summary.md` Appendix A9 | The Lead's tree row and band geometry and the toolbar slot changed (DEF-216, DEF-223, DEF-227). The three geometry tests passed attempt 1 on `ec9fb15b` | Re-read by hand: Part A (the pass term) and Part B of the sheet. N-prime's push run must also pass them on attempt 1 |
| H-6 (dates, AQP-519) | final review | The task queue's folder column changed (DEF-218); no date code changed. The "Calculated dd/mm/yyyy ..." line moved (DEF-219) | Sheet adds the line to H-6 and the folder block look |
| H-7 (Excel, AQP-518, AQP-529, NFR-027) | Appendix A5 | **No export or server file changed.** The Download button is now in the bar | Sheet requires the preview to be deployed **from N-prime** so DL-794 (1)'s diff term is empty: `src/lib/ui/tree-width*.ts` is under `src/lib/`, so a deployment from an older commit would fail the sentence literally (UI-only files, but the term is literal) |
| ED-37 [desktop] axe flake (document-title half of DEF-161) | `final-review-g8.md` line 20 | Now failed both attempts once (F-1a) | master's call on DEF-161 |
| NFR-002 (no cost to the Engineer) | the NFR-002 suites | No server or payload file changed; the Stage 11b byte figure for `/estimates/[code]` is 196,963 B; the cost-confidentiality scan and the NFR-002 suites were green on `ec9fb15b` | None |
| Stage 11b JS budget | DL-548, DL-810 (5) | 196,963 B against 197,000 B: **37 B** of room (RISK-060). #1146 is CSS only (0 B of JS) | PR #1146's Stage 11b is green; N-prime's must be read |
| G8-C-CI "CI feedback time" | the Nightly | The Nightly runs on `eadb32e0` and `43d8c661` failed only that job (known) | None |

## 6. NFR, accessibility and security smoke (read from CI, not run)

- **Accessibility.** The SCR-05, SCR-06, SCR-23, SCR-26 and queue axe scans ran on `ec9fb15b` and passed (the shared specs that carry them are in the 2,988 passed). The only axe failure in the delta is F-1a. No screen-reader reading (F-7). Keyboard: TL-14 (focus not under the bar) and the Tab order in `estimate-review-action-bar.spec.ts` passed.
- **Security.** No change to authentication, authorisation, the server or any API route. The cost-confidentiality scan and the secret scan were green. The Engineer's tree gets no figure from the delta (the changes to the Lead's tree files are in `estimate-review/*`, which the Engineer does not load).
- **Performance.** Nothing server-side. First-load JS `/estimates/[code]` 196,963 B (the budget is 197,000 B). The new CSS rules are 0 B of JS.

## 7. Open defect position after the delta (QA's count, for master to confirm)

| Defect | State | Placement |
|--------|-------|-----------|
| DEF-216, 217, 218, 219, 220, 223, 225, 227 | fixed and CI green on `ec9fb15b`; hand looks pending on N-prime | closed on N-prime's push run and hand check |
| DEF-226, DEF-228 | PR #1146 open; not verified | close on #1146's merge plus N-prime's push run |
| DEF-224 | known limit (DL-828) | G8 recommendation |
| DEF-229 (new, AQP-656, #1147, Sev-3) | known limit (DL-833) | first update |
| DEF-221, DEF-222 | Sev-4, first update | |
| Sev-1 open | **0** (DEF-152's hand half is a G8 condition, not a code defect) | |
| Sev-2 open | **0 new**; the earlier accepted Sev-2 records are as in `g8-readiness-decisions.md` | |

## 8. Issues for other roles
- **master:** F-1 (DEF-161 and DEF-177 occurrences); DEF-224 into decision 5; F-2 reading rule for N-prime's Windows package; the term "touching none of `src/lib/`" and `src/lib/ui/tree-width*.ts` (the sheet avoids the question by deploying N-prime).
- **product-owner:** F-4 (the Download and Approve reason wording of the AC); UX-AC-15.6 (248 to 400 px with a mouse).
- **ux-expert:** the N-prime re-check should read 252 and 255 px for the flagged level-5 row (DEF-229 (i)), say whether a 13-character level-5 number is a case the design expects (DEF-229 (ii)), and regenerate the mock-up only at the next generator run (DL-814 (2)(iii)).
- **developer:** F-1 occurrences on the two cases; remove the "DEF-226" label with the exception in #1146; no `DEF-228` fixtures beyond #1146.

## 9. Limits of this read
Static: no browser, build or test was run by QA. Row heights and widths quoted are the rulings' model (good to about 5 percent) unless a CI assertion is named. The Windows package runs were read for their failing step and the two sentences that explain it, not rerun. PR #1146's results were read while two Stage jobs were still pending. Nothing here was written to Jira or GitHub except that the DEF-229 file mirrors AQP-656 and #1147, which already exist.
