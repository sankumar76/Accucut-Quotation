# DEF-166: G8-C-UX05 is not delivered: `ux-spec.md` (0.38) and the SCR-05 mock-up still describe the parts tree the delivery lead's DEF-081 decisions replaced (a floating toolbar, a 288 px tree, the old legend words, no "Tree width" button)

| Field | Value |
|-------|-------|
| Story / AC | G8 condition **G8-C-UX05** (DL-377 (3), DL-378 (7), DL-402); DEF-081 (AQP-424) items 8, 10, 11, 14 and 15; the ux-expert's change list in `docs/03-ux/rulings/parts-tree-vs-scr05-2026-11-24.md`, section "Changes the CR-01 session needs to make". Also the SCR-02 list of DL-402 (`docs/03-ux/rulings/forgot-password-email-off-2026-11-24.md`, exact copy) |
| Severity | **Sev-3 Moderate** (QA's grade). A spec and mock-up that disagree with the build, with no product, data, cost (NFR-002) or security effect. The ux-spec's own rule is "where the two differ, this file wins and the screen is a defect", so the next person to rebuild or test from the spec would be led wrong (for example to a floating toolbar that DEF-075 and DEF-076 removed). It is a **G8 condition**, so it must be met or formally moved before the recommendation (master reads the merged docs at G8, DL-402). Not Sev-4: a named G8 condition. Not Sev-2: nothing the customer runs is wrong |
| Priority | **P3**. Release: hardening window, due **by the freeze (Thu 3 Dec)**; at the latest before master's G8 recommendation |
| Type | **Requirement** (documentation: spec and mock-up behind the build). Not a product defect |
| Status | **VERIFIED and CLOSED, 2026-12-04 (qa-engineer): the searches repeated on the merged `origin/master` `dc385045` (docs PR #919, ux-spec 0.39) all hold with the same counts as on the PR branch; G8-C-UX05 is MET on the merged docs (master reads them at G8, DL-402). The SCR-02 heading point is also settled: the merged mock-up says "Forgot your password?" in both states, as the build does (`FORGOT_TITLE`).** Jira AQP-532 Done; GitHub #914 closed by the merge. Earlier: **New** (filed 2026-12-03, qa-engineer, during the final regression; QA read the committed files with `grep` only, no browser, no build). **2026-12-03, later:** Expected Result corrected (the toolbar does show on hover, DL-409 (C)); the fix is on the PR branch `docs/AQP-532-scr05-mockup` at `a55c81a9` and passes every search; **Fixed, awaiting the docs PR merge and QA's repeat on the merged docs.** One open point for the delivery lead (the SCR-02 heading) is in its own section below |
| Jira / GitHub | [AQP-532](https://sankumar76.atlassian.net/browse/AQP-532) / [#914](https://github.com/sankumar76/Accucut-Quotation/issues/914). Labels: Jira `ai-delivery`, `aiid-DEF-166`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-3`, `final-review`, `documentation`; GitHub `bug`, `sev-3`, `ai-delivery`. Relates to AQP-1 and AQP-424 |
| Found by / date | qa-engineer, 2026-12-03 |
| Build / commit | `master` `e2483eb6`; records-u `docs/AQP-1-records-u` at `d72111d0` (ux-spec 0.38); the CR-01 UX session's uncommitted working copy in the main checkout (read-only `grep`, not changed) |
| Environment | Repository files only (`docs/03-ux/**`) |

## Steps to Reproduce
1. In records-u (or `master`), run `grep -c "All inputs entered" docs/03-ux/ux-spec.md docs/03-ux/screens/SCR-05.html`; likewise for "Row kinds", "Tree width", "320 px by default" and "revised 24 Nov".
2. Run `grep -n "floats over the end of the row" docs/03-ux/ux-spec.md` (line 201) and `grep -n "tree\*\* (288 px" docs/03-ux/ux-spec.md` (line 705).
3. Run `grep -c "Missing data" docs/03-ux/screens/SCR-05.html docs/03-ux/generator/s2.cjs docs/03-ux/generator/lib.cjs`.
4. Run `grep -c "Reset links are not sent" docs/03-ux/ux-spec.md docs/03-ux/screens/SCR-02.html docs/03-ux/generator/s1.cjs`.
5. Repeat the same searches in the main checkout (the CR-01 UX session's uncommitted working copy).

## Expected Result
By the freeze, the committed SCR-05 mock-up and `ux-spec.md` carry the ux-expert's change list for items 8, 10, 11, 14 and 15 (toolbar in line under the row, never floating over a neighbouring row and never shifting rows: with a mouse it shows on the hovered row, on the keyboard-focused row and while one of its menus is open; with a finger, only on the open row; 36 px with a mouse and 44 px on touch or below 1024 px; the tree card head "Parts tree" with the row count; 320 px default, resizable 240 to 400; the legends "Row kinds" and "Row status" with the words "All inputs entered", "Some inputs entered", "No inputs yet", "Missing inputs"; the "Tree width" button and the separator described as a `div role="separator"`), and the SCR-02 mock-up and ux-spec carry the e-mail-off page and its exact copy ("Reset links are not sent by e-mail yet.").

**Correction, 2026-12-03 (qa-engineer, on the ux-expert's word and DL-409 (C)).** The first version of this Expected Result said "never on hover", taken from the ux-expert's ruling of 24 Nov. That is superseded. The delivery lead refined it on 26 Nov (DL-409 (C), refining DL-377 (2) item 8): the toolbar stays **under** the row and is shown for the **hovered**, keyboard-focused or open-menu row (with touch, the selected or open row), **never by default** under the last added or opened row. The build does this. So "never appears on hover" is no longer a string the docs must carry: it is dropped from the Actual Result and from the grep list. The conformance rule is now that the docs must not say the toolbar floats over a row, and must not say it is never shown on hover.

## Actual Result
None of the strings above is present in `ux-spec.md` 0.38, in `SCR-05.html` or `SCR-02.html`, or in the generator files, in records-u, on `master`, or in the UX session's working copy:
- `ux-spec.md` line 201 still says the toolbar "floats over the end of the row" on hover; line 705 still says "288 px"; `SCR-05.html` still has the legend words "Complete / In progress / Not started / Missing data" (3 hits) and `generator/s2.cjs`, `lib.cjs` one each.
- 0 hits for "All inputs entered", "Row kinds", "Tree width", "320 px by default", "revised 24 Nov" and "Reset links are not sent".
- `Resize parts tree` is present only in its old form (4 mock-up files).

## Evidence
Searches run by QA on 2026-12-03 in the three places above (counts as listed). The main checkout has 54 modified, uncommitted files under `docs/03-ux/` from the CR-01 session; none of them contains the strings. No test was run and no browser was opened.

## Re-check on the PR branch (2026-12-03, qa-engineer; `grep` only, read only)
Branch `docs/AQP-532-scr05-mockup`, worktree `.claude/worktrees/docs-ux05`, head `a55c81a9` ("G8-C-UX05, SCR-05 and SCR-02 mock-ups and ux-spec 0.39 describe the built parts tree (DEF-166) [AQP-532]"), clean working tree. Not merged. The same searches as the Steps above, counts per file:

| Search | Result on `a55c81a9` | Expected |
|---|---|---|
| "All inputs entered" in `ux-spec.md`, `SCR-05.html` | 4, 2 | present: **met** |
| "Row kinds" | 4, 2 | present: **met** |
| "Tree width" | 8, 2 | present: **met** |
| "320 px by default" | 4, 1 | present: **met** |
| "revised 24 Nov" | 2, 1 | present: **met** |
| "floats over the end of the row" in `ux-spec.md` | 0 | absent: **met** |
| `tree** (288 px` in `ux-spec.md` | 0 | absent: **met** (the one remaining "288 px" is the 0.39 change-log row, "no longer 288 px") |
| "Missing data" in `SCR-05.html`, `s2.cjs`, `lib.cjs` | 0, 0, 0 | absent: **met** |
| "Missing inputs" in `SCR-05.html`, `s2.cjs`, `lib.cjs`, `ux-spec.md` | 2, 1, 1, 4 | present: **met** |
| "Reset links are not sent" in `ux-spec.md`, `SCR-02.html`, `s1.cjs` | 1, 1, 1 | present: **met** |
| `<div ... role="separator">` in `SCR-05.html`, `SCR-06.html`, `SCR-07.html` | 1, 1, 2 | a `div`: **met** |
| "Resize parts tree" | now on the `div role="separator"` (SCR-05.html line 72) | new form: **met** |
| "Parts tree" in `SCR-05.html`, `ux-spec.md` | 6, 13 | present: **met** |
| Toolbar wording, `ux-spec.md` line 201 (row 3) | "It never floats over a row ... **When it shows:** with a mouse, on the row under the pointer and on the row that has keyboard focus, and while one of its menus or its delete confirmation is open; with a finger, on the open row only. It is never there by default" | hover shows it; never by default: **met** |
| "never appears on hover", "never shown on hover" in the docs as a rule | 0 as a rule; the only hit is the 0.39 change-log row saying the DEF-166 text is departed from | absent: **met** |

QA has not opened a browser or rendered the pages; this is the same method as the first reading. The ux-expert's own note in the 0.39 row says the same departure from the old DEF-166 wording.

**Check still owed on the merged docs (QA, after the docs PR merges):** repeat the table above on `master`. Note for the merge: 0.39 was numbered ahead of 0.37 and 0.38, which are on the records branch, and "the numbers are set again when the files meet" (ux-spec change log, row 0.39). If that renumbering changes any string above, the table is repeated on the result.

## Re-check on the merged `master` (2026-12-04, qa-engineer; `git show origin/master:<path> | grep -c`, read only; `origin/master` = `dc385045`, #919's squash, after `53469005`; nothing run, no browser)
Counts, `ux-spec.md` / `SCR-05.html` unless named: "All inputs entered" 4 / 2; "Row kinds" 4 / 2; "Tree width" 8 / 2; "320 px by default" 4 / 1; "revised 24 Nov" 2 / 1 (all present: **met**). "floats over the end of the row" 0 and `tree** (288 px` 0 in `ux-spec.md` (absent: **met**; the one "288 px" left is the 0.39 change-log row, line 1815); "floats over" 0 in `SCR-05.html`, `SCR-06.html`, `s2.cjs`, `lib.cjs`. "Missing data" 0 in `SCR-05.html`, `s2.cjs`, `lib.cjs` (**met**); "Missing inputs" 2, 1, 1 and 4 in `ux-spec.md` (**met**). "Reset links are not sent" 1 in `ux-spec.md`, 1 in `SCR-02.html`, 1 in `s1.cjs` (**met**). `role="separator"`: 1 in `SCR-05.html`, 1 in `SCR-06.html`, 2 in `SCR-07.html`, every one on a `<div class="tree-handle" tabindex="0" ...>` with `aria-label="Resize parts tree"` (**met**). "Parts tree" 6 / 13 (**met**). `ux-spec.md` line 201 reads "It never floats over a row" and "When it shows: with a mouse, on the row under the pointer and on the row that has keyboard focus, and while one of its menus or its delete confirmation is open; with a finger, on the open row only. It is never there by default" (**met**, DL-409 (C)). "never appears on hover" and its variants: 0 as a rule (the one hit is the 0.39 change-log row saying the old DEF-166 wording was departed from). **Numbering:** `master`'s ux-spec is 0.39 (0.35, 0.36, 0.39 in the change log; 0.37 and 0.38 arrive with the records-branch merge); if the renumbering when the files meet changes any string above, the table is repeated on the result. **SCR-02 heading (the open point below):** the merged `SCR-02.html` has "Forgot your password?" in the request state (line 29), the e-mail-off state (line 30) and the page title; 0 hits for "Reset your password"; `src/lib/auth/password-reset.ts:44` `FORGOT_TITLE = 'Forgot your password?'`. The mock-up now matches the build, so the point is closed in the build's favour.

## Open point for the delivery lead (not decided here; SETTLED 2026-12-04, see above)
On **SCR-02**, the mock-up's request-page heading (the e-mail-on state) says **"Reset your password"** (`SCR-02.html` line 29; the page title says "Reset password"), but the build says **"Forgot your password?"** (`src/lib/auth/password-reset.ts` line 44, `FORGOT_TITLE`, used by `forgot-password/page.tsx`). In the mock-up's e-mail-off state the heading already reads "Forgot your password?" and so matches the build. The ux-expert's ruling of 24 Nov (`forgot-password-email-off-2026-11-24.md`) left this to a decision. QA does not decide it: either the build's heading changes to the mock-up's, or the mock-up and spec change to the build's. Until the delivery lead rules, it is a named difference, not part of this defect's closure.

## Suspected Area
The CR-01 UX session (ux-expert, option A of DL-402) has not yet applied the two change lists, or has not yet committed them. Owner: ux-expert. QA does not edit `docs/03-ux/**`.

## Fix & Verification  _(ux-expert / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed (the change lists applied and committed in a docs PR) | ux-expert | 2026-12-03 | Commit `a55c81a9` on `docs/AQP-532-scr05-mockup` (ux-spec 0.39); PR not merged when QA re-checked (see "Re-check on the PR branch") |
| Verified (QA repeats the searches above on the merged docs; the orchestrator checks the committed result against both lists, DL-402; master reads the merged docs at G8) | qa-engineer | 2026-12-04 | `origin/master` `dc385045` (docs PR #919, squash; ux-spec 0.39): every row of the re-check table repeated with `git show origin/master:<file> \| grep -c` and **held with the same counts**; see "Re-check on the merged `master`" |
