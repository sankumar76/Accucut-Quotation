# DEF-164: The signed-in home address `/` still shows a placeholder page ("Accucut RFQ Portal", "The portal is being built one screen at a time.") instead of sending the person to their landing page; the customer can see it (Jira AQP-530, GitHub #909)

| Field | Value |
|-------|-------|
| Story / AC | STORY-01.02 (AQP-48, role enforcement and navigation per role), which the delivery lead named as the origin; the page file history shows #79 (AQP-48), AQP-308 (page metadata) and AQP-389 (the RFQ Portal rename) among its changes (QA read only the last three commits that touch it, not the first). Also the landing rule of STORY-01.02 AC-1 ("every role's home page ... `/queue`", `src/lib/auth/return-path.ts` line 10). No story ever removed the placeholder, although its own comment says it "goes when the role-specific homes arrive" (`src/app/(portal)/page.tsx`) |
| Severity | **Sev-3 Moderate** (QA's grade). Customer-visible and unfinished-looking, on the address a person is most likely to type or bookmark, but no data, cost (NFR-002), authorisation or security effect, a one-click workaround (the menu's first item), and nothing is lost or corrupted. Not Sev-4: the customer sees it, it is on the delivery lead's list, and it is a demo-quality defect. Not Sev-2: no required function fails and no AC of a story is broken outright (the AC says where people land after sign-in, and that works) |
| Priority | **P3** (follows the severity, test plan section 6). **Release: hardening window (CLAUDE.md section 9 item 3); fix before G8, because the customer sees it.** Small: one page, its tests and one table row |
| Type | **Product** |
| Status | **New** (filed 2026-12-03 on the delivery lead's report; QA ran nothing, no build, no browser) |
| Jira / GitHub | [AQP-530](https://sankumar76.atlassian.net/browse/AQP-530) / [#909](https://github.com/sankumar76/Accucut-Quotation/issues/909) (labels bug, sev-3, ai-delivery; Jira also aiid-DEF-164, agent-qa-engineer, hardening-window). Relates to AQP-48 and AQP-1 |
| Found by / date | The delivery lead, 2026-12-03 (relayed); logged by qa-engineer, 2026-12-03. Every file fact below was read by QA in the records-u worktree |
| Build / commit | `master` `371cf89e` (the coordinator's reading). The worktree QA read is at `6d59ba19`; the page file is the same there |
| Environment | Any: dev server, CI build, the Windows install and the temporary preview. Not environment-specific. Any of the three roles (Admin, Lead, Engineer), any width |

## Steps to Reproduce
1. Sign in as any role with an invented test account (Admin, Lead or Engineer). The sign-in lands on `/queue`, as designed.
2. Open the bare address `/` in any of these ways: type it; follow a bookmark to the site root; choose **Home** in the side menu (route-manifest nav row, group Work, order 90); or, signed out, open `/` first (the sign-in page keeps `callbackUrl=%2F`, and after sign-in the person comes back to `/`).
3. Read the page.

## Expected Result
`/` is not a page of its own. A signed-in person is **sent straight to their landing page**: an Engineer to "My tasks" and a Lead or an Admin to the "Task queue" (SCR-03), both at `/queue` (`HOME_PATH`; titles from `queueTitleFor` in `src/lib/auth/roles.ts`). It stays **sign-in protected**: `authorizePage('/')` runs first, so a signed-out visitor goes to sign-in exactly as today (with `callbackUrl=%2F`), a person who must still change their password goes to the account page, and a role the manifest row does not list gets the "no access" page. **No placeholder text appears anywhere.**

## Actual Result
`src/app/(portal)/page.tsx` renders `PageHeader` with the title "Accucut RFQ Portal" and the description "The portal is being built one screen at a time.", and, when `isDesignSystemAvailable()` is true (outside production), a card with a sentence and the button "Open the design system". There is no other content and no link to the person's tasks on the page itself. The file's comment says "Placeholder home page ... this page goes when the role-specific homes arrive". The signed-in sign-in tests also assert the placeholder as the expected landing (see the list of tests below), so the gap has been locked in by tests.

## Acceptance checks (for the fix; QA verifies each after the fix)
1. **AC-A (redirect by role).** Signed in, `/` answers with a redirect to `/queue` for an Engineer (page title "My tasks"), a Lead and an Admin (page title "Task queue"). The landing page is chosen from one shared place (`HOME_PATH` / the existing role helpers), not a second copy of the rule.
2. **AC-B (still protected, order kept).** `authorizePage('/')` is the **first** thing the page does. Signed out: redirect to `/sign-in?callbackUrl=%2F`, no landing content in the response. Must-change-password: redirect to the account page. After sign-in from that address the person ends on `/queue` (not on a blank or placeholder page). A role not listed on the manifest row still gets 403 "no access".
3. **AC-C (no placeholder text).** None of "The portal is being built one screen at a time.", the placeholder heading on `/`, or the placeholder comment remains in `src/` or in any test as an expected result. A search for the description string finds nothing.
4. **AC-D (no link loops).** `/` goes to `/queue` in **one** hop, and `/queue` never sends the person back to `/`. No page, menu item, "Go to my tasks" / "Go to the task queue" button, "Back" link or change-password redirect points at a path that redirects to a path that redirects back. Checked at the response level: follow redirects with a limit of 2 and assert the final URL and status 200.
5. **AC-E (metadata and route manifest consistent).** The route-manifest row for `/` stays (`authorizePage` throws for a path that has no row) and its `kind`, `roles`, `status`, `stage` are consistent with what the page now does. `tests/security/manifest-completeness.test.ts`, `tests/security/role-matrix.test.ts`, `tests/unit/http-page-access.test.ts` and the page-metadata tests pass **unchanged in meaning**. If a redirect-only page no longer exports `metadata` or no longer fits one of those checks, the developer says which check and why, and the check is adjusted with a stated reason and a negative control; it is never skipped. The landing page's own `<title>` ("Task queue" or "My tasks" with the site name) is what a browser shows after the redirect, and `/queue` still has its description and indexing tags.
6. **AC-F (design-system page unchanged).** `/design-system` is unchanged: same content, same title, same role and environment gate (`isDesignSystemAvailable()`), still reachable from the side menu's "Design system" item. `tests/e2e/design-system.spec.ts` passes without edits to its assertions about the design-system page. Only the home page's own card with the link to it goes, and the QA check confirms nothing else linked to the design system from `/` only.
7. **AC-G (tests updated, not deleted).** Every test that expects the placeholder is changed to expect the landing page (heading, URL and, where it checks focus, the focus target) and keeps its original intent. No test is removed, skipped or loosened to get green; a case that no longer makes sense is replaced by one that checks the new behaviour, and the change is listed in the PR. The tests QA found that assert the placeholder or the `/` landing:
   - `tests/e2e/sign-in.spec.ts` line 238 to 242 ("a visitor who asks for a protected page is sent to sign in, and comes back to it afterwards": expects URL `/$` and the heading "Accucut RFQ Portal");
   - `tests/e2e/session-ended.spec.ts` line 106 to 129 (the same shape after "Session ended");
   - `tests/e2e/shell.spec.ts` lines 91 to 93 and 158 to 161 (QLT-02: Home in the side menu or the drawer, then the heading "Accucut RFQ Portal" is focused);
   - `tests/e2e/scaffold-smoke.spec.ts` lines 11 to 12;
   - `tests/e2e-sweep/screens-table.ts` line 42 (the sweep row for `/`, "the home page is a placeholder that holds a heading and ... a link to the design system"), and the sweep specs that read the table;
   - `tests/e2e/navigation.spec.ts` lines 38 and 84, `tests/e2e/shell-lazy-load.spec.ts` line 194, `tests/unit/http-navigation.test.ts` lines 32, 36 and 72, `tests/unit/engineer-me.test.ts` line 40: they name the "Home" menu item, and change only if the menu decision below removes it.
   The developer also searches `tests/` for the two strings and for `goto('/')`; other files that mention the product name only as the site name (for example `tests/support/head-tags.ts`, `tests/unit/page-metadata.test.ts`) are not the placeholder and stay as they are.
8. **AC-H (new tests).** One unit or integration test for the redirect target per role and one end-to-end case per role at the three widths (the project's mobile, tablet and desktop projects), named with this DEF number; the signed-out case keeps its existing test.
9. **AC-I (accessibility and focus).** After choosing "Home" (if the item stays), or after sign-in returning to `/`, focus lands on the landing page's `h1` as for any page change (QLT-02); axe has no new violation; no flash of the old placeholder before the redirect (a server-side redirect, not a client one).
10. **AC-J (nothing else changed).** The diff touches the home page, its tests, the sweep row and, only if decided below, the route-manifest nav row and the tests that name it. No change to `/queue`, to roles, to cost visibility (NFR-002) or to the sign-in return rule. The CI checks are green: lint, type-check, unit, integration, E2E at three widths, the secret scan and the cost-confidentiality scan.

## Open question (for the ux-expert and product-owner; the developer does not decide it alone)
- **OQ-1: the "Home" menu item.** The route-manifest row for `/` carries the side-menu entry "Home" (order 90). After the fix it would lead to the same page as the first menu item ("Task queue" or "My tasks"), and it can never show as the current page. Remove the nav row (and update the navigation tests above) or keep it? **Assumption until answered: keep it**, because removing a menu item is a navigation change that was not asked for; the fix then works from the menu too (AC-D, AC-I). Owner: ux-expert (SCR mock-ups and the ux-spec navigation list), then product-owner if the spec changes. Needed by: before the developer merges.

## Evidence
- `src/app/(portal)/page.tsx` (read by QA): `export const metadata = pageMetadata('Home', ...)`; the comment "Placeholder home page (signed-in only). People land on /queue after sign-in; this page goes when the role-specific homes arrive."; `await authorizePage('/')`; `PageHeader title={COMPANY_AND_PRODUCT_NAME} description="The portal is being built one screen at a time."`; the design-system card behind `isDesignSystemAvailable()`.
- `src/server/http/route-manifest.ts` lines 116 to 123: the `/` row (`kind: 'page'`, `roles: ALL_ROLES`, `status: 'implemented'`, `stage: 'R1'`, `nav: { label: 'Home', order: 90 }`, no `screen`).
- `src/lib/auth/return-path.ts` line 11: `HOME_PATH = '/queue'`; `src/lib/auth/roles.ts`: `queueTitleFor` ("My tasks" or "Task queue").
- Tests that assert the placeholder as the landing: see AC-G (`sign-in.spec.ts:242`, `session-ended.spec.ts:129`, `shell.spec.ts:93` and `:161`, `scaffold-smoke.spec.ts:12`).
- The delivery lead's report of 2026-12-03 (relayed by the coordinator; the customer can see the page). QA did not run the application or any test for this filing.

## Suspected Area (optional)
`src/app/(portal)/page.tsx`: replace the page body by `const user = await authorizePage('/'); redirect(HOME_PATH);` (the role is already on the returned user; the landing is the same path for all three roles today, and the title differs by role through `queueTitleFor`). The `PageHeader`, the card, the `metadata` export and the imports used only by them go. Keep the `src/lib/auth/roles.ts` helpers as the one source of the role-specific wording.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | branch `fix/AQP-530-home-redirect` |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
