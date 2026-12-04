# Review Report — AQP-536 (DEF-170) — Combined security and quality, narrow (CLAUDE.md §9 (2), DL-543 (5))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (the reviewer who read #926; narrow combined review: Unlock is an approval action, DL-537 (5)) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-536-unlock-stale-focus` (PR #930, Refs #928) |
| Commit reviewed | `257f9c1f` (base `7ae8dce1`, which includes #926; 0 behind) |
| Date | 2026-12-04 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary
A one-line fix in the Unlock branch of the button's unmount cleanup. When the Unlock button leaves the page after a press, focus goes to `#review-unlocked-notice` if it is drawn. Otherwise it goes to the SCR-06 order from #926 (Ignored, Quoted, Approved, cleared, Unlocked), and then to the `h1`. A good unlock is unchanged, and the Send back path behaves exactly as before. No request, route, service, step-up or `router.refresh()` change. All four DL-543 (5) confirmations hold. Stage 11b `/estimates/[code]` is 194,035 B, at or below 194,100 B. The red-first run failed only the two new cases, at all three widths. There is no Blocker, Critical or Major finding. QLT-01 from AQP-534 (Minor, after G8) now applies to the Unlock branch too.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 (QLT-01, carried from AQP-534, wider scope) |
| Info | 2 |

## The four confirmations (DL-543 (5))
| # | Confirmation | Result | Evidence |
|---|---|---|---|
| 1 | A good unlock still focuses `#review-unlocked-notice` | **CONFIRMED** | `unlock-button.tsx:61` now reads `((sendBack === true ? null : document.getElementById(UNLOCKED_NOTICE_ID)) ?? sendBackFocusTarget())?.focus()`. For Unlock (`sendBack` not `true`), the unlocked notice is looked up first, and `??` falls through only when it is `null`. After a good unlock the redraw is a Draft carrying the approval's unlock, so `UnlockedNotice` draws `#review-unlocked-notice` (`unlocked-notice.tsx`, `unlock !== null && isDraft`) and it wins, as before. `onUnlocked`, `onStale` and `onCloseAutoFocus` (`:91-105`) are not in the diff. The existing good-unlock focus assertions in `unlock.spec.ts` are unchanged (the only lines removed are 3 import lines). |
| 2 | The Send back branch is untouched | **CONFIRMED** | For `sendBack === true` the expression is `null ?? sendBackFocusTarget()`, which is exactly the #926 call `sendBackFocusTarget()`. `sendBackFocusTarget` (`:30-36`), `SEND_BACK_NOTICE_IDS` and `unlock-ids.ts` are not in the diff. |
| 3 | No request, route, service, step-up or `router.refresh()` change; nothing outside scope | **CONFIRMED** | `git diff 7ae8dce1..257f9c1f --stat`: `unlock-button.tsx` +1 −1 (line 61, the cleanup only) and `tests/e2e/unlock.spec.ts` +64 −3. No other file, and no other `src/` line. `refresh` (`:66`), the dialog's props and `unlock-dialog.tsx` are unchanged. |
| 4 | Stage 11b `/estimates/[code]` ≤ 194,100 B | **CONFIRMED: 194,035 B** | Run 47310585417 (`pull_request`, attempt 1, head `257f9c1f`), job "Stages 1 to 11b" (id 144964603734) completed success. Cleaned job log line 3140: `PASS  /estimates/[code]  gzip 194,035 (194.0 KB)  limit 200,000  headroom 5,965`. That is 65 B under the DL-540 (A) ceiling until G8. The script's "limit 200,000" is not the ruled ceiling. |

## Tests against the terms
| Term | Result | Evidence |
|---|---|---|
| Red first, both cases red at all 3 widths | PASS | Run 47306104914 (`76e6e8d7`, conclusion failure): `unlock.spec.ts:304` and `:319` failed at [mobile], [tablet] and [desktop], and nothing else in `unlock.spec.ts` failed. That run's other [desktop] lines (`approve.spec.ts:312`, `:349` and `estimate-cleared.spec.ts:155`) are outside this spec. QA should name them against the DEF-144 watch. |
| Existing assertions (incl. AC-5 at old `:256`, now `:258`) unchanged | PASS | The diff's only removed lines are the 3 import lines (the type `Browser`, the `useFreshAddress as setFreshAddress` alias, and `cancelThroughTheApi` / `signInAsTheAdmin` added). Everything else is appended after the last `describe`. |
| No retry, wait, time-out or budget change (DL-404) | PASS | No `test.setTimeout`, `retries`, `waitForTimeout`, config or budget-script change. Assertions are Playwright's auto-retrying `expect`. |
| Assertion on the exact target | PASS | (i) Approval cancelled: the Unlock button and `#review-unlocked-notice` have count 0, and `getByRole('heading', { level: 1 })` is `toBeFocused()`. (ii) Ignored: `#review-ignored-notice` is `toBeFocused()` with `tabindex="-1"`. |
| The first Tab lands inside `main#main`, not on the skip link | PASS | `expectFirstTabInsideMain`: `{ skipLink: false, inMain: true }` via `closest('main#main')`, in both cases. |
| Set-up "in another window" | PASS | (i) The Admin cancels in a separate browser context with an empty `storageState` and its own fresh address, closed in `finally`. (ii) The Lead ignores through the API, the same helper #926 uses. No secrets. The texts are invented. |
| The 6 new instances green in the run of record | **PENDING** | The E2E shards of 47310585417 were still running when this review was written. This review confirms Stage 11b only. Master checks the E2E totals (+6), flaky and skipped counts under the DL-542 merge terms. |

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 (carried from AQP-534, now wider) | Minor | `src/components/features/estimate-unlock/unlock-button.tsx:56`, `:61`, `:96-100` | ux-spec §8; WCAG 2.4.3 (hygiene) | The `leaving` flag is still never reset when the redraw keeps the button (a lost answer, then Keep it locked or Escape). With this fix the Unlock branch also falls back to the `h1`. So after a stale Unlock press that kept the button, a later client navigation away can move focus to the next page's heading, or take it from an `autoFocus` field. Before this fix, only Send back could do that. | Narrow: it needs a lost answer, then Keep, then leaving the page. No data effect. | Unchanged from AQP-534, after G8: `if (leaving.current && document.activeElement === document.body) …`. On every intended path the focused button or dialog has just been removed, so behaviour there is unchanged. |
| QLT-06 | Info | `unlock-button.tsx:61` | — | For Unlock, `UNLOCKED_NOTICE_ID` is looked up twice when absent (directly, then as row 5 of `sendBackFocusTarget`). This is harmless, and it is the cheapest form in bytes. No action. | — | — |
| QLT-07 | Info | `tests/e2e/unlock.spec.ts:3` | — | `useFreshAddress` is imported twice, once under the alias `setFreshAddress`, to call it outside a component without tripping the hooks lint rule. The same pattern is already in `approve-override.spec.ts` and `remove-price.spec.ts`. Consistent with the project, and a matter for reviewer-standards rather than quality. | — | — |

## Hand-off notes for master's merge ruling
- The PR is still a **draft** and `mergeStateStatus` was BLOCKED while CI ran. Mark it ready before the squash.
- The run-of-record E2E figures (+6 over the `master` push of `7ae8dce1`, skipped unchanged, flaky named) were not final at review time.
- The ux-spec Unlock focus sentence (ux-expert, docs-only, F4) is needed before the ruling (DL-543 (5)).
