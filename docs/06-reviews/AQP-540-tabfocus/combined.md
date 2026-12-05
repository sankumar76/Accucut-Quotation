# Review Report — AQP-540 / DEF-176 (Jira AQP-542) — Combined security and quality re-read of the DL-551 fix (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (the #939 reviewer, named by DL-551 for the narrow §9 (2) re-read: delete behind its dialog, no focus trap, no shift) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-540-rowactions-tab-focus` (PR #948) |
| Commit reviewed | `d2bdaed0` (base `18121a2f`, the `master` tip; commits `f78e2c52`, `76f5b212` tests only, `d2bdaed0` the fix) |
| Date | 2026-12-04 |
| **Verdict** | **REQUEST CHANGES** |

## Summary
Option B puts a stand-in for the move handle into the toolbar's own box until the body chunk arrives. It is a plain `type="button"` with the handle's name, size and look, `aria-haspopup="menu"`, `aria-expanded=false` and `aria-busy`. It has no handler. Its layout-effect cleanup records whether it held focus, and the row's layout effect then hands focus to the real `[data-move-handle]`. Tab and Shift+Tab now reach a row's handle before the arrival. Pressing the stand-in early does nothing. The box is the body's own `TOOLBAR_BOX`, so the reserved height and the DEF-129 rule hold. The delete path is untouched. The red proof is good: run 47374040803 failed only the new QLT-02 case at all three widths, on attempt and retry, with `toBeFocused() failed`.

**But the focus handoff, the third behaviour DL-551 requires, fails in any tree of more than one row** (QLT-01, Critical). The flag that carries "the stand-in had focus" is a single module-level variable. **Every** stand-in's cleanup writes it, not only the focused one's. All rows' bodies arrive in one React commit, so the cleanups of the rows after the focused one overwrite it with `null`. Focus then falls to `<body>`, which is the DEF-176 symptom again. The new E2E case runs on a one-row tree, so it cannot see this. Separately, `:484`, the case that went red on `master`, is still exposed to the same race at its next step (QLT-02, Major). Its first Tab now lands on the stand-in, which `handleOf` matches by name. The next Tab needs a "+" that exists only after the arrival.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 1 |
| Major | 1 |
| Minor | 1 |
| Info | 4 |

## Checks Run (read only: no local build, test or browser)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `gh pr view 948`, `git diff 18121a2f d2bdaed0` | 5 files: `row-actions.tsx` (+46 −7), `row-actions-body.tsx` (+2 −2, `TOOLBAR_BOX` only), `estimate-tree.spec.ts` (+52, the new QLT-02 case), `row-actions-lazy.test.ts`, `row-actions-loaded.test.ts`. `tree-panel.tsx`, `press-hold.ts`, `parts-tree-list.tsx` and `use-lazy-component.ts` are unchanged. |
| Red proof | run 47374040803 (head `76f5b212`, tests only, on `18121a2f`'s code), `--log-failed` | "Stages 1 to 11b" success. Shards 1, 2 and 4: `1 failed` each, the QLT-02 case `estimate-tree.spec.ts:1311` at [mobile], [tablet] and [desktop], attempt and retry, `expect(locator).toBeFocused() failed`. Shard 3 green. **Adequate**: it fails by the mechanism. The chunk is held by its content (`"data-move-handle":`), not by file name, so it is not timing. |
| Run of record | run 47379514593 (`pull_request`, head `d2bdaed0`, attempt 1) | **In progress** at 16:48Z: Stages 1 to 11b and shards 1 to 4 running. Stage 11b not yet read (the developer reports 192,922 B locally; target ≤ 193,500 B). |
| Loosened retries, waits or time-outs | the diff | None. The only test removal is `'@/components/ui/button'` from the "shell imports none of them" list, because the stand-in is a `Button`. That is correct, and Stage 11b counts its bytes. |

## DL-551 terms
| Term | Result | Evidence |
|---|---|---|
| Tab and Shift+Tab from a row's field reach that row's handle, arrived or not | PASS | The stand-in is a focusable `<button>` in the handle's place, under the same reveal rule (`sr-only`, still in the tab order). E2E `:1311` covers Tab from row 1's link and Shift+Tab from "Add main assembly". |
| Pressing the stand-in early does no harm | PASS | No `onClick`, `type="button"` (`button.tsx:96`, so no form submit), no menu and no `aria-controls`. E2E presses Enter and expects no `menuitem` and focus kept. Pointer: `press-hold` holds the group as before, and with no handler a drag or long press on it does nothing (it lacks `touch-none`, so a finger drag scrolls the page, which is harmless). |
| Focus on the stand-in moves to the real handle on arrival | **FAIL for any tree of 2+ rows** | QLT-01. |
| Toolbar order, reveal rule, reserved height, delete path unchanged (Engineer's tree, Lead's review tree, phone drawer) | PASS | `TOOLBAR_BOX` is now shared by the stand-in's box and the body's box (`row-actions.tsx:51`, `row-actions-body.tsx`). The stand-in is `size="icon"` + `ROW_ACTION_SIZE`, the same as the handle, so the box is the same height (2 + 1 + 44 + 1 px; 36 px buttons from 1024 px with a fine pointer). The group's classes are unchanged. The body is unchanged apart from the shared constant. All three places draw `RowActions` through `TreePanel`/`PartsTreeList`. |
| Stage 11b ≤ 193,500 B | PENDING | Not yet in the job log. |
| `:484` and the other fresh-load Tab walks pass on attempt 1 at three widths | PENDING, and **at risk** | QLT-02. |

## Specific looks
- **Name and role, stand-in vs real handle:** the same name (`moveRowLabel`), the same role (button), the same `aria-haspopup="menu"` (the real handle is a menu trigger). The two never coexist (one ternary), so no duplicate name is ever announced. Nothing focusable is `aria-hidden`: the old `aria-hidden` box is gone. PASS.
- **No focus steal when the stand-in is not focused:** the hand-over fires only if the flag equals the row's id. With the overwrite in QLT-01, a wrong hand-over is not possible, only a lost one. After the QLT-01 fix, see QLT-03 (a stale flag).
- **Press-hold or drag on the stand-in:** safe (above). If the body arrives during a press on a focused stand-in, focus moves to the real handle, whose `onFocus` only preloads the reorder code. The press's `pointerdown` was on the stand-in, so the handle's menu does not open.
- **Screen reader during the swap:** the hand-over removes the focused button and focuses one with the same name in the same task, so most screen readers announce "Move …, menu button" a second time (QLT-05).

## Findings
| ID | Severity | File:line | Rule / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------|-------|--------|---------------|
| QLT-01 | **Critical** | `src/components/features/estimate-workspace/row-actions.tsx:95`, `:102-106` (writer), `:76-80` (reader) | DL-551 fix behaviour ("when the body arrives, focus that was on the stand-in moves to the real handle"); WCAG 2.2 SC 2.4.3; DEF-176 | `standInHadFocus` is one module-level variable, and **every** `HandleStandIn` cleanup assigns it unconditionally (`= activeElement is mine ? id : null`). Each row's `useLazyComponent` resolves from the same module promise in the same microtask flush, so React batches the `setState`s into **one commit**. In the mutation phase the stand-ins' cleanups run in tree order. By the time a later row's cleanup runs, the focused row's button has been removed (`activeElement` is `<body>`), so that cleanup writes `null`. The focused row's layout effect then finds nothing to hand over. | Whenever the focused stand-in is not on the last row of the tree, the arrival drops focus to `<body>`: the keyboard user loses their place, which is the defect being fixed. Every real tree has several rows. The new E2E (`estimate-tree.spec.ts:1311`) uses `openTree`'s one-row tree (`[data-move-handle]` count 1), so it cannot catch this. | Keep the flag **per row**, not per module. Give `RowActions` a `const hadFocus = useRef(false)` and pass it to `HandleStandIn`. The cleanup does `hadFocus.current = document.activeElement?.getAttribute('data-move-standin') === id`. The row's layout effect reads and clears **its own** `hadFocus.current`. The child's cleanup (mutation phase) runs before the parent's layout effect (layout phase) in the same commit, so the order the current code relies on still holds, with no cross-row interference and no stale global. The minimum alternative is to assign only when focused (`if (…) standInHadFocus = id;`), but that leaves QLT-03. **Test:** extend `:1311` to a tree of 2+ rows. Add rows first, then `page.reload()` with the route held, so every row has a stand-in. Focus row **1**'s stand-in (not the last row), release, and expect `[data-move-handle]` of row 1 to be focused. It is red on `d2bdaed0`. |
| QLT-02 | **Major** | `tests/e2e/estimate-tree.spec.ts:530-534` (`:484`, AQP-448 TB-5) | DL-551 merge term (`:484` green on attempt 1 at three widths); DL-233 | After `page.reload()` and `showTree()`, `:530` Tabs from row 1 and `:532` expects `handleOf(page, '1')`. That locator matches by name, so it now passes **on the stand-in**. `:533` Tabs again and `:534` expects "Add under 1", which exists only after the arrival. In the same early window that failed `master` (Tab before arrival), the walk still fails, now at `:534`. If the body is not in yet, the second Tab goes to row 1.1's link. If it arrives between the Tabs, QLT-01 drops focus to `<body>` (row 1 is the first of 4 rows). Fixing QLT-01 shrinks this to "the body not in by the second Tab", a window of milliseconds, but does not close it. | The run of record, and the `master` push after it, can go red on `:484` (or on any fresh-load walk that goes past the handle) with the same frequency as before. That is a merge-term failure that DL-551 would turn into a revert. Product behaviour is acceptable: before the arrival there is no "+" to reach, and DL-551 asks only for the handle. | Test only, and for master to rule because it touches a TB case. The early window is now covered on purpose by QLT-02's held-chunk case, so in `:484` after `showTree()` wait for the precondition `await expect(handleOf(page, '1')).toHaveAttribute('data-move-handle', '')` (the real handle) before the walk. That is a new precondition, not a loosened time-out. Apply the same to any other walk that starts within moments of a fresh load and goes past the handle. `:720-726` presses Enter on the handle to open its menu. The others, after adds and requests, are well past the arrival. The alternative, stand-ins for "+" and "-" too, costs bytes and complexity for no user gain. |
| QLT-03 | Minor | `row-actions.tsx:95`, `:102-106` | Brief ("no focus steal") | With a module-level flag, a focused stand-in that unmounts for another reason (its row removed or re-keyed by a re-read before the arrival) leaves the flag set to its id. That is only after the "assign when focused" variant of the QLT-01 fix. A later mount of a row with that id and an arrived body would then take focus from wherever it is. | Rare, but a focus steal. | The per-row `useRef` fix in QLT-01 removes it. |
| QLT-04 | Info | `row-actions.tsx:108` | UX look | The stand-in has no icon: the box shows an empty ghost square until the grip icon arrives. The size is right, so nothing shifts. | Brief. Visible on hover or on the open row on touch. | Optional, after G8, if bytes allow: a CSS-only grip (no `lucide-react` in the first load). |
| QLT-05 | Info | `row-actions.tsx:76-80` | — | The swap removes a focused button and focuses one with the same name in the same task, so screen readers may announce "Move …, menu button" a second time. `aria-busy` on a button is not read consistently by all screen readers. | One extra announcement. | None. |
| QLT-06 | Info | run 47374040803 | DL-551 red proof | The red proof is sound. The earlier hold on a file name (`f78e2c52`) was rightly replaced by a hold on the content (`76f5b212`). | — | — |
| QLT-07 | Info | `row-actions.tsx`, `row-actions-body.tsx` | — | Praise. The stand-in sits in the body's own `TOOLBAR_BOX`, so the no-shift rule is now true by construction rather than by matching a calc. Its cleanup timing is right: React runs a deleted function component's layout-effect cleanup while recursing into the deleted host subtree, before the host node is removed, so `activeElement` is still the stand-in at that moment. | — | — |

## Hand-off notes for master's ruling
- **Not mergeable as is:** QLT-01 is Critical (a DL-551 fix behaviour unmet for every real tree). QLT-02 is Major (the `:484` merge term is still exposed to the race).
- The QLT-01 fix is a few lines (a per-row `useRef`, with no byte cost to speak of), plus extending `:1311` to 2+ rows. QLT-02 is a test precondition that needs master's word. Both fit inside the 04:30Z Sat 5 Dec time-box if started now.
- Stage 11b and the E2E of run 47379514593 still have to be read when the run completes.

---

# Round 2 — head `06bb15dd` (DL-557), run 47387807636

| Field | Value |
|-------|-------|
| Commits reviewed | `75cc5cd5` (tests only, the DL-557 red proof) and `06bb15dd` (the QLT-01 fix, a row-top check, the first-load wait) on `d2bdaed0`; base `18121a2f` |
| Red proof | run 47381482844 (`75cc5cd5`): the three-row case `estimate-tree.spec.ts:1369` failed at [mobile], [tablet] and [desktop] on both attempts, at `toBeFocused` on 1.1's real handle after the release. Adequate: it fails by the mechanism. |
| Run of record candidate | run 47387807636 (`pull_request`, `06bb15dd`, attempt 1): **red**. "Stages 1 to 11b" failed at the unit tests, so **Stage 11b never ran**. E2E shards 1, 2 and 4 failed, shard 3 green. |
| **Verdict** | **REQUEST CHANGES** (two Blockers, both small, plus one Major that needs master's word) |

| Severity | Count (round 2) |
|----------|-----------------|
| Blocker | 2 (QLT-08, QLT-09) |
| Critical | 0 (QLT-01 fixed) |
| Major | 1 (QLT-10; QLT-02 fixed as ruled) |
| Minor | 0 (QLT-03 removed by the fix) |
| Info | 1 new (QLT-11) |

## Prior findings
| ID | Status | Evidence |
|----|--------|----------|
| QLT-01 Critical | **Fixed** | `row-actions.tsx:73-81`: `const standInHeld = useRef(false)` per row, passed to `HandleStandIn` as `held`. Its layout-effect cleanup writes `held.current = activeElement is this stand-in`, and the row's layout effect (deps `[Body]`) reads and clears it. The module-level `standInHadFocus` is gone, and the unit guard pins `arrived` as the module's only `let`. The child cleanup (mutation phase) runs before the parent's layout effect (layout phase), so there is no cross-row overwrite and no stale flag. The three-row case (middle row focused) passed at 3 widths in this run. |
| QLT-02 Major | **Fixed as ruled (DL-557 (a), (b))** | `:527` and ruleP `:721` (`'menu'` only) wait for `toHaveAttribute('data-move-handle', '')`. There is no timeout, retry or `test.slow` change. The PR body names both walks. `:484` passed at all 3 widths in this run. |
| QLT-03 Minor | **Removed** | No module flag remains. |
| DL-557 (c) | **Met** | The three-row case: rows seeded in the database before `goto`; Tab from 1.1's link and Shift+Tab from 1.2's link land on 1.1's stand-in; Enter and Space give no menu item and leave the order unchanged; on release, 1.1's real handle has focus. Row tops relative to the tree are equal before and after (pixel check added in `06bb15dd`). |

## The `estimate-first-load.spec.ts:166-169` change (master asked: changed or weakened?)
**Changed, not weakened.** Before, the case required "the request count rose after the hover". That raced, because the pointer could meet the handle as it was drawn (42 before and after, run 47381482844). Now it requires that the drag code's own chunk (`url.includes('tree-reorder')`) has been requested, whenever that happened in the first open, before the drawer closes. The step's job is to account the drag code to the first open, and it still does: it is now tied to the right file rather than to any script. The strict check, "the second press requests no script" (`:177`), is unchanged. The name match is valid on the server this spec uses: `next dev`, where the chunk is `…/src_components_features_estimate-workspace_tree-reorder_ts_….js` (seen in this run's log). If the spec ever moves to the production build, the match would fail loudly (the poll times out), not pass silently. What the hover itself triggers (`preloadReorder`) is covered by the AQP-406 and move-handle tests, not this one. It passed on attempt 1 at [mobile] in this run.

## New findings
| ID | Severity | File:line | Issue | Impact | Fix |
|----|----------|-----------|-------|--------|-----|
| QLT-08 | **Blocker** | `tests/e2e/estimate-tree.spec.ts` `holdHandleChunk` (route handler) and the two QLT-02 cases' `page.unroute(SCRIPT)` | After release, the real handle takes focus, and its `onFocus` preloads the drag chunk (`tree-reorder`). That request goes through the still-installed route, which calls `route.fetch()`. The test then ends while the fetch is in flight, giving `Error: route.fetch: Test ended` (each time with `GET …tree-reorder_ts_….js`). Playwright counts these as "errors not part of any test": 1 in shard 1, 2 in shard 2, 2 in shard 4, so **those shards exit 1 even where every test passed** (shard 1: 681 passed, 0 failed, 0 flaky, exit 1). | The run of record cannot be green. | End both cases with `await page.unrouteAll({ behavior: 'ignoreErrors' })` (the pattern `estimate-review-first-paint-move.spec.ts` uses in its `afterEach`) in place of `page.unroute(SCRIPT)`, or `try { … route.fetch … } catch { /* page closed */ }` inside the handler. Either way the hold is unchanged. |
| QLT-09 | **Blocker** | `src/components/features/estimate-workspace/row-actions.tsx:73` (a comment) | The new comment contains "#948", which `tests/unit/tokens.test.ts` AC-1 ("finds 0 hex colours in src outside globals.css") reads as the hex colour `#948`. 1 unit test failed, so "Stages 1 to 11b" stopped before Stage 11b. | No CI-measured bytes, and the unit stage is red. | Write "PR 948" (or "the review of the stand-in fix") in the comment. Then read Stage 11b on the next run (≤ 193,500 B). |
| QLT-10 | **Major** | `tests/e2e/estimate-tree.spec.ts:52-58` (`handleOf`, `moveFromMenu`), `:1296-1299` (AQP-406 AC-9); `tests/e2e/estimate-review-tree.spec.ts:64-71` (ED-22) | The stand-in has the handle's name **by design** (DL-551), so every by-name handle locator now resolves to it **at once**. Before, the same locator auto-waited for the real handle. Any test that **presses** the handle right after a fresh load presses a button that does nothing, and its menu never comes. In this run: ED-22 [desktop] (`reviewButton(page, 'Move', '1.2').focus()` and Enter just after `openedByTheLead`, so "Move up" is never found) and AC-9 [tablet] (`moveFromMenu` just after `openTreeWithTwoSubParts`; `menuitem 'Move up'` click hits the 30 s test timeout). Both **flaky** (green on retry). `:1213` and `:919`, flaky in the red run, fit the same pattern. DL-557 (b) limited the precondition to `:484` and ruleP `'menu'`; these walks also go past the handle after a fresh load. | Flakes that this PR builds in, on the run of record and on every later `master` push (DL-233). The product behaviour is as DL-551 accepts: an early press does nothing. | Test only, and needs master's word because it widens DL-557 (b). Make the **press** helpers target the real handle: `handleOf = rowButton(page, 'Move', slNo).and(page.locator('[data-move-handle]'))` (Playwright then auto-waits for the arrival, as it did before the stand-in). Keep a by-name locator (for example `moveNamed`) for the early-window focus checks (`:1336`, `:1369`, ruleP `'link'`/`'handle'`, `:530-532`). Do the same for `reviewButton(page, 'Move', …)` in `estimate-review-tree.spec.ts`. That is a locator made more exact, not a wait or time-out loosened. Then grep every `handleOf(…).click()`, `.press(…)` and "focus then Enter" on a handle for its distance from a fresh load. |
| QLT-11 | Info | CI logs | The `route.fetch` call logs print the test session's CSRF token (the session token is masked). It is a throwaway CI test session, not a secret of any environment. | None. | Optional: the QLT-08 fix removes these logs. |

## Hand-off notes for master
- **Not mergeable on this run:** QLT-08 and QLT-09 make it red by construction. Both are one-line or few-line test and comment fixes. QLT-10 needs master's word to widen DL-557 (b) to the press helpers, or the run of record will very likely show the same flakes.
- Stage 11b must be read from the next run (none was produced here).
- The product change itself (the stand-in plus the per-row ref) is now correct on every DL-551 behaviour.

---

# Round 3 — head `3966f992` (DL-559 replay), run 47430249731

| Field | Value |
|-------|-------|
| Commits | `9cce61fe` (QLT-09: the comment reworded), `1fc8d79e` (DL-559 cases (i) to (iv) and QLT-08, tests only), `3966f992` (the replay) |
| Red run | 47426719136 (`1fc8d79e` on `9cce61fe`'s code; shard 1 cancelled by the push, shard 3 green, shards 2 and 4 read) |
| Run of record | 47430249731 (`pull_request`, attempt 1): **red**. "Stages 1 to 11b" failed at `npm audit` (outside the PR, see below), so **Stage 11b is unmeasured again**. Shard 4 failed on DL-559 (ii). Shard 2 green with 1 flaky (the three-row case). Shards 1 and 3 green. |
| **Verdict** | **REQUEST CHANGES** (the code meets DL-559; one new test has never run to its assertions, and one is flaky) |

| Severity | Count (round 3) |
|----------|-----------------|
| Blocker | 1 (QLT-13) |
| Critical | 0 |
| Major | 1 (QLT-14) |
| Minor | 1 (QLT-15) |
| Info | 3 (QLT-16 to QLT-18) |

## The code against DL-559 (a) to (e): PASS on a code read
- **(a)** `HandleStandIn` records from `onClick` only (a click; or Enter and Space as `detail 0`, so `'keyboard'`) and from `onKeyDown` ArrowDown. A local drag latch (pointer capture, `moved` once |dy| ≥ 4 px while a button is down, the handle's `DRAG_START_PX`) stops a pointer click that ended a drag. Case (iv) drags 30 px and back to 1 px, so it needs the latch, not the distance at release. A finger drag on the stand-in scrolls (no `touch-none`) and is cancelled.
- **(b)** `onBlur` clears the press (case (iii)). On arrival, `ReplayPress` plays only if `document.activeElement`'s `aria-label` is this row's handle label, and focus gets there only by the QLT-01 hand-over. The labels carry the Sl. No, so they are unique per row.
- **(c)** One `useState` value, not a counter. Enter's keydown is not recorded, only its click. `ReplayPress` plays once (`played` ref).
- **(d)** It calls `first.activate(press === 'keyboard')`, the handle's own open path, and nothing else. It records nothing while `busy` and plays nothing if the row is `unavailable` at arrival.
- **(e)** The "+", the "-", the reveal rule, `TOOLBAR_BOX`, press-hold and the delete path are unchanged. Rule P2's capture-phase stop still keeps a blocked press from reaching the stand-in's React handlers.

## Run of record 47430249731
- **QLT-08 holds** (DL-559 note (5)): 0 "Test ended" lines and 0 "errors not part of any test" in all four shards. Each shard ended on its own summary.
- **Attempt 1, ✓ at every width it runs at:**
  - `:484`; `estimate-review-tree.spec.ts:64` (ED-22, which failed on both attempts in the red run); `:1296` (AQP-406 AC-9); `:1286`; `:919`; `estimate-tree-names.spec.ts:425`; DL-559 (i) `:1418`; (iii) `:1464`.
  - `:1213` at [desktop] and [tablet] (it skips at [mobile]).
  - (iv) `:1486` at [desktop] (mouse only); first-load AC-2 at [mobile] (phone only).
- **✘** DL-559 (ii) `:1445` [desktop] on both attempts. **Flaky** the three-row case `:1376` [tablet] (green on retry).
- **Outside the PR:** "Stages 1 to 11b" passed lint, tsc and unit (587 files / 12,771 tests), then `npm audit --omit=dev --audit-level=high` exited 1 on a new high advisory: `cross-spawn` 7.0.0 to 7.1.0, GHSA-w3gc-668g-rf8f, in the production tree. #948 changes no package or lock file, so this fails every PR and `master` until master rules on it (sent to master at once). Stage 11b has not been measured on any head of this PR.

## Findings (round 3)
| ID | Severity | File:line | Issue | Impact | Fix |
|----|----------|-----------|-------|--------|-----|
| QLT-13 | **Blocker** | `tests/e2e/estimate-tree.spec.ts:1445-1451` (DL-559 (ii)) | In the red run **and** on the fix head, (ii) failed at [desktop] on both attempts with **"Test timeout of 30000ms exceeded"**, never with an assertion. So its "red" was not by the mechanism, and the pointer replay (DL-559 (a), "a click") has **never been seen working in a browser**. The likely stall is `handleOf(page, '1.1').click()` on the `sr-only` stand-in (1 px, clipped): with a mouse the toolbar shows only while its row is hovered, and the case does not reveal it first. Case (iv) hovers `part(page, '1.1')` first, and `reveal()` (`:130`) exists for this (AQP-448). The masked step (QLT-15) prevents certainty. | The run of record cannot be green, and one DL-559 behaviour is unproven. | `await reveal(page, '1.1')` before the click. Then prove it red on `9cce61fe`'s code **by the mechanism** (`aria-expanded` stays "false", or `menuitem` count 0 after release), and green on the head. If it still times out, read the trace in the `error-context` artifact to find the step. |
| QLT-14 | **Major** | `estimate-tree.spec.ts:1376` (the three-row case, DL-557 (c)) | Flaky at [tablet]: attempt 1 hit the 30 s **test** time-out (step masked, QLT-15) and the retry passed. It is the core case of DL-557. A likely contributor: while the hold is installed, **every** script of the dev-server page goes through `route.fetch()` + `text()` (to find the handle's chunk by content), which slows the page load inside the 30 s budget on a slow shard. | A flake on the run of record (DL-233). The same can hit (i) and (iii), which share the helper. | Find the step from the trace first. Then make the hold cheaper rather than the time-out longer: for example, pass every request through untouched with `route.fallback()` once the handle's chunk has been found, or read the text only of `/_next/static/chunks/` requests made after `openTree…` started. A `test.slow()` on these cases would be a new time-out budget and needs master's word. |
| QLT-15 | Minor | `estimate-tree.spec.ts:1339-1342` (`stop`) | After a test time-out, `stop()` in `finally` calls `page.unrouteAll()` on a closed page and throws "Target page, context or browser has been closed". The report then shows that error instead of the step that hung (both failures above). | Failures cannot be diagnosed from the log. | `if (!page.isClosed()) await page.unrouteAll({ behavior: 'ignoreErrors' })` (or a try/catch round it). |
| QLT-16 | Info | `row-actions.tsx` (`pressed`) | `pressed` is never cleared after arrival, so `openOnArrival` stays on the body and `ReplayPress` stays mounted while the handle shows its trigger. It is safe today: `played` stops a second play, and `MoveHandle` is never remounted under the same row. | — | Optional: clear it once the body has rendered (or keep it in a ref read once). |
| QLT-17 | Info | `move-handle.tsx` (`ReplayPress`) | If a row is renumbered or renamed while the buttons are held, the label no longer matches and nothing plays. It fails safe (the press is simply lost). | — | — |
| QLT-18 | Info | DL-559 (b) | On Safari (iOS) a tap does not focus a button, so an early tap is never replayed (as noted before the build, and in (ii)'s skip reason). The touch projects skip (ii) and (iv). | Accepted by DL-559 as written. | — |

## Hand-off notes for master
- The product code meets DL-559 (a) to (e) and DL-551. The remaining work is in the tests (QLT-13 Blocker, QLT-14 Major, QLT-15 Minor), plus the `cross-spawn` audit failure, which blocks every run and Stage 11b.
- ED-22 and AQP-406 AC-9 (QLT-10 in round 2) now pass on attempt 1: the replay resolves them, as option (1) intended.

---

# Round 4: head `628cf6eb` (round 3 test fixes), run 47493786034

| Field | Value |
|-------|-------|
| Commits | `4840c2bb` (QLT-13 reveal, QLT-14 cheaper hold, QLT-15 `isClosed` guard; tests only), `4ddabe6b` (temporary red proof: no replay) and `628cf6eb` (its undo). `src/` is identical to `3966f992`. The branch is 0 behind `master` `7d256244` (includes the `cross-spawn` 7.1.1 fix, #955). |
| Red run | 47467043501 (`aa9661de`, no replay). (ii) [desktop] failed on the **assertion** at `:1465` on both attempts. (i) failed on the assertion at `:1439` at [mobile] and [tablet] on both attempts, and at [desktop] on the retry; [desktop] attempt 1 was a `page.goto` time-out (QLT-19). (iii) and (iv) passed. It counts under DL-562 (8) (assertions, not time-outs). |
| Run of record | 47493786034 (`pull_request`, attempt 1): **all required checks green** (Stages 1 to 11b, E2E 4/4, "Stages 1 to 11" aggregate). |
| PR review | 6201510056 (COMMENT); the QLT-13 thread reply is discussion_r4809878640 |
| **Verdict** | **REQUEST CHANGES** on one Major, test-only (QLT-19). 0 Blocker and 0 Critical, so the DL-562 (8) condition is met. |

| Severity | Open (round 4) |
|----------|----------------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (QLT-19) |
| Minor | 1 (QLT-20) |
| Info | 1 (QLT-21) |

## Prior findings
| ID | Round 3 | Round 4 |
|----|---------|---------|
| QLT-13 | Blocker | **Fixed.** `reveal(page, '1.1')` runs before the click. The red run fails by the mechanism, and the run of record passes (ii) at [desktop] on attempt 1. |
| QLT-14 | Major | **Fixed as written** (`route.fallback()` once the handle's chunk is found, plus a framework list, see QLT-20). The three-row case `:1383` passed on attempt 1 at all three widths. The time-out it was raised for now has a named cause, QLT-19. |
| QLT-15 | Minor | **Fixed.** The round 4 failure log names `page.goto` at `:475` as the step that hung, with no "Target page… closed" error. |

## Run of record 47493786034
- **Stage 11b:** `/estimates/[code]` **gzip 193,121 B** (limit 200,000; headroom 6,879). That is within the DL-468 target of 193,500 B and the DL-541 ceiling of 194,100 B, and +449 B on #939's 192,672 B. This is the first measurement on a #948 head.
- Stages 1 to 11b: lint, type-check, unit (587 files / 12,771 tests), `npm audit` (0 high), build, integration and changed-code coverage all ✓.
- "Test ended" / "not a part of any test": 0 in all four shards (QLT-08 holds).
- **Attempt 1, ✓ at every width each case runs at:**
  - `:484`, `estimate-review-tree.spec.ts:64` (ED-22), `:1296`, `:1286`, `:1261`;
  - the DL-551/557 walks `:1354` and `:1383`;
  - DL-559 (i) `:1425` and (iii) `:1473` at all three widths, and (ii) `:1452` at [desktop];
  - first-load AC-2 (`estimate-first-load.spec.ts:154`) at [mobile].
- **Flaky (green on retry):** DL-559 (iv) `:1495` [desktop], a `page.goto` time-out on attempt 1 (QLT-19); `approve.spec.ts:312` [desktop] (QLT-21, outside the PR).

## Findings (round 4)
| ID | Severity | File:line | Issue | Impact | Fix |
|----|----------|-----------|-------|--------|-----|
| QLT-19 | **Major** | `tests/e2e/estimate-tree.spec.ts:1330-1341` (`holdHandleChunk`) with `:475` | The hold is armed before `page.goto`, which waits for `load`. The buttons' chunk is asked for by `import()` in a mount `useEffect` (`use-lazy-component.ts:23-26`), loaded through an inserted `<script>`. If that happens before `load`, `load` waits for the held chunk, and the release only comes after `goto` returns. Deadlock until the 30 s test time-out. Seen in the red run ((i) [desktop] attempt 1) and **on the run of record** ((iv) [desktop] attempt 1). | Flaky required check (DL-233) across the six hold cases at every width. Product not affected. | Add a `waitUntil` parameter to `openTreeWithTwoSubParts` (default `'load'`) and pass `'domcontentloaded'` from the six hold cases; `waitUntilTheTreeIsLive` already waits for hydration. Caught by the six cases passing on attempt 1 at every width; a deterministic check is a hold never released while the `goto` still returns. |
| QLT-20 | Minor | `estimate-tree.spec.ts` (`FRAMEWORK_SCRIPT`) | The list holds webpack chunk names, but `next dev` on Next 16 with no bundler flag runs Turbopack, whose dev chunks have path-based names. So the list probably matches nothing. Not verified in a browser. | The saving is probably only the bypass after the find. | Log the dev chunk URLs once and fix the list, or drop it. |
| QLT-21 | Info | `tests/e2e/approve.spec.ts:342` (outside the PR) | Flaky at [desktop]: the approved price stayed visible after "Approved and locked."; the retry passed. No open issue. | Likely a `master` flake. | Recommend a DEF or follow-up for the hardening window. |

## Hand-off notes for master
- QLT-13 is closed, and there is no new Blocker or Critical: the DL-562 (8) condition is met.
- The one Major (QLT-19) is a small test-only fix. Whether it lands before merge or goes to the §9 (3) hardening window is master's ruling. On the review scale a Major is REQUEST CHANGES.

---

# Round 5: head `c05c82f3` (QLT-19 and QLT-20 fixes), run 47496782846 (DL-564)

| Field | Value |
|-------|-------|
| Commit | `c05c82f3`: `tests/e2e/estimate-tree.spec.ts` only (13+/13-). The six hold cases open the page at `domcontentloaded`, and the webpack-name filter is dropped. 0 behind `master` `7d256244`; `src/` unchanged since `3966f992`. |
| Run of record | 47496782846 (`pull_request`, attempt 1): **all six jobs green** (Stages 1 to 11b, E2E 4/4, the "Stages 1 to 11" aggregate). |
| PR review | 6201720998 (COMMENT); the QLT-19 thread reply is discussion_r4810037257 |
| **Verdict** | **REQUEST CHANGES** on one new Major, test-side (QLT-22). **Every DL-564 term is met**; 0 Blocker and 0 Critical. |

| Severity | Open (round 5) |
|----------|----------------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (QLT-22) |
| Minor | 0 |
| Info | 0 |

## DL-564 terms
- Test files only, 0 behind: ✓
- 11b: `/estimates/[code]` gzip **193,121 B**, under the 193,500 B target ✓
- Attempt 1, no flaky entries, at every width each case runs at: ✓
  - (i) `:1425` and (iii) `:1473` at three widths; (ii) `:1452` and (iv) `:1495` at [desktop] (they skip at [mobile] and [tablet] by design);
  - the held-chunk walks `:1353` and `:1383`;
  - `:484`, `:1286`, `:1261`, `:1296`, `estimate-review-tree.spec.ts:64`;
  - the fresh-load walks (`estimate-first-load.spec.ts`).
- "Test ended": 0 in all four shards; `page.goto` time-outs: 0 ✓

## Prior findings
| ID | Round 4 | Round 5 |
|----|---------|---------|
| QLT-19 | Major | **Fixed** (six hold cases at `domcontentloaded`; other callers keep `load`; no `goto` time-out on the run of record) |
| QLT-20 | Minor | **Fixed** (filter dropped; comment explains the Turbopack chunk names) |
| QLT-21 | Info | Handed to master as a provisional Sev-1 DEF; not tracked here |

## Findings (round 5)
| ID | Severity | File:line | Issue | Impact | Fix |
|----|----------|-----------|-------|--------|-----|
| QLT-22 | **Major** | `tests/e2e/estimate-tree.spec.ts:1131-1145` (AQP-406 AC-1 drag), with `row-actions.tsx:111` | Flaky at [desktop]: on attempt 1 `[data-drop-line]` was never visible at `:1145`; the retry passed (it passed in every earlier #948 run). Inferred cause, introduced by #948: the stand-in carries the handle's accessible name, so `handleOf(page, '1.2')` resolves to it before the buttons arrive (on `master` the box was `aria-hidden`, so the locator waited). A drag on the stand-in moves nothing by DL-559 (iv). The same exposure is in `:1156`, `:1192`, `:1213`, the helper at `:246` and `estimate-tree-width.spec.ts:264`. Not proven: the run uploaded no artifacts. | Flaky required check (DL-233) on the existing drag tests at [desktop] and [tablet]. The product behaviour is accepted by DL-559 (iv). | Wait for `[data-move-handle]` in `openTree` and `openTreeWithTwoSubParts` unless the case holds the chunk, or before each drag, as `:527` and `:721` do. |

## Hand-off notes for master
- DL-564 is met. QLT-22 is outside DL-564's list but in this PR's area and caused by the stand-in. It is a small test-only fix. Whether it lands before merge or goes to the §9 (3) hardening window is master's ruling.

---

# Round 6: head `99d77355` (QLT-22 drag wait), run 47500145563 (DL-565)

| Field | Value |
|-------|-------|
| Commit | `99d77355`: `tests/e2e/estimate-tree.spec.ts` only (+9). `waitForRealHandle` before every handle drag. 0 behind `master` `7d256244`; `src/` unchanged since `3966f992`. |
| Run of record | 47500145563 (`pull_request`, attempt 1): **all six jobs green** |
| PR review | 6203533808 (COMMENT); the QLT-22 thread reply is discussion_r4811352852; label `review:quality-approved` |
| **Verdict** | **APPROVE**. No finding is open at any severity. |

| Severity | Open (round 6) |
|----------|----------------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Info | 0 |

## Code read
- `waitForRealHandle(page, slNo)` = `expect(handleOf(page, slNo)).toHaveAttribute('data-move-handle', '')`. The stand-in never carries that attribute, and the check needs no visibility.
- It is called right after the page opens and before any choose, measure or press, on the dragged row, at exactly the five handle drags: AQP-406 AC-1 `:1135`, `:1161`, `:1198`, `:1220` and the AC-6 touch drag `:1246`.
- An independent `git grep` finds the same list as the PR body. The other hits are not handle drags:
  - row presses at `:246`, `:902`, `:950`, `:960`;
  - `estimate-tree-names.spec.ts:360` and `:458`;
  - `button-pressed.spec.ts:64`;
  - the tree-width separator in `estimate-tree-width.spec.ts:264`.
- DL-559 (iv) `:1504` drags the stand-in on purpose and gets no wait.
- Presses, keyboard, focus and DL-559 (i) to (iv) are unchanged.

## Prior findings
| ID | Round 5 | Round 6 |
|----|---------|---------|
| QLT-22 | Major | **Fixed.** Correction to round 5: `estimate-tree-width.spec.ts:264` (a separator drag) and `:246` (a row press) were wrongly listed as exposed. |

## Run of record 47500145563
- 11b: `/estimates/[code]` gzip **193,121 B**, under the 193,500 B target.
- Every drag case on attempt 1:
  - `:1135`, `:1161`, `:1198`, `:1220` at [desktop] and [tablet];
  - `:1246` at [mobile].
- On attempt 1 at every width each runs at:
  - `:488`, `:1270`, `:1295`, `:1305`, `:1362`, `:1392`;
  - DL-559 (i) `:1434` and (iii) `:1482` at three widths; (ii) `:1461` and (iv) `:1504` at [desktop];
  - `estimate-review-tree.spec.ts:64` at three widths;
  - `estimate-first-load.spec.ts`.
- 0 failed attempts in any `estimate-tree*` or `estimate-review-tree` case. 0 "Test ended" lines and 0 `page.goto` time-outs.
- Outside the PR, for master: `estimate-cleared.spec.ts:84` [mobile] in shard 1. Attempt 1 timed out on `toHaveCount` for `#review-calculate` at `:93`; the retry passed.

## Hand-off notes for master
- Rounds 1 to 6 have closed QLT-01 to QLT-22. Each was Fixed, accepted as Info, or handed to master (QLT-21). The product change meets DL-551 and DL-559 (a) to (e), and the first-load budget holds at 193,121 B. Quality has no objection to the merge under DL-565 and DL-566.
