# Review Report — AQP-540 (DEF-174) slice 3a — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2); DL-547 (b) and T5: NFR-002 boundary; DL-554 (2): the delete path is on the page this PR changes) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-540-tree-card` (PR #942, **stacked on slice 1 #935**: 3a's own commits are `390db014`, `2c6de401`, `7f39024f` and `9a43679e`, then the merge of `9a1eaa12`) |
| Commit reviewed | `6faf6ba4` (merge base `904011e9`; 1 behind `master` `18121a2f`, which is #939). 3a's own diff was read as `git diff 9a1eaa12 6faf6ba4` (12 files); slice 1's part is reviewed in `AQP-540-slice1/combined.md` |
| Date | 2026-12-04 |
| **Verdict** | **REQUEST CHANGES** (1 Critical: an unruled scope gap; 1 Major: a visible regression of the open row) |

## Summary
The security side is clean. No cost, rate, figure or formula reaches an Engineer path. The one change to an Engineer component, `tree-panel.tsx`, is an optional `review.label` string that the Engineer never passes. The figure sentence, the cleared line and the new not-calculated line are in Lead-only code (`TreeFootNotes`, `estimate-review/`). No route, service, step-up, approval or delete code changed, and DL-554 (2)'s `:915` passes on attempt 1 at 3 widths on this run.

What is built is correct: the card head with the row count, the `nav` "Parts tree, N rows" in both trees, the figure sentence at the foot after both legends with the cleared or not-calculated line, and the "Parts and inputs" group at `#row-inputs`.

Two things stop the merge:
- **QLT-01 (Critical).** Part of slice 3a's own spec (LT-2, part of LT-7 and the "Even rows" items) is not built or is built differently. Some of it is deferred in the PR body to "a follow-up once someone can look at them", with no owner, PR or ruling. Some of it (LT-2, and LT-7's head order) is not mentioned at all. DL-548 has all four slices before G8, so only master (moving items to a named pre-G8 PR) or the delivery lead (after G8) can accept the gap.
- **QLT-02 (Major).** Making the panel the white card hides the Lead's open-row fill and hover fill, which are also white.

Both are cheap to close.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 1 |
| Major | 1 |
| Minor | 4 |
| Info | 3 |

## Checks Run (read only: no local build, test or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `gh pr diff 942` (23 files incl. slice 1); `git diff --stat 9a1eaa12 6faf6ba4` | 3a's own work is 12 files: `review-tree.tsx`, `review-tree-editor.tsx`, `estimate-review.tsx`, the new `review-inputs-group.tsx`, `review-texts.ts`, `tree-panel.tsx` (one optional prop), and 6 tests. Inside DEF-174. No `tests/security/`, `scripts/`, `.github/` or config change. |
| Red-first (T1) | PR body: `2c6de401`, run 47352035368 (10 unit cases of `review-tree-card.test.ts` and the AC-2 case red at 3 widths) | As stated. |
| Run of this head | `gh run view 47372586438` | `pull_request`, head `6faf6ba4`, attempt 1, every job success, **0 flaky**. |
| E2E totals | run log | 681 + 681 + 692 + 680 = 2,734; skipped 19 / 19 / 8 / 20 (equal to slice 1's run, as 3a adds no case, only lines). Slice 1's `:222` passes on attempt 1 at 3 widths with 3a's scroll step. |
| DL-554 (2) `:915` | run log | `estimate-tree.spec.ts:915` ✓ attempt 1 at [mobile], [tablet] and [desktop]. The condition binds the **new** run of record after DL-551 (QLT-09). |
| Unit / integration | run log | Unit 591 / 591 files (+1: `review-tree-card.test.ts`); Stage 11 770 / 770. |
| Stage 11b (T3) | run log | `/estimates/[code] gzip 192,788` (slice 1 plus 3a, on a merge ref with #939). At or below 194,100 B. |
| NFR-002 guards | run log | `canary-scan.spec.ts:136` and `:190` ✓ at 3 widths; architecture and page unit files green. |
| Retries, waits, time-outs | grep of added lines | None added. The one added step is DL-553's `scrollTo` (below). |
| Class merge (QLT-02) | `node -e` with `extendTailwindMerge` configured as `src/lib/cn.ts` (tailwind-merge 3.7.0) | `cn(TREE_COLUMN_PANEL, 'rounded-lg bg-surface shadow-card')` yields `… rounded-lg bg-surface shadow-card`, so `bg-surface-2` is dropped. `globals.css:88-89`: `--surface` `#ffffff`, `--surface-2` `#eeeef0`. |

## Security and NFR-002 (CHECK 1)
| Check | Result | Evidence |
|---|---|---|
| The shared Engineer component gains no cost prop | PASS | `tree-panel.tsx:62` `review.label?: string`, used at `:159` as `review?.label ?? TREE_TITLE`. The Engineer passes no `review`, so the nav name is unchanged. |
| Foot notes are Lead-only | PASS | `TreeFootNotes` (`review-tree.tsx:74-82`) takes `letters` and `state` from the costs view, inside `estimate-review/`. The architecture test "nothing outside the review imports a file of its folder except the review page and the tree island" holds (green). |
| `ReviewInputsGroup` | PASS | No hook and no figure; uses `FORM_AREA_TITLE` / `_ID` words from `estimate-texts.ts`. The page draws either the server columns or the island (`review-edit-shell.tsx`), so the id is never duplicated. |
| Test named under DL-547 T5 | NAMED | As slice 1: `canary-scan.spec.ts:136` (runtime) and `estimate-review-architecture.test.ts` (static). |
| Delete path (DL-554 (2)) | PASS on this run | No delete, dialog or toolbar code changed. `:915` ✓ ×3. |

## Correctness against the spec (CHECK 3, ux-spec 0.41: LT-1, LT-2, LT-7, "Even rows (3a)", "Figure sentence: ruled")
| Item | Result | Evidence |
|---|---|---|
| LT-1: head "Parts tree" plus row count, muted label text, `1 row` or `N rows`, every row | PASS | `review-tree.tsx:59-63`; the island passes `items.length`. Unit LT-1 cases; E2E AC-2 "1 row". |
| LT-1: `nav` named "Parts tree, N rows" | PASS | Server `:94`; island `treeLabel`. Unit and E2E. |
| LT-1: hairline under the head; no control in the head | PASS | `[[open]>&]:border-b`; unit "no control in the head". |
| LT-1: title is an `h2`; no `details`/`summary` panel | NOT DONE | Still the summary text. The swap is 3b's per the PR body, but the `h2` is not named among the deferred items. QLT-01 (d). |
| LT-2: first line identical to SCR-05 and drawn by the same component; open row with the SCR-05 fill and a 4 px bar | NOT DONE / DIFFERENT | Still `TreeRow` (`review-tree-row.tsx:86-88`), with `bg-surface`, a 3 px bar, and `fine-wide:min-h-0` and different padding, against `TreeNode`'s `bg-surface-2`, `var(--s-1)` (4 px) and `fine-wide:min-h-(--compact-field-h)`. Not mentioned in the PR body. QLT-01 (a), QLT-02. |
| LT-7: group "Parts and inputs", visually hidden title, at `#row-inputs` | PASS | `review-inputs-group.tsx`; unit; E2E `getByRole('group', { name: 'Parts and inputs' })` has id `row-inputs`. |
| LT-7: head order: title, **then the progress bar**, then the `This row` line | DIFFERENT | `estimate-review.tsx:162-163` draws `PartHead` then `{rowLine}`, and `PartProgress` comes after it inside the form (`part-fields.tsx:216`). So the order is title, `This row`, progress. Not mentioned. QLT-01 (b). |
| LT-7: the form as a card from 768 to 1023 px, no frame from 1024 px and on a phone | NOT DONE | Deferred in the body ("need a browser to judge"). QLT-01 (c). |
| Even rows (2): the second line under the name's left edge, no margin, right-aligned tabular figures, no second colour for the open row | NOT DONE | Deferred in the body. QLT-01 (c). |
| Figure sentence at the foot after both legends; cleared or not-calculated line directly after it | PASS | `TreeFootNotes` in the server foot (both branches) and the island's `legends`. Unit for `none`, `out-of-date` and `current`, editable and read-only; E2E y-order. |

## Accessibility (CHECK 4)
PASS except QLT-02's visual cue. The summary holds text spans only, so there is no nested-interactive issue. The group is named by an `h2` (sr-only), as on SCR-05. The nav is named with the count. The row count is plain text in the summary's name ("Parts tree · 1.4 Top cover 3 rows" below 1024 px). E2E axe passes at 3 widths.

**DL-553 (4), the `scrollTo` in slice 1's `:222` (now 3a's line `:250`).** The case blurs the field it typed into (`:242`) and nothing re-takes focus before the scan, so nothing is focused. Per DL-553 (4) "if nothing is focused there, the scroll alone" is enough. Approved form; see QLT-04 for a one-line hardening.

## Changed assertions and steps (for master's ruling)
| Item | Verdict | Why |
|---|---|---|
| `tests/e2e/estimate-review-tree.spec.ts:250`: `window.scrollTo(0, 0)` before slice 1's axe scan | **Changed, not weakened** (a step added, within DL-553 (4)) | The axe call and its rules are unchanged. Nothing is focused at the scan (`:242` blur), so DL-553 (2) (i) and (ii) hold trivially, and the scan at the top is (iii). QLT-04 recommends asserting "nothing focused or clear" rather than relying on it. |
| `tests/unit/estimate-review-screen.test.ts:170`: summary pattern `(?:<span…>…</span>)?` becomes `(?:<span…>…</span>)*` | **Changed, slightly broader than needed** | The intent (an open `details` whose summary starts "Parts tree", no script) is kept, and only text-only spans are admitted. `*` also admits zero or many spans, though the count span is now always drawn. QLT-03 gives the exact form. Not a guard of substance (the `<script` check is unchanged). |
| `tests/unit/estimate-page.test.ts:182`: `not.toContain('Parts and inputs')` becomes `not.toContain('data-form-area')` | **Changed, not weakened** | The guarded fact (the Engineer's workspace is not on the Lead's page) is now asserted by the Engineer form area's own marker, `estimate-workspace.tsx:188` `data-form-area=""`, which other suites use (`partform-placeholder.spec.ts:232`, `parts-tree-card.test.ts:243`), so it is not vacuous. The words are legitimately on the Lead page now (LT-7). |
| `tests/unit/review-tree-status.test.ts`: island pattern `review={{ renderRow, legends, label: treeLabel }}` | **Changed, not weakened** | It follows the new prop. It still asserts one `StatusLegend`, the legend order and `{legends}` used. |

## Tests (CHECK 6)
PASS for what is built: `review-tree-card.test.ts` has 10 cases (head, count, singular, no control, card classes, nav name, island label, foot order in both trees, three states, the group). The E2E AC-2 lines cover count, nav, sentence order and group. **No test covers the open row's fill or bar** (QLT-02), or the LT-7 head order (QLT-01).

## Scope and overlaps (CHECK 7)
The files are inside DEF-174. The stack on #935 is stated in the body. The overlap list is incomplete (QLT-06).

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | **Critical** | (a) `src/components/features/estimate-review/review-tree-row.tsx:86-88`; (b) `src/components/features/estimate-review/estimate-review.tsx:162-163` with `part-fields.tsx:216`; (c) PR body "Even rows pixel parts are not done"; (d) `review-tree.tsx:59-60` | ux-spec 0.41 LT-2 (3a), LT-7 (3a), "Even rows (3a)" (2), LT-1 (3a); DL-547 (3) "each slice that merges stands alone"; DL-548 (all four slices before G8); CLAUDE.md §6 rule 6 (no silent scope change) | Slice 3a's own checks are not all met, and the deferral is partly silent. **(a) LT-2** is not addressed and not mentioned: the Lead's first line is still `TreeRow`, not the Engineer's component, with a 3 px bar, a `bg-surface` fill and a different compact height and padding. **(b) LT-7 order** is not mentioned: the Lead's head is title, `This row`, progress, where the spec has title, progress, `This row`. **(c) Even rows (2) and the LT-7 768–1023 px form card** are deferred to "a follow-up once someone can look at them", with no owner, issue, PR or date. **(d) LT-1's `h2`** goes with 3b's `details` swap but is not named there. | The customer asked that the Lead's screen look like the Engineer's (DEF-174), and these are the "looks the same" items. If 3a merges as is, no slice owns them, and G8 would count DEF-174's slice 3a as done when it is not. | Either build (a) to (c) in this PR (the row tokens are QLT-02's two lines; the order is moving `{rowLine}` after the progress, or `PartProgress` into the Lead's head; the second-line and 768–1023 px parts need the browser check the PR says it lacks), **or** master records a ruling that moves the named items to a named PR before G8 (3b or a "3a-2") with an owner and a date, and the PR body lists each one under "Not in this PR", including (d). Test: an E2E line per moved item when it lands (row fill and bar, second-line left edge equal to the name's, head order). |
| QLT-02 | **Major** | `src/components/features/estimate-review/review-tree-row.tsx:87-88` with `review-tree.tsx:58` | ux-spec 0.41 LT-2 ("the open row has the SCR-05 fill and 4 px red bar"); regression introduced by this PR | 3a makes the panel the white card: `cn(TREE_COLUMN_PANEL, 'rounded-lg bg-surface shadow-card')`, and tailwind-merge drops `bg-surface-2`. The Lead's open row and hover fill are `bg-surface` too (`#ffffff` on `#ffffff`). Before 3a the panel was `#eeeef0`, so the fill showed. Now the open row is marked only by a 3 px bar and bold text, and a hovered row shows no change. The Engineer's row uses `bg-surface-2` on its white card. | Every Lead and Admin on SCR-06, at every width and in every status: the open row is harder to see and hover gives no feedback. Not a WCAG failure (the bar, bold and `aria-current` remain), but a visible step back on the screen the customer called "not neat". | Use the Engineer's tokens in `TreeRow`: `hover:bg-surface-2` and, when selected, `bg-surface-2 font-semibold shadow-[inset_var(--s-1)_0_0_var(--primary)]` (the 4 px bar of LT-2). Better, share one constant with `tree-node.tsx` so the two cannot drift (UD-1). Test: a unit render of `TreeRow` with `selected` asserting `bg-surface-2` and `inset_var(--s-1)`, plus a source check that `review-tree-row.tsx` and `tree-node.tsx` use the same constant. |
| QLT-03 | Minor | `tests/unit/estimate-review-screen.test.ts:170` | Test precision | `*` admits any number of spans, including none, though 3a always draws the count span. | The case would not notice the count being lost from the summary (the new card test does catch it). | Use `Parts tree(?:<span[^>]*>[^<]*<\/span>)?<span[^>]*>\d+ rows?<\/span><\/summary>`. |
| QLT-04 | Minor | `tests/e2e/estimate-review-tree.spec.ts:250` | DL-553 (2) (ii), (4) | The scroll relies on nothing being focused (the `:242` blur) without asserting it. A later change that focuses something after a save (an announcement or a status) would make the scroll hide a 2.4.11 problem. | Future false pass. | Call `await expectFocusedClearOfStickyBars(page)` (on this branch from slice 1, passes when the body is focused) before the `scrollTo`. One line. |
| QLT-05 | Minor | `review-tree.tsx:58-60` | ux-spec 0.41 LT-1 "the SCR-05 card … (no Lead variant)"; UD-1 (no second copy); coding standards §1 DRY | The card is a copy of `Card` and `CardHeader`'s class strings on the `details` and `summary` (`rounded-lg … shadow-card`, `gap-s-3 py-s-4 md:px-s-5`, `border-b`), and the unit test pins those strings. A later change to `ui/card.tsx` would not reach this tree. | Drift risk until 3b. | Accept for the interim. 3b must draw `Card`, `CardHeader`, `CardTitle` and `CardContent` themselves and replace these string checks with a check that the components are used. Record it in 3b's review focus. |
| QLT-06 | Minor | PR #942 body, "Files shared with other open AQP-540 PRs" | DL-548 (3); DL-147 | It names slice 2's `estimate-review.tsx` only. Slice 2 also changes `tests/e2e/estimate-review.spec.ts`, `tests/e2e/estimate-review-tree.spec.ts` and `tests/unit/estimate-page.test.ts`. `git merge-tree 6faf6ba4 a945cb82` reports a **content conflict in `estimate-review-tree.spec.ts`**. | An unpredicted conflict at the later PR. | List them. The later PR keeps both cases and one import. |
| QLT-07 | Info | `tree-panel.tsx:135-150`; `review-tree.tsx:96-120` | "Figure sentence: ruled" | The foot notes (figure sentence, cleared line, not-calculated line) are now drawn only with rows: an empty tree, the island's "could not load" notice and its loading skeleton show none. Before 3a the sentence and the cleared line sat in the frame and always showed. The cleared state is still said by the page's cleared notice. | Small. No row means no figure to explain. | ux-expert to confirm. No change before G8. |
| QLT-08 | Info | `tree-panel.tsx:62` | DL-547 (3) "never added inside a shared component behind a role flag" | The optional `review.label` is a name, not a role flag carrying cost. It extends the existing `review` prop (DEF-131) and is consistent with the rule's purpose. | — | — |
| QLT-09 | Info | head `6faf6ba4` | DL-547 T2, T7; DL-551; DL-554 (2) | The head is 1 behind `master`, and the stack means any later push to #935 needs a re-merge here. The run of record must be taken after DL-551 and after slices 1 and 2 merge (DL-548 order), and on it `:915` must pass on attempt 1 at 3 widths (DL-554 (2)). | — | Re-read the new diff on that head (T5). |

## Hand-off notes for master's merge ruling
- QLT-01 is a scope decision for master, under DL-548's "all four before G8": move the named items to a named pre-G8 PR, or require them here. Moving them after G8 needs the delivery lead.
- QLT-02 is two class tokens. It lands in this PR, even though `review-tree-row.tsx` is slice 1's file, because 3a's card change exposes it.
