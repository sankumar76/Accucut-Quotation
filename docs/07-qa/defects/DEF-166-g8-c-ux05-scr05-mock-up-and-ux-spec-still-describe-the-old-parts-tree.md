# DEF-166: G8-C-UX05 is not delivered: `ux-spec.md` (0.38) and the SCR-05 mock-up still describe the parts tree the delivery lead's DEF-081 decisions replaced (a hover toolbar, a 288 px tree, the old legend words, no "Tree width" button)

| Field | Value |
|-------|-------|
| Story / AC | G8 condition **G8-C-UX05** (DL-377 (3), DL-378 (7), DL-402); DEF-081 (AQP-424) items 8, 10, 11, 14 and 15; the ux-expert's change list in `docs/03-ux/rulings/parts-tree-vs-scr05-2026-11-24.md`, section "Changes the CR-01 session needs to make". Also the SCR-02 list of DL-402 (`docs/03-ux/rulings/forgot-password-email-off-2026-11-24.md`, exact copy) |
| Severity | **Sev-3 Moderate** (QA's grade). A spec and mock-up that disagree with the build, with no product, data, cost (NFR-002) or security effect. The ux-spec's own rule is "where the two differ, this file wins and the screen is a defect", so the next person to rebuild or test from the spec would be led wrong (for example to a floating toolbar that DEF-075 and DEF-076 removed). It is a **G8 condition**, so it must be met or formally moved before the recommendation (master reads the merged docs at G8, DL-402). Not Sev-4: a named G8 condition. Not Sev-2: nothing the customer runs is wrong |
| Priority | **P3**. Release: hardening window, due **by the freeze (Thu 3 Dec)**; at the latest before master's G8 recommendation |
| Type | **Requirement** (documentation: spec and mock-up behind the build). Not a product defect |
| Status | **New** (filed 2026-12-03, qa-engineer, during the final regression; QA read the committed files with `grep` only, no browser, no build) |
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
By the freeze, the committed SCR-05 mock-up and `ux-spec.md` carry the ux-expert's change list for items 8, 10, 11, 14 and 15 (toolbar in line under the open and focused row, never on hover, 36 px with a mouse and 44 px on touch or below 1024 px; the tree card head "Parts tree" with the row count; 320 px default, resizable 240 to 400; the legends "Row kinds" and "Row status" with the words "All inputs entered", "Some inputs entered", "No inputs yet", "Missing inputs"; the "Tree width" button and the separator described as a `div role="separator"`), and the SCR-02 mock-up and ux-spec carry the e-mail-off page and its exact copy ("Reset links are not sent by e-mail yet.").

## Actual Result
None of the strings above is present in `ux-spec.md` 0.38, in `SCR-05.html` or `SCR-02.html`, or in the generator files, in records-u, on `master`, or in the UX session's working copy:
- `ux-spec.md` line 201 still says the toolbar "floats over the end of the row" on hover; line 705 still says "288 px"; `SCR-05.html` still has the legend words "Complete / In progress / Not started / Missing data" (3 hits) and `generator/s2.cjs`, `lib.cjs` one each.
- 0 hits for "All inputs entered", "Row kinds", "Tree width", "320 px by default", "never appears on hover", "revised 24 Nov" and "Reset links are not sent".
- `Resize parts tree` is present only in its old form (4 mock-up files).

## Evidence
Searches run by QA on 2026-12-03 in the three places above (counts as listed). The main checkout has 54 modified, uncommitted files under `docs/03-ux/` from the CR-01 session; none of them contains the strings. No test was run and no browser was opened.

## Suspected Area
The CR-01 UX session (ux-expert, option A of DL-402) has not yet applied the two change lists, or has not yet committed them. Owner: ux-expert. QA does not edit `docs/03-ux/**`.

## Fix & Verification  _(ux-expert / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed (the change lists applied and committed in a docs PR) | ux-expert | | |
| Verified (QA repeats the searches above on the merged docs; the orchestrator checks the committed result against both lists, DL-402; master reads the merged docs at G8) | qa-engineer | | |
