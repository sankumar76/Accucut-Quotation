# DEF-221: the forbidden page (403) carries the refused page's own description and title metadata, for example "Manage materials, exchange rates ..." on /masters/materials for an Engineer (Product; Sev-4)

| Field | Value |
|-------|-------|
| Story / AC | STORY-10.03 (AQP-308) AC-1 to AC-4 and AC-6, and STORY-01.02 AC-4 and AC-8 (the 403 page). **No AC fails as written**: see "STORY-10.03 AC-1 read" below. Design basis: the SCR-26 mock-up's 403 is titled "Page not available · ..." (`docs/03-ux/screens/SCR-26.html:6`). |
| Severity | **Sev-4 Minor**, graded by master in DL-816 (5). Sev-3 was considered and rejected (alternative (e)): no value leaks and the page reads correctly. |
| Priority | **P3 (Jira Low).** Placement by DL-816 (5): **FIRST UPDATE**, listed in G8 draft decision 5. A fix would touch every guarded page, so it is not made at the freeze. |
| Type | Product. Not a test defect and not an environment issue. |
| Status | **New** (2026-12-17) |
| Found by / date | ux-expert, early conformance pre-check (`docs/03-ux/conformance-precheck-43d8c661-2026-12-17.md`, section 6 "Observation for master"), 2026-12-17; graded by master (DL-816 (5)); scoped and filed by qa-engineer, 2026-12-17. The scope below is read from the code at `43d8c661` with `git show`, as DL-816 (5) (b) asked. QA ran no browser, build or test. |
| Build / commit | master `43d8c6612f2f1e6d59deaa5e3e361b1620370d74` |
| Environment | Local production build (the ux-expert's run); invented data only. Role: Engineer (and Lead, by code reading). |
| Jira / GitHub | [AQP-648](https://sankumar76.atlassian.net/browse/AQP-648) / [#1135](https://github.com/sankumar76/Accucut-Quotation/issues/1135) (labels bug, sev-4, ai-delivery, conformance, final-review; Jira also aiid-DEF-221, agent-qa-engineer). Linked "relates to" STORY-10.03 (AQP-308). Searched first: JQL on `aiid-DEF-221` (none); the defects folder (none); GitHub issue search (none). |

## Steps to Reproduce
Invented data only.
1. Build master `43d8c661` (production build) and start it.
2. Sign in as an **Engineer** (invented e-mail at `example.test`).
3. Request `/masters/materials` (the Admin's Materials and lists page).
4. Read the answer: status 403, the card "You do not have access to this page." with the link "Go to my tasks".
5. Read the HTML head of the same answer.

## Expected Result
The 403 carries its own tags, as the code intends: `src/app/(portal)/forbidden.tsx:6` sets `pageMetadata('No access', 'Your role does not include this page.')`. The mock-up's 403 is titled "Page not available · ...".

## Actual Result
The head holds the **refused page's** description: "Manage materials, exchange rates and the treatment and colour list used in estimates." (from `src/app/(portal)/masters/materials/page.tsx:6`). The title and the Open Graph tags are probably the refused page's as well (title "Materials and lists"); the ux-expert measured the description only, and the tab title was not measured. The words name a topic only. **No value, rate, price, name or code is in them: NFR-002 holds** (0 hits for a planted-figure pattern in 763 responses, pre-check section 6).

## Cause (DL-816 (5))
`authorizePage` (`src/server/http/page-access.ts:28`) calls `forbidden()` when the page function runs. The refused page's own static `export const metadata` is already part of the page module, and its tags win over the 403 boundary's. Every guarded page with a static `metadata` export behaves this way.

## STORY-10.03 AC-1 read (DL-816 (5) (a))
Read in Jira on 2026-12-17 (AQP-308, status Done). AC-1: "Every page route (sign-in, queue, assign, estimates, masters, users, audit, settings, about, account, design-system where present, system pages) | Its HTML head is read | It has `<title>` of 60 characters or fewer, a meta description of 160 or fewer, `og:title`, `og:description`, `og:site_name`, `og:type`; titles follow "<Screen> · Accucut Quotation Portal" (the root template)".

**AC-1 does not require a 403 to carry its own title and description.** It requires the tags to exist, to be within the limits and to use the root template. The refused page's tags meet all of that. AC-2 (robots), AC-3 (no image) and AC-4 (no forbidden strings: the rate names, the rupee sign, "Material-", customer names and invented people) are met too: the words are the generic ones the metadata rule allows. AC-6's E2E (`tests/e2e/metadata.spec.ts:77`, the Engineer's 403 on `/users`) asserts status 403 and `headProblems(html)` is empty; it does not compare the tags with the forbidden page's own. So **DEF-221 stays Sev-4 and does not join the G8 fix set** under DL-816 (5) (a). One reading is for the product-owner, not QA: "titles follow `<Screen> · ...`" could be read as "the screen shown", which for a 403 is "No access". QA does not take that reading, because the AC's own list of what the tags must contain is met either way.

## Scope: guarded page-routes whose 403 shows their own metadata (DL-816 (5) (b))
Read from `src/server/http/route-manifest.ts` (which roles each page lists) and from each `page.tsx` (which `metadata` it exports) at `43d8c661`. Every one of these pages calls `authorizePage(...)` first and exports a **static** `metadata = pageMetadata(title, description)`; none uses `generateMetadata`. The rendered title adds the product name through the root template. Only the description of `/masters/materials` was observed by the ux-expert; the other rows are read from the code and not run.

| Route (manifest path) | Refused to | Title the 403 would show | Description the 403 would show |
|-----------------------|-----------|--------------------------|--------------------------------|
| `/users` | Engineer, Lead | Users | Manage portal users, roles and passwords. |
| `/audit` | Engineer, Lead | Audit log | A record of approvals, unlocks, price overrides, master data and user changes. |
| `/masters/process` | Engineer, Lead | Process master | Manage the default process rates used in every cost calculation. |
| `/masters/materials` | Engineer, Lead | Materials and lists | Manage materials, exchange rates and the treatment and colour list used in estimates. (observed) |
| `/masters/customers` | Engineer, Lead | Customers | Manage customers and the rate each one is quoted at for every process rate. |
| `/masters/customers/[id]` | Engineer, Lead | Customer | Manage customers and the rate each one is quoted at for every process rate. |
| `/config/fields/[id]/formula` | Engineer, Lead | Edit formula | Change how one field of the quotation is calculated, check it and try it on a sample row. |
| `/config/fields/new` | Engineer, Lead | Insert field | Add an input, an output, or an input with its cost column to the quotation worksheet, and see the letter changes before you save. |
| `/config/checkpoints` | Engineer, Lead | Checkpoints and versions | Save named checkpoints of the worksheet configuration and revert to one. |
| `/settings` | Engineer, Lead | Settings | The date of the last good backup and the free space on the server disk. |
| `/assign` | Engineer only | Assign task | Assign an estimation task to an Engineer with a folder path or link and a deadline. |
| `/config/fields` | Engineer only | Fields and formulas | The fields of the quotation worksheet and the formulas that calculate them. |
| `/estimates/[code]/costs/[slNo]` | Engineer only | Cost details | The cost of each stage of one part of an estimate, from the material to the price. |
| `/estimates/[code]/export` | Engineer only | Excel export | Download the estimate as an Excel file in the layout of the quotation sheet. |

- **Under the Engineer: 14 routes** (the whole table). The Engineer may open only `/`, `/queue`, `/account`, `/about`, `/estimates/[code]` and `/design-system`.
- **Under the Lead: 10 routes** (the first ten rows, the Admin-only pages). The Lead may open `/assign`, `/config/fields`, `/estimates/[code]/costs/[slNo]` and `/estimates/[code]/export`.
- **Under the Admin: none** (every manifest page row lists the Admin).
- The Engineer's 403 on a cost-details or export address shows the words "Cost details" and "Excel export". No cost, price or figure is in them, so NFR-002 holds. The wording is a topic, never a value, by `src/lib/page-metadata.ts`'s own rule.
- The five addresses named in DL-816 (5) (b) are all in the table: `/users`, `/masters/process`, `/masters/customers`, `/masters/materials`, `/config/fields` (the last is refused to the Engineer only).

## Evidence
- `src/app/(portal)/forbidden.tsx:6` (the 403's own tags) and `:15` (`SystemPageCard kind="forbidden"`).
- `src/server/http/page-access.ts:28` (`if (!allowsRole(row, user.role)) forbidden();`).
- `src/lib/page-metadata.ts` (`pageMetadata`, the generic-words rule).
- `src/app/(portal)/masters/materials/page.tsx:6` (the observed description), and the other 13 `page.tsx` files of the table.
- `docs/03-ux/conformance-precheck-43d8c661-2026-12-17.md` section 6 (the scan and the observation).
- `tests/e2e/metadata.spec.ts:77` passes in CI and does not check whose tags the 403 carries.

## Suspected Area
`src/app/(portal)/**/page.tsx` static `metadata` exports of the 14 pages in the table, and how the 403 boundary's metadata is merged with the refused page's.

## Fix (first update; developer chooses)
For example move the role check into `generateMetadata` (so the page answers `forbidden()` before its own tags are resolved), or give the guarded pages a metadata function that answers for the viewer's role. DL-816 (5): the first-update fix adds a test that the 403's tags are its own, for every route in the table. It touches every guarded page, which is why it is not made at the freeze.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added (a 403's title and description are the forbidden page's own, for each of the 14 routes) | developer | | |
| Verified (Engineer and Lead, each route of the table, signed in) | qa-engineer | | |
