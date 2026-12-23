# Review Report — PR #855 (AQP-506 / GitHub issue 853: a key typed before the hold reaches the fields is refused at the document, DL-496 (4)) — Combined security and quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (the combined security-and-quality review of CLAUDE.md §9 item 2: the leave guard protects typed work) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-506-853-input-refused` (PR [#855](https://github.com/sankumar76/Accucut-Quotation/pull/855)), from master `e67ec7ee` |
| Commits reviewed | `63f4f475` (the listener and the model), `b5b6dfc8` (the E2E case), **`535069fd`** (head: comment wording only, "#853" → "GitHub issue 853"; confirmed two comment lines, no logic) |
| Date | 2026-11-29 |
| Reviewed against | DL-496 (4) and note (9); DL-487 to DL-495; GitHub issue 853 (graded Minor in #811 round 4); coding standards §1, §3, §6 |
| PR review | [#855 review 6102125001](https://github.com/sankumar76/Accucut-Quotation/pull/855#pullrequestreview-6102125001) (COMMENT, single-token). Inline: QLT-855-01 `leave-guard.ts:625` (4730683870). Label **`review:quality-approved`** |
| **Verdict** | **APPROVE WITH COMMENTS. 0 Blocker, 0 Critical, 0 Major, 0 Minor, 1 Info (QLT-855-01).** |

## Summary
One capture-phase `beforeinput` listener on the document calls `preventDefault` when the guard's own `held` is true and the target is inside `[data-part-form]`. `held` is set and cleared in `syncHeld()`, the same calls that tell the form (`onInputHeld`), so the refusal starts in the call that asks for `go(-1)` (closing the one-render gap of issue 853) and ends exactly with the hold. There is no timer and no fail-open, and the listener is removed with the guard.

## Checks run
| Check | Result |
|---|---|
| CI 46241426126 on `535069fd` (run of record) | **success, every job.** Unit 559 files / 12,210 tests and 735 / 18,091. E2E shards 631 / 628 / 637 / 629 passed; flaky 0 / 1 / 3 / 0, all outside the diff (`approve:312`, `:349` [desktop], DL-479 (12)(d) occurrences; `estimate-calculate:139` [desktop]; `ignore-restore:447` [tablet]). Superseded: 46238797572 (cancelled), 46240501967 (the hex-colour unit red) |
| `leave-guard-history.spec.ts` | 138 of 138 on attempt 1 at three widths; new case `:423` 12.0 / 15.8 / 13.4 s |
| Stage 11b `/estimates/[code]` | 193,510 B against master e67ec7ee's 193,513 B: nothing added (the guard is loaded lazily) |
| Browser check (scratch Playwright `r855/beforeinput.cjs`, Chromium 156) | Blocked: typed keys, `insertLineBreak`, `fill`, `insertText`, a native Ctrl+V paste, Backspace. Untouched: a field outside the form. Not covered: a `<select>` change |
| `master` | **1 behind** (`ccea28ba`, #854, also touches `leave-guard-history.spec.ts`): merge `master` in and re-run before merging |
| Security, NFR-002 | No route, role, figure or auth change |

## Judgements
| Question | Judgement |
|---|---|
| Stuck refused? | No. The refusal is co-extensive with the `readonly` hold. Leave removes the guard (`remove()` clears the hold state and the listener); "Reload the page" and a failed read (Next's hard fallback) end the document; a write that never comes holds as the fields already do (DL-489, DL-490) |
| Blocks typing elsewhere? | No. `!held` returns first; while held, only `[data-part-form]` targets. The model asserts the outside field is never refused |
| IME, paste, drop, autofill, engines | Paste covered (measured); drop cancellable by spec; IME composition not cancellable (documented); autofill and `<select>` fire no `beforeinput` (QLT-855-01, Info; no loss); Firefox and WebKit not measured here |
| Accessibility | About one frame with no feedback, then `readonly` and `aria-busy`: acceptable |
| Model | Good: claim and paint separated, a real cancellable `beforeinput`, the 2-writer walk probing before and after the draw, red-first #853 and no-hold cases. Removal accepted by reading |
| E2E `:423` | Sound: a synthetic cancellable `InputEvent`; `defaultPrevented` comes only from a listener, so it proves the listener in a browser (red with a no-op, per lane 1) |

## Findings
| ID | Severity | File:line (535069fd) | Issue | Impact | Suggested fix | Test |
|----|----------|-----------|-------|--------|---------------|------|
| QLT-855-01 | Info | `src/lib/estimates/leave-guard.ts:625` | Not covered by `beforeinput`: a `<select>` change, IME composition, browser autofill | None lost: a select saves at once (a save to the row being left); IME is ended by `readonly` at the next draw; autofill is off | Optionally name `<select>` in the comment | — |

## Hand-off
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-cr01/pr-855-combined.md` (not committed)
- Jira / GitHub updates: review 6102125001 with 1 inline comment; label `review:quality-approved`; Jira AQP-506 comment 13720
- Open questions: none
- Risks raised: none
- Recommended next agent: orchestrator (merge `master` in, a green run at 0 behind, then merge under §9; close GitHub issue 853)
