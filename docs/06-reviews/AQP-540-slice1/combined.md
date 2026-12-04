# Review Report — AQP-540 (DEF-174) slice 1 — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2); DL-547 (b) and T5: the change touches the NFR-002 cost boundary) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-540-lead-admin-engineer-screen` (PR #935) |
| Commit reviewed | `9a1eaa12` (merge base `904011e9`; 1 behind `master` `18121a2f`, which is #939) |
| Date | 2026-12-04 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary
The Lead's and the Admin's parts tree now draws the Engineer's row status icon and the "Row status" legend, in every status, through one shared `CompletenessMark`. The status is an input fact. It comes from the tree the page already reads for the part-form seed (`getPartForm` → `treeBody`, the same body `GET .../tree` gives an Engineer). It is joined to the costs view's rows by ID and never enters `CostNode`, the costs schema or the review service; a unit test holds that. The shared presentational parts take no cost prop. No route, service, step-up or approval code changed. No guard, security test or CI file changed.

While the island has not read the tree, no icon is drawn. The `'EMPTY'` stand-in on the page rows never reaches `renderRow`, because `TreePanel` draws rows only from the tree it read. In the normal path the island starts from the same seed tree as the server paint, so the icons do not blink.

The fold scroll-margin is a DL-553 artefact-class fix (classified below). The new geometry helper is sound, though narrower than its name suggests (QLT-02). There are two Minor findings and four Info notes. None blocks the merge.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 2 |
| Info | 4 |

## Checks Run (read only: no local build, test or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `gh pr diff 935`; `git log 904011e9..9a1eaa12` | 17 files: 10 `src/` and 7 tests. Inside DL-547 (3) DEF-174. `part-fields.tsx` (fold effect) and `tree-column-panel.ts` (shared with SCR-07) are named in the body's "Fold scroll fix". No `tests/security/`, `scripts/`, `.github/`, `playwright.config.ts` or `vitest.config.ts` change (`git diff --stat` empty). |
| Red-first (T1) | PR body: `f9bb61f2` type-check red (run 47331490396); `5ba3d679` stubs (run 47334340472: 18 unit cases and both E2E cases red at 3 widths) | As stated; not re-read in the logs this round. |
| Run of this head | `gh run view 47372538785` | `pull_request`, head `9a1eaa12`, attempt 1, every job success (Stages 1 to 11b, Stages 1 to 11, E2E shards 1 to 4). |
| E2E totals | run log | 681 + 681 + 692 + (679 + 1 flaky) = 2,734 passed + flaky; skipped 19 / 19 / 8 / 20. The new case `estimate-review-tree.spec.ts:222` passes on attempt 1 at [mobile], [tablet] and [desktop]. |
| Flaky (1) | run log, shard 4 | `estimate-review-tree.spec.ts:148` ED-37 [desktop]: `document-title` on `html`, retry green. This is DEF-161 finding 2 (AQP-525, #891), open for the route-title check. QLT-04. |
| Unit / integration | run log | Unit 590 / 590 files; Stage 11 769 / 769. |
| Stage 11b (T3) | run log | `/estimates/[code] gzip 192,785`, at or below the DL-541 194,100 B ceiling. The merge ref already holds #939 (the RowActions trim). |
| NFR-002 guards | run log; `tests/unit/estimate-review-architecture.test.ts` | `canary-scan.spec.ts:136` (AC-3: an Engineer is sent no Restricted value by any page, payload, header or script) and `:190` ✓ at 3 widths. Architecture "the Engineer's own feature folder imports nothing from the review and nothing of the calculation" covers `completeness-mark.tsx`, `tree-node.tsx` and `part-fields.tsx`, and fails on any `schemas/costs` text, type imports included. All unit files are green. |
| Retries, waits, time-outs | grep of added lines | None added: no `retries`, `timeout`, `waitForTimeout`, `test.slow`, `skip`, `only`, `toPass` or suppression. |

## Security and NFR-002 (CHECK 1)
| Check | Result | Evidence |
|---|---|---|
| Completeness joined by ID, never in `CostNode` or the costs schema | PASS | `part-form-seed.ts:70-73` `completenessOf` reads `parseTreeAnswer(bodies.tree)`. `review-page.tsx:91` builds it beside `costs`. `review-tree.tsx:83` reads `completeness?.[node.id]`. `review-tree-status.test.ts` "never enters the costs view" scans `schemas/costs.ts` and `estimate-review-service.ts` for `completeness`. |
| No new read and no new data | PASS | The map comes from the `getPartForm` answer the seed already read (`review-page.tsx:88`). Its body is the Engineer's own tree body: IDs, kinds, labels, completeness and revision. |
| Shared presentational parts take no cost prop | PASS | `CompletenessMark` props: `completeness` and `missing`. `TreeNode` props are unchanged. `StatusLegend` takes none. `TreeRow` gains `completeness` only, and it is Lead-only code (`estimate-review/`). |
| The test that fails if a shared component drew a cost value on the Engineer's route (DL-547 T5) | NAMED | Runtime: `tests/e2e/canary-scan.spec.ts:136` AC-3 at 3 widths. Static: `estimate-review-architecture.test.ts` "the Engineer's own feature folder imports nothing from the review …" plus "AC-5 … AQP-488 ADR-016 the part form … import no figure". A cost passed as a plain prop with no schema import would not trip the static guard. The Engineer's route is never sent a figure, though, and the canary scan proves that, so a shared component has nothing to draw. No new red-first guard is needed. |
| No new payload to the browser | PASS | No prop is added to `ReviewEditShell` or the island (`review-tree-status.test.ts` "adds no prop"). The map is used only in the server-drawn tree. |
| Authorisation | N/A | No write path, route or service changed. |

## Correctness against the spec (CHECK 3, ux-spec 0.41 LT-3 and LT-4)
| Item | Result | Evidence |
|---|---|---|
| LT-3: one icon per row, the Engineer's shapes and words | PASS | One `CompletenessMark` for both rows (`completeness-mark.tsx`). Unit tests check one svg per status, three different shapes and the sr-only words. |
| LT-3: in every status | PASS | The read-only `ReviewTree` gets the map for Approved, Quoted and Ignored too. `readPartFormBodies` runs whenever a row is selected and the lists were read. |
| LT-3: follows a Lead's save | PASS | The island reads `part.completeness` from `usePartsTree`, which `applySaved` updates. E2E `:222` goes from EMPTY to PARTIAL with no reload. |
| LT-3: no stubbed "No inputs yet" (reading state) | PASS | `review-tree-editor.tsx:177` `completeness={reading ? undefined : part.completeness}`. `tree-panel.tsx:135` shows the failure notice, never `pageItems`, when the read failed. The seeded island starts from the same tree as the server paint (`use-parts-tree.ts:112-113`). |
| LT-3: triangle only after a refused Recalculate | PASS | `missing` comes from `reviewBlocked` only. Unit: "says Missing inputs … after the status icon". |
| LT-4: Row kinds then Row status, after Add main assembly | PASS | `review-tree.tsx:96-105` (status legend at `:99` and `:104`) and the island's `legends`. Unit: foot order, one status legend, the reserve count unchanged. E2E: the status legend's top edge at or below the bottom of the kinds legend. |
| LT-3 wording "`role="img"` with those words as its name" | INFO | The built SCR-05 row uses an `aria-hidden` svg plus sr-only words, and SCR-06 now draws exactly that. QLT-03. |

## Accessibility (CHECK 4)
PASS. The row link's own `aria-label` ends with the status words, and with ", Missing inputs" when that applies (`review-tree-row.tsx:67, 77`), because the label overrides the sr-only words inside the link. The visible text is still a prefix of the name, so `label-content-name-mismatch` holds. E2E asserts the name, the `aria-hidden` icon and axe at 3 widths. The legend is a `section` named "Row status" (a region).

**DL-553 classification of the fold fix (master asked the reviewer, DL-553 (4)).** Run 47340923456 flagged the tree's `summary` at `estimate-review.spec.ts:370` (768 px). The focused element at that scan was the form's title (`#part-form-title`, `tabIndex -1`, focused after the press). The flagged element was **not** the focused one, so this is condition (i) of DL-553 (2): the artefact class. Per DL-553 (4), the scroll margin is harmless and stays as built, and the test gets the (ii) assertion because a control is focused at its scan. It has it: `expectFocusedClearOfStickyBars` before `expectNoAxeViolations` (`estimate-review.spec.ts:391-392`). The fold's `scrollIntoView({ block: 'nearest' })` runs only where `[data-review-tree]` exists, which is SCR-06 and never the Engineer's page, and only below 1024 px.

## Changed assertions and steps (for master's ruling)
| Item | Verdict | Why |
|---|---|---|
| `tests/unit/review-tree-panel.test.ts`: "not the status legend" becomes "then the Row status legend" | **Changed, not weakened** (stronger) | The intended behaviour changed (ux-spec 0.41 LT-4 withdraws the 27 Nov ruling). The case now asserts presence, the marker and the order, where it used to assert one absence. |
| `tests/e2e/estimate-review.spec.ts` AC-6 "choosing the second row": `expectFocusedClearOfStickyBars` added before the axe scan | **Changed, not weakened** (a step added) | This is the DL-553 (ii) assertion. The axe call and its rules are unchanged, with no exclusion, retry or scroll. |
| Added lines in the AC-2 case and the new `:222` case | Additions | No existing line was removed or loosened. |

## Tests (CHECK 6)
PASS. Unit: `completeness-mark.test.ts` (6 cases: shapes, inks, words, order, one place); `review-tree-status.test.ts` (row, tree, map and island, including the "no guess" and empty-tree cases); `review-fold-scroll.test.ts` (source holds); the flipped panel case. E2E: `:222` covers icon, name, legend order, a save that updates the icon, no horizontal scroll and axe at 3 widths, and the AC-2 case covers a calculated row reading COMPLETE with four legend entries. No retry, wait or time-out changed.

## Scope and overlaps (CHECK 7)
The files are inside DEF-174. The body's overlap list is wrong for slice 2 (QLT-01). `tests/e2e/support/design-system.ts` is a shared E2E support file (DL-375), and the change is one new exported helper with no change to any existing helper.

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Minor | PR #935 body, "Slice 2 shares none of this PR's files (form files only)" | DL-548 (3) (name overlaps before the run of record); DL-147 | Slice 2 (#941) also changes `src/components/features/estimate-workspace/part-fields.tsx`, `src/components/features/estimate-review/estimate-review.tsx`, `tests/e2e/estimate-review.spec.ts` and `tests/e2e/estimate-review-tree.spec.ts`. `git merge-tree 9a1eaa12 a945cb82` reports a **content conflict in `tests/e2e/estimate-review-tree.spec.ts`**: both add a case at line ~220 and both change the same `./support/part-form` import. | The later PR meets a conflict that neither body predicted. Master's merge ruling relies on these lists. | Correct the overlap list. Slice 2, taking `master` after this merges, keeps both cases and one import (`control, fieldIdOf, nextSave`). Test: the later PR's run of record. |
| QLT-02 | Minor | `tests/e2e/support/design-system.ts:174-189` (`expectFocusedClearOfStickyBars`) | DL-553 (2) (ii); WCAG 2.2 SC 2.4.11 | The helper checks only vertical overlap with each visible bar. A focused control scrolled fully **out of the viewport** (above the top bar's band or below the fold, for example by a later `scrollIntoView` such as the new fold scroll) passes, although the person cannot see it. #940 carries a second, inline version of the same rule in `assign-task.spec.ts`. | A false pass is possible in future cases. No current case is wrong. | Add `box.top >= 0 && box.bottom <= window.innerHeight` (naming the failure as "outside the viewport"), and after both PRs merge use the one helper in `assign-task.spec.ts`. Test: a throwaway plant that scrolls the focused title off-screen must fail the helper (DL-117). |
| QLT-03 | Info | `docs/03-ux/ux-spec.md` LT-3 vs `completeness-mark.tsx:20-33` | ux-spec 0.41 LT-3 | The spec says each icon is `role="img"` with the words as its name. The built SCR-05 row, and now SCR-06, draw an `aria-hidden` svg and sr-only words, which a screen reader hears the same way. On the review row the link's `aria-label` carries the words. | None for users. The spec's words and the build differ. | ux-expert: align LT-3's wording with the built SCR-05 pattern. No code change. |
| QLT-04 | Info | run 47372538785 shard 4 | DL-547 T2; DEF-161 | The one flaky is ED-37 `:148` [desktop], `document-title` on `html`, retry green. That is DEF-161 finding 2's known pattern on this suite. This PR changes no title or metadata. | Not caused by this PR. | QA names it against DEF-161. |
| QLT-05 | Info | `review-page.tsx:88` | LT-3 "every row shows one icon" | When the option-lists read fails (`lists === null`), the part-form read is skipped as before, so the map is `undefined` and no icons are drawn, though the tree itself could have been read. This is documented ("Absent when that read failed") and draws no guess. | A rare degraded state shows no icons. | No change now. |
| QLT-06 | Info | head `9a1eaa12` | DL-547 T2, T7; DL-551 | The head is 1 behind `master` (#939). The run of record must be taken after DL-551's freeze and the TB-5 fix (#948), at 0 behind. 192,785 B is this run's figure on a merge ref that holds #939. | — | Rebase or merge `master`, take a new run of record, and have the reviewer re-read the new diff (T5). |

## Hand-off notes for master's merge ruling
- Order per DL-548 (3): this slice first, then 2, then 3a (stacked on this branch).
- Slice 3b deletes the fold. Its merge must keep or drop the scroll-margin intent consciously (the PR body says so).
- The PR is not labelled `ai-delivery` or `feature` (the developer's labels); the review label is added by this review.
