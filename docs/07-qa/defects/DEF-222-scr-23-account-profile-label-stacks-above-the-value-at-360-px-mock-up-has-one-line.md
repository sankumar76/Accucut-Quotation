# DEF-222: SCR-23 Account profile label stacks above the value at 360 px; the mock-up has label and value on one line (Product, conformance; Sev-4, older than #1130)

| Field | Value |
|-------|-------|
| Story / AC | None: a conformance difference (DL-411, DL-414). Screen SCR-23 Account (STORY-01.05). **No AC fails**, so the grade is Sev-4 (DL-414 (1)). Not introduced by #1130: see "Evidence". |
| Severity | **Sev-4 Minor**, graded by master in DL-816 (1); QA told to file it as its own DEF in DL-817 (5). |
| Priority | **P3 (Jira Low).** Placement by DL-816 (1) and DL-817 (5): **FIRST UPDATE**, on the sign-off acceptance list (G8 draft decision 5). Not fixed at the freeze. |
| Type | Product (conformance). Not a test defect and not an environment issue. |
| Status | **New** (2026-12-17) |
| Found by / date | ux-expert, early conformance pre-check (`docs/03-ux/conformance-precheck-43d8c661-2026-12-17.md`, row N-NEW-1, the 360 px part), 2026-12-17; graded by master (DL-816 (1)); filed by qa-engineer, 2026-12-17. QA ran no browser, build or test: the figures are the ux-expert's measurements, and the cause was read from the code with `git show` and `git diff`. |
| Build / commit | master `43d8c6612f2f1e6d59deaa5e3e361b1620370d74` (production build, measured by the ux-expert). Baseline N = `eadb32e0`. |
| Environment | Local production build (`next build`, `next start`), worker off, e-mail off; invented data only. Roles: Lead, Admin, Engineer (all three identical). |
| Jira / GitHub | [AQP-649](https://sankumar76.atlassian.net/browse/AQP-649) / [#1136](https://github.com/sankumar76/Accucut-Quotation/issues/1136) (labels bug, sev-4, ai-delivery, conformance, final-review; Jira also aiid-DEF-222, agent-qa-engineer). Linked to AQP-644 (DEF-217) by "relates to": this Jira site has no "is caused by" link type, and the stacking is not caused by #1130 anyway. Searched first: JQL on `aiid-DEF-222` (none); the defects folder (highest file was DEF-221) and the branches (no DEF-222); GitHub issue search (none). |

## Steps to Reproduce
Invented data only.
1. Build master `43d8c661` (production build) and start it.
2. Sign in as any role (Engineer, Lead or Admin; invented e-mail at `example.test`).
3. Set the window to 360 x 800 and open **Account** (`/account`, SCR-23).
4. Look at the profile card (name, e-mail, role) and measure each label's and value's y position.
5. Compare with `docs/03-ux/screens/SCR-23.html` at the same window size.

## Expected Result
The mock-up at 360 px: the label and the value on one line (both y 247 for the first row), card height 745 px.

## Actual Result
The pre-check's own measurements at 360 px (ux-expert, N-NEW-1):

| | Build at `43d8c661` | Mock-up |
|---|---|---|
| Label and value | label above value: label y 256, value y 276 | on one line, both y 247 |
| Row height | 42 px | not recorded |
| Card height | 837 px | 745 px |

Nothing is clipped, the rows read, and no AC fails. The label sits on its own line above the value, which makes each row about 20 px taller than a one-line row and the card taller than the mock-up's.

## Evidence
Cause, read from the code (nothing run):

- `src/components/features/account/account-screen.tsx`, the `Detail` row at `43d8c661`: `<div className="flex min-w-0 flex-col gap-s-1 md:flex-row md:gap-s-4">`. Below `md` (768 px) the row is a column, so the `dt` label stacks above the `dd` value.
- `git diff eadb32e0 43d8c661 -- src/components/features/account/account-screen.tsx` changes one class only: the `dt`'s `md:w-24` to `md:w-[96px]` (DEF-220). Nothing below `md` changed.
- So **the stacking predates #1130** (DL-816 (1): "the code below `md` (`flex flex-col gap-s-1`) is unchanged since N"). The N run listed "SCR-23 profile and password cards" as matching (`docs/03-ux/conformance-run-N-2026-12-16.md` line 82) and missed it. The pre-check could not rebuild N, so it did not measure N at 360 px; the diff is the evidence that the code path is the same.

## Placement and related items
- **Sev-4, FIRST UPDATE** (DL-816 (1), DL-817 (5)). It is **on the sign-off acceptance list** (G8 draft decision 5): the delivery lead accepts it at sign-off or asks for it earlier.
- **Same element as DEF-220.** The DEF-220 PR (AQP-647, #1134) edits the `dt` of the same `Detail` row (line 33). That PR must leave below `md` unchanged (DL-816 (1)), so it does not fix this defect; at N-prime the ux-expert checks only that 360 px is as at N. If the first update takes this defect, change both together, because the mock-up's one-line row at 360 px and its 52 px offset from 768 px are one design for the same row.
- Not part of DEF-220 (DL-816 (1)); not a regression of the fix set, so the placement rule that fixes regressions before N-prime does not apply.
- RISK-060: the screen is outside `/estimates/[code]`, so no first-load bytes there.

## Suspected Area
`src/components/features/account/account-screen.tsx`, the `Detail` row classes `flex-col gap-s-1` below `md`.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added (below `md` the label and value share a line, as the mock-up) | developer | | |
| Verified (SCR-23 at 360 px, three roles, within 2 px of the mock-up; 768 and 1366 px as after DEF-220) | qa-engineer with ux-expert | | |
