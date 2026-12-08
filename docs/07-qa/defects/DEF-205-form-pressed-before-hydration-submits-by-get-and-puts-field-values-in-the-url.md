# DEF-205: A form pressed before hydration submits by GET and puts its field values in the URL (customer edit; same construction on sign-in, change password, forgot password)

> **Logged 2026-12-08 by qa-engineer on master's DL-662 (6)** (decision-log, docs commit `88b9e049`). Read only: the CI job log of run 48091529924 and the source were read; nothing was run, no local browser (DL-233); no kill by name (DL-629 (3)). Test values quoted are invented; only the **shape** of the address is recorded, not data.

| Field | Value |
|-------|-------|
| Story / AC | Cross-cutting: the customer edit page (`/masters/customers/<id>`, `customers.spec.ts:227`, AC-2 in the case's name), sign-in, change password, forgot password (and reset password, see the sweep note) |
| Severity | **Sev-2 Major, security (CWE-598: sensitive information in a query string).** Master graded it; only master regrades it, and only on a production-build check showing that the form cannot be submitted before hydration |
| Priority | **P1** (Jira Highest), ahead of every budget item. **On the G8 blocking list** (CLAUDE.md section 9 (3)); section 9 (2) review applies (authentication and passwords) |
| Type | **Product** (security). The test gap in `customers.spec.ts:227` (no hydration wait after `page.reload()`, DL-285) is a second part of the same DEF |
| Status | **New / Open (2026-12-08).** Route below. Replaces the watch **W-CUST227** (dropped from the test plan). Registered as **RISK-050** |
| Jira / GitHub | [AQP-572](https://sankumar76.atlassian.net/browse/AQP-572) (Bug, Highest; labels `ai-delivery`, `aiid-DEF-205`, `agent-qa-engineer`, `bug`, `sev-2`, `product`, `security`, `final-review`, `hardening-window`; relates to AQP-1) / [#1047](https://github.com/sankumar76/Accucut-Quotation/issues/1047) (`bug`, `sev-2`, `ai-delivery`, `final-review`), cross-linked |
| Environment | CI, Linux runner, Playwright [tablet]; PR run 48091529924 (head `4c637d97`), shard 2, about 8 min in (15:25:48Z; the shard began 15:17:53Z) |
| Owner | The first developer lane to free (the orchestrator may start a lane within the three-agent limit) |

## What was seen
`customers.spec.ts:227` [tablet] ("the edit page > AC-2: a rate and the details are changed and saved by keyboard ...") failed attempt 1 at `:256`: `expect(page.getByText('Nothing to save.')).toBeVisible()` for 15 s, "element(s) not found". The retry passed (6.8 s). **The call log shows the page navigating to the same customer page with the form's own fields in the query string:** `/masters/customers/<id>?name=<value>&shortName=<value>&phone=<value>&email=&address=<value>` (invented test values; no real data). The case presses Save right after `page.reload()` (`:243`) and waits only for text the server sends (DL-285's gap). That is a **native form submit**: the press reached the browser before React attached `onSubmit`.

## Cause (master, DL-662 (6); QA confirmed the form lines with `git grep`)
A `<form>` with no `method` attribute submits by **GET** to the page's own address, and until React hydrates, `onSubmit` is not attached, so a press or Enter submits natively and the named fields go into the URL. The pages render these forms on the server.
| Form | Line | Named fields |
|---|---|---|
| `src/components/features/masters/customer-edit-screen.tsx` | `:143` `<form noValidate onSubmit=...>` | customer name, short name, phone, e-mail, address |
| `src/components/features/auth/sign-in-form.tsx` | `:114` | `email` (`:120`), **`password` (`:137`)** |
| `src/components/features/auth/forgot-password-form.tsx` | `:83` | `email` |
| `src/components/features/account/change-password-form.tsx` | `:133` (fields named in `change-password-parts.tsx:43`, `PasswordInput name={field}`) | **current and new passwords** |
| `src/components/features/auth/reset-password-form.tsx` | `:132` | **new password** (**not on master's list: the sweep decides**) |
No `method=` attribute on any of these forms (QA grep of `src/components/features/{account,auth}` and the customer edit screen). Dialogs opened only after hydration are not in the server HTML; the sweep (`git grep '<form' src` against server-rendered pages) confirms each one. Effect: the typed values reach browser history, server and proxy access logs (the Railway edge included) and the Referer of later requests; for sign-in or a password change that is the password; for the customer page (and CR-04's real contact data, RISK-048) it is names, phones, e-mails and addresses. The edit is also lost with no word. It is shown on the customer page by CI; on the other forms it follows from the same HTML default (not shown by a run).

## Acceptance criteria (master, DL-662 (6))
1. **No field value reaches a URL by any submission path**, before or after hydration.
2. A press before hydration is **honoured or visibly held**, never silently lost or misleading.
3. Password-manager **autofill keeps working**.

## Route (DL-662 (6))
(a) The solution-architect names the pattern today against these criteria (`docs/04-architecture/pre-hydration-form-submit-2026-12-08.md`); candidates: `method="post"` on every server-rendered form (with Next.js's answer to a POST on a page route checked), the submit control disabled in the server HTML until hydration, or the existing early-intent pattern (`src/lib/ui/early-intent-script.ts`). (b) The developer writes a **red-first E2E** that holds the page's scripts and presses Sign in, Change password and Save customer before hydration, asserting that the address carries no field name; then the fix across every form the sweep lists; then, in the same PR and after the red-first case, the `customers:227` gap (a hydration wait after the reload, DL-285). (c) A **section 9 (2) combined security-and-quality review** before merge. **QA's verification when fixed:** the red-first case fails on `master` and passes after; every sweep form pressed before hydration at three widths puts no field name in the address; the autofill check; `customers:227` passes attempt 1 at three widths on the PR run and the first `master` push.

## For the delivery lead (information, no question)
Whether any such address reached the Railway preview's HTTP logs can only be checked there by a person: a search for `/sign-in?` or `password=` in the request paths. QA cannot do it.

## Issues for other roles
- **solution-architect:** the pattern note, and whether `reset-password-form.tsx` and any other server-rendered form joins the sweep.
- **developer:** the red-first case, the sweep and the `customers:227` wait.
