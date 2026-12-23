# DEF-182: on an iPhone in portrait the six admin and master-data lists (Process master, Customers, Materials and lists, Fields and formulas, Users, Audit log) "don't look right", and the delivery lead rotates to landscape to read them (Sev-3 PROVISIONAL; the delivery lead rates it low priority, to be fixed in the next release)

> **Logged 2026-12-05 by qa-engineer on the delivery lead's real-device result for A7 (relayed by the orchestrator). Read only: code and CI evidence were read on `origin/master` `74d1a475`; nothing was run, no local browser or Playwright, no build or Docker, and the Railway site was NOT opened. No real data appears here.**
>
> **What QA can and cannot say.** At 360 px these six pages show **cards, not tables** (by design, below 768 px), and CI shows no page-level sideways scroll at 360 px. So "a table that overflows at 360 px" is not what the code builds. What looks wrong on the real phone is **not stated** in the report, and CI (Chromium) cannot show how the cards look in iOS Safari. The grade is provisional until the delivery lead says what looks wrong, ideally with one screenshot of one list in portrait (invented data only).

| Field | Value |
|-------|-------|
| Story / AC | FR-085 (every screen adapts to mobile, tablet and desktop; tables scroll only inside their container), NFR-016 (360x800, portrait and landscape; no horizontal page scroll; every action reachable), NFR-019 (Safari on iOS and the one real phone check), GOAL-07; UX spec 6.0 "Tables and cards" and "Masters tables" (lists become cards below 768 px). Screens SCR-11 Process master, SCR-12 Customers, SCR-13 Materials and lists, SCR-14 Users, SCR-16 Audit log, SCR-17 Fields and formulas. Related: DEF-152 / A7 (the real-device check this was found in), DEF-021 / AQP-234 (the masters-table rule), DEF-106 to DEF-119 (conformance batch) |
| Severity | **Sev-3 Moderate PROVISIONAL.** Test-plan scale: "a layout defect at one width that leaves every action reachable" (the person can rotate to landscape, which shows the tables). **Regrade to Sev-2** ("an AC fails with a workaround") if the screenshot shows an action cut off or unreachable in portrait, text clipped so a value cannot be read, or a WCAG 2.2 AA failure; **to Sev-4** if the finding is only that the delivery lead prefers a table to a card on a phone |
| Priority | **P3 (Jira Medium).** **The delivery lead rates it LOW priority: "This is a low priority. Shall be fixed in the next release."** |
| Type | **Undetermined.** Three readings fit the report, and QA cannot separate them from the code: (a) **Requirement or design preference**: the cards below 768 px are what the UX spec asks for (section 6.0), and the delivery lead wants a table on a phone (this would go to the product-owner and the ux-expert as a change, not to the developer); (b) **Product**: the cards render wrongly in iOS Safari although Chromium CI is green (for example text size, clipping, a long name or e-mail, or the sticky top bar); (c) **a mix**: cards that are correct by the spec and hard to read on a real phone |
| Status | **New / Open (2026-12-05). Known issue for G8 (section 9 of `g8-regression-summary.md`); input for the release notes. No fix work before G8 (the delivery lead's word).** Master's written acceptance is what the service level asks for a Sev-3 at G8 (test plan, "Service levels", DEF-053 and DEF-171 precedents); the delivery lead's words below are recorded as the delivery lead's own word on priority and timing. If it is regraded to Sev-2, those same words stand as their written acceptance for G8, with the fix deferred to the first update |
| Found by / date | The delivery lead, on a real iPhone, 2026-12-05 (real-device check A7, `docs/07-qa/g8-regression-summary.md` Appendix A7); logged by qa-engineer, 2026-12-05 |
| Build / commit | **Railway preview, `e4d7e6dd`** (older code). QA compared it with `master` `74d1a475`: the six list components, `src/components/ui/table.tsx`, `src/app/globals.css` and the portal layout are **identical** on both (`git diff --stat e4d7e6dd origin/master` over `src/components/features/masters`, `users`, `audit`, `config/fields-table.tsx`, `src/components/ui/table.tsx`, `src/components/shared`, `src/app/globals.css` and the portal `layout.tsx` shows no change). So the report holds for `master` too, by code |
| Environment | A real iPhone, Safari, portrait; **device model, iOS version and Safari version: not stated.** iPad: "looks good" (no defect). The Railway preview (not opened by QA) |
| Jira / GitHub | Jira **AQP-548** (priority Medium) / GitHub **#963**. Labels: Jira `ai-delivery`, `aiid-DEF-182`, `agent-qa-engineer`, `bug`, `final-review`, `sev-3`, `next-release`; GitHub `bug`, `sev-3`, `ai-delivery`. Searched first: JQL `labels = "aiid-DEF-182"` found nothing earlier, and the defects folder ends at DEF-181 |

## The delivery lead's report (verbatim, 5 Dec 2026, relayed)
"iphone check - all the table doesn't look right in portrait mode. I have to rotate the phone to view in landscape to get a better view of the tables (Process master, Customers, Materials and lists, Fields and formulas, Users, Audit log). Rest all looks good. iPad check - looks good. This is a low priority. Shall be fixed in the next release."

## Steps to Reproduce
1. On a real iPhone in Safari, open the portal (the Railway preview, `e4d7e6dd`), signed in as the Admin (Fields and formulas is also open to the Lead).
2. Hold the phone in portrait. Open Process master, Customers, Materials and lists, Fields and formulas, Users and Audit log in turn.
3. Rotate the phone to landscape and open the same pages again.

## Expected Result
Each list is easy to read and use in portrait, with every action reachable (NFR-016). By the UX spec each list is a **card list below 768 px** and a table from 768 px.

## Actual Result (as reported)
In portrait the six lists "don't look right"; in landscape "a better view of the tables". The report does not say what looks wrong (the layout, the size, the cut-off, the order, or only that cards are shown where a table is wanted). The iPad is fine.

## The 360 px question (QA's answer, by code and CI; no fix)
**Short answer: at 360 px there is no table on these six pages, only cards, and CI shows no sideways scrolling of the page. Nothing in the code or CI says the cards overflow at 360 px. Whether they look right on a real iPhone is not shown by any CI evidence.**

1. **The Playwright mobile width is exactly 360 px.** `playwright.config.ts` on `origin/master`: project `mobile` = Chromium, `viewport { width: 360, height: 800 }`, `hasTouch: true`; `tablet` = 768 x 1024; `desktop` = 1366 x 768. An iPhone in portrait is wider than 360 px (about 375 to 440 CSS pixels, by general knowledge of the models; the model here is not stated), so it is still below 768 px and gets the same cards as the 360 px test.
2. **Code: cards below 768 px, tables from 768 px, on all six pages** (`origin/master` `74d1a475`; Tailwind `md` is 768 px):
   - Process master `process-list.tsx`: a `<Table ... actionButtons={2}>` in `hidden md:block`, a `<ul aria-label="Process master rates">` of cards in `md:hidden` (lines 79, 113, 134, 137).
   - Customers `customer-list.tsx`: table in `hidden md:block`, cards in `md:hidden` (lines 82, 121, 144, 147); the e-mail column is hidden below 1024 px (`hidden lg:table-cell`).
   - Materials `material-list.tsx`: table in `hidden md:block`, cards in `md:hidden` (lines 90, 134, 158, 161).
   - Users `users-list.tsx`: table in `hidden md:block`, `<ul aria-label="Users" ... md:hidden>` cards (lines 120, 121, 150).
   - Fields and formulas `fields-table.tsx`: table, cards in `md:hidden` (lines 145, 194, 217, 220); the "Section or stage" column hidden below 1024 px.
   - Audit log `audit-list.tsx`: table in `hidden md:block`, `<ul ... md:hidden>` cards (lines 64, 65, 97).
3. **From 768 px a table scrolls sideways only inside its own named, focusable region, by design** (`src/components/ui/table.tsx`: `role="region"`, `tabIndex={0}`, `overflow-x-auto`; masters tables get a sticky Actions column; FR-085, UX spec 6.0). That is the rule, not a defect, and the page itself does not scroll sideways.
4. **CI evidence that the cards show at 360 px and the page does not scroll sideways** (Chromium, the `mobile` project, 360x800; green on `master` push 47466576165, `7d256244`, 5 Dec, all four E2E shards `success`):
   - `audit.spec.ts:164` "a table from 768 px and cards below it, never both": at [mobile] 0 tables and 1 list of cards.
   - `config-fields.spec.ts:85` "a table from 768 px that scrolls in a named, focusable region and never the page, and cards on a phone".
   - `customers.spec.ts:96` "a row (a card on a phone) ...; no sideways scroll, axe 0 violations, targets of 44 px".
   - `process-master.spec.ts:72` (AC-1, AC-7: "does not scroll sideways and has no axe violations") and `:340` (a 100-character search: wrapped inside the window, the page does not scroll sideways).
   - `materials.spec.ts:78` "a table of the five columns or a card for each material, no sideways scroll, axe 0 violations".
   - `users.spec.ts:85` "shows name, e-mail, role and status, and does not scroll sideways" (the phone card).
   - **The Sweep** (`tests/e2e-sweep/screens.spec.ts`, Nightly) opens each of the six routes (`screens-table.ts`: `/masters/process`, `/masters/customers`, `/masters/materials`, `/users`, `/audit`, `/config/fields`) at 360x800, 768x1024 and 1366x768, and at 1024x768, 1920x1080 and 800x360 (`sizes.spec.ts`), and checks axe and that `scrollWidth` is not more than `clientWidth`. The Sweep passed on the `master` Nightlies (47136314214 on `e2483eb6`; 46987713808 on `371cf89e`; 46702545544 on `e4d7e6dd`, which is the Railway build; 165 of 165 in the G8 regression reading).
5. **No screenshot or artefact exists to look at.** No run uploaded an artefact for a passing job (checked on 47493786034 and 47467196676); the E2E checks are assertions, not pictures. QA did not open the Railway site and ran no browser (the orchestrator's brief).
6. **A reading of the report that fits the code (a hypothesis, not a finding).** In landscape the larger iPhones are about 844 to 932 CSS pixels wide, above 768 px, so they switch from cards to the **tables**, which is "a better view of the tables"; in portrait the person sees **cards**, by design. If that is the whole of it, this is reading (a) above (a preference for tables on a phone), and the route is the product-owner and the ux-expert, not a fix. The smaller phones in landscape (about 667 px) stay on cards. The screenshot decides between (a), (b) and (c).

## Update 5 Dec 2026 (orchestrator, relaying the delivery lead; master's DL-568 (3))
**The delivery lead sends no screenshot for now.** The grade therefore stays **Sev-3 provisional**, and the defect stays **deferred**: recorded as the delivery lead's own priority call (next release), no work before G8 (F6), on the known-limits list for decision 5 (DL-568 (3)). QA does not regrade without the screenshot and the one line on what looks wrong; if they arrive, QA grades the same day as set out below.

## What is needed to grade it for good
One screenshot of one list in portrait (any of the six; invented data only; no real customer, user or rate) and one line: what looks wrong (too small, cut off, hard to scan, the cards instead of a table, an action missing). With that QA grades the same day: Sev-2 (action unreachable, clipped value, or an axe failure on a real phone), Sev-3 (a layout defect with every action reachable), or Sev-4 / Requirement (a preference for tables, routed to the product-owner).

## Suspected Area
Not diagnosed (no fix work before G8, and none is proposed here). The places that decide it: the card layouts of the six components above, and `src/components/ui/table.tsx` from 768 px.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Reported at the real iPhone check A7 | delivery lead | 2026-12-05 | the report above |
| Logged, 360 px question answered by code and CI | qa-engineer | 2026-12-05 | this record; Jira AQP-548; GitHub #963 |
| Screenshot and one line on what is wrong | delivery lead | | |
| Regrade, and the route (product-owner and ux-expert if it is a preference; developer if it is a rendering fault) | qa-engineer, master | | |
| Fixed (next release, not before G8) | developer | | |
| Verified on a real iPhone | qa-engineer | | |
