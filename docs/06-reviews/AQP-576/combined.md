# AQP-576: diff check of #1056 (DEF-208, DL-669 (2), DL-670 (3) term (b))

| Item | Value |
|---|---|
| PR | #1056, `fix/AQP-576-held-button-fade`, head `d202bca7` (2 commits: red `6fee5189`, fix `d202bca7`), base `master` |
| Reviewer | reviewer-quality, short diff check (not a full review), 2026-12-09 |
| Rules | DL-669 (2) route (a); DL-670 (3) term (b); CLAUDE.md §9 |
| Red-first run | 48205554716, head `6fee5189`, `failure`: all six new cases failed on attempt 1 and on retry at three widths (12 `✘` lines), with `no colour transition runs on the released submit button` (`held-button-fade.spec.ts:68`) and axe `color-contrast`. The spec is byte-identical between red and green (`git diff 6fee5189 d202bca7` touches only `submit-button.tsx` and the unit test). |
| Green run | 48210488520, head `d202bca7`, `pull_request`, `success`; all 6 jobs `success`. The six `held-button-fade` cases are `✓` attempt 1 at three widths (no `✘` line). `pre-hydration-submit`: 21 `✓`, 0 `✘`. 0 `Test timeout of` lines. 2 flaky lines, neither in this PR's files (QLT-04). |
| **Verdict** | **APPROVE WITH COMMENTS** (single-token identity, so submitted as COMMENT). **0 Blocker, 0 Critical, 0 Major**, 1 Minor, 3 Info. DL-670 (3) term (b) is met. |

## Checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1a | rAF handles cancelled on unmount and on re-hold | **MET** | `submit-button.tsx:33-36`: the cleanup cancels `first` and the latest `second` (a `let` read by the closure; `cancelAnimationFrame(0)` is a no-op). Deps `[held, settled]`: a change of `held` back to `true` runs the cleanup, then returns at `:28`. `GuardedForm` never re-holds (`setHeld(false)` only, `guarded-form.tsx:35-41`). |
| 1b | StrictMode double effect | **SAFE** | On mount `held` is `true` (server) or `settled` is `true` (client), so both StrictMode runs return at `:28`. If it ever double-ran with frames pending, the first cleanup cancels both handles and the second run schedules afresh: one `setSettled(true)`. |
| 1c | Client-drawn button unchanged | **MET** | `useState(!held)` (`:26`): `held` is `false` for a form mounted by the client (`wasServerHtml` false) and outside any form, so `settled` starts `true`, the effect returns at once, and `cn(undefined, className)` is the old class list. Hydration: server and hydration render both read `held = true`, `settled = false`, so the class lists match (no mismatch). |
| 1d | Can `transition-none` stick for the page's life | **NO** | It is removed two frames after `held` turns `false`. It stays only while the form is held (the button is then disabled anyway) or while rAF is paused in a hidden tab (QLT-03: it settles two frames after the tab is shown). `cn` is `tailwind-merge`: `transition-none` replaces the base `transition-colors` while unsettled; `active:transition-none` and `enabled:aria-busy:transition-none` keep their own variants. After settling, the `Button` classes are exactly as before. Gap: no test proves the removal (QLT-01). |
| 2a | Button stays disabled while held | **MET** | `disabled={held \|\| disabled === true}` (`:40`) is unchanged. Unit A2 (`guarded-form.test.ts:36-39`) unchanged and green; `pre-hydration-submit` 21/21 attempt 1. |
| 2b | `formMethod`, `formAction` not newly exposed | **MET** | `SubmitButtonProps` (`:11`) is unchanged; only `className` is newly destructured and is passed back through `cn`. `GuardedForm` and `form-held-context.ts` are unchanged. |
| 2c | No inline script, no CSP change | **MET** | Three files in the diff; no `script`, `dangerouslySetInnerHTML`, `csp.ts`, `next.config` or header change. The e2e's `CSSStyleSheet` is test-side only. |
| 3a | Red-first spec deterministic, axe untouched | **MET** | The fade is stretched to 5 s (duration only, so `transition-property: none` stays none) before release, and any running submit-button transition is paused at 2.5 s before the scan: the window is forced, not timed. `expectNoAxeViolations` is called with no options; `tests/e2e/support/design-system.ts` is not in the diff, so every rule, tag and the whole-page scope are unchanged. |
| 3b | No time-out, retry or `slow()` change | **MET** | None in the spec; no config file in the diff. |
| 3c | Unit test covers release, unmount, client mount | **PARTLY** | `guarded-form.test.ts:41-47` covers the server-held class, a plain `Button`, a `SubmitButton` outside a form, and the `className` merge. The unit suite runs in `environment: 'node'` with `renderToStaticMarkup` and has no DOM renderer, so effects (release, unmount) and a client mount inside a `GuardedForm` cannot run there without a new dependency. Release is covered by the e2e (no transition runs); settling and unmount are covered by code reading only (QLT-01). |
| 4 | Scope | **MET** | `submit-button.tsx` (+21/-3), `tests/unit/guarded-form.test.ts` (+8), `tests/e2e/held-button-fade.spec.ts` (new, +83). `button.tsx` and its variants unchanged. Nothing outside DEF-208. |

## Findings

| ID | Severity | File:line | Issue | Impact | Fix | Test that catches it |
|---|---|---|---|---|---|---|
| QLT-01 | Minor | `tests/e2e/held-button-fade.spec.ts:70`, `:81` | No test proves that `transition-none` is removed after release. A future change that left it on (a broken effect, a wrong dep) would pass all six cases, the unit test and axe. | If it regressed: no hover or press-release fade on any server-drawn submit button for the page's life (cosmetic, UX 7.3.1). Not a defect today (check 1d). | After the scan in both cases: `await expect(page.locator(SUBMIT), 'the Button transitions are back').not.toHaveClass(/(^\|\s)transition-none(\s\|$)/);` | This assertion itself. Hardening window or before the squash, at the developer's choice. |
| QLT-02 | Info | `src/components/shared/submit-button.tsx:40` | `cn(settled ? undefined : 'transition-none', className)` lets a caller's `transition-*` class override `transition-none` (tailwind-merge keeps the later). No caller passes one today (all ~20 `<SubmitButton` uses checked). | None today. | Optional: `cn(className, settled ? undefined : 'transition-none')`. | The unit test with `className: 'transition-all'` expecting `transition-none`. |
| QLT-03 | Info | `submit-button.tsx:30-31` | rAF does not run in a hidden tab, so a page opened in the background keeps `transition-none` until it is shown, then settles two frames later. | None: intended, and not "stuck". | None. | n/a |
| QLT-04 | Info | run 48210488520 shard 1 | Two flaky lines: `estimate-leave-loading.spec.ts:281` [mobile] and `lead-warning.spec.ts:198` [mobile]. Neither is in this PR's files nor an axe `color-contrast` line on a `GuardedForm` submit button. | None for #1056. | QA places them on their DEFs. | n/a |

## Notes for the squash

- This check covers head `d202bca7`. DL-641's update-branch (after #1040) makes a new head. If that update is merge-only (the PR's own diff is still these three files), this check carries over; terms (a) and (c) of DL-670 (3) are read on that run.
- Unit tests were not run locally: the records worktree is not on the PR head and must not be reset. Their result is from CI (`Stages 1 to 11b`, `success`).
