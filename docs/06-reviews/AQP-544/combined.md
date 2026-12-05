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
