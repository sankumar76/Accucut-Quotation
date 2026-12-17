# DEF-220: SCR-23 Account profile label column is 96 px wide against the mock-up's 36 px; the value starts 112 px after the label against 52 px (Product, conformance; Sev-4, a regression made by #1130)

| Field | Value |
|-------|-------|
| Story / AC | None: a conformance difference (DL-411, DL-414). Screen SCR-23 Account (STORY-01.05). Introduced by the fix for DEF-217 (AQP-644, PR #1130). **No AC fails**, so the grade is Sev-4 (DL-414 (1)). |
| Severity | **Sev-4 Minor**, graded by master in DL-816 (1). |
| Priority | **P3 (Jira Low).** Placement by DL-816 (1): **FIX BEFORE G8, merged before the orchestrator names N-prime.** Reason: it is a regression made by the G8 fix set (an element that matched the design at N and differs at N-prime), which the placement rule fixes whatever its grade. |
| Type | Product (conformance). Not a test defect and not an environment issue. |
| Status | **New** (2026-12-17) |
| Found by / date | ux-expert, early conformance pre-check (`docs/03-ux/conformance-precheck-43d8c661-2026-12-17.md`, row N-NEW-1), 2026-12-17; graded by master (DL-816 (1)); filed by qa-engineer, 2026-12-17. QA ran nothing: the figures are the ux-expert's measurements, and the cause was read from the code at `43d8c661` with `git show`. |
| Build / commit | master `43d8c6612f2f1e6d59deaa5e3e361b1620370d74` (production build, measured by the ux-expert). Baseline N = `eadb32e0`. |
| Environment | Local production build (`next build`, `next start`), worker off, e-mail off; invented data only. Roles: Lead, Admin, Engineer (all three identical). |
| Jira / GitHub | [AQP-647](https://sankumar76.atlassian.net/browse/AQP-647) / [#1134](https://github.com/sankumar76/Accucut-Quotation/issues/1134) (labels bug, sev-4, ai-delivery, conformance, final-review; Jira also aiid-DEF-220, agent-qa-engineer). Linked to AQP-644 (DEF-217) by "relates to": this Jira site has no "is caused by" link type, so the cause is stated in the link comment and here. Searched first: JQL on `aiid-DEF-220` (none); the defects folder (highest file was DEF-216); GitHub issue search (none). |

## Steps to Reproduce
Invented data only.
1. Build master `43d8c661` (production build) and start it.
2. Sign in as any role (Engineer, Lead or Admin; invented e-mail at `example.test`).
3. Open **Account** (`/account`, SCR-23) and look at the profile card (name, e-mail, role).
4. Measure the `dt` (label) width and the distance from the label's left edge to the value's left edge at 768 px and at 1366 px.
5. Compare with `docs/03-ux/screens/SCR-23.html` at the same window size.

## Expected Result
The mock-up: label column about **36.2 px** wide (the label at its own width), the value starting **52 px** after the label's left edge, from 768 px. At 1366 px the value starts 52 px after the label: the label at its own width plus the existing `md:gap-s-4`. At N (`eadb32e0`) the build matched this (the N run lists "SCR-23 profile and password cards" as matching, `docs/03-ux/conformance-run-N-2026-12-16.md` line 82).

## Actual Result
| | Build at `43d8c661` | Mock-up |
|---|---|---|
| Label column (`dt`), from 768 px | **96 px** | 36.2 px |
| Value starts after the label | **112 px** | 52 px |
| Label x / value x at 1366 px | 305 / 417 | label x 484 (narrower card) |
| Row height | 22 px | not recorded |
| Card width at 1366 px | 1004 px | narrower (card heights 839 against 815 at 1366) |

Nothing is clipped, the rows read, and no AC fails. The label and value are simply far apart.

At **360 px** the label stacks above the value in the build (label y 256, value y 276) against both on one line in the mock-up (both y 247). That is **not** part of this defect: the code below `md` is unchanged since N, so it is older than #1130 (DL-816 (1): Sev-4, FIRST UPDATE, mapped by QA to its own DEF number, see "For master").

## Evidence
Cause, read with `git show` at `43d8c661` (nothing run):

- `src/components/features/account/account-screen.tsx:33` (the `Detail` row: `<dt className="text-label text-ink-2 md:w-[96px] md:shrink-0">`).
- At N the same line carried `md:w-24`. `md:w-24` drew nothing under the replaced spacing scale (`globals.css` `--spacing-*: initial`, DEF-217 / AQP-644), so the `dt` took its natural width, as the mock-up does.
- #1130 (AQP-644) replaced the class with `md:w-[96px]`, which draws. `git diff eadb32e0 43d8c661 -- src/components/features/account/account-screen.tsx` changes this one class only (DL-816 (1)).
- The row is `flex min-w-0 flex-col gap-s-1 md:flex-row md:gap-s-4`, so below `md` the label stacks and from `md` the label's width sets the offset.

DL-816 (7): RISK-060 has fired for this regression (a screen outside DL-810 (8)'s list was changed by the fix set). The N-prime re-check covers every screen the fix set's diff touches, SCR-23 included.

## Rule (DL-816 (1))
- Fixed **before N-prime is named**. Target: the mock-up from 768 px.
- The developer chooses how and works test-first, with a unit pin that the `dt` has no fixed width from `md`, and leaves below `md` unchanged. About 0.1 to 0.25 developer-day plus one CI run.
- Not on `/estimates/[code]`, so it adds no bytes there (RISK-060).
- If it would delay N-prime by more than about half a day, it comes back to master. The fall-back is to list it in G8 draft decision 5 as a regression for the delivery lead's acceptance, never a silent deferral.

## For master
- The 360 px stacking (label above value, label y 256 and value y 276 against both at y 247) is a separate Sev-4, FIRST UPDATE item. QA proposes it a DEF number when the C-row mapping is written (DL-810 (2)); it is not filed here, as DL-816 (1) says it is "not part of DEF-220".
- Jira has no "is caused by" link type (types: Blocks, Cloners, Duplicate, Relates). The link to AQP-644 is "relates to".

## Suspected Area
`src/components/features/account/account-screen.tsx:33`.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added (the `dt` has no fixed width from `md`; below `md` unchanged) | developer | | |
| Verified at N-prime (SCR-23 at 768 and 1366 px, three roles, within 2 px of the mock-up; 360 px as at N) | qa-engineer with ux-expert | | |
