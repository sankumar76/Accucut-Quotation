# Review Report — AQP-540 (DEF-174) slice 3b, the tree area — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2); DL-594 (2) to (5) and notes (1) to (3)) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-540-slice-3b-tree-area` (PR #938). 12 commits ahead of `master`. Merge base `ac046b7f`; 1 behind `master` `f607cc73` (#970, which only changes `masters-table-actions.spec.ts`) |
| Commit reviewed | `d785df12` (`git diff ac046b7f d785df12`: 38 files, +1,400 / −284) |
| Date | 2026-12-06 |
| PR review | https://github.com/sankumar76/Accucut-Quotation/pull/938#pullrequestreview-6212010806 (COMMENT, single-token); label `review:quality-changes-requested` |
| **Verdict** | **REQUEST CHANGES** (1 Blocker, 2 Critical, 2 Major) |

## Summary
**Security is clean.**
- The one server change is `userId={viewer.id}` (`review-page.tsx:102`). It is the session user's own ID, on the LEAD/ADMIN branch only (`page.tsx:76-79`), and is used only as the key of the width the browser already stores for that person.
- No route, service, step-up, approval or delete code changed.

**NFR-002 holds.**
- `tree-column.tsx` (the Engineer's) takes the panels as elements and holds no figure.
- The review files import the Engineer's, never the other way round.

**The Engineer's page is unchanged (2e).** I checked this by reading the code.
- `PartsTreeArea` delegates to `TreeColumn` with `collapseOnOpen` and `rowLinks` off, so the new listener is never added there.
- The default classes are the old ones.
- The fold removed from `part-fields.tsx` was a no-op on SCR-05, because SCR-05 has no `[data-review-tree]`.
- No Engineer test was edited.

**The DL-594 test terms are met, with one exception.**
- The T5 and DL-555 cases would fail under the faults the PR body names.
- The DEF-176 case also fails under its fault, but it compares only a prefix of the order (QLT-04).

**The behaviour has three defects that the first CI run already shows:**
- **QLT-01 (Critical).** From 768 to 1023 px, a press on a row reloads the whole document instead of a soft navigation. The `window` capture listener closes the panel, and React commits that in the microtask before its own listener runs. `Link` never gets the press, and the browser follows the `href`. This breaks `replace` (DEF-149, PF-23) and the DL-488 hold. CI shows 12 `[tablet]` `leave-guard-history` failures.
- **QLT-02 (Critical).** The stand-in buttons' `aria-busy="true"` makes the review's figure tiles invisible until the column's code arrives (`figure-tiles.tsx:62-63`). This happens at every width. CI shows 3 `approve-override` failures and 2 flaky cases at desktop.
- **QLT-03 (Blocker).** The shard-balance unit test is red, at 728 / 729 / 726 / 727 tests per shard.

**Two Major findings:**
- **QLT-04:** the DEF-176 prefix above.
- **QLT-05:** below 768 px the tree has no fallback when its code is late or never comes.

| Severity | Count |
|----------|-------|
| Blocker | 1 |
| Critical | 2 |
| Major | 2 |
| Minor | 5 |
| Info | 3 |

## Checks Run (read only: no local build, Playwright or vitest, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `gh pr diff 938`; `git diff --stat ac046b7f d785df12` | 14 source files and 24 test files, all inside DEF-174 3b. No `tests/security/`, `scripts/`, `.github/` or config change. |
| CI run of this head | run 47674468038 (`pull_request`, head `d785df12`), read at about 17:05Z, **in progress** | **Stages 1 to 11b: failure.** eslint and tsc are green. vitest: 13,121 passed and 1 failed (`e2e-shards.test.ts:109`, QLT-03). Stage 11b was not reached. **Shard 3: failure:** 701 passed, 15 failed, 2 flaky, 8 skipped, 4 did not run. Shards 1, 2 and 4 were still running. |
| Shard 3 failures | job 146160929107 log | 12 `[tablet]` `leave-guard-history.spec.ts` cases: `:161`, `:171`, `:435`, `:439`, `:471`, `:550`, `:607`, `:638`, `:692`, `:978`, `:1034`, `:1260` (QLT-01). 3 `[desktop]` `approve-override.spec.ts` cases, `:246`, `:327`, `:375`. 2 flaky cases, `approve-override.spec.ts:433` and `approve.spec.ts:229` (QLT-02). |
| Base | `master` push run 47665971424 (`ac046b7f`) | success. #970 (`f607cc73`) adds no test, so QLT-03 comes from this branch. |
| Which server the E2E specs use | `playwright.config.ts:77` (`baseURL` is the development server); production is used only by specs that set `PRODUCTION_URL` | The tree-area spec runs on the development server, so the function-name matchers hold in CI (QLT-07). |
| Leave guard on the review | `leave-guard.ts:334-367`, `:566-568`; `first-load-leave.ts` is installed only by `estimate-workspace.tsx:138` | Used for QLT-01 and the DL-555 red-first check. |
| Width | `use-tree-width.ts:53-99`, `globals.css:59`, `tree-column-panel.ts:13` | QLT-13. |

## AC Conformance (ux-spec 0.41, SCR-06 "Parts tree on SCR-06", the 3b clauses)
| AC | Implemented in (file:line) | Tested by | Status |
|----|----------------------------|-----------|--------|
| LT-1 (left to 3b): `h2` head, no `details` | `review-tree.tsx` `ReviewTreeFrame` (`Card`, `CardHeader`, `CardTitle`) | `review-tree-card.test.ts:36-75`; `estimate-review.spec.ts` AC-1 | Met |
| LT-5: toolbar under the row; "Add main assembly" in the foot | Reused: `review-tree-editor.tsx` `TreePanel editable`; `tree-panel.tsx` | tree-area "LT-5" cases (`:218-258`) | Met |
| LT-5: none drawn on Approved | `tree-panel.tsx` `editable`; the locked path is `ReviewTree` | tree-area `:249-257` | Met |
| LT-6 ≥1024: persistent, sticky, 320, 240 to 400, drag, keys, Tree width | `tree-column.tsx:172-178`; `TREE_CARD_STICKY`; Engineer handle and menu | tree-area `:161-215` | Met |
| LT-6: one stored number shared with SCR-05 | `review-tree-column.tsx:19`, keyed by `user.id` as on SCR-05 (`page.tsx`) | tree-area `:157-159`, `:196-204` | Met |
| LT-6: stored width applied before the first paint | Applied when the island commits (`use-tree-width.ts:74-76`) | n/a | **Not met: a ruled gap** (DL-594 notes (2) and (3): its own hardening PR after #938). Verified to get no worse (QLT-13) |
| LT-6 768 to 1023: collapsible panel by a "Parts tree" button | `tree-column.tsx:160-178` | tree-area `:54-64`; AC-9 | **Not met as built:** choosing a row reloads the document (QLT-01) |
| LT-6 <768: button names the row, drawer, focus in, Escape returns, a row closes it and focuses the title | `tree-column.tsx:114-155`, `review-tree-column.tsx:47-64` | tree-area `:65-77`; AC-6 | Met, except under reduced motion (QLT-01). Before the code arrives the button is dead, and there is no fallback (QLT-05) |
| LT-6: no horizontal scroll at 360, 768, 1366 | n/a | `horizontalOverflow` in tree-area and AC-9 | Met (CI to confirm) |
| LT-6: deferred code, places empty, no change of layout | `TREE_WIDTH_RESERVE`, `ReviewColumnFirstPaint`, `TreeButtonStandIn` | DEF-176 case; `first-paint-move` | Layout met. **The stand-in hides the figure tiles** (QLT-02) |

## DL-594 Terms
| Term | Result | Evidence |
|------|--------|----------|
| (2a) each replaced assertion keeps the same user outcome | Met by the assertions. QLT-01 breaks the tablet outcome in the product | After a choice: `estimate-review.spec.ts:423` (`expectTreeFolded`: drawer closed, panel `aria-expanded=false` and the card gone, or the card stays), `:424-425` (the title has the focus). The button names the row: `review-inputs-block.test.ts:112-120`, tree-area `:76`. |
| (2b) sticky-bar focus protection stays | Met | `estimate-review.spec.ts:431` `expectFocusedClearOfStickyBars` after a choice, at 3 widths. `TREE_CARD_STICKY` and `TREE_COLUMN_PANEL` keep `scroll-mt` (`review-fold-scroll.test.ts:19-22`). |
| (2c) PR-body table of every changed master test | **Partly** (QLT-06) | PR body rows 20-33 |
| (2d) axe at three widths, drawer and panel open and closed | Met | `estimate-review.spec.ts:432` (closed after a choice, 3 widths), `:436` (drawer and panel open), `:566` (360, drawer open), `:575` (768, panel closed). tree-area `:80`, `:103`. `lead-warning.spec.ts` open and then closed. |
| (2e) Engineer page unchanged | Met by code read | `parts-tree-area.tsx` (delegates); `tree-column.tsx:75` defaults; no Engineer test in the diff. The Engineer suites, `tree-node-markup.test.ts` and the geometry guard are untouched (shards 1, 2 and 4 still to finish) |
| (3) LT-5 and LT-6 mapped clause by clause, with file:line | Mapped. The before-first-paint gap went to master and is ruled. QLT-01 is a "built differently" item | PR body table |
| (4) T5, DEF-176, DL-555; red first or why not | T5 and DL-555 verified. DEF-176 verified but a prefix (QLT-04) | Next section |

## Red-First Substitute (DL-594 notes (1) and (3)): code read against the faults named in the PR body
| Case | Named fault | Assertion(s) | Would it fail under the fault? |
|------|-------------|--------------|--------------------------------|
| T5 | The drawer, toggle or resize unmounts the part form | `:116` sets `data-kept` on the element itself; `:150` (count 1), `:151` (value), `:152` (still unsaved) | **Yes, verified.** A remounted form draws a new `<input>` without the mark, so `:150` fails, even where a draft restores the text. If the form were inside the panel, toggling at 768 px removes it; if inside the drawer, `:113` finds no field. |
| DL-555 | The guard is registered only when the lazy code arrives | `:336` (`gate.attempts > 0`); `:347`, `:348`; from 768 px `:357`, `:358`, `:361` | **Yes, verified.** `history.back()` from the entry above `/queue` (`:329`) would navigate with no alertdialog, so `:347` times out and `:348` sees `/queue`. From 768 px the row link soft-navigates, so `:357` fails first, then `:358` and `:361`, where the next row's field is empty. `:336` stops a vacuous pass. Nothing else on the review answers Back: `installFirstLoadLeave` is mounted only by `estimate-workspace.tsx:138`. |
| DEF-176 | The row's handle exists only when its code arrives (no stand-in) | `:300` (3 `[data-move-standin]`), `:303` (3 `Move 1` stops), `:309` (whole order equal) | **Yes, verified.** `:300` and `:303` fail directly, and `:309` fails because the order gains the handles. But the collected order is a prefix (QLT-04). |

## Findings
| ID | Severity | File:Line | Rule / AC / BR | Issue | Impact | Suggested Fix |
|----|----------|-----------|----------------|-------|--------|---------------|
| QLT-01 | **Critical** | `src/components/features/estimate-workspace/tree-column.tsx:91`, `:108`, `:172` | LT-6 (768 to 1023); DEF-149, PF-23; DL-488 | `onPress` runs in the capture phase on `window` and calls `setPanelOpen(false)`, a SyncLane update. React 19 commits it in the microtask checkpoint after the listener, so `#parts-tree-panel` and the pressed `<a>` are removed before React's root listener. React finds no mounted fiber and `Link`'s `onClick` never runs. On a clean page the guard returns early (`leave-guard.ts:339`), nothing prevents the default, and the browser loads the `href` in full. When the guard does take the press, the panel still closes (the developer's known item), and after "Keep editing" the focus has no element to return to. Under `prefers-reduced-motion` the Sheet has no exit animation and unmounts at once, so the phone has the same fault. | Every row choice at 768 to 1023 px is a full load. Each row stacks a history entry (PF-23a: Back gives the previous row, not `/queue`), the DL-488 in-flight hold never arms, and the island and its code load again. CI shard 3: 12 `[tablet]` `leave-guard-history` failures. The call log shows `navigated to ...?row=1#row-inputs`. | Do not unmount during the press. Either listen in the bubble phase on `window` and act only if `event.defaultPrevented` (by then `Link` has taken it, and a press the guard stopped never arrives because of its `stopImmediatePropagation`), or close the panel or drawer in an effect when the open row changes, and keep the press only for the focus intent. **Test:** at 768 and 360 px, mark `window.__sameDocument`, press another row, and assert the mark survives. Add a guarded press plus "Keep editing" that asserts the panel is still open and the focus is back on the link. |
| QLT-02 | **Critical** | `src/components/features/estimate-review-edit/tree-button-stand-in.tsx:54`, `:57`; `figure-tiles.tsx:62-63` | STORY-06.04 AC-9 (the skeleton is for a recalculation); LT-6 "no change of layout"; DEF-172 | Both stand-ins carry `aria-busy="true"` from the server HTML. `group-has-[[aria-busy=true]]/review:invisible` then hides the Totals and Tool Cost figures and shows a skeleton. From 1024 px the stand-ins are `display:none` but still match `:has()`. | Every SCR-06 load hides the Lead's figures until the column's code arrives, and for good if it is given up. `visibility:hidden` also removes them from the accessibility tree. CI: `approve-override.spec.ts:246, :327, :375` fail and `:433` and `approve.spec.ts:229` are flaky [desktop], with the probe naming the two stand-ins as busy. | Remove `aria-busy` from the stand-ins: `data-tree-stand-in` already marks them. Do not change the master probe. **Test:** with the island's chunk held, the Totals tile text is visible at 360, 768 and 1366 px. |
| QLT-03 | **Blocker** | `tests/unit/e2e-shards.test.ts:109` (not in the diff) | AQP-227 AC-2; CI green is the §9 gate | Stages 1 to 11b fail: "tests per shard: 728 / 729 / 726 / 727: expected 3 to be less than or equal to 1". `master` `ac046b7f` was green and #970 adds no test, so this branch's additions (21 tests in tree-area, plus the existing serial groups) cause it. | A required job is red; Stage 11b (the page-size question, DL-548 (5)) was not reached. | Rebalance as the test's own comment says. If a `describe.serial` group causes the lump, that is a question for the solution-architect. Do not widen the bound. |
| QLT-04 | **Major** | `tests/e2e/estimate-review-tree-area.spec.ts:283` (with `:280`, `:309`) | DL-594 (4): "compares the full focus order"; master's check (2) | `:309` is a whole-array `toEqual`, so it does check length and order. But `tabStops` stops at the first repeated **key**, `tag|role|aria-label-or-text`. The form's inputs are labelled by `<label for>` and have no text (`field-renderer.tsx:157-168`), so they all key as `input||`. The list ends at the form's second field. | The comparison covers the page up to the second form field, not the full order. The PR body says the full order is read. | Key by element identity: mark each visited element and stop when a marked one comes round. Record tag, role, accessible name and `id`. Fail if the 160-press cap is reached. **Test:** assert the held list reaches past the form's last field. |
| QLT-05 | **Major** | `src/components/features/estimate-review/review-column-first-paint.tsx:21`; `tree-button-stand-in.tsx:54`; `review-edit-shell.tsx:23`, `:29` | LT-6 "the same as SCR-05"; SCR-05 "if they never load, the page works and shows no error"; error paths (checklist 3) | Below 768 px the first paint hides the server tree, and the stand-in does nothing. A press before the column arrives is lost: SCR-05's button keeps it with `data-early-intent`, and `COLUMN_BUTTON` (`:14`) already expects the mark. When `useLazyComponent` gives up, the shells show `children` for good: no tree, no message, and an `aria-busy` button. | A phone Lead on a slow or failed load cannot reach another row. Master's `details` tree worked from the server HTML alone. | Give the phone stand-in the early-intent mark, so the press is replayed when the column mounts. On `gaveUp`, either draw the first paint without `max-[767px]:hidden` or show `FirstOpenFailure` with "Try again". **Test:** 360 px with the island's chunk refused twice; and the stand-in pressed while the chunk is held, then released, opens the drawer. |
| QLT-06 | Minor | PR body, "(2c) Changed master tests", rows 20-33 | DL-594 (2c) | The last row groups nine files ("estimate-review-tree.spec.ts, -row-return, leave-guard-history, …") with no file:line, old or new for each test. The two negatives removed from `expectTreeControls` (old `support/review-tree.ts:61-62`, "no Tree width button" and "no separator") are not listed. Their absence below 1024 px is now asserted only at 768 px (tree-area `:56-57`), not at 360 px. | The reviewer cannot audit each replacement against (2a) from the table alone. | List each changed master test with file:line, old and new. Add the `expectTreeControls` negatives with LT-6, and assert "no separator, no Tree width" in the phone branch too. |
| QLT-07 | Minor | `tests/e2e/estimate-review-tree-area.spec.ts:265`, `:319` | `chunk-gate.ts` contract ("decided on string literals … survive … minifying") | The matchers use function names. They work only because these specs run on the development server (`playwright.config.ts:77`). | On the production server, or if the development output changes, the gate holds nothing. The case fails loudly (`:299`, `:336`), so it would not pass falsely. | Match a quoted literal unique to each module, or say "development server only" next to the matchers. |
| QLT-08 | Minor | `src/components/features/estimate-review-edit/review-edit-shell.tsx:29` | DEF-176 in spirit (focus across a lazy swap) | The locked shell swaps `<>{tree}{form}</>` for `<Locked form={form}/>`, which has a different parent structure. React mounts both again, so focus on a tree link or in the read-only form is lost to `body` when the chunk lands. Only the stand-in's focus is handed on (`review-tree-column.tsx:47`). | New for Approved, Quoted and Ignored estimates, which had no swap before 3b. The window is short. | Restore the focused element by `id` or `href` after the swap, as the stand-in does, or list it as a known limit with the ux-expert. |
| QLT-09 | Minor | `tests/unit/review-fold-scroll.test.ts:32-46` (`:40`) | Test adequacy (checklist 7); DL-594 (2a) user outcome | The new case pins source strings (`window.addEventListener('click', onPress, true);`, the `setPanelOpen(false)` line). It passes with QLT-01's fault and would fail on a correct fix. | It gives false confidence on exactly the faulty path. | Replace it with a behavioural check: jsdom, `TreeColumn` at a tablet width, a click on `a[data-row-link]`. Or rely on the E2E same-document assertion of QLT-01. |
| QLT-10 | Minor | `src/components/features/estimate-review/review-inputs-group.tsx:11` | 3a QLT-05, carried to 3b (DL-585 note (5)); UD-1 | **Tree card: fixed.** `ReviewTreeFrame` now draws `Card`, `CardHeader`, `CardTitle` and `CardContent`, and the test checks `data-slot="card"`. The form group still copies `Card` and `CardContent` strings (`FORM_GROUP_CARD`). | Drift risk on the form card only. | Hardening list: draw `Card` there, or document why the classes are used directly. |
| QLT-11 | Info | `src/components/features/estimate-review-edit/tree-button-stand-in.tsx:17` | — | `heldFocus` is module state. If a focused stand-in unmounts without a column mounting (for example a route change), the next `ReviewTreeColumn` mount would pull the focus to its button. | Unlikely. | Reset it in a `pagehide` handler or on the shell's unmount. |
| QLT-12 | Info | `src/components/features/estimate-review/estimate-review.tsx:280` | NFR-002 | The locked page's RSC payload now carries `CostsView` `nodes` and `letters` as client props of `ReviewLockedShell`. Before 3b these were server HTML only. The page is LEAD/ADMIN only (`page.tsx:76`), the same as the editable path's `ReviewEditShell`. | None for the Engineer. | None. |
| QLT-13 | Info | `globals.css:59`; `tree-column-panel.ts:13`; `use-tree-width.ts:74-76`; `review-tree-column.tsx:19` | LT-6 "applied before the first paint"; master's check (3) | **Verified: no worse.** The first paint keeps the 320 px server reserve, and the stored width is set once, in the island's commit. The stand-in swap adds no reflow: the same `Button variant="secondary"` and label (`tree-button-stand-in.tsx:54,57`), `display:none` from 1024 px, and `TREE_WIDTH_RESERVE` in the head. The panel or drawer mount adds none either: below 768 px the tree is hidden at first paint and the drawer starts closed; from 768 to 1023 px the panel is open in both (`tree-column.tsx:79`). So the form column moves at most once, at 1024 px and wider, when the stored width is not 320. | The gap is ruled (DL-594 notes (2) and (3)). | None in #938. |

## Positive Observations
- One `TreeColumn` now serves both screens, so there is no second copy of the responsive behaviour (UD-1). The Engineer's options default to off.
- The part form is a sibling of the column in both the island and the locked tree, and a unit test guards it (`review-tree-column.test.ts`, "the inputs block is never inside the column"). This is the right structural answer to T5.
- The T5 case marks the element itself, not only its value, so a remount is caught even where a draft restores the text.
- The DL-555 case starts from `/queue`, so Back has somewhere to go and the guard must actually stop it.

## Issues for Other Roles
- **master:** QLT-03 blocks the run of record, and so does Stage 11b, which was not reached. QLT-01 and QLT-02 are Critical; with QLT-04 and QLT-05 the verdict is REQUEST CHANGES. The QLT-13 check is done.
- **ux-expert:** QLT-01's fix choice. The tablet panel closing on a row press is a behaviour LT-6 does not state; DL-594 (2a) accepted it as a mapping. Also QLT-05's failure wording and QLT-08 (known limit or fix).
- **qa-engineer:** in the final regression, check a row press at 768 px with reduced motion on and off, and check the Totals tiles on a slow first load.

## Hand-off
- Status: COMPLETE
- Verdict: REQUEST CHANGES
- Counts: Blocker 1, Critical 2, Major 2, Minor 5, Info 3

---

# Round 2: re-review of `7f9b2d23` (DL-594 notes (4), (5), (6))

| Field | Value |
|-------|-------|
| Review round | 2 |
| Commits reviewed | `a39df844` (merge of `master` `f607cc73`, which brought only master's own 2 files) and `7f9b2d23` (the fix commit) |
| CI | Run 47681093325: a check run, **not the run of record**. Stages 1 to 11b green (`e2e-shards.test.ts` 6/6; unit tests 785 files, 19,052 tests). E2E shard 3 green. Shards 1, 2 and 4 red: 23 hard failures on both attempts. Two flakes outside the diff passed on retry: `estimate-picture.spec.ts:115` `[desktop]` and `rates-changed.spec.ts:325` `[mobile]` (AQP-387). |
| PR review | https://github.com/sankumar76/Accucut-Quotation/pull/938#pullrequestreview-6212357929 (COMMENT, single-token). Replies in the 7 round-1 threads. The label stays `review:quality-changes-requested`. |
| **Verdict** | **REQUEST CHANGES** (1 Blocker, 2 Critical, 2 Major, 3 Minor open) |

## Round-1 findings re-checked
| ID | Status | Evidence |
|----|--------|----------|
| QLT-01 Critical | **Fixed from 768 px; open below it (QLT-20)** | `row-press.ts` notes the press in the capture phase, and `arrived`/`settled` close the column after the row is chosen. The 12 `[tablet]` leave-guard-history cases are green in shard 3. Area `:456` is green at `[tablet]` and `[desktop]`. `:460` at 1023 px is green. The guarded `:466` passes the guard, "Keep editing", the URL and the same-document checks to `:488` at `[tablet]` and `[desktop]`. |
| QLT-02 Critical | **Fixed** | No `aria-busy` on the stand-ins. Area `:510` is green at 3 widths. |
| QLT-03 Blocker | **Fixed** | `git diff origin/master 7f9b2d23 -- tests/unit/e2e-shards.test.ts playwright.config.ts .github` is empty. There is no serial group. The shard test passes in CI. |
| QLT-04 Major | **Open (narrowed)** | DL-594 note (6) (a) and (c) are met; (b) and (d) are not. See the judgement below. |
| QLT-05 Major | **Fixed** | Press replay and the `data-column-gave-up` fallback. Area `:526` and `:541` are green. |
| QLT-06 Minor | **Fixed** | The (2c) table has a row per file:line. |
| QLT-07 Minor | **Fixed** | Matcher comments added. Each case fails at `gate.attempts` if a matcher holds nothing. |
| QLT-08 Minor | Deferred to #973 (`tech-debt`, `follow-up`; cites DL-594 note (4)) | |
| QLT-09 Minor | **Fixed** | The source pins are removed. `row-press.test.ts` has 5 behavioural cases. |
| QLT-10 Minor | Deferred to #974 (`tech-debt`; cites DL-594 note (4)) | |
| QLT-11, QLT-13 Info | Unchanged | |
| QLT-12 Info | **Verified** | A grep of `estimate-workspace/`, `components/shared/`, `lib/estimates/` and the page for `review-page`, `schemas/costs` and `CostsView` finds only the page's lazy `import('./review-page')` on the review branch. |

## New findings (round 2)
| ID | Severity | File:Line | Issue | Impact | Suggested fix |
|----|----------|-----------|-------|--------|---------------|
| QLT-20 | **Critical** | `tree-column.tsx:101`, `:168`; `focus-form-title.ts` (selector); `part-fields.tsx:168`, `:174` | Below 768 px a row press in the drawer fails LT-6. 20 `[mobile]` cases fail on both attempts. (1) The title is not focused (area `:79`, `:440`; `estimate-review.spec.ts:425`). (2) The form's fields are not in the accessibility tree after the row has changed (leave-guard `:246`, `:895`, `:914`), which fits the modal drawer still being open. (3) The next press in the drawer is "not stable" and then "detached" (tree `:147`, leave-guard `:76`, row-return `:32`), which fits the drawer closing late. Cause of (1), by code read: `focusFormTitleWhenPresent` waits for `[data-part-form][data-part-id] #part-form-title`, but the review's title is drawn above the form, so the selector never matches and a document-wide MutationObserver stays armed. The six `[mobile]` cases the PR body "expected fixed by QLT-01" all still fail: tree `:139`, `:156`, `:169`; leave-guard `:237`, `:435`, `:978`. | On a phone the Lead or Admin who picks a row is left with no focus, and the form may be unreachable to assistive technology until the drawer goes. DL-594 (2a) is not met. | Give the review a title target the drawer can find. For example, return null from `onCloseAutoFocus` for the review and focus `#part-form-title` after close, or let the helper use the form's `aria-labelledby`. Then diagnose why the drawer is still open, or closes late, after the row change. Proof: the failing `[mobile]` cases green on two attempts. |
| QLT-21 | **Critical** | `tree-column.tsx:103`; `part-fields.tsx` (master's fold scroll removed) | At 768 px the title is focused under the sticky top bar after the panel collapses: `estimate-review.spec.ts:431`, `[tablet]`, "-2 to 24 px under 0 to 64 px", on both attempts. The collapse now comes after the title has been focused and scrolled, and `onOpenPart` is `NO_FOCUS_MOVE`. Master's `panel.scrollIntoView({ block: 'nearest' })` after the fold has no successor. | A keyboard user's focus is hidden under the bar. DL-594 (2b) and WCAG 2.4.11 are not met. | After the collapse commits, scroll the focused title (or the toggle) clear of the bar. Proof: AC-6 `:410` `[tablet]` green. |
| QLT-22 | **Blocker** | `estimate-review-tree-area.spec.ts:490`, `:614`; `estimate-review-row-return.spec.ts:480` | Test-only errors make the run red. (1) `:490` expects `'88.5'`, but the field shows `'88.50'` after blur, at 3 widths. DL-555 `:396` was already changed to `'77.50'`. (2) `:614` and row-return `:480` wait for `TREE_CLEARED_STATUS` after an **input** save, but it is set only by the parts tree's `onWrote` (`review-tree-editor.tsx:89-93`). | The §9 gate (green CI) cannot pass. The guarded QLT-01 case has not run past `:490`, and the Even rows case has not reached its measurements. | (1) Expect `'88.50'`. (2) Wait for what an input save shows on a phone, or have the ux-expert decide whether a phone user must hear the clear (on master the tree's line was in the page at 360 px). |
| QLT-04 | Major (open) | `estimate-review-tree-area.spec.ts:351`, `:345` | Note (6) (b): the added stops are checked by name, not by position immediately after their own row's handle. Note (6) (d): there is no check that the element focused at arrival keeps the focus, or that the stand-in's focus goes to the real handle (DL-551). | A misplaced "+" or a focus drop at arrival would pass. | Check each added stop's position. Focus the stand-in handle (and a field) before `gate.release()`, and assert where the focus is after arrival. |
| QLT-16 | Major | `estimate-review-tree-area.spec.ts:586-631` (`:625`) | Note (5) (b), as ruled in note (6) 2: the case compares the same Part calculated and cleared, with whatever figure the data gives. It is not the widest the formatter can produce, and neither (i) seeding nor (ii) setting the text in the browser is done. | A long figure that wraps to a third line, or changes the row's height, would pass. | (i) or (ii), with the PR body saying which. That Part must equal a dash/Cleared Part (1 px) and have at most 2 lines. |
| QLT-17 | Minor | `estimate-review-tree-area.spec.ts:573` | "Toolbar shown and hidden" is not measured: `[data-review-row]` is the toolbar's sibling, the toolbar's state is not asserted, and "cleared, the Part closed" is not covered. | The claimed state coverage is narrower than the PR body says. | Assert the open row's toolbar is shown and the others' are clipped, and add a cleared state with the assembly open. |
| QLT-18 | Minor | `row-press.ts:61` | A press the guard took over stays noted after "Keep editing". It fires when the open row's number next becomes the pressed one by any route, for example a renumber by Move. | A stray close, and a focus move on a phone. | Clear the note when the guard's dialog closes without leaving, or when the open row changes to another row. Add a unit case. |
| QLT-19 | Minor | `estimate-review-tree-area.spec.ts:460`, `:466` | The guarded case (typed input kept) is not run at 1023 px, as the term asked. | The widest panel is unproven for the guard path. | Run `:466` at 1023 px on the tablet project too. |

## Judgements requested by master
- **QLT-04, the "+"/"−" allowance:** in principle it is **faithful, not a weakening**. DL-551 rules a handle-only stand-in that hands its focus to the real handle on arrival, and DL-557 accepted the missing "+"/"−" before the chunk (note (6) 1).
  - (a) is met: `:352` checks that every held stop is present after arrival, in the same order.
  - (c) is met: stops are keyed by element (`WeakSet`) plus an ordinal, and the walk runs to the return or a 400-stop maximum that fails.
  - (b) is **not** met: `:351` checks names only.
  - (d) is **not** met: there is no check at arrival.
  - QLT-04 therefore stays open at **Major**. It is green at three widths, but for a weaker property than ruled.
- **Note (5) (b):** **not met** (QLT-16, Major). It is not "already there": the push does neither (i) nor (ii).

## Even rows (note (5)), the rest
| Clause | Result |
|--------|--------|
| (a) Cross-kind equality relaxed only below 768 px; master's assertion from 768 px unchanged | Met: `estimate-review-tree.spec.ts:303` (`isPhoneWidth(page) ? filter(figure !== null) : geometry`) |
| Parts equal to each other | Met below 768 px, in the not-calculated state (tree `:303`) |
| Each kind equal across calculated/cleared and open/closed | Written; not yet run (QLT-22 at `:614`) |
| ... with the toolbar shown and hidden | Not measured (QLT-17) |
| Link 44 px, not clipped; no sideways scroll at 360 px; second line at most 2 lines | Written; not yet run |
| (b) Longest figure next to a dash/Cleared Part | Not met (QLT-16) |

## Red-first substitute (code read, new E2E cases)
| Case | Fault | Fails? |
|------|-------|--------|
| QLT-01 `:456`, `:460` | Unmount on the capture press (full load) | Yes: `__sameDocument` is lost. `[tablet]` was red on the parent (run 47674468038). |
| QLT-01 `:466` | The tree closes on a guarded press | Yes: `expectTreeStillOpen` |
| QLT-02 `:510` | A stand-in with `aria-busy` | Yes: the count is 1 |
| QLT-05 `:526`, `:541` | No replay; no fallback | Yes: no dialog; no `data-column-gave-up` |
| DEF-176 `:324` | A held stop lost or moved | Yes |
| DEF-176 `:324` | "+" out of its row's group; focus dropped at arrival | **No** (QLT-04) |
| Even rows `:586` | A Part grows with its figure | Only if the data's figure wraps (QLT-16) |
| Unit (`row-press.test.ts`, `review-tree-column.test.ts` QLT-02/05) | As named | Accepted as reported (3 red on the parent, run by the developer under the lock) |

## DL-594 terms
- (2a): not met below 768 px (QLT-20).
- (2b): not met at 768 px (QLT-21).
- (2c): complete.
- (2d): unchanged.
- (2e): holds. No Engineer test was edited. The Engineer's `estimate-tree.spec.ts` and the geometry guard in `estimate-review-tree.spec.ts` are green, 86 of 86 results.
- (3): holds, except for the DEF-176 and Even rows gaps above.
- Note (4) terms: QLT-04 is **not** closed. QLT-03 is fixed with the shard files unchanged. QLT-08 and QLT-10 have issues citing note (4).

## Issues for other roles
- **master:** the verdict stays REQUEST CHANGES, for QLT-22 (Blocker), QLT-20 and QLT-21 (Critical), and QLT-04 and QLT-16 (Major). Run 47681093325 is a check run only.
- **ux-expert:** QLT-22 (2). On master a phone user saw the tree's "cleared" line in the page; in the drawer it is hidden while closed. Should the page say it, or are the figure tiles' "Cleared" enough? Also QLT-21: what should be in view after the tablet panel collapses?
- **developer:** QLT-20's cause (1) is confirmed by code read. Causes (2) and (3) need a diagnosis in CI.

## Hand-off (round 2)
- Status: COMPLETE
- Verdict: REQUEST CHANGES
- Open counts: Blocker 1 (QLT-22), Critical 2 (QLT-20, QLT-21), Major 2 (QLT-04, QLT-16), Minor 3 (QLT-17, QLT-18, QLT-19), Info 3 (QLT-11, QLT-12, QLT-13). Deferred: QLT-08 (#973), QLT-10 (#974). Closed: QLT-02, QLT-03, QLT-05, QLT-06, QLT-07, QLT-09; QLT-01 from 768 px.
