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

## Progress (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; master's DL-663 (`823cb6a6`), ADR-024 (`5228a1d2`), the UX ruling (`b0845c4c`); runs read with `gh`; nothing run, DL-233)
- **Design.** DL-663 (Q-1 yes on five conditions): a replay of a held press counts as "honoured" and the UX 7.3.1 rule 11 held look counts as "visibly held"; the disabled-submit fallback was pre-accepted if C-2 fails; ADR-024 (no native form submission: `GuardedForm`, CSP `form-action 'none'`) is written from the architect's note (`c7d85b58`). **UX ruling (`b0845c4c`):** rule 11 fits; an announcement is a Minor follow-up, with the copy "Your press is kept. It will go through as soon as the page has loaded."
- **PR #1048** (`AQP-572: DEF-205 forms pressed before hydration put field values in the URL (security)`), head `f5517dec`. **Red run 48107680278** (head `a9e3f6bd`, the new spec only): the six cases of `pre-hydration-submit.spec.ts` (`:74`, `:89`, `:106`, `:146`, `:190`, `:235`) **failed both attempts at three widths** (36 failure lines; `:220` passed); for example case 1 at `/sign-in`: "the address did not change (no ? added)", expected `/sign-in`, received `/sign-in?email=&password=` (field names, empty values; no data), which is the defect shown on the sign-in form itself. **Green run 48126252465** (head `f5517dec`): the new spec's six cases **passed attempt 1 at three widths** (7 lines per width incl. `:220`; 0 time-outs; shards 730 / 717 / 744 / 714 passed, 4 flaky in shard 4 = the `estimate-form` head-of-shard four, DEF-085). **What was built:** the developer read the React 19.3.1 source, found C-2 would fail, and built the fallback DL-663 pre-accepted; it also pulls DOM values typed before hydration into state. **Review:** reviewer-quality holds the section 9 (2) combined security-and-quality review.
- **Closure (master):** DEF-205 closes on the first `master` push after the squash on which cases 1 to 6 pass attempt 1 at three widths. **QA's own checks at that push:** the six cases at three widths on attempt 1; `customers:227` attempt 1 at three widths (the hydration wait, DL-285); every form the sweep lists, including `reset-password-form.tsx`; no field name in any address in the log. The red-first run shows the cases fail on the base (the spec itself is the proof) and pass on the fix.

## Closure check on the first `master` push after the squash: `00a83fe6` (CI 48204842333, `success`) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.311; CI job logs of run 48204842333 read with `gh`, saved under the scratchpad as `r21/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**All of QA's closure checks pass; QA proposes Verified and Closed, for master's ruling** (AQP-572 and #1047 are not closed by QA before master rules).
1. **Cases 1 to 6 of `pre-hydration-submit.spec.ts` (`:74`, `:89`, `:106`, `:146`, `:190`, `:235`) passed attempt 1 at all three widths**, with no failure line for the file (a retry would print a failure line first): [mobile] 962 ms, 987 ms, 5.8 s, 7.7 s, 7.0 s, 262 ms; [tablet] 1.3 s, 1.6 s, 8.0 s, 5.1 s, 8.3 s, 357 ms; [desktop] 1.3 s, 1.0 s, 5.9 s, 5.3 s, 8.2 s, 429 ms. The seventh line, `:220`, also passed at all three widths (42 ms, 35 ms, 22 ms).
2. **`customers.spec.ts:227` (the hydration wait, DL-285) passed attempt 1 at three widths**: [mobile] 5.3 s, [tablet] 7.6 s, [desktop] 7.2 s.
3. **The sweep of forms at `00a83fe6`:** the only `<form` element in `src` is the one in `src/components/shared/guarded-form.tsx:45` (with the one `eslint-disable` for the rule that refuses a bare `<form`, `:44`); the other `<form` matches are comments. `GuardedForm` is used by 34 files, including `reset-password-form.tsx`, `sign-in-form.tsx`, `forgot-password-form.tsx`, `change-password-form.tsx`, `customer-edit-screen.tsx`, `checkpoints-screen.tsx`, `assign-screen.tsx`, `reassign-screen.tsx`, `alerts-card.tsx` and `part-fields.tsx`; `csp.ts` carries the `form-action` rule.
4. **No field name in any address in the four shard logs** (0 matches for `email`, `password`, `username`, `newPassword`, `confirm`, `current`, `token`, `name` as a query key).
5. **The push is clean under DL-660** (only one failure line, an assertion-mode axe line on DEF-208's case) and the run is `success`. **Not a DL-666 measuring push.**
**Side effect, DEF-208:** `settings.spec.ts:78` [tablet] flaked attempt 1 on this push (the axe contrast finding on the released submit button; see DEF-208). It is the price of the fix and is already owned.
