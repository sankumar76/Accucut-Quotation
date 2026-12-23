# Review Report — AQP-544 (DEF-178 part A) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security and quality, §9 (2)) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-544-leave-guard-autosave` (PR #952) |
| Commit reviewed | `5f51252d` (0 behind `master` `7d256244`) |
| Date | 2026-12-05 |
| PR review | https://github.com/sankumar76/Accucut-Quotation/pull/952#pullrequestreview-6201349578 (submitted as COMMENT, single-token identity; label `review:quality-changes-requested`) |
| **Verdict** | **REQUEST CHANGES** (one Major). No Blocker or Critical, so under §9 (2) this review does not hold the merge. **QLT-01 is open for master's ruling (option a or b).** |

## Summary
The first-load fallback (`first-load-leave.ts`) is small, clear and correctly wired.
- **Hand-over to the real guard is safe.** React runs every passive-effect clean-up of a commit before any mount effect, and `registerLeaveGuard`'s withdraw checks identity, so the order is safe either way.
- **No double prompt.** The fallback's `beforeunload` listener comes off in the same commit in which the guard adds its own.
- **No prompt when nothing is unsaved.** `isDirty` decides for `beforeunload`, and `settle()` decides for asks.
- **Sign out.** A 5 s grace lets Sign out's own full load through without a second prompt, as the guard does.
- **Failed guard.** The fallback stays in place when the guard has failed.
- **"OK" path.** "OK" discards the unsaved values before going, as the guard's `leave()` does.
- **Security.** The `confirm` text is a constant, and nothing user-controlled is rendered as markup.
- **Tests.** They assert outcomes as DL-560 (3) requires and are red by mechanism.

**The one material gap is QLT-01.** While the guard is pending or stalled, an in-portal link (the shell's nav, the bell, the logo, or "Change password") or the browser's Back button still leaves with no question. These two ways out are not among the four that DL-555 (3)(A) lists, but they fall under its sentence "no way out of the page proceeds silently".

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 |
| Minor | 4 |
| Info | 3 |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Diff and full files read | `gh pr diff 952`; `git show` of `leave-registry.ts`, `estimate-workspace.tsx`, `leave-guard.tsx`, `leave-guard.ts` (listeners), `save-gate.ts`, `use-lazy-component.ts`, `portal-account-panel.tsx`, `(portal)/layout.tsx`, `nav.tsx`, `bell-link.tsx` | Read |
| Red proof | `gh run view 47427005179 --log-failed` (head `9b1c0be3`) | Both A cases are red at [desktop], [tablet] and [mobile] on both attempts. Each fails at its own `expect.poll` assertion ("choosing another part / Sign out with a value that is not saved was not asked about"), not in set-up and not by a test time-out. **Red by mechanism** (see QLT-06 for one diagnostic gap). |
| **Run of record** | `gh run view 47469178977` (head `5f51252d`) | **Attempt 1, conclusion success, all six jobs green** (Stages 1 to 11, Stages 1 to 11b, E2E shards 1 to 4). |
| New A cases | the run's shard logs | `estimate-leave-loading.spec.ts:116` and `:148` passed on the first try at [mobile] (shard 1), [tablet] (shard 2) and [desktop] (shard 4). |
| Unit tests | the run's Stage 1 to 11b log | `tests/unit/first-load-leave.test.ts` (10 tests) green; all test files passed (589 and 768). Not run locally (the brief allows light commands only). |
| **Stage 11b** | the run's log line | **`/estimates/[code]` gzip 192,912 B.** 588 B under the 193,500 B target; 1,188 B under the 194,100 B ceiling. |
| Flaky result | shard 2 summary | 1 flaky: `estimate-tree.spec.ts:484` [tablet], DEF-176, already flaky on `master`. Not caused by this PR: see QLT-08. |

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Major (**open for master's ruling, option a or b**) | `src/lib/estimates/first-load-leave.ts:7`; `estimate-workspace.tsx:131` | DL-555 (3)(A) "no way out of the page proceeds silently"; DEF-178 Expected Result; STORY-05.08 AC-4/AC-5 | The fallback covers only the registry (another part, Sign out) and `beforeunload` (reload, tab close). The real guard also catches in-portal link clicks in the capture phase and the Back button (`leave-guard.ts:9-18`). The portal shell renders Next `Link`s on this page (`(portal)/layout.tsx:46`: nav, `BellLink`, brand, and "Change password" in the account menu). These are soft navigations, so no `beforeunload` fires. | Guard pending or stalled, value unsaved: a click on the bell, a nav item, the logo or "Change password", or Back, unmounts the workspace and the value is lost with no question. That is the same outcome as part A. It is not graded Critical because the four ways out that the ruling lists, and design (ii) as master worded it, are met. | (a) Add a capture-phase `click` listener to the fallback. For a plain left click on a same-origin `<a href>` to another path while `gate.isDirty()`: `preventDefault()` and `stopPropagation()`; after `settle()` and `confirm`: `discardUnsaved()`, allow the full load, then `location.assign(href)`. Measure it against 194,100 B (588 B of target headroom now). Back stays a recorded residual. Or (b) master rules links and Back a residual and logs a follow-up. |
| QLT-02 | Minor | `src/lib/estimates/first-load-leave.ts:51` | §1 correctness; parity with `leave-guard.tsx` `ask` (`asking.current?.cancel()`) | A second ask while the first is still waiting on `settle()` (a double click during a save in flight) queues a second `confirm`. Nothing is re-checked after the first answer. | After "OK", the person is asked again, and the second request also runs. | Keep one pending request and cancel the earlier one when a new one comes. Before `confirm`, check `gate.isDirty()` again. |
| QLT-03 | Minor | `src/components/features/estimate-workspace/estimate-texts.ts:98` | DL-555 (B) "words true in every case"; ux-expert's lane | `LEAVE_GUARD_FAILED_TITLE` says "leaving this page will not ask first". After a failed guard, the fallback now asks for another part, Sign out, reload and close. | The notice is partly untrue. It errs on the safe side. | ux-expert rewords it, or master keeps it with a note. Not blocking. |
| QLT-04 | Minor | `src/lib/estimates/first-load-leave.ts:15`; `tests/unit/first-load-leave.test.ts:132` | §1 DRY; the pattern of `estimate-workspace-leave-loading.test.ts` | `FIRST_LOAD_FULL_LOAD_GRACE_MS` copies `FULL_LOAD_GRACE_MS`, but the test pins it to the literal `5_000`. | The two can drift apart without any test noticing. | `expect(FIRST_LOAD_FULL_LOAD_GRACE_MS).toBe(FULL_LOAD_GRACE_MS)`. A test may import `leave-guard.ts`. |
| QLT-05 | Minor | `tests/e2e/estimate-leave-loading.spec.ts:144`; unit tests | §6 test adequacy | No case releases the guard after typing and checks the hand-over. No test covers `guard.failed` keeping the fallback in place. | "No double prompt once the guard arrives" and the failed path are proven only by reading the code. | Add one E2E step: hold the guard, type an unsaved value, `guard.release()`, wait until the guard has registered, choose another part, then expect the guard's own dialog and 0 native dialogs. Add a small unit or effect test for the failed path. |
| QLT-06 | Info | `tests/e2e/support/chunk-gate.ts:36` | DL-117 | The gate never reports that it held a script. In the red run, "no native dialog" would also be seen if the matcher had held nothing. The green run rules this out, because the native `confirm` exists only while the guard is absent. | Diagnostics only. | Count holds, and assert `held >= 1` after `openForm`. |
| QLT-07 | Info | `tests/e2e/estimate-leave-loading.spec.ts:135`, `:172` | §6 | `part.url()` depends on an incidental client GET, and an empty URL fails with an unclear message. `page.isClosed()` straight after a `runBeforeUnload` close is a weak check, because that close does not wait. | Clarity of a future failure. | `expect(part.url()).not.toBe('')` before the read. |
| QLT-08 | Info | run 47469178977, shard 2 | DL-138 | `estimate-tree.spec.ts:484` [tablet] was flaky (failed once, then passed). It is DEF-176, already flaky on `master` (commit `8c22c39d`). Its "Add main assembly" step runs with nothing unsaved, so `guarded()` goes straight through and never reaches the fallback. | None for this PR. | None here. Tracked under DEF-176 / AQP-542. |

## AC conformance
| AC / ruling | Implemented in | Tested by | Result |
|-------------|----------------|-----------|--------|
| DL-555 (3)(A): another part asks after the saves settle (guard pending or stalled) | `first-load-leave.ts:51-66`; `estimate-workspace.tsx:131,136` | E2E `:116` (three widths, attempt 1); unit "asks with the browser's confirm", "asks nothing when..." | Met |
| Sign out asks; "Cancel" stays | same; `portal-account-panel.tsx:30` | E2E `:148` (three widths, attempt 1); unit "`mayLeave`" | Met |
| Reload or tab close: `beforeunload` while dirty | `first-load-leave.ts` `onBeforeUnload` | E2E `hasUnsavedWork` and a real `runBeforeUnload` close; unit "beforeunload" | Met |
| DL-560 (3): outcomes ("Cancel" keeps the value; "OK" goes, and the server holds the saved value) | — | E2E `:133-142` | Met |
| No prompt when nothing is unsaved | `isDirty` and `settle` checks | unit "is not answered when nothing is unsaved", "asks nothing when..." | Met |
| No double prompt when the guard arrives | effect clean-up order; identity-checked withdraw | unit "never withdraws a guard that registered after it" (partial) | Met by code read; see QLT-05 |
| Guard failed: protection stays | `guardHere` false keeps the fallback | — | Met by code read; see QLT-05 |
| "No way out proceeds silently": in-portal links, Back | not covered | — | **Gap: QLT-01 (master's ruling)** |
| Stage 11b `/estimates/[code]` at or below 193,500 B (194,100 B ceiling) | — | run 47469178977 | **Met: 192,912 B** |
| Security: no unsafe HTML, no new user-controlled markup | constant `confirm` text | — | Met |

## Previous Findings
None (round 1). This file replaces the paused in-progress copy (`20ae589c`).

---

# Round 2

| Field | Value |
|-------|-------|
| Review round | 2 |
| Commit reviewed | `9f50aef4` (0 behind `master` `74d1a475`). The delta is `5f51252d..9f50aef4`: `c9a7aed9` (QLT-01..05), `18510e24` (QLT-03 words), `da1440c2` (trim), and the merge of `master` `74d1a475` (#948). Round 1 reviewed `5f51252d`, so `c9a7aed9` is read here in full. |
| Date | 2026-12-05 |
| PR review | https://github.com/sankumar76/Accucut-Quotation/pull/952#pullrequestreview-6203773615 (COMMENT, single token; label changed to `review:quality-approved`) |
| Ruling applied | DL-563 (QLT-01 option (a); QLT-02, QLT-04 and QLT-05 before the squash; QLT-03 words if ready; QLT-06 and QLT-07 to the hardening list) |
| **Verdict** | **APPROVE WITH COMMENTS**: 0 Blocker, 0 Critical, 0 Major open. Nothing holds the merge under §9 (2) or DL-563 M2. |

## Summary (round 2)
- **The link fix is correct and narrow.** The capture-phase `click` on `document` takes only a plain left click on a same-origin link to another path while the gate is dirty. It asks once, after the saves settle. On "OK" it calls `discardUnsaved`, then presses the same link again, and `pressingAgain` lets that press through to the router. It touches no history and no focus. It is withdrawn with the rest of the fallback in the commit in which the guard registers, so the two capture listeners never both answer one click.
- **The merge is exact.** #952's net diff on `74d1a475` is byte-identical to its pre-merge diff (`7d256244..da1440c2`), and none of #948's 7 files is a #952 file.
- **The helper move is faithful.** The helpers moved from `leave-guard.ts` to `leaving-link.ts` unchanged. `clickFactsOf` was only rewritten into an equivalent form (a missing key still reads as not held, a missing `button` still as -1), so the guard's behaviour is unchanged.
- **Security:** the click handler renders nothing and follows only a link already in the page (same origin, by `URL`); the `confirm` text is a constant; there is no new markup.

| Severity (open after round 2) | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 3 (QLT-05 remainder, QLT-09, QLT-10) |
| Info | 3 (QLT-06 and QLT-07 carried to hardening; QLT-11 new) |

## Checks Run (round 2)
| Check | Command | Result |
|-------|---------|--------|
| Delta read | `git diff 5f51252d da1440c2`; `git show` of `first-load-leave.ts`, `leaving-link.ts`, `leave-guard.ts` (capture `onClick` and `onFragmentClick`), the test files | Read |
| Merge exact form | `diff <(git diff 7d256244 da1440c2) <(git diff 74d1a475 9f50aef4)`; `git diff --stat da1440c2 9f50aef4` | Identical; #948's 7 files only (`move-handle.tsx`, `row-actions*.tsx`, `estimate-tree.spec.ts`, `estimate-first-load.spec.ts`, `row-actions-*.test.ts`) |
| QLT-03 words | compared with `docs/03-ux/rulings/leave-guard-failed-notice-2026-12-05.md` §7 | String and comment match word for word |
| Link red proof | `gh run view 47495719986 --log-failed`; `git diff --stat 5f51252d 8959e7dc` (spec only) | Link case `:179` red by its assertion at [desktop], [tablet] and [mobile]; DEF-180 Back case red too (split, not judged here) |
| **Run of record** | `gh run view 47530458055` (head `9f50aef4`, 0 behind) | **Attempt 1, all six jobs success:** Stages 1 to 11, Stages 1 to 11b, E2E shards 1 to 4 |
| **Stage 11b** | the run's log line | **`/estimates/[code]` gzip 194,020 B.** 80 B under the DL-541 ceiling of 194,100 B (the pre-merge run 47495737912 read 193,577 B) |
| Failed or flaky | every shard summary; failure marks in the log | **None.** 0 failed, 0 flaky (shards: 686, 686, 699, 686 passed) |
| A, link and hand-over cases | shard logs | `estimate-leave-loading.spec.ts:116`, `:148`, `:178` (link), `:211` (hand-over) passed on attempt 1 at [mobile] (shard 1), [tablet] (shard 2) and [desktop] (shard 4) |
| Watched specs | shard logs | `estimate-tree.spec.ts` "+ and Add main assembly" (was `:484`, now `:488` after #948) passed at three widths; `estimate-first-load.spec.ts` passed (its phone-drawer cases are skipped at tablet and desktop, as designed) |

## Previous Findings
| ID | Prior severity | Status | Note |
|----|----------------|--------|------|
| QLT-01 | Major | **Fixed** (links) | `first-load-leave.ts:97-117`; E2E `:178`; unit "a link inside the portal" and "is left alone" table. Back split to DEF-180 / AQP-546 (DL-563 (1)). |
| QLT-02 | Minor | **Fixed** | `first-load-leave.ts:68-88` (one pending request; `isDirty` checked again before `confirm`); unit QLT-02 cases |
| QLT-03 | Minor | **Fixed** | `estimate-texts.ts` matches the ruling's §7 |
| QLT-04 | Minor | **Fixed** | `expect(FIRST_LOAD_FULL_LOAD_GRACE_MS).toBe(FULL_LOAD_GRACE_MS)` |
| QLT-05 | Minor | **Partly fixed** | Hand-over E2E `:211` in and green, for another part only. The shell link that DL-563 named is not in the hand-over step, and the failed-guard unit case (`first-load-leave.test.ts:351`) does not reach the workspace effect. The remainder is Minor. |
| QLT-06 | Info | Carried | Hardening list (DL-563 (2)) |
| QLT-07 | Info | Partly taken, carried | The link case asserts `part.url()` is not empty; the other cases are on the hardening list |
| QLT-08 | Info | Closed | Old `:484` (now `:488`) passed at three widths on this run |

## Findings (round 2, new)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-09 | Minor | `tests/unit/first-load-leave.test.ts:283`; `first-load-leave.ts:97` | DL-563 (1) "a unit case for each untouched click kind" | `download` has no unit case (it is skipped in the shared `plainLinkOf`). The `defaultPrevented` kind is neither checked nor tested. In a capture listener on `document` no page handler has run yet, so it cannot be observed, and the guard's own capture `onClick` does not check it either. | The ruling's list and the proof do not match one to one. | Add a `download` row. Either add `if (event.defaultPrevented) return;` with a case, or record in the PR that this kind is out of reach in the capture phase, as the guard's is. |
| QLT-10 | Minor | `src/lib/estimates/first-load-leave.ts:122` | §1 correctness; DL-563 M2 "no double question" | Withdrawing the fallback does not end a request that is still waiting on `settle()`. If the guard registers during a save in flight and the person then makes a second choice, the guard's dialog and the fallback's `confirm` both come. | A double question in a narrow window. Not a silent loss, since "OK" is the person's choice. | In the returned function: `pending?.cancel(); pending = null;` before `withdraw()`. Add a unit case: withdraw while `settle` is held, then resolve; expect no `confirm`. |
| QLT-11 | Info | `tests/e2e/estimate-leave-loading.spec.ts:192` | DL-117 (a red says what it saw) | `${page.url()}` in the poll's `message` is read before the poll starts, so the red log showed the estimate address after the page had moved on. | A misleading line in a failure log. | Read the address in the failure path, as the Back case does, or drop it. |

## AC conformance (round 2)
| AC / ruling | Implemented in | Tested by | Result |
|-------------|----------------|-----------|--------|
| DL-563 (1)(a): an in-portal link asks; "Cancel" keeps the part and the value; "OK" goes and the server holds the saved value | `first-load-leave.ts:97-117`; `leaving-link.ts:74-77` | E2E `:178` (three widths, attempt 1; red first on `5f51252d`); unit link cases | Met |
| Untouched click kinds | `leaving-link.ts:80-89`; `first-load-leave.ts:98-101` | unit `it.each` (nothing unsaved, another row, `#`, another site, Ctrl, middle, `_blank`) | Met in code; `download` and `defaultPrevented` untested (QLT-09) |
| No double question at the hand-over | effect clean-up removes the click, `beforeunload` and registry entries before the guard installs | E2E `:211` (another part) | Met; shell link not in the step (QLT-05); narrow pending-request window (QLT-10) |
| No focus or history change | no history or focus call in the fallback | code read | Met |
| Earlier A outcomes (another part, Sign out, reload or close) | unchanged | E2E `:116`, `:148` (three widths, attempt 1) | Met |
| Stage 11b at or below 194,100 B | — | run 47530458055 | **Met: 194,020 B** |
