# Review Report: final review, delta N (`eadb32e0`) to `master` `ec9fb15b`: Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: functional correctness against the rulings and the decision log, design, maintainability, edge cases, error paths, test adequacy, and whether any test was weakened |
| Review round | Delta of the §9 (3) final review. Baseline: `docs/06-reviews/final-g8/quality.md` (round 2 at H0 `28c69084`, with its hardening re-checks) |
| Range | `git diff eadb32e0 ec9fb15b`: 7 squash merges, 58 files, +4,081 −305 (product `src/`: 27 files) |
| Merges | #1129 AQP-645 (`b3483ecf`), #1130 AQP-644 (`66ac0d69`), #1131 AQP-643 (`43d8c661`), #1133 AQP-646 (`04764222`), #1137 AQP-647 (`41aa1e20`), #1138 AQP-643 test only (`d684624c`), #1144 AQP-650 (`ec9fb15b`) |
| Out of scope | Open PR #1146 (its own delta later). The ruling's A5.25 to A5.27 (DEF-226, DEF-228), which postdate `ec9fb15b` |
| Date | 2026-12-18 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major. Four Minors for the DL-312 list; none holds G8 |

## Summary

The seven merges do what their rulings say, and the code stays small and well placed:
- **AQP-643, DEF-216.** The tree row's second line is now two sub-lines, each drawn only when it holds something (`review-tree-row.tsx:82`, `:109-131`). A count that was not typed draws nothing. The cost-details link appears only while the figures are current. The tree card's top and maximum height count the top bar alone (`tree-column-panel.ts:20-21`).
- **AQP-646, DEF-219 (Amendment 2).** The action bar is a measured sticky bar of buttons only. The disabled buttons' reasons are `sr-only` text in the DOM, not `hidden`. The calculated line moved out of the bar and kept its ID and focus role (`calculated-line.tsx`). "Only the Admin can cancel an approval." became the last line of the BO tile, under the same conditions as before (`estimate-review.tsx:260`).
- **AQP-650 (DL-819 to DL-822).** The floor of the tree width is CSS for what is drawn (0 B of first-load JavaScript) and a pure function in the lazy controls for what the handle and menu say. A unit test holds the two numbers together (U-6), and a guard keeps the floor out of the first load (U-7).
- **AQP-644, AQP-645, AQP-647.** Contained fixes with source-wide or geometric guards.

**No test was weakened.** Every expected value that changed comes with a stated reason and a ruling or DL entry behind it (QLT-DN-08). The removed "even rows" cases were replaced by TL-1 to TL-14 as the ruling's TL-5 directs, and several assertions got stricter (`export-refusal.test.ts` now pins `class="sr-only"` exactly; sub-line 1 must be 24 or 42 px, not "at most 96").

The Minors are about edges, not about what the rulings ask for:
- the unpinned bar is still measured as a pinned one (QLT-DN-01);
- a mouse key at the floor rewrites a stored 240 to 247 (QLT-DN-02);
- duplication and a dead prop in the folder controls (QLT-DN-03);
- stale words in three test files (QLT-DN-04).

| Severity | Count (new this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 4 (QLT-DN-01 to QLT-DN-04) |
| Info | 6 (QLT-DN-05 to QLT-DN-10) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading | `git diff eadb32e0 ec9fb15b`, `git show <merge>`, `git show ec9fb15b:<path>`, `git grep … ec9fb15b` from the records-u worktree (no checkout, no new worktree) | Done: every product file in the range, their direct callers (`use-tree-width.ts`, `use-sticky-offsets.ts`, `sticky-offsets.ts`, `folder-path.tsx`, the bar's button components, `figure-tiles.tsx`, `cancelOffer`), and every changed or added test file |
| Rulings and decisions | `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md` sections 1 to 8, A1, A2, A3, A5.1, A5.9, A5.14 to A5.16, A5.21, A5.22; `decision-log.md` DL-814 to DL-822 (incl. DL-817 note (2)) | Read; conformance in the table below |
| Test-change audit | `git diff` of each modified (not new) test file; `-` lines of every changed spec; added `skip`, `slow`, `setTimeout`, tolerance and `scrollTo` lines | No weakening (QLT-DN-08) |
| DL-817 note (2) guard on #1133's TL-10 | PR #1133 comments | QA's "CONFIRMED at least as strict" comment is on the PR. Not redone |
| CI on the merges (read only) | `gh run list --commit <sha>`, `gh run view --log-failed` | **CI at `ec9fb15b`: success (50206628783).** Red runs in the range are not caused by the delta's product code (QLT-DN-09) |
| Suites run locally | none | **Not run.** The brief forbids browsers, builds and test runs. Every statement below comes from reading code |

## Findings (new)

| ID | Severity | File:line (`ec9fb15b`) | Rule / ruling | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-DN-01 | Minor | `src/components/shared/use-sticky-offsets.ts:9-17` (`readBars`, `:14`); `src/app/globals.css:461-465` (`@media (max-height: 520px) { .review-action-bar { position: static } }`); `src/app/globals.css:321` (`scroll-padding-bottom: var(--sticky-bottom)`); `src/components/shared/tree-column-panel.ts:21` | Ruling A2.6 TL-21 (a pinned bar never fills the view; WCAG 1.4.10, 2.4.11); architecture section 11 "Sticky bars" | **When the bar is not pinned, it is still measured as pinned.** `readBars` counts every `[data-sticky-bar="bottom"]` by its height and never reads its computed `position`. Under 521 px of window height the bar becomes `static`, but `--sticky-bottom` still holds its full height plus 8. At N the bar was in flow and was not a measured bar, so `--sticky-bottom` was 8 there. The resize observer does not help either: the bar's own size does not change when the window crosses 520 px | (1) **At 400 percent zoom (320 x 256, the case TL-21 exists for):** a two-row bar (F-A, 125 px) leaves a focus snapport of 256 − 72 − 133 = 51 px. With three rows (Prepared, or rates changed: 181 px) the snapport is negative. Focus scrolling then jumps or parks controls against the top bar, though nothing covers the bottom. (2) **On a realistic laptop** (1366 x 768 at 125 percent, with a bookmarks bar: about 1093 x 500), the tree card's maximum is 359 px instead of 428 px, because the card subtracts a bar that is not there. Inferred from code, not reproduced. No data risk. TL-21 checks only `position`, so it cannot see this | In `readBars`, skip a bar whose `getComputedStyle(element).position` is neither `sticky` nor `fixed`. Re-measure on `resize` (or on a `matchMedia('(max-height: 520px)')` change), since the bar's own box does not change. **Tests:** a unit case for `readBars` / `computeStickyOffsets`: a static bottom bar adds nothing. An extension of the TL-21 E2E: at 320 x 256, `getComputedStyle(documentElement).getPropertyValue('--sticky-bottom')` is `8px`; at 1024 x 768, it is the bar's height + 8 |
| QLT-DN-02 | Minor | `src/components/features/estimate-workspace/tree-resize-handle.tsx:111` (passes `width`, which is already clamped, as the "stored" number); `src/lib/ui/tree-width-gestures.ts:65` (`keyKeepsStoredWidth`); `src/lib/ui/tree-width.ts:11-12`, `:43`; `tests/unit/tree-width-touch-floor.test.ts:157` | DL-822 (1): "a stored 240 to 247 is shown as 248 and is not rewritten"; ruling A5.16 (Left at the minimum "does nothing"; "the number kept in the browser is not rewritten by looking") | **With a mouse, a key that changes nothing still rewrites the stored width.** `useTreeWidth` hands the controls only `width = clampTreeWidth(stored)`, so with a mouse and a stored 240 to 247 the handle sees `width = shown = 248`. `keyKeepsStoredWidth(outcome, 248, 248)` is then `false`, and Home or Left at the floor commits 248, replacing the stored 240. On touch the guard works, because there `shown` (300) differs from `width` (248). The unit case at `:157` rests on the premise "shown and stored are one number", which is false for a stored 240 to 247 | Nothing visible changes (240 and 248 both show as 248). But the code and test comments claim the stored number is never rewritten, and DL-822 says so too, while the two pointers behave differently | Expose the unclamped choice from `useTreeWidth` (for example `stored: number \| null`, the `wanted` it already computes) and pass that to `keyKeepsStoredWidth` in place of `width`. **Test:** a handle unit case with a mouse floor and a stored 240: Home and ArrowLeft do not call `commit`, and ArrowRight commits 264 |
| QLT-DN-03 | Minor | `src/components/features/queues/folder-block.tsx:25-54` against `src/components/shared/folder-path.tsx:34-61`; `src/components/shared/folder-path.tsx:29`, `:50`, `:82`, `:93` (`showNote`) | Coding standards (reuse, no duplication; CLAUDE.md "reusable components") | **The copy logic now exists twice, and one prop is now dead.** `FolderBlock` repeats `FolderPath`'s copy state machine (`CopyState`, the messages record, `copy()` with its `try`/`catch`). The queue was the only caller that passed `showNote={false}`, so `FolderPath`'s `showNote` prop and its `false` branch now have no caller | A later change to the copy behaviour (for example re-announcing a second "Path copied", or a fallback when `navigator.clipboard` is missing on a plain-HTTP LAN address) has to be made twice, or the two lists drift. The dead prop is a trap for readers | Move the state machine into a shared `useCopyPath(path)` hook (in `components/shared`, next to `FolderPath`) that returns `{ message, copy }`, and use it in both. Remove `showNote` and its branch from `FolderPath`. **Test:** the existing `queue-folder-block.test.ts` and the `FolderPath` cases stay green unchanged, which proves the refactor |
| QLT-DN-04 | Minor | `tests/unit/tree-width-touch-floor.test.ts:27-28` ("with a mouse it is 240 px as before"); `tests/unit/tree-resize-handle-touch.test.ts:12` ("answers 300 (touch) or 240 (mouse)"); `tests/e2e/estimate-review-tree-area.spec.ts:598` ("for the 316 px drawer") | Ruling A1.1 (the 316 px premise is withdrawn; the drawer is 288 px); DL-822 (the mouse minimum is 248) | **Three test comments say what the code no longer does.** The assertions are right. The same spec's own comment at `:684` says 288 | A reader trusts the docblock and misreads the rule under test, which is the QLT-G8-07 pattern (a correct assertion with a wrong stated reason) | Change the text to 248 and 288 px. Text only; no assertion changes |
| QLT-DN-05 | Info | `src/components/features/estimate-workspace/tree-resize-handle.tsx:73`, `:93` (and `cancelDrag`) | A5.16 (1) | On touch, a bare press or an Escape on the handle `preview`s the shown 300 as an inline `--tree-w`, while the hook's `width` stays at the stored value below 300. The layout effect only rewrites `--tree-w` when `width` changes. So if the floor later drops while the window stays at 1024 px or more (the pointer type flips), the tree keeps drawing 300 until a reload or a new choice. Edge only; nothing is stored | — | Optional: `preview(width)` (the hook's value), not `ended.width`, when nothing is stored |
| QLT-DN-06 | Info | `src/components/features/estimate-review/estimate-review.tsx:262` | Ruling A2.7 ("Shown whenever the build shows it now") | The calculated line is now drawn on an **ignored** estimate too. At N it sat in the bar, which is not drawn while ignored, so it was hidden. It is arguably better (FR-031: the time and version of the figures on screen), and no test pins either behaviour | — | ux-expert to confirm. If it should stay hidden, add `!isIgnored` and a unit case beside "TL-20: an estimate that is ignored draws no bar" |
| QLT-DN-07 | Info | `src/components/shared/tree-column-panel.ts:20-21` | Ruling section 4 (C-05), DL-817 | The card's `top` and maximum height use the constant `--topbar-h` (64 px). The header is `min-h-(--topbar-h)` (`header.tsx`), so if it ever grows (text-only zoom, a wrapped account name) the card's top slides under it. Ruled design, and the measured `--sticky-top` was rightly dropped because it holds the section strip | — | None now. If the header ever gets a growing layout, publish a measured `--topbar-actual` from `useStickyOffsets` and use it here |
| QLT-DN-08 | Info (test-change audit) | See the list in "Test changes" below | Brief: "an expected value may change only if it was wrong, with the reason stated" | Every changed expected value is justified by a ruling or DL entry and says so where it changes. Tolerances went from ±1 to ±2 only where the ruling sets ±2 (`estimate-review-tree-area.spec.ts:690`). The scroll-to-top before axe (`estimate-review-tree.spec.ts:750`) follows the pattern already at `:423` and `:580`, with its reason stated | — | — |
| QLT-DN-09 | Info (CI) | — | — | Red runs inside the range: `66ac0d69` CI (ED-37 axe `document-title` on `html`, a transient with no title, desktop; green from `43d8c661` on); `d684624c` CI (`estimate-tree.spec.ts:1074` on tablet: the rule P2 timing precondition, 691 and 519 ms against 500 ms, which the test itself labels a timing fault and not a product result; it touches no file in the range, and is the QLT-G8-03 area); `41aa1e20` and `ec9fb15b` Windows package (the `update.ps1` rollback and the Pester restore case: deploy scripts, none in the range). **CI at `ec9fb15b` is green** | — | Track the Windows package failures in their own lane; they are not quality findings on this delta |
| QLT-DN-10 | Info (good practice) | `tests/unit/tree-width-touch-floor.test.ts` U-6, U-7; `tests/unit/spacing-scale-classes.test.ts`; `src/components/features/estimate-review/review-tree-row.tsx:82` | — | Done well: the CSS floor and the JS floor are held together by one test, and the floor is kept out of the first load by another. The spacing guard tests its own scanner both ways (13 classes flagged, 22 not) before it scans `src/`. The sub-lines are a pure function of the data (`hasSubLine1`, `figured && state === 'current'`), with no layout guesswork in the markup | — | — |

## Test changes (QLT-DN-08 in detail)

| File:line (`ec9fb15b`) | What changed | Reason stated, and its authority | Weakened? |
|---|---|---|---|
| `tests/unit/review-tree-rows.test.ts` (three old cases replaced) | "every row has the second line", "as high for the assembly as for the Part", "the assembly has no figure and no link; the Part has both places" were replaced by TL-1 to TL-5 | Ruling section 5, TL-5 ("Replace the three cases … they contradict this ruling") | No: about 20 new, stricter cases |
| `tests/e2e/estimate-review-tree.spec.ts` (the old "even rows" case) | Replaced by TL-6 to TL-14 with exact heights | Ruling section 2 and A1, A3 | No: equal heights within 1 px became table heights within 2 px per row type, with the wrap checked against the arithmetic |
| `tests/e2e/estimate-review-tree.spec.ts` (#1138) | "From 1024 px with a mouse sub-line 1 does not wrap" removed; wrapped height 42 became 44 for a mouse from 1024 px | Amendment 3, A3.3 and A3.4; DL-817 (1); F-G added red first | No: wrapping is the ruled design, and F-G pins both sides of the boundary |
| `tests/e2e/estimate-review-tree-area.spec.ts:684-702` | A cleared Part is 44 px shorter; the old "line ≤ 96" upper bound became "24 or 42 ± 2"; a cleared Part asserts no link | Ruling section 1 (link only when current), A1.4 | No: stricter |
| `tests/unit/review-tree-status.test.ts:44` | `toContain('View cost details')` became `not.toContain` | Ruling section 1 (state `none` has no link) | No |
| `tests/unit/export-refusal.test.ts:105` | The reason is `sr-only`, pinned exactly | A2.1, A2.2 option A | No: stricter |
| `tests/e2e/review-download.spec.ts:63-72` | On a phone, "the link is more than 80 % of the bar" became "the buttons on the link's row fill the bar's inner width ± 2" | A2.6 TL-17 (`flex: 1 1 auto`) | No |
| `tests/e2e/task-queue.spec.ts:195-198` | Copy path at least 44 px only on a touch layout; 24 px with a mouse; Open folder added | DEF-218 (C-09): the mock-up's compact control; WCAG 2.5.8 | No: the 44 px still holds wherever NFR-017 asks for it, and Open folder is now covered as well |
| `tests/e2e/estimate-review-first-paint-move.spec.ts:28-33`, `tests/e2e/partform-placeholder.spec.ts:34-38` | A sticky element is measured at the bottom of its previous sibling | AQP-646: a sticky box follows the window | No: the old reading of a pinned bar would always have been 0 |
| `tests/unit/tree-width*.test.ts`, `tree-resize-handle.test.ts`, `tests/e2e/estimate-tree-width.spec.ts`, `support/tree-width.ts` | 240 became 248 (`MINIMUM`), with the 247 / 248 / 249 boundary added | DL-822 (3): "an expected value changed by a DL decision, not a weakened test" | No |
| `tests/unit/estimate-review-tree-column.test.ts:84` | `top-[var(--sticky-top` became `top-(--topbar-h)` | DEF-216 C-05, CI run 49939004993 | No |
| `tests/unit/estimate-review-architecture.test.ts:199` | `calculated-line.tsx` added to the list of importers of `recalculate-ids` | A2.7 (the line moved) | No: the list is still pinned exactly |

## Re-check of the baseline's open findings at `ec9fb15b`

| Finding | Severity | At `ec9fb15b` | Evidence |
|---|---|---|---|
| QLT-G8-01 (#1089) | Major | **Still fixed.** `figure-tiles.tsx` changed only for the BO tile's `tail`; the skeleton still keys on `data-recalculating`. The bar moved but stays inside the `group/review` root, so the selector still sees the Recalculate button | `estimate-review.tsx:206` (root), `:296` (bar inside it) |
| QLT-G8-02 | Minor | Unchanged (`review-tree-edit.ts`, `review-tree-editor.tsx` are not in the range) | DL-312 list |
| QLT-G8-03 | Minor | Unchanged (no `touch-action: manipulation` added). It is the area of the `d684624c` timing red (QLT-DN-09) | DL-312 list |
| QLT-G8-04 | Minor | Unchanged (`row-actions.tsx` is not in the range) | DL-312 list |
| QLT-G8-05 | Info | Unchanged | DL-312 list |

## AC / ruling conformance (product changes in the range)

| Merge / DEF | Requirement | Implemented in (`ec9fb15b`) | Tested by | Result |
|---|---|---|---|---|
| #1129 AQP-645, DEF-218 (C-09) | One folder block on every row: the path as text, Open folder (UNC only) and Copy path under it; targets 44 px on touch, at least 24 px with a mouse | `queues/folder-block.tsx`; `queue-list.tsx:71-73` | `tests/unit/tasks/queue-folder-block.test.ts`; `task-queue.spec.ts:202-253` (three path forms, geometry, axe) | Met (QLT-DN-03 maintainability) |
| #1130 AQP-644, DEF-217 (C-03, C-04) | No class from the removed spacing scale; named tokens for the dialog, the narrow page and the list height; the system card 728 / 712 / 696 px | `globals.css:67-71`, `:388-410`; `dialog.tsx`; 13 call sites | `spacing-scale-classes.test.ts` (source-wide); `navigation.spec.ts` | Met |
| #1131 AQP-643, DEF-216 (C-01, C-02, C-05) | Ruling sections 1 to 4, A1: no count dash; no empty sub-line; link only when current; muted dash; sub-line heights; the card is a maximum height | `review-tree-row.tsx`; `tree-column-panel.ts:20-21` | TL-1 to TL-5 (unit), TL-6 to TL-14 (E2E), C-05 unit cases | Met |
| #1133 AQP-646, DEF-219 (C-06) | A2.2 to A2.7, TL-15 to TL-21: a sticky bar of buttons only; reasons `sr-only` and described; the calculated line under the tiles; the Admin sentence in the BO tile; static under 521 px | `review-actions.tsx`; `globals.css:434-466`; `calculated-line.tsx`; `figure-tiles.tsx`; `estimate-review.tsx:254-263` | `review-action-bar.test.ts`; `estimate-review-action-bar.spec.ts`; `estimate-review-screen.test.ts` TL-19, TL-20 | Met. **QLT-DN-01:** TL-21's position rule holds, but the measured offset still counts the unpinned bar |
| #1137 AQP-647, DEF-220 | SCR-23 label column `max-content`, 16 px gap, every value at one x | `account-screen.tsx` | `account-profile-labels.test.ts`; `account.spec.ts` (also at 1024 px) | Met |
| #1138 AQP-643 | A3.5 fixture F-G (ten and nine digits from 1024 px with a mouse) | test only | `estimate-review-tree.spec.ts` F-G, red first | Met |
| #1144 AQP-650, DEF-223, DEF-225, DEF-227 | A5.1 looks A, M and U; A5.9 rules; A5.16 the floor in every control; A5.21 hang selectors; DL-822 mouse minimum 248, stored 240 to 247 read and shown as 248 | `globals.css:479-501`; `tree-width.ts`; `tree-width-gestures.ts`; `use-tree-width-floor.ts`; `tree-resize-handle.tsx`; `tree-width-menu.tsx` | `deep-tree-rows-css.test.ts`, `tree-width-touch-floor.test.ts` (U-1 to U-7), `tree-resize-handle-touch.test.ts`, `estimate-tree-deep-rows.spec.ts`, `estimate-tree-width-touch.spec.ts` | Met, **except QLT-DN-02** (DL-822 (1) "not rewritten" holds on touch, not with a mouse key at the floor) |
| NFR-002 (Engineer cost visibility) | No cost reaches the Engineer | The new CSS keys on `data-tree-figure`, which only the Lead's trees draw; no new server read; `calculated-line.tsx` is in the review folder | `estimate-review-architecture.test.ts` (importers pinned) | Met |

## Scope read

- **In depth:**
  - every product file in the range (27 files under `src/`);
  - their direct callers and callees: `use-tree-width.ts`, `use-sticky-offsets.ts`, `lib/sticky-offsets.ts`, `shared/folder-path.tsx`, `header.tsx`, `calculate-bar.tsx`, the Ignore, Unlock and Mark-quoted buttons (each wraps itself in its own `div`, so the bar's children stay one per control), `figure-tiles.tsx`, `cancelOffer`;
  - every modified test file and the new specs' structure.
- **Not covered, or only lightly:**
  - the pixel arithmetic of A5 (the ux-expert's and QA's, measured in CI);
  - CSS byte figures (performance lane);
  - the 566-line `tests/e2e/support/deep-tree.ts` fixture builder beyond its interface;
  - the PowerShell package failures;
  - no suite was run (forbidden by the brief).

## Issues for other roles

- **developer (DL-312 list, after G8 or in a quiet slot):**
  - QLT-DN-01 (one `position` check in `readBars`, plus a re-measure on resize);
  - QLT-DN-02 (pass the unclamped stored number to `keyKeepsStoredWidth`);
  - QLT-DN-03 (`useCopyPath`; drop `showNote`);
  - QLT-DN-04 (three comments).
- **ux-expert:** confirm QLT-DN-06 (the calculated line on an ignored estimate).
- **orchestrator:** add QLT-DN-01 to QLT-DN-04 to the DL-312 Minor list. The Windows package reds at `41aa1e20` and `ec9fb15b` belong to the package lane (QLT-DN-09).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-N-ec9fb15b/quality.md`
- Jira / GitHub updates: none (the brief asks for this one file only; the orchestrator commits it)
- Open questions: QLT-DN-06 for the ux-expert
- Risks raised: none new
- Recommended next agent: orchestrator, to commit this file with the sibling delta reports and to add the four Minors to the DL-312 list
