# IN PROGRESS (paused)

> Paused on the delivery lead's "pause gracefully", relayed by the orchestrator on 2026-12-05. **This is not a verdict.** No PR review has been posted on #952 and no label has been applied. The run of record has not been read. The findings below are provisional and may change when the run of record is read.

# Review Report — AQP-544 (DEF-178 part A) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security and quality, §9 (2)) |
| Review round | 1 (paused before the verdict) |
| Base…branch | `master...fix/AQP-544-leave-guard-autosave` (PR #952) |
| Commit reviewed | `5f51252d` (0 behind `master` `7d256244`) |
| Date | 2026-12-05 |
| **Verdict** | **Not given (paused).** Provisional view: no Blocker or Critical so far. One Major (QLT-01) needs master's ruling. |

## Summary (provisional)
The fallback (`first-load-leave.ts`) is small, clear and correctly wired. React runs every passive-effect clean-up of a commit before any mount effect, and the registry's withdraw checks identity, so the hand-over to the real guard is safe either way. No double `beforeunload` is possible because the fallback's listener is removed in the same commit in which the guard adds its own. No prompt is shown when nothing is unsaved: the code checks `isDirty` for `beforeunload` and `settle()` for asks. Sign out lets its own full load through for 5 s, as the guard does. The fallback stays in place when the guard has failed. Security: the `confirm` text is a constant, and nothing user-controlled is rendered as markup. **The main gap is QLT-01.** While the guard is pending or stalled, an in-portal link (the shell's nav, the bell, the logo, or "Change password") or the browser's Back button still leaves with no question. That is outside the four ways out that DL-555 (3)(A) lists, but it is inside its sentence "no way out of the page proceeds silently".

| Severity | Count (provisional) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 |
| Minor | 4 |
| Info | 2 |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Diff and full files read | `gh pr diff 952`; `git show` of `leave-registry.ts`, `estimate-workspace.tsx`, `leave-guard.tsx`, `leave-guard.ts` (listeners), `save-gate.ts`, `use-lazy-component.ts`, `portal-account-panel.tsx`, `(portal)/layout.tsx` | Read |
| Red proof | `gh run view 47427005179 --log-failed` (head `9b1c0be3`) | Both A cases are red at [desktop], [tablet] and [mobile] on both attempts. They fail at their own `expect.poll` assertion ("... was not asked about", the poll's 15 s window), not in set-up and not by a test time-out. **Red by mechanism: yes** (see QLT-06 for one diagnostic gap). |
| Run of record | `gh run view 47469178977` | **NOT READ.** It was queued behind other runs, then `in_progress` at the pause. Still to do: the Stage 11b `/estimates/[code]` gzip figure against 193,500 B, whether every required check was green on attempt 1, and the new A cases at three widths on attempt 1. |
| Unit tests | not run locally (the brief allows light commands only; the branch is not checked out here) | CI Stages 1 to 11b will show them |

## Findings (provisional)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Major | `src/lib/estimates/first-load-leave.ts:7`; `estimate-workspace.tsx:131` | DL-555 (3)(A) "no way out of the page proceeds silently"; DEF-178 Expected Result; STORY-05.08 AC-4/AC-5 | The fallback covers only the registry (another part, Sign out) and `beforeunload` (reload, tab close). The real guard also catches in-portal link clicks in the capture phase and the Back button (`leave-guard.ts:9-18`). The portal shell renders Next `Link`s on this page (`(portal)/layout.tsx:46`: nav, `BellLink`, brand, "Change password"). These soft navigations fire no `beforeunload`. | If the guard is pending or stalled and a value is unsaved, a click on the bell, a nav item, the logo or "Change password", or Back, unmounts the workspace. The typed value is lost with no question. This is the same outcome as part A. | Either (a) add a capture-phase `click` listener to the fallback: for a plain left click on a same-origin `<a href>` to another path while `gate.isDirty()`, call `preventDefault` and `stopPropagation`; after `settle()` and `confirm`, call `discardUnsaved`, allow the full load, then `location.assign(href)`. That is a few hundred bytes; measure them against 194,100 B. Back would stay a recorded residual. Or (b) master rules that links and Back are residual and outside DL-555 (3)(A), and logs a follow-up. Master's call before merge. |
| QLT-02 | Minor | `src/lib/estimates/first-load-leave.ts:51-66` | §1 correctness; parity with `leave-guard.tsx` `ask` (`asking.current?.cancel()`) | A second ask while the first is still waiting on `settle()` (a double click during a save in flight) queues a second `confirm`. Nothing is re-checked after the first answer. | After "OK" on the first question, the person is asked again, and the second request also runs. | Keep one pending request and cancel the earlier one when a new one comes. Before `confirm`, check `gate.isDirty()` again. |
| QLT-03 | Minor | `src/components/features/estimate-workspace/estimate-texts.ts:98` | DL-555 (B) "words true in every case"; ux-expert's lane | `LEAVE_GUARD_FAILED_TITLE` says "leaving this page will not ask first". With the fallback, another part, Sign out, reload and close now do ask. | The notice is now partly untrue. It errs on the safe side. | ux-expert to reword it, or keep it with master's note. Not blocking. |
| QLT-04 | Minor | `src/lib/estimates/first-load-leave.ts:15`; `tests/unit/first-load-leave.test.ts:132` | §1 DRY; the pattern of `estimate-workspace-leave-loading.test.ts` | `FIRST_LOAD_FULL_LOAD_GRACE_MS` copies `FULL_LOAD_GRACE_MS`, but the test pins it to the literal 5_000 and does not tie it to the guard's constant. | The two can drift apart without any test noticing. | In the test, `expect(FIRST_LOAD_FULL_LOAD_GRACE_MS).toBe(FULL_LOAD_GRACE_MS)`. A test may import the heavy file. |
| QLT-05 | Minor | `tests/e2e/estimate-leave-loading.spec.ts:144`, `:174`; unit tests | §6 test adequacy; brief "no double prompt once the real guard arrives" | No test releases the guard after typing and then checks that exactly one question comes, from the guard's own dialog and not a native `confirm`. No test covers `guard.failed` keeping the fallback in place. | The hand-over and the failed path are proven only by reading the code. | Add one E2E step: hold the guard, type an unsaved value, `guard.release()`, wait for the guard's registration, choose another part, then expect the guard's dialog and 0 native dialogs. Add a small unit or effect test for the failed path. |
| QLT-06 | Info | `tests/e2e/support/chunk-gate.ts:36` | DL-117 (each red printed with its plant) | The gate never reports that it held a script. In the red run, "no native dialog" would also be seen if the matcher had held nothing and the real guard's Radix dialog had shown. The green run rules this out, because the native `confirm` exists only while the guard is absent. | Diagnostics only. | Count holds, and assert `held >= 1` after `openForm`. |
| QLT-07 | Info | `tests/e2e/estimate-leave-loading.spec.ts:135`, `:172` | §6 | `part.url()` depends on an incidental client GET, and an empty URL would fail with an unclear message. `page.isClosed()` straight after a `runBeforeUnload` close is a weak check, because that close does not wait. | Clarity of a future failure. | `expect(part.url()).not.toBe('')` before reading. The `isClosed` check can stay or go. |

## AC conformance (provisional)
| AC / ruling | Implemented in | Tested by | Result |
|-------------|----------------|-----------|--------|
| DL-555 (3)(A): another part asks after saves settle (guard pending or stalled) | `first-load-leave.ts:51-66`; `estimate-workspace.tsx:131,136` | E2E `:116` (three widths); unit "asks with the browser's confirm" and "asks nothing when..." | Met (run of record not yet read) |
| Sign out asks; "Cancel" stays | same; `portal-account-panel.tsx:30` | E2E `:146`; unit "`mayLeave`" | Met (run of record not yet read) |
| Reload or tab close: `beforeunload` while dirty | `first-load-leave.ts` `onBeforeUnload` | E2E `hasUnsavedWork` plus a real close; unit "beforeunload" | Met (run of record not yet read) |
| DL-560 (3): outcomes ("Cancel" keeps the value; "OK" goes, and the server holds the saved value) | — | E2E `:133-142` | Met (run of record not yet read) |
| No prompt when nothing is unsaved | `isDirty` and `settle` checks | unit "is not answered when nothing is unsaved", "asks nothing when..." | Met |
| No double prompt when the guard arrives | effect clean-up order; identity-checked withdraw | unit "never withdraws a guard that registered after it" (partial) | Met by code read; see QLT-05 |
| "No way out proceeds silently" (links, Back) | not covered | — | **Gap: QLT-01** |
| Stage 11b `/estimates/[code]` at or below 193,500 B (194,100 B ceiling) | — | run 47469178977 | **Not read yet** |

## Left to do on resume
1. Read run 47469178977: was every required check green on attempt 1, did the new A cases pass at three widths on attempt 1, and the Stage 11b `/estimates/[code]` gzip figure from the log line against 193,500 B.
2. Settle the verdict. Under the reviewer's rule, any Major means REQUEST CHANGES. Under §9 (2), only a Blocker or Critical blocks the merge, so QLT-01 goes to master for a ruling.
3. Post the PR review on #952 as a COMMENT with inline comments, apply the label, replace this file with the final version, and post the Jira AQP-544 hand-off.
