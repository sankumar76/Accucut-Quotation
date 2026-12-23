# DL-312 list at the N-double-prime freeze

**Compiled by:** orchestrator, 2026-12-19, at the freeze of N-double-prime `9b230d3be87dae21fc12720f1d6b38171e57a89a`.
**Rule:** DL-312. Open Minor findings and Minor follow-ups at G8 are accepted as known tech debt. Each line has a GitHub issue labelled `tech-debt`, and the product-manager links this list from the release notes. Master checks every line holds an issue and opens any that is missing (DL-312 (3)).
**Not on this list:** Blocker, Critical and Major findings, and Sev-1 to Sev-4 defects (test plan §6). Waived Majors are listed apart, in section 2.

## 1. Minor lines added from the delta reads (DL-837 (3) and the N-double-prime delta, DL-898)

Source folder: `docs/06-reviews/final-g8/`.

| Line | Source record | What, in short | Issue |
|---|---|---|---|
| STD-D1-01 to STD-D1-09 | `delta-N-ec9fb15b/standards.md` | Repeated tree-floor expressions, a literal shadow colour, duplicated "Open folder" logic, the own-width `test.skip` copied, files over 400 lines, a value evaluated twice, a stale docblock, a silent fallback, four breakpoint spellings | #1163 |
| QLT-DN-01 to QLT-DN-04 | `delta-N-ec9fb15b/quality.md` | Action bar measured as pinned below 521 px of height; Home or Left at the 248 px floor rewrites a stored 240 to 247; folder copy logic in two places and one dead prop; three stale test comments | #1164 |
| PRF-D-01, PRF-NP-01, PRF-N2-01, PRF-N3-01, PRF-N4-01, PRF-N5-01 | `delta-N-ec9fb15b/performance.md`, `delta-ec9fb15b-nprime/performance.md`, `delta-cc89d87b-n2/performance.md`, `delta-9b230d3b-n3/performance.md`, `delta-2370748e-n4/performance.md`, `delta-eeec4222-n5/performance.md` | `/estimates/[code]` is 196,964 B gzip, 36 B under DL-613's 197,000 B, and +1 B on N-prime. CI does not enforce the line (watch) | #1165 |
| STD-D2-01 to STD-D2-05 | `delta-ec9fb15b-nprime/standards.md` | Bare 26 / 50 px pairs, long comments and two breakpoint forms, a `keyof` cast, more `test.skip` copies, two files over 400 lines | #1166 |
| QLT-DNP-01 to QLT-DNP-03 | `delta-ec9fb15b-nprime/quality.md`; status in `delta-cc89d87b-n2/quality.md` | A check that can never fail; comments with reasons A5.27 corrected (re-written at `globals.css:514` without the correction); heights by formula, not per cell | #1167 |
| STD-D3-01 to STD-D3-12 | `delta-cc89d87b-n2/standards.md` | One-letter `--lw-*` properties; bare numbers (STD-D1-01 and STD-D2-01 grown); 1,000-character comment lines; a bare 24 px height; geometry print helpers left in a spec; duplicated test helpers; page titles kept in two homes; `as` casts and bare numbers in tests | #1168 |
| QLT-N5-01, STD-D6-01 (with QLT-N4-01, STD-D5-01, QLT-N3-04 and STD-D4-07 (a) and (b)) | `delta-eeec4222-n5/quality.md`, `delta-eeec4222-n5/standards.md` | Stale "dash" comments that describe the removed design: `formula-preview.ts:69` (`PreviewResult.shown`), `node-costs.ts:34` and `:36`, `costs.ts:28`, `review-tree.tsx:26`, `review-tree-editor.tsx:46`, `product-totals.ts:47`. Comment only, 0 B; added at N-5 (DL-930 (4)) | #1183 |
| STD-D4-01 to STD-D4-06, STD-D4-07 (c) to (g), STD-D4-08 | `delta-9b230d3b-n3/standards.md` | `ReviewRowLine` complexity and a 309-character statement; names; an uncommented loose equality; the "figure or word" rule written inline many times; nested template literals; bare page tokens in PW-1; a test that pins a helper artefact; stale statements in test files (STD-D4-07 (c) to (g), DL-933). Added at the N-5 freeze (DL-932 (4)) | #1184 |
| STD-D5-02 to STD-D5-05 | `delta-2370748e-n4/standards.md` | More forms of the "figure or word" rule; dash-to-`null` cells with no why-comment; `cost-working.test.ts` over 400 lines with long inline snapshots; a duplicated helper. Added at the N-5 freeze (DL-932 (4)) | #1185 |
| STD-D6-02 to STD-D6-07 | `delta-eeec4222-n5/standards.md` | Bare breakpoint and width numbers in the phone spec; duplicated card readers; two `as` casts; a new 427-line spec; a stale golden-string docblock; the phone CSS block's comment. Added at the N-5 freeze (DL-932 (4)) | #1186 |
| QLT-N3-02, QLT-N3-03 | `delta-9b230d3b-n3/quality.md` | A step-5 term at 1920 not asserted; two figure-cell browser terms (tabular-nums, right edge) read only on the dash and lost with it. Added at the N-5 freeze (DL-932 (4)) | #1187 |
| QLT-N2-01 to QLT-N2-03 | `delta-cc89d87b-n2/quality.md` | `scrollCostLinksClear` checks fewer links than DL-880 (e) asks; `expectTabOrder` misses the case where nothing follows Recalculate; the spec forces only a 500, not the refused path | #1169 |
| FLK-1178-01 | CI 50664420112, job 156334224248 (PR #1178) | Pre-existing flake (coordinator, 2026-12-20): `estimate-review-action-bar.spec.ts:163` (desktop) measured the bar 2 px from main's bottom padding against ≤1, then passed on retry. If it fails on attempt 1 at the N-triple-prime push, it goes to the coordinator. Recurred on attempt 1 at the N-5 push, CI 50742183282, job 156579730871 (2 px against ≤1, passed on retry). The coordinator ruled it the known pre-existing flake (2026-12-21); it goes on the final-review list for a fix after G8 | #1179 |
| FLK-1180-01 | CI 50707437830, job 156470065582 (PR #1180) | Two non-product faults in one shard, neither in code the PR touches. (1) DEF-230 recurrence: `estimate-tree.spec.ts:1074` [tablet], rule P2 timing, 513.1 / 504.5 ms against 500 ms, failed both attempts. (2) A retry-only pass at `estimate-review-tree.spec.ts:360` [tablet] (ED-37): axe `document-title` on `html`, in the DEF-161 title area. If either recurs in #1180's run of record, master rules C8 with these named exceptions (coordinator, 2026-12-20) | #1149 |
| FLK-1180-02 | CI 50716073517, job 156497429679 (PR #1180 run of record, c261f60f) | Retry-only pass at `estimate-review-tree.spec.ts:375` [tablet] (ED-37, delete dialog open): axe `document-title` on `html`, the DEF-161 title area, under a different test title from FLK-1180-01's `:360`. Master rules whether it counts as the named exception (DL-924) | #891, #1171 |
| FLK-1180-03 | CI 50716073517, job 156497429844 (PR #1180 run of record, c261f60f) | Retry-only pass at `approve.spec.ts:392` [desktop] (AC-8): `#review-approved-notice` not visible 15 s after Escape at `:431`. Approval area (§9 (2) critical); a DEF-192 sighting (the watch names the AC-8 case by title), not the DEF-203 budget class. Master added it as a named exception by ruling (DL-924); no rerun | #1011 |

**Closed or dropped from the 18 Dec additions:**
- **PRF-D-02 and PRF-NP-02:** met at N-double-prime. Nightly 50437727636 read PRF-D-02 MET (DL-900).
- **STD-D2-07 / STD-D1-11:** closed by DL-894.
- **STD-D2-03:** partly fixed; the cast that remains is carried as STD-D3-11 (#1168).

## 2. Waived Majors (listed apart from the Minors)

| Line | Waiver | What | Issue |
|---|---|---|---|
| STD-F-03 | DL-298 (6) | The 40-line function rule is unenforced; it has grown in test code (STD-D3 status table) | #577 |
| **PRF-N2-08** | **Delivery lead, 2026-12-19 (DL-906 option (a))** | The tree-width drag is slow on estimates of about 100 rows or more. Release-notes text: "Dragging the parts tree's width handle is slow on large estimates; use the width presets or arrow keys." The code fix, SCR-05's measurement and the 10 and 30-row readings go to the first update | #1170 |

## 3. Earlier lines, carried unchanged

These lines were raised before the delta reads, and their issues exist:
- QLT-G8-02 (#1093), QLT-G8-03 (#1094) and QLT-G8-04 (#1095);
- PRF-G8-05 (#1099; a Minor and known limit, DL-719 (6)), with PRF-N5-06 as its watch at N-5 (KG-10 restated: 500 rows, Prepared 514 / Draft 267 / Approved 409 ms; DL-930 A, DL-932);
- PRF-F-03 (#574, a Minor with a watch);
- the AQP-405 lines, for example QLT-05 (#696);
- STD-C-01 (#691) and PRF-C-03 (#695).

The final-review and CR-01 lines are in these records:
- `final-g8/consolidated.md` (QLT-G-02, PRF-G-02, PRF-G-03, STD-G-01 to STD-G-05);
- `final-cr01/consolidated.md`.

**Master's DL-312 (3) check (DL-909, 2026-12-19): every line now has an issue.**

Master opened six issues:

| Issue | Lines |
|---|---|
| #1172 | STD-G-01 to STD-G-04 and STD-G8-01 to STD-G8-03 |
| #1173 | QLT-G-02 (QLT-G8-05) |
| #1174 | PRF-G-02, PRF-G-03 and PRF-G8-03 |
| #1175 | STD-F-04 to STD-F-13 |
| #1176 | PRF-F-07 to PRF-F-12 |
| #1177 | AQP-403 QLT-01 |

These lines already held an issue:
- #1033 (PRF-G8-02);
- #694;
- #684, #685, #688 and #689;
- #645.

These lines are fixed or closed, so they are not carried:
- STD-G-05;
- STD-C-02, STD-C-03 and STD-C-04;
- QLT-C-01 to QLT-C-03 (#669);
- QLT-F-04, QLT-F-05 and QLT-F-08;
- AQP-403 QLT-04 (#627).

The F-series lines were not re-read line by line at the head. Each issue asks the fixer to confirm its line first.

## 4. Not on this list (defects, test plan §6)

The Sev-3 and Sev-4 known limits are in `docs/00-governance/g8-readiness-decisions.md` decision 5. They include:
- DEF-235 and DEF-236 (DL-890);
- the DEF-161 title announcement accepted on 2026-12-19 (DL-905 option A), which QA files.
