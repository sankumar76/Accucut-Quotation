# Review Report — AQP-572 (DEF-205) — Combined security and quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (the one combined security-and-quality review of CLAUDE.md section 9 item 2, held on master's DL-663) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-572-pre-hydration-form-submit` (PR #1048, draft), merge base `033b7f40` |
| Commit reviewed | **`f5517deca3fb291fad8a9ad8b58f5eaefd4d9cfc`** (7 commits, 47 files, from the red-first `a9e3f6bd` to `f5517dec`) |
| Date | 2026-12-08 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major finding. Five Minor findings, none of which opens a way for a field value to reach a URL. One of them (QLT-01) needs **master's word**, because a proof that DL-663 named is not built as written. |

## Summary

The PR does what DL-662 (6) and DL-663 ask, using the fallback that DL-663 pre-accepted. There are three layers. L1 is CSP `form-action 'none'`. L2 is `method="post"` with no `action`, drawn by one `GuardedForm`. L3 is the submit control drawn disabled in the server HTML until hydration, through `FormHeldContext` and `SubmitButton`. On hydration, `pullBrowserValuesIntoState` moves the text typed or autofilled before hydration into React state, so one press sends what is on screen. All 31 forms on the architect's list go through `GuardedForm`, and all 31 submit buttons go through `SubmitButton`. `git grep '<form' src` finds only `guarded-form.tsx` and two comments. No inline script, hash or `layout.tsx` change was added.

I read the hydrated flag and the pull against React 19.3.1's behaviour. They are correct for every case in the brief:
- A form mounted on the client (every dialog, the lazily loaded part form) starts enabled and pulls nothing.
- StrictMode's double effect and a remount pull at most once.
- A value changed after hydration is not overwritten.
- `select` and `textarea` are handled.
- A password manager that fills after hydration goes through React's own `onChange`, as before.

The red-first spec proves A1, A2 (as the fallback's held look) and C-2 at three widths on attempt 1. Its assertion of **zero** CSP violations in cases 1 to 4 proves L3 on its own, apart from L1. That is good test design.

The Minor findings are all small:
- The suite-wide "a CSP violation fails any E2E" proof (C-5 as DL-663 wrote it) is not built, and the Dev Record reports C-5 as passed (QLT-01).
- The lint guard misses a lower-case native submit button, and `SubmitButton` still accepts `formMethod` and `formAction` (QLT-02).
- A `finally` is missing, so a throw in the pull would leave the submit stuck disabled (QLT-03).
- The UX ruling's F-4 proof test is missing (QLT-04).
- Case 5 skips two of the note's pages, one of which (reset password) is a Critical row (QLT-05).

The four flaky `estimate-form` cases have DEF-085's exact signature, and nothing in the diff can reach them (QLT-06).

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 5 |
| Info | 6 |

## Checks Run

| Check | Command / source | Result |
|-------|------------------|--------|
| Diff and files read at the head | `gh pr diff 1048`, `git show origin/fix/AQP-572-pre-hydration-form-submit:<path>` for every new file and every changed test | Done. Line numbers below are on `f5517dec` |
| Rulings and design read | `decision-log.md` DL-662, DL-663; `04-architecture/pre-hydration-form-submit-2026-12-08.md`; `adr/ADR-024`; `03-ux/pre-hydration-submit-held-state-2026-12-08.md` (H-1 to H-7, F-1 to F-7); DEF-205; Jira AQP-572 (ACs) | Done |
| Form sweep | `git grep -nE "<form([ >]\|$)" <head> -- src`; counts of `<GuardedForm` and `<SubmitButton` | Bare `<form>`: only `guarded-form.tsx:46`. Two comment hits (`field-ids.ts:9`, `leave-guard.ts:108`). **31** `GuardedForm`s in 30 files, **31** `SubmitButton`s, **0** `<Button type="submit">` outside `submit-button.tsx` |
| Other submit paths | `git grep` for `formAction`, `formMethod`, `requestSubmit`, `.submit()`, `createElement('form')`, `next/form`, `form=`, a native `<button`, `type="submit"` in `src`; `<form` outside `src`, `tests` and `docs` | None that submits a form. `checkpoints-screen.tsx:106` is a hook's `save.submit()`. The native `<button>`s (`error.tsx:28`, `account-trigger.tsx:46`, `parts-tree-list.tsx:77`) are in no form. No form outside `src` |
| Stray file | `gh pr view 1048 --json files`; `git ls-tree` of `src/components/ui` | `src/components/ui/button-variants.body` is **not** in the PR or on the branch |
| CI green run | `gh run view 48126252465`, all jobs' logs read (`gh api --allow-escape-sequences …/jobs/<id>/logs`) | Head `f5517dec`, **success**. Stages 1 to 11b: `eslint .` and `tsc --noEmit` clean. Vitest 609 files / 13,172 tests, then 790 / 19,092. The new `form-rule` (16), `pull-form-values` (9), `guarded-form` (7), `guarded-form-markup` (2) and `security-headers` (44) tests pass. Changed-coverage check passes. Stage 12: shard 1 730 passed, shard 2 717, shard 3 744, shard 4 714 passed and **4 flaky** (QLT-06) |
| New spec at three widths | shard logs | All 7 tests (cases 1 to 6 and C-1) pass on **attempt 1** at mobile, tablet and desktop. `customers.spec.ts:227` passes at mobile, tablet and desktop. `checkpoints.spec.ts:122` (Save enabled) passes at three widths |
| C-1 | shard logs | `C-1: a native urlencoded POST to /sign-in answered 200` at all three widths |
| Red-first run | Dev Record; run 48107680278 | Not re-read in full. The developer reports all six cases red on the defect. The red commit `a9e3f6bd` is first in the branch history |
| Local unit run | not run | Not run. The PC is short of memory (DL-629), this worktree is the docs branch, and CI ran the whole unit and integration set green on the reviewed head |

## Findings

| ID | Severity | File:line | Rule / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------|-------|--------|---------------|
| QLT-01 | Minor (**for master**) | `tests/e2e/pre-hydration-submit.spec.ts:43`; PR body, C-5 row | DL-663 (CSP): "C-4 (a full Stage 12 green at three widths, with a CSP violation in any E2E run counted as a failure, C-5)" | No suite-wide guard fails an E2E run on a `securitypolicyviolation`. `git grep securitypolicyviolation tests/e2e playwright.config.ts` finds only this spec. Only cases 1 to 4 (zero violations) and case 6 (one expected) check violations. The Dev Record says "C-5 … Passed" and redefines it to those cases without calling it a deviation | Low technical risk. A flow that `form-action 'none'` silently broke would pass Stage 12 if its test does not assert the outcome. The static evidence I checked says no such flow exists: no `.submit()`, `formAction` or `requestSubmit` in `src`, every form is a `GuardedForm` that calls `preventDefault`, and lint bans a bare form. The issue is the record: a named proof is reported as met when it is not | Either (a) **master accepts the substitute evidence above** (my recommendation, given the cost: a real suite-wide guard needs a shared `test.extend` fixture imported by about 100 spec files), or (b) master orders the fixture as a follow-up. In both cases the developer corrects the C-5 row of the Dev Record to say what was run |
| QLT-02 | Minor | `eslint.config.mjs:168`; `src/components/shared/submit-button.tsx:10` | ADR-024 / note section 6 (guard against regression); DL-663 (d) | The submit selector matches only `<Button type="submit">` with a literal string. It does not refuse: a native `<button type="submit">`, a native `<button>` with no `type` (a submit button inside a form), `<input type="submit">` or `type="image"`, or `<Button type={'submit'}>`. `SubmitButtonProps` also keeps `formAction`, `formMethod`, `formEncType`, `formTarget` and `form`. A `formMethod="get"` overrides the form's `post`, and `form="<id>"` ties the button to a form whose `FormHeldContext` it does not read. The PR body's claim "a submit button cannot be drawn that is not held" is therefore too strong | No URL leak today: no such construct exists in `src` (sweep above), and L1 refuses any native submission. A future submit drawn one of these ways would not be held. A press before hydration would then be swallowed by the CSP with no sign, which is A2's "silently lost". With a host that drops the header (R-3), `formMethod="get"` would also undo L2 | Add selectors `JSXOpeningElement[name.name='button']:not(:has(JSXAttribute[name.name='type'][value.value='button']))` and `JSXOpeningElement[name.name='input']:has(JSXAttribute[name.name='type'][value.value=/^(submit\|image)$/])`, plus a `JSXAttribute[name.name=/^form(Action\|Method\|EncType\|Target)$/]` ban. Narrow `SubmitButtonProps` with `Omit<…, 'type' \| 'asChild' \| 'form' \| 'formAction' \| 'formMethod' \| 'formEncType' \| 'formTarget'>`. Plant each in `form-rule.test.ts`. Test that would catch it: a planted `<button type="submit">` in `COMPONENT` must fail lint |
| QLT-03 | Minor | `src/components/shared/guarded-form.tsx:37-40` | Robustness (coding standards section 4); UX F-1 (no stuck control) | `setHeld(false)` runs only if `pullBrowserValuesIntoState` returns normally. React reports `onChange` errors itself, so a throw needs a DOM or prototype oddity. If it does throw, every submit button of that form stays **disabled for the life of the page**, with no message | Low likelihood, high cost when it happens. On sign-in, a person could not sign in until they reload, and could not tell why | `const timer = setTimeout(() => { try { if (formRef.current !== null) pullBrowserValuesIntoState(formRef.current); } finally { setHeld(false); } }, 0);` Test: a unit test that stubs the pull to throw and asserts the context turns `false` (or an E2E with a field whose `value` setter throws) |
| QLT-04 | Minor | `tests/unit/guarded-form.test.ts:41-44` | UX ruling F-4: "the proof is a dialog test that its submit button was never `disabled`" | The code meets F-4. On a client mount, `useSyncExternalStore` uses `getSnapshot` (`false`), so `wasServerHtml` and `held` start `false` and the first paint is enabled. But no test proves it. Existing dialog E2E cases would not see a one-frame `disabled`, because Playwright's actionability check waits it out | No live defect. Without a test, a later edit (for example `useState(true)`, or a flag in an effect) would bring the one-frame disabled dialog button back, and with it Radix's focus landing elsewhere. Nothing would catch it | One E2E case: open a dialog with a `GuardedForm` (for example Add customer). Before the click, install a `MutationObserver` init script that records any `[role=dialog] button[type=submit][disabled]` added while not `loading`. Assert the record is empty |
| QLT-05 | Minor | `tests/e2e/pre-hydration-submit.spec.ts:192` | Note section 7, case 5 ("sign-in, account, a customer, checkpoints, settings, assign, **reassign**, queue, a **valid reset link** if a helper makes one"); DL-663 (e) | Case 5 sweeps 7 pages. It leaves out `/assign?task=<id>` (row 9, reassign) and the reset-password page (row 2, **Critical**: two password fields). `guarded-form-markup.test.ts` covers rows 3 and 4 but not row 2. Row 2 is protected only by lint and the generic `GuardedForm` unit test | No live defect: `reset-password-form.tsx` is a `GuardedForm` with a `SubmitButton` (diff checked). But the one Critical row with passwords in a server-drawn form has no check of its own HTML | Add `/assign?task=<id>` to `authenticated` (with a task made for the case). Add a component test for `ResetPasswordForm` like `guarded-form-markup.test.ts` row 3, or a reset-link helper for case 5 |
| QLT-06 | Info | `src/components/features/estimate-workspace/part-fields.tsx:214`; run 48126252465 shard 4 | DEF-085, DL-428 | The four flaky desktop cases are `estimate-form.spec.ts:445`, `:460`, `:476` and `:490`, not `:405` and `:422`. They are tests 5 to 8 of shard 4, the first four after set-up, run in parallel. Each failed in 18.6 s on `waiting for locator('form[data-part-form]')` … `element(s) not found` (`support/part-form.ts:97`) and passed on retry. That is DEF-085's recorded signature word for word ("the same four cold cases at the head of shard 4") | **Not plausibly caused by this diff.** The part form is loaded by a bare `import()` (ADR-016 E1; note row 11), so its `GuardedForm` mounts on the client: `wasServerHtml` is `false`, nothing is held and nothing is pulled. The diff adds only `method="post"`, `data-guarded-form`, a context provider and a `preventDefault` before the form's own. None of these can stop the element from being in the DOM. "Not found" means the lazy chunk or data had not arrived | None in this PR. QA counts DEF-085's signature on the first `master` push after the squash, as DL-428 already orders |
| QLT-07 | Info | `tests/unit/config-checkpoints-same-version.test.ts:162`; `tests/unit/tasks/assign-screen.test.ts:55` | DL-663 (f) | Two unit assertions change. (1) "Save not `disabled`" becomes "the button is the same with and without the notice". The server HTML now draws every submit held, so the old line could not hold. The intent (the notice does not disable Save) is kept by the equality check, and the enabled button is asserted in the browser at `checkpoints.spec.ts:138`, green at three widths. (2) "no `disabled=\"\"><`" becomes "no `disabled` on an `input`, `select`, `textarea` or `output`". That excludes the held button and keeps the AC (the short name is an `output`, not a disabled input) | Not a loosening in effect. No time-out, retry or wait was changed anywhere. `customers.spec.ts` gains only `waitUntilHydrated(page, 'main form', 'onSubmit')` after the reload | None |
| QLT-08 | Info | `src/lib/ui/pull-form-values.ts:50-61` | A3, DL-663 (i) | Behaviour notes, all acceptable. (a) The pull also takes values that the **browser restored** on a reload or a cross-document back (Firefox restores on reload) into state. The form can then be dirty at load, and the leave guard would ask. Before this PR, screen and state disagreed silently, so this is the more correct result ("the values on screen"). (b) Writing `value` moves the caret to the end of a field that has focus. This only matters if someone is typing mid-text at the moment of hydration. (c) Checkboxes and radios are not pulled. That is accurate: in these forms they are Radix controls, which do nothing before React runs. (d) Chrome's on-load credential autofill can show a password that `value` does not expose until the first user gesture. That caveat existed before this PR for any controlled React form, and nothing here changes it | No action needed. Recorded so QA's device pass at G8 knows what it may see |
| QLT-09 | Info | `tests/e2e/pre-hydration-submit.spec.ts:220-229` | DL-663 C-1 ("if the answer is a 500, or if the server log holds a body field, it comes to master") | The answer is 200 at three widths, not 500. The server log was not read. `src/proxy.ts` and the instrumentation read no request body (`git grep` for `.text()`, `.formData()`, `.json()` and `.body` finds none). A POST to a page without a `Next-Action` header is rendered as a page, and its body is not read | Nothing comes to master on C-1 | None |
| QLT-10 | Info | ADR-024; note sections 2.1, 3 (A5), 4; UX ruling sections 1.1 and 1.2 | Issues for other roles | The shipped design is the pre-accepted fallback with a value pull, and the marker is `data-guarded-form`. ADR-024, the note (L3 replay, `data-early-submit`, `early-submit*.ts`) and UX H-1 to H-7 still describe the replay. F-1 and F-2 are met: plain `disabled`, no `aria-disabled`, no `loading` or `aria-busy` while held (`submit-button.tsx:22`, `button.tsx`). F-5 and F-7 are as accepted. H-2 to H-6 do not apply | Records drift if this is not noted | solution-architect: an ADR-024 "as built" line (fallback plus `pullBrowserValuesIntoState`, marker name, no script or hash). ux-expert: the spec sentence of ruling 1.3 should describe the fallback, not the replay |
| QLT-11 | Info | `src/lib/security/csp.ts:87`; `tests/e2e/pre-hydration-submit.spec.ts:38-44` | — | Done well. The layers fail independently. The CSP comment states the "no native post" evidence that DL-663 asked for. Type-level `@ts-expect-error` tests refuse `action`, `method`, `encType` and `target`. The spec asserts the **request contents** (C-2) with no sleeps. Its "zero violations" check while scripts are held proves the disabled default button stopped the press before L1 had to | — | — |

<details><summary>Detailed notes and code suggestions</summary>

### QLT-03
**Current** (`guarded-form.tsx:37-40`)
```tsx
const timer = setTimeout(() => {
  if (formRef.current !== null) pullBrowserValuesIntoState(formRef.current);
  setHeld(false);
}, 0);
```
**Suggested**
```tsx
const timer = setTimeout(() => {
  try {
    if (formRef.current !== null) pullBrowserValuesIntoState(formRef.current);
  } finally {
    setHeld(false); // never leave a form's submit disabled for the life of the page
  }
}, 0);
```

### QLT-02
**Suggested additions to `FORM_SYNTAX`**
```js
{ selector: "JSXOpeningElement[name.name='button']:not(:has(JSXAttribute[name.name='type'][value.value='button']))", message: SUBMIT_MESSAGE },
{ selector: "JSXOpeningElement[name.name='input']:has(JSXAttribute[name.name='type'][value.value=/^(submit|image)$/])", message: SUBMIT_MESSAGE },
{ selector: "JSXOpeningElement[name.name='Button']:has(JSXAttribute[name.name='type'] > JSXExpressionContainer)", message: SUBMIT_MESSAGE },
{ selector: "JSXAttribute[name.name=/^form(Action|Method|EncType|Target)$/]", message: GUARDED_FORM_MESSAGE },
```
The four native `<button type="button">`s in `src` (`error.tsx:28`, `account-trigger.tsx:46`, `parts-tree-list.tsx:77`, `button.tsx:93`, the last with `type={type ?? 'button'}`) need a check first. `button.tsx` would take a disable line naming the rule, as `submit-button.tsx` does.

### Correctness of the hydrated flag and the pull (the brief's questions)

| Question | Answer | Why (code read at `f5517dec`; React 19.3.1 behaviour) |
|----------|--------|--------------------------------------------------|
| Can the pull overwrite a value changed after hydration? | No | A change after hydration goes through React's `onChange`. React then syncs `defaultValue` to the controlled value (attribute syncing is on by default), so `planText` finds `value === defaultValue` and plans nothing. The one exception is a focused `type="number"` input, which React does not sync. There the pull dispatches the same value again, which is harmless |
| Can it fire for a form drawn after hydration? Is a dialog ever disabled for a frame? | No | `useSyncExternalStore(…, () => false, () => true)`: `getServerSnapshot` is used only for the server render and the hydration render. A client mount reads `getSnapshot` = `false`, so `useState(false)` and the effect return at once (`:34`). Test gap: QLT-04 |
| Double fire under StrictMode or a remount? | No | StrictMode: effect, cleanup (`clearTimeout`), effect: one timer. A remount is a client mount (`wasServerHtml` false). If an Activity or Suspense hide-and-show re-runs the effect, the second pull finds nothing changed (row 1) |
| `select` and `textarea`? | Yes | `TEXTAREA` takes the text path, with the native setter from `HTMLTextAreaElement.prototype`. `SELECT` re-applies `selected` after the earlier re-renders and dispatches `change`. React's change plugin does not compare trackers for a select. Radix's hidden native select also listens to `change`. A select pull is unit-tested only, with no browser case |
| Password managers that fill after hydration | Unchanged | They dispatch `input` and `change`, which React handles as before. Autofill **before** hydration is what `fill()` with scripts held models in cases 1 to 4 (green) |
| Hydrated flag on client-side navigation; stuck disabled? | Correct; stuck only on a throw | A client navigation mounts new forms on the client, so they are never held. Server-HTML forms are released by the timer. The only stuck path is a throw before `setHeld(false)` (QLT-03) |
| Plan-then-apply | Correct | Each `input` dispatch is a discrete event, so React flushes it synchronously. The next control's DOM is reset to state before it is applied, and the plan keeps the typed text (CI run 48120171666 showed the bug; the unit test at `pull-form-values.test.ts:133` models it) |

### Security: every path a value could take to a URL

| Path | Before hydration | After hydration |
|------|------------------|-----------------|
| Click on the submit | Disabled: no submission (L3). If a browser ignored that: L1 refuses it; failing L1, L2 sends a body | `GuardedForm` calls `preventDefault`, and the caller's `fetch` runs |
| Enter in a field (form with a `SubmitButton`) | The default button is disabled, so implicit submission does nothing (HTML standard) | As above |
| Enter (queue filter or part form, no submit button) | A single blocking field submits natively: L1 refuses, L2 sends a body with no named field. Several blocking fields: no submission. The part form is not in the server HTML | `preventDefault` |
| `form.submit()` (no event) | L1 refuses it (case 6 green) | Not called anywhere in `src` |
| `requestSubmit()`, `formAction`, `formMethod` | Not used in `src`. QLT-02 hardens the props | Same |
| A form not drawn by `GuardedForm` | Lint (`<form>`, `createElement('form')` both spellings, `next/form` static and `import()`), case 5 sweep, L1 | Same |
| Auth routes' own CSP | `AUTH_ROUTE_CONTENT_SECURITY_POLICY` (`csp.ts:63`) is unchanged and is not the page policy. Sign-in and sign-out are `fetch` | — |

`form-action 'none'` breaks nothing that I could find. All 31 forms submit by `fetch`. No link, download or redirect is governed by `form-action`. Stage 12 is green at three widths (with QLT-01's caveat on how strong that proof is).

### Accessibility (UX ruling)
- Plain disabled look. `SubmitButton` passes `disabled={held || disabled === true}`. `aria-busy` and the spinner appear only with `loading` (`button.tsx`). There is no `aria-disabled`. F-1 and F-2: **PASS**.
- No layout shift: same component, same classes apart from `disabled:`. F-5: **PASS**.
- F-4: **PASS** in the code, with the test missing (QLT-04).
- The screen-reader announcement (ruling section 2, and F-3's optional `aria-describedby`) is a follow-up, not a blocker (DL-663).

</details>

## Master's checklist (DL-663)

| Item | Result | Evidence |
|------|--------|----------|
| **(a)** Q-1 conditions, adapted to the fallback | **PASS** | **Values reach the request (C-2 intent):** cases 1, 3 and 4 assert the API request body carries the typed values: email and password; current and new password; phone and address. Green on attempt 1 at three widths. **One press, one request:** cases 1 to 4 press twice (and Enter) before release and once after. They assert exactly one `POST /api/auth/callback/credentials`, `POST /api/v1/account/password` or `PATCH /api/v1/customers/<id>`. **Nothing in storage, URL or cookie:** `pull-form-values.ts` only reads `value`, `defaultValue` and `selected`, and writes back to the same control. `GuardedForm` keeps `held` in React state. No `localStorage`, `sessionStorage`, `document.cookie` or `history` call in either file. `expectNoFieldInAnyAddress` checks every request and navigation URL in three spellings. **Scope is GuardedForm only:** only `GuardedForm` calls the pull and provides `FormHeldContext`. A client-mounted form neither holds nor pulls (correctness table). Validation runs as for a live press: the caller's own `onSubmit` runs on the one press after hydration |
| **(b)** CSP diff, C-4, C-5 | **PASS, with QLT-01** | The diff is one directive (`csp.ts:87`, `'self'` → `'none'`) plus the comment at `:22-27`, which carries the "no native post" evidence. `security-headers.test.ts:65` pins it. C-4: Stage 12 green at three widths. Case 5 asserts `form-action 'none'` on 7 pages. Case 6 shows a `form-action` violation and no navigation. C-5: zero violations asserted in cases 1 to 4. **The suite-wide "violation fails any run" is not built (QLT-01, for master)** |
| **(c)** Inline script | **PASS** | No inline script was added. `src/app/layout.tsx` is not in the diff. `scriptSources` in `csp.ts` is unchanged (`EARLY_INTENT_SCRIPT_SOURCE` and `TAB_SIGNED_IN_MARK_SCRIPT_SOURCE` only). No hash change |
| **(d)** Lint rule and unit tests | **PASS, with QLT-02** | `FORM_SYNTAX` (`eslint.config.mjs:154-172`) is in `restrict()`, which the `**/*` block (`:290`) applies to every file except `tests/**` and `transaction.ts`. `NEXT_FORM_IMPORT` is in the general block and in `restrict()`. `form-rule.test.ts` plants each banned form: bare `<form>` in a component, a page and a lib file; `<form method="post">`; `React.createElement('form')`; `createElement('form')`; `import … from 'next/form'` in a component and a page; `import('next/form')`; `<Button type="submit">` twice. It also has pass cases for `GuardedForm`, `SubmitButton` and a test file. 16 tests green in CI. Gaps: QLT-02 |
| **(e)** All 31 forms through GuardedForm; case-5 sweep | **PASS, with QLT-05** | 31 `<GuardedForm` in the 30 files of the note's list, and 0 bare `<form>` (sweep above). Every row's diff is the mechanical swap plus `SubmitButton`. `part-fields.tsx:214` keeps `data-part-form`, `aria-busy` and `onKeyDown`. Case 5 passes at three widths on 7 pages. `/assign?task=` and the reset-password page are missing (QLT-05) |
| **(f)** Nothing loosened; `customers:227` gains only a hydration wait | **PASS** | `customers.spec.ts`: +2 lines, a comment and `waitUntilHydrated(page, 'main form', 'onSubmit')` after the reload. No time-out, retry, `expect` time-out or `test.slow` change anywhere in the diff. The two unit assertion changes keep their intent (QLT-07) |
| **(g)** No secrets or real data | **PASS** | Invented data only: `example.invalid` and `example.test` addresses, `+99 555 0199`, `1 Invented Road`, per-run `Invented-<hex>-9!` passwords, and the harness's `E2E_PASSWORD` (`support/auth.ts:30`, `HARNESS_PASSWORD`). A grep of the added lines for real domains, keys, tokens and private keys finds nothing. The CI secret scan (gitleaks) ran in Stages 1 to 11b |

## AC conformance (Jira AQP-572)

| AC | Implemented in | Tested by | Result |
|----|----------------|-----------|--------|
| AC-1: no field value in a URL by any submission path, before or after hydration | L1 `csp.ts:87`; L2 `guarded-form.tsx:46-50`; L3 `submit-button.tsx:22` with `form-held-context.ts`; lint `eslint.config.mjs:154-200` | E2E cases 1 to 4 (assertions A1 and A2 before release), 5 (HTML and header), 6 (backstop); `guarded-form.test.ts` (markup, types); `form-rule.test.ts` | **Met** |
| AC-2: a press before hydration is honoured or visibly held, never silently lost or misleading | Fallback (DL-663 pre-accepted): disabled in the server HTML, the plain disabled look (UX F-2); queue filter by L1 (DL-663 accepted) | Cases 1, 3 and 4 `toBeDisabled()` before release, `toBeEnabled()` after; zero CSP violations, so nothing was swallowed | **Met** as DL-663 defines it (QLT-02 is the future-regression gap) |
| AC-3: password-manager autofill keeps working | Fields unchanged (name, id, type, `autocomplete`); `pullBrowserValuesIntoState` takes values filled before hydration into state | `guarded-form-markup.test.ts` (names and `autoComplete`); cases 1 and 3 (values filled before hydration are sent) | **Met.** UX F-5 accepted: an auto-submit in the held window is not taken |
| Route (b): red-first E2E, then every listed form, then the `customers:227` wait | `a9e3f6bd` red, then fixes, then `ca584e3b` wait | Run 48107680278 (red, per Dev Record), run 48126252465 (green) | **Met** |
| Route (c): §9 (2) combined review | This report | — | **Done** |

## Issues for other roles
- **master:** QLT-01. Accept the substitute evidence for C-5's suite-wide clause, or order the fixture as a follow-up.
- **developer:** QLT-02 to QLT-05 for the hardening window (QLT-03 is one line and can go in before the squash), and the C-5 row of the Dev Record.
- **solution-architect:** QLT-10. ADR-024 and the note "as built".
- **ux-expert:** QLT-10. The ruling 1.3 spec sentence describes the replay, not the shipped fallback.
- **qa-engineer:** QLT-06. Count DEF-085's signature on the first `master` push after the squash. QLT-08 for the G8 device pass.
