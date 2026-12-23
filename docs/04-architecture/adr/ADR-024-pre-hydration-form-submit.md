# ADR-024: Every form through `GuardedForm`; no native form submission (CSP `form-action 'none'`, POST, submit held until hydration)

> **Amended as built, 2026-12-10 (QLT-10).** The replay of L3 under "Decision" did **not** ship. The pre-accepted fallback did: the submit control is disabled in the server HTML until hydration, and the values typed before hydration are pulled into React state. The section **"As built"** below governs wherever it differs from the text before it. Until this amendment the title ended "hold and replay".

| Field | Value |
|-------|-------|
| Status | **Accepted** 2026-12-08 on master's ruling DL-663 (Q-3, Q-1, CSP). **Amended as built** 2026-12-10: the fallback shipped, not the replay (QLT-10 of `docs/06-reviews/AQP-572/combined.md`; DL-669, DL-670; #1048 squashed as `00a83fe6`, hardened by #1060 as `02242e95`; read on `master` `28c69084`). Written from `docs/04-architecture/pre-hydration-form-submit-2026-12-08.md` (commit `c7d85b58`), which holds the full form list, the E2E outline and the checks |
| Date | 2026-12-08; amended 2026-12-10 |
| Deciders | solution-architect; master (DL-662 (6), DL-663) |
| Related | DEF-205 (Jira AQP-572, GitHub #1047), RISK-050, CWE-598; NFR-001, NFR-002, NFR-003; ADR-009 (authentication), ADR-010 (route handlers, no Server Actions), ADR-016 (first load), ADR-021 (deployment targets, H1); architecture sections 8 and 10; UX spec 7.3.1 rule 11; AQP-188 AC-10 and DEF-013 (the early-intent script) |

## Context
Every form in the portal is a client component whose `onSubmit` prevents the default and calls a route handler by `fetch` (ADR-010). On `origin/master` `033b7f40` there are 31 `<form>` elements in 30 files, and none has a `method`. In HTML, such a form submits by **GET** to its own address. Ten of them are in the server-rendered HTML of their page.

Until React hydrates, `onSubmit` is not attached. A press of the submit button, or Enter in a field, then submits the form natively, and every named field goes into the query string. CI saw it on the customer page (run 48091529924, invented values). The same construction is on sign-in, change password, reset password and forgot password. A password or a customer's contact details can therefore reach the address bar, browser history, server and proxy access logs (the Railway edge included) and later Referer headers (CWE-598). The press is also lost: the page reloads empty with no word.

The page Content Security Policy allowed native posts to the portal (`form-action 'self'`, `src/lib/security/csp.ts:85`). No flow uses one:
- sign-in and sign-out go through `fetch` (`src/lib/auth/auth-client.ts`);
- no `src` file calls `.submit()` on a form or uses `formAction`;
- next-auth's `/api/auth/*` routes carry their own policy (`AUTH_ROUTE_CONTENT_SECURITY_POLICY`), not the page policy.

Master checked these facts on `origin/master` (DL-663, CSP).

## Decision Drivers
- **DL-662 (6) criteria (binding):**
  - A1: no field value reaches a URL by any submission path;
  - A2: a press before hydration is honoured or visibly held, never silently lost;
  - A3: autofill and password managers keep working;
  - A4: no change to the API contracts.
- **NFR-003** and section 8: the security headers are the baseline, and a change to them must leave every flow working.
- **ADR-010:** no Server Actions, an enumerable route surface, and one wrapper (NFR-001, NFR-002).
- **UX spec 7.3.1 rule 11, AQP-188 AC-10:** a press made before the page is interactive is kept and shown with the pending look.
- **The hardening window** (CLAUDE.md §9): the smallest change that can be reviewed in one PR and guarded against regression.

## Considered Options
### Option A — `method="post"` on every form, alone
- Pros: an HTML-level guarantee against A1, with or without JavaScript. One attribute.
- Cons: fails A2. A press before hydration POSTs to the page route, the page answers with a fresh render (or an error; C-1 is unverified), and the typed values are lost with no word.
- Cost / effort: very low.

### Option B — The submit control disabled in the server HTML until hydration
- Pros: no inline script. Implicit submission is blocked while the default button is disabled.
- Cons:
  - Every submit control on every form must get it right, and no lint rule can check that.
  - A form with no submit control still submits on Enter (the Engineer's queue filter).
  - It refuses the press rather than keeping it, which is against rule 11.
  - Every server-rendered form flashes from disabled to enabled at load.
- Cost / effort: low per form, but spread over every form.

### Option C — A pre-hydration capture script with replay (the early-intent kind), alone
- Pros: honours the press (A2).
- Cons: a JavaScript-only guarantee. With JavaScript off, a script error or a CSP hash mismatch, the native GET still goes out, so A1 fails.
- Cost / effort: low.

### Option D — Server Actions (or client-function actions) as the form `action`
- Pros: Next.js queues a Server Action submission made before JavaScript loads (Next.js 16.4.5 docs, *Mutating data*), and progressive enhancement is built in.
- Cons:
  - ADR-010 forbids `'use server'`, and an ESLint rule enforces it: action IDs are generated and cannot be listed in the route manifest or the role matrix.
  - Moving the mutations to actions changes the API contracts, which fails A4.
  - The client-function variant has no documented pre-hydration behaviour (context7 gave none), resets uncontrolled fields after every successful action, and would mean rewriting all 31 handlers.
- Cost / effort: high, and it reverses ADR-010.

### Option E — A + C + a CSP block, through one shared form component (chosen)
- Pros:
  - A1 is met twice, by two layers that do not depend on JavaScript and fail in different ways: the browser (CSP) and the HTML (POST).
  - A2 is met by honouring the press.
  - One component and one lint rule bind every form, including future ones.
  - Nothing in the fields, handlers or routes changes (A3, A4).
- Cons: one more inline script allowed by hash; a site-wide security header changes; a replay that depends on React syncing state from pre-hydration input (C-2).
- Cost / effort: about 1 to 1.5 developer-days, in one PR.

## Decision
We draw **every form with `GuardedForm`** (`src/components/shared/guarded-form.tsx`), and we allow **no native form submission** on a portal page. There are three layers.

1. **L1, browser block.** The page CSP changes from `form-action 'self'` to **`form-action 'none'`** in `pageContentSecurityPolicy`. A conforming browser refuses every native form submission before any request is made, whatever drew the form. The API and next-auth policies do not change.
2. **L2, HTML default.** `GuardedForm` always renders **`method="post"`** and the `data-early-submit` marker, and never an `action`. Its type refuses `action`, `method`, `encType` and `target`. If L1 is missing (a host or proxy that drops the header, an old browser), a native submission still sends the fields in the body, never in the URL.
3. **L3, hold and honour** *(not built; superseded by "As built" below)*. An inline **early-submit script** (`src/lib/ui/early-submit-script.ts`, plain ES5) is rendered as the constant, first in `<body>` of the root layout, and allowed by the **SHA-256 of its exact text** (never `'unsafe-inline'`). It listens for `submit` in the capture phase. For a guarded form that React does not yet own, it:
   - calls `preventDefault()`;
   - records `{ form, submitter }` in page memory only;
   - sets `aria-busy="true"` on the submitter (UX 7.3.1 rule 11's held look).

   It reads no field value, sends nothing and never stops propagation. At hydration, `GuardedForm` marks the form live and **replays the held press once** with `form.requestSubmit(submitter)`, in a macrotask after the effect. `takeHeldSubmit` (`src/lib/ui/early-submit.ts`) is take-once, so the effect and the form's own `onSubmit` cannot both send.

**ESLint guard.** In `eslint.config.mjs`, `BASE_SYNTAX` bans a bare JSX `<form>` and `createElement('form')`, and `restrict()` and the general block ban `next/form`, whose string `action` is a GET form by design. `guarded-form.tsx` is the one file that draws `<form>`, under a named `eslint-disable-next-line`. A planted-fault test keeps the rule honest.

**Master's ruling on the replay (DL-663 Q-1).** L3's replay counts as **"honoured"**, and the rule 11 held look counts as **"visibly held"**, on five conditions, each proven in the PR:
- (i) **C-2 passes:** the replayed request carries the values on screen at the moment of the replay, whether typed or autofilled before hydration. This is asserted on the API request's contents, never by a sleep.
- (ii) **Once only:** a press before hydration followed by a second press after it makes one request, and so does a double press before hydration.
- (iii) **Memory only:** the held press is never written to storage, the URL or a cookie, and a reload drops it.
- (iv) **Validation runs:** `requestSubmit` runs constraint validation and the form's own `onSubmit` once, as for a live press (C-3).
- (v) **Scope:** L3 holds only `submit` events of `GuardedForm`s, and never replays a press for a form that hydration did not draw.

**Fallback, pre-accepted by master** *(this is what shipped; see "As built")*. If C-2 fails, the replay does not ship (R-1). The submit control is instead drawn **disabled in the server HTML until hydration**, and L1 and L2 stay. That meets A2 as "visibly held" on two conditions: the disabled look is in the server HTML, and Enter in a field submits nothing. For the queue filter (no submit control, no named fields, a `fetch` search), L1 blocking an early Enter is acceptable, since no value can leave the page.

**Master's ruling on the CSP (DL-663).** `form-action 'none'` is **accepted** with no prior check, on the evidence in Context. The proofs are the PR's own:
- C-4: a full Stage 12 green at three widths;
- C-5: a CSP violation in any E2E run counts as a failure;
- E2E case 6: a native `form.submit()` before hydration navigates nowhere and records a `form-action` violation;
- `tests/unit/security-headers.test.ts` expects `'none'`;
- the comment at `csp.ts:25` is updated.

The PR states that no flow relies on a native form post and lists that evidence.

The queue filter's `role="search"` form does **not** stay GET. It has no named field, it searches by `fetch`, and a native GET would only reload the page and drop the person's filters. Filter addresses that can be shared, if product ever wants them, are written by the client router after a product decision.

## As built (amendment 1, 2026-12-10, QLT-10)
Read on `master` `28c69084`. The developer took the pre-accepted fallback instead of the replay (DL-663 R-1). reviewer-quality's combined review (`docs/06-reviews/AQP-572/combined.md`) approved it with comments, and master's DL-669 and DL-670 accepted it. L1 and L2 are as decided. L3 is different, and there is no early-submit script.

- **L1, the browser block: as decided.** `pageContentSecurityPolicy` sends `form-action 'none'` (`src/lib/security/csp.ts:87`). The API and next-auth policies are unchanged.
- **L2, the HTML default: as decided, with a different marker.** `GuardedForm` (`src/components/shared/guarded-form.tsx`) always renders `method="post"` and never an `action`. Its marker is **`data-guarded-form`**, not `data-early-submit`. Its props type refuses `action`, `method`, `encType`, `target` and `ref`, and requires `onSubmit`. Its own `onSubmit` calls `preventDefault()` and then the caller's handler, which calls a route handler by `fetch` (ADR-010). 31 forms use it.
- **L3 as built: the submit control is held disabled until hydration.**
  - `GuardedForm` provides `FormHeldContext` (`src/components/shared/form-held-context.ts`). It is `true` exactly while the form is server HTML that React has not yet hydrated. `useSyncExternalStore` gives `true` from the server snapshot (the server render and the hydration render) and `false` for a form the client mounts. So a form drawn after hydration (every dialog, the lazily loaded part form) starts enabled and is never held (UX F-4).
  - `SubmitButton` (`src/components/shared/submit-button.tsx`) is the only submit button. It reads the context and renders the shared `Button` with `type="submit"`, `disabled` while held, in the server HTML too. Its props type refuses `type`, `asChild`, `formAction`, `formMethod`, `formEncType` and `formTarget` (#1060). A disabled default button stops implicit submission, so a click, or Enter in a field, before hydration sends nothing. The look is rule 7's plain disabled look: no `aria-busy`, no `loading`, no spinner (UX F-1, F-2).
  - **At hydration**, in a `setTimeout(0)` after the effect, `pullThenRelease` (`src/lib/ui/pull-form-values.ts`) first runs `pullBrowserValuesIntoState`. For each enabled, writable text-like input, textarea or select whose DOM value differs from its default, it re-announces the value through React's value tracker with an `input` (or `change`) event, so the field's own `onChange` puts the on-screen text into state. It touches no control the person did not change, reads no value for any other purpose, and stores and sends nothing. Then, in a `finally`, it releases the hold (QLT-03), so a throwing handler cannot leave the form held. One press after the release sends what is on screen (C-2, proven on the API request's contents in E2E cases 1, 3 and 4).
  - **The release does not animate** (DEF-208, AQP-576, DL-669 (2)). A server-drawn `SubmitButton` carries `transition-none` until two frames after the release, so the change from disabled to enabled is one step.
  - **The queue filter** (`src/components/features/queues/queue-filters.tsx`, `role="search"`) has no submit button and no named field, so there is nothing to hold. L1 refuses an implicit submission before hydration; without L1 it would POST to the page with no field. Nothing can leave the page, as DL-663 accepted for the fallback (UX F-7).
- **What A2 means as built.** The press is "visibly held" by the disabled look in the server HTML, on DL-663's fallback terms; it is not "honoured". A press before hydration is not kept, and the person presses again once the button is enabled. DL-663's five replay conditions therefore have no object, except (i): C-2 still proves it for the first press after the release.
- **The ESLint guard as built** (`eslint.config.mjs`, `FORM_SYNTAX` in `restrict()`, test files excepted) refuses:
  - a bare JSX `<form>`, `createElement('form')` and `next/form`;
  - `<Button type="submit">` and a `Button` whose `type` is an expression;
  - a native `<button>` without `type="button"`, and `<input type="submit">` or `type="image"`;
  - the `formAction`, `formMethod`, `formEncType` and `formTarget` attributes.

  `guarded-form.tsx` and `submit-button.tsx` each draw theirs under one named `eslint-disable-next-line`. `tests/unit/lint/form-rule.test.ts` plants each fault (QLT-02, #1060).
- **Not built, and not in the CSP:** `src/lib/ui/early-submit.ts`, `early-submit-script.ts`, `markFormLive`, `takeHeldSubmit`, the `requestSubmit` replay, and an early-submit hash in `script-src`. The page policy still allows exactly two inline scripts by hash: the early-intent (early-tap) script and the tab-marker script (`csp.ts:72`).
- **C-5, the suite-wide CSP-violation watch** (DL-664, QLT-01), is not on `master` `28c69084`. It is #1085 (the recut of #1063, #1052 (A); DL-701 to DL-703), due before G8. Until it lands, C-5 rests on the per-case violation checks of `pre-hydration-submit.spec.ts`, which master accepted as substitute evidence for the squash (DL-664).
- **Consequences that change.**
  - "A third inline script" no longer applies.
  - "The replay relies on React 19 syncing state" becomes: the pull relies on React 19's value tracker, re-announced through the native setter. `tests/unit/pull-form-values.test.ts` and E2E cases 1, 3 and 4 prove it, so a React upgrade that changes the tracker fails CI.
  - "If hydration never completes, the held look stays" reads: the submit button stays disabled.
  - The accepted costs are UX F-1 (a disabled button takes no focus), F-3 (an early Enter is silent for a screen-reader user) and F-5 (a grey button for a moment on each load; an auto-submitting password manager cannot press it then).
  - ux-expert's announcement follow-up (Q-2, section 2 of its ruling) no longer needs a change to a hash-pinned script. F-3's optional `aria-describedby` sentence is the form it would take.
- **Verification as built.**
  - Unit: `tests/unit/guarded-form.test.ts` (as the server draws it: POST, the marker, no `action`, the submit disabled, `transition-none` on the held button, fields not held); `tests/unit/guarded-form-markup.test.ts` (the forgot-, change- and reset-password forms in server markup, QLT-05); `tests/unit/pull-form-values.test.ts` (the pull, a throwing pull, a null or empty form); `tests/unit/lint/form-rule.test.ts`; `tests/unit/security-headers.test.ts` (`form-action 'none'`).
  - E2E `tests/e2e/pre-hydration-submit.spec.ts`, at three widths: cases 1 to 4 (while the scripts are held, nothing is sent and the submit is `toBeDisabled()`; after release, one request with the typed values); case 5 (every `<form` in the server HTML is POST, carries `data-guarded-form` and has no `action`; every page sends `form-action 'none'`); C-1 (a native POST to a page route is answered, never with a server error); case 6 (the L1 backstop).
  - E2E `tests/e2e/guarded-form-client-mount.spec.ts` (F-4, QLT-04): a client-drawn submit button is never inserted disabled.
  - Closure: DEF-205 and RISK-050 were closed by DL-670 on the `master` push of `00a83fe6`.

## Consequences
- **Positive:**
  - No form field can reach a URL from a portal page. The browser refuses the submission, and even without the header the HTML sends it as a body.
  - A press before hydration is kept and sent once, consistent with the early-intent buttons.
  - Future forms are bound by the lint rule and the server-HTML sweep.
  - No route, schema, manifest entry or dependency changes. ADR-010 stands.
- **Negative / trade-offs accepted:**
  - A third inline script in the CSP's hash list, which must be rendered exactly as its constant.
  - The site-wide `form-action` changes from `'self'` to `'none'`, so a future feature that truly needs a native form post (none is planned) needs a new ADR or an amendment.
  - The replay relies on React 19 syncing state from input made before hydration. C-2 proves it in CI, and the pre-accepted fallback covers a failure.
  - If hydration never completes, the held look stays (as it does for the early-intent buttons). Whether a screen-reader announcement or a time-bound notice is wanted is ux-expert's Q-2, a follow-up and not a condition.
- **Follow-up actions (with owners):**
  - developer: the code PR, `fix/AQP-572-pre-hydration-form-submit`, red-first E2E first, then L1 to L3, the lint rule, the 31 swaps and the `customers:227` hydration wait (DL-285).
  - reviewer-quality: the one §9 item 2 combined security-and-quality review (`docs/06-reviews/AQP-572/combined.md`), with DL-663's items (a) to (g).
  - ux-expert: Q-2.
  - solution-architect: add "the page CSP carries `form-action 'none'`" to the H1 day-1 header check (`h1-day1-readiness.md`; R-3, ADR-021) at the G8 records pass.
  - developer: record C-1 (what a page answers to a native POST) in the PR. A 500, or a body field in the server log, goes to master before merge.
  - delivery lead: R-5, a search of the Railway preview's request paths for earlier leaks.

## Verification
- **Unit tests:**
  - `tests/unit/early-submit.test.ts`: the script against a stand-in document.
  - `tests/unit/guarded-form.test.tsx`: `method="post"`, the marker, no `action`, the replay exactly once, and no double send in the hydration window.
  - `tests/unit/lint/form-rule.test.ts`: the planted faults.
  - `tests/unit/security-headers.test.ts`: `form-action 'none'` and the early-submit hash in `script-src`.
- **E2E (`tests/e2e/pre-hydration-submit.spec.ts`)**, at mobile, tablet and desktop, with invented data only. All app scripts are held while the case runs:
  - Cases 1 to 4 (sign in by click and by Enter, change password, save customer): no field name or value in any URL, the press visibly held, then honoured exactly once after release with the values on screen.
  - Case 5: every `<form` in the server HTML has `method="post"` and `data-early-submit`, and the page CSP has `form-action 'none'`.
  - Case 6: the L1 backstop.
- **Closure:** DEF-205 closes on the first `master` push after the squash on which cases 1 to 6 pass attempt 1 at three widths (DL-663, DL-635 (c) form). RISK-050 then goes to master for closure.
- **Review date:** at the G8 records pass, and again when the H1 web-host target is built (the header check).
