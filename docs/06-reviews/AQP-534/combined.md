# Review Report — AQP-534 (DEF-168) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2): approval and unlock are critical areas) |
| Review round | 1 (on the head after the DL-540 trim) |
| Base…branch | `master...fix/AQP-534-send-back-focus` (PR #926) |
| Commit reviewed | `7b4d67bb` (merge base `dc385045`, the `master` tip; 0 behind, `mergeStateStatus` CLEAN) |
| Date | 2026-12-04 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary
The fix does what the ux-expert's spec and DL-537 (4), (11) ask. When the Send back button leaves the page, focus goes to the first notice that is drawn (Ignored, Quoted, Approved, cleared, Unlocked), and then to the `h1`. This holds after a good send-back and after every 409 or stale redraw. "Keep it prepared" and Escape still return focus to `#review-send-back`. After the trim, the Unlock path places focus exactly as before. No route, service, step-up, `router.refresh()`, guard, budget, retry, wait or time-out changed. The red-first run failed on the 4 new cases at all 3 widths. The run of record is green on attempt 1, and all 12 new instances passed first time. One Minor finding (a focus flag that is never reset after a press that keeps the button) and four Info notes. None blocks the merge.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 |
| Info | 4 |

## Checks Run (read only: no local build, test or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `git diff origin/master...HEAD --name-only` | 8 files: 3 `src/` (`unlock-button.tsx`, `unlock-ids.ts`, `estimate-review.tsx` cleared-notice wrapper) and 5 tests (`estimate-send-back.spec.ts`, `support/sent-back.ts`, `estimate-review-architecture.test.ts`, `estimate-review-screen.test.ts`, new `send-back-focus.test.ts`). Inside DL-537 (4) and DL-540 (3). The trim commit `293ab355` touches `unlock-button.tsx` only (+4 −10). |
| Red-first proof | `gh run view 47247416489` (head `587252ce`), `--log-failed` | conclusion failure; the only failures are `estimate-send-back.spec.ts:228`, `:291`, `:305` and `:318` at [mobile], [tablet] and [desktop] (12 = 4 × 3). |
| Run of record | `gh run view 47276000706` | `pull_request`, head `7b4d67bb`, **attempt 1**, every job success ("Stages 1 to 11b", "Stages 1 to 11", E2E shards 1 to 4). |
| E2E totals vs base | base = `master` push of `dc385045`, run 47273281589: 676 + 676 + 687 + 674 = 2,713 passed, 0 flaky | PR: 679 + 679 + (689 + 1 flaky) + (673 + 4 flaky) = 2,725 = 2,713 + 12. Skipped 19 / 19 / 8 / 20, the same as the base. 0 failed. |
| New cases at 3 widths | run log, `DEF-168` lines | `:228`, `:291`, `:305` and `:318` ✓ on the first try at [mobile], [tablet] and [desktop]. The lost-answer case `:330` (now ending with Keep it prepared → button focused) ✓ at all 3 widths. Every `unlock` / `send-back` line is ✓ (92), and none is ✘. |
| Flaky (5, all [desktop]) | run log | See QLT-05: none can be caused by this PR. |
| Unit | run log | Test files 585 / 764 vs base 584 / 763 (+1 each: `send-back-focus.test.ts`, 8 tests ✓). `estimate-review-architecture.test.ts` 26 ✓. `tests/security/quoted-restricted.test.ts` 22 ✓, with no file under `tests/security/` in the diff. |
| Stage 11b | run log | `/estimates/[code] gzip 194,031`. That is 31 B over DL-467's 194,000 B ceiling and inside the delivery lead's DL-540 (A) ceiling of 194,100 B until G8 (master is recording it). The script's own "limit 200,000" is not the ruled ceiling. |

## Behaviour checks (CHECK 1)
| Check | Result | Evidence |
|---|---|---|
| Lookup order Ignored, Quoted, Approved, cleared, Unlocked, then `h1` | PASS | `unlock-ids.ts:16` `SEND_BACK_NOTICE_IDS`. `unlock-button.tsx:30-36` returns the first `getElementById` hit, else `querySelector('h1')`. The unit test holds the literals equal to `IGNORED_NOTICE_ID`, `QUOTED_NOTICE_ID`, `APPROVED_NOTICE_ID`, `CLEARED_NOTICE_ID` and `UNLOCKED_NOTICE_ID`, in order. |
| Row 5 only when rows 1 to 4 are absent (DL-537 (11)) | PASS | An early-return loop over an ordered list. A unit case walks the list one row at a time (`ORDER.slice(first)`). |
| Part B (approved, unlocked, prepared again, sent back): cleared drawn and wins | PASS | `estimate-status-service.ts:166-167`: every send-back bumps the inputs revision in the same transaction, so the redrawn Draft is `out-of-date`, and `estimate-review.tsx:224-230` draws `#review-cleared-notice`. `UnlockedNotice` is drawn too (Draft and unlock present), but it is row 5. Unit case "prefers the cleared notice to the unlocked one". |
| Focus never stays on body | PASS | Every exit path ends on a notice, the `h1` (`page-head.tsx:57`, `tabIndex={-1}`) or the button. E2E `:228` asserts that `activeElement` is not body. The only null result is a page with no `h1`, which the unit test covers and which `/estimates/[code]` never draws. |
| Keep it prepared / Escape with the dialog open → `#review-send-back` | PASS | `onCloseAutoFocus` (`unlock-button.tsx:101-105`) focuses the button by id. E2E `:144-146` (Escape) and `:348-351` (Keep after a lost answer) assert `toBeFocused`. |
| Unlock focus unchanged vs `master` | PASS | See the note below. |
| No double focus or race between `onCloseAutoFocus` and the cleanup | PASS | See the note below. |

**Unlock and race analysis (code read).** The Unlock button is drawn only while the estimate is locked (`review-actions.tsx:279-283`). `UnlockedNotice` is drawn only on a Draft (`unlocked-notice.tsx`, `!isDraft → null`). The two never exist in the same committed tree. On `master`, `onCloseAutoFocus` focused `focusAfter` (the unlocked notice) or else the button. Now it focuses the button. This makes no difference: when the notice exists, the button is gone, and the unmount cleanup (`:59-64`, unchanged target for `sendBack !== true`: `UNLOCKED_NOTICE_ID`) has already focused it. Passive unmount cleanups run after the DOM mutation, so the new notice is in the DOM. Radix's `FocusScope` dispatches the unmount auto-focus from a `setTimeout` scheduled in its own cleanup. That timeout therefore runs after the button's cleanup. By then `getElementById(id)` is `null`, so the call does nothing, and `preventDefault()` stops Radix from focusing body or the detached trigger. If the timeout fires before the redraw (the usual order on a good press), focus goes to the button for a moment and then to the target. That is the same two-step sequence `master` has on Unlock (QLT-03). The send-back and unlock instances sit in different slots (`review-actions.tsx:280` and `:288`), so React never reuses one instance for the other. `[sendBack]` is constant per instance, so the effect cleans up only on unmount (the same as `[id]` before).

## Security and guards (CHECK 2)
| Check | Result | Evidence |
|---|---|---|
| No guard loosened; security importer counts unchanged | PASS | No file under `tests/security/` changed. `quoted-restricted.test.ts` 22 ✓. |
| Notice ids are literals, unit-held equal to the originals | PASS | `unlock-ids.ts:16`. `send-back-focus.test.ts` "holds the literals … equal to the constants …". `unlock-ids.ts` still has no import. |
| `estimate-review-architecture.test.ts` change = one importer entry only | PASS | The diff is one line plus a comment: `estimate-review.tsx` is added to the `estimate-unlock/` importer list. No other assertion changed. |
| No approve / quote / ignore code imported into `unlock-button.tsx` | PASS | Its only new import is `SEND_BACK_NOTICE_IDS` from `./unlock-ids`. The architecture test's `button` assertions (no `unlock-client`) stay green. |
| NFR-002 | PASS | No data, view, schema, route or role check changed. The cleared notice's text was already on the Lead's screen. The Engineer gets no review code (architecture AC-5, 26 ✓). The new E2E helper `ignoreThroughTheApi` signs in as the Lead and uses invented remarks. |

## Scope (CHECK 3)
PASS. The files are as listed in DL-537 (4) and DL-540 (3) (a). The E2E support helper and the screen unit test are tests. No `playwright.config`, budget script, `retries`, `timeout`, `waitFor` or `setTimeout` change, in product code or in tests. No new dependency. Spec item 5 (Unlock's `onStale` using the shared lookup) is optional, and it was correctly not taken, because DL-537 (4) says "no change to unlock behaviour" (QLT-02).

## Tests (CHECK 4)
PASS. The permanent E2E cases are:
- the good path (`:228`): cleared notice focused, `tabindex -1`, its text, one `role=status` child, not body, and the first Tab not body, not the skip link and following the notice;
- 409 Approved (`:291`): focused, `tabindex -1`, first Tab;
- 409 Ignored (`:305`): focused, `tabindex -1`;
- 409 not prepared (`:318`): cleared notice focused, one return entry;
- the lost answer followed by Keep it prepared (`:348-351`).

The unit tests cover the order, each row, the `h1` fallback, null, cleared over unlocked, and Approved over cleared. The screen test holds the wrapper's id, `tabindex` and live region, and checks that the wrapper is absent while the figures are current.

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Minor | `src/components/features/estimate-unlock/unlock-button.tsx:56`, `:96-100`, `:59-64` | ux-spec §8 focus rules; WCAG 2.4.3 (hygiene) | `leaving` is set by `onStale` but is never reset when the redraw keeps the button (a lost answer, or a 409 that redraws Prepared) and the person then closes with Keep it prepared or Escape. A later unmount for an unrelated reason (Approve, Ignore, or a client-side navigation away) runs `sendBackFocusTarget()`. On Approve and Ignore it picks the same notice those flows focus, so there is no visible change. After a navigation, though, the `h1` fallback (new compared with `master`, whose stale target was almost never drawn) can take focus away from an element the next page focused during commit (for example an `autoFocus` field). | Narrow: it needs a lost answer, then Keep, then leaving the page. Keyboard and screen-reader users may lose their place on the next page. No data effect. | After G8 (bytes are at the DL-540 ceiling): move focus only when it was actually lost, e.g. `if (leaving.current && document.activeElement === document.body) …`. On every intended path the focused button or dialog has just been removed, so `activeElement` is body there and behaviour is unchanged. Test: an E2E case for a lost answer, then Keep, then navigating to a page with an autofocused field, asserting that the field keeps focus. Track it with QLT-G-03 / Part B. |
| QLT-02 | Info | `unlock-button.tsx:96-100` | Spec item 5 (optional); DL-537 (4) | Unlock's stale path still targets only `#review-unlocked-notice`. If an approval is cancelled while the Unlock dialog is open, the redraw has no Unlock button and no unlocked notice, so focus drops to body. This is unchanged from `master` and correctly out of scope ("no change to unlock behaviour"). | Latent, pre-existing. | After G8: give Unlock the same "first notice, else `h1`" rule. |
| QLT-03 | Info | `unlock-button.tsx:101-105` | — | On a good press, focus goes to the button for a moment and then to the notice (Radix's timeout fires before the redraw). This is the same two-step sequence `master` has on Unlock. The E2E asserts the settled state with auto-retrying `toBeFocused`. | A screen reader may briefly announce the button. No action. | — |
| QLT-04 | Info | `tests/e2e/estimate-send-back.spec.ts:50-65` | Spec "Tests" | The first-Tab check asserts "follows the notice" and does not pin the exact element (the spec allows this until a first run). The Ignored and not-prepared cases check focus only (the spec requires no Tab check there). | — | Optional: pin the element after G8, now that runs exist. |
| QLT-05 | Info | run 47276000706, shards 3 and 4 | DL-233 / DL-540 (5) | 5 flaky, all [desktop], each green on retry. **(a)** `approve.spec.ts:312` timed out at 30 s on line 343, the Engineer's-view assertion. That is after its own focus-on-Approved-notice step passed. It is on the DEF-144 near-budget watch and was already a base flaky on `master` (DL-539 (1)). The Approve flow never sets `leaving`, so the Send back button's unmount cleanup on approval does nothing, exactly as on `master`. **(b)** `estimate-form-sections.spec.ts:525` and `estimate-form.spec.ts:263`, `:294` and `:308` all failed at once (tests 5 to 8, about 18 s each, at the start of shard 4) on `waitForForm`: `form[data-part-form]` not found in 15 s. That is a cold-start symptom on the Engineer's form, which loads no review or unlock code (architecture AC-5). | Not caused by this PR. QA names them against the watches. | — |

## Hand-off notes for master's merge ruling
- Bytes: 194,031 B relies on the DL-540 (A) answer (194,100 B until G8). The merge ruling should cite the DL that master records for it.
- The PR is still a **draft**. Mark it ready before the squash.
- The spec sentence (ux-spec SCR-06 Send back entry) is still the ux-expert's docs PR (DL-538 (5) (c)). It is not part of this code PR.
