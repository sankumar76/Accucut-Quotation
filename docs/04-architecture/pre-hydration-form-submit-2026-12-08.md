# Pre-hydration form submit: one pattern for every form (architecture note, 2026-12-08)

| Field | Value |
|-------|-------|
| Status | **Accepted** 2026-12-08 by master (DL-663), recorded as ADR-024 (`adr/ADR-024-pre-hydration-form-submit.md`), which also holds DL-663's five replay conditions and the pre-accepted fallback. This is the pattern DL-662 (6)(a) asks the solution-architect to name. The developer builds it test-first in one PR. Master's §9 item 2 combined security-and-quality review checks the PR against this note before merge. **Amended as built 2026-12-10 (QLT-10): the fallback shipped, not the replay. Read section 0 first; it governs wherever the rest of this note differs** |
| Defect | **DEF-205** (Jira AQP-572, GitHub #1047), Product, Sev-2 (security), P1, on the G8 blocking list. Risk **RISK-050** |
| Author | solution-architect |
| Code read | `origin/master` at `033b7f40` (#1036's squash), fetched 2026-12-08. Every file:line below is from that commit |
| Related | DL-662 (6), DL-285, DL-629 (no kill by image name, no local browser tests); ADR-009 (authentication), ADR-010 (route handlers, no Server Actions), ADR-016 (estimate first load); architecture sections 8 (security) and 10 (source tree); UX spec 7.3.1 rule 11 (pending look on `aria-busy`); AQP-188 AC-10 and DEF-013 (the early-intent script); RISK-048 (CR-04 real customer data); CWE-598 |

## 0. As built (amendment 2026-12-10, QLT-10; read on `master` `28c69084`)

The developer took R-1's pre-accepted fallback, not L3's replay. #1048 squashed as `00a83fe6`, #1060 hardened it as `02242e95`, and DL-670 closed DEF-205 and RISK-050. The full as-built record is in **ADR-024, section "As built"**. In this note:

| Where | Written before the build | As built |
|---|---|---|
| 2.1 L1 | `form-action 'none'` | **As written** (`src/lib/security/csp.ts:87`) |
| 2.1 L2, 3 A5, 4.3 (1), 6 (3), 7 case 5 | `method="post"`, no `action`, marker `data-early-submit` | `method="post"`, no `action`, marker **`data-guarded-form`**. Case 5 checks `data-guarded-form` |
| 2.1 L3, 3 A2, A7, A8, A10, 4.1, 4.2, 4.3 (2) and (3), 6 (2), 7 (iii), 8 R-1, R-7, Q-1, 9 C-2, C-3, 10 | The early-submit script holds the press with `aria-busy`, and `GuardedForm` replays it once with `requestSubmit` | **No script and no replay.** `GuardedForm` provides `FormHeldContext`, which is true only while the form is server HTML that React has not hydrated. `SubmitButton`, the only submit button, is then `disabled` in the server HTML (rule 7's plain disabled look: no `aria-busy`, no `loading`; UX F-1, F-2). A click, or Enter in a field, sends nothing. At hydration, `pullThenRelease` (`src/lib/ui/pull-form-values.ts`) brings the values typed or autofilled meanwhile into React state, and then, in a `finally`, enables the button. One press then sends what is on screen. A form the client mounts (every dialog) starts enabled (UX F-4) |
| 3 A2 | "Honoured or visibly held" | **Visibly held** (DL-663's fallback terms). A press before hydration is not kept; the person presses again once the button is enabled |
| 4.1, 4.2, 10 (files) | `src/lib/ui/early-submit.ts`, `early-submit-script.ts`, `tests/unit/early-submit.test.ts`, `tests/unit/guarded-form.test.tsx` | Not created. Built instead: `src/components/shared/form-held-context.ts`, `submit-button.tsx`, `src/lib/ui/pull-form-values.ts`; tests `tests/unit/guarded-form.test.ts`, `guarded-form-markup.test.ts`, `pull-form-values.test.ts`, `tests/e2e/guarded-form-client-mount.spec.ts` |
| 6 (2) | `security-headers.test.ts` asserts the early-submit hash in `script-src` | No early-submit hash. `script-src` still allows only the early-tap and tab-marker scripts by hash |
| 6 (1) ESLint | A bare `<form>`, `createElement('form')`, `next/form` | Also a submit button not drawn by `SubmitButton` (a native `<button>` without `type="button"`, `<input type="submit">` or `"image"`, `<Button type="submit">`, a `Button` with an expression `type`) and the `form*` submission attributes (QLT-02, #1060) |
| 7 (iii) | The held submit has `aria-busy="true"` | The held submit is `toBeDisabled()` |
| 8 R-1 | "Disabled, with the held look" | The **plain disabled look**, as ux-expert's F-2 asks. The release is one step, with no colour fade (DEF-208, DL-669 (2)) |
| 9 C-5 | A CSP violation in any E2E fails it | The suite-wide watch is #1085 (DL-664, DL-701 to DL-703), not yet on `master` `28c69084`. Until it lands, the per-case violation checks of `pre-hydration-submit.spec.ts` stand in (DL-664) |
| 5, row 10 and the paragraph after the list (queue filter) | The script holds an Engineer's early Enter, and the replay runs the search (also UX ruling 1.4) | Nothing is held. L1 refuses an early implicit submission; the text stays and the person presses Enter again (DL-663, UX F-7) |

The rest of this note (the problem, the candidates, the list of 31 forms and the checks C-1 and C-4) stands as written.

## 1. The problem

A server-rendered `<form>` with no `method` submits by **GET** to its own address. Until React hydrates, the form's `onSubmit` is not attached, so a press of the submit button (or Enter in a field) makes the browser submit it natively: every named field goes into the query string. CI saw it on the customer page (`/masters/customers/<id>?name=…&phone=…&address=…`, invented values, run 48091529924). The same construction is on sign-in, change password, reset password and forgot password, so a **password** can reach the address bar, browser history, server and proxy access logs (the Railway edge included) and the Referer header of later requests. This is **CWE-598** (use of GET request method with sensitive query strings). The person's press is also lost with no word, because the page reloads empty.

## 2. The decision: three layers, one shared form

### 2.1 Chosen pattern (candidate (e), a combination)

| Layer | What | What it guarantees | Where |
|-------|------|--------------------|-------|
| **L1. Browser block** | The page Content Security Policy changes from `form-action 'self'` to **`form-action 'none'`** | A conforming browser **refuses every native form submission** on a portal page, GET or POST, before any request is made. Nothing leaves the page and the typed values stay in the fields. It covers every form, including a future one that skips the wrapper | `src/lib/security/csp.ts:85` (one line) |
| **L2. HTML default** | Every form is drawn by one shared component, **`GuardedForm`**, which always renders **`method="post"`** and never an `action` | If L1 is missing (a host or proxy that drops the CSP header, an old browser), a native submission still sends the fields in the **body**, never in the URL. This holds with JavaScript off | `src/components/shared/guarded-form.tsx` (new) |
| **L3. Hold and honour** | A small inline script (the **early-submit script**, the same kind as the existing early-intent script) catches every native `submit` event of a guarded form before hydration, cancels it, and shows the press as held. At hydration, `GuardedForm` **replays** the held press once with `form.requestSubmit(submitter)`, so the form's own `onSubmit` runs | A press before hydration is **honoured** (sent once, by the form's normal code, after hydration) and is **visibly held** until then. It is never silently lost | `src/lib/ui/early-submit-script.ts` and `src/lib/ui/early-submit.ts` (new), rendered by `src/app/layout.tsx` |

Why three: master's first criterion ("no field value reaches a URL by **any** submission path") needs a guarantee that does not depend on JavaScript having run. L1 and L2 give that, and they fail in different ways: L1 depends on the response header, L2 does not. Master's second criterion ("honoured or visibly held, never silently lost") needs JavaScript before React, which only an inline script provides. L1 and L2 alone would block or redirect the press, and the person would not know it had been refused. Each layer is small: one CSP word, one attribute, and one script of about ten lines that follows a pattern the codebase already has.

The project already has this behaviour for buttons. The early-intent script (`src/lib/ui/early-intent-script.ts`, AQP-188 AC-10, DEF-013) keeps a tap made before the page is interactive, shows it with the pending look (UX spec 7.3.1 rule 11), and lets React carry it out at hydration. L3 applies the same rule to form submissions, so the product behaves the same way everywhere.

### 2.2 Candidates weighed

| Candidate | Meets A1 (no URL)? | Meets A2 (honoured or visibly held)? | Verdict |
|-----------|--------------------|----------------------------------------|---------|
| **(a)** `method="post"` on every form, alone | Yes, in the HTML, with or without JavaScript | **No.** A press before hydration POSTs to the page route. The page answers with a fresh render (or an error, see C-1), the typed values are gone, and nothing says why | **Rejected alone; kept as L2** |
| **(b)** Submit control disabled in the server HTML until hydration, with a "loading" look | Partly. Implicit submission is blocked only while the form's **default button** is disabled. A form with no submit button (the Engineer's queue filter has one search box and no submit button) still submits on Enter. Every submit control on every form has to get it right, which no lint rule can check | Refused, not held. The press does nothing, and the person must notice and press again | **Rejected.** It needs discipline per form and refuses the press rather than keeping it. It contradicts UX 7.3.1 rule 11 and AQP-188 AC-10 ("a tap made before the page is interactive is kept"). It also makes every server-rendered form flash from disabled to enabled at load, at three widths. It stays the **fallback** if check C-2 fails (section 9) |
| **(c)** Early-intent capture and replay, alone | **No** if the script does not run: JavaScript off, a CSP hash mismatch after an edit, or a script error. The native GET then goes out | Yes: honoured | **Rejected alone; kept as L3.** On its own it is a JavaScript-only guarantee, and A1 needs an HTML-level one |
| **(d)** Server Actions as the form `action` | Yes for a Server Function: the action posts with an action ID | Yes: Next.js documents that "forms invoking Server Actions will queue submissions if JavaScript isn't loaded yet, and will be prioritized for hydration" (context7, Next.js 16.4.5 docs, *Mutating data*) | **Rejected.** ADR-010 forbids `'use server'`, and an ESLint rule enforces it: action IDs are generated, so the route manifest and role-matrix tests (NFR-001, NFR-002) cannot list them. Moving every mutation to actions would **change the API contracts**, which breaks master's criterion A4. The **client-function** variant (`<form action={fn}>` with no `'use server'`) avoids ADR-010. But context7 gives no statement of how React treats a client-function action **before hydration**. React also resets the form's uncontrolled fields after every successful action, and all 31 `onSubmit(event)` handlers would be rewritten to take `FormData`. That is too much unverified change for the hardening window |
| **(e)** Combination | **(a) + (c) + a CSP block: chosen** (section 2.1) | | |

### 2.3 What context7 confirmed, and what it did not

- **Confirmed (Next.js 16.4.5 docs).** Server Actions are POST requests to the page that uses them, with an action ID. Route handlers answer 405 to an unsupported method. `next/form` with a **string** `action` "behaves like a native HTML form that uses a GET method", with the data "encoded into the URL as search params". So `next/form` with a string action **is the defect**, and the lint rule in section 6 bans it. Forms that invoke Server Actions queue a submission made before JavaScript loads. React's docs say that with a Server Function in `useActionState`, "users can submit before hydration finishes".
- **Not answered by context7.** (1) What an App Router **page** (not a route handler) answers to a native urlencoded POST that carries no action ID: a normal render, 405, or a "Failed to find Server Action" error. (2) What React 19 does with a **client-function** form action before hydration. (3) Whether React 19.3 replays `onChange` for a controlled input typed into before hydration, and when that happens relative to a passive effect. The design does not rely on (1) or (2). It relies on (3) only for L3's replay, and check C-2 tests that end to end. Each gap has a check in section 9.

## 3. Acceptance criteria

**Master's (DL-662 (6), binding):**

- **A1.** No field value reaches a URL by any submission path: a press of the submit control, Enter in a field, or a press before hydration.
- **A2.** A press before hydration is either honoured or visibly held, never silently lost or misleading.
- **A3.** Browser and password-manager autofill keeps working on sign-in and on every password form.
- **A4.** No change to the API contracts.

**The architect's (added here, marked as mine):**

- **A5 (architect).** Every `<form>` in the server HTML of every page has `method="post"` and the `data-early-submit` marker. No `action` attribute is rendered.
- **A6 (architect).** The page CSP carries `form-action 'none'`. A native `form.submit()` before hydration (which fires no `submit` event, so L3 cannot see it) navigates nowhere. The browser reports a `form-action` violation.
- **A7 (architect).** One press makes **at most one** API request, including a press during the hydration window. No double submit.
- **A8 (architect).** The values honoured are the values on screen. A field typed before hydration is the value the replayed submit sends (check C-2).
- **A9 (architect).** No new route, no change to `route-manifest.ts`, and still no `'unsafe-inline'` in `script-src`. The new inline script is allowed only by the SHA-256 hash of its exact text, the same way as `EARLY_INTENT_SCRIPT_SOURCE`.
- **A10 (architect).** No new visible copy. The held look reuses UX 7.3.1 rule 11 (`aria-busy` on an enabled button), which ux-expert confirms (Q-2).
- **A11 (architect).** The script reads no field value, sends no request and never calls `stopPropagation`, so password managers that listen for `submit` still see it.

How A3 is kept: nothing about the inputs changes. Every field keeps its `name`, `id`, `type` and `autocomplete` (`username`, `current-password`, `new-password`), the inputs stay inside a real `<form>`, and the submit control stays a real `type="submit"` button. A POST form is, if anything, a stronger hint to password managers than a form with no method. A value autofilled before hydration reaches React state by the same route as a typed one (C-2).

## 4. The shared mechanism

### 4.1 `src/lib/ui/early-submit.ts` (new, pure: no React, no Next, like `early-intent.ts`)

```ts
export const EARLY_SUBMIT_ATTRIBUTE = 'data-early-submit';   // the marker GuardedForm renders on every form
export const EARLY_SUBMIT_GLOBAL = '__earlySubmit';          // the script's record on window
export const FORM_LIVE_KEY = '__accucutFormLive';            // expando set on a form once React owns it

/** Marks the form as hydrated: from now on the script lets its submit events through to React. */
export function markFormLive(form: HTMLFormElement): void;

/** Takes the held press of this form, if any, and clears it: the record and the `aria-busy` mark the script set.
 *  Answers the button that was pressed (null for Enter in a form with no submit button), or undefined if nothing is held. */
export function takeHeldSubmit(form: HTMLFormElement, host?: Window): HTMLButtonElement | HTMLInputElement | null | undefined;
```

`takeHeldSubmit` is **take-once**. Whoever calls it first, the hydration effect or the form's own `onSubmit`, gets the press, and the other gets `undefined`. That makes A7 hold in the window where React is already listening but the effect has not yet run. No type assertions (`consistent-type-assertions: never` in `src/`): narrow with `instanceof`.

### 4.2 `src/lib/ui/early-submit-script.ts` (new): `EARLY_SUBMIT_SCRIPT`, plain ES5 text

What it does, and nothing else:

- One listener: `document.addEventListener('submit', onSubmit, true)`, in the **capture** phase, so it runs before React's root listener.
- On a `submit` whose target form has `data-early-submit` and is **not** live (`form[FORM_LIVE_KEY] !== true`), it does three things. (1) It calls `preventDefault()`. (2) It records `{ form, submitter }` on `window.__earlySubmit`, where `submitter` is `event.submitter`, or else the form's first `[type=submit]`, or else `null`. The last press wins, and a second press of the same form is ignored. (3) It sets `aria-busy="true"` on the submitter, which gives it UX 7.3.1 rule 11's held pressed look through the `enabled:aria-busy:` classes already in `buttonVariants`.
- It reads no field value, sends nothing, and never stops propagation (A11).
- It is rendered **as the constant, with nothing around it**, as the **first child of `<body>`** in `src/app/layout.tsx`. That puts it in every page, public and portal, ahead of any form in the streamed HTML. The portal layout's early-intent script stays where it is. The two are separate because early-intent's `stop()` removes its own listeners at the first open, while this listener must stay for forms that hydrate later.
- `src/lib/security/csp.ts` gains `EARLY_SUBMIT_SCRIPT_SOURCE = 'sha256-…'`, computed from the constant like the other two, and adds it to `scriptSources`. With `'strict-dynamic'`, hash sources still allow inline scripts, which is how the early-intent script runs today.
- `tests/unit/early-submit.test.ts` runs the text against a stand-in document, as `tests/unit/early-intent.test.ts` does.

### 4.3 `src/components/shared/guarded-form.tsx` (new): `GuardedForm`, the only place a `<form>` is drawn

```tsx
'use client';
export type GuardedFormProps = Omit<ComponentProps<'form'>, 'action' | 'method' | 'encType' | 'target' | 'onSubmit'> & {
  /** Called for every submit. GuardedForm has already called preventDefault and taken any held press. */
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};
export function GuardedForm({ onSubmit, ref, ...props }: GuardedFormProps): JSX.Element;
```

Behaviour:

1. Renders `<form {...props} method="post" data-early-submit="" onSubmit={…} ref={…}>`, with the same attribute values on the server and the client, so there is no hydration mismatch. `noValidate`, `aria-label`, `role`, `className`, `onKeyDown` and `data-*` pass through as they do today. The type refuses `action`, `method`, `encType` and `target`.
2. Its `onSubmit` calls `event.preventDefault()`, then `takeHeldSubmit(event.currentTarget)` (which discards a hold the script made for this same press), then the caller's `onSubmit(event)`. Callers keep their own `preventDefault()` calls, which are harmless. A form that has no submit logic (`part-fields.tsx:213` today: `onSubmit={(event) => event.preventDefault()}`) passes `onSubmit={() => undefined}`.
3. A `useEffect` on mount does `markFormLive(form)`, then `const held = takeHeldSubmit(form)`. If `held !== undefined`, it replays **once**: `setTimeout(() => form.requestSubmit(held ?? undefined), 0)`. The macrotask lets React process the change events it replays for inputs filled before hydration (C-2) before the form's handler reads its state. `requestSubmit` fires a real `submit` event, so constraint validation and every listener (the `PasswordInput` hide-on-submit included) run as they do for a real press. If the held submitter is no longer connected or no longer belongs to this form, it calls `requestSubmit()` with no submitter.
4. The ref is merged: the callers' `ref` (if any) and the component's own.

It uses no new dependency and no new shadcn/ui primitive. The submit control stays the existing `Button type="submit"`, whose `loading` and `aria-busy` styling already carry the held look. `Button` defaults to `type="button"` (`src/components/ui/button.tsx`), so no other button inside a form can submit by accident. The sweep found no bare `<button>` in a form; the only bare `<button>` in `src` is `src/app/error.tsx:28`, which is `type="button"` and in no form.

### 4.4 What each form changes

Mechanical: `<form` → `<GuardedForm` and `</form>` → `</GuardedForm>`, with an import of `GuardedForm` from `@/components/shared/guarded-form`. Nothing else in the form changes: not the handlers, not the fields, not the API calls (A4).

## 5. Every form on `master`

**Sweep method (authoritative for `033b7f40`).**

1. `git grep -n -E "<form([ >]|$)" origin/master -- src` finds 33 lines. Two are comments (`estimate-workspace/field-ids.ts:9`, `lib/estimates/leave-guard.ts:108`), so there are **31 `<form>` elements in 30 files**.
2. Every other way to make a form was searched and returned **nothing**:
   - `createElement('form')`, `as="form"`, `component="form"`;
   - an import of `next/form`, and the shadcn `Form` / react-hook-form `useForm` (the package is in `package.json` but unused in `src`);
   - the `formAction`, `formMethod`, `formEncType` and `form=` attributes, and an `action=` or `method=` on a form;
   - `.submit()` on a form (the one `requestSubmit|.submit()` hit, `checkpoints-screen.tsx:104`, is `save.submit()`, a hook function).
   There is no `src/components/ui/form.tsx`.
3. Named fields were read from each form and from the field components it draws: `PasswordField` in `change-password-parts.tsx:43`, `CustomerDetailsFields` (`customer-details-fields.tsx:57`), `assign-fields.tsx`, the insert-field controls and `field-renderer.tsx:70`. A Radix `Select`, `Switch` or `Checkbox` inside a form renders a hidden native control that a native submission sends, so a `name` on them counts.
4. "Server HTML" was decided by tracing each component to its route. A form drawn by a server-rendered page is in the first HTML, so a press before hydration is possible. A form loaded with a bare `import()` (`useLazyComponent`, `useFirstOpen`) or drawn only inside a dialog is mounted after hydration, so today it cannot be pressed before hydration. It still changes: one rule for every form is what the lint guard can enforce, and a later change could move any of them into the first HTML.

**Ratings.** *Critical* means a password, an e-mail address or a customer's personal data is in a named field (master's definition). *Critical (R)* is the architect's addition: a named field holds Restricted data under NFR-002 (rates, prices, formula text). Everything else is *Ordinary*. Every row's change is "wrap in `GuardedForm`" (section 4.4), and the notes say only what else matters.

| # | file:line (`src/components/features/…`) | Form | Named fields | Secret / personal data | In server HTML? | Rating | Note |
|---|---|---|---|---|---|---|---|
| 1 | `auth/sign-in-form.tsx:117` | Sign in (SCR-01) | `email`, `password` | Password, e-mail | **Yes** (`/sign-in`) | **Critical** | Red-first case 1. `autocomplete` `username` / `current-password` unchanged |
| 2 | `auth/reset-password-form.tsx:132` | Choose a new password (reset link) | `newPassword`, `repeatPassword` (`PasswordField`) | Passwords | **Yes** (`/reset-password?token=…`, valid token) | **Critical** | A GET would also have replaced the address's token |
| 3 | `auth/forgot-password-form.tsx:83` | Request a reset link (SCR-02) | `email` | E-mail | **Yes** when `FEATURE_EMAIL` is on (`/forgot-password`, `force-dynamic`); not drawn when off | **Critical** | CI servers run with the flag off, so the component test and the HTML sweep cover it |
| 4 | `account/change-password-form.tsx:133` (field at `account/change-password-parts.tsx:43`) | Change password (SCR-23) | `currentPassword`, `newPassword`, `repeatPassword` | Passwords | **Yes** (`/account`) | **Critical** | Red-first case 3 |
| 5 | `masters/customer-edit-screen.tsx:143` | Edit customer (SCR-12) | `name`, `shortName`, `phone`, `email`, `address` (`customer-details-fields.tsx:57`) | Customer personal data (RISK-048) | **Yes** (`/masters/customers/[id]`) | **Critical** | Where CI saw the defect. Red-first case 4, then the `customers:227` hydration wait (DL-285) |
| 6 | `config/checkpoints-screen.tsx:99` | Save a checkpoint | `name` | No | **Yes** (`/config/checkpoints`) | Ordinary | |
| 7 | `settings/alerts-card.tsx:139` | Alert settings | none (`Switch`, two `Input`s with no `name`) | No (and nothing named) | **Yes** (`/settings`) | Ordinary | No URL leak today, but a press before hydration reloads the page and loses the edits (A2) |
| 8 | `tasks/assign-screen.tsx:140` | Assign a task | `engineerId`, `customerId`, `folderPath`, `deadlineDate`, `deadlineTime`, `title`, `subject`, `notes` (`assign-fields.tsx`) | Internal; `notes` is free text | **Yes** (`/assign`) | Ordinary | |
| 9 | `tasks/reassign-screen.tsx:168` | Reassign a task | `engineerId`, `deadlineDate`, `deadlineTime` | No | **Yes** (`/assign?task=…`) | Ordinary | |
| 10 | `queues/queue-filters.tsx:99` | Queue search and filters (`role="search"`) | none (search box, selects and dates have no `name`) | No (the search box can hold customer names) | **Yes** (`/queue`) | Ordinary | **Does not stay GET**: see below |
| 11 | `estimate-workspace/part-fields.tsx:213` | Part inputs (SCR-05/06) | `field.id` of every input (`field-renderer.tsx:70`, `treatment-select.tsx:84`, `:111`) | Internal estimate inputs | No: bare `import()` (ADR-016 E1) | Ordinary | No submit button; `onSubmit` only prevents the default. Pass `onSubmit={() => undefined}`. Keep `aria-busy`, `onKeyDown` and `data-part-form` (`leave-guard.ts` selects on it) |
| 12 | `config/insert-field-wizard.tsx:212` | Insert a field | `input.*`, `output.*.formula`, `cost.afterFieldId` and others | **Formula text (Restricted)** | No: bare `import()` | **Critical (R)** | Three submit buttons, one per step |
| 13 | `masters/exchange-rates-panel.tsx:72` | Exchange rates | rate fields (`name={field}`, `:50`) | **Rates (Restricted)** | No: `useFirstOpen` tab | **Critical (R)** | |
| 14 | `config/delete-field-view.tsx:166` | Delete a field (step-up) | `password` | Password | No: dialog | **Critical** | |
| 15 | `config/formula-password-dialog.tsx:47` | Formula step-up | `password` | Password | No: dialog | **Critical** | |
| 16 | `config/revert-view.tsx:66` | Revert configuration (step-up) | `password` | Password | No: dialog | **Critical** | |
| 17 | `estimate-approve/approve-dialog.tsx:220` | Approve | `price`, `reason` | **Approved price (Restricted)** | No: dialog | **Critical (R)** | |
| 18 | `estimate-cancel/cancel-dialog.tsx:184` | Cancel approval (step-up) | `reason`, `password` | Password | No: dialog | **Critical** | |
| 19 | `estimate-ignore/ignore-dialog.tsx:145` | Ignore estimate | `remarks` | No | No: dialog | Ordinary | |
| 20 | `estimate-ignore/restore-dialog.tsx:114` | Restore estimate | none | No | No: dialog | Ordinary | |
| 21 | `estimate-quote/mark-quoted-dialog.tsx:100` | Mark quoted | none | No | No: dialog | Ordinary | |
| 22 | `estimate-remove-price/remove-dialog.tsx:146` | Remove price (step-up) | `password` | Password | No: dialog | **Critical** | |
| 23 | `estimate-unlock/unlock-dialog.tsx:195` | Unlock (Lead) | `reason` | No | No: dialog | Ordinary | |
| 24 | `estimate-unlock/unlock-dialog.tsx:261` | Unlock (second form) | `reason` | No | No: dialog | Ordinary | |
| 25 | `masters/customer-form-dialog.tsx:89` | Add customer | `name`, `shortName`, `phone`, `email`, `address` | Customer personal data | No: dialog | **Critical** | |
| 26 | `masters/material-form-dialog.tsx:166` | Add / edit material | material fields incl. `pricePerKg`, `scrapRate` (`:128`) | **Rates (Restricted)** | No: dialog | **Critical (R)** | |
| 27 | `masters/process-form-dialog.tsx:173` | Add / edit process | `name`, `unit`, rate fields (`:136`, `:149`) | **Rates (Restricted)** | No: dialog | **Critical (R)** | |
| 28 | `masters/treatment-form-dialog.tsx:126` | Add / rename treatment | `name` | No | No: dialog | Ordinary | |
| 29 | `users/hand-over-dialog.tsx:160` | Hand over Admin (step-up) | `newAdmin` (Radix `Select`), `password` | Password | No: dialog | **Critical** | |
| 30 | `users/reset-password-dialog.tsx:68` | Admin sets a temporary password | `password` (`new-password`) | Password | No: dialog | **Critical** | |
| 31 | `users/user-form-dialog.tsx:166` | Add / edit user | `name`, `email`, `role` (Radix `Select`), `password` | Password, e-mail, a person's name | No: dialog | **Critical** | |

**Totals: 31 forms.** **14 Critical** on master's definition (rows 1–5, 14–16, 18, 22, 25, 29–31). **5 Critical (R)** on the architect's addition (rows 12, 13, 17, 26, 27). **12 Ordinary**. **10 forms are in the server HTML** (rows 1–10).

- **Eight have named fields** that the CI-shown construction puts in a URL today: rows 1, 2, 3 (only with e-mail on), 4, 5, 6, 8 and 9.
- **Two have no named field** (rows 7 and 10). They leak nothing, but a press before hydration reloads the page and loses the edits.
- **Of the eight, rows 1, 2, 4 and 5 are Critical**, and row 3 is Critical when e-mail is on.

**The `role="search"` queue filter does not stay GET.** It was never a GET form. None of its fields is named, and its handler prevents the default and asks for results by `fetch` on Enter (`queue-filters.tsx:92-96`: "Enter in the search box asks at once; the page does not reload"). A native GET would put nothing useful in the address, would replace the address's own query (the "assigned by me" filter) with an empty one, and would reload the page, losing the search typed so far. That is A2's failure. The search box takes customer names and estimate codes, so a later change that named it would start leaking to the URL and the logs. `role="search"` is an ARIA landmark and does not depend on the method, so it stays. If product later wants filter addresses that can be shared, that is a product decision. It would be built by the client router writing chosen, non-personal parameters, not by a native GET.

## 6. Guard against regression

Three layers of guard. The first is the one that stops a new bare form.

1. **Lint (fails `npm run lint`, and so CI's lint step).** In `eslint.config.mjs`, add three entries.
   - Add to **`BASE_SYNTAX`**, so that both the general block and every `restrict()` group carry them:
     - selector `JSXOpeningElement[name.name='form']`, message: *"Draw forms with GuardedForm (src/components/shared/guarded-form.tsx): a bare <form> submits by GET before hydration and puts its fields in the URL (DEF-205, RISK-050, CWE-598)."*
     - selector `CallExpression[callee.property.name='createElement'][arguments.0.value='form']`, with the same message.
   - Add a **`NEXT_FORM_IMPORT`** entry (`group: ['next/form']`) beside `NEXT_IMAGE_IMPORT`, in the general block and in `restrict()`'s list. `next/form` with a string action is a GET form by design (context7).

   `guarded-form.tsx` is the one file that draws `<form>`, with `// eslint-disable-next-line no-restricted-syntax -- the one place a <form> is drawn (DEF-205)`. A new test, `tests/unit/lint/form-rule.test.ts`, plants each fault in the style of `tests/unit/lint/layer-rules.test.ts`: a bare `<form>`, `createElement('form')` and `import Form from 'next/form'`, in `src/components/**` and `src/app/**`. Each must fail, and the guarded-form file must pass.
2. **Unit (fails `npm test`).**
   - `tests/unit/security-headers.test.ts:65` changes to expect `form-action 'none'`, and asserts the early-submit hash is in `script-src`.
   - `tests/unit/early-submit.test.ts` covers the script: hold, last press wins, second press ignored, live form passes, no `stopPropagation`, nothing read from fields.
   - `tests/unit/guarded-form.test.tsx` covers the component: `method="post"`, the marker, no `action`; replays a held press exactly once; a press handled by `onSubmit` in the window is not replayed (A7); a caller cannot pass `action` or `method`, checked as a type test.
3. **E2E HTML sweep (fails Stage 12).** Case 5 in section 7 fetches the server HTML of every page in rows 1–10 that the CI servers draw, and checks the CSP header. Every `<form` in that HTML must carry `method="post"` and `data-early-submit`, and the header must carry `form-action 'none'`. This catches what the lint cannot see, such as a third-party component that draws its own form.

## 7. Red-first E2E outline (for the developer)

File `tests/e2e/pre-hydration-submit.spec.ts`. It runs in the existing **mobile, tablet and desktop** projects, in CI only (DL-629: no local browser runs), and each unit stays within the DL-637 budget (at or under 25 s projected). It uses **invented data only**: accounts made for the case through the suite's own helpers (`tests/e2e/support/auth.ts`, `part-form.ts:81` `signInAsNewEngineer`), addresses on `example.invalid`, passwords generated per run that meet the FR-098 rule (for example `Invented-<random>-9!`), and customer values like `+99 555 0199` and `1 Invented Road`. No real credential appears anywhere.

**Support.** A helper `holdAppScripts(page)` in `tests/e2e/support/` calls `page.route(/\/_next\/static\/.*\.js(\?.*)?$/, …)` and holds **every** app script until `release()`. It follows the pattern of `shell.spec.ts:120` and `support/lazy-load.ts:41`. `ChunkGate` holds only one chunk, so it is not enough here. Navigate with `waitUntil: 'commit'`, then wait for the form's server HTML to be visible. The load event waits for the held scripts. Before pressing, assert that the form is **not** hydrated: the inverse of `waitUntilHydrated(page, '<form selector>', 'onSubmit')`'s `__reactProps$` test, read once, not waited for. Collect every request URL (`page.on('request')`) and every main-frame navigation (`page.on('framenavigated')`) from the start.

**Assertions shared by cases 1 to 4, before `release()`:**

- (i) `page.url()` is the address the case opened, with no `?` added.
- (ii) No request URL and no navigation contains a field name of the form (`email=`, `password=`, `newPassword=`, `phone=`, …) or any typed value, raw or URL-encoded.
- (iii) The submit button has `aria-busy="true"`: visibly held (A2).
- (iv) No main-frame navigation happened.

**After `release()`:** the press is **honoured exactly once** (A2, A7, A8). The form's own API request goes out once, with the value that was typed. The page shows the normal success outcome.

| Case | Page and person | Steps (scripts held) | After release |
|------|-----------------|----------------------|---------------|
| 1. Sign in, click | `/sign-in`, a fresh invented user | Fill E-mail and Password, click **Sign in** | (i)–(iv), then exactly one POST to `/api/auth/callback/credentials`, landing on the return path |
| 2. Sign in, Enter | as case 1 | Fill both, press **Enter** in Password | as case 1 (the implicit-submission path, A1) |
| 3. Change password | `/account`, a fresh invented user (not a shared seed account) | Fill the three password fields, click **Change password** | (i)–(iv), then exactly one `POST /api/v1/account/password`, and the success notice |
| 4. Save customer | `/masters/customers/<id>` as the Admin, a customer made for the case | Change Phone to `+99 555 0199`, click **Save** | (i)–(iv), then exactly one save request and "<name> was saved."; a reload shows the new phone |
| 5. HTML and CSP sweep | rows 1–10 that the CI servers draw (sign-in, account, a customer, checkpoints, settings, assign, reassign, queue, a valid reset link if a helper makes one) | `request.get` with the role's storage state | Every `<form` has `method="post"` and `data-early-submit`, no `action=`, and the CSP header has `form-action 'none'` (A5, A6) |
| 6. Backstop | `/sign-in`, scripts held | Fill both fields; `page.evaluate(() => document.querySelector('form')?.submit())` (fires no `submit` event, so L3 cannot see it) | No navigation, URL unchanged, a `securitypolicyviolation` with `violatedDirective` `form-action` recorded on the page (L1 alone) |

**Red first.** On `master` today, cases 1–4 must fail on assertion (i) or (ii), which proves the test reaches the defect. Case 5 must fail on `method="post"`. Case 6 navigates today (`form-action 'self'`). Commit the failing spec first. Then, in the same PR after the red-first case, close the `customers:227` gap: add a hydration wait after the reload at `customers.spec.ts:244` (DL-662 cites `:243`), as DL-285 sets (DL-662 (6)(b)). Keep every assertion.

**Component test for row 3.** CI servers run with e-mail off, so the forgot-password form is not drawn there. A component test renders `ForgotPasswordForm` and asserts the `GuardedForm` markup.

## 8. Risks and open questions

| ID | Risk or question | Owner | Mitigation or what is needed |
|----|------------------|-------|------------------------------|
| R-1 | L3's replay reads React state. If React 19.3 does not replay `onChange` for an input typed into or autofilled before hydration, or does it after the replay, the replayed submit sends stale values. Sign-in would show "enter your e-mail" beside a filled field, and the customer save would say "Nothing to save." (A8) | developer (check C-2); solution-architect if it fails | Cases 1–4 assert the typed value reaches the API. If C-2 fails, do not ship a replay that can send stale values: switch L3 to (b)'s fallback (GuardedForm holds the submit `Button` disabled, with the held look, until `markFormLive`) and tell the architect the same day |
| R-2 | Hydration never completes (a script fails to load), so the held look stays and the press is never sent | ux-expert | The same holds for the early-intent buttons today. The route-load error states (`first-open-failure.tsx`, `route-load-error.tsx`) cover a failed chunk. Q-2 asks whether a time-bound notice is wanted. It is not required by A2: the press is visibly held, not silently lost |
| R-3 | A host or proxy drops the CSP header (the H1 managed host, the Railway edge, a reverse proxy at go-live), so L1 is absent | solution-architect | L2 still keeps values out of the URL. Add "the page CSP carries `form-action 'none'`" to the H1 day-1 header check (`h1-day1-readiness.md`) at the G8 records pass |
| R-4 | What a page route answers to a native urlencoded POST is unverified (C-1). It is reached only if L1 and L3 both fail | developer (check C-1) | Values are in the body either way, not the URL. Record the answer in the PR |
| R-5 | Addresses with field values may **already** be in the Railway preview's HTTP logs and in test browsers' history, from presses before hydration before this fix | delivery lead (DL-662 (6) "for information") | A person searches the preview's request paths for `/sign-in?`, `password=`, `phone=`. If any is found, rotate the passwords concerned. The architect cannot reach those logs |
| R-6 | The lint selector misses an exotic construction (a third-party component that renders `<form>`, or `cloneElement`) | developer | E2E case 5 sweeps the server HTML. L1 blocks any native submission whatever drew it |
| R-7 | A press in the window after React listens but before `markFormLive` is handled twice | developer | `takeHeldSubmit` is take-once and is called by both `onSubmit` and the effect (section 4.1). Covered by the guarded-form unit test (A7) |
| R-8 | `proxy.ts:70` copies `pathname + search` into the return-path header, and a signed-out request is redirected with its query in `returnTo` (`:107`), so a leaked query spreads | none: closed by the fix | With L1 to L3 no field reaches `search`. Recorded so the §9 item 2 reviewer sees it was considered |
| Q-1 | Does master accept L3's replay as "honoured", and the rule 11 held look during the wait as "visibly held"? | master | In the §9 item 2 review of the PR |
| Q-2 | Confirm that the held look of a submit button is UX 7.3.1 rule 11 with no new copy (A10), and say whether a screen-reader announcement or a time-bound notice is wanted while it is held (R-2) | ux-expert | Before the PR merges. If new copy is wanted, it is a follow-up, not a blocker |
| Q-3 | Does this need an ADR? The architect's view is no: it adds no container, dependency or trust boundary, and it is cheap to reverse. It is recorded here and goes into architecture sections 8 and 10 at the G8 records pass. If master wants one, it is ADR-024 (ADR-022 and ADR-023 are reserved) | master | |

## 9. Checks the developer must make (where context7 had no answer)

All of these run in CI. Results go in the PR description's Dev Record.

- **C-1. A native POST to a page.** On the production build that CI serves (`next start`), a `request.post('/sign-in', { form: { email: 'x@example.invalid', password: 'Invented-1!' } })`, with no action header. Record the status (200 render, 405 or 500), and confirm the server log line holds no body field.
- **C-2. Values typed before hydration reach state before the replay.** This is cases 1, 3 and 4's "after release" assertions on the API request's contents. If any fails, apply R-1's fallback, not a sleep.
- **C-3. `requestSubmit(submitter)`.** The replay runs constraint validation and the form's `onSubmit` once, at three widths in Chromium (the only engine in the suite). Current Safari and Firefox also support `requestSubmit`. The developer confirms against the browser list the project supports, and the architect is told if any listed browser lacks it.
- **C-4. CSP `form-action 'none'`** breaks nothing. Every request in the suite is a `fetch` (`auth-client.ts` takes `fetch`; sign-out included), and next-auth's own routes keep `AUTH_ROUTE_CONTENT_SECURITY_POLICY`. A green full Stage 12 is the proof. The comment at `csp.ts:25` ("form posts to the portal only") is updated to say no native form posts at all.
- **C-5. The hash.** `EARLY_SUBMIT_SCRIPT_SOURCE` matches the rendered text (no whitespace added by the layout). The existing nonce and hash tests are extended to cover it, and a CSP violation in any E2E run is a failure.

## 10. Files the developer touches, size and order

| File | Change |
|------|--------|
| `src/lib/ui/early-submit.ts` (new) | Constants, `markFormLive`, `takeHeldSubmit` |
| `src/lib/ui/early-submit-script.ts` (new) | `EARLY_SUBMIT_SCRIPT` (ES5 text) |
| `src/lib/security/csp.ts` | `EARLY_SUBMIT_SCRIPT_SOURCE` in `scriptSources`; `form-action 'none'`; comment at `:25` |
| `src/app/layout.tsx` | Render `EARLY_SUBMIT_SCRIPT` as the first child of `<body>` |
| `src/components/shared/guarded-form.tsx` (new) | `GuardedForm` |
| The 30 files of section 5 (31 forms) | `<form` → `<GuardedForm`; row 11 passes `onSubmit={() => undefined}` |
| `eslint.config.mjs` | Two `BASE_SYNTAX` selectors; `NEXT_FORM_IMPORT` in the general block and `restrict()` |
| `tests/unit/early-submit.test.ts`, `tests/unit/guarded-form.test.tsx`, `tests/unit/lint/form-rule.test.ts` (new); `tests/unit/security-headers.test.ts` | Section 6 |
| `tests/e2e/pre-hydration-submit.spec.ts` (new), `tests/e2e/support/hold-app-scripts.ts` (new) | Section 7, red first |
| `tests/e2e/customers.spec.ts` | Hydration wait after the reload at `:244` (DL-285), after the red-first case |

**Size:** about 1 to 1.5 developer-days, plus the §9 item 2 combined review. The script, the lib and the component take about 3 h. The 31 mechanical swaps take about 1.5 h. Unit and lint tests take about 2 h. The E2E spec and helper take about 3 h. CI time comes on top.

**Order:**

1. The red-first E2E spec, committed failing.
2. The lib, the script, the CSP change and the component, with their unit tests.
3. The swaps and the lint rule. The lint rule goes in the same commit as the last swap, so the tree is never red on lint.
4. The `customers:227` wait.
5. Full CI green at three widths.
6. The §9 item 2 review.

None of this touches `route-manifest.ts`, any route handler, any schema or the database.
