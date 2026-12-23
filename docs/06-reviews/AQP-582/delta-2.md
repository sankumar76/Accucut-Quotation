# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Delta review 2

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), delta review under DL-747 after `delta-1.md` (and its amendment 1) |
| Review round | 3 (delta 2) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (draft) |
| Previous reports | `combined-security-quality.md` (at `e2108edc`), `delta-1.md` (at `7a1009a7`, with amendment 1) |
| Delta reviewed | `7a1009a7..c1f047c5`, 6 commits: `8b28c738`, `de684292`, `a8aa297a`, `88d8d2a5`, `ac359c23`, `c1f047c5` |
| Base (`master`) | `4f1be5cd2cb84418c56a9954c7120e904094f7e7`, still the merge base: no rebase and no re-stamp |
| Delta size | 9 files, +336 / -13 (4 source files, 1 new helper, 4 test files). No migration and no safety rule changed, so DL-747 (6) does not call for a full re-read |
| CI (as relayed by the orchestrator, run 49169647530 on `c1f047c5`) | E2E shards 1 to 5 green at all three widths, including `customers.spec` :460, :494, :525, :586 and `pre-hydration-submit` :149. Stage 7 failed only on the unzipper advisory (DL-756); the audit also lists glob GHSA-c6wh-w8c3-cv3g (moderate, under the "high and above" gate). **Stages 8 to 11b were skipped again**: build, migrations and drift check, integration tests and changed-code coverage have still not run in CI. I did not run CI myself |
| Date | 2026-12-13 |
| **Verdict** | **REQUEST CHANGES** (one Major, SQR-29; no Blocker or Critical) |

## Summary

**SQR-03 and SQR-04 are closed.** The guard is now installed once for the life of the page and told the address. Back asks on a dirty form, and the E2E case that failed at line 602 is green. The phone row's format rule now shows on blur through one shared function, and the case that failed at line 533 is green. The `exact: true` locators fix a test fault and weaken nothing.

**Nothing in `src/lib/estimates` changed** (`git diff --stat 7a1009a7..c1f047c5 -- src/lib/estimates` is empty). `tests/unit/leave-guard.test.ts` gains three cases and loses none.

**One new Major (SQR-29).** After a Save, the guard's own extra entry is left on top, and **the page's own entry keeps `?edit=1`**. `mustTellGuardAddress` is correct for what it decides. But two paths that are now possible are not tested in a real browser:

1. A second edit after a Save, then Back.
2. The developer's declared residual risk: `router.refresh()` may rewrite the current entry without the guard's mark.

Each of these can put the person on a page drawn from a different address while they are typing. My reading of Next 16.4.5 makes that a real possibility. I could not prove it either way without a browser. **If the E2E asked for below shows typed text lost, SQR-29 becomes Critical (AC-5 data loss).**

| Severity | Open after this delta |
|---|---|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (SQR-29, new) |
| Minor | 4 (SQR-16 #1103, SQR-19 widened, SQR-25, SQR-26) |
| Info | 5 (SQR-23, SQR-24, SQR-27, SQR-28, new SQR-30) |

Closed in this delta: SQR-03 (Critical) and SQR-04 (Major, re-opened in amendment 1). The SQR-13 test fault is closed too.

## 1. SQR-03 and SQR-04

| ID | Status | Evidence at `c1f047c5` | Tests |
|---|---|---|---|
| SQR-03 | **Closed** | `use-customer-page.ts:110-125`: installed once (deps `[gate, router]`), with `handle.committed()` right after install. `:130-133`: on the dirty edge, the guard is told the address when no guard entry is on top, **then** the gate is marked, so the gate's notice reaches a guard that knows the address and pushes its entry. The flow before this delta (mark, then install) is now a named unit case | E2E `customers.spec.ts:586` green at three widths (as relayed); `leave-guard.test.ts` "SQR-03: …" (3 cases, including "a guard installed AFTER the notice is armed by `committed()`"); `leave-guard-customer-page.test.ts` (asynchronous history model) |
| SQR-04 | **Closed** | `customer-record-form.ts:113-116` `phoneRowProblem` is the one rule for blur and Save; `use-customer-record-form.ts:105-112` `blurPhone` sets the message on blur. The wording is unchanged (ux-spec 0.50) | E2E `customers.spec.ts:525` green; `customer-record-form-blur.test.ts` (new) |
| SQR-13 (test) | **Closed** | `customers.spec.ts:498-523`: `exact: true` on "Remove/Undo … phone number 1". No assertion was removed | — |

## 2. `mustTellGuardAddress` (`ac359c23`) and the residual risk

**What it decides, and whether it is right.** `customer-leave-address.ts:7-20`: tell the guard the address only when the form turns dirty and the current entry does not carry `GUARD_MARK`.

- **Never on the clean edge: correct.** On a Save, `dropEditFromAddress()` (`use-customer-page.ts:153-155`) rewrites the address of the current entry, which is the guard's. If the guard were told then, `ensureAddressed` would read `?edit=1` (its `armedFor`) against the new address. It would step off with `go(-1)`, and `?edit=1` would be on screen until the router's write landed. That is the regression `ac359c23` describes, seen in `pre-hydration-submit` :149.
- **Not while the guard's entry is on top: correct.** `tryArm` returns at once when armed, and a `committed()` there could only start a step.
- **On the dirty edge with no guard entry: needed.** A Cancel with nothing typed, or the `?added=1` clean-up, changes the address without the router. The guard arms only where it believes the page is (`tryArm`: `pathSearchOf(location) === shown`).

The unit model (`leave-guard-customer-page.test.ts`) is good for the guard's own logic. Traversals land later than the call, and `settle()` drains them. **It does not model Next's side**: what the router draws on a traversal, or what its history writer does to `history.state`.

### SQR-29: Major (new): after a Save, the history is [list, page entry with `?edit=1`, guard entry with the plain address], and two paths over it are untested

- **Where:** `src/components/features/masters/use-customer-page.ts:130-133, 153-155, 203`; `src/lib/masters/customer-leave-address.ts:18-20`.
- **AC:** AC-5 ("Leaving with unsaved changes asks"; Keep editing keeps what was typed).

**The facts.** When the page is opened with the pencil, the address has `?edit=1`. The guard arms with `armedFor = knownPage = …?edit=1` and pushes its entry with the same address. A Save then runs `dropEditFromAddress()`, which rewrites **only the current entry**, the guard's. From then on the page's own entry below it still says `?edit=1`. The guard is now installed for the page's life, so this state lasts until the person leaves.

**Path A: a second edit after a Save, then Back.** The person presses Edit (`startEdit` does not touch the address), types, and presses Back.
- The browser lands on the page's own entry, `…?edit=1`.
- The guard asks, which is right.
- But Next's own `popstate` handler also traverses to that entry's stored tree. In the App Router the page segment's cache key carries the search parameters, so the tree for `?edit=1` is not the tree on screen. Next can mount the page again with `startInEdit = true`, a fresh form.
- If it does, what was typed is gone before the person answers "Keep editing".
- Neither the unit model nor any E2E case covers a second edit after a Save. The E2E at :586 types once, never saves, and leaves.

**Path B: the declared residual risk.** `use-customer-page.ts:203` calls `router.refresh()` after a Save. Next 16.4.5's history writer (`next/dist/client/components/app-router.js:95-111`) replaces the current entry's state with `{ __NA, __PRIVATE_NEXTJS_INTERNALS_TREE }`. It spreads `window.history.state` into that only when `pushRef.preserveCustomHistoryState` is true, and the hard and normal navigation paths set it to false (`app-router-state.js:326, 438`). If the refresh's commit writes with that flag off, the guard's entry loses `GUARD_MARK`. Then, at the next dirty edge:
- `mustTellGuardAddress(true, state)` returns true.
- `committed()` runs while the guard is armed.
- `ensureAddressed` compares `armedFor` (`?edit=1`) with `shown` (the plain address). They differ, and `rowDirty()` is still false because the gate is marked on the next line. So the guard **steps off with `go(-1)`** and asks the router to readdress.
- That is a traversal onto the `?edit=1` entry at the first keystroke of the second edit, with the same remount risk as path A. It also repeats the "`?edit=1` on screen until the write lands" window that `ac359c23` removed for the Save itself.

**Path C (UX, smaller).** After a Save, a click on the side menu is taken by the guard and **replaces** the guard's entry (`leave-guard.ts:354-358`, "even a clean page takes the click"). History is then [list, customer `?edit=1`, next page]. Back from the next page opens the customer **in edit mode**, not read-only. Before this PR, Back landed on the read-only address.

**Impact:** if path A or B remounts the page, an Admin who saves, edits again and presses Back (or only types after a refresh that stripped the mark) loses typed changes. That is the AC-5 data loss SQR-03 was about, after one Save. The CI suite cannot see it, because no case saves and then edits again.

**Fix (smallest that removes the class):** never leave `?edit=1` on an entry under the guard. For example, treat `?edit=1` like `?added=1`: read it once on mount, keep edit mode in state, and take it off the address at once, before anything is typed (the `useEffect` at `use-customer-page.ts:97-99` already does this for `?added=1`). Then the page's own entry and the guard's entry always share one address, no traversal changes the search, and the mark no longer matters to `ensureAddressed`. A reload of an open form would then show the page read-only; the ux-expert should confirm that against SCR-12 "Row". If the reload behaviour must stay, the alternative is to write the plain address onto **both** entries after a Save: step off, `replaceState`, step back, with the guard's own `readdress`.

**Tests that catch it (E2E, three widths):**
1. Pencil, type, Save, Edit, type `X`, Back. The dialog shows. Keep editing. The field still holds `X` and the URL has no `?edit=1`. Back again, Leave without saving, and the list shows.
2. Pencil, type, Save, side-menu link, Back. The customer page shows **read-only** (or the ruled state).
3. A unit case in `leave-guard-customer-page.test.ts` where the state after a Save has no `GUARD_MARK` (the refresh's write). It asserts that no `go(-1)` is queued at the next dirty edge.

## 3. `c1f047c5`: `preventDefault` on mouse press of Add phone number

| Input | Effect | Regression? |
|---|---|---|
| Keyboard (Enter or Space on the focused button) | No `mousedown` is fired, so nothing changes. `onClick` runs and the new row takes focus (`focusId` in `addPhone`) | No |
| Touch | The compatibility `mousedown` comes just before `click`. Cancelling it stops the button taking focus, not the click. The new row takes focus | No |
| Screen reader (virtual cursor or switch "click") | Synthesised activation dispatches `click`. A cancelled `mousedown`, where one is sent at all, does not cancel it | No |
| Mouse | Focus stays in the row being typed in, so its blur message no longer moves the button between press and release. That is the reason given in ux-spec 0.49 for the action bar's buttons | No; it is the intended fix |
| `:active` styling in Firefox | As SQR-19: a cancelled `mousedown` may suppress `:active` | **SQR-19 widened** to include this button; still Minor, still a manual Firefox check |

This matches the action bar's pattern (`customer-action-bar.tsx`) and needs no ARIA change. **The E2E edits are additions**: "summary has gone" and "row 3 is visible" are waits for the page to settle before the next action. No assertion was removed or loosened.

### SQR-30: Info (new): the root cause of the Add flake is not proven

The commit says so itself. Two fixes went in together: the mouse-press guard, and the waits in the test. So it is not known which one turned the case green. It is worth watching for a flake in later CI runs. No change asked.

## 4. Open items

| ID | Severity | Status |
|---|---|---|
| SQR-16 | Minor | Open as agreed: GitHub tech-debt #1103 (lost update on concurrent edits) |
| SQR-19 | Minor | Open, **widened** to the Add phone number button (`c1f047c5`): a manual Firefox `:active` check before G8 |
| SQR-23 | Info | Left as agreed |
| SQR-24 | Info | Left as agreed |
| SQR-25 | Minor | Open: "Fields given" (audit text for an add) still needs the ux-expert's words in SCR-16. No change in this delta |
| SQR-26 | Minor | Open: a failed read on opening shows `error.tsx`, not the list with its own error (ux-spec 0.50 SQR-08). Hardening window unless the ux-expert rules otherwise. No change in this delta |
| SQR-27 | Info | Open (owner action): count-only query for legacy phones and names holding control or format characters, before the PR is marked ready |
| SQR-28 | Info | Open: stages 8 to 11b (build, migrations and drift, integration including INV16 to INV19 and the resync tests, changed-code coverage, JS budget) have still not run on any head of this PR since the fixes. They must be green on the head that merges |
| SQR-21 | Info | Left as agreed: owner actions go to the Dev Record at merge |

## 5. New Blocker, Critical or Major from the fixes

- **SQR-29 (Major)**, above. It comes from `8b28c738` (guard for the page's life) together with `ac359c23` (`?edit=1` taken off only the top entry).
- There is no other. The shared guard code is untouched. The blur rule reuses `phoneEntryProblem`. The mouse-press change is local to one button.

## Issues for other roles

- **developer:** SQR-29: the fix and the three tests above.
- **ux-expert:** confirm the behaviour of a reload of an open edit form if `?edit=1` is consumed on mount (SQR-29 fix option 1); SQR-25; SQR-26.
- **orchestrator / master:** SQR-28 (no merge without stages 9 to 11b green); SQR-21 and SQR-27 owner actions in the Dev Record.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-582/delta-2.md`
- Jira / GitHub updates: none (the orchestrator relays). CI result taken from the orchestrator's message (run 49169647530); I ran no CI wait. I read `node_modules/next` 16.4.5 in the cr04-s1 worktree, read only
- Open questions: SQR-29 fix option (ux-expert on reload of an open form); SQR-25; SQR-26
- Risks raised: none new in the register. SQR-29 may become Critical if the asked-for E2E shows typed text lost
- Recommended next agent: developer, for SQR-29 and its E2E, then delta review 3 of that commit only
- Verdict: **REQUEST CHANGES**. Open: Blocker 0, Critical 0, Major 1 (SQR-29), Minor 4 (SQR-16, SQR-19, SQR-25, SQR-26), Info 5 (SQR-23, SQR-24, SQR-27, SQR-28, SQR-30). Closed this delta: SQR-03, SQR-04, and the SQR-13 test fault.
